/* Puesto en la liga y termómetro de cómo llega (forma-liga.js, 30-dic-2026, pedido de FAVIO). En vivo con datos SINTÉTICOS:
   9101 tiene previa (puesto y últimos 5), 9102 no tiene: debe decir «s/d», nunca un número inventado. Prepartido con los datos del repo.
   Basado en el armado de:  En vivo › Estadísticas: posesión minuto a minuto (30-dic-2026, pedido de FAVIO «cómo sube y baja la posesión»; referencia L1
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
  await p.route(/data\/fichas_af\.json/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({fichas: {9101: {lg: 140, l: 'Local Norte', v: 'Visita Sur', prev: {t: iso(Date.now()), eq: [
    {n: 'Visita Sur', forma: 'DDDDE', momento: {p5: 1}, liga: {n: 'Liga Sintética', pos: 18, equipos: 20, pts: 9, pj: 17}},
    {n: 'Local Norte', forma: 'VVEVD', momento: {p5: 10}, liga: {n: 'Liga Sintética', pos: 2, equipos: 20, pts: 38, pj: 17}}]}}}})}));
  await p.route(/data\/ledger\/pronosticos\.jsonl/, (r) => r.fulfill({status: 200, contentType: 'text/plain', body: D.led}));
  if (prev) await p.addInitScript((v) => localStorage.setItem('ad_monitor', v), JSON.stringify(prev));
  await p.goto('http://localhost:8777/#envivo'); await p.waitForTimeout(5000);
  await p.evaluate(() => { const o = window.ADX.idBaseDeApi; window.ADX.idBaseDeApi = (id) => (id === 9101 ? 777 : o ? o(id) : null); window.ADX.rerender(); });
  await p.waitForTimeout(800); await p.evaluate(() => window.ADX.rerender()); await p.waitForTimeout(300);
  return {ctx, p, errs, D};
}
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900], [2560, 1440]]) {
    const {ctx, p, errs} = await abrir(b, w, h);
    const r = await p.evaluate(() => { const q = (id, lado) => { const s = document.querySelector(`[data-mo-id="${id}"] .mo-eq .${lado} .pf`); return s ? {t: s.textContent.replace(/\s+/g, ' ').trim(), nd: s.classList.contains('pf-nd'), tit: s.title, bar: !!(s.querySelector('.pf-t i') && s.querySelector('.pf-t i').offsetWidth), cls: (s.querySelector('.pf-t') || {}).className} : null; };
      return {l: q(9101, 'l'), v: q(9101, 'v'), l2: q(9102, 'l'), ley: (document.querySelector('.pf-ley') || {}).textContent || '', sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        cort: [...document.querySelectorAll('.mo-c .mo-eq b:not(.pf-p)')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent),
        tap: [...document.querySelectorAll('.mo-c .pf')].every((x) => { const a = x.getBoundingClientRect(), c = x.closest('.mo-c').getBoundingClientRect(); return a.right <= c.right + 1 && a.left >= c.left - 1; })}; });
    chk(r.l && /^2\.º/.test(r.l.t) && /67 %/.test(r.l.t) && /al/.test(r.l.cls), `${w}: local con puesto 2.º y 67 % (10 de 15), aunque la ficha traiga los equipos en otro orden (${r.l && r.l.t})`);
    chk(r.v && /^18\.º/.test(r.v.t) && /7 %/.test(r.v.t) && /ba/.test(r.v.cls), `${w}: visitante 18.º con 7 % (1 de 15) en color bajo (${r.v && r.v.t})`);
    chk(r.l && /no una probabilidad/.test(r.l.tit) && /de 20 en Liga Sintética/.test(r.l.t), `${w}: explica que es forma reciente, no probabilidad, y de qué liga`);
    chk(r.l2 && r.l2.nd && /^s\/d$/.test(r.l2.t), `${w}: partido sin previa dice «s/d», sin número inventado (${r.l2 && r.l2.t})`);
    chk(/puesto en su liga/.test(r.ley) && /no es probabilidad/.test(r.ley), `${w}: leyenda visible arriba de las tarjetas`);
    chk(r.l && r.l.bar === (w > 360), `${w}: termómetro con barra${w > 360 ? '' : ' (en 320 queda solo el % en color, para no cortar nombres)'}`);
    chk(!r.cort.length && r.tap, `${w}: sin nombres cortados y nada sale de la tarjeta (${r.cort.join(', ')})`);
    chk(r.sobra <= 1, `${w}: sin desborde horizontal (${r.sobra})`);
    chk(!errs.length, `${w}: sin errores ${errs.join(' | ')}`);
    if (w === 390) { await p.screenshot({path: '/tmp/pf_envivo_390.png'}); }
    await ctx.close();
  }
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900]]) {
    const p = await b.newPage({viewport: {width: w, height: h}}); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8777/#prepartido'); await p.waitForTimeout(7000);
    const r = await p.evaluate(() => ({n: document.querySelectorAll('.pp-c').length, pf: document.querySelectorAll('.pp-c .mo-eq .pf').length, ok: [...document.querySelectorAll('.pp-c .mo-eq .pf:not(.pf-nd)')].filter((x) => /^\d+\.º.*\d+ %/.test(x.textContent.replace(/\s+/g, ' '))).length,
      ley: !!document.querySelector('.pf-ley'), sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth, cort: [...document.querySelectorAll('.pp-c .mo-eq b:not(.pf-p)')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent)}));
    chk(r.n > 0 && r.pf === 2 * r.n, `${w}: Prepartido: cada equipo de cada partido tiene su puesto y termómetro (${r.pf} de ${2 * r.n})`);
    chk(r.ok > 0 && r.ley, `${w}: Prepartido: datos reales de la previa (${r.ok} con puesto y %) y leyenda`);
    chk(!r.cort.length && r.sobra <= 1, `${w}: Prepartido sin cortes ni desborde (${r.cort.join(', ')})`);
    chk(!errs.length, `${w}: Prepartido sin errores ${errs.join(' | ')}`);
    if (w === 390) { const c = await p.$('.pp-c'); if (c) await c.screenshot({path: '/tmp/pf_pp_390.png'}); }
    await p.close();
  }
  for (const [w, h] of [[320, 640], [390, 844], [1440, 900]]) {
    const p = await b.newPage({viewport: {width: w, height: h}}); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8777/#partidos'); await p.waitForTimeout(8000);
    const r = await p.evaluate(() => ({pf: document.querySelectorAll('.ag-e .pf:not(.pf-nd)').length, nd: document.querySelectorAll('.ag-e .pf-nd').length, sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      gol: [...document.querySelectorAll('.ag-e:has(.pf)')].filter((e) => { const g = e.querySelector('.ag-g'), n = e.querySelector('.ag-nm'); return g && Math.abs(g.getBoundingClientRect().top - n.getBoundingClientRect().top) > 6; }).length}));
    chk(r.pf > 0 && !r.nd, `${w}: Partidos: puesto y termómetro en los partidos con previa, sin llenar de «s/d» los demás (${r.pf})`);
    chk(!r.gol && r.sobra <= 1, `${w}: Partidos: el gol queda en la línea del nombre y no hay desborde`);
    chk(!errs.length, `${w}: Partidos sin errores ${errs.join(' | ')}`);
    await p.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
