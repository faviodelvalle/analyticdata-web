/* Aceptación de la orden Research & Historical Compliance V1.0 (8-dic-2026): punto 23 en pantalla, cumplimiento histórico,
   impacto marginal y cuatro indicadores. Uso: BASE=http://localhost:8765/index.html node pruebas/cumplimiento_aceptacion.js */
const {chromium} = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/index.html';
(async () => {
  const b = await chromium.launch(); let ok = 0, mal = 0; const t = (n, c, d = '') => { c ? ok++ : mal++; console.log(c ? 'OK' : 'FALLA', n, d); };
  for (const [w, lang] of [[320, 'es'], [375, 'es'], [390, 'es'], [430, 'es'], [768, 'en'], [1024, 'es'], [1440, 'es'], [1920, 'es']]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}), p = await ctx.newPage(), errs = [];
    await p.route(/supabase\.co/, (r) => r.abort()); p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
    await p.goto(BASE + (lang === 'en' ? '?idiomas=prueba' : '') + '#jugada'); await p.waitForTimeout(2500);
    await p.evaluate((lang) => { localStorage.clear(); if (lang === 'en') ADX.idiomas.cambiar('en'); ADX.S.cfg.sesion = {fan: 'X', demo: true}; ADX.S.ui.bjVista = 'cump'; ADX.rerender(); }, lang);
    await p.waitForTimeout(1200);
    const c = await p.evaluate(() => ({k: [...document.querySelectorAll('.cum-k.v b')].map((x) => x.innerText), filas: document.querySelectorAll('.cum-t tbody tr').length, sw: document.documentElement.scrollWidth, vw: innerWidth}));
    if (w === 390) {
      t('cumplimiento: 4 indicadores con datos reales', c.k.length === 4 && !c.k.some((x) => /NaN|undefined/.test(x)), c.k.join(' | '));
      t('cumplimiento: tabla de tramos', c.filas >= 6, String(c.filas));
      await p.selectOption('[data-cumde]', '90'); await p.waitForTimeout(300);
      t('rango sin casos: no inventa número', await p.evaluate(() => /No hay casos|No cases/.test(document.querySelector('.cum').innerText)));
      const r = await p.evaluate(() => { const C = ADX.cumplimiento, P = 575420, pr = ADX.S.byId.get(P), J = ADX.jugada;
        const reg = C.unir('reg', 0, 100), val = C.unir('val', 0, 100);
        return {red: [J.pElec(pr, -1, 'T:o:2.5&T:o:0.5'), J.pElec(pr, -1, 'T:o:2.5')], inc: J.pElec(pr, -1, 'T:o:2.5&T:u:1.5'),
          regN: reg && reg.n, partidos: (ADX.cumplimiento && reg) ? null : null, valOk: val && val.real >= 0 && val.real <= 1, conj: [J.pElec(pr, -1, 'T:o:1.5&btts'), J.pElec(pr, -1, 'T:o:1.5'), J.pElec(pr, -1, 'btts')]}; });
      t('redundante no baja la conjunta', Math.abs(r.red[0] - r.red[1]) < 1e-9, r.red.map((x) => x.toFixed(4)).join(' = '));
      t('incompatibles = 0', r.inc === 0, String(r.inc));
      t('conjunta ≤ menor individual', r.conj[0] <= Math.min(r.conj[1], r.conj[2]) + 1e-12, r.conj.map((x) => x.toFixed(4)).join(' / '));
      const pend = await p.evaluate(async () => { const R = await (await fetch('data/registro_modelo.json')).json(), ids = new Set(R.predicciones.map((q) => q.i)); const n = R.evaluacion.calibracion.reduce((a, x) => a + x.n, 0); return {casos: n, evaluados: R.evaluacion.n, partidos: ids.size}; });
      t('pendientes no cuentan como fallos', pend.casos === 3 * pend.evaluados && pend.partidos > pend.evaluados, JSON.stringify(pend));
      // cuatro indicadores y caída relativa
      await p.evaluate(() => { ADX.S.ui.bjVista = 'merc'; ADX.rerender(); }); await p.waitForTimeout(300);
      await p.locator('[data-mkej]').first().evaluate((x) => x.click()); await p.waitForTimeout(500);
      await p.evaluate(() => { const k = document.querySelector('[data-mko="575420|k|0"]'); if (k) k.click(); }); await p.waitForTimeout(400);
      const q = await p.evaluate(() => ({c: [...document.querySelectorAll('.cv-4 b')].map((x) => x.innerText), bq: document.querySelectorAll('.cv-bqf').length}));
      t('De dónde sale: 4 indicadores separados', q.c.length === 4, q.c.join(' | '));
      t('De dónde sale: intervalos por tamaño de muestra', q.bq >= 3, String(q.bq));
      const pct = await p.evaluate(() => [...document.querySelectorAll('.cv-ad, .ma-pc, .cum-k b')].map((x) => x.innerText.match(/(-?\d+(?:,\d+)?)\s?%/)).filter(Boolean).map((m) => Number(m[1].replace(',', '.'))));
      t('porcentajes entre 0 y 100', pct.every((v) => v >= 0 && v <= 100), `${pct.length} valores`);
      await p.evaluate(() => { ADX.S.ui.bjVista = 'evol'; ADX.rerender(); }); await p.waitForTimeout(300);
      const s = await p.evaluate(() => [...document.querySelectorAll('.cv-var')].map((x) => x.innerText)[1] || '');
      t('simulador: variación en pp y relativa', /pp/.test(s) && /relativ/.test(s), s);
      await p.evaluate(() => { ADX.S.ui.bjVista = 'cump'; ADX.rerender(); }); await p.waitForTimeout(300);
      await p.evaluate(() => document.querySelectorAll('.cum details').forEach((d) => { d.open = true; }));
      await p.screenshot({path: 'cumplimiento_390.png', fullPage: true});
    }
    t(`${w}px ${lang}: sin desborde horizontal`, c.sw <= c.vw, `${c.sw}/${c.vw}`);
    t(`${w}px ${lang}: sin errores`, !errs.length, errs.join(' | '));
    await ctx.close();
  }
  console.log(`${ok}/${ok + mal}`); await b.close(); process.exit(mal ? 1 : 0);
})();
