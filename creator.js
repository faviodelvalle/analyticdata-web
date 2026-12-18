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
/* almacenamiento local de archivos. Safari en navegación privada rechaza guardar Blobs en IndexedDB (a veces aborta sin avisar):
   1) se intenta el Blob; 2) si falla, se guarda como bytes (ArrayBuffer); 3) si también falla, queda en memoria mientras la pestaña esté abierta (y se avisa). */
const MEMF = new Map(); let idbP = null; const ALM = {modo: 'idb'};
const conTiempo = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('tiempo')), ms))]);
const idb = () => idbP ||= conTiempo(new Promise((ok, ko) => { let r; try { r = indexedDB.open('ad_cs', 1); } catch (e) { ko(e); return; } r.onupgradeneeded = () => r.result.createObjectStore('audio'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('bloqueado')); }), 6000).catch(e => { idbP = null; throw e; });
const idbTx = (d, modo, fn) => new Promise((ok, ko) => { try { const t = d.transaction('audio', modo), q = fn(t.objectStore('audio')); t.oncomplete = () => ok(q?.result); t.onerror = () => ko(t.error || new Error('idb')); t.onabort = () => ko(t.error || new Error('abortado')); } catch (e) { ko(e); } });
const idbPutCrudo = async (k, v) => conTiempo(idbTx(await idb(), 'readwrite', st => st.put(v, k)), 20000);
async function idbPut(k, v) { const blob = v instanceof Blob;
 try { await idbPutCrudo(k, v); return 'idb'; } catch (e1) {}
 if (blob) { try { const ab = await v.arrayBuffer(); await idbPutCrudo(k, {__ab: ab, type: v.type || '', name: v.name || ''}); return 'idb'; } catch (e2) {} }
 MEMF.set(k, v); if (ALM.modo !== 'memoria') { ALM.modo = 'memoria'; try { avisoMemoria(); } catch (e) {} } return 'memoria'; }
const idbGet = async k => { if (MEMF.has(k)) return MEMF.get(k); try { const r = await conTiempo(idbTx(await idb(), 'readonly', st => st.get(k)), 8000); if (r && r.__ab) { const b = new Blob([r.__ab], {type: r.type}); return r.name ? new File([b], r.name, {type: r.type}) : b; } return r; } catch (e) { return undefined; } };
const idbDel = async k => { MEMF.delete(k); try { await conTiempo(idbTx(await idb(), 'readwrite', st => st.delete(k)), 6000); } catch (e) {} };
function avisoMemoria() { const t = 'Este navegador (por ejemplo, Safari en navegación privada) no deja guardar archivos. Lo que grabes queda disponible mientras esta pestaña esté abierta: terminá y descargá el video antes de cerrarla, o usá una pestaña normal para que quede guardado.'; if (typeof aviso === 'function') aviso(t); const b = document.querySelector('.cs-memaviso'); if (!b && document.querySelector('.cs')) { const d = document.createElement('p'); d.className = 'cs-alert warn cs-memaviso'; d.setAttribute('role', 'status'); d.textContent = t; document.querySelector('.cs-main, .cs')?.prepend(d); } }

/* ---------- datos de partido (capa de datos: fuente + licencia + nivel en cada proyecto) ---------- */
const eqN = id => S.E[id]?.s || S.E[id]?.n || 'Equipo', eqNL = id => S.E[id]?.n || eqN(id), eqT = id => (S.E[id]?.tla || eqN(id).slice(0, 3)).toUpperCase();
const jugado = p => p.st === 'FINISHED' || p.st === 'AWARDED';
/* Escudos en la interfaz (5-dic, decisión de FAVIO: reales mientras sea prototipo; insignias.js cambia la imagen por la insignia propia si falta). Nunca entran en los videos exportados. */
const escE = (id, cl = '') => { const e = S.E?.[id], src = e?.e || (id ? 'img/equipo_' + id + '.png' : ''); return src ? `<img class="cs-esc ${cl}" src="${h(src)}" alt="" width="20" height="20" loading="lazy" decoding="async">` : ''; };
const escC = (c, cl = '') => { const C = S.CC?.[c], src = C?.e || (c ? 'img/competicion_' + c + '.png' : ''); return src ? `<img class="cs-esc cs-escc ${cl}" src="${h(src)}" alt="" width="16" height="16" loading="lazy" decoding="async">` : ''; };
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
 ({portada: escPortada, datos: escDatos, racha: escRacha, pizarra: e.vista3d ? escPizarra3D : escPizarra, texto: escTexto, cierre: escCierre, encuesta: escEncuesta, intro: escIntro, tarjeta: escTarjeta, video: escVideo, foto: escFoto, calor: escCalor, serie: escSerie, ficha: escFicha}[e.tipo] || escTexto)(c, p, e, lt, k, box, u, tin, vert);
 c.restore(); if (e.tipo !== 'intro') dibRotulo(c, p, e, W, box, u, vert);
 /* rótulo de origen del dato (punto 17) */
 const rot = e.paq?.rot ? e.paq.rot : e.tipo === 'pizarra' ? (e.vista3d ? 'Reconstrucción 3D · ' : '') + (e.piz?.fuente && /no tracking/i.test(e.piz.fuente) ? 'Posiciones de eventos registrados · no tracking · ' + e.piz.fuente.split('·')[0].trim() : 'Ilustrativo · ' + (e.piz?.fuente ? 'base: ' + e.piz.fuente : 'no reproduce posiciones reales')) : e.tipo === 'tarjeta' ? rotTarjeta(p, e) : e.tipo === 'video' ? (e.vid ? 'Video propio del creador · sin audio original' : '') : e.tipo === 'encuesta' ? (p.encuesta?.etiqueta || ENC_ROT) : (e.tipo === 'datos' || e.tipo === 'racha' || e.tipo === 'portada') && d ? d.etiqueta : '';
 if (rot) { let fs = 14 * u; c.font = F(600, fs); while (c.measureText(rot).width + 22 * u > W - 2 * pad && fs > 9 * u) { fs -= .5 * u; c.font = F(600, fs); } const tw = c.measureText(rot).width + 22 * u, rx = W / 2 - tw / 2, ry = box.y + box.h + 10 * u; const amb = (e.paq && /ilustrativo|sin_datos/.test(e.paq.o)) || e.tipo === 'pizarra' || e.tipo === 'encuesta' || (e.tipo === 'tarjeta' && /sin fuente|creador/.test(rot)); c.fillStyle = amb ? 'rgba(245,158,11,.14)' : 'rgba(148,163,184,.12)'; rr(c, rx, ry, tw, 26 * u, 13 * u); c.fill();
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
 c.font = F(600, 15 * u); c.fillStyle = '#AAB4C3'; c.textAlign = 'left'; if (!z.fijo) c.fillText(`Momento ${Math.min(z.kf.length, (cur.seg || 0) + (cur.e > .5 ? 2 : 1))} de ${z.kf.length}`, b.x, b.y + 62 * u); }

/* ---------- estado de la interfaz ---------- */
const UI = {sel: 0, t: 0, playing: false, zoom: 1, kf: 0, pick: null, pf: {comp: '', temp: '', eq: '', est: 'jug'}, msg: '', hist: [], fut: [], ultT: 0, exp: null, wiz: {plantilla: 'jugada', formato: '9:16', tono: 'tactico', partido: null}};
const AU = {}; // narración decodificada por proyecto: {buf, url, el}
function commit(p, grupo) { const now = Date.now(); if (!(grupo && now - UI.ultT < 1500 && UI.ultG === grupo)) { UI.hist.push(JSON.stringify(p)); if (typeof origenDe === 'function') origenDe(p).ediciones++; if (UI.hist.length > 60) UI.hist.shift(); UI.fut = []; } UI.ultT = now; UI.ultG = grupo; p.actualizado = new Date().toISOString(); guardar(); }
function deshacer(p, rehacer) { const A = rehacer ? UI.fut : UI.hist, B = rehacer ? UI.hist : UI.fut; if (!A.length) return; B.push(JSON.stringify(p)); const q = JSON.parse(A.pop()); Object.keys(p).forEach(k => delete p[k]); Object.assign(p, q); UI.sel = clamp(UI.sel, 0, p.escenas.length - 1); guardar(); pintarEditor(); }

/* ---------- vistas ---------- */
const NAV = [['', 'home', 'Inicio de Creator Studio'], ['nuevo', 'plus', 'Nuevo proyecto'], ['proyectos', 'folder', 'Mis proyectos'], ['editor', 'film', 'Editor de video'], ['partidos', 'ball', 'Partidos y datos'], ['postpartido', 'spark', 'Post-partido Champions'], ['plantillas', 'tpl', 'Plantillas'], ['marca', 'user', 'Marca e identidad'], ['exportaciones', 'down', 'Exportaciones'], ['glosario', 'info', 'Glosario'], ['estado', 'list', 'Estado del módulo']];
const PLAN = [['Reconstrucciones 3D', 'cube', 'Fase 4'], ['Asistente editorial IA', 'spark', 'Fase 3'], ['Planes y créditos', 'cog', 'Fase 6']];
function marco(act, cuerpo, ancho) {
 return `<div class="cs ${ancho ? 'cs-wide' : ''} perfil-${perfil()} tam-${ST.a11y?.tam || 1}"><button type="button" class="cs-skip" data-cs="skip">Saltar al contenido</button><header class="cs-top"><a class="cs-brand" href="#portada" title="AnalyticData">${lpLogo(22)}<b>AnalyticData</b></a><span class="cs-sep"></span><a class="cs-prod" href="#creator">AD Creator Studio</a>
  <nav class="cs-eco" aria-label="Productos"><a href="#inicio">Analytic</a><a href="#tactical">Tactical</a><a href="#creator" aria-current="page">Creator Studio</a></nav><span id="cs-save" class="cs-save"></span></header>
  <div class="cs-body"><aside class="cs-side">${selPerfil('side')}${selTam()}<nav aria-label="Creator Studio">${NAV.map(([k, i, t]) => `<a href="#creator${k ? '-' + k : ''}" ${act === k ? 'aria-current="page"' : ''}>${I(i, 17)}<span>${t}</span></a>`).join('')}</nav>
  <div class="cs-plan"><small>Próximas fases</small>${PLAN.map(([t, i, f]) => `<div>${I(i, 16)}<span>${t}</span><em>${f}</em></div>`).join('')}</div>
  <div class="cs-sidefoot"><b>Creator Studio</b><span>Transformá datos de fútbol en historias visuales.</span></div></aside><section class="cs-main" id="cs-main" tabindex="-1">${cuerpo}</section></div></div>`; }

function vInicio() {
 const p = proy(), n = ST.proyectos.length;
 return marco('', `${typeof bloqueArranque2==='function'?bloqueArranque2():bloqueArranque()}${perfil() === 'football' ? `<p class="cs-row"><a class="cs-btn pri" href="#creator-etapas">${I('ball', 16)} Video de fútbol por etapas</a></p>` + bloqueIdeas() : ''}<details class="cs-acerca"><summary>Sobre Creator Studio: qué funciona hoy, qué falta y próximas fases</summary><section class="cs-hero"><div class="cs-ht"><span class="cs-k">AD Creator Studio · MVP en el navegador</span><h1>Transformá datos de fútbol en historias visuales.</h1>
  <p>Elegís un partido, escribís tu interpretación con tus palabras y el estudio arma las escenas: gráficos animados con datos reales rotulados, pizarra táctica 2D, tu narración y subtítulos. Exportás un video de 15 segundos a 10 minutos sin salir de AnalyticData.</p>
  <div class="cs-row"><a class="cs-btn pri" href="#creator-nuevo">${I('plus', 16)} Nuevo proyecto</a>${p ? `<a class="cs-btn" href="#creator-editor">${I('film', 16)} Seguir con “${h(p.nombre)}”</a>` : `<button class="cs-btn" data-cs="demo">${I('play', 16)} Abrir el proyecto de demostración</button>`}${n ? `<a class="cs-btn ghost" href="#creator-proyectos">Mis proyectos (${n})</a>` : ''}</div></div>
  <figure class="cs-hv"><canvas id="cs-hero-cv" width="1280" height="720" aria-label="Video de ejemplo generado por el motor de Creator Studio"></canvas><figcaption>Generado en vivo por el motor del estudio · partido y equipos ficticios</figcaption></figure></section>
  <section class="cs-steps">${[['1', 'Partido', 'Real de la base de Analytic o de demostración, siempre rotulado.'], ['2', 'Guion', 'Tu texto. Cada párrafo es una escena y el estudio calcula cuánto dura leerlo.'], ['3', 'Escenas', 'Portada, gráfico animado, racha, pizarra 2D, idea destacada y cierre.'], ['4', 'Narración', 'Importás tu voz grabada y las escenas se ajustan a su duración.'], ['5', 'Exportar', 'MP4 vertical, horizontal o cuadrado, en 720p o 1080p.']].map(([n2, t, d]) => `<div><i>${n2}</i><b>${t}</b><span>${d}</span></div>`).join('')}</section>
  <section class="cs-g2"><div class="cs-box"><span class="cs-k">Qué funciona hoy</span><ul class="cs-ul">${['Proyectos con guardado automático, duplicado, versiones y recuperación al volver a entrar.', 'Selector de partidos con los datos reales de Analytic (10 ligas) y un partido de demostración.', 'Guion con duración estimada, división en escenas y aviso de cifras que no están en los datos.', 'Gráficos estadísticos animados y racha de resultados.', 'Pizarra táctica 2D editable: formaciones, movimientos en varios momentos, trayectorias, flechas y zona.', 'Narración importada (tu voz), sincronizada con las escenas, y subtítulos.', 'Exportación de video desde el navegador (MP4 cuando el navegador lo permite).'].map(t => `<li>${I('check', 16)}<span>${t}</span></li>`).join('')}</ul></div>
  <div class="cs-box"><span class="cs-k">Qué todavía no</span><ul class="cs-ul no">${['Asistente con IA: el guion lo escribís vos (fase 3).', 'Reconstrucción 3D y cámaras virtuales (fase 4).', 'Posiciones reales de jugadores: hace falta tracking con licencia (fase 5). La pizarra se rotula Ilustrativo.', 'Cuentas en la nube: hoy todo queda en este navegador.', 'Música y efectos: falta una biblioteca con licencia comercial.'].map(t => `<li>${I('x', 16)}<span>${t}</span></li>`).join('')}</ul></div></section>
  <section class="cs-box"><span class="cs-k">Antecedentes</span><p class="cs-sub">El prototipo anterior del configurador sigue disponible.</p><a class="cs-btn" href="${PROTO_TACTICAL}" target="_blank" rel="noopener">Ver el prototipo del configurador ${I('arrowr', 14)}</a></section>
  ${typeof xTiles === 'function' && SEC?.[2]?.[5] ? `<section class="cs-box"><span class="cs-k">Funciones previstas en el ecosistema</span>${xTiles(SEC[2][5])}</section>` : ''}<section class="cs-box"><span class="cs-k">Próximas fases</span>${PLAN.map(([t, i, f]) => `<p class="cs-row">${I(i, 16)} ${t} <em class="cs-nota">${f}</em></p>`).join('')}</section></details>`); }

function filaPartido(x) { const c = S.CC[x.c] || {}, j = jugado(x);
 return `<button class="cs-mrow" data-cs="elegirp" data-id="${x.id}"><span class="cs-md">${fecha(x.f)}<small>${escC(x.c)}${h(c.n || x.c)}</small></span><span class="cs-mt"><b class="cs-eql"><span>${h(eqN(x.l))}</span>${escE(x.l)}</b><em>${j ? `${x.gl} - ${x.gv}` : 'vs'}</em><b class="cs-eqv">${escE(x.v)}<span>${h(eqN(x.v))}</span></b></span><span class="cs-mdat">${j ? '<i class="ok">Resultado</i><i class="ok">Forma</i>' : '<i class="mid">Previa</i><i class="ok">Forma</i>'}<i class="no">Eventos</i><i class="no">Tracking</i></span></button>`; }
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
  <div class="cs-row"><button class="cs-btn sm pri" data-cs="abrir" data-id="${p.id}">Abrir</button><button class="cs-btn sm" data-cs="duplicar" data-id="${p.id}">${I('dup', 14)} Duplicar</button><button class="cs-btn sm" data-cs="versiones" data-id="${p.id}">${I('hist', 14)} Versiones</button><button class="cs-btn sm" data-cs="mplsave" data-id="${p.id}">${I('tpl', 14)} ${enLang() ? 'Save as template' : 'Guardar como plantilla'}</button><button class="cs-btn sm danger" data-cs="borrar" data-id="${p.id}">${I('trash', 14)} Borrar</button></div></div></article>`).join('')}</div>`
  : `<div class="cs-empty">${I('folder', 28)}<b>Todavía no hay proyectos</b><span>Empezá uno nuevo o abrí el de demostración para ver cómo funciona.</span><div class="cs-row"><a class="cs-btn pri" href="#creator-nuevo">Nuevo proyecto</a><button class="cs-btn" data-cs="demo">Proyecto de demostración</button></div></div>`}
 <div id="cs-dlg"></div>`); }

function vPartidos() { return marco('partidos', `<h1 class="cs-h1">Partidos y datos</h1><p class="cs-sub">Los mismos partidos de AD Analytic, sin copiar la base. Elegí uno para crear un video con esos datos.</p>
 <section class="cs-box">${selector()}</section>
 <section class="cs-box"><span class="cs-k">Qué se puede hacer con cada nivel de datos</span><table class="cs-tab"><thead><tr><th>Datos disponibles</th><th>Gráficos</th><th>Pizarra / reconstrucción</th><th>Hoy</th></tr></thead><tbody>
 <tr><td>Resultado y forma (football-data.org)</td><td>Resultado, medio tiempo, promedios y puntos de los últimos 5, racha</td><td>C · Simulación ilustrativa</td><td><span class="cs-est on">Disponible</span></td></tr>
 <tr><td>Eventos (remates, pases, xG)</td><td>xG, remates, mapas de remates, redes de pases</td><td>B · Reconstrucción estimada</td><td><span class="cs-est off">Requiere proveedor con licencia</span></td></tr>
 <tr><td>Tracking (posición de los 22 y la pelota)</td><td>Mapas de calor, velocidades</td><td>A · Basada en datos registrados</td><td><span class="cs-est off">Requiere proveedor con licencia</span></td></tr></tbody></table></section>`); }

function vPlantillas() { return marco('plantillas', `<h1 class="cs-h1">Plantillas</h1><p class="cs-sub">Son estructuras, no videos terminados: traen las escenas y marcas para que escribas tu propio guion. Nada se completa con frases genéricas.</p>
 ${mplL().length ? mplSec() : ''}
 <div class="cs-tpls big">${PLANTILLAS.map(t => `<div class="cs-tpl"><b>${t.n}</b><span>${t.d}</span><small>${t.dur} s · ${t.esc.map(([e]) => TIPOS[e][0]).join(' → ')}</small><button class="cs-btn sm" data-cs="usart" data-k="${t.k}">Usar esta plantilla</button></div>`).join('')}</div>
 ${mplL().length ? '' : mplSec()}
 <section class="cs-box"><span class="cs-k">Pendientes</span><p class="cs-sub">Necesitan datos de jugadores o de eventos que hoy no tenemos con licencia: ${PLANT_PEND.join(', ')}.</p></section>`); }

function vMarca() { const m = ST.marca; return marco('marca', `<h1 class="cs-h1">Marca e identidad</h1><p class="cs-sub">Tu nombre y tu color van en todos tus videos. La marca de AnalyticData es opcional.</p>
 <section class="cs-box cs-marca"><label class="cs-lab">Nombre del canal<input type="text" data-csm="nombre" maxlength="40" value="${h(m.nombre)}"></label><label class="cs-lab">Usuario<input type="text" data-csm="usuario" maxlength="40" value="${h(m.usuario)}"></label>
 <label class="cs-lab">Frase de cierre<input type="text" data-csm="cta" maxlength="60" value="${h(m.cta || '')}" placeholder="Análisis propio con datos verificables"></label>
 <label class="cs-lab">Color de acento<span class="cs-cols">${['#22C55E', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#14B8A6', '#E2E8F0'].map(c => `<button data-cs="color" data-v="${c}" aria-pressed="${m.color === c}" style="--c:${c}" aria-label="Color ${c}"></button>`).join('')}</span></label>
 <label class="cs-chk"><input type="checkbox" data-csm="marcaAgua" ${m.marcaAgua ? 'checked' : ''}> Mostrar “AnalyticData · Creator Studio” en el video</label>
 <div class="cs-lab">Logo del canal<div class="cs-row cs-logo">${m.logo ? `<img src="${m.logo}" alt="Tu logo" width="56" height="56">` : '<span class="cs-logo-ph">Sin logo</span>'}<label class="cs-btn sm">${m.logo ? 'Cambiar' : 'Subir logo'}<input type="file" accept="image/png,image/jpeg,image/webp" data-cs="logo" hidden></label>${m.logo ? '<button class="cs-btn sm danger" data-cs="quitarlogo">Quitar</button>' : ''}</div><small class="cs-nota">PNG, JPG o WEBP. Se achica a 256 px y queda solo en este navegador. Usá un logo tuyo: no escudos de clubes ni marcas de otros.</small></div>
 <canvas id="cs-marca-cv" width="640" height="360"></canvas><p class="cs-nota">El logo aparece arriba a la izquierda de cada escena, en el cierre y en la escena “Intro de marca” (agregala desde el editor). Pendiente: tipografías propias.</p></section>${campoRotMarca()}`); }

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
   <section class="ed-p"><h3>Agregar escena</h3><div class="ed-pf"><span class="cs-nota">Modo</span>${selPerfil()}</div><p class="cs-nota easy-only">Modo Easy: escenas básicas. Las de datos y pizarra están en Pro y Football.</p><div class="ed-lib">${[['portada', 'Portada'], ['datos', 'Gráfico de datos'], ['racha', 'Racha'], ['pizarra', 'Pizarra: pase en profundidad', 'profundidad'], ['pizarra', 'Pizarra: presión alta', 'presion'], ['pizarra', 'Pizarra: ataque por banda', 'banda'], ['pizarra', 'Pizarra en blanco', 'base'], ['pizarra', 'Concepto: entre líneas', 'entre-lineas'], ['pizarra', 'Concepto: 5 carriles', 'carriles'], ['pizarra', 'Concepto: cuadrado en el medio', 'box'], ['tarjeta', 'Tarjeta de dato'], ['video', 'Video propio + dibujos'], ['foto', 'Fotos propias'], ['texto', 'Idea destacada'], ['cierre', 'Cierre'], ['intro', 'Intro de marca']].map(([t, n, j]) => `<button data-cs="add" data-t="${t}" ${j ? `data-j="${j}"` : ''} style="--c:${TIPOS[t][2]}">${I(TIPOS[t][1], 16)}<span>${n}</span></button>`).join('')}</div><p class="cs-nota">Se agrega después de la escena elegida.</p></section></div>
  <div class="ed-c"><section class="ed-p ed-prev"><div class="ed-stage f${p.formato.replace(':', '')}"><canvas id="cs-cv"></canvas></div>
   <div class="ed-tr"><button class="cs-ib big" data-cs="play" aria-label="Reproducir">${I(UI.playing ? 'pause' : 'play', 20)}</button><span class="ed-time" id="cs-time">${mmss(UI.t)} / ${mmss(tot)}</span><input type="range" id="cs-scrub" min="0" max="${tot}" step="0.05" value="${UI.t}" aria-label="Posición">
   <button class="cs-ib ${p.subt ? 'on' : ''}" data-cs="subt" title="Subtítulos">${I('sub')}</button><button class="cs-ib ${p.narr && !p.narr.mute ? 'on' : ''}" data-cs="mute" title="Narración" ${p.narr ? '' : 'disabled'}>${I(p.narr && !p.narr.mute ? 'vol' : 'mute')}</button></div>${avisos.map(([c, t]) => `<p class="cs-alert ${c}">${t}</p>`).join('')}</section>
   <section class="ed-p" id="cs-insp">${e ? inspector(p, e) : '<p class="cs-nota">Sin escenas.</p>'}</section></div>
  <div class="ed-r"><section class="ed-p" id="cs-guion">${panelGuion(p)}</section><section class="ed-p" id="cs-p-narr">${panelNarr(p)}</section>
   <section class="ed-p ed-ia"><h3>${I('spark', 16)} Asistente editorial</h3><p class="cs-nota">Hoy no hay IA generativa: el guion es 100% tuyo. El estudio sí revisa la duración y las cifras contra los datos cargados. La IA llega en la fase 3 y no va a cambiar tu análisis sin que lo aceptes.</p></section></div></div>
 <section class="ed-p ed-tl" id="cs-tl">${timeline(p)}</section>`;
 montarCanvas(); pintarGuionInfo(); dibujarTL(); pintarEstadoGuardado(); if (e && e.tipo === 'pizarra') montarPizarra(p, e); if (e && e.tipo === 'video') montarVideoEd(p, e); if (typeof libAdd3D === 'function') { libAdd3D(); a11yFix(); } if (typeof narrVersiones === 'function') narrVersiones(); if (typeof edEstudio === 'function') edEstudio(); if (typeof nivAplicar === 'function') nivAplicar(); }
function inspector(p, e) { const T = TIPOS[e.tipo], lk = e.bloqueada ? 'disabled' : '';
 let x = `<div class="ed-ih"><h3 style="--c:${T[2]}">${I(T[1], 16)} Escena ${UI.sel + 1}: ${T[0]}</h3><div class="cs-row"><button class="cs-ib" data-cs="mover" data-d="-1" title="Mover antes" ${UI.sel ? '' : 'disabled'}>←</button><button class="cs-ib" data-cs="mover" data-d="1" title="Mover después" ${UI.sel < p.escenas.length - 1 ? '' : 'disabled'}>→</button><button class="cs-ib" data-cs="dupe" title="Duplicar">${I('dup')}</button><button class="cs-ib ${e.bloqueada ? 'on' : ''}" data-cs="lock" title="${e.bloqueada ? 'Desbloquear' : 'Bloquear: no cambia al volver a dividir el guion'}">${I(e.bloqueada ? 'lock' : 'unlock')}</button><button class="cs-ib danger" data-cs="del" title="Eliminar escena" ${p.escenas.length > 1 ? '' : 'disabled'}>${I('trash')}</button></div></div>
 ${e.bloqueada ? '<p class="cs-alert info">Escena bloqueada: dividir el guion no la modifica. Desbloqueala para editarla.</p>' : ''}
 <div class="ed-f"><label class="cs-lab">Tipo<select data-ce="tipo" ${lk}>${Object.entries(TIPOS).map(([k, [n]]) => `<option value="${k}" ${e.tipo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
 <label class="cs-lab grow">Título en pantalla<input type="text" data-ce="titulo" value="${h(e.titulo)}" maxlength="90" ${lk}></label><label class="cs-lab">Duración (s)<input type="number" data-ce="dur" value="${e.dur}" min="2" max="60" step="0.5" ${lk}></label></div>
 <label class="cs-lab">Narración de esta escena (sale en subtítulos)<textarea data-ce="texto" rows="2" ${lk}>${h(e.texto)}</textarea></label>${campoRotulo(p, e, lk)}${e.tipo === 'tarjeta' ? (cargarKB(), htmlKbFicha(kbBusca(e.tj?.etiqueta) || (p.partido && e.tj?.k !== 'manual' ? kbBusca(tjResolver(p, e).n) : null))) : ''}${e.tipo === 'tarjeta' && e.tj?.origen === 'tactical' ? `<div class="cs-alert info"><b>Ficha de métrica de AD Tactical:</b> ${h(e.tj.etiqueta)}${e.tj.variante ? ' · variante: ' + h(e.tj.variante) : ''}${e.tj.definicion ? '. ' + h(e.tj.definicion) : ''}<br>Fuente: ${h(e.tj.fuente)}${e.tj.muestra ? ' · Muestra: ' + h(e.tj.muestra) : ''}</div>` : ''}
 ${e.tipo === 'texto' || e.tipo === 'cierre' ? `<label class="cs-lab">Frase en pantalla (si queda vacía, se usa la narración)<input type="text" data-ce="frase" value="${h(e.frase || '')}" maxlength="160" ${lk}></label>` : ''}`;
 if (e.tipo === 'datos') { const M = p.partido?.metricas || []; x += `<div class="cs-lab">Métricas en el gráfico${M.length ? '' : ': elegí un partido'}</div><div class="ed-chks">${M.map(m => `<label class="cs-chk"><input type="checkbox" data-cm="${m.k}" ${!e.metricas || e.metricas.includes(m.k) ? 'checked' : ''} ${lk}> ${h(m.n)}</label>`).join('')}</div>${p.partido?.fuente === 'real' ? '<p class="cs-nota">Solo se muestran métricas que existen en la fuente. Posesión, xG o remates necesitan un proveedor de eventos.</p>' : ''}`; }
 if (e.tipo === 'tarjeta') x += inspTarjeta(p, e, lk);
 if (e.tipo === 'video') x += inspVideo(p, e, lk); if (e.tipo === 'foto') x += inspFoto(p, e, lk); x += htmlDer(p, e, lk);
 if (e.tipo === 'encuesta') x += `<p class="cs-alert warn">${p.encuesta ? h(p.encuesta.etiqueta) + '. ' + h(p.encuesta.alcance) : 'Este proyecto no tiene encuesta: la escena queda vacía.'}</p>`;
 if (e.tipo === 'pizarra') { const z = e.piz; x += inspPiz3D(e, lk) + `<div class="ed-pz"><div class="ed-pzbar"><span class="cs-k">Momentos</span>${z.kf.map((_, i) => `<button class="cs-chip" data-cs="kf" data-i="${i}" aria-pressed="${UI.kf === i}">${i + 1}</button>`).join('')}<button class="cs-chip" data-cs="kfadd" ${z.kf.length >= 5 || e.bloqueada ? 'disabled' : ''}>+ momento</button><button class="cs-chip" data-cs="kfdel" ${z.kf.length <= 2 || e.bloqueada ? 'disabled' : ''}>Quitar</button></div>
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
 <div id="cs-ginfo" class="ed-ginfo"></div><div class="cs-row"><button class="cs-btn sm pri" data-cs="dividir">Dividir en escenas</button><button class="cs-btn sm" data-cs="puntos">${I('spark', 15)} Puntos clave</button><button class="cs-btn sm" data-cs="tp">${I('mic', 15)} Teleprompter</button><button class="cs-btn sm" data-cs="actos" title="Gancho, contexto, mecanismo, evidencia, matiz, alternativa y conclusión propia">${I('list', 15)} Guion en 7 pasos</button><button class="cs-btn sm" data-cs="estructura">Insertar estructura</button><button class="cs-btn sm ${DIC.st !== 'idle' ? 'rec' : ''}" id="cs-dic" data-cs="dictar" ${DIC.ns ? '' : 'hidden'}>${I('mic', 15)} ${DIC.st !== 'idle' ? 'Detener dictado' : 'Dictar'}</button><button class="cs-btn sm" data-cs="srt" title="Archivo de subtítulos para YouTube, TikTok o un editor de video">${I('sub', 15)} Subtítulos .srt</button><button class="cs-btn sm" data-cs="desctxt" title="Descripción por escenas para lectores de pantalla y accesibilidad">${I('info', 15)} Descripción en texto</button></div><p id="cs-dicp" class="cs-nota" role="status">${h(DIC.msg)}</p>`; }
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
 <div id="cs-procw"></div><ul class="cs-ul sm"><li>${I('check', 15)}<span>Duración: <b>${mmss(tot)}</b> ${tot < 15 || tot > 600 ? '<em class="err">(debe estar entre 0:15 y 10:00)</em>' : ''}</span></li><li>${I('check', 15)}<span>${p.escenas.length} escenas · subtítulos ${p.subt ? 'sí' : 'no'} · narración ${p.narr ? (p.narr.mute ? 'silenciada' : 'sí') : 'no'}</span></li>
 <li>${I(mp4 ? 'check' : 'info', 15)}<span>Archivo: <b>${mt.includes('avc1') ? 'MP4 (H.264)' : mp4 ? 'MP4' : mt ? 'WebM' : 'no disponible'}</b>${mt.includes('avc1') ? ' · se abre en celulares, YouTube, Instagram y TikTok' : mp4 ? ' · este navegador no ofrece H.264: el MP4 sale con VP9, que algunos editores no abren. Con Chrome, Edge o Safari actualizados sale en H.264' : mt ? ' · este navegador no graba MP4; Chrome o Edge actualizados y Safari sí' : ' · este navegador no puede grabar video'}</span></li>
 <li>${I('info', 15)}<span>Se graba en tiempo real: tarda lo mismo que el video. Dejá esta pestaña visible.</span></li><li>${I('info', 15)}<span>Costo: cero. Todo se procesa en tu dispositivo.</span></li></ul>
 <div id="cs-expst"></div><div class="cs-row"><button class="cs-btn" data-cs="publicar">Texto para publicar</button><button class="cs-btn pri big" data-cs="grabar" ${ok ? '' : 'disabled'}>${I('down', 16)} Exportar ${x.dual ? '2 versiones · ' : ''}${mmss0(tot)}</button></div></div></div>`; }
async function exportar() { const p = proy(); if (!p || UI.grabando) return; const CD = controlDer(p); if (!CD.ok) { pintarCtrlDer(); aviso(`No se puede exportar para "${DESTINOS.find(d => d[0] === UI.derDest)[1]}": hay materiales sin derechos suficientes. Revisá el control de derechos.`); $q('#cs-derw')?.scrollIntoView({block: 'center'}); return; } pausa(); await precargarFotos(p); if (p.escenas.some(e => e.vista3d)) await cargarThree(); const res = (UI.exp || {res: 720}).res, FM = formatosExp(p), mt = tipoVideo(), tot = total(p), st = $q('#cs-expst');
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
 const ext = mt.startsWith('video/mp4') ? 'mp4' : 'webm', seg2 = (performance.now() - t0w) / 1000, nombre = (p.nombre || 'video').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'video';
 UI.videos = V2.map(v => { const blob = new Blob(v.parts, {type: mt.split(';')[0] || 'video/webm'}); return {blob, fname: `${nombre}_${v.f.replace(':', 'x')}_${res}p.${ext}`, f: v.f, url: URL.createObjectURL(blob)}; }); UI.ultimoVideo = UI.videos[0]; window.__csUltimoVideo = UI.ultimoVideo; window.__csVideos = UI.videos;
 UI.videos.forEach(v => ST.exportaciones.unshift({f: new Date().toISOString(), nombre: p.nombre, formato: v.f, res, dur: tot, ext, bytes: v.blob.size, seg: seg2})); ST.exportaciones.length = Math.min(ST.exportaciones.length, 50); p.exportado = true; guardarVersion(p, 'Exportación'); guardarYa();
 metExport(); st.innerHTML = `<p class="cs-alert ok">Listo: ${UI.videos.length > 1 ? '2 versiones' : ext.toUpperCase()} (${(UI.videos.reduce((s2, v) => s2 + v.blob.size, 0) / 1048576).toFixed(1)} MB) en ${seg2.toFixed(0)} s.</p><div class="ed-outs">${UI.videos.map((v, i) => `<div><video class="ed-out f${v.f.replace(':', '')}" src="${v.url}" controls playsinline></video><button class="cs-btn pri" data-cs="descargar" data-i="${i}">${I('down', 16)} Guardar ${v.f}</button></div>`).join('')}</div><div class="cs-row">${p.subt ? `<button class="cs-btn sm" data-cs="srt">${I('sub', 15)} Subtítulos .srt</button>` : ''}<button class="cs-btn sm" data-cs="publicar">Texto para publicar</button></div><p class="cs-nota" id="cs-dlmsg"></p>`; st.parentElement?.querySelector(':scope > .cs-row [data-cs="publicar"]')?.remove(); const gb = st.parentElement?.querySelector('[data-cs="grabar"]'); if (gb) gb.innerHTML = `${I('down', 16)} Exportar de nuevo`; exVerificar(tot, st); }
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
function pintarDictado() { [['#cs-dic', '#cs-dicp', '#cs-gt'], ['#cs-dic2', '#cs-dicp2', '#cs-ped'], ['#cs-dic3', '#cs-dicp3', '#cs-idea']].forEach(([bi, mi, ti]) => { const b = $q(bi), m = $q(mi); if (!b) return; b.hidden = !DIC.ns; const on = DIC.st !== 'idle' && (DIC.target || '#cs-gt') === ti; b.classList.toggle('rec', on); b.innerHTML = `${I('mic', 15)} ${on ? 'Detener dictado' : 'Dictar'}`; b.setAttribute('aria-pressed', on); if (m && !on && (DIC.target || '#cs-gt') === ti) m.textContent = DIC.msg; }); }
try { if (window.claude?.use) window.claude.use('dictation').then(d => { if (!d) return; DIC.ns = d;
 d.onState(({state, reason}) => { DIC.st = state; if (state === 'listening') DIC.msg = ''; if (reason && DIC_MSG[reason] != null) DIC.msg = DIC_MSG[reason]; if (reason === 'unavailable') DIC.ns = null; pintarDictado(); });
 d.onPartial(({text}) => { const m = $q(DIC.target === '#cs-ped' ? '#cs-dicp2' : DIC.target === '#cs-idea' ? '#cs-dicp3' : '#cs-dicp'); if (m && DIC.st !== 'idle') m.textContent = text ? '… ' + text : 'Escuchando…'; });
 d.onFinal(({text}) => { if (DIC.target === '#cs-ped' || DIC.target === '#cs-idea') { const tp2 = $q(DIC.target); if (!tp2 || !text) return; tp2.value = tp2.value.trim() ? tp2.value + text : text.trimStart(); tp2.dispatchEvent(new Event('input', {bubbles: true})); return; } const p = proy(), ta = $q('#cs-gt'); if (!p || !text) return; const base = ta ? ta.value : p.guion; const v = base.trim() ? base + text : text.trimStart(); if (ta) { ta.value = v; ta.dispatchEvent(new Event('input', {bubbles: true})); } else { commit(p, 'guion'); p.guion = v; guardar(); } });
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
 if (e.tipo === 'pizarra') return {a: aT || 'hecho', o: e.vista3d ? 'aproximado' : 'medido'};
 if (e.tipo === 'tarjeta') { const R = tjResolver(p, e); if (!R.ok) return {a: null, o: 'sin_datos'}; if (!R.fuente) return {a: 'interpretacion', o: 'sin_datos'}; const o = e.tj?.origen_dato || origenDeTexto((e.tj?.variante || '') + ' ' + R.n) || (R.clase === 'ficticio' ? 'ilustrativo' : 'medido'); return {a: 'estadistica', o}; }
 if (e.tipo === 'datos' || e.tipo === 'racha') return p.partido ? {a: 'estadistica', o: p.partido.fuente === 'real' ? 'medido' : 'ilustrativo'} : {a: null, o: 'sin_datos'};
 return {a: aT, o: aT === 'estadistica' ? (oT || 'medido') : oT}; }
function rotuloDe(p, e) { const A = rotuloAuto(p, e); if (sinEje(e)) return A; const v = ROT_VIEJO[e.rotulo] || [null, null];
 let a = ESCALA.afirmacion[e.afirmacion] ? e.afirmacion : v[0] || A.a, o = ESCALA.origen[e.origen] ? e.origen : v[1] || A.o;
 if (escIlustrativa(e)) o = 'ilustrativo'; if (a === 'estadistica' && A.a !== 'estadistica') a = A.a || 'interpretacion'; if (a === 'estadistica' && (!o || o === 'sin_datos' || o === 'ilustrativo')) o = A.o && A.o !== 'sin_datos' ? A.o : 'medido';
 return {a, o}; }
const etiqEje = (k, id, en) => (ESCALA[k][id] || [id, id])[en ? 1 : 0];
/* NOC-1207b · estilo propio de los rótulos en pantalla (ST.marca.rot): estilo, tamaño, idioma y mayúsculas. Nunca se pueden ocultar. */
const ROT_EST = {pildora: ['Píldora', 'Pill'], compacto: ['Compacto', 'Compact'], barra: ['Barra sólida', 'Solid bar'], acento: ['Con tu color', 'Your colour']}, ROT_TAM = {normal: ['Normal', 'Normal', 1], grande: ['Grande (mejor en celular)', 'Large (better on phones)', 1.25]};
const rotCfg = () => { const r = (ST.marca && ST.marca.rot) || {}; return {estilo: ROT_EST[r.estilo] ? r.estilo : 'pildora', tam: ROT_TAM[r.tam] ? r.tam : 'normal', idioma: r.idioma === 'en' ? 'en' : 'es', may: r.may !== false}; };
function dibRotulo(c, p, e, W, box, u, vert) { const R = Object.assign({}, rotuloDe(p, e)); if (proyGeneral(p) && R.a && R.a !== 'estadistica' && !ESCALA.afirmacion[e.afirmacion]) R.a = null; const L = [R.a && ['afirmacion', R.a], R.o && ['origen', R.o]].filter(Boolean); if (!L.length) return;
 const G = rotCfg(), en = G.idioma === 'en', cmp = G.estilo === 'compacto', acc = (ST.marca && ST.marca.color) || '#22C55E'; c.save(); c.textAlign = 'left';
 const med = k => { c.font = F(G.estilo === 'barra' ? 800 : cmp ? 700 : 800, (cmp ? 11.5 : 13) * k); return L.map(([q, id]) => { const t = etiqEje(q, id, en); return G.may ? t.toUpperCase() : t; }).map(T => [T, c.measureText(T).width + (cmp ? 20 : 26) * k]); };
 let k = u * ROT_TAM[G.tam][2], M = med(k); const disp = Math.max(60, W - box.x * 2), tot = () => M.reduce((a, m) => a + m[1], 0) + 6 * k * (M.length - 1);
 if (tot() > disp) { k = k * disp / tot(); M = med(k); }
 const hh = (cmp ? 20 : 24) * k, y = box.y - hh - (vert ? 8 : 2) * u, rad = G.estilo === 'barra' ? 4 * k : hh / 2; let x = W - box.x;
 L.map((q, i) => [q, M[i]]).reverse().forEach(([[q, id], [T, tw]]) => { const col = (ESCALA[q][id] || [])[2] || '#94A3B8'; x -= tw;
  if (G.estilo === 'barra') { c.fillStyle = 'rgba(2,6,23,.88)'; rr(c, x, y, tw, hh, rad); c.fill(); c.fillStyle = col; c.fillRect(x, y, 4 * k, hh); }
  else if (cmp) { c.fillStyle = 'rgba(2,6,23,.62)'; rr(c, x, y, tw, hh, rad); c.fill(); }
  else { c.fillStyle = hexA(col, .16); rr(c, x, y, tw, hh, rad); c.fill(); c.strokeStyle = hexA(G.estilo === 'acento' ? acc : col, G.estilo === 'acento' ? .95 : .6); c.lineWidth = (G.estilo === 'acento' ? 2 : 1.2) * k; c.stroke(); }
  c.fillStyle = col; const mx = x + (cmp ? 7 : 9) * k, my = y + hh / 2 - 3 * k; if (q === 'origen') c.fillRect(mx, my, 6 * k, 6 * k); else { rr(c, mx, my, 6 * k, 6 * k, 3 * k); c.fill(); }
  c.fillStyle = '#F8FAFC'; c.textBaseline = 'middle'; c.fillText(T, x + (cmp ? 16 : 19) * k, y + hh / 2 + .5 * k); x -= 6 * k; }); c.restore(); }
function pintarRotMuestra() { const cv = $q('#cs-rot-cv'); if (!cv) return; const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); c.fillStyle = '#0B1220'; c.fillRect(0, 0, W, H); c.fillStyle = '#16233A'; rr(c, 20, 60, W - 40, H - 80, 10); c.fill();
 const p = {escenas: [{tipo: 'texto'}], partido: {}}; [['hecho', 'medido', 18], ['hipotesis', 'modelo', 108]].forEach(([a, o, yy]) => { c.save(); c.translate(0, yy); dibRotulo(c, p, {tipo: 'texto', texto: '', afirmacion: a, origen: o}, W, {x: 20, y: 42, w: W - 40, h: 40}, 1, false); c.restore(); }); }
function campoRotMarca() { const G = rotCfg(), en = enLang(), sel = (k, O, v) => `<select data-csr="${k}">${Object.entries(O).map(([id, t]) => `<option value="${id}" ${v === id ? 'selected' : ''}>${en ? t[1] : t[0]}</option>`).join('')}</select>`;
 return `<section class="cs-box cs-marca cs-rotm" aria-labelledby="cs-rotm-h"><h2 class="cs-k" id="cs-rotm-h" style="grid-column:1/-1;margin:0">${en ? 'On-screen labels' : 'Rótulos en pantalla'}</h2>
 <label class="cs-lab">${en ? 'Style' : 'Estilo'}${sel('estilo', ROT_EST, G.estilo)}</label><label class="cs-lab">${en ? 'Size' : 'Tamaño'}${sel('tam', ROT_TAM, G.tam)}</label>
 <label class="cs-lab">${en ? 'Language of the labels in the video' : 'Idioma de los rótulos en el video'}${sel('idioma', {es: ['Español', 'Spanish'], en: ['Inglés', 'English']}, G.idioma)}</label>
 <label class="cs-chk"><input type="checkbox" data-csr="may" ${G.may ? 'checked' : ''}> ${en ? 'Capital letters' : 'En mayúsculas'}</label>
 <canvas id="cs-rot-cv" width="640" height="200" role="img" aria-label="${en ? 'Preview of the labels with the chosen style' : 'Vista previa de los rótulos con el estilo elegido'}"></canvas>
 <p class="cs-nota" style="grid-column:1/-1">${en ? 'They change how the labels look in all your videos, never what they say: the label (fact, statistic, interpretation, hypothesis, recommendation; measured, model, illustrative…) is always shown and cannot be hidden. If they do not fit, they shrink by themselves.' : 'Cambian cómo se ven los rótulos en todos tus videos, nunca lo que dicen: el rótulo (hecho, estadística, interpretación, hipótesis, recomendación; medido, modelo, ilustrativo…) siempre aparece y no se puede ocultar. Si no entran, se achican solos.'}</p></section>`; }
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
 const T = UI.vtool || 'flecha'; return `${esFutbol(p) ? `<div class="cs-alert warn"><p>${h(AVISO_TV)}</p><button type="button" class="cs-btn sm" data-cs="vapizarra" ${lk}>${I('board', 15)} Cambiar por pizarra</button></div>` : ''}<p class="cs-nota">${h(e.vid.nombre)} · ${mmss(e.vid.dur)} · material propio del creador.</p>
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

/* ---------- INC-005 · Creator para todos: inicio "¿Qué querés crear hoy?", modos Easy/Pro/Football sobre el mismo motor, fotos propias y plantillas generales. No se borra nada: el modo solo cambia qué se ve primero. ---------- */
const PERFILES = {easy: ['Easy', 'Sin saber editar: contás tu idea, sumás tus fotos o videos y recibís un borrador que después cambiás.'], pro: ['Pro', 'Todas las herramientas del editor: línea de tiempo, escenas, guion, narración, rótulos y exportación.'], football: ['Football', 'Todo lo de Pro, más partidos reales, pizarra táctica y datos de AD Analytic y AD Tactical.']};
ST.perfil ||= ST.proyectos.length ? 'pro' : 'easy';
const perfil = () => PERFILES[ST.perfil] ? ST.perfil : 'pro';
const selPerfil = (cls = '') => `<div class="cs-perfil ${cls}" role="group" aria-label="Modo de Creator Studio">${Object.entries(PERFILES).map(([k, [n]]) => `<button type="button" data-cs="perfil" data-k="${k}" aria-pressed="${perfil() === k}" title="${h(PERFILES[k][1])}">${n}</button>`).join('')}</div>`;
ICS.img = '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>';
ICS.cam = '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
ICS.clip = '<path d="M21 12.5 12.5 21a5 5 0 0 1-7-7l9-9a3.3 3.3 0 0 1 4.7 4.7l-9 9a1.7 1.7 0 0 1-2.4-2.4l8.3-8.3"/>';
ICS.lupa = '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>';
TIPOS.foto = ['Fotos propias', 'img', '#F97316'];
const escenaBase5 = escena; escena = (tipo, o = {}) => { if (tipo !== 'foto') return escenaBase5(tipo, o); return Object.assign({id: uid(), tipo: 'foto', dur: 5, titulo: '', texto: '', bloqueada: false, foto: null, kb: true, encuadre: 'cubrir'}, o.extra || {}); };

/* fotos propias: se guardan solo en este navegador (IndexedDB), con movimiento suave de cámara */
const IMG = {};
function imgEl(f) { if (!f?.key) return null; let v = IMG[f.key]; if (v) return v; const el = new Image(); v = IMG[f.key] = {el, ok: false};
 idbGet(f.key).then(bl => { if (!bl) { v.falta = true; frame(); return; } el.onload = () => { v.ok = true; frame(); }; el.onerror = () => { v.falta = true; }; el.src = URL.createObjectURL(bl); }).catch(() => { v.falta = true; }); return v; }
function escFoto(c, p, e, lt, k, b, u, tin, vert) { c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 40 : 32) * u); c.textAlign = 'left'; if (e.titulo) wrap(c, e.titulo, b.w).slice(0, 2).forEach((l, i) => c.fillText(l, b.x, b.y + 34 * u + i * 42 * u));
 const top = b.y + (e.titulo ? 70 : 10) * u, R = {x: b.x, y: top, w: b.w, h: b.y + b.h - top}; c.fillStyle = '#05070A'; rr(c, R.x, R.y, R.w, R.h, 12 * u); c.fill();
 const v = imgEl(e.foto); if (!v || !v.ok) { c.fillStyle = '#8B95A5'; c.font = F(600, 22 * u); c.textAlign = 'center'; c.fillText(!e.foto ? 'Sumá tu foto en el panel de la escena' : v?.falta ? 'La foto no está en este navegador: volvé a subirla' : 'Cargando foto…', R.x + R.w / 2, R.y + R.h / 2); return; }
 const iw = v.el.naturalWidth || 1, ih = v.el.naturalHeight || 1, cubrir = e.encuadre !== 'entera', s0 = cubrir ? Math.max(R.w / iw, R.h / ih) : Math.min(R.w / iw, R.h / ih), z = e.kb !== false ? 1 + .08 * clamp(lt / (e.dur || 5), 0, 1) : 1, s = s0 * z, w = iw * s, hh = ih * s;
 const dx = e.kb !== false && cubrir ? (k - .5) * Math.min(40 * u, Math.max(0, w - R.w) / 2) : 0;
 c.save(); rr(c, R.x, R.y, R.w, R.h, 12 * u); c.clip(); try { c.drawImage(v.el, R.x + (R.w - w) / 2 - dx, R.y + (R.h - hh) / 2, w, hh); } catch (err) {} c.restore(); }
async function guardarFoto(file) { if (!file || !/^image\//.test(file.type)) throw new Error('tipo'); if (file.size > 25 * 1048576) throw new Error('peso');
 const meta = await new Promise(ok => { const t = new Image(); t.onload = () => ok({w: t.naturalWidth, h: t.naturalHeight}); t.onerror = () => ok(null); t.src = URL.createObjectURL(file); setTimeout(() => ok(null), 8000); }); if (!meta) throw new Error('lectura');
 const key = 'f_' + uid(); await idbPut(key, file); return {key, nombre: file.name.slice(0, 80), w: meta.w, h: meta.h, derechos: true, f: new Date().toISOString()}; }
async function guardarVideoArchivo(file) { if (!file || !/^video\//.test(file.type)) throw new Error('tipo'); if (file.size > 300 * 1048576) throw new Error('peso');
 const meta = await new Promise(ok => { const t = document.createElement('video'); t.preload = 'metadata'; t.muted = true; t.onloadedmetadata = () => ok({dur: t.duration, w: t.videoWidth, h: t.videoHeight}); t.onerror = () => ok(null); t.src = URL.createObjectURL(file); setTimeout(() => ok(null), 8000); }); if (!meta || !isFinite(meta.dur)) throw new Error('lectura');
 const key = 'v_' + uid(); await idbPut(key, file); return {key, nombre: file.name.slice(0, 80), dur: +meta.dur.toFixed(2), w: meta.w, h: meta.h, ini: 0, derechos: true, f: new Date().toISOString()}; }
const ERR_ARCH = {tipo: 'Ese archivo no es una foto o un video que el navegador pueda leer.', peso: 'El archivo es muy pesado (fotos hasta 25 MB, videos hasta 300 MB).', lectura: 'Este navegador no puede leer ese archivo. Probá con JPG, PNG, MP4 o MOV.'};
async function subirFoto(p, e, file) { try { const f = await guardarFoto(file); commit(p); e.foto = f; guardar(); pintarEditor(); aviso('Foto cargada.'); } catch (err) { aviso(ERR_ARCH[err.message] || 'No se pudo guardar la foto en este navegador (falta espacio).'); } }
function inspFoto(p, e, lk) { if (!e.foto) return `<div class="vd-up"><p class="cs-alert info">Sumá una foto <b>tuya</b> o con permiso. Queda guardada solo en este navegador.</p>
  <label class="cs-chk"><input type="checkbox" id="cs-fder" ${lk}> La foto es mía o tengo permiso para usarla</label><label class="cs-btn" aria-disabled="true" id="cs-flab">${I('img', 16)} Elegir foto<input type="file" accept="image/*" data-cs="fotofile" hidden disabled></label></div>`;
 return `<p class="cs-nota">${h(e.foto.nombre)} · ${e.foto.w}×${e.foto.h} · material propio.</p><div class="ed-f"><label class="cs-lab">Encuadre<select data-cf="encuadre" ${lk}><option value="cubrir" ${e.encuadre !== 'entera' ? 'selected' : ''}>Llenar la pantalla</option><option value="entera" ${e.encuadre === 'entera' ? 'selected' : ''}>Foto entera</option></select></label></div>
 <div class="cs-row"><label class="cs-chk"><input type="checkbox" data-cf="kb" ${e.kb !== false ? 'checked' : ''} ${lk}> Movimiento suave de cámara</label><button class="cs-btn sm danger" data-cs="fquitar" ${lk}>Quitar foto</button></div>`; }

const proyGeneral = p => !p.partido && !p.escenas.some(e => ['pizarra', 'tarjeta', 'datos', 'racha'].includes(e.tipo));
function precargarFotos(p) { const L = p.escenas.filter(e => e.tipo === 'foto' && e.foto).map(e => imgEl(e.foto)).filter(Boolean); return Promise.race([Promise.all(L.map(v => v.ok || v.falta ? 1 : new Promise(ok => { const f = () => (v.ok || v.falta) ? ok() : setTimeout(f, 80); f(); }))), new Promise(ok => setTimeout(ok, 6000))]); }
/* plantillas generales del motor (no son una vertical nueva) */
const GEN_PLANT = [
 {k: 'g-producto', general: true, n: 'Publicidad de un producto', d: 'Mostrá lo que vendés con tus fotos, un beneficio claro y cómo comprarte.', dur: 30, esc: [['portada'], ['foto'], ['texto'], ['foto'], ['cierre']], guion: '[Lo que ofrezco]\n' + PH + '\n\n[Miralo]\n' + PH + '\n\n[Por qué elegirlo]\n' + PH + '\n\n[Así se usa]\n' + PH + '\n\n[Cómo comprar]\n' + PH},
 {k: 'g-clase', general: true, n: 'Clase en 1 minuto', d: 'Explicá una idea: pregunta, explicación, un ejemplo y lo que hay que recordar.', dur: 60, esc: [['portada'], ['texto'], ['foto'], ['texto'], ['cierre']], guion: '[La pregunta]\n' + PH + '\n\n[La idea]\n' + PH + '\n\n[Un ejemplo]\n' + PH + '\n\n[Para recordar]\n' + PH + '\n\n[Para practicar]\n' + PH},
 {k: 'g-emprende', general: true, n: 'Presentá tu emprendimiento', d: 'Quién sos, qué hacés, por qué elegirte y cómo contactarte.', dur: 45, esc: [['portada'], ['foto'], ['texto'], ['texto'], ['cierre']], guion: '[Quién soy]\n' + PH + '\n\n[Lo que hago]\n' + PH + '\n\n[Por qué elegirme]\n' + PH + '\n\n[Lo que dicen mis clientes]\n' + PH + '\n\n[Contacto]\n' + PH},
 {k: 'g-historia', general: true, n: 'Contá una historia', d: 'Comienzo, problema y final, con tus fotos y tu voz.', dur: 60, esc: [['portada'], ['foto'], ['texto'], ['foto'], ['texto'], ['cierre']], guion: '[El comienzo]\n' + PH + '\n\n[Dónde pasa]\n' + PH + '\n\n[El problema]\n' + PH + '\n\n[El momento clave]\n' + PH + '\n\n[Cómo se resolvió]\n' + PH + '\n\n[El final]\n' + PH}];
PLANTILLAS.splice(PLANTILLAS.findIndex(t => t.k === 'blanco'), 0, ...GEN_PLANT);

/* inicio "¿Qué querés crear hoy?": idea por texto o voz + archivos propios → borrador editable */
UI.ar ||= {files: [], idea: ''};
const ACC_AR = [['foto', 'cam', 'Tomar fotografías', 'image/*', 'environment', true], ['video', 'film', 'Grabar video', 'video/*', 'environment', false], ['adj', 'clip', 'Adjuntar archivos', 'image/*,video/*', '', true], ['idea', 'mic', 'Grabar mi idea'], ['voz', 'mic', 'Nota de voz', 'audio/*', 'user', false], ['an', 'lupa', 'Analizar mi video'], ['seguir', 'folder', 'Continuar proyecto'], ['cero', 'plus', 'Crear desde cero']];
function bloqueArranque() { const ok = !!UI.ar.der;
 return `<section class="ar" aria-labelledby="ar-t"><div class="ar-h"><span class="cs-k">AD Creator Studio · para cualquier persona</span><h1 id="ar-t">¿Qué querés crear hoy?</h1><p>Contanos tu idea. Nosotros te ayudamos a convertirla en contenido.</p></div>
 <div class="ar-pf"><span class="cs-lab">Modo</span>${selPerfil()}<p class="cs-nota" id="cs-pfd">${h(PERFILES[perfil()][1])}</p></div>
 <label class="cs-lab" for="cs-idea">Tu idea, con tus palabras</label><textarea id="cs-idea" rows="4" placeholder="Ej.: Quiero un video de 30 segundos para mostrar las tortas que vendo, con fotos y un mensaje para que me escriban.">${h(UI.ar.idea)}</textarea><p id="cs-dicp3" class="cs-nota" role="status"></p>
 <label class="cs-chk ar-der"><input type="checkbox" id="cs-arder" ${ok ? 'checked' : ''}> Las fotos y videos que sume son míos o tengo permiso para usarlos</label>
 <div class="ar-acc">${ACC_AR.map(([k, ic, t, acc, cap, mul]) => k === 'idea' ? `<button type="button" class="ar-b" id="cs-dic3" data-cs="dictar" data-dt="#cs-idea" ${DIC.ns ? '' : 'disabled title="Este navegador no permite dictar: escribí tu idea"'}>${I(ic, 22)}<span>${t}</span></button>` : k === 'cero' ? `<button type="button" class="ar-b" data-cs="arcero">${I(ic, 22)}<span>${t}</span></button>` : k === 'an' ? `<a class="ar-b" href="#creator-analizar">${I(ic, 22)}<span>${t}</span></a>` : k === 'seguir' ? (ST.proyectos.length ? `<button type="button" class="ar-b" data-cs="arseguir">${I(ic, 22)}<span>${t}</span></button>` : '') : k === 'voz' ? `<label class="ar-b" data-cs="arreq" aria-disabled="${!ok}">${I(ic, 22)}<span>${t}</span><input type="file" accept="${acc}" capture="${cap}" data-cs="arvoz" hidden ${ok ? '' : 'disabled'}></label>`
  : `<label class="ar-b" data-cs="arreq" aria-disabled="${!ok}">${I(ic, 22)}<span>${t}</span><input type="file" accept="${acc}" ${cap ? `capture="${cap}"` : ''} ${mul ? 'multiple' : ''} data-cs="arfile" data-k="${k}" hidden ${ok ? '' : 'disabled'}></label>`).join('')}</div>
 <ul class="ar-l" id="cs-arl" aria-live="polite">${listaAr()}</ul>
 <div class="ar-ord" role="group" aria-label="Orden del armado"><span class="cs-lab">Orden</span>${ORDENES.map(([k, t, d]) => `<button type="button" data-cs="arorden" data-k="${k}" aria-pressed="${(UI.ar.orden || 'crono') === k}" title="${d}">${t}</button>`).join('')}</div><p class="cs-alert warn ar-tv">${h(AVISO_TV)}</p>
 <div class="cs-row"><button type="button" class="cs-btn pri" data-cs="arcomenzar">${I('play', 16)} Comenzar mi proyecto</button><a class="cs-btn ghost" href="#creator-nuevo">Prefiero las tres preguntas</a></div>
 <p class="cs-nota">No hace falta saber editar: con tu idea y tus archivos armamos un borrador que después cambiás. Tus archivos quedan solo en este navegador. "Analizar mi video" mide sonido e imagen y te marca qué mejorar al minuto y segundo. ¿Querés otra versión? Cambiá el orden y tocá Comenzar de nuevo: se crea un proyecto aparte.</p>${notaMet()}</section>`; }
function listaAr() { return (UI.ar.voz ? `<li>${I('mic', 16)}<span>${h(UI.ar.voz.name)} · narración</span><small>${(UI.ar.voz.size / 1048576).toFixed(1)} MB</small><button type="button" class="cs-ib" data-cs="arvozq" aria-label="Quitar nota de voz">${I('x', 14)}</button></li>` : '') + UI.ar.files.map((f, i) => `<li>${I(/^image/.test(f.type) ? 'img' : 'film', 16)}<span>${h(f.name)}${f.an ? ' · para analizar' : ''}</span><small>${(f.size / 1048576).toFixed(1)} MB</small><button type="button" class="cs-ib" data-cs="arquitar" data-i="${i}" aria-label="Quitar ${h(f.name)}">${I('x', 14)}</button></li>`).join(''); }
function pintarAr() { const l = $q('#cs-arl'); if (l) l.innerHTML = listaAr(); }
async function armarDesdeArchivos() { const idea = (($q('#cs-idea')?.value) || UI.ar.idea || '').trim(), orden = UI.ar.orden || 'crono', OM = await ordenarMedios(UI.ar.files.slice(0, 20), orden), F = OM.F;
 if (!idea && !F.length && !UI.ar.voz) { aviso('Contanos tu idea o sumá fotos o videos.'); $q('#cs-idea')?.focus(); return; }
 const oraciones = idea.split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(Boolean), tit = (oraciones[0] || 'Mi video').replace(/^(quiero|me gustaría|necesito)\s+(crear|hacer|armar)\s+(un|una)?\s*/i, '').replace(/^(video|clip|reel|short)(\s+de\s+\S+\s+(segundos|minutos?))?(\s+(para|sobre))?\s*/i, '').replace(/[.!?…]+$/, '').slice(0, 80) || 'Mi video';
 aviso('Armando tu borrador…'); const med = [];
 for (const f of F) { try { if (/^image\//.test(f.type)) med.push({tipo: 'foto', foto: await guardarFoto(f)}); else med.push({tipo: 'video', vid: await guardarVideoArchivo(f), an: f.an}); } catch (err) { aviso(`${f.name}: ${ERR_ARCH[err.message] || 'no se pudo guardar (falta espacio).'}`); } }
 const p = nuevoProyecto({nombre: tit.charAt(0).toUpperCase() + tit.slice(1), partido: null, plantilla: 'blanco', formato: '9:16', tono: 'educativo'}), resto = oraciones.slice(1), E = [escena('portada')];
 med.forEach((m, i) => { const e = escena(m.tipo); if (m.tipo === 'foto') { e.foto = m.foto; e.titulo = ''; } else { e.vid = m.vid; e.trazos = []; e.titulo = m.an ? 'Mirá esto' : ''; e.dur = clamp(Math.round(Math.min(m.vid.dur, 12) * 2) / 2, 2, 60); } E.push(e); });
 const nTxt = Math.max(0, Math.min(4, resto.length - med.length)); for (let i = 0; i < nTxt; i++) E.push(escena('texto'));
 E.push(escena('cierre')); p.escenas = orden === 'info' ? intercalarTextos(E) : E;
 const libres = E.filter(e => e.tipo !== 'intro'), par = libres.map(() => []); par[0].push(tit.charAt(0).toUpperCase() + tit.slice(1) + '.'); const cuerpo = libres.slice(1, -1); resto.forEach((s, i) => (cuerpo.length ? par[1 + (i % cuerpo.length)] : par[par.length - 1]).push(s));
 p.guion = libres.map((e, i) => `[${i === 0 ? 'Comienzo' : i === libres.length - 1 ? 'Cierre' : e.tipo === 'foto' ? 'Imagen ' + i : e.tipo === 'video' ? 'Video ' + i : 'Idea ' + i}]\n${par[i].join(' ') || PH}`).join('\n\n');
 repartirGuion(p, true); libres.forEach(e => { if (e.titulo && /^(Imagen|Video|Idea) \d+$|^Comienzo$|^Cierre$/.test(e.titulo)) { e.titulo = e.tipo === 'portada' ? p.nombre : e.tipo === 'cierre' ? 'Gracias por ver' : e.tipo === 'video' && med.some(m => m.an && m.vid.key === e.vid?.key) ? 'Mirá esto' : ''; e.tituloAuto = true; } if (e.tipo !== 'video') e.dur = clamp(Math.round((durLectura(e.texto || '') + 2) * 2) / 2, 3, 20); });
 const I2 = typeof interpretarPedido === 'function' ? interpretarPedido(idea, null) : {}, obj = clamp(I2.dur || Math.max(15, total(p)), 15, 600); const tt = total(p); if (tt < obj || I2.dur) { const f = obj / tt; p.escenas.forEach(e => { e.dur = clamp(Math.round(e.dur * f * 2) / 2, 2, 60); }); }
 if (orden === 'dina') p.escenas.forEach(e => { if (e.tipo !== 'video') e.dur = clamp(Math.round(e.dur * .75 * 2) / 2, 2, 60); });
 p.objetivo = obj; p.facil = {idea, f: new Date().toISOString(), archivos: med.length, orden, duplicados: OM.dup}; origenDe(p); if (UI.ar.voz) await importarAudio(p, UI.ar.voz); guardarVersion(p, 'Borrador armado desde tu idea y tus archivos'); guardarYa(); UI.ar = {files: UI.ar.files, idea: '', der: UI.ar.der, orden}; irEditor();
 setTimeout(() => aviso((OM.dup ? `Quité ${OM.dup} archivo${OM.dup > 1 ? 's' : ''} repetido${OM.dup > 1 ? 's' : ''}. ` : '') + (med.some(m => m.an) ? 'Borrador listo. En la escena del video, pausá y dibujá encima lo importante.' : 'Borrador listo. Tocá cada escena para cambiarla; nada se publica solo.')), 300); }

if (window.ADI18N?.frases) window.ADI18N.frases('en', {'¿Qué querés crear hoy?': 'What do you want to create today?', 'Contanos tu idea. Nosotros te ayudamos a convertirla en contenido.': 'Tell us your idea. We help you turn it into content.', 'Tu idea, con tus palabras': 'Your idea, in your own words', 'Modo': 'Mode', 'Tomar fotografías': 'Take photos', 'Grabar video': 'Record video', 'Adjuntar archivos': 'Attach files', 'Grabar mi idea': 'Record my idea', 'Analizar mi video': 'Analyse my video', 'Crear desde cero': 'Start from scratch', 'Comenzar mi proyecto': 'Start my project', 'Prefiero las tres preguntas': 'I prefer the three questions', 'Las fotos y videos que sume son míos o tengo permiso para usarlos': 'The photos and videos I add are mine or I have permission to use them', 'Fotos propias': 'Own photos', 'Publicidad de un producto': 'Product ad', 'Clase en 1 minuto': '1-minute lesson', 'Presentá tu emprendimiento': 'Present your business', 'Contá una historia': 'Tell a story', 'Encuadre': 'Framing', 'Llenar la pantalla': 'Fill the screen', 'Foto entera': 'Whole photo', 'Movimiento suave de cámara': 'Gentle camera movement', 'Quitar foto': 'Remove photo', 'Elegir foto': 'Choose photo', 'AD Creator Studio · para cualquier persona': 'AD Creator Studio · for anyone'});
/* ===== P1 y P2 gratis (4-dic-2026, aprobado por FAVIO): accesibilidad, inicio completo, fútbol sin TV, cronómetro,
   Video Intelligence técnico, Smart Assembly v1, originalidad base. Todo en el navegador, USD 0, sin servicios externos. ===== */
ST.met ||= {}; ST.a11y ||= {tam: 1};
/* P1-5 cronómetro local y anónimo: desde el primer paso hasta el primer video exportado (no sale del navegador) */
function metPaso() { if (!ST.met.ini) ST.met.ini = Date.now(); if (!ST.met.primer) ST.met.pasos = (ST.met.pasos || 0) + 1; }
function metExport() { if (ST.met.ini && !ST.met.primer) { ST.met.primer = Date.now(); guardarYa(); } }
function notaMet() { const m = ST.met; if (!m.primer) return ''; const min = Math.max(1, Math.round((m.primer - m.ini) / 60000)); return `<p class="cs-nota">Tu primer video te llevó ${min} min y ${m.pasos || 0} pasos. Este dato queda solo en este navegador y sirve para medir si Creator ahorra tiempo.</p>`; }

/* P1-1 tamaño de texto, saltar al contenido y nombres accesibles */
const TAMS = [[1, 'A', 'Texto normal'], [2, 'A+', 'Texto más grande'], [3, 'A++', 'Texto muy grande']];
function selTam() { return `<div class="cs-tam" role="group" aria-label="Tamaño del texto">${TAMS.map(([k, t, l]) => `<button type="button" data-cs="tam" data-k="${k}" aria-pressed="${(ST.a11y.tam || 1) === k}" aria-label="${l}">${t}</button>`).join('')}</div>`; }
function a11yFix() { document.querySelectorAll('.cs button, .cs a, .cs label.cs-btn').forEach(b => { if (b.getAttribute('aria-label') || (b.textContent || '').trim()) return; const t = b.getAttribute('title'); if (t) b.setAttribute('aria-label', t); });
 const cv = $q('#cs-cv'), p = proy(); if (cv && p) { cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Vista previa del video. Descripción por escenas debajo.'); cv.setAttribute('aria-describedby', 'cs-desc'); let d = $q('#cs-desc'); if (!d) { d = document.createElement('div'); d.id = 'cs-desc'; d.className = 'cs-sr'; cv.after(d); } d.textContent = descripcionTexto(p); } }

/* P1-2 descripción por texto del video (lector de pantalla y descarga .txt) */
function descripcionTexto(p) { let a = 0; const L = [`${p.nombre || 'Video'} · ${mmss(total(p))} · formato ${p.formato} · ${p.escenas.length} escenas.`];
 p.escenas.forEach((e, i) => { const r = typeof rotuloDe === 'function' ? rotuloDe(p, e) : {}; const tag = [r.a && ESCALA.afirmacion[r.a]?.[0], r.o && ESCALA.origen[r.o]?.[0]].filter(Boolean).join(', ');
  L.push(`Escena ${i + 1} (${mmss(a)} a ${mmss(a + e.dur)}) · ${TIPOS[e.tipo]?.[0] || e.tipo}${e.titulo ? ': ' + e.titulo : ''}.${e.foto ? ' Foto: ' + e.foto.nombre + '.' : ''}${e.vid ? ' Video: ' + e.vid.nombre + '.' : ''}${e.texto ? ' Narración: ' + e.texto : ''}${tag ? ' Rótulo: ' + tag + '.' : ''}`); a += e.dur; });
 return L.join('\n'); }
async function guardarTexto(fname, txt, tipo, ok) { let dl = null; try { dl = window.claude?.use ? await window.claude.use('downloads') : null; } catch (e) {}
 const blob = new Blob([txt], {type: tipo}); if (dl) { try { await dl.save({filename: fname, data: blob}); aviso(ok); } catch (err) { aviso(err?.code === 'declined' ? 'No se guardó el archivo.' : 'No se pudo guardar el archivo desde acá.'); } return; }
 const u = document.createElement('a'); u.href = URL.createObjectURL(blob); u.download = fname; document.body.appendChild(u); u.click(); u.remove(); }
const nomArch = p => (p.nombre || 'video').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'video';

/* P2-3 originalidad base: id único, registro de creación, ediciones del usuario, historial y huella del guion y la estructura */
function origenDe(p) { if (!p.origen) p.origen = {id: (crypto.randomUUID ? crypto.randomUUID() : uid() + uid()), creado: p.creado || new Date().toISOString(), ediciones: 0}; return p.origen; }
async function huellaDe(p) { const base = JSON.stringify({g: (p.guion || '').replace(/\s+/g, ' ').trim(), e: p.escenas.map(e => [e.tipo, Math.round(e.dur), (e.titulo || '').trim(), (e.texto || '').trim(), e.foto?.key || '', e.vid?.key || '', e.vid?.ini || 0])});
 try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(base)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { let x = 0; for (const ch of base) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return 'simple-' + x.toString(16); } }
async function fichaProcedencia(p) { const o = origenDe(p); return {producto: 'AD Creator Studio', proyecto: p.nombre, id: o.id, creado: o.creado, actualizado: p.actualizado, versiones_guardadas: versiones(p.id).length, ediciones_del_usuario: o.ediciones || 0, huella_sha256: await huellaDe(p),
  materiales: p.escenas.filter(e => e.foto || e.vid).map(e => ({tipo: e.foto ? 'foto' : 'video', archivo: (e.foto || e.vid).nombre, derechos_declarados: !!(e.foto || e.vid).derechos, fecha: (e.foto || e.vid).f, huella_archivo: (e.foto || e.vid).huella || null, estado_derechos: estadoDer(e.foto || e.vid), derechos: derDe(e.foto || e.vid)})), destino_exportacion: UI.derDest,
  datos: p.partido ? {partido: `${p.partido.L?.n || ''} vs ${p.partido.V?.n || ''}`, fecha: p.partido.fecha || null, fuente: p.partido.fuente === 'real' ? 'football-data.org (plan gratuito) · cálculo AnalyticData' : 'Datos ficticios de demostración', licencia_comercial: 'en revisión'} : null,
  aclaracion: 'La huella identifica esta versión del guion y la estructura. No es un certificado de derechos de autor ni garantiza que no exista contenido parecido en otro lugar.'}; }
async function htmlProcedencia(p) { const f = await fichaProcedencia(p); return `<details class="cs-proc"><summary>${I('info', 15)} Ficha de procedencia</summary><ul class="cs-ul sm"><li><span>Id: <code>${h(f.id)}</code></span></li><li><span>Creado: ${h(new Date(f.creado).toLocaleString('es-AR'))} · ${f.versiones_guardadas} versiones · ${f.ediciones_del_usuario} ediciones tuyas</span></li><li><span>Huella: <code>${h(f.huella_sha256.slice(0, 16))}…</code></span></li></ul><p class="cs-nota">${h(f.aclaracion)}</p><button type="button" class="cs-btn sm" data-cs="procedencia">${I('down', 15)} Descargar ficha (.json)</button></details>`; }

/* P2-2 Smart Assembly v1: orden con criterio (no aleatorio) y duplicados por huella de imagen */
const ORDENES = [['crono', 'Como pasó', 'Por la fecha de cada archivo'], ['info', 'Informativo', 'Idea, ejemplo, idea'], ['dina', 'Dinámico', 'Videos primero y escenas más cortas']];
async function dHash(file) { try { const bm = await createImageBitmap(file), c = document.createElement('canvas'); c.width = 9; c.height = 8; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(bm, 0, 0, 9, 8); bm.close?.(); const d = x.getImageData(0, 0, 9, 8).data; let s = '';
  for (let y = 0; y < 8; y++) for (let i = 0; i < 8; i++) { const a = (y * 9 + i) * 4, b = a + 4; s += (d[a] + d[a + 1] + d[a + 2]) > (d[b] + d[b + 1] + d[b + 2]) ? '1' : '0'; } return s; } catch (e) { return null; } }
const hamming = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
async function ordenarMedios(F, orden) { const vistos = [], out = []; let dup = 0;
 for (const f of F) { if (/^image\//.test(f.type)) { const hs = await dHash(f); const uno = hs ? hs.split('1').length - 1 : 0, rico = uno >= 6 && uno <= 58; if (out.some(g => g.name === f.name && g.size === f.size && g.lastModified === f.lastModified) || (hs && rico && vistos.some(v => hamming(v, hs) <= 3))) { dup++; continue; } if (hs && rico) vistos.push(hs); } else if (out.some(g => g.name === f.name && g.size === f.size)) { dup++; continue; } out.push(f); }
 if (orden === 'crono') out.sort((a, b) => (a.lastModified || 0) - (b.lastModified || 0));
 if (orden === 'dina') out.sort((a, b) => (/^video/.test(b.type) ? 1 : 0) - (/^video/.test(a.type) ? 1 : 0));
 return {F: out, dup}; }
function intercalarTextos(E) { const med = E.filter(e => e.tipo === 'foto' || e.tipo === 'video'), txt = E.filter(e => e.tipo === 'texto'), out = [E[0]];
 med.forEach((m, i) => { out.push(m); if (i % 2 === 1 && txt.length) out.push(txt.shift()); }); out.push(...txt, E[E.length - 1]); return out; }

/* P1-4 fútbol sin imágenes de TV */
const AVISO_TV = 'Si el video es de una transmisión de TV, YouTube puede reclamarlo (Content ID) o darte un strike. Es la queja más repetida de los creadores de fútbol. Alternativa: pizarra táctica + datos + tu voz, que es 100 % tuyo. Esto no es asesoría legal.';
const esFutbol = p => perfil() === 'football' || !!p?.partido;

/* P2-1 AD Video Intelligence (versión técnica): mide audio y cuadros en el navegador y propone cambios al minuto y segundo */
UI.vi ||= {der: false, file: null, est: 'idle', prog: 0, recs: [], info: null};
const VI_T = {silencio: 'Silencio', bajo: 'Volumen bajo', satura: 'Sonido saturado', negro: 'Pantalla negra', quieta: 'Imagen quieta', larga: 'Toma larga sin cambios', arranque: 'Arranque lento', corto: 'Versión corta'};
async function analizarVideo(file) { const V = UI.vi; V.file = file; V.est = 'run'; V.prog = 0; V.recs = []; V.info = null; pintarVI();
 const meta = await new Promise(ok => { const t = document.createElement('video'); t.preload = 'auto'; t.muted = true; t.playsInline = true; t.onloadedmetadata = () => ok(t); t.onerror = () => ok(null); t.src = URL.createObjectURL(file); setTimeout(() => ok(null), 10000); });
 if (!meta || !isFinite(meta.duration)) { V.est = 'err'; V.msg = 'Este navegador no puede leer ese video. Probá con MP4 o MOV.'; pintarVI(); return; }
 const dur = meta.duration, R = [], add = (tipo, t, t2, prob, sol, corta) => R.push({id: R.length, tipo, t, t2, prob, sol, corta: !!corta, est: 'pend', nota: ''});
 V.info = {nombre: file.name, dur, w: meta.videoWidth, h: meta.videoHeight, audio: null};
 /* audio: nivel cada 0,25 s */
 let W = null, paso = .25; try { if (file.size > 300 * 1048576) throw 0; const ac = new (window.AudioContext || window.webkitAudioContext)(), buf = await ac.decodeAudioData(await file.arrayBuffer()); ac.close();
  const ch = buf.getChannelData(0), n = Math.floor(buf.sampleRate * paso), st = Math.max(1, Math.floor(n / 2000)); W = []; let clip = 0;
  for (let i = 0; i + n <= ch.length; i += n) { let s = 0, c = 0, k = 0; for (let j = i; j < i + n; j += st) { const v = ch[j]; s += v * v; k++; if (v > .99 || v < -.99) c++; } W.push({db: 10 * Math.log10(s / k + 1e-12), clip: c / k}); clip += c; }
  V.info.audio = true; } catch (e) { V.info.audio = false; }
 V.prog = .3; pintarVI();
 if (W && W.length) { const runs = (fn, min) => { const out = []; let a = -1; W.forEach((w, i) => { if (fn(w)) { if (a < 0) a = i; } else { if (a >= 0 && (i - a) * paso >= min) out.push([a * paso, i * paso]); a = -1; } }); if (a >= 0 && (W.length - a) * paso >= min) out.push([a * paso, W.length * paso]); return out; };
  runs(w => w.db < -45, 1.5).forEach(([a, b]) => add('silencio', a, b, `${(b - a).toFixed(1)} s sin sonido.`, 'Cortar ese tramo o cubrirlo con narración.', true));
  const voz = W.filter(w => w.db >= -45).map(w => w.db).sort((a, b) => a - b), med = voz.length ? voz[Math.floor(voz.length / 2)] : -99;
  if (voz.length && med < -30) add('bajo', 0, dur, `El volumen típico es bajo (${med.toFixed(0)} dB).`, 'Grabá más cerca del micrófono o subí el volumen antes de exportar.');
  runs(w => w.clip > .01, .5).slice(0, 5).forEach(([a, b]) => add('satura', a, b, 'El sonido se satura (distorsiona).', 'Bajá el volumen de ese tramo o regrabalo un poco más lejos del micrófono.'));
  const prim = W.findIndex(w => w.db >= -45); if (prim * paso > 3 && !R.some(r => r.tipo === 'silencio' && r.t === 0)) add('arranque', 0, prim * paso, `Pasan ${(prim * paso).toFixed(1)} s antes de que se escuche algo.`, 'Arrancá con lo más interesante: los primeros segundos deciden si la gente sigue mirando (estimado, no medido con tu audiencia).', true); }
 /* imagen: cuadros muestreados, brillo y cambio entre cuadros */
 const pasoV = Math.max(.5, dur / 400), cv = document.createElement('canvas'); cv.width = 32; cv.height = 18; const cx = cv.getContext('2d', {willReadFrequently: true}), F = []; let prev = null;
 const seek = t => new Promise(ok => { let done = false; const fin = () => { if (!done) { done = true; meta.removeEventListener('seeked', fin); ok(); } }; meta.addEventListener('seeked', fin); meta.currentTime = t; setTimeout(fin, 1500); });
 for (let t = 0; t < dur; t += pasoV) { await seek(Math.min(t, dur - .05)); let d; try { cx.drawImage(meta, 0, 0, 32, 18); d = cx.getImageData(0, 0, 32, 18).data; } catch (e) { break; }
  let lum = 0, dif = 0; for (let i = 0; i < d.length; i += 4) { const l = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; lum += l; if (prev) dif += Math.abs(l - prev[i / 4]); } const L2 = new Float32Array(d.length / 4); for (let i = 0; i < d.length; i += 4) L2[i / 4] = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
  F.push({t, lum: lum / (d.length / 4), dif: prev ? dif / (d.length / 4) : null}); prev = L2; V.prog = .3 + .65 * Math.min(1, t / dur); if (F.length % 10 === 0) pintarVI(); }
 const tramos = (fn, min) => { const out = []; let a = -1; F.forEach((f, i) => { if (fn(f)) { if (a < 0) a = i; } else { if (a >= 0 && (f.t - F[a].t) >= min) out.push([F[a].t, f.t]); a = -1; } }); if (a >= 0 && dur - F[a].t >= min) out.push([F[a].t, dur]); return out; };
 tramos(f => f.lum < 12, 1).forEach(([a, b]) => add('negro', a, b, 'La pantalla queda negra.', 'Cortar ese tramo o poner un título.', true));
 tramos(f => f.lum >= 12 && f.dif !== null && f.dif < 1.2, 4).forEach(([a, b]) => add('quieta', a, b, `${(b - a).toFixed(0)} s con la imagen casi quieta.`, 'Sumá un zoom, un dibujo encima o un texto, o recortá el tramo.'));
 const cortes = F.filter(f => f.dif !== null && f.dif > 28).map(f => f.t), marcas = [0, ...cortes, dur]; for (let i = 1; i < marcas.length; i++) if (marcas[i] - marcas[i - 1] > 20) add('larga', marcas[i - 1], marcas[i], `${(marcas[i] - marcas[i - 1]).toFixed(0)} s sin cambio de toma.`, 'Partí la toma o sumá un gráfico o texto en el medio para mantener el ritmo.');
 if (dur > 60) add('corto', 0, Math.min(59, dur), `El video dura ${mmss(dur)}.`, 'Sacá una versión corta vertical 9:16 (hasta 59 s) para Shorts, Reels o TikTok desde el mismo proyecto.');
 V.info.cortes = cortes.length; R.sort((a, b) => a.t - b.t); R.forEach((r, i) => { r.id = i; }); V.recs = R; V.est = 'ok'; V.prog = 1; pintarVI(); }
function htmlRec(r) { return `<li class="vi-r vi-${r.est}" data-i="${r.id}"><div class="vi-h"><b class="vi-t">${mmss(r.t)}${r.t2 - r.t > 1 ? '–' + mmss(r.t2) : ''}</b><span class="vi-k">${h(VI_T[r.tipo])}</span>${r.est !== 'pend' ? `<em>${r.est === 'ok' ? 'Aceptada' : r.est === 'no' ? 'Rechazada' : 'Editada'}</em>` : ''}</div>
 <p><b>Problema:</b> ${h(r.prob)}</p><p><b>Propuesta:</b> ${h(r.nota || r.sol)}</p>
 <div class="cs-row"><button type="button" class="cs-btn sm ${r.est === 'ok' ? 'pri' : ''}" data-cs="vi" data-a="ok" data-i="${r.id}" aria-pressed="${r.est === 'ok'}">Aceptar</button><button type="button" class="cs-btn sm" data-cs="vi" data-a="no" data-i="${r.id}" aria-pressed="${r.est === 'no'}">Rechazar</button><button type="button" class="cs-btn sm ghost" data-cs="vi" data-a="ed" data-i="${r.id}">Editar</button></div>
 ${r.editando ? `<label class="cs-lab">Tu versión de la propuesta<textarea rows="2" data-vinota="${r.id}">${h(r.nota || r.sol)}</textarea></label><button type="button" class="cs-btn sm pri" data-cs="vi" data-a="guardar" data-i="${r.id}">Guardar</button>` : ''}</li>`; }
function cuerpoVI() { const V = UI.vi, ok = V.der;
 if (V.est === 'run') return `<div class="vi-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(V.prog * 100)}" aria-label="Analizando"><i style="width:${Math.round(V.prog * 100)}%"></i></div><p class="cs-nota" role="status">Analizando ${h(V.file?.name || '')}… ${Math.round(V.prog * 100)} %. Todo pasa en tu dispositivo.</p>`;
 if (V.est === 'err') return `<p class="cs-alert err">${h(V.msg)}</p>`;
 if (V.est !== 'ok') return '';
 const n = V.recs.length, ac = V.recs.filter(r => r.est === 'ok' || r.est === 'ed').length, fut = esFutbol(proy()) || perfil() === 'football';
 return `<div class="cs-box"><span class="cs-k">Resultado</span><p>${h(V.info.nombre)} · ${mmss(V.info.dur)} · ${V.info.w}×${V.info.h} · ${V.info.cortes} cambios de toma${V.info.audio ? '' : ' · <b>no se pudo leer el audio</b>'}.</p>
 <p class="cs-nota">${n ? `${n} recomendaciones. Aceptá, rechazá o editá cada una. ${ac} aceptadas.` : 'No encontramos problemas técnicos. Igual podés armar un proyecto para sumar títulos o dibujos.'} Tu archivo original no se modifica: lo aceptado se aplica a un proyecto nuevo, con versiones y deshacer.</p>
 ${fut ? `<p class="cs-alert warn">${h(AVISO_TV)}</p>` : ''}</div>
 <ol class="vi-l">${V.recs.map(htmlRec).join('')}</ol>
 <div class="cs-row"><button type="button" class="cs-btn pri" data-cs="viproy">${I('film', 16)} Crear proyecto con lo aceptado</button><button type="button" class="cs-btn" data-cs="viinf">${I('down', 16)} Descargar informe (.txt)</button></div>`; }
function vAnalizar() { const ok = UI.vi.der;
 return marco('analizar', `<section class="cs-sec"><span class="cs-k">AD Video Intelligence · versión técnica</span><h1>Analizar mi video</h1>
 <p>Subí un video terminado. Medimos el sonido y la imagen y te marcamos, al minuto y segundo, qué se puede mejorar: silencios, volumen, pantalla negra, imagen quieta, tomas largas, arranque lento y versión corta.</p>
 <p class="cs-nota">Qué <b>no</b> hace todavía: no entiende lo que se dice ni revisa la historia o los datos. Eso necesita un servicio de transcripción y está pendiente de decisión. No usamos links ni transmisiones de terceros.</p>
 <label class="cs-chk"><input type="checkbox" id="cs-vider" ${ok ? 'checked' : ''}> El video es mío o tengo permiso para usarlo</label>
 <label class="cs-btn pri" data-cs="vireq" aria-disabled="${!ok}">${I('lupa', 16)} Elegir video<input type="file" accept="video/*" data-cs="vifile" hidden ${ok ? '' : 'disabled'}></label>
 <div id="cs-vi" aria-live="polite">${cuerpoVI()}</div></section>`); }
function pintarVI() { const el = $q('#cs-vi'); if (el) el.innerHTML = cuerpoVI(); }
async function proyectoDesdeVI() { const V = UI.vi; if (!V.file) return; aviso('Armando el proyecto…'); let vid; try { vid = await guardarVideoArchivo(V.file); } catch (err) { aviso(ERR_ARCH[err.message] || 'No se pudo guardar el video en este navegador.'); return; }
 const acept = V.recs.filter(r => r.est === 'ok' || r.est === 'ed'), cortes = acept.filter(r => r.corta).map(r => [r.t, r.t2]).sort((a, b) => a[0] - b[0]), corto = acept.some(r => r.tipo === 'corto');
 let seg = [], a = 0; cortes.forEach(([x, y]) => { if (x - a >= 1) seg.push([a, x]); a = Math.max(a, y); }); if (vid.dur - a >= 1) seg.push([a, vid.dur]); if (!seg.length) seg = [[0, vid.dur]];
 const piezas = []; seg.forEach(([x, y]) => { for (let s = x; s < y - .5; s += 60) piezas.push([s, Math.min(y, s + 60)]); });
 let tot = 0, lim = corto ? 59 : 600; const P = []; for (const [x, y] of piezas) { if (tot >= lim) break; const d = Math.min(y - x, lim - tot); if (d < 1) break; P.push([x, d]); tot += d; }
 const p = nuevoProyecto({nombre: V.info.nombre.replace(/\.[^.]+$/, '').slice(0, 70) || 'Mi video', partido: null, plantilla: 'blanco', formato: corto ? '9:16' : (vid.w >= vid.h ? '16:9' : '9:16'), tono: 'educativo'});
 p.escenas = P.map(([x, d], i) => { const e = escena('video'); e.vid = Object.assign({}, vid, {ini: +x.toFixed(2)}); e.dur = +d.toFixed(2); e.trazos = []; e.titulo = ''; return e; });
 p.auditoria = {f: new Date().toISOString(), archivo: V.info.nombre, recomendaciones: V.recs.map(r => ({t: r.t, t2: r.t2, tipo: r.tipo, estado: r.est, propuesta: r.nota || r.sol}))};
 p.guion = acept.filter(r => !r.corta && r.tipo !== 'corto').map(r => `[${mmss(r.t)} · ${VI_T[r.tipo]}]\n${r.nota || r.sol}`).join('\n\n');
 guardarVersion(p, 'Proyecto creado desde Video Intelligence (original intacto)'); guardarYa(); irEditor();
 setTimeout(() => aviso(`Listo: ${P.length} tramos, ${mmss(tot)}. Se quitaron ${cortes.length} tramos aceptados. Las otras propuestas quedaron como notas en el guion.`), 300); }
function informeVI() { const V = UI.vi; return [`Informe de AD Video Intelligence (versión técnica) · ${new Date().toLocaleString('es-AR')}`, `Archivo: ${V.info.nombre} · ${mmss(V.info.dur)} · ${V.info.w}×${V.info.h}`, 'Medido en el navegador: sonido y cuadros. No analiza lo que se dice ni la historia. El archivo original no se modificó.', '',
 ...V.recs.map(r => `${mmss(r.t)}${r.t2 - r.t > 1 ? '–' + mmss(r.t2) : ''} · ${VI_T[r.tipo]} · ${r.est === 'ok' ? 'ACEPTADA' : r.est === 'no' ? 'RECHAZADA' : r.est === 'ed' ? 'EDITADA' : 'pendiente'}\n  Problema: ${r.prob}\n  Propuesta: ${r.nota || r.sol}`)].join('\n'); }

NAV.splice(NAV.findIndex(n => n[0] === 'proyectos'), 0, ['analizar', 'lupa', 'Analizar mi video']);

document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs')) return; metPaso(); if (b.disabled) return; const a = b.dataset.cs, p = proy();
 setTimeout(() => { const w = $q('#cs-procw'), pp = proy(); if (w && !w.dataset.ok && pp) { w.dataset.ok = '1'; htmlProcedencia(pp).then(x => { w.innerHTML = x; }); } }, 60);
 if (a === 'skip') { const m = $q('.cs-main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); } return; }
 if (a === 'tam') { ST.a11y.tam = +b.dataset.k; guardarYa(); document.querySelectorAll('.cs').forEach(x => { x.classList.remove('tam-1', 'tam-2', 'tam-3'); x.classList.add('tam-' + ST.a11y.tam); }); document.querySelectorAll('[data-cs="tam"]').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.k === ST.a11y.tam))); return; }
 if (a === 'arseguir') { const L = ST.proyectos.slice().sort((x, y) => String(y.actualizado || '').localeCompare(String(x.actualizado || ''))); if (!L.length) return; ST.actual = L[0].id; guardarYa(); irEditor(); return; }
 if (a === 'arorden') { UI.ar.orden = b.dataset.k; document.querySelectorAll('[data-cs="arorden"]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === UI.ar.orden))); return; }
 if (a === 'arvozq') { UI.ar.voz = null; pintarAr(); return; }
 if (a === 'desctxt') { if (p) guardarTexto(nomArch(p) + '_descripcion.txt', descripcionTexto(p), 'text/plain', 'Descripción guardada.'); return; }
 if (a === 'procedencia') { if (p) guardarTexto(nomArch(p) + '_procedencia.json', JSON.stringify(await fichaProcedencia(p), null, 2), 'application/json', 'Ficha guardada.'); return; }
 if (a === 'vapizarra') { const e = p?.escenas[UI.sel]; if (!e) return; commit(p); const n = escena('pizarra'); n.texto = e.texto; n.dur = e.dur; n.titulo = e.titulo || 'La jugada'; p.escenas[UI.sel] = n; guardar(); pintarEditor(); aviso('Listo: la escena ahora es una pizarra táctica. Podés deshacer.'); return; }
 if (a === 'vireq') { if (!UI.vi.der) { aviso('Primero marcá la casilla: el video tiene que ser tuyo o con permiso.'); $q('#cs-vider')?.focus(); } return; }
 if (a === 'vi') { const r = UI.vi.recs[+b.dataset.i]; if (!r) return; const k = b.dataset.a;
  if (k === 'ok' || k === 'no') { r.est = r.est === k ? 'pend' : k; r.editando = false; }
  if (k === 'ed') r.editando = !r.editando;
  if (k === 'guardar') { const t = $q(`[data-vinota="${r.id}"]`)?.value.trim(); if (t) { r.nota = t; r.est = 'ed'; } r.editando = false; }
  pintarVI(); $q(`.vi-r[data-i="${r.id}"] button[data-a="${k === 'guardar' ? 'ed' : k}"]`)?.focus(); return; }
 if (a === 'viproy') { proyectoDesdeVI(); return; }
 if (a === 'viinf') { if (UI.vi.info) guardarTexto(nomArch({nombre: UI.vi.info.nombre.replace(/\.[^.]+$/, '')}) + '_informe.txt', informeVI(), 'text/plain', 'Informe guardado.'); return; }
});
document.addEventListener('change', ev => { const t = ev.target; if (!t.closest?.('.cs')) return; const d = t.dataset || {};
 if (t.id === 'cs-vider') { UI.vi.der = t.checked; const f = $q('[data-cs="vifile"]'); if (f) f.disabled = !t.checked; $q('[data-cs="vireq"]')?.setAttribute('aria-disabled', String(!t.checked)); return; }
 if (d.cs === 'vifile') { const f = t.files?.[0]; t.value = ''; if (!f || !UI.vi.der) return; if (!/^video\//.test(f.type)) { aviso('Ese archivo no es un video.'); return; } if (f.size > 300 * 1048576) { aviso(ERR_ARCH.peso); return; } analizarVideo(f); return; }
 if (d.cs === 'arvoz') { const f = t.files?.[0]; t.value = ''; if (!f) return; if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|wav|ogg|oga|aac|webm|flac)$/i.test(f.name)) { aviso('Ese archivo no es de audio.'); return; } UI.ar.voz = f; pintarAr(); aviso('Nota de voz sumada: va a ser la narración del video.'); return; }
});

const css5 = document.createElement('style'); css5.textContent = `.cs :focus-visible{outline:3px solid #22C55E;outline-offset:2px}.cs-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:pre-wrap}
.cs-skip{position:absolute;left:8px;top:-60px;z-index:50;background:#22C55E;color:#04110A;border:0;border-radius:8px;padding:10px 14px;font-weight:800}.cs-skip:focus{top:8px}.cs{position:relative}
.cs-tam{display:flex;gap:4px;margin:6px 0 10px;flex:0 0 auto}.cs-tam button{flex:1 0 auto;min-width:44px;padding:0 8px;min-height:40px;border-radius:8px;border:1px solid #2A3443;background:transparent;color:inherit;font-weight:700;cursor:pointer}.cs-tam button[aria-pressed="true"]{background:#1E293B;border-color:#22C55E}
a.ar-b{text-decoration:none;color:inherit}.cs:not(.perfil-football) .ar-tv{display:none}.cs.tam-2 .cs-main{zoom:1.15}.cs.tam-3 .cs-main{zoom:1.3}
.ar-ord{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ar-ord button{min-height:40px;padding:6px 12px;border-radius:999px;border:1px solid #2A3443;background:transparent;color:inherit;cursor:pointer}.ar-ord button[aria-pressed="true"]{border-color:#22C55E;background:#12261A}
.vi-prog{height:10px;border-radius:99px;background:#1E293B;overflow:hidden}.vi-prog i{display:block;height:100%;background:#22C55E}
.vi-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}.vi-r{border:1px solid #2A3443;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px;overflow-wrap:anywhere}.vi-r p{margin:0}
.vi-h{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.vi-t{font-variant-numeric:tabular-nums;color:#22C55E}.vi-k{font-weight:700}.vi-h em{margin-left:auto;font-style:normal;font-size:.85em;opacity:.85}
.vi-ok{border-color:#22C55E}.vi-no{opacity:.6}.vi-ed{border-color:#F2C94C}.cs-proc{margin-top:8px}.cs-proc summary{cursor:pointer;display:flex;gap:6px;align-items:center}.cs-proc code{overflow-wrap:anywhere}`; document.head.appendChild(css5);

if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Analizar mi video': 'Analyse my video', 'Continuar proyecto': 'Continue project', 'Nota de voz': 'Voice note', 'Saltar al contenido': 'Skip to content', 'Elegir video': 'Choose video', 'Aceptar': 'Accept', 'Rechazar': 'Reject', 'Editar': 'Edit', 'Crear proyecto con lo aceptado': 'Create project from accepted items', 'Descargar informe (.txt)': 'Download report (.txt)', 'Ficha de procedencia': 'Provenance record', 'Descargar ficha (.json)': 'Download record (.json)', 'Como pasó': 'As it happened', 'Informativo': 'Informative', 'Dinámico': 'Dynamic', 'Orden': 'Order', 'Descripción en texto': 'Text description', 'Cambiar por pizarra': 'Replace with tactics board'});

/* ===== Reconstrucción 3D con Three.js r128 (licencia MIT, copia propia en vendor/three.min.js, sin CDN ni costo).
   Usa las mismas escenas de la pizarra 2D (e.piz): cambiar a 3D no borra nada. Siempre rotulada como reconstrucción. ===== */
const T3 = {st: window.THREE ? 'ok' : 'idle', prom: null, r: null, esc: {}};
function cargarThree() { if (window.THREE) { T3.st = 'ok'; return Promise.resolve(true); } if (T3.prom) return T3.prom; T3.st = 'cargando';
 T3.prom = new Promise(ok => { const s = document.createElement('script'); s.src = 'vendor/three.min.js'; s.onload = () => { T3.st = window.THREE ? 'ok' : 'err'; ok(!!window.THREE); if ($q('#cs-cv')) frame(); }; s.onerror = () => { T3.st = 'err'; ok(false); if ($q('#cs-cv')) frame(); }; document.head.appendChild(s); }); return T3.prom; }
function r3() { if (T3.r || T3.st === 'err') return T3.r; try { const r = new THREE.WebGLRenderer({canvas: document.createElement('canvas'), antialias: true, preserveDrawingBuffer: true}); r.setPixelRatio(1); T3.r = r; } catch (e) { T3.st = 'err'; } return T3.r; }
const X3 = x => (x - .5) * 105, Z3 = y => (y - .5) * 68;
function texCancha() { const c = document.createElement('canvas'); c.width = 1130; c.height = 760; const x = c.getContext('2d'), M = 40, S = 10;
 x.fillStyle = '#0F2A1E'; x.fillRect(0, 0, 1130, 760); for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#17402D' : '#143A28'; x.fillRect(M + i * 105, M, 105, 680); }
 x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; const P = (a, b) => [M + a * 1050, M + b * 680], ln = pts => { x.beginPath(); pts.forEach(([a, b], i) => { const [px, py] = P(a, b); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); };
 ln([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]); ln([[.5, 0], [.5, 1]]); x.beginPath(); x.arc(M + 525, M + 340, 9.15 * S, 0, 7); x.stroke();
 [[0, 1], [1, -1]].forEach(([o, s]) => { ln([[o, .2], [o + s * .157, .2], [o + s * .157, .8], [o, .8]]); ln([[o, .37], [o + s * .052, .37], [o + s * .052, .63], [o, .63]]); });
 const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
function sprNum(n, col) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = col; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '800 30px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n).slice(0, 3), 32, 34);
 const s = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthTest: false})); s.scale.set(2.6, 2.6, 1); return s; }
function escena3D(p, e) { const z = e.piz, key = JSON.stringify([z.kf[0].a.length, z.kf[0].b.length, z.zona, p.colA, p.colB, z.fa, z.fb, z.nombres, e.tray ? z.kf : z.kf.length]); let S = T3.esc[e.id]; if (S && S.key === key) return S;
 if (S) S.sc.traverse(o => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
 const sc = new THREE.Scene(); sc.background = new THREE.Color('#0B1220'); sc.add(new THREE.HemisphereLight(0xffffff, 0x1d3b2a, .95)); const dl = new THREE.DirectionalLight(0xffffff, .55); dl.position.set(-30, 70, 25); sc.add(dl);
 const pit = new THREE.Mesh(new THREE.PlaneGeometry(113, 76), new THREE.MeshLambertMaterial({map: texCancha()})); pit.rotation.x = -Math.PI / 2; sc.add(pit);
 [[-52.5, 1], [52.5, -1]].forEach(([gx]) => { const g = new THREE.Mesh(new THREE.BoxGeometry(.4, 2.44, 7.32), new THREE.MeshLambertMaterial({color: 0xf1f5f9, transparent: true, opacity: .55})); g.position.set(gx, 1.22, 0); sc.add(g); });
 if (z.zona) { const w = Math.abs(z.zona.x1 - z.zona.x0) * 105, d = Math.abs(z.zona.y1 - z.zona.y0) * 68, m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({color: 0xfacc15, transparent: true, opacity: .22, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.set(X3((z.zona.x0 + z.zona.x1) / 2), .05, Z3((z.zona.y0 + z.zona.y1) / 2)); sc.add(m); }
 const P = {a: [], b: []}; ['a', 'b'].forEach(t => z.kf[0][t].forEach((_, j) => { const col = t === 'a' ? p.colA : p.colB, g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({color: col, transparent: true});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.75, .85, 1.9, 16), mat); body.position.y = .95; const head = new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 12), mat); head.position.y = 2.25; const sp = sprNum(etiq(z, t, j), col); sp.position.y = 4.1;
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: .3, depthWrite: false})); sh.rotation.x = -Math.PI / 2; sh.position.y = .03;
  g.add(sh, body, head, sp); g.userData = {mat, sp}; sc.add(g); P[t].push(g); }));
 const ball = new THREE.Mesh(new THREE.SphereGeometry(.55, 20, 14), new THREE.MeshLambertMaterial({color: 0xffffff})); sc.add(ball);
 if (e.tray) ['a', 'b'].forEach(t => z.kf[0][t].forEach((_, j) => { const L = z.kf.map(q => q[t][j]); if (!L.some(q => Math.hypot(q[0] - L[0][0], q[1] - L[0][1]) > .02)) return;
  sc.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(L.map(q => new THREE.Vector3(X3(q[0]), .12, Z3(q[1])))), new THREE.LineBasicMaterial({color: t === 'a' ? p.colA : p.colB, transparent: true, opacity: .7}))); }));
 S = T3.esc[e.id] = {key, sc, cam: new THREE.PerspectiveCamera(38, 16 / 9, .5, 600), P, ball}; return S; }
const CAM3 = [['orbita', 'Giro alrededor'], ['tv', 'Como en la TV (lateral)'], ['arriba', 'Desde arriba'], ['arco', 'Detrás del arco']];
function escPizarra3D(c, p, e, lt, k, b, u, tin, vert, op) {
 if (!window.THREE || T3.st === 'err' || !r3()) { if (T3.st === 'idle') cargarThree(); escPizarra(c, p, e, lt, k, b, u, tin, vert, op); c.save(); c.font = F(700, 16 * u); c.fillStyle = '#F2C94C'; c.textAlign = 'right'; c.fillText(T3.st === 'err' ? 'Este navegador no muestra 3D: se ve la pizarra 2D' : 'Cargando 3D…', b.x + b.w, b.y + 34 * u); c.restore(); return; }
 c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 40 : 32) * u); c.textAlign = 'left'; c.fillText(e.titulo || 'La jugada en 3D', b.x, b.y + 34 * u);
 const S = escena3D(p, e), z = e.piz, cur = interp(z.kf, clamp((k - .12) / .76, 0, 1)), R = T3.r;
 ['a', 'b'].forEach(t => cur[t].forEach((q, j) => { const g = S.P[t][j]; if (!g) return; g.position.set(X3(q[0]), 0, Z3(q[1])); const o = enFoco(z, t, j) ? 1 : .28; g.userData.mat.opacity = o; g.userData.sp.material.opacity = o; }));
 const bx = X3(cur.ball[0]), bz = Z3(cur.ball[1]); S.ball.position.set(bx, .55, bz);
 const top = b.y + 50 * u, W = Math.max(64, Math.round(b.w)), H = Math.max(64, Math.round(b.h - 50 * u)); R.setSize(W, H, false); const cam = S.cam; cam.aspect = W / H; cam.updateProjectionMatrix();
 const m = e.cam || 'orbita', tx = bx * .5, tz = bz * .4;
 if (m === 'tv') { cam.position.set(bx * .75, vert ? 70 : 42, vert ? 95 : 72); cam.lookAt(bx * .85, 0, 0); }
 else if (m === 'arriba') { cam.position.set(0, vert ? 150 : 112, vert ? 1 : 30); cam.lookAt(0, 0, 0); if (vert) cam.up.set(1, 0, 0); }
 else if (m === 'arco') { cam.position.set(-78, 26, tz * .3); cam.lookAt(tx + 10, 0, tz); }
 else { const base = vert ? Math.PI : Math.PI / 2, a = base + (k - .5) * 1.1, rad = vert ? 100 : 72; cam.position.set(tx + Math.cos(a) * rad, vert ? 78 : 40, tz + Math.sin(a) * rad); cam.lookAt(tx, 0, tz); }
 if (m !== 'arriba') cam.up.set(0, 1, 0);
 R.render(S.sc, cam); c.save(); rr(c, b.x, top, W, H, 12 * u); c.clip(); try { c.drawImage(R.domElement, b.x, top, W, H); } catch (err) {} c.restore(); }

/* ===== AD Rights Intelligence v1: estado de derechos por archivo y control antes de exportar.
   Ayuda a ordenar; no es asesoría legal ni garantiza que no haya reclamos (Content ID). ===== */
const DER_TIPO = [['propio', 'Lo grabé o lo creé yo'], ['estadio', 'Lo grabé yo dentro de un estadio'], ['canal', 'Archivo original de mi propio canal'], ['permiso', 'De otra persona, con permiso escrito'], ['licencia', 'Con licencia (stock, agencia, club)'], ['cc', 'Creative Commons'], ['dominio', 'Dominio público'], ['internet', 'Bajado de internet u otro creador'], ['tv', 'Transmisión de TV o streaming'], ['desconocido', 'No sé de dónde salió']];
const DER_EST = {confirmada: ['Autorizado · producción propia', '#22C55E'], declarada: ['Derechos declarados por vos', '#38BDF8'], limitada: ['Autorización limitada', '#F2C94C'], pendiente: ['Permiso pendiente', '#F97316'], desconocida: ['Derechos desconocidos', '#F97316'], no: ['Uso no permitido', '#EF4444']};
const DESTINOS = [['privado', 'Solo para mí (no publicar)'], ['publicar', 'Publicar sin monetizar'], ['monetizar', 'Publicar y monetizar']];
UI.derDest ||= 'publicar';
function derDe(m) { if (!m) return null; if (!m.der) m.der = {tipo: m.derechos ? 'propio' : 'desconocido', titular: '', licencia: '', doc: '', vence: '', territorios: '', monetiza: m.derechos ? 'si' : 'nose', redes: '', atribucion: '', hist: []}; return m.der; }
function estadoDer(m) { const d = derDe(m); if (!d) return null; if (d.vence && d.vence < new Date().toISOString().slice(0, 10)) return 'no';
 if (d.tipo === 'propio' || d.tipo === 'canal') return 'declarada'; if (d.tipo === 'estadio') return 'limitada'; if (d.tipo === 'cc' && /\bND\b/i.test(d.licencia)) return 'no'; if (d.tipo === 'tv') return 'no'; if (d.tipo === 'desconocido') return 'desconocida';
 if (d.tipo === 'cc') return d.licencia ? 'limitada' : 'pendiente'; if (!d.doc) return 'pendiente'; return d.tipo !== 'dominio' && d.monetiza === 'si' ? 'declarada' : 'limitada'; }
const monetizaDe = (m, est) => est === 'confirmada' ? 'si' : derDe(m)?.tipo === 'estadio' ? 'no' : est === 'limitada' && derDe(m)?.tipo === 'cc' && /\bNC\b/i.test(derDe(m).licencia) ? 'no' : derDe(m)?.monetiza || 'nose';
function materiales(p) { const L = []; p.escenas.forEach((e, i) => { const m = e.foto || e.vid; if (m) L.push({i, nombre: m.nombre, clase: e.foto ? 'Foto' : 'Video', m, est: estadoDer(m)}); });
 if (p.narr) L.push({i: -1, nombre: p.narr.nombre || 'Narración importada', clase: 'Narración', m: null, est: 'declarada', mon: 'si'});
 const gen = p.escenas.filter(e => ['portada', 'pizarra', 'texto', 'cierre', 'intro'].includes(e.tipo)).length; if (gen) L.push({i: -1, nombre: `${gen} escena${gen > 1 ? "s" : ""} generada${gen > 1 ? "s" : ""} (pizarra, 3D, textos, títulos)`, clase: 'AnalyticData', m: null, est: 'confirmada', mon: 'si'});
 const dat = p.escenas.filter(e => ['datos', 'racha', 'tarjeta'].includes(e.tipo)).length; if (dat) L.push({i: -1, nombre: `${dat} escena${dat > 1 ? "s" : ""} con datos (${p.partido?.fuente === 'real' ? 'fuentes de AD Analytic y AD Tactical' : 'datos de ejemplo'})`, clase: 'Datos', m: null, est: 'limitada', mon: 'nose', nota: (p.partido?.fuente === 'real' ? 'Fuente: football-data.org (plan gratuito) · cálculo AnalyticData. ' : p.partido ? 'Datos ficticios de demostración. ' : '') + 'Citar la fuente. La licencia comercial de cada proveedor de datos está en revisión.'});
 return L.map(x => Object.assign(x, {mon: x.mon || monetizaDe(x.m, x.est)})); }
function controlDer(p, dest = UI.derDest) { const L = materiales(p), bloq = [], avis = [];
 L.forEach(x => { if (dest === 'privado') { if (x.est === 'no') avis.push(x); return; }
  if (x.est === 'no' || x.est === 'pendiente' || x.est === 'desconocida') bloq.push(x); else if (dest === 'monetizar' && x.mon === 'no') bloq.push(x); else if (dest === 'monetizar' && x.mon === 'nose') avis.push(x); });
 return {L, bloq, avis, ok: !bloq.length}; }
const pillDer = est => `<span class="der-p" style="--dc:${DER_EST[est][1]}">${DER_EST[est][0]}</span>`;
function htmlCtrlDer(p) { const C = controlDer(p);
 return `<section class="der-c" aria-labelledby="der-t"><h3 id="der-t">${I('check', 16)} Control de derechos</h3><div class="cs-seg" role="group" aria-label="Destino">${DESTINOS.map(([k, t]) => `<button type="button" data-cs="derdest" data-v="${k}" aria-pressed="${UI.derDest === k}">${t}</button>`).join('')}</div>
 <ul class="der-l">${C.L.map(x => `<li class="${C.bloq.includes(x) ? 'der-b' : C.avis.includes(x) ? 'der-a' : ''}"><span><b>${h(x.clase)}</b> · ${h(x.nombre)}${x.nota ? `<small>${h(x.nota)}</small>` : ''}</span>${pillDer(x.est)}</li>`).join('')}</ul>
 ${C.ok ? `<p class="cs-alert ok">${C.avis.length ? 'Se puede exportar, con avisos: revisá lo marcado en amarillo.' : 'Los materiales son compatibles con este destino.'}</p>` : `<p class="cs-alert err">Exportación bloqueada para "${h(DESTINOS.find(d => d[0] === UI.derDest)[1])}": ${C.bloq.length} material${C.bloq.length > 1 ? 'es' : ''} sin derechos suficientes. Completá sus derechos en la escena o reemplazalos.</p><button type="button" class="cs-btn sm" data-cs="derreemp">${I('board', 15)} Reemplazar lo restringido por pizarra 3D o texto</button>`}
 <p class="cs-nota">La verificación automática no garantiza la ausencia de reclamos ni de infracciones. Esto ordena tus permisos y no es asesoría legal. No se aceptan links para descargar videos de YouTube u otras plataformas.</p></section>`; }
function pintarCtrlDer() { const w = $q('#cs-derw'), p = proy(); if (w && p) w.innerHTML = htmlCtrlDer(p); }
function htmlDer(p, e, lk) { const m = e.foto || e.vid; if (!m) return ''; const d = derDe(m), est = estadoDer(m), inp = (k, t, ph = '', type = 'text') => `<label class="cs-lab">${t}<input type="${type}" data-dr="${k}" value="${h(d[k] || '')}" placeholder="${h(ph)}" ${lk}></label>`;
 return `<details class="der-f" ${est !== 'declarada' && est !== 'confirmada' ? 'open' : ''}><summary>${I('check', 15)} Derechos de este archivo ${pillDer(est)}</summary>
 <label class="cs-lab">¿De dónde salió?<select data-dr="tipo" ${lk}>${DER_TIPO.map(([k, t]) => `<option value="${k}" ${d.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
 ${d.tipo === 'tv' ? '<p class="cs-alert err">Una suscripción a TV o streaming no da derecho a reutilizar las imágenes. Reemplazá esta escena por la pizarra 3D.</p>' : ''}${d.tipo === 'estadio' ? '<p class="cs-alert warn">Grabar en un estadio no siempre te deja publicarlo: el reglamento de algunas competiciones (por ejemplo, la Champions 2026/27) limita lo que graban los asistentes al uso privado. Queda como autorización limitada y no monetizable.</p>' : ''}${d.tipo === 'cc' ? '<p class="cs-nota">CC con NC no se puede monetizar. CC con ND no permite editarlo, así que no se puede usar en un video armado acá.</p>' : ''}${d.tipo === 'internet' ? '<p class="cs-alert warn">Bajar un archivo no da derechos sobre él. Hace falta permiso o licencia del titular; usar pocos segundos o citar al autor no alcanza.</p>' : ''}
 ${['propio', 'canal'].includes(d.tipo) ? '' : `${inp('titular', 'Titular de los derechos', 'Ej.: Club Atlético X')}${inp('licencia', 'Tipo de licencia', d.tipo === 'cc' ? 'Ej.: CC BY 4.0' : 'Ej.: no exclusiva, uso en redes')}${inp('doc', 'Documento de autorización', 'Número de contrato, mail o enlace al permiso')}
 <div class="ed-f2">${inp('vence', 'Vence', '', 'date')}${inp('territorios', 'Países autorizados', 'Ej.: Argentina, Paraguay')}</div>${inp('redes', 'Redes permitidas', 'Ej.: YouTube, TikTok')}${inp('atribucion', 'Crédito obligatorio', 'Ej.: Foto: Juan Pérez')}`}
 <label class="cs-lab">¿Se puede monetizar?<select data-dr="monetiza" ${lk}>${[['si', 'Sí'], ['no', 'No'], ['nose', 'No sé']].map(([k, t]) => `<option value="${k}" ${d.monetiza === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
 <p class="cs-nota">Huella del archivo: <code>${h((m.huella || 'se calcula al subirlo').slice(0, 16))}</code>${d.hist.length ? ` · ${d.hist.length} cambios registrados` : ''}. Tus archivos no se suman a ningún banco ni se reutilizan sin tu permiso.</p></details>`; }
async function huellaArch(f) { try { const b = await crypto.subtle.digest('SHA-256', await f.slice(0, 4 * 1048576).arrayBuffer()); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') + '-' + f.size; } catch (e) { return null; } }
const gFoto0 = guardarFoto, gVid0 = guardarVideoArchivo;
guardarFoto = async f => { const r = await gFoto0(f); r.huella = await huellaArch(f); return r; };
guardarVideoArchivo = async f => { const r = await gVid0(f); r.huella = await huellaArch(f); return r; };
function reemplazarRestringido(p) { const C = controlDer(p); let n = 0; commit(p);
 C.bloq.filter(x => x.i >= 0).forEach(x => { const e = p.escenas[x.i], nueva = esFutbol(p) || e.tipo === 'video' ? escena('pizarra') : escena('texto'); if (nueva.tipo === 'pizarra') { nueva.vista3d = true; nueva.cam = 'orbita'; nueva.titulo = e.titulo || 'La jugada en 3D'; } nueva.texto = e.texto; nueva.dur = e.dur; p.escenas[x.i] = nueva; n++; });
 guardarVersion(p, `Reemplazo de ${n} materiales sin derechos suficientes`); guardar(); return n; }

document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs') || b.disabled) return; const a = b.dataset.cs, p = proy();
 if (a === 'derdest') { UI.derDest = b.dataset.v; pintarCtrlDer(); return; }
 if (a === 'derreemp') { if (!p) return; const n = reemplazarRestringido(p); pintarCtrlDer(); frame(); aviso(n ? `Listo: ${n} escena${n > 1 ? 's' : ''} reemplazada${n > 1 ? 's' : ''} por pizarra 3D o texto. Podés deshacer.` : 'No hay escenas para reemplazar.'); return; }
 if (a === 'add3d') { if (!p) return; commit(p); const e = escena('pizarra'); e.vista3d = true; e.cam = 'orbita'; e.titulo = 'La jugada en 3D'; p.escenas.splice(UI.sel + 1, 0, e); UI.sel++; guardar(); pintarEditor(); cargarThree(); return; }
 setTimeout(() => { const w = $q('#cs-procw'); if (w && !$q('#cs-derw')) { const d = document.createElement('div'); d.id = 'cs-derw'; w.before(d); pintarCtrlDer(); } }, 70);
}, true);
document.addEventListener('change', ev => { const t = ev.target; if (!t.closest?.('.cs')) return; const p = proy(), e = p?.escenas[UI.sel]; if (!e) return;
 if (t.dataset.dr) { const m = e.foto || e.vid; if (!m) return; commit(p); const d = derDe(m), k = t.dataset.dr; d[k] = t.value.trim(); d.hist.push({f: new Date().toISOString(), campo: k, valor: d[k]}); if (d.hist.length > 50) d.hist.shift(); guardar(); pintarEditor(); return; }
 if (t.dataset.cs === 'v3d') { commit(p); e.vista3d = t.checked; if (!e.cam) e.cam = 'orbita'; guardar(); if (t.checked) cargarThree(); pintarEditor(); return; }
 if (t.dataset.cs === 'cam3d') { commit(p); e.cam = t.value; guardar(); frame(); return; } });
function inspPiz3D(e, lk) { return `<div class="ed-3d"><label class="cs-chk"><input type="checkbox" data-cs="v3d" ${e.vista3d ? 'checked' : ''} ${lk}> Ver en 3D (reconstrucción con Three.js)</label>${e.vista3d ? `<label class="cs-lab">Cámara<select data-cs="cam3d" ${lk}>${CAM3.map(([k, t]) => `<option value="${k}" ${(e.cam || 'orbita') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><p class="cs-nota">Los jugadores se mueven con los mismos momentos de la pizarra 2D. Se rotula como reconstrucción: no es la imagen real de la jugada.</p>` : ''}</div>`; }
function libAdd3D() { const L = $q('.ed-lib'); if (L && !L.querySelector('[data-cs="add3d"]')) { const bt = document.createElement('button'); bt.type = 'button'; bt.className = L.querySelector('button')?.className || 'cs-btn sm'; bt.dataset.cs = 'add3d'; bt.innerHTML = `${I('board', 15)} Reconstrucción 3D`; L.appendChild(bt); } }

const css6 = document.createElement('style'); css6.textContent = `.der-p{display:inline-block;padding:2px 8px;border-radius:99px;font-size:.78em;font-weight:700;border:1px solid var(--dc);color:var(--dc);white-space:nowrap}
.der-c{display:flex;flex-direction:column;gap:8px;border:1px solid #2A3443;border-radius:12px;padding:12px;margin:8px 0}.der-c h3{margin:0;display:flex;gap:6px;align-items:center;font-size:1rem}
.der-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.der-l li{display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap;padding:6px 8px;border-radius:8px;background:#0F172A;overflow-wrap:anywhere}.der-l li span{min-width:0;flex:1 1 180px}.der-l small{display:block;opacity:.8}
.der-l li.der-b{outline:1px solid #EF4444}.der-l li.der-a{outline:1px solid #F2C94C}.der-f{border:1px solid #2A3443;border-radius:10px;padding:8px 10px;margin-top:8px}.der-f summary{cursor:pointer;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ed-f2{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.ed-3d{display:flex;flex-direction:column;gap:6px;margin:6px 0}`; document.head.appendChild(css6);
if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Control de derechos': 'Rights check', 'Solo para mí (no publicar)': 'Just for me (do not publish)', 'Publicar sin monetizar': 'Publish without monetising', 'Publicar y monetizar': 'Publish and monetise', 'Reconstrucción 3D': '3D reconstruction', 'Cámara': 'Camera', '¿De dónde salió?': 'Where is it from?', '¿Se puede monetizar?': 'Can it be monetised?'});

/* ===== P3 fútbol: flujo por etapas sin línea de tiempo (I-X08a) y calendario → ideas de video (I-X08e).
   Usa los datos de partidos que ya tiene AnalyticData (football-data.org, plan gratuito) y las pizarras 2D/3D. ===== */
UI.et ||= {paso: 0, momento: null, v3d: true, cam: 'orbita', voz: '', audio: null, formato: '9:16'};
const ET_PASOS = ['Partido', 'Momento', 'Pizarra 3D', 'Tu voz', 'Exportar'];
const ET_MOM = [['resumen', 'Resumen del partido', 'Resultado, números y cómo llegaban.', true], ['previa', 'Previa', 'Cómo llegan los dos equipos y qué esperás.', false], ['jugada', 'Una jugada clave', 'Explicá una acción en la pizarra con tu voz.', null], ['presion', 'La presión', 'Cómo presionó un equipo, en la pizarra.', null], ['banda', 'Ataque por banda', 'Tres momentos del lateral que pasa al ataque.', null], ['dato', 'Un dato en 15 segundos', 'El número más llamativo del partido.', true]];
const etPartido = () => UI.wiz.partido === 'demo' ? DEMO() : UI.wiz.partido ? datosPartido(S.byId.get(UI.wiz.partido)) : null;
const momentosPara = dp => ET_MOM.filter(([k, , , j]) => j === null || !dp || j === !!dp.jugado);
function ideasCalendario() { const hoy = Date.now(), D = 864e5, ts = x => new Date(x.f).getTime();
 let rec = S.P.filter(x => jugado(x) && x.gl != null && hoy - ts(x) <= 4 * D && hoy >= ts(x)), prox = S.P.filter(x => !jugado(x) && ts(x) >= hoy - D / 2 && ts(x) - hoy <= 7 * D), aprox = false;
 if (!rec.length && !prox.length) { aprox = true; rec = S.P.filter(x => jugado(x) && x.gl != null).slice(-3); prox = S.P.filter(x => !jugado(x)).slice(0, 3); }
 const I2 = []; rec.slice(-4).reverse().forEach(x => { const g = x.gl === x.gv ? null : x.gl > x.gv ? eqN(x.l) : eqN(x.v); I2.push({x, k: 'resumen', t: g ? `Por qué ganó ${g}` : `Por qué empataron ${eqN(x.l)} y ${eqN(x.v)}`}); I2.push({x, k: 'dato', t: `El dato de ${eqN(x.l)} ${x.gl}-${x.gv} ${eqN(x.v)} en 15 s`}); });
 prox.slice(0, 4).forEach(x => I2.push({x, k: 'previa', t: `Previa: cómo llegan ${eqN(x.l)} y ${eqN(x.v)}`}));
 return {I: I2.slice(0, 8), aprox}; }
function bloqueIdeas() { if (typeof S === 'undefined' || !S.P?.length) return ''; const {I: L, aprox} = ideasCalendario(); if (!L.length) return '';
 return `<section class="cs-box et-ideas"><span class="cs-k">${I('spark', 15)} Ideas para esta semana</span><p class="cs-nota">${aprox ? 'No hay partidos en estos días en la base: te mostramos los más cercanos.' : 'Sacadas del calendario: partidos de los últimos 4 días y de los próximos 7.'} Elegí una y seguí por etapas.</p>
 <div class="et-il">${L.map(d => `<button type="button" class="et-i" data-cs="etidea" data-id="${d.x.id}" data-k="${d.k}"><b>${h(d.t)}</b><small><span class="cs-par">${escE(d.x.l, 'cs-esc-sm')}${escE(d.x.v, 'cs-esc-sm')}</span>${fecha(d.x.f)} · ${h((S.CC[d.x.c] || {}).n || d.x.c)}</small></button>`).join('')}</div></section>`; }
function etNav() { return `<ol class="et-pasos">${ET_PASOS.map((t, i) => `<li><button type="button" data-cs="etir" data-i="${i}" ${i === UI.et.paso ? 'aria-current="step"' : ''} ${i > etMax() ? 'disabled' : ''}><span>${i + 1}</span>${t}</button></li>`).join('')}</ol>`; }
const etMax = () => !etPartido() ? 0 : !UI.et.momento ? 1 : 4;
function etCuerpo() { const E = UI.et, dp = etPartido();
 if (E.paso === 0) return `<h2>1 · ¿De qué partido?</h2>${dp ? `<div class="cs-chosen"><b>${h(dp.L.nl)} ${dp.jugado ? `${dp.gl} - ${dp.gv}` : 'vs'} ${h(dp.V.nl)}</b><small>${h(dp.comp)} · ${fecha(dp.fecha)} · ${h(dp.etiqueta)}</small><button class="cs-btn sm" data-cs="wizsinp">Cambiar</button></div><button type="button" class="cs-btn pri" data-cs="etir" data-i="1">Siguiente: el momento</button>` : selector()}`;
 if (E.paso === 1) return `<h2>2 · ¿Qué momento contás?</h2><div class="cs-tpls">${momentosPara(dp).map(([k, t, d]) => `<button type="button" class="cs-tpl" data-cs="etmom" data-k="${k}" aria-pressed="${E.momento === k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>`;
 if (E.paso === 2) return `<h2>3 · La pizarra</h2><label class="cs-chk"><input type="checkbox" data-cs="etv3d" ${E.v3d ? 'checked' : ''}> Mostrar la pizarra en 3D</label>${E.v3d ? `<div class="cs-seg" role="group" aria-label="Cámara">${CAM3.map(([k, t]) => `<button type="button" data-cs="etcam" data-k="${k}" aria-pressed="${E.cam === k}">${t}</button>`).join('')}</div>` : ''}
  <div class="cs-seg" role="group" aria-label="Formato">${[['9:16', 'Vertical 9:16'], ['16:9', 'Horizontal 16:9']].map(([k, t]) => `<button type="button" data-cs="etfmt" data-k="${k}" aria-pressed="${E.formato === k}">${t}</button>`).join('')}</div>
  <p class="cs-nota">Sin imágenes de TV: el video se arma con la pizarra, los datos y tu voz. Los datos gratuitos no traen posiciones reales, así que la pizarra se rotula <b>Ilustrativo</b>. Después podés mover a los jugadores en el editor.</p><button type="button" class="cs-btn pri" data-cs="etir" data-i="3">Siguiente: tu voz</button>`;
 if (E.paso === 3) return `<h2>4 · Tu voz</h2><label class="cs-lab">Lo que vas a decir (sale en subtítulos)<textarea id="cs-etv" rows="6" placeholder="Escribí o dictá tu análisis. Si lo dejás vacío, armamos un guion con los datos del partido para que lo cambies.">${h(E.voz)}</textarea></label>
  <div class="cs-row"><button type="button" class="cs-btn sm" data-cs="dictar" data-dt="#cs-etv" ${DIC.ns ? '' : 'hidden'}>${I('mic', 15)} Dictar</button><label class="cs-btn sm">${I('mic', 15)} ${E.audio ? 'Cambiar audio' : 'Subir mi narración (audio)'}<input type="file" accept="audio/*" capture="user" data-cs="etaudio" hidden></label>${E.audio ? `<span class="cs-nota">${h(E.audio.name)}</span>` : ''}</div><p id="cs-dicp" class="cs-nota" role="status"></p>
  <button type="button" class="cs-btn pri" data-cs="etir" data-i="4">Siguiente: exportar</button>`;
 const mom = ET_MOM.find(m => m[0] === E.momento);
 return `<h2>5 · Listo para armar</h2><ul class="cs-ul sm"><li><span>Partido: <b>${h(dp.L.n)} ${dp.jugado ? `${dp.gl}-${dp.gv}` : 'vs'} ${h(dp.V.n)}</b></span></li><li><span>Momento: <b>${h(mom?.[1] || '')}</b></span></li><li><span>Pizarra: <b>${E.v3d ? '3D · ' + CAM3.find(c => c[0] === E.cam)[1] : '2D'}</b> · ${E.formato}</span></li><li><span>Voz: <b>${E.voz.trim() ? 'tu texto' : 'guion con datos para editar'}${E.audio ? ' + tu audio' : ''}</b></span></li></ul>
  <div class="cs-row"><button type="button" class="cs-btn pri" data-cs="etarmar" data-x="1">${I('down', 16)} Armar y exportar</button><button type="button" class="cs-btn" data-cs="etarmar">${I('film', 16)} Armar y revisar en el editor</button></div><p class="cs-nota">Antes de exportar se controlan los derechos. Nada se publica solo.</p>`; }
function vEtapas() { return marco('etapas', `<section class="cs-sec et"><span class="cs-k">Creator Football · por etapas</span><h1>Tu video de fútbol en 5 pasos</h1><p>Sin línea de tiempo: elegís el partido, el momento, la pizarra y tu voz. Los datos ya vienen cargados y rotulados con su fuente.</p>${etNav()}<div class="cs-box et-c">${etCuerpo()}</div>${UI.et.paso === 0 ? bloqueIdeas() : ''}</section>`); }
async function etArmar(exp) { const E = UI.et, dp = etPartido(); if (!dp || !E.momento) return; const v = ($q('#cs-etv')?.value ?? E.voz).trim(); E.voz = v;
 const p = nuevoProyecto({nombre: `${dp.L.n} vs ${dp.V.n}`, partido: dp, plantilla: E.momento, formato: E.formato, tono: 'tactico'});
 p.escenas.forEach(e => { if (e.tipo === 'pizarra' && E.v3d) { e.vista3d = true; e.cam = E.cam; } });
 if (E.v3d && !p.escenas.some(e => e.tipo === 'pizarra')) { const z = escena('pizarra'); z.vista3d = true; z.cam = E.cam; z.titulo = 'La jugada en 3D'; p.escenas.splice(Math.min(2, p.escenas.length - 1), 0, z); }
 if (v) { p.guion = v; repartirGuion(p, true); }
 p.etapas = {f: new Date().toISOString(), momento: E.momento, v3d: E.v3d, cam: E.cam}; origenDe(p); if (E.audio) await importarAudio(p, E.audio);
 guardarVersion(p, 'Armado por etapas'); guardarYa(); UI.et = {paso: 0, momento: null, v3d: true, cam: 'orbita', voz: '', audio: null, formato: E.formato}; irEditor(); if (E.v3d) cargarThree();
 if (exp) setTimeout(() => $q('[data-cs="exportar"]')?.click(), 700); }
NAV.splice(NAV.findIndex(n => n[0] === 'partidos'), 0, ['etapas', 'ball', 'Fútbol por etapas']);
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs') || b.disabled) return; const a = b.dataset.cs, E = UI.et, enEt = location.hash === '#creator-etapas';
 if (a === 'etir') { const t = $q('#cs-etv'); if (t) E.voz = t.value; E.paso = clamp(+b.dataset.i, 0, etMax()); render(); return; }
 if (a === 'etmom') { E.momento = b.dataset.k; E.paso = 2; render(); return; }
 if (a === 'etcam') { E.cam = b.dataset.k; render(); return; }
 if (a === 'etfmt') { E.formato = b.dataset.k; render(); return; }
 if (a === 'etarmar') { etArmar(!!b.dataset.x); return; }
 if (a === 'etidea') { UI.wiz.partido = +b.dataset.id; E.momento = b.dataset.k; E.paso = 2; if (enEt) render(); else location.hash = 'creator-etapas'; return; }
 if (enEt && a === 'elegirp') setTimeout(() => { if (UI.wiz.partido) { E.paso = 1; E.momento = null; render(); } }, 0);
});
document.addEventListener('change', ev => { const t = ev.target; if (!t.closest?.('.cs')) return;
 if (t.dataset.cs === 'etv3d') { UI.et.v3d = t.checked; render(); return; }
 if (t.dataset.cs === 'etaudio') { const f = t.files?.[0]; t.value = ''; if (!f) return; UI.et.voz = $q('#cs-etv')?.value || UI.et.voz; UI.et.audio = f; render(); aviso('Audio sumado: va a ser la narración.'); } });
const css7 = document.createElement('style'); css7.textContent = `.et-pasos{list-style:none;margin:8px 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}.et-pasos button{display:flex;gap:6px;align-items:center;min-height:40px;padding:6px 12px;border-radius:999px;border:1px solid #2A3443;background:transparent;color:inherit;cursor:pointer}.et-pasos button span{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#1E293B;font-weight:800;font-size:.8em}
.et-pasos button[aria-current]{border-color:#22C55E;background:#12261A}.et-pasos button:disabled{opacity:.45;cursor:not-allowed}.et-c{display:flex;flex-direction:column;gap:10px;min-width:0}.et-c h2{margin:0;font-size:1.15rem}
.et-il{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}.et-i{display:flex;flex-direction:column;gap:2px;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid #2A3443;background:#0F172A;color:inherit;cursor:pointer;overflow-wrap:anywhere}.et-i:hover{border-color:#22C55E}.et-i small{opacity:.75}`; document.head.appendChild(css7);
if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Fútbol por etapas': 'Football step by step', 'Tu video de fútbol en 5 pasos': 'Your football video in 5 steps', 'Ideas para esta semana': 'Ideas for this week', 'Armar y exportar': 'Build and export', 'Armar y revisar en el editor': 'Build and review in the editor'});

/* ===== MVP funcional (orden P1 crítica de FAVIO, 4-dic-2026): estudio de captura propio, mesa de trabajo persistente,
   grabar mi idea con transcripción, grabar narración, adjuntos con guardado real. Todo en el navegador; sin servicios pagos. ===== */
const WEB_HTTPS = 'https://faviodelvalle.github.io/analyticdata-web/#creator';
const enVisor = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
ST.bib ||= [];   /* mesa de trabajo: materiales guardados de verdad (IndexedDB) antes de armar el proyecto */
const BIB_T = {foto: ['Foto', 'img'], video: ['Video', 'film'], audio: ['Audio', 'mic'], narr: ['Narración', 'mic'], idea: ['Idea grabada', 'mic'], pdf: ['PDF', 'tpl'], texto: ['Texto', 'tpl']};
const fmtMB = b => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const tipoArchivo = f => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name) ? 'foto' : /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name) ? 'video' : /^audio\//.test(f.type) || /\.(mp3|m4a|wav|aac|ogg|oga|flac)$/i.test(f.name) ? 'audio' : /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) ? 'pdf' : /^text\//.test(f.type) || /\.(txt|md)$/i.test(f.name) ? 'texto' : null;
const LIM = {foto: 25, video: 300, audio: 60, narr: 60, idea: 60, pdf: 30, texto: 2};
async function durMedia(blob, tag) { return new Promise(ok => { const m = document.createElement(tag); m.preload = 'metadata'; m.muted = true; const u = URL.createObjectURL(blob); m.onloadedmetadata = () => { let d = m.duration; if (!isFinite(d)) { m.currentTime = 1e9; m.ontimeupdate = () => { m.ontimeupdate = null; d = m.duration; URL.revokeObjectURL(u); ok({dur: isFinite(d) ? d : null, w: m.videoWidth, h: m.videoHeight}); }; return; } URL.revokeObjectURL(u); ok({dur: d, w: m.videoWidth, h: m.videoHeight}); }; m.onerror = () => ok(null); m.src = u; setTimeout(() => ok(null), 8000); }); }
/* guarda de verdad en IndexedDB y recién ahí marca "Guardado" */
async function guardarEnMesa(file, tipo, extra = {}) { tipo ||= tipoArchivo(file); const it = {id: uid(), tipo, nombre: (file.name || tipo).slice(0, 80), size: file.size, mime: file.type || '', f: new Date().toISOString(), estado: 'guardando', origen: extra.origen || 'adjunto'};
 ST.bib.push(it); pintarMesa();
 try { if (!tipo) throw new Error('tipo'); if (file.size > LIM[tipo] * 1048576) throw new Error('peso');
  if (tipo === 'foto') { const hs = await dHash(file).catch(() => null); const uno = hs ? hs.split('1').length - 1 : 0; if (hs && uno >= 6 && uno <= 58 && ST.bib.some(b => b !== it && b.hash && hamming(b.hash, hs) <= 3)) { it.estado = 'repetida'; } it.hash = hs; it.meta = await guardarFoto(file); }
  else if (tipo === 'video') { try { it.meta = await guardarVideoArchivo(file); } catch (err) { if (err.message !== 'lectura' || !extra.dur) throw err; const key = 'v_' + uid(); await idbPut(key, file); it.meta = {key, nombre: it.nombre, dur: +extra.dur.toFixed(2), w: extra.w || 1280, h: extra.h || 720, ini: 0, derechos: true, f: it.f, huella: await huellaArch(file)}; } it.dur = it.meta.dur; }
  else { const key = 'm_' + uid(); await idbPut(key, file); it.meta = {key, nombre: it.nombre, huella: await huellaArch(file)}; if (tipo === 'audio' || tipo === 'narr' || tipo === 'idea') { const d = extra.dur || (await durMedia(file, 'audio'))?.dur; if (d) it.dur = +d.toFixed(1); } if (tipo === 'texto') it.texto = (await file.text()).slice(0, 20000); }
  Object.assign(it, extra.campos || {}); if (it.estado === 'guardando') it.estado = 'ok'; }
 catch (err) { it.estado = 'error'; it.err = ERR_ARCH[err.message] || (err.message === 'tipo' ? 'Formato no admitido. Fotos JPG/PNG/HEIC, videos MP4/MOV, audios MP3/M4A/WAV, PDF o texto.' : err.message === 'peso' ? `Pesa más de ${LIM[tipo]} MB.` : 'No se pudo guardar en este dispositivo (¿falta espacio?).'); }
 guardarYa(); pintarMesa(); return it; }
const blobDe = async it => it?.meta?.key ? idbGet(it.meta.key) : null;
async function quitarDeMesa(id) { const i = ST.bib.findIndex(b => b.id === id); if (i < 0) return; const it = ST.bib[i]; ST.bib.splice(i, 1); if (it.meta?.key && !ST.proyectos.some(p => JSON.stringify(p.escenas).includes(it.meta.key))) idbDel(it.meta.key); guardarYa(); pintarMesa(); }
const THU = {};
async function miniaturaDe(it) { if (THU[it.id] !== undefined) return THU[it.id]; THU[it.id] = null; const b = await blobDe(it).catch(() => null); if (!b) return null;
 if (it.tipo === 'foto') THU[it.id] = URL.createObjectURL(b);
 else if (it.tipo === 'video') THU[it.id] = await new Promise(ok => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; const u = URL.createObjectURL(b); v.onloadeddata = () => { v.currentTime = Math.min(.5, (v.duration || 1) / 2); }; v.onseeked = () => { const c = document.createElement('canvas'); c.width = 160; c.height = Math.round(160 * (v.videoHeight || 9) / (v.videoWidth || 16)); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .7)); }; v.onerror = () => ok(null); v.src = u; setTimeout(() => ok(null), 6000); });
 const el = document.querySelector(`[data-mth="${it.id}"]`); if (el && THU[it.id]) el.style.backgroundImage = `url("${THU[it.id]}")`; return THU[it.id]; }
const EST_M = {guardando: ['Guardando…', '#F2C94C'], ok: ['Guardado en este dispositivo', '#22C55E'], repetida: ['Guardada · parece repetida', '#F2C94C'], error: ['No se guardó', '#EF4444']};
function htmlMesa() { if (!ST.bib.length) return '<p class="cs-nota">Todavía no sumaste materiales. Lo que grabes o adjuntes queda guardado en este dispositivo aunque cierres la página.</p>';
 return `<ul class="mesa">${ST.bib.map((it, i) => `<li class="mesa-i mesa-${it.estado}"><span class="mesa-th" data-mth="${it.id}" aria-hidden="true">${I(BIB_T[it.tipo]?.[1] || 'clip', 18)}</span><span class="mesa-tx"><b>${h(it.nombre)}</b><small>${BIB_T[it.tipo]?.[0] || 'Archivo'} · ${fmtMB(it.size)}${it.dur ? ' · ' + mmss(it.dur) : ''}${it.origen === 'grabado' ? ' · grabado acá' : ''}</small><small style="color:${EST_M[it.estado][1]}">${EST_M[it.estado][0]}${it.err ? ': ' + h(it.err) : ''}</small>${it.tipo === 'idea' && it.literal ? `<small class="mesa-lit">“${h(it.literal.slice(0, 140))}${it.literal.length > 140 ? '…' : ''}”</small>` : ''}</span>
  <span class="mesa-ac">${['audio', 'narr', 'idea'].includes(it.tipo) && it.estado === 'ok' ? `<button type="button" class="cs-ib" data-cs="mesaplay" data-id="${it.id}" aria-label="Escuchar ${h(it.nombre)}">${I('play', 14)}</button>` : ''}${it.tipo === 'audio' && it.estado === 'ok' ? `<button type="button" class="cs-ib" data-cs="mesanarr" data-id="${it.id}" aria-label="Usar como narración" title="Usar como narración">${I('mic', 14)}</button>` : ''}<button type="button" class="cs-ib" data-cs="mesaup" data-i="${i}" aria-label="Subir ${h(it.nombre)}" ${i ? '' : 'disabled'}>↑</button><button type="button" class="cs-ib" data-cs="mesaq" data-id="${it.id}" aria-label="Quitar ${h(it.nombre)}">${I('x', 14)}</button></span></li>`).join('')}</ul>`; }
function pintarMesa() { const el = $q('#cs-mesa'); if (!el) return; el.innerHTML = htmlMesa(); ST.bib.forEach(it => { if ((it.tipo === 'foto' || it.tipo === 'video') && it.estado !== 'error') miniaturaDe(it).then(u => { const t = document.querySelector(`[data-mth="${it.id}"]`); if (t && u) { t.style.backgroundImage = `url("${u}")`; t.classList.add('img'); } }); }); const n = $q('#cs-mesan'); if (n) n.textContent = ST.bib.filter(b => b.estado !== 'error').length; }

/* ---------- estudio de captura: cámara y micrófono dentro de la página ---------- */
const CAP = {modo: null, stream: null, rec: null, chunks: [], t0: 0, tick: null, facing: 'environment', blob: null, url: null, dur: 0, fotos: [], sr: null, literal: '', parcial: '', est: 'idle', msg: ''};
const MT_V = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], MT_A = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
const mtDe = L => { try { return L.find(m => window.MediaRecorder?.isTypeSupported?.(m)) || ''; } catch (e) { return ''; } };
const extDe = mt => /mp4/.test(mt) ? (/^audio/.test(mt) ? 'm4a' : 'mp4') : /ogg/.test(mt) ? 'ogg' : 'webm';
const CAP_T = {video: 'Grabar video', foto: 'Tomar fotografías', idea: 'Grabar mi idea', narr: 'Grabar narración'};
const ERR_CAM = {NotAllowedError: 'No hay permiso para usar la cámara o el micrófono.', NotFoundError: 'No encontramos cámara o micrófono en este dispositivo.', NotReadableError: 'Otra app está usando la cámara o el micrófono.', SecurityError: 'Este entorno no permite usar la cámara ni el micrófono.', OverconstrainedError: 'Esa cámara no está disponible.'};
function puedeCapturar() { return !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder); }
async function abrirCaptura(modo) { CAP.modo = modo; CAP.est = 'pidiendo'; CAP.msg = ''; CAP.blob = null; (CAP.hechas || []).forEach(x => URL.revokeObjectURL(x.u)); CAP.hechas = []; CAP.fotos = []; CAP.literal = ''; CAP.parcial = ''; pintarCap();
 if (!puedeCapturar()) { CAP.est = 'sinapi'; pintarCap(); return; }
 try { const aud = modo !== 'foto', vid = modo === 'video' || modo === 'foto';
  CAP.stream = await navigator.mediaDevices.getUserMedia({audio: aud ? {echoCancellation: true, noiseSuppression: true} : false, video: vid ? {facingMode: CAP.facing, width: {ideal: 1920}, height: {ideal: 1080}} : false});
  CAP.est = 'listo'; pintarCap(); const v = $q('#cap-v'); if (v && vid) { v.srcObject = CAP.stream; v.play().catch(() => {}); } }
 catch (err) { CAP.est = 'error'; CAP.msg = (ERR_CAM[err?.name] || 'No se pudo abrir la cámara o el micrófono.') + (enVisor ? ' Dentro de la app de Claude la página no puede usarlos.' : ''); pintarCap(); } }
function pararStream() { CAP.stream?.getTracks().forEach(t => t.stop()); CAP.stream = null; }
function cerrarCaptura() { if (CAP.rec && CAP.rec.state !== 'inactive') try { CAP.rec.stop(); } catch (e) {} try { CAP.sr?.abort(); } catch (e) {} clearInterval(CAP.tick); pararStream(); if (CAP.url) URL.revokeObjectURL(CAP.url); CAP.url = null; CAP.modo = null; CAP.est = 'idle'; $q('#cs-cap')?.remove(); document.body.classList.remove('cap-on'); }
function iniciarGrabacion() { const vid = CAP.modo === 'video', mt = mtDe(vid ? MT_V : MT_A); CAP.chunks = []; CAP.mt = mt;
 try { CAP.rec = new MediaRecorder(CAP.stream, mt ? {mimeType: mt} : undefined); } catch (e) { CAP.est = 'error'; CAP.msg = 'Este navegador no puede grabar.'; pintarCap(); return; }
 CAP.rec.ondataavailable = ev => { if (ev.data?.size) CAP.chunks.push(ev.data); };
 CAP.rec.onstop = () => { CAP.dur = (Date.now() - CAP.t0 - (CAP.pausado || 0)) / 1000; CAP.blob = new Blob(CAP.chunks, {type: CAP.rec.mimeType || mt || (vid ? 'video/mp4' : 'audio/mp4')}); if (CAP.url) URL.revokeObjectURL(CAP.url); CAP.url = URL.createObjectURL(CAP.blob); CAP.est = 'revisar'; clearInterval(CAP.tick); if (CAP.modo !== 'video') pararStream(); pintarCap(); };
 CAP.rec.start(1000); CAP.t0 = Date.now(); CAP.pausado = 0; CAP.est = 'grabando'; CAP.tick = setInterval(() => { const t = $q('#cap-t'); if (t && CAP.rec?.state === 'recording') t.textContent = mmss0(Math.floor((Date.now() - CAP.t0 - (CAP.pausado || 0)) / 1000)); }, 250);
 if (CAP.modo === 'idea' || CAP.modo === 'narr') iniciarReconocimiento(); pintarCap(); }
function iniciarReconocimiento() { const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return; try { const r = new R(); r.lang = 'es-AR'; r.continuous = true; r.interimResults = true;
 r.onresult = ev => { let fin = '', par = ''; for (let i = ev.resultIndex; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) fin += t + ' '; else par += t; } if (fin) CAP.literal = (CAP.literal + ' ' + fin).replace(/\s+/g, ' ').trim(); CAP.parcial = par; const el = $q('#cap-lit'); if (el) el.textContent = (CAP.literal + ' ' + CAP.parcial).trim() || 'Escuchando…'; };
 r.onerror = ev => { CAP.srErr = ev.error; }; r.onend = () => { if (CAP.rec?.state === 'recording' && !CAP.srErr) try { r.start(); } catch (e) {} }; r.start(); CAP.sr = r; } catch (e) { CAP.sr = null; } }
function detenerGrabacion() { try { CAP.sr?.stop(); } catch (e) {} if (CAP.rec?.state !== 'inactive') CAP.rec.stop(); }
function pausaGrabacion() { if (!CAP.rec) return; if (CAP.rec.state === 'recording' && CAP.rec.pause) { CAP.rec.pause(); CAP.p0 = Date.now(); } else if (CAP.rec.state === 'paused') { CAP.rec.resume(); CAP.pausado += Date.now() - CAP.p0; } pintarCap(); }
async function sacarFoto() { const v = $q('#cap-v'); if (!v?.videoWidth) return; const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)); if (!b) return; CAP.fotos.push({b, u: URL.createObjectURL(b), ok: true}); const fl = $q('#cap-flash'); if (fl) { fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); } pintarCapFotos(); }
function pintarCapFotos() { const el = $q('#cap-fl'), H = CAP.hechas || [], P = CAP.fotos.filter(f => f.ok).length;
 if (el) el.innerHTML = (H.length ? `<div class="cap-fg"><span class="cs-k">Guardadas (${H.length})</span><div class="cap-fr">${H.map((x, i) => `<div class="cap-ft hecha" style="background-image:url('${x.u}')"><span>✓</span><button type="button" class="cap-x" data-cs="capquitar" data-i="${i}" aria-label="Borrar la foto guardada ${i + 1}">✕</button></div>`).join('')}</div></div>` : '')
  + (CAP.fotos.length ? `<div class="cap-fg"><span class="cs-k">Sin guardar · tocá una para descartarla o recuperarla</span><div class="cap-fr">${CAP.fotos.map((f, i) => `<button type="button" class="cap-ft ${f.ok ? '' : 'off'}" data-cs="capfoto" data-i="${i}" aria-pressed="${f.ok}" aria-label="Foto ${i + 1}: ${f.ok ? 'se guarda' : 'descartada'}" style="background-image:url('${f.u}')"><span>${f.ok ? '✓' : '✕ descartada'}</span></button>`).join('')}</div></div>` : '');
 const n = $q('#cap-fn'), ok = $q('#cap-ok'), un = $q('#cap-un'); if (n) n.textContent = P ? `Guardar ${P} foto${P === 1 ? '' : 's'}` : H.length ? 'Listo' : 'Guardar'; if (ok) ok.dataset.cs = !P && H.length ? 'capcerrar' : 'capok'; if (un) un.hidden = !CAP.fotos.length; }
const nomASCII = n => String(n || 'archivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\-]+/g, '_');
async function guardarEnDispositivo(blob, nombre) { nombre = nomASCII(nombre); const file = new File([blob], nombre, {type: blob.type});
 try { if (navigator.canShare?.({files: [file]})) { await navigator.share({files: [file], title: nombre}); return 'Se abrió el menú para guardar o compartir.'; } } catch (e) { if (e?.name === 'AbortError') return 'No se guardó en el dispositivo.'; }
 let dl = null; try { dl = window.claude?.use ? await window.claude.use('downloads') : null; } catch (e) {} if (dl) { try { await dl.save({filename: nombre, data: blob}); return 'Guardado en el dispositivo.'; } catch (e) { return 'No se guardó en el dispositivo.'; } }
 const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); return 'Descarga iniciada.'; }
const stamp = () => new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1_');
async function confirmarCaptura() { const m = CAP.modo;
 if (m === 'foto') { const L = CAP.fotos.filter(f => f.ok); if (!L.length) { aviso('Tomá al menos una foto o marcá alguna para guardar.'); return; } CAP.est = 'guardando'; pintarCap(); let n = 0; for (const [i, f] of L.entries()) { const it = await guardarEnMesa(new File([f.b], `foto_${stamp()}_${i + 1}.jpg`, {type: 'image/jpeg'}), 'foto', {origen: 'grabado'}); if (it.estado !== 'error') { n++; CAP.hechas.push({id: it.id, u: f.u}); } } CAP.fotos.forEach(f => { if (!CAP.hechas.some(x => x.u === f.u)) URL.revokeObjectURL(f.u); }); CAP.fotos = []; CAP.est = 'listo'; CAP.msg = `${n} foto${n === 1 ? '' : 's'} guardada${n === 1 ? '' : 's'}. Abajo las ves: tocá la ✕ de una para borrarla, o seguí sacando.`; pintarCap(); return; }
 if (!CAP.blob) return; const lit = ($q('#cap-litx')?.value ?? CAP.literal ?? '').trim(); CAP.literal = lit; CAP.est = 'guardando'; pintarCap(); const ext = extDe(CAP.blob.type), nombre = `${m === 'video' ? 'video' : m === 'narr' ? 'narracion' : 'idea'}_${stamp()}.${ext}`;
 const file = new File([CAP.blob], nombre, {type: CAP.blob.type});
 const v = $q('#cap-v'), it = await guardarEnMesa(file, m === 'video' ? 'video' : m, {origen: 'grabado', dur: CAP.dur, w: v?.videoWidth, h: v?.videoHeight, campos: m === 'video' ? {} : {literal: lit, interp: lit ? interpretarOrden(lit) : null}});
 if (it.estado === 'error') { CAP.est = 'error'; CAP.msg = it.err; pintarCap(); return; }
 if (m === 'idea' && lit) { const ta = $q('#cs-idea'); const prev = (ta?.value || UI.ar.idea || '').trim(); UI.ar.idea = (prev ? prev + '\n' : '') + lit; if (ta) ta.value = UI.ar.idea; ideaGuardar(UI.ar.idea); UI.ar.ordenes = interpretarOrden(UI.ar.idea); pintarOrdenes(); }
 if (m === 'narr') { ST.bib.forEach(b => { if (b.tipo === 'narr' && b !== it) b.tipo = 'audio'; }); guardarYa(); pintarMesa(); }
 CAP.msg = m === 'video' ? 'Video guardado en el proyecto. Podés grabar otro.' : m === 'narr' ? 'Narración guardada: va a sonar en el video.' : (lit ? 'Idea guardada con su transcripción.' : 'Idea guardada. Abajo podés escribir o dictar lo que dijiste.'); if (ALM.modo === 'memoria') CAP.msg += ' (solo mientras esta pestaña esté abierta)'; CAP.ult = it; if (CAP.ultUrl) URL.revokeObjectURL(CAP.ultUrl); CAP.ultUrl = CAP.blob ? URL.createObjectURL(CAP.blob) : null; CAP.est = m === 'video' ? 'listo' : 'hecho'; CAP.blob = null; pintarCap(); }
function cuerpoCap() { const m = CAP.modo, vid = m === 'video' || m === 'foto', E = CAP.est;
 const st = E === 'grabando' ? `<span class="cap-rec" role="status"><i></i>${CAP.rec?.state === 'paused' ? 'En pausa' : 'Grabando'} <b id="cap-t">0:00</b></span>` : E === 'guardando' ? '<span class="cap-st" role="status">Guardando…</span>' : CAP.msg ? `<span class="cap-st ${E === 'error' ? 'err' : 'ok'}" role="status">${h(CAP.msg)}</span>` : '';
 if (E === 'sinapi' || E === 'error') return `${st}<p class="cs-alert ${E === 'error' ? 'err' : 'warn'}">${E === 'sinapi' ? 'Este navegador no permite grabar desde la página.' : ''}</p>${enVisor ? `<p>Para grabar con cámara y micrófono, abrí AnalyticData en Safari o Chrome: <a href="${WEB_HTTPS}" target="_blank" rel="noopener">${WEB_HTTPS.replace('https://', '')}</a></p>` : ''}
  ${m === 'video' || m === 'foto' ? `<p>Mientras tanto podés usar la cámara del teléfono:</p><label class="cs-btn pri">${I(m === 'video' ? 'film' : 'cam', 16)} Abrir la cámara del teléfono<input type="file" accept="${m === 'video' ? 'video/*' : 'image/*'}" capture="environment" ${m === 'foto' ? 'multiple' : ''} data-cs="capnativo" hidden></label>` : `<p>Mientras tanto podés subir un audio grabado con la app de notas de voz del teléfono:</p><label class="cs-btn pri">${I('mic', 16)} Elegir un audio<input type="file" accept="audio/*,.m4a,.mp3,.wav" data-cs="capnativo" hidden></label>`}`;
 const pista = m === 'idea' ? 'Decí qué querés crear, como si le mandaras un audio a alguien. Ej.: “Uní estos videos, usá mi voz como narración y prepará un Short vertical de 30 segundos”.' : m === 'narr' ? 'Grabá tu voz real: es la que va a sonar en el video. No se reemplaza por una voz artificial.' : '';
 const prev = E === 'hecho' ? `<div class="cap-hecho">${I('check', 40)}<b>${m === 'video' ? 'Video guardado' : m === 'foto' ? 'Fotos guardadas' : m === 'narr' ? 'Narración guardada' : 'Idea guardada'}</b><span>${h(CAP.ult?.nombre || '')}${CAP.ult?.dur ? ' · ' + Math.round(CAP.ult.dur) + ' s' : ''}</span><span class="cs-nota">Lo encontrás en «Tus materiales». Tocá Listo para seguir o grabá otra toma.</span></div>` : vid ? `<div class="cap-vw"><video id="cap-v" playsinline muted autoplay ${E === 'revisar' ? 'hidden' : ''}></video>${E === 'revisar' && m === 'video' ? `<video id="cap-r" src="${CAP.url}#t=0.1" playsinline controls preload="metadata"></video>` : ''}<i id="cap-flash"></i></div>` : `<div class="cap-au">${E === 'revisar' ? `<audio src="${CAP.url}" controls></audio>` : `<div class="cap-mic ${E === 'grabando' ? 'on' : ''}">${I('mic', 40)}</div>`}</div>`;
 const lit = (m === 'idea' || m === 'narr') ? (E === 'grabando' ? `<p class="cap-lit" id="cap-lit" aria-live="polite">${(window.SpeechRecognition || window.webkitSpeechRecognition) ? 'Escuchando…' : 'Este navegador no transcribe en vivo: al terminar podés transcribir en el teléfono.'}</p>` : E === 'revisar' ? `<label class="cs-lab">Transcripción literal (podés corregirla)<textarea id="cap-litx" rows="4" placeholder="${CAP.srErr ? 'La transcripción en vivo no funcionó. Tocá “Transcribir en el teléfono”.' : 'Sin transcripción todavía.'}">${h(CAP.literal)}</textarea></label><div class="cs-row"><button type="button" class="cs-btn sm" data-cs="capwhisper">${I('spark', 14)} Transcribir en el teléfono (Whisper)</button></div><p class="cs-nota" id="cap-wst"></p>` : '') : '';
 const ctr = E === 'grabando' ? `<button type="button" class="cap-b stop" data-cs="capstop" aria-label="Detener">■</button>${CAP.rec?.pause && m !== 'video' ? `<button type="button" class="cs-btn sm" data-cs="cappausa">${CAP.rec.state === 'paused' ? 'Continuar' : 'Pausa'}</button>` : ''}`
  : E === 'revisar' ? `<button type="button" class="cs-btn pri" data-cs="capok">${I('check', 16)} Guardar</button><button type="button" class="cs-btn" data-cs="capdesc">Descartar</button>${m === 'video' ? `<button type="button" class="cs-btn ghost" data-cs="capdisp">${I('down', 16)} Guardar en el teléfono</button>` : ''}`
  : E === 'listo' ? (m === 'foto' ? `<button type="button" class="cap-b" data-cs="capfoto1" aria-label="Sacar foto"></button><button type="button" class="cs-btn pri" data-cs="capok" id="cap-ok">${I('check', 16)} <span id="cap-fn">Guardar</span></button><button type="button" class="cs-btn sm" data-cs="capdeshacer" id="cap-un" hidden>${I('back', 14)} Deshacer última</button>` : `<button type="button" class="cap-b rec" data-cs="caprec" aria-label="Empezar a grabar"></button>`) + (vid ? `<button type="button" class="cs-btn sm" data-cs="capgirar">${I('cam', 14)} Girar cámara</button>` : '')
  : E === 'hecho' ? `<button type="button" class="cs-btn pri" data-cs="capcerrar">Listo</button><button type="button" class="cs-btn" data-cs="capotra">Grabar otra</button>` : E === 'pidiendo' ? '<span class="cs-nota">Pidiendo permiso…</span>' : '';
 return `${st}${ALM.modo === 'memoria' ? '<p class="cs-alert warn">Navegación privada: lo que grabes queda disponible solo mientras esta pestaña esté abierta. Descargá el video antes de cerrarla.</p>' : ''}${pista ? `<p class="cs-nota">${pista}</p>` : ''}${(m === 'narr' || m === 'idea') && E !== 'grabando' && typeof chipsTono === 'function' ? chipsTono() : ''}${prev}${m === 'foto' ? '<div class="cap-fl" id="cap-fl"></div>' : ''}${lit}<div class="cap-ctr">${ctr}</div>`; }
function pintarCap() { let w = $q('#cs-cap'); if (!CAP.modo) { w?.remove(); return; } const host = $q('.cs') || document.body;
 if (!w) { w = document.createElement('div'); w.id = 'cs-cap'; w.className = 'cap'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); host.appendChild(w); document.body.classList.add('cap-on'); }
 const keepV = $q('#cap-v'); w.innerHTML = `<div class="cap-h"><b>${CAP_T[CAP.modo]}</b><button type="button" class="cs-ib" data-cs="capcerrar" aria-label="Cerrar">${I('x', 18)}</button></div><div class="cap-b0">${cuerpoCap()}</div>`;
 const v = $q('#cap-v'); if (v && CAP.stream && CAP.stream.getVideoTracks().length) { v.srcObject = CAP.stream; v.play().catch(() => {}); } if (CAP.modo === 'foto') pintarCapFotos(); }

/* ---------- transcripción local gratuita con Whisper (transformers.js, se descarga una vez; no sale el audio del teléfono) ---------- */
const WH = {p: null, st: 'idle'};
async function whisper(blob, onEst) { if (!WH.p) { onEst('Descargando el modelo de transcripción (unos 80 MB, una sola vez)…'); WH.p = import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2').then(T => T.pipeline('automatic-speech-recognition', 'onnx-community/whisper-base', {dtype: 'q8', device: 'wasm', progress_callback: x => { if (x.status === 'progress' && x.total) onEst(`Descargando el modelo… ${Math.round(x.loaded / x.total * 100)} %`); }})).catch(e => { WH.p = null; throw e; }); }
 const asr = await WH.p; onEst('Transcribiendo en el teléfono…'); const ab = await blob.arrayBuffer(), ac = new (window.AudioContext || window.webkitAudioContext)(), buf = await ac.decodeAudioData(ab); ac.close();
 const off = new OfflineAudioContext(1, Math.ceil(buf.duration * 16000), 16000), src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start(); const r = await off.startRendering();
 const out = await asr(r.getChannelData(0), {language: 'spanish', task: 'transcribe', chunk_length_s: 30, stride_length_s: 5}); return (out?.text || '').trim(); }

/* ---------- interpretación de órdenes (por reglas, visible y editable; no agrega afirmaciones) ---------- */
function interpretarOrden(txt) { const n = NORM(txt || ''), O = [], Q = [], add = (k, t) => { if (!O.some(o => o.k === k)) O.push({k, t, ok: true}); };
 const NUMW = s => +s || NUMTXT[s] || null, dur = [...n.matchAll(/(\d+|un|una|dos|tres|cuatro|cinco|diez|quince|veinte|treinta|cuarenta|sesenta|noventa)\s*(segundos?|seg|s\b|minutos?|min)/g)].map(m => (NUMW(m[1]) || 1) * (/^m/.test(m[2]) ? 60 : 1));
 if (/uni|junta|unifica|une /.test(n) && /video|clip|archivo/.test(n)) add('unir', 'Unir los videos en una sola producción');
 if (/(mi|con mi) voz|narracion|que se escuche mi/.test(n)) add('narr', 'Usar tu voz grabada como narración');
 if (/foto|imagen|imagenes/.test(n) && /(incorpora|agrega|suma|usa|pone)/.test(n)) add('fotos', 'Incorporar tus fotos');
 if (/solo|unicamente|nada mas que/.test(n) && /(imagen|foto|archivo|video)/.test(n)) add('solo', 'Usar únicamente los archivos que adjuntaste');
 if (/repetid|repetitiv|duplicad/.test(n)) add('dup', 'Quitar fotos y videos repetidos');
 const mi = n.match(/intro(duccion)?[^.]*?(\d+|diez|cinco|quince)\s*(segundos?|s\b)/); if (/intro(duccion)?/.test(n)) add('intro', `Crear una introducción${mi ? ' de ' + (NUMW(mi[2]) || mi[2]) + ' s' : ''}`);
 if (/vertical|short|reel|tiktok|9\s*:\s*16/.test(n)) add('vert', 'Formato vertical 9:16 (Shorts, Reels, TikTok)'); else if (/horizontal|16\s*:\s*9/.test(n)) add('hor', 'Formato horizontal 16:9');
 if (/historia|contar|cronolog|orden/.test(n)) add('crono', 'Ordenar los archivos para contar la historia en el orden en que pasó');
 if (/estadistic|datos del partido|numeros/.test(n)) { add('stats', 'Sumar estadísticas del partido'); Q.push('¿De qué partido? Elegilo en "Fútbol por etapas" o en el editor.'); }
 if (/reconstruccion|tactic|pizarra|3d/.test(n)) add('3d', 'Agregar una reconstrucción táctica en 3D (rotulada como ilustrativa)');
 if (/no (modifiques|cambies|toques) mis palabras|literal/.test(n)) add('lit', 'Respetar tus palabras tal cual');
 const ud = [...new Set(dur)]; if (ud.length >= 2 && /version|otra/.test(n)) add('vers', `Preparar ${ud.length} versiones: ${ud.map(d => mmss0(d)).join(' y ')}`); else if (ud.length === 1) add('dur', `Duración de ${mmss0(ud[0])}`);
 { const tv = typeof tonoDeTexto === 'function' ? tonoDeTexto(txt) : null; if (tv) add('tono', `Tono de voz: ${tonoVozDe(tv)[1]}`); }
 if (!O.length && n.trim()) Q.push('No encontré una orden de producción concreta. ¿Querés unir videos, sumar fotos, usar tu voz, elegir el formato o la duración?');
 return {O, Q, dur: ud}; }
function htmlOrdenes() { const R = UI.ar.ordenes; if (!R || (!R.O.length && !R.Q.length)) return '';
 return `<div class="ord"><span class="cs-k">Lo que entendí (interpretación por reglas, no IA generativa)</span><p class="cs-nota">Tu texto literal queda igual arriba. Destildá lo que no quieras.</p><ul>${R.O.map((o, i) => `<li><label class="cs-chk"><input type="checkbox" data-cs="ordok" data-i="${i}" ${o.ok ? 'checked' : ''}> ${h(o.t)}</label></li>`).join('')}</ul>${R.Q.map(q => `<p class="cs-alert warn">${h(q)}</p>`).join('')}</div>`; }
function pintarOrdenes() { const el = $q('#cs-ord'); if (el) el.innerHTML = htmlOrdenes(); }

/* ---------- armar el proyecto desde la mesa de trabajo (materiales ya guardados) ---------- */
async function armarDesdeMesa() { const ta = $q('#cs-idea'), idea = ((ta?.value) || UI.ar.idea || '').trim(), R = UI.ar.ordenes = interpretarOrden(idea), on = k => R.O.some(o => o.k === k && o.ok);
 let L = ST.bib.filter(b => b.estado === 'ok' || (b.estado === 'repetida' && !on('dup'))); const med = L.filter(b => b.tipo === 'foto' || b.tipo === 'video'), narr = L.find(b => b.tipo === 'narr') || (on('narr') ? L.find(b => b.tipo === 'audio' || b.tipo === 'idea') : null);
 if (!idea && !med.length && !narr) { aviso('Contanos tu idea o sumá fotos, videos o tu voz.'); ta?.focus(); return; }
 if (on('crono') || UI.ar.orden === 'crono') med.sort((a, b) => String(a.f).localeCompare(String(b.f))); if (UI.ar.orden === 'dina') med.sort((a, b) => (b.tipo === 'video') - (a.tipo === 'video'));
 const textos = L.filter(b => b.tipo === 'texto' && b.texto).map(b => b.texto.trim()).join('\n'), base = [idea, textos].filter(Boolean).join('\n');
 const oraciones = base.split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(Boolean), tit = R.O.some(o => o.ok) && oraciones[0] && idea.startsWith(oraciones[0]) ? `Mi video ${new Date().toLocaleDateString('es-AR', {day: 'numeric', month: 'short'})}` : ((oraciones[0] || 'Mi video').replace(/^(quiero|me gustaría|necesito)\s+(crear|hacer|armar)\s+(un|una)?\s*/i, '').replace(/[.!?…]+$/, '').slice(0, 70)) || 'Mi video';
 const dursPedidas = R.dur.length ? R.dur : [null], hechos = [];
 for (const objD of (on('vers') ? dursPedidas : [dursPedidas[0]])) {
  const p = nuevoProyecto({nombre: tit.charAt(0).toUpperCase() + tit.slice(1) + (on('vers') && objD ? ` (${mmss0(objD)})` : ''), partido: null, plantilla: 'blanco', formato: on('hor') ? '16:9' : '9:16', tono: (() => { const tv = tonoDeTexto(idea); if (tv) ST.tonoVoz = tv; return tonoVozDe(ST.tonoVoz)[3]; })()}), E = [escena('portada')]; p.tonoVoz = ST.tonoVoz;
  if (on('intro')) { const x = escena('intro'); E.push(x); }
  med.forEach(b => { const e = escena(b.tipo); if (b.tipo === 'foto') { e.foto = b.meta; e.titulo = ''; } else { e.vid = Object.assign({}, b.meta); e.trazos = []; e.titulo = ''; e.dur = clamp(Math.round(Math.min(b.meta.dur, 15) * 2) / 2, 2, 60); } E.push(e); });
  if (on('3d')) { const z = escena('pizarra'); z.vista3d = true; z.cam = 'orbita'; z.titulo = 'La jugada en 3D'; E.push(z); }
  const resto = oraciones.slice(1), nTxt = Math.max(0, Math.min(3, resto.length - med.length)); for (let i = 0; i < nTxt; i++) E.push(escena('texto')); E.push(escena('cierre')); p.escenas = E;
  if (base) { p.guion = base; repartirGuion(p, true); } p.escenas.forEach(e => { if (e.tipo !== 'video') e.dur = clamp(Math.round((durLectura(e.texto || '') + 2) * 2) / 2, 3, 20); if (e.tipo === 'portada') e.titulo = p.nombre; });
  if (narr) { const b = await blobDe(narr); if (b) await importarAudio(p, new File([b], narr.nombre, {type: narr.mime || b.type})); }
  const obj = objD || (p.narr ? Math.ceil(p.narr.dur) + 2 : null); if (obj) { const tt = total(p), f = clamp(obj, 15, 600) / tt; p.escenas.forEach(e => { e.dur = clamp(Math.round(e.dur * f * 2) / 2, 2, 60); }); }
  p.biblioteca = L.map(b => ({id: b.id, tipo: b.tipo, nombre: b.nombre, size: b.size, dur: b.dur || null, key: b.meta?.key || null, f: b.f, origen: b.origen, literal: b.literal || null})); p.instrucciones = {literal: idea, interpretacion: R.O.filter(o => o.ok).map(o => o.t), aclaraciones: R.Q};
  origenDe(p); guardarVersion(p, 'Armado desde tus materiales'); hechos.push(p); }
 ST.bib = []; UI.ar.idea = ''; ideaGuardar(''); UI.ar.ordenes = null; guardarYa(); ST.actual = hechos[0].id; irEditor();
 setTimeout(() => aviso(`Borrador listo${hechos.length > 1 ? ` (${hechos.length} versiones en Mis proyectos)` : ''}. Tocá Reproducir para ver la vista previa y Exportar para generar el video.`), 300); }

/* ---------- narración: guardar versiones anteriores al reemplazar ---------- */
const impAudio0 = importarAudio;
importarAudio = async (p, file) => { if (p?.narr) { try { const old = await idbGet(p.id); if (old) { const k = 'n_' + uid(); await idbPut(k, old); (p.narrHist ||= []).unshift({key: k, nombre: p.narr.nombre, dur: p.narr.dur, f: new Date().toISOString()}); p.narrHist.length = Math.min(p.narrHist.length, 8); } } catch (e) {} } return impAudio0(p, file); };
function wavDe(buf, ini, fin) { const sr = buf.sampleRate, nc = Math.min(2, buf.numberOfChannels), a = Math.floor(ini * sr), b = Math.max(a + 1, Math.floor(fin * sr)), n = b - a, dv = new DataView(new ArrayBuffer(44 + n * nc * 2)), W = (o, t) => { for (let i = 0; i < t.length; i++) dv.setUint8(o + i, t.charCodeAt(i)); };
 W(0, 'RIFF'); dv.setUint32(4, 36 + n * nc * 2, true); W(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, nc, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * nc * 2, true); dv.setUint16(32, nc * 2, true); dv.setUint16(34, 16, true); W(36, 'data'); dv.setUint32(40, n * nc * 2, true);
 const C = Array.from({length: nc}, (_, c) => buf.getChannelData(c)); let o = 44; for (let i = a; i < b; i++) for (let c = 0; c < nc; c++) { const v = Math.max(-1, Math.min(1, C[c][i] || 0)); dv.setInt16(o, v < 0 ? v * 32768 : v * 32767, true); o += 2; } return new Blob([dv], {type: 'audio/wav'}); }
async function recortarNarr(p, qi, qf) { const a = await audioDe(p); if (!a?.buf) { aviso('No se encontró el audio de la narración en este dispositivo.'); return; } const D = a.buf.duration; qi = Math.max(0, +qi || 0); qf = Math.max(0, +qf || 0);
 if (!qi && !qf) { aviso('Indicá cuántos segundos querés quitar del inicio o del final.'); return; } if (D - qi - qf < 1) { aviso(`La narración dura ${D.toFixed(1)} s: tiene que quedar al menos 1 segundo.`); return; }
 const vol = p.narr.vol, base = (p.narr.nombre || 'narracion').replace(/\.[a-z0-9]+$/i, '').replace(/_recorte\d*$/, ''); await importarAudio(p, new File([wavDe(a.buf, qi, D - qf)], `${base}_recorte.wav`, {type: 'audio/wav'})); if (p.narr && vol != null) { p.narr.vol = vol; guardarYa(); }
 aviso(`Narración recortada: ${(D - qi - qf).toFixed(1)} s. La versión anterior quedó guardada abajo.`); }
function narrVersiones() { const p = proy(), host = $q('[data-cs="ajustar"]')?.closest('.ed-p, section, div'); if (!p || !host || !p.narr || host.querySelector('.narr-h')) return;
 const d = document.createElement('div'); d.className = 'narr-h'; d.innerHTML = `<span class="cs-k">Recortar tu narración</span><div class="cs-row narr-cut"><label class="cs-lab">Quitar del inicio (s)<input type="number" id="cs-ncut-i" min="0" step="0.1" value="0" inputmode="decimal"></label><label class="cs-lab">Quitar del final (s)<input type="number" id="cs-ncut-f" min="0" step="0.1" value="0" inputmode="decimal"></label><button type="button" class="cs-btn sm" data-cs="narrcut">Recortar</button></div><p class="cs-nota">Tu voz no se modifica: solo se quitan segundos. La versión anterior queda guardada para volver atrás.</p>` + (p.narrHist?.length ? `<span class="cs-k">Versiones anteriores de la narración</span>` : '') + `${(p.narrHist || []).map((x, i) => `<div class="cs-row"><span class="cs-nota">${h(x.nombre)} · ${mmss(x.dur)}</span><button type="button" class="cs-btn sm" data-cs="narrrest" data-i="${i}">Volver a esta</button></div>`).join('')}`; host.appendChild(d); }

/* ---------- eventos ---------- */
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b || b.disabled) return; const a = b.dataset.cs; if (!b.closest('.cs') && !b.closest('#cs-cap')) return;
 if (a === 'cap') { abrirCaptura(b.dataset.m); return; }
 if (a === 'capcerrar') { cerrarCaptura(); pintarMesa(); return; }
 if (a === 'caprec') { iniciarGrabacion(); return; }
 if (a === 'capstop') { detenerGrabacion(); return; }
 if (a === 'cappausa') { pausaGrabacion(); return; }
 if (a === 'capfoto1') { sacarFoto(); return; }
 if (a === 'capfoto') { const f = CAP.fotos[+b.dataset.i]; if (f) { f.ok = !f.ok; pintarCapFotos(); } return; }
 if (a === 'capgirar') { CAP.facing = CAP.facing === 'environment' ? 'user' : 'environment'; pararStream(); abrirCaptura(CAP.modo); return; }
 if (a === 'capok') { confirmarCaptura(); return; }
 if (a === 'capdesc') { CAP.blob = null; CAP.literal = ''; if (CAP.modo === 'video') { CAP.est = 'listo'; pintarCap(); } else abrirCaptura(CAP.modo); return; }
 if (a === 'capotra') { abrirCaptura(CAP.modo); return; }
 if (a === 'capdisp') { if (CAP.blob) aviso(await guardarEnDispositivo(CAP.blob, `video_${stamp()}.${extDe(CAP.blob.type)}`)); return; }
 if (a === 'capwhisper') { const blob = CAP.blob; if (!blob) return; const st = $q('#cap-wst'); try { const t = await whisper(blob, m => { if (st) st.textContent = m; }); const ta = $q('#cap-litx'); if (ta) ta.value = t; CAP.literal = t; if (st) st.textContent = t ? 'Transcripción lista. Revisala y corregila si hace falta.' : 'No se reconoció voz en el audio.'; } catch (e) { if (st) st.textContent = 'No se pudo transcribir en este dispositivo (sin conexión para bajar el modelo o poca memoria). El audio queda guardado para reintentar.'; } return; }
 if (a === 'mesaq') { quitarDeMesa(b.dataset.id); return; }
 if (a === 'mesaup') { const i = +b.dataset.i; if (i > 0) { [ST.bib[i - 1], ST.bib[i]] = [ST.bib[i], ST.bib[i - 1]]; guardarYa(); pintarMesa(); } return; }
 if (a === 'mesanarr') { ST.bib.forEach(x => { if (x.tipo === 'narr') x.tipo = 'audio'; }); const it = ST.bib.find(x => x.id === b.dataset.id); if (it) it.tipo = 'narr'; guardarYa(); pintarMesa(); aviso('Ese audio va a ser la narración del video.'); return; }
 if (a === 'mesaplay') { const it = ST.bib.find(x => x.id === b.dataset.id), bl = await blobDe(it); if (bl) { const au = new Audio(URL.createObjectURL(bl)); au.play().catch(() => aviso('No se pudo reproducir.')); } return; }
 if (a === 'ordok') { const o = UI.ar.ordenes?.O[+b.dataset.i]; if (o) o.ok = b.checked; return; }
 if (a === 'arcomenzar2') { armarDesdeMesa(); return; }
 if (a === 'narrcut') { const p = proy(); if (!p?.narr) return; b.disabled = true; await recortarNarr(p, $q('#cs-ncut-i')?.value, $q('#cs-ncut-f')?.value); b.disabled = false; return; }
 if (a === 'narrrest') { const p = proy(), x = p?.narrHist?.[+b.dataset.i]; if (!x) return; const bl = await idbGet(x.key); if (!bl) { aviso('Esa versión ya no está en este dispositivo.'); return; } p.narrHist.splice(+b.dataset.i, 1); const vol = p.narr?.vol; await importarAudio(p, new File([bl], x.nombre, {type: bl.type})); if (p.narr && vol != null) { p.narr.vol = vol; guardarYa(); } return; }
});
document.addEventListener('change', async ev => { const t = ev.target, d = t.dataset || {}; if (!t.closest?.('.cs') && !t.closest?.('#cs-cap')) return;
 if (d.cs === 'adj' || d.cs === 'capnativo') { const L = [...(t.files || [])]; t.value = ''; if (!L.length) return; if (!UI.ar.der && d.cs === 'adj') { aviso('Primero marcá la casilla de derechos.'); return; } const m = CAP.modo, tp = d.cs === 'capnativo' ? (m === 'video' ? 'video' : m === 'foto' ? 'foto' : m === 'narr' ? 'narr' : m === 'idea' ? 'idea' : null) : null;
  let ult = null, nerr = 0; for (const f of L.slice(0, 30)) { const it = await guardarEnMesa(f, tp || tipoArchivo(f), {origen: d.cs === 'capnativo' ? 'grabado' : 'adjunto'}); if (it.estado === 'error') { nerr++; CAP.msg = it.err; } else ult = it; } if (d.cs === 'capnativo') { if (!ult) { CAP.est = 'error'; } else { CAP.msg = (ALM.modo === 'memoria' ? 'Guardado mientras esta pestaña esté abierta.' : 'Guardado en tus materiales.') + (nerr ? ` (${nerr} no se pudieron guardar)` : ''); CAP.est = 'hecho'; CAP.ult = ult; if (CAP.ultUrl) URL.revokeObjectURL(CAP.ultUrl); CAP.ultUrl = URL.createObjectURL(L[L.length - 1]); } pintarCap(); } return; }
});
const IDEA_K = 'ad-cs-idea'; const ideaGuardar = v => { try { v ? localStorage.setItem(IDEA_K, v) : localStorage.removeItem(IDEA_K); } catch (e) {} };
try { if (!UI.ar.idea) { UI.ar.idea = localStorage.getItem(IDEA_K) || ''; if (UI.ar.idea) UI.ar.ordenes = interpretarOrden(UI.ar.idea); } } catch (e) {}
document.addEventListener('input', ev => { if (ev.target.id === 'cs-idea') { UI.ar.idea = ev.target.value; ideaGuardar(ev.target.value); clearTimeout(UI.ordT); UI.ordT = setTimeout(() => { UI.ar.ordenes = interpretarOrden(ev.target.value); pintarOrdenes(); }, 500); } });

/* ---------- inicio compacto ---------- */
const ACC2 = [['foto', 'cam', 'Tomar fotos', 'cap'], ['video', 'film', 'Grabar video', 'cap'], ['adj', 'clip', 'Adjuntar archivos', 'adj'], ['idea', 'mic', 'Grabar mi idea', 'cap'], ['narr', 'mic', 'Grabar narración', 'cap'], ['an', 'lupa', 'Analizar un video', 'an']];
function bloqueArranque2() { const ok = !!UI.ar.der;
 return `<section class="ar2" aria-labelledby="ar-t"><div class="ar2-h"><h1 id="ar-t">¿Qué querés crear hoy?</h1><div class="ar2-pf">${selPerfil()}</div></div>
 <div class="ar2-in"><label class="cs-sr" for="cs-idea">Tu idea o instrucción</label><textarea id="cs-idea" rows="3" placeholder="Escribí o grabá tu idea. Ej.: Uní mis videos, usá mi voz como narración y prepará un Short de 30 segundos.">${h(UI.ar.idea || '')}</textarea><button type="button" class="ar2-mic" data-cs="cap" data-m="idea" aria-label="Grabar mi idea con la voz">${I('mic', 20)}</button></div>
 <div id="cs-ord">${htmlOrdenes()}</div>
 <label class="cs-chk ar-der"><input type="checkbox" id="cs-arder" ${ok ? 'checked' : ''}> Lo que sume es mío o tengo permiso para usarlo</label>
 <div class="ar2-g">${ACC2.map(([k, ic, t, ty]) => ty === 'cap' ? `<button type="button" class="ar2-b" data-cs="cap" data-m="${k}">${I(ic, 20)}<span>${t}</span></button>` : ty === 'adj' ? `<label class="ar2-b">${I(ic, 20)}<span>${t}</span><input type="file" multiple accept="image/*,video/*,audio/*,.heic,.heif,.mov,.m4a,.mp3,.wav,.pdf,.txt,.md,application/pdf,text/plain" data-cs="adj" hidden></label>` : `<a class="ar2-b" href="#creator-analizar">${I(ic, 20)}<span>${t}</span></a>`).join('')}</div>
 <div class="ar2-mesa"><div class="ar2-mh"><b>Tus materiales (<span id="cs-mesan">${ST.bib.filter(b => b.estado !== 'error').length}</span>)</b><div class="ar-ord" role="group" aria-label="Orden">${ORDENES.map(([k, t, d]) => `<button type="button" data-cs="arorden" data-k="${k}" aria-pressed="${(UI.ar.orden || 'crono') === k}" title="${d}">${t}</button>`).join('')}</div></div><div id="cs-mesa">${htmlMesa()}</div></div>
 <p class="cs-alert warn ar-tv">${h(AVISO_TV)}</p>
 <div class="ar2-go"><button type="button" class="cs-btn pri" data-cs="arcomenzar2">${I('play', 16)} Armar mi video</button>${ST.proyectos.length ? `<button type="button" class="cs-btn" data-cs="arseguir">${I('folder', 15)} Continuar editando</button>` : ''}<button type="button" class="cs-btn ghost" data-cs="arcero">${I('plus', 15)} Desde cero</button><a class="cs-btn ghost" href="#creator-analisis">${I('ball', 15)} Análisis de fútbol</a></div>
 ${enVisor ? `<p class="cs-nota ar2-vis">Dentro de la app de Claude la página no puede usar la cámara ni el micrófono: se abre la cámara del teléfono o elegís un archivo. Para grabar acá adentro, abrí <a href="${WEB_HTTPS}" target="_blank" rel="noopener">la versión web</a> en Safari.</p>` : ''}${notaMet()}</section>`; }

const css8 = document.createElement('style'); css8.textContent = `
.ar2{display:flex;flex-direction:column;gap:10px;min-width:0}.ar2-h{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}.ar2-h h1{margin:0;font-size:clamp(1.3rem,5vw,1.9rem);line-height:1.15}
.ar2-in{position:relative}.ar2-in textarea{width:100%;box-sizing:border-box;padding:12px 56px 12px 12px;border-radius:12px;font:inherit;min-height:84px;resize:vertical}.ar2-mic{position:absolute;right:8px;bottom:10px;width:44px;height:44px;border-radius:50%;border:0;background:#22C55E;color:#04110A;display:grid;place-items:center;cursor:pointer}
.ar2-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(min-width:620px){.ar2-g{grid-template-columns:repeat(3,minmax(0,1fr))}}
.ar2-b{display:flex;align-items:center;gap:8px;min-height:48px;padding:8px 10px;border-radius:12px;border:1px solid #2A3443;background:#111827;color:inherit;font-family:inherit;font-weight:600;font-size:.92rem;line-height:1.2;text-decoration:none;cursor:pointer;text-align:left}.ar2-b svg{flex:0 0 auto;color:#22C55E}.ar2-b span{min-width:0;overflow-wrap:anywhere}.ar2-b:hover{border-color:#22C55E}
.ar2-mesa{border:1px solid #2A3443;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px}.ar2-mh{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center}
.cs-hero .cs-btn,.ar2 .cs-btn{max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:left}.narr-h{display:flex;flex-direction:column;gap:6px;margin-top:8px}.narr-cut{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}.narr-cut .cs-lab{flex:1 1 120px;min-width:0}.narr-cut input{width:100%;box-sizing:border-box;min-height:40px}.ar2-go{display:flex;flex-wrap:wrap;gap:8px}.ar2-go .cs-btn{min-height:44px}
.mesa{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.mesa-i{display:flex;gap:8px;align-items:center;padding:6px;border-radius:10px;background:#0F172A;min-width:0}.mesa-error{outline:1px solid #EF4444}
.mesa-th{flex:0 0 auto;width:52px;height:52px;border-radius:8px;background:#1E293B center/cover no-repeat;display:grid;place-items:center;color:#94A3B8}.mesa-th.img svg{display:none}
.mesa-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}.mesa-tx b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.9rem}.mesa-tx small{font-size:.78rem;opacity:.9;overflow-wrap:anywhere}.mesa-lit{font-style:italic}
.mesa-ac{display:flex;gap:2px;flex:0 0 auto}.mesa-ac .cs-ib{min-width:36px;min-height:36px}
.ord{border-left:3px solid #38BDF8;padding:4px 10px;display:flex;flex-direction:column;gap:4px}.ord ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.cap{position:fixed;inset:0;z-index:1000;background:#05080F;color:#E6EAF0;display:flex;flex-direction:column;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);font:15px/1.45 Inter,system-ui,sans-serif}
.cap-h{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #1E293B}.cap-b0{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px;align-items:stretch}
.cap-vw{position:relative;border-radius:14px;overflow:hidden;background:#000;flex:1 1 auto;min-height:200px;max-height:62vh;display:grid}.cap-vw video{width:100%;height:100%;object-fit:contain;grid-area:1/1}#cap-flash{grid-area:1/1;background:#fff;opacity:0;pointer-events:none}#cap-flash.on{animation:capfl .25s}@keyframes capfl{0%{opacity:.8}100%{opacity:0}}
.cap-au{display:grid;place-items:center;min-height:140px}.cap-au audio{width:100%}.cap-mic{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;background:#1E293B;color:#22C55E}.cap-mic.on{animation:cappl 1.2s infinite;background:#3B0D0D;color:#F87171}@keyframes cappl{50%{transform:scale(1.08)}}
.cap-ctr{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center;padding:6px 0 10px}.cap-b{width:68px;height:68px;border-radius:50%;border:4px solid #fff;background:#fff;cursor:pointer}.cap-b.rec{background:#EF4444}.cap-b.stop{background:#EF4444;border-radius:16px;color:#fff;font-size:22px}
.cap-rec{display:inline-flex;gap:8px;align-items:center;color:#F87171;font-weight:700}.cap-rec i{width:10px;height:10px;border-radius:50%;background:#EF4444;animation:cappl 1s infinite}.cap-st{font-weight:600}.cap-st.ok{color:#22C55E}.cap-st.err{color:#F87171}
.cap-lit{min-height:3em;padding:8px;border-radius:10px;background:#0F172A}.cap-fl{display:grid;gap:8px}.cap-fg{display:grid;gap:4px}.cap-fr{display:flex;gap:10px;overflow-x:auto;padding:8px 8px 4px 0}.cap-ft.hecha{cursor:default}.cap-x{position:absolute;top:-6px;right:-6px;width:28px;height:28px;border-radius:50%;border:2px solid #0B0F17;background:#EF4444;color:#fff;font-size:14px;line-height:1;cursor:pointer;display:grid;place-items:center}.cap-ft{flex:0 0 auto;width:64px;height:64px;border-radius:8px;border:2px solid #22C55E;background:center/cover;position:relative;cursor:pointer}.cap-ft.off{border-color:#EF4444;opacity:.5}.cap-ft span{position:absolute;right:2px;bottom:2px;background:#000a;border-radius:4px;padding:0 4px;font-size:12px;color:#fff}
.cap textarea{width:100%;box-sizing:border-box;font:inherit;border-radius:10px;padding:8px}body.cap-on{overflow:hidden}
@media(max-width:820px){:is(div,main,section).cs .cs-main{padding-bottom:calc(96px + env(safe-area-inset-bottom))}}
.narr-h{display:flex;flex-direction:column;gap:4px;margin-top:8px}`; document.head.appendChild(css8);
if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Tomar fotos': 'Take photos', 'Recortar tu narración': 'Trim your narration', 'Quitar del inicio (s)': 'Remove from start (s)', 'Quitar del final (s)': 'Remove from end (s)', 'Recortar': 'Trim', 'Tu voz no se modifica: solo se quitan segundos. La versión anterior queda guardada para volver atrás.': 'Your voice is not altered: only seconds are removed. The previous version is kept so you can go back.', 'Versiones anteriores de la narración': 'Previous narration versions', 'Volver a esta': 'Restore this one', 'Grabar narración': 'Record narration', 'Analizar un video': 'Analyse a video', 'Armar mi video': 'Build my video', 'Continuar editando': 'Continue editing', 'Desde cero': 'From scratch', 'Análisis de fútbol': 'Football analysis', 'Guardar': 'Save', 'Descartar': 'Discard', 'Girar cámara': 'Flip camera', 'Guardar en el teléfono': 'Save to phone'});

/* ---------- v110: niveles de herramientas, ficha "¿para qué sirve?", guía desde cero, tono de voz, cuenta y administración ---------- */
/* Pedido de FAVIO 4-dic-2026 (docs/CREATOR_STUDIO_PEDIDO_NIVELES_2026-12-04.md) + informe X14. Los efectos son estimaciones propias rotuladas: nunca porcentajes medidos. */
const NIVELES = [['ini', 'Inicial', 'Grabar, sumar fotos, armar y descargar.'], ['bas', 'Básico', 'Duración, subtítulos, ordenar escenas y teleprompter.'], ['med', 'Medio', 'Guion por partes, tono, gráficos de datos y pizarras.'], ['ava', 'Avanzado', '3D, marca propia, asistente editorial y accesibilidad.']];
const NIV_N = {ini: 0, bas: 1, med: 2, ava: 3};
ST.nivel ||= 'ini'; ST.uso ||= {};
const nivelAct = () => NIV_N[ST.nivel] ?? 0;
const IMPACTO = {A: 'Alto', M: 'Medio', B: 'Bajo'};
/* [clave, nivel, selector, nombre, para qué sirve, beneficio, impacto estimado, cómo cambia el video] */
const HERR = [
 ['fmt', 'ini', '[data-cs="fmt"]', 'Formato (el recuadro del video)', 'Define la forma del video: vertical 9:16, horizontal 16:9 o cuadrado 1:1.', 'Tu video ocupa toda la pantalla en la red donde lo publicás, sin bandas negras.', 'A', 'Un video en el formato equivocado se ve chico o cortado. Elegí primero dónde lo vas a publicar (mirá la guía de formatos).'],
 ['play', 'ini', '[data-cs="play"]', 'Reproducir', 'Muestra el video tal como va a quedar, con tu voz y los textos.', 'Ves los errores antes de exportar.', 'M', 'Revisarlo una vez completo evita publicar textos cortados o escenas de más.'],
 ['exportar', 'ini', '[data-cs="exportar"]', 'Exportar video', 'Genera el archivo de video (MP4 cuando el navegador lo permite) para guardarlo en tu teléfono o computadora.', 'Te llevás un video listo para subir a cualquier red.', 'A', 'Sin exportar no hay video: es el paso final.'],
 ['audio', 'ini', '[data-cs="audio"]', 'Narración (tu voz)', 'Suma tu voz grabada al video. Las escenas se pueden ajustar a lo que dura.', 'Tu voz real genera confianza y explica lo que se ve.', 'A', 'Estimación propia: los videos con voz propia suelen retener mejor que los que solo tienen texto. Todavía no lo medimos con tus videos.'],
 ['paso', 'ini', '[data-cs="paso"]', 'Pasos del editor', 'Te muestra en qué paso estás: partido, guion, escenas, narración y exportar.', 'No te perdés: siempre sabés qué falta.', 'B', 'No cambia el video; te ordena el trabajo.'],
 ['tour', 'ini', '[data-cs="tour"]', 'Recorrido', 'Un paseo de 4 pasos por el editor.', 'Aprendés dónde está cada cosa en un minuto.', 'B', 'No cambia el video.'],
 ['add-ini', 'ini', '[data-cs="add"][data-t="portada"],[data-cs="add"][data-t="foto"],[data-cs="add"][data-t="video"],[data-cs="add"][data-t="texto"],[data-cs="add"][data-t="cierre"]', 'Escenas básicas', 'Portada (el título), fotos propias, video propio, idea destacada (una frase grande) y cierre.', 'Con estas cinco ya armás un video completo.', 'A', 'La portada decide si alguien se queda: un título claro en los primeros segundos ayuda (estimación).'],
 ['undo', 'ini', '[data-cs="undo"],[data-cs="redo"]', 'Deshacer y rehacer', 'Vuelve atrás el último cambio, o lo repite.', 'Podés probar sin miedo a romper nada.', 'B', 'No cambia el video final.'],
 ['versiones', 'bas', '[data-cs="versiones"]', 'Versiones', 'Guarda fotos del proyecto en distintos momentos para volver a una anterior.', 'Recuperás un armado que te gustaba más.', 'B', 'No cambia el video final.'],
 ['mute', 'bas', '[data-cs="mute"]', 'Silenciar narración', 'Apaga tu voz en la vista previa y en la exportación.', 'Sirve para videos solo con música o texto.', 'B', 'Sin voz el video depende de los textos en pantalla.'],
 ['subt', 'bas', '[data-cs="subt"]', 'Subtítulos', 'Muestra el texto del guion abajo del video.', 'Mucha gente mira sin sonido en el celular: así igual entiende.', 'A', 'Estimación propia: en redes donde se mira en silencio, los subtítulos ayudan a que el video se entienda y se mire más tiempo.'],
 ['tp', 'bas', '[data-cs="tp"]', 'Teleprompter', 'Pasa tu guion en pantalla al ritmo del video para leerlo mientras grabás.', 'Grabás de una sola vez, sin trabarte.', 'M', 'La narración sale más fluida y coincide con las escenas.'],
 ['dictar', 'bas', '[data-cs="dictar"]', 'Dictar', 'Escribe el guion a partir de lo que decís en voz alta (en los navegadores que lo permiten).', 'Más rápido que escribir en el teléfono.', 'B', 'No cambia el video: cambia lo rápido que lo hacés.'],
 ['dividir', 'bas', '[data-cs="dividir"]', 'Dividir en escenas', 'Corta tu guion en partes y crea una escena por párrafo.', 'Cada idea tiene su imagen, sin armarlo a mano.', 'M', 'El video queda con ritmo: una idea, una imagen.'],
 ['obj', 'bas', '[data-cs="obj"]', 'Duración objetivo', 'Ajusta el largo total del video (de 15 segundos a 10 minutos).', 'Respetás lo que pide cada red.', 'M', 'Para Shorts y Reels conviene que sea corto; para análisis, más largo en YouTube.'],
 ['mover', 'bas', '[data-cs="mover"],[data-cs="del"]', 'Ordenar y borrar escenas', 'Cambia el orden de una escena o la elimina.', 'Contás la historia en el orden que querés.', 'M', 'El orden cambia cómo se entiende el video.'],
 ['tono', 'med', '[data-cs="tono"]', 'Tono del guion', 'Elige el estilo del texto: análisis táctico, crónica, explicado, historia o tu lectura.', 'El video suena como vos y para tu público.', 'M', 'El mismo dato contado con otro tono llega a otra gente.'],
 ['puntos', 'med', '[data-cs="puntos"]', 'Puntos clave', 'Sugiere las ideas principales del partido para tu guion.', 'Arrancás con algo escrito en vez de la hoja en blanco.', 'M', 'Ayuda a no olvidar lo importante.'],
 ['actos', 'med', '[data-cs="actos"],[data-cs="estructura"]', 'Estructura del guion', 'Arma el guion en partes: gancho, contexto, mecanismo, evidencia y cierre.', 'Tu video tiene principio, desarrollo y final.', 'A', 'Estimación propia: un gancho en los primeros segundos y un cierre claro son lo que más cambia cuánto se mira un video.'],
 ['srt', 'med', '[data-cs="srt"]', 'Archivo de subtítulos (.srt)', 'Descarga los subtítulos aparte para subirlos a YouTube o TikTok.', 'La red los muestra y los puede traducir.', 'B', 'Mejora la accesibilidad y la búsqueda del video (estimación).'],
 ['add-med', 'med', '[data-cs="add"][data-t="datos"],[data-cs="add"][data-t="racha"],[data-cs="add"][data-t="pizarra"],[data-cs="add"][data-t="tarjeta"]', 'Escenas de fútbol', 'Gráficos con datos reales, rachas, tarjetas de dato y pizarras tácticas.', 'Mostrás el porqué con datos, sin ver el partido entero.', 'A', 'Los datos rotulados con su fuente dan credibilidad al análisis.'],
 ['dupe', 'med', '[data-cs="dupe"],[data-cs="lock"]', 'Duplicar y bloquear escena', 'Copia una escena o la deja fija para que no cambie al volver a dividir el guion.', 'Ahorra tiempo en videos largos.', 'B', 'No cambia el video por sí solo.'],
 ['zoom', 'med', '#cs-tl [data-cs="zoom"]', 'Zoom de la línea de tiempo', 'Acerca o aleja la línea de tiempo para ajustar con precisión.', 'Cortes más prolijos.', 'B', 'Detalles finos de ritmo.'],
 ['cambiarp', 'med', '[data-cs="cambiarp"]', 'Partido del video', 'Elige el partido real de AD Analytics del que salen los datos.', 'Los números del video son reales y tienen fuente.', 'A', 'Sin partido, las escenas de datos no tienen qué mostrar.'],
 ['add-ava', 'ava', '[data-cs="add"][data-t="intro"],[data-cs="add3d"]', 'Intro de marca y reconstrucción 3D', 'Una presentación con tu logo y una pizarra en 3D con cámara que se mueve.', 'Le da identidad y un acabado profesional.', 'M', 'La pizarra 3D es ilustrativa: se rotula así siempre.'],
 ['desctxt', 'ava', '[data-cs="desctxt"]', 'Descripción por escenas', 'Escribe lo que pasa en cada escena para personas que usan lector de pantalla.', 'Tu video llega también a personas ciegas o con baja visión.', 'M', 'Accesibilidad: más gente puede entender tu contenido.'],
 ['analizar', 'med', '.ar2 a[href="#creator-analizar"]', 'Analizar un video', 'Revisa un video tuyo terminado y marca silencios, volumen bajo, cortes y partes largas al minuto y segundo.', 'Sabés qué mejorar antes de publicar.', 'M', 'Corregir silencios largos y volumen bajo hace el video más fácil de mirar.'],
 ['orden', 'bas', '.ar2 .ar-ord', 'Orden de tus materiales', 'Como pasó (por fecha), Informativo (dato, ejemplo, cierre) o Dinámico (lo más movido primero).', 'Tu video arranca con lo que más importa.', 'M', 'El orden cambia el ritmo: Dinámico suele enganchar más al principio (estimación).']
];
/* casillas: [palabras del texto de la casilla, nombre, para qué, beneficio, impacto, efecto] */
const TILDES = [
 [/mío|mía|permiso|derechos/i, 'Derechos de lo que sumás', 'Confirmás que el material es tuyo o tenés permiso.', 'Evita reclamos de derechos y que te bajen el video.', 'A', 'Sin esta casilla no se guarda material ajeno: es una protección para vos.'],
 [/Trayectorias/i, 'Trayectorias', 'Dibuja el recorrido de cada jugador en la pizarra.', 'Se entiende el movimiento, no solo la posición.', 'M', 'Ilustrativo: muestra la idea táctica, no el recorrido medido.'],
 [/Flechas/i, 'Flechas', 'Muestra pases y desplazamientos con flechas.', 'El ojo sigue la jugada sin esfuerzo.', 'M', 'Ayuda a explicar en pocos segundos.'],
 [/Zona destacada/i, 'Zona destacada', 'Pinta el sector de la cancha que importa.', 'El espectador sabe dónde mirar.', 'M', 'Menos ruido visual.'],
 [/Polígono/i, 'Polígono', 'Une a varios jugadores con una figura.', 'Muestra estructuras (línea de 4, triángulos).', 'B', 'Para análisis más técnicos.'],
 [/Distancias/i, 'Distancias en metros', 'Muestra la distancia aproximada entre jugadores.', 'Explica por qué un equipo estaba largo o corto.', 'B', 'Es aproximada: se rotula así.'],
 [/carriles/i, '5 carriles', 'Divide la cancha en cinco franjas verticales.', 'Muestra cómo ocupa el ancho cada equipo.', 'B', 'Concepto táctico, ideal para nivel medio.'],
 [/Foco en los protagonistas/i, 'Foco en los protagonistas', 'Oscurece al resto y resalta a los jugadores clave.', 'Se ve enseguida quién hace la jugada.', 'M', 'Menos distracciones.'],
 [/3D/i, 'Ver en 3D', 'Muestra la pizarra en tres dimensiones con una cámara que se mueve.', 'Acabado más espectacular.', 'M', 'Ilustrativo; tarda un poco más en exportar.'],
 [/Movimiento suave/i, 'Movimiento suave de cámara', 'La cámara se mueve lento entre momentos.', 'Se ve más profesional y menos brusco.', 'B', 'Es uno de los 12 principios de la animación: entrar y salir despacio.'],
 [/AnalyticData · Creator Studio/i, 'Marca de agua', 'Muestra una pequeña firma en el video.', 'Quien lo ve sabe con qué se hizo.', 'B', 'Podés quitarla cuando quieras.'],
 [/Sin partido/i, 'Sin partido', 'Hacés un video de una idea propia o un tema general, sin datos de un partido.', 'Sirve para opiniones, historias o videos que no son de fútbol.', 'B', 'Las escenas de datos no van a tener números.']
];
const hxDe = k => { const t = HERR.find(x => x[0] === k); return t ? {n: t[3], niv: t[1], q: t[4], b: t[5], i: t[6], e: t[7]} : null; };
function fichaHTML(f) { const nv = NIVELES.find(n => n[0] === f.niv); return `<h3>${h(f.n)}</h3>${nv ? `<p class="hx-niv">Nivel ${h(nv[1])}</p>` : ''}<dl class="hx-dl"><dt>Para qué sirve</dt><dd>${h(f.q)}</dd><dt>Qué beneficio te da</dt><dd>${h(f.b)}</dd><dt>Cómo cambia tu video</dt><dd><b class="hx-imp hx-${f.i}">Impacto ${IMPACTO[f.i] || ''} (estimado)</b> ${h(f.e)}</dd></dl><p class="cs-nota">Es una estimación propia, no una medición. El porcentaje real de mejora lo vamos a medir con videos reales cuando haya cuentas y datos de tus redes.</p><p class="cs-row"><a class="cs-btn sm" href="#creator-guia">Guía completa</a><button type="button" class="cs-btn sm pri" data-cs="hxcerrar">Entendido</button></p>`; }
function abrirFicha(f) { if (!f) return; let w = $q('#cs-hx'); if (!w) { w = document.createElement('div'); w.id = 'cs-hx'; w.className = 'hx-w'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', '¿Para qué sirve?'); ($q('.cs') || document.body).appendChild(w); }
 w.innerHTML = `<div class="hx-c">${fichaHTML(f)}</div>`; w.querySelector('[data-cs="hxcerrar"]')?.focus(); }
const botonHx = (k, n) => `<button type="button" class="hx" data-cs="hx" data-k="${k}" aria-label="¿Para qué sirve ${h(n)}?" title="¿Para qué sirve?">?</button>`;
/* aplica nivel y fichas sobre lo que ya está dibujado */
function nivAplicar() { const root = $q('.cs'); if (!root) return; const nv = nivelAct(); let ocultas = 0;
 HERR.forEach(([k, niv, sel, n]) => { const L = root.querySelectorAll(sel); const off = NIV_N[niv] > nv; L.forEach((el, i) => { el.classList.toggle('niv-off', off); if (off) ocultas++;
  if (i === 0 && !off && !el.parentElement?.querySelector(`:scope > .hx[data-k="${k}"]`) && !el.closest('.cap')) { const tmp = document.createElement('span'); tmp.innerHTML = botonHx(k, n); const bt = tmp.firstChild; if (el.tagName === 'SELECT' || el.dataset.cs === 'fmt' || el.dataset.cs === 'add' || el.dataset.cs === 'paso' || el.dataset.cs === 'mover' || el.classList.contains('ar-ord')) { const par = el.parentElement; if (par && !par.querySelector(`:scope > .hx[data-k="${k}"]`)) par.appendChild(bt); } else el.insertAdjacentElement('afterend', bt); } }); });
 root.querySelectorAll('input[type="checkbox"]').forEach(inp => { const lab = inp.closest('label'); if (!lab || lab.querySelector('.hx') || lab.nextElementSibling?.classList?.contains('hx')) return; const tx = lab.textContent || ''; const i = TILDES.findIndex(t => t[0].test(tx)); if (i < 0) return; const tmp = document.createElement('span'); tmp.innerHTML = botonHx('t' + i, TILDES[i][1]); lab.appendChild(tmp.firstChild); });
 /* asistente editorial: avanzado */ root.querySelectorAll('#cs-ed .ed-p').forEach(s => { const t = s.querySelector('h3')?.textContent || ''; if (/Asistente editorial/.test(t)) s.classList.toggle('niv-off', nv < 3); });
 const ed = $q('#cs-ed'), ar = $q('.ar2'); const barra = `<div class="niv-bar" role="group" aria-label="Nivel de herramientas"><span class="niv-t">Tus herramientas</span>${NIVELES.map(([k, t, d]) => `<button type="button" data-cs="nivel" data-k="${k}" aria-pressed="${ST.nivel === k}" title="${h(d)}">${t}</button>`).join('')}<span class="niv-d">${h(NIVELES[nv][2])}${ocultas ? ` · ${ocultas} herramienta${ocultas === 1 ? '' : 's'} más en niveles superiores` : ''}</span></div>`;
 [ed, ar].forEach(host => { if (!host) return; let b = host.querySelector(':scope > .niv-bar'); if (b) b.outerHTML = barra; else if (host === ar) host.querySelector('.ar2-h')?.insertAdjacentHTML('afterend', barra); else host.insertAdjacentHTML('afterbegin', barra); });
 if (ar && !ar.querySelector('.ar2-camino')) ar.querySelector('.ar2-in')?.insertAdjacentHTML('beforebegin', `<ol class="ar2-camino" aria-label="Tu video en 3 pasos"><li><b>1</b> Contá tu idea y sumá fotos, videos o tu voz</li><li><b>2</b> Tocá “Armar mi video”</li><li><b>3</b> Revisalo y descargalo</li></ol><p class="ar2-guia"><a href="#creator-guia">${I('info', 14)} ¿Nunca hiciste un video? Empezá por la guía</a></p>`);
 const ce = $q('#cs-esp'); if (ce && ce.textContent === '…') espacio().then(t => { ce.textContent = t; });
 const fw = ed?.querySelector('[data-cs="fmt"]')?.parentElement; if (fw && !ed.querySelector('.fmt-red')) { const p = proy(); fw.insertAdjacentHTML('afterend', `<p class="cs-nota fmt-red">${h(FMT_RED[p?.formato || '9:16'] || '')}</p>`); } }
const FMT_RED = {'9:16': 'Vertical 9:16 · para TikTok, Instagram Reels e Historias, YouTube Shorts y Facebook Reels. Se mira con el teléfono en la mano.', '16:9': 'Horizontal 16:9 · para YouTube (videos normales), X, LinkedIn, la web y la TV. Ideal para análisis largos.', '1:1': 'Cuadrado 1:1 · para el feed de Instagram, Facebook, LinkedIn y X. Se ve completo sin girar el teléfono.'};
/* ---------- tono de voz ---------- */
const TONOS_VOZ = [['cercano', 'Cercano', 'Hablá como si le contaras a un amigo. Sonreí al hablar: se nota en la voz.', 'personal'], ['entusiasta', 'Entusiasta', 'Más energía al empezar y en los datos clave. Subí un poco el volumen, sin gritar.', 'narrativo'], ['analitico', 'Analítico', 'Pausado y claro. Hacé una pausa corta antes de cada dato.', 'tactico'], ['informativo', 'Informativo', 'Voz firme y frases cortas, como un noticiero.', 'periodistico'], ['didactico', 'Didáctico', 'Primero la idea y después el ejemplo, como a alguien que empieza.', 'educativo']];
ST.tonoVoz ||= 'cercano';
const tonoVozDe = k => TONOS_VOZ.find(t => t[0] === k) || TONOS_VOZ[0];
const chipsTono = () => `<div class="tv" role="group" aria-label="Tono de voz"><span class="cs-k">Tono de voz</span><div class="tv-c">${TONOS_VOZ.map(([k, t]) => `<button type="button" data-cs="tonovoz" data-k="${k}" aria-pressed="${ST.tonoVoz === k}">${t}</button>`).join('')}</div><p class="cs-nota tv-tip">${h(tonoVozDe(ST.tonoVoz)[2])} Tu voz no se modifica: el tono es una guía para grabar y para el estilo del guion.</p></div>`;
const RX_TONO = /\b(?:tono|estilo)\s+(cercano|entusiasta|anal[ií]tico|informativo|serio|did[aá]ctico|explicativo)/i;
function tonoDeTexto(tx) { const m = RX_TONO.exec(tx || ''); if (!m) return null; const w = m[1].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return {cercano: 'cercano', entusiasta: 'entusiasta', analitico: 'analitico', informativo: 'informativo', serio: 'informativo', didactico: 'didactico', explicativo: 'didactico'}[w] || null; }
/* ---------- guía desde cero ---------- */
function vGuia() { const nv = nivelAct();
 return marco('guia', `<div class="cs-ph"><div><h1>Guía para tu primer video</h1><p class="cs-sub">Todo explicado desde cero: qué formato elegir, dónde publicar, cómo grabar tu voz y para qué sirve cada herramienta.</p></div></div>
 <section class="cs-box gu"><h2>1. Tu primer video en 5 pasos</h2><ol class="gu-ol"><li><b>Contá tu idea.</b> Escribila o grabala con tu voz: “quiero un video corto sobre…”.</li><li><b>Sumá material.</b> Fotos, videos tuyos o con permiso, y tu voz como narración.</li><li><b>Tocá “Armar mi video”.</b> Creator ordena todo en escenas.</li><li><b>Revisalo.</b> Reproducí, cambiá el orden o los textos si hace falta.</li><li><b>Exportá y descargá.</b> Guardalo en tu teléfono y subilo a tu red.</li></ol><p><a class="cs-btn pri" href="#creator">${I('play', 16)} Empezar ahora</a></p></section>
 <section class="cs-box gu"><h2>2. Formatos: el recuadro del video y dónde publicarlo</h2><div class="gu-fm">${[['9:16', 'Vertical', 'TikTok · Instagram Reels e Historias · YouTube Shorts · Facebook Reels', 'Para mirar con el teléfono en la mano. Lo más usado para videos cortos.', 'De 15 a 60 segundos funciona bien; algunas redes aceptan hasta unos minutos (cambia seguido: revisalo en cada red).'], ['16:9', 'Horizontal', 'YouTube · X · LinkedIn · web · TV', 'Para análisis largos, explicaciones y pantallas grandes.', 'De 3 a 15 minutos para un análisis; Creator exporta hasta 10 minutos.'], ['1:1', 'Cuadrado', 'Feed de Instagram y Facebook · LinkedIn · X', 'Se ve completo en el feed sin girar el teléfono.', 'De 15 a 60 segundos.']].map(([f, n, r, pq, d]) => `<div class="gu-f"><i class="gu-sh f${f.replace(':', '')}" aria-hidden="true"></i><div><b>${f} · ${n}</b><p><span class="cs-k">Dónde</span> ${r}</p><p><span class="cs-k">Para qué</span> ${pq}</p><p><span class="cs-k">Duración típica</span> ${d}</p></div></div>`).join('')}</div>
 <p class="cs-nota">¿Querés publicar en varias redes? En el editor podés exportar dos formatos a la vez (vertical y horizontal).</p></section>
 <section class="cs-box gu"><h2>3. La zona segura del recuadro</h2><p>En las redes verticales, los botones (me gusta, comentar, el nombre de la cuenta) tapan la parte de abajo y el costado derecho. Dejá los textos importantes en el centro. Creator ya ubica los títulos en esa zona.</p></section>
 <section class="cs-box gu"><h2>4. Tu voz</h2><ul class="cs-ul"><li>Grabá en un lugar callado, con el teléfono a un palmo de la boca.</li><li>Elegí un tono y mantenelo:</li></ul><dl class="gu-tv">${TONOS_VOZ.map(([, t, tip]) => `<dt>${t}</dt><dd>${h(tip)}</dd>`).join('')}</dl><p class="cs-nota">Tu voz real nunca se reemplaza por una voz artificial. Podés recortar el principio y el final y volver a la versión anterior.</p></section>
 <section class="cs-box gu"><h2>5. Herramientas por nivel</h2><p class="cs-sub">Empezás en Inicial y vas sumando. Cambiá de nivel cuando quieras desde la barra “Tus herramientas”. Ahora estás en <b>${NIVELES[nv][1]}</b>.</p>
 ${NIVELES.map(([k, t, d]) => `<details class="gu-n" ${k === ST.nivel ? 'open' : ''}><summary><b>${t}</b> · ${h(d)}</summary>${HERR.filter(x => x[1] === k).map(x => `<div class="gu-h"><b>${h(x[3])}</b><p>${h(x[4])}</p><p><span class="cs-k">Beneficio</span> ${h(x[5])}</p><p><span class="cs-k">Impacto ${IMPACTO[x[6]]} (estimado)</span> ${h(x[7])}</p></div>`).join('')}<p><button type="button" class="cs-btn sm" data-cs="nivel" data-k="${k}">Usar nivel ${t}</button></p></details>`).join('')}</section>
 <section class="cs-box gu"><h2>6. Casillas que vas a ver</h2>${TILDES.map(t => `<div class="gu-h"><b>${h(t[1])}</b><p>${h(t[2])} ${h(t[3])}</p></div>`).join('')}</section>
 <section class="cs-box gu"><h2>7. Qué podés usar en tu video</h2><p>Tus fotos, tus videos y tu voz, o material con permiso de su dueño. No subas transmisiones de TV ni videos de otros sin permiso: las redes los detectan y te pueden bajar el video. Para jugadas, usá la pizarra táctica (se rotula como ilustrativa).</p></section>
 <section class="cs-box gu"><h2>8. ¿Qué significa “impacto estimado”?</h2><p>Es nuestra mejor estimación de cuánto ayuda cada herramienta, basada en cómo funcionan los videos en redes. No es un porcentaje medido. Cuando haya cuentas y datos reales de tus videos, lo vamos a medir y mostrar con números.</p></section>`); }
/* ---------- planes (propuesta) ---------- */
const PLANES = [['inicial', 'Inicial', 'Gratis', ['ini', 'bas'], 'Para tu primer video: grabar, sumar fotos, armar y descargar en 720p.'], ['creador', 'Creador', 'A definir', ['ini', 'bas', 'med'], 'Para publicar seguido: 1080p, dos formatos a la vez, guion por partes, datos y pizarras.'], ['pro', 'Pro', 'A definir', ['ini', 'bas', 'med', 'ava'], 'Para análisis de fútbol completos: 3D, marca propia, asistente editorial y métricas de Analytics y Tactical.'], ['equipo', 'Equipo y medios', 'A definir', ['ini', 'bas', 'med', 'ava'], 'Para varias personas: roles, aprobación antes de publicar y proyectos compartidos (necesita cuentas).']];
const tablaPlanes = () => `<div class="pl-g">${PLANES.map(([k, t, pr, nv, d]) => `<div class="pl-c ${k === 'inicial' ? 'act' : ''}"><b>${t}</b><span class="pl-p">${pr}</span><p>${h(d)}</p><p class="cs-nota">Niveles: ${nv.map(x => NIVELES.find(n => n[0] === x)[1]).join(', ')}</p></div>`).join('')}</div><p class="cs-nota">Propuesta para validar con creadores. Los precios no están definidos y hoy no se cobra nada: mientras sea prototipo, todo es gratis.</p>`;
async function espacio() { try { const e = await navigator.storage?.estimate?.(); return e ? (e.usage / 1048576).toFixed(1) + ' MB' : '—'; } catch (e) { return '—'; } }
function datosUso() { const X = ST.exportaciones || [], min = X.reduce((s, x) => s + (x.dur || 0), 0) / 60, porF = {}; X.forEach(x => porF[x.formato] = (porF[x.formato] || 0) + 1);
 const mat = {}; (ST.bib || []).forEach(b => mat[b.tipo] = (mat[b.tipo] || 0) + 1); return {proy: ST.proyectos.length, exp: X.length, min, porF, mat, err: (ST.bib || []).filter(b => b.estado === 'error').length}; }
function vCuenta() { const U = datosUso();
 return marco('cuenta', `<div class="cs-ph"><div><h1>Mi cuenta</h1><p class="cs-sub">Tu plan, tu nivel y lo que hiciste en Creator Studio.</p></div></div>
 <section class="cs-box"><span class="cs-k">Tu plan</span><p><b>Prueba gratis, sin cuenta.</b> Todo queda guardado en este dispositivo. Cuando abramos las cuentas vas a poder guardar en la nube y seguir desde otro equipo.</p></section>
 <section class="cs-box"><span class="cs-k">Tu nivel</span><div class="niv-bar solo" role="group" aria-label="Nivel">${NIVELES.map(([k, t, d]) => `<button type="button" data-cs="nivel" data-k="${k}" aria-pressed="${ST.nivel === k}">${t}</button>`).join('')}</div><p class="cs-nota">${h(NIVELES[nivelAct()][2])}</p></section>
 <section class="cs-box"><span class="cs-k">Lo que hiciste</span><div class="kp-g">${[['Proyectos', U.proy], ['Videos exportados', U.exp], ['Minutos exportados', U.min.toFixed(1)], ['Materiales guardados', (ST.bib || []).length], ['Espacio usado', '<span id="cs-esp">…</span>']].map(([t, v]) => `<div class="kp"><b>${v}</b><span>${t}</span></div>`).join('')}</div>${ST.met?.primer && ST.met?.ini ? `<p class="cs-nota">Tu primer video te llevó ${Math.max(1, Math.round((ST.met.primer - ST.met.ini) / 60000))} min desde que empezaste.</p>` : ''}</section>
 <section class="cs-box"><span class="cs-k">Planes</span>${tablaPlanes()}</section>
 <section class="cs-box"><span class="cs-k">Tus datos</span><p>Tus fotos, videos y voz quedan solo en este dispositivo. No se usan para entrenar nada ni se comparten con otras personas.</p></section>`); }
function vAdminC() { const U = datosUso(), top = Object.entries(ST.uso || {}).sort((a, b) => b[1] - a[1]).slice(0, 10);
 return marco('admin', `<div class="cs-ph"><div><h1>Administración de Creator Studio</h1><p class="cs-sub">Vista de administrador. Hoy, sin cuentas, muestra solo los datos de este navegador. Con cuentas va a mostrar todos los clientes por plan.</p></div><a class="cs-btn" href="#admin-creator">Consola general</a></div>
 <section class="cs-box"><span class="cs-k">Uso (este navegador)</span><div class="kp-g">${[['Proyectos', U.proy], ['Exportaciones', U.exp], ['Minutos exportados', U.min.toFixed(1)], ['Materiales con error', U.err], ['Nivel elegido', NIVELES[nivelAct()][1]]].map(([t, v]) => `<div class="kp"><b>${v}</b><span>${t}</span></div>`).join('')}</div>
 <p class="cs-nota">Exportaciones por formato: ${Object.entries(U.porF).map(([f, n]) => `${h(f)} ${n}`).join(' · ') || '—'} · Materiales por tipo: ${Object.entries(U.mat).map(([t, n]) => `${h(t)} ${n}`).join(' · ') || '—'}</p></section>
 <section class="cs-box"><span class="cs-k">Herramientas más usadas (este navegador, anónimo)</span>${top.length ? `<ol class="cs-ul">${top.map(([k, n]) => `<li>${h(hxDe(k)?.n || k)} · ${n}</li>`).join('')}</ol>` : '<p class="cs-nota">Todavía no hay uso registrado.</p>'}</section>
 <section class="cs-box"><span class="cs-k">Planes y niveles (propuesta)</span><div class="tbl-w"><table class="cs-tbl"><thead><tr><th>Nivel</th>${PLANES.map(p => `<th>${p[1]}</th>`).join('')}</tr></thead><tbody>${NIVELES.map(([k, t]) => `<tr><th>${t}</th>${PLANES.map(p => `<td>${p[3].includes(k) ? 'Sí' : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${tablaPlanes()}</section>
 <section class="cs-box"><span class="cs-k">Pendiente para clientes reales</span><ul class="cs-ul"><li>Cuentas y roles (cliente y administrador) con Supabase: lo prepara el hilo de cuentas.</li><li>Cupos por plan (exportaciones, resolución, espacio en la nube).</li><li>Precios y cobro: decisión de FAVIO, con revisión legal.</li></ul></section>`); }
/* ---------- eventos ---------- */
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs, #cs-cap, #cs-hx')) return; const a = b.dataset.cs;
 if (a === 'hx') { ev.preventDefault(); ev.stopPropagation(); const k = b.dataset.k; abrirFicha(k[0] === 't' && /^t\d+$/.test(k) ? (t => ({n: t[1], niv: '', q: t[2], b: t[3], i: t[4], e: t[5]}))(TILDES[+k.slice(1)]) : hxDe(k)); return; }
 if (a === 'hxcerrar') { $q('#cs-hx')?.remove(); return; }
 if (a === 'nivel') { ST.nivel = b.dataset.k; guardarYa(); if (/creator-(guia|cuenta)/.test(location.hash)) { render(); } else nivAplicar(); document.querySelectorAll('[data-cs="nivel"]').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === ST.nivel)); aviso(`Nivel ${NIVELES[nivelAct()][1]}: ${NIVELES[nivelAct()][2]}`); return; }
 if (a === 'tonovoz') { ST.tonoVoz = b.dataset.k; guardarYa(); b.closest('.tv')?.querySelectorAll('[data-cs="tonovoz"]').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === ST.tonoVoz)); const tp = b.closest('.tv')?.querySelector('.tv-tip'); if (tp) tp.textContent = tonoVozDe(ST.tonoVoz)[2] + ' Tu voz no se modifica: el tono es una guía para grabar y para el estilo del guion.'; return; }
 const k = HERR.find(x => x[2].split(',').some(s => { try { return b.matches(s); } catch (e) { return false; } }))?.[0]; if (k) { ST.uso[k] = (ST.uso[k] || 0) + 1; clearTimeout(UI.usoT); UI.usoT = setTimeout(guardarYa, 800); } }, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && $q('#cs-hx')) $q('#cs-hx').remove(); });
document.addEventListener('click', ev => { const w = $q('#cs-hx'); if (w && ev.target === w) w.remove(); });
NAV.push(['guia', 'info', 'Guía para empezar'], ['cuenta', 'folder', 'Mi cuenta'], ['admin', 'tpl', 'Administración']);
if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Tus herramientas': 'Your tools', 'Inicial': 'Starter', 'Básico': 'Basic', 'Medio': 'Intermediate', 'Avanzado': 'Advanced', 'Guía para empezar': 'Getting started guide', 'Mi cuenta': 'My account', 'Administración': 'Administration', 'Guía para tu primer video': 'Guide to your first video', 'Para qué sirve': 'What it is for', 'Qué beneficio te da': 'What you gain', 'Cómo cambia tu video': 'How it changes your video', 'Entendido': 'Got it', 'Guía completa': 'Full guide', 'Tono de voz': 'Tone of voice', 'Cercano': 'Friendly', 'Entusiasta': 'Enthusiastic', 'Analítico': 'Analytical', 'Informativo': 'Informative', 'Didáctico': 'Teaching', 'Tu plan': 'Your plan', 'Tu nivel': 'Your level', 'Lo que hiciste': 'What you did', 'Planes': 'Plans', 'Tus datos': 'Your data', 'Proyectos': 'Projects', 'Videos exportados': 'Exported videos', 'Minutos exportados': 'Minutes exported', 'Materiales guardados': 'Saved materials', 'Espacio usado': 'Storage used', 'Sobre Creator Studio: qué funciona hoy, qué falta y próximas fases': 'About Creator Studio: what works today, what is missing and next phases', 'Grabar, sumar fotos, armar y descargar.': 'Record, add photos, build and download.', 'Duración, subtítulos, ordenar escenas y teleprompter.': 'Length, subtitles, scene order and teleprompter.', 'Guion por partes, tono, gráficos de datos y pizarras.': 'Script in parts, tone, data charts and boards.', '3D, marca propia, asistente editorial y accesibilidad.': '3D, own brand, editorial assistant and accessibility.'});
const css9 = document.createElement('style'); css9.textContent = `
.niv-off{display:none!important}.cs .cs-plan{display:none!important}
.niv-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 0}.niv-bar .niv-t{font-weight:700;font-size:.85rem;margin-right:4px}.niv-bar button{min-height:36px;padding:4px 12px;border-radius:999px;border:1px solid #2A3443;background:transparent;color:inherit;font:inherit;font-size:.85rem;cursor:pointer}.niv-bar button[aria-pressed="true"]{background:#8B5CF6;border-color:#8B5CF6;color:#fff}.niv-bar .niv-d{flex-basis:100%;font-size:.78rem;opacity:.85}
.cs .hx,.cap .hx{flex:0 0 auto;width:26px!important;height:26px!important;min-width:26px!important;min-height:26px!important;max-width:26px;padding:0!important;margin:0 0 0 4px;box-sizing:border-box;line-height:1!important;text-align:center;align-self:center;border-radius:50%;border:1px solid #38BDF8;background:transparent;color:#38BDF8;font:700 .85rem/1 Inter,system-ui,sans-serif;cursor:pointer;vertical-align:middle;display:inline-grid;place-items:center}.hx:focus-visible{outline:2px solid #38BDF8;outline-offset:2px}
.hx-w{position:fixed;inset:0;z-index:1001;background:#000a;display:flex;align-items:flex-end;justify-content:center;padding:0 0 env(safe-area-inset-bottom)}.hx-c{width:min(560px,100%);max-height:85vh;overflow:auto;background:#0F172A;color:#E6EAF0;border:1px solid #2A3443;border-radius:16px 16px 0 0;padding:16px 16px 20px;box-sizing:border-box}@media(min-width:700px){.hx-w{align-items:center}.hx-c{border-radius:16px}}
.hx-c h3{margin:0 0 4px}.hx-niv{margin:0 0 8px;font-size:.8rem;color:#A78BFA}.hx-dl{margin:0;display:grid;gap:4px}.hx-dl dt{font-weight:700;font-size:.82rem;color:#94A3B8;margin-top:6px}.hx-dl dd{margin:0}.hx-imp{display:inline-block;padding:1px 8px;border-radius:999px;font-size:.78rem;margin-right:4px}.hx-A{background:#14532D;color:#BBF7D0}.hx-M{background:#1E3A8A;color:#BFDBFE}.hx-B{background:#334155;color:#E2E8F0}
.ar2-camino{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ar2-camino li{display:flex;gap:6px;align-items:flex-start;font-size:.8rem;line-height:1.25;padding:6px;border-radius:10px;background:#0F172A;min-width:0}.ar2-camino b{flex:0 0 auto;width:20px;height:20px;border-radius:50%;background:#8B5CF6;color:#fff;display:grid;place-items:center;font-size:.75rem}.ar2-guia{margin:0;font-size:.85rem}.ar2-guia a{color:#38BDF8;display:inline-flex;gap:4px;align-items:center}
.cs-acerca{margin-top:12px;border:1px solid #2A3443;border-radius:12px;padding:8px 12px}.cs-acerca>summary{cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center}
.tv{display:flex;flex-direction:column;gap:6px}.tv-c{display:flex;flex-wrap:wrap;gap:6px}.tv-c button{min-height:36px;padding:4px 12px;border-radius:999px;border:1px solid #2A3443;background:transparent;color:inherit;font:inherit;font-size:.85rem;cursor:pointer}.tv-c button[aria-pressed="true"]{background:#22C55E;border-color:#22C55E;color:#04110A}
.gu h2{font-size:1.05rem;margin:0 0 8px}.gu-ol{margin:0 0 8px;padding-left:1.2em;display:grid;gap:4px}.gu-fm{display:grid;gap:10px}@media(min-width:900px){.gu-fm{grid-template-columns:repeat(3,minmax(0,1fr))}}.gu-f{display:flex;gap:10px;min-width:0}.gu-f p{margin:2px 0;font-size:.88rem}.gu-sh{flex:0 0 auto;border:2px solid #8B5CF6;border-radius:4px}.gu-sh.f916{width:27px;height:48px}.gu-sh.f169{width:48px;height:27px}.gu-sh.f11{width:40px;height:40px}
.gu-tv{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:6px 0}.gu-tv dt{font-weight:700}.gu-tv dd{margin:0}.gu-n{border-top:1px solid #1E293B;padding:6px 0}.gu-n summary{cursor:pointer;min-height:40px;display:flex;align-items:center;gap:4px;flex-wrap:wrap}.gu-h{padding:6px 0;border-bottom:1px dashed #1E293B}.gu-h p{margin:2px 0;font-size:.88rem}
.pl-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:8px}.pl-c{border:1px solid #2A3443;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:4px;min-width:0}.pl-c.act{border-color:#22C55E}.pl-c p{margin:0;font-size:.85rem}.pl-p{font-size:.8rem;color:#A78BFA}
.kp-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:8px}.kp{border-radius:10px;background:#0F172A;padding:8px;display:flex;flex-direction:column;min-width:0}.kp b{font-size:1.2rem}.kp span{font-size:.8rem;opacity:.85}
.tbl-w{overflow-x:auto;max-width:100%}.cs-tbl{border-collapse:collapse;width:100%;font-size:.85rem}.cs-tbl th,.cs-tbl td{border-bottom:1px solid #1E293B;padding:6px;text-align:left}
.fmt-red{margin:4px 0 0}`; document.head.appendChild(css9);

/* ---------- v111: Nuevo análisis (Creator Intelligence Center, punto 17 del laboratorio editorial) ----------
   partido → estadísticas con procedencia → conclusiones rotuladas (Uso / Descarto / Edito, no se pisan al regenerar) → información que falta → contador → guion por duración → video.
   Fuentes: ejemplo ficticio (docs/investigacion/editorial_lab/EJEMPLO_BAYERN_2-1.md), Mundial 2018 con eventos reales (Wyscout abierto, CC BY 4.0, los mismos archivos que usa AD Tactical) y clubes de AD Analytics (resultado y forma).
   Escala de rótulos: data/rotulos.json (afirmación: Hecho, Estadística, Interpretación, Hipótesis; origen: Medido, Aproximado, Modelo, Ilustrativo). Nunca se convierte una hipótesis en interpretación sin datos. */
ST.anal ||= {};
UI.an = {fuente: 'ej', id: null, idx: null, cache: {}, dur: 60};
const AF = {hecho: 'Hecho', estadistica: 'Estadística', interpretacion: 'Interpretación', hipotesis: 'Hipótesis', ilustrativo: 'Ilustrativo'};
const OR = {medido: 'Medido', aproximado: 'Aproximado', modelo: 'Modelo', ilustrativo: 'Ilustrativo', ficticio: 'Medido (ficticio)'};
const DURS_AN = [[30, '30 s'], [60, '60 s'], [90, '90 s'], [180, '3 min'], [300, '5 min'], [600, '10 min']];
const n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
/* ---------- fuente 1: ejemplo ficticio ---------- */
function anEjemplo() { const L = 'Bayern', V = 'Rival';
 return {key: 'ej-bayern', titulo: 'Bayern 2-1 Rival', aviso: 'Ejemplo ficticio · no es un partido real', etiqueta: 'Ejemplo ficticio · no es un partido real', L, V, gl: 2, gv: 1,
  stats: [['Goles', 2, 1, 'ficticio', 0], ['Remates', 18, 10, 'ficticio', 0], ['Remates a puerta', 7, 4, 'ficticio', 0], ['xG (modelo de un proveedor ficticio)', 2.35, 1.12, 'modelo', 2], ['Posesión (%)', 62, 38, 'ficticio', 0], ['Córners', 8, 3, 'ficticio', 0]],
  C: [['Bayern ganó 2-1.', 'hecho', 'ficticio', 'Marcador', ''], ['Bayern remató 18 veces contra 10 y 7 a puerta contra 4.', 'estadistica', 'ficticio', 'Tabla de estadísticas', ''], ['Según el modelo xG usado, Bayern generó ocasiones por 2,35 contra 1,12.', 'estadistica', 'modelo', 'Tabla; hay que decir de qué modelo es', 'Nombre y versión del modelo'],
   ['Bayern generó más volumen y mejor calidad acumulada de ocasiones.', 'interpretacion', '', 'Remates y xG juntos', ''], ['El resultado refleja el desarrollo del partido.', 'interpretacion', '', 'xG 2,35 a 1,12 coherente con el 2-1', 'Cronología: si el rival llegó a empatar o no'], ['Bayern tuvo la pelota y empujó al rival a su campo.', 'interpretacion', '', '62 % de posesión y 8 a 3 en córners (evidencia débil)', 'Mapa de acciones por zona'],
   ['La presión alta de Bayern fue la clave.', 'hipotesis', '', 'Ninguna con estos datos', 'PPDA y recuperaciones en campo rival'], ['Bayern atacó sobre todo por un lateral.', 'hipotesis', '', 'Ninguna', 'Eventos con coordenadas'], ['Reconstrucción del 1-0 en la pizarra.', 'ilustrativo', 'ilustrativo', 'Dibujo del creador', 'Video o tracking autorizado']],
  falta: ['Cómo fueron los goles y en qué minuto', 'Cambios y tarjetas', 'Intervalos de 15 minutos', 'PPDA (presión)', 'Mapa de acciones por zona'], fuente: 'Datos inventados para probar el prototipo.'}; }
/* ---------- fuente 2: Mundial 2018, eventos reales ---------- */
async function wyIndex() { if (UI.an.cache.idx) return UI.an.cache.idx; const r = await fetch('data/wy/wc2018/index.json'); if (!r.ok) throw new Error('HTTP ' + r.status); return UI.an.cache.idx = await r.json(); }
async function wyPartido(id) { if (UI.an.cache[id]) return UI.an.cache[id]; const r = await fetch(`data/wy/wc2018/m_${id}.json`); if (!r.ok) throw new Error('HTTP ' + r.status); return UI.an.cache[id] = await r.json(); }
function anMundial(M) { const E = M.ev, eq = M.eq, A = eq[0].n, B = eq[1].n, T = [0, 1], tg = (e, t) => (e[11] || []).includes(t), min = e => Math.floor(e[4] / 60) + (e[3] === 2 ? 45 : e[3] === 3 ? 90 : e[3] === 4 ? 105 : 0) + 1;
 const tiro = e => e[5] === 10 || (e[5] === 3 && (e[6] === 33 || e[6] === 35)), rem = T.map(t => E.filter(e => e[1] === t && tiro(e)).length), arco = T.map(t => E.filter(e => e[1] === t && tiro(e) && (tg(e, 1801) || tg(e, 101))).length);
 const pas = T.map(t => E.filter(e => e[1] === t && e[5] === 8)), pasOk = pas.map(L => L.filter(e => tg(e, 1801)).length), pos = T.map(t => pas[t].length / Math.max(1, pas[0].length + pas[1].length) * 100);
 const goles = []; E.forEach(e => { if ((tiro(e) && tg(e, 101))) goles.push({t: e[1], m: min(e)}); else if (tg(e, 102)) goles.push({t: 1 - e[1], m: min(e), ec: true}); }); goles.sort((a, b) => a.m - b.m);
 /* PPDA aproximado: pases del rival en su 60 % de cancha / acciones defensivas propias en esa zona (duelos, faltas, intercepciones) */
 const ppda = T.map(t => { const o = 1 - t, pr = E.filter(e => e[1] === o && e[5] === 8 && e[7] < 60).length, da = E.filter(e => e[1] === t && (e[5] === 1 || e[5] === 2 || tg(e, 1401)) && e[7] > 40).length; return da ? pr / da : null; });
 const lado = T.map(t => { const L = E.filter(e => e[1] === t && e[5] === 8 && e[9] != null && e[9] > 66); const c = [0, 0, 0]; L.forEach(e => { c[e[10] < 33 ? 0 : e[10] > 66 ? 2 : 1]++; }); const tot = c[0] + c[1] + c[2] || 1; return c.map(x => x / tot * 100); });
 const tramos = T.map(t => { const c = Array(6).fill(0); E.filter(e => e[1] === t && tiro(e) && e[3] <= 2).forEach(e => { c[Math.min(5, Math.floor((min(e) - 1) / 15))]++; }); return c; });
 const g = [eq[0].gol, eq[1].gol], gan = g[0] === g[1] ? -1 : g[0] > g[1] ? 0 : 1, N = [A, B], LADO = ['por la izquierda', 'por el medio', 'por la derecha'];
 const cr = goles.map(x => `${x.m}' ${N[x.t]}${x.ec ? ` (en contra de ${N[1 - x.t]})` : ''}`).join(', ');
 const C = [[gan < 0 ? `${A} y ${B} empataron ${g[0]}-${g[1]}.` : `${N[gan]} le ganó ${Math.max(...g)}-${Math.min(...g)} a ${N[1 - gan]}.`, 'hecho', 'medido', 'Resultado oficial', '']];
 if (goles.length) C.push([`Los goles: ${cr}.`, 'hecho', 'medido', 'Eventos del partido', '']);
 C.push([`${A} remató ${rem[0]} veces (${arco[0]} al arco) y ${B} ${rem[1]} (${arco[1]} al arco).`, 'estadistica', 'medido', 'Eventos de remate', '']);
 C.push([`${A} dio ${pas[0].length} pases (${Math.round(pasOk[0] / Math.max(1, pas[0].length) * 100)} % precisos) y ${B} ${pas[1].length} (${Math.round(pasOk[1] / Math.max(1, pas[1].length) * 100)} %).`, 'estadistica', 'medido', 'Eventos de pase', '']);
 C.push([`Por cantidad de pases, ${A} tuvo cerca del ${Math.round(pos[0])} % de la pelota.`, 'estadistica', 'aproximado', 'Posesión estimada por pases, no por tiempo', 'Tiempo real de posesión']);
 const vol = rem[0] >= rem[1] * 1.5 ? 0 : rem[1] >= rem[0] * 1.5 ? 1 : -1;
 C.push([vol < 0 ? 'El partido fue parejo en cantidad de remates.' : `${N[vol]} generó claramente más volumen de remate.`, 'interpretacion', '', `Remates ${rem[0]} a ${rem[1]}`, 'Calidad de las ocasiones (xG con licencia)']);
 if (gan >= 0) C.push([vol === gan || vol < 0 ? `El resultado va en línea con lo que remató cada uno.` : `${N[gan]} ganó a pesar de rematar bastante menos: fue más efectivo o el rival no concretó.`, 'interpretacion', '', `Goles ${g[0]}-${g[1]} y remates ${rem[0]}-${rem[1]}`, 'xG para medir la calidad de cada remate']);
 if (ppda[0] && ppda[1]) { const p = ppda[0] < ppda[1] ? 0 : 1, dif = Math.abs(ppda[0] - ppda[1]) / Math.max(ppda[0], ppda[1]);
  C.push([`PPDA aproximado: ${A} ${n1(ppda[0])} y ${B} ${n1(ppda[1])} (más bajo = presiona más).`, 'estadistica', 'aproximado', 'Variante AnalyticData: pases rivales en su 60 % / duelos, faltas e intercepciones', 'Tracking para medir la presión real']);
  C.push([dif >= .3 ? `${N[p]} presionó más arriba que su rival.` : 'Ninguno de los dos presionó mucho más que el otro.', dif >= .3 ? 'interpretacion' : 'interpretacion', '', 'PPDA aproximado', 'Recuperaciones en campo rival con tracking']);
  if (dif >= .3) C.push([gan === p ? `La presión de ${N[p]} fue la clave del resultado.` : gan < 0 ? `¿La presión de ${N[p]} le alcanzó para sostener el empate?` : `¿Por qué la presión de ${N[p]} no le alcanzó para ganar?`, 'hipotesis', '', 'Ninguna directa: la presión no prueba el resultado', 'Relacionar recuperaciones con las ocasiones de gol']); }
 T.forEach(t => { const m = lado[t].indexOf(Math.max(...lado[t])); if (lado[t][m] >= 42) C.push([`${N[t]} llegó al último tercio sobre todo ${LADO[m]} (${Math.round(lado[t][m])} % de sus pases ahí).`, 'estadistica', 'aproximado', 'Destino de los pases al último tercio', 'Carreras con pelota y centros']); });
 T.forEach(t => { const c = tramos[t], m = c.indexOf(Math.max(...c)); if (c[m] >= 3) C.push([`El mejor momento de ${N[t]} en remates fue entre el ${m * 15}' y el ${m * 15 + 15}' (${c[m]} remates).`, 'estadistica', 'medido', 'Remates por tramo de 15 minutos', '']); });
 const sus = (M.sus || []).filter(s => goles.some(x => x.t === s[0] && x.m > s[3] && x.m - s[3] <= 20)); if (sus.length) { const s = sus[0], jn = (M.jug.find(j => j[0] === s[1]) || [])[1]; if (jn) C.push([`¿El ingreso de ${jn} (${s[3]}') cambió el partido para ${N[s[0]]}?`, 'hipotesis', '', `Gol de ${N[s[0]]} en los 20 minutos siguientes`, 'Ver si participó en la jugada (video)']); }
 C.push([`Reconstrucción de una jugada en la pizarra.`, 'ilustrativo', 'ilustrativo', 'Dibujo del creador', 'Video o tracking autorizado']);
 return {key: 'wc-' + M.id, titulo: `${A} ${g[0]}-${g[1]} ${B}`, aviso: `${M.comp} · ${M.fase} · ${String(M.fecha).slice(0, 10)}`, etiqueta: 'Datos reales · Wyscout abierto (CC BY 4.0) · cálculo AnalyticData', L: A, V: B, gl: g[0], gv: g[1],
  stats: [['Goles', g[0], g[1], 'medido', 0], ['Remates', rem[0], rem[1], 'medido', 0], ['Remates al arco', arco[0], arco[1], 'medido', 0], ['Pases', pas[0].length, pas[1].length, 'medido', 0], ['Posesión por pases (%)', Math.round(pos[0]), Math.round(pos[1]), 'aproximado', 0]].concat(ppda[0] && ppda[1] ? [['PPDA', +ppda[0].toFixed(1), +ppda[1].toFixed(1), 'aproximado', 1]] : []),
  C, falta: ['xG con licencia (calidad de cada remate)', 'Tracking: posiciones de todos los jugadores', 'Video de las jugadas (no se descarga de terceros)'], fuente: 'Wyscout, dataset abierto (Pappalardo et al., 2019, Scientific Data), CC BY 4.0. Métricas propias de AnalyticData.'}; }
/* ---------- fuente 3: clubes de AD Analytics ---------- */
function anClub(m) { const d = datosPartido(m), C = [], Mx = k => d.metricas.find(x => x.k === k);
 if (d.jugado) C.push([`Terminó ${d.L.n} ${d.gl}, ${d.V.n} ${d.gv}.`, 'hecho', 'medido', 'Resultado', '']); else C.push([`${d.L.n} contra ${d.V.n} todavía no se jugó: es una previa.`, 'hecho', 'medido', 'Calendario', '']);
 const ht = Mx('ht'); if (ht) C.push([`Al descanso: ${d.L.n} ${ht.l}, ${d.V.n} ${ht.v}.`, 'hecho', 'medido', 'Resultado del primer tiempo', '']);
 const pts = Mx('pts5'), gf = Mx('gf5'), gc = Mx('gc5');
 if (pts) { C.push([`${pts.n}: ${d.L.n} ${pts.l} y ${d.V.n} ${pts.v}.`, 'estadistica', 'medido', 'Partidos anteriores', '']); if (Math.abs(pts.l - pts.v) >= 4) C.push([`${pts.l > pts.v ? d.L.n : d.V.n} llegaba en mejor momento.`, 'interpretacion', '', 'Puntos recientes', 'Calidad de los rivales enfrentados']); }
 if (gf) C.push([`Goles a favor por partido en ese tramo: ${d.L.n} ${n1(gf.l)}, ${d.V.n} ${n1(gf.v)}.`, 'estadistica', 'medido', 'Partidos anteriores', '']);
 if (gc) C.push([`Goles en contra por partido en ese tramo: ${d.L.n} ${n1(gc.l)}, ${d.V.n} ${n1(gc.v)}.`, 'estadistica', 'medido', 'Partidos anteriores', '']);
 C.push([`El planteo táctico explica el resultado.`, 'hipotesis', '', 'Ninguna con estos datos', 'Eventos del partido (no hay licencia para clubes todavía)']);
 C.push([`Reconstrucción de una jugada en la pizarra.`, 'ilustrativo', 'ilustrativo', 'Dibujo del creador', 'Video o tracking autorizado']);
 return {key: 'cl-' + m.id, titulo: `${d.L.n} ${d.jugado ? d.gl + '-' + d.gv : 'vs'} ${d.V.n}`, aviso: `${d.comp} · ${String(d.fecha).slice(0, 10)}`, etiqueta: d.etiqueta, L: d.L.n, V: d.V.n, gl: d.gl, gv: d.gv, stats: d.metricas.map(x => [x.n, x.l, x.v, 'medido', x.d]), C,
  falta: ['Eventos del partido: remates, pases y zonas (no hay licencia gratis para clubes todavía)', 'xG', 'Tracking'], fuente: 'football-data.org (plan gratis, con atribución). Cálculo AnalyticData.', partido: m}; }
/* ---------- decisiones del creador (no se pisan al regenerar: se guardan por texto original) ---------- */
const decDe = (A, i) => (ST.anal[A.key] ||= {dec: {}}).dec[A.C[i][0]] || {st: A.C[i][1] === 'hipotesis' ? 'desc' : 'uso'};
function setDec(A, i, o) { const D = (ST.anal[A.key] ||= {dec: {}}).dec; D[A.C[i][0]] = Object.assign(decDe(A, i), o); guardarYa(); }
const textoDe = (A, i) => decDe(A, i).txt || A.C[i][0];
function contador(A) { const c = {}; let aviso = 0; A.C.forEach((x, i) => { const d = decDe(A, i); if (d.st !== 'uso') return; c[x[1]] = (c[x[1]] || 0) + 1; if (x[1] === 'hipotesis' && !/\?\s*$/.test(textoDe(A, i).trim())) aviso++; }); return {c, aviso}; }
/* ---------- vista ---------- */
function vAnalisis() { const F = UI.an.fuente; if (F === 'ej' && !UI.an.A) UI.an.A = anEjemplo(); if (F === 'wc' && !UI.an.idx && !UI.an.ld) { UI.an.ld = 1; wyIndex().then(x => { UI.an.idx = x; if (/creator-analisis/.test(location.hash)) render(); }).catch(() => aviso('No se pudo cargar la lista del Mundial 2018.')); } const A = UI.an.A;
 const sel = F === 'ej' ? '<p class="cs-nota">Un partido inventado para aprender a usar la pantalla.</p>' : F === 'wc' ? (UI.an.idx ? `<label class="cs-lab">Partido del Mundial 2018<select data-cs="anwc"><option value="">Elegí un partido…</option>${UI.an.idx.partidos.map(p => `<option value="${p.id}" ${String(UI.an.id) === String(p.id) ? 'selected' : ''}>${h(p.l)} ${p.gl}-${p.gv} ${h(p.v)} · ${h(p.fase)}</option>`).join('')}</select></label>` : '<p class="cs-nota" id="cs-anld">Cargando los 64 partidos…</p>')
  : `<label class="cs-lab">Partido de clubes (AD Analytics)<select data-cs="ancl"><option value="">Elegí un partido…</option>${S.P.filter(x => jugado(x) && x.gl != null).slice(-60).reverse().map(x => `<option value="${x.id}" ${String(UI.an.id) === String(x.id) ? 'selected' : ''}>${h(eqN(x.l))} ${x.gl}-${x.gv} ${h(eqN(x.v))} · ${fecha(x.f)}</option>`).join('')}</select></label>`;
 const K = A ? contador(A) : null;
 return marco('analisis', `<div class="cs-ph"><div><h1>Nuevo análisis</h1><p class="cs-sub">Sin ver el partido entero: elegís el partido, mirás los datos con su origen, decidís qué conclusiones usar y Creator arma el guion y el video.</p></div></div>
 <section class="cs-box an-f"><span class="cs-k">1 · Partido</span><div class="an-src" role="group" aria-label="Fuente">${[['ej', 'Ejemplo para aprender'], ['wc', 'Mundial 2018 (eventos reales)'], ['cl', 'Clubes (resultado y forma)']].map(([k, t]) => `<button type="button" data-cs="anf" data-k="${k}" aria-pressed="${F === k}">${t}</button>`).join('')}</div>${sel}</section>
 ${A ? `<section class="cs-box"><div class="an-h"><b>${h(A.titulo)}</b><span class="an-av ${A.key.startsWith('ej') ? 'fic' : ''}">${h(A.aviso)}</span></div>
 <span class="cs-k">2 · Estadísticas y de dónde salen</span><div class="tbl-w"><table class="cs-tbl an-t"><thead><tr><th>Indicador</th><th>${h(A.L)}</th><th>${h(A.V)}</th><th>Origen</th></tr></thead><tbody>${A.stats.map(([n, l, v, o, d]) => `<tr><td>${h(n)}</td><td>${fmtN(l, d)}</td><td>${fmtN(v, d)}</td><td><span class="an-o o-${o}">${OR[o]}</span></td></tr>`).join('')}</tbody></table></div><p class="cs-nota">Fuente: ${h(A.fuente)}</p></section>
 <section class="cs-box"><span class="cs-k">3 · Conclusiones: decidí cuáles usar</span><p class="cs-nota">Cada frase dice qué tipo de afirmación es. Las hipótesis empiezan descartadas: si las usás, van como pregunta. Tus decisiones se guardan aunque vuelvas a generar.</p>
 <ol class="an-c">${A.C.map((x, i) => { const d = decDe(A, i); return `<li class="an-i st-${d.st}"><div class="an-lb"><span class="an-a a-${x[1]}">${AF[x[1]]}</span>${x[2] && x[1] !== 'ilustrativo' ? `<span class="an-o o-${x[2]}">${OR[x[2]]}</span>` : ''}</div>
  ${UI.an.ed === i ? `<textarea class="an-tx" data-i="${i}" rows="2">${h(textoDe(A, i))}</textarea><div class="cs-row"><button type="button" class="cs-btn sm pri" data-cs="anguardar" data-i="${i}">Guardar</button><button type="button" class="cs-btn sm" data-cs="anorig" data-i="${i}">Volver al texto original</button></div>` : `<p class="an-p">${h(textoDe(A, i))}${d.txt ? ' <em class="cs-nota">(editada)</em>' : ''}</p>`}
  <p class="cs-nota">Evidencia: ${h(x[3])}${x[4] ? ` · Para afirmarlo con más fuerza falta: ${h(x[4])}` : ''}</p>
  <div class="an-bt" role="group" aria-label="Decisión"><button type="button" data-cs="andec" data-i="${i}" data-k="uso" aria-pressed="${d.st === 'uso'}">Uso</button><button type="button" data-cs="andec" data-i="${i}" data-k="desc" aria-pressed="${d.st === 'desc'}">Descarto</button><button type="button" data-cs="anedit" data-i="${i}">Edito</button></div></li>`; }).join('')}</ol>
 <p class="cs-row"><button type="button" class="cs-btn sm" data-cs="anregen">Volver a generar</button></p></section>
 <section class="cs-box"><span class="cs-k">4 · Información que falta</span><ul class="cs-ul no">${A.falta.map(t => `<li>${h(t)}</li>`).join('')}</ul><p class="cs-nota">Con estos datos algunas hipótesis podrían pasar a interpretación. Nunca cambian solas.</p></section>
 <section class="cs-box"><span class="cs-k">5 · Tu guion y tu video</span><p class="an-k">Vas a usar: ${Object.entries(K.c).map(([k, n]) => `<span class="an-a a-${k}">${AF[k]} ${n}</span>`).join(' ') || 'ninguna frase todavía'}</p>${K.aviso ? `<p class="cs-alert warn">Tenés ${K.aviso} hipótesis escrita${K.aviso > 1 ? 's' : ''} como afirmación. En el guion van como pregunta (“¿…?”) para no presentarlas como un hecho.</p>` : ''}
 <div class="an-src" role="group" aria-label="Duración">${DURS_AN.map(([s, t]) => `<button type="button" data-cs="andur" data-s="${s}" aria-pressed="${UI.an.dur === s}">${t}</button>`).join('')}</div><p class="cs-nota">${UI.an.dur <= 90 ? 'Corto y vertical (9:16): Shorts, Reels, TikTok.' : 'Largo y horizontal (16:9): YouTube.'}</p>
 <details class="an-g" open><summary>Guion sugerido (contexto → dato clave → lectura → duda abierta → pizarra → cierre)</summary><pre class="an-pre">${h(guionAn(A))}</pre></details>
 <p class="cs-row"><button type="button" class="cs-btn pri" data-cs="anvideo">${I('film', 16)} Crear el video con este guion</button></p></section>` : ''}`); }
function guionAn(A) { const U = A.C.map((x, i) => ({x, i, t: textoDe(A, i).trim()})).filter(o => decDe(A, o.i).st === 'uso'), por = k => U.filter(o => o.x[1] === k);
 const q = t => /\?\s*$/.test(t) ? t : `¿${t.replace(/[.\s]+$/, '')}?`, P = [];
 if (por('hecho').length) P.push(por('hecho').map(o => o.t).join(' ')); if (por('estadistica').length) P.push(por('estadistica').map(o => o.t).join(' '));
 if (por('interpretacion').length) P.push(por('interpretacion').map(o => o.t).join(' ')); if (por('hipotesis').length) P.push('Queda una pregunta abierta: ' + por('hipotesis').map(o => q(o.t)).join(' '));
 if (por('ilustrativo').length) P.push('Lo vemos en la pizarra: es una reconstrucción ilustrativa, no la jugada real.');
 P.push(A.key.startsWith('ej') ? 'Este fue un ejemplo ficticio para aprender a usar Creator Studio.' : '¿Vos qué viste? Te leo en los comentarios.'); return P.join('\n\n'); }
async function anCrearVideo() { const A = UI.an.A; if (!A) return; const K = contador(A); if (!Object.keys(K.c).length) { aviso('Elegí al menos una conclusión con “Uso”.'); return; }
 const dur = UI.an.dur, fmt = dur <= 90 ? '9:16' : '16:9', usa = k => A.C.some((x, i) => x[1] === k && decDe(A, i).st === 'uso');
 const p = nuevoProyecto({nombre: (A.key.startsWith('ej') ? 'Ejemplo ficticio · ' : '') + A.titulo, partido: A.partido || null, plantilla: 'blanco', formato: fmt, tono: 'tactico'});
 if (!A.partido) p.partido = {fuente: A.key.startsWith('ej') ? 'demo' : 'real', id: A.key, etiqueta: A.etiqueta, comp: A.aviso, fecha: new Date().toISOString(), jugado: true, L: {n: A.L, nl: A.L, t: A.L.slice(0, 3).toUpperCase()}, V: {n: A.V, nl: A.V, t: A.V.slice(0, 3).toUpperCase()}, gl: A.gl, gv: A.gv,
  metricas: A.stats.map(([n, l, v, o, d], j) => ({k: 'an' + j, n: n + (o === 'aproximado' ? ' · aproximado' : o === 'modelo' ? ' · modelo' : ''), l, v, d})), forma: {l: [], v: []}, cobertura: {eventos: A.key.startsWith('wc'), tracking: false, resultado: true, forma: false}, capturado: new Date().toISOString()};
 const E = [escena('portada'), escena('datos')]; if (usa('interpretacion')) E.push(escena('texto')); if (usa('hipotesis')) E.push(escena('texto')); if (usa('ilustrativo')) E.push(escena('pizarra', {jugada: 'profundidad'})); E.push(escena('cierre'));
 p.escenas = E; p.guion = guionAn(A); repartirGuion(p, true); p.escenas.forEach(e => { if (e.tipo === 'portada') e.titulo = p.nombre; });
 const tt = total(p), f = clamp(dur, 15, 600) / tt; p.escenas.forEach(e => { e.dur = clamp(Math.round(e.dur * f * 2) / 2, 2, 120); }); p.objetivo = dur;
 p.analisis = {key: A.key, fuente: A.fuente, usadas: A.C.map((x, i) => ({t: textoDe(A, i), af: x[1], or: x[2], st: decDe(A, i).st}))}; origenDe(p); guardarVersion(p, 'Armado desde Nuevo análisis'); guardarYa(); ST.actual = p.id; irEditor();
 setTimeout(() => aviso('Video armado con tus conclusiones. Grabá tu voz con el teleprompter o en Grabar narración, y exportá.'), 300); }
async function anCargar() { const F = UI.an.fuente; try { if (F === 'ej') UI.an.A = anEjemplo(); else if (F === 'wc') { UI.an.idx ||= await wyIndex(); UI.an.A = UI.an.id ? anMundial(await wyPartido(UI.an.id)) : null; } else { const m = UI.an.id ? S.byId.get(+UI.an.id) : null; UI.an.A = m ? anClub(m) : null; } }
 catch (e) { UI.an.A = null; aviso('No se pudieron cargar los datos de ese partido.'); } if (/creator-analisis/.test(location.hash)) render(); }
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs')) return; const a = b.dataset.cs, A = UI.an.A;
 if (a === 'anf') { UI.an.fuente = b.dataset.k; UI.an.id = null; UI.an.A = null; UI.an.ed = null; await anCargar(); return; }
 if (a === 'andec' && A) { setDec(A, +b.dataset.i, {st: b.dataset.k}); render(); return; }
 if (a === 'anedit') { UI.an.ed = +b.dataset.i; render(); setTimeout(() => $q('.an-tx')?.focus(), 50); return; }
 if (a === 'anguardar' && A) { const t = $q(`.an-tx[data-i="${b.dataset.i}"]`)?.value.trim(); setDec(A, +b.dataset.i, {txt: t && t !== A.C[+b.dataset.i][0] ? t : undefined, st: 'uso'}); UI.an.ed = null; render(); return; }
 if (a === 'anorig' && A) { setDec(A, +b.dataset.i, {txt: undefined}); UI.an.ed = null; render(); return; }
 if (a === 'anregen') { await anCargar(); aviso('Conclusiones generadas de nuevo. Tus decisiones y ediciones se mantienen.'); return; }
 if (a === 'andur') { UI.an.dur = +b.dataset.s; render(); return; }
 if (a === 'anvideo') { b.disabled = true; await anCrearVideo(); return; } });
document.addEventListener('change', async ev => { const t = ev.target; if (!t.closest?.('.cs')) return; if (t.dataset.cs === 'anwc' || t.dataset.cs === 'ancl') { UI.an.id = t.value || null; UI.an.ed = null; await anCargar(); } });
NAV.splice(NAV.findIndex(n => n[0] === 'etapas'), 0, ['analisis', 'chart', 'Nuevo análisis']);
HERR.push(['nuevoan', 'ini', '.ar2-go a[href="#creator-analisis"]', 'Nuevo análisis', 'Arma un video de análisis sin ver el partido entero: datos con su origen, conclusiones que vos elegís y guion listo.', 'Ahorrás horas de ver partidos y no confundís hechos con opiniones.', 'A', 'Separar hecho, estadística, interpretación e hipótesis da credibilidad al análisis.']);
if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Nuevo análisis': 'New analysis', 'Uso': 'Use', 'Descarto': 'Discard', 'Edito': 'Edit', 'Hecho': 'Fact', 'Estadística': 'Statistic', 'Interpretación': 'Interpretation', 'Hipótesis': 'Hypothesis', 'Ilustrativo': 'Illustrative', 'Medido': 'Measured', 'Aproximado': 'Approximate', 'Modelo': 'Model', 'Ejemplo para aprender': 'Learning example', 'Mundial 2018 (eventos reales)': 'World Cup 2018 (real events)', 'Clubes (resultado y forma)': 'Clubs (result and form)', 'Volver a generar': 'Generate again', 'Crear el video con este guion': 'Create the video with this script', 'Información que falta': 'Missing information'});
const css10 = document.createElement('style'); css10.textContent = `
.an-src{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.an-src button,.an-bt button{min-height:38px;padding:4px 12px;border-radius:999px;border:1px solid #2A3443;background:transparent;color:inherit;font:inherit;font-size:.85rem;cursor:pointer}.an-src button[aria-pressed="true"]{background:#8B5CF6;border-color:#8B5CF6;color:#fff}
.an-h{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}.an-h b{font-size:1.1rem}.an-av{font-size:.78rem;padding:2px 8px;border-radius:999px;background:#1E293B}.an-av.fic{background:#7C2D12;color:#FED7AA;font-weight:700}
.an-c{list-style:none;margin:6px 0;padding:0;display:flex;flex-direction:column;gap:8px}.an-i{border:1px solid #2A3443;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:4px;min-width:0}.an-i.st-desc{opacity:.6}.an-i.st-desc .an-p{text-decoration:line-through}.an-p{margin:0;font-weight:600;overflow-wrap:anywhere}.an-i .cs-nota{margin:0}
.an-lb{display:flex;gap:6px;flex-wrap:wrap}.an-a,.an-o{display:inline-block;font-size:.72rem;font-weight:700;padding:1px 8px;border-radius:999px}.a-hecho{background:#14532D;color:#BBF7D0}.a-estadistica{background:#1E3A8A;color:#BFDBFE}.a-interpretacion{background:#4C1D95;color:#DDD6FE}.a-hipotesis{background:#78350F;color:#FDE68A}.a-ilustrativo{background:#334155;color:#E2E8F0}
.an-o{background:transparent;border:1px solid #475569;color:#CBD5E1}.o-modelo{border-color:#38BDF8;color:#7DD3FC}.o-aproximado{border-color:#F59E0B;color:#FCD34D}.o-ficticio{border-color:#FB923C;color:#FDBA74}
.an-bt{display:flex;flex-wrap:wrap;gap:6px}.an-bt button[aria-pressed="true"][data-k="uso"]{background:#22C55E;border-color:#22C55E;color:#04110A}.an-bt button[aria-pressed="true"][data-k="desc"]{background:#475569;border-color:#475569;color:#fff}
.an-tx{width:100%;box-sizing:border-box;font:inherit;border-radius:10px;padding:8px}.an-k{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.an-pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:.9rem;margin:6px 0;padding:8px;border-radius:10px;background:#0F172A}
.an-t td:nth-child(2),.an-t td:nth-child(3){font-variant-numeric:tabular-nums}`; document.head.appendChild(css10);

/* ---------- v112: editor con dirección visual de estudio (referencia 5 de FAVIO, 4-dic-2026) ----------
   Tira de escenas con miniaturas, capas del proyecto con ojo, pestañas en la columna derecha, datos del partido vinculados con su origen,
   panel "Vista previa y exportación" (16:9 y 9:16 a la vez, video MP4, imagen PNG del cuadro actual, proyecto AD). Respeta los niveles.
   Sin fotos de jugadores ni escudos: todo se dibuja con el motor propio. */
UI.edTab ||= 'guion';
const inicioEsc = (p, i) => p.escenas.slice(0, i).reduce((a, e) => a + e.dur, 0);
function tiraEscenas(p) { const W = 160, H = Math.round(W * (p.formato === '9:16' ? 16 / 9 : p.formato === '1:1' ? 1 : 9 / 16));
 return `<div class="es-tira" role="listbox" aria-label="Escenas">${p.escenas.map((e, i) => `<button type="button" class="es-m ${UI.sel === i ? 'on' : ''}" data-cs="essel" data-i="${i}" role="option" aria-selected="${UI.sel === i}"><canvas class="es-cv" data-i="${i}" width="${W}" height="${H}" aria-hidden="true"></canvas><span><b>${String(i + 1).padStart(2, '0')}</b> ${h((TIPOS[e.tipo] || [e.tipo])[0])}</span><small>${mmss0(e.dur)}</small></button>`).join('')}<button type="button" class="es-m es-add" data-cs="esadd" aria-label="Agregar escena">${I('plus', 22)}<span>Agregar</span></button></div>`; }
function pintarMiniaturas(p) { document.querySelectorAll('.es-cv').forEach(cv => { const i = +cv.dataset.i, e = p.escenas[i]; if (!e) return; try { dibujar(cv.getContext('2d'), p, inicioEsc(p, i) + Math.min(e.dur * .6, e.dur - .05), cv.width, cv.height); } catch (err) {} }); }
const CAPAS = [['subt', 'Subtítulos', p => !!p.subt, (p, v) => { p.subt = v; }], ['narr', 'Narración (tu voz)', p => !!p.narr && !p.narr.mute, (p, v) => { if (p.narr) p.narr.mute = !v; }, p => !p.narr], ['marca', 'Firma AnalyticData', () => !!ST.marca.marcaAgua, (p, v) => { ST.marca.marcaAgua = v; }]];
const CAPAS_PIZ = [['flechas', 'Flechas'], ['tray', 'Trayectorias']];
function panelCapas(p) { const e = p.escenas[UI.sel];
 return `<section class="ed-p ed-capas" id="cs-capas"><h3>Capas del proyecto</h3><ul class="cp-l">${CAPAS.map(([k, t, get, , dis]) => `<li><span>${t}</span><button type="button" class="cp-ojo" data-cs="capa" data-k="${k}" aria-pressed="${get(p)}" ${dis?.(p) ? 'disabled' : ''} aria-label="${get(p) ? 'Ocultar' : 'Mostrar'} ${t}">${I(get(p) ? 'eye' : 'eyeoff', 16)}</button></li>`).join('')}
 ${e?.tipo === 'pizarra' ? CAPAS_PIZ.map(([k, t]) => `<li class="cp-s"><span>${t} · escena ${UI.sel + 1}</span><button type="button" class="cp-ojo" data-cs="capaz" data-k="${k}" aria-pressed="${!!e[k]}" aria-label="${e[k] ? 'Ocultar' : 'Mostrar'} ${t}">${I(e[k] ? 'eye' : 'eyeoff', 16)}</button></li>`).join('') : ''}
 <li class="cp-s"><span>Rótulos de origen del dato</span><span class="cp-fijo" title="Siempre visibles: separan hechos, modelos e ilustraciones">Siempre</span></li></ul></section>`; }
function panelDatos(p) { const d = p.partido; if (!d?.metricas?.length) return '';
 return `<section class="ed-p ed-dv" id="cs-datosv"><h3>Datos del partido (vinculados)</h3><p class="cs-nota">${h(d.etiqueta || '')}</p><table class="cs-tbl"><tbody>${d.metricas.slice(0, 8).map(m => `<tr><td>${h(m.n)}</td><td>${fmtN(m.l, m.d)} – ${fmtN(m.v, m.d)}</td></tr>`).join('')}</tbody></table>
 ${d.fuente === 'real' && typeof d.id === 'number' ? `<button type="button" class="cs-btn sm" data-cs="dvact">Actualizar datos</button>` : `<p class="cs-nota">${d.fuente === 'demo' ? 'Datos ficticios: no se actualizan.' : 'Datos fijos de este análisis.'}</p>`}</section>`; }
function panelExpo(p) { const r = UI.exp?.res || 720;
 return `<section class="ed-p ed-expo" id="cs-expo"><h3>Vista previa y exportación</h3><div class="ex-pv"><figure><canvas id="cs-pv169" width="320" height="180" aria-label="Vista previa horizontal 16:9"></canvas><figcaption>Horizontal 16:9</figcaption></figure><figure class="v"><canvas id="cs-pv916" width="135" height="240" aria-label="Vista previa vertical 9:16"></canvas><figcaption>Vertical 9:16</figcaption></figure></div>
 <span class="cs-k">Exportar como</span><div class="ex-g"><button type="button" data-cs="exvid">${I('film', 20)}<span>Video</span><small>MP4</small></button><button type="button" data-cs="expng">${I('img', 20)}<span>Imagen</span><small>PNG</small></button><button type="button" data-cs="exproy">${I('folder', 20)}<span>Proyecto</span><small>AD</small></button></div>
 <label class="cs-lab">Resolución<select data-cs="exres"><option value="720" ${r === 720 ? 'selected' : ''}>720p (más liviano)</option><option value="1080" ${r === 1080 ? 'selected' : ''}>1080p (Full HD)</option></select></label>
 <label class="cs-chk"><input type="checkbox" data-cs="exdual" ${UI.exp?.dual ? 'checked' : ''}> Exportar 16:9 y 9:16 a la vez</label><p class="cs-nota" id="cs-exmsg"></p></section>`; }
function pintarPrevias(p) { [['#cs-pv169'], ['#cs-pv916']].forEach(([s]) => { const cv = $q(s); if (!cv) return; try { dibujar(cv.getContext('2d'), p, UI.t, cv.width, cv.height); } catch (e) {} }); }
function edEstudio() { const p = proy(), ed = $q('#cs-ed'); if (!p || !ed) return; const nv = nivelAct();
 const tl = $q('#cs-tl'); if (tl && !ed.querySelector('.es-tira')) { tl.insertAdjacentHTML('beforebegin', tiraEscenas(p)); }
 const L = ed.querySelector('.ed-l'), R = ed.querySelector('.ed-r'), G = ed.querySelector('.ed-grid');
 if (L && !L.querySelector('#cs-capas') && nv >= 1) L.insertAdjacentHTML('beforeend', panelCapas(p));
 if (G && !G.querySelector('#cs-expo')) { G.insertAdjacentHTML('beforeend', `<div class="ed-x">${panelExpo(p)}</div>`); G.classList.add('ed-4'); }
 if (R && !R.querySelector('.ed-tabs')) { const S = [['guion', 'Guion', '#cs-guion'], ['narr', 'Narración', '#cs-p-narr'], ['datos', 'Datos', '#cs-datosv']]; if (nv >= 2 && !R.querySelector('#cs-datosv')) R.insertAdjacentHTML('beforeend', panelDatos(p));
  const vis = S.filter(s => R.querySelector(s[2])); if (!vis.some(s => s[0] === UI.edTab)) UI.edTab = vis[0]?.[0] || 'guion';
  R.insertAdjacentHTML('afterbegin', `<div class="ed-tabs" role="tablist" aria-label="Panel de edición">${vis.map(([k, t]) => `<button type="button" role="tab" data-cs="edtab" data-k="${k}" aria-selected="${UI.edTab === k}">${t}</button>`).join('')}</div>`);
  vis.forEach(([k, , s]) => R.querySelector(s)?.classList.toggle('tab-off', k !== UI.edTab)); R.querySelectorAll('.ed-ia').forEach(x => x.classList.toggle('tab-off', UI.edTab !== 'guion')); }
 /* "?" de la biblioteca: uno solo en el título */ const lib = ed.querySelector('.ed-lib'); if (lib) { lib.querySelectorAll(':scope > .hx').forEach(x => x.remove()); const h3 = lib.closest('.ed-p')?.querySelector('h3'); if (h3 && !h3.querySelector('.hx')) h3.insertAdjacentHTML('beforeend', botonHx('add-ini', 'Escenas')); }
 pintarMiniaturas(p); pintarPrevias(p); }
/* refresco de las vistas previas al reproducir o mover el cursor */
const frame0 = frame; frame = function () { frame0(); const p = proy(); if (p && $q('#cs-pv169')) pintarPrevias(p); };
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs')) return; const a = b.dataset.cs, p = proy();
 if (a === 'essel' && p) { UI.sel = +b.dataset.i; UI.t = inicioEsc(p, UI.sel) + .01; pintarEditor(); return; }
 if (a === 'esadd') { const lib = $q('.ed-lib'); lib?.scrollIntoView({behavior: 'smooth', block: 'center'}); lib?.closest('.ed-p')?.classList.add('flash'); setTimeout(() => lib?.closest('.ed-p')?.classList.remove('flash'), 900); return; }
 if (a === 'capa' && p) { const c = CAPAS.find(x => x[0] === b.dataset.k); if (!c) return; commit(p); c[3](p, !c[2](p)); guardarYa(); pintarEditor(); return; }
 if (a === 'capaz' && p) { const e = p.escenas[UI.sel]; if (!e) return; commit(p); e[b.dataset.k] = !e[b.dataset.k]; guardarYa(); pintarEditor(); return; }
 if (a === 'edtab') { UI.edTab = b.dataset.k; pintarEditor(); return; }
 if (a === 'dvact' && p?.partido?.id) { const m = S.byId.get(p.partido.id); if (!m) { aviso('Ese partido ya no está en la base de Analytic.'); return; } commit(p); p.partido = datosPartido(m); guardarYa(); pintarEditor(); aviso('Datos actualizados desde AD Analytics.'); return; }
 if (a === 'exvid') { $q('[data-cs="exportar"]')?.click(); return; }
 if (a === 'expng' && p) { const [W, H] = dims(p.formato, UI.exp?.res || 720), cv = document.createElement('canvas'); cv.width = W; cv.height = H; await precargarFotos(p); dibujar(cv.getContext('2d'), p, UI.t, W, H); const bl = await new Promise(ok => cv.toBlob(ok, 'image/png')); const m = await guardarEnDispositivo(bl, `${(p.nombre || 'cuadro').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 50) || 'cuadro'}_${mmss0(UI.t).replace(':', 'm')}s.png`); const x = $q('#cs-exmsg'); if (x) x.textContent = `Imagen ${W}×${H} del segundo ${mmss0(UI.t)}. ${m}`; return; }
 if (a === 'exproy' && p) { const copia = JSON.parse(JSON.stringify(p)); copia.formatoArchivo = 'AnalyticData Creator Studio · proyecto v1 (sin fotos, videos ni audio: quedan en tu dispositivo)'; const bl = new Blob([JSON.stringify(copia, null, 1)], {type: 'application/json'}); const m = await guardarEnDispositivo(bl, `${(p.nombre || 'proyecto').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 50) || 'proyecto'}.adproj.json`); const x = $q('#cs-exmsg'); if (x) x.textContent = `Proyecto guardado (texto, escenas y datos; sin tus archivos). ${m}`; return; } });
document.addEventListener('change', ev => { const t = ev.target; if (!t.closest?.('#cs-expo')) return; UI.exp ||= {res: 720}; if (t.dataset.cs === 'exres') UI.exp.res = +t.value; if (t.dataset.cs === 'exdual') UI.exp.dual = t.checked; });
HERR.push(['tira', 'ini', '.es-tira', 'Tira de escenas', 'Muestra cada escena en miniatura, en orden. Tocá una para editarla.', 'Ves todo el video de un vistazo.', 'M', 'Te ayuda a detectar escenas repetidas o largas.'],
 ['capas', 'bas', '#cs-capas', 'Capas del proyecto', 'Muestra u oculta partes del video: subtítulos, tu voz, la firma y, en las pizarras, flechas y trayectorias.', 'Probás versiones más limpias o más cargadas sin borrar nada.', 'M', 'Menos elementos en pantalla suele hacer el mensaje más claro. Los rótulos de origen del dato no se pueden ocultar.'],
 ['expo', 'ini', '#cs-expo', 'Vista previa y exportación', 'Ves cómo queda en horizontal y vertical a la vez y exportás video, imagen del cuadro actual o el proyecto.', 'Un mismo trabajo sirve para YouTube y para Reels o TikTok.', 'A', 'Publicar el formato correcto en cada red evita bandas negras y recortes.'],
 ['datosv', 'med', '#cs-datosv', 'Datos del partido vinculados', 'Los números que usa el video, con su fuente. Si el partido es real, se actualizan desde AD Analytics.', 'Tus cifras siempre coinciden con la base.', 'A', 'Evita publicar un dato viejo o mal copiado.']);
if (!ICS.eye) ICS.eye = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/>';
if (!ICS.eyeoff) ICS.eyeoff = '<path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s3.6 6 10 6a9.7 9.7 0 0 0 4.3-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
if (!ICS.img) ICS.img = '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="2" fill="currentColor"/><path d="M4 18l5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="2"/>';
if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Capas del proyecto': 'Project layers', 'Subtítulos': 'Subtitles', 'Narración (tu voz)': 'Narration (your voice)', 'Firma AnalyticData': 'AnalyticData signature', 'Rótulos de origen del dato': 'Data origin labels', 'Siempre': 'Always', 'Datos del partido (vinculados)': 'Match data (linked)', 'Actualizar datos': 'Refresh data', 'Vista previa y exportación': 'Preview and export', 'Horizontal 16:9': 'Landscape 16:9', 'Vertical 9:16': 'Portrait 9:16', 'Exportar como': 'Export as', 'Imagen': 'Image', 'Proyecto': 'Project', 'Resolución': 'Resolution', 'Exportar 16:9 y 9:16 a la vez': 'Export 16:9 and 9:16 at once', 'Guion': 'Script', 'Narración': 'Narration', 'Datos': 'Data', 'Agregar': 'Add'});
const css11 = document.createElement('style'); css11.textContent = `
.es-tira{display:flex;gap:8px;overflow-x:auto;padding:8px 2px;margin:8px 0;scroll-snap-type:x proximity;max-width:100%}.es-m{flex:0 0 auto;width:124px;display:flex;flex-direction:column;gap:4px;padding:6px;border-radius:12px;border:1px solid #2A3443;background:#0F172A;color:inherit;font:inherit;cursor:pointer;scroll-snap-align:start;text-align:left}.es-m.on{border-color:#22D3EE;box-shadow:0 0 0 2px #22D3EE55}
.es-cv{width:100%;height:70px;object-fit:contain;background:#000;border-radius:8px;display:block}.es-m span{font-size:.78rem;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.es-m b{color:#22D3EE}.es-m small{font-size:.72rem;opacity:.75}.es-add{align-items:center;justify-content:center;border-style:dashed;min-height:110px;color:#94A3B8}
.ed-tabs{display:flex;max-width:100%;box-sizing:border-box;gap:4px;border-bottom:1px solid #2A3443;margin-bottom:8px;overflow-x:auto}.ed-tabs button{min-height:40px;padding:6px 14px;border:0;border-bottom:2px solid transparent;background:transparent;color:#94A3B8;font:inherit;font-weight:600;cursor:pointer}.ed-tabs button[aria-selected="true"]{color:#E6EAF0;border-bottom-color:#22D3EE}.tab-off{display:none!important}
.cp-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}.cp-l li{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:8px;background:#0F172A;font-size:.88rem;min-width:0}.cp-l li span{min-width:0;overflow-wrap:anywhere}.cp-s{opacity:.92}.cp-ojo{width:36px;height:36px;border-radius:8px;border:1px solid #2A3443;background:transparent;color:#22D3EE;display:grid;place-items:center;cursor:pointer;flex:0 0 auto}.cp-ojo[aria-pressed="false"]{color:#64748B}.cp-ojo:disabled{opacity:.35;cursor:not-allowed}.cp-fijo{font-size:.75rem;color:#94A3B8}
.ed-dv .cs-tbl td:last-child{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.ex-pv{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap}.ex-pv figure{margin:0;display:flex;flex-direction:column;gap:4px;flex:1 1 160px;min-width:0}.ex-pv figure.v{flex:0 0 96px}.ex-pv canvas{width:100%;height:auto;border-radius:8px;border:1px solid #22D3EE66;background:#000}.ex-pv figcaption{font-size:.75rem;opacity:.85}
.ex-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:6px 0 8px}.ex-g button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:10px;border:1px solid #2A3443;background:#0F172A;color:inherit;font:inherit;font-size:.82rem;cursor:pointer;min-height:64px}.ex-g button:hover{border-color:#22D3EE}.ex-g small{font-size:.7rem;opacity:.75}
.ed-x{min-width:0;display:flex;flex-direction:column;gap:12px}.ed-tr{flex-wrap:wrap;row-gap:6px}.ed-tr #cs-scrub{flex:1 1 120px;min-width:100px}
@media(min-width:1500px){.ed-grid.ed-4{grid-template-columns:250px minmax(0,1fr) 320px 280px!important}}
@media(min-width:1180px) and (max-width:1499px){.ed-grid.ed-4 .ed-x{grid-column:1/-1}.ed-grid.ed-4 .ed-expo{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px 16px;align-items:start}.ed-grid.ed-4 .ed-expo>h3,.ed-grid.ed-4 .ed-expo>.ex-pv{grid-column:1}.ed-grid.ed-4 .ed-expo>:not(h3):not(.ex-pv){grid-column:2}}`; document.head.appendChild(css11);

/* ---------- §18 orden 4D (4-dic): todo análisis puede convertirse en contenido. Paquete común v1 por ADX ----------
   window.ADX.creatorPaquete(pkg) recibe datos estructurados (no imágenes ni video) y arma un proyecto editable.
   pkg = {v:1, tipo, titulo, fuente:{nombre, licencia}, origen, formato:'16:9'|'9:16'|'1:1', narracion, datos}
   tipos: partido · jugador · formacion · mapa_calor · evolucion · secuencia · comparacion · simulacion */
const PAQ_T = {partido: ['Partido', 'Resumen de un partido con sus números'], jugador: ['Jugador', 'Ficha de un jugador, sin foto'], formacion: ['Formación', 'El dibujo táctico en la pizarra'], mapa_calor: ['Mapa de calor', 'Dónde jugó un equipo o un jugador'],
 evolucion: ['Evolución estadística', 'Cómo cambió un número en el tiempo'], secuencia: ['Secuencia táctica', 'Una jugada paso a paso en la pizarra'], comparacion: ['Comparación', 'Dos equipos, jugadores o temporadas lado a lado'], simulacion: ['Simulación', 'Un escenario hipotético, siempre ilustrativo']};
const PAQ_OR = ['medido', 'aproximado', 'modelo', 'ilustrativo'], PAQ_PROHIB = /foto|imagen|image|img|video|vid|url|stream|transmision|logo|escudo|crest|photo|src/i;
TIPOS.calor = ['Mapa de calor', 'board', '#EF4444']; TIPOS.serie = ['Evolución (línea)', 'chart', '#3B82F6']; TIPOS.ficha = ['Ficha de jugador', 'chart', '#06B6D4'];
const pqTx = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n), pqN = v => { const x = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : null; };
function pqProhibidos(o, ruta = '', out = [], prof = 0) { if (!o || typeof o !== 'object' || prof > 4) return out; for (const k of Object.keys(o)) { if (PAQ_PROHIB.test(k)) out.push((ruta ? ruta + '.' : '') + k); else if (typeof o[k] === 'object') pqProhibidos(o[k], (ruta ? ruta + '.' : '') + k, out, prof + 1); } return out; }
/* grilla de calor: acepta g (filas = ancho, columnas = largo, valores >= 0) o puntos [[x,y],...] en 0..1, atacando a la derecha */
function pqGrilla(D) { const NX = 12, NY = 8; let g = null;
 if (Array.isArray(D.g) && D.g.length && D.g.length <= 40 && D.g.every(r => Array.isArray(r) && r.length === D.g[0].length && r.length <= 60)) g = D.g.map(r => r.map(v => Math.max(0, pqN(v) || 0)));
 else if (Array.isArray(D.puntos) && D.puntos.length) { g = Array.from({length: NY}, () => Array(NX).fill(0)); D.puntos.slice(0, 20000).forEach(q => { const x = n01(q?.[0]), y = n01(q?.[1]); if (x == null || y == null) return; g[Math.min(NY - 1, Math.floor(y * NY))][Math.min(NX - 1, Math.floor(x * NX))]++; });
  g = g.map((r, i) => r.map((_, j) => { let s = 0, w = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const rr2 = g[i + a]?.[j + b]; if (rr2 == null) continue; const k = a || b ? .5 : 1; s += rr2 * k; w += k; } return s / w; })); }
 if (!g) throw new Error('El mapa de calor necesita "g" (grilla) o "puntos".'); const mx = Math.max(...g.flat()); if (!(mx > 0)) throw new Error('El mapa de calor no tiene valores.'); return g.map(r => r.map(v => v / mx)); }
function pqEquipos(D) { const E = Array.isArray(D.equipos) ? D.equipos : [D.A, D.B]; const eq = E.slice(0, 2).map((x, i) => ({n: pqTx(x?.nombre, 40) || (i ? 'B' : 'A'), t: (pqTx(x?.sigla, 4) || pqTx(x?.nombre, 3) || (i ? 'B' : 'A')).toUpperCase(), col: hexOk(x?.color)}));
 if (eq.length < 2) throw new Error('Faltan los dos lados a comparar.'); return eq; }
function pqMetricas(D, dos) { const M = (Array.isArray(D.metricas) ? D.metricas : []).slice(0, 12).map((m, i) => dos ? {k: 'pq' + i, n: pqTx(m?.nombre, 50), l: pqN(m?.a ?? m?.l), v: pqN(m?.b ?? m?.v), d: Math.max(0, Math.min(2, pqN(m?.decimales) ?? 0))} : {n: pqTx(m?.nombre, 50), v: pqN(m?.valor), u: pqTx(m?.unidad, 10), max: pqN(m?.max), d: Math.max(0, Math.min(2, pqN(m?.decimales) ?? 0))}).filter(m => m.n && (dos ? m.l != null && m.v != null : m.v != null));
 if (!M.length) throw new Error('El paquete no trae métricas válidas.'); return M; }
function pqSerie(D) { const et = (Array.isArray(D.etiquetas) ? D.etiquetas : []).slice(0, 40).map(x => pqTx(x, 14)); const S = (Array.isArray(D.series) ? D.series : []).slice(0, 3).map(s => ({n: pqTx(s?.nombre, 30), col: hexOk(s?.color), v: (Array.isArray(s?.valores) ? s.valores : []).slice(0, et.length).map(pqN)})).filter(s => s.n && s.v.length === et.length && s.v.every(x => x != null));
 if (et.length < 2 || !S.length) throw new Error('La evolución necesita al menos 2 etiquetas y una serie con un valor por etiqueta.'); return {et, S, unidad: pqTx(D.unidad, 12)}; }
/* validación y traducción a escenas */
function paqueteAProyecto(pkg) { if (!pkg || typeof pkg !== 'object' || pkg.v !== 1) throw new Error('Formato de paquete desconocido (se espera v:1).'); if (!PAQ_T[pkg.tipo]) throw new Error('Tipo de paquete desconocido: ' + pqTx(pkg.tipo, 20));
 const D = pkg.datos && typeof pkg.datos === 'object' ? pkg.datos : {}, ign = pqProhibidos(pkg), tipo = pkg.tipo, fte = pqTx(pkg.fuente?.nombre, 120), lic = pqTx(pkg.fuente?.licencia, 60);
 let o = PAQ_OR.includes(pkg.origen) ? pkg.origen : null; if (tipo === 'simulacion') o = 'ilustrativo'; if (!fte && o !== 'ilustrativo') o = 'sin_datos'; if (!o) o = 'aproximado';
 const rot = o === 'sin_datos' ? 'Sin fuente declarada · revisá antes de publicar' : (ESCALA.origen[o]?.[0] || o) + (fte ? ' · ' + fte : '') + (lic ? ' · ' + lic : ''), paq = {o, a: o === 'ilustrativo' ? 'hipotesis' : o === 'modelo' ? 'interpretacion' : 'estadistica', rot, tipo};
 const titulo = pqTx(pkg.titulo, 80) || PAQ_T[tipo][0], fmt = ['16:9', '9:16', '1:1'].includes(pkg.formato) ? pkg.formato : '16:9', esc = [], col = {};
 const mk = (t, extra) => { const e = escena(t); Object.assign(e, extra || {}, {paq: Object.assign({}, paq)}); return e; };
 let partido = null;
 if (tipo === 'partido' || tipo === 'comparacion') { const [A, B] = pqEquipos(D), M = pqMetricas(D, true), mar = Array.isArray(D.marcador) ? D.marcador.map(pqN) : null, jug = tipo === 'partido' && mar && mar[0] != null && mar[1] != null;
  partido = {fuente: 'paquete', id: 'pq-' + uid(), etiqueta: rot, comp: pqTx(D.competicion, 40) || PAQ_T[tipo][0], fecha: pqTx(D.fecha, 30) || new Date().toISOString(), jugado: !!jug, L: {n: A.n, nl: A.n, t: A.t}, V: {n: B.n, nl: B.n, t: B.t}, gl: jug ? mar[0] : null, gv: jug ? mar[1] : null, metricas: M, cobertura: {eventos: false, tracking: false, resultado: !!jug, forma: false}, capturado: new Date().toISOString()};
  if (A.col) col.a = A.col; if (B.col) col.b = B.col; esc.push(mk('datos', {titulo: tipo === 'partido' ? 'Los números del partido' : 'Cara a cara', metricas: M.map(m => m.k), dur: clamp(4 + M.length * 1.5, 6, 16)})); }
 if (tipo === 'jugador') { const M = pqMetricas(D, false); esc.push(mk('ficha', {titulo: pqTx(D.nombre, 40) || titulo, ficha: {nombre: pqTx(D.nombre, 40) || titulo, sub: [pqTx(D.equipo, 40), pqTx(D.posicion, 20), pqTx(D.contexto, 60)].filter(Boolean).join(' · '), M}, dur: clamp(4 + M.length * 1.2, 6, 14)})); }
 if (tipo === 'mapa_calor') { const g = pqGrilla(D); esc.push(mk('calor', {titulo: pqTx(D.nombre, 50) || titulo, calor: {g, de: pqTx(D.de, 50), que: pqTx(D.que, 60) || 'Acciones', col: hexOk(D.color)}, dur: 8})); }
 if (tipo === 'evolucion') { const s = pqSerie(D); esc.push(mk('serie', {titulo, serie: s, dur: clamp(5 + s.et.length * .4, 7, 16)})); }
 if (tipo === 'formacion' || tipo === 'secuencia' || tipo === 'simulacion') { let s = D;
  if (tipo === 'formacion') { const fa = FORM[D.fa] ? D.fa : FORM[D.formacion] ? D.formacion : '4-3-3', fb = FORM[D.fb] ? D.fb : null, cmp = L => L.map(([x, y]) => [.03 + x * .75, y]), A = cmp(FORM[fa]), B = fb ? espejo(cmp(FORM[fb])) : [];
   s = {v: 1, kf: [{a: A, b: B, ball: [.5, .5]}], fa, fb: fb || '4-4-2', nombres: D.nombres, rotulo: pqTx(D.rotulo, 40) || fa, colores: D.colores}; }
  const r = escenaDesdeTactical(Object.assign({}, s, {v: 1, fuente: tipo === 'secuencia' && o !== 'ilustrativo' && /no tracking/i.test(fte) ? fte : (fte || (tipo === 'formacion' ? 'esquema de la formación' : 'escenario hipotético'))}));
  if (r.colores.a) col.a = r.colores.a; if (r.colores.b) col.b = r.colores.b;
  if (tipo === 'formacion') r.z.fijo = true; const e = mk('pizarra', {piz: r.z, titulo: tipo === 'formacion' ? 'El dibujo: ' + r.z.fa + (D.fb && FORM[D.fb] ? ' contra ' + D.fb : '') : titulo, dur: tipo === 'formacion' ? 7 : clamp(4 + r.z.kf.length * 3, 8, 24)});
  if (tipo !== 'secuencia') { e.paq.o = 'ilustrativo'; e.paq.a = tipo === 'simulacion' ? 'hipotesis' : 'hecho'; e.paq.rot = 'Ilustrativo · ' + (tipo === 'simulacion' ? 'simulación, no es una jugada real' : 'posiciones de referencia de la formación') + (fte ? ' · ' + fte : ''); }
  else if (!/no tracking/i.test(fte)) { e.paq.o = 'ilustrativo'; e.paq.rot = 'Ilustrativo · ' + (fte ? 'base: ' + fte : 'no reproduce posiciones reales'); }
  esc.push(e); }
 const narr = pqTx(pkg.narracion, 1200), P = nuevoProyecto({nombre: titulo, partido: null, plantilla: 'blanco', formato: fmt, tono: tipo === 'simulacion' || tipo === 'formacion' ? 'educativo' : 'tactico'});
 if (partido) P.partido = partido; if (col.a) P.colA = col.a; if (col.b) P.colB = col.b;
 const pt = P.escenas.find(x => x.tipo === 'portada'), ci = P.escenas.find(x => x.tipo === 'cierre'); pt.titulo = titulo; pt.tituloAuto = false;
 P.escenas.splice(1, 0, ...esc, Object.assign(escena('texto'), {titulo: 'Mi lectura', dur: 6}));
 const sec = ['[Introducción]\n' + PH, ...esc.map(e => `[${e.titulo || PAQ_T[tipo][0]}]\n` + (narr && e === esc[0] ? narr : PH)), '[Mi lectura]\n' + PH, '[Conclusión]\n' + PH]; P.guion = sec.join('\n\n');
 repartirGuion(P, true); P.escenas.forEach(e => { if (esc.includes(e) || e === pt || e === ci) e.tituloAuto = false; }); pt.titulo = titulo; esc.forEach(e => { if (e.tipo === 'pizarra' && tipo === 'formacion') e.titulo = 'El dibujo: ' + e.piz.fa; });
 P.objetivo = Math.round(total(P)); P.origen = {de: pqTx(pkg.desde, 20) || 'tactical', paquete: tipo, f: new Date().toISOString(), rot}; return {P, ign}; }
window.ADX = window.ADX || {};
window.ADX.creatorPaquete = (pkg, op = {}) => { try { const {P, ign} = paqueteAProyecto(pkg); guardarVersion(P, 'Paquete recibido: ' + PAQ_T[pkg.tipo][0]); guardarYa(); if (op.abrir !== false) irEditor();
  if (ign.length) aviso('Se ignoraron campos de imagen o video (' + ign.slice(0, 3).join(', ') + '): Creator no usa imágenes ni transmisiones sin autorización.'); return {ok: true, id: P.id, ignorados: ign}; }
 catch (err) { return {ok: false, error: err?.message || 'No se pudo leer el paquete.'}; } };
window.ADX.creatorPaqueteTipos = () => Object.keys(PAQ_T);

/* rótulos: una escena que vino en un paquete muestra el origen y la fuente que declaró el paquete */
const _rotAutoPq = rotuloAuto; rotuloAuto = (p, e) => e && e.paq ? {a: e.paq.a, o: e.paq.o === 'sin_datos' ? null : e.paq.o} : _rotAutoPq(p, e);

/* ---------- dibujo de escenas nuevas: calor, serie, ficha ---------- */
function pqTitulo(c, e, b, u, vert, def) { c.fillStyle = '#F8FAFC'; c.font = FT(800, (vert ? 40 : 32) * u); c.textAlign = 'left'; const L = wrap(c, e.titulo || def, b.w).slice(0, 2); L.forEach((l, i) => c.fillText(l, b.x, b.y + 34 * u + i * 40 * u)); return b.y + 34 * u + (L.length - 1) * 40 * u; }
const pqMezcla = (a, b, t) => { const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return A.map((x, i) => Math.round(x + (B[i] - x) * t)); };
const pqRampa = v => v < .5 ? pqMezcla('#22C55E', '#FACC15', v * 2) : pqMezcla('#FACC15', '#EF4444', (v - .5) * 2);
function escCalor(c, p, e, lt, k, b, u, tin, vert) { const Z = e.calor; pqTitulo(c, e, b, u, vert, 'Mapa de calor');
 const bb = {x: b.x, y: b.y + (vert ? 30 : 10) * u, w: b.w, h: b.h - (vert ? 70 : 40) * u}, K = cancha(bb, vert, u); dibCancha(c, K, vert, u);
 if (!Z || !Array.isArray(Z.g) || !Z.g.length) { c.font = F(600, 20 * u); c.fillStyle = '#AAB4C3'; c.textAlign = 'center'; c.fillText('Llega desde AD Tactical o desde Nuevo análisis.', K.x + K.w / 2, K.y + K.hh / 2); return; }
 const g = Z.g, ny = g.length, nx = g[0].length, a = easeOut((lt - .25) / .9);
 c.save(); for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const v = g[i][j]; if (v < .14) continue; const [x1, y1] = K.P(j / nx, i / ny), [x2, y2] = K.P((j + 1) / nx, (i + 1) / ny), [r, gg, bl] = pqRampa(v);
  c.fillStyle = `rgba(${r},${gg},${bl},${((.1 + .72 * v * v) * a).toFixed(3)})`; c.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1) + .6, Math.abs(y2 - y1) + .6); } c.restore();
 /* dirección de ataque y leyenda */
 const [ax1, ay1] = K.P(.38, 1.06), [ax2, ay2] = K.P(.62, 1.06); c.save(); c.strokeStyle = 'rgba(241,245,249,.7)'; c.fillStyle = 'rgba(241,245,249,.7)'; c.lineWidth = 2 * u;
 if (vert) { const x = K.x + K.w + 14 * u; c.beginPath(); c.moveTo(x, K.y + K.hh * .62); c.lineTo(x, K.y + K.hh * .38); c.stroke(); c.beginPath(); c.moveTo(x, K.y + K.hh * .38 - 8 * u); c.lineTo(x - 6 * u, K.y + K.hh * .38 + 2 * u); c.lineTo(x + 6 * u, K.y + K.hh * .38 + 2 * u); c.fill(); }
 c.restore();
 const lw = Math.min(vert ? 220 * u : 150 * u, b.w * (vert ? .5 : .28)), lx = b.x + b.w - lw, ly = Math.min(b.y + b.h - 6 * u, K.y + K.hh + (vert ? 34 : 40) * u), gr = c.createLinearGradient(lx, 0, lx + lw, 0); gr.addColorStop(0, 'rgba(34,197,94,.35)'); gr.addColorStop(.5, 'rgba(250,204,21,.7)'); gr.addColorStop(1, 'rgba(239,68,68,.85)');
 c.fillStyle = gr; rr(c, lx, ly - 10 * u, lw, 10 * u, 5 * u); c.fill(); c.font = F(600, 13 * u); c.fillStyle = '#AAB4C3'; c.textAlign = 'left'; c.fillText('menos', lx, ly + 10 * u); c.textAlign = 'right'; c.fillText('más', lx + lw, ly + 10 * u);
 c.textAlign = 'left'; c.font = F(700, 15 * u); c.fillStyle = Z.col || p.colA; const sub = [Z.de, Z.que].filter(Boolean).join(' · ') + (vert ? '' : ' · ataca →'); c.font = F(700, (vert ? 20 : 15) * u); const mxw = lx - b.x - 16 * u; let st = sub; while (st.length > 8 && c.measureText(st).width > mxw) st = st.slice(0, -2); if (st !== sub) st = st.trim() + '…'; c.fillText(st, b.x, ly + 4 * u); }
function escSerie(c, p, e, lt, k, b, u, tin, vert) { const Z = e.serie; let y0 = pqTitulo(c, e, b, u, vert, 'Evolución') + 30 * u;
 if (!Z || !Z.S?.length) { c.font = F(600, 20 * u); c.fillStyle = '#AAB4C3'; c.fillText('Llega desde AD Tactical o desde Nuevo análisis.', b.x, y0 + 30 * u); return; }
 const cols = [p.colA, p.colB, '#A78BFA'], S = Z.S.map((s, i) => Object.assign({}, s, {col: s.col || cols[i]}));
 /* leyenda */
 c.font = F(700, 16 * u); let lx = b.x; S.forEach(s => { c.fillStyle = s.col; rr(c, lx, y0 - 10 * u, 16 * u, 6 * u, 3 * u); c.fill(); c.fillStyle = '#E2E8F0'; c.textAlign = 'left'; c.fillText(s.n, lx + 22 * u, y0); lx += c.measureText(s.n).width + 48 * u; });
 const all = S.flatMap(s => s.v), mn = Math.min(0, ...all), mx0 = Math.max(...all), paso = (() => { const r = (mx0 - mn) || 1, m = Math.pow(10, Math.floor(Math.log10(r / 4))), q = r / 4 / m; return (q <= 1 ? 1 : q <= 2 ? 2 : q <= 5 ? 5 : 10) * m; })(), mx = Math.ceil(mx0 / paso) * paso || paso;
 const gx = b.x + 56 * u, gy = y0 + 24 * u, gw = b.w - 70 * u, gh = b.y + b.h - gy - 40 * u, X = i => gx + (Z.et.length === 1 ? gw / 2 : i / (Z.et.length - 1) * gw), Y = v => gy + gh - (v - mn) / ((mx - mn) || 1) * gh;
 c.font = F(500, 13 * u); c.textAlign = 'right'; for (let v = mn; v <= mx + 1e-9; v += paso) { const yy = Y(v); c.strokeStyle = 'rgba(148,163,184,.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(gx, yy); c.lineTo(gx + gw, yy); c.stroke(); c.fillStyle = '#8B95A5'; c.fillText(fmtN(v, paso < 1 ? 1 : 0), gx - 8 * u, yy + 4 * u); }
 if (Z.unidad) { c.textAlign = 'left'; c.font = F(600, 15 * u); c.fillStyle = '#8B95A5'; if (lx + c.measureText('(' + Z.unidad + ')').width < b.x + b.w) c.fillText('(' + Z.unidad + ')', lx, y0); }
 const salto = Math.ceil(Z.et.length / (vert ? 5 : 9)); c.textAlign = 'center'; Z.et.forEach((t, i) => { if (i % salto && i !== Z.et.length - 1) return; c.fillStyle = '#8B95A5'; c.fillText(t, X(i), gy + gh + 22 * u); });
 const f = clamp((k - .08) / .7, 0, 1) * (Z.et.length - 1);
 S.forEach(s => { c.save(); c.strokeStyle = s.col; c.lineWidth = 4 * u; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= Math.floor(f); i++) { i ? c.lineTo(X(i), Y(s.v[i])) : c.moveTo(X(i), Y(s.v[i])); } const fi = Math.floor(f), fr = f - fi;
  if (fi < s.v.length - 1 && fr > 0) c.lineTo(X(fi) + (X(fi + 1) - X(fi)) * fr, Y(s.v[fi] + (s.v[fi + 1] - s.v[fi]) * fr)); c.stroke();
  for (let i = 0; i <= fi; i++) { c.fillStyle = '#0D1117'; c.beginPath(); c.arc(X(i), Y(s.v[i]), 5 * u, 0, 7); c.fill(); c.strokeStyle = s.col; c.lineWidth = 2.5 * u; c.stroke(); }
  if (f >= s.v.length - 1) { const v = s.v[s.v.length - 1]; c.font = FT(800, 22 * u); c.fillStyle = '#F8FAFC'; c.textAlign = 'right'; c.fillText(fmtN(v, v % 1 ? 1 : 0), X(s.v.length - 1) - 8 * u, Y(v) - 12 * u); } c.restore(); }); }
function escFicha(c, p, e, lt, k, b, u, tin, vert) { const Z = e.ficha, acc = ST.marca.color || '#22C55E'; let y = b.y + 30 * u;
 if (!Z) { pqTitulo(c, e, b, u, vert, 'Ficha'); return; }
 /* avatar propio (iniciales), nunca foto */
 const R = (vert ? 60 : 40) * u, ini = Z.nombre.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase(); c.fillStyle = '#161B22'; c.beginPath(); c.arc(b.x + R, y + R, R, 0, 7); c.fill(); c.strokeStyle = acc; c.lineWidth = 3 * u; c.stroke();
 c.fillStyle = '#F8FAFC'; c.font = FT(800, R * .8); c.textAlign = 'center'; c.fillText(ini, b.x + R, y + R * 1.3);
 c.textAlign = 'left'; c.font = FT(800, (vert ? 48 : 34) * u); c.fillText(Z.nombre, b.x + R * 2 + 18 * u, y + R * .9); if (Z.sub) { c.font = F(600, (vert ? 22 : 17) * u); c.fillStyle = '#8B95A5'; c.fillText(Z.sub.length > 56 ? Z.sub.slice(0, 55) + '…' : Z.sub, b.x + R * 2 + 18 * u, y + R * 1.55); }
 y += R * 2 + 30 * u; const M = Z.M.slice(0, vert ? 8 : 6), rowH = Math.min((vert ? 112 : 70) * u, (b.y + b.h - y) / M.length), fl = (vert ? 26 : 18) * u, fv = (vert ? 38 : 26) * u;
 M.forEach((m, i) => { const a = easeOut((lt - .3 - i * .15) / .8), ry = y + i * rowH; c.font = F(600, fl); c.fillStyle = '#AAB4C3'; c.textAlign = 'left'; c.fillText(m.n, b.x, ry + fl * 1.2);
  c.font = FT(800, fv); c.fillStyle = '#F8FAFC'; c.textAlign = 'right'; c.fillText(fmtN(m.v * a, m.d) + (m.u ? ' ' + m.u : ''), b.x + b.w, ry + fl * 1.3);
  if (m.max > 0) { const bw = b.w * clamp(m.v / m.max, 0, 1) * a; c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, b.x, ry + fl * 1.9, b.w, 10 * u, 5 * u); c.fill(); c.fillStyle = acc; rr(c, b.x, ry + fl * 1.9, Math.max(10 * u, bw), 10 * u, 5 * u); c.fill(); } }); }

/* ---------- Creator también arma paquetes desde Nuevo análisis (Mundial 2018, eventos reales) ---------- */
function paquetesWC(M, A) { const E = M.ev, N = M.eq.map(x => x.n), F = 'Wyscout, dataset abierto (Pappalardo et al., 2019)', L = 'CC BY 4.0', base = {v: 1, fuente: {nombre: F, licencia: L}, desde: 'analisis'}, tit = A.titulo;
 const tiro = e => e[5] === 10 || (e[5] === 3 && (e[6] === 33 || e[6] === 35)), mn = e => Math.floor(e[4] / 60) + (e[3] === 2 ? 45 : e[3] >= 3 ? 90 : 0) + 1, out = [];
 out.push(Object.assign({}, base, {tipo: 'partido', titulo: tit, origen: 'medido', datos: {equipos: [{nombre: A.L}, {nombre: A.V}], marcador: [A.gl, A.gv], competicion: 'Mundial 2018', fecha: M.fecha, metricas: A.stats.filter(s => s[3] === 'medido').map(s => ({nombre: s[0], a: s[1], b: s[2], decimales: s[4]}))}}));
 [0, 1].forEach(t => { const pts = E.filter(e => e[1] === t && e[7] != null && e[8] != null && e[5] !== 9).map(e => [e[7] / 100, e[8] / 100]); if (pts.length > 30) out.push(Object.assign({}, base, {tipo: 'mapa_calor', titulo: `Dónde jugó ${N[t]}`, origen: 'medido', datos: {puntos: pts, de: N[t], que: `${pts.length} acciones con pelota`}})); });
 const et = ['15\'', '30\'', '45\'', '60\'', '75\'', '90\''], acum = t => { let s = 0; return et.map((_, i) => s += E.filter(e => e[1] === t && tiro(e) && e[3] <= 2 && Math.min(5, Math.floor((mn(e) - 1) / 15)) === i).length); };
 out.push(Object.assign({}, base, {tipo: 'evolucion', titulo: 'Remates acumulados', origen: 'medido', datos: {etiquetas: et, unidad: 'remates', series: [{nombre: N[0], valores: acum(0)}, {nombre: N[1], valores: acum(1)}]}}));
 const cuenta = {}; E.forEach(e => { if (e[2] == null) return; const c = cuenta[e[2]] ||= {r: 0, a: 0, g: 0, p: 0, pk: 0, t: e[1]}; if (tiro(e)) { c.r++; if ((e[11] || []).includes(1801) || (e[11] || []).includes(101)) c.a++; if ((e[11] || []).includes(101)) c.g++; } if (e[5] === 8) { c.p++; if ((e[11] || []).includes(1801)) c.pk++; } });
 const top = Object.entries(cuenta).sort((a, b) => (b[1].g * 10 + b[1].r) - (a[1].g * 10 + a[1].r))[0];
 if (top && M.jug[+top[0]]) { const j = M.jug[+top[0]], c = top[1]; out.push(Object.assign({}, base, {tipo: 'jugador', titulo: j[1], origen: 'medido', datos: {nombre: j[1], equipo: N[c.t], contexto: tit, metricas: [{nombre: 'Goles', valor: c.g}, {nombre: 'Remates', valor: c.r}, {nombre: 'Remates al arco', valor: c.a}, {nombre: 'Pases', valor: c.p}, {nombre: 'Pases precisos', valor: c.p ? Math.round(c.pk / c.p * 100) : 0, unidad: '%', max: 100}]}})); }
 out.push(Object.assign({}, base, {tipo: 'formacion', titulo: 'El dibujo base', origen: 'ilustrativo', fuente: {nombre: ''}, datos: {fa: '4-3-3', fb: '4-4-2'}}));
 return out; }
function paquetesEj(A) { const base = {v: 1, fuente: {nombre: 'Ejemplo ficticio · no es un partido real'}, origen: 'ilustrativo', desde: 'analisis'};
 return [Object.assign({}, base, {tipo: 'partido', titulo: A.titulo, datos: {equipos: [{nombre: A.L}, {nombre: A.V}], marcador: [A.gl, A.gv], competicion: 'Ejemplo', metricas: A.stats.map(s => ({nombre: s[0], a: s[1], b: s[2], decimales: s[4]}))}}),
  Object.assign({}, base, {tipo: 'evolucion', titulo: 'Remates acumulados (ejemplo)', datos: {etiquetas: ['15\'', '30\'', '45\'', '60\'', '75\'', '90\''], unidad: 'remates', series: [{nombre: A.L, valores: [2, 5, 8, 11, 14, 17]}, {nombre: A.V, valores: [1, 2, 4, 5, 7, 9]}]}}),
  Object.assign({}, base, {tipo: 'simulacion', titulo: 'Qué pasaría con un 3-5-2', datos: {kf: [{a: mueve(FORM['3-5-2'], .04), b: espejo(mueve(FORM['4-4-2'], -.04)), ball: [.5, .5]}, {a: mueve(FORM['3-5-2'], .16), b: espejo(mueve(FORM['4-4-2'], -.12)), ball: [.66, .42]}], fa: '3-5-2', fb: '4-4-2'}})]; }
if (typeof anMundial === 'function') { const _anM = anMundial; anMundial = M => { const A = _anM(M); try { A.paquetes = paquetesWC(M, A); } catch (e) { A.paquetes = []; } return A; }; }
if (typeof anEjemplo === 'function') { const _anE = anEjemplo; anEjemplo = () => { const A = _anE(); try { A.paquetes = paquetesEj(A); } catch (e) { A.paquetes = []; } return A; }; }
UI.pqFmt = UI.pqFmt || '16:9';
function pqBloque(A) { if (!A || !A.paquetes?.length) return ''; const FM = [['16:9', 'Horizontal 16:9', 'YouTube, TV, presentaciones'], ['9:16', 'Vertical 9:16', 'Shorts, Reels, TikTok'], ['1:1', 'Cuadrado 1:1', 'Instagram, X, LinkedIn']];
 return `<section class="cs-box pq-b"><span class="cs-k">Pasar a video un solo dato</span><p class="cs-nota">Elegí qué querés mostrar y el formato. Creator arma un proyecto corto, editable, con el origen del dato a la vista. No usa imágenes ni video de terceros.</p>
 <div class="an-src" role="group" aria-label="Formato">${FM.map(([k, t, d]) => `<button type="button" data-cs="pqfmt" data-k="${k}" aria-pressed="${UI.pqFmt === k}" title="${h(d)}">${t}</button>`).join('')}</div>
 <div class="pq-g">${A.paquetes.map((q, i) => `<button type="button" class="pq-i" data-cs="pqir" data-i="${i}"><b>${h(PAQ_T[q.tipo][0])}</b><span>${h(q.titulo)}</span><em>${h(PAQ_T[q.tipo][1])}</em></button>`).join('')}</div></section>`; }
if (typeof vAnalisis === 'function') { const _vA = vAnalisis; vAnalisis = () => { const html = _vA(), A = UI.an.A; if (!A || !A.paquetes?.length) return html; const blk = pqBloque(A), i = html.lastIndexOf('<section class="cs-box"><span class="cs-k">4');
  return i > 0 ? html.slice(0, i) + blk + html.slice(i) : html.replace(/<\/div>\s*$/, blk + '</div>'); }; }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs')) return; const a = b.dataset.cs;
 if (a === 'pqfmt') { UI.pqFmt = b.dataset.k; render(); return; }
 if (a === 'pqir') { const q = UI.an.A?.paquetes?.[+b.dataset.i]; if (!q) return; const r = window.ADX.creatorPaquete(Object.assign({}, q, {formato: UI.pqFmt})); if (!r.ok) aviso(r.error); } });
(function () { const s = document.createElement('style'); s.textContent = `.cs .pq-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin-top:10px}
.cs .pq-i{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;padding:12px;border-radius:10px;border:1px solid var(--cs-line,#2A313C);background:var(--cs-card,#161B22);color:inherit;cursor:pointer;min-height:44px;max-width:100%;box-sizing:border-box;font:inherit}
.cs .pq-i:hover,.cs .pq-i:focus-visible{border-color:#22C55E}.cs .pq-i b{font-size:.95rem}.cs .pq-i span{font-size:.85rem;overflow-wrap:anywhere}.cs .pq-i em{font-style:normal;font-size:.78rem;opacity:.7}
@media (max-width:420px){.cs .pq-g{grid-template-columns:1fr}}`; document.head.appendChild(s); })();

/* ---------- v114 (4-dic): modo guiado de principio a fin (pedido de FAVIO tras probar en iPhone) ----------
   Atrás · Deshacer · Continuar en cada paso; idea propia, imagen de un momento, recorte de tu video y estilo creador
   (tu toma a cámara alterna con el análisis táctico: la IA sugiere, vos confirmás). */
if (!ICS.back) ICS.back = '<path d="M15 18l-6-6 6-6"/>'; if (!ICS.next) ICS.next = '<path d="M9 18l6-6-6-6"/>'; if (!ICS.dn) ICS.dn = '<path d="M6 9l6 6 6-6"/>'; if (!ICS.up) ICS.up = '<path d="M18 15l-6-6-6 6"/>';
if (!ICS.cut) ICS.cut = '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>'; if (!ICS.film) ICS.film = '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>';
ST.gu = Object.assign({paso: 0, tipo: 'analisis', fmt: '9:16', dur: 30, datos: 'ninguno', club: null, estilo: 'creador', pid: null}, ST.gu || {});
UI.gh = []; UI.guRec = null; UI.guPlay = false; UI.guT = 0;
const GU_PASOS = [['Tu idea', 'Contá qué querés decir'], ['Tus materiales', 'Tu video, fotos y tu voz'], ['Datos', 'Si querés sumar números de un partido'], ['Formato', 'Dónde lo vas a publicar'], ['Tu video, escena por escena', 'Recortá, ordená y sumá lo tuyo'], ['Revisar y exportar', 'Miralo y descargalo']];
const GU_TIPOS = [['analisis', 'Análisis de un partido'], ['opinion', 'Mi opinión'], ['jugada', 'Explicar una jugada'], ['dato', 'Un dato curioso']];
const GU_EST = [['creador', 'Vos a cámara + análisis', 'Alterna tu toma con la pizarra y los datos, como hacen los analistas en YouTube.'], ['analisis', 'Solo análisis', 'Pizarra, datos y textos, con tu voz si la grabaste.'], ['video', 'Solo tu material', 'Tus videos y fotos con subtítulos.']];
const GU_ROL = {humano: ['Vos a cámara', '#EC4899'], tactico: ['Análisis', '#22C55E'], dato: ['Dato', '#3B82F6'], idea: ['Idea propia', '#8B5CF6'], imagen: ['Imagen', '#F59E0B'], marco: ['Portada o cierre', '#64748B']};
const guP = () => ST.proyectos.find(p => p.id === ST.gu.pid) || null;
const TACT_RE = /presi|pase|l[ií]nea|bloque|espacio|lateral|carril|transici|jugada|remat|\bxg\b|posesi|t[aá]ctic|sistema|4-3-3|4-4-2|3-5-2|ataque|defens|marca|recuper|centro|banda|contra|\d/i;
function rolDe(e) { if (e.rol) return e.rol; if (e.tipo === 'portada' || e.tipo === 'cierre' || e.tipo === 'intro') return 'marco'; if (e.tipo === 'video') return 'humano'; if (e.tipo === 'foto') return 'imagen'; if (e.tipo === 'datos' || e.tipo === 'tarjeta' || e.tipo === 'racha' || e.tipo === 'serie' || e.tipo === 'calor' || e.tipo === 'ficha') return 'dato'; if (e.tipo === 'pizarra') return 'tactico'; return 'idea'; }
function guFoto() { const p = guP(); return JSON.stringify({gu: ST.gu, idea: UI.ar.idea || '', p: p ? JSON.stringify(p) : null}); }
function guCommit() { UI.gh.push(guFoto()); if (UI.gh.length > 40) UI.gh.shift(); }
function guDeshacer() { const s = UI.gh.pop(); if (!s) { aviso('No hay nada para deshacer.'); return; } const o = JSON.parse(s); ST.gu = o.gu; UI.ar.idea = o.idea; ideaGuardar(o.idea);
 if (o.p) { const q = JSON.parse(o.p), i = ST.proyectos.findIndex(x => x.id === q.id); if (i >= 0) ST.proyectos[i] = q; else ST.proyectos.unshift(q); ST.actual = q.id; } guardarYa(); render(); aviso('Listo, volví al paso anterior a tu último cambio.'); }
/* sugerencia de la IA (reglas, sin servicios pagos): cada frase del guion va a cámara o a la pizarra según lo que dice */
function frasesIdea(t) { return String(t || '').split(/(?<=[.!?…])\s+|\n+/).map(s => s.trim()).filter(s => s.length > 2); }
function sugerirRoles(frases) { return frases.map((f, i) => i === 0 || i === frases.length - 1 ? 'humano' : TACT_RE.test(f) ? 'tactico' : 'humano'); }
async function guArmar() { const idea = (UI.ar.idea || '').trim(), G = ST.gu, L = ST.bib.filter(b => b.estado === 'ok' || b.estado === 'repetida'), vids = L.filter(b => b.tipo === 'video' && b.etiqueta !== 'Jugada'), jugs = L.filter(b => b.tipo === 'video' && b.etiqueta === 'Jugada'), fotos = L.filter(b => b.tipo === 'foto'), narr = L.find(b => b.tipo === 'narr');
 if (!idea && !vids.length && !jugs.length && !fotos.length && !narr) { aviso('Contá tu idea (paso 1) o sumá tu video, fotos o voz (paso 2).'); return false; }
 const prev = guP(); if (prev) guCommit();
 let partido = null; if (G.datos === 'demo') partido = 'demo'; else if (G.datos === 'club' && G.club) partido = S.byId?.get(+G.club) || null;
 const fr = frasesIdea(idea), nombre = (fr[0] || 'Mi video').replace(/^(quiero|me gustaría|necesito)\s+(crear|hacer|armar)\s+(un|una)?\s*/i, '').replace(/[.!?…]+$/, '').slice(0, 70) || 'Mi video';
 const p = nuevoProyecto({nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1), partido, plantilla: 'blanco', formato: G.fmt, tono: tonoVozDe(ST.tonoVoz)[3]}); p.tonoVoz = ST.tonoVoz; p.guiado = true;
 const E = [Object.assign(escena('portada'), {titulo: p.nombre, rol: 'marco'})], cuerpo = fr.length > 1 ? fr.slice(0, -1) : fr, cierre = fr.length > 1 ? fr[fr.length - 1] : '';
 const roles = G.estilo === 'creador' ? sugerirRoles(fr).slice(0, cuerpo.length) : cuerpo.map(() => G.estilo === 'video' ? 'humano' : 'tactico');
 /* partes humanas: si hay video propio, cada parte usa un tramo distinto del video (después se recorta a mano) */
 const nH = roles.filter(r => r === 'humano').length, segs = []; if (vids.length && nH) { const tot = vids.reduce((a, b) => a + (b.meta?.dur || 0), 0), porParte = Math.max(2, tot / nH); vids.forEach(b => { const D = b.meta?.dur || 0; for (let t = 0; t < D - .5 && segs.length < nH; t += porParte) segs.push({b, ini: +t.toFixed(1), dur: +Math.max(1.5, Math.min(porParte, D - t)).toFixed(1)}); }); }
 let iH = 0, usoDatos = false;
 cuerpo.forEach((f, i) => { const r = roles[i]; let e;
  if (r === 'humano' && (segs[iH] || (G.estilo !== 'analisis' && vids.length))) { const s = segs[iH++] || {b: vids[0], ini: 0, dur: Math.min(8, vids[0].meta?.dur || 6)}; e = escena('video'); e.vid = Object.assign({}, s.b.meta, {ini: s.ini}); e.trazos = []; e.full = true; e.titulo = ''; e.dur = clamp(Math.round(s.dur * 2) / 2, 1.5, 60); }
  else if (r === 'humano') { e = escena('video'); e.vid = null; e.trazos = []; e.full = true; e.titulo = 'Grabá esta parte'; e.falta = true; }
  else if (p.partido && !usoDatos && /\d|remat|posesi|gol|xg|pase/i.test(f)) { e = escena('datos'); usoDatos = true; }
  else { e = escena('pizarra', {jugada: /presi/i.test(f) ? 'presion' : /banda|lateral|carril/i.test(f) ? 'banda' : 'profundidad'}); }
  e.texto = f; e.rol = r === 'humano' ? 'humano' : rolDe(e); if (e.tipo !== 'video' || !e.vid) e.dur = clamp(Math.round((durLectura(f) + 1.5) * 2) / 2, 3, 20); E.push(e); });
 /* v126: las tomas marcadas «Jugada» van como escenas de análisis, después de la primera explicación táctica */
 jugs.forEach((b, j) => { const e = escena('video'); e.vid = Object.assign({}, b.meta); e.trazos = []; e.full = true; e.rol = 'tactico'; e.titulo = 'Jugada' + (jugs.length > 1 ? ' ' + (j + 1) : '') + (b.momento ? ' · ' + b.momento : ''); e.dur = clamp(Math.round(Math.min(b.meta?.dur || 6, 20) * 2) / 2, 2, 60); const k = E.findIndex((x, i) => i > 0 && x.rol !== 'humano' && x.rol !== 'marco'); E.splice(k < 0 ? E.length : k + 1 + j, 0, e); });
 if (!cuerpo.length) vids.forEach(b => { const e = escena('video'); e.vid = Object.assign({}, b.meta); e.trazos = []; e.full = true; e.rol = 'humano'; e.dur = clamp(Math.round(Math.min(b.meta.dur, 15) * 2) / 2, 2, 60); E.push(e); });
 if (p.partido && !usoDatos && G.estilo !== 'video') E.splice(1, 0, Object.assign(escena('datos'), {rol: 'dato'}));
 fotos.forEach((b, j) => { const e = escena('foto'); e.foto = b.meta; e.titulo = ''; e.rol = 'imagen'; e.dur = 4; E.splice(Math.min(E.length, 2 + j * 2), 0, e); });
 E.push(Object.assign(escena('cierre'), {texto: cierre, rol: 'marco', titulo: 'Conclusión'}));
 p.escenas = E; p.guion = fr.join('\n'); p.objetivo = G.dur;
 if (narr) { const bl = await blobDe(narr); if (bl) await importarAudio(p, new File([bl], narr.nombre, {type: narr.mime || bl.type})); }
 const obj = p.narr ? Math.ceil(p.narr.dur) + 2 : G.dur, tt = total(p), sinVid = p.escenas.filter(e => !(e.tipo === 'video' && e.vid)), fijo = tt - sinVid.reduce((a, e) => a + e.dur, 0), f2 = sinVid.length ? clamp((obj - fijo) / Math.max(1, tt - fijo), .5, 3) : 1;
 sinVid.forEach(e => { e.dur = clamp(Math.round(e.dur * f2 * 2) / 2, 2.5, 30); });
 p.biblioteca = L.map(b => ({id: b.id, tipo: b.tipo, nombre: b.nombre, size: b.size, dur: b.dur || null, key: b.meta?.key || null, f: b.f, origen: b.origen})); p.instrucciones = {literal: idea, interpretacion: ['Modo guiado · estilo ' + GU_EST.find(x => x[0] === G.estilo)[1]], aclaraciones: []};
 if (prev && prev !== p) { const i = ST.proyectos.indexOf(prev); if (i >= 0 && !prev.exportado) ST.proyectos.splice(i, 1); }
 if (typeof origenDe === 'function') origenDe(p); guardarVersion(p, 'Armado en modo guiado'); ST.gu.pid = p.id; ST.actual = p.id; guardarYa(); return true; }
/* recorte de una escena de video y foto de un momento */
const GU_URL = {};
async function guUrl(key) { if (GU_URL[key]) return GU_URL[key]; const b = await idbGet(key); if (!b) return null; return GU_URL[key] = URL.createObjectURL(b); }
function guRecorte(e, i) { const V = e.vid, fin = +(V.ini + e.dur).toFixed(1);
 return `<div class="gu-rec" data-i="${i}"><video id="gu-rv" playsinline controls preload="metadata" muted></video>
 <div class="gu-rr"><label class="cs-lab">Empieza en<input type="range" min="0" max="${Math.max(.5, V.dur - .5)}" step="0.1" value="${V.ini || 0}" data-gu="ini" data-i="${i}"><output id="gu-oi">${mmss(V.ini || 0)}</output></label>
 <label class="cs-lab">Termina en<input type="range" min="0.5" max="${V.dur}" step="0.1" value="${Math.min(V.dur, fin)}" data-gu="fin" data-i="${i}"><output id="gu-of">${mmss(Math.min(V.dur, fin))}</output></label></div>
 <div class="cs-row gu-wrap"><button type="button" class="cs-btn sm" data-cs="guini" data-i="${i}">Empezar donde está pausado</button><button type="button" class="cs-btn sm" data-cs="gufin" data-i="${i}">Terminar donde está pausado</button><button type="button" class="cs-btn sm" data-cs="gucorte" data-i="${i}">${I('cut', 14)} Cortar en dos acá</button><button type="button" class="cs-btn sm" data-cs="gumomento" data-i="${i}">${I('img', 14)} Usar esta imagen</button></div>
 <p class="cs-nota">Mové el video hasta el momento que quieras, pausalo y tocá un botón. «Usar esta imagen» guarda ese cuadro como foto y la suma después de esta parte. Usás ${mmss(e.dur)} de ${mmss(V.dur)}.</p></div>`; }
async function guAbrirRecorte(i) { const p = guP(), e = p?.escenas[i]; if (!e?.vid) return; UI.guRec = UI.guRec === i ? null : i; render(); if (UI.guRec == null) return;
 const v = $q('#gu-rv'), u = await guUrl(e.vid.key); if (!v) return; if (!u) { aviso('Ese video no está en este navegador: volvé a subirlo en el paso 2.'); return; } v.src = u + '#t=' + (e.vid.ini || 0).toFixed(1); }
async function guMomento(i) { const p = guP(), e = p?.escenas[i], v = $q('#gu-rv'); if (!e || !v || !v.videoWidth) { aviso('Esperá a que cargue el video y pausalo en el momento que quieras.'); return; }
 const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight; try { cv.getContext('2d').drawImage(v, 0, 0); } catch (err) { aviso('No se pudo tomar la imagen de ese momento.'); return; }
 const bl = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .9)); if (!bl) { aviso('No se pudo tomar la imagen de ese momento.'); return; }
 try { const meta = await guardarFoto(new File([bl], `momento_${mmss0(v.currentTime).replace(':', 'm')}s.jpg`, {type: 'image/jpeg'})); guCommit(); const f = escena('foto'); f.foto = meta; f.titulo = ''; f.rol = 'imagen'; f.dur = 4; p.escenas.splice(i + 1, 0, f); guardar(); render(); aviso(`Imagen del momento ${mmss0(v.currentTime)} sumada como escena.`); }
 catch (err) { aviso('No se pudo guardar la imagen.'); } }
/* vista */
function guBarra() { const G = ST.gu, n = GU_PASOS.length, ult = G.paso === n - 1, cont = G.paso === 3 ? (guP() ? 'Volver a armar y seguir' : 'Armar mi video') : ult ? 'Exportar video' : 'Continuar';
 return `<div class="gu-bar" role="group" aria-label="Navegación del asistente"><button type="button" class="cs-btn" data-cs="guatras" ${G.paso ? '' : 'disabled'}>${I('back', 16)} Atrás</button><button type="button" class="cs-btn ghost" data-cs="gudesh" ${UI.gh.length ? '' : 'disabled'}>${I('undo', 16)} Deshacer</button><span class="gu-sp"></span>${G.paso === 3 && guP() ? `<button type="button" class="cs-btn" data-cs="guseguir">Seguir sin rearmar</button>` : ''}<button type="button" class="cs-btn pri" data-cs="gusig">${cont} ${ult ? I('down', 16) : I('next', 16)}</button></div>`; }
function guPasoHTML() { const G = ST.gu, p = guP();
 if (G.paso === 0) return `<label class="cs-lab" for="gu-idea">Escribí o dictá lo que querés contar, con tus palabras. Cada frase va a ser una parte del video.</label><textarea id="gu-idea" rows="6" data-gu="idea" placeholder="Ej.: Hoy les explico por qué ganó el equipo. La presión alta le robó la pelota en campo rival. Para mí, el cambio del segundo tiempo fue la clave.">${h(UI.ar.idea || '')}</textarea>
  <div class="cs-row gu-wrap"><button type="button" class="cs-btn" data-cs="cap" data-m="idea">${I('mic', 16)} Grabar mi idea en voz alta</button></div>
  <fieldset class="gu-fs"><legend>¿Qué tipo de video?</legend><div class="gu-ch">${GU_TIPOS.map(([k, t]) => `<button type="button" data-cs="gutipo" data-k="${k}" aria-pressed="${G.tipo === k}">${t}</button>`).join('')}</div></fieldset>
  ${typeof chipsTono === 'function' ? `<fieldset class="gu-fs"><legend>Tono de voz</legend>${chipsTono()}</fieldset>` : ''}`;
 if (G.paso === 1) return `<p class="cs-nota">Usá material tuyo: grabate a cámara, sacá fotos o subí clips que grabaste vos. No subas transmisiones de TV: sus derechos son de los canales y las ligas.</p>
  <div class="gu-mat">${[['video', 'film', 'Grabarme a cámara'], ['foto', 'cam', 'Sacar fotos'], ['narr', 'mic', 'Grabar mi voz (narración)']].map(([m, ic, t]) => `<button type="button" class="ar2-b" data-cs="cap" data-m="${m}">${I(ic, 20)}<span>${t}</span></button>`).join('')}
  <label class="ar2-b gu-adj">${I('clip', 20)}<span>Subir del teléfono</span><input type="file" multiple accept="image/*,video/*,audio/*,.heic,.heif,.mov,.m4a,.mp3,.wav" data-cs="adj" ${UI.ar.der ? '' : 'disabled'} hidden></label></div>
  <label class="cs-chk"><input type="checkbox" id="cs-arder" ${UI.ar.der ? 'checked' : ''}> Lo que subo es mío o tengo permiso para usarlo</label>
  <h3 class="gu-h3">Tus materiales <span class="cs-nota">(<span id="cs-mesan">0</span>)</span></h3><div id="cs-mesa" class="gu-mesa"></div>
  <p class="cs-nota">¿No tenés nada para sumar? Podés seguir: el video se arma con pizarra y textos.</p>`;
 if (G.paso === 2) { const cl = (S.P || []).filter(x => jugado(x) && x.gl != null).slice(-40).reverse();
  return `<p class="cs-nota">Es opcional. Si elegís un partido, sumamos sus números con la fuente a la vista.</p><div class="gu-op">${[['ninguno', 'Sin datos', 'Solo tu idea, tu material y la pizarra.'], ['demo', 'Partido de ejemplo', 'Para practicar. Dice «datos ficticios».'], ['club', 'Un partido de clubes', 'Resultado y forma reciente, de AD Analytics.']].map(([k, t, d]) => `<button type="button" class="gu-o" data-cs="gudatos" data-k="${k}" aria-pressed="${G.datos === k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
  ${G.datos === 'club' ? `<label class="cs-lab">Partido<select data-gu="club"><option value="">Elegí un partido…</option>${cl.map(x => `<option value="${x.id}" ${String(G.club) === String(x.id) ? 'selected' : ''}>${h(eqN(x.l))} ${x.gl}-${x.gv} ${h(eqN(x.v))} · ${fecha(x.f)}</option>`).join('')}</select></label>` : ''}
  <p class="cs-nota">¿Querés analizar un partido del Mundial 2018 con eventos reales? Usá <a href="#creator-analisis">Nuevo análisis</a>.</p>`; }
 if (G.paso === 3) return `<fieldset class="gu-fs"><legend>¿Dónde lo vas a publicar?</legend><div class="gu-op">${[['9:16', 'Vertical 9:16'], ['16:9', 'Horizontal 16:9'], ['1:1', 'Cuadrado 1:1']].map(([k, t]) => `<button type="button" class="gu-o" data-cs="gufmt" data-k="${k}" aria-pressed="${G.fmt === k}"><b>${t}</b><span>${h((FMT_RED?.[k] || '').split('·').slice(1).join('·').trim())}</span></button>`).join('')}</div></fieldset>
  <fieldset class="gu-fs"><legend>Duración aproximada</legend><div class="gu-ch">${[15, 30, 60, 90].map(s => `<button type="button" data-cs="gudur" data-s="${s}" aria-pressed="${G.dur === s}">${s} s</button>`).join('')}</div><p class="cs-nota">Si grabaste tu narración, el video dura lo que dura tu voz.</p></fieldset>
  <fieldset class="gu-fs"><legend>Estilo</legend><div class="gu-op">${GU_EST.map(([k, t, d]) => `<button type="button" class="gu-o" data-cs="guest" data-k="${k}" aria-pressed="${G.estilo === k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div></fieldset>
  ${p ? '<p class="cs-alert info">Ya armaste un video. «Volver a armar» reemplaza las escenas con lo que elegiste ahora (podés deshacer). «Seguir sin rearmar» mantiene tus cambios.</p>' : ''}`;
 if (G.paso === 4) { if (!p) return '<p class="cs-alert warn">Todavía no armaste el video. Volvé al paso 4 y tocá «Armar mi video».</p>';
  const hum = p.escenas.filter(e => rolDe(e) === 'humano').length, tac = p.escenas.filter(e => ['tactico', 'dato'].includes(rolDe(e))).length;
  return `<p class="cs-alert info">${ST.gu.estilo === 'creador' ? `La IA te sugiere ${hum} parte${hum === 1 ? '' : 's'} a cámara y ${tac} de análisis, según lo que dice cada frase. Cambiá lo que quieras: tocá «Pasar a análisis» o «Pasar a cámara».` : 'Revisá cada parte. Podés cambiar el texto, el orden, recortar tu video y sumar ideas o imágenes.'}</p>
  <ol class="gu-esc">${p.escenas.map((e, i) => { const r = rolDe(e), R = GU_ROL[r], vid = e.tipo === 'video';
   return `<li class="gu-e" style="--rc:${R[1]}"><div class="gu-eh"><span class="gu-rol">${R[0]}</span><span class="cs-nota">${mmss(e.dur)}</span><span class="gu-sp"></span><button type="button" class="cs-ib" data-cs="guup" data-i="${i}" aria-label="Subir" ${i ? '' : 'disabled'}>${I('up', 15)}</button><button type="button" class="cs-ib" data-cs="gudown" data-i="${i}" aria-label="Bajar" ${i < p.escenas.length - 1 ? '' : 'disabled'}>${I('dn', 15)}</button><button type="button" class="cs-ib" data-cs="gudel" data-i="${i}" aria-label="Quitar" ${p.escenas.length > 1 ? '' : 'disabled'}>${I('x', 15)}</button></div>
    ${e.tipo === 'portada' || e.tipo === 'cierre' ? `<input class="gu-in" data-gu="titulo" data-i="${i}" value="${h(e.titulo || '')}" aria-label="Título">` : ''}${e.tipo !== 'portada' ? `<textarea class="gu-in" rows="2" data-gu="texto" data-i="${i}" aria-label="Lo que se dice en esta parte" placeholder="Lo que decís en esta parte">${h(e.texto || '')}</textarea>` : ''}
    <div class="cs-row gu-wrap">${vid && e.vid ? `<button type="button" class="cs-btn sm" data-cs="gurec" data-i="${i}" aria-expanded="${UI.guRec === i}">${I('cut', 14)} Recortar · elegir qué parte</button>` : ''}${vid && !e.vid ? `<span class="cs-alert warn gu-mini">Falta tu toma: grabala en el paso 2 y volvé a armar, o pasala a análisis.</span>` : ''}
    ${r === 'humano' ? `<button type="button" class="cs-btn sm" data-cs="gurol" data-i="${i}" data-k="tactico">Pasar a análisis</button>` : r === 'tactico' || r === 'dato' || r === 'idea' ? `<button type="button" class="cs-btn sm" data-cs="gurol" data-i="${i}" data-k="humano">Pasar a cámara</button>` : ''}</div>
    ${UI.guRec === i && e.vid ? guRecorte(e, i) : ''}</li>`; }).join('')}</ol>
  <div class="gu-add"><span class="cs-k">Sumar</span><button type="button" class="cs-btn sm" data-cs="guadd" data-k="idea">${I('plus', 14)} Una idea propia</button><label class="cs-btn sm">${I('img', 14)} Una imagen<input type="file" accept="image/*" data-cs="guimg" hidden></label><button type="button" class="cs-btn sm" data-cs="guadd" data-k="tactico">${I('board', 14)} Pizarra de análisis</button>${p.partido ? `<button type="button" class="cs-btn sm" data-cs="guadd" data-k="dato">${I('chart', 14)} Los números del partido</button>` : ''}</div>`; }
 if (G.paso === 5) { if (!p) return '<p class="cs-alert warn">Todavía no armaste el video.</p>'; const [W, H] = dims(p.formato, 720);
  return `<div class="gu-prev f${p.formato.replace(':', '')}"><canvas id="gu-cv" width="${W}" height="${H}"></canvas></div><div class="cs-row gu-wrap"><button type="button" class="cs-btn" data-cs="guplay">${UI.guPlay ? 'Pausar' : '▶ Ver'}</button><span class="cs-nota">${p.escenas.length} partes · ${mmss0(total(p))} · ${p.formato}${p.narr ? ' · con tu voz' : ' · sin narración'}</span></div>
  <p class="cs-nota">La vista previa no suena; tu voz entra al exportar. Para ajustes finos (dibujar sobre tu video, capas, subtítulos) abrí el editor completo.</p><p class="cs-row gu-wrap"><a class="cs-btn" href="#creator-editor">${I('film', 16)} Abrir en el editor completo</a></p>`; }
 return ''; }
function vGuiado() { const G = ST.gu; G.paso = clamp(G.paso || 0, 0, GU_PASOS.length - 1); const [t, d] = GU_PASOS[G.paso];
 return marco('guiado', `<div class="gu"><div class="cs-ph"><div><h1>Te guío paso a paso</h1><p class="cs-sub">De la idea al video descargado. Podés volver atrás o deshacer en cualquier momento.</p></div></div>
 <ol class="gu-pasos" aria-label="Pasos">${GU_PASOS.map(([n], i) => `<li class="${i === G.paso ? 'on' : i < G.paso ? 'ok' : ''}"><button type="button" data-cs="guir" data-i="${i}" ${i === G.paso ? 'aria-current="step"' : ''} ${i > 3 && !guP() ? 'disabled' : ''}><b>${i + 1}</b><span>${n}</span></button></li>`).join('')}</ol>
 <section class="cs-box gu-paso" aria-labelledby="gu-t"><span class="cs-k">Paso ${G.paso + 1} de ${GU_PASOS.length}</span><h2 id="gu-t">${t}</h2><p class="cs-sub">${d}</p>${guPasoHTML()}</section>${guBarra()}</div>`); }
function guDespues() { if (!/creator-guiado/.test(location.hash)) { UI.guPlay = false; return; } { const tb = [...document.querySelectorAll('.tabbar, .dv2-bar')].find(x => x.getBoundingClientRect().height && getComputedStyle(x).display !== 'none'), r = tb ? tb.getBoundingClientRect() : null, g = $q('.cs .gu'); if (g) g.style.setProperty('--gu-bn', r && r.height && getComputedStyle(tb).display !== 'none' ? Math.round(innerHeight - r.top) + 'px' : '0px'); } if (ST.gu.paso === 1) pintarMesa();
 if (ST.gu.paso === 4 && UI.guRec != null) { const p = guP(), e = p?.escenas[UI.guRec]; const v = $q('#gu-rv'); if (v && e?.vid && !v.src) guUrl(e.vid.key).then(u => { if (u) v.src = u + '#t=' + (e.vid.ini || 0).toFixed(1); }); }
 if (ST.gu.paso === 5) { const p = guP(), cv = $q('#gu-cv'); if (p && cv) { precargarFotos?.(p); const c = cv.getContext('2d'); const loop = () => { if (!document.contains(cv)) return; if (UI.guPlay) { UI.guT += 1 / 60; if (UI.guT >= total(p)) { UI.guT = 0; UI.guPlay = false; const b = $q('[data-cs="guplay"]'); if (b) b.textContent = '▶ Ver'; } } dibujar(c, p, UI.guT || Math.min(1.2, total(p) / 2), cv.width, cv.height); requestAnimationFrame(loop); }; requestAnimationFrame(loop); } } }
async function guSiguiente() { const G = ST.gu; if (G.paso === 3) { const b = $q('[data-cs="gusig"]'); if (b) { b.disabled = true; b.textContent = 'Armando…'; } const ok = await guArmar(); if (!ok) { render(); return; } G.paso = 4; guardarYa(); render(); scrollTo(0, 0); return; }
 if (G.paso === 5) { const p = guP(); if (!p) return; ST.actual = p.id; irEditor(); setTimeout(() => $q('[data-cs="exportar"]')?.click(), 700); return; }
 if (G.paso === 2 && G.datos === 'club' && !G.club) { aviso('Elegí un partido o tocá «Sin datos».'); return; }
 G.paso++; guardarYa(); render(); scrollTo(0, 0); }
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs .gu')) return; const a = b.dataset.cs, G = ST.gu, p = guP(), i = +b.dataset.i;
 const set = (k, v) => { guCommit(); G[k] = v; guardarYa(); render(); };
 if (a === 'guatras') { G.paso = Math.max(0, G.paso - 1); UI.guRec = null; guardarYa(); render(); scrollTo(0, 0); return; }
 if (a === 'gusig') { await guSiguiente(); return; } if (a === 'guseguir') { G.paso = 4; guardarYa(); render(); scrollTo(0, 0); return; }
 if (a === 'gudesh') { guDeshacer(); return; } if (a === 'guir') { if (b.disabled) return; G.paso = i; guardarYa(); render(); return; }
 if (a === 'gutipo') return set('tipo', b.dataset.k); if (a === 'gudatos') return set('datos', b.dataset.k); if (a === 'gufmt') return set('fmt', b.dataset.k); if (a === 'gudur') return set('dur', +b.dataset.s); if (a === 'guest') return set('estilo', b.dataset.k);
 if (!p) return; const E = p.escenas;
 if (a === 'guup' && i > 0) { guCommit(); [E[i - 1], E[i]] = [E[i], E[i - 1]]; UI.guRec = null; guardar(); render(); return; }
 if (a === 'gudown' && i < E.length - 1) { guCommit(); [E[i + 1], E[i]] = [E[i], E[i + 1]]; UI.guRec = null; guardar(); render(); return; }
 if (a === 'gudel' && E.length > 1) { guCommit(); E.splice(i, 1); UI.guRec = null; guardar(); render(); aviso('Parte quitada. Podés deshacer.'); return; }
 if (a === 'gurol') { guCommit(); const e = E[i], k = b.dataset.k; let n;
  if (k === 'humano') { const v = p.escenas.find(x => x.tipo === 'video' && x.vid) || null; n = escena('video'); n.full = true; n.trazos = []; if (v) n.vid = Object.assign({}, v.vid); else n.titulo = 'Grabá esta parte'; }
  else n = p.partido && /\d|remat|posesi|gol|pase/i.test(e.texto || '') ? escena('datos') : escena('pizarra', {jugada: /presi/i.test(e.texto || '') ? 'presion' : 'profundidad'});
  n.texto = e.texto; n.dur = e.dur; n.rol = k; n.id = e.id; E[i] = n; UI.guRec = null; guardar(); render(); return; }
 if (a === 'guadd') { guCommit(); const k = b.dataset.k, n = k === 'idea' ? Object.assign(escena('texto'), {titulo: 'Mi idea', rol: 'idea'}) : k === 'dato' ? Object.assign(escena('datos'), {rol: 'dato'}) : Object.assign(escena('pizarra', {jugada: 'profundidad'}), {rol: 'tactico'}); const ci = E.findIndex(x => x.tipo === 'cierre'); E.splice(ci >= 0 ? ci : E.length, 0, n); guardar(); render(); setTimeout(() => { const L = document.querySelectorAll('.gu-e textarea'); const t = L[(ci >= 0 ? ci : E.length - 1) - 1] || L[L.length - 1]; t?.focus(); }, 60); return; }
 if (a === 'gurec') { guAbrirRecorte(i); return; } if (a === 'gumomento') { guMomento(i); return; }
 if (a === 'guini' || a === 'gufin' || a === 'gucorte') { const v = $q('#gu-rv'), e = E[i]; if (!v || !e?.vid) return; const t = +v.currentTime.toFixed(1), ini = e.vid.ini || 0, fin = ini + e.dur;
  if (a === 'guini') { if (t >= fin - .5) { aviso('El inicio tiene que quedar antes del final.'); return; } guCommit(); e.vid.ini = t; e.dur = +(fin - t).toFixed(1); }
  else if (a === 'gufin') { if (t <= ini + .5) { aviso('El final tiene que quedar después del inicio.'); return; } guCommit(); e.dur = +(t - ini).toFixed(1); }
  else { if (t <= ini + .5 || t >= fin - .5) { aviso('Pausá el video en un momento entre el inicio y el final de esta parte.'); return; } guCommit(); const n = JSON.parse(JSON.stringify(e)); n.id = uid(); n.vid.ini = t; n.dur = +(fin - t).toFixed(1); n.texto = ''; e.dur = +(t - ini).toFixed(1); E.splice(i + 1, 0, n); aviso(`Cortado en ${mmss0(t)}: ahora son dos partes y podés poner algo en el medio.`); }
  guardar(); render(); return; }
 if (a === 'guplay') { UI.guPlay = !UI.guPlay; b.textContent = UI.guPlay ? 'Pausar' : '▶ Ver'; return; } });
document.addEventListener('input', ev => { const t = ev.target; if (!t.closest?.('.cs .gu') || !t.dataset.gu) return; const k = t.dataset.gu, p = guP();
 if (k === 'idea') { UI.ar.idea = t.value; ideaGuardar(t.value); if (!UI.ghIdea) { guCommit(); UI.ghIdea = setTimeout(() => { UI.ghIdea = 0; }, 2500); } return; }
 if (k === 'club') { ST.gu.club = t.value || null; guardarYa(); return; }
 if (!p) return; const e = p.escenas[+t.dataset.i]; if (!e) return;
 if (k === 'texto' || k === 'titulo') { if (!UI.ghTx) { guCommit(); UI.ghTx = setTimeout(() => { UI.ghTx = 0; }, 2500); } e[k] = t.value; if (k === 'titulo') e.tituloAuto = false; guardar(); return; }
 if ((k === 'ini' || k === 'fin') && e.vid) { const v = +t.value, ini = e.vid.ini || 0, fin = ini + e.dur; if (!UI.ghRg) { guCommit(); UI.ghRg = setTimeout(() => { UI.ghRg = 0; }, 2500); }
  if (k === 'ini') { e.vid.ini = Math.min(v, fin - .5); e.dur = +(fin - e.vid.ini).toFixed(1); } else { e.dur = +(Math.max(v, ini + .5) - ini).toFixed(1); }
  const o1 = $q('#gu-oi'), o2 = $q('#gu-of'), rv = $q('#gu-rv'); if (o1) o1.textContent = mmss(e.vid.ini); if (o2) o2.textContent = mmss(e.vid.ini + e.dur); if (rv && rv.readyState) rv.currentTime = k === 'ini' ? e.vid.ini : e.vid.ini + e.dur; guardar(); } });
document.addEventListener('change', async ev => { const t = ev.target; if (!t.closest?.('.cs .gu')) return;
 if (t.dataset.gu === 'club') { ST.gu.club = t.value || null; guardarYa(); return; }
 if (t.dataset.cs === 'guimg') { const f = t.files?.[0]; t.value = ''; const p = guP(); if (!f || !p) return; try { const meta = await guardarFoto(f); guCommit(); const n = escena('foto'); n.foto = meta; n.titulo = ''; n.rol = 'imagen'; n.dur = 4; const ci = p.escenas.findIndex(x => x.tipo === 'cierre'); p.escenas.splice(ci >= 0 ? ci : p.escenas.length, 0, n); guardar(); render(); aviso('Imagen sumada.'); } catch (err) { aviso(ERR_ARCH[err.message] || 'No se pudo usar esa imagen.'); } } });
/* tu toma a cámara a pantalla completa (estilo creador) */
let GU_WH = [1280, 720]; { const _d = dibujar; dibujar = (c, p, t, W, H) => { GU_WH = [W, H]; return _d(c, p, t, W, H); }; }
{ const _ev = escVideo; escVideo = (c, p, e, lt, k, b, u, tin, vert) => { if (!e.full) return _ev(c, p, e, lt, k, b, u, tin, vert); const [W, H] = GU_WH;
  if (!e.vid) { c.fillStyle = '#0B0F14'; c.fillRect(0, 0, W, H); c.strokeStyle = '#EC4899'; c.setLineDash([10 * u, 8 * u]); c.lineWidth = 3 * u; rr(c, b.x, b.y + 40 * u, b.w, b.h - 80 * u, 16 * u); c.stroke(); c.setLineDash([]); c.fillStyle = '#F9A8D4'; c.font = FT(800, (vert ? 40 : 34) * u); c.textAlign = 'center'; c.fillText('Acá va tu toma a cámara', W / 2, H / 2 - 10 * u); c.font = F(600, 20 * u); c.fillStyle = '#CBD5E1'; c.fillText('Grabala en «Tus materiales» y volvé a armar', W / 2, H / 2 + 26 * u); return; }
  const v = vidEl(e); pausarVideos(e.vid.key); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); if (!v || !v.ok) { c.fillStyle = '#8B95A5'; c.font = F(600, 22 * u); c.textAlign = 'center'; c.fillText(v?.falta ? 'Tu video no está en este navegador: volvé a subirlo' : 'Cargando tu video…', W / 2, H / 2); return; }
  const el = v.el, tgt = clamp((e.vid.ini || 0) + lt, 0, Math.max(0, (el.duration || 1) - .05)), vivo = UI.playing || UI.grabando || UI.guPlay;
  if (vivo) { if (el.paused) { el.currentTime = tgt; el.play().catch(() => {}); } else if (Math.abs(el.currentTime - tgt) > .35) el.currentTime = tgt; } else { if (!el.paused) el.pause(); if (Math.abs(el.currentTime - tgt) > .06 && !el.seeking) el.currentTime = tgt; }
  const vw = el.videoWidth || e.vid.w || 16, vh = el.videoHeight || e.vid.h || 9, s = Math.max(W / vw, H / vh), sw = W / s, sh = H / s; try { c.drawImage(el, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, W, H); } catch (err) {}
  const g = c.createLinearGradient(0, 0, 0, H * .22); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H * .22);
  (e.trazos || []).forEach(z => { const a = easeOut((lt - (z.t0 || 0)) / .35); if (a > 0) dibTrazo(c, z, {x: 0, y: 0, w: W, h: H}, u, a); }); }; }
/* entrada al modo guiado desde el inicio de Creator */
if (typeof vInicio === 'function') { const _vi = vInicio; vInicio = () => _vi().replace('<section class="ar2"', `<a class="gu-cta" href="#creator-guiado">${I('spark', 22)}<span><b>Te guío paso a paso</b><em>Recomendado si es tu primer video: de la idea al video descargado, con Atrás y Deshacer en cada paso.</em></span>${I('next', 18)}</a><section class="ar2"`); }
(function () { const s = document.createElement('style'); s.textContent = `.cs .gu{max-width:920px}.cs .gu-pasos{list-style:none;margin:0 0 12px;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
.cs .gu-pasos button{width:100%;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:10px;border:1px solid var(--cs-line,#2A313C);background:transparent;color:inherit;font:inherit;font-size:.74rem;line-height:1.2;cursor:pointer;min-height:44px}
.cs .gu-pasos b{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#1F2733;font-size:.8rem}.cs .gu-pasos .on button{border-color:#22C55E;background:#22C55E1A}.cs .gu-pasos .on b,.cs .gu-pasos .ok b{background:#22C55E;color:#06210F}.cs .gu-pasos button:disabled{opacity:.45;cursor:not-allowed}
@media (max-width:560px){.cs .gu-pasos span{display:none}}
.cs .gu-paso h2{margin:2px 0 2px;font-size:1.25rem}.cs .gu-paso textarea,.cs .gu-in{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px;border-radius:10px;border:1px solid var(--cs-line,#2A313C);background:#0B0F14;color:inherit}
.cs .gu-fs{border:0;padding:0;margin:14px 0 0}.cs .gu-fs legend{font-weight:700;margin-bottom:6px}.cs .gu-ch{display:flex;flex-wrap:wrap;gap:8px}.cs .gu-ch button{min-height:44px;padding:8px 14px;border-radius:22px;border:1px solid var(--cs-line,#2A313C);background:transparent;color:inherit;font:inherit;cursor:pointer}
.cs .gu-ch button[aria-pressed="true"],.cs .gu-o[aria-pressed="true"]{border-color:#22C55E;background:#22C55E22}
.cs .gu-op{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.cs .gu-o{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:12px;border-radius:12px;border:1px solid var(--cs-line,#2A313C);background:var(--cs-card,#161B22);color:inherit;font:inherit;cursor:pointer;min-height:44px}.cs .gu-o span{font-size:.85rem;opacity:.8}
.cs .gu-mat{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:10px 0}.cs .gu-adj:has(input:disabled){opacity:.6}.cs .gu-h3{margin:14px 0 6px;font-size:1rem}
.cs .gu-wrap{flex-wrap:wrap;gap:8px}.cs .gu-wrap .cs-btn{max-width:100%;white-space:normal}
.cs .gu-bar{position:sticky;bottom:var(--gu-bn,0px);z-index:5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:var(--cs-bg,#0D1117);border-top:1px solid var(--cs-line,#2A313C)}.cs .gu-sp{flex:1}.cs .gu-bar .cs-btn{min-height:44px}
@media (max-width:420px){.cs .gu-bar .cs-btn{flex:1 1 auto;padding-left:10px;padding-right:10px}.cs .gu-bar .gu-sp{display:none}}
.cs .gu-esc{list-style:none;padding:0;margin:10px 0;display:grid;gap:10px}.cs .gu-e{border:1px solid var(--cs-line,#2A313C);border-left:4px solid var(--rc);border-radius:12px;padding:10px;background:var(--cs-card,#161B22);display:grid;gap:8px;min-width:0}
.cs .gu-eh{display:flex;align-items:center;gap:6px}.cs .gu-rol{font-weight:700;font-size:.8rem;color:var(--rc);text-transform:uppercase;letter-spacing:.04em}.cs .gu-eh .cs-ib{width:40px;height:40px}
.cs .gu-mini{margin:0;padding:6px 10px;font-size:.82rem}.cs .gu-rec{display:grid;gap:8px}.cs .gu-rec video{width:100%;max-height:42vh;border-radius:10px;background:#000}
.cs .gu-rr{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cs .gu-rr input{width:100%}.cs .gu-rr output{font-variant-numeric:tabular-nums;font-size:.85rem}@media (max-width:420px){.cs .gu-rr{grid-template-columns:1fr}}
.cs .gu-add{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.cs .gu-prev{display:flex;justify-content:center;background:#000;border-radius:12px;padding:8px}.cs .gu-prev canvas{max-width:100%;max-height:60vh;height:auto;border-radius:8px}
.cs .gu-cta{display:flex;align-items:center;gap:12px;padding:14px 16px;margin:0 0 12px;border-radius:14px;border:1px solid #22C55E;background:linear-gradient(90deg,#22C55E22,#22C55E08);color:inherit;text-decoration:none}.cs .gu-cta span{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.cs .gu-cta em{font-style:normal;font-size:.85rem;opacity:.85}
.cs .cap-hecho{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:24px 12px;border-radius:14px;background:#22C55E14;border:1px solid #22C55E55;color:#BBF7D0}.cs .cap-hecho span{overflow-wrap:anywhere}
.der-c .cs-seg{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.der-c .cs-seg button{white-space:normal;min-height:44px;line-height:1.25;text-align:center}@media (max-width:560px){.der-c .cs-seg{grid-template-columns:1fr}.der-c .cs-seg button{text-align:left}}
.tu-box.mov{display:flex;flex-direction:column;max-height:min(46vh,380px);max-height:min(46dvh,380px);padding:12px 14px;overflow:hidden}.tu-box.mov #tu-d{overflow-y:auto;min-height:0;flex:1 1 auto;font-size:14px}.tu-box.mov h2{font-size:16.5px}.tu-box.mov .tu-acc{flex:none;padding-top:8px}.tu-box.mov .cs-btn{min-height:42px;padding:8px 12px}.tu-box.mov .tu-dots{flex:none;margin:6px 0 0}
.tu-ring{border-width:2px;box-shadow:0 0 0 9999px rgba(5,7,10,.62),0 0 0 4px #22D3EE33}`; document.head.appendChild(s); })();
NAV.splice(1, 0, ['guiado', 'spark', 'Te guío paso a paso']);
{ const _dsp = despues; despues = (...a) => { const r = _dsp(...a); try { guDespues(); } catch (e) {} return r; }; }

/* ---------- v115 (4-dic): Plan Maestro Incremental de FAVIO, P0 ----------
   Pantalla principal nueva con el encabezado centrado AD CREATOR STUDIO, «Analizar un equipo» (piloto Barcelona con resultados reales),
   grabaciones que se escuchan y se borran, y la exportación con su duración real medida. Lo anterior no se borra: la pantalla vieja queda en «Más herramientas». */
const HM_OPS = [
 ['crear', 'film', 'Crear nuevo video', 'Te guío paso a paso', '#creator-guiado', 1],
 ['idea', 'mic', 'Grabar mi idea', 'Contala con un audio', 'cap:idea', 1],
 ['equipo', 'chart', 'Analizar un equipo', 'Rendimiento y evolución', '#creator-equipo', 1],
 ['partido', 'ball', 'Analizar un partido', 'Datos y táctica', '#creator-analisis', 1],
 ['entrenador', 'user', 'Modo entrenador', 'Informes privados', 'pronto', 2],
 ['tv', 'cube', 'Modo televisión', 'Producción profesional', 'pronto', 2]];
const HM_MAS = [['jugador', 'user', 'Analizar un jugador', 'Desde un partido del Mundial 2018', '#creator-analisis'], ['grabar', 'cam', 'Grabar video', 'Cámara del teléfono', 'cap:video'], ['shorts', 'spark', 'Crear Shorts', 'De un video largo a cortos', 'pronto'], ['editor', 'edit', 'Editor avanzado', 'Escenas, capas y animaciones', '#creator-editor'], ['mas', 'cog', 'Más herramientas', 'Estudio de captura, niveles y guía', '#creator-herramientas']];
const HM_PRONTO = {entrenador: 'El modo entrenador (videos privados para tu plantel) está planificado para la etapa P2. Hoy podés armar un análisis del rival con «Analizar un equipo» y descargarlo.', tv: 'El modo televisión (placas, marcadores y formatos de producción) está planificado para la etapa P2. Hoy podés exportar en horizontal 16:9 y 1080p.', shorts: 'Convertir un video largo en cortos está planificado para la etapa P3. Hoy podés recortar tu video en partes en «Crear nuevo video».'};
const ETAPAS_P = ['Idea', 'Datos', 'Guion', 'Grabación', 'Edición', 'Exportar'];
function etapasDe(p) { const ok = [!!(p.instrucciones?.literal || (p.guion || '').replace(/\[[^\]]*\]|\[Escribí[^\]]*\]/g, '').trim()), !!(p.partido || p.escenas.some(e => e.paq || ['datos', 'serie', 'calor', 'ficha', 'tarjeta'].includes(e.tipo))), p.escenas.some(e => (e.texto || '').trim()), !!(p.narr || p.escenas.some(e => e.tipo === 'video' && e.vid)), (p.actualizado || '') > (p.creado || '') && p.actualizado !== p.creado, !!p.exportado]; return ok; }
function hmTile([k, ic, t, d, to, pri]) { const pr = to === 'pronto', at = to.startsWith('cap:') ? `data-cs="cap" data-m="${to.slice(4)}"` : pr ? `data-cs="hmpronto" data-k="${k}"` : '';
 return to.startsWith('#') ? `<a class="hm-op ${k === 'crear' ? 'pri' : ''}" href="${to}">${I(ic, 22)}<span><b>${t}</b><em>${d}</em></span><i class="hm-chev">${I('next', 16)}</i></a>` : `<button type="button" class="hm-op ${pr ? 'pronto' : ''}" ${at}>${I(ic, 22)}<span><b>${t}</b><em>${pr ? 'Próximamente' : d}</em></span><i class="hm-chev">${I('next', 16)}</i></button>`; }
function vHome() { const P = ST.proyectos.slice().sort((a, b) => String(b.actualizado).localeCompare(String(a.actualizado))).slice(0, 4);
 return marco('', `<div class="hm"><header class="hm-h"><span class="hm-ad">${lpLogo(16)} AnalyticData</span><h1>AD CREATOR STUDIO</h1><p>Tu inteligencia. Tu voz. Tu contenido.</p></header>
 <section aria-labelledby="hm-q"><h2 id="hm-q" class="hm-q">¿Qué querés crear hoy?</h2><div class="hm-ops">${HM_OPS.map(hmTile).join('')}</div>
 <details class="hm-mas"><summary>Más opciones</summary><div class="hm-ops sm">${HM_MAS.map(hmTile).join('')}</div></details></section>
 <section class="hm-sec" aria-labelledby="hm-p"><div class="hm-sh"><h2 id="hm-p">Mis proyectos</h2>${ST.proyectos.length ? `<a href="#creator-proyectos">Ver todos ${I('next', 14)}</a>` : ''}</div>
 ${P.length ? `<div class="hm-pl">${P.map(p => { const E = etapasDe(p), n = E.filter(Boolean).length; return `<article class="hm-pc"><canvas class="cs-thumb" data-pid="${p.id}" width="${p.formato === '16:9' ? 320 : 180}" height="${p.formato === '9:16' ? 320 : 180}" aria-hidden="true"></canvas><div class="hm-pb"><b>${h(p.nombre)}</b><small>${p.exportado ? 'Exportado' : 'Borrador'} · ${p.formato} · ${mmss0(total(p))}${p.partido?.fuente === 'demo' ? ' · demostración' : ''}</small>
  <div class="hm-et" role="img" aria-label="Avance: ${n} de 6 etapas">${ETAPAS_P.map((t, i) => `<span class="${E[i] ? 'ok' : ''}" title="${t}">${t}</span>`).join('')}</div><div class="cs-row"><button type="button" class="cs-btn sm pri" data-cs="hmseguir" data-id="${p.id}">Continuar</button><button type="button" class="cs-btn sm" data-cs="abrir" data-id="${p.id}">Editor</button></div></div></article>`; }).join('')}</div>`
  : `<div class="hm-vacio"><p>Todavía no tenés proyectos.</p><a class="cs-btn pri" href="#creator-equipo?q=barcelona">${I('chart', 16)} Probar con el análisis del Barcelona</a><p class="cs-nota">Usa resultados reales de football-data.org. No hay imágenes de partidos y los escudos no entran en el video.</p></div>`}</section>
 <section class="hm-sec"><h2>De tu idea al video final en 5 pasos</h2><ol class="hm-5">${[['mic', 'Contá tu idea', 'Con audio, texto o video'], ['chart', 'Sumamos los datos', 'Con su origen a la vista'], ['board', 'Armamos las escenas', 'Datos, pizarra y tu toma'], ['cam', 'Grabá tu voz', 'Tu voz real, no se reemplaza'], ['down', 'Revisá y exportá', 'Vertical, horizontal o cuadrado']].map(([ic, t, d], i) => `<li>${I(ic, 18)}<span><b>${i + 1}. ${t}</b><em>${d}</em></span></li>`).join('')}</ol><p class="hm-go"><a class="cs-btn pri big" href="#creator-guiado">Comenzar</a></p></section>
 <p class="hm-pie">Prueba piloto: fútbol. Próxima etapa: creadores de cualquier tema.</p></div>`); }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs .hm')) return; const a = b.dataset.cs;
 if (a === 'hmpronto') { aviso(HM_PRONTO[b.dataset.k] || 'Próximamente.'); return; }
 if (a === 'hmseguir') { const p = ST.proyectos.find(x => x.id === b.dataset.id); if (!p) return; ST.actual = p.id; if (p.guiado) { ST.gu.pid = p.id; ST.gu.paso = p.exportado ? 5 : 4; guardarYa(); location.hash = 'creator-guiado'; } else irEditor(); } });

/* ---------- Analizar un equipo (piloto Barcelona del §31): resultados reales, sin inventar táctica ---------- */
UI.eq = Object.assign({q: '', id: null, n: 10, cond: 'todos', comp: 'todas', cmp: true, fmt: '16:9', enf: 0, usar: {}}, UI.eq || {});
const nrm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function eqLista() { if (UI.eqL) return UI.eqL; const cnt = {}; S.P.forEach(x => { if (!jugado(x) || x.gl == null) return; cnt[x.l] = (cnt[x.l] || 0) + 1; cnt[x.v] = (cnt[x.v] || 0) + 1; });
 return UI.eqL = Object.keys(cnt).filter(id => cnt[id] >= 5 && S.E[id]).map(id => ({id: +id, n: S.E[id].n, s: S.E[id].s || S.E[id].n, k: nrm(S.E[id].n + ' ' + (S.E[id].s || '') + ' ' + (S.E[id].tla || '')), pj: cnt[id]})).sort((a, b) => b.pj - a.pj); }
function eqBuscar(q) { const t = nrm(q).trim(); if (!t) return []; return eqLista().filter(e => e.k.includes(t)).slice(0, 8); }
function eqPartidos(id) { return S.P.filter(x => jugado(x) && x.gl != null && (x.l === id || x.v === id)).sort((a, b) => String(b.f).localeCompare(String(a.f))); }
function eqResumen(id, L) { const r = {pj: L.length, v: 0, e: 0, d: 0, pts: 0, gf: 0, gc: 0, cero: 0, loc: [0, 0], vis: [0, 0], htG: 0, htGg: 0, htP: 0, htPno: 0, serie: []}; let acc = 0;
 L.slice().reverse().forEach(x => { const loc = x.l === id, a = loc ? x.gl : x.gv, b = loc ? x.gv : x.gl, pt = a > b ? 3 : a === b ? 1 : 0; r.gf += a; r.gc += b; r.pts += pt; if (pt === 3) r.v++; else if (pt === 1) r.e++; else r.d++; if (!b) r.cero++; (loc ? r.loc : r.vis)[0] += pt; (loc ? r.loc : r.vis)[1]++;
  if (x.hl != null) { const ha = loc ? x.hl : x.hv, hb = loc ? x.hv : x.hl; if (ha > hb) { r.htG++; if (pt === 3) r.htGg++; } if (ha < hb) { r.htP++; if (pt) r.htPno++; } } acc += pt; r.serie.push(acc); });
 r.ppg = r.pj ? r.pts / r.pj : 0; r.gfpg = r.pj ? r.gf / r.pj : 0; r.gcpg = r.pj ? r.gc / r.pj : 0; return r; }
function eqAnalisis() { const id = UI.eq.id; if (!id) return null; const T = eqPartidos(id).filter(x => (UI.eq.cond === 'todos' || (UI.eq.cond === 'local' ? x.l === id : x.v === id)) && (UI.eq.comp === 'todas' || x.c === UI.eq.comp));
 const n = UI.eq.n, A = T.slice(0, n), B = UI.eq.cmp ? T.slice(n, n * 2) : []; if (!A.length) return {id, A, B, rA: null};
 const rA = eqResumen(id, A), rB = B.length >= Math.min(3, n) ? eqResumen(id, B) : null, N = eqN(id), f1 = d => d.toFixed(1).replace('.', ','), f2 = d => d.toFixed(2).replace('.', ','), C = [];
 const ctx = UI.eq.cond === 'local' ? ' como local' : UI.eq.cond === 'visitante' ? ' como visitante' : '';
 C.push([`En sus últimos ${rA.pj} partidos${ctx}, ${N} ganó ${rA.v}, empató ${rA.e} y perdió ${rA.d}.`, 'hecho', 'medido']);
 C.push([`Sumó ${f2(rA.ppg)} puntos por partido, con ${f1(rA.gfpg)} goles a favor y ${f1(rA.gcpg)} en contra por partido.`, 'estadistica', 'medido']);
 if (rA.cero) C.push([`No le hicieron goles en ${rA.cero} de ${rA.pj} partidos.`, 'estadistica', 'medido']);
 if (rB) { const d = rA.ppg - rB.ppg; C.push([`En los ${rB.pj} partidos anteriores había sumado ${f2(rB.ppg)} puntos por partido (${f1(rB.gfpg)} a favor y ${f1(rB.gcpg)} en contra).`, 'estadistica', 'medido']);
  C.push([Math.abs(d) < .35 ? `Sus resultados se mantienen parecidos entre un período y otro.` : d > 0 ? `${N} mejoró sus resultados respecto del período anterior.` : `${N} empeoró sus resultados respecto del período anterior.`, 'interpretacion', '']);
  C.push([`¿Qué cambió en su juego entre un período y otro? Los resultados no lo explican solos: hace falta ver táctica o datos de eventos.`, 'hipotesis', '']); }
 if (UI.eq.cond === 'todos' && rA.loc[1] >= 2 && rA.vis[1] >= 2) { const pl = rA.loc[0] / rA.loc[1], pv = rA.vis[0] / rA.vis[1]; C.push([`Como local sumó ${f2(pl)} puntos por partido y como visitante ${f2(pv)}.`, 'estadistica', 'medido']); if (Math.abs(pl - pv) >= .6) C.push([pl > pv ? `Rinde bastante mejor en su cancha.` : `Le va mejor fuera de casa que en su cancha.`, 'interpretacion', '']); }
 if (rA.htG >= 2) C.push([`Cuando ganaba al descanso (${rA.htG} veces), terminó ganando ${rA.htGg}.`, 'estadistica', 'medido']);
 if (rA.htP >= 1) C.push([`Cuando perdía al descanso (${rA.htP} veces), no perdió en ${rA.htPno}.`, 'estadistica', 'medido']);
 C.push([`Una idea táctica para explicar en la pizarra.`, 'ilustrativo', 'ilustrativo']);
 return {id, N, A, B, rA, rB, C}; }
const EQ_ENF = ['¿Cómo viene {N}?', '¿Qué cambió en {N}?', '¿Cómo le va a {N} de visitante?', 'Las claves de {N} en sus últimos {n} partidos'];
const EQ_OR = {hecho: 'Hecho', estadistica: 'Estadística', interpretacion: 'Interpretación', hipotesis: 'Hipótesis', ilustrativo: 'Ilustrativo'};
function vEquipo() { const q = (location.hash.split('?q=')[1] || ''); if (q && !UI.eq.id && !UI.eq.q) { UI.eq.q = decodeURIComponent(q); const r = eqBuscar(UI.eq.q); if (r.length) UI.eq.id = r[0].id; }
 const X = eqAnalisis(), R = eqBuscar(UI.eq.q), comps = UI.eq.id ? [...new Set(eqPartidos(UI.eq.id).map(x => x.c))] : [];
 const rap = ['Barcelona', 'Real Madrid', 'Bayern', 'Manchester City', 'River', 'Boca'].map(n => eqBuscar(n)[0]).filter(Boolean);
 return marco('equipo', `<div class="eq"><div class="cs-ph"><div><h1>Analizar un equipo</h1><p class="cs-sub">Elegís el equipo y el período, mirás qué dicen los resultados (con su origen) y Creator arma el video. Vos ponés tu lectura y tu voz.</p></div></div>
 <section class="cs-box"><span class="cs-k">1 · Equipo</span><label class="cs-lab" for="eq-q">Buscá un equipo</label><input id="eq-q" class="gu-in" data-eq="q" value="${h(UI.eq.q)}" placeholder="Ej.: Barcelona" autocomplete="off">
  ${R.length && !(UI.eq.id && R.length === 1 && R[0].id === UI.eq.id) ? `<div class="eq-res">${R.map(e => `<button type="button" data-cs="eqsel" data-id="${e.id}" aria-pressed="${UI.eq.id === e.id}">${escE(e.id)}${h(e.n)} <small>${e.pj} partidos</small></button>`).join('')}</div>` : UI.eq.q && !R.length ? '<p class="cs-nota">No encontramos ese equipo en las ligas que cubre AD Analytics.</p>' : ''}
  ${!UI.eq.q ? `<div class="eq-res">${rap.map(e => `<button type="button" data-cs="eqsel" data-id="${e.id}">${escE(e.id)}${h(e.s)}</button>`).join('')}</div>` : ''}</section>
 ${UI.eq.id ? `<section class="cs-box"><span class="cs-k">2 · Período</span><h3 class="eq-t">${escE(UI.eq.id, 'cs-esc-lg')}<span>${h(eqNL(UI.eq.id))}</span></h3>
  <div class="gu-ch" role="group" aria-label="Cantidad de partidos">${[5, 10, 20].map(n => `<button type="button" data-cs="eqn" data-n="${n}" aria-pressed="${UI.eq.n === n}">Últimos ${n}</button>`).join('')}</div>
  <div class="gu-ch" role="group" aria-label="Condición">${[['todos', 'Todos'], ['local', 'Como local'], ['visitante', 'Como visitante']].map(([k, t]) => `<button type="button" data-cs="eqcond" data-k="${k}" aria-pressed="${UI.eq.cond === k}">${t}</button>`).join('')}</div>
  ${comps.length > 1 ? `<label class="cs-lab">Competición<select data-eq="comp"><option value="todas">Todas</option>${comps.map(c => `<option value="${c}" ${UI.eq.comp === c ? 'selected' : ''}>${h(S.CC[c]?.n || c)}</option>`).join('')}</select></label>` : ''}
  <label class="cs-chk"><input type="checkbox" data-eq="cmp" ${UI.eq.cmp ? 'checked' : ''}> Comparar con los ${UI.eq.n} partidos anteriores</label>
  <p class="cs-nota">Comparar gestiones de entrenadores: todavía no tenemos la fecha de cada cambio de DT. Cuando la tengamos, se elige la gestión; hoy se comparan dos períodos seguidos.</p></section>` : ''}
 ${X && X.rA ? `<section class="cs-box"><span class="cs-k">3 · Qué dicen los resultados</span><p class="cs-nota">Fuente: football-data.org (resultados), cálculo AnalyticData. Sin xG, eventos ni tracking de clubes: lo táctico va en pizarra Ilustrativa.</p>
  <div class="eq-kpi">${[['Partidos', X.rA.pj, X.rB?.pj], ['Puntos por partido', X.rA.ppg.toFixed(2).replace('.', ','), X.rB?.ppg.toFixed(2).replace('.', ',')], ['Goles a favor por partido', X.rA.gfpg.toFixed(1).replace('.', ','), X.rB?.gfpg.toFixed(1).replace('.', ',')], ['Goles en contra por partido', X.rA.gcpg.toFixed(1).replace('.', ','), X.rB?.gcpg.toFixed(1).replace('.', ',')]].map(([t, a, b]) => `<div><small>${t}</small><b>${a}</b>${b != null ? `<em>antes ${b}</em>` : ''}</div>`).join('')}</div>
  <details class="eq-det"><summary>Ver los ${X.A.length} partidos</summary><div class="tbl-w"><table class="cs-tbl"><thead><tr><th>Fecha</th><th>Rival</th><th></th><th>Resultado</th></tr></thead><tbody>${X.A.map(x => { const loc = x.l === X.id, a = loc ? x.gl : x.gv, b = loc ? x.gv : x.gl; return `<tr><td>${fecha(x.f)}</td><td><span class="cs-eqc">${escE(loc ? x.v : x.l, 'cs-esc-sm')}${h(eqN(loc ? x.v : x.l))}</span></td><td>${loc ? 'L' : 'V'}</td><td><b class="eq-r ${a > b ? 'g' : a < b ? 'p' : 'e'}">${a}-${b}</b></td></tr>`; }).join('')}</tbody></table></div></details>
  <span class="cs-k">4 · Elegí qué usar en el video</span><ul class="eq-c">${X.C.map(([t, af, o], i) => { const on = UI.eq.usar[i] ?? !(af === 'hipotesis'); return `<li><label class="cs-chk"><input type="checkbox" data-eq="usar" data-i="${i}" ${on ? 'checked' : ''}><span><span class="an-a a-${af}">${EQ_OR[af]}</span>${o && af !== 'ilustrativo' ? ` <span class="an-o o-${o}">Medido</span>` : ''} ${h(t)}</span></label></li>`; }).join('')}</ul>
  <span class="cs-k">5 · Enfoque</span><div class="gu-ch">${EQ_ENF.map((t, i) => `<button type="button" data-cs="eqenf" data-i="${i}" aria-pressed="${UI.eq.enf === i}">${h(t.replace('{N}', X.N).replace('{n}', UI.eq.n))}</button>`).join('')}</div>
  <label class="cs-lab" for="eq-mi">Tu lectura (opcional): lo que vos ves y los datos no dicen</label><textarea id="eq-mi" class="gu-in" rows="3" data-eq="mi" placeholder="Ej.: Para mí presiona más arriba que antes y eso le da más pelotas en campo rival.">${h(UI.eq.mi || '')}</textarea>
  <div class="cs-row gu-wrap"><button type="button" class="cs-btn" data-cs="cap" data-m="idea">${I('mic', 16)} Grabar mi idea</button></div>
  <span class="cs-k">6 · Formato</span><div class="gu-ch">${[['16:9', 'Horizontal 16:9'], ['9:16', 'Vertical 9:16'], ['1:1', 'Cuadrado 1:1']].map(([k, t]) => `<button type="button" data-cs="eqfmt" data-k="${k}" aria-pressed="${UI.eq.fmt === k}">${t}</button>`).join('')}</div><p class="cs-nota">Después podés exportar vertical y horizontal a la vez.</p>
  <p class="cs-row"><button type="button" class="cs-btn pri big" data-cs="eqvideo">${I('film', 16)} Armar el video con esto</button></p></section>` : X ? '<section class="cs-box"><p class="cs-nota">No hay partidos para ese filtro.</p></section>' : ''}</div>`); }
function eqCrearVideo() { const X = eqAnalisis(); if (!X?.rA) return; const N = X.N, tit = EQ_ENF[UI.eq.enf].replace('{N}', N).replace('{n}', UI.eq.n), usar = X.C.filter((c, i) => UI.eq.usar[i] ?? c[1] !== 'hipotesis');
 const p = nuevoProyecto({nombre: tit, partido: null, plantilla: 'blanco', formato: UI.eq.fmt, tono: 'tactico'}), rot = 'Medido · football-data.org (resultados) · cálculo AnalyticData', pq = a => ({o: 'medido', a, rot, tipo: 'equipo'}), E = [Object.assign(escena('portada'), {titulo: tit, rol: 'marco', tituloAuto: false})];
 if (X.rB) { p.partido = {fuente: 'real', id: 'eq-' + X.id, etiqueta: rot, comp: N, fecha: X.A[0].f, jugado: false, L: {n: `Últimos ${X.rA.pj}`, nl: `Últimos ${X.rA.pj}`, t: 'HOY'}, V: {n: `${X.rB.pj} anteriores`, nl: `${X.rB.pj} anteriores`, t: 'ANT'},
   metricas: [{k: 'ppg', n: 'Puntos por partido', l: +X.rA.ppg.toFixed(2), v: +X.rB.ppg.toFixed(2), d: 2}, {k: 'gf', n: 'Goles a favor por partido', l: +X.rA.gfpg.toFixed(1), v: +X.rB.gfpg.toFixed(1), d: 1}, {k: 'gc', n: 'Goles en contra por partido', l: +X.rA.gcpg.toFixed(1), v: +X.rB.gcpg.toFixed(1), d: 1}, {k: 'v', n: 'Partidos ganados', l: X.rA.v, v: X.rB.v, d: 0}], cobertura: {eventos: false, tracking: false, resultado: true, forma: true}, capturado: new Date().toISOString()};
  E.push(Object.assign(escena('datos'), {titulo: 'Antes y ahora', metricas: ['ppg', 'gf', 'gc', 'v'], rol: 'dato', paq: pq('estadistica'), dur: 9})); }
 else E.push(Object.assign(escena('ficha'), {titulo: N, ficha: {nombre: eqNL(X.id), sub: `Últimos ${X.rA.pj} partidos`, M: [{n: 'Ganados', v: X.rA.v, d: 0}, {n: 'Empatados', v: X.rA.e, d: 0}, {n: 'Perdidos', v: X.rA.d, d: 0}, {n: 'Puntos por partido', v: +X.rA.ppg.toFixed(2), d: 2, max: 3}, {n: 'Goles a favor por partido', v: +X.rA.gfpg.toFixed(1), d: 1}]}, rol: 'dato', paq: pq('estadistica'), dur: 8}));
 const et = X.A.slice().reverse().map((x, i) => String(i + 1)), S2 = [{n: `Últimos ${X.rA.pj}`, v: X.rA.serie}]; if (X.rB && X.rB.pj === X.rA.pj) S2.push({n: `${X.rB.pj} anteriores`, v: X.rB.serie});
 E.push(Object.assign(escena('serie'), {titulo: 'Puntos acumulados partido a partido', serie: {et, S: S2, unidad: 'puntos'}, rol: 'dato', paq: pq('estadistica'), dur: 8}));
 usar.forEach(([t, af]) => { if (af === 'ilustrativo') { E.push(Object.assign(escena('pizarra', {jugada: 'presion'}), {titulo: 'Mi lectura en la pizarra', texto: '', rol: 'tactico'})); return; } const e = escena('texto'); e.titulo = EQ_OR[af]; e.texto = t; e.rol = af === 'interpretacion' || af === 'hipotesis' ? 'idea' : 'dato'; if (af === 'hecho' || af === 'estadistica') e.paq = pq(af); else e.afirmacion = af; e.dur = clamp(Math.round((durLectura(t) + 1.5) * 2) / 2, 3, 12); E.push(e); });
 const mi = (UI.eq.mi || '').trim(); if (mi) E.push(Object.assign(escena('texto'), {titulo: 'Mi lectura', texto: mi, rol: 'idea', afirmacion: 'interpretacion', dur: clamp(Math.round((durLectura(mi) + 1.5) * 2) / 2, 3, 20)}));
 E.push(Object.assign(escena('cierre'), {titulo: 'Conclusión', rol: 'marco'})); p.escenas = E; p.guion = usar.map(c => c[0]).concat(mi ? [mi] : []).join('\n'); p.guiado = true; p.objetivo = Math.round(total(p));
 p.instrucciones = {literal: mi || tit, interpretacion: [`Analizar un equipo: ${eqNL(X.id)}, últimos ${UI.eq.n}${UI.eq.cmp ? ' comparado con los anteriores' : ''}`], aclaraciones: []}; p.origen = {de: 'equipo', f: new Date().toISOString(), rot};
 if (typeof origenDe === 'function') origenDe(p); guardarVersion(p, 'Armado desde Analizar un equipo'); ST.gu.pid = p.id; ST.gu.paso = 4; ST.gu.estilo = 'analisis'; ST.actual = p.id; guardarYa(); location.hash = 'creator-guiado'; aviso('Video armado. Revisá cada parte, sumá tu voz o tu toma y exportá.'); }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs .eq')) return; const a = b.dataset.cs;
 if (a === 'eqsel') { UI.eq.id = +b.dataset.id; UI.eq.q = eqNL(UI.eq.id); UI.eq.usar = {}; UI.eq.comp = 'todas'; render(); return; }
 if (a === 'eqn') { UI.eq.n = +b.dataset.n; UI.eq.usar = {}; render(); return; } if (a === 'eqcond') { UI.eq.cond = b.dataset.k; UI.eq.usar = {}; render(); return; }
 if (a === 'eqenf') { UI.eq.enf = +b.dataset.i; render(); return; } if (a === 'eqfmt') { UI.eq.fmt = b.dataset.k; render(); return; }
 if (a === 'eqvideo') { eqCrearVideo(); return; } });
document.addEventListener('input', ev => { const t = ev.target; if (!t.closest?.('.cs .eq') || !t.dataset.eq) return; const k = t.dataset.eq;
 if (k === 'q') { UI.eq.q = t.value; UI.eq.id = null; clearTimeout(UI.eqT); UI.eqT = setTimeout(() => { const pos = t.selectionStart; render(); const n = $q('#eq-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }, 250); return; }
 if (k === 'mi') { UI.eq.mi = t.value; return; } });
document.addEventListener('change', ev => { const t = ev.target; if (!t.closest?.('.cs .eq') || !t.dataset.eq) return; const k = t.dataset.eq;
 if (k === 'comp') { UI.eq.comp = t.value; UI.eq.usar = {}; render(); } if (k === 'cmp') { UI.eq.cmp = t.checked; UI.eq.usar = {}; render(); } if (k === 'usar') UI.eq.usar[+t.dataset.i] = t.checked; });
/* la idea grabada desde «Analizar un equipo» se suma a «Tu lectura» (no se usa como narración) */
addEventListener('hashchange', () => { if (/creator-equipo/.test(location.hash) && UI.ar?.idea && !UI.eq.mi) UI.eq.mi = UI.ar.idea; });

/* ---------- grabaciones: escuchar, ver la transcripción, borrar y elegir para qué es ---------- */
function capHechoAudio() { const m = CAP.modo, it = CAP.ult, lit = (it?.literal || '').trim();
 return `<div class="cap-hecho">${I('check', 36)}<b>${m === 'narr' ? 'Narración guardada' : 'Idea guardada'}</b>${CAP.ultUrl ? `<audio controls preload="metadata" src="${CAP.ultUrl}"></audio>` : ''}
 <div class="cap-tr"><small>Transcripción</small>${lit ? `<p>“${h(lit)}”</p>` : `<p class="cs-nota">Este navegador no transcribe solo. Escribila acá o dictala: en el iPhone tocá el cuadro y después el micrófono del teclado.</p><textarea id="cap-trx" class="cap-trx" rows="3" maxlength="2000" placeholder="Ej.: Quiero un video de un minuto sobre cómo presionó el equipo" aria-label="Transcripción de la grabación"></textarea><button type="button" class="cs-btn sm pri" data-cs="captrx">${I('check', 14)} Guardar transcripción</button>`}</div>
 <p class="cs-nota">${m === 'narr' ? 'Es tu narración: va a sonar en el video con tu voz real.' : 'Es una instrucción para armar el video: no va a sonar en el video, salvo que elijas usarla como narración.'} La encontrás en «Tus materiales».</p>
 <div class="cs-row gu-wrap">${m === 'idea' && it ? `<button type="button" class="cs-btn sm" data-cs="capnarr">${I('mic', 14)} Usarla como narración</button>` : ''}${it ? `<button type="button" class="cs-btn sm danger" data-cs="capborrar">${I('trash', 14)} Borrar esta grabación</button>` : ''}</div></div>`; }
{ const _cc = cuerpoCap; cuerpoCap = () => { const html = _cc(); if (CAP.est !== 'hecho' || !(CAP.modo === 'idea' || CAP.modo === 'narr')) return html; return html.replace(/<div class="cap-hecho">[\s\S]*?<\/div>/, capHechoAudio()); }; }
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('#cs-cap')) return; const a = b.dataset.cs, it = CAP.ult;
 if (a === 'capborrar' && it) { if (!confirm('¿Borrar esta grabación? No se puede recuperar.')) return; await quitarDeMesa(it.id); CAP.ult = null; if (CAP.ultUrl) URL.revokeObjectURL(CAP.ultUrl); CAP.ultUrl = null; aviso('Grabación borrada.'); abrirCaptura(CAP.modo); return; }
 if (a === 'capnarr' && it) { ST.bib.forEach(x => { if (x.tipo === 'narr' && x !== it) x.tipo = 'audio'; }); it.tipo = 'narr'; guardarYa(); pintarMesa(); aviso('Listo: esta grabación va a sonar como narración del video.'); b.remove(); } }, true);

/* ---------- exportación: duración real del archivo, dónde se guarda, compartir y pantalla encendida ---------- */
async function exVerificar(tot, st) { const box = st || $q('#cs-expst'); if (!box || !UI.videos?.length) return; const L = [];
 const pr = proy(); for (const v of UI.videos) { const m = await Promise.race([durMedia(v.blob, 'video'), new Promise(ok => setTimeout(() => ok(null), 10000))]).catch(() => null), d = m?.dur; L.push(d ? `${v.f}: el archivo dura ${mmss(d)} (previsto ${mmss(tot)})${Math.abs(d - tot) > 1 ? ' · hay diferencia: avisanos con el dispositivo que usaste' : ' ✓'}${m.w ? ` · ${m.w}×${m.h}` : ''}` : `${v.f}: no se pudo medir la duración en este navegador`);
  const sha = await exHuella(v.blob); if (sha) L.push(`${v.f}: huella SHA-256 ${sha.slice(0, 12)}… (queda en la ficha de procedencia)`); if (pr) { pr.exportes = [{f: new Date().toISOString(), formato: v.f, archivo: v.fname, tipo: v.blob.type, bytes: v.blob.size, duracion_prevista_s: +tot.toFixed(2), duracion_medida_s: d ? +d.toFixed(2) : null, ancho: m?.w || null, alto: m?.h || null, sha256: sha}].concat(pr.exportes || []).slice(0, 20); } }
 if (pr) guardarYa();
 const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), and = /Android/i.test(navigator.userAgent);
 const donde = ios ? 'En iPhone y iPad: «Guardar» lo deja en la app Archivos › Descargas. Para tenerlo en Fotos, tocá «Compartir» y elegí «Guardar video».' : and ? 'En Android: queda en la carpeta Descargas (app Archivos). Con «Compartir» lo mandás directo a WhatsApp, YouTube o Galería.' : 'En la computadora: queda en tu carpeta Descargas.';
 const f0 = UI.videos[0]; let puede = false; try { puede = !!(navigator.canShare && navigator.canShare({files: [new File([f0.blob], f0.fname, {type: f0.blob.type})]})); } catch (e) {}
 const dst = document.contains(box) ? box : $q('#cs-expst'); if (!dst) return; dst.querySelector('.ex-ver')?.remove(); const d = document.createElement('div'); d.className = 'ex-ver'; d.innerHTML = `<p class="cs-nota">${L.map(h).join('<br>')}</p><p class="cs-nota"><b>¿Dónde queda?</b> ${h(donde)}</p>${puede ? `<div class="cs-row gu-wrap">${UI.videos.map((v, i) => `<button type="button" class="cs-btn sm" data-cs="exshare" data-i="${i}">${I('spark', 14)} Compartir ${v.f}</button>`).join('')}</div>` : ''}`; dst.appendChild(d); }
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs="exshare"]'); if (!b) return; const v = UI.videos?.[+b.dataset.i]; if (!v) return;
 try { await navigator.share({files: [new File([v.blob], v.fname, {type: v.blob.type})], title: proy()?.nombre || 'Mi video'}); } catch (err) { if (err?.name !== 'AbortError') aviso('No se pudo abrir «Compartir». Usá «Guardar».'); } });
{ const _ex = exportar; exportar = async (...a) => { let wl = null; try { wl = await navigator.wakeLock?.request('screen'); } catch (e) {} try { return await _ex(...a); } finally { try { await wl?.release(); } catch (e) {} } }; }
(function () { const s = document.createElement('style'); s.textContent = `.cs .hm{max-width:1040px;margin:0 auto}.cs .hm-h{text-align:center;padding:18px 8px 6px}.cs .hm-ad{display:inline-flex;align-items:center;gap:6px;font-size:.8rem;color:#94A3B8;letter-spacing:.02em}
.cs .hm-h h1{margin:6px 0 4px;font:800 clamp(1.6rem,5.5vw,2.6rem)/1.05 Montserrat,Inter,system-ui,sans-serif;letter-spacing:.06em;color:#F1F5F9}.cs .hm-h p{margin:0;color:#7DD3FC;font-size:.95rem}
.cs .hm-q{text-align:center;font-size:1.2rem;margin:18px 0 12px}.cs .hm-ops{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}.cs .hm-ops.sm{grid-template-columns:repeat(5,minmax(0,1fr));margin-top:10px}
.cs .hm-op{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:16px 10px;min-height:112px;border-radius:14px;border:1px solid #263142;background:#111821;color:#E2E8F0;text-decoration:none;font:inherit;cursor:pointer;box-sizing:border-box;min-width:0}
.cs .hm-op svg{color:#38BDF8}.cs .hm-op span{display:flex;flex-direction:column;gap:2px;min-width:0}.cs .hm-op b{font-size:.92rem;line-height:1.2}.cs .hm-op em{font-style:normal;font-size:.76rem;color:#94A3B8}.cs .hm-chev{display:none}
.cs .hm-op.pri{border-color:#22C55E;background:linear-gradient(180deg,#22C55E26,#22C55E0D)}.cs .hm-op.pri svg{color:#4ADE80}.cs .hm-op.pronto{opacity:.72}.cs .hm-op.pronto em{color:#FBBF24}.cs .hm-op:hover,.cs .hm-op:focus-visible{border-color:#38BDF8}
.cs .hm-mas{margin-top:10px}.cs .hm-mas summary{cursor:pointer;text-align:center;color:#7DD3FC;font-weight:600;padding:8px;min-height:44px;display:flex;align-items:center;justify-content:center;list-style:none}
.cs .hm-sec{margin-top:22px}.cs .hm-sec h2{font-size:1.05rem;margin:0 0 10px}.cs .hm-sh{display:flex;justify-content:space-between;align-items:center}.cs .hm-sh a{color:#7DD3FC;font-size:.88rem;text-decoration:none;display:inline-flex;align-items:center;gap:4px;min-height:44px}
.cs .hm-pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:10px}.cs .hm-pc{display:flex;gap:12px;padding:10px;border-radius:12px;border:1px solid #263142;background:#111821;min-width:0}.cs .hm-pc .cs-thumb{width:96px;height:auto;align-self:flex-start;border-radius:8px;flex:none}
.cs .hm-pb{display:flex;flex-direction:column;gap:6px;min-width:0;flex:1}.cs .hm-pb b{overflow-wrap:anywhere}.cs .hm-pb small{color:#94A3B8}.cs .hm-et{display:flex;flex-wrap:wrap;gap:3px}.cs .hm-et span{font-size:.66rem;padding:2px 6px;border-radius:8px;background:#1E293B;color:#64748B}.cs .hm-et span.ok{background:#22C55E26;color:#86EFAC}
.cs .hm-vacio{text-align:center;padding:16px;border:1px dashed #263142;border-radius:12px}.cs .hm-5{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.cs .hm-5 li{display:flex;gap:8px;align-items:flex-start;padding:10px;border-radius:12px;background:#0F172A;border:1px solid #1E293B;min-width:0}
.cs .hm-5 svg{color:#38BDF8;flex:none;margin-top:2px}.cs .hm-5 span{display:flex;flex-direction:column;min-width:0}.cs .hm-5 b{font-size:.86rem}.cs .hm-5 em{font-style:normal;font-size:.76rem;color:#94A3B8}.cs .hm-go{text-align:center;margin:14px 0 0}.cs .hm-pie{text-align:center;color:#64748B;font-size:.8rem;margin:18px 0 8px}
@media (max-width:900px){.cs .hm-ops{grid-template-columns:repeat(3,minmax(0,1fr))}.cs .hm-ops.sm{grid-template-columns:repeat(3,minmax(0,1fr))}.cs .hm-5{grid-template-columns:1fr 1fr}}
@media (max-width:560px){.cs .hm-ops,.cs .hm-ops.sm{grid-template-columns:1fr;gap:8px}.cs .hm-op{flex-direction:row;justify-content:flex-start;text-align:left;min-height:56px;padding:10px 12px}.cs .hm-op span{flex:1}.cs .hm-chev{display:block;color:#64748B}.cs .hm-5{grid-template-columns:1fr}.cs .hm-h{padding-top:10px}}
.cs .eq{max-width:920px}.cs .eq-res{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.cs .eq-res button{min-height:44px;padding:8px 12px;border-radius:10px;border:1px solid #263142;background:#111821;color:inherit;font:inherit;cursor:pointer}.cs .eq-res button[aria-pressed="true"]{border-color:#22C55E}.cs .eq-res small{color:#94A3B8}
.cs .cs-esc{width:20px;height:20px;object-fit:contain;flex:none;vertical-align:middle;display:inline-block}.cs .cs-esc.cs-esc-sm{width:16px;height:16px}.cs .cs-esc.cs-esc-lg{width:32px;height:32px}.cs .cs-escc{width:14px;height:14px;margin-right:4px;vertical-align:-2px}.cs .cs-mt b.cs-eql,.cs .cs-mt b.cs-eqv{display:flex;align-items:center;gap:6px;min-width:0}.cs .cs-mt b.cs-eql{justify-content:flex-end;text-align:right}.cs .cs-mt b.cs-eql span,.cs .cs-mt b.cs-eqv span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* NOC-1207 · nombres completos en celular: escudo arriba y nombre en hasta 2 renglones */
@media(max-width:600px){.cs .cs-mt{gap:6px}.cs .cs-mt b.cs-eql,.cs .cs-mt b.cs-eqv{flex-direction:column;justify-content:center;text-align:center;gap:3px}.cs .cs-mt b.cs-eql{flex-direction:column-reverse}.cs .cs-mt b.cs-eql span,.cs .cs-mt b.cs-eqv span{white-space:normal;text-overflow:clip;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.2;font-size:13px;overflow-wrap:break-word;hyphens:auto;max-width:100%}.cs .cs-mt em{min-width:40px}}@media(min-width:601px) and (max-width:1100px){.cs .cs-mrow{grid-template-columns:110px minmax(0,1fr)}.cs .cs-mrow .cs-mdat{grid-column:1/-1}}@media(min-width:601px){.cs .cs-mt b.cs-eql span,.cs .cs-mt b.cs-eqv span{white-space:normal;text-overflow:clip;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.2;overflow-wrap:break-word}}.cs .eq-res button{display:inline-flex;align-items:center;gap:6px}.cs .cs-eqc{display:inline-flex;align-items:center;gap:6px}.cs .cs-par{display:inline-flex;gap:2px;margin-right:6px;vertical-align:-3px}.cs .eq-t{margin:4px 0 8px;display:flex;align-items:center;gap:10px}
@media (max-width:600px){.cs table.cs-tab{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}}.cs .eq .gu-ch{margin:6px 0}.cs .eq-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:8px 0}.cs .eq-kpi div{padding:10px;border-radius:10px;background:#0F172A;border:1px solid #1E293B;display:flex;flex-direction:column;gap:2px;min-width:0}.cs .eq-kpi small{color:#94A3B8;font-size:.75rem}.cs .eq-kpi b{font-size:1.3rem}.cs .eq-kpi em{font-style:normal;font-size:.75rem;color:#64748B}
@media (max-width:560px){.cs .eq-kpi{grid-template-columns:1fr 1fr}}.cs .eq-c{list-style:none;padding:0;margin:6px 0 12px;display:grid;gap:6px}.cs .eq-c .cs-chk{align-items:flex-start}.cs .eq-r.g{color:#4ADE80}.cs .eq-r.p{color:#F87171}.cs .eq-r.e{color:#FBBF24}.cs .eq-det{margin:8px 0}.cs .eq-det summary{cursor:pointer;min-height:44px;display:flex;align-items:center}
.cs .cap-hecho audio{width:100%;max-width:420px}.cs .cap-tr{width:100%;text-align:left;background:#0B0F14;border-radius:10px;padding:8px 10px}.cs .cap-tr small{color:#94A3B8}.cs .cap-tr p{margin:4px 0 0;color:#E2E8F0}.cs .ex-ver{margin-top:8px}`; document.head.appendChild(s); })();
NAV.splice(1, 0, ['equipo', 'chart', 'Analizar un equipo']); NAV.push(['herramientas', 'cog', 'Más herramientas']);

/* ---------- v116 · procedencia ampliada (X16 P1, §19) ---------- */
async function exHuella(blob) { if (!blob || blob.size > 400 * 1048576 || !crypto?.subtle) return null; try { const b = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return null; } }
const _fichaProc = fichaProcedencia; fichaProcedencia = async p => { const f = await _fichaProc(p); let esc = []; try { esc = p.escenas.map((e, i) => { const R = rotuloDe(p, e) || {}; return {n: i + 1, tipo: e.tipo, titulo: (e.titulo || '').slice(0, 80) || null, afirmacion: R.a || null, origen: R.o || (e.paq?.o === 'sin_datos' ? 'sin_datos' : null), fuente: e.paq?.rot || e.paq?.fuente || null, rol: e.rol || null}; }); } catch (e) {}
 return Object.assign(f, {version_ficha: 2, zona_horaria: 'UTC (fechas ISO 8601)', autor_declarado: [ST.marca?.nombre, ST.marca?.usuario].filter(Boolean).join(' · ') || null, escenas: esc,
  exportaciones: (p.exportes || []).map(x => Object.assign({}, x)),
  uso_de_ia: {calculos: 'Ninguno: los números salen de los datos declarados, sin IA.', transcripcion: 'Opcional: dictado del navegador (según el navegador, Apple o Google pueden procesar el audio en sus servidores) o Whisper dentro del dispositivo. AnalyticData no recibe el audio.', voz: 'La narración es la voz grabada por el creador; no se clona ni se reemplaza.', sugerencias: 'Las reglas proponen escenas y roles; el creador confirma.'},
  aclaracion_exportes: 'La huella SHA-256 de cada exportación identifica ese archivo exacto: si alguien lo edita, la huella cambia. No es un certificado C2PA ni prueba derechos de autor.'}); };
const _htmlProc = htmlProcedencia; htmlProcedencia = async p => { const H = await _htmlProc(p), x = (p.exportes || [])[0]; return x && x.sha256 ? H.replace('</ul>', `<li><span>Última exportación (${h(x.formato)}): <code>${h(x.sha256.slice(0, 16))}…</code>${x.duracion_medida_s ? ' · ' + h(mmss(x.duracion_medida_s)) : ''}</span></li></ul>`) : H; };
/* ---------- v117 · fotos: ver, descartar y borrar lo guardado ---------- */
const _pintarCapF = pintarCap; pintarCap = (...a) => { const r = _pintarCapF(...a); if (CAP.modo === 'foto') pintarCapFotos(); return r; };
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs="capquitar"],[data-cs="capdeshacer"]'); if (!b) return; ev.preventDefault(); ev.stopPropagation();
 if (b.dataset.cs === 'capdeshacer') { const f = CAP.fotos.pop(); if (f) URL.revokeObjectURL(f.u); pintarCapFotos(); return; }
 const x = (CAP.hechas || [])[+b.dataset.i]; if (!x || !confirm('¿Borrar esta foto guardada? No se puede recuperar.')) return; await quitarDeMesa(x.id); CAP.hechas.splice(+b.dataset.i, 1); URL.revokeObjectURL(x.u); aviso('Foto borrada.'); pintarCapFotos(); }, true);
/* ---------- v118 · auditoría punto 10 (Visual Engine V2.0): encabezados compactos en celular ---------- */
(() => { const st = document.createElement('style'); st.textContent = '@media (max-width:600px){.cs .cs-side{padding:4px 10px!important;gap:6px!important}.cs .cs-tam{margin:2px 0!important}.cs .cs-tam button,.cs .cs-side nav a{min-height:34px!important;padding-top:4px!important;padding-bottom:4px!important}.cs h1,.cs .cs-h1{font-size:22px!important;line-height:1.15!important}.cs .cs-sub{font-size:13px}}'; document.head.appendChild(st); })();
/* ---------- v120 · videos guardados: ver y borrar desde la pantalla de grabación ---------- */
CAP.vhechos = [];
const _abrirCapV = abrirCaptura; abrirCaptura = (...a) => { CAP.vhechos.forEach(x => x.u && URL.revokeObjectURL(x.u)); CAP.vhechos = []; return _abrirCapV(...a); };
const _cuerpoCapV = cuerpoCap; cuerpoCap = () => { const html = _cuerpoCapV(); if (CAP.modo !== 'video' || !CAP.vhechos.length || CAP.est === 'grabando') return html;
 const tira = `<div class="cap-fl"><div class="cap-fg"><span class="cs-k">Videos guardados (${CAP.vhechos.length}) · tocá la ✕ para borrar uno</span><div class="cap-fr">${CAP.vhechos.map((x, i) => `<div class="cap-ft hecha cap-vt">${x.u ? `<video src="${x.u}#t=0.1" muted playsinline preload="metadata"></video>` : ''}<span>${x.dur ? Math.round(x.dur) + ' s' : '✓'}</span><button type="button" class="cap-x" data-cs="capvquitar" data-i="${i}" aria-label="Borrar el video guardado ${i + 1}">✕</button></div>`).join('')}</div></div></div>`;
 const k = html.lastIndexOf('<div class="cap-ctr">'); return k < 0 ? html + tira : html.slice(0, k) + tira + html.slice(k); };
const _pintarCapV = pintarCap; pintarCap = (...a) => { const it = CAP.ult; if (CAP.modo === 'video' && it && it.tipo === 'video' && !CAP.vhechos.some(x => x.id === it.id)) { const x = {id: it.id, dur: it.dur || CAP.dur || 0, u: null}; CAP.vhechos.push(x); if (CAP.ultUrl) fetch(CAP.ultUrl).then(r => r.blob()).then(b => { x.u = URL.createObjectURL(b); if (CAP.modo === 'video' && CAP.est !== 'grabando') _pintarCapV(); }).catch(() => {}); } return _pintarCapV(...a); };
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs="capvquitar"]'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); const i = +b.dataset.i, x = CAP.vhechos[i]; if (!x || !confirm('¿Borrar este video guardado? No se puede recuperar.')) return;
 await quitarDeMesa(x.id); CAP.vhechos.splice(i, 1); if (x.u) URL.revokeObjectURL(x.u); if (CAP.ult?.id === x.id) CAP.ult = null; aviso('Video borrado.'); pintarCap(); }, true);
(() => { const st = document.createElement('style'); st.textContent = '.cap-vt{overflow:visible;background:#000}.cap-vt video{width:100%;height:100%;object-fit:cover;border-radius:6px;display:block}'; document.head.appendChild(st); })();
/* ---------- v121 · 320 px: el título AD CREATOR STUDIO no desborda ---------- */
(() => { const st = document.createElement('style'); st.textContent = '.hm{min-width:0;max-width:100%}.hm .cs-btn{max-width:100%;white-space:normal;text-align:center;height:auto;min-height:44px}.hm-h h1{font-size:clamp(1.15rem,6.6vw,2.6rem)!important;letter-spacing:.04em!important;overflow-wrap:anywhere}@media(min-width:420px){.hm-h h1{letter-spacing:.06em!important}}'; document.head.appendChild(st); })();
/* ---------- v122 · transcripción escrita o dictada con el teclado (Safari/iPhone) ---------- */
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="captrx"]'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); const it = CAP.ult, t = ($q('#cap-trx')?.value || '').trim(); if (!it) return; if (!t) { aviso('Escribí o dictá el texto primero.'); return; }
 it.literal = t.slice(0, 2000); it.interp = interpretarOrden(it.literal);
 if (CAP.modo === 'idea') { const ta = $q('#cs-idea'), prev = (ta?.value || UI.ar.idea || '').trim(); UI.ar.idea = (prev ? prev + '\n' : '') + it.literal; if (ta) ta.value = UI.ar.idea; ideaGuardar(UI.ar.idea); UI.ar.ordenes = interpretarOrden(UI.ar.idea); try { pintarOrdenes(); } catch (e) {} }
 guardarYa(); try { pintarMesa(); } catch (e) {} aviso('Transcripción guardada.'); pintarCap(); }, true);
(() => { const st = document.createElement('style'); st.textContent = '.cap-trx{width:100%;box-sizing:border-box;margin:6px 0;padding:8px;border-radius:8px;border:1px solid #2A3443;background:#0B1220;color:#F1F5F9;font:15px/1.4 Inter,system-ui,sans-serif;resize:vertical}'; document.head.appendChild(st); })();
/* ---------- v124 · etiqueta rápida de cada toma de video (Jugada, Análisis, Reacción, A cámara) ---------- */
const ETQ_V = ['Jugada', 'Análisis', 'Reacción', 'A cámara'];
/* v127: elegir a qué toma se le pone la etiqueta tocando su miniatura (por defecto, la última) */
function vSel() { const n = CAP.vhechos?.length || 0; if (!n) return 0; const i = CAP.vhechos.findIndex(x => x.id === CAP.vselId); return i >= 0 && CAP.vselN === n ? i : n - 1; }
document.addEventListener('click', ev => { const t = ev.target.closest('.cap-vt'); if (!t || ev.target.closest('.cap-x') || !t.closest('#cs-cap')) return; const i = [...t.parentElement.querySelectorAll('.cap-vt')].indexOf(t), x = CAP.vhechos?.[i]; if (!x) return; CAP.vselId = x.id; CAP.vselN = CAP.vhechos.length; pintarCap(); }, true);
const _cuerpoCapE = cuerpoCap; cuerpoCap = () => { const html = _cuerpoCapE(); if (CAP.modo !== 'video' || !CAP.vhechos?.length || CAP.est === 'grabando') return html; const x = CAP.vhechos[vSel()], it = ST.bib.find(b => b.id === x.id); if (!it) return html;
 const chips = `<div class="cap-etq"><span class="cs-k">${vSel() === CAP.vhechos.length - 1 ? '¿Qué es la última toma?' : `¿Qué es la toma ${vSel() + 1}?`} <small>(tocá una miniatura para elegir otra)</small></span><div class="cs-row gu-wrap">${ETQ_V.map(e => `<button type="button" class="cap-chip${it.etiqueta === e ? ' on' : ''}" data-cs="capetq" data-e="${e}" aria-pressed="${it.etiqueta === e}">${e}</button>`).join('')}</div><small class="cs-nota">Te ayuda a encontrarla después en «Tus materiales» y a armar el video.</small></div>`;
 const k = html.lastIndexOf('<div class="cap-ctr">'); return k < 0 ? html + chips : html.slice(0, k) + chips + html.slice(k); };
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="capetq"]'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); const x = CAP.vhechos?.[vSel()], it = x && ST.bib.find(z => z.id === x.id); if (!it) return; const e = b.dataset.e;
 it.nombreOrig ||= it.nombre; if (it.etiqueta === e) { it.etiqueta = null; it.nombre = it.nombreOrig; } else { it.etiqueta = e; const n = ST.bib.filter(z => z.etiqueta === e && z !== it).length + 1; it.nombre = `${e} ${n} · ${it.nombreOrig}`.slice(0, 80); } x.et = it.etiqueta;
 guardarYa(); try { pintarMesa(); } catch (er) {} pintarCap(); }, true);
const _cuerpoCapE2 = cuerpoCap; cuerpoCap = () => { let html = _cuerpoCapE2(); if (CAP.modo === 'video' && CAP.vhechos?.length) CAP.vhechos.forEach((x, i) => { const it = ST.bib.find(b => b.id === x.id); if (it?.etiqueta) html = html.replace(`data-i="${i}" aria-label="Borrar el video guardado ${i + 1}">✕</button>`, `data-i="${i}" aria-label="Borrar el video guardado ${i + 1}">✕</button><em class="cap-et">${h(it.etiqueta)}</em>`); }); return html; };
(() => { const st = document.createElement('style'); st.textContent = '.cap-etq{display:grid;gap:4px;margin:4px 0}.cap-chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #2A3443;background:transparent;color:inherit;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}.cap-chip.on{background:#14532D;border-color:#22C55E;color:#fff}.cap-et{position:absolute;left:2px;top:2px;font:700 9px/1.2 Inter,sans-serif;font-style:normal;background:#000c;color:#fff;border-radius:4px;padding:1px 3px;max-width:58px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'; document.head.appendChild(st); })();
(() => { const st = document.createElement('style'); st.textContent = '.cap-vt{cursor:pointer}.cap-vt.sel{outline:3px solid #38BDF8;outline-offset:2px}.cap-etq small{font-weight:400;text-transform:none;letter-spacing:0}'; document.head.appendChild(st); })();
const _cuerpoCapS = cuerpoCap; cuerpoCap = () => { let html = _cuerpoCapS(); if (CAP.modo === 'video' && CAP.vhechos?.length > 1) { let k = -1; const s = vSel(); html = html.replace(/class="cap-ft hecha cap-vt"/g, m => (++k === s ? 'class="cap-ft hecha cap-vt sel"' : m)); } return html; };
/* ---------- enrutador del módulo ---------- */
const VISTAS = {'': vHome, herramientas: vInicio, equipo: vEquipo, guiado: vGuiado, nuevo: vNuevo, proyectos: vProyectos, editor: vEditor, partidos: vPartidos, plantillas: vPlantillas, marca: vMarca, exportaciones: vExportaciones, glosario: vGlosario, estado: vEstado, analizar: vAnalizar, etapas: vEtapas, guia: vGuia, cuenta: vCuenta, admin: vAdminC, analisis: vAnalisis};
V.creator = (arg = '') => { const [k, extra] = String(arg || '').replace(/\?.*$/, '').split(/-(.+)/); if (k === 'postpartido') return vPost(extra); if (k === 'desde' && extra) { const m = S.byId.get(+extra); if (m && UI.wiz.origen !== m.id) { UI.wiz.partido = m.id; UI.wiz.origen = m.id; UI.wiz.plantilla = jugado(m) ? 'resumen' : 'previa'; } return vNuevo(); } return (VISTAS[k] || vHome)(); };
window.ADX.despues = despues;
function despues() { if (UI.playing) pausa(); if (UI.tp?.open) cerrarTP(); const hh = location.hash.slice(1), on = hh === 'creator' || hh.startsWith('creator-'); document.body.classList.toggle('cs-on', on); if (!on) { cerrarTour(false); botonDesdeAnalytic(hh); return; }
 pintarEstadoGuardado(); if ($q('#cs-ed')) pintarEditor(); animarHero(); miniaturas(); pintarMarca(); pintarRotMuestra(); pintarPP(); pintarGlo(); tourDespues(); const pr = proy(); if (pr && $q("#cs-ed")) precargarFotos(pr); a11yFix(); libAdd3D(); if (typeof nivAplicar === 'function') nivAplicar(); if (pr && pr.escenas.some(e => e.vista3d)) cargarThree(); }
/* Puente Analytic → Creator (punto 4 del plan): franja "Crear video con estos datos" en la ficha del partido. Solo se agrega al DOM; no toca app.js. */
function botonDesdeAnalytic(hh) { const m = /^partido-(\d+)/.exec(hh || ''); if (!m) return; const p = S.byId.get(+m[1]), cab = document.querySelector('main section.acab'); if (!p || !cab || document.getElementById('cs-desde')) return;
 const en = S.cfg?.lang === 'en', j = jugado(p), d = document.createElement('aside'); d.id = 'cs-desde'; d.className = 'cs-desde'; d.setAttribute('aria-label', en ? 'Create a video with AD Creator Studio' : 'Crear un video con AD Creator Studio');
 d.innerHTML = `<span class="cs-desde-ic" aria-hidden="true">${I('film', 20)}</span><div class="cs-desde-tx"><b>${en ? 'Make a video about this match' : 'Hacé un video de este partido'}</b><span>${en ? (j ? 'AD Creator Studio opens a match-review project with the real figures already loaded, labelled with their source.' : 'AD Creator Studio opens a preview project with recent form already loaded, labelled with its source.') : (j ? 'AD Creator Studio abre un proyecto de resumen con las cifras reales ya cargadas y rotuladas con su origen.' : 'AD Creator Studio abre un proyecto de previa con la forma reciente ya cargada y rotulada con su origen.')}</span></div><a class="btn pri cs-desde-btn" href="#creator-desde-${p.id}">${en ? 'Create video with this data' : 'Crear video con estos datos'}</a>`;
 d.querySelector('a').addEventListener('click', () => { UI.wiz.origen = null; }); d.classList.add('cs-desde-chico'); const mn = cab.closest('main') || cab.parentElement; mn.appendChild(d); }
function pintarMarca() { const mc = $q('#cs-marca-cv'); if (!mc) return; const p = demoProyecto(true), c = mc.getContext('2d'); c.save(); c.scale(mc.width / 1280, mc.height / 720); dibujar(c, p, 2.4, 1280, 720); c.restore(); }
function irEditor() { UI.sel = 0; UI.t = 0; UI.kf = 0; UI.hist = []; UI.fut = []; if (location.hash === '#creator-editor') render(); else location.hash = 'creator-editor'; }

/* ---------- eventos (delegados, solo dentro de .cs) ---------- */
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs') || b.disabled) return; const a = b.dataset.cs, p = proy();
 if (b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
 if (a === 'dictar') { const d = DIC.ns; if (!d) return; if (DIC.st !== 'idle') { d.stop().catch(() => {}); return; } DIC.msg = ''; DIC.target = b.dataset.dt || '#cs-gt'; const m = $q(DIC.target === '#cs-ped' ? '#cs-dicp2' : DIC.target === '#cs-idea' ? '#cs-dicp3' : '#cs-dicp'); if (m) m.textContent = 'Pidiendo permiso para el micrófono…'; d.start().catch(err => { DIC.msg = DIC_MSG[err?.code] ?? ''; if (err?.code === 'unavailable') DIC.ns = null; pintarDictado(); }); return; }
 if (a === 'quitarlogo') { if (!confirm('¿Quitar el logo de tus videos?')) return; ST.marca.logo = null; guardarYa(); render(); return; }
 if (a === 'srt') { if (p) descargarSRT(p); return; }
 if (a === 'ppcrear') { const x = S.byId.get(+b.dataset.id); if (!x) return; const d = borradorPP(x, true); ST.proyectos.unshift(d); ST.actual = d.id; guardarVersion(d, 'Borrador automático post-partido'); guardarYa(); irEditor(); return; }
 if (a === 'perfil') { ST.perfil = b.dataset.k; guardarYa(); document.querySelectorAll('.cs').forEach(x => { x.classList.remove('perfil-easy', 'perfil-pro', 'perfil-football'); x.classList.add('perfil-' + perfil()); }); document.querySelectorAll('[data-cs="perfil"]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.k === perfil()))); const pd = $q('#cs-pfd'); if (pd) pd.textContent = PERFILES[perfil()][1]; if ($q('#cs-ed')) pintarEditor(); aviso('Modo ' + PERFILES[perfil()][0] + '. No se borra nada: podés cambiarlo cuando quieras.'); return; }
 if (a === 'arreq') { if (!UI.ar.der) { aviso('Primero marcá la casilla: las fotos y videos tienen que ser tuyos o con permiso.'); $q('#cs-arder')?.focus(); } return; }
 if (a === 'arquitar') { UI.ar.files.splice(+b.dataset.i, 1); pintarAr(); return; }
 if (a === 'arcero') { nuevoProyecto({nombre: 'Mi proyecto', partido: null, plantilla: 'blanco', formato: '9:16', tono: 'educativo'}); irEditor(); return; }
 if (a === 'arcomenzar') { armarDesdeArchivos(); return; }
 if (a === 'fquitar') { const e2 = p?.escenas[UI.sel]; if (!e2) return; commit(p); e2.foto = null; guardar(); pintarEditor(); return; }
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
 if (a === 'color') { ST.marca.color = b.dataset.v; $$q('[data-cs="color"]').forEach(x => x.setAttribute('aria-pressed', x === b)); guardar(); pintarMarca(); pintarRotMuestra(); return; }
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
 if (d.csr) { const r = ST.marca.rot = Object.assign({}, ST.marca.rot); r[d.csr] = t.type === 'checkbox' ? t.checked : t.value; guardar(); pintarRotMuestra(); pintarMarca(); return; }
 if (d.csm) { ST.marca[d.csm] = t.type === 'checkbox' ? t.checked : t.value.slice(0, 60); guardar(); pintarMarca(); return; }
 if (t.id === 'cs-arder') { UI.ar.der = t.checked; document.querySelectorAll('[data-cs="arfile"]').forEach(x => { x.disabled = !t.checked; }); document.querySelectorAll('[data-cs="arreq"]').forEach(x => x.setAttribute('aria-disabled', String(!t.checked))); return; }
 if (d.cs === 'arfile') { if (!UI.ar.der) { t.value = ''; return; } const L = [...(t.files || [])].filter(f => /^(image|video)\//.test(f.type)); if (d.k === 'an') { UI.ar.files.forEach(f => { f.an = false; }); L.slice(0, 1).forEach(f => { f.an = true; }); } UI.ar.files.push(...L.slice(0, Math.max(0, 20 - UI.ar.files.length))); if (L.length < (t.files || []).length) aviso('Solo se suman fotos y videos.'); t.value = ''; pintarAr(); return; }
 if (!p) return;
 if (d.cs === 'audio') { importarAudio(p, t.files[0]); return; }
 if (d.cs === 'tono') { commit(p); p.tono = t.value; guardar(); frame(); return; }
 if (d.cs === 'obj') { commit(p); p.objetivo = +t.value; guardar(); pintarGuionInfo(); return; }
 if (d.cs === 'colA' || d.cs === 'colB') { commit(p); p[d.cs] = t.value; guardar(); pintarEditor(); return; }
 if (d.cs === 'zona') { const e = p.escenas[UI.sel]; commit(p); e.piz.zona = t.checked ? {x0: .7, y0: .4, x1: .9, y1: .7} : null; guardar(); pintarEditor(); previewEscenaKf(p, e); return; }
 if (t.id === 'cs-fder') { const f = $q('[data-cs="fotofile"]'), lb = $q('#cs-flab'); if (f) f.disabled = !t.checked; if (lb) lb.setAttribute('aria-disabled', String(!t.checked)); return; }
 if (d.cs === 'fotofile') { subirFoto(p, p.escenas[UI.sel], t.files[0]); t.value = ''; return; }
 if (d.cf) { const e2 = p?.escenas[UI.sel]; if (!e2) return; commit(p); if (d.cf === 'kb') e2.kb = t.checked; else e2[d.cf] = t.value; guardar(); frame(); return; }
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
 if (t.id === 'cs-idea') { UI.ar.idea = t.value; return; }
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
 const r = el ? el.getBoundingClientRect() : null, firma = [vw, vh, mov, mov && TU.box ? Math.round(TU.box.getBoundingClientRect().top) : 0, r ? [r.top, r.left, r.width, r.height].map(Math.round).join(',') : 'x'].join('|'); if (firma === TU.ult) return; TU.ult = firma;
 if (r && r.width) { const pad = 6, lim = mov && TU.box ? TU.box.getBoundingClientRect().top - 8 : vh - 2, t = Math.max(r.top - pad, 2), l = Math.max(r.left - pad, 2), w = Math.min(r.right + pad, vw - 2) - l, hh = Math.min(r.bottom + pad, lim) - t; Object.assign(TU.ring.style, {display: hh > 8 && w > 8 ? 'block' : 'none', top: t + 'px', left: l + 'px', width: w + 'px', height: Math.max(hh, 0) + 'px'}); } else TU.ring.style.display = 'none';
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
.ac-e{display:inline-flex;align-items:center;min-height:28px;padding:2px 10px;border-radius:999px;font:600 12.5px Inter,system-ui,sans-serif;border:1px solid var(--ln2);color:#AAB4C3;font-style:normal}.ac-e.ok{border-color:#22C55E66;color:#86EFAC;background:#22C55E14}.ar{border:1px solid var(--ln);border-radius:16px;background:linear-gradient(160deg,#8B5CF614,transparent 60%),var(--s2);padding:clamp(16px,3vw,28px);margin:0 0 20px}.ar h1{margin:6px 0 4px;font-size:clamp(26px,4.4vw,40px);line-height:1.1}.ar-h p{margin:0 0 14px;color:var(--mu);font-size:16px}.ar-pf{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 14px}.ar-pf .cs-nota{flex:1 1 220px;margin:0}#cs-idea{width:100%;min-height:96px;font-size:16px}.ar-der{margin:10px 0}.ar-acc{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:10px;margin:8px 0 12px}.ar-b{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:92px;padding:12px;border:1px solid var(--ln2);border-radius:14px;background:var(--s1,#0F141B);color:inherit;font:600 14.5px Inter,system-ui,sans-serif;text-align:center;cursor:pointer}.ar-b:hover,.ar-b:focus-within{border-color:#8B5CF6}.ar-b[aria-disabled="true"]{opacity:.6}.ar-b:disabled{opacity:.5;cursor:not-allowed}.ar-l{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:6px}.ar-l li{display:flex;align-items:center;gap:8px;padding:6px 10px;border:1px solid var(--ln);border-radius:10px;min-width:0}.ar-l li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ar-l small{color:var(--mu)}.cs-perfil{display:inline-flex;border:1px solid var(--ln2);border-radius:999px;padding:3px;gap:2px;background:var(--s1,#0F141B)}.cs-perfil button{min-height:38px;min-width:64px;padding:0 14px;border:0;border-radius:999px;background:transparent;color:#AAB4C3;font:700 13.5px Inter,system-ui,sans-serif;cursor:pointer}.cs-perfil button[aria-pressed="true"]{background:#8B5CF6;color:#fff}.cs-perfil.side{display:flex;margin:0 0 12px}.cs-perfil.side button{flex:1;min-width:0;padding:0 6px}.ed-pf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 8px}.easy-only{display:none}.perfil-easy .easy-only{display:block}.perfil-easy .ed-ia,.perfil-easy .ed-lib [data-t="datos"],.perfil-easy .ed-lib [data-t="racha"],.perfil-easy .ed-lib [data-t="pizarra"],.perfil-easy .ed-lib [data-t="tarjeta"]{display:none}.glo-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin:12px 0}.glo-cats{margin:6px 0 4px}.cs-chip.on{border-color:var(--ac,#8B5CF6);background:#8B5CF61f;color:#F8FAFC}.glo-l{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));margin-top:10px}.glo-c{border:1px solid var(--ln);border-radius:12px;background:var(--s2);padding:14px 16px;min-width:0;overflow-wrap:anywhere}.glo-c header{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.glo-c h3{margin:0;font-size:16px}.glo-alt{color:var(--mu);font-size:13px}.glo-m{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}.glo-m small{color:var(--mu)}.glo-c p{margin:6px 0;font-size:14px;line-height:1.5}.glo-x{color:var(--mu)}.glo-c summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}.glo-c ul{margin:4px 0;padding-left:18px;font-size:13px}.glo-c li{margin:4px 0}.glo-c a{color:#67E8F9}.ac-e.hecho{border-color:#38BDF866;color:#7DD3FC;background:#38BDF814}.ac-e.hipo{border-color:#F472B666;color:#F9A8D4;background:#F472B614}.ac-e.reco{border-color:#F59E0B66;color:#FCD34D;background:#F59E0B14}.ac-e.sim{border-color:#06B6D466;color:#67E8F9;background:#06B6D414}.ac-l li.opc{opacity:.72}.af{margin:8px 0;border:1px solid var(--ln);border-radius:10px;background:var(--s2)}.af summary{cursor:pointer;padding:10px 12px;min-height:44px;display:flex;align-items:center;font:600 13.5px Inter,system-ui,sans-serif;flex-wrap:wrap;gap:4px}.af-l{margin:0;padding:0 12px 12px;list-style:none;display:grid;gap:8px}.af-l li{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;align-items:start}.af-l li span{font-size:13.5px;min-width:0;overflow-wrap:anywhere}.af-l small{display:block;color:var(--mu);font-size:12.5px;margin-top:2px}@media(max-width:480px){.af-l li{grid-template-columns:1fr}.af-l li .ac-e{justify-self:start}}.ac-e.op{border-color:#8B5CF666;color:#C4B5FD;background:#8B5CF614}.ac-e.warn{border-color:#F59E0B66;color:#FCD34D;background:#F59E0B14}
.ac-t{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.ac-t .cs-chip{min-height:44px;text-align:left;white-space:normal;height:auto;padding:8px 12px}.ed-gp{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.ed-outs{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;align-items:end}.ed-outs>div{display:grid;gap:8px}.ed-outs video{width:100%;max-height:360px;object-fit:contain;background:#000;border-radius:8px}
@media(max-width:600px){.ac-l li{grid-template-columns:1fr}.ac-l li .ac-e{grid-column:1;grid-row:auto;justify-self:start}}
body.cs-on main{max-width:none!important;padding:0!important}
:is(div,main,section).cs{--bg:#0D1117;--s1:#12171E;--s2:#171D25;--s3:#1D242E;--ln:#262E39;--ln2:#323B48;--tx:#E6EAF0;--mu:#8B95A5;--gr:#22C55E;--bl:#3B82F6;--vi:#8B5CF6;--am:#F59E0B;color:var(--tx);font:15px/1.5 Inter,system-ui,sans-serif;background:var(--bg);min-height:100vh;font-variant-numeric:tabular-nums}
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
/* ===== CS-NEC · v119 (5-dic-2026) · hilo «Mejorar Creator según lo que necesitan los creadores» =====
   Estudio: docs/investigacion/informes/X20_C_creadores_apps_cortes_y_necesidades.md
   1) Subir desde el celular (galería) en la portada y en Mi biblioteca.
   2) Mi biblioteca = memoria interna: materiales, archivo de lo ya usado, proyectos, videos exportados,
      espacio usado, protección del almacenamiento, copia de seguridad y revisión de archivos faltantes.
   3) Revisión antes de exportar: errores y avisos con «Ir a la escena» (también en #creator-revisar).
   4) Salud y errores en Administración (#creator-admin). 5) Menú compacto en celular.
   Todo en el navegador, sin servicios pagos. No redefine funciones originales: las envuelve. */
ST.arch ||= [];      /* archivo de la biblioteca: materiales que ya se usaron en un video (antes desaparecían de la mesa) */
ST.errlog ||= [];    /* últimos errores de la página (anónimos) para Administración */
UI.bi = Object.assign({f: 'todo', q: '', sel: {}, sub: [], esp: null, idea: ''}, UI.bi || {});
const icUp = (n = 18) => `<svg class="ic" width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M5 14v5h14v-5"/></svg>`;
const NEC_ACC = 'image/*,video/*,audio/*,.heic,.heif,.mov,.mp4,.m4v,.m4a,.mp3,.wav,.aac,.pdf,.txt,.md';
const NEC_HEVC = 'Si es un video del iPhone y lo abrís en una computadora, puede estar en formato HEVC, que algunos navegadores no leen. Opciones: subilo desde Safari en el mismo iPhone, o en el iPhone andá a Ajustes › Cámara › Formatos y elegí «Más compatible» para los próximos videos.';
const NEC_GR = {todo: 'Todo', video: 'Videos', foto: 'Fotos', audio: 'Audios y voz', doc: 'Documentos', prob: 'Con problemas'};
const necGrupo = it => ({foto: 'foto', video: 'video', audio: 'audio', narr: 'audio', idea: 'audio', pdf: 'doc', texto: 'doc'})[it.tipo] || 'doc';
const necTodos = () => [...ST.bib.map(x => ({x, donde: 'mesa'})), ...ST.arch.filter(a => !ST.bib.some(b => b.id === a.id)).map(x => ({x, donde: 'arch'}))];
const necKey = it => it?.meta?.key || null;
const necUsos = it => { const k = necKey(it); if (!k) return 0; return ST.proyectos.filter(p => JSON.stringify(p.escenas || []).includes(k) || (p.biblioteca || []).some(b => b.key === k)).length; };
const necTam = b => b >= 1073741824 ? (b / 1073741824).toFixed(1).replace('.', ',') + ' GB' : fmtMB(b);
const necEnEscenas = k => ST.proyectos.some(p => JSON.stringify(p.escenas || []).includes(k));

/* recuperación: los materiales usados en proyectos anteriores vuelven a aparecer en la biblioteca (archivo) */
function necRecuperar() { let n = 0; const ya = new Set([...ST.bib, ...ST.arch].map(necKey).filter(Boolean));
 ST.proyectos.forEach(p => (p.biblioteca || []).forEach(b => { if (!b.key || ya.has(b.key)) return; let meta = null;
  (p.escenas || []).forEach(e => { if (e.vid?.key === b.key) meta = Object.assign({}, e.vid, {ini: 0}); if (e.foto?.key === b.key) meta = Object.assign({}, e.foto); });
  if (!meta && b.tipo === 'video') return; ST.arch.push({id: b.id || uid(), tipo: b.tipo, nombre: b.nombre || b.tipo, size: b.size || 0, dur: b.dur || meta?.dur || null, mime: '', f: b.f || p.actualizado || new Date().toISOString(), estado: 'ok', origen: b.origen || 'adjunto', literal: b.literal || null, meta: meta || {key: b.key, nombre: b.nombre}, recuperado: true}); ya.add(b.key); n++; }));
 if (n) guardarYa(); return n; }
try { necRecuperar(); } catch (e) {}

/* al armar un video la mesa se vacía: lo usado pasa al archivo de la biblioteca en vez de perderse de vista */
{ const _arm = armarDesdeMesa; armarDesdeMesa = async (...a) => { const antes = ST.bib.filter(b => b.estado === 'ok' || b.estado === 'repetida'); const r = await _arm(...a);
  if (!ST.bib.length && antes.length) { antes.forEach(b => { if (!ST.arch.some(x => x.id === b.id)) ST.arch.unshift(Object.assign({}, b, {estado: 'ok'})); }); guardarYa(); } return r; }; }

/* ---------- subir desde el celular o la computadora ---------- */
function necInput(txt, cls = 'cs-btn pri big') { return `<label class="${cls} nec-up">${icUp(18)}<span>${txt}</span><input type="file" multiple accept="${NEC_ACC}" data-cs="necsubir" ${ST.necDer ? '' : 'disabled'} hidden></label>`; }
function necSubHtml() { const L = UI.bi.sub; if (!L.length) return ''; const ok = L.filter(s => s.est === 'ok').length;
 return `<ul class="nec-sub">${L.map(s => `<li class="nec-s-${s.est}"><b>${h(s.n)}</b><small>${fmtMB(s.size)} · ${s.est === 'ok' ? 'Guardado en tu biblioteca' : s.est === 'error' ? 'No se guardó: ' + h(s.err || '') : s.est === 'guardando' ? 'Guardando…' : 'En espera'}</small></li>`).join('')}</ul>${ok && L.every(s => s.est === 'ok' || s.est === 'error') ? `<p class="cs-nota">${ok} de ${L.length} guardados. Elegilos abajo y tocá «Armar un video con los elegidos».</p>` : ''}`; }
function necPintarSub() { const el = $q('#nec-sub'); if (el) el.innerHTML = necSubHtml(); }
async function necSubir(files) { const L = [...(files || [])]; if (!L.length) return; if (!ST.necDer) { aviso('Primero marcá la casilla: lo que subas tiene que ser tuyo o con permiso.'); return; }
 UI.bi.sub = L.map(f => ({n: f.name || 'archivo', size: f.size, est: 'espera'})); necPintarSub(); aviso(`Guardando ${L.length} archivo${L.length > 1 ? 's' : ''}…`);
 let ok = 0; const nuevos = [];
 for (let i = 0; i < L.length; i++) { const f = L[i], s = UI.bi.sub[i]; s.est = 'guardando'; necPintarSub();
  let it; try { it = await guardarEnMesa(f, null, {origen: 'galeria'}); } catch (e) { it = {estado: 'error', err: 'No se pudo guardar.'}; }
  if (it.estado === 'error') { s.est = 'error'; s.err = it.err || ''; if (/(mov|mp4|m4v|hevc)$/i.test(f.name || '') || /^video\//.test(f.type)) { if (/leer/i.test(s.err)) { s.err += ' ' + NEC_HEVC; it.err = s.err; } } }
  else { s.est = 'ok'; ok++; nuevos.push(it.id); }
  necPintarSub(); }
 nuevos.forEach(id => { UI.bi.sel[id] = true; }); guardarYa();
 aviso(ok === L.length ? `Listo: ${ok} guardado${ok > 1 ? 's' : ''} en tu biblioteca.` : `${ok} de ${L.length} guardados. Mirá el detalle de los que fallaron.`);
 if (location.hash.startsWith('#creator-biblioteca')) necPintarBib(); }

/* ---------- espacio y protección del almacenamiento ---------- */
async function necCargarEsp() { const S2 = navigator.storage; const r = {usage: null, quota: null, persisted: null, puede: !!S2?.persist};
 try { const e = await S2?.estimate?.(); if (e) { r.usage = e.usage; r.quota = e.quota; } } catch (e) {}
 try { r.persisted = await S2?.persisted?.() ?? null; } catch (e) {} UI.bi.esp = r; const el = $q('#nec-esp'); if (el) el.innerHTML = necEspHtml(); return r; }
function necEspHtml() { const E = UI.bi.esp; if (!E) return '<p class="cs-nota">Midiendo el espacio…</p>';
 const pct = E.usage != null && E.quota ? Math.min(100, E.usage / E.quota * 100) : null;
 return `${pct != null ? `<div class="nec-bar" role="img" aria-label="Usado ${necTam(E.usage)} de ${necTam(E.quota)}"><i style="width:${Math.max(1, pct).toFixed(1)}%"></i></div><p class="cs-nota">Usás <b>${necTam(E.usage)}</b> de unos ${necTam(E.quota)} disponibles para esta página en este dispositivo (${pct < 1 ? 'menos de 1' : pct.toFixed(0)} %).</p>` : '<p class="cs-nota">Este navegador no informa cuánto espacio queda.</p>'}
 <p class="nec-prot">${E.persisted ? `${I('check', 16)}<span><b>Biblioteca protegida:</b> el navegador no la borra solo para liberar espacio.</span>` : `${I('info', 16)}<span><b>Sin proteger:</b> si el dispositivo se queda sin espacio, o si no abrís la página por varias semanas (Safari), el navegador puede borrarla.</span>`}</p>
 ${E.persisted ? '' : `<div class="cs-row">${E.puede ? `<button type="button" class="cs-btn pri" data-cs="necpersist">${I('lock', 16)} Proteger mi biblioteca</button>` : ''}</div><p class="cs-nota">En el iPhone ayuda agregar AnalyticData a la pantalla de inicio (botón Compartir › «Agregar a inicio») y abrirla desde ahí. Igual conviene descargar una copia de lo importante.</p>`}`; }

/* ---------- Mi biblioteca (memoria interna) ---------- */
function necFiltrados() { const q = nrm(UI.bi.q).trim(), f = UI.bi.f;
 return necTodos().filter(({x}) => (f === 'todo' || (f === 'prob' ? (x.estado === 'error' || x.falta) : necGrupo(x) === f && x.estado !== 'error')) && (!q || nrm(x.nombre + ' ' + (x.literal || '')).includes(q))).sort((a, b) => String(b.x.f).localeCompare(String(a.x.f))); }
function necCard({x, donde}) { const u = necUsos(x), sel = !!UI.bi.sel[x.id], ok = x.estado !== 'error' && !x.falta;
 return `<li class="nec-c ${sel ? 'sel' : ''} ${ok ? '' : 'mal'}"><label class="nec-ck"><input type="checkbox" data-cs="necsel" data-id="${x.id}" ${sel ? 'checked' : ''} ${ok ? '' : 'disabled'} aria-label="Elegir ${h(x.nombre)}"></label>
 <button type="button" class="nec-th mesa-th" data-mth="${x.id}" data-cs="necver" data-id="${x.id}" aria-label="Ver ${h(x.nombre)}">${I(BIB_T[x.tipo]?.[1] || 'tpl', 22)}</button>
 <div class="nec-tx"><b title="${h(x.nombre)}">${h(x.nombre)}</b><small>${BIB_T[x.tipo]?.[0] || 'Archivo'}${x.size ? ' · ' + fmtMB(x.size) : ''}${x.dur ? ' · ' + mmss0(x.dur) : ''} · ${new Date(x.f).toLocaleDateString('es-AR', {day: 'numeric', month: 'short'})}</small>
 <small class="nec-tags">${x.origen === 'grabado' ? '<em>Grabado acá</em>' : x.origen === 'galeria' ? '<em>Del celular</em>' : x.origen === 'exportado' ? '<em class="ex">Video terminado</em>' : ''}${donde === 'arch' ? '<em>Ya usado</em>' : '<em class="me">En la mesa</em>'}${u ? `<em>En ${u} proyecto${u > 1 ? 's' : ''}</em>` : ''}${x.falta ? '<em class="err">Falta el archivo</em>' : ''}${x.estado === 'error' ? '<em class="err">No se guardó</em>' : ''}</small>${x.estado === 'error' ? `<small class="nec-errt">${h(String(x.err || '').split(/(?<=\.)\s/)[0])}</small>` : ''}</div>
 <div class="nec-ac">${ok ? `<button type="button" class="cs-ib" data-cs="necdl" data-id="${x.id}" aria-label="Descargar ${h(x.nombre)}">${I('down', 16)}</button><button type="button" class="cs-ib" data-cs="necren" data-id="${x.id}" aria-label="Cambiar el nombre de ${h(x.nombre)}">${I('edit', 16)}</button>` : ''}<button type="button" class="cs-ib" data-cs="necdel" data-id="${x.id}" aria-label="Borrar ${h(x.nombre)}">${I('trash', 16)}</button></div></li>`; }
function necGrid() { const L = necFiltrados(), nSel = Object.keys(UI.bi.sel).filter(k => UI.bi.sel[k] && necTodos().some(t => t.x.id === k)).length, T = necTodos();
 const cnt = k => k === 'todo' ? T.length : k === 'prob' ? T.filter(t => t.x.estado === 'error' || t.x.falta).length : T.filter(t => necGrupo(t.x) === k && t.x.estado !== 'error').length;
 return `<div class="nec-fil" role="group" aria-label="Filtrar">${Object.entries(NEC_GR).filter(([k]) => k !== 'prob' || cnt('prob')).map(([k, t]) => `<button type="button" class="cs-chip" data-cs="necf" data-k="${k}" aria-pressed="${UI.bi.f === k}">${t} <span>${cnt(k)}</span></button>`).join('')}</div>
 <div class="nec-sel ${nSel ? 'on' : ''}" aria-live="polite">${nSel ? `<b>${nSel} elegido${nSel > 1 ? 's' : ''}</b>
  <label class="cs-lab">¿De qué trata el video? (opcional)<textarea rows="2" id="nec-idea" placeholder="Ej.: Mi resumen del entrenamiento del sábado">${h(UI.bi.idea)}</textarea></label>
  <div class="cs-row"><button type="button" class="cs-btn pri" data-cs="necarmar">${I('film', 16)} Armar un video con los elegidos</button><button type="button" class="cs-btn" data-cs="necdlsel">${I('down', 16)} Descargar</button><button type="button" class="cs-btn ghost" data-cs="necnosel">Quitar selección</button><button type="button" class="cs-btn ghost" data-cs="necdelsel">${I('trash', 16)} Borrar</button></div>` : '<span class="cs-nota">Tocá la casilla de cada material para elegirlo y armar un video, descargarlo o borrarlo.</span>'}</div><label class="cs-lab nec-q">Buscar<input type="search" data-cs="necq" value="${h(UI.bi.q)}" placeholder="Nombre o palabra de tu idea"></label>
 ${L.length ? `<ul class="nec-g">${L.map(necCard).join('')}</ul>` : `<p class="cs-nota">${T.length ? 'No hay materiales con ese filtro.' : 'Tu biblioteca está vacía. Subí videos, fotos o audios de tu celular, o grabalos en «Más herramientas».'}</p>`}
 `; }
function necPintarBib() { const el = $q('#nec-grid'); if (!el) return; const ae = document.activeElement, foco = ae?.dataset?.cs === 'necq' ? ae.selectionStart : null; el.innerHTML = necGrid(); if (foco != null) { const q = $q('[data-cs="necq"]'); q?.focus(); try { q.setSelectionRange(foco, foco); } catch (e) {} } necMinis(); }
function necMinis() { necTodos().forEach(({x}) => { if ((x.tipo === 'foto' || x.tipo === 'video') && x.estado !== 'error' && !x.falta) miniaturaDe(x).then(u => { document.querySelectorAll(`[data-mth="${x.id}"]`).forEach(t => { if (u) { t.style.backgroundImage = `url("${u}")`; t.classList.add('img'); } }); }).catch(() => {}); }); }
function vBiblioteca() { const P = ST.proyectos.slice().sort((a, b) => String(b.actualizado).localeCompare(String(a.actualizado))), X = ST.exportaciones || [];
 setTimeout(() => { necCargarEsp(); necMinis(); }, 30);
 return marco('biblioteca', `<div class="cs-ph"><div><h1>Mi biblioteca</h1><p class="cs-sub">Tu memoria interna. Lo que grabás, subís y exportás queda guardado en este dispositivo, aunque cierres la página, y lo podés usar en cualquier video.</p></div></div>
 <section class="cs-box nec-drop" id="nec-drop" aria-labelledby="nec-up-t"><h2 id="nec-up-t" class="nec-h2">Subir desde mi celular o computadora</h2>
  <label class="cs-chk"><input type="checkbox" data-cs="necder" ${ST.necDer ? 'checked' : ''}> Lo que suba es mío o tengo permiso para usarlo</label>
  <div class="nec-upw">${necInput('Elegir videos, fotos o audios')}<p class="cs-nota">Podés elegir varios a la vez. En el iPhone se abre «Fototeca» o «Archivos»; en Android, la galería. En la computadora también podés arrastrarlos acá. Videos hasta 300 MB, fotos hasta 25 MB, audios hasta 60 MB.</p></div>
  <div id="nec-sub" aria-live="polite">${necSubHtml()}</div></section>
 <section class="cs-box" aria-labelledby="nec-m-t"><h2 id="nec-m-t" class="nec-h2">Mis materiales</h2><div id="nec-grid">${necGrid()}</div></section>
 <div class="nec-2">
 <section class="cs-box" aria-labelledby="nec-p-t"><div class="hm-sh"><h2 id="nec-p-t" class="nec-h2">Mis proyectos (${P.length})</h2>${P.length ? `<a href="#creator-proyectos">Ver todos ${I('next', 14)}</a>` : ''}</div>
  ${P.length ? `<ul class="nec-pl">${P.slice(0, 4).map(p => `<li><span><b>${h(p.nombre)}</b><small>${p.exportado ? 'Exportado' : 'Borrador'} · ${p.formato} · ${mmss0(total(p))}</small></span><span class="cs-row"><button type="button" class="cs-btn sm pri" data-cs="abrir" data-id="${p.id}">Continuar</button><a class="cs-btn sm" href="#creator-revisar" data-cs="necrevp" data-id="${p.id}">Revisar</a></span></li>`).join('')}</ul>` : '<p class="cs-nota">Todavía no hay proyectos.</p>'}</section>
 <section class="cs-box" aria-labelledby="nec-x-t"><h2 id="nec-x-t" class="nec-h2">Videos exportados (${X.length})</h2>
  ${X.length ? `<ul class="nec-pl">${X.slice(0, 5).map(x => `<li><span><b>${h(x.nombre || 'Video')}</b><small>${h(x.formato || '')} · ${x.res || ''}p · ${mmss0(x.dur || 0)} · ${x.bytes ? fmtMB(x.bytes) : ''} · ${new Date(x.f).toLocaleDateString('es-AR', {day: 'numeric', month: 'short'})}</small></span></li>`).join('')}</ul>` : '<p class="cs-nota">Todavía no exportaste videos.</p>'}
  <p class="cs-nota">Al terminar una exportación podés tocar «Guardar en Mi biblioteca» para tener el video terminado acá y volver a descargarlo o compartirlo.</p></section></div>
 <section class="cs-box" aria-labelledby="nec-e-t"><h2 id="nec-e-t" class="nec-h2">Espacio y protección</h2><div id="nec-esp">${necEspHtml()}</div></section>
 <section class="cs-box" aria-labelledby="nec-c-t"><h2 id="nec-c-t" class="nec-h2">Copia de seguridad y revisión</h2>
  <p class="cs-nota">La copia (.json) guarda tus proyectos, guiones y la lista de materiales. Los archivos de video, foto y audio se descargan aparte, desde cada material o eligiendo varios.</p>
  <div class="cs-row"><button type="button" class="cs-btn" data-cs="neccopia">${I('down', 16)} Descargar copia</button><label class="cs-btn">${icUp(16)} Restaurar copia<input type="file" accept="application/json,.json" data-cs="necrest" hidden></label><button type="button" class="cs-btn" data-cs="necsalud">${I('check', 16)} Revisar mi biblioteca</button></div><div id="nec-salud" aria-live="polite"></div></section>`); }

async function necVer(it) { const b = await blobDe(it).catch(() => null); if (!b) { aviso('No encontramos el archivo en este dispositivo.'); return; } const u = URL.createObjectURL(b), d = document.createElement('div'); d.id = 'nec-ver'; d.className = 'nec-ov';
 const cuerpo = it.tipo === 'foto' ? `<img src="${u}" alt="${h(it.nombre)}">` : it.tipo === 'video' ? `<video src="${u}" controls playsinline preload="metadata"></video>` : ['audio', 'narr', 'idea'].includes(it.tipo) ? `<audio src="${u}" controls></audio>${it.literal ? `<p>“${h(it.literal)}”</p>` : ''}` : it.tipo === 'texto' ? `<pre>${h((it.texto || '').slice(0, 4000))}</pre>` : `<p class="cs-nota">Este tipo de archivo no tiene vista previa. Podés descargarlo.</p>`;
 d.innerHTML = `<div class="nec-ovb" role="dialog" aria-modal="true" aria-label="${h(it.nombre)}"><div class="hm-sh"><b>${h(it.nombre)}</b><button type="button" class="cs-ib" data-necx="1" aria-label="Cerrar">${I('x')}</button></div>${cuerpo}</div>`;
 const fin = () => { URL.revokeObjectURL(u); d.remove(); document.removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape') fin(); };
 d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-necx]')) fin(); }); document.addEventListener('keydown', esc); document.body.appendChild(d); d.querySelector('[data-necx]').focus(); }
async function necDescargar(it) { const b = await blobDe(it).catch(() => null); if (!b) { aviso('No encontramos el archivo en este dispositivo.'); return false; }
 const ext = (/\.[a-z0-9]{2,5}$/i.exec(it.nombre) || [''])[0] || ({foto: '.jpg', video: '.mp4', audio: '.m4a', narr: '.m4a', idea: '.m4a', pdf: '.pdf', texto: '.txt'})[it.tipo] || '';
 const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nomASCII(it.nombre.replace(/\.[a-z0-9]{2,5}$/i, '')) + ext; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return true; }
async function necBorrar(id) { const enMesa = ST.bib.some(b => b.id === id), it = necTodos().find(t => t.x.id === id)?.x; if (!it) return;
 delete UI.bi.sel[id]; ST.arch = ST.arch.filter(a => a.id !== id);
 if (enMesa) await quitarDeMesa(id); else { const k = necKey(it); if (k && !necEnEscenas(k) && !ST.bib.some(b => necKey(b) === k)) idbDel(k); guardarYa(); } }
function necElegidos() { return necTodos().filter(t => UI.bi.sel[t.x.id] && t.x.estado !== 'error' && !t.x.falta).map(t => t.x); }
async function necArmar() { const L = necElegidos(); if (!L.length) { aviso('Elegí al menos un material.'); return; } const idea = ($q('#nec-idea')?.value || UI.bi.idea || '').trim();
 const mesa = ST.bib, ideaAnt = UI.ar.idea, taAnt = $q('#cs-idea'); ST.bib = L.map(x => Object.assign({}, x, {estado: 'ok'})); UI.ar.idea = idea;
 try { await _armNec(); } finally { ST.bib = mesa.filter(b => !L.some(x => x.id === b.id)); UI.ar.idea = ideaAnt; L.forEach(x => { if (!ST.arch.some(a => a.id === x.id)) ST.arch.unshift(Object.assign({}, x, {estado: 'ok'})); }); UI.bi.sel = {}; UI.bi.idea = ''; guardarYa(); } }
const _armNec = (() => { const f = armarDesdeMesa; return () => f(); })();
function necCopia() { const c = {app: 'AD Creator Studio', tipo: 'copia_biblioteca', version: 1, fecha: new Date().toISOString(), nota: 'Incluye proyectos, guiones y la lista de materiales. Los archivos de video, foto y audio no van dentro: se descargan aparte.', proyectos: ST.proyectos, materiales: necTodos().map(({x, donde}) => Object.assign({}, x, {donde})), exportaciones: ST.exportaciones || []};
 guardarTexto(`AD_Creator_copia_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(c, null, 1), 'application/json', 'Copia descargada.'); }
async function necRestaurar(f) { let c; try { c = JSON.parse(await f.text()); } catch (e) { aviso('Ese archivo no es una copia de AD Creator Studio.'); return; } if (c?.tipo !== 'copia_biblioteca' || !Array.isArray(c.proyectos)) { aviso('Ese archivo no es una copia de AD Creator Studio.'); return; }
 let np = 0, nm = 0; c.proyectos.forEach(p => { if (p?.id && !ST.proyectos.some(x => x.id === p.id)) { ST.proyectos.push(p); np++; } });
 (c.materiales || []).forEach(m => { if (m?.id && !necTodos().some(t => t.x.id === m.id)) { const y = Object.assign({}, m); delete y.donde; ST.arch.push(y); nm++; } });
 guardarYa(); await necSalud(true); render(); aviso(`Copia restaurada: ${np} proyecto${np === 1 ? '' : 's'} y ${nm} material${nm === 1 ? '' : 'es'} nuevos. Los que no tienen el archivo en este dispositivo quedan marcados «Falta el archivo».`); }
async function necSalud(silencio) { const T = necTodos(); let falta = 0, err = 0; for (const {x} of T) { if (x.estado === 'error') { err++; continue; } const k = necKey(x); if (!k) continue; const b = await idbGet(k).catch(() => null); x.falta = !b; if (!b) falta++; }
 const rotas = []; for (const p of ST.proyectos) { const ks = []; (p.escenas || []).forEach((e, i) => { const k = e.vid?.key || e.foto?.key; if (k) ks.push([k, i]); }); for (const [k, i] of ks) { if (!(await idbGet(k).catch(() => null))) { rotas.push(`${p.nombre} · escena ${i + 1}`); } } }
 guardarYa(); const el = $q('#nec-salud'); if (el && !silencio) el.innerHTML = `<ul class="cs-ul sm"><li>${I(falta ? 'info' : 'check', 15)}<span>${T.length} materiales revisados. ${falta ? `<b>${falta} sin archivo</b> en este dispositivo (filtro «Con problemas»).` : 'Todos tienen su archivo.'}</span></li><li>${I(err ? 'info' : 'check', 15)}<span>${err ? `${err} ${err > 1 ? 'no se pudieron' : 'no se pudo'} guardar. Podés borrarlos y volver a subirlos.` : 'Ninguno con error de guardado.'}</span></li><li>${I(rotas.length ? 'info' : 'check', 15)}<span>${rotas.length ? `Proyectos con archivos faltantes: ${h(rotas.slice(0, 6).join('; '))}${rotas.length > 6 ? '…' : ''}.` : 'Ningún proyecto tiene archivos faltantes.'}</span></li></ul>`;
 if (!silencio) necPintarBib(); return {falta, err, rotas}; }

/* ---------- revisión antes de exportar ---------- */
const NEC_ESC_DATO = ['portada', 'cierre', 'intro', 'datos', 'racha', 'pizarra', 'tarjeta', 'mapa', 'evolucion', 'jugador', 'formacion', 'video', 'foto', 'encuesta'];
async function necRevisar(p) { const R = [], add = (n, t, sol, esc) => R.push({n, t, sol, esc}); if (!p) return R; const E = p.escenas || [], tot = total(p), vert = p.formato === '9:16';
 if (!E.length) add('err', 'El proyecto no tiene escenas.', 'Sumá al menos una escena.');
 if (tot < 15) add('err', `Dura ${mmss0(tot)}: el mínimo para exportar es 0:15.`, 'Alargá alguna escena o sumá otra.');
 if (tot > 600) add('err', `Dura ${mmss0(tot)}: el máximo para exportar es 10:00.`, 'Partilo en dos videos o acortá escenas.');
 if (vert && tot > 180) add('av', `Dura ${mmss0(tot)} en vertical. YouTube Shorts e Instagram Reels aceptan hasta 3:00.`, 'Para Shorts o Reels dejalo en 3 minutos o menos. TikTok acepta videos más largos.');
 const e0 = E[0]; if (e0 && e0.dur > 4) add('av', `La primera escena dura ${e0.dur} s. Los primeros segundos deciden si la gente sigue mirando.`, 'Arrancá con la conclusión, la pregunta o la imagen más fuerte, en 3 s o menos.', 0);
 if (!String(p.nombre || '').trim() || /^(mi video|nuevo proyecto|sin t[ií]tulo)/i.test(p.nombre)) add('av', 'El video no tiene un título propio.', 'Poné un título que diga de qué trata: ayuda a encontrarlo y a publicarlo.');
 E.forEach((e, i) => { const txt = String(e.texto || ''), w = palabras(txt);
  if (!txt.trim() && !String(e.titulo || '').trim() && !NEC_ESC_DATO.includes(e.tipo) && !e.vid && !e.foto) add('err', `La escena ${i + 1} está vacía.`, 'Escribí un texto o quitá la escena.', i);
  if (w && e.dur && w / e.dur > WPS * 1.25) add('av', `Escena ${i + 1}: ${w} palabras en ${e.dur} s. No se llega a leer ni a decir.`, `Dale unos ${Math.ceil(w / WPS)} s o acortá el texto.`, i);
  if (e.dur > (vert ? 12 : 20) && e.tipo !== 'video' && !e.vista3d && e.tipo !== 'pizarra') add('av', `Escena ${i + 1}: ${e.dur} s con la misma imagen.`, 'Partila en dos o sumá un dibujo, un dato o tu toma a cámara para mantener el ritmo.', i); });
 if (vert && !p.subt) add('av', 'Los subtítulos están apagados en un video vertical.', 'Mucha gente mira sin sonido en el celular: activalos en el editor.');
 if (!p.narr && !E.some(e => e.vid)) add('av', 'El video no tiene voz.', 'Grabá tu narración: tu voz es lo que diferencia tu canal.');
 for (let i = 0; i < E.length; i++) { const m = E[i].vid || E[i].foto; if (m?.key && !(await idbGet(m.key).catch(() => null))) add('err', `Escena ${i + 1}: falta el archivo «${m.nombre || 'material'}» en este dispositivo.`, 'Volvé a subirlo desde Mi biblioteca o quitá la escena.', i); }
 try { const c = cifrasSinRespaldo(p); if (c.length) add('av', `${c.length} cifra${c.length > 1 ? 's' : ''} del guion sin fuente: ${c.slice(0, 4).join(', ')}.`, 'Cada número tiene que salir de un dato con origen, o decir que es una estimación.'); } catch (e) {}
 try { const c = contradicciones(p); if (c.length) add('err', `El guion contradice el resultado: ${c[0]}`, 'Corregí la frase antes de publicar.'); } catch (e) {}
 try { const d = controlDer(p); if (!d.ok) add('err', `${d.bloq.length} material${d.bloq.length > 1 ? 'es' : ''} sin derechos suficientes para el destino elegido.`, 'Revisá el control de derechos en el editor.'); } catch (e) {}
 return R; }
function necRevHtml(R, conBoton) { const ne = R.filter(r => r.n === 'err').length, na = R.length - ne;
 return `<details class="nec-rev ${ne ? 'err' : na ? 'av' : 'ok'}" ${ne ? 'open' : ''}><summary>${I(ne ? 'info' : 'check', 16)} <b>${ne ? `${ne} error${ne > 1 ? 'es' : ''} para corregir` : 'Sin errores'}</b>${na ? ` · ${na} sugerencia${na > 1 ? 's' : ''}` : ''}</summary>
 ${R.length ? `<ul class="nec-rl">${R.map(r => `<li class="${r.n}"><span class="nec-rk">${r.n === 'err' ? 'Error' : 'Sugerencia'}</span><span><b>${h(r.t)}</b><small>${h(r.sol)}</small></span>${conBoton && r.esc != null ? `<button type="button" class="cs-btn sm" data-cs="necira" data-i="${r.esc}">Ir a la escena ${r.esc + 1}</button>` : ''}</li>`).join('')}</ul>` : '<p class="cs-nota">Revisamos duración, primeros segundos, textos, ritmo, subtítulos, voz, archivos, cifras y derechos.</p>'}</details>`; }
async function necRevDlg() { const box = $q('#cs-dlg .cs-modal h2'); if (!box || $q('#nec-revw')) return; const w = document.createElement('div'); w.id = 'nec-revw'; w.innerHTML = '<p class="cs-nota">Revisando el video…</p>'; box.insertAdjacentElement('afterend', w);
 const R = await necRevisar(proy()); if (w.isConnected) w.innerHTML = necRevHtml(R, true); }
{ const _dlg = dlgExport; dlgExport = (...a) => { const r = _dlg(...a); necRevDlg(); return r; }; }
function vRevisar() { const p = proy(); setTimeout(async () => { const el = $q('#nec-revv'); if (el && p) el.innerHTML = necRevHtml(await necRevisar(p), false); }, 30);
 return marco('revisar', `<div class="cs-ph"><div><h1>Revisar antes de publicar</h1><p class="cs-sub">Buscamos errores y te decimos cómo arreglarlos: duración, primeros segundos, textos que no se llegan a leer, ritmo, subtítulos, voz, archivos que faltan, cifras sin fuente y derechos.</p></div></div>
 ${p ? `<section class="cs-box"><span class="cs-k">Proyecto</span><p><b>${h(p.nombre)}</b> · ${p.formato} · ${mmss0(total(p))} · ${p.escenas.length} escenas</p><div id="nec-revv"><p class="cs-nota">Revisando…</p></div><div class="cs-row"><button type="button" class="cs-btn pri" data-cs="abrir" data-id="${p.id}">${I('film', 16)} Abrir en el editor</button>${ST.proyectos.length > 1 ? `<a class="cs-btn" href="#creator-proyectos">Revisar otro proyecto</a>` : ''}</div></section>` : `<section class="cs-box"><p>Todavía no tenés un proyecto abierto.</p><a class="cs-btn pri" href="#creator-guiado">Crear un video</a></section>`}`); }

/* ---------- después de exportar: guardar el video terminado en la biblioteca ---------- */
{ const _ex = exportar; exportar = async (...a) => { const r = await _ex(...a); try { const st = $q('#cs-expst'); if (st && UI.videos?.length && !$q('#nec-gx')) { const d = document.createElement('div'); d.className = 'cs-row'; d.innerHTML = `<button type="button" class="cs-btn" id="nec-gx" data-cs="necgx">${I('folder', 16)} Guardar en Mi biblioteca</button>`; st.appendChild(d); } } catch (e) {} return r; }; }
async function necGuardarExport(b) { const V = UI.videos || []; if (!V.length) return; b.disabled = true; let ok = 0; for (const v of V) { const f = new File([v.blob], v.fname, {type: v.blob.type || 'video/mp4'}); const it = await guardarEnMesa(f, 'video', {origen: 'exportado'}); if (it.estado !== 'error') { ok++; ST.bib = ST.bib.filter(x => x.id !== it.id); ST.arch.unshift(it); } }
 guardarYa(); pintarMesa(); b.textContent = ok ? `Guardado en Mi biblioteca (${ok})` : 'No se pudo guardar'; aviso(ok ? 'El video terminado quedó en Mi biblioteca.' : 'No se pudo guardar: puede faltar espacio en este dispositivo.'); }

/* ---------- portada: subir del celular y biblioteca a un toque ---------- */
function necHome() { const T = necTodos().filter(t => t.x.estado !== 'error'), c = k => T.filter(t => necGrupo(t.x) === k).length;
 const subir = ST.necDer ? `<label class="hm-op nec-hop">${icUp(22)}<span><b>Subir de mi celular</b><em>Videos, fotos y audios de tu galería</em></span><i class="hm-chev">${I('next', 16)}</i><input type="file" multiple accept="${NEC_ACC}" data-cs="necsubir" hidden></label>` : `<a class="hm-op nec-hop" href="#creator-biblioteca">${icUp(22)}<span><b>Subir de mi celular</b><em>Videos, fotos y audios de tu galería</em></span><i class="hm-chev">${I('next', 16)}</i></a>`;
 return `<section class="nec-hs" aria-labelledby="nec-hh"><h2 id="nec-hh" class="nec-hq">Tus archivos y herramientas para cualquier video</h2><div class="hm-ops">${subir}
 <a class="hm-op" href="#creator-biblioteca">${I('folder', 22)}<span><b>Mi biblioteca</b><em>${T.length ? `${c('video')} videos · ${c('foto')} fotos · ${c('audio')} audios` : 'Tu memoria interna de materiales'}</em></span><i class="hm-chev">${I('next', 16)}</i></a>
 <a class="hm-op" href="#creator-analizar">${I('lupa', 22)}<span><b>Quitar silencios de mi video</b><em>Marca pausas, volumen y tomas largas</em></span><i class="hm-chev">${I('next', 16)}</i></a>
 <a class="hm-op" href="#creator-revisar">${I('check', 22)}<span><b>Revisar antes de publicar</b><em>Errores y cómo arreglarlos</em></span><i class="hm-chev">${I('next', 16)}</i></a></div></section>`; }
{ const _vh = vHome; vHome = () => _vh().replace('<details class="hm-mas">', necHome() + '<details class="hm-mas">'); VISTAS[''] = vHome; }

/* ---------- Administración: salud y errores ---------- */
window.addEventListener('error', e => { if (!location.hash.startsWith('#creator')) return; ST.errlog.unshift({f: new Date().toISOString(), r: location.hash.slice(0, 40), m: String(e.message || 'Error').slice(0, 160)}); ST.errlog.length = Math.min(ST.errlog.length, 30); guardar(); });
window.addEventListener('unhandledrejection', e => { if (!location.hash.startsWith('#creator')) return; ST.errlog.unshift({f: new Date().toISOString(), r: location.hash.slice(0, 40), m: String(e.reason?.message || e.reason || 'Promesa rechazada').slice(0, 160)}); ST.errlog.length = Math.min(ST.errlog.length, 30); guardar(); });
function necAdminHtml() { const T = necTodos(), err = T.filter(t => t.x.estado === 'error'), falta = T.filter(t => t.x.falta), E = UI.bi.esp;
 return `<section class="cs-box" id="nec-adm"><span class="cs-k">Salud y errores (este navegador)</span><div class="kp-g">${[['Materiales', T.length], ['En la mesa', ST.bib.length], ['Archivados', ST.arch.length], ['No se guardaron', err.length], ['Sin archivo', falta.length], ['Errores de la página', ST.errlog.length]].map(([t, v]) => `<div class="kp"><b>${v}</b><span>${t}</span></div>`).join('')}</div>
 <p class="cs-nota">Espacio: ${E?.usage != null ? `${necTam(E.usage)} de ${necTam(E.quota)}` : 'sin dato'} · Almacenamiento ${E?.persisted ? 'protegido' : 'sin proteger'}. «Sin archivo» se actualiza con «Revisar mi biblioteca».</p>
 ${err.length ? `<p class="cs-nota"><b>Motivos de los que no se guardaron:</b> ${[...new Set(err.map(t => t.x.err || '—'))].slice(0, 4).map(h).join(' · ')}</p>` : ''}
 ${ST.errlog.length ? `<div class="tbl-w"><table class="cs-tbl"><thead><tr><th>Cuándo</th><th>Pantalla</th><th>Error</th></tr></thead><tbody>${ST.errlog.slice(0, 10).map(x => `<tr><td>${new Date(x.f).toLocaleString('es-AR', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}</td><td>${h(x.r)}</td><td>${h(x.m)}</td></tr>`).join('')}</tbody></table></div><div class="cs-row"><button type="button" class="cs-btn sm ghost" data-cs="necerrq">Vaciar la lista de errores</button></div>` : '<p class="cs-nota">No se registraron errores de la página.</p>'}
 <div class="cs-row"><a class="cs-btn" href="#creator-biblioteca">${I('folder', 16)} Abrir Mi biblioteca</a></div></section>`; }
{ const _va = vAdminC; vAdminC = () => { setTimeout(() => { if (!UI.bi.esp) necCargarEsp().then(() => { const s = $q('#nec-adm'); if (s) s.outerHTML = necAdminHtml(); }); }, 30); return _va().replace('<section class="cs-box"><span class="cs-k">Herramientas más usadas', necAdminHtml() + '<section class="cs-box"><span class="cs-k">Herramientas más usadas'); }; VISTAS.admin = vAdminC; }

VISTAS.biblioteca = vBiblioteca; VISTAS.revisar = vRevisar;
NAV.splice(Math.max(1, NAV.findIndex(n => n[0] === 'proyectos')), 0, ['biblioteca', 'folder', 'Mi biblioteca']);
NAV.splice(NAV.findIndex(n => n[0] === 'exportaciones'), 0, ['revisar', 'check', 'Revisar antes de publicar']);

/* ---------- menú compacto en celular: 5 accesos y «Todo el menú» ---------- */
const NEC_PRI = ['#creator', '#creator-guiado', '#creator-biblioteca', '#creator-proyectos', '#creator-editor'];
function necNav() { const nav = $q('.cs .cs-side nav[aria-label="Creator Studio"]'); if (!nav || nav.dataset.nec) return; nav.dataset.nec = '1'; const as = [...nav.querySelectorAll('a')];
 as.forEach(a => { if (NEC_PRI.includes(a.getAttribute('href')) || a.getAttribute('aria-current') === 'page') a.classList.add('nec-pri'); });
 const b = document.createElement('button'); b.type = 'button'; b.className = 'nec-mas'; b.setAttribute('aria-expanded', 'false'); b.innerHTML = `${I('list', 17)}<span>Todo el menú (${as.length})</span>`;
 b.addEventListener('click', () => { const ab = nav.classList.toggle('nec-ab'); b.setAttribute('aria-expanded', String(ab)); b.querySelector('span').textContent = ab ? 'Menos opciones' : `Todo el menú (${as.length})`; }); nav.appendChild(b); }
{ const _de = window.ADX.despues; window.ADX.despues = (...a) => { const r = _de(...a); try { necNav(); if ($q('#nec-grid')) necMinis(); } catch (e) {} return r; }; }

/* ---------- eventos ---------- */
document.addEventListener('change', ev => { const t = ev.target, d = t.dataset || {};
 if (d.cs === 'necsubir') { const F = [...(t.files || [])]; t.value = ''; necSubir(F); return; }
 if (d.cs === 'necder') { ST.necDer = t.checked; guardarYa(); document.querySelectorAll('input[data-cs="necsubir"]').forEach(x => { x.disabled = !t.checked; }); return; }
 if (d.cs === 'necsel') { UI.bi.sel[d.id] = t.checked; const ta = $q('#nec-idea'); if (ta) UI.bi.idea = ta.value; necPintarBib(); return; }
 if (d.cs === 'necrest') { const f = t.files?.[0]; t.value = ''; if (f) necRestaurar(f); return; } });
document.addEventListener('input', ev => { const t = ev.target; if (t.dataset?.cs === 'necq') { UI.bi.q = t.value; clearTimeout(UI.bi.qt); UI.bi.qt = setTimeout(necPintarBib, 180); } if (t.id === 'nec-idea') UI.bi.idea = t.value; });
document.addEventListener('click', async ev => { const b = ev.target.closest('[data-cs]'); if (!b) return; const a = b.dataset.cs; if (!/^nec/.test(a)) return;
 const it = b.dataset.id ? necTodos().find(t => t.x.id === b.dataset.id)?.x : null;
 if (a === 'necf') { UI.bi.f = b.dataset.k; necPintarBib(); $q(`[data-cs="necf"][data-k="${UI.bi.f}"]`)?.focus(); return; }
 if (a === 'necver' && it) { necVer(it); return; }
 if (a === 'necdl' && it) { necDescargar(it); return; }
 if (a === 'necren' && it) { const n = prompt('Nuevo nombre', it.nombre); if (n && n.trim()) { it.nombre = n.trim().slice(0, 80); const m = ST.bib.find(x => x.id === it.id); if (m) m.nombre = it.nombre; guardarYa(); necPintarBib(); } return; }
 if (a === 'necdel' && it) { if (!confirm(`¿Borrar «${it.nombre}» de tu biblioteca?${necUsos(it) ? ' Los proyectos que ya lo usan lo conservan.' : ' No se puede recuperar.'}`)) return; await necBorrar(it.id); necPintarBib(); aviso('Material borrado.'); return; }
 if (a === 'necnosel') { UI.bi.sel = {}; necPintarBib(); return; }
 if (a === 'necdelsel') { const L = necElegidos(); if (!L.length || !confirm(`¿Borrar ${L.length} material${L.length > 1 ? 'es' : ''}? Los proyectos que ya los usan los conservan.`)) return; for (const x of L) await necBorrar(x.id); necPintarBib(); aviso('Materiales borrados.'); return; }
 if (a === 'necdlsel') { const L = necElegidos(); for (const x of L) { await necDescargar(x); await new Promise(r => setTimeout(r, 600)); } return; }
 if (a === 'necarmar') { necArmar(); return; }
 if (a === 'necpersist') { let ok = false; try { ok = await navigator.storage.persist(); } catch (e) {} await necCargarEsp(); aviso(ok ? 'Listo: tu biblioteca quedó protegida.' : 'El navegador no la protegió todavía. En el iPhone, agregá la página a la pantalla de inicio y probá de nuevo. Mientras tanto, descargá una copia.'); return; }
 if (a === 'neccopia') { necCopia(); return; }
 if (a === 'necsalud') { b.disabled = true; await necSalud(false); b.disabled = false; return; }
 if (a === 'necrevp') { const id = b.dataset.id; if (id && ST.proyectos.some(p => p.id === id)) { ST.actual = id; guardarYa(); } return; }
 if (a === 'necira') { const i = +b.dataset.i; $q('#cs-dlg [data-cs="cerrar"]')?.click(); UI.sel = i; if ($q('#cs-ed')) { pintarEditor(); $q('#cs-ed')?.scrollIntoView({block: 'start'}); } return; }
 if (a === 'necgx') { necGuardarExport(b); return; }
 if (a === 'necerrq') { ST.errlog = []; guardarYa(); render(); return; } });
document.addEventListener('dragover', ev => { const z = ev.target.closest?.('#nec-drop'); if (!z) return; ev.preventDefault(); z.classList.add('on'); });
document.addEventListener('dragleave', ev => { ev.target.closest?.('#nec-drop')?.classList.remove('on'); });
document.addEventListener('drop', ev => { const z = ev.target.closest?.('#nec-drop'); if (!z) return; ev.preventDefault(); z.classList.remove('on'); necSubir(ev.dataTransfer?.files); });

{ const st = document.createElement('style'); st.textContent = `
.cs .nec-h2{margin:0 0 8px;font:700 17px/1.3 Inter,system-ui,sans-serif}.cs .nec-hq{margin:22px 0 10px;font:700 18px/1.3 Inter,system-ui,sans-serif;text-align:center}
.cs .nec-up{display:inline-flex;align-items:center;gap:8px;cursor:pointer}.cs .nec-up:has(input:disabled){opacity:.5;cursor:not-allowed}.cs .nec-upw{display:flex;flex-direction:column;gap:8px;align-items:flex-start;margin-top:8px}
.cs .nec-drop.on{outline:2px dashed #22D3EE;outline-offset:4px}.cs .nec-hop{cursor:pointer}
.cs .nec-sub{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:6px}.cs .nec-sub li{display:flex;flex-direction:column;padding:8px 10px;border:1px solid #2A3443;border-radius:10px;overflow-wrap:anywhere}.cs .nec-sub small{opacity:.85}.cs .nec-s-ok{border-color:#22C55E66!important}.cs .nec-s-error{border-color:#EF444488!important}
.cs .nec-fil{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.cs .nec-fil .cs-chip,.cs .nec-fil button{min-height:40px;padding:6px 12px;border-radius:999px;border:1px solid #2A3443;background:transparent;color:inherit;cursor:pointer;font:600 13.5px Inter,system-ui,sans-serif}.cs .nec-fil button[aria-pressed="true"]{border-color:#22D3EE;background:#0E2A33}.cs .nec-fil span{opacity:.7;margin-left:2px}
.cs .nec-q{max-width:420px}.cs .nec-q input{min-height:44px}
.cs .nec-g{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:1fr;gap:8px}
@media(min-width:700px){.cs .nec-g{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(min-width:1280px){.cs .nec-g{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(min-width:1900px){.cs .nec-g{grid-template-columns:repeat(4,minmax(0,1fr))}}
.cs .nec-c{display:grid;grid-template-columns:auto 64px minmax(0,1fr);grid-template-areas:"ck th tx" "ac ac ac";gap:6px 10px;align-items:center;padding:8px 10px;border:1px solid #2A3443;border-radius:12px;background:#0F172A}.cs .nec-c.sel{border-color:#22D3EE;background:#0E2230}.cs .nec-c.mal{border-color:#EF444466}
.cs .nec-ck{grid-area:ck;display:grid;place-items:center;min-width:44px;min-height:44px;cursor:pointer}.cs .nec-ck input{width:22px;height:22px;accent-color:#22D3EE}
.cs .nec-th{grid-area:th;width:64px;height:64px;border-radius:10px;border:1px solid #2A3443;background:#111827 center/cover no-repeat;color:#94A3B8;display:grid;place-items:center;cursor:pointer;padding:0}.cs .nec-th.img .ic{display:none}
.cs .nec-tx{grid-area:tx;display:flex;flex-direction:column;gap:2px;min-width:0}.cs .nec-tx b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cs .nec-tx small{font-size:12.5px;opacity:.85}.cs .nec-errt{color:#FCA5A5}
.cs .nec-tags{display:flex;flex-wrap:wrap;gap:4px}.cs .nec-tags em{font-style:normal;font-size:11.5px;padding:1px 7px;border-radius:999px;background:#1E293B;color:#CBD5E1}.cs .nec-tags em.me{background:#0E3A2A;color:#86EFAC}.cs .nec-tags em.ex{background:#2E1065;color:#DDD6FE}.cs .nec-tags em.err{background:#450A0A;color:#FCA5A5}
.cs .nec-ac{grid-area:ac;display:flex;justify-content:flex-end;gap:4px}.cs .nec-ac .cs-ib{min-width:44px;min-height:44px}
.cs .nec-sel{margin:4px 0 10px;padding:10px 12px;border:1px solid #2A3443;border-radius:12px;background:#0B1220;display:flex;flex-direction:column;gap:8px}.cs .nec-sel.on{border-color:#22D3EE}
.cs .nec-2{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:900px){.cs .nec-2{grid-template-columns:1fr 1fr}}
.cs .nec-pl{list-style:none;margin:0;padding:0;display:grid;gap:8px}.cs .nec-pl li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 10px;align-items:center;padding:8px 0;border-bottom:1px solid #1E293B}.cs .nec-pl li>span:first-child{display:flex;flex-direction:column;min-width:0;flex:1 1 180px}.cs .nec-pl small{opacity:.8}
.cs .nec-bar{height:10px;border-radius:6px;background:#1E293B;overflow:hidden;margin:6px 0}.cs .nec-bar i{display:block;height:100%;background:linear-gradient(90deg,#22D3EE,#22C55E)}.cs .nec-prot{display:flex;gap:6px;align-items:flex-start;margin:8px 0}.cs .nec-prot .ic{flex:none;margin-top:3px}
.nec-rev{margin:8px 0 12px;padding:8px 12px;border:1px solid #2A3443;border-radius:12px;background:#0F172A}.nec-rev.err{border-color:#EF444499}.nec-rev.av{border-color:#F2C94C88}.nec-rev.ok{border-color:#22C55E88}
.nec-rev summary{cursor:pointer;min-height:40px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.nec-rl{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:8px}.nec-rl li{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:flex-start;padding:8px 0;border-top:1px solid #1E293B}.nec-rl li>span:nth-child(2){display:flex;flex-direction:column;flex:1 1 200px;min-width:0}.nec-rl small{opacity:.85}
.nec-rk{font:700 11.5px Inter,system-ui,sans-serif;padding:2px 8px;border-radius:999px;background:#3B2F0B;color:#FDE68A}.nec-rl li.err .nec-rk{background:#450A0A;color:#FCA5A5}
.nec-ov{position:fixed;inset:0;z-index:80;background:rgba(3,6,10,.78);display:grid;place-items:center;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.nec-ovb{width:min(920px,100%);max-height:100%;overflow:auto;padding:12px;border:1px solid #2A3443;border-radius:14px;background:#0F1620;color:#E6EAF0;display:flex;flex-direction:column;gap:10px}.nec-ovb img,.nec-ovb video{max-width:100%;max-height:72vh;border-radius:10px;align-self:center;background:#000}.nec-ovb audio{width:100%}.nec-ovb pre{white-space:pre-wrap;font:14px/1.5 Inter,system-ui,sans-serif}.nec-ovb .cs-ib{min-width:44px;min-height:44px;color:inherit;background:transparent;border:1px solid #2A3443;border-radius:10px}
.cs .nec-mas{display:none}
@media(max-width:600px){.cs .cs-side nav a:not(.nec-pri){display:none}.cs .cs-side nav.nec-ab a{display:flex}.cs .nec-mas{display:flex;align-items:center;gap:6px;min-height:34px;padding:4px 12px;border-radius:10px;border:1px dashed #334155;background:transparent;color:#CBD5E1;font:600 13px Inter,system-ui,sans-serif;white-space:nowrap;cursor:pointer}}
`; document.head.appendChild(st); }
if (window.ADI18N?.frases) window.ADI18N.frases('en', {'Mi biblioteca': 'My library', 'Subir de mi celular': 'Upload from my phone', 'Revisar antes de publicar': 'Check before publishing', 'Quitar silencios de mi video': 'Remove silences from my video', 'Mis materiales': 'My materials', 'Espacio y protección': 'Storage and protection', 'Copia de seguridad y revisión': 'Backup and check', 'Proteger mi biblioteca': 'Protect my library', 'Descargar copia': 'Download backup', 'Restaurar copia': 'Restore backup', 'Revisar mi biblioteca': 'Check my library', 'Armar un video con los elegidos': 'Build a video with the selected items', 'Guardar en Mi biblioteca': 'Save to My library', 'Salud y errores (este navegador)': 'Health and errors (this browser)', 'Tus archivos y herramientas para cualquier video': 'Your files and tools for any video'});
/* ===== fin CS-NEC ===== */

/* NOC-1208 · Mis plantillas con «Reemplazar» (8-dic-2026, mejora nocturna): guardar un proyecto como plantilla propia y crear otro igual con un partido distinto.
   Se copian escenas, guion, formato, tono, duración y colores. Los nombres de los equipos viejos se cambian por los nuevos en el nombre, el guion y los títulos y textos de las escenas.
   Los gráficos toman los datos del partido nuevo. Las cifras que el creador escribió a mano NO se cambian: se avisa y la revisión antes de publicar las marca. La narración grabada no se copia (habla del partido viejo). */
const MPL_MAX = 30;
const mplL = () => { if (!Array.isArray(ST.mpl)) ST.mpl = []; return ST.mpl; };
const mplEsc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function mplPares(viejo, nuevo) { if (!viejo || !nuevo || !viejo.L || !nuevo.L) return []; const P = [];
 [['L', 'L'], ['V', 'V']].forEach(([a, b]) => ['nl', 'n', 't'].forEach(k => { const o = viejo[a][k], n = nuevo[b][k]; if (o && n && String(o).length >= 2 && o !== n) P.push([String(o), String(n)]); }));
 return P.sort((x, y) => y[0].length - x[0].length); }
function mplCambiar(txt, P) { if (!txt || !P.length || typeof txt !== 'string') return txt; let t = txt; const tok = [];
 P.forEach(([o, n], i) => { const re = new RegExp('(?<![\\p{L}\\p{N}])' + mplEsc(o) + '(?![\\p{L}\\p{N}])', 'gu'); t = t.replace(re, () => { tok[i] = n; return '\u0001' + i + '\u0001'; }); });
 return t.replace(/\u0001(\d+)\u0001/g, (_, i) => tok[+i]); }
function mplGuardar(id) { const q = ST.proyectos.find(x => x.id === id); if (!q) return; const L = mplL(), en = enLang();
 if (L.length >= MPL_MAX) { aviso(en ? `You already have ${MPL_MAX} templates. Delete one first.` : `Ya tenés ${MPL_MAX} plantillas. Borrá una primero.`); return; }
 const n = prompt(en ? 'Name of your template' : 'Nombre de tu plantilla', q.nombre); if (n == null) return;
 const c = JSON.parse(JSON.stringify(q)); ['id', 'narr', 'exportado', 'borrador', 'pedido', 'creado', 'actualizado'].forEach(k => delete c[k]);
 L.unshift({id: uid(), nombre: (n.trim() || q.nombre).slice(0, 80), creado: new Date().toISOString(), origen: q.nombre, base: c}); guardarYa();
 aviso(en ? 'Saved in Templates › My templates.' : 'Guardada en Plantillas › Mis plantillas.'); }
function mplOpciones(sel) { const ahora = Date.now(), D = 864e5, f = x => Date.parse(x.f) || 0, en = enLang();
 let M = S.P.filter(x => Math.abs(f(x) - ahora) <= 14 * D); if (M.length < 10) M = S.P.slice().sort((a, b) => f(b) - f(a)).slice(0, 150);
 M = M.slice().sort((a, b) => f(a) - f(b)).slice(0, 250); const G = {}; M.forEach(x => { (G[x.c] = G[x.c] || []).push(x); });
 const op = x => `<option value="${x.id}" ${String(sel) === String(x.id) ? 'selected' : ''}>${h(eqN(x.l) + ' vs ' + eqN(x.v))} · ${fecha(x.f)}${jugado(x) && x.gl != null ? ` · ${x.gl}-${x.gv}` : ''}</option>`;
 return `<option value="mismo" ${sel === 'mismo' ? 'selected' : ''}>${en ? 'Same match as the original' : 'El mismo partido del original'}</option><option value="demo">${en ? 'Demo match (fictional)' : 'Partido de demostración (ficticio)'}</option><option value="nada">${en ? 'No match' : 'Sin partido'}</option>`
  + Object.entries(G).map(([c, L]) => `<optgroup label="${h((S.CC[c] || {}).n || c)}">${L.map(op).join('')}</optgroup>`).join(''); }
function mplSec() { const L = mplL(), en = enLang();
 return `<section class="cs-box cs-mpl" aria-labelledby="cs-mpl-h"><h2 class="cs-k" id="cs-mpl-h" style="margin:0 0 6px">${en ? 'My templates' : 'Mis plantillas'}</h2>
 <p class="cs-sub">${en ? 'Save a project you like as a template (in My projects, “Save as template”) and reuse it with another match: the scenes, script, format and colours stay; team names and charts change to the new match.' : 'Guardá un proyecto que te guste como plantilla (en Mis proyectos, «Guardar como plantilla») y reusalo con otro partido: quedan las escenas, el guion, el formato y los colores; los nombres de los equipos y los gráficos pasan al partido nuevo.'}</p>
 ${L.length ? `<ul class="cs-mpl-l">${L.map(t => { const b = t.base || {}, dp = b.partido; return `<li class="cs-mpl-c"><div class="cs-mpl-tx"><b>${h(t.nombre)}</b><small>${b.formato || '9:16'} · ${mmss0((b.escenas || []).reduce((a, e) => a + (+e.dur || 0), 0))} · ${(b.escenas || []).length} ${en ? 'scenes' : 'escenas'}</small><small>${dp ? (en ? 'Original: ' : 'Original: ') + h(dp.L.n + ' vs ' + dp.V.n) : (en ? 'Original without match' : 'Original sin partido')}</small></div>
  <label class="cs-lab">${en ? 'Use it with' : 'Usarla con'}<select data-mplsel="${t.id}">${mplOpciones('mismo')}</select></label>
  <div class="cs-row"><button class="cs-btn sm pri" data-cs="mpluse" data-id="${t.id}">${I('plus', 14)} ${en ? 'Create project' : 'Crear proyecto'}</button><button class="cs-btn sm" data-cs="mplren" data-id="${t.id}">${en ? 'Rename' : 'Renombrar'}</button><button class="cs-btn sm danger" data-cs="mpldel" data-id="${t.id}">${I('trash', 14)} ${en ? 'Delete' : 'Borrar'}</button></div></li>`; }).join('')}</ul>`
  : `<p class="cs-nota">${en ? 'You have no templates of your own yet.' : 'Todavía no tenés plantillas propias.'} <a href="#creator-proyectos">${en ? 'Go to My projects' : 'Ir a Mis proyectos'}</a></p>`}</section>`; }
function mplUsar(id, val) { const t = mplL().find(x => x.id === id); if (!t) return; const en = enLang(), c = JSON.parse(JSON.stringify(t.base || {})), viejo = c.partido || null;
 let nuevo = viejo; if (val === 'demo') nuevo = DEMO(); else if (val === 'nada') nuevo = null; else if (val && val !== 'mismo') { const m = S.byId.get(+val) || S.byId.get(val); if (m) nuevo = datosPartido(m); }
 const P = nuevo ? mplPares(viejo, nuevo) : [];
 const p = Object.assign(c, {id: uid(), creado: new Date().toISOString(), actualizado: new Date().toISOString(), partido: nuevo, narr: null, exportado: false, desdePlantilla: t.id});
 p.nombre = (mplCambiar(c.nombre || t.nombre, P) || t.nombre).slice(0, 90); p.guion = mplCambiar(c.guion || '', P); p.escenas = (c.escenas || []).map(e => { e.id = uid(); ['titulo', 'texto'].forEach(k => { if (typeof e[k] === 'string') e[k] = mplCambiar(e[k], P); });
  if (e.tipo === 'datos' && nuevo) { const ks = (nuevo.metricas || []).map(m => m.k); if (!nuevo.jugado) e.metricas = ks; else if (Array.isArray(e.metricas)) { const q = e.metricas.filter(k => ks.includes(k)); e.metricas = q.length ? q : null; } } return e; });
 if (!p.escenas.length) p.escenas = [escena('portada'), escena('cierre')];
 ST.proyectos.unshift(p); ST.actual = p.id; guardarYa();
 const cambio = nuevo !== viejo && (val !== 'mismo');
 aviso(cambio ? (en ? 'Project created. Charts use the new match; check any figure you wrote by hand.' : 'Proyecto creado. Los gráficos usan el partido nuevo; revisá las cifras que escribiste a mano.') : (en ? 'Project created from your template.' : 'Proyecto creado desde tu plantilla.'));
 irEditor(); }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs]'); if (!b || !b.closest('.cs') || b.disabled) return; const a = b.dataset.cs; if (!/^mpl/.test(a)) return; const id = b.dataset.id, en = enLang();
 if (a === 'mplsave') { mplGuardar(id); return; }
 if (a === 'mpluse') { const s = b.closest('.cs-mpl-c')?.querySelector('[data-mplsel]'); mplUsar(id, s ? s.value : 'mismo'); return; }
 const t = mplL().find(x => x.id === id); if (!t) return;
 if (a === 'mplren') { const n = prompt(en ? 'New name' : 'Nuevo nombre', t.nombre); if (n && n.trim()) { t.nombre = n.trim().slice(0, 80); guardarYa(); render(); } return; }
 if (a === 'mpldel') { if (!confirm(en ? `Delete the template “${t.nombre}”? Projects already created stay.` : `¿Borrar la plantilla «${t.nombre}»? Los proyectos ya creados quedan.`)) return; ST.mpl = mplL().filter(x => x !== t); guardarYa(); render(); return; } });
{ const st = document.createElement('style'); st.textContent = `
.cs .cs-mpl-l{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:700px){.cs .cs-mpl-l{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(min-width:1500px){.cs .cs-mpl-l{grid-template-columns:repeat(3,minmax(0,1fr))}}
.cs .cs-mpl-c{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1px solid #2A3443;border-radius:12px;background:#0F172A;min-width:0}
.cs .cs-mpl-tx{display:flex;flex-direction:column;gap:2px;min-width:0}.cs .cs-mpl-tx b{overflow-wrap:anywhere}.cs .cs-mpl-tx small{opacity:.85}
.cs .cs-mpl-c select{width:100%;max-width:100%;min-height:44px}.cs .cs-mpl-c .cs-lab{min-width:0}.cs .cs-mpl-c .cs-btn{min-height:44px}
`; document.head.appendChild(st); }
/* fin NOC-1208 */

/* NOC-1208b · Mis plantillas también en Nuevo proyecto (9-dic-2026, mejora de cada 3 h).
   Si el creador guardó plantillas propias, el paso 1 del asistente las ofrece. Se usan con el partido elegido en el paso 2
   (o el del original si todavía no eligió). Misma lógica que Plantillas › Mis plantillas (mplUsar): no cambia cifras escritas a mano. */
function mplWizVal() { const p = UI.wiz.partido; return p === 'demo' ? 'demo' : p === 0 ? 'nada' : p == null ? 'mismo' : String(p); }
function mplWizSec() { const L = mplL(); if (!L.length) return ''; const en = enLang(), v = mplWizVal();
 const usa = v === 'mismo' ? (en ? 'the match of the original (choose another one in step 2)' : 'el partido del original (podés elegir otro en el paso 2)') : v === 'nada' ? (en ? 'no match' : 'sin partido') : v === 'demo' ? (en ? 'the demo match (fictional)' : 'el partido de demostración (ficticio)') : (en ? 'the match chosen in step 2' : 'el partido elegido en el paso 2');
 return `<details class="cs-mas cs-mplw"><summary>${en ? 'Or use one of your templates' : 'O usá una de tus plantillas'} (${L.length})</summary><p class="cs-nota">${en ? 'It will use ' : 'Va a usar '}${usa}.</p>
 <div class="cs-mplw-l">${L.map(t => { const b = t.base || {}; return `<button type="button" class="cs-tpl" data-cs="mplwiz" data-id="${t.id}"><b>${h(t.nombre)}</b><span>${b.partido ? (en ? 'Original: ' : 'Original: ') + h(b.partido.L.n + ' vs ' + b.partido.V.n) : (en ? 'Original without match' : 'Original sin partido')}</span><small>${b.formato || '9:16'} · ${mmss0((b.escenas || []).reduce((a, e) => a + (+e.dur || 0), 0))} · ${(b.escenas || []).length} ${en ? 'scenes' : 'escenas'}</small></button>`; }).join('')}</div></details>`; }
{ const base = vNuevo; vNuevo = function () { const html = base(); const extra = mplWizSec(); if (!extra || typeof html !== 'string') return html; const i = html.indexOf('</details></section>'); return i < 0 ? html : html.slice(0, i + 10) + extra + html.slice(i + 10); }; VISTAS.nuevo = vNuevo; }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="mplwiz"]'); if (!b || !b.closest('.cs')) return; mplUsar(b.dataset.id, mplWizVal()); });
{ const st = document.createElement('style'); st.textContent = `.cs .cs-mplw-l{display:grid;grid-template-columns:1fr;gap:8px;margin-top:8px}@media(min-width:700px){.cs .cs-mplw-l{grid-template-columns:repeat(2,minmax(0,1fr))}}.cs .cs-mplw .cs-tpl{min-width:0;min-height:44px}.cs .cs-mplw .cs-tpl b,.cs .cs-mplw .cs-tpl span{overflow-wrap:anywhere}`; document.head.appendChild(st); }
/* fin NOC-1208b */
/* NOC-1209 · Datos nuevos del partido (9-dic-2026, mejora de cada 3 h; backlog punto 45 «Actualizar contenidos cuando cambian los datos»).
   Si el proyecto usa un partido real y la base de datos ya tiene datos más nuevos (por ejemplo, era una previa y el partido terminó, o cambió la forma reciente),
   el editor lo avisa en el panel Partido y ofrece «Actualizar datos». Los gráficos pasan a los datos nuevos; el guion y los textos escritos a mano NO se tocan (se avisa).
   Se puede deshacer con Deshacer. Nunca se actualiza solo. */
function pdHuella(d) { if (!d) return ''; return JSON.stringify([d.jugado, d.gl, d.gv, (d.metricas || []).map(m => [m.k, m.l, m.v])]); }
function pdNuevo(p) { const d = p && p.partido; if (!d || d.fuente !== 'real' || d.id == null) return null; const m = S.byId.get(+d.id) || S.byId.get(d.id); if (!m) return null;
 let n; try { n = datosPartido(m); } catch (e) { return null; } return pdHuella(n) !== pdHuella(d) ? n : null; }
function pdAviso(p, n) { const en = enLang(), d = p.partido; const fin = !d.jugado && n.jugado;
 const qu = fin ? (en ? `The match is over: ${n.gl} - ${n.gv}.` : `El partido ya terminó: ${n.gl} - ${n.gv}.`) : (d.jugado && (d.gl !== n.gl || d.gv !== n.gv)) ? (en ? `The score changed to ${n.gl} - ${n.gv}.` : `El resultado cambió a ${n.gl} - ${n.gv}.`) : (en ? 'The figures of this match were updated.' : 'Se actualizaron las cifras de este partido.');
 return `<div class="cs-alert warn cs-pdn" role="status"><b>${en ? 'New data for this match' : 'Hay datos nuevos de este partido'}</b><span>${qu} ${en ? 'Charts can use them; your script and hand-written texts are not changed.' : 'Los gráficos pueden usarlos; tu guion y los textos que escribiste no se cambian.'}</span><button type="button" class="cs-btn sm pri" data-cs="pdact">${en ? 'Update data' : 'Actualizar datos'}</button></div>`; }
{ const base = pintarEditor; pintarEditor = function () { base.apply(this, arguments); const p = proy(), box = $q('#cs-p-partido'); if (!p || !box || box.querySelector('.cs-pdn')) return; const n = pdNuevo(p); if (!n) return; const h3 = box.querySelector('h3'); if (h3) h3.insertAdjacentHTML('afterend', pdAviso(p, n)); }; }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="pdact"]'); if (!b || !b.closest('.cs')) return; const p = proy(); if (!p) return; const n = pdNuevo(p); if (!n) { pintarEditor(); return; } const en = enLang();
 commit(p); p.partido = n; const ks = (n.metricas || []).map(m => m.k); p.escenas.forEach(e => { if (e.tipo === 'datos' && Array.isArray(e.metricas)) { const q = e.metricas.filter(k => ks.includes(k)); e.metricas = q.length ? q : null; } });
 guardar(); pintarEditor(); aviso(en ? 'Data updated. Check the figures you wrote by hand in the script and texts.' : 'Datos actualizados. Revisá las cifras que escribiste a mano en el guion y los textos.'); });
{ const st = document.createElement('style'); st.textContent = `.cs .cs-pdn{display:flex;flex-direction:column;gap:6px;align-items:flex-start;margin:6px 0 10px;min-width:0}.cs .cs-pdn span{overflow-wrap:anywhere}.cs .cs-pdn .cs-btn{min-height:44px;max-width:100%;white-space:normal}`; document.head.appendChild(st); }
/* fin NOC-1209 */
/* NOC-1209b · Buscar partidos por fecha, país, liga y jugador (9-dic-2026, mejora nocturna; backlog punto 10 «Búsqueda por país, fecha y jugador»).
   En el selector de partidos (#creator-nuevo, #creator-partidos y donde se use selector()):
   · Filtro «Fecha»: hoy, ayer, últimos 7 días, próximos 7 días o un día puntual (hora local). Con fecha elegida se muestran jugados y próximos juntos.
   · El buscador entiende equipo, liga o país, sin importar tildes ni mayúsculas («atletico», «inglaterra», «brasil»).
   · Si no hay equipo, liga ni país con ese texto, busca un jugador en data/scouting_jugadores.json (Wikidata, CC0) y muestra los partidos de su club actual.
     Solo se usa el club cuando el nombre coincide sin dudas con un equipo de la base; se avisa que el club puede estar desactualizado. Sin fotos. */
const BP_PAIS = {'gb-eng': ['Inglaterra', 'England'], es: ['España', 'Spain'], it: ['Italia', 'Italy'], de: ['Alemania', 'Germany'], fr: ['Francia', 'France'], br: ['Brasil', 'Brazil'], nl: ['Países Bajos Holanda', 'Netherlands Holland'], pt: ['Portugal', 'Portugal'], eu: ['Europa', 'Europe']};
const bpN = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const BP_STOP = new Set('football club fc cf afc ac sc ssc as us fk sv tsg vfl vfb rc rcd cd ud sd ca se ec sl sporting clube de da do del la le the futbol calcio and fsv bc rb og hellas ss cr sk'.split(' '));
const bpTok = s => bpN(s).split(' ').filter(w => w && !BP_STOP.has(w));
const BP = {txt: new Map(), jug: null, cargando: false, err: false, eqTok: null};
function bpTxtEq(id) { let t = BP.txt.get(id); if (t == null) { const e = S.E[id] || {}; t = bpN([e.n, e.s, e.tla].join(' ')); BP.txt.set(id, t); } return t; }
function bpTxtComp(c) { const k = 'c:' + c; let t = BP.txt.get(k); if (t == null) { const x = S.CC[c] || {}; t = bpN([x.n, c, ...(BP_PAIS[x.pais] || [])].join(' ')); BP.txt.set(k, t); } return t; }
function bpRango(f) { const d = new Date(), y = d.getFullYear(), m = d.getMonth(), dd = d.getDate(), D = (a, b = 0) => new Date(y, m, dd + a, b).toISOString();
 switch (f.fe) { case 'hoy': return [D(0), D(1)]; case 'ayer': return [D(-1), D(0)]; case 'u7': return [D(-7), D(1)]; case 'p7': return [D(0), D(8)];
  case 'dia': { const q = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f.dia || ''); if (!q) return null; return [new Date(+q[1], q[2] - 1, +q[3]).toISOString(), new Date(+q[1], q[2] - 1, +q[3] + 1).toISOString()]; }
  default: return null; } }
function bpCargarJug() { if (BP.jug || BP.cargando || BP.err) return; BP.cargando = true;
 fetch('data/scouting_jugadores.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { BP.jug = (d && d.j) || []; BP.cargando = false; bpRefrescar(); }).catch(() => { BP.err = true; BP.cargando = false; bpRefrescar(); }); }
function bpEqDeClub(club) { const ct = bpTok(club); if (!ct.length) return null; const cs = new Set(ct);
 if (!BP.eqTok) BP.eqTok = Object.keys(S.E).map(id => [+id, bpTok(S.E[id].n)]);
 const r = BP.eqTok.filter(([, a]) => a.length && a.every(w => cs.has(w)) && ct.every(w => a.includes(w))); return r.length === 1 ? r[0][0] : null; }
function bpJugadores(q) { if (!BP.jug) { bpCargarJug(); return null; } const out = [];
 for (const j of BP.jug) { const n = bpN(j[1]); if (!n.split(' ').some(w => w.startsWith(q)) && !(q.includes(' ') && n.includes(q))) continue; const id = bpEqDeClub(j[7]); if (id != null) out.push({n: j[1], club: j[7], id}); if (out.length >= 6) break; }
 return out; }
function bpHayTexto(q) { return Object.keys(S.E).some(id => bpTxtEq(+id).includes(q)) || S.C.some(c => bpTxtComp(c.c).includes(q)); }
function bpRefrescar() { const L = $q('#cs-mlist'); if (L) L.innerHTML = buscarPartidos().map(filaPartido).join('') || `<p class="cs-sub">${enLang() ? 'No matches with these filters.' : 'No hay partidos con esos filtros.'}</p>`; }
buscarPartidos = function () { const f = UI.pf, q = bpN(f.eq), rg = bpRango(f), en = enLang();
 const base = x => (!f.comp || x.c === f.comp) && (!f.temp || String(x.t) === f.temp) && (rg ? x.f >= rg[0] && x.f < rg[1] : (f.est === 'jug' ? jugado(x) && x.gl != null : !jugado(x)));
 let L = S.P.filter(x => base(x) && (!q || bpTxtEq(x.l).includes(q) || bpTxtEq(x.v).includes(q) || bpTxtComp(x.c).includes(q))), hint = null;
 if (q.length >= 3 && !L.length && !bpHayTexto(q)) { const js = bpJugadores(q);
  if (js === null) hint = BP.err ? null : (en ? 'Searching players…' : 'Buscando jugadores…');
  else if (js.length) { const ids = new Set(js.map(j => j.id)); L = S.P.filter(x => base(x) && (ids.has(x.l) || ids.has(x.v)));
   hint = (en ? 'Player: ' : 'Jugador: ') + js.slice(0, 3).map(j => `${j.n} (${eqN(j.id)})`).join(', ') + (js.length > 3 ? '…' : '') + '. ' + (en ? 'Matches of the current club according to Wikidata (CC0); it may be out of date.' : 'Partidos del club actual según Wikidata (CC0); puede estar desactualizado.'); } }
 const fut = rg && rg[0] >= new Date(new Date().setHours(0, 0, 0, 0)).toISOString() && f.fe !== 'hoy';
 L = rg ? (f.fe === 'hoy' || f.fe === 'dia' || fut ? L.slice(0, 60) : L.slice(-60).reverse()) : f.est === 'jug' ? L.slice(-40).reverse() : L.slice(0, 40);
 return hint ? [{__bp: hint}, ...L] : L; };
{ const base = filaPartido; filaPartido = function (x) { return x && x.__bp ? `<p class="cs-nota cs-bphint" role="status">${h(x.__bp)}</p>` : base.apply(this, arguments); }; }
{ const base = selector; selector = function () { const f = UI.pf, en = enLang(), html = base.apply(this, arguments);
  const OP = [['', en ? 'Any date' : 'Cualquier fecha'], ['hoy', en ? 'Today' : 'Hoy'], ['ayer', en ? 'Yesterday' : 'Ayer'], ['u7', en ? 'Last 7 days' : 'Últimos 7 días'], ['p7', en ? 'Next 7 days' : 'Próximos 7 días'], ['dia', en ? 'Pick a day…' : 'Elegir un día…']];
  const extra = `<label>${en ? 'Date' : 'Fecha'}<select data-csf="fe">${OP.map(([v, t]) => `<option value="${v}" ${(f.fe || '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="cs-bpdia" ${f.fe === 'dia' ? '' : 'hidden'}>${en ? 'Day' : 'Día'}<input type="date" data-csf="dia" value="${h(f.dia || '')}"></label>`;
  let out = html.replace('placeholder="Buscar equipo"', `placeholder="${en ? 'Team, league, country or player' : 'Equipo, liga, país o jugador'}" aria-label="${en ? 'Search team, league, country or player' : 'Buscar equipo, liga, país o jugador'}"`).replace('<div class="cs-filt">', '<div class="cs-filt cs-bpf">').replace('<label>Equipo<input type="search"', `<label>${en ? 'Search' : 'Buscar'}<input type="search"`);
  const i = out.indexOf('</label></div>'); if (i > 0) out = out.slice(0, i + 8) + extra + out.slice(i + 8);
  if (f.fe) out = out.replace('<select data-csf="est">', `<select data-csf="est" disabled title="${en ? 'With a date, played and upcoming matches are shown together' : 'Con una fecha se muestran jugados y próximos juntos'}">`);
  return out; }; }
document.addEventListener('change', ev => { const t = ev.target; if (!t.closest || !t.closest('.cs') || t.dataset.csf !== 'fe') return; const box = t.closest('.cs-filt'); if (!box) return;
 const dia = box.querySelector('.cs-bpdia'), est = box.querySelector('[data-csf="est"]'); if (dia) dia.hidden = t.value !== 'dia'; if (est) est.disabled = !!t.value; if (t.value === 'dia' && dia) { const inp = dia.querySelector('input'); if (inp) inp.focus(); } });
{ const st = document.createElement('style'); st.textContent = `.cs .cs-filt.cs-bpf{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.cs .cs-bpf select,.cs .cs-bpf input{min-height:44px;min-width:0;max-width:100%}.cs .cs-bpf label[hidden]{display:none}.cs .cs-bpf select:disabled{opacity:.55}.cs .cs-bphint{margin:2px 0 4px;overflow-wrap:anywhere}@media(max-width:640px){.cs .cs-filt.cs-bpf{grid-template-columns:repeat(2,minmax(0,1fr))}.cs .cs-bpf label:has(input[type=search]){grid-column:1/-1}}@media(max-width:359px){.cs .cs-filt.cs-bpf{grid-template-columns:minmax(0,1fr)}}`; document.head.appendChild(st); }
/* fin NOC-1209b */
/* NOC-1209d · Datos nuevos también en Mis proyectos (9-dic-2026, mejora de cada 3 h; sigue a NOC-1209).
   Cada proyecto con un partido real que ya tiene datos más nuevos muestra «Hay datos nuevos de este partido» y un enlace para abrirlo:
   el editor ofrece «Actualizar datos» (no se actualiza solo). */
{ const base = vProyectos; vProyectos = function () { let html = base(); if (typeof html !== 'string') return html; const en = enLang();
  (ST.proyectos || []).forEach(p => { let n = null; try { n = pdNuevo(p); } catch (e) { n = null; } if (!n) return;
   const k = `<div class="cs-row"><button class="cs-btn sm pri" data-cs="abrir" data-id="${p.id}">`, i = html.indexOf(k); if (i < 0) return;
   const fin = !p.partido.jugado && n.jugado, tx = fin ? (en ? `New data: the match ended ${n.gl} - ${n.gv}.` : `Datos nuevos: el partido terminó ${n.gl} - ${n.gv}.`) : (en ? 'New data for this match.' : 'Hay datos nuevos de este partido.');
   html = html.slice(0, i) + `<small class="cs-pdn-l" role="status">${I('hist', 13)} ${tx} ${en ? 'Open it to update the charts.' : 'Abrilo para actualizar los gráficos.'}</small>` + html.slice(i); });
  return html; }; VISTAS.proyectos = vProyectos; }
{ const st = document.createElement('style'); st.textContent = `.cs .cs-pdn-l{display:flex;gap:6px;align-items:flex-start;color:#FBBF24;font-weight:600;overflow-wrap:anywhere;min-width:0}.cs .cs-pdn-l svg{flex:none;margin-top:2px}.cs .cs-ph .cs-h1+.cs-sub{margin-top:4px}`; document.head.appendChild(st); }
/* fin NOC-1209d */
/* NOC-1209c · Búsqueda por jugador con clubes de nombre traducido o largo (9-dic-2026, mejora de cada 3 h).
   Tabla de equivalencias revisada a mano: nombre del club en Wikidata (data/scouting_jugadores.json) → equipo de la base. Solo coincidencias exactas e inequívocas;
   los clubes que no están en la base (por ejemplo, los argentinos) siguen sin mostrarse, para no equivocar el club. */
const BP_ALIAS = {'Real Club Deportivo Espanyol de Barcelona': 80, 'Genoa Cricket & Football Club': 107, 'Real Club Deportivo de A Coruña': 560, 'Clube de Regatas do Flamengo': 1783, 'Sociedade Esportiva Palmeiras': 1769, 'Clube Atlético Paranaense': 1768, 'A.C. Milan': 98, 'Grêmio Foot-Ball Porto Alegrense': 1767, 'F. C. Bayern Múnich': 5, 'Società Sportiva Calcio Napoli': 113, 'OGC Niza': 522, 'Cruzeiro Esporte Clube': 1771, 'Leeds United Association Football Club': 341, 'Club de Regatas Vasco da Gama': 1780, 'Inter de Milán': 108, 'A.S. Roma': 100, 'Club Atlético Osasuna': 79, 'Sport Club Corinthians Paulista': 1779, 'Olympique de Lyon': 523, 'Atalanta Bergamasca Calcio': 102, 'Santos Futebol Clube': 6685, 'A.S. Monaco F.C.': 548, 'Botafogo de Futebol e Regatas': 1770, 'Clube Atlético Mineiro': 1766, 'São Paulo Futebol Clube': 1776, 'Sport Club Internacional': 6684, 'SC Friburgo': 17, 'Racing de Santander': 5335, 'Stade Rennais Football Club': 529, 'Olympique de Marsella': 516, 'Sunderland Association Football Club': 71, 'Società Sportiva Lazio': 110, 'Hull City Association Football Club': 322, 'Hamburgo S.V.': 7, 'F. C. Unión Berlín': 28, 'U.S. Lecce': 5890, 'Real Club Celta de Vigo': 558, 'Levante Unión Deportiva': 88, 'Everton F.C.': 62, 'F. C. Colonia': 1, 'Rayo Vallecano': 87, 'Association de la Jeunesse Auxerroise': 519, 'Lille Olympique Sporting Club': 521, 'Football Club Lorient-Bretagne Sud': 525, 'Le Havre Athletic Club Football Association': 533, 'Espérance Sportive Troyes Aube Champagne': 531, 'Red Bull Bragantino': 4286, 'Sport Club do Recife': 1778, 'SV Elversberg': 719, 'Racing Estrasburgo': 576, 'Esporte Clube Bahia': 1777, 'Esporte Clube Vitória': 1782, 'Unione Sportiva Sassuolo Calcio': 471, 'Fortaleza Esporte Clube': 3984, 'Venezia F.C.': 454, 'A.C. Monza': 5911, 'Esporte Clube Juventude': 4245, 'Criciúma Esporte Clube': 4243, 'Atlético Clube Goianiense': 3988};
{ const base = bpEqDeClub; bpEqDeClub = function (club) { const r = base(club); if (r != null) return r; const id = BP_ALIAS[String(club || '').trim()]; return id != null && S.E && S.E[id] ? id : null; }; }
/* fin NOC-1209c */
/* NOC-1209e · Modo «En vivo», paso 4: minuto y marcador escritos a mano en cada toma «Jugada» (9-dic-2026, mejora de cada 3 h; O-076).
   El creador escribe, por ejemplo, «34' · 1-0». Es texto suyo: no se calcula ni se completa solo. Se guarda en la toma (it.momento),
   se ve en la miniatura y el modo guiado lo usa en el título de la escena («Jugada · 34' · 1-0»). */
const MOM_MAX = 30;
{ const prev = cuerpoCap; cuerpoCap = () => { let html = prev(); if (CAP.modo !== 'video' || !CAP.vhechos?.length || CAP.est === 'grabando') return html; const en = enLang();
  CAP.vhechos.forEach((x, i) => { const it = ST.bib.find(b => b.id === x.id); if (it?.etiqueta === 'Jugada' && it.momento) { const pre = `data-i="${i}" aria-label="Borrar el video guardado ${i + 1}">✕</button>`; html = html.replace(pre + `<em class="cap-et">Jugada</em>`, pre + `<em class="cap-et cap-et-${i}">Jugada · ${h(it.momento)}</em>`); } });
  const x = CAP.vhechos[vSel()], it = x && ST.bib.find(b => b.id === x.id); if (!it || it.etiqueta !== 'Jugada') return html;
  const campo = `<label class="cs-lab cap-mom">${en ? 'Minute and score (optional, you write it)' : 'Minuto y marcador (opcional, lo escribís vos)'}<input type="text" id="cap-mom" maxlength="${MOM_MAX}" value="${h(it.momento || '')}" placeholder="${en ? "e.g. 34' · 1-0" : "Ej.: 34' · 1-0"}" autocomplete="off"></label>`;
  const k = html.lastIndexOf('<div class="cap-ctr">'); return k < 0 ? html + campo : html.slice(0, k) + campo + html.slice(k); }; }
document.addEventListener('input', ev => { if (ev.target.id !== 'cap-mom') return; const x = CAP.vhechos?.[vSel()], it = x && ST.bib.find(b => b.id === x.id); if (!it) return;
 const v = ev.target.value.replace(/\s+/g, ' ').trim().slice(0, MOM_MAX); it.momento = v || null; guardar();
 const em = document.querySelector(`#cs-cap .cap-et-${vSel()}`) || [...document.querySelectorAll('#cs-cap .cap-vt')][vSel()]?.querySelector('.cap-et'); if (em) { em.textContent = 'Jugada' + (v ? ' · ' + v : ''); em.classList.add('cap-et-' + vSel()); } });
{ const st = document.createElement('style'); st.textContent = `#cs-cap .cap-mom{display:flex;flex-direction:column;gap:4px;margin:8px 0;min-width:0;max-width:100%}#cs-cap .cap-mom input{min-height:44px;max-width:100%;box-sizing:border-box}#cs-cap .cap-et{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`; document.head.appendChild(st); }
/* fin NOC-1209e */
/* AIV-P1 · AI Video Engine, P1: video automático de 30 s desde un partido real (10-dic-2026, orden «AD Creator Studio — AI Video Engine»).
   Ruta #creator-auto (y #creator-auto-<id>). El creador elige un partido jugado y el estudio arma solo un video de 30 s exactos con datos reales
   (resultado, descanso, forma reciente y el hecho principal calculado de los datos) y lo exporta en MP4 cuando el navegador lo permite (si no, WebM).
   Sin IA paga, sin servidores: generación programática en el navegador. Sin encuestas ficticias ni opiniones inventadas. Queda como borrador editable. */
const AUTO_DUR = [5, 9, 8, 4, 4];
function autoPartidos() { const f = x => Date.parse(x.f) || 0; return S.P.filter(x => jugado(x) && x.gl != null).sort((a, b) => f(b) - f(a)).slice(0, 120); }
function autoProyecto(x) { const dp = datosPartido(x), L = dp.L.n, Vn = dp.V.n, F = hechosPP(x), en = enLang();
 const st = x.hl != null ? [x.gl - x.hl, x.gv - x.hv] : null, fl = resumenForma(x.l, x.f), fv = resumenForma(x.v, x.f), nf = Math.min(fl.n || 0, fv.n || 0);
 const clave = (F.M && F.M[0]) || (x.gl === x.gv ? `${L} y ${Vn} empataron ${x.gl} a ${x.gv}.` : `${x.gl > x.gv ? L : Vn} ganó ${Math.max(x.gl, x.gv)} a ${Math.min(x.gl, x.gv)}.`);
 const guion = [`[${L} ${x.gl} - ${x.gv} ${Vn}]\n${L} y ${Vn} terminaron ${x.gl} a ${x.gv} (${dp.comp}).`,
  `[Los números]\n${st ? `Al descanso iban ${x.hl} a ${x.hv}. En el segundo tiempo, ${L} hizo ${st[0]} y ${Vn} hizo ${st[1]}.` : 'No tenemos el resultado del descanso.'}`,
  `[Cómo llegaban]\n${nf ? `En sus últimos ${nf} partidos, ${L} sumó ${fl.pts} puntos y ${Vn} sumó ${fv.pts}.` : 'No hay partidos previos suficientes en la base.'}`,
  `[La clave]\n${clave}`, `[Cierre]\nDatos reales · cálculo AnalyticData.`].join('\n\n');
 const p = {id: uid(), nombre: `Auto 30 s: ${L} ${x.gl}-${x.gv} ${Vn}`, creado: new Date().toISOString(), actualizado: new Date().toISOString(), formato: '9:16', tono: 'periodistico', objetivo: 30, plantilla: 'resumen',
  partido: dp, guion, subt: true, narr: null, colA: '#4F8CFF', colB: '#F2C94C', borrador: {origen: 'auto30', creado: new Date().toISOString(), estado: en ? 'Automatic draft · review before publishing' : 'Borrador automático · revisalo antes de publicar'},
  escenas: [escena('portada'), escena('datos'), escena('racha'), escena('texto'), escena('cierre')]};
 p.escenas[1].metricas = ['res', 'ht', 'st2'].filter(k => dp.metricas.some(m => m.k === k)); if (!p.escenas[1].metricas.length) p.escenas[1].metricas = null;
 repartirGuion(p, true); p.escenas.forEach((e, i) => { e.dur = AUTO_DUR[i]; }); p.escenas[3].titulo = 'La clave'; p.escenas[4].titulo = 'Cierre';
 return p; }
function vAuto() { const en = enLang(), L = autoPartidos(), id = +(location.hash.match(/creator-auto-(\d+)/) || [])[1] || (L[0] && L[0].id);
 const op = x => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${h(eqN(x.l) + ' ' + x.gl + '-' + x.gv + ' ' + eqN(x.v))} · ${fecha(x.f)}</option>`, mp4 = tipoVideo().startsWith('video/mp4');
 return marco('auto', `<h1 class="cs-h1">${en ? 'Automatic 30-second video' : 'Video automático de 30 segundos'}</h1>
 <p class="cs-sub">${en ? 'Pick a finished match. The studio writes the script, builds 5 scenes with real data and exports the video by itself. Then you can edit it like any project.' : 'Elegí un partido terminado. El estudio escribe el guion, arma 5 escenas con datos reales y exporta el video solo. Después lo podés editar como cualquier proyecto.'}</p>
 <section class="cs-box cs-auto">${L.length ? `<label class="cs-lab">${en ? 'Match' : 'Partido'}<select id="cs-auto-sel">${L.map(op).join('')}</select></label>
  <ul class="cs-auto-l"><li>${en ? 'Cover with the score' : 'Portada con el resultado'} · 5 s</li><li>${en ? 'Score, half-time and second half' : 'Resultado, descanso y segundo tiempo'} · 9 s</li><li>${en ? 'Recent form' : 'Cómo llegaban'} · 8 s</li><li>${en ? 'Key fact, calculated from the data' : 'La clave, calculada de los datos'} · 4 s</li><li>${en ? 'Closing with the source' : 'Cierre con la fuente'} · 4 s</li></ul>
  <p class="cs-nota">${mp4 ? (/avc1/.test(tipoVideo()) ? (en ? 'This browser exports MP4 (H.264), ready for WhatsApp, iPhone and social networks.' : 'Este navegador exporta MP4 (H.264), listo para WhatsApp, iPhone y redes.') : (en ? 'This browser exports MP4 with the VP9 codec: it plays on Android and computers; for iPhone or WhatsApp, export from Safari.' : 'Este navegador exporta MP4 con códec VP9: se ve en Android y computadoras; para iPhone o WhatsApp, exportá desde Safari.')) : (en ? 'This browser exports WebM (MP4 is not available here). Safari and recent Chrome export MP4.' : 'Este navegador exporta WebM (acá no hay MP4). Safari y Chrome recientes exportan MP4.')} ${en ? 'Vertical 9:16, 720p, with subtitles. No narration yet (next stage).' : 'Vertical 9:16, 720p, con subtítulos. Sin narración por ahora (siguiente etapa).'}</p>
  <button type="button" class="cs-btn pri big" data-cs="autogo">${I('film', 16)} ${en ? 'Create and export' : 'Crear y exportar'}</button>`
  : `<p class="cs-nota">${en ? 'There are no finished matches in the database yet.' : 'Todavía no hay partidos terminados en la base.'}</p>`}</section>`); }
VISTAS.auto = vAuto;
function autoCrear(id, exportarYa) { const x = S.byId.get(+id); if (!x) return null; const p = autoProyecto(x); ST.proyectos.unshift(p); ST.actual = p.id; guardarVersion(p, 'Borrador automático de 30 s'); guardarYa(); UI.autoExp = !!exportarYa; irEditor(); return p; }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="autogo"]'); if (!b || !b.closest('.cs')) return; const s = $q('#cs-auto-sel'); if (s) autoCrear(s.value, true); });
{ const base = pintarEditor; pintarEditor = function () { base.apply(this, arguments); if (!UI.autoExp) return; UI.autoExp = false;
  setTimeout(() => { const e = document.querySelector('[data-cs="exportar"]'); if (!e) return; e.click(); setTimeout(() => { const g = document.querySelector('[data-cs="grabar"]'); if (g && !g.disabled) g.click(); }, 400); }, 300); }; }
{ const base = vInicio; vInicio = function () { const html = base(); if (typeof html !== 'string') return html; const en = enLang();
  const card = `<a class="cs-box cs-auto-cta" href="#creator-auto">${I('film', 20)}<span><b>${en ? 'Automatic 30-second video' : 'Video automático de 30 s'}</b><small>${en ? 'Pick a match: script, scenes and export, done by the studio.' : 'Elegí un partido: guion, escenas y exportación los hace el estudio.'}</small></span></a>`;
  const i = html.indexOf('</h1>'); return i < 0 ? html : html.slice(0, i + 5) + card + html.slice(i + 5); }; VISTAS.herramientas = vInicio; }
{ const st = document.createElement('style'); st.textContent = `.cs .cs-auto select{width:100%;max-width:100%;min-height:44px}.cs .cs-auto-l{margin:10px 0;padding-left:18px;display:grid;gap:4px}.cs .cs-auto .cs-btn{max-width:100%;white-space:normal}
.cs .cs-auto-cta{display:flex;gap:10px;align-items:center;text-decoration:none;color:inherit;margin:8px 0;min-width:0;border-color:#22D3EE}.cs .cs-auto-cta span{display:flex;flex-direction:column;min-width:0}.cs .cs-auto-cta small{opacity:.85;overflow-wrap:anywhere}`; document.head.appendChild(st); }
/* fin AIV-P1 */
/* AIV-RA · AD Render Assurance v0 (12-dic-2026, informe 007 de FAVIO): cada exportación se revisa por dentro, no alcanza con que exista el archivo.
   Lee el contenedor (MP4: cajas «hdlr» vide/soun; WebM: CodecID V_/A_) y cuenta las pistas de video y de audio.
   Si el proyecto tiene narración activa y el archivo no trae audio, se marca como error y se avisa. Queda en la ficha de procedencia (pistas). */
async function exPistas(blob) { const N = 4 << 20, partes = blob.size <= 2 * N ? [blob] : [blob.slice(0, N), blob.slice(blob.size - N)]; let v = 0, a = 0; const cod = new Set();
 for (const pz of partes) { const u = new Uint8Array(await pz.arrayBuffer());
  for (let i = 0; i + 16 < u.length; i++) {
   if (u[i] === 0x68 && u[i + 1] === 0x64 && u[i + 2] === 0x6c && u[i + 3] === 0x72) { const t = String.fromCharCode(u[i + 12], u[i + 13], u[i + 14], u[i + 15]); if (t === 'vide') v++; else if (t === 'soun') a++; }
   else if ((u[i] === 0x56 || u[i] === 0x41) && u[i + 1] === 0x5f) { const s = String.fromCharCode(...u.subarray(i, i + 16)); const m = /^(V_(VP8|VP9|AV1|MPEG4\/ISO\/AVC)|A_(OPUS|VORBIS|AAC))/.exec(s); if (m && u[i - 2] === 0x86) { cod.add(m[1]); if (m[1][0] === 'V') v++; else a++; } } } }
 return {video: v > 0, audio: a > 0, codecs: [...cod]}; }
{ const base = exVerificar; exVerificar = async function (tot, st) { await base.apply(this, arguments); const pr = proy(), en = enLang(), L = [], err = [];
  const espera = !!(pr && pr.narr && !pr.narr.mute);
  for (const v of UI.videos || []) { let r = null; try { r = await exPistas(v.blob); } catch (e) { r = null; }
   if (!r) { L.push(`${v.f}: ${en ? 'tracks could not be checked in this browser' : 'no se pudieron revisar las pistas en este navegador'}`); continue; }
   const tx = `${v.f}: ${en ? 'video' : 'video'} ${r.video ? '✓' : '✗'} · audio ${r.audio ? '✓' : (espera ? '✗' : (en ? 'none (no narration)' : 'sin pista (el proyecto no tiene narración)'))}`;
   L.push(tx); if (!r.video) err.push(`${v.f}: ${en ? 'the file has no video track' : 'el archivo no tiene pista de video'}`); if (espera && !r.audio) err.push(`${v.f}: ${en ? 'your narration did not reach the file (no audio track)' : 'tu narración no llegó al archivo (no tiene pista de audio)'}`);
   const ex = pr?.exportes?.find(x => x.archivo === v.fname); if (ex) ex.pistas = {video: r.video, audio: r.audio, audio_esperado: espera, codecs: r.codecs}; }
  if (pr) guardarYa(); const box = $q('#cs-expst .ex-ver') || $q('.ex-ver'); if (!box) return; box.querySelector('.ex-ra')?.remove();
  const d = document.createElement('div'); d.className = 'ex-ra'; d.innerHTML = `<p class="cs-nota"><b>${en ? 'Content check' : 'Control del contenido'}</b><br>${L.map(h).join('<br>')}</p>${err.length ? `<p class="cs-alert err" role="alert">${err.map(h).join('<br>')} ${en ? 'Export again; if it repeats, tell us which device you used.' : 'Exportá de nuevo; si se repite, avisanos con qué dispositivo.'}</p>` : ''}`;
  box.prepend(d); }; }
window.__csPistas = exPistas;
/* fin AIV-RA */
/* AIV-P1b · Orden Creator Studio 3.0, P1: MP4 de 30 s a partir de instrucciones escritas (12-dic-2026).
   En #creator-auto se suma «Describí tu video» (escrito o dictado). Con texto, el pedido se interpreta con las mismas reglas de Nuevo proyecto
   (nuevoDesdePedido, sin IA paga), se ajusta a 30 s exactos y se exporta solo. Sin texto, sigue el video automático de datos (AIV-P1).
   También se puede elegir «Sin partido» para un tema general. No inventa cifras ni opiniones: lo que falta queda marcado para completar. */
function autoAjustar(p, obj) { const E = p.escenas; if (!E.length) return; let t = E.reduce((a, e) => a + e.dur, 0); const k = obj / (t || 1);
 E.forEach(e => { e.dur = Math.max(2, Math.round(e.dur * k * 2) / 2); }); t = E.reduce((a, e) => a + e.dur, 0); let i = E.length - 1, d = +(obj - t).toFixed(2);
 while (Math.abs(d) >= .5 && i >= 0) { const nv = Math.max(2, E[i].dur + d); d = +(d - (nv - E[i].dur)).toFixed(2); E[i].dur = nv; i--; } }
{ const base = vAuto; vAuto = function () { let html = base(); if (typeof html !== 'string') return html; const en = enLang(), pd = UI.autoPed || '';
  const sel = html.indexOf('<select id="cs-auto-sel">'); if (sel >= 0) html = html.slice(0, sel + 25) + `<option value="0">${en ? 'No match (general topic)' : 'Sin partido (tema general)'}</option>` + html.slice(sel + 25);
  const campo = `<label class="cs-lab">${en ? 'Describe your video (optional)' : 'Describí tu video (opcional)'}<textarea id="cs-auto-ped" rows="3" maxlength="1200" placeholder="${en ? 'E.g.: Why the away team won: the score, how they arrived and my conclusion.' : 'Ej.: Por qué ganó el visitante: el resultado, cómo llegaban y mi conclusión.'}">${h(pd)}</textarea></label>
  <div class="cs-row"><button type="button" class="cs-btn sm" data-cs="dictar" data-dt="#cs-auto-ped" ${typeof DIC !== 'undefined' && DIC.ns ? '' : 'hidden'}>${I('mic', 15)} ${en ? 'Dictate' : 'Dictar'}</button></div>
  <p class="cs-nota">${en ? 'With a description, the studio follows it (rules, no paid AI) and adjusts it to 30 s. Without one, it makes the data video below.' : 'Con descripción, el estudio la sigue (reglas, sin IA paga) y la ajusta a 30 s. Sin descripción, arma el video de datos de abajo.'}</p>`;
  const k = html.indexOf('<ul class="cs-auto-l">'); return k < 0 ? html : html.slice(0, k) + campo + html.slice(k); }; VISTAS.auto = vAuto; }
document.addEventListener('input', ev => { if (ev.target.id === 'cs-auto-ped') UI.autoPed = ev.target.value; });
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="autogo"]'); if (!b || !b.closest('.cs')) return; const ped = ($q('#cs-auto-ped')?.value || '').trim(), v = +($q('#cs-auto-sel')?.value || 0);
 if (!ped && v) return; /* sin texto: lo resuelve AIV-P1 */ ev.stopImmediatePropagation(); const en = enLang();
 if (!ped) { aviso(en ? 'Describe your video or choose a match.' : 'Describí tu video o elegí un partido.'); $q('#cs-auto-ped')?.focus(); return; }
 const p = nuevoDesdePedido({pedido: ped, partido: v || 0, dur: 30, formato: '9:16', tono: 'periodistico', nombre: ''}); autoPropias(p, ped); const quit = autoSinVacias(p); autoAjustar(p, 30); p.subt = true;
 p.borrador = {origen: 'auto30-pedido', creado: new Date().toISOString(), estado: en ? 'Automatic draft from your description · review before publishing' : 'Borrador automático desde tu descripción · revisalo antes de publicar'};
 guardarVersion(p, 'Borrador automático de 30 s desde tu descripción'); guardarYa(); UI.autoPed = ''; UI.autoExp = true; irEditor();
 if (quit.length) setTimeout(() => aviso(en ? `Left out because it is empty: ${quit.join(', ')}. Write it in the editor and export again.` : `Quedó afuera porque está vacía: ${quit.join(', ')}. Escribila en el editor y volvé a exportar.`), 1500); }, true);
/* Sin partido, las reglas no tienen datos que contar: se usan las frases del propio creador (sus palabras, sin cambiarles el sentido) en las escenas vacías.
   Las escenas de opinión quedan vacías para que las complete él. */
function autoPropias(p, ped) { const F = String(ped).split(/(?<=[.!?;:])\s+|\n+/).map(x => x.replace(/[:;]$/, '.').trim()).filter(x => x.length > 2); if (!F.length) return; let i = 0;
 if (!p.partido) { p.escenas = p.escenas.map(e => { if (e.tipo !== 'datos' && e.tipo !== 'racha') return e; const n = escena('texto'); n.titulo = e.titulo; n.tituloAuto = e.tituloAuto; n.dur = e.dur; return n; });
  const pt = p.escenas.find(e => e.tipo === 'portada'); if (pt) { pt.titulo = F[0].slice(0, 70); pt.tituloAuto = false; pt.texto = ''; i = 1; } }
 p.escenas.forEach(e => { if (e.tipo === 'texto' && !e.opinion && !(e.texto || '').trim() && i < F.length) { e.texto = F[i++]; e.deCreador = true; } }); }
/* Nada de textos de relleno en un video exportado solo: la portada usa la pregunta del pedido y las escenas que quedaron vacías (por ejemplo, «Mi conclusión»,
   que es opinión del creador y no se inventa) salen del video automático y se avisa. Quedan anotadas en p.pendientes para sumarlas después. */
function autoSinVacias(p) { const pt = p.escenas.find(e => e.tipo === 'portada'); if (pt && /^(Pregunta|Question)$/i.test(pt.titulo || '') && (pt.texto || '').trim()) { pt.titulo = pt.texto.trim().slice(0, 70); pt.texto = ''; pt.tituloAuto = false; }
 const fuera = p.escenas.filter(e => (e.tipo === 'texto') && !(e.texto || '').trim()); if (!fuera.length) return [];
 p.pendientes = fuera.map(e => ({titulo: e.titulo, tipo: e.tipo, opinion: !!e.opinion})); p.escenas = p.escenas.filter(e => !fuera.includes(e)); return fuera.map(e => `«${e.titulo}»`); }
/* fin AIV-P1b */
/* AIV-P2a · Tu voz en el video automático (12-dic-2026, orden 3.0 P2). Voz REAL del creador, grabada o subida: no hay voz sintética hasta que FAVIO la autorice.
   Se graba en la misma página (hasta 30 s) o se sube un audio. Al crear, la voz entra como narración del proyecto (misma ruta que «Importar narración»),
   y recién entonces se exporta: Render Assurance avisa si el archivo final no trae audio. */
const AVZ = {rec: null, chunks: [], t0: 0, tm: 0, msg: ''};
function avzHtml() { const en = enLang(), f = UI.autoVoz, grab = !!AVZ.rec, ok = puedeCapturar();
 return `<div class="cs-avz" id="cs-avz"><span class="cs-lab">${en ? 'Your voice (optional)' : 'Tu voz (opcional)'}</span>
 <p class="cs-nota">${en ? 'Read your description out loud or say what you want. Up to 30 s. It is your own voice: nothing is synthesized.' : 'Leé tu descripción en voz alta o decí lo que quieras. Hasta 30 s. Es tu voz real: no se genera ninguna voz.'}</p>
 <div class="cs-row">${ok ? `<button type="button" class="cs-btn sm ${grab ? 'rec' : ''}" data-cs="avzrec">${I('mic', 15)} ${grab ? (en ? 'Stop' : 'Detener') : (en ? 'Record my voice' : 'Grabar mi voz')}</button>` : ''}
 <label class="cs-btn sm">${en ? 'Upload audio' : 'Subir audio'}<input type="file" id="cs-avz-f" accept="audio/*" hidden></label>
 ${f && !grab ? `<button type="button" class="cs-btn sm" data-cs="avzdel">${en ? 'Remove voice' : 'Quitar voz'}</button>` : ''}</div>
 <p class="cs-nota" id="cs-avz-m" role="status">${grab ? (en ? 'Recording… ' : 'Grabando… ') + Math.floor((Date.now() - AVZ.t0) / 1000) + ' s / 30 s' : f ? (en ? 'Voice ready: ' : 'Voz lista: ') + h(f.name) + ' · ' + (f.size / 1024).toFixed(0) + ' KB' : h(AVZ.msg)}</p>
 ${f && !grab ? `<audio controls src="${UI.autoVozUrl}" class="cs-avz-a"></audio>` : ''}</div>`; }
function avzPintar() { const el = $q('#cs-avz'); if (el) el.outerHTML = avzHtml(); }
function avzSet(file) { if (UI.autoVozUrl) URL.revokeObjectURL(UI.autoVozUrl); UI.autoVoz = file; UI.autoVozUrl = file ? URL.createObjectURL(file) : ''; avzPintar(); }
async function avzGrabar() { const en = enLang();
 if (AVZ.rec) { try { AVZ.rec.stop(); } catch (e) {} return; }
 let st; try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); } catch (e) { AVZ.msg = en ? 'Microphone not allowed. You can upload an audio file instead.' : 'No se pudo usar el micrófono. Podés subir un audio.'; avzPintar(); return; }
 const tipo = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
 let r; try { r = new MediaRecorder(st, tipo ? {mimeType: tipo} : undefined); } catch (e) { st.getTracks().forEach(t => t.stop()); AVZ.msg = en ? 'This browser cannot record audio here.' : 'Este navegador no puede grabar audio acá.'; avzPintar(); return; }
 AVZ.chunks = []; r.ondataavailable = ev => { if (ev.data?.size) AVZ.chunks.push(ev.data); };
 r.onstop = () => { clearInterval(AVZ.tm); st.getTracks().forEach(t => t.stop()); AVZ.rec = null; const ty = (r.mimeType || tipo || 'audio/webm').split(';')[0], b = new Blob(AVZ.chunks, {type: ty});
  if (b.size < 1000) { AVZ.msg = en ? 'Nothing was recorded. Try again.' : 'No se grabó nada. Probá de nuevo.'; avzPintar(); return; }
  avzSet(new File([b], 'mi-voz.' + (/mp4/.test(ty) ? 'm4a' : 'webm'), {type: ty})); };
 AVZ.rec = r; AVZ.t0 = Date.now(); r.start(500); avzPintar();
 AVZ.tm = setInterval(() => { const m = $q('#cs-avz-m'); const s = (Date.now() - AVZ.t0) / 1000; if (m && AVZ.rec) m.textContent = (en ? 'Recording… ' : 'Grabando… ') + Math.floor(s) + ' s / 30 s'; if (s >= 30 && AVZ.rec) { try { AVZ.rec.stop(); } catch (e) {} } }, 250); }
{ const base = vAuto; vAuto = function () { const html = base(); if (typeof html !== 'string') return html; const en = enLang();
  let out = html.replace(en ? 'No narration yet (next stage).' : 'Sin narración por ahora (siguiente etapa).', en ? 'With your voice if you record or upload it.' : 'Con tu voz si la grabás o la subís.');
  const k = out.indexOf('<button type="button" class="cs-btn pri big" data-cs="autogo"'); return k < 0 ? out : out.slice(0, k) + avzHtml() + out.slice(k); }; VISTAS.auto = vAuto; }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="avzrec"],[data-cs="avzdel"]'); if (!b || !b.closest('.cs')) return;
 if (b.dataset.cs === 'avzrec') avzGrabar(); else { AVZ.msg = ''; avzSet(null); } });
document.addEventListener('change', ev => { if (ev.target.id !== 'cs-avz-f') return; const f = ev.target.files?.[0]; if (!f) return; const en = enLang();
 if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|wav|ogg|oga|aac|webm|flac)$/i.test(f.name)) { AVZ.msg = en ? 'That file is not audio.' : 'Ese archivo no es de audio.'; avzPintar(); return; }
 if (f.size > 60 * 1048576) { AVZ.msg = en ? 'The audio is over 60 MB.' : 'El audio pesa más de 60 MB.'; avzPintar(); return; } AVZ.msg = ''; avzSet(f); });
{ const base = irEditor; irEditor = function () { const f = UI.autoVoz; if (!f || !UI.autoExp) return base.apply(this, arguments);
  UI.autoExp = false; UI.autoVoz = null; base.apply(this, arguments); const en = enLang();
  setTimeout(async () => { const p = ST.proyectos.find(x => x.id === ST.actual); if (!p) return; try { await importarAudio(p, f); } catch (e) {}
   if (p.narr) { if (p.narr.dur > 30.5) aviso(en ? 'Your voice lasts more than 30 s: the video keeps the first 30 s.' : 'Tu voz dura más de 30 s: el video usa los primeros 30 s.'); UI.autoExp = true; pintarEditor(); }
   else aviso(en ? 'Your voice could not be read, so the video was not exported. Import it in the editor (Narration) and export.' : 'No se pudo leer tu voz y por eso no se exportó. Importala en el editor (Narración) y exportá.'); }, 350); }; }
{ const st = document.createElement('style'); st.textContent = `.cs .cs-avz{margin:12px 0;display:grid;gap:6px;min-width:0}.cs .cs-avz .cs-row{flex-wrap:wrap}.cs .cs-avz-a{width:100%;max-width:100%}.cs .cs-avz label.cs-btn{cursor:pointer}`; document.head.appendChild(st); }
/* fin AIV-P2a */
/* AIV-S8 · Tipo de video deportivo en el video automático (12-dic-2026, Evolución Integral V3.0 §8). Mismo motor, otro guion.
   Solo con datos que hay en la base (resultado, descanso, forma previa). Si al partido le falta el dato que el tipo necesita, se avisa y se usa el resumen. Sin inventar cifras. */
const AUTO_TIPOS = [['resumen', 'Resumen del partido', 'Match summary'], ['tiempos', 'Cómo se dio el resultado (primer y segundo tiempo)', 'How the result happened (first and second half)'], ['comparacion', 'Cómo llegaba cada equipo', 'How each team came in']];
function autoNum(v) { const s = (+v).toFixed(1); return enLang() ? s : s.replace('.', ','); }
function autoTipoOk(x, t) { if (t === 'tiempos') return x.hl != null; if (t === 'comparacion') { const a = resumenForma(x.l, x.f), b = resumenForma(x.v, x.f); return !!(a.n && b.n); } return true; }
function autoEscenasTxt(t, en) { const L = {resumen: [['Portada con el resultado', 'Cover with the score', 5], ['Resultado, descanso y segundo tiempo', 'Score, half-time and second half', 9], ['Cómo llegaban', 'Recent form', 8], ['La clave, calculada de los datos', 'Key fact, calculated from the data', 4], ['Cierre con la fuente', 'Closing with the source', 4]],
  tiempos: [['Portada con el resultado', 'Cover with the score', 5], ['Primer tiempo', 'First half', 8], ['Segundo tiempo', 'Second half', 8], ['La clave del resultado', 'Key to the result', 5], ['Cierre con la fuente', 'Closing with the source', 4]],
  comparacion: [['Portada: cómo llegaban', 'Cover: how they came in', 5], ['Goles a favor y en contra', 'Goals for and against', 8], ['Racha de resultados', 'Results streak', 8], ['Y el partido terminó…', 'And the match ended…', 5], ['Cierre con la fuente', 'Closing with the source', 4]]}[t] || [];
 return L.map(r => `<li>${en ? r[1] : r[0]} · ${r[2]} s</li>`).join(''); }
{ const base = autoProyecto; autoProyecto = function (x) { const t = UI.autoTipo || 'resumen'; if (t === 'resumen' || !autoTipoOk(x, t)) return base.apply(this, arguments);
  const p = base.apply(this, arguments), dp = p.partido, L = dp.L.n, Vn = dp.V.n, F = hechosPP(x), fin = `${L} ${x.gl} - ${x.gv} ${Vn}`; let G, E, D, met;
  if (t === 'tiempos') { const st = F.st, clave = F.M[0] || `Terminó ${x.gl} a ${x.gv}.`;
   G = [`[${fin}]\n${L} y ${Vn} terminaron ${x.gl} a ${x.gv} (${dp.comp}). Así se dio el resultado.`, `[Primer tiempo]\nAl descanso iban ${x.hl} a ${x.hv}.`, `[Segundo tiempo]\nEn el segundo tiempo, ${L} hizo ${st[0]} y ${Vn} hizo ${st[1]}.`, `[La clave]\n${clave}`, `[Cierre]\nDatos reales · cálculo AnalyticData.`];
   E = ['portada', 'datos', 'datos', 'texto', 'cierre']; D = [5, 8, 8, 5, 4]; met = [null, ['ht'], ['st2'], null, null]; }
  else { const n = Math.min(F.fl.n, F.fv.n), forma = F.M.find(m => /^Forma previa/.test(m)) || '';
   G = [`[${L} y ${Vn}: cómo llegaban]\nAsí venían ${L} y ${Vn} antes de jugar, en sus últimos ${n} partidos.`, `[Goles]\n${L} hacía ${autoNum(F.fl.gf)} goles por partido y recibía ${autoNum(F.fl.gc)}. ${Vn} hacía ${autoNum(F.fv.gf)} y recibía ${autoNum(F.fv.gc)}.`, `[Racha]\n${L} sumó ${F.fl.pts} puntos y ${Vn} sumó ${F.fv.pts}.`, `[Y terminó ${x.gl} a ${x.gv}]\n${forma.replace(/^Forma previa \(últimos \d+\): [^.]*\.\s*/, '') || `Terminó ${x.gl} a ${x.gv}.`}`, `[Cierre]\nDatos reales · cálculo AnalyticData.`];
   E = ['portada', 'datos', 'racha', 'texto', 'cierre']; D = [5, 8, 8, 5, 4]; met = [null, ['gf5', 'gc5'], null, null, null]; }
  p.guion = G.join('\n\n'); p.escenas = E.map(k => escena(k)); p.plantilla = 'resumen';
  p.escenas.forEach((e, i) => { if (met[i]) { e.metricas = met[i].filter(k => dp.metricas.some(m => m.k === k)); if (!e.metricas.length) e.metricas = null; } });
  repartirGuion(p, true); p.escenas.forEach((e, i) => { e.dur = D[i]; }); p.nombre = `Auto 30 s · ${AUTO_TIPOS.find(r => r[0] === t)[1].split(' (')[0]}: ${fin}`; p.borrador.tipo = t; return p; }; }
{ const base = vAuto; vAuto = function () { const html = base(); if (typeof html !== 'string') return html; const en = enLang(), t = UI.autoTipo || 'resumen';
  const sel = `<label class="cs-lab">${en ? 'Type of video' : 'Tipo de video'}<select id="cs-auto-tipo">${AUTO_TIPOS.map(r => `<option value="${r[0]}" ${r[0] === t ? 'selected' : ''}>${en ? r[2] : r[1]}</option>`).join('')}</select></label><p class="cs-nota" id="cs-auto-tn" role="status"></p>`;
  let out = html.replace(/<ul class="cs-auto-l">[\s\S]*?<\/ul>/, `<ul class="cs-auto-l">${autoEscenasTxt(t, en)}</ul>`);
  const k = out.indexOf('<ul class="cs-auto-l">'); return k < 0 ? out : out.slice(0, k) + sel + out.slice(k); }; VISTAS.auto = vAuto; }
function autoTipoAviso() { const n = $q('#cs-auto-tn'); if (!n) return; const t = UI.autoTipo || 'resumen', x = S.byId.get(+($q('#cs-auto-sel')?.value || 0)), en = enLang();
 n.textContent = x && !autoTipoOk(x, t) ? (en ? 'This match lacks the data for this type (half-time or previous matches): the summary will be used.' : 'A este partido le falta el dato para este tipo (descanso o partidos previos): se usará el resumen.') : ''; }
document.addEventListener('change', ev => { if (ev.target.id === 'cs-auto-tipo') { UI.autoTipo = ev.target.value; const l = $q('.cs-auto-l'); if (l) l.innerHTML = autoEscenasTxt(UI.autoTipo, enLang()); autoTipoAviso(); } else if (ev.target.id === 'cs-auto-sel') autoTipoAviso(); });
{ const st = document.createElement('style'); st.textContent = `.cs .cs-auto #cs-auto-tipo{width:100%;max-width:100%;min-height:44px}`; document.head.appendChild(st); }
/* fin AIV-S8 */
/* AIV-U2 · Dos entradas, un solo motor (17-dic-2026, Evolución Integral V3.0 §2 y §31) + costo antes de crear (§23).
   «Deportes» (AD Sports Creator): partido real y tipo de video. «Tema libre» (AD Universal Creator): sin partido, con tu descripción.
   El costo se muestra antes de crear y queda guardado en el proyecto (p.costos). Hoy todo es propio y en el navegador: USD 0. No hay servicios pagos conectados. */
function autoCostos() { const en = enLang();
 return [[en ? 'Script and scenes' : 'Guion y escenas', en ? 'own rules, no paid AI' : 'reglas propias, sin IA paga'], [en ? 'Voice' : 'Voz', en ? 'your own recording, if you add one' : 'tu propia grabación, si la sumás'], [en ? 'Video render' : 'Render del video', en ? 'in your browser' : 'en tu navegador'], [en ? 'Storage' : 'Almacenamiento', en ? 'on your device' : 'en tu dispositivo']]; }
function autoCostoHtml() { const en = enLang();
 return `<div class="cs-auto-costo" id="cs-auto-costo"><span class="cs-lab">${en ? 'Estimated cost of this video' : 'Costo estimado de este video'} <b>${en ? 'USD 0.00' : 'USD 0,00'}</b></span><ul>${autoCostos().map(r => `<li><span>${r[0]}</span><small>${r[1]} · USD 0</small></li>`).join('')}</ul><p class="cs-nota">${en ? 'No paid service is connected. If one is added later, you will see the price here and nothing will be charged without your OK.' : 'No hay ningún servicio pago conectado. Si más adelante se suma uno, vas a ver el precio acá y no se cobra nada sin tu OK.'}</p></div>`; }
{ const base = vAuto; vAuto = function () { let html = base(); if (typeof html !== 'string') return html; const en = enLang(), m = UI.autoModo === 'libre' ? 'libre' : 'dep';
  const tabs = `<div class="cs-auto-modo" role="tablist" aria-label="${en ? 'Kind of video' : 'Clase de video'}"><button type="button" role="tab" class="cs-btn sm ${m === 'dep' ? 'on' : ''}" aria-selected="${m === 'dep'}" data-cs="automodo" data-m="dep">${en ? 'Sports' : 'Deportes'}</button><button type="button" role="tab" class="cs-btn sm ${m === 'libre' ? 'on' : ''}" aria-selected="${m === 'libre'}" data-cs="automodo" data-m="libre">${en ? 'Free topic' : 'Tema libre'}</button></div>
  <p class="cs-nota">${m === 'dep' ? (en ? 'A real match and the type of video. Data with source and date.' : 'Un partido real y el tipo de video. Datos con fuente y fecha.') : (en ? 'History, education, business or any topic: describe it or dictate it. Only your words go into the video.' : 'Historia, educación, empresa o cualquier tema: describilo o dictalo. En el video van solo tus palabras.')}</p>`;
  const k = html.indexOf('<section class="cs-box cs-auto">'); if (k >= 0) { const j = k + '<section class="cs-box cs-auto">'.length; html = html.slice(0, k) + `<section class="cs-box cs-auto modo-${m}">` + tabs + html.slice(j); }
  if (m === 'libre') { const R = en ? [['Pick a finished match. The studio writes the script, builds 5 scenes with real data and exports the video by itself. Then you can edit it like any project.', 'Describe your topic. The studio builds the scenes with your sentences, subtitles and your voice if you add it, and exports the video by itself. Then you can edit it like any project.'], ['Describe your video (optional)', 'Describe your video'], ['E.g.: Why the away team won: the score, how they arrived and my conclusion.', 'E.g.: The history of the Copa América. It started in 1916 in Argentina.'], ['With a description, the studio follows it (rules, no paid AI) and adjusts it to 30 s. Without one, it makes the data video below.', 'The studio follows your words (rules, no paid AI) and adjusts them to 30 s. It does not add facts you did not write.']]
   : [['Elegí un partido terminado. El estudio escribe el guion, arma 5 escenas con datos reales y exporta el video solo. Después lo podés editar como cualquier proyecto.', 'Describí tu tema. El estudio arma las escenas con tus frases, subtítulos y tu voz si la sumás, y exporta el video solo. Después lo podés editar como cualquier proyecto.'], ['Describí tu video (opcional)', 'Describí tu video'], ['Ej.: Por qué ganó el visitante: el resultado, cómo llegaban y mi conclusión.', 'Ej.: La historia de la Copa América. Empezó en 1916 en Argentina.'], ['Con descripción, el estudio la sigue (reglas, sin IA paga) y la ajusta a 30 s. Sin descripción, arma el video de datos de abajo.', 'El estudio sigue tus palabras (reglas, sin IA paga) y las ajusta a 30 s. No agrega datos que no escribiste.']];
   R.forEach(([a, b]) => { html = html.replace(a, b); }); }
  if (m === 'libre') html = html.replace(/(<select id="cs-auto-sel">[\s\S]*?<\/select>)/, s => s.replace(/ selected/g, '').replace('<option value="0">', '<option value="0" selected>'));
  const b = html.indexOf('<button type="button" class="cs-btn pri big" data-cs="autogo"'); if (b >= 0) html = html.slice(0, b) + autoCostoHtml() + html.slice(b);
  return html; }; VISTAS.auto = vAuto; }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="automodo"]'); if (!b || !b.closest('.cs')) return; UI.autoModo = b.dataset.m; const ped = $q('#cs-auto-ped'); if (ped) UI.autoPed = ped.value; render(); setTimeout(() => { const p2 = $q('#cs-auto-ped'); if (p2 && UI.autoPed) p2.value = UI.autoPed; if (UI.autoModo === 'libre') p2?.focus(); }, 0); });
{ const base = irEditor; irEditor = function () { if (UI.autoExp || UI.autoVoz) { const p = ST.proyectos.find(x => x.id === ST.actual); if (p && !p.partido && p.borrador?.origen === 'auto30-pedido') { const pt = p.escenas.find(e => e.tipo === 'portada'); if (pt?.titulo) p.nombre = pt.titulo.slice(0, 80); } if (p && !p.costos) { p.costos = {moneda: 'USD', estimado: 0, real: 0, f: new Date().toISOString(), modo: UI.autoModo === 'libre' ? 'libre' : 'deportes', items: autoCostos().map(r => ({concepto: r[0], via: r[1], usd: 0}))}; guardarYa(); } } return base.apply(this, arguments); }; }
{ const st = document.createElement('style'); st.textContent = `.cs .cs-auto-modo{display:flex;gap:6px;margin-bottom:6px}.cs .cs-auto-modo .cs-btn{flex:1;max-width:none}.cs .cs-auto-modo .cs-btn.on{border-color:#22D3EE;background:rgba(34,211,238,.12)}
.cs .cs-auto.modo-libre label:has(#cs-auto-sel),.cs .cs-auto.modo-libre label:has(#cs-auto-tipo),.cs .cs-auto.modo-libre #cs-auto-tn,.cs .cs-auto.modo-libre .cs-auto-l{display:none}
.cs .cs-auto-costo{margin:12px 0;padding:10px 12px;border:1px solid rgba(148,163,184,.25);border-radius:10px;min-width:0}.cs .cs-auto-costo ul{list-style:none;margin:6px 0;padding:0;display:grid;gap:4px}.cs .cs-auto-costo li{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.cs .cs-auto-costo li span{font-size:.9em}.cs .cs-auto-costo small{opacity:.8}`; document.head.appendChild(st); }
/* fin AIV-U2 */
/* AIV-R21 · Clips cortos desde un video largo (18-dic-2026, Evolución Integral V3.0 §21). Para Shorts, Reels y TikTok.
   Corta en los bordes de escena (nunca a mitad de una frase), hasta 60 s por clip, en vertical 9:16. Cada clip es un proyecto nuevo:
   el original no se toca. Las escenas y los textos se copian tal cual (no cambia lo que dijo el creador). Si hay narración, a cada clip le toca su tramo. */
const CLIP_MAX = 60;
function clipsPlan(p) { const G = []; let cur = [], t = 0, t0 = 0;
 p.escenas.forEach(e => { if (cur.length && t + e.dur > CLIP_MAX) { G.push({esc: cur, t0, t1: t0 + t}); t0 += t; cur = []; t = 0; } cur.push(e); t += e.dur; });
 if (cur.length) G.push({esc: cur, t0, t1: t0 + t}); return G; }
function clipsPuede(p) { const tot = p.escenas.reduce((a, e) => a + e.dur, 0); return tot > CLIP_MAX && p.escenas.length > 1 && clipsPlan(p).length > 1; }
async function crearClips(q) { const en = enLang(), G = clipsPlan(q); if (G.length < 2) { aviso(en ? 'This video is already short.' : 'Este video ya es corto.'); return; }
 if (!confirm(en ? `Create ${G.length} vertical clips (9:16, up to ${CLIP_MAX} s each) from “${q.nombre}”? The original stays as it is.` : `¿Crear ${G.length} clips verticales (9:16, hasta ${CLIP_MAX} s cada uno) a partir de «${q.nombre}»? El original queda como está.`)) return;
 let a = null; if (q.narr && !q.narr.mute) { try { a = await audioDe(q); } catch (e) { a = null; } }
 const nuevos = []; let sinVoz = 0;
 for (let i = 0; i < G.length; i++) { const g = G[i], c = JSON.parse(JSON.stringify(q)); c.id = uid(); c.nombre = `${q.nombre} · clip ${i + 1} de ${G.length}`.slice(0, 120); c.creado = c.actualizado = new Date().toISOString(); c.exportado = false; c.exportes = [];
  c.formato = '9:16'; c.escenas = JSON.parse(JSON.stringify(g.esc)).map(e => ({...e, id: uid()})); c.objetivo = Math.round(g.t1 - g.t0); c.clipDe = {id: q.id, nombre: q.nombre, n: i + 1, de: G.length, t0: g.t0, t1: g.t1};
  c.narr = null; delete c.narrHist;
  if (a?.buf && g.t0 < a.buf.duration - .5) { const fin = Math.min(g.t1, a.buf.duration); try { const blob = wavDe(a.buf, g.t0, fin); await idbPut(c.id, blob); const pk = q.narr.peaks || [], N = pk.length, D = a.buf.duration;
    c.narr = {nombre: `${(q.narr.nombre || 'narracion').replace(/\.[a-z0-9]+$/i, '')}_clip${i + 1}.wav`, dur: fin - g.t0, bytes: blob.size, vol: q.narr.vol ?? 1, mute: false, peaks: N ? pk.slice(Math.floor(g.t0 / D * N), Math.ceil(fin / D * N)) : []}; } catch (e) { sinVoz++; } }
  else if (q.narr && !q.narr.mute) sinVoz++;
  nuevos.push(c); }
 ST.proyectos.unshift(...nuevos); guardarYa(); render();
 aviso((en ? `${G.length} clips created in My projects. Open each one to review and export it.` : `Se crearon ${G.length} clips en Mis proyectos. Abrí cada uno para revisarlo y exportarlo.`) + (sinVoz ? (en ? ` ${sinVoz} clip(s) have no narration because the voice did not reach that part.` : ` ${sinVoz} clip(s) quedaron sin narración porque tu voz no llega a esa parte.`) : '')); }
{ const base = vProyectos; vProyectos = function () { let html = base(); if (typeof html !== 'string') return html; const en = enLang();
  html = html.replace(/(<button class="cs-btn sm" data-cs="duplicar" data-id="([^"]+)">[\s\S]*?<\/button>)/g, (m, all, id) => { const p = ST.proyectos.find(x => x.id === id); if (!p || !clipsPuede(p)) return all;
   return all + `<button class="cs-btn sm" data-cs="clips" data-id="${id}" title="${en ? 'Vertical clips for Shorts, Reels and TikTok' : 'Clips verticales para Shorts, Reels y TikTok'}">${en ? 'Short clips' : 'Clips cortos'} (${clipsPlan(p).length})</button>`; });

  return html.replace(/<div class="cs-row"><button class="cs-btn sm pri" data-cs="abrir" data-id="([^"]+)">/g, (m, id) => { const p = ST.proyectos.find(x => x.id === id); return p?.clipDe ? `<small class="cs-clipde">${en ? `Clip ${p.clipDe.n} of ${p.clipDe.de} · from ${Math.round(p.clipDe.t0)} s to ${Math.round(p.clipDe.t1)} s of the original` : `Clip ${p.clipDe.n} de ${p.clipDe.de} · del segundo ${Math.round(p.clipDe.t0)} al ${Math.round(p.clipDe.t1)} del original`}</small>` + m : m; }); };
  VISTAS.proyectos = vProyectos; }
document.addEventListener('click', ev => { const b = ev.target.closest('[data-cs="clips"]'); if (!b || !b.closest('.cs')) return; const q = ST.proyectos.find(x => x.id === b.dataset.id); if (q) crearClips(q); });
{ const st = document.createElement('style'); st.textContent = `.cs .cs-clipde{color:#22D3EE}`; document.head.appendChild(st); }
/* fin AIV-R21 */
window.__cs = {ST, UI, proy, total, dibujar, datosPartido, cifrasSinRespaldo, repartirGuion, tipoVideo, estadoPartes, tjResolver, puntosClave, textoPublicar, interpretarPedido, contradicciones, afirmaciones, rotuloDe, imgEl: f => imgEl(f), precargarFotos: p => precargarFotos(p), tituloHonesto, insertarPasos, pasosPara, guionPasos};
if (location.hash.startsWith('#creator') && S.P.length) render();
})();
