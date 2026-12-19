/* AD BANKROLL INTELLIGENCE · prioridad 1 de la orden "AD Probability, Sentiment & Bankroll" (FAVIO, 2026-12-07)
   docs/ordenes/ORDEN_AD_PROBABILITY_SENTIMENT_BANKROLL_2026-12-07.md, puntos 9 a 13.
   - AD.vista: cómo se muestran las probabilidades (porcentaje, cuota teórica 1/p o las dos). Se guarda en el navegador.
     La cuota teórica es la del MODELO, sin margen: nunca se presenta como cuota de mercado.
   - #banca (Mi banca): registro y panel personal. Privado: vive SOLO en este navegador (localStorage 'ad_banca'),
     no se sube a ningún servidor, no recibe dinero, no ejecuta apuestas y no se vincula con cuentas.
   - Límites voluntarios, pausa, opción de ocultar cuotas y aviso de "recuperar pérdidas". Sin premios ni niveles por dinero. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.V || !AD.S || !AD.CP) return;
  const {V, S, esc} = AD, {nf, ic} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const VERSION = 'AD Banca v1';

  /* ---------- almacenamiento local ---------- */
  const lee = (k, d) => { try { const x = JSON.parse(localStorage.getItem(k) || 'null'); return x == null ? d : x; } catch (e) { return d; } };
  const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: queda en memoria */ } };
  const NUEVA = () => ({v: 1, moneda: 'ARS', inicial: 0, modo: 'personal', mov: [], reg: [], lim: {perdidaMes: 0, importeMes: 0, pausaHasta: '', ocultarCuotas: false}});
  let B = null;
  const banca = () => (B ||= Object.assign(NUEVA(), lee('ad_banca', {})));
  const guardar = () => pon('ad_banca', banca());

  /* ---------- selector de vista (porcentaje / cuota teórica / comparativo) ---------- */
  const MODOS = () => [['pct', Lg('Porcentajes', 'Percentages')], ['cuota', Lg('Cuotas teóricas', 'Fair odds')], ['comp', Lg('Comparativo', 'Both')]];
  const vista = {
    modo() { const b = banca(); if (b.lim.ocultarCuotas) return 'pct'; const m = lee('ad_vista', 'pct'); return ['pct', 'cuota', 'comp'].includes(m) ? m : 'pct'; },
    poner(m) { pon('ad_vista', m); AD.rerender(); },
    pct: (x) => (x < 0.005 && x > 0 ? '<1%' : nf(100 * x, x < 0.1 ? 1 : 0) + '%'),
    cuota: (x) => (x > 0 ? nf(1 / x, 1 / x >= 10 ? 1 : 2) : '—'),
    fmt(x) { const m = vista.modo(); return m === 'cuota' ? vista.cuota(x) : m === 'comp' ? `${vista.pct(x)} · ${vista.cuota(x)}` : vista.pct(x); },
    selector() {
      if (banca().lim.ocultarCuotas) return '';
      const m = vista.modo();
      return `<div class="vs-sel" role="group" aria-label="${Lg('Cómo ver las probabilidades', 'How to show probabilities')}">${MODOS().map(([k, l]) => `<button class="btn${k === m ? ' pri' : ''}" data-vista="${k}" aria-pressed="${k === m}">${l}</button>`).join('')}</div>`
        + (m !== 'pct' ? `<p class="nota vs-n">${Lg('Cuota teórica = 1 ÷ probabilidad del modelo, sin margen. No es la cuota de ninguna casa de apuestas.', 'Fair odds = 1 ÷ model probability, no margin. Not any bookmaker\'s price.')}</p>` : '');
    }
  };
  AD.vista = vista;

  /* ---------- cálculos ---------- */
  const ganancia = (r) => (r.estado === 'ganado' ? r.importe * (r.cuota - 1) : r.estado === 'perdido' ? -r.importe : r.estado === 'parcial' ? (r.devuelto || 0) - r.importe : 0);
  const liquidado = (r) => r.estado === 'ganado' || r.estado === 'perdido' || r.estado === 'parcial';
  const mes = (f) => (f || '').slice(0, 7);
  const hoyISO = () => new Date().toISOString().slice(0, 10);
  const RANGOS = [[0, 0.25, '<25%'], [0.25, 0.4, '25–40%'], [0.4, 0.55, '40–55%'], [0.55, 0.7, '55–70%'], [0.7, 1.01, '>70%']];

  function metricas(b) {
    const R = b.reg.slice().sort((x, y) => (x.fecha + x.t).localeCompare(y.fecha + y.t));
    const aportes = b.mov.filter((m) => m.tipo === 'aporte').reduce((s, m) => s + m.importe, 0);
    const retiros = b.mov.filter((m) => m.tipo === 'retiro').reduce((s, m) => s + m.importe, 0);
    const L = R.filter(liquidado), gan = L.filter((r) => r.estado === 'ganado'), per = L.filter((r) => r.estado === 'perdido');
    const pend = R.filter((r) => r.estado === 'pendiente'), anu = R.filter((r) => r.estado === 'anulado');
    const neto = L.reduce((s, r) => s + ganancia(r), 0);
    const bruG = L.reduce((s, r) => s + Math.max(0, ganancia(r)), 0), bruP = -L.reduce((s, r) => s + Math.min(0, ganancia(r)), 0);
    const imp = L.reduce((s, r) => s + r.importe, 0), expo = pend.reduce((s, r) => s + r.importe, 0);
    const base = b.inicial + aportes;
    const actual = b.inicial + aportes - retiros + neto;
    /* curva: capital tras cada movimiento o registro liquidado, en orden de fecha */
    const ev = [...b.mov.map((m) => ({f: m.fecha, t: m.t, d: m.tipo === 'aporte' ? m.importe : -m.importe, mov: 1})), ...L.map((r) => ({f: r.fecha, t: r.t, d: ganancia(r)}))].sort((x, y) => (x.f + x.t).localeCompare(y.f + y.t));
    let c = b.inicial, pico = b.inicial, caida = 0, cr = 0, crPico = 0, picoAj = b.inicial;
    const curva = [{f: '', c}];
    /* picoAj = máximo AJUSTADO POR FLUJOS (paquete maestro 18-dic, anexo "ROI e historial"): un aporte o un retiro mueve el máximo en la
       misma proporción que el capital, así un retiro no aparece como caída y un aporte no aparece como ganancia. */
    for (const e of ev) {
      if (e.mov) picoAj = c > 0 ? Math.max(0, picoAj * (c + e.d) / c) : Math.max(0, picoAj + e.d);
      c += e.d; curva.push({f: e.f, c});
      if (!e.mov) { cr += e.d; crPico = Math.max(crPico, cr); caida = Math.max(caida, crPico - cr); }
      pico = Math.max(pico, c); picoAj = Math.max(picoAj, c);
    }
    const caidaAj = picoAj > 0 ? Math.max(0, (picoAj - c) / picoAj) : 0;
    let rachaG = 0, rachaP = 0, r0 = 0, actualR = '';
    for (const r of L) { if (r.estado === 'parcial') continue; const g = r.estado === 'ganado'; if (actualR === (g ? 'g' : 'p')) r0++; else { actualR = g ? 'g' : 'p'; r0 = 1; } if (g) rachaG = Math.max(rachaG, r0); else rachaP = Math.max(rachaP, r0); }
    /* ¿lo explica el azar? aciertos esperados con la probabilidad implícita de las cuotas elegidas (1/cuota, incluye el margen de la casa) */
    const GP = L.filter((r) => r.estado !== 'parcial');
    const esp = GP.reduce((s, r) => s + 1 / r.cuota, 0), vari = GP.reduce((s, r) => s + (1 / r.cuota) * (1 - 1 / r.cuota), 0);
    const z = vari > 0 ? (gan.length - esp) / Math.sqrt(vari) : 0;
    const grupo = (fk) => { const o = {}; for (const r of L) { const k = fk(r) || '—', x = o[k] ||= {n: 0, g: 0, neto: 0, imp: 0}; x.n++; x.g += r.estado === 'ganado' ? 1 : 0; x.neto += ganancia(r); x.imp += r.importe; } return Object.entries(o).sort((a, b2) => b2[1].n - a[1].n); };
    const rangos = RANGOS.map(([a, z2, t]) => { const X = GP.filter((r) => 1 / r.cuota >= a && 1 / r.cuota < z2); return {t, n: X.length, real: X.length ? X.filter((r) => r.estado === 'ganado').length / X.length : null, esp: X.length ? X.reduce((s, r) => s + 1 / r.cuota, 0) / X.length : null}; });
    const mesAct = mes(hoyISO()), Rm = R.filter((r) => mes(r.fecha) === mesAct);
    const perdMes = -Rm.filter(liquidado).reduce((s, r) => s + ganancia(r), 0), impMes = Rm.filter((r) => r.estado !== 'anulado').reduce((s, r) => s + r.importe, 0);
    return {R, L, n: R.length, gan: gan.length, per: per.length, pend: pend.length, anu: anu.length, neto, bruG, bruP, imp, expo, aportes, retiros, actual, disp: actual - expo,
      roi: imp ? neto / imp : null, rentab: base ? neto / base : null, acierto: GP.length ? gan.length / GP.length : null,
      cuotaMedia: L.length ? L.reduce((s, r) => s + r.cuota, 0) / L.length : null, rachaG, rachaP, caida, curva, picoAj, caidaAj, crPico, esp, z, nGP: GP.length,
      comp: grupo((r) => r.competicion), cat: grupo((r) => r.categoria), tipo: grupo((r) => (r.conjunto ? Lg('Combinadas', 'Multiples') : Lg('Simples', 'Singles'))), rangos, perdMes, impMes};
  }

  /* aviso de recuperar pérdidas: importe nuevo mucho mayor que el habitual justo después de perder */
  function avisoPersecucion(b, importe) {
    const L = b.reg.filter(liquidado).sort((x, y) => (x.fecha + x.t).localeCompare(y.fecha + y.t));
    if (L.length < 3) return '';
    const ult = L[L.length - 1], med = L.slice(-10).reduce((s, r) => s + r.importe, 0) / Math.min(10, L.length);
    const seguidas = (() => { let k = 0; for (let i = L.length - 1; i >= 0 && L[i].estado === 'perdido'; i--) k++; return k; })();
    if (ult.estado === 'perdido' && importe > 1.5 * med) return Lg(`Este importe es ${nf(importe / med, 1)} veces tu promedio y viene después de una pérdida${seguidas > 1 ? ` (${seguidas} seguidas)` : ''}. Subir el importe para recuperar no cambia la probabilidad del próximo resultado.`, `This amount is ${nf(importe / med, 1)}× your average and follows a loss${seguidas > 1 ? ` (${seguidas} in a row)` : ''}. Raising the stake to recover does not change the odds of the next result.`);
    return '';
  }

  /* ---------- gráficos SVG ---------- */
  function curvaSVG(M, mon) {
    const P = M.curva; if (P.length < 2) return `<p class="nota">${Lg('La curva aparece cuando haya registros liquidados o movimientos.', 'The curve appears once there are settled records or movements.')}</p>`;
    const W = 640, H = 180, pad = 28, vals = P.map((p) => p.c), lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo || 1;
    const x = (i) => pad + (i * (W - pad - 8)) / (P.length - 1), y = (v) => 8 + (H - 30) * (1 - (v - lo) / sp);
    const d = P.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.c).toFixed(1)}`).join('');
    const y0 = y(P[0].c), area = `${d}L${x(P.length - 1).toFixed(1)},${H - 22}L${pad},${H - 22}Z`;
    return `<svg class="bk-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Evolución del capital', 'Capital over time')}">
      <line x1="${pad}" x2="${W - 8}" y1="${y0}" y2="${y0}" class="bk-ref"/><defs><linearGradient id="bkGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22C55E" stop-opacity=".35"/><stop offset="1" stop-color="#22C55E" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#bkGr)"/><path d="${d}" class="bk-lin"/>
      <text x="2" y="${y(hi) + 4}" class="bk-tx">${nf(hi, 0)}</text><text x="2" y="${y(lo) + 4}" class="bk-tx">${nf(lo, 0)}</text>
      <text x="${W - 8}" y="${H - 4}" text-anchor="end" class="bk-tx">${esc(mon)} · ${P.length - 1} ${Lg('pasos', 'steps')}</text></svg>`;
  }
  const barra = (v, max, cls) => `<span class="bk-b"><i class="${cls}" style="width:${max ? Math.max(2, Math.round((100 * Math.abs(v)) / max)) : 0}%"></i></span>`;

  /* ---------- vista #banca ---------- */
  const fmtM = (v, b) => `${v < 0 ? '−' : ''}${nf(Math.abs(v), 2)} ${esc(b.moneda)}`;
  const pcs = (x) => (x == null ? '—' : `${x < 0 ? '−' : ''}${nf(Math.abs(100 * x), 1)}%`);
  const EST = () => [['pendiente', Lg('Pendiente', 'Pending')], ['ganado', Lg('Acertado', 'Won')], ['perdido', Lg('Fallado', 'Lost')], ['anulado', Lg('Anulado (devuelto)', 'Void (refunded)')], ['parcial', Lg('Liquidación parcial', 'Partial settlement')]];
  const kpi = (t, v, s) => `<div class="ak"><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;

  V.banca = () => {
    const b = banca(), M = metricas(b), virt = b.modo === 'virtual';
    const pausa = b.lim.pausaHasta && b.lim.pausaHasta >= hoyISO();
    const sobreP = b.lim.perdidaMes > 0 && M.perdMes >= b.lim.perdidaMes, sobreI = b.lim.importeMes > 0 && M.impMes >= b.lim.importeMes;
    const ultimo = S.ui.bkAviso || '';
    const pre = S.ui.bkPre || {}, pv = (k) => (pre[k] != null ? ` value="${esc(String(pre[k]))}"` : '');
    const tabla = (G, titulo) => !G.length ? '' : `<h3>${titulo}</h3><div class="scroll"><table class="t"><thead><tr><th></th><th>${Lg('Reg.', 'Rec.')}</th><th>${Lg('Aciertos', 'Hits')}</th><th>${Lg('Neto', 'Net')}</th><th>ROI</th></tr></thead><tbody>${G.map(([k, x]) => `<tr><td>${esc(k)}</td><td>${x.n}${x.n < 30 ? ' <small class="bk-poca">' + Lg('muestra chica', 'small sample') + '</small>' : ''}</td><td>${pcs(x.g / x.n)}</td><td>${fmtM(x.neto, b)}</td><td>${pcs(x.imp ? x.neto / x.imp : null)}</td></tr>`).join('')}</tbody></table></div>`;
    const maxGP = Math.max(M.bruG, M.bruP);
    return `<h1>${ic('chart', 20)} ${Lg('Mi banca', 'My bankroll')} <span class="tag">${virt ? Lg('simulación virtual', 'virtual simulation') : Lg('registro personal', 'personal record')}</span></h1>
    <p class="nota bk-priv">${ic('info', 14)} ${Lg('Privado: estos datos quedan solo en este navegador. AnalyticData no recibe dinero, no ejecuta apuestas, no se conecta con cuentas y no garantiza resultados. Es un cuaderno para estudiar tus propias decisiones.', 'Private: this data stays only in this browser. AnalyticData takes no money, places no bets, links no accounts and guarantees no results. It is a notebook to study your own decisions.')}</p>
    ${pausa ? `<div class="bk-alerta">${Lg(`Pausa voluntaria activa hasta el ${esc(b.lim.pausaHasta)}. Podés ver tu historial; la carga de registros nuevos vuelve después.`, `Voluntary break active until ${esc(b.lim.pausaHasta)}. You can see your history; new records return afterwards.`)}</div>` : ''}
    ${sobreP || sobreI ? `<div class="bk-alerta">${sobreP ? Lg(`Llegaste al límite de pérdida que fijaste para este mes (${fmtM(b.lim.perdidaMes, b)}).`, `You reached the loss limit you set for this month (${fmtM(b.lim.perdidaMes, b)}).`) : ''} ${sobreI ? Lg(`Llegaste al límite de importe que fijaste para este mes (${fmtM(b.lim.importeMes, b)}).`, `You reached the spending limit you set for this month (${fmtM(b.lim.importeMes, b)}).`) : ''}</div>` : ''}
    ${ultimo ? `<div class="bk-alerta">${esc(ultimo)}</div>` : ''}
    <!--bk-alertas-->

    <div class="akg">${kpi(Lg('Capital inicial', 'Starting capital'), fmtM(b.inicial, b))}${kpi(Lg('Capital actual', 'Current capital'), fmtM(M.actual, b), Lg(`disponible ${fmtM(M.disp, b)}`, `available ${fmtM(M.disp, b)}`))}
      ${kpi(Lg('Resultado neto', 'Net result'), fmtM(M.neto, b), Lg('sin contar aportes ni retiros', 'excluding deposits and withdrawals'))}
      ${kpi(Lg('ROI sobre lo registrado', 'ROI on amount staked'), pcs(M.roi), Lg(`sobre ${fmtM(M.imp, b)} liquidados`, `on ${fmtM(M.imp, b)} settled`))}
      ${kpi(Lg('Rentabilidad sobre capital', 'Return on capital'), pcs(M.rentab), Lg('inicial + aportes', 'starting + deposits'))}
      ${kpi(Lg('Aciertos', 'Hit rate'), pcs(M.acierto), `${M.gan} / ${M.nGP}`)}
      ${kpi(Lg('Pendientes', 'Pending'), String(M.pend), Lg(`exposición ${fmtM(M.expo, b)}`, `exposure ${fmtM(M.expo, b)}`))}
      ${kpi(Lg('Cuota media', 'Average odds'), M.cuotaMedia ? nf(M.cuotaMedia, 2) : '—', Lg(`anulados: ${M.anu}`, `void: ${M.anu}`))}
      ${kpi(Lg('Mayor caída', 'Max drawdown'), fmtM(M.caida, b), Lg('desde un máximo', 'from a peak'))}
      ${kpi(Lg('Rachas', 'Streaks'), `${M.rachaG} / ${M.rachaP}`, Lg('mayor acertando / fallando', 'longest won / lost'))}</div>

    <section class="pan"><h3>${Lg('Evolución del capital', 'Capital over time')}</h3>${curvaSVG(M, b.moneda)}
      <div class="bk-gp"><div><span>${Lg('Ganancias brutas', 'Gross wins')}</span>${barra(M.bruG, maxGP, 'bk-ok')}<b>${fmtM(M.bruG, b)}</b></div><div><span>${Lg('Pérdidas brutas', 'Gross losses')}</span>${barra(M.bruP, maxGP, 'bk-ko')}<b>${fmtM(M.bruP, b)}</b></div></div></section>

    <section class="pan"><h3>${Lg('¿Lo explica el azar?', 'Is it just chance?')}</h3>${M.nGP < 10 ? `<p class="nota">${Lg('Hacen falta al menos 10 registros liquidados para mirarlo.', 'At least 10 settled records are needed.')}</p>` : `
      <p>${Lg(`Con las cuotas que elegiste se esperaban <b>${nf(M.esp, 1)}</b> aciertos y tuviste <b>${M.gan}</b>. ${Math.abs(M.z) < 2 ? 'La diferencia entra en lo que explica el azar: todavía no hay evidencia de ventaja ni de desventaja.' : M.z >= 2 ? 'Acertaste más de lo esperable por azar en esta muestra. No es garantía para el futuro: puede ser suerte o una muestra chica.' : 'Acertaste menos de lo esperable por azar en esta muestra.'}`, `With the odds you chose, <b>${nf(M.esp, 1)}</b> hits were expected and you had <b>${M.gan}</b>. ${Math.abs(M.z) < 2 ? 'The gap is within what chance explains: no evidence of an edge either way yet.' : M.z >= 2 ? 'You hit more than chance would suggest in this sample. Not a guarantee: it may be luck or a small sample.' : 'You hit less than chance would suggest in this sample.'}`)}</p>
      <p class="nota">${Lg('La probabilidad implícita de una cuota es 1 ÷ cuota e incluye el margen de la casa, así que el esperado sale algo alto. Criterio: ±2 desvíos.', 'A price\'s implied probability is 1 ÷ odds and includes the bookmaker margin, so the expected count runs slightly high. Rule: ±2 standard deviations.')}</p>`}
      <h3>${Lg('Probabilidad de la cuota vs. frecuencia real', 'Odds probability vs. actual frequency')}</h3>
      <div class="scroll"><table class="t"><thead><tr><th>${Lg('Rango (1 ÷ cuota)', 'Range (1 ÷ odds)')}</th><th>${Lg('Reg.', 'Rec.')}</th><th>${Lg('Esperado', 'Expected')}</th><th>${Lg('Real', 'Actual')}</th></tr></thead><tbody>${M.rangos.map((r) => `<tr><td>${r.t}</td><td>${r.n}</td><td>${pcs(r.esp)}</td><td>${pcs(r.real)}</td></tr>`).join('')}</tbody></table></div></section>

    <section class="pan">${tabla(M.comp, Lg('Por competición', 'By competition'))}${tabla(M.cat, Lg('Por categoría', 'By category'))}${tabla(M.tipo, Lg('Simples frente a combinadas', 'Singles vs multiples'))}${!M.L.length ? `<p class="nota">${Lg('Los desgloses aparecen con los primeros registros liquidados.', 'Breakdowns appear with the first settled records.')}</p>` : ''}</section>

    <!--bk-ctl-->
    ${pausa ? '' : `<section class="pan"><h3>${Lg('Nuevo registro', 'New record')}</h3>
      ${S.ui.bkPre ? `<p class="nota">${Lg('Cargado desde Mi jugada, con el % del modelo. Completá la cuota y el importe que elegiste.', 'Loaded from My picks, with the model %. Fill in the odds and amount you chose.')}</p>` : ''}
      <form class="bk-f" data-bkform="reg">
        <label>${Lg('Fecha', 'Date')}<input type="date" name="fecha" value="${hoyISO()}" required></label>
        <label>${Lg('Partido', 'Match')}<input name="partido" maxlength="80" required${pv('partido')} placeholder="${Lg('Ej.: Boca-River', 'E.g. Arsenal-Chelsea')}"></label>
        <label>${Lg('Competición', 'Competition')}<input name="competicion" maxlength="40"></label>
        <label>${Lg('Categoría', 'Category')}<select name="categoria">${['1X2', Lg('Goles', 'Goals'), Lg('Ambos marcan', 'BTTS'), Lg('Córners', 'Corners'), Lg('Tarjetas', 'Cards'), Lg('Hándicap', 'Handicap'), Lg('Otro', 'Other')].map((c) => `<option>${c}</option>`).join('')}</select></label>
        <label class="bk-ancho">${Lg('Acontecimiento elegido', 'Selected event')}<input name="acontecimiento" maxlength="80" required${pv('acontecimiento')} placeholder="${Lg('Ej.: más de 2,5 goles', 'E.g. over 2.5 goals')}"></label>
        <label>${Lg('Cuota registrada', 'Odds taken')}<input type="number" name="cuota" min="1.01" max="1000" step="0.01" required inputmode="decimal"${pv('cuota')}></label>
        <label>${Lg('Importe', 'Amount')}<input type="number" name="importe" min="0.01" step="0.01" required inputmode="decimal"></label>
        <label>${Lg('Probabilidad que tenías (%)', 'Probability you had (%)')}<input type="number" name="prob" min="0" max="100" step="0.1" inputmode="decimal"${pv('prob')} placeholder="${Lg('opcional', 'optional')}"></label>
        <label>${Lg('Modo de importe', 'Stake mode')}<select name="modoImp"><option value="fijo">${Lg('Fijo (unidad)', 'Flat (unit)')}</option><option value="porcentual">${Lg('% de la banca actual', '% of current bankroll')}</option><option value="recuperacion">${Lg('Recuperación con tope', 'Capped recovery')}</option><option value="kelly" disabled>${Lg('Kelly ¼ (bloqueado: el modelo todavía no le gana al mercado)', 'Kelly ¼ (locked: the model does not beat the market yet)')}</option></select></label>
        <label>${Lg('Estado', 'Status')}<select name="estado">${EST().map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
        <label><span><input type="checkbox" name="conjunto" ${pre.conjunto ? 'checked' : ''}> ${Lg('Es combinada', 'It is a multiple')}</span></label>
        <label class="bk-ancho">${Lg('Nota personal', 'Personal note')}<input name="nota" maxlength="200"></label>
        <div class="fila-btn bk-ancho"><button class="btn pri" type="submit">${Lg('Guardar registro', 'Save record')}</button></div>
      </form></section>`}

    <!--bk-hist-->${M.R.length ? `<section class="pan"><h3>${Lg('Historial', 'History')} (${M.R.length})</h3><div class="scroll"><table class="t bk-h"><thead><tr><th>${Lg('Fecha', 'Date')}</th><th>${Lg('Partido y elección', 'Match and pick')}</th><th>${Lg('Cuota', 'Odds')}</th><th>${Lg('Importe', 'Amount')}</th><th>${Lg('Estado', 'Status')}</th><th>${Lg('Resultado', 'Result')}</th><th></th></tr></thead><tbody>
      ${M.R.slice().reverse().filter((r) => { const F = S.ui.bkF || {}; return (!F.desde || r.fecha >= F.desde) && (!F.hasta || r.fecha <= F.hasta); }).map((r) => `<tr><td>${esc(r.fecha)}</td><td><b>${esc(r.partido)}</b><br><small>${esc(r.acontecimiento)}${r.conjunto ? ' · ' + Lg('combinada', 'multiple') : ''}${r.prob != null ? ` · ${Lg('tu prob.', 'your prob.')} ${nf(r.prob, 1)}%` : ''}${r.nota ? ' · ' + esc(r.nota) : ''}</small></td><td>${nf(r.cuota, 2)}<br><small>${pcs(1 / r.cuota)}</small></td><td>${fmtM(r.importe, b)}</td>
        <td><select data-bkest="${r.t}" aria-label="${Lg('Estado', 'Status')}">${EST().map(([k, l]) => `<option value="${k}" ${r.estado === k ? 'selected' : ''}>${l}</option>`).join('')}</select>${r.estado === 'parcial' ? `<input type="number" min="0" step="0.01" value="${r.devuelto || 0}" data-bkdev="${r.t}" aria-label="${Lg('Importe devuelto', 'Amount returned')}" class="bk-dev">` : ''}</td>
        <td>${liquidado(r) ? fmtM(ganancia(r), b) : '—'}</td><td><button class="btn cb-x" data-bkdel="${r.t}" aria-label="${Lg('Borrar registro', 'Delete record')}">×</button></td></tr>`).join('')}</tbody></table></div></section>` : ''}

    <!--/bk-hist--><section class="pan"><h3>${Lg('Mi capital', 'My capital')}</h3>
      <form class="bk-f" data-bkform="cfg">
        <label>${Lg('Moneda', 'Currency')}<select name="moneda">${[...new Set(['ARS', 'USD', 'EUR', 'BRL', 'PYG', b.moneda])].map((m) => `<option ${m === b.moneda ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
        <label>${Lg('Capital inicial', 'Starting capital')}<input type="number" name="inicial" min="0" step="0.01" value="${b.inicial}" inputmode="decimal"></label>
        <label>${Lg('Modo', 'Mode')}<select name="modo"><option value="personal" ${virt ? '' : 'selected'}>${Lg('Registro personal', 'Personal record')}</option><option value="virtual" ${virt ? 'selected' : ''}>${Lg('Simulación virtual', 'Virtual simulation')}</option></select></label>
        <div class="fila-btn bk-ancho"><button class="btn" type="submit">${Lg('Guardar', 'Save')}</button></div></form>
      <form class="bk-f" data-bkform="mov">
        <label>${Lg('Movimiento externo', 'External movement')}<select name="tipo"><option value="aporte">${Lg('Aporte', 'Deposit')}</option><option value="retiro">${Lg('Retiro', 'Withdrawal')}</option></select></label>
        <label>${Lg('Importe', 'Amount')}<input type="number" name="importe" min="0.01" step="0.01" required inputmode="decimal"></label>
        <label>${Lg('Fecha', 'Date')}<input type="date" name="fecha" value="${hoyISO()}" required></label>
        <div class="fila-btn bk-ancho"><button class="btn" type="submit">${Lg('Agregar movimiento', 'Add movement')}</button></div></form>
      ${b.mov.length ? `<p class="nota">${Lg('Aportes', 'Deposits')}: ${fmtM(M.aportes, b)} · ${Lg('retiros', 'withdrawals')}: ${fmtM(M.retiros, b)} <button class="btn cb-x" data-bkmovdel="1" aria-label="${Lg('Borrar el último movimiento', 'Delete last movement')}">${Lg('quitar el último', 'remove last')}</button></p>` : ''}</section>

    <!--bk-lim--><section class="pan"><h3>${Lg('Mis límites (voluntarios)', 'My limits (voluntary)')}</h3>
      <form class="bk-f" data-bkform="lim">
        <label>${Lg('Pérdida máxima por mes', 'Max loss per month')}<input type="number" name="perdidaMes" min="0" step="1" value="${b.lim.perdidaMes || ''}" placeholder="${Lg('sin límite', 'no limit')}" inputmode="decimal"></label>
        <label>${Lg('Importe máximo por mes', 'Max amount per month')}<input type="number" name="importeMes" min="0" step="1" value="${b.lim.importeMes || ''}" placeholder="${Lg('sin límite', 'no limit')}" inputmode="decimal"></label>
        <label>${Lg('Pausa hasta', 'Break until')}<input type="date" name="pausaHasta" value="${esc(b.lim.pausaHasta || '')}"></label>
        <label><span><input type="checkbox" name="ocultarCuotas" ${b.lim.ocultarCuotas ? 'checked' : ''}> ${Lg('Ocultar cuotas en toda la web', 'Hide odds across the site')}</span></label>
        <div class="fila-btn bk-ancho"><button class="btn" type="submit">${Lg('Guardar límites', 'Save limits')}</button></div></form>
      <p class="nota">${Lg(`Este mes: pérdida ${fmtM(Math.max(0, M.perdMes), b)} · importe ${fmtM(M.impMes, b)}. Los límites solo avisan; la decisión es tuya. Si sentís que perdés el control, pedí ayuda profesional.`, `This month: loss ${fmtM(Math.max(0, M.perdMes), b)} · amount ${fmtM(M.impMes, b)}. Limits only warn you; the decision is yours. If you feel you are losing control, seek professional help.`)}</p></section>

    <!--/bk-lim--><section class="pan"><h3>${Lg('Mis datos', 'My data')}</h3><div class="fila-btn">
      <button class="btn" data-bkexp="1">${Lg('Exportar (JSON)', 'Export (JSON)')}</button>
      ${M.R.length ? '' : `<button class="btn" data-bkdemo="1">${Lg('Cargar ejemplo (virtual)', 'Load example (virtual)')}</button>`}
      <button class="btn" data-bkborrar="1">${Lg('Borrar todo', 'Delete everything')}</button></div>
      <p class="nota">${VERSION}. ${Lg('El ejemplo es inventado y se marca como simulación virtual.', 'The example is made up and marked as a virtual simulation.')}</p></section>`;
  };

  AD.banca = {curvaSVG, leer: banca, guardar, metricas, ganancia, liquidado, fmtM: (v, b) => fmtM(v, b), VERSION};   /* lo usa banca-control.js */

  /* entrada desde Mis análisis */
  if (V.analisis) {
    const prevA = V.analisis;
    V.analisis = (...a) => prevA(...a).replace('<a class="btn pri" href="#rendimiento">', `<a class="btn" href="#banca">${Lg('Mi banca', 'My bankroll')}</a><a class="btn pri" href="#rendimiento">`);
  }

  /* ---------- eventos ---------- */
  const num = (v) => { const x = Number(String(v).replace(',', '.')); return Number.isFinite(x) ? x : NaN; };
  const tId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-bkform]'); if (!f) return;
    e.preventDefault();
    const b = banca(), d = Object.fromEntries(new FormData(f).entries()), k = f.dataset.bkform;
    S.ui.bkAviso = '';
    if (k === 'reg') {
      const cuota = num(d.cuota), importe = num(d.importe), prob = d.prob === '' ? null : num(d.prob);
      if (!(cuota >= 1.01) || !(importe > 0) || (prob != null && !(prob >= 0 && prob <= 100))) { S.ui.bkAviso = Lg('Revisá la cuota (desde 1,01), el importe y la probabilidad (0 a 100).', 'Check the odds (from 1.01), the amount and the probability (0 to 100).'); AD.rerender(); return; }
      S.ui.bkAviso = avisoPersecucion(b, importe);
      const pre = S.ui.bkPre, piernas = pre && Array.isArray(pre.piernas) && pre.partido === d.partido.trim() ? pre.piernas : undefined;
      S.ui.bkPre = null;
      b.reg.push({t: tId(), fecha: d.fecha, partido: d.partido.trim(), competicion: (d.competicion || '').trim(), categoria: d.categoria, acontecimiento: d.acontecimiento.trim(), cuota, importe, prob, estado: d.estado, modoImp: ['fijo', 'porcentual', 'recuperacion'].includes(d.modoImp) ? d.modoImp : 'fijo', conjunto: !!d.conjunto, nota: (d.nota || '').trim(), piernas});
    } else if (k === 'cfg') {
      b.moneda = (d.moneda || '').trim().slice(0, 5) || 'ARS'; b.inicial = Math.max(0, num(d.inicial) || 0); b.modo = d.modo === 'virtual' ? 'virtual' : 'personal';
    } else if (k === 'mov') {
      const imp = num(d.importe); if (!(imp > 0)) return;
      b.mov.push({t: tId(), tipo: d.tipo === 'retiro' ? 'retiro' : 'aporte', importe: imp, fecha: d.fecha});
    } else if (k === 'lim') {
      b.lim = {perdidaMes: Math.max(0, num(d.perdidaMes) || 0), importeMes: Math.max(0, num(d.importeMes) || 0), pausaHasta: d.pausaHasta || '', ocultarCuotas: !!d.ocultarCuotas};
    }
    guardar(); AD.rerender();
  });
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset) return;
    const b = banca();
    if (el.dataset.bkest) { const r = b.reg.find((x) => x.t === el.dataset.bkest); if (r) { r.estado = el.value; guardar(); AD.rerender(); } }
    else if (el.dataset.bkdev) { const r = b.reg.find((x) => x.t === el.dataset.bkdev); if (r) { r.devuelto = Math.max(0, num(el.value) || 0); guardar(); AD.rerender(); } }
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-vista],[data-bkdel],[data-bkexp],[data-bkdemo],[data-bkborrar],[data-bkmovdel]'); if (!t) return;
    const b = banca();
    if (t.dataset.vista) { vista.poner(t.dataset.vista); return; }
    if (t.dataset.bkdel) { if (!confirm(Lg('¿Borrar este registro?', 'Delete this record?'))) return; b.reg = b.reg.filter((x) => x.t !== t.dataset.bkdel); }
    else if (t.dataset.bkmovdel) b.mov.pop();
    else if (t.dataset.bkexp) {
      const blob = new Blob([JSON.stringify(Object.assign({exportado: new Date().toISOString(), version: VERSION}, b), null, 1)], {type: 'application/json'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mi-banca-analyticdata.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); return;
    } else if (t.dataset.bkborrar) { if (!confirm(Lg('¿Borrar todos tus datos de banca de este navegador? No se puede deshacer.', 'Delete all your bankroll data from this browser? This cannot be undone.'))) return; B = NUEVA(); S.ui.bkAviso = ''; }
    else if (t.dataset.bkdemo) {
      /* EJEMPLO INVENTADO, marcado como simulación virtual */
      B = Object.assign(NUEVA(), {moneda: 'u.', inicial: 100, modo: 'virtual'});
      const E = [['2026-11-01', 'Ejemplo A-B', 'Liga X', '1X2', 'Gana local', 1.9, 'ganado'], ['2026-11-02', 'Ejemplo C-D', 'Liga X', 'Goles', 'Más de 2,5', 2.1, 'perdido'], ['2026-11-05', 'Ejemplo E-F', 'Liga Y', 'Córners', 'Más de 9,5', 1.85, 'ganado'], ['2026-11-08', 'Ejemplo G-H', 'Liga Y', '1X2', 'Empate', 3.3, 'perdido'], ['2026-11-09', 'Ejemplo I-J', 'Liga X', 'Goles', 'Ambos marcan', 1.75, 'ganado'], ['2026-11-12', 'Ejemplo K-L', 'Liga Y', 'Tarjetas', 'Más de 4,5', 2, 'perdido'], ['2026-11-15', 'Ejemplo M-N', 'Liga X', '1X2', 'Gana visita', 2.6, 'anulado'], ['2026-11-16', 'Ejemplo O-P', 'Liga X', 'Goles', 'Menos de 3,5', 1.45, 'ganado'], ['2026-11-20', 'Ejemplo Q-R + S-T', 'Liga Y', '1X2', 'Combinada de 2', 3.6, 'perdido'], ['2026-11-22', 'Ejemplo U-V', 'Liga X', 'Córners', 'Menos de 10,5', 1.8, 'ganado'], ['2026-11-25', 'Ejemplo W-X', 'Liga Y', '1X2', 'Gana local', 1.6, 'perdido'], ['2026-11-29', 'Ejemplo Y-Z', 'Liga X', 'Goles', 'Más de 1,5', 1.3, 'pendiente']];
      B.reg = E.map(([fecha, partido, competicion, categoria, acontecimiento, cuota, estado], i) => ({t: 'ej' + i, fecha, partido, competicion, categoria, acontecimiento, cuota, importe: 5, prob: null, estado, conjunto: /Combinada/.test(acontecimiento), nota: 'EJEMPLO'}));
    }
    guardar(); AD.rerender();
  });
})();
