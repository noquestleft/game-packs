import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { mock } from "node:test";
import { checkpoint } from "../gta6-map-data/storage.mjs";
import * as engine from "../dawnwalker-companion/lib/engine.mjs";

const read = (name) =>
  fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const gta = (name) => read("gta6-map-data/" + name);
const vale = (name) => read("dawnwalker-companion/" + name);
const campaign = JSON.parse(vale("campaigns/vale-sangora-pt-br.json"));
const markers = new Map(
  JSON.parse(vale("data/map.json")).markers.map((m) => [m.id, m]),
);
for (const step of campaign.steps) {
  const marker = markers.get(step.source.match(/marker=([^ ]+)/)[1]);
  assert.ok(marker && marker.x === step.x && marker.y === step.y, step.id);
}
let state = engine.createState(campaign);
for (const step of campaign.steps) {
  const original = state;
  state = engine.complete(state, campaign, step.id, { refund: true }).state;
  if (step.id === "vale-03-06") {
    assert.equal(
      engine.totalSegments(state.clock),
      engine.totalSegments(original.clock) - 16,
    );
    assert.deepEqual(engine.undo(state).state.clock, original.clock);
  }
}
assert.equal(engine.hydrate(state, campaign).forecast.known, 0);
console.log("Dawnwalker · coordinates and route", campaign.steps.length);
class Node {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.style = {};
  }
  append(...children) {
    this.children.push(...children);
  }
  prepend(...children) {
    this.children.unshift(...children);
  }
  replaceChildren(...children) {
    this.children = children;
  }
  querySelectorAll() {
    return this.children.filter((c) => c.open);
  }
  add() {}
  setAttribute(k, v) {
    this[k] = v;
  }
}
const nodes = new Map(
  [...gta("index.html").matchAll(/id="([^"]+)"/g)].map((m) => [
    m[1],
    new Node(m[1]),
  ]),
);
const vector = {
  x: 1,
  y: 1,
  clone() {
    return { ...this };
  },
  equals() {
    return true;
  },
};
const leaflet = new Proxy(
  {},
  {
    get(_, k) {
      if (k === "project") return () => vector;
      if (k === "Transformation") return class {};
      if (k === "CRS") return { Simple: {} };
      return () => leaflet;
    },
  },
);
const ctx = vm.createContext({
  console,
  assert,
  L: leaflet,
  Option: class {},
  globalThis: undefined,
  document: {
    getElementById: (id) => nodes.get(id),
    createElement: (t) => new Node(t),
    createTextNode: (t) => ({ textContent: t }),
    addEventListener() {},
    hidden: true,
  },
  localStorage: { getItem() {}, setItem() {} },
  setInterval() {},
  queueMicrotask() {},
  confirm: () => true,
});
ctx.globalThis = ctx;
for (const [, name, inline] of gta("index.html").matchAll(
  /<script(?: src="([^"]+)")?>(.*?)<\/script>/g,
)) {
  if (name !== "leaflet.js")
    vm.runInContext(name ? gta(name) : inline, ctx, {
      filename: name || "inline",
    });
}
vm.runInContext(
  `
assert.equal(new Set(detours.map(d=>d[0])).size,sidequests.length);
assert.equal(goals.length,35);
{
 const around=(id,chapter,marks=[],conditions={})=>{
   const p=points.get(id);
   return nearbySecrets({mission:{chapter},center:[p[3],p[4]],routes:mysteryRoutes,points,
     eggs:[],conditions,available:r=>!r.requires||marks.includes(r.requires),
     seen:(r,i)=>marks.includes(r.id+'/'+i)});
 };
 const has=(items,id)=>items.some(p=>p.route.id===id);
 assert.ok(!has(around('random-event-815',1),'lights'));
 assert.equal(around('random-event-819',2)[0].pin,'random-event-819');
 assert.ok(!has(around('random-event-815',2,[],{time:'day'}),'lights'));
 assert.ok(!has(around('random-event-815',2,[],{light:true}),'lights'));
 assert.ok(!has(around('easter-egg-073',2,[],{boat:true}),'beacon'));
 assert.ok(!has(around('easter-egg-123',3,[],{tool:true}),'estate'));
 assert.ok(!has(around('easter-egg-123',3,[],{time:'late'}),'estate'));
 assert.ok(has(around('easter-egg-123',3,[],{time:'night'}),'estate'));
 assert.ok(!has(around('hidden-package-112',3),'rumba'));
 assert.ok(has(around('hidden-package-112',3,['side-president-russos-bunkers']),'rumba'));
 assert.ok(!has(around('vice-city-portal-001',1,[],{lucia:true}),'signal'));
 assert.ok(!has(around('vice-city-portal-002',1),'signal'));
 assert.equal(around('vice-city-portal-002',1,['signal/0'])[0].step,1);
 for(const [mark,shown] of [['later/',false],['unavailable/',false],['cutoff/',false],['',true]]){
   state.cursor=missions.findIndex(m=>m.id==='2-8');
   checked.clear();
   if(mark)checked.add(mark+'side-ufo-abduction');
   render();
   const found=byId('nearby').children.some(n=>n.textContent?.includes('Luzes na estrada'));
   assert.equal(found,shown,mark);
 }
 checked.clear();state.cursor=0;
 console.log('Nearby routes, prerequisites, manual filters and deferred missions OK');
}
assert.equal(mysteryRoutes.length,6);
assert.equal(Object.keys(eggIndex).length,244);
for(const id of Object.keys(eggIndex))assert.equal(points.get(id)[1],"easteregg");
for(const r of mysteryRoutes){
 if(r.side)assert.ok(sidequests.find(q=>q.id===r.side));
 for(const [pin,place,action,alternative] of r.steps){
   if(pin)assert.ok(points.has(pin),pin);
   if(alternative)assert.ok(points.has(alternative),alternative);
   assert.ok(place&&action);
 }
}
console.log("Secret routes",mysteryRoutes.length,"steps",mysteryRoutes.flatMap(r=>r.steps).length,"atlas points",Object.keys(eggIndex).length);
for(const q of sidequests){
 assert.ok(q.number&&q.hint,q.title);
 assert.ok(!q.poi||points.has(q.poi),q.title);
 for(const dep of q.requires)assert.ok(sidequests.find(s=>s.id===dep),dep);
}
for(const c of cutoffs)assert.ok(!c.poi||points.has(c.poi),c.title);
for(const ultimate of [true,false]){
 state.ultimate=ultimate;
 checked.clear();
 for(let i=0;i<=missions.length;i++){
  state.cursor=i;
  render();
  const review=chapterReview(i,ultimate);
  if(!review)break;
  for(const c of relevantCutoffs(i,ultimate))if(c.urgent)checked.add('cutoff/'+c.id);
  if(i===review.exit-1){
   for(const q of review.rows){
    checked.delete('cutoff/'+q.id);
    assert.ok(hasOpenDeadline(),q.title);
    checked.add('cutoff/'+q.id);
   }
  }
  assert.ok(!hasOpenDeadline(),missions[i].id);
 }
}
const prev={checked:['a'],totals:[1],cursor:3,ultimate:false};
assert.equal(JSON.stringify(mergeProgress(prev,prev,prev)),JSON.stringify(snapshot(prev)));
const joined=mergeProgress(prev,{...prev,checked:['b']},{...prev,checked:['a','c'],cursor:4});
assert.equal(joined.checked.join(','),'b,c');
assert.equal(joined.cursor,4);
console.log('Leonida',missions.length,sidequests.length,sidequests.filter(q=>sideEntry(q).poi).length,'references',goals.length,'goals');
`,
  ctx,
);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "companion-check-"));
try {
  mock.method(os, "homedir", () => tmp);
  const { handler } = await import("../gta6-map-data/server.mjs");
  async function call(data, expected) {
    const req = Readable.from(data ? [JSON.stringify(data)] : []);
    Object.assign(req, {
      url: "/api/progress",
      method: data ? "PUT" : "GET",
      headers: { "content-type": "application/json" },
    });
    let output;
    await handler(req, {
      writeHead(n) {
        assert.equal(n, expected);
      },
      end(b) {
        output = JSON.parse(b);
      },
    });
    return output;
  }
  const initial = { cursor: 1, revision: 0, checked: ["a"], totals: [] };
  await call(initial, 200);
  await call(initial, 409);
  await call({ ...initial, revision: 1, checked: ["b"] }, 200);
  assert.equal((await call(null, 200)).checked[0], "b");
  const folder = path.join(
    tmp,
    ".leonida-companion",
    "backups",
    "progress.json",
  );
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(folder, fs.readdirSync(folder)[0])))
      .checked[0],
    "a",
  );
  for (let i = 0; i < 14; i++)
    checkpoint(path.join(tmp, "counter.json"), { i });
  assert.equal(
    fs.readdirSync(path.join(tmp, "backups", "counter.json")).length,
    12,
  );
  console.log("Sync and backups OK");
} finally {
  mock.restoreAll();
  fs.rmSync(tmp, { force: true, recursive: true });
}

const { branchCampaign } = await import("../dawnwalker-companion/lib/vale.mjs");
for (const name of ["Crake", "Lacra", "Solo"]) {
  const branch = branchCampaign(
    campaign,
    { choices: { "vale-10-01/0": name } },
    () => [...markers.values()],
  );
  assert.deepEqual(engine.validateCampaign(branch), []);
  assert.notEqual(branch.steps.at(-1).quest, campaign.steps.at(-1).quest);
  for (const step of branch.steps.slice(-2)) {
    assert.ok(
      [...markers.values()].some((m) => m.x === step.x && m.y === step.y),
    );
  }
  let progress = engine.createState(branch);
  progress.status = Object.fromEntries(
    branch.steps.slice(0, -2).map((s) => [s.id, "done"]),
  );
  for (const step of branch.steps.slice(-2)) {
    assert.equal(engine.nextStep(progress, branch).id, step.id);
    progress = engine.complete(progress, branch, step.id).state;
  }
  assert.equal(progress.cursor, null);
}
console.log("Alternate Vale Sangora routes OK");
