import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { URL } from 'node:url';
import * as store from './lib/store.mjs';
import {branchCampaign} from './lib/vale.mjs';
import * as engine from './lib/engine.mjs';

const PORT = Number(process.env.PORT) || 4747;
const HOST = process.env.HOST || '0.0.0.0';
const PIN = process.env.DAWNPIN || '';

const publicDir = path.join(store.root, 'public');
const dataDir = store.dataDir;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  const payload = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(payload);
}

function fail(res, status, message) {
  send(res, status, { error: message });
}

async function readBody(req, limit = 4 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Corpo grande demais'), { status: 413 });
    chunks.push(chunk);
  }
  if (!size) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('JSON inválido'), { status: 400 });
  }
}

function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k) out[k] = decodeURIComponent(v.join('='));
  }
  return out;
}

function authed(req, url) {
  if (!PIN) return true;
  const token = parseCookies(req).dawnguard ?? url.searchParams.get('pin');
  return token === PIN;
}

function safeJoin(base, target) {
  const resolved = path.resolve(base, `.${target}`);
  return resolved.startsWith(base + path.sep) ? resolved : null;
}

function serveStatic(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname); }
  catch { return fail(res, 400, 'Endereço inválido'); }
  if (rel === '/') rel = '/index.html';
  const isTile = rel.startsWith('/tiles/');
  const base = isTile ? path.join(store.root, 'tiles') : publicDir;
  const sub = isTile ? rel.slice('/tiles'.length) : rel;
  const file = safeJoin(base, sub);
  if (!file) return fail(res, 404, 'não encontrado');
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    return fail(res, 404, 'não encontrado');
  }
  if (!stat.isFile()) return fail(res, 404, 'não encontrado');
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    'content-type': MIME[ext] ?? 'application/octet-stream',
    'content-length': stat.size,
    'cache-control': rel.startsWith('/tiles/') ? 'public, max-age=604800, immutable' : 'no-cache',
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

let atlas;
function activeRoute(campaign,state){
  return branchCampaign(campaign,state,()=>atlas??=markerList().markers);
}

function currentCampaign(url, body) {
  const id = body?.campaign ?? url.searchParams.get('campaign') ?? store.getSettings().activeCampaign;
  const campaign = id ? store.getCampaign(id) : null;
  if (!campaign) throw Object.assign(new Error('Nenhuma campanha ativa'), { status: 409 });
  return activeRoute(campaign,loadState(campaign));
}

function loadState(campaign, body) {
  const saved = store.readState(campaign.id);
  if(body?.revision!=null && body.revision!==(saved?.revision??0))
    throw Object.assign(new Error('O progresso mudou em outro dispositivo. Confira a etapa atual.'),{status:409});
  if (saved?.campaignId === campaign.id) return saved;
  return engine.createState(campaign);
}

function payload(campaign, state, extra = {}) {
  const positions = store.readPositions();
  const steps = campaign.steps.map(step => {
    const position = positions[step.id];
    return position ? { ...step, x: position.x, y: position.y } : step;
  });
  const view = engine.hydrate(state, { ...campaign, steps });
  const { undo, ...visibleState } = state;
  return { campaign: { id: campaign.id, title: campaign.title, steps }, ...view, state: visibleState, ...extra };
}

function markerList() {
  const positions = store.readPositions();
  const map = JSON.parse(fs.readFileSync(path.join(dataDir, 'map.json'), 'utf8'));
  return {
    config: map.config,
    categories: map.categories,
    regions: JSON.parse(fs.readFileSync(path.join(dataDir, 'regions.json'), 'utf8')).regions,
    attribution: map.attribution,
    markers: map.markers.map((m) => (positions[m.id] ? { ...m, x: positions[m.id].x, y: positions[m.id].y, corrected: true } : m)),
  };
}

