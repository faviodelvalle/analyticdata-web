/* AD PROBABILITY ENGINE v1 · motor de probabilidad separado del deporte (orden de FAVIO, 7-dic-2026 20:45 ART:
   "construir una arquitectura universal, con modelos especializados por deporte").
   Acá solo va la matemática que sirve para cualquier deporte. Lo propio de cada deporte (goles, córners, puntos, sets)
   vive en su módulo y le entrega probabilidades a este motor. Hoy el único módulo es fútbol (jugada.js, combinar.js, riesgo.js).
   Funciones puras, sin pantalla, sin datos de usuarios. */
(function (raiz) {
  'use strict';
  /* probabilidad conjunta de acontecimientos INDEPENDIENTES, paso a paso: cuánto queda y cuánto baja con cada uno */
  function conjunta(P) {
    let a = 1;
    return P.map((p) => { const antes = a; a *= p; return {agrega: p, anterior: antes, conjunta: a, baja_puntos: 100 * (antes - a), baja_relativa: antes > 0 ? (antes - a) / antes : 0, complementaria: 1 - a, cuota_teorica: a > 0 ? 1 / a : Infinity}; });
  }
  /* distribución de aciertos (Poisson-binomial) y "al menos k de n" */
  function aciertos(P) {
    let d = [1];
    for (const p of P) { const n = new Array(d.length + 1).fill(0); d.forEach((v, i) => { n[i] += v * (1 - p); n[i + 1] += v * p; }); d = n; }
    return d;
  }
  function alMenos(P) { const d = aciertos(P), o = []; let acc = 0; for (let k = d.length - 1; k >= 0; k--) { acc += d[k]; o[k] = acc; } return o; }
  const cuotaJusta = (p) => (p > 0 ? 1 / p : Infinity);
  const implicita = (cuota) => (cuota > 1 ? 1 / cuota : null);
  /* margen de la casa de un mercado completo (suma de implícitas − 1) y probabilidades sin margen (normalización simple) */
  function margen(cuotas) { const s = cuotas.reduce((a, c) => a + 1 / c, 0); return {margen: s - 1, sinMargen: cuotas.map((c) => 1 / c / s)}; }
  /* sin evidencia de cómo se relacionan dos acontecimientos, P(A y B) solo se puede acotar (cotas de Fréchet) */
  const frechet = (pa, pb) => [Math.max(0, pa + pb - 1), Math.min(pa, pb)];
  /* frecuencia histórica con intervalo de Wilson al 95 % y aviso de muestra chica */
  function muestra(k, n, z = 1.96) {
    if (!(n > 0)) return {f: null, ic: null, chica: true};
    const f = k / n, d = 1 + (z * z) / n, c = (f + (z * z) / (2 * n)) / d, m = (z * Math.sqrt((f * (1 - f)) / n + (z * z) / (4 * n * n))) / d;
    return {f, ic: [Math.max(0, c - m), Math.min(1, c + m)], chica: n < 20};
  }
  /* calidad de una probabilidad frente al resultado (para validar cada fuente o variable nueva) */
  const brier = (p, y) => (p - y) * (p - y);
  const logLoss = (p, y) => -(y ? Math.log(Math.max(1e-12, p)) : Math.log(Math.max(1e-12, 1 - p)));
  /* ---- orden 002 (9-dic-2026): probabilidad condicional, tablas de contingencia, agrupaciones y calidad de simulación ---- */
  /* P(A y B) = P(A) × P(B|A). Si no hay P(B|A) medida, se informa el producto como hipótesis de independencia y las cotas de Fréchet. */
  function condicional(pa, pb, pbDadoA) {
    const fr = frechet(pa, pb), ind = pa * pb;
    if (pbDadoA == null) return {conjunta: null, independiente: ind, supuesto: 'independencia (hipótesis, sin medir)', frechet: fr};
    const c = pa * pbDadoA; return {conjunta: c, independiente: ind, supuesto: 'condicional medida', frechet: fr, coherente: c >= fr[0] - 1e-12 && c <= fr[1] + 1e-12};
  }
  /* tabla 2×2: ab = A y B, aNoB = A sin B, bNoA = B sin A, ninguno */
  function contingencia(ab, aNoB, bNoA, ninguno) {
    const n = ab + aNoB + bNoA + ninguno; if (!(n > 0)) return null;
    const nA = ab + aNoB, nB = ab + bNoA, pA = nA / n, pB = nB / n, pAB = ab / n;
    const den = Math.sqrt(nA * (n - nA) * nB * (n - nB)), phi = den > 0 ? (ab * ninguno - aNoB * bNoA) / den : null;
    const hal = [ab, aNoB, bNoA, ninguno].some((x) => x === 0) ? 0.5 : 0, or = ((ab + hal) * (ninguno + hal)) / ((aNoB + hal) * (bNoA + hal));
    const seLog = Math.sqrt(1 / (ab + hal) + 1 / (aNoB + hal) + 1 / (bNoA + hal) + 1 / (ninguno + hal));
    const celdas = [[ab, pA, pB], [aNoB, pA, 1 - pB], [bNoA, 1 - pA, pB], [ninguno, 1 - pA, 1 - pB]];
    const mi = celdas.reduce((s, [c, x, y]) => (c > 0 && x > 0 && y > 0 ? s + (c / n) * Math.log2((c / n) / (x * y)) : s), 0);
    return {n, pA, pB, pAB, pBdadoA: nA ? ab / nA : null, pAdadoB: nB ? ab / nB : null, independiente: pA * pB, lift: pA * pB > 0 ? pAB / (pA * pB) : null,
      phi, or, orIC: [Math.exp(Math.log(or) - 1.96 * seLog), Math.exp(Math.log(or) + 1.96 * seLog)], mi, ic: muestra(ab, n).ic, frechet: frechet(pA, pB), chica: n < 30 || Math.min(ab, aNoB, bNoA, ninguno) < 5, haldane: hal > 0};
  }
  /* agrupación de condiciones: cumplimientos individuales y simultáneos sobre los mismos partidos */
  function grupo(n, individuales, simultaneos) {
    if (!(n > 0)) return null; const P = individuales.map((k) => k / n), W = muestra(simultaneos, n);
    return {n, individuales: P, conjunta: simultaneos / n, incumple: 1 - simultaneos / n, cumplidos: simultaneos, no: n - simultaneos, ic: W.ic, chica: W.chica,
      independiente: P.reduce((a, p) => a * p, 1), frechet: [Math.max(0, P.reduce((a, p) => a + p, 0) - (P.length - 1)), Math.min(...P)], promedio_descriptivo: P.reduce((a, p) => a + p, 0) / P.length};
  }
  /* frecuencia resuelta: pendientes y anulados quedan fuera del denominador */
  function resuelta(cumplidas, incumplidas, pendientes = 0, anuladas = 0) {
    const n = cumplidas + incumplidas, W = muestra(cumplidas, n); return {f: W.f, ic: W.ic, n, pendientes, anuladas, chica: W.chica};
  }
  /* error estándar de Monte Carlo de una proporción simulada; no mide el error del modelo */
  const errorMC = (p, iteraciones) => (iteraciones > 0 ? Math.sqrt((p * (1 - p)) / iteraciones) : null);
  /* iteraciones necesarias para un error estándar objetivo (criterio de detención) */
  const iteracionesPara = (p, se) => Math.ceil((p * (1 - p)) / (se * se));
  const DEPORTES = {futbol: {estado: 'activo', modulos: ['1X2 (modelo combinado)', 'goles (Poisson por equipo y por tiempo)', 'córners y amarillas (binomial negativa por liga)']},
    basquet: {estado: 'futuro (fase 2)'}, tenis: {estado: 'futuro (fase 3)'}, beisbol: {estado: 'futuro'}, futbol_americano: {estado: 'futuro'}, hockey: {estado: 'futuro'}};
  const API = {conjunta, aciertos, alMenos, cuotaJusta, implicita, margen, frechet, muestra, brier, logLoss, condicional, contingencia, grupo, resuelta, errorMC, iteracionesPara, DEPORTES, VERSION: 'AD Probability Engine v1.1'};
  /* 8-dic-2026: ADX.prob ya era la función prob(p, sel) de app.js (la usan estrategias.js, nivel.js, cuentas.js y portada-360.js).
     Se conserva como función y se le suman los métodos del motor, para que sirvan las dos formas: ADX.prob(p, '1') y ADX.prob.muestra(k, n). */
  if (raiz.ADX) { const f0 = raiz.ADX.prob; raiz.ADX.prob = typeof f0 === 'function' ? Object.assign(function () { return f0.apply(this, arguments); }, API) : API; }
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
