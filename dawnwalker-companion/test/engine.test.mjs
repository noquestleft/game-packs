import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, complete, skip, undo, recalculate, progress, nextStep,
  revealLimit, setStatus, setClock, addSegments, clockFromSegments, deadline,
  validateCampaign, hydrate, SEGMENTS_PER_DAY, MAX_DAY,
} from '../lib/engine.mjs';

const campaign = {
  id: 'teste',
  title: 'Teste',
  steps: [
    { id: 'a', title: 'Passo A', x: 10, y: 10, segments: 2 },
    { id: 'b', title: 'Passo B', x: 20, y: 20, segments: 3, requires: ['a'] },
    { id: 'c', title: 'Passo C', x: 30, y: 30, segments: 0, requires: ['b'], missable: { title: 'Item único' } },
    { id: 'd', title: 'Passo D', x: 40, y: 40, segments: 1, requires: ['c'] },
    { id: 'x', title: 'Opcional', x: 50, y: 50, segments: 0, optional: true },
  ],
};

test('estado inicial aponta para o primeiro passo', () => {
  const state = createState(campaign);
  assert.equal(state.cursor, 'a');
  assert.equal(state.clock.day, 1);
  assert.equal(nextStep(state, campaign).id, 'a');
});

test('concluir avança, credita tempo e calcula progresso', () => {
  const state = createState(campaign);
  const { state: after } = complete(state, campaign, 'a');
  assert.equal(after.status.a, 'done');
  assert.equal(after.cursor, 'b');
  assert.equal(after.clock.segment, 2);
  const p = progress(after, campaign);
  assert.equal(p.done, 1);
  assert.equal(p.total, 4);
  assert.equal(p.percent, 25);
  assert.equal(p.spentSegments, 2);
});

test('impede concluir dependente e aceita desvio independente',()=>{
  const state=createState(campaign);
  assert.throws(()=>complete(state,campaign,'d'),/pré-requisitos/);
  const result=complete(state,campaign,'x');
  assert.equal(result.state.status.x,'done');
  assert.equal(result.warnings.length,1);
  assert.equal(result.state.status.b,undefined);
});

test('desfazer restaura progresso, relógio e cursor', () => {
  const state = createState(campaign);
  const { state: after } = complete(state, campaign, 'a');
  const { state: back, undone } = undo(after);
  assert.equal(undone, 'b');
  assert.equal(back.status.a, undefined);
  assert.equal(back.clock.segment, 0);
  assert.equal(back.cursor, 'a');
});

test('desfazer em cadeia volta ao estado inicial', () => {
  let state = createState(campaign);
  state = complete(state, campaign, 'a').state;
  state = complete(state, campaign, 'b').state;
  state = undo(state).state;
  state = undo(state).state;
  assert.deepEqual(state.status, {});
  assert.equal(state.clock.segment, 0);
  assert.equal(state.cursor, 'a');
});

test('pular não credita tempo', () => {
  const state = createState(campaign);
  const { state: after } = skip(state, campaign, 'a');
  assert.equal(after.status.a, 'skipped');
  assert.equal(after.clock.segment, 0);
  assert.equal(after.cursor, 'x');
  assert.equal(nextStep(complete(after,campaign,'x').state,campaign),null);
});

test('recalcular recoloca o cursor no próximo nó elegível', () => {
  const state = createState(campaign);
  state.cursor = 'd';
  const { state: after, warnings } = recalculate(state, campaign);
  assert.equal(after.cursor, 'a');
  assert.equal(warnings.length, 0);
});

test('recalcular avisa passo travado por pré-requisito pulado', () => {
  let state = createState(campaign);
  state = skip(state, campaign, 'a').state;
  const { warnings } = recalculate(state, campaign);
  assert.ok(warnings.some((w) => w.kind === 'orphan' && w.stepId === 'b'));
});

test('correção manual e reabertura de passo', () => {
  let state = createState(campaign);
  state = complete(state, campaign, 'a').state;
  state = setStatus(state, campaign, 'a', 'pending').state;
  assert.equal(state.status.a, undefined);
  assert.equal(state.cursor, 'a');
});

