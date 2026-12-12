import {checkpoint} from './storage.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID, createHash } from 'node:crypto';
import { validateCampaign } from './engine.mjs';

const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(root, 'data');
const bundledCampaigns = path.join(root, 'campaigns');
const instance = createHash('sha256').update(root).digest('hex').slice(0, 12);
const personalRoot = path.join(os.homedir(), '.dawnwalker-companion', instance);

function canWrite(directory) {
  const probe = path.join(directory, '.write-test-' + randomUUID());
  try {
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(probe, '', { flag: 'wx', mode: 0o600 });
    fs.unlinkSync(probe);
    return true;
  } catch (error) {
    if (['EACCES', 'EPERM', 'EROFS'].includes(error.code)) return false;
    throw error;
  }
}

function storageRoot() {
  if (!fs.existsSync(personalRoot) && canWrite(dataDir) && canWrite(bundledCampaigns)) return root;
  fs.mkdirSync(personalRoot, { recursive: true, mode: 0o700 });
  for (const source of [dataDir, bundledCampaigns]) {
    const destination = path.join(personalRoot, path.basename(source));
    fs.mkdirSync(destination, { recursive: true, mode: 0o700 });
    for (const name of fs.readdirSync(source)) {
      if (source === dataDir && !/^(settings|positions|state-[a-z0-9-]+)\.json$/.test(name)) continue;
      if (!name.endsWith('.json')) continue;
      const target = path.join(destination, name);
      if (fs.existsSync(target)) continue;
      const file = path.join(source, name);
      if (!fs.lstatSync(file).isFile()) continue;
      fs.copyFileSync(file, target, fs.constants.COPYFILE_EXCL);
    }
  }
  return personalRoot;
}

const writableRoot = storageRoot();
const campaignsDir = path.join(writableRoot, 'campaigns');
const progressDir = path.join(writableRoot, 'data');
const settingsFile = path.join(progressDir, 'settings.json');
const positionsFile = path.join(progressDir, 'positions.json');

let chain = Promise.resolve();
/** Serialise writes so two requests never interleave a temp file. */
export function withLock(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

export function writeJson(file, value) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(tmp, JSON.stringify(value, null, 1), { flag: 'wx' });
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export function safeId(id) {
  return /^[a-z0-9][a-z0-9-]{0,63}$/.test(id) ? id : null;
}

export function listCampaigns() {
  const out = [];
  for (const name of fs.readdirSync(campaignsDir)) {
    if (!name.endsWith('.json')) continue;
    const raw = readJson(path.join(campaignsDir, name), null);
    if (!raw || validateCampaign(raw).length) continue;
    out.push({ id: raw.id, title: raw.title, subtitle: raw.subtitle ?? null, steps: raw.steps.length, updatedAt: fs.statSync(path.join(campaignsDir, name)).mtime.toISOString() });
  }
  return out.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
}

export function getCampaign(id) {
  const clean = safeId(id);
  if (!clean) return null;
  const raw = readJson(path.join(campaignsDir, `${clean}.json`), null);
  if (!raw) return null;
  const errors = validateCampaign(raw);
  if (errors.length) {
    const err = new Error(`Campanha inválida:\n${errors.slice(0, 8).join('\n')}`);
    err.status = 422;
    throw err;
  }
  return raw;
}

export function saveCampaign(campaign) {
  const errors = validateCampaign(campaign);
  if (errors.length) {
    const err = new Error(`Campanha inválida:\n${errors.slice(0, 8).join('\n')}`);
    err.status = 422;
    throw err;
  }
  writeJson(path.join(campaignsDir, `${campaign.id}.json`), { schema: 1, ...campaign });
  return campaign;
}

export function deleteCampaign(id) {
  const clean = safeId(id);
  if (!clean) return false;
  const file = path.join(campaignsDir, `${clean}.json`);
  if (!fs.existsSync(file)) return false;
  fs.unlinkSync(file);
  fs.rmSync(stateFile(clean), { force: true });
  return true;
}

export function getSettings() {
  return { activeCampaign: null, peekDefault: false, ...readJson(settingsFile, {}) };
}

export function setSettings(patch) {
  const next = { ...getSettings(), ...patch };
  writeJson(settingsFile, next);
  return next;
}

export function stateFile(campaignId) {
  return path.join(progressDir, `state-${campaignId}.json`);
}

export function readState(campaignId) {
  return readJson(stateFile(campaignId), null);
}

export function writeState(campaignId, state) {
  state.revision = (readState(campaignId)?.revision ?? 0) + 1;
  checkpoint(stateFile(campaignId), state);
}

export function readPositions() {
  return readJson(positionsFile, {});
}

export function setPosition(markerId, x, y) {
  const positions = readPositions();
  positions[markerId] = { x, y, at: new Date().toISOString() };
  writeJson(positionsFile, positions);
  return positions[markerId];
}

export function readMissables() {
  return readJson(path.join(dataDir, 'missables.json'), []);
}

export { root, campaignsDir, dataDir, progressDir };
