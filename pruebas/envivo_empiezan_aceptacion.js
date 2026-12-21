/* En vivo › "Empiezan pronto" (iPhone de FAVIO, 21-dic-2026, 11:39 ART: el bloque decía "(3)" y no mostraba partidos).
   Causa: era un desplegable cerrado sin flecha visible y el refresco de cada minuto lo volvía a cerrar.
   Ahora: flecha visible; sin partidos en juego viene abierto; lo que se abre o cierra se mantiene al refrescar.
   Datos SINTÉTICOS. Uso: servir la raíz en 8777 y correr node pruebas/envivo_empiezan_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const iso = (ms) => new Date(ms).toISOString();
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const now = Date.now();
    const ns = (id, min, l, v) => ({id, liga: 307, estado: 'NS', minuto: null, inicio: iso(now + min * 60e3), l, v, gl: null, gv: null, ev: [], stats: null, stats_hora: null, actualizado: iso(now - 60e3)});
    const filas = [ns(9501, 6, 'Local Uno', 'Visita Uno'), ns(9502, 40, 'Local Dos', 'Visita Dos'), ns(9503, 90, 'Local Tres', 'Visita Tres')];
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.route(/\/rest\/v1\/vivo_af\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(filas)}));
    await p.route(/\/rest\/v1\/vivo_af_hist\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: '[]'}));
    await p.goto('http://localhost:8777/#envivo'); await p.waitForTimeout(5000);
    const est = () => p.evaluate(() => { const d = document.querySelector('details[data-mo-mas="prox"]'); if (!d) return null; const s = d.querySelector('summary'), a = getComputedStyle(s, '::after');
      return {open: d.open, filas: [...d.querySelectorAll('.mo-lista > *')].filter((x) => x.getBoundingClientRect().height > 0).length, flecha: a.content !== 'none' && parseFloat(a.width) > 0, alto: s.getBoundingClientRect().height, txt: s.textContent}; });
    const e0 = await est();
    chk(e0 && /Empiezan pronto \(3\)/.test(e0.txt), `${w}: aparece "Empiezan pronto (3)"`);
    chk(e0 && e0.open && e0.filas === 3, `${w}: sin partidos en juego viene abierto y se ven los 3 partidos (${e0 && e0.filas})`);
    chk(e0 && e0.flecha && e0.alto >= 44, `${w}: flecha visible y toque de 44 px`);
    await p.evaluate(() => window.ADX.rerender()); await p.waitForTimeout(300);
    chk((await est()).open, `${w}: sigue abierto después del refresco`);
    await p.click('details[data-mo-mas="prox"] > summary'); await p.waitForTimeout(300);
    await p.evaluate(() => window.ADX.rerender()); await p.waitForTimeout(300);
    chk((await est()).open === false, `${w}: si lo cerrás, el refresco no lo vuelve a abrir`);
    await p.click('details[data-mo-mas="prox"] > summary'); await p.waitForTimeout(300);
    await p.evaluate(() => window.ADX.rerender()); await p.waitForTimeout(300);
    chk((await est()).open === true, `${w}: si lo abrís, el refresco no lo cierra`);
    if (w === 390) await p.screenshot({path: '/tmp/empiezan_390.png'});
    chk(!errs.length, `${w}: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
