/* PROBABILIDADES EN VIVO · orden de FAVIO del 2026-12-04 (21:25–21:31)
   "A medida que avanza el partido y aumentan los remates, ¿qué probabilidad hay de que el que pierde empate o gane?"
   Alcance acordado: 1 o 2 partidos destacados por fecha, con OK de FAVIO; registro congelado e informe de acierto.

   Modelo (AD Live v0):
   - Punto de partida: los goles esperados del modelo v2 para cada equipo (ya incluye Elo, forma reciente y localía:
     "cómo llega cada equipo").
   - Tiempo que falta: se juega minuto a minuto hasta el 95' (descuento promedio). Ritmo de gol por tramo de 15',
     por estado del marcador y por expulsiones, medido en 1.940 partidos con el minuto de cada gol
     (Wyscout, 5 ligas 2017/18 + Mundial 2018 + Euro 2016, CC BY 4.0; Pappalardo et al., 2019).
   - Lo que pasa en el partido: el xG (o los remates) de cada equipo hasta el momento corrige su ritmo de gol.
   - Validación en esos 1.940 partidos: Brier igual al de la tabla real a los 45', 60', 70', 80' y 85'.
   - 2026-12-05: ambos marcan, más de 2,5 y marcadores más probables desde la misma cadena; validados en Wyscout
     (Brier 45'-80' igual a la tabla real: ambos 0,183/0,141/0,109/0,065; más de 2,5 0,171/0,133/0,111/0,077).
   Son probabilidades del modelo, nunca cuotas. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.S || !AD.CP) return;
  const {S} = AD, {nf, nom, ic, fin} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);

  /* parámetros medidos en Wyscout (build: scratch wy5/py/calib.py) */
  const P = {
    tramo: [0.779, 0.970, 0.897, 1.161, 1.097, 1.072],      // 0-15, 15-30, 30-45, 45-60, 60-75, 75-fin
    estado: {'-2': 0.774, '-1': 0.924, '0': 0.999, '1': 1.014, '2': 1.354},
    roja: {mas: 1.698, menos: 0.720},                        // con un jugador más / uno menos
    fin: 95, xgPorMin: 0.0142, remPorMin: 0.130,
    wXg: 0.5, wRem: 0.5, k: 0.6
  };

  function dist(t, gl, gv, rl, rv, a, b) {
    let D = new Map([[gl + ':' + gv, 1]]), m = t, pl = 0, pv = 0; const fin = Math.max(P.fin, t + 1);
    const rj = (own, opp) => (opp > own ? P.roja.mas : own > opp ? P.roja.menos : 1);
    while (m < fin - 1e-9) {
      const dt = Math.min(1, fin - m), tr = P.tramo[Math.min(5, Math.floor(m / 15))], Q = new Map();
      for (const [k, p] of D) {
        const [x, y] = k.split(':').map(Number), d = Math.max(-2, Math.min(2, x - y));
        const lh = a * tr * P.estado[d] * rj(rl, rv) * dt, la = b * tr * P.estado[-d] * rj(rv, rl) * dt;
        if (x === gl && y === gv) { pl += p * lh; pv += p * la; }   // primer gol desde ahora
        for (const [kk, q] of [[(x + 1) + ':' + y, lh], [x + ':' + (y + 1), la], [k, 1 - lh - la]]) Q.set(kk, (Q.get(kk) || 0) + p * q);
      }
      D = Q; m += dt;
    }
    let w = 0, e = 0, am = 0, o25 = 0; for (const [k, p] of D) { const [x, y] = k.split(':').map(Number); if (x > y) w += p; else if (x === y) e += p; if (x > 0 && y > 0) am += p; if (x + y > 2) o25 += p; }
    const top = [...D].sort((u, v) => v[1] - u[1]).slice(0, 3).map(([k, p]) => [k.replace(':', '-'), p]);
    return {p: [w, e, 1 - w - e], proximo: [pl, pv, Math.max(0, 1 - pl - pv)], ambos: am, mas25: o25, top};
  }

  /* estado: {minuto, marcador:[l,v], xg:[l,v]?, remates:[l,v]?, rojas:[l,v]?}; pre: {eh, ea} goles esperados por 90 */
  function calcular(pre, est) {
    const t = Math.max(0, Math.min(120, Number(est.minuto) || 0)), [gl, gv] = (est.marcador || [0, 0]).map(Number), [rl, rv] = (est.rojas || [0, 0]).map(Number);
    let a = pre.eh / 90, b = pre.ea / 90; const ajuste = (r, v, porMin, w) => (v == null || isNaN(v) || t < 5 ? 1 : Math.pow((v + P.k * porMin / 0.0142) / (r * t * (porMin / 0.0142) + P.k * porMin / 0.0142), w));
    const usa = est.xg && est.xg[0] != null && est.xg[0] !== '' ? 'xg' : est.remates && est.remates[0] != null && est.remates[0] !== '' ? 'remates' : null;
    const mod = (wf) => {
      if (!usa) return [a, b];
      const v = usa === 'xg' ? est.xg.map(Number) : est.remates.map(Number), pm = usa === 'xg' ? P.xgPorMin : P.remPorMin, w = (usa === 'xg' ? P.wXg : P.wRem) * wf;
      return [a * ajuste(a, v[0], pm, w), b * ajuste(b, v[1], pm, w)];
    };
    const [a0, b0] = mod(1), c = dist(t, gl, gv, rl, rv, a0, b0);
    /* rango: el ritmo de cada equipo ±20 % y el peso de lo que pasa en el partido entre la mitad y el doble */
    const R = [];
    for (const wf of [0.5, 1, 2]) for (const f of [0.8, 1, 1.2]) { const [x, y] = mod(wf); R.push(dist(t, gl, gv, rl, rv, x * f, y / f).p); }
    const lo = [0, 1, 2].map((i) => Math.min(...R.map((r) => r[i]))), hi = [0, 1, 2].map((i) => Math.max(...R.map((r) => r[i])));
    return {p: c.p, rango: [lo, hi], proximo_gol: c.proximo, ambos: c.ambos, mas25: c.mas25, top: c.top, usa, ritmo: [a0 * 90, b0 * 90], minuto: t, marcador: [gl, gv]};
  }

  function pre(p) { const m = p && p.m; if (!m) return null; const eh = m.eh ?? m.lh, ea = m.ea ?? m.la; return eh == null || ea == null ? null : {eh, ea}; }

  /* API para Tactical y para el registro */
  const enVivo = (id, est) => {
    const p = S.byId.get(Number(id)), pr = pre(p);
    if (!pr) return {disponible: false, texto: 'Sin datos', motivo: 'El partido no tiene goles esperados del modelo.'};
    const r = calcular(pr, est || {});
    return {disponible: true, partido: p.id, ...r, modelo: 'AD Live v0', tipo: 'Estimación del modelo (validado en 1.940 partidos de Wyscout sin xG; remates validados; el ajuste por xG no está validado todavía)',
      fuente: 'Goles esperados del modelo v2 + ritmos de gol medidos en Wyscout (CC BY 4.0, Pappalardo et al. 2019)', licencia: 'Cálculo propio; Wyscout CC BY 4.0 con atribución'};
  };
  if (AD.analytics) AD.analytics = Object.freeze(Object.assign({}, AD.analytics, {enVivo}));
  AD.enVivoModelo = {calcular, P};

  /* ---------- calculadora en el centro por partido ---------- */
  const clave = (id) => 'ad_vivo_' + id;
  const leer = (id) => { try { return JSON.parse(localStorage.getItem(clave(id)) || '[]'); } catch (e) { return []; } };
  const guardar = (id, L) => { try { localStorage.setItem(clave(id), JSON.stringify(L.slice(-120))); } catch (e) { /* sin almacenamiento */ } };
  const pc = (x) => nf(100 * x, 0) + '%';

  function grafico(L, p) {
    if (L.length < 2) return `<p class="nota">${Lg('Registrá al menos dos momentos para ver cómo cambian las probabilidades.', 'Log at least two moments to see how the probabilities change.')}</p>`;
    const W = 320, H = 140, x = (m) => 28 + (W - 36) * Math.min(1, m / 95), y = (v) => 8 + (H - 26) * (1 - v);
    const lin = (i, c) => `<polyline fill="none" stroke="${c}" stroke-width="2" points="${L.map((s) => `${x(s.minuto).toFixed(1)},${y(s.p[i]).toFixed(1)}`).join(' ')}"/>`;
    const ejes = [0, 0.5, 1].map((v) => `<line x1="28" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(148,163,184,.25)"/><text x="2" y="${y(v) + 4}" font-size="10" fill="#94a3b8">${v * 100}%</text>`).join('') +
      [0, 45, 90].map((m) => `<text x="${x(m) - 6}" y="${H - 4}" font-size="10" fill="#94a3b8">${m}'</text>`).join('');
    return `<svg class="ev-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Evolución de las probabilidades', 'Probability over time')}">${ejes}${lin(0, '#22d3ee')}${lin(1, '#94a3b8')}${lin(2, '#a78bfa')}</svg>
      <div class="ev-ley"><span><i style="background:#22d3ee"></i>${nom(p.l)}</span><span><i style="background:#94a3b8"></i>${Lg('Empate', 'Draw')}</span><span><i style="background:#a78bfa"></i>${nom(p.v)}</span></div>`;
  }

  function panel(p) {
    const pr = pre(p); if (!pr) return '';
    const L = leer(p.id), u = L[L.length - 1];
    if (fin(p) && !L.length) return '';
    const v = (k, i) => (u && u.est[k] && u.est[k][i] != null ? u.est[k][i] : '');
    const inp = (k, i, ph) => `<input type="number" inputmode="decimal" min="0" step="${k === 'xg' ? '0.01' : '1'}" data-ev="${k}" data-i="${i}" value="${v(k, i)}" placeholder="${ph}" aria-label="${k} ${i ? nom(p.v) : nom(p.l)}">`;
    const r = u ? u.r : null;
    const perd = r ? (r.marcador[0] > r.marcador[1] ? 2 : r.marcador[0] < r.marcador[1] ? 0 : null) : null;
    return `<section class="pan ev" data-evid="${p.id}"><h3>${ic('play', 16)} ${Lg('En vivo: probabilidades durante el partido', 'Live: probabilities during the match')} <span class="tag">${Lg('estimación', 'estimate')}</span></h3>
      <div class="ev-f">
        <label>${Lg('Minuto', 'Minute')}<input type="number" inputmode="numeric" min="0" max="120" data-ev="minuto" value="${u ? u.est.minuto : ''}" placeholder="82"></label>
        <div class="ev-eq"><b>${nom(p.l)}</b><label>${Lg('Goles', 'Goals')}${inp('marcador', 0, '0')}</label><label>xG${inp('xg', 0, '—')}</label><label>${Lg('Remates', 'Shots')}${inp('remates', 0, '—')}</label><label>${Lg('Rojas', 'Reds')}${inp('rojas', 0, '0')}</label></div>
        <div class="ev-eq"><b>${nom(p.v)}</b><label>${Lg('Goles', 'Goals')}${inp('marcador', 1, '0')}</label><label>xG${inp('xg', 1, '—')}</label><label>${Lg('Remates', 'Shots')}${inp('remates', 1, '—')}</label><label>${Lg('Rojas', 'Reds')}${inp('rojas', 1, '0')}</label></div>
      </div>
      <div class="fila-btn"><button class="btn pri" data-evcalc="${p.id}">${Lg('Calcular y registrar este momento', 'Calculate and log this moment')}</button>${L.length ? `<button class="btn" data-evborrar="${p.id}">${Lg('Empezar de nuevo', 'Start over')}</button>` : ''}</div>
      ${r ? `<div class="cp-3 ev-res">${r.p.map((x, i) => `<div class="cp-c ${['l', 'x', 'v'][i]}"><b>${pc(x)}</b><span class="tr"><i style="width:${(100 * x).toFixed(1)}%"></i></span><small>${['1 · ' + nom(p.l), 'X · ' + Lg('Empate', 'Draw'), '2 · ' + nom(p.v)][i]}</small><small class="ev-rg">${Lg('rango', 'range')} ${pc(r.rango[0][i])}–${pc(r.rango[1][i])}</small></div>`).join('')}</div>
        ${perd != null ? `<p><b>${Lg(`${perd === 2 ? nom(p.v) : nom(p.l)} va perdiendo:`, `${perd === 2 ? nom(p.v) : nom(p.l)} are behind:`)}</b> ${Lg('empata', 'draw')} ${pc(r.p[1])} · ${Lg('lo da vuelta', 'comeback win')} ${pc(r.p[perd])} · ${Lg('empata o gana', 'draw or win')} ${pc(r.p[1] + r.p[perd])}</p>` : ''}
        ${r.top ? `<p class="nota ev-cj"><b>${Lg('Al final del partido', 'At full time')}</b> <span class="tag">${Lg('estimación', 'estimate')}</span> ${Lg('Ambos marcan', 'Both teams score')} ${pc(r.ambos)} · ${Lg('Más de 2,5 goles', 'Over 2.5 goals')} ${pc(r.mas25)} · ${Lg('Marcadores más probables', 'Most likely scores')}: ${r.top.map(([k, q]) => `${k} (${pc(q)})`).join(', ')}. ${Lg('Validado en los 1.940 partidos de Wyscout: del 45\' al 80\' acierta igual que la tabla real (desvío máximo de 5 puntos).', 'Validated on the 1,940 Wyscout matches: from 45\' to 80\' it matches the real table (maximum deviation 5 points).')}</p>` : ''}
        <p class="nota">${Lg('Próximo gol', 'Next goal')}: ${nom(p.l)} ${pc(r.proximo_gol[0])} · ${nom(p.v)} ${pc(r.proximo_gol[1])} · ${Lg('ninguno', 'none')} ${pc(r.proximo_gol[2])}. ${Lg(`Ritmo de gol que usa el modelo ahora (por 90'): ${nf(r.ritmo[0], 2)} y ${nf(r.ritmo[1], 2)}${r.usa ? `, corregido por ${r.usa === 'xg' ? 'el xG' : 'los remates'} del partido` : ''}.`, `Scoring rate the model now uses (per 90): ${nf(r.ritmo[0], 2)} and ${nf(r.ritmo[1], 2)}${r.usa ? `, adjusted for the match ${r.usa === 'xg' ? 'xG' : 'shots'}` : ''}.`)}</p>` : `<p class="nota">${Lg('Cargá el minuto y el marcador; el xG y los remates son opcionales y mejoran la estimación.', 'Enter the minute and score; xG and shots are optional and refine the estimate.')}</p>`}
      ${grafico(L, p)}
      <details class="om ev-met"><summary>${Lg('Cómo se calcula este modelo', 'How this model works')}</summary><p class="nota">${Lg('Modelo AD Live v0: parte de los goles esperados del modelo v2 (cómo llega cada equipo: Elo, forma y localía) y juega el tiempo que falta minuto a minuto, con ritmos de gol por tramo, marcador y expulsiones medidos en 1.940 partidos con el minuto de cada gol (Wyscout, CC BY 4.0; Pappalardo et al., 2019). En esos partidos acertó igual que la tabla real a los 45, 60, 70, 80 y 85 minutos. Sumar los remates del partido mejoró el acierto en esos mismos partidos en todos los minutos medidos (30 a 80); el ajuste por xG usa el mismo peso pero todavía no está validado, porque esos datos no traen xG. Los momentos registrados quedan solo en este navegador.', 'AD Live v0 model: starts from the v2 expected goals (how each team arrives: Elo, form and home advantage) and plays the remaining time minute by minute, with scoring rates by period, score and red cards measured on 1,940 matches with goal minutes (Wyscout, CC BY 4.0; Pappalardo et al., 2019). On those matches it matched the real table at 45, 60, 70, 80 and 85 minutes. Adding the match shots improved accuracy on those matches at every minute tested (30 to 80); the xG adjustment uses the same weight but is not validated yet, since that data has no xG. Logged moments stay in this browser only.')}</p></details></section>`;
  }

  if (AD.TAB && AD.TAB.general) {
    const prevG = AD.TAB.general;
    AD.TAB.general = function (p) { return panel(p) + prevG(p); };
  }

  const leerForm = (sec) => {
    const est = {minuto: null, marcador: [0, 0], xg: [null, null], remates: [null, null], rojas: [0, 0]};
    sec.querySelectorAll('[data-ev]').forEach((el) => { const k = el.dataset.ev, v = el.value === '' ? null : Number(el.value); if (k === 'minuto') est.minuto = v; else est[k][+el.dataset.i] = v; });
    est.marcador = est.marcador.map((x) => x || 0); est.rojas = est.rojas.map((x) => x || 0);
    if (est.xg.some((x) => x == null)) est.xg = null; if (est.remates.some((x) => x == null)) est.remates = null;
    return est;
  };
  document.addEventListener('click', (e) => {
    const c = e.target.closest && e.target.closest('[data-evcalc],[data-evborrar]'); if (!c) return;
    const id = Number(c.dataset.evcalc || c.dataset.evborrar);
    if (c.dataset.evborrar) { guardar(id, []); AD.rerender(); return; }
    const sec = c.closest('[data-evid]'), est = leerForm(sec), p = S.byId.get(id), pr = pre(p);
    if (est.minuto == null || !pr) return;
    const r = calcular(pr, est), L = leer(id).filter((s) => s.minuto !== r.minuto);
    L.push({minuto: r.minuto, p: r.p, est, r, h: new Date().toISOString()}); L.sort((a, b) => a.minuto - b.minuto); guardar(id, L); AD.rerender();
  });
})();
