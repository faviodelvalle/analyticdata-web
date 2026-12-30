/* MONITOR EN VIVO · AD Analytics (19-dic-2026)
   Orden de FAVIO (19-dic, 10:51-11:01 ART): tomar la referencia L1 como referencia principal de calidad visual y ser su competencia
   directa en vivo. ZIP Maestro V2 Global: UI02/UI23 (países y banderas), UI03-UI08 (monitor, actividad, estadísticas, estado,
   vistas, filtros), UI17-UI18 (colores y eventos). Se toman las FUNCIONES (muchos partidos a la vez, filtro por país con
   bandera, vistas, ataque por minuto, estadísticas, eventos, favoritos); el diseño, los textos, el gráfico y el cálculo son
   propios. No se copia nada de la referencia L1.

   Datos (todos propios o licenciados):
   - vivo_af (Supabase, función vivo-apif cada 1 minuto): minuto, marcador, eventos y estadísticas de API-Football Pro.
   - vivo_af_hist: una foto de estadísticas por minuto (lotes de 20 partidos por consulta, PR 21).
   - data/paises.json y data/ligas_catalogo.json: catálogo de API-Football (/countries, /leagues). Banderas con la URL del proveedor.
   Índice AD de Ataque (IA v0, el mismo de herramientas/validar_indice_ataque.py): por minuto,
     3·Δal arco + 1,5·Δremates en el área (no al arco) + 1·Δotros remates + 1·Δcórners + 10·ΔxG.
   Cada diferencia entre dos fotos se reparte entre los minutos del tramo; un tramo de más de 10 minutos es un hueco
   (no se inventa actividad); un contador que baja (corrección del proveedor) cuenta 0. Es un índice DESCRIPTIVO:
   todavía no se usa para anticipar goles (regla: recién si gana a los remates con 200 partidos o más).
   Null ≠ 0: un partido sin estadísticas del proveedor dice "sin estadísticas", nunca muestra ceros.
   Ruta: #envivo (la lista). #envivo-<id> sigue siendo el Live Match Center. #envivo-clasica = la lista anterior. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V) return;
  const esc = A.esc || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));
  const lang = () => (window.ADI18N && window.ADI18N.lang && window.ADI18N.lang()) || 'es';
  const T = (es, en, de) => (lang() === 'en' ? en : lang() === 'de' && de != null ? de : es);   // de opcional: lo demás lo traduce i18n-de-envivo.js
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 0) => Number(x).toLocaleString(loc(), {maximumFractionDigits: d, minimumFractionDigits: d});
  const hora = (t) => new Date(t).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const zona = () => { try { const z = new Intl.DateTimeFormat(loc(), {timeZoneName: 'short'}).formatToParts(new Date()).find((x) => x.type === 'timeZoneName'); return z ? z.value : ''; } catch (e) { return ''; } };   // V6 CH-039: hora con zona
  const VIVO = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP']);
  const FIN = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);

  /* ---------- preferencias (solo en este dispositivo) ---------- */
  const LS = 'ad_monitor';
  const UI = Object.assign({vista: 'tarjetas', pais: '', soloFav: false, soloStats: false, orden: 'liga', foco: null, fav: []}, (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })());
  /* Ajustes y alertas (informe de la referencia L1, paneles 3 y 4): mismo orden de opciones, diseño propio. */
  const AJ0 = {col: 'az-na', cl: '#638BFF', cv: '#E9A64C', estilo: 'sup', ev: {gol: true, roja: true, amarilla: false, penal: false, corner: false}, carril: true, total: false};
  const AL0 = {on: false, soloFav: false, soloFiltro: false, gol: true, roja: true, ataque: true, sonido: false};
  const ajustesBase = () => { UI.aj = Object.assign({}, AJ0, UI.aj || {}); UI.aj.ev = Object.assign({}, AJ0.ev, (UI.aj && UI.aj.ev) || {}); UI.al = Object.assign({}, AL0, UI.al || {});
    if (!UI.aj.v21) { if (UI.aj.estilo === 'barras') UI.aj.estilo = 'curva'; UI.aj.v21 = 1; }
    if (!UI.aj.v22) { UI.aj.estilo = 'sup'; UI.aj.v22 = 1; } };   // 21-dic: primero la curva y, a la tarde (PC de FAVIO), el superpuesto pasa a ser el de entrada, una sola vez; después manda lo que elija cada uno
  ajustesBase();
  const COLORES = [['az-na', ['Azul / ámbar', 'Blue / amber'], '#638BFF', '#E9A64C'], ['az-ro', ['Azul / rojo', 'Blue / red'], '#4C8DFF', '#FF5A6A'], ['ve-ro', ['Verde / rojo', 'Green / red'], '#2EE6A6', '#FF5A6A'],
    ['ci-ro', ['Cian / rosa', 'Cyan / pink'], '#22D3EE', '#F472B6'], ['bl-ro', ['Blanco / rojo', 'White / red'], '#E5E7EB', '#FF5A6A'], ['per', ['Personalizado', 'Custom'], null, null]];
  const HEX = /^#[0-9a-f]{6}$/i;
  const colores = () => { const c = COLORES.find((x) => x[0] === UI.aj.col) || COLORES[0]; return c[0] === 'per' ? [HEX.test(UI.aj.cl) ? UI.aj.cl : AJ0.cl, HEX.test(UI.aj.cv) ? UI.aj.cv : AJ0.cv] : [c[2], c[3]]; };
  /* Filtros con reglas (V6 CH-025, informe L1-2/L1-3): se cumplen TODAS (Y). Si una regla pide un dato que el partido
     no tiene, el partido no pasa (null no es 0). Accesos rápidos propios y filtros guardados con nombre, en este dispositivo. */
  const FR0 = {min: null, max: null, marc: '', dif: null, ata: null, vol: null, rem: null, arco: null, co: null, pos: null, rojas: ''};
  UI.fr = Object.assign({}, FR0, UI.fr || {}); UI.frG = Array.isArray(UI.frG) ? UI.frG : [];
  const PRESETS = [['abierto', ['Partido abierto', 'Open game'], {rem: 16, arco: 5}], ['dominio', ['Dominio claro', 'Clear control'], {ata: 70, vol: 5}],
    ['empate', ['Empate con ataque', 'Draw with attack'], {marc: 'empate', min: 55, rem: 14}], ['final', ['Final caliente', 'Hot finish'], {min: 75, dif: 1, vol: 4}]];
  /* 28-dic (referencia L1 en PC como piso, diseño propio): fila de filtros rápidos siempre a la vista, cada uno con cuántos partidos en juego lo cumplen ahora */
  const RAPIDOS = [['pos65', '%', ['65 % posesión', '65% possession', '65 % Ballbesitz'], {pos: 65}], ['arco10', '◎', ['10+ al arco', '10+ on target', '10+ aufs Tor'], {arco: 10}],
    ['co8', '⚑', ['8+ córners', '8+ corners', '8+ Ecken'], {co: 8}], ['rem20', '↗', ['20+ remates', '20+ shots', '20+ Schüsse'], {rem: 20}], ['ata70', '▲', ['Ataque fuerte', 'Strong attack', 'Starker Angriff'], {ata: 70, vol: 5}],
    ['fin75', '⏱', ["Desde el 75'", "From 75'", "Ab der 75."], {min: 75}], ['emp', '=', ['Empate', 'Draw', 'Unentschieden'], {marc: 'empate'}], ['roja', '▮', ['Con expulsados', 'With red cards', 'Mit Platzverweis'], {rojas: 'con'}]]
    .concat(PRESETS.map(([k, t, r]) => [k, '⚡', [t[0], t[1], null], r]));
  const FAV = new Set(UI.fav || []);
  const POS = new Set();   // terminados abiertos (por sesión)
  const TAB = new Map();   // id -> 'ataque' | 'stats' | 'eventos' (por sesión)
  /* P1 de la auditoría: la pestaña de cada partido y la posición de la lista sobreviven a recargar la página en la misma sesión */
  const SS = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || 'null'); sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  for (const [k, v] of Object.entries(SS('ad_mo_tab') || {})) TAB.set(Number(k), v);
  let yPend = (() => { const o = SS('ad_mo_y'); return o && o.h === location.hash && o.y > 0 ? o.y : 0; })();
  let tY = 0; addEventListener('scroll', () => { if (tY) return; tY = setTimeout(() => { tY = 0; if (enMonitor() && !yPend) SS('ad_mo_y', {h: location.hash, y: Math.round(scrollY)}); }, 300); }, {passive: true});
  let Q = '';
  const guardar = () => { UI.fav = [...FAV]; try { localStorage.setItem(LS, JSON.stringify(UI)); } catch (e) { /* privado o lleno */ } };

  /* ---------- catálogo de países y ligas ---------- */
  let PA = null, LG = null;
  fetch('data/paises.json').then((r) => (r.ok ? r.json() : null)).then((d) => { PA = (d && d.paises) || {}; repintar(); }).catch(() => { PA = {}; });
  fetch('data/ligas_catalogo.json').then((r) => (r.ok ? r.json() : null)).then((d) => { LG = (d && d.ligas) || {}; repintar(); }).catch(() => { LG = {}; });
  const ESPECIAL = {'GB-ENG': ['Inglaterra', 'England'], 'GB-SCT': ['Escocia', 'Scotland'], 'GB-WLS': ['Gales', 'Wales'], 'GB-NIR': ['Irlanda del Norte', 'Northern Ireland']};
  let DN = null;
  const nombrePais = (n) => {
    if (!n) return T('Sin país', 'No country');
    if (n === 'World') return T('Internacional', 'International');
    const c = PA && PA[n] && PA[n].c;
    if (c && ESPECIAL[c]) return T(ESPECIAL[c][0], ESPECIAL[c][1]);
    if (c && /^[A-Z]{2}$/.test(c)) { try { DN = DN && DN.l === lang() ? DN : {l: lang(), f: new Intl.DisplayNames([loc()], {type: 'region'})}; return DN.f.of(c) || n; } catch (e) { /* navegador viejo */ } }
    return (A.paisES && A.paisES(n)) || n.replace(/-/g, ' ');
  };
  /* bandera: URL que devuelve el proveedor; si falla, código o globo + el nombre siempre visible (UI23) */
  const bandera = (n) => {
    const f = PA && PA[n] && PA[n].f;
    if (n === 'World' || !n) return '<span class="mo-fl mo-gl" aria-hidden="true">◍</span>';
    return f && /^https:\/\/media\.api-sports\.io\//.test(f) ? `<img class="mo-fl" src="${esc(f)}" alt="" width="24" height="16" loading="lazy" onerror="this.outerHTML='<span class=&quot;mo-fl mo-cd&quot; aria-hidden=&quot;true&quot;>${esc(((PA[n] && PA[n].c) || n).split('-').pop().slice(0, 3))}</span>'">` : `<span class="mo-fl mo-cd" aria-hidden="true">${esc(((PA && PA[n] && PA[n].c) || n).split('-').pop().slice(0, 3))}</span>`;
  };
  A.moPais = {bandera: (n) => bandera(n), nombre: (n) => nombrePais(n), listo: () => !!PA};   // lo reusa prepartido.js
  const liga = (id) => {
    const lh = A.ligasHoy && A.ligasHoy(), L = lh && lh.L && lh.L.get(Number(id));
    const c = LG && LG[String(id)];
    return {n: (L && L.n) || (c && c[0]) || T('Competición', 'Competition') + ' ' + id, pais: (L && L.pais) || (c && c[1]) || '', logo: (L && L.logo) || `https://media.api-sports.io/football/leagues/${Number(id)}.png`, nivel: (L && L.nivel) || 9};
  };
  const LOGO = (n) => (Number.isInteger(n) && n > 0 ? `https://media.api-sports.io/football/teams/${n}.png` : null);
  const escudo = (id) => {
    const f = R.get(Number(id)); if (f && Array.isArray(f.eq) && f.eq.length === 2) return [LOGO(f.eq[0]), LOGO(f.eq[1])];
    const lh = A.ligasHoy && A.ligasHoy(); const p = lh && lh.partidos && lh.partidos.find((q) => q.id === Number(id)); return p ? [p.l[2], p.v[2]] : [null, null];
  };

  /* ---------- datos en vivo ---------- */
  const R = new Map();          // id -> fila de vivo_af
  const H = new Map();          // id -> Map(minuto -> stats)
  const MOVIL = () => !!(window.matchMedia && matchMedia('(max-width: 767px)').matches);
  const HT = new Map();         // id -> Map(minuto -> hora en que se guardó la foto) · V9: hora del dato, no del dibujo
  let leido = 0, histT = '', pend = false, falla = false, sinEq = false;
  function leer() {
    const cfg = window.AD_CUENTAS_CONFIG; if (!cfg || !cfg.url || pend) return;
    pend = true;
    const desde = new Date(Date.now() - 4 * 3600e3).toISOString(), hasta = new Date(Date.now() + 3 * 3600e3).toISOString();
    const sel = 'id,liga,estado,minuto,extra,inicio,l,v,gl,gv,hl,hv,rojas_l,rojas_v,ev,stats,stats_hora,actualizado';
    const url = (cols) => `${cfg.url}/rest/v1/vivo_af?select=${cols}&inicio=gte.${encodeURIComponent(desde)}&inicio=lte.${encodeURIComponent(hasta)}&limit=1000`;
    // 'eq' (ids de los equipos, SQL 015) es opcional: si la columna todavía no existe, se lee sin ella
    fetch(url(sinEq ? sel : sel + ',eq'), {headers: {apikey: cfg.clave}})
      .then((r) => (r.ok ? r.json() : !sinEq && r.status === 400 ? ((sinEq = true), fetch(url(sel), {headers: {apikey: cfg.clave}}).then((r2) => (r2.ok ? r2.json() : Promise.reject(r2.status)))) : Promise.reject(r.status)))
      .then((filas) => {
        falla = false; leido = Date.now();
        for (const f of filas) { alertasDe(R.get(Number(f.id)), f); R.set(Number(f.id), f); }
        const ids = filas.filter((f) => (VIVO.has(f.estado) || (FIN.has(f.estado) && Date.now() - Date.parse(f.inicio) < 3 * 3600e3)) && Array.isArray(f.stats) && f.stats.length).map((f) => f.id);
        if (!ids.length) return null;
        const desdeT = histT || new Date(Date.now() - 4 * 3600e3).toISOString();
        return fetch(`${cfg.url}/rest/v1/vivo_af_hist?select=id,minuto,stats,t&id=in.(${ids.join(',')})&t=gt.${encodeURIComponent(desdeT)}&order=t&limit=5000`, {headers: {apikey: cfg.clave}})
          .then((r) => (r.ok ? r.json() : []))
          .then((hs) => { for (const h of hs) { if (!H.has(h.id)) H.set(h.id, new Map()); H.get(h.id).set(h.minuto, h.stats); if (!HT.has(h.id)) HT.set(h.id, new Map()); HT.get(h.id).set(h.minuto, h.t); if (h.t > histT) histT = h.t; } });
      })
      .catch(() => { falla = true; })
      .finally(() => { pend = false; alertasAtaque(); repintar(); });
  }
  /* ---------- alertas dentro de la página (L4-1): solo mientras el En vivo está abierto; opt-in; sonido apagado por defecto ---------- */
  const ALTO = new Set();
  let audio = null;
  const alertaVale = (f) => UI.al.on && VIVO.has(f.estado) && (!UI.al.soloFav || FAV.has(Number(f.id))) && (!UI.al.soloFiltro || ((!UI.pais || liga(f.liga).pais === UI.pais) && (!UI.soloStats || tieneStats(f)) && cumple(f)));
  function alertasDe(prev, f) {
    if (!prev || !alertaVale(f)) return;
    const g0 = (prev.gl || 0) + (prev.gv || 0), g1 = (f.gl || 0) + (f.gv || 0);
    const marc = `${f.gl ?? 0}-${f.gv ?? 0}`;
    if (UI.al.gol && g1 > g0) avisar('gol', T(`Gol: ${f.l} ${f.gl ?? 0}-${f.gv ?? 0} ${f.v}`, `Goal: ${f.l} ${f.gl ?? 0}-${f.gv ?? 0} ${f.v}`), f, ['gol', f.id, marc]);
    // V9 CH-060/061: un gol que el proveedor saca es una corrección visible, con su propio aviso (no se borra en silencio)
    if (UI.al.gol && g1 < g0) avisar('corr', T(`Corrección del marcador: ${f.l} ${marc} ${f.v}`, `Score corrected: ${f.l} ${marc} ${f.v}`), f, ['corr', f.id, marc]);
    const r0 = (prev.rojas_l || 0) + (prev.rojas_v || 0), r1 = (f.rojas_l || 0) + (f.rojas_v || 0);
    if (UI.al.roja && r1 > r0) avisar('roja', T(`Roja en ${f.l} – ${f.v}`, `Red card in ${f.l} – ${f.v}`), f, ['roja', f.id, `${f.rojas_l || 0}-${f.rojas_v || 0}`]);
  }
  function alertasAtaque() {
    if (!UI.al.on || !UI.al.ataque) return;
    for (const f of R.values()) {
      const ix = indice(f.id); if (!ix || !ix.p10 || !alertaVale(f)) continue;
      const k = ix.p10[0] >= ix.p10[1] ? 0 : 1, p = ix.p10[k], clave = `${f.id}-${k}`;
      if (p > 75 && ix.nivel >= 4 && !ALTO.has(clave)) { ALTO.add(clave); avisar('ataque', T(`Ataque AD ${p} % de ${k ? f.v : f.l} (${f.l} – ${f.v}, ${f.minuto ?? '?'}')`, `AD attack ${p}% for ${k ? f.v : f.l} (${f.l} – ${f.v}, ${f.minuto ?? '?'}')`), f); }
      else if (p < 60) ALTO.delete(clave);
    }
  }
  /* V11 CH-1110 / cambio 13: centro de avisos con campana, contador e historial que se guarda en este dispositivo (50 últimos),
     y silencio por partido. Los avisos son solo deportivos e informativos, opt-in. */
  const HK = 'ad_avisos_hist';
  let AVISOS; try { AVISOS = JSON.parse(localStorage.getItem(HK) || '[]'); if (!Array.isArray(AVISOS)) AVISOS = []; } catch (e) { AVISOS = []; }
  const guardarAvisos = () => { try { localStorage.setItem(HK, JSON.stringify(AVISOS.slice(-50))); } catch (e) { /* sin almacenamiento */ } };
  const sinLeer = () => AVISOS.filter((a) => !a.leido).length;
  const silenciado = (id) => Array.isArray(UI.mute) && UI.mute.includes(Number(id));
  function campana() {
    const n = sinLeer();
    return `<button type="button" class="mo-cam" data-mo-cam="1" aria-expanded="${!!UI.camAbierta}" aria-controls="moCam" aria-label="${esc(T(`Avisos: ${n} sin leer`, `Alerts: ${n} unread`))}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>${n ? `<b>${n > 9 ? '9+' : n}</b>` : ''}</button>`;
  }
  function panelCampana() {
    if (!UI.camAbierta) return '';
    const L = [...AVISOS].reverse();
    return `<section class="mo-cmp" id="moCam" aria-label="${esc(T('Centro de avisos', 'Alerts centre'))}"><header><h2>${T('Avisos', 'Alerts')}</h2>${UI.al.on ? `<span class="mo-sd ok"><i aria-hidden="true"></i>${T('Encendidos', 'On')}</span>` : `<button type="button" class="mo-lk" data-mo-al="on">${T('Encender avisos', 'Turn alerts on')}</button>`}</header>
      ${L.length ? `<ol>${L.map((a) => `<li class="${a.leido && !(UI.camVisto || []).includes(a.t) ? '' : 'nuevo'} ${esc(a.tipo)}"><time>${hora(a.t)}</time><a href="#envivo" data-mo-foco="${Number(a.id)}">${esc(a.txt)}</a><button type="button" class="mo-lk" data-mo-mute="${Number(a.id)}" aria-pressed="${silenciado(a.id)}">${silenciado(a.id) ? T('Silenciado', 'Muted') : T('Silenciar partido', 'Mute match')}</button></li>`).join('')}</ol>
        <p class="mo-cmp-a"><button type="button" class="mo-lk" data-mo-camleido="1">${T('Marcar todo como leído', 'Mark all as read')}</button><button type="button" class="mo-lk" data-mo-camborrar="1">${T('Borrar historial', 'Clear history')}</button></p>`
        : `<p class="mo-nd">${T('Todavía no hay avisos. Se encienden en Ajustes › Alertas: goles, rojas y ataque fuerte, solo mientras esta página está abierta.', 'No alerts yet. Turn them on in Settings › Alerts: goals, red cards and strong attack, only while this page is open.')}</p>`}</section>`;
  }
  /* V9 CH-061: cada aviso tiene una clave estable (regla, versión, partido, evento); la misma clave no se repite en la sesión,
     aunque la página vuelva a leer los mismos datos o se recargue. */
  const VISTOS_K = 'ad_avisos_vistos';
  let VISTOS; try { VISTOS = new Set(JSON.parse(sessionStorage.getItem(VISTOS_K) || '[]')); } catch (e) { VISTOS = new Set(); }
  function avisar(tipo, txt, f, ev) {
    if (ev && A.obs && A.flags && A.flags.v9) {
      const k = A.obs.claveAviso(ev[0], 'v1', ev[1], ev[2], 0);
      if (VISTOS.has(k)) return;
      VISTOS.add(k); try { sessionStorage.setItem(VISTOS_K, JSON.stringify([...VISTOS].slice(-300))); } catch (e) { /* sin almacenamiento */ }
    }
    if (silenciado(f.id)) return;
    AVISOS.push({tipo, txt, id: f.id, t: Date.now(), leido: false}); guardarAvisos();
    const cb = document.querySelector('.mo-cam'); if (cb) cb.outerHTML = campana();
    let box = document.getElementById('moAlertas');
    if (!box) { box = document.createElement('div'); box.id = 'moAlertas'; box.className = 'mo-al'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const el = document.createElement('div'); el.className = `mo-al-i ${tipo}`;
    const a = document.createElement('a'); a.href = '#envivo'; a.textContent = txt; a.addEventListener('click', () => { UI.foco = Number(f.id); UI.vista = 'enfoque'; guardar(); });
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', T('Cerrar aviso', 'Close alert')); x.addEventListener('click', () => el.remove());
    el.append(a, x); box.prepend(el); while (box.children.length > 4) box.lastChild.remove();
    setTimeout(() => el.remove(), 15000);
    if (UI.al.sonido && audio) { try { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = tipo === 'gol' ? 880 : 620; g.gain.value = 0.06; o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.18); } catch (e) { /* sin audio */ } }
  }
  const enMonitor = () => /^#envivo$|^#envivo-(tarjetas|ancho|compacta|enfoque)?$/.test(location.hash) || location.hash === '#envivo';
  function repintar() { if (enMonitor() && !document.querySelector('#app input:focus, #app select:focus')) A.rerender(); }
  let proxima = Date.now() + 60e3;
  setInterval(() => { if (!document.hidden && enMonitor()) { proxima = Date.now() + 60e3; leer(); } }, 60e3);
  /* cuenta regresiva visible (pedido de FAVIO 19-dic: "¿por qué no se ve cada cuánto se va a actualizar?"); no repinta la página */
  setInterval(() => {
    const el = document.getElementById('moProx'); if (!el) return;
    const sg = Math.max(0, Math.round((proxima - Date.now()) / 1000));
    el.textContent = pend ? T('Actualizando…', 'Updating…') : T(`Próxima actualización en ${sg} s`, `Next update in ${sg}s`);
    const b = document.getElementById('moProxB'); if (b) b.style.width = `${(100 * (60 - Math.min(60, sg))) / 60}%`;
  }, 1000);
  window.addEventListener('hashchange', () => { if (enMonitor() && Date.now() - leido > 30e3) leer(); });

  /* ---------- Índice AD de Ataque (IA v0) ---------- */
  const PESO = {arco: 3, area: 1.5, otros: 1, corners: 1, xg: 10};
  const num = (v) => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace('%', '')); return isFinite(n) ? n : null; };
  const val = (stats, k, i) => { const x = (stats || []).find((z) => z[0] === k); return x ? num(x[i + 1]) : null; };
  function indice(id) {
    const m = H.get(Number(id)); if (!m || m.size < 2) return null;
    const fotos = [...m].sort((a, b) => a[0] - b[0]);
    const serie = [new Map(), new Map()];
    const obs = new Set();   // V6 CH-024/030: minutos con una lectura comparable (tramo de 1 o 2 minutos)
    const dom = new Map();   // capa gratis de dominio (FAVIO 19-dic): parte de los pases de cada minuto que dio el local, 0..1
    let fin = 0;
    for (let j = 1; j < fotos.length; j++) {
      const [m0, s0] = fotos[j - 1], [m1, s1] = fotos[j];
      if (m1 <= m0 || m1 - m0 > 10) continue;
      for (const i of [0, 1]) {
        const d = (k) => { const a = val(s0, k, i), b = val(s1, k, i); return a == null || b == null ? 0 : Math.max(0, b - a); };
        const arco = d('Shots on Goal'), tot = d('Total Shots'), area = Math.max(0, d('Shots insidebox') - arco), otros = Math.max(0, tot - arco - area);
        const x = (PESO.arco * arco + PESO.area * area + PESO.otros * otros + PESO.corners * d('Corner Kicks') + PESO.xg * d('expected_goals')) / (m1 - m0);
        for (let t = m0 + 1; t <= m1; t++) serie[i].set(t, x);
      }
      if (m1 - m0 <= 2) for (let t = m0 + 1; t <= m1; t++) obs.add(t);
      const pd = (i) => { const a = val(s0, 'Total passes', i), b = val(s1, 'Total passes', i); return a == null || b == null ? null : Math.max(0, b - a); };
      const p0 = pd(0), p1 = pd(1);
      if (p0 != null && p1 != null && p0 + p1 > 0) for (let t = m0 + 1; t <= m1; t++) dom.set(t, p0 / (p0 + p1));
      fin = Math.max(fin, m1);
    }
    if (!fin) return null;
    const suma = (i, a, b) => { let s = 0; for (let t = a; t <= b; t++) s += serie[i].get(t) || 0; return s; };
    const u10 = [suma(0, fin - 9, fin), suma(1, fin - 9, fin)], tot = [suma(0, 1, fin), suma(1, 1, fin)];
    const pc = (x) => (x[0] + x[1] > 0 ? [Math.round(100 * x[0] / (x[0] + x[1])), 100 - Math.round(100 * x[0] / (x[0] + x[1]))] : null);
    // cobertura de la ventana: minutos observados sobre los esperados (en los primeros 10', los que van, mínimo 5)
    const den = Math.min(10, fin); let q10 = 0; for (let t = fin - den + 1; t <= fin; t++) if (obs.has(t)) q10++;
    const okCob = fin < 10 ? den >= 5 && q10 >= den - 1 : q10 >= 8;
    return {serie, dom, fin, u10, tot, p10: pc(u10), pTot: pc(tot), nivel: u10[0] + u10[1], q10, den, okCob};
  }
  A.indiceAtaque = indice;

  /* ---------- piezas ---------- */
  const reloj = (f) => (f.estado === 'HT' ? T('Entretiempo', 'Half-time') : VIVO.has(f.estado) ? `${f.minuto ?? '?'}'${f.extra ? '+' + f.extra : ''}` : FIN.has(f.estado) ? T('Final', 'Full time') : hora(f.inicio));
  const tieneStats = (f) => Array.isArray(f.stats) && f.stats.length > 0;
  const sinCob = (f) => Array.isArray(f.stats) && f.stats.length === 0;
  const recien = (f) => !tieneStats(f) && f.estado === '1H' && (f.minuto || 0) <= 15;   // el proveedor suele mandar las primeras estadísticas entre el minuto 5 y el 15
  function eventos(f) {
    const ev = Array.isArray(f.ev) ? f.ev : [];
    const ev2 = ev.map((e) => {
      const lado = e[2] === f.l ? 0 : e[2] === f.v ? 1 : null;
      const tipo = e[3] === 'Goal' ? (e[4] === 'Missed Penalty' ? 'pfall' : e[4] === 'Own Goal' ? 'ec' : 'gol') : e[3] === 'Card' ? (/red|second/i.test(e[4] || '') ? 'roja' : 'amarilla') : e[3] === 'subst' ? 'cambio' : e[3] === 'Var' ? 'var' : 'otro';
      return {m: e[0], ex: e[1], lado, tipo, jug: e[5], det: e[4]};
    }).filter((e) => e.m != null && e.lado != null);
    // V6 CH-037: un gol que el VAR anuló (evento Var "Goal cancelled/Disallowed" del mismo equipo hasta 5' después)
    // queda marcado como anulado: no se dibuja como gol ni se cuenta. El marcador del proveedor manda.
    for (const v of ev2) if (v.tipo === 'var' && /cancel|disallow|anulad/i.test(v.det || '')) {
      const g = ev2.filter((e) => (e.tipo === 'gol' || e.tipo === 'ec') && !e.anulado && e.lado === v.lado && v.m - e.m >= 0 && v.m - e.m <= 5).pop();
      if (g) g.anulado = true;
    }
    return ev2;
  }
  const ICONO = {gol: '●', ec: '●', roja: '▮', amarilla: '▮', cambio: '⇄', var: 'VAR', pfall: '○', otro: '·'};
  const NOMBRE_EV = {anulado: ['Gol anulado (VAR)', 'Disallowed goal (VAR)'], gol: ['Gol', 'Goal'], ec: ['Gol en contra', 'Own goal'], roja: ['Roja', 'Red card'], amarilla: ['Amarilla', 'Yellow card'], cambio: ['Cambio', 'Substitution'], var: ['VAR', 'VAR'], pfall: ['Penal errado', 'Missed penalty'], otro: ['Evento', 'Event']};

  /* gráfico propio: barras divergentes por minuto (local arriba, visitante abajo) + carril de eventos aparte */
  /* V9: calidad de las fotos (huecos y correcciones), con caché por cantidad de fotos */
  const CQ = new Map();
  function calidad(id) {
    const m = H.get(Number(id)); if (!A.obs || !m || m.size < 2) return null;
    const c = CQ.get(Number(id)); if (c && c.n === m.size) return c.v;
    const v = A.obs.calidadFotos([...m].sort((a, b) => a[0] - b[0])); CQ.set(Number(id), {n: m.size, v}); return v;
  }
  /* V9 CH-058: ficha del dato. Estado del partido y frescura de cada campo por separado, con hora exacta y fuente.
     Marcador y eventos: cadencia de 1 minuto. Estadísticas: cadencia de 1 minuto con lotes (se espacian si el día viene cargado). */
  const FRES = {al_dia: ['Al día', 'Up to date'], demorado: ['Demorado', 'Delayed'], desactualizado: ['Sin actualizar', 'Not updated'], sin_dato: ['Sin dato', 'No data'], reloj_invalido: ['Hora inválida', 'Invalid time']};
  const haceTxt = (s) => (s == null ? '' : s < 60 ? T(`hace ${s} s`, `${s} s ago`) : s < 5400 ? T(`hace ${Math.round(s / 60)} min`, `${Math.round(s / 60)} min ago`) : T(`hace ${nf(s / 3600, 1)} h`, `${nf(s / 3600, 1)} h ago`));
  function campoFresco(iso) { return A.obs ? A.obs.frescuraHora(iso, Date.now(), 60) : {k: 'sin_dato', edad: null}; }
  function marcadorViejo(f) { return !!(A.flags && A.flags.v9) && VIVO.has(f.estado) && campoFresco(f.actualizado).k === 'desactualizado'; }
  function fichaDato(f) {
    if (!A.obs || !(A.flags && A.flags.v9) || !(VIVO.has(f.estado) || FIN.has(f.estado))) return '';
    const mk = campoFresco(f.actualizado), sk = sinCob(f) ? {k: 'sin_dato', edad: null} : campoFresco(f.stats_hora), cq = calidad(f.id);
    const fila = (n, r, extra) => `<li><span>${esc(n)}</span><b class="mo-fd-${r.k}">${esc(T(FRES[r.k][0], FRES[r.k][1]))}</b><small>${esc(extra)}</small></li>`;
    const hx = (iso) => (iso ? `${hora(iso)} · ${haceTxt(Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000)))}` : '—');
    const n = (H.get(Number(f.id)) || new Map()).size, viejo = marcadorViejo(f);
    return `<details class="mo-fd"${viejo ? ' open' : ''}><summary>${T('Ficha del dato', 'Data sheet')}${viejo ? ` <span class="mo-fd-desactualizado">· ${T('el marcador no se actualiza', 'score not updating')}</span>` : ''}</summary><ul>
      ${fila(T('Marcador y eventos', 'Score and events'), mk, hx(f.actualizado))}
      ${fila(T('Estadísticas', 'Stats'), sk, sinCob(f) ? T('el proveedor no las da para este partido', 'not provided for this match') : hx(f.stats_hora))}
      <li><span>${T('Fotos por minuto', 'Per-minute snapshots')}</span><b>${nf(n)}</b><small>${cq ? T(`${cq.huecos.length} huecos · ${cq.corr.length} correcciones`, `${cq.huecos.length} gaps · ${cq.corr.length} corrections`) : '—'}</small></li>
      <li><span>${T('Fuente', 'Source')}</span><b>API-Football</b><small>${T('horas de recepción en nuestro servidor, no la hora del evento', 'times received by our server, not the event time')}</small></li></ul>
      ${viejo ? `<p class="mo-fd-av">${T('No recibimos datos nuevos de este partido desde las ' + hora(f.actualizado) + '. El marcador y el minuto pueden no ser los reales; no lo damos por terminado.', 'No new data for this match since ' + hora(f.actualizado) + '. Score and minute may be outdated; we do not assume it ended.')}</p>` : ''}</details>`;
  }
  /* V9: la hora que se muestra es la del último dato que mandó el proveedor, no la de nuestra lectura ni la del dibujo */
  function provTxt() {
    let ult = 0; for (const f of R.values()) if (VIVO.has(f.estado) && f.actualizado) ult = Math.max(ult, Date.parse(f.actualizado) || 0);
    if (!ult) return `${T('Última lectura', 'Last read')}: ${hora(leido)}`;
    const k = A.obs ? A.obs.frescuraHora(new Date(ult).toISOString(), Date.now(), 60).k : 'al_dia';
    return k === 'desactualizado' ? `<b class="mo-fd-desactualizado">${T('El proveedor no manda datos nuevos desde las', 'No new provider data since')} ${hora(ult)}</b>` : `${T('Último dato del proveedor', 'Last provider data')}: ${hora(ult)} · ${T('leído', 'read')} ${hora(leido)}`;
  }
  A.monitorDato = {fichaDato, calidad, campoFresco, marcadorViejo, provTxt};

  function grafico(f, alto) {
    const ix = indice(f.id), ev = eventos(f), H2 = alto || 120, W = 600, fin = Math.max(90, (f.minuto || 0) + (f.extra || 0), ix ? ix.fin : 0);
    const x = (m) => 4 + (W - 8) * Math.min(m, fin) / fin, mid = H2 / 2 - 8, esc2 = mid - 6;
    let max = 1; if (ix) for (const i of [0, 1]) for (const v of ix.serie[i].values()) max = Math.max(max, v);
    const bw = Math.max(1.5, (W - 8) / fin - 1.2);
    let barras = '';
    const SUP = UI.aj.estilo === 'sup', y0 = H2 - 20, alt = y0 - 10;   // superpuesto: los dos equipos salen de la misma base (abajo)
    if (ix && !SUP) for (const [t, q] of ix.dom) {   // dominio: banda suave del lado del equipo con más pases en ese minuto
      const k = Math.abs(q - 0.5) * 2; if (k < 0.04) continue; const h = Math.max(1.5, esc2 * 0.55 * k);
      barras += `<rect class="dom ${q >= 0.5 ? 'l' : 'v'}" x="${(x(t) - bw).toFixed(1)}" y="${(q >= 0.5 ? mid - h : mid).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"/>`;
    }
    const CUR = {};   // minuto -> altura de la curva de cada lado, para poner los goles encima
    if (ix && UI.aj.estilo === 'curva') for (const i of [0, 1]) {   // celular (capturas de FAVIO, 21-dic): curva suave con área, local arriba y visitante abajo
      let M = null, pts = [];
      const hu = new Set(); const cq0 = A.flags && A.flags.v9 ? calidad(f.id) : null; if (cq0) for (const [a, z] of cq0.huecos) for (let t = a; t <= z; t++) hu.add(t);
      const tramo = () => { if (pts.length > 1) { let d = `M${pts[0][0].toFixed(1)},${mid} L${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} `;
        for (let j = 1; j < pts.length; j++) { const [x0, y0] = pts[j - 1], [x1, y1] = pts[j], cx = (x0 + x1) / 2; d += `C${cx.toFixed(1)},${y0.toFixed(1)} ${cx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} `; }
        barras += `<path class="cu ${i ? 'v' : 'l'}" d="${d}L${pts[pts.length - 1][0].toFixed(1)},${mid}Z"/>`; } pts = []; };
      for (let t = 1; t <= ix.fin; t++) {
        const v = hu.has(t) ? null : ix.serie[i].get(t); if (v == null) { M = null; tramo(); continue; }   // un hueco corta la curva: no se inventa el tramo
        M = M == null ? v : 0.45 * v + 0.55 * M;
        const y = i ? mid + esc2 * M / max : mid - esc2 * M / max; pts.push([x(t), y]); (CUR[t] ||= [mid, mid])[i] = y;
      }
      tramo();
    }
    if (ix && SUP) {   // FAVIO 21-dic (capturas de PC de la referencia L1): los dos equipos superpuestos sobre una sola base, con área degradada y goles encima de la línea
      const hu = new Set(); const cq0 = A.flags && A.flags.v9 ? calidad(f.id) : null; if (cq0) for (const [a, z] of cq0.huecos) for (let t = a; t <= z; t++) hu.add(t);
      const VEN = 5, mv = [new Map(), new Map()]; let mx = 0;   // ventana móvil causal de 5': promedio de los minutos CON lectura (nunca se inventa un minuto)
      for (const i of [0, 1]) for (let t = 1; t <= ix.fin; t++) {
        if (hu.has(t) || ix.serie[i].get(t) == null) continue;
        let s2 = 0, n = 0; for (let k = t - VEN + 1; k <= t; k++) { const v = hu.has(k) ? null : ix.serie[i].get(k); if (v != null) { s2 += v; n++; } }
        const v = s2 / n; mv[i].set(t, v); mx = Math.max(mx, v);
      }
      mx = mx || 1;
      for (let g = 1; g <= 3; g++) barras += `<line class="sg" x1="4" x2="${W - 4}" y1="${(y0 - alt * g / 4).toFixed(1)}" y2="${(y0 - alt * g / 4).toFixed(1)}"/>`;
      barras += `<defs>${[0, 1].map((i) => `<linearGradient id="moSg${f.id}${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sg0 ${i ? 'v' : 'l'}"/><stop offset="1" class="sg1 ${i ? 'v' : 'l'}"/></linearGradient>`).join('')}</defs>`;
      const orden = (mv[0].size && mv[1].size && [...mv[1].values()].reduce((a, b) => a + b, 0) > [...mv[0].values()].reduce((a, b) => a + b, 0)) ? [1, 0] : [0, 1];   // el que más atacó va atrás
      for (const i of orden) {
        let pts = [];
        const tramo = () => { if (pts.length > 1) { const d = pts.map((q, j) => `${j ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
          barras += `<path class="sa ${i ? 'v' : 'l'}" fill="url(#moSg${f.id}${i})" d="M${pts[0][0].toFixed(1)},${y0} L${d.slice(1)} L${pts[pts.length - 1][0].toFixed(1)},${y0}Z"/><path class="sl ${i ? 'v' : 'l'}" d="${d}"/>`; } pts = []; };
        for (let t = 1; t <= ix.fin; t++) { const v = mv[i].get(t); if (v == null) { tramo(); continue; } const y = y0 - alt * v / mx; pts.push([x(t), y]); (CUR[t] ||= [y0, y0])[i] = y; }
        tramo();
      }
    }
    if (ix && UI.aj.estilo === 'ema') for (const i of [0, 1]) {   // V6 CH-030: media móvil causal M(t)=0,5·A(t)+0,5·M(t−1), escalonada; se corta en los huecos
      let M = null, d = '';
      for (let t = 1; t <= ix.fin; t++) {
        const v = ix.serie[i].get(t); if (v == null) { M = null; continue; }
        const ini = M == null; M = ini ? v : 0.5 * v + 0.5 * M;
        const y = i ? mid + esc2 * M / max : mid - esc2 * M / max;
        d += ini ? `M${(x(t) - bw).toFixed(1)},${y.toFixed(1)} H${x(t).toFixed(1)} ` : `V${y.toFixed(1)} H${x(t).toFixed(1)} `;
      }
      if (d) barras += `<path class="ema ${i ? 'v' : 'l'}" d="${d}"/>`;
    }
    if (ix && UI.aj.estilo === 'ema') for (const i of [0, 1]) for (const [t, v] of ix.serie[i]) {   // barras tenues debajo de la media
      if (!v) continue; const h = Math.max(1.5, esc2 * v / max);
      barras += `<rect class="tenue ${i ? 'v' : 'l'}" x="${(x(t) - bw).toFixed(1)}" y="${(i ? mid : mid - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"/>`;
    }
    else if (ix && UI.aj.estilo === 'linea') for (const i of [0, 1]) {   // estilo línea: área por minuto, local arriba y visitante abajo
      const pts = []; for (let t = 1; t <= ix.fin; t++) { const v = ix.serie[i].get(t); if (v == null) { if (pts.length) { barras += area(pts, i); pts.length = 0; } continue; } pts.push([x(t), i ? mid + esc2 * v / max : mid - esc2 * v / max]); }
      if (pts.length) barras += area(pts, i);
    } else if (ix && UI.aj.estilo !== 'curva' && !SUP) for (const i of [0, 1]) for (const [t, v] of ix.serie[i]) {
      if (!v) continue; const h = Math.max(1.5, esc2 * v / max);
      barras += `<rect class="${i ? 'v' : 'l'}" x="${(x(t) - bw).toFixed(1)}" y="${(i ? mid : mid - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"/>`;
    }
    function area(pts, i) { return `<path class="ar ${i ? 'v' : 'l'}" d="M${pts[0][0].toFixed(1)},${mid} ${pts.map((q) => `L${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} L${pts[pts.length - 1][0].toFixed(1)},${mid}Z"/>`; }
    if (ix && UI.aj.total) {   // línea del total de los dos equipos (gris), opcional
      let mx = 0; const tt = []; for (let t = 1; t <= ix.fin; t++) { const a = ix.serie[0].get(t), b = ix.serie[1].get(t); if (a == null && b == null) { tt.push(null); continue; } const s2 = (a || 0) + (b || 0); tt.push([t, s2]); mx = Math.max(mx, s2); }
      if (mx > 0) { let d = '', ab = false; for (const q of tt) { if (!q) { ab = false; continue; } d += `${ab ? 'L' : 'M'}${x(q[0]).toFixed(1)},${(mid + esc2 - 2 * esc2 * q[1] / mx).toFixed(1)} `; ab = true; } barras += `<path class="tot" d="${d}"/>`; }
    }
    const EVK = (e) => (e.anulado ? false : e.tipo === 'gol' || e.tipo === 'ec' ? UI.aj.ev.gol || (UI.aj.ev.penal && e.det === 'Penalty') : e.tipo === 'roja' ? UI.aj.ev.roja : e.tipo === 'amarilla' ? UI.aj.ev.amarilla : e.tipo === 'pfall' ? UI.aj.ev.penal : false);
    const yM = UI.aj.carril ? H2 - 9 : 7;
    const marcas = ev.filter(EVK).map((e) => `<g class="ev ${e.tipo} ${e.lado ? 'v' : 'l'}"><line x1="${x(e.m + (e.ex || 0))}" x2="${x(e.m + (e.ex || 0))}" y1="${mid - esc2}" y2="${mid + esc2}"/>${e.tipo === 'roja' || e.tipo === 'amarilla' ? `<rect x="${x(e.m + (e.ex || 0)) - 3}" y="${yM - 5}" width="6" height="9" rx="1"/>` : `<circle cx="${x(e.m + (e.ex || 0))}" cy="${yM}" r="4.5"/>`}<title>${esc(T(NOMBRE_EV[e.tipo][0], NOMBRE_EV[e.tipo][1]))} ${e.m}'${e.ex ? '+' + e.ex : ''}${e.jug ? ' · ' + esc(e.jug) : ''}</title></g>`).join('');
    const sobre = UI.aj.estilo === 'curva' || SUP ? ev.filter((e) => EVK(e) && (e.tipo === 'gol' || e.tipo === 'ec')).map((e) => { const lado = e.tipo === 'ec' ? 1 - e.lado : e.lado, t = e.m + (e.ex || 0), c = CUR[Math.min(t, ix ? ix.fin : t)];
      const y = SUP ? Math.max((c ? c[lado] : y0) - 9, 8) : c ? (lado ? Math.min(c[1] + 9, mid + esc2) : Math.max(c[0] - 9, 6)) : (lado ? mid + 9 : mid - 9);
      return `<g class="gs ${lado ? 'v' : 'l'}">${SUP ? `<circle class="bal" cx="${x(t).toFixed(1)}" cy="${y.toFixed(1)}" r="7"/><path class="balp" d="M${x(t).toFixed(1)},${(y - 2.6).toFixed(1)} l2.5,1.8 -1,2.9 h-3 l-1,-2.9z"/>` : `<circle cx="${x(t).toFixed(1)}" cy="${y.toFixed(1)}" r="6"/>`}<title>${esc(T('Gol', 'Goal') + ` ${e.m}'${e.ex ? '+' + e.ex : ''}${e.jug ? ' · ' + e.jug : ''}`)}</title></g>`; }).join('') : '';
    const cornersG = UI.aj.ev.corner && A.flags && A.flags.v9 ? cornersObs(f).map((e) => { const cx = x(e.m).toFixed(1);
      return `<g class="ev corner ${e.lado ? 'v' : 'l'}"><path d="M${cx},${yM + 4} V${yM - 5} l6,2.2 l-6,2.2"/><title>${esc(T(`Córner ${e.lado ? f.v : f.l} ${e.aprox ? '≈' : ''}${e.m}' (visto en las fotos)`, `Corner ${e.lado ? f.v : f.l} ${e.aprox ? '≈' : ''}${e.m}' (seen in snapshots)`))}</title></g>`; }).join('') : '';
    const ahora = VIVO.has(f.estado) && f.minuto ? `<line class="now" x1="${x(f.minuto)}" x2="${x(f.minuto)}" y1="2" y2="${H2 - 18}"/>` : '';
    /* V9 CH-060: los minutos sin lectura de 1 minuto se marcan como hueco (rayado) y no se unen; una cuenta que baja es una corrección */
    const cq = calidad(f.id), V9 = !!(A.flags && A.flags.v9);
    let capa = '';
    if (V9 && cq) {
      for (const [a, b] of cq.huecos) capa += `<rect class="hueco" x="${(x(a) - bw).toFixed(1)}" y="${(mid - esc2).toFixed(1)}" width="${Math.max(bw, x(b) - x(a) + bw).toFixed(1)}" height="${(2 * esc2).toFixed(1)}"><title>${esc(T(`Sin lectura minuto a minuto: ${a}'${b > a ? '–' + b + "'" : ''}`, `No minute-by-minute reading: ${a}'${b > a ? '–' + b + "'" : ''}`))}</title></rect>`;
      for (const c of cq.corr) capa += `<path class="corr" d="M${x(c.m).toFixed(1)},${(mid - esc2 - 1).toFixed(1)} l-4,-7 h8z"><title>${esc(T(`Corrección del proveedor en el ${c.m}'`, `Provider correction at ${c.m}'`))}: ${esc(c.bajo.map((z) => `${z[0]} ${z[2]}→${z[3]}`).join(', '))}</title></path>`;
    }
    const resumen = ix && ix.p10 ? T(`Ataque de los últimos 10 minutos: ${f.l} ${ix.p10[0]} %, ${f.v} ${ix.p10[1]} %.`, `Attack in the last 10 minutes: ${f.l} ${ix.p10[0]}%, ${f.v} ${ix.p10[1]}%.`) : T('Todavía no hay suficientes fotos por minuto.', 'Not enough per-minute snapshots yet.');
    return `<svg class="mo-g est-${UI.aj.estilo}" data-mo-fin="${fin}" viewBox="0 0 ${W} ${H2}" style="aspect-ratio:${W}/${H2}" preserveAspectRatio="none" role="img" aria-label="${esc(T('Índice AD de Ataque por minuto. ', 'AD Attack Index per minute. ') + resumen)}">
      <line class="eje" x1="4" x2="${W - 4}" y1="${SUP ? y0 : mid}" y2="${SUP ? y0 : mid}"/><line class="ht" x1="${x(45)}" x2="${x(45)}" y1="2" y2="${H2 - 18}"/>
      ${capa}${barras}${sobre}${ahora}${RP.has(Number(f.id)) ? `<line class="rp" data-mo-rpl="${f.id}" x1="${x(RP.get(Number(f.id)))}" x2="${x(RP.get(Number(f.id)))}" y1="2" y2="${H2 - 18}"/>` : ''}${UI.aj.carril ? `<line class="carril" x1="4" x2="${W - 4}" y1="${H2 - 9}" y2="${H2 - 9}"/>` : ''}${marcas}${cornersG}</svg>
      <div class="mo-gx">${[0, 15, 30, 45, 60, 75, 90].filter((m) => m < fin - 4).concat([fin]).map((m) => `<span style="left:${(100 * x(m) / W).toFixed(2)}%">${m}'</span>`).join('')}</div>
      <p class="mo-ley"><span><i class="a" aria-hidden="true"></i>${SUP ? T("Ataque: remates, córners y xG, promedio de los últimos 5'", "Attack: shots, corners and xG, last 5' average", "Angriff: Schüsse, Ecken und xG, Schnitt der letzten 5'") : T('Ataque: remates, córners y xG', 'Attack: shots, corners and xG')}</span>${SUP ? '' : `<span><i class="d" aria-hidden="true"></i>${T('Dominio: más pases en el minuto', 'Control: more passes that minute')}</span>`}${V9 && cq && cq.huecos.length ? `<span><i class="h" aria-hidden="true"></i>${T('Sin lectura', 'No reading')}</span>` : ''}${V9 && cq && cq.corr.length ? `<span><i class="c" aria-hidden="true"></i>${T('Corrección', 'Correction')}</span>` : ''}</p>`;
  }
  const STATS = [['Ball Possession', ['Posesión', 'Possession'], '%'], ['Total Shots', ['Remates', 'Shots']], ['Shots on Goal', ['Al arco', 'On target']], ['Shots insidebox', ['En el área', 'Inside box']], ['Corner Kicks', ['Córners', 'Corners']], ['expected_goals', ['xG', 'xG'], '', 2], ['Fouls', ['Faltas', 'Fouls']], ['Yellow Cards', ['Amarillas', 'Yellow cards']], ['Red Cards', ['Rojas', 'Red cards']], ['Offsides', ['Fuera de juego', 'Offsides']]];
  function tablaStats(f) {
    if (!tieneStats(f)) return `<p class="mo-nd">${recien(f) ? T('Recién empezó: el proveedor suele mandar las primeras estadísticas entre el minuto 5 y el 15. Mientras tanto se ven marcador y eventos.', 'Just started: the provider usually sends the first stats between minute 5 and 15. Score and events meanwhile.') : sinCob(f) ? T('El proveedor no da estadísticas de este partido. Se ven marcador y eventos.', 'The provider has no stats for this match. Score and events are shown.') : T('Esperando la primera foto de estadísticas.', 'Waiting for the first stats snapshot.')}</p>`;
    return `<div class="mo-st">${STATS.map(([k, n, u, d]) => {
      const a = val(f.stats, k, 0), b = val(f.stats, k, 1); if (a == null && b == null) return '';
      const s = (a || 0) + (b || 0), pa = s ? 100 * (a || 0) / s : 50;
      const mx = Math.max(a || 0, b || 0), wl = mx ? 100 * (a || 0) / mx : 0, wv = mx ? 100 * (b || 0) / mx : 0;   // 28-dic: barras en espejo desde el centro; el que lleva más llena su mitad
      return `<div class="mo-sr mo-srm"><b class="l${(a || 0) > (b || 0) ? ' lid' : ''}">${a == null ? '–' : nf(a, d || 0) + (u || '')}</b><span>${esc(T(n[0], n[1]))}</span><b class="v${(b || 0) > (a || 0) ? ' lid' : ''}">${b == null ? '–' : nf(b, d || 0) + (u || '')}</b><i class="mo-sm" aria-hidden="true" data-pa="${pa.toFixed(1)}"><i class="l${(a || 0) >= (b || 0) ? ' lid' : ''}" style="width:${wl.toFixed(1)}%"></i><i class="v${(b || 0) >= (a || 0) ? ' lid' : ''}" style="width:${wv.toFixed(1)}%"></i></i></div>`;
    }).join('')}</div>${posesionLinea(f)}${ventanas(f)}`;
  }
  /* 30-dic (FAVIO: «cómo sube y baja la posesión», referencia L1 como piso, diseño propio): la posesión del local en cada foto
     por minuto; arriba de la línea del 50 % domina el local y abajo el visitante. Solo fotos reales: un hueco corta la línea. */
  function posesionLinea(f) {
    /* Es la posesión ACUMULADA del partido que informa el proveedor en cada foto, no la de ese minuto solo.
       No se restan porcentajes para inventar la posesión de un tramo. Un minuto sin foto queda como hueco. */
    const m = H.get(Number(f.id)); if (!m || !m.size) return '';
    const pts = [...m].sort((a, b) => a[0] - b[0]).map(([t, st]) => [t, val(st, 'Ball Possession', 0), val(st, 'Ball Possession', 1)]).filter((q) => q[1] != null && q[2] != null);
    if (!pts.length) return '';
    const desde = pts[0][0], recop = desde > 2 ? `<p class="mo-po-r">${esc(T(`Recopilando desde el minuto ${desde}: lo anterior no se guardó y no se reconstruye.`, `Collecting since minute ${desde}: earlier data was not stored and is not rebuilt.`, `Erfasst seit Minute ${desde}: Früheres wurde nicht gespeichert und wird nicht rekonstruiert.`))}</p>` : '';
    if (pts.length < 3) return `<figure class="mo-po"><figcaption><b>${T('Posesión reportada', 'Reported possession', 'Gemeldeter Ballbesitz')}</b></figcaption><p class="mo-po-r">${esc(T(`Recopilando desde el minuto ${desde}. Hacen falta al menos 3 fotos para dibujar la línea.`, `Collecting since minute ${desde}. At least 3 snapshots are needed to draw the line.`, `Erfasst seit Minute ${desde}. Für die Linie sind mindestens 3 Aufnahmen nötig.`))}</p></figure>`;
    const sp = Math.min(50, Math.max(8, ...pts.map((q) => Math.abs(q[1] - 50))) + 2);   // escala simétrica alrededor del 50 %, ajustada a lo que se movió el partido
    const W = 600, H2 = 110, fin = Math.max(90, pts[pts.length - 1][0]), x = (t) => 4 + (W - 8) * t / fin, y = (v) => 6 + (H2 - 12) * (1 - (v - 50 + sp) / (2 * sp)), mid = y(50);
    const cl = (v) => Math.max(50 - sp, Math.min(50 + sp, v));
    let d = '', ar = '', tr = [];
    const cierra = () => { if (tr.length > 1) ar += `<path class="pa" d="M${tr[0][0].toFixed(1)},${mid.toFixed(1)} ${tr.map((q) => `L${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} L${tr[tr.length - 1][0].toFixed(1)},${mid.toFixed(1)}Z" fill="url(#moPo${f.id})"/>`; tr = []; };
    for (let j = 0; j < pts.length; j++) { const [t, a] = pts[j], q = [x(t), y(cl(a))]; const salto = j && t - pts[j - 1][0] > 1, solo = (!j || salto) && (j === pts.length - 1 || pts[j + 1][0] - t > 1); if (salto) cierra(); d += `${!j || salto ? 'M' : 'L'}${q[0].toFixed(1)},${q[1].toFixed(1)} ${solo ? 'h0.01 ' : ''}`; tr.push(q); }
    cierra();
    const vs = pts.map((q) => q[1]), ult = pts[pts.length - 1], mx = Math.max(...vs), mn = Math.min(...vs);
    const lado = (v) => (v >= 50 ? f.l : f.v), pctLado = (v) => (v >= 50 ? v : 100 - v);
    return `<figure class="mo-po"><figcaption><b>${T('Posesión reportada', 'Reported possession', 'Gemeldeter Ballbesitz')}</b><span>${T(`Al minuto ${ult[0]}`, `At minute ${ult[0]}`, `In Minute ${ult[0]}`)} <b class="${ult[1] >= 50 ? 'l' : 'v'}">${nf(pctLado(ult[1]))} % ${esc(lado(ult[1]))}</b></span></figcaption>
      <svg class="mo-pos" viewBox="0 0 ${W} ${H2}" preserveAspectRatio="none" role="img" aria-label="${esc(T(`Posesión acumulada del ${f.l} que reporta el proveedor en cada foto, desde el minuto ${desde}. Al minuto ${ult[0]}: ${ult[1]} %. Máxima ${mx} %, mínima ${mn} %. No es la posesión de cada minuto por separado. Arriba de la línea del medio domina el local; los minutos sin foto quedan en blanco.`, `${f.l} cumulative possession reported by the provider in each snapshot, since minute ${desde}. At minute ${ult[0]}: ${ult[1]}%. High ${mx}%, low ${mn}%. Not the possession of each separate minute. Above the middle line the home side dominates; minutes without a snapshot are left blank.`))}">
      <defs><linearGradient id="moPo${f.id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y(50 + sp).toFixed(1)}" x2="0" y2="${y(50 - sp).toFixed(1)}"><stop offset="0" class="po-l0"/><stop offset=".5" class="po-l1"/><stop offset=".5" class="po-v1"/><stop offset="1" class="po-v0"/></linearGradient></defs>
      <line class="po-m" x1="4" x2="${W - 4}" y1="${mid.toFixed(1)}" y2="${mid.toFixed(1)}"/><line class="po-ht" x1="${x(45).toFixed(1)}" x2="${x(45).toFixed(1)}" y1="4" y2="${H2 - 4}"/>${ar}<path class="pl" d="${d}"/></svg>
      <div class="mo-gx">${[0, 15, 30, 45, 60, 75, 90].filter((t) => t < fin - 4).concat([fin]).map((t) => `<span style="left:${(100 * x(t) / W).toFixed(2)}%">${t}'</span>`).join('')}</div>
      <p class="mo-ley"><span><i class="a" aria-hidden="true"></i>${esc(T(`Arriba: ${f.l}`, `Above: ${f.l}`))}</span><span><i class="pv" aria-hidden="true"></i>${esc(T(`Abajo: ${f.v}`, `Below: ${f.v}`))}</span><span>${T('Máx.', 'High', 'Max.')} ${nf(mx)} % · ${T('mín.', 'low', 'min.')} ${nf(mn)} % ${esc(f.l)}</span></p>
      <p class="mo-po-n">${esc(T('Es el acumulado del partido que informa el proveedor en cada foto, no la posesión de ese minuto. Un minuto sin foto queda en blanco.', 'It is the match total the provider reports in each snapshot, not the possession of that minute. A minute without a snapshot is left blank.', 'Es ist der vom Anbieter gemeldete Gesamtwert bis zu jeder Aufnahme, nicht der Ballbesitz dieser Minute. Eine Minute ohne Aufnahme bleibt leer.'))}</p>${recop}</figure>`;
  }
  /* Observatorio, módulo 1: qué pasó en los últimos 5, 10 y 15 minutos (diferencia de contadores entre dos fotos exactas).
     Sin las dos fotos, o con una corrección en el medio, se muestra "—" con el motivo; nunca un cero inventado. */
  const VK = [['Total Shots', ['Remates', 'Shots']], ['Shots on Goal', ['Al arco', 'On target']], ['Corner Kicks', ['Córners', 'Corners']]];
  const RAZON = {hueco: ['falta la foto de ese minuto', 'snapshot missing for that minute'], correccion: ['hubo una corrección', 'there was a correction'], sin_dato: ['sin dato', 'no data'], corto: ['todavía no pasaron esos minutos', 'not enough minutes yet']};
  function ventanas(f) {
    const m = H.get(Number(f.id)); if (!A.obs || !A.obs.ventana || !A.flags.v9 || !m || m.size < 2) return '';
    const fotos = [...m].sort((a, b) => a[0] - b[0]);
    const celda = (w, k, i) => { const r = A.obs.ventana(fotos, w, k, i); return r.v == null ? `<b class="nd" title="${esc(T(RAZON[r.r][0], RAZON[r.r][1]))}">—<span class="sr"> (${esc(T(RAZON[r.r][0], RAZON[r.r][1]))})</span></b>` : `<b>+${nf(r.v)}</b>`; };
    return `<section class="mo-vt" aria-label="${esc(T('Últimos minutos', 'Last minutes'))}"><h4>${T('Qué pasó en los últimos minutos', 'What happened in the last minutes')}</h4><div class="mo-vt-g">${[5, 10, 15].map((w) => `<div class="mo-vt-c"><h5>${T(`Últimos ${w}'`, `Last ${w}'`)}</h5><dl>${VK.map(([k, t]) => `<div><dd class="l">${celda(w, k, 0)}</dd><dt>${esc(T(t[0], t[1]))}</dt><dd class="v">${celda(w, k, 1)}</dd></div>`).join('')}</dl></div>`).join('')}</div>
      <p class="mo-vt-n">${T('Diferencia entre dos fotos del proveedor. "—" = no se puede calcular sin inventar.', 'Difference between two provider snapshots. "—" = cannot be computed without inventing.')}</p></section>`;
  }
  /* alternativa en texto del gráfico (accesibilidad): ataque AD por minuto de los últimos 15 minutos, con huecos */
  /* Prompt 2 (30-dic): mapa de actividad por tramos de 5 o 10 minutos. Tres filas separadas y nunca mezcladas:
     actividad ofensiva de cada equipo (la misma suma del Índice AD: remates, al arco, en el área, córners y xG) y,
     aparte, el control de la pelota (parte de los pases del tramo). Un tramo con menos de la mitad de sus minutos
     observados no se pinta: se marca "sin dato". No hay interpolación ni presión táctica, porque el proveedor no la da. */
  function mapaTramos(f) {
    const ix = indice(f.id); if (!ix || ix.fin < 5) return '';
    const w = UI.aj.tramo === 10 ? 10 : 5, nT = Math.ceil(ix.fin / w), celdas = [];
    const MX = 2;   // escala fija (Prompt 2): unidades del Índice AD por minuto; 2 o más = color pleno, igual en todos los partidos
    for (let k = 0; k < nT; k++) {
      const a = k * w + 1, b = Math.min(ix.fin, (k + 1) * w); let vis = 0, s0 = 0, s1 = 0, dn = 0, dd = 0;
      for (let t = a; t <= b; t++) { const x0 = ix.serie[0].get(t), x1 = ix.serie[1].get(t); if (x0 != null || x1 != null) { vis++; s0 += x0 || 0; s1 += x1 || 0; } const d = ix.dom.get(t); if (d != null) { dn++; dd += d; } }
      const ok = vis * 2 >= b - a + 1;
      celdas.push({a, b, ok, vis, s: [s0, s1], r: [vis ? s0 / vis : 0, vis ? s1 / vis : 0], dom: dn * 2 >= b - a + 1 ? dd / dn : null, abierto: b < (k + 1) * w});
    }
    const goles = eventos(f).filter((e) => (e.tipo === 'gol' || e.tipo === 'ec') && !e.anulado);
    const [cl, cv] = colores();
    const fila = (i, nom, col) => `<div class="mo-tm-f"><span class="mo-tm-n">${esc(nom)}</span>${celdas.map((c) => {
      if (!c.ok) return `<span class="mo-tm-c sd" title="${esc(`${c.a}'–${c.b}': ${T('sin dato', 'no data')}`)}"></span>`;
      const v = c.r[i], g = goles.filter((e) => e.m >= c.a && e.m <= c.b && (e.tipo === 'ec' ? 1 - e.lado : e.lado) === i).length;
      return `<span class="mo-tm-c" style="--c:${col};--a:${(0.12 + 0.88 * Math.min(1, v / MX)).toFixed(2)}" title="${esc(`${c.a}'–${c.b}'${c.abierto ? T(' (en curso)', ' (in progress)') : ''}: ${nf(c.s[i], 1)} u · ${nf(v, 2)} ${T('por minuto', 'per minute')} · ${c.vis}/${c.b - c.a + 1} min ${T('con foto', 'with snapshot')}`)}">${g ? `<b aria-hidden="true">${'●'.repeat(Math.min(g, 3))}</b>` : ''}</span>`;
    }).join('')}</div>`;
    const domF = celdas.some((c) => c.dom != null) ? `<div class="mo-tm-f mo-tm-d"><span class="mo-tm-n">${T('Pases', 'Passes')}</span>${celdas.map((c) => (c.dom == null ? `<span class="mo-tm-c sd"></span>` : `<span class="mo-tm-c" style="--c:${c.dom >= 0.5 ? cl : cv};--a:${(0.12 + 1.76 * Math.abs(c.dom - 0.5)).toFixed(2)}" title="${esc(`${c.a}'–${c.b}': ${Math.round(100 * c.dom)} % ${T('de los pases de', 'of passes by')} ${f.l}`)}"><small>${Math.round(100 * c.dom)}</small></span>`)).join('')}</div>` : '';
    const eje = `<div class="mo-tm-f mo-tm-e" aria-hidden="true"><span class="mo-tm-n"></span>${celdas.map((c) => `<span>${c.a - 1}'</span>`).join('')}</div>`;
    const sr = celdas.map((c) => (c.ok ? `${c.a}'–${c.b}': ${esc(f.l)} ${nf(c.s[0], 1)}, ${esc(f.v)} ${nf(c.s[1], 1)}` : `${c.a}'–${c.b}': ${T('sin dato', 'no data')}`)).join('; ');
    return `<section class="mo-tm" aria-label="${esc(T('Mapa de actividad por tramos', 'Activity map by periods'))}"><header><b>${T('Actividad por tramos', 'Activity by periods')}</b>
      <span class="mo-tm-w" role="group" aria-label="${esc(T('Largo del tramo', 'Period length'))}">${[5, 10].map((n) => `<button type="button" data-mo-tramo="${n}" aria-pressed="${w === n}">${n}'</button>`).join('')}</span></header>
      <div class="mo-tm-g" style="--n:${nT}">${fila(0, f.l, cl)}${fila(1, f.v, cv)}${domF}${eje}</div>
      <p class="sr">${sr}</p>
      <div class="mo-tm-esc" aria-hidden="true"><span>0</span><i style="--c:${cl}"></i><span>${T('≥2 por min', '≥2 per min')}</span></div>
      <small class="mo-tm-nota">${T('Escala fija para todos los partidos: Índice AD por minuto observado (remates, córners y xG; no es presión). Pases: % del local en el tramo. ● gol. Rayado = sin dato.', 'Fixed scale for every match: AD index per observed minute (shots, corners and xG; not pressure). Passes: home share. ● goal. Striped = no data.')}</small></section>`;
  }
  A.mapaTramos = mapaTramos;
  function tablaGrafico(f) {
    const ix = indice(f.id); if (!ix || !ix.fin) return '';
    const desde = Math.max(1, ix.fin - 14), filas = [];
    for (let t = ix.fin; t >= desde; t--) { const a = ix.serie[0].get(t), b = ix.serie[1].get(t); filas.push(`<tr><th scope="row">${t}'</th>${a == null && b == null ? `<td colspan="2">${T('sin lectura', 'no reading')}</td>` : `<td>${nf(a || 0, 1)}</td><td>${nf(b || 0, 1)}</td>`}</tr>`); }
    return `<details class="mo-tg2"><summary>${T('Ver el gráfico como tabla', 'View chart as a table')}</summary><table><caption class="sr">${T('Ataque AD por minuto', 'AD attack per minute')}</caption><thead><tr><th scope="col">${T('Min.', 'Min.')}</th><th scope="col">${esc(f.l)}</th><th scope="col">${esc(f.v)}</th></tr></thead><tbody>${filas.join('')}</tbody></table></details>`;
  }
  /* Córners observados: el contador "Corner Kicks" sube entre dos fotos. Si las fotos están a 1 minuto, el minuto es ese;
     si hay un salto, se marca "≈". Una cuenta que baja (corrección) no genera córners. Es un dato derivado, no un evento del proveedor. */
  function cornersObs(f) {
    const m = H.get(Number(f.id)); if (!m || m.size < 2) return [];
    const ks = [...m.keys()].sort((a, b) => a - b), out = [];
    for (let j = 1; j < ks.length; j++) for (const i of [0, 1]) {
      const a = val(m.get(ks[j - 1]), 'Corner Kicks', i), b = val(m.get(ks[j]), 'Corner Kicks', i);
      if (a == null || b == null || b <= a || b - a > 3) continue;
      for (let k = 0; k < b - a; k++) out.push({m: ks[j], ex: null, lado: i, tipo: 'corner', aprox: ks[j] - ks[j - 1] > 1, n: a + k + 1});
    }
    return out;
  }
  const ORD = (n) => `${n}.º`;
  /* Repetición (pendiente de V9/V11): un control deslizante recorre las fotos por minuto ya guardadas y muestra cómo
     estaba el partido en ese minuto: marcador según los eventos del proveedor y remates, al arco y córners de la foto.
     Si en ese minuto no hay foto, se usa la anterior y se dice cuál. No predice ni completa nada. */
  const RP = new Map();   // id -> minuto elegido
  function estadoEn(f, min) {
    const m = H.get(Number(f.id)); if (!m || m.size < 5) return null;
    const ks = [...m.keys()].sort((a, b) => a - b); let k = null; for (const t of ks) { if (t <= min) k = t; else break; }
    let gl = 0, gv = 0; for (const e of eventos(f)) if ((e.tipo === 'gol' || e.tipo === 'ec') && !e.anulado && e.m + (e.ex ? 0.01 * e.ex : 0) <= min) { const l = e.tipo === 'ec' ? 1 - e.lado : e.lado; if (l) gv++; else gl++; }
    const S2 = k == null ? null : m.get(k), v = (c, i) => { const x = S2 ? val(S2, c, i) : null; return x == null ? '—' : nf(x); };
    return {ks, foto: k, gl, gv, rem: [v('Total Shots', 0), v('Total Shots', 1)], arco: [v('Shots on Goal', 0), v('Shots on Goal', 1)], cor: [v('Corner Kicks', 0), v('Corner Kicks', 1)]};
  }
  function repDatos(f, min, e) {
    const nota = e.foto == null ? T('Sin foto hasta este minuto.', 'No snapshot up to this minute.') : e.foto === min ? T(`Foto del ${min}'.`, `Snapshot at ${min}'.`) : T(`Sin foto en el ${min}': se muestra la del ${e.foto}'.`, `No snapshot at ${min}': showing ${e.foto}'.`);
    return `<p class="mo-rp-m"><b class="l">${esc(f.l)} ${e.gl}</b><span>–</span><b class="v">${e.gv} ${esc(f.v)}</b></p>
      <dl class="mo-k3">${[[T('Remates', 'Shots'), e.rem], [T('Al arco', 'On target'), e.arco], [T('Córners', 'Corners'), e.cor]].map(([t, z]) => `<div><dd class="l">${z[0]}</dd><dt>${t}</dt><dd class="v">${z[1]}</dd></div>`).join('')}</dl>
      <p class="mo-rp-n">${nota}</p>`;
  }
  function repeticion(f) {
    const id = Number(f.id), m = H.get(id); if (!m || m.size < 5) return '';
    const ks = [...m.keys()].sort((a, b) => a - b), a = ks[0], z = ks[ks.length - 1];
    const min = Math.min(z, Math.max(a, RP.has(id) ? RP.get(id) : z)), e = estadoEn(f, min);
    return `<div class="mo-rp" data-mo-rpb="${id}"><label for="moRp${id}">${T('Repetir el partido', 'Replay the match')} <output>${min}'</output></label>
      <input type="range" id="moRp${id}" data-mo-rp="${id}" min="${a}" max="${z}" step="1" value="${min}" aria-valuetext="${esc(T(`Minuto ${min}: ${f.l} ${e.gl}, ${f.v} ${e.gv}`, `Minute ${min}: ${f.l} ${e.gl}, ${f.v} ${e.gv}`))}">
      <div class="mo-rp-d" aria-live="polite">${repDatos(f, min, e)}</div></div>`;
  }
  /* se actualiza solo el bloque y la línea del gráfico mientras se arrastra: sin volver a dibujar toda la página */
  document.addEventListener('input', (ev) => {
    const r = ev.target; if (!r || !r.dataset || !r.dataset.moRp) return;
    const id = Number(r.dataset.moRp), f = R.get(id); if (!f) return;
    const min = Number(r.value); RP.set(id, min); const e = estadoEn(f, min); if (!e) return;
    const b = r.closest('.mo-rp'); b.querySelector('output').textContent = `${min}'`; b.querySelector('.mo-rp-d').innerHTML = repDatos(f, min, e);
    r.setAttribute('aria-valuetext', T(`Minuto ${min}: ${f.l} ${e.gl}, ${f.v} ${e.gv}`, `Minute ${min}: ${f.l} ${e.gl}, ${f.v} ${e.gv}`));
    const card = r.closest('.mo-c'), svg = card && card.querySelector('.mo-g');
    if (svg) { const fin = Number(svg.dataset.moFin) || 90, X = (4 + 592 * Math.min(min, fin) / fin).toFixed(1); let l = svg.querySelector('line.rp');
      if (!l) { l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('class', 'rp'); l.setAttribute('y1', '2'); l.setAttribute('y2', String(svg.viewBox.baseVal.height - 18)); svg.appendChild(l); }
      l.setAttribute('x1', X); l.setAttribute('x2', X); }
  });
  /* Comparar dos partidos en vivo (pendiente de V11): lado a lado, con los mismos datos de cada tarjeta.
     Solo en la sesión. Ninguna fila suma ni resta partidos: cada uno con su dato o "—". */
  let CMP = (SS('ad_mo_cmp') || []).filter((x) => typeof x === 'number');
  function comparador() {
    if (!CMP.length || !leido || !R.size) return '';   // antes de la primera lectura no se descarta nada
    const fs = CMP.map((id) => R.get(id)).filter((f) => f && VIVO.has(f.estado));
    if (fs.length !== CMP.length) { CMP = fs.map((f) => f.id); SS('ad_mo_cmp', CMP); }
    if (!fs.length) return '';
    if (fs.length === 1) return `<p class="mo-cmp1" role="status">${T(`Elegiste ${fs[0].l} – ${fs[0].v}. Tocá "Comparar" en otro partido para verlos lado a lado.`, `You picked ${fs[0].l} – ${fs[0].v}. Tap "Compare" on another match to see them side by side.`)} <button type="button" class="mo-lk" data-mo-cmpx="${fs[0].id}">${T('Quitar', 'Remove')}</button></p>`;
    const v = (f, k, i, d) => { const x = val(f.stats, k, i); return x == null ? '—' : nf(x, d || 0); };
    const ata = (f) => { const ix = indice(f.id); return ix && ix.p10 && ix.okCob ? `${ix.p10[0]} – ${ix.p10[1]} %` : '—'; };
    const filas = [[T('Minuto', 'Minute'), (f) => esc(reloj(f))], [T('Marcador', 'Score'), (f) => `${f.gl ?? 0} – ${f.gv ?? 0}`], [T("Ataque AD, últimos 10'", "AD attack, last 10'"), ata],
      [T('Remates', 'Shots'), (f) => `${v(f, 'Total Shots', 0)} – ${v(f, 'Total Shots', 1)}`], [T('Al arco', 'On target'), (f) => `${v(f, 'Shots on Goal', 0)} – ${v(f, 'Shots on Goal', 1)}`],
      [T('Córners', 'Corners'), (f) => `${v(f, 'Corner Kicks', 0)} – ${v(f, 'Corner Kicks', 1)}`], ['xG', (f) => `${v(f, 'expected_goals', 0, 2)} – ${v(f, 'expected_goals', 1, 2)}`],
      [T('Posesión', 'Possession'), (f) => `${v(f, 'Ball Possession', 0)} – ${v(f, 'Ball Possession', 1)} %`.replace('— – — %', '—')], [T('Estado del dato', 'Data status'), (f) => salud(f) || '—']];
    return `<section class="mo-cmp2" aria-label="${esc(T('Comparación de dos partidos en vivo', 'Two live matches compared'))}">
      <header><h2>${T('Comparar en vivo', 'Live comparison')}</h2><button type="button" class="mo-lk" data-mo-cmpx="limpiar">${T('Cerrar', 'Close')}</button></header>
      <div class="mo-sc"><table><caption class="sr">${T('Cada celda: local – visitante de ese partido', 'Each cell: home – away for that match')}</caption>
        <thead><tr><th scope="col"><span class="sr">${T('Dato', 'Data')}</span></th>${fs.map((f) => `<th scope="col"><b class="l">${esc(f.l)}</b><span> – </span><b class="v">${esc(f.v)}</b><small>${esc(liga(f.liga).n)}</small></th>`).join('')}</tr></thead>
        <tbody>${filas.map(([t, fn]) => `<tr><th scope="row">${t}</th>${fs.map((f) => `<td>${fn(f)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="mo-cmp2-g">${fs.map((f) => `<figure><figcaption>${esc(f.l)} – ${esc(f.v)}</figcaption>${tieneStats(f) ? grafico(f, 200) : `<p class="mo-nd">${T('Sin estadísticas todavía.', 'No stats yet.')}</p>`}</figure>`).join('')}</div>
      <p class="mo-rp-n">${T('Cada partido con su propio dato del proveedor. "—" = no hay dato; nunca se completa.', 'Each match with its own provider data. "—" = no data; never filled in.')}</p></section>`;
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-mo-cmpx]'); if (!b || !b.closest('.mo')) return;
    const k = b.dataset.moCmpx;
    if (k === 'limpiar') CMP = [];
    else { const id = Number(k); CMP = CMP.includes(id) ? CMP.filter((x) => x !== id) : CMP.concat(id).slice(-2); }
    SS('ad_mo_cmp', CMP); A.rerender();
    if (CMP.length === 2) { const sct = document.querySelector('.mo-cmp2'); if (sct && sct.scrollIntoView) sct.scrollIntoView({block: 'start', behavior: 'smooth'}); }
  });
  function listaEventos(f) {
    const ev = eventos(f).filter((e) => e.tipo !== 'otro'), co = A.flags.v9 ? cornersObs(f) : [];
    if (!ev.length && !co.length) return `<p class="mo-nd">${T('Sin eventos todavía.', 'No events yet.')}</p>`;
    const todos = ev.concat(co).sort((a, b) => a.m + (a.ex || 0) / 100 - b.m - (b.ex || 0) / 100);
    let ng = 0; const cuenta = {};
    for (const e of todos) { if ((e.tipo === 'gol' || e.tipo === 'ec') && !e.anulado) e.ord = ++ng; else if (e.tipo === 'amarilla' || e.tipo === 'roja' || e.tipo === 'corner') e.ord = cuenta[e.tipo] = (cuenta[e.tipo] || 0) + 1; }
    const nom = (e) => { const k = e.anulado ? 'anulado' : e.tipo;
      if (k === 'corner') return T(`${ORD(e.ord)} córner`, `Corner ${e.ord}`);
      const base = T(NOMBRE_EV[k][0], NOMBRE_EV[k][1]);
      const fem = k === 'amarilla' || k === 'roja';
      return (e.ord && k !== 'anulado' ? T(`${e.ord}.${fem ? 'ª' : 'º'} ${base.toLowerCase()}`, `${base} ${e.ord}`) : base) + (e.jug ? ' · ' + e.jug : ''); };
    const ico = (e) => (e.tipo === 'corner' ? '⚑' : e.anulado ? '○' : ICONO[e.tipo]);
    const li = (e) => { const c = `<span class="mo-tlx"><i aria-hidden="true">${ico(e)}</i>${esc(nom(e))}</span>`, ld = e.lado ? T('visitante', 'away') : T('local', 'home');
      return `<li class="${e.lado ? 'v' : 'l'} ${e.tipo}${e.anulado ? ' anulado' : ''}"${e.tipo === 'corner' ? ` title="${esc(T('Minuto según la foto del proveedor', 'Minute from the provider snapshot'))}"` : ''}>${e.lado ? '<span></span>' : c}<b>${e.aprox ? '≈' : ''}${e.m}'${e.ex ? '+' + e.ex : ''}<span class="sr"> ${ld}</span></b>${e.lado ? c : '<span></span>'}</li>`; };
    return `<div class="mo-tlh"><span>${esc(f.l)}</span><span>${esc(f.v)}</span></div><ol class="mo-ev mo-tl">${todos.slice().reverse().map(li).join('')}</ol>${co.length ? `<p class="mo-tln">${T('⚑ Córners vistos en las fotos por minuto del proveedor; ≈ = entre dos fotos.', '⚑ Corners seen in the provider per-minute snapshots; ≈ = between two snapshots.')}</p>` : ''}`;
  }

  /* V11 (cambio 11, estadísticas compactas): tres indicadores principales; el resto en la pestaña Estadísticas. null = "—", nunca 0 */
  const CLAVE3 = [['Total Shots', ['Remates', 'Shots']], ['Shots on Goal', ['Al arco', 'On target']], ['Corner Kicks', ['Córners', 'Corners']]];
  function clave3(f) {
    if (!tieneStats(f)) return '';
    const v = (k, i) => { const x = val(f.stats, k, i); return x == null ? '—' : nf(x); };
    return `<dl class="mo-k3">${CLAVE3.map(([k, t]) => `<div><dd class="l">${v(k, 0)}</dd><dt>${esc(T(t[0], t[1]))}</dt><dd class="v">${v(k, 1)}</dd></div>`).join('')}</dl>`;
  }
  /* 28-dic (referencia L1 como piso, diseño propio): arriba del gráfico, el promedio del partido y quién ataca más ahora, en el color de ese equipo */
  function clavesGrafico(f) {
    const ix = indice(f.id); if (!ix || !ix.p10 || !ix.okCob) return '';
    const ah = ix.p10[0] >= ix.p10[1] ? 0 : 1, t = ix.pTot, ot = t ? (t[0] >= t[1] ? 0 : 1) : null, eq = (i) => (i ? f.v : f.l);
    return `<div class="mo-gk">${t ? `<span class="mo-gk-o ${ot ? 'v' : 'l'}" title="${esc(T(`Parte del ataque de todo el partido: ${f.l} ${t[0]} %, ${f.v} ${t[1]} %`, `Share of the whole match's attack: ${f.l} ${t[0]}%, ${f.v} ${t[1]}%`))}">Ø <b>${t[ot]} %</b> <small>${esc(eq(ot))}</small></span>` : ''}<span class="mo-gk-a ${ah ? 'v' : 'l'}" title="${esc(T(`Ataque de los últimos 10': ${f.l} ${ix.p10[0]} %, ${f.v} ${ix.p10[1]} %`, `Attack in the last 10': ${f.l} ${ix.p10[0]}%, ${f.v} ${ix.p10[1]}%`))}">${T('Ahora', 'Now', 'Jetzt')} <b>${ix.p10[ah]} %</b> <small>${esc(eq(ah))}</small></span></div>`;
  }
  function barraAtaque(f) {
    const ix = indice(f.id);
    if (ix && ix.fin && !ix.okCob) return `<div class="mo-ab nd"><span>${T(`Datos incompletos: ${ix.q10} de ${ix.den} minutos con lectura`, `Incomplete data: ${ix.q10} of ${ix.den} minutes read`)}</span></div>`;
    if (ix && ix.fin && !ix.p10) return `<div class="mo-ab nd"><span>${T(`Sin actividad observada en los últimos ${ix.den} minutos (${ix.q10}/${ix.den} leídos)`, `No activity observed in the last ${ix.den} minutes (${ix.q10}/${ix.den} read)`)}</span></div>`;
    if (!ix || !ix.p10) return `<div class="mo-ab nd"><span>${tieneStats(f) ? T('Índice de ataque: juntando fotos…', 'Attack index: collecting snapshots…') : recien(f) ? T('Recién empezó: estadísticas en unos minutos', 'Just started: stats in a few minutes') : sinCob(f) ? T('Sin estadísticas del proveedor', 'No provider stats') : T('Esperando estadísticas', 'Waiting for stats')}</span></div>`;
    return `<div class="mo-ab">
      <b class="l">${ix.p10[0]}%</b><span class="mo-split" aria-hidden="true"><i class="l" style="width:${ix.p10[0]}%"></i><i class="v" style="width:${ix.p10[1]}%"></i></span><b class="v">${ix.p10[1]}%</b>
      <small title="${esc(T(`Volumen ${nf(ix.u10[0], 1)} – ${nf(ix.u10[1], 1)} u · ${ix.q10} de ${ix.den} minutos con lectura`, `Volume ${nf(ix.u10[0], 1)} – ${nf(ix.u10[1], 1)} u · ${ix.q10} of ${ix.den} minutes read`))}">${T("Ataque AD, últimos 10'", "AD attack, last 10'")}${ix.pTot ? ` · ${T('partido', 'match')} ${ix.pTot[0]} – ${ix.pTot[1]}` : ''}<span class="mo-abx"> · ${nf(ix.u10[0], 1)} / ${nf(ix.u10[1], 1)} u · ${ix.q10}/${ix.den} min</span></small></div>`;
  }
  /* Estado del dato (orden V3, V3-06): fresco, demorado, parcial, pausado o sin datos. Nunca se convierte un hueco en cero. */
  /* V7 CH-047 "Calidad": resumen del estado de los datos de todos los partidos en juego, con la misma regla que cada tarjeta */
  function saludK(f) {
    if (!VIVO.has(f.estado)) return null;
    if (marcadorViejo(f)) return 'viejo';
    const ms = f.stats_hora ? Date.now() - new Date(f.stats_hora).getTime() : null, min = ms == null || !isFinite(ms) ? null : Math.round(ms / 60000);
    return f.estado === 'HT' ? 'pausa' : recien(f) ? 'nd' : sinCob(f) ? 'parcial' : !tieneStats(f) ? 'nd' : min != null && min > 8 ? 'demora' : 'ok';
  }
  function resumenSalud(vivos) {
    const c = {ok: 0, demora: 0, parcial: 0, pausa: 0, nd: 0, viejo: 0}; for (const f of vivos) { const k = saludK(f); if (k) c[k]++; }
    const N = {ok: ['Al día', 'Up to date'], demora: ['Demorados', 'Delayed'], parcial: ['Solo marcador y eventos', 'Score and events only'], pausa: ['Entretiempo', 'Half-time'], nd: ['Sin datos todavía', 'No data yet'], viejo: ['Marcador sin actualizar', 'Score not updating']};
    return `<p class="mo-salud" aria-label="${esc(T('Estado de los datos', 'Data status'))}"><span class="mo-salud-t">${T('Estado de los datos', 'Data status')}:</span>${Object.keys(N).filter((k) => c[k]).map((k) => `<span class="mo-sd ${k}"><i aria-hidden="true"></i>${esc(T(N[k][0], N[k][1]))} <b>${nf(c[k])}</b></span>`).join('')}</p>`;
  }
  function salud(f) {
    if (!VIVO.has(f.estado)) return '';
    const ms = f.stats_hora ? Date.now() - new Date(f.stats_hora).getTime() : null, min = ms == null || !isFinite(ms) ? null : Math.max(0, Math.round(ms / 60000));
    const hace = min == null ? '' : min < 1 ? T(' · hace menos de 1 min', ' · under 1 min ago') : T(` · hace ${min} min`, ` · ${min} min ago`);
    if (marcadorViejo(f)) { const e = campoFresco(f.actualizado).edad; return `<span class="mo-sd viejo" title="${esc(T('Última recepción del marcador', 'Last score received'))}: ${esc(hora(f.actualizado))}"><i aria-hidden="true"></i>${T('Marcador sin actualizar', 'Score not updating')} · ${esc(haceTxt(e))}</span>`; }
    const [k, t] = f.estado === 'HT' ? ['pausa', T('Pausado (entretiempo)', 'Paused (half-time)')]
      : recien(f) ? ['nd', T('Recién empezó', 'Just started')]
      : sinCob(f) ? ['parcial', T('Parcial: marcador y eventos', 'Partial: score and events')]
      : !tieneStats(f) ? ['nd', T('Sin datos todavía', 'No data yet')]
      : min != null && min > 8 ? ['demora', T('Demorado', 'Delayed')]
      : ['ok', T('Al día', 'Up to date')];
    return `<span class="mo-sd ${k}" title="${esc(T('Estado de las estadísticas del proveedor', 'Provider stats status'))}"><i aria-hidden="true"></i>${t}${k === 'ok' || k === 'demora' ? hace : ''}</span>`;
  }
  /* Lectura AD (ZIP V4, HUB-11, fase cero): texto armado con plantillas a partir de los datos recibidos, sin IA de pago.
     Solo dice lo que está en los datos, declara lo que falta y nunca anticipa un gol ni recomienda nada. */
  /* AD Explica (ZIP V10, CH-064): frases con "Ver evidencia" debajo de la Lectura AD, solo con ?explica=prueba.
     Sin modelo de lenguaje: modo determinista siempre. Si el módulo no cargó o falla, no se muestra nada extra. */
  const EXPLICA = (() => { try { return /[?&#]explica=prueba\b/.test(location.href) || localStorage.getItem('ad_explica') === 'prueba'; } catch (e) { return false; } })();
  A.explicaVivoHTML = (f) => explicaPrueba(f);   /* para las pruebas */
  function explicaPrueba(f) {
    const X = A.explica; if (!EXPLICA || !X) return '';
    try {
      const lang = T('es', 'en'), I = X.informe(X.desdeVivo(f), +f.id, Math.floor(Date.now() / 1000), lang, null, ['shots_on_target', 'total_shots', 'corners']);
      const li = I.paragraphs.map((c) => `<li>${esc(c.text)}${c.evidence.length ? `<details><summary>${T('Ver evidencia', 'See evidence')}</summary><small>${T('Fuente', 'Source')}: ${esc(c.source)} · ${T('definición', 'definition')}: ${esc(c.definition)} · ${T('valores', 'values')}: ${c.values.join(' / ')} · ${T('recibido', 'received')}: ${esc(hora(new Date(1000 * c.received[0]).toISOString()))} · ${T('hechos', 'facts')}: ${c.evidence.map(esc).join(', ')}</small></details>` : ''}</li>`).join('');
      return `<div class="mo-xp"><b>${T('Lectura verificable (prueba)', 'Verifiable reading (test)')}</b><ul>${li}</ul><small>${esc(X.VERSION)} · ${T('modo', 'mode')} ${esc({deterministic: T('determinista', 'deterministic'), selected: T('seleccionado', 'selected'), fallback: T('respaldo determinista', 'deterministic fallback')}[I.mode] || I.mode)} · ${T('huella', 'hash')} <code>${I.sha256.slice(0, 12)}</code></small></div>`;
    } catch (e) { return `<div class="mo-xp"><small>${T('La lectura verificable no se armó: hay un conflicto de revisión en los datos.', 'The verifiable reading was not built: data revision conflict.')}</small></div>`; }
  }
  function lectura(f) {
    const fr = [], L = esc(f.l), V = esc(f.v), vivo = VIVO.has(f.estado);
    const gl = f.gl ?? 0, gv = f.gv ?? 0;
    fr.push(vivo ? T(`Al minuto ${f.minuto ?? '?'}, ${gl === gv ? `${L} y ${V} empatan ${gl}-${gv}` : gl > gv ? `${L} gana ${gl}-${gv}` : `${V} gana ${gv}-${gl}`}.`, `At minute ${f.minuto ?? '?'}, ${L} ${gl}-${gv} ${V}.`)
      : T(`Terminó ${L} ${gl}-${gv} ${V}.`, `Full time: ${L} ${gl}-${gv} ${V}.`));
    if ((f.rojas_l || 0) + (f.rojas_v || 0)) fr.push(T(`Expulsados: ${L} ${f.rojas_l || 0}, ${V} ${f.rojas_v || 0}.`, `Sent off: ${L} ${f.rojas_l || 0}, ${V} ${f.rojas_v || 0}.`));
    if (!tieneStats(f)) fr.push(recien(f) ? T('Todavía no llegaron estadísticas del proveedor; suelen llegar entre el minuto 5 y el 15.', 'No provider stats yet; they usually arrive between minute 5 and 15.') : T('El proveedor no da estadísticas de este partido, así que no hay datos de remates, posesión ni ataque.', 'The provider has no stats for this match: no shots, possession or attack data.'));
    else {
      const r = (k) => [val(f.stats, k, 0), val(f.stats, k, 1)];
      const [rl, rv] = r('Total Shots'), [al, av] = r('Shots on Goal'), [xl, xv] = r('expected_goals'), [pl, pv] = r('Ball Possession');
      if (rl != null && rv != null) fr.push(T(`Remates: ${L} ${nf(rl)} (${al == null ? '–' : nf(al)} al arco) y ${V} ${nf(rv)} (${av == null ? '–' : nf(av)} al arco).`, `Shots: ${L} ${nf(rl)} (${al == null ? '–' : nf(al)} on target), ${V} ${nf(rv)} (${av == null ? '–' : nf(av)} on target).`));
      if (pl != null && pv != null) fr.push(T(`Posesión ${nf(pl)} % - ${nf(pv)} %.`, `Possession ${nf(pl)}% - ${nf(pv)}%.`));
      fr.push(xl != null && xv != null ? T(`xG del proveedor: ${nf(xl, 2)} contra ${nf(xv, 2)}.`, `Provider xG: ${nf(xl, 2)} vs ${nf(xv, 2)}.`) : T('No hay registro de xG en este partido.', 'No xG recorded for this match.'));
      const ix = indice(f.id);
      if (ix && ix.p10 && ix.nivel < 4) fr.push(T('En los últimos 10 minutos hubo muy poca actividad registrada, así que el reparto del ataque todavía no dice mucho.', 'Very little recorded activity in the last 10 minutes, so the attack split says little yet.'));
      else if (ix && ix.p10) {
        const d = ix.p10[0] - ix.p10[1], q = Math.abs(d) < 20 ? T('parejo', 'even') : (d > 0 ? L : V);
        fr.push(Math.abs(d) < 20 ? T(`En los últimos 10 minutos el ataque observado está parejo (${ix.p10[0]}-${ix.p10[1]}).`, `Last 10 minutes, observed attack is even (${ix.p10[0]}-${ix.p10[1]}).`) : T(`En los últimos 10 minutos ataca más ${q} (${ix.p10[0]}-${ix.p10[1]} en el Índice AD).`, `Last 10 minutes, ${q} attacks more (${ix.p10[0]}-${ix.p10[1]} AD Index).`));
      } else fr.push(T('Todavía no hay fotos suficientes para el ataque de los últimos 10 minutos.', 'Not enough snapshots yet for the last-10-minute attack.'));
    }
    const ult = f.stats_hora ? T(`Último dato del proveedor: ${hora(f.stats_hora)}.`, `Last provider data: ${hora(f.stats_hora)}.`) : '';
    return `<div class="mo-lec"><p>${fr.map((x) => `<span>${x}</span>`).join(' ')}</p>${explicaPrueba(f)}<p class="mo-lec-n">${ult ? `<span>${ult}</span>` : ''} <span>${T('Texto automático armado solo con datos recibidos (API-Football). Describe lo que pasó; no anticipa goles ni es una recomendación.', 'Automatic text built only from received data (API-Football). Describes what happened; it does not anticipate goals and is not advice.')}</span></p></div>`;
  }

  /* ---------- pospartido (V7 CH-047): 1 a 3 hechos, pronóstico sellado ANTES del partido y su resultado ----------
     Hechos armados solo con datos recibidos (marcador, eventos con VAR reconciliado, estadísticas e Índice AD). El
     pronóstico sale del registro público (data/ledger, #prueba): solo cuenta uno sellado antes del inicio; nunca se reescribe. */
  let LED = null, pedLED = false;
  function ledger() {
    if (LED || pedLED) return LED;
    pedLED = true;
    fetch('data/ledger/pronosticos.jsonl', {cache: 'no-cache'}).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((t) => {
      const m = new Map();
      for (const l of t.split('\n')) { if (!l.trim()) continue; try { const o = JSON.parse(l), c = JSON.parse(o.c); if (c.market !== '1X2_90' || !(c.forecast_at < c.kickoff)) continue; const k = c.fixture; const y = m.get(k); if (!y || c.forecast_at > y.forecast_at) m.set(k, Object.assign(c, {sha: o.sha256})); } catch (e) { /* línea rota: se ignora */ } }
      LED = m; if (enMonitor() && A.rerender) A.rerender();
    }).catch(() => { LED = new Map(); });
    return null;
  }
  function selloDe(f) {
    if (!LED || !A.idBaseDeApi) return null;
    const b = A.idBaseDeApi(f.id); if (!b) return null;
    const c = LED.get(`fd:${b}`); if (!c || Date.parse(c.forecast_at) >= Date.parse(f.inicio || c.kickoff)) return null;
    return c;
  }
  function hechos(f) {
    const L = f.l, V = f.v, gl = f.gl ?? 0, gv = f.gv ?? 0, out = [];
    const gan = gl > gv ? 0 : gv > gl ? 1 : null, nom = (i) => (i === 0 ? L : V);
    const hi = Math.max(gl, gv), lo = Math.min(gl, gv);
    out.push(gan == null ? T(`Terminó empatado ${gl}-${gv}.`, `Ended level at ${gl}-${gv}.`, `Endete unentschieden ${gl}-${gv}.`) : gan === 0 ? T(`Ganó ${L} ${hi}-${lo} de local.`, `${L} won ${hi}-${lo} at home.`, `${L} gewann ${hi}-${lo} zu Hause.`) : T(`Ganó ${V} ${hi}-${lo} de visitante.`, `${V} won ${hi}-${lo} away.`, `${V} gewann ${hi}-${lo} auswärts.`));
    // gol que definió: el que dejó al ganador arriba para siempre (sin anulados por VAR)
    if (gan != null) {
      const gs = eventos(f).filter((e) => (e.tipo === 'gol' || e.tipo === 'ec') && !e.anulado).sort((a, b) => a.m - b.m || (a.ex || 0) - (b.ex || 0));
      let a = 0, b = 0, clave = null;
      for (const e of gs) {
        const lado = e.tipo === 'ec' ? 1 - e.lado : e.lado, antes = gan === 0 ? a - b : b - a;
        if (lado === 0) a++; else b++;
        const ahora = gan === 0 ? a - b : b - a;
        if (antes <= 0 && ahora >= 1) clave = e;   // el ganador pasa adelante (si después lo empatan, el próximo que lo adelante reemplaza a este)
      }
      if (clave && gs.length) out.push(T(`El gol que lo definió llegó al ${clave.m}'${clave.ex ? '+' + clave.ex : ''}${clave.jug ? ` (${clave.jug})` : ''}.`, `The deciding goal came at ${clave.m}'${clave.ex ? '+' + clave.ex : ''}${clave.jug ? ` (${clave.jug})` : ''}.`));
    }
    const xl = val(f.stats, 'expected_goals', 0), xv = val(f.stats, 'expected_goals', 1), ix = indice(f.id);
    if (xl != null && xv != null) {
      const mx = xl > xv ? 0 : xv > xl ? 1 : null;
      const txt = T(`xG ${nf(xl, 2)} a ${nf(xv, 2)}`, `xG ${nf(xl, 2)} to ${nf(xv, 2)}`);
      if (gan != null && mx != null && mx !== gan && Math.abs(xl - xv) >= 0.5) out.push(T(`${nom(gan)} ganó con menos ocasiones claras: ${txt}.`, `${nom(gan)} won with fewer clear chances: ${txt}.`));
      else if (gan == null && mx != null && Math.abs(xl - xv) >= 0.8) out.push(T(`${nom(mx)} generó bastante más y no lo pudo ganar: ${txt}.`, `${nom(mx)} created much more but could not win: ${txt}.`));
      else out.push(T(`Las ocasiones fueron acordes al resultado: ${txt}.`, `Chances matched the result: ${txt}.`));
    } else if (ix && ix.pTot && ix.tot[0] + ix.tot[1] > 0) {
      out.push(T(`Ataque observado del partido (Índice AD): ${ix.pTot[0]} % ${L}, ${ix.pTot[1]} % ${V}.`, `Observed attack over the match (AD Index): ${ix.pTot[0]}% ${L}, ${ix.pTot[1]}% ${V}.`));
    }
    return out.slice(0, 3);
  }
  function resumen(f) {
    ledger();
    const hs = hechos(f), s = selloDe(f);
    let sello;
    if (!LED) sello = `<p class="mo-pos-n">${T('Buscando el pronóstico sellado…', 'Looking for the sealed forecast…')}</p>`;
    else if (!s) sello = `<p class="mo-pos-n">${T('Este partido no tenía pronóstico sellado antes del inicio en nuestro registro público (solo cubrimos algunas ligas).', 'This match had no forecast sealed before kick-off in our public record (we only cover some leagues).')}</p>`;
    else {
      const p = s.p_ppm.map((x) => x / 1e6), gl = f.gl ?? 0, gv = f.gv ?? 0, r = gl > gv ? 0 : gl === gv ? 1 : 2, top = p.indexOf(Math.max(...p));
      const brier = p.reduce((a, x, k) => a + (x - (k === r ? 1 : 0)) ** 2, 0);
      const nomR = [T('Local', 'Home'), T('Empate', 'Draw'), T('Visitante', 'Away')];
      sello = `<div class="mo-pos-s"><h3>${T('Pronóstico sellado antes del partido', 'Forecast sealed before the match')}</h3>
        <ul>${p.map((x, k) => `<li class="${k === r ? 'r' : ''}"><span>${nomR[k]}</span><b>${nf(x * 100, 0)} %</b>${k === r ? `<small>${T('resultado', 'result')}</small>` : ''}</li>`).join('')}</ul>
        <p class="mo-pos-n"><span class="mo-pos-t ${top === r ? 'ok' : 'mal'}">${top === r ? T('acertó el más probable', 'top pick right') : T('falló el más probable', 'top pick wrong')}</span> · Brier ${nf(brier, 3)} <small>(${T('0 es perfecto; el azar da 0,667', '0 is perfect; chance gives 0.667')})</small></p>
        <p class="mo-pos-n">${T('Modelo', 'Model')} ${esc(s.model)} · ${T('sellado el', 'sealed on')} ${new Date(s.forecast_at).toLocaleString(loc(), {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'})} · ${T('huella', 'fingerprint')} <code>${esc(String(s.sha).slice(0, 10))}</code> · <a href="#prueba">${T('Verificar en el registro', 'Verify in the record')} ›</a></p></div>`;
    }
    return `<div class="mo-pos"><h3>${T('Qué pasó', 'What happened')}</h3><ol class="mo-pos-h">${hs.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>${sello}
      <p class="mo-pos-n">${T('Texto automático armado solo con datos recibidos (API-Football). El pronóstico no se cambia después del partido.', 'Automatic text built only from received data (API-Football). The forecast is never changed after the match.')}</p></div>`;
  }
  /* Celular 21-dic: la referencia muestra cuotas "pre" y "en vivo"; nosotros no mostramos cuotas. En su lugar, la probabilidad
     1 X 2 que el modelo SELLÓ antes del inicio en el registro público (#prueba). No se recalcula ni se mueve durante el partido. */
  function previaModelo(f) {
    ledger(); const c = selloDe(f); if (!c || !Array.isArray(c.p_ppm)) return '';
    const q = c.p_ppm.map((x) => x / 1e4), b = q.map(Math.floor); let r = 100 - b.reduce((a, x) => a + x, 0);
    q.map((x, i) => [x - Math.floor(x), i]).sort((a, z) => z[0] - a[0]).forEach(([, i]) => { if (r > 0) { b[i]++; r--; } });
    const hora = new Date(c.forecast_at).toLocaleString(loc(), {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
    return `<p class="mo-pm" title="${esc(T(`Modelo ${c.model}, sellado el ${hora}. Valores exactos: ${q.map((x) => nf(x, 1)).join(' / ')} %. No son cuotas.`, `Model ${c.model}, sealed on ${hora}. Exact values: ${q.map((x) => nf(x, 1)).join(' / ')}%. Not odds.`))}">
      <span>${T('Modelo antes del partido', 'Model before kick-off')} · <a href="#prueba">${T('sellado', 'sealed')}</a></span>${['1', 'X', '2'].map((k, i) => `<b><i>${k}</i>${b[i]} %</b>`).join('')}</p>`;
  }
  function tarjeta(f, grande) {
    const lg = liga(f.liga), vivo = VIVO.has(f.estado), fin = FIN.has(f.estado), fav = FAV.has(f.id), tab = TAB.get(f.id) || (fin ? 'resumen' : 'ataque');
    const [el, ev] = escudo(f.id), cr = (u) => (u ? `<img class="mo-cr" src="${esc(u)}" alt="" width="18" height="18" loading="lazy" onerror="this.remove()">` : '');
    const rojas = (n) => (n ? `<span class="mo-rj" title="${esc(T('Expulsados', 'Sent off'))}: ${n}">${'▮'.repeat(Math.min(n, 3))}</span>` : '');
    const lh = A.ligasHoy && A.ligasHoy(), enCentro = !!(lh && lh.partidos && lh.partidos.some((p) => p.id === f.id));
    const q = esc(`${f.l} ${f.v} ${lg.n} ${nombrePais(lg.pais)}`.toLowerCase());
    return `<article class="mo-c${vivo ? ' vivo' : ''}${grande ? ' grande' : ''}" data-mo-id="${f.id}" data-q="${q}" aria-label="${esc(`${f.l} ${f.gl ?? ''} – ${f.gv ?? ''} ${f.v}`)}">
      <header class="mo-ch">${bandera(lg.pais)}<span class="mo-lg"><b>${esc(lg.n)}</b><small>${esc(nombrePais(lg.pais))}</small></span>
        <span class="mo-mi${vivo ? ' on' : ''}">${vivo && f.estado !== 'HT' ? '<i class="mo-pt" aria-hidden="true"></i>' : ''}${esc(reloj(f))}</span>${vivo && f.estado !== 'HT' ? `<span class="mo-vb">${T('En vivo', 'Live', 'Live')}</span>` : ''}
        <button type="button" class="mo-fav" data-mo-fav="${f.id}" aria-pressed="${fav}" aria-label="${esc((fav ? T('Quitar de favoritos: ', 'Remove from favourites: ') : T('Agregar a favoritos: ', 'Add to favourites: ')) + f.l + ' – ' + f.v)}">${fav ? '★' : '☆'}</button></header>
      <div class="mo-eq"><span class="l">${cr(el)}<b>${esc(f.l)}</b>${rojas(f.rojas_l)}${A.pfDe ? A.pfDe(f.id, 0, f.l) : ''}</span><span class="mo-gs">${vivo || fin ? `${f.gl ?? 0}` : '–'}</span>
        <span class="v">${cr(ev)}<b>${esc(f.v)}</b>${rojas(f.rojas_v)}${A.pfDe ? A.pfDe(f.id, 1, f.v) : ''}</span><span class="mo-gs">${vivo || fin ? `${f.gv ?? 0}` : '–'}</span></div>
      ${vivo || fin ? barraAtaque(f) + clave3(f) + previaModelo(f) : ''}
      ${vivo || fin ? `<div class="mo-tabs" role="tablist" aria-label="${esc(T('Detalle del partido', 'Match detail'))}">${[...(fin ? [['resumen', T('Resumen', 'Summary')]] : []), ['ataque', T('Ataque', 'Attack')], ['stats', T('Estadísticas', 'Stats')], ['eventos', T('Eventos', 'Events')], ['lectura', T('Lectura AD', 'AD reading')]].map(([k, t]) => `<button type="button" role="tab" data-mo-tab="${k}" data-mo-tid="${f.id}" aria-selected="${tab === k}">${t}</button>`).join('')}</div>
      <div class="mo-pn" role="tabpanel">${tab === 'resumen' && fin ? resumen(f) : tab === 'stats' ? tablaStats(f) : tab === 'eventos' ? listaEventos(f) : tab === 'lectura' ? lectura(f) : tieneStats(f) ? clavesGrafico(f) + grafico(f, grande ? (MOVIL() ? 320 : 200) : UI.vista === 'ancho' && !MOVIL() ? 150 : 250) + (grande || FIN.has(f.estado) ? mapaTramos(f) + repeticion(f) : '') + (A.flags.v9 ? tablaGrafico(f) : '') : `<div class="mo-sinev">${listaEventos(f)}</div>`}</div>` : ''}
      ${grande || POS.has(f.id) ? fichaDato(f) : ''}
      <footer class="mo-cf">${enCentro ? `<a href="#envivo-${f.id}">${T('Centro del partido', 'Match centre')} ›</a>` : ''}${(() => { const d = destino(f); return d && !/^#envivo-/.test(d) ? `<a href="${d}">${T('Análisis', 'Analysis', 'Analyse')} ›</a>` : ''; })()}${salud(f) || (enCentro ? '' : '<span></span>')}<span class="mo-cfb">${vivo ? `<button type="button" class="mo-lk" data-mo-cmpx="${f.id}" aria-pressed="${CMP.includes(f.id)}">${CMP.includes(f.id) ? T('Comparando', 'Comparing') : T('Comparar', 'Compare')}</button>` : ''}${UI.vista !== 'enfoque' && vivo ? `<button type="button" class="mo-lk" data-mo-foco="${f.id}">${T('Enfocar', 'Focus')}</button>` : ''}</span></footer></article>`;
  }
  /* adónde lleva tocar un partido: la ficha con previa, probabilidades y alineaciones; si no hay, el análisis de nuestra base; si no, el centro en vivo */
  function destino(f) {
    if (A.fichaAF && A.fichaAF(f.id) && A.fichaAF(f.id).prev) return `#ficha-${f.id}`;
    const b = A.idBaseDeApi && A.idBaseDeApi(f.id); if (b) return `#partido-${b}`;
    if (A.fichaAF && A.fichaAF(f.id)) return `#ficha-${f.id}`;
    const lh = A.ligasHoy && A.ligasHoy(); return lh && lh.partidos && lh.partidos.some((p) => p.id === f.id) ? `#envivo-${f.id}` : '';
  }
  function fila(f, modo) {
    const lg = liga(f.liga), ix = indice(f.id), vivo = VIVO.has(f.estado), fav = FAV.has(f.id), foco = modo === 'foco' && vivo, ir = foco ? '' : destino(f), [el, ev] = escudo(f.id);
    const cr = (u) => (u ? `<img class="mo-cr" src="${esc(u)}" alt="" width="16" height="16" loading="lazy" onerror="this.remove()">` : '');
    const pf = (i, n) => { const o = A.puestoForma && A.puestoForma(f.id, i, n); return o ? A.pfChip(o) : ''; };
    return `<div class="mo-f${vivo ? ' vivo' : ''}${FIN.has(f.estado) ? ' fin' : ''}${ir || foco ? ' ir' : ''}" data-mo-id="${f.id}" data-q="${esc(`${f.l} ${f.v} ${lg.n} ${nombrePais(lg.pais)}`.toLowerCase())}">
      ${foco ? `<button type="button" class="mo-f-ir" data-mo-foco="${f.id}" aria-label="${esc(T('Abrir acá: ', 'Open here: ', 'Hier öffnen: ') + f.l + ' – ' + f.v)}"></button>` : ''}${ir ? `<a class="mo-f-ir" href="${ir}" aria-label="${esc(T('Ver el análisis de ', 'Open the analysis of ', 'Analyse öffnen: ') + f.l + ' – ' + f.v)}"></a>` : ''}${bandera(lg.pais)}<span class="mo-mi${vivo ? ' on' : ''}"${f.estado === 'HT' ? ` title="${esc(reloj(f))}"` : ''}>${esc(f.estado === 'HT' ? T('ET', 'HT') : reloj(f))}</span>
      <span class="mo-fe">${pf(0, f.l)}<b>${esc(f.l)}</b>${f.rojas_l ? '<i class="mo-rj">▮</i>' : ''}${cr(el)}</span><span class="mo-fs">${vivo || FIN.has(f.estado) ? `${f.gl ?? 0} - ${f.gv ?? 0}` : ir ? '<span class="mo-ch-ir" aria-hidden="true">›</span>' : '–'}</span><span class="mo-fe v">${cr(ev)}<b>${esc(f.v)}</b>${f.rojas_v ? '<i class="mo-rj">▮</i>' : ''}${pf(1, f.v)}</span>
      <span class="mo-fa">${ix && ix.p10 ? `<span class="mo-split" title="${esc(T("Ataque 10'", "Attack 10'"))}: ${ix.p10[0]}-${ix.p10[1]}"><i class="l" style="width:${ix.p10[0]}%"></i><i class="v" style="width:${ix.p10[1]}%"></i></span>` : `<small>${tieneStats(f) ? '…' : recien(f) ? T('empieza', 'starting') : sinCob(f) ? T('sin stats', 'no stats') : ''}</small>`}</span>
      <button type="button" class="mo-fav" data-mo-fav="${f.id}" aria-pressed="${fav}" aria-label="${esc((fav ? T('Quitar de favoritos: ', 'Remove from favourites: ') : T('Agregar a favoritos: ', 'Add to favourites: ')) + f.l + ' – ' + f.v)}">${fav ? '★' : '☆'}</button>
      ${FIN.has(f.estado) ? `<button type="button" class="mo-lk mo-pos-b" data-mo-pos="${f.id}" aria-expanded="${POS.has(f.id)}" aria-label="${esc(T('Resumen de ', 'Summary of ', 'Zusammenfassung von ') + f.l + ' – ' + f.v)}"><span class="mo-pos-bt">${T('Resumen', 'Summary')} </span>${POS.has(f.id) ? '▴' : '▾'}</button>` : ''}
      ${UI.vista === 'compacta' && vivo ? `<button type="button" class="mo-lk" data-mo-foco="${f.id}" aria-label="${esc(T('Enfocar ', 'Focus ') + f.l + ' – ' + f.v)}">›</button>` : ''}</div>`;
  }

  /* ---------- vista ---------- */
  const VISTAS = [['tarjetas', ['Tarjetas', 'Cards']], ['ancho', ['Ancho', 'Wide']], ['ancho3', ['Ancho 3', 'Wide 3']], ['compacta', ['Compacta', 'Compact']], ['enfoque', ['Enfoque', 'Focus']]];
  const ORDEN = [['liga', ['Liga', 'League']], ['ataque', ['Más ataque ahora', 'Most attack now']], ['minuto', ['Minuto', 'Minute']]];
  const chk = (on, attr, txt, dis) => `<button type="button" class="mo-aj-c" ${attr} aria-pressed="${!!on}"${dis ? ' disabled' : ''}><i aria-hidden="true">${on ? '✓' : ''}</i>${txt}</button>`;
  function panelAjustes() {
    const [cl, cv] = colores();
    return `<section class="mo-aj" id="moAj" aria-label="${esc(T('Ajustes del En vivo', 'Live settings'))}">
      <div class="mo-aj-g"><h2>${T('Colores de los equipos', 'Team colours')}</h2><div class="mo-aj-o">${COLORES.map(([k, t, a, b]) => `<button type="button" class="mo-aj-col" data-mo-col="${k}" aria-pressed="${UI.aj.col === k}"><span aria-hidden="true"><i style="background:${a || cl}"></i><i style="background:${b || cv}"></i></span>${esc(T(t[0], t[1]))}</button>`).join('')}</div>
        ${UI.aj.col === 'per' ? `<div class="mo-aj-o"><label class="mo-aj-pc">${T('Local', 'Home')} <input type="color" data-mo-colc="cl" value="${esc(cl)}"></label><label class="mo-aj-pc">${T('Visitante', 'Away')} <input type="color" data-mo-colc="cv" value="${esc(cv)}"></label></div>` : ''}</div>
      <div class="mo-aj-g"><h2>${T('Estilo del gráfico', 'Chart style')}</h2><div class="mo-seg" role="group" aria-label="${esc(T('Estilo del gráfico', 'Chart style'))}">${[['sup', T('Superpuesto', 'Overlaid', 'Überlagert')], ['curva', T('Curva', 'Curve')], ['barras', T('Barras por minuto', 'Bars per minute')], ['linea', T('Área', 'Area')], ['ema', T('Suavizado', 'Smoothed')]].map(([k, t]) => `<button type="button" data-mo-estilo="${k}" aria-pressed="${UI.aj.estilo === k}">${t}</button>`).join('')}</div></div>
      <div class="mo-aj-g"><h2>${T('Eventos en el gráfico', 'Events on the chart')}</h2><div class="mo-aj-o">${chk(UI.aj.ev.gol, 'data-mo-ev="gol"', T('Goles', 'Goals'))}${chk(UI.aj.ev.roja, 'data-mo-ev="roja"', T('Rojas', 'Red cards'))}${chk(UI.aj.ev.amarilla, 'data-mo-ev="amarilla"', T('Amarillas', 'Yellow cards'))}${chk(UI.aj.ev.penal, 'data-mo-ev="penal"', T('Penales', 'Penalties'))}${chk(UI.aj.ev.corner, 'data-mo-ev="corner"', T('Córners (vistos en las fotos)', 'Corners (seen in snapshots)'))}</div>
        <p class="mo-aj-n">${T('Córners: el proveedor no da el minuto exacto de cada córner, así que no se marcan para no inventarlo.', 'Corners: the provider does not give each corner\'s exact minute, so they are not marked rather than guessed.')}</p></div>
      <div class="mo-aj-g"><h2>${T('Gráfico', 'Chart')}</h2><div class="mo-aj-o">${chk(UI.aj.carril, 'data-mo-aj="carril"', T('Carril de eventos debajo', 'Event lane below'))}${chk(UI.aj.total, 'data-mo-aj="total"', T('Línea del total (gris)', 'Total line (grey)'))}</div></div>
      <div class="mo-aj-g"><h2>${T('Vista de la lista', 'List view')}</h2><div class="mo-seg" role="group" aria-label="${esc(T('Vista', 'View'))}">${VISTAS.map(([k, t]) => `<button type="button" data-mo-vista="${k}" aria-pressed="${UI.vista === k}">${esc(T(t[0], t[1]))}</button>`).join('')}</div></div>
      <div class="mo-aj-g"><h2>${T('Alertas', 'Alerts')}</h2><div class="mo-aj-o">${chk(UI.al.on, 'data-mo-al="on"', T('Mostrar alertas', 'Show alerts'))}${chk(UI.al.soloFav, 'data-mo-al="soloFav"', T('Solo favoritos', 'Favourites only'), !UI.al.on)}${chk(UI.al.soloFiltro, 'data-mo-al="soloFiltro"', T('Solo con el filtro actual', 'Current filter only'), !UI.al.on)}${chk(UI.al.gol, 'data-mo-al="gol"', T('Goles', 'Goals'), !UI.al.on)}${chk(UI.al.roja, 'data-mo-al="roja"', T('Rojas', 'Red cards'), !UI.al.on)}${chk(UI.al.ataque, 'data-mo-al="ataque"', T('Ataque AD mayor a 75 %', 'AD attack over 75%'), !UI.al.on)}${chk(UI.al.sonido, 'data-mo-al="sonido"', T('Sonido', 'Sound'), !UI.al.on)}</div>
        <p class="mo-aj-n">${T('Avisan solo mientras esta página está abierta. El ataque AD es descriptivo: una alerta no anticipa un gol.', 'Alerts work only while this page is open. AD attack is descriptive: an alert does not anticipate a goal.')}</p></div>
      <div class="mo-aj-g mo-aj-pie"><button type="button" class="mo-lk" data-mo-reset="1">${T('Restablecer ajustes', 'Reset settings')}</button><button type="button" class="mo-lk" data-mo-ajp="0">${T('Cerrar', 'Close')}</button></div></section>`;
  }
  const frActivas = () => Object.keys(FR0).filter((k) => UI.fr[k] != null && UI.fr[k] !== '');
  function cumple(f) {
    const r = UI.fr; if (!frActivas().length) return true;
    const m = f.minuto, gl = f.gl ?? 0, gv = f.gv ?? 0;
    if (r.min != null && !(m != null && m >= r.min)) return false;
    if (r.max != null && !(m != null && m <= r.max)) return false;
    if (r.marc === 'empate' && gl !== gv) return false;
    if (r.marc === 'local' && !(gl > gv)) return false;
    if (r.marc === 'visita' && !(gv > gl)) return false;
    if (r.dif != null && Math.abs(gl - gv) > r.dif) return false;
    if (r.rojas === 'con' && !((f.rojas_l || 0) + (f.rojas_v || 0))) return false;
    if (r.rojas === 'sin' && (f.rojas_l || 0) + (f.rojas_v || 0)) return false;
    const suma = (k) => { const a = val(f.stats, k, 0), b = val(f.stats, k, 1); return a == null || b == null ? null : a + b; };
    if (r.rem != null) { const x = suma('Total Shots'); if (x == null || x < r.rem) return false; }
    if (r.arco != null) { const x = suma('Shots on Goal'); if (x == null || x < r.arco) return false; }
    if (r.co != null) { const x = suma('Corner Kicks'); if (x == null || x < r.co) return false; }
    if (r.pos != null) { const a = val(f.stats, 'Ball Possession', 0), b = val(f.stats, 'Ball Possession', 1); if (a == null || b == null || Math.max(a, b) < r.pos) return false; }
    if (r.ata != null || r.vol != null) {
      const ix = indice(f.id); if (!ix || !ix.p10 || !ix.okCob) return false;
      if (r.ata != null && Math.max(ix.p10[0], ix.p10[1]) < r.ata) return false;
      if (r.vol != null && ix.u10[0] + ix.u10[1] < r.vol) return false;
    }
    return true;
  }
  const FRN = {min: ['Desde el minuto', 'From minute'], max: ['Hasta el minuto', 'Up to minute'], dif: ['Diferencia de goles hasta', 'Goal difference up to'], ata: ["Ataque 10' de un equipo desde (%)", "One team's 10' attack from (%)"],
    vol: ["Volumen de ataque 10' desde (u)", "10' attack volume from (u)"], rem: ['Remates (los dos) desde', 'Shots (both) from'], arco: ['Al arco (los dos) desde', 'On target (both) from'], co: ['Córners (los dos) desde', 'Corners (both) from'], pos: ['Posesión de un equipo desde (%)', "One team's possession from (%)"]};
  const MARC = {'': ['Cualquier marcador', 'Any score'], empate: ['Empate', 'Draw'], local: ['Gana el local', 'Home leads'], visita: ['Gana el visitante', 'Away leads']};
  const chipTxt = (k) => (k === 'marc' ? T(MARC[UI.fr.marc][0], MARC[UI.fr.marc][1]) : k === 'rojas' ? (UI.fr.rojas === 'con' ? T('Con expulsados', 'With red cards') : T('Sin expulsados', 'No red cards')) : `${T(FRN[k][0], FRN[k][1])} ${UI.fr[k]}`);
  const mismaRegla = (r) => { const a = frActivas(); return a.length === Object.keys(r).length && a.every((k) => r[k] === UI.fr[k]); };
  function cumpleCon(f, r) { const g = UI.fr; UI.fr = Object.assign({}, FR0, r); try { return cumple(f); } finally { UI.fr = g; } }
  function rapidos(vivos) {
    if (!vivos.length) return '';
    return `<nav class="mo-rap" aria-label="${esc(T('Filtros rápidos', 'Quick filters', 'Schnellfilter'))}">${RAPIDOS.map(([k, ic, t, r]) => { const n = vivos.filter((f) => cumpleCon(f, r)).length, on = mismaRegla(r);
      return `<button type="button" data-mo-frq="${k}" aria-pressed="${on}"${n || on ? '' : ' class="cero"'}><span class="mo-rap-i" aria-hidden="true">${ic}<b>${nf(n)}</b></span><span class="mo-rap-t">${esc(T(t[0], t[1], t[2] == null ? undefined : t[2]))}</span><span class="sr">: ${nf(n)} ${T('partidos', 'matches', 'Spiele')}</span></button>`; }).join('')}</nav>`;
  }
  function panelFiltros(n, total) {
    const num = (k, mx) => `<label class="mo-fr-n"><span>${esc(T(FRN[k][0], FRN[k][1]))}</span><input type="number" inputmode="numeric" min="0" max="${mx}" data-mo-fr="${k}" value="${UI.fr[k] ?? ''}" placeholder="–"></label>`;
    return `<section class="mo-aj mo-fr" id="moFr" aria-label="${esc(T('Filtros con reglas', 'Rule filters'))}">
      <div class="mo-aj-g"><h2>${T('Accesos rápidos', 'Quick presets')}</h2><div class="mo-aj-o">${PRESETS.map(([k, t]) => `<button type="button" class="mo-aj-c" data-mo-frpre="${k}"><i aria-hidden="true">⚡</i>${esc(T(t[0], t[1]))}</button>`).join('')}</div>
        ${UI.frG.length ? `<h2 style="margin-top:12px">${T('Mis filtros', 'My filters')}</h2><div class="mo-aj-o">${UI.frG.map((g, i) => `<span class="mo-fr-g"><button type="button" class="mo-aj-c" data-mo-frapl="${i}">${esc(g.n)}</button><button type="button" class="mo-fr-x" data-mo-frdel="${i}" aria-label="${esc(T('Borrar el filtro ', 'Delete filter ') + g.n)}">×</button></span>`).join('')}</div>` : ''}</div>
      <div class="mo-aj-g"><h2>${T('Tiempo y marcador', 'Time and score')}</h2><div class="mo-fr-grid">${num('min', 130)}${num('max', 130)}
        <label class="mo-fr-n"><span>${T('Marcador', 'Score')}</span><select data-mo-frsel="marc">${Object.entries(MARC).map(([k, t]) => `<option value="${k}" ${UI.fr.marc === k ? 'selected' : ''}>${esc(T(t[0], t[1]))}</option>`).join('')}</select></label>${num('dif', 9)}
        <label class="mo-fr-n"><span>${T('Expulsados', 'Red cards')}</span><select data-mo-frsel="rojas">${[['', T('Da igual', 'Any')], ['con', T('Con expulsados', 'With')], ['sin', T('Sin expulsados', 'Without')]].map(([k, t]) => `<option value="${k}" ${UI.fr.rojas === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div></div>
      <div class="mo-aj-g"><h2>${T('Estadísticas y ataque', 'Stats and attack')}</h2><div class="mo-fr-grid">${num('rem', 60)}${num('arco', 30)}${num('co', 30)}${num('pos', 100)}${num('ata', 100)}${num('vol', 99)}</div>
        <p class="mo-aj-n">${T('Se cumplen todas las reglas a la vez. Un partido sin el dato que pide una regla no aparece (no se toma como cero).', 'All rules must hold. A match lacking the data a rule needs is left out (not taken as zero).')}</p></div>
      <div class="mo-aj-g mo-aj-pie"><span class="mo-fr-cnt" role="status">${T(`${n} de ${total} partidos cumplen`, `${n} of ${total} matches match`)}</span>
        <span class="mo-fr-sv"><label><span class="sr">${T('Nombre del filtro', 'Filter name')}</span><input id="moFrNombre" type="text" maxlength="40" placeholder="${esc(T('Nombre del filtro', 'Filter name'))}"></label><button type="button" class="mo-lk" data-mo-frguardar="1" ${frActivas().length ? '' : 'disabled'}>${T('Guardar', 'Save')}</button></span>
        <button type="button" class="mo-lk" data-mo-frp="0">${T('Cerrar', 'Close')}</button></div></section>`;
  }
  /* V11 CH-1102 (barra de herramientas): en celular y tablet, vista, favoritos, estadísticas, filtros, ajustes y orden
     quedan dentro de "Vista y filtros" (plegable, se recuerda); en computadora se ven siempre. Ninguna función se quita. */
  /* V11 CH-1101: cero partidos en juego se explica (error, proveedor sin datos nuevos, o simplemente no hay), con la hora del último dato */
  function vacio(k, t, d, limpiar, extra) {
    return `<div class="mo-vacio ${k}" role="status"><b>${esc(t)}</b><p>${esc(d)}</p>${extra || ''}${limpiar ? `<button type="button" class="mo-lk" data-mo-frlimpiar="1" data-mo-pais="">${T('Ver todos', 'Show all')}</button>` : `<button type="button" class="mo-lk" data-mo-refrescar="1">${T('Actualizar ahora', 'Refresh now')}</button>`}</div>`;
  }
  function vacioSinPartidos(todos, prox) {
    let ult = 0; for (const f of todos) if (f.actualizado) ult = Math.max(ult, Date.parse(f.actualizado) || 0);
    const viejo = ult && Date.now() - ult > 10 * 60e3 && prox.some((f) => Date.parse(f.inicio) < Date.now());
    if (viejo) return vacio('viejo', T('El proveedor no manda datos nuevos', 'The provider is not sending new data'), T(`Último dato recibido a las ${hora(ult)}. Hay partidos que ya deberían haber empezado; no los mostramos en juego hasta recibir datos.`, `Last data received at ${hora(ult)}. Some matches should have started; we do not show them as live until data arrives.`));
    const sig = prox[0];
    return vacio('vacio', T('No hay partidos en juego ahora', 'No matches in play right now'), sig ? T(`El próximo empieza a las ${hora(sig.inicio)}: ${sig.l} – ${sig.v}. Está abajo, en "Empiezan pronto".`, `Next kick-off at ${hora(sig.inicio)}: ${sig.l} – ${sig.v}. See "Starting soon" below.`) : T('Cubrimos las ligas activas del alcance. Se revisa solo cada 1 minuto.', 'We cover the active leagues in scope. Checked every minute.'), false, sig ? '' : `<p class="mo-vacio-ir"><a href="#partidos">${T('Ver los próximos partidos', 'See upcoming matches', 'Nächste Spiele ansehen')} ›</a><a href="#prepartido">${T('Prepartido', 'Pre-match', 'Vor dem Spiel')} ›</a></p>`);
  }
  const tbAbierto = () => !!(UI.tb || UI.frAbierto || UI.ajAbierto);
  /* "Empiezan pronto" y "Terminados": el refresco de cada minuto ya no los cierra (iPhone de FAVIO, 21-dic) y, sin partidos
     en juego, "Empiezan pronto" viene abierto. Lo que abre o cierra cada uno se recuerda en la sesión. */
  const MAS = SS('ad_mo_mas') || {};
  /* Prompt 2 (P2): ranking descriptivo de actividad. Se ordena por la métrica y el período elegidos, como tasa por minuto,
     y cada fila dice su muestra (minutos con foto) y su frescura. Solo entran datos comparables: estadísticas al día
     (8 min o menos) y cobertura suficiente; el resto queda "sin ranking" con el motivo. No es un pronóstico ni una apuesta. */
  const RKM = [['ataque', ['Ataque AD', 'AD attack']], ['Total Shots', ['Remates', 'Shots']], ['Shots on Goal', ['Al arco', 'On target']], ['Corner Kicks', ['Córners', 'Corners']]];
  function rankingActividad(vivos) {
    const met = RKM.some((x) => x[0] === UI.rkm) ? UI.rkm : 'ataque', per = UI.rkp === 'p' ? 'p' : '10';
    const filas = [], fuera = {cob: 0, fresco: 0, sin: 0};
    for (const f of vivos) {
      if (f.estado === 'HT' && per === '10') { fuera.cob++; continue; }
      if (!tieneStats(f)) { fuera.sin++; continue; }
      const edad = f.stats_hora ? Math.max(0, Math.round((Date.now() - Date.parse(f.stats_hora)) / 60000)) : null;
      if (edad == null || edad > 8) { fuera.fresco++; continue; }
      const ix = indice(f.id), m = H.get(Number(f.id)); if (!ix || !m) { fuera.sin++; continue; }
      let v = null, q = 0, den = 0;
      if (per === '10') {
        if (!ix.okCob) { fuera.cob++; continue; }
        q = ix.q10; den = ix.den;
        if (met === 'ataque') v = (ix.u10[0] + ix.u10[1]) / den;
        else { const ks = [...m.keys()].sort((a, b) => a - b), k1 = ks[ks.length - 1], k0 = ks.filter((t) => t <= k1 - 8).pop();
          if (k0 == null || k1 - k0 > 12) { fuera.cob++; continue; }
          const d = (i) => { const a = val(m.get(k0), met, i), b = val(m.get(k1), met, i); return a == null || b == null ? null : Math.max(0, b - a); };
          const a0 = d(0), a1 = d(1); if (a0 == null || a1 == null) { fuera.sin++; continue; } v = (a0 + a1) / (k1 - k0); }
      } else {
        let obs = 0; for (let t = 1; t <= ix.fin; t++) if (ix.serie[0].has(t) || ix.serie[1].has(t)) obs++;
        q = obs; den = ix.fin; if (ix.fin < 10 || obs < 0.6 * ix.fin) { fuera.cob++; continue; }
        if (met === 'ataque') v = (ix.tot[0] + ix.tot[1]) / obs;
        else { const ks = [...m.keys()].sort((a, b) => a - b), k1 = ks[ks.length - 1], a0 = val(m.get(k1), met, 0), a1 = val(m.get(k1), met, 1);
          if (a0 == null || a1 == null) { fuera.sin++; continue; } v = (a0 + a1) / Math.max(1, k1); }
      }
      filas.push({f, v, q, den, edad});
    }
    filas.sort((a, b) => b.v - a.v);
    const nFuera = fuera.cob + fuera.fresco + fuera.sin;
    const motivo = [fuera.cob && T(`${fuera.cob} con pocos minutos con foto`, `${fuera.cob} with too few minutes`), fuera.fresco && T(`${fuera.fresco} con estadísticas demoradas`, `${fuera.fresco} with delayed stats`), fuera.sin && T(`${fuera.sin} sin estadísticas`, `${fuera.sin} without stats`)].filter(Boolean).join(' · ');
    const nm = (x) => esc(T(x[1][0], x[1][1]));
    return `<details class="mo-más mo-rk" data-mo-mas="rank"${masAbierto('rank', false) ? ' open' : ''}><summary>${T('Ranking de actividad', 'Activity ranking')} (${nf(filas.length)})</summary>
      <div class="mo-rk-c"><div class="mo-rk-op" role="group" aria-label="${esc(T('Métrica', 'Metric'))}">${RKM.map((x) => `<button type="button" data-mo-rkm="${x[0]}" aria-pressed="${met === x[0]}">${nm(x)}</button>`).join('')}</div>
      <div class="mo-rk-op" role="group" aria-label="${esc(T('Período', 'Period'))}">${[['10', T("Últimos 10'", "Last 10'")], ['p', T('Todo el partido', 'Whole match')]].map(([k, t]) => `<button type="button" data-mo-rkp="${k}" aria-pressed="${per === k}">${t}</button>`).join('')}</div>
      ${filas.length ? `<ol class="mo-rk-l">${filas.slice(0, 10).map((r, j) => `<li><span class="mo-rk-n">${j + 1}</span><button type="button" class="mo-rk-p" data-mo-rkfoco="${r.f.id}">${esc(r.f.l)} – ${esc(r.f.v)} <small>${esc(reloj(r.f))} · ${r.f.gl ?? 0}-${r.f.gv ?? 0}</small></button><b>${nf(r.v, 2)}<small>/min</small></b><small class="mo-rk-m">${T(`muestra ${r.q}/${r.den} min`, `sample ${r.q}/${r.den} min`)} · ${r.edad < 1 ? T('al día', 'up to date') : T(`hace ${r.edad} min`, `${r.edad} min ago`)}</small></li>`).join('')}</ol>` : `<p class="nota">${T('Ningún partido tiene datos suficientes y al día para comparar ahora.', 'No match has enough up-to-date data to compare right now.')}</p>`}
      <p class="nota">${T(`Suma de los dos equipos por minuto observado. Solo se comparan partidos con estadísticas de hace 8 minutos o menos y cobertura suficiente.`, `Both teams combined, per observed minute. Only matches with stats up to 8 minutes old and enough coverage are compared.`)}${nFuera ? ` ${T('Sin ranking', 'Not ranked')}: ${motivo}.` : ''} ${T('Es descriptivo: no es una probabilidad ni una recomendación.', 'Descriptive only: not a probability or a recommendation.')}</p></div></details>`;
  }
  const masAbierto = (k, def) => (k in MAS ? !!MAS[k] : def);
  document.addEventListener('toggle', (e) => { const d = e.target; if (!d || !d.dataset || !d.dataset.moMas) return; if (MAS[d.dataset.moMas] === d.open) return; MAS[d.dataset.moMas] = d.open; SS('ad_mo_mas', MAS); }, true);
  function monitor() {
    if (!leido && !pend) leer();
    const todos = [...R.values()];
    const vivos = todos.filter((f) => VIVO.has(f.estado));
    const porPais = new Map();
    for (const f of vivos) { const p = liga(f.liga).pais || ''; porPais.set(p, (porPais.get(p) || 0) + 1); }
    if (UI.pais && !porPais.has(UI.pais)) UI.pais = '';
    const base = vivos.filter((f) => (!UI.pais || liga(f.liga).pais === UI.pais) && (!UI.soloFav || FAV.has(f.id)) && (!UI.soloStats || tieneStats(f)));
    let lista = base.filter(cumple);
    const act = frActivas();
    const att = (f) => { const ix = indice(f.id); return ix ? ix.nivel : -1; };
    lista.sort(UI.orden === 'ataque' ? (a, b) => att(b) - att(a) : UI.orden === 'minuto' ? (a, b) => (b.minuto || 0) - (a.minuto || 0) : (a, b) => (FAV.has(b.id) - FAV.has(a.id)) || liga(a.liga).nivel - liga(b.liga).nivel || nombrePais(liga(a.liga).pais).localeCompare(nombrePais(liga(b.liga).pais)) || a.liga - b.liga || a.inicio.localeCompare(b.inicio));
    const conSt = vivos.filter(tieneStats).length;
    const prox = todos.filter((f) => !VIVO.has(f.estado) && !FIN.has(f.estado) && Date.parse(f.inicio) > Date.now() - 15 * 60e3).sort((a, b) => a.inicio.localeCompare(b.inicio)).slice(0, 40);
    const term = todos.filter((f) => FIN.has(f.estado) && Date.now() - Date.parse(f.inicio) < 3 * 3600e3);
    const paises = [...porPais].sort((a, b) => b[1] - a[1] || nombrePais(a[0]).localeCompare(nombrePais(b[0])));
    let cuerpo;
    if (!leido && !falla) cuerpo = `<div class="vacio">${T('Conectando con el en vivo…', 'Connecting to live data…')}</div>`;
    else if (falla && !R.size) cuerpo = vacio('error', T('No pudimos leer el en vivo', 'We could not read live data'), T('Puede ser la conexión o nuestro servidor. Se vuelve a intentar solo cada 1 minuto.', 'It may be the connection or our server. It retries by itself every minute.'));
    else if (!lista.length && vivos.length) cuerpo = vacio('filtro', T('No hay partidos con ese filtro', 'No matches for that filter'), T(`Hay ${nf(vivos.length)} en juego. Probá con "Todos" o limpiá los filtros.`, `${nf(vivos.length)} in play. Try "All" or clear the filters.`), true);
    else if (!lista.length) cuerpo = vacioSinPartidos(todos, prox);
    else if (UI.vista === 'compacta') cuerpo = `<div class="mo-lista">${lista.map(fila).join('')}</div>`;
    else if (UI.vista === 'enfoque') {
      const foco = lista.find((f) => f.id === UI.foco) || lista.find(tieneStats) || lista[0];
      cuerpo = `<div class="mo-enf"><div class="mo-enf-m">${tarjeta(foco, true)}</div><aside class="mo-enf-l" aria-label="${esc(T('Otros partidos', 'Other matches'))}"><div class="mo-lista">${lista.filter((f) => f !== foco).map((f) => fila(f, 'foco')).join('')}</div></aside></div>`;
    } else cuerpo = `<div class="mo-grid ${UI.vista === 'ancho' ? 'ancho' : UI.vista === 'ancho3' ? 'ancho3' : ''}">${lista.map((f) => tarjeta(f)).join('')}</div>`;
    setTimeout(filtrar, 0);
    const [cL, cV] = colores();
    return `<section class="mo" style="--mo-l:${cL};--mo-v:${cV}"><nav class="migas"><a href="#partidos">${T('Partidos', 'Matches')}</a><span>›</span><span>${T('En vivo', 'Live')}</span></nav>
      <div class="mo-hd"><h1>${T('En vivo', 'Live')} <span class="mo-n${vivos.length ? '' : ' mo-n0'}">${nf(vivos.length)}</span></h1>
        <p class="sub">${T(`${nf(vivos.length)} partidos en juego en el mundo, ${nf(conSt)} con estadísticas minuto a minuto.`, `${nf(vivos.length)} matches in play worldwide, ${nf(conSt)} with minute-by-minute stats.`)} </p>
        ${leido && vivos.length ? resumenSalud(vivos) : ''}
        ${leido ? `<div class="mo-act" role="status"><span class="mo-pt" aria-hidden="true"></span><b>${T('Se actualiza solo cada 1 minuto', 'Updates by itself every minute')}</b><span>${A.flags && A.flags.v9 ? provTxt() : `${T('Último dato', 'Last data')}: ${hora(leido)}`} <small>(${esc(zona())})</small></span><span id="moProx" aria-live="off">${T('Próxima actualización en', 'Next update in')} ${Math.max(0, Math.round((proxima - Date.now()) / 1000))} s</span><i class="mo-actb" aria-hidden="true"><i id="moProxB"></i></i></div>` : ''}</div>
      <div class="mo-bar">
        <label class="mo-bus"><span class="sr">${T('Buscar equipo, liga o país', 'Search team, league or country')}</span><input id="moBuscar" type="search" autocomplete="off" placeholder="${esc(T('Buscar equipo, liga o país', 'Search team, league or country'))}" value="${esc(Q)}"></label>
        ${campana()}
        <button type="button" class="mo-tbx" data-mo-tbx="1" aria-expanded="${tbAbierto()}" aria-controls="moTbp" aria-label="${esc(T('Vista y filtros', 'View and filters'))}"><span class="mo-tbx-i" aria-hidden="true">⧩</span><span class="mo-tbx-t">${T('Vista y filtros', 'View and filters')}</span>${act.length || UI.soloFav || UI.soloStats ? ` <small>${act.length + (UI.soloFav ? 1 : 0) + (UI.soloStats ? 1 : 0)}</small>` : ''} <span aria-hidden="true">${tbAbierto() ? '▴' : '▾'}</span></button>
        <div class="mo-tbp" id="moTbp" data-abierto="${tbAbierto()}">
        <div class="mo-seg" role="group" aria-label="${esc(T('Vista', 'View'))}">${VISTAS.map(([k, t]) => `<button type="button" data-mo-vista="${k}" aria-pressed="${UI.vista === k}">${esc(T(t[0], t[1]))}</button>`).join('')}</div>
        <div class="mo-tg"><button type="button" data-mo-tog="soloFav" aria-pressed="${UI.soloFav}">★ ${T('Favoritos', 'Favourites')} <small>${nf(vivos.filter((f) => FAV.has(f.id)).length)}</small></button>
          <button type="button" data-mo-tog="soloStats" aria-pressed="${UI.soloStats}">${T('Con estadísticas', 'With stats')} <small>${nf(conSt)}</small></button>
          <button type="button" data-mo-frp="1" aria-expanded="${!!UI.frAbierto}" aria-controls="moFr" aria-pressed="${act.length > 0}">⧩ ${T('Filtros', 'Filters')}${act.length ? ` <small>${act.length}</small>` : ''}</button>
          <button type="button" data-mo-ajp="1" aria-expanded="${!!UI.ajAbierto}" aria-controls="moAj">⚙ ${T('Ajustes', 'Settings')}${UI.al.on ? ` <small>${T('alertas', 'alerts')}</small>` : ''}</button>
          <label class="mo-ord"><span>${T('Orden', 'Sort')}</span><select data-mo-orden="">${ORDEN.map(([k, t]) => `<option value="${k}" ${UI.orden === k ? 'selected' : ''}>${esc(T(t[0], t[1]))}</option>`).join('')}</select></label></div>
        </div>
      </div>
      ${panelCampana()}
      ${UI.frAbierto ? panelFiltros(lista.length, base.length) : ''}
      ${act.length ? `<div class="mo-fr-chips" aria-label="${esc(T('Filtros activos', 'Active filters'))}">${act.map((k) => `<button type="button" class="mo-fr-chip" data-mo-frx="${k}" aria-label="${esc(T('Quitar: ', 'Remove: ') + chipTxt(k))}">${esc(chipTxt(k))} <span aria-hidden="true">×</span></button>`).join('')}<button type="button" class="mo-lk" data-mo-frlimpiar="1">${T('Limpiar', 'Clear')}</button><span class="mo-fr-cnt">${T(`${lista.length} de ${base.length}`, `${lista.length} of ${base.length}`)}</span></div>` : ''}
      ${UI.ajAbierto ? panelAjustes() : ''}
      ${rapidos(vivos)}
      <nav class="mo-paises"${vivos.length ? '' : ' hidden'} aria-label="${esc(T('Filtrar por país', 'Filter by country'))}"><button type="button" data-mo-pais="" aria-pressed="${!UI.pais}"><span class="mo-fl mo-gl" aria-hidden="true">◍</span>${T('Todos', 'All')} <small>${nf(vivos.length)}</small></button>${paises.map(([p, n]) => `<button type="button" data-mo-pais="${esc(p)}" aria-pressed="${UI.pais === p}">${bandera(p)}${esc(nombrePais(p))} <small>${nf(n)}</small></button>`).join('')}</nav>
      <p class="nota" id="moBuscarN" role="status" aria-live="polite"></p>
      ${comparador()}
      ${vivos.length ? rankingActividad(vivos) : ''}
      ${vivos.length && A.pfLeyenda ? A.pfLeyenda() : ''}${cuerpo}
      ${prox.length ? `<details class="mo-más" data-mo-mas="prox"${masAbierto('prox', !vivos.length) ? ' open' : ''}><summary>${T('Empiezan pronto', 'Starting soon')} (${nf(prox.length)})</summary><div class="mo-lista">${prox.map(fila).join('')}</div></details>` : ''}
      ${term.length ? `<details class="mo-más" data-mo-mas="term"${masAbierto('term', POS.size > 0) ? ' open' : ''}><summary>${T('Terminados hace poco', 'Recently finished')} (${nf(term.length)})</summary><div class="mo-lista">${term.map((f) => fila(f) + (POS.has(f.id) ? `<div class="mo-pos-c">${tarjeta(f)}</div>` : '')).join('')}</div></details>` : ''}
      <p class="nota">${T('Ataque = Índice AD de Ataque, propio: remates (más peso si van al arco o salen del área), córners y xG de cada minuto, ' + (UI.aj.estilo === 'sup' ? "en el gráfico los dos equipos salen de la misma base (promedio de los últimos 5')" : 'en el gráfico local arriba y visitante abajo') + '; ● gol, ▮ roja. Es descriptivo, no una probabilidad ni un pronóstico. Fuente de los datos: API-Football. Banderas: API-Football.', 'Attack = our own AD Attack Index: shots (weighted more when on target or from inside the box), corners and xG each minute; ' + (UI.aj.estilo === 'sup' ? "both teams rise from the same baseline (last 5' average)" : 'home above, away below') + '; ● goal, ▮ red card. Descriptive, not a probability or forecast. Data source: API-Football. Flags: API-Football.')} <a href="#envivo-clasica">${T('Ver la lista anterior', 'Previous list')}</a></p></section>`;
  }
  function filtrar() {
    const q = Q.trim().toLowerCase(), app = document.getElementById('app'); if (!app) return;
    let n = 0;
    app.querySelectorAll('.mo [data-q]').forEach((e) => { const ok = !q || e.dataset.q.includes(q); e.hidden = !ok; if (ok) n++; });
    const st = document.getElementById('moBuscarN'); if (st) st.textContent = q ? (n ? T(`${nf(n)} partidos encontrados`, `${nf(n)} matches found`) : T('Ningún partido con ese nombre.', 'No match with that name.')) : '';
  }

  /* ---------- eventos de la interfaz ---------- */
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'moBuscar') { Q = e.target.value; filtrar(); } });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.moOrden != null) { UI.orden = t.value; guardar(); A.rerender(); }
    if (t.dataset.moFr) { const v = t.value === '' ? null : Math.max(0, Math.round(Number(t.value))); UI.fr[t.dataset.moFr] = Number.isFinite(v) ? v : null; guardar(); A.rerender(); return; }
    if (t.dataset.moFrsel) { UI.fr[t.dataset.moFrsel] = t.value; guardar(); A.rerender(); return; }
    if (t.dataset.moColc && HEX.test(t.value)) { UI.aj[t.dataset.moColc] = t.value; guardar(); t.blur(); A.rerender(); }
  });
  document.addEventListener('click', (e) => {
    const cm = e.target.closest && e.target.closest('[data-mo-cam],[data-mo-camleido],[data-mo-camborrar],[data-mo-mute]');
    if (cm) { const d = cm.dataset;
      if (d.moCam) { UI.camAbierta = !UI.camAbierta; if (UI.camAbierta) { UI.camVisto = AVISOS.map((a) => a.t); AVISOS.forEach((a) => { a.leido = true; }); } }
      if (d.moCamleido) AVISOS.forEach((a) => { a.leido = true; });
      if (d.moCamborrar) AVISOS.length = 0;
      if (d.moMute) { const id = Number(d.moMute); UI.mute = Array.isArray(UI.mute) ? UI.mute : []; UI.mute = UI.mute.includes(id) ? UI.mute.filter((x) => x !== id) : [...UI.mute, id].slice(-40); }
      guardarAvisos(); guardar(); A.rerender(); return; }
    const tbx = e.target.closest && e.target.closest('[data-mo-tbx]');
    const rf = e.target.closest && e.target.closest('[data-mo-refrescar]');
    if (rf) { if (!pend && Date.now() - (leido || 0) > 20e3) leer(); else rf.textContent = T('Ya está actualizado', 'Already up to date'); return; }
    if (tbx) { UI.tb = !tbAbierto(); if (!UI.tb) { UI.frAbierto = false; UI.ajAbierto = false; } guardar(); A.rerender(); return; }
    const b = e.target.closest && e.target.closest('[data-mo-vista],[data-mo-tog],[data-mo-pais],[data-mo-fav],[data-mo-tab],[data-mo-foco],[data-mo-ajp],[data-mo-col],[data-mo-estilo],[data-mo-ev],[data-mo-aj],[data-mo-al],[data-mo-reset],[data-mo-frp],[data-mo-frpre],[data-mo-frq],[data-mo-frapl],[data-mo-frdel],[data-mo-frx],[data-mo-frlimpiar],[data-mo-frguardar],[data-mo-pos],[data-mo-tramo],[data-mo-rkm],[data-mo-rkp],[data-mo-rkfoco]'); if (!b || !b.closest('.mo')) return;
    const d = b.dataset;
    if (d.moVista) UI.vista = d.moVista;
    else if (d.moTog) UI[d.moTog] = !UI[d.moTog];
    else if (d.moPais != null) UI.pais = d.moPais;
    else if (d.moFav) { const id = Number(d.moFav); if (FAV.has(id)) FAV.delete(id); else FAV.add(id); }
    else if (d.moTab) { TAB.set(Number(d.moTid), d.moTab); SS('ad_mo_tab', Object.fromEntries([...TAB].slice(-60))); }
    else if (d.moTramo) UI.aj.tramo = Number(d.moTramo);
    else if (d.moRkm) UI.rkm = d.moRkm;
    else if (d.moRkp) UI.rkp = d.moRkp;
    else if (d.moPos) { const k = Number(d.moPos); POS.has(k) ? POS.delete(k) : POS.add(k); }
    else if (d.moFoco || d.moRkfoco) { UI.foco = Number(d.moFoco || d.moRkfoco); UI.vista = 'enfoque'; if (MOVIL() || d.moRkfoco) setTimeout(() => { const m = document.querySelector('.mo-enf-m'); if (m) m.scrollIntoView({block: 'start', behavior: 'smooth'}); }, 60); }
    else if (d.moAjp) UI.ajAbierto = d.moAjp === '1' ? !UI.ajAbierto : false;
    else if (d.moFrp) UI.frAbierto = d.moFrp === '1' ? !UI.frAbierto : false;
    else if (d.moFrq) { const q = RAPIDOS.find((x) => x[0] === d.moFrq); if (q) UI.fr = mismaRegla(q[3]) ? Object.assign({}, FR0) : Object.assign({}, FR0, q[3]); }
    else if (d.moFrpre) { const pr = PRESETS.find((x) => x[0] === d.moFrpre); if (pr) UI.fr = Object.assign({}, FR0, pr[2]); }
    else if (d.moFrapl) { const g = UI.frG[Number(d.moFrapl)]; if (g) UI.fr = Object.assign({}, FR0, g.r); }
    else if (d.moFrdel) UI.frG.splice(Number(d.moFrdel), 1);
    else if (d.moFrx) UI.fr[d.moFrx] = FR0[d.moFrx];
    else if (d.moFrlimpiar) UI.fr = Object.assign({}, FR0);
    else if (d.moFrguardar) { const inp = document.getElementById('moFrNombre'); const n = ((inp && inp.value) || '').trim().slice(0, 40) || T(`Filtro ${UI.frG.length + 1}`, `Filter ${UI.frG.length + 1}`); const r = {}; for (const k of frActivas()) r[k] = UI.fr[k]; UI.frG = UI.frG.filter((g) => g.n !== n).concat([{n, r}]).slice(-12); }
    else if (d.moCol) UI.aj.col = d.moCol;
    else if (d.moEstilo) UI.aj.estilo = d.moEstilo;
    else if (d.moEv) UI.aj.ev[d.moEv] = !UI.aj.ev[d.moEv];
    else if (d.moAj) UI.aj[d.moAj] = !UI.aj[d.moAj];
    else if (d.moAl) { UI.al[d.moAl] = !UI.al[d.moAl]; if (d.moAl === 'sonido' && UI.al.sonido && !audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e2) { audio = null; } } }
    else if (d.moReset) { UI.aj = null; UI.al = null; ajustesBase(); UI.vista = 'tarjetas'; }
    guardar(); A.rerender();
    if (d.moFoco) scrollTo({top: 0});
  });

  /* ---------- enganche: #envivo = monitor, #envivo-<id> = Live Match Center, #envivo-clasica = lista anterior ---------- */
  const prev = A.V.envivo;
  A.V.envivo = (arg) => {
    if (arg && /^\d+$/.test(arg)) return prev ? prev(arg) : '';
    if (arg === 'clasica') return prev ? prev('') : '';
    const html = monitor();
    if (yPend && leido && R.size) { const y = yPend; yPend = 0; setTimeout(() => scrollTo(0, Math.min(y, document.documentElement.scrollHeight)), 0); }   // una sola vez, cuando ya hay partidos
    return html;
  };
  /* Demoras del en vivo (pendiente V9/V11, panel de demoras): por partido en juego, hace cuánto llegó el marcador y las
     estadísticas, cuántas fotos por minuto hay, huecos, correcciones y el intervalo mediano entre fotos (hora del servidor).
     Lo usa #fuentes (salud-datos.js). Solo describe lo recibido. */
  function demoras() {
    const ahora = Date.now(), med = (a) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), k = Math.floor(b.length / 2); return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2; };
    const seg = (t) => { const x = t ? (ahora - Date.parse(t)) / 1000 : NaN; return Number.isFinite(x) && x >= 0 ? Math.round(x) : null; };
    const ps = [...R.values()].filter((f) => VIVO.has(f.estado)).map((f) => {
      const ht = HT.get(Number(f.id)), ts = ht ? [...ht.values()].map((t) => Date.parse(t)).filter(Number.isFinite).sort((a, b) => a - b) : [], iv = [];
      for (let j = 1; j < ts.length; j++) iv.push((ts[j] - ts[j - 1]) / 1000);
      const cq = calidad(f.id);
      return {id: f.id, l: f.l, v: f.v, liga: liga(f.liga).n, minuto: reloj(f), marcador: seg(f.actualizado), stats: tieneStats(f) ? seg(f.stats_hora) : null, conStats: tieneStats(f),
        fotos: ht ? ht.size : 0, huecos: cq ? cq.huecos.reduce((n, [a, b]) => n + b - a + 1, 0) : null, corr: cq ? cq.corr.length : null, intervalo: med(iv), viejo: marcadorViejo(f)};
    });
    const mm = ps.map((x) => x.marcador).filter((x) => x != null), ss = ps.map((x) => x.stats).filter((x) => x != null);
    const p90 = (a) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.ceil(0.9 * b.length) - 1)]; };
    return {leido, falla, partidos: ps, resumen: {n: ps.length, marcadorMed: med(mm), marcadorP90: p90(mm), statsMed: med(ss), statsP90: p90(ss), viejos: ps.filter((x) => x.viejo).length, sinStats: ps.filter((x) => !x.conStats).length}};
  }
  A.monitorVivo = {hechos, selloDe, resumen, indice, leer, UI, alertasDe, AVISOS, colores, eventos, cumple, demoras};
})();
