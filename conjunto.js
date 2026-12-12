/* AD JOINT HISTORICAL COMPLIANCE v1 · ¿cuántas veces se cumplieron TODAS las condiciones juntas en partidos reales?
   Orden complementaria N.º 002 (9-dic-2026), puntos 3, 6 y 7, sobre la orden 001 (Research & Historical Compliance V1.0).
   Reutiliza el motor (ADX.prob: grupo, contingencia, muestra, frechet); no duplica cálculos.
   Datos: data/conjunto_partidos.json (herramientas/conjunto_partidos.py), partidos terminados de API-Football con estadísticas
   de los dos equipos. Los partidos sin estadísticas no entran (no se cuentan como 0). Son frecuencias observadas, no pronósticos. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.S) return;
  const {S, esc} = AD;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const nf = (x, d) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(en() ? 'en-GB' : 'es-AR', {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? 's/d' : nf(100 * x, d) + ' %');
  const M = () => AD.prob || {};
  let D = null, est = 'nada';
  function cargar() {
    if (est !== 'nada') return; est = 'cargando';
    fetch('data/conjunto_partidos.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((d) => { D = d; est = d ? 'listo' : 'error'; if (typeof AD.rerender === 'function') AD.rerender(); });
  }
  /* columnas: id, fecha, liga, gl, gv, hl, hv, col, cov, aml, amv, rol, rov */
  const MERC = {
    g: {es: 'Goles del partido', en: 'Match goals', v: (r) => r[3] + r[4], lin: [0.5, 1.5, 2.5, 3.5, 4.5]},
    gl: {es: 'Goles del local', en: 'Home goals', v: (r) => r[3], lin: [0.5, 1.5, 2.5]},
    gv: {es: 'Goles del visitante', en: 'Away goals', v: (r) => r[4], lin: [0.5, 1.5, 2.5]},
    h1: {es: 'Goles del 1.er tiempo', en: '1st-half goals', v: (r) => r[5] + r[6], lin: [0.5, 1.5, 2.5]},
    btts: {es: 'Ambos marcan', en: 'Both teams score', v: (r) => (r[3] > 0 && r[4] > 0 ? 1 : 0), lin: [0.5], si: true},
    co: {es: 'Córners del partido', en: 'Match corners', v: (r) => r[7] + r[8], lin: [5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5]},
    am: {es: 'Amarillas del partido', en: 'Match yellow cards', v: (r) => r[9] + r[10], lin: [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5]},
    ro: {es: 'Expulsiones', en: 'Red cards', v: (r) => r[11] + r[12], lin: [0.5], si: true}
  };
  const VENT = [['todos', Lg('Todos', 'All')], ['365', Lg('Últimos 365 días', 'Last 365 days')], ['n1000', Lg('Últimos 1.000 partidos', 'Last 1,000 matches')], ['n500', Lg('Últimos 500', 'Last 500')], ['n100', Lg('Últimos 100', 'Last 100')], ['n50', Lg('Últimos 50', 'Last 50')], ['n30', Lg('Últimos 30', 'Last 30')], ['n20', Lg('Últimos 20', 'Last 20')], ['n10', Lg('Últimos 10', 'Last 10')], ['n5', Lg('Últimos 5', 'Last 5')], ['fechas', Lg('Entre fechas', 'Custom dates')]];
  const st = () => (S.ui.cj = S.ui.cj || {c: [{m: 'g', d: 'o', l: 0.5}, {m: 'co', d: 'o', l: 6.5}, {m: 'am', d: 'u', l: 7.5}], liga: '*', v: 'todos', eq: '*', lado: '*'});
  const cumple = (r, c) => { const v = MERC[c.m].v(r); return c.d === 'o' ? v > c.l : v < c.l; };
  const txtC = (c) => { const m = MERC[c.m]; if (m.si) return `${Lg(m.es, m.en)}: ${c.d === 'o' ? Lg('sí', 'yes') : 'no'}`; return `${Lg(m.es, m.en)} ${c.d === 'o' ? Lg('más de', 'over') : Lg('menos de', 'under')} ${nf(c.l, 1)}`; };
  function base(u) {
    let P = D.p; if (u.liga !== '*') P = P.filter((r) => String(r[2]) === u.liga);
    if (u.eq && u.eq !== '*') P = P.filter((r) => (u.lado !== 'v' && String(r[13]) === u.eq) || (u.lado !== 'l' && String(r[14]) === u.eq));
    if (u.v === 'fechas') { if (u.desde) P = P.filter((r) => r[1] >= u.desde); if (u.hasta) P = P.filter((r) => r[1] <= u.hasta); }
    else if (u.v === '365') { const lim = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10); P = P.filter((r) => r[1] >= lim); }
    else if (/^n\d+$/.test(u.v)) P = P.slice(-Number(u.v.slice(1)));
    return P;
  }
  let EQ = null;
  /* equipos con al menos 5 partidos en la base, ordenados por nombre: [id, nombre, partidos] */
  function equipos() {
    if (EQ) return EQ; const c = new Map(); D.p.forEach((r) => { [r[13], r[14]].forEach((t) => { if (t != null) c.set(String(t), (c.get(String(t)) || 0) + 1); }); });
    EQ = [...c.entries()].filter(([, n]) => n >= 5).map(([k, n]) => [k, (D.equipos && D.equipos[k]) || k, n]).sort((a, b) => String(a[1]).localeCompare(String(b[1]))); return EQ;
  }
  function calcular() {
    const u = st(), P = base(u), C = u.c, n = P.length, K = C.map(() => 0); let todas = 0;
    const T = [0, 0, 0, 0];   /* contingencia de las dos primeras: ab, a sin b, b sin a, ninguna */
    P.forEach((r) => { const ok = C.map((c) => cumple(r, c)); ok.forEach((x, i) => { if (x) K[i]++; }); if (ok.every(Boolean)) todas++;
      if (C.length >= 2) T[ok[0] && ok[1] ? 0 : ok[0] ? 1 : ok[1] ? 2 : 3]++; });
    const fechas = n ? [P[0][1], P[n - 1][1]] : null;
    return {n, K, todas, G: M().grupo ? M().grupo(n, K, todas) : null, T: C.length >= 2 && M().contingencia ? M().contingencia(...T) : null, Tn: T, fechas, ligas: new Set(P.map((r) => r[2])).size};
  }
  const selC = (c, i) => { const m = MERC[c.m];
    return `<div class="cj-c"><span class="cj-n">${String.fromCharCode(65 + i)}</span>
      <select data-cjm="${i}" aria-label="${Lg('Acontecimiento', 'Event')} ${i + 1}">${Object.entries(MERC).map(([k, x]) => `<option value="${k}"${k === c.m ? ' selected' : ''}>${Lg(x.es, x.en)}</option>`).join('')}</select>
      <select data-cjd="${i}" aria-label="${Lg('Sentido', 'Direction')}">${m.si ? `<option value="o"${c.d === 'o' ? ' selected' : ''}>${Lg('sí', 'yes')}</option><option value="u"${c.d === 'u' ? ' selected' : ''}>no</option>` : `<option value="o"${c.d === 'o' ? ' selected' : ''}>${Lg('más de', 'over')}</option><option value="u"${c.d === 'u' ? ' selected' : ''}>${Lg('menos de', 'under')}</option>`}</select>
      ${m.si ? '' : `<select data-cjl="${i}" aria-label="${Lg('Línea', 'Line')}">${m.lin.map((l) => `<option value="${l}"${l === c.l ? ' selected' : ''}>${nf(l, 1)}</option>`).join('')}</select>`}
      ${st().c.length > 1 ? `<button type="button" class="cj-x" data-cjq="${i}" aria-label="${Lg('Quitar condición', 'Remove condition')}">×</button>` : ''}</div>`; };
  function panel() {
    cargar();
    const h = `<h4 class="cum-h">${Lg('Cumplimiento conjunto: ¿cuántas veces se cumplieron todas juntas?', 'Joint compliance: how often did all of them happen together?')} <span class="tag">${Lg('partidos reales', 'real matches')}</span></h4>`;
    if (est !== 'listo') return h + (est === 'error' ? `<p class="ma-aviso no">${Lg('No se pudo leer la base de partidos. No se muestran números.', 'Could not read the match base.')}</p>` : `<p class="sub" role="status">${Lg('Cargando partidos…', 'Loading matches…')}</p>`);
    const u = st(); u.eq = u.eq || '*'; u.lado = u.lado || '*'; const R = calcular(), G = R.G, ligas = Object.entries(D.ligas || {}).filter(([k]) => D.p.some((r) => String(r[2]) === k)).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    const filtros = `<div class="cj-f"><label>${Lg('Competición', 'Competition')} <select data-cjliga><option value="*">${Lg('Todas', 'All')}</option>${ligas.map(([k, v]) => `<option value="${k}"${k === u.liga ? ' selected' : ''}>${esc(v || k)}</option>`).join('')}</select></label>
      <label>${Lg('Equipo', 'Team')} <select data-cjeq><option value="*">${Lg('Todos', 'All')}</option>${equipos().map(([k, v, c]) => `<option value="${k}"${k === u.eq ? ' selected' : ''}>${esc(v)} (${c})</option>`).join('')}</select></label>
      ${u.eq !== '*' ? `<label>${Lg('Condición', 'Venue')} <select data-cjlado>${[['*', Lg('Local y visitante', 'Home and away')], ['l', Lg('Solo de local', 'Home only')], ['v', Lg('Solo de visitante', 'Away only')]].map(([k, l]) => `<option value="${k}"${k === u.lado ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
      <label>${Lg('Período', 'Period')} <select data-cjv>${VENT.map(([k, l]) => `<option value="${k}"${k === u.v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      ${u.v === 'fechas' ? `<label>${Lg('Desde', 'From')} <input type="date" data-cjdesde value="${esc(u.desde || '')}" min="${esc(D.p[0][1])}" max="${esc(D.p[D.p.length - 1][1])}"></label><label>${Lg('Hasta', 'To')} <input type="date" data-cjhasta value="${esc(u.hasta || '')}" min="${esc(D.p[0][1])}" max="${esc(D.p[D.p.length - 1][1])}"></label>` : ''}</div>`;
    const conds = `<div class="cj-cs">${u.c.map(selC).join('')}${u.c.length < 3 ? `<button type="button" class="btn cj-add" data-cjadd="1">+ ${Lg('Agregar condición', 'Add condition')}</button>` : ''}</div>`;
    if (!G) return `<section class="cj">${h}${filtros}${conds}<p class="ma-aviso no">${Lg('No hay partidos con estos filtros: no se puede medir.', 'No matches with these filters.')}</p></section>`;
    const ind = u.c.map((c, i) => `<li><span class="cj-n">${String.fromCharCode(65 + i)}</span>${esc(txtC(c))}<b>${pc(G.individuales[i])}</b><small>${nf(R.K[i], 0)} ${Lg('de', 'of')} ${nf(R.n, 0)}</small></li>`).join('');
    const multi = u.c.length > 1;
    const res = `<ul class="cj-i">${ind}</ul>
      <div class="cum-k cj-k"><div class="cy"><span>${multi ? Lg('Todas juntas (observado)', 'All together (observed)') : Lg('Se cumplió', 'Happened')}</span><b>${pc(G.conjunta)}</b><small>${nf(G.cumplidos, 0)} ${Lg('de', 'of')} ${nf(R.n, 0)} · ${Lg('IC 95 %', '95% CI')} ${pc(G.ic && G.ic[0])}–${pc(G.ic && G.ic[1])}</small></div>
        <div><span>${Lg('No se cumplió', 'Did not happen')}</span><b>${pc(G.incumple)}</b><small>${nf(G.no, 0)} ${Lg('partidos', 'matches')}</small></div>
        ${multi ? `<div><span>${Lg('Si fueran independientes', 'If independent')}</span><b>${pc(G.independiente)}</b><small>${Lg('diferencia', 'gap')} ${(G.conjunta - G.independiente >= 0 ? '+' : '−') + nf(Math.abs(100 * (G.conjunta - G.independiente)), 1)} pp</small></div>
        <div><span>${Lg('Rango posible (Fréchet)', 'Possible range (Fréchet)')}</span><b>${pc(G.frechet[0], 0)}–${pc(G.frechet[1], 0)}</b><small>${Lg('límite matemático, no es un intervalo de confianza', 'mathematical bound, not a confidence interval')}</small></div>` : ''}</div>
      ${multi ? `<p class="nota">${Lg(`Promedio de las condiciones por separado: ${pc(G.promedio_descriptivo)}. Es solo descriptivo: la probabilidad de que se cumplan todas es la de arriba (${pc(G.conjunta)}), nunca el promedio.`, `Average of the separate conditions: ${pc(G.promedio_descriptivo)}. Descriptive only: the joint figure is the one above.`)}</p>` : ''}`;
    const T = R.T, tc = T && u.c.length >= 2 ? `<details class="cv-g cum-d"><summary>${Lg('Tabla de contingencia de A y B (nivel profesional)', 'Contingency table of A and B (pro level)')}</summary>
      <div class="tabla-scroll"><table class="cv-t cj-t"><thead><tr><th></th><th>${Lg('B se cumplió', 'B happened')}</th><th>${Lg('B no', 'B did not')}</th><th>Total</th></tr></thead><tbody>
        <tr><th>${Lg('A se cumplió', 'A happened')}</th><td>${nf(R.Tn[0], 0)}</td><td>${nf(R.Tn[1], 0)}</td><td>${nf(R.Tn[0] + R.Tn[1], 0)}</td></tr>
        <tr><th>${Lg('A no', 'A did not')}</th><td>${nf(R.Tn[2], 0)}</td><td>${nf(R.Tn[3], 0)}</td><td>${nf(R.Tn[2] + R.Tn[3], 0)}</td></tr></tbody></table></div>
      <ul class="cum-l"><li>P(A) ${pc(T.pA)} · P(B) ${pc(T.pB)} · P(A ${Lg('y', 'and')} B) ${pc(T.pAB)}</li>
        <li>P(B ${Lg('dado', 'given')} A) = <b>${pc(T.pBdadoA, 2)}</b> · P(A ${Lg('dado', 'given')} B) = ${pc(T.pAdadoB, 2)}</li>
        <li>${Lg('Fórmula', 'Formula')}: P(A ${Lg('y', 'and')} B) = P(A) × P(B ${Lg('dado', 'given')} A) = ${pc(T.pA)} × ${pc(T.pBdadoA)} = ${pc(T.pAB)}</li>
        <li>Lift ${nf(T.lift, 2)} · phi ${nf(T.phi, 3)} · odds ratio ${nf(T.or, 2)} (${Lg('IC 95 %', '95% CI')} ${nf(T.orIC[0], 2)}–${nf(T.orIC[1], 2)}) · ${Lg('información mutua', 'mutual information')} ${nf(T.mi, 4)} bits${T.haldane ? ` · ${Lg('con corrección de Haldane (hay una celda en 0)', 'Haldane correction (a zero cell)')}` : ''}</li></ul>
      <p class="nota">${Lg('Lift 1 y phi 0 = no se relacionan. Un odds ratio cuyo intervalo incluye 1 no muestra relación clara. Que dos cosas pasen juntas más seguido no prueba que una cause la otra.', 'Lift 1 and phi 0 = unrelated. An odds-ratio interval including 1 shows no clear link. Association is not causation.')}${T.chica ? ' ' + Lg('Muestra chica o alguna celda con menos de 5 partidos: tomalo como orientación.', 'Small sample or a cell under 5: take it as a guide only.') : ''}</p></details>` : '';
    const eqN = u.eq !== '*' ? ((D.equipos && D.equipos[u.eq]) || u.eq) : null, eqTx = eqN ? `<b>${esc(eqN)}</b>${u.lado === 'l' ? Lg(' de local', ' at home') : u.lado === 'v' ? Lg(' de visitante', ' away') : ''}: ` : '';
    const pie = `<p class="nota">${eqTx}${Lg(`Coincidencia exacta: las mismas condiciones en ${nf(R.n, 0)} partidos terminados (${esc(R.fechas[0])} a ${esc(R.fechas[1])}, ${nf(R.ligas, 0)} ${R.ligas === 1 ? 'competición' : 'competiciones'}). Fuente: ${esc(D.fuente)}. Quedan afuera ${nf(D.descartados_sin_stats, 0)} partidos sin estadísticas. Es lo que pasó, no un pronóstico: la probabilidad del próximo partido la da el modelo.`, `Exact match: the same conditions over ${nf(R.n, 0)} finished matches (${esc(R.fechas[0])} to ${esc(R.fechas[1])}). Source: ${esc(D.fuente)}. This is what happened, not a forecast.`)}${G.chica || R.n < 50 ? ' <b>' + Lg('Muestra chica (menos de 50 partidos): el número puede moverse mucho.', 'Small sample: the figure can move a lot.') + '</b>' : ''}</p>`;
    return `<section class="cj">${h}<p class="sub">${Lg('Elegí hasta tres condiciones. Se cuentan los partidos reales en los que se cumplió cada una y en los que se cumplieron todas a la vez.', 'Pick up to three conditions. We count real matches where each one happened and where all happened at once.')}</p>${filtros}${conds}${res}${tc}${pie}</section>`;
  }
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset) return; const d = el.dataset, u = st();
    if (d.cjm != null) { const c = u.c[Number(d.cjm)], m = MERC[el.value]; c.m = el.value; c.l = m.lin[Math.min(m.lin.length - 1, Math.floor(m.lin.length / 2))]; if (m.si) c.l = 0.5; }
    else if (d.cjd != null) u.c[Number(d.cjd)].d = el.value;
    else if (d.cjl != null) u.c[Number(d.cjl)].l = Number(el.value);
    else if (d.cjliga != null) u.liga = el.value;
    else if (d.cjv != null) u.v = el.value;
    else if (d.cjeq != null) { u.eq = el.value; if (el.value === '*') u.lado = '*'; }
    else if (d.cjlado != null) u.lado = el.value;
    else if (d.cjdesde != null) u.desde = el.value;
    else if (d.cjhasta != null) u.hasta = el.value;
    else return;
    AD.rerender();
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-cjadd],[data-cjq]'); if (!t) return; const u = st();
    if (t.dataset.cjadd && u.c.length < 3) u.c.push({m: 'btts', d: 'o', l: 0.5});
    else if (t.dataset.cjq != null && u.c.length > 1) u.c.splice(Number(t.dataset.cjq), 1);
    AD.rerender();
  });
  const css = document.createElement('style');
  css.textContent = '.cj{margin-top:14px}.cj-f,.cj-cs{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.cj-f label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#9fb3d4;flex:1 1 140px}.cj-c{display:grid;grid-template-columns:26px 1fr 1fr 44px;gap:6px;align-items:center;width:100%;background:#0f1c33;border:1px solid #1d3050;border-radius:10px;padding:6px}.cj-f input{min-height:44px;border-radius:8px;background:#0a1426;color:#e6eefc;border:1px solid #2a3d5c;padding:0 8px;max-width:100%;color-scheme:dark}.cj-c select,.cj-f select{min-height:44px;border-radius:8px;background:#0a1426;color:#e6eefc;border:1px solid #2a3d5c;padding:0 8px;max-width:100%}.cj-c select{width:100%;min-width:0}.cj-c select[data-cjm]{grid-column:2/4;grid-row:1}.cj-c .cj-x{grid-column:4;grid-row:1}.cj-c select[data-cjd]{grid-column:2}.cj-c select[data-cjl]{grid-column:3}.cj-n{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;border-radius:50%;background:#00e5ff22;color:#33EBFF;font-weight:700;font-size:13px}.cj-x{min-width:44px;min-height:44px;border-radius:8px;border:1px solid #2a3d5c;background:#0a1426;color:#fca5a5;font-size:18px;cursor:pointer}.cj-add{min-height:44px}.cj-i{list-style:none;padding:0;margin:8px 0;display:grid;gap:6px}.cj-i li{display:grid;grid-template-columns:auto 1fr auto;gap:2px 8px;align-items:center;font-size:13px}.cj-i li b{color:#fff}.cj-i li small{grid-column:2/-1;color:#8aa0c2}.cj-t td,.cj-t th{text-align:center;white-space:nowrap}';
  document.head.appendChild(css);
  /* últimos n partidos (con estadísticas) de un equipo por su id de football-data, antes de 'hasta', el más reciente primero.
     Devuelve null mientras la base carga y [] si el equipo no está en la base. yo = true cuando ese equipo fue local. */
  function deEquipo(fd, hasta, n = 100) {
    if (est !== 'listo') { cargar(); return null; }
    const af = D.fd2af && D.fd2af[String(fd)]; if (af == null) return [];
    const h = String(hasta || '9999').slice(0, 10), o = [];
    for (let i = D.p.length - 1; i >= 0 && o.length < n; i--) { const r = D.p[i]; if (r[1] >= h || (r[13] !== af && r[14] !== af)) continue;
      o.push({yo: r[13] === af, gl: r[3], gv: r[4], hl: r[5], hv: r[6], col: r[7], cov: r[8], aml: r[9], amv: r[10], f: r[1]}); }
    return o;
  }
  /* partidos de la misma competición en los 365 días anteriores (referencia de la liga, orden 006 punto 12: las ventanas cortas por equipo
     se equivocan más que el promedio de la liga). Mismo formato que deEquipo, mirado desde el local (yo = true). null si carga, [] si no hay datos. */
  const FD2AF = {PL: 39, PD: 140, SA: 135, BL1: 78, FL1: 61, CL: 2, BSA: 71, EL: 3, ASL: 128};
  function deLiga(comp, hasta) {
    if (est !== 'listo') { cargar(); return null; }
    const lg = FD2AF[String(comp)]; if (lg == null) return [];
    const h = String(hasta || '9999').slice(0, 10), d0 = new Date(new Date(h).getTime() - 365 * 864e5).toISOString().slice(0, 10), o = [];
    for (let i = D.p.length - 1; i >= 0; i--) { const r = D.p[i]; if (r[1] >= h) continue; if (r[1] < d0) break; if (r[2] !== lg) continue;
      o.push({yo: true, gl: r[3], gv: r[4], hl: r[5], hv: r[6], col: r[7], cov: r[8], aml: r[9], amv: r[10], f: r[1]}); }
    return o;
  }
  AD.conjuntoHist = {panel, calcular, cargar, deEquipo, deLiga, crudo: () => (est === 'listo' ? D : (cargar(), null)), MERC, VERSION: 'AD Joint Historical Compliance v1'};
})();
