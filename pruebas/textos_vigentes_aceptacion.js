/* Textos que tienen que decir lo que hoy es cierto (auditoría 30-dic-2026).
   BASE=http://localhost:8765 node pruebas/textos_vigentes_aceptacion.js */
const {chromium} = require('playwright');
(async () => {
  const BASE = process.env.BASE || 'http://localhost:8765'; let mal = 0, n = 0;
  const chk = (t, ok, x = '') => { n++; if (!ok) mal++; console.log(`${ok ? 'PASS' : 'FAIL'} ${t}${x ? ' · ' + x : ''}`); };
  const b = await chromium.launch();
  await Promise.all([390, 1440].map(async (w) => {
    const c = await b.newContext({viewport: {width: w, height: 900}, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires'}), p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); await p.route('https://media.api-sports.io/**', (r) => r.abort());
    await p.goto(BASE + '/index.html'); await p.waitForTimeout(3500);
    const ir = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(1500); return p.evaluate(() => document.querySelector('#app').innerText); };
    for (const h of ['perfil', 'ayuda', 'competiciones', 'calendario', 'envivo-clasica', 'destacados', 'hoy', 'avance', 'portada', 'empresa']) {
      const t = await ir(h);
      chk(`${w} #${h} sin textos viejos`, !/Todavía no hay cuentas|cuotas: sin fuente|sus copas, Argentina|competiciones de la base/.test(t));
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth); chk(`${w} #${h} sin desborde`, ancho <= w, String(ancho));
    }
    await ir('destacados'); await p.locator('#app [data-bkc18]').click(); await p.waitForTimeout(800);
    chk(`${w} Destacados: se confirma la edad ahí mismo y abre la sección`, /prueba cerrada/i.test(await p.evaluate(() => document.querySelector('#app').innerText)));
    const av = await ir('avance'); chk(`${w} Avance: listo, en curso y pendiente, sin porcentaje`, /Listo/.test(av) && /En curso/.test(av) && /Pendiente/.test(av) && !/\d\s?%/.test(av));
    await ir('portada'); const fr = await p.evaluate(() => { const e = document.querySelector('#app .av-strip'); return e ? e.innerText : null; }); chk(`${w} portada: franja de avance sin porcentaje`, fr == null || !/%/.test(fr), fr == null ? 'sin franja' : fr.replace(/\s+/g, ' '));
    await p.evaluate(() => { location.hash = 'avance'; }); await p.waitForTimeout(900); if (process.env.CAPT) await p.screenshot({path: `${process.env.CAPT}/avance_${w}.png`, fullPage: true});
    chk(`${w} sin errores`, !errs.length, errs.join(' | ')); await c.close();
  }));
  await b.close(); console.log(`\n${n - mal} PASS · ${mal} FAIL`); process.exit(mal ? 1 : 0);
})();
