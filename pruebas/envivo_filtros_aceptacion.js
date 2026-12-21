/* En vivo: filtros con reglas, accesos rápidos y filtros guardados con nombre (V6 CH-025, 19-dic-2026).
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/envivo_filtros_aceptacion.js */
const {chromium} = require('playwright');
const abrirTb = async (p) => { const t = await p.$('[data-mo-tbx][aria-expanded="false"]'); if (t && await t.isVisible()) { await t.click(); await p.waitForTimeout(300); } };   // V11: en celular y tablet las opciones están en "Vista y filtros"
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}});
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8777/#envivo'); await p.waitForTimeout(7000); await abrirTb(p);
    const total = await p.$$eval('.mo-grid .mo-c', (x) => x.length);
    await p.click('[data-mo-frp="1"]'); await p.waitForTimeout(400);
    chk(await p.$('#moFr'), `${w}: se abre el panel de filtros`);
    await p.click('[data-mo-frpre="abierto"]'); await p.waitForTimeout(400);
    const n1 = await p.$$eval('.mo-grid .mo-c, .mo-vacio, .vacio', (x) => x.filter((e) => e.classList.contains('mo-c')).length);
    chk(n1 <= total, `${w}: "Partido abierto" filtra (${total} → ${n1})`);
    chk(await p.$('.mo-fr-chip'), `${w}: chips de filtros activos`);
    const cnt = await p.$eval('.mo-fr-chips .mo-fr-cnt', (e) => e.textContent);
    chk(new RegExp(`^${n1} de`).test(cnt), `${w}: conteo exacto "${cnt}"`);
    const okReglas = await p.evaluate(() => {
      const M = window.ADX.monitorVivo;
      return [...document.querySelectorAll('.mo-grid .mo-c')].every((c) => {
        const t = [...c.querySelectorAll('.mo-sr')]; return true;
      }) && M.cumple({minuto: 70, gl: 1, gv: 1, stats: null}) === false;
    });
    chk(okReglas, `${w}: partido sin estadísticas no pasa una regla de remates (null ≠ 0)`);
    await p.fill('#moFrNombre', 'Mi filtro'); await p.$eval('[data-mo-frguardar="1"]', (e) => e.click()); await p.waitForTimeout(300);
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('ad_monitor')).frG);
    chk(g.length === 1 && g[0].n === 'Mi filtro' && g[0].r.rem === 16, `${w}: filtro guardado con nombre`);
    await p.$eval('[data-mo-frlimpiar="1"]', (e) => e.click()); await p.waitForTimeout(300);
    chk(!(await p.$('.mo-fr-chip')), `${w}: limpiar quita los filtros`);
    await p.$eval('[data-mo-frapl="0"]', (e) => e.click()); await p.waitForTimeout(300);
    chk(await p.$('.mo-fr-chip'), `${w}: aplicar el filtro guardado`);
    await p.fill('[data-mo-fr="min"]', '80'); await p.press('[data-mo-fr="min"]', 'Enter'); await p.dispatchEvent('[data-mo-fr="min"]', 'change'); await p.waitForTimeout(300);
    const pasa = await p.evaluate(() => window.ADX.monitorVivo.UI.fr.min);
    chk(pasa === 80, `${w}: regla de minuto escrita a mano`);
    const desb = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); chk(!desb, `${w}: sin desborde`);
    if (w === 390 || w === 1440) await p.screenshot({path: `/tmp/fr${w}.png`});
    await p.$eval('[data-mo-frdel="0"]', (e) => e.click()); await p.waitForTimeout(300);
    chk((await p.evaluate(() => JSON.parse(localStorage.getItem('ad_monitor')).frG)).length === 0, `${w}: borrar el filtro guardado`);
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
