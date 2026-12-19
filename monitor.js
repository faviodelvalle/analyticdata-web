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
  const T = (es, en) => (lang() === 'en' ? en : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 0) => Number(x).toLocaleString(loc(), {maximumFractionDigits: d, minimumFractionDigits: d});
  const hora = (t) => new Date(t).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const VIVO = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP']);
  const FIN = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);

  /* ---------- preferencias (solo en este dispositivo) ---------- */
  const LS = 'ad_monitor';
  const UI = Object.assign({vista: 'tarjetas', pais: '', soloFav: false, soloStats: false, orden: 'liga', foco: null, fav: []}, (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })());
  const FAV = new Set(UI.fav || []);
  const TAB = new Map();   // id -> 'ataque' | 'stats' | 'eventos' (por sesión)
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
        for (const f of filas) R.set(Number(f.id), f);
        const ids = filas.filter((f) => (VIVO.has(f.estado) || (FIN.has(f.estado) && Date.now() - Date.parse(f.inicio) < 3 * 3600e3)) && Array.isArray(f.stats) && f.stats.length).map((f) => f.id);
        if (!ids.length) return null;
        const desdeT = histT || new Date(Date.now() - 4 * 3600e3).toISOString();
        return fetch(`${cfg.url}/rest/v1/vivo_af_hist?select=id,minuto,stats,t&id=in.(${ids.join(',')})&t=gt.${encodeURIComponent(desdeT)}&order=t&limit=5000`, {headers: {apikey: cfg.clave}})
          .then((r) => (r.ok ? r.json() : []))
          .then((hs) => { for (const h of hs) { if (!H.has(h.id)) H.set(h.id, new Map()); H.get(h.id).set(h.minuto, h.stats); if (h.t > histT) histT = h.t; } });
      })
      .catch(() => { falla = true; })
      .finally(() => { pend = false; repintar(); });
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
      const pd = (i) => { const a = val(s0, 'Total passes', i), b = val(s1, 'Total passes', i); return a == null || b == null ? null : Math.max(0, b - a); };
      const p0 = pd(0), p1 = pd(1);
      if (p0 != null && p1 != null && p0 + p1 > 0) for (let t = m0 + 1; t <= m1; t++) dom.set(t, p0 / (p0 + p1));
      fin = Math.max(fin, m1);
    }
    if (!fin) return null;
    const suma = (i, a, b) => { let s = 0; for (let t = a; t <= b; t++) s += serie[i].get(t) || 0; return s; };
    const u10 = [suma(0, fin - 9, fin), suma(1, fin - 9, fin)], tot = [suma(0, 1, fin), suma(1, 1, fin)];
    const pc = (x) => (x[0] + x[1] > 0 ? [Math.round(100 * x[0] / (x[0] + x[1])), 100 - Math.round(100 * x[0] / (x[0] + x[1]))] : null);
    return {serie, dom, fin, u10, tot, p10: pc(u10), pTot: pc(tot), nivel: u10[0] + u10[1]};
  }
  A.indiceAtaque = indice;

  /* ---------- piezas ---------- */
  const reloj = (f) => (f.estado === 'HT' ? T('Entretiempo', 'Half-time') : VIVO.has(f.estado) ? `${f.minuto ?? '?'}'${f.extra ? '+' + f.extra : ''}` : FIN.has(f.estado) ? T('Final', 'Full time') : hora(f.inicio));
  const tieneStats = (f) => Array.isArray(f.stats) && f.stats.length > 0;
  const sinCob = (f) => Array.isArray(f.stats) && f.stats.length === 0;
  const recien = (f) => !tieneStats(f) && f.estado === '1H' && (f.minuto || 0) <= 15;   // el proveedor suele mandar las primeras estadísticas entre el minuto 5 y el 15
  function eventos(f) {
    const ev = Array.isArray(f.ev) ? f.ev : [];
    return ev.map((e) => {
      const lado = e[2] === f.l ? 0 : e[2] === f.v ? 1 : null;
      const tipo = e[3] === 'Goal' ? (e[4] === 'Missed Penalty' ? 'pfall' : e[4] === 'Own Goal' ? 'ec' : 'gol') : e[3] === 'Card' ? (/red|second/i.test(e[4] || '') ? 'roja' : 'amarilla') : e[3] === 'subst' ? 'cambio' : e[3] === 'Var' ? 'var' : 'otro';
      return {m: e[0], ex: e[1], lado, tipo, jug: e[5], det: e[4]};
    }).filter((e) => e.m != null && e.lado != null);
  }
  const ICONO = {gol: '●', ec: '●', roja: '▮', amarilla: '▮', cambio: '⇄', var: 'VAR', pfall: '○', otro: '·'};
  const NOMBRE_EV = {gol: ['Gol', 'Goal'], ec: ['Gol en contra', 'Own goal'], roja: ['Roja', 'Red card'], amarilla: ['Amarilla', 'Yellow card'], cambio: ['Cambio', 'Substitution'], var: ['VAR', 'VAR'], pfall: ['Penal errado', 'Missed penalty'], otro: ['Evento', 'Event']};

  /* gráfico propio: barras divergentes por minuto (local arriba, visitante abajo) + carril de eventos aparte */
  function grafico(f, alto) {
    const ix = indice(f.id), ev = eventos(f), H2 = alto || 120, W = 600, fin = Math.max(90, (f.minuto || 0) + (f.extra || 0), ix ? ix.fin : 0);
    const x = (m) => 4 + (W - 8) * Math.min(m, fin) / fin, mid = H2 / 2 - 8, esc2 = mid - 6;
    let max = 1; if (ix) for (const i of [0, 1]) for (const v of ix.serie[i].values()) max = Math.max(max, v);
    const bw = Math.max(1.5, (W - 8) / fin - 1.2);
    let barras = '';
    if (ix) for (const [t, q] of ix.dom) {   // dominio: banda suave del lado del equipo con más pases en ese minuto
      const k = Math.abs(q - 0.5) * 2; if (k < 0.04) continue; const h = Math.max(1.5, esc2 * 0.55 * k);
      barras += `<rect class="dom ${q >= 0.5 ? 'l' : 'v'}" x="${(x(t) - bw).toFixed(1)}" y="${(q >= 0.5 ? mid - h : mid).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"/>`;
    }
    if (ix) for (const i of [0, 1]) for (const [t, v] of ix.serie[i]) {
      if (!v) continue; const h = Math.max(1.5, esc2 * v / max);
      barras += `<rect class="${i ? 'v' : 'l'}" x="${(x(t) - bw).toFixed(1)}" y="${(i ? mid : mid - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"/>`;
    }
    const marcas = ev.filter((e) => ['gol', 'ec', 'roja', 'pfall'].includes(e.tipo)).map((e) => `<g class="ev ${e.tipo} ${e.lado ? 'v' : 'l'}"><line x1="${x(e.m + (e.ex || 0))}" x2="${x(e.m + (e.ex || 0))}" y1="${mid - esc2}" y2="${mid + esc2}"/>${e.tipo === 'roja' ? `<rect x="${x(e.m + (e.ex || 0)) - 3}" y="${H2 - 14}" width="6" height="9" rx="1"/>` : `<circle cx="${x(e.m + (e.ex || 0))}" cy="${H2 - 9}" r="4.5"/>`}<title>${esc(T(NOMBRE_EV[e.tipo][0], NOMBRE_EV[e.tipo][1]))} ${e.m}'${e.ex ? '+' + e.ex : ''}${e.jug ? ' · ' + esc(e.jug) : ''}</title></g>`).join('');
    const ahora = VIVO.has(f.estado) && f.minuto ? `<line class="now" x1="${x(f.minuto)}" x2="${x(f.minuto)}" y1="2" y2="${H2 - 18}"/>` : '';
    const resumen = ix && ix.p10 ? T(`Ataque de los últimos 10 minutos: ${f.l} ${ix.p10[0]} %, ${f.v} ${ix.p10[1]} %.`, `Attack in the last 10 minutes: ${f.l} ${ix.p10[0]}%, ${f.v} ${ix.p10[1]}%.`) : T('Todavía no hay suficientes fotos por minuto.', 'Not enough per-minute snapshots yet.');
    return `<svg class="mo-g" viewBox="0 0 ${W} ${H2}" preserveAspectRatio="none" role="img" aria-label="${esc(T('Índice AD de Ataque por minuto. ', 'AD Attack Index per minute. ') + resumen)}">
      <line class="eje" x1="4" x2="${W - 4}" y1="${mid}" y2="${mid}"/><line class="ht" x1="${x(45)}" x2="${x(45)}" y1="2" y2="${H2 - 18}"/>
      ${barras}${ahora}<line class="carril" x1="4" x2="${W - 4}" y1="${H2 - 9}" y2="${H2 - 9}"/>${marcas}</svg>
      <div class="mo-gx"><span>0'</span><span>45'</span><span>${fin}'</span></div>
      <p class="mo-ley"><span><i class="a" aria-hidden="true"></i>${T('Ataque: remates, córners y xG', 'Attack: shots, corners and xG')}</span><span><i class="d" aria-hidden="true"></i>${T('Dominio: más pases en el minuto', 'Control: more passes that minute')}</span></p>`;
  }
  const STATS = [['Ball Possession', ['Posesión', 'Possession'], '%'], ['Total Shots', ['Remates', 'Shots']], ['Shots on Goal', ['Al arco', 'On target']], ['Shots insidebox', ['En el área', 'Inside box']], ['Corner Kicks', ['Córners', 'Corners']], ['expected_goals', ['xG', 'xG'], '', 2], ['Fouls', ['Faltas', 'Fouls']], ['Yellow Cards', ['Amarillas', 'Yellow cards']], ['Red Cards', ['Rojas', 'Red cards']], ['Offsides', ['Fuera de juego', 'Offsides']]];
  function tablaStats(f) {
    if (!tieneStats(f)) return `<p class="mo-nd">${recien(f) ? T('Recién empezó: el proveedor suele mandar las primeras estadísticas entre el minuto 5 y el 15. Mientras tanto se ven marcador y eventos.', 'Just started: the provider usually sends the first stats between minute 5 and 15. Score and events meanwhile.') : sinCob(f) ? T('El proveedor no da estadísticas de este partido. Se ven marcador y eventos.', 'The provider has no stats for this match. Score and events are shown.') : T('Esperando la primera foto de estadísticas.', 'Waiting for the first stats snapshot.')}</p>`;
    return `<div class="mo-st">${STATS.map(([k, n, u, d]) => {
      const a = val(f.stats, k, 0), b = val(f.stats, k, 1); if (a == null && b == null) return '';
      const s = (a || 0) + (b || 0), pa = s ? 100 * (a || 0) / s : 50;
      return `<div class="mo-sr"><b>${a == null ? '–' : nf(a, d || 0) + (u || '')}</b><span>${esc(T(n[0], n[1]))}</span><b>${b == null ? '–' : nf(b, d || 0) + (u || '')}</b><i class="mo-sb" aria-hidden="true"><i style="width:${pa.toFixed(1)}%"></i></i></div>`;
    }).join('')}</div>`;
  }
  function listaEventos(f) {
    const ev = eventos(f).filter((e) => e.tipo !== 'otro');
    if (!ev.length) return `<p class="mo-nd">${T('Sin eventos todavía.', 'No events yet.')}</p>`;
    return `<ol class="mo-ev">${ev.slice().reverse().map((e) => `<li class="${e.lado ? 'v' : 'l'} ${e.tipo}"><b>${e.m}'${e.ex ? '+' + e.ex : ''}</b><i aria-hidden="true">${ICONO[e.tipo]}</i><span>${esc(T(NOMBRE_EV[e.tipo][0], NOMBRE_EV[e.tipo][1]))}${e.jug ? ' · ' + esc(e.jug) : ''}</span></li>`).join('')}</ol>`;
  }
  function barraAtaque(f) {
    const ix = indice(f.id);
    if (!ix || !ix.p10) return `<div class="mo-ab nd"><span>${tieneStats(f) ? T('Índice de ataque: juntando fotos…', 'Attack index: collecting snapshots…') : recien(f) ? T('Recién empezó: estadísticas en unos minutos', 'Just started: stats in a few minutes') : sinCob(f) ? T('Sin estadísticas del proveedor', 'No provider stats') : T('Esperando estadísticas', 'Waiting for stats')}</span></div>`;
    return `<div class="mo-ab">
      <b class="l">${ix.p10[0]}%</b><span class="mo-split" aria-hidden="true"><i class="l" style="width:${ix.p10[0]}%"></i><i class="v" style="width:${ix.p10[1]}%"></i></span><b class="v">${ix.p10[1]}%</b>
      <small>${T("Ataque 10'", "Attack 10'")}${ix.pTot ? ` · ${T('partido', 'match')} ${ix.pTot[0]}-${ix.pTot[1]}` : ''}</small></div>`;
  }
  /* Estado del dato (orden V3, V3-06): fresco, demorado, parcial, pausado o sin datos. Nunca se convierte un hueco en cero. */
  function salud(f) {
    if (!VIVO.has(f.estado)) return '';
    const ms = f.stats_hora ? Date.now() - new Date(f.stats_hora).getTime() : null, min = ms == null || !isFinite(ms) ? null : Math.max(0, Math.round(ms / 60000));
    const hace = min == null ? '' : min < 1 ? T(' · hace menos de 1 min', ' · under 1 min ago') : T(` · hace ${min} min`, ` · ${min} min ago`);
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
    return `<div class="mo-lec"><p>${fr.join(' ')}</p><p class="mo-lec-n">${ult} ${T('Texto automático armado solo con datos recibidos (API-Football). Describe lo que pasó; no anticipa goles ni es una recomendación.', 'Automatic text built only from received data (API-Football). Describes what happened; it does not anticipate goals and is not advice.')}</p></div>`;
  }
  function tarjeta(f, grande) {
    const lg = liga(f.liga), vivo = VIVO.has(f.estado), fin = FIN.has(f.estado), fav = FAV.has(f.id), tab = TAB.get(f.id) || 'ataque';
    const [el, ev] = escudo(f.id), cr = (u) => (u ? `<img class="mo-cr" src="${esc(u)}" alt="" width="18" height="18" loading="lazy" onerror="this.remove()">` : '');
    const rojas = (n) => (n ? `<span class="mo-rj" title="${esc(T('Expulsados', 'Sent off'))}: ${n}">${'▮'.repeat(Math.min(n, 3))}</span>` : '');
    const lh = A.ligasHoy && A.ligasHoy(), enCentro = !!(lh && lh.partidos && lh.partidos.some((p) => p.id === f.id));
    const q = esc(`${f.l} ${f.v} ${lg.n} ${nombrePais(lg.pais)}`.toLowerCase());
    return `<article class="mo-c${vivo ? ' vivo' : ''}${grande ? ' grande' : ''}" data-mo-id="${f.id}" data-q="${q}" aria-label="${esc(`${f.l} ${f.gl ?? ''} – ${f.gv ?? ''} ${f.v}`)}">
      <header class="mo-ch">${bandera(lg.pais)}<span class="mo-lg"><b>${esc(lg.n)}</b><small>${esc(nombrePais(lg.pais))}</small></span>
        <span class="mo-mi${vivo ? ' on' : ''}">${vivo && f.estado !== 'HT' ? '<i class="mo-pt" aria-hidden="true"></i>' : ''}${esc(reloj(f))}</span>
        <button type="button" class="mo-fav" data-mo-fav="${f.id}" aria-pressed="${fav}" aria-label="${esc((fav ? T('Quitar de favoritos: ', 'Remove from favourites: ') : T('Agregar a favoritos: ', 'Add to favourites: ')) + f.l + ' – ' + f.v)}">${fav ? '★' : '☆'}</button></header>
      <div class="mo-eq"><span class="l">${cr(el)}<b>${esc(f.l)}</b>${rojas(f.rojas_l)}</span><span class="mo-gs">${vivo || fin ? `${f.gl ?? 0}` : '–'}</span>
        <span class="v">${cr(ev)}<b>${esc(f.v)}</b>${rojas(f.rojas_v)}</span><span class="mo-gs">${vivo || fin ? `${f.gv ?? 0}` : '–'}</span></div>
      ${vivo || fin ? barraAtaque(f) : ''}
      ${vivo || fin ? `<div class="mo-tabs" role="tablist" aria-label="${esc(T('Detalle del partido', 'Match detail'))}">${[['ataque', T('Ataque', 'Attack')], ['stats', T('Estadísticas', 'Stats')], ['eventos', T('Eventos', 'Events')], ['lectura', T('Lectura AD', 'AD reading')]].map(([k, t]) => `<button type="button" role="tab" data-mo-tab="${k}" data-mo-tid="${f.id}" aria-selected="${tab === k}">${t}</button>`).join('')}</div>
      <div class="mo-pn" role="tabpanel">${tab === 'stats' ? tablaStats(f) : tab === 'eventos' ? listaEventos(f) : tab === 'lectura' ? lectura(f) : tieneStats(f) ? grafico(f, grande ? 170 : 110) : `<div class="mo-sinev">${listaEventos(f)}</div>`}</div>` : ''}
      <footer class="mo-cf">${enCentro ? `<a href="#envivo-${f.id}">${T('Centro del partido', 'Match centre')} ›</a>` : ''}${salud(f) || (enCentro ? '' : '<span></span>')}${UI.vista !== 'enfoque' && vivo ? `<button type="button" class="mo-lk" data-mo-foco="${f.id}">${T('Enfocar', 'Focus')}</button>` : ''}</footer></article>`;
  }
  function fila(f) {
    const lg = liga(f.liga), ix = indice(f.id), vivo = VIVO.has(f.estado), fav = FAV.has(f.id);
    return `<div class="mo-f${vivo ? ' vivo' : ''}" data-mo-id="${f.id}" data-q="${esc(`${f.l} ${f.v} ${lg.n} ${nombrePais(lg.pais)}`.toLowerCase())}">
      ${bandera(lg.pais)}<span class="mo-mi${vivo ? ' on' : ''}">${esc(reloj(f))}</span>
      <span class="mo-fe"><b>${esc(f.l)}</b>${f.rojas_l ? '<i class="mo-rj">▮</i>' : ''}</span><span class="mo-fs">${vivo || FIN.has(f.estado) ? `${f.gl ?? 0} - ${f.gv ?? 0}` : '–'}</span><span class="mo-fe v"><b>${esc(f.v)}</b>${f.rojas_v ? '<i class="mo-rj">▮</i>' : ''}</span>
      <span class="mo-fa">${ix && ix.p10 ? `<span class="mo-split" title="${esc(T("Ataque 10'", "Attack 10'"))}: ${ix.p10[0]}-${ix.p10[1]}"><i class="l" style="width:${ix.p10[0]}%"></i><i class="v" style="width:${ix.p10[1]}%"></i></span>` : `<small>${tieneStats(f) ? '…' : recien(f) ? T('empieza', 'starting') : sinCob(f) ? T('sin stats', 'no stats') : ''}</small>`}</span>
      <button type="button" class="mo-fav" data-mo-fav="${f.id}" aria-pressed="${fav}" aria-label="${esc((fav ? T('Quitar de favoritos: ', 'Remove from favourites: ') : T('Agregar a favoritos: ', 'Add to favourites: ')) + f.l + ' – ' + f.v)}">${fav ? '★' : '☆'}</button>
      ${UI.vista === 'compacta' && vivo ? `<button type="button" class="mo-lk" data-mo-foco="${f.id}" aria-label="${esc(T('Enfocar ', 'Focus ') + f.l + ' – ' + f.v)}">›</button>` : ''}</div>`;
  }

  /* ---------- vista ---------- */
  const VISTAS = [['tarjetas', ['Tarjetas', 'Cards']], ['ancho', ['Ancho', 'Wide']], ['compacta', ['Compacta', 'Compact']], ['enfoque', ['Enfoque', 'Focus']]];
  const ORDEN = [['liga', ['Liga', 'League']], ['ataque', ['Más ataque ahora', 'Most attack now']], ['minuto', ['Minuto', 'Minute']]];
  function monitor() {
    if (!leido && !pend) leer();
    const todos = [...R.values()];
    const vivos = todos.filter((f) => VIVO.has(f.estado));
    const porPais = new Map();
    for (const f of vivos) { const p = liga(f.liga).pais || ''; porPais.set(p, (porPais.get(p) || 0) + 1); }
    if (UI.pais && !porPais.has(UI.pais)) UI.pais = '';
    let lista = vivos.filter((f) => (!UI.pais || liga(f.liga).pais === UI.pais) && (!UI.soloFav || FAV.has(f.id)) && (!UI.soloStats || tieneStats(f)));
    const att = (f) => { const ix = indice(f.id); return ix ? ix.nivel : -1; };
    lista.sort(UI.orden === 'ataque' ? (a, b) => att(b) - att(a) : UI.orden === 'minuto' ? (a, b) => (b.minuto || 0) - (a.minuto || 0) : (a, b) => (FAV.has(b.id) - FAV.has(a.id)) || liga(a.liga).nivel - liga(b.liga).nivel || nombrePais(liga(a.liga).pais).localeCompare(nombrePais(liga(b.liga).pais)) || a.liga - b.liga || a.inicio.localeCompare(b.inicio));
    const conSt = vivos.filter(tieneStats).length;
    const prox = todos.filter((f) => !VIVO.has(f.estado) && !FIN.has(f.estado) && Date.parse(f.inicio) > Date.now() - 15 * 60e3).sort((a, b) => a.inicio.localeCompare(b.inicio)).slice(0, 40);
    const term = todos.filter((f) => FIN.has(f.estado) && Date.now() - Date.parse(f.inicio) < 3 * 3600e3);
    const paises = [...porPais].sort((a, b) => b[1] - a[1] || nombrePais(a[0]).localeCompare(nombrePais(b[0])));
    let cuerpo;
    if (!leido && !falla) cuerpo = `<div class="vacio">${T('Conectando con el en vivo…', 'Connecting to live data…')}</div>`;
    else if (falla && !R.size) cuerpo = `<div class="vacio">${T('No se pudo leer el en vivo. Se vuelve a intentar en 1 minuto.', 'Could not read live data. Retrying in 1 minute.')}</div>`;
    else if (!lista.length) cuerpo = `<div class="vacio">${vivos.length ? T('No hay partidos con ese filtro.', 'No matches for that filter.') : T('No hay partidos en juego en este momento.', 'No matches in play right now.')}</div>`;
    else if (UI.vista === 'compacta') cuerpo = `<div class="mo-lista">${lista.map(fila).join('')}</div>`;
    else if (UI.vista === 'enfoque') {
      const foco = lista.find((f) => f.id === UI.foco) || lista.find(tieneStats) || lista[0];
      cuerpo = `<div class="mo-enf"><div class="mo-enf-m">${tarjeta(foco, true)}</div><aside class="mo-enf-l" aria-label="${esc(T('Otros partidos', 'Other matches'))}"><div class="mo-lista">${lista.filter((f) => f !== foco).map(fila).join('')}</div></aside></div>`;
    } else cuerpo = `<div class="mo-grid ${UI.vista === 'ancho' ? 'ancho' : ''}">${lista.map((f) => tarjeta(f)).join('')}</div>`;
    setTimeout(filtrar, 0);
    return `<section class="mo"><nav class="migas"><a href="#partidos">${T('Partidos', 'Matches')}</a><span>›</span><span>${T('En vivo', 'Live')}</span></nav>
      <div class="mo-hd"><h1>${T('En vivo', 'Live')} <span class="mo-n">${nf(vivos.length)}</span></h1>
        <p class="sub">${T(`${nf(vivos.length)} partidos en juego en el mundo, ${nf(conSt)} con estadísticas minuto a minuto.`, `${nf(vivos.length)} matches in play worldwide, ${nf(conSt)} with minute-by-minute stats.`)} </p>
        ${leido ? `<div class="mo-act" role="status"><span class="mo-pt" aria-hidden="true"></span><b>${T('Se actualiza solo cada 1 minuto', 'Updates by itself every minute')}</b><span>${T('Último dato', 'Last data')}: ${hora(leido)}</span><span id="moProx" aria-live="off">${T('Próxima actualización en', 'Next update in')} ${Math.max(0, Math.round((proxima - Date.now()) / 1000))} s</span><i class="mo-actb" aria-hidden="true"><i id="moProxB"></i></i></div>` : ''}</div>
      <div class="mo-bar">
        <label class="mo-bus"><span class="sr">${T('Buscar equipo, liga o país', 'Search team, league or country')}</span><input id="moBuscar" type="search" autocomplete="off" placeholder="${esc(T('Buscar equipo, liga o país', 'Search team, league or country'))}" value="${esc(Q)}"></label>
        <div class="mo-seg" role="group" aria-label="${esc(T('Vista', 'View'))}">${VISTAS.map(([k, t]) => `<button type="button" data-mo-vista="${k}" aria-pressed="${UI.vista === k}">${esc(T(t[0], t[1]))}</button>`).join('')}</div>
        <div class="mo-tg"><button type="button" data-mo-tog="soloFav" aria-pressed="${UI.soloFav}">★ ${T('Favoritos', 'Favourites')} <small>${nf(vivos.filter((f) => FAV.has(f.id)).length)}</small></button>
          <button type="button" data-mo-tog="soloStats" aria-pressed="${UI.soloStats}">${T('Con estadísticas', 'With stats')} <small>${nf(conSt)}</small></button>
          <label class="mo-ord"><span>${T('Orden', 'Sort')}</span><select data-mo-orden="">${ORDEN.map(([k, t]) => `<option value="${k}" ${UI.orden === k ? 'selected' : ''}>${esc(T(t[0], t[1]))}</option>`).join('')}</select></label></div>
      </div>
      <nav class="mo-paises" aria-label="${esc(T('Filtrar por país', 'Filter by country'))}"><button type="button" data-mo-pais="" aria-pressed="${!UI.pais}"><span class="mo-fl mo-gl" aria-hidden="true">◍</span>${T('Todos', 'All')} <small>${nf(vivos.length)}</small></button>${paises.map(([p, n]) => `<button type="button" data-mo-pais="${esc(p)}" aria-pressed="${UI.pais === p}">${bandera(p)}${esc(nombrePais(p))} <small>${nf(n)}</small></button>`).join('')}</nav>
      <p class="nota" id="moBuscarN" role="status" aria-live="polite"></p>
      ${cuerpo}
      ${prox.length ? `<details class="mo-más"><summary>${T('Empiezan pronto', 'Starting soon')} (${nf(prox.length)})</summary><div class="mo-lista">${prox.map(fila).join('')}</div></details>` : ''}
      ${term.length ? `<details class="mo-más"><summary>${T('Terminados hace poco', 'Recently finished')} (${nf(term.length)})</summary><div class="mo-lista">${term.map(fila).join('')}</div></details>` : ''}
      <p class="nota">${T('Ataque = Índice AD de Ataque, propio: remates (más peso si van al arco o salen del área), córners y xG de cada minuto, en el gráfico local arriba y visitante abajo; ● gol, ▮ roja. Es descriptivo, no una probabilidad ni un pronóstico. Fuente de los datos: API-Football. Banderas: API-Football.', 'Attack = our own AD Attack Index: shots (weighted more when on target or from inside the box), corners and xG each minute; home above, away below; ● goal, ▮ red card. Descriptive, not a probability or forecast. Data source: API-Football. Flags: API-Football.')} <a href="#envivo-clasica">${T('Ver la lista anterior', 'Previous list')}</a></p></section>`;
  }
  function filtrar() {
    const q = Q.trim().toLowerCase(), app = document.getElementById('app'); if (!app) return;
    let n = 0;
    app.querySelectorAll('.mo [data-q]').forEach((e) => { const ok = !q || e.dataset.q.includes(q); e.hidden = !ok; if (ok) n++; });
    const st = document.getElementById('moBuscarN'); if (st) st.textContent = q ? (n ? T(`${nf(n)} partidos encontrados`, `${nf(n)} matches found`) : T('Ningún partido con ese nombre.', 'No match with that name.')) : '';
  }

  /* ---------- eventos de la interfaz ---------- */
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'moBuscar') { Q = e.target.value; filtrar(); } });
  document.addEventListener('change', (e) => { const t = e.target; if (t && t.dataset && t.dataset.moOrden != null) { UI.orden = t.value; guardar(); A.rerender(); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-mo-vista],[data-mo-tog],[data-mo-pais],[data-mo-fav],[data-mo-tab],[data-mo-foco]'); if (!b || !b.closest('.mo')) return;
    const d = b.dataset;
    if (d.moVista) UI.vista = d.moVista;
    else if (d.moTog) UI[d.moTog] = !UI[d.moTog];
    else if (d.moPais != null) UI.pais = d.moPais;
    else if (d.moFav) { const id = Number(d.moFav); if (FAV.has(id)) FAV.delete(id); else FAV.add(id); }
    else if (d.moTab) TAB.set(Number(d.moTid), d.moTab);
    else if (d.moFoco) { UI.foco = Number(d.moFoco); UI.vista = 'enfoque'; }
    guardar(); A.rerender();
    if (d.moFoco) scrollTo({top: 0});
  });

  /* ---------- enganche: #envivo = monitor, #envivo-<id> = Live Match Center, #envivo-clasica = lista anterior ---------- */
  const prev = A.V.envivo;
  A.V.envivo = (arg) => {
    if (arg && /^\d+$/.test(arg)) return prev ? prev(arg) : '';
    if (arg === 'clasica') return prev ? prev('') : '';
    return monitor();
  };
  A.monitorVivo = {indice, leer, UI};
})();
