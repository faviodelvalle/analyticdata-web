/* LIGAS EN CURSO · AD Analytics (pedido de FAVIO del 2026-12-08, plan Pro de API-Football)
   "Darle prioridad a las ligas que todavía tienen competencia activa dentro de las principales ligas del mundo."
   - data/ligas_hoy.json lo arma build/api_football_ligas.py en la rutina de 3 h: partidos de ayer a +7 días de las
     ligas principales que tienen partidos en esa ventana, con marcador y minuto de lo que se estaba jugando.
   - #hoy pasa a mostrar: En vivo ahora, pestañas Ayer / Hoy / Mañana / 7 días y los partidos agrupados por liga,
     en el orden de prioridad (copas internacionales, 5 grandes, Argentina-Paraguay-Brasil, segundas, copas, otras).
   - Si el partido también está en nuestra base (football-data.org) se enlaza con su análisis. Los de la base que
     API-Football no trae se siguen mostrando abajo, así no se pierde nada de lo anterior.
   - Si el archivo no existe o falla, #hoy queda exactamente como antes (datos-hoy.js). */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V) return;
  const {S, V, esc} = A;
  const vHoyBase = V.hoy;
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const nf = (x) => Number(x).toLocaleString(loc());
  const diaLoc = (d) => d.toLocaleDateString('en-CA');
  const hora = (iso) => new Date(iso).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const VIVO = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP']);
  const FIN = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);
  const EST = {NS: 'Programado', TBD: 'A confirmar', '1H': 'Primer tiempo', HT: 'Entretiempo', '2H': 'Segundo tiempo', ET: 'Alargue', BT: 'Descanso del alargue',
    P: 'Penales', SUSP: 'Suspendido', INT: 'Interrumpido', FT: 'Finalizado', AET: 'Final con alargue', PEN: 'Final por penales', PST: 'Postergado',
    CANC: 'Cancelado', ABD: 'Abandonado', AWD: 'Adjudicado', WO: 'Sin presentación', LIVE: 'En juego'};
  const BASE_C = {39: 'PL', 40: 'ELC', 140: 'PD', 135: 'SA', 78: 'BL1', 61: 'FL1', 88: 'DED', 94: 'PPL', 71: 'BSA', 2: 'CL'};

  let LH = null, cargando = false, ultimaCarga = 0;
  function cargar(forzar) {
    if (cargando || (!forzar && LH && Date.now() - ultimaCarga < 5 * 60e3)) return;
    cargando = true;
    fetch('data/ligas_hoy.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).then((d) => {
      cargando = false; ultimaCarga = Date.now();
      if (d && Array.isArray(d.partidos)) { LH = d; LH.L = new Map(d.ligas.map((l) => [l.id, l])); if (/^#hoy/.test(location.hash)) A.rerender(); }
    }).catch(() => { cargando = false; ultimaCarga = Date.now(); });
  }
  A.ligasHoy = () => LH;
  cargar();
  /* mientras la pantalla #hoy está abierta, se vuelve a leer el archivo cada 5 minutos */
  setInterval(() => { if (/^#hoy/.test(location.hash) && !document.hidden) cargar(); }, 60e3);

  /* ---------- enlace con nuestra base (para abrir el análisis del partido) ---------- */
  const RUIDO = new Set(['fc', 'cf', 'ac', 'as', 'sc', 'ssc', 'afc', 'club', 'de', 'del', 'la', 'le', 'calcio', 'football', 'futbol', 'cd', 'ud', 'rc', 'sv', 'vfb', 'vfl', 'tsg', 'fsv', 'bc', 'rcd', 'ca', 'ec', 'se', 'fbpa', 'sad', '1', '04', '05', '1899', '1846', '1910', '1848', '1909', 'hotspur', 'united', 'city']);
  const toks = (n) => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter((t) => t.length > 2 && !RUIDO.has(t));
  const parecido = (a, b) => { const x = toks(a), y = new Set(toks(b)); return x.some((t) => y.has(t) || [...y].some((u) => u.length > 4 && t.length > 4 && (u.startsWith(t) || t.startsWith(u)))); };
  const nomBase = (id) => { const e = S.E && S.E[id]; return e ? `${e.n || ''} ${e.s || ''}` : ''; };
  function enlazar(lista) {
    const usados = new Set();
    for (const p of lista) {
      const c = BASE_C[p.lg]; if (!c || !S.P) continue;
      const t = Date.parse(p.f);
      const b = S.P.find((q) => q.c === c && !usados.has(q.id) && Math.abs(Date.parse(q.f) - t) < 3 * 3600e3 && parecido(p.l[1], nomBase(q.l)) && parecido(p.v[1], nomBase(q.v)));
      if (b) { p.base = b.id; usados.add(b.id); }
    }
    return usados;
  }

  /* ---------- vista ---------- */
  const TABS = [['ayer', 'Ayer', -1], ['', 'Hoy', 0], ['manana', 'Mañana', 1], ['semana', 'Próximos 7 días', null]];
  const escudo = (u) => (u ? `<img class="crest sm" src="${esc(u)}" alt="" loading="lazy" width="20" height="20" onerror="this.remove()">` : '');
  const PAIS = {World: 'Internacional', England: 'Inglaterra', Spain: 'España', Italy: 'Italia', Germany: 'Alemania', France: 'Francia', Brazil: 'Brasil', Netherlands: 'Países Bajos',
    Belgium: 'Bélgica', Turkey: 'Turquía', Mexico: 'México', USA: 'Estados Unidos', 'Saudi-Arabia': 'Arabia Saudita', Portugal: 'Portugal', Argentina: 'Argentina', Paraguay: 'Paraguay', Uruguay: 'Uruguay', Colombia: 'Colombia', Chile: 'Chile'};
  const pais = (x) => PAIS[x] || x;
  function fila(p) {
    const vivo = VIVO.has(p.st), fin = FIN.has(p.st);
    const centro = p.gl != null && (vivo || fin) ? `<b>${p.gl} - ${p.gv}</b>` : `<b>${hora(p.f)}</b>`;
    let est = EST[p.st] || p.st;
    if (vivo && p.min != null && p.st !== 'HT') est = `${p.min}'${p.ex ? '+' + p.ex : ''}`;
    if (p.st === 'PEN' && p.pl != null) est += ` (${p.pl}-${p.pv})`;
    const eq = (e, lado) => `<span class="hy-e${lado ? ' l' : ''}">${lado ? `<span>${esc(e[1])}</span>${escudo(e[2])}` : `${escudo(e[2])}<span>${esc(e[1])}</span>`}</span>`;
    const cuerpo = `${eq(p.l, true)}<span class="hy-m${vivo ? ' vivo' : ''}">${centro}<small>${vivo ? '<i class="lh-pt" aria-hidden="true"></i>' : ''}${esc(est)}</small></span>${eq(p.v, false)}`;
    return p.base ? `<a class="hy lh-f" href="#partido-${p.base}" aria-label="${esc(p.l[1])} contra ${esc(p.v[1])}: ver análisis">${cuerpo}<span class="lh-an">Análisis ›</span></a>` : `<div class="hy lh-f">${cuerpo}</div>`;
  }
  function grupos(lista) {
    const porLiga = new Map();
    for (const p of lista) { if (!porLiga.has(p.lg)) porLiga.set(p.lg, []); porLiga.get(p.lg).push(p); }
    const orden = LH.ligas.map((l) => l.id).filter((id) => porLiga.has(id));
    let nivel = null, h = '';
    for (const id of orden) {
      const L = LH.L.get(id), ps = porLiga.get(id);
      if (L.nivel !== nivel) { nivel = L.nivel; h += `<h2 class="lh-nv">${esc((LH.niveles && LH.niveles[nivel]) || '')}</h2>`; }
      const nv = ps.filter((p) => VIVO.has(p.st)).length;
      h += `<section class="lh-g" aria-label="${esc(L.n)}"><h3 class="lh-t">${L.logo ? `<img src="${esc(L.logo)}" alt="" width="22" height="22" loading="lazy" onerror="this.remove()">` : ''}<span>${esc(L.n)}</span><small>${esc(pais(L.pais))} · ${nf(ps.length)} ${ps.length === 1 ? 'partido' : 'partidos'}${nv ? ` · <b class="lh-v">${nf(nv)} en vivo</b>` : ''}</small></h3>
        <div class="hy-l">${ps.map(fila).join('')}</div></section>`;
    }
    return h;
  }

  V.hoy = (arg) => {
    if (!LH) { cargar(); return vHoyBase(arg); }
    const tab = TABS.find((t) => t[0] === (arg || '')) || TABS[1];
    const ref = new Date(); if (tab[2]) ref.setDate(ref.getDate() + tab[2]);
    const hoyL = diaLoc(new Date()), fin7 = new Date(); fin7.setDate(fin7.getDate() + 7);
    const lista = LH.partidos.filter((p) => { const d = diaLoc(new Date(p.f)); return tab[2] == null ? d >= hoyL && d <= diaLoc(fin7) : d === diaLoc(ref); }).map((p) => ({...p}));
    const usados = enlazar(lista);
    const vivos = tab[2] === 0 ? LH.partidos.filter((p) => VIVO.has(p.st)) : [];
    const datosDe = new Date(LH.generado.replace(' UTC', 'Z').replace(' ', 'T'));
    const minDesde = Math.round((Date.now() - datosDe) / 60e3);
    /* partidos de la base que API-Football no trajo (solo en Ayer/Hoy/Mañana) */
    const resto = tab[2] == null ? [] : (S.P || []).filter((q) => diaLoc(new Date(q.f)) === diaLoc(ref) && !usados.has(q.id) && !LH.partidos.some((p) => BASE_C[p.lg] === q.c && Math.abs(Date.parse(p.f) - Date.parse(q.f)) < 3 * 3600e3 && parecido(p.l[1], nomBase(q.l))));
    const nomEq = (id) => esc((S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || '?');
    const filaBase = (q) => `<a class="hy lh-f" href="#partido-${q.id}"><span class="hy-e l"><span>${nomEq(q.l)}</span></span><span class="hy-m">${q.gl != null ? `<b>${q.gl} - ${q.gv}</b>` : `<b>${hora(q.f)}</b>`}<small>${q.gl != null ? 'Finalizado' : 'Programado'}</small></span><span class="hy-e"><span>${nomEq(q.v)}</span></span><span class="lh-an">Análisis ›</span></a>`;
    const titulo = tab[2] == null ? 'Próximos 7 días' : tab[2] === 0 ? 'Partidos de hoy' : tab[2] === 1 ? 'Partidos de mañana' : 'Partidos de ayer';
    const fecha = tab[2] == null ? '' : ref.toLocaleDateString(loc(), {weekday: 'long', day: 'numeric', month: 'long'});
    return `<nav class="migas"><a href="#partidos">Partidos</a><span>›</span><span>${esc(titulo)}</span></nav>
      <h1>${esc(titulo)}</h1>
      <p class="sub">${fecha ? esc(fecha) + ', en tu hora local. ' : ''}${nf(lista.length)} partidos de ${nf(new Set(lista.map((p) => p.lg)).size)} ligas principales que siguen en competencia. Datos de API-Football al ${hora(datosDe.toISOString())} (hace ${nf(Math.max(0, minDesde))} min).</p>
      <nav class="lh-tabs" aria-label="Elegir día">${TABS.map((t) => `<a href="#hoy${t[0] ? '-' + t[0] : ''}" aria-current="${t === tab ? 'page' : 'false'}">${esc(t[1])}</a>`).join('')}</nav>
      ${vivos.length ? `<section class="lh-vivo" aria-label="En vivo"><h2><i class="lh-pt" aria-hidden="true"></i>${minDesde <= 15 ? 'En vivo ahora' : `Se estaban jugando a las ${hora(datosDe.toISOString())}`} · ${nf(vivos.length)}</h2><div class="hy-l">${vivos.map((p) => ({...p})).map(fila).join('')}</div></section>` : ''}
      ${lista.length ? grupos(lista) : `<div class="vacio">No hay partidos de las ligas principales en este día.</div>`}
      ${resto.length ? `<h2 class="lh-nv">Otros partidos de nuestra base</h2><div class="hy-l">${resto.map(filaBase).join('')}</div>` : ''}
      <details class="lh-act"><summary>Ligas en curso (${nf(LH.ligas.length)}) y ligas sin partidos esta semana</summary>
        <p>${LH.ligas.map((l) => `${esc(l.n)} (${nf(l.partidos)})`).join(' · ')}</p>
        <p class="nota">Sin partidos entre ayer y dentro de 7 días (temporada terminada o en pausa): ${esc((LH.sin_actividad || []).join(', ') || 'ninguna')}.</p></details>
      <p class="nota">Marcadores y minutos: se actualizan cada 3 horas junto con el resto de los datos; el minuto en vivo es el del momento de la actualización. Tocá un partido con "Análisis" para ver nuestras probabilidades. Fuente: API-Football.</p>`;
  };

  const I = window.ADI18N;
  if (I && I.frases) I.frases('en', {'Ayer': 'Yesterday', 'Mañana': 'Tomorrow', 'Próximos 7 días': 'Next 7 days', 'Partidos de mañana': "Tomorrow's matches", 'Partidos de ayer': "Yesterday's matches",
    'Análisis ›': 'Analysis ›', 'Otros partidos de nuestra base': 'Other matches in our database', 'No hay partidos de las ligas principales en este día.': 'No matches from the main leagues on this day.',
    'Copas internacionales': 'International cups', 'Las 5 grandes de Europa': "Europe's big 5", 'Argentina, Paraguay y Brasil': 'Argentina, Paraguay and Brazil', 'Segundas de Europa': 'European second tiers', 'Copas nacionales': 'Domestic cups', 'Otras ligas fuertes': 'Other strong leagues',
    'Primer tiempo': 'First half', 'Segundo tiempo': 'Second half', 'Alargue': 'Extra time', 'Penales': 'Penalties', 'Final con alargue': 'Full time (a.e.t.)', 'Final por penales': 'Full time (pens)', 'A confirmar': 'TBC'});

  const st = document.createElement('style');
  st.textContent = `.lh-tabs{display:flex;gap:6px;overflow-x:auto;margin:10px 0 14px;padding-bottom:2px;scrollbar-width:none}
.lh-tabs a{flex:none;min-height:44px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;border:1px solid #2E4A78;color:#cfe0ff;text-decoration:none;font-size:14px;font-weight:600}
.lh-tabs a[aria-current=page]{background:#00E5FF;color:#04121f;border-color:#00E5FF}
.lh-nv{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#8fb4e6;margin:18px 0 6px}
.lh-g{margin:0 0 12px}.lh-t{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15px;margin:6px 0}.lh-t img{background:#fff;border-radius:4px;padding:1px;object-fit:contain}
.lh-t small{font-weight:400;font-size:12px;color:#8c9ab6}.lh-v{color:#ff5a6e}
.hy.lh-f{grid-template-columns:minmax(0,1fr) 96px minmax(0,1fr) 72px}.lh-an{font-size:12px;color:var(--cy,#00E5FF);text-align:right}
.hy-m.vivo b{color:#37c46f}.lh-pt{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff5a6e;margin-right:5px;vertical-align:middle;animation:lhp 1.4s infinite}
@keyframes lhp{50%{opacity:.3}}@media(prefers-reduced-motion:reduce){.lh-pt{animation:none}}
.lh-vivo{border:1px solid #5a2a3a;background:#1a1424;border-radius:12px;padding:8px 10px;margin-bottom:12px}.lh-vivo h2{font-size:14px;margin:2px 0 8px}
.lh-act{margin:16px 0 8px;font-size:13px;color:#b9c6e2}.lh-act summary{cursor:pointer;min-height:44px;display:flex;align-items:center}
@media(max-width:760px){.hy.lh-f{grid-template-columns:minmax(0,1fr) 82px minmax(0,1fr)}.lh-an{grid-column:1/-1;text-align:center}.hy.lh-f .hy-e span{font-size:13px}}
@media(min-width:768px) and (max-width:1199px){.lh-g .hy-l{display:grid;grid-template-columns:1fr 1fr;gap:6px}.lh-g .hy.lh-f{grid-template-columns:minmax(0,1fr) 80px minmax(0,1fr)}.lh-g .lh-an{grid-column:1/-1;text-align:center}}
@media(min-width:1200px){.lh-g .hy-l{display:grid;grid-template-columns:1fr 1fr;gap:6px}}`;
  document.head.appendChild(st);
})();
