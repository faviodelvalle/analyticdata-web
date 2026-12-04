/* PROPUESTA DE VALOR · AnalyticData (orden de FAVIO 2026-12-04: "¿por qué las personas nos van a elegir?")
   Capa aparte, como diseno-v2.js: no toca app.js, creator.js ni tactical.js.
   Envuelve V.portada y V.empresa (expuestos en window.ADX) y les suma:
   - portada: promesa + botones en el encabezado, "Del dato al video", seis razones con enlace a donde se ve cada una, y "Para quién".
   - empresa: la misma promesa y la comparación con las prácticas habituales del mercado.
   Ruta propia: #portada-porque baja a la sección. Base documental: docs/PROPUESTA_DE_VALOR.md.
   Para volver atrás alcanza con quitar el <script> y el <link> de propuesta.* en index.html. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.V.portada) return;
  const V = A.V, S = A.S;
  const EN = () => (S && S.cfg && S.cfg.lang === 'en');
  const L = (es, en) => (EN() ? en : es);

  /* íconos propios (trazo 2 px, 24×24) */
  const P = {
    flow: '<path d="M4 6h6v6H4zM14 12h6v6h-6z"/><path d="M10 9h4a3 3 0 0 1 3 3"/>',
    pitch: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="M12 4.5v15"/><circle cx="12" cy="12" r="3"/>',
    source: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
    alert: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/>',
    gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/><path d="M8 18h8"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    clip: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
    x: '<path d="M7 7l10 10M17 7L7 17"/>'
  };
  const ic = (k, s = 20) => `<svg class="pv-ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ''}</svg>`;

  /* estado honesto de cada función: hoy todo es prototipo gratuito */
  const EST = () => ({
    ok: [L('Funciona en el prototipo', 'Works in the prototype'), 'ok'],
    parcial: [L('Parcial', 'Partial'), 'mid'],
    plan: [L('En desarrollo', 'In development'), 'plan']
  });
  const chip = (e) => { const x = EST()[e]; return `<span class="pv-est ${x[1]}">${x[0]}</span>`; };

  /* ---------- 1. Del dato al video ---------- */
  const PASOS = () => [
    ['analytic', '#00E5FF', 'AD Analytic', L('Encontrás el dato', 'Find the data'), L('Partidos, rachas y probabilidades con su fuente y su muestra.', 'Matches, streaks and probabilities with source and sample size.'), L('el partido y sus números', 'the match and its numbers'), '#inicio'],
    ['tactical', '#2EE6A6', 'AD Tactical', L('Lo ves en la cancha', 'See it on the pitch'), L('La jugada real reconstruida en la pizarra, lista para editar.', 'The real play rebuilt on the board, ready to edit.'), L('la jugada reconstruida', 'the rebuilt play'), '#tactical-visual'],
    ['creator', '#A98BFF', 'AD Creator Studio', L('Lo contás en video', 'Tell it on video'), L('Guion, escenas y exportación para YouTube, Instagram y TikTok.', 'Script, scenes and export for YouTube, Instagram and TikTok.'), '', '#creator-nuevo']
  ];
  const flujo = () => `<ol class="pv-flujo" aria-label="${L('Del dato al video en tres pasos', 'From data to video in three steps')}">${PASOS().map(([k, c, n, t, d, pasa, href], i) => `<li style="--c:${c}"><a href="${href}"><span class="pv-num" aria-hidden="true">${i + 1}</span><span class="pv-pn">${n}</span><b>${t}</b><small>${d}</small></a>${pasa ? `<span class="pv-pasa" aria-hidden="true"><i></i><em>${pasa}</em></span>` : ''}</li>`).join('')}</ol>`;

  /* ---------- 2. Seis razones (cada una verificable en la web) ---------- */
  const RAZONES = () => [
    ['flow', L('Del dato al video, sin cambiar de herramienta', 'From data to video without switching tools'), L('Lo habitual es buscar datos en un sitio, dibujar en otro y editar en un tercero. Acá el mismo partido pasa de Analytic a Tactical y de ahí a Creator Studio, con una sola cuenta.', 'Usually you look up data in one place, draw in another and edit in a third. Here the same match flows from Analytic to Tactical to Creator Studio, with one account.'), '#creator-nuevo', L('Crear un video', 'Create a video'), 'ok'],
    ['pitch', L('Jugadas reales, no dibujos inventados', 'Real plays, not made-up drawings'), L('Reconstruimos jugadas desde datos de eventos con coordenadas (Mundial 2018, datos abiertos con licencia que permite uso comercial). Las ves en la pizarra y las podés editar.', 'We rebuild plays from event data with coordinates (2018 World Cup, open data licensed for commercial use). You see them on the board and can edit them.'), '#tactical-visual', L('Ver jugadas reales', 'See real plays'), 'ok'],
    ['source', L('Cada número dice de dónde sale', 'Every number says where it comes from'), L('Fuente, período y muestra en cada dato. Lo que es simulación se rotula como simulación, también dentro del video. Si un dato falta, lo decimos.', 'Source, period and sample size on every figure. Simulations are labelled as such, also inside the video. If data is missing, we say so.'), '#partidos', L('Ver un partido', 'See a match'), 'ok'],
    ['alert', L('Te avisamos si la opinión contradice los datos', 'We warn you when opinion contradicts the data'), L('Si el guion dice "perdió" y los números dicen que ganó, Creator Studio lo marca antes de publicar. Tu opinión se respeta, pero queda rotulada como opinión.', 'If the script says "lost" and the numbers say it won, Creator Studio flags it before you publish. Your opinion stays, labelled as opinion.'), '#creator-nuevo', L('Probar el guion', 'Try the script'), 'ok'],
    ['gauge', L('Un modelo medido en público', 'A model measured in public'), L('Las probabilidades se prueban contra miles de partidos que el modelo no vio y publicamos el resultado. Se muestran en porcentaje con barra; la cuota del mercado aparece aparte, en chico y solo como referencia.', 'Probabilities are tested against thousands of matches the model never saw, and we publish the result. Shown as percentages with a bar; the market odds appear separately, in small print and only as a reference.'), '#modelos', L('Ver cómo se mide', 'See how it is measured'), 'ok'],
    ['book', L('Criterio táctico propio, en español', 'Our own tactical criteria, Spanish first'), L('Una metodología propia y un banco de conocimiento compartido por los tres productos: el mismo término significa lo mismo en el dato, en la pizarra y en el video. Español primero, preparado para más idiomas.', 'Our own methodology and a knowledge bank shared by all three products: a term means the same in the data, the board and the video. Spanish first, ready for more languages.'), '#tactical-red', L('Ver la red táctica', 'See the tactical network'), 'parcial']
  ];
  const razones = () => `<div class="pv-raz">${RAZONES().map(([i, t, d, href, cta, e], n) => `<article class="pv-r"><div class="pv-rh"><span class="pv-ri">${ic(i, 22)}</span><span class="pv-rn" aria-hidden="true">0${n + 1}</span></div><h3>${t}</h3><p>${d}</p><div class="pv-rf">${chip(e)}<a href="${href}">${cta} ${ic('arrow', 16)}</a></div></article>`).join('')}</div>`;

  /* ---------- 3. Para quién ---------- */
  const PUBLICOS = () => [
    ['mic', '#A98BFF', L('Creadores y periodistas', 'Creators and journalists'), L('Videos de análisis con datos que se pueden mostrar, sin pasar horas armando gráficos.', 'Analysis videos with data you can show, without spending hours on graphics.'), [L('Guion con datos y avisos de contradicción', 'Data-backed script with contradiction warnings'), L('Escenas con la jugada real', 'Scenes with the real play'), L('Formatos 16:9 y 9:16', '16:9 and 9:16 formats')], '#creator', L('Ir a Creator Studio', 'Go to Creator Studio')],
    ['clip', '#2EE6A6', L('Analistas y entrenadores', 'Analysts and coaches'), L('Preparar partidos y explicar el juego con la pizarra y datos de eventos.', 'Prepare matches and explain the game with the board and event data.'), [L('Pizarra táctica editable', 'Editable tactics board'), L('Remates, pases y presión del Mundial 2018', 'Shots, passes and pressing from the 2018 World Cup'), L('Informes y consultas rápidas', 'Reports and quick queries')], '#tactical', L('Ir a AD Tactical', 'Go to AD Tactical')],
    ['users', '#00E5FF', L('Hinchas y estudiosos del juego', 'Fans and students of the game'), L('Entender un partido antes y después, con números claros y su contexto.', 'Understand a match before and after, with clear numbers and context.'), [L('Probabilidades en porcentaje, con su incertidumbre', 'Probabilities in percent, with their uncertainty'), L('Forma, antecedentes y estadísticas', 'Form, head-to-head and statistics'), L('Selecciones de todo el mundo', 'National teams worldwide')], '#inicio', L('Ir a AD Analytic', 'Go to AD Analytic')]
  ];
  const publicos = () => `<div class="pv-pub">${PUBLICOS().map(([i, c, t, d, li, href, cta]) => `<article class="pv-p" style="--c:${c}"><span class="pv-ri">${ic(i, 22)}</span><h3>${t}</h3><p>${d}</p><ul>${li.map(x => `<li>${ic('check', 16)}<span>${x}</span></li>`).join('')}</ul><a class="pv-btn" href="${href}">${cta} ${ic('arrow', 16)}</a></article>`).join('')}</div>`;

  /* ---------- 4. Comparación con prácticas habituales (sin nombrar marcas) ---------- */
  const COMP = () => [
    [L('Datos en una app, pizarra en otra y video en una tercera.', 'Data in one app, board in another, video in a third.'), L('Todo en un lugar, con una sola cuenta.', 'Everything in one place, with one account.')],
    [L('Jugadas dibujadas a mano, de memoria.', 'Plays drawn by hand, from memory.'), L('Jugadas reales reconstruidas desde datos de eventos, editables.', 'Real plays rebuilt from event data, editable.')],
    [L('Números sin origen ni tamaño de muestra.', 'Numbers with no source or sample size.'), L('Fuente, período y muestra en cada dato.', 'Source, period and sample size on every figure.')],
    [L('Pronósticos que nadie controla.', 'Forecasts nobody checks.'), L('Modelo medido con partidos que no vio, con resultados publicados.', 'Model tested on unseen matches, with published results.')],
    [L('La herramienta no revisa lo que se afirma en el video.', 'The tool does not check what the video claims.'), L('Aviso cuando la opinión contradice los datos.', 'Warning when opinion contradicts the data.')],
    [L('Pensado primero en inglés.', 'Built English-first.'), L('Español primero, preparado para más idiomas.', 'Spanish first, ready for more languages.')]
  ];
  const comparacion = () => `<div class="pv-cmp" role="table" aria-label="${L('Comparación con las prácticas habituales', 'Comparison with common practice')}">
    <div class="pv-cr pv-ch" role="row"><span role="columnheader">${L('Lo habitual hoy', 'Common practice today')}</span><span role="columnheader">${L('Con AnalyticData', 'With AnalyticData')}</span></div>
    ${COMP().map(([a, b]) => `<div class="pv-cr" role="row"><span role="cell" class="pv-no">${ic('x', 16)}<span>${a}</span></span><span role="cell" class="pv-si">${ic('check', 16)}<span>${b}</span></span></div>`).join('')}</div>
    <p class="pv-nota">${L('Comparación con prácticas habituales, según nuestra investigación de 11 plataformas públicas de datos, pizarra y video (diciembre de 2026). No decimos ser los únicos ni los primeros: decimos lo que hacemos y dónde se puede comprobar.', 'Comparison with common practice, based on our review of 11 public data, board and video platforms (December 2026). We do not claim to be the only or the first: we say what we do and where you can check it.')}</p>`;

  /* ---------- armado ---------- */
  const cabecera = (h) => `<div class="pv-head"><span class="pv-kick">${L('¿Por qué AnalyticData?', 'Why AnalyticData?')}</span><h2 ${h ? `id="${h}"` : ''}>${L('Del dato al video terminado, en un solo lugar.', 'From data to finished video, in one place.')}</h2><p>${L('Otras herramientas te dan números, una pizarra o un editor. Nosotros conectamos las tres cosas con datos que dicen de dónde salen y jugadas reales que podés editar.', 'Other tools give you numbers, a board or an editor. We connect all three, with data that says where it comes from and real plays you can edit.')}</p></div>`;

  const seccionPortada = () => `<section class="pv" id="sec-porque" aria-labelledby="pv-t1">${cabecera('pv-t1')}${flujo()}
    <div class="pv-sub"><h2 id="pv-t2">${L('Seis razones para elegirnos', 'Six reasons to choose us')}</h2><p>${L('Cada una se puede comprobar hoy en el prototipo.', 'Each one can be checked in the prototype today.')}</p></div>${razones()}
    <div class="pv-sub"><h2>${L('Para quién es', 'Who it is for')}</h2></div>${publicos()}
    <p class="pv-mas"><a href="#empresa-porque">${L('Ver la comparación con las prácticas habituales', 'See the comparison with common practice')} ${ic('arrow', 16)}</a></p></section>`;

  const seccionEmpresa = () => `<section class="pv pv-emp" id="sec-porque" aria-labelledby="pv-e1">${cabecera('pv-e1')}${flujo()}
    <div class="pv-sub"><h2>${L('Qué nos hace distintos', 'What makes us different')}</h2></div>${comparacion()}</section>`;

  const heroExtra = () => `<div class="pv-hcta"><a class="pv-btn pri" href="#portada-porque">${L('¿Por qué elegirnos?', 'Why choose us?')}</a><a class="pv-btn" href="#portada-productos">${L('Ver los productos', 'See the products')}</a></div>`;
  const navExtra = (act) => `<a class="pv-navl" href="#portada-porque"${act ? ' aria-current="page"' : ''}>${L('Por qué nosotros', 'Why us')}</a>`;

  const conNav = (html, act) => html.replace(/(<nav class="lp-nav"[^>]*>[\s\S]*?)(<\/nav>)/, (m, a, b) => a + navExtra(act) + b);

  const origP = V.portada;
  V.portada = function (arg) {
    if (arg === 'porque') S.ui.irA = 'porque';
    let h = origP.apply(this, arguments);
    try {
      h = conNav(h, arg === 'porque');
      h = h.replace(/(<section class="lp-hero">[\s\S]*?)(<\/section>)/, (m, a, b) => a + heroExtra() + b);
      const i = h.indexOf('<section class="lp-pil"');
      h = i > -1 ? h.slice(0, i) + seccionPortada() + h.slice(i) : h.replace(/(<footer class="lp-foot")/, seccionPortada() + '$1');
    } catch (e) { /* si cambia la portada, se muestra la original */ }
    return h;
  };
  if (V.empresa) {
    const origE = V.empresa;
    V.empresa = function (arg) {
      let h = origE.apply(this, arguments);
      try {
        h = conNav(h, false);
        const i = h.indexOf('<section class="x-sec"');
        if (i > -1) h = h.slice(0, i) + seccionEmpresa() + h.slice(i);
        /* la tabla desplazable tiene que poder recorrerse con el teclado (WCAG 2.1.1) */
        h = h.replace('<div class="scroll"><table class="t">', `<div class="scroll" tabindex="0" role="region" aria-label="${L('Qué ofrece cada producto', 'What each product offers')}"><table class="t">`);
      } catch (e) { }
      return h;
    };
  }
  /* si la portada ya se dibujó antes de cargar esta capa, se vuelve a dibujar */
  try { const r = (location.hash.slice(1) || 'portada').split('-')[0]; if ((r === 'portada' || r === 'empresa') && A.render) { A.render(); if (S.ui.irA) { document.getElementById('sec-' + S.ui.irA)?.scrollIntoView(); S.ui.irA = null; } } } catch (e) { }
  window.ADX.propuesta = {RAZONES, COMP, PUBLICOS};
})();
