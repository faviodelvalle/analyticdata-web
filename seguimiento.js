/* SEGUIMIENTO DE ROI · AnalyticData (pedido de FAVIO, 7-dic-2026 23:26 ART: "quiero hacer un seguimiento real a mi ROI
   o a mis apuestas", con filtros diario, 48 h, semanal, 15 días, 30 días, 3 meses, 6 meses y 1 año, gráficos y
   análisis de ROI semanal, mensual y anual "con gráfico de arriba y abajo").
   Pantalla #seguimiento. Lee Mi banca (ADX.banca: mismos registros, sin cambiar su formato) y usa los gráficos de
   cuentas-v2.js. Pide perfil (cuentas-v2.js). Con cuenta real, Mi banca se guarda en la cuenta (005_banca_usuario.sql).
   Solo mide lo registrado: nunca sugiere importes, cuotas ni cómo recuperar pérdidas. ROI = resultado ÷ importe liquidado. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S || !A.cuentasV2) return;
  const {S, V, esc} = A, G = A.cuentasV2, U = S.ui;
  const Lg = (es, en) => (S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? '—' : (x > 0 ? '+' : '') + nf(100 * x, d) + ' %');
  const DIA = 864e5, VERDE = '#22C55E', ROJO = '#F05252';
  const RANGOS = () => [
    {k: '24h', t: Lg('24 h', '24 h'), ms: DIA, b: 'reg'}, {k: '48h', t: Lg('48 h', '48 h'), ms: 2 * DIA, b: 'reg'},
    {k: '7d', t: Lg('Semana', 'Week'), ms: 7 * DIA, b: 'dia'}, {k: '15d', t: Lg('15 días', '15 days'), ms: 15 * DIA, b: 'dia'},
    {k: '30d', t: Lg('30 días', '30 days'), ms: 30 * DIA, b: 'dia'}, {k: '3m', t: Lg('3 meses', '3 months'), ms: 91 * DIA, b: 'sem'},
    {k: '6m', t: Lg('6 meses', '6 months'), ms: 182 * DIA, b: 'mes'}, {k: '1a', t: Lg('1 año', '1 year'), ms: 365 * DIA, b: 'mes'},
    {k: 'todo', t: Lg('Todo', 'All'), ms: Infinity, b: 'mes'}];

  /* ---------- datos ---------- */
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function cuando(r) {   /* hora del registro: la de creación si coincide con su fecha; si no, el mediodía de la fecha */
    const c = parseInt(String(r.t || '').slice(0, -4), 36);
    if (c > 1.6e12 && c < 4e12 && iso(new Date(c)) === r.fecha) return c;
    const f = new Date((r.fecha || '1970-01-01') + 'T12:00:00').getTime(); return isNaN(f) ? 0 : f;
  }
  const gan = (r) => (A.banca ? A.banca.ganancia(r) : 0);
  const liq = (r) => (A.banca ? A.banca.liquidado(r) : false);
  function ejemplo() {
    const reg = [], mov = [{t: 'e0', tipo: 'aporte', importe: 0, fecha: iso(new Date(Date.now() - 400 * DIA))}]; let s = 7;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (let i = 380; i >= 0; i -= 1 + Math.floor(rnd() * 3)) {
      const f = new Date(Date.now() - i * DIA - rnd() * 6 * 36e5), cuota = +(1.4 + rnd() * 1.6).toFixed(2), p = 1 / cuota + 0.03;
      const est = i < 1 && rnd() < 0.5 ? 'pendiente' : rnd() < p ? 'ganado' : 'perdido';
      reg.push({t: f.getTime().toString(36) + 'ej' + String(i).padStart(2, '0').slice(-2), fecha: iso(f), partido: 'Partido de ejemplo', competicion: ['Liga Profesional', 'Premier League', 'LaLiga', 'Serie A'][Math.floor(rnd() * 4)], cuota, importe: 1000 * (1 + Math.floor(rnd() * 3)), estado: est});
    }
    return {moneda: 'ARS', inicial: 100000, reg, mov: []};
  }
  function datos() {
    const ej = !!U.sgEj, b = ej ? ejemplo() : (A.banca ? A.banca.leer() : {reg: [], mov: [], inicial: 0});
    const R = (b.reg || []).map((r) => Object.assign({}, r, {ts: cuando(r)})).sort((x, y) => x.ts - y.ts);
    const M = (b.mov || []).map((m) => Object.assign({}, m, {ts: new Date((m.fecha || '1970-01-01') + 'T00:00:00').getTime()}));
    return {ej, b, R, M, mon: b.moneda || ''};
  }
  const fmtM = (v, mon) => (v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v)) + (mon ? ' ' + mon : ''));
  const fmtA = (v, mon) => (v == null || !isFinite(v) ? '—' : nf(v) + (mon ? ' ' + mon : ''));
  function resumen(L) {
    const S1 = L.filter(liq), g = S1.filter((r) => r.estado === 'ganado').length, p = S1.filter((r) => r.estado === 'perdido').length;
    const neto = S1.reduce((s, r) => s + gan(r), 0), imp = S1.reduce((s, r) => s + (+r.importe || 0), 0);
    let ac = 0, pico = 0, caida = 0; for (const r of S1) { ac += gan(r); pico = Math.max(pico, ac); caida = Math.max(caida, pico - ac); }
    return {n: S1.length, g, p, pend: L.filter((r) => r.estado === 'pendiente').length, neto, imp, roi: imp ? neto / imp : null, acierto: g + p ? g / (g + p) : null, caida};
  }
  /* agrupar por período */
  const lunes = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const claveDe = (t, b) => { const d = new Date(t); if (b === 'dia') return iso(d); if (b === 'sem') return iso(new Date(lunes(t))); if (b === 'mes') return iso(d).slice(0, 7); return String(d.getFullYear()); };
  const etiqueta = (k, b) => { if (b === 'año') return k; if (b === 'mes') { const [y, m] = k.split('-'); return new Date(+y, +m - 1, 1).toLocaleDateString(LOC(), {month: 'short', year: '2-digit'}).replace('.', ''); } const [y, m, d] = k.split('-'); return `${d}/${m}`; };
  function periodos(L, b, desde, hasta) {
    const out = new Map();
    if (b !== 'reg' && isFinite(desde)) {   /* períodos vacíos también, para que se vea el ritmo real */
      let t = desde; const paso = b === 'dia' ? DIA : b === 'sem' ? 7 * DIA : 28 * DIA;
      while (t <= hasta) { const k = claveDe(t, b); if (!out.has(k)) out.set(k, []); t += paso; }
      const k2 = claveDe(hasta, b); if (!out.has(k2)) out.set(k2, []);
    }
    for (const r of L) { const k = claveDe(r.ts, b); if (!out.has(k)) out.set(k, []); out.get(k).push(r); }
    return [...out.entries()].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([k, X]) => Object.assign({k, t: etiqueta(k, b)}, resumen(X)));
  }

  /* ---------- gráfico de subas y bajas (barras verdes arriba, rojas abajo, desde cero) ---------- */
  function subasBajas(d, {W = 320, alto = 170, fmt = (v) => nf(v), campo = 'v', ax} = {}) {
    ax = ax || ((v) => { const a = Math.abs(v), sg = v > 0 ? '+' : v < 0 ? '−' : ''; return sg + (a >= 1e6 ? nf(a / 1e6, 1) + 'M' : a >= 1e3 ? nf(a / 1e3, a >= 1e4 ? 0 : 1) + 'k' : nf(a)); });
    const H = alto, pt = 12, pb = 22, n = d.length; if (!n) return '';
    const max = Math.max(1e-9, ...d.map((x) => Math.abs(x[campo] || 0))), y0 = pt + (H - pt - pb) / 2, esc1 = (H - pt - pb) / 2 / max;
    const gx = 48, paso = (W - gx - 4) / n, bw = Math.max(2, Math.min(W > 400 ? 34 : 26, paso - (n > 40 ? 1 : 4)));
    const barras = d.map((x, i) => { const v = x[campo] || 0, h = Math.abs(v) * esc1, cx = gx + paso * i + paso / 2, arriba = v >= 0, r = Math.min(3, h / 2, bw / 2);
      const y = arriba ? y0 - h : y0;
      const path = h > 0.5 ? (arriba ? `<path d="M${cx - bw / 2} ${y0} V${y + r} Q${cx - bw / 2} ${y} ${cx - bw / 2 + r} ${y} H${cx + bw / 2 - r} Q${cx + bw / 2} ${y} ${cx + bw / 2} ${y + r} V${y0} Z" fill="${VERDE}"/>`
        : `<path d="M${cx - bw / 2} ${y0} V${y0 + h - r} Q${cx - bw / 2} ${y0 + h} ${cx - bw / 2 + r} ${y0 + h} H${cx + bw / 2 - r} Q${cx + bw / 2} ${y0 + h} ${cx + bw / 2} ${y0 + h - r} V${y0} Z" fill="${ROJO}"/>`) : '';
      const lab = n <= (W > 400 ? 14 : 8) || i % Math.ceil(n / (W > 400 ? 10 : 6)) === 0 || i === n - 1;
      return `<g class="cv2-hit" data-tt="${esc(x.tt || x.t + ': ' + fmt(v))}" tabindex="0"><rect x="${cx - paso / 2}" y="${pt}" width="${paso}" height="${H - pt}" fill="transparent"/>${path}${lab ? `<text x="${cx}" y="${H - 6}" text-anchor="middle" class="cv2-ax">${esc(x.t)}</text>` : ''}</g>`; }).join('');
    return `<svg class="cv2-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(Lg('Subas y bajas por período', 'Ups and downs by period'))}"><text x="0" y="${pt + 8}" class="cv2-ax">${esc(ax(max))}</text><text x="0" y="${H - pb - 2}" class="cv2-ax">${esc(ax(-max))}</text><text x="0" y="${y0 + 3}" class="cv2-ax">0</text><line x1="${gx - 4}" x2="${W}" y1="${y0}" y2="${y0}" class="cv2-base"/>${barras}</svg>`;
  }

  /* ---------- vista ---------- */
  function vista() {
    const D = datos(), RG = RANGOS(), rg = RG.find((x) => x.k === U.sgRango) || RG[4], ahora = Date.now();
    const desde = isFinite(rg.ms) ? ahora - rg.ms : (D.R[0] ? D.R[0].ts : ahora), L = D.R.filter((r) => r.ts >= desde && r.ts <= ahora + DIA);
    const Rs = resumen(L), mon = D.mon, sy = G.estadoSync();
    const kpi = (t, v, s, tono = '') => `<div class="cv2-kpi ${tono}"><div><small>${t}</small><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div></div>`;
    const tono = (v) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
    const chips = `<div class="sg-chips" role="group" aria-label="${Lg('Período', 'Period')}">${RG.map((x) => `<button type="button" class="${x.k === rg.k ? 'on' : ''}" aria-pressed="${x.k === rg.k}" data-sgr="${x.k}">${x.t}</button>`).join('')}</div>`;
    const cab = `${G.migas(Lg('Seguimiento de ROI', 'ROI tracking'))}
    ${D.ej ? `<p class="alerta warn cv2-ejb" role="status"><b>${Lg('EJEMPLO', 'EXAMPLE')}.</b> ${Lg('Registros inventados para mostrar el panel. No son tus datos.', 'Made-up records to preview the panel.')} <button class="btn" type="button" data-sgej="0">${Lg('Volver a mis datos', 'Back to my data')}</button></p>` : ''}
    <header class="sg-head"><div><h1>${Lg('Seguimiento de ROI', 'ROI tracking')}</h1><p class="cv2-sub">${Lg('Tu resultado real con lo que registraste en Mi banca. ROI = resultado ÷ importe de los registros liquidados. Con cuenta real se guarda en tu cuenta; el equipo ve estadísticas por FAN #, nunca tu correo.', 'Your real result from what you logged in My bankroll. ROI = result ÷ settled stake.')}</p></div>
    <span class="cv2-badge ${sy.c === 'ok' ? 'ok' : ''}">${G.icono.escudo}<span>${esc(sy.t)}</span></span></header>`;
    if (!D.R.length) return `<div class="cv2 sg">${cab}<section class="cv2-graf cv2-g-full cv2-inicio"><div class="sg-vacio-ilus">${subasBajas([{t: '', v: 3}, {t: '', v: -2}, {t: '', v: 4}, {t: '', v: -1}, {t: '', v: 2}, {t: '', v: 5}], {W: 320, alto: 150})}</div><div><h3>${Lg('Empezá tu seguimiento real', 'Start your real tracking')}</h3><p class="cv2-sub">${Lg('1) Abrí Mi banca y cargá tu capital inicial. 2) Registrá cada jugada con su importe y cuota. 3) Cuando termine el partido, marcala como ganada o perdida. Acá vas a ver tu ROI de las últimas 24 h hasta 1 año.', '1) Open My bankroll and set your starting capital. 2) Log each pick with stake and odds. 3) Settle it after the match. Your ROI appears here, from 24 h to 1 year.')}</p><div class="cv2-ctas cv2-izq"><a class="btn pri" href="#banca">${Lg('Abrir Mi banca', 'Open my bankroll')}</a><button class="btn" type="button" data-sgej="1">${Lg('Ver ejemplo', 'View example')}</button></div></div></section></div>`;

    /* períodos del rango y curva de capital */
    const P = periodos(L, rg.b === 'reg' ? 'reg' : rg.b, desde, ahora);
    const barrasP = rg.b === 'reg' ? L.filter(liq).map((r, i) => ({t: new Date(r.ts).toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'}), v: gan(r), tt: `${esc(r.partido || '#' + (i + 1))} · ${fmtM(gan(r), mon)}`}))
      : P.map((x) => ({t: x.t, v: x.neto, tt: `${x.t}: ${fmtM(x.neto, mon)} · ROI ${pc(x.roi)} · ${x.n} ${Lg('registros', 'records')}`}));
    const antes = D.R.filter((r) => r.ts < desde && liq(r)).reduce((s, r) => s + gan(r), 0) + D.M.filter((m) => m.ts < desde).reduce((s, m) => s + (m.tipo === 'retiro' ? -m.importe : +m.importe || 0), 0);
    let cap = (+D.b.inicial || 0) + antes;
    const ev = [...L.filter(liq).map((r) => ({ts: r.ts, d: gan(r)})), ...D.M.filter((m) => m.ts >= desde).map((m) => ({ts: m.ts, d: m.tipo === 'retiro' ? -m.importe : +m.importe || 0}))].sort((x, y) => x.ts - y.ts);
    const curva = [{t: new Date(desde).toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit'}), v: cap}].concat(ev.map((e) => { cap += e.d; return {t: new Date(e.ts).toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit'}), v: cap, tt: `${new Date(e.ts).toLocaleDateString(LOC())}: ${fmtA(cap, mon)} (${fmtM(e.d, mon)})`}; }));
    const porComp = {}; for (const r of L.filter(liq)) { const k = r.competicion || Lg('Sin competición', 'No competition'), x = porComp[k] ||= {n: 0, neto: 0, imp: 0}; x.n++; x.neto += gan(r); x.imp += +r.importe || 0; }
    const comp = Object.entries(porComp).sort((a, b) => b[1].n - a[1].n).slice(0, 6).map(([k, x]) => ({t: esc(k), v: Math.abs(x.neto), max: Math.max(...Object.values(porComp).map((y) => Math.abs(y.neto))) || 1, c: x.neto >= 0 ? VERDE : ROJO, txt: `${fmtM(x.neto, '')} · ${pc(x.imp ? x.neto / x.imp : null, 0)}`}));

    const g1 = G.tarjeta(Lg('Subas y bajas', 'Ups and downs'), rg.b === 'reg' ? Lg('Resultado de cada registro liquidado', 'Result of each settled record') : Lg(`Resultado por ${rg.b === 'dia' ? 'día' : rg.b === 'sem' ? 'semana' : 'mes'}: verde arriba, rojo abajo`, `Result per ${rg.b === 'dia' ? 'day' : rg.b === 'sem' ? 'week' : 'month'}: green up, red down`),
      barrasP.length ? G.adapt(subasBajas, barrasP, {fmt: (v) => fmtM(v, mon)}) + G.tablaDe([Lg('Período', 'Period'), Lg('Resultado', 'Result')], barrasP.map((x) => [x.t, (x.v > 0 ? '▲ ' : x.v < 0 ? '▼ ' : '') + fmtM(x.v, mon)])) : G.vacio(Lg('Sin registros liquidados en este período.', 'No settled records in this period.')), D.ej, 'cv2-g-ancho');
    const g2 = G.tarjeta(Lg('Aciertos', 'Hits'), Lg('Registros del período', 'Records in the period'), G.dona([{t: Lg('Ganados', 'Won'), v: Rs.g, c: VERDE}, {t: Lg('Perdidos', 'Lost'), v: Rs.p, c: ROJO}, {t: Lg('Pendientes', 'Pending'), v: Rs.pend, c: '#6B7A99'}], Rs.acierto == null ? '—' : nf(100 * Rs.acierto, 0) + '%', Lg('acierto', 'hit rate')), D.ej);
    const g3 = G.tarjeta(Lg('Evolución del capital', 'Capital evolution'), Lg('Capital tras cada registro liquidado, aporte o retiro', 'Capital after each settled record, deposit or withdrawal'), curva.length > 1 ? G.adapt(G.linea, curva, {color: '#36A86E', cero: false, fmt: (v) => fmtA(v, mon)}) : G.vacio(Lg('Sin movimientos en este período.', 'No movement in this period.')), D.ej, 'cv2-g-ancho');
    const g4 = G.tarjeta(Lg('Por competición', 'By competition'), Lg('Resultado y ROI', 'Result and ROI'), comp.length ? G.barrasH(comp) : G.vacio('—'), D.ej);

    /* ROI semanal, mensual y anual */
    const tab = ['semanal', 'mensual', 'anual'].includes(U.sgTab) ? U.sgTab : 'semanal';
    const liqAll = D.R.filter(liq);
    const T = tab === 'semanal' ? periodos(liqAll, 'sem', lunes(ahora) - 11 * 7 * DIA, ahora).slice(-12) : tab === 'mensual' ? periodos(liqAll, 'mes', new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1).getTime(), ahora).slice(-12) : periodos(liqAll, 'año', NaN, ahora);
    const tabs = `<div class="cv2-tabs sg-tabs" role="tablist">${[['semanal', Lg('Semanal', 'Weekly')], ['mensual', Lg('Mensual', 'Monthly')], ['anual', Lg('Anual', 'Yearly')]].map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-sgt="${k}">${t}</button>`).join('')}</div>`;
    const tablaRoi = `<div class="scroll"><table class="t sg-t"><thead><tr><th scope="col">${tab === 'semanal' ? Lg('Semana del', 'Week of') : tab === 'mensual' ? Lg('Mes', 'Month') : Lg('Año', 'Year')}</th><th scope="col">${Lg('Registros', 'Records')}</th><th scope="col">${Lg('Apostado', 'Staked')}</th><th scope="col">${Lg('Resultado', 'Result')}</th><th scope="col">ROI</th><th scope="col">${Lg('Acierto', 'Hit rate')}</th></tr></thead><tbody>${T.slice().reverse().map((x) => `<tr><td>${x.t}</td><td>${nf(x.n)}</td><td>${fmtA(x.imp, mon)}</td><td class="${x.neto > 0 ? 'sg-pos' : x.neto < 0 ? 'sg-neg' : ''}">${x.neto > 0 ? '▲ ' : x.neto < 0 ? '▼ ' : ''}${fmtM(x.neto, mon)}</td><td class="${x.roi > 0 ? 'sg-pos' : x.roi < 0 ? 'sg-neg' : ''}"><b>${pc(x.roi)}</b></td><td>${x.acierto == null ? '—' : nf(100 * x.acierto, 0) + '%'}</td></tr>`).join('')}</tbody></table></div>`;
    const roiG = T.length ? G.adapt(subasBajas, T.map((x) => ({t: x.t, v: x.roi || 0, tt: `${x.t}: ROI ${pc(x.roi)} · ${fmtM(x.neto, mon)}`})), {fmt: (v) => pc(v, 0), ax: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(100 * v), 0) + '%'}) : G.vacio('—');
    const roiSec = `<section class="cv2-graf cv2-g-full sg-roi"><header><h3>${Lg('ROI por período', 'ROI by period')}</h3>${G.marcaEj(D.ej)}</header><p class="cv2-sub">${Lg('Barras: ROI de cada semana, mes o año (verde ganancia, rojo pérdida). Incluye todos tus registros, no solo el filtro de arriba.', 'Bars: ROI of each week, month or year. Uses all your records, not only the filter above.')}</p>${tabs}<div class="sg-roi-c"><div>${roiG}</div>${tablaRoi}</div></section>`;

    return `<div class="cv2 sg">${cab}${chips}
    <div class="cv2-kpis sg-kpis">${kpi(Lg('Resultado', 'Result'), fmtM(Rs.neto, mon), rg.t, tono(Rs.neto))}${kpi('ROI', pc(Rs.roi), Lg('sobre lo liquidado', 'on settled stake'), tono(Rs.roi))}${kpi(Lg('Acierto', 'Hit rate'), Rs.acierto == null ? '—' : nf(100 * Rs.acierto, 0) + '%', `${Rs.g}/${Rs.g + Rs.p}`)}${kpi(Lg('Apostado', 'Staked'), fmtA(Rs.imp, mon), Lg('liquidado', 'settled'))}${kpi(Lg('Registros', 'Records'), nf(Rs.n), `${nf(Rs.pend)} ${Lg('pendientes', 'pending')}`)}${kpi(Lg('Caída máxima', 'Max drawdown'), Rs.caida ? fmtM(-Rs.caida, mon) : '—', Lg('desde el mejor momento', 'from the peak'), Rs.caida ? 'neg' : '')}</div>
    <div class="cv2-grafs">${g1}${g2}${g4}${g3}</div>${roiSec}
    <p class="nota sg-nota">${Lg('Este panel solo mide lo que registraste. No sugiere importes ni cuotas, y no propone recuperar pérdidas. Si sentís que perdés el control, usá la pausa de Mi banca.', 'This panel only measures what you logged. It never suggests stakes or chasing losses. Use the pause in My bankroll if needed.')} <a href="#banca">${Lg('Ir a Mi banca', 'Go to My bankroll')}</a></p></div>`;
  }
  V._seguimiento = vista;
  if (typeof V.seguimiento !== 'function') V.seguimiento = (a) => (G.conPerfil() ? vista(a) : V.cuenta());

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-sgr],[data-sgt],[data-sgej]'); if (!b) return;
    if (b.dataset.sgr) U.sgRango = b.dataset.sgr; else if (b.dataset.sgt) U.sgTab = b.dataset.sgt; else U.sgEj = b.dataset.sgej === '1';
    A.rerender();
  });
  /* acceso directo desde Mi banca */
  const d0 = A.despues;
  A.despues = (v) => { if (typeof d0 === 'function') d0(v); if (v === 'seguimiento') { const c = document.querySelector('#app .sg-chips .on'); if (c && c.scrollIntoView) { const box = c.parentElement; box.scrollLeft = c.offsetLeft - box.clientWidth / 2 + c.clientWidth / 2; } } if (v === 'banca' && G.conPerfil()) { const h = document.querySelector('#app h1'); if (h && !document.querySelector('#app .sg-ir')) h.insertAdjacentHTML('afterend', `<p class="sg-ir"><a class="btn pri" href="#seguimiento">${G.icono.analytics}<span>${Lg('Seguimiento de ROI: 24 h a 1 año', 'ROI tracking: 24 h to 1 year')}</span></a> <span class="cv2-badge ${G.estadoSync().c === 'ok' ? 'ok' : ''}">${esc(G.estadoSync().t)}</span></p>`); } };
})();
