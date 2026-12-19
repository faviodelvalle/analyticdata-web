/* MI PLAN · AD Plan & Discipline Intelligence V1.0 (órdenes de FAVIO del 7-dic-2026, docs/ordenes/ORDEN_AD_PLAN_DISCIPLINE_*).
   Organiza #banca en pestañas (Mi banca, Historial, Disciplina, Laboratorio) siguiendo las referencias visuales de FAVIO.
   - Período de planificación (diario, semanal, mensual o personalizado) con estados: borrador, activo, próximo al límite,
     objetivo alcanzado, límite alcanzado, período finalizado, cerrado por el usuario, archivado. Cada cambio queda con fecha, hora y motivo.
   - Límites congelados al iniciar. Control conservador: pérdidas brutas liquidadas + importes pendientes; las ganancias no liberan
     capacidad. Límite acumulado sobre el capital original. Siempre manda el más restrictivo.
   - Cierre automático por seis motivos. Un período cerrado no se reabre cambiando parámetros y el siguiente arranca recién
     cuando termina el plazo del cerrado. El objetivo es solo una referencia y no se arrastra.
   - Pausa automática por caída desde el máximo (30 % por defecto) y opción "Apartar ganancias" (20 %, apagada por defecto).
   - Nunca se calculan importes ni cuotas para apostar. Todo queda en este navegador. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.V || !AD.V.banca || !AD.banca || !AD.bancaControl || !AD.S || !AD.CP) return;
  const {V, S, esc} = AD, {nf, ic} = AD.CP, BK = AD.banca, BC = AD.bancaControl;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const H24 = 864e5;
  const pc = (x, d = 0) => (x == null || !Number.isFinite(x) ? '—' : nf(100 * x, d) + '%');
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoy = () => iso(new Date());
  const ahora = () => new Date().toISOString();
  const fHora = (t) => new Date(t).toLocaleString(en() ? 'en-GB' : 'es-AR', {dateStyle: 'medium', timeStyle: 'short'});

  /* mensajes del punto 13 de la orden, textuales */
  const MSG = {
    objetivo: () => Lg('Alcanzaste el objetivo que habías establecido. Cerrá el período y respetá tu plan.', 'You reached the goal you had set. Close the period and stick to your plan.'),
    limite: () => Lg('Alcanzaste el límite de pérdida establecido. No aumentes tu exposición para intentar recuperar el dinero.', 'You reached the loss limit you set. Do not increase your exposure to try to win the money back.'),
    finalizado: () => Lg('Tu período ha finalizado. El objetivo económico no es una obligación y no se trasladará al siguiente período.', 'Your period has ended. The money goal is not an obligation and will not carry over to the next period.'),
    dependencia: () => Lg('Dos o más combinaciones comparten un acontecimiento. Sus resultados podrían estar correlacionados.', 'Two or more combinations share an event. Their results could be correlated.')
  };
  const ESTADOS = () => ({borrador: Lg('Borrador', 'Draft'), activo: Lg('Activo', 'Active'), proximo: Lg('Próximo al límite', 'Near the limit'), objetivo: Lg('Objetivo alcanzado', 'Goal reached'),
    limite: Lg('Límite alcanzado', 'Limit reached'), finalizado: Lg('Período finalizado', 'Period ended'), cerrado: Lg('Cerrado por vos', 'Closed by you'), archivado: Lg('Archivado', 'Archived')});
  const CERRADO = ['objetivo', 'limite', 'finalizado', 'cerrado'];

  /* ---------- funciones puras (pruebas en pruebas/plan.test.js) ---------- */
  function finPeriodo(tipo, inicio, finPers) {
    const d = new Date(inicio + 'T12:00:00');
    if (tipo === 'dia') return inicio;
    if (tipo === 'semana') { d.setDate(d.getDate() + 6); return iso(d); }
    if (tipo === 'mes') { d.setMonth(d.getMonth() + 1); d.setDate(d.getDate() - 1); return iso(d); }
    return finPers && finPers >= inicio ? finPers : inicio;
  }
  /* uso del período: pérdidas brutas liquidadas + pendientes (control conservador); las ganancias no compensan */
  function uso(per, R, ganancia) {
    const X = R.filter((r) => r.fecha >= per.inicio && r.fecha <= per.fin && r.estado !== 'anulado');
    let perdBr = 0, gan = 0, pend = 0, expo = 0, neto = 0;
    for (const r of X) {
      expo += r.importe;
      if (r.estado === 'pendiente') { pend += r.importe; continue; }
      const g = ganancia(r); neto += g; if (g < 0) perdBr -= g; else gan += g;
    }
    return {n: X.length, perdBr, gan, pend, expo, neto, conservador: perdBr + pend};
  }
  /* qué estado corresponde (sin efectos). Devuelve {estado, motivo} */
  function evaluar(per, U, perdAcum, hoyS) {
    const L = per.lim, cap = per.capInicio;
    const limPerd = Math.min(cap * L.perd / 100, Math.max(0, per.capOriginal * L.acum / 100 - perdAcum));
    const limExpo = cap * L.expo / 100;
    if (U.conservador >= limPerd - 1e-9 && limPerd >= 0 && (U.n > 0 || perdAcum > 0)) return {estado: 'limite', motivo: 'perdida', limPerd, limExpo};
    if (L.expo > 0 && U.expo >= limExpo - 1e-9 && U.n > 0) return {estado: 'limite', motivo: 'exposicion', limPerd, limExpo};
    if (L.maxReg > 0 && U.n >= L.maxReg) return {estado: 'limite', motivo: 'registros', limPerd, limExpo};
    if (L.obj > 0 && U.neto >= cap * L.obj / 100) return {estado: 'objetivo', motivo: 'objetivo', limPerd, limExpo};
    if (hoyS > per.fin) return {estado: 'finalizado', motivo: 'tiempo', limPerd, limExpo};
    if (U.conservador >= 0.8 * limPerd || (L.expo > 0 && U.expo >= 0.8 * limExpo)) return {estado: 'proximo', motivo: 'aviso', limPerd, limExpo};
    return {estado: 'activo', motivo: '', limPerd, limExpo};
  }
  const conjunta = (P) => { let a = 1; return P.map((p) => { const antes = a; a *= p; return {agrega: p, conjunta: a, baja_puntos: 100 * (antes - a)}; }); };
  AD.plan = {finPeriodo, uso, evaluar, conjunta, MSG};

  /* ---------- estado guardado ---------- */
  const DEF = () => ({tipo: 'dia', obj: 0, maxReg: 0, caida: 30, apartar: false});
  function cfgP(b) { b.planCfg ||= DEF(); return b.planCfg; }
  function log(b, tipo, desc) { (b.alog ||= []).push({t: ahora(), tipo, desc}); if (b.alog.length > 200) b.alog = b.alog.slice(-200); }
  const motivoTxt = (m) => ({perdida: Lg('límite de pérdida', 'loss limit'), exposicion: Lg('límite de exposición', 'exposure limit'), registros: Lg('cantidad máxima de registros', 'max number of records'),
    objetivo: Lg('objetivo declarado', 'declared goal'), tiempo: Lg('fin del plazo', 'end of the period'), usuario: Lg('pedido tuyo', 'your request')}[m] || m);

  function informe(b, per, U) {
    const R = b.reg.filter((r) => r.fecha >= per.inicio && r.fecha <= per.fin && r.estado !== 'anulado');
    const liq = R.filter(BK.liquidado), con = liq.filter((r) => r.prob != null && r.estado !== 'parcial');
    const imp = liq.reduce((s, r) => s + r.importe, 0);
    return {capInicio: per.capInicio, capFin: per.capInicio + U.neto, neto: U.neto, roi: imp ? U.neto / imp : null, gan: U.gan, perd: U.perdBr, expoMax: U.expo,
      simples: R.filter((r) => !r.conjunto).length, conjuntas: R.filter((r) => r.conjunto).length,
      probMedia: con.length ? con.reduce((s, r) => s + r.prob / 100, 0) / con.length : null, aciertoReal: con.length ? con.filter((r) => r.estado === 'ganado').length / con.length : null, nProb: con.length,
      cumplio: U.n === 0 || U.conservador <= per.capInicio * per.lim.perd / 100 + 1e-9};
  }

  /* revisa el período y la pausa por caída; registra los cambios. Se llama al dibujar. */
  function revisar(b) {
    const per = b.per, M = BK.metricas(b), c = cfgP(b);
    /* pausa automática por caída desde el máximo */
    /* caída ajustada por aportes y retiros (error E1 del diagnóstico del 19-dic: antes un retiro contaba como pérdida y pausaba) */
    const caida = M.caidaAj || 0;
    if (c.caida > 0 && caida >= c.caida / 100 && !(b.lim.pausaHasta >= hoy())) {
      const d = new Date(Date.now() + 7 * H24); b.lim.pausaHasta = iso(d);
      log(b, 'pausa', Lg(`Caída del ${pc(caida, 1)} desde tu máximo: pausa automática de 7 días.`, `${pc(caida, 1)} drop from your peak: automatic 7-day break.`)); BK.guardar();
    }
    /* apartar ganancias: 20 % de cada máximo nuevo desde que se activó */
    /* apartar: 20 % de cada máximo nuevo del RESULTADO de los registros; un aporte no es ganancia (error E2 del 19-dic).
       Quien ya lo tenía activo arranca desde su resultado máximo actual; la reserva ya apartada nunca baja. */
    if (c.apartar) { c.baseRes ??= M.crPico; b.reserva = Math.max(b.reserva || 0, 0.2 * Math.max(0, M.crPico - c.baseRes)); }
    if (!per || per.estado === 'borrador' || per.estado === 'archivado' || CERRADO.includes(per.estado)) return;
    const U = uso(per, b.reg, BK.ganancia), perdAcum = Math.max(0, -M.neto);
    const E = evaluar(per, U, perdAcum, hoy());
    const key = (k) => { per.av ||= {}; if (per.av[k]) return false; per.av[k] = 1; return true; };
    if (U.conservador >= 0.6 * E.limPerd && E.limPerd > 0 && key('p60')) log(b, 'seguimiento', Lg(`Pérdidas y pendientes en ${BK.fmtM(U.conservador, b)} (${pc(U.conservador / E.limPerd)} del límite del período).`, `Losses and pending at ${BK.fmtM(U.conservador, b)} (${pc(U.conservador / E.limPerd)} of the period limit).`));
    if (U.conservador >= 0.9 * E.limPerd && E.limPerd > 0 && key('p90')) log(b, 'aviso', Lg(`Pérdidas y pendientes en ${pc(U.conservador / E.limPerd)} del límite del período.`, `Losses and pending at ${pc(U.conservador / E.limPerd)} of the period limit.`));
    const pend = b.reg.filter((r) => r.estado === 'pendiente'), vistos = {};
    for (const r of pend) for (const pt of String(r.partido).split('+').map((x) => x.trim().toLowerCase()).filter(Boolean)) { if (vistos[pt] && key('dep:' + pt)) log(b, 'dependencia', MSG.dependencia()); vistos[pt] = 1; }
    if (E.estado !== per.estado) {
      per.estado = E.estado; (per.hist ||= []).push({t: ahora(), estado: E.estado, motivo: E.motivo});
      if (CERRADO.includes(E.estado)) { per.cierre = {t: ahora(), motivo: E.motivo}; per.informe = informe(b, per, U); log(b, E.estado === 'objetivo' ? 'objetivo' : E.estado === 'finalizado' ? 'cierre' : 'limite', `${ESTADOS()[E.estado]}: ${motivoTxt(E.motivo)}.`); }
      else if (E.estado === 'proximo') log(b, 'aviso', Lg('El período está cerca de su límite.', 'The period is close to its limit.'));
      BK.guardar();
    }
  }

  /* ---------- gráficos ---------- */
  function barrasDia(b, limExpo) {
    const R = b.reg.filter((r) => r.fecha === hoy() && r.estado !== 'anulado');
    if (!R.length) return `<p class="nota">${Lg('Sin registros hoy.', 'No records today.')}</p>`;
    let a = 0; const P = R.map((r) => (a += r.importe)), max = Math.max(limExpo || 0, a) * 1.1 || 1, W = 320, H = 150, bw = Math.min(28, (W - 40) / P.length - 4);
    const y = (v) => H - 20 - (v / max) * (H - 30);
    return `<svg class="bk-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Exposición acumulada de hoy', 'Today\'s cumulative exposure')}">
      ${P.map((v, i) => `<rect x="${36 + i * (bw + 4)}" y="${y(v)}" width="${bw}" height="${H - 20 - y(v)}" rx="2" fill="${limExpo && v >= limExpo ? '#e2566a' : '#22C55E'}"/>`).join('')}
      ${limExpo ? `<line x1="34" x2="${W - 4}" y1="${y(limExpo)}" y2="${y(limExpo)}" stroke="#e2566a" stroke-dasharray="5 4" stroke-width="1.5"/><text x="2" y="${y(limExpo) + 4}" class="bk-tx">${nf(limExpo, 0)}</text>` : ''}
      <text x="2" y="${H - 20}" class="bk-tx">0</text></svg>
      <p class="pl-ley"><i style="background:#22C55E"></i>${Lg('Exposición acumulada', 'Cumulative exposure')} <i class="ln"></i>${Lg('Límite de exposición del día', 'Daily exposure limit')}</p>`;
  }
  function anillo(us, lim, b, titulo) {
    const f = (v) => BK.fmtM(v, b), r = lim > 0 ? Math.min(1, us / lim) : 0, C = 2 * Math.PI * 34, col = r >= 1 ? '#e2566a' : r >= 0.8 ? '#f59e0b' : '#22C55E';
    return `<div class="pl-ring"><h4>${titulo}</h4><span class="pl-tag ${r >= 1 ? 'ko' : r >= 0.8 ? 'av' : 'ok'}">${r >= 1 ? Lg('Límite alcanzado', 'Limit reached') : r >= 0.8 ? Lg('Cerca del límite', 'Near the limit') : Lg('En rango', 'In range')}</span><div class="pl-rw"><svg viewBox="0 0 84 84" width="96" height="96" role="img" aria-label="${pc(r)}"><circle cx="42" cy="42" r="34" fill="none" stroke="#22304d" stroke-width="9"/><circle cx="42" cy="42" r="34" fill="none" stroke="${col}" stroke-width="9" stroke-dasharray="${(C * r).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 42 42)" stroke-linecap="round" class="pl-glow"/><text x="42" y="47" text-anchor="middle" class="pl-rt">${pc(r)}</text></svg>
      <dl><dt>${Lg('Usado', 'Used')}</dt><dd>${f(us)}</dd><dt>${Lg('Límite', 'Limit')}</dt><dd>${lim > 0 ? f(lim) : '—'}</dd><dt>${Lg('Disponible', 'Available')}</dt><dd class="ok">${lim > 0 ? f(Math.max(0, lim - us)) : '—'}</dd></dl></div></div>`;
  }


  /* índice de disciplina: días en regla de los últimos 30 (un día sin registros cuenta como respetado) */
  function indiceDisciplina(b, E) {
    const P = E.P, dias = [], base = Math.max(0, BK.metricas(b).actual);
    for (let i = 29; i >= 0; i--) {
      const d = iso(new Date(Date.now() - i * H24)), R = b.reg.filter((r) => r.fecha === d && r.estado !== 'anulado');
      const expo = R.reduce((s, r) => s + r.importe, 0), perd = -R.filter(BK.liquidado).reduce((s, r) => s + Math.min(0, BK.ganancia(r)), 0);
      const ok = !R.length || (expo <= base * P.expoDia / 100 + 1e-9 && perd <= base * P.perdDia / 100 + 1e-9 && R.every((r) => r.importe <= base * P.tope / 100 + 1e-9));
      dias.push({d, ok, n: R.length});
    }
    return {dias, ok: dias.filter((x) => x.ok).length};
  }
  function donaExpo(b) {
    const P = b.reg.filter((r) => r.estado === 'pendiente'), tot = P.reduce((s, r) => s + r.importe, 0);
    if (!tot) return `<p class="nota">${Lg('Sin exposición pendiente.', 'No pending exposure.')}</p>`;
    const g = {}; for (const r of P) g[r.competicion || Lg('Sin competición', 'No competition')] = (g[r.competicion || Lg('Sin competición', 'No competition')] || 0) + r.importe;
    const L = Object.entries(g).sort((a, c) => c[1] - a[1]), COL = ['#00E5FF', '#22C55E', '#3B82F6', '#A78BFA', '#F59E0B', '#94A3B8'], C = 2 * Math.PI * 34;
    let a = 0; const arcos = L.map(([, v], i) => { const f = v / tot, x = `<circle cx="42" cy="42" r="34" fill="none" stroke="${COL[i % 6]}" stroke-width="10" stroke-dasharray="${(C * f).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-C * a).toFixed(2)}" transform="rotate(-90 42 42)"/>`; a += f; return x; }).join('');
    const cap = Math.max(1, BK.metricas(b).actual);
    return `<div class="pl-rw"><svg viewBox="0 0 84 84" width="120" height="120" role="img" aria-label="${pc(tot / cap, 1)}">${arcos}<text x="42" y="44" text-anchor="middle" class="pl-rt">${pc(tot / cap, 1)}</text><text x="42" y="55" text-anchor="middle" class="bk-tx" style="font-size:7px">${Lg('del capital', 'of capital')}</text></svg>
      <ul class="pl-leg">${L.map(([k, v], i) => `<li><i style="background:${COL[i % 6]}"></i><span>${esc(k)}</span><b>${BK.fmtM(v, b)}</b><small>${pc(v / tot, 1)}</small></li>`).join('')}</ul></div>`;
  }

  /* ---------- pestañas ---------- */
  const TABS = () => [['resumen', Lg('Mi banca', 'My bankroll'), 'home'], ['historial', Lg('Historial', 'History'), 'cal'], ['disciplina', Lg('Disciplina', 'Discipline'), 'target'], ['riesgo', Lg('Riesgo', 'Risk'), 'layers'], ['lab', Lg('Laboratorio', 'Lab'), 'chart']];
  const corte = (h, a, z) => { const i = h.indexOf(a), j = h.indexOf(z); return i >= 0 && j > i ? [h.slice(0, i), h.slice(i + a.length, j), h.slice(j + z.length)] : [h, '', '']; };

  function vResumen(h, b) {
    const M = BK.metricas(b), V2 = M.curva.map((x) => x.c), mx = Math.max(...V2), mn = Math.min(...V2);
    const ret = []; for (let i = 1; i < V2.length; i++) if (V2[i - 1] > 0) ret.push(V2[i] / V2[i - 1] - 1);
    const me = ret.reduce((s, x) => s + x, 0) / (ret.length || 1), vol = ret.length > 1 ? Math.sqrt(ret.reduce((s, x) => s + (x - me) ** 2, 0) / (ret.length - 1)) : null;
    const tiles = `<div class="pl-mm"><div><span>${Lg('Máximo', 'Peak')}</span><b class="ok">${BK.fmtM(mx, b)}</b></div><div><span>${Lg('Mínimo', 'Low')}</span><b class="ko">${BK.fmtM(mn, b)}</b></div><div><span>${Lg('Volatilidad por paso', 'Volatility per step')}</span><b>${pc(vol, 1)}</b></div>${b.reserva > 0 ? `<div><span>${Lg('Ganancias apartadas', 'Profits set aside')}</span><b>${BK.fmtM(b.reserva, b)}</b></div>` : ''}</div>`;
    let [a, , z] = corte(h, '<!--bk-hist-->', '<!--/bk-hist-->'); h = a + z;
    [a, , z] = corte(h, '<!--bk-lim-->', '<!--/bk-lim-->'); h = a + z;
    return h.replace('<div class="bk-gp">', tiles + '<div class="bk-gp">');
  }

  function vHistorial(h, b) {
    const F = S.ui.bkF ||= {}, [, hist] = corte(h, '<!--bk-hist-->', '<!--/bk-hist-->');
    const R = b.reg.filter((r) => (!F.desde || r.fecha >= F.desde) && (!F.hasta || r.fecha <= F.hasta)), L = R.filter(BK.liquidado);
    const neto = L.reduce((s, r) => s + BK.ganancia(r), 0), g = L.reduce((s, r) => s + Math.max(0, BK.ganancia(r)), 0), p = -L.reduce((s, r) => s + Math.min(0, BK.ganancia(r)), 0), imp = L.reduce((s, r) => s + r.importe, 0);
    const f = (v) => BK.fmtM(v, b);
    return `<section class="pan"><form class="bk-f pl-fil" data-plform="fil"><label>${Lg('Desde', 'From')}<input type="date" name="desde" value="${esc(F.desde || '')}"></label><label>${Lg('Hasta', 'To')}<input type="date" name="hasta" value="${esc(F.hasta || '')}"></label><div class="fila-btn"><button class="btn" type="submit">${Lg('Filtrar', 'Filter')}</button></div></form>
      <div class="akg"><div class="ak"><span>${Lg('Registros liquidados', 'Settled records')}</span><b>${L.length}</b><small>${R.length - L.length} ${Lg('pendientes o anulados', 'pending or void')}</small></div>
      <div class="ak"><span>${Lg('Ganancias', 'Wins')}</span><b class="ok">+${f(g)}</b></div><div class="ak"><span>${Lg('Pérdidas', 'Losses')}</span><b class="ko">−${f(p)}</b></div>
      <div class="ak"><span>${Lg('Resultado del período', 'Period result')}</span><b class="${neto < 0 ? 'ko' : 'ok'}">${f(neto)}</b></div><div class="ak"><span>${Lg('ROI', 'ROI')}</span><b>${pc(imp ? neto / imp : null, 2)}</b><small>${Lg('sobre lo registrado', 'on amount staked')}</small></div></div></section>
      ${hist || `<p class="nota">${Lg('Todavía no hay registros.', 'No records yet.')}</p>`}`;
  }

  function vDisciplina(h, b) {
    revisar(b);
    const per = b.per, c = cfgP(b), M = BK.metricas(b), E = BC.estado(b, M), f = (v) => BK.fmtM(v, b), [, lim] = corte(h, '<!--bk-lim-->', '<!--/bk-lim-->');
    const ID = indiceDisciplina(b, E);
    /* uso conservador desde una fecha hasta hoy: pérdidas brutas + pendientes (las ganancias no compensan) */
    const cons = (desde) => uso({inicio: desde, fin: hoy()}, b.reg, BK.ganancia).conservador;
    const lunes = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
    let cab = '';
    if (per && per.estado !== 'archivado') {
      const U = uso(per, b.reg, BK.ganancia), X = evaluar(per, U, Math.max(0, -M.neto), hoy()), cer = CERRADO.includes(per.estado);
      const msg = per.estado === 'objetivo' ? MSG.objetivo() : per.estado === 'limite' ? MSG.limite() : per.estado === 'finalizado' ? MSG.finalizado() : per.estado === 'cerrado' ? Lg('Cerraste el período. Podés revisar el historial y anotar resultados de lo que ya hiciste.', 'You closed the period. You can review your history and record results of what you already did.') : per.estado === 'proximo' ? Lg('Estás cerca del límite que fijaste. No participar también es una opción.', 'You are close to the limit you set. Not taking part is also an option.') : '';
      const I = per.informe;
      cab = `<div class="akg"><div class="ak"><span>${Lg('Capital al iniciar el período', 'Capital at period start')}</span><b>${f(per.capInicio)}</b><small>${Lg('original', 'original')} ${f(per.capOriginal)}</small></div>
        <div class="ak"><span>${Lg('Límite de pérdida del período', 'Period loss limit')}</span><b>${f(X.limPerd)}</b><small>${nf(per.lim.perd, 1)}% · ${Lg('congelado', 'frozen')}</small></div>
        <div class="ak pl-ko"><span>${Lg('Pérdidas + pendientes', 'Losses + pending')}</span><b>${f(U.conservador)}</b><small>${Lg('las ganancias no liberan capacidad', 'wins do not free up room')}</small></div>
        <div class="ak"><span>${Lg('Exposición pendiente', 'Pending exposure')}</span><b>${f(U.pend)}</b><small>${U.n} ${Lg('registros', 'records')}${per.lim.maxReg ? ' / ' + per.lim.maxReg : ''}</small></div></div>
      <div class="pl-est ${cer ? (per.estado === 'objetivo' ? 'ok' : 'ko') : per.estado === 'proximo' ? 'av' : 'act'}"><div><span>${Lg('Estado', 'Status')}</span><b>${ESTADOS()[per.estado]}</b></div><div><span>${Lg('Período', 'Period')}</span><b>${esc(per.inicio)}${per.fin !== per.inicio ? ' – ' + esc(per.fin) : ''}</b></div>${msg ? `<p>${esc(msg)}</p>` : ''}</div>
      ${cer && I ? `<section class="pan"><h3>${Lg('Informe del período', 'Period report')}</h3><table class="t pl-inf"><tbody>
        <tr><td>${Lg('Capital inicial y final', 'Start and end capital')}</td><td>${f(I.capInicio)} → ${f(I.capFin)}</td></tr><tr><td>${Lg('Resultado', 'Result')}</td><td>${f(I.neto)} (${pc(I.capInicio ? I.neto / I.capInicio : null, 2)})</td></tr>
        <tr><td>ROI</td><td>${pc(I.roi, 2)}</td></tr><tr><td>${Lg('Ganancias / pérdidas', 'Wins / losses')}</td><td>${f(I.gan)} / ${f(I.perd)}</td></tr><tr><td>${Lg('Exposición total', 'Total exposure')}</td><td>${f(I.expoMax)}</td></tr>
        <tr><td>${Lg('Simples / combinadas', 'Singles / multiples')}</td><td>${I.simples} / ${I.conjuntas}</td></tr>
        <tr><td>${Lg('Probabilidad media anotada vs. acierto real', 'Average noted probability vs. actual hit rate')}</td><td>${I.nProb ? `${pc(I.probMedia, 1)} vs ${pc(I.aciertoReal, 1)} (${I.nProb})` : '—'}</td></tr>
        <tr><td>${Lg('Cumplimiento del límite', 'Limit respected')}</td><td class="${I.cumplio ? 'ok' : 'ko'}">${I.cumplio ? Lg('Sí', 'Yes') : Lg('No', 'No')}</td></tr><tr><td>${Lg('Motivo de cierre', 'Closing reason')}</td><td>${esc(motivoTxt(per.cierre.motivo))}</td></tr></tbody></table>
        <div class="fila-btn">${hoy() > per.fin ? `<button class="btn pri" data-plarch="1">${Lg('Archivar y preparar el siguiente período', 'Archive and prepare the next period')}</button>` : `<p class="nota">${Lg(`El próximo período se puede iniciar desde el ${esc(new Date(new Date(per.fin + 'T12:00:00').getTime() + H24).toLocaleDateString(en() ? 'en-GB' : 'es-AR'))}. No hay reinicios inmediatos.`, `The next period can start from ${esc(new Date(new Date(per.fin + 'T12:00:00').getTime() + H24).toLocaleDateString('en-GB'))}. No immediate restarts.`)}</p>`}</div></section>` : ''}
      ${!cer ? `<div class="fila-btn"><button class="btn" data-plcerrar="1">${Lg('Cerrar el período ahora', 'Close the period now')}</button></div>` : ''}`;
    }
    const config = (!per || per.estado === 'archivado' || per.estado === 'borrador') ? `<section class="pan"><h3>${Lg('Nuevo período de planificación', 'New planning period')}</h3>
      <form class="bk-f" data-plform="per">
        <label>${Lg('Tipo', 'Type')}<select name="tipo">${[['dia', Lg('Diario', 'Daily')], ['semana', Lg('Semanal', 'Weekly')], ['mes', Lg('Mensual', 'Monthly')], ['pers', Lg('Personalizado', 'Custom')]].map(([k, t]) => `<option value="${k}" ${c.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>${Lg('Inicio', 'Start')}<input type="date" name="inicio" value="${hoy()}" min="${hoy()}"></label>
        <label>${Lg('Fin (solo personalizado)', 'End (custom only)')}<input type="date" name="fin" min="${hoy()}"></label>
        <label>${Lg('Objetivo declarado (% del capital)', 'Declared goal (% of capital)')}<input type="number" name="obj" min="0" max="100" step="0.5" value="${c.obj || ''}" placeholder="${Lg('opcional', 'optional')}"></label>
        <label>${Lg('Máximo de registros', 'Max records')}<input type="number" name="maxReg" min="0" step="1" value="${c.maxReg || ''}" placeholder="${Lg('sin máximo', 'no max')}"></label>
        <p class="nota bk-ancho">${Lg(`Límites que se congelan al iniciar (de tu plan de banca): pérdida ${nf(E.P.perdDia, 1)}% si es diario o ${nf(E.P.perdSem, 1)}% si es más largo, exposición ${nf(E.P.expoDia, 1)}% por día, y pérdida acumulada sobre el capital original del ${nf(E.P.perdAcum || 20, 1)}%. El objetivo es una referencia personal: no es un pronóstico y no se arrastra al período siguiente.`, `Limits frozen at start (from your bankroll plan): loss ${nf(E.P.perdDia, 1)}% if daily or ${nf(E.P.perdSem, 1)}% if longer, exposure ${nf(E.P.expoDia, 1)}% per day, and cumulative loss on the original capital of ${nf(E.P.perdAcum || 20, 1)}%. The goal is a personal reference: not a forecast and it does not carry over.`)}</p>
        <div class="fila-btn bk-ancho"><button class="btn pri" type="submit">${Lg('Iniciar período', 'Start period')}</button></div></form></section>` : '';
    const L = b.alog || [];
    const TIPO = {limite: ['ko', Lg('Límite alcanzado', 'Limit reached')], aviso: ['av', Lg('Aviso de límite', 'Limit warning')], seguimiento: ['av2', Lg('Seguimiento', 'Tracking')], inicio: ['in', Lg('Inicio de período', 'Period start')], objetivo: ['ok', Lg('Objetivo', 'Goal')], cierre: ['in', Lg('Cierre', 'Closing')], pausa: ['in', Lg('Pausa', 'Break')], dependencia: ['av2', Lg('Dependencia', 'Dependency')]};
    const pausa = b.lim.pausaHasta && b.lim.pausaHasta >= hoy();
    const cerr = (b.pers || []).slice(-8).reverse();
    return `${cab}${config}
      <section class="pan pl-idx"><div class="pl-rw">${(() => { const r = ID.ok / 30, C = 2 * Math.PI * 34; return `<svg viewBox="0 0 84 84" width="110" height="110" role="img" aria-label="${pc(r)}"><circle cx="42" cy="42" r="34" fill="none" stroke="#22304d" stroke-width="8"/><circle cx="42" cy="42" r="34" fill="none" stroke="#00E5FF" stroke-width="8" stroke-dasharray="${(C * r).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 42 42)" stroke-linecap="round" class="pl-glow"/><text x="42" y="48" text-anchor="middle" class="pl-rt" style="font-size:17px">${pc(r)}</text></svg>`; })()}
        <div><h3>${Lg('Índice de disciplina', 'Discipline index')}</h3><p class="nota">${Lg(`${ID.ok} de 30 días en regla: exposición, pérdida del día y tope por registro dentro de tu plan. Un día sin registros cuenta como respetado. No mide si ganaste.`, `${ID.ok} of 30 days within the rules: exposure, daily loss and per-record cap inside your plan. A day with no records counts as respected. It does not measure whether you won.`)}</p>
        <div class="pl-dias" aria-hidden="true">${ID.dias.map((x) => `<i class="${x.ok ? (x.n ? 'ok' : 'v') : 'ko'}" title="${x.d}"></i>`).join('')}</div></div></div></section>
      <section class="pan pl-rings">${anillo(cons(hoy()), E.perdDiaLim, b, Lg('Límite diario', 'Daily limit'))}${anillo(cons(lunes()), E.perdSemLim, b, Lg('Límite semanal', 'Weekly limit'))}${anillo(cons(hoy().slice(0, 8) + '01'), b.lim.perdidaMes || E.base * (E.P.perdMes || 20) / 100, b, Lg('Límite mensual', 'Monthly limit'))}</section>
      <section class="pan"><h3>${Lg('Exposición del día', 'Today\'s exposure')} <small class="pl-sub">${f(E.expoHoy)} / ${f(E.expoLim)}</small></h3>${barrasDia(b, E.expoLim)}</section>
      <section class="pan"><h3>${Lg('Distribución de la exposición pendiente', 'Pending exposure by competition')}</h3>${donaExpo(b)}</section>
      <section class="pan pl-tl"><h3>${Lg('Línea de tiempo de alertas', 'Alerts timeline')}</h3>${L.length ? `<div class="scroll"><table class="t"><thead><tr><th>${Lg('Fecha y hora', 'Date and time')}</th><th>${Lg('Tipo', 'Type')}</th><th>${Lg('Descripción', 'Description')}</th></tr></thead><tbody>${L.slice(-20).reverse().map((x) => { const T = TIPO[x.tipo] || ['in', x.tipo]; return `<tr><td>${esc(fHora(x.t))}</td><td><span class="pl-tag ${T[0]}">${esc(T[1])}</span></td><td>${esc(x.desc)}</td></tr>`; }).join('')}</tbody></table></div>` : `<p class="nota">${Lg('Sin alertas todavía.', 'No alerts yet.')}</p>`}</section>
      <section class="pan"><h3>${Lg('Pausa voluntaria', 'Voluntary break')} ${pausa ? `<span class="pl-tag ok">${Lg('Activa', 'Active')}</span>` : ''}</h3>${pausa ? `<p class="pl-pausa">${Lg(`Pausa en curso hasta el ${esc(b.lim.pausaHasta)}. Podés ver tus datos y anotar resultados de lo que ya hiciste; los registros nuevos vuelven después.`, `Break in progress until ${esc(b.lim.pausaHasta)}. You can see your data and record results of what you already did; new records return afterwards.`)}</p>` : ''}
        ${BC.seccionPausa(b).replace(/^<section class="pan bkc"><h3>[^<]*<\/h3>/, '').replace(/<\/section>$/, '')}
        <form class="bk-f" data-plform="kef"><label>${Lg('Pausa automática si caigo desde mi máximo (%)', 'Automatic break if I fall from my peak (%)')}<input type="number" name="caida" min="5" max="90" step="1" value="${c.caida}"></label>
          <label><span><input type="checkbox" name="apartar" ${c.apartar ? 'checked' : ''}> ${Lg('Apartar el 20 % de cada máximo nuevo (no cuenta como disponible)', 'Set aside 20% of each new peak (not counted as available)')}</span></label>
          <div class="fila-btn bk-ancho"><button class="btn" type="submit">${Lg('Guardar', 'Save')}</button></div></form></section>
      ${BC.seccionPlan(b, E)}${lim}
      ${cerr.length ? `<section class="pan"><h3>${Lg('Cumplimiento por período', 'Compliance by period')}</h3><p class="nota">${Lg('Se mide aparte del resultado: un período sin registros también cuenta como respetado. Sin niveles, medallas ni rachas.', 'Measured separately from the result: a period with no records also counts as respected. No levels, badges or streaks.')}</p><div class="scroll"><table class="t"><thead><tr><th>${Lg('Período', 'Period')}</th><th>${Lg('Estado', 'Status')}</th><th>${Lg('Resultado', 'Result')}</th><th>${Lg('Respetó el límite', 'Limit respected')}</th></tr></thead><tbody>${cerr.map((p) => `<tr><td>${esc(p.inicio)}${p.fin !== p.inicio ? ' – ' + esc(p.fin) : ''}</td><td>${esc(ESTADOS()[p.estado] || p.estado)}</td><td>${p.informe ? f(p.informe.neto) : '—'}</td><td class="${p.informe && !p.informe.cumplio ? 'ko' : 'ok'}">${p.informe && !p.informe.cumplio ? Lg('No', 'No') : Lg('Sí', 'Yes')}</td></tr>`).join('')}</tbody></table></div></section>` : ''}`;
  }

  const prevB = V.banca;
  V.banca = (arg) => {
    let h = prevB(arg);
    if (!S.cfg.mayor18) return h;
    const b = BK.leer(), tab = TABS().some((t) => t[0] === arg) ? arg : 'resumen';
    revisar(b);
    const i = h.indexOf('</h1>') + 5, cab = h.slice(0, i), cuerpo = h.slice(i);
    const per = b.per, bloq = per && CERRADO.includes(per.estado);
    const nav = `<nav class="pl-tabs" aria-label="${Lg('Secciones de Mi banca', 'My bankroll sections')}">${TABS().map(([k, t, icono]) => `<a href="#banca${k === 'resumen' ? '' : '-' + k}" aria-current="${k === tab ? 'page' : 'false'}">${ic(icono, 16)}<span>${t}</span></a>`).join('')}</nav>`;
    const aviso = bloq && tab !== 'disciplina' ? `<div class="bk-alerta"><b>${ESTADOS()[per.estado]}.</b> ${esc(per.estado === 'objetivo' ? MSG.objetivo() : per.estado === 'limite' ? MSG.limite() : per.estado === 'finalizado' ? MSG.finalizado() : '')} <a href="#banca-disciplina">${Lg('Ver disciplina', 'See discipline')}</a></div>` : '';
    let x;
    if (tab === 'historial') x = vHistorial(cuerpo, b);
    else if (tab === 'disciplina') x = vDisciplina(cuerpo, b);
    else if (tab === 'lab') x = BC.seccionSim(b);
    else if (tab === 'riesgo') x = AD.riesgo ? AD.riesgo.seccion(b) : '';
    else x = vResumen(cuerpo, b);
    return `<div class="pl-neo">${cab + nav + aviso + x}</div>`;
  };

  /* bloqueo de registros con el período cerrado: solo se anotan resultados de lo ya hecho (no pendientes, con fecha dentro del período) */
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-bkform="reg"]'); if (!f) return;
    const b = BK.leer(), per = b.per; if (!per || !CERRADO.includes(per.estado)) return;
    const d = Object.fromEntries(new FormData(f).entries());
    if (d.estado === 'pendiente' || d.fecha > per.fin || d.fecha < per.inicio) {
      e.preventDefault(); e.stopImmediatePropagation();
      S.ui.bkAviso = Lg('El período está cerrado. Solo podés anotar el resultado de algo que ya hiciste dentro del período (no pendiente). AnalyticData no puede bloquear lo que hagas en otras plataformas.', 'The period is closed. You can only record the result of something you already did within the period (not pending). AnalyticData cannot block what you do on other platforms.'); AD.rerender();
    }
  }, true);

  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-plform]'); if (!f) return;
    e.preventDefault();
    const b = BK.leer(), d = Object.fromEntries(new FormData(f).entries()), k = f.dataset.plform, c = cfgP(b), n = (v) => Number(String(v || '').replace(',', '.')) || 0;
    if (k === 'fil') { S.ui.bkF = {desde: d.desde || '', hasta: d.hasta || ''}; AD.rerender(); return; }
    if (k === 'kef') { c.caida = Math.min(90, Math.max(5, n(d.caida) || 30)); const on = !!d.apartar; if (on && !c.apartar) c.base = null; c.apartar = on; if (!on) b.reserva = 0; BK.guardar(); AD.rerender(); return; }
    if (k === 'per') {
      if (b.per && !['archivado', 'borrador'].includes(b.per.estado)) return;
      const ult = (b.pers || []).slice(-1)[0]; const inicio = d.inicio && d.inicio >= hoy() ? d.inicio : hoy();
      if (ult && inicio <= ult.fin) { S.ui.bkAviso = Lg(`El período anterior terminaba el ${ult.fin}. El nuevo puede empezar después.`, `The previous period ended on ${ult.fin}. The new one can start after that.`); AD.rerender(); return; }
      const M = BK.metricas(b), E = BC.estado(b, M);
      Object.assign(c, {tipo: ['dia', 'semana', 'mes', 'pers'].includes(d.tipo) ? d.tipo : 'dia', obj: Math.min(100, Math.max(0, n(d.obj))), maxReg: Math.max(0, Math.round(n(d.maxReg)))});
      const fin = finPeriodo(c.tipo, inicio, d.fin);
      b.per = {inicio, fin, tipo: c.tipo, estado: 'activo', capInicio: Math.max(0, M.actual - (b.reserva || 0)), capOriginal: b.inicial + M.aportes - M.retiros,
        lim: {perd: c.tipo === 'dia' ? E.P.perdDia : E.P.perdSem, expo: c.tipo === 'dia' ? E.P.expoDia : 0, acum: E.P.perdAcum || 20, obj: c.obj, maxReg: c.maxReg}, hist: [{t: ahora(), estado: 'activo', motivo: 'inicio'}], av: {}};
      log(b, 'inicio', Lg(`Período ${inicio}${fin !== inicio ? ' – ' + fin : ''} iniciado. Límite de pérdida ${BK.fmtM(b.per.capInicio * b.per.lim.perd / 100, b)}.`, `Period ${inicio}${fin !== inicio ? ' – ' + fin : ''} started. Loss limit ${BK.fmtM(b.per.capInicio * b.per.lim.perd / 100, b)}.`));
      BK.guardar(); AD.rerender();
    }
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-plcerrar],[data-plarch]'); if (!t) return;
    const b = BK.leer(), per = b.per; if (!per) return;
    if (t.dataset.plcerrar) {
      if (!confirm(Lg('¿Cerrar el período ahora? No se puede reabrir.', 'Close the period now? It cannot be reopened.'))) return;
      const U = uso(per, b.reg, BK.ganancia); per.estado = 'cerrado'; per.cierre = {t: ahora(), motivo: 'usuario'}; per.informe = informe(b, per, U); (per.hist ||= []).push({t: ahora(), estado: 'cerrado', motivo: 'usuario'});
      log(b, 'cierre', Lg('Cerraste el período.', 'You closed the period.'));
    } else if (t.dataset.plarch && hoy() > per.fin) { per.estado = 'archivado'; (per.hist ||= []).push({t: ahora(), estado: 'archivado', motivo: ''}); (b.pers ||= []).push(per); b.per = null; }
    BK.guardar(); AD.rerender();
  });
})();
