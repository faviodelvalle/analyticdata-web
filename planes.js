/* AD Analytics · Planes (#planes) · V8 CH-052/053/054/057 · 19-dic-2026 · AD Gratis y AD Pro desde el 31-dic-2026
   Precios FUTUROS de referencia leídos de data/planes/catalogo.json (borrador). Durante la beta todo lo que existe sigue
   abierto: no se bloquea ninguna función, no se cobra, no hay botón de pago ni se piden datos de tarjeta.
   Los permisos reales se deciden en el servidor (docs/supabase/016_planes_permisos_BORRADOR.sql, función puede()); lo de
   acá es solo para mostrar. Cada mercado tiene su propio precio: no se convierte moneda; si falta, dice "por definir".
   La página anterior (app.js) se conserva entera al final. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V) return;
  const V = A.V;
  const esc = A.esc || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));
  const lang = () => (window.ADI18N && window.ADI18N.lang && window.ADI18N.lang()) || 'es';
  const T = (es, en, de) => (lang() === 'en' ? en : lang() === 'de' && de != null ? de : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';

  const LS = 'ad_planes';
  const UI = Object.assign({meses: 1, mercado: 'GLOBAL'}, (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })());
  const guardar = () => { try { localStorage.setItem(LS, JSON.stringify(UI)); } catch (e) { /* privado */ } };
  let CAT = null, err = false, pedido = false;
  function cargar() {
    if (pedido) return; pedido = true;
    fetch('data/planes/catalogo.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => { CAT = j; if (/^#planes/.test(location.hash) && A.rerender) A.rerender(); })
      .catch(() => { err = true; if (/^#planes/.test(location.hash) && A.rerender) A.rerender(); });
  }

  /* ahorro frente a pagar mes a mes en el MISMO mercado y moneda; sin precio mensual no se anuncia ahorro */
  function ahorro(mensual, periodo, meses) {
    if (![mensual, periodo, meses].every(Number.isInteger) || mensual <= 0 || periodo < 0 || meses < 1) return null;
    return Math.round(10000 * (1 - periodo / (mensual * meses))) / 100;
  }
  const precio = (plan, mercado, meses) => (CAT ? CAT.precios.find((p) => p.plan === plan && p.mercado === mercado && p.meses === meses) || null : null);
  /* decimales según la moneda, sin suponer: Intl sabe que PYG no usa centavos */
  function monto(p) {
    if (!p || p.monto_menor == null) return null;
    let dec = 2; try { dec = new Intl.NumberFormat('en', {style: 'currency', currency: p.moneda}).resolvedOptions().maximumFractionDigits; } catch (e) { /* moneda desconocida */ }
    const v = p.monto_menor / 10 ** dec;
    return `${p.moneda} ${v.toLocaleString(loc(), {maximumFractionDigits: dec, minimumFractionDigits: v % 1 ? dec : 0})}`;
  }
  /* solo para mostrar: durante la beta todo lo que existe está abierto. Nunca se usa para dar acceso a datos privados. */
  const puede = (cap) => !!(CAT && CAT.beta) || !!(CAT && CAT.capacidades.free.includes(cap));

  const MERCADOS = [['GLOBAL', ['Global (USD)', 'Global (USD)', 'Global (USD)']], ['AR', ['Argentina (ARS)', 'Argentina (ARS)', 'Argentinien (ARS)']], ['BR', ['Brasil (BRL)', 'Brazil (BRL)', 'Brasilien (BRL)']], ['PY', ['Paraguay (PYG)', 'Paraguay (PYG)', 'Paraguay (PYG)']]];
  const PERIODOS = [[1, ['1 mes', '1 month', '1 Monat']], [3, ['3 meses', '3 months', '3 Monate']], [6, ['6 meses', '6 months', '6 Monate']], [12, ['12 meses', '12 months', '12 Monate']]];
  const CAPS = [
    ['marcador', ['Marcador, estadísticas básicas y calendario', 'Score, basic stats and calendar', 'Spielstand, Basisstatistiken und Kalender'], 'free'],
    ['transparencia', ['Registro público de pronósticos y fuentes de datos', 'Public forecast record and data sources', 'Öffentliches Prognoseregister und Datenquellen'], 'free'],
    ['lectura', ['Lectura AD y resumen de cada partido', 'AD reading and match summary', 'AD-Analyse und Spielzusammenfassung'], 'free'],
    ['favoritos', ['Favoritos', 'Favourites', 'Favoriten'], 'free'],
    ['monitor', ['En vivo completo: ataque por minuto, vistas y ajustes', 'Full live: attack per minute, views and settings', 'Live komplett: Angriff pro Minute, Ansichten und Einstellungen'], 'pro'],
    ['filtros_guardados', ['Varios filtros con reglas guardados', 'Several saved rule filters', 'Mehrere gespeicherte Regelfilter'], 'pro'],
    ['alertas', ['Alertas personalizadas', 'Custom alerts', 'Eigene Hinweise'], 'pro'],
    ['historial_profundo', ['Prepartido completo: frecuencias, promedios, ligas y cara a cara', 'Full pre-match: frequencies, averages, leagues and head to head', 'Vor dem Spiel komplett: Häufigkeiten, Durchschnitte, Ligen und direkter Vergleich'], 'pro'],
    ['sin_avisos', ['Sin anuncios', 'No ads', 'Ohne Werbung'], 'pro'],
    ['comparador', ['Comparadores avanzados', 'Advanced comparisons', 'Erweiterte Vergleiche'], 'pro'],
  ];

  function vista(prev) {
    cargar();
    if (!CAT) return `<section class="pl"><h1>${T('Planes', 'Plans', 'Tarife')}</h1><div class="vacio">${err ? T('No se pudo leer el catálogo de planes.', 'Could not read the plan catalogue.', 'Der Tarifkatalog konnte nicht gelesen werden.') : T('Cargando…', 'Loading…', 'Wird geladen …')}</div></section>`;
    if (!MERCADOS.some((m) => m[0] === UI.mercado)) UI.mercado = 'GLOBAL';
    const pm = precio('pro', UI.mercado, UI.meses), p1 = precio('pro', UI.mercado, 1), pf = precio('free', 'GLOBAL', 1);
    const aho = pm && p1 && pm.meses > 1 && pm.moneda === p1.moneda ? ahorro(p1.monto_menor, pm.monto_menor, pm.meses) : null;
    const por = UI.meses === 1 ? T('por mes', 'per month', 'pro Monat') : UI.meses === 3 ? T('cada 3 meses', 'every 3 months', 'alle 3 Monate') : UI.meses === 6 ? T('cada 6 meses', 'every 6 months', 'alle 6 Monate') : T('por año', 'per year', 'pro Jahr');
    const txtPro = monto(pm);
    const lista = (plan) => `<ul class="pl-caps">${CAPS.map(([k, t, min]) => { const si = plan === 'pro' || min === 'free'; return `<li class="${si ? 'si' : 'no'}"><span aria-hidden="true">${si ? '✓' : '–'}</span>${esc(T(...t))}<span class="sr">${si ? T(' (incluido)', ' (included)', ' (enthalten)') : T(' (no incluido)', ' (not included)', ' (nicht enthalten)')}</span></li>`; }).join('')}</ul>`;
    return `<section class="pl" aria-labelledby="plT">
      <nav class="migas"><a href="#cuenta">${T('Cuenta', 'Account', 'Konto')}</a><span>›</span><span>${T('Planes', 'Plans', 'Tarife')}</span></nav>
      <h1 id="plT">${T('Planes', 'Plans', 'Tarife')}</h1>
      <div class="pl-beta" role="status"><b>${T('Beta gratuita.', 'Free beta.', 'Kostenlose Beta.')}</b> ${T('Hoy todo lo que ves en AnalyticData está abierto, no se cobra nada y no se piden datos de tarjeta. Tampoco hay publicidad. Los planes de abajo son para más adelante: no están a la venta.', 'Everything you see in AnalyticData is open today, nothing is charged and no card details are requested. There are no ads either. The plans below are for later: they are not on sale.', 'Alles, was Sie heute in AnalyticData sehen, ist offen, es wird nichts berechnet und es werden keine Kartendaten verlangt. Werbung gibt es auch nicht. Die Tarife unten sind für später: Sie sind nicht im Verkauf.')}</div>
      <div class="pl-op">
        <div class="mo-seg" role="group" aria-label="${esc(T('Frecuencia de pago futura', 'Future billing period', 'Künftiger Abrechnungszeitraum'))}">${PERIODOS.map(([k, t]) => `<button type="button" data-pl-meses="${k}" aria-pressed="${UI.meses === k}">${esc(T(...t))}</button>`).join('')}</div>
        <label class="pl-mer"><span>${T('Mercado', 'Market', 'Markt')}</span><select data-pl-mercado="1">${MERCADOS.map(([k, t]) => `<option value="${k}" ${UI.mercado === k ? 'selected' : ''}>${esc(T(...t))}</option>`).join('')}</select></label>
      </div>
      <div class="pl-grid">
        <article class="pl-c actual" aria-label="Beta"><header><h2>Beta</h2><span class="pl-tag ok">${T('Actual', 'Current', 'Aktuell')}</span></header>
          <p class="pl-p"><b>${T('Gratis', 'Free', 'Kostenlos')}</b></p><p class="pl-n">${T('Con cuenta tenés todas las funciones, sin vencimiento comercial. Sin cuenta, todo lo público.', 'With an account you get every feature, with no commercial expiry. Without one, everything public.', 'Mit Konto haben Sie alle Funktionen ohne kommerziellen Ablauf. Ohne Konto alles Öffentliche.')}</p>${lista('pro')}</article>
        <article class="pl-c" aria-label="AD Gratis"><header><h2>AD Gratis</h2><span class="pl-tag">${T('Después de la beta', 'After the beta', 'Nach der Beta')}</span></header>
          <p class="pl-p"><b>${pf ? monto(pf) : '–'}</b></p><p class="pl-n">${T('Estadísticas deportivas sin pagar. Más adelante podría tener publicidad, nunca de casas de apuestas.', 'Sports statistics at no cost. It may carry ads later, never from betting operators.', 'Sportstatistiken kostenlos. Später eventuell mit Werbung, nie von Wettanbietern.')}</p>${lista('free')}</article>
        <article class="pl-c" aria-label="AD Pro"><header><h2>AD Pro</h2><span class="pl-tag">${T('Todavía no se vende', 'Not on sale yet', 'Noch nicht erhältlich')}</span></header>
          <p class="pl-p">${txtPro ? `<b>${esc(txtPro)}</b> <small>${esc(por)}</small>` : `<b>${T('Precio por definir', 'Price to be defined', 'Preis noch offen')}</b>`}</p>
          <p class="pl-n">${txtPro ? (aho != null && aho > 0 ? T(`Ahorro de ${aho.toLocaleString(loc())} % frente a pagar mes a mes en la misma moneda.`, `${aho.toLocaleString(loc())}% saving versus paying monthly in the same currency.`, `${aho.toLocaleString(loc())} % Ersparnis gegenüber monatlicher Zahlung in derselben Währung.`) : T('Misma funcionalidad en todas las duraciones.', 'Same features in every period.', 'Gleiche Funktionen in jedem Zeitraum.')) : T('Información ampliada, herramientas avanzadas y sin anuncios. Cada país tendrá su precio en su moneda.', 'More information, advanced tools and no ads. Each country will have its own price in its currency.', 'Mehr Informationen, erweiterte Werkzeuge und keine Werbung. Jedes Land bekommt einen eigenen Preis in seiner Währung.')}</p>
          ${lista('pro')}<button type="button" class="pl-btn" disabled aria-describedby="plSin">${T('Sin cobros durante la beta', 'No charges during the beta', 'Keine Kosten während der Beta')}</button><p class="pl-n" id="plSin">${T('No hay botón de pago: se habilita solo con aprobación del director, impuestos y medios de pago verificados.', 'There is no payment button: it is enabled only with the director\'s approval, verified taxes and payment methods.', 'Es gibt keinen Bezahlknopf: Er wird nur mit Freigabe der Leitung, geprüften Steuern und Zahlungsmitteln aktiviert.')}</p></article>
      </div>
      <h2 class="pl-h2">${T('Cómo se decide el acceso', 'How access is decided', 'Wie über den Zugang entschieden wird')}</h2>
      <ul class="pl-reglas">
        <li>${T('El permiso se decide en el servidor, función por función; nunca en el navegador.', 'Access is decided on the server, feature by feature; never in the browser.', 'Der Zugang wird auf dem Server entschieden, Funktion für Funktion; nie im Browser.')}</li>
        <li>${T('Tus favoritos, filtros, alertas y banca solo los ves vos.', 'Only you can see your favourites, filters, alerts and bankroll.', 'Nur Sie sehen Ihre Favoriten, Filter, Hinweise und Ihr Budget.')}</li>
        <li>${T('Si un dato no tiene permiso de la fuente o la fuente se cae, ese dato no se muestra (no aparece un cero falso).', 'If a figure lacks the source\'s permission or the source fails, it is not shown (no false zero).', 'Fehlt die Erlaubnis der Quelle oder fällt sie aus, wird die Angabe nicht gezeigt (keine falsche Null).')}</li>
        <li>${T('Si algún día hay cobros, cancelar conserva el acceso hasta el final del período pagado y nunca se borra tu historial.', 'If there are ever charges, cancelling keeps access until the end of the paid period and your history is never deleted.', 'Falls es je Kosten gibt, bleibt der Zugang nach einer Kündigung bis zum Ende des bezahlten Zeitraums, und Ihr Verlauf wird nie gelöscht.')}</li>
        <li>${T('AnalyticData es información de fútbol: no recibe apuestas, no administra dinero de juego y no promete ganancias.', 'AnalyticData is football information: it takes no bets, holds no gambling money and promises no winnings.', 'AnalyticData ist Fußballinformation: keine Wetten, kein Spielgeld, keine Gewinnversprechen.')}</li>
      </ul>
      <p class="nota">${T(`Catálogo en borrador, versión ${CAT.version}. Los precios no están aprobados y pueden cambiar.`, `Draft catalogue, version ${CAT.version}. Prices are not approved and may change.`, `Katalogentwurf, Version ${CAT.version}. Die Preise sind nicht freigegeben und können sich ändern.`)}</p>
      ${prev ? `<details class="pl-ant"><summary>${T('Planes por producto (en estudio)', 'Plans per product (under study)', 'Tarife pro Produkt (in Prüfung)')}</summary>${prev}</details>` : ''}</section>`;
  }

  const prevPlanes = V.planes;
  V.planes = (...a) => { let prev = ''; try { prev = typeof prevPlanes === 'function' ? prevPlanes(...a) : ''; } catch (e) { prev = ''; } return vista(prev); };
  /* Mi cuenta: una línea con el plan, sin tocar el resto de la pantalla */
  const prevCuenta = V.cuenta;
  if (typeof prevCuenta === 'function') V.cuenta = (...a) => `${prevCuenta(...a)}<p class="nota pl-cuenta">${T('Tu plan: beta gratuita, con todas las funciones.', 'Your plan: free beta, with every feature.', 'Ihr Tarif: kostenlose Beta mit allen Funktionen.')} <a href="#planes">${T('Ver planes', 'See plans', 'Tarife ansehen')} ›</a></p>`;

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-pl-meses]'); if (!b || !b.closest('.pl')) return;
    UI.meses = +b.dataset.plMeses; guardar(); A.rerender();
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.dataset || !t.dataset.plMercado) return;
    UI.mercado = t.value; guardar(); A.rerender();
  });
  A.planes = {ahorro, monto, puede, precio, catalogo: () => CAT};
})();
