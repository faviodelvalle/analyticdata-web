/* AD HISTORICAL COMPLIANCE v1 · ¿cuántas veces pasó lo que AD dijo? (orden Research & Historical Compliance V1.0, 8-dic-2026, puntos 3, 4, 5 y 12)
   Reutiliza lo que ya existe (punto 1, no duplicar motores):
   - data/modelo_v2.json → calibracion_A: validación cronológica fuera de muestra del modelo vigente (40 % Poisson + 60 % Elo),
     entrenado hasta el 1-7-2025 y medido en 4.228 partidos jugados después (cada partido aporta 3 casos: 1, X y 2).
   - data/registro_modelo.json → evaluacion.calibracion: predicciones congeladas antes de cada partido desde el 4-dic-2026 (sello encadenado).
   Solo cuenta partidos terminados: los pendientes no son fallos. Los intervalos son de Wilson (ADX.prob.muestra).
   Hoy solo está medido el resultado 1X2; goles, córners y tarjetas quedan en s/d hasta tener su propio registro. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.S) return;
  const {S, esc} = AD;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const nf = (x, d) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(en() ? 'en-GB' : 'es-AR', {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pc = (x, d = 1) => (x == null ? 's/d' : nf(100 * x, d) + ' %');
  const pp = (x) => (x == null ? '—' : (x >= 0 ? '+' : '−') + nf(Math.abs(100 * x), 1) + ' pp');
  const wil = (k, n) => {
    if (AD.prob && AD.prob.muestra) return AD.prob.muestra(k, n);
    if (!(n > 0)) return {f: null, ic: null, chica: true};
    const z = 1.96, f = k / n, d = 1 + z * z / n, c = (f + z * z / (2 * n)) / d, m = z * Math.sqrt(f * (1 - f) / n + z * z / (4 * n * n)) / d;
    return {f, ic: [Math.max(0, c - m), Math.min(1, c + m)], chica: n < 20};
  };
  let VAL = null, REG = null, LIN = null, est = 'nada';
  function cargar() {
    if (est !== 'nada') return; est = 'cargando';
    const j = (u) => fetch(u, {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const jl = (u) => fetch(u, {cache: 'no-cache'}).then((r) => (r.ok ? r.text() : '')).then((t) => t.split('\n').map((l) => { try { return l.trim() ? JSON.parse(l) : null; } catch (e) { return null; } }).filter(Boolean)).catch(() => null);
    Promise.all([j('data/modelo_v2.json'), j('data/registro_modelo.json'), jl('registro/lineas_previas.jsonl')]).then(([m, r, l]) => {
      VAL = m; REG = r; LIN = l; est = 'listo';
      if (location.hash.startsWith('#jugada') && typeof AD.rerender === 'function') AD.rerender();
    });
  }
  /* "0-10 %" o "0-10%" → {a: 0, b: 10} */
  const tramo = (t) => { const m = String(t || '').match(/(\d+)\s*-\s*(\d+)/); return m ? {a: Number(m[1]), b: Number(m[2])} : null; };
  function bandas(src) {
    const B = src === 'reg' ? (REG && REG.evaluacion && REG.evaluacion.calibracion) || [] : (VAL && VAL.calibracion_A) || [];
    return B.map((x) => { const t = tramo(x.tramo || x.rango); if (!t || !(x.n > 0)) return null; const dicho = x.dicho != null ? x.dicho : x.pred, k = Math.round(x.real * x.n);
      return {a: t.a, b: t.b, n: x.n, k, dicho, real: k / x.n}; }).filter(Boolean);
  }
  /* une los tramos que caen dentro de [de, ha] (en %) */
  function unir(src, de, ha) {
    const B = bandas(src).filter((x) => x.a >= de && x.b <= ha); if (!B.length) return null;
    const n = B.reduce((s, x) => s + x.n, 0), k = B.reduce((s, x) => s + x.k, 0), dicho = B.reduce((s, x) => s + x.dicho * x.n, 0) / n, W = wil(k, n);
    return {de, ha, n, k, no: n - k, dicho, real: k / n, dev: k / n - dicho, ic: W.ic, chica: n < 100, dentro: W.ic ? W.ic[0] <= dicho && dicho <= W.ic[1] : null};
  }
  /* registro de líneas congeladas antes del partido (desde el 8-dic): goles, córners, amarillas, ambos marcan, 1.er tiempo y 1X2.
     Solo cuentan las liquidadas con resultado oficial; pendientes y anuladas se muestran aparte y no son fallos. */
  function porMercado(de, ha) {
    if (!LIN || !LIN.length) return null;
    const reg = LIN.filter((x) => !x.tipo && x.p_ad != null), liq = new Map();
    LIN.filter((x) => x.tipo === 'liquidacion').forEach((x) => liq.set(x.partido + '|' + x.cod, x));
    const M = new Map();
    reg.forEach((x) => { const k = x.mercado || 's/d'; if (!M.has(k)) M.set(k, {m: k, reg: 0, part: new Set(), n: 0, k: 0, sp: 0, br: 0, anu: 0, pend: 0});
      const g = M.get(k); if (100 * x.p_ad < de || 100 * x.p_ad > ha) return; g.reg++; g.part.add(x.partido);
      const L = liq.get(x.partido + '|' + x.cod);
      if (!L) g.pend++; else if (L.estado !== 'liquidada' || (L.resultado !== 0 && L.resultado !== 1)) g.anu++; else { g.n++; g.k += L.resultado; g.sp += x.p_ad; g.br += (x.p_ad - L.resultado) ** 2; } });
    const F = [...M.values()].filter((g) => g.reg > 0).map((g) => { const W = wil(g.k, g.n), dicho = g.n ? g.sp / g.n : null;
      return Object.assign(g, {part: g.part.size, dicho, real: g.n ? g.k / g.n : null, dev: g.n ? g.k / g.n - dicho : null, ic: W.ic, brier: g.n ? g.br / g.n : null, dentro: W.ic && dicho != null ? W.ic[0] <= dicho && dicho <= W.ic[1] : null}); });
    const tot = {n: F.reduce((a, g) => a + g.n, 0), part: new Set(reg.filter((x) => liq.has(x.partido + '|' + x.cod)).map((x) => x.partido)).size, todos: new Set(reg.map((x) => x.partido)).size};
    return {F: F.sort((a, b) => b.n - a.n), tot};
  }
  function bloqueMercado(de, ha) {
    const R = porMercado(de, ha);
    if (!R) return `<p class="ma-aviso no">${Lg('No se pudo leer el registro de líneas. No se muestran números.', 'Could not read the line log.')}</p>`;
    const fila = (g) => `<tr><td>${esc(g.m)}</td><td>${pc(g.dicho)}</td><td><b>${pc(g.real)}</b></td><td>${g.ic ? `${pc(g.ic[0], 0)}–${pc(g.ic[1], 0)}` : 's/d'}</td><td>${nf(g.k, 0)} · ${nf(g.n - g.k, 0)}</td><td>${nf(g.n, 0)}<small> / ${nf(g.reg, 0)}</small></td><td>${nf(g.pend, 0)}${g.anu ? ` · ${nf(g.anu, 0)} ${Lg('anul.', 'void')}` : ''}</td><td class="${g.dentro === false ? (g.dev < 0 ? 'neg' : 'pos') : ''}">${pp(g.dev)}${g.dentro === false ? ' !' : ''}</td><td>${g.brier == null ? 's/d' : nf(g.brier, 3)}</td></tr>`;
    return `<p class="nota">${Lg(`Cada línea (más/menos de goles, córners, amarillas, ambos marcan, 1.er tiempo y 1X2) se guarda con su % AD antes del partido y se liquida con el resultado oficial. Hoy hay ${nf(R.tot.part, 0)} partidos liquidados de ${nf(R.tot.todos, 0)} registrados: es una muestra chica, sirve para seguir la tendencia, no como prueba.`, `Each line is stored with its AD % before kick-off and settled with the official result. ${nf(R.tot.part, 0)} of ${nf(R.tot.todos, 0)} logged matches settled so far: a small sample, a trend only.`)}</p>
      ${R.F.length ? `<div class="tabla-scroll"><table class="cv-t cum-t"><thead><tr><th>${Lg('Mercado', 'Market')}</th><th>${Lg('AD dijo', 'AD said')}</th><th>${Lg('Pasó', 'Happened')}</th><th>${Lg('IC 95 %', '95% CI')}</th><th>${Lg('Cumplidas · no', 'Hit · miss')}</th><th>${Lg('Medidas / en rango', 'Scored / in range')}</th><th>${Lg('Pendientes', 'Pending')}</th><th>${Lg('Desvío', 'Gap')}</th><th>Brier</th></tr></thead><tbody>${R.F.map(fila).join('')}</tbody></table></div>` : `<p class="ma-aviso no">${Lg('No hay líneas registradas en este rango.', 'No logged lines in this range.')}</p>`}
      <p class="nota">${Lg('Brier: 0 es perfecto y más bajo es mejor. Las líneas de un mismo partido están relacionadas entre sí (por ejemplo más de 1,5 y más de 2,5 goles), así que el intervalo es aproximado. Pendientes y anuladas no cuentan como fallos.', 'Brier: 0 is perfect, lower is better. Lines of the same match are related, so the interval is approximate. Pending and void lines are not misses.')}</p>`;
  }
  /* tramo de validación de una probabilidad (para el "De dónde sale" de cada línea 1X2) */
  function banda(p) {
    if (p == null || est !== 'listo') { cargar(); return null; }
    const B = bandas('val').find((x) => 100 * p >= x.a && 100 * p < x.b + (x.b === 100 ? 1e-9 : 0));
    return B ? unir('val', B.a, B.b) : null;
  }
  const veredicto = (u) => (u == null ? '' : u.dentro
    ? Lg('Dentro de lo esperable: la diferencia entra en el margen de la muestra.', 'Within what is expected: the gap fits the sample margin.')
    : u.dev < 0 ? Lg('AD fue optimista en este rango: pasó menos de lo que dijo. Es un desvío a revisar (recalibración).', 'AD was optimistic in this range: it happened less than stated. A gap to review (recalibration).')
      : Lg('AD fue prudente en este rango: pasó más de lo que dijo. Es un desvío a revisar (recalibración).', 'AD was cautious in this range: it happened more than stated. A gap to review (recalibration).'));
  function kpis(u, cls) {
    if (!u) return `<p class="ma-aviso no">${Lg('No hay casos en este rango: no se puede medir. No se inventa el número.', 'No cases in this range: it cannot be measured.')}</p>`;
    return `<div class="cum-k ${cls}">
      <div><span>${Lg('Casos medidos', 'Cases measured')}</span><b>${nf(u.n, 0)}</b><small>${nf(u.k, 0)} ${Lg('se cumplieron', 'happened')} · ${nf(u.no, 0)} ${Lg('no', 'did not')}</small></div>
      <div><span>${Lg('AD dijo (promedio)', 'AD said (average)')}</span><b>${pc(u.dicho)}</b></div>
      <div class="cy"><span>${Lg('Pasó de verdad', 'Actually happened')}</span><b>${pc(u.real)}</b><small>${Lg('IC 95 %', '95% CI')} ${pc(u.ic && u.ic[0])}–${pc(u.ic && u.ic[1])}</small></div>
      <div class="${u.dentro ? 'ok' : 'am'}"><span>${Lg('Desvío', 'Gap')}</span><b>${pp(u.dev)}</b><small>${u.dentro ? Lg('✓ dentro del margen', '✓ within margin') : Lg('! fuera del margen', '! outside margin')}</small></div></div>
      <p class="nota">${veredicto(u)}${u.chica ? ' ' + Lg('Muestra chica: el número todavía puede moverse mucho.', 'Small sample: the figure can still move a lot.') : ''}</p>`;
  }
  /* gráfico de calibración: diagonal = calibración ideal; puntos = lo que pasó (tamaño según casos). La tabla de abajo es la alternativa en texto. */
  function grafico(V, R) {
    const W = 320, H = 220, x = (v) => 36 + v * (W - 50), y = (v) => H - 28 - v * (H - 44);
    const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => `<line x1="${x(t)}" y1="${y(0)}" x2="${x(t)}" y2="${y(1)}" class="cum-gr"/><line x1="${x(0)}" y1="${y(t)}" x2="${x(1)}" y2="${y(t)}" class="cum-gr"/><text x="${x(t)}" y="${H - 10}" text-anchor="middle">${100 * t}</text><text x="${x(0) - 6}" y="${y(t) + 4}" text-anchor="end">${100 * t}</text>`).join('');
    const pts = (B, c, f) => B.map((b) => `<${f === 'c' ? `circle cx="${x(b.dicho)}" cy="${y(b.real)}" r="${Math.max(3, Math.min(9, Math.sqrt(b.n) / 8))}"` : `rect x="${x(b.dicho) - 4}" y="${y(b.real) - 4}" width="8" height="8"`} class="${c}"><title>${b.a}–${b.b} %: ${Lg('dijo', 'said')} ${pc(b.dicho)}, ${Lg('pasó', 'happened')} ${pc(b.real)} (${b.n})</title></${f === 'c' ? 'circle' : 'rect'}>`).join('');
    const lin = V.length > 1 ? `<polyline class="cum-vl" points="${V.map((b) => `${x(b.dicho)},${y(b.real)}`).join(' ')}"/>` : '';
    return `<figure class="cum-fig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Calibración: lo que AD dijo contra lo que pasó, por tramo', 'Calibration: what AD said vs what happened, by band')}">${ticks}<line x1="${x(0)}" y1="${y(0)}" x2="${x(1)}" y2="${y(1)}" class="cum-id"/>${lin}${pts(V, 'cum-v', 'c')}${pts(R, 'cum-r', 'r')}
      <text x="${x(0.5)}" y="${H}" text-anchor="middle" class="cum-ax">${Lg('AD dijo (%)', 'AD said (%)')}</text></svg>
      <figcaption><span><i class="cum-v"></i>${Lg('Validación fuera de muestra (círculos)', 'Out-of-sample validation (circles)')}</span><span><i class="cum-r cuad"></i>${Lg('Registro antes del partido (cuadrados)', 'Pre-match log (squares)')}</span><span><i class="cum-id"></i>${Lg('Línea = calibración ideal', 'Line = ideal calibration')}</span></figcaption></figure>`;
  }
  function panel() {
    cargar();
    if (est !== 'listo') return `<section class="pan cum"><h3>${Lg('Cumplimiento histórico', 'Historical compliance')}</h3><p class="sub" role="status">${Lg('Cargando los registros del modelo…', 'Loading the model logs…')}</p></section>`;
    if (!VAL || !VAL.calibracion_A) return `<section class="pan cum"><h3>${Lg('Cumplimiento histórico', 'Historical compliance')}</h3><p class="ma-aviso no">${Lg('No se pudo leer el registro de validación. No se muestran números.', 'Could not read the validation log.')}</p></section>`;
    const c = S.ui.cum = Object.assign({de: 70, ha: 80}, S.ui.cum), de = Math.min(c.de, c.ha - 10), ha = Math.max(c.ha, de + 10);
    const uV = unir('val', de, ha), uR = unir('reg', de, ha), V = bandas('val'), R = bandas('reg');
    const ev = (REG && REG.evaluacion) || {}, preds = (REG && REG.predicciones) || [], parts = new Set(preds.map((q) => q.i)).size, pend = Math.max(0, parts - (ev.n || 0));
    const op = (v, sel) => `<option value="${v}"${v === sel ? ' selected' : ''}>${v} %</option>`;
    const sel = `<div class="cum-sel"><label>${Lg('Desde', 'From')} <select data-cumde>${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map((v) => op(v, de)).join('')}</select></label><label>${Lg('Hasta', 'To')} <select data-cumha>${[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((v) => op(v, ha)).join('')}</select></label></div>`;
    const fila = (b) => { const r = R.find((z) => z.a === b.a && z.b === b.b), u = unir('val', b.a, b.b);
      return `<tr${b.a >= de && b.b <= ha ? ' class="cum-on"' : ''}><td>${b.a}–${b.b} %</td><td>${nf(b.n, 0)}</td><td>${pc(b.dicho)}</td><td><b>${pc(b.real)}</b></td><td class="${u.dentro ? '' : u.dev < 0 ? 'neg' : 'pos'}">${pp(u.dev)}${u.dentro ? '' : ' !'}</td><td>${pc(u.ic[0], 0)}–${pc(u.ic[1], 0)}</td><td>${r ? `${pc(r.real, 0)} <small>(${r.n})</small>` : '<span class="cv-sd">s/d</span>'}</td></tr>`; };
    return `<section class="pan cum"><h3>${Lg('Cumplimiento histórico: cuando AD dice un %, ¿cuántas veces pasa?', 'Historical compliance: when AD says a %, how often does it happen?')}</h3>
      <p class="sub">${Lg('Se cuentan todas las predicciones, no solo los aciertos. Elegí un rango de probabilidad y mirá cuántos casos hubo, cuántos se cumplieron y si el desvío entra en el margen de la muestra.', 'Every prediction counts, not just the hits. Pick a probability range and see how many cases there were, how many happened and whether the gap fits the sample margin.')}</p>
      ${sel}
      <h4 class="cum-h">${Lg('Validación fuera de muestra', 'Out-of-sample validation')} <span class="tag">${Lg('dato medido', 'measured')}</span></h4>
      <p class="nota">${Lg(`Modelo vigente (40 % Poisson + 60 % Elo) entrenado con partidos hasta el ${esc(VAL.corte || '')} y medido en ${nf(VAL.n_validacion, 0)} partidos jugados después (${esc(VAL.desde || '')} a ${esc(VAL.hasta || '')}), en orden de fecha: el modelo no conocía esos resultados.`, `Current model trained with matches up to ${esc(VAL.corte || '')} and measured on ${nf(VAL.n_validacion, 0)} later matches (${esc(VAL.desde || '')} to ${esc(VAL.hasta || '')}), in date order.`)}</p>
      ${kpis(uV, 'v')}
      <h4 class="cum-h">${Lg('Registro congelado antes de cada partido', 'Log frozen before each match')} <span class="tag">${Lg('desde el 4-dic-2026', 'since 4 Dec 2026')}</span></h4>
      <p class="nota">${Lg(`${nf(parts, 0)} partidos registrados con sello encadenado: ${nf(ev.n || 0, 0)} terminados y medidos, ${nf(pend, 0)} pendientes. Los pendientes no cuentan como fallos.`, `${nf(parts, 0)} logged matches: ${nf(ev.n || 0, 0)} finished and scored, ${nf(pend, 0)} pending. Pending matches are not counted as misses.`)}</p>
      ${kpis(uR, 'r')}
      <h4 class="cum-h">${Lg('Por mercado: goles, córners, tarjetas y más', 'By market: goals, corners, cards and more')} <span class="tag">${Lg('desde el 8-dic-2026', 'since 8 Dec 2026')}</span></h4>
      ${bloqueMercado(de, ha)}
      ${AD.conjuntoHist ? AD.conjuntoHist.panel() : ''}
      <details class="cv-g cum-d"><summary>${Lg('Todos los tramos y el gráfico de calibración', 'All bands and the calibration chart')}</summary>
        ${grafico(V, R)}
        <div class="tabla-scroll"><table class="cv-t cum-t"><thead><tr><th>${Lg('AD dijo', 'AD said')}</th><th>${Lg('Casos', 'Cases')}</th><th>${Lg('Promedio', 'Average')}</th><th>${Lg('Pasó', 'Happened')}</th><th>${Lg('Desvío', 'Gap')}</th><th>${Lg('IC 95 %', '95% CI')}</th><th>${Lg('Registro', 'Log')}</th></tr></thead><tbody>${V.map(fila).join('')}</tbody></table></div>
        <p class="nota">${Lg('"!" = el promedio que dijo AD queda fuera del intervalo de Wilson de lo que pasó. El intervalo supone casos independientes; como cada partido aporta tres casos (1, X y 2), es aproximado. Por encima de 80 % todavía no hubo casos de resultado 1X2.', '"!" = the average AD said falls outside the Wilson interval of what happened. The interval assumes independent cases; each match gives three (1, X and 2), so it is approximate.')}</p></details>
      <details class="cv-g cum-d"><summary>${Lg('Qué está medido y qué no', 'What is measured and what is not')}</summary>
        <ul class="cum-l"><li><b>${Lg('Resultado 1X2', 'Result 1X2')}</b>: ${Lg('medido (validación y registro).', 'measured (validation and log).')}</li>
        <li><b>${Lg('Goles, ambos marcan, tiempos', 'Goals, both score, halves')}</b>: ${Lg('registro propio por línea desde el 8-dic-2026 (tabla "Por mercado"); la muestra todavía es chica.', 'own per-line log since 8 Dec 2026 ("By market" table); still a small sample.')}</li>
        <li><b>${Lg('Córners y tarjetas', 'Corners and cards')}</b>: ${Lg('se calculan por equipo cuando hay datos (si no, promedio de la liga) y se registran por línea desde el 8-dic-2026 (tabla "Por mercado").', 'per team when data exists (else league average); logged per line since 8 Dec 2026.')}</li>
        <li><b>${Lg('Cuatro indicadores que no se mezclan', 'Four indicators kept apart')}</b>: ${Lg('frecuencia histórica del equipo (lo que pasó), probabilidad AD (lo que estima el modelo), cumplimiento de predicciones comparables (esta pantalla) y proporción de escenarios simulados (solo en el Laboratorio; las simulaciones no suman partidos reales).', 'team historical frequency, AD probability, compliance of comparable predictions (this screen) and share of simulated scenarios (Lab only).')}</li></ul>
        <p class="nota">${Lg('Un resultado que no se cumple no prueba que el % estuviera mal: incluso un 90 % bien estimado falla 1 de cada 10 veces. Por eso se mide sobre muchos casos. Referencias: Gneiting y Raftery (2007) para evaluar predicciones; Wilson (1927) para el intervalo.', 'A miss does not prove the % was wrong: even a well-estimated 90% fails 1 in 10 times.')}</p></details></section>`;
  }
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset || (el.dataset.cumde == null && el.dataset.cumha == null)) return;
    const c = S.ui.cum = Object.assign({de: 70, ha: 80}, S.ui.cum), v = Number(el.value);
    if (el.dataset.cumde != null) { c.de = v; if (c.ha <= v) c.ha = v + 10; } else { c.ha = v; if (c.de >= v) c.de = v - 10; }
    AD.rerender();
  });
  AD.cumplimiento = {cargar, banda, unir, bandas, panel, porMercado, VERSION: 'AD Historical Compliance v1'};
})();
