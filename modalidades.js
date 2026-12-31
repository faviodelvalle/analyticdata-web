/* AD Analytics · AD Gratis, AD Plus y AD Pro (orden de FAVIO, 31-dic-2026, punto 1). APAGADO: mientras no haya vista previa no cambia nada.
   No cobra, no carga código de publicidad de nadie y no bloquea ninguna función a ninguna persona.
   Vista previa: solo el administrador (o la copia privada y la computadora local) puede mirar la web como la vería cada plan,
   desde #planes o con ?plan=gratis | ?plan=plus | ?plan=pro | ?plan=no. Dura hasta cerrar la pestaña.
   Los espacios de aviso son cajas vacías rotuladas. Solo en Partidos y en la ficha: nunca en En vivo, Mi boleta, banca, cuotas,
   cuenta, planes ni administración (reglas de Google y criterio propio).
   OJO: esto es presentación. El permiso de verdad lo da el servidor (función puede(), SQL 016 en borrador) y, mientras los
   datos sean archivos públicos en data/, un plan pago no se puede cerrar. Hay que resolverlo antes de cobrar.
   Va al final de index.html, después de simple.js y planes.js. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V) return;
  const V = A.V, K = 'ad_vista_plan';
  const lang = () => (window.ADI18N && window.ADI18N.lang && window.ADI18N.lang()) || 'es';
  const T = (es, en, de) => (lang() === 'en' ? en : lang() === 'de' ? de : es);
  const LOCAL = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
  const permitido = () => { if (LOCAL || window.AD_PRUEBA_PRIVADA === true) return true; try { const c = A.cuenta; return !!(c && c.estado() === 'listo' && c.sesion() && c.sesion().rol === 'admin'); } catch (e) { return false; } };
  let elegido = null;
  const poner = (x) => { elegido = ['gratis', 'plus', 'pro'].includes(x) ? x : null; try { if (elegido) sessionStorage.setItem(K, elegido); else sessionStorage.removeItem(K); } catch (e) { /* modo privado */ } };
  try { elegido = sessionStorage.getItem(K); } catch (e) { /* modo privado */ }
  try { const q = new URLSearchParams(location.search).get('plan'); if (q) poner(q); } catch (e) { /* sin URL */ }
  const vista = () => (elegido && permitido() ? elegido : null);

  const candado = (t, d, n = 'AD Pro') => `<aside class="mdl-pro"><b>${n} · ${t}</b><p>${d}</p><a href="#planes">${T('Ver qué incluye cada plan', 'See what each plan includes', 'Tarife vergleichen')}</a></aside>`;
  const aviso = () => `<aside class="mdl-av" aria-label="${T('Espacio para publicidad, apagado', 'Ad space, off', 'Werbefläche, ausgeschaltet')}"><small>${T('Publicidad', 'Advertising', 'Werbung')}</small><span>${T('Espacio reservado, apagado', 'Reserved space, off', 'Reservierte Fläche, ausgeschaltet')}</span></aside>`;
  const nodo = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };

  const pre0 = V.prepartido;
  if (typeof pre0 === 'function') V.prepartido = function () {
    return vista() && vista() !== 'pro' ? `<section class="mdl"><h1>${T('Prepartido', 'Pre-match', 'Vor dem Spiel')}</h1>${candado(T('Prepartido completo', 'Full pre-match', 'Vor dem Spiel komplett'), T('Frecuencias, promedios, ligas y cara a cara de cada partido.', 'Frequencies, averages, leagues and head to head for every match.', 'Häufigkeiten, Durchschnitte, Ligen und direkter Vergleich.'))}</section>` : pre0.apply(this, arguments);
  };

  function aplicar() {
    const v = vista(), app = document.getElementById('app'), b = document.body;
    if (!v) { if (b.dataset.adPlan) { delete b.dataset.adPlan; for (const x of document.querySelectorAll('.mdl-barra,.mdl-pro,.mdl-av')) x.remove(); } return; }
    if (!app) return;
    if (b.dataset.adPlan !== v) b.dataset.adPlan = v;
    let barra = document.querySelector('.mdl-barra');
    if (!barra) { barra = nodo('<div class="mdl-barra" role="status"></div>'); app.before(barra); }
    const NOM = {gratis: 'AD Gratis', plus: 'AD Plus', pro: 'AD Pro'}, tx = `${T('Así se vería', 'Preview of', 'Vorschau:')} ${NOM[v]}|${lang()}`;
    if (barra.dataset.t !== tx) { barra.dataset.t = tx; barra.innerHTML = `<b>${tx.split('|')[0]}</b>${Object.keys(NOM).filter((k) => k !== v).map((k) => `<button type="button" data-mdl="${k}">${NOM[k].slice(3)}</button>`).join('')}<button type="button" data-mdl="no">${T('Salir', 'Exit', 'Beenden')}</button>`; }
    if (v === 'pro') { for (const x of app.querySelectorAll('.mdl-pro,.mdl-av')) x.remove(); return; }
    const ruta = location.hash.slice(1).split(/[-/]/)[0] || 'inicio';
    const mo = app.querySelector('section.mo');
    if (v === 'plus') for (const x of app.querySelectorAll('.mdl-av,section.mo .mdl-pro')) x.remove();
    if (v === 'gratis' && ruta === 'envivo' && mo && !mo.querySelector('.mdl-pro')) { const h = mo.querySelector('.mo-hd'); if (h) h.after(nodo(candado(T('En vivo completo', 'Full live view', 'Live komplett'), T('Gráfico minuto a minuto, estadísticas completas, filtros y alertas. En AD Gratis quedan el marcador y los datos básicos.', 'Minute-by-minute chart, full statistics, filters and alerts. AD Gratis keeps the score and basic data.', 'Grafik pro Minute, volle Statistik, Filter und Hinweise. AD Gratis behält Spielstand und Basisdaten.'), 'AD Plus'))); }
    const pp = app.querySelector('.sx-ficha .sx-pp');
    if (pp && !app.querySelector('.mdl-pro')) pp.after(nodo(candado(T('Estadísticas completas', 'Full statistics', 'Volle Statistik'), T('Frecuencias, promedios y comparación de los dos equipos.', 'Frequencies, averages and comparison of both teams.', 'Häufigkeiten, Durchschnitte und Vergleich beider Teams.'))));
    if (v === 'gratis' && !app.querySelector('.mdl-av')) {
      const L = /^(partidos|inicio)$/.test(ruta) ? app.querySelectorAll('.sx > .sx-lg') : [], f = app.querySelector('.sx-ficha');
      if (L.length > 1) L[1].after(nodo(aviso())); else if (f) f.append(nodo(aviso()));
    }
  }
  let pend = false;
  const pedir = () => { if (pend || (!elegido && !document.body.dataset.adPlan)) return; pend = true; requestAnimationFrame(() => { pend = false; aplicar(); }); };
  const d0 = A.despues;
  A.despues = function () { if (typeof d0 === 'function') d0.apply(this, arguments); pedir(); };
  const app = document.getElementById('app'); if (app) new MutationObserver(pedir).observe(app, {childList: true, subtree: true});   /* En vivo se redibuja solo */

  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-mdl]'); if (!b || !permitido()) return; poner(b.dataset.mdl); if (b.dataset.ir) location.hash = b.dataset.ir; aplicar(); A.rerender(); });
  const pl0 = V.planes;
  V.planes = function () {
    const h = pl0.apply(this, arguments); if (!permitido()) return h;
    return h.replace('<div class="pl-op">', `<div class="mdl-ver"><p>${T('Solo vos ves esto. Mirá la web como la vería cada plan:', 'Only you see this. View the site as each plan would:', 'Nur für Sie sichtbar. So sähe die Website je Tarif aus:')}</p><button type="button" class="btn" data-mdl="gratis" data-ir="partidos">AD Gratis</button><button type="button" class="btn" data-mdl="plus" data-ir="partidos">AD Plus</button><button type="button" class="btn" data-mdl="pro" data-ir="partidos">AD Pro</button></div><div class="pl-op">`);
  };
  A.modalidades = {estado: 'apagada', vista, permitido};
  pedir();
})();
