/* estructura.js · 2026-12-08 · orden de FAVIO: "separar AnalyticData en un solo lugar"
   1. La portada (#portada, la entrada de la web) queda solo como la explicación de la empresa: un árbol
      AnalyticData → 1 AD Analytics, 2 AD Tactical, 3 AD Creator Studio, con para qué sirve cada una.
      La portada larga anterior no se borra: sigue en #portada-detalle ("Presentación completa").
   2. Todo lo de AD Analytics (estadísticas, herramientas, Mi espacio, perfil, roles y planes) vive adentro
      de AD Analytics, con un menú lateral ordenado por grupos y una barra inferior corta en celular
      (Inicio · En vivo · Partidos · Simulador · Mi panel).
   3. Arriba de la pantalla de inicio de AD Analytics se suma el mapa de la división (los mismos grupos en tarjetas).
   Capa aparte: no toca app.js ni las otras capas. Para volver atrás alcanza con quitar el <script> y el <link>. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.V.portada) return;
  const V = A.V, S = A.S;
  const LG = () => (S && S.cfg && S.cfg.lang) || 'es';
  const L = (es, en, de) => (LG() === 'en' ? en : LG() === 'de' && de != null ? de : es);
  const ic = (k, s) => (A.CP && A.CP.ic ? A.CP.ic(k, s || 18) : '');
  const esc = A.esc || (t => String(t));

  /* ---------- 1. Portada: árbol de la empresa ---------- */
  const DIV = [
    {n: 1, k: 'analytics', c: '#00E5FF', nom: 'AD Analytics', href: '#inicio',
      tag: ['Estadísticas y probabilidades', 'Statistics and probabilities'],
      para: ['Para saber qué puede pasar en un partido y medir qué tan bien lo analizás.', 'To know what can happen in a match and measure how well you analyse it.'],
      it: [['Partidos, ligas y selecciones con datos reales y su fuente', 'Matches, leagues and national teams with real, sourced data'],
        ['Probabilidades del modelo en porcentaje, nunca como cuota', 'Model probabilities as percentages, never as odds'],
        ['Mi análisis, Mi banca y seguimiento de tu rendimiento', 'My analysis, my bankroll and performance tracking']],
      ilu: '<path d="M8 40V28M16 40V22M24 40V16M32 40V10" stroke-width="5" stroke-linecap="round"/><path d="M6 24l10-8 8 5 14-13" fill="none" stroke-width="2"/>'},
    {n: 2, k: 'tactical', c: '#2EE6A6', nom: 'AD Tactical', href: '#tactical',
      tag: ['Inteligencia táctica', 'Tactical intelligence'],
      para: ['Para ver el partido en la cancha y entender por qué pasa lo que pasa.', 'To see the match on the pitch and understand why things happen.'],
      it: [['Pizarra táctica 2D y vista 3D', '2D tactical board and 3D view'],
        ['Formaciones, red de pases y mapas de calor', 'Formations, passing networks and heatmaps'],
        ['AD Scouting: inteligencia de jugadores', 'AD Scouting: player intelligence']],
      ilu: '<rect x="4" y="6" width="40" height="36" rx="3" fill="none" stroke-width="2"/><path d="M24 6v36" stroke-width="1.5"/><circle cx="24" cy="24" r="6" fill="none" stroke-width="1.5"/><circle cx="13" cy="16" r="2.5" stroke="none"/><circle cx="15" cy="32" r="2.5" stroke="none"/><circle cx="34" cy="20" r="2.5" stroke="none"/><path d="M13 16l21 4" stroke-dasharray="2 3" stroke-width="1.5"/>'},
    {n: 3, k: 'creator', c: '#A98BFF', nom: 'AD Creator Studio', href: '#creator',
      tag: ['Producción de video', 'Video production'],
      para: ['Para convertir el análisis en un video listo para publicar.', 'To turn the analysis into a video ready to publish.'],
      it: [['Guion con datos verificados y aviso si algo no coincide', 'Script with verified data and a warning when something does not match'],
        ['Escenas con la jugada real y gráficos animados', 'Scenes with the real play and animated graphics'],
        ['Formatos para YouTube, Instagram y TikTok', 'Formats for YouTube, Instagram and TikTok']],
      ilu: '<rect x="4" y="8" width="30" height="24" rx="3" fill="none" stroke-width="2"/><path d="M16 15v10l8-5z" stroke="none"/><path d="M34 16l10-6v20l-10-6" fill="none" stroke-width="2"/><path d="M4 40h40" stroke-width="2"/><path d="M14 37v6" stroke-width="2"/>'}
  ];
  const chk = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l4 4 10-10"/></svg>';
  const fle = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const T = (p) => L(p[0], p[1]);

  function home() {
    const top = A.lpTop ? A.lpTop('portada') : '';
    const rama = (d) => `<li class="ae-rama" style="--c:${d.c}">
      <a class="ae-div" href="${d.href}" aria-label="${esc(d.nom)}: ${esc(T(d.tag))}. ${L('Entrar', 'Enter')}">
        <span class="ae-num" aria-hidden="true">${d.n}</span>
        <span class="ae-ilu" aria-hidden="true"><svg viewBox="0 0 48 48" fill="${d.c}" stroke="${d.c}">${d.ilu}</svg></span>
        <span class="ae-cab"><b>${esc(d.nom)}</b><small>${esc(T(d.tag))}</small></span>
        <span class="ae-para">${esc(T(d.para))}</span>
        <span class="ae-it">${d.it.map(x => `<span>${chk}${esc(T(x))}</span>`).join('')}</span>
        <span class="ae-ir">${L('Entrar a', 'Enter')} ${esc(d.nom)} ${fle}</span>
      </a></li>`;
    return `<div class="lp ae-home">${top}
    <section class="ae-hero"><span class="ae-kick"><i aria-hidden="true"></i>${L('Inteligencia futbolística · prototipo gratuito', 'Football intelligence · free prototype')}</span>
      <h1>${L('Una empresa.', 'One company.')} <span>${L('Tres divisiones.', 'Three divisions.')}</span></h1>
      <p>${L('AnalyticData reúne los datos del fútbol en un solo lugar. Cada división los usa para algo distinto: entenderlos, verlos en la cancha y contarlos en video.', 'AnalyticData brings football data together in one place. Each division uses it for something different: understanding it, seeing it on the pitch and telling it on video.')}</p>
      <div class="ad-cta" style="text-align:left"><span class="ad-cta-ic" aria-hidden="true">%</span><div class="ad-cta-tx"><b>${L('Analizá tu probabilidad', 'Analyse your probability')}</b><small>${L('Elegí partidos y condiciones (resultado, goles, córners, tarjetas, remates) y mirá el % AD, el de todo junto y la cuota esperable, también en vivo.', 'Pick matches and conditions and see the AD %, the combined % and the expected odds, also live.')}</small></div><div class="ad-cta-bs"><a class="ad-cta-b" href="#hoy">${L('Elegir partidos', 'Pick matches')} →</a><a class="ad-cta-b sec" href="#jugada">${L('Mi análisis', 'My analysis')}</a></div></div></section>
    <section class="ae-arbol" id="sec-arbol" aria-labelledby="ae-raiz-t">
      <div class="ae-raiz"><span class="ae-raiz-ic" aria-hidden="true">${A.lpLogo ? A.lpLogo(26) : ''}</span>
        <div><b id="ae-raiz-t">AnalyticData</b><small>${L('La empresa: un solo banco de datos, una sola cuenta y tres divisiones.', 'The company: one data bank, one account and three divisions.')}</small></div></div>
      <ol class="ae-ramas">${DIV.map(rama).join('')}</ol>
      <div class="ae-db"><span class="ae-db-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg></span>
        <div><b>AD DataBank</b><small>${L('La infraestructura de datos que comparten las tres divisiones: partidos, equipos, jugadores, fuentes, licencias y la validación de cada predicción. No es una cuarta división.', 'The data infrastructure shared by the three divisions: matches, teams, players, sources, licences and the validation of every prediction. It is not a fourth division.')}</small></div></div>
    </section>
    <section class="ae-sec" aria-labelledby="ae-dif-t"><h2 id="ae-dif-t">${L('Qué nos diferencia', 'What sets us apart')}</h2>
      <div class="ae-cards">${[
        ['check', L('Probabilidad, no cuota', 'Probability, not odds'), L('Mostramos el porcentaje de nuestro modelo. La cuota de una casa aparece aparte, solo como referencia, y si no hay una actualizada dice «no disponible».', 'We show our model\'s percentage. A bookmaker\'s odds appear separately, only as a reference, and say "not available" when there is no current one.')],
        ['chart', L('Medimos si acertamos', 'We measure whether we are right'), L('Cada estimación queda congelada antes del partido y después se compara con lo que pasó. Publicamos el resultado, también cuando nos va mal.', 'Every estimate is frozen before the match and then compared with what happened. We publish the result, even when it goes badly.')],
        ['db', L('Cada dato dice de dónde sale', 'Every number shows its source'), L('Fuente, fecha, tamaño de muestra e incertidumbre. Lo que es demostración o simulación se rotula como tal.', 'Source, date, sample size and uncertainty. Anything that is a demo or simulation is labelled as such.')],
        ['layers', L('Del dato al video', 'From data to video'), L('El mismo partido pasa del análisis a la pizarra táctica y de ahí al video, con una sola cuenta.', 'The same match goes from analysis to the tactical board and on to video, with one account.')]
      ].map(([i, t, d]) => `<div class="ae-card">${ic(i, 20)}<b>${t}</b><p>${d}</p></div>`).join('')}</div></section>
    <section class="ae-sec" aria-labelledby="ae-met-t"><h2 id="ae-met-t">${L('Nuestra metodología', 'Our methodology')}</h2>
      <ol class="ae-met">${[
        [L('Datos con fuente', 'Sourced data'), L('Solo fuentes autorizadas (APIs oficiales y bases abiertas con licencia). Nada de datos inventados para llenar pantallas.', 'Only authorised sources (official APIs and licensed open datasets). No made-up data to fill screens.')],
        [L('Modelos propios', 'Our own models'), L('Un modelo estadístico que combina goles esperados (Poisson) y fuerza de los equipos (Elo). Cada mejora entra solo si mejora el resultado fuera de muestra.', 'A statistical model that combines expected goals (Poisson) and team strength (Elo). Every change goes in only if it improves out-of-sample results.')],
        [L('Validación histórica', 'Historical validation'), L('Si decimos 70 %, tiene que cumplirse cerca de 7 de cada 10 veces. Lo medimos con Brier, Log Loss y curvas de calibración, y avisamos cuando la muestra es chica.', 'If we say 70 %, it should happen about 7 times out of 10. We measure it with Brier, Log Loss and calibration curves, and warn when the sample is small.')],
        [L('Inteligencia artificial para explicar', 'AI to explain'), L('La IA lee capturas y explica los números en lenguaje simple. Los porcentajes los calcula el modelo, porque la IA sola pronostica peor.', 'AI reads screenshots and explains the numbers in plain language. Percentages come from the model, because AI alone forecasts worse.')]
      ].map(([t, d], k) => `<li><i aria-hidden="true">${k + 1}</i><div><b>${t}</b><p>${d}</p></div></li>`).join('')}</ol></section>
    <section class="ae-flujo" aria-label="${L('Cómo se conectan', 'How they connect')}">
      ${DIV.map(d => `<span style="--c:${d.c}"><i>${d.n}</i>${esc([L('El dato', 'The data'), L('La cancha', 'The pitch'), L('El video', 'The video')][d.n - 1])}</span>`).join(`<b aria-hidden="true">→</b>`)}
      <p>${L('El mismo partido pasa de una división a la otra sin volver a cargar nada.', 'The same match moves from one division to the next without loading anything again.')}</p></section>
    <nav class="ae-mas" aria-label="${L('Más sobre AnalyticData', 'More about AnalyticData')}">
      <a href="#empresa">${L('Conocer la empresa', 'About the company')}</a><a href="#portada-detalle">${L('Presentación completa', 'Full presentation')}</a><a href="#avance">${L('Avance del proyecto', 'Project progress')}</a></nav>
    <footer class="lp-foot"><span>© 2026 AnalyticData</span><nav><a href="#empresa">${L('La empresa', 'Company')}</a><a href="#empresa-contacto">${L('Contacto', 'Contact')}</a><a href="#empresa-contacto">${L('Privacidad', 'Privacy')}</a></nav></footer></div>`;
  }
  const origP = V.portada;
  V.portada = function (arg) {
    if (arg === 'detalle') return origP.call(this, '');
    if (arg === 'productos') S.ui.irA = 'arbol';
    try { return home(); } catch (e) { return origP.apply(this, arguments); }
  };

  /* ---------- 2. Menú de AD Analytics por grupos ---------- */
  const GRUPOS = [
    ['explorar', ['Explorar', 'Explore'], [
      ['inicio', 'home', 'Inicio de Analytics', 'Analytics home'], ['partidos', 'ball', 'Partidos', 'Matches'], ['probabilidades', 'grid', 'Probabilidades por partido', 'Probabilities by match'], ['envivo', 'play', 'En vivo', 'Live'], ['prepartido', 'compare', 'Prepartido', 'Pre-match'],
      ['calendario', 'cal', 'Calendario', 'Calendar'], ['competiciones', 'trophy', 'Ligas y países', 'Leagues and countries'],
      ['selecciones', 'globe', 'Selecciones', 'National teams'], ['buscar', 'search', 'Buscar', 'Search']]],
    ['analizar', ['Analizar', 'Analyse'], [
      ['analizador', 'compare', 'Analizar partido', 'Analyse a match'], ['estadisticas', 'bars', 'Estadísticas', 'Statistics'],
      ['mercados', 'grid', 'Mercados', 'Markets'], ['destacados', 'fire', 'Destacados del analista', 'Analyst picks'],
      ['modelos', 'cpu', 'Modelos y precisión', 'Models and accuracy'], ['prueba', 'cpu', 'Así nos fue (registro verificable)', 'Track record (verifiable)'], ['espejo', 'cpu', 'Espejo de calibración', 'Calibration mirror'], ['fuentes', 'news', 'Fuentes de datos', 'Data sources']]],
    ['mio', ['Mi espacio', 'My space'], [
      ['jugada', 'target', 'Simulador · Mi análisis', 'Simulator · My analysis'], ['boleta', 'layers', 'Mi Boleta AD', 'My AD Slip'], ['lab', 'cpu', 'Research Lab', 'Research Lab'], ['analisis', 'layers', 'Análisis guardados', 'Saved analyses'],
      ['banca', 'scale', 'Mi banca', 'My bankroll'], ['seguimiento', 'chart', 'Seguimiento y ROI', 'Tracking and ROI'],
      ['rendimiento', 'history', 'Mi rendimiento', 'My performance'], ['simulador', 'target', 'Simulador histórico', 'Historical simulator'],
      ['desafio', 'trophy', 'Desafío del finde', 'Weekend challenge']]],
    ['cuenta', ['Cuenta', 'Account'], [
      ['cuenta', 'user', 'Mi cuenta', 'My account'], ['perfil', 'cog', 'Perfil y ajustes', 'Profile and settings'],
      ['admin-usuarios', 'people', 'Roles y usuarios', 'Roles and users'], ['planes', 'star', 'Planes', 'Plans'], ['ayuda', 'info', 'Ayuda', 'Help']]]
  ];
  const DESC = {explorar: ['Partidos de hoy, en vivo, calendario, ligas y selecciones.', 'Today\'s matches, live, calendar, leagues and national teams.'],
    analizar: ['El análisis de cada partido, las estadísticas y cómo rinde el modelo.', 'Each match analysis, statistics and how the model performs.'],
    mio: ['Lo que armás vos: tus análisis, tu banca y tu rendimiento.', 'What you build: your analyses, bankroll and performance.'],
    cuenta: ['Tu perfil, los roles, los planes y la ayuda.', 'Your profile, roles, plans and help.']};

  /* regla de FAVIO (8-dic): el público nunca ve un ingreso de administración; solo quien tiene rol interno */
  const conRol = () => { try { const c = A.cuenta && A.cuenta.sesion && A.cuenta.sesion(); return !!(c && c.rol); } catch (e) { return false; } };
  function menuLateral() {
    return `<nav class="ae-nav" data-nav aria-label="${L('Secciones de AD Analytics', 'AD Analytics sections')}">
      <a class="ae-volver" href="#portada">${ic('arrow', 16)}<span>${L('Volver a AnalyticData', 'Back to AnalyticData')}</span></a>
      <p class="ae-marca"><i aria-hidden="true"></i>AD Analytics</p>
      ${GRUPOS.map(([k, t, its]) => `<div class="ae-g" role="group" aria-labelledby="ae-g-${k}"><p class="ae-gt" id="ae-g-${k}">${esc(T(t))}</p>
        ${its.filter(([h]) => h !== 'admin-usuarios' || conRol()).map(([h, i, es, en]) => `<a class="it" href="#${h}">${ic(i, 19)}<span>${esc(L(es, en))}</span></a>`).join('')}</div>`).join('')}</nav>`;
  }
  /* barra inferior del boceto de FAVIO (orden maestra 8-dic): Inicio · En vivo · Partidos · Simulador · Mi panel.
     El resto de las secciones está en el menú (botón de tres rayas arriba a la izquierda). */
  /* orden maestra de implementación (8-dic 12:04, punto 20): Inicio · Partidos · Simulador · Mis análisis · Perfil. En vivo queda dentro de Partidos (pestaña En vivo) y en el menú. */
  const TAB = [['inicio', 'home', 'Inicio', 'Home'], ['partidos', 'ball', 'Partidos', 'Matches'], ['jugada', 'target', 'Simulador', 'Simulator'], ['analisis', 'doc', 'Mis análisis', 'My analyses'], ['cuenta', 'user', 'Perfil', 'Profile']];
  function barraInferior() {
    return TAB.map(([h, i, es, en]) => `<a href="#${h}">${ic(i, 22)}<span>${esc(L(es, en))}</span></a>`).join('');
  }
  let idioma = null;
  function aplicarMarco() {
    const side = document.getElementById('side'), tab = document.getElementById('tabbar');
    if (side && side.children.length) {
      const nueva = side.querySelector(':scope > nav.ae-nav');
      if (!nueva || idioma !== LG() + conRol()) {
        const vieja = nueva || side.querySelector(':scope > nav[data-nav]');
        const t = document.createElement('div'); t.innerHTML = menuLateral();
        if (vieja) vieja.replaceWith(t.firstElementChild); else side.prepend(t.firstElementChild);
        idioma = LG() + conRol();
        try { if (A.render && document.getElementById('app').innerHTML && !document.getElementById('carga')) marcarActual(); } catch (e) { }
      }
    }
    if (tab && tab.children.length && (tab.dataset.ae !== LG())) { tab.innerHTML = barraInferior(); tab.dataset.ae = LG(); marcarActual(); }
  }
  /* marca la sección actual en los menús nuevos (la misma lógica de app.js, que corre en cada render) */
  const PADRE = {hoy: 'partidos', partido: 'partidos', favoritos: 'partidos', ligas: 'competiciones', competicion: 'competiciones', seleccion: 'selecciones', confederacion: 'selecciones', internacionales: 'selecciones',
    equipo: 'estadisticas', equipos: 'estadisticas', motor: 'modelos', registro: 'analisis', estrategias: 'analisis', pronosticos: 'analisis', intuicion: 'analisis', jugar: 'simulador', configuracion: 'perfil', panel: 'cuenta', admin: 'admin-usuarios', envivo: 'partidos', calendario: 'partidos', ficha: 'partidos', banca: 'cuenta', seguimiento: 'cuenta', rendimiento: 'analisis'};
  function marcarActual() {
    const h = (location.hash.slice(1) || 'portada'), v = h.split(/-(.+)/)[0];
    const SX = A.simple && A.simple.on() ? A.simple : null;
    for (const n of document.querySelectorAll('#side nav.ae-nav, #tabbar' + (SX ? ', #menu' : ''))) {
      const hs = [...n.querySelectorAll('a')].map(a => a.getAttribute('href').slice(1));
      const k = [h, v, SX && SX.PADRE[v], PADRE[v]].find(x => x && hs.includes(x));
      n.querySelectorAll('a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href').slice(1) === k ? 'page' : 'false'));
      const mas = n.querySelector('[data-ae-menu]'); if (mas) mas.classList.toggle('act', !k && !document.body.classList.contains('corp'));
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-ae-menu]'); if (!b) return;
    const m = document.getElementById('btnMenu'); if (m) m.click();
  });

  /* ---------- 3. Inicio de AD Analytics: accesos rápidos, Champions League y mapa de la división ---------- */
  const crest = (id) => { const e = S.E && S.E[id]; return e && e.e ? `<img class="ae-cr" src="${esc(e.e)}" alt="" loading="lazy" width="22" height="22">` : `<span class="ae-cr ae-cr-ph" aria-hidden="true">${esc(((e && e.tla) || '?').slice(0, 3))}</span>`; };
  const nomE = (id) => esc((S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || L('Equipo ', 'Team ') + id);
  const LOCALE = () => ({en: 'en-GB', de: 'de-DE'}[LG()] || 'es-AR');
  const hora = (f) => new Date(f).toLocaleTimeString(LOCALE(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const dia = (f) => { const d = new Date(f), k = (x) => x.toDateString(); if (k(d) === k(new Date())) return L('Hoy', 'Today'); if (k(d) === k(new Date(Date.now() + 864e5))) return L('Mañana', 'Tomorrow'); if (k(d) === k(new Date(Date.now() - 864e5))) return L('Ayer', 'Yesterday'); return d.toLocaleDateString(LOCALE(), {weekday: 'long', day: 'numeric', month: 'short'}); };
  const pc = (x) => (x == null ? '—' : (100 * x).toLocaleString(LOCALE(), {maximumFractionDigits: 0}) + ' %');
  /* partidos de Champions de la jornada actual (ayer, hoy y los próximos días), con datos reales de football-data.org */
  function champions() {
    if (!S.P) return [];
    const ahora = Date.now(), desde = ahora - 36 * 36e5, hasta = ahora + 4 * 864e5;
    let L0 = S.P.filter((p) => p.c === 'CL' && +new Date(p.f) >= desde && +new Date(p.f) <= hasta);
    if (!L0.length) L0 = S.P.filter((p) => p.c === 'CL' && +new Date(p.f) > ahora).sort((x, y) => x.f.localeCompare(y.f)).slice(0, 9);
    const ord = (p) => (['IN_PLAY', 'PAUSED'].includes(p.st) ? 0 : 1);
    return L0.sort((x, y) => ord(x) - ord(y) || x.f.localeCompare(y.f));
  }
  function filaPartido(p) {
    const vivo = ['IN_PLAY', 'PAUSED'].includes(p.st), fin = p.st === 'FINISHED' && p.gl != null, m = p.m;
    const est = vivo ? `<span class="ae-st vivo">${p.st === 'PAUSED' ? L('Entretiempo', 'Half-time') : L('En vivo', 'Live')}</span>` : fin ? `<span class="ae-st fin">${L('Final', 'Full time')}</span>` : `<span class="ae-st">${hora(p.f)}</span>`;
    const marc = (vivo || fin) && p.gl != null ? `<b class="ae-mc">${p.gl} - ${p.gv}</b>` : '<b class="ae-mc ae-vs">vs</b>';
    const prob = m ? `<span class="ae-pr" aria-label="${L('Probabilidad del modelo AD', 'AD model probability')}: 1 ${pc(m.p1)}, X ${pc(m.px)}, 2 ${pc(m.p2)}">${[['1', m.p1], ['X', m.px], ['2', m.p2]].map(([k, v]) => `<span><i>${k}</i>${pc(v)}<u style="width:${Math.round(100 * v)}%"></u></span>`).join('')}</span>`
      : `<span class="ae-pr ae-sd">${L('Sin estimación: falta historia de algún equipo', 'No estimate: missing history for a team')}</span>`;
    return `<li><a class="ae-pt" href="#partido-${p.id}">${est}<span class="ae-eq">${crest(p.l)}<span>${nomE(p.l)}</span></span>${marc}<span class="ae-eq ae-eqv"><span>${nomE(p.v)}</span>${crest(p.v)}</span>${prob}</a></li>`;
  }
  function bloqueInicio() {
    const CL = champions(), dias = [...new Set(CL.map((p) => new Date(p.f).toDateString()))];
    const acc = [['jugada', '', 'target', L('Simulador', 'Simulator'), L('Una o varias condiciones, de uno o varios partidos', 'One or more conditions, one or more matches')],
      ['jugada', 'merc', 'doc', L('Importar análisis', 'Import analysis'), L('Subí la captura de otra plataforma y comparala con el % AD', 'Upload a screenshot from another platform and compare it with AD %')],
      ['cuenta', '', 'user', L('Mi panel', 'My dashboard'), L('Tus análisis, aciertos, ROI simulado y gráficos', 'Your analyses, hits, simulated ROI and charts')]];
    const gen = S.gen ? `${L('datos al', 'data as of')} ${esc(S.gen)}` : '';
    return `<section class="ae-ini" aria-label="${L('Accesos rápidos y Champions League', 'Quick access and Champions League')}">
      <div class="ae-acc">${acc.map(([h, v, i, t, d]) => `<a class="ae-ac" href="#${h}"${v ? ` data-ae-vista="${v}"` : ''}>${ic(i, 22)}<span><b>${esc(t)}</b><small>${esc(d)}</small></span></a>`).join('')}</div>
      ${CL.length ? `<div class="ae-cl"><div class="ae-cl-c"><h2>${L('Champions League', 'Champions League')} <small>${CL[0].md ? L('Jornada ', 'Matchday ') + CL[0].md : ''}</small></h2><a href="#competicion-CL">${L('Ver la competición', 'See the competition')}</a></div>
        ${dias.map((d) => { const ps = CL.filter((p) => new Date(p.f).toDateString() === d); return `<h3 class="ae-dia">${esc(dia(ps[0].f))} <small>(${ps.length})</small></h3><ul class="ae-lista">${ps.map(filaPartido).join('')}</ul>`; }).join('')}
        <p class="ae-fuente">${L('Calendario, horarios y resultados: football-data.org (API oficial, plan gratis)', 'Calendar, kick-off times and results: football-data.org (official API, free plan)')} · ${gen} · ${L('Hora local de tu dispositivo', 'Your device local time')} · ${L('1 X 2 = probabilidad del modelo AD, no es una cuota', '1 X 2 = AD model probability, not odds')}</p></div>` : ''}
    </section>`;
  }
  function mapa() {
    return `<section class="ae-mapa" aria-label="${L('Todo AD Analytics', 'All of AD Analytics')}"><div class="ae-mapa-c"><h2>${L('Todo AD Analytics', 'All of AD Analytics')}</h2><a href="#portada">${L('Ver las 3 divisiones', 'See the 3 divisions')}</a></div>
      <div class="ae-mapa-g">${GRUPOS.map(([k, t, its]) => `<div class="ae-mg ae-mg-${k}"><b>${esc(T(t))}</b><small>${esc(T(DESC[k]))}</small>
        <ul>${its.map(([h, i, es, en]) => `<li><a href="#${h}">${ic(i, 16)}${esc(L(es, en))}</a></li>`).join('')}</ul></div>`).join('')}</div></section>`;
  }
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('[data-ae-vista]'); if (a) S.ui.bjVista = a.dataset.aeVista; }, true);
  const origI = V.inicio;
  if (origI) V.inicio = function () {
    const h = origI.apply(this, arguments);
    try {
      const i = h.indexOf('<div class="home"');
      const pre = bloqueInicio();
      const conMapa = h.replace(/(<div class="h-extra")/, mapa() + '$1');
      return i >= 0 ? conMapa.slice(0, i) + pre + conMapa.slice(i) : pre + conMapa;
    } catch (e) { return h; }
  };

  /* ---------- 4. Logo oficial de AnalyticData (FAVIO 8-dic): pelota con barras y flecha, en lugar del ícono anterior ---------- */
  const LOGO = 'img/marca/logo-ad-oscuro-440.png', ICONO = 'img/marca/icono-ad-180.png';
  const imgLogo = (cls) => `<img class="${cls}" src="${LOGO}" alt="AnalyticData" width="440" height="93" decoding="async">`;
  function marca() {
    const h = document.querySelector('header.top .logo');
    if (h && !h.querySelector('.ad-logo')) { h.innerHTML = imgLogo('ad-logo'); h.setAttribute('aria-label', 'AnalyticData, inicio'); }
    document.querySelectorAll('.lp-logo').forEach((a) => { if (!a.querySelector('.ad-logo')) a.innerHTML = imgLogo('ad-logo'); });
    document.querySelectorAll('.cs-brand').forEach((a) => { if (!a.querySelector('.ad-ico')) { const svg = a.querySelector('svg'); const i = document.createElement('img'); i.className = 'ad-ico'; i.src = ICONO; i.alt = ''; i.width = 28; i.height = 28; if (svg) svg.replaceWith(i); else a.prepend(i); } });
    document.querySelectorAll('.ae-raiz-ic').forEach((a) => { if (!a.querySelector('.ad-ico')) a.innerHTML = `<img class="ad-ico" src="${ICONO}" alt="" width="40" height="40">`; });
  }
  if (A.lpLogo) { const l0 = A.lpLogo; A.lpLogo = (sz) => `<img class="ad-ico" src="${ICONO}" alt="" width="${sz || 34}" height="${sz || 34}">`; A.lpLogo.anterior = l0; }

  let pend = false;
  const prog = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; aplicarMarco(); marcarActual(); try { marca(); } catch (e) { } }); };
  for (const id of ['side', 'tabbar']) { const n = document.getElementById(id); if (n) new MutationObserver(prog).observe(n, {childList: true}); }
  addEventListener('hashchange', prog);
  const app = document.getElementById('app'); if (app) new MutationObserver(prog).observe(app, {childList: true});
  prog();
  try { const r = (location.hash.slice(1) || 'portada').split('-')[0]; if ((r === 'portada' || r === 'inicio') && A.render && S.P && S.P.length) A.render(); } catch (e) { }
  window.ADX.estructura = {GRUPOS, home, mapa, marcarActual};
})();
