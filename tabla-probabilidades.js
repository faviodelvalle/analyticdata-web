/* TABLA DE PROBABILIDADES POR PARTIDO · AD Analytics (pedido de FAVIO, 21-dic-2026)
   Una fila por partido con los % del modelo de producción, juntos y comparables de un vistazo:
   Local / Empate / Visitante (1X2 v2) y Más de 1,5 / 2,5 / 3,5 y Ambos marcan (goles reconciliados con el 1X2,
   ADX.jugada.golesModelo: el MISMO cálculo que la ficha y la boleta, Lab 014).
   - Pestañas "Hoy" y "Próximos 7 días" (#probabilidades y #probabilidades-7d), agrupado por fecha y liga, hora local del equipo.
   - "Lo más probable" = el resultado 1X2 con más probabilidad. Sin lenguaje de apuesta, sin cuotas ni importes.
   - El color de cada celda sube con la probabilidad. Sin dato: "s/d" (nunca se inventa).
   - Mobile First: tabla con desplazamiento horizontal y la columna del partido fija.
   - Solo lee. No cambia el modelo, ni el registro, ni el ledger. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const LOC = () => (en() ? 'en-GB' : 'es-AR');
  const nom = (id) => esc((S.E[id] && (S.E[id].s || S.E[id].n)) || Lg('Equipo ', 'Team ') + id);
  const crest = (id) => { const e = S.E[id]; return e && e.e ? `<img class="tp-cr" src="${esc(e.e)}" alt="" loading="lazy" width="18" height="18">` : `<span class="tp-cr tp-ph" aria-hidden="true">${esc(((e && e.tla) || '?').slice(0, 3))}</span>`; };
  const comp = (c) => (S.C || []).find((x) => x.c === c) || {c, n: c};
  const diaKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const hhmm = (d) => d.toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const FIN = new Set(['FINISHED', 'AWARDED']), JUEGO = new Set(['IN_PLAY', 'PAUSED', 'LIVE']), FUERA = new Set(['POSTPONED', 'CANCELLED', 'SUSPENDED']);

  /* probabilidades de una fila: todas del modelo de producción; null si falta el dato */
  const ok = (x) => (x != null && isFinite(x) && x >= 0 && x <= 1 ? x : null);
  function fila(p) {
    const m = p.m || {}, J = A.jugada, g = (cod) => { try { return J && J.golesModelo ? ok(J.golesModelo(p, cod)) : null; } catch (e) { return null; } };
    return {p1: ok(m.p1), px: ok(m.px), p2: ok(m.p2), o15: g('T:o:1.5'), o25: g('T:o:2.5'), o35: g('T:o:3.5'), bt: g('btts')};
  }
  /* MARCADOR EXACTO (solo admin y analista interno, FAVIO 21-dic: el laboratorio de marcadores es privado).
     La misma grilla que construir(eh, ea, t) de herramientas/distribuciones.py: Poisson independiente con los goles esperados
     que usa la ficha, normalizado y reconciliado con el 1X2 publicado (r = q·t/m). Así el marcador nunca contradice al 1X2. */
  const N = 16;
  const pois = (l) => { const o = [Math.exp(-l)]; for (let k = 1; k < N; k++) o.push(o[k - 1] * l / k); return o; };
  const cl = (h, a) => (h > a ? 0 : h === a ? 1 : 2);
  function marcadores(p, n = 3) {
    const m = p.m || {}, g = (A.golesEsperados && A.golesEsperados(p)) || {eh: m.eh, ea: m.ea}, t = [m.p1, m.px, m.p2];
    if (!(g && g.eh > 0 && g.ea > 0) || t.some((x) => !(x > 0))) return null;
    const a = pois(g.eh), b = pois(g.ea), q = []; let masa = 0;
    for (let h = 0; h < N; h++) for (let j = 0; j < N; j++) { const v = a[h] * b[j]; q.push([h, j, v]); masa += v; }
    const mc = [0, 0, 0]; for (const c of q) { c[2] /= masa; mc[cl(c[0], c[1])] += c[2]; }
    if (mc.some((x) => !(x > 0))) return null;
    return q.map(([h, j, v]) => ({s: `${h}-${j}`, p: v * t[cl(h, j)] / mc[cl(h, j)]})).sort((x, y) => y.p - x.p).slice(0, n);
  }
  const verMarcador = () => { try { const c = A.cuenta, s = c && c.estado && c.estado() === 'listo' && c.sesion && c.sesion(); return !!(s && ['admin', 'analista_interno'].includes(s.rol)); } catch (e) { return false; } };
  /* paleta de prueba (FAVIO 21-dic: "fucsia con turquesa o amarillo flúor"): ?colores=prueba o localStorage ad_colores=prueba.
     La escala de intensidad sigue en turquesa (marca); fucsia para el valor más alto del 1X2 y "Lo más probable"; amarillo flúor solo
     para el marcador exacto. Contraste WCAG AA medido: blanco sobre #A3158F 6,9:1, #FF5AD9 sobre #111A2E 6,4:1, #E9FF3B sobre #111A2E 15,6:1. */
  const colPrueba = () => { try { return /[?&]colores=prueba\b/.test(location.search) || localStorage.getItem('ad_colores') === 'prueba'; } catch (e) { return false; } };
  try { if (/[?&]colores=prueba\b/.test(location.search)) localStorage.setItem('ad_colores', 'prueba'); if (/[?&]colores=normal\b/.test(location.search)) localStorage.removeItem('ad_colores'); } catch (e) { /* sin almacenamiento */ }
  A.tablaProb = {fila, marcadores, verMarcador, colPrueba};

  function lista(modo) {
    const ahora = new Date(), hoy = diaKey(ahora), hasta = ahora.getTime() + 7 * 864e5;
    return (S.P || []).filter((p) => {
      if (!p.m || FUERA.has(p.st)) return false;
      const d = new Date(p.f); if (isNaN(d)) return false;
      if (modo === 'hoy') return diaKey(d) === hoy;
      return !FIN.has(p.st) && d.getTime() >= ahora.getTime() - 3 * 36e5 && d.getTime() <= hasta;
    }).sort((a, b) => a.f.localeCompare(b.f) || String(a.c).localeCompare(String(b.c)));
  }

  const pc = (x) => (x == null ? 's/d' : Math.round(100 * x) + ' %');
  /* intensidad: 0 % casi sin color, 100 % color lleno. Usa las variables del tema (claro u oscuro). */
  const celda = (x, fuerte, lbl) => x == null ? `<td class="tp-v tp-sd" data-l="${lbl}">s/d</td>`
    : `<td class="tp-v${fuerte ? ' tp-max' : ''}" data-l="${lbl}" style="--a:${Math.round(8 + 62 * x)}%">${pc(x)}</td>`;

  function masProbable(r, p) {
    const T = [[r.p1, nom(p.l)], [r.px, Lg('Empate', 'Draw')], [r.p2, nom(p.v)]].filter((t) => t[0] != null);
    if (!T.length) return null;
    const [x, t] = T.reduce((a, b) => (b[0] > a[0] ? b : a));
    return {x, t: x === r.px ? t : Lg('Gana ', 'Win: ') + t};
  }
  const mpCelda = (mp) => (mp ? `<td class="tp-mp"><b>${mp.t}</b><small>${pc(mp.x)}</small></td>` : '<td class="tp-mp">s/d</td>');

  function filaHtml(p) {
    const r = fila(p), mp = masProbable(r, p), d = new Date(p.f), mx = Math.max(r.p1 ?? -1, r.px ?? -1, r.p2 ?? -1);
    const est = FIN.has(p.st) ? `<span class="tp-est">${Lg('Terminado', 'Full time')}</span>` : JUEGO.has(p.st) ? `<span class="tp-est tp-vivo">${Lg('En juego', 'Live')}</span>` : '';
    const H = [Lg('Local', 'Home'), Lg('Empate', 'Draw'), Lg('Visitante', 'Away'), Lg('Más de 1,5', 'Over 1.5'), Lg('Más de 2,5', 'Over 2.5'), Lg('Más de 3,5', 'Over 3.5'), Lg('Ambos marcan', 'Both score')];
    return `<tr><th scope="row" class="tp-pt"><a href="#partido-${p.id}"><span class="tp-h">${hhmm(d)}${est}</span><span class="tp-eq">${crest(p.l)}<span>${nom(p.l)}</span></span><span class="tp-eq">${crest(p.v)}<span>${nom(p.v)}</span></span>${mp ? `<span class="tp-mpm">${Lg('Lo más probable', 'Most likely')}: <b>${mp.t} ${pc(mp.x)}</b></span>` : ''}</a></th>
      ${mpCelda(mp)}${celda(r.p1, r.p1 === mx, H[0])}${celda(r.px, r.px === mx, H[1])}${celda(r.p2, r.p2 === mx, H[2])}${celda(r.o15, false, H[3])}${celda(r.o25, false, H[4])}${celda(r.o35, false, H[5])}${celda(r.bt, false, H[6])}${verMarcador() ? (() => { const T = topDe(p); if (!T) return '<td class="tp-mx tp-sd">s/d</td>'; const M = T.M; return `<td class="tp-mx"><b>${M[0].s}</b> <span>${pc(M[0].p)}</span><small>${M.slice(1).map((x) => `${x.s} ${pc(x.p)}`).join(' · ')}</small><small class="tp-mod">${etiq(T.modelo)}</small></td>`; })() : ''}</tr>`;
  }

  function tabla(L) {
    const cab = tabla.cab();
    let html = '', dia = null, liga = null; const NC = verMarcador() ? 10 : 9;
    for (const p of L) {
      const d = new Date(p.f), k = diaKey(d);
      if (k !== dia) { dia = k; liga = null; const t = d.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}); html += `<tr class="tp-dia"><th colspan="${NC}" scope="rowgroup">${esc(t.charAt(0).toUpperCase() + t.slice(1))}</th></tr>`; }
      if (p.c !== liga) { liga = p.c; const C = comp(p.c); html += `<tr class="tp-liga"><th colspan="${NC}" scope="rowgroup">${C.e ? `<img class="tp-cr" src="${esc(C.e)}" alt="" width="16" height="16">` : ''}${esc(C.n || p.c)}</th></tr>`; }
      html += filaHtml(p);
    }
    return `<div class="scroll tp-scroll"><table class="tp-t">${cab}<tbody>${html}</tbody></table></div>`;
  }
  tabla.cab = () => {
    return `<thead><tr><th scope="col" class="tp-pt">${Lg('Partido', 'Match')}</th><th scope="col" class="tp-mpc">${Lg('Lo más probable', 'Most likely')}</th><th scope="col">${Lg('Local', 'Home')}</th><th scope="col">${Lg('Empate', 'Draw')}</th><th scope="col">${Lg('Visitante', 'Away')}</th><th scope="col">${Lg('Más de 1,5', 'Over 1.5')}</th><th scope="col">${Lg('Más de 2,5', 'Over 2.5')}</th><th scope="col">${Lg('Más de 3,5', 'Over 3.5')}</th><th scope="col">${Lg('Ambos marcan', 'Both score')}</th>${verMarcador() ? `<th scope="col" class="tp-mxh">${Lg('Marcador más probable', 'Most likely score')}<small>${Lg('solo admin', 'admin only')}</small></th>` : ''}</tr></thead>`;
  };

  /* ---------- OTRAS LIGAS en prueba (FAVIO 21-dic): ?otras=prueba ----------
     Partidos de ligas SIN modelo propio (API-Football, data/ligas_hoy.json) con un modelo simple de confianza baja
     (herramientas/otras_ligas.py → data/modelos/otras_ligas.json, medido con partidos ya jugados). Nunca se mezcla con el modelo AD. */
  const otrasOn = (() => { try { if (/[?&]otras=prueba\b/.test(location.search)) localStorage.setItem('ad_otras', 'prueba'); if (/[?&]otras=no\b/.test(location.search)) localStorage.removeItem('ad_otras'); return localStorage.getItem('ad_otras') === 'prueba' || /[?&]otras=prueba\b/.test(location.search); } catch (e) { return /[?&]otras=prueba\b/.test(location.search); } })();
  const CON_MODELO = new Set([39, 40, 140, 135, 78, 61, 88, 94, 71, 2]);   /* ids de API-Football de las 10 ligas con modelo propio */
  const OT = {hoy: null, mod: null};
  if (otrasOn) Promise.all(['data/ligas_hoy.json', 'data/modelos/otras_ligas.json'].map((u) => fetch(u, {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null)))
    .then(([h, m]) => { OT.hoy = h; OT.mod = m; if (/^#probabilidades/.test(location.hash)) A.rerender(); });
  function otras(modo) {
    if (!OT.hoy || !OT.mod) return [];
    const ahora = Date.now(), hoy = diaKey(new Date()), Q = OT.mod.partidos || {};
    return (OT.hoy.partidos || []).filter((x) => !CON_MODELO.has(x.lg) && Q[x.id] && (x.st === 'NS' || x.st === 'TBD')).filter((x) => { const t = Date.parse(x.f); return modo === 'hoy' ? diaKey(new Date(x.f)) === hoy : t >= ahora - 3 * 36e5 && t <= ahora + 7 * 864e5; })
      .sort((a, b) => a.f.localeCompare(b.f) || a.lg - b.lg);
  }
  function tablaOtras(L) {
    const ligaN = (id) => { const l = (OT.hoy.ligas || []).find((z) => z.id === id); return l ? (l.n || l.nombre || id) : id; };
    const H = [Lg('Local', 'Home'), Lg('Empate', 'Draw'), Lg('Visitante', 'Away'), Lg('Más de 1,5', 'Over 1.5'), Lg('Más de 2,5', 'Over 2.5'), Lg('Más de 3,5', 'Over 3.5'), Lg('Ambos marcan', 'Both score')];
    const eq = (e) => `<span class="tp-eq">${e[2] ? `<img class="tp-cr" src="${esc(e[2])}" alt="" loading="lazy" width="18" height="18">` : ''}<span>${esc(e[1])}</span></span>`;
    const NC = verMarcador() ? 10 : 9; let html = '', dia = null, liga = null;
    for (const x of L) {
      const q = OT.mod.partidos[x.id], d = new Date(x.f), k = diaKey(d), mx = Math.max(q.p1, q.px, q.p2);
      if (k !== dia) { dia = k; liga = null; const t = d.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}); html += `<tr class="tp-dia"><th colspan="${NC}" scope="rowgroup">${esc(t.charAt(0).toUpperCase() + t.slice(1))}</th></tr>`; }
      if (x.lg !== liga) { liga = x.lg; html += `<tr class="tp-liga"><th colspan="${NC}" scope="rowgroup">${esc(ligaN(x.lg))} <span class="tp-baja">${Lg('modelo simple · confianza baja', 'simple model · low confidence')}</span></th></tr>`; }
      const T = [[q.p1, Lg('Gana ', 'Win: ') + esc(x.l[1])], [q.px, Lg('Empate', 'Draw')], [q.p2, Lg('Gana ', 'Win: ') + esc(x.v[1])]].reduce((a, b) => (b[0] > a[0] ? b : a)), mp = {x: T[0], t: T[1]};
      html += `<tr class="tp-ot"><th scope="row" class="tp-pt"><a href="#ficha-${x.id}"><span class="tp-h">${hhmm(d)}</span>${eq(x.l)}${eq(x.v)}<span class="tp-mpm">${Lg('Lo más probable', 'Most likely')}: <b>${mp.t} ${pc(mp.x)}</b></span></a></th>
        ${mpCelda(mp)}${celda(q.p1, q.p1 === mx, H[0])}${celda(q.px, q.px === mx, H[1])}${celda(q.p2, q.p2 === mx, H[2])}${celda(q.o15, false, H[3])}${celda(q.o25, false, H[4])}${celda(q.o35, false, H[5])}${celda(q.bt, false, H[6])}${verMarcador() ? `<td class="tp-mx"><b>${q.top[0][0]}</b> <span>${pc(q.top[0][1])}</span><small>${q.top.slice(1).map((z) => `${z[0]} ${pc(z[1])}`).join(' · ')}</small></td>` : ''}</tr>`;
    }
    const M = OT.mod.medicion || {};
    return `<h2 class="tp-h2">${Lg('Otras ligas', 'Other leagues')} <span class="tag">${Lg('en prueba', 'testing')}</span></h2>
      <p class="nota tp-otn">${Lg(`Estas ligas no tienen todavía nuestro modelo completo. Los % salen de un modelo simple (goles a favor y en contra de cada equipo, ajustados por la fuerza de sus rivales) y son de confianza baja. Medido con ${(M.partidos || 0).toLocaleString(LOC())} partidos ya jugados: acierta el resultado mejor que el promedio (Brier ${String(M.brier_1x2_modelo).replace('.', ',')} contra ${String(M.brier_1x2_base).replace('.', ',')}; más bajo es mejor), pero menos que el modelo principal.`, `These leagues do not have our full model yet. Percentages come from a simple model (each team's goals for and against, adjusted for opponent strength) and are low confidence. Measured on ${M.partidos || 0} played matches: better than the average (Brier ${M.brier_1x2_modelo} vs ${M.brier_1x2_base}; lower is better), but weaker than the main model.`)} <a href="?otras=no#probabilidades">${Lg('ocultar', 'hide')}</a></p>
      <div class="scroll tp-scroll"><table class="tp-t">${tabla.cab()}<tbody>${html}</tbody></table></div>`;
  }

  /* ---------- elegir un marcador y ver su % (solo admin; pedido de FAVIO vía el laboratorio, 21-dic) ----------
     Misma grilla que la columna (construir). Texto igual al del panel del laboratorio: "2-1 · 9,4 % · puesto 4 de 49 · ...". */
  const U = S.ui || (S.ui = {});
  function elegido(p, h, a) {
    const M = marcadores(p, N * N); if (!M) return null;
    const C = M.filter((z) => { const [x, y] = z.s.split('-').map(Number); return x <= 6 && y <= 6; }), i = C.findIndex((z) => z.s === `${h}-${a}`);
    return i < 0 ? null : {p: C[i].p, puesto: i + 1, de: C.length};
  }
  /* Si el laboratorio tiene el paquete cargado (ADX.labMarcadores, PR 51), el marcador elegido y el top 3 usan su modelo (X7 o B),
     igual que #admin-lab. El 1X2 de la fila sigue siendo el de producción. Si no hay paquete: construir() y "modelo base". */
  const LM = () => (A.labMarcadores && A.labMarcadores.partido ? A.labMarcadores : null);
  let labPedido = false;
  const labAsegurar = () => { if (labPedido || !LM() || !LM().asegurar) return; labPedido = true; Promise.resolve(LM().asegurar()).then((ok) => { if (ok && /^#probabilidades/.test(location.hash)) A.rerender(); }).catch(() => {}); };
  function labDe(p) { try { const L = LM() && LM().partido({id: p.id}); return L && L.matrix_ppm && Array.isArray(L.top3) ? L : null; } catch (e) { return null; } }
  function topDe(p) {
    const L = labDe(p); if (L) return {M: L.top3.slice(0, 3).map(([s0, v]) => ({s: s0, p: v})), modelo: L.modelo || 'X7'};
    const M = marcadores(p); return M ? {M, modelo: null} : null;
  }
  function elegidoDe(p, h, a) {
    const L = labDe(p);
    if (L) { const C = []; L.matrix_ppm.forEach((fila, x) => (fila || []).forEach((v, y) => { if (x <= 6 && y <= 6 && v != null) C.push({s: `${x}-${y}`, p: v / 1e6}); }));
      C.sort((u, w) => w.p - u.p); const i = C.findIndex((z) => z.s === `${h}-${a}`); if (i >= 0) return {p: C[i].p, puesto: i + 1, de: C.length, modelo: L.modelo || 'X7'}; }
    const r = elegido(p, h, a); return r ? Object.assign(r, {modelo: null}) : null;
  }
  const etiq = (m) => (m ? Lg('modelo ', 'model ') + m : Lg('modelo base', 'base model'));
  A.tablaProb.elegido = elegido;
  function selectorMx(L) {
    const st = U.tpMx || {}, p = L.find((q) => String(q.id) === String(st.id)) || L[0]; if (!p) return '';
    const h = st.h ?? 1, a = st.a ?? 1, r = elegidoDe(p, h, a), n = (v, k) => `<select data-tpmx="${k}" aria-label="${k === 'h' ? Lg('Goles del local', 'Home goals') : Lg('Goles del visitante', 'Away goals')}">${[0, 1, 2, 3, 4, 5, 6].map((x) => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
    const pf = (x) => (x == null ? 's/d' : (100 * x).toLocaleString(LOC(), {maximumFractionDigits: 1, minimumFractionDigits: 1}) + ' %');
    return `<div class="tp-sel"><b>${Lg('Elegí un marcador', 'Pick a score')}</b> <span class="tp-baja">${Lg('solo admin', 'admin only')}</span>
      <div class="tp-sel-f"><select data-tpmx="id" aria-label="${Lg('Partido', 'Match')}">${L.map((q) => `<option value="${q.id}" ${q === p ? 'selected' : ''}>${hhmm(new Date(q.f))} · ${nom(q.l)} - ${nom(q.v)}</option>`).join('')}</select>
      <span class="tp-sel-m">${nom(p.l)} ${n(h, 'h')} - ${n(a, 'a')} ${nom(p.v)}</span></div>
      <p class="tp-sel-r" role="status">${r ? `<b>${h}-${a}</b> · ${pf(r.p)} · ${Lg(`puesto ${r.puesto} de ${r.de}`, `rank ${r.puesto} of ${r.de}`)}${r.p > 0 ? ` · ${Lg(`sale alrededor de 1 vez cada ${Math.max(1, Math.round(1 / r.p))} partidos así`, `happens about once every ${Math.max(1, Math.round(1 / r.p))} matches like this`)}` : ''} · <small>${etiq(r.modelo)}</small>` : 's/d'}</p></div>`;
  }
  document.addEventListener('change', (e) => { const t = e.target; if (!t || !t.dataset || !t.dataset.tpmx) return; const st = U.tpMx || (U.tpMx = {}); st[t.dataset.tpmx] = t.dataset.tpmx === 'id' ? t.value : Number(t.value); A.rerender(); });

  V.probabilidades = (arg) => {
    if (verMarcador()) labAsegurar();
    const modo = arg === '7d' ? '7d' : 'hoy', LH = lista('hoy'), L7 = lista('7d'), L = modo === 'hoy' ? LH : L7;
    const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
    const tab = (k, t, n) => `<a class="tp-tab" href="#probabilidades${k === '7d' ? '-7d' : ''}" ${k === modo ? 'aria-current="page"' : ''}>${t} <span>(${n})</span></a>`;
    const vacio = `<div class="adx-vacio">${modo === 'hoy' ? Lg('Hoy no hay partidos de las ligas con modelo. Mirá los próximos 7 días.', 'No matches from modelled leagues today. See the next 7 days.') + ` <a href="#probabilidades-7d">${Lg('Próximos 7 días', 'Next 7 days')}</a>` : Lg('No hay partidos con modelo en los próximos 7 días.', 'No modelled matches in the next 7 days.')}</div>`;
    return `<div class="tprob${colPrueba() ? ' tp-c2' : ''}"><div class="tp-cab"><h1>${Lg('Probabilidades por partido', 'Probabilities by match')}</h1><nav class="tp-tabs" aria-label="${Lg('Período', 'Period')}">${tab('hoy', Lg('Hoy', 'Today'), LH.length)}${tab('7d', Lg('Próximos 7 días', 'Next 7 days'), L7.length)}</nav></div>
      <p class="sub">${Lg('Todos los porcentajes del modelo AD en una fila: resultado y goles del mismo cálculo que la ficha del partido. Son estimaciones, nunca certezas. Tocá un partido para ver el análisis completo.', 'Every AD model percentage in one row: result and goals from the same calculation as the match page. Estimates, never certainties. Tap a match for the full analysis.')}</p>
      ${colPrueba() ? `<p class="nota">${Lg('Colores de prueba', 'Test colours')} · <a href="?colores=normal#probabilidades">${Lg('volver a los colores de siempre', 'back to usual colours')}</a></p>` : ''}<p class="nota">${Lg('Hora de tu dispositivo', 'Your device time')}${tz ? ' (' + esc(tz) + ')' : ''} · ${Lg('cuanto más intenso el color, más probable', 'the stronger the colour, the more likely')} · ${Lg('"s/d" = sin datos suficientes', '"n/a" = not enough data')}</p>
      ${verMarcador() && L.length ? selectorMx(L) : ''}${verMarcador() && L.length ? `<p class="nota tp-mxn">${Lg('Solo admin · Marcador exacto con la misma grilla del modelo, ajustada al 1X2. Es difícil de acertar: el más probable acierta alrededor de 1 de cada 8 partidos (11,9 % en 2.303 partidos fuera de muestra) y alguno de los 3 más probables, 31,9 %.', 'Admin only · Exact score from the same model grid, matched to the 1X2. Hard to hit: the top score is right about 1 in 8 matches (11.9% over 2,303 out-of-sample matches); one of the top 3, 31.9%.')}</p>` : ''}
      ${L.length ? tabla(L) : vacio}${otrasOn ? (() => { const O = otras(modo); return O.length ? tablaOtras(O) : OT.mod ? '' : `<p class="nota">${Lg('Cargando otras ligas…', 'Loading other leagues…')}</p>`; })() : ''}</div>`;
  };

  /* acceso desde Partidos */
  if (V.partidos) { const prev = V.partidos; V.partidos = (...a) => `<a class="tp-acc" href="#probabilidades"><b>${Lg('Probabilidades por partido', 'Probabilities by match')}</b><span>${Lg('Local, empate, visitante, goles y ambos marcan de cada partido, en una sola tabla', 'Home, draw, away, goals and both score for every match, in one table')} ›</span></a>` + prev(...a); }

  const st = document.createElement('style');
  st.textContent = `.tp-cab{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}.tp-cab h1{margin:0}
.tp-tabs{display:inline-flex;border:1px solid var(--line,#2A3A5A);border-radius:10px;overflow:hidden}
.tp-tab{padding:8px 14px;min-height:40px;display:inline-flex;align-items:center;gap:4px;color:var(--ink,#EEF3FF);text-decoration:none;font-weight:600;font-size:14px}
.tp-tab span{color:var(--mute,#8796B5);font-weight:500}.tp-tab[aria-current="page"]{background:var(--acc,#2E9BFF);color:#fff}.tp-tab[aria-current="page"] span{color:#ffffffcc}
.tp-scroll{margin-top:10px;border:1px solid var(--line,#2A3A5A);border-radius:12px;overflow-x:auto;background:var(--card,#111A2E)}
.tp-t{border-collapse:separate;border-spacing:0;width:100%;min-width:760px;font-size:14px}
.tp-t th,.tp-t td{padding:8px 10px;border-bottom:1px solid var(--line,#2A3A5A);text-align:center;white-space:nowrap}
.tp-t thead th{font-size:12.5px;color:var(--mute,#8796B5);font-weight:600;background:var(--card2,#18233B);position:sticky;top:0}
.tp-t .tp-pt{text-align:left;position:sticky;left:0;z-index:1;background:var(--card,#111A2E);min-width:170px;max-width:230px;box-shadow:1px 0 0 var(--line,#2A3A5A)}
.tp-t thead .tp-pt{background:var(--card2,#18233B);z-index:2}
.tp-pt a{display:flex;flex-direction:column;gap:2px;color:var(--ink,#EEF3FF);text-decoration:none;font-weight:500}
.tp-pt a:hover .tp-eq span,.tp-pt a:focus-visible .tp-eq span{text-decoration:underline}
.tp-h{font-size:12px;color:var(--mute,#8796B5);display:flex;gap:6px;align-items:center}
.tp-est{font-size:11px;padding:0 6px;border-radius:6px;border:1px solid var(--line,#2A3A5A)}.tp-vivo{color:#2EE6A6;border-color:#2EE6A680}
.tp-eq{display:flex;align-items:center;gap:6px;min-width:0}.tp-eq span{overflow:hidden;text-overflow:ellipsis}
.tp-cr{width:18px;height:18px;object-fit:contain;flex:none;vertical-align:middle}
.tp-ph{display:inline-flex;align-items:center;justify-content:center;font-size:8px;border-radius:50%;background:var(--card2,#18233B);color:var(--mute,#8796B5)}
.tp-dia th{background:var(--card2,#18233B);text-align:left;font-size:14px;font-weight:700;color:var(--ink,#EEF3FF);position:sticky;left:0}
.tp-liga th{text-align:left;font-size:12.5px;font-weight:600;color:var(--mute,#8796B5);display:table-cell}.tp-liga .tp-cr{width:16px;height:16px;margin-right:6px}
.tp-v{background:color-mix(in srgb,var(--cy,#00E5FF) var(--a),transparent);color:var(--ink,#EEF3FF);font-variant-numeric:tabular-nums;min-width:74px}
.tp-max{font-weight:700;box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--cy,#00E5FF) 75%,transparent)}
.tp-sd{color:var(--mute,#8796B5);background:none}
.tp-mp{text-align:left!important;min-width:120px}.tp-mp b{display:block;font-size:13px;max-width:150px;overflow:hidden;text-overflow:ellipsis}.tp-mp small{color:var(--mute,#8796B5)}
.tp-acc{display:flex;flex-direction:column;gap:2px;margin:0 0 12px;padding:12px 14px;border:1px solid var(--line,#2A3A5A);border-left:3px solid var(--cy,#00E5FF);border-radius:12px;background:var(--card,#111A2E);color:var(--ink,#EEF3FF);text-decoration:none}
.tp-mpm{display:none;font-size:11.5px;color:var(--mute,#8796B5);white-space:normal}.tp-mpm b{color:var(--ink,#EEF3FF);font-weight:600}
.tp-mx{text-align:left!important;min-width:128px;border-left:1px dashed var(--line,#2A3A5A)}.tp-mx b{font-size:15px}.tp-mx span{color:var(--mute,#8796B5)}.tp-mx small{display:block;font-size:11.5px;color:var(--mute,#8796B5)}
.tp-mxh small{display:block;font-weight:500;font-size:10.5px;color:#F5A524}.tp-mxn{border-left:3px solid #F5A524;padding-left:8px}
.tp-c2 .tp-v{background:color-mix(in srgb,#2EE6E6 var(--a),transparent)}
.tp-c2 .tp-max{background:#A3158F;color:#fff;box-shadow:inset 0 0 0 2px #FF5AD9}
.tp-c2 .tp-mp b{color:#FF5AD9}.tp-c2 .tp-mpm b{color:#FF5AD9}
.tp-c2 .tp-mx b{color:#E9FF3B}.tp-c2 .tp-mxh small{color:#E9FF3B}.tp-c2 .tp-mxn{border-left-color:#E9FF3B}
.tp-c2 .tp-tab[aria-current="page"]{background:#A3158F}
.tp-baja{font-size:11px;font-weight:600;color:#F5A524;border:1px solid #F5A52466;border-radius:6px;padding:0 6px;margin-left:6px}.tp-h2{margin:22px 0 4px}.tp-otn{border-left:3px solid #F5A524;padding-left:8px}
.tp-sel{border:1px solid var(--line,#2A3A5A);border-radius:12px;padding:10px 12px;margin:10px 0;background:var(--card,#111A2E)}.tp-sel-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px}
.tp-sel select{min-height:40px;max-width:100%}.tp-sel-m{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}.tp-sel-r{margin:8px 0 0}.tp-sel-r b{color:var(--cy,#00E5FF)}.tp-c2 .tp-sel-r b{color:#E9FF3B}
.tp-mod{opacity:.75;font-size:10.5px!important}
.tp-acc span{font-size:13px;color:var(--mute,#8796B5)}
@media (max-width:600px){.tp-t{font-size:13px;min-width:600px}.tp-t .tp-mp,.tp-t th.tp-mpc{display:none}.tp-mpm{display:block}.tp-t th,.tp-t td{padding:7px 7px}.tp-t .tp-pt{min-width:138px;max-width:150px}.tp-v{min-width:60px}.tp-mp{min-width:104px}.tp-mp b{max-width:110px}}`;
  document.head.appendChild(st);
})();
