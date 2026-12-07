/* AD RISK CONCENTRATION ENGINE v1 · orden AD Plan & Discipline Fase 2 (punto A) y complementaria V1.0 (puntos 8 a 10), 7-dic-2026.
   Pestaña "Riesgo" de Mi banca (#banca-riesgo). Mira los registros PENDIENTES y:
   1. encuentra acontecimientos y partidos compartidos entre simples y combinadas;
   2. separa: mismo acontecimiento (se cumplen juntos), incompatibles (1/X/2 distintos del mismo partido: no pueden cumplirse los dos)
      y dependencia sin medir (mismo partido, otro mercado): ahí la independencia es SOLO un supuesto y se muestra el rango posible
      (cotas de Fréchet: máx(0, pA + pB − 1) ≤ P(A y B) ≤ mín(pA, pB));
   3. calcula exacto, recorriendo todos los resultados posibles (o 20.000 simulaciones si son demasiados), la probabilidad de cada
      registro, de todos juntos, de ninguno, la cantidad de aciertos y el resultado económico conjunto;
   4. muestra la exposición que depende de cada partido.
   No recomienda importes, cuotas ni nuevas apuestas. Probabilidad de cada pierna: la del modelo AD si vino del ticket, la que cargó
   el usuario o, si no hay, la implícita de la cuota (1/cuota, con margen). Todo en este navegador. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.S || !AD.CP) return;
  const {S, esc} = AD, {nf} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const pc = (x, d = 1) => (x == null || !Number.isFinite(x) ? '—' : nf(100 * x, d) + '%');
  const OPC = ['1', 'X', '2'];
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+vs\.?\s+/g, ' - ').replace(/\s*[-–—]\s*/g, ' - ').replace(/\s+/g, ' ').trim();
  const evNorm = (s) => { const x = norm(s); return /^(1|local|home)$/.test(x) ? '1x2:0' : /^(x|empate|draw)$/.test(x) ? '1x2:1' : /^(2|visitante|away)$/.test(x) ? '1x2:2' : x; };

  /* piernas de un registro: [{m: clave del partido, mt: texto, ev: clave del acontecimiento, evt, p, fuente, c}] */
  function piernas(r) {
    if (Array.isArray(r.piernas) && r.piernas.length) {
      return r.piernas.map((x) => ({m: x.id != null ? 'id:' + x.id : norm(x.t), mt: x.t, ev: x.ev || '1x2:' + x.k, evt: x.evt || OPC[x.k] || '?', p: Number(x.p), fuente: 'modelo', c: x.c || r.competicion || ''}));
    }
    const P = String(r.partido || '').split('+').map((s) => s.trim()).filter(Boolean), E = String(r.acontecimiento || '').split('·').map((s) => s.trim());
    const pr = r.prob != null && r.prob > 0 ? r.prob / 100 : 1 / r.cuota, fu = r.prob != null && r.prob > 0 ? 'tuya' : 'cuota';
    if (P.length <= 1) return [{m: norm(P[0] || r.partido), mt: P[0] || r.partido, ev: evNorm(r.acontecimiento), evt: r.acontecimiento, p: pr, fuente: fu, c: r.competicion || ''}];
    // combinada sin desglose: se conocen los partidos pero no la probabilidad de cada pierna
    return P.map((pt, i) => ({m: norm(pt), mt: pt, ev: E.length === P.length ? evNorm(E[i]) : '?' + i, evt: E.length === P.length ? E[i] : '?', p: null, fuente: fu, c: r.competicion || '', prReg: pr}));
  }

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* análisis puro (exportado para las pruebas). R = registros pendientes {t, partido, acontecimiento, cuota, importe, prob?, piernas?, competicion} */
  function analizar(R, opt = {}) {
    R = R.slice(0, opt.max || 12);
    const recs = R.map((r, i) => ({i, r, L: piernas(r)}));
    // variables: por partido, el 1X2 es UNA variable con tres salidas; el resto, binarias (supuesto de independencia si comparten partido)
    const vars = [], porClave = {};
    const varDe = (clave, crear) => (porClave[clave] != null ? vars[porClave[clave]] : (porClave[clave] = vars.length, vars.push(crear()), vars[vars.length - 1]));
    const atomos = recs.map((x) => {
      const sinDesglose = x.L.some((l) => l.p == null);
      if (sinDesglose) { const v = varDe('reg:' + x.i, () => ({tipo: 'bin', p: Math.min(1, Math.max(0, x.L[0].prReg))})); return [{v: vars.indexOf(v), sal: 1}]; }
      return x.L.map((l) => {
        if (/^1x2:[012]$/.test(l.ev)) {
          const v = varDe('1x2|' + l.m, () => ({tipo: 'cat', p: [null, null, null]})), k = Number(l.ev.slice(4));
          if (v.p[k] == null) v.p[k] = l.p; else v.p[k] = (v.p[k] + l.p) / 2;
          return {v: vars.indexOf(v), sal: k};
        }
        const v = varDe(l.m + '|' + l.ev, () => ({tipo: 'bin', p: Math.min(1, Math.max(0, l.p))}));
        return {v: vars.indexOf(v), sal: 1};
      });
    });
    // salidas de cada variable con su probabilidad (en 1X2, lo no elegido se junta en "otro")
    const salidas = vars.map((v) => {
      if (v.tipo === 'bin') return [[1, v.p], [0, 1 - v.p]];
      let s = v.p.reduce((a, q) => a + (q || 0), 0), f = s > 1 ? 1 / s : 1;
      const o = v.p.map((q, k) => [k, (q || 0) * f]).filter((x) => v.p[x[0]] != null);
      o.push([-1, Math.max(0, 1 - s * f)]); return o;
    });
    const n = R.length, gan = R.map((r) => r.importe * (r.cuota - 1)), perd = R.map((r) => -r.importe);
    const marg = new Array(n).fill(0), par = Array.from({length: n}, () => new Array(n).fill(0)), dist = new Array(n + 1).fill(0);
    let pTodos = 0, pNinguno = 0, pPos = 0, pNeg = 0, pAlgunoYNeg = 0, mejor = -Infinity, peor = Infinity, media = 0;
    const netos = [];
    const sumar = (w, val) => {
      const ok = atomos.map((A) => A.every((a) => val[a.v] === a.sal));
      let k = 0, neto = 0; for (let i = 0; i < n; i++) { if (ok[i]) { k++; marg[i] += w; neto += gan[i]; } else neto += perd[i]; }
      for (let i = 0; i < n; i++) if (ok[i]) for (let j = i + 1; j < n; j++) if (ok[j]) par[i][j] += w;
      dist[k] += w; if (k === n) pTodos += w; if (k === 0) pNinguno += w;
      if (neto > 1e-9) pPos += w; else if (neto < -1e-9) { pNeg += w; if (k > 0) pAlgunoYNeg += w; }
      media += w * neto; if (w > 0) { mejor = Math.max(mejor, neto); peor = Math.min(peor, neto); }
      netos.push([neto, w]);
    };
    const tam = salidas.reduce((a, s) => a * s.length, 1), exacto = tam <= (opt.limite || 20000);
    if (n) {
      if (exacto) {
        const val = new Array(vars.length);
        const rec = (j, w) => { if (j === vars.length) { sumar(w, val); return; } for (const [sal, q] of salidas[j]) { if (q <= 0) continue; val[j] = sal; rec(j + 1, w * q); } };
        rec(0, 1);
      } else {
        const r = rng(opt.seed || 7), N = opt.sims || 20000, val = new Array(vars.length);
        for (let s = 0; s < N; s++) { for (let j = 0; j < vars.length; j++) { let u = r(), acc = 0; val[j] = salidas[j][salidas[j].length - 1][0]; for (const [sal, q] of salidas[j]) { acc += q; if (u < acc) { val[j] = sal; break; } } } sumar(1 / N, val); }
      }
    }
    // relaciones entre registros
    const sinD = recs.map((x) => x.L.some((l) => l.p == null));
    const rel = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const A = recs[i].L, B = recs[j].L, comunes = [];
      for (const a of A) for (const b of B) if (a.m === b.m) {
        let tipo;
        if (a.ev === b.ev && !/^\?/.test(a.ev)) tipo = 'mismo';
        else if (/^1x2:/.test(a.ev) && /^1x2:/.test(b.ev)) tipo = 'incompatible';
        else tipo = 'sinmedir';
        comunes.push({partido: a.mt, tipo, a: a.evt, b: b.evt});
      }
      if (!comunes.length) continue;
      const pa = marg[i], pb = marg[j], medida = !comunes.some((c) => c.tipo === 'sinmedir') && !sinD[i] && !sinD[j];
      rel.push({i, j, comunes, pConj: par[i][j], pIndep: pa * pb, rango: medida ? null : [Math.max(0, pa + pb - 1), Math.min(pa, pb)]});
    }
    // exposición por partido y por competición
    const porPartido = {}, porComp = {}, total = R.reduce((a, r) => a + r.importe, 0);
    recs.forEach((x) => {
      const vistos = new Set();
      for (const l of x.L) { if (vistos.has(l.m)) continue; vistos.add(l.m); const e = porPartido[l.m] || (porPartido[l.m] = {partido: l.mt, regs: [], expo: 0}); e.regs.push(x.i); e.expo += x.r.importe; }
      const c = x.r.competicion || Lg('Sin competición', 'No competition'); porComp[c] = (porComp[c] || 0) + x.r.importe;
    });
    const partidos = Object.values(porPartido).sort((a, b) => b.expo - a.expo).map((e) => Object.assign(e, {parte: total ? e.expo / total : 0}));
    netos.sort((a, b) => a[0] - b[0]);
    return {n, total, exacto, escenarios: tam, marg, pTodos, pNinguno, dist, pPos, pNeg, pAlgunoYNeg, media, mejor: n ? mejor : 0, peor: n ? peor : 0, netos, rel, partidos, porComp,
      supuesto: rel.some((x) => x.rango) || recs.some((x) => x.L.length > 1),
      recs: recs.map((x) => ({partido: x.r.partido, acontecimiento: x.r.acontecimiento, cuota: x.r.cuota, importe: x.r.importe, piernas: x.L}))};
  }

  /* ejemplo fijo (no se guarda): dos combinadas que comparten Boca 1 y una simple con River 2, incompatible con ellas */
  const EJEMPLO = () => [
    {t: 'e1', partido: 'Boca Juniors - River Plate + Racing Club - Independiente', acontecimiento: '1 · 1', cuota: 4, importe: 10, competicion: 'Liga Profesional', piernas: [{id: 'e-br', t: 'Boca Juniors - River Plate', k: 0, p: 0.45}, {id: 'e-ri', t: 'Racing Club - Independiente', k: 0, p: 0.5}]},
    {t: 'e2', partido: 'Boca Juniors - River Plate + Lanús - Vélez', acontecimiento: '1 · X', cuota: 6.5, importe: 10, competicion: 'Liga Profesional', piernas: [{id: 'e-br', t: 'Boca Juniors - River Plate', k: 0, p: 0.45}, {id: 'e-lv', t: 'Lanús - Vélez', k: 1, p: 0.3}]},
    {t: 'e3', partido: 'Boca Juniors - River Plate', acontecimiento: '2', cuota: 3.6, importe: 10, competicion: 'Liga Profesional', piernas: [{id: 'e-br', t: 'Boca Juniors - River Plate', k: 2, p: 0.27}]}
  ];

  /* red: registros a la izquierda, partidos a la derecha; cian = compartido, naranja = incompatible */
  function red(A) {
    const nR = A.n, nP = A.partidos.length, filas = Math.max(nR, nP), H = Math.max(140, 46 * filas + 20), W = 440, xR = 126, xP = 262;
    const yR = (i) => 20 + (H - 40) * (nR === 1 ? 0.5 : i / (nR - 1)), yP = (j) => 20 + (H - 40) * (nP === 1 ? 0.5 : j / (nP - 1));
    const inc = new Set(); A.rel.forEach((r) => r.comunes.forEach((c) => { if (c.tipo === 'incompatible') inc.add(norm(c.partido)); }));
    const corto = (s, k = 22) => (String(s).length > k ? String(s).slice(0, k - 1) + '…' : String(s));
    let ln = '', nd = '';
    A.partidos.forEach((p, j) => {
      const comp = p.regs.length > 1, col = inc.has(norm(p.partido)) ? '#ff9f43' : comp ? '#00e5ff' : '#3b5578';
      p.regs.forEach((i) => { ln += `<path d="M${xR} ${yR(i)} C${(xR + xP) / 2} ${yR(i)} ${(xR + xP) / 2} ${yP(j)} ${xP} ${yP(j)}" fill="none" stroke="${col}" stroke-width="${comp ? 2.4 : 1.4}" opacity="${comp ? 0.9 : 0.55}"${comp ? ' class="pl-glow"' : ''}/>`; });
      const r = 5 + 9 * p.parte;
      nd += `<circle cx="${xP}" cy="${yP(j)}" r="${r}" fill="#0a1426" stroke="${col}" stroke-width="2"/><text x="${xP + r + 6}" y="${yP(j) + 4}" font-size="12" fill="#cfe3ff">${esc(corto(p.partido, 24))}</text><text x="${xP + r + 6}" y="${yP(j) + 17}" font-size="11" fill="#8aa0c2">${pc(p.parte, 0)} ${Lg('de lo pendiente', 'of pending')}</text>`;
    });
    A.recs.forEach((x, i) => {
      nd += `<rect x="${xR - 122}" y="${yR(i) - 16}" width="122" height="32" rx="8" fill="#0f1d33" stroke="#2a4a70"/><text x="${xR - 114}" y="${yR(i) - 2}" font-size="12" fill="#e6f2ff">#${i + 1} ${esc(corto(x.acontecimiento, 12))}</text><text x="${xR - 114}" y="${yR(i) + 11}" font-size="11" fill="#8aa0c2">${pc(A.marg[i])} · ${x.piernas.length} ${x.piernas.length === 1 ? Lg('pierna', 'leg') : Lg('piernas', 'legs')}</text>`;
    });
    return `<svg class="rg-red" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Red de registros y partidos', 'Network of records and matches')}">${ln}${nd}</svg>
      <p class="rg-leg"><span><i style="background:#00e5ff"></i>${Lg('partido compartido', 'shared match')}</span><span><i style="background:#ff9f43"></i>${Lg('incompatibles', 'incompatible')}</span><span><i style="background:#3b5578"></i>${Lg('sin cruce', 'no overlap')}</span><span>${Lg('Tamaño del círculo = parte de la exposición pendiente.', 'Circle size = share of pending exposure.')}</span></p>`;
  }

  function barras(V, et) {
    const mx = Math.max(...V, 1e-9);
    return `<div class="rg-bar">${V.map((v, k) => `<div><span>${et(k)}</span><i><b class="rg-c" style="width:${(100 * v) / mx}%"></b></i><em>${pc(v)}</em></div>`).join('')}</div>`;
  }

  function seccion(b) {
    const BK = AD.banca, ej = !!S.ui.rgEj;
    const R = ej ? EJEMPLO() : (b.reg || []).filter((r) => r.estado === 'pendiente');
    const fm = (x) => (BK && BK.fmtM ? BK.fmtM(x, b) : nf(x, 2));
    const cab = `<section class="pan"><h3>${Lg('Concentración de riesgos', 'Risk concentration')}${ej ? ` <span class="tag">${Lg('EJEMPLO, no se guarda', 'EXAMPLE, not saved')}</span>` : ''}</h3>
      <p class="nota">${Lg('Mira tus registros pendientes: qué partidos comparten, qué se cumple junto, qué es incompatible y qué parte de lo pendiente depende de un solo partido. Es información, no una recomendación.', 'Looks at your pending records: which matches they share, what wins together, what is incompatible and how much of your pending exposure depends on one match. Information, not advice.')}</p>
      <div class="fila-btn"><button class="btn" data-rgej="${ej ? 0 : 1}">${ej ? Lg('Volver a mis registros', 'Back to my records') : Lg('Ver un ejemplo', 'See an example')}</button></div></section>`;
    if (!R.length) return cab + `<section class="pan"><p>${Lg('No tenés registros pendientes. Cuando anotes jugadas sin resultado, acá vas a ver cómo se cruzan.', 'You have no pending records. When you log entries without a result, you will see how they overlap here.')}</p></section>`;
    const A = analizar(R);
    const masDe = R.length > 12 ? `<p class="nota">${Lg('Se analizan los 12 primeros pendientes.', 'The first 12 pending records are analysed.')}</p>` : '';
    const kpi = (t, v, s = '') => `<div class="ak"><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
    const tipoT = {mismo: Lg('Mismo acontecimiento: se cumplen o fallan juntos', 'Same event: they win or lose together'), incompatible: Lg('Incompatibles: no pueden cumplirse los dos', 'Incompatible: both cannot win'), sinmedir: Lg('Mismo partido, otro mercado: dependencia sin medir', 'Same match, other market: unmeasured dependence')};
    const rel = A.rel.length ? `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>${Lg('Registros', 'Records')}</th><th>${Lg('Qué comparten', 'What they share')}</th><th>${Lg('Los dos', 'Both')}</th><th>${Lg('Si fueran independientes', 'If independent')}</th></tr></thead><tbody>
      ${A.rel.map((x) => `<tr><td>#${x.i + 1} · #${x.j + 1}</td><td>${x.comunes.map((c) => `<b>${esc(c.partido)}</b> (${esc(c.a)} / ${esc(c.b)})<br><small>${tipoT[c.tipo]}</small>`).join('<br>')}</td><td><b>${x.rango ? `${pc(x.rango[0])} – ${pc(x.rango[1])}` : pc(x.pConj)}</b>${x.rango ? `<br><small>${Lg('rango posible; con independencia', 'possible range; with independence')} ${pc(x.pConj)}</small>` : ''}</td><td>${pc(x.pIndep)}</td></tr>`).join('')}</tbody></table></div>
      <div class="bk-alerta">${esc(AD.plan && AD.plan.MSG ? AD.plan.MSG.dependencia() : '')}</div>` : `<p class="ok">${Lg('Ningún partido se repite entre tus pendientes.', 'No match repeats across your pending records.')}</p>`;
    const regs = `<div class="tabla-scroll"><table class="tabla"><thead><tr><th>#</th><th>${Lg('Registro', 'Record')}</th><th>${Lg('Probabilidad', 'Probability')}</th><th>${Lg('Importe', 'Amount')}</th></tr></thead><tbody>
      ${A.recs.map((x, i) => `<tr><td>${i + 1}</td><td><b>${esc(x.partido)}</b><br><small>${esc(x.acontecimiento)} · ${Lg('cuota', 'odds')} ${nf(x.cuota, 2)} · ${Lg('fuente', 'source')}: ${x.piernas[0].fuente === 'modelo' ? Lg('modelo AD', 'AD model') : x.piernas[0].fuente === 'tuya' ? Lg('la tuya', 'yours') : Lg('implícita de la cuota (con margen)', 'implied by the odds (with margin)')}${x.piernas.some((l) => l.p == null) ? ' · ' + Lg('combinada sin desglose', 'multiple without breakdown') : ''}</small></td><td><b>${pc(A.marg[i])}</b></td><td>${fm(x.importe)}</td></tr>`).join('')}</tbody></table></div>`;
    const conc = `<div class="rg-bar">${A.partidos.slice(0, 8).map((p) => `<div><span>${esc(p.partido)}</span><i><b style="width:${100 * p.parte}%" class="${p.regs.length > 1 ? 'rg-c' : ''}"></b></i><em>${pc(p.parte, 0)} · ${fm(p.expo)}</em></div>`).join('')}</div>`;
    return cab + masDe + `<section class="pan"><h3>${Lg('Resultado conjunto de lo pendiente', 'Joint outcome of pending records')}</h3>
      <div class="bk-kpis">${kpi(Lg('Pendientes', 'Pending'), A.n, fm(A.total))}${kpi(Lg('Se cumplen todos', 'All win'), pc(A.pTodos))}${kpi(Lg('No se cumple ninguno', 'None win'), pc(A.pNinguno))}${kpi(Lg('Resultado positivo', 'Positive result'), pc(A.pPos))}${kpi(Lg('Aciertan alguno y aun así pierden', 'Some win but still a loss'), pc(A.pAlgunoYNeg))}${kpi(Lg('Rango del resultado', 'Result range'), `${fm(A.peor)} / ${fm(A.mejor)}`)}</div>
      <p class="nota">${A.exacto ? Lg(`Cálculo exacto sobre ${nf(A.escenarios, 0)} combinaciones de resultados.`, `Exact calculation over ${nf(A.escenarios, 0)} outcome combinations.`) : Lg('Demasiadas combinaciones: 20.000 simulaciones.', 'Too many combinations: 20,000 simulations.')} ${Lg('Acertar una combinación no garantiza un resultado económico favorable: depende de cuánto se perdió en las otras.', 'Winning one multiple does not guarantee a favourable overall result: it depends on what was lost on the others.')}</p>
      <h4>${Lg('Cuántos se cumplen', 'How many win')}</h4>${barras(A.dist, (k) => `${k} ${Lg('de', 'of')} ${A.n}`)}</section>
      <section class="pan"><h3>${Lg('Red de dependencias', 'Dependency network')}</h3>${red(A)}</section>
      <section class="pan"><h3>${Lg('Cruces entre registros', 'Overlaps between records')}</h3>${rel}
      ${A.supuesto ? `<p class="nota">${Lg('Donde dice "rango posible" no hay evidencia para medir la relación: la independencia es solo un supuesto, y lo real puede estar en cualquier punto del rango. En un mismo partido nunca se multiplica automáticamente.', 'Where it says "possible range" there is no evidence to measure the relation: independence is only an assumption and the truth can be anywhere in the range. Within a match we never multiply automatically.')}</p>` : ''}</section>
      <section class="pan"><h3>${Lg('Exposición por partido', 'Exposure by match')}</h3>${conc}<p class="nota">${Lg('Parte de lo pendiente que depende de cada partido. Una combinada cuenta entera en cada partido que incluye.', 'Share of pending exposure that depends on each match. A multiple counts in full in every match it includes.')}</p></section>
      <section class="pan"><h3>${Lg('Probabilidad de cada registro', 'Probability of each record')}</h3>${regs}</section>`;
  }

  AD.riesgo = {analizar, piernas, seccion, EJEMPLO, VERSION: 'riesgo v1'};
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-rgej]'); if (!t) return;
    S.ui.rgEj = t.dataset.rgej === '1'; AD.rerender();
  });
})();
