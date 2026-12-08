/* AD CAPITAL INTELLIGENCE · orden maestra complementaria V2.0 de FAVIO (8-dic-2026), puntos 7, 8 y 9.
   docs/ordenes/ORDEN_MULTI_EVENT_CAPITAL_PERFORMANCE_V2_2026-12-08.md
   - Mi banca: resultados por período (hoy, semana, quincena, mes, trimestre, semestre, año, personalizado). Cada período se mide contra
     su capital al inicio y los aportes NO cuentan como ganancia. ROI, variación, caída máxima del período y objetivos de ROI solo para medir.
   - Laboratorio (virtual): simulador educativo de crecimiento del capital (5 a 100 %, 7 a 365 días) con Monte Carlo y exposición constante.
     No sugiere importes, no promete resultados y no tiene progresiones para recuperar pérdidas (regla de la orden AD Capital Management). */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.V || !AD.S || !AD.CP || !AD.banca || !AD.bancaControl) return;
  const {V, S, esc} = AD, {nf} = AD.CP, BK = AD.banca, BC = AD.bancaControl;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const pcs = (x) => (x == null || !Number.isFinite(x) ? '—' : `${x < 0 ? '−' : x > 0 ? '+' : ''}${nf(Math.abs(100 * x), 1)}%`);

  /* ---------- períodos ---------- */
  function periodos(b) {
    const h = new Date(), y = h.getFullYear(), m = h.getMonth(), d = h.getDate(), hoy = iso(h);
    const lun = new Date(h); lun.setDate(d - ((h.getDay() + 6) % 7));
    const P = [['dia', Lg('Hoy', 'Today'), hoy], ['semana', Lg('Semana', 'Week'), iso(lun)], ['quincena', Lg('Quincena', 'Fortnight'), iso(new Date(y, m, d <= 15 ? 1 : 16))],
      ['mes', Lg('Mes', 'Month'), iso(new Date(y, m, 1))], ['trimestre', Lg('Trimestre', 'Quarter'), iso(new Date(y, m - (m % 3), 1))], ['semestre', Lg('Semestre', 'Half-year'), iso(new Date(y, m < 6 ? 0 : 6, 1))],
      ['anio', Lg('Año', 'Year'), iso(new Date(y, 0, 1))]].map(([k, t, a]) => ({k, t, a, z: hoy}));
    const c = b.capPer || {};
    if (c.a && c.z && c.a <= c.z) P.push({k: 'pers', t: Lg('Personalizado', 'Custom'), a: c.a, z: c.z});
    return P;
  }
  function medir(b, a, z) {
    const L = b.reg.filter(BK.liquidado), sg = (mv) => (mv.tipo === 'aporte' ? mv.importe : -mv.importe);
    const capIni = b.inicial + b.mov.filter((mv) => mv.fecha < a).reduce((s, mv) => s + sg(mv), 0) + L.filter((r) => r.fecha < a).reduce((s, r) => s + BK.ganancia(r), 0);
    const M = b.mov.filter((mv) => mv.fecha >= a && mv.fecha <= z), R = L.filter((r) => r.fecha >= a && r.fecha <= z).sort((x, y) => (x.fecha + x.t).localeCompare(y.fecha + y.t));
    const aport = M.filter((mv) => mv.tipo === 'aporte').reduce((s, mv) => s + mv.importe, 0), retir = M.filter((mv) => mv.tipo === 'retiro').reduce((s, mv) => s + mv.importe, 0);
    let acc = 0, pico = 0, dd = 0; for (const r of R) { acc += BK.ganancia(r); pico = Math.max(pico, acc); dd = Math.max(dd, pico - acc); }
    const imp = R.reduce((s, r) => s + r.importe, 0), base = capIni + aport;
    return {capIni, aport, retir, neto: acc, imp, n: R.length, roi: imp ? acc / imp : null, varp: base > 0 ? acc / base : null, dd, ddp: base > 0 ? dd / base : null, capFin: capIni + aport - retir + acc};
  }
  function seccionPeriodos(b) {
    const P = periodos(b).map((p) => ({...p, ...medir(b, p.a, p.z)})), O = b.objRoi || {}, f = (v) => BK.fmtM(v, b), c = b.capPer || {};
    const maxV = Math.max(0.0001, ...P.map((p) => Math.abs(p.varp || 0)));
    const obj = (k) => (O[k] > 0 && ['dia', 'semana', 'mes'].includes(k) ? O[k] / 100 : null);
    const fila = (p) => { const o = obj(p.k), ok = o != null && p.roi != null ? p.roi >= o : null;
      return `<tr><th>${esc(p.t)}<small>${esc(p.a)}${p.a !== p.z ? ` → ${esc(p.z)}` : ''}</small></th><td>${f(p.capIni)}${p.aport || p.retir ? `<small>${p.aport ? `+${f(p.aport)} ${Lg('aporte', 'deposit')}` : ''}${p.retir ? ` −${f(p.retir)} ${Lg('retiro', 'withdrawal')}` : ''}</small>` : ''}</td>
        <td class="${p.neto < 0 ? 'ko' : p.neto > 0 ? 'ok' : ''}">${f(p.neto)}<small>${p.n} ${Lg('reg.', 'rec.')}</small></td><td><span class="cap-v ${p.varp < 0 ? 'ko' : 'ok'}">${pcs(p.varp)}</span><i class="cap-b"><em class="${p.varp < 0 ? 'ko' : 'ok'}" style="width:${Math.round((100 * Math.abs(p.varp || 0)) / maxV)}%"></em></i></td>
        <td>${pcs(p.roi)}${o != null ? `<small class="${ok ? 'ok' : ''}">${Lg('objetivo', 'target')} ${nf(100 * o, 1)}% ${ok == null ? '' : ok ? '✓' : '·'}</small>` : ''}</td><td>${p.dd > 0 ? `−${f(p.dd)}<small>${pcs(-(p.ddp || 0))}</small>` : '—'}</td></tr>`; };
    return `<section class="pan cap-per"><h3>${Lg('Resultados por período', 'Results by period')}</h3>
      <p class="nota">${Lg('Cada período se compara con su capital al inicio. Los aportes y retiros no cuentan como ganancia ni como pérdida. Variación = resultado ÷ (capital al inicio + aportes del período). ROI = resultado ÷ importe liquidado. La probabilidad de acierto es otra cosa: un 70 % de acierto no es un 70 % de rentabilidad.', 'Each period is compared with its starting capital. Deposits and withdrawals are not gains or losses.')}</p>
      <div class="scroll"><table class="t cap-t"><thead><tr><th>${Lg('Período', 'Period')}</th><th>${Lg('Capital al inicio', 'Start capital')}</th><th>${Lg('Resultado', 'Result')}</th><th>${Lg('Variación', 'Change')}</th><th>ROI</th><th>${Lg('Caída máx.', 'Max drawdown')}</th></tr></thead><tbody>${P.map(fila).join('')}</tbody></table></div>
      <form class="cap-f" data-capform="1"><fieldset><legend>${Lg('Período personalizado', 'Custom period')}</legend><label>${Lg('Desde', 'From')} <input type="date" name="a" value="${esc(c.a || '')}"></label><label>${Lg('Hasta', 'To')} <input type="date" name="z" value="${esc(c.z || '')}"></label></fieldset>
        <fieldset><legend>${Lg('Objetivos de ROI (solo para medir)', 'ROI targets (measurement only)')}</legend>${[['dia', Lg('Diario', 'Daily')], ['semana', Lg('Semanal', 'Weekly')], ['mes', Lg('Mensual', 'Monthly')]].map(([k, t]) => `<label>${t} <input type="number" inputmode="decimal" step="0.1" min="0" max="100" name="o_${k}" value="${O[k] > 0 ? O[k] : ''}" placeholder="—"> %</label>`).join('')}</fieldset>
        <button class="btn" type="submit">${Lg('Guardar', 'Save')}</button></form>
      <p class="nota">${Lg('Los objetivos son una referencia para medirte: no cambian tus límites, no sugieren importes y si no se cumplen no hay nada que recuperar. Cumplir tus límites se mide aparte, en Disciplina.', 'Targets are only a reference: they do not change limits, suggest amounts or ask you to recover anything.')}</p></section>`;
  }

  /* ---------- laboratorio: simulador educativo de crecimiento (sin dinero real) ---------- */
  function rng(seed) { let s0 = seed >>> 0; return () => { s0 = (s0 + 0x6D2B79F5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function simCrec(c) {
    const N = 2000, R = rng(20261208), meta = 1 + c.meta / 100, f = c.expo / 100, p = c.p / 100, q = c.cuota, D = c.dias, K = c.reg, fin = [], sendas = [];
    let alcanza = 0, mitad = 0, alcanzaFin = 0;
    for (let i = 0; i < N; i++) {
      let k = 1, toco = false, medio = false; const s0 = [1];
      for (let d = 0; d < D; d++) { for (let j = 0; j < K; j++) { const st = k * f; k += R() < p ? st * (q - 1) : -st; } if (k >= meta) toco = true; if (k <= 0.5) medio = true; s0.push(k); }
      fin.push(k); if (toco) alcanza++; if (medio) mitad++; if (k >= meta) alcanzaFin++; sendas.push(s0);
    }
    const pct = (A, x) => { const B = A.slice().sort((a, b) => a - b); return B[Math.min(B.length - 1, Math.floor(x * B.length))]; };
    const banda = []; for (let d = 0; d <= D; d++) { const col = sendas.map((s0) => s0[d]); banda.push([pct(col, 0.1), pct(col, 0.5), pct(col, 0.9)]); }
    return {alcanza: alcanza / N, alcanzaFin: alcanzaFin / N, mitad: mitad / N, p10: pct(fin, 0.1), p50: pct(fin, 0.5), p90: pct(fin, 0.9), perdio: fin.filter((v) => v < 1).length / N, banda, ev: p * q - 1, N};
  }
  function graf(banda, meta) {
    const W = 400, H = 200, x0 = 40, x1 = W - 10, y0 = 12, y1 = H - 26, n = banda.length - 1, hi = Math.max(meta * 1.05, ...banda.map((z) => z[2])), lo = Math.min(0.4, ...banda.map((z) => z[0]));
    const X = (i) => x0 + ((x1 - x0) * i) / Math.max(1, n), Y = (v) => y1 - ((y1 - y0) * (v - lo)) / (hi - lo);
    const ln = (k) => banda.map((z, i) => `${X(i).toFixed(1)},${Y(z[k]).toFixed(1)}`).join(' ');
    const area = `${banda.map((z, i) => `${X(i).toFixed(1)},${Y(z[2]).toFixed(1)}`).join(' ')} ${banda.slice().reverse().map((z, i) => `${X(n - i).toFixed(1)},${Y(z[0]).toFixed(1)}`).join(' ')}`;
    return `<svg class="cap-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Rango de resultados simulados', 'Range of simulated outcomes')}">
      <line x1="${x0}" x2="${x1}" y1="${Y(1)}" y2="${Y(1)}" stroke="#6f7c96" stroke-dasharray="4 4"/><text x="${x0 - 4}" y="${Y(1) + 4}" font-size="11" fill="#9fb0cc" text-anchor="end">0%</text>
      <line x1="${x0}" x2="${x1}" y1="${Y(meta)}" y2="${Y(meta)}" stroke="#2EE59D" stroke-dasharray="2 4"/><text x="${x0 - 4}" y="${Y(meta) + 4}" font-size="11" fill="#2EE59D" text-anchor="end">+${nf(100 * (meta - 1), 0)}%</text>
      <polygon points="${area}" fill="#00E5FF22"/><polyline points="${ln(1)}" fill="none" stroke="#00E5FF" stroke-width="2.5"/>
      <text x="${x0}" y="${H - 6}" font-size="11" fill="#8aa0c2">${Lg('día 0', 'day 0')}</text><text x="${x1}" y="${H - 6}" font-size="11" fill="#8aa0c2" text-anchor="end">${Lg(`día ${n}`, `day ${n}`)}</text></svg>`;
  }
  function seccionCrec() {
    const c = S.ui.capSim = Object.assign({meta: 100, dias: 30, reg: 3, p: 50, cuota: 1.9, expo: 2}, S.ui.capSim), r = simCrec(c), diaria = Math.pow(1 + c.meta / 100, 1 / c.dias) - 1;
    const chips = (k, V0, suf) => `<div class="cap-ch">${V0.map((v) => `<button type="button" class="ma-chip${c[k] === v ? ' sel' : ''}" data-capsim="${k}:${v}" aria-pressed="${c[k] === v}">${v}${suf}</button>`).join('')}</div>`;
    const num = (k, t, mn, mx, st) => `<label>${t} <input type="number" inputmode="decimal" min="${mn}" max="${mx}" step="${st}" value="${c[k]}" data-capin="${k}"></label>`;
    return `<section class="pan cap-sim"><h3>${Lg('Simulador educativo de crecimiento del capital', 'Educational capital growth simulator')} <span class="tag">${Lg('virtual, sin dinero real', 'virtual, no real money')}</span></h3>
      <p class="nota">${Lg('Sirve para ver qué exige un objetivo de crecimiento y cuánto riesgo trae. No es un plan ni una recomendación: ningún método asegura duplicar el capital, y cambiar el importe no cambia la probabilidad de acertar.', 'Shows what a growth target demands and the risk it brings. Not a plan or a recommendation.')}</p>
      <p class="cap-l">${Lg('Crecimiento buscado', 'Target growth')}</p>${chips('meta', [5, 10, 20, 30, 50, 100], ' %')}
      <p class="cap-l">${Lg('Plazo', 'Horizon')}</p>${chips('dias', [7, 14, 30, 60, 90, 365], Lg(' días', ' days'))}
      <div class="cap-in">${num('reg', Lg('Registros por día', 'Records per day'), 1, 10, 1)}${num('p', Lg('Probabilidad real de acierto %', 'True hit probability %'), 1, 99, 1)}${num('cuota', Lg('Cuota', 'Odds'), 1.01, 50, 0.01)}${num('expo', Lg('Exposición fija por registro (% del capital)', 'Fixed exposure per record (% of capital)'), 0.5, 20, 0.5)}</div>
      <div class="akg"><div class="ak"><span>${Lg('Crecimiento diario necesario', 'Daily growth needed')}</span><b>${pcs(diaria)}</b><small>${Lg(`todos los días, ${c.dias} días seguidos`, `every day for ${c.dias} days`)}</small></div>
        <div class="ak ${r.ev < 0 ? 'err' : r.ev > 0 ? 'ok' : ''}"><span>${Lg('Valor esperado por registro', 'Expected value per record')}</span><b>${pcs(r.ev)}</b><small>${Lg(`${nf(c.p, 0)} % × ${nf(c.cuota, 2)} − 1`, `${nf(c.p, 0)}% × ${nf(c.cuota, 2)} − 1`)}</small></div>
        <div class="ak"><span>${Lg('Llega al objetivo en algún momento', 'Reaches the target at some point')}</span><b>${pcs(r.alcanza).replace('+', '')}</b><small>${Lg(`al final del plazo: ${pcs(r.alcanzaFin).replace('+', '')}`, `at the end: ${pcs(r.alcanzaFin).replace('+', '')}`)}</small></div>
        <div class="ak err"><span>${Lg('Termina con menos capital', 'Ends with less capital')}</span><b>${pcs(r.perdio).replace('+', '')}</b><small>${Lg(`pierde la mitad o más en algún momento: ${pcs(r.mitad).replace('+', '')}`, `loses half or more at some point: ${pcs(r.mitad).replace('+', '')}`)}</small></div></div>
      ${graf(r.banda, 1 + c.meta / 100)}
      <p class="nota">${Lg(`Línea: resultado del medio (mediana). Zona: 8 de cada 10 simulaciones. Al final: 10 % termina por debajo de ${pcs(r.p10 - 1)}, la mitad en ${pcs(r.p50 - 1)} o menos y 10 % por encima de ${pcs(r.p90 - 1)}. ${r.N} simulaciones con exposición fija (sin progresiones). Con la cuota de una casa (que incluye margen) y sin ventaja real, el valor esperado es negativo y el capital tiende a bajar.`, `Line: median. Band: 8 of 10 simulations. ${r.N} simulations with fixed exposure.`)}</p></section>`;
  }

  /* ---------- enganches ---------- */
  const prev = V.banca;
  V.banca = (arg) => {
    let h = prev(arg);
    try {
      if (!S.cfg.mayor18) return h;
      const tab = arg || 'resumen';
      if (tab === 'resumen' || !['historial', 'disciplina', 'lab', 'riesgo'].includes(tab)) { const i = h.lastIndexOf('</div>'); if (i > 0) h = h.slice(0, i) + seccionPeriodos(BK.leer()) + h.slice(i); }
    } catch (e) { /* si falla, queda la vista original */ }
    return h;
  };
  const prevSim = BC.seccionSim;
  BC.seccionSim = (b) => { let x = ''; try { x = seccionCrec(); } catch (e) { x = ''; } return x + prevSim(b); };

  document.addEventListener('submit', (e) => {
    const f = e.target; if (!f || !f.dataset || f.dataset.capform == null) return; e.preventDefault();
    const b = BK.leer(), d = Object.fromEntries(new FormData(f));
    b.capPer = d.a && d.z && d.a <= d.z ? {a: d.a, z: d.z} : {};
    const o = {}; for (const k of ['dia', 'semana', 'mes']) { const v = Number(String(d['o_' + k] || '').replace(',', '.')); if (v > 0 && v <= 100) o[k] = v; } b.objRoi = o;
    BK.guardar(); AD.rerender();
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-capsim]'); if (!t) return;
    const [k, v] = t.dataset.capsim.split(':'); S.ui.capSim = Object.assign({}, S.ui.capSim, {[k]: Number(v)}); AD.rerender();
  });
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset || el.dataset.capin == null) return;
    const k = el.dataset.capin, v = Number(String(el.value).replace(',', '.')), L = {reg: [1, 10], p: [1, 99], cuota: [1.01, 50], expo: [0.5, 20]}[k];
    if (!L || !Number.isFinite(v)) return; S.ui.capSim = Object.assign({}, S.ui.capSim, {[k]: Math.min(L[1], Math.max(L[0], k === 'reg' ? Math.round(v) : v))}); AD.rerender();
  });
  AD.capital = {periodos, medir, simCrec, VERSION: 'AD Capital Intelligence v1 (2026-12-08)'};
})();
