/* CÓMO LLEGA CADA EQUIPO (momento) · AD Analytics, pedido de FAVIO 2026-12-04
   Indicador propio, hecho solo con la base de AnalyticData: últimos partidos jugados ANTES de la fecha pedida.
   Cuatro piezas a la vista: puntos contra lo esperado por el modelo (tiene en cuenta la dificultad del rival),
   tendencia (últimos 4 contra los 4 anteriores), racha y diferencia de gol. Es contexto, no una predicción.
   API para Tactical y otros módulos: window.ADX.momento(idEquipo, fechaISO?) -> objeto (ver abajo) o null. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V) return;
  const {S, V, esc} = A;
  const N = 8;                       // partidos que mira
  const fin = (p) => p.st === 'FINISHED' && p.gl != null;
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 1) => (x == null || !isFinite(x) ? '—' : x.toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const sg = (x, d = 1) => (x == null || !isFinite(x) ? '—' : (x > 0 ? '+' : '') + nf(x, d));
  const nomEq = (id) => (typeof id === 'string' && /^s./.test(id) ? esc(id.slice(1)) : esc((S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || String(id)));

  /* índice por equipo: sus partidos jugados, del más reciente al más viejo (se arma una vez) */
  let IX = null, IXn = 0;
  const indice = () => {
    if (IX && IXn === (S.P || []).length) return IX;
    IX = new Map(); IXn = (S.P || []).length;
    for (const p of S.P || []) if (fin(p)) for (const t of [p.l, p.v]) { if (!IX.has(t)) IX.set(t, []); IX.get(t).push(p); }
    for (const L of IX.values()) L.sort((a, b) => b.f.localeCompare(a.f));
    return IX;
  };

  /* filas de selecciones (base martj42): esperado por el Elo de cada selección antes del partido */
  function filasSel(nombre, hasta) {
    const SEL = S.SEL; if (!SEL || !SEL.P || !SEL.modelo) return null;
    const pr = (a, b, neu) => SEL.modelo.tramos[Math.max(-12, Math.min(12, Math.round((a - b + (neu ? 0 : 100)) / 50)))];
    return SEL.P.filter((p) => (p.l === nombre || p.v === nombre) && p.gl != null && p.f < hasta).sort((a, b) => b.f.localeCompare(a.f)).slice(0, N).map((p) => {
      const loc = p.l === nombre, gf = loc ? p.gl : p.gv, gc = loc ? p.gv : p.gl, q = p.el && p.ev ? (loc ? pr(p.el, p.ev, p.neu) : (t => [t[2], t[1], t[0]])(pr(p.el, p.ev, p.neu))) : null;
      return {id: null, f: p.f, c: p.t && p.t.n, loc, rival: loc ? p.v : p.l, gf, gc, pts: gf > gc ? 3 : gf === gc ? 1 : 0, xp: q ? 3 * q[0] + q[1] : null, r: gf > gc ? 'V' : gf === gc ? 'E' : 'D'};
    });
  }
  function filasClub(tid, hasta) {
    return (indice().get(tid) || []).filter((p) => p.f < hasta).slice(0, N).map((p) => {
      const loc = p.l === tid, gf = loc ? p.gl : p.gv, gc = loc ? p.gv : p.gl, pts = gf > gc ? 3 : gf === gc ? 1 : 0;
      let xp = null;
      if (p.m && p.m.p1 != null) { const s = p.m.p1 + p.m.px + p.m.p2; xp = (3 * (loc ? p.m.p1 : p.m.p2) + p.m.px) / s; }
      return {id: p.id, f: p.f, c: p.c, loc, rival: loc ? p.v : p.l, gf, gc, pts, xp, r: gf > gc ? 'V' : gf === gc ? 'E' : 'D'};
    });
  }
  /* momento(id de club o 's' + nombre de selección en inglés, fecha ISO opcional: cuenta solo partidos anteriores) */
  function momento(tid, antes) {
    if (!S.P || tid == null || tid === '') return null;
    const hasta = antes || new Date().toISOString(), esSel = typeof tid === 'string' && /^s./.test(tid);
    const filas = esSel ? filasSel(tid.slice(1), hasta.slice(0, 10)) : filasClub(+tid, hasta);
    if (!filas) return {n: 0, insuficiente: true, sinDatos: true};
    if (filas.length < 4) return {n: filas.length, insuficiente: true};
    const conM = filas.slice(0, 6).filter((x) => x.xp != null);
    const sobre = conM.length >= 3 ? conM.reduce((a, x) => a + x.pts - x.xp, 0) / conM.length : null;   // puntos por partido sobre lo esperado
    const ppg = (xs) => (xs.length ? xs.reduce((a, x) => a + x.pts, 0) / xs.length : null);
    const rec = filas.slice(0, 4), ant = filas.slice(4, 8);
    const tend = ant.length >= 3 ? ppg(rec) - ppg(ant) : null;
    const dg5 = filas.slice(0, 5).reduce((a, x) => a + x.gf - x.gc, 0) / Math.min(5, filas.length);
    let racha = 0; const r0 = filas[0].r;
    if (r0 === 'D') { for (const x of filas) { if (x.r === 'V') break; racha--; } }       // partidos sin ganar
    else { for (const x of filas) { if (x.r === 'D') break; racha++; } }                   // partidos sin perder
    /* puntaje 0-100: 50 = llega como se esperaba. Pesos fijos y públicos. */
    const z = 0.9 * (sobre ?? 0) + 0.25 * (tend ?? 0) + 0.2 * dg5;
    const puntaje = Math.round(50 + 50 * Math.tanh(z));
    const etiqueta = puntaje >= 72 ? 'Llega muy bien' : puntaje >= 58 ? 'Llega bien' : puntaje > 42 ? 'Llega normal' : puntaje > 28 ? 'Llega mal' : 'Llega muy mal';
    const direccion = tend == null ? 'sin tendencia' : tend >= 0.75 ? 'levantando' : tend <= -0.75 ? 'en caída' : 'estable';
    return {equipo: tid, seleccion: esSel, hasta, n: filas.length, nModelo: conM.length, puntaje, etiqueta, direccion, sobre, tend, dg5, racha,
      ppgRec: ppg(rec), ppgAnt: ppg(ant), ultimos: filas,
      metodo: 'AD momento v1: 50 + 50·tanh(0,9·puntos sobre lo esperado + 0,25·tendencia + 0,2·diferencia de gol), últimos 8 partidos anteriores a la fecha',
      fuente: esSel ? 'martj42/international_results (CC0); esperado según el Elo propio de selecciones' : 'football-data.org (plan gratuito); esperado según el modelo AnalyticData'};
  }
  A.momento = momento;
  /* formato pedido por AD Tactical: estado 'racha' | 'levantando' | 'irregular' | 'caida' | 'sin_datos' */
  A.momentoEquipo = (clave, fechaHasta) => {
    const m = momento(clave, fechaHasta);
    if (!m || m.insuficiente) return {estado: 'sin_datos', texto: m && m.n ? `Solo ${m.n} partidos previos en la base` : 'Sin partidos en la base', ultimos: [], muestra: m ? m.n : 0, metodo: 'AD momento v1', fuente: 'AnalyticData'};
    const estado = m.direccion === 'levantando' ? 'levantando' : m.direccion === 'en caída' ? 'caida' : m.puntaje >= 58 ? 'racha' : m.puntaje <= 42 ? 'caida' : 'irregular';
    return {estado, texto: `${m.etiqueta} (${m.puntaje}/100, ${m.direccion})`, puntaje: m.puntaje, etiqueta: m.etiqueta, direccion: m.direccion, racha: m.racha,
      ultimos: m.ultimos.map((x) => ({fecha: x.f.slice(0, 10), rival: x.rival, gf: x.gf, ga: x.gc, res: x.r, local: x.loc})), muestra: m.n, metodo: m.metodo, fuente: m.fuente};
  };

  const COLOR = (v) => (v >= 58 ? 'var(--pos,#22C55E)' : v > 42 ? '#94a3b8' : 'var(--neg,#EF4444)');
  const flecha = (d) => (d === 'levantando' ? '↗' : d === 'en caída' ? '↘' : '→');
  const rachaTxt = (r) => (r > 0 ? `${r} sin perder` : r < 0 ? `${-r} sin ganar` : '—');

  function tarjeta(tid, antes) {
    const m = momento(tid, antes);
    if (!m || m.sinDatos) return '';
    if (m.insuficiente) return `<div class="mom-c"><div class="mom-h"><b>${nomEq(tid)}</b></div><p class="nota">Menos de 4 partidos previos en la base: no alcanza para medir cómo llega.</p></div>`;
    const u = m.ultimos.slice(0, 5).reverse().map((x) => `<span class="mom-r ${x.r}" title="${esc(x.f.slice(0, 10))} · ${x.loc ? 'local' : 'visitante'} · ${x.gf}-${x.gc}">${x.r}</span>`).join('');
    return `<div class="mom-c"><div class="mom-h"><b>${nomEq(tid)}</b><span class="mom-e" style="color:${COLOR(m.puntaje)}">${m.etiqueta} <span aria-hidden="true">${flecha(m.direccion)}</span></span></div>
      <div class="mom-b" role="img" aria-label="Puntaje de momento ${m.puntaje} de 100"><i style="width:${m.puntaje}%;background:${COLOR(m.puntaje)}"></i><em style="left:50%"></em></div>
      <div class="mom-n"><b>${m.puntaje}</b><small>/100 · 50 = como se esperaba</small><span class="mom-u">${u}</span></div>
      <dl class="mom-d">
        <dt>Puntos sobre lo esperado</dt><dd>${m.sobre == null ? '—' : sg(m.sobre, 2) + ' por partido'}<small>${m.nModelo} partidos con probabilidad del modelo</small></dd>
        <dt>Tendencia</dt><dd>${m.direccion}<small>${nf(m.ppgRec, 2)} pts por partido en los últimos 4${m.ppgAnt != null ? `, ${nf(m.ppgAnt, 2)} en los 4 anteriores` : ''}</small></dd>
        <dt>Racha</dt><dd>${rachaTxt(m.racha)}</dd>
        <dt>Diferencia de gol</dt><dd>${sg(m.dg5, 1)} por partido<small>últimos ${Math.min(5, m.n)}</small></dd>
      </dl></div>`;
  }

  function seccion(ids, antes, titulo) {
    return `<section class="pan mom" id="momento"><h2 style="margin-top:0">${titulo} <span class="tag">indicador propio</span></h2>
      <p class="sub">Cómo viene cada equipo según sus últimos ${N} partidos en la base, todos anteriores a esta fecha. Lo más importante es si sacó más o menos puntos de los que el modelo le daba en cada partido (en selecciones, según el Elo): así ganarle al último no vale lo mismo que ganarle al puntero.</p>
      <div class="mom-g">${ids.map((id) => tarjeta(id, antes)).join('')}</div>
      <p class="nota"><span>Método: puntaje = 50 + 50 × tanh(0,9 × puntos sobre lo esperado en los últimos 6 + 0,25 × tendencia + 0,2 × diferencia de gol en los últimos 5). 72 o más: muy bien · 58 a 71: bien · 43 a 57: normal · 29 a 42: mal · 28 o menos: muy mal. Tendencia: "levantando" o "en caída" si los últimos 4 suman 0,75 puntos por partido más o menos que los 4 anteriores. Incluye todas las competiciones de la base; no incluye lesiones, cambios de técnico ni noticias.</span> <span>${MOM_ESTUDIO}</span> <span>Es contexto para el análisis, no una predicción ni una recomendación.</span></p></section>`;
  }
  /* resultado del estudio de validación (ver docs/MOMENTO_EQUIPO.md) */
  const MOM_ESTUDIO = 'Control (2026-12-04): en 4.564 partidos de validación desde julio de 2025, la diferencia de momento entre los dos equipos no anticipó el resultado más allá de lo que ya da el modelo (correlación −0,02), porque el modelo ya incorpora la forma. Por eso el momento describe cómo llega cada equipo pero no cambia las probabilidades.';

  const CSS = `.mom-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}
.mom-c{background:#131D33;border:1px solid var(--brd,#334155);border-radius:12px;padding:12px 14px;min-width:0}
.mom-h{display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap}.mom-h b{font:700 15px Inter,sans-serif;overflow-wrap:anywhere}
.mom-e{font:800 15px Montserrat,Inter,sans-serif}
.mom-b{position:relative;height:8px;border-radius:99px;background:#1E293B;margin:10px 0 6px;overflow:hidden}.mom-b i{display:block;height:100%;border-radius:99px}.mom-b em{position:absolute;top:0;bottom:0;width:2px;background:#e2e8f0aa}
.mom-n{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.mom-n b{font:800 24px Montserrat,Inter,sans-serif}.mom-n small{color:#8c9ab6;font-size:12px}
.mom-u{margin-left:auto;display:inline-flex;gap:3px}.mom-r{width:20px;height:20px;border-radius:5px;display:grid;place-items:center;font:800 10.5px Inter,sans-serif;color:#fff}
.mom-r.V{background:#1a9e52}.mom-r.E{background:#56637f}.mom-r.D{background:#d43049}
.mom-d{display:grid;grid-template-columns:minmax(0,auto) minmax(0,1fr);gap:6px 12px;margin:10px 0 0;font-size:13.5px}.mom-d dt{color:#b9c6e2}.mom-d dd{margin:0;text-align:right;font-weight:700}
.mom-d dd small{display:block;font-weight:400;color:#8c9ab6;font-size:11.5px}
@media(max-width:420px){.mom-d{grid-template-columns:1fr}.mom-d dd{text-align:left}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  /* en el partido: pestaña Forma y resumen */
  const vP = V.partido;
  if (typeof vP === 'function') V.partido = (arg, ...r) => {
    const h = vP(arg, ...r);
    try {
      const p = S.byId && S.byId.get(+String(arg).split('/')[0]); if (!p || !p.l || !p.v) return h;
      const sec = seccion([p.l, p.v], p.f, 'Cómo llega cada equipo');
      const k = S.ui && S.ui.tab === 'forma' ? h.lastIndexOf('<div class="vs2">') : -1;   // la pestaña Forma va al final (la caja de contexto también usa vs2)
      if (k >= 0) return h.slice(0, k) + sec + h.slice(k);
      if (h.includes('<section class="pan rs-cal">')) return h.replace('<section class="pan rs-cal">', `<div style="grid-column:1/-1">${sec}</div><section class="pan rs-cal">`);
    } catch (e) { console.error('momento', e); }
    return h;
  };
  /* en la ficha de la selección */
  const vS = V.seleccion;
  if (typeof vS === 'function') V.seleccion = (arg, ...r) => {
    const h = vS(arg, ...r);
    try { const nombre = decodeURIComponent(String(arg).split('/')[0]); if (!S.SEL || !S.SEL.P || !S.SEL.P.some((p) => p.l === nombre || p.v === nombre)) return h;
      return h + `<div style="margin-top:12px">${seccion(['s' + nombre], null, 'Cómo llega hoy')}</div>`; } catch (e) { return h; }
  };
  /* en la ficha del equipo */
  const vE = V.equipo;
  if (typeof vE === 'function') V.equipo = (tid, ...r) => {
    const h = vE(tid, ...r);
    try { return h + `<div style="margin-top:12px">${seccion([+tid], null, 'Cómo llega hoy')}</div>`; } catch (e) { return h; }
  };
})();
