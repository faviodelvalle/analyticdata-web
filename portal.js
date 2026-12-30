/* AD PERSONAL DASHBOARD · portal personal del usuario registrado (#portal)
   Orden de FAVIO "AD PERSONAL DASHBOARD & ADMIN INTELLIGENCE V1.0" (8-dic-2026, P1), puntos 2 a 13 y 20 a 23.
   docs/ordenes/ORDEN_AD_PERSONAL_DASHBOARD_ADMIN_INTELLIGENCE_2026-12-08.md

   No duplica nada: usa los datos que ya existen.
   - Capital, movimientos y operaciones externas: el mismo objeto de Mi banca (ADX.banca, localStorage 'ad_banca'),
     que se guarda en la cuenta con banca_usuario (SQL 005). Este archivo le agrega campos, nunca le quita:
       reg[i]: origen, ref, analisis, cuotaRef, monedaOrig, importeOrig, tc, tcFecha, fechaFin, hist[]
       mov[i]: nota, hist[];  b.portal (preferencias);  b.bitacora (lo que se borró, con motivo);  b.conversiones
   - Análisis guardados (boletas estadísticas): los de Mi análisis (jugada.js, localStorage 'ad_analisis_guardados').
     Con el SQL 012 también siguen a la cuenta (tabla analisis_usuario).
   - Las operaciones nuevas pasan por el mismo formulario de Mi banca (data-bkform="reg"), así se respetan la pausa,
     los límites y los bloqueos de plan.js y banca-control.js.
   Reglas: AnalyticData no recibe dinero, no ejecuta operaciones, no recomienda importes y nunca sugiere recuperar pérdidas.
   Los importes son los que declara el usuario. Guardar un análisis no significa haber usado dinero. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S || !A.banca) return;
  const {S, V, esc} = A;
  const BK = A.banca;
  const U = S.ui || (S.ui = {});
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg && S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const VERSION = 'AD Personal Dashboard v1.0';
  const MONEDAS = [['ARS', 'Pesos argentinos'], ['USD', 'Dólares'], ['EUR', 'Euros'], ['BRL', 'Reales'], ['PYG', 'Guaraníes']];
  const PAISES = [['AR', 'Argentina'], ['PY', 'Paraguay'], ['UY', 'Uruguay'], ['CL', 'Chile'], ['BR', 'Brasil'], ['MX', 'México'], ['ES', 'España'], ['US', 'Estados Unidos'], ['OT', 'Otro']];
  const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const sumaD = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const lunes = (f) => { const d = new Date(f + 'T12:00:00'), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d.toISOString().slice(0, 10); };
  const fC = (f) => { if (!f) return '—'; const d = new Date(String(f).length === 10 ? f + 'T12:00:00' : f); return isNaN(d) ? '—' : d.toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit', year: 'numeric'}); };
  const fH = (f) => { const d = new Date(f); return isNaN(d) ? '—' : d.toLocaleString(LOC(), {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'}); };
  const num = (v) => { const t = String(v == null ? '' : v).trim(); if (!t) return NaN; const x = Number(t.replace(',', '.')); return Number.isFinite(x) ? x : NaN; };
  const tId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const LSg = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const LSp = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const CU = () => A.cuenta || null;
  const real = () => !!(CU() && CU().estado && CU().estado() === 'listo');
  const sesReal = () => (real() && CU().sesion()) || null;

  /* ================= vista previa con datos ficticios (punto 16): nunca toca los datos reales ================= */
  const PREV = (() => { try { const q = new URLSearchParams(location.search).get('ptprev'); return ['nuevo', 'historial', 'invitado'].includes(q) ? q : ''; } catch (e) { return ''; } })();
  const prev = () => PREV || U.ptPrev || '';
  function ficticio() {
    const t0 = hoy(), d = (n) => sumaD(t0, -n);
    if (prev() === 'nuevo') return {b: {v: 1, moneda: 'ARS', inicial: 0, modo: 'personal', mov: [], reg: [], lim: {perdidaMes: 0, importeMes: 0, pausaHasta: '', ocultarCuotas: false}, portal: {fin: true, adulto: ''}}, G: []};
    const reg = [
      [d(26), 'Ejemplo Norte – Ejemplo Sur', 'Liga Ficticia', 'Goles', 'Más de 2,5 goles', 1.9, 10000, 'ganado'],
      [d(22), 'Ejemplo Este – Ejemplo Oeste', 'Liga Ficticia', '1X2', 'Gana local', 2.1, 8000, 'perdido'],
      [d(18), 'Ejemplo A – Ejemplo B', 'Copa Ficticia', 'Córners', 'Más de 8,5 córners', 1.8, 6000, 'ganado'],
      [d(12), 'Ejemplo C – Ejemplo D', 'Liga Ficticia', 'Goles', 'Ambos marcan', 1.75, 5000, 'perdido'],
      [d(7), 'Ejemplo E – Ejemplo F', 'Copa Ficticia', 'Goles', 'Combinada de 3 partidos', 4.2, 4000, 'parcial'],
      [d(1), 'Ejemplo G – Ejemplo H', 'Liga Ficticia', '1X2', 'Gana visitante', 2.6, 5000, 'pendiente']]
      .map(([fecha, partido, competicion, categoria, acontecimiento, cuota, importe, estado], i) => ({t: 'ej' + i, fecha, partido, competicion, categoria, acontecimiento, cuota, cuotaRef: cuota, importe, estado, devuelto: estado === 'parcial' ? 2000 : undefined, origen: 'ejemplo', nota: 'EJEMPLO', hist: []}));
    const mov = [{t: 'm1', tipo: 'aporte', importe: 20000, fecha: d(15)}, {t: 'm2', tipo: 'retiro', importe: 5000, fecha: d(5)}];
    const G = [{id: 'AN-EJEMPLO1', creado: d(3) + 'T18:00:00Z', version_modelo: 'ejemplo', partidos: [{id: -1, partido: 'Ejemplo G – Ejemplo H', competicion: 'Liga Ficticia', acontecimientos: [{clave: 'k|2', texto: 'Gana visitante', p_individual: 0.38}, {clave: 'g|T:o:1.5', texto: 'Más de 1,5 goles', p_individual: 0.74}], p_conjunta: 0.29}], p_total: 0.29, n_acontecimientos: 2}];
    return {b: {v: 1, moneda: 'ARS', inicial: 100000, modo: 'personal', mov, reg, lim: {perdidaMes: 30000, importeMes: 60000, pausaHasta: '', ocultarCuotas: false}, portal: {fin: true, adulto: d(30), periodo: '30'}}, G};
  }
  let FICT = null;
  const datos = () => { if (prev()) { if (!FICT || FICT.k !== prev()) FICT = Object.assign(ficticio(), {k: prev()}); return FICT; } return {b: BK.leer(), G: leeG()}; };
  const B = () => datos().b;
  const guardarB = () => { if (prev()) return; BK.guardar(); };

  /* ================= preferencias del portal (viajan dentro de Mi banca, así se guardan en la cuenta) ================= */
  const PDEF = {fin: true, ocultar: false, notif: true, pais: '', idioma: 'es', periodo: '30', minDia: 0, adulto: '', inicioFecha: '', nombre: ''};
  const P = () => { const b = B(); b.portal = Object.assign({}, PDEF, b.portal || {}); return b.portal; };
  const finOn = () => P().fin !== false;

  /* ================= análisis guardados (jugada.js) ================= */
  const KG = 'ad_analisis_guardados';
  function leeG() { const x = LSg(KG, []); return Array.isArray(x) ? x : []; }
  const ponG = (G) => { if (prev()) return true; return LSp(KG, G); };

  /* ================= cálculos contables (puntos 6 y 7) ================= */
  const liq = (r) => BK.liquidado(r);
  const neto = (r) => (liq(r) ? BK.ganancia(r) : 0);
  /* importe recuperado: sale del estado (una sola fuente de verdad, igual que Mi banca) */
  const recup = (r) => (r.estado === 'ganado' ? r.importe * r.cuota : r.estado === 'perdido' ? 0 : r.estado === 'parcial' ? (r.devuelto || 0) : r.estado === 'anulado' ? r.importe : null);
  const fNeto = (r) => r.fechaFin || r.fecha;
  /* recuperado declarado → estado de Mi banca (neto = recuperado − utilizado) */
  function liquidar(r, est, R) {
    if (est === 'pendiente') { r.estado = 'pendiente'; delete r.devuelto; if (r.cuotaRef) r.cuota = r.cuotaRef; return; }
    if (est === 'anulada') { r.estado = 'anulado'; delete r.devuelto; return; }
    const I = r.importe; R = Math.max(0, R || 0);
    if (R > I + 1e-9) { r.estado = 'ganado'; r.cuotaRef = r.cuotaRef || r.cuota; r.cuota = R / I; delete r.devuelto; }
    else if (R <= 1e-9) { r.estado = 'perdido'; delete r.devuelto; }
    else { r.estado = 'parcial'; r.devuelto = R; }
  }
  function estadoOp(r) {
    if (!r.partido || !(r.importe > 0)) return 'incompleta';
    if (r.estado === 'anulado') return 'anulada';
    if (liq(r)) return 'finalizada';
    return r.fecha && r.fecha < sumaD(hoy(), -3) ? 'incompleta' : 'pendiente';
  }
  const EST_OP = () => ({pendiente: Lg('Pendiente', 'Pending'), finalizada: Lg('Finalizada', 'Settled'), anulada: Lg('Anulada', 'Void'), incompleta: Lg('Información incompleta', 'Incomplete')});
  function cuentas(b) {
    const M = BK.metricas(b), h = hoy(), sem = lunes(h), mes = h.slice(0, 7), anio = h.slice(0, 4);
    const L = b.reg.filter(liq), en = (f, a, z) => f >= a && f <= z;
    const netoEn = (a, z) => L.filter((r) => en(fNeto(r), a, z)).reduce((s, r) => s + neto(r), 0);
    const gan = L.reduce((s, r) => s + Math.max(0, neto(r)), 0), per = -L.reduce((s, r) => s + Math.min(0, neto(r)), 0);
    const st = {pendiente: 0, finalizada: 0, anulada: 0, incompleta: 0}; for (const r of b.reg) st[estadoOp(r)]++;
    return {M, dia: netoEn(h, h), semana: netoEn(sem, h), mes: L.filter((r) => fNeto(r).slice(0, 7) === mes).reduce((s, r) => s + neto(r), 0), anio: L.filter((r) => fNeto(r).slice(0, 4) === anio).reduce((s, r) => s + neto(r), 0),
      acum: M.neto, gan, per, st, total: b.reg.length, comprometido: M.expo, disponible: M.disp, saldo: M.actual,
      variacion: b.inicial + M.aportes > 0 ? M.neto / (b.inicial + M.aportes) : null};
  }
  /* libro de movimientos: cada línea con su efecto en el saldo registrado; el saldo final tiene que coincidir con el capital actual */
  function libro(b) {
    const E = [];
    E.push({f: P().inicioFecha || '', o: 0, tipo: 'inicial', det: Lg('Capital inicial declarado', 'Declared starting capital'), imp: b.inicial, ef: b.inicial});
    for (const m of b.mov) E.push({f: m.fecha, o: 1, tipo: m.tipo, det: (m.tipo === 'aporte' ? Lg('Aporte declarado', 'Declared deposit') : Lg('Retiro declarado', 'Declared withdrawal')) + (m.nota ? ' · ' + m.nota : ''), imp: m.importe, ef: m.tipo === 'aporte' ? m.importe : -m.importe, ref: m});
    for (const r of b.reg) {
      E.push({f: r.fecha, o: 2, tipo: 'comprometido', det: `${r.partido} · ${r.acontecimiento || ''}`, imp: r.importe, ef: 0, op: r});
      if (liq(r)) E.push({f: fNeto(r), o: 3, tipo: neto(r) >= 0 ? 'ganancia' : 'perdida', det: `${Lg('Recuperado', 'Recovered')} ${nf(recup(r), 2)} − ${Lg('utilizado', 'used')} ${nf(r.importe, 2)}`, imp: recup(r), ef: neto(r), op: r});
      else if (r.estado === 'anulado') E.push({f: fNeto(r), o: 3, tipo: 'anulada', det: Lg('Operación anulada: se devolvió el importe', 'Void: amount returned'), imp: r.importe, ef: 0, op: r});
      for (const hh of r.hist || []) E.push({f: hh.t.slice(0, 10), o: 4, tipo: 'correccion', det: `${Lg('Corrección', 'Correction')}: ${hh.motivo}`, imp: null, ef: 0, op: r});
    }
    for (const c of b.conversiones || []) E.push({f: c.fecha, o: 5, tipo: 'conversion', det: Lg(`Cambio de moneda ${c.de} → ${c.a} a ${nf(c.tc, 4)} (tipo de cambio del ${fC(c.fechaTc)})`, `Currency change ${c.de} → ${c.a} at ${nf(c.tc, 4)}`), imp: null, ef: 0});
    E.sort((x, y) => (x.f || '').localeCompare(y.f || '') || x.o - y.o);
    let s = 0; for (const e of E) { s += e.ef; e.saldo = s; }
    return E;
  }

  /* ================= verificación automática de análisis (punto 20) ================= */
  const RS = (k) => [[0], [1], [2], [0, 1], [0, 2], [1, 2]][k] || [];
  const SUSP = ['POSTPONED', 'SUSPENDED', 'CANCELLED'];
  const tipoCond = (clave) => { const [c, cod] = String(clave).split('|'); return c === 'k' ? '1X2' : c === 'g' ? (/btts/.test(cod) ? 'ambos' : 'goles') : /^c/.test(c) ? 'corners' : /^(am|y)/.test(c) ? 'tarjetas' : /^(s|t)/.test(c) ? 'remates' : 'otros'; };
  const TIPOS = () => ({'1X2': Lg('Resultado (1X2)', 'Result (1X2)'), goles: Lg('Goles', 'Goals'), ambos: Lg('Ambos marcan', 'BTTS'), corners: Lg('Córners', 'Corners'), tarjetas: Lg('Tarjetas', 'Cards'), remates: Lg('Remates', 'Shots'), otros: Lg('Otros', 'Other')});
  function evalCond(clave, p) {
    if (!p) return 'pend';
    if (SUSP.includes(p.st)) return 'susp';
    if (p.st === 'AWARDED') return 'sd';
    if (!(p.st === 'FINISHED' && p.gl != null)) return 'pend';
    const [campo, cod] = String(clave).split('|'), ht = p.hl != null && p.hv != null;
    const c = {h1: ht ? p.hl : 0, a1: ht ? p.hv : 0, h2: ht ? p.gl - p.hl : p.gl, a2: ht ? p.gv - p.hv : p.gv}, r = p.gl > p.gv ? 0 : p.gl === p.gv ? 1 : 2;
    if (campo === 'k') return RS(Number(cod)).includes(r) ? 'ok' : 'ko';
    if (campo === 'g' && A.jugada && A.jugada.okG) { if (/(^|&)(H[12]|R[12]):/.test(cod) && !ht) return 'sd'; return A.jugada.okG(cod, c) ? 'ok' : 'ko'; }
    return 'sd';
  }
  function verificarA(g) {
    const P0 = (g.partidos || []).map((q) => { const p = S.byId && S.byId.get(q.id); const C = (q.acontecimientos || []).map((a) => ({...a, est: evalCond(a.clave, p), tipo: tipoCond(a.clave)}));
      return {q, p, C, fin: !!(p && p.st === 'FINISHED'), marcador: p && p.gl != null ? `${p.gl}-${p.gv}` : ''}; });
    const all = P0.flatMap((x) => x.C), has = (e) => all.some((c) => c.est === e);
    const est = !all.length ? 'pend' : has('ko') ? 'ko' : has('susp') ? 'susp' : has('pend') ? 'pend' : has('sd') ? 'sd' : 'ok';
    return {P: P0, est, n: all.length, ok: all.filter((c) => c.est === 'ok').length};
  }
  const EST_AN = () => ({ok: Lg('Cumplido', 'Met'), ko: Lg('No cumplido', 'Not met'), pend: Lg('Pendiente', 'Pending'), sd: Lg('Sin dato final', 'No final data'), susp: Lg('Suspendido o aplazado', 'Suspended or postponed')});
  /* frecuencia histórica de una condición en la misma competición (partidos terminados de la base) */
  const FH = new Map();
  function frecHist(clave, comp) {
    const k = clave + '@' + comp; if (FH.has(k)) return FH.get(k);
    const F = (S.P || []).filter((p) => p.st === 'FINISHED' && p.gl != null && (!comp || p.c === comp)).slice(-400);
    let n = 0, y = 0; for (const p of F) { const e = evalCond(clave, p); if (e === 'ok' || e === 'ko') { n++; if (e === 'ok') y++; } }
    const w = wilson(y, n), o = {n, f: n ? y / n : null, lo: w[0], hi: w[1]}; FH.set(k, o); return o;
  }
  function wilson(y, n) { if (!n) return [null, null]; const z = 1.96, p = y / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, m = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d; return [Math.max(0, c - m), Math.min(1, c + m)]; }
  const calidad = (n) => (n >= 100 ? Lg('buena', 'good') : n >= 30 ? Lg('media', 'fair') : n > 0 ? Lg('baja', 'low') : 's/d');
  /* precisión del modelo en los análisis guardados (punto 12): cada condición verificable cuenta una vez, con el % ORIGINAL */
  function precision(G) {
    const vis = new Set(), X = [];
    for (const g of G.slice().sort((a, b) => (a.creado < b.creado ? -1 : 1))) for (const q of g.partidos || []) { const p = S.byId && S.byId.get(q.id);
      for (const a of q.acontecimientos || []) { const k = q.id + '|' + a.clave; if (vis.has(k) || a.p_individual == null) continue; const e = evalCond(a.clave, p); if (e !== 'ok' && e !== 'ko') continue; vis.add(k); X.push({p: Math.min(1 - 1e-6, Math.max(1e-6, a.p_individual)), y: e === 'ok' ? 1 : 0, tipo: tipoCond(a.clave)}); } }
    if (!X.length) return null;
    const br = X.reduce((s, z) => s + (z.p - z.y) ** 2, 0) / X.length, ll = X.reduce((s, z) => s - (z.y ? Math.log(z.p) : Math.log(1 - z.p)), 0) / X.length;
    const bins = [[0, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1.01]].map(([a, z]) => { const Y = X.filter((v) => v.p >= a && v.p < z); const s = Y.reduce((t, v) => t + v.y, 0); return {t: `${a * 100}–${Math.min(100, z * 100)} %`, n: Y.length, p: Y.length ? Y.reduce((t, v) => t + v.p, 0) / Y.length : null, o: Y.length ? s / Y.length : null, w: wilson(s, Y.length)}; });
    const porTipo = Object.entries(X.reduce((o, v) => { (o[v.tipo] ||= []).push(v); return o; }, {})).map(([t, Y]) => ({t, n: Y.length, br: Y.reduce((s, z) => s + (z.p - z.y) ** 2, 0) / Y.length, p: Y.reduce((s, z) => s + z.p, 0) / Y.length, o: Y.reduce((s, z) => s + z.y, 0) / Y.length}));
    return {n: X.length, br, ll, media: X.reduce((s, z) => s + z.p, 0) / X.length, obs: X.reduce((s, z) => s + z.y, 0) / X.length, bins, porTipo};
  }

  /* ================= formato de importes (ocultables, punto 13) ================= */
  const money = (v, b, conSigno) => { if (P().ocultar) return '•••'; if (v == null || !isFinite(v)) return '—'; const s = v < 0 ? '−' : conSigno && v > 0 ? '+' : ''; return `${s}${nf(Math.abs(v), 2)} ${esc((b || B()).moneda || '')}`; };
  const pct = (x, conSigno) => (x == null || !isFinite(x) ? '—' : `${x < 0 ? '−' : conSigno && x > 0 ? '+' : ''}${nf(Math.abs(100 * x), 1)} %`);
  const pctP = (x) => (x == null ? '—' : nf(100 * x, 1) + ' %');
  const tono = (v) => (v > 0 ? 'pt-pos' : v < 0 ? 'pt-neg' : '');

  /* ================= íconos (SVG propios) ================= */
  const I = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICO = {
    resumen: I('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
    capital: I('<path d="M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7V6a2 2 0 0 1 2-2h11"/><circle cx="16.5" cy="14" r="1.3"/>'),
    analisis: I('<path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15l4-4 3 3 5-6"/>'),
    boletas: I('<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
    historial: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    gyp: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    calendario: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    estadisticas: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12h8.5"/>'),
    informes: I('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'),
    limites: I('<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
    config: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    privacidad: I('<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'),
    mas: I('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>')
  };
  const SECS = () => [
    ['resumen', Lg('Mi resumen', 'My summary')], ['capital', Lg('Mi capital registrado', 'My recorded capital')], ['analisis', Lg('Mis análisis', 'My analyses')], ['boletas', Lg('Mis boletas', 'My slips')],
    ['historial', Lg('Historial de resultados', 'Results history')], ['gyp', Lg('Ganancias y pérdidas', 'Gains and losses')], ['calendario', Lg('Calendario', 'Calendar')], ['estadisticas', Lg('Estadísticas personales', 'Personal stats')],
    ['informes', Lg('Informes', 'Reports')], ['limites', Lg('Límites personales', 'Personal limits')], ['config', Lg('Configuración', 'Settings')], ['privacidad', Lg('Privacidad y seguridad', 'Privacy & security')]];
  const FIN_SECS = ['capital', 'boletas', 'gyp'];

  /* ================= piezas ================= */
  const kpi = (t, v, sub, cls = '') => `<div class="pt-kpi ${cls}"><span>${t}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const tarjeta = (t, cuerpo, extra = '', id = '') => `<section class="pt-card ${extra}"${id ? ` id="${id}"` : ''}><h3>${t}</h3>${cuerpo}</section>`;
  const vacio = (t, acc = '') => `<div class="pt-vacio"><p>${t}</p>${acc}</div>`;
  const chip = (t, cls = '') => `<span class="pt-chip ${cls}">${t}</span>`;
  const sel = (name, opts, v, lab, extra = '') => `<label class="pt-f"><span>${lab}</span><select name="${name}" ${extra}>${opts.map(([k, t]) => `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const inp = (name, lab, v = '', extra = '') => `<label class="pt-f"><span>${lab}</span><input name="${name}" value="${esc(v == null ? '' : String(v))}" ${extra}></label>`;
  const finApagado = () => vacio(Lg('El registro financiero está apagado. Toda la parte estadística sigue funcionando igual.', 'Financial tracking is off. All statistics still work.'), `<a class="btn" href="#portal-config">${Lg('Activarlo en Configuración', 'Turn it on in Settings')}</a>`);
  const aviso = () => { const m = U.ptMsg; if (!m) return ''; U.ptMsg = null; return `<p class="pt-msg ${m.c || ''}" role="status">${esc(m.t)}</p>`; };

  /* gráfico de capital: línea del saldo + franja de eventos (aportes, retiros y resultados separados) */
  function graficoCapital(b, desde) {
    const E = libro(b).filter((e) => e.ef !== 0 || e.tipo === 'inicial');
    if (E.length < 2) return vacio(Lg('El gráfico aparece con el capital inicial y el primer movimiento o resultado.', 'The chart appears after the starting capital and the first movement or result.'));
    const dias = []; let cur = null;
    for (const e of E) { const f = e.f || (E[1] && E[1].f) || hoy(); if (!cur || cur.f !== f) { cur = {f, ap: 0, re: 0, ne: 0, saldo: 0}; dias.push(cur); } if (e.tipo === 'aporte') cur.ap += e.ef; else if (e.tipo === 'retiro') cur.re += e.ef; else if (e.tipo !== 'inicial') cur.ne += e.ef; cur.saldo = e.saldo; }
    const D = desde ? dias.filter((d, i) => d.f >= desde || i === dias.length - 1) : dias;
    if (D.length < 2) return vacio(Lg('Sin movimientos en el período elegido.', 'No movements in the chosen period.'));
    const W = 680, H = 230, x0 = 58, x1 = W - 10, y0 = 12, y1 = 140, b0 = 168, b1 = 214;
    const vals = D.map((d) => d.saldo), lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo || Math.max(1, Math.abs(hi) * 0.1);
    const X = (i) => x0 + (i * (x1 - x0)) / (D.length - 1), Y = (v) => y1 - ((v - (lo - sp * 0.05)) / (sp * 1.1)) * (y1 - y0);
    const mx = Math.max(1, ...D.map((d) => Math.max(Math.abs(d.ap), Math.abs(d.re), Math.abs(d.ne)))), bm = (b0 + b1) / 2, bh = (b1 - b0) / 2, bw = Math.max(2, Math.min(10, (x1 - x0) / D.length / 3.5));
    const path = D.map((d, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(d.saldo).toFixed(1)}`).join('');
    const barras = D.map((d, i) => [['ap', d.ap, '#19ABC4', -bw * 1.1], ['re', d.re, '#8F7BEA', 0], ['ne', d.ne, d.ne >= 0 ? '#36A86E' : '#E5484D', bw * 1.1]].filter(([, v]) => v).map(([k, v, c, dx]) => {
      const h = Math.max(2, (Math.abs(v) / mx) * bh); return `<rect x="${(X(i) + dx - bw / 2).toFixed(1)}" y="${(v > 0 ? bm - h : bm).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${c}"><title>${fC(d.f)} · ${k === 'ap' ? Lg('aporte', 'deposit') : k === 're' ? Lg('retiro', 'withdrawal') : Lg('resultado neto', 'net result')}: ${P().ocultar ? '•••' : nf(v, 2)}</title></rect>`; }).join('')).join('');
    const pts = D.map((d, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(d.saldo).toFixed(1)}" r="9" fill="transparent"><title>${fC(d.f)} · ${Lg('saldo registrado', 'recorded balance')}: ${P().ocultar ? '•••' : nf(d.saldo, 2)}</title></circle>`).join('');
    const ticks = [lo, (lo + hi) / 2, hi].map((v) => `<line x1="${x0}" x2="${x1}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="pt-grid"/><text x="${x0 - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" class="pt-ax">${P().ocultar ? '•••' : nf(v, 0)}</text>`).join('');
    const xl = [0, Math.floor((D.length - 1) / 2), D.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => `<text x="${X(i).toFixed(1)}" y="${y1 + 16}" text-anchor="${i === 0 ? 'start' : i === D.length - 1 ? 'end' : 'middle'}" class="pt-ax">${fC(D[i].f).slice(0, 5)}</text>`).join('');
    const tabla = `<details class="pt-tabla"><summary>${Lg('Ver como tabla', 'View as table')}</summary><div class="scroll"><table class="t"><thead><tr><th>${Lg('Fecha', 'Date')}</th><th>${Lg('Aportes', 'Deposits')}</th><th>${Lg('Retiros', 'Withdrawals')}</th><th>${Lg('Resultado neto', 'Net result')}</th><th>${Lg('Saldo', 'Balance')}</th></tr></thead><tbody>${D.map((d) => `<tr><td>${fC(d.f)}</td><td>${d.ap ? money(d.ap, b) : '—'}</td><td>${d.re ? money(d.re, b) : '—'}</td><td>${d.ne ? money(d.ne, b, true) : '—'}</td><td>${money(d.saldo, b)}</td></tr>`).join('')}</tbody></table></div></details>`;
    return `<svg class="pt-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Evolución del capital registrado con aportes, retiros y resultados', 'Recorded capital with deposits, withdrawals and results')}">${ticks}<path d="${path}" fill="none" stroke="#22D3EE" stroke-width="2" stroke-linejoin="round"/>${pts}${xl}<line x1="${x0}" x2="${x1}" y1="${bm}" y2="${bm}" class="pt-grid"/><text x="${x0 - 6}" y="${bm + 4}" text-anchor="end" class="pt-ax">0</text>${barras}</svg>
      <p class="pt-ley"><span><i style="background:#22D3EE"></i>${Lg('Saldo registrado', 'Recorded balance')}</span><span><i style="background:#19ABC4"></i>${Lg('Aportes', 'Deposits')}</span><span><i style="background:#8F7BEA"></i>${Lg('Retiros', 'Withdrawals')}</span><span><i style="background:#36A86E"></i>${Lg('Resultado neto positivo', 'Positive net')}</span><span><i style="background:#E5484D"></i>${Lg('Resultado neto negativo', 'Negative net')}</span></p>${tabla}`;
  }

  /* ================= secciones ================= */
  function sResumen() {
    const b = B(), G = datos().G, K = cuentas(b), per = P().periodo, desde = per === 'todo' ? '' : sumaD(hoy(), -Number(per || 30));
    const ult = b.reg.slice().sort((x, y) => (y.fecha + y.t).localeCompare(x.fecha + x.t)).slice(0, 5);
    const ga = G.slice().reverse().slice(0, 3);
    const acc = `<div class="pt-acc"><a class="btn pri" href="#portal-boletas" data-ptir="pt-opform">${Lg('Registrar una operación ya hecha', 'Record an operation already made')}</a><a class="btn" href="#jugada">${Lg('Nuevo análisis', 'New analysis')}</a><a class="btn" href="#cuenta">${Lg('Cargar boleta desde captura', 'Load slip from screenshot')}</a></div>`;
    const fin = finOn() ? `<div class="pt-kpis">${kpi(Lg('Capital inicial', 'Starting capital'), money(b.inicial, b))}${kpi(Lg('Capital actual registrado', 'Current recorded capital'), money(K.saldo, b), K.variacion == null ? '' : `${pct(K.variacion, true)} ${Lg('por resultados', 'from results')}`)}${kpi(Lg('Comprometido', 'Committed'), money(K.comprometido, b), `${K.st.pendiente + K.st.incompleta} ${Lg('pendientes', 'pending')}`)}${kpi(Lg('Disponible registrado', 'Recorded available'), money(K.disponible, b))}</div>
      <div class="pt-kpis pt-kpis-s">${kpi(Lg('Neto de hoy', 'Net today'), money(K.dia, b, true), '', tono(K.dia))}${kpi(Lg('Neto de la semana', 'Net this week'), money(K.semana, b, true), '', tono(K.semana))}${kpi(Lg('Neto del mes', 'Net this month'), money(K.mes, b, true), '', tono(K.mes))}${kpi(Lg('Acumulado', 'Accumulated'), money(K.acum, b, true), '', tono(K.acum))}
      ${kpi(Lg('Operaciones registradas', 'Recorded operations'), nf(K.total), `${nf(K.st.finalizada)} ${Lg('finalizadas', 'settled')} · ${nf(K.st.pendiente)} ${Lg('pendientes', 'pending')}${K.st.incompleta ? ` · ${nf(K.st.incompleta)} ${Lg('incompletas', 'incomplete')}` : ''}`)}${kpi(Lg('Ganancias realizadas', 'Realized gains'), money(K.gan, b))}${kpi(Lg('Pérdidas realizadas', 'Realized losses'), money(K.per, b))}${kpi(Lg('Análisis guardados', 'Saved analyses'), nf(G.length), Lg('no implican dinero', 'no money implied'))}</div>
      ${tarjeta(Lg('Evolución del capital registrado', 'Recorded capital over time') + ` <small class="pt-sub">${per === 'todo' ? Lg('todo el historial', 'all history') : Lg(`últimos ${per} días`, `last ${per} days`)}</small>`, graficoCapital(b, desde))}` : finApagado();
    const ops = !finOn() ? '' : tarjeta(Lg('Últimas operaciones declaradas', 'Latest declared operations'), ult.length ? `<ul class="pt-lista">${ult.map((r) => filaOp(r, b)).join('')}</ul><a class="btn" href="#portal-boletas">${Lg('Ver todas', 'See all')}</a>` : vacio(Lg('Todavía no registraste operaciones. Es opcional.', 'No operations yet. This is optional.')));
    const an = tarjeta(Lg('Últimos análisis guardados', 'Latest saved analyses'), ga.length ? `<ul class="pt-lista">${ga.map((g) => filaAn(g)).join('')}</ul><a class="btn" href="#portal-analisis">${Lg('Ver todos', 'See all')}</a>` : vacio(Lg('Armá un análisis en Mi análisis y guardalo: queda acá con sus probabilidades originales.', 'Build an analysis and save it: it stays here with its original probabilities.'), `<a class="btn" href="#jugada">${Lg('Ir a Mi análisis', 'Go to My analysis')}</a>`));
    return `${acc}${fin}<div class="pt-2col">${an}${ops}</div><p class="pt-nota">${Lg('Sin proyecciones ni objetivos de ganancia. Los importes son los que declarás vos; AnalyticData no recibe dinero ni ejecuta operaciones.', 'No projections or profit targets. Amounts are the ones you declare; AnalyticData holds no money and executes nothing.')}</p>`;
  }
  function filaOp(r, b) {
    const e = estadoOp(r), n = neto(r);
    return `<li class="pt-op"><div><b>${esc(r.partido)}</b><small>${fC(r.fecha)} · ${esc(r.acontecimiento || '')}${r.competicion ? ' · ' + esc(r.competicion) : ''}</small></div><div class="pt-op-d"><span>${money(r.importe, b)}</span>${chip(EST_OP()[e], 'pt-e-' + e)}${liq(r) ? `<b class="${tono(n)}">${money(n, b, true)}</b>` : ''}</div></li>`;
  }
  function filaAn(g) {
    const V0 = verificarA(g), ps = (g.partidos || []).map((q) => q.partido).join(' · ');
    return `<li class="pt-op"><div><b>${esc(ps || g.id)}</b><small>${fH(g.creado)} · ${nf(g.n_acontecimientos || V0.n)} ${Lg('condiciones', 'conditions')} · ${Lg('original', 'original')} ${pctP(g.p_total)}</small></div><div class="pt-op-d">${chip(EST_AN()[V0.est], 'pt-a-' + V0.est)}${opsDeAn(g.id).length ? chip(Lg('con operación', 'with operation'), 'pt-chip-op') : chip(Lg('solo análisis', 'analysis only'))}</div></li>`;
  }
  const opsDeAn = (id) => B().reg.filter((r) => r.analisis === id);

  function sCapital() {
    if (!finOn()) return finApagado();
    const b = B(), K = cuentas(b), E = libro(b), M = K.M;
    const verif = b.inicial + M.aportes - M.retiros + M.neto, ok = Math.abs(verif - E[E.length - 1].saldo) < 0.005;
    const T = {inicial: Lg('Capital inicial', 'Starting capital'), aporte: Lg('Aporte', 'Deposit'), retiro: Lg('Retiro', 'Withdrawal'), comprometido: Lg('Importe comprometido', 'Committed amount'), ganancia: Lg('Ganancia neta', 'Net gain'), perdida: Lg('Pérdida neta', 'Net loss'), anulada: Lg('Anulación', 'Void'), correccion: Lg('Corrección', 'Correction'), conversion: Lg('Conversión', 'Conversion')};
    const filas = E.slice().reverse().slice(0, U.ptLibroTodo ? 2000 : 40).map((e) => `<tr class="pt-l-${e.tipo}"><td data-l="${Lg('Fecha', 'Date')}">${e.f ? fC(e.f) : '—'}</td><td data-l="${Lg('Tipo', 'Type')}">${T[e.tipo]}</td><td data-l="${Lg('Detalle', 'Detail')}">${esc(e.det)}</td><td data-l="${Lg('Importe', 'Amount')}">${e.imp == null ? '—' : money(e.imp, b)}</td><td data-l="${Lg('Efecto en el saldo', 'Effect on balance')}" class="${tono(e.ef)}">${e.ef ? money(e.ef, b, true) : '0'}</td><td data-l="${Lg('Saldo', 'Balance')}">${money(e.saldo, b)}</td></tr>`).join('');
    const movs = b.mov.slice().reverse().map((m) => `<li class="pt-op"><div><b>${m.tipo === 'aporte' ? Lg('Aporte', 'Deposit') : Lg('Retiro', 'Withdrawal')} · ${money(m.importe, b)}</b><small>${fC(m.fecha)}${m.nota ? ' · ' + esc(m.nota) : ''}${(m.hist || []).length ? ` · ${(m.hist || []).length} ${Lg('correcciones', 'corrections')}` : ''}</small></div><div class="pt-op-d">${prev() ? '' : `<button class="btn" type="button" data-ptmovfix="${esc(m.t)}">${Lg('Corregir', 'Correct')}</button>`}</div></li>
      ${U.ptMovFix === m.t ? `<li><form class="pt-form" data-ptform="movfix" data-t="${esc(m.t)}">${inp('importe', Lg('Importe', 'Amount'), m.importe, 'type="number" min="0" step="0.01" inputmode="decimal" required')}${inp('fecha', Lg('Fecha', 'Date'), m.fecha, 'type="date" required')}${inp('motivo', Lg('Motivo de la corrección', 'Reason'), '', 'required minlength="3" maxlength="200"')}<div class="pt-fb"><button class="btn pri" type="submit">${Lg('Guardar corrección', 'Save correction')}</button><button class="btn" type="button" data-ptmovdel="${esc(m.t)}">${Lg('Borrar movimiento', 'Delete movement')}</button><button class="btn" type="button" data-ptmovfix="">${Lg('Cancelar', 'Cancel')}</button></div></form></li>` : ''}`).join('');
    return `<div class="pt-kpis">${kpi(Lg('Saldo registrado', 'Recorded balance'), money(K.saldo, b))}${kpi(Lg('Capital comprometido', 'Committed capital'), money(K.comprometido, b), Lg('operaciones pendientes', 'pending operations'))}${kpi(Lg('Capital disponible registrado', 'Recorded available'), money(K.disponible, b))}${kpi(Lg('Aportes declarados', 'Declared deposits'), money(M.aportes, b), Lg('no son ganancias', 'not gains'))}${kpi(Lg('Retiros declarados', 'Declared withdrawals'), money(M.retiros, b), Lg('no son pérdidas', 'not losses'))}${kpi(Lg('Resultados netos realizados', 'Realized net results'), money(M.neto, b, true), '', tono(M.neto))}</div>
      <p class="pt-verif ${ok ? 'ok' : 'ko'}" role="status">${ok ? '✓' : '⚠'} ${Lg('Verificación', 'Check')}: ${money(b.inicial, b)} + ${money(M.aportes, b)} − ${money(M.retiros, b)} ${M.neto < 0 ? '−' : '+'} ${money(Math.abs(M.neto), b)} = <b>${money(verif, b)}</b>${ok ? ` · ${Lg('coincide con el libro', 'matches the ledger')}` : ` · ${Lg('no coincide con el libro: revisá las correcciones', 'does not match the ledger')}`}. ${Lg('Los pendientes no cambian el saldo: van aparte como comprometido.', 'Pending amounts do not change the balance: they are shown as committed.')}</p>
      ${tarjeta(Lg('Libro de movimientos', 'Ledger'), `<div class="scroll"><table class="t pt-t pt-libro"><thead><tr><th>${Lg('Fecha', 'Date')}</th><th>${Lg('Tipo', 'Type')}</th><th>${Lg('Detalle', 'Detail')}</th><th>${Lg('Importe', 'Amount')}</th><th>${Lg('Efecto en el saldo', 'Effect')}</th><th>${Lg('Saldo', 'Balance')}</th></tr></thead><tbody>${filas}</tbody></table></div>${E.length > 40 ? `<button class="btn" type="button" data-pttodo="libro">${U.ptLibroTodo ? Lg('Ver menos', 'See less') : Lg(`Ver las ${E.length} líneas`, `See all ${E.length} lines`)}</button>` : ''}`)}
      <div class="pt-2col">${tarjeta(Lg('Registrar aporte o retiro', 'Record deposit or withdrawal'), prev() ? vacio(Lg('Vista previa: no se guarda nada.', 'Preview: nothing is saved.')) : `<form class="pt-form" data-ptform="mov">${sel('tipo', [['aporte', Lg('Aporte (suma capital, no es ganancia)', 'Deposit (adds capital, not a gain)')], ['retiro', Lg('Retiro (resta capital, no es pérdida)', 'Withdrawal (removes capital, not a loss)')]], 'aporte', Lg('Tipo', 'Type'))}${inp('importe', Lg('Importe', 'Amount') + ` (${esc(b.moneda)})`, '', 'type="number" min="0.01" step="0.01" inputmode="decimal" required')}${inp('fecha', Lg('Fecha', 'Date'), hoy(), 'type="date" required')}${inp('nota', Lg('Nota (opcional)', 'Note (optional)'), '', 'maxlength="120"')}<div class="pt-fb"><button class="btn pri" type="submit">${Lg('Guardar movimiento', 'Save movement')}</button></div></form>`)}
      ${tarjeta(Lg('Movimientos de capital', 'Capital movements'), b.mov.length ? `<ul class="pt-lista">${movs}</ul>` : vacio(Lg('Sin aportes ni retiros.', 'No deposits or withdrawals.')))}</div>
      <p class="pt-nota">${Lg('El capital inicial y la moneda se cambian en Configuración. Si cambiás de moneda con datos cargados, se pide el tipo de cambio y su fecha, y queda en el libro.', 'Starting capital and currency are changed in Settings.')}</p>`;
  }

  /* --- filtros comunes (punto 9) --- */
  function filtros(clave, opciones) {
    const F = U[clave] || {}, comps = opciones.comps || [];
    return `<form class="pt-filtros" data-ptform="filtro" data-k="${clave}">${inp('desde', Lg('Desde', 'From'), F.desde || '', 'type="date"')}${inp('hasta', Lg('Hasta', 'To'), F.hasta || '', 'type="date"')}
      ${sel('comp', [['', Lg('Todas', 'All')], ...comps.map((c) => [c, c])], F.comp || '', Lg('Competición', 'Competition'))}${inp('q', Lg('Equipo o partido', 'Team or match'), F.q || '', 'type="search" maxlength="40"')}
      ${opciones.tipo ? sel('tipo', [['', Lg('Todos', 'All')], ...Object.entries(TIPOS())], F.tipo || '', Lg('Tipo de condición', 'Condition type')) : ''}
      ${sel('est', [['', Lg('Todos', 'All')], ...Object.entries(opciones.est)], F.est || '', Lg('Estado', 'Status'))}
      ${opciones.moneda ? sel('mon', [['', Lg('Todas', 'All')], ...opciones.moneda.map((m) => [m, m])], F.mon || '', Lg('Moneda', 'Currency')) : ''}
      ${opciones.res ? sel('res', [['', Lg('Todos', 'All')], ['g', Lg('Con ganancia', 'With gain')], ['p', Lg('Con pérdida', 'With loss')], ['n', Lg('Sin resultado en dinero', 'No money result')]], F.res || '', Lg('Resultado', 'Result')) : ''}
      <div class="pt-fb"><button class="btn pri" type="submit">${Lg('Filtrar', 'Filter')}</button><button class="btn" type="button" data-ptlimpiar="${clave}">${Lg('Limpiar', 'Clear')}</button></div></form>`;
  }
  const pasaFecha = (F, f) => (!F.desde || (f || '') >= F.desde) && (!F.hasta || (f || '').slice(0, 10) <= F.hasta);
  const pasaQ = (F, t) => !F.q || String(t || '').toLowerCase().includes(F.q.toLowerCase());

  function sAnalisis() {
    const G = datos().G, F = U.ptFA || {};
    const comps = [...new Set(G.flatMap((g) => (g.partidos || []).map((q) => q.competicion).filter(Boolean)))].sort();
    const L = G.slice().reverse().map((g) => ({g, v: verificarA(g)})).filter(({g, v}) => pasaFecha(F, (g.creado || '').slice(0, 10)) && (!F.comp || (g.partidos || []).some((q) => q.competicion === F.comp)) && pasaQ(F, (g.partidos || []).map((q) => q.partido).join(' '))
      && (!F.tipo || v.P.some((x) => x.C.some((c) => c.tipo === F.tipo))) && (!F.est || (F.est === 'conop' ? opsDeAn(g.id).length : F.est === 'sinop' ? !opsDeAn(g.id).length : v.est === F.est)));
    const abierto = U.ptAnAb;
    const det = (g, v) => `<div class="pt-andet">${v.P.map((x) => `<div class="pt-anp"><p><b>${esc(x.q.partido || '')}</b> <small>${esc(x.q.competicion || '')}${x.marcador ? ` · ${Lg('final', 'final')} ${x.marcador}` : x.p && SUSP.includes(x.p.st) ? ' · ' + Lg('suspendido o aplazado', 'suspended or postponed') : ''}</small></p>
        <div class="scroll"><table class="t pt-t"><thead><tr><th>${Lg('Condición', 'Condition')}</th><th>${Lg('Prob. original AD', 'Original AD prob.')}</th><th>${Lg('Frecuencia histórica', 'Historical frequency')}</th><th>${Lg('Incertidumbre (95 %)', 'Uncertainty (95%)')}</th><th>${Lg('Calidad de datos', 'Data quality')}</th><th>${Lg('Resultado observado', 'Observed')}</th></tr></thead><tbody>
        ${x.C.map((c) => { const h = (c.tipo === '1X2' || c.tipo === 'goles' || c.tipo === 'ambos') ? frecHist(c.clave, x.p && x.p.c) : {n: 0}; return `<tr><td data-l="${Lg('Condición', 'Condition')}">${esc(c.texto || c.clave)}</td><td data-l="${Lg('Prob. original', 'Original prob.')}"><b>${pctP(c.p_individual)}</b></td><td data-l="${Lg('Frecuencia histórica', 'Historical frequency')}">${h.n ? `${pctP(h.f)} <small>(${nf(h.n)})</small>` : 's/d'}</td><td data-l="${Lg('Incertidumbre', 'Uncertainty')}">${h.n ? `${pctP(h.lo)} – ${pctP(h.hi)}` : '—'}</td><td data-l="${Lg('Calidad', 'Quality')}">${calidad(h.n)}</td><td data-l="${Lg('Observado', 'Observed')}">${chip(EST_AN()[c.est], 'pt-a-' + c.est)}</td></tr>`; }).join('')}</tbody></table></div>
        <p class="pt-sub">${Lg('Conjunta original del partido', 'Original joint for the match')}: <b>${pctP(x.q.p_conjunta)}</b>${x.q.vivo && x.q.vivo.p != null ? ` · ${Lg('en vivo al guardar', 'live when saved')}: ${pctP(x.q.vivo.p)}` : ''}</p></div>`).join('')}
      <p class="pt-sub">${Lg('Probabilidad conjunta original', 'Original joint probability')}: <b>${pctP(g.p_total)}</b> · ${Lg('cuota teórica', 'fair odds')} ${g.p_total > 0 ? nf(1 / g.p_total, 2) : '—'} · ${Lg('versión del modelo', 'model version')}: ${esc(g.version_modelo || '—')} · ${Lg('datos al', 'data as of')} ${g.datos_al ? fH(g.datos_al) : '—'}</p>
      <p class="pt-sub">${Lg('Fuentes', 'Sources')}: ${esc((g.fuentes || []).join(' · ') || '—')}. ${Lg('Córners y tarjetas: sin dato final por partido en la base, quedan "sin dato final".', 'Corners and cards: no final data per match.')}</p>
      ${finOn() ? `<div class="pt-fb">${opsDeAn(g.id).length ? `<span class="pt-sub">${Lg('Operaciones declaradas con este análisis', 'Operations declared with this analysis')}: ${opsDeAn(g.id).length}</span>` : ''}<a class="btn" href="#portal-boletas" data-ptopan="${esc(g.id)}">${Lg('Registrar una operación ya hecha con este análisis', 'Record an operation made with this analysis')}</a></div>` : ''}</div>`;
    const lista = L.length ? `<ul class="pt-lista pt-anl">${L.slice(0, 60).map(({g, v}) => `<li><button type="button" class="pt-anb" data-ptanab="${esc(g.id)}" aria-expanded="${abierto === g.id}">${filaAn(g).replace(/^<li class="pt-op">|<\/li>$/g, '')}</button>${abierto === g.id ? det(g, v) : ''}</li>`).join('')}</ul>` : vacio(G.length ? Lg('Ningún análisis coincide con los filtros.', 'No analysis matches the filters.') : Lg('Todavía no guardaste análisis. Se guardan desde Mi análisis con el botón Guardar.', 'No saved analyses yet.'), `<a class="btn" href="#jugada">${Lg('Ir a Mi análisis', 'Go to My analysis')}</a>`);
    return `<p class="pt-nota pt-sep">${Lg('Un análisis guardado es un cálculo estadístico con sus probabilidades originales. Guardarlo no significa que hayas usado dinero.', 'A saved analysis is a statistical calculation with its original probabilities. Saving it does not mean you used money.')}</p>
      ${filtros('ptFA', {comps, tipo: true, est: Object.assign({}, EST_AN(), {conop: Lg('Con operación declarada', 'With declared operation'), sinop: Lg('Sin operación', 'Without operation')})})}
      <p class="pt-sub">${nf(L.length)} ${Lg('de', 'of')} ${nf(G.length)} ${Lg('análisis', 'analyses')}</p>${lista}`;
  }

  function formOp(b) {
    if (prev()) return vacio(Lg('Vista previa: el formulario no guarda.', 'Preview: the form does not save.'));
    const pausa = b.lim.pausaHasta && b.lim.pausaHasta >= hoy();
    if (pausa) return `<p class="pt-msg" role="status">${Lg(`Pausa voluntaria activa hasta el ${fC(b.lim.pausaHasta)}. Podés consultar todo; el registro de operaciones nuevas vuelve después.`, `Voluntary break until ${fC(b.lim.pausaHasta)}.`)}</p>`;
    const G = datos().G, an = U.ptOpAn ? G.find((g) => g.id === U.ptOpAn) : null;
    const pre = an ? {partido: (an.partidos || []).map((q) => q.partido).join(' + '), competicion: [...new Set((an.partidos || []).map((q) => q.competicion).filter(Boolean))].join(' + '), acontecimiento: (an.partidos || []).flatMap((q) => (q.acontecimientos || []).map((a) => a.texto)).join(' + ').slice(0, 80), prob: an.p_total != null ? nf(100 * an.p_total, 1).replace(/\./g, '').replace(',', '.') : '', conjunto: (an.partidos || []).length > 1 || (an.n_acontecimientos || 0) > 1} : {};
    return `<form class="pt-form pt-opf" data-ptform="op" id="pt-opform">
      ${sel('analisis', [['', Lg('Sin vincular (carga manual)', 'Not linked (manual)')], ...G.slice().reverse().slice(0, 40).map((g) => [g.id, `${fC((g.creado || '').slice(0, 10))} · ${(g.partidos || []).map((q) => q.partido).join(' + ').slice(0, 60)}`])], U.ptOpAn || '', Lg('Vincular con un análisis guardado', 'Link to a saved analysis'), 'data-ptopsel="1"')}
      ${inp('partido', Lg('Partido o partidos', 'Match(es)'), pre.partido || '', 'required maxlength="80"')}${inp('competicion', Lg('Competición', 'Competition'), pre.competicion || '', 'maxlength="40"')}
      ${inp('acontecimiento', Lg('Selecciones', 'Selections'), pre.acontecimiento || '', 'required maxlength="80"')}
      ${sel('categoria', [['1X2', '1X2'], ['Goles', Lg('Goles', 'Goals')], ['Ambos marcan', Lg('Ambos marcan', 'BTTS')], ['Córners', Lg('Córners', 'Corners')], ['Tarjetas', Lg('Tarjetas', 'Cards')], ['Combinada', Lg('Combinada', 'Multiple')], ['Otro', Lg('Otro', 'Other')]], pre.conjunto ? 'Combinada' : 'Goles', Lg('Tipo', 'Type'))}
      ${inp('fecha', Lg('Fecha de la operación', 'Operation date'), hoy(), 'type="date" required')}
      ${inp('importe', Lg('Importe utilizado', 'Amount used'), '', 'type="number" min="0.01" step="0.01" inputmode="decimal" required')}
      ${sel('moneda', MONEDAS.map(([k, t]) => [k, `${k} · ${t}`]), b.moneda || 'ARS', Lg('Moneda', 'Currency'))}
      ${inp('tc', Lg(`Tipo de cambio a ${b.moneda} (solo si la moneda es otra)`, `Exchange rate to ${b.moneda} (only if another currency)`), '', 'type="number" min="0" step="any" inputmode="decimal"')}${inp('tcFecha', Lg('Fecha del tipo de cambio', 'Exchange rate date'), '', 'type="date"')}
      ${inp('cuota', Lg('Cuota de referencia de tu boleta', 'Reference odds of your slip'), '', 'type="number" min="1.01" max="100000" step="0.01" inputmode="decimal" required')}
      ${inp('ref', Lg('Referencia externa (opcional)', 'External reference (optional)'), '', 'maxlength="40" autocomplete="off"')}
      ${sel('est', [['pendiente', Lg('Pendiente', 'Pending')], ['finalizada', Lg('Finalizada', 'Settled')], ['anulada', Lg('Anulada (te devolvieron el importe)', 'Void (refunded)')]], 'pendiente', Lg('Estado', 'Status'))}
      ${inp('recuperado', Lg('Importe recuperado (si finalizó)', 'Amount recovered (if settled)'), '', 'type="number" min="0" step="0.01" inputmode="decimal"')}
      ${inp('nota', Lg('Observaciones personales', 'Personal notes'), '', 'maxlength="200"')}
      <input type="hidden" name="prob" value="${esc(pre.prob || '')}"><input type="hidden" name="conjunto" value="${pre.conjunto ? '1' : ''}">
      ${P().adulto ? '' : `<label class="pt-chk"><input type="checkbox" name="adulto" required> ${Lg('Confirmo que soy mayor de 18 años. El registro de operaciones externas es solo para adultos.', 'I confirm I am 18 or older.')}</label>`}
      <p class="pt-nota pt-ancho">${Lg('Registrás algo que ya hiciste en otro lugar. AnalyticData no ejecuta operaciones, no recibe dinero y no sugiere importes. Resultado neto = importe recuperado − importe utilizado.', 'You record something you already did elsewhere. Net = recovered − used.')}</p>
      <div class="pt-fb pt-ancho"><button class="btn pri" type="submit">${Lg('Guardar operación', 'Save operation')}</button></div></form>`;
  }
  function sBoletas() {
    if (!finOn()) return finApagado();
    const b = B(), F = U.ptFB || {};
    const comps = [...new Set(b.reg.map((r) => r.competicion).filter(Boolean))].sort(), mons = [...new Set(b.reg.map((r) => r.monedaOrig || b.moneda))];
    const L = b.reg.slice().sort((x, y) => (y.fecha + y.t).localeCompare(x.fecha + x.t)).filter((r) => pasaFecha(F, r.fecha) && (!F.comp || r.competicion === F.comp) && pasaQ(F, r.partido + ' ' + (r.acontecimiento || ''))
      && (!F.est || estadoOp(r) === F.est) && (!F.mon || (r.monedaOrig || b.moneda) === F.mon) && (!F.res || (F.res === 'g' ? neto(r) > 0 : F.res === 'p' ? neto(r) < 0 : !neto(r))));
    const fila = (r) => { const e = estadoOp(r), n = neto(r), R = recup(r), ab = U.ptOpAb === r.t;
      return `<tr class="${ab ? 'pt-on' : ''}"><td data-l="${Lg('Fecha', 'Date')}">${fC(r.fecha)}</td><td data-l="${Lg('Operación', 'Operation')}"><b>${esc(r.partido)}</b><small>${esc(r.acontecimiento || '')}${r.competicion ? ' · ' + esc(r.competicion) : ''}${r.analisis ? ' · ' + Lg('análisis', 'analysis') + ' ' + esc(r.analisis) : ''}${r.ref ? ' · ref. ' + esc(r.ref) : ''}</small></td>
        <td data-l="${Lg('Utilizado', 'Used')}">${money(r.importe, b)}${r.monedaOrig ? `<small>${esc(r.monedaOrig)} ${P().ocultar ? '•••' : nf(r.importeOrig, 2)} × ${nf(r.tc, 4)} (${fC(r.tcFecha)})</small>` : ''}</td><td data-l="${Lg('Recuperado', 'Recovered')}">${R == null ? '—' : money(R, b)}</td><td data-l="${Lg('Neto', 'Net')}" class="${tono(n)}">${liq(r) ? money(n, b, true) : '—'}</td>
        <td data-l="${Lg('Estado', 'Status')}">${chip(EST_OP()[e], 'pt-e-' + e)}${(r.hist || []).length ? `<small>${(r.hist || []).length} ${Lg('cambios', 'changes')}</small>` : ''}</td><td data-l=""><button class="btn" type="button" data-ptopab="${esc(r.t)}" aria-expanded="${ab}">${ab ? Lg('Cerrar', 'Close') : Lg('Ver y corregir', 'View & correct')}</button></td></tr>
        ${ab ? `<tr class="pt-det"><td colspan="7">${detOp(r, b)}</td></tr>` : ''}`; };
    return `${aviso()}<p class="pt-nota pt-sep">${Lg('Operaciones externas que declarás vos. Son distintas de los análisis estadísticos: un análisis puede no tener ninguna operación.', 'External operations you declare. They are different from statistical analyses.')}</p>
      ${filtros('ptFB', {comps, est: EST_OP(), moneda: mons, res: true})}
      <p class="pt-sub">${nf(L.length)} ${Lg('de', 'of')} ${nf(b.reg.length)} ${Lg('operaciones', 'operations')}</p>
      ${L.length ? `<div class="scroll"><table class="t pt-t pt-ops"><thead><tr><th>${Lg('Fecha', 'Date')}</th><th>${Lg('Operación', 'Operation')}</th><th>${Lg('Utilizado', 'Used')}</th><th>${Lg('Recuperado', 'Recovered')}</th><th>${Lg('Neto', 'Net')}</th><th>${Lg('Estado', 'Status')}</th><th></th></tr></thead><tbody>${L.slice(0, 100).map(fila).join('')}</tbody></table></div>` : vacio(b.reg.length ? Lg('Ninguna operación coincide con los filtros.', 'No operation matches.') : Lg('Todavía no hay operaciones declaradas.', 'No declared operations yet.'))}
      ${tarjeta(Lg('Registrar una operación externa ya realizada', 'Record an external operation already made'), formOp(b), '', 'pt-opsec')}`;
  }
  function detOp(r, b) {
    const H = r.hist || [], e = estadoOp(r), est0 = r.estado === 'anulado' ? 'anulada' : liq(r) ? 'finalizada' : 'pendiente';
    const hist = H.length ? `<ul class="pt-hist">${H.slice().reverse().map((h) => `<li><b>${fH(h.t)}</b> · ${esc(h.motivo)}<small>${Lg('Antes', 'Before')}: ${esc(Object.entries(h.antes || {}).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k} ${typeof v === 'number' ? (P().ocultar ? '•••' : nf(v, 2)) : v}`).join(' · '))}</small></li>`).join('')}</ul>` : `<p class="pt-sub">${Lg('Sin correcciones.', 'No corrections.')}</p>`;
    const conf = e === 'pendiente' || e === 'incompleta' ? `<form class="pt-form pt-mini" data-ptform="rec" data-t="${esc(r.t)}"><p class="pt-ancho"><b>${Lg('Confirmar el importe recuperado', 'Confirm the recovered amount')}</b></p>${inp('recuperado', Lg('Importe recuperado', 'Recovered amount') + ` (${esc(b.moneda)})`, '', 'type="number" min="0" step="0.01" inputmode="decimal" required')}${inp('fechaFin', Lg('Fecha en que terminó', 'Settlement date'), hoy(), 'type="date" required')}<div class="pt-fb"><button class="btn pri" type="submit">${Lg('Confirmar', 'Confirm')}</button><button class="btn" type="button" data-ptanular="${esc(r.t)}">${Lg('Marcar anulada', 'Mark void')}</button></div></form>` : '';
    return `<div class="pt-opdet">${conf}<details ${e !== 'pendiente' && e !== 'incompleta' ? 'open' : ''}><summary>${Lg('Corregir un error manual', 'Correct a manual error')}</summary><form class="pt-form" data-ptform="fix" data-t="${esc(r.t)}">
      ${inp('fecha', Lg('Fecha', 'Date'), r.fecha, 'type="date" required')}${inp('partido', Lg('Partido', 'Match'), r.partido, 'required maxlength="80"')}${inp('importe', Lg('Importe utilizado', 'Amount used'), r.importe, 'type="number" min="0.01" step="0.01" required')}
      ${sel('est', [['pendiente', Lg('Pendiente', 'Pending')], ['finalizada', Lg('Finalizada', 'Settled')], ['anulada', Lg('Anulada', 'Void')]], est0, Lg('Estado', 'Status'))}${inp('recuperado', Lg('Importe recuperado', 'Recovered'), recup(r) == null ? '' : +recup(r).toFixed(2), 'type="number" min="0" step="0.01"')}
      ${inp('ref', Lg('Referencia externa', 'External reference'), r.ref || '', 'maxlength="40"')}${inp('nota', Lg('Observaciones', 'Notes'), r.nota || '', 'maxlength="200"')}${inp('motivo', Lg('Motivo de la corrección (queda en el historial)', 'Reason (kept in history)'), '', 'required minlength="3" maxlength="200"')}
      <div class="pt-fb pt-ancho"><button class="btn pri" type="submit">${Lg('Guardar corrección', 'Save correction')}</button><button class="btn" type="button" data-ptopdel="${esc(r.t)}">${Lg('Borrar operación', 'Delete operation')}</button></div></form></details>
      <h4>${Lg('Historial de modificaciones', 'Change history')}</h4>${hist}</div>`;
  }

  function sHistorial() {
    const b = B(), G = datos().G, F = U.ptFH || {};
    const E = [];
    for (const g of G) { const v = verificarA(g); E.push({f: (g.creado || '').slice(0, 10), k: 'an', t: (g.partidos || []).map((q) => q.partido).join(' · '), comp: (g.partidos || []).map((q) => q.competicion).join(' '), est: 'an-' + v.est, tipos: v.P.flatMap((x) => x.C.map((c) => c.tipo)), txt: `${Lg('Análisis', 'Analysis')} · ${pctP(g.p_total)} ${Lg('original', 'original')} · ${EST_AN()[v.est]}`, n: null}); }
    if (finOn()) {
      for (const r of b.reg) E.push({f: r.fecha, k: 'op', t: r.partido, comp: r.competicion || '', est: 'op-' + estadoOp(r), mon: r.monedaOrig || b.moneda, n: liq(r) ? neto(r) : null, txt: `${Lg('Operación declarada', 'Declared operation')} · ${money(r.importe, b)} · ${EST_OP()[estadoOp(r)]}${liq(r) ? ' · ' + money(neto(r), b, true) : ''}`});
      for (const m of b.mov) E.push({f: m.fecha, k: 'mov', t: m.tipo === 'aporte' ? Lg('Aporte de capital', 'Capital deposit') : Lg('Retiro de capital', 'Capital withdrawal'), comp: '', est: 'mov', mon: b.moneda, n: null, txt: money(m.importe, b)});
    }
    const comps = [...new Set(E.flatMap((e) => String(e.comp).split(/ \+ | /)).filter((c) => c && c.length > 2))].sort();
    const estOpc = Object.assign({}, ...Object.entries(EST_AN()).map(([k, v]) => ({['an-' + k]: Lg('Análisis', 'Analysis') + ': ' + v})), ...(finOn() ? Object.entries(EST_OP()).map(([k, v]) => ({['op-' + k]: Lg('Operación', 'Operation') + ': ' + v})) : []), finOn() ? {mov: Lg('Movimiento de capital', 'Capital movement')} : {});
    const L = E.filter((e) => pasaFecha(F, e.f) && (!F.comp || String(e.comp).includes(F.comp)) && pasaQ(F, e.t) && (!F.tipo || (e.tipos || []).includes(F.tipo)) && (!F.est || e.est === F.est) && (!F.mon || e.mon === F.mon) && (!F.res || (F.res === 'g' ? e.n > 0 : F.res === 'p' ? e.n < 0 : !e.n))).sort((x, y) => (y.f || '').localeCompare(x.f || ''));
    const pag = Math.max(0, U.ptHPag || 0), T = 30, tot = Math.ceil(L.length / T) || 1;
    const ICK = {an: ICO.analisis, op: ICO.boletas, mov: ICO.capital};
    return `${filtros('ptFH', {comps, tipo: true, est: estOpc, moneda: finOn() ? [b.moneda] : null, res: finOn()})}
      <p class="pt-sub">${nf(L.length)} ${Lg('registros', 'records')}</p>
      ${L.length ? `<ul class="pt-lista pt-tl">${L.slice(pag * T, pag * T + T).map((e) => `<li class="pt-op pt-k-${e.k}"><span class="pt-tli">${ICK[e.k]}</span><div><b>${esc(e.t || '—')}</b><small>${fC(e.f)} · ${e.txt}</small></div></li>`).join('')}</ul>
        <div class="pt-pag">${tot > 1 ? `<button class="btn" type="button" data-ptpag="${pag - 1}" ${pag ? '' : 'disabled'}>‹ ${Lg('Anterior', 'Previous')}</button><span>${pag + 1} / ${tot}</span><button class="btn" type="button" data-ptpag="${pag + 1}" ${pag + 1 < tot ? '' : 'disabled'}>${Lg('Siguiente', 'Next')} ›</button>` : ''}</div>` : vacio(Lg('No hay registros con estos filtros.', 'No records with these filters.'))}`;
  }

  function sGyP() {
    if (!finOn()) return finApagado();
    const b = B(), K = cuentas(b), L = b.reg.filter(liq);
    if (!L.length) return vacio(Lg('Las ganancias y pérdidas aparecen cuando confirmes el importe recuperado de una operación.', 'Gains and losses appear once you confirm a recovered amount.'));
    const agr = (fk) => { const o = new Map(); for (const r of L) { const k = fk(fNeto(r)); const x = o.get(k) || {k, n: 0, g: 0, p: 0}; x.n++; const v = neto(r); if (v >= 0) x.g += v; else x.p -= v; o.set(k, x); } return [...o.values()].sort((a, z) => a.k.localeCompare(z.k)); };
    const tabla = (X, fmt) => `<div class="scroll"><table class="t pt-t"><thead><tr><th>${Lg('Período', 'Period')}</th><th>${Lg('Operaciones finalizadas', 'Settled')}</th><th>${Lg('Ganancias', 'Gains')}</th><th>${Lg('Pérdidas', 'Losses')}</th><th>${Lg('Neto', 'Net')}</th></tr></thead><tbody>${X.slice().reverse().map((x) => `<tr><td>${fmt(x.k)}</td><td>${nf(x.n)}</td><td>${money(x.g, b)}</td><td>${money(x.p, b)}</td><td class="${tono(x.g - x.p)}"><b>${money(x.g - x.p, b, true)}</b></td></tr>`).join('')}</tbody></table></div>`;
    const meses = agr((f) => f.slice(0, 7)), sem = agr((f) => lunes(f)), dias = agr((f) => f), anios = agr((f) => f.slice(0, 4));
    const mx = Math.max(1, ...meses.map((x) => Math.abs(x.g - x.p)));
    const barras = `<div class="pt-bars" role="img" aria-label="${Lg('Resultado neto por mes', 'Net result by month')}">${meses.slice(-12).map((x) => { const v = x.g - x.p; return `<div class="pt-bar"><span class="pt-bv ${v >= 0 ? 'up' : 'dn'}" style="--h:${Math.max(3, (Math.abs(v) / mx) * 100).toFixed(0)}%" title="${esc(x.k)}: ${P().ocultar ? '•••' : nf(v, 2)}"></span><small>${x.k.slice(5)}/${x.k.slice(2, 4)}</small></div>`; }).join('')}</div>`;
    const comp = Object.entries(L.reduce((o, r) => { const k = r.competicion || Lg('Sin competición', 'No competition'); const x = o[k] ||= {n: 0, neto: 0, imp: 0}; x.n++; x.neto += neto(r); x.imp += r.importe; return o; }, {})).sort((a, z) => z[1].n - a[1].n);
    const vista = U.ptGyP || 'mes';
    return `<div class="pt-kpis">${kpi(Lg('Ganancias realizadas', 'Realized gains'), money(K.gan, b))}${kpi(Lg('Pérdidas realizadas', 'Realized losses'), money(K.per, b))}${kpi(Lg('Resultado neto acumulado', 'Accumulated net'), money(K.acum, b, true), '', tono(K.acum))}${kpi(Lg('Neto del año', 'Net this year'), money(K.anio, b, true), '', tono(K.anio))}</div>
      ${tarjeta(Lg('Resultado neto por mes', 'Net result by month'), barras)}
      <div class="pt-seg" role="group" aria-label="${Lg('Agrupar por', 'Group by')}">${[['dia', Lg('Día', 'Day')], ['semana', Lg('Semana', 'Week')], ['mes', Lg('Mes', 'Month')], ['anio', Lg('Año', 'Year')]].map(([k, t]) => `<button type="button" class="btn ${vista === k ? 'pri' : ''}" data-ptgyp="${k}" aria-pressed="${vista === k}">${t}</button>`).join('')}</div>
      ${vista === 'dia' ? tabla(dias.slice(-31), fC) : vista === 'semana' ? tabla(sem.slice(-16), (k) => Lg('Semana del ', 'Week of ') + fC(k)) : vista === 'anio' ? tabla(anios, (k) => k) : tabla(meses, (k) => `${k.slice(5)}/${k.slice(0, 4)}`)}
      ${tarjeta(Lg('Por competición (tus propios datos, sin ranking)', 'By competition (your own data, no ranking)'), `<div class="scroll"><table class="t pt-t"><thead><tr><th>${Lg('Competición', 'Competition')}</th><th>${Lg('Finalizadas', 'Settled')}</th><th>${Lg('Utilizado', 'Used')}</th><th>${Lg('Neto', 'Net')}</th></tr></thead><tbody>${comp.map(([k, x]) => `<tr><td>${esc(k)}</td><td>${nf(x.n)}</td><td>${money(x.imp, b)}</td><td class="${tono(x.neto)}">${money(x.neto, b, true)}</td></tr>`).join('')}</tbody></table></div>`)}
      <p class="pt-nota">${Lg('Solo resultados ya realizados. Los pendientes no cuentan como ganancia ni como pérdida.', 'Only realized results. Pending amounts are neither gains nor losses.')}</p>`;
  }

  /* --- calendario (punto 10) --- */
  function porDia(b, G) {
    const D = new Map(), d = (f) => { if (!D.has(f)) D.set(f, {an: [], op: [], fin: [], mov: [], pend: 0, neto: 0, g: 0, p: 0}); return D.get(f); };
    for (const g of G) if (g.creado) d(g.creado.slice(0, 10)).an.push(g);
    if (finOn()) {
      for (const r of b.reg) { d(r.fecha).op.push(r); if (!liq(r) && r.estado !== 'anulado') d(r.fecha).pend++; if (liq(r)) { const x = d(fNeto(r)), v = neto(r); x.fin.push(r); x.neto += v; if (v >= 0) x.g += v; else x.p -= v; } }
      for (const m of b.mov) d(m.fecha).mov.push(m);
    }
    return D;
  }
  function sCalendario() {
    const b = B(), G = datos().G, D = porDia(b, G), C = U.ptCal || {v: 'mes', f: hoy()}, f = C.f || hoy();
    const MES = Array.from({length: 12}, (_, i) => new Date(2026, i, 15).toLocaleDateString(LOC(), {month: 'long'}));
    const DS = Array.from({length: 7}, (_, i) => new Date(2026, 10, 30 + i).toLocaleDateString(LOC(), {weekday: 'short'}));
    const resumenDia = (x) => !x ? '' : [x.an.length ? `${x.an.length} ${Lg('an.', 'an.')}` : '', x.op.length ? `${x.op.length} ${Lg('op.', 'op.')}` : '', x.mov.length ? `${x.mov.length} ${Lg('mov.', 'mov.')}` : ''].filter(Boolean).join(' · ');
    const celda = (iso, fuera) => { const x = D.get(iso), es = iso === (C.sel || ''), h = iso === hoy();
      return `<button type="button" class="pt-cd${fuera ? ' fuera' : ''}${es ? ' sel' : ''}${h ? ' hoy' : ''}${x ? ' con' : ''}" data-ptdia="${iso}" aria-pressed="${es}" aria-label="${fC(iso)}${x ? ': ' + resumenDia(x) : ''}"><span class="pt-cdn">${Number(iso.slice(8))}</span>${x ? `<small>${resumenDia(x)}</small>${finOn() && x.fin.length ? `<b>${money(x.neto, b, true)}</b>` : ''}` : ''}</button>`; };
    let cuerpo = '', titulo = '';
    if (C.v === 'anio') {
      const y = f.slice(0, 4); titulo = y;
      cuerpo = `<div class="pt-anio">${MES.map((m, i) => { const k = `${y}-${String(i + 1).padStart(2, '0')}`; const X = [...D.entries()].filter(([d0]) => d0.startsWith(k)).map(([, v]) => v); const s = (fn) => X.reduce((t, v) => t + fn(v), 0);
        return `<button type="button" class="pt-mes" data-ptmes="${k}-01"><b>${m}</b><small>${s((v) => v.an.length)} ${Lg('análisis', 'analyses')} · ${s((v) => v.op.length)} ${Lg('operaciones', 'operations')}</small>${finOn() && s((v) => v.fin.length) ? `<span>${Lg('neto', 'net')} ${money(s((v) => v.neto), b, true)}</span>` : ''}</button>`; }).join('')}</div>`;
    } else if (C.v === 'semana') {
      const l = lunes(f); titulo = `${Lg('Semana del', 'Week of')} ${fC(l)}`;
      cuerpo = `<ul class="pt-lista">${Array.from({length: 7}, (_, i) => sumaD(l, i)).map((d0) => { const x = D.get(d0); return `<li class="pt-op"><button type="button" class="pt-semd" data-ptdia="${d0}"><b>${new Date(d0 + 'T12:00:00').toLocaleDateString(LOC(), {weekday: 'long', day: '2-digit', month: '2-digit'})}</b><small>${x ? resumenDia(x) : Lg('sin actividad', 'no activity')}${x && finOn() && x.fin.length ? ' · ' + Lg('neto', 'net') + ' ' + money(x.neto, b, true) : ''}${x && x.pend ? ` · ${x.pend} ${Lg('pendientes', 'pending')}` : ''}</small></button></li>`; }).join('')}</ul>`;
    } else if (C.v === 'dia') {
      titulo = new Date(f + 'T12:00:00').toLocaleDateString(LOC(), {weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'}); C.sel = f;
    } else {
      const ini = f.slice(0, 8) + '01', d0 = new Date(ini + 'T12:00:00'), off = (d0.getDay() + 6) % 7, start = sumaD(ini, -off); titulo = `${MES[d0.getMonth()]} ${d0.getFullYear()}`;
      cuerpo = `<div class="pt-cal" role="grid">${DS.map((d) => `<span class="pt-cdh" role="columnheader">${d}</span>`).join('')}${Array.from({length: 42}, (_, i) => sumaD(start, i)).map((iso) => celda(iso, iso.slice(0, 7) !== ini.slice(0, 7))).join('')}</div>`;
    }
    const sd = C.sel && D.get(C.sel);
    const detalle = C.sel ? tarjeta(`${Lg('Detalle del', 'Detail for')} ${fC(C.sel)}`, !sd ? vacio(Lg('Sin actividad ese día.', 'No activity that day.')) : `
      ${sd.an.length ? `<h4>${Lg('Análisis realizados', 'Analyses')}</h4><ul class="pt-lista">${sd.an.map(filaAn).join('')}</ul>` : ''}
      ${finOn() && sd.op.length ? `<h4>${Lg('Operaciones registradas', 'Operations recorded')}</h4><ul class="pt-lista">${sd.op.map((r) => filaOp(r, b)).join('')}</ul>` : ''}
      ${finOn() && sd.fin.length ? `<p class="pt-sub">${Lg('Terminadas ese día', 'Settled that day')}: ${sd.fin.length} · ${Lg('ganancias', 'gains')} ${money(sd.g, b)} · ${Lg('pérdidas', 'losses')} ${money(sd.p, b)} · <b>${Lg('neto', 'net')} ${money(sd.neto, b, true)}</b></p>` : ''}
      ${finOn() && sd.pend ? `<p class="pt-sub">${Lg('Pendientes registradas ese día', 'Pending recorded that day')}: ${sd.pend}</p>` : ''}
      ${finOn() && sd.mov.length ? `<h4>${Lg('Movimientos de capital', 'Capital movements')}</h4><ul class="pt-lista">${sd.mov.map((m) => `<li class="pt-op"><div><b>${m.tipo === 'aporte' ? Lg('Aporte', 'Deposit') : Lg('Retiro', 'Withdrawal')}</b></div><div class="pt-op-d">${money(m.importe, b)}</div></li>`).join('')}</ul>` : ''}`, 'pt-caldet') : '';
    return `<div class="pt-calbar"><div class="pt-seg" role="group" aria-label="${Lg('Vista', 'View')}">${[['dia', Lg('Día', 'Day')], ['semana', Lg('Semana', 'Week')], ['mes', Lg('Mes', 'Month')], ['anio', Lg('Año', 'Year')]].map(([k, t]) => `<button type="button" class="btn ${C.v === k ? 'pri' : ''}" data-ptcalv="${k}" aria-pressed="${C.v === k}">${t}</button>`).join('')}</div>
      <div class="pt-calnav"><button class="btn" type="button" data-ptcalmov="-1" aria-label="${Lg('Anterior', 'Previous')}">‹</button><b>${esc(titulo)}</b><button class="btn" type="button" data-ptcalmov="1" aria-label="${Lg('Siguiente', 'Next')}">›</button><button class="btn" type="button" data-ptcalhoy="1">${Lg('Hoy', 'Today')}</button></div></div>
      ${cuerpo}${detalle}<p class="pt-nota">${Lg('Calendario informativo: muestra lo que pasó, sin premios ni rachas por registrar más.', 'Informational calendar: no rewards or streaks for recording more.')}</p>`;
  }

  function sEstadisticas() {
    const G = datos().G, Pm = precision(G), b = B();
    const modelo = !Pm ? vacio(Lg('Cuando terminen los partidos de tus análisis guardados, acá se compara cada probabilidad original con lo que pasó (resultado y goles). Córners y tarjetas: sin dato final.', 'When the matches of your saved analyses finish, each original probability is compared with what happened.')) : `
      <div class="pt-kpis">${kpi(Lg('Condiciones evaluadas', 'Evaluated conditions'), nf(Pm.n))}${kpi(Lg('Probabilidad media estimada', 'Mean estimated probability'), pctP(Pm.media))}${kpi(Lg('Frecuencia observada', 'Observed frequency'), pctP(Pm.obs))}${kpi('Brier', nf(Pm.br, 3), Lg('más bajo es mejor · 0,25 = moneda al aire', 'lower is better'))}${kpi('Log Loss', nf(Pm.ll, 3), Lg('más bajo es mejor', 'lower is better'))}</div>
      <div class="scroll"><table class="t pt-t"><thead><tr><th>${Lg('Franja estimada', 'Estimated band')}</th><th>${Lg('Casos', 'Cases')}</th><th>${Lg('Estimado medio', 'Mean estimate')}</th><th>${Lg('Observado', 'Observed')}</th><th>${Lg('Incertidumbre (95 %)', 'Uncertainty (95%)')}</th></tr></thead><tbody>${Pm.bins.map((x) => `<tr><td>${x.t}</td><td>${nf(x.n)}</td><td>${pctP(x.p)}</td><td>${pctP(x.o)}</td><td>${x.n ? `${pctP(x.w[0])} – ${pctP(x.w[1])}` : '—'}</td></tr>`).join('')}</tbody></table></div>
      <div class="scroll"><table class="t pt-t"><thead><tr><th>${Lg('Tipo de condición', 'Condition type')}</th><th>${Lg('Casos', 'Cases')}</th><th>${Lg('Estimado medio', 'Mean estimate')}</th><th>${Lg('Observado', 'Observed')}</th><th>Brier</th></tr></thead><tbody>${Pm.porTipo.map((x) => `<tr><td>${esc(TIPOS()[x.t] || x.t)}</td><td>${nf(x.n)}</td><td>${pctP(x.p)}</td><td>${pctP(x.o)}</td><td>${nf(x.br, 3)}</td></tr>`).join('')}</tbody></table></div>
      ${Pm.n < 30 ? `<p class="pt-nota">${Lg(`Con ${Pm.n} casos la incertidumbre es grande: todavía no alcanza para sacar conclusiones.`, `With ${Pm.n} cases uncertainty is large.`)}</p>` : ''}`;
    const tot = {}; for (const g of G) for (const t of verificarA(g).P.flatMap((x) => x.C.map((c) => c.tipo))) tot[t] = (tot[t] || 0) + 1;
    const usos = Object.entries(tot).sort((a, z) => z[1] - a[1]);
    const fin = !finOn() ? '' : (() => { const K = cuentas(b), L = b.reg.filter((r) => liq(r) && r.estado !== 'parcial'), gan = L.filter((r) => r.estado === 'ganado').length;
      return tarjeta(Lg('Tus operaciones declaradas (resultado económico)', 'Your declared operations (money result)'), `<div class="pt-kpis">${kpi(Lg('Registradas', 'Recorded'), nf(K.total))}${kpi(Lg('Finalizadas', 'Settled'), nf(K.st.finalizada))}${kpi(Lg('Con recuperado mayor al utilizado', 'Recovered more than used'), L.length ? `${gan} / ${L.length}` : '—')}${kpi(Lg('Resultado sobre lo utilizado', 'Result over amount used'), K.M.roi == null ? '—' : pct(K.M.roi, true), '', tono(K.M.roi))}</div>
        <p class="pt-nota">${Lg('El resultado económico depende de la cuota y del importe que elegiste; la precisión del modelo se mide aparte, arriba. Una estimación correcta no garantiza un resultado económico favorable.', 'Money results depend on the odds and amounts you chose; model accuracy is measured separately above.')}</p>`); })();
    return `${tarjeta(Lg('Precisión del modelo en tus análisis', 'Model accuracy in your analyses'), modelo)}
      ${tarjeta(Lg('Qué condiciones analizás', 'Which conditions you analyse'), usos.length ? `<ul class="pt-barl">${usos.map(([t, n]) => `<li><span>${esc(TIPOS()[t] || t)}</span><i style="--w:${(100 * n / usos[0][1]).toFixed(0)}%"></i><b>${nf(n)}</b></li>`).join('')}</ul>` : vacio('—'))}
      <p class="pt-sep pt-nota">${Lg('Precisión estadística y resultado económico van separados a propósito.', 'Statistical accuracy and money results are kept apart on purpose.')}</p>${fin}
      <p class="pt-nota">${Lg('La calibración de todo el modelo (miles de partidos) está en', 'Whole-model calibration is in')} <a href="#lab">Research Lab</a>.</p>`;
  }

  function sInformes() {
    const F = U.ptInf || {desde: sumaD(hoy(), -30), hasta: hoy()};
    return `${aviso()}${tarjeta(Lg('Elegí el período', 'Choose the period'), `<form class="pt-form" data-ptform="inf">${inp('desde', Lg('Desde', 'From'), F.desde, 'type="date" required')}${inp('hasta', Lg('Hasta', 'To'), F.hasta, 'type="date" required')}
        <div class="pt-fb pt-ancho"><button class="btn pri" type="submit" name="fmt" value="pdf">${Lg('Descargar PDF', 'Download PDF')}</button><button class="btn" type="submit" name="fmt" value="csv">${Lg('Descargar CSV', 'Download CSV')}</button><button class="btn" type="button" data-ptrapido="mes">${Lg('Este mes', 'This month')}</button><button class="btn" type="button" data-ptrapido="anio">${Lg('Este año', 'This year')}</button><button class="btn" type="button" data-ptrapido="todo">${Lg('Todo', 'All')}</button></div></form>`)}
      ${tarjeta(Lg('Qué incluye', 'What it includes'), `<ul class="pt-ul"><li>${Lg('Resumen del período, capital inicial y final', 'Period summary, starting and ending capital')}</li><li>${Lg('Movimientos de capital (aportes y retiros)', 'Capital movements')}</li><li>${Lg('Ganancias, pérdidas y resultados netos realizados', 'Realized gains, losses and nets')}</li><li>${Lg('Historial de operaciones declaradas', 'Declared operations')}</li><li>${Lg('Análisis estadísticos guardados con su probabilidad original', 'Saved analyses with original probability')}</li><li>${Lg('Limitaciones de la información registrada', 'Limits of the recorded information')}</li></ul>${finOn() ? '' : `<p class="pt-nota">${Lg('Con el registro financiero apagado, el informe solo lleva los análisis.', 'With financial tracking off, the report only includes analyses.')}</p>`}`)}`;
  }
  /* datos del informe (comunes a PDF y CSV) */
  function informe(desde, hasta) {
    const b = B(), G = datos().G, en = (f) => f && f >= desde && f <= hasta;
    const E = libro(b), antes = E.filter((e) => (e.f || '') < desde), cap0 = antes.length ? antes[antes.length - 1].saldo : b.inicial;
    const hasta1 = E.filter((e) => (e.f || '') <= hasta), cap1 = hasta1.length ? hasta1[hasta1.length - 1].saldo : b.inicial;
    const ops = b.reg.filter((r) => en(r.fecha) || (liq(r) && en(fNeto(r)))).sort((x, y) => x.fecha.localeCompare(y.fecha));
    const fin = b.reg.filter((r) => liq(r) && en(fNeto(r))), mov = b.mov.filter((m) => en(m.fecha)), an = G.filter((g) => en((g.creado || '').slice(0, 10)));
    const gan = fin.reduce((s, r) => s + Math.max(0, neto(r)), 0), per = -fin.reduce((s, r) => s + Math.min(0, neto(r)), 0);
    return {b, G, desde, hasta, cap0, cap1, ops, fin, mov, an, gan, per, neto: gan - per, ap: mov.filter((m) => m.tipo === 'aporte').reduce((s, m) => s + m.importe, 0), re: mov.filter((m) => m.tipo === 'retiro').reduce((s, m) => s + m.importe, 0), pend: ops.filter((r) => !liq(r) && r.estado !== 'anulado').length};
  }
  const LIMITES_TXT = () => Lg('Limitaciones: los importes son los que declaró el usuario y AnalyticData no los verifica con ninguna casa de apuestas. No se ejecutaron operaciones desde AnalyticData. Los pendientes no se cuentan como ganancia ni como pérdida. Las probabilidades son estimaciones estadísticas del modelo en el momento del análisis; una estimación correcta no garantiza un resultado económico. Córners y tarjetas no tienen dato final en la base y figuran como "sin dato final".', 'Limits: amounts are user-declared and not verified. No operations were executed by AnalyticData. Pending amounts are neither gains nor losses. Probabilities are model estimates.');
  function csvInforme(R) {
    const n2 = (v) => (v == null || !isFinite(v) ? '' : Number(v).toFixed(2).replace('.', ',')), q = (t) => `"${String(t == null ? '' : t).replace(/"/g, '""')}"`;
    const L = [];
    L.push(['AnalyticData', 'Informe personal', VERSION].map(q).join(';'));
    L.push([q('Período'), q(R.desde), q(R.hasta)].join(';')); L.push([q('Generado'), q(new Date().toISOString())].join(';')); L.push('');
    if (finOn()) {
      L.push(q('RESUMEN')); L.push(['Moneda', 'Capital al inicio', 'Aportes', 'Retiros', 'Ganancias realizadas', 'Pérdidas realizadas', 'Resultado neto', 'Capital al final', 'Pendientes'].map(q).join(';'));
      L.push([q(R.b.moneda), n2(R.cap0), n2(R.ap), n2(R.re), n2(R.gan), n2(R.per), n2(R.neto), n2(R.cap1), R.pend].join(';')); L.push('');
      L.push(q('MOVIMIENTOS DE CAPITAL')); L.push(['Fecha', 'Tipo', 'Importe', 'Nota'].map(q).join(';'));
      for (const m of R.mov) L.push([q(m.fecha), q(m.tipo), n2(m.importe), q(m.nota || '')].join(';')); L.push('');
      L.push(q('OPERACIONES DECLARADAS')); L.push(['Fecha', 'Fecha fin', 'Partido', 'Competición', 'Selecciones', 'Estado', 'Utilizado', 'Moneda original', 'Importe original', 'Tipo de cambio', 'Fecha tipo de cambio', 'Recuperado', 'Neto', 'Cuota de referencia', 'Referencia externa', 'Análisis vinculado', 'Correcciones', 'Observaciones'].map(q).join(';'));
      for (const r of R.ops) L.push([q(r.fecha), q(liq(r) ? fNeto(r) : ''), q(r.partido), q(r.competicion || ''), q(r.acontecimiento || ''), q(EST_OP()[estadoOp(r)]), n2(r.importe), q(r.monedaOrig || ''), n2(r.importeOrig), r.tc ? String(r.tc).replace('.', ',') : '', q(r.tcFecha || ''), n2(recup(r)), liq(r) ? n2(neto(r)) : '', n2(r.cuotaRef || r.cuota), q(r.ref || ''), q(r.analisis || ''), (r.hist || []).length, q(r.nota || '')].join(';'));
      L.push('');
    }
    L.push(q('ANÁLISIS ESTADÍSTICOS GUARDADOS')); L.push(['Creado', 'Id', 'Partidos', 'Condiciones', 'Probabilidad conjunta original', 'Estado', 'Versión del modelo'].map(q).join(';'));
    for (const g of R.an) { const v = verificarA(g); L.push([q(g.creado), q(g.id), q((g.partidos || []).map((x) => x.partido).join(' + ')), q((g.partidos || []).flatMap((x) => (x.acontecimientos || []).map((a) => `${a.texto} (${pctP(a.p_individual)})`)).join(' + ')), g.p_total == null ? '' : (100 * g.p_total).toFixed(1).replace('.', ','), q(EST_AN()[v.est]), q(g.version_modelo || '')].join(';')); }
    L.push(''); L.push(q(LIMITES_TXT()));
    return '﻿' + L.join('\r\n');
  }
  /* PDF propio (sin librerías): texto en Helvetica, páginas A4, acentos en WinAnsi */
  function pdfDe(lineas) {
    const mapa = {'−': '-', '–': '-', '—': '-', '…': '...', '≥': '>=', '≤': '<=', '×': 'x', '·': '·', '’': "'", '“': '"', '”': '"', '•': '*', '✓': 'ok', '⚠': '!', '›': '>', '‹': '<', '→': '->'};
    const enc = (t) => String(t).split('').map((c) => { c = mapa[c] || c; if (c.length > 1) return c.split('').map((x) => enc(x)).join(''); const k = c.charCodeAt(0); if (c === '(' || c === ')' || c === '\\') return '\\' + c; if (k < 32) return ' '; if (k < 127) return c; if (k < 256) return '\\' + k.toString(8).padStart(3, '0'); return '?'; }).join('');
    const envolver = (t, max) => { const out = []; let cur = ''; for (const w of String(t).split(' ')) { if ((cur + ' ' + w).trim().length > max) { if (cur) out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } if (cur) out.push(cur); return out.length ? out : ['']; };
    const pag = []; let y = 800, cur = [];
    const nueva = () => { if (cur.length) pag.push(cur); cur = []; y = 800; };
    for (const l of lineas) {
      const tam = l.h === 1 ? 15 : l.h === 2 ? 11 : 8.5, f = l.h ? 'F2' : 'F1', max = l.h === 1 ? 60 : l.h === 2 ? 85 : 110, alto = tam + 4;
      for (const t of envolver(l.t, max)) { if (y < 50) nueva(); cur.push(`BT /${f} ${tam} Tf 42 ${y.toFixed(1)} Td (${enc(t)}) Tj ET`); y -= alto; }
      if (l.h) y -= 3; if (l.esp) y -= 6;
    }
    nueva();
    const obj = [], add = (s) => { obj.push(s); return obj.length; };
    const cat = add(''), pages = add(''), f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const kids = [];
    pag.forEach((p, i) => { const cont = p.join('\n') + `\nBT /F1 7 Tf 42 28 Td (${enc(`AnalyticData · Informe personal · página ${i + 1} de ${pag.length}`)}) Tj ET`; const c = add(`<< /Length ${cont.length} >>\nstream\n${cont}\nendstream`); kids.push(add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`)); });
    obj[cat - 1] = `<< /Type /Catalog /Pages ${pages} 0 R >>`; obj[pages - 1] = `<< /Type /Pages /Kids [${kids.map((k) => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
    let s = '%PDF-1.4\n', xref = []; obj.forEach((o, i) => { xref.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xs = s.length; s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${xref.map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root ${cat} 0 R >>\nstartxref\n${xs}\n%%EOF`;
    const u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i) & 255; return u8;
  }
  function pdfInforme(R) {
    const m = (v, s) => money(v, R.b, s), L = [];
    L.push({t: 'AnalyticData · Informe personal', h: 1}); L.push({t: `Período: ${fC(R.desde)} al ${fC(R.hasta)} · generado el ${fH(new Date().toISOString())} · ${VERSION}`, esp: 1});
    if (finOn()) {
      L.push({t: 'Resumen del período', h: 2});
      for (const t of [`Moneda: ${R.b.moneda}`, `Capital al inicio del período: ${m(R.cap0)}`, `Aportes declarados: ${m(R.ap)} (no son ganancias)`, `Retiros declarados: ${m(R.re)} (no son pérdidas)`, `Ganancias realizadas: ${m(R.gan)}`, `Pérdidas realizadas: ${m(R.per)}`, `Resultado neto realizado: ${m(R.neto, true)}`, `Capital al final del período: ${m(R.cap1)}`, `Operaciones pendientes registradas en el período: ${R.pend}`]) L.push({t});
      L.push({t: '', esp: 1}); L.push({t: 'Movimientos de capital', h: 2});
      if (!R.mov.length) L.push({t: 'Sin movimientos.'}); for (const x of R.mov) L.push({t: `${fC(x.fecha)} · ${x.tipo === 'aporte' ? 'Aporte' : 'Retiro'} · ${m(x.importe)}${x.nota ? ' · ' + x.nota : ''}`});
      L.push({t: '', esp: 1}); L.push({t: 'Operaciones declaradas', h: 2});
      if (!R.ops.length) L.push({t: 'Sin operaciones.'});
      for (const r of R.ops) L.push({t: `${fC(r.fecha)} · ${r.partido} · ${r.acontecimiento || ''} · ${EST_OP()[estadoOp(r)]} · utilizado ${m(r.importe)}${r.monedaOrig ? ` (${r.monedaOrig} ${nf(r.importeOrig, 2)} × ${nf(r.tc, 4)} del ${fC(r.tcFecha)})` : ''}${recup(r) != null ? ` · recuperado ${m(recup(r))}` : ''}${liq(r) ? ` · neto ${m(neto(r), true)}` : ''}${(r.hist || []).length ? ` · ${(r.hist || []).length} correcciones` : ''}`});
    }
    L.push({t: '', esp: 1}); L.push({t: 'Análisis estadísticos guardados', h: 2});
    if (!R.an.length) L.push({t: 'Sin análisis en el período.'});
    for (const g of R.an) { const v = verificarA(g); L.push({t: `${fH(g.creado)} · ${(g.partidos || []).map((x) => x.partido).join(' + ')} · conjunta original ${pctP(g.p_total)} · ${EST_AN()[v.est]} · modelo ${g.version_modelo || '—'}`}); }
    L.push({t: '', esp: 1}); L.push({t: 'Limitaciones de la información', h: 2}); L.push({t: LIMITES_TXT()});
    return pdfDe(L);
  }
  function bajar(nombre, datos0, tipo) {
    const blob = new Blob([datos0], {type: tipo}), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  /* --- límites y bienestar (punto 13) --- */
  const KT = 'ad_tiempo';
  const minutosHoy = () => (LSg(KT, {})[hoy()] || 0);
  function sLimites() {
    const b = B(), K = cuentas(b), p = P(), M = K.M, pausa = b.lim.pausaHasta && b.lim.pausaHasta >= hoy();
    const barra = (v, lim) => (lim > 0 ? `<span class="pt-lbar"><i style="width:${Math.min(100, (100 * v) / lim).toFixed(0)}%" class="${v >= lim ? 'tope' : ''}"></i></span>` : '');
    const estado = [
      [Lg('Importe utilizado este mes', 'Amount used this month'), finOn() ? money(M.impMes, b) : '—', b.lim.importeMes, M.impMes, (v) => money(v, b)],
      [Lg('Pérdida del mes', 'Loss this month'), finOn() ? money(Math.max(0, M.perdMes), b) : '—', b.lim.perdidaMes, Math.max(0, M.perdMes), (v) => money(v, b)],
      [Lg('Tiempo de uso hoy', 'Time used today'), `${minutosHoy()} min`, p.minDia, minutosHoy(), (v) => `${v} min`]];
    const alcanzados = estado.filter((e) => e[2] > 0 && e[3] >= e[2]);
    return `${aviso()}${alcanzados.length ? `<p class="pt-msg" role="status">${alcanzados.map((e) => Lg(`Llegaste al límite que fijaste: ${e[0].toLowerCase()}.`, `You reached your limit: ${e[0].toLowerCase()}.`)).join(' ')} ${Lg('Es un aviso, nada más: podés tomarte una pausa cuando quieras.', 'Just a notice: you can take a break any time.')}</p>` : ''}
      ${pausa ? `<p class="pt-msg" role="status">${Lg(`Pausa voluntaria activa hasta el ${fC(b.lim.pausaHasta)}.`, `Voluntary break until ${fC(b.lim.pausaHasta)}.`)}</p>` : ''}
      <div class="pt-2col">${tarjeta(Lg('Cómo vas', 'Where you are'), `<ul class="pt-lims">${estado.map(([t, v, lim, x, fmt]) => `<li><span>${t}</span><b>${v}</b><small>${lim > 0 ? Lg('límite', 'limit') + ' ' + fmt(lim) : Lg('sin límite fijado', 'no limit set')}</small>${barra(x, lim)}</li>`).join('')}</ul>`)}
      ${tarjeta(Lg('Mis límites', 'My limits'), prev() ? vacio(Lg('Vista previa: no se guarda nada.', 'Preview: nothing is saved.')) : `<form class="pt-form" data-ptform="lim">
        ${inp('importeMes', Lg('Límite de gasto por mes', 'Monthly spending limit') + ` (${esc(b.moneda)})`, b.lim.importeMes || '', 'type="number" min="0" step="0.01" inputmode="decimal" placeholder="0 = sin límite"')}
        ${inp('perdidaMes', Lg('Límite de pérdida por mes', 'Monthly loss limit') + ` (${esc(b.moneda)})`, b.lim.perdidaMes || '', 'type="number" min="0" step="0.01" inputmode="decimal" placeholder="0 = sin límite"')}
        ${inp('minDia', Lg('Límite de tiempo por día (minutos)', 'Daily time limit (minutes)'), p.minDia || '', 'type="number" min="0" max="1440" step="5" inputmode="numeric" placeholder="0 = sin límite"')}
        ${inp('pausaHasta', Lg('Pausa de registros hasta', 'Pause recording until') + (pausa ? Lg(' (una pausa activa solo se puede extender)', ' (an active break can only be extended)') : ''), b.lim.pausaHasta || '', `type="date" min="${pausa ? b.lim.pausaHasta : hoy()}"`)}
        <label class="pt-chk"><input type="checkbox" name="ocultar" ${p.ocultar ? 'checked' : ''}> ${Lg('Ocultar por ahora los importes de mis operaciones', 'Hide my operation amounts for now')}</label>
        <label class="pt-chk"><input type="checkbox" name="notif" ${p.notif === false ? 'checked' : ''}> ${Lg('Desactivar avisos y notificaciones que no sean de mis límites', 'Turn off notices other than my limits')}</label>
        <div class="pt-fb pt-ancho"><button class="btn pri" type="submit">${Lg('Guardar límites', 'Save limits')}</button></div></form>`)}</div>
      <p class="pt-nota">${Lg('Los límites los ponés vos y valen para registrar operaciones nuevas. Bajarlos rige al instante; el plan diario y semanal completo está en', 'You set these limits. The full daily and weekly plan is in')} <a href="#banca-disciplina">${Lg('Mi Plan', 'My Plan')}</a>. ${Lg('AnalyticData nunca sugiere subir importes, recuperar pérdidas ni operar más seguido, y no tiene rankings por dinero.', 'AnalyticData never suggests raising amounts, chasing losses or operating more often, and has no money rankings.')}</p>`;
  }

  function sConfig() {
    const b = B(), p = P(), sr = sesReal();
    return `${aviso()}${prev() ? vacio(Lg('Vista previa: no se guarda nada.', 'Preview: nothing is saved.')) : `<form class="pt-form" data-ptform="cfg">
      ${inp('nombre', Lg('Nombre de usuario (solo lo ves vos)', 'Username (only you see it)'), p.nombre || '', 'maxlength="40" autocomplete="nickname"')}
      ${sel('pais', [['', Lg('Sin indicar', 'Not set')], ...PAISES], p.pais, Lg('País', 'Country'))}
      ${sel('idioma', [['es', 'Español'], ['en', 'English'], ['de', 'Deutsch']], p.idioma || 'es', Lg('Idioma preferido', 'Preferred language'))}
      ${sel('moneda', MONEDAS.map(([k, t]) => [k, `${k} · ${t}`]), b.moneda || 'ARS', Lg('Moneda de tu registro', 'Record currency'))}
      ${inp('tc', Lg('Tipo de cambio (solo si cambiás de moneda con datos cargados)', 'Exchange rate (only if changing currency with data)'), '', 'type="number" min="0" step="any" inputmode="decimal"')}${inp('fechaTc', Lg('Fecha de ese tipo de cambio', 'Date of that rate'), '', 'type="date"')}
      ${inp('inicial', Lg('Capital inicial declarado', 'Declared starting capital'), b.inicial || '', 'type="number" min="0" step="0.01" inputmode="decimal"')}${inp('inicioFecha', Lg('Desde qué fecha', 'From which date'), p.inicioFecha || '', 'type="date"')}
      ${sel('periodo', [['7', Lg('7 días', '7 days')], ['30', Lg('30 días', '30 days')], ['90', Lg('90 días', '90 days')], ['365', Lg('1 año', '1 year')], ['todo', Lg('Todo', 'All')]], p.periodo || '30', Lg('Período de seguimiento del resumen', 'Summary tracking period'))}
      <label class="pt-chk pt-ancho"><input type="checkbox" name="fin" ${finOn() ? 'checked' : ''}> ${Lg('Usar el registro financiero (capital y operaciones). Si lo apagás, toda la parte estadística sigue igual.', 'Use financial tracking. If off, all statistics still work.')}</label>
      ${p.adulto ? `<p class="pt-sub pt-ancho">${Lg('Mayoría de edad confirmada el', 'Adult age confirmed on')} ${fC(p.adulto)}.</p>` : `<label class="pt-chk pt-ancho"><input type="checkbox" name="adulto"> ${Lg('Confirmo que soy mayor de 18 años (necesario para registrar operaciones externas).', 'I confirm I am 18 or older (needed to record external operations).')}</label>`}
      <div class="pt-fb pt-ancho"><button class="btn pri" type="submit">${Lg('Guardar configuración', 'Save settings')}</button></div></form>`}
      <p class="pt-nota">${Lg('No pedimos datos bancarios ni contraseñas de casas de apuestas, y nunca los vas a cargar acá. El nombre visible y la foto de tu perfil se cambian en', 'We never ask for bank data or bookmaker passwords. Profile name and photo are in')} <a href="#cuenta">${Lg('Mi cuenta', 'My account')}</a>.${sr ? '' : ' ' + Lg('Sin cuenta conectada, todo queda en este navegador.', 'Without an account, everything stays in this browser.')}</p>`;
  }

  const BJ = {estado: null};
  function sPrivacidad() {
    const b = B(), G = datos().G, sy = A.cuentasV2 && A.cuentasV2.estadoSync ? A.cuentasV2.estadoSync() : {t: '—'}, sr = sesReal();
    if (sr && BJ.estado === null && !prev()) { BJ.estado = '…'; CU().rest('rpc/mi_baja', {metodo: 'POST', cuerpo: {}}).then((r) => { BJ.estado = r || ''; if (/^#portal-privacidad/.test(location.hash)) A.rerender(); }).catch(() => { BJ.estado = 'sin_sql'; }); }
    const dat = {preferencias: P(), capital: {moneda: b.moneda, inicial: b.inicial, movimientos: b.mov.length, operaciones: b.reg.length}, limites: b.lim, analisis_guardados: G.length, borrados: (b.bitacora || []).length};
    return `${aviso()}<div class="pt-2col">${tarjeta(Lg('Dónde están tus datos', 'Where your data is'), `<ul class="pt-ul"><li><b>${esc(sy.t)}</b></li><li>${Lg('Con cuenta: tu capital, tus operaciones y tus análisis se guardan en el servidor con seguridad por fila: solo tu sesión puede leerlos.', 'With an account: stored on the server with row security; only your session can read them.')}</li><li>${Lg('La administración ve solo cantidades agregadas y anónimas: nunca tu correo, tus importes ni tu historial. Un acceso excepcional necesita un motivo y queda registrado.', 'Admins only see aggregated, anonymous numbers.')}</li><li>${Lg('Las claves de los proveedores de datos nunca están en tu navegador.', 'Provider keys are never in your browser.')}</li></ul>`)}
      ${tarjeta(Lg('Tus datos', 'Your data'), `<ul class="pt-lims">${[[Lg('Operaciones declaradas', 'Declared operations'), b.reg.length], [Lg('Movimientos de capital', 'Capital movements'), b.mov.length], [Lg('Análisis guardados', 'Saved analyses'), G.length], [Lg('Registros borrados (con motivo)', 'Deleted records (with reason)'), (b.bitacora || []).length]].map(([t, n]) => `<li><span>${t}</span><b>${nf(n)}</b></li>`).join('')}</ul>
        <details class="pt-tabla"><summary>${Lg('Ver un resumen de mis datos', 'View a summary of my data')}</summary><pre class="pt-pre">${esc(JSON.stringify(dat, null, 1))}</pre></details>
        <div class="pt-fb"><button class="btn pri" type="button" data-ptexp="1">${Lg('Exportar todos mis datos (JSON)', 'Export all my data (JSON)')}</button><a class="btn" href="#portal-boletas">${Lg('Corregir operaciones', 'Correct operations')}</a><a class="btn" href="#portal-capital">${Lg('Corregir movimientos', 'Correct movements')}</a></div>`)}</div>
      ${prev() ? '' : tarjeta(Lg('Borrar', 'Delete'), `<div class="pt-fb"><button class="btn" type="button" data-ptborrar="ops">${Lg('Borrar operaciones y movimientos', 'Delete operations and movements')}</button><button class="btn" type="button" data-ptborrar="an">${Lg('Borrar análisis guardados', 'Delete saved analyses')}</button><button class="btn pt-peligro" type="button" data-ptborrar="todo">${Lg('Borrar todos mis datos', 'Delete all my data')}</button></div><p class="pt-nota">${Lg('Cada borrado pide confirmación y no se puede deshacer. Exportá antes si querés conservar una copia.', 'Each deletion asks for confirmation and cannot be undone.')}</p>`)}
      ${prev() ? '' : tarjeta(Lg('Mi cuenta', 'My account'), sr ? `<p>${BJ.estado === 'pendiente' ? Lg('Pediste la baja de tu cuenta. La administración la completa y se borra todo. Podés cancelar el pedido mientras tanto.', 'You requested account deletion. You can cancel meanwhile.') : Lg('Podés pedir la baja de tu cuenta: se borran la cuenta y todos sus datos.', 'You can request account deletion: the account and all its data are erased.')}</p><div class="pt-fb">${BJ.estado === 'pendiente' ? `<button class="btn" type="button" data-ptbaja="cancelar">${Lg('Cancelar el pedido de baja', 'Cancel deletion request')}</button>` : `<button class="btn pt-peligro" type="button" data-ptbaja="pedir">${Lg('Pedir la baja de mi cuenta', 'Request account deletion')}</button>`}<a class="btn" href="#cuenta">${Lg('Cerrar sesión desde Mi cuenta', 'Log out from My account')}</a></div>${BJ.estado === 'sin_sql' ? `<p class="pt-nota">${Lg('El pedido de baja se activa cuando la administración corra el SQL 012.', 'Deletion requests need SQL 012 on the server.')}</p>` : ''}` : `<p>${Lg('Estás usando la demostración: todo vive en este navegador y se borra con los botones de arriba.', 'Demo: everything lives in this browser.')}</p><a class="btn" href="#cuenta">${Lg('Mi cuenta', 'My account')}</a>`)}
      <p class="pt-nota">${Lg('Normativa: los datos personales se tratan según la ley argentina 25.326 de protección de datos (y la equivalente de cada país). El registro de operaciones externas es solo para mayores de 18 años. AnalyticData no es una casa de apuestas.', 'Personal data is handled under applicable data protection law. External operation records are for adults only.')}</p>`;
  }

  /* ================= vista #portal ================= */
  const RENDER = {resumen: sResumen, capital: sCapital, analisis: sAnalisis, boletas: sBoletas, historial: sHistorial, gyp: sGyP, calendario: sCalendario, estadisticas: sEstadisticas, informes: sInformes, limites: sLimites, config: sConfig, privacidad: sPrivacidad};
  function vista(arg) {
    const sec = RENDER[String(arg || '').split('/')[0]] ? String(arg).split('/')[0] : 'resumen';
    const S2 = SECS(), tit = S2.find(([k]) => k === sec)[1], p = P(), sr = sesReal();
    const nombre = p.nombre || (A.cuentasV2 && A.cuentasV2.nombrePerfil && A.cuentasV2.nombrePerfil()) || (sr && sr.fan_id) || (S.cfg.sesion && S.cfg.sesion.fan) || '';
    const sy = A.cuentasV2 && A.cuentasV2.estadoSync ? A.cuentasV2.estadoSync() : null;
    const nav = S2.map(([k, t]) => `<a href="#portal-${k}" class="${k === sec ? 'on' : ''}${!finOn() && FIN_SECS.includes(k) ? ' pt-off' : ''}" ${k === sec ? 'aria-current="page"' : ''}>${ICO[k]}<span>${t}</span></a>`).join('');
    const BOT = ['resumen', 'boletas', 'analisis', 'calendario'];
    const bot = BOT.map((k) => `<a href="#portal-${k}" class="${k === sec ? 'on' : ''}" ${k === sec ? 'aria-current="page"' : ''}>${ICO[k]}<span>${((t) => t.charAt(0).toUpperCase() + t.slice(1))(S2.find(([x]) => x === k)[1].replace(/^(Mis?|My) /, ''))}</span></a>`).join('') + `<button type="button" data-ptmas="1" aria-expanded="${!!U.ptMas}" class="${BOT.includes(sec) ? '' : 'on'}">${ICO.mas}<span>${Lg('Más', 'More')}</span></button>`;
    const mas = U.ptMas ? `<div class="pt-mas" role="dialog" aria-label="${Lg('Más secciones', 'More sections')}">${S2.filter(([k]) => !BOT.includes(k)).map(([k, t]) => `<a href="#portal-${k}" data-ptmascerrar="1">${ICO[k]}<span>${t}</span></a>`).join('')}</div>` : '';
    let cuerpo = '';
    try { cuerpo = RENDER[sec](); } catch (e) { cuerpo = `<p class="pt-msg" role="alert">${Lg('No se pudo mostrar esta sección.', 'Could not show this section.')} ${esc(e && e.message || '')}</p>`; }
    return `<div class="ptl${prev() ? ' pt-prev' : ''}" data-ptsec="${sec}">
      ${prev() ? `<p class="pt-prevb" role="status"><b>${Lg('VISTA PREVIA', 'PREVIEW')}</b> · ${prev() === 'nuevo' ? Lg('usuario nuevo', 'new user') : Lg('usuario con historial', 'user with history')} · ${Lg('datos ficticios, no se guarda nada', 'fictitious data, nothing is saved')}${PREV ? '' : ` <button class="btn" type="button" data-ptprev="">${Lg('Salir', 'Exit')}</button>`}</p>` : ''}
      <header class="pt-head"><div><p class="pt-ruta">AD PERSONAL DASHBOARD</p><h1>${esc(tit)}</h1><p class="pt-sub">${nombre ? `${Lg('Portal de', 'Portal of')} ${esc(nombre)} · ` : ''}${sy ? esc(sy.t) : ''}</p></div>${finOn() && sec !== 'resumen' && !prev() ? `<a class="btn pt-hbtn" href="#portal-boletas" data-ptir="pt-opform">${Lg('Registrar operación', 'Record operation')}</a>` : ''}</header>
      <div class="pt-lay"><nav class="pt-side" aria-label="${Lg('Secciones del portal', 'Portal sections')}">${nav}</nav><div class="pt-main">${cuerpo}</div></div>
      <nav class="pt-bot" aria-label="${Lg('Navegación del portal', 'Portal navigation')}">${bot}</nav>${mas}</div>`;
  }
  V.portal = vista;

  /* ================= eventos ================= */
  const pon = (m, c = '') => { U.ptMsg = {t: m, c}; };
  function snap(r) { return {fecha: r.fecha, partido: r.partido, importe: r.importe, estado: r.estado, recuperado: recup(r), ref: r.ref || '', nota: r.nota || ''}; }
  function nuevaOp(d) {
    const b = B();
    if (!P().adulto && !d.adulto) { pon(Lg('Para registrar operaciones externas tenés que confirmar que sos mayor de 18 años.', 'You must confirm you are 18 or older.'), 'err'); return; }
    let imp = num(d.importe); const cuota = num(d.cuota), mon = d.moneda || b.moneda;
    if (!(imp > 0) || !(cuota >= 1.01)) { pon(Lg('Revisá el importe utilizado y la cuota de referencia (desde 1,01).', 'Check the amount and the reference odds (from 1.01).'), 'err'); return; }
    let conv = null;
    if (mon !== b.moneda) { const tc = num(d.tc); if (!(tc > 0) || !d.tcFecha) { pon(Lg(`La operación está en ${mon} y tu registro en ${b.moneda}: cargá el tipo de cambio y su fecha. No mezclamos monedas sin ese dato.`, `Operation in ${mon}, record in ${b.moneda}: enter the exchange rate and its date.`), 'err'); return; } conv = {monedaOrig: mon, importeOrig: imp, tc, tcFecha: d.tcFecha}; imp = Math.round(imp * tc * 100) / 100; }
    const est = d.est || 'pendiente', R = d.recuperado === '' || d.recuperado == null ? NaN : num(d.recuperado) * (conv ? conv.tc : 1);
    if (est === 'finalizada' && !(R >= 0)) { pon(Lg('Si la operación finalizó, cargá el importe recuperado (0 si no recuperaste nada).', 'If settled, enter the recovered amount (0 if none).'), 'err'); return; }
    const antes = new Set(b.reg.map((r) => r.t));
    const f = document.createElement('form'); f.dataset.bkform = 'reg'; f.hidden = true;
    const campos = {fecha: d.fecha || hoy(), partido: (d.partido || '').trim(), competicion: (d.competicion || '').trim(), categoria: d.categoria || 'Otro', acontecimiento: (d.acontecimiento || '').trim(), cuota: String(cuota), importe: String(imp), prob: d.prob || '', estado: est === 'anulada' ? 'anulado' : 'pendiente', modoImp: 'fijo', nota: (d.nota || '').trim()};
    for (const [k, v] of Object.entries(campos)) { const i = document.createElement('input'); i.name = k; i.value = v; f.appendChild(i); }
    if (d.conjunto) { const i = document.createElement('input'); i.type = 'checkbox'; i.name = 'conjunto'; i.checked = true; f.appendChild(i); }
    document.body.appendChild(f);
    try { if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})); } finally { f.remove(); }
    const r = B().reg.find((x) => !antes.has(x.t));
    if (!r) { pon(S.ui.bkAviso || Lg('No se guardó: revisá los límites o la pausa.', 'Not saved: check limits or the break.'), 'err'); S.ui.bkAviso = ''; return; }
    Object.assign(r, {origen: 'portal', ref: (d.ref || '').trim().slice(0, 40), analisis: d.analisis || undefined, cuotaRef: cuota, hist: []}, conv || {});
    if (est === 'finalizada') { liquidar(r, 'finalizada', R); r.fechaFin = d.fecha || hoy(); }
    if (d.adulto && !P().adulto) adultoOk();
    guardarB(); U.ptOpAn = ''; U.ptOpAb = r.t;
    pon((S.ui.bkAviso ? S.ui.bkAviso + ' ' : '') + Lg('Operación guardada. Podés corregirla cuando quieras: cada cambio queda en su historial.', 'Operation saved. Every correction is kept in its history.'), S.ui.bkAviso ? 'warn' : 'ok'); S.ui.bkAviso = '';
  }
  function adultoOk() {
    P().adulto = hoy();
    const sr = sesReal(), uid = (LSg('ad_sb_sesion', {}) || {}).uid;
    if (sr && uid) CU().rest('identidad_privada?id_privado=eq.' + uid, {metodo: 'PATCH', cuerpo: {edad_verificada: true}}).catch(() => {});
  }
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-ptform]'); if (!f) return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries()), k = f.dataset.ptform, b = B();
    if (e.submitter && e.submitter.name) d[e.submitter.name] = e.submitter.value;
    if (k === 'filtro') { U[f.dataset.k] = {desde: d.desde || '', hasta: d.hasta || '', comp: d.comp || '', q: (d.q || '').trim(), tipo: d.tipo || '', est: d.est || '', mon: d.mon || '', res: d.res || ''}; U.ptHPag = 0; A.rerender(); return; }
    if (k === 'inf') {
      if (!d.desde || !d.hasta || d.desde > d.hasta) { pon(Lg('Revisá las fechas del período.', 'Check the period dates.'), 'err'); A.rerender(); return; }
      U.ptInf = {desde: d.desde, hasta: d.hasta}; const R = informe(d.desde, d.hasta), nom = `analyticdata-informe-${d.desde}_${d.hasta}`;
      if (d.fmt === 'csv') bajar(nom + '.csv', csvInforme(R), 'text/csv;charset=utf-8'); else bajar(nom + '.pdf', pdfInforme(R), 'application/pdf');
      pon(Lg('Informe generado y descargado.', 'Report generated and downloaded.'), 'ok'); A.rerender(); return;
    }
    if (prev()) { pon(Lg('Vista previa: no se guarda nada.', 'Preview: nothing is saved.')); A.rerender(); return; }
    if (k === 'op') nuevaOp(d);
    else if (k === 'mov') { const imp = num(d.importe); if (!(imp > 0)) { pon(Lg('El importe tiene que ser mayor que cero.', 'Amount must be above zero.'), 'err'); } else { b.mov.push({t: tId(), tipo: d.tipo === 'retiro' ? 'retiro' : 'aporte', importe: imp, fecha: d.fecha || hoy(), nota: (d.nota || '').trim().slice(0, 120), hist: []}); guardarB(); pon(Lg('Movimiento guardado.', 'Movement saved.'), 'ok'); } }
    else if (k === 'movfix') { const m = b.mov.find((x) => x.t === f.dataset.t), imp = num(d.importe); if (m && imp >= 0 && (d.motivo || '').trim().length >= 3) { (m.hist ||= []).push({t: new Date().toISOString(), motivo: d.motivo.trim(), antes: {importe: m.importe, fecha: m.fecha}}); m.importe = imp; m.fecha = d.fecha || m.fecha; guardarB(); U.ptMovFix = ''; pon(Lg('Corrección guardada.', 'Correction saved.'), 'ok'); } }
    else if (k === 'rec') { const r = b.reg.find((x) => x.t === f.dataset.t), R = num(d.recuperado); if (r && R >= 0) { (r.hist ||= []).push({t: new Date().toISOString(), motivo: Lg('Confirmación del importe recuperado', 'Recovered amount confirmed'), antes: snap(r)}); liquidar(r, 'finalizada', R); r.fechaFin = d.fechaFin || hoy(); guardarB(); pon(Lg(`Listo: resultado neto ${money(neto(r), b, true)}.`, `Done: net ${money(neto(r), b, true)}.`), 'ok'); } }
    else if (k === 'fix') {
      const r = b.reg.find((x) => x.t === f.dataset.t), imp = num(d.importe), R = d.recuperado === '' ? NaN : num(d.recuperado);
      if (!r || !(imp > 0) || (d.motivo || '').trim().length < 3) { pon(Lg('Falta el motivo o el importe no es válido.', 'Missing reason or invalid amount.'), 'err'); }
      else if (d.est === 'finalizada' && !(R >= 0)) pon(Lg('Para una operación finalizada, cargá el importe recuperado.', 'Enter the recovered amount.'), 'err');
      else { (r.hist ||= []).push({t: new Date().toISOString(), motivo: d.motivo.trim(), antes: snap(r)}); r.fecha = d.fecha || r.fecha; r.partido = d.partido.trim() || r.partido; const cambioImp = Math.abs(imp - r.importe) > 1e-9; r.importe = imp; if (cambioImp && r.monedaOrig) { r.importeOrig = Math.round((imp / r.tc) * 100) / 100; } r.ref = (d.ref || '').trim().slice(0, 40); r.nota = (d.nota || '').trim().slice(0, 200); liquidar(r, d.est, R); if (d.est === 'finalizada' && !r.fechaFin) r.fechaFin = hoy(); guardarB(); pon(Lg('Corrección guardada en el historial de la operación.', 'Correction saved in the operation history.'), 'ok'); }
    }
    else if (k === 'lim') { const pa = b.lim.pausaHasta && b.lim.pausaHasta >= hoy() ? b.lim.pausaHasta : ''; /* una pausa activa no se acorta: solo se puede extender */ b.lim = Object.assign({}, b.lim, {importeMes: Math.max(0, num(d.importeMes) || 0), perdidaMes: Math.max(0, num(d.perdidaMes) || 0), pausaHasta: pa && (d.pausaHasta || '') < pa ? pa : (d.pausaHasta || '')}); const p = P(); p.minDia = Math.max(0, Math.min(1440, Math.round(num(d.minDia) || 0))); p.ocultar = !!d.ocultar; p.notif = !d.notif; guardarB(); pon(Lg('Límites guardados.', 'Limits saved.'), 'ok'); }
    else if (k === 'cfg') {
      const p = P(), mon = d.moneda || b.moneda, hayDatos = b.reg.length || b.mov.length || b.inicial > 0;
      if (mon !== b.moneda && hayDatos) {
        const tc = num(d.tc); if (!(tc > 0) || !d.fechaTc) { pon(Lg(`Para pasar de ${b.moneda} a ${mon} con datos cargados, poné el tipo de cambio y su fecha: se convierten todos los importes y queda registrado.`, `Enter the exchange rate and its date to convert.`), 'err'); A.rerender(); return; }
        if (!confirm(Lg(`Se van a convertir todos tus importes de ${b.moneda} a ${mon} multiplicando por ${tc}. Queda en el libro. ¿Seguir?`, `All amounts will be converted from ${b.moneda} to ${mon} × ${tc}. Continue?`))) return;
        const c2 = (v) => Math.round(v * tc * 100) / 100;
        b.inicial = c2(b.inicial); for (const m of b.mov) m.importe = c2(m.importe); for (const r of b.reg) { r.importe = c2(r.importe); if (r.devuelto != null) r.devuelto = c2(r.devuelto); }
        b.lim.importeMes = c2(b.lim.importeMes || 0); b.lim.perdidaMes = c2(b.lim.perdidaMes || 0);
        (b.conversiones ||= []).push({t: new Date().toISOString(), de: b.moneda, a: mon, tc, fechaTc: d.fechaTc, fecha: hoy()});
      } else if (d.inicial !== '' && num(d.inicial) >= 0) b.inicial = num(d.inicial);
      b.moneda = mon;
      Object.assign(p, {nombre: (d.nombre || '').trim().slice(0, 40), pais: d.pais || '', idioma: d.idioma || 'es', periodo: d.periodo || '30', fin: !!d.fin, inicioFecha: d.inicioFecha || p.inicioFecha || ''});
      if (d.adulto && !p.adulto) adultoOk();
      guardarB(); pon(Lg('Configuración guardada.', 'Settings saved.'), 'ok');
    }
    A.rerender();
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-ptmas],[data-ptmascerrar],[data-ptanab],[data-ptopab],[data-ptopan],[data-ptmovfix],[data-ptmovdel],[data-ptopdel],[data-ptanular],[data-ptlimpiar],[data-ptpag],[data-ptgyp],[data-ptcalv],[data-ptcalmov],[data-ptcalhoy],[data-ptdia],[data-ptmes],[data-ptrapido],[data-ptexp],[data-ptborrar],[data-ptbaja],[data-pttodo],[data-ptir],[data-ptprev]');
    if (!t || !t.closest('.ptl, .adi')) return;
    const D = t.dataset, b = B();
    if (D.ptir) { U.ptScroll = D.ptir; if (location.hash === '#portal-boletas') { const el = document.getElementById(D.ptir); if (el) { e.preventDefault(); el.scrollIntoView({block: 'start'}); const i = el.querySelector('input,select'); if (i) i.focus({preventScroll: true}); } } return; }
    if (D.ptmascerrar != null) { U.ptMas = false; return; }
    if (D.ptmas != null) U.ptMas = !U.ptMas;
    else if (D.ptprev != null) { U.ptPrev = D.ptprev; FICT = null; if (!D.ptprev) { location.hash = '#admin-intel'; return; } }
    else if (D.ptanab) U.ptAnAb = U.ptAnAb === D.ptanab ? '' : D.ptanab;
    else if (D.ptopab) U.ptOpAb = U.ptOpAb === D.ptopab ? '' : D.ptopab;
    else if (D.ptopan) { U.ptOpAn = D.ptopan; U.ptScroll = 'pt-opform'; return; }
    else if (D.ptmovfix != null) U.ptMovFix = D.ptmovfix;
    else if (D.ptmovdel) { if (prev()) return; const motivo = prompt(Lg('Motivo para borrar este movimiento (queda registrado):', 'Reason to delete this movement:')); if (!motivo || motivo.trim().length < 3) return; const m = b.mov.find((x) => x.t === D.ptmovdel); if (m) { (b.bitacora ||= []).push({t: new Date().toISOString(), que: 'movimiento', motivo: motivo.trim(), antes: m}); b.mov = b.mov.filter((x) => x !== m); guardarB(); pon(Lg('Movimiento borrado. Queda la constancia con el motivo.', 'Movement deleted, with a record of the reason.'), 'ok'); } U.ptMovFix = ''; }
    else if (D.ptopdel) { if (prev()) return; const motivo = prompt(Lg('Motivo para borrar esta operación (queda registrado):', 'Reason to delete this operation:')); if (!motivo || motivo.trim().length < 3) return; const r = b.reg.find((x) => x.t === D.ptopdel); if (r) { (b.bitacora ||= []).push({t: new Date().toISOString(), que: 'operacion', motivo: motivo.trim(), antes: r}); b.reg = b.reg.filter((x) => x !== r); guardarB(); pon(Lg('Operación borrada. Queda la constancia con el motivo.', 'Operation deleted, with a record.'), 'ok'); } U.ptOpAb = ''; }
    else if (D.ptanular) { if (prev()) return; const r = b.reg.find((x) => x.t === D.ptanular); if (r && confirm(Lg('¿Marcar la operación como anulada? (te devolvieron el importe)', 'Mark as void?'))) { (r.hist ||= []).push({t: new Date().toISOString(), motivo: Lg('Marcada anulada', 'Marked void'), antes: snap(r)}); liquidar(r, 'anulada'); r.fechaFin = hoy(); guardarB(); } }
    else if (D.ptlimpiar) { U[D.ptlimpiar] = {}; U.ptHPag = 0; }
    else if (D.ptpag != null) U.ptHPag = Math.max(0, Number(D.ptpag));
    else if (D.ptgyp) U.ptGyP = D.ptgyp;
    else if (D.ptcalv) U.ptCal = Object.assign({f: hoy()}, U.ptCal, {v: D.ptcalv});
    else if (D.ptcalmov) { const C = U.ptCal || {v: 'mes', f: hoy()}, n = Number(D.ptcalmov), d0 = new Date((C.f || hoy()) + 'T12:00:00'); if (C.v === 'anio') d0.setFullYear(d0.getFullYear() + n); else if (C.v === 'mes') { d0.setDate(1); d0.setMonth(d0.getMonth() + n); } else d0.setDate(d0.getDate() + (C.v === 'semana' ? 7 : 1) * n); U.ptCal = Object.assign({}, C, {f: d0.toISOString().slice(0, 10)}); }
    else if (D.ptcalhoy) U.ptCal = Object.assign({v: 'mes'}, U.ptCal, {f: hoy(), sel: hoy()});
    else if (D.ptdia) U.ptCal = Object.assign({v: 'mes', f: hoy()}, U.ptCal, {sel: D.ptdia});
    else if (D.ptmes) U.ptCal = {v: 'mes', f: D.ptmes};
    else if (D.ptrapido) { const h = hoy(); U.ptInf = D.ptrapido === 'mes' ? {desde: h.slice(0, 8) + '01', hasta: h} : D.ptrapido === 'anio' ? {desde: h.slice(0, 5) + '01-01', hasta: h} : {desde: '2000-01-01', hasta: h}; }
    else if (D.pttodo) U.ptLibroTodo = !U.ptLibroTodo;
    else if (D.ptexp) { const dat = {exportado: new Date().toISOString(), version: VERSION, nota: 'Datos personales de AnalyticData: capital, operaciones declaradas, movimientos, límites, preferencias, análisis guardados y diario de análisis.', banca: B(), analisis_guardados: datos().G, tiempo_de_uso: LSg(KT, {}), diario_de_analisis: (window.ADX.perfil && window.ADX.perfil.diario()) || [], perfil_preferencias: (window.ADX.perfil && window.ADX.perfil.leer()) || null}; bajar('mis-datos-analyticdata.json', JSON.stringify(dat, null, 1), 'application/json'); return; }
    else if (D.ptborrar) {
      if (prev()) return; const q = D.ptborrar;
      const txt = q === 'ops' ? Lg('¿Borrar todas tus operaciones y movimientos? La configuración queda.', 'Delete all operations and movements?') : q === 'an' ? Lg('¿Borrar todos tus análisis guardados?', 'Delete all saved analyses?') : Lg('¿Borrar TODOS tus datos personales (capital, operaciones, movimientos, análisis, diario, preferencias y tiempo de uso), acá y en tu cuenta? No se puede deshacer.', 'Delete ALL your personal data here and in your account? Cannot be undone.');
      if (!confirm(txt)) return;
      if (q === 'ops' || q === 'todo') { b.reg = []; b.mov = []; b.bitacora = []; }
      if (q === 'todo') { const pa = b.lim && b.lim.pausaHasta && b.lim.pausaHasta >= hoy() ? b.lim.pausaHasta : ''; /* borrar los datos no levanta una pausa activa (semana 8, 23-dic) */ b.inicial = 0; b.conversiones = []; b.portal = {}; b.lim = {perdidaMes: 0, importeMes: 0, pausaHasta: pa, ocultarCuotas: false}; delete b.prot; try { localStorage.removeItem(KT); localStorage.removeItem('ad_banca_sync'); } catch (err) { /* nada */ } }
      if (q === 'an' || q === 'todo') { ponG([]); SYA.ultimo = null; }
      if (q === 'todo' && window.ADX.perfil && window.ADX.perfil.vaciarDiario) window.ADX.perfil.vaciarDiario();   /* V18: "borrar todo" también borra el diario de análisis */
      guardarB();
      if (q === 'todo' && sesReal()) CU().rest('rpc/borrar_mis_datos', {metodo: 'POST', cuerpo: {}}).then(() => { pon(Lg('Listo: se borraron tus datos en este navegador y en tu cuenta.', 'Done: data deleted here and in your account.'), 'ok'); A.rerender(); }).catch(() => { pon(Lg('Se borró en este navegador. En la cuenta se borra cuando la administración active el SQL 012; mientras tanto, la próxima sincronización sube los datos vacíos.', 'Deleted in this browser.'), 'warn'); A.rerender(); });
      else pon(Lg('Listo: datos borrados.', 'Done: data deleted.'), 'ok');
    }
    else if (D.ptbaja) { if (!sesReal()) return; if (D.ptbaja === 'pedir' && !confirm(Lg('¿Pedir la baja de tu cuenta? Se borrarán la cuenta y todos sus datos cuando la administración la complete.', 'Request account deletion?'))) return; CU().rest('rpc/solicitar_baja', {metodo: 'POST', cuerpo: {p_cancelar: D.ptbaja === 'cancelar'}}).then((r) => { BJ.estado = r || ''; pon(r === 'pendiente' ? Lg('Pedido de baja registrado.', 'Deletion request recorded.') : Lg('Pedido de baja cancelado.', 'Deletion request cancelled.'), 'ok'); A.rerender(); }).catch(() => { pon(Lg('No se pudo registrar el pedido (falta el SQL 012 en el servidor).', 'Could not record the request.'), 'err'); A.rerender(); }); return; }
    A.rerender();
  });
  document.addEventListener('change', (e) => {
    const s = e.target; if (!s || !s.dataset || !s.dataset.ptopsel) return;
    U.ptOpAn = s.value; A.rerender(); setTimeout(() => { const el = document.getElementById('pt-opform'); if (el) el.scrollIntoView({block: 'start'}); }, 0);
  });

  /* ================= análisis en la cuenta (SQL 012, tabla analisis_usuario) ================= */
  const SYA = {estado: 'sin', ultimo: null, inicio: false};
  async function syncAn() {
    const sr = sesReal(); if (!sr || !sr.fan_id || prev()) { SYA.inicio = false; return; }
    const crudo = () => { try { return localStorage.getItem(KG) || '[]'; } catch (e) { return '[]'; } };
    try {
      if (!SYA.inicio) {
        SYA.inicio = true;
        const f = await CU().rest('analisis_usuario?select=datos,actualizado&limit=1'), srv = (f && f[0] && Array.isArray(f[0].datos)) ? f[0].datos : [];
        const m = new Map(); for (const g of srv) if (g && g.id) m.set(g.id, g); for (const g of leeG()) if (g && g.id) m.set(g.id, g);
        const U0 = [...m.values()].sort((a, z) => (a.creado < z.creado ? -1 : 1)).slice(-200);
        if (JSON.stringify(U0) !== crudo()) LSp(KG, U0);
      }
      const c = crudo(); if (c === SYA.ultimo) return;
      await CU().rest('analisis_usuario?on_conflict=user_id', {metodo: 'POST', cuerpo: {datos: JSON.parse(c)}, extra: {Prefer: 'resolution=merge-duplicates,return=minimal'}});
      SYA.ultimo = c; SYA.estado = 'ok';
    } catch (e) { SYA.estado = /analisis_usuario|PGRST205|42P01|404/i.test(String(e && e.message) + (e && (e.code || e.status) || '')) ? 'sin_sql' : 'error'; }
  }
  setInterval(() => { if (sesReal() && SYA.estado !== 'sin_sql') syncAn(); else if (!sesReal()) { SYA.inicio = false; SYA.ultimo = null; } }, 6000);

  /* ================= tiempo de uso y avisos (punto 13) ================= */
  setInterval(() => {
    if (document.visibilityState !== 'visible' || prev()) return;
    const ok = A.cuentasV2 && A.cuentasV2.conPerfil ? A.cuentasV2.conPerfil() : !!S.cfg.sesion; if (!ok) return;
    const T = LSg(KT, {}), h = hoy(); T[h] = (T[h] || 0) + 1; for (const k of Object.keys(T)) if (k < sumaD(h, -60)) delete T[k]; LSp(KT, T);
  }, 60000);
  /* uso anónimo por tipo de dispositivo (evento_uso, sin datos personales), una vez por sesión del navegador */
  function contarDispositivo() {
    try { if (sessionStorage.getItem('pt_disp')) return; } catch (e) { return; }
    if (!real() || !CU().rest) return;
    const w = innerWidth, tipo = w < 640 ? 'movil' : w < 1100 ? 'tablet' : 'escritorio', perfil = sesReal() && sesReal().fan_id ? 'registrado' : 'invitado';
    try { sessionStorage.setItem('pt_disp', '1'); } catch (e) { /* nada */ }
    CU().rest('rpc/contar_uso', {metodo: 'POST', cuerpo: {p_ruta: 'disp:' + tipo, p_comp: perfil}}).catch(() => {});
  }
  addEventListener('error', (ev) => { try { const L = LSg('ad_err_log', []); L.push({t: new Date().toISOString(), r: location.hash.slice(0, 40), m: String(ev.message || '').slice(0, 160), f: String(ev.filename || '').split('/').pop().slice(0, 40)}); LSp('ad_err_log', L.slice(-50)); if (real() && CU().rest) CU().rest('rpc/contar_uso', {metodo: 'POST', cuerpo: {p_ruta: 'error:' + (location.hash.slice(1).split('-')[0] || 'inicio').slice(0, 30), p_comp: ''}}).catch(() => {}); } catch (e) { /* nada */ } });

  const d0 = A.despues;
  A.despues = (v) => {
    if (typeof d0 === 'function') d0(v);
    contarDispositivo();
    document.body.classList.toggle('pt-on', v === 'portal');
    if (v === 'portal' && U.ptScroll) { const id = U.ptScroll; U.ptScroll = null; setTimeout(() => { const el = document.getElementById(id); if (el) { el.scrollIntoView({block: 'start'}); const i = el.querySelector('select,input'); if (i) i.focus({preventScroll: true}); } }, 30); }
    /* acceso al portal en el menú lateral y en el menú del celular */
    const side = document.querySelector('#side nav');
    if (side && !side.querySelector('[href="#portal"]')) { const ref = side.querySelector('[href="#cuenta"]'); const h = `<a class="it" href="#portal">${ICO.resumen}<span>${Lg('Mi portal personal', 'My personal portal')}</span></a>`; if (ref) ref.insertAdjacentHTML('beforebegin', h); else side.insertAdjacentHTML('afterbegin', h); }
    const menu = document.getElementById('menu');
    if (menu && !menu.querySelector('[href="#portal"]')) menu.insertAdjacentHTML('beforeend', `<a href="#portal">${ICO.resumen}<span>${Lg('Mi portal', 'My portal')}</span></a>`);
    /* aviso neutral de tiempo (una vez por día, respeta "desactivar avisos") */
    const p = (B().portal || {}), lim = p.minDia || 0;
    if (lim > 0 && p.notif !== false && minutosHoy() >= lim && !prev()) {
      let visto = ''; try { visto = sessionStorage.getItem('pt_aviso_t') || ''; } catch (e) { /* nada */ }
      if (visto !== hoy()) { const app = document.getElementById('app'); if (app && !app.querySelector('.pt-avt')) app.insertAdjacentHTML('afterbegin', `<p class="pt-avt" role="status">${Lg(`Llegaste al tiempo de uso que fijaste para hoy (${lim} min). Es solo un aviso.`, `You reached your daily time (${lim} min). Just a notice.`)} <button type="button" class="btn" data-ptavt="1">${Lg('Entendido', 'OK')}</button></p>`); }
    }
  };
  document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('[data-ptavt]'); if (!t) return; try { sessionStorage.setItem('pt_aviso_t', hoy()); } catch (err) { /* nada */ } const p0 = t.closest('.pt-avt'); if (p0) p0.remove(); });

  A.portal = {VERSION, cuentas, libro, liquidar, recup, estadoOp, verificarA, precision, informe, csvInforme, pdfInforme, pdfDe, frecHist, wilson, SECS: () => SECS().map(([k]) => k)};
})();
