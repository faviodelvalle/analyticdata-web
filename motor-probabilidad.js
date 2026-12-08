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
  const DEPORTES = {futbol: {estado: 'activo', modulos: ['1X2 (modelo combinado)', 'goles (Poisson por equipo y por tiempo)', 'córners y amarillas (binomial negativa por liga)']},
    basquet: {estado: 'futuro (fase 2)'}, tenis: {estado: 'futuro (fase 3)'}, beisbol: {estado: 'futuro'}, futbol_americano: {estado: 'futuro'}, hockey: {estado: 'futuro'}};
  const API = {conjunta, aciertos, alMenos, cuotaJusta, implicita, margen, frechet, muestra, brier, logLoss, DEPORTES, VERSION: 'AD Probability Engine v1'};
  /* 8-dic-2026: ADX.prob ya era la función prob(p, sel) de app.js (la usan estrategias.js, nivel.js, cuentas.js y portada-360.js).
     Se conserva como función y se le suman los métodos del motor, para que sirvan las dos formas: ADX.prob(p, '1') y ADX.prob.muestra(k, n). */
  if (raiz.ADX) { const f0 = raiz.ADX.prob; raiz.ADX.prob = typeof f0 === 'function' ? Object.assign(function () { return f0.apply(this, arguments); }, API) : API; }
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
