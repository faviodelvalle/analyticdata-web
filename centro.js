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
    const comb = [m.p1, m.px, m.p2], alt = Array.isArray(m.pois) && m.pois.length === 3 ? m.pois : null, v2 = alt;
    const nomV = m.mod === 'v2' ? Lg('v2, vigente', 'v2, current') : m.mod === 'comb' ? Lg('combinado, vigente', 'combined, current') : Lg('Poisson, vigente', 'Poisson, current');
    const k = comb.indexOf(Math.max(...comb)), etiq = [`${nom(p.l)}`, Lg('Empate', 'Draw'), `${nom(p.v)}`];
    const barras = (P) => `<div class="cp-3">${P.map((v, i) => `<div class="cp-c ${['l', 'x', 'v'][i]}${i === k ? ' max' : ''}"><b>${pct(v)}</b><span class="tr"><i style="width:${(100 * v).toFixed(1)}%"></i></span><small>${['1', 'X', '2'][i]} · ${etiq[i]}</small></div>`).join('')}</div>`;
    const fila = (n, P) => `<tr><th scope="row" style="text-align:left">${n}</th>${P.map((v) => `<td>${pct(v)}</td>`).join('')}</tr>`;
    const dif = alt ? Math.max(...alt.map((v, i) => Math.abs(v - comb[i]))) : null;
    return `<section class="pan cp-res"><h3>${Lg('Resultado', 'Result')} <small>(${Lg('modelo AD', 'AD model')} · ${nomV})</small></h3>
      ${barras(comb)}
      ${alt ? `<h4 style="margin:12px 0 4px">${Lg('Comparación de 2 modelos', 'Two models compared')}</h4>
      <div class="scroll"><table class="t mini cp-cmp"><thead><tr><th style="text-align:left">${Lg('Modelo', 'Model')}</th><th>1</th><th>X</th><th>2</th></tr></thead><tbody>
        ${fila(nomV, comb)}
        ${fila(Lg('Poisson simple (anterior)', 'Simple Poisson (previous)'), alt)}
      </tbody></table></div>
      <p class="nota">${Lg('v2 = Dixon-Coles + Elo + momento, calibrado. Poisson simple = goles esperados de cada equipo con sus partidos anteriores. ', 'v2 = Dixon-Coles + Elo + momentum, calibrated. Simple Poisson = each team\'s expected goals from earlier matches. ')}${dif < 0.03 ? Lg('Los dos modelos coinciden (menos de 3 puntos de diferencia).', 'Both models agree (under 3 points apart).') : Lg(`Los modelos difieren hasta ${nf(100 * dif, 0)} puntos.`, `The models differ by up to ${nf(100 * dif, 0)} points.`)}
        ${Lg('Compará cómo le fue a cada uno con partidos ya jugados en el', 'Compare how each did on played matches in the')} <a href="#simulador">${Lg('laboratorio del Simulador', 'Simulator lab')}</a>.</p>` : ''}
      <p class="nota" id="cp-sim-${p.id}"></p><div class="fila-btn"><a class="btn" href="#simulador-${p.id}">${ic('target', 16)} ${Lg('Enviar al Simulador', 'Send to the Simulator')}</a></div></section>`;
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

  /* Resultado más probable (referencia de FAVIO, centro Bolonia-Roma): marcadores exactos con los goles esperados del modelo */
  function marcadores(p) {
    const m = p.m; if (!m) return '';
    const gE = window.ADX && window.ADX.golesEsperados ? window.ADX.golesEsperados(p) : null;   /* candidato en sombra solo con ?goles=prueba */
    const a = gE ? gE.eh : m.eh ?? m.lh, b = gE ? gE.ea : m.ea ?? m.la; if (a == null || b == null) return '';
    const po = (l, k) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return Math.exp(-l) * Math.pow(l, k) / f; };
    const L = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) L.push([i, j, po(a, i) * po(b, j)]);
    /* Lab 014 (21-dic): r = q·t/m, para que local/empate/visitante de los marcadores sumen el 1X2 publicado (v2) */
    const t = m.e || (m.p1 != null ? [m.p1, m.px, m.p2] : null), c = (i, j) => (i > j ? 0 : i === j ? 1 : 2);
    if (t && t.every((x) => x > 0)) { const mm = [0, 0, 0]; L.forEach(([i, j, q]) => { mm[c(i, j)] += q; }); if (mm.every((x) => x > 0)) L.forEach((r) => { r[2] *= t[c(r[0], r[1])] / mm[c(r[0], r[1])]; }); }
    L.sort((x, y) => y[2] - x[2]);
    const top = L.slice(0, 5), real = fin(p) ? `${p.gl}-${p.gv}` : null;
    return `<section class="pan cp-mar"><h3>${Lg('Resultado más probable', 'Most likely score')}</h3>
      <div class="cp-marl">${top.map(([i, j, q], k) => `<div class="${k === 0 ? 'top' : ''}${real === i + '-' + j ? ' real' : ''}"><b>${i} – ${j}</b><span class="tr"><i style="width:${(100 * q / top[0][2]).toFixed(0)}%"></i></span><span>${nf(100 * q, 0)}%</span></div>`).join('')}</div>
      <p class="nota">${Lg(`Goles esperados del modelo: ${nf(a, 2)} y ${nf(b, 2)} (Poisson ajustado al 1X2 del modelo). Ningún marcador exacto es muy probable: el más alto suele estar entre el 8 y el 15 %.`, `Model expected goals: ${nf(a, 2)} and ${nf(b, 2)} (Poisson matched to the model 1X2). No exact score is very likely: the top one is usually between 8% and 15%.`)}${real ? ' ' + Lg(`Resultado real: ${real}.`, `Actual result: ${real}.`) : ''}</p></section>`;
  }

  /* Fuerza comparada 0–100: percentil de cada equipo dentro de su liga, con partidos jugados antes de este */
  /* datos del índice de fuerza de UN equipo (pp.l si lado 'l', pp.v si 'v') en la liga pp.c/pp.t antes de pp.f */
  function fuerzaDatos(pp, lado) {
    const C = comp(pp.c); if (C.tipo !== 'liga') return null;
    const id = lado === 'v' ? pp.v : pp.l, tb = tablaAntes(pp), eqs = Object.values(tb.de).filter((x) => x.pj >= 3);
    if (eqs.length < 8 || !tb.de[id] || tb.de[id].pj < 3) return null;
    const ps = S.P.filter((q) => q.c === pp.c && q.t === pp.t && fin(q) && q.f < pp.f);
    const pt = (q, t) => { const r = ldj(q, t).r; return r === 'V' ? 3 : r === 'E' ? 1 : 0; };
    const ppg = (t) => { const L = ps.filter((q) => (lado === 'v' ? q.v : q.l) === t); return L.length ? L.reduce((s, q) => s + pt(q, t), 0) / L.length : null; };
    const f5 = (t) => { const L = ultimosDe(t, pp.f, 5); return L.length ? L.reduce((s, q) => s + pt(q, t), 0) / L.length : null; };
    const M = [
      ['ataque', Lg('Ataque', 'Attack'), (x) => x.gf / x.pj, Lg('goles a favor por partido', 'goals scored per match')],
      ['defensa', Lg('Defensa', 'Defence'), (x) => -x.gc / x.pj, Lg('goles en contra por partido, con signo menos (menos goles es mejor)', 'goals conceded per match, negated (fewer is better)')],
      ['forma', Lg('Forma actual', 'Current form'), (x) => f5(x.id), Lg('puntos por partido en los últimos 5', 'points per match in the last 5')],
      ['localia', Lg('Local / visitante', 'Home / away'), (x) => ppg(x.id), lado === 'v' ? Lg('puntos por partido de visitante', 'points per away match') : Lg('puntos por partido de local', 'points per home match')]];
    const perc = (v, vals) => { if (v == null) return null; const ok = vals.filter((y) => y != null); const menos = ok.filter((y) => y < v).length, igual = ok.filter((y) => y === v).length; return Math.round(100 * (menos + igual / 2) / ok.length); };
    const vars = M.map(([k, n, fn, d]) => { const v = fn(tb.de[id]); return {k, n, d, v, p: perc(v, eqs.map(fn))}; });
    const ok = vars.map((x) => x.p).filter((x) => x != null);
    return {n: eqs.length, vars, total: ok.length ? Math.round(ok.reduce((s, x) => s + x, 0) / ok.length) : null};
  }

  /* Fuerza comparada 0–100: percentil de cada equipo dentro de su liga, con partidos jugados antes de este */
  function fuerza(p) {
    const C = comp(p.c), A = fuerzaDatos(p, 'l'), B = fuerzaDatos(p, 'v'); if (!A || !B) return '';
    const fila = A.vars.map((x, i) => ({n: x.n, d: x.d, a: x.p, b: B.vars[i].p})), eqs = {length: A.n};
    const prom = (k) => (k === 'a' ? A.total : B.total);
    const H = h2h(p), hn = H.length, [hg, he, hd] = H.reduce((r, q) => { const x = ldj(q, p.l).r; r[x === 'V' ? 0 : x === 'E' ? 1 : 2]++; return r; }, [0, 0, 0]);
    return `<section class="pan cp-fz"><h3>${Lg('Fuerza comparada', 'Strength compared')} <small>(0–100)</small></h3>
      <div class="cp-fzc"><div><b>${prom('a') ?? '—'}</b><small>${nom(p.l)}</small></div><span class="vsx">VS</span><div><b>${prom('b') ?? '—'}</b><small>${nom(p.v)}</small></div></div>
      ${fila.map((f) => `<div class="cp-fzr" title="${f.d}"><span>${f.a ?? '—'}</span><span class="tr l"><i style="width:${f.a ?? 0}%"></i></span><small>${f.n}</small><span class="tr v"><i style="width:${f.b ?? 0}%"></i></span><span>${f.b ?? '—'}</span></div>`).join('')}
      ${hn ? `<h4 style="margin:12px 0 4px">${Lg(`Historial entre ellos (${hn} ${hn === 1 ? 'partido' : 'partidos'} en la base)`, `Head to head (${hn} ${hn === 1 ? 'match' : 'matches'} in the database)`)}</h4>
      <div class="cp-h2h"><i class="l" style="flex:${hg || 0.001}">${hg ? Math.round(100 * hg / hn) + '%' : ''}</i><i class="x" style="flex:${he || 0.001}">${he ? Math.round(100 * he / hn) + '%' : ''}</i><i class="v" style="flex:${hd || 0.001}">${hd ? Math.round(100 * hd / hn) + '%' : ''}</i></div>
      <div class="cp-h2hl"><span>${nom(p.l)} ${hg}</span><span>${Lg('Empates', 'Draws')} ${he}</span><span>${nom(p.v)} ${hd}</span></div>` : ''}
      <p class="nota">${Lg(`Percentil dentro de ${C.n} esta temporada, entre ${eqs.length} equipos: 100 = el mejor de la liga, 50 = la mitad. Ataque y defensa por goles, forma por puntos de los últimos 5, y localía por puntos del local en casa y del visitante fuera. Promedio simple de los cuatro. No es una probabilidad.`, `Percentile within ${C.n} this season among ${eqs.length} teams: 100 = best in the league, 50 = middle. Attack and defence from goals, form from points in the last 5, home/away from the home side's home points and the away side's away points. Simple average of the four. Not a probability.`)}</p></section>`;
  }

  /* ---------- ADX.analytics v1.1 (pedido de AD Tactical, orden 4D, O139: panel de entretiempo) ----------
     Suma tres métodos sin cambiar los de la v1.0. Solo hay marcador al descanso (football-data.org): por eso el estado
     del partido se calcula para el minuto 45. Otro minuto, rojas o próximo gol devuelven "Sin datos" hasta tener eventos
     con minuto propios. Son FRECUENCIAS HISTÓRICAS, no un modelo validado: así lo dice el campo tipo. */
  const FUENTE = 'football-data.org (resultados y marcador al descanso); cálculo propio de AnalyticData';
  const SIN = (motivo) => ({disponible: false, texto: 'Sin datos', motivo});
  const r3 = (x) => Math.round(1000 * x) / 1000;
  const ligaDe = (id, hasta) => { const q = S.P.filter((x) => fin(x) && (x.l === id || x.v === id) && x.f < hasta && comp(x.c).tipo === 'liga').sort((a, b) => b.f.localeCompare(a.f))[0]; return q ? {c: q.c, t: q.t} : null; };

  function indiceRival(equipo, opc) {
    const id = Number(equipo), hasta = (opc && opc.hasta) || new Date().toISOString(), lado = (opc && opc.lado) || 'l';
    const L = ligaDe(id, hasta); if (!L) return SIN('El equipo no tiene partidos de liga en la base.');
    const f = fuerzaDatos({c: L.c, t: L.t, f: hasta, l: id, v: id}, lado === 'v' ? 'v' : 'l');
    if (!f) return SIN('Menos de 3 partidos de liga esta temporada, o liga con menos de 8 equipos.');
    return {disponible: true, equipo: id, competicion: L.c, temporada: L.t, total: f.total, escala: '0-100 (percentil dentro de la liga)', equipos_comparados: f.n,
      variables: f.vars.map((v) => ({clave: v.k, nombre: v.n, valor: v.v == null ? null : r3(v.v), percentil: v.p, descripcion: v.d})),
      tipo: 'Estadística calculada (percentil), no es una probabilidad', fuente: FUENTE, licencia: 'Cálculo propio sobre resultados'};
  }

  function reaccion(equipo, marcador, filtros) {
    const id = Number(equipo), [a, b] = Array.isArray(marcador) ? marcador : [marcador && marcador.favor, marcador && marcador.contra];
    if (a == null || b == null) return SIN('Falta el marcador [goles a favor, goles en contra] al descanso.');
    const n = (filtros && filtros.n) || 100, hasta = (filtros && filtros.hasta) || new Date().toISOString(), dif = a - b;
    const L = S.P.filter((q) => fin(q) && q.hl != null && (q.l === id || q.v === id) && q.f < hasta).sort((x, y) => y.f.localeCompare(x.f)).slice(0, n)
      .map((q) => ldj(q, id)).filter((x) => Math.sign(x.hf - x.hc) === Math.sign(dif) && (dif === 0 || Math.abs(x.hf - x.hc) === Math.abs(dif) || Math.abs(dif) >= 2 && Math.abs(x.hf - x.hc) >= 2));
    if (L.length < 5) return SIN(`Solo ${L.length} casos con ese marcador al descanso en sus últimos ${n} partidos (mínimo 5).`);
    const k = L.length, g = L.filter((x) => x.gf > x.gc).length, e = L.filter((x) => x.gf === x.gc).length, amp = L.filter((x) => (x.gf - x.gc) > (x.hf - x.hc)).length;
    const out = {disponible: true, equipo: id, marcador_descanso: [a, b], casos: k, de_ultimos: n, gana: r3(g / k), empata: r3(e / k), pierde: r3((k - g - e) / k), amplia: r3(amp / k)};
    if (dif > 0) Object.assign(out, {mantener: out.gana, empate_rival: out.empata, remontada_rival: out.pierde});
    if (dif < 0) Object.assign(out, {remontada: out.gana, empate: out.empata});
    return Object.assign(out, {tipo: 'Frecuencia histórica del propio equipo (no es un modelo validado)', fuente: FUENTE, licencia: 'Cálculo propio sobre resultados'});
  }

  function estadoPartido(idp, est) {
    const p = S.byId.get(Number(idp)); if (!p) return SIN('Partido no encontrado.');
    const e = est || {}; const [a, b] = e.marcador || [];
    if (e.minuto !== 45) return SIN('Solo hay marcador al descanso: por ahora se calcula para el minuto 45.');
    if (a == null || b == null) return SIN('Falta el marcador [local, visitante] al descanso.');
    if (e.rojas && (e.rojas[0] || e.rojas[1])) return SIN('Todavía no hay expulsiones por minuto en la base.');
    const pre = p.m ? p.m.p1 - p.m.p2 : null, dif = a - b;
    const L = S.P.filter((q) => fin(q) && q.hl != null && q.id !== p.id && q.f < (fin(p) ? p.f : '9999') && (q.hl - q.hv) === dif && (pre == null || (q.m && Math.abs((q.m.p1 - q.m.p2) - pre) <= 0.15)));
    if (L.length < 30) return SIN(`Solo ${L.length} partidos parecidos en la base (mínimo 30).`);
    const k = L.length, g = L.filter((q) => q.gl > q.gv).length, x = L.filter((q) => q.gl === q.gv).length;
    const P = [r3(g / k), r3(x / k), r3((k - g - x) / k)], lider = dif > 0 ? 0 : dif < 0 ? 2 : null;
    return {disponible: true, partido: p.id, minuto: 45, marcador: [a, b], p1: P[0], px: P[1], p2: P[2],
      mantener: lider == null ? null : P[lider], remontar: lider == null ? null : P[2 - lider], empate: P[1], proximo_gol: SIN('Hace falta el minuto de cada gol.'),
      muestra: k, criterio: pre == null ? 'Mismo marcador al descanso.' : 'Mismo marcador al descanso y favoritismo previo parecido (diferencia 1−2 del modelo ±15 puntos).',
      criterio_en: pre == null ? 'Same half-time score.' : 'Same half-time score and similar pre-match favouritism (model home−away gap ±15 points).',
      tipo: 'Frecuencia histórica condicionada (no es un modelo validado)', fuente: FUENTE, licencia: 'Cálculo propio sobre resultados'};
  }

  if (AD.analytics && AD.analytics.version === '1.0') {
    let he = null;
    /* historial de entretiempos del DataBank (build/databank, LIC-008, atribución obligatoria). Validado contra reaccion(): 60 de 60 equipos iguales. */
    const historialEntretiempo = (equipo) => (he ||= fetch('data/historial_entretiempo.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null))
      .then((H) => { if (!H) return SIN('El historial de entretiempos no está disponible.'); if (equipo == null) return H; const x = H.equipos && H.equipos[String(equipo)];
        return x ? Object.assign({disponible: true, equipo: Number(equipo)}, x, {claves: H.claves, licencia: H.licencia_ref, atribucion: H.atribucion, rotulo: H.rotulo, generado: H.generado}) : SIN('Ese equipo no juega una competición de la temporada actual en la base.'); });
    AD.analytics = Object.freeze(Object.assign({}, AD.analytics, {version: '1.1', indiceRival, reaccion, estadoPartido, historialEntretiempo}));
  }

  AD.trasCabecera = franja;
  TAB.general = function (p) { setTimeout(() => simulacro(p), 0); return `<div class="cp-top">${resultado(p)}${destacados(p)}${fuerza(p)}${marcadores(p)}</div>` + resOrig(p); };
})();
