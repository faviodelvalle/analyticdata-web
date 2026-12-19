/* Prueba del estado de modelos en #modelos (laboratorio.js, punto 9 de la Directiva Global Intelligence, 19-dic-2026).
   Uso: servir la raíz en 8766 y correr node pruebas/laboratorio_modelos_aceptacion.js
   - El inventario existe, tiene exactamente un modelo en producción, el 40/60 preservado y el retador en sombra con su meta.
   - El v2 mejora al 40/60 en validación (lo que justifica que esté en producción) y los dos quedan debajo del azar.
   - La sección aparece en #modelos sin quitar las tablas que ya estaban (regresión).
   - Sin desborde horizontal en 320/390/768/1366/2560 px, ES y EN; sin errores de página. */
const {chromium} = require('playwright');
const fs = require('fs');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const I = JSON.parse(fs.readFileSync(__dirname + '/../data/modelos/inventario.json', 'utf8'));
  const rol = (r) => I.modelos.filter((m) => m.rol === r);
  chk(rol('produccion').length === 1 && rol('produccion')[0].id === 'v2', 'un solo modelo en producción: v2');
  const p40 = I.modelos.find((m) => m.id === '40-60'), v2 = I.modelos.find((m) => m.id === 'v2'), az = I.modelos.find((m) => m.id === 'azar');
  chk(p40 && p40.rol === 'preservado' && p40.validacion, 'el 40/60 está preservado y medido');
  chk(v2.validacion.brier < p40.validacion.brier, `v2 mejora al 40/60 en validación (${v2.validacion.brier} contra ${p40.validacion.brier})`);
  chk(v2.validacion.brier < az.validacion.brier && p40.validacion.brier < az.validacion.brier, 'los dos quedan debajo del azar');
  const som = rol('sombra')[0];
  chk(som && som.n_meta === 385 && !som.validacion, 'retador en sombra con meta 385 y sin métricas de mercado publicadas');
  chk(!JSON.stringify(I).match(/"mercado":\s*\[|cuota_/), 'el inventario no trae cuotas');
  chk(I.rechazadas.length >= 5, `variables rechazadas listadas (${I.rechazadas.length})`);
  chk(I.registro_temporal && I.registro_temporal.campos.includes('forecast_at'), 'registro temporal documentado');

  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1366, height: 900}});
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8766/#modelos');
  await p.waitForSelector('.lb-m', {timeout: 30000});
  const d = await p.evaluate(() => ({filas: document.querySelectorAll('.lb-m').length, tablas: document.querySelectorAll('table.t').length,
    h1: document.querySelector('h1')?.textContent, pro: !!document.querySelector('.lb-rol.lb-pro'), prev: /Resultado global/.test(document.body.textContent) && /Cómo se calcula el Elo/.test(document.body.textContent)}));
  chk(d.filas === I.modelos.length, `una fila por modelo (${d.filas})`);
  chk(d.pro, 'etiqueta de producción visible');
  chk(d.prev && d.tablas >= 4, 'las secciones anteriores del laboratorio siguen ahí');
  for (const lang of ['es', 'en']) {
    await p.evaluate((l) => { try { localStorage.setItem('ad_idioma', l); } catch (e) {} if (window.ADI18N && window.ADI18N.set) window.ADI18N.set(l); }, lang);
    for (const w of [320, 390, 768, 1366, 2560]) {
      await p.setViewportSize({width: w, height: 900}); await p.waitForTimeout(150);
      const o = await p.evaluate(() => { const s = document.querySelector('.lb'); if (!s) return {s: false};
        const r = s.getBoundingClientRect(); const cort = [...s.querySelectorAll('.lb-m, .lb-m *')].filter((e) => { const q = e.getBoundingClientRect(), c = e.closest('.lb-m').getBoundingClientRect(); return q.width && (q.right > c.right + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible'); }).length;
        return {s: true, fuera: r.right > document.documentElement.clientWidth + 1 || cort > 0, docx: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1}; });
      chk(o.s && !o.fuera && !o.docx, `${lang} ${w}px sin desborde`);
    }
  }
  await p.evaluate(() => { try { localStorage.setItem('ad_idioma', 'es'); } catch (e) {} if (window.ADI18N && window.ADI18N.set) window.ADI18N.set('es'); });
  chk(errs.length === 0, 'sin errores de página ' + errs.join(' | ').slice(0, 200));
  await b.close();
  console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
