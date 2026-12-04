/* PORTADA v3 · AnalyticData (orden de FAVIO 2026-12-04: "que sea tecnológica, simple, intuitiva y ordenada en cualquier dispositivo")
   Capa aparte, como diseno-v2.js y propuesta.js: no toca app.js, creator.js ni tactical.js. Se carga después de propuesta.js.
   Reordena la portada ya armada (app.js + propuesta.js) sin quitar ninguna función:
   1. Encabezado dividido: promesa + dos botones + tres garantías a la izquierda; a la derecha, una vista técnica del recorrido
      dato → pizarra → video (reusa las ilustraciones animadas de las tarjetas).
   2. Cifras reales de la plataforma (salen de los datos cargados, con su fuente).
   3. Productos con título de sección, colores del sistema v2 y nombres corregidos ("AD AD Analytics").
   4. "Cómo funciona" (los tres pasos) y las seis razones plegables en celular.
   Estudio y criterios: analyticdata-web/docs/PORTADA_V3_ESTUDIO_UX.md.
   Para volver atrás alcanza con quitar el <script> y el <link> de portada-v3.* en index.html. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.V.portada) return;
  const V = A.V, S = A.S;
  const LG = () => (S && S.cfg && S.cfg.lang) || 'es';
  const EN = () => LG() === 'en';
  /* español, inglés y alemán (el alemán se ve solo en modo prueba de idiomas hasta que esté completo) */
  const L = (es, en, de) => (LG() === 'en' ? en : LG() === 'de' && de != null ? de : es);
  const nf = n => new Intl.NumberFormat({en: 'en-US', de: 'de-DE'}[LG()] || 'es-AR').format(n);
  const ancho = () => { try { return window.matchMedia('(min-width:700px)').matches; } catch (e) { return true; } };
  const IC = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
    chev: '<path d="M6 9l6 6 6-6"/>'
  };
  const ic = (k, s = 18) => `<svg class="pv-ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

  /* colores del sistema v2 (Figma aprobado): cian Analytics, verde Tactical, violeta Creator */
  const COLOR = {'#3B82F6': '#00E5FF', '#22C55E': '#2EE6A6', '#8B5CF6': '#A98BFF'};
  const recolor = h => h.replace(/#3B82F6|#22C55E|#8B5CF6/g, m => COLOR[m]);

  const PROD = () => [
    ['analytics', '#00E5FF', 'AD Analytics', L('El dato', 'The data', 'Die Daten'), '01'],
    ['tactical', '#2EE6A6', 'AD Tactical', L('La cancha', 'The pitch', 'Der Platz'), '02'],
    ['creator', '#A98BFF', 'AD Creator Studio', L('El video', 'The video', 'Das Video'), '03']
  ];

  const hero = (ilus) => `<section class="lp-hero p3-hero" aria-labelledby="p3-h1">
   <div class="p3-hl">
    <span class="p3-chip"><i aria-hidden="true"></i>${L('Inteligencia futbolística integral · prototipo gratuito', 'Integrated football intelligence · free prototype', 'Ganzheitliche Fußball-Intelligenz · kostenloser Prototyp')}</span>
    <h1 id="p3-h1">${L('Del dato al video terminado,', 'From data to finished video,', 'Von den Daten zum fertigen Video –')} <span>${L('en un solo lugar.', 'in one place.', 'alles an einem Ort.')}</span></h1>
    <p>${L('Una empresa, tres productos y una sola cuenta: <b>AD Analytics</b> para entender los datos, <b>AD Tactical</b> para verlos en la cancha y <b>AD Creator Studio</b> para contarlos en video.', 'One company, three products, one account: <b>AD Analytics</b> to understand the data, <b>AD Tactical</b> to see it on the pitch and <b>AD Creator Studio</b> to tell it on video.', 'Ein Unternehmen, drei Produkte, ein Konto: <b>AD Analytics</b>, um die Daten zu verstehen, <b>AD Tactical</b>, um sie auf dem Platz zu sehen, und <b>AD Creator Studio</b>, um sie im Video zu erzählen.')}</p>
    <div class="pv-hcta p3-cta"><a class="pv-btn pri" href="#portada-productos">${L('Explorar los productos', 'Explore the products', 'Produkte entdecken')} ${ic('arrow')}</a><a class="pv-btn" href="#portada-porque">${L('¿Por qué elegirnos?', 'Why choose us?', 'Warum AnalyticData?')}</a></div>
    <ul class="p3-conf">${[L('Probabilidad en %; la cuota, solo como referencia', 'Probability in %; odds only as a reference', 'Wahrscheinlichkeit in %; Quote nur als Referenz'), L('Fuente en cada dato', 'Source on every figure', 'Quelle bei jeder Angabe'), L('Español primero', 'Spanish first', 'Zuerst auf Spanisch')].map(t => `<li>${ic('check', 16)}<span>${t}</span></li>`).join('')}</ul>
   </div>
   <figure class="p3-vis" aria-label="${L('Vista de ejemplo del recorrido: el dato pasa a la pizarra y termina en video', 'Sample view of the flow: data goes to the board and ends up on video', 'Beispielansicht des Ablaufs: Die Daten gehen auf die Taktiktafel und enden im Video')}">
    <div class="p3-vbar" aria-hidden="true"><span></span><span></span><span></span><b>analyticdata · ${L('recorrido', 'flow', 'ablauf')}</b></div>
    <ol class="p3-pipe">${PROD().map(([k, c, n, t, num], i) => `<li style="--c:${c}"><div class="p3-ph"><span class="p3-pn">${num}</span><b>${n}</b><em>${t}</em></div><div class="p3-pi" aria-hidden="true">${ilus[i] || ''}</div></li>`).join('')}</ol>
    <figcaption>${L('Vista de ejemplo · datos ilustrativos', 'Sample view · illustrative data', 'Beispielansicht · illustrative Daten')}</figcaption>
   </figure>
  </section>`;

  /* cifras reales y exactas (pedido de FAVIO): se cuentan sobre los datos cargados con ADX.cifrasBase() (datos-hoy.js),
     cada una con su período, su fecha y su fuente. Si un dato no está, se muestra "…" y nunca un número fijo. */
  const fecha = iso => { try { return iso ? new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso).toLocaleDateString({en: 'en-GB', de: 'de-DE'}[LG()] || 'es-AR', {day: '2-digit', month: '2-digit', year: 'numeric'}) : ''; } catch (e) { return ''; } };
  const anio = iso => (iso ? String(iso).slice(0, 4) : '');
  const cifras = () => {
    let k = null;
    try { k = A.cifrasBase ? A.cifrasBase() : null; } catch (e) { k = null; }
    if (k && !k.selecciones && A.cargarSel) { try { A.cargarSel(); } catch (e) { } }
    const it = [];
    const c = k && k.clubes, sl = k && k.selecciones;
    if (c && c.total) {
      const t = c.temporadas || [], per = t.length ? (t.length > 1 ? `${t[0]}–${t.at(-1)}` : String(t[0])) : '';
      it.push([nf(c.total), L('partidos de clubes', 'club matches', 'Vereinsspiele'),
        L(`${c.competiciones} ligas y copas · temporadas ${per} · datos al ${fecha(c.datosAl)} · football-data.org`, `${c.competiciones} leagues and cups · seasons ${per} · data as of ${fecha(c.datosAl)} · football-data.org`, `${c.competiciones} Ligen und Pokale · Saisons ${per} · Datenstand ${fecha(c.datosAl)} · football-data.org`)]);
    } else if (S && Array.isArray(S.P) && S.P.length) {
      it.push([nf(S.P.length), L('partidos de clubes', 'club matches', 'Vereinsspiele'), 'football-data.org']);
    }
    it.push([sl ? nf(sl.enLaWeb) : '…', L('partidos de selecciones', 'national team matches', 'Länderspiele'),
      sl ? L(`Del ${anio(sl.desde)} al ${fecha(sl.ultimo)} · todas las selecciones · base abierta CC0`, `${anio(sl.desde)} to ${fecha(sl.ultimo)} · all national teams · open CC0 dataset`, `${anio(sl.desde)} bis ${fecha(sl.ultimo)} · alle Nationalteams · offener CC0-Datensatz`)
        : L('Cargando el período…', 'Loading the period…', 'Zeitraum wird geladen…')]);
    it.push(['64', L('partidos del Mundial 2018 con jugadas', 'World Cup 2018 matches with plays', 'WM-Spiele 2018 mit Spielzügen'), L('Eventos con coordenadas · Wyscout abierto, CC BY 4.0', 'Events with coordinates · open Wyscout, CC BY 4.0', 'Ereignisse mit Koordinaten · offenes Wyscout, CC BY 4.0')]);
    it.push(['3 · 1', L('productos · cuenta', 'products · account', 'Produkte · Konto'), L('Analytics, Tactical y Creator Studio', 'Analytics, Tactical and Creator Studio', 'Analytics, Tactical und Creator Studio')]);
    return `<section class="p3-cif" aria-label="${L('La plataforma hoy', 'The platform today', 'Die Plattform heute')}"><h2 class="p3-vh">${L('La plataforma hoy', 'The platform today', 'Die Plattform heute')}</h2>${it.map(([n, t, f]) => `<div><b>${n}</b><span>${t}</span><small>${f}</small></div>`).join('')}<p class="p3-cifn">${L('Cantidades exactas, contadas sobre los datos cargados. Clubes y selecciones cubren períodos distintos.', 'Exact counts from the loaded data. Clubs and national teams cover different periods.', 'Exakte Zahlen aus den geladenen Daten. Vereine und Nationalteams decken unterschiedliche Zeiträume ab.')} <a href="#fuentes">${L('Ver el detalle', 'See the details', 'Details ansehen')}</a></p></section>`;
  };

  const cabSec = (kick, t, p, id) => `<div class="p3-sh"><span class="pv-kick">${kick}</span><h2${id ? ` id="${id}"` : ''}>${t}</h2>${p ? `<p>${p}</p>` : ''}</div>`;

  function reordenar(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const f = tpl.content;
    const lp = f.querySelector('.lp');
    const viejo = f.querySelector('.lp-hero');
    const cards = f.querySelector('.lp-cards');
    if (!lp || !viejo || !cards) return html;

    /* ilustraciones de las tarjetas, recoloreadas, para la vista técnica del encabezado */
    const ilus = [...cards.querySelectorAll('.lp-ilu')].map(n => recolor(n.innerHTML));

    /* tarjetas de producto: colores v2 y nombres sin "AD AD" */
    cards.innerHTML = recolor(cards.innerHTML)
      .replace(/<i>AD<\/i> AD /g, '<i>AD</i> ')
      .replace(/AD AD /g, 'AD ');
    cards.classList.add('p3-cards');
    cards.querySelectorAll('.lp-card').forEach(c => { const st = c.getAttribute('style') || ''; c.setAttribute('style', recolor(st)); });
    cards.querySelectorAll('.lp-cb h2').forEach(h => { const x = document.createElement('h3'); x.innerHTML = h.innerHTML; h.replaceWith(x); });

    const nuevo = document.createElement('div');
    nuevo.innerHTML = hero(ilus) + cifras();
    const frag = document.createDocumentFragment();
    while (nuevo.firstChild) frag.appendChild(nuevo.firstChild);
    viejo.replaceWith(frag);

    const sp = document.createElement('section');
    sp.className = 'p3-prod';
    sp.setAttribute('aria-labelledby', 'p3-hp');
    sp.innerHTML = cabSec(L('Productos', 'Products', 'Produkte'), L('Tres productos, una sola cuenta', 'Three products, one account', 'Drei Produkte, ein Konto'), L('Entrá al que necesites: cambiás de producto sin volver a iniciar sesión.', 'Open whichever you need: switch products without logging in again.', 'Öffnen Sie, was Sie brauchen: Sie wechseln das Produkt, ohne sich erneut anzumelden.'), 'p3-hp');
    cards.replaceWith(sp);
    sp.appendChild(cards);
    cards.removeAttribute('aria-label');
    if (cards.id) { sp.id = cards.id; cards.removeAttribute('id'); }

    /* "por qué": el encabezado ya tiene la promesa, acá va "cómo funciona" */
    const pv = f.querySelector('#sec-porque');
    if (pv) {
      const hd = pv.querySelector('.pv-head');
      if (hd) {
        const k = hd.querySelector('.pv-kick'); if (k) k.textContent = L('Cómo funciona', 'How it works', 'So funktioniert es');
        const h = hd.querySelector('h2'); if (h) h.textContent = L('Del dato al video en tres pasos', 'From data to video in three steps', 'Von den Daten zum Video in drei Schritten');
        hd.classList.add('p3-sh');
      }
      /* seis razones: plegables (abiertas en tablet y computadora, cerradas en celular para no alargar la página) */
      const abierto = ancho();
      pv.querySelectorAll('.pv-raz .pv-r').forEach(r => {
        const d = document.createElement('details');
        d.className = r.className + ' p3-acc';
        if (abierto) d.open = true;
        const s = document.createElement('summary');
        const rh = r.querySelector('.pv-rh'), h3 = r.querySelector('h3');
        if (rh) s.appendChild(rh);
        if (h3) { const t = document.createElement('span'); t.className = 'p3-st'; t.innerHTML = h3.innerHTML; s.appendChild(t); h3.remove(); }
        s.insertAdjacentHTML('beforeend', `<span class="p3-chev">${ic('chev', 20)}</span>`);
        d.appendChild(s);
        const cuerpo = document.createElement('div'); cuerpo.className = 'p3-ab';
        while (r.firstChild) cuerpo.appendChild(r.firstChild);
        d.appendChild(cuerpo);
        r.replaceWith(d);
      });
    }
    lp.classList.add('p3');
    return tpl.innerHTML;
  }

  const orig = V.portada;
  V.portada = function () {
    const h = orig.apply(this, arguments);
    try { return reordenar(h); } catch (e) { return h; } /* si algo cambia arriba, se ve la portada anterior */
  };

  /* al cruzar 700 px, las razones se abren o se cierran solas (sin volver a dibujar la página) */
  try {
    const mq = window.matchMedia('(min-width:700px)');
    const sync = () => document.querySelectorAll('.p3 details.p3-acc').forEach(d => { d.open = mq.matches; });
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
  } catch (e) { }

  try { const r = (location.hash.slice(1) || 'portada').split('-')[0]; if (r === 'portada' && A.render) { A.render(); if (S.ui.irA) { document.getElementById('sec-' + S.ui.irA)?.scrollIntoView(); S.ui.irA = null; } } } catch (e) { }
  window.ADX.portadaV3 = {reordenar};
})();
