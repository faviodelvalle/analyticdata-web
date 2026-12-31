/* AD CALIBRATION MIRROR · Espejo de calibración (plan de 90 días, semana 3; informe 06 n.º 3; 19-dic-2026)
   Página #espejo: ¿cuando el modelo dice 40 %, pasa 4 de cada 10 veces? Por clase (local, empate, visitante), por fuente
   (publicado y sellado, publicado 24 h antes, validación reconstruida) y por liga, con Wilson 95 % y Brier contra la
   frecuencia de la liga. Datos: data/modelos/calibracion_espejo.json (herramientas/calibracion_espejo.py). Solo lectura.
   Lo publicado y lo reconstruido nunca se mezclan. Si la muestra es chica, se dice; no se saca conclusión. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {V, esc} = A;
  const en = () => !!(window.ADI18N && window.ADI18N.lang && window.ADI18N.lang() === 'en');
  const T = (es, ing) => (en() ? ing : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 3) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? '—' : (100 * x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}) + ' %');
  const sg = (x, d = 4) => (x == null ? '—' : (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x), d));
  const compN = (c) => (A.CP && A.CP.comp ? A.CP.comp(c).n : c);
  const D = {j: null, err: null, cargando: false};
  const ui = {f: 'validacion', cl: {1: true, X: true, 2: true}};
  const COL = {1: 'var(--dv-cian,#00E5FF)', X: 'var(--dv-violeta,#A78BFA)', 2: 'var(--dv-verde,#22C55E)'};
  const NOM = () => ({1: T('Local', 'Home'), X: T('Empate', 'Draw'), 2: T('Visitante', 'Away')});

  function cargar() {
    if (D.j || D.cargando || D.err) return; D.cargando = true;
    fetch('data/modelos/calibracion_espejo.json', {cache: 'no-cache'}).then((r) => { if (!r.ok) throw new Error('espejo ' + r.status); return r.json(); })
      .then((j) => { D.j = j; }).catch((e) => { D.err = String(e.message || e); })
      .finally(() => { D.cargando = false; if (/^#(espejo|historial|partido|ficha)/.test(location.hash)) A.rerender(); });
  }

  function grafico(F) {
    const W = 340, H = 260, X0 = 40, Y0 = 12, X1 = W - 20, Y1 = H - 34;
    const x = (v) => X0 + v * (X1 - X0), y = (v) => Y1 - v * (Y1 - Y0), N = NOM();
    let g = `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="var(--dv-s1,#111A2E)"/>`;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) g += `<line x1="${x(t)}" x2="${x(t)}" y1="${Y0}" y2="${Y1}" stroke="var(--dv-borde-suave,#22304D)"/><line x1="${X0}" x2="${X1}" y1="${y(t)}" y2="${y(t)}" stroke="var(--dv-borde-suave,#22304D)"/><text x="${x(t)}" y="${H - 18}" text-anchor="middle" class="ep-t">${Math.round(t * 100)}%</text><text x="${X0 - 4}" y="${y(t) + 4}" text-anchor="end" class="ep-t">${Math.round(t * 100)}%</text>`;
    g += `<line x1="${x(0)}" y1="${y(0)}" x2="${x(1)}" y2="${y(1)}" stroke="var(--dv-tx3,#8796B5)" stroke-dasharray="4 4"/>`;
    const dx = {1: -3, X: 0, 2: 3};
    for (const c of F.clases) {
      if (!ui.cl[c.clase]) continue;
      const pts = c.bandas.filter((b) => b.n >= 5);
      if (pts.length > 1) g += `<polyline fill="none" stroke="${COL[c.clase]}" stroke-width="1.5" stroke-opacity=".7" points="${pts.map((b) => `${x(b.p_media)},${y(b.frecuencia)}`).join(' ')}"/>`;
      for (const b of pts) {
        const cx = x(b.p_media) + dx[c.clase];
        g += `<g><line x1="${cx}" x2="${cx}" y1="${y(b.wilson95[0])}" y2="${y(b.wilson95[1])}" stroke="${COL[c.clase]}" stroke-width="2" stroke-opacity=".55"/><circle cx="${cx}" cy="${y(b.frecuencia)}" r="${Math.min(7, 2.5 + Math.sqrt(b.n) / 5)}" fill="${COL[c.clase]}" stroke="var(--dv-fondo,#0A1020)" stroke-width="1.2"/><title>${esc(`${N[c.clase]} ${Math.round(b.desde * 100)}–${Math.round(b.hasta * 100)} %: ${T('dijo', 'said')} ${pc(b.p_media)}, ${T('pasó', 'happened')} ${pc(b.frecuencia)} (n ${b.n}; Wilson ${pc(b.wilson95[0])}–${pc(b.wilson95[1])})`)}</title></g>`;
      }
    }
    g += `<text x="${(X0 + X1) / 2}" y="${H - 2}" text-anchor="middle" class="ep-t">${T('Probabilidad del modelo', 'Model probability')}</text>`;
    return `<svg class="ep-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T('Calibración por clase: probabilidad del modelo contra frecuencia observada, con Wilson 95 %. La diagonal es la calibración perfecta. Bandas con 5 o más casos.', 'Calibration by class: model probability against observed frequency, with 95% Wilson. The diagonal is perfect calibration. Bands with 5 or more cases.'))}">${g}</svg>`;
  }

  /* 31-dic-2026 (pedido de FAVIO: "no lo entiendo", pero le gusta y quiere conservarlo). Versión simple: qué porcentaje dimos y qué
     pasó, cada 100 partidos. Lo publicado y lo reconstruido se nombran distinto y no se mezclan. Todo lo técnico queda plegado, entero. */
  const simple = () => !!(A.simple && A.simple.on && A.simple.on());
  const c100 = (x) => (x == null || !isFinite(x) ? 's/d' : nf(100 * x, 0));
  /* registro público partido por partido: solo para mostrar los fallos más grandes. Si no coincide con la muestra, no se usa. */
  const RG = {u: null, pedido: false};
  function registro() {
    if (RG.pedido) return; RG.pedido = true;
    fetch('data/ledger/universo.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((j) => { RG.u = j.partidos.filter((u) => u.estado === 'evaluado'); if (/^#(espejo|historial)/.test(location.hash)) A.rerender(); }).catch(() => { RG.u = []; });
  }
  function fallos(F) {
    const k = ui.f === 't24' ? 't24_p_ppm' : 'p_ppm', L = (RG.u || []).filter((u) => u[k]); if (L.length !== F.n) return '';
    const Q = NOM(), nm = (id) => (A.CP && A.CP.nom ? A.CP.nom(id) : String(id));
    const X = L.map((u) => { const q = u[k], i = q.indexOf(Math.max(...q)); return {u, i, p: q[i] / 1e6, ok: '1X2'[i] === u.resultado}; }).filter((x) => !x.ok).sort((a, z) => z.p - a.p).slice(0, 5);
    return X.map(({u, i, p}) => { const z = A.S.byId && A.S.byId.get(+u.fixture.slice(3)); return `<li><span><b>${z ? `${nm(z.l)} – ${nm(z.v)}` : esc(compN(u.comp))}</b><small>${esc(new Date(u.kickoff).toLocaleDateString(loc(), {day: 'numeric', month: 'short'}))} · ${T(`estimamos ${c100(p)} % ${['al local', 'al empate', 'al visitante'][i]}`, `we estimated ${c100(p)}% ${['home', 'draw', 'away'][i]}`)}</small></span><b>${esc(u.marcador)}</b></li>`; }).join('');
  }
  function facil(J) {
    registro();
    const F = J.fuentes[ui.f], pub = F.tipo === 'sellado', n = F.n.toLocaleString(loc()), dim = pub ? T('Estimamos', 'Estimated') : T('Habría estimado', 'Would say');
    const Q = {1: T('Gana el local', 'Home win'), X: T('Empate', 'Draw'), 2: T('Gana el visitante', 'Away win')};
    const R = F.clases.map((c) => ({t: Q[c.clase], p: c.p_media, y: c.frecuencia, w: c.wilson95, n: F.n}));
    /* cuando el modelo está más seguro: 60 % o más a un equipo (local y visitante juntos, bandas de 60 a 100) */
    const B = F.clases.filter((c) => c.clase !== 'X').flatMap((c) => c.bandas).filter((b) => b.desde >= 0.599 && b.n), m = B.reduce((a, b) => a + b.n, 0);
    if (m >= 20) { const y = B.reduce((a, b) => a + b.ocurrio, 0) / m, z = 1.96, d = 1 + z * z / m, ce = (y + z * z / (2 * m)) / d, h = z * Math.sqrt(y * (1 - y) / m + z * z / (4 * m * m)) / d;
      R.push({t: T('Equipo con 60 % o más', 'Team given 60% or more'), s: T(`${m.toLocaleString(loc())} casos`, `${m.toLocaleString(loc())} cases`), p: B.reduce((a, b) => a + b.n * b.p_media, 0) / m, y, w: [ce - h, ce + h], n: m}); }
    const lejos = R.filter((r) => r.p < r.w[0] || r.p > r.w[1]), mar = Math.max(...R.slice(0, 3).map((r) => Math.ceil(100 * Math.max(r.y - r.w[0], r.w[1] - r.y))));
    const frase = lejos.length ? lejos.map((r) => (r.y > r.p ? T(`${r.t}: el modelo se quedó corto, ocurrió más seguido de lo estimado.`, `${r.t}: the model was too low, it happened more often.`) : T(`${r.t}: el modelo se pasó, ocurrió menos de lo estimado.`, `${r.t}: the model was too high, it happened less often.`))).join(' ') + (lejos.length < R.length ? ' ' + T('En el resto, los números son muy parecidos.', 'The rest are very close.') : '')
      : F.n < 300 ? T(`Por ahora se parecen, pero son pocos partidos: una diferencia de hasta ${mar} puede ser azar.`, `So far it matches, but the sample is small: a gap of up to ${mar} may be chance.`)
      : T('Lo estimado y lo que ocurrió son muy parecidos.', 'Estimated and observed are very close.');
    const barra = (r) => `<li><h3>${r.t}${r.s ? ` <small>${r.s}</small>` : ''}</h3><p><span>${dim}</span><i aria-hidden="true"><u style="width:${(100 * r.p).toFixed(1)}%"></u></i><b>${c100(r.p)}</b></p><p class="y"><span>${T('Ocurrió', 'Happened')}</span><i aria-hidden="true"><u style="width:${(100 * r.y).toFixed(1)}%"></u></i><b>${c100(r.y)}</b></p></li>`;
    const op = (k, t, s) => (J.fuentes[k] && J.fuentes[k].n ? `<button type="button" data-ep-f="${k}" aria-pressed="${ui.f === k}"><b>${t}</b><small>${J.fuentes[k].n.toLocaleString(loc())} ${s}</small></button>` : '');
    const ac = F.aciertos, loc1 = F.clases.find((c) => c.clase === '1').frecuencia, wa = F.aciertos_wilson95, sk = F.skill_vs_liga, sinc = F.ic95_delta_vs_liga && F.ic95_delta_vs_liga[1] < 0;
    const kpi = (t, v, x) => `<div><dt>${t}</dt><dd><b>${v}</b><span>${x}</span></dd></div>`;
    const fl = pub ? fallos(F) : '', peor = (F.ligas || []).filter((l) => l.brier >= l.brier_base_liga);
    return `<section class="sx epf">${A.simple.historial ? A.simple.historial('modelo') : ''}<h1>${T('Así funciona nuestro modelo', 'How our model performs')}</h1>
      <p class="epf-l">${T('Si estimamos 40 %, tendría que ocurrir unas 40 veces de cada 100. Acá lo comprobamos, con aciertos y con fallos.', 'If we estimate 40%, it should happen about 40 times in 100. Here we check it, hits and misses.')}</p>
      <div class="epf-op" role="group" aria-label="${T('Qué partidos mirar', 'Which matches')}">${op('publicado', T('Publicados', 'Published'), T('partidos, antes de jugarse', 'matches, before kick-off'))}${op('t24', T('Publicados 24 h antes', 'Published 24 h ahead'), T('partidos, un día antes o más', 'matches, a day ahead or more'))}${op('validacion', T('Reconstruidos', 'Reconstructed'), T('partidos ya jugados', 'past matches'))}</div>
      <p class="epf-o">${ui.f === 'publicado' ? T(`La última estimación que publicamos antes de cada uno de estos ${n} partidos.`, `The last estimate we published before each of these ${n} matches.`) : ui.f === 't24' ? T(`La estimación que ya estaba publicada un día antes de cada uno de estos ${n} partidos. Son partidos que también están en «Publicados».`, `The estimate already published a day before each of these ${n} matches, also included in “Published”.`) : T(`Prueba con ${n} partidos viejos: calculamos después qué habría estimado el modelo. No los publicamos antes de jugarse.`, `Test on ${n} past matches: computed afterwards. Not published before kick-off.`)}</p>
      <dl class="epf-k">${kpi(T('Partidos', 'Matches'), n, F.n < 300 ? T('Son pocos: no alcanzan para una conclusión firme.', 'Few: not enough for a firm conclusion.') : T('Una muestra grande, pero reconstruida.', 'A large sample, but reconstructed.'))}
        ${kpi(T('Acierto', 'Hit rate'), ac == null ? 's/d' : pc(ac / F.n), ac == null ? '' : T(`En ${ac.toLocaleString(loc())} de ${n} ocurrió el resultado al que le dimos más porcentaje. Decir siempre «gana el local» acertaba ${pc(loc1)}.${wa && loc1 >= wa[0] ? ' Con esta cantidad de partidos, esa diferencia todavía puede ser azar.' : ''}`, `In ${ac.toLocaleString(loc())} of ${n} our top outcome happened. Always saying “home win” would hit ${pc(loc1)}.`))}
        ${kpi(T('Error (Brier)', 'Error (Brier)'), nf(F.brier), T(`Cuanto más bajo, mejor: 0 es perfecto y ${nf(F.brier_azar)} es elegir al azar. ${sk >= 0 ? `Es ${pc(sk)} menor` : `Es ${pc(-sk)} mayor`} que usar solo la frecuencia de cada liga (${nf(F.brier_base_liga)})${sinc ? '' : ', una diferencia que todavía puede ser azar'}.`, `Lower is better: 0 is perfect, ${nf(F.brier_azar)} is random. ${pc(Math.abs(sk))} ${sk >= 0 ? 'lower' : 'higher'} than using league frequencies only (${nf(F.brier_base_liga)}).`))}</dl>
      <h2>${T('Cada 100 partidos', 'Per 100 matches')}</h2><ul class="epf-r">${R.map(barra).join('')}</ul>
      <p class="epf-f">${frase}</p>
      <h2>${T('Dónde nos equivocamos', 'Where we were wrong')}</h2>
      <p>${ac == null ? '' : T(`En ${(F.n - ac).toLocaleString(loc())} de ${n} partidos no ocurrió el resultado con más porcentaje.`, `In ${(F.n - ac).toLocaleString(loc())} of ${n} matches our top outcome did not happen.`)} ${peor.length ? T(`En estas ligas el modelo no mejoró a la frecuencia simple: ${peor.map((l) => `${esc(compN(l.c))} (${l.n} partidos)`).join(', ')}. Con pocos partidos también puede ser azar.`, `No better than plain frequency in: ${peor.map((l) => `${esc(compN(l.c))} (${l.n})`).join(', ')}.`) : F.ligas && F.ligas.length ? T('En todas las ligas con 20 partidos o más, el error fue menor que usar la frecuencia simple.', 'In every league with 20+ matches the error was lower than plain frequency.') : ''}</p>
      ${fl ? `<p class="epf-o">${T('Los cinco fallos en los que más porcentaje habíamos dado:', 'The five misses with our highest estimate:')}</p><ul class="epf-e">${fl}</ul>` : ''}
      ${pub ? `<p><a class="btn" href="#prueba">${T('Ver todos, partido por partido', 'See them all, match by match')}</a></p>` : ''}
      <p class="sx-nota">${J.modelo ? T('Modelo', 'Model') + ' ' + esc(J.modelo) + '. ' : ''}${T(`Datos del ${new Date(J.generado).toLocaleString(loc(), {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'})}. Sirve para saber si nuestros porcentajes son creíbles; no dice quién va a ganar un partido.`, `Data as of ${new Date(J.generado).toLocaleString(loc())}. It tells whether our percentages can be trusted, not who will win.`)}</p>
      <details class="epf-d" ${ui.det ? 'open' : ''}><summary>${T('Ver detalle técnico', 'See technical detail')}</summary>${tecnico().replace(/^<nav[\s\S]*?<\/nav>/, '').replace(/<h1>[\s\S]*?<\/h1>/, '')}</details></section>`;
  }
  /* para la ficha del partido: cuántas veces ocurrió algo cuando el modelo estimó un porcentaje parecido */
  A.espejoBanda = (clase, p) => { if (!D.j) { cargar(); return null; } const g = (k) => { const F = D.j.fuentes[k], c = F && F.clases && F.clases.find((x) => x.clase === clase); return (c && c.bandas.find((b) => p >= b.desde && (p < b.hasta || b.hasta === 1))) || null; }; return {pub: g('publicado'), rec: g('validacion')}; };
  V.espejo = () => { if (!simple() || D.err || !D.j) return tecnico(); if (!ui.toco) { ui.toco = true; if (D.j.fuentes.publicado) ui.f = 'publicado'; } return facil(D.j); };
  const tecnico = () => {
    const migas = `<nav class="migas"><a href="#modelos">${T('Modelos y precisión', 'Models and accuracy')}</a><span>›</span><span>${T('Espejo de calibración', 'Calibration mirror')}</span></nav>`;
    const h1 = `<h1>${T('Espejo de calibración', 'Calibration mirror')}</h1>`;
    if (D.err) return `${migas}${h1}<div class="vacio">${T('No se pudo cargar la calibración', 'Could not load calibration')}: ${esc(D.err)}</div>`;
    if (!D.j) { cargar(); return `${migas}${h1}<p class="sub">${T('Cargando…', 'Loading…')}</p>`; }
    const J = D.j, F = J.fuentes[ui.f], N = NOM();
    const chica = F.n < 300;
    const kpi = (t, v, s) => `<div class="ep-k"><small>${t}</small><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`;
    const ic = F.ic95_delta_vs_liga;
    const veredicto = !ic ? T('muestra chica', 'small sample') : ic[1] < 0 ? T('mejor que la frecuencia de la liga (IC entero debajo de 0)', 'better than league frequency (CI entirely below 0)') : ic[0] > 0 ? T('peor que la frecuencia de la liga', 'worse than league frequency') : T('no se distingue de la frecuencia de la liga (el IC incluye 0)', 'not distinguishable from league frequency (CI includes 0)');
    const filaCl = (c) => `<tr><th scope="row"><span class="ep-dot" style="background:${COL[c.clase]}"></span>${N[c.clase]}</th><td data-l="${T('Dijo', 'Said')}">${pc(c.p_media)}</td><td data-l="${T('Pasó', 'Happened')}">${pc(c.frecuencia)}</td><td data-l="Wilson">${pc(c.wilson95[0])}–${pc(c.wilson95[1])}</td><td data-l="${T('Desvío', 'Gap')}">${c.sesgo_pp > 0 ? '+' : ''}${nf(c.sesgo_pp, 1)} pp</td><td class="ep-lec"><span class="ep-tag ${c.fuera_de_wilson ? 'mal' : 'ok'}">${c.fuera_de_wilson ? (c.sesgo_pp > 0 ? T('lo sobreestima', 'overestimates') : T('lo subestima', 'underestimates')) : T('dentro del margen', 'within margin')}</span></td></tr>`;
    const CS = J.correccion_sesgo;
    return `${migas}<section class="ep lmc">${h1}
      <p class="sub">${T('Si el modelo dice 40 %, ¿pasa 4 de cada 10 veces? Acá se mira por separado el local, el empate y el visitante, y se compara contra una regla simple: la frecuencia de cada resultado en la liga hasta el día anterior.', 'If the model says 40%, does it happen 4 times in 10? Here home, draw and away are checked separately and compared against a simple rule: each result\'s frequency in the league up to the day before.')}</p>
      <div class="lmc-chips" role="group" aria-label="${T('Fuente', 'Source')}">${Object.entries(J.fuentes).map(([k, f]) => `<button type="button" data-ep-f="${k}" aria-pressed="${ui.f === k}">${k === 'publicado' ? T('Publicado', 'Published') : k === 't24' ? T('Publicado 24 h antes', 'Published 24 h ahead') : T('Validación (reconstruida)', 'Validation (rebuilt)')} <small>n ${f.n.toLocaleString(loc())}</small></button>`).join('')}</div>
      <p class="nota">${F.tipo === 'sellado' ? T('Pronósticos reales, publicados antes de cada partido y sellados en el registro verificable.', 'Real forecasts, published before each match and sealed in the verifiable ledger.') : T('Reconstrucción histórica del modelo v2 con parámetros fijados antes del corte. No son pronósticos publicados en su momento.', 'Historical reconstruction of the v2 model with parameters fixed before the cut-off. Not forecasts published at the time.')}${chica ? ' ' + T('Muestra chica: los intervalos son anchos y no se saca conclusión.', 'Small sample: intervals are wide and no conclusion is drawn.') : ''}</p>
      <div class="ep-ks">${kpi(T('Partidos', 'Matches'), F.n.toLocaleString(loc()), '')}
        ${kpi(T('Brier del modelo', 'Model Brier'), nf(F.brier), T(`frecuencia de la liga ${nf(F.brier_base_liga)} · azar ${nf(F.brier_azar)}`, `league frequency ${nf(F.brier_base_liga)} · chance ${nf(F.brier_azar)}`))}
        ${kpi(T('Mejora sobre la liga', 'Skill over league'), pc(F.skill_vs_liga), T('1 − Brier modelo / Brier liga', '1 − model Brier / league Brier'))}
        ${kpi(T('Diferencia con la liga', 'Difference vs league'), sg(F.delta_vs_liga), ic ? `IC 95 % [${sg(ic[0])}; ${sg(ic[1])}] · ${veredicto}` : veredicto)}</div>
      <div class="ep-cols">
        <section class="lmc-box"><h3>${T('Curvas por resultado', 'Curves by outcome')}</h3>
          <div class="lmc-chips" role="group" aria-label="${T('Resultados visibles', 'Visible outcomes')}">${['1', 'X', '2'].map((c) => `<button type="button" data-ep-cl="${c}" aria-pressed="${ui.cl[c]}"><span class="ep-dot" style="background:${COL[c]}"></span>${N[c]}</button>`).join('')}</div>
          ${grafico(F)}<p class="nota">${T('Cerca de la diagonal = bien calibrado. Las barras son el intervalo de Wilson del 95 %. Solo bandas con 5 o más casos.', 'Near the diagonal = well calibrated. Bars are the 95% Wilson interval. Only bands with 5 or more cases.')}</p></section>
        <section class="lmc-box"><h3>${T('¿Sobreestima o subestima?', 'Over- or underestimates?')}</h3>
          <div class="ep-sc"><table class="ep-tb"><thead><tr><th scope="col">${T('Resultado', 'Outcome')}</th><th scope="col">${T('Dijo (media)', 'Said (mean)')}</th><th scope="col">${T('Pasó', 'Happened')}</th><th scope="col">Wilson 95 %</th><th scope="col">${T('Desvío', 'Gap')}</th><th scope="col">${T('Lectura', 'Reading')}</th></tr></thead><tbody>${F.clases.map(filaCl).join('')}</tbody></table></div>
          ${CS ? `<p class="nota"><b>${T('¿Lo corregimos?', 'Do we correct it?')}</b> ${T(`Probamos un ajuste por clase con los partidos de 2025 y lo medimos en dos ventanas de 2026: ${sg(CS.ventana_1.delta)} y ${sg(CS.ventana_2.delta)} de Brier. No mejora fuera de muestra, así que queda ${esc(CS.estado)} y el modelo no se toca.`, `We tried a per-class adjustment fitted on 2025 matches and measured it in two 2026 windows: ${sg(CS.ventana_1.delta)} and ${sg(CS.ventana_2.delta)} Brier. It does not improve out of sample, so it is ${esc(CS.estado)} and the model is left unchanged.`)}</p>` : ''}
        </section></div>
      ${F.ligas && F.ligas.length ? `<h2 class="ep-h2">${T('Por liga', 'By league')}</h2><div class="ep-sc"><table class="ep-tb ep-lg"><thead><tr><th scope="col">${T('Liga', 'League')}</th><th scope="col">n</th><th scope="col">${T('Brier modelo', 'Model Brier')}</th><th scope="col">${T('Brier liga', 'League Brier')}</th><th scope="col">${T('Diferencia', 'Difference')}</th></tr></thead><tbody>${F.ligas.map((l) => `<tr><th scope="row">${esc(compN(l.c))}</th><td data-l="n">${l.n}</td><td data-l="${T('Modelo', 'Model')}">${nf(l.brier)}</td><td data-l="${T('Liga', 'League')}">${nf(l.brier_base_liga)}</td><td data-l="${T('Diferencia', 'Difference')}" class="${l.brier < l.brier_base_liga ? 'ep-ok' : 'ep-mal'}">${sg(l.brier - l.brier_base_liga)}</td></tr>`).join('')}</tbody></table></div><p class="nota">${T('Ligas con 20 o más partidos. Con pocas observaciones por liga, las diferencias pueden ser azar.', 'Leagues with 20 or more matches. With few observations per league, differences may be chance.')}</p>` : ''}
      <p class="nota">${esc(J.metodo)} ${T('Actualizado', 'Updated')}: ${esc(String(J.generado).replace('T', ' ').slice(0, 16))} UTC. <a href="#prueba">${T('Ver el registro verificable', 'See the verifiable ledger')}</a> · <a href="#modelos">${T('Estado de cada modelo', 'Status of each model')}</a> · <a href="data/modelos/calibracion_espejo.json" download>calibracion_espejo.json</a></p>
    </section>`;
  };

  document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('epf-d')) ui.det = e.target.open; }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-ep-f],[data-ep-cl]'); if (!b) return;
    if (b.dataset.epF) ui.f = b.dataset.epF;
    else { ui.cl[b.dataset.epCl] = !ui.cl[b.dataset.epCl]; if (!Object.values(ui.cl).some(Boolean)) ui.cl[b.dataset.epCl] = true; }
    A.rerender();
  });

  const st = document.createElement('style');
  st.textContent = `
.epf{max-width:760px!important}.epf .epf-l{font-size:18px}.epf h2{font-size:18px;margin:20px 0 4px}.epf-op{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin:14px 0 10px}
.epf-op button{min-height:60px;padding:8px 12px;border-radius:12px;border:1px solid var(--l);background:var(--s);color:inherit;font:500 14px/1.3 Inter,system-ui,sans-serif;text-align:left;cursor:pointer}.epf-op button b,.epf-op button small{display:block}.epf-op button b{font-size:16px}.epf-op button[aria-pressed=true]{border-color:var(--a);box-shadow:inset 0 0 0 1px var(--a)}
.epf .epf-o{color:var(--m);font-size:14px}.epf-r{list-style:none;margin:0;padding:0}.epf-r li{padding:12px 0;border-top:1px solid var(--l)}.epf-r h3{font-size:16px;margin:0 0 6px}.epf-r h3 small{font-weight:500}
.epf .epf-r p{display:grid;grid-template-columns:116px minmax(0,1fr) 34px;align-items:center;gap:10px;margin:0 0 4px;font-size:14px}.epf-r p span{color:var(--m)}.epf-r p b{font-size:19px;text-align:right;font-variant-numeric:tabular-nums}
.epf-r i{display:block;height:10px;border-radius:5px;background:var(--s);overflow:hidden}.epf-r u{display:block;height:100%;border-radius:5px;background:var(--a)}.epf-r .y u{background:var(--ok)}
.epf-k{display:grid;gap:0;margin:14px 0}.epf-k>div{display:grid;grid-template-columns:116px minmax(0,1fr);gap:10px;padding:12px 0;border-top:1px solid var(--l)}.epf-k dt{color:var(--m);font-size:14px;padding-top:6px}.epf-k dd{margin:0}.epf-k dd b{display:block;font-size:26px;line-height:1.2}.epf-k dd span{font-size:14px;color:var(--m)}
.epf-e{list-style:none;margin:0 0 14px;padding:0}.epf-e li{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--l)}.epf-e li>span{min-width:0;overflow-wrap:anywhere}.epf-e small{display:block}.epf-e li>b{white-space:nowrap;font-size:18px}
.epf .epf-f{font-weight:600;padding:12px 0;border-top:1px solid var(--l)}.epf-d{border-top:1px solid var(--l);margin-top:14px}.epf-d>summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:600;color:var(--a)}.epf-d>summary::before{content:'+';width:22px;font-size:20px}.epf-d[open]>summary::before{content:'−'}
.ep .sub{max-width:72ch}.ep-ks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}@media(min-width:1024px){.ep-ks{grid-template-columns:repeat(4,minmax(0,1fr))}}
.ep-k{border:1px solid var(--dv-borde,#2A3A5A);border-radius:var(--dv-r-m,12px);background:var(--dv-s1,#111A2E);padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}
.ep-k small{font-size:12px;color:var(--dv-tx3,#8796B5)}.ep-k b{font-size:24px;font-variant-numeric:tabular-nums}.ep-k span{font-size:12px;color:var(--dv-tx2,#B6C3DE);overflow-wrap:anywhere}
.ep-cols{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:1500px){.ep-cols{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}}
.ep-svg{display:block;width:100%;max-width:540px;height:auto;margin:6px auto}.ep-svg .ep-t{font:11px Inter,sans-serif;fill:var(--dv-tx3,#8796B5)}
.ep-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:middle;box-shadow:0 0 0 2px var(--dv-fondo,#0A1020)}
.ep-sc{overflow-x:auto}.ep-tb{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.ep-tb th,.ep-tb td{padding:6px;border-top:1px solid var(--dv-borde-suave,#22304D);text-align:right;white-space:nowrap}
.ep-tb th[scope=row],.ep-tb thead th:first-child{text-align:left}.ep-ok{color:var(--dv-ok,#22C55E)}.ep-mal{color:var(--dv-aviso,#F5A524)}
.ep-tag{display:inline-block;font-size:11px;padding:2px 6px;border-radius:999px;border:1px solid var(--dv-borde,#2A3A5A)}.ep-tag.ok{color:var(--dv-ok,#22C55E)}.ep-tag.mal{color:var(--dv-aviso,#F5A524)}
.ep-h2{font-size:18px;margin:18px 0 6px}.ep .lmc-chips button small{opacity:.7;margin-left:4px}
@media(max-width:640px){.ep-tb thead{display:none}.ep-tb,.ep-tb tbody{display:block}
.ep-tb tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 8px;padding:8px 0;border-top:1px solid var(--dv-borde-suave,#22304D)}
.ep-tb th,.ep-tb td{border:0;padding:2px 0;text-align:left;white-space:normal}.ep-tb th,.ep-tb td.ep-lec{grid-column:1/3}
.ep-tb td[data-l]::before{content:attr(data-l) " · ";color:var(--dv-tx3,#8796B5)}}
`;
  document.head.appendChild(st);
})();
