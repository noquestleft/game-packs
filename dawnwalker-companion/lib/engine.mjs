import core from './core.cjs';
// Campaign engine: pure functions, no I/O. Every mutation returns a new state
// so callers can persist atomically and keep an undo trail.

export const SEGMENTS_PER_DAY = 16;
export const MAX_DAY = 30;

const clone = (v) => JSON.parse(JSON.stringify(v));

export function totalSegments(clock) {
  if (clock.overflow || clock.exhausted) return MAX_DAY * SEGMENTS_PER_DAY;
  return (clock.day - 1) * SEGMENTS_PER_DAY + clock.segment;
}

export function clockFromSegments(segments) {
  const capped = Math.max(0, segments);
  return {
    day: Math.min(MAX_DAY, Math.floor(capped / SEGMENTS_PER_DAY) + 1),
    segment: Math.min(capped, MAX_DAY * SEGMENTS_PER_DAY - 1) % SEGMENTS_PER_DAY,
    exhausted: capped >= MAX_DAY * SEGMENTS_PER_DAY,
    overflow: capped > MAX_DAY * SEGMENTS_PER_DAY,
  };
}

export function addSegments(clock, segments = 0) {
  const next = clockFromSegments(totalSegments(clock) + Math.max(0, Number(segments) || 0));
  return next;
}

export function dayLabel(clock) {
  if (clock.exhausted || clock.overflow) return 'Prazo esgotado';
  const phase = clock.segment < 8 ? 'Dia' : 'Noite';
  return `Dia ${clock.day} · ${phase} · ${clock.segment % 8 + 1}/8`;
}

function stepById(campaign, id) {
  return campaign.steps.find((s) => s.id === id) ?? null;
}

export function requiredSteps(campaign) {
  return campaign.steps.filter((s) => s.required !== false && s.optional !== true);
}

function resolved(state, id) {
  const status = state.status[id];
  return ['done','skipped','excluded'].includes(status);
}

function prereqsSatisfied(state, step) {
  return core.available(step, id => state.status[id] === 'done');
}

/** Follow the editorial order, including optional stops. Only progress excludes them. */
export function nextStep(state, campaign) {
  return core.plan(campaign.steps,state.status).next;
}

function charged(state, step) {
  return state.costs?.[step.id] ?? step.segments ?? 0;
}

function spentSegments(state, campaign) {
  return campaign.steps.reduce((sum, step) =>
    state.status[step.id] === 'done' ? sum + charged(state, step) - (state.refunds?.[step.id]||0) : sum, 0);
}

export function progress(state, campaign) {
  const required = requiredSteps(campaign);
  const done = required.filter((s) => state.status[s.id] === 'done').length;
  const skipped = required.filter((s) => state.status[s.id] === 'skipped').length;
  const total = required.length;
  return {
    total,
    done,
    skipped,
    remaining: total - done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    spentSegments: spentSegments(state, campaign),
  };
}

export function deadline(state) {
  const left = MAX_DAY * SEGMENTS_PER_DAY - totalSegments(state.clock);
  return { segmentsLeft: left, daysLeft: Math.max(0, Math.ceil(left / SEGMENTS_PER_DAY)) };
}

/** Missable content attached to a step, plus inherited campaign cutoffs. */
export function hazardsFor(state, campaign, step) {
  if (!step) return [];
  const out = [];
  if (step.missable) {
    out.push({ kind: 'step', id: step.missable.id ?? step.id, title: step.missable.title ?? `Perecível neste passo`, detail: step.missable.detail ?? null, spoiler: step.missable.spoiler ?? null });
  }
  for (const cutoff of campaign.cutoffs ?? []) {
    if (cutoff.afterStep === step.id) {
      out.push({ kind: 'cutoff', id: cutoff.id, title: cutoff.title, detail: cutoff.detail ?? null, spoiler: cutoff.spoiler ?? null, save: cutoff.save ?? null });
    }
  }
  return out;
}

export function createState(campaign) {
  const first = nextStep({ status: {}, clock: { day: 1, segment: 0 } }, campaign);
  return {
    campaignId: campaign.id,
    startedAt: new Date().toISOString(),
    clock: { day: 1, segment: 0 },
    status: {},
    cursor: first?.id ?? null,
    peek: false,
    undo: [],
    log: [],
  };
}

function snapshot(state) {
  return {
    clock: clone(state.clock),
    status: clone(state.status),
    costs: clone(state.costs ?? {}),
    refunds: clone(state.refunds ?? {}),
    cursor: state.cursor,
    peek: state.peek,
    log: clone(state.log),
  };
}

