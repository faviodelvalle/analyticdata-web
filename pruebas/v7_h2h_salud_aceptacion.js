/* V7 (19-dic-2026): cara a cara en el Prepartido y resumen del estado de los datos en el En vivo.
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/v7_h2h_salud_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 1440]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('ad_prepartido', JSON.stringify({vista: 'comparar'})));
    await p.goto('http://localhost:8777/#prepartido'); await p.waitForTimeout(6000);
    const r = await p.evaluate(() => ({con: document.querySelectorAll('.pp-h2h').length, sin: document.querySelectorAll('.pp-h2h-0').length, sum: document.querySelector('.pp-h2h summary') && document.querySelector('.pp-h2h summary').textContent}));
    chk(r.con + r.sin > 0, `${w}: cara a cara en las tarjetas (${r.con} con cruces, ${r.sin} sin) ${r.sum || ''}`);
    const u = await p.evaluate(() => window.ADX.ppH2H({partidos: [{id: 1, f: '2026-10-01', st: 'FT', l: 1, v: 2, gl: 2, gv: 0, ln: 'Liga'}, {id: 2, f: '2026-05-01', st: 'FT', l: 2, v: 1, gl: 1, gv: 1, ln: 'Liga'}, {id: 3, f: '2026-04-01', st: 'FT', l: 1, v: 3, gl: 0, gv: 0}]}, {partidos: [{id: 1, f: '2026-10-01', st: 'FT', l: 1, v: 2, gl: 2, gv: 0, ln: 'Liga'}]}, 1, 2));
    chk(u.n === 2 && u.g === 1 && u.e === 1 && u.pd === 0, `${w}: cruces sin repetir y por id (${JSON.stringify({n: u.n, g: u.g, e: u.e, p: u.pd})})`);
    chk(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: Prepartido sin desborde`);
    await p.goto('http://localhost:8777/#envivo'); await p.waitForTimeout(7000);
    const s = await p.$eval('.mo-salud', (e) => e.textContent).catch(() => '');
    chk(/Estado de los datos/.test(s), `${w}: resumen de estado de los datos: ${s.replace(/\s+/g, ' ').slice(0, 120)}`);
    chk(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: En vivo sin desborde`);
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    if (w === 390) await p.screenshot({path: '/tmp/salud390.png'});
    await ctx.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
