/* AGENDA DE PARTIDOS · AD Analytics (orden de corrección de FAVIO, 2026-12-04, P0 y P1)
   #partidos es el centro de partidos: Destacados, En vivo, Próximos, Resultados, Competiciones y Favoritos.
   Filtros: 3 h, 6 h, 12 h, 24 h, Hoy, Mañana, 7 días y una fecha a elección. Orden: principales ligas, hora, país,
   competición, alfabético, favoritos, relevancia o disponibilidad de estadísticas. Ligas plegables (con botón para todas).
   Organización tomada de un calendario deportivo, con nuestra identidad: probabilidad 1X2 del modelo en %, nunca cuotas.
   Un solo criterio de filtro para contador y lista (función enVent): lo que cuenta el contador es exactamente lo que se lista.
   Fuentes: football-data.org (cada 3 horas) y el calendario de The Odds API para lo que todavía no está en la base.
   El juego "a ciegas" (botones al azar) se mudó al Simulador: ruta #jugar. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V || !A.V.partidos) return;
  const {S, V, esc} = A;
  const vJugar = V.partidos;
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 0) => Number(x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d});
  const fin = (p) => p.st === 'FINISHED' && p.gl != null;
  const diaL = (d) => d.toLocaleDateString('en-CA');
  const hora = (iso) => new Date(iso).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const fechaCorta = (iso) => new Date(iso).toLocaleDateString(loc(), {weekday: 'short', day: '2-digit', month: '2-digit'});
  const LS = {get(k, d) { try { const v = localStorage.getItem('ad_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ad_' + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }};
  /* peso propio de cada competición (criterio fijo, explicado en la página) */
  const PESO = {CL: 1.2, PL: 1, PD: 1, SA: 0.97, BL1: 0.97, FL1: 0.93, BSA: 0.9, PPL: 0.85, DED: 0.85, ELC: 0.75};
  const peso = (c) => PESO[c] || 0.7;
  const comp = (c) => (S.C || []).find((x) => x.c === c);
  const paisN = (c) => { const C = comp(c); if (!C || !C.pais) return ''; try { return A.pais ? A.pais(C.pais) : ''; } catch (e) { return ''; } };
  const eqN = (id, n) => esc((id != null && S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || n || '?');
  const crest = (id) => { const e = id != null && S.E && S.E[id]; return e && e.e ? `<img class="ag-cr" src="${esc(e.e)}" alt="" loading="lazy">` : '<span class="ag-cr"></span>'; };
  /* puesto en la liga + termómetro de cómo llega (forma-liga.js); solo si hay previa del proveedor, para no llenar la lista de «s/d» */
  let pfLH = null, pfMap = new Map();
  const pfAg = (x, lado, n) => {
    if (!A.puestoForma || !A.idApiDeBase || !x.base) return '';
    const lh = A.ligasHoy && A.ligasHoy(); if (lh !== pfLH) { pfLH = lh; pfMap = new Map(); }
    if (!pfMap.has(x.id)) pfMap.set(x.id, A.idApiDeBase(x.id));
    const id = pfMap.get(x.id), o = id && A.puestoForma(id, lado, n);
    return o ? A.pfChip(o) : '';
  };
  const ligaIco = (c) => { const C = comp(c); return C && C.e ? `<img class="ag-li" src="${esc(C.e)}" alt="" loading="lazy">` : ''; };
  const bandera = (c) => { const C = comp(c); try { return C && C.pais && A.flag ? A.flag(C.pais) : ''; } catch (e) { return ''; } };
  const ui = () => (S.ui.ag ||= Object.assign({tab: 'destacados', vent: '', orden: 'ligas', res: 'hoy', fecha: '', plegar: null}, LS.get('ag', {})));
  const guardar = () => { const u = ui(); LS.set('ag', {tab: u.tab, vent: u.vent, orden: u.orden, res: u.res}); };
  const favs = () => (S._agfav ||= new Set(LS.get('agfav', [])));
  /* etiquetas de tipo de dato (punto 19 de la orden) */
  const TAG = {ver: 'Dato verificado', calc: 'Estadística calculada', est: 'Estimación del modelo', sim: 'Simulación', pend: 'Pendiente de actualización', nd: 'No disponible', demo: 'Demostración'};
  const tag = (k) => `<span class="dtag dtag-${k}">${TAG[k]}</span>`;

  /* ---------- datos: base + calendario de The Odds API, sin duplicados ---------- */
  function agenda() {
    const ahora = Date.now(), desde = new Date(ahora - 8 * 864e5).toISOString(), hasta = new Date(ahora + 10 * 864e5).toISOString();
    const base = (S.P || []).filter((p) => p.f >= desde && p.f <= hasta && p.st !== 'CANCELLED')
      .map((p) => ({f: p.f, c: p.c, l: p.l, v: p.v, st: p.st, gl: p.gl, gv: p.gv, id: p.id, m: p.m, base: true}));
    const ids = new Set(base.map((x) => x.id)), par = new Set(base.map((x) => `${x.c}|${x.l}|${x.v}`));
    const extra = ((S.CU && S.CU.eventos) || []).filter((x) => x.f >= desde && x.f <= hasta && !(x.id != null && ids.has(x.id)) && !par.has(`${x.c}|${x.l}|${x.v}`))
      .map((x) => ({f: x.f, c: x.c, l: x.l, v: x.v, ln: x.ln, vn: x.vn, st: 'TIMED', base: false, id: 'o' + x.c + x.l + x.v + x.f}));
    return [...base, ...extra].sort((a, b) => a.f.localeCompare(b.f));
  }
  const empezado = (x) => !fin(x) && new Date(x.f).getTime() <= Date.now();
  const enJuego = (x) => empezado(x) && Date.now() - new Date(x.f).getTime() < 2.2 * 36e5;
  const porJugar = (x) => !fin(x) && new Date(x.f).getTime() > Date.now();

  /* un solo criterio para contador y lista */
  const VENT = [['3h', 'Próximas 3 h'], ['6h', '6 h'], ['12h', '12 h'], ['24h', '24 h'], ['hoy', 'Hoy'], ['manana', 'Mañana'], ['7d', '7 días'], ['fecha', 'Elegir fecha']];
  function enVent(x, k, fecha) {
    const t = new Date(x.f).getTime(), now = Date.now(), h = {'3h': 3, '6h': 6, '12h': 12, '24h': 24, '7d': 168}[k];
    if (h) return porJugar(x) && t <= now + h * 36e5;
    if (k === 'hoy') return !fin(x) && diaL(new Date(x.f)) === diaL(new Date());
    if (k === 'manana') { const d = new Date(); d.setDate(d.getDate() + 1); return diaL(new Date(x.f)) === diaL(d); }
    if (k === 'fecha') return !!fecha && diaL(new Date(x.f)) === fecha;
    return porJugar(x);
  }
  const RES = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['3d', 'Últimos 3 días'], ['7d', 'Últimos 7 días']];
  function enRes(x, k) {
    if (!fin(x)) return false; const d = new Date(x.f), hoy = new Date(), ay = new Date(); ay.setDate(ay.getDate() - 1);
    if (k === 'hoy') return diaL(d) === diaL(hoy); if (k === 'ayer') return diaL(d) === diaL(ay);
    return Date.now() - d.getTime() <= ({'3d': 3, '7d': 7}[k] || 7) * 864e5;
  }

  /* ---------- fila compacta (FAVIO 19-dic, celular: "tiene que ser más chico, así entra más información, más centrado").
     Una fila por partido, como una lista deportiva: hora a la izquierda, los dos equipos uno debajo del otro con su escudo
     (y el marcador si empezó), las tres casillas 1 X 2 del modelo y la estrella. Toda la fila lleva al análisis. ---------- */
  const pct = (x) => (x == null ? '—' : nf(100 * x) + '%');
  /* V11 CH-1106: las tres casillas 1 X 2 redondeadas suman siempre 100 (método del mayor resto); el valor exacto queda en el título */
  function cien(ps) {
    const b = ps.map((p) => Math.floor(100 * p)), r = ps.map((p, i) => 100 * p - b[i]);
    let falta = 100 - b.reduce((s2, x) => s2 + x, 0);
    const orden = r.map((x, i) => [x, i]).sort((a, c) => c[0] - a[0]);
    for (const [, i] of orden) { if (falta <= 0) break; b[i]++; falta--; }
    return b;
  }
  const nomT = (id, n) => (S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || n || '?';
  function minVivo(x) {
    const m = x.min != null ? x.min : ((S.P || []).find((q) => q.id === x.id) || {}).min;
    return m != null ? m + "'" : 'En juego';
  }
  function tarjeta(x, conLiga) {
    const C = comp(x.c), m = x.m, fav = favs().has(String(x.id));
    const vivo = ['IN_PLAY', 'PAUSED'].includes(x.st) && x.gl != null, conGoles = fin(x) || vivo;
    const estado = fin(x) ? '<small>Final</small>' : vivo ? `<small class="vv">${x.st === 'PAUSED' ? 'ET' : esc(minVivo(x))}</small>`
      : empezado(x) ? `<small title="${enJuego(x) ? 'Empezado' : 'Sin resultado aún'}">Empezó</small>` : `<small>${esc(fechaCorta(x.f))}</small>`;
    const gol = (g) => (conGoles ? `<b class="ag-g${vivo ? ' vv' : ''}">${g}</b>` : '');
    const titulo = `${nomT(x.l, x.ln)} - ${nomT(x.v, x.vn)}`;
    const izq = `<span class="ag-t"><b>${hora(x.f)}</b>${estado}</span>
      <span class="ag-eqs">${conLiga ? `<span class="ag-lgm">${bandera(x.c)}<span>${esc(C ? C.n : x.c)}</span></span>` : ''}<span class="ag-e">${crest(x.l)}<span class="ag-nm">${eqN(x.l, x.ln)}</span>${pfAg(x, 0, x.ln)}${gol(x.gl)}</span><span class="ag-e">${crest(x.v)}<span class="ag-nm">${eqN(x.v, x.vn)}</span>${pfAg(x, 1, x.vn)}${gol(x.gv)}</span></span>`;
    const ir = x.base ? `<a class="ag-ir" href="#partido-${x.id}" aria-label="${esc('Análisis completo: ' + titulo)}">${izq}</a>`
      : `<span class="ag-ir sin" title="Calendario de The Odds API · sin análisis todavía">${izq}</span>`;
    let fila;
    if (m && m.p1 != null) {
      const mx = Math.max(m.p1, m.px, m.p2), r = fin(x) ? (x.gl > x.gv ? 0 : x.gl === x.gv ? 1 : 2) : -1;
      /* jugada de varios partidos (jugada.js): solo partidos que no empezaron */
      const pick = !fin(x) && !empezado(x) && A.jugada ? {sel: A.jugada.eleccion(x.id), t: titulo} : null;
      const R3 = cien([m.p1, m.px, m.p2]), pr = (i) => R3[i] + '%', tit = (v) => ` title="${nf(100 * v, 1)} %"`;
      fila = `<div class="ag-1x2" role="group" aria-label="Estimación del modelo antes del partido">${[['1', m.p1], ['X', m.px], ['2', m.p2]].map(([k, v], i) =>
        (pick ? `<button type="button" class="ag-op ag-pick${v === mx ? ' max' : ''}${pick.sel === i ? ' sel' : ''}" data-agpick="${esc(String(x.id))}" data-agk="${i}" data-agp="${v}" data-agt="${esc(pick.t)}" data-agl="${x.l}" data-agv="${x.v}" data-agc="${esc(String(x.c))}" aria-pressed="${pick.sel === i}" aria-label="${k} ${pr(i)}"${tit(v)}><i>${k}</i><b>${pr(i)}</b><em style="width:${Math.round(100 * v)}%"></em></button>`
          : `<span class="ag-op${v === mx ? ' max' : ''}${i === r ? ' ok' : ''}"${tit(v)}><i>${k}</i><b>${pr(i)}</b><em style="width:${Math.round(100 * v)}%"></em></span>`)).join('')}</div>`;
    } else fila = '<div class="ag-sin" title="Sin estimación: falta historia de alguno de los equipos en nuestra base.">Sin estimación</div>';
    const estrella = `<button class="ag-fav" data-agfav="${esc(String(x.id))}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}" title="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${fav ? '★' : '☆'}</button>`;
    return `<article class="ag-card${vivo ? ' vivo' : ''}${fin(x) ? ' fin' : ''}">${ir}${fila}${estrella}</article>`;
  }
  function ordenar(L) {
    const u = ui(), F = favs(), nom = (x) => (S.E && S.E[x.l] && S.E[x.l].n) || x.ln || '';
    const k = {hora: (a, b) => a.f.localeCompare(b.f), alfa: (a, b) => nom(a).localeCompare(nom(b)), relev: (a, b) => importancia(b) - importancia(a),
      fav: (a, b) => (F.has(String(b.id)) - F.has(String(a.id))) || a.f.localeCompare(b.f), datos: (a, b) => ((b.m ? 1 : 0) - (a.m ? 1 : 0)) || a.f.localeCompare(b.f)}[u.orden];
    return k ? [...L].sort(k) : L;
  }
  function grupos(L) {
    const u = ui(), g = {}; for (const x of L) (g[x.c] ||= []).push(x);
    let cs = Object.keys(g);
    if (u.orden === 'pais') cs.sort((a, b) => String(paisN(a)).localeCompare(String(paisN(b))) || a.localeCompare(b));
    else if (u.orden === 'comp') cs.sort((a, b) => ((comp(a) || {}).n || a).localeCompare((comp(b) || {}).n || b));
    else cs.sort((a, b) => peso(b) - peso(a) || a.localeCompare(b));
    const abierto = u.plegar === null ? true : !u.plegar;
    return cs.map((c) => { const C = comp(c);
      return `<details class="ag-grp" ${abierto ? 'open' : ''}><summary>${bandera(c)}${ligaIco(c)}<span>${paisN(c) ? esc(String(paisN(c))) + ' · ' : ''}${esc(C ? C.n : c)}</span><small>${g[c].length}</small></summary><div class="ag-lst">${g[c].map((x) => tarjeta(x, false)).join('')}</div></details>`; }).join('');
  }
  const AGRUPA = ['ligas', 'pais', 'comp'];
  function lista(L) {
    if (!L.length) return '';
    return AGRUPA.includes(ui().orden) ? grupos(L) : `<div class="ag-lst">${ordenar(L).map((x) => tarjeta(x, true)).join('')}</div>`;
  }
  const ORD = [['ligas', 'Principales ligas'], ['hora', 'Hora de inicio'], ['pais', 'País'], ['comp', 'Competición'], ['alfa', 'Orden alfabético'], ['fav', 'Favoritos primero'], ['relev', 'Relevancia deportiva'], ['datos', 'Con estadísticas primero']];
  const selOrden = () => `<span class="ag-ctl"><label class="ag-ordl"><span>Ordenar por</span> <select data-agord aria-label="Ordenar por">${ORD.map(([k, t]) => `<option value="${k}" ${ui().orden === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${AGRUPA.includes(ui().orden) ? `<button class="btn sm" data-agpleg="1">${ui().plegar ? 'Expandir todas' : 'Contraer todas'}</button>` : ''}</span>`;
  /* V11: universo de la lista (cuántas competiciones y cuántos con estimación del modelo) */
  const universo = (L) => { const c = new Set(L.map((x) => x.c)).size, m = L.filter((x) => x.m && x.m.p1 != null).length; return `· ${nf(c)} ${c === 1 ? 'competición' : 'competiciones'} · ${nf(m)} con estimación`; };
  /* una sola línea de orientación arriba de la lista (FAVIO: "poco orientativo") */
  const GUIA = '<p class="ag-guia">Tocá un partido para ver su análisis. <span>1 · X · 2 = probabilidad del modelo, no son cuotas.</span></p>';
  function motivo(L, txt) {
    const prox = L.filter(porJugar).slice(0, 4);
    return `<div class="vacio">${txt}${prox.length ? ' Los próximos:' : ''}</div>${prox.length ? `<div class="ag-lst">${prox.map((x) => tarjeta(x, true)).join('')}</div>` : ''}`;
  }

  /* ---------- Destacados ---------- */
  function ppg() {
    if (S._agppg && S._agppg.n === (S.P || []).length) return S._agppg.v;
    const v = {}, ult = {}; for (const p of S.P || []) ult[p.c] = Math.max(ult[p.c] || 0, p.t);
    for (const p of S.P || []) if (fin(p) && p.t === ult[p.c]) for (const [id, gf, gc] of [[p.l, p.gl, p.gv], [p.v, p.gv, p.gl]]) { const o = v[id] ||= {pj: 0, pts: 0}; o.pj++; o.pts += gf > gc ? 3 : gf === gc ? 1 : 0; }
    S._agppg = {n: (S.P || []).length, v}; return v;
  }
  function importancia(x) {
    const T = ppg(), f = (id) => (T[id] && T[id].pj >= 3 ? T[id].pts / T[id].pj : 1.3);
    const nivel = (f(x.l) + f(x.v)) / 6, parejo = x.m && x.m.p1 != null ? 1 - Math.abs(x.m.p1 - x.m.p2) : 0.5;
    return peso(x.c) * (0.6 + nivel) + 0.25 * parejo;
  }
  function tendencias(L) {
    const cs = [...new Set(L.filter(porJugar).map((x) => x.c))].sort((a, b) => peso(b) - peso(a));
    const ult = {}; for (const p of S.P || []) ult[p.c] = Math.max(ult[p.c] || 0, p.t);
    return cs.map((c) => { const J = (S.P || []).filter((p) => p.c === c && p.t === ult[c] && fin(p)); if (J.length < 20) return '';
      const n = J.length, l1 = J.filter((p) => p.gl > p.gv).length / n, emp = J.filter((p) => p.gl === p.gv).length / n, gol = J.reduce((s, p) => s + p.gl + p.gv, 0) / n,
        o25 = J.filter((p) => p.gl + p.gv > 2).length / n, amb = J.filter((p) => p.gl > 0 && p.gv > 0).length / n, C = comp(c);
      return `<div class="ag-tn"><div class="ag-tnh">${bandera(c)}${ligaIco(c)}<b>${esc(C ? C.n : c)}</b><small>${nf(n)} partidos de esta temporada</small></div>
        <div class="ag-tnd"><span><i>Gana local</i><b>${pct(l1)}</b></span><span><i>Empates</i><b>${pct(emp)}</b></span><span><i>Goles por partido</i><b>${nf(gol, 2)}</b></span><span><i>Más de 2,5</i><b>${pct(o25)}</b></span><span><i>Ambos marcan</i><b>${pct(amb)}</b></span></div></div>`; }).join('');
  }
  function destacados(L) {
    const F = L.filter((x) => !fin(x) && new Date(x.f).getTime() > Date.now() - 2 * 36e5), hoy = F.filter((x) => enVent(x, 'hoy'));
    const pool = hoy.length >= 6 ? hoy : F.filter((x) => new Date(x.f).getTime() <= Date.now() + 48 * 36e5);
    const top = [...(pool.length ? pool : F.slice(0, 20))].sort((a, b) => importancia(b) - importancia(a)).slice(0, 8).sort((a, b) => a.f.localeCompare(b.f));
    return `<div class="sub ag-sub">${top.length === 1 ? (pool === hoy ? 'El partido más importante de hoy.' : 'El partido más importante de las próximas 48 horas.') : (pool === hoy ? `Los ${top.length} partidos más importantes de hoy.` : `Los ${top.length} partidos más importantes de las próximas 48 horas.`)} <details class="ag-cri"><summary>¿Cómo los elegimos?</summary>Criterio fijo: el peso de la competición, el nivel de los dos equipos en esta temporada (puntos por partido) y qué tan parejo es el partido según el modelo.</details></div>${GUIA}
      <div class="ag-lst">${top.map((x) => tarjeta(x, true)).join('') || '<div class="vacio">No hay partidos próximos en la base.</div>'}</div>
      <h2 class="ag-h2">Tendencia por liga ${tag('calc')}</h2><div class="ag-tns">${tendencias(L)}</div>
      <p class="nota">Liga Profesional Argentina: todavía no la cubrimos, porque la fuente gratuita (football-data.org) no la incluye. Se suma cuando tengamos una fuente con permiso de uso.</p>`;
  }

  /* ---------- pestañas ---------- */
  function enVivo(L) {
    const E = L.filter(enJuego);
    return `<p class="sub">Partidos que ya empezaron y todavía no tienen resultado en nuestra base. ${tag('pend')}</p>${E.length ? lista(E) : motivo(L, 'No hay partidos en juego de las competiciones que cubrimos.')}
      <p class="nota">${window.ADX && window.ADX.vivoAFHora && window.ADX.vivoAFHora() ? 'Marcador y minuto en vivo de API-Football: se actualizan solos cada 1 minuto.' : 'Todavía no hay datos minuto a minuto: el plan gratuito de football-data.org no los incluye. El resultado aparece en la próxima actualización (cada 3 horas).'}</p>`;
  }
  function proximos(L) {
    const u = ui(); if (!u.vent || !VENT.some(([k]) => k === u.vent)) u.vent = L.some((x) => enVent(x, 'hoy')) ? 'hoy' : '24h';
    const sel = L.filter((x) => enVent(x, u.vent, u.fecha)), cnt = (k) => (k === 'fecha' ? '' : L.filter((x) => enVent(x, k)).length);
    const hoyL = diaL(new Date()), max = diaL(new Date(Date.now() + 9 * 864e5));
    const porque = u.vent === 'fecha' && !u.fecha ? 'Elegí una fecha en el calendario.' : 'No hay partidos en este período. Puede ser fecha FIFA o fin de temporada.';
    return `<div class="chips ag-chips" role="group" aria-label="Cuándo">${VENT.map(([k, t]) => `<button class="chip" data-agvent="${k}" aria-pressed="${u.vent === k}">${esc(t)}${cnt(k) !== '' ? ` <small>${cnt(k)}</small>` : ''}</button>`).join('')}</div>
      ${u.vent === 'fecha' ? `<label class="ag-ordl">Fecha <input type="date" data-agfecha min="${hoyL}" max="${max}" value="${esc(u.fecha || '')}"></label>` : ''}
      <div class="ag-bar"><span class="sub">${nf(sel.length)} partidos <small class="ag-uni">${universo(sel)}</small></span>${selOrden()}</div>${sel.length ? GUIA + lista(sel) : motivo(L, porque)}`;
  }
  function resultados(L) {
    const u = ui(), sel = L.filter((x) => enRes(x, u.res)).reverse(), cnt = (k) => L.filter((x) => enRes(x, k)).length;
    const conM = sel.filter((x) => x.m && x.m.p1 != null), ac = conM.filter((x) => { const q = [x.m.p1, x.m.px, x.m.p2], r = x.gl > x.gv ? 0 : x.gl === x.gv ? 1 : 2; return q[r] === Math.max(...q); }).length;
    return `<div class="chips ag-chips" role="group" aria-label="Período">${RES.map(([k, t]) => `<button class="chip" data-agres="${k}" aria-pressed="${u.res === k}">${esc(t)} <small>${cnt(k)}</small></button>`).join('')}</div>
      ${conM.length ? `<p class="sub">${tag('ver')} Resultados de football-data.org. El resultado más probable según el modelo antes del partido se dio en ${nf(ac)} de ${nf(conM.length)} partidos (${pct(ac / conM.length)}). El recuadro verde marca lo que pasó.</p>` : ''}
      <div class="ag-bar"><span class="sub">${nf(sel.length)} partidos</span>${selOrden()}</div>${sel.length ? GUIA + lista(sel) : '<div class="vacio">No hay resultados de las competiciones que cubrimos en este período.</div>'}`;
  }
  function competencias(L) {
    const g = {}; for (const x of L.filter(porJugar)) (g[x.c] ||= []).push(x);
    const cs = (S.C || []).map((C) => C.c).sort((a, b) => peso(b) - peso(a));
    return `<p class="sub">Próximos partidos de cada competición (10 días). Tocá una para desplegarla.</p>${cs.map((c) => { const C = comp(c), xs = g[c] || [];
      return `<details class="ag-grp"><summary>${bandera(c)}${ligaIco(c)}<span>${paisN(c) ? esc(String(paisN(c))) + ' · ' : ''}${esc(C.n)}</span><small>${xs.length}</small></summary><div class="ag-lst">${xs.map((x) => tarjeta(x, false)).join('') || '<div class="vacio">Sin partidos en los próximos 10 días.</div>'}</div><p class="ag-ver"><a href="#competicion-${c}">Tabla y estadísticas de ${esc(C.n)} →</a></p></details>`; }).join('')}
      <p class="nota">Cobertura actual: 10 competiciones de football-data.org (plan gratuito). La estructura ya admite más ligas, copas, selecciones, femenino y juveniles; se suman a medida que tengamos fuentes con permiso de uso.</p>`;
  }
  function favoritos(L) {
    const F = favs(), sel = L.filter((x) => F.has(String(x.id)));
    return `<p class="sub">Los partidos que marcaste con ☆. Se guardan en este navegador.</p>${sel.length ? lista(sel) : '<div class="vacio">Todavía no marcaste partidos. Tocá la estrella ☆ de cualquier partido para guardarlo acá.</div>'}`;
  }

  const TABS = [['destacados', 'Destacados'], ['envivo', 'En vivo'], ['proximos', 'Próximos'], ['resultados', 'Resultados'], ['competencias', 'Competiciones'], ['favoritos', 'Favoritos']];
  V.partidos = () => {
    const u = ui(), L = agenda(); if (!TABS.some(([k]) => k === u.tab)) u.tab = 'destacados';
    const hub = typeof A.selectorHub === 'function' ? A.selectorHub('partidos') : '';
    const cuerpo = {envivo: enVivo, proximos: proximos, resultados: resultados, competencias: competencias, favoritos: favoritos}[u.tab] || destacados;
    const nVivo = L.filter(enJuego).length;
    return `<h1 class="ag-h1">Partidos</h1><div class="ag-tabs" role="tablist">${TABS.map(([k, t]) => `<button role="tab" data-agtab="${k}" aria-selected="${u.tab === k}">${t}${k === 'envivo' && nVivo ? ` <small>${nVivo}</small>` : ''}</button>`).join('')}</div>
      ${cuerpo(L)}
      <p class="nota ag-pie">${tag('est')} = probabilidad del modelo propio de AnalyticData (modelo v2) antes del partido; no son cuotas ni recomendaciones. Fuentes: football-data.org (actualizado cada 3 horas) y el calendario diario de The Odds API. Horarios en tu zona. ¿Querés elegir partidos al azar y jugar a ciegas? Está en el <a href="#jugar">Simulador</a>.</p>`;
  };
  /* el juego a ciegas (con los botones al azar) vive ahora en el Simulador */
  V.jugar = (...a) => { const h = vJugar(...a), k = h.indexOf('<h1>Partidos</h1>');
    return `<nav class="migas"><a href="#simulador">Simulador</a><span>›</span><span>Jugar a ciegas</span></nav><h1>Jugar a ciegas</h1>${k >= 0 ? h.slice(k + '<h1>Partidos</h1>'.length) : h}`; };
  const vSim = V.simulador;
  if (typeof vSim === 'function') V.simulador = (...a) => `<a class="hy-ban ag-jug" href="#jugar"><b>Jugar a ciegas</b><span>Elegí 5, 10, 20, 50 o 100 partidos al azar y compará tu intuición con el modelo →</span></a>` + vSim(...a);

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-agtab],[data-agvent],[data-agres],[data-agfav],[data-agpleg]'); if (!b) return;
    const u = ui(), d = b.dataset;
    if (d.agtab) u.tab = d.agtab; if (d.agvent) u.vent = d.agvent; if (d.agres) u.res = d.agres;
    if (d.agpleg) u.plegar = !u.plegar;
    if (d.agfav) { const F = favs(); F.has(d.agfav) ? F.delete(d.agfav) : F.add(d.agfav); LS.set('agfav', [...F]); }
    guardar(); A.rerender();
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t.matches || !t.matches('[data-agord],[data-agfecha]')) return;
    const u = ui(); if (t.matches('[data-agord]')) u.orden = t.value; else u.fecha = t.value; guardar(); A.rerender();
  });

  const I = window.ADI18N;
  if (I && I.frases) {
    const T = (es, en) => { let src = '^'; for (const q of es.split(/(\{n\}|\{t\})/)) src += q === '{n}' ? '([−+-]?[\\d.,]+)' : q === '{t}' ? '(.+?)' : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); let k = 0; return [new RegExp(src + '$'), en.replace(/\{[nt]\}/g, () => '$' + (++k))]; };
    const crit = ' entre las competiciones que cubrimos. Criterio fijo: el peso de la competición, el nivel de los dos equipos en esta temporada (puntos por partido) y qué tan parejo es el partido según el modelo.';
    const critEn = ' in the competitions we cover. Fixed criterion: the weight of the competition, both teams\' level this season (points per match) and how even the match is according to the model.';
    I.frases('en', {'producción': 'production', 'Destacados': 'Featured', 'En vivo': 'Live', 'Próximos': 'Upcoming', 'Resultados': 'Results', 'Competiciones': 'Competitions', 'Favoritos': 'Favourites',
      'Próximas 3 h': 'Next 3 h', '7 días': '7 days', 'Elegir fecha': 'Pick a date', 'Hoy': 'Today', 'Mañana': 'Tomorrow', 'Ayer': 'Yesterday', 'Últimos 3 días': 'Last 3 days', 'Últimos 7 días': 'Last 7 days',
      'Ordenar por': 'Sort by', 'Principales ligas': 'Top leagues', 'Hora de inicio': 'Kick-off time', 'País': 'Country', 'Competición': 'Competition', 'Orden alfabético': 'Alphabetical', 'Favoritos primero': 'Favourites first',
      'Relevancia deportiva': 'Sporting relevance', 'Con estadísticas primero': 'With stats first', 'Expandir todas': 'Expand all', 'Contraer todas': 'Collapse all', 'Fecha': 'Date',
      'Final': 'Full time', 'Empezado': 'Started', 'Sin resultado aún': 'No result yet', 'Análisis completo →': 'Full analysis →', 'Calendario de The Odds API · sin análisis todavía': 'The Odds API calendar · no analysis yet',
      'Guardar en favoritos': 'Save to favourites', 'Sin estimación': 'No estimate', 'Los 8 partidos más importantes de hoy.': 'The 8 most important matches today.', 'El partido más importante de hoy.': 'The most important match today.', 'El partido más importante de las próximas 48 horas.': 'The most important match in the next 48 hours.', 'Los 8 partidos más importantes de las próximas 48 horas.': 'The 8 most important matches in the next 48 hours.', '¿Cómo los elegimos?': 'How do we pick them?', 'Criterio fijo: el peso de la competición, el nivel de los dos equipos en esta temporada (puntos por partido) y qué tan parejo es el partido según el modelo.': 'Fixed criterion: the weight of the competition, both teams\' level this season (points per match) and how even the match is according to the model.', 'Los próximos:': 'Next ones:', 'No hay partidos en este período. Puede ser fecha FIFA o fin de temporada.': 'No matches in this period. It may be an international break or the end of the season.', 'Tocá un partido para ver su análisis.': 'Tap a match to see its analysis.', '1 · X · 2 = probabilidad del modelo, no son cuotas.': '1 · X · 2 = model probability, not odds.', 'Empezó': 'Started', 'ET': 'HT', 'Quitar de favoritos': 'Remove from favourites',
      'Dato verificado': 'Verified data', 'Estadística calculada': 'Calculated statistic', 'Estimación del modelo': 'Model estimate', 'Simulación': 'Simulation', 'Pendiente de actualización': 'Pending update', 'No disponible': 'Not available', 'Demostración': 'Demo',
      'Sin estimación: falta historia de alguno de los equipos en nuestra base.': 'No estimate: one of the teams lacks history in our database.',
      'Estos son los próximos que tenemos:': 'These are the next ones we have:', 'Elegí una fecha en el calendario.': 'Pick a date in the calendar.',
      'No hay partidos de las competiciones que cubrimos en este período (las ligas pueden estar en pausa por fecha FIFA o por fin de temporada).': 'No matches in the competitions we cover in this period (leagues may be paused for an international break or the end of the season).',
      'No hay partidos en juego de las competiciones que cubrimos.': 'No matches in play in the competitions we cover.',
      'Partidos que ya empezaron y todavía no tienen resultado en nuestra base.': 'Matches that have started and have no result in our database yet.',
      'Todavía no hay datos minuto a minuto: el plan gratuito de football-data.org no los incluye. El resultado aparece en la próxima actualización (cada 3 horas).': 'No minute-by-minute data yet: the free football-data.org plan does not include it. The result appears at the next update (every 3 hours).',
      'No hay resultados de las competiciones que cubrimos en este período.': 'No results in the competitions we cover in this period.',
      ['Los partidos más importantes de hoy' + crit]: 'The most important matches today' + critEn, ['Los partidos más importantes de las próximas 48 horas' + crit]: 'The most important matches in the next 48 hours' + critEn,
      'Tendencia por liga': 'Trend by league', 'Gana local': 'Home win', 'Empates': 'Draws', 'Goles por partido': 'Goals per match', 'Más de 2,5': 'Over 2.5', 'Ambos marcan': 'Both score',
      'Liga Profesional Argentina: todavía no la cubrimos, porque la fuente gratuita (football-data.org) no la incluye. Se suma cuando tengamos una fuente con permiso de uso.': 'Argentine Liga Profesional: not covered yet, because the free source (football-data.org) does not include it. It will be added once we have a source with usage rights.',
      'Próximos partidos de cada competición (10 días). Tocá una para desplegarla.': 'Upcoming matches in each competition (10 days). Tap one to expand it.', 'Sin partidos en los próximos 10 días.': 'No matches in the next 10 days.',
      'Cobertura actual: 10 competiciones de football-data.org (plan gratuito). La estructura ya admite más ligas, copas, selecciones, femenino y juveniles; se suman a medida que tengamos fuentes con permiso de uso.': 'Current coverage: 10 competitions from football-data.org (free plan). The structure already supports more leagues, cups, national teams, women\'s and youth football; they are added as we get sources with usage rights.',
      'Los partidos que marcaste con ☆. Se guardan en este navegador.': 'Matches you starred ☆. Saved in this browser.', 'Todavía no marcaste partidos. Tocá la estrella ☆ de cualquier partido para guardarlo acá.': 'You have not starred any match yet. Tap the ☆ on any match to save it here.',
      'No hay partidos próximos en la base.': 'No upcoming matches in the database.', 'Jugar a ciegas': 'Blind game', 'Elegí 5, 10, 20, 50 o 100 partidos al azar y compará tu intuición con el modelo →': 'Pick 5, 10, 20, 50 or 100 random matches and compare your intuition with the model →',
      'Modelo v2: Dixon-Coles + Elo + momento, calibrado · modelo actual': 'Model v2: Dixon-Coles + Elo + momentum, calibrated · current model'});
    if (I.patrones) I.patrones('en', [T('{n} partidos de esta temporada', '{n} matches this season'), T('Tabla y estadísticas de {t} →', '{t} table and stats →'), T('{n} partidos', '{n} matches'), T('Los {n} partidos más importantes de hoy.', 'The {n} most important matches today.'), T('Los {n} partidos más importantes de las próximas 48 horas.', 'The {n} most important matches in the next 48 hours.'), T('· {n} competiciones · {n} con estimación', '· {n} competitions · {n} with estimate'), T('· {n} competición · {n} con estimación', '· {n} competition · {n} with estimate'), T('Análisis completo: {t}', 'Full analysis: {t}'),
      T('Combinado ({n}% Poisson + {n}% Elo) · modelo anterior', 'Combined ({n}% Poisson + {n}% Elo) · previous model'),
      T('Resultados de football-data.org. El resultado más probable según el modelo antes del partido se dio en {n} de {n} partidos ({t}). El recuadro verde marca lo que pasó.', 'Results from football-data.org. The most likely result according to the pre-match model happened in {n} of {n} matches ({t}). The green box marks what happened.')]);
  }

  const st = document.createElement('style');
  st.textContent = `.ag-h1{margin:4px 0 8px}
.ag-tabs{display:flex;gap:2px;padding:3px;border-radius:12px;background:var(--dv-s1,#0B0E13);border:1px solid var(--dv-borde-suave,#1C222C);margin:0 0 10px;overflow-x:auto;scrollbar-width:none}
.ag-tabs button{flex:1 0 auto;border:0;background:none;color:var(--dv-tx2,#B9C2D0);font:600 13.5px Inter,sans-serif;padding:8px 12px;border-radius:9px;cursor:pointer;min-height:44px;white-space:nowrap}
.ag-tabs button[aria-selected=true]{background:var(--cy,#00E5FF);color:#001018}.ag-tabs small{font-size:11px;opacity:.8}
.ag-chips{margin-bottom:6px}.ag-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:2px 0 6px}.ag-bar .sub{margin:0}
.ag-ctl{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ag-ordl span{white-space:nowrap;flex:none}.ag-ordl select{max-width:200px}@media(max-width:520px){.ag-ordl>span{display:none}.ag-ordl select{max-width:170px}}.ag-ordl{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--dv-tx2,#B9C2D0)}.ag-ordl select,.ag-ordl input{background:var(--dv-s1,#0B0E13);color:#fff;border:1px solid var(--dv-borde,#262E3A);border-radius:8px;padding:6px 8px;font-size:13px;min-height:44px}
.ag-tools{display:flex;justify-content:flex-end;margin:0 0 4px}.btn.sm{padding:5px 10px;min-height:44px;font-size:12.5px}
.ag-sub{margin:0 0 6px}.ag-cri{display:inline}.ag-cri>summary{display:inline-flex;align-items:center;min-height:32px;cursor:pointer;color:var(--cy,#00E5FF);font-size:12.5px}.ag-cri[open]{display:block;font-size:12.5px;color:var(--dv-tx2,#B9C2D0)}
.ag-uni{font-size:11.5px;color:var(--dv-tx3,#8E99AA)}
.ag-guia{margin:0 0 8px;font-size:12.5px;color:var(--dv-tx2,#B9C2D0);line-height:1.35}.ag-guia span{color:var(--dv-tx3,#8E99AA)}
/* lista: filas compactas dentro de un bloque negro por liga */
.ag-lst{display:grid;grid-template-columns:1fr;gap:0;background:var(--dv-s1,#0B0E13);border:1px solid var(--dv-borde-suave,#1C222C);border-radius:12px;overflow:hidden}
@media(min-width:760px){.ag-lst{grid-template-columns:repeat(2,minmax(0,1fr))}.ag-lst>.ag-card{border-right:1px solid var(--dv-borde-suave,#1C222C)}}@media(min-width:1280px){.ag-lst{grid-template-columns:repeat(3,minmax(0,1fr))}}
.ag-card{display:grid;grid-template-columns:minmax(0,1fr) auto 36px;align-items:center;gap:5px;padding:6px 2px 6px 6px;background:var(--dv-s1,#0B0E13);border-bottom:1px solid var(--dv-borde-suave,#1C222C);min-width:0;min-height:56px}
.ag-card.vivo{box-shadow:inset 3px 0 0 #2EE6A6}
.ag-ir{display:grid;grid-template-columns:40px minmax(0,1fr);align-items:center;gap:6px;color:inherit;text-decoration:none;min-width:0;min-height:44px;border-radius:8px}
a.ag-ir:hover .ag-nm,a.ag-ir:focus-visible .ag-nm{color:var(--cy,#00E5FF)}a.ag-ir:focus-visible{outline:2px solid var(--cy,#00E5FF);outline-offset:2px}
.ag-ir.sin .ag-nm{color:var(--dv-tx2,#B9C2D0)}
.ag-t{display:flex;flex-direction:column;align-items:center;text-align:center;line-height:1.15}.ag-t b{font:700 13px Inter,sans-serif;font-variant-numeric:tabular-nums;color:var(--dv-tx,#F2F5FA)}
.ag-t small{font-size:10.5px;color:var(--dv-tx3,#8E99AA);white-space:nowrap}.ag-t small.vv{color:#2EE6A6;font-weight:700}
.ag-eqs{display:flex;flex-direction:column;gap:3px;min-width:0}
.ag-e{display:flex;align-items:center;gap:5px;min-width:0;font-weight:600;font-size:13px;line-height:1.2}
.ag-nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ag-g{font:800 14px Inter,sans-serif;font-variant-numeric:tabular-nums;min-width:14px;text-align:right}.ag-g.vv{color:#2EE6A6}
.ag-cr{width:18px;height:18px;flex:0 0 18px;object-fit:contain;display:inline-block}
.ag-lgm{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--dv-tx3,#8E99AA);min-width:0}.ag-lgm span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ag-lgm .flag{width:14px;height:10px}
.ag-li{width:16px;height:16px;object-fit:contain;flex:0 0 16px}
.ag-fav{border:0;background:none;color:var(--dv-tx3,#8E99AA);font-size:18px;line-height:1;cursor:pointer;width:36px;min-height:44px;border-radius:8px;padding:0}.ag-fav[aria-pressed=true]{color:#fbbf24}
.ag-1x2{display:grid;grid-template-columns:repeat(3,42px);gap:3px}@media(min-width:420px){.ag-1x2{grid-template-columns:repeat(3,46px)}}
.ag-op{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:3px 2px 5px;border-radius:7px;background:var(--dv-s2,#12161D);border:1px solid var(--dv-borde-suave,#1C222C);overflow:hidden;font-size:12.5px;min-height:44px;line-height:1.1}
.ag-op i{font-style:normal;color:var(--dv-tx3,#8E99AA);font-size:10.5px}.ag-op b{font-variant-numeric:tabular-nums;z-index:1;font-size:12.5px}.ag-op em{position:absolute;left:0;bottom:0;height:2px;background:#3A4656}
.ag-op.max{border-color:#0E7C8C}.ag-op.max b{color:var(--cy,#00E5FF)}button.ag-op{font:inherit;color:inherit;cursor:pointer;width:100%}button.ag-op:hover{border-color:var(--cy,#00E5FF)}.ag-op.sel{border-color:#22C55E;background:#22C55E26;box-shadow:inset 0 0 0 1px #22C55E}.ag-op.sel i{color:#22C55E}.ag-op.max em{background:var(--cy,#00E5FF)}.ag-op.ok{border-color:#22C55E;background:#22C55E1a}
.ag-sin{font-size:11px;color:var(--dv-tx3,#8E99AA);width:132px;text-align:center}
@media(max-width:359px){.ag-1x2{grid-template-columns:repeat(3,36px);gap:2px}.ag-op b{font-size:12px}.ag-sin{width:112px}.ag-ir{grid-template-columns:36px minmax(0,1fr);gap:4px}.ag-t b{font-size:12px}.ag-fav{width:28px}.ag-card{grid-template-columns:minmax(0,1fr) auto 28px;gap:3px;padding-left:4px}.ag-e{font-size:12.5px;gap:4px}.ag-cr{width:16px;height:16px;flex-basis:16px}}
.ag-grp{margin:0 0 10px}.ag-grp>summary{display:flex;align-items:center;gap:7px;cursor:pointer;padding:6px 4px;font-weight:700;font-size:14px;list-style:none;min-height:44px}
.ag-grp>summary::-webkit-details-marker{display:none}.ag-grp>summary .flag{width:18px;height:13px}.ag-grp>summary>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ag-grp>summary small{margin-left:auto;color:var(--dv-tx3,#8E99AA);font-weight:600}.ag-grp>summary::after{content:'▾';color:var(--dv-tx3,#8E99AA)}.ag-grp[open]>summary::after{content:'▴'}
.ag-ver{margin:4px 0 10px}.ag-ver a{color:var(--cy,#00E5FF)}
.ag-lst>.vacio{grid-column:1/-1;margin:0;border:0}
.ag-h2{margin:16px 0 8px;font-size:18px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ag-tns{display:grid;grid-template-columns:1fr;gap:6px}@media(min-width:900px){.ag-tns{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ag-tn{background:var(--dv-s1,#0B0E13);border:1px solid var(--dv-borde-suave,#1C222C);border-radius:12px;padding:8px 10px}.ag-tnh{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ag-tnh small{color:#8c9ab6;font-size:11.5px}.ag-tnh .flag{width:16px;height:12px}
.ag-tnd{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:4px}.ag-tnd span{display:flex;flex-direction:column;font-size:10.5px;color:#8c9ab6;min-width:0}.ag-tnd b{color:#fff;font-size:14px}.ag-tnd i{font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dtag{display:inline-block;font:600 10.5px Inter,sans-serif;padding:2px 7px;border-radius:999px;border:1px solid;vertical-align:middle;white-space:nowrap}
.dtag-ver{color:#4ade80;border-color:#22C55E66}.dtag-calc{color:#7dd3fc;border-color:#38bdf866}.dtag-est{color:#c4b5fd;border-color:#8b5cf666}.dtag-sim{color:#f9a8d4;border-color:#ec489966}.dtag-pend{color:#fbbf24;border-color:#f59e0b66}.dtag-nd{color:#94a3b8;border-color:#64748b66}.dtag-demo{color:#fca5a5;border-color:#ef444466}
.ag-pie{margin-top:14px}.ag-jug{margin-bottom:12px}
.rapidos .btn{padding:6px 10px;min-height:36px;font-size:13px}@media(max-width:760px){.rapidos{gap:6px}.rapidos .btn{padding:5px 9px;font-size:12.5px}}`;
  document.head.appendChild(st);
})();
