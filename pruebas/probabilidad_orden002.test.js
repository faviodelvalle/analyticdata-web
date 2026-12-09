/* Pruebas matemáticas obligatorias, punto 21 de la orden complementaria N.º 002 (9-dic-2026). Datos de prueba, no resultados reales.
   Uso: node pruebas/probabilidad_orden002.test.js */
const assert = require('assert'), M = require('../motor-probabilidad.js'), cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
let ok = 0; const t = (nombre, f) => { f(); ok++; console.log('OK', nombre); };
t('A: 90 % y 80 % → independiente 72 %, Fréchet 70–80 %, sin P(B|A) no hay conjunta definitiva', () => {
  const c = M.condicional(0.9, 0.8); cerca(c.independiente, 0.72); cerca(c.frechet[0], 0.7); cerca(c.frechet[1], 0.8); assert.strictEqual(c.conjunta, null); assert.ok(/hipótesis/.test(c.supuesto));
});
t('B: 760/140/40/60 → P(A) 90 %, P(B) 80 %, P(A y B) 76 %, P(B|A) 84,4444 %', () => {
  const c = M.contingencia(760, 140, 40, 60); cerca(c.pA, 0.9); cerca(c.pB, 0.8); cerca(c.pAB, 0.76); cerca(c.pBdadoA, 760 / 900); cerca(100 * c.pBdadoA, 84.4444, 1e-4);
  const k = M.condicional(c.pA, c.pB, c.pBdadoA); cerca(k.conjunta, 0.76); assert.ok(k.coherente);
  assert.ok(c.phi > 0 && c.or > 1 && c.mi > 0, 'asociación positiva');
});
t('C: 500 partidos, 450/400/435 y 380 juntas → 76 %, no el promedio ni el producto', () => {
  const g = M.grupo(500, [450, 400, 435], 380); cerca(g.conjunta, 0.76); cerca(g.incumple, 0.24); assert.strictEqual(g.no, 120);
  cerca(g.promedio_descriptivo, (0.9 + 0.8 + 0.87) / 3); assert.ok(Math.abs(g.conjunta - g.promedio_descriptivo) > 0.08);
  assert.ok(g.conjunta >= g.frechet[0] - 1e-12 && g.conjunta <= g.frechet[1] + 1e-12);
});
t('D: 76 cumplidas, 19 no, 3 pendientes, 2 anuladas → 80 % sobre 95', () => { const r = M.resuelta(76, 19, 3, 2); cerca(r.f, 0.8); assert.strictEqual(r.n, 95); });
t('E: condición redundante no baja la conjunta (B ⊂ A: P(A|B) = 1)', () => { const c = M.contingencia(600, 300, 0, 100); cerca(c.pAdadoB, 1); const k = M.condicional(c.pB, c.pA, c.pAdadoB); cerca(k.conjunta, c.pB); });
t('F: condiciones incompatibles → conjunta 0', () => { const c = M.contingencia(0, 500, 400, 100); cerca(c.pAB, 0); const k = M.condicional(c.pA, c.pB, c.pBdadoA); cerca(k.conjunta, 0); });
t('G: sumar una condición nunca sube la conjunta (modelo y contexto fijos)', () => {
  for (let r = 0; r < 3000; r++) { const n = [1 + (r % 50), r % 7, (r * 3) % 11, (r * 7) % 13].map((x) => x + 0); const c = M.contingencia(...n); if (!c) continue; assert.ok(c.pAB <= c.pA + 1e-12 && c.pAB <= c.pB + 1e-12); }
  const pasos = M.conjunta([0.9, 0.8, 0.95, 1]); for (let i = 1; i < pasos.length; i++) assert.ok(pasos[i].conjunta <= pasos[i - 1].conjunta + 1e-12);
});
t('H: 100.000 iteraciones no suman partidos reales; error MC 80 % = 0,13 pp', () => {
  const reales = 500, sim = {iteraciones: 100000, p: 0.792}; const g = M.grupo(reales, [450], 450); assert.strictEqual(g.n, 500);
  cerca(100 * M.errorMC(0.8, 100000), 0.1265, 1e-4); cerca(100 * M.errorMC(0.8, 100), 4, 1e-9); assert.strictEqual(M.iteracionesPara(0.8, 0.004), 10000);
  assert.ok(sim.iteraciones > reales && g.n === reales);
});
t('Porcentajes entre 0 y 1 y sin datos no hay número', () => { assert.strictEqual(M.contingencia(0, 0, 0, 0), null); assert.strictEqual(M.grupo(0, [], 0), null); assert.strictEqual(M.resuelta(0, 0, 4, 1).f, null); });
console.log(`${ok}/${ok} pruebas del punto 21 (orden 002)`);