function pushUndo(state) {
  state.undo.push(snapshot(state));
  if (state.undo.length > 200) state.undo.shift();
}

function record(state, entry) {
  state.log.push({ at: new Date().toISOString(), ...entry });
  if (state.log.length > 500) state.log.shift();
}

/** Mark a step done and advance. Out-of-order calls skip the steps in between. */
export function complete(state, campaign, stepId, { segments, refund=false } = {}) {
  const step = stepById(campaign, stepId);
  if (!step) throw new Error(`Passo desconhecido: ${stepId}`);
  if (state.status[stepId] === 'done') return { state, warnings: [] };
  if (!prereqsSatisfied(state, step) || state.status[stepId] === 'excluded') {
    throw Object.assign(new Error('Confira os pré-requisitos e a alternativa selecionada.'), {status:409});
  }
  const current = nextStep(state, campaign);
  const next = clone(state);
  pushUndo(next);

  if (segments !== undefined) {
    if (!Number.isInteger(segments) || segments < 0 || segments > 480) {
      throw Object.assign(new Error('Custo inválido'), { status: 422 });
    }
    next.costs ??= {};
    next.costs[stepId] = segments;
  }
  const cost = charged(next, step);
  next.refunds??={};
  if(step.refundSegments)next.refunds[stepId]=refund?Math.min(step.refundSegments,totalSegments(state.clock)+cost):0;

  const cursorIndex = current ? campaign.steps.findIndex((s) => s.id === current.id) : -1;
  const targetIndex = campaign.steps.findIndex((s) => s.id === stepId);
  const bypassed = [];
  if (cursorIndex >= 0 && targetIndex > cursorIndex) {
    for (const between of campaign.steps.slice(cursorIndex, targetIndex)) {
      if (between.id === stepId || resolved(next, between.id)) continue;
      if (between.required === false || between.optional || !prereqsSatisfied(next,between)) continue;
      next.status[between.id] = 'skipped';
      bypassed.push(between.id);
    }
  }

  next.status[stepId] = 'done';
  next.clock = clockFromSegments(totalSegments(next.clock)+cost-(next.refunds[stepId]||0));
  record(next, { type: 'complete', stepId, quest: step.title, segments: cost, atSegment:totalSegments(next.clock), bypassed });

  const following = nextStep(next, campaign);
  next.cursor = following?.id ?? null;

  const warnings = [];
  for (const id of bypassed) warnings.push({ kind: 'skipped', stepId: id, title: stepById(campaign, id)?.title ?? id });
  if (following) {
    for (const id of following.requires ?? []) {
      if (next.status[id] === 'skipped') warnings.push({ kind: 'orphan', stepId: id, title: stepById(campaign, id)?.title ?? id, blocked: following.id });
    }
  }
  return { state: next, warnings };
}

/** Mark unresolved step as intentionally skipped. */
export function skip(state, campaign, stepId) {
  const step = stepById(campaign, stepId);
  if (!step) throw new Error(`Passo desconhecido: ${stepId}`);
  const next = clone(state);
  pushUndo(next);
  if (resolved(state, stepId)) return { state, warnings: [] };
  next.status[stepId] = 'skipped';
  record(next, { type: 'skip', stepId, quest: step.title });
  const following = nextStep(next, campaign);
  next.cursor = following?.id ?? null;
  return { state: next, warnings: [] };
}

export function undo(state) {
  const next = clone(state);
  const previous = next.undo.pop();
  if (!previous) return { state: next, undone: null, warnings: [] };
  const undone = next.cursor;
  next.refunds = previous.refunds??{};
  next.clock = previous.clock;
  next.status = previous.status;
  next.costs = previous.costs ?? {};
  next.cursor = previous.cursor;
  next.peek = previous.peek;
  next.log = previous.log;
  record(next, { type: 'undo', stepId: previous.cursor });
  return { state: next, undone, warnings: [] };
}

