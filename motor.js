/* AD PREDICTIVE INTELLIGENCE ENGINE · paso 1 y 2 (orden de FAVIO, 2026-12-04)
   En #modelos suma dos bloques:
   1) Registro de predicciones antes del partido (data/registro_modelo.json): versiones con sello encadenado y su evaluación.
   2) Factores probados (data/factores.json): cada factor sumado al modelo v2 y medido en validación; solo queda si mejora. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.V.modelos) return;
  const {V, esc} = A;
  const en = () => (window.ADI18N && window.ADI18N.lang && window.ADI18N.lang() === 'en');
  const L = (es, eng) => (en() ? eng : es);
  const loc = () => (en() ? 'en-GB' : 'es-AR');
  const n4 = (x) => (x == null ? '—' : Number(x).toLocaleString(loc(), {minimumFractionDigits: 4, maximumFractionDigits: 4}));
  const pc = (x) => (x == null ? '—' : Math.round(100 * x) + ' %');
  const cache = {};
  const carga = (u) => cache[u] || (cache[u] = fetch(u, {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null));

  /* E3 de la revisión semanal (8-dic): el Brier del registro con su intervalo del 95 % y aviso de muestra chica,
     para no leer como fracaso (ni como éxito) un número con pocos partidos. VAL_V2 = Brier de validación (data/modelo_v2.json). */
  const VAL_V2 = 0.5955, MUESTRA_MIN = 300;
  const rango = (ic, f) => (ic && ic.length === 2 ? `${f(ic[0])}–${f(ic[1])}` : '');
  function avisoMuestra(ev) {
    if (!ev || !ev.n || ev.n >= MUESTRA_MIN) return '';
    const ic = ev.brier_ic95, dentro = ic && ic[0] <= VAL_V2 && VAL_V2 <= ic[1];
    const txt = ic
      ? (dentro
        ? L(`Con ${ev.n} partidos el Brier real puede estar entre ${n4(ic[0])} y ${n4(ic[1])} (95 %). Ese rango incluye el ${n4(VAL_V2)} de la validación con 4.228 partidos: todavía no hay evidencia de que el modelo rinda distinto en partidos reales. Hacen falta unos ${MUESTRA_MIN} para sacar conclusiones.`,
          `With ${ev.n} matches the true Brier can be anywhere between ${n4(ic[0])} and ${n4(ic[1])} (95%). That range includes the ${n4(VAL_V2)} of the 4,228-match validation: there is no evidence yet that the model performs differently on real matches. About ${MUESTRA_MIN} are needed to draw conclusions.`)
        : L(`Con ${ev.n} partidos el Brier real puede estar entre ${n4(ic[0])} y ${n4(ic[1])} (95 %), fuera del ${n4(VAL_V2)} de la validación. Es una señal para revisar, no una conclusión: la muestra es chica.`,
          `With ${ev.n} matches the true Brier can be anywhere between ${n4(ic[0])} and ${n4(ic[1])} (95%), outside the ${n4(VAL_V2)} of the validation. It is a signal to review, not a conclusion: the sample is small.`))
      : L(`Muestra chica (${ev.n} partidos): el número todavía puede moverse mucho. Hacen falta unos ${MUESTRA_MIN} para sacar conclusiones.`, `Small sample (${ev.n} matches): the figure can still move a lot. About ${MUESTRA_MIN} are needed to draw conclusions.`);
    return `<p class="sub aviso-muestra" role="note" style="border-left:3px solid var(--cy,#00E5FF);padding:4px 0 4px 8px;margin:6px 0"><b>${L('Muestra chica.', 'Small sample.')}</b> ${txt}</p>`;
  }
  A.avisoMuestraRegistro = avisoMuestra;

  function bloqueRegistro(R) {
    if (!R) return `<p class="sub">${L('El registro todavía no está disponible.', 'The log is not available yet.')}</p>`;
    const ev = R.evaluacion || {}, n = (R.predicciones || []).length, parts = new Set((R.predicciones || []).map((e) => e.i)).size;
    const cal = (ev.calibracion || []).map((c) => `<tr><td>${esc(c.rango)}</td><td>${c.n}</td><td>${pc(c.pred)}</td><td>${pc(c.real)}</td></tr>`).join('');
    return `<p class="sub">${L(`Simulacro: desde el 4 de diciembre de 2026, cada partido próximo queda con su predicción congelada antes de empezar. Antes de cada partido guardamos la probabilidad del modelo v2 con fecha y hora. No se borra ni se corrige nada: si la probabilidad cambia, se agrega una versión nueva, y cada entrada lleva un sello encadenado (sha256) que delata cualquier cambio posterior. Al terminar el partido se evalúa con la última versión anterior al inicio.`, `Drill: since 4 December 2026, every upcoming match has its prediction frozen before kick-off. Before each match we store the v2 model probability with date and time. Nothing is deleted or corrected: if the probability changes, a new version is added, and each entry carries a chained seal (sha256) that reveals any later change. After the match, it is scored with the last version before kick-off.`)}</p>
    <div class="kpis" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0">
      <div class="card" style="padding:8px 12px"><b>${n}</b><div class="sub">${L('versiones registradas', 'logged versions')}</div></div>
      <div class="card" style="padding:8px 12px"><b>${parts}</b><div class="sub">${L('partidos', 'matches')}</div></div>
      <div class="card" style="padding:8px 12px"><b>${ev.n || 0}</b><div class="sub">${L('ya evaluados', 'already scored')}</div></div>
      <div class="card" style="padding:8px 12px"><b>${ev.brier != null ? n4(ev.brier) : '—'}</b><div class="sub">Brier ${L('(0,667 al azar)', '(0.667 random)')}${ev.brier_ic95 ? `<br>${L('IC 95 %', '95% CI')} ${rango(ev.brier_ic95, n4)}` : ''}</div></div>
      <div class="card" style="padding:8px 12px"><b>${ev.acierto != null ? pc(ev.acierto) : '—'}</b><div class="sub">${L('acierto del favorito', 'favourite hit rate')}${ev.acierto_ic95 ? `<br>${L('IC 95 %', '95% CI')} ${rango(ev.acierto_ic95, pc)}` : ''}</div></div>
    </div>
    ${avisoMuestra(ev)}
    <div class="sub" style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"><span class="pill">1 · ${L('Previa (activa)', 'Pre-match (active)')}</span><span class="pill" style="opacity:.6">2 · ${L('Alineación probable (con API-Football)', 'Probable line-up (with API-Football)')}</span><span class="pill" style="opacity:.6">3 · ${L('Alineación confirmada (con API-Football)', 'Confirmed line-up (with API-Football)')}</span></div>
    ${ev.n ? '' : `<p class="sub">${L('Todavía no terminó ningún partido registrado antes de empezar: la evaluación aparece sola a medida que se juegan.', 'No logged match has finished yet: scores appear as matches are played.')}</p>`}
    ${cal ? `<div class="scroll"><table class="t" style="font-size:12px"><thead><tr><th>${L('Probabilidad dicha', 'Stated probability')}</th><th>n</th><th>${L('Promedio dicho', 'Mean stated')}</th><th>${L('Pasó de verdad', 'Actually happened')}</th></tr></thead><tbody>${cal}</tbody></table></div>` : ''}
    <p class="sub"><span class="dtag dtag-calc">${L('Estadística calculada', 'Calculated statistic')}</span> ${L('Actualizado', 'Updated')} ${esc((R.actualizado || '').replace('T', ' ').replace('Z', ' UTC'))} · <a href="data/registro_modelo.json" target="_blank" rel="noopener">${L('registro completo (JSON)', 'full log (JSON)')}</a></p>`;
  }

  function bloqueFactores(Fx) {
    if (!Fx) return `<p class="sub">${L('El estudio de factores todavía no está disponible.', 'The factor study is not available yet.')}</p>`;
    const col = {mejora: 'var(--pos)', empeora: 'var(--neg)'};
    const ver = (v) => ({mejora: L('Mejora', 'Improves'), empeora: L('Empeora', 'Worsens'), 'sin efecto comprobado': L('Sin efecto comprobado', 'No proven effect')}[v] || v);
    const fil = Fx.factores.map((f) => `<tr><td style="text-align:left">${esc(f.factor)}</td><td>${(f.dif > 0 ? '+' : '') + n4(f.dif)}</td><td>[${n4(f.ic95[0])}; ${n4(f.ic95[1])}]</td><td style="color:${col[f.veredicto] || 'inherit'}"><b>${esc(ver(f.veredicto))}</b></td></tr>`).join('');
    const np = Object.entries(Fx.no_probados || {}).map(([k, v]) => `<li><b>${esc(k.replace(/_/g, ' '))}:</b> ${esc(v)}</li>`).join('');
    const nMej = Fx.factores.filter((f) => f.veredicto === 'mejora').length;
    return `<p class="sub">${L(`Cada factor se suma por separado al modelo v2 (Brier ${n4(Fx.base.brier)}), se reentrena con ${Fx.n_entrenamiento.toLocaleString(loc())} partidos anteriores al ${esc(Fx.corte)} y se mide en ${Fx.n_validacion.toLocaleString(loc())} posteriores. Diferencia negativa = mejora. Solo entra al modelo si todo su intervalo del 95 % queda por debajo de 0.`, `Each factor is added separately to the v2 model (Brier ${n4(Fx.base.brier)}), retrained on ${Fx.n_entrenamiento.toLocaleString(loc())} matches before ${esc(Fx.corte)} and measured on ${Fx.n_validacion.toLocaleString(loc())} later ones. Negative difference = improvement. It only joins the model if its whole 95% interval is below 0.`)}</p>
    <div class="scroll"><table class="t" style="font-size:12px"><thead><tr><th style="text-align:left">${L('Factor', 'Factor')}</th><th>${L('Diferencia de Brier', 'Brier difference')}</th><th>IC 95 %</th><th>${L('Resultado', 'Result')}</th></tr></thead><tbody>${fil}
    <tr><td style="text-align:left"><i>${L('Todos juntos', 'All together')}</i></td><td>${(Fx.todos_juntos.dif > 0 ? '+' : '') + n4(Fx.todos_juntos.dif)}</td><td>[${n4(Fx.todos_juntos.ic95[0])}; ${n4(Fx.todos_juntos.ic95[1])}]</td><td>${Fx.todos_juntos.ic95[0] > 0 ? `<b style="color:var(--neg)">${L('Empeora', 'Worsens')}</b>` : '—'}</td></tr></tbody></table></div>
    <p class="sub">${nMej ? L(`${nMej} factor(es) mejoran y pasan al modelo.`, `${nMej} factor(s) improve and join the model.`) : L('Conclusión: ninguno de estos factores mejora al modelo v2 de forma comprobada. Su información ya está en la fuerza de los equipos (Elo y Dixon-Coles). Sumarlos todos juntos empeora, por sobreajuste. Por eso no se suman: el modelo solo cambia cuando hay prueba.', 'Conclusion: none of these factors improves the v2 model in a proven way. Their information is already in team strength (Elo and Dixon-Coles). Adding them all together makes it worse, through overfitting. So they are not added: the model only changes with proof.')}</p>
    <details><summary>${L('Factores que todavía no se pueden probar y por qué', 'Factors that cannot be tested yet, and why')}</summary><ul class="sub">${np}</ul></details>
    <p class="sub"><span class="dtag dtag-calc">${L('Estadística calculada', 'Calculated statistic')}</span> ${L('Datos: football-data.org (plan gratuito). Método propio.', 'Data: football-data.org (free plan). Own method.')} ${esc(Fx.generado)}</p>`;
  }


  /* ---------- #motor: Rendimiento del modelo (pedido de FAVIO, 2026-12-04) ---------- */
  function svgCal(cal) {
    const W = 300, H = 300, pd = 34, X = (v) => pd + v * (W - pd - 10), Y = (v) => H - pd - v * (H - pd - 10);
    const pts = cal.map((c) => [c.dicho, c.real, c.n]);
    const ticks = [0, .2, .4, .6, .8, 1];
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Curva de calibración: probabilidad dicha contra frecuencia real', 'Calibration curve: stated probability vs actual frequency')}" style="width:100%;max-width:360px;height:auto;display:block">
      ${ticks.map((t) => `<line x1="${X(0)}" x2="${X(1)}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" stroke-width=".6"/><text x="${pd - 5}" y="${Y(t) + 4}" text-anchor="end" font-size="10" fill="var(--mute)">${Math.round(t * 100)}</text><text x="${X(t)}" y="${H - pd + 14}" text-anchor="middle" font-size="10" fill="var(--mute)">${Math.round(t * 100)}</text>`).join('')}
      <line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="#8c9ab6" stroke-dasharray="4 4"/>
      <polyline fill="none" stroke="#00E5FF" stroke-width="2.2" points="${pts.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ')}"/>
      ${pts.map(([a, b, n]) => `<circle cx="${X(a).toFixed(1)}" cy="${Y(b).toFixed(1)}" r="${Math.max(3, Math.min(7, Math.sqrt(n) / 12)).toFixed(1)}" fill="#00E5FF"><title>${L('dicho', 'stated')} ${Math.round(a * 100)} % · ${L('real', 'actual')} ${Math.round(b * 100)} % · n ${n}</title></circle>`).join('')}
      <text x="${X(.5)}" y="${H - 4}" text-anchor="middle" font-size="11" fill="var(--mute)">${L('Probabilidad dicha (%)', 'Stated probability (%)')}</text>
      <text x="10" y="${Y(.5)}" text-anchor="middle" font-size="11" fill="var(--mute)" transform="rotate(-90 10 ${Y(.5)})">${L('Pasó de verdad (%)', 'Actually happened (%)')}</text></svg>`;
  }


  function bloqueVentanas(Vx) {
    if (!Vx) return `<p class="sub">${L('El experimento todavía no está disponible.', 'The experiment is not available yet.')}</p>`;
    const sel = Vx.ventanas.filter((v) => v.grupo === 'ventana' || v.grupo === 'decaimiento');
    const lo = 0.595, hi = 0.645, w = (b) => Math.max(2, Math.min(100, 100 * (b - lo) / (hi - lo)));
    const best = Math.min(...sel.map((v) => v.brier_sola));
    const et = (v) => (v.grupo === 'ventana' ? L(`Últimos ${v.n}`, `Last ${v.n}`) : L(`Con decaimiento, vida media ${v.n}`, `Decay, half-life ${v.n}`));
    const barras = sel.map((v) => `<div style="display:grid;grid-template-columns:minmax(0,11em) minmax(0,1fr) 4.2em;gap:8px;align-items:center;margin:5px 0;font-size:12.5px">
      <span>${esc(et(v))}</span><div class="b2" style="height:9px"><i style="width:${w(v.brier_sola).toFixed(1)}%;background:${v.brier_sola === best ? 'var(--cy)' : v.grupo === 'ventana' ? '#3B82F6' : '#8B5CF6'}"></i></div><b style="text-align:right;font-variant-numeric:tabular-nums">${n4(v.brier_sola)}</b></div>`).join('');
    const ver = (x) => ({mejora: L('Mejora', 'Improves'), empeora: L('Empeora', 'Worsens'), 'sin efecto comprobado': L('Sin efecto', 'No effect')}[x] || x);
    const fil = Vx.ventanas.map((v) => `<tr><td style="text-align:left">${esc(v.factor)}</td><td>${n4(v.brier_sola)}</td><td>${(v.dif > 0 ? '+' : '') + n4(v.dif)}</td><td style="color:${v.veredicto === 'mejora' ? 'var(--pos)' : v.veredicto === 'empeora' ? 'var(--neg)' : 'inherit'}">${esc(ver(v.veredicto))}</td></tr>`).join('');
    const nm = Vx.ventanas.filter((v) => v.veredicto === 'mejora').length;
    const np = Object.entries(Vx.no_probados || {}).map(([k, v]) => `<li><b>${esc(k.replace(/_/g, ' '))}:</b> ${esc(v)}</li>`).join('');
    return `<p class="sub">${L('Pregunta de FAVIO: ¿conviene mirar los últimos 5, 10 o 20 partidos? Cada barra es un modelo que usa SOLO esa ventana (más corta = mejor). Como referencia, el modelo v2 completo da', 'FAVIO\'s question: should we look at the last 5, 10 or 20 matches? Each bar is a model using ONLY that window (shorter = better). For reference, the full v2 model scores')} <b>${n4(Vx.base.brier)}</b> ${L('y el azar 0,667.', 'and random 0.667.')}</p>
      ${barras}
      <p class="sub" style="margin-top:8px"><b>${L('Respuesta:', 'Answer:')}</b> ${L('5 partidos es poco: se equivoca bastante más (0,630). Mejora hasta 20–50 partidos (0,605–0,608), y lo mejor es usar muchos partidos dando más peso a los recientes (decaimiento con vida media de 20: 0,604). Pero ninguna ventana mejora al modelo v2, que ya usa toda la historia con ese criterio (Elo y Dixon-Coles). Sumarle la forma de 5, 10 o 20 partidos no cambia el error.', '5 matches is too few: it errs clearly more (0.630). It improves up to 20–50 matches (0.605–0.608), and the best is to use many matches giving more weight to recent ones (decay, half-life 20: 0.604). But no window improves the v2 model, which already uses the whole history that way (Elo and Dixon-Coles). Adding 5, 10 or 20-match form does not change the error.')}${nm ? '' : ''}</p>
      <details><summary>${L('Detalle de las 20 pruebas (ventanas, goles, sobre lo esperado, local y visitante)', 'Detail of the 20 tests (windows, goals, above expectation, home and away)')}</summary><div class="scroll"><table class="t" style="font-size:12px"><thead><tr><th style="text-align:left">${L('Variable', 'Variable')}</th><th>${L('Sola', 'Alone')}</th><th>${L('Sumada al v2', 'Added to v2')}</th><th>${L('Resultado', 'Result')}</th></tr></thead><tbody>${fil}</tbody></table></div></details>
      <details><summary>${L('Lo que falta probar y por qué', 'What is still to test, and why')}</summary><ul class="sub">${np}</ul></details>`;
  }

  function vistaMotor(M, R, Fx, Vx) {
    if (!M) return `<div class="vacio">${L('No se pudo cargar el rendimiento del modelo.', 'Model performance could not be loaded.')}</div>`;
    const T = Object.fromEntries(M.tabla.map((t) => [t.k, t]));
    const vers = [
      ['azar', L('Referencia: al azar (1/3 cada resultado)', 'Baseline: random (1/3 each outcome)'), L('—', '—')],
      ['A', L('v1 · Combinado 40 % Poisson + 60 % Elo', 'v1 · Combined 40% Poisson + 60% Elo'), '02/12/2026'],
      ['B', L('Componente: Dixon-Coles', 'Component: Dixon-Coles'), '04/12/2026'],
      ['C', L('Componente: Elo mejorado', 'Component: improved Elo'), '04/12/2026'],
      ['E', L('Combinado calibrado (sin momento)', 'Calibrated combination (no momentum)'), '04/12/2026'],
      ['Em', L('v2 · Dixon-Coles + Elo + momento, calibrado (actual)', 'v2 · Dixon-Coles + Elo + momentum, calibrated (current)'), '04/12/2026'],
    ].filter(([k]) => T[k]);
    const lo = 0.585, hi = 0.67, w = (b) => Math.max(2, Math.min(100, 100 * (b - lo) / (hi - lo)));
    const barras = vers.map(([k, n, f]) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) 4.5em;gap:8px;align-items:center;margin:6px 0">
        <div><div style="font-size:13px;display:flex;justify-content:space-between;gap:8px"><span>${esc(n)}</span><small class="sub" style="margin:0">${f}</small></div>
        <div class="b2" style="height:9px"><i style="width:${w(T[k].brier).toFixed(1)}%;background:${k === 'Em' ? 'var(--cy)' : k === 'azar' ? '#64748b' : '#3B82F6'}"></i></div></div>
        <b style="text-align:right;font-variant-numeric:tabular-nums">${n4(T[k].brier)}</b></div>`).join('');
    const filas = vers.map(([k, n]) => `<tr><td style="text-align:left">${esc(n)}</td><td>${n4(T[k].brier)}</td><td>${n4(T[k].logloss)}</td><td>${pc(T[k].acierto)}</td></tr>`).join('');
    const d = M.dif_E_menos_A || {};
    const ligas = Object.entries(M.por_liga || {}).map(([c, v]) => `<tr><td style="text-align:left">${esc((A.S && A.S.CC && A.S.CC[c] && A.S.CC[c].n) || c)}</td><td>${v.n}</td><td>${n4(v.A)}</td><td>${n4(v.E)}</td><td style="color:${v.E < v.A ? 'var(--pos)' : 'var(--neg)'}">${(v.E - v.A > 0 ? '+' : '') + n4(v.E - v.A)}</td></tr>`).join('');
    return `<h1>${L('Rendimiento del modelo', 'Model performance')}</h1>
      <p class="sub">${L(`Cómo mejora el modelo de AD Analytics, medido siempre con partidos que no vio al entrenarse: ${M.n_validacion.toLocaleString(loc())} partidos de liga entre el ${esc(M.desde)} y el ${esc(M.hasta)}. Brier: 0 es perfecto y 0,667 es tirar al azar; más bajo es mejor.`, `How the AD Analytics model improves, always measured on matches it did not see in training: ${M.n_validacion.toLocaleString(loc())} league matches from ${esc(M.desde)} to ${esc(M.hasta)}. Brier: 0 is perfect and 0.667 is random; lower is better.`)}</p>
      <div class="akg">
        <div class="ak ok"><span>${L('Brier del modelo actual (v2)', 'Current model Brier (v2)')}</span><b>${n4(T.Em && T.Em.brier)}</b><small>${L('antes', 'before')}: ${n4(T.A && T.A.brier)} (v1)</small></div>
        <div class="ak"><span>${L('Mejora v1 → v2', 'Improvement v1 → v2')}</span><b>${n4(d.media)}</b><small>IC 95 % [${n4(d.ic95 && d.ic95[0])}; ${n4(d.ic95 && d.ic95[1])}] · ${L('comprobada', 'proven')}</small></div>
        <div class="ak"><span>${L('Acierto del favorito', 'Favourite hit rate')}</span><b>${pc(T.Em && T.Em.acierto)}</b><small>${L('al azar', 'random')}: ${pc(T.azar && T.azar.acierto)}</small></div>
        <div class="ak"><span>Log loss</span><b>${n4(T.Em && T.Em.logloss)}</b><small>${L('antes', 'before')}: ${n4(T.A && T.A.logloss)} · ${L('al azar', 'random')}: 1,0986</small></div>
      </div>
      <section class="pan" style="margin:12px 0"><h2>${L('1. Evolución por versión', '1. Evolution by version')}</h2>${barras}
        <div class="scroll"><table class="t" style="font-size:12.5px;margin-top:8px"><thead><tr><th style="text-align:left">${L('Versión', 'Version')}</th><th>Brier</th><th>Log loss</th><th>${L('Acierto', 'Hit rate')}</th></tr></thead><tbody>${filas}</tbody></table></div>
        <p class="nota">${L('Las barras empiezan en 0,585 para que se vean las diferencias. Las mejoras en fútbol son de milésimas: por eso cada una se prueba con un intervalo de confianza.', 'Bars start at 0.585 so differences are visible. Improvements in football come in thousandths: that is why each one is tested with a confidence interval.')}</p></section>
      <div class="vs2" style="margin:12px 0">
        <section class="pan"><h2>${L('2. Calibración', '2. Calibration')}</h2><p class="sub">${L('Si el modelo dice 30 %, tiene que pasar cerca del 30 % de las veces. La línea punteada es la calibración perfecta.', 'If the model says 30%, it should happen about 30% of the time. The dashed line is perfect calibration.')}</p>${svgCal(M.calibracion_E || [])}</section>
        <section class="pan"><h2>${L('3. Por liga', '3. By league')}</h2><div class="scroll"><table class="t" style="font-size:12.5px"><thead><tr><th style="text-align:left">${L('Liga', 'League')}</th><th>n</th><th>v1</th><th>v2</th><th>${L('Cambio', 'Change')}</th></tr></thead><tbody>${ligas}</tbody></table></div><p class="nota">${L('Verde: la versión nueva se equivoca menos en esa liga.', 'Green: the new version errs less in that league.')}</p></section>
      </div>
      <section class="pan" style="margin:12px 0"><h2>${L('4. Aporte de cada factor probado', '4. Contribution of each tested factor')}</h2><div>${bloqueFactores(Fx)}</div></section>
      <section class="pan" style="margin:12px 0"><h2>${L('¿Últimos 5, 10 o 20 partidos? (experimento)', 'Last 5, 10 or 20 matches? (experiment)')}</h2><div>${bloqueVentanas(Vx)}</div></section>
      <section class="pan" style="margin:12px 0"><h2>${L('5. Simulacros: predicciones congeladas antes de cada partido', '5. Drills: predictions frozen before each match')}</h2><div>${bloqueRegistro(R)}</div></section>
      <section class="pan" style="margin:12px 0"><h2>${L('6. Cómo se busca la próxima mejora', '6. How the next improvement is found')}</h2>
        <ol class="sub" style="max-width:none">
          <li>${L('Todos los días a las 8:17 (hora argentina), el Research Lab vuelve a medir los factores con los datos nuevos y busca estudios y fuentes gratuitas. La IA propone variables y ajustes, con evidencia, costo y forma de validarlos.', 'Every day at 8:17 (Argentina time), the Research Lab re-measures factors with new data and looks for studies and free sources. AI proposes variables and adjustments, with evidence, cost and how to validate them.')}</li>
          <li>${L('Cada propuesta se prueba con los mismos partidos de validación: Brier antes y después, con intervalo del 95 %.', 'Each proposal is tested on the same validation matches: Brier before and after, with a 95% interval.')}</li>
          <li>${L('Solo entra al modelo si mejora de forma comprobada. Los porcentajes los calcula el modelo matemático, no la IA.', 'It only joins the model if it improves in a proven way. Percentages are computed by the mathematical model, not by AI.')}</li>
          <li>${L('Cada partido nuevo queda registrado antes de jugarse y se evalúa después: así se ve si la mejora se sostiene en partidos reales.', 'Every new match is logged before kick-off and scored afterwards: that shows whether the improvement holds in real matches.')}</li>
        </ol></section>
      <p class="sub"><span class="dtag dtag-calc">${L('Estadística calculada', 'Calculated statistic')}</span> ${L('Datos: football-data.org (plan gratuito). Modelo y método propios.', 'Data: football-data.org (free plan). Own model and method.')} ${esc(M.generado)} · <a href="#modelos">${L('Laboratorio de modelos', 'Model lab')}</a></p>`;
  }

  V.motor = function () {
    setTimeout(() => {
      Promise.all(['data/modelo_v2.json', 'data/registro_modelo.json', 'data/factores.json', 'data/ventanas.json'].map(carga)).then(([M, R, Fx, Vx]) => {
        const el = document.getElementById('motor-vista'); if (el) el.innerHTML = vistaMotor(M, R, Fx, Vx);
      });
    }, 0);
    return `<div id="motor-vista"><h1>${L('Rendimiento del modelo', 'Model performance')}</h1><p class="carga">${L('Cargando…', 'Loading…')}</p></div>`;
  };

  /* ---------- API interna versionada de AD Analytics (orden de 55 puntos, §48; pedido de FAVIO del 2026-12-04:
     Tactical y Creator se nutren de Analytics). Documentada en docs/API_INTERNA_ANALYTICS.md. Solo lectura. ---------- */
  const S = A.S;
  const pv = (p) => (p && p.m ? (p.m.e ? {p: p.m.e.slice(), modelo: 'v2'} : {p: [p.m.p1, p.m.px, p.m.p2], modelo: 'comb'}) : null);
  A.analytics = Object.freeze({
    version: '1.0',
    /** Probabilidad 1/X/2 del modelo vigente para un partido de clubes (id de football-data.org). */
    probabilidad(id) {
      const p = S && S.byId && S.byId.get(Number(id)); const x = pv(p); if (!x) return null;
      return {id: p.id, local: p.l, visitante: p.v, inicio: p.f, competicion: p.c, p1: x.p[0], px: x.p[1], p2: x.p[2],
        modelo: x.modelo, goles_esperados: p.m.e ? [p.m.eh, p.m.ea] : [p.m.lh, p.m.la],
        tipo: 'Estimación del modelo', fuente: 'Modelo AD Analytics sobre datos de football-data.org', datos_al: S.gen};
    },
    /** Partidos (con probabilidad) entre dos fechas ISO; por defecto, los próximos 7 días. */
    partidos(desde, hasta) {
      const d = desde || new Date().toISOString(), h = hasta || new Date(Date.now() + 7 * 864e5).toISOString();
      return (S.P || []).filter((p) => p.f >= d && p.f <= h).map((p) => A.analytics.probabilidad(p.id) || {id: p.id, local: p.l, visitante: p.v, inicio: p.f, competicion: p.c, modelo: null});
    },
    /** Cómo llega un equipo (indicador de momento, momento.js). */
    momento(equipoId) { return A.momentoEquipo ? A.momentoEquipo(equipoId) : null; },
    /** Datos del motor (promesas): rendimiento por versión, simulacros, factores y ventanas probadas. */
    rendimiento: () => carga('data/modelo_v2.json'),
    simulacros: () => carga('data/registro_modelo.json'),
    factores: () => carga('data/factores.json'),
    ventanas: () => carga('data/ventanas.json'),
    /** Cantidades exactas de datos con fuente y período (datos-hoy.js). */
    cifras: () => (A.cifrasBase ? A.cifrasBase() : null),
  });

  const prev = V.modelos;
  V.modelos = function () {
    const html = prev.apply(this, arguments);
    setTimeout(() => {
      const r = document.getElementById('motor-reg'), f = document.getElementById('motor-fac');
      if (r) carga('data/registro_modelo.json').then((R) => { if (document.getElementById('motor-reg')) document.getElementById('motor-reg').innerHTML = bloqueRegistro(R); });
      if (f) carga('data/factores.json').then((Fx) => { if (document.getElementById('motor-fac')) document.getElementById('motor-fac').innerHTML = bloqueFactores(Fx); });
    }, 0);
    return html + `<section class="card" style="margin-top:14px" aria-labelledby="motor-t"><h2 id="motor-t" style="margin-top:0">AD Predictive Intelligence Engine</h2>
      <p class="sub">${L('Tecnología propia de AnalyticData. Meta: bajar el error de forma medible, sin prometer certezas.', 'AnalyticData own technology. Goal: reduce error measurably, without promising certainty.')} <a href="#motor">${L('Ver el rendimiento del modelo →', 'See model performance →')}</a></p>
      <h3>${L('1. Simulacros: predicciones congeladas antes del partido', '1. Drills: predictions frozen before kick-off')}</h3><div id="motor-reg"><p class="sub">${L('Cargando…', 'Loading…')}</p></div>
      <h3>${L('2. Factores probados con datos históricos', '2. Factors tested on historical data')}</h3><div id="motor-fac"><p class="sub">${L('Cargando…', 'Loading…')}</p></div></section>`;
  };
})();
