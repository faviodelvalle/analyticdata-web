/* En vivo: resumen de partidos terminados (V7 CH-047): 1 a 3 hechos, pronóstico sellado antes del inicio y su resultado (19-dic-2026).
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/envivo_pospartido_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport: {width: 390, height: 900}}); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:8777/#envivo'); await p.waitForTimeout(6000);
  // hechos con datos sintéticos (no dependen del día)
  const h = await p.evaluate(() => {
    const M = window.ADX.monitorVivo;
    const base = {id: 1, l: 'Local', v: 'Visita', estado: 'FT', inicio: '2026-12-18T19:00:00Z'};
    const st = (xl, xv) => [['expected_goals', String(xl), String(xv)]];
    const ev = (arr) => arr.map(([m, lado, tipo, det]) => [m, null, lado ? 'Visita' : 'Local', tipo || 'Goal', det || 'Normal Goal', 'Jugador ' + m]);
    return {
      gana: M.hechos(Object.assign({}, base, {gl: 2, gv: 1, stats: st(0.6, 2.1), ev: ev([[10, 0], [40, 1], [78, 0]])})),
      remonta: M.hechos(Object.assign({}, base, {gl: 2, gv: 1, stats: st(1.5, 1.2), ev: ev([[5, 0], [30, 1], [60, 0], [62, 0, 'Var', 'Goal cancelled'], [85, 0]])})),
      empate: M.hechos(Object.assign({}, base, {gl: 1, gv: 1, stats: st(2.4, 0.5), ev: ev([[20, 0], [70, 1]])})),
      sinStats: M.hechos(Object.assign({}, base, {gl: 0, gv: 0, stats: [], ev: []})),
    };
  });
  chk(h.gana[0] === 'Ganó Local 2-1 de local.', `resultado: "${h.gana[0]}"`);
  chk(/al 78'/.test(h.gana[1]), `gol que definió: "${h.gana[1]}"`);
  chk(/menos ocasiones claras/.test(h.gana[2]), `ganó con menos xG: "${h.gana[2]}"`);
  chk(/al 85'/.test(h.remonta[1]), `el gol anulado por VAR no cuenta como el que definió: "${h.remonta[1]}"`);
  chk(/no lo pudo ganar/.test(h.empate[1]), `empate con mucho más xG de un lado: "${h.empate[1]}"`);
  chk(h.sinStats.length === 1, `sin estadísticas no inventa hechos (${h.sinStats.length})`);
  chk([h.gana, h.remonta, h.empate].every((x) => x.length <= 3), 'nunca más de 3 hechos');
  // pronóstico sellado: solo si se selló antes del inicio
  // el registro (medio MB) se baja solo si el partido es de una liga que pronosticamos: se simula que lo es
  await p.evaluate(() => { const A = window.ADX, prev = A.idBaseDeApi; A.idBaseDeApi = () => 558794; A.monitorVivo.resumen({id: 1, l: 'a', v: 'b', estado: 'FT', gl: 0, gv: 0, stats: [], ev: []}); A.idBaseDeApi = prev; });
  await p.waitForTimeout(1500);
  const s = await p.evaluate(() => {
    const M = window.ADX.monitorVivo, A = window.ADX, prev = A.idBaseDeApi;
    A.idBaseDeApi = () => 558794;
    const f = {id: 9, l: 'Casa', v: 'Fuera', estado: 'FT', gl: 2, gv: 0, inicio: '2026-12-18T19:00:00Z', stats: [], ev: []};
    const sello = M.selloDe(f), html = M.resumen(f);
    const tarde = M.selloDe(Object.assign({}, f, {inicio: '2026-12-01T19:00:00Z'}));   // inicio anterior al sellado = no vale
    A.idBaseDeApi = () => null; const sinBase = M.selloDe(f);
    A.idBaseDeApi = prev;
    return {p: sello && sello.p_ppm, html, tarde, sinBase};
  });
  chk(s.p && s.p.length === 3, `encuentra el pronóstico sellado (${s.p})`);
  chk(/acertó el más probable/.test(s.html) && /Brier 0,2/.test(s.html), 'muestra acierto y Brier del partido');
  chk(/href="#prueba"/.test(s.html), 'enlaza al registro para verificar');
  chk(s.tarde === null, 'un pronóstico sellado después del inicio no se muestra');
  chk(s.sinBase === null, 'sin enlace a nuestra base no se muestra pronóstico');
  // interfaz real: botón Resumen en los terminados (si hay alguno en este momento)
  const n = await p.evaluate(() => document.querySelectorAll('[data-mo-pos]').length);
  if (n) {
    await p.$eval('details.mo-más:last-of-type', (e) => { e.open = true; });
    await p.$eval('[data-mo-pos]', (e) => e.click()); await p.waitForTimeout(400);
    const r = await p.evaluate(() => ({c: !!document.querySelector('.mo-pos-c .mo-pos'), exp: document.querySelector('[data-mo-pos]').getAttribute('aria-expanded'), h: document.querySelector('[data-mo-pos]').getBoundingClientRect().height, desb: document.documentElement.scrollWidth > innerWidth}));
    chk(r.c && r.exp === 'true', `${n} terminados: "Resumen" abre la tarjeta con la pestaña Resumen`);
    chk(r.h >= 44, `botón Resumen de 44 px (${r.h})`);
    chk(!r.desb, '390: sin desborde');
    await p.$eval('.mo-pos-c', (e) => e.scrollIntoView()); await p.screenshot({path: '/tmp/pos390.png'});
  } else console.log('(no hay partidos terminados en las últimas 3 horas: se saltea la parte visual)');
  chk(errs.length === 0, `sin errores ${errs.join(' | ')}`);
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
