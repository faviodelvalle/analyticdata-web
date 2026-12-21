/* En vivo, gráfico «Superpuesto» (21-dic-2026 tarde, capturas de PC de FAVIO de la referencia L1 como piso visual; diseño propio):
   los dos equipos salen de la misma base, línea con área degradada, promedio de los últimos 5' con lectura (nunca se inventa un minuto),
   un hueco corta la línea, goles como pelota encima de la línea del que hizo el gol. Además: el negro de la página (#07090A) y de las
   tarjetas (#0C1013), y las banderas en círculo. Datos SINTÉTICOS (se interceptan vivo_af, vivo_af_hist y el registro).
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/envivo_superpuesto_aceptacion.js */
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
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]]) {
    const {ctx, p, errs} = await abrir(b, w, h);
    const g = await p.evaluate(() => { const s = document.querySelector('[data-mo-id="9101"] .mo-g'); if (!s) return null; const r = s.getBoundingClientRect();
      const base = s.querySelector('.eje'), sl = [...s.querySelectorAll('path.sl')], sa = [...s.querySelectorAll('path.sa')];
      const yb = Number(base.getAttribute('y1')), H = s.viewBox.baseVal.height;
      const ys = sl.flatMap((q) => (q.getAttribute('d').match(/-?\d+(\.\d+)?,-?\d+(\.\d+)?/g) || []).map((z) => Number(z.split(',')[1])));
      const nPts = sl.map((q) => (q.getAttribute('d').match(/[ML]/g) || []).length);
      return {clase: s.getAttribute('class'), sl: sl.length, sa: sa.length, l: s.querySelectorAll('path.sl.l').length, v: s.querySelectorAll('path.sl.v').length,
        rect: s.querySelectorAll('rect.l,rect.v').length, cu: s.querySelectorAll('path.cu').length, bal: s.querySelectorAll('.gs .bal').length,
        balArriba: [...s.querySelectorAll('.gs .bal')].every((c) => Number(c.getAttribute('cy')) < yb), yb, H, max: Math.max(...ys), nPts,
        grad: sa.every((q) => /^url\(#moSg/.test(q.getAttribute('fill')) && s.querySelector(q.getAttribute('fill').slice(4, -1))), alto: r.height, ancho: r.width,
        stroke: sl[0] ? getComputedStyle(sl[0]).stroke : '', ley: (s.parentElement.querySelector('.mo-ley') || {}).textContent || ''}; });
    chk(g && /est-sup/.test(g.clase) && g.sl === 2 && g.sa === 2 && g.l === 1 && g.v === 1, `${w}: de entrada, «Superpuesto»: una línea y un área por equipo (${JSON.stringify(g && {c: g.clase, sl: g.sl, sa: g.sa})})`);
    chk(g && g.rect === 0 && g.cu === 0, `${w}: sin barras ni curva de arriba/abajo debajo`);
    chk(g && g.yb > g.H * 0.75 && g.max <= g.yb + 0.01, `${w}: los dos equipos salen de la misma base, abajo (base ${g && g.yb} de ${g && g.H}; punto más bajo ${g && g.max})`);
    chk(g && g.nPts.every((n) => n === 66), `${w}: un punto por minuto con lectura, 66 de 66 (del 2' al 67'; el 1' no tiene foto anterior) (no se agregan puntos entre minutos) (${g && g.nPts})`);
    chk(g && g.grad, `${w}: el área se llena con un degradado propio de cada equipo`);
    chk(g && g.bal === 4 && g.balArriba, `${w}: los 4 goles como pelota encima de la línea (${g && g.bal})`);
    chk(g && /últimos 5'/.test(g.ley), `${w}: la leyenda dice que es el promedio de los últimos 5 minutos (${g && g.ley.trim().slice(0, 80)})`);
    chk(g && g.alto >= 110 && g.alto <= 330, `${w}: gráfico legible (${g && Math.round(g.alto)} px)`);
    const cortes = await p.evaluate(() => document.querySelectorAll('[data-mo-id="9102"] .mo-g path.sl').length);
    chk(cortes === 4, `${w}: el hueco de 20' a 22' corta la línea de cada equipo en dos tramos (${cortes} trazos)`);
    const col = await p.evaluate(() => ({html: getComputedStyle(document.documentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor, card: getComputedStyle(document.querySelector('.mo-c')).backgroundColor}));
    chk(col.body === 'rgb(7, 9, 10)' && col.html === 'rgb(7, 9, 10)', `${w}: fondo de la página #07090A (${col.body})`);
    chk(col.card === 'rgb(12, 16, 19)', `${w}: tarjetas #0C1013 (${col.card})`);
    const fl = await p.evaluate(() => [...document.querySelectorAll('.mo-paises button')].map((bt) => { const f = bt.querySelector('.mo-fl'), r = f.getBoundingClientRect(), cs = getComputedStyle(f), rb = bt.getBoundingClientRect();
      return {w: Math.round(r.width), h: Math.round(r.height), br: cs.borderRadius, bh: rb.height, bw: rb.width, corta: bt.scrollWidth > bt.clientWidth + 1}; }));
    chk(fl.length >= 2 && fl.every((q) => q.w === q.h && q.w >= 34 && q.br === '50%'), `${w}: banderas del menú de países en círculo de ${fl[0] && fl[0].w} px (${fl.length})`);
    chk(fl.every((q) => q.bh >= 44 && q.bw >= 44 && !q.corta), `${w}: cada país es un botón táctil ≥ 44 px y sin texto cortado`);
    const fc = await p.evaluate(() => { const f = document.querySelector('.mo-ch .mo-fl'); const r = f.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), br: getComputedStyle(f).borderRadius}; });
    chk(fc.w === fc.h && fc.br === '50%', `${w}: bandera de la tarjeta en círculo (${JSON.stringify(fc)})`);
    const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    chk(sobra <= 1, `${w}: sin desborde horizontal (${sobra})`);
    chk(!errs.length, `${w}: sin errores de JavaScript ${errs.join(' | ')}`);
    if ([390, 1440].includes(w)) { const c = await p.$('[data-mo-id="9101"]'); await c.scrollIntoViewIfNeeded(); await c.screenshot({path: `/tmp/sup_tarjeta_${w}.png`}); await p.screenshot({path: `/tmp/sup_pagina_${w}.png`}); }
    await ctx.close();
  }
  /* los otros estilos siguen y se pueden elegir en Ajustes */
  {
    const {ctx, p} = await abrir(b, 390, 844);
    const est = await p.evaluate(() => [...document.querySelectorAll('[data-mo-estilo]')].map((x) => x.dataset.moEstilo));
    await p.evaluate(() => document.querySelector('[data-mo-ajp="1"]').click()); await p.waitForTimeout(300);
    const est2 = await p.evaluate(() => [...document.querySelectorAll('[data-mo-estilo]')].map((x) => x.dataset.moEstilo));
    const todos = est.length ? est : est2;
    chk(['sup', 'curva', 'barras', 'linea', 'ema'].every((k) => todos.includes(k)), `Ajustes conserva los 5 estilos (${todos})`);
    if (todos.length) { await p.evaluate(() => document.querySelector('[data-mo-estilo="curva"]').click()); await p.waitForTimeout(400);
      const r = await p.evaluate(() => ({c: document.querySelector('[data-mo-id="9101"] .mo-g').getAttribute('class'), g: JSON.parse(localStorage.getItem('ad_monitor')).aj.estilo}));
      chk(/est-curva/.test(r.c) && r.g === 'curva', `elegir «Curva» se respeta y se guarda (${JSON.stringify(r)})`); }
    await ctx.close();
    const o = await abrir(b, 390, 844, {aj: {estilo: 'curva', v21: 1, v22: 1}});
    const c2 = await o.p.evaluate(() => document.querySelector('[data-mo-id="9101"] .mo-g').getAttribute('class'));
    chk(/est-curva/.test(c2), `al volver, sigue la elección guardada (${c2})`);
    await o.ctx.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
