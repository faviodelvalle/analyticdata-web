/* AD DATOS EN VIVO · una sola lectura compartida (orden de FAVIO 31-dic-2026, punto 3: escalabilidad)
   Antes cada pantalla pedía por su cuenta la tabla vivo_af (hasta 3 veces por minuto, con las cuotas incluidas aunque no se mostraran).
   Ahora ligas-hoy.js, monitor.js, live-center.js y jugada.js leen por acá: un pedido por minuto y por persona, sin columnas de más.
   Ningún pedido de este archivo llega a API-Football: al proveedor solo lo consulta la función vivo-apif (reloj del servidor).

   Dos modos:
   - directo (el de hoy): lee la base de Supabase. No necesita nada nuevo en el servidor.
   - instantánea: lee archivos que el servidor arma UNA vez por minuto y que el CDN reparte a todos (SQL 022 + función vivo-apif).
     La base no recibe pedidos de visitantes. Se enciende poniendo la dirección en CFG.instantanea; vacía = directo.
   Con ?instantanea=<dirección> se prueba solo en una copia local (127.0.0.1 o localhost). */
(function () {
  'use strict';
  const CFG = window.AD_DATOS = Object.assign({
    instantanea: '',      // p. ej. https://<proyecto>.supabase.co/storage/v1/object/public/vivo  (apagada hasta el OK de FAVIO)
    loteUso: false,       // contador anónimo en un solo envío (necesita SQL 022)
  }, window.AD_DATOS || {});
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) { const q = new URLSearchParams(location.search).get('instantanea'); if (q) CFG.instantanea = q; }

  const H = 3600e3, COMPARTE = 45e3;
  const COLS = 'id,liga,estado,minuto,extra,inicio,l,v,gl,gv,hl,hv,rojas_l,rojas_v,remates_l,remates_v,a_puerta_l,a_puerta_v,xg_l,xg_v,corners_l,corners_v,posesion_l,posesion_v,ev,stats,stats_hora,actualizado';
  const OPC = ',eq,desfase_s,cuotas_act,cuotas_hora';   // columnas de los SQL 011 y 015: si faltan, se lee sin ellas
  const N = {base: 0, archivos: 0, compartidas: 0};     // para las pruebas y el panel
  const cfg = () => { const c = window.AD_CUENTAS_CONFIG; return c && c.url && c.clave ? c : null; };
  const inst = () => String(CFG.instantanea || '').replace(/\/+$/, '');

  async function pedir(url, op) { let r; try { r = await fetch(url, op); } catch (e) { throw 'red'; } if (!r.ok) throw r.status; return r.json(); }
  const base = (ruta) => { const c = cfg(); if (!c) return Promise.reject('config'); N.base++; return pedir(`${c.url}/rest/v1/${ruta}`, {headers: {apikey: c.clave}}); };
  /* todos los que leen en el mismo minuto piden la misma dirección: el CDN la busca una sola vez.
     Se resta medio minuto porque el servidor termina de escribir unos segundos después de cada minuto en punto. */
  const archivo = (n) => { N.archivos++; return pedir(`${inst()}/${n}.json?m=${Math.floor((Date.now() - 25e3) / 60e3)}`); };

  /* ---------- filas de los partidos ---------- */
  const LADO = (f, equipo) => (equipo === f.l ? 'l' : 'v');
  function completar(f) {
    /* "eventos" es un resumen de "ev" (goles, rojas y VAR): se arma acá en vez de bajarlo dos veces */
    if (f.eventos === undefined) f.eventos = Array.isArray(f.ev) ? f.ev.filter((e) => e[3] === 'Goal' || e[3] === 'Var' || (e[3] === 'Card' && /red|second yellow/i.test(e[4] || ''))).map((e) => ({m: e[0], ex: e[1], lado: LADO(f, e[2]), tipo: e[3], det: e[4], jug: e[5]})) : null;
    /* las cuotas pesan más que todo el resto junto: se piden solo si una pantalla las lee */
    if (f.cuotas_vivo === undefined) Object.defineProperty(f, 'cuotas_vivo', {configurable: true, enumerable: false, get: () => cuotasDe(f)});
    return f;
  }
  let L = {t: 0, filas: null}, pend = null, corta = false;
  function leer(maxEdad) {
    if (pend) { N.compartidas++; return pend; }
    if (L.filas && Date.now() - L.t < (maxEdad == null ? COMPARTE : maxEdad)) { N.compartidas++; return Promise.resolve(L.filas); }
    const enc = (t) => encodeURIComponent(new Date(t).toISOString());
    const ruta = () => `vivo_af?select=${COLS}${corta ? '' : OPC}&inicio=gte.${enc(Date.now() - 4 * H)}&inicio=lte.${enc(Date.now() + 3 * H)}&limit=1000`;
    const p = inst() ? archivo('ahora').then((d) => d.filas) : base(ruta()).catch((e) => { if (e === 400 && !corta) { corta = true; return base(ruta()); } throw e; });
    pend = p.then((filas) => { if (!Array.isArray(filas)) throw 'formato'; filas.forEach(completar); L = {t: Date.now(), filas}; return filas; }).finally(() => { pend = null; });
    return pend;
  }

  /* ---------- cuotas en vivo, a pedido ---------- */
  const CU = new Map();   // id -> {act, hora, t, v}
  let falta = new Set(), tCu = 0;
  function cuotasDe(f) {
    if (!f.cuotas_hora && !f.cuotas_act) return null;
    const c = CU.get(f.id);
    if ((!c || c.hora !== f.cuotas_hora) && (!c || Date.now() - c.t > 20e3)) { falta.add(f); if (!tCu) tCu = setTimeout(traerCuotas, 60); }
    return c ? c.v : null;
  }
  function traerCuotas() {
    tCu = 0; const F = [...falta]; falta = new Set(); if (!F.length) return;
    const t = Date.now(); for (const f of F) { const c = CU.get(f.id); CU.set(f.id, {hora: c && c.hora, t, v: c ? c.v : null}); }
    (inst() ? detalle().then((d) => F.map((f) => ({id: f.id, cuotas_vivo: (d.cuotas || {})[f.id] || null}))) : base(`vivo_af?select=id,cuotas_vivo&id=in.(${F.map((f) => f.id).join(',')})`)).then((R) => {
      const de = new Map(R.map((r) => [r.id, r.cuotas_vivo])); let hay = false;
      for (const f of F) { const v = de.get(f.id) || null; CU.set(f.id, {hora: f.cuotas_hora, t: Date.now(), v}); hay = hay || !!v; }
      if (hay && window.ADX && window.ADX.rerender && !document.querySelector('#app input:focus, #app select:focus, #app textarea:focus')) window.ADX.rerender();
    }).catch(() => {});
  }
  let DE = {t: 0, d: null}, pendDe = null;
  const detalle = () => (DE.d && Date.now() - DE.t < COMPARTE ? Promise.resolve(DE.d) : (pendDe ||= archivo('detalle').then((d) => { DE = {t: Date.now(), d}; return d; }).finally(() => { pendDe = null; })));

  /* ---------- historial minuto a minuto ---------- */
  /* hist.json viene por columnas: k = nombres de estadísticas; p = [[id, [[minuto, gl, gv, hora en segundos, [local, visitante, ...]], ...]], ...] */
  const abrirHist = (d) => { const o = []; for (const [id, F] of d.p || []) for (const [minuto, gl, gv, t, v] of F) { const stats = []; for (let i = 0; i < d.k.length; i++) if (v[2 * i] != null || v[2 * i + 1] != null) stats.push([d.k[i], v[2 * i], v[2 * i + 1]]); o.push({id, minuto, gl, gv, t: new Date(t * 1000).toISOString(), stats}); } return o; };
  let HI = {t: 0, filas: null}, pendHi = null;
  const histArchivo = (maxEdad) => (HI.filas && Date.now() - HI.t < maxEdad ? Promise.resolve(HI.filas) : (pendHi ||= archivo('hist').then((d) => { HI = {t: Date.now(), filas: abrirHist(d)}; return HI.filas; }).finally(() => { pendHi = null; })));
  let ultHist = 0;
  /* historial de varios partidos desde una hora. En modo instantánea se baja el archivo una vez y los minutos siguientes salen
     de las propias filas (traen el mismo dato); si hubo un corte de más de 90 s, se vuelve a bajar para no dejar huecos. */
  function hist(ids, desdeT) {
    if (!inst()) return base(`vivo_af_hist?select=id,minuto,stats,t&id=in.(${ids.join(',')})&t=gt.${encodeURIComponent(desdeT)}&order=t&limit=5000`).catch(() => []);
    const S = new Set(ids.map(Number)), seguido = Date.now() - ultHist < 90e3; ultHist = Date.now();
    if (seguido) return Promise.resolve((L.filas || []).filter((f) => S.has(Number(f.id)) && f.stats_hora && Date.parse(f.stats_hora) >= Date.parse(f.actualizado) - 5e3).map((f) => ({id: f.id, minuto: f.minuto ?? 0, stats: f.stats, t: f.stats_hora})));
    return histArchivo(COMPARTE).then((F) => F.filter((h) => S.has(Number(h.id)))).catch(() => { ultHist = 0; return []; });
  }
  /* historial de un partido: si ya no está en el archivo (terminó hace rato), se pide a la base */
  const histDe = (id) => { const dir = () => base(`vivo_af_hist?id=eq.${Number(id)}&select=minuto,gl,gv,stats,t&order=minuto`); return inst() ? histArchivo(COMPARTE).then((F) => { const x = F.filter((h) => Number(h.id) === Number(id)).sort((a, b) => a.minuto - b.minuto); return x.length ? x : dir(); }) : dir(); };
  const correcciones = (id) => (inst() ? detalle().then((d) => (d.corr || []).filter((c) => Number(c.id) === Number(id))) : base(`vivo_af_correccion?id=eq.${Number(id)}&select=recibido,minuto,tipo,campo,antes,despues&order=recibido.desc&limit=50`));

  /* ---------- partidos sueltos (una boleta puede tener alguno fuera de la ventana de 4 horas) ---------- */
  const SU = new Map();   // id -> {t, f}
  const FIN = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO', 'CANC', 'ABD']);
  function porId(ids) {
    return leer().then((F) => {
      const de = new Map(F.map((f) => [Number(f.id), f])), fuera = ids.map(Number).filter((i) => !de.has(i));
      const pedirlos = fuera.filter((i) => { const s = SU.get(i); return !s || (!(s.f && FIN.has(s.f.estado)) && Date.now() - s.t > 10 * 60e3); });
      const listo = () => ids.map(Number).map((i) => de.get(i) || (SU.get(i) || {}).f).filter(Boolean);
      if (!pedirlos.length) return listo();
      return base(`vivo_af?select=${COLS}&id=in.(${pedirlos.join(',')})`).then((R) => { const m = new Map(R.map((f) => [Number(f.id), completar(f)])); for (const i of pedirlos) SU.set(i, {t: Date.now(), f: m.get(i) || null}); return listo(); });
    });
  }

  /* ---------- contador anónimo de uso: junta las pantallas vistas y las manda en un solo envío ---------- */
  let uso = {}, tUso = 0;
  function mandarUso() {
    clearTimeout(tUso); tUso = 0; const c = cfg(), p = uso; uso = {}; if (!c || !Object.keys(p).length) return;
    fetch(`${c.url}/rest/v1/rpc/contar_uso_lote`, {method: 'POST', keepalive: true, headers: {apikey: c.clave, 'Content-Type': 'application/json'}, body: JSON.stringify({p: Object.entries(p).map(([k, n]) => [...k.split('|'), n])})}).catch(() => {});
  }
  function contar(ruta, comp) { if (!CFG.loteUso) return false; const k = String(ruta).replace(/\|/g, '/') + '|' + String(comp || '').replace(/\|/g, '/'); uso[k] = (uso[k] || 0) + 1; if (!tUso) tUso = setTimeout(mandarUso, 60e3); return true; }
  addEventListener('pagehide', mandarUso);

  window.AD_VIVO = {leer, porId, hist, histDe, correcciones, contar, cuenta: () => ({...N}), modo: () => (inst() ? 'instantanea' : 'directo')};
})();
