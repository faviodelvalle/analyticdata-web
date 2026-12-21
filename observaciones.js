/* OBSERVACIONES EN VIVO · AnalyticData (ZIP Maestro V9, CH-058 a CH-061, 20-dic-2026)
   Reglas del dato en vivo, sin red y sin estado propio, para que el monitor no invente nada:
   - frescura por campo (marcador y estadísticas por separado), medida desde la última recepción válida;
   - delta por minuto solo entre lecturas seguidas de la misma fase; un contador que baja es una corrección, no un delta negativo;
   - un minuto sin lectura es un hueco (null), nunca un cero, y no se une con una línea;
   - replay: a un corte solo se ve lo que estaba disponible (available_at ≤ corte);
   - avisos con clave estable: la misma regla, partido, evento y revisión no se repite.
   Es la versión en JavaScript del núcleo de referencia de la orden; la prueba pruebas/observaciones_v9_aceptacion.js
   repite sus 24 casos. Interruptor: localStorage 'ad_flags' = {"v9": false} apaga su uso en el monitor (vuelta atrás). */
(function () {
  'use strict';
  const A = (window.ADX = window.ADX || {});
  let flags = {}; try { flags = JSON.parse(localStorage.getItem('ad_flags') || '{}') || {}; } catch (e) { flags = {}; }
  A.flags = Object.assign({v9: true}, A.flags || {}, flags);

  const ent = (x) => Number.isInteger(x);
  /* muestra: {fixture, provider, metric, side, phase, minute, revision, received, available, value} (segundos UTC) */
  function muestra(s) {
    if (!s || !ent(s.fixture) || s.fixture <= 0 || !ent(s.minute) || s.minute < 0 || !ent(s.revision) || s.revision < 0 || !(s.available >= s.received)) throw new Error('muestra inválida');
    if (s.value != null && (!ent(s.value) || s.value < 0)) throw new Error('contador inválido');
    return Object.freeze(Object.assign({}, s));
  }
  const clave = (s) => [s.fixture, s.provider, s.metric, s.side].join('|');
  const igual = (a, b) => Object.keys(a).every((k) => a[k] === b[k]) && Object.keys(b).every((k) => a[k] === b[k]);
  /* lo último conocido de cada serie a un corte; dos lecturas distintas con la misma revisión son un conflicto */
  function ultimo(filas, corte) {
    const r = new Map();
    for (const s of filas) {
      if (s.available > corte) continue;
      const k = clave(s), p = r.get(k);
      if (p && s.revision === p.revision && !igual(s, p)) throw new Error('revisión en conflicto');
      if (!p || s.revision > p.revision) r.set(k, s);
    }
    return r;
  }
  /* frescura de un campo: al_dia ≤ 1,5 × cadencia, demorado ≤ 3 ×, después desactualizado */
  function frescura(s, ahora, esperado = 60) {
    if (!s || s.value == null) return 'sin_dato';
    const edad = ahora - s.received;
    if (edad < 0 || s.available > ahora) return 'reloj_invalido';
    if (edad <= 1.5 * esperado) return 'al_dia';
    if (edad <= 3 * esperado) return 'demorado';
    return 'desactualizado';
  }
  /* misma regla con una hora ISO (lo que guarda vivo_af): edad en segundos desde la recepción */
  function frescuraHora(iso, ahoraMs = Date.now(), esperado = 60) {
    const t = iso ? Date.parse(iso) : NaN;
    if (!isFinite(t)) return {k: 'sin_dato', edad: null};
    const edad = Math.round((ahoraMs - t) / 1000);
    return {k: frescura({value: 0, received: t / 1000, available: t / 1000}, ahoraMs / 1000, esperado), edad};
  }
  function deltaMinuto(a, b) {
    if (clave(a) !== clave(b)) throw new Error('series distintas');
    if (b.revision <= a.revision) return [null, 'orden'];
    if (b.phase !== a.phase) return [null, 'fase'];
    if (b.minute - a.minute !== 1) return [null, 'intervalo'];
    if (a.value == null || b.value == null) return [null, 'sin_dato'];
    if (b.value < a.value) return [null, 'correccion'];
    return [b.value - a.value, 'observado'];
  }
  /* presupuesto: intervalo mínimo (min) para refrescar n partidos con lo que queda del día; null si no alcanza para un ciclo */
  function intervaloMinimo(n, pico = 480, quedan = 5078, lote = 1) {
    if (![n, pico, lote].every((x) => ent(x) && x > 0) || !ent(quedan) || quedan < 0) throw new Error('presupuesto inválido');
    const porCiclo = Math.ceil(n / lote), ciclos = Math.floor(quedan / porCiclo);
    return ciclos ? Math.ceil(pico / ciclos) : null;
  }
  /* avisos en orden real de disponibilidad: primer reporte y cambios de estado posteriores, sin repetir */
  function avisosEventos(eventos, corte) {
    const visto = new Map(), out = [];
    for (const e of [...eventos].sort((a, b) => a.available - b.available || a.revision - b.revision)) {
      if (e.available > corte) continue;
      if (!['reported', 'confirmed', 'retracted'].includes(e.status) || !e.stable_id) continue;
      const k = [e.fixture, e.provider, e.stable_id].join('|'), p = visto.get(k);
      if (p && e.revision <= p.revision) continue;
      visto.set(k, e);
      if (!p && e.status === 'retracted') continue;
      if (!p || p.status !== e.status) out.push([k, e.revision, e.status]);
    }
    return out;
  }

  /* ---------- para el monitor: calidad de las fotos por minuto de un partido ----------
     fotos: [[minuto, stats]] ordenadas; stats = [[tipo, local, visitante], ...] como en vivo_af_hist.
     Devuelve los minutos con lectura de 1 minuto, los huecos y las correcciones (algún contador bajó). */
  const CONTADORES = ['Total Shots', 'Shots on Goal', 'Shots insidebox', 'Corner Kicks', 'Total passes', 'Fouls', 'Yellow Cards', 'Red Cards'];
  const num = (v) => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace('%', '')); return isFinite(n) ? n : null; };
  function calidadFotos(fotos, fin) {
    const obs = new Set(), huecos = [], corr = [];
    for (let j = 1; j < fotos.length; j++) {
      const [m0, s0] = fotos[j - 1], [m1, s1] = fotos[j];
      if (m1 <= m0) continue;
      if (m1 - m0 === 1) obs.add(m1);
      const bajo = [];
      for (const k of CONTADORES) for (const i of [1, 2]) {
        const a = (s0 || []).find((z) => z[0] === k), b = (s1 || []).find((z) => z[0] === k);
        const x = a ? num(a[i]) : null, y = b ? num(b[i]) : null;
        if (x != null && y != null && y < x) bajo.push([k, i - 1, x, y]);
      }
      if (bajo.length) corr.push({m: m1, bajo});
    }
    const ult = fin || (fotos.length ? fotos[fotos.length - 1][0] : 0);
    let ini = null;
    const desde = fotos.length ? fotos[0][0] + 1 : 1;   // antes de la primera foto no hay registro: no es un hueco
    for (let t = desde; t <= ult + 1; t++) {
      const falta = t <= ult && !obs.has(t);
      if (falta && ini == null) ini = t;
      if (!falta && ini != null) { huecos.push([ini, t - 1]); ini = null; }
    }
    return {obs, huecos, corr, fin: ult};
  }
  /* comparación de ventanas (observatorio, módulo 1): delta = contador(t) − contador(t − w) solo si existen las dos fotos
     exactas y en el medio no hubo corrección; si no, null y la razón. fotos: [[minuto, stats]] ordenadas. */
  function ventana(fotos, w, k, lado) {
    if (!fotos.length) return {v: null, r: 'sin_dato'};
    const [t1, s1] = fotos[fotos.length - 1], t0 = t1 - w;
    if (t0 < 0) return {v: null, r: 'corto'};
    const f0 = fotos.find((f) => f[0] === t0);
    if (!f0) return {v: null, r: 'hueco'};
    const lee = (s) => { const z = (s || []).find((q) => q[0] === k); return z ? num(z[lado + 1]) : null; };
    const a = lee(f0[1]), b = lee(s1);
    if (a == null || b == null) return {v: null, r: 'sin_dato'};
    let prev = a;
    for (const [m, s] of fotos) { if (m <= t0 || m > t1) continue; const x = lee(s); if (x == null) continue; if (x < prev) return {v: null, r: 'correccion'}; prev = x; }
    return {v: b - a, r: 'observado', desde: t0, hasta: t1};
  }
  /* clave estable de un aviso (CH-061): regla + versión + partido + evento + revisión */
  const claveAviso = (regla, version, partido, evento, revision) => [regla, version, partido, evento, revision].join('|');

  A.obs = {ventana, muestra, ultimo, frescura, frescuraHora, deltaMinuto, intervaloMinimo, avisosEventos, calidadFotos, claveAviso, CONTADORES};
})();
