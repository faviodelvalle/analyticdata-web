/* MI PERFIL · centro personal unificado (FAVIO 21-dic-2026, propuesta V12/V13 de ChatGPT, P0 y P1)
   Seis entradas con una sola navegación, sin borrar ni reconstruir nada:
     1. Mi perfil ........ #mi                  Mi día y próximos partidos (y el recorrido personal de 6 pasos)
     2. Seguimiento ...... #mi-seguimiento      Favoritos, guardados e historial
     3. Mi análisis y diario #mi-diario         Analizar (#jugada), registrar una lectura antes del partido y contrastarla después
     4. Mi banca ......... #banca               (existente: banca.js, plan.js, portal.js, seguimiento.js)
     5. Progreso FAN ..... #mi-progreso         Aprendizaje y resumen semanal
     6. Configuración .... #mi-configuracion    Alertas, privacidad, bienestar y ayuda
   Bienvenida en 3 pasos: #mi-bienvenida (objetivo, equipos y competiciones, alertas y privacidad). Todo voluntario.
   Las rutas de antes siguen iguales (#cuenta, #portal, #banca, #jugada, #prueba, #seguimiento, #analisis, #perfil, #configuracion):
   este archivo solo les agrega arriba la misma barra de navegación del perfil.
   Mi diario de análisis: la persona escribe su lectura ANTES del partido (queda sellada al empezar) y DESPUÉS la contrasta
   con lo que pasó. Sin dinero, sin cuotas y sin recomendaciones de apuestas. La estimación del modelo se muestra aparte y rotulada.
   Datos: localStorage 'ad_perfil' y 'ad_diario'. Con cuenta real y el SQL 017 corrido, también en la tabla diario_usuario (RLS: cada uno ve lo suyo). */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const U = S.ui || (S.ui = {});
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg && S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const pc = (x) => (x == null || !isFinite(x) ? '—' : nf(100 * x, 0) + ' %');
  const LSg = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const LSp = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const tId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const ahoraISO = () => new Date().toISOString();
  const CU = () => A.cuenta || null;
  const real = () => !!(CU() && CU().estado && CU().estado() === 'listo');
  const sesReal = () => (real() && CU().sesion()) || null;
  const conPerfil = () => (A.cuentasV2 && A.cuentasV2.conPerfil ? A.cuentasV2.conPerfil() : !!S.cfg.sesion);
  const fan = () => (sesReal() && sesReal().fan_id) || (A.fanId ? A.fanId() : 'FAN');
  const fin = (p) => !!p && p.st === 'FINISHED' && p.gl != null;
  const nomE = (id) => { const e = S.E && S.E[id]; return (e && (e.s || e.n)) || Lg('Equipo ', 'Team ') + id; };
  const nomC = (c) => (S.CC && S.CC[c] && S.CC[c].n) || c || '';
  const escudo = (id) => { const e = S.E && S.E[id]; return e && e.e ? `<img class="pc-esc" src="${esc(e.e)}" alt="" loading="lazy" width="20" height="20">` : `<span class="pc-esc ph" aria-hidden="true">${esc(((e && e.tla) || '?').slice(0, 3))}</span>`; };
  /* fecha compacta y sin cortes: "lun 21/12 · 18:45" (24 h) */
  const fecha = (f, conHora = true) => { const d = new Date(f); if (isNaN(d)) return '—'; const dia = d.toLocaleDateString(LOC(), {weekday: 'short'}).replace('.', ''), dm = d.toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit'}); return conHora ? `${dia} ${dm} · ${d.toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit', hour12: false})}` : d.toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit', year: 'numeric'}); };

  /* ---------------- íconos (trazo, 24 px, heredan el color) ---------------- */
  const SVG = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    casa: SVG('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'),
    estrella: SVG('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/>'),
    diario: SVG('<rect x="5" y="4" width="13" height="16" rx="2"/><path d="M9 4V2.8M14 4V2.8M8.5 9h6M8.5 12.5h4"/><path d="M14.5 19.5l5-5 1.5 1.5-5 5H14.5z"/>'),
    banca: SVG('<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="7.5" width="16" height="11.5" rx="2"/><path d="M16 13.2h4"/><circle cx="16.3" cy="13.2" r=".6" fill="currentColor"/>'),
    progreso: SVG('<path d="M4 20V15M8 20v-7M12 20v-4M16 20v-9M20 20V7"/><path d="M4 11l5-5 4 3 7-6"/>'),
    config: SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
    flecha: SVG('<path d="M9 6l6 6-6 6"/>'),
    candado: SVG('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    ojo: SVG('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    ok: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    reloj: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>')
  };

  /* ---------------- las seis entradas y qué rutas existentes cuelgan de cada una ---------------- */
  const ENT = () => [
    {k: 'mi', h: '#mi', t: Lg('Mi perfil', 'My profile'), s: Lg('Mi día y próximos partidos', 'My day and upcoming matches'), i: IC.casa},
    {k: 'seg', h: '#mi-seguimiento', t: Lg('Seguimiento', 'Following'), s: Lg('Favoritos, guardados e historial', 'Favourites, saved and history'), i: IC.estrella},
    {k: 'dia', h: '#mi-diario', t: Lg('Mi análisis y diario', 'My analysis and journal'), s: Lg('Analizar, registrar y aprender', 'Analyse, record and learn'), i: IC.diario},
    {k: 'ban', h: '#banca', t: Lg('Mi banca', 'My bankroll'), s: Lg('Historial y registros personales', 'History and personal records'), i: IC.banca},
    {k: 'pro', h: '#mi-progreso', t: Lg('Progreso FAN', 'FAN progress'), s: Lg('Aprendizaje y resumen semanal', 'Learning and weekly summary'), i: IC.progreso},
    {k: 'cfg', h: '#mi-configuracion', t: Lg('Configuración', 'Settings'), s: Lg('Alertas, privacidad, bienestar y ayuda', 'Alerts, privacy, wellbeing and help'), i: IC.config}];
  /* ruta (v o v-arg) → entrada activa */
  function entradaDe(h) {
    const [v, arg = ''] = h.split(/-(.+)/);
    if (v === 'mi') { const a = arg.split('/')[0]; return {seguimiento: 'seg', diario: 'dia', progreso: 'pro', configuracion: 'cfg'}[a] || 'mi'; }
    if (v === 'cuenta') return arg === 'admin' || arg === 'registro' ? null : 'mi';
    if (v === 'panel') return 'mi';
    if (['favoritos'].includes(v)) return 'seg';
    if (['jugada', 'analisis', 'intuicion', 'pronosticos', 'boleta'].includes(v)) return 'dia';
    if (['banca', 'portal', 'seguimiento'].includes(v)) return 'ban';
    if (['prueba', 'logros', 'rendimiento', 'desafio'].includes(v)) return 'pro';
    if (['configuracion', 'perfil', 'ayuda', 'planes'].includes(v)) return 'cfg';
    return null;
  }
  A.perfilEntradaDe = entradaDe;

  /* ---------------- preferencias del perfil (todo voluntario) ---------------- */
  const K_P = 'ad_perfil', K_D = 'ad_diario';
  const PERF0 = () => ({v: 1, obj: '', nivel: 'intermedio', favEq: [], bienv: {hecho: false, t: null}, alertas: {previa: false, resultado: false, resumen: false}, priv: {ranking: false, estadisticas: 'solo_yo'}, bienestar: {pausa: false, minutos: 60}});
  function perfil() { const p = Object.assign(PERF0(), LSg(K_P, {}) || {}); p.alertas = Object.assign(PERF0().alertas, p.alertas || {}); p.priv = Object.assign(PERF0().priv, p.priv || {}); p.bienestar = Object.assign(PERF0().bienestar, p.bienestar || {}); p.bienv = Object.assign(PERF0().bienv, p.bienv || {}); if (!Array.isArray(p.favEq)) p.favEq = []; return p; }
  function guardarPerfil(p) { p.u = ahoraISO(); LSp(K_P, p); SY.cambio = true; }
  const favComps = () => (S.cfg.favs ||= []);

  /* cinco perfiles de uso (V12): qué busca cada uno en los primeros 30 segundos, la primera semana y el primer mes */
  const OBJ = () => [
    {k: 'hincha', t: Lg('Hincha', 'Fan'), a: Lg('Encontrar su equipo', 'Find their team'), b: Lg('Seguir sus partidos', 'Follow their matches'), c: Lg('Comprender su evolución', 'Understand its evolution'), ir: '#mi-seguimiento'},
    {k: 'periodista', t: Lg('Periodista', 'Journalist'), a: Lg('Encontrar datos verificables', 'Find verifiable data'), b: Lg('Guardar comparaciones', 'Save comparisons'), c: Lg('Construir informes', 'Build reports'), ir: '#analizador'},
    {k: 'creador', t: Lg('Creador', 'Creator'), a: Lg('Encontrar historias relevantes', 'Find relevant stories'), b: Lg('Guardar gráficos y observaciones', 'Save charts and notes'), c: Lg('Elaborar contenido', 'Produce content'), ir: '#creator'},
    {k: 'analista', t: Lg('Técnico o analista', 'Coach or analyst'), a: Lg('Consultar rendimiento', 'Check performance'), b: Lg('Contrastar comportamientos', 'Contrast behaviours'), c: Lg('Identificar tendencias', 'Spot trends'), ir: '#equipos'},
    {k: 'estudiante', t: Lg('Estudiante de probabilidades', 'Probability student'), a: Lg('Comprender estimaciones', 'Understand estimates'), b: Lg('Revisar errores', 'Review mistakes'), c: Lg('Aprender sobre calibración', 'Learn about calibration'), ir: '#prueba'}];

  /* ---------------- Mi diario de análisis ---------------- */
  /* entrada: {id, pid, t, u, f, l, v, c, pick '1'|'X'|'2', conf 1-3, goles ''|'mas'|'menos', claves, tags[], m {p1,px,p2} (foto del modelo al registrar),
              rev {t, gl, gv, aprendi}} */
  const TAGS = () => [['presion', Lg('Presión alta', 'High press')], ['transicion', Lg('Transiciones', 'Transitions')], ['balon', Lg('Pelota parada', 'Set pieces')], ['bajas', Lg('Bajas', 'Absences')], ['localia', Lg('Localía', 'Home advantage')], ['forma', Lg('Momento', 'Form')], ['cansancio', Lg('Cansancio o rotación', 'Fatigue or rotation')], ['motivacion', Lg('Lo que se juega', 'What is at stake')]];
  const diario = () => { const d = LSg(K_D, []); return Array.isArray(d) ? d : []; };
  function guardarDiario(d) { LSp(K_D, d); SY.cambio = true; }
  const partidoDe = (e) => (S.byId && S.byId.get(+e.pid)) || null;
  const empezo = (e) => new Date(e.f).getTime() <= Date.now();
  const resultado = (p) => (fin(p) ? (p.gl > p.gv ? '1' : p.gl < p.gv ? '2' : 'X') : null);
  function estadoE(e) {
    const p = partidoDe(e);
    if (!empezo(e)) return 'abierta';            /* se puede editar o borrar */
    if (!fin(p)) return 'espera';                /* sellada, esperando el resultado */
    return e.rev && e.rev.t ? 'revisada' : 'revisar';
  }
  const EST_T = () => ({abierta: Lg('Antes del partido', 'Before the match'), espera: Lg('Sellada, esperando resultado', 'Sealed, awaiting result'), revisar: Lg('Para contrastar', 'To review'), revisada: Lg('Contrastada', 'Reviewed')});
  const PICK_T = () => ({1: Lg('Gana el local', 'Home win'), X: Lg('Empate', 'Draw'), 2: Lg('Gana el visitante', 'Away win')});
  const CONF_T = () => ({1: Lg('Baja', 'Low'), 2: Lg('Media', 'Medium'), 3: Lg('Alta', 'High')});
  const acerto = (e) => { const p = partidoDe(e), r = resultado(p); return r == null ? null : r === e.pick; };
  const golesOk = (e) => { const p = partidoDe(e); if (!e.goles || !fin(p)) return null; const t = p.gl + p.gv; return e.goles === 'mas' ? t > 2.5 : t < 2.5; };
  const pModelo = (e) => (e.m ? {1: e.m.p1, X: e.m.px, 2: e.m.p2}[e.pick] : null);

  /* ---------------- sincronización con la cuenta (SQL 017, tabla diario_usuario) ---------------- */
  const SY = {estado: 'local', cambio: false, inicio: false, at: null};
  function unirDiario(a, b) { const m = new Map(); for (const e of [...(a || []), ...(b || [])]) { const o = m.get(e.id); if (!o || String(e.u || e.t) > String(o.u || o.t)) m.set(e.id, e); } return [...m.values()].sort((x, y) => String(y.f).localeCompare(String(x.f))); }
  async function bajar() {
    if (!sesReal() || !sesReal().fan_id) { SY.estado = real() ? 'sin_cuenta' : 'local'; return; }
    try {
      const f = await CU().rest('diario_usuario?select=datos,actualizado&limit=1');
      const srv = f && f[0];
      if (srv && srv.datos) {
        guardarDiario(unirDiario(diario(), srv.datos.diario || []));
        const pl = perfil(), ps = srv.datos.perfil || {};
        if (String(ps.u || '') > String(pl.u || '')) LSp(K_P, ps);
      }
      SY.estado = 'ok'; SY.at = srv && srv.actualizado; SY.cambio = true; await subir();
    } catch (e) { SY.estado = /diario_usuario|PGRST205|42P01|404/i.test(String(e.message) + (e.code || '') + (e.status || '')) ? 'sin_sql' : 'error'; }
  }
  async function subir() {
    if (SY.estado !== 'ok' || !SY.cambio || !sesReal() || !sesReal().fan_id) return;
    SY.cambio = false;
    try { const r = await CU().rest('diario_usuario?on_conflict=user_id', {metodo: 'POST', cuerpo: {datos: {v: 1, perfil: perfil(), diario: diario()}}, extra: {Prefer: 'resolution=merge-duplicates,return=representation'}}); SY.at = (r && r[0] && r[0].actualizado) || ahoraISO(); }
    catch (e) { SY.cambio = true; SY.estado = 'error'; }
  }
  setInterval(() => { if (!SY.inicio && sesReal() && sesReal().fan_id) { SY.inicio = true; bajar().then(() => { if (/^#mi/.test(location.hash)) A.rerender(); }); } else if (SY.inicio) subir(); if (!sesReal()) SY.inicio = false; }, 5000);
  addEventListener('pagehide', () => { subir(); });
  const estadoSync = () => ({ok: [Lg('Guardado en tu cuenta', 'Saved to your account'), 'ok'], sin_sql: [Lg('En este dispositivo (falta activar el SQL 017 en el servidor)', 'On this device (SQL 017 not enabled)'), ''], error: [Lg('No se pudo guardar en la cuenta; queda en este dispositivo', 'Could not save to account; kept on this device'), ''], sin_cuenta: [Lg('En este dispositivo', 'On this device'), ''], local: [Lg('En este dispositivo', 'On this device'), '']}[SY.estado] || [Lg('En este dispositivo', 'On this device'), '']);

  /* ---------------- piezas comunes ---------------- */
  const avatar = (t) => `<span class="pc-av" aria-hidden="true">${esc(String(t || 'F').replace(/^FAN\s*#?\s*/i, 'F').slice(0, 1).toUpperCase())}</span>`;
  const tarjeta = (titulo, cuerpo, extra = '', id = '') => `<section class="pc-card ${extra}"${id ? ` id="${id}"` : ''}><h2 class="pc-h">${titulo}</h2>${cuerpo}</section>`;
  const vacio = (t, cta = '') => `<div class="pc-vacio"><p>${t}</p>${cta}</div>`;
  const rot = (tipo) => ({real: `<span class="pc-rot real">${Lg('Dato real', 'Real data')}</span>`, est: `<span class="pc-rot est">${Lg('Estimación del modelo', 'Model estimate')}</span>`, op: `<span class="pc-rot op">${Lg('Tu opinión', 'Your view')}</span>`, sim: `<span class="pc-rot sim">${Lg('Simulación', 'Simulation')}</span>`}[tipo] || '');
  const migas = (t) => `<nav class="migas"><a href="#mi">${Lg('Mi perfil', 'My profile')}</a><span>›</span><span>${t}</span></nav>`;
  function barraPerfil(act) {
    const sy = estadoSync();
    return `<nav class="pc-nav" aria-label="${Lg('Mi perfil', 'My profile')}"><a class="pc-nav-id" href="#mi">${avatar(fan())}<span><b>${esc(fan())}</b><small>${Lg('Tu espacio personal', 'Your personal space')}</small></span></a>
      <ul class="pc-nav-l">${ENT().map((e) => `<li><a href="${e.h}" ${e.k === act ? 'aria-current="page"' : ''}>${e.i}<span>${e.t}</span></a></li>`).join('')}</ul>
      ${sesReal() && sesReal().rol ? `<a class="pc-adm" href="#admin-centro">AD Admin</a>` : ''}<span class="pc-sync ${sy[1]}" title="${esc(sy[0])}">${IC.candado}<span class="vh">${esc(sy[0])}</span></span><button class="pc-salir" type="button" data-salir="1">${Lg('Cerrar sesión', 'Log out')}</button></nav>`;
  }
  const menuGrande = (act) => `<ul class="pc-menu" aria-label="${Lg('Las seis secciones de tu perfil', 'Your profile sections')}">${ENT().map((e) => `<li><a href="${e.h}" class="${e.k === act ? 'on' : ''}">${e.i}<span><b>${e.t}</b><small>${e.s}</small></span>${IC.flecha}</a></li>`).join('')}</ul>`;

  /* ---------------- partidos útiles para el día ---------------- */
  function proximos(horas = 48, max = 8) {
    if (!Array.isArray(S.P)) return [];
    const ah = Date.now(), hasta = ah + horas * 36e5, pf = perfil(), FE = new Set(pf.favEq.map(Number)), FC = new Set(favComps());
    const L = S.P.filter((p) => !fin(p) && new Date(p.f).getTime() >= ah - 2 * 36e5 && new Date(p.f).getTime() <= hasta);
    const peso = (p) => (FE.has(p.l) || FE.has(p.v) ? 0 : FC.has(p.c) ? 1 : 2);
    return L.sort((a, b) => peso(a) - peso(b) || a.f.localeCompare(b.f)).slice(0, max).map((p) => ({p, fav: peso(p) < 2}));
  }
  const probs = (p) => { const nv = perfil().nivel; if (nv === 'basico') return ''; const h = probs1(p); if (nv !== 'experto' || !p.m || !A.prob) return h; const o = A.prob(p, 'O25'), bt = A.prob(p, 'BTS'); return h + (o == null ? '' : `<span class="pc-pr2" title="${Lg('Estimación del modelo', 'Model estimate')}">+2,5 ${nf(100 * o)} % · ${Lg('ambos marcan', 'BTTS')} ${nf(100 * bt)} %</span>`); };
  const probs1 = (p) => (p.m ? `<span class="pc-pr" title="${Lg('Estimación del modelo: local, empate, visitante', 'Model estimate: home, draw, away')}"><i>${nf(100 * p.m.p1)}</i><i class="x">${nf(100 * p.m.px)}</i><i class="v">${nf(100 * p.m.p2)}</i></span>` : `<span class="pc-pr na">${Lg('sin estimación', 'no estimate')}</span>`);
  const yaRegistrada = (pid) => diario().some((e) => String(e.pid) === String(pid));
  function filaPartido(p, fav) {
    const reg = yaRegistrada(p.id);
    return `<li class="pc-fp"><a class="pc-fp-a" href="#partido-${p.id}"><small>${esc(nomC(p.c))} · ${esc(fecha(p.f))}${fav ? ` · <b class="pc-fav">${Lg('favorito', 'favourite')}</b>` : ''}</small><span class="pc-eq">${escudo(p.l)}<span>${esc(nomE(p.l))}</span></span><span class="pc-eq">${escudo(p.v)}<span>${esc(nomE(p.v))}</span></span></a>${probs(p)}
      ${reg ? `<a class="btn pc-mini" href="#mi-diario">${IC.ok}<span>${Lg('Lectura registrada', 'Reading saved')}</span></a>` : new Date(p.f).getTime() <= Date.now() ? `<span class="pc-cerr">${Lg('Empezó: lectura cerrada', 'Started: reading closed')}</span>` : `<a class="btn pc-mini pc-reg" href="#mi-diario/nueva/${p.id}">${IC.diario}<span>${Lg('Registrar mi lectura', 'Record my reading')}</span></a>`}</li>`;
  }

  /* ================= 1. Mi perfil · Mi día ================= */
  function recorrido() {
    const pf = perfil(), D = diario(), hayFav = pf.favEq.length || favComps().length;
    const P = [[Lg('Bienvenida', 'Welcome'), Lg('Elegir el objetivo de uso', 'Choose your goal'), !!pf.obj, '#mi-bienvenida'],
      [Lg('Personalización', 'Personalisation'), Lg('Seleccionar equipos y competiciones', 'Pick teams and competitions'), !!hayFav, '#mi-bienvenida'],
      [Lg('Mi día', 'My day'), Lg('Consultar agenda, novedades y análisis pendientes', 'Check agenda, news and pending reviews'), true, '#mi'],
      [Lg('Mi diario', 'My journal'), Lg('Registrar una lectura antes del partido', 'Record a reading before the match'), D.length > 0, '#mi-diario'],
      [Lg('Seguimiento', 'Follow-up'), Lg('Comprobar qué ocurrió realmente', 'Check what really happened'), D.some((e) => e.rev && e.rev.t), '#mi-diario'],
      [Lg('Resumen semanal', 'Weekly summary'), Lg('Reflexionar sobre lo aprendido', 'Reflect on what you learned'), D.some((e) => e.rev && e.rev.aprendi), '#mi-progreso']];
    return `<ol class="pc-paso">${P.map(([t, s, ok, h], i) => `<li class="${ok ? 'ok' : ''}"><a href="${h}"><span class="pc-n" aria-hidden="true">${ok ? IC.ok : i + 1}</span><span><b>${t}</b><small>${s}</small></span><span class="vh">${ok ? Lg('(hecho)', '(done)') : Lg('(pendiente)', '(pending)')}</span></a></li>`).join('')}</ol>`;
  }
  function vistaMi() {
    const pf = perfil(), D = diario(), o = OBJ().find((x) => x.k === pf.obj);
    const pend = D.filter((e) => estadoE(e) === 'revisar'), abiertas = D.filter((e) => estadoE(e) === 'abierta');
    const prox = proximos(48, 8);
    const ult = Array.isArray(S.P) ? S.P.filter((p) => fin(p) && Date.now() - new Date(p.f).getTime() < 2 * 864e5 && (pf.favEq.map(Number).includes(p.l) || pf.favEq.map(Number).includes(p.v) || favComps().includes(p.c))).sort((a, b) => b.f.localeCompare(a.f)).slice(0, 6) : [];
    const hola = `<header class="pc-hero">${avatar(fan())}<div><p class="pc-ruta">AD ANALYTICS · ${Lg('MI PERFIL', 'MY PROFILE')}</p><h1>${Lg('Mi día', 'My day')}</h1><p class="pc-sub">${esc(fan())} · ${o ? esc(o.t) : Lg('Todavía no elegiste tu objetivo', 'No goal chosen yet')}</p></div>
      ${pf.bienv.hecho ? '' : `<a class="btn pri pc-cta" href="#mi-bienvenida">${Lg('Empezar la bienvenida (3 pasos)', 'Start the welcome (3 steps)')}</a>`}</header>`;
    const invitado = conPerfil() ? '' : `<p class="alerta info pc-inv" role="status">${IC.candado}<span>${Lg('<b>Modo invitado.</b> Tu perfil y tu diario quedan en este dispositivo. <a href="#cuenta">Ingresá o creá tu cuenta</a> para guardarlos a tu nombre: no se pierde nada.', '<b>Guest mode.</b> Your profile and journal stay on this device. <a href="#cuenta">Log in or sign up</a> to keep them in your account.')}</span></p>`;
    const kp = (t, v, s, h) => `<a class="pc-kpi" href="${h}"><span>${t}</span><b>${v}</b><small>${s}</small></a>`;
    const kpis = `<div class="pc-kpis">${kp(Lg('Para contrastar', 'To review'), nf(pend.length), Lg('lecturas con resultado', 'readings with result'), '#mi-diario')}${kp(Lg('Lecturas abiertas', 'Open readings'), nf(abiertas.length), Lg('todavía editables', 'still editable'), '#mi-diario')}${kp(Lg('Partidos próximos', 'Upcoming matches'), nf(prox.length), Lg('próximas 48 h', 'next 48 h'), '#partidos')}${kp(Lg('Favoritos', 'Favourites'), nf(pf.favEq.length + favComps().length), Lg('equipos y competiciones', 'teams and competitions'), '#mi-seguimiento')}</div>`;
    const agenda = tarjeta(Lg('Próximos partidos', 'Upcoming matches') + ' ' + rot('est'), prox.length ? `<ul class="pc-fps">${prox.map((x) => filaPartido(x.p, x.fav)).join('')}</ul><p class="pc-nota">${Lg('Los porcentajes son la estimación del modelo de AD Analytics (local, empate, visitante). No son cuotas ni recomendaciones.', 'Percentages are the AD Analytics model estimate (home, draw, away). They are not odds or tips.')}</p>` : vacio(Lg('No hay partidos en las próximas 48 horas en nuestra base.', 'No matches in the next 48 hours.'), `<a class="btn" href="#partidos">${Lg('Ver todos los partidos', 'All matches')}</a>`), 'pc-ancho');
    const pendientes = tarjeta(Lg('Análisis pendientes', 'Pending reviews'), pend.length ? `<ul class="pc-lis">${pend.slice(0, 5).map((e) => `<li><a href="#mi-diario/ver/${esc(e.id)}"><b>${esc(e.l)} – ${esc(e.v)}</b><small>${Lg('Ya terminó: compará tu lectura con lo que pasó', 'Finished: compare your reading')}</small></a></li>`).join('')}</ul>` : vacio(Lg('No tenés lecturas para contrastar. Cuando termine un partido que registraste, aparece acá.', 'Nothing to review yet.')));
    const nov = tarjeta(Lg('Novedades de tus favoritos', 'News from your favourites') + ' ' + rot('real'), ult.length ? `<ul class="pc-lis">${ult.map((p) => `<li><a href="#partido-${p.id}"><b>${esc(nomE(p.l))} ${p.gl} – ${p.gv} ${esc(nomE(p.v))}</b><small>${esc(nomC(p.c))} · ${esc(fecha(p.f))}</small></a></li>`).join('')}</ul>` : vacio(Lg('Sin resultados de tus favoritos en las últimas 48 horas.', 'No results from your favourites in the last 48 hours.'), `<a class="btn" href="#mi-seguimiento">${Lg('Elegir favoritos', 'Pick favourites')}</a>`));
    const hoyFav = prox.filter((x) => x.fav && new Date(x.p.f).toDateString() === new Date().toDateString()).length;
    const imp = (t, s2, h, b) => `<li><span><b>${t}</b><small>${s2}</small></span><a class="btn pc-mini" href="${h}">${b}</a></li>`;
    const importante = tarjeta(Lg('Lo importante hoy', 'Today at a glance'), `<ul class="pc-imp">${imp(hoyFav ? `${nf(hoyFav)} ${hoyFav === 1 ? Lg('partido de tus favoritos', 'match of your favourites') : Lg('partidos de tus favoritos', 'matches of your favourites')}` : Lg('Sin partidos de tus favoritos hoy', 'No favourites playing today'), Lg('Abrí tu agenda', 'Open your agenda'), '#mi-seguimiento', Lg('Mi día', 'My day'))}${imp(pend.length ? `${nf(pend.length)} ${pend.length === 1 ? Lg('lectura pendiente', 'pending reading') : Lg('lecturas pendientes', 'pending readings')}` : Lg('Ninguna lectura pendiente', 'No pending readings'), Lg('Continuá tu diario', 'Continue your journal'), '#mi-diario', Lg('Revisar', 'Review'))}${imp(Lg('Mi banca', 'My bankroll'), Lg('Registro privado: solo lo ves vos', 'Private record: only you see it'), '#banca', Lg('Abrir', 'Open'))}</ul>`);
    const NV = [['basico', Lg('Básico', 'Basic')], ['intermedio', Lg('Intermedio', 'Intermediate')], ['experto', Lg('Experto', 'Expert')]];
    const nivel = tarjeta(Lg('Tu nivel de detalle', 'Your level of detail'), `<div class="pc-chips" role="radiogroup" aria-label="${Lg('Nivel de detalle', 'Level of detail')}">${NV.map(([k, t]) => `<button type="button" class="chip" role="radio" aria-checked="${pf.nivel === k}" aria-pressed="${pf.nivel === k}" data-pcnivel="${k}">${t}</button>`).join('')}</div><p class="pc-nota">${{basico: Lg('Básico: partidos y resultados, sin porcentajes.', 'Basic: matches and results, no percentages.'), intermedio: Lg('Intermedio: suma la estimación del modelo para local, empate y visitante.', 'Intermediate: adds the model 1X2 estimate.'), experto: Lg('Experto: suma goles (+2,5) y ambos marcan, siempre rotulados como estimación.', 'Expert: adds goals and BTTS estimates.')}[pf.nivel] || ''}</p>`);
    return `<div class="pc pc-mi">${barraPerfil('mi')}${hola}${invitado}${kpis}
      <div class="pc-lay"><div class="pc-col-a">${agenda}${tarjeta(Lg('El recorrido personal', 'Your personal path'), recorrido())}</div>
      <div class="pc-col-b">${importante}${pendientes}${nov}${nivel}${tarjeta(Lg('Tu espacio', 'Your space'), menuGrande('mi'), 'pc-solo-movil')}</div></div></div>`;
  }

  /* ================= Bienvenida en 3 pasos ================= */
  function vistaBienvenida() {
    const pf = perfil(), paso = Math.min(3, Math.max(1, U.pcPaso || 1));
    const barra = `<ol class="pc-pasos3" aria-label="${Lg('Pasos de la bienvenida', 'Welcome steps')}">${[Lg('Objetivo', 'Goal'), Lg('Equipos y competiciones', 'Teams and competitions'), Lg('Alertas y privacidad', 'Alerts and privacy')].map((t, i) => `<li class="${i + 1 === paso ? 'on' : i + 1 < paso ? 'ok' : ''}" ${i + 1 === paso ? 'aria-current="step"' : ''}><span>${i + 1}</span>${t}</li>`).join('')}</ol>`;
    let cuerpo = '';
    if (paso === 1) {
      cuerpo = `<h2 class="pc-h">${Lg('¿Para qué vas a usar AnalyticData?', 'What will you use AnalyticData for?')}</h2><p class="pc-sub">${Lg('Elegí el que más se parece a vos. Se puede cambiar cuando quieras y no limita nada: solo ordena tu inicio.', 'Pick the closest one. You can change it any time; it only orders your start page.')}</p>
      <div class="pc-objs" role="radiogroup" aria-label="${Lg('Objetivo de uso', 'Goal')}">${OBJ().map((o) => `<button type="button" role="radio" aria-checked="${pf.obj === o.k}" class="pc-obj ${pf.obj === o.k ? 'on' : ''}" data-pcobj="${o.k}"><b>${o.t}</b><span><i>${Lg('30 segundos', '30 seconds')}</i>${o.a}</span><span><i>${Lg('1.ª semana', 'Week 1')}</i>${o.b}</span><span><i>${Lg('1.er mes', 'Month 1')}</i>${o.c}</span></button>`).join('')}</div>`;
    } else if (paso === 2) {
      const q = String(U.pcBus || '').trim().toLowerCase();
      const eqs = q.length >= 2 && S.E ? Object.entries(S.E).filter(([, e]) => ((e.n || '') + ' ' + (e.s || '')).toLowerCase().includes(q)).slice(0, 12) : [];
      cuerpo = `<h2 class="pc-h">${Lg('Tus competiciones', 'Your competitions')}</h2><p class="pc-sub">${Lg('Tocá para fijarlas. Son las mismas que en Partidos › Favoritos.', 'Tap to pin. Same as Matches › Favourites.')}</p>
      <div class="pc-chips">${(S.C || []).map((c) => `<button type="button" class="chip" data-fav="${esc(c.c)}" aria-pressed="${favComps().includes(c.c)}">${esc(c.n)}</button>`).join('')}</div>
      <h2 class="pc-h">${Lg('Tus equipos', 'Your teams')}</h2>
      <label class="pc-bus"><span class="vh">${Lg('Buscar equipo', 'Search team')}</span><input type="search" data-pcbus="1" autocomplete="off" placeholder="${Lg('Buscá un equipo (al menos 2 letras)…', 'Search a team (2+ letters)…')}" value="${esc(U.pcBus || '')}"></label>
      <div class="pc-chips" id="pc-bus-res">${eqs.map(([id]) => `<button type="button" class="chip" data-pceq="${esc(id)}" aria-pressed="${pf.favEq.map(String).includes(String(id))}">${escudo(+id)} ${esc(nomE(+id))}</button>`).join('') || (q.length >= 2 ? `<p class="pc-nota">${Lg('Sin coincidencias en nuestra base.', 'No matches in our base.')}</p>` : '')}</div>
      ${pf.favEq.length ? `<p class="pc-nota">${Lg('Elegidos', 'Chosen')}:</p><div class="pc-chips">${pf.favEq.map((id) => `<button type="button" class="chip" data-pceq="${esc(id)}" aria-pressed="true">${escudo(+id)} ${esc(nomE(+id))} ✕</button>`).join('')}</div>` : ''}`;
    } else {
      cuerpo = `<h2 class="pc-h">${Lg('Alertas (todas apagadas hasta que vos las prendas)', 'Alerts (all off until you turn them on)')}</h2>${interruptores(pf, 'alertas')}
      <h2 class="pc-h">${Lg('Privacidad', 'Privacy')}</h2>${interruptores(pf, 'priv')}
      <p class="pc-nota">${Lg('Tus estadísticas personales son privadas: solo las ves vos. Nada de esto se usa para venderte apuestas.', 'Your personal stats are private. None of this is used to sell you bets.')}</p>`;
    }
    const nav = `<div class="pc-wiz-nav">${paso > 1 ? `<button type="button" class="btn" data-pcpaso="${paso - 1}">${Lg('Atrás', 'Back')}</button>` : `<a class="btn" href="#mi">${Lg('Ahora no', 'Not now')}</a>`}
      ${paso < 3 ? `<button type="button" class="btn pri" data-pcpaso="${paso + 1}">${Lg('Siguiente', 'Next')}</button>` : `<button type="button" class="btn pri" data-pclisto="1">${Lg('Listo, ir a Mi día', 'Done, go to My day')}</button>`}</div>`;
    return `<div class="pc pc-wiz">${barraPerfil('mi')}${migas(Lg('Bienvenida', 'Welcome'))}<h1>${Lg('Bienvenida', 'Welcome')} <small class="pc-sub">${Lg('Paso', 'Step')} ${paso} ${Lg('de', 'of')} 3</small></h1>${barra}<div class="pc-card">${cuerpo}</div>${nav}</div>`;
  }
  function interruptores(pf, grupo) {
    const L = grupo === 'alertas'
      ? [['previa', Lg('Recordarme registrar mi lectura antes de los partidos de mis favoritos', 'Remind me to record my reading before my favourites play')], ['resultado', Lg('Avisarme cuando termine un partido que registré', 'Tell me when a match I recorded ends')], ['resumen', Lg('Mostrarme el resumen semanal los lunes', 'Show my weekly summary on Mondays')]]
      : grupo === 'priv' ? [['ranking', Lg('Aparecer en el ranking público con mi FAN # (sin nombre ni correo)', 'Appear in the public ranking with my FAN # (no name or email)')]]
      : [['pausa', Lg('Sugerirme una pausa después de un rato largo de uso', 'Suggest a break after long use')]];
    return `<ul class="pc-sw">${L.map(([k, t]) => { const on = !!(pf[grupo] && pf[grupo][k]); return `<li><span>${t}</span><button type="button" role="switch" class="pc-swb" aria-checked="${on}" data-pcsw="${grupo}.${k}" aria-label="${esc(t)}"><i></i></button></li>`; }).join('')}</ul>`;
  }

  /* ================= 2. Seguimiento ================= */
  function vistaSeguimiento() {
    const pf = perfil(), G = LSg('ad_analisis_guardados', []), R = (S.cfg.recientes || []).slice(0, 8);
    const prox = (id) => (Array.isArray(S.P) ? S.P.filter((p) => !fin(p) && (p.l === +id || p.v === +id) && new Date(p.f) > Date.now() - 2 * 36e5).sort((a, b) => a.f.localeCompare(b.f))[0] : null);
    const eq = pf.favEq.length ? `<ul class="pc-lis">${pf.favEq.map((id) => { const p = prox(id); return `<li><a href="#equipo-${esc(id)}">${escudo(+id)}<span><b>${esc(nomE(+id))}</b><small>${p ? Lg('Próximo: ', 'Next: ') + esc(nomE(p.l === +id ? p.v : p.l)) + ' · ' + esc(fecha(p.f)) : Lg('Sin próximo partido en la base', 'No upcoming match')}</small></span></a><button type="button" class="lnk" data-pceq="${esc(id)}" aria-label="${Lg('Quitar', 'Remove')} ${esc(nomE(+id))}">${Lg('Quitar', 'Remove')}</button></li>`; }).join('')}</ul>` : vacio(Lg('Todavía no seguís ningún equipo.', 'You follow no teams yet.'), `<button type="button" class="btn pri" data-pcir="2">${Lg('Elegir equipos', 'Pick teams')}</button>`);
    const co = favComps().length ? `<div class="pc-chips">${favComps().map((c) => `<a class="chip" href="#competicion-${esc(c)}">${esc(nomC(c))}</a>`).join('')}</div><p><a class="btn" href="#favoritos">${Lg('Ver los partidos de mis competiciones', 'Matches of my competitions')}</a></p>` : vacio(Lg('Todavía no fijaste competiciones.', 'No pinned competitions yet.'), `<button type="button" class="btn pri" data-pcir="2">${Lg('Elegir competiciones', 'Pick competitions')}</button>`);
    const gu = tarjeta(Lg('Guardados', 'Saved'), `<p class="pc-big">${nf(G.length)}</p><p class="pc-sub">${Lg('análisis guardados en Mi análisis (no cambian una vez guardados)', 'analyses saved in My analysis (immutable)')}</p><div class="pc-fb"><a class="btn" href="#jugada">${Lg('Abrir Mi análisis', 'Open My analysis')}</a><a class="btn" href="#analisis">${Lg('Mis análisis', 'My analyses')}</a></div>`);
    const hi = tarjeta(Lg('Historial reciente', 'Recent history'), R.length ? `<ul class="pc-lis">${R.map(([h, t, f]) => `<li><a href="#${esc(h)}"><b>${esc(t)}</b><small>${esc(fecha(f))}</small></a></li>`).join('')}</ul>` : vacio(Lg('Las pantallas que visites con tu perfil aparecen acá.', 'Screens you visit appear here.')));
    return `<div class="pc">${barraPerfil('seg')}${migas(Lg('Seguimiento', 'Following'))}<h1>${Lg('Seguimiento', 'Following')}</h1><p class="pc-sub">${Lg('Favoritos, guardados e historial en un solo lugar.', 'Favourites, saved items and history in one place.')}</p>
      <div class="pc-grid2">${tarjeta(Lg('Mis equipos', 'My teams'), eq)}${tarjeta(Lg('Mis competiciones', 'My competitions'), co)}${gu}${hi}</div></div>`;
  }

  /* ================= 3. Mi análisis y diario ================= */
  function formulario(p, e) {
    const x = e || {pick: '', conf: 2, goles: '', claves: '', tags: []};
    return `<form class="pc-card pc-form" data-pcform="${p.id}" ${e ? `data-pcedit="${esc(e.id)}"` : ''}>
      <p class="pc-ruta">${esc(nomC(p.c))} · ${esc(fecha(p.f))}</p><h2 class="pc-h pc-vs"><span class="pc-eq">${escudo(p.l)}<span>${esc(nomE(p.l))}</span></span><span class="pc-x">vs</span><span class="pc-eq">${escudo(p.v)}<span>${esc(nomE(p.v))}</span></span></h2>
      <fieldset><legend>${Lg('1. ¿Qué creés que va a pasar?', '1. What do you think will happen?')} ${rot('op')}</legend><div class="pc-seg">${Object.entries(PICK_T()).map(([k, t]) => `<label><input type="radio" name="pick" value="${k}" ${x.pick === k ? 'checked' : ''} required><span>${t}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>${Lg('2. ¿Cuánta confianza tenés?', '2. How confident are you?')}</legend><div class="pc-seg">${Object.entries(CONF_T()).map(([k, t]) => `<label><input type="radio" name="conf" value="${k}" ${+x.conf === +k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>${Lg('3. Goles (opcional)', '3. Goals (optional)')}</legend><div class="pc-seg">${[['', Lg('Sin opinión', 'No view')], ['mas', Lg('Más de 2,5', 'Over 2.5')], ['menos', Lg('Menos de 2,5', 'Under 2.5')]].map(([k, t]) => `<label><input type="radio" name="goles" value="${k}" ${(x.goles || '') === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>${Lg('4. ¿En qué te fijaste? (opcional)', '4. What did you look at? (optional)')}</legend><div class="pc-chips">${TAGS().map(([k, t]) => `<label class="chip pc-tag"><input type="checkbox" name="tags" value="${k}" ${(x.tags || []).includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      <label class="pc-lab">${Lg('5. Tu lectura en pocas palabras (opcional, hasta 400 letras)', '5. Your reading in a few words (optional, up to 400 chars)')}<textarea name="claves" maxlength="400" rows="3">${esc(x.claves || '')}</textarea></label>
      ${p.m ? `<details class="pc-mod"><summary>${Lg('Ver la estimación del modelo (aparte de tu opinión)', 'See the model estimate (separate from your view)')}</summary><p>${rot('est')} ${Lg('Local', 'Home')} ${nf(100 * p.m.p1)} % · ${Lg('Empate', 'Draw')} ${nf(100 * p.m.px)} % · ${Lg('Visitante', 'Away')} ${nf(100 * p.m.p2)} %</p><p class="pc-nota">${Lg('Se guarda una foto de esta estimación junto a tu lectura, para compararlas después en igualdad de condiciones.', 'A snapshot is kept with your reading for a fair comparison later.')}</p></details>` : ''}
      <p class="pc-nota">${IC.candado} ${Lg('Podés cambiarla o borrarla hasta que empiece el partido. Después queda sellada y solo podés agregar lo que aprendiste.', 'Editable until kick-off; then it is sealed and you can only add what you learned.')}</p>
      <div class="pc-fb"><button class="btn pri" type="submit">${e ? Lg('Guardar cambios', 'Save changes') : Lg('Guardar mi lectura', 'Save my reading')}</button><a class="btn" href="#mi-diario">${Lg('Cancelar', 'Cancel')}</a></div></form>`;
  }
  /* "Qué ocurrió": estadísticas reales del partido si API-Football las trae (ficha del partido, ligas-hoy.js) */
  function queOcurrio(p) {
    let st = null;
    try { const m = A.idApiDeBase && A.idApiDeBase(p.id), f = m && A.fichaAF && A.fichaAF(m); st = f && Array.isArray(f.stats) ? f.stats : null; } catch (err) { st = null; }
    if (!st) return '';
    const N = [['Total Shots', Lg('Remates', 'Shots')], ['Shots on Goal', Lg('Remates al arco', 'Shots on target')], ['Ball Possession', Lg('Posesión', 'Possession')], ['expected_goals', Lg('Goles esperados (xG)', 'Expected goals (xG)')], ['Corner Kicks', Lg('Córners', 'Corners')]];
    const filas = N.map(([k, t]) => { const r = st.find((x) => x[0] === k); if (!r) return ''; const a = parseFloat(String(r[1]).replace('%', '')) || 0, b = parseFloat(String(r[2]).replace('%', '')) || 0, tot = a + b || 1; return `<div class="pc-st"><span>${esc(String(r[1]))}</span><small>${t}</small><span>${esc(String(r[2]))}</span><i aria-hidden="true"><em style="width:${(100 * a / tot).toFixed(1)}%"></em><em class="v" style="width:${(100 * b / tot).toFixed(1)}%"></em></i></div>`; }).join('');
    return filas ? `<div class="pc-qo"><h3>${Lg('Qué ocurrió', 'What happened')}</h3>${filas}<p class="pc-nota">${Lg('Fuente: API-Football (dato real).', 'Source: API-Football (real data).')}</p></div>` : '';
  }
  function tarjetaEntrada(e, abierta) {
    const st = estadoE(e), p = partidoDe(e), ok = acerto(e), gok = golesOk(e), pm = pModelo(e);
    const res = fin(p) ? `<div class="pc-marc"><b aria-label="${Lg('Resultado final', 'Final score')} ${p.gl} a ${p.gv}">${p.gl} : ${p.gv}</b><span class="pc-fin">${Lg('Finalizado', 'Full time')}</span>${rot('real')}</div>${queOcurrio(p)}` : '';
    const veredicto = ok == null ? '' : `<p class="pc-ver ${ok ? 'si' : 'no'}">${ok ? Lg('Tu lectura del resultado coincidió con lo que pasó.', 'Your reading matched the result.') : Lg('Lo que pasó fue distinto a tu lectura.', 'What happened differed from your reading.')}${gok == null ? '' : ' ' + (gok ? Lg('La de goles también.', 'Goals too.') : Lg('La de goles no.', 'Goals did not.'))}</p>`;
    const cuerpo = `<dl class="pc-dl"><div><dt>${Lg('Tu lectura', 'Your reading')}</dt><dd>${esc(PICK_T()[e.pick] || '—')} · ${Lg('confianza', 'confidence')} ${esc((CONF_T()[e.conf] || '—').toLowerCase())}${e.goles ? ' · ' + (e.goles === 'mas' ? Lg('más de 2,5 goles', 'over 2.5 goals') : Lg('menos de 2,5 goles', 'under 2.5 goals')) : ''}</dd></div>
      ${e.tags && e.tags.length ? `<div><dt>${Lg('Te fijaste en', 'You looked at')}</dt><dd>${e.tags.map((k) => esc((TAGS().find((x) => x[0] === k) || [k, k])[1])).join(', ')}</dd></div>` : ''}
      ${e.claves ? `<div><dt>${Lg('En tus palabras', 'In your words')}</dt><dd>${esc(e.claves)}</dd></div>` : ''}
      ${pm != null ? `<div><dt>${Lg('El modelo le daba a tu opción', 'The model gave your pick')}</dt><dd>${pc(pm)} <small>(${Lg('foto al registrar', 'snapshot at recording')})</small></dd></div>` : ''}
      <div><dt>${Lg('Registrada', 'Recorded')}</dt><dd>${esc(fecha(e.t))}</dd></div></dl>`;
    const acciones = st === 'abierta' ? `<div class="pc-fb"><a class="btn" href="#mi-diario/editar/${esc(e.id)}">${Lg('Cambiar', 'Edit')}</a><button type="button" class="btn pc-peligro" data-pcborrar="${esc(e.id)}">${Lg('Borrar', 'Delete')}</button></div>`
      : st === 'revisar' || st === 'revisada' ? `<form class="pc-apr" data-pcapr="${esc(e.id)}"><label class="pc-lab">${Lg('¿Qué aprendiste de este partido? (opcional)', 'What did you learn from this match? (optional)')}<textarea name="aprendi" maxlength="400" rows="2">${esc((e.rev && e.rev.aprendi) || '')}</textarea></label><button class="btn ${st === 'revisar' ? 'pri' : ''}" type="submit">${st === 'revisar' ? Lg('Guardar reflexión', 'Save reflection') : Lg('Guardar', 'Save')}</button></form>` : `<p class="pc-nota">${IC.reloj} ${Lg('Sellada al empezar el partido. Cuando termine, la contrastás acá.', 'Sealed at kick-off. Review it here when it ends.')}</p>`;
    return `<article class="pc-ent st-${st}" id="pc-e-${esc(e.id)}"><details ${abierta ? 'open' : ''}><summary><span class="pc-est st-${st}">${EST_T()[st]}</span><b>${esc(e.l)} – ${esc(e.v)}</b><small>${esc(e.c || '')} · ${esc(fecha(e.f))}</small></summary>${res}${veredicto}${cuerpo}${acciones}</details></article>`;
  }
  function vistaDiario(arg) {
    const [, modo, id] = String(arg || '').split('/');
    const D = diario();
    if (modo === 'nueva' || modo === 'editar') {
      const e = modo === 'editar' ? D.find((x) => x.id === id) : null;
      const p = (S.byId && S.byId.get(+(e ? e.pid : id))) || null;
      if (!p) return `<div class="pc">${barraPerfil('dia')}${migas(Lg('Mi diario', 'My journal'))}${vacio(Lg('No encontramos ese partido en nuestra base.', 'Match not found.'), `<a class="btn" href="#mi-diario">${Lg('Volver al diario', 'Back to journal')}</a>`)}</div>`;
      if (new Date(p.f).getTime() <= Date.now()) return `<div class="pc">${barraPerfil('dia')}${migas(Lg('Mi diario', 'My journal'))}${vacio(Lg('Este partido ya empezó: las lecturas se registran antes del inicio para que valgan.', 'This match has started: readings must be recorded before kick-off.'), `<a class="btn" href="#mi-diario">${Lg('Volver al diario', 'Back to journal')}</a>`)}</div>`;
      if (!e && yaRegistrada(p.id)) { const ya = D.find((x) => String(x.pid) === String(p.id)); setTimeout(() => { location.hash = 'mi-diario/editar/' + ya.id; }, 0); }
      return `<div class="pc">${barraPerfil('dia')}${migas(Lg('Mi diario', 'My journal'))}<h1>${e ? Lg('Cambiar mi lectura', 'Edit my reading') : Lg('Registrar mi lectura', 'Record my reading')}</h1><p class="pc-sub">${Lg('Etapa 1 de 2: antes del partido.', 'Stage 1 of 2: before the match.')}</p>${formulario(p, e)}</div>`;
    }
    const f = U.pcFiltro || 'todas', cnt = (s) => D.filter((e) => estadoE(e) === s).length;
    const L = D.filter((e) => f === 'todas' || estadoE(e) === f).sort((a, b) => ({revisar: 0, abierta: 1, espera: 2, revisada: 3}[estadoE(a)] - {revisar: 0, abierta: 1, espera: 2, revisada: 3}[estadoE(b)]) || String(b.f).localeCompare(String(a.f)));
    const filtros = `<div class="pc-chips" role="group" aria-label="${Lg('Filtrar lecturas', 'Filter readings')}">${[['todas', Lg('Todas', 'All'), D.length], ['revisar', EST_T().revisar, cnt('revisar')], ['abierta', EST_T().abierta, cnt('abierta')], ['espera', Lg('Esperando resultado', 'Awaiting result'), cnt('espera')], ['revisada', EST_T().revisada, cnt('revisada')]].map(([k, t, n]) => `<button type="button" class="chip" data-pcfil="${k}" aria-pressed="${f === k}">${t} <b>${n}</b></button>`).join('')}</div>`;
    const prox = proximos(72, 6).filter((x) => !yaRegistrada(x.p.id));
    const herr = `<div class="pc-herr"><a class="pc-herr-a" href="#jugada">${IC.diario}<span><b>${Lg('Mi análisis', 'My analysis')}</b><small>${Lg('Armar y calcular un análisis con el modelo', 'Build and compute an analysis')}</small></span>${IC.flecha}</a><a class="pc-herr-a" href="#analisis">${IC.estrella}<span><b>${Lg('Mis análisis', 'My analyses')}</b><small>${Lg('Pronósticos, jugada a ciegas y rendimiento', 'Forecasts, blind game and performance')}</small></span>${IC.flecha}</a></div>`;
    const sel = id ? D.find((x) => x.id === id) : null;
    return `<div class="pc">${barraPerfil('dia')}${migas(Lg('Mi análisis y diario', 'My analysis and journal'))}<h1>${Lg('Mi análisis y diario', 'My analysis and journal')}</h1>
      <p class="pc-sub">${Lg('Escribí tu lectura antes del partido y contrastala después con lo que pasó. Aprendés de tus observaciones, sin dinero y sin recomendaciones de apuestas.', 'Write your reading before the match and compare it after. Learn from your observations, with no money and no betting tips.')}</p>
      ${herr}
      <div class="pc-lay"><div class="pc-col-a">${tarjeta(Lg('Mis lecturas', 'My readings'), `${filtros}${L.length ? L.map((e) => tarjetaEntrada(e, (sel && sel.id === e.id) || estadoE(e) === 'revisar')).join('') : vacio(D.length ? Lg('No hay lecturas con este filtro.', 'No readings with this filter.') : Lg('Todavía no registraste ninguna lectura. Elegí un partido de la derecha para empezar.', 'No readings yet. Pick a match to start.'))}`, 'pc-ancho')}</div>
      <div class="pc-col-b">${tarjeta(Lg('Registrar antes del partido', 'Record before the match'), prox.length ? `<ul class="pc-fps">${prox.map((x) => filaPartido(x.p, x.fav)).join('')}</ul>` : vacio(Lg('No hay partidos próximos sin lectura en los próximos 3 días.', 'No upcoming matches without a reading.'), `<a class="btn" href="#partidos">${Lg('Buscar un partido', 'Find a match')}</a>`))}</div></div></div>`;
  }

  /* ================= 5. Progreso FAN ================= */
  function resumen(D) {
    const ev = D.filter((e) => acerto(e) != null), ac = ev.filter((e) => acerto(e)).length;
    const porConf = [1, 2, 3].map((k) => { const x = ev.filter((e) => +e.conf === k); return {k, n: x.length, ac: x.filter((e) => acerto(e)).length}; });
    const conModelo = ev.filter((e) => e.m), modeloAc = conModelo.filter((e) => { const p = partidoDe(e), r = resultado(p), m = e.m, top = m.p1 >= m.px && m.p1 >= m.p2 ? '1' : m.p2 >= m.px ? '2' : 'X'; return top === r; }).length;
    const tags = {}; for (const e of D) for (const t of e.tags || []) tags[t] = (tags[t] || 0) + 1;
    return {n: D.length, ev: ev.length, ac, tasa: ev.length ? ac / ev.length : null, porConf, nm: conModelo.length, tasaM: conModelo.length ? modeloAc / conModelo.length : null, tasaYoM: conModelo.length ? conModelo.filter((e) => acerto(e)).length / conModelo.length : null, tags: Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 4)};
  }
  function vistaProgreso() {
    const D = diario(), d7 = Date.now() - 7 * 864e5, S7 = D.filter((e) => new Date(e.f).getTime() >= d7), R7 = resumen(S7), RT = resumen(D);
    const semanas = new Set(D.map((e) => { const d = new Date(e.t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); }));
    let racha = 0; { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); while (semanas.has(d.toISOString().slice(0, 10))) { racha++; d.setDate(d.getDate() - 7); } }
    const kp = (t, v, s) => `<div class="pc-kpi"><span>${t}</span><b>${v}</b><small>${s}</small></div>`;
    const muestra = (n) => (n < 20 ? `<p class="pc-nota">${Lg(`Con ${n} lecturas contrastadas el porcentaje todavía cambia mucho: tomalo como orientación, no como medida firme.`, `With ${n} reviewed readings the rate is still noisy.`)}</p>` : '');
    const conf = `<table class="t pc-t"><thead><tr><th scope="col">${Lg('Tu confianza', 'Your confidence')}</th><th scope="col">${Lg('Lecturas', 'Readings')}</th><th scope="col">${Lg('Coincidieron', 'Matched')}</th></tr></thead><tbody>${RT.porConf.map((x) => `<tr><td>${CONF_T()[x.k]}</td><td>${nf(x.n)}</td><td>${x.n ? pc(x.ac / x.n) : '—'}</td></tr>`).join('')}</tbody></table><p class="pc-nota">${Lg('Si estás bien calibrado, cuando decís "alta" coincidís más veces que cuando decís "baja".', 'If well calibrated, "high" should match more often than "low".')}</p>`;
    const errores = D.filter((e) => acerto(e) === false).slice(0, 5);
    const apr = D.filter((e) => e.rev && e.rev.aprendi).sort((a, b) => String(b.rev.t).localeCompare(String(a.rev.t))).slice(0, 5);
    return `<div class="pc">${barraPerfil('pro')}${migas(Lg('Progreso FAN', 'FAN progress'))}<h1>${Lg('Progreso FAN', 'FAN progress')}</h1><p class="pc-sub">${Lg('Tu aprendizaje con el diario. Se mide con tus propias lecturas, sin dinero.', 'Your learning from the journal. Measured on your own readings, no money.')}</p>
      <h2 class="pc-h2">${Lg('Resumen de los últimos 7 días', 'Last 7 days')}</h2>
      <div class="pc-kpis">${kp(Lg('Lecturas', 'Readings'), nf(R7.n), Lg('partidos de esta semana', 'matches this week'))}${kp(Lg('Contrastadas', 'Reviewed'), nf(R7.ev), Lg('con resultado final', 'with final result'))}${kp(Lg('Coincidieron', 'Matched'), pc(R7.tasa), R7.ev ? `${nf(R7.ac)} ${Lg('de', 'of')} ${nf(R7.ev)}` : Lg('sin datos', 'no data'))}${kp(Lg('Racha', 'Streak'), nf(racha), Lg('semanas seguidas con lecturas', 'weeks in a row with readings'))}</div>
      <div class="pc-grid2">${tarjeta(Lg('Desde que empezaste', 'Since you started'), `<p class="pc-big">${pc(RT.tasa)}</p><p class="pc-sub">${Lg('de tus lecturas coincidió con el resultado', 'of your readings matched')} (${nf(RT.ac)} ${Lg('de', 'of')} ${nf(RT.ev)})</p>${muestra(RT.ev)}`)}
      ${tarjeta(Lg('Vos y el modelo, en los mismos partidos', 'You vs the model, same matches') + ' ' + rot('est'), RT.nm ? `<div class="pc-vs2"><div><span>${Lg('Vos', 'You')}</span><b>${pc(RT.tasaYoM)}</b></div><div><span>${Lg('Favorito del modelo', 'Model favourite')}</span><b>${pc(RT.tasaM)}</b></div></div><p class="pc-nota">${Lg(`Comparado en ${RT.nm} partidos con la foto del modelo guardada al registrar. No es un ranking: sirve para ver dónde tu mirada suma.`, `Compared on ${RT.nm} matches using the model snapshot.`)}</p>` : vacio(Lg('Cuando contrastes lecturas con estimación del modelo, aparece la comparación.', 'Appears once you review readings with a model estimate.')))}
      ${tarjeta(Lg('Tu calibración', 'Your calibration'), conf)}
      ${tarjeta(Lg('En qué te fijás más', 'What you look at most'), RT.tags.length ? `<ul class="pc-lis">${RT.tags.map(([k, n]) => `<li><span><b>${esc((TAGS().find((x) => x[0] === k) || [k, k])[1])}</b><small>${nf(n)} ${Lg('lecturas', 'readings')}</small></span></li>`).join('')}</ul>` : vacio(Lg('Marcá en qué te fijaste al registrar y acá vas a ver tu estilo.', 'Tag your readings to see your style.')))}
      ${tarjeta(Lg('Revisar errores', 'Review mistakes'), errores.length ? `<ul class="pc-lis">${errores.map((e) => `<li><a href="#mi-diario/ver/${esc(e.id)}"><b>${esc(e.l)} – ${esc(e.v)}</b><small>${Lg('Dijiste', 'You said')}: ${esc(PICK_T()[e.pick])}${e.claves ? ' · ' + esc(e.claves.slice(0, 80)) : ''}</small></a></li>`).join('')}</ul>` : vacio(Lg('Sin lecturas distintas al resultado todavía.', 'No missed readings yet.')))}
      ${tarjeta(Lg('Lo que aprendiste', 'What you learned'), apr.length ? `<ul class="pc-lis">${apr.map((e) => `<li><span><b>${esc(e.l)} – ${esc(e.v)}</b><small>${esc(e.rev.aprendi)}</small></span></li>`).join('')}</ul>` : vacio(Lg('Al contrastar una lectura podés anotar qué aprendiste.', 'Note what you learned when reviewing.')))}</div>
      <div class="pc-herr"><a class="pc-herr-a" href="#prueba">${IC.ojo}<span><b>${Lg('Así le fue al modelo', 'Model track record')}</b><small>${Lg('Registro público sellado antes de cada partido', 'Public ledger sealed before kick-off')}</small></span>${IC.flecha}</a><a class="pc-herr-a" href="#logros">${IC.progreso}<span><b>${Lg('Mis logros', 'My achievements')}</b><small>${Lg('Reconocimientos por aprender, nunca por dinero', 'Recognition for learning, never money')}</small></span>${IC.flecha}</a></div></div>`;
  }

  /* ================= 6. Configuración ================= */
  function vistaConfig() {
    const pf = perfil(), sy = estadoSync();
    return `<div class="pc">${barraPerfil('cfg')}${migas(Lg('Configuración', 'Settings'))}<h1>${Lg('Configuración', 'Settings')}</h1><p class="pc-sub">${Lg('Todo es voluntario y se puede cambiar cuando quieras.', 'Everything is optional and can be changed any time.')}</p>
      <div class="pc-grid2">${tarjeta(Lg('Alertas', 'Alerts'), interruptores(pf, 'alertas') + `<p class="pc-nota">${Lg('Por ahora se ven dentro de la web (en Mi día). No mandamos notificaciones al celular ni correos.', 'Shown inside the web (My day) for now. No push or email.')}</p>`)}
      ${tarjeta(Lg('Privacidad', 'Privacy'), interruptores(pf, 'priv') + `<p class="pc-nota">${Lg('Tus estadísticas personales y tu diario los ves solo vos. La administración nunca ve tu correo: solo el FAN #.', 'Only you see your stats and journal. Admins never see your email.')}</p><p class="pc-nota">${esc(sy[0])}</p><div class="pc-fb"><button type="button" class="btn" data-pcexp="1">${Lg('Descargar mi diario (JSON)', 'Download my journal (JSON)')}</button><button type="button" class="btn pc-peligro" data-pcvaciar="1">${Lg('Borrar mi diario de este dispositivo', 'Delete my journal from this device')}</button></div>`)}
      ${tarjeta(Lg('Bienestar', 'Wellbeing'), interruptores(pf, 'bienestar') + `<div class="pc-fb"><a class="btn" href="#banca-disciplina">${Lg('Límites y pausa de Mi banca', 'Bankroll limits and pause')}</a></div><p class="pc-nota">${Lg('AnalyticData no es una casa de apuestas. Si sentís que jugar te está afectando, pedí ayuda: en Argentina, la línea gratuita del SEDRONAR es el 141.', 'AnalyticData is not a bookmaker. If gambling affects you, seek help.')}</p>`)}
      ${tarjeta(Lg('Cuenta, idioma y ayuda', 'Account, language and help'), `<ul class="pc-lis"><li><a href="#cuenta"><b>${Lg('Mi cuenta', 'My account')}</b><small>${Lg('Ingreso, contraseña y cierre de sesión', 'Login, password and logout')}</small></a></li><li><a href="#portal-preferencias"><b>${Lg('Mi portal personal', 'My personal portal')}</b><small>${Lg('Preferencias del portal y baja de la cuenta', 'Portal preferences and account deletion')}</small></a></li><li><a href="#configuracion"><b>${Lg('Preferencias de la web', 'Web preferences')}</b><small>${Lg('Idioma, animaciones, vista de partidos', 'Language, animations, match view')}</small></a></li><li><a href="#mi-bienvenida"><b>${Lg('Repetir la bienvenida', 'Redo the welcome')}</b><small>${Lg('Objetivo, equipos y competiciones', 'Goal, teams and competitions')}</small></a></li><li><a href="#ayuda"><b>${Lg('Ayuda', 'Help')}</b><small>${Lg('Preguntas frecuentes', 'FAQ')}</small></a></li></ul>`)}</div></div>`;
  }

  /* ================= ruta #mi ================= */
  V.mi = (arg) => {
    const a = String(arg || '').split('/')[0];
    if (a === 'bienvenida') return vistaBienvenida();
    if (a === 'seguimiento') return vistaSeguimiento();
    if (a === 'diario') return vistaDiario(arg);
    if (a === 'progreso') return vistaProgreso();
    if (a === 'configuracion') return vistaConfig();
    return vistaMi();
  };

  /* ================= la misma barra arriba de las pantallas existentes del perfil ================= */
  const d0 = A.despues;
  A.despues = (v) => {
    if (typeof d0 === 'function') d0(v);
    try {
      const h = location.hash.slice(1) || 'portada', act = entradaDe(h), app = document.getElementById('app');
      document.body.classList.toggle('con-perfil-nav', !!act);
      if (app && act && v !== 'mi' && !app.querySelector('.pc-nav') && conPerfil() && !app.querySelector('[data-cuform="nueva"],[data-cuform="ingreso"]')) app.insertAdjacentHTML('afterbegin', `<div class="pc pc-sobre">${barraPerfil(act)}</div>`);
      const nav = app && app.querySelector('.pc-nav-l [aria-current="page"]'); if (nav && nav.scrollIntoView && innerWidth < 768) { const box = nav.closest('.pc-nav-l'); box.scrollLeft = nav.offsetLeft - box.clientWidth / 2 + nav.clientWidth / 2; }
      /* acceso "Mi perfil" en el menú lateral */
      const side = document.querySelector('#side nav[data-nav]');
      if (side && !side.querySelector('[href="#mi"]')) side.insertAdjacentHTML('afterbegin', `<a class="it pc-side" href="#mi">${IC.casa}<span>${Lg('Mi perfil', 'My profile')}</span></a>`);
      if (side) side.querySelectorAll('[href="#mi"]').forEach((a) => a.setAttribute('aria-current', act ? 'page' : 'false'));
      if (v === 'mi' && U.pcFoco) { const n = document.querySelector(U.pcFoco); U.pcFoco = null; if (n) n.focus(); }
    } catch (e) { /* nunca rompe la pantalla */ }
  };

  /* ================= eventos ================= */
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-pcnivel],[data-pcobj],[data-pcpaso],[data-pclisto],[data-pceq],[data-pcsw],[data-pcfil],[data-pcborrar],[data-pcexp],[data-pcvaciar],[data-pcir]'); if (!t) return;
    const d = t.dataset, pf = perfil();
    if (d.pcobj) { pf.obj = d.pcobj; guardarPerfil(pf); A.rerender(); }
    else if (d.pcnivel) { pf.nivel = d.pcnivel; guardarPerfil(pf); A.rerender(); }
    else if (d.pcpaso) { U.pcPaso = +d.pcpaso; A.rerender(); scrollTo(0, 0); }
    else if (d.pclisto) { pf.bienv = {hecho: true, t: ahoraISO()}; guardarPerfil(pf); U.pcPaso = 1; location.hash = 'mi'; }
    else if (d.pcir) { U.pcPaso = +d.pcir; location.hash = 'mi-bienvenida'; }
    else if (d.pceq) { const i = pf.favEq.map(String).indexOf(String(d.pceq)); if (i >= 0) pf.favEq.splice(i, 1); else if (pf.favEq.length < 30) pf.favEq.push(+d.pceq || d.pceq); guardarPerfil(pf); A.rerender(); }
    else if (d.pcsw) { const [g, k] = d.pcsw.split('.'); pf[g] = pf[g] || {}; pf[g][k] = !pf[g][k]; guardarPerfil(pf); t.setAttribute('aria-checked', String(!!pf[g][k])); }
    else if (d.pcfil) { U.pcFiltro = d.pcfil; A.rerender(); }
    else if (d.pcborrar) { const D = diario(), e = D.find((x) => x.id === d.pcborrar); if (!e || empezo(e)) return; if (!confirm(Lg('¿Borrar esta lectura? No se puede deshacer.', 'Delete this reading? This cannot be undone.'))) return; guardarDiario(D.filter((x) => x.id !== e.id)); A.rerender(); }
    else if (d.pcexp) { const b = new Blob([JSON.stringify({exportado: ahoraISO(), fan: fan(), perfil: perfil(), diario: diario()}, null, 2)], {type: 'application/json'}); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mi_diario_analyticdata.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
    else if (d.pcvaciar) { if (!confirm(Lg('¿Borrar todo tu diario de este dispositivo? Si tenés cuenta, lo guardado en la cuenta sigue ahí.', 'Delete your whole journal from this device?'))) return; LSp(K_D, []); A.rerender(); }
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target; if (!t.dataset || !t.dataset.pcbus) return;
    U.pcBus = t.value; clearTimeout(U._pcT);
    U._pcT = setTimeout(() => { A.rerender(); const i = document.querySelector('[data-pcbus]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
  });
  document.addEventListener('submit', (ev) => {
    const f = ev.target; if (!f || !f.dataset) return;
    if (f.dataset.pcform) {
      ev.preventDefault();
      const p = S.byId && S.byId.get(+f.dataset.pcform); if (!p) return;
      if (new Date(p.f).getTime() <= Date.now()) { alert(Lg('El partido ya empezó: la lectura no se puede guardar.', 'The match has started.')); A.rerender(); return; }
      const fd = new FormData(f), pick = fd.get('pick'); if (!pick) return;
      const D = diario(), edit = f.dataset.pcedit, prev = edit ? D.find((x) => x.id === edit) : null;
      if (prev && empezo(prev)) return;
      const e = Object.assign(prev || {id: tId(), t: ahoraISO()}, {u: ahoraISO(), pid: p.id, f: p.f, l: nomE(p.l), v: nomE(p.v), c: nomC(p.c), pick: String(pick), conf: +fd.get('conf') || 2, goles: String(fd.get('goles') || ''), tags: fd.getAll('tags').map(String).slice(0, 8), claves: String(fd.get('claves') || '').slice(0, 400), m: p.m ? {p1: p.m.p1, px: p.m.px, p2: p.m.p2} : null});
      guardarDiario(prev ? D : [e, ...D]);
      location.hash = 'mi-diario/ver/' + e.id;
    } else if (f.dataset.pcapr) {
      ev.preventDefault();
      const D = diario(), e = D.find((x) => x.id === f.dataset.pcapr); if (!e || !fin(partidoDe(e))) return;
      const p = partidoDe(e); e.rev = {t: (e.rev && e.rev.t) || ahoraISO(), gl: p.gl, gv: p.gv, aprendi: String(new FormData(f).get('aprendi') || '').slice(0, 400)}; e.u = ahoraISO();
      guardarDiario(D); A.rerender();
    }
  });

  window.ADX = Object.assign(window.ADX, {perfil: {ENT, entradaDe, leer: perfil, diario, resumen, estadoE, vaciarDiario: () => { guardarDiario([]); subir(); }}});
  if (/^#mi/.test(location.hash)) setTimeout(() => A.rerender(), 0);
})();