/** Manual correction: force the status of any step. */
export function setStatus(state, campaign, stepId, value, { recomputeClock = false } = {}) {
  const step = stepById(campaign, stepId);
  if (!step) throw new Error(`Passo desconhecido: ${stepId}`);
  if (value === 'done' && !prereqsSatisfied(state,step)) throw Object.assign(new Error('Falta concluir um pré-requisito.'),{status:409});
  if(value !== 'done' && campaign.steps.some(s=>state.status[s.id]==='done' && s.requires?.includes(stepId)))
    throw Object.assign(new Error('Reabra primeiro as etapas que dependem desta.'),{status:409});
  const next = clone(state);
  pushUndo(next);
  if (!['pending', 'done', 'skipped','excluded'].includes(value)) throw new Error('Status inválido');
  if(value==='excluded'&&!step.optional)throw Object.assign(new Error('Apenas desvios opcionais podem ser incompatíveis.'),{status:422});
  const wasDone = next.status[stepId] === 'done';
  if (value === 'pending') delete next.status[stepId];
  else next.status[stepId] = value;
  if (recomputeClock) {
    const spent = spentSegments(next, campaign);
    next.clock = { ...clockFromSegments(spent) };
    delete next.clock.overflow;
  }
  if (!recomputeClock && wasDone !== (value === 'done')) {
    const delta = (value === 'done' ? 1 : -1) * (charged(next, step)-(next.refunds?.[step.id]||0));
    next.clock = clockFromSegments(totalSegments(state.clock) + delta);
  }
  record(next, { type: 'set', stepId, value });
  const following = nextStep(next, campaign);
  next.cursor = following?.id ?? null;
  return { state: next, warnings: [] };
}

export function setClock(state, campaign, day, segment, { recompute = false } = {}) {
  const next = clone(state);
  pushUndo(next);
  if (recompute && campaign) {
    const spent = spentSegments(next, campaign);
    next.clock = clockFromSegments(spent);
    const { day: d, segment: seg } = next.clock;
    record(next, { type: 'clock', day: d, segment: seg, recomputed: true });
    return { state: next, warnings: [] };
  }
  const d = Math.min(MAX_DAY, Math.max(1, Math.trunc(Number(day) || 1)));
  const s = Math.max(0, Math.min(SEGMENTS_PER_DAY - 1, Math.trunc(Number(segment) || 0)));
  next.clock = { day: d, segment: s };
  record(next, { type: 'clock', day: d, segment: s });
  return { state: next, warnings: [] };
}

/** Rebuild the route from the current progress. */
export function recalculate(state, campaign) {
  const next = clone(state);
  pushUndo(next);
  const following = nextStep(next, campaign);
  next.cursor = following?.id ?? null;
  record(next, { type: 'recalculate', cursor: next.cursor });

  const warnings = [];
  const skippedPrereqs = campaign.steps.filter(
    (s) => s.required !== false && !resolved(next, s.id) && (s.requires ?? []).some((id) => next.status[id] === 'skipped'),
  );
  for (const s of skippedPrereqs) {
    warnings.push({ kind: 'orphan', stepId: s.id, title: s.title, blocked: s.id });
  }
  if (!following && !campaign.steps.some(s=>!resolved(next,s.id)||next.status[s.id]==='skipped')) warnings.push({ kind: 'done', title: 'Roteiro concluído' });
  return { state: next, warnings };
}

/** Steps safe to reveal: everything up to the cursor, plus one look-ahead. */
export function revealLimit(state, campaign) {
  if (state.peek) return campaign.steps.length;
  const unresolved = campaign.steps.filter((s) => !resolved(state, s.id));
  const active=nextStep(state,campaign);
  if(active && active!==unresolved[0])return campaign.steps.indexOf(active)+1;
  const lookahead = unresolved[1];
  const stopId = lookahead?.id;
  const index = stopId ? campaign.steps.findIndex((s) => s.id === stopId) : campaign.steps.findIndex((s) => s.id === state.cursor);
  return index < 0 ? campaign.steps.length : index + 1;
}

