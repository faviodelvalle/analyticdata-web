/* En vivo: panel de Ajustes (colores, estilo, eventos, carril, línea total, vista, restablecer) y alertas en la página (19-dic-2026).
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/envivo_ajustes_alertas_aceptacion.js */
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
    await p.click('[data-mo-ajp="1"]'); await p.waitForTimeout(400);
    chk(await p.$('#moAj'), `${w}: se abre el panel de Ajustes`);
    await p.click('[data-mo-col="ve-ro"]'); await p.waitForTimeout(300);
    chk(await p.$eval('section.mo', (s) => s.style.getPropertyValue('--mo-l').trim()) === '#2EE6A6', `${w}: cambia el color del local`);
    await p.click('[data-mo-estilo="linea"]'); await p.waitForTimeout(300);
    await p.click('[data-mo-aj="total"]'); await p.waitForTimeout(300);
    await p.click('[data-mo-ev="amarilla"]'); await p.waitForTimeout(300);
    const g = await p.evaluate(() => ({graf: document.querySelectorAll('.mo-g').length, ar: document.querySelectorAll('.mo-g path.ar').length, rect: document.querySelectorAll('.mo-g rect.l:not(.dom),.mo-g rect.v:not(.dom)').length, tot: document.querySelectorAll('.mo-g path.tot').length, am: document.querySelectorAll('.mo-g .ev.amarilla').length}));
    chk(g.graf === 0 || (g.ar > 0 && g.rect === 0), `${w}: estilo área sin barras (${JSON.stringify(g)})`);
    chk(g.graf === 0 || g.tot > 0, `${w}: línea del total visible`);
    await p.click('[data-mo-aj="carril"]'); await p.waitForTimeout(300);
    chk(!(await p.$('.mo-g .carril')), `${w}: carril de eventos apagado`);
    const pref = await p.evaluate(() => JSON.parse(localStorage.getItem('ad_monitor')));
    chk(pref.aj.col === 've-ro' && pref.aj.estilo === 'linea' && pref.aj.total && pref.aj.ev.amarilla && !pref.aj.carril, `${w}: ajustes guardados`);
    chk(await p.$eval('#moAj button[data-mo-ev="corner"]', (x) => /Córners \(vistos en las fotos\)/.test(x.textContent) && !x.disabled), `${w}: córners elegible, aclarando que salen de las fotos por minuto`);
    const desb = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); chk(!desb, `${w}: sin desborde con el panel abierto`);
    if (w === 390 || w === 1440) await p.screenshot({path: `/tmp/aj${w}.png`, fullPage: false});
    await p.click('[data-mo-al="on"]'); await p.waitForTimeout(300);
    await p.evaluate(() => { const M = window.ADX.monitorVivo; M.alertasDe({id: 1, estado: '2H', gl: 0, gv: 0, rojas_l: 0, rojas_v: 0, l: 'Local', v: 'Visita', liga: 1}, {id: 1, estado: '2H', minuto: 60, gl: 1, gv: 0, rojas_l: 0, rojas_v: 1, l: 'Local', v: 'Visita', liga: 1}); });
    const al = await p.$$eval('#moAlertas .mo-al-i', (x) => x.map((e) => e.className + ':' + e.textContent));
    chk(al.length === 2 && al.some((t) => /gol/.test(t) && /1-0/.test(t)) && al.some((t) => /roja/.test(t)), `${w}: alerta de gol y de roja (${al.join(' | ')})`);
    if (w === 390) await p.screenshot({path: '/tmp/al390.png'});
    await p.click('#moAlertas .mo-al-i button'); chk((await p.$$('#moAlertas .mo-al-i')).length === 1, `${w}: se cierra un aviso`);
    await p.click('[data-mo-reset="1"]'); await p.waitForTimeout(300);
    const r = await p.evaluate(() => JSON.parse(localStorage.getItem('ad_monitor')));
    chk(r.aj.col === 'az-na' && r.aj.estilo === 'curva' && r.al.on === false, `${w}: restablecer vuelve a lo de fábrica`);
    chk(errs.length === 0, `${w}: sin errores de página ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
