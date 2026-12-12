const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v != null) node.setAttribute(k, v);
  }
  for (const kid of kids) if (kid != null) node.append(kid);
  return node;
};

const fmtInt = new Intl.NumberFormat('pt-BR');
const app = { view: null, campaign: null, state: null, map: null, mapData: null, layers: {}, fix: false, selected: null, placesOn: true };

async function api(path, options = {}) {
  if(path.startsWith('/api/state/') && options.body && app.state){
    options.body=JSON.stringify({...JSON.parse(options.body),revision:app.state.revision??0});
  }
  const res = await fetch(path, {
    ...options,
    headers: { 'content-type': 'application/json', ...(options.headers ?? {}) },
  });
  if (res.status === 401) {
    openPin();
    throw new Error('PIN necessário');
  }
  const data = await res.json().catch(() => ({}));
  if(res.status===409 && options.body && app.campaign)await loadState();
  if (!res.ok) throw new Error(data.error ?? `falha ${res.status}`);
  return data;
}

/* ---------- toast ---------- */
function toast(message, kind = 'warn', ms = 7000) {
  const node = el('div', { class: `toast ${kind}`, role: 'status', text: message });
  $('#toasts').append(node);
  setTimeout(() => node.remove(), ms);
}

function warningText(w) {
  if (w.kind === 'skipped') return `Pulado por estar fora de ordem: ${w.title}`;
  if (w.kind === 'orphan') return `Pré-requisito pulado: "${w.title}" ainda trava um passo adiante.`;
  if (w.kind === 'done') return 'Roteiro concluído.';
  return w.title;
}

/* ---------- pin ---------- */
function openPin() {
  if ($('#dlg-pin').open) return;
  $('#dlg-pin').showModal();
}
$('#pin-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#pin-err').textContent = '';
  const res = await fetch('/api/pin', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pin: $('#pin-input').value }),
  });
  if (res.ok) location.reload();
  else $('#pin-err').textContent = 'PIN incorreto';
});

/* ---------- map ---------- */
const ll = (x, y) => L.latLng(-y, x);
const NATIVE_ZOOM = 5;
const PHASE_LABEL = { day: 'Dia', night: 'Noite', both: 'Dia ou noite', unknown: 'Fase variável' };

