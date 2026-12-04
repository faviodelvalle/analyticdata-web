/* AD Creator Studio · módulo del editor audiovisual (AD Motion Engine v0.1)
   Se carga después de app.js y solo toma las rutas #creator…; no modifica Analytic ni AD Tactical.
   Todo corre en el navegador: sin servidores, sin servicios pagos, sin claves.
   Proyectos en localStorage (ad_cs_v1), narraciones en IndexedDB (ad_cs / audio). */
'use strict';
(() => {
if (!window.ADX) return;
const {S, V, esc, fecha, lpLogo, xTiles, SEC, PROTO_TACTICAL} = window.ADX, render = () => window.ADX.render();
/* ---------- utilidades ---------- */
const $q = (s, r = document) => r.querySelector(s), $$q = (s, r = document) => [...r.querySelectorAll(s)];
const h = esc, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const mmss = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
const mmss0 = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const nf1 = v => (Math.round(v * 100) / 100).toLocaleString('es-AR', {maximumFractionDigits: 2});
const KEY = 'ad_cs_v1', VKEY = 'ad_cs_ver_', WPS = 2.6; // palabras por segundo de lectura en voz alta (≈156 por minuto)
const ICS = {
 film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M8 5l2 4M13 5l2 4"/>', plus: '<path d="M12 5v14M5 12h14"/>', folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/>', tpl: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
 list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M7 4h4v16H7zM14 4h4v16h-4z"/>', undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
 lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>', trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
 mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', down: '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>', text: '<path d="M4 6V4h16v2M12 4v16M8 20h8"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', board: '<rect x="2" y="5" width="20" height="14" rx="1.5"/><path d="M12 5v14"/><circle cx="12" cy="12" r="3"/>',
 flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>', sub: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 14h5M13 14h5M6 10h12"/>', vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9a4 4 0 0 1 0 6"/>', mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>', check: '<path d="M5 12l5 5L20 7"/>',
 info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
 cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 arrowr: '<path d="M5 12h14M13 6l6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M14.5 11.5v6M11.5 14.5h6"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'};
const I = (k, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICS[k] || ''}</svg>`;

/* ---------- almacenamiento ---------- */
function leer() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && Array.isArray(d.proyectos)) return d; } catch (e) {} return null; }
const ST = leer() || {proyectos: [], actual: null, marca: {nombre: 'Mi canal', usuario: '@micanal', color: '#22C55E', marcaAgua: true}, exportaciones: [], modo: 'guiado'};
ST.marca ||= {nombre: 'Mi canal', usuario: '@micanal', color: '#22C55E', marcaAgua: true}; ST.exportaciones ||= []; ST.modo ||= 'guiado';
let tGuardar = 0, ultimoGuardado = null, errGuardar = null;
function guardarYa() { try { localStorage.setItem(KEY, JSON.stringify(ST)); ultimoGuardado = new Date(); errGuardar = null; } catch (e) { errGuardar = 'No se pudo guardar en este navegador (espacio lleno o modo privado).'; } pintarEstadoGuardado(); }
function guardar() { clearTimeout(tGuardar); tGuardar = setTimeout(guardarYa, 350); pintarEstadoGuardado(true); }
function pintarEstadoGuardado(pend) { const e = $q('#cs-save'); if (!e) return; e.className = 'cs-save' + (errGuardar ? ' err' : pend ? ' pend' : '');
 e.textContent = errGuardar ? errGuardar : pend ? 'Guardando…' : ultimoGuardado ? `Guardado en este navegador · ${ultimoGuardado.toLocaleTimeString('es-AR', {hour: '2-digit', minute: '2-digit'})}` : 'Guardado automático en este navegador'; }
const versiones = id => { try { return JSON.parse(localStorage.getItem(VKEY + id) || '[]'); } catch (e) { return []; } };
function guardarVersion(p, motivo) { const L = versiones(p.id); L.unshift({f: new Date().toISOString(), motivo, p: JSON.stringify(p)}); L.length = Math.min(L.length, 12); try { localStorage.setItem(VKEY + p.id, JSON.stringify(L)); } catch (e) { L.length = 4; try { localStorage.setItem(VKEY + p.id, JSON.stringify(L)); } catch (e2) {} } }
/* IndexedDB para la narración (los audios no entran en localStorage) */
const idb = () => new Promise((ok, ko) => { const r = indexedDB.open('ad_cs', 1); r.onupgradeneeded = () => r.result.createObjectStore('audio'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const idbPut = async (k, v) => { const d = await idb(); return new Promise((ok, ko) => { const t = d.transaction('audio', 'readwrite'); t.objectStore('audio').put(v, k); t.oncomplete = ok; t.onerror = () => ko(t.error); }); };
const idbGet = async k => { const d = await idb(); return new Promise((ok, ko) => { const t = d.transaction('audio').objectStore('audio').get(k); t.onsuccess = () => ok(t.result); t.onerror = () => ko(t.error); }); };
const idbDel = async k => { const d = await idb(); return new Promise(ok => { const t = d.transaction('audio', 'readwrite'); t.objectStore('audio').delete(k); t.oncomplete = ok; t.onerror = ok; }); };

/* ---------- datos de partido (capa de datos: fuente + licencia + nivel en cada proyecto) ---------- */
const eqN = id => S.E[id]?.s || S.E[id]?.n || 'Equipo', eqNL = id => S.E[id]?.n || eqN(id), eqT = id => (S.E[id]?.tla || eqN(id).slice(0, 3)).toUpperCase();
const jugado = p => p.st === 'FINISHED' || p.st === 'AWARDED';
function ultimos(team, antes) { const L = []; for (let i = S.P.length - 1; i >= 0 && L.length < 5; i--) { const x = S.P[i]; if (x.f < antes && jugado(x) && x.gl != null && (x.l === team || x.v === team)) L.push(x); } return L; }
function resumenForma(team, antes) { const L = ultimos(team, antes); let gf = 0, gc = 0, pts = 0, vic = 0; const forma = L.map(x => { const a = x.l === team ? x.gl : x.gv, b = x.l === team ? x.gv : x.gl; gf += a; gc += b; const r = a > b ? 'V' : a === b ? 'E' : 'D'; pts += r === 'V' ? 3 : r === 'E' ? 1 : 0; vic += r === 'V'; return r; }).reverse();
 const n = L.length || 1; return {n: L.length, gf: gf / n, gc: gc / n, pts, vic, forma}; }
function datosPartido(p) {
 const c = S.CC[p.c] || {}, fl = resumenForma(p.l, p.f), fv = resumenForma(p.v, p.f), j = jugado(p) && p.gl != null;
 const M = [];
 if (j) M.push({k: 'res', n: 'Goles en el partido', l: p.gl, v: p.gv, d: 0}); if (j && p.hl != null) M.push({k: 'ht', n: 'Goles en el primer tiempo', l: p.hl, v: p.hv, d: 0}, {k: 'st2', n: 'Goles en el segundo tiempo', l: p.gl - p.hl, v: p.gv - p.hv, d: 0});
 if (fl.n && fv.n) M.push({k: 'gf5', n: `Goles a favor por partido · últimos ${Math.min(fl.n, fv.n)}`, l: fl.gf, v: fv.gf, d: 1}, {k: 'gc5', n: `Goles en contra por partido · últimos ${Math.min(fl.n, fv.n)}`, l: fl.gc, v: fv.gc, d: 1}, {k: 'pts5', n: `Puntos en los últimos ${Math.min(fl.n, fv.n)}`, l: fl.pts, v: fv.pts, d: 0}, {k: 'vic5', n: `Victorias en los últimos ${Math.min(fl.n, fv.n)}`, l: fl.vic, v: fv.vic, d: 0});
 return {fuente: 'real', id: p.id, etiqueta: 'Datos reales · football-data.org · cálculo AnalyticData', comp: c.n || p.c, fecha: p.f, jornada: p.md || null, jugado: j,
  L: {n: eqN(p.l), nl: eqNL(p.l), t: eqT(p.l)}, V: {n: eqN(p.v), nl: eqNL(p.v), t: eqT(p.v)}, gl: j ? p.gl : null, gv: j ? p.gv : null,
  metricas: M, forma: {l: fl.forma, v: fv.forma}, cobertura: {eventos: false, tracking: false, resultado: j, forma: !!(fl.n && fv.n)}, capturado: new Date().toISOString()}; }
const DEMO = () => ({fuente: 'demo', id: 'demo', etiqueta: 'Partido de demostración · equipos y datos ficticios', comp: 'Liga de demostración', fecha: '2026-05-12T21:00:00Z', jornada: 14, jugado: true,
 L: {n: 'Riverland', nl: 'Riverland FC', t: 'RIV'}, V: {n: 'Costa Norte', nl: 'Costa Norte', t: 'CNO'}, gl: 2, gv: 1,
 metricas: [{k: 'res', n: 'Goles en el partido', l: 2, v: 1, d: 0}, {k: 'pos', n: 'Posesión (%)', l: 62, v: 38, d: 0}, {k: 'xg', n: 'Goles esperados (xG)', l: 1.82, v: 1.04, d: 2}, {k: 'rem', n: 'Remates', l: 14, v: 8, d: 0}, {k: 'arco', n: 'Remates al arco', l: 6, v: 4, d: 0}, {k: 'pts5', n: 'Puntos en los últimos 5', l: 10, v: 7, d: 0}],
 forma: {l: ['V', 'V', 'E', 'V', 'D'], v: ['E', 'D', 'V', 'E', 'V']}, cobertura: {eventos: false, tracking: false, resultado: true, forma: true}, capturado: new Date().toISOString()});

/* ---------- pizarra táctica: formaciones y jugadas de ejemplo (simulación ilustrativa) ---------- */
const FORM = {
 '4-3-3': [[.05, .5], [.22, .86], [.2, .62], [.2, .38], [.22, .14], [.38, .68], [.32, .5], [.38, .32], [.52, .84], [.55, .5], [.52, .16]],
 '4-4-2': [[.05, .5], [.22, .86], [.2, .62], [.2, .38], [.22, .14], [.4, .84], [.37, .6], [.37, .4], [.4, .16], [.54, .6], [.54, .4]],
 '3-5-2': [[.05, .5], [.2, .72], [.18, .5], [.2, .28], [.42, .9], [.36, .66], [.31, .5], [.36, .34], [.42, .1], [.54, .6], [.54, .4]],
 '4-2-3-1': [[.05, .5], [.22, .86], [.2, .62], [.2, .38], [.22, .14], [.33, .6], [.33, .4], [.47, .84], [.46, .5], [.47, .16], [.57, .5]]};
const NUM = {'4-3-3': [1, 2, 4, 6, 3, 8, 5, 10, 7, 9, 11], '4-4-2': [1, 2, 4, 6, 3, 7, 8, 5, 11, 9, 10], '3-5-2': [1, 4, 2, 6, 7, 8, 5, 10, 3, 9, 11], '4-2-3-1': [1, 2, 4, 6, 3, 5, 8, 7, 10, 11, 9]};
const mueve = (L, dx, dy = 0, desde = 1) => L.map(([x, y], i) => i < desde ? [x, y] : [clamp(x + dx, .02, .98), clamp(y + dy, .03, .97)]);
const espejo = L => L.map(([x, y]) => [1 - x, 1 - y]);
function jugada(tipo, fa = '4-3-3', fb = '4-4-2') {
 const A0 = mueve(FORM[fa], .08), B0 = espejo(mueve(FORM[fb], -.02));
 if (tipo === 'presion') { const A = mueve(FORM[fa], .02), B = espejo(mueve(FORM[fb], -.1)); const A2 = A.map(([x, y], i) => i ? [clamp(x + .2 + (i > 7 ? .08 : 0), 0, .95), y] : [x + .05, y]);
  return {kf: [{a: A, b: B, ball: [B[2][0] - .02, B[2][1]]}, {a: A2, b: B.map(([x, y], i) => i === 1 ? [x - .02, y - .06] : [x, y]), ball: [B[1][0] - .03, B[1][1] - .06]}], dest: 9, rotulo: '9 · inicia la presión', zona: {x0: .74, y0: .55, x1: .98, y1: .98}, fa, fb}; }
 if (tipo === 'banda') { const A2 = A0.map(([x, y], i) => i === 1 ? [x + .3, y + .06] : i === 8 ? [x + .06, y - .14] : [x + .04, y]);
  const A3 = A2.map(([x, y], i) => i === 1 ? [x + .1, y - .02] : i === 9 ? [x + .1, y + .06] : [x + .02, y]);
  return {kf: [{a: A0, b: B0, ball: [A0[5][0] + .01, A0[5][1]]}, {a: A2, b: B0.map(([x, y], i) => i >= 5 ? [x, y + .05] : [x, y]), ball: [A2[1][0] + .01, A2[1][1]]}, {a: A3, b: B0.map(([x, y], i) => i >= 1 ? [x - .03, y + .04] : [x, y]), ball: [A3[9][0] + .02, A3[9][1]]}], dest: 2, rotulo: '2 · pasa al ataque', zona: null, fa, fb}; }
 if (tipo === 'base') return {kf: [{a: A0, b: B0, ball: [.5, .5]}, {a: A0, b: B0, ball: [.5, .5]}], dest: null, rotulo: '', zona: null, fa, fb};
 /* pase en profundidad: el 9 rompe la línea, el 10 la habilita */
 const A1 = A0.map(([x, y], i) => i === 9 ? [x + .2, y + .1] : i === 7 ? [x + .06, y + .04] : i >= 5 ? [x + .05, y] : [x + .02, y]);
 return {kf: [{a: A0, b: B0, ball: [A0[7][0] + .015, A0[7][1]]}, {a: A1, b: B0.map(([x, y], i) => i >= 1 && i <= 4 ? [x - .02, y] : [x - .01, y]), ball: [A1[9][0] + .015, A1[9][1]]}], dest: 9, rotulo: '9 · ataca el espacio', zona: {x0: .72, y0: .45, x1: .9, y1: .78}, fa, fb};
}

/* ---------- escenas ---------- */
const TIPOS = {portada: ['Portada', 'flag', '#8B5CF6'], datos: ['Gráfico de datos', 'chart', '#3B82F6'], racha: ['Racha (últimos 5)', 'chart', '#3B82F6'], pizarra: ['Pizarra táctica 2D', 'board', '#22C55E'], texto: ['Idea destacada', 'text', '#8B5CF6'], cierre: ['Cierre', 'flag', '#8B5CF6'], encuesta: ['Encuesta (ficticia)', 'list', '#F59E0B'], intro: ['Intro de marca', 'spark', '#8B5CF6'], tarjeta: ['Tarjeta de dato', 'chart', '#06B6D4'], video: ['Video propio + dibujos', 'film', '#EC4899']};
const PH = '[Escribí acá con tus palabras]';
function escena(tipo, o = {}) { const d = {id: uid(), tipo, dur: 6, titulo: '', texto: '', bloqueada: false};
 if (tipo === 'portada') Object.assign(d, {dur: 5, titulo: ''});
 if (tipo === 'datos') Object.assign(d, {dur: 8, titulo: 'Los números del partido', metricas: null});
 if (tipo === 'racha') Object.assign(d, {dur: 6, titulo: 'Cómo llegaban'});
 if (tipo === 'pizarra') Object.assign(d, {dur: 12, titulo: 'La jugada', piz: jugada(o.jugada || 'profundidad'), tray: true, flechas: true});
 if (tipo === 'texto') Object.assign(d, {dur: 6, titulo: 'La clave'});
 if (tipo === 'cierre') Object.assign(d, {dur: 5, titulo: 'Conclusión'});
 if (tipo === 'encuesta') Object.assign(d, {dur: 8, titulo: 'La comunidad'});
 if (tipo === 'intro') Object.assign(d, {dur: 2.5, titulo: ''});
 if (tipo === 'video') Object.assign(d, {dur: 8, titulo: 'Mirá la jugada', vid: null, trazos: []});
 if (tipo === 'tarjeta') Object.assign(d, {dur: 7, titulo: 'El dato', tj: {k: '', modo: 'comparacion'}});
 return Object.assign(d, o.extra || {}); }
const PLANTILLAS = [
 {k: 'jugada', n: 'Análisis de una jugada', d: 'Explicá una acción con tu pizarra 2D y los datos del partido.', dur: 45, esc: [['portada'], ['datos'], ['pizarra', 'profundidad'], ['texto'], ['cierre']],
  guion: '[Introducción]\n' + PH + '\n\n[Contexto]\nQué dicen los datos del partido. ' + PH + '\n\n[La jugada]\nCómo se movieron los jugadores. ' + PH + '\n\n[La clave]\n' + PH + '\n\n[Conclusión]\n' + PH},
 {k: 'resumen', n: 'Resumen de partido', d: 'Resultado, números y cómo llegaban los equipos.', dur: 30, esc: [['portada'], ['datos'], ['racha'], ['cierre']], guion: '[Introducción]\n' + PH + '\n\n[Los números]\n' + PH + '\n\n[Cómo llegaban]\n' + PH + '\n\n[Conclusión]\n' + PH},
 {k: 'previa', n: 'Previa de partido', d: 'Para partidos que todavía no se jugaron: forma reciente y qué esperar.', dur: 30, esc: [['portada'], ['racha'], ['datos'], ['cierre']], guion: '[Introducción]\n' + PH + '\n\n[Cómo llegan]\n' + PH + '\n\n[Los números]\n' + PH + '\n\n[Qué espero]\n' + PH},
 {k: 'presion', n: 'Presión alta explicada', d: 'Pizarra con la presión y una idea central.', dur: 45, esc: [['portada'], ['pizarra', 'presion'], ['texto'], ['cierre']], guion: '[Introducción]\n' + PH + '\n\n[Cómo presiona]\n' + PH + '\n\n[La clave]\n' + PH + '\n\n[Conclusión]\n' + PH},
 {k: 'banda', n: 'Ataque por banda', d: 'Secuencia de tres momentos con proyección del lateral.', dur: 40, esc: [['portada'], ['pizarra', 'banda'], ['datos'], ['cierre']], guion: '[Introducción]\n' + PH + '\n\n[La secuencia]\n' + PH + '\n\n[Los números]\n' + PH + '\n\n[Conclusión]\n' + PH},
 {k: 'dato', n: 'Dato curioso', d: 'Un número, una idea, 15 segundos.', dur: 15, esc: [['portada'], ['datos'], ['cierre']], guion: '[Gancho]\n' + PH + '\n\n[El dato]\n' + PH + '\n\n[Cierre]\n' + PH},
 {k: 'blanco', n: 'Proyecto en blanco', d: 'Empezás de cero y agregás las escenas que quieras.', dur: 30, esc: [['portada'], ['cierre']], guion: ''}];
const PLANT_PEND = ['Comparación de jugadores', 'Rendimiento individual', 'Análisis de un entrenador', 'Análisis de sustituciones', 'Comparación histórica', 'Evolución estadística'];

function nuevoProyecto({nombre, partido, plantilla = 'jugada', formato = '9:16', tono = 'tactico'}) {
 const T = PLANTILLAS.find(t => t.k === plantilla) || PLANTILLAS[0], dp = partido === 'demo' ? DEMO() : partido ? datosPartido(partido) : null;
 const p = {id: uid(), nombre: nombre || (dp ? `${dp.L.n} vs ${dp.V.n}` : 'Proyecto sin título'), creado: new Date().toISOString(), actualizado: new Date().toISOString(), formato, tono, objetivo: T.dur, plantilla: T.k,
  partido: dp, guion: T.guion, escenas: T.esc.map(([t, j]) => escena(t, {jugada: j})), subt: true, narr: null, colA: '#4F8CFF', colB: '#F2C94C'};
 if (dp && !dp.jugado) p.escenas.forEach(e => { if (e.tipo === 'datos') e.metricas = dp.metricas.map(m => m.k); });
 repartirGuion(p, true); ST.proyectos.unshift(p); ST.actual = p.id; guardarYa(); return p; }
const proy = () => ST.proyectos.find(p => p.id === ST.actual) || null;
const total = p => p.escenas.reduce((a, e) => a + e.dur, 0);
const palabras = t => (t.replace(/\[[^\]]*\]/g, ' ').match(/[\p{L}\p{N}%]+/gu) || []).length;
const durLectura = t => palabras(t) / WPS;

/* el guion manda: cada párrafo es una escena. Las escenas bloqueadas no se tocan. */
function partirGuion(txt) { return txt.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => { const m = b.match(/^\[([^\]]{1,60})\]\s*\n?/); return {titulo: m ? m[1].trim() : '', texto: (m ? b.slice(m[0].length) : b).replace(/\s+/g, ' ').trim()}; }); }
function repartirGuion(p, inicial) {
 const B = partirGuion(p.guion); let i = 0, nuevas = 0; const libres = p.escenas.filter(e => !e.bloqueada && e.tipo !== 'intro');
 for (const e of libres) { const b = B[i++]; if (!b) { if (!inicial) e.texto = ''; continue; } e.texto = b.texto === PH ? '' : b.texto.replace(PH, '').trim(); if (b.titulo && (!e.titulo || inicial || e.tituloAuto)) { e.titulo = b.titulo; e.tituloAuto = true; }
  if (!inicial && e.texto) e.dur = clamp(Math.round((durLectura(e.texto) + .8) * 2) / 2, 3, 60); }
 const ciclo = ['datos', 'pizarra', 'texto'];
 while (i < B.length) { const b = B[i++], tipo = ciclo[nuevas++ % 3], e = escena(tipo); e.texto = b.texto; if (b.titulo) { e.titulo = b.titulo; e.tituloAuto = true; } e.dur = clamp(Math.round((durLectura(b.texto) + .8) * 2) / 2, 3, 60);
  const ci = p.escenas.findIndex(x => x.tipo === 'cierre'); ci >= 0 && ci === p.escenas.length - 1 ? p.escenas.splice(ci, 0, e) : p.escenas.push(e); }
 return {parrafos: B.length, nuevas}; }

/* verificación sin IA: cifras del guion que no aparecen en los datos cargados */
function cifrasSinRespaldo(p) {
 const ok = new Set(); const add = v => { if (v == null) return; const n = +v; [n, Math.round(n), +n.toFixed(1), +n.toFixed(2)].forEach(x => { ok.add(String(x)); ok.add(String(x).replace('.', ',')); }); [n.toFixed(1), n.toFixed(2)].forEach(x => { ok.add(x); ok.add(x.replace('.', ',')); }); };
 const d = p.partido; if (d) { d.metricas.forEach(m => { add(m.l); add(m.v); add(m.l + m.v); add(Math.abs(m.l - m.v)); }); add(d.gl); add(d.gv); if (d.jornada) add(d.jornada); d.forma && ['l', 'v'].forEach(k => ['V', 'E', 'D'].forEach(r => add(d.forma[k].filter(x => x === r).length))); add(5); }
 (p.escenas || []).forEach(e => { if (e.tipo === 'tarjeta' && e.tj?.k === 'manual' && e.tj.fuente) [e.tj.valor, e.tj.compValor].forEach(v => { const n = parseFloat(String(v ?? '').replace(',', '.')); if (!isNaN(n)) add(n); }); });
 if (p.encuesta) { add(p.encuesta.n); p.encuesta.ops.forEach(o => { add(o.pct); add(o.votos); }); }
 const out = new Set(); const G = p.guion.replace(/\[[^\]]*\]/g, ' '); for (const m of G.matchAll(/(?<![\p{L}\d])(\d+(?:[.,]\d+)?)\s*(%?)/gu)) { const n = m[1]; if (/^(19|20)\d\d$/.test(n)) continue; if (+n <= 99 && !m[2] && /(?:\b(?:el|al|del|la|número|numero|dorsal|camiseta)\s+)$/i.test(G.slice(Math.max(0, m.index - 12), m.index))) continue; /* dorsales: “el 9”, “del 10” */ if (!ok.has(n) && !ok.has(n.replace(',', '.'))) out.add(n + m[2]); }
 return [...out]; }

/* ---------- AD Motion Engine v0.1: un fotograma = función pura del proyecto y el tiempo ---------- */
const DIMS = {'9:16': [720, 1280], '16:9': [1280, 720], '1:1': [720, 720]};
const dims = (f, res) => { const [w, hh] = DIMS[f]; const k = res === 1080 ? 1.5 : 1; return [Math.round(w * k / 2) * 2, Math.round(hh * k / 2) * 2]; };
function escenaEn(p, t) { let a = 0; for (let i = 0; i < p.escenas.length; i++) { const e = p.escenas[i]; if (t < a + e.dur || i === p.escenas.length - 1) return {e, i, t0: a, lt: t - a}; a += e.dur; } return null; }
const F = (w, s) => `${w} ${Math.round(s)}px Inter, system-ui, sans-serif`, FT = (w, s) => `${w} ${Math.round(s)}px Montserrat, Inter, system-ui, sans-serif`;
function rr(c, x, y, w, hh, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function wrap(c, txt, maxW) { const out = []; for (const par of String(txt).split('\n')) { let line = ''; for (const w of par.split(/\s+/).filter(Boolean)) { const tt = line ? line + ' ' + w : w; if (c.measureText(tt).width > maxW && line) { out.push(line); line = w; } else line = tt; } out.push(line); } return out; }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }

function dibujar(c, p, t, W, H, op = {}) {
 const vert = H > W * 1.2, u = Math.min(W, H) / 720 * (vert ? 1 : W > H * 1.2 ? 1.2 : 1.1), acc = ST.marca.color || '#22C55E', tot = total(p);
 const pad = 44 * u, top = (vert ? 150 : 104) * u, subH = p.subt ? (vert ? 190 : 120) * u : 40 * u;
 const box = {x: pad, y: top, w: W - pad * 2, h: H - top - subH - (vert ? 60 * u : 20 * u)};
 c.save(); c.textBaseline = 'alphabetic';
 /* fondo grafito con grilla técnica */
 c.fillStyle = '#0D1117'; c.fillRect(0, 0, W, H);
 const g = c.createRadialGradient(W * .8, -H * .1, 0, W * .8, -H * .1, Math.max(W, H)); g.addColorStop(0, hexA(acc, .10)); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
 c.strokeStyle = 'rgba(255,255,255,.035)'; c.lineWidth = 1; const gs = 48 * u; c.beginPath(); for (let x = gs; x < W; x += gs) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = gs; y < H; y += gs) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
 const s = escenaEn(p, clamp(t, 0, Math.max(0, tot - 1e-4)));
 if (!s) { c.fillStyle = '#8B95A5'; c.font = F(600, 28 * u); c.textAlign = 'center'; c.fillText('Agregá escenas para empezar', W / 2, H / 2); c.restore(); return; }
 const {e, lt} = s, k = clamp(lt / e.dur, 0, 1); if (e.tipo !== 'video') pausarVideos(null);
 /* cabecera: marca del creador y marcador */
 const lg = logoImg(), lx = lg ? 52 * u : 20 * u; if (e.tipo !== 'intro') { c.textAlign = 'left'; if (lg) dibLogo(c, lg, pad, 38 * u, 44 * u); else { c.fillStyle = acc; rr(c, pad, 40 * u, 8 * u, 40 * u, 2 * u); c.fill(); }
 c.fillStyle = '#F1F5F9'; c.font = F(800, 24 * u); c.fillText(ST.marca.nombre || 'Mi canal', pad + lx, 58 * u); c.fillStyle = '#8B95A5'; c.font = F(500, 17 * u); c.fillText(ST.marca.usuario || '', pad + lx, 80 * u); }
 const d = p.partido;
 if (d && e.tipo !== 'portada' && e.tipo !== 'intro') { const txt = d.jugado ? `${d.gl} - ${d.gv}` : 'vs'; c.font = F(800, 22 * u); const tw = c.measureText(txt).width, bw = 58 * u, bx = vert ? pad : W - pad - (bw * 2 + tw + 36 * u), by = vert ? 98 * u : 38 * u, bh = 38 * u;
  c.fillStyle = '#161B22'; rr(c, bx, by, bw * 2 + tw + 36 * u, bh, 6 * u); c.fill(); c.strokeStyle = '#2A313C'; c.stroke();
  c.fillStyle = p.colA; rr(c, bx, by, bw, bh, 6 * u); c.fill(); c.fillStyle = p.colB; rr(c, bx + bw + tw + 36 * u, by, bw, bh, 6 * u); c.fill();
  c.textAlign = 'center'; c.fillStyle = '#0D1117'; c.font = F(800, 18 * u); c.fillText(d.L.t, bx + bw / 2, by + 26 * u); c.fillText(d.V.t, bx + bw * 1.5 + tw + 36 * u, by + 26 * u);
  c.fillStyle = '#F1F5F9'; c.font = F(800, 22 * u); c.fillText(txt, bx + bw + 18 * u + tw / 2, by + 27 * u); }
 if (ST.marca.marcaAgua) { c.textAlign = 'right'; c.fillStyle = 'rgba(241,245,249,.45)'; c.font = F(600, 14 * u); c.fillText('AnalyticData · Creator Studio', W - pad, vert ? 58 * u : H - 16 * u); }
 /* entrada de escena */
 const tin = easeOut(lt / .6);
 c.save(); c.globalAlpha = clamp(lt / .35, 0, 1);
 ({portada: escPortada, datos: escDatos, racha: escRacha, pizarra: escPizarra, texto: escTexto, cierre: escCierre, encuesta: escEncuesta, intro: escIntro, tarjeta: escTarjeta, video: escVideo}[e.tipo] || escTexto)(c, p, e, lt, k, box, u, tin, vert);
 c.restore(); if (e.tipo !== 'intro') dibRotulo(c, p, e, W, box, u, vert);
 /* rótulo de origen del dato (punto 17) */
 const rot = e.tipo === 'pizarra' ? (e.piz?.fuente && /no tracking/i.test(e.piz.fuente) ? 'Posiciones de eventos registrados · no tracking · ' + e.piz.fuente.split('·')[0].trim() : 'Ilustrativo · ' + (e.piz?.fuente ? 'base: ' + e.piz.fuente : 'no reproduce posiciones reales')) : e.tipo === 'tarjeta' ? rotTarjeta(p, e) : e.tipo === 'video' ? (e.vid ? 'Video propio del creador · sin audio original' : '') : e.tipo === 'encuesta' ? (p.encuesta?.etiqueta || ENC_ROT) : (e.tipo === 'datos' || e.tipo === 'racha' || e.tipo === 'portada') && d ? d.etiqueta : '';
 if (rot) { let fs = 14 * u; c.font = F(600, fs); while (c.measureText(rot).width + 22 * u > W - 2 * pad && fs > 9 * u) { fs -= .5 * u; c.font = F(600, fs); } const tw = c.measureText(rot).width + 22 * u, rx = W / 2 - tw / 2, ry = box.y + box.h + 10 * u; const amb = e.tipo === 'pizarra' || e.tipo === 'encuesta' || (e.tipo === 'tarjeta' && /sin fuente|creador/.test(rot)); c.fillStyle = amb ? 'rgba(245,158,11,.14)' : 'rgba(148,163,184,.12)'; rr(c, rx, ry, tw, 26 * u, 13 * u); c.fill();
  c.fillStyle = amb ? '#FBBF24' : '#94A3B8'; c.textAlign = 'center'; c.fillText(rot, W / 2, ry + 18 * u); }
 /* subtítulos sincronizados con la escena */
 if (p.subt && e.texto) { const W8 = e.texto.split(/\s+/), n = Math.max(1, Math.ceil(W8.length / 7)), per = Math.ceil(W8.length / n), i = Math.min(n - 1, Math.floor(k * n)), frase = W8.slice(i * per, i * per + per).join(' ');
  c.font = F(700, (vert ? 32 : 28) * u); const L = wrap(c, frase, W - pad * 2.4).slice(0, 2), lh = (vert ? 42 : 36) * u, by = H - subH + (vert ? 20 : 8) * u;
  const bw = Math.min(W - pad * 2, Math.max(...L.map(l => c.measureText(l).width)) + 36 * u); c.fillStyle = 'rgba(8,10,14,.78)'; rr(c, W / 2 - bw / 2, by, bw, L.length * lh + 22 * u, 10 * u); c.fill();
  c.fillStyle = '#F8FAFC'; c.textAlign = 'center'; L.forEach((l, j) => c.fillText(l, W / 2, by + 14 * u + lh * (j + .78))); }
 /* barra de progreso */
 c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, H - 4 * u, W, 4 * u); c.fillStyle = acc; c.fillRect(0, H - 4 * u, W * clamp(t / (tot || 1), 0, 1), 4 * u);
 c.restore(); }

function kicker(c, txt, x, y, u, col) { c.font = F(700, 16 * u); c.fillStyle = col; c.textAlign = 'left'; c.fillText(txt.toUpperCase().split('').join(String.fromCharCode(8202)), x, y); }
const TONOS = {tactico: 'Análisis táctico', periodistico: 'Crónica', educativo: 'Explicado', narrativo: 'Historia del partido', divulgativo: 'Para entender', personal: 'Mi lectura'};
function escPortada(c, p, e, lt, k, b, u, tin, vert) {
 const d = p.partido, acc = ST.marca.color, x = b.x, cx = b.x + b.w / 2; let y = b.y + (vert ? 120 : 60) * u - (1 - tin) * 30 * u;
 kicker(c, (TONOS[p.tono] || 'Análisis') + (d ? ' · ' + d.comp : ''), x, y, u, acc); y += 20 * u;
 c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 64 : 58) * u); const L = wrap(c, e.titulo || p.nombre, b.w).slice(0, 4); L.forEach(l => { y += (vert ? 70 : 62) * u; c.fillText(l, x, y); });
 if (!d) return; y += (vert ? 90 : 46) * u; const t2 = easeOut((lt - .4) / .7), ch = (vert ? 170 : 120) * u; c.globalAlpha *= t2;
 c.fillStyle = '#161B22'; rr(c, x, y, b.w, ch, 12 * u); c.fill(); c.strokeStyle = '#2A313C'; c.lineWidth = 1; c.stroke();
 const col = (cl, xx) => { c.fillStyle = cl; rr(c, xx, y + 18 * u, 6 * u, ch - 36 * u, 3 * u); c.fill(); };
 col(p.colA, x + 18 * u); col(p.colB, x + b.w - 24 * u); c.font = F(800, (vert ? 30 : 28) * u); c.fillStyle = '#F1F5F9';
 c.textAlign = 'left'; c.fillText(d.L.n, x + 40 * u, y + ch / 2 + (vert ? -4 : 10) * u); c.textAlign = 'right'; c.fillText(d.V.n, x + b.w - 40 * u, y + ch / 2 + (vert ? 46 : 10) * u);
 c.textAlign = 'center'; c.font = FT(800, (vert ? 64 : 54) * u); c.fillStyle = '#F8FAFC'; c.fillText(d.jugado ? `${d.gl} - ${d.gv}` : 'VS', cx, y + ch / 2 + (vert ? 22 : 18) * u);
 c.font = F(500, 16 * u); c.fillStyle = '#8B95A5'; c.fillText(new Date(d.fecha).toLocaleDateString('es-AR', {day: 'numeric', month: 'long', year: 'numeric'}) + (d.jornada ? ` · fecha ${d.jornada}` : '') + (d.jugado ? '' : ' · próximo partido'), cx, y + ch + 30 * u); }
function escDatos(c, p, e, lt, k, b, u, tin, vert) {
 const d = p.partido, x = b.x; let y = b.y + 40 * u;
 c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 44 : 38) * u); c.textAlign = 'left'; wrap(c, e.titulo || 'Los números', b.w).slice(0, 2).forEach(l => { c.fillText(l, x, y); y += 48 * u; });
 if (!d) { c.font = F(600, 22 * u); c.fillStyle = '#8B95A5'; c.fillText('Elegí un partido para mostrar datos.', x, y + 30 * u); return; }
 const M = (e.metricas ? d.metricas.filter(m => e.metricas.includes(m.k)) : d.metricas).slice(0, vert ? 6 : 4); if (!M.length) return;
 y += 10 * u; c.font = F(700, 18 * u); c.fillStyle = p.colA; c.fillText(d.L.n, x, y); c.textAlign = 'right'; c.fillStyle = p.colB; c.fillText(d.V.n, x + b.w, y); y += 14 * u;
 const rowH = Math.min((vert ? 120 : 92) * u, (b.y + b.h - y) / M.length);
 M.forEach((m, i) => { const a = easeOut((lt - .25 - i * .18) / .9), ry = y + i * rowH, tot = Math.abs(m.l) + Math.abs(m.v) || 1, half = b.w / 2 - 6 * u;
  c.textAlign = 'center'; c.fillStyle = '#AAB4C3'; c.font = F(600, 17 * u); c.fillText(m.n, x + b.w / 2, ry + 28 * u);
  c.font = FT(800, 32 * u); c.textAlign = 'left'; c.fillStyle = '#F8FAFC'; c.fillText(nf1(m.l * a).replace(/,0+$/, ''), x, ry + 32 * u); c.textAlign = 'right'; c.fillText(nf1(m.v * a), x + b.w, ry + 32 * u);
  const by = ry + 46 * u, bh = 12 * u; c.fillStyle = '#1C222B'; rr(c, x, by, b.w, bh, 6 * u); c.fill();
  const wl = half * Math.abs(m.l) / tot * 2 * a, wv = half * Math.abs(m.v) / tot * 2 * a; c.fillStyle = p.colA; rr(c, x + half - Math.min(wl, half), by, Math.min(wl, half), bh, 6 * u); c.fill(); c.fillStyle = p.colB; rr(c, x + b.w - half, by, Math.min(wv, half), bh, 6 * u); c.fill(); }); }
function escRacha(c, p, e, lt, k, b, u, tin, vert) {
 const d = p.partido, x = b.x; let y = b.y + 40 * u;
 c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 44 : 38) * u); c.textAlign = 'left'; wrap(c, e.titulo || 'Cómo llegaban', b.w).slice(0, 2).forEach(l => { c.fillText(l, x, y); y += 48 * u; });
 if (!d) return; c.font = F(500, 17 * u); c.fillStyle = '#8B95A5'; c.fillText('Últimos partidos antes de este, del más viejo al más reciente', x, y); y += (vert ? 70 : 46) * u;
 const COL = {V: '#16A34A', E: '#64748B', D: '#DC2626'}, sz = Math.min((vert ? 92 : 70) * u, (b.w - 4 * 14 * u) / 5);
 [['l', d.L.n, p.colA], ['v', d.V.n, p.colB]].forEach(([kk, n, cl], r) => { const ry = y + r * (sz + (vert ? 110 : 70) * u); c.fillStyle = cl; c.font = F(800, 24 * u); c.textAlign = 'left'; c.fillText(n, x, ry);
  (d.forma[kk] || []).forEach((f, i) => { const a = easeOut((lt - .3 - i * .12 - r * .3) / .4); if (a <= 0) return; const cx = x + i * (sz + 14 * u), cy = ry + 18 * u; c.save(); c.globalAlpha *= a; c.fillStyle = COL[f]; rr(c, cx, cy + (1 - a) * 16 * u, sz, sz, 10 * u); c.fill();
   c.fillStyle = '#fff'; c.font = FT(800, sz * .45); c.textAlign = 'center'; c.fillText(f, cx + sz / 2, cy + (1 - a) * 16 * u + sz * .64); c.restore(); });
  if (!(d.forma[kk] || []).length) { c.font = F(500, 18 * u); c.fillStyle = '#8B95A5'; c.fillText('Sin partidos previos en la base', x, ry + 50 * u); } }); }
function escTexto(c, p, e, lt, k, b, u, tin, vert) {
 const acc = ST.marca.color, x = b.x + 28 * u; let y = b.y + (vert ? 160 : 70) * u - (1 - tin) * 24 * u;
 kicker(c, e.titulo || 'La clave', x, y, u, acc); y += 24 * u; c.fillStyle = acc; c.fillRect(b.x, y - 10 * u, 6 * u, (vert ? 420 : 260) * u * tin);
 c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 48 : 40) * u); const L = wrap(c, e.frase || e.texto || 'Escribí tu idea principal', b.w - 40 * u).slice(0, vert ? 8 : 5);
 L.forEach((l, i) => { const a = easeOut((lt - .2 - i * .12) / .5); c.save(); c.globalAlpha *= a; c.fillText(l, x, y + (i + 1) * (vert ? 58 : 50) * u + (1 - a) * 12 * u); c.restore(); }); }
function escCierre(c, p, e, lt, k, b, u, tin, vert) {
 const acc = ST.marca.color, cx = b.x + b.w / 2; let y = b.y + b.h * .32 - (1 - tin) * 24 * u;
 c.textAlign = 'center'; c.fillStyle = acc; c.font = F(700, 18 * u); c.fillText((e.titulo || 'Conclusión').toUpperCase(), cx, y); y += 20 * u;
 c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 46 : 40) * u); wrap(c, e.frase || e.texto || '', b.w * .92).slice(0, 5).forEach(l => { y += (vert ? 56 : 48) * u; c.fillText(l, cx, y); });
 const a = easeOut((lt - .6) / .6); c.globalAlpha *= a; y += 70 * u; const lgc = logoImg(); if (lgc) { dibLogo(c, lgc, cx - 36 * u, y - 4 * u, 72 * u); y += 100 * u; } c.font = F(800, 30 * u); c.fillStyle = '#F1F5F9'; c.fillText(ST.marca.usuario || ST.marca.nombre, cx, y); c.font = F(500, 18 * u); c.fillStyle = '#8B95A5'; c.fillText(ST.marca.cta || 'Análisis propio con datos verificables', cx, y + 32 * u); }
/* cancha: coordenadas normalizadas (x = largo 0..1 hacia el arco rival de A, y = ancho) */
function cancha(b, vert, u) { const R = 105 / 68; let w, hh; if (vert) { hh = Math.min(b.h - 60 * u, b.w * R); w = hh / R; } else { w = Math.min(b.w, (b.h - 60 * u) * R); hh = w / R; } const x = b.x + (b.w - w) / 2, y = b.y + 60 * u + (b.h - 60 * u - hh) / 2;
 return {x, y, w, hh, P: vert ? (px, py) => [x + py * w, y + (1 - px) * hh] : (px, py) => [x + px * w, y + py * hh], L: vert ? hh : w}; }
function dibCancha(c, K, vert, u) { const {x, y, w, hh, P} = K; c.fillStyle = '#123224'; rr(c, x - 8 * u, y - 8 * u, w + 16 * u, hh + 16 * u, 8 * u); c.fill();
 for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#15392A' : '#133527'; const [a1, a2] = P(i / 10, 0), [b1, b2] = P((i + 1) / 10, 1); c.fillRect(Math.min(a1, b1), Math.min(a2, b2), Math.abs(b1 - a1), Math.abs(b2 - a2)); }
 c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2 * u; const ln = (pts) => { c.beginPath(); pts.forEach(([a, bb], i) => { const [px, py] = P(a, bb); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); };
 ln([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]); ln([[.5, 0], [.5, 1]]); const [cx, cy] = P(.5, .5); c.beginPath(); c.arc(cx, cy, 9.15 / 105 * K.L, 0, 7); c.stroke();
 [[0, 1], [1, -1]].forEach(([o, s]) => { ln([[o, .2], [o + s * .157, .2], [o + s * .157, .8], [o, .8]]); ln([[o, .37], [o + s * .052, .37], [o + s * .052, .63], [o, .63]]); }); }
function interp(kf, f) { const n = kf.length; if (n < 2) return kf[0]; const s = clamp(f, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(s)), e = ease(s - i), A = kf[i], B = kf[i + 1];
 const mix = (p, q) => [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e]; return {a: A.a.map((p, j) => mix(p, B.a[j])), b: A.b.map((p, j) => mix(p, B.b[j])), ball: mix(A.ball, B.ball), seg: i, e}; }
function escPizarra(c, p, e, lt, k, b, u, tin, vert, op) {
 const z = e.piz; c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 40 : 32) * u); c.textAlign = 'left'; c.fillText(e.titulo || 'La jugada', b.x, b.y + 34 * u);
 const K = cancha(b, vert, u); dibCancha(c, K, vert, u); const f = clamp((k - .12) / .76, 0, 1), cur = interp(z.kf, f), r = 13 * u;
 if (z.zona) { const a = easeOut((lt - .4) / .8); const [x1, y1] = K.P(z.zona.x0, z.zona.y0), [x2, y2] = K.P(z.zona.x1, z.zona.y1); c.save(); c.globalAlpha *= .9 * a; c.fillStyle = 'rgba(250,204,21,.16)'; c.strokeStyle = 'rgba(250,204,21,.8)'; c.setLineDash([6 * u, 5 * u]); c.lineWidth = 2 * u;
  c.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); c.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); c.restore(); }
 capasPizarra(c, z, cur, K, u, lt);
 const movido = (team, j) => { const L = z.kf.map(q => q[team][j]); return L.some(q => Math.hypot(q[0] - L[0][0], q[1] - L[0][1]) > .02); };
 /* trayectorias: lo recorrido, en línea discontinua; flechas hacia el destino */
 ['a', 'b'].forEach(team => z.kf[0][team].forEach((_, j) => { if (!movido(team, j)) return; const col = team === 'a' ? p.colA : p.colB; c.save(); c.strokeStyle = col; c.globalAlpha *= enFoco(z, team, j) ? .85 : .25; c.lineWidth = 2.4 * u;
  if (e.flechas) { c.save(); c.globalAlpha *= .28; c.setLineDash([]); const L = z.kf.map(q => K.P(...q[team][j])); c.beginPath(); L.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.stroke(); const [ax, ay] = L[L.length - 1], [bx, by] = L[L.length - 2], an = Math.atan2(ay - by, ax - bx); c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - 12 * u * Math.cos(an - .45), ay - 12 * u * Math.sin(an - .45)); c.moveTo(ax, ay); c.lineTo(ax - 12 * u * Math.cos(an + .45), ay - 12 * u * Math.sin(an + .45)); c.stroke(); c.restore(); }
  if (e.tray) { c.setLineDash([7 * u, 6 * u]); c.beginPath(); const pts = z.kf.slice(0, cur.seg + 1).map(q => q[team][j]); pts.push(cur[team][j]); pts.forEach((q, i) => { const [px, py] = K.P(...q); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); } c.restore(); }));
 /* pase: línea de la pelota */
 if (e.tray) { c.save(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.setLineDash([3 * u, 6 * u]); c.lineWidth = 2 * u; c.beginPath(); [...z.kf.slice(0, cur.seg + 1).map(q => q.ball), cur.ball].forEach((q, i) => { const [px, py] = K.P(...q); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); c.restore(); }
 const nums = t => NUM[(t === 'a' ? z.fa : z.fb) || '4-3-3'] || NUM['4-3-3'];
 ['b', 'a'].forEach(team => cur[team].forEach((q, j) => { const [px, py] = K.P(...q), col = team === 'a' ? p.colA : p.colB, n = etiq(z, team, j), dest = team === 'a' && (z.destIdx != null ? z.destIdx === j : z.dest === n); c.save(); if (!enFoco(z, team, j)) c.globalAlpha *= .3;
  if (dest) { c.strokeStyle = '#F8FAFC'; c.lineWidth = 2 * u; c.beginPath(); c.arc(px, py, r + 7 * u + Math.sin(lt * 4) * 2 * u, 0, 7); c.stroke(); }
  c.fillStyle = col; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.5 * u; c.stroke();
  c.fillStyle = '#0D1117'; c.font = F(800, 13 * u); c.textAlign = 'center'; c.fillText(n, px, py + 4.5 * u);
  if (dest && z.rotulo) { c.font = F(700, 16 * u); const tw = c.measureText(z.rotulo).width + 18 * u; c.fillStyle = 'rgba(13,17,23,.9)'; rr(c, px - tw / 2, py - r - 40 * u, tw, 28 * u, 6 * u); c.fill(); c.strokeStyle = col; c.lineWidth = 1.5 * u; c.stroke(); c.fillStyle = '#F8FAFC'; c.fillText(z.rotulo, px, py - r - 20 * u); } c.restore(); }));
 const [bx, by] = K.P(...cur.ball); c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 6.5 * u, 0, 7); c.fill(); c.strokeStyle = '#0D1117'; c.lineWidth = 1.5 * u; c.stroke();
 c.font = F(600, 15 * u); c.fillStyle = '#AAB4C3'; c.textAlign = 'left'; c.fillText(`Momento ${Math.min(z.kf.length, (cur.seg || 0) + (cur.e > .5 ? 2 : 1))} de ${z.kf.length}`, b.x, b.y + 62 * u); }

/* ---------- estado de la interfaz ---------- */
const UI = {sel: 0, t: 0, playing: false, zoom: 1, kf: 0, pick: null, pf: {comp: '', temp: '', eq: '', est: 'jug'}, msg: '', hist: [], fut: [], ultT: 0, exp: null, wiz: {plantilla: 'jugada', formato: '9:16', tono: 'tactico', partido: null}};
const AU = {}; // narración decodificada por proyecto: {buf, url, el}
function commit(p, grupo) { const now = Date.now(); if (!(grupo && now - UI.ultT < 1500 && UI.ultG === grupo)) { UI.hist.push(JSON.stringify(p)); if (UI.hist.length > 60) UI.hist.shift(); UI.fut = []; } UI.ultT = now; UI.ultG = grupo; p.actualizado = new Date().toISOString(); guardar(); }
function deshacer(p, rehacer) { const A = rehacer ? UI.fut : UI.hist, B = rehacer ? UI.hist : UI.fut; if (!A.length) return; B.push(JSON.stringify(p)); const q = JSON.parse(A.pop()); Object.keys(p).forEach(k => delete p[k]); Object.assign(p, q); UI.sel = clamp(UI.sel, 0, p.escenas.length - 1); guardar(); pintarEditor(); }

/* ---------- vistas ---------- */
const NAV = [['', 'home', 'Inicio de Creator Studio'], ['nuevo', 'plus', 'Nuevo proyecto'], ['proyectos', 'folder', 'Mis proyectos'], ['editor', 'film', 'Editor de video'], ['partidos', 'ball', 'Partidos y datos'], ['postpartido', 'spark', 'Post-partido Champions'], ['plantillas', 'tpl', 'Plantillas'], ['marca', 'user', 'Marca e identidad'], ['exportaciones', 'down', 'Exportaciones'], ['glosario', 'info', 'Glosario'], ['estado', 'list', 'Estado del módulo']];
const PLAN = [['Reconstrucciones 3D', 'cube', 'Fase 4'], ['Asistente editorial IA', 'spark', 'Fase 3'], ['Planes y créditos', 'cog', 'Fase 6']];
function marco(act, cuerpo, ancho) {
 return `<div class="cs ${ancho ? 'cs-wide' : ''}"><header class="cs-top"><a class="cs-brand" href="#portada" title="AnalyticData">${lpLogo(22)}<b>AnalyticData</b></a><span class="cs-sep"></span><a class="cs-prod" href="#creator">AD Creator Studio</a>
  <nav class="cs-eco" aria-label="Productos"><a href="#inicio">Analytic</a><a href="#tactical">Tactical</a><a href="#creator" aria-current="page">Creator Studio</a></nav><span id="cs-save" class="cs-save"></span></header>
  <div class="cs-body"><aside class="cs-side"><nav aria-label="Creator Studio">${NAV.map(([k, i, t]) => `<a href="#creator${k ? '-' + k : ''}" ${act === k ? 'aria-current="page"' : ''}>${I(i, 17)}<span>${t}</span></a>`).join('')}</nav>
  <div class="cs-plan"><small>Próximas fases</small>${PLAN.map(([t, i, f]) => `<div>${I(i, 16)}<span>${t}</span><em>${f}</em></div>`).join('')}</div>
  <div class="cs-sidefoot"><b>Creator Studio</b><span>Transformá datos de fútbol en historias visuales.</span></div></aside><section class="cs-main">${cuerpo}</section></div></div>`; }

function vInicio() {
 const p = proy(), n = ST.proyectos.length;
 return marco('', `<section class="cs-hero"><div class="cs-ht"><span class="cs-k">AD Creator Studio · MVP en el navegador</span><h1>Transformá datos de fútbol en historias visuales.</h1>
  <p>Elegís un partido, escribís tu interpretación con tus palabras y el estudio arma las escenas: gráficos animados con datos reales rotulados, pizarra táctica 2D, tu narración y subtítulos. Exportás un video de 15 segundos a 10 minutos sin salir de AnalyticData.</p>
  <div class="cs-row"><a class="cs-btn pri" href="#creator-nuevo">${I('plus', 16)} Nuevo proyecto</a>${p ? `<a class="cs-btn" href="#creator-editor">${I('film', 16)} Seguir con “${h(p.nombre)}”</a>` : `<button class="cs-btn" data-cs="demo">${I('play', 16)} Abrir el proyecto de demostración</button>`}${n ? `<a class="cs-btn ghost" href="#creator-proyectos">Mis proyectos (${n})</a>` : ''}</div></div>
  <figure class="cs-hv"><canvas id="cs-hero-cv" width="1280" height="720" aria-label="Video de ejemplo generado por el motor de Creator Studio"></canvas><figcaption>Generado en vivo por el motor del estudio · partido y equipos ficticios</figcaption></figure></section>
  <section class="cs-steps">${[['1', 'Partido', 'Real de la base de Analytic o de demostración, siempre rotulado.'], ['2', 'Guion', 'Tu texto. Cada párrafo es una escena y el estudio calcula cuánto dura leerlo.'], ['3', 'Escenas', 'Portada, gráfico animado, racha, pizarra 2D, idea destacada y cierre.'], ['4', 'Narración', 'Importás tu voz grabada y las escenas se ajustan a su duración.'], ['5', 'Exportar', 'MP4 vertical, horizontal o cuadrado, en 720p o 1080p.']].map(([n2, t, d]) => `<div><i>${n2}</i><b>${t}</b><span>${d}</span></div>`).join('')}</section>
  <section class="cs-g2"><div class="cs-box"><span class="cs-k">Qué funciona hoy</span><ul class="cs-ul">${['Proyectos con guardado automático, duplicado, versiones y recuperación al volver a entrar.', 'Selector de partidos con los datos reales de Analytic (10 ligas) y un partido de demostración.', 'Guion con duración estimada, división en escenas y aviso de cifras que no están en los datos.', 'Gráficos estadísticos animados y racha de resultados.', 'Pizarra táctica 2D editable: formaciones, movimientos en varios momentos, trayectorias, flechas y zona.', 'Narración importada (tu voz), sincronizada con las escenas, y subtítulos.', 'Exportación de video desde el navegador (MP4 cuando el navegador lo permite).'].map(t => `<li>${I('check', 16)}<span>${t}</span></li>`).join('')}</ul></div>
  <div class="cs-box"><span class="cs-k">Qué todavía no</span><ul class="cs-ul no">${['Asistente con IA: el guion lo escribís vos (fase 3).', 'Reconstrucción 3D y cámaras virtuales (fase 4).', 'Posiciones reales de jugadores: hace falta tracking con licencia (fase 5). La pizarra se rotula Ilustrativo.', 'Cuentas en la nube: hoy todo queda en este navegador.', 'Música y efectos: falta una biblioteca con licencia comercial.'].map(t => `<li>${I('x', 16)}<span>${t}</span></li>`).join('')}</ul></div></section>
  <section class="cs-box"><span class="cs-k">Antecedentes</span><p class="cs-sub">El prototipo anterior del configurador sigue disponible.</p><a class="cs-btn" href="${PROTO_TACTICAL}" target="_blank" rel="noopener">Ver el prototipo del configurador ${I('arrowr', 14)}</a></section>
  ${typeof xTiles === 'function' && SEC?.[2]?.[5] ? `<section class="cs-box"><span class="cs-k">Funciones previstas en el ecosistema</span>${xTiles(SEC[2][5])}</section>` : ''}`); }

function filaPartido(x) { const c = S.CC[x.c] || {}, j = jugado(x);
 return `<button class="cs-mrow" data-cs="elegirp" data-id="${x.id}"><span class="cs-md">${fecha(x.f)}<small>${h(c.n || x.c)}</small></span><span class="cs-mt"><b>${h(eqN(x.l))}</b><em>${j ? `${x.gl} - ${x.gv}` : 'vs'}</em><b>${h(eqN(x.v))}</b></span><span class="cs-mdat">${j ? '<i class="ok">Resultado</i><i class="ok">Forma</i>' : '<i class="mid">Previa</i><i class="ok">Forma</i>'}<i class="no">Eventos</i><i class="no">Tracking</i></span></button>`; }
function buscarPartidos() { const f = UI.pf, q = f.eq.trim().toLowerCase(); let L = S.P.filter(x => (!f.comp || x.c === f.comp) && (!f.temp || String(x.t) === f.temp) && (f.est === 'jug' ? jugado(x) && x.gl != null : !jugado(x)) && (!q || eqNL(x.l).toLowerCase().includes(q) || eqNL(x.v).toLowerCase().includes(q) || eqN(x.l).toLowerCase().includes(q) || eqN(x.v).toLowerCase().includes(q)));
 L = f.est === 'jug' ? L.slice(-40).reverse() : L.slice(0, 40); return L; }
function selector() { const f = UI.pf, temps = [...new Set(S.P.map(x => x.t))].sort().reverse();
 return `<div class="cs-pick"><div class="cs-filt"><label>Competición<select data-csf="comp"><option value="">Todas</option>${S.C.map(c => `<option value="${c.c}" ${f.comp === c.c ? 'selected' : ''}>${h(c.n)}</option>`).join('')}</select></label>
  <label>Temporada<select data-csf="temp"><option value="">Todas</option>${temps.map(t => `<option ${f.temp === String(t) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label>Equipo<input type="search" data-csf="eq" value="${h(f.eq)}" placeholder="Buscar equipo"></label>
  <label>Estado<select data-csf="est"><option value="jug" ${f.est === 'jug' ? 'selected' : ''}>Jugados</option><option value="prox" ${f.est === 'prox' ? 'selected' : ''}>Próximos (previas)</option></select></label></div>
  <button class="cs-mrow demo" data-cs="elegirp" data-id="demo"><span class="cs-md">Demostración<small>Ficticio</small></span><span class="cs-mt"><b>Riverland</b><em>2 - 1</em><b>Costa Norte</b></span><span class="cs-mdat"><i class="mid">Datos ficticios: posesión, xG, remates</i></span></button>
  <div class="cs-mlist" id="cs-mlist">${buscarPartidos().map(filaPartido).join('') || '<p class="cs-sub">No hay partidos con esos filtros.</p>'}</div>
  <p class="cs-nota">Datos de los partidos reales: football-data.org (plan gratuito): resultado, medio tiempo y fecha. No hay eventos ni coordenadas, así que cualquier pizarra se rotula <b>Ilustrativo</b>. Los escudos no se usan en los videos exportados hasta revisar sus derechos.</p></div>`; }

function vNuevo() { const w = UI.wiz, dp = w.partido === 'demo' ? DEMO() : w.partido ? datosPartido(S.byId.get(w.partido)) : null, ped = (w.pedido || '').trim();
 const EJ = [['Por qué ganó o perdió', 'Quiero un video de 60 segundos explicando por qué perdió el visitante: el resultado, la racha previa, los errores defensivos y mi conclusión personal.'], ['Un concepto táctico', 'Quiero explicar en 45 segundos qué son los espacios entre líneas, con un dato y mi conclusión.'], ['Un dato en 15 segundos', 'Un video de 15 segundos con el dato más llamativo del partido.'], ['La previa', 'Una previa de 30 segundos: cómo llegan los dos equipos y qué espero.']];
 return marco('nuevo', `<h1 class="cs-h1">Nuevo proyecto</h1><p class="cs-sub">Tres preguntas y el estudio arma un borrador que después editás. Lo avanzado queda plegado.</p>${w.origen && w.origen === w.partido ? `<p class="cs-origen">${I('check', 15)} Partido elegido desde el análisis de Analytic. <a href="#partido-${w.origen}">Volver al análisis del partido</a></p>` : ''}
 <div class="cs-wiz"><section class="cs-box"><span class="cs-k">1 · ¿Qué contenido querés crear?</span>
  <label class="cs-lab">Contalo con tus palabras, o dictalo<textarea id="cs-ped" rows="4" maxlength="1200" placeholder="Ej.: Quiero un video de un minuto explicando por qué perdió el local. Quiero ver los errores defensivos, los ataques por derecha y mi conclusión personal.">${h(w.pedido || '')}</textarea></label>
  <div class="cs-row"><button class="cs-btn sm" id="cs-dic2" data-cs="dictar" data-dt="#cs-ped" ${DIC.ns ? '' : 'hidden'}>${I('mic', 15)} Dictar</button>${EJ.map(([t, x]) => `<button class="cs-chip" data-cs="pedej" data-v="${h(x)}">${t}</button>`).join('')}</div><p id="cs-dicp2" class="cs-nota" role="status"></p>
  <details class="cs-mas" ${!ped && w.plantilla && w.plantilla !== 'jugada' ? 'open' : ''}><summary>O elegí una estructura armada (${PLANTILLAS.length} plantillas)</summary><div class="cs-tpls">${PLANTILLAS.map(t => `<button class="cs-tpl" data-cs="wizt" data-k="${t.k}" aria-pressed="${!ped && w.plantilla === t.k}"><b>${t.n}</b><span>${t.d}</span><small>${t.dur} s · ${t.esc.length} escenas</small></button>`).join('')}</div><p class="cs-nota">Si escribiste un pedido, manda el pedido. Borralo para usar una plantilla.</p></details></section>
 <section class="cs-box"><span class="cs-k">2 · ¿Qué información querés usar?</span>${dp ? `<div class="cs-chosen"><b>${h(dp.L.nl)} ${dp.jugado ? `${dp.gl} - ${dp.gv}` : 'vs'} ${h(dp.V.nl)}</b><small>${h(dp.comp)} · ${fecha(dp.fecha)} · ${h(dp.etiqueta)}</small><button class="cs-btn sm" data-cs="wizsinp">Cambiar</button></div>` : selector()}
  <label class="cs-chk"><input type="checkbox" data-cs="sinpartido" ${w.partido === 0 ? 'checked' : ''}> Sin partido (idea propia o tema general)</label><p class="cs-nota">¿Tenés un clip tuyo o con permiso? En el editor agregás la escena “Video propio + dibujos”. No se usan links ni transmisiones de terceros.</p></section>
 <section class="cs-box"><span class="cs-k">3 · ¿Cómo lo querés presentar?</span><div class="cs-row">${seg('wizf', [['9:16', 'Vertical 9:16'], ['16:9', 'Horizontal 16:9'], ['1:1', 'Cuadrado 1:1']], w.formato)}</div><p class="cs-nota">Al exportar podés sacar 16:9 y 9:16 a la vez.</p>
  <div class="cs-row" style="margin-top:10px"><label class="cs-lab">Duración<select data-cs="wizdur"><option value="auto">${ped ? 'La del pedido' : 'La de la plantilla'}</option>${[15, 30, 45, 60, 90, 120, 180, 300, 600].map(v => `<option value="${v}" ${String(w.dur) === String(v) ? 'selected' : ''}>${mmss0(v)}</option>`).join('')}</select></label><label class="cs-lab">Tono<select data-cs="wiztono">${Object.entries(TONOS).map(([k, t]) => `<option value="${k}" ${w.tono === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <details class="cs-mas"><summary>Más opciones</summary><label class="cs-lab grow">Nombre del proyecto<input id="cs-wn" type="text" maxlength="80" placeholder="${dp ? h(dp.L.n + ' vs ' + dp.V.n) : 'Mi análisis'}"></label></details>
  <div id="cs-plan"></div>
  <button class="cs-btn pri big" data-cs="crear" ${w.partido === null ? 'disabled' : ''}>${I('film', 16)} ${ped ? 'Armar el borrador' : 'Crear y abrir el editor'}</button>${w.partido === null ? '<p class="cs-nota">Elegí un partido, el de demostración o “sin partido”.</p>' : ''}</section></div>`); }
const seg = (k, L, v) => `<div class="cs-seg" role="group">${L.map(([val, t]) => `<button data-cs="${k}" data-v="${val}" aria-pressed="${v === val}">${t}</button>`).join('')}</div>`;

function vProyectos() { const L = ST.proyectos;
 return marco('proyectos', `<div class="cs-ph"><div><h1 class="cs-h1">Mis proyectos</h1><p class="cs-sub">Se guardan solos en este navegador. Para no perderlos, no borres los datos del sitio.</p></div><a class="cs-btn pri" href="#creator-nuevo">${I('plus', 16)} Nuevo proyecto</a></div>
 ${L.length ? `<div class="cs-plist">${L.map(p => `<article class="cs-pc"><canvas class="cs-thumb" data-pid="${p.id}" width="${p.formato === '16:9' ? 320 : p.formato === '1:1' ? 180 : 180}" height="${p.formato === '16:9' ? 180 : p.formato === '1:1' ? 180 : 320}"></canvas><div class="cs-pcb"><b>${h(p.nombre)}</b>
  <small>${p.partido ? h(p.partido.L.n + ' vs ' + p.partido.V.n) + ' · ' + (p.partido.fuente === 'demo' ? 'demostración' : 'datos reales') : 'Sin partido'}</small><small>${p.formato} · ${mmss0(total(p))} · ${p.escenas.length} escenas${p.narr ? ' · con narración' : ''}</small><small>Editado ${fecha(p.actualizado, true)}</small>
  <div class="cs-row"><button class="cs-btn sm pri" data-cs="abrir" data-id="${p.id}">Abrir</button><button class="cs-btn sm" data-cs="duplicar" data-id="${p.id}">${I('dup', 14)} Duplicar</button><button class="cs-btn sm" data-cs="versiones" data-id="${p.id}">${I('hist', 14)} Versiones</button><button class="cs-btn sm danger" data-cs="borrar" data-id="${p.id}">${I('trash', 14)} Borrar</button></div></div></article>`).join('')}</div>`
  : `<div class="cs-empty">${I('folder', 28)}<b>Todavía no hay proyectos</b><span>Empezá uno nuevo o abrí el de demostración para ver cómo funciona.</span><div class="cs-row"><a class="cs-btn pri" href="#creator-nuevo">Nuevo proyecto</a><button class="cs-btn" data-cs="demo">Proyecto de demostración</button></div></div>`}
 <div id="cs-dlg"></div>`); }

function vPartidos() { return marco('partidos', `<h1 class="cs-h1">Partidos y datos</h1><p class="cs-sub">Los mismos partidos de AD Analytic, sin copiar la base. Elegí uno para crear un video con esos datos.</p>
 <section class="cs-box">${selector()}</section>
 <section class="cs-box"><span class="cs-k">Qué se puede hacer con cada nivel de datos</span><table class="cs-tab"><thead><tr><th>Datos disponibles</th><th>Gráficos</th><th>Pizarra / reconstrucción</th><th>Hoy</th></tr></thead><tbody>
 <tr><td>Resultado y forma (football-data.org)</td><td>Resultado, medio tiempo, promedios y puntos de los últimos 5, racha</td><td>C · Simulación ilustrativa</td><td><span class="cs-est on">Disponible</span></td></tr>
 <tr><td>Eventos (remates, pases, xG)</td><td>xG, remates, mapas de remates, redes de pases</td><td>B · Reconstrucción estimada</td><td><span class="cs-est off">Requiere proveedor con licencia</span></td></tr>
 <tr><td>Tracking (posición de los 22 y la pelota)</td><td>Mapas de calor, velocidades</td><td>A · Basada en datos registrados</td><td><span class="cs-est off">Requiere proveedor con licencia</span></td></tr></tbody></table></section>`); }

function vPlantillas() { return marco('plantillas', `<h1 class="cs-h1">Plantillas</h1><p class="cs-sub">Son estructuras, no videos terminados: traen las escenas y marcas para que escribas tu propio guion. Nada se completa con frases genéricas.</p>
 <div class="cs-tpls big">${PLANTILLAS.map(t => `<div class="cs-tpl"><b>${t.n}</b><span>${t.d}</span><small>${t.dur} s · ${t.esc.map(([e]) => TIPOS[e][0]).join(' → ')}</small><button class="cs-btn sm" data-cs="usart" data-k="${t.k}">Usar esta plantilla</button></div>`).join('')}</div>
 <section class="cs-box"><span class="cs-k">Pendientes</span><p class="cs-sub">Necesitan datos de jugadores o de eventos que hoy no tenemos con licencia: ${PLANT_PEND.join(', ')}.</p></section>`); }

function vMarca() { const m = ST.marca; return marco('marca', `<h1 class="cs-h1">Marca e identidad</h1><p class="cs-sub">Tu nombre y tu color van en todos tus videos. La marca de AnalyticData es opcional.</p>
 <section class="cs-box cs-marca"><label class="cs-lab">Nombre del canal<input type="text" data-csm="nombre" maxlength="40" value="${h(m.nombre)}"></label><label class="cs-lab">Usuario<input type="text" data-csm="usuario" maxlength="40" value="${h(m.usuario)}"></label>
 <label class="cs-lab">Frase de cierre<input type="text" data-csm="cta" maxlength="60" value="${h(m.cta || '')}" placeholder="Análisis propio con datos verificables"></label>
 <label class="cs-lab">Color de acento<span class="cs-cols">${['#22C55E', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#14B8A6', '#E2E8F0'].map(c => `<button data-cs="color" data-v="${c}" aria-pressed="${m.color === c}" style="--c:${c}" aria-label="Color ${c}"></button>`).join('')}</span></label>
 <label class="cs-chk"><input type="checkbox" data-csm="marcaAgua" ${m.marcaAgua ? 'checked' : ''}> Mostrar “AnalyticData · Creator Studio” en el video</label>
 <div class="cs-lab">Logo del canal<div class="cs-row cs-logo">${m.logo ? `<img src="${m.logo}" alt="Tu logo" width="56" height="56">` : '<span class="cs-logo-ph">Sin logo</span>'}<label class="cs-btn sm">${m.logo ? 'Cambiar' : 'Subir logo'}<input type="file" accept="image/png,image/jpeg,image/webp" data-cs="logo" hidden></label>${m.logo ? '<button class="cs-btn sm danger" data-cs="quitarlogo">Quitar</button>' : ''}</div><small class="cs-nota">PNG, JPG o WEBP. Se achica a 256 px y queda solo en este navegador. Usá un logo tuyo: no escudos de clubes ni marcas de otros.</small></div>
 <canvas id="cs-marca-cv" width="640" height="360"></canvas><p class="cs-nota">El logo aparece arriba a la izquierda de cada escena, en el cierre y en la escena “Intro de marca” (agregala desde el editor). Pendiente: tipografías propias.</p></section>`); }

function vExportaciones() { const L = ST.exportaciones; return marco('exportaciones', `<h1 class="cs-h1">Exportaciones</h1><p class="cs-sub">Registro de los videos que exportaste desde este navegador. El archivo queda en tu computadora o celular, no en la nube.</p>
 ${L.length ? `<table class="cs-tab"><thead><tr><th>Fecha</th><th>Proyecto</th><th>Formato</th><th>Duración</th><th>Archivo</th><th>Tiempo de exportación</th></tr></thead><tbody>${L.map(x => `<tr><td>${fecha(x.f, true)}</td><td>${h(x.nombre)}</td><td>${x.formato} · ${x.res}p</td><td>${mmss0(x.dur)}</td><td>${x.ext.toUpperCase()} · ${(x.bytes / 1048576).toFixed(1)} MB</td><td>${x.seg.toFixed(0)} s</td></tr>`).join('')}</tbody></table>` : '<div class="cs-empty"><b>Todavía no exportaste videos</b><span>Desde el editor, botón “Exportar video”.</span></div>'}`); }

const REQ = [['Ingreso desde AnalyticData', 'Verificado'], ['Crear y guardar proyecto', 'Verificado'], ['Recuperar el proyecto al volver a entrar', 'Verificado'], ['Elegir partido real o de demostración rotulado', 'Verificado'], ['Guion propio con duración estimada', 'Verificado'], ['Dividir el guion en escenas', 'Verificado'], ['Gráfico estadístico animado', 'Verificado'], ['Secuencia táctica 2D editable', 'Verificado'], ['Importar narración', 'Verificado'], ['Vista previa con escenas, narración y subtítulos sincronizados', 'Verificado'], ['Exportar MP4 reproducible', 'Verificado'],
 ['Deshacer y rehacer, bloquear escenas', 'Implementado'], ['Historial de versiones', 'Implementado'], ['Aviso de cifras sin respaldo en el guion', 'Implementado'], ['Marca del creador', 'Implementado'], ['Grabar la voz desde el micrófono', 'Pendiente'], ['Música y efectos con licencia', 'Pendiente'], ['Asistente editorial con IA', 'Pendiente'], ['Reconstrucción 3D y cámaras', 'Pendiente'], ['Tracking con licencia', 'Bloqueado'], ['Cuentas y proyectos en la nube', 'Bloqueado'], ['Planes, créditos y cobros', 'Pendiente']];
function vEstado() { const C = {Verificado: 'on', Implementado: 'on2', Pendiente: 'off', Bloqueado: 'blk'};
 return marco('estado', `<h1 class="cs-h1">Estado del módulo</h1><p class="cs-sub">Lo mismo que figura en CREATOR_STUDIO_BACKLOG.md. “Verificado” solo cuando hubo una prueba que se puede repetir; “Bloqueado” cuando depende de un gasto o una licencia que hay que autorizar.</p>
 <table class="cs-tab"><thead><tr><th>Requisito</th><th>Estado</th></tr></thead><tbody>${REQ.map(([t, e]) => `<tr><td>${t}</td><td><span class="cs-est ${C[e]}">${e}</span></td></tr>`).join('')}</tbody></table>`); }

/* ---------- editor ---------- */
function vEditor() { const p = proy();
 if (!p) return marco('editor', `<div class="cs-empty">${I('film', 28)}<b>No hay un proyecto abierto</b><span>Creá uno o abrí el de demostración.</span><div class="cs-row"><a class="cs-btn pri" href="#creator-nuevo">Nuevo proyecto</a><button class="cs-btn" data-cs="demo">Proyecto de demostración</button>${ST.proyectos.length ? '<a class="cs-btn" href="#creator-proyectos">Mis proyectos</a>' : ''}</div></div>`);
 return marco('editor', `<div class="ed" id="cs-ed"></div><div id="cs-dlg"></div>`, true); }
function pasos(p) { const g = p.guion.replace(/\[[^\]]*\]/g, '').replace(/\s/g, '').length > 30, esc = p.escenas.some(e => e.texto), narr = !!p.narr, tot = total(p);
 return [['Partido', !!p.partido || p.partido === null && p.sinPartido, 'cs-p-partido'], ['Guion', g, 'cs-guion'], ['Escenas', esc, 'cs-tl'], ['Narración', narr, 'cs-p-narr'], ['Exportar', !!p.exportado, 'exp']].map(([t, ok, id], i) => `<button class="cs-step ${ok ? 'ok' : ''}" data-cs="paso" data-id="${id}"><i>${ok ? I('check', 13) : i + 1}</i>${t}</button>`).join(''); }
function pintarEditor() { const p = proy(), root = $q('#cs-ed'); if (!p || !root) return; UI.sel = clamp(UI.sel, 0, Math.max(0, p.escenas.length - 1)); const e = p.escenas[UI.sel], tot = total(p), d = p.partido;
 const avisos = []; if (p.borrador) avisos.push(['info', `<b>Borrador automático</b> generado desde el post-partido. Revisá cada escena y escribí tu lectura antes de exportar. Nada se publica automáticamente.${p.encuesta?.ficticia ? ' La encuesta es ficticia y el video la rotula así.' : ''}`]); if (tot < 15) avisos.push(['warn', `El video dura ${mmss0(tot)}: el mínimo para exportar es 0:15.`]); if (tot > 600) avisos.push(['warn', `El video dura ${mmss0(tot)}: el máximo es 10:00. Acortá escenas o el guion.`]); if (p.pedido?.avisos?.length) avisos.push(['info', `<b>Borrador armado desde tu pedido.</b> ${p.pedido.avisos.map(h).join(' ')}`]);
 root.innerHTML = `<div class="ed-bar"><input class="ed-name" id="cs-name" value="${h(p.nombre)}" maxlength="80" aria-label="Nombre del proyecto"><div class="ed-steps">${pasos(p)}</div>
  <div class="ed-act">${seg('fmt', [['9:16', '9:16'], ['16:9', '16:9'], ['1:1', '1:1']], p.formato)}<button class="cs-ib" data-cs="undo" title="Deshacer (Ctrl+Z)" ${UI.hist.length ? '' : 'disabled'}>${I('undo')}</button><button class="cs-ib" data-cs="redo" title="Rehacer" ${UI.fut.length ? '' : 'disabled'}>${I('redo')}</button><button class="cs-ib" data-cs="versiones" data-id="${p.id}" title="Versiones">${I('hist')}</button>
  <button class="cs-btn" data-cs="tour" title="Recorrido de 4 pasos por el editor" aria-haspopup="dialog">${I('info', 16)} Recorrido</button><button class="cs-btn" data-cs="tp" title="Leer el guion al ritmo del video">${I('mic', 16)} Teleprompter</button><button class="cs-btn pri" data-cs="exportar">${I('down', 16)} Exportar video</button></div></div>
 <div class="ed-grid">
  <div class="ed-l"><section class="ed-p" id="cs-p-partido"><h3>Partido</h3>${d ? `<div class="ed-match"><span style="--c:${p.colA}">${h(d.L.n)}</span><b>${d.jugado ? `${d.gl} - ${d.gv}` : 'vs'}</b><span style="--c:${p.colB}">${h(d.V.n)}</span></div><small class="ed-meta">${h(d.comp)} · ${fecha(d.fecha)}</small><span class="cs-tag ${d.fuente === 'demo' ? 'demo' : 'real'}">${h(d.etiqueta)}</span>
   <div class="ed-mets">${d.metricas.map(m => `<div><span>${h(m.n)}</span><b>${nf1(m.l)}</b><b>${nf1(m.v)}</b></div>`).join('') || '<p class="cs-nota">Sin métricas para este partido.</p>'}</div>` : '<p class="cs-nota">Proyecto sin partido: los gráficos de datos quedan vacíos.</p>'}
   <div class="cs-row"><button class="cs-btn sm" data-cs="cambiarp">${d ? 'Cambiar partido' : 'Elegir partido'}</button><label class="ed-col" title="Color equipo 1"><input type="color" data-cs="colA" value="${p.colA}"></label><label class="ed-col" title="Color equipo 2"><input type="color" data-cs="colB" value="${p.colB}"></label></div></section>
   <section class="ed-p"><h3>Agregar escena</h3><div class="ed-lib">${[['portada', 'Portada'], ['datos', 'Gráfico de datos'], ['racha', 'Racha'], ['pizarra', 'Pizarra: pase en profundidad', 'profundidad'], ['pizarra', 'Pizarra: presión alta', 'presion'], ['pizarra', 'Pizarra: ataque por banda', 'banda'], ['pizarra', 'Pizarra en blanco', 'base'], ['pizarra', 'Concepto: entre líneas', 'entre-lineas'], ['pizarra', 'Concepto: 5 carriles', 'carriles'], ['pizarra', 'Concepto: cuadrado en el medio', 'box'], ['tarjeta', 'Tarjeta de dato'], ['video', 'Video propio + dibujos'], ['texto', 'Idea destacada'], ['cierre', 'Cierre'], ['intro', 'Intro de marca']].map(([t, n, j]) => `<button data-cs="add" data-t="${t}" ${j ? `data-j="${j}"` : ''} style="--c:${TIPOS[t][2]}">${I(TIPOS[t][1], 16)}<span>${n}</span></button>`).join('')}</div><p class="cs-nota">Se agrega después de la escena elegida.</p></section></div>
  <div class="ed-c"><section class="ed-p ed-prev"><div class="ed-stage f${p.formato.replace(':', '')}"><canvas id="cs-cv"></canvas></div>
   <div class="ed-tr"><button class="cs-ib big" data-cs="play" aria-label="Reproducir">${I(UI.playing ? 'pause' : 'play', 20)}</button><span class="ed-time" id="cs-time">${mmss(UI.t)} / ${mmss(tot)}</span><input type="range" id="cs-scrub" min="0" max="${tot}" step="0.05" value="${UI.t}" aria-label="Posición">
   <button class="cs-ib ${p.subt ? 'on' : ''}" data-cs="subt" title="Subtítulos">${I('sub')}</button><button class="cs-ib ${p.narr && !p.narr.mute ? 'on' : ''}" data-cs="mute" title="Narración" ${p.narr ? '' : 'disabled'}>${I(p.narr && !p.narr.mute ? 'vol' : 'mute')}</button></div>${avisos.map(([c, t]) => `<p class="cs-alert ${c}">${t}</p>`).join('')}</section>
   <section class="ed-p" id="cs-insp">${e ? inspector(p, e) : '<p class="cs-nota">Sin escenas.</p>'}</section></div>
  <div class="ed-r"><section class="ed-p" id="cs-guion">${panelGuion(p)}</section><section class="ed-p" id="cs-p-narr">${panelNarr(p)}</section>
   <section class="ed-p ed-ia"><h3>${I('spark', 16)} Asistente editorial</h3><p class="cs-nota">Hoy no hay IA generativa: el guion es 100% tuyo. El estudio sí revisa la duración y las cifras contra los datos cargados. La IA llega en la fase 3 y no va a cambiar tu análisis sin que lo aceptes.</p></section></div></div>
 <section class="ed-p ed-tl" id="cs-tl">${timeline(p)}</section>`;
 montarCanvas(); pintarGuionInfo(); dibujarTL(); pintarEstadoGuardado(); if (e && e.tipo === 'pizarra') montarPizarra(p, e); if (e && e.tipo === 'video') montarVideoEd(p, e); }
function inspector(p, e) { const T = TIPOS[e.tipo], lk = e.bloqueada ? 'disabled' : '';
 let x = `<div class="ed-ih"><h3 style="--c:${T[2]}">${I(T[1], 16)} Escena ${UI.sel + 1}: ${T[0]}</h3><div class="cs-row"><button class="cs-ib" data-cs="mover" data-d="-1" title="Mover antes" ${UI.sel ? '' : 'disabled'}>←</button><button class="cs-ib" data-cs="mover" data-d="1" title="Mover después" ${UI.sel < p.escenas.length - 1 ? '' : 'disabled'}>→</button><button class="cs-ib" data-cs="dupe" title="Duplicar">${I('dup')}</button><button class="cs-ib ${e.bloqueada ? 'on' : ''}" data-cs="lock" title="${e.bloqueada ? 'Desbloquear' : 'Bloquear: no cambia al volver a dividir el guion'}">${I(e.bloqueada ? 'lock' : 'unlock')}</button><button class="cs-ib danger" data-cs="del" title="Eliminar escena" ${p.escenas.length > 1 ? '' : 'disabled'}>${I('trash')}</button></div></div>
 ${e.bloqueada ? '<p class="cs-alert info">Escena bloqueada: dividir el guion no la modifica. Desbloqueala para editarla.</p>' : ''}
 <div class="ed-f"><label class="cs-lab">Tipo<select data-ce="tipo" ${lk}>${Object.entries(TIPOS).map(([k, [n]]) => `<option value="${k}" ${e.tipo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
 <label class="cs-lab grow">Título en pantalla<input type="text" data-ce="titulo" value="${h(e.titulo)}" maxlength="90" ${lk}></label><label class="cs-lab">Duración (s)<input type="number" data-ce="dur" value="${e.dur}" min="2" max="60" step="0.5" ${lk}></label></div>
 <label class="cs-lab">Narración de esta escena (sale en subtítulos)<textarea data-ce="texto" rows="2" ${lk}>${h(e.texto)}</textarea></label>${campoRotulo(p, e, lk)}${e.tipo === 'tarjeta' ? (cargarKB(), htmlKbFicha(kbBusca(e.tj?.etiqueta) || (p.partido && e.tj?.k !== 'manual' ? kbBusca(tjResolver(p, e).n) : null))) : ''}${e.tipo === 'tarjeta' && e.tj?.origen === 'tactical' ? `<div class="cs-alert info"><b>Ficha de métrica de AD Tactical:</b> ${h(e.tj.etiqueta)}${e.tj.variante ? ' · variante: ' + h(e.tj.variante) : ''}${e.tj.definicion ? '. ' + h(e.tj.definicion) : ''}<br>Fuente: ${h(e.tj.fuente)}${e.tj.muestra ? ' · Muestra: ' + h(e.tj.muestra) : ''}</div>` : ''}
 ${e.tipo === 'texto' || e.tipo === 'cierre' ? `<label class="cs-lab">Frase en pantalla (si queda vacía, se usa la narración)<input type="text" data-ce="frase" value="${h(e.frase || '')}" maxlength="160" ${lk}></label>` : ''}`;
 if (e.tipo === 'datos') { const M = p.partido?.metricas || []; x += `<div class="cs-lab">Métricas en el gráfico${M.length ? '' : ': elegí un partido'}</div><div class="ed-chks">${M.map(m => `<label class="cs-chk"><input type="checkbox" data-cm="${m.k}" ${!e.metricas || e.metricas.includes(m.k) ? 'checked' : ''} ${lk}> ${h(m.n)}</label>`).join('')}</div>${p.partido?.fuente === 'real' ? '<p class="cs-nota">Solo se muestran métricas que existen en la fuente. Posesión, xG o remates necesitan un proveedor de eventos.</p>' : ''}`; }
 if (e.tipo === 'tarjeta') x += inspTarjeta(p, e, lk);
 if (e.tipo === 'video') x += inspVideo(p, e, lk);
 if (e.tipo === 'encuesta') x += `<p class="cs-alert warn">${p.encuesta ? h(p.encuesta.etiqueta) + '. ' + h(p.encuesta.alcance) : 'Este proyecto no tiene encuesta: la escena queda vacía.'}</p>`;
 if (e.tipo === 'pizarra') { const z = e.piz; x += `<div class="ed-pz"><div class="ed-pzbar"><span class="cs-k">Momentos</span>${z.kf.map((_, i) => `<button class="cs-chip" data-cs="kf" data-i="${i}" aria-pressed="${UI.kf === i}">${i + 1}</button>`).join('')}<button class="cs-chip" data-cs="kfadd" ${z.kf.length >= 5 || e.bloqueada ? 'disabled' : ''}>+ momento</button><button class="cs-chip" data-cs="kfdel" ${z.kf.length <= 2 || e.bloqueada ? 'disabled' : ''}>Quitar</button></div>
  <svg id="cs-pz" viewBox="0 0 1050 680" role="application" aria-label="Pizarra editable: arrastrá jugadores y pelota"></svg>
  <p class="cs-nota">Arrastrá jugadores y pelota en el momento ${UI.kf + 1}. La animación pasa de un momento al siguiente. En gris, dónde estaban en el momento anterior.</p>
  <div class="ed-f"><label class="cs-lab">Equipo 1<select data-cz="fa" ${lk}>${Object.keys(FORM).map(f => `<option ${z.fa === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label><label class="cs-lab">Equipo 2<select data-cz="fb" ${lk}>${Object.keys(FORM).map(f => `<option ${z.fb === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
  <label class="cs-lab">Destacar al<select data-cz="dest" ${lk}><option value="">Nadie</option>${(NUM[z.fa] || NUM['4-3-3']).map(n => `<option ${z.dest === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="cs-lab grow">Rótulo<input type="text" data-cz="rotulo" value="${h(z.rotulo || '')}" maxlength="40" ${lk}></label></div>
  <div class="cs-row"><label class="cs-chk"><input type="checkbox" data-cez="tray" ${e.tray ? 'checked' : ''} ${lk}> Trayectorias</label><label class="cs-chk"><input type="checkbox" data-cez="flechas" ${e.flechas ? 'checked' : ''} ${lk}> Flechas</label><label class="cs-chk"><input type="checkbox" data-cs="zona" ${z.zona ? 'checked' : ''} ${lk}> Zona destacada</label></div>
  <div class="ed-f"><label class="cs-lab">Líneas por altura<select data-cz="lineas" ${lk}><option value="">No mostrar</option><option value="a" ${z.capas?.lineas === 'a' ? 'selected' : ''}>Equipo 1</option><option value="b" ${z.capas?.lineas === 'b' ? 'selected' : ''}>Equipo 2</option></select></label></div>
  <div class="cs-row"><label class="cs-chk"><input type="checkbox" data-czc="carriles" ${z.capas?.carriles && !z.capas.off?.carriles ? 'checked' : ''} ${lk}> 5 carriles</label>${z.capas?.poligono?.length >= 3 ? `<label class="cs-chk"><input type="checkbox" data-czc="poligono" ${!z.capas.off?.poligono ? 'checked' : ''} ${lk}> Polígono</label>` : ''}${z.capas?.distancias?.length ? `<label class="cs-chk"><input type="checkbox" data-czc="distancias" ${!z.capas.off?.distancias ? 'checked' : ''} ${lk}> Distancias en metros</label>` : ''}${z.capas?.foco?.length ? `<label class="cs-chk"><input type="checkbox" data-czc="foco" ${!z.capas.off?.foco ? 'checked' : ''} ${lk}> Foco en los protagonistas</label>` : ''}</div>${z.origen === 'tactical' ? '<p class="cs-nota">Escena recibida de AD Tactical.</p>' : ''}
  <p class="cs-alert warn">Origen: Ilustrativo. Sin tracking con licencia no hay posiciones reales: el video lo rotula siempre.</p></div>`; }
 return x; }
function panelGuion(p) { return `<h3>Guion</h3><div class="ed-f"><label class="cs-lab">Tono<select data-cs="tono">${Object.entries(TONOS).map(([k, t]) => `<option value="${k}" ${p.tono === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="cs-lab">Duración buscada<select data-cs="obj">${[15, 30, 45, 60, 90, 120, 180, 300, 600].concat([15, 30, 45, 60, 90, 120, 180, 300, 600].includes(p.objetivo) ? [] : [p.objetivo]).map(s => `<option value="${s}" ${p.objetivo === s ? 'selected' : ''}>${mmss0(s)}</option>`).join('')}</select></label></div>
 <textarea id="cs-gt" class="ed-gt" rows="12" placeholder="Escribí tu análisis. Dejá una línea en blanco entre partes: cada parte es una escena. Podés titular una parte con [Título] en la primera línea.">${h(p.guion)}</textarea>
 <div id="cs-ginfo" class="ed-ginfo"></div><div class="cs-row"><button class="cs-btn sm pri" data-cs="dividir">Dividir en escenas</button><button class="cs-btn sm" data-cs="puntos">${I('spark', 15)} Puntos clave</button><button class="cs-btn sm" data-cs="tp">${I('mic', 15)} Teleprompter</button><button class="cs-btn sm" data-cs="actos" title="Gancho, contexto, mecanismo, evidencia, matiz, alternativa y conclusión propia">${I('list', 15)} Guion en 7 pasos</button><button class="cs-btn sm" data-cs="estructura">Insertar estructura</button><button class="cs-btn sm ${DIC.st !== 'idle' ? 'rec' : ''}" id="cs-dic" data-cs="dictar" ${DIC.ns ? '' : 'hidden'}>${I('mic', 15)} ${DIC.st !== 'idle' ? 'Detener dictado' : 'Dictar'}</button><button class="cs-btn sm" data-cs="srt" title="Archivo de subtítulos para YouTube, TikTok o un editor de video">${I('sub', 15)} Subtítulos .srt</button></div><p id="cs-dicp" class="cs-nota" role="status">${h(DIC.msg)}</p>`; }
function pintarGuionInfo() { const p = proy(), el = $q('#cs-ginfo'); if (!p || !el) return; const afOpen = !!el.querySelector('details.af')?.open; const w = palabras(p.guion), d = durLectura(p.guion), B = partirGuion(p.guion).length, sin = cifrasSinRespaldo(p), ph = p.guion.includes(PH);
 const st = d > p.objetivo * 1.1 ? 'warn' : d > 0 && d < p.objetivo * .5 ? 'info' : 'ok';
 el.innerHTML = `<div class="ed-gm"><span><b>${w}</b> palabras</span><span><b>${mmss0(d)}</b> de lectura</span><span><b>${B}</b> partes</span><span>objetivo <b>${p.objetivo} s</b></span></div>
 ${st === 'warn' ? `<p class="cs-alert warn">El texto es largo para ${p.objetivo} s: leído en voz alta dura ${mmss0(d)}. Recortá o subí la duración.</p>` : st === 'info' ? `<p class="cs-alert info">Para ${p.objetivo} s te sobran unos ${Math.round(p.objetivo - d)} s de texto.</p>` : ''}
 ${(() => { const E = estadoPartes(p); return E.length > 1 && E.length <= 10 ? `<div class="ed-gp" aria-label="Respaldo de cada parte del guion">${E.map((x, i) => `<span class="ac-e ${EST_TXT[x.est][1]}" title="${x.sin.length ? 'Sin respaldo: ' + h(x.sin.join(', ')) : ''}">${i + 1}. ${h(x.t || 'Parte')}: ${EST_TXT[x.est][0]}</span>`).join('')}</div>` : ''; })()}
 ${(() => { const C = contradicciones(p); return C.length ? `<p class="cs-alert warn">Posible contradicción con los datos: ${C.map(h).join(' ')} Si es tu opinión, aclaralo en el texto.</p>` : ''; })()}
${tituloHonesto(p).map(x => `<p class="cs-alert warn">Título: ${h(x)}</p>`).join('')}${htmlAfirmaciones(p, afOpen)}
${ph ? '<p class="cs-alert info">Quedan marcas “[Escribí acá…]” sin completar.</p>' : ''}
 ${sin.length ? `<p class="cs-alert warn">Cifras que no están en los datos cargados: <b>${sin.slice(0, 8).map(h).join(', ')}</b>. Si son tuyas, citá la fuente en el texto.</p>` : p.partido && /\d/.test(p.guion) ? '<p class="cs-alert ok">Las cifras del guion coinciden con los datos del partido.</p>' : ''}`; }
function panelNarr(p) { const n = p.narr; return `<h3>${I('mic', 16)} Narración</h3>${n ? `<div class="ed-narr"><b>${h(n.nombre)}</b><small>${mmss(n.dur)} · ${(n.bytes / 1048576).toFixed(1)} MB</small></div>
 <label class="cs-lab">Volumen<input type="range" data-cs="vol" min="0" max="1.5" step="0.05" value="${n.vol ?? 1}"></label>
 ${Math.abs(n.dur - total(p)) > .5 ? `<p class="cs-alert info">La narración dura ${mmss(n.dur)} y el video ${mmss(total(p))}.</p>` : '<p class="cs-alert ok">Narración y video duran lo mismo.</p>'}
 <div class="cs-row"><button class="cs-btn sm pri" data-cs="ajustar">Ajustar escenas a la narración</button><label class="cs-btn sm">Reemplazar<input type="file" accept="audio/*" data-cs="audio" hidden></label><button class="cs-btn sm danger" data-cs="quitarnarr">Quitar</button></div>`
 : `<p class="cs-nota">Grabá tu voz con el celular o la computadora (MP3, M4A, WAV u OGG) e importala. Se guarda solo en este navegador.</p><label class="cs-btn sm pri">${I('mic', 15)} Importar narración<input type="file" accept="audio/*" data-cs="audio" hidden></label>`}
 <p class="cs-nota">Para el texto del guion podés usar “Dictar” (si tu navegador lo permite). La voz del video se importa grabada.</p>`; }
function timeline(p) { const tot = total(p), pps = 18 * UI.zoom, W = Math.max(tot * pps, 200); let a = 0;
 const bl = (track) => p.escenas.map((e, i) => { const x = a * pps; a += e.dur; const show = track === 'esc' || (track === 'graf' && (e.tipo === 'datos' || e.tipo === 'racha' || e.tipo === 'tarjeta')) || (track === 'tac' && e.tipo === 'pizarra') || (track === 'sub' && e.texto && p.subt);
  if (!show) return ''; const T = TIPOS[e.tipo];
  return track === 'esc' ? `<div class="tl-b ${i === UI.sel ? 'sel' : ''} ${e.bloqueada ? 'lk' : ''}" data-i="${i}" style="left:${x}px;width:${e.dur * pps - 2}px;--c:${T[2]}"><span>${e.bloqueada ? I('lock', 11) : ''}${i + 1}. ${h(e.titulo || T[0])}</span><i class="tl-h" data-i="${i}" title="Arrastrá para cambiar la duración"></i></div>`
   : `<div class="tl-b mini ${track}" style="left:${x}px;width:${e.dur * pps - 2}px;--c:${track === 'sub' ? '#64748B' : T[2]}"><span>${track === 'sub' ? h(e.texto) : h(e.titulo || T[0])}</span></div>`; }).join('');
 const rows = [['esc', 'Escenas', 'film'], ['graf', 'Gráficos y datos', 'chart'], ['tac', 'Pizarra táctica 2D', 'board'], ['sub', 'Subtítulos', 'sub'], ['narr', 'Narración', 'mic']];
 const ticks = []; const paso = UI.zoom < .8 ? 10 : 5; for (let s = 0; s <= tot + .01; s += paso) ticks.push(`<span style="left:${s * pps}px">${mmss0(s)}</span>`);
 return `<div class="tl-bar"><h3>Línea de tiempo</h3><span class="cs-nota">${p.escenas.length} escenas · ${mmss(tot)} · arrastrá un bloque para reordenar, su borde para cambiar la duración</span><div class="cs-row"><button class="cs-ib" data-cs="zoom" data-d="-1" title="Alejar">−</button><button class="cs-ib" data-cs="zoom" data-d="1" title="Acercar">+</button></div></div>
 <div class="tl-wrap"><div class="tl-lab">${rows.map(([k, t, i]) => `<div>${I(i, 14)}<span>${t}</span></div>`).join('')}</div><div class="tl-scroll" id="cs-tls"><div class="tl-in" style="width:${W + 40}px"><div class="tl-ruler" data-seek="1">${ticks.join('')}</div>
 ${rows.map(([k]) => { a = 0; return `<div class="tl-row" data-row="${k}" ${k === 'esc' ? '' : 'data-seek="1"'}>${k === 'narr' ? (p.narr ? `<canvas id="cs-wave" width="${Math.round(Math.max(p.narr.dur, 1) * pps)}" height="30" style="width:${Math.max(p.narr.dur, 1) * pps}px"></canvas>` : '<span class="tl-vac">Sin narración</span>') : bl(k)}</div>`; }).join('')}
 <div class="tl-ph" id="cs-ph" style="left:${UI.t * pps}px"></div></div></div></div>`; }
function dibujarTL() { const p = proy(), cv = $q('#cs-wave'); if (!p || !cv || !p.narr?.peaks) return; const c = cv.getContext('2d'), P = p.narr.peaks, W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); c.fillStyle = p.narr.mute ? '#475569' : '#3B82F6';
 for (let x = 0; x < W; x++) { const v = P[Math.floor(x / W * P.length)] || 0, hh = Math.max(1, v * H * .95); c.fillRect(x, (H - hh) / 2, 1, hh); } }

/* ---------- canvas de vista previa ---------- */
let rafId = 0, clock = null;
function montarCanvas() { const p = proy(), cv = $q('#cs-cv'); if (!p || !cv) return; const [W, H] = DIMS[p.formato]; cv.width = W; cv.height = H; frame(); }
function frame() { const p = proy(), cv = $q('#cs-cv'); if (!p || !cv) return; dibujar(cv.getContext('2d'), p, UI.t, cv.width, cv.height);
 const tot = total(p), pps = 18 * UI.zoom, ph = $q('#cs-ph'); if (ph) ph.style.left = UI.t * pps + 'px'; const tm = $q('#cs-time'); if (tm) tm.textContent = `${mmss(UI.t)} / ${mmss(tot)}`; const sc = $q('#cs-scrub'); if (sc && document.activeElement !== sc) sc.value = UI.t;
 const s = escenaEn(p, Math.min(UI.t, tot - 1e-4)); if (s && UI.playing && s.i !== UI.sel) { UI.sel = s.i; $$q('.tl-b[data-i]').forEach(b => b.classList.toggle('sel', +b.dataset.i === s.i)); } tpActualizar(); }
async function audioDe(p) { if (!p.narr) return null; if (AU[p.id]?.buf) return AU[p.id]; try { const blob = await idbGet(p.id); if (!blob) return null; const ab = await blob.arrayBuffer(), ac = new (window.AudioContext || window.webkitAudioContext)(); const buf = await ac.decodeAudioData(ab); ac.close();
 AU[p.id] = {buf, url: URL.createObjectURL(blob)}; return AU[p.id]; } catch (e) { return null; } }
async function play() { const p = proy(); if (!p) return; const tot = total(p); if (UI.t >= tot - .05) UI.t = 0; UI.playing = true; const a = p.narr && !p.narr.mute ? await audioDe(p) : null;
 let el = null; if (a) { el = a.el ||= new Audio(a.url); el.volume = clamp(p.narr.vol ?? 1, 0, 1); el.currentTime = Math.min(UI.t, a.buf.duration); if (UI.t < a.buf.duration) el.play().catch(() => {}); }
 clock = {t0: performance.now() - UI.t * 1000, el}; const btn = $q('[data-cs="play"]'); if (btn) btn.innerHTML = I('pause', 20);
 const loop = () => { if (!UI.playing) return; let t = (performance.now() - clock.t0) / 1000; if (clock.el && !clock.el.paused && Math.abs(clock.el.currentTime - t) > .12 && t < clock.el.duration) { clock.t0 = performance.now() - clock.el.currentTime * 1000; t = clock.el.currentTime; }
  UI.t = Math.min(t, tot); frame(); if (t >= tot) { pausa(); UI.t = tot; frame(); return; } rafId = requestAnimationFrame(loop); }; rafId = requestAnimationFrame(loop); }
function pausa() { UI.playing = false; cancelAnimationFrame(rafId); if (clock?.el) clock.el.pause(); const btn = $q('[data-cs="play"]'); if (btn) btn.innerHTML = I('play', 20); }
function seek(t) { const p = proy(); if (!p) return; const was = UI.playing; if (was) pausa(); UI.t = clamp(t, 0, total(p)); const s = escenaEn(p, Math.min(UI.t, total(p) - 1e-4)); if (s && s.i !== UI.sel) { UI.sel = s.i; UI.kf = 0; pintarEditor(); } else frame(); if (was) play(); }

/* ---------- pizarra editable (SVG) ---------- */
function montarPizarra(p, e) { const sv = $q('#cs-pz'); if (!sv) return; const z = e.piz; UI.kf = clamp(UI.kf, 0, z.kf.length - 1); const K = z.kf[UI.kf], prev = UI.kf ? z.kf[UI.kf - 1] : null, X = x => x * 1050, Y = y => y * 680;
 const lines = `<rect x="0" y="0" width="1050" height="680" fill="#143426"/>${Array.from({length: 10}, (_, i) => `<rect x="${i * 105}" y="0" width="105" height="680" fill="${i % 2 ? '#163A2B' : '#143426'}"/>`).join('')}<g fill="none" stroke="#ffffff88" stroke-width="3"><rect x="2" y="2" width="1046" height="676"/><line x1="525" y1="0" x2="525" y2="680"/><circle cx="525" cy="340" r="91"/><path d="M0 136h165v408H0M1050 136H885v408h165M0 252h55v176H0M1050 252h-55v176h55"/></g>`;
 const zona = z.zona ? `<rect x="${X(Math.min(z.zona.x0, z.zona.x1))}" y="${Y(Math.min(z.zona.y0, z.zona.y1))}" width="${X(Math.abs(z.zona.x1 - z.zona.x0))}" height="${Y(Math.abs(z.zona.y1 - z.zona.y0))}" fill="#FACC1522" stroke="#FACC15" stroke-dasharray="10 8" stroke-width="3"/><circle class="pz-d" data-z="1" cx="${X(z.zona.x1)}" cy="${Y(z.zona.y1)}" r="14" fill="#FACC15"/><circle class="pz-d" data-z="0" cx="${X(z.zona.x0)}" cy="${Y(z.zona.y0)}" r="14" fill="#FACC15"/>` : '';
 const ghost = prev ? ['a', 'b'].map(t => prev[t].map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="17" fill="none" stroke="#ffffff55" stroke-dasharray="4 4"/>`).join('')).join('') + `<circle cx="${X(prev.ball[0])}" cy="${Y(prev.ball[1])}" r="9" fill="none" stroke="#ffffff77"/>` + ['a', 'b'].map(t => prev[t].map(([x, y], j) => { const [x2, y2] = K[t][j]; return Math.hypot(x2 - x, y2 - y) > .01 ? `<line x1="${X(x)}" y1="${Y(y)}" x2="${X(x2)}" y2="${Y(y2)}" stroke="#ffffff66" stroke-dasharray="6 6" stroke-width="2"/>` : ''; }).join('')).join('') : '';
 const num = t => NUM[(t === 'a' ? z.fa : z.fb)] || NUM['4-3-3'];
 const pl = ['b', 'a'].map(t => K[t].map(([x, y], j) => `<g class="pz-d" data-t="${t}" data-j="${j}" transform="translate(${X(x)} ${Y(y)})"><circle r="20" fill="${t === 'a' ? p.colA : p.colB}" stroke="#0008" stroke-width="2"/><text y="7" text-anchor="middle" font-size="19" font-weight="800" fill="#0D1117" font-family="Inter">${h(String(etiq(z, t, j)))}</text></g>`).join('')).join('');
 sv.innerHTML = lines + zona + ghost + pl + `<g class="pz-d" data-t="ball" transform="translate(${X(K.ball[0])} ${Y(K.ball[1])})"><circle r="11" fill="#fff" stroke="#0D1117" stroke-width="3"/></g>`;
 if (e.bloqueada) return; let drag = null;
 sv.onpointerdown = ev => { const g = ev.target.closest('.pz-d'); if (!g) return; ev.preventDefault(); sv.setPointerCapture(ev.pointerId); drag = g; commit(p); };
 sv.onpointermove = ev => { if (!drag) return; const r = sv.getBoundingClientRect(), x = clamp((ev.clientX - r.left) / r.width, .01, .99), y = clamp((ev.clientY - r.top) / r.height, .01, .99);
  if (drag.dataset.z != null) { if (drag.dataset.z === '1') { z.zona.x1 = x; z.zona.y1 = y; } else { z.zona.x0 = x; z.zona.y0 = y; } montarPizarra(p, e); drag = $q(`#cs-pz .pz-d[data-z="${drag.dataset.z}"]`); }
  else { if (drag.dataset.t === 'ball') K.ball = [x, y]; else K[drag.dataset.t][+drag.dataset.j] = [x, y]; drag.setAttribute('transform', `translate(${X(x)} ${Y(y)})`); }
  previewEscenaKf(p, e); };
 sv.onpointerup = () => { if (drag) { drag = null; guardar(); montarPizarra(p, e); } }; }
function previewEscenaKf(p, e) { /* mostrar en la vista previa el momento que se edita */ let a = 0; for (const x of p.escenas) { if (x === e) break; a += x.dur; } const n = e.piz.kf.length, f = n > 1 ? UI.kf / (n - 1) : 0; UI.t = a + e.dur * (.12 + .76 * f) - (UI.kf === n - 1 ? .01 : 0); frame(); }

/* ---------- narración ---------- */
async function importarAudio(p, file) { if (!file) return; if (!/^audio\//.test(file.type) && !/\.(mp3|m4a|wav|ogg|oga|aac|webm|flac)$/i.test(file.name)) { aviso('Ese archivo no es de audio.'); return; } if (file.size > 60 * 1048576) { aviso('El audio pesa más de 60 MB. Exportalo más liviano (MP3 o M4A).'); return; }
 aviso('Leyendo la narración…'); try { const ab = await file.arrayBuffer(), ac = new (window.AudioContext || window.webkitAudioContext)(), buf = await ac.decodeAudioData(ab.slice(0)); ac.close();
  if (buf.duration < 1 || buf.duration > 180) { aviso('La narración tiene que durar entre 1 segundo y 3 minutos.'); return; }
  const ch = buf.getChannelData(0), N = 800, blk = Math.floor(ch.length / N) || 1, peaks = []; let mx = 0; for (let i = 0; i < N; i++) { let m = 0; for (let j = i * blk; j < Math.min(ch.length, (i + 1) * blk); j += 16) m = Math.max(m, Math.abs(ch[j])); peaks.push(m); mx = Math.max(mx, m); }
  const blob = new Blob([ab], {type: file.type || 'audio/mpeg'}); await idbPut(p.id, blob); if (AU[p.id]?.url) URL.revokeObjectURL(AU[p.id].url); AU[p.id] = {buf, url: URL.createObjectURL(blob)};
  commit(p); p.narr = {nombre: file.name.slice(0, 80), dur: buf.duration, bytes: file.size, vol: 1, mute: false, peaks: peaks.map(v => +(v / (mx || 1)).toFixed(3))}; guardarYa(); aviso(''); pintarEditor(); }
 catch (err) { aviso('No se pudo leer ese audio en este navegador. Probá con MP3 o WAV.'); } }
function ajustarANarr(p) { if (!p.narr) return; const L = p.escenas.filter(e => !e.bloqueada), fijo = p.escenas.filter(e => e.bloqueada).reduce((a, e) => a + e.dur, 0), libre = L.reduce((a, e) => a + e.dur, 0), obj = p.narr.dur - fijo;
 if (!L.length || obj <= L.length * 2) { aviso('No alcanza: hay demasiadas escenas bloqueadas para esa narración.'); return; } commit(p);
 /* reparto proporcional a lo que se lee en cada escena (si no hay texto, a su duración actual) */
 const pes = L.map(e => e.texto ? Math.max(durLectura(e.texto), 1.5) : e.dur * .6), sp = pes.reduce((a, b) => a + b, 0);
 L.forEach((e, i) => e.dur = Math.max(2, Math.round(obj * pes[i] / sp * 10) / 10)); const dif = Math.round((obj - L.reduce((a, e) => a + e.dur, 0)) * 10) / 10; L[L.length - 1].dur = Math.max(2, +(L[L.length - 1].dur + dif).toFixed(1)); guardar(); pintarEditor(); }

/* ---------- exportación (MediaRecorder sobre el mismo motor de la vista previa) ---------- */
const TIPOS_VIDEO = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const tipoVideo = () => window.MediaRecorder ? TIPOS_VIDEO.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '' : '';
function dlgExport() { const p = proy(), tot = total(p), mt = tipoVideo(), mp4 = mt.startsWith('video/mp4'), x = UI.exp || {res: 720}; const ok = tot >= 15 && tot <= 600 && mt;
 $q('#cs-dlg').innerHTML = `<div class="cs-modal" role="dialog" aria-modal="true" aria-label="Exportar video"><div><button class="cs-ib cs-close" data-cs="cerrar" aria-label="Cerrar">${I('x')}</button><h2>Exportar video</h2>
 <div class="ed-f"><label class="cs-lab">Para<span><div class="cs-seg" role="group">${PRESETS.map(([k, n, f, du]) => `<button data-cs="preset" data-v="${k}" aria-pressed="${p.formato === f && !!x.dual === du && x.res === 1080}">${n}</button>`).join('')}</div></span></label></div>
 <div class="ed-f"><label class="cs-lab">Formato<span>${seg('fmt', [['9:16', 'Vertical 9:16 · Shorts, Reels, TikTok'], ['16:9', 'Horizontal 16:9 · YouTube'], ['1:1', 'Cuadrado 1:1']], p.formato)}</span></label></div>
 <div class="ed-f"><label class="cs-lab">Versiones<span>${seg('dual', [['0', 'Solo ' + p.formato], ['1', '16:9 y 9:16 a la vez']], x.dual ? '1' : '0')}</span></label></div>${x.dual ? '<p class="cs-nota">Se graban las dos versiones en la misma pasada, con el mismo audio y los mismos subtítulos. Tarda lo mismo que una.</p>' : ''}
 <div class="ed-f"><label class="cs-lab">Resolución<span>${seg('res', [['720', '720p'], ['1080', '1080p']], String(x.res))}</span></label></div>
 <ul class="cs-ul sm"><li>${I('check', 15)}<span>Duración: <b>${mmss(tot)}</b> ${tot < 15 || tot > 600 ? '<em class="err">(debe estar entre 0:15 y 10:00)</em>' : ''}</span></li><li>${I('check', 15)}<span>${p.escenas.length} escenas · subtítulos ${p.subt ? 'sí' : 'no'} · narración ${p.narr ? (p.narr.mute ? 'silenciada' : 'sí') : 'no'}</span></li>
 <li>${I(mp4 ? 'check' : 'info', 15)}<span>Archivo: <b>${mt.includes('avc1') ? 'MP4 (H.264)' : mp4 ? 'MP4' : mt ? 'WebM' : 'no disponible'}</b>${mt.includes('avc1') ? ' · se abre en celulares, YouTube, Instagram y TikTok' : mp4 ? ' · este navegador no ofrece H.264: el MP4 sale con VP9, que algunos editores no abren. Con Chrome, Edge o Safari actualizados sale en H.264' : mt ? ' · este navegador no graba MP4; Chrome o Edge actualizados y Safari sí' : ' · este navegador no puede grabar video'}</span></li>
 <li>${I('info', 15)}<span>Se graba en tiempo real: tarda lo mismo que el video. Dejá esta pestaña visible.</span></li><li>${I('info', 15)}<span>Costo: cero. Todo se procesa en tu dispositivo.</span></li></ul>
 <div id="cs-expst"></div><div class="cs-row"><button class="cs-btn" data-cs="publicar">Texto para publicar</button><button class="cs-btn pri big" data-cs="grabar" ${ok ? '' : 'disabled'}>${I('down', 16)} Exportar ${x.dual ? '2 versiones · ' : ''}${mmss0(tot)}</button></div></div></div>`; }
async function exportar() { const p = proy(); if (!p || UI.grabando) return; pausa(); const res = (UI.exp || {res: 720}).res, FM = formatosExp(p), mt = tipoVideo(), tot = total(p), st = $q('#cs-expst');
 const V2 = FM.map(f => { const [W, H] = dims(f, res), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); dibujar(c, p, 0, W, H); return {f, W, H, c, stream: cv.captureStream(30), parts: []}; });
 let ac = null, src = null; const a = p.narr && !p.narr.mute ? await audioDe(p) : null;
 if (a) { ac = new (window.AudioContext || window.webkitAudioContext)(); const g = ac.createGain(); g.gain.value = p.narr.vol ?? 1; src = ac.createBufferSource(); src.buffer = a.buf; src.connect(g); V2.forEach(v => { const dest = ac.createMediaStreamDestination(); g.connect(dest); dest.stream.getAudioTracks().forEach(tr => v.stream.addTrack(tr)); }); }
 try { V2.forEach(v => { v.rec = new MediaRecorder(v.stream, {mimeType: mt, videoBitsPerSecond: (res === 1080 ? 8e6 : 5e6) / (FM.length > 1 ? 1.25 : 1), audioBitsPerSecond: 160000}); v.rec.ondataavailable = ev => ev.data.size && v.parts.push(ev.data); v.fin = new Promise(ok => v.rec.onstop = ok); }); } catch (err) { st.innerHTML = '<p class="cs-alert warn">El navegador no pudo iniciar la grabación.</p>'; return; }
 UI.grabando = true; const t0w = performance.now(); V2.forEach(v => v.rec.start(500)); if (ac) { await ac.resume(); src.start(); } const tA = ac ? ac.currentTime : 0, tP = performance.now();
 st.innerHTML = `<div class="ed-prog"><i id="cs-pbar"></i></div><p class="cs-nota" id="cs-ptxt">Grabando…</p><button class="cs-btn sm" data-cs="cancelar">Cancelar</button>`;
 await new Promise(ok => { const paso = () => { if (UI.cancelar) { ok(); return; } const t = ac ? ac.currentTime - tA : (performance.now() - tP) / 1000; V2.forEach(v => dibujar(v.c, p, Math.min(t, tot), v.W, v.H)); const pb = $q('#cs-pbar'); if (pb) pb.style.width = clamp(t / tot * 100, 0, 100) + '%'; const tx = $q('#cs-ptxt'); if (tx) tx.textContent = `Grabando ${FM.length > 1 ? 'las 2 versiones · ' : ''}${mmss0(t)} de ${mmss0(tot)}${document.hidden ? ' · ¡volvé a esta pestaña!' : ''}`;
  if (t >= tot + .15) { ok(); return; } requestAnimationFrame(paso); }; requestAnimationFrame(paso); });
 V2.forEach(v => v.rec.stop()); await Promise.all(V2.map(v => v.fin)); V2.forEach(v => v.stream.getTracks().forEach(tr => tr.stop())); if (src) try { src.stop(); } catch (e) {} if (ac) ac.close(); UI.grabando = false;
 if (UI.cancelar) { UI.cancelar = false; st.innerHTML = '<p class="cs-alert info">Exportación cancelada.</p>'; return; }
 const ext = mt.startsWith('video/mp4') ? 'mp4' : 'webm', seg2 = (performance.now() - t0w) / 1000, nombre = (p.nombre || 'video').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'video';
 UI.videos = V2.map(v => { const blob = new Blob(v.parts, {type: mt.split(';')[0] || 'video/webm'}); return {blob, fname: `${nombre}_${v.f.replace(':', 'x')}_${res}p.${ext}`, f: v.f, url: URL.createObjectURL(blob)}; }); UI.ultimoVideo = UI.videos[0]; window.__csUltimoVideo = UI.ultimoVideo; window.__csVideos = UI.videos;
 UI.videos.forEach(v => ST.exportaciones.unshift({f: new Date().toISOString(), nombre: p.nombre, formato: v.f, res, dur: tot, ext, bytes: v.blob.size, seg: seg2})); ST.exportaciones.length = Math.min(ST.exportaciones.length, 50); p.exportado = true; guardarVersion(p, 'Exportación'); guardarYa();
 st.innerHTML = `<p class="cs-alert ok">Listo: ${UI.videos.length > 1 ? '2 versiones' : ext.toUpperCase()} (${(UI.videos.reduce((s2, v) => s2 + v.blob.size, 0) / 1048576).toFixed(1)} MB) en ${seg2.toFixed(0)} s.</p><div class="ed-outs">${UI.videos.map((v, i) => `<div><video class="ed-out f${v.f.replace(':', '')}" src="${v.url}" controls playsinline></video><button class="cs-btn pri" data-cs="descargar" data-i="${i}">${I('down', 16)} Guardar ${v.f}</button></div>`).join('')}</div><div class="cs-row">${p.subt ? `<button class="cs-btn sm" data-cs="srt">${I('sub', 15)} Subtítulos .srt</button>` : ''}<button class="cs-btn sm" data-cs="publicar">Texto para publicar</button></div><p class="cs-nota" id="cs-dlmsg"></p>`; }
async function descargar(i = 0) { const v = (UI.videos || [])[i] || UI.ultimoVideo, m = $q('#cs-dlmsg'); if (!v) return; let dl = null; try { dl = window.claude?.use ? await window.claude.use('downloads') : null; } catch (e) {}
 if (dl) { try { await dl.save({filename: v.fname, data: v.blob}); if (m) m.textContent = `Guardado: ${v.fname}`; } catch (err) { if (m) m.textContent = err?.code === 'declined' ? 'No se guardó.' : 'No se pudo guardar desde acá: usá el menú ⋮ del video para descargarlo.'; } return; }
 const a = document.createElement('a'); a.href = URL.createObjectURL(v.blob); a.download = v.fname; document.body.appendChild(a); a.click(); a.remove(); if (m) m.textContent = 'Descarga iniciada. Si no aparece, usá el menú ⋮ del video.'; }

/* ---------- diálogos ---------- */
function aviso(t) { UI.msg = t; let el = $q('#cs-toast'); if (!t) { el && el.remove(); return; } if (!el) { el = document.createElement('div'); el.id = 'cs-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; clearTimeout(aviso.t); aviso.t = setTimeout(() => el.remove(), 4500); }
function dlgVersiones(id) { const p = ST.proyectos.find(x => x.id === id), L = versiones(id); const dl = $q('#cs-dlg'); if (!p || !dl) return;
 dl.innerHTML = `<div class="cs-modal" role="dialog" aria-modal="true"><div><button class="cs-ib cs-close" data-cs="cerrar" aria-label="Cerrar">${I('x')}</button><h2>Versiones de “${h(p.nombre)}”</h2><p class="cs-sub">Se guarda una versión cada vez que dividís el guion, exportás o la guardás a mano. Restaurar no borra la actual: la guarda primero.</p>
 <div class="cs-row"><button class="cs-btn sm pri" data-cs="vguardar" data-id="${id}">Guardar versión ahora</button></div>
 ${L.length ? `<ul class="cs-vl">${L.map((v, i) => { const q = JSON.parse(v.p); return `<li><span><b>${fecha(v.f, true)}</b> · ${h(v.motivo)}<small>${q.escenas.length} escenas · ${mmss0(total(q))} · ${palabras(q.guion)} palabras</small></span><button class="cs-btn sm" data-cs="vrest" data-id="${id}" data-i="${i}">Restaurar</button></li>`; }).join('')}</ul>` : '<p class="cs-nota">Todavía no hay versiones guardadas.</p>'}</div></div>`; }
function dlgPartido() { $q('#cs-dlg').innerHTML = `<div class="cs-modal" role="dialog" aria-modal="true"><div><button class="cs-ib cs-close" data-cs="cerrar" aria-label="Cerrar">${I('x')}</button><h2>Elegir partido</h2>${selector()}</div></div>`; UI.pick = 'editor'; }

/* ---------- miniaturas y canvas decorativos ---------- */
let heroRaf = 0;
function animarHero() { cancelAnimationFrame(heroRaf); const cv = $q('#cs-hero-cv'); if (!cv) return; const p = demoProyecto(true), tot = total(p), c = cv.getContext('2d'), t0 = performance.now(), quieto = (S.cfg.sinAnim || matchMedia('(prefers-reduced-motion: reduce)').matches);
 const marcaReal = ST.marca; const loop = () => { if (!document.body.contains(cv)) return; const t = quieto ? 24 : ((performance.now() - t0) / 1000) % tot; ST.marca = {nombre: 'Tu canal', usuario: '@tucanal', color: '#22C55E', marcaAgua: true}; dibujar(c, p, t, cv.width, cv.height); ST.marca = marcaReal; if (!quieto) heroRaf = requestAnimationFrame(loop); }; loop(); }
function miniaturas() { $$q('canvas.cs-thumb').forEach(cv => { const p = ST.proyectos.find(x => x.id === cv.dataset.pid); if (!p) return; const [W, H] = DIMS[p.formato], c = cv.getContext('2d'); c.save(); c.scale(cv.width / W, cv.height / H); const idx = p.escenas.findIndex(e => e.tipo === 'pizarra'); let t = 2.5; if (idx >= 0) { t = 0; for (let i = 0; i < idx; i++) t += p.escenas[i].dur; t += p.escenas[idx].dur * .6; } dibujar(c, p, t, W, H); c.restore(); }); }
function demoProyecto(soloVista) {
 const p = {id: soloVista ? 'hero' : uid(), nombre: 'Por qué ganó Riverland', creado: new Date().toISOString(), actualizado: new Date().toISOString(), formato: soloVista ? '16:9' : '9:16', tono: 'tactico', objetivo: 45, plantilla: 'jugada', partido: DEMO(), subt: true, narr: null, colA: '#4F8CFF', colB: '#F2C94C',
  guion: '[Por qué ganó Riverland]\nRiverland le ganó 2 a 1 a Costa Norte y no fue casualidad. Te muestro dónde estuvo la diferencia.\n\n[Los números]\nTuvo la pelota el 62% del tiempo y generó 1,82 de xG contra 1,04. Más volumen y mejores ocasiones.\n\n[La jugada]\nEl 10 recibe entre líneas, el 9 arrastra al central y ataca el espacio a la espalda. Ese movimiento rompe la última línea.\n\n[La clave]\nNo fue la posesión: fue usarla para atacar el espacio que dejaba la defensa.\n\n[Conclusión]\nRiverland ganó por cómo atacó los espacios, no solo por tener la pelota.',
  escenas: [escena('portada'), escena('datos'), escena('pizarra', {jugada: 'profundidad'}), escena('texto'), escena('cierre')]};
 p.escenas[1].metricas = ['pos', 'xg', 'rem', 'arco']; repartirGuion(p, true); p.escenas.forEach(e => e.dur = clamp(Math.round((durLectura(e.texto) + 1.2) * 2) / 2, 4, 14)); p.escenas[2].dur = 14; p.escenas[3].frase = 'No fue la posesión: fue usarla para atacar el espacio.'; p.escenas[4].frase = 'Ganó por cómo atacó los espacios.';
 return p; }


/* ---------- Post-partido Champions (Plan Maestro V1.1, puntos 45, 47, 48 y 53) ----------
   Prototipo sin costo: usa solo los datos gratuitos (resultado, descanso, forma previa).
   La encuesta es FICTICIA y se rotula siempre. Nada se publica automáticamente. */
const ETAPA = {LEAGUE_STAGE: 'Fase de liga', PLAYOFFS: 'Playoffs', LAST_16: 'Octavos de final', ROUND_OF_16: 'Octavos de final', QUARTER_FINALS: 'Cuartos de final', SEMI_FINALS: 'Semifinal', FINAL: 'Final'};
const etapaTxt = x => (ETAPA[x.stg] || 'Champions League') + (x.md && (!x.stg || x.stg === 'LEAGUE_STAGE') ? ` · fecha ${x.md}` : '');
const ENC_ROT = 'Encuesta ficticia de ejemplo · no representativa';
const clFinalizados = () => S.P.filter(x => x.c === 'CL' && jugado(x) && x.gl != null).sort((a, b) => b.f.localeCompare(a.f));
function semilla(n) { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* 300 participantes inventados; cada opción es múltiplo de 3 para que los porcentajes sean enteros exactos */
function encuestaFicticia(x) {
 const r = semilla(x.id), L = eqN(x.l), Vn = eqN(x.v), gan = x.gl > x.gv ? 0 : x.gl < x.gv ? 2 : 1;
 const w = [0, 0, 0]; w[gan] = 42 + Math.floor(r() * 24); const o1 = (gan + 1) % 3, o2 = (gan + 2) % 3; w[o1] = Math.floor((100 - w[gan]) * (.3 + r() * .4)); w[o2] = 100 - w[gan] - w[o1];
 if (r() < .3) { const t = w[gan]; w[gan] = w[o1]; w[o1] = t; } /* a veces la mayoría no coincide con el resultado, para mostrar el contraste */
 const n = 300, ops = [L, 'Empate', Vn].map((t, i) => ({t, pct: w[i], votos: w[i] * 3}));
 const may = ops.reduce((m, o, i) => o.pct > ops[m].pct ? i : m, 0);
 return {ficticia: true, etiqueta: ENC_ROT, pregunta: '¿Quién mereció ganar el partido?', n, ops, mayoria: may, coincide: may === gan, cierre: x.f, alcance: 'Ejemplo inventado para probar el diseño. No hubo votación real ni participantes reales.'}; }
function hechosPP(x) {
 const hl = x.hl, hv = x.hv, st = hl != null ? [x.gl - hl, x.gv - hv] : null, L = eqN(x.l), Vn = eqN(x.v), fl = resumenForma(x.l, x.f), fv = resumenForma(x.v, x.f);
 const gan = x.gl > x.gv ? L : x.gl < x.gv ? Vn : null, ganHT = hl == null ? undefined : hl > hv ? L : hl < hv ? Vn : null;
 const H = [`${L} ${x.gl} - ${x.gv} ${Vn} · ${etapaTxt(x)} · ${new Date(x.f).toLocaleDateString('es-AR', {day: 'numeric', month: 'long', year: 'numeric'})}.`];
 if (hl != null) H.push(`Al descanso: ${hl} - ${hv}. Segundo tiempo: ${st[0]} - ${st[1]}.`);
 const M = [];
 if (hl != null) { if (gan && ganHT && ganHT !== gan) M.push(`${gan} dio vuelta el partido en el segundo tiempo: iba perdiendo al descanso.`);
  else if (gan && ganHT === gan) M.push(`${gan} ya ganaba al descanso y sostuvo la ventaja.`);
  else if (!gan && ganHT) M.push(`${ganHT} ganaba al descanso, pero el partido terminó empatado.`);
  else if (gan && ganHT === null) M.push(`El partido se definió en el segundo tiempo: al descanso iban ${hl} - ${hv}.`);
  const tot2 = st[0] + st[1], tot1 = hl + hv; if (tot1 + tot2) M.push(tot2 > tot1 ? `Hubo más goles en el segundo tiempo (${tot2}) que en el primero (${tot1}).` : tot2 < tot1 ? `Hubo más goles en el primer tiempo (${tot1}) que en el segundo (${tot2}).` : `Hubo la misma cantidad de goles en cada tiempo (${tot1}).`); }
 if (fl.n && fv.n) { const n = Math.min(fl.n, fv.n); M.push(`Forma previa (últimos ${n}): ${L} sumó ${fl.pts} puntos y ${Vn} ${fv.pts}.` + (fl.pts !== fv.pts ? ` Llegaba mejor ${fl.pts > fv.pts ? L : Vn}${gan ? (gan === (fl.pts > fv.pts ? L : Vn) ? ', y ganó.' : ', pero no ganó.') : ', y empataron.'}` : ''));}
 const valid = [['Partido finalizado', jugado(x)], ['Resultado cargado', x.gl != null], ['Resultado al descanso cargado', hl != null], ['Descanso coherente con el final (no hay más goles al descanso que al final)', hl == null || (hl <= x.gl && hv <= x.gv)]];
 return {H, M, st, fl, fv, valid, ok: valid.every(v => v[1])}; }
function guionPP(x, enc) {
 const L = eqN(x.l), Vn = eqN(x.v), F = hechosPP(x), o = enc.ops[enc.mayoria];
 return [`[${L} ${x.gl} - ${x.gv} ${Vn}]\n${L} y ${Vn} terminaron ${x.gl} a ${x.gv} en la Champions League (${etapaTxt(x).toLowerCase()}).`,
  `[Los números]\n${x.hl != null ? `Al descanso iban ${x.hl} a ${x.hv}. En el segundo tiempo, ${L} hizo ${F.st[0]} y ${Vn} hizo ${F.st[1]}.` : 'No tenemos el resultado del descanso.'}`,
  `[Cómo llegaban]\n${F.fl.n && F.fv.n ? `En sus últimos ${Math.min(F.fl.n, F.fv.n)} partidos, ${L} sumó ${F.fl.pts} puntos y ${Vn} sumó ${F.fv.pts}.` : 'No hay partidos previos suficientes en la base.'}`,
  `[La comunidad]\nEn una encuesta de ejemplo, ficticia, de ${enc.n} participantes, el ${o.pct}% eligió ${o.t === 'Empate' ? 'el empate' : o.t}. Es una percepción, no un dato del partido.`,
  `[Tu lectura]\n${PH}`, `[Conclusión]\n${PH}`].join('\n\n'); }
function borradorPP(x, guardarlo) {
 const enc = encuestaFicticia(x), dp = datosPartido(x);
 const p = {id: guardarlo ? uid() : 'pp-' + x.id, nombre: `Post-partido: ${dp.L.n} ${x.gl}-${x.gv} ${dp.V.n}`, creado: new Date().toISOString(), actualizado: new Date().toISOString(), formato: '9:16', tono: 'periodistico', objetivo: 45, plantilla: 'resumen',
  partido: dp, guion: guionPP(x, enc), encuesta: enc, borrador: {origen: 'postpartido', creado: new Date().toISOString(), estado: 'Borrador automático · pendiente de revisión'}, subt: true, narr: null, colA: '#4F8CFF', colB: '#F2C94C',
  escenas: [escena('portada'), escena('datos'), escena('racha'), escena('encuesta'), escena('texto'), escena('cierre')]};
 p.escenas[1].metricas = ['res', 'ht', 'st2', 'pts5'].filter(k => dp.metricas.some(m => m.k === k));
 repartirGuion(p, true); p.escenas.forEach(e => e.dur = clamp(Math.round((durLectura(e.texto) + 1.5) * 2) / 2, 5, 12)); p.escenas[3].dur = 8;
 p.escenas[4].titulo = 'Tu lectura'; p.escenas[5].titulo = 'Conclusión';
 return p; }
function escEncuesta(c, p, e, lt, k, b, u, tin, vert) {
 const q = p.encuesta, x = b.x; let y = b.y + 40 * u;
 c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 44 : 38) * u); c.textAlign = 'left'; wrap(c, e.titulo || 'La comunidad', b.w).slice(0, 2).forEach(l => { c.fillText(l, x, y); y += 48 * u; });
 if (!q) { c.font = F(600, 22 * u); c.fillStyle = '#8B95A5'; c.fillText('Este proyecto no tiene encuesta.', x, y + 30 * u); return; }
 c.font = F(600, (vert ? 26 : 22) * u); c.fillStyle = '#CBD5E1'; wrap(c, q.pregunta, b.w).slice(0, 2).forEach(l => { y += 6 * u; c.fillText(l, x, y + 20 * u); y += 30 * u; }); y += (vert ? 40 : 24) * u;
 const rowH = Math.min((vert ? 120 : 84) * u, (b.y + b.h - y - 50 * u) / q.ops.length);
 q.ops.forEach((o, i) => { const a = easeOut((lt - .3 - i * .2) / .9), ry = y + i * rowH, bh = rowH * .58, top = i === q.mayoria;
  c.fillStyle = '#1C222B'; rr(c, x, ry, b.w, bh, 8 * u); c.fill(); c.fillStyle = top ? 'rgba(245,158,11,.55)' : 'rgba(148,163,184,.28)'; rr(c, x, ry, Math.max(10 * u, b.w * o.pct / 100 * a), bh, 8 * u); c.fill();
  c.fillStyle = '#F8FAFC'; c.font = F(700, (vert ? 24 : 21) * u); c.textAlign = 'left'; c.fillText(o.t, x + 16 * u, ry + bh / 2 + 8 * u);
  c.textAlign = 'right'; c.font = FT(800, (vert ? 28 : 24) * u); c.fillText(`${Math.round(o.pct * a)}%`, x + b.w - 16 * u, ry + bh / 2 + 9 * u);
  c.font = F(500, 15 * u); c.fillStyle = '#8B95A5'; c.fillText(`${Math.round(o.votos * a)} de ${q.n}`, x + b.w - 16 * u, ry + bh + 18 * u); });
 c.textAlign = 'left'; c.font = F(600, 16 * u); c.fillStyle = '#FBBF24'; c.fillText(`${q.n} participantes ficticios · ejemplo de diseño`, x, y + rowH * q.ops.length + 26 * u); }

function vPost(arg) {
 const L = clFinalizados(); if (!L.length) return marco('postpartido', `<h1 class="cs-h1">Post-partido Champions</h1><p class="cs-sub">Todavía no hay partidos finalizados de Champions League en la base.</p>`);
 const x = (arg && L.find(m => m.id === +arg)) || L[0], F = hechosPP(x), enc = encuestaFicticia(x), p = borradorPP(x, false), dp = p.partido, Ln = dp.L.n, Vn = dp.V.n;
 let a = 0; const tl = p.escenas.map(e => { const t0 = a; a += e.dur; return [t0, a, e]; });
 const B = (cl, t) => `<span class="pp-b ${cl}">${t}</span>`;
 const ETP = [['Partido finalizado', 'real', 'Dato real'], ['Validación de datos', F.ok ? 'real' : 'warn', F.ok ? 'Consistente' : 'Revisar'], ['Cálculo estadístico', 'real', 'Cálculo propio'], ['Momentos, tarjetas y cambios', 'blk', 'Sin datos'], ['Informe preliminar', 'bor', 'Borrador'], ['Guion y storyboard', 'bor', 'Borrador'], ['Video', 'man', 'En el editor'], ['Revisión editorial', 'man', 'Humana'], ['Publicación', 'blk', 'Nunca automática']];
 const mets = dp.metricas.filter(m => ['res', 'ht', 'st2', 'gf5', 'gc5', 'pts5', 'vic5'].includes(m.k));
 return marco('postpartido', `<div class="pp">
 <div class="cs-ph"><div><span class="cs-k">AD Football Intelligence · motor compartido · prototipo</span><h1 class="cs-h1">Post-partido Champions</h1><p class="cs-sub">Al terminar un partido, el sistema arma un informe preliminar, un guion y un storyboard. Todo queda como borrador para revisar: nada se publica solo.</p></div>
  <label class="cs-lab">Partido<select id="pp-sel">${L.slice(0, 60).map(m => `<option value="${m.id}" ${m.id === x.id ? 'selected' : ''}>${h(fecha(m.f))} · ${h(eqN(m.l))} ${m.gl}-${m.gv} ${h(eqN(m.v))}</option>`).join('')}</select></label></div>
 <div class="pp-top">
  <section class="cs-box pp-match"><span class="cs-k">UEFA Champions League · ${h(etapaTxt(x))}</span>
   <div class="pp-sc"><b style="--c:${p.colA}">${h(dp.L.nl)}</b><strong>${x.gl} - ${x.gv}</strong><b style="--c:${p.colB}">${h(dp.V.nl)}</b></div>
   <small>${h(new Date(x.f).toLocaleString('es-AR', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}))}${x.hl != null ? ` · descanso ${x.hl}-${x.hv}` : ''}</small>
   <div>${B('real', 'Finalizado')} ${B('real', 'Datos reales · football-data.org')}</div></section>
  <section class="cs-box pp-flow"><span class="cs-k">Producción post-partido · qué hace el sistema y con qué datos</span>
   <ol>${ETP.map(([t, cl, s], i) => `<li class="${cl}"><i>${cl === 'real' ? I('check', 13) : cl === 'blk' ? I('x', 13) : i + 1}</i><b>${t}</b><small>${s}</small></li>`).join('')}</ol>
   <p class="cs-nota">Prototipo: hoy se dispara al abrir esta página, no automáticamente al terminar el partido. No hay tiempos medidos todavía.</p></section></div>
 <div class="pp-g3">
  <section class="cs-box"><div class="pp-h"><span class="cs-k">Resumen del partido</span>${B('real', 'Hechos registrados')}${B('calc', 'Métricas calculadas')}</div>
   <div class="pp-mets"><div class="pp-mh"><span style="--c:${p.colA}">${h(Ln)}</span><span style="--c:${p.colB}">${h(Vn)}</span></div>${mets.map(m => { const t = Math.abs(m.l) + Math.abs(m.v) || 1; return `<div class="pp-m"><span>${nf1(m.l)}</span><div><small>${h(m.n)}</small><i><em style="width:${Math.abs(m.l) / t * 100}%;background:${p.colA}"></em><em style="width:${Math.abs(m.v) / t * 100}%;background:${p.colB}"></em></i></div><span>${nf1(m.v)}</span></div>`; }).join('')}</div>
   <p class="cs-nota">Sin posesión, xG, remates ni pases: el plan gratuito no los trae. No se inventan.</p></section>
  <section class="cs-box"><div class="pp-h"><span class="cs-k">Informe preliminar</span>${B('bor', 'Borrador automático · revisar')}</div>
   <h3 class="pp-st">Hechos registrados</h3><ul class="pp-ul">${F.H.map(t => `<li>${h(t)}</li>`).join('')}</ul>
   <h3 class="pp-st">Lectura de los números</h3><ul class="pp-ul">${F.M.map(t => `<li>${h(t)}</li>`).join('') || '<li>Sin datos suficientes.</li>'}</ul>
   <h3 class="pp-st">Validación</h3><ul class="pp-ul ok">${F.valid.map(([t, ok]) => `<li class="${ok ? 'si' : 'no'}">${ok ? I('check', 13) : I('x', 13)} ${h(t)}</li>`).join('')}</ul>
   <h3 class="pp-st">Lo que no sabemos</h3><p class="cs-nota">Quién hizo los goles y en qué minuto, tarjetas, cambios y estadísticas de juego. Por eso el informe no saca conclusiones tácticas: esa parte la escribe el analista.</p></section>
  <section class="cs-box pp-enc"><div class="pp-h"><span class="cs-k">Encuesta de la comunidad</span>${B('fic', 'Ficticia · ejemplo')}</div>
   <p class="pp-q">${h(enc.pregunta)}</p>${enc.ops.map((o, i) => `<div class="pp-op ${i === enc.mayoria ? 'top' : ''}"><i style="width:${o.pct}%"></i><span>${h(o.t)}</span><b>${o.pct}%</b><small>${o.votos}</small></div>`).join('')}
   <dl class="pp-dl"><dt>Participantes</dt><dd>${enc.n} (inventados)</dd><dt>Fecha</dt><dd>${h(fecha(enc.cierre))} (simulada)</dd><dt>Alcance</dt><dd>${h(enc.alcance)}</dd></dl>
   <div class="pp-con"><b>Contraste con los datos</b><p>${enc.coincide ? `La opinión mayoritaria coincide con el resultado. Eso no prueba que fuera merecido: sin remates, xG ni ocasiones no se puede medir quién generó más.` : `La opinión mayoritaria no coincide con el resultado. Puede ser una percepción válida, pero para contrastarla harían falta remates, xG y ocasiones, que hoy no tenemos.`} Una encuesta voluntaria no representa a toda la afición.</p></div></section></div>
 <div class="pp-g3">
  <section class="cs-box pp-blk"><div class="pp-h"><span class="cs-k">Necesita datos de eventos</span>${B('blk', 'Bloqueado')}</div>
   <ul class="pp-ul">${['Distribución ofensiva por zonas', 'Evaluación de sustituciones', 'Tarjetas y su contexto', 'Momentos determinantes', 'Reconstrucción táctica 3D (categoría A o B)'].map(t => `<li>${I('lock', 13)} ${t}</li>`).join('')}</ul>
   <p class="cs-nota">football-data.org gratis solo trae resultado y descanso. Un proveedor de eventos o tracking tiene costo: necesita tu autorización antes de contratarlo.</p></section>
  <section class="cs-box"><div class="pp-h"><span class="cs-k">Aportes de analistas · AD Analyst Network</span></div>
   <p class="cs-sub">Todavía no hay aportes cargados para este partido. La red es una sola, compartida con AD Tactical.</p>
   <p class="cs-nota">No mostramos nombres ni citas de ejemplo: un aporte inventado se confundiría con uno real.</p><a class="cs-btn" href="#tactical-red">Ir a la red de analistas ${I('arrowr', 14)}</a></section>
  <section class="cs-box"><div class="pp-h"><span class="cs-k">Origen de la información</span></div>
   <ul class="pp-leg">${[['real', 'Hechos registrados', 'Resultado, descanso, fecha. football-data.org.'], ['calc', 'Métricas calculadas', 'Forma previa, goles por tiempo. Cálculo AnalyticData.'], ['fic', 'Opinión colectiva', 'En este prototipo, ficticia y rotulada.'], ['aut', 'Interpretación', 'La escribe el analista. El sistema deja el lugar marcado.'], ['sim', 'Simulación', 'Pizarra ilustrativa, categoría C. No se usa acá.']].map(([c, t, d]) => `<li>${B(c, t)}<span>${d}</span></li>`).join('')}</ul></section></div>
 <div class="pp-g2">
  <section class="cs-box"><div class="pp-h"><span class="cs-k">Guion generado</span>${B('bor', 'Borrador')}</div>
   <ol class="pp-gu">${tl.map(([t0, t1, e]) => `<li><code>${mmss0(t0)}–${mmss0(t1)}</code><div><b>${h(e.titulo || TIPOS[e.tipo][0])}</b><span>${e.texto ? h(e.texto) : '<em>Pendiente: lo escribe el analista.</em>'}</span></div></li>`).join('')}</ol></section>
  <section class="cs-box"><div class="pp-h"><span class="cs-k">Storyboard · ${p.escenas.length} escenas · ${mmss0(total(p))}</span></div>
   <div class="pp-sb">${p.escenas.map((e, i) => `<figure><canvas class="pp-th" data-i="${i}" width="180" height="320"></canvas><figcaption>${i + 1}. ${h(TIPOS[e.tipo][0])}</figcaption></figure>`).join('')}</div>
   <div class="cs-row"><button class="cs-btn pri" data-cs="ppcrear" data-id="${x.id}">${I('film', 16)} Abrir como borrador en el editor</button></div>
   <p class="cs-nota">Se guarda como proyecto en este navegador, marcado como borrador. Exportar o publicar siempre lo decidís vos.</p></section></div>
 </div>`, true); }
function pintarPP() { const cvs = $$q('canvas.pp-th'); if (!cvs.length) return; const sel = $q('#pp-sel'); const x = sel && S.byId.get(+sel.value); if (!x) return; const p = borradorPP(x, false);
 let a = 0; const t0 = p.escenas.map(e => { const t = a; a += e.dur; return t; });
 cvs.forEach(cv => { const i = +cv.dataset.i, e = p.escenas[i], c = cv.getContext('2d'); c.save(); c.scale(cv.width / 720, cv.height / 1280); dibujar(c, p, t0[i] + Math.min(e.dur - .1, 3.2), 720, 1280); c.restore(); }); }


/* ---------- dictado del guion (capacidad dictation de la plataforma: el texto llega, el audio no) ---------- */
const DIC = {ns: null, st: 'idle', msg: ''};
const DIC_MSG = {not_granted: 'El dictado está desactivado para esta página (se cambia en el menú Permisos).', unavailable: 'El dictado no está disponible en este navegador o cuenta. Podés escribir.', rate_limited: 'El dictado está ocupado. Probá de nuevo en un momento.', upstream_error: 'Falló el micrófono o el servicio de dictado.', dismissed: '', time_limit: 'Se cortó el dictado después de 60 minutos.'};
function pintarDictado() { [['#cs-dic', '#cs-dicp', '#cs-gt'], ['#cs-dic2', '#cs-dicp2', '#cs-ped']].forEach(([bi, mi, ti]) => { const b = $q(bi), m = $q(mi); if (!b) return; b.hidden = !DIC.ns; const on = DIC.st !== 'idle' && (DIC.target || '#cs-gt') === ti; b.classList.toggle('rec', on); b.innerHTML = `${I('mic', 15)} ${on ? 'Detener dictado' : 'Dictar'}`; b.setAttribute('aria-pressed', on); if (m && !on && (DIC.target || '#cs-gt') === ti) m.textContent = DIC.msg; }); }
try { if (window.claude?.use) window.claude.use('dictation').then(d => { if (!d) return; DIC.ns = d;
 d.onState(({state, reason}) => { DIC.st = state; if (state === 'listening') DIC.msg = ''; if (reason && DIC_MSG[reason] != null) DIC.msg = DIC_MSG[reason]; if (reason === 'unavailable') DIC.ns = null; pintarDictado(); });
 d.onPartial(({text}) => { const m = $q(DIC.target === '#cs-ped' ? '#cs-dicp2' : '#cs-dicp'); if (m && DIC.st !== 'idle') m.textContent = text ? '… ' + text : 'Escuchando…'; });
 d.onFinal(({text}) => { if (DIC.target === '#cs-ped') { const tp2 = $q('#cs-ped'); if (!tp2 || !text) return; tp2.value = tp2.value.trim() ? tp2.value + text : text.trimStart(); tp2.dispatchEvent(new Event('input', {bubbles: true})); return; } const p = proy(), ta = $q('#cs-gt'); if (!p || !text) return; const base = ta ? ta.value : p.guion; const v = base.trim() ? base + text : text.trimStart(); if (ta) { ta.value = v; ta.dispatchEvent(new Event('input', {bubbles: true})); } else { commit(p, 'guion'); p.guion = v; guardar(); } });
 pintarDictado(); }).catch(() => {}); } catch (e) {}

/* ---------- subtítulos .srt: mismos cortes y tiempos que los subtítulos dibujados en el video ---------- */
function srtTiempo(s) { const ms = Math.round(s * 1000), hh = Math.floor(ms / 3600000), mm = Math.floor(ms / 60000) % 60, ss = Math.floor(ms / 1000) % 60; return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; }
function subtitulosSRT(p) { const out = []; let a = 0, n = 0;
 for (const e of p.escenas) { const W8 = (e.texto || '').split(/\s+/).filter(Boolean); if (W8.length) { const k = Math.max(1, Math.ceil(W8.length / 7)), per = Math.ceil(W8.length / k), d = e.dur / k;
   for (let i = 0; i < k; i++) { const frase = W8.slice(i * per, i * per + per).join(' '); if (frase) out.push(`${++n}\n${srtTiempo(a + i * d)} --> ${srtTiempo(a + (i + 1) * d - .04)}\n${frase}\n`); } }
  a += e.dur; }
 return out.join('\n'); }
async function descargarSRT(p) { const txt = subtitulosSRT(p); if (!txt) { aviso('No hay texto en las escenas: escribí el guion y dividilo en escenas.'); return; }
 const fname = (p.nombre || 'video').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) + '.srt'; let dl = null; try { dl = window.claude?.use ? await window.claude.use('downloads') : null; } catch (e) {}
 if (dl) { try { await dl.save({filename: fname, data: new Blob([txt], {type: 'application/x-subrip'})}); aviso('Subtítulos guardados.'); } catch (err) { aviso(err?.code === 'declined' ? 'No se guardaron los subtítulos.' : 'No se pudieron guardar los subtítulos desde acá.'); } return; }
 const u = document.createElement('a'); u.href = URL.createObjectURL(new Blob([txt], {type: 'application/x-subrip'})); u.download = fname; document.body.appendChild(u); u.click(); u.remove(); }


/* ---------- logo propio del canal (punto 23): se guarda achicado en este navegador ---------- */
const LOGO = {src: null, img: null};
function logoImg() { const src = ST.marca.logo; if (!src) return null; if (LOGO.src !== src) { LOGO.src = src; LOGO.img = new Image(); LOGO.img.onload = () => { try { frame(); pintarMarca(); } catch (e) {} }; LOGO.img.src = src; } return LOGO.img.complete && LOGO.img.naturalWidth ? LOGO.img : null; }
function dibLogo(c, img, x, y, s) { const r = img.naturalWidth / img.naturalHeight, w = r >= 1 ? s : s * r, hh = r >= 1 ? s / r : s; c.save(); rr(c, x, y, s, s, s * .18); c.clip(); c.drawImage(img, x + (s - w) / 2, y + (s - hh) / 2, w, hh); c.restore(); }
async function subirLogo(file) { if (!file) return; if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { aviso('Usá un PNG, JPG o WEBP.'); return; } if (file.size > 5 * 1048576) { aviso('El logo pesa más de 5 MB.'); return; }
 try { const url = URL.createObjectURL(file), img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; }); const k = Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k)); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
  ST.marca.logo = cv.toDataURL('image/png'); guardarYa(); if (errGuardar) { ST.marca.logo = null; guardarYa(); aviso('No entra en el almacenamiento del navegador. Probá con un logo más simple.'); return; } render(); aviso('Logo guardado.'); }
 catch (e) { aviso('No se pudo leer esa imagen.'); } }
function escIntro(c, p, e, lt, k, b, u, tin, vert) { const W = b.x * 2 + b.w, cx = W / 2, cy = b.y + b.h * .42, acc = ST.marca.color || '#22C55E', lg = logoImg(), a = easeOut(lt / .7), s = (vert ? 200 : 150) * u * (.85 + .15 * a);
 c.save(); c.globalAlpha *= a; if (lg) dibLogo(c, lg, cx - s / 2, cy - s / 2 - 40 * u, s); else { c.fillStyle = acc; rr(c, cx - 6 * u, cy - s / 2 - 10 * u, 12 * u, s * .7, 3 * u); c.fill(); }
 const b2 = easeOut((lt - .35) / .6); c.globalAlpha = b2; c.textAlign = 'center'; c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 56 : 50) * u); c.fillText(ST.marca.nombre || 'Mi canal', cx, cy + s / 2 + 30 * u - (1 - b2) * 14 * u);
 c.fillStyle = acc; c.fillRect(cx - 60 * u * b2, cy + s / 2 + 52 * u, 120 * u * b2, 3 * u); c.fillStyle = '#8B95A5'; c.font = F(600, 22 * u); c.fillText(ST.marca.usuario || '', cx, cy + s / 2 + 90 * u); c.restore(); }

/* ---------- P1 del informe X01 (aprobadas por FAVIO, 3-dic): conceptos tácticos, guion por actos, tarjetas de dato, doble exportación y escena desde Tactical ---------- */
/* capas de la pizarra: líneas por altura media, carriles, polígono, distancias (escala 105×68) y foco. Siempre simulación ilustrativa. */
const etiq = (z, t, j) => (z.nombres?.[t]?.[j] || null) ?? ((z[t === 'a' ? 'fa' : 'fb'] && (NUM[z[t === 'a' ? 'fa' : 'fb']] || [])[j]) ?? j + 1);
function gruposLinea(f, n) { if (n !== 11 || !FORM[f]) return []; const G = []; let i = 1; f.split('-').map(Number).forEach(k => { G.push(Array.from({length: k}, (_, j) => i + j)); i += k; }); return G; }
const metros = (q, r) => Math.hypot((q[0] - r[0]) * 105, (q[1] - r[1]) * 68);
function casco(P) { const L = P.map((q, i) => [q[0], q[1], i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (L.length < 3) return L; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
 for (const q of L) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (const q of L.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } return lo.slice(0, -1).concat(up.slice(0, -1)); }
function capasPizarra(c, z, cur, K, u, lt) { const C = z.capas; if (!C) return; const off = C.off || {}, a = easeOut((lt - .5) / .8); if (a <= 0) return; c.save(); c.globalAlpha *= a; c.lineWidth = 2 * u;
 if (C.carriles && !off.carriles) { c.setLineDash([4 * u, 8 * u]); c.strokeStyle = 'rgba(255,255,255,.32)'; [.2, .37, .63, .8].forEach(y => { const [x1, y1] = K.P(0, y), [x2, y2] = K.P(1, y); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); });
  c.setLineDash([]); c.font = F(700, 12 * u); c.fillStyle = 'rgba(255,255,255,.55)'; c.textAlign = 'center'; [[.1, 'Banda'], [.285, 'Medio espacio'], [.5, 'Centro'], [.715, 'Medio espacio'], [.9, 'Banda']].forEach(([y, t]) => { const [px, py] = K.P(.985, y); c.fillText(t, px, py + 4 * u); }); }
 const eq = C.lineas === 'b' ? 'b' : C.lineas ? 'a' : null;
 if (eq && !off.lineas) { const G = gruposLinea(z[eq === 'a' ? 'fa' : 'fb'], cur[eq].length), col = eq === 'a' ? '#4F8CFF' : '#F2C94C', xs = G.map(g => g.reduce((s, j) => s + cur[eq][j][0], 0) / g.length);
  c.strokeStyle = hexA(col, .85); c.setLineDash([10 * u, 6 * u]); xs.forEach(x => { const [x1, y1] = K.P(x, .02), [x2, y2] = K.P(x, .98); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }); c.setLineDash([]);
  c.font = F(800, 15 * u); c.textAlign = 'center'; for (let i = 0; i + 1 < xs.length; i++) { const m = Math.abs(xs[i + 1] - xs[i]) * 105, [px, py] = K.P((xs[i] + xs[i + 1]) / 2, .5), t = `${Math.round(m)} m`, tw = c.measureText(t).width + 14 * u; c.fillStyle = 'rgba(13,17,23,.85)'; rr(c, px - tw / 2, py - 13 * u, tw, 24 * u, 5 * u); c.fill(); c.fillStyle = col; c.fillText(t, px, py + 5 * u); } }
 if (C.poligono?.length >= 3 && !off.poligono) { const P = C.poligono.filter(j => cur.a[j]).map(j => cur.a[j]); if (P.length >= 3) { const H = casco(P); c.beginPath(); H.forEach((q, i) => { const [px, py] = K.P(q[0], q[1]); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.closePath(); c.fillStyle = 'rgba(34,197,94,.16)'; c.fill(); c.strokeStyle = 'rgba(34,197,94,.9)'; c.stroke(); } }
 if (C.distancias?.length && !off.distancias) { c.font = F(800, 14 * u); c.textAlign = 'center'; C.distancias.forEach(([i, j]) => { const q = cur.a[i], r = cur.a[j]; if (!q || !r) return; const [x1, y1] = K.P(...q), [x2, y2] = K.P(...r); c.strokeStyle = '#F8FAFC'; c.setLineDash([2 * u, 4 * u]); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
  const t = `${Math.round(metros(q, r))} m`, tw = c.measureText(t).width + 12 * u, mx = (x1 + x2) / 2, my = (y1 + y2) / 2; c.fillStyle = 'rgba(13,17,23,.9)'; rr(c, mx - tw / 2, my - 11 * u, tw, 22 * u, 5 * u); c.fill(); c.fillStyle = '#F8FAFC'; c.fillText(t, mx, my + 5 * u); }); }
 c.restore(); }
const enFoco = (z, t, j) => { const F2 = z.capas?.foco; if (!F2?.length || z.capas.off?.foco) return true; return F2.includes(t === 'a' ? j : 11 + j); };

/* conceptos tácticos de ejemplo: posiciones ilustrativas armadas a mano, no de un partido */
const CONCEPTOS = {
 'entre-lineas': {n: 'Espacios entre líneas', d: 'El 10 recibe entre el mediocampo y la defensa rival.', preg: ['¿Qué son los espacios entre líneas y por qué valen tanto?', '¿Cómo se recibe entre líneas sin perder la pelota?', '¿Por qué un bloque rival deja espacio entre sus líneas?'],
  piz() { const z = jugadaBase('base', '4-3-3', '4-4-2'), A0 = z.kf[0].a, B0 = z.kf[0].b, A1 = A0.map(([x, y], i) => i === 7 ? [.72, .42] : i === 9 ? [x + .12, y] : i === 6 ? [x + .04, y] : [x + .02, y]);
   return Object.assign(z, {kf: [{a: A0, b: B0, ball: [A0[6][0] + .015, A0[6][1]]}, {a: A1, b: B0.map(([x, y], i) => i >= 5 && i <= 8 ? [x + .01, y] : [x, y]), ball: [A1[7][0] - .015, A1[7][1]]}], dest: 10, rotulo: '10 · recibe entre líneas', zona: {x0: .67, y0: .25, x1: .79, y1: .75}, capas: {lineas: 'b', foco: [7, 6], off: {}}}); }},
 'carriles': {n: 'Carriles y medios espacios', d: 'Cinco carriles ocupados para estirar al rival.', preg: ['¿Qué son los cinco carriles y por qué se ocupan todos?', '¿Qué es el medio espacio y quién lo ataca?', '¿Cómo se estira a una defensa de cuatro?'],
  piz() { const z = jugadaBase('base', '4-3-3', '4-4-2'), A0 = z.kf[0].a, B0 = z.kf[0].b, A1 = A0.map(([x, y], i) => ({5: [.64, .7], 7: [.64, .3], 8: [.72, .93], 9: [.76, .5], 10: [.72, .07]})[i] || [x + .04, y]);
   return Object.assign(z, {kf: [{a: A0, b: B0, ball: [A0[6][0] + .015, A0[6][1]]}, {a: A1, b: B0.map(([x, y], i) => i >= 1 ? [x, .5 + (y - .5) * .88] : [x, y]), ball: [A1[6][0] + .06, A1[6][1]]}], dest: 8, rotulo: '8 · en el medio espacio', zona: null, capas: {carriles: true, foco: [5, 7, 8, 9, 10], off: {}}}); }},
 'presion-alta': {n: 'Presión alta coordinada', d: 'Cuatro jugadores cierran la salida del rival y lo empujan a la banda.', preg: ['¿Cómo se presiona alto sin dejar espacios atrás?', '¿Por qué la presión alta empuja al rival hacia la banda?', '¿Cuántos jugadores hacen falta para presionar arriba?'],
  piz() { const z = jugadaBase('presion', '4-3-3', '4-4-2'); return Object.assign(z, {capas: {poligono: [5, 7, 8, 9], distancias: [[9, 8]], foco: [5, 7, 8, 9], off: {}}}); }},
 'box': {n: 'El cuadrado en el medio', d: 'Dos volantes y dos mediapuntas forman un cuadrado para tener superioridad.', preg: ['¿Qué es el cuadrado en el mediocampo y para qué sirve?', '¿Cómo se gana superioridad numérica por dentro?', '¿Por qué los extremos se cierran para formar un cuadrado?'],
  piz() { const z = jugadaBase('base', '4-2-3-1', '4-4-2'), A0 = z.kf[0].a, B0 = z.kf[0].b, A1 = A0.map(([x, y], i) => ({7: [.56, .63], 9: [.56, .37], 1: [.4, .93], 4: [.4, .07]})[i] || [x + .02, y]);
   return Object.assign(z, {kf: [{a: A0, b: B0, ball: [A0[5][0] + .015, A0[5][1]]}, {a: A1, b: B0.map(([x, y], i) => i >= 5 && i <= 8 ? [x, .5 + (y - .5) * .85] : [x, y]), ball: [A1[6][0] + .015, A1[6][1]]}], dest: 5, rotulo: 'Cuadrado: 5, 8, 7 y 11', zona: null, capas: {poligono: [5, 6, 7, 9], distancias: [[5, 9]], foco: [5, 6, 7, 9], off: {}}}); }}};
const jugadaBase = jugada; jugada = (t, fa, fb) => CONCEPTOS[t] ? CONCEPTOS[t].piz() : jugadaBase(t, fa, fb);

/* guion por actos: pregunta → problema → ejemplo → por qué funciona → conclusión */
const ACTOS = [['Pregunta', 'La pregunta que responde el video, en una frase.'], ['Problema', 'Qué pasa en la cancha y por qué cuesta resolverlo.'], ['Ejemplo', 'La jugada o el partido que lo muestra. Citá los datos que se ven en pantalla.'], ['Por qué funciona', 'Tu lectura: qué gana el equipo con esa idea.'], ['Conclusión', 'La idea para llevarse y una pregunta para los comentarios.']];
const guionActos = () => ACTOS.map(([t]) => `[${t}]\n${PH}`).join('\n\n');
/* X04 H4 · guion en 7 pasos (criterio táctico §6). Los proyectos guardados con los 5 actos siguen valiendo: sus títulos cuentan como alias. */
const PASOS = [['Gancho-pregunta', 'Una pregunta concreta y honesta que el video responde.', ['gancho-pregunta', 'gancho', 'pregunta']],
 ['Contexto', 'Partido, momento, técnico y sistema de partida.', ['contexto', 'problema']],
 ['Mecanismo', 'Cómo funciona, en la pizarra, solo con los jugadores que importan.', ['mecanismo', 'por qué funciona']],
 ['Evidencia', 'El dato con fuente y muestra, y uno o dos ejemplos del patrón.', ['evidencia', 'ejemplo', 'otro ejemplo']],
 ['Contraejemplo o matiz', 'Cuándo no funciona.', ['contraejemplo o matiz', 'contraejemplo', 'matiz']],
 ['Alternativa', 'Qué se podría hacer distinto. Si es un escenario inventado, se rotula Ilustrativo.', ['alternativa']],
 ['Conclusión propia', 'Tu opinión, firmada.', ['conclusión propia', 'conclusión', 'mi conclusión']]];
const normT = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const pasoDe = t => { const n = normT(t); return n ? PASOS.findIndex(x => x[2].some(a => normT(a) === n)) : -1; };
const pasosPara = s => s <= 45 ? [0, 2, 6] : s <= 90 ? [0, 2, 3, 6] : [0, 1, 2, 3, 4, 5, 6];
const DUR_PASOS = s => s <= 45 ? 'corto de 30 s: pasos 1, 3 y 7' : s <= 90 ? 'de 1 minuto: pasos 1, 3, 4 y 7' : s <= 300 ? 'de 3 a 5 minutos: los 7 pasos con un ejemplo' : 'largo: los 7 pasos con varios ejemplos';
const guionPasos = s => { const L = []; pasosPara(s).forEach(i => { L.push(`[${PASOS[i][0]}]\n${PH}`); if (i === 3 && s > 300) L.push(`[Otro ejemplo]\n${PH}`); }); return L.join('\n\n'); };
function insertarPasos(p) { const idx = pasosPara(p.objetivo);
 if (!p.guion.replace(/\[[^\]]*\]/g, '').trim()) { const tiene = partirGuion(p.guion).map(b => pasoDe(b.titulo)); if (idx.every(i => tiene.includes(i))) return 0; p.guion = guionPasos(p.objetivo); return idx.length; }
 const B = p.guion.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => { const m = b.match(/^\[([^\]]{1,60})\]/); return {raw: b, k: m ? pasoDe(m[1]) : -1, cierre: !!m && normT(m[1]) === 'cierre'}; });
 const falta = idx.filter(i => !B.some(b => b.k === i));
 falta.forEach(i => { let at = -1; B.forEach((b, j) => { if (b.k >= 0 && b.k < i) at = j + 1; }); if (at < 0) { const j = B.findIndex(b => b.k > i); at = j >= 0 ? j : B.length; } if (at === B.length && B.length && B[B.length - 1].cierre) at--; B.splice(at, 0, {raw: `[${PASOS[i][0]}]\n${PH}`, k: i}); });
 if (falta.length) p.guion = B.map(b => b.raw).join('\n\n'); return falta.length; }
const usaActos = p => partirGuion(p.guion).some(b => ['problema', 'ejemplo', 'por que funciona', 'pregunta'].includes(normT(b.titulo)));

/* X04 H2 · marcador de afirmaciones: cada frase es dato (con fuente y muestra), opinión, simulación o cifra sin respaldo */
const SIM_RE = /simulaci|ilustrativ|imaginemos|supongamos|si hubiera|y si\b|hipot[eé]tic|escenario alternativo/i;
function cifrasDe(txt) { const G = txt.replace(/\[[^\]]*\]/g, ' '), out = []; for (const m of G.matchAll(/(?<![\p{L}\d])(\d+(?:[.,]\d+)?)\s*(%?)/gu)) { const n = m[1]; if (/^(19|20)\d\d$/.test(n)) continue; if (+n <= 99 && !m[2] && /(?:\b(?:el|al|del|la|número|numero|dorsal|camiseta)\s+)$/i.test(G.slice(Math.max(0, m.index - 12), m.index))) continue; out.push(n); } return out; }
function setCifras(vals) { const ok = new Set(); vals.forEach(v => { if (v == null || v === '') return; const n = +String(v).replace(',', '.'); if (isNaN(n)) return; [n, Math.round(n), +n.toFixed(1), +n.toFixed(2)].forEach(x => { ok.add(String(x)); ok.add(String(x).replace('.', ',')); }); [n.toFixed(1), n.toFixed(2)].forEach(x => { ok.add(x); ok.add(x.replace('.', ',')); }); }); return ok; }
function fuenteCifra(p, n) { const has = S2 => S2.has(n) || S2.has(n.replace(',', '.')), d = p.partido;
 for (const e of p.escenas || []) if (e.tipo === 'tarjeta' && e.tj?.k === 'manual' && e.tj.fuente && has(setCifras([e.tj.valor, e.tj.compValor]))) return {fuente: e.tj.fuente.trim(), variante: (e.tj.variante || e.tj.etiqueta || 'Dato del creador').trim(), origen: e.tj.origen_dato || origenDeTexto(e.tj.variante || e.tj.etiqueta) || 'medido', muestra: (e.tj.muestra || '').trim() || 'sin muestra indicada'};
 if (p.encuesta && has(setCifras([p.encuesta.n, ...p.encuesta.ops.flatMap(o => [o.pct, o.votos])]))) return {fuente: p.encuesta.etiqueta || ENC_ROT, variante: 'Porcentaje de respuestas', origen: 'ilustrativo', muestra: `${p.encuesta.n} respuestas voluntarias`};
 if (d) { const oP = d.fuente === 'real' ? 'medido' : 'ilustrativo', fu = d.fuente === 'real' ? 'football-data.org (plan gratuito) · cálculo AnalyticData' : 'Datos ficticios de demostración', fe = d.fecha ? new Date(d.fecha).toLocaleDateString('es-AR', {day: 'numeric', month: 'short', year: 'numeric'}) : '', partido = `${d.L.n} ${d.gl ?? ''}${d.jugado ? '-' + d.gv : ''} ${d.V.n} · ${d.comp || ''}${fe ? ' · ' + fe : ''}`.replace(/\s+/g, ' ');
  if (d.jugado && has(setCifras([d.gl, d.gv]))) return {fuente: fu, variante: 'Resultado final', origen: oP, muestra: partido};
  for (const m of d.metricas || []) if (has(setCifras([m.l, m.v, m.l + m.v, Math.abs(m.l - m.v)]))) { const u = /últimos (\d+)/.exec(m.n); return {fuente: fu, variante: m.n, origen: d.fuente === 'real' ? origenDeTexto(m.n) || 'medido' : 'ilustrativo', muestra: u ? `Últimos ${u[1]} partidos de cada equipo antes de este` : partido}; }
  if (d.forma && has(setCifras(['l', 'v'].flatMap(k => ['V', 'E', 'D'].map(r => d.forma[k].filter(x => x === r).length)).concat(5)))) return {fuente: fu, variante: 'Forma: victorias, empates y derrotas', origen: oP, muestra: 'Últimos 5 partidos de cada equipo antes de este'};
  if (d.jornada && has(setCifras([d.jornada]))) return {fuente: fu, variante: 'Jornada', origen: oP, muestra: partido}; }
 return null; }
const escenasGuion = p => p.escenas.filter(e => !e.bloqueada && e.tipo !== 'intro');
const escIlustrativa = e => !!e && e.tipo === 'pizarra' && !/no tracking/i.test(e.piz?.fuente || '');
function afirmaciones(p) { const L = escenasGuion(p), out = [];
 partirGuion(p.guion).forEach((b, i) => { if (!b.texto || b.texto.includes(PH)) return; const sim = escIlustrativa(L[i]);
  b.texto.split(/(?<=[.!?…])\s+/).map(s => s.trim()).filter(Boolean).forEach(s => { const c = cifrasDe(s), F2 = c.map(n => [n, fuenteCifra(p, n)]), sin = F2.filter(x => !x[1]).map(x => x[0]);
   out.push(sin.length ? {s, r: 'sin', parte: b.titulo, sin} : c.length ? {s, r: 'dato', parte: b.titulo, fuentes: [...new Map(F2.map(([, f]) => [f.fuente + '|' + f.variante + '|' + f.muestra, f])).values()]} : SIM_RE.test(s) || (sim && pasoDe(b.titulo) !== 6) ? {s, r: 'sim', parte: b.titulo} : {s, r: (k => ({hecho: 'hecho', hipotesis: 'hipotesis', recomendacion: 'recomendacion'})[k] || 'opinion')(rotuloTexto(p, s)), parte: b.titulo}); }); });
 return out; }
const AF_TXT = {dato: ['Estadística', 'ok'], opinion: ['Interpretación', 'op'], sim: ['Ilustrativo', 'sim'], sin: ['Sin datos', 'warn'], hecho: ['Hecho', 'hecho'], hipotesis: ['Hipótesis', 'hipo'], recomendacion: ['Recomendación', 'reco']};
function htmlAfirmaciones(p, abierto) { const A = afirmaciones(p); if (!A.length) return ''; const n = k => A.filter(a => a.r === k).length;
 return `<details class="af"${abierto ? ' open' : ''}><summary>Afirmaciones del guion: ${n('dato')} estadística · ${n('hecho')} hecho · ${n('opinion')} interpretación${n('hipotesis') ? ` · ${n('hipotesis')} hipótesis` : ''}${n('recomendacion') ? ` · ${n('recomendacion')} recomendación` : ''} · ${n('sim')} ilustrativo${n('sin') ? ` · <b>${n('sin')} sin respaldo</b>` : ''}</summary>
 <ol class="af-l">${A.slice(0, 40).map(a => `<li><em class="ac-e ${AF_TXT[a.r][1]}">${AF_TXT[a.r][0]}</em><span>${h(a.s)}${a.r === 'dato' ? a.fuentes.map(f => `<small>Origen: ${h(etiqEje('origen', f.origen || 'medido'))} · Fuente: ${h(f.fuente)} · Variante: ${h(f.variante)} · Muestra: ${h(f.muestra)}</small>`).join('') : a.r === 'sin' ? `<small>${h(a.sin.join(', '))} no está en los datos cargados. Citá la fuente o cargala en una tarjeta de dato.</small>` : a.r === 'sim' ? '<small>Escena o frase ilustrativa: en el video se rotula Ilustrativo.</small>' : ''}</span></li>`).join('')}</ol>${A.length > 40 ? `<p class="cs-nota">Se muestran 40 de ${A.length} frases.</p>` : ''}</details>`; }

/* X04 H4 · título honesto: el título no puede prometer lo que el guion no cumple */
const PROMESA_RE = /(?<![\p{L}])(grav[ií]sim\w*|grave|desastr\w*|hist[oó]ric[oa]|humillaci[oó]n|humill\w+|paliza|robo|esc[aá]ndalo|verg[uü]enza|el mejor|la mejor|el peor|la peor|nunca|siempre|imparable|destroz\w+|aplast\w+|domin[oó]|fue superior|merecid[oa]|injust[oa]|catastr\w+|fracaso)(?![\p{L}])/iu;
function tituloDe(p) { const pt = p.escenas.find(e => e.tipo === 'portada'); return ((pt && pt.titulo) || p.nombre || '').trim(); }
function tituloHonesto(p) { const t = tituloDe(p), out = []; if (!t || !p.guion.replace(/\[[^\]]*\]/g, '').trim()) return out; const A = afirmaciones(p);
 const m = t.match(PROMESA_RE), ev = A.filter(a => pasoDe(a.parte) === 3); if (m && !(ev.length ? ev : A).some(a => a.r === 'dato')) out.push(`El título promete «${m[1]}» y ninguna frase del guion lo respalda con un dato. Sumá el dato con su fuente o bajá el tono del título.`);
 const sin = cifrasDe(t).filter(n => !fuenteCifra(p, n)); if (sin.length) out.push(`El título usa ${sin.join(', ')}, que no está en los datos cargados.`);
 contradicciones(Object.assign({}, p, {guion: t})).forEach(c => out.push('El título contradice el resultado: ' + c));
 if (/\?/.test(t)) { const B = partirGuion(p.guion), c = B.find(b => pasoDe(b.titulo) === 6); if (B.length > 1 && (!c || !c.texto || c.texto.includes(PH))) out.push('El título hace una pregunta y el guion todavía no la responde: completá la conclusión propia.'); }
 return out; }
/* O123 · escala única de rótulos (docs/investigacion/knowledge_bank/rotulos.json v1, publicada como data/rotulos.json). Dos ejes: AFIRMACIÓN (frase) y ORIGEN (número o dibujo).
   Campos por escena: e.afirmacion y e.origen (vacío = se deduce). Compatibilidad H17: e.rotulo viejo se lee así: simulacion → origen ilustrativo; el resto → afirmación del mismo nombre. */
const ESCALA = {afirmacion: {hecho: ['Hecho', 'Fact', '#38BDF8'], estadistica: ['Estadística', 'Statistic', '#22C55E'], interpretacion: ['Interpretación', 'Interpretation', '#A78BFA'], hipotesis: ['Hipótesis', 'Hypothesis', '#F472B6'], recomendacion: ['Recomendación', 'Recommendation', '#F59E0B']},
 origen: {medido: ['Medido', 'Measured', '#22C55E'], aproximado: ['Aproximado', 'Approximate', '#EAB308'], modelo: ['Modelo', 'Model', '#06B6D4'], ilustrativo: ['Ilustrativo', 'Illustrative', '#FBBF24'], sin_datos: ['Sin datos', 'No data', '#94A3B8']}};
let ESCALA_V = 'interna';
fetch('data/rotulos.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(d => { if (!d) return; ['afirmacion', 'origen'].forEach(k => (d[k] || []).forEach(x => { if (x?.id && x.es) ESCALA[k][x.id] = [String(x.es), String(x.en || x.es), (ESCALA[k][x.id] || [])[2] || '#94A3B8']; })); ESCALA_V = d.version || ESCALA_V; }).catch(() => {});
const ROT_VIEJO = {hecho: ['hecho', null], estadistica: ['estadistica', null], interpretacion: ['interpretacion', null], hipotesis: ['hipotesis', null], recomendacion: ['recomendacion', null], simulacion: [null, 'ilustrativo']};
const RECO_RE = /\b(deber[ií]a\w*|tendr[ií]a\w* que|hay que|conviene|recomiendo|recomendar\w*|lo ideal ser[ií]a|tiene que)\b/i, HIPO_RE = /\b(quiz[aá]s?|tal vez|puede que|podr[ií]a|probablemente|supongo|hip[oó]tesis|a lo mejor|seguramente)\b/i, HECHO_RE = /\b(termin[oó]|gan[oó]|perdi[oó]|empat[oó]|marc[oó]|convirti[oó]|anot[oó]|expuls\w+|sali[oó]|entr[oó]|el gol|un gol|al minuto|en el minuto)\b/i;
const origenDeTexto = t => /modelo|\bxg\b|\belo\b|poisson|probabilidad|esperad/i.test(t || '') ? 'modelo' : /aprox|estimad/i.test(t || '') ? 'aproximado' : null;
function rotuloTexto(p, txt) { const c = cifrasDe(txt); if (c.length && c.every(n => fuenteCifra(p, n))) return 'estadistica'; if (RECO_RE.test(txt)) return 'recomendacion'; if (HIPO_RE.test(txt) || SIM_RE.test(txt)) return 'hipotesis'; if (!c.length && HECHO_RE.test(txt)) return 'hecho'; return 'interpretacion'; }
function origenTexto(p, txt) { const c = cifrasDe(txt), F2 = c.map(n => fuenteCifra(p, n)).filter(Boolean); if (F2.length && F2.length === c.length) { const o = F2.map(f => f.origen || 'medido'); return o.includes('modelo') ? 'modelo' : o.includes('aproximado') ? 'aproximado' : 'medido'; } if (c.length) return 'sin_datos'; return SIM_RE.test(txt) ? 'ilustrativo' : null; }
const sinEje = e => !e || ['portada', 'intro', 'encuesta'].includes(e.tipo);
function rotuloAuto(p, e) { if (sinEje(e)) return {a: null, o: null}; const t = (e.texto || '').trim(), aT = t ? rotuloTexto(p, t) : null, oT = t ? origenTexto(p, t) : null;
 if (escIlustrativa(e)) return {a: aT && aT !== 'estadistica' ? aT : null, o: 'ilustrativo'};
 if (e.tipo === 'pizarra') return {a: aT || 'hecho', o: 'medido'};
 if (e.tipo === 'tarjeta') { const R = tjResolver(p, e); if (!R.ok) return {a: null, o: 'sin_datos'}; if (!R.fuente) return {a: 'interpretacion', o: 'sin_datos'}; const o = e.tj?.origen_dato || origenDeTexto((e.tj?.variante || '') + ' ' + R.n) || (R.clase === 'ficticio' ? 'ilustrativo' : 'medido'); return {a: 'estadistica', o}; }
 if (e.tipo === 'datos' || e.tipo === 'racha') return p.partido ? {a: 'estadistica', o: p.partido.fuente === 'real' ? 'medido' : 'ilustrativo'} : {a: null, o: 'sin_datos'};
 return {a: aT, o: aT === 'estadistica' ? (oT || 'medido') : oT}; }
function rotuloDe(p, e) { const A = rotuloAuto(p, e); if (sinEje(e)) return A; const v = ROT_VIEJO[e.rotulo] || [null, null];
 let a = ESCALA.afirmacion[e.afirmacion] ? e.afirmacion : v[0] || A.a, o = ESCALA.origen[e.origen] ? e.origen : v[1] || A.o;
 if (escIlustrativa(e)) o = 'ilustrativo'; if (a === 'estadistica' && A.a !== 'estadistica') a = A.a || 'interpretacion'; if (a === 'estadistica' && (!o || o === 'sin_datos' || o === 'ilustrativo')) o = A.o && A.o !== 'sin_datos' ? A.o : 'medido';
 return {a, o}; }
const etiqEje = (k, id, en) => (ESCALA[k][id] || [id, id])[en ? 1 : 0];
function dibRotulo(c, p, e, W, box, u, vert) { const R = rotuloDe(p, e), L = [R.a && ['afirmacion', R.a], R.o && ['origen', R.o]].filter(Boolean); if (!L.length) return; c.font = F(800, 13 * u); let x = W - box.x; const hh = 24 * u, y = box.y - hh - (vert ? 8 : 2) * u;
 L.reverse().forEach(([k, id]) => { const [txt, , col] = [etiqEje(k, id, false), 0, (ESCALA[k][id] || [])[2] || '#94A3B8'], T = txt.toUpperCase(), tw = c.measureText(T).width + 26 * u; x -= tw;
  c.fillStyle = hexA(col, .16); rr(c, x, y, tw, hh, 12 * u); c.fill(); c.strokeStyle = hexA(col, .6); c.lineWidth = 1.2 * u; c.stroke(); c.fillStyle = col; if (k === 'origen') { c.fillRect(x + 9 * u, y + hh / 2 - 3 * u, 6 * u, 6 * u); } else { rr(c, x + 9 * u, y + hh / 2 - 3 * u, 6 * u, 6 * u, 3 * u); c.fill(); } c.fillStyle = '#F8FAFC'; c.textAlign = 'left'; c.fillText(T, x + 19 * u, y + 16.5 * u); x -= 6 * u; }); }
function campoRotulo(p, e, lk) { if (sinEje(e)) return ''; const A = rotuloAuto(p, e), R = rotuloDe(p, e), ilu = escIlustrativa(e), aSel = ESCALA.afirmacion[e.afirmacion] ? e.afirmacion : (ROT_VIEJO[e.rotulo] || [])[0] || 'auto', oSel = ESCALA.origen[e.origen] ? e.origen : (ROT_VIEJO[e.rotulo] || [])[1] || 'auto';
 return `<div class="ed-f"><label class="cs-lab">Afirmación en pantalla<select data-ce="afirmacion" ${lk}><option value="auto">Automática${A.a ? ' (' + etiqEje('afirmacion', A.a).toLowerCase() + ')' : ': sin rótulo'}</option>${Object.keys(ESCALA.afirmacion).map(k => `<option value="${k}" ${aSel === k ? 'selected' : ''} ${k === 'estadistica' && A.a !== 'estadistica' ? 'disabled' : ''}>${etiqEje('afirmacion', k)}</option>`).join('')}</select></label>
 <label class="cs-lab">Origen del dato<select data-ce="origen" ${lk || (ilu ? 'disabled' : '')}><option value="auto">Automático${A.o ? ' (' + etiqEje('origen', A.o).toLowerCase() + ')' : ': sin rótulo'}</option>${Object.keys(ESCALA.origen).map(k => `<option value="${k}" ${!ilu && oSel === k ? 'selected' : ''}>${etiqEje('origen', k)}</option>`).join('')}</select></label></div>
 <p class="cs-nota">En pantalla: <b>${[R.a && etiqEje('afirmacion', R.a), R.o && etiqEje('origen', R.o)].filter(Boolean).join(' · ') || 'sin rótulo'}</b>. ${ilu ? 'Una pizarra ilustrativa siempre se rotula Ilustrativo. ' : ''}Estadística solo se puede elegir cuando todas las cifras tienen fuente, y siempre lleva origen (medido, aproximado o modelo).</p>`; }

const ESC_CONCEPTO = k => [['portada'], ['tarjeta'], ['pizarra', k], ['texto'], ['cierre']];
PLANTILLAS.splice(PLANTILLAS.findIndex(t => t.k === 'dato'), 0, ...Object.entries(CONCEPTOS).map(([k, c]) => ({k: 'c-' + k, concepto: k, n: 'Concepto: ' + c.n.toLowerCase(), d: c.d + ' Guion en 7 pasos (en 1 minuto: gancho, mecanismo, evidencia y conclusión).', dur: 60, esc: ESC_CONCEPTO(k), guion: guionPasos(60)})));
function preguntasTitulo(p) { const L = [], T = PLANTILLAS.find(t => t.k === p.plantilla), cp = T?.concepto && CONCEPTOS[T.concepto]; if (cp) L.push(...cp.preg); const d = p.partido;
 if (d) { if (d.jugado) { const g = d.gl > d.gv ? d.L.n : d.gv > d.gl ? d.V.n : null; L.push(g ? `¿Por qué ganó ${g} el ${d.L.n}-${d.V.n}?` : `¿Por qué ${d.L.n} y ${d.V.n} no se sacaron diferencia?`); if (d.metricas.some(m => m.k === 'st2')) L.push(`¿Qué cambió en el segundo tiempo del ${d.L.n}-${d.V.n}?`); }
  else L.push(`¿Qué tiene que hacer ${d.L.n} para ganarle a ${d.V.n}?`); if (d.forma?.l?.length) L.push(`¿Llega ${d.L.n} mejor que ${d.V.n}?`); }
 if (!L.length) L.push('¿Qué explica esta idea en un minuto?'); return [...new Set(L)].slice(0, 5); }
function estadoPartes(p) { const LE = escenasGuion(p); return partirGuion(p.guion).map((b, i) => { const vacio = !b.texto || b.texto === PH || b.texto.includes(PH); const sin = vacio ? [] : cifrasSinRespaldo(Object.assign({}, p, {guion: b.texto})); const num = /\d/.test(b.texto);
  return {t: b.titulo, est: vacio ? 'vacio' : sin.length ? 'sin' : num && (p.partido || p.escenas.some(e => e.tipo === 'tarjeta' && e.tj?.fuente)) ? 'dato' : num ? 'sin' : SIM_RE.test(b.texto) || (escIlustrativa(LE[i]) && pasoDe(b.titulo) !== 6) ? 'sim' : 'opinion', sin}; }); }
const EST_TXT = {vacio: ['Sin escribir', 'off'], dato: ['Estadística', 'ok'], opinion: ['Interpretación', 'op'], sin: ['Cifra sin respaldo', 'warn'], sim: ['Ilustrativo', 'sim']};
function dlgActos() { const p = proy(); if (!p) return; const E = estadoPartes(p), idx = pasosPara(p.objetivo), TH = tituloHonesto(p);
 const est = i => { const x = E.find(e => pasoDe(e.t) === i); return x ? EST_TXT[x.est] : idx.includes(i) ? ['Falta en el guion', 'off'] : ['Opcional para esta duración', 'off']; }, faltan = idx.filter(i => !E.some(e => pasoDe(e.t) === i));
 $q('#cs-dlg').innerHTML = `<div class="cs-modal" role="dialog" aria-modal="true" aria-label="Guion en 7 pasos"><div><button class="cs-ib cs-close" data-cs="cerrar" aria-label="Cerrar">${I('x')}</button><h2>Guion en 7 pasos</h2>
 <p class="cs-sub">El orden de un buen análisis: una pregunta, el contexto, cómo funciona, la evidencia, cuándo no funciona, qué se podría hacer distinto y tu conclusión. Vos ponés la lectura; el estudio marca qué tiene un dato con fuente, qué es interpretación y qué es ilustrativo.</p>
 <p class="cs-alert info">Para ${mmss0(p.objetivo)} (${DUR_PASOS(p.objetivo)}). Cambiá la duración buscada en el panel del guion y la lista se ajusta.</p>
 ${usaActos(p) ? '<p class="cs-nota">Tu guion usa los 5 actos anteriores y sigue valiendo: Pregunta cuenta como gancho, Problema como contexto, Por qué funciona como mecanismo, Ejemplo como evidencia y Conclusión como conclusión propia.</p>' : ''}
 <ol class="ac-l">${PASOS.map(([t, d], i) => { const s = est(i); return `<li class="${idx.includes(i) ? '' : 'opc'}"><b>${i + 1}. ${t}</b><span>${d}</span><em class="ac-e ${s[1]}">${s[0]}</em></li>`; }).join('')}</ol>
 <div class="cs-row">${!faltan.length ? `<p class="cs-alert ok">Los pasos de esta duración ya están en el guion.</p>` : `<button class="cs-btn pri" data-cs="actosins">${p.guion.trim() ? `Agregar los ${faltan.length} pasos que faltan` : `Insertar los ${idx.length} pasos`}</button>`}</div>
 <h3 style="margin-top:18px">Título honesto</h3>${TH.length ? TH.map(x => `<p class="cs-alert warn">${h(x)}</p>`).join('') : `<p class="cs-nota">${tituloDe(p) ? `«${h(tituloDe(p))}»: no promete nada que el guion no cumpla.` : 'Todavía no hay título.'} Puede ser una pregunta o una afirmación fuerte, pero tiene que cumplirse en el video.</p>`}
 <h3 style="margin-top:18px">Títulos en forma de pregunta</h3><p class="cs-nota">Sugerencias armadas con el partido y el concepto. Tocá una para usarla como título del proyecto y de la portada.</p>
 <div class="ac-t">${preguntasTitulo(p).map(q => `<button class="cs-chip" data-cs="actotit" data-q="${h(q)}">${h(q)}</button>`).join('')}</div></div></div>`; }
function insertarActos(p) { const tiene = new Set(partirGuion(p.guion).map(b => b.titulo.toLowerCase())), falta = ACTOS.filter(([t]) => !tiene.has(t.toLowerCase())); if (!falta.length) return 0;
 const soloMarcas = !p.guion.replace(/\[[^\]]*\]/g, '').trim(); p.guion = (soloMarcas ? '' : p.guion.trim() + '\n\n') + (soloMarcas ? guionActos() : falta.map(([t]) => `[${t}]\n${PH}`).join('\n\n')); return soloMarcas ? ACTOS.length : falta.length; }


/* tarjeta de dato animada: cifra que sube o comparación, con fuente y muestra impresas */
function tjResolver(p, e) { const t = e.tj || {}, d = p.partido;
 if (t.k === 'manual') { const v = parseFloat(String(t.valor).replace(',', '.')), cv = parseFloat(String(t.compValor || '').replace(',', '.'));
  return {ok: !isNaN(v), modo: !isNaN(cv) ? 'comparacion' : 'cifra', n: t.etiqueta || 'Dato', a: {n: t.etiquetaA || '', v}, b: {n: t.compEtiqueta || '', v: cv}, unidad: t.unidad || '', dec: /[.,]/.test(String(t.valor)) ? 1 : 0, fuente: (t.fuente || '').trim(), muestra: (t.muestra || '').trim(), clase: 'creador'}; }
 if (!d || !d.metricas.length) return {ok: false};
 const m = d.metricas.find(x => x.k === t.k) || d.metricas.find(x => x.k === 'pts5') || d.metricas[0], ult = /últimos (\d+)/.exec(m.n);
 return {ok: true, modo: t.modo === 'cifra' ? 'cifra' : 'comparacion', n: m.n, a: {n: d.L.n, v: m.l}, b: {n: d.V.n, v: m.v}, lado: t.lado === 'v' ? 'b' : 'a', unidad: '', dec: m.d || 0, k: m.k,
  fuente: d.fuente === 'real' ? 'football-data.org (plan gratuito) · cálculo AnalyticData' : 'Datos ficticios de demostración', muestra: ult ? `Últimos ${ult[1]} partidos de cada equipo antes de este` : `${d.comp} · ${new Date(d.fecha).toLocaleDateString('es-AR', {day: 'numeric', month: 'short', year: 'numeric'})}`, clase: d.fuente === 'real' ? 'real' : 'ficticio'}; }
const fmtN = (v, dec) => (Math.round(v * 10 ** dec) / 10 ** dec).toLocaleString('es-AR', {minimumFractionDigits: dec, maximumFractionDigits: dec});
function escTarjeta(c, p, e, lt, k, b, u, tin, vert) { const R = tjResolver(p, e), acc = ST.marca.color || '#22C55E', x = b.x; let y = b.y + 40 * u;
 c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 44 : 38) * u); c.textAlign = 'left'; wrap(c, e.titulo || 'El dato', b.w).slice(0, 2).forEach(l => { c.fillText(l, x, y); y += 48 * u; });
 if (!R.ok) { c.font = F(600, 22 * u); c.fillStyle = '#8B95A5'; c.fillText(p.partido ? 'Elegí un dato en el panel de la escena.' : 'Elegí un partido o cargá tu dato con su fuente.', x, y + 30 * u); return; }
 const cy = y + 10 * u, ch = b.y + b.h - cy - 8 * u, cnt = easeOut((lt - .3) / 1.3); c.fillStyle = '#12171E'; rr(c, x, cy, b.w, ch, 14 * u); c.fill(); c.strokeStyle = '#262E39'; c.lineWidth = 1.5 * u; c.stroke(); c.fillStyle = '#06B6D4'; rr(c, x, cy, 6 * u, ch, 3 * u); c.fill();
 const ix = x + 32 * u, iw = b.w - 64 * u; let yy = cy + 46 * u; kicker(c, R.n, ix, yy, u, '#67E8F9'); yy += 16 * u;
 if (R.modo === 'cifra') { const s = R.lado === 'b' ? R.b : R.a, big = (vert ? 190 : 150) * u; c.fillStyle = '#F8FAFC'; c.font = FT(800, big); c.textAlign = 'left'; const txt = fmtN(s.v * cnt, R.dec) + (R.unidad ? ' ' + R.unidad : ''); c.fillText(txt, ix, yy + big * .92);
  yy += big * 1.05; if (s.n) { c.font = F(700, 26 * u); c.fillStyle = R.lado === 'b' ? p.colB : p.colA; c.fillText(s.n, ix, yy + 26 * u); } }
 else { const rows = [[R.a, p.colA], [R.b, p.colB]], mx = Math.max(Math.abs(R.a.v) || 0, Math.abs(R.b.v) || 0) || 1, nh = (vert ? 92 : 64) * u; yy += 20 * u;
  rows.forEach(([s, col], i) => { const a = easeOut((lt - .3 - i * .2) / 1.2); c.font = F(700, 22 * u); c.fillStyle = col; c.textAlign = 'left'; c.fillText(s.n || (i ? 'Comparación' : ''), ix, yy + 22 * u); c.font = FT(800, nh); c.fillStyle = '#F8FAFC'; c.textAlign = 'right'; c.fillText(isNaN(s.v) ? '—' : fmtN(s.v * a, R.dec) + (R.unidad ? ' ' + R.unidad : ''), ix + iw, yy + nh * .95);
   const by = yy + nh + 14 * u; c.fillStyle = '#1C222B'; rr(c, ix, by, iw, 14 * u, 7 * u); c.fill(); if (!isNaN(s.v)) { c.fillStyle = col; rr(c, ix, by, Math.max(14 * u, iw * Math.abs(s.v) / mx * a), 14 * u, 7 * u); c.fill(); } yy = by + (vert ? 70 : 44) * u; }); }
 /* fuente y muestra impresas en la tarjeta */
 const fy = cy + ch - (vert ? 74 : 56) * u; c.strokeStyle = '#262E39'; c.beginPath(); c.moveTo(ix, fy - 16 * u); c.lineTo(ix + iw, fy - 16 * u); c.stroke(); c.textAlign = 'left'; c.font = F(600, 15 * u);
 const sinF = !R.fuente; c.fillStyle = sinF ? '#FBBF24' : '#AAB4C3'; wrap(c, sinF ? 'Sin fuente: agregala antes de publicar' : 'Fuente: ' + R.fuente, iw).slice(0, 1).forEach(l => c.fillText(l, ix, fy + 4 * u));
 c.fillStyle = '#8B95A5'; wrap(c, 'Muestra: ' + (R.muestra || 'sin indicar'), iw).slice(0, 1).forEach(l => c.fillText(l, ix, fy + 26 * u)); }
const rotTarjeta = (p, e) => { const R = tjResolver(p, e); if (!R.ok) return ''; if (e.tj?.origen === 'tactical') return ('Ficha de métrica de AD Tactical' + (e.tj.variante ? ' · ' + e.tj.variante : '')).slice(0, 120); return R.clase === 'creador' ? (R.fuente ? 'Dato aportado por el creador · verificá la fuente' : 'Dato sin fuente · no publicar así') : p.partido?.etiqueta || ''; };
function inspTarjeta(p, e, lk) { const t = e.tj || {}, M = p.partido?.metricas || [], man = t.k === 'manual';
 return `<div class="ed-f"><label class="cs-lab grow">Dato<select data-ctj="k" ${lk}>${M.map(m => `<option value="${m.k}" ${t.k === m.k || (!t.k && m.k === (M.find(x => x.k === 'pts5') || M[0]).k) ? 'selected' : ''}>${h(m.n)}</option>`).join('')}<option value="manual" ${man ? 'selected' : ''}>Dato propio con fuente…</option></select></label>
 ${man ? '' : `<label class="cs-lab">Mostrar<select data-ctj="modo" ${lk}><option value="comparacion" ${t.modo !== 'cifra' ? 'selected' : ''}>Comparación</option><option value="cifra" ${t.modo === 'cifra' ? 'selected' : ''}>Cifra grande</option></select></label>${t.modo === 'cifra' ? `<label class="cs-lab">De<select data-ctj="lado" ${lk}><option value="l">${h(p.partido?.L.n || 'Local')}</option><option value="v" ${t.lado === 'v' ? 'selected' : ''}>${h(p.partido?.V.n || 'Visitante')}</option></select></label>` : ''}`}</div>
 ${man ? `<div class="ed-f"><label class="cs-lab grow">Qué mide<input type="text" data-ctj="etiqueta" value="${h(t.etiqueta || '')}" maxlength="70" ${lk}></label><label class="cs-lab">Valor<input type="text" inputmode="decimal" data-ctj="valor" value="${h(t.valor ?? '')}" maxlength="12" ${lk}></label><label class="cs-lab">Unidad<input type="text" data-ctj="unidad" value="${h(t.unidad || '')}" maxlength="10" placeholder="%, m, goles" ${lk}></label></div>
  <div class="ed-f"><label class="cs-lab">Comparar con (opcional)<input type="text" inputmode="decimal" data-ctj="compValor" value="${h(t.compValor ?? '')}" maxlength="12" ${lk}></label><label class="cs-lab grow">Nombre de la comparación<input type="text" data-ctj="compEtiqueta" value="${h(t.compEtiqueta || '')}" maxlength="40" ${lk}></label></div>
  <div class="ed-f"><label class="cs-lab grow">Fuente (obligatoria para publicar)<input type="text" data-ctj="fuente" value="${h(t.fuente || '')}" maxlength="90" placeholder="Ej.: informe oficial de la liga, temporada 2025-26" ${lk}></label><label class="cs-lab grow">Muestra<input type="text" data-ctj="muestra" value="${h(t.muestra || '')}" maxlength="70" placeholder="Ej.: 38 partidos" ${lk}></label></div>
  ${t.fuente ? '' : '<p class="cs-alert warn">Sin fuente la tarjeta sale rotulada “Dato sin fuente · no publicar así”.</p>'}` : `<p class="cs-nota">La fuente y la muestra se imprimen solas al pie de la tarjeta.${M.length ? '' : ' Elegí un partido para usar sus datos.'}</p>`}`; }

/* exportar 16:9 y 9:16 en una sola pasada (dos grabaciones en paralelo, mismo audio) */
const formatosExp = p => UI.exp?.dual ? ['16:9', '9:16'] : [p.formato];

/* escena que manda AD Tactical (formato v1 acordado con ese hilo) */
const n01 = v => typeof v === 'number' && isFinite(v) ? clamp(v, 0, 1) : null, pto = q => Array.isArray(q) && n01(q[0]) != null && n01(q[1]) != null ? [n01(q[0]), n01(q[1])] : null, hexOk = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null;
function escenaDesdeTactical(s) { if (!s || typeof s !== 'object' || s.v !== 1) throw new Error('Formato de escena desconocido (se espera v:1).');
 if (!Array.isArray(s.kf) || !s.kf.length || s.kf.length > 5) throw new Error('La escena necesita de 1 a 5 momentos.');
 const na = Math.min(11, ...s.kf.map(k => Array.isArray(k?.a) ? k.a.length : 0)), nb = Math.min(11, ...s.kf.map(k => Array.isArray(k?.b) ? k.b.length : 0));
 const kf = s.kf.map(k => { const a = k.a.slice(0, na).map(pto), b = k.b.slice(0, nb).map(pto), ball = pto(k.ball) || [.5, .5]; if (a.includes(null) || b.includes(null)) throw new Error('Hay posiciones fuera de la cancha o mal escritas.'); return {a, b, ball}; });
 if (kf.length === 1) kf.push(JSON.parse(JSON.stringify(kf[0])));
 const fa = FORM[s.fa] ? s.fa : '4-3-3', fb = FORM[s.fb] ? s.fb : '4-4-2', idx = (L, n) => Array.isArray(L) ? L.filter(i => Number.isInteger(i) && i >= 0 && i < n) : [];
 const C = s.capas || {}, z = {kf, fa, fb, rotulo: String(s.rotulo || '').slice(0, 40), dest: null, destIdx: Number.isInteger(s.dest) && s.dest >= 0 && s.dest < na ? s.dest : null,
  zona: s.zona && ['x0', 'y0', 'x1', 'y1'].every(k => n01(s.zona[k]) != null) ? {x0: n01(s.zona.x0), y0: n01(s.zona.y0), x1: n01(s.zona.x1), y1: n01(s.zona.y1)} : null,
  capas: {lineas: C.lineas === 'b' ? 'b' : C.lineas ? 'a' : false, carriles: !!C.carriles, poligono: idx(C.poligono, na), distancias: Array.isArray(C.distancias) ? C.distancias.filter(d => Array.isArray(d) && idx(d, na).length === 2).slice(0, 6) : [], foco: Array.isArray(C.foco) ? C.foco.filter(i => Number.isInteger(i) && i >= 0 && (i < na || (i >= 11 && i < 11 + nb))) : [], off: {}},
  fuente: s.fuente ? String(s.fuente).slice(0, 160) : null, origen: 'tactical'};
 if (s.nombres && typeof s.nombres === 'object') z.nombres = {a: (s.nombres.a || []).slice(0, na).map(v => String(v ?? '').slice(0, 3)), b: (s.nombres.b || []).slice(0, nb).map(v => String(v ?? '').slice(0, 3))};
 if (z.destIdx != null && !z.nombres && na === 11) { z.dest = (NUM[fa] || [])[z.destIdx] ?? null; z.destIdx = null; }
 const M = s.metrica && typeof s.metrica === 'object' ? s.metrica : null, mv = M ? parseFloat(String(M.valor ?? '').replace(',', '.')) : NaN, txt = (v, n) => String(v ?? '').trim().slice(0, n);
 const metrica = M && txt(M.nombre, 60) && txt(M.fuente, 160) && !isNaN(mv) ? {k: 'manual', origen: 'tactical', etiqueta: txt(M.nombre, 60), valor: String(mv), unidad: txt(M.unidad, 12), fuente: txt(M.fuente, 160), muestra: txt(M.muestra, 120), variante: txt(M.variante, 120), definicion: txt(M.definicion, 300), origen_dato: ['medido', 'aproximado', 'modelo'].includes(M.origen) ? M.origen : undefined} : null;
 return {z, metrica, colores: {a: hexOk(s.colores?.a), b: hexOk(s.colores?.b)}, titulo: String(s.titulo || '').slice(0, 80), concepto: CONCEPTOS[s.concepto] ? s.concepto : null}; }
window.ADX.enviarACreator = s => { try { const r = escenaDesdeTactical(s), T = 'c-' + (r.concepto || 'entre-lineas'); const p = nuevoProyecto({nombre: r.titulo || 'Concepto desde AD Tactical', partido: null, plantilla: T, formato: '16:9', tono: 'educativo'});
  const e = p.escenas.find(x => x.tipo === 'pizarra'); e.piz = r.z; e.titulo = r.titulo || 'La idea en la pizarra'; e.tituloAuto = false; e.dur = clamp(4 + r.z.kf.length * 3, 8, 24); if (r.colores.a) p.colA = r.colores.a; if (r.colores.b) p.colB = r.colores.b;
  const pt = p.escenas.find(x => x.tipo === 'portada'); if (pt && r.titulo) { pt.titulo = r.titulo; pt.tituloAuto = false; }
  if (r.metrica) { let tj = p.escenas.find(x => x.tipo === 'tarjeta'); if (!tj) { tj = escena('tarjeta'); p.escenas.splice(p.escenas.indexOf(e) + 1, 0, tj); } tj.tj = r.metrica; tj.titulo = r.metrica.etiqueta; tj.tituloAuto = false; }
  p.origen = {de: 'tactical', f: new Date().toISOString()}; guardarVersion(p, 'Escena recibida de AD Tactical'); guardarYa(); irEditor(); return {ok: true, id: p.id}; }
 catch (err) { return {ok: false, error: err?.message || 'No se pudo leer la escena.'}; } };

/* ---------- Visión IA de FAVIO, P1 gratis (3-dic): teleprompter, puntos clave, presets por red y texto para publicar, video propio con dibujos ---------- */
/* puntos clave automáticos: reglas sobre los datos cargados, sin IA paga. Cada punto lleva su origen. */
function puntosClave(p) { const d = p.partido, L = []; if (!d) return L; const M = k => d.metricas.find(m => m.k === k), dec = (v, n) => fmtN(v, n || 0), src = d.etiqueta;
 if (d.jugado) { L.push({t: `Terminó ${d.L.n} ${d.gl}, ${d.V.n} ${d.gv}.`, src}); const ht = M('ht'), st = M('st2');
  if (ht) { const gan = Math.sign(d.gl - d.gv), ganHT = Math.sign(ht.l - ht.v); L.push({t: `Al descanso: ${d.L.n} ${ht.l}, ${d.V.n} ${ht.v}.` + (gan && ganHT && ganHT !== gan ? ' El partido se dio vuelta en el segundo tiempo.' : ''), src}); }
  if (st && (st.l || st.v)) L.push({t: `En el segundo tiempo: ${d.L.n} ${st.l}, ${d.V.n} ${st.v}.`, src}); }
 else L.push({t: `${d.L.n} contra ${d.V.n} todavía no se jugó: es una previa.`, src});
 const pts = M('pts5'), gf = M('gf5'), gc = M('gc5'), n = /últimos (\d+)/.exec(pts?.n || '')?.[1];
 if (pts) L.push({t: `En los últimos ${n} partidos antes de este, ${d.L.n} sumó ${pts.l} puntos y ${d.V.n} ${pts.v}.`, src});
 if (gf) L.push({t: `Goles a favor por partido en ese tramo: ${d.L.n} ${dec(gf.l, 1)}, ${d.V.n} ${dec(gf.v, 1)}.`, src});
 if (gc) L.push({t: `Goles en contra por partido en ese tramo: ${d.L.n} ${dec(gc.l, 1)}, ${d.V.n} ${dec(gc.v, 1)}.`, src});
 if (d.forma?.l?.length && d.forma?.v?.length) L.push({t: `Racha previa (del más viejo al más reciente): ${d.L.n} ${d.forma.l.join(' ')}; ${d.V.n} ${d.forma.v.join(' ')}.`, src});
 p.escenas.forEach(e => { if (e.tipo === 'tarjeta' && e.tj?.k === 'manual' && e.tj.fuente && e.tj.valor) L.push({t: `${e.tj.etiqueta || 'Dato'}: ${e.tj.valor}${e.tj.unidad ? ' ' + e.tj.unidad : ''}.`, src: 'Fuente del creador: ' + e.tj.fuente}); });
 return L; }
function dlgPuntos() { const p = proy(); if (!p) return; const L = puntosClave(p);
 $q('#cs-dlg').innerHTML = `<div class="cs-modal" role="dialog" aria-modal="true" aria-label="Puntos clave"><div><button class="cs-ib cs-close" data-cs="cerrar" aria-label="Cerrar">${I('x')}</button><h2>Puntos clave</h2>
 <p class="cs-sub">Salen solos de los datos cargados, sin inventar nada. Son hechos para apoyar tu lectura: la interpretación la ponés vos.</p>
 ${L.length ? `<div class="pk-l">${L.map((x, i) => `<label class="pk-i"><input type="checkbox" data-pk="${i}" checked><span><b>${h(x.t)}</b><small>${h(x.src)}</small></span></label>`).join('')}</div>
 <div class="cs-row"><button class="cs-btn pri" data-cs="pkins">Agregar al guion como “Puntos clave”</button></div><p class="cs-nota">Se agregan al final del guion. Después movelos a la parte que quieras y tocá “Dividir en escenas”.</p>` : '<p class="cs-alert info">Elegí un partido (o el de demostración) para generar puntos clave con datos.</p>'}</div></div>`; }

/* teleprompter: el guion de cada escena pasa al ritmo del video; los puntos clave quedan a mano */
function abrirTP() { const p = proy(); if (!p) return; UI.tp = Object.assign({fs: innerWidth < 600 ? 26 : 34, espejo: false}, UI.tp, {open: true}); let el = $q('#cs-tp'); if (!el) { el = document.createElement('div'); el.id = 'cs-tp'; el.className = 'tp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Teleprompter'); $q('.cs').appendChild(el); }
 const PK = puntosClave(p); el.innerHTML = `<div class="tp-bar"><b class="tp-tit">${I('mic', 16)} Teleprompter</b><div class="cs-row"><button class="cs-btn sm pri" data-cs="tpgo">${I('play', 15)} Empezar en 3 s</button><button class="cs-btn sm" data-cs="tpplay" id="cs-tpplay">${UI.playing ? 'Pausa' : 'Reproducir'}</button><button class="cs-btn sm" data-cs="tpini">Desde el inicio</button><button class="cs-ib" data-cs="tpfs" data-d="-1" aria-label="Letra más chica">A−</button><button class="cs-ib" data-cs="tpfs" data-d="1" aria-label="Letra más grande">A+</button><button class="cs-btn sm" data-cs="tpesp" aria-pressed="${UI.tp.espejo}">Espejo</button><button class="cs-ib" data-cs="tpcerrar" aria-label="Cerrar teleprompter">${I('x')}</button></div></div>
 <div class="tp-grid"><div class="tp-txt ${UI.tp.espejo ? 'esp' : ''}" id="cs-tptx" style="--fs:${UI.tp.fs}px">${p.escenas.map((e, i) => `<section data-i="${i}"><small>${i + 1}. ${h(e.titulo || TIPOS[e.tipo][0])} · ${mmss0(e.dur)}</small><p>${e.texto ? e.texto.split(/\s+/).map((w, j) => `<span data-w="${j}">${h(w)}</span>`).join(' ') : '<em>(sin narración: pausa o improvisá)</em>'}</p></section>`).join('')}<div class="tp-pie"></div></div>
 <aside class="tp-side"><canvas id="cs-tpcv" width="${DIMS[p.formato][0] / 2}" height="${DIMS[p.formato][1] / 2}" aria-label="Vista previa"></canvas><p class="tp-t" id="cs-tpt"></p><span id="cs-tpcd" class="tp-cd" aria-live="assertive"></span>
 ${PK.length ? `<details open><summary>Puntos clave (${PK.length})</summary><ul>${PK.map(x => `<li>${h(x.t)}</li>`).join('')}</ul></details>` : ''}
 <p class="cs-nota">Grabá tu voz con el celular o un grabador mientras leés. Después importala en Narración y tocá “Ajustar escenas a la narración”. Este visor todavía no permite grabar con el micrófono desde la página.</p></aside></div>`;
 document.body.style.overflow = 'hidden'; tpActualizar(true); }
function cerrarTP() { if (UI.tpCd) { clearInterval(UI.tpCd); UI.tpCd = null; } if (UI.tp) UI.tp.open = false; $q('#cs-tp')?.remove(); document.body.style.overflow = ''; }
function tpActualizar(salto) { if (!UI.tp?.open) return; const p = proy(), tx = $q('#cs-tptx'); if (!p || !tx) return; const tot = total(p), s = escenaEn(p, clamp(UI.t, 0, Math.max(0, tot - 1e-4))); if (!s) return;
 const cv = $q('#cs-tpcv'); if (cv) { const c = cv.getContext('2d'), [W, H] = DIMS[p.formato]; c.save(); c.scale(cv.width / W, cv.height / H); dibujar(c, p, UI.t, W, H); c.restore(); }
 const t2 = $q('#cs-tpt'); if (t2) t2.textContent = `${mmss(UI.t)} / ${mmss(tot)}`; const pb = $q('#cs-tpplay'); if (pb) pb.textContent = UI.playing ? 'Pausa' : 'Reproducir';
 const sec = tx.querySelector(`section[data-i="${s.i}"]`); tx.querySelectorAll('section.on').forEach(x => x !== sec && x.classList.remove('on')); if (!sec) return; sec.classList.add('on');
 const W8 = (s.e.texto || '').split(/\s+/).filter(Boolean), k = clamp(s.lt / s.e.dur, 0, 1), n = Math.max(1, Math.ceil(W8.length / 7)), per = Math.ceil(W8.length / n), ch = Math.min(n - 1, Math.floor(k * n));
 sec.querySelectorAll('span[data-w]').forEach(w => { const j = +w.dataset.w; w.className = j < ch * per ? 'ya' : j < (ch + 1) * per ? 'ahora' : ''; });
 const obj = sec.offsetTop - tx.clientHeight * .3 + (sec.offsetHeight * Math.min(k, .8)) * .5; if (salto || Math.abs(tx.scrollTop - obj) > 4) tx.scrollTo({top: obj, behavior: salto ? 'auto' : 'smooth'}); }

/* presets por red social y texto para publicar */
const PRESETS = [['shorts', 'Shorts · Reels · TikTok', '9:16', false], ['youtube', 'YouTube', '16:9', false], ['ig', 'Instagram feed', '1:1', false], ['ambos', 'YouTube + Shorts', '16:9', true]];
const sinTilde = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]/g, '');
function textoPublicar(p, red) { const d = p.partido, cred = [], tags = ['#futbol', '#analisistactico'];
 if (d) { cred.push(d.fuente === 'real' ? 'Datos: football-data.org (plan gratuito) · cálculo AnalyticData.' : 'Datos ficticios de demostración.'); [d.L.n, d.V.n, d.comp].forEach(x => { const s2 = sinTilde(x); if (s2.length > 2) tags.push('#' + s2); }); }
 const pz = p.escenas.filter(e => e.tipo === 'pizarra'); if (pz.some(e => e.piz?.fuente && /no tracking/i.test(e.piz.fuente))) cred.push('Jugada: ' + pz.find(e => /no tracking/i.test(e.piz?.fuente || '')).piz.fuente + '.'); if (pz.some(e => !/no tracking/i.test(e.piz?.fuente || ''))) cred.push('Pizarra: ilustrativa, no reproduce posiciones reales.');
 p.escenas.forEach(e => { if (e.tipo === 'tarjeta' && e.tj?.k === 'manual' && e.tj.fuente) cred.push(`${e.tj.etiqueta || 'Dato'}: ${e.tj.fuente}${e.tj.variante ? ' · ' + e.tj.variante : ''}${e.tj.muestra ? ' · Muestra: ' + e.tj.muestra : ''}.`); }); if (p.escenas.some(e => e.tipo === 'video')) cred.push('Video: material propio del creador.'); if (p.escenas.some(e => e.tipo === 'encuesta')) cred.push(p.encuesta?.etiqueta || ENC_ROT);
 const AF = afirmaciones(p); AF.filter(a => a.r === 'dato').forEach(a => a.fuentes.forEach(f => cred.push(`Fuente: ${f.fuente} · ${f.variante} · Muestra: ${f.muestra} · Origen: ${etiqEje('origen', f.origen || 'medido')}.`))); if (AF.some(a => a.r === 'sim')) cred.push('Incluye escenas ilustrativas: no son reconstrucciones reales.'); if (AF.some(a => ['opinion', 'hipotesis', 'recomendacion'].includes(a.r))) cred.push('Las interpretaciones, hipótesis y recomendaciones son del creador.'); cred.push('Hecho con AnalyticData · Creator Studio.');
 if (red === 'shorts') tags.push('#Shorts'); const textos = p.escenas.map(e => e.texto).filter(Boolean), base = textos.slice(0, red === 'youtube' ? 3 : 1).join(' ');
 const desc = (base.length > (red === 'youtube' ? 600 : 180) ? base.slice(0, red === 'youtube' ? 600 : 180).replace(/\s+\S*$/, '') + '…' : base) || '(Escribí el guion: la descripción sale de tus primeras escenas.)';
 const pt = p.escenas.find(e => e.tipo === 'portada'), titulo = ((pt && !pt.tituloAuto && pt.titulo) || p.nombre || '').slice(0, 100);
 return {titulo, desc, cred: [...new Set(cred)], tags: [...new Set(tags)].slice(0, red === 'ig' ? 10 : 6)}; }
function dlgPublicar() { const p = proy(); if (!p) return; const red = UI.pubRed || 'youtube', T = textoPublicar(p, red), full = `${T.titulo}\n\n${T.desc}\n\n${T.cred.join('\n')}\n\n${T.tags.join(' ')}`;
 $q('#cs-dlg').innerHTML = `<div class="cs-modal" role="dialog" aria-modal="true" aria-label="Texto para publicar"><div><button class="cs-ib cs-close" data-cs="cerrar" aria-label="Cerrar">${I('x')}</button><h2>Texto para publicar</h2>
 <p class="cs-sub">Título, descripción, créditos de datos y hashtags armados con tu proyecto. Revisalo antes de pegarlo: publicar lo hacés vos.</p>
 <div class="ed-f"><label class="cs-lab">Red<span>${seg('pubred', [['youtube', 'YouTube'], ['shorts', 'Shorts'], ['tiktok', 'TikTok'], ['ig', 'Instagram']], red)}</span></label></div>
 <label class="cs-lab">Todo junto (${T.titulo.length}/100 en el título)<textarea id="cs-pubtx" rows="10" readonly>${h(full)}</textarea></label>
 <div class="cs-row"><button class="cs-btn pri" data-cs="pubcopiar">Copiar</button><button class="cs-btn" data-cs="pubbajar">${I('down', 15)} Descargar .txt</button></div><p class="cs-nota" id="cs-pubmsg" role="status"></p></div></div>`; }
async function copiarPub() { const tx = $q('#cs-pubtx'), m = $q('#cs-pubmsg'); if (!tx) return; try { await navigator.clipboard.writeText(tx.value); if (m) m.textContent = 'Copiado.'; } catch (e) { tx.focus(); tx.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} if (m) m.textContent = ok ? 'Copiado.' : 'Quedó seleccionado: copialo con Ctrl+C (o mantené apretado en el celular).'; } }
async function bajarPub() { const p = proy(), tx = $q('#cs-pubtx'), m = $q('#cs-pubmsg'); if (!p || !tx) return; const fn = (p.nombre || 'video').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) + '_texto.txt', data = new Blob([tx.value], {type: 'text/plain'});
 let dl = null; try { dl = window.claude?.use ? await window.claude.use('downloads') : null; } catch (e) {} if (dl) { try { await dl.save({filename: fn, data}); if (m) m.textContent = 'Guardado.'; } catch (err) { if (m) m.textContent = 'No se guardó.'; } return; }
 const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); }

/* video propio del creador con dibujos encima (flechas, círculos, líneas, zonas). Sin audio original. */
const VID = {};
function vidEl(e) { if (!e.vid?.key) return null; let v = VID[e.vid.key]; if (v) return v; const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto'; v = VID[e.vid.key] = {el, ok: false, url: null};
 idbGet(e.vid.key).then(bl => { if (!bl) { v.falta = true; frame(); return; } v.url = URL.createObjectURL(bl); el.src = v.url; el.onloadeddata = () => { v.ok = true; frame(); }; el.onseeked = () => { if (!UI.playing && !UI.grabando) { frame(); tpActualizar(); } }; }).catch(() => { v.falta = true; }); return v; }
function pausarVideos(menos) { Object.entries(VID).forEach(([k, v]) => { if (k !== menos && !v.el.paused) v.el.pause(); }); }
function rectVideo(b, u, vw, vh) { const top = b.y + 60 * u, H = b.h - 60 * u, r = (vw || 16) / (vh || 9); let w = b.w, hh = w / r; if (hh > H) { hh = H; w = hh * r; } return {x: b.x + (b.w - w) / 2, y: top + (H - hh) / 2, w, h: hh}; }
function dibTrazo(c, z, R, u, a) { const P = ([x, y]) => [R.x + x * R.w, R.y + y * R.h], [x1, y1] = P(z.p[0]), [x2, y2] = P(z.p[1]), col = z.c || '#FACC15'; c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 5 * u; c.lineCap = 'round'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 6 * u;
 if (z.t === 'circulo') { c.beginPath(); c.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.max(8 * u, Math.abs(x2 - x1) / 2), Math.max(6 * u, Math.abs(y2 - y1) / 2), 0, 0, 7); c.stroke(); }
 else if (z.t === 'zona') { c.globalAlpha *= .9; c.fillStyle = hexA(col, .22); c.setLineDash([10 * u, 8 * u]); c.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); c.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); }
 else { if (z.t === 'linea') c.setLineDash([12 * u, 9 * u]); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); if (z.t === 'flecha') { c.setLineDash([]); const an = Math.atan2(y2 - y1, x2 - x1), L = 22 * u; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - L * Math.cos(an - .45), y2 - L * Math.sin(an - .45)); c.lineTo(x2 - L * Math.cos(an + .45), y2 - L * Math.sin(an + .45)); c.closePath(); c.fill(); } }
 c.restore(); }
function escVideo(c, p, e, lt, k, b, u, tin, vert) { c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 40 : 32) * u); c.textAlign = 'left'; c.fillText(e.titulo || 'La jugada', b.x, b.y + 34 * u);
 const v = vidEl(e); pausarVideos(e.vid?.key); const R = rectVideo(b, u, e.vid?.w, e.vid?.h); c.fillStyle = '#05070A'; rr(c, R.x, R.y, R.w, R.h, 10 * u); c.fill();
 if (!v || !v.ok) { c.fillStyle = '#8B95A5'; c.font = F(600, 22 * u); c.textAlign = 'center'; c.fillText(!e.vid ? 'Subí tu video en el panel de la escena' : v?.falta ? 'El video no está en este navegador: volvé a subirlo' : 'Cargando video…', R.x + R.w / 2, R.y + R.h / 2); return; }
 const el = v.el, tgt = clamp((e.vid.ini || 0) + lt, 0, Math.max(0, (el.duration || 1) - .05)), vivo = UI.playing || UI.grabando;
 if (vivo) { if (el.paused) { el.currentTime = tgt; el.play().catch(() => {}); } else if (Math.abs(el.currentTime - tgt) > .35) el.currentTime = tgt; } else { if (!el.paused) el.pause(); if (Math.abs(el.currentTime - tgt) > .06 && !el.seeking) el.currentTime = tgt; }
 c.save(); rr(c, R.x, R.y, R.w, R.h, 10 * u); c.clip(); try { c.drawImage(el, R.x, R.y, R.w, R.h); } catch (err) {} c.restore();
 (e.trazos || []).forEach(z => { const a = easeOut((lt - (z.t0 || 0)) / .35); if (a > 0) dibTrazo(c, z, R, u, a); }); }
async function subirVideo(p, e, file) { if (!file) return; if (!/^video\//.test(file.type)) { aviso('Usá un archivo de video (MP4, MOV o WebM).'); return; } if (file.size > 300 * 1048576) { aviso('El video pesa más de 300 MB: recortalo antes de subirlo.'); return; }
 const key = 'v_' + uid(); try { await idbPut(key, file); } catch (err) { aviso('No se pudo guardar el video en este navegador (falta espacio).'); return; }
 const meta = await new Promise(ok => { const t = document.createElement('video'); t.preload = 'metadata'; t.muted = true; t.onloadedmetadata = () => ok({dur: t.duration, w: t.videoWidth, h: t.videoHeight}); t.onerror = () => ok(null); t.src = URL.createObjectURL(file); setTimeout(() => ok(null), 8000); });
 if (!meta || !isFinite(meta.dur)) { aviso('Este navegador no puede leer ese video. Probá con un MP4 (H.264).'); return; }
 commit(p); e.vid = {key, nombre: file.name.slice(0, 80), dur: +meta.dur.toFixed(2), w: meta.w, h: meta.h, ini: 0, derechos: true, f: new Date().toISOString()}; e.trazos = e.trazos || []; e.dur = clamp(Math.round(Math.min(meta.dur, 12) * 2) / 2, 2, 60); guardar(); pintarEditor(); aviso('Video cargado. Pausá en el momento justo y dibujá encima.'); }
function inspVideo(p, e, lk) { if (!e.vid) return `<div class="vd-up"><p class="cs-alert info">Subí un clip <b>tuyo</b>: grabado por vos, con licencia o con permiso. No se aceptan links ni transmisiones de TV. El sonido original no se usa: va tu narración.</p>
  <label class="cs-chk"><input type="checkbox" id="cs-vder" ${lk}> Tengo los derechos para usar este video</label><label class="cs-btn" aria-disabled="true" id="cs-vlab">${I('film', 16)} Elegir video<input type="file" accept="video/*" data-cs="vidfile" hidden disabled></label></div>`;
 const T = UI.vtool || 'flecha'; return `<p class="cs-nota">${h(e.vid.nombre)} · ${mmss(e.vid.dur)} · material propio del creador.</p>
 <div class="ed-f"><label class="cs-lab">Empieza en (s)<input type="number" data-cv="ini" value="${e.vid.ini || 0}" min="0" max="${Math.max(0, Math.floor(e.vid.dur - 1))}" step="0.5" ${lk}></label></div>
 <div class="vd-ed" style="aspect-ratio:${e.vid.w || 16}/${e.vid.h || 9}"><video id="cs-vd" muted playsinline preload="auto"></video><svg id="cs-vds" viewBox="0 0 1000 1000" preserveAspectRatio="none" role="application" aria-label="Dibujar sobre el video"></svg></div>
 <div class="ed-f"><label class="cs-lab grow">Momento del clip<input type="range" id="cs-vpos" min="0" max="${e.dur}" step="0.1" value="${Math.min(UI.vpos?.[e.id] || 0, e.dur)}"></label></div>
 <div class="cs-row">${seg('vtool', [['flecha', 'Flecha'], ['circulo', 'Círculo'], ['linea', 'Línea'], ['zona', 'Zona']], T)}<button class="cs-btn sm" data-cs="vdel" ${(e.trazos || []).length && !lk ? '' : 'disabled'}>Borrar último</button><button class="cs-btn sm danger" data-cs="vquitar" ${lk}>Quitar video</button></div>
 <p class="cs-nota">Elegí el momento con la barra, después arrastrá sobre el video para dibujar. Cada dibujo aparece en ese momento y queda hasta el final de la escena. ${(e.trazos || []).length} dibujos.</p>`; }
function montarVideoEd(p, e) { const ve = $q('#cs-vd'), sv = $q('#cs-vds'), pos = $q('#cs-vpos'); if (!ve || !sv || !e.vid) return; const v = vidEl(e), set = () => { if (v?.url && ve.src !== v.url) ve.src = v.url; }; set(); if (!v?.url) setTimeout(set, 600);
 const lt = () => +(pos?.value || 0), ir = () => { ve.currentTime = clamp((e.vid.ini || 0) + lt(), 0, e.vid.dur); pintar(); }; ve.onloadeddata = ir;
 const pintar = () => { const t = lt(); sv.innerHTML = (e.trazos || []).map(z => { const op = (z.t0 || 0) <= t + .01 ? 1 : .25, [x1, y1] = z.p[0].map(q => q * 1000), [x2, y2] = z.p[1].map(q => q * 1000), st = `stroke="${z.c}" stroke-width="7" fill="none" opacity="${op}" vector-effect="non-scaling-stroke"`;
  return z.t === 'circulo' ? `<ellipse cx="${(x1 + x2) / 2}" cy="${(y1 + y2) / 2}" rx="${Math.abs(x2 - x1) / 2}" ry="${Math.abs(y2 - y1) / 2}" ${st}/>` : z.t === 'zona' ? `<rect x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.abs(x2 - x1)}" height="${Math.abs(y2 - y1)}" ${st} stroke-dasharray="14 10" fill-opacity=".2" style="fill:${z.c}"/>` : `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${st} ${z.t === 'linea' ? 'stroke-dasharray="16 12"' : ''} ${z.t === 'flecha' ? 'marker-end="url(#vdm)"' : ''}/>`; }).join('') + `<defs><marker id="vdm" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${ST.marca.color || '#FACC15'}"/></marker></defs>`; };
 if (pos) pos.oninput = () => { UI.vpos = Object.assign({}, UI.vpos, {[e.id]: +pos.value}); ir(); let a = 0; for (const x of p.escenas) { if (x === e) break; a += x.dur; } UI.t = a + lt(); frame(); }; pintar();
 if (e.bloqueada) return; let d0 = null, tmp = null; const pt = ev => { const r = sv.getBoundingClientRect(); return [clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1)]; };
 sv.onpointerdown = ev => { ev.preventDefault(); sv.setPointerCapture(ev.pointerId); d0 = pt(ev); tmp = {t: UI.vtool || 'flecha', p: [d0, d0], c: ST.marca.color || '#FACC15', t0: +lt().toFixed(2)}; e.trazos = e.trazos || []; };
 sv.onpointermove = ev => { if (!tmp) return; tmp.p = [d0, pt(ev)]; const keep = e.trazos; e.trazos = keep.concat([tmp]); pintar(); e.trazos = keep; };
 sv.onpointerup = ev => { if (!tmp) return; const [a, b2] = tmp.p; if (Math.hypot(b2[0] - a[0], b2[1] - a[1]) > .02) { commit(p); e.trazos.push(tmp); guardar(); } tmp = null; pintarEditor(); }; }

/* ---------- CREATOR-INC-004 (aprobado por FAVIO, 3-dic): motor general + verticales, pedido por texto o voz, inicio de tres preguntas ---------- */
/* Motor general: proyectos, guion, escenas, línea de tiempo, render, narración, subtítulos, marca y exportación (todo este archivo salvo lo que registra la vertical).
   Vertical: el conocimiento de un tema (hoy solo fútbol): sus datos, tipos de escena propios, plantillas, temas que reconoce en un pedido y puntos clave.
   Sumar otro tema = registrar otra vertical con el mismo contrato, sin tocar el motor. No se construye ninguna otra vertical todavía. */
const MOTOR = {version: 1, verticales: {}, activa: 'futbol'};
function registrarVertical(id, def) { if (!id || !def || typeof def !== 'object') return false; MOTOR.verticales[id] = Object.assign({id}, def); return true; }
const vertical = () => MOTOR.verticales[MOTOR.activa];
const NORM = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/* temas que el pedido puede nombrar: cada uno dice qué escena arma, si hay datos gratis para respaldarlo y qué falta */
const TEMAS_FUTBOL = [
 {k: 'resultado', re: /por que (perdio|gano|empato|no gano|no pudo)|el resultado|como (gano|perdio)|que paso en el partido/, esc: ['datos'], tit: 'Qué pasó', pk: /^(Terminó|Al descanso|En el segundo)/},
 {k: 'defensa', re: /errores? defensiv|la defensa|defensiv|linea de (cuatro|tres|4|3)|la marca/, esc: ['pizarra', 'base'], tit: 'Los errores defensivos', falta: 'eventos del partido (goles con minuto, remates, pérdidas)'},
 {k: 'cambios', re: /sustituci|los cambios|cambio de|suplentes?|el banco/, esc: ['texto'], tit: 'Las sustituciones', falta: 'los cambios (quién salió, quién entró y en qué minuto)'},
 {k: 'banda', re: /(ataques?|juego|subidas?) por (la )?(derecha|izquierda|banda|afuera)|por (la )?derecha|por (la )?izquierda|las bandas|laterales|extremos/, esc: ['pizarra', 'banda'], tit: m => /izquierda/.test(m) ? 'Los ataques por izquierda' : /derecha/.test(m) ? 'Los ataques por derecha' : 'El juego por las bandas', falta: 'eventos con coordenadas (de qué lado atacó cada equipo)'},
 {k: 'delantero', re: /delantero|centrodelantero|centro delantero|el 9\b|el nueve|la punta/, esc: ['pizarra', 'profundidad'], tit: 'Los movimientos del delantero', falta: 'tracking de jugadores (posiciones en cada momento)'},
 {k: 'presion', re: /presion|pressing|presiona/, esc: ['pizarra', 'presion-alta'], tit: 'La presión'},
 {k: 'entre', re: /entre lineas/, esc: ['pizarra', 'entre-lineas'], tit: 'Los espacios entre líneas'},
 {k: 'carriles', re: /carriles?|medios? espacios?/, esc: ['pizarra', 'carriles'], tit: 'Los carriles'},
 {k: 'box', re: /cuadrado|\bbox\b/, esc: ['pizarra', 'box'], tit: 'El cuadrado en el medio'},
 {k: 'forma', re: /la forma|racha|como llega|como llegaba|ultimos partidos|momento del equipo/, esc: ['racha'], tit: 'Cómo llegaban', pk: /^(En los últimos|Racha)/},
 {k: 'dato', re: /\bun dato\b|el dato|estadistic|los numeros|cifras?/, esc: ['tarjeta'], tit: 'El dato'},
 {k: 'video', re: /mi (video|clip)|video propio|mis imagenes|lo que grabe/, esc: ['video'], tit: 'Mirá la jugada'},
 {k: 'conclusion', re: /conclusion|mi opinion|mi lectura|lo que pienso|mi vision/, esc: ['texto'], tit: 'Mi conclusión', opinion: true}];
registrarVertical('futbol', {nombre: 'Fútbol', tiposEscena: ['portada', 'datos', 'racha', 'pizarra', 'tarjeta', 'encuesta'], plantillas: PLANTILLAS, temas: TEMAS_FUTBOL, puntosClave, datos: {partido: datosPartido, demo: DEMO}, conceptos: CONCEPTOS, fuentes: ['football-data.org (plan gratuito)', 'Wyscout abierto, Mundial 2018 (CC BY 4.0, vía AD Tactical)']});
window.ADX.creatorMotor = {version: MOTOR.version, registrarVertical, verticales: () => Object.keys(MOTOR.verticales), activa: () => MOTOR.activa};

/* pedido por texto o voz → plan de borrador. Por reglas, sin IA paga: lo que no reconoce o no tiene datos lo dice. */
const NUMTXT = {un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, quince: 15, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, noventa: 90};
function interpretarPedido(txt, dp) { const n = NORM(txt), V2 = vertical(), out = {dur: null, temas: [], avisos: [], equipo: null, verbo: null, pregunta: ''};
 if (!n.trim()) return out;
 const md = /(\d+(?:[.,]\d+)?|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|cuarenta|cincuenta|sesenta|noventa)\s*(minutos?|mins?\b|segundos?|segs?\b|s\b)/.exec(n);
 if (md) { const v = NUMTXT[md[1]] ?? parseFloat(md[1].replace(',', '.')); out.dur = Math.round(/^min/.test(md[2]) ? v * 60 : v); }
 const vistos = new Set(); V2.temas.forEach(t => { const m = t.re.exec(n); if (m && !vistos.has(t.k)) { vistos.add(t.k); out.temas.push(Object.assign({}, t, {idx: m.index, tit: typeof t.tit === 'function' ? t.tit(m[0]) : t.tit})); } });
 out.temas.sort((a, b) => (a.k === 'conclusion') - (b.k === 'conclusion') || a.idx - b.idx);
 if (dp) { const eqs = [['L', dp.L], ['V', dp.V]].map(([k, e]) => [k, e, Math.max(n.indexOf(NORM(e.n)), n.indexOf(NORM(e.nl || e.n)))]).filter(x => x[2] >= 0).sort((a, b) => a[2] - b[2]);
  const mv = /\b(perdio|perdieron|gano|ganaron|empato|empataron|no pudo ganar)\b/.exec(n); if (mv) out.verbo = /perd|no pudo/.test(mv[1]) ? 'perdio' : /gan/.test(mv[1]) ? 'gano' : 'empato';
  const quien = eqs[0]?.[0] || (/\blocal\b/.test(n) ? 'L' : /\bvisitante\b/.test(n) ? 'V' : /este equipo|el equipo/.test(n) && out.verbo && dp.jugado ? (out.verbo === 'gano' ? (dp.gl > dp.gv ? 'L' : 'V') : out.verbo === 'perdio' ? (dp.gl < dp.gv ? 'L' : 'V') : null) : null);
  if (quien) out.equipo = quien;
  if (out.verbo && quien && dp.jugado) { const g = quien === 'L' ? dp.gl - dp.gv : dp.gv - dp.gl, real = g > 0 ? 'gano' : g < 0 ? 'perdio' : 'empato', nom = dp[quien].n;
   if (real !== out.verbo) out.avisos.push(['warn', `Pediste explicar por qué ${nom} ${out.verbo === 'gano' ? 'ganó' : out.verbo === 'perdio' ? 'perdió' : 'empató'}, pero según los datos ${nom} ${real === 'gano' ? 'ganó' : real === 'perdio' ? 'perdió' : 'empató'} (${dp.L.n} ${dp.gl}-${dp.gv} ${dp.V.n}). El borrador usa el resultado real. Si es tu lectura, aclaralo como opinión.`]); }
  if (out.verbo && quien) { const nom = dp[quien].n, real = dp.jugado ? ((quien === 'L' ? dp.gl - dp.gv : dp.gv - dp.gl) > 0 ? 'ganó' : (quien === 'L' ? dp.gl - dp.gv : dp.gv - dp.gl) < 0 ? 'perdió' : 'empató') : null; out.pregunta = real ? `¿Por qué ${real} ${nom}?` : `¿Qué tiene que hacer ${nom}?`; } }
 if (!out.pregunta) out.pregunta = (preguntasTitulo({plantilla: '', partido: dp, escenas: []})[0]) || '¿Qué explica esta idea?';
 out.temas.forEach(t => { if (t.falta) out.avisos.push(['info', `«${t.tit}»: la fuente gratuita no trae ${t.falta}. La escena queda armada para que la completes con tu observación (se rotula como interpretación o ilustrativo).`]); if (t.pk && !dp) out.avisos.push(['info', `«${t.tit}» necesita un partido elegido para traer datos.`]); });
 if (!out.temas.length) out.avisos.push(['info', 'No reconocí temas concretos en el pedido: armo una estructura básica (pregunta, dato, idea y cierre). Podés nombrar, por ejemplo: errores defensivos, cambios, ataques por derecha, presión, el delantero, la racha o tu conclusión.']);
 if (out.dur && out.dur > 600) out.avisos.push(['warn', `Pediste ${Math.round(out.dur / 60)} minutos: por ahora el máximo para exportar es 10:00. Ajusto el objetivo a 10 minutos.`]);
 return out; }
function planEscenas(I2, dp) { const L = [{tipo: 'portada', tit: 'Pregunta', texto: I2.pregunta}], pk = dp ? vertical().puntosClave({partido: dp, escenas: []}) : [];
 const temas = I2.temas.length ? I2.temas : [{k: 'resultado', esc: ['datos'], tit: dp ? 'Qué pasó' : 'El dato', pk: /^(Terminó|Al descanso|En el segundo|En los últimos)/}, {k: 'idea', esc: ['texto'], tit: 'La clave'}];
 temas.forEach(t => { const hechos = t.pk ? pk.filter(x => t.pk.test(x.t)).map(x => x.t) : []; L.push({tipo: t.esc[0], jugada: t.esc[1], tit: t.tit, texto: (hechos.length ? hechos.join(' ') + ' ' : '') + PH, opinion: !!t.opinion, falta: !!t.falta}); });
 L.push({tipo: 'cierre', tit: 'Cierre', texto: PH}); return L; }
function nuevoDesdePedido(w) { const dp0 = w.partido === 'demo' ? DEMO() : w.partido ? datosPartido(S.byId.get(w.partido)) : null, I2 = interpretarPedido(w.pedido, dp0), L = planEscenas(I2, dp0);
 const obj = clamp(w.dur && w.dur !== 'auto' ? +w.dur : I2.dur || 60, 15, 600);
 const p = nuevoProyecto({nombre: (w.nombre || '').trim() || I2.pregunta.slice(0, 80), partido: w.partido === 'demo' ? 'demo' : w.partido ? S.byId.get(w.partido) : null, plantilla: 'blanco', formato: w.formato, tono: w.tono});
 p.plantilla = 'pedido'; p.pedido = {texto: String(w.pedido).slice(0, 1200), f: new Date().toISOString(), temas: I2.temas.map(t => t.k), avisos: I2.avisos.map(a => a[1])}; p.objetivo = obj;
 p.escenas = L.map(x => { const e = escena(x.tipo, {jugada: x.jugada}); e.titulo = x.tit; e.tituloAuto = true; if (x.tipo === 'portada') { e.titulo = I2.pregunta; e.tituloAuto = false; } if (x.opinion) e.opinion = true; return e; });
 if (dp0 && !dp0.jugado) p.escenas.forEach(e => { if (e.tipo === 'datos') e.metricas = dp0.metricas.map(m => m.k); });
 p.guion = L.map(x => `[${x.tit}]\n${x.texto}`).join('\n\n'); repartirGuion(p, true);
 const base = p.escenas.reduce((a, e) => a + e.dur, 0), k = obj / (base || 1); p.escenas.forEach(e => { e.dur = clamp(Math.round(e.dur * k * 2) / 2, 3, 60); });
 guardarVersion(p, 'Borrador armado desde el pedido'); guardarYa(); return p; }
function pintarPlanPedido() { const el = $q('#cs-plan'); if (!el) return; const w = UI.wiz, t = (w.pedido || '').trim(); const bc = $q('[data-cs="crear"]'); if (bc) bc.innerHTML = `${I('film', 16)} ${t ? 'Armar el borrador' : 'Crear y abrir el editor'}`;
 if (!t) { el.innerHTML = ''; return; } const dp = w.partido === 'demo' ? DEMO() : w.partido ? datosPartido(S.byId.get(w.partido)) : null, I2 = interpretarPedido(t, dp), L = planEscenas(I2, dp), dur = w.dur && w.dur !== 'auto' ? +w.dur : Math.min(I2.dur || 60, 600);
 el.innerHTML = `<div class="pl-box"><span class="cs-k">Lo que entendí</span><p><b>${h(I2.pregunta)}</b> · ${mmss0(dur)}${I2.equipo && dp ? ` · foco en ${h(dp[I2.equipo].n)}` : ''}</p>
 <ol class="pl-l">${L.map(x => `<li><i style="--c:${TIPOS[x.tipo][2]}">${I(TIPOS[x.tipo][1], 13)}</i><span>${h(x.tit)}</span><small>${TIPOS[x.tipo][0]}${x.opinion ? ' · opinión' : x.falta ? ' · sin datos: lo completás vos' : ''}</small></li>`).join('')}</ol>
 ${I2.avisos.map(([k2, m]) => `<p class="cs-alert ${k2}">${h(m)}</p>`).join('')}<p class="cs-nota">Se interpreta con reglas, sin IA paga. El borrador es editable y no inventa cifras: los datos salen del partido elegido.</p></div>`; }

/* lecturas del guion que contradicen el resultado ("X perdió" cuando X ganó). La opinión se permite, pero se avisa. */
function contradicciones(p) { const d = p.partido, out = []; if (!d || !d.jugado) return out; const G = NORM(p.guion.replace(/\[[^\]]*\]/g, ' '));
 [['L', d.L, d.gl - d.gv], ['V', d.V, d.gv - d.gl]].forEach(([k, e, g]) => { const nm = NORM(e.n); if (nm.length < 3) return; const re = new RegExp(nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+(no\\s+)?(gano|perdio|empato|vencio|cayo)\\b', 'g'); let m;
  while ((m = re.exec(G))) { const neg = !!m[1], v = m[2], dice = /gano|vencio/.test(v) ? 1 : /perdio|cayo/.test(v) ? -1 : 0, real = Math.sign(g); if ((!neg && dice !== real) || (neg && dice === real)) out.push(`“${e.n} ${neg ? 'no ' : ''}${v.replace('gano', 'ganó').replace('perdio', 'perdió').replace('empato', 'empató').replace('vencio', 'venció').replace('cayo', 'cayó')}”: el resultado fue ${d.L.n} ${d.gl}-${d.gv} ${d.V.n}.`); } });
 return [...new Set(out)]; }

/* ---------- X06 H21 · glosario vivo leído del Knowledge Bank (data/kb.json). Un término nuevo en el banco aparece sin tocar código. ---------- */
const KB = {st: 'idle', d: null, err: ''};
const enLang = () => S.cfg?.lang === 'en';
function cargarKB() { if (KB.st !== 'idle') return; KB.st = 'cargando';
 fetch('data/kb.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
  .then(d => { if (!d || !Array.isArray(d.entradas)) throw new Error('formato'); KB.d = d; KB.st = 'ok'; }).catch(e => { KB.st = 'error'; KB.err = String(e?.message || e); }).finally(pintarGlo); }
const kbNombre = (e, en) => { const c = e.concepto || {}; return typeof c === 'string' ? c : (en && c.en) || c.es || c.en || e.id; };
function kbBusca(nombre) { if (KB.st !== 'ok' || !nombre) return null; const n = normT(nombre); if (n.length < 2) return null;
 return KB.d.entradas.find(e => { if (e.tipo !== 'concepto') return false; const c = e.concepto || {}, L = [c.es, c.en, String(c.es || '').split('(')[0], (/\(([^)]+)\)/.exec(c.es || '') || [])[1]].filter(Boolean).map(normT).filter(x => x.length >= 2); return L.some(x => n === x || n.startsWith(x + ' ') || n.startsWith(x + ' (') || n.startsWith(x + ' ·')); }) || null; }
const kbTx = (e, k, en) => { const t = en && e.traducciones?.en?.[k]; return t ? {t: String(t), lang: 'en'} : {t: String(e[k] || ''), lang: 'es'}; };
const urlOk = u => /^https?:\/\//i.test(String(u || '')) ? String(u) : '';
function htmlKbFicha(e) { if (!e) return ''; const en = enLang(), F = KB.d.fuentes || {};
 return `<div class="cs-alert info kb-def"><b>${en ? 'Knowledge Bank definition' : 'Definición del Knowledge Bank'} · ${h(kbNombre(e, en))}</b><br>${(x => `<span lang="${x.lang}">${h(x.t)}</span>`)(kbTx(e, 'definicion', en))}${(e.fuentes || []).length ? `<br><small>${en ? 'Sources' : 'Fuentes'}: ${(e.fuentes || []).map(id => F[id] ? h(F[id].org || F[id].autor || id) : h(id)).join(' · ')} · ${en ? 'confidence' : 'confianza'} ${h(e.confianza || '—')}</small>` : ''}</div>`; }
const GLO = {q: '', tipo: 'concepto', cat: ''};
const TIPO_KB = {concepto: ['Conceptos', 'Concepts'], patron: ['Patrones', 'Patterns'], caso: ['Casos', 'Cases']};
function vGlosario() { cargarKB(); const en = enLang();
 return marco('glosario', `<h1 class="cs-h1">${en ? 'Glossary' : 'Glosario'}</h1><p class="cs-sub">${en ? 'Terms, patterns and cases from the AnalyticData Knowledge Bank, with their sources. It updates on its own when the bank grows.' : 'Términos, patrones y casos del Knowledge Bank de AnalyticData, con sus fuentes. Se actualiza solo cuando crece el banco.'}</p>
 <div class="glo-bar" data-no-traducir><label class="cs-lab grow">${en ? 'Search' : 'Buscar'}<input type="search" id="cs-glo-q" value="${h(GLO.q)}" placeholder="${en ? 'PPDA, pressing, half-spaces…' : 'PPDA, presión, intervalos…'}" autocomplete="off"></label>
 <div class="cs-seg" role="group" aria-label="${en ? 'Type' : 'Tipo'}">${Object.entries(TIPO_KB).map(([k, n]) => `<button class="cs-sg ${GLO.tipo === k ? 'on' : ''}" data-cs="glotipo" data-k="${k}" aria-pressed="${GLO.tipo === k}">${en ? n[1] : n[0]}</button>`).join('')}</div></div>
 <div id="cs-glo" data-no-traducir aria-live="polite"></div>`); }
function pintarGlo() { const el = $q('#cs-glo'); if (!el) return; const en = enLang();
 if (KB.st !== 'ok') { el.innerHTML = KB.st === 'error' ? `<p class="cs-alert warn">${en ? 'The glossary could not be loaded' : 'No se pudo cargar el glosario'} (${h(KB.err)}).</p>` : `<p class="cs-nota">${en ? 'Loading the Knowledge Bank…' : 'Cargando el Knowledge Bank…'}</p>`; return; }
 const d = KB.d, F = d.fuentes || {}, q = normT(GLO.q), todas = d.entradas.filter(e => e.tipo === GLO.tipo), cats = [...new Set(todas.map(e => e.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
 if (GLO.cat && !cats.includes(GLO.cat)) GLO.cat = '';
 const L = todas.filter(e => (!GLO.cat || e.categoria === GLO.cat) && (!q || normT([e.concepto?.es, e.concepto?.en, e.categoria, e.definicion, e.explicacion, e.traducciones?.en?.definicion, e.traducciones?.en?.explicacion].join(' ')).includes(q))).sort((a, b) => kbNombre(a, en).localeCompare(kbNombre(b, en), 'es'));
 el.innerHTML = `<div class="ac-t glo-cats"><button class="cs-chip ${GLO.cat ? '' : 'on'}" data-cs="glocat" data-k="">${en ? 'All' : 'Todas'} (${todas.length})</button>${cats.map(c => `<button class="cs-chip ${GLO.cat === c ? 'on' : ''}" data-cs="glocat" data-k="${h(c)}">${h(c)}</button>`).join('')}</div>
 <p class="cs-nota">${L.length} ${en ? 'of' : 'de'} ${d.entradas.length} ${en ? 'entries' : 'entradas'} · ${h(d.nombre || 'Knowledge Bank')} v${h(d.version || '')} · ${h(d.fecha || '')}${en && L.some(e => !e.traducciones?.en?.definicion) ? ' · Entries without an English definition show the Spanish text for now.' : ''}</p>
 <div class="glo-l">${L.map(e => { const c = e.concepto || {}, alt = en ? c.es : c.en, fu = (e.fuentes || []).map(id => F[id] ? {id, ...F[id]} : {id, titulo: id});
  return `<article class="glo-c" id="kb-${h(e.id)}"><header><h3>${h(kbNombre(e, en))}</h3>${alt && alt !== kbNombre(e, en) ? `<span class="glo-alt" lang="${en ? 'es' : 'en'}">${h(alt)}</span>` : ''}</header>
  <div class="glo-m"><span class="ac-e">${h(e.categoria || '')}</span>${e.confianza ? `<span class="ac-e ${/alta/i.test(e.confianza) ? 'ok' : /media/i.test(e.confianza) ? 'op' : 'warn'}">${en ? 'Confidence' : 'Confianza'}: ${h(e.confianza)}</span>` : ''}${e.estado_validacion ? `<span class="ac-e">${h(String(e.estado_validacion).slice(0, 60))}</span>` : ''}<small>${h(e.id)}</small></div>
  ${(x => x.t ? `<p lang="${x.lang}">${h(x.t)}</p>` : '')(kbTx(e, 'definicion', en))}${(x => x.t ? `<p class="glo-x" lang="${x.lang}">${h(x.t)}</p>` : '')(kbTx(e, 'explicacion', en))}
  ${fu.length ? `<details><summary>${en ? 'Sources' : 'Fuentes'} (${fu.length})</summary><ul>${fu.map(f => `<li>${urlOk(f.url) ? `<a href="${h(urlOk(f.url))}" target="_blank" rel="noopener noreferrer">${h(f.titulo || f.id)}</a>` : h(f.titulo || f.id)}${f.org || f.autor ? ' · ' + h(f.autor || f.org) : ''}${f.fecha ? ' · ' + h(f.fecha) : ''}${f.licencia ? `<br><small>${h(f.licencia)}</small>` : ''}</li>`).join('')}</ul></details>` : ''}</article>`; }).join('') || `<p class="cs-nota">${en ? 'Nothing matches that search.' : 'No hay resultados para esa búsqueda.'}</p>`}</div>`; }

/* X06 · primer paso de inglés en Creator: frases fijas de la interfaz (el sistema común traduce el DOM; el video sigue en español) */
if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Inicio de Creator Studio': 'Creator Studio home', 'Nuevo proyecto': 'New project', 'Mis proyectos': 'My projects', 'Editor de video': 'Video editor', 'Partidos y datos': 'Matches and data', 'Post-partido Champions': 'Champions post-match', 'Plantillas': 'Templates', 'Marca e identidad': 'Brand and identity', 'Exportaciones': 'Exports', 'Estado del módulo': 'Module status', 'Glosario': 'Glossary',
 'Próximas fases': 'Coming next', 'Reconstrucciones 3D': '3D reconstructions', 'Asistente editorial IA': 'AI editorial assistant', 'Planes y créditos': 'Plans and credits', 'Fase 3': 'Phase 3', 'Fase 4': 'Phase 4', 'Fase 6': 'Phase 6', 'Transformá datos de fútbol en historias visuales.': 'Turn football data into visual stories.',
 '1 · ¿Qué contenido querés crear?': '1 · What do you want to create?', '2 · ¿Qué información querés usar?': '2 · What information do you want to use?', '3 · ¿Cómo lo querés presentar?': '3 · How do you want to present it?', 'Contalo con tus palabras, o dictalo': 'Tell it in your own words, or dictate it', 'Sin partido (idea propia o tema general)': 'No match (your own idea or a general topic)', 'Al exportar podés sacar 16:9 y 9:16 a la vez.': 'When exporting you can get 16:9 and 9:16 at once.', 'Duración': 'Length', 'Tono': 'Tone', 'Más opciones': 'More options', 'Nombre del proyecto': 'Project name', 'Cambiar': 'Change', 'Armar el borrador': 'Build the draft', 'Crear proyecto': 'Create project', 'Lo que entendí': 'What I understood',
 'Guion': 'Script', 'Dividir en escenas': 'Split into scenes', 'Puntos clave': 'Key points', 'Teleprompter': 'Teleprompter', 'Guion en 7 pasos': '7-step script', 'Insertar estructura': 'Insert structure', 'Dictar': 'Dictate', 'Subtítulos .srt': '.srt subtitles', 'Narración': 'Voice-over', 'Importar narración': 'Import voice-over', 'Rótulo en pantalla': 'On-screen label', 'Título en pantalla': 'On-screen title', 'Duración (s)': 'Length (s)', 'Tipo': 'Type', 'Duración buscada': 'Target length',
 'Hecho observado': 'Observed fact', 'Estadística verificada': 'Verified statistic', 'Hecho': 'Fact', 'Estadística': 'Statistic', 'Medido': 'Measured', 'Aproximado': 'Approximate', 'Modelo': 'Model', 'Ilustrativo': 'Illustrative', 'Sin datos': 'No data', 'Afirmación en pantalla': 'On-screen claim', 'Origen del dato': 'Data origin', 'Interpretación': 'Interpretation', 'Hipótesis': 'Hypothesis', 'Recomendación': 'Recommendation', 'Simulación': 'Simulation', 'Cifra sin respaldo': 'Unbacked figure', 'Sin escribir': 'Not written', 'Falta en el guion': 'Missing from the script', 'Opcional para esta duración': 'Optional for this length',
 'Gancho-pregunta': 'Hook question', 'Contexto': 'Context', 'Mecanismo': 'Mechanism', 'Evidencia': 'Evidence', 'Contraejemplo o matiz': 'Counter-example or nuance', 'Alternativa': 'Alternative', 'Conclusión propia': 'Your own conclusion', 'Título honesto': 'Honest title', 'Títulos en forma de pregunta': 'Question-style titles', 'Recorrido': 'Tour'});

/* ---------- enrutador del módulo ---------- */
const VISTAS = {'': vInicio, nuevo: vNuevo, proyectos: vProyectos, editor: vEditor, partidos: vPartidos, plantillas: vPlantillas, marca: vMarca, exportaciones: vExportaciones, glosario: vGlosario, estado: vEstado};
V.creator = (arg = '') => { const [k, extra] = String(arg || '').split(/-(.+)/); if (k === 'postpartido') return vPost(extra); if (k === 'desde' && extra) { const m = S.byId.get(+extra); if (m && UI.wiz.origen !== m.id) { UI.wiz.partido = m.id; UI.wiz.origen = m.id; UI.wiz.plantilla = jugado(m) ? 'resumen' : 'previa'; } return vNuevo(); } return (VISTAS[k] || vInicio)(); };
window.ADX.despues = despues;
function despues() { if (UI.playing) pausa(); if (UI.tp?.open) cerrarTP(); const hh = location.hash.slice(1), on = hh === 'creator' || hh.startsWith('creator-'); document.body.classList.toggle('cs-on', on); if (!on) { cerrarTour(false); botonDesdeAnalytic(hh); return; }
 pintarEstadoGuardado(); if ($q('#cs-ed')) pintarEditor(); animarHero(); miniaturas(); pintarMarca(); pintarPP(); pintarGlo(); tourDespues(); }
/* Puente Analytic → Creator (punto 4 del plan): franja "Crear video con estos datos" en la ficha del partido. Solo se agrega al DOM; no toca app.js. */
function botonDesdeAnalytic(hh) { const m = /^partido-(\d+)/.exec(hh || ''); if (!m) return; const p = S.byId.get(+m[1]), cab = document.querySelector('main section.acab'); if (!p || !cab || document.getElementById('cs-desde')) return;
 const en = S.cfg?.lang === 'en', j = jugado(p), d = document.createElement('aside'); d.id = 'cs-desde'; d.className = 'cs-desde'; d.setAttribute('aria-label', en ? 'Create a video with AD Creator Studio' : 'Crear un video con AD Creator Studio');
 d.innerHTML = `<span class="cs-desde-ic" aria-hidden="true">${I('film', 20)}</span><div class="cs-desde-tx"><b>${en ? 'Make a video about this match' : 'Hacé un video de este partido'}</b><span>${en ? (j ? 'AD Creator Studio opens a match-review project with the real figures already loaded, labelled with their source.' : 'AD Creator Studio opens a preview project with recent form already loaded, labelled with its source.') : (j ? 'AD Creator Studio abre un proyecto de resumen con las cifras reales ya cargadas y rotuladas con su origen.' : 'AD Creator Studio abre un proyecto de previa con la forma reciente ya cargada y rotulada con su origen.')}</span></div><a class="btn pri cs-desde-btn" href="#creator-desde-${p.id}">${en ? 'Create video with this data' : 'Crear video con estos datos'}</a>`;
 d.querySelector('a').addEventListener('click', () => { UI.wiz.origen = null; }); cab.insertAdjacentElement('afterend', d); }
function pintarMarca() { const mc = $q('#cs-marca-cv'); if (!mc) return; const p = demoProyecto(true), c = mc.getContext('2d'); c.save(); c.scale(mc.width / 1280, mc.height / 720); dibujar(c, p, 2.4, 1280, 720); c.restore(); }
function irEditor() { UI.sel = 0; UI.t = 0; UI.kf = 0; UI.hist = []; UI.fut = []; if (location.hash === '#creator-editor') render(); else location.hash = 'creator-editor'; }

/* ---------- eventos (delegados, solo dentro de .cs) ---------- */
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs') || b.disabled) return; const a = b.dataset.cs, p = proy();
 if (b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
 if (a === 'dictar') { const d = DIC.ns; if (!d) return; if (DIC.st !== 'idle') { d.stop().catch(() => {}); return; } DIC.msg = ''; DIC.target = b.dataset.dt || '#cs-gt'; const m = $q(DIC.target === '#cs-ped' ? '#cs-dicp2' : '#cs-dicp'); if (m) m.textContent = 'Pidiendo permiso para el micrófono…'; d.start().catch(err => { DIC.msg = DIC_MSG[err?.code] ?? ''; if (err?.code === 'unavailable') DIC.ns = null; pintarDictado(); }); return; }
 if (a === 'quitarlogo') { if (!confirm('¿Quitar el logo de tus videos?')) return; ST.marca.logo = null; guardarYa(); render(); return; }
 if (a === 'srt') { if (p) descargarSRT(p); return; }
 if (a === 'ppcrear') { const x = S.byId.get(+b.dataset.id); if (!x) return; const d = borradorPP(x, true); ST.proyectos.unshift(d); ST.actual = d.id; guardarVersion(d, 'Borrador automático post-partido'); guardarYa(); irEditor(); return; }
 if (a === 'demo') { const d = demoProyecto(false); ST.proyectos.unshift(d); ST.actual = d.id; guardarYa(); irEditor(); return; }
 if (a === 'elegirp') { const id = b.dataset.id === 'demo' ? 'demo' : +b.dataset.id;
  if (UI.pick === 'editor' && p && $q('#cs-ed')) { commit(p); p.partido = id === 'demo' ? DEMO() : datosPartido(S.byId.get(id)); p.escenas.forEach(e => { if (e.tipo === 'datos') e.metricas = null; }); if (!p.nombre || /vs/.test(p.nombre)) p.nombre = `${p.partido.L.n} vs ${p.partido.V.n}`; UI.pick = null; $q('#cs-dlg').innerHTML = ''; guardar(); pintarEditor(); return; }
  if (location.hash.startsWith('#creator-partidos')) { UI.wiz.partido = id; location.hash = 'creator-nuevo'; return; } UI.wiz.partido = id; render(); return; }
 if (a === 'wizsinp') { UI.wiz.partido = null; render(); return; }
 if (a === 'wizt') { UI.wiz.plantilla = b.dataset.k; $$q('[data-cs="wizt"]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
 if (a === 'wizf') { UI.wiz.formato = b.dataset.v; $$q('[data-cs="wizf"]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
 if (a === 'crear' && (UI.wiz.pedido || '').trim()) { const w = UI.wiz; w.nombre = $q('#cs-wn')?.value || ''; nuevoDesdePedido(w); UI.wiz.partido = null; UI.wiz.origen = null; UI.wiz.pedido = ''; irEditor(); return; }
 if (a === 'glotipo' || a === 'glocat') { if (a === 'glotipo') { GLO.tipo = b.dataset.k; GLO.cat = ''; document.querySelectorAll('[data-cs="glotipo"]').forEach(x => { const on = x.dataset.k === GLO.tipo; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); } else GLO.cat = b.dataset.k; pintarGlo(); return; }
 if (a === 'pedej') { UI.wiz.pedido = b.dataset.v; const ta = $q('#cs-ped'); if (ta) ta.value = b.dataset.v; pintarPlanPedido(); return; }
 if (a === 'crear') { const w = UI.wiz; nuevoProyecto({nombre: ($q('#cs-wn')?.value || '').trim(), partido: w.partido === 'demo' ? 'demo' : w.partido ? S.byId.get(w.partido) : null, plantilla: w.plantilla, formato: w.formato, tono: w.tono}); if (w.dur && w.dur !== 'auto') { const p2 = proy(); if (p2) { p2.objetivo = +w.dur; const T2 = PLANTILLAS.find(t => t.k === p2.plantilla); if (T2?.concepto && p2.guion === T2.guion) { p2.guion = guionPasos(p2.objetivo); repartirGuion(p2, true); } guardarYa(); } } UI.wiz.partido = null; UI.wiz.origen = null; irEditor(); return; }
 if (a === 'usart') { UI.wiz.plantilla = b.dataset.k; location.hash = 'creator-nuevo'; return; }
 if (a === 'abrir') { ST.actual = b.dataset.id; guardarYa(); irEditor(); return; }
 if (a === 'duplicar') { const q = ST.proyectos.find(x => x.id === b.dataset.id); if (!q) return; const c2 = JSON.parse(JSON.stringify(q)); c2.id = uid(); c2.nombre = q.nombre + ' (copia)'; c2.creado = c2.actualizado = new Date().toISOString(); c2.exportado = false;
  if (q.narr) { try { const bl = await idbGet(q.id); if (bl) await idbPut(c2.id, bl); else c2.narr = null; } catch (e) { c2.narr = null; } } ST.proyectos.unshift(c2); guardarYa(); render(); aviso('Proyecto duplicado.'); return; }
 if (a === 'borrar') { const q = ST.proyectos.find(x => x.id === b.dataset.id); if (!q || !confirm(`¿Borrar “${q.nombre}”? No se puede deshacer.`)) return; ST.proyectos = ST.proyectos.filter(x => x !== q); if (ST.actual === q.id) ST.actual = ST.proyectos[0]?.id || null; localStorage.removeItem(VKEY + q.id); idbDel(q.id).catch(() => {}); guardarYa(); render(); return; }
 if (a === 'versiones') { dlgVersiones(b.dataset.id); return; }
 if (a === 'vguardar') { const q = ST.proyectos.find(x => x.id === b.dataset.id); if (q) { guardarVersion(q, 'Guardada a mano'); dlgVersiones(q.id); } return; }
 if (a === 'vrest') { const q = ST.proyectos.find(x => x.id === b.dataset.id), v = versiones(b.dataset.id)[+b.dataset.i]; if (!q || !v) return; guardarVersion(q, 'Antes de restaurar'); const r = JSON.parse(v.p); r.narr = q.narr; Object.keys(q).forEach(k => delete q[k]); Object.assign(q, r); guardarYa(); $q('#cs-dlg').innerHTML = ''; if ($q('#cs-ed')) { UI.hist = []; UI.fut = []; pintarEditor(); } else render(); aviso('Versión restaurada.'); return; }
 if (a === 'cerrar') { if (UI.grabando) return; $q('#cs-dlg').innerHTML = ''; UI.pick = null; return; }
 if (a === 'color') { ST.marca.color = b.dataset.v; $$q('[data-cs="color"]').forEach(x => x.setAttribute('aria-pressed', x === b)); guardar(); pintarMarca(); return; }
 if (!p) return;
 if (a === 'fmt') { if (p.formato === b.dataset.v) return; commit(p); p.formato = b.dataset.v; guardar(); const enDlg = b.closest('.cs-modal'); pintarEditor(); if (enDlg) dlgExport(); return; }
 if (a === 'res') { UI.exp = Object.assign({}, UI.exp, {res: +b.dataset.v}); dlgExport(); return; }
 if (a === 'play') { UI.playing ? pausa() : play(); return; }
 if (a === 'subt') { commit(p); p.subt = !p.subt; guardar(); pintarEditor(); return; }
 if (a === 'mute') { commit(p); p.narr.mute = !p.narr.mute; guardar(); pausa(); pintarEditor(); return; }
 if (a === 'undo' || a === 'redo') { pausa(); deshacer(p, a === 'redo'); return; }
 if (a === 'exportar') { cerrarTour(false); pausa(); dlgExport(); return; }
 if (a === 'grabar') { b.disabled = true; await exportar(); pintarEditorSuave(); return; }
 if (a === 'cancelar') { UI.cancelar = true; return; }
 if (a === 'descargar') { descargar(+(b.dataset.i || 0)); return; }
 if (a === 'paso') { const id = b.dataset.id; if (id === 'exp') { dlgExport(); return; } const el = document.getElementById(id); el?.scrollIntoView({behavior: 'smooth', block: 'center'}); el?.classList.add('flash'); setTimeout(() => el?.classList.remove('flash'), 900); return; }
 if (a === 'cambiarp') { dlgPartido(); return; }
 if (a === 'add') { commit(p); const e = escena(b.dataset.t, {jugada: b.dataset.j}); p.escenas.splice(UI.sel + 1, 0, e); UI.sel++; UI.kf = 0; seekEscena(p); guardar(); pintarEditor(); return; }
 if (a === 'mover') { const d = +b.dataset.d, j = UI.sel + d; if (j < 0 || j >= p.escenas.length) return; commit(p); [p.escenas[UI.sel], p.escenas[j]] = [p.escenas[j], p.escenas[UI.sel]]; UI.sel = j; seekEscena(p); guardar(); pintarEditor(); return; }
 if (a === 'dupe') { commit(p); const c2 = JSON.parse(JSON.stringify(p.escenas[UI.sel])); c2.id = uid(); c2.bloqueada = false; p.escenas.splice(UI.sel + 1, 0, c2); UI.sel++; seekEscena(p); guardar(); pintarEditor(); return; }
 if (a === 'del') { if (p.escenas.length < 2) return; commit(p); p.escenas.splice(UI.sel, 1); UI.sel = Math.max(0, UI.sel - 1); seekEscena(p); guardar(); pintarEditor(); return; }
 if (a === 'lock') { commit(p); p.escenas[UI.sel].bloqueada = !p.escenas[UI.sel].bloqueada; guardar(); pintarEditor(); return; }
 if (a === 'kf') { UI.kf = +b.dataset.i; pintarEditor(); previewEscenaKf(p, p.escenas[UI.sel]); return; }
 if (a === 'kfadd') { const z = p.escenas[UI.sel].piz; commit(p); z.kf.splice(UI.kf + 1, 0, JSON.parse(JSON.stringify(z.kf[UI.kf]))); UI.kf++; p.escenas[UI.sel].dur = Math.min(60, p.escenas[UI.sel].dur + 3); guardar(); pintarEditor(); previewEscenaKf(p, p.escenas[UI.sel]); return; }
 if (a === 'kfdel') { const z = p.escenas[UI.sel].piz; if (z.kf.length <= 2) return; commit(p); z.kf.splice(UI.kf, 1); UI.kf = Math.max(0, UI.kf - 1); guardar(); pintarEditor(); return; }
 if (a === 'dividir') { commit(p); const r = repartirGuion(p, false); guardarVersion(p, 'Guion dividido en escenas'); guardar(); UI.t = 0; pintarEditor(); aviso(`Guion dividido: ${r.parrafos} partes${r.nuevas ? `, ${r.nuevas} escenas nuevas` : ''}. Las bloqueadas no cambiaron.`); return; }
 if (a === 'estructura') { const T = PLANTILLAS.find(t => t.k === p.plantilla) || PLANTILLAS[0]; if (p.guion.trim() && !confirm('Se agrega la estructura al final de tu guion. ¿Seguimos?')) return; commit(p); p.guion = (p.guion.trim() ? p.guion.trim() + '\n\n' : '') + (T.guion || PLANTILLAS[0].guion); guardar(); $q('#cs-gt').value = p.guion; pintarGuionInfo(); return; }
 if (a === 'actos') { dlgActos(); return; }
 if (a === 'puntos') { dlgPuntos(); return; }
 if (a === 'pkins') { const L = puntosClave(p), sel = $$q('[data-pk]').filter(x => x.checked).map(x => L[+x.dataset.pk]?.t).filter(Boolean); if (!sel.length) return; commit(p); p.guion = (p.guion.trim() ? p.guion.trim() + '\n\n' : '') + '[Puntos clave]\n' + sel.join(' '); guardar(); const g = $q('#cs-gt'); if (g) g.value = p.guion; pintarGuionInfo(); $q('#cs-dlg').innerHTML = ''; aviso(`Se agregaron ${sel.length} puntos clave al guion.`); return; }
 if (a === 'tour') { pausa(); if (TU.open) cerrarTour(true); else abrirTour(b); return; }
 if (a === 'tp') { cerrarTour(false); pausa(); abrirTP(); return; }
 if (a === 'tpcerrar') { pausa(); cerrarTP(); return; }
 if (a === 'tpplay') { UI.playing ? pausa() : play(); setTimeout(() => tpActualizar(), 30); return; }
 if (a === 'tpini') { pausa(); UI.t = 0; frame(); tpActualizar(true); return; }
 if (a === 'tpfs') { UI.tp.fs = clamp(UI.tp.fs + (+b.dataset.d) * 4, 20, 64); const t2 = $q('#cs-tptx'); if (t2) t2.style.setProperty('--fs', UI.tp.fs + 'px'); tpActualizar(true); return; }
 if (a === 'tpesp') { UI.tp.espejo = !UI.tp.espejo; b.setAttribute('aria-pressed', UI.tp.espejo); $q('#cs-tptx')?.classList.toggle('esp', UI.tp.espejo); return; }
 if (a === 'tpgo') { pausa(); if (UI.tpCd) clearInterval(UI.tpCd); let n = 3; const cd = $q('#cs-tpcd'); if (cd) cd.textContent = n; UI.tpCd = setInterval(() => { n--; const c2 = $q('#cs-tpcd'); if (n > 0) { if (c2) c2.textContent = n; return; } clearInterval(UI.tpCd); UI.tpCd = null; if (c2) c2.textContent = ''; if (UI.tp?.open) play(); }, 1000); return; }
 if (a === 'preset') { const P2 = PRESETS.find(x => x[0] === b.dataset.v); if (!P2) return; if (p.formato !== P2[2]) { commit(p); p.formato = P2[2]; guardar(); pintarEditor(); } UI.exp = {res: 1080, dual: P2[3]}; UI.pubRed = {shorts: 'shorts', youtube: 'youtube', ig: 'ig', ambos: 'youtube'}[P2[0]]; dlgExport(); return; }
 if (a === 'publicar') { dlgPublicar(); return; }
 if (a === 'pubred') { UI.pubRed = b.dataset.v; dlgPublicar(); return; }
 if (a === 'pubcopiar') { copiarPub(); return; }
 if (a === 'pubbajar') { bajarPub(); return; }
 if (a === 'vtool') { UI.vtool = b.dataset.v; $$q('[data-cs="vtool"]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
 if (a === 'vdel') { const e = p.escenas[UI.sel]; if (!e?.trazos?.length) return; commit(p); e.trazos.pop(); guardar(); pintarEditor(); return; }
 if (a === 'vquitar') { const e = p.escenas[UI.sel]; if (!e?.vid || !confirm('¿Quitar el video de esta escena? Los dibujos también se borran.')) return; commit(p); e.vid = null; e.trazos = []; guardar(); pintarEditor(); return; }
 if (a === 'actosins') { commit(p); const n = insertarPasos(p); if (n) { guardar(); const g = $q('#cs-gt'); if (g) g.value = p.guion; pintarGuionInfo(); aviso(`Se agregaron ${n} pasos. Completalos con tus palabras y después tocá “Dividir en escenas”.`); } dlgActos(); return; }
 if (a === 'actotit') { commit(p); const q = b.dataset.q; p.nombre = q.slice(0, 80); const pt = p.escenas.find(x => x.tipo === 'portada'); if (pt && !pt.bloqueada) { pt.titulo = q; pt.tituloAuto = false; } guardar(); $q('#cs-dlg').innerHTML = ''; pintarEditor(); aviso('Título aplicado al proyecto y a la portada.'); return; }
 if (a === 'dual') { UI.exp = Object.assign({res: 720}, UI.exp, {dual: b.dataset.v === '1'}); dlgExport(); return; }
 if (a === 'ajustar') { ajustarANarr(p); return; }
 if (a === 'quitarnarr') { if (!confirm('¿Quitar la narración de este proyecto?')) return; commit(p); p.narr = null; idbDel(p.id).catch(() => {}); if (AU[p.id]?.url) URL.revokeObjectURL(AU[p.id].url); delete AU[p.id]; guardar(); pintarEditor(); return; }
 if (a === 'zoom') { UI.zoom = clamp(UI.zoom * (+b.dataset.d > 0 ? 1.4 : 1 / 1.4), .4, 5); $q('#cs-tl').innerHTML = timeline(p); dibujarTL(); frame(); return; }
});
function pintarEditorSuave() { const st = $q('#cs-expst')?.innerHTML; const dl = $q('#cs-dlg')?.innerHTML; pintarEditor(); if (dl && $q('#cs-dlg')) { $q('#cs-dlg').innerHTML = dl; } }
function seekEscena(p) { let a = 0; for (let i = 0; i < UI.sel; i++) a += p.escenas[i].dur; UI.t = a + Math.min(1.2, p.escenas[UI.sel]?.dur / 2 || 0); }
document.addEventListener('change', ev => { if (ev.target.id === 'pp-sel') { location.hash = 'creator-postpartido-' + ev.target.value; return; } });
document.addEventListener('change', ev => { const t = ev.target; if (!t.closest || !t.closest('.cs')) return; const p = proy(), d = t.dataset;
 if (d.csf) { UI.pf[d.csf] = t.value; const L = $q('#cs-mlist'); if (L) L.innerHTML = buscarPartidos().map(filaPartido).join('') || '<p class="cs-sub">No hay partidos con esos filtros.</p>'; return; }
 if (d.cs === 'sinpartido') { UI.wiz.partido = t.checked ? 0 : null; render(); return; }
 if (d.cs === 'wiztono') { UI.wiz.tono = t.value; return; }
 if (d.cs === 'wizdur') { UI.wiz.dur = t.value; pintarPlanPedido(); return; }
 if (d.cs === 'logo') { subirLogo(t.files[0]); t.value = ''; return; }
 if (d.csm) { ST.marca[d.csm] = t.type === 'checkbox' ? t.checked : t.value.slice(0, 60); guardar(); pintarMarca(); return; }
 if (!p) return;
 if (d.cs === 'audio') { importarAudio(p, t.files[0]); return; }
 if (d.cs === 'tono') { commit(p); p.tono = t.value; guardar(); frame(); return; }
 if (d.cs === 'obj') { commit(p); p.objetivo = +t.value; guardar(); pintarGuionInfo(); return; }
 if (d.cs === 'colA' || d.cs === 'colB') { commit(p); p[d.cs] = t.value; guardar(); pintarEditor(); return; }
 if (d.cs === 'zona') { const e = p.escenas[UI.sel]; commit(p); e.piz.zona = t.checked ? {x0: .7, y0: .4, x1: .9, y1: .7} : null; guardar(); pintarEditor(); previewEscenaKf(p, e); return; }
 if (t.id === 'cs-vder') { const f = $q('[data-cs="vidfile"]'), lb = $q('#cs-vlab'); if (f) f.disabled = !t.checked; if (lb) lb.setAttribute('aria-disabled', String(!t.checked)); return; }
 if (d.cs === 'vidfile') { subirVideo(p, p.escenas[UI.sel], t.files[0]); t.value = ''; return; }
 const e = p.escenas[UI.sel]; if (!e) return;
 if (d.cv === 'ini' && e.vid) { commit(p); e.vid.ini = clamp(+t.value || 0, 0, Math.max(0, e.vid.dur - 1)); guardar(); pintarEditor(); return; }
 if (d.ctj) { commit(p, 'tj' + d.ctj + e.id); e.tj = e.tj || {}; e.tj[d.ctj] = t.value; if (d.ctj === 'k' && t.value === 'manual') e.tj.modo = ''; guardar(); if (t.tagName === 'SELECT') pintarEditor(); else { frame(); pintarGuionInfo(); } return; }
 if (d.czc) { commit(p); const C = e.piz.capas = e.piz.capas || {off: {}}; C.off = C.off || {}; if (d.czc === 'carriles') { C.carriles = t.checked; C.off.carriles = false; } else C.off[d.czc] = !t.checked; guardar(); frame(); return; }
 if (d.cz === 'lineas') { commit(p); const C = e.piz.capas = e.piz.capas || {off: {}}; C.lineas = t.value || false; if (C.off) C.off.lineas = false; guardar(); frame(); return; }
 if (d.ce === 'tipo') { commit(p); const n = escena(t.value); Object.assign(e, {tipo: t.value}); ['metricas', 'piz', 'tray', 'flechas', 'tj', 'trazos'].forEach(k => { if (n[k] !== undefined && e[k] === undefined) e[k] = n[k]; }); if (!e.titulo || e.tituloAuto) { e.titulo = n.titulo; } guardar(); pintarEditor(); return; }
 if (d.ce === 'afirmacion' || d.ce === 'origen') { commit(p); const v = ROT_VIEJO[e.rotulo]; if (v) { if (v[0] && !e.afirmacion) e.afirmacion = v[0]; if (v[1] && !e.origen) e.origen = v[1]; delete e.rotulo; } e[d.ce] = t.value === 'auto' ? undefined : t.value; guardar(); pintarEditor(); return; }
 if (d.ce === 'dur') { commit(p); e.dur = clamp(Math.round((+t.value || 2) * 2) / 2, 2, 60); guardar(); pintarEditor(); return; }
 if (d.cm) { commit(p); const M = p.partido?.metricas.map(m => m.k) || [], cur = new Set(e.metricas || M); t.checked ? cur.add(d.cm) : cur.delete(d.cm); e.metricas = M.filter(k => cur.has(k)); guardar(); frame(); return; }
 if (d.cez) { commit(p); e[d.cez] = t.checked; guardar(); frame(); return; }
 if (d.cz) { commit(p); const z = e.piz; if (d.cz === 'fa' || d.cz === 'fb') { z[d.cz] = t.value; const base = jugada('base', z.fa, z.fb).kf[0]; z.kf.forEach(k => { k[d.cz === 'fa' ? 'a' : 'b'] = JSON.parse(JSON.stringify(base[d.cz === 'fa' ? 'a' : 'b'])); }); aviso('Formación aplicada a todos los momentos: volvé a mover a los jugadores.'); }
  else if (d.cz === 'dest') { z.dest = t.value ? +t.value : null; z.destIdx = null; } else z.rotulo = t.value.slice(0, 40); guardar(); pintarEditor(); previewEscenaKf(p, e); return; }
});
document.addEventListener('input', ev => { const t = ev.target; if (!t.closest || !t.closest('.cs')) return; const p = proy(), d = t.dataset;
 if (d.csf === 'eq') { UI.pf.eq = t.value; clearTimeout(UI.tq); UI.tq = setTimeout(() => { const L = $q('#cs-mlist'); if (L) L.innerHTML = buscarPartidos().map(filaPartido).join('') || '<p class="cs-sub">No hay partidos con esos filtros.</p>'; }, 200); return; }
 if (d.csm && t.type === 'text') { ST.marca[d.csm] = t.value.slice(0, 60); guardar(); pintarMarca(); return; }
 if (t.id === 'cs-glo-q') { GLO.q = t.value; clearTimeout(UI.tglo); UI.tglo = setTimeout(pintarGlo, 150); return; }
 if (t.id === 'cs-ped') { UI.wiz.pedido = t.value; clearTimeout(UI.tped); UI.tped = setTimeout(pintarPlanPedido, 250); return; }
 if (!p) return;
 if (t.id === 'cs-gt') { commit(p, 'guion'); p.guion = t.value; guardar(); pintarGuionInfo(); return; }
 if (t.id === 'cs-name') { commit(p, 'nombre'); p.nombre = t.value.slice(0, 80); guardar(); return; }
 if (t.id === 'cs-scrub') { if (UI.playing) pausa(); UI.t = +t.value; const s = escenaEn(p, Math.min(UI.t, total(p) - 1e-4)); if (s && s.i !== UI.sel) { UI.sel = s.i; UI.kf = 0; const y = scrollY; pintarEditor(); scrollTo(0, y); } else frame(); return; }
 if (d.cs === 'vol') { commit(p, 'vol'); p.narr.vol = +t.value; if (AU[p.id]?.el) AU[p.id].el.volume = clamp(+t.value, 0, 1); guardar(); return; }
 const e = p.escenas[UI.sel]; if (!e) return;
 if (d.ctj && t.tagName === 'INPUT') { commit(p, 'tj' + d.ctj + e.id); e.tj = e.tj || {}; e.tj[d.ctj] = t.value; guardar(); frame(); return; }
 if (d.ce === 'titulo' || d.ce === 'texto' || d.ce === 'frase') { commit(p, 'ce' + d.ce + e.id); e[d.ce] = t.value; if (d.ce === 'titulo') e.tituloAuto = false; guardar(); frame(); const tb = $q(`.tl-b[data-i="${UI.sel}"] span`); if (tb && d.ce === 'titulo') tb.textContent = `${UI.sel + 1}. ${e.titulo || TIPOS[e.tipo][0]}`; return; }
});
/* línea de tiempo: elegir, reordenar arrastrando, cambiar duración desde el borde, buscar */
document.addEventListener('pointerdown', ev => { const tl = ev.target.closest('#cs-tls'); if (!tl) return; const p = proy(); if (!p) return; const pps = 18 * UI.zoom, inner = tl.querySelector('.tl-in'), r = inner.getBoundingClientRect();
 const hnd = ev.target.closest('.tl-h'), blk = ev.target.closest('.tl-b[data-i]');
 if (hnd) { ev.preventDefault(); ev.stopPropagation(); const i = +hnd.dataset.i, e = p.escenas[i]; if (e.bloqueada) { aviso('La escena está bloqueada.'); return; } const x0 = ev.clientX, d0 = e.dur; commit(p);
  const mv = m => { e.dur = clamp(Math.round((d0 + (m.clientX - x0) / pps) * 2) / 2, 2, 60); const el = tl.querySelector(`.tl-b[data-i="${i}"]`); el.style.width = e.dur * pps - 2 + 'px'; frame(); };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); guardar(); pintarEditor(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); return; }
 if (blk) { const i = +blk.dataset.i, x0 = ev.clientX; let mov = false; const left0 = parseFloat(blk.style.left);
  const mv = m => { const dx = m.clientX - x0; if (Math.abs(dx) > 5) mov = true; if (mov && !p.escenas[i].bloqueada) { blk.style.left = left0 + dx + 'px'; blk.classList.add('drag'); } };
  const up = m => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
   if (!mov) { UI.sel = i; UI.kf = 0; seekEscena(p); pintarEditor(); return; } if (p.escenas[i].bloqueada) { aviso('La escena está bloqueada: desbloqueala para moverla.'); return; }
   const cx = left0 + (m.clientX - x0) + p.escenas[i].dur * pps / 2; let a = 0, j = 0; const otras = p.escenas.filter((_, k) => k !== i); for (; j < otras.length; j++) { if (cx < (a + otras[j].dur / 2) * pps) break; a += otras[j].dur; }
   if (j !== i) { commit(p); const [e] = p.escenas.splice(i, 1); p.escenas.splice(j, 0, e); UI.sel = j; seekEscena(p); guardar(); } pintarEditor(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); return; }
 if (ev.target.closest('[data-seek]')) { const mv = m => seek((m.clientX - r.left) / pps); mv(ev); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); } });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && UI.tp?.open) { pausa(); cerrarTP(); return; } if (!$q('#cs-ed')) return; const tag = (ev.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select') return; const p = proy(); if (!p) return;
 if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); deshacer(p, ev.shiftKey); } else if (ev.key === ' ' && !ev.target.closest('button')) { ev.preventDefault(); UI.playing ? pausa() : play(); } });

/* ---------- Tutorial guiado del editor (ESTRUCTURA §5.3): 4 pasos la primera vez, repetible con el botón "Recorrido".
   No bloquea la página (el resto sigue usable), se cierra con Esc, recuerda en este navegador que ya se vio y no se abre solo bajo automatización. */
const TOUR_KEY = 'ad_cs_tour_v1';
const TOUR = [
 {sel: '#cs-guion', t: ['Tu guion', 'Your script'], d: ['Escribí tu lectura del partido con tus palabras. Cada párrafo se convierte en una escena. «Guion en 7 pasos» te ordena el relato y el estudio marca qué frase es un dato con fuente y cuál es opinión.', 'Write your reading of the match in your own words. Each paragraph becomes a scene. “7-step script” orders the story, and the studio marks which sentence is a sourced fact and which is opinion.']},
 {sel: '.ed-prev', t: ['Vista previa', 'Preview'], d: ['Así se ve tu video. Cada escena lleva dos rótulos en pantalla: qué tipo de afirmación es (hecho, estadística, interpretación, hipótesis o recomendación) y de dónde sale el dato (medido, aproximado, modelo, ilustrativo o sin datos). La pizarra táctica dibujada siempre dice Ilustrativo.', 'This is how your video looks. Every scene carries two on-screen labels: the kind of claim (fact, statistic, interpretation, hypothesis or recommendation) and where the data comes from (measured, approximate, model, illustrative or no data). A drawn tactical board always says Illustrative.']},
 {sel: '#cs-tl', t: ['Línea de tiempo', 'Timeline'], d: ['Tocá una escena para editarla. Podés reordenarla, cambiar su duración o bloquearla, e importar tu narración para que las escenas se ajusten a tu voz.', 'Tap a scene to edit it. You can reorder it, change its length or lock it, and import your voice-over so the scenes fit your voice.']},
 {sel: '[data-cs="exportar"]', t: ['Exportar', 'Export'], d: ['Sacá el MP4 en 9:16, 16:9 o 1:1, o vertical y horizontal a la vez, con subtítulos .srt y el texto para publicar. Los escudos no entran en el video.', 'Get the MP4 in 9:16, 16:9 or 1:1, or vertical and horizontal at once, with .srt subtitles and the text to publish. Club crests never go into the video.']}];
const TU = {open: false, i: 0, raf: 0, volver: null, box: null, ring: null, ult: '', auto: false};
let tourMem = false;
function tourVisto() { try { return localStorage.getItem(TOUR_KEY) === '1' || tourMem; } catch (e) { return tourMem; } }
function tourMarcar() { tourMem = true; try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {} }
const tourMovil = () => innerWidth < 768;
const tourQuieto = () => !!S.cfg?.sinAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;
function abrirTour(desde, auto) { if (!$q('#cs-ed')) return; tourMarcar(); TU.open = true; TU.i = 0; TU.auto = !!auto; TU.volver = desde || null;
 if (!TU.ring) { TU.ring = document.createElement('div'); TU.ring.className = 'tu-ring'; TU.ring.setAttribute('aria-hidden', 'true'); }
 if (!TU.box) { TU.box = document.createElement('div'); TU.box.className = 'tu-box'; TU.box.id = 'cs-tour'; TU.box.setAttribute('role', 'dialog'); TU.box.setAttribute('aria-modal', 'false'); TU.box.setAttribute('aria-labelledby', 'tu-h'); TU.box.setAttribute('aria-describedby', 'tu-d'); TU.box.setAttribute('data-no-traducir', '');
  TU.box.addEventListener('click', ev => { const b = ev.target.closest('[data-tu]'); if (!b) return; const a = b.dataset.tu; if (a === 'sig') { if (TU.i >= TOUR.length - 1) cerrarTour(true); else pasoTour(TU.i + 1); } else if (a === 'ant') pasoTour(TU.i - 1); else cerrarTour(true); }); }
 document.body.append(TU.ring, TU.box); pasoTour(0); cancelAnimationFrame(TU.raf); const loop = () => { if (!TU.open) return; ubicarTour(); TU.raf = requestAnimationFrame(loop); }; TU.raf = requestAnimationFrame(loop); }
function pasoTour(i) { TU.i = clamp(i, 0, TOUR.length - 1); const s = TOUR[TU.i], en = enLang(), k = en ? 1 : 0, ult = TU.i === TOUR.length - 1;
 TU.box.innerHTML = `<p class="tu-k">${en ? 'Editor tour' : 'Recorrido del editor'} · <span>${TU.i + 1} ${en ? 'of' : 'de'} ${TOUR.length}</span></p><h2 id="tu-h">${h(s.t[k])}</h2><p id="tu-d">${h(s.d[k])}</p>
 <div class="tu-dots" aria-hidden="true">${TOUR.map((_, j) => `<i class="${j === TU.i ? 'on' : ''}"></i>`).join('')}</div>
 <div class="tu-acc"><button type="button" class="cs-btn ghost" data-tu="saltar">${en ? 'Skip tour' : 'Saltar recorrido'}</button><span class="tu-sp"></span>${TU.i ? `<button type="button" class="cs-btn" data-tu="ant">${en ? 'Back' : 'Anterior'}</button>` : ''}<button type="button" class="cs-btn pri" data-tu="sig">${ult ? (en ? 'Done' : 'Listo') : (en ? 'Next' : 'Siguiente')}</button></div>`;
 const el = $q(s.sel); if (el) { if (tourMovil()) { el.style.scrollMarginTop = '72px'; el.style.scrollMarginBottom = '16px'; } el.scrollIntoView({behavior: tourQuieto() || tourMovil() ? 'auto' : 'smooth', block: tourMovil() ? 'start' : 'center'}); }
 TU.ult = ''; ubicarTour(); const f = TU.box.querySelector('[data-tu="sig"]'); f?.focus({preventScroll: true}); }
function ubicarTour() { if (!TU.open || !TU.box) return; const s = TOUR[TU.i], el = $q(s.sel), vw = document.documentElement.clientWidth, vh = innerHeight, mov = tourMovil();
 const r = el ? el.getBoundingClientRect() : null, firma = [vw, vh, mov, r ? [r.top, r.left, r.width, r.height].map(Math.round).join(',') : 'x'].join('|'); if (firma === TU.ult) return; TU.ult = firma;
 if (r && r.width) { const pad = 6, t = Math.max(r.top - pad, 2), l = Math.max(r.left - pad, 2), w = Math.min(r.right + pad, vw - 2) - l, hh = Math.min(r.bottom + pad, vh - 2) - t; Object.assign(TU.ring.style, {display: hh > 8 && w > 8 ? 'block' : 'none', top: t + 'px', left: l + 'px', width: w + 'px', height: Math.max(hh, 0) + 'px'}); } else TU.ring.style.display = 'none';
 const b = TU.box; b.classList.toggle('mov', mov); if (mov) { b.style.top = b.style.left = ''; return; }
 const cw = b.offsetWidth, ch = b.offsetHeight, m = 16; let top, left;
 if (r && r.bottom + ch + m * 2 <= vh) top = r.bottom + m; else if (r && r.top - ch - m * 2 >= 0) top = r.top - ch - m; else top = vh - ch - m;
 left = r ? clamp(r.left, m, vw - cw - m) : vw - cw - m; if (r && top === vh - ch - m && r.right + cw + m * 2 <= vw) left = r.right + m; else if (r && top === vh - ch - m && r.left - cw - m * 2 >= 0) left = r.left - cw - m;
 b.style.top = Math.max(m, top) + 'px'; b.style.left = Math.max(m, left) + 'px'; }
function cerrarTour(devolverFoco) { if (!TU.open) return; TU.open = false; cancelAnimationFrame(TU.raf); TU.ring?.remove(); TU.box?.remove(); const v = TU.volver; TU.volver = null; if (devolverFoco) { const x = v && document.contains(v) ? v : $q('[data-cs="tour"]'); x?.focus({preventScroll: true}); } }
function tourDespues() { if (!$q('#cs-ed')) { cerrarTour(false); return; } if (TU.open) { TU.ult = ''; return; }
 if (location.hash === '#creator-editor' && !tourVisto() && !navigator.webdriver) setTimeout(() => { if (!TU.open && $q('#cs-ed') && !tourVisto() && !UI.tp?.open && !$q('.cs-modal')) abrirTour(null, true); }, 450); }
document.addEventListener('keydown', ev => { if (TU.open && ev.key === 'Escape') { ev.stopImmediatePropagation(); cerrarTour(true); } }, true);
addEventListener('ad:idioma', () => { if (TU.open) pasoTour(TU.i); });

/* ---------- estilos del módulo (grafito, acentos verde y azul, sin brillos) ---------- */
const css = document.createElement('style'); css.id = 'cs-css'; css.textContent = `
.pl-box{margin:12px 0;padding:12px 14px;border:1px solid var(--ln);border-radius:12px;background:var(--s2);display:grid;gap:8px}.pl-box p{margin:0}.pl-l{margin:0;padding:0;list-style:none;display:grid;gap:6px;counter-reset:pl}.pl-l li{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center;min-height:32px}.pl-l li i{display:grid;place-items:center;width:26px;height:26px;border-radius:7px;background:color-mix(in srgb,var(--c) 22%,transparent);color:var(--c)}.pl-l li small{color:var(--mu);font-size:12.5px;text-align:right}
.cs-mas{margin-top:10px}.cs-mas>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--tx)}.cs-mas[open]>summary{margin-bottom:8px}#cs-ped{width:100%;resize:vertical}
@media(max-width:520px){.pl-l li{grid-template-columns:26px 1fr}.pl-l li small{grid-column:2;text-align:left}}
.tp{position:fixed;inset:0;z-index:80;background:#05070A;color:#F1F5F9;display:flex;flex-direction:column}.tp-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 16px;border-bottom:1px solid #262E39}.tp-tit{display:flex;gap:8px;align-items:center}.tp .tp-bar .cs-btn,.tp .tp-bar .cs-ib{min-height:44px;min-width:44px}
.tp-grid{flex:1;min-height:0;display:grid;grid-template-columns:1fr 300px}.tp-txt{overflow-y:auto;padding:30vh 24px 0;font:700 var(--fs,34px)/1.45 Inter,system-ui,sans-serif;scroll-behavior:smooth}.tp-txt.esp{transform:scaleX(-1)}.tp-txt section{opacity:.35;margin:0 auto 1.2em;max-width:900px;transition:opacity .3s}.tp-txt section.on{opacity:1}.tp-txt small{display:block;font:600 14px Inter,system-ui,sans-serif;color:#8B95A5;margin-bottom:6px}.tp-txt p{margin:0}.tp-txt span.ya{color:#64748B}.tp-txt span.ahora{color:#FDE68A}.tp-txt em{color:#8B95A5;font-weight:500}.tp-pie{height:60vh}
.tp-side{border-left:1px solid #262E39;padding:14px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;position:relative}.tp-side canvas{width:100%;height:auto;max-height:42vh;object-fit:contain;border-radius:8px;background:#0D1117}.tp-t{margin:0;color:#AAB4C3;font-variant-numeric:tabular-nums}.tp-cd{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);font:800 120px Montserrat,Inter,sans-serif;color:#FDE68A;pointer-events:none}.tp-cd:empty{display:none}.tp-side ul{margin:6px 0 0;padding-left:18px;font-size:14px;line-height:1.5;color:#CBD5E1}.tp-side summary{cursor:pointer;min-height:32px;font-weight:700}
@media(max-width:820px){.tp-grid{grid-template-columns:1fr;grid-template-rows:1fr auto}.tp-side{border-left:0;border-top:1px solid #262E39;max-height:34vh}.tp-side canvas{max-height:20vh;width:auto;align-self:center}.tp-txt{padding-top:18vh}}
.pk-l{display:grid;gap:8px;margin:12px 0}.pk-i{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--ln);border-radius:10px;background:var(--s2);cursor:pointer;min-height:44px}.pk-i input{margin-top:4px;width:18px;height:18px;flex:none}.pk-i span{display:grid;gap:2px}.pk-i small{color:var(--mu);font-size:12.5px}
#cs-pubtx{width:100%;font:14px/1.5 Inter,system-ui,sans-serif;background:var(--s2);color:var(--tx);border:1px solid var(--ln2);border-radius:10px;padding:10px;resize:vertical}
.vd-ed{position:relative;width:100%;max-height:360px;background:#000;border-radius:10px;overflow:hidden;margin:8px auto;touch-action:none}.vd-ed video,.vd-ed svg{position:absolute;inset:0;width:100%;height:100%}.vd-ed svg{cursor:crosshair}.vd-up{display:grid;gap:10px}.cs-btn[aria-disabled="true"]{opacity:.5;pointer-events:none}label.cs-btn{cursor:pointer}
.ac-l{margin:12px 0;padding:0;list-style:none;display:grid;gap:8px;counter-reset:ac}.ac-l li{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:10px 12px;border:1px solid var(--ln);border-radius:10px;background:var(--s2)}.ac-l li b{grid-column:1}.ac-l li span{grid-column:1;font-size:13.5px;color:var(--mu)}.ac-l li .ac-e{grid-column:2;grid-row:1/3;align-self:center}
.ac-e{display:inline-flex;align-items:center;min-height:28px;padding:2px 10px;border-radius:999px;font:600 12.5px Inter,system-ui,sans-serif;border:1px solid var(--ln2);color:#AAB4C3;font-style:normal}.ac-e.ok{border-color:#22C55E66;color:#86EFAC;background:#22C55E14}.glo-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin:12px 0}.glo-cats{margin:6px 0 4px}.cs-chip.on{border-color:var(--ac,#8B5CF6);background:#8B5CF61f;color:#F8FAFC}.glo-l{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));margin-top:10px}.glo-c{border:1px solid var(--ln);border-radius:12px;background:var(--s2);padding:14px 16px;min-width:0;overflow-wrap:anywhere}.glo-c header{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.glo-c h3{margin:0;font-size:16px}.glo-alt{color:var(--mu);font-size:13px}.glo-m{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}.glo-m small{color:var(--mu)}.glo-c p{margin:6px 0;font-size:14px;line-height:1.5}.glo-x{color:var(--mu)}.glo-c summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}.glo-c ul{margin:4px 0;padding-left:18px;font-size:13px}.glo-c li{margin:4px 0}.glo-c a{color:#67E8F9}.ac-e.hecho{border-color:#38BDF866;color:#7DD3FC;background:#38BDF814}.ac-e.hipo{border-color:#F472B666;color:#F9A8D4;background:#F472B614}.ac-e.reco{border-color:#F59E0B66;color:#FCD34D;background:#F59E0B14}.ac-e.sim{border-color:#06B6D466;color:#67E8F9;background:#06B6D414}.ac-l li.opc{opacity:.72}.af{margin:8px 0;border:1px solid var(--ln);border-radius:10px;background:var(--s2)}.af summary{cursor:pointer;padding:10px 12px;min-height:44px;display:flex;align-items:center;font:600 13.5px Inter,system-ui,sans-serif;flex-wrap:wrap;gap:4px}.af-l{margin:0;padding:0 12px 12px;list-style:none;display:grid;gap:8px}.af-l li{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;align-items:start}.af-l li span{font-size:13.5px;min-width:0;overflow-wrap:anywhere}.af-l small{display:block;color:var(--mu);font-size:12.5px;margin-top:2px}@media(max-width:480px){.af-l li{grid-template-columns:1fr}.af-l li .ac-e{justify-self:start}}.ac-e.op{border-color:#8B5CF666;color:#C4B5FD;background:#8B5CF614}.ac-e.warn{border-color:#F59E0B66;color:#FCD34D;background:#F59E0B14}
.ac-t{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.ac-t .cs-chip{min-height:44px;text-align:left;white-space:normal;height:auto;padding:8px 12px}.ed-gp{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.ed-outs{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;align-items:end}.ed-outs>div{display:grid;gap:8px}.ed-outs video{width:100%;max-height:360px;object-fit:contain;background:#000;border-radius:8px}
@media(max-width:600px){.ac-l li{grid-template-columns:1fr}.ac-l li .ac-e{grid-column:1;grid-row:auto;justify-self:start}}
body.cs-on main{max-width:none!important;padding:0!important}
.cs{--bg:#0D1117;--s1:#12171E;--s2:#171D25;--s3:#1D242E;--ln:#262E39;--ln2:#323B48;--tx:#E6EAF0;--mu:#8B95A5;--gr:#22C55E;--bl:#3B82F6;--vi:#8B5CF6;--am:#F59E0B;color:var(--tx);font:15px/1.5 Inter,system-ui,sans-serif;background:var(--bg);min-height:100vh;font-variant-numeric:tabular-nums}
.cs *{box-sizing:border-box}.cs .ic{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.cs-top{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:14px;padding:0 18px;height:56px;background:#0D1117f2;border-bottom:1px solid var(--ln);backdrop-filter:blur(8px)}
.cs-brand{display:flex;align-items:center;gap:8px;color:var(--tx);text-decoration:none;font:800 17px Montserrat,Inter}.cs-sep{width:1px;height:22px;background:var(--ln2)}.cs-prod{color:var(--tx);text-decoration:none;font:700 15px Inter;white-space:nowrap}
.cs-eco{display:flex;gap:2px;margin-left:12px;padding:3px;border:1px solid var(--ln);border-radius:9px;background:var(--s1)}.cs-eco a{padding:5px 11px;border-radius:6px;color:var(--mu);text-decoration:none;font:600 13px Inter;white-space:nowrap}.cs-eco a[aria-current=page]{background:var(--s3);color:var(--tx);box-shadow:inset 0 -2px 0 var(--vi)}
.cs-save{margin-left:auto;font-size:12.5px;color:var(--mu);white-space:nowrap;display:flex;align-items:center;gap:6px}.cs-save::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--gr)}.cs-save.pend::before{background:var(--am)}.cs-save.err{color:#FCA5A5}.cs-save.err::before{background:#EF4444}
.cs-body{display:grid;grid-template-columns:224px minmax(0,1fr)}
.cs-side{position:sticky;top:56px;align-self:start;height:calc(100vh - 56px);overflow:auto;border-right:1px solid var(--ln);padding:14px 10px;display:flex;flex-direction:column;gap:14px;background:var(--s1)}
.cs-side nav{display:flex;flex-direction:column;gap:2px}.cs-side nav a{flex:none;display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:8px;color:#C3CAD5;text-decoration:none;font:500 14px Inter;min-height:40px}.cs-side nav a:hover{background:var(--s2)}
.cs-side nav a[aria-current=page]{background:var(--s3);color:#fff;box-shadow:inset 3px 0 0 var(--gr)}.cs-side nav a[aria-current=page] .ic{color:var(--gr)}
.cs-plan{border-top:1px solid var(--ln);padding-top:12px;display:flex;flex-direction:column;gap:4px}.cs-plan small{font:700 11px Inter;letter-spacing:.08em;text-transform:uppercase;color:var(--mu);padding:0 10px 4px}.cs-plan div{display:flex;align-items:center;gap:10px;padding:6px 10px;color:#6B7585;font-size:13.5px}.cs-plan em{margin-left:auto;font:600 10.5px Inter;font-style:normal;padding:2px 6px;border:1px solid var(--ln2);border-radius:5px}
.cs-sidefoot{margin-top:auto;padding:12px;border:1px solid var(--ln);border-radius:10px;display:flex;flex-direction:column;gap:2px}.cs-sidefoot b{font:800 14px Montserrat,Inter}.cs-sidefoot span{font-size:12.5px;color:var(--mu)}
.cs-main{padding:22px clamp(14px,2.4vw,32px) 60px;display:flex;flex-direction:column;gap:18px;min-width:0}.cs-wide .cs-main{padding:12px 14px 40px}
.cs-h1{font:800 clamp(24px,3vw,32px)/1.15 Montserrat,Inter;margin:0}.cs-h1+.cs-sub{margin-top:-10px}.cs-sub{color:var(--mu);margin:4px 0 0;max-width:75ch}.cs-nota{font-size:12.5px;color:var(--mu);margin:6px 0 0}
.cs-k{display:block;font:700 11.5px Inter;letter-spacing:.09em;text-transform:uppercase;color:var(--mu);margin-bottom:10px}
.cs-box{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:16px}.cs-g2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.cs-ph{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.cs-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.cs-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:0 15px;border-radius:8px;border:1px solid var(--ln2);background:var(--s2);color:var(--tx);font:600 14px Inter;cursor:pointer;text-decoration:none;white-space:nowrap}.cs-btn:hover{border-color:#4B5563;background:var(--s3)}
.cs-btn.pri{background:var(--gr);border-color:var(--gr);color:#05200F}.cs-btn.pri:hover{background:#2FD068}.cs-btn.ghost{background:none}.cs-btn.sm{min-height:34px;padding:0 11px;font-size:13px}.cs-btn.big{min-height:48px;padding:0 22px;font-size:15.5px;margin-top:14px}.cs-btn.danger{color:#FCA5A5}.cs-btn:disabled{opacity:.45;cursor:default}
.cs-ib{display:inline-grid;place-items:center;min-width:36px;height:36px;border-radius:8px;border:1px solid var(--ln);background:var(--s2);color:#C3CAD5;cursor:pointer;font:700 15px Inter}.cs-ib:hover{border-color:var(--ln2);color:#fff}.cs-ib.on{color:var(--gr);border-color:#22C55E66}.cs-ib.big{width:44px;height:44px;border-radius:50%;background:var(--tx);color:var(--bg)}.cs-ib.danger{color:#FCA5A5}.cs-ib:disabled{opacity:.35;cursor:default}
.cs-seg{display:inline-flex;border:1px solid var(--ln);border-radius:8px;overflow:hidden;flex-wrap:wrap}.cs-seg button{border:0;background:var(--s2);color:var(--mu);font:600 13px Inter;padding:0 12px;min-height:34px;cursor:pointer}.cs-seg button[aria-pressed=true]{background:var(--s3);color:#fff;box-shadow:inset 0 -2px 0 var(--gr)}
.cs-lab{display:flex;flex-direction:column;gap:5px;font:600 12.5px Inter;color:var(--mu)}.cs-lab.grow{flex:1;min-width:160px}
.cs input[type=text],.cs input[type=search],.cs input[type=number],.cs select,.cs textarea{font:15px Inter;color:var(--tx);background:var(--bg);border:1px solid var(--ln2);border-radius:8px;padding:7px 10px;min-height:38px;width:100%}.cs textarea{resize:vertical;line-height:1.5}.cs input:focus,.cs select:focus,.cs textarea:focus{outline:2px solid #3B82F655;border-color:var(--bl)}
.cs-chk{display:inline-flex;align-items:center;gap:7px;font-size:13.5px;color:#C3CAD5;min-height:32px;cursor:pointer}.cs-chk input{width:17px;height:17px;accent-color:var(--gr)}
.cs-alert{margin:8px 0 0;padding:8px 11px;border-radius:8px;font-size:13px;border:1px solid}.cs-alert.ok{border-color:#22C55E44;background:#22C55E10;color:#A7F3C4}.cs-alert.warn{border-color:#F59E0B44;background:#F59E0B10;color:#FCD9A0}.cs-alert.info{border-color:#3B82F644;background:#3B82F610;color:#BFD6FE}
.cs-tag{display:inline-block;font:600 11.5px Inter;padding:3px 8px;border-radius:6px;margin-top:6px}.cs-tag.real{border:1px solid #3B82F655;color:#BFD6FE}.cs-tag.demo{border:1px dashed var(--am);color:#FCD9A0}
.cs-est{font:700 11.5px Inter;padding:3px 8px;border-radius:6px;white-space:nowrap}.cs-est.on{background:#22C55E1c;color:#86EFAC}.cs-est.on2{background:#3B82F61c;color:#93C5FD}.cs-est.off{background:#64748B26;color:#CBD5E1}.cs-est.blk{background:#EF44441c;color:#FCA5A5}
.cs-ul{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:8px}.cs-ul li{display:flex;gap:9px;align-items:flex-start;font-size:14px}.cs-ul .ic{color:var(--gr);margin-top:2px}.cs-ul.no .ic{color:#6B7585}.cs-ul.sm li{font-size:13.5px}.cs-ul em.err{color:#FCA5A5;font-style:normal}
.cs-tab{width:100%;border-collapse:collapse;font-size:13.5px}.cs-tab th{text-align:left;color:var(--mu);font:600 12px Inter;border-bottom:1px solid var(--ln2);padding:8px}.cs-tab td{border-bottom:1px solid var(--ln);padding:9px 8px;vertical-align:top}
.cs-empty{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:40px 16px;border:1px dashed var(--ln2);border-radius:12px;color:var(--mu)}.cs-empty b{color:var(--tx);font-size:17px}
/* portada del módulo */
.cs-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:28px;align-items:center;padding:8px 0}.cs-ht h1{font:800 clamp(30px,3.8vw,48px)/1.06 Montserrat,Inter;margin:0 0 14px;letter-spacing:-.01em}.cs-ht p{color:#AAB4C3;font-size:16.5px;max-width:58ch;margin:0 0 20px}
.cs-hv{margin:0;border:1px solid var(--ln);border-radius:14px;overflow:hidden;background:var(--s1)}.cs-hv canvas{display:block;width:100%;height:auto}.cs-hv figcaption{font-size:12px;color:var(--mu);padding:8px 12px;border-top:1px solid var(--ln)}
.cs-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border:1px solid var(--ln);border-radius:12px;overflow:hidden}.cs-steps div{padding:14px;border-right:1px solid var(--ln);display:flex;flex-direction:column;gap:3px;background:var(--s1)}.cs-steps div:last-child{border:0}.cs-steps i{font:800 12px Inter;font-style:normal;color:var(--gr)}.cs-steps b{font:700 15px Inter}.cs-steps span{font-size:13px;color:var(--mu)}
/* selector de partidos */
.cs-filt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:10px}.cs-filt label{display:flex;flex-direction:column;gap:4px;font:600 12px Inter;color:var(--mu)}
.cs-mlist{display:flex;flex-direction:column;gap:6px;max-height:420px;overflow:auto;margin-top:6px;padding-right:4px}
.cs-mrow{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:12px;align-items:center;text-align:left;padding:9px 12px;border-radius:9px;border:1px solid var(--ln);background:var(--s2);color:var(--tx);font:inherit;cursor:pointer;width:100%}.cs-mrow:hover{border-color:var(--gr)}.cs-mrow.demo{border-style:dashed;border-color:#F59E0B66}
.cs-md{font:600 13px Inter}.cs-md small{display:block;color:var(--mu);font-weight:500;font-size:11.5px}.cs-mt{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center}.cs-mt b{font:600 14px Inter;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cs-mt b:first-child{text-align:right}.cs-mt em{font:800 15px Inter;font-style:normal;min-width:46px;text-align:center}
.cs-mdat{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}.cs-mdat i{font:600 10.5px Inter;font-style:normal;padding:2px 6px;border-radius:5px}.cs-mdat .ok{background:#22C55E18;color:#86EFAC}.cs-mdat .mid{background:#F59E0B18;color:#FCD9A0}.cs-mdat .no{background:#64748B1f;color:#7C8696;text-decoration:line-through}
.cs-chosen{display:flex;flex-direction:column;gap:4px;padding:12px;border:1px solid #22C55E55;border-radius:10px;background:#22C55E0a}.cs-chosen small{color:var(--mu)}.cs-chosen .cs-btn{align-self:flex-start;margin-top:4px}
.cs-wiz{display:flex;flex-direction:column;gap:16px}.cs-tpls{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.cs-tpl{display:flex;flex-direction:column;gap:4px;text-align:left;padding:13px;border-radius:10px;border:1px solid var(--ln);background:var(--s2);color:var(--tx);font:inherit;cursor:pointer}
.cs-tpl span{font-size:13px;color:#AAB4C3}.cs-tpl small{font-size:12px;color:var(--mu)}.cs-tpl[aria-pressed=true]{border-color:var(--gr);box-shadow:inset 0 0 0 1px var(--gr)}.cs-tpls.big .cs-tpl{cursor:default}.cs-tpls.big .cs-btn{align-self:flex-start;margin-top:8px}
.cs-plist{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:12px}.cs-pc{display:flex;gap:14px;padding:12px;border:1px solid var(--ln);border-radius:12px;background:var(--s1)}.cs-thumb{width:96px;height:auto;border-radius:6px;border:1px solid var(--ln);align-self:flex-start;flex:none}.cs-pcb{display:flex;flex-direction:column;gap:2px;min-width:0}.cs-pcb small{color:var(--mu);font-size:12.5px}.cs-pcb .cs-row{margin-top:8px}
.cs-marca{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}.cs-marca canvas{grid-column:1/-1;width:100%;max-width:640px;height:auto;border-radius:10px;border:1px solid var(--ln)}.cs-cols{display:flex;gap:8px;flex-wrap:wrap}.cs-cols button{width:32px;height:32px;border-radius:50%;background:var(--c);border:2px solid transparent;cursor:pointer}.cs-cols button[aria-pressed=true]{border-color:#fff}
.cs-modal{position:fixed;inset:0;z-index:60;background:#000b;display:grid;place-items:center;padding:16px}.cs-modal>div{position:relative;width:min(760px,100%);max-height:92vh;overflow:auto;background:var(--s1);border:1px solid var(--ln2);border-radius:14px;padding:20px}.cs-modal h2{font:800 21px Montserrat,Inter;margin:0 0 12px}.cs-close{position:absolute;top:14px;right:14px}
.cs-vl{list-style:none;padding:0;margin:12px 0 0;display:flex;flex-direction:column;gap:6px}.cs-vl li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--ln);border-radius:8px}.cs-vl small{display:block;color:var(--mu);font-size:12px}
#cs-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:80;background:#1D242E;border:1px solid var(--ln2,#323B48);color:#E6EAF0;padding:10px 16px;border-radius:10px;font:500 14px Inter;box-shadow:0 10px 30px #0008;max-width:min(560px,92vw)}
/* editor */
.ed{display:flex;flex-direction:column;gap:12px}
.ed-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:8px 10px;border:1px solid var(--ln);border-radius:12px;background:var(--s1)}.ed-name{max-width:280px;font-weight:700!important}
.ed-steps{display:flex;gap:4px;flex-wrap:wrap;flex:1;justify-content:center}.cs-step{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--ln);background:var(--s2);color:var(--mu);border-radius:20px;padding:0 12px 0 5px;min-height:32px;font:600 12.5px Inter;cursor:pointer}.cs-step i{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--s3);font:700 11px Inter;font-style:normal}.cs-step.ok{color:var(--tx)}.cs-step.ok i{background:var(--gr);color:#05200F}
.ed-act{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.ed-grid{display:grid;grid-template-columns:270px minmax(0,1fr) 340px;gap:12px;align-items:start}
.ed-p{background:var(--s1);border:1px solid var(--ln);border-radius:12px;padding:13px;transition:box-shadow .3s}.ed-p.flash{box-shadow:0 0 0 2px var(--gr)}.ed-p h3{font:700 14px Inter;margin:0 0 10px;display:flex;align-items:center;gap:7px}
.ed-l,.ed-c,.ed-r{display:flex;flex-direction:column;gap:12px;min-width:0}
.ed-match{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center;font:700 14px Inter}.ed-match span{display:flex;align-items:center;gap:6px;overflow:hidden}.ed-match span::before{content:'';flex:none;width:4px;height:22px;border-radius:2px;background:var(--c)}.ed-match span:last-child{justify-content:flex-end;flex-direction:row-reverse}.ed-match b{font:800 20px Montserrat,Inter}
.ed-meta{display:block;color:var(--mu);font-size:12px;margin-top:4px}.ed-mets{margin:10px 0;display:flex;flex-direction:column}.ed-mets div{display:grid;grid-template-columns:minmax(0,1fr) 42px 42px;gap:6px;padding:5px 0;border-bottom:1px solid var(--ln);font-size:12.5px}.ed-mets span{color:#AAB4C3}.ed-mets b{text-align:right}
.ed-col input{width:34px;height:34px;padding:0;border:1px solid var(--ln2);border-radius:8px;background:none;cursor:pointer}
.ed-lib{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ed-lib button{display:flex;flex-direction:column;align-items:flex-start;gap:5px;text-align:left;padding:9px;border-radius:9px;border:1px solid var(--ln);background:var(--s2);color:var(--tx);font:600 12.5px/1.25 Inter;cursor:pointer;min-height:64px}.ed-lib button .ic{color:var(--c)}.ed-lib button:hover{border-color:var(--c)}
.ed-prev{display:flex;flex-direction:column;gap:10px}.ed-stage{display:grid;place-items:center;background:#07090C;border-radius:9px;padding:10px;border:1px solid var(--ln)}.ed-stage canvas{display:block;max-width:100%;height:auto;border-radius:4px}.ed-stage.f916 canvas{max-height:62vh;width:auto}.ed-stage.f169 canvas{width:100%}.ed-stage.f11 canvas{max-height:56vh;width:auto}
.ed-tr{display:flex;align-items:center;gap:10px}.ed-tr input[type=range]{flex:1;accent-color:var(--gr)}.ed-time{font:600 13px Inter;color:#C3CAD5;min-width:96px}
.ed-ih{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}.ed-ih h3{margin:0}.ed-ih h3 .ic{color:var(--c)}
.ed-f{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px}.ed-f .cs-lab{min-width:110px}.ed-chks{display:flex;flex-direction:column;gap:2px;margin:4px 0}
.ed-pz{margin-top:12px;display:flex;flex-direction:column;gap:8px}.ed-pzbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ed-pzbar .cs-k{margin:0 6px 0 0}#cs-pz{width:100%;height:auto;border-radius:8px;touch-action:none;user-select:none}#cs-pz .pz-d{cursor:grab}
.cs-chip{min-height:32px;min-width:34px;padding:0 10px;border-radius:7px;border:1px solid var(--ln);background:var(--s2);color:#C3CAD5;font:600 13px Inter;cursor:pointer}.cs-chip[aria-pressed=true]{border-color:var(--gr);color:#fff;box-shadow:inset 0 -2px 0 var(--gr)}.cs-chip:disabled{opacity:.4}
.ed-gt{min-height:230px;font-size:14.5px!important}.ed-gm{display:flex;gap:12px;flex-wrap:wrap;font-size:12.5px;color:var(--mu);margin:8px 0 2px}.ed-gm b{color:var(--tx)}.ed-ginfo{margin-bottom:10px}
.ed-narr{display:flex;flex-direction:column;padding:9px 11px;border:1px solid var(--ln);border-radius:8px;margin-bottom:8px}.ed-narr small{color:var(--mu)}.ed-ia{border-style:dashed}
.ed-tl{padding:10px 0 12px}.tl-bar{display:flex;align-items:center;gap:12px;padding:0 13px 8px;flex-wrap:wrap}.tl-bar h3{margin:0}.tl-bar .cs-row{margin-left:auto}
.tl-wrap{display:grid;grid-template-columns:170px minmax(0,1fr);border-top:1px solid var(--ln)}.tl-lab{padding-top:24px;border-right:1px solid var(--ln)}.tl-lab div{height:38px;display:flex;align-items:center;gap:8px;padding:0 13px;font:600 12.5px Inter;color:#AAB4C3;border-bottom:1px solid var(--ln)}
.tl-scroll{overflow-x:auto;position:relative}.tl-in{position:relative;padding-left:8px}.tl-ruler{height:24px;position:relative;border-bottom:1px solid var(--ln);cursor:pointer}.tl-ruler span{position:absolute;top:4px;font:500 11px Inter;color:var(--mu);padding-left:4px;border-left:1px solid var(--ln2);height:20px;margin-left:8px}
.tl-row{height:38px;position:relative;border-bottom:1px solid var(--ln)}.tl-row[data-seek]{cursor:pointer}.tl-row canvas{position:absolute;left:8px;top:4px;height:30px}.tl-vac{position:absolute;left:12px;top:10px;font-size:12px;color:#5B6472}
.tl-b{position:absolute;top:4px;height:30px;margin-left:8px;border-radius:6px;background:color-mix(in srgb,var(--c) 22%,#12171E);border:1px solid color-mix(in srgb,var(--c) 55%,transparent);display:flex;align-items:center;padding:0 9px;cursor:grab;overflow:hidden;touch-action:none}.tl-b span{font:600 12px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;gap:4px;align-items:center;pointer-events:none}
.tl-b.sel{border-color:#fff;box-shadow:0 0 0 1px #fff}.tl-b.lk{background-image:repeating-linear-gradient(135deg,#ffffff0d 0 6px,transparent 6px 12px)}.tl-b.drag{opacity:.85;z-index:3;cursor:grabbing}.tl-b.mini{cursor:default;opacity:.9}.tl-b.mini.sub{background:#1D242E;border-color:#334155}.tl-b.mini.sub span{font-weight:500;color:#AAB4C3}
.tl-h{position:absolute;right:0;top:0;bottom:0;width:9px;cursor:ew-resize;background:linear-gradient(90deg,transparent,#ffffff33)}
.tl-ph{position:absolute;top:0;bottom:0;width:2px;margin-left:8px;background:var(--gr);pointer-events:none;z-index:4}.tl-ph::before{content:'';position:absolute;top:0;left:-5px;border:6px solid transparent;border-top-color:var(--gr)}
.ed-prog{height:8px;border-radius:4px;background:var(--s3);overflow:hidden;margin-top:12px}.ed-prog i{display:block;height:100%;width:0;background:var(--gr);transition:width .2s}.ed-out{display:block;margin:10px 0;max-width:100%;max-height:52vh;border-radius:8px;background:#000}
@media(max-width:1350px){.ed-grid{grid-template-columns:250px minmax(0,1fr)}.ed-r{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}}
@media(max-width:1000px){.cs-body{grid-template-columns:minmax(0,1fr)}.cs-side{position:static;height:auto;flex-direction:row;overflow-x:auto;padding:6px 10px;border-right:0;border-bottom:1px solid var(--ln)}.cs-side nav{flex-direction:row}.cs-side nav a{white-space:nowrap}.cs-side nav a[aria-current=page]{box-shadow:inset 0 -2px 0 var(--gr)}.cs-plan,.cs-sidefoot{display:none}
 .cs-hero,.cs-g2{grid-template-columns:minmax(0,1fr)}.cs-steps{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cs-steps div{border-bottom:1px solid var(--ln)}.ed-grid{grid-template-columns:minmax(0,1fr)}.ed-c{order:-1}.cs-filt{grid-template-columns:1fr 1fr}.ed-steps{justify-content:flex-start;order:3;flex-basis:100%}}
@media(max-width:640px){.cs-top{gap:10px;padding:0 12px}.cs-eco,.cs-sep,.cs-prod{display:none}.cs-save{font-size:11.5px;white-space:normal;text-align:right}.cs-mrow{grid-template-columns:minmax(0,1fr)}.cs-mdat{justify-content:flex-start}.cs-filt{grid-template-columns:minmax(0,1fr)}.cs-pc{flex-direction:column}.cs-thumb{width:120px}.tl-wrap{grid-template-columns:96px minmax(0,1fr)}.tl-lab div span{font-size:11px}.tl-lab div .ic{display:none}.ed-name{max-width:none}.ed-act{width:100%}.ed-act .cs-btn.pri{margin-left:auto}.cs-steps{grid-template-columns:minmax(0,1fr)}.ed-lib{grid-template-columns:1fr 1fr}}

.pp{display:flex;flex-direction:column;gap:16px}.pp .cs-lab select{min-width:min(100%,340px)}
.pp-top{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:16px}.pp-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.pp-g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
.pp-match{display:flex;flex-direction:column;gap:10px}.pp-match small{color:var(--mu)}
.pp-sc{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px}.pp-sc b{font:700 16px/1.25 Inter;border-left:4px solid var(--c);padding-left:8px;overflow-wrap:anywhere}.pp-sc b:last-child{border-left:0;border-right:4px solid var(--c);padding:0 8px 0 0;text-align:right}.pp-sc strong{font:800 36px/1 Montserrat,Inter;white-space:nowrap}
.pp-flow ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:6px}
.pp-flow li{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;font-size:12px;position:relative}.pp-flow li b{font-weight:600;line-height:1.25}.pp-flow li small{color:var(--mu);font-size:11px}
.pp-flow li i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:700 12px Inter;font-style:normal;border:1px solid var(--ln2);background:var(--s2)}
.pp-flow li.real i{background:#22C55E;border-color:#22C55E;color:#06130A}.pp-flow li.bor i{border-color:#3B82F6;color:#BFD6FE}.pp-flow li.man i{border-color:#8B5CF6;color:#DDD6FE}.pp-flow li.blk i{border-color:#EF444488;color:#FCA5A5}.pp-flow li.warn i{border-color:var(--am);color:#FCD9A0}
.pp-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px}.pp-h .cs-k{margin:0 auto 0 0}
.pp-b{display:inline-block;font:600 11px Inter;padding:2px 7px;border-radius:5px;border:1px solid;white-space:nowrap}
.pp-b.real{border-color:#22C55E55;color:#A7F3C4}.pp-b.calc{border-color:#3B82F655;color:#BFD6FE}.pp-b.bor{border-color:#3B82F6;border-style:dashed;color:#BFD6FE}.pp-b.fic{border-color:var(--am);border-style:dashed;color:#FCD9A0}.pp-b.blk{border-color:#EF444466;color:#FCA5A5}.pp-b.aut{border-color:#8B5CF666;color:#DDD6FE}.pp-b.sim{border-color:var(--am);color:#FCD9A0}
.pp-mets{display:flex;flex-direction:column;gap:10px}.pp-mh{display:flex;justify-content:space-between;font:700 13px Inter}.pp-mh span{color:var(--c)}
.pp-m{display:grid;grid-template-columns:40px minmax(0,1fr) 40px;gap:8px;align-items:end}.pp-m>span{font:800 18px/1 Montserrat,Inter}.pp-m>span:last-child{text-align:right}.pp-m small{display:block;text-align:center;color:var(--mu);font-size:12px;margin-bottom:4px}
.pp-m i{display:flex;justify-content:space-between;gap:4px;height:8px;background:var(--s3);border-radius:4px;overflow:hidden}.pp-m em{display:block;height:100%;border-radius:4px;min-width:3px}
.pp-st{font:700 13px Inter;margin:12px 0 4px;color:#CBD5E1}.pp-ul{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;font-size:13.5px}.pp-ul.ok{list-style:none;padding:0}.pp-ul.ok li.si{color:#A7F3C4}.pp-ul.ok li.no{color:#FCA5A5}.pp-blk .pp-ul{list-style:none;padding:0;color:#AAB4C3}
.pp-q{font:600 15px Inter;margin:0 0 10px}.pp-op{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto 36px;gap:8px;align-items:center;padding:8px 10px;border-radius:7px;background:var(--s3);margin-bottom:6px;overflow:hidden;font-size:14px}
.pp-op i{position:absolute;inset:0 auto 0 0;background:#94A3B826}.pp-op.top i{background:#F59E0B3a}.pp-op>*:not(i){position:relative}.pp-op small{color:var(--mu);text-align:right}.pp-op span{overflow-wrap:anywhere}
.pp-dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 10px;font-size:12.5px;margin:10px 0}.pp-dl dt{color:var(--mu)}.pp-dl dd{margin:0}
.pp-con{border:1px solid #F59E0B44;background:#F59E0B0d;border-radius:8px;padding:10px}.pp-con b{font-size:13px;color:#FCD9A0}.pp-con p{margin:4px 0 0;font-size:13px}
.pp-leg{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:13px}.pp-leg li{display:flex;flex-direction:column;gap:2px}.pp-leg span:not(.pp-b){color:var(--mu)}.pp-leg .pp-b{align-self:flex-start}
.pp-gu{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}.pp-gu li{display:grid;grid-template-columns:86px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid var(--ln);font-size:13.5px}.pp-gu code{color:var(--mu);font:12.5px ui-monospace,monospace}.pp-gu b{display:block}.pp-gu em{color:#FCD9A0}
.pp .cs-h1+.cs-sub{margin-top:6px}.pp-sb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}.pp-sb figure{margin:0}.pp-sb canvas{width:100%;height:auto;border-radius:6px;border:1px solid var(--ln);display:block}.pp-sb figcaption{font-size:11.5px;color:var(--mu);margin-top:4px}
@media(max-width:1100px){.pp-g3{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pp-top{grid-template-columns:minmax(0,1fr)}}
@media(max-width:760px){.pp-g3,.pp-g2{grid-template-columns:minmax(0,1fr)}.pp-flow ol{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:12px}.pp-sb{grid-template-columns:repeat(3,minmax(0,1fr))}}
.cs-btn.rec{border-color:#EF4444;color:#FCA5A5;background:#EF444414}
.cs-brand{min-height:44px}.cs-prod{min-height:44px;line-height:44px}.cs-plan div{color:#9AA4B2}.cs-plan em{color:#AAB4C3}
@media(max-width:959px){.cs-save{font-size:0;gap:0;flex:none}.cs-eco{margin-left:4px}}
.cs-logo{align-items:center}.cs-logo img{width:56px;height:56px;object-fit:contain;border-radius:10px;background:var(--s3);border:1px solid var(--ln)}.cs-logo-ph{display:grid;place-items:center;width:56px;height:56px;border-radius:10px;border:1px dashed var(--ln2);color:var(--mu);font-size:11px;text-align:center}
.cs-desde{display:flex;align-items:center;gap:14px;margin:12px 0 0;padding:14px 16px;border:1px solid #8B5CF655;border-radius:14px;background:linear-gradient(135deg,#8B5CF61f,#8B5CF608);color:inherit}
.cs-desde-ic{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:#8B5CF6;color:#fff;flex:none}.cs-desde-ic .ic{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.cs-desde-tx{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}.cs-desde-tx b{font:700 15px Inter,system-ui,sans-serif}.cs-desde-tx span{font-size:13.5px;line-height:1.45;opacity:.85}
aside.cs-desde a.cs-desde-btn{flex:none;min-height:44px;background:#7C3AED;color:#fff;border-color:transparent;box-shadow:none;white-space:nowrap}aside.cs-desde a.cs-desde-btn:hover{background:#6D28D9}aside.cs-desde a.cs-desde-btn:focus-visible{outline:3px solid #C4B5FD;outline-offset:2px}
@media (max-width:640px){.cs-desde{flex-wrap:wrap;gap:10px 12px}aside.cs-desde a.cs-desde-btn{width:100%;justify-content:center;white-space:normal;text-align:center}}
.cs-origen{display:block;margin:-4px 0 14px;padding:9px 12px;border:1px solid var(--ln);border-radius:10px;background:var(--s1);font-size:13.5px;color:var(--mu)}.cs-origen .ic{color:var(--gr);vertical-align:-3px;margin-right:6px}.cs-origen a{color:#C4B5FD;font-weight:600;min-height:24px;display:inline-flex;align-items:center;margin-left:4px}
.tu-ring{position:fixed;z-index:70;pointer-events:none;border:3px solid #22D3EE;border-radius:12px;box-shadow:0 0 0 9999px rgba(5,7,10,.5);transition:top .2s,left .2s,width .2s,height .2s}
.tu-box{--ln:#262E39;--ln2:#323B48;--s2:#171D25;--tx:#E6EAF0;--mu:#8B95A5;--gr:#22C55E;position:fixed;z-index:71;width:min(360px,calc(100vw - 32px));padding:16px 18px;border:1px solid #22D3EE88;border-radius:14px;background:#0F1620;color:#E6EAF0;font:15px/1.5 Inter,system-ui,sans-serif;box-shadow:0 18px 48px rgba(0,0,0,.55)}
.tu-box.mov{left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));width:auto;max-height:52vh;overflow-y:auto}
.tu-box h2{margin:2px 0 6px;font:700 18px/1.3 Inter,system-ui,sans-serif;color:#F8FAFC}.tu-box p{margin:0}.tu-box #tu-d{color:#CBD5E1;font-size:14.5px}.tu-k{font:600 12.5px Inter,system-ui,sans-serif;color:#67E8F9;letter-spacing:.02em}
.tu-dots{display:flex;gap:6px;margin:12px 0 10px}.tu-dots i{width:8px;height:8px;border-radius:50%;background:#334155}.tu-dots i.on{background:#22D3EE;width:20px;border-radius:4px}
.tu-acc{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.tu-sp{flex:1}.tu-box .cs-btn{min-height:44px}.tu-box .cs-btn:focus-visible{outline:3px solid #67E8F9;outline-offset:2px}
@media(max-width:360px){.tu-acc .tu-sp{display:none}.tu-acc .cs-btn{flex:1 1 auto;justify-content:center}}
@media(prefers-reduced-motion:reduce){.tu-ring{transition:none}}
`; document.head.appendChild(css);
window.__cs = {ST, UI, proy, total, dibujar, datosPartido, cifrasSinRespaldo, repartirGuion, tipoVideo, estadoPartes, tjResolver, puntosClave, textoPublicar, interpretarPedido, contradicciones, afirmaciones, rotuloDe, tituloHonesto, insertarPasos, pasosPara, guionPasos};
if (location.hash.startsWith('#creator') && S.P.length) render();
})();
