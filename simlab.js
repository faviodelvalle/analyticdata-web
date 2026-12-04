/* SIMULADOR · P3 de la orden de corrección de FAVIO (2026-12-04), punto 14:
   "Se suman backtesting, hipótesis, escenarios, comparación de modelos, variabilidad, temporadas y exportación.
    Sin información posterior a cada predicción. Desde un partido se puede enviar al Simulador."
   Laboratorio de modelos arriba del Simulador. Usa solo partidos posteriores al corte de entrenamiento del v2
   (2025-07-01): así ningún modelo "vio" el resultado que se está evaluando. Todo en %, nunca cuotas. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.V || !AD.V.simulador || !AD.CP || !AD.S) return;
  const {V, S, esc} = AD, {nf, comp, fin, nom} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const CORTE = '2025-07-01';
  const prev = V.simulador;
  const st = () => (S.ui.lab ||= {c: 'todas', t: 'todas', fav: 0});

  const res = (p) => (p.gl > p.gv ? 0 : p.gl === p.gv ? 1 : 2);
  const brier = (P, o) => P.reduce((s, q, k) => s + (q - (k === o ? 1 : 0)) ** 2, 0);
  const ll = (P, o) => -Math.log(Math.max(P[o], 1e-9));

  /* frecuencias de local / empate / visita por liga, solo con partidos ANTERIORES al corte (modelo de base) */
  let BASE = null;
  function base() {
    if (BASE) return BASE;
    const c = {};
    for (const p of S.P) { if (!fin(p) || p.f >= CORTE || p.gl == null) continue; const x = c[p.c] ||= [0, 0, 0]; x[res(p)]++; }
    BASE = {}; for (const k in c) { const n = c[k][0] + c[k][1] + c[k][2]; BASE[k] = c[k].map((v) => v / n); }
    return BASE;
  }

  function muestra(f) {
    return S.P.filter((p) => fin(p) && p.gl != null && p.f >= CORTE && p.m && Array.isArray(p.m.e) && Array.isArray(p.m.pois)
      && (f.c === 'todas' || p.c === f.c) && (f.t === 'todas' || String(p.t) === String(f.t))
      && (!f.fav || Math.max(p.m.p1, p.m.p2) >= f.fav / 100));
  }

  const MODELOS = () => [
    ['pois', Lg('Poisson simple (anterior)', 'Simple Poisson (previous)'), (p) => p.m.pois],
    ['v2', Lg('v2 (vigente en la web)', 'v2 (current on the site)'), (p) => p.m.e],
    ['liga', Lg('Base: frecuencia de la liga', 'Baseline: league frequency'), (p) => base()[p.c] || [1 / 3, 1 / 3, 1 / 3]],
    ['azar', Lg('Base: azar (1/3 cada uno)', 'Baseline: random (1/3 each)'), () => [1 / 3, 1 / 3, 1 / 3]]];

  /* semilla fija: el mismo filtro da siempre el mismo intervalo */
  function rnd(seed) { let s = seed | 0; return () => { s = s + 0x6D2B79F5 | 0; let r = Math.imul(s ^ s >>> 15, 1 | s); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }

  function evaluar(L) {
    const M = MODELOS(), n = L.length, o = L.map(res);
    const B = M.map(([, , fn]) => L.map((p, i) => brier(fn(p), o[i])));
    const out = M.map(([k, nombre, fn], j) => {
      const b = B[j].reduce((s, x) => s + x, 0) / n, l = L.reduce((s, p, i) => s + ll(fn(p), o[i]), 0) / n;
      const ac = L.reduce((s, p, i) => { const P = fn(p); return s + (P.indexOf(Math.max(...P)) === o[i] ? 1 : 0); }, 0) / n;
      return {k, nombre, brier: b, logloss: l, acierto: ac};
    });
    /* variabilidad: IC 95 % de la diferencia de Brier v2 − Poisson, con 300 remuestreos */
    const r = rnd(20261204 + n), d = B[1].map((x, i) => x - B[0][i]), bs = [];
    for (let s = 0; s < 300; s++) { let t = 0; for (let i = 0; i < n; i++) t += d[Math.floor(r() * n)]; bs.push(t / n); }
    bs.sort((a, b) => a - b);
    return {n, modelos: out, dif: d.reduce((s, x) => s + x, 0) / n, ic: [bs[7], bs[292]]};
  }

  /* escenario: partidos parecidos a uno dado (misma liga si alcanza; probabilidad del local ±5 puntos) */
  function parecidos(p) {
    if (!p || !p.m) return null;
    const todos = S.P.filter((q) => fin(q) && q.gl != null && q.f >= CORTE && q.id !== p.id && q.m && q.m.p1 != null && Math.abs(q.m.p1 - p.m.p1) <= 0.05 && Math.abs(q.m.p2 - p.m.p2) <= 0.05);
    const liga = todos.filter((q) => q.c === p.c), L = liga.length >= 30 ? liga : todos;
    if (L.length < 30) return {n: L.length};
    const c = [0, 0, 0]; for (const q of L) c[res(q)]++;
    return {n: L.length, misma: L === liga, real: c.map((x) => x / L.length), pred: [0, 1, 2].map((k) => L.reduce((s, q) => s + [q.m.p1, q.m.px, q.m.p2][k], 0) / L.length)};
  }

  function csv(L) {
    const M = MODELOS().slice(0, 2), cab = ['id', 'fecha', 'competicion', 'temporada', 'local', 'visitante', 'goles_local', 'goles_visitante', 'resultado', ...M.flatMap(([k]) => [k + '_1', k + '_X', k + '_2'])];
    const fil = L.map((p) => [p.id, p.f, p.c, p.t, (S.E[p.l] || {}).n || p.l, (S.E[p.v] || {}).n || p.v, p.gl, p.gv, ['1', 'X', '2'][res(p)], ...M.flatMap(([, , fn]) => fn(p).map((x) => x.toFixed(4)))]);
    return [cab, ...fil].map((r) => r.map((x) => { const s = String(x); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
  }

  function lab(arg) {
    const f = st(), L = muestra(f);
    const comps = [...new Set(S.P.filter((p) => p.f >= CORTE && p.m && Array.isArray(p.m.e)).map((p) => p.c))];
    const temps = [...new Set(S.P.filter((p) => p.f >= CORTE && p.m && Array.isArray(p.m.e)).map((p) => p.t))].sort();
    const pid = /^\d+$/.test(String(arg || '')) ? Number(arg) : null, pp = pid ? S.byId.get(pid) : null;
    const sel = (k, v, t) => `<option value="${esc(String(v))}" ${String(f[k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`;
    let cuerpo;
    if (L.length < 50) cuerpo = `<p class="nota">${Lg(`Solo ${L.length} partidos con ese filtro: hacen falta al menos 50 para comparar con algo de seguridad.`, `Only ${L.length} matches with this filter: at least 50 are needed for a meaningful comparison.`)}</p>`;
    else {
      const E = evaluar(L), mejor = E.modelos.reduce((a, b) => (b.brier < a.brier ? b : a));
      const porT = temps.map((t) => { const x = L.filter((p) => p.t === t); return x.length >= 50 ? [t, evaluar(x)] : null; }).filter(Boolean);
      const sig = E.ic[1] < 0 ? Lg('el v2 es mejor y la diferencia es significativa', 'v2 is better and the difference is significant') : E.ic[0] > 0 ? Lg('el Poisson es mejor y la diferencia es significativa', 'Poisson is better and the difference is significant') : Lg('la diferencia no es significativa con esta muestra', 'the difference is not significant with this sample');
      cuerpo = `<div class="scroll"><table class="t mini sl-t"><thead><tr><th style="text-align:left">${Lg('Modelo', 'Model')}</th><th>Brier</th><th>Log loss</th><th>${Lg('Acierto', 'Hit rate')}</th></tr></thead><tbody>
        ${E.modelos.map((m) => `<tr${m === mejor ? ' class="sl-mejor"' : ''}><th scope="row" style="text-align:left">${m.nombre}</th><td>${nf(m.brier, 4)}</td><td>${nf(m.logloss, 4)}</td><td>${nf(100 * m.acierto, 1)}%</td></tr>`).join('')}</tbody></table></div>
        <p class="nota">${Lg(`${E.n.toLocaleString('es-AR')} partidos. Brier: 0 es perfecto y 0,667 es azar (menos es mejor). Variabilidad: v2 − Poisson = ${nf(E.dif, 4)}, IC 95 % [${nf(E.ic[0], 4)}; ${nf(E.ic[1], 4)}] con 300 remuestreos: ${sig}.`, `${E.n.toLocaleString('en-GB')} matches. Brier: 0 is perfect, 0.667 is random (lower is better). Variability: v2 − Poisson = ${nf(E.dif, 4)}, 95% CI [${nf(E.ic[0], 4)}; ${nf(E.ic[1], 4)}] from 300 resamples: ${sig}.`)}</p>
        ${porT.length > 1 ? `<h4 style="margin:12px 0 4px">${Lg('Por temporada', 'By season')}</h4><div class="scroll"><table class="t mini sl-t"><thead><tr><th style="text-align:left">${Lg('Temporada', 'Season')}</th><th>${Lg('Partidos', 'Matches')}</th>${E.modelos.slice(0, 3).map((m) => `<th>${m.nombre}</th>`).join('')}</tr></thead><tbody>
          ${porT.map(([t, e]) => `<tr><th scope="row" style="text-align:left">${t}</th><td>${e.n}</td>${e.modelos.slice(0, 3).map((m) => `<td>${nf(m.brier, 4)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="nota">${Lg('Brier por temporada (menos es mejor).', 'Brier by season (lower is better).')}</p>` : ''}
        <div class="fila-btn" style="margin-top:8px"><button class="btn" data-labcsv="1">${Lg('Exportar estos partidos (CSV)', 'Export these matches (CSV)')}</button></div>`;
    }
    let esc2 = '';
    if (pp) {
      const X = parecidos(pp);
      esc2 = `<section class="pan sl-esc"><h3>${Lg('Escenario de este partido', 'Scenario for this match')}: ${nom(pp.l)} – ${nom(pp.v)}</h3>
        ${pp.m ? `<p>${Lg('Modelo vigente', 'Current model')}: <b>${[pp.m.p1, pp.m.px, pp.m.p2].map((x) => nf(100 * x, 0) + '%').join(' · ')}</b>${Array.isArray(pp.m.pois) ? ` · Poisson: <b>${pp.m.pois.map((x) => nf(100 * x, 0) + '%').join(' · ')}</b>` : ''}</p>` : `<p class="nota">${Lg('Este partido no tiene modelo.', 'This match has no model.')}</p>`}
        ${X && X.real ? `<p>${Lg(`Hipótesis: ¿el modelo acierta en partidos parecidos? En ${X.n} partidos ${X.misma ? 'de la misma liga' : 'de todas las ligas'} con probabilidades parecidas (±5 puntos), el modelo dio en promedio ${X.pred.map((x) => nf(100 * x, 0) + '%').join(' · ')} y pasó ${X.real.map((x) => nf(100 * x, 0) + '%').join(' · ')}.`, `Hypothesis: is the model right in similar matches? In ${X.n} ${X.misma ? 'same-league' : 'all-league'} matches with similar probabilities (±5 points), the model averaged ${X.pred.map((x) => nf(100 * x, 0) + '%').join(' · ')} and the outcome was ${X.real.map((x) => nf(100 * x, 0) + '%').join(' · ')}.`)}</p>` : `<p class="nota">${Lg('Menos de 30 partidos parecidos: no alcanza para comparar.', 'Fewer than 30 similar matches: not enough to compare.')}</p>`}
        <div class="fila-btn"><a class="btn" href="#partido-${pp.id}">${Lg('Volver al partido', 'Back to the match')}</a><button class="btn" data-simpartido="${pp.id}">${Lg('Jugarlo a ciegas', 'Play it blind')}</button></div></section>`;
    }
    return `${esc2}<section class="pan sl-lab"><h2 style="margin-top:0">${Lg('Laboratorio de modelos (backtesting)', 'Model lab (backtesting)')}</h2>
      <p class="sub">${Lg(`Comparamos los modelos con partidos jugados desde el ${CORTE.split('-').reverse().join('/')}, que ninguno usó para entrenar. Cada probabilidad se calculó solo con partidos anteriores.`, `We compare the models on matches played since ${CORTE}, which none of them used for training. Each probability used only earlier matches.`)}</p>
      <div class="sl-f">
        <label>${Lg('Competición', 'Competition')}<select data-labf="c">${sel('c', 'todas', Lg('Todas', 'All'))}${comps.map((c) => sel('c', c, comp(c).n)).join('')}</select></label>
        <label>${Lg('Temporada', 'Season')}<select data-labf="t">${sel('t', 'todas', Lg('Todas', 'All'))}${temps.map((t) => sel('t', t, t)).join('')}</select></label>
        <label>${Lg('Favorito con al menos', 'Favourite with at least')}<select data-labf="fav">${[0, 50, 60, 70].map((v) => sel('fav', v, v ? v + '%' : Lg('Cualquiera', 'Any'))).join('')}</select></label>
      </div>${cuerpo}</section>`;
  }

  V.simulador = (...a) => lab(a[0]) + prev(...a);

  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.dataset || !t.dataset.labf) return;
    const f = st(); f[t.dataset.labf] = t.dataset.labf === 'fav' ? Number(t.value) : t.value; AD.rerender();
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-labcsv]'); if (!t) return;
    const b = new Blob(['﻿' + csv(muestra(st()))], {type: 'text/csv;charset=utf-8'}), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = 'analyticdata_backtesting.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  });
})();
