/* AD MODEL INTELLIGENCE (#admin-modelos) · orden N.º 006 Adaptive Model Intelligence (12-dic-2026), panel de administración.
   Seis pantallas con el diseño de las referencias de FAVIO (copiar el diseño, nunca los números): Validación global, Registro y gobierno
   de modelos, Consenso entre modelos, Matriz histórica, Stress Test y Deriva de rendimiento.
   Datos: data/modelos/panel_006.json (herramientas/panel_modelos.py, números agregados propios) y data/conjunto_partidos.json (deriva).
   Reglas: lo publicado y lo reconstruido (backtest) van siempre aparte; un modelo nuevo pasa a producción solo con la aprobación de FAVIO;
   sin datos suficientes se muestra s/d. Pantalla de solo lectura: no cambia ningún modelo. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const U = S.ui || (S.ui = {});
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg && S.cfg.lang === 'en' ? 'en-GB' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? 's/d' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? 's/d' : nf(100 * x, d) + ' %');
  const sg = (x, d = 1, u = ' pp') => (x == null || !isFinite(x) ? 's/d' : (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x), d) + u);
  const fn = (f) => typeof f === 'function';
  const kpi = (t, v, s, c = '') => `<div class="adi-kpi"><span>${t}</span><b class="${c}">${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
  const card = (t, h, cl = '') => `<section class="adi-card ${cl}"><h3>${t}</h3>${h}</section>`;
  const est = (ok, t) => `<span class="adi-est ${ok === true ? 'ok' : ok === false ? 'ko' : 'av'}">${ok === true ? '●' : ok === false ? '✕' : '◐'} ${t}</span>`;
  const tabla = (cab, filas) => `<div class="scroll"><table class="adi-t"><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>`;

  let D = null, estD = 'nada', ER = null, RV = null;
  function cargar() {
    if (estD !== 'nada') return; estD = 'cargando';
    fetch('data/modelos/registro_errores.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((d) => { ER = d; if (d && estD === 'listo' && fn(A.rerender) && /^#admin-modelos-registro/.test(location.hash)) A.rerender(); });
    fetch('data/modelos/registro_variables.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((d) => { RV = d; if (d && estD === 'listo' && fn(A.rerender) && /^#admin-modelos-matriz/.test(location.hash)) A.rerender(); });
    fetch('data/modelos/panel_006.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((d) => { D = d; estD = d ? 'listo' : 'error'; if (fn(A.rerender) && /^#admin-modelos/.test(location.hash)) A.rerender(); });
  }

  /* ---------- gráficos SVG (escala fija, se adaptan al ancho) ---------- */
  function calSVG(series) {
    const W = 320, H = 230, L = 38, B = 30, T = 10, R = 10, x = (v) => L + v * (W - L - R), y = (v) => H - B - v * (H - B - T);
    let g = '';
    for (let i = 0; i <= 5; i++) { const v = i / 5; g += `<line x1="${x(0)}" x2="${x(1)}" y1="${y(v)}" y2="${y(v)}" class="amd-gr"/><text x="${L - 5}" y="${y(v) + 3}" text-anchor="end">${nf(v, 1)}</text><text x="${x(v)}" y="${H - B + 13}" text-anchor="middle">${nf(v, 1)}</text>`; }
    g += `<line x1="${x(0)}" y1="${y(0)}" x2="${x(1)}" y2="${y(1)}" class="amd-id"/>`;
    for (const s of series) {
      const P = s.bandas.filter((b) => b.n > 0);
      g += P.map((b) => `<line x1="${x(b.prob_media)}" x2="${x(b.prob_media)}" y1="${y(b.ic95[0])}" y2="${y(b.ic95[1])}" stroke="${s.c}" stroke-opacity=".45" stroke-width="2"/>`).join('');
      g += `<polyline fill="none" stroke="${s.c}" stroke-width="2" points="${P.map((b) => `${x(b.prob_media)},${y(b.frecuencia)}`).join(' ')}"/>`;
      g += P.map((b) => `<circle cx="${x(b.prob_media)}" cy="${y(b.frecuencia)}" r="3.4" fill="${b.dentro ? s.c : '#F7A9AB'}"><title>${esc(b.banda)} · ${pc(b.prob_media)} → ${pc(b.frecuencia)} (${b.si}/${b.n})</title></circle>`).join('');
    }
    g += `<text x="${(L + W - R) / 2}" y="${H - 3}" text-anchor="middle">${Lg('Probabilidad estimada', 'Estimated probability')}</text><text transform="translate(10 ${(H - B) / 2}) rotate(-90)" text-anchor="middle">${Lg('Frecuencia observada', 'Observed frequency')}</text>`;
    const ley = series.map((s) => `<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('') + `<span><i class="amd-idl"></i>${Lg('Calibración ideal', 'Ideal calibration')}</span><span><i style="background:#F7A9AB"></i>${Lg('fuera del IC 95 %', 'outside 95% CI')}</span>`;
    return `<svg class="adi-svg amd-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Curva de calibración', 'Calibration curve')}">${g}</svg><p class="amd-ley">${ley}</p>`;
  }
  const barra = (v, max, c = '#22D3EE') => `<span class="amd-bar"><i style="width:${Math.max(0, Math.min(100, 100 * v / (max || 1)))}%;background:${c}"></i></span>`;

  const filaBanda = (b) => `<tr class="${b.dentro ? '' : 'amd-fuera'}"><td>${esc(b.banda)}</td><td>${nf(b.n)}<small>${nf(b.partidos)} ${Lg('partidos', 'matches')}</small></td><td>${b.si}/${b.n}</td><td>${pc(b.prob_media)}</td><td><b>${pc(b.frecuencia)}</b></td><td>${pc(b.ic95[0], 0)}–${pc(b.ic95[1], 0)}</td><td class="${Math.abs(b.desvio_pp) >= 5 ? 'adi-av' : ''}">${sg(b.desvio_pp)}</td><td>${b.dentro ? est(true, Lg('dentro', 'inside')) : est(false, Lg('fuera', 'outside'))}</td></tr>`;
  const cabBanda = () => [Lg('Banda', 'Band'), Lg('Predicciones', 'Predictions'), Lg('Cumplidas', 'Hit'), Lg('Prob. media', 'Mean prob.'), Lg('Frecuencia', 'Frequency'), 'IC 95 %', Lg('Desvío', 'Deviation'), Lg('Lectura', 'Reading')];
  const mejora = (m) => (m && m.brier_base_frecuencia ? 1 - m.brier / m.brier_base_frecuencia : null);

  /* ================= 1 · Validación global (lo publicado) ================= */
  function sValidacion() {
    const P = D.publicado, m = P.metricas, dentro = P.bandas.filter((b) => b.dentro).length, mj = mejora(m);
    const merc = Object.entries(P.por_mercado).map(([k, v]) => { const x = v.metricas, j = mejora(x); return `<tr><td>${esc(k)}</td><td>${nf(x.n)}<small>${nf(x.partidos)} ${Lg('partidos', 'matches')}</small></td><td>${nf(x.brier, 4)}</td><td>${nf(x.brier_base_frecuencia, 4)}</td><td class="${j > 0 ? 'adi-ok' : 'adi-ko'}">${sg(j == null ? null : 100 * j, 1, ' %')}</td><td>${v.fuera.length ? `<span class="adi-av">${v.fuera.map(esc).join(', ')}</span>` : est(true, Lg('todas dentro', 'all inside'))}</td></tr>`; });
    const fuera = P.bandas.filter((b) => !b.dentro);
    return `<div class="adi-kpis amd-k4">${kpi(Lg('Predicciones publicadas resueltas', 'Resolved published predictions'), nf(m.n), `${nf(m.partidos)} ${Lg('partidos reales', 'real matches')}`)}${kpi(Lg('Bandas dentro del IC 95 %', 'Bands inside 95% CI'), `${dentro} / ${P.bandas.length}`, fuera.length ? `${Lg('fuera', 'outside')}: ${fuera.map((b) => esc(b.banda)).join(', ')}` : '', fuera.length ? 'adi-av' : 'adi-ok')}${kpi('Brier', nf(m.brier, 4), `${Lg('frecuencia base', 'base rate')} ${nf(m.brier_base_frecuencia, 4)}`)}${kpi(Lg('Mejora sobre la frecuencia base', 'Improvement over base rate'), sg(mj == null ? null : 100 * mj, 1, ' %'), `Log Loss ${nf(m.logloss, 4)}`, mj > 0 ? 'adi-ok' : 'adi-ko')}</div>
      <div class="amd-g2">${card(Lg('Curva de calibración · lo publicado', 'Calibration curve · published'), `${calSVG([{bandas: P.bandas, c: '#22D3EE', n: Lg('Publicado (antes del partido)', 'Published (pre-match)')}])}<p class="adi-nota">${Lg('Cada punto es una banda: probabilidad que dijimos contra lo que pasó. La línea vertical es el intervalo de Wilson al 95 %.', 'Each point is a band: what we said vs what happened. The vertical line is the 95% Wilson interval.')}</p>`)}
      ${card(Lg('Rendimiento por mercado', 'Performance by market'), `${tabla([Lg('Mercado', 'Market'), 'n', 'Brier', Lg('Base', 'Base'), Lg('Mejora', 'Improvement'), Lg('Bandas fuera', 'Bands outside')], merc)}<p class="adi-nota">${Lg('Mejora = 1 − Brier / Brier de la frecuencia base. En 1X2 la mejora es mínima y no alcanza a ser significativa con 103 partidos: es la prioridad de recalibración.', 'Improvement = 1 − Brier / base-rate Brier. In 1X2 the gain is tiny and not significant with 103 matches: recalibration priority.')}</p>`)}</div>
      ${card(Lg('Validación por bandas de probabilidad', 'Validation by probability band'), tabla(cabBanda(), P.bandas.map(filaBanda)) + `<p class="adi-nota">${Lg('Pendientes y anuladas quedan fuera del denominador. Se cuentan predicciones y partidos únicos. En 95–98 % las 2 que fallaron fueron 0-0 en "más de 0,5 goles".', 'Pending and void are excluded. Predictions and unique matches are counted. In 95–98% the 2 misses were 0-0 on over 0.5.')}</p>`)}
      <p class="adi-nota">${Lg('Lo reconstruido con backtest está aparte, en', 'Reconstructed backtest is separate, in')} <a href="#admin-modelos-matriz">${Lg('Matriz histórica', 'Historical matrix')}</a>.</p>`;
  }

  /* ================= 2 · Registro y gobierno de modelos ================= */
  const PASOS = () => [Lg('Desarrollo', 'Development'), Lg('Backtest', 'Backtest'), Lg('Calibración', 'Calibration'), Lg('Revisión', 'Review'), Lg('Aprobación de FAVIO', 'FAVIO approval'), Lg('Producción', 'Production')];
  function flujo(est0) { return `<ol class="amd-flujo">${PASOS().map((p, i) => `<li class="${est0[i] || 'no'}"><b>${est0[i] === 'ok' ? '✓' : est0[i] === 'ko' ? '✕' : est0[i] === 'av' ? '◐' : i + 1}</b><span>${p}</span></li>`).join('')}</ol>`; }
  const CATS = () => ({'variabilidad': [Lg('Variabilidad', 'Variability'), '#22D3EE', Lg('la banda está dentro del IC: el fallo es compatible con la probabilidad', 'band inside CI: compatible with the probability')], 'posible exceso de confianza': [Lg('Posible exceso de confianza', 'Possible overconfidence'), '#F7A9AB', Lg('la banda está fuera del IC', 'band outside CI')], 'muestra chica': [Lg('Muestra chica', 'Small sample'), '#FFD892', Lg('menos de 20 predicciones en la banda', 'fewer than 20 predictions in the band')]});
  function errores() {
    if (!ER) return `<p class="adi-nota">${Lg('Cargando…', 'Loading…')}</p>`;
    const C = CATS(), mx = Math.max(1, ...Object.values(ER.por_categoria));
    const cat = Object.entries(ER.por_categoria).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li><span>${C[k] ? C[k][0] : esc(k)}<small>${C[k] ? C[k][2] : ''}</small></span>${barra(n, mx, C[k] ? C[k][1] : '#8F9DBB')}<b>${nf(n)}</b></li>`).join('');
    const mer = Object.entries(ER.por_mercado).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} ${nf(n)}`).join(' · ');
    const top = ER.errores.slice(0, 6).map((e) => `<tr><td><code>${esc(e.id)}</code></td><td>${esc(e.mercado)}<small>${esc(e.seleccion)} · ${esc(e.competicion)} · ${esc(e.fecha)}</small></td><td>${pc(e.probabilidad)}<small>${e.se_cumplio ? Lg('se cumplió', 'happened') : Lg('no se cumplió', 'did not happen')} · ${esc(e.resultado)}</small></td><td>${C[e.categoria] ? C[e.categoria][0] : esc(e.categoria)}</td></tr>`);
    return `<div class="adi-kpis">${kpi(Lg('Fallos de alta confianza', 'High-confidence misses'), nf(ER.fallos), `${Lg('de', 'of')} ${nf(ER.resueltas)} ${Lg('resueltas', 'resolved')} (${pc(ER.fallos / ER.resueltas)})`)}${kpi(Lg('Causa de contexto', 'Context cause'), 's/d', Lg('faltan alineaciones y eventos', 'lineups and events missing'))}</div>
      <ul class="amd-cat">${cat}</ul><p class="adi-nota">${Lg('Por mercado', 'By market')}: ${mer}.</p>${tabla(['ID', Lg('Mercado', 'Market'), Lg('Dijimos', 'We said'), Lg('Categoría', 'Category')], top)}<p class="adi-nota">${Lg('Fallo de alta confianza: publicada con 70 % o más y no se cumplió, o con 30 % o menos y se cumplió. Las categorías salen de la validación por bandas, sin inventar causas.', 'High-confidence miss: published at 70%+ and did not happen, or at 30% or less and happened. Categories come from band validation; no causes are invented.')}</p>`;
  }
  function sRegistro() {
    const M = D.versiones.models, E = D.backtest.E, Am = D.backtest.A;
    const estado = (s) => (/^activo/.test(s) ? est(true, Lg('Activo', 'Active')) : /candidato/.test(s) ? est(null, Lg('Candidato no promovido', 'Candidate, not promoted')) : est(null, Lg('Referencia', 'Reference')));
    const filas = M.map((m, i) => `<tr><td>M${String(i + 1).padStart(3, '0')}</td><td><b>${esc(m.model_version)}</b><small>${esc(m.name)}</small></td><td>${m.origin === 'publicada' ? Lg('publicado', 'published') : Lg('backtest reconstruido', 'reconstructed backtest')}</td><td>${estado(m.status)}</td><td>${m.model_version === 'A' ? nf(Am.metricas.brier, 4) : m.model_version === 'E' ? nf(E.metricas.brier, 4) : m.model_version === 'v2' ? nf(D.publicado.por_mercado['1X2'] ? D.publicado.por_mercado['1X2'].metricas.brier : null, 4) : nf(D.publicado.metricas.brier, 4)}</td></tr>`);
    const Ef = E.bandas.filter((b) => !b.dentro), activos = M.filter((m) => /^activo/.test(m.status)).length;
    const aud = (D.auditoria || []).map((a) => `<tr><td>${esc(a.fecha)}</td><td><code>${esc(a.commit)}</code></td><td>${esc(a.cambio)}</td></tr>`);
    return `<div class="adi-kpis amd-k4">${kpi(Lg('Modelos registrados', 'Registered models'), nf(M.length))}${kpi(Lg('Activos en producción', 'Active in production'), nf(activos), '', 'adi-ok')}${kpi(Lg('Candidatos', 'Candidates'), nf(M.filter((m) => /candidato/.test(m.status)).length), Lg('bloqueado: no pasó calibración', 'blocked: failed calibration'), 'adi-av')}${kpi(Lg('Calibradores activos', 'Active calibrators'), nf((D.versiones.calibrators || []).length), Lg('isotónica: experimental, sin activar', 'isotonic: experimental, not active'))}</div>
      ${card(Lg('Registro de modelos', 'Model registry'), tabla(['ID', Lg('Modelo / versión', 'Model / version'), Lg('Origen', 'Origin'), Lg('Estado', 'Status'), 'Brier'], filas) + `<p class="adi-nota">${Lg('El Brier de A y E es del backtest 1X2 (tres resultados); el de lo publicado es por predicción. No se comparan entre sí.', 'A and E Brier is from the 1X2 backtest (three outcomes); published Brier is per prediction. Not comparable.')}</p>`)}
      <div class="amd-g2">${card(Lg('Flujo de aprobación · candidato E (Dixon-Coles + Elo calibrado)', 'Approval flow · candidate E'), `${flujo(['ok', 'ok', 'ko', 'av', 'no', 'no'])}<ul class="amd-li"><li>${Lg('Backtest walk-forward', 'Walk-forward backtest')}: Brier ${nf(E.metricas.brier, 4)} ${Lg('contra', 'vs')} ${nf(Am.metricas.brier, 4)} ${Lg('de A', 'for A')} (${nf(E.metricas.partidos)} ${Lg('partidos', 'matches')}).</li><li>${Lg('Calibración', 'Calibration')}: ${Ef.length ? `${Lg('fuera del IC en', 'outside CI in')} ${Ef.map((b) => `${esc(b.banda)} (${Lg('dijo', 'said')} ${pc(b.prob_media)}, ${Lg('pasó', 'happened')} ${pc(b.frecuencia)})`).join(', ')}` : Lg('todas las bandas dentro', 'all bands inside')}.</li><li>${Lg('Decisión', 'Decision')}: <b>${Lg('no se promueve', 'not promoted')}</b>. ${Lg('Pasa a producción solo con la aprobación de FAVIO, después de corregir la confianza alta.', 'Goes to production only with FAVIO approval, after fixing high-confidence overreach.')}</li></ul>`)}
      ${card(Lg('Flujo · modelo activo v2 (40 % Poisson + 60 % Elo)', 'Flow · active model v2'), `${flujo(['ok', 'ok', 'av', 'ok', 'ok', 'ok'])}<ul class="amd-li"><li>${Lg('Aprobado por FAVIO el 2-dic-2026.', 'Approved by FAVIO on 2 Dec 2026.')}</li><li>${Lg('Calibración en revisión: en el backtest A se pasa en 50–60 % y se queda corto en 75–80 %.', 'Calibration under review: backtest A overshoots in 50–60% and undershoots in 75–80%.')}</li><li>${Lg('Coherencia matemática', 'Mathematical coherence')}: ${nf(Object.values(D.coherencia.chequeos).reduce((s, v) => s + v, 0))} ${Lg('chequeos', 'checks')}, ${nf(D.coherencia.hallazgos)} ${Lg('incoherencias', 'inconsistencies')}.</li></ul>`)}</div>
      <div class="amd-g2">${card(Lg('Clasificación de errores', 'Error classification'), errores())}
      ${card(Lg('Auditoría y trazabilidad', 'Audit trail'), tabla([Lg('Fecha', 'Date'), Lg('Cambio', 'Commit'), Lg('Detalle', 'Detail')], aud))}</div>`;
  }

  /* ================= 3 · Consenso entre modelos ================= */
  function sConsenso() {
    const C = D.acuerdo, mx = Math.max(...C.tramos.map((t) => t.partidos));
    const tr = C.tramos.map((t) => `<tr><td>${nf(t.desde)}${t.hasta ? `–${nf(t.hasta)}` : '+'} pp</td><td>${nf(t.partidos)}</td><td>${barra(t.partidos, mx)}</td><td>${nf(t.brierA, 3)}</td><td class="${t.brierE < t.brierA ? 'adi-ok' : 'adi-ko'}">${nf(t.brierE, 3)}</td></tr>`);
    const lg = Object.entries(C.por_liga).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${nf(v.partidos)}</td><td>${nf(v.dif_media_pp, 1)} pp</td><td>${nf(v.con_10pp)}<small>${pc(v.con_10pp / v.partidos)}</small></td></tr>`);
    return `<div class="adi-kpis amd-k4">${kpi(Lg('Partidos comparados (A y E)', 'Matches compared (A and E)'), nf(C.partidos), Lg('backtest 1X2, mismo partido y horizonte', '1X2 backtest, same match and horizon'))}${kpi(Lg('Diferencia típica', 'Typical difference'), `${nf(C.mediana_pp, 1)} pp`, `${Lg('media', 'mean')} ${nf(C.diferencia_max_media_pp, 1)} · p90 ${nf(C.p90_pp, 1)}`)}${kpi(Lg('Desacuerdo de 10 pp o más', 'Disagreement of 10 pp or more'), nf(C.con_desacuerdo_10pp), pc(C.con_desacuerdo_10pp / C.partidos), 'adi-av')}${kpi(Lg('Brier donde discrepan', 'Brier where they disagree'), `A ${nf(C.brier3_en_desacuerdo.A, 3)} · E ${nf(C.brier3_en_desacuerdo.E, 3)}`, Lg('menor es mejor', 'lower is better'))}</div>
      <div class="amd-g2">${card(Lg('Distribución del desacuerdo', 'Disagreement distribution'), tabla([Lg('Diferencia máxima', 'Max difference'), Lg('Partidos', 'Matches'), '', 'Brier A', 'Brier E'], tr) + `<p class="adi-nota">${Lg('Diferencia máxima entre A y E en local, empate o visitante. Donde discrepan 10 a 15 pp, E acierta mejor; con 15 pp o más (38 partidos) vuelve a ganar A: no alcanza para promover a E.', 'Max difference between A and E across home, draw or away. At 10–15 pp E is better; at 15+ pp (38 matches) A wins again: not enough to promote E.')}</p>`)}
      ${card(Lg('Desacuerdo por liga', 'Disagreement by league'), tabla([Lg('Liga', 'League'), Lg('Partidos', 'Matches'), Lg('Dif. media', 'Mean diff.'), '≥ 10 pp'], lg))}</div>
      ${card(Lg('Cómo se lee el consenso', 'How to read consensus'), `<p class="adi-nota">${C.nota ? esc(Lg(C.nota, 'The range between models shows disagreement; it is not a confidence interval.')) : ''} ${Lg('El promedio de varios modelos no es una predicción validada: solo se publica el modelo activo. En la boleta y la ficha se muestra el rango entre modelos solo como contexto.', 'The average of several models is not a validated prediction: only the active model is published. The range between models is shown only as context.')}</p>`)}`;
  }

  function variablesCard() {
    if (!RV) return '';
    const ev = (e) => (e === 'mas_2_5' ? Lg('más de 2,5 goles', 'over 2.5 goals') : Lg('ambos marcan', 'both teams score'));
    const es = (x) => (/^aceptada/.test(x) ? est(true, Lg('aceptada para revisión', 'accepted for review')) : /^rechazada/.test(x) ? est(false, Lg('rechazada', 'rejected')) : est(null, Lg('pendiente', 'pending')));
    const filas = RV.pruebas.flatMap((R) => R.variables.map((v) => `<tr><td>${esc(v.variable)}<small>${ev(v.evento)}</small></td><td>${esc(R.corte_global)}<small>${nf(R.entrenamiento)} / ${nf(R.evaluacion)}</small></td><td>${v.dif_brier > 0 ? '+' : ''}${nf(v.dif_brier, 4)}<small>IC ${nf(v.ic95[0], 4)} a ${nf(v.ic95[1], 4)}</small></td><td>${es(v.estado)}</td></tr>`));
    return card(Lg('Registro de variables contextuales (ablación, orden 007)', 'Contextual variable registry (ablation, order 007)'), tabla([Lg('Variable', 'Variable'), Lg('Corte global', 'Global cut-off'), Lg('Δ Brier vs base', 'Δ Brier vs base'), Lg('Estado', 'Status')], filas) + `<p class="adi-nota">${Lg('Backtest reconstruido con ', 'Reconstructed backtest with ')}${nf(RV.partidos)} ${Lg('partidos. Mismo conjunto de partidos y misma recalibración para todos los modelos; corte común para todas las ligas. Un Δ positivo es peor. Ninguna variable entra a producción sin mejora clara y sin la aprobación de FAVIO.', 'matches. Same matches and recalibration for every model; common cut-off for all leagues. Positive Δ is worse. No variable goes live without clear improvement and FAVIO approval.')} ${esc(Lg(RV.limitacion, 'Rest days use league and Champions League matches only; domestic cups are missing.'))}</p>`);
  }
  /* ================= 4 · Matriz histórica ================= */
  function sMatriz() {
    const P = D.publicado.metricas, Am = D.backtest.A.metricas, Em = D.backtest.E.metricas;
    const fila = (n, o, m, est0) => `<tr><td><b>${n}</b><small>${o}</small></td><td>${nf(m.n)}<small>${nf(m.partidos)} ${Lg('partidos', 'matches')}</small></td><td>${nf(m.brier, 4)}</td><td>${nf(m.brier_base_frecuencia, 4)}</td><td>${nf(m.logloss, 4)}</td><td>${est0}</td></tr>`;
    const ligas = Object.keys(D.backtest.A.por_liga).map((k) => { const a = D.backtest.A.por_liga[k], e = D.backtest.E.por_liga[k] || {}; return `<tr><td>${esc(k)}</td><td>${nf(a.partidos)}</td><td>${nf(a.brier, 4)}</td><td class="${e.brier < a.brier ? 'adi-ok' : ''}">${nf(e.brier, 4)}</td><td>${nf(a.brier_base_frecuencia, 4)}</td></tr>`; });
    const V0 = D.ventanas, nom = (k) => k.replace('promedio_de_la_liga', Lg('promedio de la liga', 'league average')).replace('ultimos_', Lg('últimos ', 'last ')).replace('_regularizada', Lg(' regularizada', ' regularized'));
    const ven = (ev, t) => { const e = V0.eventos[ev], ord = Object.entries(e.tabla).sort((a, b) => a[1].brier - b[1].brier), mx = ord[ord.length - 1][1].brier, mn = ord[0][1].brier; return card(t, tabla([Lg('Ventana', 'Window'), 'Brier', ''], ord.map(([k, v]) => `<tr class="${k === e.mejor ? 'amd-mejor' : ''}"><td>${esc(nom(k))}${k === e.mejor ? ` ${est(true, Lg('mejor', 'best'))}` : ''}</td><td>${nf(v.brier, 4)}</td><td>${barra(mx - v.brier + (mx - mn) * 0.15, (mx - mn) * 1.15)}</td></tr>`))); };
    const nomB = [...new Set([...D.backtest.A.bandas, ...D.backtest.E.bandas].map((x) => x.banda))].sort((x, y) => parseFloat(x) - parseFloat(y));
    const bandasAE = nomB.map((nb) => { const b0 = D.backtest.A.bandas.find((x) => x.banda === nb), e = D.backtest.E.bandas.find((x) => x.banda === nb), b = b0 || {banda: nb, n: 0}; const fa = b0 ? `${pc(b.frecuencia)}<small>${sg(b.desvio_pp)}</small>` : 's/d', ea = b0 ? (b.dentro ? est(true, 'ok') : est(false, Lg('fuera', 'out'))) : ''; return `<tr><td>${esc(nb)}</td><td>${nf(b0 ? b.n : 0)}${e ? `<small>E ${nf(e.n)}</small>` : ''}</td><td>${fa}</td><td>${ea}</td><td>${e ? `${pc(e.frecuencia)}<small>${sg(e.desvio_pp)}</small>` : 's/d'}</td><td>${e ? (e.dentro ? est(true, 'ok') : est(false, Lg('fuera', 'out'))) : ''}</td></tr>`; });
    return `<div class="adi-kpis amd-k4">${kpi(Lg('Predicciones publicadas', 'Published predictions'), nf(P.n), `${nf(P.partidos)} ${Lg('partidos', 'matches')}`)}${kpi(Lg('Partidos en backtest', 'Backtest matches'), nf(Am.partidos), Lg('reconstruido, aparte', 'reconstructed, separate'))}${kpi(Lg('Partidos para ventanas', 'Matches for windows'), nf(V0.partidos), `${esc(V0.desde)} → ${esc(V0.hasta)}`)}${kpi(Lg('Coherencia matemática', 'Mathematical coherence'), `${nf(D.coherencia.hallazgos)} ${Lg('fallas', 'failures')}`, `${nf(Object.values(D.coherencia.chequeos).reduce((s, v) => s + v, 0))} ${Lg('chequeos', 'checks')}`, 'adi-ok')}</div>
      ${card(Lg('Rendimiento por modelo y origen', 'Performance by model and origin'), tabla([Lg('Modelo', 'Model'), 'n', 'Brier', Lg('Base', 'Base'), 'Log Loss', Lg('Estado', 'Status')], [fila(Lg('Publicado', 'Published'), Lg('todas las líneas, antes del partido', 'all lines, pre-match'), P, est(true, Lg('Activo', 'Active'))), fila('A · v2', Lg('backtest 1X2', '1X2 backtest'), Am, est(true, Lg('Activo', 'Active'))), fila('E · Dixon-Coles + Elo', Lg('backtest 1X2', '1X2 backtest'), Em, est(null, Lg('Candidato', 'Candidate')))]) + `<p class="adi-nota">${Lg('Las filas de backtest miden tres resultados por partido; la publicada, cada línea. Se leen por separado.', 'Backtest rows score three outcomes per match; the published row, each line. Read separately.')}</p>`)}
      <div class="amd-g2">${card(Lg('Curva de calibración · backtest', 'Calibration curve · backtest'), calSVG([{bandas: D.backtest.A.bandas, c: '#22D3EE', n: 'A (v2)'}, {bandas: D.backtest.E.bandas, c: '#A78BFA', n: Lg('E (candidato)', 'E (candidate)')}]))}
      ${card(Lg('Bandas · A contra E', 'Bands · A vs E'), tabla([Lg('Banda', 'Band'), 'n', Lg('Frec. A', 'Freq. A'), '', Lg('Frec. E', 'Freq. E'), ''], bandasAE))}</div>
      <div class="amd-g2">${card(Lg('Brier por liga (backtest)', 'Brier by league (backtest)'), tabla([Lg('Liga', 'League'), Lg('Partidos', 'Matches'), 'A', 'E', Lg('Base', 'Base')], ligas))}
      ${ven('mas_2_5', Lg('Ventanas históricas · más de 2,5 goles', 'Historical windows · over 2.5 goals'))}</div>
      ${ven('ambos_marcan', Lg('Ventanas históricas · ambos marcan', 'Historical windows · both teams score'))}
      ${variablesCard()}
      <p class="adi-nota">${esc(Lg(V0.regla, 'Same set of matches for every window; only prior data.'))}. ${Lg('Mínimo de partidos previos por equipo', 'Minimum prior matches per team')}: ${nf(V0.minimo_previos)}.</p>`;
  }

  /* ================= 5 · Stress Test ================= */
  const ES = () => (U.amdE = U.amdE || {k: 1, mu: 2.6, v: 20});
  function estresRes() {
    const e = ES(), pr = A.prob || {};
    if (!fn(pr.estres)) return `<p class="adi-nota">${Lg('Motor de probabilidad no cargado.', 'Probability engine not loaded.')}</p>`;
    const r = pr.estres(e.mu, e.v / 100, e.k), W = 320, H = 200, L = 34, B = 28, x = (l) => L + (l - 0.2) / 3.8 * (W - L - 8), y = (p) => H - B - p * (H - B - 8);
    let pts = ''; for (let l = 0.2; l <= 4.0001; l += 0.05) pts += `${x(l)},${y(pr.alMenosPoisson(l, e.k))} `;
    const lo = e.mu * (1 - e.v / 100), hi = Math.min(4, e.mu * (1 + e.v / 100));
    let g = `<rect x="${x(Math.max(0.2, lo))}" y="8" width="${Math.max(0, x(hi) - x(Math.max(0.2, lo)))}" height="${H - B - 8}" class="amd-rango"/>`;
    for (let i = 0; i <= 4; i++) { const p = i / 4; g += `<line x1="${L}" x2="${W - 8}" y1="${y(p)}" y2="${y(p)}" class="amd-gr"/><text x="${L - 4}" y="${y(p) + 3}" text-anchor="end">${nf(100 * p)}%</text>`; }
    for (let l = 0.5; l <= 4; l += 0.5) g += `<text x="${x(l)}" y="${H - B + 13}" text-anchor="middle">${nf(l, 1)}</text>`;
    g += `<polyline fill="none" stroke="#22D3EE" stroke-width="2" points="${pts}"/>`;
    for (const [l, p, c] of [[lo, r.inferior, '#8F9DBB'], [e.mu, r.base, '#22D3EE'], [hi, r.superior, '#8FE6B5']]) if (l >= 0.2 && l <= 4) g += `<circle cx="${x(l)}" cy="${y(p)}" r="4" fill="${c}"/>`;
    g += `<text x="${(L + W) / 2}" y="${H - 2}" text-anchor="middle">${Lg('Goles esperados (λ)', 'Expected goals (λ)')}</text>`;
    const banda = D.publicado.bandas.find((b) => { const m = String(b.banda).match(/([\d.]+)-([\d.]+)/); return m && r.base * 100 >= +m[1] && r.base * 100 < +m[2]; });
    const sc = (t, l, p, c) => `<div class="amd-esc ${c}"><span>${t}</span><small>λ = ${nf(l, 2)}</small><b>${pc(p, 2)}</b></div>`;
    return `<div class="amd-escs">${sc(Lg('Escenario inferior', 'Lower scenario') + ` (−${e.v} %)`, lo, r.inferior, '')}${sc(Lg('Escenario base', 'Base scenario'), e.mu, r.base, 'on')}${sc(Lg('Escenario superior', 'Upper scenario') + ` (+${e.v} %)`, e.mu * (1 + e.v / 100), r.superior, '')}</div>
      <div class="adi-kpis amd-k4">${kpi(Lg('Variación absoluta', 'Absolute change'), sg(100 * (r.superior - r.inferior), 2), Lg('de inferior a superior', 'lower to upper'))}${kpi(Lg('Variación relativa', 'Relative change'), sg(100 * (r.superior - r.inferior) / r.base, 2, ' %'), Lg('respecto a la base', 'vs base'))}${kpi(Lg('Rango de sensibilidad', 'Sensitivity range'), `${pc(r.inferior, 1)} – ${pc(r.superior, 1)}`)}${kpi(Lg('Calibración real de esa banda', 'Real calibration of that band'), banda ? `${pc(banda.frecuencia)}` : 's/d', banda ? `${Lg('banda', 'band')} ${esc(banda.banda)} · ${banda.si}/${banda.n} · ${banda.dentro ? Lg('dentro del IC', 'inside CI') : Lg('fuera del IC', 'outside CI')}` : Lg('sin predicciones publicadas en esa banda', 'no published predictions in that band'), banda ? (banda.dentro ? 'adi-ok' : 'adi-ko') : '')}</div>
      <div class="amd-g2">${card(Lg('Curva de sensibilidad', 'Sensitivity curve'), `<svg class="adi-svg amd-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Curva de sensibilidad', 'Sensitivity curve')}">${g}</svg>`)}
      ${card(Lg('Interpretación', 'Interpretation'), `<ul class="amd-li"><li>${Lg('Con λ = ', 'With λ = ')}${nf(e.mu, 2)} ${Lg('la estimación base es', 'the base estimate is')} ${pc(r.base, 2)}.</li><li>${Lg('Si λ cambia ±', 'If λ changes ±')}${e.v} %, ${Lg('la probabilidad se mueve entre', 'probability moves between')} ${pc(r.inferior, 2)} ${Lg('y', 'and')} ${pc(r.superior, 2)}.</li><li>${Lg('Es un análisis de escenarios hipotéticos, no una predicción, y depende del modelo de Poisson.', 'Hypothetical scenario analysis, not a prediction; depends on the Poisson model.')}</li><li>${Lg('No es un intervalo de confianza: la incertidumbre por muestra se mide en las bandas de validación.', 'Not a confidence interval: sample uncertainty is measured in the validation bands.')}</li></ul>`)}</div>`;
  }
  function sEstres() {
    const e = ES();
    const opt = [1, 2, 3, 4].map((k) => `<option value="${k}" ${e.k === k ? 'selected' : ''}>${Lg('Al menos', 'At least')} ${k} ${k === 1 ? Lg('gol', 'goal') : Lg('goles', 'goals')} (${Lg('más de', 'over')} ${nf(k - 0.5, 1)})</option>`).join('');
    return `${card(Lg('Parámetros del escenario', 'Scenario parameters'), `<div class="amd-form"><label><span>${Lg('Acontecimiento', 'Event')}</span><select data-amde="k">${opt}</select></label>
      <label><span>${Lg('Goles esperados (λ)', 'Expected goals (λ)')}: <b data-amdv="mu">${nf(e.mu, 2)}</b></span><input type="range" min="0.2" max="4" step="0.05" value="${e.mu}" data-amde="mu"></label>
      <label><span>${Lg('Variación hipotética del parámetro', 'Hypothetical parameter change')}: <b data-amdv="v">±${e.v} %</b></span><input type="range" min="5" max="50" step="5" value="${e.v}" data-amde="v"></label></div>`)}
      <div id="amd-er">${estresRes()}</div>`;
  }

  /* ================= 6 · Deriva de rendimiento ================= */
  const MET = () => ({gf: [Lg('Goles a favor', 'Goals for'), (r, yo) => (yo ? r[3] : r[4])], gc: [Lg('Goles en contra', 'Goals against'), (r, yo) => (yo ? r[4] : r[3])], co: [Lg('Córners a favor', 'Corners for'), (r, yo) => (yo ? r[7] : r[8])], am: [Lg('Amarillas propias', 'Own yellow cards'), (r, yo) => (yo ? r[9] : r[10])]});
  function ks(a, b) {
    const v = [...new Set([...a, ...b])].sort((x, y) => x - y), F = (s, t) => s.filter((q) => q <= t).length / s.length;
    let d = 0; for (const t of v) d = Math.max(d, Math.abs(F(a, t) - F(b, t)));
    const ne = a.length * b.length / (a.length + b.length), l = (Math.sqrt(ne) + 0.12 + 0.11 / Math.sqrt(ne)) * d;
    let p = 0; for (let k = 1; k <= 100; k++) p += 2 * (k % 2 ? 1 : -1) * Math.exp(-2 * k * k * l * l);
    return {d, p: Math.max(0, Math.min(1, d === 0 ? 1 : p))};
  }
  function sDeriva() {
    const C = A.conjuntoHist && fn(A.conjuntoHist.crudo) ? A.conjuntoHist.crudo() : null;
    if (!C) return `<p class="adi-nota">${Lg('Cargando la base de partidos…', 'Loading the match base…')}</p>`;
    const cuenta = {}; for (const r of C.p) { cuenta[r[13]] = (cuenta[r[13]] || 0) + 1; cuenta[r[14]] = (cuenta[r[14]] || 0) + 1; }
    const eqs = Object.keys(cuenta).filter((k) => cuenta[k] >= 20 && C.equipos[k]).sort((a, b) => C.equipos[a].localeCompare(C.equipos[b]));
    const u = (U.amdD = U.amdD || {eq: eqs.find((k) => /Barcelona/.test(C.equipos[k])) || eqs[0], m: 'gf'});
    if (!eqs.includes(String(u.eq))) u.eq = eqs[0];
    const id = +u.eq, R = C.p.filter((r) => r[13] === id || r[14] === id), f = MET()[u.m][1], vals = R.map((r) => f(r, r[13] === id)).filter((x) => x != null);
    const sel = `<div class="amd-form"><label><span>${Lg('Equipo', 'Team')} (${nf(eqs.length)})</span><select data-amdd="eq">${eqs.map((k) => `<option value="${k}" ${String(u.eq) === k ? 'selected' : ''}>${esc(C.equipos[k])} · ${cuenta[k]}</option>`).join('')}</select></label><label><span>${Lg('Indicador', 'Indicator')}</span><select data-amdd="m">${Object.entries(MET()).map(([k, v]) => `<option value="${k}" ${u.m === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label></div>`;
    if (vals.length < 20) return card(Lg('Parámetros', 'Parameters'), sel) + `<p class="adi-nota">s/d: ${Lg('hacen falta 20 partidos con estadísticas', '20 matches with stats are needed')}.</p>`;
    const prev = vals.slice(-20, -10), rec = vals.slice(-10), mp = prev.reduce((s, x) => s + x, 0) / 10, mr = rec.reduce((s, x) => s + x, 0) / 10, k = ks(prev, rec), senal = k.p < 0.05;
    const fechas = R.slice(-20).map((r) => r[1]);
    /* serie: promedio móvil de 5 en los últimos 40 partidos */
    const S40 = vals.slice(-40), mov = S40.map((_, i) => (i < 4 ? null : S40.slice(i - 4, i + 1).reduce((s, x) => s + x, 0) / 5)), mx = Math.max(1, ...S40) * 1.1;
    const W = 320, H = 170, L = 26, B = 22, x = (i) => L + i / Math.max(1, S40.length - 1) * (W - L - 8), y = (v) => H - B - v / mx * (H - B - 8);
    let g = ''; for (let i = 0; i <= 4; i++) { const v = mx * i / 4; g += `<line x1="${L}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" class="amd-gr"/><text x="${L - 4}" y="${y(v) + 3}" text-anchor="end">${nf(v, 1)}</text>`; }
    const c10 = S40.length - 10, c20 = S40.length - 20;
    if (c20 >= 0) g += `<rect x="${x(c20)}" y="8" width="${x(c10) - x(c20)}" height="${H - B - 8}" fill="#A78BFA" fill-opacity=".10"/>`;
    g += `<rect x="${x(c10)}" y="8" width="${x(S40.length - 1) - x(c10)}" height="${H - B - 8}" fill="#22D3EE" fill-opacity=".10"/>`;
    g += S40.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="2" fill="#5B6B8C"/>`).join('');
    g += `<polyline fill="none" stroke="#22D3EE" stroke-width="2" points="${mov.map((v, i) => (v == null ? '' : `${x(i)},${y(v)}`)).join(' ')}"/>`;
    g += `<text x="${L}" y="${H - 4}">${esc(R.slice(-S40.length)[0][1])}</text><text x="${W - 8}" y="${H - 4}" text-anchor="end">${esc(R[R.length - 1][1])}</text>`;
    /* distribución: frecuencias por valor */
    const top = Math.max(...prev, ...rec), hv = []; for (let v = 0; v <= top; v++) hv.push([v, prev.filter((q) => q === v).length, rec.filter((q) => q === v).length]);
    const hmx = Math.max(1, ...hv.map((h) => Math.max(h[1], h[2])));
    const dist = `<div class="amd-hist">${hv.map(([v, a, b]) => `<div><span class="amd-hb"><i style="height:${100 * a / hmx}%;background:#A78BFA"></i><i style="height:${100 * b / hmx}%;background:#22D3EE"></i></span><small>${v}</small></div>`).join('')}</div><p class="amd-ley"><span><i style="background:#A78BFA"></i>${Lg('10 previos', '10 previous')}</span><span><i style="background:#22D3EE"></i>${Lg('10 recientes', '10 recent')}</span></p>`;
    return `${card(Lg('Parámetros', 'Parameters'), sel)}
      <div class="adi-kpis amd-k4">${kpi(Lg('Cambio en el promedio', 'Change in mean'), sg(mp ? 100 * (mr - mp) / mp : null, 1, ' %'), `${nf(mp, 2)} → ${nf(mr, 2)} ${Lg('por partido', 'per match')}`)}${kpi(Lg('Señal de posible deriva', 'Possible drift signal'), senal ? Lg('Sí', 'Yes') : Lg('No', 'No'), senal ? Lg('cambio significativo (p < 0,05)', 'significant change (p < 0.05)') : Lg('sin evidencia suficiente', 'not enough evidence'), senal ? 'adi-av' : 'adi-ok')}${kpi(Lg('Ventana analizada', 'Window analysed'), `20 ${Lg('partidos', 'matches')}`, `${esc(fechas[0])} → ${esc(fechas[fechas.length - 1])}`)}${kpi('Kolmogorov-Smirnov', `D = ${nf(k.d, 2)}`, `p ≈ ${nf(k.p, 3)}`)}</div>
      <div class="amd-g2">${card(`${esc(MET()[u.m][0])} · ${Lg('promedio móvil de 5', '5-match moving average')}`, `<svg class="adi-svg amd-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Evolución del rendimiento', 'Performance trend')}">${g}</svg><p class="adi-nota">${Lg('Últimos 40 partidos con estadísticas. Sombreado violeta: 10 previos; cian: 10 recientes.', 'Last 40 matches with stats. Violet: 10 previous; cyan: 10 recent.')}</p>`)}
      ${card(Lg('Distribución del rendimiento', 'Performance distribution'), dist + `<p class="adi-nota">${Lg('Con 10 partidos por lado la prueba tiene poco poder: un "No" significa que no alcanza la evidencia, no que nada cambió.', 'With 10 matches per side the test has low power: "No" means not enough evidence, not that nothing changed.')}</p>`)}</div>
      ${card(Lg('Eventos contextuales', 'Contextual events'), `<p class="adi-nota">s/d. ${Lg('Todavía no guardamos cambios de entrenador, lesiones, fichajes ni formaciones con fecha, así que no se atribuye el cambio a ninguna causa. Es la carga pendiente P1 (alineaciones y eventos de partidos terminados).', 'We do not store coach changes, injuries, transfers or formations with dates yet, so no cause is attributed. Pending P1 load (lineups and events of finished matches).')}</p>`)}`;
  }

  /* ================= 7 · Distribución de goles (Research Lab 014, en sombra) ================= */
  let RS = null, GS = null, estRS = 'nada';
  function cargarRS() {
    if (estRS !== 'nada') return; estRS = 'cargando';
    Promise.all(['reconciliacion_sombra', 'goles_sombra'].map((n) => fetch(`data/modelos/${n}.json`, {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null)))
      .then(([a, b]) => { RS = a; GS = b; estRS = a || b ? 'listo' : 'error'; if (fn(A.rerender) && /^#admin-modelos-distribucion/.test(location.hash)) A.rerender(); });
  }
  const dif = (x) => (x ? `<b class="${x.ic95[1] < 0 ? 'ok' : x.ic95[0] > 0 ? 'ko' : ''}">${x.dif > 0 ? '+' : ''}${nf(x.dif, 4)}</b><small>IC [${nf(x.ic95[0], 4)}; ${nf(x.ic95[1], 4)}]</small>` : 's/d');
  const lect = (x) => (!x ? '' : x.ic95[1] < 0 ? Lg('mejora', 'improves') : x.ic95[0] > 0 ? Lg('empeora', 'worse') : Lg('no concluyente', 'inconclusive'));
  function sDistribucion() {
    cargarRS();
    if (estRS !== 'listo') return `<p class="adi-nota">${estRS === 'error' ? Lg('No se pudieron leer los diagnósticos en sombra.', 'Could not read the shadow diagnostics.') : Lg('Cargando…', 'Loading…')}</p>`;
    const NOM = {b1x2: 'Brier 1X2', o25: Lg('Brier más de 2,5', 'Brier over 2.5'), btts: Lg('Brier ambos marcan', 'Brier BTTS'), ll: Lg('Log loss marcador', 'Score log loss'), crps: Lg('CRPS total de goles', 'Total goals CRPS'), energy: Lg('Energy score del marcador', 'Score energy score'), variogram: Lg('Variogram score (p 0,5)', 'Variogram score (p 0.5)')};
    let h = `<p class="adi-ej" style="overflow-wrap:anywhere">◐ ${esc(Lg('EN SOMBRA: diagnóstico, no cambia nada de lo publicado. Pasar a producción requiere la aprobación de FAVIO.', 'SHADOW: diagnostic only, nothing published changes. Production needs FAVIO\'s approval.'))}</p>`;
    if (RS) {
      const inc = RS.incoherencia_1x2_pp && RS.incoherencia_1x2_pp.v2;
      h += `<div class="adi-kpis amd-k4">${kpi(Lg('Partidos evaluados', 'Matches evaluated'), nf(RS.n_evaluados), `${nf(RS.semanas)} ${Lg('semanas', 'weeks')} · ${Lg('después de', 'after')} ${esc(RS.corte_v2)}`)}${kpi(Lg('1X2 publicado vs matriz de goles', 'Published 1X2 vs goals matrix'), inc ? nf(inc.mediana, 2) + ' pp' : 's/d', inc ? `p90 ${nf(inc.p90, 2)} · máx ${nf(inc.max, 2)} pp (AD-E121)` : '')}${kpi(Lg('Abstenciones (m = 0 < t)', 'Abstentions (m = 0 < t)'), nf(Object.values(RS.abstenciones || {}).reduce((a, b) => a + b, 0)), Lg('sin epsilon silencioso', 'no silent epsilon'))}${kpi(Lg('Cola fuera de la malla', 'Tail outside grid'), RS.cola_max_fuera_malla != null ? RS.cola_max_fuera_malla.toExponential(1) : 's/d', '0..15 × 0..15')}</div>`;
      const fila = (k) => `<tr><td>${NOM[k]}</td><td>${dif(RS.r_menos_q.v2[k])}</td><td>${dif(RS.r_menos_q['4060'][k])}</td><td>${dif(RS.v2r_menos_4060r[k])}</td></tr>`;
      h += card(Lg('Reconciliación r = q·t/m (menor es mejor)', 'Reconciliation r = q·t/m (lower is better)'), tabla([Lg('Métrica', 'Metric'), Lg('r − q (objetivo v2)', 'r − q (v2 target)'), Lg('r − q (objetivo 40/60)', 'r − q (40/60 target)'), Lg('r v2 − r 40/60', 'r v2 − r 40/60')], Object.keys(NOM).map(fila)) + `<p class="adi-nota">${Lg('Verde: el intervalo queda entero debajo de cero. IC 95 % por bootstrap de semanas.', 'Green: the whole interval is below zero. 95% CI by week bootstrap.')}</p>`);
      const pit = RS.pit_total_goles_deciles || {}, sv = pit.v2_r || [], esp = sv.reduce((a, b) => a + b, 0) / 10, mx = Math.max(1, ...sv);
      h += card(Lg('PIT discreto aleatorizado · total de goles (r, objetivo v2)', 'Randomized discrete PIT · total goals (r, v2 target)'), `<div class="amd-hist">${sv.map((v, i) => `<div><span class="amd-hb"><i style="height:${100 * v / mx}%;background:#22D3EE" title="${v}"></i></span><small>${i / 10}</small></div>`).join('')}</div><p class="adi-nota">${Lg(`Con una distribución bien calibrada cada decil tendría unos ${nf(esp)} partidos. Deciles bajos con menos casos sugieren que el modelo se queda corto en goles; es una pista, no una causa.`, `A calibrated distribution would put about ${nf(esp)} matches in each decile. Fewer cases in low deciles suggest the model under-predicts goals; a hint, not a cause.`)}</p>`);
    }
    if (GS) {
      const pr = GS.prueba, e = GS.entrenamiento, w = Array.isArray(e.w_elegido) ? e.w_elegido : [e.w_elegido, 0];
      h += card(Lg('Candidato: goles encogidos hacia la liga', 'Candidate: goals shrunk towards league'), `<p class="adi-nota">λ' = ${nf(w[0], 1)}·λ ${Lg('del modelo', 'model')} + ${nf(1 - w[0], 1)}·${Lg('promedio de la liga', 'league mean')}${w[1] ? Lg(', con factor de calibración en línea', ', with online calibration factor') : ''}. ${Lg(`Elegido con ${nf(e.n)} partidos (${e.desde} a ${e.hasta}); probado una vez con ${nf(pr.n)} (${pr.desde} a ${pr.hasta}).`, `Chosen on ${nf(e.n)} matches (${e.desde} to ${e.hasta}); tested once on ${nf(pr.n)} (${pr.desde} to ${pr.hasta}).`)}</p>` +
        tabla([Lg('Métrica', 'Metric'), Lg('Actual', 'Current'), Lg('Candidato', 'Candidate'), Lg('Frecuencia de la liga', 'League frequency'), Lg('Candidato − actual', 'Candidate − current'), Lg('Candidato − liga', 'Candidate − league')],
          ['o25', 'btts', 'll'].map((k) => `<tr><td>${NOM[k]}</td><td>${nf(pr.medias.m1[k], 4)}</td><td>${nf(pr.medias.mw[k], 4)}</td><td>${pr.medias.b[k] != null ? nf(pr.medias.b[k], 4) : '—'}</td><td>${dif(pr.encogido_menos_actual[k])}<small>${lect(pr.encogido_menos_actual[k])}</small></td><td>${pr.encogido_menos_liga[k] ? dif(pr.encogido_menos_liga[k]) : '—'}</td></tr>`)) +
        tabla([Lg('Banda de "más de 2,5"', '"Over 2.5" band'), 'n', Lg('Predicho', 'Predicted'), Lg('Observado', 'Observed')], Object.entries(pr.calibracion_mas25_encogido).map(([b, v]) => `<tr><td>${esc(b)}</td><td>${nf(v.n)}</td><td>${nf(v.predicho, 1)} %</td><td>${nf(v.observado, 1)} %</td></tr>`)) +
        tabla([Lg('Liga', 'League'), 'n', Lg('Más de 2,5: candidato − actual', 'Over 2.5: candidate − current'), Lg('Ambos marcan: candidato − actual', 'BTTS: candidate − current')], Object.entries(pr.por_liga).map(([c, v]) => `<tr><td>${esc((S.CC && S.CC[c] && S.CC[c].n) || c)}</td><td>${nf(v.n)}</td><td>${dif(v.o25)}</td><td>${dif(v.btts)}</td></tr>`)));
      const sn = pr.sensibilidad, n4 = (v) => `${v > 0 ? '+' : ''}${nf(v, 4)}`;
      const om = pr.otros_mercados_menos_actual, NOMx = {o15: Lg('Brier más de 1,5', 'Brier over 1.5'), o35: Lg('Brier más de 3,5', 'Brier over 3.5'), lm: Lg('Brier marca el local', 'Brier home scores'), vm: Lg('Brier marca el visitante', 'Brier away scores')};
      if (om) h += card(Lg('Otros mercados de goles (candidato − actual)', 'Other goal markets (candidate − current)'), tabla([Lg('Métrica', 'Metric'), Lg('Candidato − actual', 'Candidate − current')], Object.keys(NOMx).filter((k) => om[k]).map((k) => `<tr><td>${NOMx[k]}</td><td>${dif(om[k])}</td></tr>`)));
      const wf = pr.walk_forward_mensual;
      if (wf) h += card(Lg('Walk-forward mensual: w elegido cada mes solo con lo anterior', 'Monthly walk-forward: w chosen each month from past data only'),
        `<p class="adi-nota">${esc(Lg(`Mejor que lo actual en ${wf.meses_mejor_que_actual.o25} de ${wf.meses_mejor_que_actual.de} meses (más de 2,5) y ${wf.meses_mejor_que_actual.btts} de ${wf.meses_mejor_que_actual.de} (ambos marcan).`, `Better than current in ${wf.meses_mejor_que_actual.o25} of ${wf.meses_mejor_que_actual.de} months (over 2.5) and ${wf.meses_mejor_que_actual.btts} of ${wf.meses_mejor_que_actual.de} (BTTS).`))}</p>` +
        tabla([Lg('Mes', 'Month'), 'n', 'w', Lg('Más de 2,5 − actual', 'Over 2.5 − current'), Lg('Ambos − actual', 'BTTS − current'), Lg('Más de 2,5 − liga', 'Over 2.5 − league'), Lg('Ambos − liga', 'BTTS − league')],
          wf.meses.map((x) => `<tr><td>${esc(x.mes)}</td><td>${nf(x.n)}</td><td>${nf(x.w, 1)}</td><td>${n4(x.o25)}</td><td>${n4(x.btts)}</td><td>${n4(x.o25_liga)}</td><td>${n4(x.btts_liga)}</td></tr>`)));
      if (sn) h += card(Lg('Sensibilidad del candidato (informativa, no cambia el w elegido)', 'Candidate sensitivity (informative, w unchanged)'),
        tabla([Lg('Prueba', 'Check'), Lg('Más de 2,5: candidato − actual', 'Over 2.5: candidate − current'), Lg('Ambos marcan: candidato − actual', 'BTTS: candidate − current')],
          [...Object.entries(sn.vecinos_w || {}).map(([k, v]) => `<tr><td>${esc(k.replace('cal=1', Lg('con factor', 'with factor')).replace('cal=0', Lg('sin factor', 'no factor')))}</td><td>${n4(v.o25)}</td><td>${n4(v.btts)}</td></tr>`),
           ...Object.entries(sn.ic95_por_bloque || {}).map(([k, v]) => `<tr><td>${esc(Lg('IC con bloques de ', 'CI with blocks of ') + k)}</td><td><small>[${nf(v.o25[0], 4)}; ${nf(v.o25[1], 4)}]</small></td><td><small>[${nf(v.btts[0], 4)}; ${nf(v.btts[1], 4)}]</small></td></tr>`),
           ...Object.entries(sn.tercios || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${n4(v.o25)}</td><td>${n4(v.btts)}</td></tr>`)]));
    }
    return h;
  }

  /* ================= vista ================= */
  const SECS = () => [['validacion', Lg('Validación global', 'Global validation')], ['registro', Lg('Registro y gobierno', 'Registry & governance')], ['consenso', Lg('Consenso de modelos', 'Model consensus')], ['matriz', Lg('Matriz histórica', 'Historical matrix')], ['estres', 'Stress Test'], ['distribucion', Lg('Distribución de goles', 'Goals distribution')], ['deriva', Lg('Deriva de rendimiento', 'Performance drift')]];
  const RENDER = {validacion: sValidacion, registro: sRegistro, consenso: sConsenso, matriz: sMatriz, estres: sEstres, distribucion: sDistribucion, deriva: sDeriva};
  function vista(arg) {
    const sub = String(arg || '').replace(/^modelos-?/, '') || 'validacion', sec = RENDER[sub] ? sub : 'validacion';
    cargar();
    let cuerpo;
    if (estD === 'listo') { try { cuerpo = RENDER[sec](); } catch (e) { cuerpo = `<p class="adi-ej" role="alert">${Lg('No se pudo armar esta sección', 'Could not build this section')}: ${esc(e && e.message || '')}</p>`; } }
    else cuerpo = `<p class="adi-nota">${estD === 'error' ? Lg('No se pudo leer data/modelos/panel_006.json.', 'Could not read data/modelos/panel_006.json.') : Lg('Cargando…', 'Loading…')}</p>`;
    return `<div class="adx"><div class="adi amd"><nav class="migas"><a href="#admin">${Lg('Administración', 'Admin')}</a><span>›</span><span>AD Model Intelligence</span></nav>
      <header class="adx-head"><div><p class="adx-ruta">AD MODEL INTELLIGENCE · ${Lg('ORDEN 006', 'ORDER 006')}</p><h1>${esc(SECS().find(([k]) => k === sec)[1])}</h1><p class="adi-nota">${Lg('Validación, gobierno y comportamiento de los modelos con datos reales. Lo publicado y lo reconstruido van aparte. Ningún modelo nuevo pasa a producción sin la aprobación de FAVIO.', 'Validation, governance and behaviour of models with real data. Published and reconstructed are kept apart. No new model goes live without FAVIO approval.')}${D ? ` <span class="amd-gen">${Lg('Datos', 'Data')}: ${esc(D.generado)}</span>` : ''}</p></div></header>
      <nav class="adi-nav" aria-label="${Lg('Secciones de AD Model Intelligence', 'AD Model Intelligence sections')}">${SECS().map(([k, t]) => `<a href="#admin-modelos-${k}" class="${k === sec ? 'on' : ''}" ${k === sec ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>${cuerpo}</div></div>`;
  }
  const vAdm = V.admin;
  V.admin = (arg) => (/^modelos/.test(String(arg || '')) ? vista(arg) : (fn(vAdm) ? vAdm(arg) : ''));

  const d0 = A.despues;
  A.despues = (v) => {
    if (fn(d0)) d0(v);
    if (v === 'admin') { const n = document.querySelector('#app .adx-tabs'); if (n && !n.querySelector('[href="#admin-modelos"]')) n.insertAdjacentHTML('beforeend', `<a href="#admin-modelos" style="--dc:#A78BFA"><b>Model Intelligence</b><span>${Lg('Validación, modelos, consenso, deriva', 'Validation, models, consensus, drift')}</span></a>`); }
  };
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest('.amd')) return;
    if (t.dataset.amde) { const s = ES(); s[t.dataset.amde] = +t.value; const lab = document.querySelector(`[data-amdv="${t.dataset.amde}"]`); if (lab) lab.textContent = t.dataset.amde === 'mu' ? nf(s.mu, 2) : `±${s.v} %`; const r = document.getElementById('amd-er'); if (r) r.innerHTML = estresRes(); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest('.amd') || !t.dataset.amdd) return;
    const u = U.amdD || (U.amdD = {}); u[t.dataset.amdd] = t.value; A.rerender();
  });

  const css = document.createElement('style');
  css.textContent = `.amd .adi-card h3{margin:0 0 10px;font-size:var(--t4,14px)}
.amd-k4{grid-template-columns:repeat(2,minmax(0,1fr))}
.amd-g2{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);margin:0 0 12px;align-items:start}.amd-g2>.adi-card{margin:0}
.amd-svg{max-width:560px;margin:0 auto}.amd-svg text{fill:#8F9DBB;font-size:9px}.amd-gr{stroke:#1E2D48;stroke-width:1}.amd-id{stroke:#B6C3DE;stroke-dasharray:4 4;stroke-width:1}.amd-rango{fill:#22D3EE;fill-opacity:.08}
.amd-ley{display:flex;flex-wrap:wrap;gap:6px 12px;margin:6px 0 0;font-size:var(--t1,11px);color:#B6C3DE}.amd-ley span{display:inline-flex;align-items:center;gap:5px}.amd-ley i{display:inline-block;width:12px;height:4px;border-radius:2px}.amd-idl{border-top:1px dashed #B6C3DE;height:0!important}
.amd-fuera td{background:rgba(247,169,171,.06)}.amd-mejor td{background:rgba(34,211,238,.07)}
.amd-bar{display:block;min-width:60px;height:8px;background:#1A2740;border-radius:4px;overflow:hidden}.amd-bar i{display:block;height:100%;border-radius:4px}
.amd-flujo{list-style:none;margin:0 0 10px;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.amd-flujo li{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;font-size:var(--t1,11px);color:#8F9DBB;min-width:0}
.amd-flujo b{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;border:2px solid #2B3D5E;color:#8F9DBB}
.amd-flujo .ok b{border-color:#1F9D63;background:#0F3B2A;color:#8FE6B5}.amd-flujo .ko b{border-color:#B4434C;background:#3A1419;color:#F7A9AB}.amd-flujo .av b{border-color:#C79A2B;background:#2a1f08;color:#FFD892}
.amd-li{margin:0;padding-left:18px;font-size:var(--t2,12px);line-height:1.55;color:#C9D4EA}
.amd-form{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}.amd-form label{display:flex;flex-direction:column;gap:6px;font-size:var(--t2,12px);color:#B6C3DE;min-width:0}
.amd-form select{min-height:44px;background:#0A1222;color:#E6EDF7;border:1px solid #2B3D5E;border-radius:10px;padding:6px 10px;max-width:100%}.amd-form input[type=range]{width:100%;min-height:32px;accent-color:#22D3EE}
.amd-escs{display:grid;gap:8px;grid-template-columns:minmax(0,1fr);margin:0 0 12px}
.amd-esc{background:#111A2E;border:1px solid #243553;border-radius:14px;padding:12px;display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center}
.amd-esc span{color:#B6C3DE;font-size:var(--t2,12px)}.amd-esc small{grid-row:2;color:#8F9DBB;font-size:var(--t1,11px)}.amd-esc b{grid-row:1/3;grid-column:2;font-size:var(--t6,20px);font-variant-numeric:tabular-nums}
.amd-esc.on{border-color:#22D3EE;box-shadow:0 0 0 1px #22D3EE inset,0 0 18px rgba(34,211,238,.15)}.amd-esc.on b{color:#22D3EE}
.amd-hist{display:flex;gap:6px;align-items:flex-end;height:130px;padding:4px 0}.amd-hist>div{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;height:100%;min-width:0}
.amd-hb{flex:1;width:100%;display:flex;gap:2px;align-items:flex-end}.amd-hb i{flex:1;border-radius:3px 3px 0 0;min-height:1px}.amd-hist small{color:#8F9DBB;font-size:var(--t1,11px)}
.amd-gen{display:inline-block;color:#8F9DBB}
.amd-cat{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:8px}.amd-cat li{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(60px,1fr) auto;gap:8px;align-items:center;font-size:var(--t2,12px)}.amd-cat small{display:block;color:#8F9DBB;font-size:var(--t1,11px)}
@media (min-width:640px){.amd-escs{grid-template-columns:repeat(3,minmax(0,1fr))}.amd-esc{grid-template-columns:1fr}.amd-esc small{grid-row:auto}.amd-esc b{grid-row:auto;grid-column:auto}.amd-flujo{grid-template-columns:repeat(6,minmax(0,1fr))}.amd-form{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}}
@media (min-width:1024px){.amd-k4{grid-template-columns:repeat(4,minmax(0,1fr))}.amd-g2{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  document.head.appendChild(css);
  A.adminModelos = {vista, ks, VERSION: 'AD Model Intelligence v1 (orden 006)'};
})();
