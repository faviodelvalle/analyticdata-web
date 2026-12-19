/* CH-014 (maestro V5, 19-dic-2026): 30 casos sintéticos para el Informe AD determinista (informe.js).
   Uso: servir la raíz en 8766 y correr node pruebas/informe_ch014_sinteticos.js
   Los partidos y equipos de la prueba son INVENTADOS, se cargan solo en la memoria de esta página de prueba y se borran al final.
   Casos (5 de cada tipo): dato nulo (sin modelo ni historia), atraso (30+ días sin partidos), empate en la estimación,
   corrección (cambia un resultado guardado y la revisión cambia), traducción (ES y EN con los mismos números) y conflicto
   (un número que no coincide con su hecho se rechaza).
   En los 30: cada número, equipo, unidad y corte del texto coincide con el paquete de hechos (fact bag). */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1366, height: 900}});
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8766/#partidos');
  await p.waitForFunction(() => window.ADX && window.ADX.S && (window.ADX.S.P || []).length > 1000 && window.ADX.informeFactBag, null, {timeout: 30000});
  const R = await p.evaluate(() => {
    const A = window.ADX, S = A.S, BASE = 990000000, sint = [];
    const dia = (iso, d) => new Date(Date.parse(iso) + d * 864e5).toISOString().replace('.000', '');
    let nEq = 0;
    const equipo = (n) => { const id = BASE + (++nEq); S.E[id] = {n: 'Sintético ' + n, s: 'Sint' + n}; return id; };
    const partido = (o) => { const q = Object.assign({c: 'PD', st: 'FINISHED'}, o); S.P.push(q); S.byId.set(q.id, q); sint.push(q); return q; };
    let nP = 0;
    const pid = () => BASE + 500000 + (++nP);
    /* arma un caso: dos equipos con k partidos previos cada uno, el último hace "ultimo" días; modelo opcional */
    function caso({k = 6, ultimo = 4, modelo = [0.45, 0.29, 0.26], h2h = 2}) {
      const l = equipo(nEq + 1), v = equipo(nEq + 1), ko = '2027-03-10T20:00:00Z', prev = [];
      for (const [eq, rival] of [[l, v], [v, l]]) for (let i = 0; i < k; i++) {
        const otro = equipo(nEq + 1);
        prev.push(partido({id: pid(), f: dia(ko, -(ultimo + 7 * i)), l: i % 2 ? otro : eq, v: i % 2 ? eq : otro, gl: (i * 7) % 4, gv: (i * 3) % 3}));
      }
      for (let i = 0; i < h2h; i++) prev.push(partido({id: pid(), f: dia(ko, -(200 + 120 * i)), l: i % 2 ? v : l, v: i % 2 ? l : v, gl: i % 3, gv: 1}));
      const m = modelo ? {e: modelo, p1: modelo[0], px: modelo[1], p2: modelo[2]} : null;
      const q = partido({id: pid(), f: ko, l, v, st: 'SCHEDULED', gl: null, gv: null, m});
      return {q, prev};
    }
    const numeros = (t) => (t.match(/\d+/g) || []).map(Number);
    /* control común a los 30 casos: texto vs paquete de hechos */
    function coincide(id) {
      const I = A.informeAD(id), B = A.informeFactBag(id), byId = Object.fromEntries(B.facts.map((f) => [f.id, f])), fallas = [];
      if (!I.validacion.ok) fallas.push('validación: ' + I.validacion.errores.join('; '));
      for (const par of I.parrafos) {
        const vals = new Set(par.refs.flatMap((r) => [...(byId[r].value || []), ...numeros(byId[r].text)]));
        for (const n of numeros(par.txt)) if (!vals.has(n)) fallas.push(`número ${n} sin hecho en "${par.txt.slice(0, 60)}"`);
        for (const r of par.refs) if (!byId[r]) fallas.push('referencia sin hecho ' + r);
      }
      const ident = B.facts.find((f) => f.key === 'identity');
      const nomL = S.E[I.p.l].s, nomV = S.E[I.p.v].s;
      if (!ident || !ident.text.includes(nomL) || !ident.text.includes(nomV)) fallas.push('equipos fuera del hecho de identidad');
      const nombresTexto = I.parrafos.map((x) => x.txt).join(' ').match(/Sint\d+/g) || [];
      for (const nmb of nombresTexto) if (nmb !== nomL && nmb !== nomV) fallas.push('equipo ajeno en el texto: ' + nmb);
      for (const f of B.facts) { if (!f.unit) fallas.push('sin unidad ' + f.id); if (Date.parse(f.received_at) > Date.parse(B.as_of)) fallas.push('corte posterior ' + f.id); if (f.quality === 'synthetic') fallas.push('calidad synthetic'); }
      if (B.as_of !== I.p.f) fallas.push('as_of distinto del inicio');
      return {I, B, fallas};
    }
    const out = [];
    const reg = (tipo, id, extra) => { const c = coincide(id); out.push({tipo, id, fallas: c.fallas, ...extra(c)}); };
    for (let i = 0; i < 5; i++) { const {q} = caso({k: 0, h2h: 0, modelo: null}); reg('nulo', q.id, ({I, B}) => ({esperado: !I.hechos.some((h) => h.key === 'model_1x2') && B.missing.includes('model_1x2') && I.hechos.length === 1 && I.parrafos.some((x) => /todavía no tiene una estimación/.test(x.txt))})); }
    for (let i = 0; i < 5; i++) { const {q} = caso({ultimo: 35 + 10 * i}); reg('atraso', q.id, ({I, B}) => ({esperado: I.atraso.length === 2 && B.stale.length === 2 && I.parrafos.some((x) => /puede faltar información reciente/.test(x.txt))})); }
    const emp = [[0.35, 0.35, 0.30], [0.30, 0.35, 0.35], [0.40, 0.20, 0.40], [1 / 3, 1 / 3, 1 / 3], [0.36, 0.36, 0.28]];
    for (const mo of emp) { const {q} = caso({modelo: mo}); reg('empate', q.id, ({I}) => ({esperado: I.parrafos.some((x) => /no hay un resultado que encabece/.test(x.txt)) && !I.parrafos.some((x) => /más probable/.test(x.txt))})); }
    for (let i = 0; i < 5; i++) {
      const {q, prev} = caso({}); const B1 = A.informeFactBag(q.id), viejo = prev[0].gl;
      prev[0].gl = viejo + 3;   /* corrección de un resultado guardado */
      reg('correccion', q.id, ({B}) => ({esperado: B.revision !== B1.revision && JSON.stringify(B.facts) !== JSON.stringify(B1.facts)}));
    }
    const L0 = window.ADI18N && window.ADI18N.lang;
    for (let i = 0; i < 5; i++) {
      const {q} = caso({modelo: [0.5 - 0.05 * i, 0.27, 0.23 + 0.05 * i]});
      const es = A.informeAD(q.id).parrafos.map((x) => x.txt).join(' ');
      window.ADI18N = Object.assign(window.ADI18N || {}, {lang: () => 'en'});
      let en;
      try { en = A.informeAD(q.id).parrafos.map((x) => x.txt).join(' '); reg('traduccion', q.id, () => ({})); } finally { window.ADI18N.lang = L0; }
      const sort = (t) => numeros(t).sort((a, c) => a - c).join(',');
      out[out.length - 1].esperado = sort(es) === sort(en) && es !== en && /estimate, not a certainty/.test(en);
    }
    for (let i = 0; i < 5; i++) {
      const {q} = caso({}); const I = A.informeAD(q.id), f2 = I.hechos.find((h) => h.key === 'model_1x2');
      const malo = I.parrafos[1].txt.replace(String(f2.valores[0]), String(f2.valores[0] + 7 + i));
      reg('conflicto', q.id, () => ({esperado: A.informeValidar([{txt: malo, refs: [f2]}]).length > 0}));
    }
    /* limpieza: nada de la prueba queda en la página */
    const ids = new Set(sint.map((x) => x.id)); S.P = S.P.filter((x) => !ids.has(x.id)); for (const x of ids) S.byId.delete(x);
    for (const k of Object.keys(S.E)) if (+k >= BASE) delete S.E[k];
    return {out, quedan: S.P.filter((x) => x.id >= BASE).length};
  });
  chk(R.out.length === 30, `30 casos (${R.out.length})`);
  for (const t of ['nulo', 'atraso', 'empate', 'correccion', 'traduccion', 'conflicto']) {
    const C = R.out.filter((x) => x.tipo === t);
    chk(C.length === 5 && C.every((x) => x.esperado), `${t}: comportamiento esperado en 5 de 5`);
    chk(C.every((x) => !x.fallas.length), `${t}: texto y paquete de hechos coinciden ${JSON.stringify(C.flatMap((x) => x.fallas)).slice(0, 300)}`);
  }
  chk(R.quedan === 0, 'los datos sintéticos se borraron de la página');
  chk(errs.length === 0, 'sin errores de página ' + errs.join(' | ').slice(0, 200));
  await b.close();
  console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
