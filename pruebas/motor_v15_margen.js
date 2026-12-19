/* Prueba del motor v1.5: margen por tres métodos y cuota justa con devolución (plan de 90 días, semana 4).
   Uso: node pruebas/motor_v15_margen.js  (no necesita servidor)
   Recalcula el ejemplo del informe 04 (O = 2,00 / 3,50 / 4,00) y prueba extremos, monotonía y abstenciones. */
const M = require('../motor-probabilidad.js');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const cerca = (a, b, t) => Math.abs(a - b) <= t;
const suma = (p) => p.reduce((a, x) => a + x, 0);

chk(/^AD Probability Engine v1\.[5-9]/.test(M.VERSION), 'versión v1.5 o posterior');
const O = [2.0, 3.5, 4.0];
const [pr, sh, po] = M.margenMetodos(O);
const ej = {proporcional: [48.2759, 27.5862, 24.1379], shin: [48.6734, 27.4328, 23.8938], potencia: [48.8139, 27.3582, 23.8279]};
for (const r of [pr, sh, po]) chk(r.p && r.p.every((x, i) => cerca(100 * x, ej[r.metodo][i], 5e-5)) && cerca(suma(r.p), 1, 1e-9), `${r.metodo}: coincide con el informe 04 (${r.p && r.p.map((x) => (100 * x).toFixed(4)).join(' / ')})`);
chk(cerca(pr.parametro.Q, 1.035714, 1e-6), 'Q = 1,035714');
chk(cerca(sh.parametro.z, 0.0178913, 1e-7), `Shin z = 0,0178913 (${sh.parametro.z.toFixed(7)})`);
chk(cerca(po.parametro.k, 1.0346368, 1e-7), `potencia k = 1,0346368 (${po.parametro.k.toFixed(7)})`);
/* el favorito sube y el más improbable baja al pasar de proporcional a Shin y potencia (sesgo favorito-improbable) */
chk(sh.p[0] > pr.p[0] && po.p[0] > sh.p[0] && sh.p[2] < pr.p[2] && po.p[2] < sh.p[2], 'favorito sube y el menos probable baja: proporcional < Shin < potencia');
/* monotonía: cuota más alta ⇒ probabilidad más baja, con los tres métodos */
for (const m of ['proporcional', 'shin', 'potencia']) { const a = M.sinMargenMetodo([1.5, 4.2, 6.5], m).p, b = M.sinMargenMetodo([1.5, 4.2, 7.5], m).p; chk(b[2] < a[2], `${m}: sube la cuota del visitante y baja su probabilidad`); }
/* mercado sin margen: los tres dan lo mismo */
const justo = [2, 4, 4];
chk(M.margenMetodos(justo).every((r) => r.p && r.p.every((x, i) => cerca(x, [0.5, 0.25, 0.25][i], 1e-12))), 'Q = 1: los tres métodos devuelven las implícitas');
/* mercado anómalo (Q < 1): Shin y potencia se abstienen con motivo; proporcional sí normaliza */
const an = M.margenMetodos([2.2, 4.4, 4.4]);
chk(an[0].p && an[1].p === null && an[2].p === null && /anómalo/.test(an[1].motivo), 'Q < 1: Shin y potencia se abstienen y explican por qué');
/* cuota no válida: nadie inventa */
chk(M.margenMetodos([2, 1, 3]).every((r) => r.p === null && r.motivo), 'cuota de 1 o menos: los tres se abstienen');
chk(M.sinMargenMetodo(O, 'otro').p === null, 'método desconocido: sin resultado');
/* margen alto (12 %) y mercado de 2 resultados: sigue sumando 1 */
for (const c of [[1.25, 5.5, 9.0], [1.83, 1.83], [1.01, 21, 41]]) for (const r of M.margenMetodos(c)) chk(r.p && cerca(suma(r.p), 1, 1e-9) && r.p.every((x) => x > 0 && x < 1), `${r.metodo} ${c.join('/')}: suma 1 y queda entre 0 y 1`);
/* cuota justa con devolución */
chk(cerca(M.cuotaJustaPush(0.45, 0.45), 2, 1e-12), 'devolución 10 %, gana 45 %, pierde 45 %: cuota justa 2,00');
chk(cerca(M.cuotaJustaPush(0.5, 0.5), 2, 1e-12) && cerca(M.cuotaJustaPush(0.5, 0.5), M.cuotaJusta(0.5), 1e-12), 'sin devolución coincide con 1/p');
chk(M.cuotaJustaPush(0, 0.5) === null && M.cuotaJustaPush(0.7, 0.5) === null, 'sin chance de ganar o probabilidades que suman más de 1: null');
console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
