/* Pasaporte de evidencia en el Informe AD (pasaporte.js, plan de 90 días semana 7, 23-dic-2026).
   Uso: servir la raíz en 8766 y correr node pruebas/pasaporte_aceptacion.js
   - Un partido del ledger muestra primera versión, versiones y huella igual a la del archivo; uno fuera del ledger lo dice.
   - La calibración por banda coincide con calibracion_espejo.json (validación) y oculta el % con menos de 30 casos.
   - Los enlaces se alcanzan con el teclado; sin desborde en 320/390/768/1440/2560 px, ES y EN; sin errores de página. */
const {chromium} = require('playwright');
const fs = require('fs');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const led = new Map();
  for (const ln of fs.readFileSync(__dirname + '/../data/ledger/pronosticos.jsonl', 'utf8').split('\n').filter(Boolean)) { const o = JSON.parse(ln), c = JSON.parse(o.c); const a = led.get(c.fixture) || []; a.push({at: c.forecast_at, sha: o.sha256}); led.set(c.fixture, a); }
  const E = JSON.parse(fs.readFileSync(__dirname + '/../data/modelos/calibracion_espejo.json', 'utf8')).fuentes.validacion;
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1440, height: 900}});
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8766/#partidos');
  await p.waitForFunction(() => window.ADX && window.ADX.S && (window.ADX.S.P || []).length > 1000 && window.ADX.pasaporte, null, {timeout: 30000});
  const ids = await p.evaluate((keys) => { const S = window.ADX.S, K = new Set(keys);
    const enL = S.P.filter((q) => q.m && q.m.e && K.has('fd:' + q.id)).slice(-1)[0], fuera = S.P.filter((q) => q.m && q.m.e && q.gl == null && !K.has('fd:' + q.id)).slice(-1)[0];
    return {enL: enL && enL.id, fuera: fuera && fuera.id}; }, [...led.keys()]);
  chk(ids.enL && ids.fuera, `hay un partido en el registro (${ids.enL}) y otro fuera (${ids.fuera})`);
  await p.goto('http://localhost:8766/#informe-' + ids.enL); await p.waitForSelector('.psp dl', {timeout: 30000});
  const t1 = await p.textContent('.psp');
  const L = led.get('fd:' + ids.enL).sort((a, c) => (a.at < c.at ? -1 : 1));
  chk(t1.includes(L[L.length - 1].sha.slice(0, 12)), 'la huella mostrada es la de la última versión del archivo');
  chk(new RegExp(`Versiones\\s*${L.length}\\b`).test(t1), `cantidad de versiones = ${L.length}`);
  const pr = await p.evaluate((id) => window.ADX.S.byId.get(id).m.e, ids.enL);
  let cal = true;
  pr.forEach((q, i) => { const C = E.clases[i], bd = C.bandas.find((x) => q >= x.desde && (q < x.hasta || (x.hasta === 1 && q === 1)));
    const r = `${Math.round(bd.desde * 100)}–${Math.round(bd.hasta * 100)} %`;
    if (bd.n >= 30) { if (!t1.includes(r) || !t1.includes(`n ${bd.n.toLocaleString('es-AR')}`)) cal = false; } else if (!t1.includes(`solo ${bd.n} casos`)) cal = false; });
  chk(cal, 'la banda de cada resultado coincide con el espejo de calibración (y oculta el % con menos de 30)');
  chk(/no es una garantía/i.test(t1), 'aclara que no es una garantía');
  chk(await p.$$eval('.inf-h2', (x) => x.map((h) => h.textContent).join('|')).then((s) => /Pasaporte de evidencia\|Hechos usados/.test(s)), 'el pasaporte va antes de "Hechos usados" y el informe sigue entero');
  /* teclado: los enlaces del pasaporte reciben foco */
  const foco = await p.evaluate(() => { const a = [...document.querySelectorAll('.psp a')]; return a.length && a.every((x) => { x.focus(); return document.activeElement === x; }); });
  chk(foco, 'los enlaces del pasaporte se alcanzan con el teclado');
  await p.goto('http://localhost:8766/#informe-' + ids.fuera); await p.waitForSelector('.psp dl', {timeout: 30000});
  chk(/todavía no/.test(await p.textContent('.psp')), 'un partido fuera del registro lo dice');
  for (const lang of ['es', 'en']) {
    await p.evaluate((l) => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set(l); }, lang);
    for (const w of [320, 390, 768, 1440, 2560]) {
      await p.setViewportSize({width: w, height: 900}); await p.waitForTimeout(150);
      const o = await p.evaluate(() => { const s = document.querySelector('.psp'); if (!s) return false; return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 && [...s.querySelectorAll('*')].every((e) => e.getBoundingClientRect().right <= document.documentElement.clientWidth + 1); });
      chk(o, `${lang} ${w}px sin desborde`);
    }
  }
  await p.evaluate(() => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set('es'); });
  chk(errs.length === 0, 'sin errores de página ' + errs.join(' | ').slice(0, 200));
  await b.close(); console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
