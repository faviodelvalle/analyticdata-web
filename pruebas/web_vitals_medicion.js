/* Medición de velocidad de carga (auditoría comparativa, metas: LCP ≤ 2,5 s, CLS ≤ 0,1, INP ≤ 200 ms).
   Celular simulado: 390 x 844, CPU 4 veces más lenta y red "4G rápida" (CDP). Servidor local: la red real de GitHub Pages
   agrega latencia, así que esto mide el costo propio de la página (JS, CSS, render), no el de internet.
   INP no se puede medir sin una persona; se usa como aproximación el tiempo de respuesta a un toque (de click a pintado).
   Uso: servir la raíz en 8766 y correr node pruebas/web_vitals_medicion.js [salida.json] */
const {chromium} = require('playwright');
const fs = require('fs');
const RUTAS = [['Inicio', ''], ['Partidos', '#partidos'], ['En vivo', '#envivo'], ['Prepartido', '#prepartido'], ['Así nos fue', '#prueba']];
(async () => {
  const b = await chromium.launch();
  const res = [];
  for (const [nom, h] of RUTAS) {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 3, isMobile: true, hasTouch: true});
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 40, downloadThroughput: 9 * 1024 * 1024 / 8, uploadThroughput: 1.5 * 1024 * 1024 / 8});
    await p.addInitScript(() => {
      window.__v = {lcp: 0, cls: 0};
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__v.lcp = e.startTime; }).observe({type: 'largest-contentful-paint', buffered: true});
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({type: 'layout-shift', buffered: true});
    });
    await p.goto('http://localhost:8766/' + h, {waitUntil: 'load'});
    await p.waitForTimeout(6000);
    const v = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const r = performance.getEntriesByType('resource');
      return {lcp: Math.round(window.__v.lcp), cls: +window.__v.cls.toFixed(3), dcl: Math.round(n.domContentLoadedEventEnd), kb: Math.round(r.reduce((s, x) => s + (x.transferSize || 0), 0) / 1024), recursos: r.length}; });
    /* respuesta a un toque: primer botón visible de la página */
    const t = await p.evaluate(() => new Promise((ok) => { const el = [...document.querySelectorAll('#app button')].find((x) => x.getBoundingClientRect().height > 0 && x.getBoundingClientRect().top < innerHeight);
      if (!el) return ok(null); const t0 = performance.now(); el.click(); requestAnimationFrame(() => requestAnimationFrame(() => ok(Math.round(performance.now() - t0)))); }));
    res.push(Object.assign({pantalla: nom}, v, {toque_ms: t}));
    console.log(nom.padEnd(12), JSON.stringify(res[res.length - 1]));
    await ctx.close();
  }
  await b.close();
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(res, null, 1));
})();
