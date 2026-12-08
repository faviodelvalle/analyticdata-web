/* AD Team Intelligence (orden de 16 puntos de FAVIO, 8-dic-2026).
   Perfil histórico de cada equipo: filtros combinables, 13 pestañas, tendencias verificables, comparación entre
   competiciones, comparador y conexión con el motor de probabilidades.
   Datos: data/equipos/<idAPI>.json (registros por partido de API-Football guardados por AnalyticData; build/api_football_historia.py).
   El perfil NO consulta la API: lee esos archivos. Todo se calcula acá con los partidos individuales.
   No reemplaza nada: la ficha anterior sigue en #equipoClasico-<id> y en la pestaña Estadísticas. */
(() => {
  const A = window.ADX; if (!A || !A.V) return;
  const S = A.S, V = A.V, esc = A.esc, CP = A.CP || {}, nf = CP.nf || ((x, d = 2) => x == null || isNaN(x) ? '—' : (+x).toFixed(d));
  const URL0 = 'data/equipos/';
  const D = {ind: null, eq: {}, err: null, cargando: {}};
  const UI = (S.ui.ti ||= {tab: 'resumen', n: '10', per: 'todo', comp: 'of', cond: 't', mom: 'c', d1: '', d2: '', ord: 'f', sel: [], solo: false, vs: null, conj: ['gana', 'o25']});
  const viejoEquipo = V.equipo, viejoEquipos = V.equipos;
  V.equipoClasico = viejoEquipo; /* ficha anterior, intacta */

  /* ---------- carga ---------- */
  const rer = () => { try { A.rerender(); } catch (e) { /* vista ya cambió */ } };
  function cargarInd() {
    if (D.ind || D.cargando.ind) return; D.cargando.ind = 1;
    fetch(URL0 + 'indice.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D.ind = j; rer(); }).catch(e => { D.err = 'No se pudo leer el índice de equipos (' + e.message + ').'; rer(); });
  }
  function cargarEq(id, sinRer) {
    if (D.eq[id] || D.cargando[id]) return D.eq[id]; D.cargando[id] = 1;
    fetch(URL0 + id + '.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D.eq[id] = j; if (!sinRer) rer(); }).catch(e => { D.eq[id] = {error: e.message}; if (!sinRer) rer(); });
    return null;
  }
  cargarInd();
  const afDeFd = fd => D.ind && D.ind.fd2af ? D.ind.fd2af[String(fd)] : null;
  const fdDeAf = af => D.ind && D.ind.equipos[af] ? D.ind.equipos[af].fd : null;
  const infoEq = af => (D.ind && D.ind.equipos[af]) || null;
  const nomAf = (af, doc) => { const fd = fdDeAf(af); if (fd && S.E[fd]) return S.E[fd].s || S.E[fd].n; const i = infoEq(af); if (i) return i.n; const r = doc && doc.rivales && doc.rivales[af]; return r ? r[0] : 'Equipo ' + af; };
  const logoAf = (af, doc) => { const fd = fdDeAf(af); if (fd && S.E[fd] && S.E[fd].e) return S.E[fd].e; const i = infoEq(af); if (i && i.logo) return i.logo; const r = doc && doc.rivales && doc.rivales[af]; return r ? r[1] : null; };
  const esc0 = (af, doc, cl = '') => { const u = logoAf(af, doc); return u ? `<img class="crest ${cl}" src="${esc(u)}" alt="" loading="lazy">` : `<span class="crest ph ${cl}">${esc(nomAf(af, doc).slice(0, 3))}</span>`; };
  const rutaEq = (af, tab, vs) => '#equipo-af-' + af + (tab ? '/' + tab : '') + (vs ? '/' + vs : '');
  const compInfo = lg => (D.ind && D.ind.comps[lg]) || {n: 'Competición ' + lg, tipo: 'otra'};
  const TIPO_N = {liga: 'Liga', copa: 'Copa', supercopa: 'Supercopa', intl: 'Internacional', amistoso: 'Amistoso', otra: 'Otra'};

  /* ---------- vista de un partido desde el equipo ---------- */
  function vista(r, T, doc) {
    const L = r.l === T, o = L ? 'l' : 'v', q = L ? 'v' : 'l';
    const g = k => (k === 'l' ? (r.gl90 ?? r.gl) : (r.gv90 ?? r.gv));
    const gf = g(o), gc = g(q), hf = r.hl == null ? null : (L ? r.hl : r.hv), hc = r.hl == null ? null : (L ? r.hv : r.hl);
    const ci = compInfo(r.lg), fin = (r.r || '').toLowerCase();
    const finalUnico = /final/.test(fin) && !/semi|quarter|cuartos|1\/8|1\/16|1\/32|1\/64|round of/.test(fin) && ci.tipo !== 'liga';
    let cond = L ? 'L' : 'V'; if (finalUnico || (L && doc.casa && r.ve && r.ve !== doc.casa && ci.tipo !== 'liga')) cond = 'N';
    const ev = r.ev ? r.ev.map(([m, x, lado, t]) => ({m, x, p: lado === o, t})) : null;
    return {r, id: r.id, f: r.f, lg: r.lg, ci, t: r.t, riv: L ? r.v : r.l, L, cond, gf, gc, hf, hc, res: gf > gc ? 'G' : gf === gc ? 'E' : 'P',
      alargue: r.gl90 != null, pen: r.pen, sp: r.s ? r.s[o] : null, sr: r.s ? r.s[q] : null, ev};
  }
  const tempActual = X => { const t = X.filter(x => x.ci.tipo === 'liga').map(x => x.t); return t.length ? Math.max(...t) : Math.max(0, ...X.map(x => x.t)); };

  /* ---------- filtros ---------- */
  const N_OPC = [['5', 'Últimos 5'], ['10', 'Últimos 10'], ['15', 'Últimos 15'], ['20', 'Últimos 20'], ['30', 'Últimos 30'], ['50', 'Últimos 50'], ['100', 'Últimos 100'], ['todos', 'Todos']];
  const PER_OPC = [['todo', 'Todo el historial'], ['7', 'Últimos 7 días'], ['30', 'Últimos 30 días'], ['90', 'Últimos 90 días'], ['180', 'Últimos 180 días'], ['365', 'Últimos 365 días'], ['tact', 'Temporada actual'], ['tant', 'Temporada anterior'], ['rango', 'Rango de fechas']];
  const COND_OPC = [['t', 'Todos'], ['L', 'Local'], ['V', 'Visitante'], ['N', 'Neutral']];
  const MOM_OPC = [['c', 'Partido completo'], ['1', '1.er tiempo'], ['2', '2.º tiempo'], ['s0', "0'–15'"], ['s1', "16'–30'"], ['s2', "31'–45'+"], ['s3', "46'–60'"], ['s4', "61'–75'"], ['s5', "76'–90'+"]];
  const SEG = [[0, 15], [16, 30], [31, 45], [46, 60], [61, 75], [76, 90]];
  function compOpc(X) {
    const tipos = new Set(X.map(x => x.ci.tipo)), O = [['of', 'Todas las oficiales'], ['todas', 'Todas (con amistosos)']];
    if (tipos.has('liga')) O.push(['liga', 'Liga nacional']);
    if (X.some(x => x.lg === 2)) O.push(['lg:2', 'Champions League']); if (X.some(x => x.lg === 3)) O.push(['lg:3', 'Europa League']);
    if (tipos.has('copa')) O.push(['copa', 'Copas nacionales']); if (tipos.has('supercopa')) O.push(['super', 'Supercopas']);
    if (tipos.has('intl')) O.push(['intl', 'Internacionales']); if (tipos.has('amistoso')) O.push(['amis', 'Amistosos']);
    const lgs = [...new Set(X.filter(x => x.ci.tipo !== 'amistoso').map(x => x.lg))].filter(l => l !== 2 && l !== 3);
    for (const l of lgs) O.push(['lg:' + l, compInfo(l).n]);
    return O;
  }
  function pasaComp(x, c) {
    const t = x.ci.tipo; if (c === 'todas') return true; if (c === 'of') return t !== 'amistoso';
    if (c === 'liga') return t === 'liga'; if (c === 'copa') return t === 'copa'; if (c === 'super') return t === 'supercopa';
    if (c === 'intl') return t === 'intl'; if (c === 'amis') return t === 'amistoso'; if (c.startsWith('lg:')) return x.lg === +c.slice(3); return true;
  }
  function filtrar(X, F, sinN) {
    const ahora = Date.now(), ta = tempActual(X);
    let Y = X.filter(x => pasaComp(x, F.comp) && (F.cond === 't' || x.cond === F.cond));
    if (/^\d+$/.test(F.per)) Y = Y.filter(x => ahora - new Date(x.f) <= +F.per * 864e5);
    else if (F.per === 'tact') Y = Y.filter(x => x.t === ta); else if (F.per === 'tant') Y = Y.filter(x => x.t === ta - 1);
    else if (F.per === 'rango') Y = Y.filter(x => (!F.d1 || x.f.slice(0, 10) >= F.d1) && (!F.d2 || x.f.slice(0, 10) <= F.d2));
    if (F.solo && F.sel && F.sel.length) Y = Y.filter(x => F.sel.includes(x.id));
    if (!sinN && F.n !== 'todos') Y = Y.slice(0, +F.n);
    return Y;
  }

  /* ---------- indicadores (null = sin dato) ---------- */
  function golesTramo(x, mom, propio) {
    if (mom === 'c') return propio ? x.gf : x.gc;
    if (mom === '1') return x.hf == null ? null : (propio ? x.hf : x.hc);
    if (mom === '2') { if (x.hf == null) return null; return propio ? x.gf - x.hf : x.gc - x.hc; }
    if (!x.ev) return null; const [a, b] = SEG[+mom.slice(1)];
    return x.ev.filter(e => e.t[0] === 'G' && e.p === propio && e.m >= a && e.m <= b && !(b === 45 && e.m > 45) && e.m <= 90).length;
  }
  function tarjTramo(x, mom, propio, roja) {
    if (mom === 'c') { const s = propio ? x.sp : x.sr; if (s && s[roja ? 'ro' : 'am'] != null) return s[roja ? 'ro' : 'am']; }
    if (!x.ev) return null;
    const ok = e => e.p === propio && (roja ? e.t === 'R' || e.t === 'AR' : e.t === 'A' || e.t === 'AR');
    const en = e => mom === 'c' ? true : mom === '1' ? e.m <= 45 : mom === '2' ? e.m > 45 && e.m <= 90 : (([a, b]) => e.m >= a && e.m <= b)(SEG[+mom.slice(1)]);
    return x.ev.filter(e => ok(e) && en(e)).length;
  }
  const st = (x, k, propio) => { const s = propio ? x.sp : x.sr; return s && s[k] != null ? s[k] : null; };
  /* catálogo: clave -> [nombre, función(x, mom) -> número|null, decimales, solo partido completo] */
  const IND = {
    gf: ['Goles propios', (x, m) => golesTramo(x, m, true), 2], gc: ['Goles del rival', (x, m) => golesTramo(x, m, false), 2],
    gt: ['Goles totales del partido', (x, m) => { const a = golesTramo(x, m, true), b = golesTramo(x, m, false); return a == null || b == null ? null : a + b; }, 2],
    co: ['Córners propios', x => st(x, 'co', true), 2, 1], cc: ['Córners del rival', x => st(x, 'co', false), 2, 1],
    ct: ['Córners totales del partido', x => { const a = st(x, 'co', true), b = st(x, 'co', false); return a == null || b == null ? null : a + b; }, 2, 1],
    sh: ['Remates', x => st(x, 'sh', true), 2, 1], sa: ['Remates al arco', x => st(x, 'sa', true), 2, 1], sf: ['Remates afuera', x => st(x, 'sf', true), 2, 1],
    sb: ['Remates bloqueados', x => st(x, 'sb', true), 2, 1], si: ['Remates dentro del área', x => st(x, 'si', true), 2, 1], so: ['Remates fuera del área', x => st(x, 'so', true), 2, 1],
    shr: ['Remates del rival', x => st(x, 'sh', false), 2, 1], sar: ['Remates al arco del rival', x => st(x, 'sa', false), 2, 1],
    xg: ['Goles esperados (xG)', x => st(x, 'xg', true), 2, 1], xga: ['xG del rival', x => st(x, 'xg', false), 2, 1],
    am: ['Amarillas propias', (x, m) => tarjTramo(x, m, true, false), 2], amr: ['Amarillas del rival', (x, m) => tarjTramo(x, m, false, false), 2],
    amt: ['Amarillas totales del partido', (x, m) => { const a = tarjTramo(x, m, true, false), b = tarjTramo(x, m, false, false); return a == null || b == null ? null : a + b; }, 2],
    ro: ['Rojas propias', (x, m) => tarjTramo(x, m, true, true), 2], ror: ['Rojas del rival', (x, m) => tarjTramo(x, m, false, true), 2],
    fo: ['Faltas cometidas', x => st(x, 'fo', true), 2, 1], fr: ['Faltas del rival (recibidas)', x => st(x, 'fo', false), 2, 1],
    po: ['Posesión (%)', x => st(x, 'po', true), 1, 1], pa: ['Pases', x => st(x, 'pa', true), 0, 1], pc: ['Pases acertados', x => st(x, 'pc', true), 0, 1],
    pp: ['Precisión de pases (%)', x => st(x, 'pp', true), 1, 1], of: ['Fueras de juego', x => st(x, 'of', true), 2, 1], at: ['Atajadas del arquero', x => st(x, 'at', true), 2, 1],
  };
  function agg(Y, k, mom) {
    const [, f, , solo] = IND[k]; if (solo && mom !== 'c') return {n: 0, sinTramo: true, N: Y.length};
    const v = Y.map(x => f(x, mom)).filter(a => a != null), n = v.length; if (!n) return {n: 0, N: Y.length};
    const s = [...v].sort((a, b) => a - b), med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    return {n, N: Y.length, tot: v.reduce((a, b) => a + b, 0), prom: v.reduce((a, b) => a + b, 0) / n, med, min: s[0], max: s[n - 1], v};
  }
  /* rendimiento */
  function rend(Y, mom = 'c') {
    const n = Y.length; if (!n) return {n: 0};
    const R = Y.map(x => { const a = golesTramo(x, mom, true), b = golesTramo(x, mom, false); return a == null || b == null ? null : a > b ? 'G' : a === b ? 'E' : 'P'; }).filter(Boolean);
    const g = R.filter(r => r === 'G').length, e = R.filter(r => r === 'E').length, p = R.filter(r => r === 'P').length, m = R.length;
    return {n, m, g, e, p, pts: 3 * g + e, ppg: m ? (3 * g + e) / m : null};
  }
  function rachas(Y) { /* Y: más reciente primero */
    const R = Y.map(x => x.res), act = R.length ? (() => { let k = 0; while (k < R.length && R[k] === R[0]) k++; return [R[0], k]; })() : null;
    const mejor = c => { let b = 0, k = 0; for (const r of [...R].reverse()) { k = c(r) ? k + 1 : 0; b = Math.max(b, k); } return b; };
    let invic = 0; while (invic < R.length && R[invic] !== 'P') invic++;
    return {act, maxG: mejor(r => r === 'G'), maxInv: mejor(r => r !== 'P'), maxP: mejor(r => r === 'P'), maxSinG: mejor(r => r !== 'G'), invic};
  }
  /* intervalo de Wilson 95 % */
  function wilson(k, n) { if (!n) return [0, 1]; const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)]; }
  const incert = n => n < 8 ? ['Alta', 'neg'] : n < 20 ? ['Media', 'neu'] : ['Baja', 'pos'];
  const pc = (k, n) => n ? `${k}/${n} <small>(${nf(100 * k / n, 1)}%)</small>` : '<span class="ti-sd">Datos insuficientes</span>';
  const prom = (a, d = 2) => a.n ? nf(a.prom, d) : a.sinTramo ? '<span class="ti-sd" title="La fuente no separa este dato por tiempo">Sin cobertura por tiempo</span>' : '<span class="ti-sd">Sin cobertura</span>';
  const cob = a => a.N ? `<small class="ti-cob" title="Partidos con dato válido / partidos de la muestra">${a.n}/${a.N}</small>` : '';

  /* ---------- tendencias ---------- */
  const LINEAS = {gt: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5], gf: [0.5, 1.5, 2.5, 3.5], gc: [0.5, 1.5, 2.5], ct: [6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5, 13.5], co: [2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5], cc: [1.5, 2.5, 3.5, 4.5, 5.5, 6.5],
    amt: [1.5, 2.5, 3.5, 4.5, 5.5, 6.5], am: [0.5, 1.5, 2.5, 3.5], sh: [8.5, 10.5, 12.5, 14.5, 16.5, 18.5], sa: [2.5, 3.5, 4.5, 5.5, 6.5, 7.5]};
  const EXTRA = {gana: ['ganó', x => x.res === 'G'], noPierde: ['no perdió', x => x.res !== 'P'], pierde: ['perdió', x => x.res === 'P'], btts: ['ambos equipos marcaron', x => x.gf > 0 && x.gc > 0],
    nobtts: ['no marcaron ambos', x => !(x.gf > 0 && x.gc > 0)], invicta: ['terminó con la valla invicta', x => x.gc === 0], marca1t: ['marcó en el 1.er tiempo', x => x.hf == null ? null : x.hf > 0], recibe2t: ['recibió gol en el 2.º tiempo', x => x.hf == null ? null : x.gc - x.hc > 0]};
  function condTexto(k, dir, l) { const [nom] = IND[k]; return `${dir === 'o' ? 'Más' : 'Menos'} de ${nf(l, 1)} ${nom.toLowerCase().replace('córners totales del partido', 'córners en el partido').replace('goles totales del partido', 'goles en el partido').replace('amarillas totales del partido', 'amarillas en el partido')}`; }
  function evaluar(Y, fn) { const R = []; for (const x of Y) { const v = fn(x); if (v != null) R.push([x, v]); } return R; }
  function mejorVentana(R) { let best = null; for (let k = 5; k <= Math.min(R.length, 20); k++) { const h = R.slice(0, k).filter(a => a[1]).length, lo = wilson(h, k)[0]; if (!best || lo > best.lo) best = {k, h, lo}; } return best; }
  function tendencias(X, F, T, doc, max = 12) {
    const base = filtrar(X, {...F, n: 'todos'}, true), out = [];
    const ambitos = [['of', 'todas las competiciones oficiales'], ...[...new Set(base.map(x => x.lg))].map(l => ['lg:' + l, compInfo(l).n])];
    const conds = [['t', ''], ['L', 'como local'], ['V', 'como visitante']];
    const cands = [];
    for (const [k, Ls] of Object.entries(LINEAS)) for (const l of Ls) { cands.push([k + ':o:' + l, condTexto(k, 'o', l), x => { const v = IND[k][1](x, 'c'); return v == null ? null : v > l; }]); cands.push([k + ':u:' + l, condTexto(k, 'u', l), x => { const v = IND[k][1](x, 'c'); return v == null ? null : v < l; }]); }
    for (const [k, [t, f]] of Object.entries(EXTRA)) cands.push([k, t, f]);
    for (const [ac, an] of ambitos) for (const [cc, cn] of conds) {
      if (F.comp !== 'of' && F.comp !== 'todas' && ac !== F.comp && !(F.comp === 'of' && ac === 'of')) { if (ac !== F.comp) continue; }
      if (F.cond !== 't' && cc !== F.cond) continue;
      const Y = base.filter(x => pasaComp(x, ac) && (cc === 't' || x.cond === cc)); if (Y.length < 5) continue;
      const fam = {};
      for (const [id, txt, f] of cands) { const R = evaluar(Y, f); if (R.length < 5) continue; const b = mejorVentana(R); if (!b || b.h / b.k < 0.75) continue;
        const bs = D.ind.base ? D.ind.base[id] : null; if (bs != null && b.h / b.k - bs < 0.15) continue; /* no se aparta de lo normal */
        b.base = bs; b.sc = b.lo - (bs ?? 0.5);
        const famK = id.replace(/:[\d.]+$/, ''); if (!fam[famK] || b.sc > fam[famK].b.sc) fam[famK] = {id, txt, f, R, b, ac, an, cc, cn}; }
      out.push(...Object.values(fam));
    }
    const vis = new Set(), U = [];
    for (const t of out.sort((a, b) => b.b.sc - a.b.sc)) { const k = t.id + '|' + t.ac + '|' + t.cc; if (vis.has(t.id + t.cc + t.b.h + t.b.k)) continue; vis.add(t.id + t.cc + t.b.h + t.b.k); if (!vis.has(k)) U.push(t); vis.add(k); }
    return U.slice(0, max).map(t => ({...t, ventanas: [5, 10, 20, 50, 100].filter(k => t.R.length >= k).map(k => [k, t.R.slice(0, k).filter(a => a[1]).length]), racha: (() => { let k = 0; while (k < t.R.length && t.R[k][1]) k++; return k; })()}));
  }
  function tarjetaTend(t, T, doc, gen) {
    const [lo, hi] = wilson(t.b.h, t.b.k), [inc, cl] = incert(t.b.k), ev = t.R.slice(0, t.b.k);
    const per = ev.length ? `${fechaC(ev[ev.length - 1][0].f)} a ${fechaC(ev[0][0].f)}` : '';
    return `<details class="ti-tend"><summary><div class="ti-tend-h"><div><b>${esc(t.txt.charAt(0).toUpperCase() + t.txt.slice(1))}</b><small>${esc0(T, doc, 'xs')} ${esc(nomAf(T, doc))} · ${esc(t.an)}${t.cn ? ' · ' + t.cn : ''}</small></div>
      <div class="ti-pct"><b>${nf(100 * t.b.h / t.b.k, 1)}%</b><small>${t.b.h} de ${t.b.k}</small></div></div>
      <div class="ti-chk" aria-label="Partidos, del más reciente al más viejo">${ev.map(([x, ok]) => `<span class="${ok ? 'si' : 'no'}" title="${esc(fechaC(x.f) + ' · ' + nomAf(x.riv, doc))}">${ok ? '✓' : '✗'}</span>`).join('')}</div>
      <div class="ti-tend-k"><span>Cumple <b class="pos">${t.b.h}</b></span><span>No cumple <b class="neg">${t.b.k - t.b.h}</b></span><span>Racha actual <b>${t.racha}</b></span><span>Incertidumbre <b class="${cl}">${inc}</b></span>${t.b.base != null ? `<span>Frecuencia general <b>${nf(100 * t.b.base, 0)}%</b></span>` : ''}</div></summary>
      <div class="ti-tend-d"><p class="nota">Período: ${per}. Cobertura: ${t.R.length} partidos con dato válido en este ámbito. Intervalo de 95 %: ${nf(100 * lo, 0)}%–${nf(100 * hi, 0)}%.${t.b.base != null ? ` En todos los equipos cargados, esto pasa en el ${nf(100 * t.b.base, 0)}% de los partidos.` : ''} Actualizado ${esc(fechaC(gen))}. Es una frecuencia histórica, no una probabilidad del próximo partido.</p>
      <table class="t ti-mini"><thead><tr><th>Ventana</th><th>Cumple</th><th>%</th></tr></thead><tbody>${t.ventanas.map(([k, h]) => `<tr><td>Últimos ${k}</td><td>${h}/${k}</td><td>${nf(100 * h / k, 0)}%</td></tr>`).join('')}</tbody></table>
      <p class="nota">Las ventanas se superponen (los últimos 5 están dentro de los últimos 10): no son muestras independientes.</p>
      <div class="scroll"><table class="t ti-mini"><thead><tr><th>Fecha</th><th>Competición</th><th>Rival</th><th>Cond.</th><th>Resultado</th><th></th></tr></thead><tbody>${ev.map(([x, ok]) => `<tr><td>${fechaC(x.f)}</td><td>${esc(x.ci.n)}</td><td class="ti-riv">${esc0(x.riv, doc, 'xs')}${esc(nomAf(x.riv, doc))}</td><td>${x.cond}</td><td>${x.gf}-${x.gc}</td><td class="${ok ? 'pos' : 'neg'}">${ok ? '✓ Cumple' : '✗ No cumple'}</td></tr>`).join('')}</tbody></table></div></div></details>`;
  }

  /* ---------- utilidades de vista ---------- */
  const fechaC = s => { const d = new Date(s); return isNaN(d) ? '—' : d.toLocaleDateString('es-AR', {day: '2-digit', month: 'short', year: '2-digit'}); };
  const kpi = (t, v, s) => `<div class="ti-k"><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
  const RCL = {G: 'pos', E: 'neu', P: 'neg'};
  function linkPartido(x) { /* partido de la base, si existe */
    if (!S.P || !D.ind) return null; const fl = fdDeAf(x.r.l), fv = fdDeAf(x.r.v); if (!fl || !fv) return null;
    const k = x.f.slice(0, 10); const p = S.P.find(q => q.l === fl && q.v === fv && q.f.slice(0, 10) === k); return p ? '#partido-' + p.id : null;
  }
  function selF(nombre, opc, val, lbl) { return `<label class="ti-f"><span>${lbl}</span><select data-ti="${nombre}">${opc.map(([k, t]) => `<option value="${esc(k)}" ${k === val ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`; }
  function barraFiltros(X, F) {
    const co = compOpc(X); if (!co.some(o => o[0] === F.comp)) F.comp = 'of';
    const activos = (F.n !== '10' ? 1 : 0) + (F.per !== 'todo' ? 1 : 0) + (F.comp !== 'of' ? 1 : 0) + (F.cond !== 't' ? 1 : 0) + (F.mom !== 'c' ? 1 : 0) + (F.solo ? 1 : 0);
    const c = co.find(o => o[0] === F.comp), resumen = [c && c[1], F.n === 'todos' ? 'todos' : 'últimos ' + F.n, F.per !== 'todo' ? PER_OPC.find(o => o[0] === F.per)[1].toLowerCase() : '', F.cond !== 't' ? COND_OPC.find(o => o[0] === F.cond)[1].toLowerCase() : '', F.mom !== 'c' ? MOM_OPC.find(o => o[0] === F.mom)[1] : '', F.solo ? 'elegidos' : ''].filter(Boolean).join(' · ');
    if (UI.fOpen == null) UI.fOpen = innerWidth >= 900;
    return `<details class="ti-fdet" ${UI.fOpen ? 'open' : ''}><summary><span class="ti-fic" aria-hidden="true">⚙</span><span class="ti-fres"><b>Filtros${activos ? ` (${activos})` : ''}</b><small>${esc(resumen)}</small></span><span class="ti-fed">${UI.fOpen ? 'Cerrar' : 'Cambiar'}</span></summary><div class="ti-filtros" role="group" aria-label="Filtros del análisis">${selF('comp', co, F.comp, 'Competición')}${selF('n', N_OPC, F.n, 'Partidos')}${selF('per', PER_OPC, F.per, 'Período')}${selF('cond', COND_OPC, F.cond, 'Condición')}${selF('mom', MOM_OPC, F.mom, 'Momento')}
      ${F.per === 'rango' ? `<label class="ti-f"><span>Desde</span><input type="date" data-ti="d1" value="${esc(F.d1)}"></label><label class="ti-f"><span>Hasta</span><input type="date" data-ti="d2" value="${esc(F.d2)}"></label>` : ''}
      <button type="button" class="btn ti-limpiar" data-tilimpiar="1" ${activos ? '' : 'disabled'} title="Volver a los filtros iniciales">✕ Borrar filtros${activos ? ` (${activos})` : ''}</button></div></details>`;
  }
  function resumenFiltro(Y, F, X) {
    const c = compOpc(X).find(o => o[0] === F.comp), p = PER_OPC.find(o => o[0] === F.per), m = MOM_OPC.find(o => o[0] === F.mom);
    const conS = Y.filter(x => x.sp).length, conE = Y.filter(x => x.ev).length;
    return `<p class="ti-usa"><b>Datos en uso:</b> ${Y.length} partidos (${esc(c ? c[1] : '')}${F.cond !== 't' ? ' · ' + COND_OPC.find(o => o[0] === F.cond)[1].toLowerCase() : ''} · ${esc(p[1].toLowerCase())}${F.n !== 'todos' ? ' · hasta ' + F.n : ''} · ${esc(m[1].toLowerCase())}${F.solo ? ' · solo los elegidos en Historial' : ''})${Y.length ? `, del ${fechaC(Y[Y.length - 1].f)} al ${fechaC(Y[0].f)}` : ''}. Con estadísticas: ${conS}. Con minuto de goles y tarjetas: ${conE}.</p>`;
  }
  const TABS = [['resumen', 'Resumen'], ['forma', 'Forma reciente'], ['estadisticas', 'Estadísticas'], ['historial', 'Historial'], ['competiciones', 'Competiciones'], ['goles', 'Goles'], ['corners', 'Córners'], ['remates', 'Remates'], ['tarjetas', 'Tarjetas'], ['situaciones', 'Situaciones'], ['tendencias', 'Tendencias'], ['jugadores', 'Jugadores'], ['comparador', 'Comparador'], ['probabilidades', 'Probabilidades']];

  /* ---------- pestañas ---------- */
  function tResumen(Y, X, F, T, doc) {
    const r = rend(Y, F.mom), rc = rachas(Y), g = k => agg(Y, k, F.mom);
    const tr = tendencias(X, F, T, doc, 3);
    return `<div class="ti-kg">${kpi('Partidos', r.n, r.m < r.n ? `${r.m} con dato del tramo` : '')}${kpi('Ganados · empatados · perdidos', r.m ? `<span class="pos">${r.g}</span> · <span class="neu">${r.e}</span> · <span class="neg">${r.p}</span>` : '—', r.m ? `${nf(100 * r.g / r.m, 0)}% · ${nf(100 * r.e / r.m, 0)}% · ${nf(100 * r.p / r.m, 0)}%` : '')}
      ${kpi('Puntos', r.m ? r.pts : '—', r.m ? nf(r.ppg, 2) + ' por partido' : '')}${kpi('Goles propios · rival', `${prom(g('gf'))} · ${prom(g('gc'))}`, 'promedio por partido ' + cob(g('gf')))}
      ${kpi('Goles totales del partido', prom(g('gt')), 'promedio ' + cob(g('gt')))}${kpi('Córners propios · rival', `${prom(g('co'))} · ${prom(g('cc'))}`, 'promedio ' + cob(g('co')))}
      ${kpi('Córners totales', prom(g('ct')), 'promedio ' + cob(g('ct')))}${kpi('Remates · al arco', `${prom(g('sh'))} · ${prom(g('sa'))}`, 'promedio ' + cob(g('sh')))}
      ${kpi('Amarillas propias · totales', `${prom(g('am'))} · ${prom(g('amt'))}`, 'promedio ' + cob(g('am')))}${kpi('Posesión', g('po').n ? nf(g('po').prom, 1) + '%' : prom(g('po')), cob(g('po')))}
      ${kpi('xG propio · rival', `${prom(g('xg'))} · ${prom(g('xga'))}`, 'solo partidos con xG de la fuente ' + cob(g('xg')))}
      ${kpi('Racha actual', rc.act ? `${rc.act[1]} ${rc.act[0] === 'G' ? 'victorias' : rc.act[0] === 'E' ? 'empates' : 'derrotas'}` : '—', `invicto en los últimos ${rc.invic}`)}</div>
      <div class="ti-forma">${Y.slice(0, 10).map(x => `<a class="r${x.res}" href="${linkPartido(x) || '#'}" title="${esc(fechaC(x.f) + ' · ' + x.ci.n + ' · ' + nomAf(x.riv, doc) + ' ' + x.gf + '-' + x.gc)}">${x.res === 'G' ? 'G' : x.res === 'E' ? 'E' : 'P'}</a>`).join('')}<small>últimos ${Math.min(10, Y.length)}, el más reciente a la izquierda</small></div>
      <div class="ti-dos">${ventanas(X, F)}${formaLista(Y, doc)}</div>
      <h3>Tendencias destacadas</h3>${tr.length ? `<div class="ti-tg">${tr.map(t => tarjetaTend(t, T, doc, D.ind.gen)).join('')}</div><p class="nota"><a href="${rutaEq(T, 'tendencias')}">Ver todas las tendencias →</a></p>` : '<p class="ti-sd">Sin tendencias con al menos 5 partidos y 75 % de cumplimiento en estos filtros.</p>'}`;
  }
  /* Comparación por ventanas (diseño Figma, escritorio y tablet): misma condición y competición, sin el tope de partidos */
  function ventanas(X, F) {
    const base = filtrar(X, {...F, n: 'todos'}, true), K = [5, 10, 20, 50, 100];
    const fil = [['Victorias', x => x.res ? x.res === 'G' : null], ['Más de 2,5 goles', x => { const v = IND.gt[1](x, F.mom); return v == null ? null : v > 2.5; }],
      ['Ambos marcan', x => { const a = IND.gf[1](x, F.mom), b = IND.gc[1](x, F.mom); return a == null || b == null ? null : a > 0 && b > 0; }],
      ['Más de 8,5 córners', x => { const v = IND.ct[1](x); return v == null ? null : v > 8.5; }], ['Más de 5,5 remates al arco', x => { const v = IND.sa[1](x); return v == null ? null : v > 5.5; }]];
    const celda = (f, k) => { if (base.length < k) return `<td class="ti-ins"><b>Insuficientes</b><small>hay ${base.length}</small></td>`;
      const R = base.slice(0, k).map(f).filter(v => v != null); if (R.length < k) return `<td class="ti-ins"><b>Sin cobertura</b><small>${R.length} con dato</small></td>`;
      const h = R.filter(Boolean).length, p = 100 * h / k; return `<td><b class="${p >= 75 ? 'pos' : ''}">${nf(p, 0)}%</b> <small>${h}/${k}</small></td>`; };
    return `<section class="ti-vent"><h3>Cómo cambia según cuántos partidos mirás</h3><p class="nota">Mismos filtros de competición, condición y período. Cada celda: porcentaje y veces que se cumplió / partidos de la ventana.</p>
      <div class="scroll"><table class="t ti-tab"><thead><tr><th class="ti-c1">Indicador</th>${K.map(k => `<th>Últ. ${k}</th>`).join('')}</tr></thead>
      <tbody>${fil.map(([n, f]) => `<tr><td class="ti-c1">${n}</td>${K.map(k => celda(f, k)).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  }
  function formaLista(Y, doc) {
    return `<section class="ti-flist" aria-label="Forma reciente"><h3>Forma reciente</h3><ol>${Y.slice(0, 10).map(x => `<li><a href="${linkPartido(x) || '#'}"><i class="r${x.res}">${x.res || '–'}</i><time>${esc(new Date(x.f).toLocaleDateString('es-AR', {day: '2-digit', month: 'short'}).replace('.', ''))}</time><b>${esc(nomAf(x.riv, doc))}</b><small>${esc(x.ci.n)} · ${x.cond === 'L' ? 'local' : x.cond === 'V' ? 'visitante' : 'neutral'}</small><span>${x.gf}-${x.gc}</span></a></li>`).join('')}</ol><p class="nota">Goles del equipo primero. Tocá un partido para abrirlo.</p></section>`;
  }
  function svgLinea(series, yMax, etq) {
    const W = 640, H = 170, p = 28, n = Math.max(...series.map(s => s.v.length)); if (n < 2) return '<p class="ti-sd">Datos insuficientes para el gráfico.</p>';
    const X = i => p + i / (n - 1) * (W - p - 8), Yp = v => 8 + (1 - v / yMax) * (H - 30);
    return `<svg class="ti-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(etq)}">${[0, yMax / 2, yMax].map(t => `<line x1="${p}" x2="${W - 8}" y1="${Yp(t)}" y2="${Yp(t)}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${p - 4}" y="${Yp(t) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${nf(t, 1)}</text>`).join('')}
      ${series.map(s => `<polyline fill="none" stroke="${s.c}" stroke-width="2.4" points="${s.v.map((v, i) => v == null ? '' : X(i).toFixed(1) + ',' + Yp(v).toFixed(1)).filter(Boolean).join(' ')}"/>`).join('')}<text x="${W - 8}" y="${H - 6}" text-anchor="end" font-size="11" fill="var(--mute)">${esc(etq)}</text></svg>
      <div class="ti-ley">${series.map(s => `<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('')}</div>`;
  }
  function tForma(Y, X, F, T, doc) {
    const base = filtrar(X, {...F, n: 'todos'}, true), ta = tempActual(X), now = Date.now();
    const cmp = [['Últimos 5', base.slice(0, 5)], ['Últimos 10', base.slice(0, 10)], ['Últimos 30', base.slice(0, 30)], ['Últimos 30 días', base.filter(x => now - new Date(x.f) <= 30 * 864e5)], ['Últimos 90 días', base.filter(x => now - new Date(x.f) <= 90 * 864e5)],
      ['Temporada actual', base.filter(x => x.t === ta)], ['Temporada anterior', base.filter(x => x.t === ta - 1)], ['Local', base.filter(x => x.cond === 'L')], ['Visitante', base.filter(x => x.cond === 'V')],
      ['Nacional (liga y copas)', base.filter(x => ['liga', 'copa', 'supercopa'].includes(x.ci.tipo) && x.lg !== 531)], ['Internacional', base.filter(x => x.ci.tipo === 'intl' || x.lg === 531)]];
    const niv = D.ind.niv || {}, nivRiv = x => niv[x.riv]; const conN = base.filter(x => nivRiv(x) != null);
    cmp.push(['Rivales de nivel alto (≥1,8 pts/partido en su liga)', conN.filter(x => nivRiv(x) >= 1.8)], ['Rivales de nivel medio (1,2–1,8)', conN.filter(x => nivRiv(x) >= 1.2 && nivRiv(x) < 1.8)], ['Rivales de nivel bajo (<1,2)', conN.filter(x => nivRiv(x) < 1.2)]);
    const fila = ([t, L]) => { const r = rend(L), a = agg(L, 'gf', 'c'), b = agg(L, 'gc', 'c'), c = agg(L, 'ct', 'c'), s = agg(L, 'sh', 'c');
      return `<tr><td class="ti-c1">${t}</td><td>${L.length || '—'}</td><td>${r.m ? nf(r.ppg, 2) : '—'}</td><td>${r.m ? nf(100 * r.g / r.m, 0) + '%' : '—'}</td><td>${prom(a)}</td><td>${prom(b)}</td><td>${prom(c)}</td><td>${prom(s)}</td></tr>`; };
    const cron = [...base].reverse(), acum = []; let sp = 0; cron.forEach((x, i) => { const w = cron.slice(Math.max(0, i - 4), i + 1); acum.push(w.reduce((a, y) => a + (y.res === 'G' ? 3 : y.res === 'E' ? 1 : 0), 0) / w.length); sp += 0; });
    const gfm = cron.map((x, i) => { const w = cron.slice(Math.max(0, i - 4), i + 1); return w.reduce((a, y) => a + y.gf, 0) / w.length; }), gcm = cron.map((x, i) => { const w = cron.slice(Math.max(0, i - 4), i + 1); return w.reduce((a, y) => a + y.gc, 0) / w.length; });
    return `<h3>Evolución (promedio móvil de 5 partidos, del más viejo al más reciente)</h3>${svgLinea([{n: 'Puntos por partido', c: '#33EBFF', v: acum}, {n: 'Goles propios', c: '#37c46f', v: gfm}, {n: 'Goles del rival', c: '#ff7a8a', v: gcm}], 3, `${cron.length} partidos`)}
      <h3>Comparaciones</h3><div class="scroll"><table class="t ti-tab"><thead><tr><th class="ti-c1">Muestra</th><th>PJ</th><th>Pts/PJ</th><th>% victorias</th><th>Goles prop.</th><th>Goles riv.</th><th>Córners tot.</th><th>Remates</th></tr></thead><tbody>${cmp.map(fila).join('')}</tbody></table></div>
      <p class="nota">Cada fila usa los filtros de competición y condición elegidos arriba (no la cantidad). El nivel de cada rival son sus puntos por partido en su liga dentro de nuestra base (${Object.keys(niv).length} equipos). Los cambios entre muestras pueden deberse a la dificultad de los rivales, rotaciones, lesiones o cambios de entrenador: una diferencia no prueba la causa.</p>`;
  }
  function tablaInd(Y, F, keys) {
    return `<div class="scroll"><table class="t ti-tab"><thead><tr><th class="ti-c1">Indicador</th><th>Promedio</th><th>Total</th><th>Mediana</th><th>Mín.</th><th>Máx.</th><th>Con dato</th></tr></thead><tbody>${keys.map(k => { const a = agg(Y, k, F.mom), d = IND[k][2];
      return `<tr><td class="ti-c1">${IND[k][0]}</td><td><b>${prom(a, d)}</b></td><td>${a.n ? nf(a.tot, d === 1 ? 0 : 0) : '—'}</td><td>${a.n ? nf(a.med, d === 0 ? 0 : 1) : '—'}</td><td>${a.n ? nf(a.min, 0) : '—'}</td><td>${a.n ? nf(a.max, 0) : '—'}</td><td>${a.n}/${a.N}</td></tr>`; }).join('')}</tbody></table></div>`;
  }
  function tEstadisticas(Y, X, F, T, doc) {
    const r = rend(Y, F.mom), rc = rachas(Y), fd = fdDeAf(T);
    return `<h3>Rendimiento</h3><div class="ti-kg">${kpi('Partidos', r.n)}${kpi('Victorias', r.m ? pc(r.g, r.m) : '—')}${kpi('Empates', r.m ? pc(r.e, r.m) : '—')}${kpi('Derrotas', r.m ? pc(r.p, r.m) : '—')}${kpi('Puntos · por partido', r.m ? `${r.pts} · ${nf(r.ppg, 2)}` : '—')}
      ${kpi('Mejor racha de victorias', rc.maxG)}${kpi('Mayor racha invicta', rc.maxInv)}${kpi('Mayor racha de derrotas', rc.maxP)}${kpi('Mayor racha sin ganar', rc.maxSinG)}</div>
      <h3>Goles</h3>${tablaInd(Y, F, ['gf', 'gc', 'gt'])}<h3>Córners</h3>${tablaInd(Y, F, ['co', 'cc', 'ct'])}<h3>Remates</h3>${tablaInd(Y, F, ['sh', 'sa', 'sf', 'sb', 'si', 'so', 'shr', 'sar', 'xg', 'xga'])}
      <h3>Disciplina</h3>${tablaInd(Y, F, ['am', 'amr', 'amt', 'ro', 'ror', 'fo', 'fr'])}<h3>Control del juego</h3>${tablaInd(Y, F, ['po', 'pa', 'pc', 'pp', 'of', 'at'])}
      <p class="nota">"Con dato" = partidos de la muestra que traen ese indicador. Un partido sin estadísticas no cuenta como cero. Córners, remates, faltas, posesión y pases vienen solo del partido completo: la fuente no los separa por tiempo.</p>
      ${fd ? `<p class="nota"><a href="#equipoClasico-${fd}">Ficha clásica del equipo (base football-data.org, goles desde 2024) →</a></p>` : ''}`;
  }
  function tHistorial(Y, X, F, T, doc) {
    const o = F.ord || 'f', L = [...Y].sort((a, b) => o === 'f' ? 0 : o === 'gf' ? b.gf - a.gf : o === 'ct' ? (IND.ct[1](b) ?? -1) - (IND.ct[1](a) ?? -1) : o === 'riv' ? nomAf(a.riv, doc).localeCompare(nomAf(b.riv, doc)) : 0);
    const th = (k, t) => `<th><button type="button" class="ti-ord" data-tiord="${k}" aria-pressed="${o === k}">${t}${o === k ? ' ▾' : ''}</button></th>`;
    const nsel = (F.sel || []).length;
    return `<div class="ti-histbar"><span>${nsel ? `${nsel} partidos elegidos` : 'Marcá partidos para analizarlos aparte'}</span><button type="button" class="btn" data-tisolo="1" ${nsel ? '' : 'disabled'} aria-pressed="${!!F.solo}">${F.solo ? 'Ver todos' : 'Analizar solo los elegidos'}</button><button type="button" class="btn" data-tiselx="1" ${nsel ? '' : 'disabled'}>✕ Quitar selección</button></div>
      <div class="scroll"><table class="t ti-tab ti-hist"><thead><tr><th></th>${th('f', 'Fecha')}<th>Competición</th>${th('riv', 'Rival')}<th>Cond.</th>${th('gf', 'Resultado')}<th>Desc.</th><th>Córners</th><th>Remates</th><th>Al arco</th><th>Amarillas</th><th>Rojas</th><th>Posesión</th><th>xG</th><th></th></tr></thead><tbody>
      ${L.map(x => { const s = x.sp, q = x.sr, lk = linkPartido(x), ch = (F.sel || []).includes(x.id);
        return `<tr><td><input type="checkbox" data-tisel="${x.id}" ${ch ? 'checked' : ''} aria-label="Elegir partido"></td><td>${fechaC(x.f)}</td><td class="ti-cn">${esc(x.ci.n)}<small>${esc(TIPO_N[x.ci.tipo] || '')}</small></td><td class="ti-riv">${esc0(x.riv, doc, 'xs')}<span>${esc(nomAf(x.riv, doc))}</span></td><td>${x.cond}</td>
        <td><b class="${RCL[x.res]}">${x.res} ${x.gf}-${x.gc}</b>${x.alargue ? `<small>90' · final ${x.L ? x.r.gl : x.r.gv}-${x.L ? x.r.gv : x.r.gl}${x.pen ? ' (pen.)' : ''}</small>` : ''}</td><td>${x.hf == null ? '—' : x.hf + '-' + x.hc}</td>
        <td>${s ? s.co + '-' + q.co : '—'}</td><td>${s && s.sh != null ? s.sh + '-' + q.sh : '—'}</td><td>${s && s.sa != null ? s.sa + '-' + q.sa : '—'}</td><td>${s ? s.am + '-' + q.am : x.ev ? tarjTramo(x, 'c', true, false) + '-' + tarjTramo(x, 'c', false, false) : '—'}</td><td>${s ? s.ro + '-' + q.ro : '—'}</td><td>${s && s.po != null ? s.po + '%' : '—'}</td><td>${s && s.xg != null ? nf(s.xg, 2) + '-' + nf(q.xg, 2) : '—'}</td>
        <td>${lk ? `<a href="${lk}">Detalle</a>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="nota">Los números de cada columna son propios-rival. Resultado a los 90 minutos (si hubo alargue, se aclara el final). "—" = la fuente no trae ese dato para ese partido. Cond.: L local, V visitante, N cancha neutral (estimada: finales a partido único o fuera de su estadio habitual).</p>`;
  }
  function tCompeticiones(Y, X, F, T, doc) {
    const base = filtrar(X, {...F, comp: 'todas', n: 'todos'}, true).filter(x => F.n === 'todos' || true);
    const lgs = [...new Set(base.map(x => x.lg))].sort((a, b) => base.filter(x => x.lg === b).length - base.filter(x => x.lg === a).length);
    const cols = [...lgs.map(l => [compInfo(l).n, base.filter(x => x.lg === l)]), ['Todas las oficiales', base.filter(x => x.ci.tipo !== 'amistoso')]].map(([t, L]) => [t, F.n === 'todos' ? L : L.slice(0, +F.n)]);
    const filas = [['Partidos', L => L.length], ['Victorias', L => { const r = rend(L); return r.m ? `${r.g} <small>(${nf(100 * r.g / r.m, 0)}%)</small>` : '—'; }], ['Empates', L => rend(L).e ?? '—'], ['Derrotas', L => rend(L).p ?? '—'], ['Puntos por partido', L => { const r = rend(L); return r.m ? nf(r.ppg, 2) : '—'; }],
      ...['gf', 'gc', 'gt', 'co', 'cc', 'ct', 'sh', 'sa', 'xg', 'am', 'amt', 'fo', 'po'].map(k => [IND[k][0] + ' (prom.)', L => { const a = agg(L, k, 'c'); return a.n ? `${nf(a.prom, 2)} <small class="ti-cob">${a.n}/${a.N}</small>` : '<span class="ti-sd">Sin cobertura</span>'; }]),
      ['Más de 2,5 goles', L => pc(L.filter(x => x.gf + x.gc > 2.5).length, L.length)], ['Ambos marcan', L => pc(L.filter(x => x.gf > 0 && x.gc > 0).length, L.length)], ['Valla invicta', L => pc(L.filter(x => x.gc === 0).length, L.length)]];
    return `<p class="sub">Cada columna aplica el período, la condición y la cantidad (${F.n === 'todos' ? 'todos' : 'últimos ' + F.n} de cada competición). "Todas las oficiales" se calcula con los partidos individuales, no promediando promedios.</p>
      <div class="scroll"><table class="t ti-tab ti-comp"><thead><tr><th class="ti-c1">Indicador</th>${cols.map(([t]) => `<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>${filas.map(([t, f]) => `<tr><td class="ti-c1">${t}</td>${cols.map(([, L]) => `<td>${L.length ? f(L) : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="nota">Los amistosos van aparte y no entran en "Todas las oficiales".</p>`;
  }
  function umbrales(Y, k, Ls, mom) {
    const v = Y.map(x => IND[k][1](x, mom)).filter(a => a != null), n = v.length;
    if (!n) return '<p class="ti-sd">Sin cobertura para este indicador con los filtros elegidos.</p>';
    return `<div class="scroll"><table class="t ti-tab ti-umb"><thead><tr><th class="ti-c1">Línea</th><th>Más de</th><th>Menos de</th></tr></thead><tbody>${Ls.map(l => { const o = v.filter(a => a > l).length; return `<tr><td class="ti-c1">${nf(l, 1)}</td><td>${pc(o, n)}</td><td>${pc(n - o, n)}</td></tr>`; }).join('')}</tbody></table></div><p class="nota">Sobre ${n} partidos con dato.</p>`;
  }
  function distrib(Y, k) {
    const v = Y.map(x => IND[k][1](x, 'c')).filter(a => a != null); if (!v.length) return '';
    const mx = Math.max(...v), c = Array.from({length: mx + 1}, (_, i) => v.filter(a => a === i).length), top = Math.max(...c);
    return `<div class="ti-dist" role="img" aria-label="Distribución de ${esc(IND[k][0])}">${c.map((q, i) => `<div><i style="height:${top ? Math.round(100 * q / top) : 0}%" title="${i}: ${q} partidos"></i><small>${i}</small></div>`).join('')}</div>`;
  }
  const LIN_G = [0.5, 1.5, 2.5, 3.5, 4.5, 5.5];
  function tGoles(Y, X, F, T, doc) {
    const n = Y.length, F1 = Y.filter(x => x.ev), prim = F1.map(x => x.ev.filter(e => e.t[0] === 'G' && e.m <= 120).sort((a, b) => a.m - b.m || a.x - b.x)[0]).filter(Boolean);
    const bucket = propio => SEG.map(([a, b]) => F1.reduce((s, x) => s + x.ev.filter(e => e.t[0] === 'G' && e.p === propio && e.m >= a && (b === 90 ? e.m <= 90 : b === 45 ? e.m <= 45 : e.m <= b)).length, 0));
    const bp = bucket(true), br = bucket(false), mxb = Math.max(1, ...bp, ...br);
    const h = Y.filter(x => x.hf != null);
    return `<div class="ti-kg">${kpi('Goles propios', `${Y.reduce((s, x) => s + x.gf, 0)}`, `prom. ${n ? nf(Y.reduce((s, x) => s + x.gf, 0) / n) : '—'}`)}${kpi('Goles del rival', `${Y.reduce((s, x) => s + x.gc, 0)}`, `prom. ${n ? nf(Y.reduce((s, x) => s + x.gc, 0) / n) : '—'}`)}${kpi('Goles totales por partido', n ? nf(Y.reduce((s, x) => s + x.gf + x.gc, 0) / n) : '—')}
      ${kpi('1.er tiempo propios · rival', h.length ? `${h.reduce((s, x) => s + x.hf, 0)} · ${h.reduce((s, x) => s + x.hc, 0)}` : '—', `${h.length} partidos con descanso`)}${kpi('2.º tiempo propios · rival', h.length ? `${h.reduce((s, x) => s + x.gf - x.hf, 0)} · ${h.reduce((s, x) => s + x.gc - x.hc, 0)}` : '—')}
      ${kpi('Convirtió primero', pc(prim.filter(e => e.p).length, F1.length))}${kpi('Recibió primero', pc(prim.filter(e => !e.p).length, F1.length))}${kpi('Sin goles (0-0)', pc(F1.length - prim.length, F1.length))}
      ${kpi('Valla invicta', pc(Y.filter(x => x.gc === 0).length, n))}${kpi('Sin convertir', pc(Y.filter(x => x.gf === 0).length, n))}${kpi('Ambos marcaron', pc(Y.filter(x => x.gf > 0 && x.gc > 0).length, n))}</div>
      <h3>Minutos en que convierte y recibe</h3><div class="ti-min">${SEG.map(([a, b], i) => `<div><span>${a}'–${b}'${b === 45 || b === 90 ? '+' : ''}</span><i class="p" style="width:${100 * bp[i] / mxb}%"></i><b>${bp[i]}</b><i class="r" style="width:${100 * br[i] / mxb}%"></i><b>${br[i]}</b></div>`).join('')}</div>
      <div class="ti-ley"><span><i style="background:#37c46f"></i>convertidos</span><span><i style="background:#ff7a8a"></i>recibidos</span><small>${F1.length} de ${n} partidos con minuto de los goles (no incluye alargue).</small></div>
      <h3>Más y menos de</h3><div class="ti-3">${[['gt', 'Goles totales del partido'], ['gf', 'Goles propios'], ['gc', 'Goles del rival']].map(([k, t]) => `<div><h4>${t}</h4>${umbrales(Y, k, LIN_G, F.mom)}</div>`).join('')}</div>`;
  }
  function tCorners(Y, X, F, T, doc) {
    const L = Array.from({length: 21}, (_, i) => i + 0.5), a = k => agg(Y, k, 'c');
    return `<div class="ti-kg">${['co', 'cc', 'ct'].map(k => kpi(IND[k][0], prom(a(k)), a(k).n ? `mediana ${nf(a(k).med, 1)} · mín. ${a(k).min} · máx. ${a(k).max} · ${cob(a(k))}` : '')).join('')}</div>
      ${F.mom !== 'c' ? '<p class="aviso">Córners por tiempo: sin cobertura. La fuente da los córners del partido completo; se muestran esos.</p>' : ''}
      <h3>Distribución de córners totales</h3>${distrib(Y, 'ct')}<h3>Umbrales (0,5 a 20,5)</h3>
      <div class="ti-3">${[['ct', 'Totales del partido'], ['co', 'Propios'], ['cc', 'Del rival']].map(([k, t]) => `<div><h4>${t}</h4>${umbrales(Y, k, L, 'c')}</div>`).join('')}</div>`;
  }
  function tRemates(Y, X, F, T, doc) {
    const a = k => agg(Y, k, 'c'), sh = a('sh'), sa = a('sa'), gl = Y.filter(x => x.sp && x.sp.sh != null);
    const conv = gl.length ? gl.reduce((s, x) => s + x.gf, 0) / Math.max(1, gl.reduce((s, x) => s + x.sp.sh, 0)) : null, prec = sh.n ? sa.tot / Math.max(1, sh.tot) : null;
    const cron = [...Y].reverse();
    return `<div class="ti-kg">${kpi('Remates por partido', prom(sh), cob(sh))}${kpi('Al arco', prom(sa), cob(sa))}${kpi('Precisión (al arco / total)', prec == null ? '—' : nf(100 * prec, 1) + '%')}${kpi('Conversión (goles / remates)', conv == null ? '—' : nf(100 * conv, 1) + '%')}
      ${kpi('Remates concedidos', prom(a('shr')), cob(a('shr')))}${kpi('xG propio · rival', `${prom(a('xg'))} · ${prom(a('xga'))}`, `${a('xg').n} partidos con xG de la fuente`)}</div>
      ${F.mom !== 'c' ? '<p class="aviso">Remates por tiempo: sin cobertura. Se muestran los del partido completo.</p>' : ''}
      <h3>Producción ofensiva partido a partido</h3>${svgLinea([{n: 'Remates', c: '#33EBFF', v: cron.map(x => st(x, 'sh', true))}, {n: 'Al arco', c: '#37c46f', v: cron.map(x => st(x, 'sa', true))}, {n: 'Remates del rival', c: '#ff7a8a', v: cron.map(x => st(x, 'sh', false))}], Math.max(10, ...cron.map(x => st(x, 'sh', true) || 0), ...cron.map(x => st(x, 'sh', false) || 0)), `${cron.length} partidos, del más viejo al más reciente`)}
      ${tablaInd(Y, {mom: 'c'}, ['sh', 'sa', 'sf', 'sb', 'si', 'so', 'shr', 'sar', 'xg', 'xga'])}
      <h3>Más y menos de</h3><div class="ti-3"><div><h4>Remates</h4>${umbrales(Y, 'sh', LINEAS.sh, 'c')}</div><div><h4>Remates al arco</h4>${umbrales(Y, 'sa', LINEAS.sa, 'c')}</div></div>`;
  }
  function tTarjetas(Y, X, F, T, doc) {
    const a = k => agg(Y, k, F.mom), F1 = Y.filter(x => x.ev);
    const bk = propio => SEG.map(([x0, x1]) => F1.reduce((s, x) => s + x.ev.filter(e => e.p === propio && (e.t === 'A' || e.t === 'AR') && e.m >= x0 && (x1 === 90 ? e.m <= 90 : x1 === 45 ? e.m <= 45 : e.m <= x1)).length, 0));
    const bp = bk(true), br = bk(false), mx = Math.max(1, ...bp, ...br), exp = F1.filter(x => x.ev.some(e => e.p && (e.t === 'R' || e.t === 'AR'))).length;
    return `<div class="ti-kg">${kpi('Amarillas propias', prom(a('am')), cob(a('am')))}${kpi('Amarillas del rival', prom(a('amr')), cob(a('amr')))}${kpi('Amarillas totales', prom(a('amt')), cob(a('amt')))}${kpi('Rojas propias', prom(a('ro')), cob(a('ro')))}
      ${kpi('Partidos con expulsión propia', pc(exp, F1.length))}${kpi('Faltas cometidas', prom(agg(Y, 'fo', 'c')), cob(agg(Y, 'fo', 'c')))}${kpi('Faltas recibidas', prom(agg(Y, 'fr', 'c')), 'faltas del rival ' + cob(agg(Y, 'fr', 'c')))}</div>
      <h3>Amarillas por tramo</h3><div class="ti-min">${SEG.map(([x0, x1], i) => `<div><span>${x0}'–${x1}'${x1 === 45 || x1 === 90 ? '+' : ''}</span><i class="p am" style="width:${100 * bp[i] / mx}%"></i><b>${bp[i]}</b><i class="r" style="width:${100 * br[i] / mx}%"></i><b>${br[i]}</b></div>`).join('')}</div>
      <div class="ti-ley"><span><i style="background:#f5c542"></i>propias</span><span><i style="background:#ff7a8a"></i>del rival</span><small>${F1.length} partidos con minuto de las tarjetas.</small></div>
      <h3>Más y menos de</h3><div class="ti-3"><div><h4>Amarillas totales</h4>${umbrales(Y, 'amt', [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5], F.mom)}</div><div><h4>Amarillas propias</h4>${umbrales(Y, 'am', [0.5, 1.5, 2.5, 3.5, 4.5], F.mom)}</div></div>`;
  }
  function tSituaciones(Y, X, F, T, doc) {
    const E = Y.filter(x => x.ev), n = E.length;
    const marc = (x, hasta) => { let a = 0, b = 0; for (const e of x.ev.filter(e => e.t[0] === 'G' && e.m <= hasta).sort((p, q) => p.m - q.m || p.x - q.x)) e.p ? a++ : b++; return [a, b]; };
    const sec = x => x.ev.filter(e => e.t[0] === 'G' && e.m <= 90).sort((p, q) => p.m - q.m || p.x - q.x);
    const estuvo = (x, f) => { let a = 0, b = 0; for (const e of sec(x)) { e.p ? a++ : b++; if (f(a, b)) return true; } return false; };
    const res = L => { const g = L.filter(x => x.res === 'G').length, e = L.filter(x => x.res === 'E').length; return `ganó ${g}, empató ${e}, perdió ${L.length - g - e}`; };
    const c01 = E.filter(x => { const s = sec(x); return s.length && !s[0].p; }), c02 = E.filter(x => estuvo(x, (a, b) => a === 0 && b === 2));
    const lead = E.filter(x => estuvo(x, (a, b) => a > b)), perd = lead.filter(x => x.res !== 'G');
    const roja = E.filter(x => x.ev.some(e => e.p && (e.t === 'R' || e.t === 'AR')));
    const tras = (m) => E.reduce((s, x) => s + x.ev.filter(e => e.t[0] === 'G' && e.p && e.m > m && e.m <= 90).length, 0), trasR = (m) => E.reduce((s, x) => s + x.ev.filter(e => e.t[0] === 'G' && !e.p && e.m > m && e.m <= 90).length, 0);
    const modelo = Y.map(x => { const lk = linkPartido(x); if (!lk) return null; const p = S.byId && S.byId.get(+lk.split('-')[1]); if (!p || !p.m) return null; const pr = x.L ? p.m.p1 : p.m.p2; return [x, pr]; }).filter(Boolean);
    const fav = modelo.filter(([, pr]) => pr >= 0.5).map(a => a[0]), nofav = modelo.filter(([, pr]) => pr < 0.33).map(a => a[0]);
    const niv = D.ind.niv || {}, sup = Y.filter(x => niv[x.riv] != null && niv[T] != null && niv[x.riv] > niv[T] + 0.2), inf = Y.filter(x => niv[x.riv] != null && niv[T] != null && niv[x.riv] < niv[T] - 0.2);
    const fila = (t, L, extra) => `<tr><td class="ti-c1">${t}</td><td>${L.length}</td><td>${L.length ? res(L) : '<span class="ti-sd">Sin casos</span>'}</td><td>${extra || ''}</td></tr>`;
    return `<p class="sub">Casos históricos con los filtros actuales. ${n} de ${Y.length} partidos traen el minuto de cada gol y tarjeta; el resto no se reconstruye.</p>
      <div class="scroll"><table class="t ti-tab"><thead><tr><th class="ti-c1">Situación</th><th>Casos</th><th>Final</th><th>Detalle</th></tr></thead><tbody>
      ${fila('Empezó perdiendo 0-1', c01, c01.length ? `empató o remontó: ${pc(c01.filter(x => x.res !== 'P').length, c01.length)} · remontó: ${pc(c01.filter(x => x.res === 'G').length, c01.length)}` : '')}
      ${fila('Estuvo 0-2 abajo', c02, c02.length ? `no perdió: ${pc(c02.filter(x => x.res !== 'P').length, c02.length)}` : '')}
      ${fila('Estuvo en ventaja', lead, lead.length ? `perdió la ventaja (no ganó): ${pc(perd.length, lead.length)}` : '')}
      ${fila('Con una expulsión propia', roja, '')}
      ${fila('Favorito según el modelo AD (≥50 %)', fav, fav.length ? `${modelo.length} partidos con modelo` : 'Solo partidos de la base con modelo AD')}
      ${fila('No favorito según el modelo AD (<33 %)', nofav, '')}
      ${fila('Ante rivales de mejor nivel (pts/partido de liga)', sup, '')}${fila('Ante rivales de menor nivel', inf, '')}</tbody></table></div>
      <h3>Goles en los minutos finales</h3><div class="ti-kg">${[60, 75, 85].map(m => kpi(`Después del ${m}'`, `${tras(m)} · ${trasR(m)}`, `convertidos · recibidos en ${n} partidos`)).join('')}</div>
      <p class="nota">Sin cobertura: producción de remates mientras pierde y rendimiento minuto a minuto después de una expulsión (la fuente da los remates del partido completo, no por minuto). Pocos casos = conclusión débil: mirá siempre la columna "Casos".</p>`;
  }
  function tTendencias(Y, X, F, T, doc) {
    const tr = tendencias(X, F, T, doc, 30);
    return `<p class="sub">Patrones detectados automáticamente con los filtros de competición, condición y período: se busca, para cada indicador, la ventana de 5 a 20 partidos más sólida (límite inferior del intervalo de 95 %), con al menos 75 % de cumplimiento y 15 puntos por encima de la frecuencia general de todos los equipos (así no aparecen obviedades como "más de 0,5 goles"). Tocá una tendencia para ver los partidos que la justifican.</p>
      ${tr.length ? `<div class="ti-tg">${tr.map(t => tarjetaTend(t, T, doc, D.ind.gen)).join('')}</div>` : '<p class="ti-sd">Datos insuficientes para detectar tendencias con estos filtros.</p>'}
      <div class="aviso"><b>Frecuencia histórica no es probabilidad.</b> Un 100 % en 5 partidos aporta menos evidencia que un 87 % en 100 partidos. Que algo se cumpliera 6 de 6 veces no garantiza que vuelva a pasar.</div>`;
  }
  function tJugadores(Y, X, F, T, doc) {
    const J = doc.jug; if (!J || !J.L.length) return '<p class="ti-sd">Sin cobertura de jugadores para este equipo.</p>';
    return `<p class="sub">Temporada ${J.t}/${String(J.t + 1).slice(2)} en las competiciones cargadas. Sumado por AnalyticData desde las fichas de cada partido (API-Football). Fotos: API-Football.</p>
      <div class="ti-jug">${J.L.map(j => `<div class="ti-j"><img src="${esc(j.foto || '')}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><div><b>${esc(j.n)}</b><small>${esc({G: 'Arquero', D: 'Defensor', M: 'Mediocampista', F: 'Delantero'}[j.pos] || '')}</small>
        <span>${j.pj} PJ (${j.tit} tit.) · ${j.min}' · <b>${j.gol}</b> goles · ${j.asi} asist. · ${j.rem} remates · ${j.ama} am.${j.roj ? ' · ' + j.roj + ' roj.' : ''}${j.rat ? ' · nota ' + nf(j.rat, 2) : ''}</span></div></div>`).join('')}</div>`;
  }
  function tComparador(Y, X, F, T, doc) {
    const vs = F.vs && +F.vs !== T ? +F.vs : null, opts = D.ind ? Object.entries(D.ind.equipos).sort((a, b) => nomAf(+a[0]).localeCompare(nomAf(+b[0]))) : [];
    const sel = `<label class="ti-f ti-fvs"><span>Comparar con</span><select data-ti="vs"><option value="">Elegí un equipo</option>${opts.map(([k]) => `<option value="${k}" ${+k === vs ? 'selected' : ''}>${esc(nomAf(+k))}</option>`).join('')}</select></label>`;
    if (!vs) return sel + '<p class="sub">Elegí un equipo para verlos lado a lado con los mismos filtros. Desde un partido, el rival ya viene elegido.</p>';
    const d2 = D.eq[vs] || cargarEq(vs); if (!d2) return sel + '<p class="sub">Cargando…</p>'; if (d2.error) return sel + `<p class="aviso">No se pudo leer el equipo (${esc(d2.error)}).</p>`;
    const X2 = d2.partidos.map(r => vista(r, vs, d2));
    const cA = F.cA || F.cond, cB = F.cB || (F.cond === 'L' ? 'V' : F.cond === 'V' ? 'L' : F.cond);
    const YA = filtrar(X, {...F, cond: cA}), YB = filtrar(X2, {...F, cond: cB, comp: compOpc(X2).some(o => o[0] === F.comp) ? F.comp : 'of'});
    const rA = rend(YA), rB = rend(YB);
    const fil = (t, a, b, mejorAlto = true) => { const av = typeof a === 'number', w = av && typeof b === 'number' && a !== b ? (a > b) === mejorAlto ? 'A' : 'B' : '';
      return `<tr><td class="${w === 'A' ? 'ti-w' : ''}">${av ? nf(a, 2) : a}</td><td class="ti-c1 ti-mid">${t}</td><td class="${w === 'B' ? 'ti-w' : ''}">${typeof b === 'number' ? nf(b, 2) : b}</td></tr>`; };
    const P = (L, k) => { const a = agg(L, k, 'c'); return a.n ? a.prom : 'Sin cobertura'; };
    const h2h = X.filter(x => x.riv === vs);
    const tA = tendencias(X, {...F, cond: cA}, T, doc, 20), tB = tendencias(X2, {...F, cond: cB, comp: 'of'}, vs, d2, 20);
    const fam = t => t.id.split(':')[0], coin = [], contra = [];
    for (const a of tA) for (const b of tB) { if (fam(a) !== fam(b) || !['gt', 'ct', 'amt'].includes(fam(a)) && !['btts', 'nobtts'].includes(a.id)) continue; if (a.id === b.id) coin.push([a, b]); else if (a.id.split(':')[1] !== b.id.split(':')[1] || (a.id === 'btts') !== (b.id === 'btts')) contra.push([a, b]); }
    const cs = (k, v) => `<select data-ti="${k}">${COND_OPC.map(([c, t]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    return sel + `<div class="ti-vs-h"><div>${esc0(T, doc)}<b>${esc(nomAf(T, doc))}</b><label>${cs('cA', cA)}</label><small>${YA.length} partidos</small></div><span>VS</span><div>${esc0(vs, d2)}<b>${esc(nomAf(vs, d2))}</b><label>${cs('cB', cB)}</label><small>${YB.length} partidos</small></div></div>
      <div class="scroll"><table class="t ti-tab ti-vst"><tbody>${fil('Forma (últimos 5)', YA.slice(0, 5).map(x => x.res).join(' ') || '—', YB.slice(0, 5).map(x => x.res).join(' ') || '—')}
      ${fil('Puntos por partido', rA.m ? rA.ppg : '—', rB.m ? rB.ppg : '—')}${fil('% victorias', rA.m ? 100 * rA.g / rA.m : '—', rB.m ? 100 * rB.g / rB.m : '—')}
      ${fil('Goles propios', P(YA, 'gf'), P(YB, 'gf'))}${fil('Goles recibidos', P(YA, 'gc'), P(YB, 'gc'), false)}${fil('Goles totales', P(YA, 'gt'), P(YB, 'gt'))}
      ${fil('Córners propios', P(YA, 'co'), P(YB, 'co'))}${fil('Córners totales', P(YA, 'ct'), P(YB, 'ct'))}${fil('Remates', P(YA, 'sh'), P(YB, 'sh'))}${fil('Remates al arco', P(YA, 'sa'), P(YB, 'sa'))}
      ${fil('Remates concedidos', P(YA, 'shr'), P(YB, 'shr'), false)}${fil('xG', P(YA, 'xg'), P(YB, 'xg'))}${fil('Amarillas propias', P(YA, 'am'), P(YB, 'am'), false)}${fil('Posesión (%)', P(YA, 'po'), P(YB, 'po'))}</tbody></table></div>
      <p class="nota">En verde, el valor más favorable de cada fila (en recibidos, concedidos y amarillas, el más bajo). Cada equipo usa su propia condición; por defecto, local contra visitante.</p>
      <h3>Enfrentamientos directos (muestra aparte)</h3>${h2h.length ? `<div class="scroll"><table class="t ti-tab"><thead><tr><th>Fecha</th><th>Competición</th><th>Cond.</th><th>Resultado</th><th>Córners</th></tr></thead><tbody>${h2h.map(x => `<tr><td>${fechaC(x.f)}</td><td>${esc(x.ci.n)}</td><td>${x.cond}</td><td class="${RCL[x.res]}">${x.gf}-${x.gc}</td><td>${x.sp ? x.sp.co + '-' + x.sr.co : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="ti-sd">Sin enfrentamientos directos en las temporadas cargadas.</p>'}
      <h3>Tendencias coincidentes</h3>${coin.length ? coin.slice(0, 6).map(([a, b]) => `<p class="ti-co pos">✓ ${esc(a.txt)}: ${esc(nomAf(T, doc))} ${a.b.h}/${a.b.k} y ${esc(nomAf(vs, d2))} ${b.b.h}/${b.b.k}</p>`).join('') : '<p class="ti-sd">Ninguna con estos filtros.</p>'}
      <h3>Tendencias contradictorias</h3>${contra.length ? contra.slice(0, 6).map(([a, b]) => `<p class="ti-co neg">⚠ ${esc(nomAf(T, doc))}: ${esc(a.txt)} (${a.b.h}/${a.b.k}) · ${esc(nomAf(vs, d2))}: ${esc(b.txt)} (${b.b.h}/${b.b.k})</p>`).join('') : '<p class="ti-sd">Ninguna con estos filtros.</p>'}`;
  }
  const CONJ = {gana: ['Gana', x => x.res === 'G'], noPierde: ['No pierde', x => x.res !== 'P'], o15: ['Más de 1,5 goles', x => x.gf + x.gc > 1.5], o25: ['Más de 2,5 goles', x => x.gf + x.gc > 2.5], u35: ['Menos de 3,5 goles', x => x.gf + x.gc < 3.5], btts: ['Ambos marcan', x => x.gf > 0 && x.gc > 0],
    marca: ['Marca', x => x.gf > 0], invicta: ['Valla invicta', x => x.gc === 0], c95: ['Más de 9,5 córners totales', x => IND.ct[1](x) == null ? null : IND.ct[1](x) > 9.5], co45: ['Más de 4,5 córners propios', x => IND.co[1](x) == null ? null : IND.co[1](x) > 4.5],
    a35: ['Más de 3,5 amarillas totales', x => IND.amt[1](x, 'c') == null ? null : IND.amt[1](x, 'c') > 3.5], m1t: ['Marca en el 1.er tiempo', x => x.hf == null ? null : x.hf > 0]};
  function frecuenciaConjunta(Y, claves) {
    const fs = claves.filter(k => CONJ[k]).map(k => CONJ[k][1]), V2 = Y.filter(x => fs.every(f => f(x) != null)), n = V2.length; if (!n) return {n: 0};
    const ind = fs.map(f => V2.filter(f).length / n), conj = V2.filter(x => fs.every(f => f(x))).length;
    return {n, ind, conj, frec: conj / n, producto: ind.reduce((a, b) => a * b, 1)};
  }
  function tProbabilidades(Y, X, F, T, doc) {
    const fd = fdDeAf(T), ahora = new Date().toISOString();
    const prox = fd && S.P ? S.P.filter(p => (p.l === fd || p.v === fd) && p.f >= ahora && !(p.gl != null && p.st === 'FINISHED')).sort((a, b) => a.f.localeCompare(b.f)).slice(0, 3) : [];
    const jugados = fd && S.P ? S.P.filter(p => (p.l === fd || p.v === fd) && p.st === 'FINISHED' && p.m && p.f >= '2025-07-01') : [];
    let br = 0, ac = 0; for (const p of jugados) { const q = p.m.e || [p.m.p1, p.m.px, p.m.p2], r = p.gl > p.gv ? 0 : p.gl === p.gv ? 1 : 2; br += q.reduce((s, x, i) => s + (x - (i === r ? 1 : 0)) ** 2, 0); ac += q.indexOf(Math.max(...q)) === r ? 1 : 0; }
    const fc = frecuenciaConjunta(Y, F.conj || []);
    return `<div class="ti-capas"><div><b>1. Estadística observada</b><small>Lo que pasó: pestañas Estadísticas, Goles, Córners y Tarjetas.</small></div><div><b>2. Tendencia reciente</b><small>Patrones de los últimos partidos: pestaña Tendencias.</small></div><div><b>3. Probabilidad estimada</b><small>Modelo AD para el próximo partido (abajo).</small></div><div><b>4. Incertidumbre</b><small>Intervalo de 95 % y tamaño de muestra en cada dato.</small></div><div><b>5. Acierto histórico del modelo</b><small>Medido con partidos ya jugados (abajo).</small></div><div><b>6. Cobertura</b><small>"Con dato" en cada indicador.</small></div></div>
      <h3>Próximos partidos (modelo AD)</h3>${prox.length ? prox.map(p => { const m = p.m, L = p.l === fd, q = m ? (m.e || [m.p1, m.px, m.p2]) : null; return `<a class="ti-prox" href="#partido-${p.id}"><span>${fechaC(p.f)} · ${esc(A.CP.comp ? A.CP.comp(p.c).n : p.c)}</span><b>${esc(A.CP.nom ? A.CP.nom(p.l) : p.l)} vs ${esc(A.CP.nom ? A.CP.nom(p.v) : p.v)}</b>${q ? `<small>Gana ${esc(nomAf(T, doc))}: <b>${nf(100 * (L ? q[0] : q[2]), 1)}%</b> · empate ${nf(100 * q[1], 1)}% · pierde ${nf(100 * (L ? q[2] : q[0]), 1)}%</small>` : '<small>Sin modelo para este partido.</small>'}</a>`; }).join('') : '<p class="ti-sd">Sin próximos partidos en la base con modelo (la base cubre las ligas de football-data.org y la Champions).</p>'}
      <h3>Acierto del modelo en partidos de este equipo</h3>${jugados.length ? `<div class="ti-kg">${kpi('Partidos evaluados', jugados.length, 'desde el 01/07/2025')}${kpi('Acertó el resultado más probable', pc(ac, jugados.length))}${kpi('Brier promedio', nf(br / jugados.length, 3), 'más bajo es mejor; azar ≈ 0,667')}</div>` : '<p class="ti-sd">Sin partidos evaluados.</p>'}
      <h3>Frecuencia conjunta (condiciones del mismo partido)</h3><p class="sub">Elegí condiciones. Se cuenta cuántas veces se cumplieron <b>todas juntas</b> en los partidos filtrados y se compara con multiplicar las frecuencias sueltas, que supone independencia.</p>
      <div class="ti-conj">${Object.entries(CONJ).map(([k, [t]]) => `<label><input type="checkbox" data-ticonj="${k}" ${(F.conj || []).includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      ${fc.n ? `<div class="ti-kg">${kpi('Juntas (real)', `${fc.conj}/${fc.n}`, nf(100 * fc.frec, 1) + '%')}${kpi('Multiplicando sueltas', nf(100 * fc.producto, 1) + '%', fc.ind.map(v => nf(100 * v, 0) + '%').join(' × '))}${kpi('Diferencia', (fc.frec >= fc.producto ? '+' : '') + nf(100 * (fc.frec - fc.producto), 1) + ' pp', Math.abs(fc.frec - fc.producto) > 0.05 ? 'las condiciones dependen entre sí' : 'diferencia chica')}</div>${fc.n < 15 ? '<p class="aviso">Muestra chica: la frecuencia conjunta es poco confiable.</p>' : ''}` : '<p class="ti-sd">Datos insuficientes.</p>'}
      <p class="nota">Las predicciones del modelo quedan guardadas en el registro (#motor) para compararlas con los resultados reales.</p>`;
  }
  const TABFN = {resumen: tResumen, forma: tForma, estadisticas: tEstadisticas, historial: tHistorial, competiciones: tCompeticiones, goles: tGoles, corners: tCorners, remates: tRemates, tarjetas: tTarjetas, situaciones: tSituaciones, tendencias: tTendencias, jugadores: tJugadores, comparador: tComparador, probabilidades: tProbabilidades};

  /* ---------- vista principal ---------- */
  function perfil(T, tab, vs) {
    const doc = D.eq[T] || cargarEq(T);
    if (!doc) return '<div class="ti"><p class="sub">Cargando la historia del equipo…</p></div>';
    if (doc.error) return `<div class="aviso">No se pudo leer la historia del equipo (${esc(doc.error)}). No es un cero: es un error de conexión.</div>`;
    if (tab && TABFN[tab]) UI.tab = tab; if (vs) UI.vs = +vs; const F = UI;
    const X = doc.partidos.map(r => vista(r, T, doc)), Y = filtrar(X, F), i = infoEq(T) || {}, fd = fdDeAf(T);
    const comps = [...new Set(X.map(x => x.ci.n))].slice(0, 5).join(' · ');
    const desde = document.referrer && /#partido-/.test(S.ui.tiVolver || '') ? S.ui.tiVolver : null;
    const top3 = doc.jug && doc.jug.L ? [...doc.jug.L].sort((a, b) => (b.gol + b.asi) - (a.gol + a.asi)).slice(0, 4) : [];
    return `<div class="ti">
      <div class="ti-navrow"><nav class="migas"><a href="#estadisticas">Estadísticas</a><span>›</span><a href="#equipos">Equipos</a><span>›</span><span aria-current="page">${esc(nomAf(T, doc))}</span></nav>
      <div class="ti-top"><button type="button" class="btn ti-volver" data-tivolver="1" aria-label="Volver a la pantalla anterior">← Volver</button>${S.ui.tiVolver ? `<a class="btn" href="${esc(S.ui.tiVolver)}">↩ Volver al partido</a>` : ''}</div></div>
      <header class="ti-cab">${esc0(T, doc, 'lg')}<div class="ti-cabt"><h1>${esc(nomAf(T, doc))}</h1><p>${esc(comps)}</p><p class="ti-src">AD Team Intelligence · ${X.length} partidos registrados (${X.filter(x => x.sp).length} con estadísticas) · actualizado ${esc(fechaC(doc.gen))}</p></div>
        ${top3.length ? `<div class="ti-fotos"><small>Jugadores destacados · ${esc(doc.jug.t || '')}</small><ul>${top3.map(j => `<li><span class="ti-av" data-ini="${esc(j.n.split(' ').map(w => w[0]).slice(0, 2).join(''))}"><img src="${esc(j.foto || '')}" alt="" loading="lazy" onerror="this.remove()"></span><b>${esc(j.n)}</b><small>${j.gol} G · ${j.asi} A</small></li>`).join('')}</ul></div>` : ''}</header>
      <div class="ti-sticky">${barraFiltros(X, F)}<nav class="ti-tabs" role="tablist" aria-label="Secciones del perfil">${TABS.map(([k, t]) => `<a role="tab" href="${rutaEq(T, k, UI.vs)}" aria-selected="${UI.tab === k}">${t}</a>`).join('')}</nav></div>
      ${resumenFiltro(Y, F, X)}
      <section class="ti-pan" role="tabpanel">${Y.length || ['comparador', 'competiciones', 'jugadores', 'probabilidades', 'forma', 'tendencias'].includes(UI.tab) ? TABFN[UI.tab](Y, X, F, T, doc) : '<p class="ti-sd">Ningún partido cumple estos filtros. Probá con "✕ Borrar filtros".</p>'}</section>
      <p class="nota ti-fuente">Fuente: ${esc(doc.fuente)}. Temporadas cargadas: ${esc((D.ind.temporadas || []).map(t => t + '/' + String(t + 1).slice(2)).join(', '))}. Los promedios, porcentajes y tendencias se calculan con los partidos individuales que se listan en Historial.${fd ? '' : ' Este equipo no está en la base de football-data.org: sin modelo AD de 1X2.'}</p></div>`;
  }
  V.equipo = arg => {
    const [id0, tab, vs] = String(arg || '').split('/');
    if (!D.ind) { if (D.err) return `<div class="aviso">${esc(D.err)}</div>` + viejoEquipo(id0); cargarInd(); return '<div class="ti"><p class="sub">Cargando AD Team Intelligence…</p></div>'; }
    let T = null; if (/^af-\d+$/.test(id0)) T = +id0.slice(3); else T = afDeFd(+id0);
    if (!T || !D.ind.equipos[T]) { /* sin historia de API-Football: ficha anterior + aviso */
      if (/^af-/.test(id0)) return '<div class="aviso">Equipo sin cobertura en AD Team Intelligence.</div>';
      return `<div class="aviso">Sin cobertura en AD Team Intelligence para este equipo (fuera de las competiciones cargadas). Se muestra la ficha con la base de football-data.org (solo goles).</div>` + viejoEquipo(id0);
    }
    return perfil(T, tab, vs);
  };
  /* equipos: suma los que solo están en API-Football (Argentina, por ejemplo) */
  V.equipos = (...a) => {
    let h = viejoEquipos(...a); if (!D.ind) { cargarInd(); return h; }
    const q = (S.filtro.eqq || '').toLowerCase(), extra = Object.entries(D.ind.equipos).filter(([, e]) => !e.fd && (e.lg || []).some(l => [128, 71, 13, 11].includes(l)) && (!q || e.n.toLowerCase().includes(q)));
    if (extra.length) h += `<h2>Otros equipos con AD Team Intelligence <small class="sub">(${extra.length}, datos de API-Football)</small></h2><div class="grid">${extra.sort((a, b) => a[1].n.localeCompare(b[1].n)).map(([k, e]) => `<a class="card" style="display:flex;gap:8px;align-items:center;text-decoration:none;color:inherit" href="${rutaEq(k)}">${esc0(+k)}<b>${esc(e.n)}</b></a>`).join('')}</div>`;
    return h;
  };

  /* ---------- eventos ---------- */
  document.addEventListener('change', e => {
    const t = e.target; if (!t.closest || !t.closest('.ti')) return;
    if (t.dataset.ti) { e.stopImmediatePropagation(); const k = t.dataset.ti; UI[k] = t.value; if (k === 'vs') UI.vs = t.value ? +t.value : null; rer(); return; }
    if (t.dataset.tisel) { e.stopImmediatePropagation(); const id = +t.dataset.tisel, s = new Set(UI.sel || []); t.checked ? s.add(id) : s.delete(id); UI.sel = [...s]; if (!UI.sel.length) UI.solo = false; rer(); return; }
    if (t.dataset.ticonj) { e.stopImmediatePropagation(); const s = new Set(UI.conj || []); t.checked ? s.add(t.dataset.ticonj) : s.delete(t.dataset.ticonj); UI.conj = [...s]; rer(); }
  }, true);
  document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('ti-fdet')) { UI.fOpen = e.target.open; const ed = e.target.querySelector('.ti-fed'); if (ed) ed.textContent = UI.fOpen ? 'Cerrar' : 'Cambiar'; } }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-tilimpiar],[data-tiord],[data-tisolo],[data-tiselx],[data-tivolver]'); if (!b || !b.closest('.ti')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (b.dataset.tilimpiar) Object.assign(UI, {n: '10', per: 'todo', comp: 'of', cond: 't', mom: 'c', d1: '', d2: '', solo: false, cA: '', cB: ''});
    if (b.dataset.tiord) UI.ord = b.dataset.tiord; if (b.dataset.tisolo) UI.solo = !UI.solo; if (b.dataset.tiselx) { UI.sel = []; UI.solo = false; }
    if (b.dataset.tivolver) { history.length > 1 ? history.back() : (location.hash = '#equipos'); return; }
    rer();
  }, true);

  /* ---------- accesos desde el partido: escudos, nombres y barra "Perfil histórico" ---------- */
  function idsPartido() {
    const h = location.hash; let m = h.match(/^#partido-(\d+)/);
    if (m && S.byId) { const p = S.byId.get(+m[1]); if (p) return {l: afDeFd(p.l), v: afDeFd(p.v), fl: p.l, fv: p.v}; }
    m = h.match(/^#ficha-(\d+)/); if (m && A.fichaAF) { try { const f = A.fichaAF(+m[1]); const p = f && (f.partido || f); if (p && p.l) return {l: Array.isArray(p.l) ? p.l[0] : p.l, v: Array.isArray(p.v) ? p.v[0] : p.v}; } catch (e) { /* sin ficha */ } }
    return null;
  }
  function enganchar() {
    const app = document.getElementById('app'); if (!app || !D.ind) return;
    const h = location.hash; if (!/^#(partido|ficha)-/.test(h) || app.querySelector('.ti-barra')) return;
    const ids = idsPartido(); if (!ids || (!ids.l && !ids.v)) return;
    const ok = id => id && D.ind.equipos[id];
    const bt = (id, vs) => ok(id) ? `<a class="ti-eqbtn" href="${rutaEq(id, 'resumen', vs)}" data-tidesde="1">${esc0(id)}<span><b>${esc(nomAf(id))}</b><small>Historial, promedios y tendencias</small></span><i aria-hidden="true">›</i></a>` : '';
    const html = `<div class="ti-barra" role="navigation" aria-label="Perfil histórico de cada equipo"><span class="ti-barra-t">Perfil histórico de cada equipo</span>${bt(ids.l, ids.v)}${bt(ids.v, ids.l)}${ok(ids.l) && ok(ids.v) ? `<a class="ti-eqbtn ti-cmp" href="${rutaEq(ids.l, 'comparador', ids.v)}" data-tidesde="1"><span><b>Comparar los dos</b><small>Mismos filtros, lado a lado</small></span><i aria-hidden="true">›</i></a>` : ''}</div>`;
    const ancla = app.querySelector('nav.migas') || app.firstElementChild; if (!ancla) return;
    ancla.insertAdjacentHTML('afterend', html);
    /* escudos y nombres de la cabecera del partido */
    app.querySelectorAll('.fp-cabeq > span, .duelo > .lado').forEach((el, i) => { const id = i % 2 === 0 ? ids.l : ids.v; if (!ok(id) || el.dataset.tiLink) return; el.dataset.tiLink = rutaEq(id, 'resumen', i % 2 === 0 ? ids.v : ids.l); el.classList.add('ti-clic'); el.title = 'Ver el perfil histórico de ' + nomAf(id); el.setAttribute('role', 'link'); el.tabIndex = 0; });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-ti-link],[data-tidesde]'); if (!a) return;
    S.ui.tiVolver = location.hash;
    if (a.dataset.tiLink) { e.preventDefault(); e.stopPropagation(); location.hash = a.dataset.tiLink; }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.tiLink) { S.ui.tiVolver = location.hash; location.hash = e.target.dataset.tiLink; } });
  addEventListener('hashchange', () => { if (!/^#(equipo|partido|ficha)/.test(location.hash)) S.ui.tiVolver = null; });

  /* buscador: equipos con perfil que no están en la base (Argentina, rivales de copas) */
  function buscar() {
    const r = document.getElementById('bus-res'); if (!r || !D.ind || r.querySelector('.ti-bus')) return;
    const q = (S.ui.q || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); if (q.length < 2) return;
    const L = Object.entries(D.ind.equipos).filter(([, e]) => !e.fd && e.n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(q)).slice(0, 12);
    if (L.length) r.insertAdjacentHTML('afterbegin', `<section class="ti-bus"><h2>Equipos con AD Team Intelligence <small class="sub">(${L.length})</small></h2><div class="grid">${L.map(([k, e]) => `<a class="card" href="${rutaEq(k)}" style="display:flex;gap:10px;align-items:center;text-decoration:none;color:inherit">${esc0(+k)}<b>${esc(e.n)}</b></a>`).join('')}</div></section>`);
  }
  let tmo = null; const mo = new MutationObserver(() => { clearTimeout(tmo); tmo = setTimeout(() => { enganchar(); buscar(); const hd = document.querySelector('header.top'); if (hd) document.documentElement.style.setProperty('--ti-top', hd.offsetHeight + 'px'); }, 60); });
  const app0 = document.getElementById('app'); if (app0) mo.observe(app0, {childList: true, subtree: true});

  /* API para el motor de probabilidades y otros módulos (punto 13) */
  A.teamIntel = {
    cargar: (af) => D.eq[af] ? Promise.resolve(D.eq[af]) : fetch(URL0 + af + '.json').then(r => r.json()).then(j => (D.eq[af] = j)),
    afDeBase: afDeFd, baseDeAf: fdDeAf, indice: () => D.ind,
    partidos: (af, filtros) => { const d = D.eq[af]; if (!d || d.error) return null; const X = d.partidos.map(r => vista(r, af, d)); return filtrar(X, {...UI, ...(filtros || {})}); },
    indicador: (Y, clave, mom = 'c') => agg(Y, clave, mom), frecuenciaConjunta, tendencias: (af, filtros) => { const d = D.eq[af]; if (!d) return []; return tendencias(d.partidos.map(r => vista(r, af, d)), {...UI, ...(filtros || {})}, af, d); },
    wilson, ruta: rutaEq,
  };
})();
