'use strict';
const byId = (id) => document.getElementById(id);
const points = new Map(mapPoints.map((p) => [p[0], p]));
attachReferences();
const categories = {
  easteregg: 'Easter eggs',
  card: 'Cartas',
  flamingo: 'Flamingos',
  magazine: 'Revistas e livros',
  watch: 'Relógios',
  mural: 'Murais',
  playlist: 'Pôsteres de playlist',
  bookswap: 'Trocas de livros',
  waink: 'Scans WAiNK',
  underwater: 'Descobertas subaquáticas',
  drone: 'Provas de drone',
  hoop: 'Cestas',
  vehicle: 'Veículos',
  treasure: 'Tesouros',
  package: 'Pacotes',
  stunt: 'Saltos',
};
const guide = {
  '1-2': { stops: [['landmark-002', 'Marina de Brian · referência para a volta de hidroavião.']] },
  '1-3': {
    stops: [
      [
        'safehouse-001',
        'Casa de Jason · repare o corrimão, a escada, o telhado e a parede. Depois, pinte a parede.',
      ],
      ['magazine-045', 'Pegue Orca no aparador, junto à luminária.'],
      ['magazine-041', 'Confira Lethal by Design na mesa de jantar.'],
      ['ammu-nation-006', 'Siga para a loja de Chuck quando acabar.'],
    ],
  },
  '1-10': {
    warning:
      'Depois de Feng Shui, procure o colar para Lucia na joalheria. O guia local indica que a compra fecha ao iniciar Tourist Trap.',
  },
  '1-14': {
    warning:
      'Após esta missão, volte de manhã e fale com Lucia para meditar na varanda durante o capítulo 1.',
    stops: [['safehouse-001', 'Volta opcional à varanda depois da missão.']],
  },
  '1-18': {
    warning:
      'Durante a missão, examine o porta-malas do carro vermelho antes de cumprir o objetivo de destruí-lo. Há uma arma única ali.',
  },
  '1-20': {
    warning:
      'Salve em outro slot antes de iniciar. Confira o colar, a meditação e as leituras da casa. A sequência restringe a exploração livre até o capítulo 2.',
    stops: [['safehouse-001', 'Revisão final da casa antes da missão.']],
  },
  '1-21': {
    stops: [
      [
        'magazine-058',
        'Durante a saída, procure Passion B.C. no canto do balcão. Use a descrição para encontrar o objeto dentro do cenário.',
      ],
    ],
  },
  '2-11': {
    warning: 'Antes de iniciar, termine as pendências do motel e faça um save separado.',
    stops: [['safehouse-003', 'Revisar o Starlet Motel.']],
  },
  '3-15': { stops: [['magazine-109', 'Durante Credit Check, procure o livro na mesa do andar de cima.']] },
  '3-26': {
    warning:
      'Antes do golpe, termine os preparativos e faça um save separado. Confira a garagem enquanto o capítulo ainda está aberto.',
    stops: [
      [
        'safehouse-007',
        'Garagem de Del Rio Boulevard · consulte o portátil no apartamento para obter o código.',
      ],
    ],
  },
  '4-25': { warning: 'Antes da transição para o capítulo 5, guarde um save manual em outro slot.' },
  '5-6': {
    warning: 'Faça um save separado antes de iniciar. As decisões desta parte podem alterar o encerramento.',
  },
};
const storageKey = 'leonida-companion-v1';
let state = { cursor: 0, checked: [] };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved) {
    try {
      if (!localStorage.getItem(storageKey + '-original'))
        localStorage.setItem(storageKey + '-original', JSON.stringify(saved));
    } catch {}
  }
  if (
    saved &&
    Number.isInteger(saved.cursor) &&
    saved.cursor >= 0 &&
    saved.cursor <= missions.length &&
    Array.isArray(saved.checked)
  )
    state = saved;
} catch {}
const checked = new Set(state.checked);
function save() {
  state.checked = [...checked];
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    queueMicrotask(syncProgress);
  } catch {
    byId('status').textContent = 'O navegador bloqueou a gravação do progresso.';
  }
}
const crs = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1 / 32, 512, -1 / 32, 512) });
const map = L.map('map', { crs, minZoom: -1, maxZoom: 7, preferCanvas: true }).setView([-2600, -2000], 1);
L.tileLayer('tiles/oficial/{z}/{z},{y},{x}.jpg', {
  maxNativeZoom: 6,
  minNativeZoom: 0,
  minZoom: -1,
  maxZoom: 7,
  noWrap: true,
  errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  attribution: 'Rockstar Games / GTADB · Gator Map',
}).addTo(map);
const route = L.layerGroup().addTo(map),
  layer = L.layerGroup().addTo(map);