function icon(kind, label) {
  return L.divIcon({
    className: `pin ${kind}`,
    html: `<span role="img" aria-label="${String(label).replace(/"/g, '&quot;')}"></span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });
}

function initMap(mapData) {
  app.mapData = mapData;
  const { width, height } = mapData.config;
  const bounds = L.latLngBounds(ll(0, 0), ll(width, height));
  const atlasCrs = L.extend({}, L.CRS.Simple, {
    scale: (zoom) => Math.pow(2, zoom - NATIVE_ZOOM),
    zoom: (scale) => Math.log2(scale) + NATIVE_ZOOM,
  });
  const map = L.map('map', {
    crs: atlasCrs,
    minZoom: 0,
    maxZoom: 6,
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    wheelPxPerZoomLevel: 90,
    maxBounds: bounds,
    maxBoundsViscosity: 1,
    attributionControl: false,
  });
  L.tileLayer('/tiles/{z}/{x}/{y}.webp', {
    tileSize: 512,
    minZoom: 0,
    maxZoom: 6,
    maxNativeZoom: 5,
    noWrap: true,
    bounds,
  }).addTo(map);
  L.control
    .attribution({ prefix: false, position: 'topright' })
    .addAttribution('Mapa: <a href="https://dawnwalkergameguide.wiki/map" target="_blank" rel="noreferrer">dawnwalkergameguide.wiki</a> · contornos: <a href="https://dawnwalker.org/maps/vale-sangora" target="_blank" rel="noreferrer">dawnwalker.org</a>')
    .addTo(map);
  map.fitBounds(bounds);

  app.map = map;
  app.layers.regions = L.layerGroup().addTo(map);
  app.layers.places = L.layerGroup().addTo(map);
  app.layers.route = L.layerGroup().addTo(map);
  app.layers.path = L.layerGroup().addTo(map);

  drawRegions(mapData.regions);
  drawPlaces(mapData.markers);
  buildLayerList(mapData.categories);
  map.on('zoomend', applyPlacesVisibility);
  applyPlacesVisibility();
}

function applyPlacesVisibility() {
  if (!app.map) return;
  const show = app.placesOn && app.map.getZoom() >= 4;
  if (show && !app.map.hasLayer(app.layers.places)) app.map.addLayer(app.layers.places);
  if (!show && app.map.hasLayer(app.layers.places)) app.map.removeLayer(app.layers.places);
}

function drawRegions(regions) {
  if (!regions?.length) return;
  for (const r of regions) {
    const rings = (r.polygons ?? []).map(poly => poly.map(ring => ring.map(([x, y]) => ll(x, y))));
    if (!rings.length) continue;
    const shape = L.polygon(rings, { color: '#c9a86666', weight: 1, fillColor: '#c9a866', fillOpacity: 0.03, dashArray: '3 6', interactive: false });
    app.layers.regions.addLayer(shape);
  }
}

function drawPlaces(markers) {
  for (const m of markers) {
    if (m.layer !== 'places') continue;
    const marker = L.marker(ll(m.x, m.y), { icon: icon('place', m.name), keyboard: true, title: m.name });
    marker.bindTooltip(m.name, { direction: 'top', offset: [0, -14] });
    marker.on('click', () => showDetail(m));
    app.layers.places.addLayer(marker);
  }
}

function buildLayerList(categories) {
  const list = $('#layer-list');
  list.replaceChildren();
  const places = categories.filter((c) => c.layer === 'places');
  const wrap = el('div');
  wrap.append(el('p', { class: 'tag', text: 'Lugares: santuários, lojas, covis, acampamentos' }));
  const placeBox = el('label', { style: 'display:flex;gap:8px;align-items:center;min-height:40px' });
  const placeInput = el('input', { type: 'checkbox' });
  placeInput.checked = true;
  placeInput.addEventListener('change', () => {
    app.placesOn = placeInput.checked;
    applyPlacesVisibility();
  });
  placeBox.append(placeInput, el('span', { text: `${places.length} categorias de lugar` }));
  wrap.append(placeBox);
  list.append(wrap);

  const regionBox = el('label', { style: 'display:flex;gap:8px;align-items:center;min-height:40px' });
  const regionInput = el('input', { type: 'checkbox' });
  regionInput.checked = true;
  regionInput.addEventListener('change', () => {
    if (regionInput.checked) app.map.addLayer(app.layers.regions);
    else app.map.removeLayer(app.layers.regions);
  });
  regionBox.append(regionInput, el('span', { text: 'Contornos de região' }));
  list.append(regionBox);
}

function showDetail(m) {
  app.selected = m;
  $('#d-title').textContent = m.name;
  const body = $('#d-body');
  body.replaceChildren();
  const meta = el('div', { class: 'meta' });
  if (m.category) meta.append(el('span', { class: 'tag', text: m.category }));
  if (m.region) meta.append(el('span', { class: 'tag', text: m.region }));
  if (m.phase) meta.append(el('span', { class: `tag phase-${m.phase}`, text: PHASE_LABEL[m.phase] ?? m.phase }));
  if (m.elevation) meta.append(el('span', { class: 'tag', text: `${fmtInt.format(Math.round(m.elevation))} m` }));
  body.append(meta);
  if (m.description) body.append(el('p', { class: 'instruction', text: m.description }));
  if (m.quest) body.append(el('p', { class: 'tag', text: `Missão: ${m.quest}` }));
  if (m.corrected) body.append(el('p', { class: 'save', text: 'Posição corrigida por você.' }));
  const foot = $('#d-foot');
  foot.replaceChildren(el('button', { value: 'close', text: 'Fechar' }));
  foot.append(el('button', { class: 'ghost', type: 'button', text: 'Ir até aqui', onclick: () => app.map.flyTo(ll(m.x, m.y), 4.5, { duration: 0.7 }) }));
  if(status==='pending' && step.optional)foot.append(el('button',{type:'button',text:'Incompatível com minha escolha',onclick:()=>setStatus(step.id,'excluded')}));
  $('#dlg-detail').showModal();
}

/* ---------- route on map ---------- */
function renderMapRoute() {
  if (!app.map || !app.state) return;
  app.layers.route.clearLayers();
  app.layers.path.clearLayers();
  const { campaign, state } = app;
  campaign.steps.slice(0, app.view.revealLimit).forEach((step, i) => {
    const status = state.status[step.id];
    const kind = status === 'done' ? 'done' : step.id === state.cursor ? 'now' : 'next';
    const marker = L.marker(ll(step.x, step.y), {
      icon: icon(kind, step.title),
      draggable: app.fix,
      zIndexOffset: kind === 'now' ? 500 : 0,
      title: step.title,
    });
    if (app.fix) {
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        savePosition(step, p.lng, -p.lat);
      });
    }
    marker.on('click', () => {
      app.selected = { ...step, marker };
      app.map.setView(marker.getLatLng(), Math.max(app.map.getZoom(), 5), { animate: true });
      if (app.fix) toast('Arraste para corrigir; soltar salva.', 'ok', 3000);
    });
    marker.bindTooltip(el("span", { text: `${i + 1}. ${step.title}` }), { direction: 'top', offset: [0, -18] });
    app.layers.route.addLayer(marker);
  });

  if (app.view.current) drawPath(app.view.current);
}

function nearestShrine(point) {
  let best = null;
  let bestD = Infinity;
  for (const m of app.mapData.markers) {
    if (m.category !== 'shrines') continue;
    const d = (m.x - point.x) ** 2 + (m.y - point.y) ** 2;
    if (d < bestD) { bestD = d; best = m; }
  }
  return best;
}

function drawPath(to) {
  const shrine = nearestShrine(to);
  if (!shrine) return;
  L.polyline([ll(shrine.x, shrine.y), ll(to.x, to.y)], { color: '#c9a866', weight: 2, dashArray: '6 8', opacity: 0.8 }).addTo(app.layers.path);
  L.marker(ll(shrine.x, shrine.y), { icon: icon('place', 'Santuário de saída'), title: 'Santuário de saída' })
    .bindTooltip('Santuário mais próximo', { direction: 'top' })
    .addTo(app.layers.path);
}

async function savePosition(step, x, y) {
  try {
    await api('/api/positions', { method: 'POST', body: JSON.stringify({ id: step.id, x, y }) });
    const target = app.campaign.steps.find((s) => s.id === step.id);
    if (target) Object.assign(target, { x, y });
    if (app.view.current?.id === step.id) Object.assign(app.view.current, { x, y });
    renderMapRoute();
    toast('Posição corrigida.', 'ok', 2200);
  } catch (e) {
    toast(e.message);
  }
}

const placeTypes = {
  shrines:'Santuário', towers:'Torre', 'monster-lairs':'Covil', 'ancient-circles':'Círculo antigo',
  'destroyed-shrines':'Santuário destruído', 'people-in-danger':'Pessoa em perigo',
  'bandit-camps':'Acampamento de bandidos', 'soldier-camps':'Acampamento militar',
  'soldier-pickets':'Posto militar', 'curious-houses':'Casa curiosa', 'haunted-sites':'Local assombrado',
  wisps:'Fogo-fátuo', banners:'Estandarte', pillories:'Pelourinho', armorers:'Armeiro',
  blacksmiths:'Ferreiro', 'general-stores':'Loja', 'food-vendors':'Alimentos',
  'silver-traders':'Comerciante de prata', 'witchcraft-vendors':'Feitiçaria', gates:'Portão',
  buildings:'Construção', medics:'Médico', settlements:'Povoado', taverns:'Taverna', swordmasters:'Professor'
};

$('#map-hint').addEventListener('click', () => {
  const current = app.view?.current;
  if (current) focusOn(current.x, current.y, { animate: false });
});

$('#return-current').addEventListener('click', () => {
  const current = app.view.current;
  if (current) focusOn(current.x,current.y);
});

function renderExploration() {
  const {campaign, state, view} = app;
  const total = campaign.steps.reduce((sum,step)=>sum+(step.places?.length ?? 0),0);
  const index = view.current ? campaign.steps.findIndex(step=>step.id===view.current.id) : campaign.steps.length;
  const earlier = campaign.steps.slice(0,index).flatMap(step=>step.places ?? []);
  const here = [...(view.current?.places ?? [])];
  const currentPoint=view.current;
  if(currentPoint){
    const distance=new Map(app.mapData.markers.filter(m=>here.includes(m.id)).map(m=>[m.id,Math.hypot(m.x-currentPoint.x,m.y-currentPoint.y)]));
    here.sort((a,b)=>distance.get(a)-distance.get(b));
  }
  $('#explore').hidden = !total || !(earlier.length || here.length);
  if ($('#explore').hidden) return;
  const visited = new Set(state.visited ?? []);
  const markers = new Map(app.mapData.markers.map(m=>[m.id,m]));
  $('#return-current').hidden = !view.current;
  $('#explore-count').textContent = 'Desvios desta etapa ('+here.length+') · '+visited.size+'/'+total+' visitados';
  $('#earlier-places').hidden = !earlier.length;
  $('#earlier-count').textContent = 'Etapas anteriores · '+earlier.filter(id=>!visited.has(id)).length+' pendentes';
  function row(id) {
    const place = markers.get(id);
    if (!place) return null;
    const type = placeTypes[place.category] ?? 'Local';
    const title = type + ' · ' + place.name;
    const checkbox = el('input',{ type:'checkbox','aria-label':'Visitado · '+title });
    checkbox.checked = visited.has(id);
    checkbox.addEventListener('change',async()=>{
      checkbox.disabled = true;
      try {
        const result = await api('/api/state/place',{ method:'POST',
          body:JSON.stringify({campaign:campaign.id,placeId:id,visited:checkbox.checked}) });
        if (app.campaign.id === campaign.id) {
          app.state.visited = result.visited;app.state.revision=result.revision;
          renderExploration();
        }
      } catch(error) {
        checkbox.checked = !checkbox.checked;
        checkbox.disabled = false;
        toast(error.message);
      }
    });
    const button = el('button',{type:'button',class:'ghost small',text:title,onclick:()=>{
      app.map.setView(ll(place.x,place.y),5,{animate:false});
      L.popup().setLatLng(ll(place.x,place.y)).setContent(el('span',{text:title})).openOn(app.map);
    }});
    return el('div',{class:'explore-row'},checkbox,button);
  }
  $('#places-here').replaceChildren(...here.map(row).filter(Boolean));
  $('#places-before').replaceChildren(...earlier.map(row).filter(Boolean));
}


/* ---------- render ---------- */
function render() {
  const { campaign, state, view } = app;
  document.title = campaign ? `${campaign.title} — Dawnwalker` : 'Dawnwalker';
  $('#campaign-title').textContent = campaign?.id === 'vale-sangora-pt-br' ? 'Vale Sangora' : campaign?.title ?? 'Nenhuma campanha';
  $('#map-hint').disabled = !view.current;

  const p = view.progress;
  $('#pct').textContent = `${p.percent}%`;
  $('#bar').style.width = `${p.percent}%`;
  $('#counts').textContent = `${p.done} de ${p.total} principais${p.skipped ? ` · ${p.skipped} pulados` : ''}`;
  const optional=campaign.steps.filter(step=>step.optional);
  $('#spent').textContent = optional.length ? optional.filter(step=>state.status[step.id]==='done').length+'/'+optional.length+' opcionais' : p.spentSegments+' segmentos';
  const prologue = campaign.id === 'vale-sangora-pt-br' && /^vale-(00-|01-)/.test(view.current?.id ?? '') && view.current.id !== 'vale-01-26';
  $('#clock-label').textContent = prologue ? 'Prólogo' : view.clockLabel.replace(' · Dia · ', ' · ☀ ').replace(' · Noite · ', ' · ☾ ');
  $('#clock-left').textContent = prologue ? 'Antes dos 30 dias' : `${view.deadline.daysLeft} dias restantes`;
  $('#clock').classList.toggle('low', view.deadline.daysLeft <= 3);

  const cur = view.current;
  $('#cur-quest').textContent = cur?.quest ?? '—';
  $('#cur-title').textContent = cur?.title ?? (p.remaining||view.forecast?.blocked||view.recovery?.some(s=>state.status[s.id]==='skipped') ? 'Sem objetivo elegível' : 'Roteiro concluído');
  const meta = $('#cur-meta');
  meta.replaceChildren();
  if (cur) {
    if (cur.region) meta.append(el('span', { class: 'tag', text: cur.region }));
    if (cur.phase) meta.append(el('span', { class: `tag phase-${cur.phase}`, text: PHASE_LABEL[cur.phase] ?? cur.phase }));
    const cost = state.costs?.[cur.id] ?? cur.segments;
    const input = el('input', { id: 'step-cost', type: 'number', min: 0, max: 480, step: 1,
      inputmode: 'numeric', value: cost ?? '', placeholder: '?', style: 'width:5rem;min-height:44px' });
    if(!prologue)meta.append(el('label', { class: 'tag time' }, 'Segmentos ', input));
    if (cost == null) meta.append(el('span', {class:'tag', text:'Confira a ampulheta. Deixe em branco para registrar como incerto.'}));
    if (cur.optional) meta.append(el('span', { class: 'tag', text: 'opcional' }));
  }
  $('#cur-instruction').textContent = cur?.instruction ?? '';
  const reqs = $('#cur-reqs');
  reqs.replaceChildren();
  for (const r of cur?.requirements ?? []) reqs.append(el('li', { text: r }));
  $('#cur-check').hidden = !cur?.check;
  $('#cur-check').textContent = cur?.check ? `Critério de conclusão: ${cur.check}` : '';
  $('#btn-complete').disabled = !cur;
  $('#btn-skip').disabled = !cur;

  const next = view.next;
  $('#next-card').classList.toggle('on', Boolean(next));
  $('#next-title').textContent = next ? next.title : '—';
  $('#next-hint').textContent = next ? [next.region, PHASE_LABEL[next.phase] ?? next.phase].filter(Boolean).join(' · ') : '';

  const hazards = $('#hazard-slot');
  hazards.replaceChildren();
  for (const h of view.hazards) {
    const box = el('div', { class: 'hazard', role: 'alert' });
    box.append(el('b', { text: `${h.kind === 'cutoff' ? 'Corte' : 'Perecível'}: ${h.title}` }));
    if (h.detail) box.append(el('p', { text: h.detail }));
    if (h.save) box.append(el('p', { class: 'save', text: `Salve antes: ${h.save}` }));
    if (h.spoiler) box.append(el('details', {}, el('summary', { text: 'Spoiler' }), el('p', { text: h.spoiler })));
    hazards.append(box);
  }

  renderPlanner(prologue);
  renderRoute();
  renderLog();
  renderMissables();
  renderExploration();
  renderMapRoute();

  const hidden = campaign.steps.length - app.view.revealLimit;
  $('#hidden-note').textContent = hidden > 0 ? `${hidden} passo(s) oculto(s) para evitar spoiler.` : '';
  $('#detail-note').textContent = cur ? (state.peek ? 'Prévia total ativa.' : 'Só o objetivo atual e o próximo aparecem.') : '';
}

function statusMark(status) {
  if (status === 'done') return '✓';
  if (status === 'skipped') return '»';
  if (status === 'excluded') return '×';
  return '·';
}

function renderRoute() {
  const { campaign, state } = app;
  const list = $('#route');
  list.replaceChildren();
  campaign.steps.forEach((step, i) => {
    const status = state.status[step.id];
    const locked = i >= app.view.revealLimit && !status;
    const li = el('li', { class: [status ?? '', step.id === state.cursor ? 'now' : '', locked ? 'locked' : ''].join(' ').trim() });
    const btn = el(
      'button',
      { class: 'step', type: 'button' },
      el('span', { class: 'mark', text: statusMark(status) }),
      el('span', {}, el('span', { class: 't', text: locked ? '???' : step.title }), el('span', { class: 's', text: locked ? 'oculto' : [step.region, step.optional ? 'opcional' : null].filter(Boolean).join(' · ') })),
      el('span', { class: 'cost', text: locked ? '' : `${state.costs?.[step.id] ?? step.segments ?? "?"}▮` }),
    );
    btn.addEventListener('click', () => openStep(step, i, locked));
    li.append(btn);
    list.append(li);
  });
}

function openStep(step, index, locked) {
  if (locked) {
    toast('Passo oculto. Use "Espiar à frente" para revelar.', 'ok', 3200);
    return;
  }
  focusOn(step.x, step.y);
  const status = app.state.status[step.id] ?? 'pending';
  $('#d-title').textContent = `${index + 1}. ${step.title}`;
  const body = $('#d-body');
  body.replaceChildren();
  if (step.quest) body.append(el('p', { class: 'tag', text: step.quest }));
  if (step.instruction) body.append(el('p', { class: 'instruction', text: step.instruction }));
  if (step.check) body.append(el('p', { class: 'check', text: `Critério: ${step.check}` }));
  if (step.source) body.append(el('p', { class: 's', text: `Fonte: ${step.source}` }));
  const foot = $('#d-foot');
  foot.replaceChildren(el('button', { value: 'close', text: 'Fechar' }));
  if (status !== 'done') foot.append(el('button', { type: 'button', class: 'primary', text: 'Concluir este passo', onclick: () => completeStep(step.id) }));
  const label = status === 'excluded' ? 'Reabrir alternativa' : status === 'done' ? 'Reabrir (voltar a pendente)' : status === 'skipped' ? 'Voltar a pendente' : 'Marcar como pulado';
  foot.append(el('button', { type: 'button', class: 'ghost', text: label, onclick: () => setStatus(step.id, status === 'pending' ? 'skipped' : 'pending') }));
  if(status==='pending' && step.optional)foot.append(el('button',{type:'button',text:'Incompatível com minha escolha',onclick:()=>setStatus(step.id,'excluded')}));
  $('#dlg-detail').showModal();
}

function renderLog() {
  const list = $('#log-list');
  list.replaceChildren();
  const entries = [...(app.state.log ?? [])].reverse().slice(0, 40);
  if (!entries.length) {
    list.append(el('li', {}, el('span', { class: 's', text: 'Nada registrado ainda.' })));
    return;
  }
  for (const e of entries) {
    const when = new Date(e.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const label = e.type === 'complete' ? `Concluído: ${e.quest}` : e.type === 'skip' ? `Pulado: ${e.quest}` : e.type === 'undo' ? 'Desfeito' : e.type === 'clock' ? `Relógio: dia ${e.day} · ${e.segment}h` : e.type === 'recalculate' ? 'Roteiro recalculado' : `Correção: ${e.stepId}`;
    list.append(el('li', {}, el('span', { class: 't', text: label }), el('span', { class: 's', text: when })));
  }
}

function renderMissables() {
  const box = $('#miss-list');
  box.replaceChildren();
  if (!app.view) return;
  const items = app.campaign.steps.slice(0, app.view.revealLimit)
    .filter(step => step.missable)
    .map(step => ({ ...step.missable, stage: step.title, safeAction: step.missable.detail }));
  if (!items.length) { box.append(el('p', { class: 'locked', text: 'Nenhum perecível mapeado.' })); return; }
  const order = ['prologue', 'timed', 'companions', 'choices', 'rewards', 'point'];
  const stages = { prologue: 'Prologue', timed: 'Janela temporal', companions: 'Companheiros', choices: 'Escolhas', rewards: 'Recompensas', point: 'Ponto de não retorno' };
  items
    .slice()
    .sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage))
    .forEach((m) => {
      const art = el('article', {});
      art.append(el('span', { class: 'stage', text: stages[m.stage] ?? m.stage }));
      art.append(el('h3', { text: m.title }));
      art.append(el('p', { text: m.safeAction }));
      if (m.cutoff) art.append(el('p', { text: `Dispara em: ${m.cutoff}` }));
      art.append(el('details', {}, el('summary', { text: 'Spoiler' }), el('p', { text: m.spoiler })));
      box.append(art);
    });
}

/* ---------- actions ---------- */
async function completeStep(stepId = app.view?.current?.id) {
  if (!stepId) return;
  if(stepId!==app.view.current?.id && !confirm('Registrar fora de ordem pode pular objetivos anteriores. Continuar?'))return;
  if(stepId==='vale-10-01'){
    const left=app.campaign.steps.filter(s=>!s.id.startsWith('vale-10-')&&!['done','excluded'].includes(app.state.status[s.id]));
    if(left.length&&!confirm('Há '+left.length+' etapas pendentes ou puladas. Volte para revisá-las ou confirme se quer iniciar o final.'))return;
  }
  try {
    const input = $('#step-cost');
    const current = stepId === app.view.current?.id;
    if (current && input && !input.reportValidity()) return;
    const segments = current && input && input.value!=='' ? Number(input.value) : undefined;
    const data = await api('/api/state/complete', { method: 'POST', body: JSON.stringify({ stepId, segments, refund:current && !!$('#refund')?.checked, campaign: app.campaign.id }) });
    applyView(data);
    $('#dlg-detail').close();
    for (const w of data.warnings ?? []) toast(warningText(w));
    if (!data.warnings?.length) toast('Objetivo registrado.', 'ok', 2400);
    if (data.current) {
      focusOn(data.current.x, data.current.y);
      $('#cur-title').focus({ preventScroll: true });
    }
  } catch (e) {
    toast(e.message);
  }
}

async function setStatus(stepId, status) {
  try {
    const data = await api('/api/state/set', { method: 'POST', body: JSON.stringify({ stepId, status, campaign: app.campaign.id }) });
    applyView(data);
    if (data.current) focusOn(data.current.x, data.current.y);
    $('#dlg-detail').close();
  } catch (e) {
    toast(e.message);
  }
}

$('#btn-complete').addEventListener('click', () => completeStep());
$('#btn-skip').addEventListener('click', async () => {
  const id = app.view?.current?.id;
  if (!id) return;
  try {
    const data = await api('/api/state/skip', { method: 'POST', body: JSON.stringify({ stepId: id, campaign: app.campaign.id }) });
    applyView(data);
    if (data.current) focusOn(data.current.x, data.current.y);
    toast('Passo pulado.');
  } catch (e) {
    toast(e.message);
  }
});

$('#btn-peek').addEventListener('click', async () => {
  const value = !app.state?.peek;
  const data = await api('/api/state/peek', { method: 'POST', body: JSON.stringify({ value, campaign: app.campaign.id }) });
  applyView(data);
});

$('#btn-fix').addEventListener('click', () => {
  app.fix = !app.fix;
  $('#btn-fix').setAttribute('aria-pressed', String(app.fix));
  renderMapRoute();
  toast(app.fix ? 'Modo correção: arraste um pino para o lugar certo.' : 'Modo correção encerrado.', 'ok', 3200);
});

$('#btn-layers').addEventListener('click', () => $('#dlg-layers').showModal());

/* ---------- menu ---------- */
let bootstrap = null;

function renderCampaignSelect() {
  const sel = $('#sel-campaign');
  sel.replaceChildren();
  for (const c of bootstrap.campaigns) sel.append(el('option', { value: c.id, text: `${c.title} (${c.steps} passos)` }));
  if (app.campaign) sel.value = app.campaign.id;
}

$('#btn-menu').addEventListener('click', () => {
  renderCampaignSelect();
  $('#in-day').value = app.state?.clock.day ?? 1;
  $('#in-seg').value = app.state?.clock.segment ?? 0;
  $('#chk-recalc').checked = false;
  $('#menu-err').textContent = '';
  $('#dlg-menu').showModal();
});

$('#btn-save-menu').addEventListener('click', async () => {
  $('#menu-err').textContent = '';
  try {
    const chosen = $('#sel-campaign').value;
    if (chosen && chosen !== app.campaign?.id) {
      await api('/api/active', { method: 'POST', body: JSON.stringify({ id: chosen }) });
      await loadState(chosen);
      $('#dlg-menu').close();
      return;
    }
    const recompute = $('#chk-recalc').checked;
    if (!recompute && Number($('#in-day').value) === app.state.clock.day &&
        Number($('#in-seg').value) === app.state.clock.segment) {
      $('#dlg-menu').close();
      return;
    }
    const data = await api('/api/state/clock', {
      method: 'POST',
      body: JSON.stringify({ day: Number($('#in-day').value), segment: Number($('#in-seg').value), recomputeClock: recompute, campaign: app.campaign.id }),
    });
    applyView(data);
    $('#dlg-menu').close();
  } catch (e) {
    $('#menu-err').textContent = e.message;
  }
});

$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (file) $('#import-text').value = await file.text();
});

$('#import-text').addEventListener('change', async () => {
  const raw = $('#import-text').value.trim();
  if (!raw) return;
  $('#import-err').textContent = '';
  try {
    const parsed = JSON.parse(raw);
    if (!confirm(`Importar "${parsed.title ?? parsed.id}"?`)) return;
    await api('/api/campaigns', { method: 'POST', body: JSON.stringify(parsed) });
    await api('/api/active', { method: 'POST', body: JSON.stringify({ id: parsed.id }) });
    bootstrap = await api('/api/bootstrap');
    await loadState(parsed.id);
    $('#dlg-menu').close();
    toast('Campanha importada.', 'ok');
  } catch (err) {
    $('#import-err').textContent = err.message;
  }
});

async function menuAction(path, extra = {}) {
  try {
    const data = await api(path, { method: 'POST', body: JSON.stringify({ ...extra, campaign: app.campaign.id }) });
    applyView(data);
    $('#dlg-menu').close();
    if (data.current) focusOn(data.current.x, data.current.y);
    for (const w of data.warnings ?? []) toast(warningText(w));
  } catch (e) {
    $('#menu-err').textContent = e.message;
  }
}
$('#btn-recalc').addEventListener('click', () => menuAction('/api/state/recalc'));
$('#btn-undo').addEventListener('click', () => menuAction('/api/state/undo'));
$('#btn-reset').addEventListener('click', () => {
  if (confirm('Reiniciar o progresso desta campanha?')) menuAction('/api/state/reset');
});

/* ---------- boot ---------- */
function applyView(view) {
  if (app.state?.cursor !== view.state.cursor) {
    $('#explore').open = false;
    $('#earlier-places').open = false;
    app.map?.closePopup();
  }
  if(view.current?.id==='vale-10-01' && app.view?.current?.quest!==view.current.quest && app.map)focusOn(view.current.x,view.current.y);
  app.view = view;
  app.state = view.state;
  app.campaign = view.campaign;
  $('#btn-peek').textContent = view.state.peek ? 'Ocultar à frente' : 'Espiar à frente';
  render();
}

function focusOn(x, y, { animate = true } = {}) {
  app.map.closePopup();
  app.map.invalidateSize({ pan: false, animate: false });
  app.map.setView(ll(x, y), NATIVE_ZOOM, { animate, duration: 0.45 });
}

async function loadState(id = app.campaign.id) {
  const data = await api(`/api/state?campaign=${encodeURIComponent(id)}`);
  applyView(data);
  if (app.view.current) focusOn(app.view.current.x, app.view.current.y, { animate: false });
}

async function boot() {
  try {
    bootstrap = await api('/api/bootstrap');
    const mapData = await api('/api/map');
    initMap(mapData);
    renderMissables();

    const activeId = bootstrap.settings.activeCampaign ?? bootstrap.campaigns[0]?.id;
    if (!activeId) {
      $('#campaign-title').textContent = 'Importe uma campanha';
      $('#cur-title').textContent = 'Nenhuma campanha disponível';
      $('#btn-menu').click();
      return;
    }
    if (!bootstrap.settings.activeCampaign) await api('/api/active', { method: 'POST', body: JSON.stringify({ id: activeId }) });
    app.campaign = { id: activeId };
    await loadState();
  } catch (e) {
    toast(e.message, 'warn', 12000);
  }
}

boot();
setInterval(async()=>{
  if(!app.state||document.hidden||document.querySelector('dialog[open]')||document.activeElement?.matches('input,select'))return;
  const id=app.campaign.id;
  try{
    const info=await api('/api/revision?campaign='+encodeURIComponent(id));
    if(app.campaign.id===id && info.revision!==(app.state.revision??0))await loadState(id);
  }catch{ /* The next poll retries when the Mac is reachable. */ }
},8000);