function dedupe(hazards) {
  const seen = new Set();
  return hazards.filter((h) => {
    const key = `${h.kind}:${h.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function hydrate(state, campaign) {
  const route = core.plan(campaign.steps,state.status);
  const selected = state.cursor ? stepById(campaign,state.cursor) : null;
  const current = selected && prereqsSatisfied(state,selected) && !resolved(state,selected.id) ? selected : route.next;
  const recovery = campaign.steps.filter(s=>['skipped','excluded'].includes(state.status[s.id]));
  const forecast = core.budget(campaign.steps,state.status,state.costs,deadline(state).segmentsLeft);
  forecast.unrecorded = campaign.steps.filter(s=>state.status[s.id]==='done' && (state.costs?.[s.id] ?? s.segments)==null).length;
  const remaining = campaign.steps.filter(s=>state.status[s.id]!=='done');
  const required = new Set(requiredSteps(campaign).map(s=>s.id));
  for(const step of [...campaign.steps].reverse())if(required.has(step.id))for(const dep of step.requires??[])required.add(dep);
  forecast.main = core.budget(remaining.filter(s=>required.has(s.id)),{},state.costs,deadline(state).segmentsLeft);
  forecast.blocked = route.blocked.filter(s=>s.requires?.some(id=>['skipped','excluded'].includes(state.status[id]))).length;
  const following = current ? nextStep({ ...state, status: { ...state.status, [current.id]: 'done' } }, campaign) : null;
  return {
    state,
    forecast, recovery,
    progress: progress(state, campaign),
    clockLabel: dayLabel(state.clock),
    deadline: deadline(state),
    current,
    next: following && following.id !== current.id ? following : null,
    hazards: dedupe([...hazardsFor(state, campaign, current), ...hazardsFor(state, campaign, following)]),
    revealLimit: revealLimit(state, campaign),
    canUndo: state.undo.length > 0,
  };
}

export function validateCampaign(campaign) {
  if (!campaign || typeof campaign !== 'object') return ['Campanha inválida'];
  const errors = [];
  const text = value => typeof value === 'string' && value.trim().length > 0;
  if (!text(campaign.id) || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(campaign.id)) errors.push('ID de campanha inválido');
  if (!text(campaign.title)) errors.push('Título obrigatório');
  if (!Array.isArray(campaign.steps) || !campaign.steps.length) return [...errors, 'Informe pelo menos um passo'];
  const graph = new Map();
  for (const [index, step] of campaign.steps.entries()) {
    const label = 'Passo ' + (index + 1);
    if (!text(step?.id) || Object.hasOwn(Object.prototype, step.id)) {
      errors.push(label + ' precisa de ID válido');
      continue;
    }
    if (graph.has(step.id)) errors.push(label + ' tem ID duplicado ' + step.id);
    if (!text(step.title)) errors.push(label + ' precisa de título');
    if (!Number.isFinite(step.x) || !Number.isFinite(step.y) || step.x < 0 || step.y < 0 ||
        step.x > 12288 || step.y > 15360) errors.push(label + ' fora do atlas');
    if (step.phase != null && !['day','night','both','unknown','any'].includes(step.phase)) errors.push(label + ' com fase inválida');
    if (step.segments != null && (!Number.isInteger(step.segments) || step.segments < 0 || step.segments > 480)) errors.push(label + ' com custo inválido');
    if (step.refundSegments != null && (!Number.isInteger(step.refundSegments)||step.refundSegments<1||step.refundSegments>480)) errors.push(label+' com devolução inválida');
    if (step.optional != null && typeof step.optional !== 'boolean') errors.push(label + ' com optional inválido');
    if (step.requirements != null && (!Array.isArray(step.requirements) || !step.requirements.every(text))) errors.push(label + ' com requisitos inválidos');
    if (step.places != null && (!Array.isArray(step.places) || !step.places.every(text))) errors.push(label + ' com locais inválidos');
    if(step.excludes!=null && (!Array.isArray(step.excludes)||!step.excludes.every(text))) errors.push(label+' com exclusões inválidas');
    const deps = step.requires ?? [];
    if (!Array.isArray(deps) || !deps.every(text)) {
      errors.push(label + ' com dependências inválidas');
      continue;
    }
    if (index === 0 && deps.length) errors.push('O primeiro passo não pode ter dependências');
    graph.set(step.id, deps);
  }
  for(const step of campaign.steps){
    if(Array.isArray(step?.excludes))for(const id of step.excludes){
      if(!graph.has(id)||id===step.id||graph.get(step.id)?.includes(id))errors.push('Alternativa inválida '+id);
    }
  }
  const pending = new Map();
  const children = new Map();
  for (const [id, deps] of graph) {
    pending.set(id, deps.length);
    for (const dep of deps) {
      if (!graph.has(dep)) errors.push(id + ' requer passo inexistente ' + dep);
      if (!children.has(dep)) children.set(dep, []);
      children.get(dep).push(id);
    }
  }
  if (!errors.length) {
    const ready = [...graph.keys()].filter(id => pending.get(id) === 0);
    for (const id of ready) {
      for (const child of children.get(id) ?? []) {
        pending.set(child, pending.get(child) - 1);
        if (pending.get(child) === 0) ready.push(child);
      }
    }
    if (ready.length !== graph.size) errors.push('Ciclo de dependências entre passos');
  }
  if (!Array.isArray(campaign.cutoffs ?? [])) errors.push('Lista de cortes inválida');
  else for (const cutoff of campaign.cutoffs ?? []) {
    if (!graph.has(cutoff?.afterStep)) errors.push('Corte sem passo correspondente');
  }
  return errors;
}
