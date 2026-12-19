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
  const DEF = {unidad: 1, tope: 3, expoDia: 10, perdDia: 5, perdSem: 10, perdMes: 20, perdAcum: 20};   /* mensual y acumulado: valores iniciales que solo restringen; el usuario los baja */
  const CAMPOS = () => [['unidad', Lg('Unidad', 'Unit')], ['tope', Lg('Tope por apuesta', 'Max per bet')], ['expoDia', Lg('Exposición del día', 'Daily exposure')], ['perdDia', Lg('Pérdida máxima del día', 'Max daily loss')], ['perdSem', Lg('Pérdida máxima de la semana', 'Max weekly loss')], ['perdMes', Lg('Pérdida máxima del mes', 'Max monthly loss')], ['perdAcum', Lg('Pérdida acumulada sobre el capital original', 'Cumulative loss on original capital')]];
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
  const ESTR = () => [['fijo', Lg('Importe fijo (1 %)', 'Flat stake (1%)'), 'sin'], ['porcentual', Lg('1 % de la banca actual', '1% of current bankroll'), 'prop'],
    ['rec_topes', Lg('Recuperación con topes (3 %, 3 pasos)', 'Capped recovery (3%, 3 steps)'), 'perder'], ['martingala', Lg('Martingala clásica (duplica)', 'Classic martingale (doubles)'), 'perder'],
    ['recuperacion', Lg('Martingala ajustada a la cuota (sin tope)', 'Odds-adjusted martingale (uncapped)'), 'perder'], ['fibonacci', 'Fibonacci', 'perder'], ['dalembert', "D'Alembert", 'perder'],
    ['lab', Lg('Labouchère clásico', 'Classic Labouchère'), 'perder'], ['paroli', Lg('Paroli (3 ganadas)', 'Paroli (3 wins)'), 'ganar'], ['labinv', Lg('Labouchère inverso', 'Reverse Labouchère'), 'ganar'],
    ['kef', Lg('KEF: ¼ Kelly con tope 2 % y freno por caída', 'KEF: ¼ Kelly, 2% cap, drawdown brake'), 'prop']];
  const ESC = {S1: -0.061, S2: -0.03, S3: 0.02};
  const FIB = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765, 10946];
  /* port de docs/investigacion/banca/codigo/laboratorio_capital_v2.py (11 métodos; Kelly puro queda como objeto de estudio) */
  function simular(B0, NS = 1000, NB = 500, ev = -0.061, seed = 20261207) {
    const U = 0.01 * B0, RUINA = 0.1 * B0, out = {};
    const q = (A, x) => { const S2 = A.slice().sort((a, b) => a - b); return S2[Math.min(S2.length - 1, Math.floor(x * (S2.length - 1)))]; };
    for (const [m] of ESTR()) {
      const r = rng(seed), fin = [], dds = [], maxs = [], rl = []; let quiebras = 0, apost = 0, gan = 0, t20 = 0, t50 = 0;
      for (let i = 0; i < NS; i++) {
        let bank = B0, L = 0, racha = 0, pico = B0, dd = 0, mx = 0, lst = [1, 2, 3, 4], gc = 0, fi = 0, k = 1, pw = 0, cl = 0, ml = 0, minB = B0;
        for (let t = 0; t < NB; t++) {
          const c = cuotaAzar(r), pr = (1 + ev) / c, u = r(), win = u < pr, ruido = (r() + r() + r() + r() - 2) * 0.0866; let s;
          if (m === 'fijo') s = U; else if (m === 'porcentual') s = 0.01 * bank;
          else if (m === 'recuperacion') s = (L + U) / (c - 1); else if (m === 'rec_topes') s = Math.min((L + U) / (c - 1), TOPE_REC * B0);
          else if (m === 'martingala') s = U * 2 ** racha; else if (m === 'fibonacci') s = U * FIB[Math.min(fi, FIB.length - 1)];
          else if (m === 'dalembert') s = U * k; else if (m === 'paroli') s = U * 2 ** pw;
          else if (m === 'kef') { const ph = Math.min(0.99, Math.max(0.01, pr + ruido)), edge = ph * c - 1, caida = (pico - bank) / pico; s = caida >= 0.3 ? 0 : Math.min(edge > 0 ? 0.25 * edge / (c - 1) * bank : 0, 0.02 * bank) * (1 - caida); }
          else { if (!lst.length) { lst = [1, 2, 3, 4]; gc = 0; } const o = lst.length > 1 ? lst[0] + lst[lst.length - 1] : lst[0]; s = m === 'lab' ? o * 2500 / (c - 1) : o * 2500; }
          s = Math.min(s, bank); const g = win ? s * (c - 1) : -s; bank += g; apost += s; mx = Math.max(mx, s);
          if (s > 0) { cl = win ? 0 : cl + 1; ml = Math.max(ml, cl); }
          if (m === 'recuperacion' || m === 'rec_topes') { L = win ? Math.max(L - s * (c - 1), 0) : L + s; racha = win ? 0 : racha + 1; if (m === 'rec_topes' && racha >= PASOS_REC) { L = 0; racha = 0; } }
          else if (m === 'martingala') racha = win ? 0 : racha + 1;
          else if (m === 'fibonacci') fi = win ? Math.max(fi - 2, 0) : fi + 1;
          else if (m === 'dalembert') k = win ? Math.max(k - 1, 1) : k + 1;
          else if (m === 'paroli') { pw = win ? pw + 1 : 0; if (pw >= 3) pw = 0; }
          else if (m === 'lab') { if (win) lst = lst.length > 1 ? lst.slice(1, -1) : []; else lst.push(s / 2500); }
          else if (m === 'labinv') { gc += g; if (win) { lst.push(g / 2500); if (gc >= 0.1 * B0) lst = []; } else lst = lst.length > 1 ? lst.slice(1, -1) : []; }
          pico = Math.max(pico, bank); minB = Math.min(minB, bank); dd = Math.max(dd, (pico - bank) / pico);
          if (bank <= RUINA) { quiebras++; break; }
        }
        fin.push(bank); dds.push(dd); maxs.push(mx / B0); rl.push(ml); gan += bank - B0; if (minB <= 0.8 * B0) t20++; if (minB <= 0.5 * B0) t50++;
      }
      const media = fin.reduce((a, b) => a + b, 0) / NS;
      out[m] = {quiebra: quiebras / NS, media, mediana: q(fin, 0.5), p5: q(fin, 0.05), p95: q(fin, 0.95), gana: fin.filter((x) => x > B0).length / NS, caida: q(dds, 0.5),
        roi: apost ? gan / apost : 0, maxp95: q(maxs, 0.95), racha: q(rl, 0.5), toca20: t20 / NS, toca50: t50 / NS};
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
    /* máximo y caída ajustados por aportes y retiros: retirar dinero no es perderlo */
    const pico = M.picoAj, d = M.caidaAj || 0;
    const ej = [0.1, 0.2, 0.3, 0.5].map((x) => `${pc(x)} → ${pc(recuperacionNecesaria(x))}`).join(' · ');
    return `<section class="pan bkc"><h3>${Lg('Deterioro del capital', 'Capital drawdown')}</h3>
      <p>${Lg(`Estás <b>${pc(d, 1)}</b> por debajo de tu máximo (${BK.fmtM(pico, b)}, ajustado por aportes y retiros). Para volver a ese máximo el capital tendría que crecer <b>${pc(recuperacionNecesaria(d), 1)}</b>.`, `You are <b>${pc(d, 1)}</b> below your peak (${BK.fmtM(pico, b)}, adjusted for deposits and withdrawals). To get back to it, capital would have to grow <b>${pc(recuperacionNecesaria(d), 1)}</b>.`)}</p>
      <p class="nota">${Lg(`Caer cuesta más de recuperar: ${ej}. Es información sobre tu capital, no una indicación de volver a apostar. La recuperación de pérdidas solo se estudia en el simulador, con capital virtual.`, `Falling costs more to recover: ${ej}. This is information about your capital, not a prompt to bet again. Loss recovery is only studied in the simulator, with virtual capital.`)}</p></section>`;
  }

  /* escenarios y métodos en palabras simples (pedido de FAVIO 7-dic: "explicar qué le conviene a la persona o qué está eligiendo") */
  const ESCS = () => [
    ['S1', Lg('Lo más común: cuota de una casa', 'Most common: one bookmaker\'s odds'), Lg('La casa se queda con un margen. En promedio se pierden unos 6 de cada 100 apostados. Es lo que le pasa a casi todos.', 'The bookmaker keeps a margin. On average about 6 of every 100 staked are lost. This is what happens to almost everyone.')],
    ['S2', Lg('Comparando y tomando la mejor cuota', 'Shopping for the best odds'), Lg('Buscar el mejor precio achica el margen a la mitad: se pierden unos 3 de cada 100. Sigue siendo negativo.', 'Finding the best price halves the margin: about 3 of every 100 are lost. Still negative.')],
    ['S3', Lg('Si de verdad tuvieras ventaja (muy raro)', 'If you truly had an edge (very rare)'), Lg('Se ganarían unos 2 de cada 100. Sirve para ver que aun con ventaja hay métodos que llevan a la quiebra.', 'About 2 of every 100 would be won. It shows that even with an edge some methods lead to ruin.')]];
  const DESC = () => ({fijo: Lg('Siempre el mismo importe: 1 % del capital inicial.', 'Always the same amount: 1% of starting capital.'), porcentual: Lg('1 % de lo que tenés en cada momento: baja solo si perdés.', '1% of what you have at each moment: it shrinks by itself if you lose.'),
    rec_topes: Lg('Sube un poco tras perder, con techo de 3 % y 3 pasos.', 'Rises a bit after a loss, capped at 3% and 3 steps.'), martingala: Lg('Duplica después de cada pérdida. Muchas ganancias chicas y, tarde o temprano, una pérdida enorme.', 'Doubles after every loss. Many small wins and, sooner or later, a huge loss.'),
    recuperacion: Lg('Calcula cuánto poner para recuperar todo de una vez. Sin techo.', 'Works out how much to stake to win everything back at once. No cap.'), fibonacci: Lg('Sube siguiendo 1, 1, 2, 3, 5, 8… tras cada pérdida.', 'Rises along 1, 1, 2, 3, 5, 8… after each loss.'), dalembert: Lg('Suma una unidad tras perder y resta una tras ganar.', 'Adds one unit after a loss and removes one after a win.'),
    lab: Lg('Lista de números: se apuesta la suma del primero y el último; si se pierde, se agrega.', 'A list of numbers: stake first + last; on a loss, it is added.'), paroli: Lg('Sube solo tras ganar, hasta 3 seguidas, y vuelve al inicio.', 'Rises only after a win, up to 3 in a row, then resets.'), labinv: Lg('Labouchère al revés: sube tras ganar.', 'Reverse Labouchère: rises after a win.'),
    kef: Lg('Un cuarto de Kelly con techo de 2 % y freno si el capital cae. Solo virtual.', 'Quarter Kelly with a 2% cap and a brake on drawdown. Virtual only.')});
  function seccionSim(b) {
    const u = st(), R = u.sim, cfg = u.simCfg ||= {n: 1000, esc: 'S1', seed: 20261207};
    const B0 = b.inicial > 0 ? b.inicial : 1000000, f = (v) => BK.fmtM(v, b);
    const E = Object.fromEntries(ESTR().map((x) => [x[0], x])), TIP = {sin: Lg('sin progresión', 'no progression'), prop: Lg('proporcional', 'proportional'), perder: Lg('sube tras perder', 'rises after a loss'), ganar: Lg('sube tras ganar', 'rises after a win')};
    return `<section class="pan bkc"><h3>${Lg('Laboratorio de capital (virtual)', 'Capital lab (virtual)')} <span class="tag">${Lg('simulación', 'simulation')}</span></h3>
      <p class="nota">${Lg(`Capital ficticio de ${f(B0)}, 500 apuestas por trayectoria, cuotas reales entre 1,4 y 5,0. Quiebra = queda menos del 10 %. Es un estudio: ningún método cambia la probabilidad de un partido y nada de esto es una recomendación. El número de simulaciones no es una muestra deportiva real.`, `Fictitious capital of ${f(B0)}, 500 bets per path, real odds between 1.4 and 5.0. Ruin = less than 10% left. A study only: no method changes a match's probability and none of this is a recommendation. The number of simulations is not a real sports sample.`)}</p>
      <details class="bkc-met"><summary>${Lg('¿Qué hace cada método? (11)', 'What does each method do? (11)')}</summary><dl>${ESTR().map(([k, t]) => `<dt>${esc(t)}</dt><dd>${esc(DESC()[k] || '')}</dd>`).join('')}</dl></details>
      <form class="bk-f" data-bkcform="sim">
        <fieldset class="bkc-escs bk-ancho"><legend>${Lg('1. Elegí en qué situación simular. No es cómo apostar: es qué tan bueno es el precio que conseguís.', '1. Pick the situation to simulate. It is not how to bet: it is how good the price you get is.')}</legend>${ESCS().map(([k, t, d]) => `<label class="bkc-esc"><input type="radio" name="esc" value="${k}" ${cfg.esc === k ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</fieldset>
        <label>${Lg('Simulaciones', 'Simulations')}<select name="n">${[100, 500, 1000, 10000].map((n) => `<option ${cfg.n === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>${Lg('Semilla', 'Seed')}<input type="number" name="seed" value="${cfg.seed}" step="1"></label>
        <div class="fila-btn bk-ancho"><button class="btn pri" type="submit" data-bkcsimgo="1">${R ? Lg('Simular de nuevo', 'Simulate again') : Lg('Simular', 'Simulate')}</button></div></form>
      ${R ? (() => { const S0 = ESTR().map(([k, t]) => [t, R[k].quiebra]).sort((a, b) => a[1] - b[1]), peor = S0[S0.length - 1], mejor = S0[0], e = ESCS().find((x) => x[0] === R._cfg.esc);
        return `<p class="bkc-lect">${Lg(`<b>En palabras simples</b> (${esc(e ? e[1] : R._cfg.esc)}): con <b>${esc(peor[0])}</b>, ${nf(Math.round(100 * peor[1]))} de cada 100 personas ficticias se quedaron casi sin capital. Con <b>${esc(mejor[0])}</b>, ${nf(Math.round(100 * mejor[1]))} de cada 100. El método no cambia cuánto se gana o se pierde en promedio (mirá la columna ROI): cambia cuánto riesgo de quebrar corrés.`, `<b>In plain words</b> (${esc(e ? e[1] : R._cfg.esc)}): with <b>${esc(peor[0])}</b>, ${nf(Math.round(100 * peor[1]))} of every 100 fictitious people were left almost broke. With <b>${esc(mejor[0])}</b>, ${nf(Math.round(100 * mejor[1]))} of every 100. The method does not change the average result (see ROI): it changes how much risk of ruin you take.`)}</p>`; })() : ''}
      ${R ? `<p class="nota">${Lg(`Escenario ${esc(R._cfg.esc)} · ${nf(R._cfg.n)} simulaciones · semilla ${R._cfg.seed}. Misma semilla, mismo resultado.`, `Scenario ${esc(R._cfg.esc)} · ${nf(R._cfg.n)} simulations · seed ${R._cfg.seed}. Same seed, same result.`)}</p>
      <div class="scroll"><table class="t"><thead><tr><th>${Lg('Método', 'Method')}</th><th>${Lg('Tipo', 'Type')}</th><th>${Lg('Quiebra', 'Ruin')}</th><th>${Lg('Toca −50 %', 'Hits −50%')}</th><th>${Lg('Mediana final', 'Median final')}</th><th>${Lg('Peor 5 % / mejor 5 %', 'Worst 5% / best 5%')}</th><th>${Lg('Termina ganando', 'Ends up')}</th><th>${Lg('Caída mediana', 'Median drawdown')}</th><th>ROI</th><th>${Lg('Apuesta máx. (p95)', 'Max bet (p95)')}</th><th>${Lg('Racha perdida (mediana)', 'Losing streak (median)')}</th></tr></thead><tbody>
        ${ESTR().map(([k]) => { const x = R[k]; return `<tr${x.quiebra > 0.2 ? ' class="bkc-mal"' : ''}><td>${esc(E[k][1])}</td><td>${TIP[E[k][2]]}</td><td><b>${pc(x.quiebra, 1)}</b></td><td>${pc(x.toca50)}</td><td>${f(x.mediana)}</td><td>${f(x.p5)} / ${f(x.p95)}</td><td>${pc(x.gana)}</td><td>${pc(x.caida)}</td><td>${pc(x.roi, 1)}</td><td>${pc(x.maxp95)}</td><td>${nf(x.racha)}</td></tr>`; }).join('')}
        <tr><td>Kelly ¼</td><td>${TIP.prop}</td><td colspan="9">${Lg('Bloqueado para uso real: solo sirve si el modelo le gana al mercado fuera de muestra, y hoy no le gana (Brier 0,658 contra 0,657). KEF lo estudia acá con error de estimación.', 'Locked for real use: it only works if the model beats the market out of sample, and today it does not (Brier 0.658 vs 0.657). KEF studies it here with estimation error.')}</td></tr></tbody></table></div>
        <p class="nota">${Lg('El ROI queda casi igual en todos: el método de importes no cambia el resultado esperado, cambia el riesgo. Los que suben tras perder dan muchas ganancias chicas y de vez en cuando una pérdida que borra todo.', 'ROI is almost the same for all: the staking method does not change the expected result, it changes the risk. Methods that raise stakes after a loss give many small wins and now and then a loss that wipes everything.')}</p>` : ''}</section>`;
  }

  function seccionPausa(b) {
    return `<section class="pan bkc"><h3>${Lg('Pausa', 'Break')}</h3><div class="fila-btn">
      <button class="btn" data-bkcpausa="1">${Lg('24 horas', '24 hours')}</button><button class="btn" data-bkcpausa="7">${Lg('7 días', '7 days')}</button><button class="btn" data-bkcpausa="30">${Lg('30 días', '30 days')}</button></div>
      <p class="nota">${Lg('Durante la pausa ves tu historial pero no podés cargar registros nuevos. Las funciones de análisis siguen disponibles. Cuando exista el Registro Nacional de Autoexclusión previsto por la ley, lo enlazamos acá.', 'During a break you can see your history but cannot add new records. Analysis features stay available. When the national self-exclusion register provided by law exists, we will link it here.')}</p></section>`;
  }

  Object.assign(AD.bancaControl, {seccionPlan, seccionSim, seccionPausa, alertas});
  const prevB = V.banca;
  V.banca = (...a) => {
    if (!S.cfg.mayor18) return `<h1>${Lg('Mi banca', 'My bankroll')}</h1><section class="pan"><p>${Lg('Esta sección registra apuestas. Es solo para mayores de 18 años.', 'This section records bets. It is for people aged 18 or over only.')}</p><div class="fila-btn"><button class="btn pri" data-bkc18="1">${Lg('Confirmo que tengo 18 años o más', 'I confirm I am 18 or older')}</button><a class="btn" href="#analisis">${Lg('Volver', 'Back')}</a></div></section>`;
    const b = BK.leer(), M = BK.metricas(b), E = estado(b, M), A = alertas(b, E);
    let h = prevB(...a);
    h = h.replace('<!--bk-alertas-->', A.map((x) => `<div class="bk-alerta">${esc(x)}</div>`).join(''));
    h = h.replace('<!--bk-ctl-->', seccionDeterioro(b, M));   /* plan, pausa y simulador van en las pestañas de plan.js */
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
    if (f.dataset.bkcform === 'sim') {
      const u = st(), cfg = u.simCfg = {n: [100, 500, 1000, 10000].includes(Number(d.n)) ? Number(d.n) : 1000, esc: ESC[d.esc] != null ? d.esc : 'S1', seed: Math.abs(Math.round(n(d.seed))) || 20261207};
      const btn = f.querySelector('button'); if (btn) { btn.disabled = true; btn.textContent = Lg('Simulando…', 'Simulating…'); }
      setTimeout(() => { u.sim = Object.assign(simular(b.inicial > 0 ? b.inicial : 1000000, cfg.n, 500, ESC[cfg.esc], cfg.seed), {_cfg: cfg}); AD.rerender(); }, 30);
      return;
    }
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
    const t = e.target.closest && e.target.closest('[data-bkcpausa],[data-bkcpend],[data-bkc18]'); if (!t) return;
    const b = BK.leer(), u = st();
    if (t.dataset.bkc18) { S.cfg.mayor18 = true; try { localStorage.setItem('ad_cfg', JSON.stringify(S.cfg)); } catch (er) { /* sin almacenamiento */ } }
    else if (t.dataset.bkcpend) plan(b).pend = {};
    else if (t.dataset.bkcpausa) b.lim.pausaHasta = sumaDias(Number(t.dataset.bkcpausa));
    BK.guardar(); AD.rerender();
  });
})();
