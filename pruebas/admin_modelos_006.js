/* Pantallas del panel admin de la orden 006 (#admin-modelos): contenido real, deslizador, selector, sin desborde, consola limpia, ES y EN.
   Uso: python3 -m http.server 8766 en la raíz y node pruebas/admin_modelos_006.js (WS=390,1366 para menos anchos). */
const {chromium} = require('playwright');
const SP = require('os').tmpdir() + '/'; // capturas de control (no se suben)
const SEC = ['validacion', 'registro', 'consenso', 'matriz', 'estres', 'deriva'];
const ESP = {validacion: /617/, registro: /ERR-0001/, consenso: /4[.,]317/, matriz: /(ablación|ablation)/, estres: /%/, deriva: /Kolmogorov/};
const WS = (process.env.WS || '320,390,768,1366,2560').split(',').map(Number);
(async () => {
  const b = await chromium.launch(); let ok = 0, n = 0; const chk = (c, m) => { n++; if (c) ok++; if (!c || process.env.V) console.log(c ? 'OK ' : 'FAIL', m); };
  for (const lang of ['es', 'en']) for (const W of WS) {
    const ctx = await b.newContext({viewport: {width: W, height: 1000}}); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/supabase|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await pg.route(/supabase\.co|api-sports/, (r) => r.abort());
    await pg.goto('http://localhost:8766/index.html' + (lang === 'en' ? '?idiomas=prueba' : '') + '#admin-modelos'); await pg.waitForTimeout(2500);
    if (lang === 'en') { await pg.evaluate(() => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set('en'); else { window.ADX.S.cfg.lang = 'en'; window.ADX.rerender(); } }); await pg.waitForTimeout(600); }
    for (const s of SEC) {
      await pg.evaluate((s) => { location.hash = 'admin-modelos-' + s; }, s); await pg.waitForTimeout(s === 'deriva' ? 2500 : 700);
      const t = await pg.evaluate(() => (document.querySelector('.amd') || {}).innerText || document.querySelector('#app').innerText.slice(0, 300));
      const tag = `${lang} ${W} ${s}`;
      chk(ESP[s].test(t) && !/No se pudo|Could not/.test(t), `${tag} contenido real ${ESP[s].test(t) ? '' : t.slice(0, 200).replace(/\s+/g, ' ')}`);
      if (lang === 'en') chk(!/ Partidos | Predicciones |Validación global/.test(t), `${tag} sin español a la vista`);
      if (s === 'estres') {
        const a = await pg.$eval('#amd-er', (e) => e.innerText);
        await pg.$eval('[data-amde="mu"]', (e) => { e.value = '1.2'; e.dispatchEvent(new Event('input', {bubbles: true})); });
        const b2 = await pg.$eval('#amd-er', (e) => e.innerText); chk(a !== b2, `${tag} el deslizador recalcula`);
      }
      if (s === 'deriva') {
        const a = await pg.$eval('.amd', (e) => e.innerText);
        await pg.$eval('[data-amdd="m"]', (e) => { e.value = 'co'; e.dispatchEvent(new Event('change', {bubbles: true})); }); await pg.waitForTimeout(400);
        const b2 = await pg.$eval('.amd', (e) => e.innerText); chk(a !== b2 && /(Córners|Corners)/.test(b2), `${tag} cambia el indicador`);
      }
      const ov = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (ov > 1) console.log(await pg.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 5).map((e) => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right)).join(' ; ')));
      chk(ov <= 1, `${tag} sin desborde (${ov})`);
      if (W === 390 || W === 1366) await pg.screenshot({path: SP + `amd_${lang}_${W}_${s}.png`, fullPage: true});
    }
    chk(!errs.length, `${lang} ${W} consola limpia ${errs.join(' | ').slice(0, 300)}`);
    await ctx.close();
  }
  console.log(`${ok}/${n}`); await b.close();
})();
