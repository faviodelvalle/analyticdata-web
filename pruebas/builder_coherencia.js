// AD Live Analysis Builder: coherencia de las distribuciones (orden 8-dic, puntos 4, 6 y 8).
// Uso: BASE=http://localhost:8766 node pruebas/builder_coherencia.js
const {chromium} = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8766';
(async () => {
  const b = await chromium.launch(), pg = await b.newPage();
  await pg.route(/supabase\.co\/auth/, (r) => r.abort());
  await pg.goto(BASE + '/index.html#jugada'); await pg.waitForTimeout(5000);
  const R = await pg.evaluate(() => {
    const J = window.ADX.jugada, out = [], ok = (n, c, d) => out.push([n, !!c, d || '']);
    const S = window.ADX.S || {}; const P = (J.partidoIds ? J.partidoIds() : null);
    const t = J._test; if (!t) return [['exporta _test', false, '']];
    const p = t.unoConModelo(); if (!p) return [['partido con modelo', false, '']];
    for (const V of [{min: 0, gl: 0, gv: 0, hl: 0, hv: 0, co: 0, coL: 0, coV: 0, am: 0, amL: 0, amV: 0, rl: 0, rv: 0}, {min: 58, gl: 1, gv: 0, hl: 1, hv: 0, co: 7, coL: 5, coV: 2, am: 2, amL: 1, amV: 1, rl: 0, rv: 0}, {min: 85, gl: 2, gv: 2, hl: 1, hv: 1, co: 12, coL: 9, coV: 3, am: 5, amL: 3, amV: 2, rl: 0, rv: 1}])
      for (const tipo of ['co', 'am']) for (const lado of ['T', 'L', 'V']) {
        const D = t.distCC(p, tipo, V, lado), tag = `${tipo}/${lado}/${V.min}'`; if (!D) { ok(`dist ${tag}`, false, 's/d'); continue; }
        const sum = [...D.P.values()].reduce((a, c) => a + c, 0); ok(`suma 100 % ${tag}`, Math.abs(sum - 1) < 1e-6, sum.toFixed(6));
        const base = D.base, campo = {co: {T: 'co', L: 'cl', V: 'cv'}, am: {T: 'am', L: 'yl', V: 'yv'}}[tipo][lado];
        const pa = (n) => t.pC(p, campo, `a:${n}`, V); let mono = true; for (let n = base + 1; n < base + 8; n++) if (pa(n + 1) > pa(n) + 1e-12) mono = false;
        ok(`alcanzar N+1 <= alcanzar N ${tag}`, mono); ok(`lo que ya pasó = 100 % ${tag}`, Math.abs(pa(base) - 1) < 1e-9);
        ok(`imposible = 0 ${tag}`, t.pC(p, campo, `e:${base - 1}`, V) === 0 || base === 0);
        const h = base + 2.5; ok(`más + menos = 100 % ${tag}`, Math.abs(t.pC(p, campo, `o:${h}`, V) + t.pC(p, campo, `u:${h}`, V) - 1) < 1e-9);
        ok(`alcanzar ${base + 3} = más de ${base + 2.5} ${tag}`, Math.abs(pa(base + 3) - t.pC(p, campo, `o:${h}`, V)) < 1e-9);
      }
    const V = {min: 58, gl: 1, gv: 0, hl: 1, hv: 0, co: 7, coL: 5, coV: 2, am: 2, amL: 1, amV: 1, rl: 0, rv: 0};
    ok('incompatibles: exactamente 7 y 8 o más = 0', t.pJ(p, {cl: 'e:7&a:8'}, V) === 0);
    ok('redundantes: alcanzar 7 y alcanzar 8 = alcanzar 8', Math.abs(t.pJ(p, {cl: 'a:7&a:8'}, V) - t.pJ(p, {cl: 'a:8'}, V)) < 1e-12);
    const a = t.pJ(p, {cl: 'a:7'}, V), c = t.pJ(p, {co: 'o:9.5'}, V), j = t.pJ(p, {cl: 'a:7', co: 'o:9.5'}, V);
    ok('conjunta del mismo partido no es el producto (dependencia)', Math.abs(j - a * c) > 0.005, `${j.toFixed(3)} vs ${(a * c).toFixed(3)}`);
    ok('conjunta <= mínimo individual', j <= Math.min(a, c) + 1e-12);
    return out;
  });
  let f = 0; for (const [n, o, d] of R) { if (!o) f++; console.log(`${o ? 'OK' : 'FALLA'} ${n}${d ? ' — ' + d : ''}`); }
  console.log(`${R.length - f}/${R.length}`); await b.close(); process.exit(f ? 1 : 0);
})();
