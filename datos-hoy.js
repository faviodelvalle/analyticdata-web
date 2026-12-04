/* DATOS REALES DE HOY · AD Analytics (pedido de FAVIO, 2026-12-04)
   1) ADX.cifrasBase(): cantidades exactas de lo que la web tiene cargado, con fuente y período (para la portada y Fuentes).
   2) Inventario exacto por competición en #fuentes, con la fecha de los datos y cuántos días tienen.
   3) #hoy: todos los partidos del día que conocemos: los de la base (football-data.org) y los del calendario de
      The Odds API (plan gratuito) que todavía no están en la base. Nada se inventa: si no hay resultado, no se muestra. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V) return;
  const {S, V, esc} = A;
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const nf = (x) => (x == null ? '—' : Number(x).toLocaleString(loc()));
  const dia = (iso) => (iso ? new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso).toLocaleDateString(loc(), {day: '2-digit', month: '2-digit', year: 'numeric'}) : '—');
  const hora = (iso) => new Date(iso).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const fin = (p) => p.st === 'FINISHED' && p.gl != null;
  const prog = (p) => ['SCHEDULED', 'TIMED', 'POSTPONED'].includes(p.st);
  const isoGen = () => { const m = String(S.gen || '').match(/^(\d{4}-\d{2}-\d{2})(?: (\d{2}:\d{2}))?/); return m ? `${m[1]}T${m[2] || '00:00'}:00Z` : null; };
  const diasDesde = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 864e5) : null);
  const tempTxt = (c, t) => (c === 'BSA' ? String(t) : `${t}/${String(t + 1).slice(2)}`);
  const nomEq = (id) => esc((S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || '');
  const crest = (id) => { const e = S.E && S.E[id]; return e && e.e ? `<img class="crest sm" src="${esc(e.e)}" alt="" loading="lazy">` : ''; };

  function cifras() {
    const P = S.P || [], jug = P.filter(fin), adj = P.filter((p) => p.st === 'AWARDED');
    const fechasJ = jug.map((p) => p.f).sort();
    const SEL = S.SEL;
    return {
      clubes: {total: P.length, jugados: jug.length, adjudicados: adj.length, programados: P.filter(prog).length, competiciones: (S.C || []).length,
        temporadas: [...new Set(P.map((p) => p.t))].sort(), primero: fechasJ[0] || null, ultimoJugado: fechasJ.at(-1) || null,
        datosAl: isoGen(), dias: diasDesde(isoGen()), fuente: 'football-data.org (plan gratuito)'},
      selecciones: SEL && SEL.P ? {enLaWeb: SEL.P.length, desde: SEL.desde, ultimo: SEL.ultimo, historicoElo: +SEL.total_historico || null, torneos: (SEL.torneos || []).length,
        fuente: 'martj42/international_results (CC0)'} : null,
      cuotas: S.CU && S.CU.eventos ? {eventos: S.CU.eventos.length, generado: S.CU.generado || null, fuente: 'The Odds API (plan gratuito)'} : null,
      mundial2018: {partidos: 64, fuente: 'Wyscout abierto (CC BY 4.0)'}
    };
  }
  A.cifrasBase = cifras;

  /* ---------- inventario exacto en #fuentes ---------- */
  function inventario() {
    const k = cifras(), c = k.clubes, P = S.P || [];
    const filas = (S.C || []).map((C) => {
      const ps = P.filter((p) => p.c === C.c), j = ps.filter(fin).map((p) => p.f).sort(), pr = ps.filter(prog).map((p) => p.f).sort();
      const temps = [...new Set(ps.map((p) => p.t))].sort().map((t) => tempTxt(C.c, t)).join(', ');
      return `<tr><td><b>${esc(C.n)}</b></td><td>${temps}</td><td>${nf(ps.length)}</td><td>${nf(j.length)}</td><td>${nf(pr.length)}</td><td>${dia(j[0])}</td><td>${dia(j.at(-1))}</td><td>${pr.length ? dia(pr[0]) : '—'}</td></tr>`;
    }).join('');
    const viejo = c.dias != null && c.dias >= 1;
    const s = k.selecciones;
    return `<section class="pan" id="inventario" style="margin-top:12px"><h2 style="margin-top:0">Qué datos tenemos hoy (cantidades exactas)</h2>
      <div class="alerta ${viejo ? 'warn' : 'ok'}">Partidos de clubes: datos al <b>${dia(c.datosAl)}</b>${c.dias != null ? ` (hace ${c.dias} ${c.dias === 1 ? 'día' : 'días'})` : ''}. ${viejo ? 'La actualización diaria automática se activa cuando esté guardada la clave gratuita de football-data.org.' : 'Al día.'}</div>
      <div class="akg"><div class="ak"><span>Clubes · ${c.competiciones} competiciones</span><b>${nf(c.total)}</b><small>partidos de las temporadas ${c.temporadas.join(', ')}: ${nf(c.jugados)} jugados, ${nf(c.adjudicados)} adjudicados, ${nf(c.programados)} programados</small></div>
      <div class="ak"><span>Selecciones · en la web</span><b>${s ? nf(s.enLaWeb) : '…'}</b><small>${s ? `partidos desde ${dia(s.desde)} hasta ${dia(s.ultimo)}; el Elo usa ${nf(s.historicoElo)} desde 1872` : 'cargando'}</small></div>
      <div class="ak"><span>Cuotas de referencia</span><b>${k.cuotas ? nf(k.cuotas.eventos) : '—'}</b><small>partidos próximos con cuota · The Odds API</small></div>
      <div class="ak"><span>Mundial 2018 con jugadas</span><b>64</b><small>partidos con eventos y coordenadas · Wyscout abierto</small></div></div>
      <p class="sub" style="margin-top:10px">Por qué hay más partidos de selecciones que de clubes: la base de selecciones junta todos los partidos internacionales del mundo desde 2010 (más de 200 selecciones), y la de clubes tiene 10 competiciones desde 2024. Son períodos y coberturas distintas.</p>
      <div class="scroll"><table class="t stack"><thead><tr><th>Competición</th><th>Temporadas</th><th>Partidos</th><th>Jugados</th><th>Programados</th><th>Primer partido</th><th>Último jugado</th><th>Próximo</th></tr></thead><tbody>${filas}</tbody></table></div>
      <p class="nota">Cantidades contadas en este momento sobre los datos cargados; no son estimaciones. Fuente de clubes: ${esc(c.fuente)}.</p></section>`;
  }
  const vF = V.fuentes;
  if (typeof vF === 'function') V.fuentes = (...a) => {
    const h = vF(...a); let inv = '';
    try { if (!S.SEL && A.cargarSel) A.cargarSel(); inv = inventario(); } catch (e) { console.error('inventario', e); }
    const k = h.indexOf('<h2>Casos especiales</h2>');
    return k >= 0 ? h.slice(0, k) + inv + h.slice(k) : h + inv;
  };

  /* ---------- partidos de hoy ---------- */
  const mismoDia = (iso, ref) => new Date(iso).toLocaleDateString('en-CA') === ref.toLocaleDateString('en-CA');
  function partidosDe(ref) {
    const base = (S.P || []).filter((p) => mismoDia(p.f, ref)).map((p) => ({f: p.f, c: p.c, l: p.l, v: p.v, ln: '', vn: '', st: p.st, gl: p.gl, gv: p.gv, id: p.id, base: true}));
    const ids = new Set(base.map((x) => x.id)), par = new Set(base.map((x) => `${x.c}|${x.l}|${x.v}`));
    const extra = ((S.CU && S.CU.eventos) || []).filter((x) => mismoDia(x.f, ref) && !(x.id != null && ids.has(x.id)) && !par.has(`${x.c}|${x.l}|${x.v}`) && !(x.id != null && S.byId && S.byId.get(x.id)))
      .map((x) => ({f: x.f, c: x.c, l: x.l, v: x.v, ln: x.ln, vn: x.vn, st: 'PROG_ODDS', base: false}));
    return [...base, ...extra].sort((a, b) => a.f.localeCompare(b.f) || String(a.c).localeCompare(String(b.c)));
  }
  const ESTADO = {FINISHED: 'Finalizado', AWARDED: 'Adjudicado', TIMED: 'Programado', SCHEDULED: 'Programado', POSTPONED: 'Postergado', SUSPENDED: 'Suspendido', CANCELLED: 'Cancelado', IN_PLAY: 'En juego', PAUSED: 'Entretiempo', PROG_ODDS: 'Programado'};
  function filaHoy(x) {
    const C = (S.C || []).find((c) => c.c === x.c), eq = (id, n) => `${crest(id)}<span>${(id != null && nomEq(id)) || esc(n || '?')}</span>`;
    const ahora = new Date().toISOString(), yaEmpezo = x.f <= ahora;
    const centro = x.gl != null ? `<b>${x.gl} - ${x.gv}</b>` : `<b>${hora(x.f)}</b>`;
    const est = x.gl == null && yaEmpezo && x.st !== 'POSTPONED' ? 'Empezado · resultado pendiente' : ESTADO[x.st] || x.st;
    const fuente = x.base ? 'football-data.org' : 'calendario de The Odds API';
    const cuerpo = `<span class="hy-c">${esc(C ? C.n : x.c)}</span><span class="hy-e l">${eq(x.l, x.ln)}</span><span class="hy-m">${centro}<small>${est}</small></span><span class="hy-e">${eq(x.v, x.vn)}</span><span class="hy-f">${fuente}</span>`;
    return x.base ? `<a class="hy" href="#partido-${x.id}">${cuerpo}</a>` : `<div class="hy">${cuerpo}</div>`;
  }
  V.hoy = () => {
    const hoy = new Date(), L = partidosDe(hoy), k = cifras().clubes;
    const nBase = L.filter((x) => x.base).length, nOdds = L.length - nBase;
    return `<nav class="migas"><a href="#partidos">Partidos</a><span>›</span><span>Hoy</span></nav><h1>Partidos de hoy</h1>
      <p class="sub">${hoy.toLocaleDateString(loc(), {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}, en tu hora local. ${nf(L.length)} partidos de las competiciones que cubrimos: ${nf(nBase)} de nuestra base (football-data.org, datos al ${dia(k.datosAl)}) y ${nf(nOdds)} del calendario diario de The Odds API que todavía no están en la base.</p>
      ${k.dias >= 1 ? `<div class="alerta warn">Los resultados de hoy todavía no entran solos: la base de clubes es del ${dia(k.datosAl)}. Se actualiza todos los días en cuanto esté la clave gratuita de football-data.org.</div>` : ''}
      <div class="hy-l">${L.map(filaHoy).join('') || '<div class="vacio">Hoy no hay partidos de las competiciones que cubrimos.</div>'}</div>
      <p class="nota">No se muestran partidos en vivo minuto a minuto: eso necesita un proveedor con eventos en vivo. Tocá un partido de la base para ver su análisis.</p>`;
  };
  /* acceso desde el inicio de Analytics */
  const vI = V.inicio;
  if (typeof vI === 'function') V.inicio = (...a) => {
    const h = vI(...a);
    try { const n = partidosDe(new Date()).length; return `<a class="hy-ban" href="#hoy"><b>Hoy: ${nf(n)} ${n === 1 ? 'partido' : 'partidos'}</b><span>Ver todos los partidos del día →</span></a>` + h; } catch (e) { return h; }
  };

  const vP = V.partidos;
  if (typeof vP === 'function') V.partidos = (...a) => {
    const h = vP(...a);
    try { const n = partidosDe(new Date()).length; return `<a class="hy-ban" href="#hoy"><b>Hoy: ${nf(n)} ${n === 1 ? 'partido' : 'partidos'}</b><span>Ver todos los partidos del día →</span></a>` + h; } catch (e) { return h; }
  };

  /* inglés (sistema común i18n.js) */
  const I = window.ADI18N;
  if (I && I.frases) {
    const T = (es, en) => { let src = '^'; for (const q of es.split(/(\{n\}|\{t\})/)) src += q === '{n}' ? '([−+-]?[\\d.,]+)' : q === '{t}' ? '(.+?)' : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); let k = 0; return [new RegExp(src + '$'), en.replace(/\{[nt]\}/g, () => '$' + (++k))]; };
    I.frases('en', {'Qué datos tenemos hoy (cantidades exactas)': 'What data we have today (exact counts)', 'Partidos de clubes: datos al': 'Club matches: data as of', 'Al día.': 'Up to date.',
      'Selecciones · en la web': 'National teams · on the site', 'cargando': 'loading', 'Cuotas de referencia': 'Reference odds', 'partidos próximos con cuota · The Odds API': 'upcoming matches with odds · The Odds API',
      'Mundial 2018 con jugadas': '2018 World Cup with events', 'partidos con eventos y coordenadas · Wyscout abierto': 'matches with events and coordinates · open Wyscout',
      'Por qué hay más partidos de selecciones que de clubes: la base de selecciones junta todos los partidos internacionales del mundo desde 2010 (más de 200 selecciones), y la de clubes tiene 10 competiciones desde 2024. Son períodos y coberturas distintas.': 'Why there are more national-team matches than club matches: the national-team database gathers every international match worldwide since 2010 (over 200 national teams), while the club database has 10 competitions since 2024. Different periods and coverage.',
      'Primer partido': 'First match', 'Último jugado': 'Last played', 'Próximo': 'Next', 'Programados': 'Scheduled', 'Jugados': 'Played', 'Temporadas': 'Seasons',
      'Cantidades contadas en este momento sobre los datos cargados; no son estimaciones. Fuente de clubes: football-data.org (plan gratuito).': 'Counted right now on the loaded data; these are not estimates. Club source: football-data.org (free plan).',
      'Partidos de hoy': "Today's matches", 'Hoy': 'Today', 'Finalizado': 'Finished', 'Adjudicado': 'Awarded', 'Programado': 'Scheduled', 'Postergado': 'Postponed', 'Suspendido': 'Suspended', 'Cancelado': 'Cancelled', 'En juego': 'In play', 'Entretiempo': 'Half-time',
      'Empezado · resultado pendiente': 'Started · result pending', 'calendario de The Odds API': 'The Odds API calendar', 'Ver todos los partidos del día →': "See all of today's matches →", 'Hoy: 1 partido': 'Today: 1 match',
      'Hoy no hay partidos de las competiciones que cubrimos.': 'No matches today in the competitions we cover.',
      'No se muestran partidos en vivo minuto a minuto: eso necesita un proveedor con eventos en vivo. Tocá un partido de la base para ver su análisis.': 'Live minute-by-minute matches are not shown: that needs a provider with live events. Tap a match from the database to see its analysis.'});
    if (I.patrones) I.patrones('en', [T('(hace {n} días). La actualización diaria automática se activa cuando esté guardada la clave gratuita de football-data.org.', '({n} days ago). The automatic daily update starts once the free football-data.org key is saved.'),
      T('(hace {n} día). La actualización diaria automática se activa cuando esté guardada la clave gratuita de football-data.org.', '({n} day ago). The automatic daily update starts once the free football-data.org key is saved.'),
      T('Clubes · {n} competiciones', 'Clubs · {n} competitions'), T('partidos de las temporadas {t}: {n} jugados, {n} adjudicados, {n} programados', 'matches from the {t} seasons: {n} played, {n} awarded, {n} scheduled'),
      T('partidos desde {t} hasta {t}; el Elo usa {n} desde 1872', 'matches from {t} to {t}; the Elo uses {n} since 1872'), T('Hoy: {n} partidos', 'Today: {n} matches'),
      T('{t}, en tu hora local. {n} partidos de las competiciones que cubrimos: {n} de nuestra base (football-data.org, datos al {t}) y {n} del calendario diario de The Odds API que todavía no están en la base.', '{t}, in your local time. {n} matches in the competitions we cover: {n} from our database (football-data.org, data as of {t}) and {n} from The Odds API daily calendar not yet in the database.'),
      T('Los resultados de hoy todavía no entran solos: la base de clubes es del {t}. Se actualiza todos los días en cuanto esté la clave gratuita de football-data.org.', "Today's results do not come in automatically yet: the club database is from {t}. It will update every day once the free football-data.org key is saved.")]);
  }

  const st = document.createElement('style');
  st.textContent = `.hy-l{display:flex;flex-direction:column;gap:6px}
.hy{display:grid;grid-template-columns:130px minmax(0,1fr) 120px minmax(0,1fr) 150px;gap:8px;align-items:center;padding:8px 10px;border:1px solid #22304d;border-radius:10px;background:#131D33;color:inherit;text-decoration:none;font-size:13.5px}
a.hy:hover{border-color:var(--cy,#00E5FF)}.hy-c{font-size:12px;color:#b9c6e2}.hy-e{display:flex;gap:6px;align-items:center;min-width:0}.hy-e span{overflow-wrap:anywhere}.hy-e.l{justify-content:flex-end;text-align:right}
.hy-m{display:flex;flex-direction:column;align-items:center;text-align:center}.hy-m b{font:800 16px Inter,sans-serif;font-variant-numeric:tabular-nums}.hy-m small{font-size:11px;color:#8c9ab6}.hy-f{font-size:11px;color:#8c9ab6;text-align:right}
.hy-ban{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 12px;padding:10px 14px;border-radius:12px;border:1px solid #2E4A78;background:linear-gradient(90deg,#0b1a3a,#111827);color:#fff;text-decoration:none}.hy-ban span{color:var(--cy,#00E5FF);font-weight:600;font-size:14px}
@media(max-width:760px){.hy{grid-template-columns:minmax(0,1fr) 92px minmax(0,1fr);font-size:13px}.hy-c{grid-column:1/-1}.hy-f{grid-column:1/-1;text-align:left}}`;
  document.head.appendChild(st);
})();
