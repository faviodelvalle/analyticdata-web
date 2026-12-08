/* Pruebas matemáticas obligatorias, punto 23 de la orden Research & Historical Compliance V1.0 (8-dic-2026).
   Uso: node pruebas/probabilidad_punto23.test.js  (la parte de pantalla está en cumplimiento_aceptacion.js) */
const assert = require('assert'), M = require(require('fs').existsSync(__dirname + '/../web/motor-probabilidad.js') ? '../web/motor-probabilidad.js' : '../motor-probabilidad.js'), cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
let ok = 0; const t = (nombre, f) => { f(); ok++; console.log('OK', nombre); };
t('80 % y 80 % independientes = 64 %', () => cerca(M.conjunta([0.8, 0.8])[1].conjunta, 0.64));
t('cinco de 80 % = 32,768 %', () => cerca(M.conjunta([0.8, 0.8, 0.8, 0.8, 0.8])[4].conjunta, 0.32768));
t('80 → 60 %: −20 pp y −25 % relativo', () => { const c = M.conjunta([0.8, 0.75])[1]; cerca(c.baja_puntos, 20); cerca(c.baja_relativa, 0.25); cerca(c.complementaria, 0.4); cerca(c.cuota_teorica, 1 / 0.6); });
t('ejemplo 85 %: 72,25 / 61,41 / 52,20 / 44,37 %', () => { const c = M.conjunta([0.85, 0.85, 0.85, 0.85, 0.85]); [0.7225, 0.614125, 0.52200625, 0.4437053125].forEach((v, i) => cerca(c[i + 1].conjunta, v)); cerca(100 * (c[4].anterior - c[4].conjunta), 7.83, 0.01); });
t('la conjunta nunca supera la menor individual y queda entre 0 y 1', () => { for (let r = 0; r < 2000; r++) { const P = Array.from({length: 1 + (r % 8)}, () => Math.random()); const c = M.conjunta(P); const T = c[c.length - 1].conjunta; assert.ok(T <= Math.min(...P) + 1e-12 && T >= 0 && T <= 1); } });
t('Fréchet 90/95/87: entre 72 % y 87 %', () => { const P = [0.9, 0.95, 0.87], lo = Math.max(0, P.reduce((a, b) => a + b, 0) - (P.length - 1)), hi = Math.min(...P); cerca(lo, 0.72, 1e-12); cerca(hi, 0.87); cerca(P.reduce((a, b) => a * b, 1), 0.74385, 1e-12); });
t('sin datos no hay porcentaje ficticio', () => { const W = M.muestra(0, 0); assert.strictEqual(W.f, null); assert.strictEqual(W.ic, null); });
t('Wilson 16/20 = 58,4–91,9 % (tabla del informe)', () => { const W = M.muestra(16, 20); cerca(W.ic[0], 0.584, 0.001); cerca(W.ic[1], 0.919, 0.001); });
console.log(`${ok}/${ok} pruebas matemáticas del punto 23 (motor)`);