const routes = {
  'GET /api/bootstrap': () => ({
    pin: Boolean(PIN),
    settings: store.getSettings(),
    campaigns: store.listCampaigns(),
  }),
  'GET /api/campaigns': () => store.listCampaigns(),
  'POST /api/campaigns': (body) => {
    const campaign = store.saveCampaign(body);
    return { campaign: { id: campaign.id, title: campaign.title, steps: campaign.steps.length } };
  },
  'DELETE /api/campaigns': (body, url) => {
    const id = url.searchParams.get('id') ?? body.id;
    if (store.getSettings().activeCampaign === id) store.setSettings({ activeCampaign: null });
    return { deleted: store.deleteCampaign(id) };
  },
  'POST /api/active': (body) => {
    const campaign = store.getCampaign(body.id);
    if (!campaign) return fail2(404, 'campanha não encontrada');
    store.setSettings({ activeCampaign: campaign.id });
    return { active: campaign.id };
  },
  'GET /api/state': (_, url) => {
    const campaign = currentCampaign(url);
    return payload(campaign, loadState(campaign));
  },
  'POST /api/state/complete': (body, url) => {
    const campaign = currentCampaign(url, body);
    return store.withLock(() => {
      const { state, warnings } = engine.complete(loadState(campaign,body), campaign, body.stepId, { segments: body.segments, refund:body.refund===true });
      store.writeState(campaign.id, state);
      return payload(campaign, state, { warnings });
    });
  },
  'POST /api/state/skip': (body, url) => {
    const campaign = currentCampaign(url, body);
    return store.withLock(() => {
      const { state, warnings } = engine.skip(loadState(campaign,body), campaign, body.stepId);
      store.writeState(campaign.id, state);
      return payload(campaign, state, { warnings });
    });
  },
  'POST /api/state/undo': (body, url) => {
    const campaign = currentCampaign(url, body);
    return store.withLock(() => {
      const { state, undone } = engine.undo(loadState(campaign,body));
      store.writeState(campaign.id, state);
      return payload(campaign, state, { undone });
    });
  },
  'POST /api/state/set': (body, url) => {
    const campaign = currentCampaign(url, body);
    return store.withLock(() => {
      const { state } = engine.setStatus(loadState(campaign,body), campaign, body.stepId, body.status, { recomputeClock: Boolean(body.recomputeClock) });
      store.writeState(campaign.id, state);
      return payload(campaign, state);
    });
  },
  'POST /api/state/clock': (body, url) => {
    const campaign = currentCampaign(url, body);
    return store.withLock(() => {
      const { state } = engine.setClock(loadState(campaign,body), campaign, body.day, body.segment, { recompute: Boolean(body.recomputeClock) });
      store.writeState(campaign.id, state);
      return payload(campaign, state);
    });
  },
  'POST /api/state/recalc': (body, url) => {
    const campaign = currentCampaign(url, body);
    return store.withLock(() => {
      const { state, warnings } = engine.recalculate(loadState(campaign,body), campaign);
      store.writeState(campaign.id, state);
      return payload(campaign, state, { warnings });
    });
  },
  'GET /api/revision': (_,url) => ({revision:loadState(currentCampaign(url)).revision??0}),
  'POST /api/state/notes': (body,url) => {
    const campaign=currentCampaign(url,body);
    return store.withLock(()=>{
      const state=loadState(campaign,body);
      if(!campaign.steps.some(s=>s.id===body.stepId)||!['items','choices'].includes(body.group)||
         typeof body.value!=='string'||body.value.length>160||!Number.isInteger(body.index)||body.index<0||body.index>100)
        return fail2(422,'Registro inválido');
      if(body.group==='choices'&&body.stepId==='vale-10-01'){
        if(state.status[body.stepId]==='done')return fail2(409,'Reabra a decisão antes de mudar o caminho.');
        const required=new Map([['Lacra','vale-06-13'],['Crake','vale-08-05']]).get(body.value);
        if(required&&state.status[required]!=='done')return fail2(422,'Reabra e conclua a etapa '+required.slice(5)+' antes de escolher essa rota.');
        if(state.costs)delete state.costs[body.stepId];
      }
      state[body.group]??={};
      const key=body.stepId+'/'+body.index;
      if(body.value)state[body.group][key]=body.value;
      else delete state[body.group][key];
      store.writeState(campaign.id,state);
      return payload(activeRoute(store.getCampaign(campaign.id),state),state);
    });
  },
  'POST /api/state/place': (body, url) => {
    const campaign = currentCampaign(url, body);
    if (typeof body.visited !== 'boolean' || !campaign.steps.some(step => step.places?.includes(body.placeId))) {
      return fail2(422, 'Local inválido para esta campanha');
    }
    return store.withLock(() => {
      const state = loadState(campaign,body);
      const visited = new Set(state.visited ?? []);
      if (body.visited) visited.add(body.placeId);
      else visited.delete(body.placeId);
      state.visited = [...visited];
      store.writeState(campaign.id, state);
      return { visited: state.visited, revision:state.revision };
    });
  },
  'POST /api/state/peek': (body, url) => {
    const campaign = currentCampaign(url, body);
    return store.withLock(() => {
      const state = loadState(campaign,body);
      state.peek = Boolean(body.value);
      store.writeState(campaign.id, state);
      return payload(campaign, state);
    });
  },
  'POST /api/state/reset': (body, url) => {
    const campaign = currentCampaign(url, body);
    return store.withLock(() => {
      loadState(campaign,body);
      const state = engine.createState(campaign);
      store.writeState(campaign.id, state);
      return payload(store.getCampaign(campaign.id), state);
    });
  },
  'GET /api/map': () => markerList(),
  'GET /api/missables': () => ({ checkedAt: new Date().toISOString(), items: store.readMissables() }),
  'POST /api/positions': (body) => {
    if (!body.id || !Number.isFinite(body.x) || !Number.isFinite(body.y) || body.x < 0 || body.y < 0 || body.x > 12288 || body.y > 15360) return fail2(400, 'id, x e y obrigatórios');
    return store.setPosition(body.id, body.x, body.y);
  },
};

