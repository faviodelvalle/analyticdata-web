/* Prueba del Prepartido con cobertura ampliada y xG frente a goles (19-dic-2026).
   Uso: servir la raíz en 8766 (python3 -m http.server 8766) y correr: node pruebas/prepartido_xg_aceptacion.js
   1) Cobertura: casi todos los partidos de hoy tienen historial de los dos equipos (antes 14 de 51).
   2) xG: tabla de últimos 5 y 10 con xG y goles, lectura con muestra, y nada de null tomado como 0.
   3) Sin desbordes ni errores en 320/390/768/1440 px. */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}});
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto('http://localhost:8766/#prepartido'); await p.waitForTimeout(6000);
    const r = await p.evaluate(() => {
      const cs = [...document.querySelectorAll('.pp-c')];
      const conHist = cs.filter((c) => c.querySelector('.pp-fo2')).length;
      const xg = cs.filter((c) => c.querySelector('.pp-xg table')).length;
      const sinXgMsg = cs.filter((c) => /no informó goles esperados/.test(c.textContent)).length;
      const anchoDoc = document.documentElement.scrollWidth, vw = window.innerWidth;
      const tablas = [...document.querySelectorAll('.pp-xg table')].filter((t) => t.getBoundingClientRect().right > t.closest('.pp-c').getBoundingClientRect().right + 1).length;
      const cel = document.querySelector('.pp-xg tbody td');
      const lec = document.querySelector('.pp-xg-lec li');
      return {n: cs.length, conHist, xg, sinXgMsg, desborde: anchoDoc > vw, tablas, cel: cel && cel.textContent, lec: lec && lec.textContent};
    });
    if (w === 390) {
      chk(r.n > 0 && r.conHist / r.n >= 0.9, `cobertura con historial de los dos: ${r.conHist}/${r.n}`);
      chk(r.xg > 0, `tarjetas con tabla de xG: ${r.xg} (sin xG del proveedor: ${r.sinXgMsg})`);
      chk(/xG · .*G/.test(r.cel || ''), 'celda con xG y goles: ' + r.cel);
      chk(/\(n \d+\)/.test(r.lec || ''), 'lectura con tamaño de muestra: ' + r.lec);
      chk(!/apuesta|seguro|garantiz/i.test(r.lec || ''), 'lectura sin palabras de apuesta ni de certeza');
    }
    chk(!r.desborde, `${w} px: la página no desborda`);
    chk(r.tablas === 0, `${w} px: la tabla de xG entra en la tarjeta`);
    chk(errs.length === 0, `${w} px: sin errores de página ${errs.join(' | ')}`);
    if (w === 390 || w === 1440) await p.screenshot({path: `/tmp/pp_xg_${w}.png`, fullPage: false, clip: undefined});
    await ctx.close();
  }
  /* unidad: null de xG no cuenta como 0 */
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto('http://localhost:8766/#prepartido'); await p.waitForTimeout(2500);
  const u = await p.evaluate(() => window.ADX.ppXG && window.ADX.ppXG({partidos: [
    {id: 1, f: '2026-12-10', st: 'FT', l: 7, v: 8, gl: 0, gv: 1, s: {l: {xg: 2.1}, v: {xg: 0.4}}},
    {id: 2, f: '2026-12-09', st: 'FT', l: 9, v: 7, gl: 1, gv: 1, s: {l: {xg: null}, v: {xg: 1.0}}},
    {id: 3, f: '2026-12-08', st: 'FT', l: 7, v: 9, gl: 2, gv: 0, s: {l: {sh: 5}, v: {sh: 2}}}]}, 7, 'l'));
  chk(u && u.total === 1 && u.c5.n === 1 && Math.abs(u.c5.xf - 2.1) < 1e-9 && u.c5.gf === 0, 'solo cuenta el partido con xG de los dos (null ≠ 0)');
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
