/* Pruebas obligatorias de la orden complementaria N.º 007 (punto 25), 14-dic-2026.
   Datos artificiales de prueba, no resultados reales de AnalyticData. Uso: node pruebas/probabilidad_orden007.test.js */
const assert = require('assert'), M = require('../motor-probabilidad.js'), cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
let ok = 0; const t = (nombre, f) => { f(); ok++; console.log('OK', nombre); };
const PRED = '2026-12-13T19:00:00Z'; // predicción prepartido; el partido empieza 20:00

t('007-A: una alineación recibida después del inicio no entra en la predicción prepartido', () => {
  const r = M.filtrarSnapshot(PRED, [{k: 'alineacion', available_at: '2026-12-13T20:05:00Z'}]); assert.strictEqual(r.usables.length, 0); assert.strictEqual(r.rechazadas.length, 1); });
t('007-A bis: una alineación archivada después del partido (lo que hoy guarda el DataBank) tampoco', () => {
  assert.strictEqual(M.disponibleAntes({available_at: '2026-12-14T02:00:00Z'}, PRED), false); });
t('007-B: el pronóstico de 48 h sí entra; el clima observado del partido no lo reemplaza', () => {
  const r = M.filtrarSnapshot(PRED, [{k: 'clima_pronostico_48h', available_at: '2026-12-11T20:00:00Z'}, {k: 'clima_observado', available_at: '2026-12-13T22:00:00Z'}]);
  assert.deepStrictEqual(r.usables.map((v) => v.k), ['clima_pronostico_48h']); assert.deepStrictEqual(r.rechazadas.map((v) => v.k), ['clima_observado']); });
t('007-C: una variable publicada después de la predicción no entra en su snapshot; sin fecha demostrable tampoco', () => {
  const r = M.filtrarSnapshot(PRED, [{k: 'lesion', available_at: '2026-12-13T19:30:00Z'}, {k: 'rumor'}, {k: 'descanso', available_at: '2026-12-10T00:00:00Z'}]);
  assert.deepStrictEqual(r.usables.map((v) => v.k), ['descanso']); assert.strictEqual(r.rechazadas.length, 2); });
t('007-D: 156 sí, 44 no, 4 pendientes y 2 anuladas → 78 % sobre 200 resueltas (206 registros)', () => {
  const r = M.resuelta(156, 44, 4, 2); cerca(r.f, 0.78); assert.strictEqual(r.n, 200); assert.strictEqual(r.n + r.pendientes + r.anuladas, 206); });
t('007-E: agrupación 54 sí y 46 no → 54 %', () => cerca(M.resuelta(54, 46).f, 0.54));
t('007-F: 10.000 simulaciones no suman partidos reales', () => {
  const B = M.bandas([], [0, 1]); assert.strictEqual(B[0].n, 0); assert.strictEqual(B[0].frecuencia, null); assert.ok(M.errorMC(0.8, 10000) > 0); });
t('007-G: 80 % y 70 % sin dependencia conocida → límites 50 % a 70 %, sin número único', () => {
  const c = M.condicional(0.8, 0.7); assert.strictEqual(c.conjunta, null); cerca(c.frechet[0], 0.5); cerca(c.frechet[1], 0.7); });
t('007-H: conjunta 60 % → la segunda condición baja la primera 20 pp, 25 % relativo; B dado A = 75 %', () => {
  const c = M.condicional(0.8, 0.7, 0.75); cerca(c.conjunta, 0.6, 1e-12); cerca(100 * (0.8 - c.conjunta), 20, 1e-9); cerca((0.8 - c.conjunta) / 0.8, 0.25, 1e-12); });
t('007-I: participación 75 %, 84 % si juega y 68 % si no → 80 %; +4 pp y −12 pp (−15 % relativo)', () => {
  const r = M.probTotal(0.75, 0.84, 0.68); cerca(r.ponderada, 0.8, 1e-12); cerca(r.dif_confirma_pp, 4, 1e-9); cerca(r.dif_ausencia_pp, -12, 1e-9); cerca(r.rel_ausencia, -0.15, 1e-12); assert.strictEqual(r.es_escenario, true); });
t('007-I bis: parámetros fuera de 0–1 o faltantes → sin escenario', () => { assert.strictEqual(M.probTotal(1.2, 0.8, 0.6), null); assert.strictEqual(M.probTotal(0.5, null, 0.6), null); });
t('007-J: entrenamiento con partidos posteriores de OTRA liga no pasa el control temporal global', () => {
  const r = M.corteGlobal([{fecha: '2026-01-10', liga: 'PL'}, {fecha: '2026-03-02', liga: 'SA'}], '2026-02-26'); assert.strictEqual(r.ok, false); assert.deepStrictEqual(r.ligas, ['SA']);
  assert.strictEqual(M.corteGlobal([{fecha: '2026-01-10', liga: 'PL'}], '2026-02-26').ok, true); });
t('007-K: una variable que empeora la evaluación independiente queda rechazada y el resultado se conserva', () => {
  const d = M.decidirVariable(0.2450, 0.2462); assert.strictEqual(d.estado, 'rechazada'); assert.ok(d.mejora < 0);
  assert.strictEqual(M.decidirVariable(0.2450, 0.2430).requiere, 'aprobación de FAVIO'); assert.strictEqual(M.decidirVariable(null, 0.2).estado, 'pendiente'); });
t('007-L: 7.920 de 10.000 → 79,20 % (corrección del ejemplo del informe 005)', () => cerca(M.resuelta(7920, 2080).f, 0.792, 1e-12));
t('007-M: sin antecedentes comparables → ausencia de evidencia, nunca un porcentaje', () => { const r = M.resuelta(0, 0); assert.strictEqual(r.f, null); assert.strictEqual(M.muestra(0, 0).ic, null); });
console.log(`${ok}/15 pruebas de la orden 007`);
