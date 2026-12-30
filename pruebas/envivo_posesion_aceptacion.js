/* En vivo › Estadísticas: posesión minuto a minuto (30-dic-2026, pedido de FAVIO «cómo sube y baja la posesión»; referencia L1
   como piso, diseño propio). Una línea con la posesión del local en cada foto; arriba del 50 % domina el local, abajo el visitante.
   Es la posesión ACUMULADA que reporta el proveedor en cada foto («posesión reportada al minuto X»), nunca la de ese minuto. Solo fotos reales: un minuto sin foto corta la línea. Datos SINTÉTICOS con posesión que sube y baja.
   Uso: servir la raíz en 8777 y correr: node pruebas/envivo_posesion_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const iso = (ms) => new Date(ms).toISOString();
const st = (m) => [['Shots on Goal', Math.round(m / 12), Math.round(m / 18)], ['Total Shots', Math.round(m / 5), Math.round(m / 8)], ['Shots insidebox', Math.round(m / 8), Math.round(m / 12)],
  ['Corner Kicks', Math.round(m / 9), Math.round(m / 15)], ['Total passes', 6 * m, 5 * m], ['Ball Possession', (m === 67 ? 56 : 50 + Math.round(12 * Math.sin(m / 9))) + '%', (m === 67 ? 44 : 50 - Math.round(12 * Math.sin(m / 9))) + '%'], ['Yellow Cards', 1, 2], ['Red Cards', 0, 0], ['expected_goals', (m / 50).toFixed(2), (m / 90).toFixed(2)]];
const EV = [[9, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador A'], [17, null, 'Visita Sur', 'Card', 'Yellow Card', 'Jugador B'], [23, null, 'Local Norte', 'Card', 'Yellow Card', 'Jugador C'],
  [38, null, 'Visita Sur', 'Goal', 'Normal Goal', 'Jugador D'], [44, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador E'], [52, null, 'Visita Sur', 'Card', 'Yellow Card', 'Jugador F'],
  [58, null, 'Visita Sur', 'subst', 'Substitution 1', 'Jugador G'], [61, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador H']];
function datos() {
  const now = Date.now();
  const f = (id, liga, min, l, v, gl, gv, ev) => ({id, liga, estado: min > 45 ? '2H' : '1H', minuto: min, extra: null, inicio: iso(now - (min + 18) * 60e3), l, v, gl, gv, rojas_l: 0, rojas_v: 0, hl: null, hv: null, eq: null, ev, stats: st(min), stats_hora: iso(now - 30e3), actualizado: iso(now - 30e3)});
  const filas = [f(9101, 140, 67, 'Local Norte', 'Visita Sur', 3, 1, EV), f(9102, 39, 34, 'Local Oeste', 'Visita Este', 0, 0, []), f(9103, 61, 44, 'Local Sol', 'Visita Luna', 1, 0, [])];
  const hist = [];
  for (const x of filas) for (let m = 1; m <= x.minuto; m++) {
    if (x.id === 9102 && m >= 20 && m <= 22) continue;
    if (x.id === 9103 && (m < 30 || m === 37)) continue;   // empezamos a guardar en el 30' y falta 1 foto en el 37'   // hueco de 3 minutos: la curva se corta, no se inventa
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
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900]]) {
    const {ctx, p, errs} = await abrir(b, w, h);
    for (const id of ['9101', '9102']) await p.evaluate((id) => document.querySelector(`[data-mo-id="${id}"] [data-mo-tab="stats"]`).click(), id);
    await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const c = document.querySelector('[data-mo-id="9101"]'), fg = c.querySelector('.mo-po'); if (!fg) return null; const sv = fg.querySelector('svg'), pl = sv.querySelector('.pl');
      const d = pl.getAttribute('d'), ys = (d.match(/-?\d+(\.\d+)?,-?\d+(\.\d+)?/g) || []).map((z) => Number(z.split(',')[1]));
      return {n: (d.match(/[ML]/g) || []).length, M: (d.match(/M/g) || []).length, cap: fg.querySelector('figcaption').textContent.replace(/\s+/g, ' ').trim(), ley: fg.querySelector('.mo-ley').textContent,
        arr: Math.min(...ys), aba: Math.max(...ys), mid: Number(sv.querySelector('.po-m').getAttribute('y1')), grad: !!sv.querySelector('linearGradient'), area: sv.querySelectorAll('.pa').length,
        aria: sv.getAttribute('aria-label'), nota: /acumulado del partido/.test((fg.querySelector('.mo-po-n') || {}).textContent || ''), rec: !!fg.querySelector('.mo-po-r'), alto: sv.getBoundingClientRect().height, fuera: fg.getBoundingClientRect().right > c.getBoundingClientRect().right + 1}; });
    chk(r && r.n === 67 && r.M === 1, `${w}: un punto por foto con posesión, 67 de 67, una sola línea (${r && r.n}/${r && r.M})`);
    chk(r && r.arr < r.mid && r.aba > r.mid, `${w}: la línea sube por encima y baja por debajo del 50 %`);
    chk(r && /Posesión reportada/.test(r.cap) && /Al minuto 67 56 % Local Norte/.test(r.cap) && !/minuto a minuto/i.test(r.cap), `${w}: rótulo «posesión reportada al minuto X», no «de ese minuto» (${r && r.cap})`);
    chk(r && /acumulada/.test(r.aria) && /No es la posesión de cada minuto/.test(r.aria) && r.nota, `${w}: aclara que es el acumulado del proveedor`);
    chk(r && r.grad && r.area === 1 && /Arriba: Local Norte/.test(r.ley) && /Abajo: Visita Sur/.test(r.ley), `${w}: área con color de cada equipo y leyenda de qué lado es cada uno`);
    chk(r && /Máxima 62 %, mínima 38 %/.test(r.aria), `${w}: descripción accesible con máximo y mínimo (${r && r.aria.slice(0, 90)})`);
    chk(r && r.alto >= 40 && !r.fuera, `${w}: legible y sin salirse de la tarjeta (${r && Math.round(r.alto)} px)`);
    const h2 = await p.evaluate(() => { const pl = document.querySelector('[data-mo-id="9102"] .mo-po .pl'); return pl ? (pl.getAttribute('d').match(/M/g) || []).length : 0; });
    chk(h2 === 2, `${w}: el hueco de 20' a 22' corta la línea en dos tramos (${h2})`);
    chk(r && !r.rec, `${w}: con historia desde el 1' no dice «recopilando»`);
    await p.evaluate(() => document.querySelector('[data-mo-id="9103"] [data-mo-tab="stats"]').click()); await p.waitForTimeout(300);
    const r3 = await p.evaluate(() => { const fg = document.querySelector('[data-mo-id="9103"] .mo-po'); if (!fg) return null; const d = fg.querySelector('.pl').getAttribute('d');
      return {M: (d.match(/M/g) || []).length, rec: (fg.querySelector('.mo-po-r') || {}).textContent || '', x0: Number(d.match(/M(-?[\d.]+)/)[1])}; });
    chk(r3 && r3.M === 2, `${w}: faltar 1 sola foto (37') ya corta la línea, sin interpolar (${r3 && r3.M})`);
    chk(r3 && /Recopilando desde el minuto 30/.test(r3.rec) && r3.x0 > 150, `${w}: partido que se empezó a guardar en el 30': lo dice y la línea arranca ahí (${r3 && r3.x0})`);
    chk(!errs.length, `${w}: sin errores ${errs.join(' | ')}`);
    if (w === 390) { const c = await p.$('[data-mo-id="9101"] .mo-po'); await c.screenshot({path: '/tmp/posesion_390.png'}); }
    await ctx.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
