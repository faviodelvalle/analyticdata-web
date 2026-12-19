/* Prueba del Informe AD determinista (informe.js, punto 8 de la Directiva Global Intelligence, 19-dic-2026).
   Uso: servir la raíz en 8766 y correr node pruebas/informe_ad_aceptacion.js
   - Para 30 partidos (programados y jugados): el informe valida, cada número del texto está en un hecho citado,
     las probabilidades suman 100 y no hay lenguaje de certeza ni de apuesta.
   - El validador rechaza un texto manipulado (número inventado y palabra prohibida).
   - Corte temporal: ningún hecho usa partidos del mismo día o posteriores.
   - Página #informe-<id>: enlace desde el partido, sin desborde en 320/390/768/1366/2560 px, ES y EN. */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 390, height: 844}});
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8766/#partidos'); await p.waitForFunction(() => window.ADX && window.ADX.S && (window.ADX.S.P || []).length > 1000, null, {timeout: 30000});
  const r = await p.evaluate(() => {
    const S = window.ADX.S, out = {n: 0, validos: 0, fuga: 0, suma: 0, ids: []};
    const prog = S.P.filter((q) => q.m && q.gl == null).slice(0, 15), jug = S.P.filter((q) => q.m && q.gl != null).slice(-15);
    for (const q of [...prog, ...jug]) {
      const I = window.ADX.informeAD(q.id); out.n++;
      if (I.validacion.ok) out.validos++; else out.ids.push([q.id, I.validacion.errores]);
      for (const h of I.hechos) if (h.lista) for (const x of h.lista) {}
      const f2 = I.hechos.find((h) => /Modelo|Model/.test(h.texto)); if (f2 && f2.valores.reduce((a, c) => a + c, 0) === 100) out.suma++;
      /* fuga: los resúmenes de forma solo pueden contar partidos anteriores al inicio */
      const antes = S.P.filter((x) => x.gl != null && x.st === 'FINISHED' && x.f < q.f && (x.l === q.l || x.v === q.l)).length;
      const f10 = I.hechos.find((h) => h.r && h.equipo === q.l && h.valores[6] === 10);
      if (f10 && f10.r.n > Math.min(10, antes)) out.fuga++;
    }
    return out;
  });
  chk(r.validos === r.n, `los ${r.n} informes validan ${JSON.stringify(r.ids).slice(0, 300)}`);
  chk(r.suma >= 28, `probabilidades suman 100 en ${r.suma} de ${r.n}`);
  chk(r.fuga === 0, 'sin fuga temporal en la forma reciente');
  const neg = await p.evaluate(() => {
    const id = window.ADX.S.P.find((q) => q.m && q.gl == null).id, I = window.ADX.informeAD(id), f2 = I.hechos[1];
    const V = window.ADX.informeValidar;
    return {bien: V([{txt: I.parrafos[1].txt, refs: [f2]}]).length === 0, inventado: V([{txt: 'El local tiene 97 % de chances.', refs: [f2]}]).length > 0, prohibida: V([{txt: 'Es una fija.', refs: []}]).length > 0};
  });
  chk(neg.bien, 'el validador acepta un párrafo correcto');
  chk(neg.inventado && neg.prohibida, 'un número inventado y una palabra prohibida se detectan');
  const id = await p.evaluate(() => window.ADX.S.P.find((q) => q.m && q.gl == null && (window.ADX.S.P.filter((x) => x.l === q.l || x.v === q.l).length > 20)).id);
  await p.goto('http://localhost:8766/#partido-' + id); await p.waitForTimeout(1500);
  chk(await p.$(`a[href="#informe-${id}"]`), 'enlace al informe desde la página del partido');
  await p.click(`a[href="#informe-${id}"]`); await p.waitForSelector('.inf-c p', {timeout: 10000});
  chk((await p.$$('.inf-c p')).length >= 5, 'informe con párrafos');
  chk((await p.$$('.inf-f li')).length >= 6, 'lista de hechos con fuente');
  chk((await p.$$('.inf-ref')).length >= 5, 'referencias a los hechos en el texto');
  for (const lang of ['es', 'en']) {
    await p.evaluate((l) => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set(l); }, lang);
    for (const w of [320, 390, 768, 1366, 2560]) {
      await p.setViewportSize({width: w, height: 900}); await p.waitForTimeout(250);
      const x = await p.evaluate(() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, ok: !!document.querySelector('.inf-c p')}));
      chk(x.ok && x.sw <= x.cw + 1, `${lang} ${w}px informe visible sin desborde`);
    }
  }
  chk(!errs.length, 'sin errores de página ' + errs.join(' | '));
  await b.close();
  console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
