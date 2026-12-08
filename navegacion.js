/* navegacion.js · 2026-12-05
   Orden de FAVIO: que el usuario pueda volver atrás sin moverse demasiado ni volver al principio.
   - Al volver (botón Volver o atrás del navegador) se recupera la posición y la pestaña donde estaba.
   - Botón "Volver" en el encabezado (sirve también dentro de navegadores de apps, que no tienen atrás).
   - Botón flotante "Subir": lleva a las pestañas del partido o al principio.
   - Al cambiar de pestaña en el análisis del partido, la sección nueva arranca a la vista.
   Se carga después de app.js y no cambia ninguna función existente. */
(function () {
  'use strict';
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  const hashDe = (u) => { const i = String(u || '').indexOf('#'); return i < 0 ? '' : String(u).slice(i); };
  const pila = [location.hash || ''];
  const mem = {};
  let hashActual = location.hash || '';
  let yActual = scrollY;
  const AX = () => window.ADX || {};
  const tabActual = () => { try { return AX().S.ui.tab; } catch (e) { return null; } };
  addEventListener('scroll', () => { yActual = scrollY; mem[hashActual] = { y: yActual, tab: tabActual() }; }, { passive: true });

  const alto = () => { const t = document.querySelector('header.top'); return t ? t.getBoundingClientRect().height : 60; };
  const fijarAlto = () => document.documentElement.style.setProperty('--alto-top', Math.round(alto()) + 'px');
  addEventListener('resize', fijarAlto); addEventListener('load', fijarAlto); fijarAlto();

  /* botón Volver */
  const svgIzq = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  const volver = document.createElement('button');
  volver.type = 'button'; volver.className = 'nav-volver'; volver.setAttribute('aria-label', 'Volver a la pantalla anterior');
  volver.innerHTML = svgIzq + '<span class="tx">Volver</span>';
  const marca = document.querySelector('header.top .marca');
  if (marca) marca.insertBefore(volver, marca.firstChild);
  const padreMigas = () => { const a = document.querySelectorAll('#app nav.migas a'); return a.length ? a[a.length - 1].getAttribute('href') : null; };
  const enInicio = () => /^#?(inicio|portada)?$/.test(location.hash || '');
  const actualizarVolver = () => { const hay = pila.length > 1 || !!padreMigas() || !enInicio(); volver.classList.toggle('ver', hay); adelante.classList.toggle('ver', fwd.length > 0); };
  volver.addEventListener('click', () => {
    if (pila.length > 1) { history.back(); return; }
    const p = padreMigas(); location.hash = p || '#inicio';
  });
  /* botón Adelante (2026-12-07, pedido de FAVIO: ir y volver sin perder la selección ni la posición) */
  const fwd = [];
  const adelante = document.createElement('button');
  adelante.type = 'button'; adelante.className = 'nav-volver nav-adel'; adelante.setAttribute('aria-label', 'Ir adelante');
  adelante.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
  if (marca) marca.insertBefore(adelante, volver.nextSibling);
  adelante.addEventListener('click', () => { if (fwd.length) history.forward(); });

  /* botón Subir */
  const subir = document.createElement('button');
  subir.type = 'button'; subir.className = 'nav-subir'; subir.setAttribute('aria-label', 'Subir');
  subir.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
  document.body.appendChild(subir);
  const pestanas = () => document.querySelector('#app .tabs[role=tablist]');
  const topDe = (el) => el.getBoundingClientRect().top + scrollY;
  // posición natural de la barra de pestañas (cuando está pegada arriba, su propia posición engaña)
  const topTabs = (t) => { const p = t.previousElementSibling; return p ? p.getBoundingClientRect().bottom + scrollY + (parseFloat(getComputedStyle(t).marginTop) || 0) : topDe(t); };
  subir.addEventListener('click', () => {
    const t = pestanas(); const suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    // si hay pestañas y estamos más abajo, primero lleva a las pestañas; desde ahí, al principio
    if (t) { const destino = Math.max(0, topTabs(t) - alto() - 8); if (scrollY > destino + 40) { scrollTo({ top: destino, behavior: suave }); return; } }
    scrollTo({ top: 0, behavior: suave });
  });
  let pend = false;
  addEventListener('scroll', () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; subir.classList.toggle('ver', scrollY > innerHeight * 1.2); }); }, { passive: true });

  /* volver a la misma posición y pestaña */
  addEventListener('hashchange', (e) => {
    const nuevo = hashDe(e.newURL), viejo = hashDe(e.oldURL);
    mem[viejo] = { y: yActual, tab: (mem[viejo] && mem[viejo].tab) || tabActual() };
    const esAtras = pila.length > 1 && pila[pila.length - 2] === nuevo;
    const esAdelante = !esAtras && fwd.length > 0 && fwd[fwd.length - 1] === nuevo;
    if (esAtras) fwd.push(pila.pop());
    else { if (esAdelante) fwd.pop(); else fwd.length = 0; pila.push(nuevo); }
    if (pila.length > 60) pila.splice(0, pila.length - 60);
    hashActual = nuevo;
    const m = mem[nuevo];
    if ((esAtras || esAdelante) && m) {
      try { const A = AX(); if (m.tab && A.S.ui.tab !== m.tab) { A.S.ui.tab = m.tab; A.render(); } } catch (err) {}
      const ir = () => scrollTo(0, m.y);
      ir(); requestAnimationFrame(ir); setTimeout(ir, 120);
    }
    setTimeout(actualizarVolver, 0);
  });

  /* al cambiar de pestaña, la sección empieza a la vista (si ya estábamos más abajo) */
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#app .tabs[role=tablist] [data-tab]');
    if (!b) return;
    setTimeout(() => {
      const t = pestanas(); if (!t) return;
      const sel = t.querySelector('[aria-selected=true]');
      if (sel) t.scrollLeft = Math.max(0, sel.offsetLeft - (t.clientWidth - sel.offsetWidth) / 2);
      const destino = Math.max(0, topTabs(t) - alto());
      // solo si la barra de pestañas quedó pegada arriba (estábamos más abajo)
      if (scrollY > destino + 4) scrollTo(0, destino);
    }, 0);
  });

  new MutationObserver(() => actualizarVolver()).observe(document.getElementById('app') || document.body, { childList: true });
  actualizarVolver();
})();
