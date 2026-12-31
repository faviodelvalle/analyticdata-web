/* AD Analytics · Prepartido (#prepartido)
   Orden de FAVIO (19-dic): En vivo y Prepartido con la estructura y las funciones de la referencia L1 (referencia de calidad visual),
   con estilo y cálculos propios, sin copiar gráficos, textos ni código. ZIP Maestro V2/V3: UI09 (rankings por métrica, con
   denominador y fecha de corte), UI10 (comparar próximos, frecuencias separadas del modelo), UI11 (promedios a favor y en
   contra con localía) y AD-07 (goles por tramos de 15' con n y cobertura).
   Datos: data/ligas_hoy.json (agenda) + data/equipos/<id>.json (historial propio de API-Football, se actualiza cada 3 h).
   Todo es FRECUENCIA HISTÓRICA observada, no probabilidad del modelo. Un dato que falta se muestra como "–", nunca como 0. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V) return;
  const esc = A.esc || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));
  const lang = () => (window.ADI18N && window.ADI18N.lang && window.ADI18N.lang()) || 'es';
  const T = (es, en, de) => (lang() === 'en' ? en : lang() === 'de' && de != null ? de : es);   // de opcional: lo demás lo traduce i18n-de-envivo.js
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '–' : Number(x).toLocaleString(loc(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const hora = (t) => new Date(t).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const diaClave = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const FIN = new Set(['FT', 'AET', 'PEN']);
  const PEND = new Set(['NS', 'TBD']);

  /* ---------- preferencias (solo en este dispositivo) ---------- */
  const LS = 'ad_prepartido';
  const UI = Object.assign({vista: 'comparar', n: 10, cond: 'lv', pais: '', dia: '', rk: 'goles', min: 0, exc: []}, (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })());
  const guardar = () => { try { localStorage.setItem(LS, JSON.stringify(UI)); } catch (e) { /* privado o lleno */ } };
  let Q = '';

  /* ---------- datos ---------- */
  let AG = null, AGerr = false, pedidoAG = false;
  const EQ = new Map();   // id -> json | 'cargando' | 'error'
  const pais = (n) => (A.moPais ? A.moPais.nombre(n) : (A.paisES && A.paisES(n)) || n || '');
  const bandera = (n) => (A.moPais ? A.moPais.bandera(n) : '');
  function agenda() {
    if (AG || pedidoAG) return;
    pedidoAG = true;
    const lh = A.ligasHoy && A.ligasHoy();
    if (lh && lh.partidos) { AG = lh; return; }
    fetch('data/ligas_hoy.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => { AG = d; repintar(); }).catch(() => { AGerr = true; repintar(); });
  }
  let cola = [], activos = 0;
  function pedirEquipo(id) {
    if (EQ.has(id)) return;
    EQ.set(id, 'cargando'); cola.push(id); bombear();
  }
  function bombear() {
    while (activos < 6 && cola.length) {
      const id = cola.shift(); activos++;
      fetch(`data/equipos/${id}.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((j) => EQ.set(id, j)).catch(() => EQ.set(id, 'error'))
        .finally(() => { activos--; bombear(); repintarPronto(); });
    }
  }
  let tRep = null;
  const repintarPronto = () => { clearTimeout(tRep); tRep = setTimeout(repintar, 250); };
  const enRuta = () => /^#prepartido/.test(location.hash) || !!(A.simple && A.simple.on() && /^#(partido|ficha)-/.test(location.hash));
  function repintar() { if (enRuta() && A.rerender) A.rerender(); }

  /* ---------- cálculos propios (frecuencias observadas) ---------- */
  const TRAMOS = ["0-15'", "16-30'", "31-45'+", "46-60'", "61-75'", "76-90'+"];
  const tramo = (m) => (m <= 15 ? 0 : m <= 30 ? 1 : m <= 45 ? 2 : m <= 60 ? 3 : m <= 75 ? 4 : 5);
  const conStats = (p) => p.s && p.s.l && p.s.v && Object.values(p.s.l).concat(Object.values(p.s.v)).some((x) => x > 0);   // todo en 0 = el proveedor no dio estadísticas
  function perfil(eq, id, lado) {
    if (!eq || typeof eq !== 'object') return null;
    let ps = (eq.partidos || []).filter((p) => FIN.has(p.st) && p.gl != null && p.gv != null);
    if (UI.cond === 'lv') ps = ps.filter((p) => (lado === 'l' ? p.l === id : p.v === id));
    ps.sort((a, b) => b.f.localeCompare(a.f));
    ps = ps.slice(0, UI.n);
    const n = ps.length;
    if (!n) return {n: 0, corte: null};
    let gf = 0, gc = 0, o25 = 0, am = 0, cero = 0, ht = 0, htN = 0, co = 0, coN = 0, tj = 0, ev = 0;
    const hf = [0, 0, 0, 0, 0, 0], hc = [0, 0, 0, 0, 0, 0];
    const forma = [];
    for (const p of ps) {
      const yo = p.l === id ? 'l' : 'v', el = yo === 'l' ? 'v' : 'l';
      const f = yo === 'l' ? p.gl : p.gv, c = yo === 'l' ? p.gv : p.gl;
      gf += f; gc += c; if (f + c > 2.5) o25++; if (f > 0 && c > 0) am++; if (c === 0) cero++;
      if (p.hl != null && p.hv != null) { ht += p.hl + p.hv; htN++; }
      if (conStats(p)) { co += (p.s[yo].co || 0); tj += (p.s[yo].am || 0) + (p.s[yo].ro || 0); coN++; }
      if (Array.isArray(p.ev) && p.ev.length) {
        ev++;
        for (const e of p.ev) {
          if (!['G', 'GP', 'GE'].includes(e[3]) || e[0] > 90) continue;   // sin alargue
          (e[2] === yo ? hf : hc)[tramo(e[0])]++;
        }
      } else if (f + c === 0) ev++;   // 0-0 sin eventos: no falta nada
      forma.push(f > c ? 'V' : f < c ? 'D' : 'E');
    }
    return {n, corte: ps[0].f, desde: ps[n - 1].f, gf: gf / n, gc: gc / n, tot: (gf + gc) / n, o25: o25 / n, am: am / n, cero: cero / n,
      ht: htN ? ht / htN : null, htN, co: coN ? co / coN : null, tj: coN ? tj / coN : null, coN, hf, hc, evN: ev, forma: forma.slice(0, 5)};
  }
  /* xG frente a goles reales (pedido FAVIO 19-dic): últimos 5 y 10 partidos CON xG del proveedor, misma condición
     local/visitante que el filtro. Solo cuentan los partidos donde vino el xG de los dos equipos (null no es 0). */
  function perfilXG(eq, id, lado) {
    if (!eq || typeof eq !== 'object') return null;
    let ps = (eq.partidos || []).filter((p) => FIN.has(p.st) && p.gl != null && p.gv != null && p.s && p.s.l && p.s.v && p.s.l.xg != null && p.s.v.xg != null);
    if (UI.cond === 'lv') ps = ps.filter((p) => (lado === 'l' ? p.l === id : p.v === id));
    ps.sort((a, b) => b.f.localeCompare(a.f));
    const tramoN = (k) => {
      const L = ps.slice(0, k); if (!L.length) return null;
      let xf = 0, xc = 0, gf = 0, gc = 0;
      for (const p of L) { const yo = p.l === id ? 'l' : 'v', el = yo === 'l' ? 'v' : 'l'; xf += p.s[yo].xg; xc += p.s[el].xg; gf += yo === 'l' ? p.gl : p.gv; gc += yo === 'l' ? p.gv : p.gl; }
      const n = L.length; return {n, xf: xf / n, xc: xc / n, gf: gf / n, gc: gc / n};
    };
    return {c5: tramoN(5), c10: tramoN(10), total: ps.length};
  }
  A.ppXG = perfilXG;   // para pruebas
  function lecturaXG(nombre, x) {
    if (!x || !x.n) return '';
    const d = x.gf - x.xf, e = x.gc - x.xc;
    const ataque = Math.abs(d) < 0.25 ? T('marcó más o menos lo que generó', 'scored about what it created') : d < 0 ? T(`marcó ${nf(-d, 2)} goles por partido menos de lo que generó`, `scored ${nf(-d, 2)} goals per match fewer than it created`) : T(`marcó ${nf(d, 2)} goles por partido más de lo que generó`, `scored ${nf(d, 2)} goals per match more than it created`);
    const defensa = Math.abs(e) < 0.25 ? T('recibió más o menos lo que le generaron', 'conceded about what it allowed') : e < 0 ? T(`recibió ${nf(-e, 2)} menos de lo que le generaron`, `conceded ${nf(-e, 2)} fewer than it allowed`) : T(`recibió ${nf(e, 2)} más de lo que le generaron`, `conceded ${nf(e, 2)} more than it allowed`);
    return `<li><b>${esc(nombre)}</b>: ${ataque}; ${defensa} <small>(n ${x.n})</small></li>`;
  }
  function bloqueXG(p, xa, xb) {
    if (!xa || !xb || (!xa.total && !xb.total)) return `<p class="pp-mu">${T('xG: el proveedor no informó goles esperados en los partidos recientes de estos equipos.', 'xG: the provider did not report expected goals for these teams\' recent matches.')}</p>`;
    const celda = (c, xk, gk) => (c ? `${nf(c[xk], 2)} <small>xG</small> · ${nf(c[gk], 2)} <small>${T('G', 'G')}</small>` : '–');
    const equipo = (nom, x) => `<tr class="pp-xg-eq"><th colspan="3" scope="colgroup">${esc(nom)} <small>(${T('con xG', 'with xG')}: ${x.total})</small></th></tr>
      <tr><th scope="row">${T('A favor', 'For')}</th><td>${celda(x.c5, 'xf', 'gf')}</td><td>${celda(x.c10, 'xf', 'gf')}</td></tr>
      <tr><th scope="row">${T('En contra', 'Against')}</th><td>${celda(x.c5, 'xc', 'gc')}</td><td>${celda(x.c10, 'xc', 'gc')}</td></tr>`;
    const lect = [lecturaXG(p.l[1], xa.c10 || xa.c5), lecturaXG(p.v[1], xb.c10 || xb.c5)].join('');
    return `<div class="pp-xg"><table><caption>${T('Goles esperados (xG) frente a goles reales, promedio por partido', 'Expected goals (xG) vs real goals, average per match')}</caption>
      <thead><tr><th scope="col"></th><th scope="col">${T('Últ. 5', 'Last 5')}</th><th scope="col">${T('Últ. 10', 'Last 10')}</th></tr></thead>
      <tbody>${equipo(p.l[1], xa)}${equipo(p.v[1], xb)}</tbody></table>
      ${lect ? `<ul class="pp-xg-lec">${lect}</ul>` : ''}
      <p class="pp-mu">${T('xG = calidad de las ocasiones según el proveedor (API-Football). Si un equipo marcó menos de lo que generó, el resultado pudo ser peor que su juego. Solo partidos con xG de los dos equipos; cálculo propio.', 'xG = chance quality according to the provider (API-Football). If a team scored less than it created, results may have been worse than its play. Only matches with xG for both teams; own calculation.')}</p></div>`;
  }
  /* H2H (V7 CH-047): partidos entre los dos equipos que están en nuestro registro, por id de equipo (no por nombre),
     sin repetir, hasta 10, del más reciente. Es una muestra observada: con pocos partidos dice poco. */
  function h2h(el, ev, idL, idV) {
    if (!el || !ev || typeof el !== 'object' || typeof ev !== 'object') return null;
    const vistos = new Map();
    for (const p of (el.partidos || []).concat(ev.partidos || [])) if (FIN.has(p.st) && p.gl != null && ((p.l === idL && p.v === idV) || (p.l === idV && p.v === idL))) vistos.set(p.id, p);
    const L = [...vistos.values()].sort((a, b) => b.f.localeCompare(a.f)).slice(0, 10);
    let g = 0, e = 0, pd = 0, gf = 0, gc = 0;
    for (const p of L) { const a = p.l === idL ? g90(p, 'gl') : g90(p, 'gv'), b = p.l === idL ? g90(p, 'gv') : g90(p, 'gl'); gf += a; gc += b; if (a > b) g++; else if (a < b) pd++; else e++; }
    const desde = [el, ev].map((x) => (x.partidos || []).reduce((m, p) => (!m || p.f < m ? p.f : m), null)).filter(Boolean).sort().pop();
    return {L, n: L.length, g, e, pd, gf, gc, desde};
  }
  function bloqueH2H(p, h) {
    if (!h) return '';
    if (!h.n) return `<p class="pp-mu pp-h2h-0">${T('Cara a cara: no hay partidos entre ellos en nuestro registro', 'Head to head: no meetings in our records')}${h.desde ? T(` (desde ${new Date(h.desde).toLocaleDateString(loc())})`, ` (since ${new Date(h.desde).toLocaleDateString(loc())})`) : ''}.</p>`;
    return `<details class="pp-h2h"><summary>${T('Cara a cara', 'Head to head')}: <b>${esc(p.l[1])} ${h.g}</b> · ${T('empates', 'draws')} ${h.e} · <b>${esc(p.v[1])} ${h.pd}</b> <small>(n ${h.n} · ${T('goles', 'goals')} ${nf(h.gf / h.n, 1)}–${nf(h.gc / h.n, 1)})</small></summary>
      <ol>${h.L.map((x) => `<li><span>${new Date(x.f).toLocaleDateString(loc(), {day: 'numeric', month: 'short', year: '2-digit'})}</span><span class="pp-h2h-t">${esc(x.ln || '')}</span><b>${x.l === p.l[0] ? esc(p.l[1]) : esc(p.v[1])} ${g90(x, 'gl')}-${g90(x, 'gv')} ${x.v === p.v[0] ? esc(p.v[1]) : esc(p.l[1])}</b></li>`).join('')}</ol>
      ${h.n < 5 ? `<p class="pp-mu"><b class="pp-poca">${T('muestra chica', 'small sample')}</b>: ${T('pocos cruces no alcanzan para sacar conclusiones.', 'few meetings are not enough to conclude.')}</p>` : ''}</details>`;
  }
  const prom = (a, b, k) => (a && b && a[k] != null && b[k] != null ? (a[k] + b[k]) / 2 : null);
  const METRICAS = [
    ['goles', ['Goles por partido', 'Goals per match'], (a, b) => prom(a, b, 'tot'), 2, ''],
    ['o25', ['Más de 2,5 goles', 'Over 2.5 goals'], (a, b) => prom(a, b, 'o25'), 0, '%'],
    ['am', ['Ambos marcan', 'Both teams score'], (a, b) => prom(a, b, 'am'), 0, '%'],
    ['ht', ['Goles en el 1.er tiempo', 'First-half goals'], (a, b) => prom(a, b, 'ht'), 2, ''],
    ['co', ['Córners (suma de los dos)', 'Corners (both teams)'], (a, b) => (a && b && a.co != null && b.co != null ? a.co + b.co : null), 1, ''],
    ['tj', ['Tarjetas (suma de los dos)', 'Cards (both teams)'], (a, b) => (a && b && a.tj != null && b.tj != null ? a.tj + b.tj : null), 1, ''],
  ];
  /* Frecuencias por mercado (referencia L1, paneles "Ranking de equipos" y "Estadísticas de partidos"): por equipo,
     aciertos / partidos de su muestra; combinado = promedio de los dos %. null = el partido no tiene el dato (no cuenta). */
  const g90 = (p, k) => (p[k + '90'] != null ? p[k + '90'] : p[k]);
  const tot = (p) => g90(p, 'gl') + g90(p, 'gv');
  const seg = (p) => (p.hl == null || p.hv == null ? null : tot(p) - p.hl - p.hv);
  const sumS = (p, k) => (conStats(p) && p.s.l[k] != null && p.s.v[k] != null ? p.s.l[k] + p.s.v[k] : null);
  const tarj = (p) => (conStats(p) ? (p.s.l.am || 0) + (p.s.l.ro || 0) + (p.s.v.am || 0) + (p.s.v.ro || 0) : null);
  const MERCADOS = [
    ['o25', ['+2,5 goles', 'Over 2.5'], (p) => tot(p) > 2.5],
    ['o15', ['+1,5 goles', 'Over 1.5'], (p) => tot(p) > 1.5],
    ['o35', ['+3,5 goles', 'Over 3.5'], (p) => tot(p) > 3.5],
    ['o05', ['+0,5 goles', 'Over 0.5'], (p) => tot(p) > 0.5],
    ['u25', ['−2,5 goles', 'Under 2.5'], (p) => tot(p) < 2.5],
    ['btts', ['Ambos marcan', 'Both score'], (p) => g90(p, 'gl') > 0 && g90(p, 'gv') > 0],
    ['h05', ['1.er tiempo +0,5', '1st half over 0.5'], (p) => (p.hl == null || p.hv == null ? null : p.hl + p.hv > 0.5)],
    ['h15', ['1.er tiempo +1,5', '1st half over 1.5'], (p) => (p.hl == null || p.hv == null ? null : p.hl + p.hv > 1.5)],
    ['s05', ['2.º tiempo +0,5', '2nd half over 0.5'], (p) => { const x = seg(p); return x == null ? null : x > 0.5; }],
    ['s15', ['2.º tiempo +1,5', '2nd half over 1.5'], (p) => { const x = seg(p); return x == null ? null : x > 1.5; }],
    ['c95', ['Córners +9,5', 'Corners over 9.5'], (p) => { const x = sumS(p, 'co'); return x == null ? null : x > 9.5; }],
    ['t35', ['Tarjetas +3,5', 'Cards over 3.5'], (p) => { const x = tarj(p); return x == null ? null : x > 3.5; }],
  ];
  function frecuencia(eq, id, lado, fn) {
    if (!eq || typeof eq !== 'object') return null;
    let ps = (eq.partidos || []).filter((p) => FIN.has(p.st) && p.gl != null && p.gv != null);
    if (UI.cond === 'lv') ps = ps.filter((p) => (lado === 'l' ? p.l === id : p.v === id));
    ps.sort((a, b) => b.f.localeCompare(a.f));
    let h = 0, n = 0;
    for (const p of ps.slice(0, UI.n)) { const r = fn(p); if (r == null) continue; n++; if (r) h++; }
    return n ? {h, n, f: h / n} : {h: 0, n: 0, f: null};
  }
  const pct = (x) => (x == null ? '–' : `${nf(x * 100, 0)} %`);
  /* mapa de color (30-dic, referencia L1 como piso, diseño propio): el fondo de la celda se enciende según el valor (0 a 1); el número sigue escrito */
  const hc = (x) => (x == null || !isFinite(x) ? '' : ` class="pp-h" style="--h:${Math.max(0, Math.min(1, x)).toFixed(2)}"`);
  /* intervalo de Wilson al 95 % para k/n (V6 CH-032): muestra cuánto puede variar una frecuencia con pocos partidos */
  const wilson = (h, n) => { if (!n) return null; const z = 1.96, p = h / n, d = 1 + z * z / n, c = p + z * z / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, (c - r) / d), Math.min(1, (c + r) / d)]; };
  const hn = (x) => { if (!x || !x.n) return ''; const w = wilson(x.h, x.n); return `<small title="${esc(T(`Rango probable (95 %): ${nf(w[0] * 100, 0)}–${nf(w[1] * 100, 0)} %`, `Likely range (95%): ${nf(w[0] * 100, 0)}–${nf(w[1] * 100, 0)}%`))}">${x.h}/${x.n}</small>`; };
  /* Excluir (referencia L1): juveniles, femenino y selecciones, por el nombre de la liga o del equipo. */
  const EXC = {juv: /\b(U-?\d{2}|Sub-?\d{2}|Youth|Primavera|Reserves?|Juvenil)\b|\bII$|\sB$/i, fem: /\b(Women|Femenin[oa]|Feminine|Frauen|Féminine|W)\b|\(W\)/i};
  const excluido = (p) => (UI.exc || []).some((k) => EXC[k] && (EXC[k].test(ligaDe(p.lg).n || '') || EXC[k].test(p.l[1]) || EXC[k].test(p.v[1])));
  const fmt = (v, d, u) => (v == null ? '–' : u === '%' ? `${nf(v * 100, 0)} %` : nf(v, d));

  /* ---------- piezas ---------- */
  const escudo = (u) => (u && /^https:\/\//.test(u) ? `<img class="mo-cr" src="${esc(u)}" alt="" width="20" height="20" loading="lazy" onerror="this.remove()">` : '');
  const forma = (fs) => `<span class="pp-fo" aria-label="${esc(T('Forma, del más reciente al más viejo', 'Form, most recent first'))}: ${fs.join(' ')}">${fs.map((x) => `<i class="${x}">${x === 'V' ? T('G', 'W') : x === 'D' ? T('P', 'L') : 'E'}</i>`).join('')}</span>`;
  function filaComp(nombre, a, b, d, u, mayorEsL) {
    const va = a == null ? null : a, vb = b == null ? null : b;
    const s = (va || 0) + (vb || 0), pa = s ? (100 * (va || 0)) / s : 50;
    return `<div class="mo-sr"><b>${fmt(va, d, u)}</b><span>${esc(nombre)}</span><b>${fmt(vb, d, u)}</b>${va == null || vb == null ? '' : `<i class="mo-sb" aria-hidden="true"><i style="width:${pa.toFixed(1)}%"></i></i>`}</div>`;
  }
  function histo(a, b) {
    if (!a || !b || !a.n || !b.n) return '';
    const W = 300, H = 92, bw = W / 6, mx = Math.max(1, ...a.hf, ...a.hc, ...b.hf, ...b.hc);
    const barra = (v, i, k, arriba, cls) => { const h = (v / mx) * 32; const x = i * bw + 6 + k * ((bw - 12) / 2); return `<rect class="${cls}" x="${x.toFixed(1)}" y="${(arriba ? 40 - h : 46).toFixed(1)}" width="${((bw - 14) / 2).toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>`; };
    let g = '';
    for (let i = 0; i < 6; i++) { g += barra(a.hf[i], i, 0, true, 'l') + barra(a.hc[i], i, 1, true, 'l c') + barra(b.hf[i], i, 0, false, 'v') + barra(b.hc[i], i, 1, false, 'v c'); }
    const tit = T(`Goles por tramo de 15 minutos. Arriba el local, abajo el visitante. Barra llena: a favor; barra con borde: en contra. Muestra: ${a.evN} y ${b.evN} partidos con minuto de gol.`, `Goals per 15-minute block. Home above, away below. Filled: scored; outlined: conceded. Sample: ${a.evN} and ${b.evN} matches with goal minutes.`);
    const sr = TRAMOS.map((t, i) => `${t}: ${a.hf[i]}/${a.hc[i]} – ${b.hf[i]}/${b.hc[i]}`).join('; ');
    return `<figure class="pp-hi"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tit + ' ' + sr)}"><line class="eje" x1="0" x2="${W}" y1="43" y2="43"/>${g}${TRAMOS.map((t, i) => `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 2}" text-anchor="middle">${t}</text>`).join('')}</svg>
      <figcaption>${T('Goles por tramo de 15\' · lleno a favor, borde en contra', 'Goals per 15\' block · filled scored, outlined conceded')} <small>(n ${a.evN} · ${b.evN})</small></figcaption></figure>`;
  }
  const ligaDe = (id) => ((AG && AG.ligas) || []).find((l) => l.id === id) || {n: `Liga ${id}`, pais: '', nivel: 9};
  function datosPartido(p) {
    const el = EQ.get(p.l[0]), ev = EQ.get(p.v[0]);
    const a = el && typeof el === 'object' ? perfil(el, p.l[0], 'l') : null, b = ev && typeof ev === 'object' ? perfil(ev, p.v[0], 'v') : null;
    const cargando = el === 'cargando' || ev === 'cargando' || el == null || ev == null;
    const xa = el && typeof el === 'object' ? perfilXG(el, p.l[0], 'l') : null, xb = ev && typeof ev === 'object' ? perfilXG(ev, p.v[0], 'v') : null;
    const hh = el && ev && typeof el === 'object' && typeof ev === 'object' ? h2h(el, ev, p.l[0], p.v[0]) : null;
    return {a, b, xa, xb, hh, cargando, sinHist: (el === 'error' || ev === 'error')};
  }
  /* Celular (21-dic): cada partido muestra primero los 5 datos principales; el resto se despliega. En tablet y PC viene abierto. */
  const MAS = () => !(window.matchMedia && matchMedia('(max-width: 767px)').matches);
  function tarjeta(p) {
    const lg = ligaDe(p.lg), {a, b, xa, xb, hh, cargando, sinHist} = datosPartido(p);
    const ficha = A.fichaAF && A.fichaAF(p.id);
    const q = esc(`${p.l[1]} ${p.v[1]} ${lg.n} ${pais(lg.pais)}`.toLowerCase());
    let cuerpo;
    if (cargando && !(a && b)) cuerpo = `<p class="mo-nd">${T('Cargando el historial de los dos equipos…', 'Loading both teams\' history…')}</p>`;
    else if (!a || !b || !a.n || !b.n) cuerpo = `<p class="mo-nd">${sinHist ? T('Todavía no tenemos el historial de uno de los equipos.', 'We do not have one of the teams\' history yet.') : T('No hay partidos terminados con ese filtro.', 'No finished matches for that filter.')}</p>`;
    else {
      cuerpo = `<div class="pp-fo2">${forma(a.forma)}<small>${T('Forma', 'Form')}</small>${forma(b.forma)}</div>
        <div class="mo-st">
          ${filaComp(T('Goles a favor', 'Goals scored'), a.gf, b.gf, 2, '')}
          ${filaComp(T('Goles en contra', 'Goals conceded'), a.gc, b.gc, 2, '')}
          ${filaComp(T('Goles por partido', 'Goals per match'), a.tot, b.tot, 2, '')}
          ${filaComp(T('Más de 2,5 goles', 'Over 2.5 goals'), a.o25, b.o25, 0, '%')}
          ${filaComp(T('Ambos marcan', 'Both score'), a.am, b.am, 0, '%')}
        </div><details class="pp-mas"${MAS() ? ' open' : ''}><summary>${T('Más datos: valla invicta, 1.er tiempo, córners, tarjetas, tramos y xG', 'More: clean sheets, first half, corners, cards, 15\' blocks and xG')}</summary><div class="mo-st">
          ${filaComp(T('Valla invicta', 'Clean sheet'), a.cero, b.cero, 0, '%')}
          ${filaComp(T('Goles en el 1.er tiempo', 'First-half goals'), a.ht, b.ht, 2, '')}
          ${filaComp(T('Córners propios', 'Own corners'), a.co, b.co, 1, '')}
          ${filaComp(T('Tarjetas propias', 'Own cards'), a.tj, b.tj, 1, '')}
        </div>${histo(a, b)}${bloqueXG(p, xa, xb)}</details>${bloqueH2H(p, hh)}${lineaLiga(p)}
        <p class="pp-mu">${T('Muestra', 'Sample')}: ${a.n} ${T('y', 'and')} ${b.n} ${T('partidos', 'matches')}${UI.cond === 'lv' ? T(' (local en casa, visitante afuera)', ' (home team at home, away team away)') : ''}${a.coN < a.n || b.coN < b.n ? ` · ${T('córners y tarjetas', 'corners and cards')}: ${a.coN} ${T('y', 'and')} ${b.coN}` : ''} · ${T('hasta el', 'up to')} ${new Date(a.corte > b.corte ? a.corte : b.corte).toLocaleDateString(loc())}${a.n < 5 || b.n < 5 ? ` · <b class="pp-poca">${T('muestra chica', 'small sample')}</b>` : ''}</p>`;
    }
    return `<article class="mo-c pp-c" data-q="${q}" aria-label="${esc(`${p.l[1]} – ${p.v[1]}`)}">
      <header class="mo-ch">${bandera(lg.pais)}<span class="mo-lg"><b>${esc(lg.n)}</b><small>${esc(pais(lg.pais))}</small></span><span class="mo-mi">${esc(hora(p.f))}</span></header>
      <div class="mo-eq"><span class="l">${escudo(p.l[2])}<b>${esc(p.l[1])}</b>${A.pfDe ? A.pfDe(p.id, 0, p.l[1]) : ''}</span><span class="mo-gs pp-cond">${UI.cond === 'lv' ? T('local', 'home') : ''}</span>
        <span class="v">${escudo(p.v[2])}<b>${esc(p.v[1])}</b>${A.pfDe ? A.pfDe(p.id, 1, p.v[1]) : ''}</span><span class="mo-gs pp-cond">${UI.cond === 'lv' ? T('visit.', 'away') : ''}</span></div>
      ${cuerpo}
      <footer class="mo-cf">${ficha ? `<a href="#ficha-${p.id}">${T('Análisis completo', 'Full analysis')} ›</a>` : '<span></span>'}</footer></article>`;
  }
  const selMerc = () => `<div class="pp-rk-sel" role="group" aria-label="${esc(T('Frecuencia', 'Frequency'))}"><span class="pp-rk-t">${T('Frecuencias', 'Frequencies')}</span>${MERCADOS.map(([k, t]) => `<button type="button" data-pp-rk="${k}" aria-pressed="${UI.rk === k}">${esc(T(t[0], t[1]))}</button>`).join('')}</div>`;
  function rankingMercado(lista, m) {
    const filas = lista.map((p) => { const el = EQ.get(p.l[0]), ev = EQ.get(p.v[0]); const a = frecuencia(el, p.l[0], 'l', m[2]), b = frecuencia(ev, p.v[0], 'v', m[2]); return {p, a, b, v: a && b && a.f != null && b.f != null && a.n >= (UI.min || 1) && b.n >= (UI.min || 1) ? (a.f + b.f) / 2 : null}; });
    const con = filas.filter((f) => f.v != null).sort((x, y) => y.v - x.v || (y.a.n + y.b.n) - (x.a.n + x.b.n)), sin = filas.length - con.length;
    return `<p class="pp-mu pp-cob">${T(`Con muestra suficiente: <b>${con.length} de ${filas.length}</b> partidos. "Combinado" es el promedio de los dos %: una frecuencia histórica, no una probabilidad.`, `With enough sample: <b>${con.length} of ${filas.length}</b> matches. "Combined" is the average of both %: a historical frequency, not a probability.`)}</p><div class="pp-tb" role="region" aria-label="${esc(T(m[1][0], m[1][1]))}" tabindex="0"><table class="pp-fr"><caption class="sr">${esc(T(`${m[1][0]}: % del local, % del visitante y combinado`, `${m[1][1]}: home %, away % and combined`))}</caption>
      <thead><tr><th scope="col">#</th><th scope="col">${T('Partido', 'Match')}</th><th scope="col">${T('Local', 'Home')}</th><th scope="col">${T('Visit.', 'Away')}</th><th scope="col">${T('Combinado', 'Combined')}</th></tr></thead>
      <tbody>${con.map((f, i) => { const lg = ligaDe(f.p.lg); return `<tr data-q="${esc(`${f.p.l[1]} ${f.p.v[1]} ${lg.n} ${pais(lg.pais)}`.toLowerCase())}"><td>${i + 1}</td><th scope="row">${bandera(lg.pais)}<span><b>${esc(f.p.l[1])} – ${esc(f.p.v[1])}</b><small>${esc(lg.n)} · ${esc(hora(f.p.f))}</small></span></th><td${hc(f.a.f)}>${pct(f.a.f)} ${hn(f.a)}</td><td${hc(f.b.f)}>${pct(f.b.f)} ${hn(f.b)}</td><td${hc(f.v)}><b>${pct(f.v)}</b></td></tr>`; }).join('')}</tbody></table></div>
      ${sin ? `<p class="nota">${T(`${sin} partidos sin muestra suficiente para este dato (no se muestran como cero).`, `${sin} matches without enough sample for this figure (not shown as zero).`)}</p>` : ''}`;
  }
  function equipos(lista) {
    const m = MERCADOS.find((x) => x[0] === UI.rk) || MERCADOS[0];
    const filas = [];
    for (const p of lista) for (const [lado, o] of [['l', 'v'], ['v', 'l']]) { const t = p[lado], r = p[o]; const x = frecuencia(EQ.get(t[0]), t[0], lado, m[2]); if (x && x.f != null && x.n >= (UI.min || 1)) filas.push({p, t, r, lado, x}); }
    filas.sort((a, b) => b.x.f - a.x.f || b.x.n - a.x.n);
    const cob = `<p class="pp-mu pp-cob">${T(`Con muestra suficiente: <b>${filas.length} de ${lista.length * 2}</b> equipos.`, `With enough sample: <b>${filas.length} of ${lista.length * 2}</b> teams.`)}</p>`;
    return `${selMerc()}${cob}<div class="pp-tb" role="region" aria-label="${esc(T('Ranking de equipos', 'Team ranking'))}" tabindex="0"><table class="pp-fr"><caption class="sr">${esc(T(`Equipos que juegan este día, ordenados por ${m[1][0]}`, `Teams playing that day, ranked by ${m[1][1]}`))}</caption>
      <thead><tr><th scope="col">#</th><th scope="col">${T('Equipo', 'Team')}</th><th scope="col">${T('Próximo', 'Next')}</th><th scope="col">PJ</th><th scope="col">${esc(T(m[1][0], m[1][1]))}</th></tr></thead>
      <tbody>${filas.map((f, i) => { const lg = ligaDe(f.p.lg); return `<tr data-q="${esc(`${f.t[1]} ${f.r[1]} ${lg.n} ${pais(lg.pais)}`.toLowerCase())}"><td>${i + 1}</td><th scope="row">${escudo(f.t[2])}<span><b>${esc(f.t[1])}</b><small>${bandera(lg.pais)}${esc(lg.n)}</small></span></th><td><span>${f.lado === 'l' ? T('vs', 'vs') : T('en', 'at')} ${esc(f.r[1])}<small>${esc(hora(f.p.f))}</small></span></td><td>${f.x.n}</td><td${hc(f.x.f)}><b>${pct(f.x.f)}</b> ${hn(f.x)}</td></tr>`; }).join('')}</tbody></table></div>
      ${!filas.length ? `<div class="vacio">${T('Ningún equipo con muestra suficiente.', 'No team with enough sample.')}</div>` : ''}`;
  }
  /* Promedios (informe L7-1, V6 CH-028): a favor, en contra y total por equipo; combinado = promedio simple de los dos totales.
     Solo cuentan los partidos con ese dato (n por columna); null no es 0. */
  const PROM = [['goles', ['Goles', 'Goals'], (p, yo) => (yo === 'l' ? g90(p, 'gl') : g90(p, 'gv'))],
    ['xg', ['xG', 'xG'], (p, yo) => (p.s && p.s.l && p.s.v && p.s.l.xg != null && p.s.v.xg != null ? p.s[yo].xg : null)],
    ['co', ['Córners', 'Corners'], (p, yo) => (conStats(p) && p.s[yo].co != null ? p.s[yo].co : null)],
    ['tj', ['Tarjetas', 'Cards'], (p, yo) => (conStats(p) ? (p.s[yo].am || 0) + (p.s[yo].ro || 0) : null)],
    ['rem', ['Remates', 'Shots'], (p, yo) => (conStats(p) && p.s[yo].sh != null ? p.s[yo].sh : null)]];
  function promedio(eq, id, lado, fn) {
    if (!eq || typeof eq !== 'object') return null;
    let ps = (eq.partidos || []).filter((p) => FIN.has(p.st) && p.gl != null && p.gv != null);
    if (UI.cond === 'lv') ps = ps.filter((p) => (lado === 'l' ? p.l === id : p.v === id));
    ps.sort((a, b) => b.f.localeCompare(a.f));
    let f = 0, c = 0, n = 0;
    for (const p of ps.slice(0, UI.n)) { const yo = p.l === id ? 'l' : 'v', el = yo === 'l' ? 'v' : 'l'; const a = fn(p, yo), b = fn(p, el); if (a == null || b == null) continue; f += a; c += b; n++; }
    return n ? {f: f / n, c: c / n, t: (f + c) / n, n} : {n: 0};
  }
  function promedios(lista) {
    const m = PROM.find((x) => x[0] === UI.pm) || PROM[0], d = m[0] === 'xg' ? 2 : 1;
    const filas = lista.map((p) => ({p, a: promedio(EQ.get(p.l[0]), p.l[0], 'l', m[2]), b: promedio(EQ.get(p.v[0]), p.v[0], 'v', m[2])}))
      .filter((x) => x.a && x.b && x.a.n >= (UI.min || 1) && x.b.n >= (UI.min || 1)).map((x) => Object.assign(x, {comb: (x.a.t + x.b.t) / 2})).sort((x, y) => y.comb - x.comb);
    const mxC = filas.reduce((m, x) => Math.max(m, x.comb), 0);   // el combinado se colorea respecto del más alto del día
    const c3 = (x) => `<td>${nf(x.f, d)}</td><td>${nf(x.c, d)}</td><td><b>${nf(x.t, d)}</b> <small>n ${x.n}</small></td>`;
    return `<div class="pp-rk-sel" role="group" aria-label="${esc(T('Dato', 'Metric'))}"><span class="pp-rk-t">${T('Promedio de', 'Average of')}</span>${PROM.map(([k, t]) => `<button type="button" data-pp-pm="${k}" aria-pressed="${m[0] === k}">${esc(T(t[0], t[1]))}</button>`).join('')}</div>
      <p class="pp-mu pp-cob">${T(`Con dato suficiente: <b>${filas.length} de ${lista.length}</b> partidos. "Combinado" es el promedio de los dos totales: un dato histórico, no un pronóstico.`, `With enough data: <b>${filas.length} of ${lista.length}</b> matches. "Combined" averages both totals: history, not a forecast.`)}</p>
      <div class="pp-tb" role="region" aria-label="${esc(T('Promedios', 'Averages'))}" tabindex="0"><table class="pp-fr pp-pm"><caption class="sr">${esc(T(`Promedios de ${m[1][0]} por partido`, `${m[1][1]} averages per match`))}</caption>
      <thead><tr><th scope="col" rowspan="2">${T('Partido', 'Match')}</th><th scope="colgroup" colspan="3">${T('Local', 'Home')}</th><th scope="colgroup" colspan="3">${T('Visitante', 'Away')}</th><th scope="col" rowspan="2">${T('Comb.', 'Comb.')}</th></tr>
      <tr><th scope="col">${T('Hace', 'For')}</th><th scope="col">${T('Recibe', 'Agst')}</th><th scope="col">Total</th><th scope="col">${T('Hace', 'For')}</th><th scope="col">${T('Recibe', 'Agst')}</th><th scope="col">Total</th></tr></thead>
      <tbody>${filas.map((x) => { const lg = ligaDe(x.p.lg); return `<tr data-q="${esc(`${x.p.l[1]} ${x.p.v[1]} ${lg.n} ${pais(lg.pais)}`.toLowerCase())}"><th scope="row">${bandera(lg.pais)}<span><b>${esc(x.p.l[1])} – ${esc(x.p.v[1])}</b><small>${esc(lg.n)} · ${esc(hora(x.p.f))}</small></span></th>${c3(x.a)}${c3(x.b)}<td${hc(mxC ? x.comb / mxC : null)}><b>${nf(x.comb, d)}</b></td></tr>`; }).join('')}</tbody></table></div>`;
  }

  /* Rendimiento por liga (informe L8, V6 CH-028): data/ligas_rendimiento.json, que arma herramientas/ligas_rendimiento.py con
     nuestro registro de partidos (0 consultas). Frecuencias observadas por liga y temporada; cada dato con su propio n. */
  let LR = null, LRerr = false, pedidoLR = false;
  function ligasRend() {
    if (LR || pedidoLR) return LR;
    pedidoLR = true;
    fetch('data/ligas_rendimiento.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => { LR = d; repintar(); }).catch(() => { LRerr = true; repintar(); });
    return null;
  }
  const rendLiga = (id, ant) => { if (!LR) return null; const l = LR.ligas.find((x) => x.id === id); return l ? l.temps[ant ? 1 : 0] || null : null; };
  const LMET = [['goles', ['Goles', 'Goals'], 2, ''], ['o25', ['+2,5', 'O2.5'], 0, '%'], ['btts', ['Ambos marcan', 'Both score'], 0, '%'], ['l', ['Gana local', 'Home win'], 0, '%'],
    ['e', ['Empate', 'Draw'], 0, '%'], ['ht', ['Goles 1.er T', '1st-half goals'], 2, ''], ['co', ['Córners', 'Corners'], 1, ''], ['tj', ['Tarjetas', 'Cards'], 1, ''], ['xg', ['xG', 'xG'], 2, '']];
  const LN = {ht: 'htN', co: 'sN', tj: 'sN', xg: 'xgN'};
  function barraLEV(t) {
    const w = (x) => `${(x * 100).toFixed(1)}%`;
    return `<span class="pp-lev" role="img" aria-label="${esc(T(`Local ${pct(t.l)}, empate ${pct(t.e)}, visitante ${pct(t.v)}`, `Home ${pct(t.l)}, draw ${pct(t.e)}, away ${pct(t.v)}`))}"><i class="l" style="width:${w(t.l)}"></i><i class="e" style="width:${w(t.e)}"></i><i class="v" style="width:${w(t.v)}"></i></span><small>${nf(t.l * 100, 0)} · ${nf(t.e * 100, 0)} · ${nf(t.v * 100, 0)}</small>`;
  }
  function ligas(lista) {
    ligasRend();
    if (!LR) return `<div class="vacio">${LRerr ? T('No se pudo leer la tabla de ligas.', 'Could not read the league table.') : T('Cargando la tabla de ligas…', 'Loading the league table…')}</div>`;
    const hoyIds = new Set(lista.map((p) => p.lg));
    const m = LMET.find((x) => x[0] === UI.lm) || LMET[0], ant = UI.lt === 'ant';
    let filas = LR.ligas.map((l) => ({l, t: l.temps[ant ? 1 : 0]})).filter((x) => x.t && (UI.la === 'todas' || hoyIds.has(x.l.id)));
    const val = (t) => (LN[m[0]] && !t[LN[m[0]]] ? null : t[m[0]]);
    const sinDato = filas.filter((x) => val(x.t) == null).length;
    filas = filas.filter((x) => val(x.t) != null).sort((a, b) => val(b.t) - val(a.t) || b.t.n - a.t.n);
    const sel = UI.ls != null ? LR.ligas.find((l) => l.id === UI.ls) : null;
    const nHoy = (id) => lista.filter((p) => p.lg === id).length;
    const temp = (t) => `${new Date(t.desde).toLocaleDateString(loc(), {month: 'short', year: '2-digit'})} – ${new Date(t.hasta).toLocaleDateString(loc(), {month: 'short', year: '2-digit'})}`;
    const celda = (t, k, d, u) => { const v = LN[k] && !t[LN[k]] ? null : t[k]; return `<td${UI.lm === k ? ' class="pp-on"' : ''}>${fmt(v, d, u)}</td>`; };
    return `<div class="pp-rk-sel" role="group" aria-label="${esc(T('Ordenar por', 'Sort by'))}"><span class="pp-rk-t">${T('Ordenar por', 'Sort by')}</span>${LMET.map(([k, t]) => `<button type="button" data-pp-lm="${k}" aria-pressed="${m[0] === k}">${esc(T(t[0], t[1]))}</button>`).join('')}</div>
      <div class="pp-lg-op"><div class="mo-seg" role="group" aria-label="${esc(T('Qué ligas', 'Which leagues'))}">${[['dia', T('Solo ese día', 'That day only')], ['todas', T('Todas', 'All')]].map(([k, t]) => `<button type="button" data-pp-la="${k}" aria-pressed="${(UI.la || 'dia') === k}">${t}</button>`).join('')}</div>
      <div class="mo-seg" role="group" aria-label="${esc(T('Temporada', 'Season'))}">${[['act', T('Temporada actual', 'Current season')], ['ant', T('Anterior', 'Previous')]].map(([k, t]) => `<button type="button" data-pp-lt="${k}" aria-pressed="${(UI.lt || 'act') === k}">${t}</button>`).join('')}</div></div>
      <p class="pp-mu pp-cob">${T(`<b>${filas.length}</b> ligas con ${LR.min_n} partidos o más en nuestro registro. Son frecuencias observadas, no probabilidades. Tocá una liga para ver en qué minutos se marcan los goles.`, `<b>${filas.length}</b> leagues with ${LR.min_n}+ matches in our records. Observed frequencies, not probabilities. Tap a league to see when goals are scored.`)}</p>
      <div class="pp-tb" role="region" aria-label="${esc(T('Rendimiento por liga', 'League performance'))}" tabindex="0"><table class="pp-fr pp-lg"><caption class="sr">${esc(T('Rendimiento por liga: partidos, goles, resultados y frecuencias', 'League performance: matches, goals, results and frequencies'))}</caption>
      <thead><tr><th scope="col">${T('Liga', 'League')}</th><th scope="col">PJ</th><th scope="col">${T('Goles', 'Goals')}</th><th scope="col">${T('L · E · V %', 'H · D · A %')}</th><th scope="col">+2,5</th><th scope="col">${T('Ambos', 'BTTS')}</th><th scope="col">${T('1.er T', '1st H')}</th><th scope="col">${T('Córn.', 'Corn.')}</th><th scope="col">${T('Tarj.', 'Cards')}</th><th scope="col">xG</th></tr></thead>
      <tbody>${filas.map(({l, t}) => `<tr data-q="${esc(`${l.n} ${pais(l.pais)}`.toLowerCase())}"${UI.ls === l.id ? ' class="pp-sel"' : ''}><th scope="row"><button type="button" class="pp-lg-b" data-pp-ls="${l.id}" aria-expanded="${UI.ls === l.id}">${bandera(l.pais)}<span><b>${esc(l.n)}</b><small>${esc(pais(l.pais))}${nHoy(l.id) ? ` · ${T('hoy', 'today')} ${nHoy(l.id)}` : ''}</small></span></button></th>
        <td>${t.n}<small>${esc(temp(t))}</small></td>${celda(t, 'goles', 2, '')}<td class="pp-lev-td">${barraLEV(t)}</td>${celda(t, 'o25', 0, '%')}${celda(t, 'btts', 0, '%')}${celda(t, 'ht', 2, '')}${celda(t, 'co', 1, '')}${celda(t, 'tj', 1, '')}${celda(t, 'xg', 2, '')}</tr>`).join('')}</tbody></table></div>
      ${sinDato ? `<p class="nota">${T(`${sinDato} ligas no tienen este dato (no se muestran como cero).`, `${sinDato} leagues lack this figure (not shown as zero).`)}</p>` : ''}
      ${!filas.length ? `<div class="vacio">${T('Ninguna liga con datos suficientes para este filtro.', 'No league with enough data for this filter.')}</div>` : ''}
      ${sel ? detalleLiga(sel, ant) : ''}`;
  }
  function detalleLiga(l, ant) {
    const t = l.temps[ant ? 1 : 0], o = l.temps[ant ? 0 : 1];
    if (!t) return '';
    const mx = Math.max(1, ...t.tr), tot = t.tr.reduce((a, b) => a + b, 0);
    const W = 300, H = 86, bw = W / 6;
    const barras = t.tr.map((v, i) => { const h = (v / mx) * 54; return `<rect x="${(i * bw + 8).toFixed(1)}" y="${(64 - h).toFixed(1)}" width="${(bw - 16).toFixed(1)}" height="${h.toFixed(1)}" rx="3"/><text class="n" x="${(i * bw + bw / 2).toFixed(1)}" y="${(60 - h).toFixed(1)}" text-anchor="middle">${tot ? nf((100 * v) / tot, 0) : '–'}%</text><text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle">${TRAMOS[i]}</text>`; }).join('');
    const sr = TRAMOS.map((x, i) => `${x}: ${t.tr[i]}`).join('; ');
    const comp = o ? [['goles', T('Goles por partido', 'Goals per match'), 2, ''], ['o25', '+2,5', 0, '%'], ['btts', T('Ambos marcan', 'Both score'), 0, '%'], ['l', T('Gana local', 'Home win'), 0, '%']]
      .map(([k, n, d, u]) => `<li><span>${esc(n)}</span><b>${fmt(t[k], d, u)}</b><small>${T('antes', 'before')} ${fmt(o[k], d, u)}</small></li>`).join('') : '';
    return `<section class="pp-lgd" aria-label="${esc(l.n)}"><h3>${bandera(l.pais)}${esc(l.n)} <small>${T('temporada', 'season')} ${t.t} · n ${t.n}</small></h3>
      <figure class="pp-hi pp-lgh"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T(`Goles por tramo de 15 minutos en ${t.evN} partidos con minuto de gol. `, `Goals per 15-minute block in ${t.evN} matches with goal minutes. `) + sr)}">${barras}</svg>
      <figcaption>${T('Dónde caen los goles (% del total, sin alargue)', 'When goals happen (% of total, no extra time)')} <small>(n ${t.evN})</small></figcaption></figure>
      ${comp ? `<ul class="pp-lgc">${comp}</ul><p class="pp-mu">${T(`Comparado con la temporada ${o.t} (n ${o.n}).`, `Compared with season ${o.t} (n ${o.n}).`)}</p>` : ''}
      <p class="pp-mu">${T(`Estadísticas (córners, tarjetas, remates) en ${t.sN} de ${t.n} partidos; xG en ${t.xgN}. Fuente: API-Football, cálculo propio.`, `Stats (corners, cards, shots) in ${t.sN} of ${t.n} matches; xG in ${t.xgN}. Source: API-Football, own calculation.`)}</p></section>`;
  }
  /* línea de contexto de la liga dentro de la tarjeta Comparar */
  function lineaLiga(p) {
    const t = rendLiga(p.lg);
    if (!t) return '';
    return `<p class="pp-mu pp-lgl">${T('Promedio de la liga', 'League average')}: ${nf(t.goles, 2)} ${T('goles', 'goals')} · +2,5 ${pct(t.o25)} · ${T('ambos', 'BTTS')} ${pct(t.btts)} · ${T('gana local', 'home win')} ${pct(t.l)} <small>(n ${t.n})</small></p>`;
  }
  A.ppLigas = {rendLiga, datos: () => LR, LMET};
  function ranking(lista) {
    const mm = MERCADOS.find((x) => x[0] === UI.rk);
    const selProm = `<div class="pp-rk-sel" role="group" aria-label="${esc(T('Promedios', 'Averages'))}"><span class="pp-rk-t">${T('Promedios', 'Averages')}</span>${METRICAS.map(([k, t]) => `<button type="button" data-pp-rk="${k}" aria-pressed="${UI.rk === k}">${esc(T(t[0], t[1]))}</button>`).join('')}</div>`;
    if (mm) return selMerc() + selProm + rankingMercado(lista, mm);
    const m = METRICAS.find((x) => x[0] === UI.rk) || METRICAS[0];
    const filas = lista.map((p) => { const {a, b} = datosPartido(p); return {p, a, b, v: m[2](a, b)}; });
    const con = filas.filter((f) => f.v != null && f.a.n >= (UI.min || 1) && f.b.n >= (UI.min || 1)).sort((x, y) => y.v - x.v), sin = filas.length - con.length;
    const mxR = con.reduce((q, f) => Math.max(q, f.v), 0);   // mapa de color respecto del más alto del día
    return `${selMerc()}${selProm}
      <ol class="pp-rk">${con.map((f, i) => { const lg = ligaDe(f.p.lg); return `<li data-q="${esc(`${f.p.l[1]} ${f.p.v[1]} ${lg.n} ${pais(lg.pais)}`.toLowerCase())}"><span class="pp-pos">${i + 1}</span>${bandera(lg.pais)}<span class="pp-rk-p"><b>${esc(f.p.l[1])} – ${esc(f.p.v[1])}</b><small>${esc(lg.n)} · ${esc(hora(f.p.f))} · n ${f.a.n}/${f.b.n}</small></span><b class="pp-rk-v pp-h" style="--h:${(mxR ? Math.max(0, f.v) / mxR : 0).toFixed(2)}">${fmt(f.v, m[3], m[4])}</b>${A.fichaAF && A.fichaAF(f.p.id) ? `<a class="mo-lk" href="#ficha-${f.p.id}" aria-label="${esc(T('Análisis de ', 'Analysis of ', 'Analyse von ') + f.p.l[1] + ' – ' + f.p.v[1])}">›</a>` : ''}</li>`; }).join('')}</ol>
      ${sin ? `<p class="nota">${T(`${sin} partidos sin historial suficiente para esta métrica (no se muestran como cero).`, `${sin} matches without enough history for this metric (not shown as zero).`)}</p>` : ''}`;
  }

  /* ---------- vista ---------- */
  const sinH = (p) => (EQ.get(p.l[0]) === 'error' || EQ.get(p.v[0]) === 'error' ? 1 : 0);   // los que no tienen historial van al final
  function vista() {
    agenda(); ligasRend();
    if (!AG) return `<section class="mo pp"><div class="vacio">${AGerr ? T('No se pudo leer la agenda.', 'Could not read the schedule.') : T('Cargando la agenda…', 'Loading the schedule…')}</div></section>`;
    const ahora = Date.now() - 10 * 60e3;
    const prox = (AG.partidos || []).filter((p) => PEND.has(p.st) && Date.parse(p.f) > ahora).sort((a, b) => a.f.localeCompare(b.f));
    const dias = [...new Set(prox.map((p) => diaClave(p.f)))];
    if (!UI.dia || !dias.includes(UI.dia)) UI.dia = dias[0] || '';
    const delDia = prox.filter((p) => diaClave(p.f) === UI.dia && !excluido(p));
    const porPais = new Map();
    for (const p of delDia) { const k = ligaDe(p.lg).pais || ''; porPais.set(k, (porPais.get(k) || 0) + 1); }
    if (UI.pais && !porPais.has(UI.pais)) UI.pais = '';
    const lista = delDia.filter((p) => !UI.pais || ligaDe(p.lg).pais === UI.pais)
      .sort((a, b) => sinH(a) - sinH(b) || ligaDe(a.lg).nivel - ligaDe(b.lg).nivel || a.lg - b.lg || a.f.localeCompare(b.f));
    lista.forEach((p) => { pedirEquipo(p.l[0]); pedirEquipo(p.v[0]); });
    const hoy = diaClave(Date.now()), man = diaClave(Date.now() + 864e5);
    const nombreDia = (k) => (k === hoy ? T('Hoy', 'Today') : k === man ? T('Mañana', 'Tomorrow') : new Date(k + 'T12:00').toLocaleDateString(loc(), {weekday: 'short', day: 'numeric', month: 'numeric'}));
    const paises = [...porPais].sort((a, b) => b[1] - a[1] || pais(a[0]).localeCompare(pais(b[0])));
    setTimeout(filtrar, 0);
    const cuerpo = !lista.length ? `<div class="vacio">${T('No hay partidos programados para ese día.', 'No scheduled matches that day.')}</div>`
      : UI.vista === 'ranking' ? ranking(lista) : UI.vista === 'equipos' ? equipos(lista) : UI.vista === 'promedios' ? promedios(lista) : UI.vista === 'ligas' ? ligas(lista) : `<div class="mo-grid ancho">${lista.map(tarjeta).join('')}</div>`;
    return `<section class="mo pp"><nav class="migas"><a href="#partidos">${T('Partidos', 'Matches')}</a><span>›</span><span>${T('Prepartido', 'Pre-match')}</span></nav>
      <div class="mo-hd"><h1>${T('Prepartido', 'Pre-match')} <span class="mo-n pp-n">${nf(prox.length)}</span></h1>
        <p class="sub">${T('Cómo llega cada equipo: promedios, frecuencias y en qué minutos hace y recibe goles. Son datos históricos observados, no el pronóstico del modelo.', 'How each team arrives: averages, frequencies and when they score and concede. Observed history, not the model forecast.')}</p></div>
      <nav class="mo-paises pp-dias" aria-label="${esc(T('Día', 'Day'))}">${dias.map((k) => `<button type="button" data-pp-dia="${k}" aria-pressed="${UI.dia === k}">${esc(nombreDia(k))} <small>${nf(prox.filter((p) => diaClave(p.f) === k).length)}</small></button>`).join('')}</nav>
      <div class="mo-bar">
        <label class="mo-bus"><span class="sr">${T('Buscar equipo, liga o país', 'Search team, league or country')}</span><input id="ppBuscar" type="search" autocomplete="off" placeholder="${esc(T('Buscar equipo, liga o país', 'Search team, league or country'))}" value="${esc(Q)}"></label>
        <div class="mo-seg" role="group" aria-label="${esc(T('Vista', 'View'))}">${[['comparar', T('Comparar', 'Compare')], ['ranking', T('Partidos', 'Matches')], ['equipos', T('Equipos', 'Teams')], ['promedios', T('Promedios', 'Averages')], ['ligas', T('Ligas', 'Leagues')]].map(([k, t]) => `<button type="button" data-pp-vista="${k}" aria-pressed="${UI.vista === k}">${t}</button>`).join('')}</div>
        <button type="button" class="pp-filbtn" data-pp-fil="1" aria-expanded="${!!UI.fil}" aria-controls="ppFil">${T('Filtros', 'Filters')} <small>${T('Últ.', 'Last')} ${UI.n} · ${UI.cond === 'lv' ? T('local/visit.', 'home/away') : T('todos', 'all')}${UI.min ? ` · ${UI.min}+` : ''}${(UI.exc || []).length ? ` · ${T('excluye', 'excl.')} ${(UI.exc || []).length}` : ''}</small><span aria-hidden="true">${UI.fil ? '▴' : '▾'}</span></button>
        <div class="pp-fil" id="ppFil" data-abierto="${UI.fil ? 1 : 0}">
        <div class="mo-seg" role="group" aria-label="${esc(T('Partidos de la muestra', 'Sample size'))}">${[5, 10, 20].map((k) => `<button type="button" data-pp-n="${k}" aria-pressed="${UI.n === k}">${T('Últ.', 'Last')} ${k}</button>`).join('')}</div>
        <div class="mo-seg" role="group" aria-label="${esc(T('Condición', 'Venue'))}">${[['lv', T('Local / visitante', 'Home / away')], ['todos', T('Todos', 'All')]].map(([k, t]) => `<button type="button" data-pp-cond="${k}" aria-pressed="${UI.cond === k}">${t}</button>`).join('')}</div>
        <div class="mo-seg" role="group" aria-label="${esc(T('Mínimo de partidos con el dato', 'Minimum matches with data'))}">${[[0, T('Mín. –', 'Min. –')], [5, '5+'], [7, '7+'], [10, '10+']].map(([k, t]) => `<button type="button" data-pp-min="${k}" aria-pressed="${(UI.min || 0) === k}">${t}</button>`).join('')}</div>
        <div class="mo-seg" role="group" aria-label="${esc(T('Excluir', 'Exclude'))}">${[['juv', T('Sin juveniles', 'No youth')], ['fem', T('Sin femenino', 'No women')]].map(([k, t]) => `<button type="button" data-pp-exc="${k}" aria-pressed="${(UI.exc || []).includes(k)}">${t}</button>`).join('')}</div>
        </div>
      </div>
      <nav class="mo-paises" aria-label="${esc(T('Filtrar por país', 'Filter by country'))}"><button type="button" data-pp-pais="" aria-pressed="${!UI.pais}"><span class="mo-fl mo-gl" aria-hidden="true">◍</span>${T('Todos', 'All')} <small>${nf(delDia.length)}</small></button>${paises.map(([k, n]) => `<button type="button" data-pp-pais="${esc(k)}" aria-pressed="${UI.pais === k}">${bandera(k)}${esc(pais(k))} <small>${nf(n)}</small></button>`).join('')}</nav>
      <p class="nota" id="ppBuscarN" role="status" aria-live="polite"></p>
      ${A.pfLeyenda && !['ranking', 'equipos', 'promedios', 'ligas'].includes(UI.vista) ? A.pfLeyenda() : ''}${cuerpo}
      <p class="nota">${T('Cálculo propio de AnalyticData sobre partidos terminados (sin alargue para los minutos de gol). "–" = el proveedor no dio ese dato; no se cuenta como cero. Fuente: API-Football. Para la probabilidad del modelo, abrí el análisis completo.', 'Our own calculation over finished matches (goal minutes exclude extra time). "–" = provider did not give that figure; not counted as zero. Source: API-Football. For the model probability, open the full analysis.')}</p></section>`;
  }
  function filtrar() {
    const q = Q.trim().toLowerCase(), app = document.getElementById('app'); if (!app) return;
    let n = 0;
    app.querySelectorAll('.pp [data-q]').forEach((e) => { const ok = !q || e.dataset.q.includes(q); e.hidden = !ok; if (ok) n++; });
    const st = document.getElementById('ppBuscarN'); if (st) st.textContent = q ? (n ? T(`${nf(n)} partidos encontrados`, `${nf(n)} matches found`) : T('Ningún partido con ese nombre.', 'No match with that name.')) : '';
  }
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'ppBuscar') { Q = e.target.value; filtrar(); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-pp-vista],[data-pp-n],[data-pp-cond],[data-pp-pais],[data-pp-dia],[data-pp-rk],[data-pp-min],[data-pp-exc],[data-pp-fil],[data-pp-pm],[data-pp-lm],[data-pp-la],[data-pp-lt],[data-pp-ls]'); if (!b || !b.closest('.pp')) return;
    const d = b.dataset;
    if (d.ppVista) UI.vista = d.ppVista;
    if (d.ppN) UI.n = +d.ppN;
    if (d.ppCond) UI.cond = d.ppCond;
    if (d.ppPais != null) UI.pais = d.ppPais;
    if (d.ppDia) { UI.dia = d.ppDia; UI.pais = ''; }
    if (d.ppRk) UI.rk = d.ppRk;
    if (d.ppFil) UI.fil = !UI.fil;
    if (d.ppPm) UI.pm = d.ppPm;
    if (d.ppLm) UI.lm = d.ppLm;
    if (d.ppLa) UI.la = d.ppLa;
    if (d.ppLt) UI.lt = d.ppLt;
    if (d.ppLs) UI.ls = UI.ls === +d.ppLs ? null : +d.ppLs;
    if (d.ppMin != null) UI.min = +d.ppMin;
    if (d.ppExc) { const e = new Set(UI.exc || []); e.has(d.ppExc) ? e.delete(d.ppExc) : e.add(d.ppExc); UI.exc = [...e]; }
    guardar(); A.rerender();
  });

  /* una sola tarjeta, para la ficha del partido */
  A.ppTarjeta = (id) => { agenda(); const p = AG && AG.partidos && AG.partidos.find((q) => q.id === Number(id)); if (!p) return ''; pedirEquipo(p.l[0]); pedirEquipo(p.v[0]); return tarjeta(p).replace(/<footer class="mo-cf">[\s\S]*?<\/footer>/, ''); };
  A.V.prepartido = vista;
  A.prepartidoPerfil = perfil;   // para pruebas
  A.ppPromedio = promedio; A.ppProm = PROM; A.ppH2H = h2h; A.ppWilson = wilson; A.ppFrecuencia = frecuencia; A.ppMercados = MERCADOS; A.ppExcluido = excluido;
})();