function record(id, flag) {
  if (flag) checked.add(id);
  else checked.delete(id);
  save();
  render(false);
  drawCategory();
}
function drawCategory() {
  layer.clearLayers();
  const key = byId('category').value;
  const group = mapPoints.filter((p) => p[1] === key);
  byId('collected').textContent = key
    ? group.filter((p) => checked.has(p[0])).length +
      ' de ' +
      group.length +
      ' pontos desta categoria marcados.'
    : '';
  const cells = new Map();
  for (const item of group) {
    const pos = L.latLng(item[4], item[3]);
    if (!map.getBounds().pad(0.15).contains(pos)) continue;
    const pixel = map.project(pos),
      cell = Math.floor(pixel.x / 35) + ',' + Math.floor(pixel.y / 35);
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push(item);
  }
  for (const items of cells.values()) {
    const [id, , name, x, y] = items[0];
    const color = items.every((item) => checked.has(item[0])) ? '#acc0b9' : pointColors[key];
    const badge = items.length > 1 ? '<sup>' + items.length + '</sup>' : '';
    const icon = L.divIcon({
      className: 'item-pin',
      html: '<i style="color:' + color + '">' + mapGlyph(key) + badge + '</i>',
      iconSize: [27, 27],
      iconAnchor: [13, 13],
    });
    const marker = L.marker([y, x], {
      icon,
      title: items.length > 1 ? items.length + ' · ' + categories[key] : key === 'easteregg' ? 'Easter egg' : name,
      zIndexOffset: -500,
    }).addTo(layer);
    marker.bindPopup(() => {
      const el = document.createElement('div');
      el.className = 'item-list';
      for (const item of items) {
        const button = document.createElement('button');
        if (key === 'easteregg') {
          button.textContent = (checked.has(item[0]) ? '✓ ' : '') + 'Abrir pista · #' + hiddenGuide.number(item[0]);
          button.onclick = () => hiddenGuide.showEgg(item[0]);
          el.append(button);
          continue;
        }
        button.textContent = (checked.has(item[0]) ? '✓ Desmarcar · ' : 'Coletar · ') + item[2];
        button.onclick = () => record(item[0], !checked.has(item[0]));
        el.append(button);
      }
      return el;
    });
  }
}
map.on('moveend', drawCategory);
byId('category').add(new Option('Ocultar colecionáveis', ''));
for (const [key, label] of Object.entries(categories)) byId('category').add(new Option(label, key));
byId('category').onchange = drawCategory;
function cutoffStatus(id) {
  if (checked.has('cutoff/' + id)) return 'done';
  if (checked.has('unavailable/' + id)) return 'unavailable';
  return 'open';
}
function hasOpenDeadline() {
  const review = chapterReview(state.cursor, state.ultimate === true);
  if (
    review &&
    state.cursor >= review.exit - 1 &&
    review.rows.some(
      (q) => cutoffStatus(q.id) === 'open' && (!checked.has('later/' + q.id) || review.chapter === 5),
    )
  )
    return true;
  if (
    review?.chapter === 5 &&
    review.closing &&
    sidequests.some((q) => (!q.edition || state.ultimate) && cutoffStatus(q.id) === 'open')
  )
    return true;
  return relevantCutoffs(state.cursor, state.ultimate === true).some(
    (r) => r.urgent && cutoffStatus(r.id) === 'open',
  );
}
function renderDeadlines() {
  const root = byId('deadlines');
  const opened = new Set([...root.querySelectorAll('details[open]')].map((d) => d.dataset.section));
  root.replaceChildren();
  function element(tag, text) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    return e;
  }
  function section(id, title) {
    const d = element('details');
    d.dataset.section = id;
    d.open = opened.has(id);
    d.append(element('summary', title));
    root.append(d);
    return d;
  }
  function setStatus(id, value) {
    checked.delete('cutoff/' + id);
    checked.delete('passed/' + id);
    if (value === 'done') checked.add('cutoff/' + id);
    checked.delete('unavailable/' + id);
    if (value === 'unavailable') checked.add('unavailable/' + id);
    checked.delete('later/' + id);
    save();
    render(false);
  }
  function addRow(parent, r) {
    const line = element('div');
    line.className = 'cutoff-row';
    const status = cutoffStatus(r.id),
      label = element('label'),
      check = element('input');
    check.type = 'checkbox';
    check.checked = status === 'done';
    check.onchange = () => setStatus(r.id, check.checked ? 'done' : 'open');
    label.append(check, document.createTextNode(r.title + (r.edition ? ' · Ultimate' : '')));
    line.append(label);
    line.append(element('p', r.action));
    if(typeof mysteryRoutes !== 'undefined' && mysteryRoutes.some(q=>q.side===r.id)){
      const guideButton=element('button','Abrir passo a passo secreto');
      guideButton.onclick=()=>hiddenGuide.open(r.id);
      line.append(guideButton);
    }
    const source = element('a', 'Fonte');
    source.href = r.reference || cutoffSources[r.source];
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    if (r.poi && points.has(r.poi)) {
      const spot = element(
        'button',
        points.get(r.poi)[1] === 'area' ? 'Mostrar região aproximada' : 'Ver referência no mapa',
      );
      spot.onclick = () => {
        const p = points.get(r.poi);
        map.setView([p[4], p[3]], p[1] === 'area' ? 2 : 6);
        L.popup()
          .setLatLng([p[4], p[3]])
          .setContent(element('span', (p[1] === 'area' ? 'Área aproximada · ' : 'Referência · ') + p[2]))
          .openOn(map);
        byId('map').scrollIntoView({ block: 'center' });
      };
      line.append(spot);
    }
    if (r.number && status === 'open' && !cutoffs.some((c) => c.id === r.id) && r.chapter < 5) {
      const later = element(
        'button',
        checked.has('later/' + r.id) ? 'Retomar agora' : 'Indisponível · adiar',
      );
      later.onclick = () => {
        const key = 'later/' + r.id;
        if (checked.has(key)) checked.delete(key);
        else if (
          confirm(
            'A atividade continuará pendente até a revisão final. Adie somente se confirmou que pode voltar depois.',
          )
        )
          checked.add(key);
        save();
        render(false);
      };
      line.append(later);
    }
    if (['clockout', 'shayna', 'eddie', 'yago', 'impaler', 'halifax'].includes(r.id) && status !== 'done') {
      const unavailable = element(
        'button',
        status === 'unavailable' ? 'Reabrir · indisponível' : 'Não apareceu na minha partida',
      );
      unavailable.onclick = () => {
        if (status === 'unavailable') setStatus(r.id, 'open');
        else if (
          confirm(
            'Confira o diário, o horário e o personagem. Registrar como indisponível libera a passagem sem contar como concluída.',
          )
        )
          setStatus(r.id, 'unavailable');
      };
      line.append(unavailable);
    }
    line.append(source);
    parent.append(line);
  }
  const review = chapterReview(state.cursor, state.ultimate === true);
  const notice = byId('exit-notice');
  notice.replaceChildren();
  notice.hidden = !review?.closing;
  if (review) {
    const { pending } = Companion.audit(review.rows, (id) => cutoffStatus(id) !== 'open');
    const suggestedRows = suggested(missions[state.cursor]);
    if (!review.closing && suggestedRows.length) {
      const stop = element('aside');
      stop.className = 'detour';
      stop.append(element('strong', 'Desvio sugerido · se já estiver disponível'));
      addRow(stop, sideEntry(suggestedRows[0]));
      root.append(stop);
    }
    if (review.closing) {
      const heading = review.last
        ? 'Última missão do capítulo ' + review.chapter
        : 'Fim do capítulo ' + review.chapter + ' se aproximando';
      notice.append(element('strong', heading));
      if (typeof mysteryRoutes !== 'undefined') {
        const extras = mysteryRoutes.filter(r=>!r.side && r.chapter===review.chapter && !checked.has('mystery/'+r.id+'/'+(r.steps.length-1)));
        if (extras.length) {
          const reviewButton=element('button','Rever mistérios opcionais · '+extras.length);
          reviewButton.onclick=()=>hiddenGuide.openRoute(extras[0].id);
          notice.append(reviewButton);
        }
      }
      const instruction =
        state.cursor <= review.exit
          ? 'Confira a lista antes de ' + gateLabels[chapterExits[review.chapter]] + '.'
          : 'Você já passou pela última janela de exploração deste capítulo.';
      notice.append(
        element(
          'p',
          instruction +
            ' ' +
            (pending.length
              ? pending.length + ' secundária(s) por marcar.'
              : 'Revisão encerrada. Veja o total concluído na lista.'),
        ),
      );
    }
    const list = section(
      'side-' + review.chapter,
      'Secundárias do capítulo ' +
        review.chapter +
        ' · ' +
        review.rows.filter((q) => cutoffStatus(q.id) === 'done').length +
        ' de ' +
        review.rows.length,
    );
    if (review.closing && pending.length) list.open = true;
    list.append(
      element(
        'p',
        'Marque cada missão depois de concluí-la no jogo. O capítulo indica quando o roteiro recomenda fazê-la. Algumas continuam disponíveis depois.',
      ),
    );
    if (!review.closing) {
      const due = review.rows.filter((q) => q.number <= Number(missions[state.cursor].id.split('-')[1]));
      const future = element('details');
      future.dataset.section = 'upcoming-' + review.chapter;
      future.open = opened.has(future.dataset.section);
      future.append(element('summary', 'Mostrar os próximos desvios · pode revelar nomes'));
      for (const q of due.sort((a, b) => a.number - b.number)) addRow(list, sideEntry(q));
      for (const q of review.rows.filter((q) => !due.includes(q)).sort((a, b) => a.number - b.number))
        addRow(future, sideEntry(q));
      if (due.length < review.rows.length) list.append(future);
    } else {
      const completed = review.rows.filter((q) => cutoffStatus(q.id) !== 'open');
      for (const q of [...pending, ...completed]) addRow(list, sideEntry(q));
    }
    const available = cutoffs.filter(
      (r) => +r.start.split('-')[0] === review.chapter && (!r.edition || state.ultimate),
    );
    if (review.closing) {
      const groups = [
        ['Veículos', vehicles],
        ['Itens', inventory],
        ['Convites', ['clockout', 'yago', 'eddie', 'shayna']],
      ];
      for (const [name, ids] of groups) {
        const selected = [
          ...new Set([...available, ...review.rows].map((r) => r.id).filter((id) => ids.includes(id))),
        ];
        if (selected.length)
          notice.append(
            element(
              'div',
              name +
                ' · ' +
                selected.filter((id) => cutoffStatus(id) === 'done').length +
                '/' +
                selected.length,
            ),
          );
      }
      if (hasOpenDeadline())
        notice.append(element('strong', 'Avanço bloqueado · revise as pendências abaixo.'));
    }
  }
  const unlocked = cutoffs.filter(
    (r) => missions.findIndex((m) => m.id === r.start) <= state.cursor && (!r.edition || state.ultimate),
  );
  const items = unlocked.filter((r) => vehicles.includes(r.id) || inventory.includes(r.id));
  if (missions.findIndex((m) => m.id === '4-9') <= state.cursor)
    items.push(sideEntry(sidequests.find((q) => q.id === 'side-drequans-gift')));
  const tempesta = sidequests.find((q) => q.id === 'side-collect-the-tempesta');
  if (missions.findIndex((m) => m.id === '3-21') <= state.cursor) items.push(sideEntry(tempesta));
  if (items.length) {
    const bag = section(
      'bag',
      'Veículos e itens especiais · ' +
        items.filter((r) => cutoffStatus(r.id) === 'done').length +
        '/' +
        items.length,
    );
    bag.append(
      element(
        'p',
        'Confirme a coleta ou uso. Para conservar um veículo, confira o registro e a garagem no jogo antes da mudança de capítulo.',
      ),
    );
    for (const item of items) addRow(bag, item);
  }
  const older = sidequests.filter(
    (q) =>
      (!review || q.chapter < review.chapter) &&
      (!q.edition || state.ultimate) &&
      cutoffStatus(q.id) !== 'done',
  );
  if (older.length) {
    const list = section(
      'older-sides',
      'Secundárias de capítulos anteriores · ' + older.length + ' por marcar',
    );
    if (review?.chapter === 5 && review.closing) list.open = true;
    for (const q of older) addRow(list, sideEntry(q));
  }
  const rows = relevantCutoffs(state.cursor, state.ultimate === true);
  if (review?.closing) {
    const pastOpen = cutoffs.filter(
      (r) =>
        +r.start.split('-')[0] === review.chapter &&
        (!r.edition || state.ultimate) &&
        missions.findIndex((m) => m.id === r.end) < state.cursor &&
        cutoffStatus(r.id) === 'open',
    );
    if (pastOpen.length)
      notice.append(
        element(
          'p',
          'Confira também ' +
            pastOpen.length +
            ' janela(s) anterior(es) abaixo. Pode ser preciso voltar a um save.',
        ),
      );
  }
  const urgent = rows.filter((r) => r.urgent && cutoffStatus(r.id) === 'open');
  if (urgent.length) {
    const box = element('aside');
    box.className = 'deadline-now';
    if (missions[state.cursor].id === '1-10')
      box.append(
        element('p', 'Termine Feng Shui no jogo. Faça os preparativos abaixo antes de abrir Coming Home.'),
      );
    box.append(
      element('strong', 'Confira no jogo antes de avançar'),
      element(
        'p',
        'Se o jogo permitir, faça um save em outro slot. Marque cada pendência depois de resolvê-la no jogo para liberar o avanço.',
      ),
    );
    for (const row of urgent) {
      box.append(
        element(
          'small',
          row.when === 'before' ? 'Antes de ' + gateLabels[row.end] : 'Durante a missão atual',
        ),
      );
      addRow(box, row);
    }
    root.prepend(box);
  }
  const timed = rows.filter(
    (r) =>
      ['clockout', 'yago', 'eddie', 'shayna'].includes(r.id) && cutoffStatus(r.id) === 'open' && !r.urgent,
  );
  if (timed.length) {
    const box = element('aside');
    box.append(element('strong', 'Convite temporário · confira o celular no jogo'));
    for (const r of timed) box.append(element('p', r.action));
    root.append(box);
  }
  const nextMission = missions[state.cursor + 1];
  if (nextMission) {
    const upcoming = cutoffs.filter(
      (r) =>
        r.when === 'during' &&
        r.end === nextMission.id &&
        cutoffStatus(r.id) === 'open' &&
        (!r.edition || state.ultimate),
    );
    if (upcoming.length)
      root.append(
        element(
          'p',
          'Antes da próxima missão, guarde um save separado se puder. Há ' +
            upcoming.length +
            ' oportunidade(s) durante a missão; a instrução aparecerá ao avançar.',
        ),
      );
  }
  const rest = rows.filter((r) => !urgent.includes(r));
  const list = section(
    'chapter',
    'Perdíveis do capítulo · ' + rows.filter((r) => cutoffStatus(r.id) === 'open').length + ' pendentes',
  );
  list.append(
    element(
      'p',
      'As oportunidades aparecem junto à etapa correspondente. Se surgir uma ampulheta ou ligação temporária no jogo, priorize-a imediatamente.',
    ),
  );
  const pref = element('label'),
    toggle = element('input');
  toggle.type = 'checkbox';
  toggle.checked = state.ultimate === true;
  toggle.onchange = () => {
    state.ultimate = toggle.checked;
    save();
    render(false);
  };
  pref.append(toggle, document.createTextNode(' Incluir extras da Ultimate Edition'));
  list.append(pref);
  for (const row of rest) addRow(list, row);
  const past = cutoffs.filter(
    (r) =>
      (!r.edition || state.ultimate) &&
      missions.findIndex((m) => m.id === r.end) < state.cursor &&
      cutoffStatus(r.id) !== 'done',
  );
  if (past.length) {
    const audit = section('past', 'Revisar janelas anteriores · ' + past.length);
    audit.append(
      element(
        'p',
        'O roteiro já passou por estas janelas. Confira seu save: o Companion não lê o progresso do jogo.',
      ),
    );
    for (const row of past) addRow(audit, row);
  }
}
function render(center = true) {
  const m = missions[state.cursor],
    info = guide[m?.id] || {};
  byId('chapter').textContent = m ? 'CAPÍTULO ' + m.chapter : 'CAMPANHA';
  byId('count').textContent = state.cursor + ' de ' + missions.length + ' missões percorridas';
  byId('bar').value = state.cursor;
  byId('title').textContent = m?.title || 'Roteiro principal concluído';
  byId('summary').textContent = m?.summary || 'Você pode continuar conferindo as coleções no mapa.';
  const locate = byId('locate');
  locate.hidden = !m;
  const location = m?.location;
  const kindLabel = { area: 'Área aproximada', reference: 'Referência próxima', place: 'Local da missão' }[
    m?.precision
  ];
  if (location) {
    locate.textContent = kindLabel + ' · ' + location[0];
    locate.onclick = () => map.setView([location[2], location[1]], m.precision === 'area' ? 3 : 6);
  }
  byId('instruction').textContent =
    m?.id === '1-3' ? 'Paradas sugeridas antes de continuar' : info.stops ? 'Paradas do roteiro' : '';
  byId('warning').hidden = !info.warning;
  byId('warning').textContent = info.warning || '';
  if (typeof hiddenGuide !== "undefined") hiddenGuide.draw();
  renderGoals();
  renderDeadlines();
  byId('next').disabled = !m || hasOpenDeadline();
  byId('undo').disabled = !state.cursor;
  const box = byId('stops');
  box.replaceChildren();
  route.clearLayers();
  const coords = [];
  const symbols = [];
  function put(xy, icon, label, title, priority) {
    const el = document.createElement('span');
    el.textContent = label;
    const marker = L.marker(xy, { icon, title, zIndexOffset: priority }).bindPopup(el).addTo(route);
    symbols.push({ marker, xy });
    return marker;
  }
  if (location) {
    const xy = [location[2], location[1]];
    const icon = L.divIcon({
      className: 'mission-pin',
      html: mapGlyph('mission'),
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    put(xy, icon, kindLabel + ' · ' + location[0], m.title, 1200);
  }
  const near = nearbyStops(m);
  const side = suggested(m)[0];
  const ref = side && sideEntry(side).poi;
  if (ref) {
    const p = points.get(ref);
    if (p[1] !== 'area')
      put(
        [p[4], p[3]],
        L.divIcon({ className: 'pin detour-pin', html: 'D', iconSize: [28, 28] }),
        'Referência · ' + p[2],
        side.title,
        1050,
      );
  }
  for (const [id, label] of [...(info.stops || []), ...near]) {
    if (near.length && id === near[0][0]) {
      const heading = document.createElement('p');
      heading.textContent = 'Por perto · confira o acesso no jogo';
      box.append(heading);
    }
    const p = points.get(id),
      xy = [p[4], p[3]];
    coords.push(xy);

    const marker = put(
      xy,
      L.divIcon({
        className: 'pin',
        html: mapGlyph(p[1]) + '<sup>' + coords.length + '</sup>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
      label,
      label,
      1100,
    );
    const row = document.createElement('div');
    row.className = 'stop';
    const check = document.createElement('input');
    check.type = 'checkbox';
    const key = categories[p[1]] ? id : m.id + '/' + id;
    check.checked = checked.has(key);
    check.setAttribute('aria-label', 'Marcar parada: ' + label);
    check.onchange = () => record(key, check.checked);
    const b = document.createElement('button');
    b.textContent = coords.length + '. ' + label;
    b.onclick = () => {
      map.setView(xy, 5);
      marker.openPopup();
    };
    row.append(check, b);
    box.append(row);
  }
  if (coords.length && location)
    L.polyline([[location[2], location[1]], ...coords], {
      color: '#64dcbb',
      weight: 3,
      dashArray: '5 8',
      interactive: false,
    }).addTo(route);
  if (render.layout) map.off('zoomend', render.layout);
  const leaders = L.layerGroup().addTo(route);
  render.layout = () => {
    leaders.clearLayers();
    const used = [];
    for (const { marker, xy } of symbols) {
      const at = map.project(xy),
        display = at.clone();
      while (used.some((p) => Math.abs(p.x - display.x) < 34 && Math.abs(p.y - display.y) < 34))
        display.y -= 35;
      used.push(display);
      const pos = map.unproject(display);
      marker.setLatLng(pos);
      if (!display.equals(at))
        L.polyline([xy, pos], { color: '#254945', weight: 1.5, interactive: false }).addTo(leaders);
    }
  };
  map.on('zoomend', render.layout);
  if (center && location) {
    const home = [location[2], location[1]];
    // Keep the current mission in focus. Optional visits can be explored individually.
    if (m.id === '1-3') map.fitBounds([home, ...coords], { padding: [48, 65], maxZoom: 6 });
    else map.setView(home, m.precision === 'area' ? 3 : 5);
  }
  render.layout();
}
function move(n) {
  if (n > 0 && hasOpenDeadline()) return;
  state.cursor = Math.max(0, Math.min(missions.length, state.cursor + n));
  save();
  render();
}
byId('next').onclick = () => move(1);
byId('undo').onclick = () => move(-1);
byId('replan').onclick = () => {
  for (const key of checked) if (key.startsWith('later/')) checked.delete(key);
  save();
  render();
  byId('deadlines').scrollIntoView({ block: 'start' });
};
