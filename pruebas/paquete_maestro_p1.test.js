/* Pruebas fijas del paquete maestro AD Analytic del 18-dic-2026 (anexo 02 y plan 03, P1 núcleo estadístico) y de los errores
   E4–E6 del diagnóstico del 19-dic. Datos artificiales de demostración: no son predicciones ni resultados reales.
   Uso: node pruebas/paquete_maestro_p1.test.js */
const assert = require('assert'), M = require('../motor-probabilidad.js');
const cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
let ok = 0; const t = (nombre, f) => { f(); ok++; console.log('OK', nombre); };

t('PM-1: 90 % × 95 % × 87 % bajo independencia = 74,385 %, cuota teórica ≈ 1,34', () => {
  const c = M.conjunta([0.9, 0.95, 0.87]), u = c[2]; cerca(u.conjunta, 0.74385); cerca(u.cuota_teorica, 1 / 0.74385); assert.strictEqual(u.cuota_teorica.toFixed(2), '1.34'); });
t('PM-2: rango sin información de dependencia (Fréchet N) = 72 % a 87 %; el promedio 90,67 % NO es la conjunta', () => {
  const f = M.frechetN([0.9, 0.95, 0.87]); cerca(f[0], 0.72); cerca(f[1], 0.87);
  const g = M.grupo(100, [90, 95, 87], 74); cerca(g.promedio_descriptivo, 0.906666666666, 1e-9);
  assert.ok(!M.dentroDeFrechet([0.9, 0.95, 0.87], g.promedio_descriptivo), 'el promedio cae fuera del rango posible de la conjunta');
  assert.ok(M.dentroDeFrechet([0.9, 0.95, 0.87], 0.74385)); assert.ok(!M.dentroDeFrechet([0.9, 0.95, 0.87], 0.70)); });
t('PM-3: cinco grupos independientes = 32,35211928 %, complemento 67,64788072 %, cuota ≈ 3,09', () => {
  const c = M.conjunta([0.74385, 0.82, 0.85, 0.78, 0.80]), esperado = [0.74385, 0.609957, 0.51846345, 0.404401491, 0.3235211928];
  c.forEach((x, i) => cerca(x.conjunta, esperado[i], 1e-12)); cerca(c[4].complementaria, 0.6764788072, 1e-12); assert.strictEqual(c[4].cuota_teorica.toFixed(2), '3.09'); });
t('PM-4: agregar una condición nunca sube la conjunta; con una sola condición, conjunta = marginal', () => {
  const c = M.conjunta([0.6, 1, 0.99, 0.5, 0]); cerca(c[0].conjunta, 0.6); for (let i = 1; i < c.length; i++) assert.ok(c[i].conjunta <= c[i - 1].conjunta + 1e-15);
  assert.strictEqual(c[4].cuota_teorica, null, 'probabilidad 0: sin cuota finita'); });
t('PM-5: A ∩ A = A y A ∩ no A = 0 (tabla de contingencia de una misma condición)', () => {
  const r = M.contingencia(37, 0, 0, 63); cerca(r.pAB, r.pA); cerca(M.contingencia(0, 37, 63, 0).pAB, 0); });
t('PM-6: 392 sí + 108 no, media estimada 80 % → 78,4 %, desvío −1,6 pp; pendientes y anuladas no cambian el denominador', () => {
  const a = M.resuelta(392, 108), b = M.resuelta(392, 108, 7, 3); cerca(a.f, 0.784); assert.strictEqual(a.n, 500); assert.strictEqual(b.n, 500); cerca(b.f, 0.784);
  assert.strictEqual(b.pendientes, 7); assert.strictEqual(b.anuladas, 3); cerca(100 * (a.f - 0.80), -1.6, 1e-9);
  const R = [...Array(392)].map((_, i) => ({p: 0.8, y: 1, partido: i})).concat([...Array(108)].map((_, i) => ({p: 0.8, y: 0, partido: 1000 + i})), [{p: 0.8, y: 0, partido: 9, estado: 'pendiente'}]);
  const bd = M.bandas(R, [0.78, 0.82]); assert.strictEqual(bd[0].n, 500); assert.strictEqual(bd[0].pendientes, 1); cerca(bd[0].desvio_pp, -1.6, 1e-9); });
t('PM-7: n = 0 no se presenta como 0 % de evidencia', () => { const r = M.resuelta(0, 0, 3, 1); assert.strictEqual(r.f, null); assert.strictEqual(r.chica, true); });
t('PM-8: 79.200 de 100.000 simulaciones = 79,2 %, dato aparte con su error de Monte Carlo', () => { cerca(79200 / 100000, 0.792); assert.ok(M.errorMC(0.792, 100000) < 0.0013); });
t('E4: margen con cuotas inválidas devuelve "no disponible", sin Infinity ni NaN', () => {
  for (const C of [[2, 0, 3], [1, 2, 3], [2, null], [], ['x', 2]]) { const r = M.margen(C); assert.strictEqual(r.margen, null); assert.strictEqual(r.sinMargen, null); assert.ok(r.motivo); }
  const r = M.margen([2.1, 3.4, 3.6]); cerca(r.sinMargen.reduce((a, x) => a + x, 0), 1); assert.ok(r.margen > 0);
  assert.strictEqual(M.cuotaJusta(0), null); assert.strictEqual(M.cuotaJusta(null), null); cerca(M.cuotaJusta(0.5), 2); });
t('E5: Poisson con λ = 0 da P(0) = 1 sin NaN; con λ = 1,8 reproduce el stress test (16,53 / 29,75 / 26,78 %)', () => {
  assert.deepStrictEqual(M.poissonPmf(0, 4), [1, 0, 0, 0]); const p = M.poissonPmf(1.8, 3); cerca(p[0], 0.16529888822, 1e-10); cerca(p[1], 0.29753799879, 1e-10); cerca(p[2], 0.26778419891, 1e-10);
  cerca(M.alMenosPoisson(1.8, 1), 0.8347011117784134); });
t('M5: los intervalos de Wilson de las referencias se recalculan, no se copian (79 de 100 = 70,0 a 85,8 %)', () => {
  const ic = M.muestra(79, 100).ic; assert.strictEqual((100 * ic[0]).toFixed(1), '70.0'); assert.strictEqual((100 * ic[1]).toFixed(1), '85.8'); });
console.log(`\n${ok} pruebas OK`);
