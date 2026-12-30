/* En vivo: fila de filtros rápidos (28-dic-2026, referencia L1 en PC como piso visual, diseño propio).
   Cada acceso muestra cuántos partidos en juego lo cumplen AHORA (las mismas reglas de Filtros: null no es 0),
   un toque lo aplica y otro lo saca; el que da 0 queda apagado. Datos SINTÉTICOS.
   Uso: servir la raíz en 8777 y correr: node pruebas/envivo_rapidos_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const iso = (ms) => new Date(ms).toISOString();
const st = (m) => [['Shots on Goal', Math.round(m / 12), Math.round(m / 18)], ['Total Shots', Math.round(m / 5), Math.round(m / 8)], ['Shots insidebox', Math.round(m / 8), Math.round(m / 12)],
  ['Corner Kicks', Math.round(m / 9), Math.round(m / 15)], ['Total passes', 6 * m, 5 * m], ['Ball Possession', '56%', '44%'], ['Yellow Cards', 1, 2], ['Red Cards', 0, 0], ['expected_goals', (m / 50).toFixed(2), (m / 90).toFixed(2)]];
const EV = [[9, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador A'], [17, null, 'Visita Sur', 'Card', 'Yellow Card', 'Jugador B'], [23, null, 'Local Norte', 'Card', 'Yellow Card', 'Jugador C'],
  [38, null, 'Visita Sur', 'Goal', 'Normal Goal', 'Jugador D'], [44, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador E'], [52, null, 'Visita Sur', 'Card', 'Yellow Card', 'Jugador F'],
  [58, null, 'Visita Sur', 'subst', 'Substitution 1', 'Jugador G'], [61, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador H']];
function datos() {
  const now = Date.now();
  const f = (id, liga, min, l, v, gl, gv, ev) => ({id, liga, estado: min > 45 ? '2H' : '1H', minuto: min, extra: null, inicio: iso(now - (min + 18) * 60e3), l, v, gl, gv, rojas_l: 0, rojas_v: 0, hl: null, hv: null, eq: null, ev, stats: st(min), stats_hora: iso(now - 30e3), actualizado: iso(now - 30e3)});
  const filas = [f(9101, 140, 67, 'Local Norte', 'Visita Sur', 3, 1, EV), f(9102, 39, 34, 'Local Oeste', 'Visita Este', 0, 0, [])];
  const hist = [];
  for (const x of filas) for (let m = 1; m <= x.minuto; m++) {
    if (x.id === 9102 && m >= 20 && m <= 22) continue;   // hueco de 3 minutos: la curva se corta, no se inventa
    const s = st(m); s[1][1] = Math.max(0, s[1][1] + Math.round(2 * Math.sin(m / 5)));
    hist.push({id: x.id, minuto: m, t: iso(now - (x.minuto - m) * 60e3), stats: s});
  }
  const c = JSON.stringify({fixture: 'fd:777', forecast_at: iso(now - 30 * 36e5), kickoff: iso(now - 85 * 60e3), market: '1X2_90', model: 'v2', p_ppm: [512300, 251200, 236500]});
  return {filas, hist, led: JSON.stringify({c, sha256: 'ab'.repeat(32), lote: 'x'}) + '\n'};
}
async function abrir(b, w, h, prev) {   // estas pruebas son del estilo «Curva»; el superpuesto tiene la suya (envivo_superpuesto_aceptacion.js)
  const D = datos();
  const ctx = await b.newContext({viewport: {width: w, height: h}}); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/\/rest\/v1\/vivo_af\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(D.filas)}));
  await p.route(/\/rest\/v1\/vivo_af_hist\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(D.hist)}));
  await p.route(/data\/ledger\/pronosticos\.jsonl/, (r) => r.fulfill({status: 200, contentType: 'text/plain', body: D.led}));
  if (prev) await p.addInitScript((v) => localStorage.setItem('ad_monitor', v), JSON.stringify(prev));
  await p.goto('http://localhost:8777/#envivo'); await p.waitForTimeout(5000);
  await p.evaluate(() => { const o = window.ADX.idBaseDeApi; window.ADX.idBaseDeApi = (id) => (id === 9101 ? 777 : o ? o(id) : null); window.ADX.rerender(); });
  await p.waitForTimeout(800); await p.evaluate(() => window.ADX.rerender()); await p.waitForTimeout(300);
  return {ctx, p, errs, D};
}
(async () => {
  const b = await chromium.launch();
  const ESP = {pos65: 0, arco10: 1, co8: 1, rem20: 1, fin75: 0, emp: 1, roja: 0};
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900], [1920, 1080]]) {
    const {ctx, p, errs} = await abrir(b, w, h);
    const r = await p.evaluate(() => [...document.querySelectorAll('.mo-rap [data-mo-frq]')].map((x) => { const q = x.getBoundingClientRect();
      return {k: x.dataset.moFrq, n: Number(x.querySelector('.mo-rap-i b').textContent), cero: x.classList.contains('cero'), w: q.width, h: q.height, corta: x.scrollWidth > x.clientWidth + 1, t: x.querySelector('.mo-rap-t').textContent}; }));
    chk(r.length === 12, `${w}: 12 filtros rápidos a la vista (${r.length})`);
    chk(Object.entries(ESP).every(([k, n]) => (r.find((x) => x.k === k) || {}).n === n), `${w}: conteos correctos ${JSON.stringify(Object.fromEntries(r.map((x) => [x.k, x.n])))}`);
    chk(r.every((x) => x.cero === (x.n === 0)), `${w}: los que dan 0 quedan apagados`);
    chk(r.every((x) => x.w >= 44 && x.h >= 44 && !x.corta), `${w}: botones táctiles ≥ 44 px sin texto cortado`);
    await p.evaluate(() => document.querySelector('[data-mo-frq="co8"]').click()); await p.waitForTimeout(400);
    const a = await p.evaluate(() => ({on: document.querySelector('[data-mo-frq="co8"]').getAttribute('aria-pressed'), vis: [...document.querySelectorAll('.mo-grid [data-mo-id]')].filter((x) => x.offsetParent).map((x) => x.dataset.moId), cnt: (document.querySelector('.mo-fr-cnt') || {}).textContent || '',
      fr: JSON.parse(localStorage.getItem('ad_monitor')).fr}));
    chk(a.on === 'true' && a.vis.join() === '9101' && a.fr.co === 8, `${w}: «8+ córners» aplica la regla y queda marcado (${JSON.stringify(a.vis)}, ${a.cnt.trim()})`);
    await p.evaluate(() => document.querySelector('[data-mo-frq="co8"]').click()); await p.waitForTimeout(400);
    const z = await p.evaluate(() => ({on: document.querySelector('[data-mo-frq="co8"]').getAttribute('aria-pressed'), vis: [...document.querySelectorAll('.mo-grid [data-mo-id]')].filter((x) => x.offsetParent).length}));
    chk(z.on === 'false' && z.vis === 2, `${w}: otro toque lo saca y vuelven los 2 partidos`);
    const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    chk(sobra <= 1, `${w}: sin desborde horizontal (${sobra})`);
    chk(!errs.length, `${w}: sin errores ${errs.join(' | ')}`);
    if (w === 390 || w === 1440) await p.screenshot({path: `/tmp/rap_${w}.png`});
    await ctx.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
