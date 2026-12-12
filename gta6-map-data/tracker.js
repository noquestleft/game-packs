const goals = [
  ['História', 1],
  ['Tarefas opcionais do jogo', 100],
  ['Operações de gangues', 39],
  ['Bancos', 22],
  ['Financeiras', 7],
  ['Vitrines', 34],
  ['Assaltos a lojas', 50],
  ['Narcóticos vendidos ($)', 100000],
  ['Joias vendidas ($)', 100000],
  ['Notas marcadas vendidas ($)', 250000],
  ['Cofres principais', 8],
  ['Veículos vendidos ($)', 200000],
  ['Conjuntos de Kenton', 5],
  ['Conjuntos de cartas', 15],
  ['Locais WAiNK', 100, 'waink'],
  ['Descobertas subaquáticas', 33, 'underwater'],
  ['Leituras distintas', 30],
  ['Locais de meditação', 15],
  ['Flamingos', 100, 'flamingo'],
  ['Playlists completas', 2],
  ['Estilos', 70],
  ['Corridas distintas vencidas', 30],
  ['Ouros em desafios de corrida', 10],
  ['Ouros no estande', 42],
  ['Videogames', 4],
  ['Adversários na sinuca', 5],
  ['Locais de minigolfe', 2],
  ['Cestas', 90, 'hoop'],
  ['Provas de drone', 42, 'drone'],
  ['Acrobacias', 300],
  ['Desafios', 70],
  ['Baralhos de Bret', 15],
  ['Veículos base escaneados', 200],
  ['Armas padrão encontradas', 50],
  ['Animais estudados', 100],
];
const vehicles = [
  'side-drequans-gift',
  'growler',
  'impaler',
  'enduro',
  'kayak',
  'ganado',
  'side-collect-the-tempesta',
];
const inventory = [
  'mandy',
  'yacht-glasses',
  'revolver',
  'andy-jacket',
  'vicki',
  'bryson',
  'victor',
  'monty',
  'gil',
  'red-bag',
  'francisco',
];
const collectibles = mapPoints
  .filter((p) => categories[p[1]] && p[1] !== 'vehicle')
  .map(([id, type, name, x, y]) => ({ id, type, name, x, y }));
function nearbyStops(m) {
  if (!m || m.precision === 'area' || m.id === '1-1') return [];
  const omit = new Set((guide[m.id]?.stops || []).map(([id]) => id));
  const origin = { x: m.location[1], y: m.location[2] };
  return Companion.nearby(
    origin,
    collectibles.filter((p) => !omit.has(p.id) && !checked.has(p.id)),
    135,
    3,
  ).map((p) => [p.id, categories[p.type] + ' · ' + p.name]);
}
function renderGoals() {
  const root = byId('goal-list');
  root.replaceChildren();
  const counts = {};
  for (const p of collectibles) if (checked.has(p.id)) counts[p.type] = (counts[p.type] || 0) + 1;
  let achieved = 0;
  goals.forEach(([name, target, type], i) => {
    const auto = i === 0 ? Number(state.cursor === missions.length) : counts[type] || 0;
    const value = Math.max(auto, state.totals?.[i] || 0);
    if (value >= target) achieved++;
    const label = document.createElement('label');
    label.textContent =
      (value >= target ? '✓ ' : '') +
      name +
      ' · ' +
      value.toLocaleString('pt-BR') +
      ' / ' +
      target.toLocaleString('pt-BR');
    if (i) {
      const input = document.createElement('input');
      input.type = 'number';
      input.min = 0;
      input.max = 1000000000;
      input.inputMode = 'numeric';
      input.value = state.totals?.[i] || '';
      input.placeholder = String(auto);
      input.onchange = () => {
        if (!input.reportValidity()) return;
        state.totals = goals.map((_, index) =>
          index === i ? Number(input.value) : state.totals?.[index] || 0,
        );
        save();
        renderGoals();
      };
      label.append(input);
    }
    root.append(label);
  });
  byId('goal-title').textContent = 'Rumo aos 100% · ' + achieved + ' de ' + goals.length + ' metas';
}
function sideEntry(q) {
  const known = cutoffs.find((r) => r.id === q.id);
  const prerequisite = q.requires.map((id) => sidequests.find((r) => r.id === id).title);
  const poi = q.poi || known?.poi;
  const contact = [
    q.contact !== q.title ? q.contact : '',
    prerequisite.length ? 'Após ' + prerequisite.join(', ') : '',
  ].filter(Boolean);
  const info = [q.hint, known?.action].filter(Boolean).join(' ');
  return {
    ...q,
    poi,
    action: [
      ...contact,
      info,
      poi
        ? (points.get(poi)[1] === 'area' ? 'Área aproximada · ' : 'Referência no atlas · ') +
          points.get(poi)[2]
        : 'Posição sem confirmação no atlas.',
    ].join(' · '),
  };
}
function suggested(m) {
  if (!m) return [];
  const done = (id) => checked.has('cutoff/' + id);
  return sidequests
    .filter(
      (q) =>
        q.chapter === m.chapter &&
        q.number <= Number(m.id.split('-')[1]) &&
        (!q.edition || state.ultimate) &&
        cutoffStatus(q.id) === 'open' &&
        Companion.available(q, done) &&
        !checked.has('later/' + q.id),
    )
    .sort((a, b) => a.number - b.number);
}
