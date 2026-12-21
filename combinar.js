/* COMBINAR CONDICIONES · pedido de FAVIO del 2026-12-07 (22:02 UTC)
   "elegir que haya 2 goles, 6 córners, 4 amarillas: qué % tiene cada uno y cuánto da todo junto, en un partido o en varios".

   Modelo (AD Combinar v1):
   - Goles: Poisson con los goles esperados del modelo v2 de cada equipo (los mismos que usa el centro del partido).
   - Córners totales: binomial negativa con el promedio de la liga (r = 81, casi Poisson).
   - Amarillas totales (incluye segunda amarilla): binomial negativa con el promedio de la liga (r = 44), ajustada por la
     diferencia final del marcador: partidos parejos tienen más tarjetas (0 goles de diferencia ×1,087; 1 ×1,064; 2 ×0,935; 3+ ×0,808).
     Por eso el % conjunto NO es la multiplicación: se suma sobre cada marcador posible.
   - Medido en 1.940 partidos de Wyscout (5 ligas 2017/18 + Mundial 2018 + Euro 2016, CC BY 4.0; Pappalardo et al., 2019).
   - Prueba fuera de muestra (40 % final de cada liga, 778 partidos): el % medio coincide con la frecuencia real a ±3 puntos
     en cada condición y a ±1 punto en las combinaciones (p. ej. 2+ goles, 6+ córners, 4+ amarillas: real 35,1 %, modelo 34,4 %).
     Límite: córners y amarillas no distinguen equipos (no hay fuente gratis y con permiso de uso de esos datos por equipo),
     así que en esas dos condiciones el modelo no separa un partido de otro de la misma liga mejor que el promedio.
   - Entre partidos distintos el % sí se multiplica: un partido no influye en el otro.
   Son probabilidades del modelo, nunca cuotas ni consejos. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.S || !AD.CP) return;
  const {S} = AD, {nf, nom, ic, fin} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const VERSION = 'AD Combinar v1.1';

  /* parámetros medidos en Wyscout (scratch wy5/py/cc_val.py) */
  const P = {
    co: {PL: 10.28, PD: 9.81, SA: 10.31, BL1: 9.45, FL1: 9.84}, coG: 9.93, coR: 81,
    am: {PL: 3.16, PD: 5.01, SA: 4.09, BL1: 3.45, FL1: 3.86}, amG: 3.91, amR: 44,
    amM: [1.087, 1.064, 0.935, 0.808]
  };

  const lgam = (x) => { /* Lanczos */
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x);
    x -= 1; let a = c[0]; const t = x + g + 0.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  };
  const nb = (mu, r, K) => { const p = r / (r + mu), o = []; for (let k = 0; k < K; k++) o.push(Math.exp(lgam(k + r) - lgam(r) - lgam(k + 1) + r * Math.log(p) + k * Math.log(1 - p))); return o; };
  /* Poisson por recurrencia: con λ = 0 da P(0) = 1 en lugar de NaN (error E5 del diagnóstico del 19-dic) */
  const pois = (l, K) => { const o = []; let t = Math.exp(-l); for (let k = 0; k < K; k++) { o.push(t); t *= l / (k + 1); } return o; };

  function pre(p) { const m = p && p.m; if (!m) return null; const gE = AD.golesEsperados ? AD.golesEsperados(p) : null; const eh = gE ? gE.eh : m.eh ?? m.lh, ea = gE ? gE.ea : m.ea ?? m.la; const e = m.e || (m.p1 != null ? [m.p1, m.px, m.p2] : null); return eh == null || ea == null ? null : {eh, ea, e}; }

  /* cond: {goles:[tipo,n]?, corners:[tipo,n]?, amarillas:[tipo,n]?}; tipo: 'min' (al menos), 'eq' (exactamente), 'max' (como máximo) */
  const ok = (c, v) => (!c ? true : c[0] === 'min' ? v >= c[1] : c[0] === 'max' ? v <= c[1] : v === c[1]);
  function calcular(pr, liga, cond) {
    const K = 11, ph = pois(pr.eh, K), pa = pois(pr.ea, K);
    const co = nb(P.co[liga] ?? P.coG, P.coR, 41), amb = P.am[liga] ?? P.amG, AM = P.amM.map((f) => nb(amb * f, P.amR, 21));
    let tot = 0; for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) tot += ph[i] * pa[j];
    /* Lab 014 (21-dic): r = q·t/m. Si viene el 1X2 publicado (pr.e), cada marcador se ajusta para que local/empate/visitante
       sumen ese 1X2, igual que la ficha y la boleta. Sin pr.e queda el Poisson de siempre. */
    const cl = (i, j) => (i > j ? 0 : i === j ? 1 : 2), w = [1, 1, 1];
    if (pr.e && pr.e.every((x) => x > 0)) { const mm = [0, 0, 0]; for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) mm[cl(i, j)] += ph[i] * pa[j] / tot; if (mm.every((x) => x > 0)) for (let c = 0; c < 3; c++) w[c] = pr.e[c] / mm[c]; }
    const pc = co.reduce((s, x, k) => s + (ok(cond.corners, k) ? x : 0), 0);
    let pg = 0, pam = 0, pj = 0;
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) {
      const q = ph[i] * pa[j] / tot * w[cl(i, j)], M = AM[Math.min(3, Math.abs(i - j))], qa = M.reduce((s, x, k) => s + (ok(cond.amarillas, k) ? x : 0), 0);
      if (ok(cond.goles, i + j)) { pg += q; pj += q * qa; }
      pam += q * qa;
    }
    return {goles: cond.goles ? pg : null, corners: cond.corners ? pc : null, amarillas: cond.amarillas ? pam : null, juntos: pj * pc, liga_medida: liga in P.co, version: VERSION};
  }
  AD.combinarModelo = {calcular, P, VERSION};

  /* ---------- panel en el centro del partido ---------- */
  const CL = 'ad_combinar';
  const leerL = () => { try { return JSON.parse(localStorage.getItem(CL) || '[]'); } catch (e) { return []; } };
  const guardarL = (L) => { try { localStorage.setItem(CL, JSON.stringify(L.slice(-12))); } catch (e) { /* sin almacenamiento */ } };
  const EST = new Map();   // partido -> condiciones elegidas
  const DEF = {goles: ['min', 2], corners: ['min', 6], amarillas: ['min', 4]};
  /* un solo formato en toda la web (orden 8-dic): % con 1 decimal y cuota teórica 1/p */
  const pc = (x) => (x == null ? 's/d' : `${x > 0 && x < 0.001 ? '<0,1%' : nf(100 * x, 1) + '%'} <small>(${x > 0 ? nf(1 / x, 1 / x >= 100 ? 0 : 2) : '—'})</small>`);
  /* fuente única (83 vs 84 % de "más de 1,5"): si está AD Mi análisis, se usa su grilla de marcadores ajustada al 1X2 del modelo */
  const codJ = {goles: (c) => (c[0] === 'min' ? (c[1] <= 0 ? '' : `T:o:${c[1] - 0.5}`) : c[0] === 'max' ? `T:u:${c[1] + 0.5}` : `T:e:${c[1]}`),
    cc: (c) => (c[0] === 'min' ? (c[1] <= 0 ? '' : `o:${c[1] - 0.5}`) : c[0] === 'max' ? `u:${c[1] + 0.5}` : `e:${c[1]}`)};
  function calc2(p, pr, u) {
    const J = AD.jugada; if (!J || !J.pElec) return calcular(pr, p.c, u);
    const g = u.goles ? codJ.goles(u.goles) : '', co = u.corners ? codJ.cc(u.corners) : '', am = u.amarillas ? codJ.cc(u.amarillas) : '', f = (a, b, c) => J.pElec(p, -1, a, b, c, '');
    const r = {goles: u.goles ? f(g, '', '') : null, corners: u.corners ? f('', co, '') : null, amarillas: u.amarillas ? f('', '', am) : null, juntos: f(g, co, am), liga_medida: p.c in P.co, version: VERSION + ' (fuente: AD Mi análisis)'};
    return r.juntos == null ? calcular(pr, p.c, u) : r;
  }
  const NOMB = {goles: () => Lg('Goles', 'Goals'), corners: () => Lg('Córners', 'Corners'), amarillas: () => Lg('Amarillas', 'Yellow cards')};
  const TIPO = () => [['min', Lg('al menos', 'at least')], ['eq', Lg('exactamente', 'exactly')], ['max', Lg('como máximo', 'at most')]];
  const desc = (k, c) => `${(TIPO().find((t) => t[0] === c[0]) || [])[1]} ${c[1]} ${NOMB[k]().toLowerCase()}`;

  function panel(p) {
    const pr = pre(p); if (!pr || fin(p)) return '';
    const cond = EST.get(p.id) || JSON.parse(JSON.stringify(DEF)); EST.set(p.id, cond);
    const usadas = Object.fromEntries(Object.entries(cond).filter(([k, v]) => v && k[0] !== '_'));
    const r = calc2(p, pr, usadas);
    const fila = (k, max) => {
      const c = cond[k], on = !!c, v = c || DEF[k];
      return `<div class="cb-f"><label class="cb-on"><input type="checkbox" data-cb="${k}" data-cbp="${p.id}" ${on ? 'checked' : ''}> ${NOMB[k]()}</label>
        <select data-cbt="${k}" data-cbp="${p.id}" aria-label="${NOMB[k]()}" ${on ? '' : 'disabled'}>${TIPO().map(([t, l]) => `<option value="${t}" ${v[0] === t ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <input type="number" inputmode="numeric" min="0" max="${max}" step="1" value="${v[1]}" data-cbn="${k}" data-cbp="${p.id}" aria-label="${NOMB[k]()} ${Lg('cantidad', 'number')}" ${on ? '' : 'disabled'}>
        <b class="cb-p">${on ? pc(r[k]) : '—'}</b></div>`;
    };
    const n = Object.keys(usadas).length, L = leerL();
    return `<section class="pan cb" data-cbid="${p.id}"><h3>${ic('target', 16)} ${Lg('Combinar condiciones del partido', 'Combine match conditions')} <span class="tag">${Lg('estimación', 'estimate')}</span></h3>
      <p class="nota">${Lg('Elegí goles, córners y amarillas del partido completo. Ves la probabilidad de cada uno y la de que se cumplan todos juntos.', 'Pick goals, corners and yellow cards for the full match. You see the probability of each and of all of them happening together.')}</p>
      ${fila('goles', 10)}${fila('corners', 30)}${fila('amarillas', 15)}
      ${n ? `<p class="cb-tot"><b>${Lg('Todo junto', 'All together')}: ${pc(r.juntos)}</b>${usadas.goles && usadas.amarillas ? ` <small>${Lg('(no es la multiplicación: el modelo tiene en cuenta que los partidos parejos tienen más tarjetas)', '(not a plain product: the model accounts for close matches having more cards)')}</small>` : ''}</p>
        <div class="fila-btn"><button class="btn" data-cbadd="${p.id}">${Lg('Sumar a mi combinación de partidos', 'Add to my multi-match combination')}</button></div>` : ''}
      ${L.length ? lista(L) : ''}
      <details class="om"><summary>${Lg('Cómo se calcula', 'How it works')}</summary><p class="nota">${Lg(`Modelo ${VERSION}: los goles salen de los goles esperados del modelo v2 de cada equipo. Córners y amarillas salen del promedio de la liga${r.liga_medida ? '' : ' (esta competición no está medida: se usa el promedio general)'}, medido en 1.940 partidos de Wyscout (CC BY 4.0; Pappalardo et al., 2019); las amarillas suben en partidos parejos. En 778 partidos que el modelo no vio, el % medio coincidió con lo que pasó a ±3 puntos en cada condición y a ±1 punto en las combinaciones. Límite: córners y amarillas todavía no distinguen equipos, porque no hay datos gratis y con permiso de uso de cada equipo. Entre partidos distintos el % se multiplica.`, `${VERSION} model: goals come from each team's v2 expected goals. Corners and yellow cards come from the league average${r.liga_medida ? '' : ' (this competition is not measured: the overall average is used)'}, measured on 1,940 Wyscout matches (CC BY 4.0; Pappalardo et al., 2019); yellow cards rise in close matches. On 778 matches the model did not see, the average % matched what happened within ±3 points for each condition and ±1 point for combinations. Limit: corners and cards do not yet tell teams apart, since there is no free, licensed per-team data. Across different matches the % is multiplied.`)}</p></details></section>`;
  }

  function lista(L) {
    const t = L.reduce((s, x) => s * x.p, 1);
    return `<div class="cb-l"><b>${Lg('Mi combinación de partidos', 'My multi-match combination')}</b><ul>${L.map((x, i) => `<li><span>${x.titulo}: ${x.texto}</span> <b>${pc(x.p)}</b> <button class="btn cb-x" data-cbdel="${i}" aria-label="${Lg('Quitar', 'Remove')}">×</button></li>`).join('')}</ul>
      <p class="cb-tot"><b>${Lg('Que se cumpla todo', 'All of it happening')}: ${pc(t)}</b> <small>${Lg(`(${L.length} partido${L.length > 1 ? 's' : ''}; se multiplica porque un partido no influye en otro)`, `(${L.length} match${L.length > 1 ? 'es' : ''}; multiplied since one match does not affect another)`)}</small></p>
      <div class="fila-btn"><button class="btn" data-cbvaciar="1">${Lg('Vaciar', 'Clear')}</button></div></div>`;
  }

  if (AD.TAB && AD.TAB.general) {
    const prevG = AD.TAB.general;
    AD.TAB.general = function (p) { const h = prevG(p), x = panel(p); const i = h.indexOf('<section class="pan ev"'); if (i < 0) return x + h; const j = h.indexOf('</section>', i) + 10; return h.slice(0, j) + x + h.slice(j); };
  }

  const cambiar = (el) => {
    const id = Number(el.dataset.cbp), c = EST.get(id); if (!c) return;
    const k = el.dataset.cb || el.dataset.cbt || el.dataset.cbn;
    if (el.dataset.cb) c[k] = el.checked ? (c['_' + k] || DEF[k]) : (c['_' + k] = c[k], null);
    else if (c[k]) { if (el.dataset.cbt) c[k] = [el.value, c[k][1]]; else { const v = Math.max(0, Math.min(Number(el.max), Math.round(Number(el.value) || 0))); c[k] = [c[k][0], v]; } }
    AD.rerender();
  };
  document.addEventListener('change', (e) => { const el = e.target; if (el && el.closest && el.closest('.cb') && (el.dataset.cb || el.dataset.cbt || el.dataset.cbn)) cambiar(el); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-cbadd],[data-cbdel],[data-cbvaciar]'); if (!b) return;
    let L = leerL();
    if (b.dataset.cbadd) {
      const id = Number(b.dataset.cbadd), p = S.byId.get(id), pr = pre(p), c = EST.get(id); if (!pr || !c) return;
      const u = Object.fromEntries(Object.entries(c).filter(([k, v]) => v && k[0] !== '_')), r = calc2(p, pr, u);
      L = L.filter((x) => x.id !== id);
      L.push({id, titulo: `${nom(p.l)}-${nom(p.v)}`, texto: Object.entries(u).map(([k, v]) => desc(k, v)).join(', '), p: r.juntos, v: VERSION});
    } else if (b.dataset.cbdel) L.splice(Number(b.dataset.cbdel), 1);
    else L = [];
    guardarL(L); AD.rerender();
  });
})();
