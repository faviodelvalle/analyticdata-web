/* =====================================================================
   AnalyticData · Selector de idioma común · 2026-12-04 (pedidos de FAVIO)
   ---------------------------------------------------------------------
   - Idiomas en trabajo: español (base), inglés y alemán (i18n-de.js).
   - Regla de FAVIO: un idioma aparece para el público SOLO cuando está completo y verificado
     (ADI18N.IDIOMAS[x].estado === 'completo'). Hoy solo el español: la web pública se ve en español
     y sin selector.
   - Modo prueba de idiomas (para el equipo): abrir la web con ?idiomas=prueba (o #...?idiomas=prueba).
     Queda guardado en este navegador; se apaga con ?idiomas=publico. En modo prueba aparece el selector
     ES · EN · DE en todas las barras (portada, Analytics, Tactical, Creator Studio), con un <select>
     compacto en celular. La elección se guarda en S.cfg.lang (estado común de i18n.js).
   - Para publicar un idioma: cambiar su estado a 'completo' en i18n.js / i18n-de.js. Nada más.
   No toca app.js, tactical.js ni creator.js. Se carga al final de index.html.
   ===================================================================== */
(function () {
  'use strict';
  const I = window.ADI18N, A = window.ADX;
  if (!I) return;
  const CLAVE = 'ad_idiomas_prueba';
  const leer = () => { try { return localStorage.getItem(CLAVE) === '1'; } catch (e) { return false; } };
  /* encender o apagar el modo prueba desde la dirección */
  try {
    const q = (location.search + '&' + location.hash).match(/[?&]idiomas=(prueba|publico)/);
    if (q) { if (q[1] === 'prueba') localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE); }
  } catch (e) { }
  let prueba = leer();
  const publicos = () => Object.keys(I.IDIOMAS).filter(k => k === I.BASE || I.IDIOMAS[k].estado === 'completo');
  const visibles = () => prueba ? Object.keys(I.IDIOMAS) : publicos();
  document.documentElement.classList.toggle('idi-prueba', prueba);
  document.documentElement.classList.toggle('idi-uno', visibles().length < 2);

  /* fuera del modo prueba, un idioma sin terminar no se usa aunque haya quedado guardado */
  function asegurar() {
    const S = A && A.S; if (!S || !S.cfg) return false;
    if (!visibles().includes(S.cfg.lang || I.BASE) && (S.cfg.lang || I.BASE) !== I.BASE) { S.cfg.lang = I.BASE; return true; }
    return false;
  }
  if (asegurar() && A && A.rerender) A.rerender();

  const NOM = {es: 'Español', en: 'English', de: 'Deutsch'};
  const etiqueta = () => ({es: 'Idioma', en: 'Language', de: 'Sprache'})[I.lang()] || 'Idioma';

  function completar() {
    const l = I.lang(), V = visibles();
    document.documentElement.classList.toggle('idi-uno', V.length < 2);
    /* grupos de botones de la portada, la empresa, Tactical y el panel (app.js) */
    document.querySelectorAll('.plang:not(.adi-sel)').forEach(g => {
      for (const k of V) if (!g.querySelector(`[data-lang="${k}"]`)) g.insertAdjacentHTML('beforeend', `<button data-lang="${k}" lang="${k}" title="${NOM[k] || k}">${(I.IDIOMAS[k].corto || k).toUpperCase()}</button>`);
      g.querySelectorAll('[data-lang]').forEach(b => { b.hidden = !V.includes(b.dataset.lang); b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
      g.setAttribute('aria-label', etiqueta());
      g.setAttribute('data-no-traducir', '');
    });
    /* Creator Studio no tiene selector: se suma uno en su barra */
    document.querySelectorAll('header.cs-top').forEach(h => {
      if (h.querySelector('.idi-cs')) return;
      const g = document.createElement('div');
      g.className = 'plang idi-cs'; g.setAttribute('role', 'group'); g.setAttribute('data-no-traducir', '');
      g.innerHTML = V.map(k => `<button data-lang="${k}" lang="${k}" title="${NOM[k] || k}">${(I.IDIOMAS[k].corto || k).toUpperCase()}</button>`).join('');
      h.appendChild(g);
      completar();
    });
    /* celular: un <select> compacto en lugar de tres botones (cabe en 320 px y abre el selector nativo) */
    document.querySelectorAll('.plang:not(.adi-side)').forEach(g => {
      let s = g.nextElementSibling;
      if (!s || !s.classList || !s.classList.contains('idi-sel')) {
        s = document.createElement('select');
        s.className = 'idi-sel'; s.setAttribute('data-no-traducir', '');
        s.addEventListener('change', () => cambiar(s.value));
        g.after(s);
      }
      const html = V.map(k => `<option value="${k}" lang="${k}" title="${NOM[k] || k}">${(I.IDIOMAS[k].corto || k).toUpperCase()}</option>`).join('');
      if (s.dataset.k !== V.join()) { s.innerHTML = html; s.dataset.k = V.join(); }
      s.value = l; s.setAttribute('aria-label', etiqueta());
    });
  }
  function cambiar(l) {
    if (!visibles().includes(l)) return;
    I.cambiar(l);
  }
  /* acceso oculto (2026-12-04): tocar 5 veces seguidas el logo enciende o apaga el modo prueba.
     Sirve donde la dirección no llega (visor de la app de Claude, celular) y no necesita recargar. */
  function alternarPrueba() {
    prueba = !prueba;
    try { if (prueba) localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE); } catch (e) { }
    document.documentElement.classList.toggle('idi-prueba', prueba);
    if (A) A.idiomas = Object.assign(A.idiomas || {}, {prueba});
    if (!prueba && I.lang() !== I.BASE) I.cambiar(I.BASE);
    aviso(prueba ? 'Modo prueba de idiomas activado: elegí ES, EN o DE arriba.' : 'Modo prueba de idiomas desactivado: solo español.');
    programar();
  }
  function aviso(t) {
    let d = document.getElementById('idi-aviso');
    if (!d) { d = document.createElement('div'); d.id = 'idi-aviso'; d.setAttribute('role', 'status'); d.setAttribute('data-no-traducir', ''); document.body.appendChild(d); }
    d.textContent = t; d.hidden = false; clearTimeout(d._t); d._t = setTimeout(() => { d.hidden = true; }, 5000);
  }
  let toques = [];
  document.addEventListener('click', e => {
    if (!(e.target.closest && e.target.closest('.lp-logo,.lp-brand,.plogo,header.top .logo,.cs-brand'))) return;
    const ahora = Date.now(); toques = toques.filter(x => ahora - x < 4000); toques.push(ahora);
    if (toques.length >= 5) { toques = []; e.preventDefault(); alternarPrueba(); }
  }, true);

  /* clics en los botones agregados (Creator Studio no pasa por el manejador de app.js) */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.idi-cs [data-lang]');
    if (!b) return; e.preventDefault(); e.stopPropagation(); cambiar(b.dataset.lang);
  }, true);

  let pend = false;
  const programar = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; if (asegurar() && A && A.rerender) { A.rerender(); return; } completar(); }); };
  new MutationObserver(programar).observe(document.body, {childList: true, subtree: true});
  addEventListener('hashchange', programar);
  addEventListener('ad:idioma', programar);
  programar();

  const st = document.createElement('style');
  st.textContent = [
    /* público con un solo idioma: no se muestra ningún selector */
    'html.idi-uno .plang,html.idi-uno .idi-sel{display:none!important}',
    '.plang [data-lang][hidden]{display:none!important}',
    '.idi-cs{margin-left:auto;flex:none}.idi-cs+.idi-sel{margin-left:auto}',
    '.idi-sel{display:none;flex:none;width:auto!important;min-height:44px;min-width:68px;padding:0 28px 0 10px;border:1px solid #273449;border-radius:10px;background:#0F172A url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2394A3B8%27 stroke-width=%272.5%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E") no-repeat right 9px center;color:#F1F5F9;font:600 14px Inter,system-ui,sans-serif;-webkit-appearance:none;appearance:none;cursor:pointer}',
    '.idi-sel:focus-visible{outline:2px solid #00E5FF;outline-offset:2px}',
    '@media(max-width:600px){html:not(.idi-uno) .plang:not(.adi-side){display:none!important}html:not(.idi-uno) .idi-sel{display:inline-block}}',
    '.plang button{min-width:40px}',
    /* 21-dic: a 320 px el selector (solo visible con ?idiomas=prueba) empujaba el encabezado 7 px fuera de la pantalla */
    '@media(max-width:359px){html:not(.idi-uno) header.top .idi-sel{min-width:46px!important;width:46px!important;padding:0 14px 0 5px!important;background-position:right 2px center!important}}',
    '#idi-aviso{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;max-width:calc(100vw - 32px);padding:12px 16px;border-radius:12px;background:#0F172A;border:1px solid #00E5FF;color:#F1F5F9;font:600 14px/1.4 Inter,system-ui,sans-serif;box-shadow:0 8px 30px #0008;text-align:center}'
  ].join('');
  (document.head || document.documentElement).appendChild(st);

  window.ADX = Object.assign(window.ADX || {}, {idiomas: {prueba, visibles, publicos, cambiar, alternarPrueba}});
})();
