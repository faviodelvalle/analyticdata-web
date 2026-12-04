/* TABLAS DESPLAZABLES ACCESIBLES · AnalyticData (2026-12-04)
   En celular las tablas anchas se recorren de costado dentro de su caja (.scroll). Para que también se puedan
   recorrer con teclado y lector de pantalla (WCAG 2.1.1), cada caja que desborda recibe foco y un nombre.
   No cambia contenido ni datos. Se carga al final de index.html. */
(function () {
  'use strict';
  const nombre = s => {
    for (let n = s.previousElementSibling; n; n = n.previousElementSibling) if (/^H[1-4]$/.test(n.tagName)) return n.textContent.trim();
    const h = s.parentElement && s.parentElement.querySelector('h1,h2,h3');
    return (h && h.textContent.trim()) || 'Tabla';
  };
  const marcar = () => document.querySelectorAll('.scroll').forEach(s => {
    const desborda = s.scrollWidth > s.clientWidth + 1;
    if (desborda && !s.hasAttribute('tabindex')) { s.tabIndex = 0; s.setAttribute('role', 'region'); s.setAttribute('aria-label', nombre(s)); s.dataset.adScroll = '1'; }
    else if (!desborda && s.dataset.adScroll) { s.removeAttribute('tabindex'); s.removeAttribute('role'); s.removeAttribute('aria-label'); delete s.dataset.adScroll; }
  });
  let pend = false;
  const prog = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; marcar(); }); };
  new MutationObserver(prog).observe(document.body, {childList: true, subtree: true});
  addEventListener('resize', prog);
  prog();
  const st = document.createElement('style');
  st.textContent = '.scroll[data-ad-scroll]:focus-visible{outline:2px solid #00E5FF;outline-offset:2px}';
  document.head.appendChild(st);
})();
