// Keep unacknowledged local edits until the server has accepted them.
const baseKey = storageKey + '-base';
let base = null;
try {
  const saved = JSON.parse(localStorage.getItem(baseKey));
  if (saved && Array.isArray(saved.checked)) base = snapshot(saved);
} catch {}
let running = false;
function snapshot(s) {
  return {
    cursor: s.cursor,
    ultimate: !!s.ultimate,
    checked: [...s.checked].sort(),
    totals: [...(s.totals || [])],
  };
}
function mergeProgress(previous, local, remote) {
  const marks = new Set(remote.checked);
  const before = new Set(previous.checked);
  for (const id of local.checked) if (!before.has(id)) marks.add(id);
  for (const id of before) if (!local.checked.includes(id)) marks.delete(id);
  const totals = Array.from({ length: Math.max(local.totals.length, remote.totals.length) }, (_, i) =>
    local.totals[i] !== previous.totals[i] ? (local.totals[i] ?? 0) : (remote.totals[i] ?? 0),
  );
  return {
    cursor: previous.cursor === local.cursor ? remote.cursor : local.cursor,
    ultimate: previous.ultimate === local.ultimate ? remote.ultimate : local.ultimate,
    checked: [...marks].sort(),
    totals,
  };
}
async function syncProgress() {
  if (running || document.hidden) return;
  running = true;
  const label = byId('sync');
  try {
    const response = await fetch('/api/progress', { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw Error();
    const remote = await response.json();
    const local = snapshot(state);
    const old = base || { cursor: 0, checked: [], totals: [], ultimate: false };
    if (!base && remote) old.cursor = local.cursor <= remote.cursor ? local.cursor : 0;
    const merged = remote ? mergeProgress(old, local, remote) : local;
    let result = remote;
    if (!remote || JSON.stringify(merged) !== JSON.stringify(snapshot(remote))) {
      const put = await fetch('/api/progress', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...merged, revision: remote?.revision || 0 }),
        signal: AbortSignal.timeout(6000),
      });
      if (put.status === 409) {
        label.textContent = 'Conciliando alterações…';
        return;
      }
      if (!put.ok) throw Error();
      result = await put.json();
    }
    base = snapshot(result);
    const latest = snapshot(state);
    const updated = mergeProgress(local, latest, base);
    if (JSON.stringify(latest) !== JSON.stringify(updated)) {
      state = updated;
      checked.clear();
      state.checked.forEach((id) => checked.add(id));
      render(local.cursor !== state.cursor);
      drawCategory();
    }
    localStorage.setItem(storageKey, JSON.stringify(state));
    localStorage.setItem(baseKey, JSON.stringify(base));
    const dirty = JSON.stringify(updated) !== JSON.stringify(base);
    label.textContent = dirty ? 'Salvando…' : 'Sincronizado com o Mac';
    if (dirty) setTimeout(syncProgress, 0);
  } catch {
    label.textContent = 'Sem sincronização · confira o servidor do Mac';
  } finally {
    running = false;
  }
}
setInterval(syncProgress, 6000);
document.addEventListener('visibilitychange', syncProgress);
syncProgress();
