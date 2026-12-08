/* MI JUGADA v2 · pedidos de FAVIO (2026-12-07 19:31 y 20:21 ART).
   "seleccionar dos partidos y que la probabilidad al unir esas elecciones me muestre según el cálculo total qué % hay de que tenga éxito"
   y "que sea combinable con todos los análisis que tenemos. Trata de que la persona que ingresa ahí no se pierda".
   - En Partidos (agenda.js) y en el análisis de cada partido se toca el 1, la X o el 2 de partidos que no empezaron. Una elección por partido.
   - Barra fija abajo, grande y con link directo a la pantalla #jugada.
   - Pantalla #jugada: guía de 3 pasos, qué está eligiendo la persona en palabras, % total y cómo baja con cada selección,
     tarjeta por partido (cambiar 1/X/2, link al análisis y a goles/córners/tarjetas del partido, cuota que vio),
     y qué hacer después: sumar otro partido, combinador, Mi banca y Riesgo.
   - Partidos distintos se multiplican (supuesto de independencia). Dentro de un mismo partido no.
   - Solo en este navegador (localStorage 'ad_jugada'). Estimación del modelo, nunca cuotas de una casa ni recomendación. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.S || !AD.CP || !AD.V) return;
  const {S, V, esc} = AD, {nf} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const K = 'ad_jugada', MAX = 12;
  let MEM = [];
  const lee = () => { try { const x = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return MEM; } };
  const pon = (L) => { MEM = L; try { localStorage.setItem(K, JSON.stringify(L)); } catch (e) { /* queda en memoria */ } };
  const OPC = ['1', 'X', '2'];
  const pe = (x) => (x.vivo && x.pv != null ? x.pv : x.p);   // en vivo si hay datos cargados y válidos
  const total = (L) => L.reduce((s, x) => s * pe(x), 1);
  const modo = () => (AD.vista ? AD.vista.modo() : 'pct');
  const cuo = (x) => (x > 0 && Number.isFinite(x) ? nf(x, x >= 10 ? 1 : 2) : '—');
  const pcT = (x) => (x < 0.005 && x > 0 ? '<1%' : nf(100 * x, x < 0.1 ? 1 : 0) + '%');
  const val = (x) => { const m = modo(); return m === 'cuota' ? cuo(1 / x) : m === 'comp' ? `${pcT(x)} <small>(${cuo(1 / x)})</small>` : pcT(x); };
  const eq = (t) => String(t || '').split(' - ');
  const OPC2 = ['1', 'X', '2', '1X', '12', 'X2'];
  const RS = (k) => (k >= 0 && k <= 2 ? [k] : k === 3 ? [0, 1] : k === 4 ? [0, 2] : k === 5 ? [1, 2] : [0, 1, 2]);
  const nomK = (k, l, v) => [Lg(`Gana ${l}`, `${l} win`), Lg('Empate', 'Draw'), Lg(`Gana ${v}`, `${v} win`), Lg(`${l} gana o empata`, `${l} win or draw`), Lg('Gana cualquiera (no hay empate)', 'Either team wins (no draw)'), Lg(`${v} gana o empata`, `${v} win or draw`)][k] || '';
  const minus = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const queElige = (x) => { const [l, v] = eq(x.t), P = [x.k >= 0 ? nomK(x.k, l, v) : '', x.g ? nomG(x.g) : '', x.co ? etqCC('co', x.co) : '', x.c1 ? etqCC('c1', x.c1) : '', x.am ? etqCC('am', x.am) : ''].filter(Boolean); return P.map((t, i) => (i ? minus(t) : t)).join(Lg(' y ', ' and ')); };
  const cod = (x) => [x.k >= 0 ? OPC2[x.k] : '', x.g ? Lg('goles', 'goals') : '', x.co || x.c1 ? Lg('córners', 'corners') : '', x.am ? Lg('tarjetas', 'cards') : ''].filter(Boolean).join(' + ');
  const crest = (id) => { const e = id != null && S.E && S.E[id]; return e && e.e ? `<img class="bj-cr" src="${esc(e.e)}" alt="" loading="lazy">` : '<span class="bj-cr"></span>'; };
  const partido = (id) => (S.byId ? S.byId.get(Number(id)) : null);
  const empezo = (p) => p && p.f && new Date(p.f).getTime() <= Date.now();

  /* ---------- goles en el mismo partido (pedido de FAVIO 7-dic 20:27) ----------
     Poisson con los goles esperados del modelo de cada equipo (los mismos del combinador). Dentro de un partido NO se multiplica:
     P(1X2 y goles) = P(1X2 del modelo) × P(goles | ese resultado), con la condicional sacada de la grilla de marcadores. */
  /* mercados de goles (FAVIO 7-dic 20:33): total, al menos, exactamente, por equipo, por tiempo y ambos marcan.
     Código 'ámbito:tipo:n'. Ámbito T partido, L local, V visitante, H1 primer tiempo, H2 segundo tiempo.
     Tipo o = más de n (n con ,5), u = menos de n, e = exactamente n, a = al menos n. Más 'btts' y 'nbtts'. */
  const AMB = () => ({T: Lg('del partido', 'in the match'), L: Lg('del local', 'by home team'), V: Lg('del visitante', 'by away team'), H1: Lg('en el 1.er tiempo', 'in the 1st half'), H2: Lg('en el 2.º tiempo', 'in the 2nd half')});
  const nG = (n) => nf(n, n % 1 ? 1 : 0);
  const etq = (g) => {
    if (!g) return Lg('Sin condición de goles', 'No goals condition');
    if (g === 'btts') return Lg('Ambos marcan', 'Both teams score'); if (g === 'nbtts') return Lg('No marcan los dos', 'Not both teams score');
    const [a, t, n0] = g.split(':'), n = Number(n0), am = AMB()[a] || '';
    const gl = (k) => (k === 1 ? Lg('gol', 'goal') : Lg('goles', 'goals'));
    return t === 'o' ? Lg(`Más de ${nG(n)} goles ${am}`, `Over ${nG(n)} goals ${am}`) : t === 'u' ? Lg(`Menos de ${nG(n)} goles ${am}`, `Under ${nG(n)} goals ${am}`)
      : t === 'a' ? Lg(`Al menos ${n} ${gl(n)} ${am} (= más de ${nG(n - 0.5)})`, `At least ${n} ${gl(n)} ${am} (= over ${nG(n - 0.5)})`) : Lg(`Exactamente ${n} ${gl(n)} ${am}`, `Exactly ${n} ${gl(n)} ${am}`);
  };
  const GRUPOS = () => [
    [Lg('Goles del partido', 'Match goals'), ['T:o:0.5', 'T:o:1.5', 'T:o:2.5', 'T:o:3.5', 'T:o:4.5', 'T:u:1.5', 'T:u:2.5', 'T:u:3.5', 'T:a:2', 'T:a:3', 'T:e:0', 'T:e:1', 'T:e:2', 'T:e:3', 'T:e:4']],
    [Lg('Goles del local', 'Home team goals'), ['L:o:0.5', 'L:o:1.5', 'L:o:2.5', 'L:e:0', 'L:e:1', 'L:e:2', 'L:e:3']],
    [Lg('Goles del visitante', 'Away team goals'), ['V:o:0.5', 'V:o:1.5', 'V:o:2.5', 'V:e:0', 'V:e:1', 'V:e:2', 'V:e:3']],
    [Lg('Primer tiempo', 'First half'), ['H1:o:0.5', 'H1:o:1.5', 'H1:o:2.5', 'H1:e:0', 'H1:e:1', 'H1:e:2']],
    [Lg('Segundo tiempo', 'Second half'), ['H2:o:0.5', 'H2:o:1.5', 'H2:o:2.5', 'H2:e:0', 'H2:e:1', 'H2:e:2']],
    [Lg('Ambos equipos', 'Both teams'), ['btts', 'nbtts']]];
  const normG = (g) => (!g ? '' : /^[oue]\d/.test(g) ? `T:${g[0]}:${g.slice(1)}` : g);   // códigos de la versión 210
  /* c = {h1, a1, h2, a2}: goles del local y del visitante en cada tiempo */
  const okG = (g, c) => {
    g = normG(g); if (!g) return true;
    const h = c.h1 + c.h2, a = c.a1 + c.a2;
    if (g === 'btts') return h > 0 && a > 0; if (g === 'nbtts') return !(h > 0 && a > 0);
    const [am, t, n0] = g.split(':'), n = Number(n0), v = am === 'T' ? h + a : am === 'L' ? h : am === 'V' ? a : am === 'H1' ? c.h1 + c.a1 : c.h2 + c.a2;
    return t === 'o' ? v > n : t === 'u' ? v < n : t === 'a' ? v >= n : v === n;
  };
  const usaTiempos = (g) => /^H[12]:/.test(normG(g));
  /* 44,4 % de los goles caen en el 1.er tiempo (8.577 partidos de la base; Poisson por tiempo acierta a ±1 punto el "más de 0,5" real) */
  const S1T = 0.444;
  const lf = (k) => { let r = 0; for (let i = 2; i <= k; i++) r += Math.log(i); return r; };
  const pois = (l) => { const o = []; for (let k = 0; k < 11; k++) o.push(Math.exp(-l + k * Math.log(l) - lf(k))); return o; };
  const esper = (p) => { const m = p && p.m; if (!m) return null; const eh = m.eh ?? m.lh, ea = m.ea ?? m.la; return eh > 0 && ea > 0 ? {eh, ea} : null; };
  /* probabilidad de la elección de un partido: k (0/1/2 o -1 sin 1X2) y g (condición de goles o '') */
  /* córners y amarillas: mismo modelo que el combinador (binomial negativa con el promedio de la liga; las amarillas dependen de la
     diferencia final del marcador). No distinguen equipos: no hay datos por equipo con permiso de uso. */
  const lgam = (x) => { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x); x -= 1; let a = c[0]; const t = x + g + 0.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); };
  const nb = (mu, r, K) => { const q = r / (r + mu), o = []; for (let k = 0; k < K; k++) o.push(Math.exp(lgam(k + r) - lgam(r) - lgam(k + 1) + r * Math.log(q) + k * Math.log(1 - q))); return o; };
  const PCC = () => (AD.combinarModelo && AD.combinarModelo.P) || null;
  const okCC = (c, v) => { if (!c) return true; const [t, n0] = c.split(':'), n = Number(n0); return t === 'o' ? v > n : v < n; };
  const CC = {co: ['o:7.5', 'o:8.5', 'o:9.5', 'o:10.5', 'o:11.5', 'u:8.5', 'u:9.5', 'u:10.5'], c1: ['o:2.5', 'o:3.5', 'o:4.5', 'o:5.5', 'u:3.5', 'u:4.5'], am: ['o:1.5', 'o:2.5', 'o:3.5', 'o:4.5', 'o:5.5', 'u:3.5', 'u:4.5', 'u:5.5']};
  const etqCC = (tipo, c) => { const [t, n0] = c.split(':'), n = nG(Number(n0)), w = tipo === 'co' ? Lg('córners', 'corners') : tipo === 'c1' ? Lg('córners en el 1.er tiempo', 'corners in the 1st half') : Lg('tarjetas amarillas', 'yellow cards'); return t === 'o' ? Lg(`Más de ${n} ${w}`, `Over ${n} ${w}`) : Lg(`Menos de ${n} ${w}`, `Under ${n} ${w}`); };
  const ligaMedida = (p) => { const P = PCC(); return !!(P && p && P.co[p.c] != null); };
  /* córners del 1.er tiempo: de cada córner, 47,3 % cae en el 1.er tiempo (medido en 1.940 partidos de Wyscout). Con el total como
     binomial negativa y el reparto binomial, "más de 8,5 y más de 3,5 en el 1.er tiempo" da 54,6 % (real 54,8 %); multiplicarlas daría 43,6 %. */
  const S1C = 0.473;
  const pBin = (n, c) => { let q = Math.pow(1 - S1C, n), s0 = okCC(c, 0) ? q : 0; for (let k = 1; k <= n; k++) { q *= ((n - k + 1) / k) * (S1C / (1 - S1C)); if (okCC(c, k)) s0 += q; } return s0; };
  const CO = new Map();
  const pCorner = (p, c, c1) => { if (!c && !c1) return 1; const P = PCC(); if (!P) return null; const key = `${p.c}|${c || ''}|${c1 || ''}`; if (CO.has(key)) return CO.get(key);
    const D = nb(P.co[p.c] ?? P.coG, P.coR, 41), v = D.reduce((s0, x, n) => s0 + (okCC(c, n) ? x * (c1 ? pBin(n, c1) : 1) : 0), 0); CO.set(key, v); return v; };
  const AMD = new Map();
  const pAmDif = (p, c, dif) => { const P = PCC(); if (!c) return 1; const key = `${p.c}|${c}|${dif}`; if (AMD.has(key)) return AMD.get(key); const D = nb((P.am[p.c] ?? P.amG) * P.amM[Math.min(3, dif)], P.amR, 21), v = D.reduce((s0, x, k) => s0 + (okCC(c, k) ? x : 0), 0); AMD.set(key, v); return v; };
  const CACHE = new Map();
  /* k: 0 1 2 (1X2), 3 1X, 4 12, 5 X2 (doble oportunidad), -1 sin resultado. g goles, co córners, am amarillas */
  function pElec(p, k, g, co, am, c1) {
    const m = p && p.m; if (!m || m.p1 == null) return null;
    g = normG(g); const P3 = [m.p1, m.px, m.p2], R = RS(k);
    if ((co || am || c1) && !PCC()) return null;
    const fc = pCorner(p, co, c1);   // córners: independientes del marcador en el modelo
    if (!g && !am) return R.reduce((a, r) => a + P3[r], 0) * fc;
    const e = esper(p); if (!e) return null;
    const ck = `${p.id}|${e.eh}|${e.ea}|${g}|${am || ''}|${p.c}`;
    let AB = CACHE.get(ck);
    if (!AB) {
      const N = 8, h1 = pois(e.eh * S1T).slice(0, N), h2 = pois(e.eh * (1 - S1T)).slice(0, N), a1 = pois(e.ea * S1T).slice(0, N), a2 = pois(e.ea * (1 - S1T)).slice(0, N), A = [0, 0, 0], B = [0, 0, 0], c = {};
      for (c.h1 = 0; c.h1 < N; c.h1++) for (c.a1 = 0; c.a1 < N; c.a1++) for (c.h2 = 0; c.h2 < N; c.h2++) for (c.a2 = 0; c.a2 < N; c.a2++) {
        const q = h1[c.h1] * a1[c.a1] * h2[c.h2] * a2[c.a2], hh = c.h1 + c.h2, aa = c.a1 + c.a2, r = hh > aa ? 0 : hh === aa ? 1 : 2;
        A[r] += q; if (okG(g, c)) B[r] += q * pAmDif(p, am, Math.abs(hh - aa));
      }
      AB = [A, B]; CACHE.set(ck, AB);
    }
    const [A, B] = AB;
    return R.reduce((sm, r) => sm + (A[r] > 0 ? P3[r] * (B[r] / A[r]) : 0), 0) * fc;   // P(resultado) del modelo × P(condiciones | resultado)
  }

  /* ---------- EN VIVO (8-dic, pedido de FAVIO): se recalcula con el minuto, el marcador y lo que va del partido ----------
     Goles y resultado: la cadena minuto a minuto de AD Live (ritmo por tramo de 15', estado del marcador y expulsiones,
     medidos en 1.940 partidos de Wyscout), siguiendo el marcador de cada tiempo. Córners y amarillas: lo que falta según cómo
     se reparten en el partido (córners 14/16/17,5/16/16,4/20,2 % por tramo; amarillas 6/11/18/16/19/30 %) y aprendiendo
     de lo que va (mezcla gamma-Poisson). Validado en Wyscout: a los 45' y 60' el % de "más de 8,5 córners" y "más de 3,5
     amarillas" coincide con la realidad a ±1,1 puntos. Los córners y las amarillas no dependen del marcador en vivo. */
  const VP = {tramo: [0.779, 0.970, 0.897, 1.161, 1.097, 1.072], estado: {'-2': 0.774, '-1': 0.924, '0': 0.999, '1': 1.014, '2': 1.354}, roja: {mas: 1.698, menos: 0.720}, fin: 95};
  const BT = [0, 15, 30, 45, 60, 75, 90], CDF = {co: [0, 0.14, 0.299, 0.474, 0.634, 0.798, 1], am: [0, 0.06, 0.173, 0.351, 0.512, 0.7, 1]};
  const Fr = (k, t) => { t = Math.max(0, Math.min(90, t)); for (let i = 1; i < BT.length; i++) if (t <= BT[i]) return CDF[k][i - 1] + (CDF[k][i] - CDF[k][i - 1]) * (t - BT[i - 1]) / (BT[i] - BT[i - 1]); return 1; };
  const LIMV = {min: [0, 120], gl: [0, 15], gv: [0, 15], hl: [0, 15], hv: [0, 15], co: [0, 40], co1: [0, 40], am: [0, 20], rl: [0, 5], rv: [0, 5]};
  const num = (v) => v != null && v !== '' && Number.isFinite(Number(v));
  function validarV(v) {
    const e = [];
    if (!num(v.min)) e.push(Lg('Falta el minuto.', 'The minute is missing.'));
    for (const [k, [lo, hi]] of Object.entries(LIMV)) if (num(v[k]) && (!Number.isInteger(Number(v[k])) || v[k] < lo || v[k] > hi)) e.push(Lg(`Dato fuera de rango: ${k} = ${v[k]} (de ${lo} a ${hi}, entero).`, `Out of range: ${k} = ${v[k]} (${lo} to ${hi}, whole number).`));
    if (num(v.hl) && num(v.gl) && v.hl > v.gl) e.push(Lg('Los goles del local al entretiempo no pueden ser más que los de ahora.', 'Home half-time goals cannot exceed current goals.'));
    if (num(v.hv) && num(v.gv) && v.hv > v.gv) e.push(Lg('Los goles del visitante al entretiempo no pueden ser más que los de ahora.', 'Away half-time goals cannot exceed current goals.'));
    if (num(v.co1) && num(v.co) && v.co1 > v.co) e.push(Lg('Los córners del 1.er tiempo no pueden ser más que los de ahora.', '1st-half corners cannot exceed current corners.'));
    return e;
  }
  /* goles que faltan entre t0 y t1 (incrementos del local y del visitante), con la diferencia inicial d0: cadena 2D, rápida */
  const CAD = new Map();
  function tramoGoles(a, b, t0, t1, d0, rl, rv) {
    const key = [a, b, t0, t1, d0, rl, rv].join('|'); if (CAD.has(key)) return CAD.get(key);
    const rj = (o, q) => (q > o ? VP.roja.mas : o > q ? VP.roja.menos : 1);
    let D = new Map([['0,0', 1]]);
    for (let m = t0; m < t1 - 1e-9;) {
      const dt = Math.min(1, t1 - m), tr = VP.tramo[Math.min(5, Math.floor(m / 15))], Q = new Map();
      for (const [k, pr] of D) {
        if (pr < 1e-13) continue;
        const [x, y] = k.split(',').map(Number), d = Math.max(-2, Math.min(2, d0 + x - y));
        const lh = a * tr * VP.estado[d] * rj(rl, rv) * dt, la = b * tr * VP.estado[-d] * rj(rv, rl) * dt, tot = lh + la, pg = 1 - Math.exp(-tot);
        const add = (kk, q) => Q.set(kk, (Q.get(kk) || 0) + pr * q);
        if (x < 12) add((x + 1) + ',' + y, pg * lh / tot); else add(k, pg * lh / tot);
        if (y < 12) add(x + ',' + (y + 1), pg * la / tot); else add(k, pg * la / tot);
        add(k, 1 - pg);
      }
      D = Q; m += dt;
    }
    const out = [...D].map(([k, pr]) => [...k.split(',').map(Number), pr]); CAD.set(key, out); return out;
  }
  /* reparto final por tiempo (h1, a1, h2, a2) desde el estado cargado */
  function cadena(p, v) {
    const e = esper(p); if (!e) return null;
    const t = Math.min(VP.fin, Number(v.min)), gl = Number(v.gl) || 0, gv = Number(v.gv) || 0, ht = t >= 45, rl = Number(v.rl) || 0, rv = Number(v.rv) || 0;
    const a = e.eh / 90, b = e.ea / 90, conHT = !ht || (num(v.hl) && num(v.hv)), F = [];
    if (!ht) {
      for (const [x1, y1, p1] of tramoGoles(a, b, t, 45, gl - gv, rl, rv)) {
        const h1 = gl + x1, a1 = gv + y1;
        for (const [x2, y2, p2] of tramoGoles(a, b, 45, VP.fin, h1 - a1, rl, rv)) F.push([h1, a1, x2, y2, p1 * p2]);
      }
    } else {
      const hl = conHT ? Number(v.hl) : 0, hv = conHT ? Number(v.hv) : 0;
      for (const [x2, y2, p2] of tramoGoles(a, b, t, VP.fin, gl - gv, rl, rv)) F.push([hl, hv, gl - hl + x2, gv - hv + y2, p2]);
    }
    return {F, conHT};
  }
  function pGolVivo(p, k, g, v) {
    g = normG(g); if (k < 0 && !g) return 1;
    const C = cadena(p, v); if (!C) return null;
    if (usaTiempos(g) && !C.conHT) return null;   // falta el marcador del entretiempo
    const R0 = RS(k); let s0 = 0;
    for (const [h1, a1, h2, a2, pr] of C.F) { const hh = h1 + h2, aa = a1 + a2, r = hh > aa ? 0 : hh === aa ? 1 : 2; if (R0.includes(r) && okG(g, {h1, a1, h2, a2})) s0 += pr; }
    return s0;
  }
  const binP = (n, pp) => { const o = [Math.pow(1 - pp, n)]; for (let j = 1; j <= n; j++) o.push(o[j - 1] * ((n - j + 1) / j) * (pp / Math.max(1e-12, 1 - pp))); return o; };
  function pCCvivo(p, tipo, c, c1, v) {
    if (!c && !c1) return 1;
    const P = PCC(); if (!P) return null;
    const obs = tipo === 'co' ? v.co : v.am; if (!num(obs)) return null;   // sin el dato de lo que va, no se inventa
    const mu = tipo === 'co' ? (P.co[p.c] ?? P.coG) : (P.am[p.c] ?? P.amG), r = tipo === 'co' ? P.coR : P.amR, t = Number(v.min), e = Fr(tipo, t <= 45 ? t : 45 + (t - 45) * 0.9), o = Number(obs);   // el 2.º tiempo dura ~50' con el descuento
    const th = mu / r, sh = r + o, mrem = e >= 1 ? 0 : (sh * th * (1 - e)) / (1 + e * th), D = mrem > 0 ? nb(mrem, sh, 50) : [1];
    if (tipo !== 'co' || !c1) return D.reduce((s0, x, n) => s0 + (okCC(c, o + n) ? x : 0), 0);
    if (t >= 45) { if (!num(v.co1)) return null; const ok1 = okCC(c1, Number(v.co1)); if (!c) return ok1 ? 1 : 0; return ok1 ? D.reduce((s0, x, n) => s0 + (okCC(c, o + n) ? x : 0), 0) : 0; }
    const p1 = e >= Fr('co', 45) ? 0 : (Fr('co', 45) - e) / (1 - e);
    return D.reduce((s0, x, n) => { if (!okCC(c, o + n)) return s0; const B = binP(n, p1); return s0 + x * B.reduce((a2, y, j) => a2 + (okCC(c1, o + j) ? y : 0), 0); }, 0);
  }
  function pElecVivo(p, k, g, co, am, c1, v) {
    if (!v || validarV(v).length) return null;
    const a = pGolVivo(p, k, g, v), b = pCCvivo(p, 'co', co, c1, v), c = am ? pCCvivo(p, 'am', am, '', v) : 1;
    return a == null || b == null || c == null ? null : Math.max(0, Math.min(1, a * b * c));
  }
  const opcGol = (p, k, sel, xco, xam) => `<option value="" ${!sel ? 'selected' : ''}>${esc(etq(''))}</option>` + GRUPOS().map(([gt, G]) => `<optgroup label="${esc(gt)}">${G.map((g) => { const q = pElec(p, -1, g); return `<option value="${g}" ${normG(sel) === g ? 'selected' : ''}>${esc(etq(g))}${q != null ? ` · ${pcT(q)}` : ''}</option>`; }).join('')}</optgroup>`).join('');
  const solo = (p, tipo, c) => (tipo === 'co' ? pCorner(p, c, '') : tipo === 'c1' ? pCorner(p, '', c) : pElec(p, -1, '', '', c));
  const opcCC = (p, tipo, x) => `<option value="">${tipo === 'am' ? Lg('Sin condición de tarjetas', 'No cards condition') : Lg('Sin condición de córners', 'No corners condition')}</option>` + CC[tipo].map((c) => { const q = solo(p, tipo, c); return `<option value="${c}" ${x[tipo] === c ? 'selected' : ''}>${esc(etqCC(tipo, c))}${q != null ? ` · ${pcT(q)}` : ''}</option>`; }).join('');
  /* evidencia histórica: en los últimos 5, 10, 20 y 50 partidos de cada equipo, cuántas veces se cumplió lo elegido,
     mirado desde el lugar que ocupa en este partido (el local como local, el visitante como visitante) */
  function evid(x, p) {
    const g = normG(x.g), k = x.k == null ? -1 : x.k; if (!p || (!g && k < 0)) return x.co || x.am || x.c1 ? `<p class="nota">${Lg('Historial: s/d para córners y tarjetas por equipo.', 'History: n/a for per-team corners and cards.')}</p>` : '';
    const fila = (tid, rol) => {
      const U = AD.CP.ultimosDe ? AD.CP.ultimosDe(Number(tid), p.f, 100) : [];
      const ok = (q) => {
        const ht = q.hl != null && q.hv != null; if (usaTiempos(g) && !ht) return null;
        const yo = q.l === Number(tid), gf = yo ? q.gl : q.gv, gc = yo ? q.gv : q.gl, f1 = ht ? (yo ? q.hl : q.hv) : 0, c1 = ht ? (yo ? q.hv : q.hl) : 0;
        const c = rol === 'L' ? {h1: f1, a1: c1, h2: gf - f1, a2: gc - c1} : {h1: c1, a1: f1, h2: gc - c1, a2: gf - f1};
        const hh = c.h1 + c.h2, aa = c.a1 + c.a2, r = hh > aa ? 0 : hh === aa ? 1 : 2;
        return (k < 0 || RS(k).includes(r)) && okG(g, c);
      };
      const R = U.map(ok);
      return [5, 10, 20, 50, 100].map((n) => { const V = R.slice(0, n).filter((v) => v != null); return V.length >= Math.min(n, 5) ? [V.filter(Boolean).length, V.length] : null; });
    };
    const FL = fila(x.l, 'L'), FV = fila(x.v, 'V'), nm = eq(x.t);
    const celda = (c) => (c ? `<td><b>${c[0]}/${c[1]}</b><small>${pcT(c[0] / c[1])}</small></td>` : `<td class="nd">${Lg('s/d', 'n/a')}</td>`);
    return `<div class="bj-ev"><p class="bj-evt">${Lg('¿Cuántas veces se cumplió?', 'How often did it happen?')}${x.co || x.am || x.c1 ? ` <small>(${Lg('solo resultado y goles: córners y tarjetas sin historial por equipo', 'result and goals only: no per-team corners/cards history')})</small>` : ''} <small>${Lg('mirado desde el lugar de cada equipo en este partido', 'from each team\'s side in this match')}</small></p>
      <div class="tabla-scroll"><table class="bj-evtab"><thead><tr><th></th><th>${Lg('Últ. 5', 'Last 5')}</th><th>10</th><th>20</th><th>50</th><th>100</th></tr></thead><tbody>
      <tr><th>${crest(x.l)}${esc(nm[0] || '')}</th>${FL.map(celda).join('')}</tr><tr><th>${crest(x.v)}${esc(nm[1] || '')}</th>${FV.map(celda).join('')}</tr>
      <tr class="bj-evm"><th>${Lg('Modelo AD', 'AD model')}</th><td colspan="5"><b>${pcT(x.p)}</b></td></tr></tbody></table></div>
      ${(() => { const c = FL[0]; if (!c || !AD.prob) return ''; const M = AD.prob.muestra(c[0], c[1]); return `<p class="bj-chica">${Lg(`<b>Ojo con la muestra chica:</b> ${c[0]} de ${c[1]} en los últimos ${c[1]} es compatible con una frecuencia real entre ${pcT(M.ic[0])} y ${pcT(M.ic[1])} (intervalo del 95 %). Cuantos más partidos, más confiable; y el próximo rival cambia el contexto.`, `<b>Small sample warning:</b> ${c[0]} of ${c[1]} in the last ${c[1]} is compatible with a true rate between ${pcT(M.ic[0])} and ${pcT(M.ic[1])} (95% interval). More matches mean more reliable; and the next opponent changes the context.`)}</p>`; })()}
      <p class="nota">${Lg('Lo histórico es lo que pasó; el modelo estima este partido con la fuerza de ambos rivales. s/d = sin datos suficientes (por ejemplo, sin resultado del entretiempo).', 'History is what happened; the model estimates this match using both sides\' strength. n/a = not enough data (e.g. no half-time score).')}</p></div>`;
  }
  const nomG = (g) => etq(normG(g));
  const resto = (x) => !!(x.g || x.co || x.c1 || x.am);
  /* ejemplo de FAVIO (8-dic): Barça-City con 4 selecciones (cuota 4,20) y Villa-PSG con 2 (2,72) */
  const EJEMPLO = [{id: 575415, k: 0, co: 'o:8.5', c1: 'o:3.5', am: 'o:2.5', casa: 4.2}, {id: 575416, k: 2, co: 'u:10.5', casa: 2.72}];
  const nomE = (id) => (S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || '?';
  function cargarEjemplo() {
    const L = []; for (const e of EJEMPLO) { const p = partido(e.id); if (!p || !p.m) continue; L.push({...e, id: String(e.id), p: 1, t: `${nomE(p.l)} - ${nomE(p.v)}`, l: String(p.l), v: String(p.v), c: String(p.c), g: ''}); }
    if (!L.length) { alert(Lg('El ejemplo ya no está disponible: esos partidos no están en los datos.', 'The example is no longer available.')); return; }
    if (lee().length && !confirm(Lg('Esto reemplaza tu jugada actual por el ejemplo. ¿Seguir?', 'This replaces your current picks with the example. Continue?'))) return;
    pon(recalc(L)); if (!/^#jugada/.test(location.hash)) location.hash = 'jugada'; else AD.rerender(); barra(); pulso();
  }
  const btnEj = () => `<button type="button" class="btn bj-ej" data-bjej="1">${Lg('Cargar ejemplo: Barça-City + Villa-PSG', 'Load example: Barça-City + Villa-PSG')}</button>`;
  const recalc = (L) => { let cambio = false; for (const x of L) { const k = x.k == null ? -1 : x.k, q = pElec(partido(x.id), k, x.g || '', x.co, x.am, x.c1); if (q != null && Math.abs(q - x.p) > 1e-9) { x.p = q; cambio = true; } if (x.vivo) { const pv = pElecVivo(partido(x.id), k, x.g || '', x.co, x.am, x.c1, x.vivo); if (pv !== x.pv) { x.pv = pv; cambio = true; } } else if (x.pv != null) { delete x.pv; cambio = true; } } if (cambio) pon(L); return L; };
  /* al menos k aciertos de n partidos independientes (vista de sistema) */
  const alMenos = (P) => (AD.prob ? AD.prob.alMenos(P) : alMenos0(P));
  const alMenos0 = (P) => { let d = [1]; for (const p of P) { const n = new Array(d.length + 1).fill(0); d.forEach((v, i) => { n[i] += v * (1 - p); n[i + 1] += v * p; }); d = n; } const o = []; let acc = 0; for (let k = d.length - 1; k >= 0; k--) { acc += d[k]; o[k] = acc; } return o; };
  /* cómo viene cada equipo: últimos 5 */
  function forma(tid, hasta) {
    const U = AD.CP.ultimosDe ? AD.CP.ultimosDe(Number(tid), hasta || new Date().toISOString(), 5) : [];
    if (!U.length) return '';
    return `<span class="bj-fm">${U.map((q) => { const gl = q.l === Number(tid) ? q.gl : q.gv, gc = q.l === Number(tid) ? q.gv : q.gl, r = gl > gc ? 'G' : gl === gc ? 'E' : 'P'; return `<i class="f${r}" title="${gl}-${gc}">${en() ? {G: 'W', E: 'D', P: 'L'}[r] : r}</i>`; }).join('')}</span>`;
  }

  AD.jugada = {
    eleccion(id) { const x = lee().find((q) => String(q.id) === String(id)); return x ? x.k : -1; },
    leer: lee, total, pElec, pElecVivo, validarV, alMenos, okG
  };

  /* ---------- barra fija: siempre visible con selecciones, link directo a #jugada ---------- */
  function barra() {
    let b = document.getElementById('barraJug');
    if (!b) { b = document.createElement('div'); b.id = 'barraJug'; b.className = 'barra-sel bj'; b.setAttribute('role', 'region'); document.body.appendChild(b); }
    const L = recalc(lee()), sel = document.getElementById('barraSel');
    const ocultar = !L.length || (sel && !sel.hidden) || /^#(banca|admin|jugada)/.test(location.hash);
    b.hidden = ocultar; document.body.classList.toggle('con-jugada', !ocultar);
    if (ocultar) return;
    b.setAttribute('aria-label', Lg('Mi jugada', 'My picks'));
    /* sobre la barra de accesos de abajo, que en iPhone es más alta por la zona segura */
    const tb = document.getElementById('tabbar'), hTb = tb && getComputedStyle(tb).display !== 'none' ? Math.round(tb.getBoundingClientRect().height) : 0;
    b.style.bottom = hTb + 'px'; document.documentElement.style.setProperty('--bj-alto', (hTb + 74) + 'px');
    const T = total(L);
    b.innerHTML = `<a class="bj-ir" href="#jugada"><span class="bj-tx"><span class="bj-n1"><b>${Lg('Mi jugada', 'My picks')}</b> · ${L.length} ${L.length === 1 ? Lg('partido', 'match') : Lg('partidos', 'matches')}</span>
      <span class="bj-n2">${Lg('Todo junto', 'All together')} <b>${pcT(T)}</b></span></span>
      <span class="btn pri bj-ver">${Lg('Ver mi jugada', 'See my picks')} →</span></a>`;
  }
  const pulso = () => { const b = document.getElementById('barraJug'); if (!b || b.hidden) return; b.classList.remove('bj-pulso'); void b.offsetWidth; b.classList.add('bj-pulso'); };

  /* ---------- gráfico: cómo baja la probabilidad con cada selección ---------- */
  function escalera(L) {
    const W = 520, H = 190, x0 = 34, x1 = W - 14, y0 = 18, y1 = H - 34, n = L.length;
    const P = [1]; L.forEach((x) => P.push(P[P.length - 1] * pe(x)));
    const X = (i) => x0 + ((x1 - x0) * i) / Math.max(1, n), Y = (v) => y1 - (y1 - y0) * v;
    const an = (i) => (i === 0 ? 'start' : i === n ? 'end' : 'middle');
    let s = '';
    [0, 0.25, 0.5, 0.75, 1].forEach((g) => { s += `<line x1="${x0}" x2="${x1}" y1="${Y(g)}" y2="${Y(g)}" stroke="#1d3050" stroke-dasharray="3 4"/><text x="${x0 - 6}" y="${Y(g) + 4}" font-size="10" fill="#7f93b5" text-anchor="end">${100 * g}</text>`; });
    const pts = P.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
    s += `<polygon points="${x0},${y1} ${pts} ${X(n)},${y1}" fill="url(#bjGr)"/><polyline points="${pts}" fill="none" stroke="#00E5FF" stroke-width="2.5" class="pl-glow"/>`;
    P.forEach((v, i) => { s += `<circle cx="${X(i)}" cy="${Y(v)}" r="4.5" fill="#0a1426" stroke="#00E5FF" stroke-width="2"/><text x="${X(i)}" y="${Y(v) - 9}" font-size="12" fill="#e6f7ff" text-anchor="${an(i)}">${pcT(v)}</text><text x="${X(i)}" y="${H - 12}" font-size="11" fill="#8aa0c2" text-anchor="${an(i)}">${i === 0 ? Lg('inicio', 'start') : Lg('partido ', 'match ') + i}</text>`; });
    return `<svg class="bj-esc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Cómo baja la probabilidad con cada selección', 'How the probability drops with each pick')}"><defs><linearGradient id="bjGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00e5ff" stop-opacity=".28"/><stop offset="1" stop-color="#00e5ff" stop-opacity="0"/></linearGradient></defs>${s}</svg>`;
  }

  /* medidor semicircular (referencia de FAVIO): probabilidad conjunta y cuota justa */
  function anillo(v, cuota) {
    const r = 80, cx = 100, cy = 98, L = Math.PI * r, f = Math.max(0.004, Math.min(1, v));
    const arc = `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`;
    return `<svg class="bj-ring" viewBox="0 0 200 122" aria-hidden="true"><defs><linearGradient id="bjGa" x1="0" x2="1"><stop offset="0" stop-color="#1d6fff"/><stop offset="1" stop-color="#00E5FF"/></linearGradient></defs>
      <path d="${arc}" fill="none" stroke="#14243f" stroke-width="16" stroke-linecap="round"/><path d="${arc}" fill="none" stroke="url(#bjGa)" stroke-width="16" stroke-linecap="${f < 0.06 ? 'butt' : 'round'}" stroke-dasharray="${(L * f).toFixed(1)} ${L.toFixed(1)}" class="pl-glow"/>
      <text x="${cx}" y="${cy - 18}" text-anchor="middle" font-size="30" font-weight="700" fill="#fff">${pcT(v)}</text><text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="12" fill="#9fb0cc">${Lg('cuota justa', 'fair odds')} ${cuo(cuota)}</text>
      <text x="${cx - r}" y="${cy + 20}" text-anchor="middle" font-size="10" fill="#7f93b5">0%</text><text x="${cx + r}" y="${cy + 20}" text-anchor="middle" font-size="10" fill="#7f93b5">100%</text></svg>`;
  }

  /* ---------- selecciones dentro de un partido: cada una sola y cómo baja al juntarlas ---------- */
  const TACHO = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function sels(x, p) {
    const [l, v] = eq(x.t), o = [];
    if (x.k >= 0) o.push({campo: 'k', txt: nomK(x.k, l, v), p: pElec(p, x.k, '')});
    if (x.g) o.push({campo: 'g', txt: nomG(x.g), p: pElec(p, -1, x.g)});
    if (x.co) o.push({campo: 'co', txt: etqCC('co', x.co), p: pCorner(p, x.co, '')});
    if (x.c1) o.push({campo: 'c1', txt: etqCC('c1', x.c1), p: pCorner(p, '', x.c1)});
    if (x.am) o.push({campo: 'am', txt: etqCC('am', x.am), p: pElec(p, -1, '', '', x.am)});
    /* acumulado real (con la relación entre selecciones del mismo partido) */
    const c = {k: -1, g: '', co: '', am: '', c1: ''};
    o.forEach((q) => { c[q.campo] = x[q.campo]; q.acum = pElec(p, c.k, c.g, c.co, c.am, c.c1); });
    if (x.vivo) {
      const V = x.vivo, solo1 = {k: ['k', -1], g: ['g', ''], co: ['co', ''], c1: ['c1', ''], am: ['am', '']}, cv = {k: -1, g: '', co: '', am: '', c1: ''};
      o.forEach((q) => { const z = {k: -1, g: '', co: '', am: '', c1: ''}; z[q.campo] = x[q.campo]; q.pv = pElecVivo(p, z.k, z.g, z.co, z.am, z.c1, V); cv[q.campo] = x[q.campo]; q.acumV = pElecVivo(p, cv.k, cv.g, cv.co, cv.am, cv.c1, V); });
      void solo1;
    }
    return o;
  }
  function desglose(x, p, i) {
    const S0 = sels(x, p); if (!S0.length || S0.some((q) => q.p == null || q.acum == null)) return '';
    const filas = S0.map((q) => `<li class="bj-sel"><span><i class="bj-lv bj-A">A</i> ${esc(q.txt)}</span><b class="bj-vA">${pcT(q.p)}</b><button type="button" class="bj-tr" data-bjq="${i}:${q.campo}" aria-label="${Lg('Quitar', 'Remove')}: ${esc(q.txt)}" title="${Lg('Quitar', 'Remove')}">${TACHO}</button></li>`).join('');
    let h = `<div class="bj-sels"><p class="bj-sub">${Lg('Tus selecciones en este partido · cada una por separado', 'Your picks in this match · each one alone')}</p><ul>${filas}</ul>`;
    if (S0.length > 1) {
      const ind = S0.reduce((a, q) => a * q.p, 1), fin = S0[S0.length - 1].acum;
      h += `<p class="bj-sub">${Lg('Cómo baja al juntarlas', 'How it drops when combined')}</p><div class="rg-bar bj-esc-p">${S0.map((q, j) => `<div><span>${j ? '+ ' + esc(minus(q.txt)) : esc(q.txt)}</span><i><b class="rg-c" style="width:${100 * q.acum}%"></b></i><em>${pcT(q.acum)}${j ? ` <small>−${nf(100 * (S0[j - 1].acum - q.acum), 1)}</small>` : ''}</em></div>`).join('')}</div>
        <p class="bj-dob">${Lg(`<b>Todo junto en este partido: ${pcT(fin)}</b> (cuota justa ${cuo(1 / fin)}). Si las multiplicaras como si no tuvieran nada que ver daría ${pcT(ind)}${Math.abs(fin - ind) >= 0.005 ? `: el modelo da ${nf(Math.abs(100 * (fin - ind)), 1)} puntos ${fin > ind ? 'más' : 'menos'} porque dentro de un mismo partido las cosas se relacionan` : ''}.`, `<b>All together in this match: ${pcT(fin)}</b> (fair odds ${cuo(1 / fin)}). Multiplying them as if unrelated would give ${pcT(ind)}${Math.abs(fin - ind) >= 0.005 ? `: the model gives ${nf(Math.abs(100 * (fin - ind)), 1)} points ${fin > ind ? 'more' : 'less'} because things within one match are related` : ''}.`)}</p>
        ${x.co && x.c1 ? `<p class="nota">${Lg('Los córners del partido y los del 1.er tiempo van de la mano: si hay muchos en el primero, es más fácil pasar el total. En 1.940 partidos medidos, "más de 8,5 y más de 3,5 en el 1.er tiempo" pasó el 54,8 % de las veces; el modelo da 54,6 % y multiplicarlas daría 43,6 %. El reparto por tiempo (47 % en el primero) es un promedio, no de cada equipo.', 'Match corners and 1st-half corners go together: many in the first half make the total easier. In 1,940 measured matches, "over 8.5 and over 3.5 in the 1st half" happened 54.8% of the time; the model gives 54.6% and multiplying would give 43.6%. The half split (47% in the first) is an average, not per team.')}</p>` : ''}`;
    }
    return h + '</div>';
  }

  /* ---------- los tres niveles, cada uno con su rótulo y color: A cada selección sola, B cada partido unificado, C total ---------- */
  const vv = (x) => (x == null ? `<span class="bj-sd">${Lg('s/d: falta un dato', 'n/a: data missing')}</span>` : pc1(x));
  const chipV = (x) => (x.vivo && num(x.vivo.min) ? ` <span class="bj-chv">${Lg('EN VIVO', 'LIVE')} ${x.vivo.min}' · ${num(x.vivo.gl) ? x.vivo.gl : 0}-${num(x.vivo.gv) ? x.vivo.gv : 0}</span>` : '');
  const pc1 = (x) => (x > 0 && x < 0.001 ? '<0,1%' : nf(100 * x, 1) + '%');
  const imp = (c) => (c > 1 ? `<span class="bj-nc">${Lg('cuota', 'odds')} ${nf(c, 2)} → ${pc1(1 / c)}</span>` : `<span class="bj-nc nd">${Lg('cuota: cargala abajo', 'odds: enter below')}</span>`);
  function niveles(L) {
    const T = total(L), conCasa = L.every((x) => x.casa > 1), casaT = conCasa ? L.reduce((s0, x) => s0 * x.casa, 1) : 0;
    const bloques = L.map((x, i) => { const p = partido(x.id), S0 = p ? sels(x, p) : [];
      return `<div class="bj-nb"><p class="bj-nt"><span class="bj-num">${i + 1}</span>${esc(x.t)}${chipV(x)}</p>
        ${S0.map((q) => `<div class="bj-nr"><span class="bj-lv bj-A">A</span><span class="bj-nm">${esc(q.txt)}</span><b class="bj-vA">${x.vivo ? vv(q.pv) : q.p != null ? pc1(q.p) : 's/d'}</b>${x.vivo ? `<span class="bj-nc bj-ant">${Lg('antes', 'before')} ${pc1(q.p)}</span>` : '<span class="bj-nc"></span>'}</div>`).join('')}
        <div class="bj-nr bj-nrB"><span class="bj-lv bj-B">B</span><span class="bj-nm">${S0.length > 1 ? Lg(`Las ${S0.length} juntas en este partido`, `All ${S0.length} together in this match`) : Lg('Este partido', 'This match')}</span><b class="bj-vB">${x.vivo ? vv(x.pv) : pc1(x.p)}</b>${imp(x.casa)}${x.vivo ? `<span class="bj-nc bj-ant">${Lg('antes del partido', 'before kick-off')} ${pc1(x.p)}</span>` : ''}</div></div>`; }).join('');
    return `<section class="pan bj-niv"><h3>${Lg('Tus probabilidades, nivel por nivel', 'Your probabilities, level by level')}</h3>
      <p class="bj-ley"><span><i class="bj-lv bj-A">A</i>${Lg('cada selección sola', 'each pick alone')}</span><span><i class="bj-lv bj-B">B</i>${Lg('el partido, todo junto', 'the match, all together')}</span><span><i class="bj-lv bj-C">C</i>${Lg('toda tu jugada', 'your whole combination')}</span><span><i class="bj-lv bj-H">%</i>${Lg('lo que supone la cuota de la casa', 'what the bookmaker odds imply')}</span></p>
      ${bloques}
      <div class="bj-nr bj-nrC"><span class="bj-lv bj-C">C</span><span class="bj-nm">${L.length > 1 ? Lg(`Los ${L.length} partidos juntos`, `All ${L.length} matches together`) : Lg('Tu jugada', 'Your combination')}</span><b class="bj-vC">${pc1(T)}</b>${conCasa ? imp(casaT) : `<span class="bj-nc nd">${Lg('faltan cuotas', 'odds missing')}</span>`}${L.some((x) => x.vivo) ? `<span class="bj-nc bj-ant">${Lg('antes de los partidos', 'before kick-off')} ${pc1(L.reduce((s0, x) => s0 * x.p, 1))}</span>` : ''}</div>
      <p class="nota">${Lg('A nunca es menor que B, y B nunca es menor que C: cada cosa que sumás tiene que cumplirse también. Si el % del modelo es mayor que el de la cuota, el modelo lo ve más probable que el precio; no es una recomendación.', 'A is never below B, and B is never below C: everything you add must also happen. If the model % is above the odds %, the model sees it as likelier than the price; not a recommendation.')}</p></section>`;
  }

  /* carga en vivo, a mano: minuto, marcador y lo que va del partido */
  function formVivo(x, i) {
    const v = x.vivo || {}, err = x.vivo ? validarV(v) : [], t = Number(v.min), S0 = sels(x, partido(x.id));
    const campo = (k, et, ph, ok = true) => (ok ? `<label><span>${et}</span><input type="number" inputmode="numeric" min="${LIMV[k][0]}" max="${LIMV[k][1]}" step="1" value="${num(v[k]) ? v[k] : ''}" data-bjv="${i}:${k}" placeholder="${ph}"></label>` : '');
    const usaHT = usaTiempos(x.g), falta = [];
    if (x.vivo && !err.length) {
      if (t >= 45 && usaHT && !(num(v.hl) && num(v.hv))) falta.push(Lg('el marcador del entretiempo', 'the half-time score'));
      if ((x.co || x.c1) && !num(v.co)) falta.push(Lg('los córners que van', 'corners so far'));
      if (x.c1 && t >= 45 && !num(v.co1)) falta.push(Lg('los córners del 1.er tiempo', '1st-half corners'));
      if (x.am && !num(v.am)) falta.push(Lg('las amarillas que van', 'yellows so far'));
    }
    return `<details class="bj-vivo"${x.vivo ? ' open' : ''}><summary>${x.vivo ? `<span class="bj-chv">${Lg('EN VIVO', 'LIVE')}</span> ` : ''}${Lg('En vivo: cargá cómo va el partido', 'Live: enter how the match is going')}</summary>
      <p class="nota">${Lg('Escribí el minuto y el marcador. Si elegiste córners o tarjetas, también lo que va. Al salir de cada casilla se recalcula todo (A, B y C).', 'Type the minute and the score. If you picked corners or cards, also how many so far. Everything (A, B and C) updates when you leave each box.')}</p>
      <div class="bj-vg">${campo('min', Lg('Minuto', 'Minute'), '60')}${campo('gl', Lg('Goles local', 'Home goals'), '0')}${campo('gv', Lg('Goles visitante', 'Away goals'), '0')}
        ${campo('hl', Lg('Local al entretiempo', 'Home at half-time'), '—', t >= 45 || usaHT)}${campo('hv', Lg('Visitante al entretiempo', 'Away at half-time'), '—', t >= 45 || usaHT)}
        ${campo('co', Lg('Córners que van', 'Corners so far'), '—', !!(x.co || x.c1))}${campo('co1', Lg('Córners del 1.er tiempo', '1st-half corners'), '—', !!x.c1 && (t >= 45 || !num(v.min)))}
        ${campo('am', Lg('Amarillas que van', 'Yellows so far'), '—', !!x.am)}${campo('rl', Lg('Rojas local', 'Home reds'), '0')}${campo('rv', Lg('Rojas visitante', 'Away reds'), '0')}</div>
      ${err.length ? `<p class="bj-err" role="alert">${err.map(esc).join(' ')}</p>` : ''}${falta.length ? `<p class="bj-err">${Lg('Para calcular falta', 'To calculate, enter')}: ${falta.join(', ')}.</p>` : ''}
      ${x.vivo && !err.length && x.pv != null ? `<p class="bj-dob"><b>${Lg(`Minuto ${t}: este partido pasa de ${pcT(x.p)} (antes del partido) a ${pcT(x.pv)} ahora.`, `Minute ${t}: this match goes from ${pcT(x.p)} (before kick-off) to ${pcT(x.pv)} now.`)}</b> ${S0.filter((q) => q.pv != null && q.pv >= 0.9995).length ? Lg(`Ya se cumplió: ${S0.filter((q) => q.pv != null && q.pv >= 0.9995).map((q) => esc(minus(q.txt))).join(', ')}.`, `Already happened: ${S0.filter((q) => q.pv != null && q.pv >= 0.9995).map((q) => esc(minus(q.txt))).join(', ')}.`) : ''} ${S0.filter((q) => q.pv != null && q.pv <= 0.0005).length ? Lg(`Ya no se puede cumplir: ${S0.filter((q) => q.pv != null && q.pv <= 0.0005).map((q) => esc(minus(q.txt))).join(', ')}.`, `Can no longer happen: ${S0.filter((q) => q.pv != null && q.pv <= 0.0005).map((q) => esc(minus(q.txt))).join(', ')}.`) : ''}</p>` : ''}
      <p class="nota">${Lg('Goles y resultado: modelo AD Live (validado en 1.940 partidos). Córners y amarillas: lo que falta según el minuto y lo que va (a los 45\' y 60\' coincide con la realidad a ±1 punto). En vivo el resultado sale de la cadena de goles, no del modelo combinado de antes del partido, así que al minuto 0 puede diferir unos puntos. La carga es a mano; revisá el minuto y el marcador en una fuente oficial.', 'Goals and result: AD Live model (validated on 1,940 matches). Corners and yellows: what is left given the minute and the count so far (within ±1 point of reality at 45\' and 60\'). Live, the result comes from the goal chain, not the pre-match combined model, so at minute 0 it may differ by a few points. Entry is manual; check minute and score with an official source.')}</p>
      ${x.vivo ? `<button type="button" class="btn" data-bjvq="${i}">${Lg('Quitar datos en vivo', 'Clear live data')}</button>` : ''}</details>`;
  }

  /* ---------- tarjeta de cada partido ---------- */
  function tarjeta(x, i, L) {
    const p = partido(x.id), nm = eq(x.t), m = p && p.m;
    const ops = m && m.p1 != null && !empezo(p) ? [m.p1, m.px, m.p2] : null;
    const antes = L.slice(0, i).reduce((s, q) => s * pe(q), 1), desp = antes * pe(x);
    const casa = x.casa > 1 ? (() => { const pi = 1 / x.casa, dif = x.p - pi; return `<div class="bj-vs"><div><span>${Lg('Precio de la cuota (implícita)', 'Odds price (implied)')}</span><i><b class="bj-vc" style="width:${Math.min(100, 100 * pi)}%"></b></i><em>${pcT(pi)}</em></div><div><span>${Lg('Modelo AD', 'AD model')}</span><i><b class="rg-c" style="width:${100 * x.p}%"></b></i><em>${pcT(x.p)}</em></div></div><p class="bj-cmp">${Lg(`Con la cuota ${cuo(x.casa)} el precio supone ${pcT(pi)}. El modelo estima ${pcT(x.p)}: ${Math.abs(dif) < 0.005 ? 'casi lo mismo' : `${nf(Math.abs(100 * dif), 1)} puntos ${dif > 0 ? 'más' : 'menos'}`}.`, `At odds ${cuo(x.casa)} the price implies ${pcT(pi)}. The model estimates ${pcT(x.p)}: ${Math.abs(dif) < 0.005 ? 'about the same' : `${nf(Math.abs(100 * dif), 1)} points ${dif > 0 ? 'more' : 'less'}`}.`)}</p>`; })() : '';
    const id = esc(String(x.id)), RK = x.k >= 0 ? RS(x.k) : [], tagL = ligaMedida(p) ? Lg('promedio de la liga', 'league average') : Lg('promedio general', 'overall average');
    const sel = (tipo, tit, tag) => `<label class="bj-gol"><span>${tit} <small class="tag">${tag}</small></span><select data-bjcc="${i}:${tipo}">${opcCC(p, tipo, x)}</select></label>`;
    return `<li class="bj-card">
      <div class="bj-cab"><span class="bj-num">${i + 1}</span><a class="bj-pt" href="#partido-${id}"><span>${crest(x.l)}${esc(nm[0] || '')}</span><span>${crest(x.v)}${esc(nm[1] || '')}</span></a><button class="btn cb-x" data-bjdel="${i}" aria-label="${Lg('Quitar partido', 'Remove match')}">×</button></div>
      ${p ? `<div class="bj-forma"><span>${crest(x.l)}${forma(x.l, p.f)}</span><span>${crest(x.v)}${forma(x.v, p.f)}</span><small>${Lg('últimos 5 (G gana, E empata, P pierde; el más reciente primero)', 'last 5 (W/D/L, most recent first)')}</small></div>` : ''}
      ${p && empezo(p) ? `<p class="nota">${Lg('El partido ya empezó: se muestra el cálculo de antes del partido y no se puede cambiar.', 'The match has started: the pre-match calculation is shown and cannot be changed.')}</p>` : ''}
      <p class="bj-elige"><span class="bj-lv bj-B">B</span> ${Lg('Todo junto en este partido', 'All together in this match')}: <span class="bj-pp bj-vB">${x.vivo && x.pv != null ? val(x.pv) : val(x.p)}</span>${x.vivo && x.pv != null ? ` <small class="bj-ant">${Lg('antes', 'before')} ${pcT(x.p)}</small>` : ''}${chipV(x)}</p>
      ${desglose(x, p, i)}
      ${p ? formVivo(x, i) : ''}
      <label class="bj-casa"><span>${Lg('Cuota de la casa para este partido (escribila)', 'Bookmaker odds for this match (type it)')}</span><input type="number" min="1.01" step="0.01" inputmode="decimal" value="${x.casa > 1 ? x.casa : ''}" data-bjcasa="${i}" placeholder="4,20"></label>${casa}
      ${ops ? `<p class="bj-sub">${Lg('Resultado: tocá uno o dos (1 y X = local gana o empata). Tocá de nuevo para sacarlo.', 'Result: tap one or two (1 and X = home win or draw). Tap again to remove it.')}</p>
      <div class="bj-ops" role="group" aria-label="${Lg('Resultado', 'Result')}">${ops.map((v, k) => `<button type="button" class="bj-op${RK.includes(k) ? ' sel' : ''}" data-bjk="${i}:${k}" aria-pressed="${RK.includes(k)}"><i>${OPC[k]}</i><b>${val(v)}</b><small>${k === 0 ? esc(nm[0] || '') : k === 1 ? Lg('empate', 'draw') : esc(nm[1] || '')}</small></button>`).join('')}</div>
      ${x.k >= 3 ? (() => { const R = RS(x.k), solo1 = Math.max(...R.map((r) => ops[r])), dob = pElec(p, x.k, ''); return `<p class="bj-dob">${Lg(`<b>${OPC2[x.k]}: ${esc(nomK(x.k, nm[0], nm[1]))}.</b> Cubrir dos resultados sube la chance de ${pcT(solo1)} (el más probable solo) a <b>${pcT(dob)}</b>, y la cuota justa baja de ${cuo(1 / solo1)} a <b>${cuo(1 / dob)}</b>: más chance, menos pago.`, `<b>${OPC2[x.k]}: ${esc(nomK(x.k, nm[0], nm[1]))}.</b> Covering two results raises the chance from ${pcT(solo1)} (the likeliest alone) to <b>${pcT(dob)}</b>, and fair odds drop from ${cuo(1 / solo1)} to <b>${cuo(1 / dob)}</b>: more chance, less payout.`)}</p>`; })() : x.k >= 0 ? `<p class="nota">${Lg(`Si tocás también otro resultado, la chance sube (por ejemplo ${OPC2[x.k === 2 ? 5 : 3]}: ${pcT(pElec(p, x.k === 2 ? 5 : 3, ''))}) y la cuota justa baja.`, `If you also tap another result, the chance rises (e.g. ${OPC2[x.k === 2 ? 5 : 3]}: ${pcT(pElec(p, x.k === 2 ? 5 : 3, ''))}) and fair odds drop.`)}</p>` : ''}
      <p class="bj-sub">${Lg('Sumá más selecciones de este partido. El % de cada opción es por separado; arriba ves cuánto queda al juntarlas.', 'Add more picks from this match. Each option shows its own %; above you see what is left when combined.')}</p>
      ${esper(p) ? `<label class="bj-gol"><span>${Lg('Goles', 'Goals')}</span><select data-bjgol="${i}">${opcGol(p, -1, x.g)}</select></label>` : ''}
      ${PCC() ? `<div class="bj-cc">${sel('co', Lg('Córners del partido', 'Match corners'), tagL)}${sel('c1', Lg('Córners del 1.er tiempo', '1st-half corners'), Lg('estimado', 'estimated'))}${sel('am', Lg('Tarjetas amarillas', 'Yellow cards'), tagL)}</div>
        <p class="nota">${Lg('Córners y tarjetas usan el promedio de la liga (medido en 1.940 partidos); todavía no distinguen equipos porque no hay datos por equipo con permiso de uso. Los córners del 1.er tiempo salen del total (47 % cae en el primero). Las casas suelen contar todas las tarjetas; acá son las amarillas.', 'Corners and cards use the league average (measured on 1,940 matches); they do not yet distinguish teams because there is no licensed per-team data. 1st-half corners come from the total (47% fall in the first half). Bookmakers usually count all cards; here they are yellows.')}</p>` : ''}` : ''}
      <p class="bj-lee">${Lg(`De cada 100 partidos como este, el modelo espera que pase todo lo elegido en unos ${Math.round(100 * x.p)}.`, `Out of 100 matches like this, the model expects everything picked in about ${Math.round(100 * x.p)}.`)}${i ? ' ' + Lg(`Al sumarlo, el total de tu jugada pasa de ${pcT(antes)} a ${pcT(desp)}.`, `Adding it, your total goes from ${pcT(antes)} to ${pcT(desp)}.`) : ''}</p>
      ${evid(x, p)}
      <div class="bj-links"><a href="#partido-${id}">${Lg('Análisis del partido', 'Match analysis')} →</a><a href="#partido-${id}" data-bjcomb1="1">${Lg('Goles, córners y tarjetas', 'Goals, corners and cards')} →</a></div></li>`;
  }

  function guia(paso) {
    const P = [[Lg('Elegí', 'Pick'), Lg('Tocá 1, X o 2 en los partidos que te interesan.', 'Tap 1, X or 2 on the matches you care about.')], [Lg('Entendé', 'Understand'), Lg('Mirá cuánto baja la chance con cada partido que sumás.', 'See how the chance drops with each match you add.')], [Lg('Profundizá', 'Go deeper'), Lg('Abrí cada partido, compará con la cuota que viste o registralo.', 'Open each match, compare with the odds you saw or record it.')]];
    return `<ol class="bj-guia">${P.map(([t, d], i) => `<li class="${i < paso ? 'hecho' : i === paso ? 'act' : ''}"><span>${i < paso ? '✓' : i + 1}</span><div><b>${t}</b><small>${d}</small></div></li>`).join('')}</ol>`;
  }

  V.jugada = () => {
    const L = recalc(lee());
    const cab = `<nav class="migas"><a href="#partidos">${Lg('Partidos', 'Matches')}</a><span>›</span><span>${Lg('Mi jugada', 'My picks')}</span></nav><h1>${Lg('Mi jugada', 'My picks')} <span class="tag">${Lg('estimación', 'estimate')}</span></h1>`;
    if (!L.length) return `<div class="pl-neo bj-pg">${cab}${guia(0)}<section class="pan"><h3>${Lg('Todavía no elegiste ningún partido', 'You have not picked any match yet')}</h3>
      <p>${Lg('En Partidos, cada partido que no empezó muestra tres botones: <b>1</b> (gana el local), <b>X</b> (empate) y <b>2</b> (gana el visitante), con el % que estima el modelo. Tocá uno por partido. Acá vas a ver la chance de que se cumplan todos juntos.', 'In Matches, every match that has not started shows three buttons: <b>1</b> (home win), <b>X</b> (draw) and <b>2</b> (away win), with the model %. Tap one per match. Here you will see the chance that all of them happen.')}</p>
      <div class="fila-btn"><a class="btn pri" href="#partidos">${Lg('Ir a Partidos', 'Go to Matches')}</a><a class="btn" href="#inicio">${Lg('Ver destacados', 'See featured')}</a>${btnEj()}</div></section></div>`;
    const T = total(L), conCasa = L.every((x) => x.casa > 1), casaT = conCasa ? L.reduce((s, x) => s * x.casa, 1) : null;
    const flojo = L.reduce((a, x) => (pe(x) < pe(a) ? x : a), L[0]), cien = Math.round(100 * T);
    const lectura = L.length === 1
      ? Lg(`Estás eligiendo una sola cosa: <b>${esc(queElige(L[0]))}</b>. El modelo le da ${pcT(T)}. Sumá otro partido para ver cómo cambia la chance de que se cumplan todos.`, `You are picking one thing: <b>${esc(queElige(L[0]))}</b>. The model gives it ${pcT(T)}. Add another match to see how the chance of all happening changes.`)
      : Lg(`Estás eligiendo que pasen <b>las ${L.length} cosas a la vez</b>. Si una sola falla, falla toda la jugada. Por eso el total (${pcT(T)}) es más bajo que cualquier partido por separado. La que más lo baja es <b>${esc(queElige(flojo))}</b> (${pcT(pe(flojo))}).`, `You are picking <b>all ${L.length} things at once</b>. If one fails, the whole combination fails. That is why the total (${pcT(T)}) is lower than any single match. The one that lowers it most is <b>${esc(queElige(flojo))}</b> (${pcT(pe(flojo))}).`);
    const res = `<section class="pan bj-hero"><div class="bj-hero-g">${anillo(T, 1 / T)}<div><span class="bj-k"><span class="bj-lv bj-C">C</span> ${L.length > 1 ? Lg('Chance de que se cumplan todas', 'Chance all of them happen') : Lg('Chance según el modelo', 'Chance according to the model')}</span>
      <p class="bj-cien">${cien >= 1 ? Lg(`De cada 100 veces, se cumplirían ${L.length > 1 ? 'todas ' : ''}en unas <b>${cien}</b>.`, `Out of 100 times, ${L.length > 1 ? 'all would' : 'it would'} happen in about <b>${cien}</b>.`) : Lg('Menos de 1 de cada 100 veces.', 'Less than 1 in 100 times.')}</p></div></div>
      <div class="bk-kpis"><div class="ak"><span>${Lg('Que falle al menos una', 'At least one fails')}</span><b>${pcT(1 - T)}</b></div><div class="ak"><span>${Lg('Cuota justa del modelo', 'Model fair odds')}</span><b>${cuo(1 / T)}</b><small>${Lg('1 ÷ %, sin margen', '1 ÷ %, no margin')}</small></div>
      ${conCasa ? `<div class="ak"><span>${Lg('Con las cuotas que viste', 'With the odds you saw')}</span><b>${cuo(casaT)}</b><small>${Lg('el precio supone', 'price implies')} ${pcT(1 / casaT)} · ${Lg('modelo', 'model')} ${pcT(T)}</small></div>` : `<div class="ak"><span>${Lg('Cuotas que viste', 'Odds you saw')}</span><b>${L.filter((x) => x.casa > 1).length}/${L.length}</b><small>${Lg('cargalas abajo para comparar', 'enter them below to compare')}</small></div>`}</div>
      <p class="bj-que">${lectura}</p></section>`;
    let ac = 1;
    const piernas = `<div class="bj-legs">${L.map((x, i) => { const an = ac; ac *= pe(x); return `<div class="bj-leg"><span class="bj-num">${i + 1}</span><div><b>${esc(queElige(x))}</b><small>${esc(x.t)}</small><i><em style="width:${100 * pe(x)}%"></em></i></div><span class="bj-lv"><b>${pcT(pe(x))}</b><small>${i ? `${Lg('total', 'total')} ${pcT(ac)} (−${nf(100 * (an - ac), 1)} ${Lg('pts', 'pts')})` : Lg('primer partido', 'first match')}</small></span></div>`; }).join('')}</div>`;
    const graf = L.length > 1 ? `<section class="pan"><h3>${Lg('Cómo baja la chance con cada partido', 'How the chance drops with each match')}</h3>${piernas}${escalera(L)}
      <p class="nota">${Lg('Cada punto es el total después de sumar ese partido. Aunque elijas favoritos, cada uno que agregás lo baja.', 'Each point is the total after adding that match. Even with favourites, each one you add lowers it.')}</p></section>` : '';
    const AM = alMenos(L.map(pe));
    const sist = L.length > 2 ? `<section class="pan"><h3>${Lg('Si no hace falta acertar todas (sistema)', 'If you do not need all of them (system)')}</h3>
      <p class="nota">${Lg('Algunas casas permiten jugar "sistemas": se cobra algo aunque falle alguna. Esta es la chance de acertar al menos tantas de tus selecciones. No dice cuánto se cobra: eso depende de cada casa.', 'Some bookmakers offer "systems": you get something back even if one fails. This is the chance of getting at least that many of your picks right. It does not say what is paid: that depends on each bookmaker.')}</p>
      <div class="rg-bar">${AM.slice(1).map((v, i) => `<div><span>${Lg('Al menos', 'At least')} ${i + 1} ${Lg('de', 'of')} ${L.length}</span><i><b class="rg-c" style="width:${100 * v}%"></b></i><em>${pcT(v)}</em></div>`).reverse().join('')}</div></section>` : '';
    const lista = `<section class="pan"><div class="bj-top"><h3>${Lg('Tus partidos', 'Your matches')}</h3>${AD.vista ? AD.vista.selector() : ''}</div><ol class="bj-lst">${L.map((x, i) => tarjeta(x, i, L)).join('')}</ol>
      <div class="fila-btn">${L.length < MAX ? `<a class="btn" href="#partidos">+ ${Lg('Sumar otro partido', 'Add another match')}</a>` : ''}${btnEj()}</div></section>`;
    const sig = `<section class="pan"><h3>${Lg('¿Y ahora?', 'What next?')}</h3><div class="bj-next">
      <button type="button" class="bj-nx" data-bjbanca="1"><b>${Lg('Registrarla en Mi banca', 'Record it in My bankroll')} →</b><small>${Lg('Se carga con el % del modelo. Vos ponés la cuota y el importe. Solo 18+.', 'Loaded with the model %. You add odds and amount. 18+ only.')}</small></button>
      <a class="bj-nx" href="#banca-riesgo"><b>${Lg('Ver el riesgo con tus otras jugadas', 'See the risk with your other records')} →</b><small>${Lg('Qué partidos se repiten, qué es incompatible y cuánto depende de uno solo.', 'Which matches repeat, what is incompatible and how much depends on one match.')}</small></a>
      <button type="button" class="bj-nx" data-bjcomb="1"><b>${Lg('Sumar goles, córners o tarjetas', 'Add goals, corners or cards')} →</b><small>${Lg('Lleva la jugada al combinador del partido.', 'Takes the picks to the match combiner.')}</small></button>
      <button type="button" class="bj-nx bj-nx-v" data-bjvac="1"><b>${Lg('Empezar de nuevo', 'Start over')}</b><small>${Lg('Borra las elecciones de esta jugada.', 'Clears the picks in this combination.')}</small></button></div></section>`;
    const nota = `<p class="nota">${Lg('% del modelo AD antes del partido. Partidos distintos se toman como independientes, por eso se multiplican. Dentro de un mismo partido no se multiplica: para eso está el combinador del partido. La cuota justa es la del modelo, sin margen; la que viste la cargás vos. No es una recomendación.', 'AD model % before kick-off. Different matches are treated as independent, so they multiply. Within one match they are not multiplied: use the match combiner. Fair odds are the model\'s, without margin; the one you saw is what you enter. Not a recommendation.')}</p>`;
    return `<div class="pl-neo bj-pg">${cab}${guia(L.length > 1 ? 2 : 1)}${res}${niveles(L)}${graf}${lista}${sist}${sig}${nota}</div>`;
  };

  /* ---------- en el análisis de cada partido: sumar a Mi jugada ---------- */
  const prevTC = AD.trasCabecera;
  AD.trasCabecera = (p) => {
    let h = '';
    try { h = typeof prevTC === 'function' ? prevTC(p) : ''; } catch (e) { h = ''; }
    try {
      const m = p && p.m; if (!m || m.p1 == null || empezo(p)) return h;
      const t = `${(S.E && S.E[p.l] && (S.E[p.l].s || S.E[p.l].n)) || '?'} - ${(S.E && S.E[p.v] && (S.E[p.v].s || S.E[p.v].n)) || '?'}`;
      const k = AD.jugada.eleccion(p.id), L = lee();
      return h + `<section class="pan bj-pc"><div class="bj-top"><b>${Lg('Sumar a Mi jugada', 'Add to My picks')}</b>${L.length ? `<a href="#jugada">${Lg('Ver mi jugada', 'See my picks')} (${L.length}) →</a>` : ''}</div>
        <div class="bj-ops">${[m.p1, m.px, m.p2].map((v, i) => `<button type="button" class="bj-op${k === i ? ' sel' : ''}" data-agpick="${p.id}" data-agk="${i}" data-agp="${v}" data-agt="${esc(t)}" data-agl="${p.l}" data-agv="${p.v}" data-agc="${esc(String(p.c))}" aria-pressed="${k === i}"><i>${OPC[i]}</i><b>${pcT(v)}</b><small>${i === 0 ? Lg('gana local', 'home win') : i === 1 ? Lg('empate', 'draw') : Lg('gana visitante', 'away win')}</small></button>`).join('')}</div>
        ${esper(p) ? `<label class="bj-gol"><span>${Lg('Goles del partido (opcional)', 'Match goals (optional)')}</span><select data-bjgolp="${p.id}" data-agt="${esc(t)}" data-agl="${p.l}" data-agv="${p.v}" data-agc="${esc(String(p.c))}">${(() => { const x = L.find((q) => String(q.id) === String(p.id)); return opcGol(p, x && x.k >= 0 ? x.k : -1, x && x.g, x && x.co, x && x.am); })()}</select></label>` : ''}
        <p class="nota">${Lg('Una elección por partido. Se combina con los otros partidos que elijas.', 'One pick per match. It combines with the other matches you pick.')}</p></section>`;
    } catch (e) { return h; }
  };

  /* ---------- eventos ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-agpick],[data-bjdel],[data-bjvac],[data-bjcomb],[data-bjbanca],[data-bjcomb1],[data-bjk],[data-bjq],[data-bjej],[data-bjvq]'); if (!t) return;
    let L = lee(); const d = t.dataset;
    if (d.agpick) {
      const id = d.agpick, k = Number(d.agk), i = L.findIndex((x) => String(x.id) === String(id));
      if (i >= 0 && L[i].k === k) { if (resto(L[i])) L[i].k = -1; else L.splice(i, 1); }
      else { const x = {id, k, p: Number(d.agp), t: d.agt, l: d.agl, v: d.agv, c: d.agc, g: i >= 0 ? L[i].g || '' : '', co: i >= 0 ? L[i].co || '' : '', c1: i >= 0 ? L[i].c1 || '' : '', am: i >= 0 ? L[i].am || '' : '', casa: i >= 0 ? L[i].casa : undefined, vivo: i >= 0 ? L[i].vivo : undefined}; if (i >= 0) L[i] = x; else if (L.length < MAX) L.push(x); }
      pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (d.bjk) {   /* 1, X o 2 dentro de la tarjeta: se pueden marcar dos (1 y X = 1X) y desmarcar */
      const [ix, r] = d.bjk.split(':').map(Number), x = L[ix]; if (!x) return;
      let R0 = x.k >= 0 ? RS(x.k).slice() : []; R0 = R0.includes(r) ? R0.filter((q) => q !== r) : R0.concat(r).sort();
      x.k = R0.length === 1 ? R0[0] : R0.length === 2 ? {'0,1': 3, '0,2': 4, '1,2': 5}[R0.join()] : -1;
      if (R0.length === 3) setTimeout(() => alert(Lg('Marcar 1, X y 2 cubre todos los resultados: es lo mismo que no elegir resultado.', 'Picking 1, X and 2 covers every result: same as no result pick.')), 0);
      if (x.k < 0 && !resto(x)) L.splice(ix, 1);
      pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (d.bjq) {   /* tacho de una selección */
      const [ix, campo] = d.bjq.split(':'), x = L[Number(ix)]; if (!x) return;
      if (campo === 'k') x.k = -1; else x[campo] = '';
      if (!(x.k >= 0) && !resto(x)) L.splice(Number(ix), 1);
      pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (d.bjej) { cargarEjemplo(); return; }
    if (d.bjvq) { const x = L[Number(d.bjvq)]; if (x) { delete x.vivo; delete x.pv; } pon(recalc(L)); AD.rerender(); barra(); return; }
    if (d.bjcomb1) { S.ui.tab = 'general'; S.ui.bjCb = true; return; }
    if (d.bjdel) { L.splice(Number(d.bjdel), 1); pon(L); AD.rerender(); }
    else if (d.bjvac) { if (!confirm(Lg('¿Borrar todas las elecciones de Mi jugada?', 'Clear all picks?'))) return; pon([]); AD.rerender(); }
    else if (d.bjcomb) {
      let C; try { C = JSON.parse(localStorage.getItem('ad_combinar') || '[]'); } catch (er) { C = []; }
      for (const x of L) { C = C.filter((c) => String(c.id) !== String(x.id)); C.push({id: Number(x.id) || x.id, titulo: x.t.replace(' - ', '-'), texto: `${cod(x)} (${queElige(x)})`, p: x.p, v: 'AD 1X2'}); }
      try { localStorage.setItem('ad_combinar', JSON.stringify(C.slice(-12))); } catch (er) { /* sin almacenamiento */ }
      S.ui.tab = 'general'; S.ui.bjCb = true; location.hash = 'partido-' + L[L.length - 1].id;
    } else if (d.bjbanca) {
      S.ui.bkPre = {partido: L.map((x) => x.t).join(' + ').slice(0, 80), acontecimiento: L.map((x) => cod(x)).join(' · ').slice(0, 80), prob: Math.round(1000 * total(L)) / 10, cuota: L.every((x) => x.casa > 1) ? Math.round(100 * L.reduce((s2, x) => s2 * x.casa, 1)) / 100 : null, conjunto: L.length > 1, categoria: '1X2', piernas: L.map((x) => ({id: x.id, t: x.t, k: x.k, p: x.p, c: x.c, ev: resto(x) || x.k > 2 ? [x.k >= 0 ? OPC2[x.k] : '', x.g, x.co && 'co' + x.co, x.c1 && 'c1' + x.c1, x.am && 'am' + x.am].filter(Boolean).join('|') : undefined, evt: resto(x) || x.k > 2 ? cod(x) : undefined}))};
      S.ui.bkIr = true; location.hash = 'banca';
    }
    barra();
  });
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset) return;
    if (el.dataset.bjgol != null || el.dataset.bjgolp != null) {
      let L = lee(), x;
      if (el.dataset.bjgol != null) x = L[Number(el.dataset.bjgol)];
      else { const d = el.dataset; x = L.find((q) => String(q.id) === String(d.bjgolp)); if (!x && el.value) { if (L.length >= MAX) return; x = {id: d.bjgolp, k: -1, p: 1, t: d.agt, l: d.agl, v: d.agv, c: d.agc}; L.push(x); } }
      if (!x) return;
      x.g = el.value || '';
      if (!resto(x) && !(x.k >= 0)) L = L.filter((q) => q !== x);
      pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (el.dataset.bjcc != null) {
      let L = lee(); const [ix, cl] = el.dataset.bjcc.split(':'), x = L[Number(ix)]; if (!x || !['co', 'c1', 'am'].includes(cl)) return;
      x[cl] = el.value || ''; if (!resto(x) && !(x.k >= 0)) L = L.filter((q) => q !== x);
      pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (el.dataset.bjv != null) {
      const L = lee(), [ix, k] = el.dataset.bjv.split(':'), x = L[Number(ix)]; if (!x || !(k in LIMV)) return;
      const v = Object.assign({}, x.vivo || {}), raw = String(el.value).trim();
      if (raw === '') delete v[k]; else v[k] = Number(raw.replace(',', '.'));   // se guarda tal cual: si está mal, se avisa y no se calcula
      if (Object.keys(v).length) x.vivo = v; else { delete x.vivo; delete x.pv; }
      pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (el.dataset.bjcasa == null) return;
    const L = lee(), x = L[Number(el.dataset.bjcasa)]; if (!x) return;
    const v = Number(String(el.value).replace(',', '.')); x.casa = v >= 1.01 && v <= 1000 ? v : null; pon(L);
    if (/^#jugada/.test(location.hash)) AD.rerender(); else barra();
  });
  /* al llegar desde la jugada: bajar directo al formulario de Mi banca o al combinador del partido */
  const destino = () => {
    if (S.ui.bkIr && /^#banca$/.test(location.hash)) {
      const f = document.querySelector('form[data-bkform="reg"]'); if (!f) return;
      S.ui.bkIr = false; f.classList.add('bj-dest'); f.scrollIntoView({block: 'start'});
      const c = f.querySelector('[name=cuota]'); if (c && !c.value) try { c.focus({preventScroll: true}); } catch (er) { /* sin foco */ }
    } else if (S.ui.bjCb && /^#partido-/.test(location.hash)) {
      const c = document.querySelector('section.pan.cb'); if (!c) return;
      S.ui.bjCb = false; c.scrollIntoView({block: 'start'});
    }
  };
  window.addEventListener('hashchange', () => setTimeout(() => { barra(); destino(); }, 0));
  window.addEventListener('storage', (e) => { if (e.key === K) barra(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', barra); else setTimeout(barra, 0);
  /* la barra del simulador puede aparecer o irse al redibujar: se revisa tras cada render */
  const rr = AD.rerender;
  if (typeof rr === 'function') AD.rerender = (...a) => { const r = rr(...a); barra(); setTimeout(destino, 0); return r; };
})();
