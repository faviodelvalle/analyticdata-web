/* CENTRO POR PARTIDO · P2 de la orden de corrección de FAVIO (2026-12-04)
   Bocetos de FAVIO:
   1) Cabecera: local a la izquierda, VS en el medio y visitante a la derecha; en cada lado el % de título y cómo llega.
   2) "Resultado (modelo AD)" en %, comparación de 2 modelos y carrusel de "Datos destacados" verificables.
   Todo sale de resultados reales (football-data.org) y de los modelos propios. Cada dato destacado tiene un link
   al partido o a la tabla que lo respalda. Nada de cuotas: solo porcentajes. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.TAB || !AD.CP || !AD.S) return;
  const {TAB, S, fecha} = AD, {nf, comp, fin, ultimosDe, ldj, nom, h2h, ic, simTemporada} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : AD.S.cfg && AD.S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const cuandoR = (iso) => new Date(iso).toLocaleString(en() ? 'en-GB' : 'es-AR', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
  const resOrig = TAB.general;
  const pct = (x) => (x == null ? '—' : x > 0 && x < 0.005 ? '&lt;1%' : x > 0.995 && x < 1 ? '&gt;99%' : nf(100 * x, 0) + '%');
  const ord = (n) => Lg(n + '.º', n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : Math.min(n % 10, 4) % 4] || 'th'));

  /* tabla de la competición con los partidos jugados ANTES de este partido */
  function tablaAntes(p) {
    const T = {};
    for (const q of S.P) {
      if (q.c !== p.c || q.t !== p.t || !fin(q) || q.f >= p.f) continue;
      for (const [id, gf, gc] of [[q.l, q.gl, q.gv], [q.v, q.gv, q.gl]]) {
        const x = T[id] ||= {id, pj: 0, pts: 0, gf: 0, gc: 0};
        x.pj++; x.gf += gf; x.gc += gc; x.pts += gf > gc ? 3 : gf === gc ? 1 : 0;
      }
    }
    const L = Object.values(T).sort((a, b) => b.pts - a.pts || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf);
    L.forEach((x, i) => { x.pos = i + 1; });
    return {n: L.length, de: Object.fromEntries(L.map((x) => [x.id, x]))};
  }

  /* % de campeón: proyección de la temporada (10.000 simulaciones, la misma de la página de la liga) */
  function titulo(p) {
    const C = comp(p.c);
    if (C.tipo !== 'liga' || !C.temporadas || p.t !== Math.max(...C.temporadas) || !simTemporada) return null;
    if (!S._simTit?.[p.c + p.t]) simTemporada(p.c, p.t, S.P.filter((q) => q.c === p.c && q.t === p.t));
    const m = S._simTit?.[p.c + p.t];
    return m ? [m[p.l], m[p.v]] : null;
  }

  function racha(id, hasta) {
    const L = ultimosDe(id, hasta, 40).map((q) => ldj(q, id).r);
    const cuenta = (ok) => { let n = 0; for (const r of L) { if (!ok(r)) break; n++; } return n; };
    return {gana: cuenta((r) => r === 'V'), invicto: cuenta((r) => r !== 'D'), sinGanar: cuenta((r) => r !== 'V'), pierde: cuenta((r) => r === 'D'), n: L.length};
  }

  function llega(id, p, tb) {
    const u5 = ultimosDe(id, p.f, 5), pts5 = u5.reduce((s, q) => { const r = ldj(q, id).r; return s + (r === 'V' ? 3 : r === 'E' ? 1 : 0); }, 0);
    const x = tb.de[id], r = racha(id, p.f), esL = comp(p.c).tipo === 'liga';
    const lin = [];
    if (esL && x) lin.push(Lg(`${ord(x.pos)} con ${x.pts} pts (${x.pj} PJ)`, `${ord(x.pos)} on ${x.pts} pts (${x.pj} played)`));
    if (u5.length) lin.push(Lg(`Últimos ${u5.length}: ${pts5} de ${3 * u5.length} pts`, `Last ${u5.length}: ${pts5} of ${3 * u5.length} pts`));
    if (r.gana >= 2) lin.push(Lg(`${r.gana} victorias seguidas`, `${r.gana} wins in a row`));
    else if (r.invicto >= 3) lin.push(Lg(`${r.invicto} sin perder`, `${r.invicto} unbeaten`));
    else if (r.pierde >= 2) lin.push(Lg(`${r.pierde} derrotas seguidas`, `${r.pierde} defeats in a row`));
    else if (r.sinGanar >= 3) lin.push(Lg(`${r.sinGanar} sin ganar`, `${r.sinGanar} without a win`));
    return lin;
  }

  function franja(p) {
    const tb = tablaAntes(p), T = titulo(p);
    const lado = (id, k, al) => `<div class="cp-lado ${al}">
      ${T ? `<div class="cp-tit"><b>${pct(T[k])}</b><small>${Lg('campeón', 'title')}</small></div>` : ''}
      <ul>${llega(id, p, tb).map((t) => `<li>${t}</li>`).join('') || `<li>${Lg('Sin partidos previos en la base', 'No previous matches in the database')}</li>`}</ul></div>`;
    return `<section class="pan cp-franja" aria-label="${Lg('Cómo llega cada equipo', 'How each team arrives')}">
      <div class="cp-fila">${lado(p.l, 0, 'l')}<div class="cp-mid">${Lg('Cómo llegan', 'Form guide')}</div>${lado(p.v, 1, 'v')}</div>
      <p class="nota">${T ? Lg('% de campeón: proyección de hoy con 10.000 simulaciones del resto de la temporada (ver la página de la liga). ', 'Title %: today\'s projection from 10,000 simulations of the rest of the season (see the league page). ') : ''}${Lg('Posición y puntos con los partidos jugados antes de este. Fuente: football-data.org.', 'Position and points from matches played before this one. Source: football-data.org.')}</p></section>`;
  }

  /* Resultado (modelo AD) y comparación de 2 modelos */
  function resultado(p) {
    const m = p.m;
    if (!m || m.p1 == null) return '';
    const comb = [m.p1, m.px, m.p2], v2 = Array.isArray(m.e) && m.e.length === 3 ? m.e : null;
    const k = comb.indexOf(Math.max(...comb)), etiq = [`${nom(p.l)}`, Lg('Empate', 'Draw'), `${nom(p.v)}`];
    const barras = (P) => `<div class="cp-3">${P.map((v, i) => `<div class="cp-c ${['l', 'x', 'v'][i]}${i === k ? ' max' : ''}"><b>${pct(v)}</b><span class="tr"><i style="width:${(100 * v).toFixed(1)}%"></i></span><small>${['1', 'X', '2'][i]} · ${etiq[i]}</small></div>`).join('')}</div>`;
    const fila = (n, P, nota) => `<tr><th scope="row" style="text-align:left">${n}${nota ? `<small class="sub" style="display:block;margin:0">${nota}</small>` : ''}</th>${P.map((v) => `<td>${pct(v)}</td>`).join('')}</tr>`;
    const dif = v2 ? Math.max(...v2.map((v, i) => Math.abs(v - comb[i]))) : null;
    return `<section class="pan cp-res"><h3>${Lg('Resultado', 'Result')} <small>(${Lg('modelo AD', 'AD model')})</small></h3>
      ${barras(comb)}
      ${v2 ? `<h4 style="margin:12px 0 4px">${Lg('Comparación de 2 modelos', 'Two models compared')}</h4>
      <div class="scroll"><table class="t mini cp-cmp"><thead><tr><th style="text-align:left">${Lg('Modelo', 'Model')}</th><th>1</th><th>X</th><th>2</th></tr></thead><tbody>
        ${fila(Lg('Combinado (principal)', 'Combined (main)'), comb)}
        ${fila(Lg('v2 (en prueba)', 'v2 (testing)'), v2)}
      </tbody></table></div>
      <p class="nota">${Lg('Combinado = 40 % Poisson + 60 % Elo. v2 = Dixon-Coles + Elo + momento, calibrado. ', 'Combined = 40% Poisson + 60% Elo. v2 = Dixon-Coles + Elo + momentum, calibrated. ')}${dif < 0.03 ? Lg('Los dos modelos coinciden (menos de 3 puntos de diferencia).', 'Both models agree (under 3 points apart).') : Lg(`Los modelos difieren hasta ${nf(100 * dif, 0)} puntos.`, `The models differ by up to ${nf(100 * dif, 0)} points.`)}
        ${Lg('En 4.228 partidos de validación, el v2 tuvo un Brier de 0,5955 y el combinado de 0,601 (menos es mejor).', 'On 4,228 validation matches, v2 scored a Brier of 0.5955 and the combined model 0.601 (lower is better).')}
        <a href="#motor">${Lg('Ver el rendimiento del modelo', 'See model performance')} →</a></p>` : ''}
      <p class="nota" id="cp-sim-${p.id}"></p></section>`;
  }

  /* simulacro: si la predicción quedó congelada antes del partido, se muestra con su hora */
  function simulacro(p) {
    const A = window.ADX && window.ADX.analytics;
    if (!A || !A.simulacros) return;
    A.simulacros().then((R) => {
      const el = document.getElementById('cp-sim-' + p.id); if (!el || !R) return;
      const vs = (R.predicciones || []).filter((e) => e.i === p.id);
      if (!vs.length) { el.textContent = ''; return; }
      const u = vs[vs.length - 1], h = new Date(u.r);
      el.innerHTML = `${ic('check', 14)} ${Lg(`Simulacro: predicción v2 congelada antes del partido (${vs.length} ${vs.length === 1 ? 'versión' : 'versiones'}; la última, el ${cuandoR(u.r)}): `, `Dry run: v2 prediction frozen before kick-off (${vs.length} ${vs.length === 1 ? 'version' : 'versions'}; latest ${cuandoR(u.r)}): `)}<b>${u.p.map(pct).join(' · ')}</b>. <a href="#motor">${Lg('Cómo se evalúa', 'How it is scored')}</a>`;
      void h;
    }).catch(() => {});
  }

  /* Datos destacados: solo hechos que se pueden comprobar en la base, cada uno con su link */
  function destacados(p) {
    const D = [], C = comp(p.c);
    for (const id of [p.l, p.v]) {
      const r = racha(id, p.f), u = ultimosDe(id, p.f, 1)[0], ver = u ? `#partido-${u.id}` : null;
      if (r.gana >= 3) D.push([Lg(`${nom(id)} ganó sus últimos ${r.gana} partidos.`, `${nom(id)} won their last ${r.gana} matches.`), ver]);
      else if (r.invicto >= 4) D.push([Lg(`${nom(id)} lleva ${r.invicto} partidos sin perder.`, `${nom(id)} are unbeaten in ${r.invicto}.`), ver]);
      else if (r.sinGanar >= 4) D.push([Lg(`${nom(id)} lleva ${r.sinGanar} partidos sin ganar.`, `${nom(id)} have gone ${r.sinGanar} without a win.`), ver]);
      else if (r.pierde >= 3) D.push([Lg(`${nom(id)} perdió sus últimos ${r.pierde} partidos.`, `${nom(id)} lost their last ${r.pierde} matches.`), ver]);
    }
    const temp = (id, loc) => S.P.filter((q) => fin(q) && q.c === p.c && q.t === p.t && q.f < p.f && (loc ? q.l === id : q.v === id));
    const rec = (L, id) => { let g = 0, e = 0, d = 0; for (const q of L) { const r = ldj(q, id).r; r === 'V' ? g++ : r === 'E' ? e++ : d++; } return [g, e, d]; };
    const Lh = temp(p.l, true), La = temp(p.v, false);
    if (Lh.length >= 3) { const [g, e, d] = rec(Lh, p.l); D.push([Lg(`${nom(p.l)} de local en ${C.n}: ganó ${g}, empató ${e} y perdió ${d}.`, `${nom(p.l)} at home in ${C.n}: won ${g}, drew ${e}, lost ${d}.`), `#competicion-${p.c}`]); }
    if (La.length >= 3) { const [g, e, d] = rec(La, p.v); D.push([Lg(`${nom(p.v)} de visitante en ${C.n}: ganó ${g}, empató ${e} y perdió ${d}.`, `${nom(p.v)} away in ${C.n}: won ${g}, drew ${e}, lost ${d}.`), `#competicion-${p.c}`]); }
    const H = h2h(p).slice(0, 5);
    if (H.length >= 2) {
      const [g, e, d] = rec(H, p.l);
      D.push([Lg(`Últimos ${H.length} cruces: ${nom(p.l)} ganó ${g}, ${e} empates y ${nom(p.v)} ganó ${d}.`, `Last ${H.length} meetings: ${nom(p.l)} won ${g}, ${e} draws, ${nom(p.v)} won ${d}.`), `#partido-${p.id}/h2h`]);
    } else if (H.length === 1) {
      const q = H[0]; D.push([Lg(`Último cruce: ${nom(q.l)} ${q.gl}-${q.gv} ${nom(q.v)} (${fecha(q.f)}).`, `Last meeting: ${nom(q.l)} ${q.gl}-${q.gv} ${nom(q.v)} (${fecha(q.f)}).`), `#partido-${q.id}`]);
    }
    const g10 = [...ultimosDe(p.l, p.f, 10), ...ultimosDe(p.v, p.f, 10)];
    if (g10.length >= 10) { const o = g10.filter((q) => q.gl + q.gv >= 3).length; D.push([Lg(`${o} de ${g10.length} partidos recientes de los dos equipos tuvieron 3 o más goles.`, `${o} of the two teams' last ${g10.length} matches had 3 or more goals.`), `#partido-${p.id}/estadisticas`]); }
    const tb = tablaAntes(p), a = tb.de[p.l], b = tb.de[p.v];
    if (C.tipo === 'liga' && a && b) D.push([Lg(`En la tabla antes del partido: ${nom(p.l)} ${ord(a.pos)} (${a.pts} pts) y ${nom(p.v)} ${ord(b.pos)} (${b.pts} pts).`, `Table before the match: ${nom(p.l)} ${ord(a.pos)} (${a.pts} pts), ${nom(p.v)} ${ord(b.pos)} (${b.pts} pts).`), `#partido-${p.id}/clasificacion`]);
    if (!D.length) return '';
    return `<section class="pan cp-dd"><h3>${ic('star', 16)} ${Lg('Datos destacados', 'Key facts')} <small>(${D.length})</small></h3>
      <div class="cp-car" role="list" tabindex="0" aria-label="${Lg('Datos destacados, deslizá para ver más', 'Key facts, swipe for more')}">${D.map(([t, h], i) => `<div class="cp-it" role="listitem"><span class="cp-n">${i + 1}/${D.length}</span><p>${t}</p>${h ? `<a href="${h}">${Lg('Verificar', 'Verify')} →</a>` : ''}</div>`).join('')}</div>
      <p class="nota">${Lg('Calculado con los resultados reales anteriores a este partido (football-data.org). Cada dato tiene su link para comprobarlo.', 'Computed from real results before this match (football-data.org). Each fact links to its evidence.')}</p></section>`;
  }

  AD.trasCabecera = franja;
  TAB.general = function (p) { setTimeout(() => simulacro(p), 0); return `<div class="cp-top">${resultado(p)}${destacados(p)}</div>` + resOrig(p); };
})();
