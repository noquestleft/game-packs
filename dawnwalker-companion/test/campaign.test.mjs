import test from 'node:test';
import assert from 'node:assert/strict';
import {getCampaign} from '../lib/store.mjs';
import {readFileSync} from 'node:fs';
import {createState, complete, hydrate, totalSegments, skip, undo, setClock, setStatus, validateCampaign, deadline} from '../lib/engine.mjs';

const campaign = getCampaign('vale-sangora-pt-br');
test('percorre o roteiro integral em ordem, sem expor o futuro nem perder opcionais', () => {
  const markers = JSON.parse(readFileSync(new URL('../data/map.json',import.meta.url))).markers;
  const positions = new Set(markers.map(p=>p.x+','+p.y));
  let state = createState(campaign);
  let spent = 0;
  const completed = new Set();
  for (const [i, step] of campaign.steps.entries()) {
    const view = hydrate(state,campaign);
    assert.equal(view.current.id,step.id);
    assert.equal(view.next?.id,campaign.steps[i+1]?.id);
    assert.equal(view.revealLimit,Math.min(i+2,campaign.steps.length));
    assert(step.check && step.instruction && positions.has(step.x+','+step.y));
    for(const id of step.requires) assert(completed.has(id),step.id);
    const result = complete(state,campaign,step.id);
    assert.deepEqual(result.warnings,[]);
    state = result.state;
    spent += step.segments ?? 0;
    assert.equal(totalSegments(state.clock),spent);
    completed.add(step.id);
  }
  assert.equal(state.cursor,null);
  assert.equal(hydrate(state,campaign).progress.percent,100);
  assert.equal(totalSegments(setClock(state,campaign,1,0,{recompute:true}).state.clock),spent);
});

test('custo opcional editado sobrevive a recálculo, reabertura e desfazer',()=>{
  const route={steps:[{id:'a',optional:true,segments:1},{id:'b',segments:2}]};
  let state=complete(createState(route),route,'a',{segments:6}).state;
  assert.equal(complete(state,route,'a').state.clock.segment,6);
  assert.equal(hydrate(state,route).progress.percent,0);
  state=setClock(state,route,1,0,{recompute:true}).state;
  assert.equal(state.clock.segment,6);
  state=setStatus(state,route,'a','pending').state;
  assert.equal(state.clock.segment,0);
  assert.equal(undo(state).state.clock.segment,6);
});

test('o último segmento encerra o prazo sem devolver o dia 30',()=>{
  const route={steps:[{id:'fim',segments:1}]};
  const state=setClock(createState(route),route,30,15).state;
  assert.equal(deadline(complete(state,route,'fim').state).segmentsLeft,0);
  assert.equal(deadline(skip(state,route,'fim').state).segmentsLeft,1);
});

test('rejeita ciclos, tipos inválidos e coordenadas fora do atlas',()=>{
  const base={id:'teste',title:'Teste'};
  const step={title:'Exemplo',x:1,y:1};
  for(const steps of [42,[null],[{...step,id:'a',x:12289}],[{...step,id:'a',requires:'teste'}],
    [{...step,id:'a'},{...step,id:'b',requires:['c']},{...step,id:'c',requires:['b']}]]) {
    assert(validateCampaign({...base,steps}).length);
  }
});
