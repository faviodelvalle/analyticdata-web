/* NIVEL DEL FAN POR MÉRITO · AD Analytics (camino al 100 %, A3; Plan Maestro v2, D3, M1 y M2; 2026-12-04)
   Agrega al principio de #logros el nivel del FAN y una tabla de calibración, calculados con el registro único
   (ad_registro, registro.js). La métrica es la ventaja sobre el modelo, con su rango al 95 %: no premia volumen
   ni elegir favoritos. Práctica local: sin cuentas no hay niveles oficiales ni rankings. Criterios en borrador. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V || !A.prob || !A.gana || typeof A.V.logros !== 'function') return;
  const {S, V, esc} = A;
  const nf = (x, d) => (x == null || !isFinite(x) ? '—' : x.toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pts = (x) => (x == null || !isFinite(x) ? '—' : (x > 0 ? '+' : '') + nf(100 * x, 1) + ' pts');
  const pct = (x) => (x == null || !isFinite(x) ? '—' : nf(100 * x, 1) + ' %');
  /* [nombre, mínimo de pronósticos evaluados, condición sobre la ventaja] */
  const NIVELES = [
    ['Observador', 0, () => true, 'Menos de 30 pronósticos evaluados: todavía no se puede medir.'],
    ['Analista', 30, () => true, '30 pronósticos evaluados o más.'],
    ['Analista consistente', 100, (s) => s.vm >= 0, '100 o más y ventaja sobre el modelo igual o mayor a cero.'],
    ['Analista con ventaja', 200, (s) => s.lo > 0, '200 o más y el rango al 95 % de la ventaja queda entero por encima de cero.'],
    ['Analista experto', 500, (s) => s.lo > 0.02, '500 o más y el rango al 95 % queda por encima de +2 pts.']
  ];
  const BINS = [[0, 0.4, 'Menos de 40 %'], [0.4, 0.55, '40 a 55 %'], [0.55, 0.7, '55 a 70 %'], [0.7, 1.01, '70 % o más']];

  function medir() {
    const R = A.registro && A.registro.leer ? A.registro.leer() : [];
    const vistos = new Set(), L = [];
    for (const e of R) {
      if (e.id == null) continue;
      const p = S.byId && S.byId.get(+e.id);
      if (!p || !(p.st === 'FINISHED' && p.gl != null) || !p.m) continue;
      const k = e.id + '|' + e.sel + '|' + e.origen + '|' + e.creado; if (vistos.has(k)) continue; vistos.add(k);
      const q = A.prob(p, e.sel); const g = A.gana(e.sel, p); if (q == null || g === undefined) continue;
      L.push([g ? 1 : 0, q]);
    }
    const n = L.length;
    if (!n) return {n: 0, bins: []};
    let k = 0, sq = 0, v = 0;
    for (const [g, q] of L) { k += g; sq += q; v += q * (1 - q); }
    const vm = (k - sq) / n, se = Math.sqrt(v) / n;
    const bins = BINS.map(([a, b, t]) => { const X = L.filter(([, q]) => q >= a && q < b), m = X.length; return {t, m, ac: m ? X.reduce((s, x) => s + x[0], 0) / m : null, es: m ? X.reduce((s, x) => s + x[1], 0) / m : null}; });
    return {n, ac: k / n, es: sq / n, vm, lo: vm - 1.96 * se, hi: vm + 1.96 * se, bins};
  }

  function seccion() {
    const s = medir();
    let iN = 0; NIVELES.forEach(([, min, ok], i) => { if (s.n >= min && ok(s)) iN = i; });
    const sig = NIVELES[iN + 1];
    return `<section class="pan" style="margin:12px 0" id="nivel-fan"><h2 style="margin-top:0">Tu nivel: ${esc(NIVELES[iN][0])} <span class="tag">práctica</span></h2>
  <div class="akg"><div class="ak"><span>Pronósticos evaluados</span><b>${s.n}</b><small>del registro único</small></div>
  <div class="ak"><span>Ventaja sobre el modelo</span><b>${s.n ? pts(s.vm) : '—'}</b><small>${s.n >= 30 ? `rango 95 %: ${pts(s.lo)} a ${pts(s.hi)}` : 'hace falta más muestra'}</small></div>
  <div class="ak"><span>Aciertos</span><b>${s.n ? pct(s.ac) : '—'}</b><small>el modelo esperaba ${s.n ? pct(s.es) : '—'}</small></div></div>
  <p class="sub" style="margin-top:8px">${sig ? `Próximo nivel, <b>${esc(sig[0])}</b>: ${esc(sig[3])}` : 'Llegaste al nivel más alto de la práctica.'}</p>
  ${s.n ? `<h3 style="margin:12px 0 6px">Calibración: tus aciertos según lo que esperaba el modelo</h3><div class="scroll"><table class="t stack"><thead><tr><th style="text-align:left">Probabilidad del modelo para tu elección</th><th>Pronósticos</th><th>Tus aciertos</th><th>El modelo esperaba</th><th>Diferencia</th></tr></thead><tbody>
  ${s.bins.map((b) => `<tr><td style="text-align:left">${b.t}</td><td>${b.m}</td><td>${pct(b.ac)}</td><td>${pct(b.es)}</td><td>${b.m ? pts(b.ac - b.es) : '—'}</td></tr>`).join('')}</tbody></table></div>
  <p class="nota">Si acertás más que lo esperado en un rango, ahí le ganás al modelo. Con menos de 30 pronósticos en una fila, la diferencia todavía es mayormente azar.</p>` : '<p class="sub">Guardá pronósticos o revelá una jugada a ciegas para empezar a medir.</p>'}
  <details class="om"><summary>Cómo se sube de nivel</summary><ul style="margin:6px 0 0 18px;line-height:1.5">${NIVELES.map(([t, , , d]) => `<li><b>${t}:</b> ${d}</li>`).join('')}</ul>
  <p class="sub">Los niveles miden la ventaja sobre el modelo (decisión D3), no la cantidad de aciertos: copiar al favorito no sube de nivel. Criterios en borrador; los niveles oficiales llegan con las cuentas.</p></details></section>`;
  }

  const vL = V.logros;
  V.logros = (...a) => { const h = vL(...a); let s = ''; try { s = seccion(); } catch (e) { s = ''; } return h.replace('<h2>Reconocimientos</h2>', s + '<h2>Reconocimientos</h2>'); };
  window.ADX = Object.assign(window.ADX, {nivelFan: medir});
})();
