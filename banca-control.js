/* AD BANKROLL CONTROL · amplía Mi banca (banca.js) sin reemplazarla.
   Especificación: docs/investigacion/banca/INFORME_LABOUCHERE_Y_BANCA_2026-12-07.md, sección 9 (tablas 4 y 5).
   Aprobado por FAVIO (2026-12-07 19:30 ART, "Sí, ok 3 %. Todo ok"):
   1. Recuperación SOLO con topes duros: 3 % de la banca por apuesta y 3 intentos; después se acepta la pérdida. No hay modo sin tope.
   2. Valores por defecto: unidad 1 %, tope por apuesta 3 %, exposición del día 10 %, pérdida máxima del día 5 % y de la semana 10 %.
      Bajarlos rige al instante; subirlos, a las 24 h.
   - Cambio de FAVIO (orden AD Capital Management, 7-dic 22:34Z): ninguna pantalla real muestra importes ni cuotas para recuperar
     pérdidas. En el panel real va el deterioro del capital d ÷ (1 − d); la recuperación solo se estudia en el simulador virtual.
     "3 intentos" pasa a ser una alerta de pérdidas seguidas.
   - Kelly ¼ bloqueado hasta que el modelo le gane al mercado fuera de muestra.
   - Simulador de métodos solo educativo (port de codigo/simulacion_banca.py, escenario S1). */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.V || !AD.V.banca || !AD.banca || !AD.S || !AD.CP) return;
  const {V, S, esc} = AD, {nf} = AD.CP, BK = AD.banca;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const VERSION = 'AD Bankroll Control v1';
  const MARGEN = 0.0654;          // margen mediano del mercado 1X2 (The Odds API, 223 partidos)
  const TOPE_REC = 0.03, PASOS_REC = 3;   // topes duros de la recuperación (no se pueden subir)
  const DEF = {unidad: 1, tope: 3, expoDia: 10, perdDia: 5, perdSem: 10};
  const CAMPOS = () => [['unidad', Lg('Unidad', 'Unit')], ['tope', Lg('Tope por apuesta', 'Max per bet')], ['expoDia', Lg('Exposición del día', 'Daily exposure')], ['perdDia', Lg('Pérdida máxima del día', 'Max daily loss')], ['perdSem', Lg('Pérdida máxima de la semana', 'Max weekly loss')]];
  const H24 = 864e5;

  /* ---------- funciones puras (probadas en pruebas/banca_control.test.js) ---------- */
  const pMercado = (c) => 1 / (c * (1 + MARGEN));                       // probabilidad sin margen aproximada
  const importeRec = (L, c, g = 0) => (L + g) / (c - 1);                   // importe = (pérdida + ganancia buscada) ÷ (cuota − 1)
  const cuotaNecesaria = (L, tope, g = 0) => 1 + (L + g) / tope;
  const Fn = {pMercado, importeRec, cuotaNecesaria};

  const hoyL = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const sumaDias = (n) => { const d = new Date(Date.now() + n * H24); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const tMs = (r) => { const x = parseInt(String(r.t || '').slice(0, -4), 36); return Number.isFinite(x) && x > 1.6e12 ? x : 0; };

  function plan(b) {
    b.plan ||= Object.assign({}, DEF, {pend: {}});
    for (const k in DEF) if (!(b.plan[k] > 0)) b.plan[k] = DEF[k];
    const pend = b.plan.pend ||= {}; let cambio = false;
    for (const k in pend) if (Date.now() >= pend[k].desde) { b.plan[k] = pend[k].v; delete pend[k]; cambio = true; }
    if (cambio) BK.guardar();
    return b.plan;
  }

  /* estado del día y de la semana (lunes a domingo) */
  function estado(b, M) {
    const P = plan(b), base = Math.max(0, M.actual), hoy = hoyL();
    const d = new Date(), lun = new Date(d); lun.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const lunS = `${lun.getFullYear()}-${String(lun.getMonth() + 1).padStart(2, '0')}-${String(lun.getDate()).padStart(2, '0')}`;
    const R = b.reg, Rh = R.filter((r) => r.fecha === hoy && r.estado !== 'anulado'), Rs = R.filter((r) => r.fecha >= lunS && r.fecha <= hoy);
    const perd = (L) => -L.filter(BK.liquidado).reduce((s, r) => s + BK.ganancia(r), 0);
    return {P, base, unidad: base * P.unidad / 100, tope: base * P.tope / 100, topeRec: base * Math.min(P.tope / 100, TOPE_REC),
      expoLim: base * P.expoDia / 100, perdDiaLim: base * P.perdDia / 100, perdSemLim: base * P.perdSem / 100,
      expoHoy: Rh.reduce((s, r) => s + r.importe, 0), perdHoy: perd(Rh), perdSem: perd(Rs)};
  }

  function alertas(b, E) {
    const out = [], R = b.reg.slice().sort((x, y) => tMs(x) - tMs(y));
    if (E.perdHoy >= E.perdDiaLim && E.perdDiaLim > 0) out.push(Lg('Llegaste a tu pérdida máxima del día. El registro de apuestas nuevas se reabre mañana.', 'You reached your max daily loss. New records reopen tomorrow.'));
    else if (E.perdDiaLim > 0 && E.perdHoy >= 0.8 * E.perdDiaLim) out.push(Lg(`Vas por el ${nf(100 * E.perdHoy / E.perdDiaLim, 0)}% de tu pérdida máxima del día.`, `You are at ${nf(100 * E.perdHoy / E.perdDiaLim, 0)}% of your max daily loss.`));
    if (E.expoLim > 0 && E.expoHoy >= 0.8 * E.expoLim) out.push(Lg(`Llevás registrado hoy el ${nf(100 * E.expoHoy / E.expoLim, 0)}% de tu exposición del día.`, `Today you have recorded ${nf(100 * E.expoHoy / E.expoLim, 0)}% of your daily exposure.`));
    const ult10 = R.slice(-11, -1), ult = R[R.length - 1];
    if (ult && ult.fecha === hoyL() && E.tope > 0 && ult.importe > E.tope + 1e-9) out.push(Lg(`Tu último registro (${BK.fmtM(ult.importe, b)}) supera tu tope por apuesta (${BK.fmtM(E.tope, b)}).`, `Your last record (${BK.fmtM(ult.importe, b)}) exceeds your max per bet (${BK.fmtM(E.tope, b)}).`));
    if (ult && ult10.length >= 3) { const med = ult10.reduce((s, r) => s + r.importe, 0) / ult10.length; if (ult.importe > 2 * med) out.push(Lg(`Tu último importe es ${nf(ult.importe / med, 1)} veces la media de los anteriores.`, `Your last amount is ${nf(ult.importe / med, 1)}× the average of the previous ones.`)); }
    const iP = R.map((r) => r.estado).lastIndexOf('perdido');
    if (iP >= 0 && R.length - 1 - iP >= 3 && R.slice(iP + 1).every((r) => r.fecha === R[iP].fecha)) out.push(Lg(`Registraste ${R.length - 1 - iP} apuestas seguidas después de una pérdida el mismo día.`, `You recorded ${R.length - 1 - iP} bets in a row after a loss on the same day.`));
    { let k = 0; const L2 = R.filter(BK.liquidado); for (let i = L2.length - 1; i >= 0 && L2[i].estado === 'perdido'; i--) k++;
      if (k >= PASOS_REC) out.push(Lg(`Llevás ${k} registros perdidos seguidos. Una derrota no cambia la probabilidad del próximo resultado; no participar también es una opción.`, `You have ${k} lost records in a row. A loss does not change the odds of the next result; not taking part is also an option.`)); }
    const hora = R.filter((r) => tMs(r) > Date.now() - 36e5).length;
    if (hora > 5) out.push(Lg(`Registraste ${hora} apuestas en la última hora.`, `You recorded ${hora} bets in the last hour.`));
    return out;
  }

  /* ---------- simulador educativo (Monte Carlo, escenario S1 del informe) ---------- */
  /* 41 cuantiles de las cuotas reales de referencia entre 1,4 y 5,0 (544 cuotas de The Odds API, 4-dic-2026) */
  const QC = [1.4, 1.476, 1.54, 1.65, 1.75, 1.8, 1.879, 1.96, 2.05, 2.112, 2.23, 2.3, 2.37, 2.45, 2.6, 2.686, 2.8, 2.891, 3, 3.139, 3.2, 3.25, 3.3, 3.342, 3.4, 3.434, 3.5, 3.555, 3.632, 3.7, 3.782, 3.85, 3.9, 3.97, 4.066, 4.15, 4.25, 4.476, 4.65, 4.8, 5];
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const cuotaAzar = (r) => { const x = r() * 40, i = Math.floor(x); return QC[i] + (QC[i + 1] - QC[i]) * (x - i); };
  const ESTR = () => [['fijo', Lg('Importe fijo (1 %)', 'Flat stake (1%)')], ['porcentual', Lg('1 % de la banca actual', '1% of current bankroll')], ['rec_topes', Lg('Recuperación con topes (3 %, 3 pasos)', 'Capped recovery (3%, 3 steps)')], ['recuperacion', Lg('Recuperación sin tope', 'Uncapped recovery')], ['lab', Lg('Labouchère clásico', 'Classic Labouchère')], ['labinv', Lg('Labouchère inverso', 'Reverse Labouchère')]];
  function simular(B0, NS = 1000, NB = 500, ev = -0.061, seed = 20261207) {
    const U = 0.01 * B0, RUINA = 0.1 * B0, out = {};
    for (const [m] of ESTR()) {
      const r = rng(seed), fin = [], dds = [], maxs = []; let quiebras = 0, apost = 0, gan = 0;
      for (let i = 0; i < NS; i++) {
        let bank = B0, L = 0, racha = 0, pico = B0, dd = 0, mx = 0, lst = [1, 2, 3, 4], gc = 0;
        for (let t = 0; t < NB; t++) {
          const c = cuotaAzar(r), win = r() < (1 + ev) / c; let s;
          if (m === 'fijo') s = U; else if (m === 'porcentual') s = 0.01 * bank;
          else if (m === 'recuperacion') s = (L + U) / (c - 1); else if (m === 'rec_topes') s = Math.min((L + U) / (c - 1), TOPE_REC * B0);
          else { if (!lst.length) { lst = [1, 2, 3, 4]; gc = 0; } const o = lst.length > 1 ? lst[0] + lst[lst.length - 1] : lst[0]; s = m === 'lab' ? o * 2500 / (c - 1) : o * 2500; }
          s = Math.min(s, bank); const g = win ? s * (c - 1) : -s; bank += g; apost += s; mx = Math.max(mx, s);
          if (m === 'recuperacion' || m === 'rec_topes') { L = win ? Math.max(L - s * (c - 1), 0) : L + s; racha = win ? 0 : racha + 1; if (m === 'rec_topes' && racha >= PASOS_REC) { L = 0; racha = 0; } }
          if (m === 'lab') { if (win) lst = lst.length > 1 ? lst.slice(1, -1) : []; else lst.push(s / 2500); }
          if (m === 'labinv') { gc += g; if (win) { lst.push(g / 2500); if (gc >= 0.1 * B0) lst = []; } else lst = lst.length > 1 ? lst.slice(1, -1) : []; }
          pico = Math.max(pico, bank); dd = Math.max(dd, (pico - bank) / pico);
          if (bank <= RUINA) { quiebras++; break; }
        }
        fin.push(bank); dds.push(dd); maxs.push(mx / B0); gan += bank - B0;
      }
      const med = (A) => { const S2 = A.slice().sort((a, b) => a - b); return S2[Math.floor(S2.length / 2)]; };
      const p95 = (A) => { const S2 = A.slice().sort((a, b) => a - b); return S2[Math.floor(0.95 * (S2.length - 1))]; };
      out[m] = {quiebra: quiebras / NS, mediana: med(fin), gana: fin.filter((x) => x > B0).length / NS, caida: med(dds), roi: apost ? gan / apost : 0, maxp95: p95(maxs)};
    }
    return out;
  }
  AD.bancaControl = {Fn, simular, estado, plan, VERSION, MONEDAS: ['ARS', 'USD', 'EUR', 'BRL', 'PYG']};

  /* ---------- vista ---------- */
  const pc = (x, d = 0) => (x == null ? '—' : nf(100 * x, d) + '%');
  const st = () => (S.ui.bkc ||= {});

  function seccionPlan(b, E) {
    const P = E.P, f = (v) => BK.fmtM(v, b);
    const pend = Object.entries(P.pend || {});
    return `<section class="pan bkc"><h3>${Lg('Mi plan de banca', 'My bankroll plan')}</h3>
      <div class="akg">${[[Lg('Unidad', 'Unit'), E.unidad, P.unidad], [Lg('Tope por apuesta', 'Max per bet'), E.tope, P.tope], [Lg('Exposición del día', 'Daily exposure'), E.expoLim, P.expoDia], [Lg('Pérdida máx. del día', 'Max daily loss'), E.perdDiaLim, P.perdDia], [Lg('Pérdida máx. de la semana', 'Max weekly loss'), E.perdSemLim, P.perdSem]].map(([t, v, p]) => `<div class="ak"><span>${t}</span><b>${f(v)}</b><small>${nf(p, 1)}% ${Lg('de la banca actual', 'of current bankroll')}</small></div>`).join('')}</div>
      <p class="nota">${Lg(`Hoy: registrado ${f(E.expoHoy)} · pérdida ${f(Math.max(0, E.perdHoy))}. Semana: pérdida ${f(Math.max(0, E.perdSem))}.`, `Today: recorded ${f(E.expoHoy)} · loss ${f(Math.max(0, E.perdHoy))}. Week: loss ${f(Math.max(0, E.perdSem))}.`)}</p>
      ${pend.length ? `<p class="nota">${Lg('Cambios que suben un límite, en espera de 24 h', 'Limit increases waiting 24 h')}: ${pend.map(([k, x]) => `${esc((CAMPOS().find((c) => c[0] === k) || [k, k])[1])} → ${nf(x.v, 1)}% (${new Date(x.desde).toLocaleString(en() ? 'en-GB' : 'es-AR', {dateStyle: 'short', timeStyle: 'short'})})`).join(' · ')} <button class="btn cb-x" data-bkcpend="1">${Lg('cancelar', 'cancel')}</button></p>` : ''}
      <details class="om"><summary>${Lg('Cambiar mis porcentajes', 'Change my percentages')}</summary>
      <form class="bk-f" data-bkcform="plan">${CAMPOS().map(([k, t]) => `<label>${t} (%)<input type="number" name="${k}" min="0.1" max="100" step="0.1" value="${P[k]}" inputmode="decimal"></label>`).join('')}
        <div class="fila-btn bk-ancho"><button class="btn" type="submit">${Lg('Guardar', 'Save')}</button></div></form>
      <p class="nota">${Lg('Bajar un porcentaje rige al instante. Subirlo rige recién a las 24 horas, para que la decisión no sea en caliente.', 'Lowering a percentage applies at once. Raising it applies only after 24 hours, so the decision is not made in the heat of the moment.')}</p></details></section>`;
  }

  /* deterioro del capital: para volver al máximo hace falta subir d ÷ (1 − d). Dato informativo, nunca un importe ni una cuota. */
  const recuperacionNecesaria = (d) => (d >= 1 ? Infinity : d / (1 - d));
  Fn.recuperacionNecesaria = recuperacionNecesaria;
  function seccionDeterioro(b, M) {
    const pico = Math.max(...M.curva.map((x) => x.c)), d = pico > 0 ? Math.max(0, (pico - M.actual) / pico) : 0;
    const ej = [0.1, 0.2, 0.3, 0.5].map((x) => `${pc(x)} → ${pc(recuperacionNecesaria(x))}`).join(' · ');
    return `<section class="pan bkc"><h3>${Lg('Deterioro del capital', 'Capital drawdown')}</h3>
      <p>${Lg(`Estás <b>${pc(d, 1)}</b> por debajo de tu máximo (${BK.fmtM(pico, b)}). Para volver a ese máximo el capital tendría que crecer <b>${pc(recuperacionNecesaria(d), 1)}</b>.`, `You are <b>${pc(d, 1)}</b> below your peak (${BK.fmtM(pico, b)}). To get back to it, capital would have to grow <b>${pc(recuperacionNecesaria(d), 1)}</b>.`)}</p>
      <p class="nota">${Lg(`Caer cuesta más de recuperar: ${ej}. Es información sobre tu capital, no una indicación de volver a apostar. La recuperación de pérdidas solo se estudia en el simulador, con capital virtual.`, `Falling costs more to recover: ${ej}. This is information about your capital, not a prompt to bet again. Loss recovery is only studied in the simulator, with virtual capital.`)}</p></section>`;
  }

  function seccionSim(b) {
    const u = st(), R = u.sim;
    const B0 = b.inicial > 0 ? b.inicial : 1000000;
    const nom = Object.fromEntries(ESTR());
    return `<section class="pan bkc"><h3>${Lg('Simulador de métodos (solo educativo)', 'Methods simulator (educational only)')}</h3>
      <p class="nota">${Lg(`1.000 simulaciones de 500 apuestas con tu banca (${BK.fmtM(B0, b)}), cuotas reales entre 1,4 y 5,0 y el margen típico de una casa (valor esperado −6,1 %). Quiebra = queda menos del 10 % de la banca. No es una recomendación.`, `1,000 simulations of 500 bets with your bankroll (${BK.fmtM(B0, b)}), real odds between 1.4 and 5.0 and a typical bookmaker margin (expected value −6.1%). Ruin = less than 10% of the bankroll left. Not a recommendation.`)}</p>
      ${R ? `<div class="scroll"><table class="t"><thead><tr><th>${Lg('Método', 'Method')}</th><th>${Lg('Quiebra', 'Ruin')}</th><th>${Lg('Banca mediana al final', 'Median final bankroll')}</th><th>${Lg('Termina ganando', 'Ends up')}</th><th>${Lg('Caída mediana', 'Median drawdown')}</th><th>${Lg('ROI', 'ROI')}</th><th>${Lg('Apuesta máx. (p95)', 'Max bet (p95)')}</th></tr></thead><tbody>
        ${Object.entries(R).map(([k, x]) => `<tr${x.quiebra > 0.2 ? ' class="bkc-mal"' : ''}><td>${esc(nom[k])}</td><td><b>${pc(x.quiebra, 1)}</b></td><td>${BK.fmtM(x.mediana, b)}</td><td>${pc(x.gana)}</td><td>${pc(x.caida)}</td><td>${pc(x.roi, 1)}</td><td>${pc(x.maxp95)}</td></tr>`).join('')}
        <tr><td>Kelly ¼</td><td colspan="6">${Lg('Bloqueado: solo sirve si el modelo le gana al mercado fuera de muestra, y hoy no le gana (Brier 0,658 contra 0,657).', 'Locked: it only works if the model beats the market out of sample, and today it does not (Brier 0.658 vs 0.657).')}</td></tr></tbody></table></div>
        <p class="nota">${Lg('El ROI es casi igual en todos: ningún método cambia el resultado esperado. Lo que cambia es el riesgo de quiebra.', 'ROI is almost the same for all: no method changes the expected result. What changes is the risk of ruin.')}</p>` : ''}
      <div class="fila-btn"><button class="btn" data-bkcsim="1">${R ? Lg('Simular de nuevo', 'Simulate again') : Lg('Simular', 'Simulate')}</button></div></section>`;
  }

  function seccionPausa(b) {
    return `<section class="pan bkc"><h3>${Lg('Pausa', 'Break')}</h3><div class="fila-btn">
      <button class="btn" data-bkcpausa="1">${Lg('24 horas', '24 hours')}</button><button class="btn" data-bkcpausa="7">${Lg('7 días', '7 days')}</button><button class="btn" data-bkcpausa="30">${Lg('30 días', '30 days')}</button></div>
      <p class="nota">${Lg('Durante la pausa ves tu historial pero no podés cargar registros nuevos. Las funciones de análisis siguen disponibles. Cuando exista el Registro Nacional de Autoexclusión previsto por la ley, lo enlazamos acá.', 'During a break you can see your history but cannot add new records. Analysis features stay available. When the national self-exclusion register provided by law exists, we will link it here.')}</p></section>`;
  }

  const prevB = V.banca;
  V.banca = (...a) => {
    if (!S.cfg.mayor18) return `<h1>${Lg('Mi banca', 'My bankroll')}</h1><section class="pan"><p>${Lg('Esta sección registra apuestas. Es solo para mayores de 18 años.', 'This section records bets. It is for people aged 18 or over only.')}</p><div class="fila-btn"><button class="btn pri" data-bkc18="1">${Lg('Confirmo que tengo 18 años o más', 'I confirm I am 18 or older')}</button><a class="btn" href="#analisis">${Lg('Volver', 'Back')}</a></div></section>`;
    const b = BK.leer(), M = BK.metricas(b), E = estado(b, M), A = alertas(b, E);
    let h = prevB(...a);
    h = h.replace('<!--bk-alertas-->', A.map((x) => `<div class="bk-alerta">${esc(x)}</div>`).join(''));
    h = h.replace('<!--bk-ctl-->', seccionPlan(b, E) + seccionDeterioro(b, M) + seccionSim(b) + seccionPausa(b));
    return h;
  };

  /* bloqueos al registrar: pérdida del día, pérdida de la semana (pausa de 7 días) y exposición del día */
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-bkform="reg"]'); if (!f) return;
    const b = BK.leer(), E = estado(b, BK.metricas(b)), imp = Number(String(new FormData(f).get('importe')).replace(',', '.')) || 0;
    let msg = '';
    if (E.perdSemLim > 0 && E.perdSem >= E.perdSemLim) { b.lim.pausaHasta = sumaDias(7); BK.guardar(); msg = Lg('Llegaste a tu pérdida máxima de la semana: empieza una pausa de 7 días.', 'You reached your max weekly loss: a 7-day break starts.'); }
    else if (E.perdDiaLim > 0 && E.perdHoy >= E.perdDiaLim) msg = Lg('Llegaste a tu pérdida máxima del día. El registro se reabre mañana.', 'You reached your max daily loss. Recording reopens tomorrow.');
    else if (E.expoLim > 0 && E.expoHoy + imp > E.expoLim + 1e-9) msg = Lg(`Con este importe superarías tu exposición del día (${BK.fmtM(E.expoLim, b)}). Quedan ${BK.fmtM(Math.max(0, E.expoLim - E.expoHoy), b)}.`, `This amount would exceed your daily exposure (${BK.fmtM(E.expoLim, b)}). ${BK.fmtM(Math.max(0, E.expoLim - E.expoHoy), b)} left.`);
    if (msg) { e.preventDefault(); e.stopImmediatePropagation(); S.ui.bkAviso = msg; AD.rerender(); }
  }, true);

  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-bkcform]'); if (!f) return;
    e.preventDefault();
    const b = BK.leer(), d = Object.fromEntries(new FormData(f).entries()), n = (v) => Number(String(v).replace(',', '.'));
    if (f.dataset.bkcform === 'plan') {
      const P = plan(b); let espera = false;
      for (const [k] of CAMPOS()) {
        const v = Math.min(100, Math.max(0.1, n(d[k]) || DEF[k]));
        if (v < P[k]) { P[k] = v; delete P.pend[k]; } else if (v > P[k]) { P.pend[k] = {v, desde: Date.now() + H24}; espera = true; }
      }
      if (espera && !confirm(Lg('Los aumentos rigen recién en 24 horas. ¿Confirmás?', 'Increases apply only after 24 hours. Confirm?'))) { for (const [k] of CAMPOS()) if (P.pend[k] && P.pend[k].desde > Date.now() + H24 - 5000) delete P.pend[k]; }
      BK.guardar();
    }
    AD.rerender();
  });

  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-bkcsim],[data-bkcpausa],[data-bkcpend],[data-bkc18]'); if (!t) return;
    const b = BK.leer(), u = st();
    if (t.dataset.bkc18) { S.cfg.mayor18 = true; try { localStorage.setItem('ad_cfg', JSON.stringify(S.cfg)); } catch (er) { /* sin almacenamiento */ } }
    else if (t.dataset.bkcpend) plan(b).pend = {};
    else if (t.dataset.bkcpausa) b.lim.pausaHasta = sumaDias(Number(t.dataset.bkcpausa));
    else if (t.dataset.bkcsim) { t.disabled = true; t.textContent = Lg('Simulando…', 'Simulating…'); setTimeout(() => { u.sim = simular(b.inicial > 0 ? b.inicial : 1000000, 1000, 500, -0.061, (Date.now() % 1e6) | 0); AD.rerender(); }, 30); return; }
    BK.guardar(); AD.rerender();
  });
})();
