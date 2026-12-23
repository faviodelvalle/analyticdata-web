/* Protección en Mi banca (proteccion.js, plan de 90 días semana 8, 23-dic-2026).
   Uso: servir la raíz en 8766 y correr node pruebas/proteccion_aceptacion.js
   - Una pausa activa no se acorta (campo, botones) y sobrevive a "Borrar todo"; alargarla sí se puede.
   - Subir un límite queda pendiente 24 h y rige pasado ese tiempo; bajarlo rige ya.
   - Un registro con fecha pasada se marca "cargado después"; uno de hoy no.
   - Línea de ayuda visible; historial visible durante la pausa; sin desborde 320–2560 px ES/EN; sin errores. */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const dia = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport: {width: 1440, height: 900}});
  await ctx.addInitScript(() => { localStorage.setItem('ad_cfg', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('ad_cfg') || '{}'), {mayor18: true}))); });
  await ctx.route('https://thgsxajlmpuppetlirfc.supabase.co/**', (r) => r.abort());   /* sin servidor: cuenta de demostración local */
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('dialog', (d) => d.accept());
  const ir = async (h) => { await p.goto('http://localhost:8766/' + h); await p.waitForFunction(() => window.ADX && window.ADX.proteccion && window.ADX.banca, null, {timeout: 30000}); await p.evaluate(() => { ADX.S.cfg.sesion = {alias: 'Prueba', t: Date.now()}; ADX.S.cfg.mayor18 = true; ADX.rerender(); }); await p.waitForTimeout(300); };
  const lee = () => p.evaluate(() => JSON.parse(localStorage.getItem('ad_banca') || '{}'));
  await ir('#banca');
  await p.evaluate(() => { localStorage.removeItem('ad_banca'); }); await ir('#banca');
  /* registros: uno de hoy y uno retrospectivo */
  const cargar = async (fecha, partido) => {
    await p.evaluate(([f, pa]) => { const F = document.querySelector('[data-bkform="reg"]'); F.fecha.value = f; F.partido.value = pa; F.acontecimiento.value = 'Gana local'; F.cuota.value = '2'; F.importe.value = '10'; F.requestSubmit(); }, [fecha, partido]);
    await p.waitForTimeout(250);
  };
  await cargar(dia(0), 'Hoy A-B'); await cargar(dia(-3), 'Antes C-D');
  let B = await lee();
  const rH = B.reg.find((r) => r.partido === 'Hoy A-B'), rA = B.reg.find((r) => r.partido === 'Antes C-D');
  chk(rH && rH.cargado && !rH.retro, 'el registro de hoy guarda cuándo se cargó y no es retrospectivo');
  chk(rA && rA.cargado && rA.retro === true, 'el registro con fecha pasada queda marcado retrospectivo');
  await ir('#banca-historial');
  const th = await p.textContent('main');
  chk((th.match(/cargado después/g) || []).length === 1, 'el historial marca "cargado después" solo en el retrospectivo');
  /* límites: bajar rige ya, subir queda pendiente */
  await ir('#banca-disciplina');
  const limForm = async (perd, imp, pausa) => { await p.evaluate(([a, c, z]) => { const F = document.querySelector('[data-bkform="lim"]'); F.perdidaMes.value = a; F.importeMes.value = c; if (z != null) F.pausaHasta.value = z; F.requestSubmit(); }, [perd, imp, pausa]); await p.waitForTimeout(300); };
  await limForm('1000', '5000', null);
  B = await lee(); chk(B.lim.perdidaMes === 1000 && B.lim.importeMes === 5000, 'poner límites por primera vez rige al instante');
  await limForm('500', '8000', null);
  B = await lee(); chk(B.lim.perdidaMes === 500, 'bajar la pérdida máxima rige al instante');
  chk(B.lim.importeMes === 5000 && B.prot.pend.importeMes && B.prot.pend.importeMes.v === 8000, 'subir el importe máximo queda pendiente');
  const hor = (B.prot.pend.importeMes.rige - Date.now()) / 36e5;
  chk(hor > 23.9 && hor <= 24, `el aumento rige en 24 h (${hor.toFixed(2)} h)`);
  chk(/pasa a/.test(await p.textContent('main')), 'la página avisa el aumento pendiente y cuándo rige');
  await limForm('0', '5000', null);
  B = await lee(); chk(B.lim.perdidaMes === 500 && B.prot.pend.perdidaMes && B.prot.pend.perdidaMes.v === 0, 'quitar un límite también espera 24 h');
  chk(!B.prot.pend.importeMes, 'volver a un valor menor cancela el aumento pendiente');
  await p.evaluate(() => { ADX.banca.leer().prot.pend.perdidaMes.rige = Date.now() - 1000; ADX.rerender(); }); await p.waitForTimeout(300); B = await lee();
  chk(B.lim.perdidaMes === 0 && !B.prot.pend.perdidaMes, 'pasado el enfriamiento, el cambio se aplica');
  /* pausa */
  await p.evaluate(() => document.querySelector('[data-bkcpausa="7"]').click()); await p.waitForTimeout(300);
  B = await lee(); chk(B.lim.pausaHasta === dia(7), 'pausa de 7 días activa');
  await p.evaluate(() => document.querySelector('[data-bkcpausa="1"]').click()); await p.waitForTimeout(300);
  B = await lee(); chk(B.lim.pausaHasta === dia(7), 'el botón de 24 h no acorta la pausa');
  chk(/Solo se puede alargar/.test(await p.textContent('main')), 'avisa que la pausa solo se alarga');
  await limForm('0', '5000', '');
  B = await lee(); chk(B.lim.pausaHasta === dia(7), 'vaciar el campo "Pausa hasta" no levanta la pausa');
  await limForm('0', '5000', dia(2));
  B = await lee(); chk(B.lim.pausaHasta === dia(7), 'una fecha anterior no acorta la pausa');
  await p.evaluate(() => document.querySelector('[data-bkcpausa="30"]').click()); await p.waitForTimeout(300);
  B = await lee(); chk(B.lim.pausaHasta === dia(30), 'alargar la pausa a 30 días sí se puede');
  chk(await p.$eval('[name="pausaHasta"]', (e) => e.min) === dia(30), 'el campo no ofrece fechas anteriores al fin de la pausa');
  await ir('#banca-historial');
  chk(/Antes C-D/.test(await p.textContent('main')), 'durante la pausa el historial se sigue viendo');
  chk(await p.$('.pt-ayuda a[href^="tel:"]') !== null, 'línea de ayuda visible durante la pausa');
  await ir('#banca');
  await p.evaluate(() => { const x = document.querySelector('[data-bkborrar]'); if (x) x.click(); }); await p.waitForTimeout(400);
  B = await lee(); chk(B.reg.length === 0 && B.lim.pausaHasta === dia(30), '"Borrar todo" borra los datos y conserva la pausa');
  /* sin pausa: la ayuda aparece en la sección de pausa */
  await p.evaluate(() => { const b = ADX.banca.leer(); b.lim.pausaHasta = ''; ADX.banca.guardar(); }); await ir('#banca-disciplina');
  chk(await p.$('.pt-ayuda') !== null, 'sin pausa, la ayuda está junto a la sección de pausa');
  /* portal (#portal-limites y #portal-privacidad): mismo enfriamiento y "borrar todo" conserva la pausa */
  await p.evaluate(() => { const b = ADX.banca.leer(); b.lim.importeMes = 1000; b.lim.pausaHasta = ''; delete b.prot; ADX.banca.guardar(); });
  await ir('#portal-limites');
  const hayPt = await p.$('[data-ptform="lim"]');
  chk(!!hayPt, 'el portal muestra su formulario de límites');
  if (hayPt) {
    await p.evaluate(() => { const F = document.querySelector('[data-ptform="lim"]'); F.importeMes.value = '3000'; F.requestSubmit(); }); await p.waitForTimeout(300);
    B = await lee(); chk(B.lim.importeMes === 1000 && B.prot && B.prot.pend.importeMes && B.prot.pend.importeMes.v === 3000, 'en el portal, subir el límite de gasto también espera 24 h');
    chk(await p.$('.pt-pend') !== null, 'el portal avisa el aumento pendiente');
  }
  await p.evaluate(() => { const b = ADX.banca.leer(); b.lim.pausaHasta = ''; ADX.banca.guardar(); const d = new Date(Date.now() + 7 * 864e5); b.lim.pausaHasta = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; ADX.banca.guardar(); });
  await ir('#portal-privacidad');
  const hayT = await p.evaluate(() => { const x = document.querySelector('[data-ptborrar="todo"]'); if (x) x.click(); return !!x; }); await p.waitForTimeout(400);
  B = await lee(); chk(hayT && B.lim.pausaHasta === dia(7) && B.reg.length === 0, 'en el portal, "Borrar todos mis datos" conserva la pausa activa');
  await p.evaluate(() => { const b = ADX.banca.leer(); b.lim.pausaHasta = ''; ADX.banca.guardar(); }); await ir('#banca-disciplina');
  for (const lang of ['es', 'en']) {
    await p.evaluate((l) => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set(l); }, lang);
    for (const w of [320, 390, 768, 1440, 2560]) {
      await p.setViewportSize({width: w, height: 900}); await p.waitForTimeout(150);
      const o = await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 && [...document.querySelectorAll('.pt-ayuda,.pt-nota,.pt-pend')].every((e) => e.getBoundingClientRect().right <= document.documentElement.clientWidth + 1));
      chk(o, `${lang} ${w}px sin desborde`);
    }
  }
  await p.evaluate(() => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set('es'); });
  chk(errs.length === 0, 'sin errores de página ' + errs.join(' | ').slice(0, 200));
  await b.close(); console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