test('relógio trava no dia 30 e sinaliza estouro', () => {
  const clock = addSegments({ day: 29, segment: 15 }, 40);
  assert.equal(clock.day, MAX_DAY);
  assert.equal(clock.overflow, true);
  assert.equal(clockFromSegments(0).day, 1);
  assert.equal(deadline({ clock: { day: 30, segment: 8 } }).segmentsLeft, SEGMENTS_PER_DAY - 8);
});

test('definir relógio manualmente respeita limites', () => {
  const state = createState(campaign);
  const { state: after } = setClock(state, campaign, 99, 99);
  assert.equal(after.clock.day, MAX_DAY);
  assert.equal(after.clock.segment, SEGMENTS_PER_DAY - 1);
});

test('recálculo do tempo usa apenas passos concluídos', () => {
  let state = createState(campaign);
  state = complete(state, campaign, 'a').state;
  state = complete(state, campaign, 'b').state;
  const { state: after } = setClock(state, campaign, 1, 0, { recompute: true });
  assert.equal(after.clock.day, 1);
  assert.equal(after.clock.segment, 5);
});

test('cerca de spoiler revela só atual + próximo', () => {
  const state = createState(campaign);
  assert.equal(revealLimit(state, campaign), 2);
  state.status.a = 'done';
  state.cursor = 'b';
  assert.equal(revealLimit(state, campaign), 3);
  assert.equal(revealLimit({ ...state, peek: true }, campaign), campaign.steps.length);
});

test('perecível e data limite aparecem no view model', () => {
  const state = { ...createState(campaign), status:{a:'done',b:'done'}, cursor: 'c' };
  const view = hydrate(state, campaign);
  assert.equal(view.current.id, 'c');
  assert.ok(view.hazards.some((h) => h.kind === 'step' && h.title === 'Item único'));
});

test('validação rejeita campanha quebrada', () => {
  assert.ok(validateCampaign({ id: 'x', title: 'y', steps: [] }).length > 0);
  assert.ok(validateCampaign(campaign).length === 0);
  const broken = { id: 'z', title: 'Z', steps: [{ id: 'a', title: 'A', x: 0, y: 0, requires: ['sumiu'] }] };
  assert.ok(validateCampaign(broken).some((e) => e.includes('sumiu')));
});

test('percentual nunca passa de 100 com opcionais concluídos', () => {
  let state = createState(campaign);
  state = complete(state, campaign, 'a').state;
  state = complete(state, campaign, 'b').state;
  state = complete(state, campaign, 'c').state;
  state = complete(state, campaign, 'd').state;
  state = complete(state, campaign, 'x').state;
  assert.equal(progress(state, campaign).percent, 100);
});

test('escolha incompatível não satisfaz requisito e pode ser reaberta',()=>{
  const pack={steps:[{id:'a',optional:true},{id:'b',requires:['a']},{id:'c',excludes:['a']}]};
  let state=setStatus(createState(pack),pack,'a','excluded').state;
  assert.equal(state.cursor,'c');
  assert.throws(()=>complete(state,pack,'b'),/pré-requisitos/);
  state=setStatus(state,pack,'a','pending').state;
  state=complete(state,pack,'a').state;
  assert.equal(state.cursor,'b');
  assert.throws(()=>complete(state,pack,'c'),/pré-requisitos/);
});

test('simulador mantém distintos zero, custo pendente e custo anterior não registrado',()=>{
  const pack={steps:[{id:'a'},{id:'b',segments:0},{id:'c',segments:4}]};
  const state=createState(pack);
  const first=hydrate(state,pack).forecast;
  assert.equal(first.known,4);
  assert.equal(first.margin,476);
  assert.equal(first.unknown,1);
  const after=hydrate(complete(state,pack,'a').state,pack).forecast;
  assert.equal(after.unknown,0);
  assert.equal(after.unrecorded,1);
});
