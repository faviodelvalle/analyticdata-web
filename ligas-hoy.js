/* LIGAS EN CURSO · AD Analytics (pedido de FAVIO del 2026-12-08, plan Pro de API-Football)
   "Darle prioridad a las ligas que todavía tienen competencia activa dentro de las principales ligas del mundo."
   - data/ligas_hoy.json lo arma build/api_football_ligas.py en la rutina de 3 h: partidos de ayer a +7 días de las
     ligas principales que tienen partidos en esa ventana, con marcador y minuto de lo que se estaba jugando.
   - #hoy pasa a mostrar: En vivo ahora, pestañas Ayer / Hoy / Mañana / 7 días y los partidos agrupados por liga,
     en el orden de prioridad del demo (FAVIO 8-dic): Champions y Europa League, 5 grandes, sus copas, Argentina y Brasil.
   - Si el partido también está en nuestra base (football-data.org) se enlaza con su análisis. Los de la base que
     API-Football no trae se siguen mostrando abajo, así no se pierde nada de lo anterior.
   - Si el archivo no existe o falla, #hoy queda exactamente como antes (datos-hoy.js). */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V) return;
  const {S, V, esc} = A;
  const vHoyBase = V.hoy;
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const nf = (x) => Number(x).toLocaleString(loc());
  const diaLoc = (d) => d.toLocaleDateString('en-CA');
  const hora = (iso) => new Date(iso).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const VIVO = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP']);
  const FIN = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);
  const EST = {NS: 'Programado', TBD: 'A confirmar', '1H': 'Primer tiempo', HT: 'Entretiempo', '2H': 'Segundo tiempo', ET: 'Alargue', BT: 'Descanso del alargue',
    P: 'Penales', SUSP: 'Suspendido', INT: 'Interrumpido', FT: 'Finalizado', AET: 'Final con alargue', PEN: 'Final por penales', PST: 'Postergado',
    CANC: 'Cancelado', ABD: 'Abandonado', AWD: 'Adjudicado', WO: 'Sin presentación', LIVE: 'En juego'};
  const BASE_C = {39: 'PL', 140: 'PD', 135: 'SA', 78: 'BL1', 61: 'FL1', 71: 'BSA', 2: 'CL', 40: 'ELC', 88: 'DED', 94: 'PPL'};   /* 30-dic: Championship, Eredivisie y Primeira también se enlazan con nuestra base */

  let LH = null, cargando = false, ultimaCarga = 0;
  function cargar(forzar) {
    if (cargando || (!forzar && LH && Date.now() - ultimaCarga < 5 * 60e3)) return;
    cargando = true;
    fetch('data/ligas_hoy.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).then((d) => {
      cargando = false; ultimaCarga = Date.now();
      if (d && Array.isArray(d.partidos)) { LH = d; LH.L = new Map(d.ligas.map((l) => [l.id, l])); for (const [k, f] of VAF) { const p = LH.partidos.find((q) => q.id === k); if (p && !filaVieja(f, p)) Object.assign(p, {st: f.estado, gl: f.gl, gv: f.gv, min: f.minuto}); } if (hayVentanaViva()) leerVivo(); if (/^#(hoy|envivo)/.test(location.hash)) A.rerender(); }
    }).catch(() => { cargando = false; ultimaCarga = Date.now(); });
  }
  A.ligasHoy = () => LH;

  /* ---------- en vivo minuto a minuto (tabla pública vivo_af de Supabase, función vivo-apif cada 1 min) ----------
     Si la función todavía no está activa, la consulta falla en silencio y queda lo del archivo (cada 3 h). */
  const VAF = new Map();   // id API-Football -> fila de vivo_af (minuto, marcador, rojas, remates, xG...)
  let vafHora = 0, vafPend = false, vafOk = null, vafFallo = false;
  /* V15 (30-dic): salud de la lectura. "dato" es la hora en que el servidor recibió el marcador, no la hora en que lo leímos.
     Si la lectura falla (sin red, 429, 5xx) se conserva el último estado válido y se reintenta a 1, 2, 4 y hasta 5 minutos. */
  const SAL = {lecturas: 0, fallos: 0, n429: 0, seguidos: 0, codigo: null, dato: 0, prox: 0};
  function falloVivo(codigo) {
    SAL.fallos++; SAL.seguidos++; SAL.codigo = codigo; if (codigo === 429) SAL.n429++;
    SAL.prox = Date.now() + Math.min(5, 2 ** (SAL.seguidos - 1)) * 60e3 * (1 + Math.random() / 4);   /* con azar: si se cae el servidor, no vuelven todos juntos */
    pintarFresca();
  }
  /* una fila del servidor todavía en NS no pisa un estado que el archivo ya conoce (postergado, terminado...) */
  const filaVieja = (f, p) => f.estado === 'NS' && p.st !== 'NS';
  A.vivoAF = (idApi) => VAF.get(Number(idApi)) || null;
  function hayVentanaViva() {
    if (!LH) return false; const t = Date.now(), P = UIH.alc === 'todas' && AG ? LH.partidos.concat(AG.partidos) : LH.partidos;
    return P.some((p) => { const d = Date.parse(p.f); return d - 10 * 60e3 < t && t < d + 150 * 60e3; });
  }
  function leerVivo() {
    const cfg = window.AD_CUENTAS_CONFIG; if (!cfg || !cfg.url || vafPend || vafOk === false || Date.now() < SAL.prox - 2000) return;
    vafPend = true;
    /* lectura compartida con las demás pantallas (datos-vivo.js); acá interesan los que ya empezaron o empiezan en 15 minutos */
    window.AD_VIVO.leer()
      .then((F) => F.filter((f) => !(Date.parse(f.inicio) > Date.now() + 15 * 60e3)), (e) => { if (e === 'red') throw e; if (e === 404) vafOk = false; falloVivo(e); return null; })
      .then((filas) => {
        vafPend = false; if (!Array.isArray(filas)) return; vafOk = true; vafHora = Date.now(); SAL.lecturas++; SAL.seguidos = 0; SAL.codigo = null; SAL.prox = 0;
        for (const f of filas) { const t = Date.parse(f.actualizado); if (t > SAL.dato) SAL.dato = t; }
        let cambio = false;
        for (const f of filas) {
          const ant = VAF.get(Number(f.id)); if (ant && ant.actualizado !== f.actualizado && /^#(partido|ficha)/.test(location.hash)) cambio = true;
          VAF.set(Number(f.id), f);
          const p = LH && LH.partidos.find((q) => q.id === Number(f.id));
          if (p && !filaVieja(f, p) && (p.st !== f.estado || p.gl !== f.gl || p.gv !== f.gv || p.min !== f.minuto)) {
            Object.assign(p, {st: f.estado, gl: f.gl ?? p.gl, gv: f.gv ?? p.gv, hl: f.hl ?? p.hl, hv: f.hv ?? p.hv, min: f.minuto ?? p.min, ex: f.extra ?? undefined}); cambio = true;
          }
        }
        /* todas las vistas que usan nuestra base (Partidos > En vivo, tarjetas, #envivo viejo, ficha) toman marcador y minuto en vivo */
        try { if (S.P && LH) { const L2 = LH.partidos.map((q) => ({...q})); enlazar(L2); for (const q of L2) { const f = VAF.get(q.id); if (!q.base || !f) continue; const b = S.P.find((x) => x.id === q.base); if (!b || b.st === 'FINISHED') continue;
          const st = VIVO.has(f.estado) ? (f.estado === 'HT' ? 'PAUSED' : 'IN_PLAY') : FIN.has(f.estado) ? 'FINISHED' : null; if (!st) continue;
          if (b.st !== st || b.gl !== f.gl || b.gv !== f.gv || b.min !== f.minuto) { Object.assign(b, {st, gl: f.gl ?? 0, gv: f.gv ?? 0, min: f.minuto, vivoAF: true}); cambio = true; } } } } catch (e) { /* sin base */ }
        if ((cambio || /^#envivo/.test(location.hash)) && /^#(hoy|partido|ficha|envivo|partidos|agenda)/.test(location.hash) && !document.querySelector('#app input:focus')) A.rerender();
      pintarFresca();
      }).catch(() => { vafPend = false; falloVivo('red'); if (!vafFallo) { vafFallo = true; if (/^#envivo/.test(location.hash)) A.rerender(); } });
  }
  setInterval(() => { if (!document.hidden && /^#(hoy|partido|ficha|envivo|partidos|agenda|inicio|analytics)/.test(location.hash) && hayVentanaViva()) leerVivo(); }, 60e3);
  const leerYa = () => { if (/^#(hoy|partido|ficha|envivo|partidos|agenda|inicio|analytics)/.test(location.hash) && hayVentanaViva()) leerVivo(); };
  window.addEventListener('hashchange', leerYa); setTimeout(leerYa, 1500);
  A.vivoAFHora = () => vafHora;
  A.vivoSalud = () => ({...SAL, lectura: vafHora, conectado: vafOk, filas: VAF.size});
  cargar();
  /* mientras la pantalla #hoy está abierta, se vuelve a leer el archivo cada 5 minutos */
  setInterval(() => { if (/^#hoy/.test(location.hash) && !document.hidden) cargar(); }, 60e3);

  /* ---------- V15: agenda completa del proveedor (herramientas/agenda_todas.py, 0 consultas extra) ----------
     Solo hora, estado y marcador. Se baja al abrir #hoy; de las ligas no elegidas no se piden estadísticas. */
  let AG = null, agPend = false, agHora = 0, agFallo = false;
  function cargarAgenda(forzar) {
    if (agPend || (!forzar && agHora && Date.now() - agHora < 5 * 60e3)) return;
    agPend = true;
    fetch('data/agenda_todas.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => {
      if (!d || !Array.isArray(d.partidos)) throw new Error('formato');
      const cr = (e) => [e[0], e[1], `https://media.api-sports.io/football/teams/${e[0]}.png`];
      AG = d; AG.L = new Map(d.ligas.map((l) => [l.id, {...l, logo: `https://media.api-sports.io/football/leagues/${l.id}.png`}]));
      for (const p of AG.partidos) { p.l = cr(p.l); p.v = cr(p.v); }
      agFallo = false;
    }).catch(() => { agFallo = true; }).finally(() => { agPend = false; agHora = Date.now(); if (hayVentanaViva()) leerVivo(); if (/^#(hoy|admin)/.test(location.hash) && !document.querySelector('#app input:focus')) A.rerender(); });
  }
  A.agendaTodas = () => { cargarAgenda(); return AG; };
  const ligaDe = (id) => (LH && LH.L.get(id)) || (AG && AG.L.get(id)) || {id, n: 'Competición ' + id, pais: ''};
  /* cobertura de estadísticas que declara el proveedor: true, false o null si no la informa */
  const conEstad = (lg) => { const c = AG && AG.L.get(lg) && AG.L.get(lg).cob; return c ? !!c[2] : null; };

  /* ---------- V15: estado real del partido ----------
     vivo · desc (entretiempo) · prog · fin · parado (postergado, cancelado, suspendido, interrumpido, abandonado)
     sinconf: el último dato es viejo. Nunca se muestra "en vivo" con un dato de más de 15 minutos. */
  const PARADO = new Set(['PST', 'CANC', 'ABD', 'SUSP', 'INT']), VIEJO = 15 * 60e3;
  const hArch = () => (LH ? Date.parse(LH.generado.replace(' UTC', 'Z').replace(' ', 'T')) : 0);
  const horaDato = (p) => { const v = VAF.get(p.id); return Math.max(v ? Date.parse(v.actualizado) || 0 : 0, p.c ? Date.parse(p.c) : hArch()); };
  function conVivo(p) {   // aplica la fila en vivo solo si es más nueva que el archivo
    const v = VAF.get(p.id); if (!v || !p.c || Date.parse(v.actualizado) < Date.parse(p.c)) return p;
    return {...p, st: v.estado, gl: v.gl ?? p.gl, gv: v.gv ?? p.gv, min: v.minuto ?? p.min, ex: v.extra ?? undefined};
  }
  function estadoDe(p) {
    if (PARADO.has(p.st)) return 'parado'; if (FIN.has(p.st)) return 'fin';
    if (VIVO.has(p.st)) return p.estim || Date.now() - horaDato(p) > VIEJO ? 'sinconf' : p.st === 'HT' || p.st === 'BT' ? 'desc' : 'vivo';
    return p.st !== 'TBD' && Date.now() - Date.parse(p.f) > VIEJO ? 'sinconf' : 'prog';
  }
  A.estadoPartidoAF = (p) => estadoDe(conVivo(p));
  function haceTxt(t) { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 90 ? `hace ${s} s` : s < 5400 ? `hace ${nf(Math.round(s / 60))} min` : `hace ${nf(Math.round(s / 3600))} h`; }
  function frescaHTML() {
    const enJuego = [...VAF.values()].some((f) => ['1H', '2H', 'ET', 'P', 'LIVE', 'HT', 'BT'].includes(f.estado) && Date.now() - Date.parse(f.inicio) < 4 * 3600e3);
    const hoyAG = UIH.alc === 'todas' && AG && AG.dias[new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)], tA = (hoyAG && Date.parse(hoyAG.consultado)) || hArch();
    const arch = `Agenda ${haceTxt(tA)}, se renueva cada 3 horas.`;
    if (SAL.seguidos) { const q = SAL.codigo === 429 ? 'demasiados pedidos (429)' : SAL.codigo === 'red' ? 'sin conexión' : `error ${SAL.codigo}`, m = Math.max(1, Math.ceil((SAL.prox - Date.now()) / 60e3));
      return ['mal', `En vivo sin actualizar: ${q}. ${SAL.dato ? `Se muestra el último dato válido, de las ${hora(new Date(SAL.dato).toISOString())}. ` : ''}Reintento en ${nf(m)} min.`, arch]; }
    if (!SAL.dato && SAL.lecturas) return ['ok', `En vivo conectado, leído ${haceTxt(vafHora)}. Todavía no hay partidos seguidos en juego.`, arch];
    if (!SAL.dato) return ['esp', hayVentanaViva() ? 'Conectando con el en vivo…' : 'Sin partidos en ventana de juego ahora.', arch];
    if (enJuego && Date.now() - SAL.dato > 5 * 60e3) return ['atr', `Dato en vivo atrasado: el último llegó ${haceTxt(SAL.dato)}.`, arch];
    return ['ok', enJuego ? `Marcador en vivo actualizado ${haceTxt(SAL.dato)}.` : `Último dato del servidor ${haceTxt(SAL.dato)}. Pasa a cada 1 minuto cuando empieza un partido.`, arch];
  }
  function pintarFresca() { const e = document.getElementById('lhFresca'); if (!e || !LH) return; const [c, a, b] = frescaHTML(); e.className = 'lh-fr ' + c; e.firstElementChild.textContent = a; e.lastElementChild.textContent = b; }
  /* si un partido cambia de estado solo por el paso del tiempo (dato viejo, inicio sin confirmar), se redibuja #hoy */
  let ULT = null;
  setInterval(() => { pintarFresca(); if (ULT && !document.hidden && /^#hoy/.test(location.hash) && !document.querySelector('#app input:focus') && ULT.ps.some((p) => estadoDe(p) !== ULT.e.get(p.id))) A.rerender(); }, 10e3);

  /* ---------- enlace con nuestra base (para abrir el análisis del partido) ---------- */
  const RUIDO = new Set(['fc', 'cf', 'ac', 'as', 'sc', 'ssc', 'afc', 'club', 'de', 'del', 'la', 'le', 'calcio', 'football', 'futbol', 'cd', 'ud', 'rc', 'sv', 'vfb', 'vfl', 'tsg', 'fsv', 'bc', 'rcd', 'ca', 'ec', 'se', 'fbpa', 'sad', '1', '04', '05', '1899', '1846', '1910', '1848', '1909', 'hotspur', 'united', 'city']);
  const toks = (n) => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter((t) => t.length > 2 && !RUIDO.has(t));
  const parecido = (a, b) => { const x = toks(a), y = new Set(toks(b)); return x.some((t) => y.has(t) || [...y].some((u) => u.length > 4 && t.length > 4 && (u.startsWith(t) || t.startsWith(u)))); };
  const nomBase = (id) => { const e = S.E && S.E[id]; return e ? `${e.n || ''} ${e.s || ''}` : ''; };
  A.enlacesBase = () => { if (!LH || !S.P) return []; const L = LH.partidos.map((p) => ({...p})); enlazar(L); return L.filter((p) => p.base); };
  A.idBaseDeApi = (idApi) => { if (!LH) return null; const L = LH.partidos.map((p) => ({...p})); enlazar(L); const p = L.find((q) => q.id === Number(idApi)); return p && p.base ? p.base : null; };
  A.idApiDeBase = (idBase) => { if (!LH) return null; const L = LH.partidos.map((p) => ({...p})); enlazar(L); const p = L.find((q) => q.base === Number(idBase)); return p ? p.id : null; };
  A.baseDeApi = (idApi) => { if (!LH) return null; const L = LH.partidos.map((p) => ({...p})); enlazar(L); const p = L.find((q) => q.id === Number(idApi)); return p && p.base ? p.base : null; };
  /* para AD Live (envivo.js): id de nuestra base -> datos en vivo de API-Football */
  A.vivoDeBase = (idBase) => {
    if (!LH) return null;
    const L = LH.partidos.map((p) => ({...p})); enlazar(L);
    const p = L.find((q) => q.base === Number(idBase)); if (!p) return null;
    const f = VAF.get(p.id);
    const st = f ? f.estado : p.st, min = f ? f.minuto : p.min;
    if (!VIVO.has(st) && !FIN.has(st)) return null;
    const n = (x) => (x == null || x === '' ? null : Number(x));
    return {idApi: p.id, estado: st, minuto: FIN.has(st) ? 90 : min, marcador: [n(f ? f.gl : p.gl) || 0, n(f ? f.gv : p.gv) || 0],
      rojas: f ? [n(f.rojas_l) || 0, n(f.rojas_v) || 0] : [0, 0], remates: f && f.remates_l != null ? [n(f.remates_l), n(f.remates_v)] : null,
      xg: f && f.xg_l != null ? [n(f.xg_l), n(f.xg_v)] : null, hora: f ? Date.parse(f.actualizado) : null, eventos: (f && f.eventos) || []};
  };
  function enlazar(lista) {
    const usados = new Set();
    for (const p of lista) {
      const c = BASE_C[p.lg]; if (!c || !S.P) continue;
      const t = Date.parse(p.f);
      const b = S.P.find((q) => q.c === c && !usados.has(q.id) && Math.abs(Date.parse(q.f) - t) < 3 * 3600e3 && parecido(p.l[1], nomBase(q.l)) && parecido(p.v[1], nomBase(q.v)));
      if (b) { p.base = b.id; usados.add(b.id); }
    }
    return usados;
  }

  /* ---------- vista ---------- */
  const TABS = [['ayer', 'Ayer', -1], ['', 'Hoy', 0], ['manana', 'Mañana', 1], ['semana', 'Próximos 7 días', null]];
  const escudo = (u) => (u ? `<img class="crest sm" src="${esc(u)}" alt="" loading="lazy" width="20" height="20" onerror="this.remove()">` : '');
  const PAIS = {World: 'Internacional', 'South-Africa': 'Sudáfrica', England: 'Inglaterra', Spain: 'España', Italy: 'Italia', Germany: 'Alemania', France: 'Francia', Brazil: 'Brasil', Netherlands: 'Países Bajos',
    Belgium: 'Bélgica', Turkey: 'Turquía', Mexico: 'México', USA: 'Estados Unidos', 'Saudi-Arabia': 'Arabia Saudita', Portugal: 'Portugal', Argentina: 'Argentina', Paraguay: 'Paraguay', Uruguay: 'Uruguay', Colombia: 'Colombia', Chile: 'Chile'};
  const pais = (x) => PAIS[x] || x;
  A.paisES = pais;
  function fila(p) {
    const ed = estadoDe(p), vivo = ed === 'vivo' || ed === 'desc', fin = ed === 'fin', dud = ed === 'sinconf';
    const centro = p.gl != null && (vivo || fin || (dud && VIVO.has(p.st))) ? `<b>${p.gl} - ${p.gv}</b>` : `<b>${hora(p.f)}</b>`;
    let est = EST[p.st] || p.st;
    if (vivo && p.min != null && p.st !== 'HT') est = `${p.min}'${p.ex ? '+' + p.ex : ''}`;
    if (dud) est = VIVO.has(p.st) ? `Sin confirmar · ${p.st === 'HT' ? 'ET' : p.min != null ? p.min + "'" : 'en juego'} a las ${hora(new Date(horaDato(p)).toISOString())}` : 'Inicio sin confirmar';
    if (p.st === 'PEN' && p.pl != null) est += ` (${p.pl}-${p.pv})`;
    /* puesto en la liga + termómetro (forma-liga.js), solo si hay previa: las ligas sin previa no se llenan de «s/d» */
    const pfH = (i, n) => { const o = A.puestoForma && A.puestoForma(p.id, i, n); return o ? A.pfChip(o) : ''; };
    const nom = (e, i) => { const c = pfH(i, e[1]); return c ? `<span class="hy-nm"><span>${esc(e[1])}</span>${c}</span>` : `<span>${esc(e[1])}</span>`; };
    const eq = (e, lado) => `<span class="hy-e${lado ? ' l' : ''}">${lado ? `${nom(e, 0)}${escudo(e[2])}` : `${escudo(e[2])}${nom(e, 1)}`}</span>`;
    const cuerpo = `${eq(p.l, true)}<span class="hy-m${vivo ? ' vivo' : ''}">${centro}<small>${vivo ? '<i class="lh-pt" aria-hidden="true"></i>' : ''}${esc(est)}</small></span>${eq(p.v, false)}`;
    const Lg = ligaDe(p.lg), propia = !!(LH && LH.L.has(p.lg)), q = esc(`${p.l[1]} ${p.v[1]} ${Lg.n || ''} ${pais(Lg.pais || '')}`.toLowerCase());
    const fv = VAF.get(p.id), conSt = !!(fv && Array.isArray(fv.stats) && fv.stats.length), conCu = !!(fv && fv.cuotas_act), ficha = !!(A.fichaAF && A.fichaAF(p.id));
    const marcas = `<span class="lh-dis">${!propia ? (conEstad(p.lg) === false ? '<i>Sin estadísticas del proveedor</i>' : '<i>Agenda y marcador</i>') : conSt ? '<i class="ok">Stats en vivo</i>' : vivo ? '<i>Marcador y eventos</i>' : ficha ? '<i>Previa completa</i>' : ''}${conCu ? '<i class="ok">Cuotas en vivo</i>' : ''}</span>`;
    const datos = `data-lh-id="${p.id}" data-lh-lg="${p.lg}" data-q="${q}"`;
    if (!propia) return vivo ? `<a class="hy lh-f" ${datos} href="#envivo" aria-label="${esc(p.l[1])} contra ${esc(p.v[1])}: abrir En vivo">${cuerpo}<span class="lh-an">En vivo ›</span>${marcas}</a>` : `<div class="hy lh-f" ${datos}>${cuerpo}<span class="lh-an"></span>${marcas}</div>`;
    if (vivo || (fin && A.V.envivo && Date.now() - Date.parse(p.f) < 6 * 3600e3)) return `<a class="hy lh-f" ${datos} href="#envivo-${p.id}" aria-label="${esc(p.l[1])} contra ${esc(p.v[1])}: abrir Live Match Center">${cuerpo}<span class="lh-an">${vivo ? 'En vivo ›' : 'Resumen ›'}</span>${marcas}</a>`;
    return p.base ? `<a class="hy lh-f" ${datos} href="#partido-${p.base}" aria-label="${esc(p.l[1])} contra ${esc(p.v[1])}: ver análisis">${cuerpo}<span class="lh-an">Análisis ›</span>${marcas}</a>` : ficha ? `<a class="hy lh-f" ${datos} href="#ficha-${p.id}" aria-label="${esc(p.l[1])} contra ${esc(p.v[1])}: ver ${(A.fichaAF(p.id) || {}).prev ? 'análisis' : 'ficha'}">${cuerpo}<span class="lh-an">${(A.fichaAF(p.id) || {}).prev ? 'Análisis' : 'Ficha'} ›</span>${marcas}</a>` : `<div class="hy lh-f" ${datos}>${cuerpo}${marcas}</div>`;
  }
  /* Orden Slip & UX, punto 2 (FAVIO 8-dic): agrupado por país y competición, favoritas arriba, banderas, filtro por estado y competición, buscador */
  const BANDERA = {England: 'gb-eng', Spain: 'es', Italy: 'it', Germany: 'de', France: 'fr', Brazil: 'br', Argentina: 'ar', Netherlands: 'nl', Portugal: 'pt', Belgium: 'be', Turkey: 'tr', Mexico: 'mx', USA: 'us', Paraguay: 'py', Uruguay: 'uy', Colombia: 'co', Chile: 'cl', 'Saudi-Arabia': 'sa'};
  const bandera = (pa) => (BANDERA[pa] ? `<img class="lh-fl" src="https://media.api-sports.io/flags/${BANDERA[pa]}.svg" alt="" width="20" height="14" loading="lazy" onerror="this.remove()">` : pa === 'World' ? '<span class="lh-fl w" aria-hidden="true">🌐</span>' : '');
  const FAVK = 'ad_ligas_fav'; let FAV; try { FAV = new Set(JSON.parse(localStorage.getItem(FAVK) || '[]')); } catch (e) { FAV = new Set(); }
  const UIH = (() => { try { return Object.assign({est: 'todos', comp: '', q: '', alc: 'elegidas'}, JSON.parse(localStorage.getItem('ad_hoy_alc') || '{}'), JSON.parse(sessionStorage.getItem('ad_hoy_ui') || '{}')); } catch (e) { return {est: 'todos', comp: '', q: '', alc: 'elegidas'}; } })();
  const guardaUI = () => { try { sessionStorage.setItem('ad_hoy_ui', JSON.stringify(UIH)); localStorage.setItem('ad_hoy_alc', JSON.stringify({alc: UIH.alc})); } catch (e) { /* privado */ } };
  function seccionLiga(id, ps) {
    const L = ligaDe(id), nv = ps.filter((p) => /^(vivo|desc)$/.test(estadoDe(p))).length, fav = FAV.has(id);
    return `<section class="lh-g" data-lh-sec="${id}" aria-label="${esc(L.n)}"><h3 class="lh-t">${L.logo ? `<img src="${esc(L.logo)}" alt="" width="22" height="22" loading="lazy" onerror="this.remove()">` : ''}<span>${esc(L.n)}</span><small>${nf(ps.length)} ${ps.length === 1 ? 'partido' : 'partidos'}${nv ? ` · <b class="lh-v">${nf(nv)} en vivo</b>` : ''}</small>
      <button type="button" class="lh-fav" data-lh-fav="${id}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de' : 'Agregar a'} ligas favoritas: ${esc(L.n)}">${fav ? '★' : '☆'}</button></h3>
      <div class="hy-l">${ps.map(fila).join('')}</div></section>`;
  }
  function grupos(lista) {
    const porLiga = new Map();
    for (const p of lista) { if (!porLiga.has(p.lg)) porLiga.set(p.lg, []); porLiga.get(p.lg).push(p); }
    const ids = LH.ligas.map((l) => l.id).filter((id) => porLiga.has(id)), ya = new Set(ids);
    if (AG) ids.push(...AG.ligas.filter((l) => porLiga.has(l.id) && !ya.has(l.id)).sort((a, b) => pais(a.pais).localeCompare(pais(b.pais), 'es') || a.n.localeCompare(b.n, 'es')).map((l) => l.id));
    let h = '';
    const favs = ids.filter((id) => FAV.has(id));
    if (favs.length) h += `<h2 class="lh-nv">★ Tus ligas favoritas</h2>${favs.map((id) => seccionLiga(id, porLiga.get(id))).join('')}`;
    const porPais = new Map();
    for (const id of ids.filter((x) => !FAV.has(x))) { const pa = ligaDe(id).pais; if (!porPais.has(pa)) porPais.set(pa, []); porPais.get(pa).push(id); }
    for (const [pa, ls] of porPais) h += `<div class="lh-pais" data-lh-pais="${esc(pa)}"><h2 class="lh-nv">${bandera(pa)}${esc(pais(pa))}</h2>${ls.map((id) => seccionLiga(id, porLiga.get(id))).join('')}</div>`;
    return h;
  }
  /* buscador: filtra en la pantalla sin redibujar (no pierde el foco del teclado) */
  function filtrarBusqueda() {
    const q = (UIH.q || '').trim().toLowerCase(), app = document.getElementById('app'); if (!app) return;
    let n = 0;
    app.querySelectorAll('.lh-f[data-q]').forEach((a) => { const ok = !q || a.dataset.q.includes(q); a.hidden = !ok; if (ok) n++; });
    app.querySelectorAll('.lh-g[data-lh-sec], .lh-vivo').forEach((sec) => { sec.hidden = !!q && !sec.querySelector('.lh-f[data-q]:not([hidden])'); });
    app.querySelectorAll('.lh-pais').forEach((pa) => { pa.hidden = !!q && !pa.querySelector('.lh-g:not([hidden])'); });
    const st = document.getElementById('lhBuscarN'); if (st) st.textContent = q ? (n ? `${nf(n)} ${n === 1 ? 'partido encontrado' : 'partidos encontrados'}` : 'No hay partidos con ese nombre en este día. Probá otra pestaña.') : '';
  }
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'lhBuscar') { UIH.q = e.target.value; guardaUI(); filtrarBusqueda(); } });
  document.addEventListener('change', (e) => { const t = e.target; if (t && t.dataset && t.dataset.lhComp != null) { UIH.comp = t.value; guardaUI(); A.rerender(); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-lh-est],[data-lh-fav],[data-lh-alc],[data-lh-ag]'); if (!b) return;
    if (b.dataset.lhAg != null) { cargarAgenda(true); return; }
    if (b.dataset.lhAlc != null) { UIH.alc = b.dataset.lhAlc; UIH.comp = ''; guardaUI(); if (hayVentanaViva()) leerVivo(); }
    else if (b.dataset.lhEst != null) { UIH.est = b.dataset.lhEst; guardaUI(); }
    else { const id = Number(b.dataset.lhFav); if (FAV.has(id)) FAV.delete(id); else FAV.add(id); try { localStorage.setItem(FAVK, JSON.stringify([...FAV])); } catch (er) { /* lleno */ } }
    A.rerender();
  });
  window.addEventListener('hashchange', () => { if (/^#hoy/.test(location.hash)) setTimeout(filtrarBusqueda, 0); });

  V.hoy = (arg) => {
    if (!LH) { cargar(); return vHoyBase(arg); }
    cargarAgenda();
    const tab = TABS.find((t) => t[0] === (arg || '')) || TABS[1];
    const ref = new Date(); if (tab[2]) ref.setDate(ref.getDate() + tab[2]);
    const hoyL = diaLoc(new Date()), fin7 = new Date(); fin7.setDate(fin7.getDate() + 7);
    const enDia = (p) => { const d = diaLoc(new Date(p.f)); return tab[2] == null ? d >= hoyL && d <= diaLoc(fin7) : d === diaLoc(ref); };
    const elegidos = LH.partidos.filter(enDia), idsE = new Set(LH.partidos.map((p) => p.id));
    const otros = AG && tab[2] != null ? AG.partidos.filter((p) => !idsE.has(p.id) && enDia(p)).map(conVivo) : [];
    const todas = UIH.alc === 'todas' && tab[2] != null, delDia = todas ? elegidos.concat(otros).sort((x, y) => x.f.localeCompare(y.f)) : elegidos;
    const cuenta = {todos: delDia.length, vivo: 0, desc: 0, prog: 0, fin: 0, parado: 0, sinconf: 0, sincob: 0}, EDO = new Map();
    for (const p of delDia) { const e = estadoDe(p); EDO.set(p.id, e); cuenta[e]++; if (conEstad(p.lg) === false) cuenta.sincob++; }
    ULT = {ps: delDia, e: EDO};
    if (UIH.est === 'prox') UIH.est = 'prog';
    if (!cuenta[UIH.est]) UIH.est = ['vivo', 'desc', 'prog', 'fin', 'parado'].includes(UIH.est) ? UIH.est : 'todos';
    if (UIH.comp && !delDia.some((p) => String(p.lg) === String(UIH.comp))) UIH.comp = '';
    const lista = delDia.filter((p) => (UIH.est === 'todos' || (UIH.est === 'sincob' ? conEstad(p.lg) === false : EDO.get(p.id) === UIH.est)) && (!UIH.comp || String(p.lg) === String(UIH.comp))).map((p) => ({...p}));
    const compsDia = [...new Set(delDia.map((p) => p.lg))].map(ligaDe).sort((x, y) => LH.L.has(y.id) - LH.L.has(x.id) || (LH.L.has(x.id) ? 0 : x.n.localeCompare(y.n, 'es')));
    setTimeout(filtrarBusqueda, 0);
    const usados = enlazar(lista);
    const vivos = tab[2] === 0 && UIH.est === 'todos' && !UIH.comp ? (todas ? LH.partidos.concat(otros) : LH.partidos).filter((p) => /^(vivo|desc)$/.test(estadoDe(p))) : [];
    const [frC, frA, frB] = frescaHTML();
    const dAR = new Date(ref.getTime() - 3 * 3600e3).toISOString().slice(0, 10), DA = AG && AG.dias && AG.dias[dAR];
    const alcance = tab[2] == null ? '' : `<div class="lh-alc" role="group" aria-label="Qué partidos mostrar"><button type="button" data-lh-alc="elegidas" aria-pressed="${!todas}">Ligas elegidas <small>${nf(elegidos.length)}</small></button><button type="button" data-lh-alc="todas" aria-pressed="${todas}">Todas las disponibles <small>${AG ? nf(elegidos.length + otros.length) : '…'}</small></button></div>
      ${todas ? (agFallo && !AG ? `<p class="lh-fr mal"><span>No se pudo leer la agenda completa. Se muestran las ligas elegidas.</span> <button type="button" class="btn" data-lh-ag="1">Reintentar</button></p>` : DA && DA.recibidos != null ? `<p class="nota">Alcance real: API-Football informó ${nf(DA.unicos)} partidos para ese día (consulta de las ${hora(DA.consultado)}). No es todo el fútbol del mundo, es lo que cubre el proveedor. De las ligas no elegidas mostramos hora, estado y marcador, sin estadísticas ni probabilidades.</p>` : AG ? '<p class="nota">La agenda completa de este día todavía no se descargó. Se muestran las ligas elegidas.</p>' : '<p class="nota">Cargando la agenda completa…</p>') : ''}`;
    const CH = [['todos', 'Todos'], ['vivo', 'En juego'], ['desc', 'Descanso'], ['prog', 'Programados'], ['fin', 'Finalizados'], ['parado', 'Aplazados', 'Postergados, cancelados, suspendidos o interrumpidos'], ['sinconf', 'Sin confirmar', 'El último dato recibido tiene más de 15 minutos'], ['sincob', 'Sin estadísticas', 'El proveedor no cubre estadísticas de esa competición']].filter(([k]) => !/^sin/.test(k) || cuenta[k]);
    /* partidos de la base que API-Football no trajo (solo en Ayer/Hoy/Mañana) */
    const resto = tab[2] == null ? [] : (S.P || []).filter((q) => diaLoc(new Date(q.f)) === diaLoc(ref) && !usados.has(q.id) && Object.values(BASE_C).includes(q.c) && !LH.partidos.some((p) => BASE_C[p.lg] === q.c && Math.abs(Date.parse(p.f) - Date.parse(q.f)) < 3 * 3600e3 && parecido(p.l[1], nomBase(q.l))));
    const nomEq = (id) => esc((S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || '?');
    const filaBase = (q) => `<a class="hy lh-f" href="#partido-${q.id}"><span class="hy-e l"><span>${nomEq(q.l)}</span></span><span class="hy-m">${q.gl != null ? `<b>${q.gl} - ${q.gv}</b>` : `<b>${hora(q.f)}</b>`}<small>${q.gl != null ? 'Finalizado' : 'Programado'}</small></span><span class="hy-e"><span>${nomEq(q.v)}</span></span><span class="lh-an">Análisis ›</span></a>`;
    const titulo = tab[2] == null ? 'Próximos 7 días' : tab[2] === 0 ? 'Partidos de hoy' : tab[2] === 1 ? 'Partidos de mañana' : 'Partidos de ayer';
    const fecha = tab[2] == null ? '' : ref.toLocaleDateString(loc(), {weekday: 'long', day: 'numeric', month: 'long'});
    return `<nav class="migas"><a href="#partidos">Partidos</a><span>›</span><span>${esc(titulo)}</span></nav>
      <h1>${esc(titulo)}</h1>
      <p class="sub">${fecha ? esc(fecha) + ', en tu hora local. ' : ''}${nf(lista.length)} ${lista.length === 1 ? 'partido' : 'partidos'} de ${((n) => `${nf(n)} ${n === 1 ? (todas ? 'competición' : 'liga principal que sigue en competencia') : todas ? 'competiciones' : 'ligas principales que siguen en competencia'}`)(new Set(lista.map((p) => p.lg)).size)}. Fuente: API-Football.</p>
      <p class="lh-fr ${frC}" id="lhFresca" role="status"><span>${esc(frA)}</span> <small>${esc(frB)}</small></p>
      <nav class="lh-tabs" aria-label="Elegir día">${TABS.map((t) => `<a href="#hoy${t[0] ? '-' + t[0] : ''}" aria-current="${t === tab ? 'page' : 'false'}">${esc(t[1])}</a>`).join('')}</nav>
      ${alcance}
      <div class="lh-ctl">
        <label class="lh-bus"><span class="sr">Buscar equipo o competición</span><input id="lhBuscar" type="search" inputmode="search" autocomplete="off" placeholder="Buscar equipo o competición" value="${esc(UIH.q || '')}"></label>
        <div class="lh-est" role="group" aria-label="Estado del partido">${CH.map(([k, t, ti]) => `<button type="button" ${ti ? `title="${esc(ti)}"` : ''} data-lh-est="${k}" aria-pressed="${UIH.est === k}">${k === 'vivo' && cuenta.vivo ? '<i class="lh-pt" aria-hidden="true"></i>' : ''}${t} <small>${nf(cuenta[k])}</small></button>`).join('')}</div>
        <label class="lh-comp"><span>Competición</span><select data-lh-comp=""><option value="">Todas (${nf(compsDia.length)})</option>${compsDia.map((l) => `<option value="${l.id}" ${String(UIH.comp) === String(l.id) ? 'selected' : ''}>${esc(l.n)} · ${esc(pais(l.pais))}</option>`).join('')}</select></label>
        <p class="nota" id="lhBuscarN" role="status" aria-live="polite"></p>
      </div>
      ${vivos.length ? `<section class="lh-vivo" aria-label="En vivo"><h2><i class="lh-pt" aria-hidden="true"></i>En vivo ahora · ${nf(vivos.length)}</h2><div class="hy-l">${vivos.map((p) => ({...p})).map(fila).join('')}</div></section>` : ''}
      ${lista.length ? grupos(lista) : `<div class="vacio">${delDia.length ? 'No hay partidos con ese filtro en este día.' : todas ? 'No hay partidos informados para este día.' : 'No hay partidos de las ligas principales en este día.'}</div>`}
      ${resto.length ? `<h2 class="lh-nv">Otros partidos de nuestra base</h2><div class="hy-l">${resto.map(filaBase).join('')}</div>` : ''}
      <details class="lh-act"><summary>Ligas en curso (${nf(LH.ligas.length)}) y ligas sin partidos esta semana</summary>
        <p>${LH.ligas.map((l) => `${esc(l.n)} (${nf(l.partidos)})`).join(' · ')}</p>
        <p class="nota">Sin partidos entre ayer y dentro de 7 días (temporada terminada o en pausa): ${esc((LH.sin_actividad || []).join(', ') || 'ninguna')}.</p></details>
      <p class="nota">${vafOk ? 'Marcadores y minutos en vivo: se actualizan cada 1 minuto.' : 'Marcadores y minutos: se actualizan cada 3 horas; el minuto en vivo es el del momento de la actualización.'} Tocá un partido con "Análisis" para ver nuestras probabilidades. Fuente: API-Football.</p>`;
  };

  /* #envivo (FAVIO 8-dic 14:48: "no se actualizan los partidos en vivo"): la pantalla En vivo lee vivo_af cada minuto.
     Solo Champions, Europa y las ligas del demo. Mantiene el encabezado y el selector de la vista original. */
  const vEnvivoPrev = V.envivo;
  const CERRADOS = new Set();   // paneles que la persona cerró: siguen cerrados aunque la pantalla se redibuje cada minuto
  document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.dataset && d.dataset.lhpan) { const id = Number(d.dataset.lhpan); if (d.open) CERRADOS.delete(id); else CERRADOS.add(id); } }, true);
  const ST_CORTA = [['Total Shots', 'Remates'], ['Shots on Goal', 'Al arco'], ['Corner Kicks', 'Córners'], ['Yellow Cards', 'Amarillas'], ['Red Cards', 'Rojas'], ['Ball Possession', 'Posesión'], ['expected_goals', 'xG']];
  V.envivo = (arg) => {
    if (!LH) return vEnvivoPrev ? vEnvivoPrev(arg) : '';
    let cab = '';
    try { const h = vEnvivoPrev ? vEnvivoPrev(arg) : ''; const i = h.indexOf('<p class="sub">'); cab = i > 0 ? h.slice(0, i) : '<h1>En vivo</h1>'; } catch (e) { cab = '<h1>En vivo</h1>'; }
    const L = LH.partidos.map((p) => ({...p})); enlazar(L);
    /* si no se pudo leer el en vivo (la versión dentro de Claude no deja conectarse a Supabase), los que ya empezaron según el horario van igual arriba */
    if (!vafOk) for (const p of L) { const d = Date.parse(p.f); if (p.st === 'NS' && d < Date.now() && Date.now() - d < 115 * 60e3) { p.st = Date.now() - d > 45 * 60e3 && Date.now() - d < 62 * 60e3 ? 'HT' : (Date.now() - d < 47 * 60e3 ? '1H' : '2H'); p.min = Math.min(90, Math.round((Date.now() - d) / 60e3) - (Date.now() - d > 62 * 60e3 ? 17 : 0)); p.estim = true; } }
    const vivos = L.filter((p) => VIVO.has(p.st)).sort((a, b) => (LH.L.get(a.lg) || {}).nivel - (LH.L.get(b.lg) || {}).nivel || a.f.localeCompare(b.f));
    const t = Date.now();
    const prox = L.filter((p) => !VIVO.has(p.st) && !FIN.has(p.st) && Date.parse(p.f) > t - 15 * 60e3 && Date.parse(p.f) < t + 3 * 3600e3);
    const term = L.filter((p) => FIN.has(p.st) && Date.parse(p.f) > t - 4 * 3600e3);
    const extra = (p) => {
      const f = VAF.get(p.id); if (!f) return '';
      const S = Array.isArray(f.stats) ? f.stats : [];
      const val = (k) => { const x = S.find((z) => z[0] === k); return x ? [x[1] ?? 0, x[2] ?? 0] : null; };
      const partes = ST_CORTA.map(([k, n]) => { const v = val(k); return v ? `${n} <b>${esc(v[0])}-${esc(v[1])}</b>` : ''; }).filter(Boolean);
      if (!partes.length && (f.rojas_l || f.rojas_v)) partes.push(`Rojas <b>${f.rojas_l || 0}-${f.rojas_v || 0}</b>`);
      const ev = (Array.isArray(f.ev) ? f.ev : []).filter((e) => e[3] === 'Goal' || (e[3] === 'Card' && /Red|Second/i.test(e[4] || '')));
      const evs = ev.map((e) => `${e[0]}'${e[1] ? '+' + e[1] : ''} ${e[3] === 'Goal' ? '⚽' : '🟥'} ${esc(e[5] || '')}`).join(' · ');
      return partes.length || evs ? `<p class="lh-vs">${partes.join(' · ')}${evs ? `${partes.length ? '<br>' : ''}${evs}` : ''}</p>` : '';
    };
    /* 1X2 en vivo con momentos (jugada.js, hilo del Plan Maestro): previa, cada gol y actual */
    const evol = (p) => { try { const b = p.base && ((S.byId && S.byId.get(p.base)) || (S.P || []).find((x) => x.id === p.base)); const h = b && A.jugada && A.jugada.evol1x2 ? A.jugada.evol1x2(b) || '' : ''; return A.sinStyle ? A.sinStyle(h) : h; } catch (e) { return ''; } };
    const hace = vafHora ? Math.round((t - vafHora) / 60e3) : null;
    return `${cab}<p class="sub">Las ligas y copas que seguimos${A.ligasHoy && A.ligasHoy() ? ` (${(A.ligasHoy().ligas || []).length + (A.ligasHoy().sin_actividad || []).length})` : ''}, con las cinco grandes, Argentina y Brasil. ${vafOk ? `Se actualiza solo cada 1 minuto (última lectura ${hace != null ? `hace ${nf(Math.max(0, hace))} min` : 'recién'}).` : (!vafFallo && vafOk === null ? 'Conectando con el en vivo…' : 'No se pudo conectar con el en vivo desde esta versión: el minuto es estimado por el horario y el marcador no se actualiza. Para verlo en vivo de verdad, abrí la web de GitHub: faviodelvalle.github.io/analyticdata-web/#envivo')}</p>
      ${vivos.length ? `<section class="lh-vivo" aria-label="En vivo"><h2><i class="lh-pt" aria-hidden="true"></i>En juego · ${nf(vivos.length)}</h2><div class="hy-l">${vivos.map((p) => fila(p) + extra(p) + (A.panelAF ? `<details class="lh-pan" data-lhpan="${p.id}" ${CERRADOS.has(p.id) ? '' : 'open'}><summary>Panel completo: 1X2 en vivo, estadísticas, proyección, eventos y alineaciones</summary>${evol(p)}${A.panelAF(p.id)}</details>` : '')).join('')}</div></section>` : `<div class="vacio">No hay partidos de las ligas principales en juego en este momento.</div>`}
      ${prox.length ? `<h2 class="lh-nv">Empiezan en las próximas 3 horas</h2><div class="hy-l">${prox.map(fila).join('')}</div>` : ''}
      ${term.length ? `<h2 class="lh-nv">Terminados hace poco</h2><div class="hy-l">${term.map((p) => fila(p) + extra(p)).join('')}</div>` : ''}
      <p class="nota">Minuto, marcador, goles y tarjetas cada 1 minuto; estadísticas de Champions cada 2 minutos. Fuente: API-Football. Tocá un partido para ver el análisis o la ficha completa.</p>`;
  };

  const I = window.ADI18N;
  if (I && I.frases) I.frases('en', {'Ligas elegidas': 'Selected leagues', 'Todas las disponibles': 'All available', 'En juego': 'In play', 'Descanso': 'Half-time', 'Programados': 'Scheduled', 'Aplazados': 'Postponed', 'Sin confirmar': 'Unconfirmed', 'Sin estadísticas': 'No stats', 'Agenda y marcador': 'Schedule and score', 'Sin estadísticas del proveedor': 'No provider stats', 'Inicio sin confirmar': 'Kick-off unconfirmed', 'Reintentar': 'Retry', 'En vivo ahora': 'Live now',
    'Ayer': 'Yesterday', 'Mañana': 'Tomorrow', 'Próximos 7 días': 'Next 7 days', 'Partidos de mañana': "Tomorrow's matches", 'Partidos de ayer': "Yesterday's matches",
    'Análisis ›': 'Analysis ›', 'Otros partidos de nuestra base': 'Other matches in our database', 'No hay partidos de las ligas principales en este día.': 'No matches from the main leagues on this day.',
    'Copas europeas': 'European cups', 'Copas internacionales': 'International cups', 'Otras ligas principales': 'Other top leagues', 'Segundas divisiones': 'Second divisions', 'Las 5 grandes de Europa': "Europe's big 5", 'Argentina y Brasil': 'Argentina and Brazil', 'Copas nacionales': 'Domestic cups',
    'Primer tiempo': 'First half', 'Segundo tiempo': 'Second half', 'Alargue': 'Extra time', 'Penales': 'Penalties', 'Final con alargue': 'Full time (a.e.t.)', 'Final por penales': 'Full time (pens)', 'A confirmar': 'TBC'});

  const st = document.createElement('style');
  st.textContent = `.lh-alc{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border:1px solid #26313a;border-radius:14px;margin:0 0 8px;max-width:460px}
.lh-alc button{min-height:44px;border:0;border-radius:10px;background:transparent;color:#cfe0ff;font:600 14px Inter,sans-serif;cursor:pointer;padding:4px 8px}.lh-alc button small{color:#9fb3d4;font-weight:600}.lh-alc button[aria-pressed=true]{background:#00E5FF;color:#04121f}.lh-alc button[aria-pressed=true] small{color:#04121f}.lh-alc button:focus-visible,.lh-est button:focus-visible{outline:2px solid #00E5FF;outline-offset:2px}
.lh-fr{font-size:13px;color:#cfe0ff;margin:4px 0 8px;padding-left:16px;position:relative}.lh-fr::before{content:'';position:absolute;left:0;top:.42em;width:8px;height:8px;border-radius:50%;background:#8c9ab6}.lh-fr small{color:#9fb3d4;font-size:12px}.lh-fr.ok::before{background:#37c46f}.lh-fr.atr::before{background:#ffd166}.lh-fr.mal::before{background:#ff5a6e}
@media(max-width:600px){.lh-ctl .lh-est{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.lh-ctl .lh-est button{flex-direction:column-reverse;justify-content:center;gap:0;padding:4px 0;border-radius:10px;font-size:11px;letter-spacing:-.01em;line-height:1.2;text-align:center;min-height:48px;position:relative}.lh-ctl .lh-est button small{font-size:14px;color:#e8f0ff}.lh-est .lh-pt{position:absolute;top:6px;right:4px}}
.lh-g{content-visibility:auto;contain-intrinsic-size:auto 160px}
.lh-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px;padding-bottom:2px}
.lh-tabs a{flex:none;min-height:44px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;border:1px solid #2E4A78;color:#cfe0ff;text-decoration:none;font-size:14px;font-weight:600}
.lh-tabs a[aria-current=page]{background:#00E5FF;color:#04121f;border-color:#00E5FF}
.lh-ctl{display:grid;gap:8px;margin:0 0 12px}.lh-bus input{width:100%;min-height:44px;border-radius:12px;border:1px solid #2E4A78;background:#0b1424;color:#e8f0ff;padding:0 14px;font:15px Inter,sans-serif}.lh-bus input:focus-visible{outline:2px solid #00E5FF;outline-offset:1px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.lh-est{display:flex;flex-wrap:wrap;gap:6px}.lh-est button{min-height:44px;padding:0 12px;border-radius:999px;border:1px solid #2E4A78;background:transparent;color:#cfe0ff;font:600 14px Inter,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:6px}.lh-est button small{color:#8fb4e6;font-weight:600}.lh-est button[aria-pressed=true]{background:#123055;border-color:#00E5FF;color:#fff}
.lh-comp{display:grid;gap:4px;font-size:13px;color:#9fb3d4}.lh-comp select{min-height:44px;border-radius:12px;border:1px solid #2E4A78;background:#0b1424;color:#e8f0ff;padding:0 10px;font:15px Inter,sans-serif;max-width:100%}
@media(min-width:768px){.lh-ctl{grid-template-columns:minmax(0,1fr) auto;align-items:end}.lh-bus{grid-column:1/-1}}
.lh-fl{width:20px;height:14px;object-fit:cover;border-radius:2px;margin-right:8px;vertical-align:-1px}.lh-fl.w{width:auto;height:auto}
.lh-fav{margin-left:auto;min-width:44px;min-height:44px;border:0;background:transparent;color:#ffd166;font-size:22px;cursor:pointer;border-radius:10px}.lh-fav:focus-visible{outline:2px solid #00E5FF}
.lh-dis{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:2px 12px}.lh-dis:empty{display:none}.lh-dis i{font-style:normal;font-size:12px;color:#9fb3d4}.lh-dis i.ok{color:#5ee0b0}.lh-dis i.ok::before{content:'✓ '}
[hidden]{display:none!important}
.lh-nv{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#8fb4e6;margin:18px 0 6px}
.lh-g{margin:0 0 12px}.lh-t{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15px;margin:6px 0}.lh-t img{background:#fff;border-radius:4px;padding:1px;object-fit:contain}
.lh-t small{font-weight:400;font-size:12px;color:#8c9ab6}.lh-v{color:#ff5a6e}
.hy.lh-f{grid-template-columns:minmax(0,1fr) 96px minmax(0,1fr) 72px}.lh-an{font-size:12px;color:var(--cy,#00E5FF);text-align:right}
.hy-m.vivo b{color:#37c46f}.lh-pt{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff5a6e;margin-right:5px;vertical-align:middle;animation:lhp 1.4s infinite}
@keyframes lhp{50%{opacity:.3}}@media(prefers-reduced-motion:reduce){.lh-pt{animation:none}}
.lh-vivo{border:1px solid #5a2a3a;background:#1a1424;border-radius:12px;padding:8px 10px;margin-bottom:12px}.lh-vivo h2{font-size:14px;margin:2px 0 8px}
.lh-pan{margin:0 0 12px;border:1px solid #22304d;border-radius:12px;padding:0 10px;background:#0c1426}.lh-pan>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:700;color:#00E5FF}.lh-pan .pan{margin:0;border:0;padding:0;background:none}
.lh-vs{margin:-2px 0 8px;padding:0 10px 6px;font-size:12px;color:#b9c6e2;line-height:1.6}.lh-vs b{color:#e8f0ff}
.lh-act{margin:16px 0 8px;font-size:13px;color:#b9c6e2}.lh-act summary{cursor:pointer;min-height:44px;display:flex;align-items:center}
@media(max-width:760px){.hy.lh-f{grid-template-columns:minmax(0,1fr) 82px minmax(0,1fr)}.lh-an{grid-column:1/-1;text-align:center}.hy.lh-f .hy-e span{font-size:13px}}
@media(min-width:768px) and (max-width:1199px){.lh-g .hy-l{display:grid;grid-template-columns:1fr 1fr;gap:6px}.lh-g .hy.lh-f{grid-template-columns:minmax(0,1fr) 80px minmax(0,1fr)}.lh-g .lh-an{grid-column:1/-1;text-align:center}}
@media(min-width:1200px){.lh-g .hy-l{display:grid;grid-template-columns:1fr 1fr;gap:6px}}`;
  document.head.appendChild(st);
})();

/* FICHA COMPLETA DEL PARTIDO · API-Football Pro (FAVIO 8-dic: "alineaciones, nombres, número, estadísticas más completas")
   data/fichas_af.json (build/api_football_fichas.py): bajas, alineaciones con número, posición y DT, estadísticas del
   partido, eventos con minuto y estadísticas por jugador. Se muestra arriba en el análisis del partido (#partido-<id>)
   y en #ficha-<id API-Football> para los partidos que no están en nuestra base. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V) return;
  const {esc} = A;
  let FA = null;
  fetch('data/fichas_af.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && d.fichas) { FA = d; if (/^#(partido|ficha|hoy|admin|envivo|prepartido)/.test(location.hash)) A.rerender(); } }).catch(() => {});
  /* la ficha se completa con lo que llega en vivo cada minuto (vivo_af): estado, marcador, TODAS las estadísticas y TODOS los eventos */
  A.fichaAF = (idApi) => {
    const f = (FA && FA.fichas[String(idApi)]) || null, v = A.vivoAF && A.vivoAF(idApi);
    if (!v) return f;
    const vAct = Date.parse(v.actualizado || 0), fAct = f ? Date.parse(f.act || 0) : 0;
    if (f && vAct <= fAct) return f;
    const o = Object.assign({lg: v.liga, f: v.inicio, l: v.l, v: v.v}, f || {}, {st: v.estado, min: v.minuto, gl: v.gl, gv: v.gv, act: v.actualizado, vivoAF: true});
    if (Array.isArray(v.stats) && v.stats.length) o.stats = v.stats;
    if (Array.isArray(v.ev)) o.ev = v.ev;
    return o;
  };
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const hora = (iso) => new Date(iso).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const POS = {G: 'Arquero', D: 'Defensor', M: 'Mediocampista', F: 'Delantero'};
  const STAT = {'Shots on Goal': 'Remates al arco', 'Shots off Goal': 'Remates afuera', 'Total Shots': 'Remates', 'Blocked Shots': 'Remates bloqueados', 'Shots insidebox': 'Remates dentro del área',
    'Shots outsidebox': 'Remates fuera del área', Fouls: 'Faltas', 'Corner Kicks': 'Córners', Offsides: 'Fuera de juego', 'Ball Possession': 'Posesión', 'Yellow Cards': 'Amarillas', 'Red Cards': 'Rojas',
    'Goalkeeper Saves': 'Atajadas', 'Total passes': 'Pases', 'Passes accurate': 'Pases precisos', 'Passes %': 'Precisión de pases', expected_goals: 'Goles esperados (xG)', goals_prevented: 'Goles evitados', 'Free Kicks': 'Tiros libres'};
  const ORDEN_ST = ['expected_goals', 'Ball Possession', 'Total Shots', 'Shots on Goal', 'Shots insidebox', 'Corner Kicks', 'Fouls', 'Yellow Cards', 'Red Cards', 'Goalkeeper Saves', 'Total passes', 'Passes %', 'Offsides'];
  const TIPO_BAJA = {'Missing Fixture': 'Baja', Questionable: 'Duda'};
  const MOTIVO = {Injury: 'Lesión', Suspended: 'Suspendido', 'Red Card': 'Expulsión', 'Yellow Cards': 'Acumulación de amarillas', Illness: 'Enfermedad', 'Knee Injury': 'Lesión de rodilla',
    'Hamstring Injury': 'Lesión en isquiotibiales', 'Muscle Injury': 'Lesión muscular', 'Ankle Injury': 'Lesión de tobillo', 'Groin Injury': 'Lesión en la ingle', 'Calf Injury': 'Lesión en el gemelo',
    'Thigh Injury': 'Lesión en el muslo', 'Foot Injury': 'Lesión en el pie', 'Back Injury': 'Lesión de espalda', 'Hip Injury': 'Lesión de cadera', 'Shoulder Injury': 'Lesión de hombro', Knock: 'Golpe', 'Coach\'s decision': 'Decisión técnica', 'Inactive': 'Inactivo'};
  const EVT = {'Normal Goal': 'Gol', 'Own Goal': 'Gol en contra', Penalty: 'Gol de penal', 'Missed Penalty': 'Penal errado', 'Yellow Card': 'Amarilla', 'Red Card': 'Roja', 'Second Yellow card': 'Doble amarilla'};
  const nfL = (n) => n.toLocaleString(loc());
  const MERC_ES = {'Match Winner': 'Resultado final (1X2)', 'Home/Away': 'Ganador sin empate', 'Second Half Winner': 'Resultado del 2.º tiempo', 'Asian Handicap': 'Hándicap asiático',
    'Goals Over/Under': 'Total de goles', 'Goals Over/Under First Half': 'Goles del 1.er tiempo', 'Goals Over/Under - Second Half': 'Goles del 2.º tiempo', 'HT/FT Double': 'Entretiempo / final',
    'Both Teams Score': 'Ambos marcan', 'Exact Score': 'Resultado exacto', 'Highest Scoring Half': 'Tiempo con más goles', 'Correct Score - First Half': 'Resultado exacto del 1.er tiempo',
    'Double Chance': 'Doble oportunidad', 'First Half Winner': 'Resultado del 1.er tiempo', 'Total - Home': 'Goles del local', 'Total - Away': 'Goles del visitante',
    'Asian Handicap First Half': 'Hándicap asiático 1.er tiempo', 'Double Chance - First Half': 'Doble oportunidad 1.er tiempo', 'Double Chance - Second Half': 'Doble oportunidad 2.º tiempo',
    'Both Teams Score - First Half': 'Ambos marcan en el 1.er tiempo', 'Both Teams To Score - Second Half': 'Ambos marcan en el 2.º tiempo', 'Odd/Even': 'Goles pares o impares',
    'Home win both halves': 'Local gana los dos tiempos', 'Away win both halves': 'Visitante gana los dos tiempos', 'Exact Goals Number': 'Cantidad exacta de goles', 'To Win Either Half': 'Gana algún tiempo',
    'Home Team Exact Goals Number': 'Goles exactos del local', 'Away Team Exact Goals Number': 'Goles exactos del visitante', 'Results/Both Teams Score': 'Resultado y ambos marcan',
    'First 10 min Winner': 'Resultado a los 10 minutos', 'Corners 1x2': 'Más córners (1X2)', 'Corners Over Under': 'Total de córners', 'Exact Goals Number - First Half': 'Goles exactos del 1.er tiempo',
    'Home Team Total Goals(1st Half)': 'Goles del local en el 1.er tiempo', 'Away Team Total Goals(1st Half)': 'Goles del visitante en el 1.er tiempo', 'Home Team Total Goals(2nd Half)': 'Goles del local en el 2.º tiempo',
    'Away Team Total Goals(2nd Half)': 'Goles del visitante en el 2.º tiempo', 'Draw No Bet (1st Half)': 'Sin empate 1.er tiempo', 'Draw No Bet (2nd Half)': 'Sin empate 2.º tiempo',
    'Home team will score in both halves': 'Local marca en los dos tiempos', 'Away team will score in both halves': 'Visitante marca en los dos tiempos', 'To Score in Both Halves': 'Hay gol en los dos tiempos',
    'Corners Asian Handicap': 'Hándicap de córners', 'Home Corners Over/Under': 'Córners del local', 'Away Corners Over/Under': 'Córners del visitante', 'Own Goal': 'Gol en contra',
    '1x2 - 60 minutes': 'Resultado a los 60 minutos', '1x2 - 30 minutes': 'Resultado a los 30 minutos', 'Total Corners (1st Half)': 'Córners del 1.er tiempo', 'Corners. Odd/Even': 'Córners pares o impares',
    'Cards Over/Under': 'Total de tarjetas', 'Cards Asian Handicap': 'Hándicap de tarjetas', 'Home Team Total Cards': 'Tarjetas del local', 'Away Team Total Cards': 'Tarjetas del visitante',
    'Anytime Goal Scorer': 'Marca en cualquier momento', 'First Goal Scorer': 'Primer goleador', 'Home Anytime Goal Scorer': 'Local: marca en cualquier momento', 'Away Anytime Goal Scorer': 'Visitante: marca en cualquier momento',
    'Home First Goal Scorer': 'Local: primer goleador', 'Away First Goal Scorer': 'Visitante: primer goleador', 'Player to Score or Assist': 'Marca o asiste', 'Home Player Shots': 'Local: remates por jugador',
    'Away Player Shots': 'Visitante: remates por jugador', 'Away Player Shots On Target Total': 'Visitante: remates al arco por jugador', 'Home Player Shots On Target Total': 'Local: remates al arco por jugador',
    'Away Player Shots Total': 'Visitante: remates totales por jugador', 'Home Player Shots Total': 'Local: remates totales por jugador', 'First Card Received (3 way)': 'Primera tarjeta'};
  const VAL_ES = (v) => String(v).replace(/^Over /, 'Más de ').replace(/^Under /, 'Menos de ').replace(/^Home\b/, 'Local').replace(/^Away\b/, 'Visitante').replace(/^Draw\b/, 'Empate').replace(/\/Draw\b/, '/Empate').replace(/\/Home\b/, '/Local').replace(/\/Away\b/, '/Visitante').replace(/^Yes$/, 'Sí').replace(/\/Yes$/, '/Sí').replace(/\/No$/, '/No').replace(/^Odd$/, 'Impar').replace(/^Even$/, 'Par');
  const num = (v) => (v == null ? null : typeof v === 'string' ? parseFloat(v) : v);

  function alineacion(a) {
    const li = (j) => `<li><span class="fa-n">${esc(j[0] ?? '–')}</span><span class="fa-j">${esc(j[1] || '')}</span><span class="fa-p">${esc(POS[j[2]] || j[2] || '')}</span></li>`;
    return `<div class="fa-eq"><h4>${a.logo ? `<img src="${esc(a.logo)}" alt="" width="22" height="22" loading="lazy" onerror="this.remove()">` : ''}${esc(a.eq)} <small>${esc(a.form || '')}</small></h4>
      <p class="nota">DT: ${esc(a.dt || 's/d')}</p><ol class="fa-l">${a.xi.map(li).join('')}</ol>
      <details><summary>Suplentes (${a.sup.length})</summary><ol class="fa-l">${a.sup.map(li).join('')}</ol></details></div>`;
  }
  /* Proyección simple en vivo (FAVIO 8-dic 15:20: "la cantidad de córners que van y la probabilidad de más o menos").
     Ritmo observado mezclado con un ritmo previo (30 minutos de peso) y Poisson para lo que falta. Es una estimación propia
     y transparente; el recálculo completo de probabilidades lo hace el motor de AD Analytics. */
  const poisCola = (lam, k) => { let p = Math.exp(-lam), c = p; for (let i = 1; i <= k; i++) { p *= lam / i; c += p; } return Math.max(0, 1 - c); };   // P(X > k)
  function proyeccionVivo(f) {
    const m = Math.max(1, Math.min(95, Number(f.min) || 0)), resto = Math.max(0, 94 - m);
    const S = f.stats || [], v = (t) => { const x = S.find((z) => z[0] === t); return x ? (num(x[1]) || 0) + (num(x[2]) || 0) : null; };
    const pc = (x) => (100 * x).toLocaleString(loc(), {maximumFractionDigits: 0}) + '%';
    const filas = [];
    const bloque = (nombre, actual, previo90, lineas) => {
      if (actual == null) return;
      const ritmo = (actual + previo90 * 30 / 90) / (m + 30), lam = ritmo * resto, esp = actual + lam;
      filas.push(`<tr><th scope="row">${nombre}</th><td><b>${actual}</b></td><td>${esp.toLocaleString(loc(), {maximumFractionDigits: 1})}</td>${lineas.map((L) => `<td>${actual > L ? '<b>✓</b>' : pc(poisCola(lam, Math.floor(L - actual)))}</td>`).join('')}</tr>`);
    };
    const goles = (Number(f.gl) || 0) + (Number(f.gv) || 0);
    filas.push('');
    bloque('Partido', goles, 2.7, [0.5, 1.5, 2.5, 3.5, 4.5]);
    const g = filas.pop(); filas.length = 0; if (g) filas.push(g);
    const tabla = (titulo, lineas, cont) => `<div class="scroll"><table class="t fa-pv"><thead><tr><th>${titulo}</th><th>Van</th><th>Esperado al final</th>${lineas.map((L) => `<th>Más de ${String(L).replace('.', ',')}</th>`).join('')}</tr></thead><tbody>${cont}</tbody></table></div>`;
    const tg = tabla('Goles', [0.5, 1.5, 2.5, 3.5, 4.5], filas.join(''));
    filas.length = 0; bloque('Partido', v('Corner Kicks'), 10, [7.5, 8.5, 9.5, 10.5, 11.5]); const tc = filas.length ? tabla('Córners', [7.5, 8.5, 9.5, 10.5, 11.5], filas.join('')) : '';
    filas.length = 0; const am = v('Yellow Cards'); bloque('Partido', am, 4.2, [2.5, 3.5, 4.5, 5.5, 6.5]); const tt = filas.length ? tabla('Amarillas', [2.5, 3.5, 4.5, 5.5, 6.5], filas.join('')) : '';
    return `${tg}${tc}${tt}<p class="nota">Minuto ${m}. "Van" es lo que lleva el partido; el % es la probabilidad de terminar por encima de cada línea según el ritmo del partido mezclado con un promedio de referencia (goles 2,7, córners 10, amarillas 4,2 por partido). Estimación propia y simple, se recalcula sola cada minuto. No es una recomendación de apuesta.</p>`;
  }
  /* FAVIO 12-dic: análisis completo también en partidos fuera de la base del modelo (copas FIFA, ligas nuevas):
     cómo llega cada equipo, su liga, últimos partidos, momento y estadísticas promedio. Datos: f.prev (build/api_football_previa.py) */
  function previa(f) {
    const P = f.prev; if (!P || !P.eq || P.eq.length !== 2) return '';
    const pais = (x) => (A.paisES ? A.paisES(x) : x);
    const [a, b] = P.eq, n1 = (x) => (x == null ? '—' : Number(x).toLocaleString(loc(), {maximumFractionDigits: 1}));
    const chips = (s) => `<span class="pv-fo" aria-label="Forma: ${esc(s || '')}">${[...(s || '')].slice(0, 10).map((c) => `<i class="pv-${c}">${c}</i>`).join('')}</span>`;
    const mom = (e) => { const m = e.momento || {}; if (m.p5 == null) return '—'; const d = m.p5ant == null ? null : m.p5 - m.p5ant; return `${m.p5} de 15 pts${d == null ? '' : d > 0 ? ` <b class="pv-up">▲ ${d}</b>` : d < 0 ? ` <b class="pv-dn">▼ ${-d}</b>` : ' <b>=</b>'}`; };
    const ESTADO = (e) => { const m = e.momento || {}; if (m.p5 == null) return '—'; return m.p5 >= 12 ? 'En alza' : m.p5 >= 9 ? 'Bien' : m.p5 >= 6 ? 'Irregular' : 'En baja'; };
    const racha = (e) => { const m = e.momento || {}; if (!m.racha) return '—'; const t = {V: 'ganados', E: 'empatados', D: 'perdidos'}[m.racha[0]]; return `${m.racha.slice(1)} ${t} seguidos${m.sin_perder > 1 && m.racha[0] !== 'V' ? ` · ${m.sin_perder} sin perder` : ''}`; };
    const lg = (e) => { const L = e.liga; if (!L) return '—'; return L.pos ? `${L.pos}.º de ${L.equipos}${L.grupo && L.equipos < 25 && /zona|group|grupo/i.test(L.grupo) ? ` (${esc(L.grupo)})` : ''} · ${L.pts} pts en ${L.pj}` : esc(L.n || '—'); };
    const rec = (r) => (r ? `${r[1]}G ${r[2]}E ${r[3]}P · ${r[4]}-${r[5]}` : '—');
    const R = (e, k, suf) => (e.r10 && e.r10[k] != null ? n1(e.r10[k]) + (suf || '') : '—');
    const RL = (e, k, suf) => (e.liga && e.liga.r && e.liga.r[k] != null ? n1(e.liga.r[k]) + (suf || '') : '—');
    const S = (e, k, suf) => (e.st5 && e.st5[k] != null ? n1(e.st5[k]) + (suf || '') : '—');
    const fila = (t, x, y) => `<tr><th scope="row">${t}</th><td>${x}</td><td>${y}</td></tr>`;
    const comp = `<div class="scroll"><table class="t pv-t"><thead><tr><th></th><th>${esc(a.n)}</th><th>${esc(b.n)}</th></tr></thead><tbody>
      <tr class="pv-g"><th colspan="3">Cómo llega</th></tr>
      ${fila('Su liga', esc(((a.liga || {}).n || '—') + ((a.liga || {}).pais ? ' · ' + pais((a.liga || {}).pais) : '')), esc(((b.liga || {}).n || '—') + ((b.liga || {}).pais ? ' · ' + pais((b.liga || {}).pais) : '')))}
      ${fila('Posición', lg(a), lg(b))}
      ${fila('Últimos 10 (todas las comp.)', chips(a.forma), chips(b.forma))}
      ${fila('Momento: últimos 5 vs. 5 anteriores', mom(a), mom(b))}
      ${fila('Estado de ánimo (por resultados)', ESTADO(a), ESTADO(b))}
      ${fila('Racha', racha(a), racha(b))}
      ${fila(`De local en su liga`, rec((a.liga || {}).local), rec((b.liga || {}).local))}
      ${fila(`De visitante en su liga`, rec((a.liga || {}).visita), rec((b.liga || {}).visita))}
      <tr class="pv-g"><th colspan="3">Promedios de los últimos 10</th></tr>
      ${fila('Puntos por partido', R(a, 'ppp'), R(b, 'ppp'))}${fila('Goles a favor', R(a, 'gf'), R(b, 'gf'))}${fila('Goles en contra', R(a, 'gc'), R(b, 'gc'))}
      ${fila('Más de 2,5 goles', R(a, 'o25', ' %'), R(b, 'o25', ' %'))}${fila('Ambos marcan', R(a, 'btts', ' %'), R(b, 'btts', ' %'))}${fila('Valla invicta', R(a, 'vi', ' %'), R(b, 'vi', ' %'))}
      <tr class="pv-g"><th colspan="3">Últimos 5 en su liga</th></tr>
      ${fila('Forma', chips((a.liga || {}).forma && a.liga.forma.slice(0, 5)), chips((b.liga || {}).forma && b.liga.forma.slice(0, 5)))}
      ${fila('Puntos por partido', RL(a, 'ppp'), RL(b, 'ppp'))}${fila('Goles a favor', RL(a, 'gf'), RL(b, 'gf'))}${fila('Goles en contra', RL(a, 'gc'), RL(b, 'gc'))}
      <tr class="pv-g"><th colspan="3">Estadísticas promedio, últimos ${Math.max((a.st5 || {}).n || 0, (b.st5 || {}).n || 0) || 5} partidos (a favor / en contra)</th></tr>
      ${[['Remates', 'rem'], ['Remates al arco', 'arco'], ['Goles esperados (xG)', 'xg'], ['Posesión', 'pos', ' %'], ['Córners', 'cor'], ['Amarillas', 'am'], ['Faltas', 'fal'], ['Pases', 'pas'], ['Precisión de pase', 'pasp', ' %'], ['Atajadas', 'ataj'], ['Offsides', 'off']]
        .map(([t, k, u]) => fila(t, `${S(a, k, u)} <small>/ ${S(a, 'c_' + k, u)}</small>`, `${S(b, k, u)} <small>/ ${S(b, 'c_' + k, u)}</small>`)).join('')}
      </tbody></table></div>
      <p class="nota">«Estado de ánimo» se mide solo por resultados: puntos de los últimos 5 partidos (de 15 posibles) y la diferencia con los 5 anteriores. No incluye opiniones. Datos de API-Football, calculados por AD Analytics a las ${hora(P.t)}.</p>`;
    const ult = (e) => `<div><h4>${esc(e.n)}</h4><ol class="pv-u">${(e.ult || []).map((u) => { const r = u[4] > u[5] ? 'V' : u[4] === u[5] ? 'E' : 'D'; return `<li><i class="pv-${r}">${r}</i><span>${u[2] === 'L' ? 'vs.' : 'en'} ${esc(u[3])}<small>${esc(u[1])} · ${new Date(u[0] + 'T12:00:00').toLocaleDateString(loc(), {day: 'numeric', month: 'short'})}</small></span><b>${u[4]}-${u[5]}</b></li>`; }).join('')}</ol></div>`;
    const h2h = P.h2h && P.h2h.length ? `<ol class="pv-u">${P.h2h.map((h) => `<li><span>${esc(h[2])} <b>${h[4]}-${h[5]}</b> ${esc(h[3])}<small>${esc(h[1])} · ${new Date(h[0] + 'T12:00:00').toLocaleDateString(loc(), {day: 'numeric', month: 'short', year: 'numeric'})}</small></span></li>`).join('')}</ol>` : '<p class="nota">No se enfrentaron en los registros del proveedor.</p>';
    return {comp, ult: `<div class="fa-cols">${ult(a)}${ult(b)}</div>`, h2h};
  }
  function panel(f, idApi, pBase) {
    if (!f) return '';
    const fin = ['FT', 'AET', 'PEN'].includes(f.st), vivo = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE'].includes(f.st);
    const bajas = (eq) => (f.bajas || []).filter((b) => b.eq === eq);
    const bj = f.bajas ? `<div class="fa-cols">${[f.l, f.v].map((eq) => `<div><h4>${esc(eq)}</h4>${bajas(eq).length ? `<ul class="fa-b">${bajas(eq).map((b) => `<li><b>${esc(b.jug)}</b> · ${esc(TIPO_BAJA[b.tipo] || b.tipo || '')}${b.motivo ? ' · ' + esc(MOTIVO[b.motivo] || b.motivo) : ''}</li>`).join('')}</ul>` : '<p class="nota">Sin bajas informadas.</p>'}</div>`).join('')}</div>` : '';
    const al = f.alin && f.alin.length === 2 ? `<div class="fa-cols">${f.alin.map(alineacion).join('')}</div>`
      : !fin && !vivo ? `<p class="nota">Las alineaciones se publican alrededor de una hora antes del partido (cerca de las ${hora(new Date(Date.parse(f.f) - 3600e3).toISOString())}). Aparecen acá solas.</p>` : '';
    const S = f.stats ? [...ORDEN_ST.map((t) => f.stats.find((s) => s[0] === t)), ...f.stats.filter((s) => !ORDEN_ST.includes(s[0]))].filter((s) => s && (s[1] != null || s[2] != null)) : [];   /* todas las que da API-Football, las principales primero */
    const st = S.length ? `<div class="fa-st">${S.map(([t, a, b]) => { const x = num(a) || 0, y = num(b) || 0, tot = x + y || 1; return `<div class="fa-sr"><b>${esc(a ?? 0)}</b><span>${esc(STAT[t] || t)}<i class="fa-bar"><i style="width:${(100 * x / tot).toFixed(1)}%"></i></i></span><b>${esc(b ?? 0)}</b></div>`; }).join('')}</div>` : '';
    const ev = (f.ev || []).filter((e) => e[3] === 'Goal' || e[3] === 'Card' || e[3] === 'Var' || e[3] === 'subst');
    const evH = ev.length ? `<ol class="fa-ev">${ev.map((e) => `<li class="${e[2] === f.l ? 'l' : 'v'}"><b>${esc(e[0])}'${e[1] ? '+' + esc(e[1]) : ''}</b> ${e[3] === 'subst' ? `Cambio: entra ${esc(e[6] || '')}, sale ${esc(e[5] || '')}` : `${esc(EVT[e[4]] || e[4] || e[3])} · ${esc(e[5] || '')}${e[6] && e[3] === 'Goal' ? ` (asist. ${esc(e[6])})` : ''}`} <small>${esc(e[2])}</small></li>`).join('')}</ol>` : '';
    const jg = f.jug ? f.jug.map((t) => `<div><h4>${esc(t.eq)}</h4><div class="scroll"><table class="t fa-jt"><thead><tr><th>#</th><th>Jugador</th><th>Min</th><th>Nota</th><th>G</th><th>A</th><th>Rem</th><th>Pases</th></tr></thead><tbody>${t.j.filter((j) => j[3]).sort((a, b) => (num(b[4]) || 0) - (num(a[4]) || 0)).map((j) => `<tr><td>${esc(j[1] ?? '')}</td><td>${esc(j[0])}</td><td>${esc(j[3] ?? '')}</td><td>${esc(j[4] ?? '–')}</td><td>${esc(j[5] ?? 0)}</td><td>${esc(j[6] ?? 0)}</td><td>${esc(j[7] ?? 0)}</td><td>${esc(j[8] ?? 0)}${j[9] ? ` (${esc(j[9])}%)` : ''}</td></tr>`).join('')}</tbody></table></div></div>`).join('') : '';
    /* cuotas de la casa (Betano) con su % implícito sin margen y, si el partido está en la base, el % del modelo AD */
    let cu = '';
    if (f.cuotas && f.cuotas.m) {
      const M = f.cuotas.m, m = pBase && pBase.m;
      const fil = [['Gana ' + f.l, 'k|0', m && m.p1], ['Empate', 'k|1', m && m.px], ['Gana ' + f.v, 'k|2', m && m.p2]];
      const s1 = [0, 1, 2].reduce((a, k) => a + (M['k|' + k] > 1 ? 1 / M['k|' + k] : 0), 0);
      const pc = (x) => (x == null ? '—' : (100 * x).toLocaleString(loc(), {maximumFractionDigits: 1}) + '%');
      const otras = [['Más de 2,5 goles', 'g|o:2.5'], ['Menos de 2,5 goles', 'g|u:2.5'], ['Ambos marcan: sí', 'g|btts'], ['Ambos marcan: no', 'g|nbtts'], [f.l + ' o empate', 'k|3'], ['Empate o ' + f.v, 'k|5'], ['Más de 9,5 córners', 'co|o:9.5'], ['Menos de 9,5 córners', 'co|u:9.5']].filter((o) => M[o[1]] > 1);
      const ref = f.cuotas.ref && f.cuotas.ref.k;
      cu = `<div class="scroll"><table class="t fa-cu"><thead><tr><th>Resultado</th><th>Cuota ${esc(f.cuotas.casa)}</th><th>% de la casa sin margen</th>${ref ? '<th>Pinnacle</th>' : ''}<th>% AD</th></tr></thead><tbody>
        ${fil.map(([t, k, pad], i) => `<tr><td>${esc(t)}</td><td><b>${M[k] ? M[k].toFixed(2) : '—'}</b></td><td>${M[k] && s1 ? pc(1 / M[k] / s1) : '—'}</td>${ref ? `<td>${ref[i] ? ref[i].toFixed(2) : '—'}</td>` : ''}<td><b>${pc(pad)}</b></td></tr>`).join('')}</tbody></table></div>
        ${otras.length ? `<p class="nota">${otras.map(([t, k]) => `${esc(t)}: <b>${M[k].toFixed(2)}</b>`).join(' · ')}</p>` : ''}
        <p class="nota">Cuotas de ${esc(f.cuotas.casa)} a las ${hora(f.cuotas.hora)} vía API-Football. La comparación completa, línea por línea, está en Mi análisis › Cuotas vs % AD, donde se precargan solas. No es una recomendación de apuesta.</p>`;
    }
    /* FAVIO 8-dic: todos los mercados de la casa, cuotas por jugador y planteles con la temporada y los últimos 5 partidos */
    const pcI = (o) => (o > 1 ? (100 / o).toLocaleString(loc(), {maximumFractionDigits: 1}) + '%' : '—');
    const TODAS = f.cuotas && f.cuotas.todas ? Object.entries(f.cuotas.todas) : [];
    const tm = TODAS.length ? `<p class="nota">${nfL(TODAS.length)} mercados de ${esc(f.cuotas.casa)}. El % es el implícito de cada cuota (incluye el margen de la casa).</p>${TODAS.map(([n, vs]) => `<details class="fa-m"><summary>${esc(MERC_ES[n] || n)} <small>(${vs.length})</small></summary><div class="fa-mv">${vs.map(([v, o]) => `<span><i>${esc(VAL_ES(v))}</i><b>${o.toFixed(2)}</b><small>${pcI(o)}</small></span>`).join('')}</div></details>`).join('')}` : '';
    const JM = f.cuotas && f.cuotas.jug ? Object.entries(f.cuotas.jug.m) : [];
    const jm = JM.length ? `<p class="nota">Cuotas por jugador de ${esc(f.cuotas.jug.casa)} (Betano no las publica en la API).</p>${JM.map(([n, vs]) => `<details class="fa-m"><summary>${esc(MERC_ES[n] || n)} <small>(${vs.length})</small></summary><div class="fa-mv">${vs.map(([v, o]) => `<span><i>${esc(v)}</i><b>${o.toFixed(2)}</b><small>${pcI(o)}</small></span>`).join('')}</div></details>`).join('')}` : '';
    const POSI = {Goalkeeper: 'ARQ', Defender: 'DEF', Midfielder: 'MED', Attacker: 'DEL'};
    const pl = f.plantel ? f.plantel.map((t) => `<div><h4>${esc(t.eq)}</h4><div class="scroll"><table class="t fa-jt"><thead><tr><th>#</th><th>Jugador</th><th>Pos</th><th>PJ</th><th>Min</th><th>Rem</th><th>Al arco</th><th>G</th><th>A</th><th>Am</th><th>R</th><th title="Remates al arco en los últimos 5 partidos, del más reciente al más viejo (– = no jugó)">Últ. 5 al arco</th></tr></thead><tbody>${t.j.map((j) => `<tr><td>${esc(j[1] ?? '')}</td><td>${esc(j[0])}</td><td>${esc(POSI[j[2]] || j[2] || '')}</td><td>${j[3]}</td><td>${j[4]}</td><td>${j[5]}</td><td>${j[6]}</td><td>${j[7]}</td><td>${j[8]}</td><td>${j[9]}</td><td>${j[10]}</td><td class="fa-u5">${(j[11] || []).map((x) => (x == null ? '–' : x)).join(' · ')}</td></tr>`).join('')}</tbody></table></div></div>`).join('') : '';
    const sec = (t, h, abierto) => (h ? `<details class="fa-s" ${abierto ? 'open' : ''}><summary>${t}</summary>${h}</details>` : '');
    const pv = vivo ? proyeccionVivo(f) : '';
    const PV = previa(f) || {};
    return `<section class="pan fa" aria-label="Ficha completa del partido"><h3>${f.prev ? 'Análisis completo del partido' : 'Ficha completa del partido'} <span class="tag">datos reales · API-Football</span></h3>
      <p class="nota">${esc(f.l)} – ${esc(f.v)} · actualizado a las ${hora(f.act)}${f.vivoAF ? ' · en vivo, se actualiza solo cada minuto' : ''}.</p>
      ${sec('Proyección en vivo: goles, córners y tarjetas', pv, true)}${sec('Cómo llega cada equipo: comparativa', PV.comp, !vivo)}${sec('Últimos 10 partidos de cada uno', PV.ult, false)}${sec('Historial entre ellos', PV.h2h, false)}${sec('Cuotas de la casa y % AD', cu, !fin && !vivo)}${sec('Estadísticas del partido', st, true)}${sec('Goles, tarjetas y cambios', evH, fin || vivo)}${sec('Alineaciones', al, true)}${sec('Bajas: lesionados y suspendidos', bj, !fin)}${sec('Estadísticas por jugador', jg ? `<div class="fa-cols">${jg}</div>` : '', false)}${sec('Todos los mercados de la casa', tm, false)}${sec('Cuotas por jugador', jm, false)}${sec('Jugadores: temporada y últimos 5 partidos', pl ? `<div class="fa-cols">${pl}</div><p class="nota">Temporada en curso, todas las competiciones del club. Remates al arco de los últimos 5 partidos del equipo, del más reciente al más viejo.</p>` : '', false)}
      <p class="nota">Datos de terceros con licencia de uso de API-Football (plan Pro). Las probabilidades de abajo son cálculo propio de AD Analytics.</p></section>`;
  }
  /* consumo de consultas en la consola de administración (#admin-analytics). Regla permanente de FAVIO (8-dic):
     estimado siempre a la vista; él dice qué partidos no consultar y se agregan a build/api_football_excluir.json */
  const envolverAdmin = () => {   /* admin.js y otros se cargan después: se envuelve cuando ya están todos los scripts */
  const vAdm = A.V.admin;
  if (typeof vAdm === 'function') A.V.admin = (arg) => {
    const h = vAdm(arg), c = FA && FA.consumo;
    if (!c || !/^analytics/.test(String(arg || ''))) return h;
    const nf = (x) => Number(x || 0).toLocaleString(loc()), pc = (a, b) => (b ? Math.min(100, 100 * a / b) : 0);
    const NB = {calendario: 'Calendario y ligas', previa: 'Previas (cuotas, bajas, alineaciones)', vivo: 'En vivo (desde este servidor)', resultados: 'Resultados y estadísticas', historia: 'Historia (de noche)'};
    const fil = Object.entries(c.bolsas).map(([k, [u, t]]) => `<div class="fa-sr"><b>${nf(u)}</b><span>${esc(NB[k] || k)}<i class="fa-bar" style="background:#22304d"><i style="width:${pc(u, t).toFixed(1)}%"></i></i></span><b>${nf(t)}</b></div>`).join('');
    const nombre = (id) => { const f = FA.fichas[String(id)]; return f ? `${f.l} – ${f.v}` : String(id); };
    const sec = `<section class="pan" id="adx-a-apif" style="margin-top:12px"><h3>Consultas de API-Football hoy</h3>
      <div class="akg"><div class="ak"><span>Usadas hoy (servidor de datos)</span><b>${nf(c.usadas)}</b><small>corte automático en ${nf(c.tope)} · el plan da ${nf(c.plan_dia)} por día</small></div>
      <div class="ak"><span>Estimado del día</span><b>${nf(c.estimado_dia)}</b><small>${nf(c.partidos_seguidos)} partidos seguidos, ${nf(c.pendientes)} por jugarse</small></div>
      <div class="ak"><span>Le quedan a la cuenta hoy</span><b>${nf(c.restantes_cuenta)}</b><small>según API-Football, sumando todo</small></div></div>
      <h4 style="margin:12px 0 6px">Por bolsa (usadas / tope)</h4><div class="fa-st">${fil}</div>
      <p class="nota">Estimado por partido: unas ${c.estimado.previa_por_partido} consultas antes del partido (cuotas cada 3 h, bajas, alineaciones), unas ${c.estimado.en_vivo_por_partido} en vivo (solo los 4 destacados) y ${c.estimado.final_por_partido} al terminar. La función en vivo de Supabase tiene su propio tope de 450 por día (entre las dos, 1.000).</p>
      ${c.alerta ? `<p class="alerta ${c.alerta >= 95 ? 'err' : 'warn'}" role="status">Alerta: se usó más del ${c.alerta} % del tope diario.</p>` : ''}
      ${c.por_endpoint && Object.keys(c.por_endpoint).length ? `<h4 style="margin:12px 0 6px">Por endpoint</h4><p class="nota">${Object.entries(c.por_endpoint).map(([k, n]) => `<code>${esc(k)}</code> ${nf(n)}`).join(' · ')}</p>` : ''}
      ${c.por_hora_utc && Object.keys(c.por_hora_utc).length ? `<h4 style="margin:12px 0 6px">Por hora (Argentina)</h4><p class="nota">${Object.entries(c.por_hora_utc).map(([h, n]) => `${String((+h + 21) % 24).padStart(2, '0')} h: ${nf(n)}`).join(' · ')}</p>` : ''}
      ${c.por_competicion && Object.keys(c.por_competicion).length ? `<h4 style="margin:12px 0 6px">Por competición</h4><p class="nota">${Object.entries(c.por_competicion).map(([k, n]) => `${esc((A.ligasHoy() && A.ligasHoy().L.get(+k) && A.ligasHoy().L.get(+k).n) || (k === 'varias' ? 'Varias ligas a la vez' : 'Liga ' + k))} ${nf(n)}`).join(' · ')}</p>` : ''}
      <p class="nota">Alertas internas al 70, 85 y 95 % del tope. Matriz de cobertura de endpoints y competiciones: docs/auditoria/API_FOOTBALL_MATRIZ.md.</p>
      <p class="nota">Partidos excluidos de las consultas: ${c.excluidos.length ? c.excluidos.map((id) => esc(nombre(id))).join(', ') : 'ninguno'}. Para excluir uno, decile a Claude cuál.</p></section>`;
    const k = h.lastIndexOf('</div>');
    return k > 0 ? h.slice(0, k) + sec + h.slice(k) : h + sec;
  };
  if (/^#admin/.test(location.hash)) A.rerender();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', envolverAdmin); else setTimeout(envolverAdmin, 0);
  /* en el análisis de un partido de nuestra base */
  if (A.TAB && A.TAB.general) {
    const prev = A.TAB.general;
    A.TAB.general = function (p) {
      if (A.fichaPestanas) return prev(p);   /* la ficha de 14 pestañas (ficha-partido.js) ya muestra estos datos */
      let h = '';
      try { const LH = A.ligasHoy && A.ligasHoy(), m = LH && A.idApiDeBase ? A.idApiDeBase(p.id) : null; if (m) h = panel(A.fichaAF(m), m, p); } catch (e) { h = ''; }
      return h + prev(p);
    };
  }
  /* #ficha-<id API-Football> para los que no están en la base */
  A.proyAF = (f) => (f ? proyeccionVivo(f) : '');
  A.fichaAFConsumo = () => (FA && FA.consumo) || null;
  A.panelAF = (idApi) => { const f = A.fichaAF(idApi); return f ? panel(f, idApi, null) : ''; };
  A.V.ficha = (id) => {
    const f = A.fichaAF(id);
    return `<nav class="migas"><a href="#hoy">Partidos</a><span>›</span><span>${f && f.prev ? 'Análisis del partido' : 'Ficha del partido'}</span></nav><h1>${f ? esc(f.l) + ' – ' + esc(f.v) : 'Ficha del partido'}</h1>${f ? panel(f, id) : '<div class="vacio">Todavía no tenemos la ficha de este partido.</div>'}`;
  };
  const st = document.createElement('style');
  st.textContent = `.fa h4{display:flex;align-items:center;gap:6px;margin:6px 0;font-size:15px}.fa h4 img{background:#fff;border-radius:4px;padding:1px}.fa h4 small{color:#8fb4e6;font-weight:600}
.fa-m{border-top:1px dashed #22304d}.fa-m>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:6px}.fa-mv{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;padding:4px 0 10px}.fa-mv span{display:grid;grid-template-columns:1fr auto;gap:0 6px;background:#0f1a30;border-radius:8px;padding:6px 8px}.fa-mv i{font-style:normal;grid-column:1/3;font-size:13px;overflow-wrap:anywhere}.fa-mv b{font-size:15px}.fa-mv small{color:#8fb4e6;text-align:right}.fa-u5{white-space:nowrap}.fa-pv td,.fa-pv th{text-align:center}.fa-pv th[scope=row],.fa-pv thead th:first-child{text-align:left}
.fa-s{border-top:1px solid #22304d;padding:6px 0}.fa-s>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:700}
.fa-cols{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:768px){.fa-cols{grid-template-columns:1fr 1fr}}
.fa-l{list-style:none;padding:0;margin:0}.fa-l li{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:6px;padding:5px 0;border-bottom:1px solid #1b2742;font-size:14px}
.fa-n{font-weight:800;color:#00E5FF;text-align:right;font-variant-numeric:tabular-nums}.fa-p{font-size:12px;color:#8c9ab6}.fa-j{overflow-wrap:anywhere}
.fa-b{margin:0;padding-left:18px;font-size:14px}.fa-b li{margin:3px 0}
.fa-st{display:flex;flex-direction:column;gap:6px}.fa-sr{display:grid;grid-template-columns:52px minmax(0,1fr) 52px;align-items:center;gap:8px;font-size:14px}.fa-sr>b{text-align:center;font-variant-numeric:tabular-nums}
.fa-sr span{display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center;font-size:12.5px;color:#b9c6e2}.fa-bar{display:block;width:100%;height:6px;border-radius:3px;background:#a78bfa}.fa-bar i{display:block;height:100%;border-radius:3px;background:#22d3ee}
.fa-ev{list-style:none;padding:0;margin:0}.fa-ev li{padding:5px 0;border-bottom:1px solid #1b2742;font-size:14px}.fa-ev li.v{text-align:right}.fa-ev small{color:#8c9ab6;margin-left:4px}
.fa-jt td,.fa-jt th{font-size:12.5px;white-space:nowrap}.fa-cu td,.fa-cu th{font-size:13px}.fa-cu td:not(:first-child),.fa-cu th:not(:first-child){text-align:center}
.pv-t td,.pv-t th{font-size:13px;vertical-align:middle}.pv-t td{text-align:center}.pv-t th[scope=row]{color:#b9c6e2;font-weight:500;min-width:120px}.pv-t small{color:#8c9ab6}.pv-g th{text-align:left;color:#00E5FF;font-size:12px;text-transform:uppercase;letter-spacing:.04em;padding-top:12px}
@media(max-width:699px){.scroll>table.t.pv-t,.pv-t thead,.pv-t tbody{display:block;width:100%!important;min-width:0!important}.pv-t thead tr,.pv-t tbody tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:8px}.pv-t thead th:first-child{display:none}.pv-t th,.pv-t td{white-space:normal!important;overflow-wrap:anywhere;border:0}.pv-t th[scope=row]{grid-column:1/-1;padding:8px 0 0;text-align:center;font-size:12px;min-width:0}.pv-t tbody tr{border-bottom:1px solid #1b2742;padding-bottom:6px}.pv-g th{grid-column:1/-1}.pv-t thead th{text-align:center;font-weight:800}}
.pv-fo{display:inline-flex;gap:2px;flex-wrap:wrap;justify-content:center}.pv-fo i,.pv-u i{font-style:normal;font-weight:800;font-size:11px;width:18px;height:18px;display:inline-grid;place-items:center;border-radius:4px;color:#0b1220}.pv-V{background:#34d399}.pv-E{background:#cbd5e1}.pv-D{background:#f87171}
.pv-up{color:#34d399}.pv-dn{color:#f87171}.pv-u{list-style:none;padding:0;margin:0}.pv-u li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid #1b2742;font-size:14px}.pv-u li span{overflow-wrap:anywhere}.pv-u small{display:block;color:#8c9ab6;font-size:12px}
.ev-auto{margin:4px 0 8px;padding:8px 10px;border-radius:10px;background:#0e2a2a;border:1px solid #1f5f5a;font-size:13.5px}`;
  document.head.appendChild(st);
})();
