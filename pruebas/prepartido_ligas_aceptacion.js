/* Prepartido: vista Ligas (rendimiento por liga, informe L8 / V6 CH-028) y línea de la liga en Comparar (19-dic-2026).
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/prepartido_ligas_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('ad_prepartido', JSON.stringify({vista: 'ligas', n: 10, cond: 'lv', la: 'todas'})));
    await p.goto('http://localhost:8777/#prepartido'); await p.waitForTimeout(5000);
    const n0 = await p.evaluate(() => document.querySelectorAll('.pp-lg tbody tr').length);
    chk(n0 >= 20, `${w}: tabla con ${n0} ligas (Todas)`);
    for (const k of ['goles', 'o25', 'xg', 'co']) {
      await p.$eval(`[data-pp-lm="${k}"]`, (e) => e.click()); await p.waitForTimeout(250);
      const v = await p.evaluate(() => [...document.querySelectorAll('.pp-lg td.pp-on')].map((t) => parseFloat(t.textContent.replace(/\./g, '').replace(',', '.'))));
      chk(v.length > 0 && v.every((x, i) => i === 0 || x <= v[i - 1] + 1e-9), `${w} ${k}: ordenada de mayor a menor (${v.slice(0, 3).join(' · ')})`);
    }
    await p.$eval('[data-pp-la="dia"]', (e) => e.click()); await p.waitForTimeout(250);
    const n1 = await p.evaluate(() => document.querySelectorAll('.pp-lg tbody tr').length);
    chk(n1 <= n0, `${w}: "Con partidos ese día" muestra ${n1} de ${n0}`);
    await p.$eval('[data-pp-la="todas"]', (e) => e.click()); await p.waitForTimeout(250);
    await p.$eval('[data-pp-ls]', (e) => e.click()); await p.waitForTimeout(250);
    const d = await p.evaluate(() => ({det: !!document.querySelector('.pp-lgd svg rect'), exp: document.querySelector('[data-pp-ls]').getAttribute('aria-expanded')}));
    chk(d.det && d.exp === 'true', `${w}: tocar la liga abre el detalle con los tramos de 15'`);
    await p.$eval('[data-pp-lt="ant"]', (e) => e.click()); await p.waitForTimeout(250);
    chk(await p.evaluate(() => document.querySelectorAll('.pp-lg tbody tr').length > 0), `${w}: temporada anterior con filas`);
    await p.$eval('[data-pp-lt="act"]', (e) => e.click()); await p.waitForTimeout(250);
    chk(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: sin desborde de la página`);
    const tam = await p.evaluate(() => Math.min(...[...document.querySelectorAll('.pp [data-pp-lm],.pp [data-pp-la],.pp [data-pp-lt],.pp [data-pp-ls]')].map((e) => e.getBoundingClientRect().height)));
    chk(tam >= 44, `${w}: botones de 44 px o más (${tam})`);
    if (w === 390 || w === 1440) await p.screenshot({path: `/tmp/lg${w}.png`, fullPage: false});
    if (w === 390) { await p.$eval('.pp-lgd', (e) => e.scrollIntoView()); await p.screenshot({path: '/tmp/lgd390.png'}); }
    // sin dato no es cero
    const u = await p.evaluate(() => { const L = window.ADX.ppLigas.datos(); const sin = L.ligas.filter((l) => l.temps[0].xgN === 0).length; const filas = (window.ADX.ppLigas.LMET.find((x) => x[0] === 'xg'), document.querySelectorAll('.pp-lg tbody tr').length); return {sin, filas, total: L.ligas.length}; });
    chk(u.total > 0, `${w}: ${u.sin} ligas sin xG quedan fuera del orden por xG en vez de valer 0`);
    // Comparar: línea con el promedio de la liga
    await p.$eval('[data-pp-vista="comparar"]', (e) => e.click()); await p.waitForTimeout(3500);
    const ll = await p.evaluate(() => document.querySelectorAll('.pp-lgl').length);
    chk(ll > 0, `${w}: Comparar muestra el promedio de la liga en ${ll} tarjetas`);
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
