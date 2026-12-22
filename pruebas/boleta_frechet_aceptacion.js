/* Boleta de Mi análisis: rango de Fréchet entre partidos (semana 6 del plan de 90 días, 22-dic-2026).
   Uso: servir la raíz en 8765 y correr node pruebas/boleta_frechet_aceptacion.js
   Con dos partidos próximos con modelo y el resultado 1 en cada uno, la boleta muestra el total (independencia)
   y el rango con cualquier dependencia; el total queda dentro del rango; con un solo partido no aparece. */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1366, height: 900}});
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('dialog', (d) => d.accept());
  const base = process.env.BASE || 'http://localhost:8765';
  await p.goto(base + '/index.html#jugada'); await p.waitForFunction(() => window.ADX && window.ADX.S && (window.ADX.S.P || []).length > 1000, null, {timeout: 30000});
  await p.evaluate(() => localStorage.removeItem('ad_jugada')); await p.reload(); await p.waitForTimeout(2500);
  const ids = await p.evaluate(() => window.ADX.S.P.filter((q) => q.m && q.gl == null && Date.parse(q.f) > Date.now()).slice(0, 2).map((q) => q.id));
  chk(ids.length === 2, 'hay dos partidos próximos con modelo');
  const clic = async (sel) => { const l = p.locator(sel).first(); try { await l.scrollIntoViewIfNeeded({timeout: 3000}); await l.click({timeout: 3000}); } catch (e) { await l.evaluate((x) => x.click()); } await p.waitForTimeout(300); };
  for (let i = 0; i < 2; i++) {
    await clic('[data-bjadd="1"]'); await clic(`[data-bjnuevo="${ids[i]}"]`);
    await clic(`[data-bjtab="${ids[i]}|res"]`).catch(() => {}); await clic(`[data-bjc="${i}|k|0"]`);
    if (i === 0) {
      await p.waitForTimeout(400);
      chk(!(await p.$('.bj-rf')), 'con un solo partido no se muestra el rango');
    }
  }
  await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const t = [...document.querySelectorAll('.bj-rf')].map((x) => x.textContent);
    const L = JSON.parse(localStorage.getItem('ad_jugada') || '[]');
    return {t, ps: L.map((x) => x.p)};
  });
  chk(r.t.length >= 1 && /cualquier relación/.test(r.t[0]), 'aparece el rango con cualquier relación entre partidos');
  const num = (r.t[0] || '').match(/(\d+(?:,\d+)?)\s*%/g) || [];
  const [lo, hi] = num.slice(0, 2).map((x) => parseFloat(x.replace(',', '.')) / 100);
  const P = r.ps.filter((x) => x != null), T = P.reduce((a, x) => a * x, 1);
  chk(P.length === 2 && lo <= T + 0.01 && T <= hi + 0.01, `el total ${(100 * T).toFixed(1)} % cae dentro del rango [${num.join(', ')}]`);
  chk(Math.abs(hi - Math.min(...P)) < 0.01 && Math.abs(lo - Math.max(0, P[0] + P[1] - 1)) < 0.01, 'el rango es el de Fréchet');
  for (const w of [320, 390, 768, 2560]) { await p.setViewportSize({width: w, height: 900}); await p.waitForTimeout(200); chk(await p.evaluate(() => [...document.querySelectorAll('.bj-rf')].every((x) => x.getBoundingClientRect().right <= document.documentElement.clientWidth + 1 && x.scrollWidth <= x.clientWidth + 1)), `${w}px: el rango entra sin cortarse`); }
  chk(errs.length === 0, 'sin errores de página ' + errs.join(' | ').slice(0, 200));
  await b.close(); console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
