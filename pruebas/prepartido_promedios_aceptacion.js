/* Prepartido: vista Promedios (hace, recibe y total por equipo; combinado) para goles, xG, córners, tarjetas y remates (19-dic-2026).
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/prepartido_promedios_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('ad_prepartido', JSON.stringify({vista: 'promedios', n: 10, cond: 'lv'})));
    await p.goto('http://localhost:8777/#prepartido'); await p.waitForTimeout(6000);
    for (const k of ['goles', 'xg', 'co', 'tj', 'rem']) {
      await p.$eval(`[data-pp-pm="${k}"]`, (e) => e.click()); await p.waitForTimeout(300);
      const r = await p.evaluate(() => ({f: document.querySelectorAll('.pp-pm tbody tr').length, c: document.querySelector('.pp-pm tbody td:nth-child(4)') && document.querySelector('.pp-pm tbody td:nth-child(4)').textContent}));
      chk(r.f > 0, `${w} ${k}: ${r.f} filas, total local "${r.c}"`);
    }
    chk(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: sin desborde de la página (la tabla se desplaza adentro)`);
    if (w === 390) await p.screenshot({path: '/tmp/pm390.png'});
    const u = await p.evaluate(() => { const A = window.ADX, m = A.ppProm.find((x) => x[0] === 'xg'); return A.ppPromedio({partidos: [{f: '2026-12-10', st: 'FT', l: 1, v: 2, gl: 0, gv: 1, s: {l: {xg: 2}, v: {xg: 1}}}, {f: '2026-12-09', st: 'FT', l: 1, v: 3, gl: 1, gv: 0, s: {l: {xg: null}, v: {xg: 0.5}}}]}, 1, 'l', m[2]); });
    chk(u.n === 1 && u.f === 2 && u.c === 1, `${w}: un xG vacío no cuenta como 0 (${JSON.stringify(u)})`);
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
