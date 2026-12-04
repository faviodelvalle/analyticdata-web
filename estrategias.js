/* STRATEGY LAB · AD Analytics (camino al 100 %, A2; Plan Maestro v2, Fase 3; 2026-12-04)
   Ruta #estrategias. El usuario arma una regla (liga, mercado y rango de probabilidad del modelo) y ve cómo le habría
   ido en los partidos ya jugados, separado en entrenamiento (antes del 01/07/2025) y validación (desde esa fecha),
   con la métrica principal aprobada (D3): ventaja sobre el modelo, y la ventaja sobre la frecuencia de la liga.
   Sin cuotas reales conectadas, no calcula ganancias. Las estrategias se guardan en este navegador (S.cfg.estrategias). */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V || !A.prob || !A.gana) return;
  const {S, V, esc} = A;
  const CORTE = '2025-07-01';
  const MK = [['1', 'Gana el local'], ['X', 'Empate'], ['2', 'Gana el visitante'], ['1X', 'Local o empate (1X)'], ['X2', 'Empate o visitante (X2)'], ['12', 'Gana alguno (12)'],
    ['O25', 'Más de 2,5 goles'], ['U25', 'Menos de 2,5 goles'], ['BTS', 'Ambos marcan: sí'], ['BTN', 'Ambos marcan: no']];
  const MKN = Object.fromEntries(MK);
  const MIN_N = 30;
  const nf = (x, d) => (x == null || !isFinite(x) ? '—' : x.toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pct = (x) => (x == null || !isFinite(x) ? '—' : nf(100 * x, 1) + ' %');
  const pts = (x) => (x == null || !isFinite(x) ? '—' : (x > 0 ? '+' : '') + nf(100 * x, 1) + ' pts');
  const wilson = (k, n) => { if (!n) return null; const z = 1.96, ph = k / n, d = 1 + z * z / n; return (ph + z * z / (2 * n) - z * Math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n))) / d; };
  const est = () => (S.ui.est ||= {c: '', mk: '1', min: 50, max: 100});

  let base = null;
  function frecuencias() {
    if (base && base.n === S.P.length) return base.f;
    const f = {};
    for (const p of S.P) { if (!(p.st === 'FINISHED' && p.gl != null)) continue; const o = (f[p.c] ||= {n: 0}); o.n++; for (const [k] of MK) o[k] = (o[k] || 0) + (A.gana(k, p) ? 1 : 0); }
    for (const c in f) for (const [k] of MK) f[c][k] /= f[c].n;
    base = {n: S.P.length, f};
    return f;
  }

  function evaluar(e) {
    const F = frecuencias(), lo = e.min / 100, hi = e.max / 100;
    const grupos = {tr: [], va: []};
    for (const p of S.P) {
      if (!(p.st === 'FINISHED' && p.gl != null && p.m)) continue;
      if (e.c && p.c !== e.c) continue;
      const q = A.prob(p, e.mk); if (q == null || q < lo || q > hi) continue;
      (p.f < CORTE ? grupos.tr : grupos.va).push([p, q]);
    }
    const res = (L) => {
      let k = 0, sq = 0, vm = 0, vh = 0;
      for (const [p, q] of L) { const g = A.gana(e.mk, p) ? 1 : 0, h = F[p.c] ? F[p.c][e.mk] : null; k += g; sq += q; vm += g - q; vh += h == null ? 0 : g - h; }
      const n = L.length;
      return {n, k, ac: n ? k / n : null, pm: n ? sq / n : null, vm: n ? vm / n : null, vh: n ? vh / n : null, wl: wilson(k, n)};
    };
    return {tr: res(grupos.tr), va: res(grupos.va), todo: res(grupos.tr.concat(grupos.va))};
  }

  function lectura(r) {
    const v = r.va;
    if (v.n < MIN_N) return `Con ${v.n} pronósticos en validación la muestra es chica (mínimo ${MIN_N}): no alcanza para sacar conclusiones.`;
    const z = Math.abs(v.vm) * Math.sqrt(v.n) / Math.sqrt(Math.max(1e-9, v.pm * (1 - v.pm)));
    if (z < 2) return `En validación, la regla acierta ${pct(v.ac)} y el modelo esperaba ${pct(v.pm)}: la diferencia (${pts(v.vm)}) entra dentro de lo que puede dar la suerte. No muestra ventaja sobre el modelo.`;
    return v.vm > 0 ? `En validación, la regla acierta ${pct(v.ac)} contra ${pct(v.pm)} que esperaba el modelo (${pts(v.vm)}). La diferencia supera lo esperable por azar: en ese rango el modelo fue prudente de más. Conviene confirmarlo con más temporadas.`
      : `En validación, la regla acierta ${pct(v.ac)} contra ${pct(v.pm)} que esperaba el modelo (${pts(v.vm)}). En ese rango el modelo fue optimista de más: la regla rinde menos de lo que sugieren sus probabilidades.`;
  }

  V.estrategias = () => {
    const e = est(), r = evaluar(e), G = S.cfg.estrategias || [];
    const ligas = (S.C || []).filter((c) => S.P.some((p) => p.c === c.c && p.m && p.st === 'FINISHED'));
    const fila = (t, x) => `<tr><td style="text-align:left"><b>${t}</b></td><td>${x.n.toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'))}</td><td>${pct(x.ac)}</td><td>${pct(x.pm)}</td><td><b>${pts(x.vm)}</b></td><td>${pts(x.vh)}</td><td>${pct(x.wl)}</td></tr>`;
    return `<nav class="migas"><a href="#analisis">Mis análisis</a><span>›</span><span>Strategy Lab</span></nav><h1>Strategy Lab</h1>
  <p class="sub">Armá una regla y mirá cómo le habría ido en los partidos ya jugados. La regla elige los partidos en que el modelo le daba al mercado una probabilidad dentro del rango. Es una medición estadística, no una recomendación de apuesta.</p>
  <div class="filtros">
    <label>Liga<select data-est="c"><option value="">Todas las ligas</option>${ligas.map((c) => `<option value="${esc(c.c)}"${e.c === c.c ? ' selected' : ''}>${esc(c.n)}</option>`).join('')}</select></label>
    <label>Mercado<select data-est="mk">${MK.map(([k, t]) => `<option value="${k}"${e.mk === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>Probabilidad del modelo desde (%)<input type="number" min="0" max="100" step="5" data-est="min" value="${e.min}"></label>
    <label>hasta (%)<input type="number" min="0" max="100" step="5" data-est="max" value="${e.max}"></label>
  </div>
  <div class="fila-btn" style="margin:10px 0"><button class="btn pri" data-estsave="1">Guardar esta estrategia</button></div>
  <section class="pan"><h2 style="margin-top:0">${esc(MKN[e.mk])} · ${e.c ? esc((S.C.find((c) => c.c === e.c) || {}).n || e.c) : 'todas las ligas'} · modelo entre ${e.min} % y ${e.max} %</h2>
  <div class="scroll"><table class="t stack"><thead><tr><th style="text-align:left">Período</th><th>Pronósticos</th><th>Aciertos</th><th>El modelo esperaba</th><th>Ventaja sobre el modelo</th><th>Ventaja sobre la frecuencia de la liga</th><th>Aciertos con ajuste por muestra</th></tr></thead><tbody>
  ${fila('Entrenamiento (antes del 01/07/2025)', r.tr)}${fila('Validación (desde el 01/07/2025)', r.va)}${fila('Total', r.todo)}</tbody></table></div>
  <p style="margin:10px 0 0">${lectura(r)}</p>
  <p class="nota">Ventaja sobre el modelo = aciertos − lo que esperaba el modelo, en puntos (métrica principal, decisión D3). Ventaja sobre la frecuencia = aciertos − cuántas veces se dio ese mercado en la liga. Ajuste por muestra = límite inferior del intervalo de Wilson al 95 %. Mirá sobre todo la validación: el entrenamiento sirve para armar la regla y puede engañar. Sin cuotas reales conectadas no se calculan ganancias.</p></section>
  ${G.length ? `<h2>Mis estrategias guardadas</h2><div class="scroll"><table class="t stack"><thead><tr><th style="text-align:left">Estrategia</th><th>Validación</th><th>Ventaja sobre el modelo</th><th>Acciones</th></tr></thead><tbody>
  ${G.map((g, i) => { const x = evaluar(g).va; return `<tr><td style="text-align:left">${esc(g.nom)}</td><td>${x.n} pronósticos</td><td>${pts(x.vm)}</td><td><button class="btn" data-estapl="${i}">Abrir</button> <button class="btn" data-estdel="${i}" aria-label="Borrar ${esc(g.nom)}">Borrar</button></td></tr>`; }).join('')}</tbody></table></div>` : ''}`;
  };

  const nomEst = (e) => `${MKN[e.mk]} · ${e.c ? ((S.C.find((c) => c.c === e.c) || {}).n || e.c) : 'todas'} · ${e.min}-${e.max} %`;
  document.addEventListener('change', (ev) => {
    const t = ev.target; if (!t.dataset || !t.dataset.est) return;
    const e = est(), k = t.dataset.est;
    if (k === 'min' || k === 'max') { let v = Math.round(+t.value); if (!isFinite(v)) v = k === 'min' ? 0 : 100; e[k] = Math.max(0, Math.min(100, v)); if (e.min > e.max) [e.min, e.max] = [e.max, e.min]; }
    else e[k] = t.value;
    A.rerender();
  });
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-estsave],[data-estapl],[data-estdel]'); if (!b) return;
    const d = b.dataset, G = (S.cfg.estrategias ||= []);
    if (d.estsave) { const e = Object.assign({}, est()); e.nom = nomEst(e); e.creado = new Date().toISOString(); if (!G.some((g) => g.nom === e.nom)) G.push(e); if (G.length > 12) G.shift(); }
    else if (d.estapl !== undefined) { const g = G[+d.estapl]; if (g) S.ui.est = {c: g.c, mk: g.mk, min: g.min, max: g.max}; }
    else if (d.estdel !== undefined) G.splice(+d.estdel, 1);
    A.rerender();
  });

  const vA = V.analisis;
  if (typeof vA === 'function') V.analisis = (...a) => vA(...a).replace('<a class="btn pri" href="#rendimiento">', '<a class="btn" href="#estrategias">Strategy Lab</a><a class="btn pri" href="#rendimiento">');
})();