class Reply {
  constructor(value) {
    this.status = value.status; this.body = value.body;
  }
}
function fail2(status, message) {
  return new Reply({ status, body: { error: message } });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);

  if (url.pathname === '/api/pin' && req.method === 'POST') {
    const body = await readBody(req);
    if (!PIN) return send(res, 200, { ok: true });
    if (body.pin !== PIN) return fail(res, 401, 'PIN incorreto');
    res.writeHead(200, { 'content-type': 'application/json', 'set-cookie': `dawnguard=${encodeURIComponent(PIN)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000` });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (url.pathname.startsWith('/api/')) {
    if (!authed(req, url)) return fail(res, 401, 'PIN necessário');
    const key = `${req.method} ${url.pathname}`;
    const handler = routes[key];
    if (!handler) return fail(res, 404, 'rota inexistente');
    try {
      const body = req.method === 'GET' ? {} : await readBody(req);
      const result = await handler(body, url);
      if (result instanceof Reply) return send(res, result.status, result.body);
      return send(res, 200, result);
    } catch (error) {
      return fail(res, error.status ?? 500, error.message ?? 'erro interno');
    }
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'método não suportado');
  if (!authed(req, url) && (url.pathname === '/' || url.pathname === '/index.html')) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(pinPage());
  }
  serveStatic(req, res, url);
});

function pinPage() {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/style.css"><title>Dawnwalker — PIN</title>
<main class="pin-wrap"><form class="pin-card" id="f"><h1>The Blood of Dawnwalker</h1><p>Companheiro de campanha</p>
<label>PIN<input name="pin" inputmode="numeric" autocomplete="one-time-code" required autofocus></label>
<button type="submit">Entrar</button><p class="pin-error" id="e" role="alert"></p></form></main>
<script>document.getElementById('f').addEventListener('submit',async(e)=>{e.preventDefault();const r=await fetch('/api/pin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pin:e.target.pin.value})});if(r.ok)location.reload();else document.getElementById('e').textContent='PIN incorreto';});</script>`;
}

server.listen(PORT, HOST, () => {
  console.log('  Progresso salvo em', store.progressDir);
  const nets = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
  console.log(`\n  Companion no ar: http://localhost:${PORT}`);
  for (const ip of nets) console.log(`  na rede:        http://${ip}:${PORT}`);
  if (PIN) console.log('  PIN ativo (DAWNPIN)');
});

export { server };
