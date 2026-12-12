// Distances are editorial thresholds in atlas units, not road lengths or GPS readings.
function nearbySecrets({
  mission,
  center,
  routes,
  points,
  seen,
  eggs,
  available,
  conditions = {},
}) {
  const chapter = mission?.chapter ?? 5;
  const origin = center || mission?.location?.slice(1);
  const results = [];
  const distance = (id) => {
    const p = points.get(id);
    if (!p || !origin?.every(Number.isFinite)) return Infinity;
    return Math.hypot(p[3] - origin[0], p[4] - origin[1]);
  };
  for (const route of routes) {
    if (route.chapter > chapter || !available(route)) continue;
    const step = route.steps.findIndex((_, i) => !seen(route, i));
    if (step < 0 || !fitsVisit(route.id, step, conditions)) continue;
    const [primary, place, , alternate] = route.steps[step];
    const pin = distance(alternate) < distance(primary) ? alternate : primary;
    const gap = distance(pin);
    const resume = step > 0;
    if (gap > 800 && (!resume || center)) continue;
    results.push({
      route,
      step,
      place,
      pin,
      gap,
      alternate: pin !== primary,
      resume,
      near: gap <= 800,
    });
  }
  for (const id of eggs) {
    const gap = distance(id);
    if (gap <= 320) results.push({ pin: id, gap, near: true });
  }
  // Never interrupt an active chain with a new one by default.
  const rank = (p) => (p.resume ? 0 : p.route ? 1 : 2);
  return results.sort((a, b) => rank(a) - rank(b) || a.gap - b.gap);
}

function fitsVisit(id, i, { time, lucia, boat, tool, light }) {
  const late = !time || time === "late" || time === "night";
  const afterMidnight = !time || time === "night";
  if (id === "signal") return !lucia && (i !== 13 || time !== "day");
  if (id === "lights" && i === 0) return late && !light;
  if (id === "beacon")
    return i === 3 ? afterMidnight : !boat && (i === 2 || late);
  if (id === "estate") return afterMidnight && (!tool || i === 4);
  if (id === "memorial" && i === 3) return !light;
  return true;
}
const routeConditions = {
  signal: (i) =>
    i === 13
      ? "Jason · 19h–6h · confirme a mensagem U-235."
      : i
        ? "Continue com Jason, sem trocar de personagem nem usar viagem rápida."
        : "Jason · sequência longa. Salve antes e reserve tempo para as 14 paradas.",
  lights: (i) =>
    [
      "Após as 22h · leve uma lanterna. O encontro pode não aparecer na primeira visita.",
      "Continue a pé a partir do carro.",
      "Descanse com o mesmo personagem.",
    ][i],
  beacon: (i) =>
    [
      "Após as 22h · tente sozinho. Separe barco, equipamento de mergulho e binóculos.",
      "Prefira o horário entre 22h e 4h.",
      "Use um barco com equipamento de mergulho.",
      "Após a 1h · salve antes de subir e leve binóculos.",
    ][i],
  estate: (i) =>
    "Após meia-noite · confira se tem a ferramenta de corte." +
    (i === 4 ? " Salve antes de entrar." : ""),
  memorial: (i) =>
    i === 0
      ? "Procure o contato sentado junto ao memorial."
      : "Leve uma lanterna. Confira a pista anterior antes de continuar.",
  rumba: (i) =>
    i
      ? "Continue dentro do complexo."
      : "Escolha o personagem e salve antes de se sentar.",
};
