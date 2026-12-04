/* =====================================================================
   AnalyticData · Sistema de idiomas común (i18n) · v1 · 2026-12-02
   ---------------------------------------------------------------------
   - Idioma base: español (completo). Todo texto nuevo se escribe primero en español.
   - Otros idiomas (inglés hoy, parcial) se agregan sin tocar este archivo:
       ADI18N.agregar('en', {'clave': 'texto'})      -> textos por clave, para código nuevo
       ADI18N.frases('en', {'Texto en español': 'Text'}) -> traduce textos ya escritos en español
   - Estado del idioma: el mismo de siempre, S.cfg.lang (guardado en ad_cfg). Lo leen app.js (Lg),
     tactical.js (EN/Lg) y este archivo. No crear otro estado de idioma.
   - Guía para los hilos: docs/I18N.md
   Se carga ANTES de app.js (index.html). No depende de nada.
   ===================================================================== */
(function () {
  'use strict';
  if (window.ADI18N) return;
  const BASE = 'es';
  const IDIOMAS = {
    es: {nombre: 'Español', corto: 'ES', locale: 'es-AR', estado: 'completo'},
    en: {nombre: 'English', corto: 'EN', locale: 'en-GB', estado: 'parcial'}
  };
  const DIC = {es: {}, en: {}};          /* clave -> texto */
  const FR = {};                          /* idioma -> Map(texto español normalizado -> traducción) */
  const PAT = {};                         /* idioma -> [[RegExp, reemplazo]] para textos con números (2026-12-04) */
  const norm = s => String(s).replace(/\s+/g, ' ').trim();

  /* ---------- idioma actual ---------- */
  function lang() {
    try {
      const S = window.ADX && window.ADX.S;
      const l = S && S.cfg ? S.cfg.lang : (JSON.parse(localStorage.getItem('ad_cfg') || '{}').lang);
      return IDIOMAS[l] ? l : BASE;
    } catch (e) { return BASE; }
  }
  const locale = () => IDIOMAS[lang()].locale;

  /* ---------- textos por clave ---------- */
  function t(clave, vars) {
    const l = lang();
    let s = (DIC[l] && DIC[l][clave] != null) ? DIC[l][clave] : (DIC[BASE][clave] != null ? DIC[BASE][clave] : clave);
    if (vars) s = String(s).replace(/\{(\w+)\}/g, (m, k) => vars[k] != null ? vars[k] : m);
    return s;
  }
  /* texto en línea con todas sus versiones: L({es: 'Hola', en: 'Hello'}) */
  const L = o => (o && (o[lang()] != null ? o[lang()] : o[BASE])) || '';
  function agregar(l, obj) { (DIC[l] = DIC[l] || {}); Object.assign(DIC[l], obj); }
  function frases(l, obj) {
    const m = (FR[l] = FR[l] || new Map());
    for (const k in obj) if (obj[k]) m.set(norm(k), obj[k]);
    if (listo) pasada(true);
  }
  /* patrones: ADI18N.patrones('en', [[/^Últimos (\d+)$/, 'Last $1']]) -> textos con números; solo se usan si no hay frase exacta */
  function patrones(l, lista) { (PAT[l] = PAT[l] || []).push(...lista.filter(x => x && x[0] instanceof RegExp)); if (listo) pasada(true); }
  const porPatron = (k, l) => { for (const [re, r] of (PAT[l] || [])) if (re.test(k)) return k.replace(re, r); return null; };
  /* para sumar un idioma nuevo (ej. 'pt'): primero registrarlo, después cargar textos */
  function registrar(codigo, datos) { IDIOMAS[codigo] = Object.assign({estado: 'parcial'}, datos); DIC[codigo] = DIC[codigo] || {}; pintarSelector(); }

  /* ---------- formatos según idioma ---------- */
  const fecha = (d, o) => new Date(d).toLocaleDateString(locale(), o || {day: 'numeric', month: 'short', year: 'numeric'});
  const hora = (d, o) => new Date(d).toLocaleTimeString(locale(), o || {hour: '2-digit', minute: '2-digit'});
  const numero = (n, o) => Number(n).toLocaleString(locale(), o);
  const pct = (n, dec) => numero(n, {maximumFractionDigits: dec == null ? 0 : dec}) + '%';

  /* ---------- cambiar idioma (usa el estado común S.cfg.lang) ---------- */
  function cambiar(l) {
    if (!IDIOMAS[l]) return;
    const X = window.ADX;
    if (X && X.S && X.S.cfg) { X.S.cfg.lang = l; if (X.rerender) X.rerender(); }
    else { try { const c = JSON.parse(localStorage.getItem('ad_cfg') || '{}'); c.lang = l; localStorage.setItem('ad_cfg', JSON.stringify(c)); } catch (e) {} }
    pasada(true);
  }

  /* ---------- traducción automática de textos ya escritos en español ---------- */
  const ORIG = new WeakMap(), ORIGA = new WeakMap(), tocados = new Set();
  const ATR = ['placeholder', 'title', 'aria-label', 'alt'];
  const saltar = el => el.nodeType === 1 && (/^(SCRIPT|STYLE|TEXTAREA|CODE|PRE|NOSCRIPT)$/.test(el.tagName) || el.isContentEditable === true || el.hasAttribute('data-no-traducir') || el.getAttribute('translate') === 'no');
  function tradTexto(n, m) {
    const v = n.nodeValue; if (!v || v.length > 600) return;
    const k = norm(v); if (!k) return;
    let r = m.get(k); if (r == null) r = porPatron(k, lang()); if (r == null || r === k) return;
    if (!ORIG.has(n)) { ORIG.set(n, v); tocados.add(n); }
    n.nodeValue = v.match(/^\s*/)[0] + r + v.match(/\s*$/)[0];
  }
  function tradAtr(el, m) {
    for (const a of ATR) {
      const v = el.getAttribute(a); if (!v) continue;
      let r = m.get(norm(v)); if (r == null) r = porPatron(norm(v), lang()); /* 2026-12-04: patrones también en atributos */
      if (r == null || r === norm(v)) continue;
      const o = ORIGA.get(el) || {}; if (!(a in o)) { o[a] = v; ORIGA.set(el, o); tocados.add(el); }
      el.setAttribute(a, r);
    }
  }
  function traducir(raiz, m) {
    if (raiz.nodeType === 3) { if (!(raiz.parentElement && raiz.parentElement.closest('script,style,textarea,code,pre,[data-no-traducir],[translate=no],[contenteditable=true],[contenteditable=""]'))) tradTexto(raiz, m); return; }
    if (raiz.nodeType !== 1 || saltar(raiz) || (raiz.closest && raiz.closest('[data-no-traducir],[translate=no]'))) return;
    tradAtr(raiz, m);
    const w = document.createTreeWalker(raiz, 5 /* elementos + textos */, {acceptNode: n => (n.nodeType === 1 && saltar(n)) ? 2 : 1});
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? tradTexto(n, m) : tradAtr(n, m);
  }
  function restaurar() {
    for (const n of tocados) {
      if (n.nodeType === 3) { if (ORIG.has(n)) n.nodeValue = ORIG.get(n); ORIG.delete(n); }
      else { const o = ORIGA.get(n); if (o) for (const a in o) n.setAttribute(a, o[a]); ORIGA.delete(n); }
    }
    tocados.clear();
  }

  /* ---------- selector global (barra superior de Analytic) ---------- */
  function crearSelector(clase) {
    const s = document.createElement('div');
    s.className = 'plang adi-sel ' + clase; s.dataset.claves = Object.keys(IDIOMAS).join(',');
    s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Idioma / Language'); s.setAttribute('data-no-traducir', '');
    s.innerHTML = Object.entries(IDIOMAS).map(([k, v]) => `<button type="button" data-adi-lang="${k}" lang="${k}" title="${v.nombre}${v.estado === 'completo' ? '' : ' · ' + ({es: 'traducción parcial', en: 'partial translation', de: 'Teilübersetzung'}[lang()] || 'traducción parcial')}">${v.corto}</button>`).join('');
    s.addEventListener('click', e => { const b = e.target.closest('[data-adi-lang]'); if (!b) return; e.stopPropagation(); cambiar(b.dataset.adiLang); });
    return s;
  }
  /* dos lugares: barra superior (computadora) y arriba del menú lateral (celular y tablet) */
  function pintarSelector() {
    const claves = Object.keys(IDIOMAS).join(','), l = lang();
    const lugares = [['adi-top', document.querySelector('header.top .marca'), m => m.insertBefore(crearSelector('adi-top'), m.querySelector('#btnModo'))],
      ['adi-side', document.getElementById('side'), m => m.insertBefore(crearSelector('adi-side'), m.firstChild)]];
    for (const [clase, cont, poner] of lugares) {
      if (!cont) continue;
      let s = cont.querySelector('.' + clase);
      if (s && s.dataset.claves !== claves) { s.remove(); s = null; }
      if (!s) { poner(cont); s = cont.querySelector('.' + clase); }
      s.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.adiLang === l)));
    }
  }

  /* ---------- pasadas ---------- */
  let ULT = null, listo = false;
  function pasada(completa) {
    const l = lang();
    if (l !== ULT) {
      const antes = ULT; ULT = l; completa = true;
      document.documentElement.lang = l;
      if (antes !== null) { try { window.dispatchEvent(new CustomEvent('ad:idioma', {detail: {idioma: l, antes}})); } catch (e) {} }
    }
    pintarSelector();
    if (!completa) return;
    restaurar();
    if (l !== BASE && ((FR[l] && FR[l].size) || (PAT[l] && PAT[l].length))) traducir(document.body, FR[l] || new Map());
  }
  const obs = new MutationObserver(recs => {
    const l = lang();
    if (l !== ULT) { pasada(true); return; }
    pintarSelector();
    const m = FR[l]; if (l === BASE || !m || !m.size) return;
    for (const r of recs) for (const n of r.addedNodes) if (n.isConnected) traducir(n, m);
  });
  function iniciar() { if (listo || !document.body) return; listo = true; obs.observe(document.body, {childList: true, subtree: true}); pasada(true); }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
  addEventListener('load', () => pasada(true));

  /* estilo del selector global: sobrio, mismo look que el de la portada */
  const st = document.createElement('style');
  st.textContent = '.marca .adi-top{margin-left:auto;flex:none}.marca .adi-top~.modo{margin-left:0}.adi-sel button{min-width:36px}.side .adi-side{display:none;align-self:flex-start;margin:0 0 10px 4px}@media(max-width:899px){.marca .adi-top{display:none}.marca .adi-top~.modo{margin-left:auto}.side .adi-side{display:flex}}';
  (document.head || document.documentElement).appendChild(st);

  window.ADI18N = {BASE, IDIOMAS, lang, locale, t, L, agregar, frases, patrones, registrar, cambiar, fecha, hora, numero, pct, refrescar: () => pasada(true), version: 1};

  /* =================================================================
     DICCIONARIO COMÚN (claves comun.*). Español primero, siempre.
     ================================================================= */
  agregar('es', {
    'comun.idioma': 'Idioma', 'comun.cargando': 'Cargando…', 'comun.guardar': 'Guardar', 'comun.cancelar': 'Cancelar',
    'comun.cerrar': 'Cerrar', 'comun.volver': 'Volver', 'comun.buscar': 'Buscar', 'comun.descargar': 'Descargar',
    'comun.compartir': 'Compartir', 'comun.copiar': 'Copiar', 'comun.copiado': 'Copiado', 'comun.editar': 'Editar',
    'comun.eliminar': 'Eliminar', 'comun.ver_mas': 'Ver más', 'comun.ver_menos': 'Ver menos', 'comun.siguiente': 'Siguiente',
    'comun.anterior': 'Anterior', 'comun.inicio': 'Inicio', 'comun.ayuda': 'Ayuda', 'comun.perfil': 'Perfil',
    'comun.sin_datos': 'Sin datos', 'comun.dato_real': 'Dato real', 'comun.estimado': 'Estimado', 'comun.prototipo': 'Prototipo',
    'comun.ejemplo_ficticio': 'Ejemplo ficticio', 'comun.borrador': 'Borrador', 'comun.fuente': 'Fuente', 'comun.periodo': 'Período',
    'comun.muestra': 'Muestra', 'comun.actualizado': 'Actualizado', 'comun.limitaciones': 'Limitaciones', 'comun.partidos': 'Partidos',
    'comun.equipos': 'Equipos', 'comun.jugadores': 'Jugadores', 'comun.selecciones': 'Selecciones', 'comun.ligas': 'Ligas',
    'comun.local': 'Local', 'comun.visitante': 'Visitante', 'comun.empate': 'Empate', 'comun.goles': 'Goles',
    'comun.no_prediccion': 'Estadística descriptiva del pasado, no es una predicción.',
    'comun.traduccion_parcial': 'Traducción en curso: algunas secciones siguen en español.',
    'producto.analytic': 'AD Analytics', 'producto.tactical': 'AD Tactical', 'producto.creator': 'AD Creator Studio'
  });
  agregar('en', {
    'comun.idioma': 'Language', 'comun.cargando': 'Loading…', 'comun.guardar': 'Save', 'comun.cancelar': 'Cancel',
    'comun.cerrar': 'Close', 'comun.volver': 'Back', 'comun.buscar': 'Search', 'comun.descargar': 'Download',
    'comun.compartir': 'Share', 'comun.copiar': 'Copy', 'comun.copiado': 'Copied', 'comun.editar': 'Edit',
    'comun.eliminar': 'Delete', 'comun.ver_mas': 'Show more', 'comun.ver_menos': 'Show less', 'comun.siguiente': 'Next',
    'comun.anterior': 'Previous', 'comun.inicio': 'Home', 'comun.ayuda': 'Help', 'comun.perfil': 'Profile',
    'comun.sin_datos': 'No data', 'comun.dato_real': 'Real data', 'comun.estimado': 'Estimate', 'comun.prototipo': 'Prototype',
    'comun.ejemplo_ficticio': 'Fictional example', 'comun.borrador': 'Draft', 'comun.fuente': 'Source', 'comun.periodo': 'Period',
    'comun.muestra': 'Sample', 'comun.actualizado': 'Updated', 'comun.limitaciones': 'Limitations', 'comun.partidos': 'Matches',
    'comun.equipos': 'Teams', 'comun.jugadores': 'Players', 'comun.selecciones': 'National teams', 'comun.ligas': 'Leagues',
    'comun.local': 'Home', 'comun.visitante': 'Away', 'comun.empate': 'Draw', 'comun.goles': 'Goals',
    'comun.no_prediccion': 'Descriptive statistics of the past, not a prediction.',
    'comun.traduccion_parcial': 'Translation in progress: some sections are still in Spanish.'
  });

  /* =================================================================
     FRASES EN INGLÉS · migración por etapas (texto español exacto -> inglés)
     Etapa 1 (2026-12-02): barra superior, menús de Analytic, pestañas del partido, menú de Creator Studio.
     ================================================================= */
  frases('en', {
    /* barra superior y accesibilidad */
    'Abrir menú': 'Open menu', 'Perfil y configuración': 'Profile and settings', 'Menú principal': 'Main menu',
    'Navegación': 'Navigation', 'Accesos rápidos': 'Quick links', 'Secciones': 'Sections', 'AnalyticData, inicio': 'AnalyticData, home',
    'Modo:': 'Mode:', 'datos reales': 'real data', 'DEMOSTRACIÓN': 'DEMO', 'Modo: datos reales': 'Mode: real data',
    'Cargando partidos reales…': 'Loading real matches…', 'Ir a la jugada': 'Go to my picks', 'Ver paneles': 'View panels',
    /* menú de Analytic (superior, lateral y barra del celular) */
    'Inicio': 'Home', 'Partidos': 'Matches', 'Simulador': 'Simulator', 'Estadísticas': 'Statistics', 'Mis análisis': 'My analyses',
    'Buscar': 'Search', 'Calendario': 'Calendar', 'Ligas y países': 'Leagues and countries', 'Selecciones': 'National teams',
    'Analizar partido': 'Analyse a match', 'Simulador histórico': 'Historical simulator', 'Desafío del finde': 'Weekend challenge',
    'Mi rendimiento': 'My performance', 'Mercados': 'Markets', 'Perfil y ajustes': 'Profile and settings', 'Suscripciones': 'Subscriptions',
    'Ayuda': 'Help', 'Ligas': 'Leagues',
    'Plan actual: Gratis': 'Current plan: Free',
    'Prototipo: todas las funciones están habilitadas. Todavía no hay planes pagos ni cobros.': 'Prototype: every feature is enabled. There are no paid plans or charges yet.',
    /* pestañas de la ficha del partido */
    'Resumen': 'Summary', 'Comparativa': 'Comparison', 'Forma reciente': 'Recent form', 'Clasificación': 'Standings',
    'Historial H2H': 'Head-to-head', 'Probabilidades': 'Probabilities', 'Mercado': 'Market', 'Análisis histórico': 'Historical analysis',
    'En vivo': 'Live',
    /* menú de AD Creator Studio */
    'Inicio de Creator Studio': 'Creator Studio home', 'Nuevo proyecto': 'New project', 'Mis proyectos': 'My projects',
    'Editor de video': 'Video editor', 'Partidos y datos': 'Matches and data', 'Post-partido Champions': 'Champions post-match',
    'Plantillas': 'Templates', 'Marca e identidad': 'Brand and identity', 'Exportaciones': 'Exports', 'Estado del módulo': 'Module status',
    'Reconstrucciones 3D': '3D reconstructions', 'Asistente editorial IA': 'AI editorial assistant', 'Planes y créditos': 'Plans and credits',
    /* inicio de Analytic: portada interna y arquitectura */
    'Analiza': 'Analyse', 'Simula': 'Simulate', 'Evalúa': 'Evaluate', 'Mejora': 'Improve',
    'Estadísticas reales, simulaciones históricas y análisis de rendimiento para tomar mejores decisiones. No es una casa de apuestas y no garantiza resultados.': 'Real statistics, historical simulations and performance analysis to make better decisions. It is not a bookmaker and does not guarantee results.',
    'Estadísticas históricas y en vivo': 'Historical and live statistics', 'Histórico activo · en vivo pendiente': 'History active · live pending',
    'Noticias, calendario y disponibilidad': 'News, calendar and availability', 'Calendario activo · noticias pendientes': 'Calendar active · news pending',
    'Consenso de cuotas de mercado': 'Market odds consensus', 'Esperando proveedor de cuotas': 'Waiting for an odds provider',
    'Modelos propios de análisis': 'In-house analysis models', 'Modelo estadístico A activo': 'Statistical model A active',
    'Validación y aprendizaje': 'Validation and learning', 'Calibración y backtesting activos': 'Calibration and backtesting active',
    'Analistas, ROI y rankings': 'Analysts, ROI and rankings', 'Rendimiento personal · rankings pendientes': 'Personal performance · rankings pending',
    'Análisis integral, verificable y actualizado': 'Comprehensive, verifiable and up-to-date analysis',
    /* rótulos comunes */
    'Sin datos': 'No data', 'Dato real': 'Real data', 'Borrador': 'Draft', 'Verificado': 'Verified', 'Prototipo': 'Prototype',
    'Cerrar': 'Close', 'Volver': 'Back', 'Guardar': 'Save', 'Cancelar': 'Cancel', 'Descargar': 'Download', 'Ver más': 'Show more'
  });
})();
