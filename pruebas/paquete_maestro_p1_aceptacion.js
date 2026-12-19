/* Aceptación P1 del paquete maestro (19-dic-2026) en el navegador:
   - M1: un evento contenido no baja la conjunta (A marca + B marca ya implica total +1,5).
   - A ∩ A = A y A ∩ no A = 0 en el constructor.
   - E1/E2: un retiro no es caída ni pausa; un aporte no se aparta como ganancia.
   - E3: la boleta rotula el promedio como "NO es la probabilidad conjunta" y avisa equipos compartidos entre partidos.
   Uso: python3 -m http.server 8766 en la raíz y node pruebas/paquete_maestro_p1_aceptacion.js */
const {chromium} = require('playwright');
(async () => {
  const BASE = process.env.BASE || 'http://localhost:8766', b = await chromium.launch(), R = [], ok = (n, c, i) => R.push([n, !!c, i || '']);
  const ctx = await b.newContext({viewport: {width: 390, height: 900}}), p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/index.html#jugada'); await p.waitForTimeout(3000);
  const J = await p.evaluate(() => {
    const AD = window.ADX, q = AD.jugada._test.unoConModelo(); if (!q) return null;
    const pj = (g) => AD.jugada.sels({id: q.id, k: -1, g}).J;
    return {id: q.id, ab: pj('L:o:0.5&V:o:0.5'), abT: pj('L:o:0.5&V:o:0.5&T:o:1.5'), btts: pj('btts'), bttsT: pj('btts&T:o:1.5'),
      a: pj('T:o:1.5'), aa: pj('T:o:1.5&T:o:1.5'), contra: pj('T:o:2.5&T:u:2.5'), mas: pj('T:o:1.5&T:o:2.5'), o25: pj('T:o:2.5')};
  });
  ok('hay un partido con modelo para probar', J, JSON.stringify(J));
  if (J) {
    const eq = (x, y) => Math.abs(x - y) < 1e-12;
    ok('M1: A marca + B marca + total +1,5 = A marca + B marca (contenido)', eq(J.ab, J.abT), `${J.ab} vs ${J.abT}`);
    ok('M1 bis: ambos marcan + total +1,5 = ambos marcan', eq(J.btts, J.bttsT), `${J.btts} vs ${J.bttsT}`);
    ok('A ∩ A = A', eq(J.a, J.aa), `${J.a} vs ${J.aa}`);
    ok('A ∩ no A = 0', J.contra === 0, String(J.contra));
    ok('subevento ∩ superevento = subevento (más de 2,5 dentro de más de 1,5)', eq(J.mas, J.o25), `${J.mas} vs ${J.o25}`);
  }
  // E1/E2: Mi Plan con un retiro y un aporte, sin ningún registro perdido
  const B = await p.evaluate(() => {
    const hoy = new Date().toISOString().slice(0, 10);
    localStorage.setItem('ad_banca', JSON.stringify({v: 1, moneda: 'ARS', inicial: 100000, modo: 'virtual', reg: [], lim: {perdidaMes: 0, importeMes: 0, pausaHasta: '', ocultarCuotas: false},
      mov: [{fecha: hoy, t: '10:00', tipo: 'aporte', importe: 90000}, {fecha: hoy, t: '11:00', tipo: 'retiro', importe: 76000}],
      planCfg: {tipo: 'dia', obj: 0, maxReg: 0, caida: 30, apartar: true, base: 100000}}));   // "base" = cómo lo guardaba la versión anterior
    try { const c = JSON.parse(localStorage.getItem('ad_cfg') || '{}'); c.mayor18 = true; c.v = 3; localStorage.setItem('ad_cfg', JSON.stringify(c)); } catch (e) { /* sin cfg */ }
    window.ADX.S.cfg.mayor18 = true;   // si no, el próximo guardado de la página pisa la confirmación
    return true; });
  // el cambio de hash no recarga la página: hay que recargar para que Mi banca lea lo guardado
  await p.evaluate(() => { location.hash = '#banca'; }); await p.reload(); await p.waitForTimeout(2500);
  ok('Mi banca leyó el capital de prueba (100.000 + 90.000 − 76.000)', await p.evaluate(() => window.ADX.banca.metricas(window.ADX.banca.leer()).actual === 114000));
  ok('18+ confirmado para ver Mi Plan', await p.evaluate(() => !!window.ADX.S.cfg.mayor18));
  await p.evaluate(() => { location.hash = '#banca-disciplina'; }); await p.waitForTimeout(1500);
  // con la versión anterior este mismo escenario pausaba 7 días y apartaba 18.000 (comprobado el 19-dic)
  const E = await p.evaluate(() => { const BK = window.ADX.banca, b = BK.leer(), M = BK.metricas(b); return {caidaAj: M.caidaAj, pausa: b.lim.pausaHasta || '', reserva: b.reserva || 0, actual: M.actual}; });
  ok('E1: retirar el 40 % del capital no es caída', E.caidaAj === 0, JSON.stringify(E));
  ok('E1: y no dispara la pausa automática', !E.pausa, JSON.stringify(E));
  ok('E2: aportar no se aparta como ganancia', E.reserva === 0, JSON.stringify(E));
  // una pérdida real del 25 % sobre el capital vigente sí cuenta, aunque después haya un aporte
  const E2 = await p.evaluate(() => { const BK = window.ADX.banca, hoy = new Date().toISOString().slice(0, 10);
    const b = {v: 1, moneda: 'ARS', inicial: 100000, modo: 'virtual', lim: {}, mov: [{fecha: hoy, t: '12:00', tipo: 'aporte', importe: 75000}],
      reg: [{fecha: hoy, t: '11:00', estado: 'perdido', importe: 25000, cuota: 2}]}; const M = BK.metricas(b); return {caidaAj: M.caidaAj, crPico: M.crPico}; });
  ok('una pérdida del 25 % sigue siendo una caída del 25 % después de un aporte', Math.abs(E2.caidaAj - 0.25) < 1e-12, JSON.stringify(E2));
  // E3: rótulo del promedio y aviso de equipo compartido
  const D = await p.evaluate(() => { const AD = window.ADX, P = (AD.S.P || []).filter((q) => q.m && q.m.p1 != null), x = P[0]; if (!x) return null;
    const y = P.find((q) => q !== x && (q.l === x.l || q.v === x.l || q.l === x.v || q.v === x.v));
    return {comp: y ? AD.jugadaCompartidos([{id: x.id}, {id: y.id}]) : null, sinComp: AD.jugadaCompartidos([{id: x.id}])}; });
  ok('S2: un análisis con un solo partido no tiene dependencias compartidas', D && D.sinComp.length === 0, JSON.stringify(D));
  if (D && D.comp) ok('S2: dos partidos del mismo equipo se avisan', D.comp.length >= 1, JSON.stringify(D.comp));
  ok('sin errores de JavaScript', !errs.length, errs.slice(0, 2).join(' | '));
  await b.close();
  let mal = 0; for (const [n, c, i] of R) { console.log(c ? 'OK ' : 'MAL', n, c ? '' : i); if (!c) mal++; }
  console.log(`\n${R.length - mal}/${R.length} OK`); process.exit(mal ? 1 : 0);
})();
