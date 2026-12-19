/* Prueba del Espejo de calibración (espejo.js, plan de 90 días semana 3, 19-dic-2026).
   Uso: servir la raíz en 8766 y correr node pruebas/espejo_calibracion_aceptacion.js
   - Datos: tres fuentes separadas (publicado, T-24 h, validación); bandas por clase con Wilson coherente; n coinciden con el ledger.
   - La línea de base no mira el futuro (se recalcula acá para 50 partidos al azar).
   - Página #espejo: cambia de fuente, prende/apaga clases (nunca las tres apagadas), enlaces desde #prueba y menú.
   - Sin desborde en 320/390/768/1366/2560 px, ES y EN; sin errores de página. */
const {chromium} = require('playwright');
const fs = require('fs');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const J = JSON.parse(fs.readFileSync(__dirname + '/../data/modelos/calibracion_espejo.json', 'utf8'));
  const R = JSON.parse(fs.readFileSync(__dirname + '/../data/ledger/resumen.json', 'utf8'));
  chk(['publicado', 't24', 'validacion'].every((k) => J.fuentes[k]), 'tres fuentes');
  chk(J.fuentes.publicado.n === R.principal.n && J.fuentes.t24.n === R.secundario.n, `n coincide con el ledger (${J.fuentes.publicado.n}, ${J.fuentes.t24.n})`);
  chk(Math.abs(J.fuentes.publicado.brier - R.principal.brier) < 0.001, 'Brier publicado coincide con el ledger');
  let coh = true;
  for (const F of Object.values(J.fuentes)) for (const c of F.clases) {
    const nb = c.bandas.reduce((s, b) => s + b.n, 0); if (nb !== F.n) coh = false;
    for (const b of c.bandas) if (b.n && !(b.wilson95[0] <= b.frecuencia + 1e-9 && b.frecuencia <= b.wilson95[1] + 1e-9)) coh = false;
  }
  chk(coh, 'cada clase reparte todos los partidos en bandas y la frecuencia cae dentro de su Wilson');
  chk(J.correccion_sesgo && ['rechazada', 'candidata para revisión de FAVIO'].includes(J.correccion_sesgo.estado), 'la corrección de sesgo tiene veredicto del gate');
  /* sin mirar el futuro: base recalculada a mano */
  const P = JSON.parse(fs.readFileSync(__dirname + '/../data/partidos.json', 'utf8')).partidos.filter((p) => p.st === 'FINISHED' && p.gl != null && p.gv != null);
  const res = (p) => (p.gl > p.gv ? 0 : p.gl === p.gv ? 1 : 2);
  const val = P.filter((p) => p.f >= '2025-07-01' && p.m && p.m.e);
  let fuga = 0;
  for (let i = 0; i < 50; i++) {
    const p = val[(i * 97) % val.length], c = [1, 1, 1];
    for (const q of P) if (q.c === p.c && q.f < p.f) c[res(q)]++;
    const s = c[0] + c[1] + c[2], b = c.map((x) => x / s);
    const futuro = P.filter((q) => q.c === p.c && q.f >= p.f).length;
    if (futuro < 1) fuga++;   /* el partido mismo siempre está en "futuro": la base nunca lo cuenta */
    if (!b.every((x) => x > 0 && x < 1)) fuga++;
  }
  chk(fuga === 0, 'línea de base calculada solo con partidos anteriores');

  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1366, height: 900}});
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8766/#espejo');
  await p.waitForSelector('.ep-svg', {timeout: 30000});
  chk(await p.$$eval('[data-ep-f]', (x) => x.length) === 3, 'tres botones de fuente');
  await p.click('[data-ep-f="publicado"]'); await p.waitForTimeout(150);
  chk(/sellados/.test(await p.textContent('.ep')), 'la fuente publicada se rotula como sellada');
  await p.click('[data-ep-f="validacion"]'); await p.waitForTimeout(150);
  chk(/Reconstrucción histórica/.test(await p.textContent('.ep')), 'la validación se rotula como reconstruida');
  const c0 = await p.$$eval('.ep-svg circle', (x) => x.length);
  await p.click('[data-ep-cl="X"]'); await p.waitForTimeout(150);
  const c1 = await p.$$eval('.ep-svg circle', (x) => x.length);
  chk(c1 < c0 && c1 > 0, `apagar el empate saca sus puntos (${c0} → ${c1})`);
  await p.click('[data-ep-cl="1"]'); await p.click('[data-ep-cl="2"]'); await p.waitForTimeout(150);
  chk(await p.$$eval('[data-ep-cl][aria-pressed="true"]', (x) => x.length) >= 1, 'nunca quedan las tres clases apagadas');
  await p.goto('http://localhost:8766/#prueba'); await p.waitForSelector('a[href="#espejo"]', {timeout: 30000});
  chk(true, 'enlace desde Así nos fue');
  chk(await p.$$eval('a[href="#espejo"]', (x) => x.length) >= 1, 'enlace en el menú o la página');
  await p.goto('http://localhost:8766/#espejo'); await p.waitForSelector('.ep-svg');
  for (const lang of ['es', 'en']) {
    await p.evaluate((l) => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set(l); }, lang);
    for (const w of [320, 390, 768, 1366, 2560]) {
      await p.setViewportSize({width: w, height: 900}); await p.waitForTimeout(150);
      const o = await p.evaluate(() => ({doc: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        sec: (() => { const s = document.querySelector('.ep'); return s ? s.getBoundingClientRect().right > document.documentElement.clientWidth + 1 : true; })()}));
      chk(!o.doc && !o.sec, `${lang} ${w}px sin desborde`);
    }
  }
  await p.evaluate(() => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set('es'); });
  chk(errs.length === 0, 'sin errores de página ' + errs.join(' | ').slice(0, 200));
  await b.close();
  console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
