/* LIVE MATCH CENTER · AD Analytics (FAVIO 8-dic-2026 15:27: "algo realmente lindo, estético, moderno, futurista y que tenga todos estos datos").
   Piso visual: las 5 imágenes de FAVIO (sus números son ilustrativos). Datos reales: vivo_af (Supabase, cada 1 minuto, función vivo-apif con
   API-Football Pro), data/fichas_af.json (previa, alineaciones, forma, estadio, árbitro) y data/ligas_hoy.json.
   - #envivo            → tarjetas de los partidos en juego, los que empiezan en 3 horas y los terminados hace poco.
   - #envivo-<id API>   → Live Match Center del partido: marcador, goles, filtros por período, tabla comparativa con barras,
                          eventos filtrables, 1X2 en vivo (componente del Plan Maestro: ADX.jugada.evol1x2), proyección,
                          información, actualización, calidad de datos y presupuesto de API.
   Filtros por período: restan dos fotos de las estadísticas acumuladas. Las fotos salen de la tabla vivo_af_hist (SQL 010) y,
   mientras tanto, de las que guarda este navegador cada minuto que la página está abierta. Sin claves en el frontend (solo la publicable). */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V) return;
  const esc = A.esc || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const nf = (n, d = 0) => Number(n).toLocaleString(loc(), {maximumFractionDigits: d});
  const hora = (iso) => new Date(iso).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const num = (v) => (v == null || v === '' ? null : typeof v === 'string' ? parseFloat(v) : v);
  const VIVO = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP']);
  const FIN = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);
  const ESTADO = {NS: 'Programado', '1H': 'Primer tiempo', HT: 'Entretiempo', '2H': 'Segundo tiempo', ET: 'Alargue', BT: 'Descanso del alargue', P: 'Penales', FT: 'Final', AET: 'Final con alargue', PEN: 'Final por penales', PST: 'Postergado', SUSP: 'Suspendido', INT: 'Interrumpido', LIVE: 'En juego'};
  const ST = [['Ball Possession', 'Posesión', 'pct'], ['expected_goals', 'xG (goles esperados)', 'dec'], ['Total Shots', 'Remates'], ['Shots on Goal', 'Remates al arco'], ['Shots off Goal', 'Remates afuera'],
    ['Blocked Shots', 'Remates bloqueados'], ['Shots insidebox', 'Remates dentro del área'], ['Shots outsidebox', 'Remates fuera del área'], ['Corner Kicks', 'Córners'], ['Yellow Cards', 'Tarjetas amarillas'],
    ['Red Cards', 'Tarjetas rojas'], ['Fouls', 'Faltas'], ['Offsides', 'Fuera de juego'], ['Goalkeeper Saves', 'Atajadas'], ['Total passes', 'Pases'], ['Passes accurate', 'Pases precisos'], ['Passes %', 'Precisión de pases', 'pct'], ['goals_prevented', 'Goles evitados', 'dec']];
  const PERIODOS = [['todo', 'Partido completo'], ['t1', 'Primer tiempo'], ['t2', 'Segundo tiempo'], ['u5', 'Últimos 5 min'], ['u10', 'Últimos 10 min'], ['u15', 'Últimos 15 min'], ['u20', 'Últimos 20 min']];
  const EVF = [['todos', 'Todos'], ['gol', 'Goles'], ['tarjeta', 'Tarjetas'], ['cambio', 'Cambios'], ['var', 'VAR']];
  const ui = {per: 'todo', ev: 'todos'};

  /* ---------- fotos de estadísticas por minuto ---------- */
  const FOTOS = new Map();   // id -> Map(minuto -> {gl, gv, stats})
  const LS = 'ad_vivo_fotos';
  try { const g = JSON.parse(localStorage.getItem(LS) || '{}'); for (const [id, ms] of Object.entries(g)) FOTOS.set(Number(id), new Map(ms.map((x) => [x[0], {gl: x[1], gv: x[2], stats: x[3]}]))); } catch (e) { /* vacío */ }
  function guardarFotos() {
    try { const o = {}; const corte = Date.now() - 2 * 864e5; for (const [id, m] of FOTOS) { const arr = [...m].filter(([, f]) => !f.srv).map(([mi, f]) => [mi, f.gl, f.gv, f.stats, f.t || Date.now()]).filter((x) => x[4] > corte); if (arr.length) o[id] = arr.slice(-130).map((x) => x.slice(0, 4)); } localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* lleno */ }
  }
  function foto(id, v) {
    if (!v || !Array.isArray(v.stats) || !v.stats.length || v.minuto == null) return;
    const yaSrv = FOTOS.get(id); if (yaSrv && [...yaSrv.values()].some((f) => f.srv)) return;
    let m = FOTOS.get(id); if (!m) FOTOS.set(id, (m = new Map()));
    if (!m.has(v.minuto)) { m.set(v.minuto, {gl: v.gl, gv: v.gv, stats: v.stats, t: Date.now()}); guardarFotos(); }
  }
  const histPedido = new Map();   // id -> hora del último pedido
  let histOk = null;
  function pedirHist(id) {
    const cfg = window.AD_CUENTAS_CONFIG; if (!cfg || !cfg.url || histOk === false) return Promise.resolve();
    const t = histPedido.get(id) || 0; if (Date.now() - t < 55e3) return Promise.resolve(); histPedido.set(id, Date.now());
    return fetch(`${cfg.url}/rest/v1/vivo_af_hist?id=eq.${Number(id)}&select=minuto,gl,gv,stats,t&order=minuto`, {headers: {apikey: cfg.clave}})
      .then((r) => { if (r.status === 404 || r.status === 400) histOk = false; return r.ok ? r.json() : null; })
      .then((filas) => { if (!Array.isArray(filas)) return; histOk = true; let m = FOTOS.get(id); if (!m) FOTOS.set(id, (m = new Map())); let n = 0;
        for (const f of filas) { const prev = m.get(f.minuto); if (!prev || !prev.srv || JSON.stringify(prev.stats) !== JSON.stringify(f.stats)) { m.set(f.minuto, {gl: f.gl, gv: f.gv, stats: f.stats, srv: true, t: Date.parse(f.t) || Date.now()}); n++; } }
        if (filas.length) for (const [mi, f] of [...m]) if (!f.srv) m.delete(mi);   /* con registro del servidor, las fotos locales (minuto aproximado) se descartan */
        if (n) { guardarFotos(); if (location.hash === '#envivo-' + id) A.rerender(); } }).catch(() => {});
  }
  /* historial minuto a minuto para otros módulos (Momentum / AD Live Intelligence del Plan Maestro).
     ADX.vivoHistYa(idApi) -> [{minuto, gl, gv, stats}] ordenado por minuto (lo que ya hay: servidor + fotos del dispositivo).
     ADX.vivoHist(idApi) -> Promise del mismo arreglo, después de leer vivo_af_hist (la función guarda una fila cada vez que actualiza stats: cada 2 min en Champions/Europa).
     Los eventos con minuto están completos en vivo_af.ev (ADX.vivoAF(id).ev), no hace falta historial para ellos. */
  A.vivoHistYa = (id) => { const m = FOTOS.get(Number(id)); return m ? [...m].map(([minuto, f]) => ({minuto, gl: f.gl, gv: f.gv, stats: f.stats})).sort((a, b) => a.minuto - b.minuto) : []; };
  A.vivoHist = (id) => { id = Number(id); histPedido.delete(id); return pedirHist(id).then(() => A.vivoHistYa(id)); };
  const valor = (stats, k, lado) => { const x = (stats || []).find((z) => z[0] === k); return x ? num(x[lado + 1]) : null; };
  /* foto de referencia (la más cercana anterior o igual al minuto pedido) */
  function fotoHasta(id, minuto) { const m = FOTOS.get(id); if (!m) return null; let mejor = null; for (const [mi, f] of m) if (mi <= minuto && (!mejor || mi > mejor[0])) mejor = [mi, f]; return mejor; }

  /* ---------- datos del partido ---------- */
  function partido(id) {
    const LH = A.ligasHoy && A.ligasHoy(); if (!LH) return null;
    const p = LH.partidos.find((q) => q.id === Number(id)); if (!p) return null;
    const f = (A.fichaAF && A.fichaAF(id)) || {}, v = A.vivoAF && A.vivoAF(id);
    const st = v ? v.estado : p.st;
    return {p, f, v, st, min: v ? v.minuto : p.min, ex: v ? v.extra : p.ex, gl: v ? v.gl : p.gl, gv: v ? v.gv : p.gv, liga: LH.L.get(p.lg) || {}, base: A.baseDeApi ? A.baseDeApi(id) : null};
  }
  const escudo = (url, nombre, cls) => `<span class="lmc-cr ${cls || ''}" aria-hidden="true">${url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'${esc(String(nombre || '?').replace(/[^A-Za-zÀ-ÿ ]/g, '').split(' ').map((x) => x[0]).join('').slice(0, 3).toUpperCase())}'}))">` : `<b>${esc(String(nombre || '?').slice(0, 3).toUpperCase())}</b>`}</span>`;
  const formaHTML = (s) => (s ? `<span class="lmc-fo" aria-label="Últimos partidos: ${esc(s.split('').map((c) => ({V: 'victoria', E: 'empate', D: 'derrota'}[c])).join(', '))}">${s.split('').map((c) => `<i class="f${c}">${c}</i>`).join('')}</span>` : '');
  const reloj = (d) => (FIN.has(d.st) ? 'Final' : d.st === 'HT' ? 'Entretiempo' : VIVO.has(d.st) ? `${d.min ?? ''}'${d.ex ? '+' + d.ex : ''}` : 'Programado');
  const ev = (d) => (d.v && Array.isArray(d.v.ev) && d.v.ev.length ? d.v.ev : Array.isArray(d.f.ev) ? d.f.ev : []);
  function golesHTML(d) {
    let a = 0, b = 0; const L = [], Vv = [];
    for (const e of ev(d).filter((e) => e[3] === 'Goal' && !/Missed/i.test(e[4] || ''))) {
      const loc = e[2] === d.p.l[1]; if (loc) a++; else b++;
      (loc ? L : Vv).push(`<li><i class="lmc-ic g" aria-hidden="true"></i><b>${a} - ${b}</b> ${esc(e[5] || '')}${/Own/i.test(e[4] || '') ? ' (e/c)' : /Penalty/i.test(e[4] || '') ? ' (penal)' : ''} <span>${e[0]}'${e[1] ? '+' + e[1] : ''}</span></li>`);
    }
    return L.length || Vv.length ? `<div class="lmc-gs"><ul>${L.join('')}</ul><ul>${Vv.join('')}</ul></div>` : '';
  }

  /* ---------- tabla comparativa con filtro de período ---------- */
  /* foto más cercana a un minuto, dentro de ±tol (prefiere la anterior) */
  function fotoCerca(id, minuto, tol) { const m = FOTOS.get(id); if (!m) return null; let mejor = null; for (const [mi, f] of m) { const dd = Math.abs(mi - minuto); if (dd <= tol && (!mejor || dd < Math.abs(mejor[0] - minuto) || (dd === Math.abs(mejor[0] - minuto) && mi < mejor[0]))) mejor = [mi, f]; } return mejor; }
  const primeraFoto = (id) => { const m = FOTOS.get(id); return m && m.size ? Math.min(...m.keys()) : null; };
  /* Punto 11 (orden Live Analysis Builder): nunca se muestra el acumulado bajo la etiqueta de un intervalo.
     Acumulativas: diferencia entre dos fotos compatibles. Posesión: promedio ponderado por tiempo
     ((P2·m2 − P1·m1) / (m2 − m1)), nunca resta de porcentajes. Precisión de pases: pases precisos / pases del intervalo. */
  function tabla(d) {
    const cur = (d.v && d.v.stats) || d.f.stats || [];
    if (!cur.length) return `<p class="nota">Las estadísticas aparecen cuando el proveedor las publica (en general a los pocos minutos de empezar).</p>`;
    const m = Number(d.min) || 0, id = d.p.id, ini = primeraFoto(id), segundo = d.st === '2H' || d.st === 'ET' || d.st === 'P' || FIN.has(d.st) || m > 45;
    const falta = (txt) => `<p class="lmc-av">${esc(txt)}</p><p class="nota">Elegí "Partido completo" para ver el acumulado. Desde el 8-dic a las 15:58 el servidor guarda las estadísticas de cada partido seguido cada 2 minutos (Champions y Europa) o cada 4 (destacados de las 5 grandes), aunque nadie lo esté mirando.</p>`;
    if (ui.per === 'todo') return tablaFilas(cur, null, null, `Partido completo hasta el minuto ${m}'.`);
    if (ui.per === 't1') {
      if (!segundo && d.st !== 'HT') return tablaFilas(cur, null, null, `Primer tiempo en curso: minuto ${m}'.`);
      const r = fotoCerca(id, 45, 2);
      return r ? tablaFilas(r[1].stats, null, null, `Primer tiempo completo (foto del minuto ${r[0]}').`) : falta('No hay registro del final del primer tiempo para este partido.');
    }
    if (ui.per === 't2') {
      if (!segundo) return falta('El segundo tiempo todavía no empezó.');
      const r = fotoCerca(id, 45, 2);
      return r ? tablaFilas(cur, r[1].stats, {m1: r[0], m2: m, base: 45}, `Segundo tiempo: del minuto 45' al ${m}'.`) : falta('No hay registro del final del primer tiempo, así que no se puede separar el segundo.');
    }
    const n = Number(ui.per.slice(1));
    if (m < n) return falta(`El partido lleva ${m} minutos: todavía no hay ${n} minutos para comparar.`);
    const r = fotoCerca(id, m - n, 3);
    if (!r) return falta(`Sin datos suficientes para los últimos ${n} minutos${ini != null ? ` (el registro de este partido empieza en el minuto ${ini}')` : ''}.`);
    return tablaFilas(cur, r[1].stats, {m1: r[0], m2: m}, `Últimos ${m - r[0]} minutos: del ${r[0]}' al ${m}'${m - r[0] !== n ? ` (la foto más cercana a ${n} minutos)` : ''}.`);
  }
  function tablaFilas(cur, desde, tiempo, etiqueta) {
    const filas = ST.map(([k, n, tipo]) => {
      let a = valor(cur, k, 0), b = valor(cur, k, 1); if (a == null && b == null) return '';
      let nota = '';
      if (desde && tipo !== 'pct') { a = Math.max(0, (a || 0) - (valor(desde, k, 0) || 0)); b = Math.max(0, (b || 0) - (valor(desde, k, 1) || 0)); }
      else if (desde && k === 'Ball Possession') {
        const p1 = valor(desde, k, 0), {m1, m2} = tiempo || {};
        if (p1 == null || !(m2 > m1) || a == null) return '';
        a = Math.min(100, Math.max(0, Math.round((a * m2 - p1 * m1) / (m2 - m1)))); b = 100 - a; nota = ' <small>(por tiempo)</small>';
      } else if (desde && k === 'Passes %') {
        const pr = (lado) => { const ac = (valor(cur, 'Passes accurate', lado) || 0) - (valor(desde, 'Passes accurate', lado) || 0), to = (valor(cur, 'Total passes', lado) || 0) - (valor(desde, 'Total passes', lado) || 0); return to > 0 ? Math.round(100 * ac / to) : null; };
        a = pr(0); b = pr(1); if (a == null && b == null) return ''; nota = ' <small>(del intervalo)</small>';
      }
      a = a || 0; b = b || 0;
      const tot = a + b || 1, fa = (100 * a / tot).toFixed(1), fb = (100 * b / tot).toFixed(1);
      const fmt = (x) => (tipo === 'pct' ? nf(x) + '%' : tipo === 'dec' ? nf(x, 2) : nf(x));
      return `<div class="lmc-r"><b class="${a > b ? 'mx' : ''}">${fmt(a)}</b><span class="lmc-bl"><i style="width:${fa}%"></i></span><span class="lmc-n">${esc(n)}${nota}</span><span class="lmc-br"><i style="width:${fb}%"></i></span><b class="${b > a ? 'mx' : ''}">${fmt(b)}</b></div>`;
    }).join('');
    return `${etiqueta ? `<p class="lmc-av ok">${esc(etiqueta)}</p>` : ''}<div class="lmc-t">${filas}</div>`;
  }

  /* ---------- eventos ---------- */
  const tipoEv = (e) => (e[3] === 'Goal' ? 'gol' : e[3] === 'Card' ? 'tarjeta' : e[3] === 'subst' ? 'cambio' : e[3] === 'Var' ? 'var' : 'otro');
  const TXT = {'Normal Goal': 'Gol', 'Own Goal': 'Gol en contra', Penalty: 'Gol de penal', 'Missed Penalty': 'Penal errado', 'Yellow Card': 'Amarilla', 'Red Card': 'Roja', 'Second Yellow card': 'Doble amarilla', 'Goal cancelled': 'Gol anulado', 'Penalty confirmed': 'Penal confirmado'};
  function eventos(d) {
    const L = ev(d).filter((e) => ui.ev === 'todos' || tipoEv(e) === ui.ev).slice().reverse();
    const ic = (e) => { const t = tipoEv(e); return t === 'tarjeta' ? `<i class="lmc-ic ${/Red|Second/i.test(e[4] || '') ? 'r' : 'y'}"></i>` : `<i class="lmc-ic ${t === 'gol' ? 'g' : t === 'cambio' ? 'c' : 'v'}"></i>`; };
    const txt = (e) => (e[3] === 'subst' ? `Cambio en ${esc(e[2])}: entra ${esc(e[6] || '')}, sale ${esc(e[5] || '')}` : `${esc(TXT[e[4]] || e[4] || e[3])} · ${esc(e[2])}${e[5] ? ` <small>${esc(e[5])}${e[6] && e[3] === 'Goal' ? ` (asist. ${esc(e[6])})` : ''}</small>` : ''}`);
    return `<div class="lmc-chips" role="group" aria-label="Filtrar eventos">${EVF.map(([k, t]) => `<button type="button" data-lmc-ev="${k}" aria-pressed="${ui.ev === k}">${t}</button>`).join('')}</div>
      ${L.length ? `<ol class="lmc-ev">${L.map((e) => `<li class="${e[2] === d.p.l[1] ? 'l' : 'v'}"><b>${e[0]}'${e[1] ? '+' + e[1] : ''}</b>${ic(e)}<span>${txt(e)}</span></li>`).join('')}</ol>` : '<p class="nota">Sin eventos de este tipo todavía.</p>'}
      <p class="nota">El proveedor no informa el minuto de cada córner: los córners se ven en la tabla y por período.</p>`;
  }

  /* ---------- probabilidad 1X2 en vivo (componente del Plan Maestro) con respaldo ---------- */
  const sinStyle = (h) => String(h || '').replace(/<style>([\s\S]*?)<\/style>/g, (m, css) => { const k = 'lmc-css-' + css.length; if (!document.getElementById(k)) { const st = document.createElement('style'); st.id = k; st.textContent = css; const l = document.querySelector('link[href="diseno-v2.css"]'); if (l) l.before(st); else document.head.appendChild(st); } return ''; });
  A.sinStyle = sinStyle;
  function prob(d) {
    let h = '';
    try { const b = d.base && ((A.S.byId && A.S.byId.get(d.base)) || (A.S.P || []).find((x) => x.id === d.base)); if (b && A.jugada && A.jugada.evol1x2) h = A.jugada.evol1x2(b) || ''; } catch (e) { h = ''; }
    /* los <style> del componente van al <head> una sola vez: dentro de #app, diseno-v2.js movería su hoja detrás de ellos y se perdería al redibujar */
    if (h) return sinStyle(h);
    const M = d.f.cuotas && d.f.cuotas.m;
    if (M && M['k|0'] > 1 && M['k|1'] > 1 && M['k|2'] > 1) {
      const s = 1 / M['k|0'] + 1 / M['k|1'] + 1 / M['k|2'], p = [1 / M['k|0'] / s, 1 / M['k|1'] / s, 1 / M['k|2'] / s];
      return `<div class="lmc-p3">${[[d.p.l[1], p[0], 'l'], ['Empate', p[1], 'x'], [d.p.v[1], p[2], 'v']].map(([n, x, c]) => `<div class="${c}"><small>${c === 'x' ? 'Empate' : 'Gana ' + esc(n)}</small><b>${nf(100 * x, 1)}%</b></div>`).join('')}</div>
        <div class="lmc-pb" aria-hidden="true"><i class="l" style="width:${(100 * p[0]).toFixed(1)}%"></i><i class="x" style="width:${(100 * p[1]).toFixed(1)}%"></i><i class="v" style="width:${(100 * p[2]).toFixed(1)}%"></i></div>
        <p class="nota">Previa: % de la casa sin margen (${esc(d.f.cuotas.casa)}). El 1X2 en vivo de AD aparece acá cuando el partido tiene modelo en nuestra base.</p>`;
    }
    return '<p class="nota">Sin probabilidades para este partido todavía.</p>';
  }

  /* ---------- estado de los datos y presupuesto ---------- */
  function estadoDatos(d) {
    const act = d.v && d.v.actualizado ? Date.parse(d.v.actualizado) : null, edad = act ? Math.round((Date.now() - act) / 1000) : null;
    const st = d.v && d.v.stats_hora ? Math.round((Date.now() - Date.parse(d.v.stats_hora)) / 60e3) : null;
    const cal = !VIVO.has(d.st) ? (act ? 'Alta' : 'Sin datos en vivo') : edad != null && edad < 180 && (st == null || st < 6) ? 'Alta' : edad != null && edad < 600 ? 'Media' : 'Baja';
    const c = window.ADX && A.fichaAFConsumo ? A.fichaAFConsumo() : null;
    return `<div class="lmc-st">
      <span><i class="lmc-ic up"></i>Última actualización: <b>${act ? hora(new Date(act).toISOString()) + (edad != null ? ` · hace ${edad < 90 ? nf(edad) + ' s' : nf(Math.round(edad / 60)) + ' min'}` : '') : 'sin lectura en vivo'}</b></span>
      <span><i class="lmc-ic db"></i>Fuente: <b>API-Football (plan Pro)</b></span>
      <span><i class="lmc-ic ok ${cal === 'Alta' ? '' : 'w'}"></i>Calidad de datos: <b>${esc(cal)}</b></span>
      <span><i class="lmc-ic bud"></i>Presupuesto de API: <b>${c ? `${nf(c.usadas)} de ${nf(c.tope)} (carga de datos)` : 'carga de datos 1.000'} · en vivo hasta 1.000 · plan 7.500 por día</b></span></div>`;
  }

  /* ---------- cuotas en vivo (API-Football /odds/live; FAVIO 8-dic 16:09: "cuotas actualizadas en el momento") ---------- */
  const MK = [['Fulltime Result', 'Resultado final (1X2)'], ['Double Chance', 'Doble oportunidad'], ['Match Goals', 'Goles del partido (más/menos)'], ['Both Teams To Score', 'Ambos marcan'],
    ['Next Goal', 'Próximo gol'], ['Total Corners', 'Córners totales'], ['Match Corners', 'Córners del partido (más/menos)'], ['Asian Corners', 'Córners asiáticos'], ['Corners 1x2', 'Más córners (1X2)'], ['Last Corner', 'Último córner'],
    ['Total Cards', 'Tarjetas totales'], ['Home Team Goals', 'Goles del local'], ['Away Team Goals', 'Goles del visitante'], ['To Win 2nd Half', 'Gana el 2.º tiempo'], ['Draw No Bet', 'Empate no válido'],
    ['Final Score', 'Resultado exacto'], ['Goals Odd/Even', 'Goles par/impar'], ['Over/Under Line', 'Línea de goles'], ['Asian Handicap', 'Hándicap asiático'], ['3-Way Handicap', 'Hándicap a 3 vías'],
    ['1x2 - 70 minutes', '1X2 al minuto 70'], ['1x2 - 80 minutes', '1X2 al minuto 80'], ['Next 10 Minutes Total', 'Total de los próximos 10 minutos'], ['Both Teams To Score (2nd Half)', 'Ambos marcan en el 2.º tiempo'],
    ['Last Team to Score (3 way)', 'Último equipo en marcar'], ['Player to be Booked', 'Jugador amonestado'], ['Player to be Sent Off', 'Jugador expulsado'], ['Anytime Goal Scorer', 'Goleador en cualquier momento'],
    ['Goal Scorer', 'Próximo goleador'], ['Player Shots', 'Remates por jugador'], ['Player Shots on Targets', 'Remates al arco por jugador'], ['Player Assists', 'Asistencias por jugador']];
  const MKN = new Map(MK), VAL = {Draw: 'Empate', Over: 'Más de', Under: 'Menos de', Yes: 'Sí', No: 'No', 'Home/Draw': '1X', 'Home/Away': '12', 'Draw/Away': 'X2', Odd: 'Impar', Even: 'Par', 'No goal': 'Sin gol', Exactly: 'Exactamente'};
  const hms = (iso) => new Date(iso).toLocaleTimeString('es-AR', {hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'});
  function cuotasVivo(d) {
    const c = d.v && d.v.cuotas_vivo; if (!c || !c.m) return VIVO.has(d.st) ? '<p class="nota">Las cuotas en vivo aparecen cuando el proveedor las publica para este partido (se leen cada 2 o 3 minutos).</p>' : '';
    const act = c.act ? Date.parse(c.act) : null, edad = act ? Math.round((Date.now() - act) / 1000) : null;
    const nom = (v) => { const x = String(v); return x === 'Home' ? d.p.l[1] : x === 'Away' ? d.p.v[1] : VAL[x] || x; };
    const lin = (vals) => vals.map(([v, h, o, sus]) => `<span class="lmc-q ${sus ? 'sus' : ''}"><i>${esc(nom(v))}${h != null && h !== '' ? ' ' + esc(String(h).replace('.', ',')) : ''}</i><b>${sus ? '—' : nf(Number(o), 2)}</b><small>${sus ? 'suspendida' : nf(100 / Number(o), 1) + ' %'}</small></span>`).join('');
    const fr = c.m['Fulltime Result'];
    let sm = '';
    if (fr && fr.length === 3 && fr.every((x) => Number(x[2]) > 1 && !x[3])) { const iv = fr.map((x) => 1 / Number(x[2])), t = iv[0] + iv[1] + iv[2]; sm = `<p class="nota">1X2 sin margen: ${esc(d.p.l[1])} ${nf(100 * iv[0] / t, 1)} %, empate ${nf(100 * iv[1] / t, 1)} %, ${esc(d.p.v[1])} ${nf(100 * iv[2] / t, 1)} % (margen de la casa ${nf(100 * (t - 1), 1)} %). Es la probabilidad implícita de la cuota, no una probabilidad verificada.</p>`; }
    const orden = Object.keys(c.m).sort((a, b) => (MKN.has(a) ? MK.findIndex((x) => x[0] === a) : 99) - (MKN.has(b) ? MK.findIndex((x) => x[0] === b) : 99));
    const princ = orden.filter((k) => ['Fulltime Result', 'Double Chance', 'Match Goals', 'Both Teams To Score', 'Total Corners', 'Match Corners', 'Total Cards'].includes(k));
    const resto = orden.filter((k) => !princ.includes(k));
    const bloque = (k) => { let vals = c.m[k] || []; if (vals.length > 12) vals = vals.slice(0, 12); return `<div class="lmc-qm"><h4>${esc(MKN.get(k) || k)}</h4><div class="lmc-qv">${lin(vals)}</div></div>`; };
    return `<p class="lmc-av ${edad != null && edad < 300 ? 'ok' : ''}">Actualizadas por el proveedor a las ${act ? hms(c.act) : 's/d'}${edad != null ? ` (hace ${edad < 90 ? nf(edad) + ' s' : nf(Math.round(edad / 60)) + ' min'})` : ''}, minuto ${c.min ?? '–'}${c.parado || c.bloqueado ? ' · mercado frenado por el proveedor' : ''}. Recibidas a las ${d.v.cuotas_hora ? hms(d.v.cuotas_hora) : 's/d'}.</p>
      ${princ.map(bloque).join('')}${sm}
      ${resto.length ? `<details class="lmc-qd"><summary>${resto.length === 1 ? 'Ver 1 mercado más' : `Ver los otros ${nf(resto.length)} mercados en vivo`}</summary>${resto.map(bloque).join('')}</details>` : ''}
      <p class="nota">Fuente: API-Football, cuotas en vivo (/odds/live). El proveedor no identifica la casa de estas cuotas. El % debajo de cada cuota es la probabilidad implícita bruta (con margen). Dato informativo: no es una recomendación de apuesta.</p>`;
  }

  /* ---------- auditoría del dato (punto 12): fuente, recepción, desfase, correcciones y definiciones ---------- */
  const CORR = new Map(), corrPedido = new Map(); let corrOk = null;
  function pedirCorr(id) {
    const cfg = window.AD_CUENTAS_CONFIG; if (!cfg || !cfg.url || corrOk === false) return;
    const t = corrPedido.get(id) || 0; if (Date.now() - t < 120e3) return; corrPedido.set(id, Date.now());
    fetch(`${cfg.url}/rest/v1/vivo_af_correccion?id=eq.${Number(id)}&select=recibido,minuto,tipo,campo,antes,despues&order=recibido.desc&limit=50`, {headers: {apikey: cfg.clave}})
      .then((r) => { if (r.status === 404 || r.status === 400) corrOk = false; return r.ok ? r.json() : null; })
      .then((f) => { if (!Array.isArray(f)) return; corrOk = true; const ant = JSON.stringify(CORR.get(id) || []); CORR.set(id, f); if (JSON.stringify(f) !== ant && location.hash === '#envivo-' + id) A.rerender(); }).catch(() => {});
  }
  const DEF = [['Remates (Total Shots)', 'todos los intentos: al arco, afuera y bloqueados.'], ['Remates al arco (Shots on Goal)', 'los que van entre los tres palos: goles y atajadas.'], ['Remates bloqueados', 'los que frena un jugador de campo antes del arco.'],
    ['Córners (Corner Kicks)', 'saques de esquina ejecutados.'], ['Posesión', '% del tiempo con la pelota según el proveedor; en un intervalo se calcula ponderando por tiempo, no restando porcentajes.'],
    ['xG (expected_goals)', 'modelo propio del proveedor: la suma de la probabilidad de gol de cada remate. Otro proveedor puede dar otro número con los mismos remates.'], ['Atajadas (Goalkeeper Saves)', 'remates al arco que detiene el arquero.']];
  function auditoria(d) {
    if (VIVO.has(d.st) || FIN.has(d.st)) pedirCorr(d.p.id);
    const v = d.v || {}, cs = CORR.get(d.p.id) || [];
    const TIPO = {marcador: 'Marcador', evento: 'Evento', estadistica: 'Estadística'};
    const fmt = (x) => (Array.isArray(x) ? x.filter((z) => z != null).slice(0, 6).join(' · ') : x == null ? 'quitado' : String(x));
    return `<dl class="lmc-in">
      <dt>Fuente</dt><dd>API-Football v3 (plan Pro), leída por nuestro servidor cada 1 minuto</dd>
      <dt>Minuto informado</dt><dd>${v.minuto != null ? v.minuto + "'" + (v.extra ? '+' + v.extra : '') : 's/d'}</dd>
      <dt>Recibido</dt><dd>${v.actualizado ? hms(v.actualizado) : 's/d'}</dd>
      <dt>Estadísticas</dt><dd>${v.stats_hora ? 'recibidas a las ' + hms(v.stats_hora) : 's/d'}</dd>
      <dt>Latencia de cuotas</dt><dd>${v.cuotas_act && v.cuotas_hora ? `${nf(Math.max(0, Math.round((Date.parse(v.cuotas_hora) - Date.parse(v.cuotas_act)) / 1000)))} s entre la actualización del proveedor (${hms(v.cuotas_act)}) y nuestra recepción (${hms(v.cuotas_hora)})` : 's/d'}</dd>
      <dt>Desfase del reloj</dt><dd>${v.desfase_s != null ? `${v.desfase_s >= 0 ? '+' : ''}${nf(v.desfase_s)} s (aprox. ±60 s)` : 'no se puede medir: en vivo el proveedor no informa la hora de inicio de cada tiempo'}</dd>
      <dt>Correcciones</dt><dd>${cs.length ? `${nf(cs.length)} registradas` : corrOk ? 'ninguna en este partido' : 'se registran desde la nueva versión del servidor'}</dd></dl>
      ${cs.length ? `<ul class="lmc-co">${cs.filter((c) => c && c.campo).slice(0, 12).map((c) => `<li><b>${esc(TIPO[c.tipo] || c.tipo)}</b> ${esc(((ST.find((z) => z[0] === c.campo) || [])[1]) || c.campo.replace(/^ev:\d+:/, ''))} · min ${c.minuto ?? '–'} · ${hms(c.recibido)}<br><small>antes: ${esc(fmt(c.antes))} → ahora: ${esc(fmt(c.despues))}</small></li>`).join('')}</ul>` : ''}
      <details class="lmc-qd"><summary>Cómo define cada dato el proveedor</summary><ul class="lmc-co">${DEF.map(([a, b]) => `<li><b>${esc(a)}</b>: ${esc(b)}</li>`).join('')}</ul></details>
      <p class="nota">Si otra página muestra otro número, puede ser por demora, por otra definición o por otro proveedor. No damos por buena ninguna de las dos fuentes: guardamos cada versión y cada corrección.</p>`;
  }

  /* ---------- tarjeta para la lista ---------- */
  function tarjeta(d) {
    const vivo = VIVO.has(d.st), fin = FIN.has(d.st), S = (d.v && d.v.stats) || d.f.stats || [];
    const k = (key) => { const a = valor(S, key, 0), b = valor(S, key, 1); return a == null && b == null ? null : `${nf(a || 0)}-${nf(b || 0)}`; };
    const mini = [['Remates', k('Total Shots')], ['Al arco', k('Shots on Goal')], ['Córners', k('Corner Kicks')], ['Amarillas', k('Yellow Cards')], ['xG', (() => { const a = valor(S, 'expected_goals', 0), b = valor(S, 'expected_goals', 1); return a == null ? null : `${nf(a, 1)}-${nf(b || 0, 1)}`; })()]].filter((x) => x[1]);
    return `<a class="lmc-card ${vivo ? 'vivo' : ''}" href="#envivo-${d.p.id}" aria-label="${esc(d.p.l[1])} ${d.gl ?? ''} ${esc(d.p.v[1])} ${d.gv ?? ''}: abrir Live Match Center">
      <span class="lmc-cl">${d.liga.logo ? `<img src="${esc(d.liga.logo)}" alt="" width="16" height="16" loading="lazy" onerror="this.remove()">` : ''}${esc(d.liga.n || '')}</span>
      <span class="lmc-cm">${escudo(d.p.l[2], d.p.l[1])}<span class="lmc-cn">${esc(d.p.l[1])}</span><span class="lmc-cs">${vivo || fin ? `<b>${d.gl ?? 0} - ${d.gv ?? 0}</b>` : `<b>${hora(d.p.f)}</b>`}<small class="${vivo ? 'on' : ''}">${vivo ? '<i class="lmc-dot"></i>' : ''}${esc(reloj(d))}</small></span><span class="lmc-cn">${esc(d.p.v[1])}</span>${escudo(d.p.v[2], d.p.v[1])}</span>
      ${mini.length ? `<span class="lmc-mi">${mini.map(([n, x]) => `<span><small>${n}</small><b>${x}</b></span>`).join('')}</span>` : ''}
      <span class="lmc-go">Abrir Live Match Center ›</span></a>`;
  }

  /* ---------- vistas ---------- */
  const vListaPrev = A.V.envivo;
  A.V.envivo = (arg) => {
    const LH = A.ligasHoy && A.ligasHoy();
    if (arg && /^\d+$/.test(arg)) return centro(Number(arg));
    if (!LH) return vListaPrev ? vListaPrev(arg) : '<div class="vacio">Cargando partidos…</div>';
    const t = Date.now(), todos = LH.partidos.map((p) => partido(p.id)).filter(Boolean);
    for (const d of todos) if (d.v) foto(d.p.id, d.v);
    const vivos = todos.filter((d) => VIVO.has(d.st)).sort((a, b) => (a.liga.nivel || 9) - (b.liga.nivel || 9) || a.p.f.localeCompare(b.p.f));
    const prox = todos.filter((d) => !VIVO.has(d.st) && !FIN.has(d.st) && Date.parse(d.p.f) > t - 20 * 60e3 && Date.parse(d.p.f) < t + 3 * 3600e3);
    const term = todos.filter((d) => FIN.has(d.st) && Date.parse(d.p.f) > t - 5 * 3600e3);
    const h = A.vivoAFHora ? A.vivoAFHora() : 0;
    return `<section class="lmc"><div class="lmc-hd"><span class="lmc-tag">LIVE MATCH CENTER</span><h1>En vivo</h1>
      <p class="sub">Las ligas y copas que seguimos${A.ligasHoy && A.ligasHoy() ? ` (${(A.ligasHoy().ligas || []).length + (A.ligasHoy().sin_actividad || []).length})` : ''}, con las cinco grandes, Argentina y Brasil. ${h ? `Se actualiza solo cada 1 minuto · última lectura ${hora(new Date(h).toISOString())}.` : 'Conectando con el en vivo…'}</p></div>
      ${vivos.length ? `<h2 class="lmc-h2"><i class="lmc-dot"></i>En juego · ${nf(vivos.length)}</h2><div class="lmc-grid">${vivos.map(tarjeta).join('')}</div>` : '<div class="vacio">No hay partidos de las ligas principales en juego en este momento.</div>'}
      ${prox.length ? `<h2 class="lmc-h2">Empiezan en las próximas 3 horas</h2><div class="lmc-grid">${prox.map(tarjeta).join('')}</div>` : ''}
      ${term.length ? `<h2 class="lmc-h2">Terminados hace poco</h2><div class="lmc-grid">${term.map(tarjeta).join('')}</div>` : ''}
      <p class="nota">Datos de API-Football (plan Pro): minuto, marcador y eventos cada 1 minuto; estadísticas de Champions y Europa League cada 2 minutos. No es una recomendación de apuesta.</p></section>`;
  };
  function centro(id) {
    const d = partido(id);
    if (!d) return `<nav class="migas"><a href="#envivo">En vivo</a><span>›</span><span>Live Match Center</span></nav><div class="vacio">Todavía no tenemos este partido. Volvé a En vivo.</div>`;
    if (d.v) foto(id, d.v); if (VIVO.has(d.st) || FIN.has(d.st)) pedirHist(id);
    const vivo = VIVO.has(d.st), fin = FIN.has(d.st), inf = d.f.info || {}, fo = d.f.forma || [];
    const pv = vivo && A.proyAF ? A.proyAF(Object.assign({}, d.f, {min: d.min, gl: d.gl, gv: d.gv, stats: (d.v && d.v.stats) || d.f.stats})) : '';
    const caja = (t, h, cls) => (h ? `<section class="lmc-box ${cls || ''}"><h3>${t}</h3>${h}</section>` : '');
    const info = [['Competición', [inf.liga || d.liga.n, inf.ronda && inf.ronda.replace('League Stage - ', 'Fase de liga · Fecha ').replace('Regular Season - ', 'Fecha ')].filter(Boolean).join(' · ')], ['Estadio', [inf.estadio, inf.ciudad].filter(Boolean).join(', ')], ['Árbitro', inf.arbitro || 'Por confirmar'], ['Inicio', new Date(d.p.f).toLocaleString(loc(), {weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'})], ['Estado', ESTADO[d.st] || d.st]];
    const al = d.f.alin && d.f.alin.length === 2 ? `<div class="lmc-al">${d.f.alin.map((a) => `<div><h4>${esc(a.eq)} <small>${esc(a.form || '')}</small></h4><p class="nota">DT: ${esc(a.dt || 's/d')}</p><ol>${a.xi.map((j) => `<li><span>${esc(j[0] ?? '')}</span>${esc(j[1] || '')}</li>`).join('')}</ol></div>`).join('')}</div>` : '';
    return `<nav class="migas"><a href="#envivo">En vivo</a><span>›</span><span>Live Match Center</span><span>›</span><span>${esc(d.p.l[1])} vs ${esc(d.p.v[1])}</span></nav>
    <section class="lmc lmc-c">
      <div class="lmc-hero ${vivo ? 'vivo' : ''}"><span class="lmc-tag">LIVE MATCH CENTER</span>
        <p class="lmc-comp">${d.liga.logo ? `<img src="${esc(d.liga.logo)}" alt="" width="18" height="18" onerror="this.remove()">` : ''}${esc([inf.liga || d.liga.n, inf.ronda && inf.ronda.replace('League Stage - ', 'Fase de liga · Fecha ')].filter(Boolean).join(' · '))}</p>
        <div class="lmc-sc">
          <div class="lmc-tm">${escudo(d.p.l[2], d.p.l[1], 'xl')}<h2>${esc(d.p.l[1])}</h2>${formaHTML(fo[0])}</div>
          <div class="lmc-mid">${vivo || fin ? `<b class="lmc-big">${d.gl ?? 0} <i>-</i> ${d.gv ?? 0}</b>` : `<b class="lmc-big">${hora(d.p.f)}</b>`}<span class="lmc-min ${vivo ? 'on' : ''}">${vivo ? '<i class="lmc-dot"></i>' : ''}${vivo ? (d.st === 'HT' ? 'Entretiempo' : 'Minuto ' + esc(reloj(d))) : fin ? 'Final' : 'Programado'}</span>${vivo ? '<small>En vivo</small>' : ''}</div>
          <div class="lmc-tm">${escudo(d.p.v[2], d.p.v[1], 'xl')}<h2>${esc(d.p.v[1])}</h2>${formaHTML(fo[1])}</div>
        </div>${golesHTML(d)}</div>
      <div class="lmc-cols">
        <div class="lmc-main">
          <div class="lmc-chips per" role="group" aria-label="Período">${PERIODOS.map(([k, t]) => `<button type="button" data-lmc-per="${k}" aria-pressed="${ui.per === k}">${t}</button>`).join('')}</div>
          ${caja('Estadísticas comparativas', `<div class="lmc-th"><span>${escudo(d.p.l[2], d.p.l[1])}${esc(d.p.l[1])}</span><span>Estadística</span><span>${esc(d.p.v[1])}${escudo(d.p.v[2], d.p.v[1])}</span></div>${tabla(d)}`)}
          ${A.actividadVivo ? caja('Actividad observada por tramo', A.actividadVivo(d), 'act-box') : ''}
          ${caja('Probabilidades en vivo (resultado final)', prob(d), 'pr lmc-solo-m')}
          ${caja('Eventos del partido', eventos(d), 'lmc-solo-m')}
          ${caja('Cuotas en vivo', cuotasVivo(d), 'lmc-solo-m')}
          ${caja('Proyección en vivo: goles, córners y amarillas', pv)}
          ${caja('Alineaciones', al)}
        </div>
        <aside class="lmc-side">
          ${caja('Probabilidades en vivo (resultado final)', prob(d), 'pr lmc-solo-d')}
          ${caja('Eventos del partido', eventos(d), 'lmc-solo-d')}
          ${caja('Cuotas en vivo', cuotasVivo(d), 'lmc-solo-d')}
          ${caja('Auditoría del dato', auditoria(d))}
          ${caja('Información del partido', `<dl class="lmc-in">${info.filter((x) => x[1]).map(([k, x]) => `<dt>${k}</dt><dd>${esc(x)}</dd>`).join('')}</dl>`)}
        </aside>
      </div>
      ${estadoDatos(d)}
      <p class="lmc-links">${d.base ? `<a class="btn" href="#partido-${d.base}">Análisis completo del partido ›</a>` : ''}<a class="btn" href="#ficha-${id}">Ficha: cuotas, mercados y jugadores ›</a><a class="btn" href="#jugada">Mi boleta AD ›</a></p>
      <p class="nota">Datos reales de API-Football. Las probabilidades son cálculo propio de AD Analytics y no son recomendaciones de apuesta.</p>
    </section>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-lmc-per],[data-lmc-ev]'); if (!b) return;
    if (b.dataset.lmcPer) ui.per = b.dataset.lmcPer; else ui.ev = b.dataset.lmcEv;
    A.rerender();
  });

  const st = document.createElement('style');
  st.textContent = `
.lmc{--lc:#00E5FF;--lg:#37c46f;--lb:#3ea0ff;--lr:#ff5a6e;--ly:#ffd23f;--lp:#0b1426;--ln:#22304d}
.lmc-hd h1{margin:4px 0 2px}.lmc-tag{display:inline-block;font:700 11px/1 Inter,sans-serif;letter-spacing:.18em;color:var(--lc);border:1px solid rgba(0,229,255,.45);border-radius:999px;padding:5px 10px;background:rgba(0,229,255,.06);box-shadow:0 0 14px rgba(0,229,255,.18)}
.lmc-h2{display:flex;align-items:center;gap:8px;font-size:15px;margin:16px 0 8px}
.lmc-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--lr);box-shadow:0 0 0 0 rgba(255,90,110,.6);animation:lmcp 1.6s infinite;margin-right:4px;vertical-align:middle}
@keyframes lmcp{70%{box-shadow:0 0 0 7px rgba(255,90,110,0)}100%{box-shadow:0 0 0 0 rgba(255,90,110,0)}}
@media(prefers-reduced-motion:reduce){.lmc-dot{animation:none}}
.lmc-grid{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:768px){.lmc-grid{grid-template-columns:1fr 1fr}}@media(min-width:1280px){.lmc-grid{grid-template-columns:1fr 1fr 1fr}}
.lmc-card{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:16px;text-decoration:none;color:inherit;background:linear-gradient(160deg,#0f1d36,#0a1222);border:1px solid var(--ln);min-height:44px}
.lmc-card.vivo{border-color:rgba(0,229,255,.45);box-shadow:0 0 0 1px rgba(0,229,255,.08),0 8px 24px rgba(0,229,255,.08)}
.lmc-card:focus-visible,.lmc button:focus-visible{outline:2px solid var(--lc);outline-offset:2px}
.lmc-cl{display:flex;align-items:center;gap:6px;font-size:12px;color:#8fb4e6}.lmc-cl img{background:#fff;border-radius:3px}
.lmc-cm{display:grid;grid-template-columns:28px minmax(0,1fr) auto minmax(0,1fr) 28px;align-items:center;gap:6px}
.lmc-cn{font-weight:700;font-size:14px;overflow-wrap:anywhere;line-height:1.2}.lmc-cm .lmc-cn:nth-child(4){text-align:right}.lmc-cm .lmc-cn:nth-child(2){text-align:left}
.lmc-cs{display:flex;flex-direction:column;align-items:center;min-width:64px}.lmc-cs b{font-size:22px;letter-spacing:.02em}.lmc-cs small{font-size:12px;color:#b9c6e2}.lmc-cs small.on{color:var(--lg);font-weight:700}
.lmc-mi{display:flex;flex-wrap:wrap;gap:6px}.lmc-mi span{display:flex;flex-direction:column;align-items:center;flex:1 1 52px;background:rgba(255,255,255,.04);border-radius:10px;padding:4px 6px}.lmc-mi small{font-size:11px;color:#8fb4e6}.lmc-mi b{font-size:13px}
.lmc-go{font-size:13px;color:var(--lc);font-weight:700;text-align:right}
.lmc-cr{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex:none}.lmc-cr img{max-width:100%;max-height:100%;object-fit:contain}.lmc-cr b{font-size:10px;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#1b2a48;color:#cfe0ff}
.lmc-cr.xl{width:64px;height:64px}.lmc-cr.xl b{width:64px;height:64px;font-size:16px}@media(min-width:768px){.lmc-cr.xl{width:84px;height:84px}}
.lmc-hero{position:relative;padding:18px 12px 12px;border-radius:20px;background:radial-gradient(120% 90% at 50% 0%,rgba(0,229,255,.16),transparent 60%),linear-gradient(180deg,#0e1b33,#091121);border:1px solid rgba(0,229,255,.3);text-align:center;overflow:hidden}
.lmc-hero:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(0,229,255,.035) 0 1px,transparent 1px 40px);pointer-events:none}
.lmc-hero .lmc-tag{position:relative}.lmc-comp{display:flex;justify-content:center;align-items:center;gap:6px;font-size:13px;color:#b9c6e2;margin:10px 0 6px;position:relative}.lmc-comp img{background:#fff;border-radius:3px}
.lmc-sc{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;position:relative}
.lmc-tm{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}.lmc-tm h2{font-size:16px;margin:0;overflow-wrap:anywhere}@media(min-width:768px){.lmc-tm h2{font-size:22px}}
.lmc-mid{display:flex;flex-direction:column;align-items:center;gap:6px}.lmc-big{font-size:40px;line-height:1;letter-spacing:.02em;text-shadow:0 0 18px rgba(0,229,255,.25)}.lmc-big i{font-style:normal;color:#5d7aa8;margin:0 2px}@media(min-width:768px){.lmc-big{font-size:56px}}
.lmc-min{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--ln);border-radius:999px;padding:4px 10px;font-size:13px;font-weight:700;white-space:nowrap}.lmc-min.on{border-color:rgba(55,196,111,.6);color:var(--lg);background:rgba(55,196,111,.08)}.lmc-mid small{font-size:12px;color:#8fb4e6}
.lmc-fo{display:flex;gap:3px}.lmc-fo i{font-style:normal;width:20px;height:20px;border-radius:50%;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;color:#04121f}.lmc-fo .fV{background:var(--lg)}.lmc-fo .fE{background:#9aa6bf}.lmc-fo .fD{background:var(--lr)}
.lmc-gs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;border-top:1px solid var(--ln);padding-top:8px;position:relative;text-align:left}.lmc-gs ul{list-style:none;margin:0;padding:0;font-size:13px}.lmc-gs ul:last-child{text-align:right}.lmc-gs li{margin:3px 0}.lmc-gs li span{color:#8fb4e6}.lmc-gs b{color:var(--lc)}
.lmc-cols{display:grid;grid-template-columns:1fr;gap:12px;margin-top:12px}@media(min-width:1024px){.lmc-cols{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}}
.lmc-qm{margin:6px 0 10px}.lmc-qm h4{margin:0 0 6px;font-size:13px;color:#9fb3d4}.lmc-qv{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px}.lmc-q{display:grid;gap:1px;background:#0f1a30;border:1px solid var(--ln);border-radius:10px;padding:6px 8px}.lmc-q i{font-style:normal;font-size:12px;color:#b9c6e2;overflow-wrap:anywhere}.lmc-q b{font-size:16px;color:#e8f0ff}.lmc-q small{font-size:11px;color:#7f95bb}.lmc-q.sus{opacity:.55}.lmc-qd>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--lc)}.lmc-co{list-style:none;margin:6px 0;padding:0;display:grid;gap:6px;font-size:13px}.lmc-co li{background:#0f1a30;border-radius:8px;padding:6px 8px}.lmc-co small{color:#9fb3d4}
.lmc-solo-d{display:none}@media(min-width:1024px){.lmc-solo-d{display:block}.lmc-solo-m{display:none}}
.lmc-box{border:1px solid var(--ln);border-radius:16px;background:linear-gradient(180deg,#0d182d,#0a1222);padding:12px;margin-bottom:12px}.lmc-box h3{font-size:15px;margin:0 0 10px}.lmc-box.pr{border-color:rgba(0,229,255,.35)}
.lmc-chips{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 8px}.lmc-chips button{flex:none;min-height:40px;padding:0 11px;border-radius:999px;border:1px solid #2E4A78;background:transparent;color:#cfe0ff;font:600 13px Inter,sans-serif;cursor:pointer}
.lmc-chips button[aria-pressed=true]{background:var(--lc);color:#04121f;border-color:var(--lc);box-shadow:0 0 12px rgba(0,229,255,.35)}
.lmc-th{display:grid;grid-template-columns:1fr auto 1fr;font-size:13px;font-weight:700;color:#cfe0ff;margin-bottom:6px}.lmc-th span{display:flex;align-items:center;gap:6px}.lmc-th span:nth-child(2){color:#8fb4e6}.lmc-th span:last-child{justify-content:flex-end}
.lmc-r{display:grid;grid-template-columns:44px minmax(0,1fr) minmax(90px,auto) minmax(0,1fr) 44px;align-items:center;gap:6px;padding:5px 0;border-top:1px solid rgba(34,48,77,.6);font-size:13px}
.lmc-r>b{text-align:left;font-size:14px;line-height:1.2}.lmc-r>b:last-child{text-align:right}.lmc-r>b.mx{color:var(--lc)}.lmc-n{text-align:center;color:#cfe0ff;font-size:12.5px}
.lmc-bl,.lmc-br{height:8px;border-radius:99px;background:rgba(255,255,255,.07);display:flex;overflow:hidden}.lmc-bl{justify-content:flex-end}.lmc-bl i{background:linear-gradient(90deg,#1f8f55,var(--lg))}.lmc-br i{background:linear-gradient(90deg,var(--lb),#1d5fd1)}
.lmc-bl i,.lmc-br i{display:block;height:100%;border-radius:99px}
@media(max-width:400px){.lmc-r{grid-template-columns:36px minmax(0,1fr) minmax(76px,auto) minmax(0,1fr) 36px}.lmc-n{font-size:11.5px}}
.lmc-av{font-size:12.5px;color:#ffd23f;margin:0 0 8px}.lmc-av.ok{color:#8fe3b0}
.lmc-ev{list-style:none;margin:0;padding:0;max-height:360px;overflow:auto}.lmc-ev li{display:grid;grid-template-columns:44px 20px 1fr;gap:6px;align-items:center;padding:7px 4px;border-left:3px solid transparent;font-size:13px}.lmc-ev li.l{border-left-color:var(--lg)}.lmc-ev li.v{border-left-color:var(--lb)}.lmc-ev li small{color:#8fb4e6}
.lmc-ic{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:middle;margin-right:4px;flex:none}.lmc-ic.g{border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#9aa6bf)}.lmc-ic.y{background:var(--ly);width:11px}.lmc-ic.r{background:var(--lr);width:11px}.lmc-ic.c{background:linear-gradient(180deg,var(--lg) 50%,var(--lr) 50%);border-radius:50%}.lmc-ic.v{background:#9b6bff}
.lmc-ic.up{border-radius:50%;border:2px solid var(--lg)}.lmc-ic.db{background:#2E4A78}.lmc-ic.ok{border-radius:50%;background:var(--lg)}.lmc-ic.ok.w{background:var(--ly)}.lmc-ic.bud{background:var(--lc);border-radius:50%}
.lmc-p3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.lmc-p3 div{border:1px solid var(--ln);border-radius:12px;padding:8px;text-align:center}.lmc-p3 small{display:block;font-size:12px;color:#b9c6e2}.lmc-p3 b{font-size:22px}.lmc-p3 .l b{color:var(--lg)}.lmc-p3 .v b{color:var(--lb)}
.lmc-pb{display:flex;height:10px;border-radius:99px;overflow:hidden;margin:10px 0 4px}.lmc-pb i{display:block}.lmc-pb .l{background:var(--lg)}.lmc-pb .x{background:#9aa6bf}.lmc-pb .v{background:var(--lb)}
.lmc-in{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;margin:0;font-size:13px}.lmc-in dt{color:#8fb4e6}.lmc-in dd{margin:0}
.lmc-al{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:600px){.lmc-al{grid-template-columns:1fr 1fr}}.lmc-al h4{margin:0;font-size:14px}.lmc-al ol{list-style:none;margin:0;padding:0;font-size:13px}.lmc-al li{display:flex;gap:8px;padding:3px 0}.lmc-al li span{width:24px;color:var(--lc);font-weight:700;text-align:right}
.lmc-st{display:grid;grid-template-columns:1fr;gap:6px;border:1px solid var(--ln);border-radius:14px;padding:10px 12px;font-size:12.5px;color:#b9c6e2;background:#0a1222}@media(min-width:768px){.lmc-st{grid-template-columns:1fr 1fr}}@media(min-width:1280px){.lmc-st{grid-template-columns:repeat(4,auto)}}.lmc-st b{color:#e8f0ff}
.lmc-links{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.lmc-links .btn{min-height:44px;display:inline-flex;align-items:center;text-decoration:none}
`;
  document.head.appendChild(st);
})();
