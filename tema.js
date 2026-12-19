/* TEMA NEGRO · AnalyticData (FAVIO 19-dic-2026: "nuestra plataforma quiero que se vea con el color negro también")
   Botón en el encabezado que alterna Negro (por defecto desde el 19-dic, pedido de FAVIO) y Azul noche. Se guarda en este dispositivo ('ad_tema').
   El cambio de colores está en monitor.css (html.tema-negro); el <head> lo aplica antes de pintar para que no parpadee. */
(function () {
  'use strict';
  // FAVIO 19-dic 11:41 ART: "NO, ES TODO NEGRO". Toda la plataforma va en negro y no se ofrece el azul noche.
  // El botón queda en el código, apagado: SELECTOR = true lo vuelve a mostrar.
  const SELECTOR = false;
  document.documentElement.classList.add('tema-negro');
  if (!SELECTOR) return;
  const K = 'ad_tema', html = document.documentElement;
  const es = () => !(window.ADI18N && window.ADI18N.lang && window.ADI18N.lang() === 'en');
  const negro = () => html.classList.contains('tema-negro');
  const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/></svg>';
  function poner() {
    const m = document.querySelector('header.top .marca'); if (!m || m.querySelector('.ad-tema')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ad-tema'; b.innerHTML = ICO;
    const rot = () => { const t = negro() ? (es() ? 'Tema negro activo. Cambiar a azul noche' : 'Black theme on. Switch to night blue') : (es() ? 'Cambiar a tema negro' : 'Switch to black theme'); b.setAttribute('aria-label', t); b.title = t; b.setAttribute('aria-pressed', String(negro())); };
    b.addEventListener('click', () => { html.classList.toggle('tema-negro'); try { localStorage.setItem(K, negro() ? 'negro' : 'azul'); } catch (e) { /* privado */ } rot(); });
    rot();
    const av = m.querySelector('.avatar'); if (av) m.insertBefore(b, av); else m.appendChild(b);
  }
  poner();
  const head = document.querySelector('header.top');
  if (head) new MutationObserver(poner).observe(head, {childList: true, subtree: true});
})();
