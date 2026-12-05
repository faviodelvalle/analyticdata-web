/* SISTEMA DE DISEÑO v2 · AnalyticData (Figma, aprobado 2026-12-03)
   Agrega el selector de producto (Inicio · Analytic · Tactical · Creator Studio) a las tres barras superiores
   (.top de Analytic, .lp-top de la portada y Tactical, .cs-top de Creator) y marca el producto activo en <body>.
   No toca app.js, creator.js ni tactical.js: escucha los cambios de ruta y de contenido. Se carga al final. */
(function () {
  'use strict';
  const prod = () => { const l = (document.documentElement.lang || 'es').slice(0, 2); return l === 'en' ? 'Products' : l === 'de' ? 'Produkte' : 'Productos'; }; /* 2026-12-04: también alemán */
  const en = () => { try { return (document.documentElement.lang || '').startsWith('en'); } catch (e) { return false; } };
  const producto = () => {
    const h = (location.hash.slice(1) || 'portada').split('/')[0];
    if (h === 'portada' || h.startsWith('portada-') || h === 'empresa' || h.startsWith('empresa-') || h === 'avance') return 'inicio';
    if (h === 'tactical' || h.startsWith('tactical-') || h === 'scouting' || h.startsWith('scouting-')) return 'tactical'; /* AD Scouting es sección de Tactical (5-dic-2026) */
    if (h === 'creator' || h.startsWith('creator-')) return 'creator';
    return 'analytic';
  };
  const ITEMS = [
    ['inicio', '#portada', 'Inicio', 'Home', '#00E5FF', ''],
    ['analytic', '#inicio', 'Analytics', 'Analytics', '#00E5FF', ''],
    ['tactical', '#tactical', 'Tactical', 'Tactical', '#2EE6A6', ''],
    ['creator', '#creator', 'Creator', 'Creator', '#A98BFF', ' Studio']
  ];
  const html = (act) => `<nav class="dv2-sel" aria-label="${prod()}">${ITEMS.map(([k, href, es, eng, c, extra]) =>
    `<a class="${k}" href="${href}" style="--c:${c}"${k === act ? ' aria-current="page"' : ''}><i aria-hidden="true"></i>${en() ? eng : es}${extra ? `<span class="lg">${extra}</span>` : ''}</a>`).join('')}</nav>`;
  /* la capa v2 tiene que quedar última en el orden del documento para ganar a los estilos que inyectan los módulos */
  function alFinal() { const l = document.querySelector('link[href="diseno-v2.css"]'); if (!l) return; const todas = document.querySelectorAll('style,link[rel="stylesheet"]'); const ult = todas[todas.length - 1]; if (ult && ult !== l) ult.after(l); }
  function unificar() {
    alFinal();
    const act = producto();
    const b = document.body; if (!b) return;
    b.classList.add('dv2');
    for (const k of ['inicio', 'analytic', 'tactical', 'creator']) b.classList.toggle('dv-' + k, k === act);
    barra(act);
    const destinos = [
      ['header.top .marca', '.logo'],
      ['.lp-top', '.lp-logo'],
      ['.cs-top', '.cs-brand']
    ];
    for (const [sel, logo] of destinos) {
      document.querySelectorAll(sel).forEach((h) => {
        let n = h.querySelector(':scope > .dv2-sel');
        const nuevo = html(act);
        if (n) { if (n.dataset.act !== act || n.dataset.lang !== String(en())) { n.outerHTML = nuevo; n = h.querySelector(':scope > .dv2-sel'); } else return; }
        else { const l = h.querySelector(':scope > ' + logo); if (l) l.insertAdjacentHTML('afterend', nuevo); else h.insertAdjacentHTML('afterbegin', nuevo); n = h.querySelector(':scope > .dv2-sel'); }
        if (n) { n.dataset.act = act; n.dataset.lang = String(en()); }
      });
    }
  }
  const IC = {inicio:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',analytic:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',tactical:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 4v16"/><circle cx="12" cy="12" r="3"/>',creator:'<rect x="2" y="5" width="15" height="14" rx="2"/><path d="M17 10l5-3v10l-5-3"/>'};
  function barra(act) {
    const b = document.body; const usar = act !== 'analytic'; b.classList.toggle('dv2-conbar', usar);
    let n = document.querySelector('nav.dv2-bar');
    if (!n) { n = document.createElement('nav'); n.className = 'dv2-bar'; b.appendChild(n); }
    n.setAttribute('aria-label', prod());
    const h = ITEMS.map(([k, href, es, eng, c]) => `<a href="${href}" style="--c:${c}"${k === act ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${en() ? eng : es}</a>`).join('');
    if (n.dataset.k !== act + en()) { n.innerHTML = h; n.dataset.k = act + en(); }
  }
  let pend = false;
  const programar = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; unificar(); }); };
  window.addEventListener('hashchange', programar);
  const app = document.getElementById('app');
  if (app) new MutationObserver(programar).observe(app, { childList: true });
  new MutationObserver(programar).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', unificar); else unificar();
  window.ADX = Object.assign(window.ADX || {}, { disenoV2: unificar });
})();
