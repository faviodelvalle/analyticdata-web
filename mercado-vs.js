/* NUESTRO % CONTRA EL MERCADO · pedido de FAVIO del 2026-12-05 (09:31 ART, Chelsea-Liverpool)
   "Quiero que se vea el porcentaje de probabilidad de que se cumpla esa cuota también como opción."
   Para cada mercado muestra nuestra probabilidad al lado de la del mercado SIN margen y mide quién acierta más.
   - Mercado: 1X2 automático (mediana de casas EU de The Odds API, plan gratis). Ambos marcan, más/menos goles y
     doble oportunidad: se cargan a mano las cuotas que se ven (el plan gratis no las trae); quedan en este navegador.
   - Nuestro %: 1X2 del modelo v2; goles con Poisson sobre los goles esperados del v2 (los mismos de la calculadora en vivo).
   - Quién acierta más: Brier del modelo y del mercado con el resultado final, por partido y acumulado (1X2 del
     registro sellado, build/registro_predicciones.py, campos mk/mc).
   Lenguaje neutral: es una comparación de probabilidades, nunca una recomendación. AnalyticData no es una casa de apuestas. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.S || !AD.CP || !AD.TAB || !AD.TAB.general) return;
  const {S} = AD, {nf, nom, ic, fin} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : false);
  const Lg = (es, eng) => (en() ? eng : es);
  const pc = (x) => (x == null ? '—' : nf(100 * x, 0) + '%');

  /* ---------- probabilidades propias ---------- */
  const poi = (k, l) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return Math.exp(-l) * Math.pow(l, k) / f; };
  function propias(p) {
    const m = p && p.m; if (!m) return null;
    const eh = m.eh ?? m.lh, ea = m.ea ?? m.la, e = m.e || [m.p1, m.px, m.p2];
    if (eh == null || ea == null || !e || e[0] == null) return null;
    const pt = (n) => { let s = 0; for (let k = 0; k <= n; k++) s += poi(k, eh + ea); return s; };   // P(total ≤ n)
    const ambos = (1 - Math.exp(-eh)) * (1 - Math.exp(-ea));
    const o = {'1x2': e, dob: [e[0] + e[1], e[1] + e[2], e[0] + e[2]], ambos: [ambos, 1 - ambos]};
    for (const l of [1.5, 2.5, 3.5, 4.5]) o['g' + l] = [1 - pt(Math.floor(l)), pt(Math.floor(l))];
    return {o, eh, ea};
  }

  /* ---------- mercados: [clave, nombre, opciones, suma de probabilidades de las opciones] ---------- */
  const MERC = (p) => [
    ['1x2', Lg('Resultado final', 'Match result'), ['1 · ' + nom(p.l), 'X · ' + Lg('Empate', 'Draw'), '2 · ' + nom(p.v)], 1],
    ['dob', Lg('Doble oportunidad', 'Double chance'), ['1X', 'X2', '12'], 2],
    ['ambos', Lg('Ambos marcan', 'Both teams score'), [Lg('Sí', 'Yes'), 'No'], 1],
    ...[1.5, 2.5, 3.5, 4.5].map((l) => ['g' + l, Lg('Goles', 'Goals') + ' ' + nf(l, 1), [Lg('Más de ', 'Over ') + nf(l, 1), Lg('Menos de ', 'Under ') + nf(l, 1)], 1])
  ];
  /* probabilidad sin margen: 1/cuota normalizada para que las opciones sumen lo que deben (1, o 2 en doble oportunidad) */
  const sinMargen = (c, suma) => { if (!c || c.some((x) => !(x > 1))) return null; const inv = c.map((x) => 1 / x), s = inv.reduce((a, b) => a + b, 0); return {p: inv.map((x) => x / s * suma), mg: s / suma - 1}; };

  const clave = (id) => 'ad_mercado_' + id;
  const leer = (id) => { try { return JSON.parse(localStorage.getItem(clave(id)) || '{}'); } catch (e) { return {}; } };
  const guardar = (id, o) => { try { localStorage.setItem(clave(id), JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } };

  /* resultado de cada opción con el marcador final */
  function ocurrio(k, gl, gv) {
    const r = gl > gv ? 0 : gl === gv ? 1 : 2, t = gl + gv;
    if (k === '1x2') return [r === 0, r === 1, r === 2];
    if (k === 'dob') return [r !== 2, r !== 0, r !== 1];
    if (k === 'ambos') return [gl > 0 && gv > 0, !(gl > 0 && gv > 0)];
    const l = Number(k.slice(1)); return [t > l, t < l];
  }
  /* Brier del mercado (normalizado a 1 en doble oportunidad para que sea comparable) */
  /* E3 de la revisión semanal (8-dic): con pocos partidos, el intervalo del 95 % de la diferencia de Brier dice si ya se puede saber quién acierta más. */
  const muestraMvs = (E) => {
    const d = E && E.dif_ic95;
    if (!E || E.n >= 300) return '';
    const base = Lg(` Muestra chica (${E.n} partidos).`, ` Small sample (${E.n} matches).`);
    if (!d) return base;
    const rg = `${nf(d[0], 3)} ${Lg('y', 'and')} ${nf(d[1], 3)}`;
    return base + (d[0] < 0 && d[1] > 0
      ? Lg(` La diferencia (nuestro − mercado) puede estar entre ${rg} con 95 % de confianza: incluye el 0, así que todavía no se puede decir quién acierta más.`, ` The difference (ours − market) can be between ${rg} with 95% confidence: it includes 0, so we cannot yet tell who is closer.`)
      : Lg(` La diferencia (nuestro − mercado) está entre ${rg} con 95 % de confianza: ${d[1] < 0 ? 'por ahora acierta más AnalyticData' : 'por ahora acierta más el mercado'}, con pocos partidos.`, ` The difference (ours − market) is between ${rg} with 95% confidence: ${d[1] < 0 ? 'AnalyticData is closer so far' : 'the market is closer so far'}, on few matches.`));
  };
  const brier = (P, Y, suma) => P.reduce((s, q, i) => s + Math.pow(q / suma - (Y[i] ? 1 : 0) / (suma === 2 ? 2 : 1), 2), 0);

  /* ---------- registro sellado: quién acierta más en 1X2 ---------- */
  let REG = null, pedido = false;
  function registro() {
    if (REG || pedido) return REG; pedido = true;
    fetch('data/registro_modelo.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).then((j) => { REG = j || {}; if (document.querySelector('.mvs')) AD.rerender(); }).catch(() => { REG = {}; });
    return null;
  }

  function panel(p) {
    const N = propias(p); if (!N) return '';
    const M = MERC(p), U = leer(p.id), auto = p.o && p.o.pre && p.o.pre.h ? [p.o.pre.h, p.o.pre.d, p.o.pre.a] : null;
    const termino = fin(p) && p.gl != null, empezo = termino || (p.f && new Date(p.f) <= new Date());
    let bm = 0, bk = 0, nmk = 0;
    const filas = M.map(([k, t, ops, suma]) => {
      const manual = U[k] && U[k].c, c = k === '1x2' && auto && !manual ? auto : manual, mk = sinMargen(c, suma), nos = N.o[k];
      const Y = termino ? ocurrio(k, p.gl, p.gv) : null;
      if (Y && mk) { bm += brier(nos, Y, suma); bk += brier(mk.p, Y, suma); nmk++; }
      const fuente = !c ? '' : k === '1x2' && auto && !manual ? Lg(`The Odds API, mediana de ${p.o.pre.n} casas`, `The Odds API, median of ${p.o.pre.n} books`) : Lg('cargada a mano', 'entered by hand') + (U[k].h ? ' · ' + new Date(U[k].h).toLocaleString(en() ? 'en-GB' : 'es-AR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false}) : '');
      return `<tbody class="mvs-g"><tr class="mvs-t"><th colspan="4">${t}${mk ? ` <small>${Lg('margen', 'margin')} ${nf(100 * mk.mg, 1)}% · ${fuente}</small>` : ''}</th></tr>
        ${ops.map((o, i) => `<tr><td>${o}${Y ? (Y[i] ? ` <span class="tag mvs-si">${Lg('ocurrió', 'happened')}</span>` : '') : ''}</td>
          <td><b>${pc(nos[i])}</b></td>
          <td>${mk ? pc(mk.p[i]) : '<span class="neu">—</span>'}</td>
          <td><input type="number" inputmode="decimal" min="1.01" step="0.01" data-mvs="${k}" data-i="${i}" value="${c ? c[i] : ''}" placeholder="${Lg('cuota', 'odds')}" aria-label="${Lg('Cuota de', 'Odds for')} ${o}"></td></tr>`).join('')}
        ${mk ? `<tr class="mvs-d"><td colspan="4">${Lg('Diferencia', 'Difference')}: ${ops.map((o, i) => `${o.split(' · ')[0]} ${(nos[i] - mk.p[i] >= 0 ? '+' : '−') + nf(Math.abs(100 * (nos[i] - mk.p[i])), 0)}`).join(' · ')} ${Lg('puntos (nuestro − mercado)', 'points (ours − market)')}</td></tr>` : ''}</tbody>`;
    }).join('');
    const R = registro(), E = R && R.evaluacion && R.evaluacion.mercado;
    return `<section class="pan mvs" data-mvsid="${p.id}"><h3>${ic('scale', 16)} ${Lg('Nuestro % contra el mercado', 'Our % vs the market')} <span class="tag">${Lg('comparación', 'comparison')}</span></h3>
      <p class="nota">${Lg('Para cada opción: nuestra probabilidad y la del mercado sin margen. Escribí la cuota que ves y aparece qué probabilidad le asigna el mercado. Es una comparación de probabilidades, no una recomendación.', 'For each option: our probability and the market\'s without margin. Type the odds you see to get the probability the market assigns. It is a comparison of probabilities, not a recommendation.')}</p>
      ${empezo && !termino ? `<p class="nota"><b>${Lg('El partido ya empezó:', 'The match has started:')}</b> ${Lg('estos son los % previos. Para el minuto a minuto usá la calculadora en vivo de arriba.', 'these are the pre-match %. For minute by minute use the live calculator above.')}</p>` : ''}
      <div class="scroll"><table class="t mvs-tab"><thead><tr><th>${Lg('Opción', 'Option')}</th><th>AnalyticData</th><th>${Lg('Mercado sin margen', 'Market, no margin')}</th><th>${Lg('Cuota', 'Odds')}</th></tr></thead>${filas}</table></div>
      <div class="fila-btn"><button class="btn pri" data-mvscalc="${p.id}">${Lg('Calcular', 'Calculate')}</button>${Object.keys(U).length ? `<button class="btn" data-mvsborrar="${p.id}">${Lg('Borrar cuotas cargadas', 'Clear entered odds')}</button>` : ''}</div>
      ${termino && nmk ? `<p><b>${Lg('¿Quién acertó más en este partido?', 'Who was closer in this match?')}</b> ${Lg('Brier promedio en', 'Average Brier over')} ${nmk} ${Lg('mercados', 'markets')}: AnalyticData ${nf(bm / nmk, 3)} · ${Lg('mercado', 'market')} ${nf(bk / nmk, 3)} (${Lg('más bajo es mejor', 'lower is better')}). ${bm < bk ? Lg('Acertó más AnalyticData.', 'AnalyticData was closer.') : bm > bk ? Lg('Acertó más el mercado.', 'The market was closer.') : Lg('Empate.', 'Tie.')}</p>` : ''}
      <p class="nota">${E ? Lg(`Acumulado 1X2 del registro sellado, ${E.n} partidos con cuota antes del inicio: Brier AnalyticData ${nf(E.brier_modelo, 3)} · mercado ${nf(E.brier_mercado, 3)}.`, `Sealed log 1X2, ${E.n} matches with pre-match odds: Brier AnalyticData ${nf(E.brier_modelo, 3)} · market ${nf(E.brier_mercado, 3)}.`) + muestraMvs(E) : Lg('Acumulado 1X2: el registro sellado guarda la cuota del mercado junto a cada predicción desde el 5-dic; la comparación aparece cuando terminen esos partidos.', 'Cumulative 1X2: the sealed log stores the market odds with each prediction since 5 Dec; the comparison appears once those matches finish.')}</p>
      <details class="mvs-x"><summary>${Lg('¿De dónde sale una cuota y cómo se pasa a probabilidad?', 'Where do odds come from and how do they become a probability?')}</summary>
        <p class="nota">${Lg(`La casa estima una probabilidad con un modelo parecido al nuestro (fuerza de cada equipo, forma, localía, bajas) y la ajusta por cómo apuesta la gente. Después le suma su margen: por eso las probabilidades implícitas suman más de 100 %. La cuota es 1 / probabilidad con margen. Para volver a la probabilidad: 1 / cuota, y se divide por la suma de todas las opciones para sacar el margen. Ejemplo de hoy: ambos marcan "sí" 1,47 y "no" 2,57 → 68 % + 39 % = 107 % (margen de 7 %) → sin margen, 64 % y 36 %. Nuestro modelo da ${pc(N.o.ambos[0])} al "sí".`, `The bookmaker estimates a probability with a model like ours (team strength, form, home advantage, absences) and adjusts it for how people bet. Then it adds its margin, which is why implied probabilities add up to more than 100%. Odds are 1 / probability with margin. To get back the probability: 1 / odds, divided by the sum of all options to remove the margin. Today's example: both teams score "yes" 1.47 and "no" 2.57 → 68% + 39% = 107% (7% margin) → without margin, 64% and 36%. Our model gives ${pc(N.o.ambos[0])} to "yes".`)}</p>
        <p class="nota">${Lg(`Mercados de jugador (por ejemplo, "remata al arco al menos una vez"): se parte del promedio del jugador por 90 minutos en sus últimos partidos, ajustado por el rival y los minutos que se espera que juegue, y se usa una distribución de Poisson: P(al menos 1) = 1 − e^(−promedio × minutos / 90). Un jugador con 1,2 remates al arco por 90 que juega 80 minutos: 1 − e^(−1,07) = 66 %. Lo sumamos cuando tengamos estadísticas por jugador (la fuente está suspendida).`, `Player markets (for example, "at least one shot on target"): start from the player's average per 90 minutes over recent matches, adjusted for the opponent and expected minutes, and use a Poisson distribution: P(at least 1) = 1 − e^(−average × minutes / 90). A player with 1.2 shots on target per 90 who plays 80 minutes: 1 − e^(−1.07) = 66%. We will add it when we have per-player stats (the source is suspended).`)}</p>
        <p class="nota">${Lg(`Nuestro %: 1X2 del modelo v2 (Elo, forma, localía); goles con Poisson sobre sus goles esperados (${nf(N.eh, 2)} y ${nf(N.ea, 2)}). Cuota automática solo en 1X2 (The Odds API, plan gratis); las demás se cargan a mano y quedan en este navegador.`, `Our %: v2 model 1X2 (Elo, form, home advantage); goals with Poisson on its expected goals (${nf(N.eh, 2)} and ${nf(N.ea, 2)}). Automatic odds only for 1X2 (The Odds API, free plan); others are entered by hand and stay in this browser.`)}</p>
      </details></section>`;
  }

  /* va después de la calculadora en vivo (envivo.js) si está, si no al principio */
  const prevG = AD.TAB.general;
  AD.TAB.general = function (p) {
    const s = prevG(p), mio = panel(p);
    if (!mio) return s;
    if (s.startsWith('<section class="pan ev"')) { const j = s.indexOf('</section>') + 10; return s.slice(0, j) + mio + s.slice(j); }
    return mio + s;
  };

  document.addEventListener('click', (e) => {
    const c = e.target.closest && e.target.closest('[data-mvscalc],[data-mvsborrar]'); if (!c) return;
    const id = Number(c.dataset.mvscalc || c.dataset.mvsborrar);
    if (c.dataset.mvsborrar) { guardar(id, {}); AD.rerender(); return; }
    const sec = c.closest('[data-mvsid]'), U = {}, h = new Date().toISOString();
    sec.querySelectorAll('[data-mvs]').forEach((el) => { const k = el.dataset.mvs, v = parseFloat(String(el.value).replace(',', '.')); (U[k] = U[k] || {c: []}).c[+el.dataset.i] = v > 1 ? Math.round(v * 100) / 100 : null; });
    const p = S.byId.get(id), auto = p && p.o && p.o.pre && p.o.pre.h ? [p.o.pre.h, p.o.pre.d, p.o.pre.a] : null;
    for (const k of Object.keys(U)) {
      const cc = U[k].c;
      if (cc.some((x) => x == null) || (k === '1x2' && auto && cc.every((x, i) => x === auto[i]))) { delete U[k]; continue; }
      U[k].h = (leer(id)[k] && leer(id)[k].c && leer(id)[k].c.join() === cc.join()) ? leer(id)[k].h : h;
    }
    guardar(id, U); AD.rerender();
  });
  if (AD.analytics) AD.analytics = Object.freeze(Object.assign({}, AD.analytics, {contraMercado: (id) => { const p = S.byId.get(Number(id)), N = propias(p); return N ? {disponible: true, nuestro: N.o, mercado1x2: p.o && p.o.pre ? sinMargen([p.o.pre.h, p.o.pre.d, p.o.pre.a], 1) : null, tipo: 'Comparación de probabilidades, no recomendación'} : {disponible: false, texto: 'Sin datos'}; }}));
})();
