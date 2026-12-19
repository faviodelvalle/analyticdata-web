/* Prueba del motor v1.6: combinar1X2 sin incoherencias (plan de 90 días, semana 6). Uso: node pruebas/motor_v16_conjunta.js */
const M = require('../motor-probabilidad.js');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const cerca = (a, b) => Math.abs(a - b) < 1e-12;
const A = [0.5, 0.3, 0.2], B = [0.4, 0.3, 0.3];
chk(M.VERSION === 'AD Probability Engine v1.6', 'versión v1.6');
let r = M.combinar1X2([{partido: 1, sel: '1', p1x2: A}, {partido: 1, sel: '1', p1x2: A}]);
chk(cerca(r.p, 0.5) && r.partidos[0].duplicadas === 1, 'duplicada: no cuenta dos veces');
r = M.combinar1X2([{partido: 1, sel: '1', p1x2: A}, {partido: 1, sel: '1X', p1x2: A}]);
chk(cerca(r.p, 0.5) && r.partidos[0].anidada, 'anidada: 1 y 1X vale P(1)');
r = M.combinar1X2([{partido: 1, sel: '1X', p1x2: A}, {partido: 1, sel: 'X2', p1x2: A}]);
chk(cerca(r.p, 0.3) && r.partidos[0].resultados === 'X', '1X y X2 vale P(X)');
r = M.combinar1X2([{partido: 1, sel: '1', p1x2: A}, {partido: 1, sel: '2', p1x2: A}]);
chk(r.p === 0 && r.contradictoria && r.cuota_teorica === null, 'contradictoria: 1 y 2 del mismo partido vale 0, sin cuota');
r = M.combinar1X2([{partido: 1, sel: '1', p1x2: A}, {partido: 2, sel: 'x2', p1x2: B}]);
chk(cerca(r.p, 0.5 * 0.6) && /independencia/.test(r.supuesto), 'dos partidos: independencia rotulada');
chk(cerca(r.rango_frechet[0], 0.1) && cerca(r.rango_frechet[1], 0.5) && r.p >= r.rango_frechet[0] && r.p <= r.rango_frechet[1], 'rango de Fréchet [0,1; 0,5] contiene la estimación');
chk(cerca(r.cuota_teorica, 1 / 0.3), 'cuota teórica = 1/p');
r = M.combinar1X2([{partido: 1, sel: '1', p1x2: A}]);
chk(cerca(r.p, 0.5) && cerca(r.rango_frechet[0], 0.5) && /exacta/.test(r.supuesto), 'un partido: exacta, sin rango');
chk(M.combinar1X2([{partido: 1, sel: '1', p1x2: [0.5, 0.3, 0.1]}]).p === null, 'distribución que no suma 1: se abstiene');
chk(M.combinar1X2([{partido: 1, sel: '1', p1x2: null}]).p === null, 'sin distribución: se abstiene');
chk(M.combinar1X2([{partido: 1, sel: '1', p1x2: A}, {partido: 1, sel: 'X', p1x2: B}]).p === null, 'dos distribuciones distintas para el mismo partido: se abstiene');
chk(M.combinar1X2([{partido: 1, sel: '3', p1x2: A}]).p === null && M.combinar1X2([]).p === null, 'selección desconocida o vacía: se abstiene');
/* coherencia con el 1X2: P(1)+P(X)+P(2) = 1 y P(1X) = P(1)+P(X) */
const s = ['1', 'X', '2'].reduce((a, k) => a + M.combinar1X2([{partido: 9, sel: k, p1x2: B}]).p, 0);
chk(cerca(s, 1) && cerca(M.combinar1X2([{partido: 9, sel: '1X', p1x2: B}]).p, 0.7), 'coherente con el 1X2 (suma 1 y doble oportunidad)');
/* monotonía: agregar una selección nunca sube la probabilidad */
let mono = true;
for (const sels of [['1X', '1'], ['12', '1', '1'], ['X2', 'X']]) { let prev = 1, acc = []; for (const k of sels) { acc.push({partido: 1, sel: k, p1x2: A}); const p = M.combinar1X2(acc).p; if (p > prev + 1e-12) mono = false; prev = p; } }
chk(mono, 'agregar selecciones nunca sube la probabilidad');
console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
