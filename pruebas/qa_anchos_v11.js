/* QA de anchos (V11 P0, auditoría comparativa): Inicio, En vivo, Prepartido, Partidos y Prueba
   en 320/390/480/768/1024/1280/1440/1920/2560 px, vertical y horizontal en celular y tablet.
   Uso: servir la raíz en 8766 y correr node pruebas/qa_anchos_v11.js [carpeta_capturas]
   Por pantalla comprueba:
   1) la página no se desborda a lo ancho;
   2) ningún elemento visible sale del borde derecho (salvo dentro de un contenedor con scroll propio);
   3) los botones visibles miden al menos 24 px (WCAG 2.2 AA, 2.5.8) y se cuentan los que bajan de 44 px;
   4) no hay errores de página.
   Además, en En vivo: el foco y el scroll se mantienen después de un refresco de datos (A.rerender). */
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = 'http://localhost:8766/';
const CAP = process.argv[2] || '';
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const RUTAS = [['inicio', ''], ['envivo', '#envivo'], ['prepartido', '#prepartido'], ['partidos', '#partidos'], ['prueba', '#prueba']];
const ANCHOS = [[320, 640], [390, 844], [480, 900], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [844, 390], [1024, 1366]];
const CAPTURAR = new Set(['390x844', '768x1024', '1440x900']);

async function medir(p) {
  return p.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const fuera = [], chicos = [];
    let bajo44 = 0, botones = 0;
    const conScroll = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (/(auto|scroll|hidden)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) return true; } return false; };
    const visible = (el) => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0; };
    for (const el of document.querySelectorAll('#app *, header *, nav *')) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1 && !conScroll(el) && getComputedStyle(el).position !== 'fixed') fuera.push((el.className && String(el.className).slice(0, 40)) || el.tagName);
    }
    for (const el of document.querySelectorAll('#app button, #app a[href], #app [role=button], #app summary, #app select, #app input')) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight * 3) continue;
      /* enlaces dentro de un texto corrido quedan exceptuados por 2.5.8 */
      if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') continue;
      botones++;
      const m = Math.min(r.width, r.height);
      if (m < 24) chicos.push(`${el.tagName}.${String(el.className || '').slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent || '').trim().slice(0, 20)}"`);
      if (m < 44) bajo44++;
    }
    return {sw: document.documentElement.scrollWidth, vw, fuera: [...new Set(fuera)].slice(0, 6), chicos: chicos.slice(0, 6), nChicos: chicos.length, bajo44, botones};
  });
}

(async () => {
  if (CAP) fs.mkdirSync(CAP, {recursive: true});
  const b = await chromium.launch();
  const resumen = [];
  for (const [w, h] of ANCHOS) {
    const ctx = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1});
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
    for (const [nom, hash] of RUTAS) {
      await p.goto(BASE + hash, {waitUntil: 'domcontentloaded'});
      await p.waitForTimeout(nom === 'inicio' ? 2500 : 3500);
      const r = await medir(p);
      const tag = `${nom} ${w}x${h}`;
      chk(r.sw <= r.vw + 1, `${tag}: sin desborde horizontal (${r.sw}/${r.vw})`);
      chk(!r.fuera.length, `${tag}: nada sale del borde ${r.fuera.join(', ')}`);
      chk(!r.nChicos, `${tag}: objetivos táctiles ≥ 24 px ${r.chicos.join(' | ')}`);
      resumen.push({pantalla: nom, ancho: w, alto: h, botones: r.botones, bajo44: r.bajo44, menores24: r.nChicos});
      if (CAP && CAPTURAR.has(`${w}x${h}`)) await p.screenshot({path: path.join(CAP, `${nom}_${w}.png`), fullPage: false});
    }
    chk(!errs.length, `${w}x${h}: sin errores de página ${errs.join(' | ')}`);
    await ctx.close();
  }
  /* foco y scroll después de un refresco de En vivo */
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await b.newContext({viewport: {width: w, height: h}});
    const p = await ctx.newPage();
    await p.goto(BASE + '#envivo'); await p.waitForTimeout(3500);
    const alto = await p.evaluate(() => document.documentElement.scrollHeight);
    if (alto > h + 300) {
      await p.evaluate(() => scrollTo(0, 300)); await p.waitForTimeout(200);
      await p.evaluate(() => window.ADX && window.ADX.rerender && window.ADX.rerender()); await p.waitForTimeout(400);
      const y = await p.evaluate(() => scrollY);
      chk(Math.abs(y - 300) <= 40, `En vivo ${w}px: el scroll se mantiene tras refrescar (${Math.round(y)})`);
    } else chk(true, `En vivo ${w}px: página corta, sin scroll que conservar`);
    const sel = await p.evaluate(() => { const el = document.querySelector('#app [data-mo-tbx], #app .mo input, #app .mo button'); if (!el) return ''; el.focus(); return el.getAttribute('data-mo-tbx') !== null ? '[data-mo-tbx]' : (el.id ? '#' + el.id : ''); });
    if (sel) {
      await p.evaluate(() => window.ADX.rerender()); await p.waitForTimeout(400);
      const sigue = await p.evaluate((s) => !!document.activeElement && document.activeElement.matches(s), sel);
      chk(sigue, `En vivo ${w}px: el foco vuelve a ${sel} tras refrescar`);
    }
    await ctx.close();
  }
  await b.close();
  if (CAP) fs.writeFileSync(path.join(CAP, 'resumen_tactil.json'), JSON.stringify(resumen, null, 1));
  console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
