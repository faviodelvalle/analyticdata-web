/* Prepartido: mapa de color (30-dic-2026, pedido de FAVIO; referencia L1 como piso, diseño propio).
   En Equipos y Partidos (frecuencias) el fondo de cada celda de % se enciende según el valor (0 a 100 %) y el número sigue escrito;
   en Promedios y en el ranking de promedios, respecto del más alto del día. Usa los datos del repo (data/).
   Uso: servir la raíz en 8777 y correr: node pruebas/prepartido_mapa_color_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900]]) {
    const p = await b.newPage({viewport: {width: w, height: h}}); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8777/#prepartido'); await p.waitForTimeout(6000);
    const ir = (v) => p.evaluate((v) => { const x = [...document.querySelectorAll('.pp .mo-seg button')].find((q) => q.dataset.ppVista === v); x && x.click(); }, v).then(() => p.waitForTimeout(700));
    await ir('equipos');
    const e = await p.evaluate(() => [...document.querySelectorAll('.pp-fr td.pp-h')].map((c) => ({h: Number(c.style.getPropertyValue('--h')), n: Number((c.querySelector('b') || c).textContent.match(/(\d+)\s*%/)[1]), a: parseFloat(getComputedStyle(c).backgroundColor.split(',')[3])})));
    chk(e.length > 0, `${w}: Equipos tiene celdas con mapa de color (${e.length})`);
    chk(e.every((x) => Math.abs(x.h * 100 - x.n) <= 1), `${w}: el color sigue al número escrito (0 a 100 %)`);
    const ord = [...e].sort((x, y) => y.h - x.h);
    chk(e.length > 1 && ord.every((x, i) => !i || ord[i - 1].a >= x.a - 1e-6) && ord[0].a > ord[ord.length - 1].a - 1e-6, `${w}: más % = más encendido (${ord[0] && ord[0].a} ≥ ${ord.length && ord[ord.length - 1].a})`);
    await ir('promedios');
    const pm = await p.evaluate(() => [...document.querySelectorAll('.pp-pm td.pp-h')].map((c) => Number(c.style.getPropertyValue('--h'))));
    chk(!pm.length || (Math.max(...pm) === 1 && pm.every((x) => x >= 0 && x <= 1)), `${w}: Promedios: el combinado más alto del día queda al máximo (${pm.length})`);
    await ir('ranking');
    const rk = await p.evaluate(() => [...document.querySelectorAll('.pp-rk-v.pp-h')].map((c) => Number(c.style.getPropertyValue('--h'))));
    chk(!rk.length || Math.max(...rk) === 1, `${w}: ranking de promedios con mapa de color (${rk.length})`);
    const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    chk(sobra <= 1, `${w}: sin desborde horizontal (${sobra})`);
    chk(!errs.length, `${w}: sin errores ${errs.join(' | ')}`);
    await p.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
