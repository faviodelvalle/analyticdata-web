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
  const total = (L) => (L.some((x) => pe(x) == null) ? null : L.reduce((s, x) => s * pe(x), 1));   /* null = conjunta no disponible (por ejemplo remates junto con goles en el mismo partido) */
  /* semana 6 del plan de 90 días (19-dic): entre partidos distintos la dependencia no se mide; además del producto (independencia),
     se muestra el rango de Fréchet, que vale con CUALQUIER dependencia. Solo con 2 o más partidos y todos con probabilidad. */
  const rangoF = (L) => { if (!L || L.length < 2) return null; const P = L.map(pe); if (P.some((v) => v == null)) return null; return [Math.max(0, P.reduce((a, v) => a + v, 0) - (P.length - 1)), Math.min(...P)]; };
  const rangoTxt = (L) => { const r = rangoF(L); return r ? `<p class="bjh-nota bj-rf">${Lg(`Con cualquier relación entre los partidos, entre ${pcT(r[0])} y ${pcT(r[1])}. El total supone que son independientes.`, `With any relation between matches, between ${pcT(r[0])} and ${pcT(r[1])}. The total assumes independence.`)}</p>` : ''; };
  const modo = () => (AD.vista ? AD.vista.modo() : 'pct');
  const cuo = (x) => (x > 0 && Number.isFinite(x) ? nf(x, x >= 10 ? 1 : 2) : '—');
  const pcT = (x) => (x < 0.005 && x > 0 ? '<1%' : nf(100 * x, x < 0.1 ? 1 : 0) + '%');
  /* O-161 (FAVIO 8-dic, caso Villarreal-Sabah): con menos de 10 partidos no se muestra un % grande; va "2 de 2" atenuado */
  const MIN_PCT = 10;
  const celdaFr = (c) => (c[1] < MIN_PCT
    ? `<td class="bj-fr-chica" title="${Lg(`Muestra chica: ${c[0]} de ${c[1]} partidos. Con menos de ${MIN_PCT} no se muestra el %.`, `Small sample: ${c[0]} of ${c[1]} matches. No % shown under ${MIN_PCT}.`)}"><b>${Lg(`${c[0]} de ${c[1]}`, `${c[0]} of ${c[1]}`)}</b><small>${Lg('muestra chica', 'small sample')}</small></td>`
    : `<td><b>${c[0]}/${c[1]}</b><small>${pcT(c[0] / c[1])}</small></td>`);
  const val = (x) => { const m = modo(); return m === 'cuota' ? cuo(1 / x) : m === 'comp' ? `${pcT(x)} <small>(${cuo(1 / x)})</small>` : pcT(x); };
  const eq = (t) => String(t || '').split(' - ');
  const OPC2 = ['1', 'X', '2', '1X', '12', 'X2'];
  const RS = (k) => (k >= 0 && k <= 2 ? [k] : k === 3 ? [0, 1] : k === 4 ? [0, 2] : k === 5 ? [1, 2] : [0, 1, 2]);
  const nomK = (k, l, v) => [Lg(`Gana ${l}`, `${l} win`), Lg('Empate', 'Draw'), Lg(`Gana ${v}`, `${v} win`), Lg(`${l} gana o empata`, `${l} win or draw`), Lg('Gana cualquiera (no hay empate)', 'Either team wins (no draw)'), Lg(`${v} gana o empata`, `${v} win or draw`)][k] || '';
  const minus = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const queElige = (x) => { const P = items(x).filter((q) => q.on).map((q) => txtI(q, x)); return P.length ? P.map((t, i) => (i ? minus(t) : t)).join(Lg(' y ', ' and ')) : Lg('Sin acontecimientos elegidos', 'No events picked'); };
  const cod = (x) => [x.k >= 0 ? OPC2[x.k] : '', x.g ? Lg('goles', 'goals') : '', x.co || x.c1 || x.c2 ? Lg('córners', 'corners') : '', x.am ? Lg('tarjetas', 'cards') : ''].filter(Boolean).join(' + ');
  const crest = (id) => { const e = id != null && S.E && S.E[id]; return e && e.e ? `<img class="bj-cr" src="${esc(e.e)}" alt="" loading="lazy">` : '<span class="bj-cr"></span>'; };
  /* Respaldo para partidos sin modelo (FAVIO 8-dic, Viking y Sabah): cuotas previas de Betano sin margen y un Poisson ajustado a ellas.
     Se marca siempre como "estimación de baja confianza"; no entra en la calibración del modelo (no toca S.P). */
  const RESP = new Map();
  const poi1x2 = (a, b) => { const pa = [Math.exp(-a)], pb = [Math.exp(-b)]; for (let i = 1; i < 11; i++) { pa.push(pa[i - 1] * a / i); pb.push(pb[i - 1] * b / i); } let w = 0, d = 0, l = 0, o = 0; for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) { const q = pa[i] * pb[j]; if (i > j) w += q; else if (i === j) d += q; else l += q; if (i + j > 2.5) o += q; } return [w, d, l, o]; };
  function respaldo(p0) {
    if (!p0 || (p0.m && p0.m.p1 != null)) return p0; if (RESP.has(p0.id)) return RESP.get(p0.id);
    let c = null, hora = null; try { const AX = window.ADX, ia = AX.idApiDeBase && AX.idApiDeBase(p0.id), fa = ia && AX.fichaAF && AX.fichaAF(ia); c = fa && fa.cuotas && fa.cuotas.m; hora = fa && fa.cuotas && fa.cuotas.hora; } catch (e) { c = null; }
    if (!c || !(c['k|0'] > 1 && c['k|1'] > 1 && c['k|2'] > 1)) return p0;
    const iv = [1 / c['k|0'], 1 / c['k|1'], 1 / c['k|2']], sm = iv[0] + iv[1] + iv[2], q = iv.map((z) => z / sm);
    const o25 = c['g|o:2.5'] > 1 && c['g|u:2.5'] > 1 ? (1 / c['g|o:2.5']) / (1 / c['g|o:2.5'] + 1 / c['g|u:2.5']) : null;
    let best = null; for (let a = 0.15; a <= 5; a += 0.05) for (let b = 0.15; b <= 5; b += 0.05) { const r = poi1x2(a, b), e = (r[0] - q[0]) ** 2 + (r[2] - q[2]) ** 2 + (o25 == null ? 0 : 0.5 * (r[3] - o25) ** 2); if (!best || e < best.e) best = {e, a, b}; }
    const p = Object.create(p0); p.m = {p1: q[0], px: q[1], p2: q[2], lh: best.a, la: best.b, eh: best.a, ea: best.b, mod: 'resp', nl: 0, nv: 0, resp: {casa: 'Betano', hora}};
    RESP.set(p0.id, p); return p;
  }
  const partido = (id) => respaldo(S.byId ? S.byId.get(Number(id)) : null);
  const esResp = (p) => !!(p && p.m && p.m.mod === 'resp');
  const tagResp = (p) => esResp(p) ? `<span class="bj-resp" title="${Lg('Sin modelo propio para este partido: se usan las cuotas previas de Betano sin margen y un Poisson ajustado a ellas.', 'No own model: pre-match odds without margin.')}">${Lg('estimación de baja confianza · cuotas previas sin margen', 'low-confidence estimate · pre-match odds without margin')}</span>` : '';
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
    if (/^R[12]:/.test(g)) { const w = g[1] === '1' ? Lg('1.er tiempo', '1st half') : Lg('2.º tiempo', '2nd half'), r = g.slice(3); return `${Lg('Resultado del', 'Result of')} ${w}: ${r === '1' ? Lg('gana el local', 'home win') : r === 'X' ? Lg('empate', 'draw') : Lg('gana el visitante', 'away win')}`; }
    const [a, t, n0] = g.split(':'), n = Number(n0), am = AMB()[a] || '';
    const gl = (k) => (k === 1 ? Lg('gol', 'goal') : Lg('goles', 'goals'));
    return t === 'o' ? Lg(`Más de ${nG(n)} goles ${am}`, `Over ${nG(n)} goals ${am}`) : t === 'u' ? Lg(`Menos de ${nG(n)} goles ${am}`, `Under ${nG(n)} goals ${am}`)
      : t === 'a' ? Lg(`Al menos ${n} ${gl(n)} ${am} (= más de ${nG(n - 0.5)})`, `At least ${n} ${gl(n)} ${am} (= over ${nG(n - 0.5)})`) : Lg(`Exactamente ${n} ${gl(n)} ${am}`, `Exactly ${n} ${gl(n)} ${am}`);
  };
  const GRUPOS = () => [
    [Lg('Goles del partido', 'Match goals'), ['T:o:0.5', 'T:o:1.5', 'T:o:2.5', 'T:o:3.5', 'T:o:4.5', 'T:o:5.5', 'T:u:1.5', 'T:u:2.5', 'T:u:3.5', 'T:u:4.5', 'T:u:5.5', 'T:u:6.5', 'T:u:7.5', 'T:e:0', 'T:e:1', 'T:e:2', 'T:e:3', 'T:e:4']],
    [Lg('Goles del local', 'Home team goals'), ['L:o:0.5', 'L:o:1.5', 'L:o:2.5', 'L:e:0', 'L:e:1', 'L:e:2', 'L:e:3']],
    [Lg('Goles del visitante', 'Away team goals'), ['V:o:0.5', 'V:o:1.5', 'V:o:2.5', 'V:e:0', 'V:e:1', 'V:e:2', 'V:e:3']],
    [Lg('Primer tiempo', 'First half'), ['H1:o:0.5', 'H1:o:1.5', 'H1:o:2.5', 'H1:e:0', 'H1:e:1', 'H1:e:2']],
    [Lg('Segundo tiempo', 'Second half'), ['H2:o:0.5', 'H2:o:1.5', 'H2:o:2.5', 'H2:e:0', 'H2:e:1', 'H2:e:2']],
    [Lg('Ambos equipos', 'Both teams'), ['btts', 'nbtts']]];
  const normG1 = (g) => (!g ? '' : /^[oue]\d/.test(g) ? `T:${g[0]}:${g.slice(1)}` : g);   // códigos de la versión 210
  const normG = (g) => (!g ? '' : String(g).split('&').filter(Boolean).map(normG1).join('&'));   // varias condiciones de goles juntas (orden 8-dic): 'T:o:1.5&btts'
  /* c = {h1, a1, h2, a2}: goles del local y del visitante en cada tiempo */
  const okG = (g, c) => {
    g = normG(g); if (!g) return true;
    if (g.includes('&')) return g.split('&').every((x) => okG(x, c));
    const h = c.h1 + c.h2, a = c.a1 + c.a2;
    if (g === 'btts') return h > 0 && a > 0; if (g === 'nbtts') return !(h > 0 && a > 0);
    if (/^R[12]:/.test(g)) { const x = g[1] === '1' ? [c.h1, c.a1] : [c.h2, c.a2], r = g.slice(3); return r === '1' ? x[0] > x[1] : r === 'X' ? x[0] === x[1] : x[0] < x[1]; }   /* resultado de cada tiempo (V4.0) */
    const [am, t, n0] = g.split(':'), n = Number(n0), v = am === 'T' ? h + a : am === 'L' ? h : am === 'V' ? a : am === 'H1' ? c.h1 + c.a1 : c.h2 + c.a2;
    return t === 'o' ? v > n : t === 'u' ? v < n : t === 'a' ? v >= n : v === n;
  };
  const usaTiempos = (g) => /(^|&)(H[12]|R[12]):/.test(normG(g));
  /* 44,4 % de los goles caen en el 1.er tiempo (8.577 partidos de la base; Poisson por tiempo acierta a ±1 punto el "más de 0,5" real) */
  const S1T = 0.444;
  const lf = (k) => { let r = 0; for (let i = 2; i <= k; i++) r += Math.log(i); return r; };
  const pois = (l) => { const o = []; let t = Math.exp(-l); for (let k = 0; k < 11; k++) { o.push(t); t *= l / (k + 1); } return o; };   /* recurrencia: sin NaN con λ = 0 */
  const esperBase = (p) => { const m = p && p.m; if (!m) return null; const eh = m.eh ?? m.lh, ea = m.ea ?? m.la; return eh > 0 && ea > 0 ? {eh, ea} : null; };
  /* CANDIDATO EN SOMBRA (Research Lab 014, herramientas/goles_sombra.py, 21-dic): goles esperados encogidos hacia la liga.
     λ' = 0,4·λ del modelo·k + 0,6·promedio de la liga (últimos 380 partidos ya jugados), con k = factor en línea de la liga
     ((goles reales + 270) / (goles esperados + 270), últimos 200 ya jugados con modelo). Después se reconcilia igual con el
     1X2 publicado, así que el 1X2 no cambia. SOLO se ve con ?goles=prueba (o localStorage ad_goles=prueba): pasar a todos
     requiere la aprobación de FAVIO. Sin la marca, todo queda como antes. */
  const GC = {w: 0.4, liga: 380, minLiga: 50, cal: 200, peso: 270};
  const candOn = (() => { try { return /[?&]goles=prueba\b/.test(location.search) || localStorage.getItem('ad_goles') === 'prueba'; } catch (e) { return false; } })();
  let IDXG = null, nIDXG = -1; const CACHEG = new Map();
  const idxG = () => {
    const P = S.P || []; if (IDXG && nIDXG === P.length) return IDXG;
    IDXG = new Map(); nIDXG = P.length; CACHEG.clear();
    for (const q of P.filter((q) => q.st === 'FINISHED' && q.gl != null && q.gv != null).sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : 0))) { let L = IDXG.get(q.c); if (!L) IDXG.set(q.c, (L = [])); L.push(q); }
    return IDXG;
  };
  function candidatoGoles(p) {
    const b = esperBase(p); if (!b || !p.f || !p.c) return null;
    const L = idxG().get(p.c) || [], ck = p.id + '|' + b.eh + '|' + b.ea; if (CACHEG.has(ck)) return CACHEG.get(ck);
    let lo = 0, hi = L.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (L[mid].f < p.f) lo = mid + 1; else hi = mid; }
    const A = L.slice(Math.max(0, lo - GC.liga), lo); let r = null;
    if (A.length >= GC.minLiga) {
      const mh = A.reduce((s, q) => s + q.gl, 0) / A.length, ma = A.reduce((s, q) => s + q.gv, 0) / A.length;
      let g = 0, x = 0, n = 0; for (let i = lo - 1; i >= 0 && n < GC.cal; i--) { const m = L[i].m; if (m && m.eh != null && m.ea != null) { g += L[i].gl + L[i].gv; x += m.eh + m.ea; n++; } }
      const k = n ? (g + GC.peso) / (x + GC.peso) : 1;
      r = {eh: GC.w * b.eh * k + (1 - GC.w) * mh, ea: GC.w * b.ea * k + (1 - GC.w) * ma, k, mh, ma, n_liga: A.length, candidato: true};
    }
    CACHEG.set(ck, r); return r;
  }
  const esper = (p) => (candOn ? candidatoGoles(p) || esperBase(p) : esperBase(p));
  AD.golesEsperados = (p) => esper(p);
  AD.golesCandidato = {activo: candOn, calcular: candidatoGoles, base: esperBase, parametros: GC};
  /* probabilidad de la elección de un partido: k (0/1/2 o -1 sin 1X2) y g (condición de goles o '') */
  /* córners y amarillas: mismo modelo que el combinador (binomial negativa con el promedio de la liga; las amarillas dependen de la
     diferencia final del marcador). No distinguen equipos: no hay datos por equipo con permiso de uso. */
  const lgam = (x) => { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x); x -= 1; let a = c[0]; const t = x + g + 0.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); };
  const nb = (mu, r, K) => { const q = r / (r + mu), o = []; for (let k = 0; k < K; k++) o.push(Math.exp(lgam(k + r) - lgam(r) - lgam(k + 1) + r * Math.log(q) + k * Math.log(1 - q))); return o; };
  const PCC = () => (AD.combinarModelo && AD.combinarModelo.P) || null;
  const okCC = (c, v) => { if (!c) return true; if (c.includes('&')) return c.split('&').every((z) => okCC(z, v)); const [t, n0] = c.split(':'), n = Number(n0); return t === 'o' ? v > n : t === 'e' ? v === n : t === 'a' ? v >= n : v < n; };
  const CC = {co: ['o:3.5', 'o:5.5', 'o:7.5', 'o:8.5', 'o:9.5', 'o:10.5', 'o:11.5', 'o:12.5', 'u:8.5', 'u:9.5', 'u:10.5', 'u:11.5', 'u:12.5', 'u:13.5', 'u:14.5', 'u:15.5'],
    c1: ['o:1.5', 'o:2.5', 'o:3.5', 'o:4.5', 'o:5.5', 'u:3.5', 'u:4.5', 'u:5.5', 'u:6.5', 'u:7.5'], c2: ['o:2.5', 'o:3.5', 'o:4.5', 'o:5.5', 'o:6.5', 'u:4.5', 'u:5.5', 'u:6.5', 'u:7.5'],
    am: ['o:0.5', 'o:1.5', 'o:2.5', 'o:3.5', 'o:4.5', 'o:5.5', 'o:6.5', 'u:2.5', 'u:3.5', 'u:4.5', 'u:5.5', 'u:6.5', 'u:7.5']};
  const etqCC = (tipo, c) => { const [t, n0] = c.split(':'), n = nG(Number(n0)), w = tipo === 'co' ? Lg('córners', 'corners') : tipo === 'c1' ? Lg('córners en el 1.er tiempo', 'corners in the 1st half') : tipo === 'c2' ? Lg('córners en el 2.º tiempo', 'corners in the 2nd half') : tipo === 'sh' ? Lg('remates', 'shots') : tipo === 'ot' ? Lg('remates al arco', 'shots on target') : Lg('tarjetas amarillas', 'yellow cards'); return t === 'o' ? Lg(`Más de ${n} ${w}`, `Over ${n} ${w}`) : t === 'a' ? Lg(`Al menos ${n} ${w}`, `At least ${n} ${w}`) : t === 'e' ? Lg(`Exactamente ${n} ${w}`, `Exactly ${n} ${w}`) : Lg(`Menos de ${n} ${w}`, `Under ${n} ${w}`); };
  const ligaMedida = (p) => { const P = PCC(); return !!(P && p && (P.co[p.c] != null || ccEq(p))); };
  /* córners y amarillas POR EQUIPO (8-dic, API-Football plan Pro: 5 grandes, Argentina, Brasil y copas europeas, temporada 2026/27; cálculo propio): fuerza a favor y en contra de cada
     equipo con olvido y encogimiento hacia su liga. Fuera de muestra (2025/26 y 2026/27, 4.455 partidos) mejora al promedio de liga en córners
     y tarjetas, totales y por equipo (build/combinar/fdcu_out.json). Si falta algún equipo, se usa el promedio de la liga como antes. */
  let CCE = null;
  const ccEq = (p) => { if (!CCE || !p) return null; const H = CCE.equipos[String(p.l)], A = CCE.equipos[String(p.v)]; if (!H || !A) return null; const LH = CCE.ligas[H.l], LA = CCE.ligas[A.l]; if (!LH || !LA) return null;
    const m = (q) => (H.l === A.l ? LH[q] : (LH[q] + LA[q]) / 2), coH = m('hc') * H.cf * A.cc, coA = m('ac') * A.cf * H.cc, amH = m('hy') * H.yf * A.yc, amA = m('ay') * A.yf * H.yc;
    return {coH, coA, amH, amA, co: coH + coA, am: amH + amA, H, A, misma: H.l === A.l && H.l === ({PL: 'PL', PD: 'PD', SA: 'SA', BL1: 'BL1', FL1: 'FL1', PPL: 'PPL', DED: 'DED'})[p.c]}; };
  const muCo = (p) => { const e = ccEq(p), P = PCC(); return e ? e.co : (P.co[p.c] ?? P.coG); };
  const muAm = (p) => { const e = ccEq(p), P = PCC(); return e ? e.am : (P.am[p.c] ?? P.amG); };
  const rCo = (p) => (ccEq(p) ? CCE.r.co : PCC().coR);
  const rAm = (p) => (ccEq(p) ? CCE.r.am : PCC().amR);
  /* por equipo: córners binomial negativa (dispersión medida), amarillas casi Poisson (medido: sin sobredispersión por equipo) */
  const pEqCC = (p, lado, tipo, t, n) => { const e = ccEq(p); if (!e) return null; const mu = tipo === 'co' ? (lado === 'L' ? e.coH : e.coA) : (lado === 'L' ? e.amH : e.amA), D = nb(mu, tipo === 'co' ? CCE.r.coE : Math.min(CCE.r.amE, 1000), 30); return D.reduce((s0, x, k) => s0 + (okCC(`${t}:${n}`, k) ? x : 0), 0); };
  fetch('data/cc_equipos.json').then((r) => (r.ok ? r.json() : null)).then((j) => { if (!j || !j.equipos) return; CCE = j; CO.clear(); AMD.clear(); CACHE.clear(); try { AD.rerender(); barra(); } catch (e) { /* sin pantalla todavía */ } }).catch(() => { /* sin archivo: promedio de liga */ });
  /* córners del 1.er tiempo: de cada córner, 47,3 % cae en el 1.er tiempo (medido en 1.940 partidos de Wyscout). Con el total como
     binomial negativa y el reparto binomial, "más de 8,5 y más de 3,5 en el 1.er tiempo" da 54,6 % (real 54,8 %); multiplicarlas daría 43,6 %. */
  const S1C = 0.473;
  /* de n córners, j caen en el 1.er tiempo (binomial 47,3 %) y n − j en el 2.º: c1 mira j, c2 mira n − j */
  const pBin = (n, c1, c2) => { let q = Math.pow(1 - S1C, n), s0 = okCC(c1, 0) && okCC(c2, n) ? q : 0; for (let k = 1; k <= n; k++) { q *= ((n - k + 1) / k) * (S1C / (1 - S1C)); if (okCC(c1, k) && okCC(c2, n - k)) s0 += q; } return s0; };
  const CO = new Map();
  const pCorner = (p, c, c1, c2) => { if (!c && !c1 && !c2) return 1; const P = PCC(); if (!P) return null; const key = `${p.id}|${c || ''}|${c1 || ''}|${c2 || ''}`; if (CO.has(key)) return CO.get(key);
    const D = nb(muCo(p), rCo(p), 45), v = D.reduce((s0, x, n) => s0 + (okCC(c, n) ? x * (c1 || c2 ? pBin(n, c1, c2) : 1) : 0), 0); CO.set(key, v); return v; };
  const AMD = new Map();
  const pAmDif = (p, c, dif) => { const P = PCC(); if (!c) return 1; const key = `${p.id}|${c}|${dif}`; if (AMD.has(key)) return AMD.get(key); const D = nb(muAm(p) * P.amM[Math.min(3, dif)], rAm(p), 21), v = D.reduce((s0, x, k) => s0 + (okCC(c, k) ? x : 0), 0); AMD.set(key, v); return v; };
  const CACHE = new Map();
  /* k: 0 1 2 (1X2), 3 1X, 4 12, 5 X2 (doble oportunidad), -1 sin resultado. g goles, co córners, am amarillas */
  function pElec(p, k, g, co, am, c1, c2) {
    const m = p && p.m; if (!m || m.p1 == null) return null;
    g = normG(g); const P3 = [m.p1, m.px, m.p2], R = RS(k);
    if ((co || am || c1 || c2) && !PCC()) return null;
    const fc = pCorner(p, co, c1, c2);   // córners: independientes del marcador en el modelo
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
  function pCCvivo(p, tipo, c, c1, v, c2) {
    if (!c && !c1 && !c2) return 1;
    const P = PCC(); if (!P) return null;
    const obs = tipo === 'co' ? v.co : v.am; if (!num(obs)) return null;   // sin el dato de lo que va, no se inventa
    const mu = tipo === 'co' ? muCo(p) : muAm(p), r = tipo === 'co' ? rCo(p) : rAm(p), t = Number(v.min), e = Fr(tipo, t <= 45 ? t : 45 + (t - 45) * 0.9), o = Number(obs);   // el 2.º tiempo dura ~50' con el descuento
    const th = mu / r, sh = r + o, mrem = e >= 1 ? 0 : (sh * th * (1 - e)) / (1 + e * th), D = mrem > 0 ? nb(mrem, sh, 50) : [1];
    if (tipo !== 'co' || (!c1 && !c2)) return D.reduce((s0, x, n) => s0 + (okCC(c, o + n) ? x : 0), 0);
    if (t >= 45) { if (!num(v.co1)) return null; const h1 = Number(v.co1); if (!okCC(c1, h1)) return 0; return D.reduce((s0, x, n) => s0 + (okCC(c, o + n) && okCC(c2, o + n - h1) ? x : 0), 0); }
    const p1 = e >= Fr('co', 45) ? 0 : (Fr('co', 45) - e) / (1 - e);
    return D.reduce((s0, x, n) => { if (!okCC(c, o + n)) return s0; const B = binP(n, p1); return s0 + x * B.reduce((a2, y, j) => a2 + (okCC(c1, o + j) && okCC(c2, n - j) ? y : 0), 0); }, 0);
  }
  function pElecVivo(p, k, g, co, am, c1, v, c2) {
    if (!v || validarV(v).length || (window.ADX && window.ADX.sinVivoCalc && window.ADX.sinVivoCalc())) return null;   /* V18: la versión simple no recalcula durante el partido */
    const a = pGolVivo(p, k, g, v), b = pCCvivo(p, 'co', co, c1, v, c2), c = am ? pCCvivo(p, 'am', am, '', v) : 1;
    return a == null || b == null || c == null ? null : Math.max(0, Math.min(1, a * b * c));
  }
  const opcGol = (p, k, sel, xco, xam) => `<option value="" ${!sel ? 'selected' : ''}>${esc(etq(''))}</option>` + GRUPOS().map(([gt, G]) => `<optgroup label="${esc(gt)}">${G.map((g) => { const q = pElec(p, -1, g); return `<option value="${g}" ${normG(sel) === g ? 'selected' : ''}>${esc(etq(g))}${q != null ? ` · ${pcT(q)}` : ''}</option>`; }).join('')}</optgroup>`).join('');
  const solo = (p, tipo, c) => (tipo === 'co' ? pCorner(p, c, '') : tipo === 'c1' ? pCorner(p, '', c) : tipo === 'c2' ? pCorner(p, '', '', c) : pElec(p, -1, '', '', c));
  const opcCC = (p, tipo, x) => `<option value="">${tipo === 'am' ? Lg('Sin condición de tarjetas', 'No cards condition') : Lg('Sin condición de córners', 'No corners condition')}</option>` + CC[tipo].map((c) => { const q = solo(p, tipo, c); return `<option value="${c}" ${x[tipo] === c ? 'selected' : ''}>${esc(etqCC(tipo, c))}${q != null ? ` · ${pcT(q)}` : ''}</option>`; }).join('');
  /* evidencia histórica: en los últimos 5, 10, 20 y 50 partidos de cada equipo, cuántas veces se cumplió lo elegido,
     mirado desde el lugar que ocupa en este partido (el local como local, el visitante como visitante) */
  function evid(x, p) {
    const zA = arma(items(x).filter((q) => q.on)), g = normG(zA.g.join('&')), k = zA.k, J = (a) => a.join('&');
    /* córners y amarillas (totales y por lado) salen de la base conjunta de API-Football (9-dic); 1.er/2.º tiempo de córners, remates y remates al arco no tienen historial por equipo */
    const sinH = ['c1', 'c2', 'sl', 'sv', 'tl', 'tv'].filter((c) => zA[c].length), conH = ['co', 'am', 'cl', 'cv', 'yl', 'yv'].some((c) => zA[c].length);
    const CJ = AD.conjuntoHist && AD.conjuntoHist.deEquipo, usaCJ = conH && !!CJ;
    if (!p || (!g && k < 0 && !usaCJ)) return conH || sinH.length ? `<p class="nota">${Lg('Historial: s/d para estas condiciones por equipo.', 'History: n/a for these per-team conditions.')}</p>` : '';
    let cargando = false;
    const fila = (tid, rol, U0) => {
      let U = U0 || (AD.CP.ultimosDe ? AD.CP.ultimosDe(Number(tid), p.f, 100) : []);
      if (usaCJ && !U0) { const W = CJ(tid, p.f, 100); if (W == null) cargando = true; U = W || []; }
      const ok = (q) => {
        const ht = q.hl != null && q.hv != null; if (usaTiempos(g) && !ht) return null;
        const yo = q.yo != null ? q.yo : q.l === Number(tid);
        if (usaCJ) { const cf = yo ? q.col : q.cov, cc = yo ? q.cov : q.col, yf = yo ? q.aml : q.amv, yc = yo ? q.amv : q.aml;
          const [cH, cA, yH, yA] = rol === 'L' ? [cf, cc, yf, yc] : [cc, cf, yc, yf];
          if (!okCC(J(zA.co), cH + cA) || !okCC(J(zA.cl), cH) || !okCC(J(zA.cv), cA) || !okCC(J(zA.am), yH + yA) || !okCC(J(zA.yl), yH) || !okCC(J(zA.yv), yA)) return false; }
        const gf = yo ? q.gl : q.gv, gc = yo ? q.gv : q.gl, f1 = ht ? (yo ? q.hl : q.hv) : 0, c1 = ht ? (yo ? q.hv : q.hl) : 0;
        const c = rol === 'L' ? {h1: f1, a1: c1, h2: gf - f1, a2: gc - c1} : {h1: c1, a1: f1, h2: gc - c1, a2: gf - f1};
        const hh = c.h1 + c.h2, aa = c.a1 + c.a2, r = hh > aa ? 0 : hh === aa ? 1 : 2;
        return (k < 0 || RS(k).includes(r)) && okG(g, c);
      };
      const R = U.map(ok);
      const o = [5, 10, 20, 50, 100].map((n) => { const V = R.slice(0, n).filter((v) => v != null); return V.length >= Math.min(n, 5) ? [V.filter(Boolean).length, V.length] : null; });
      const T = R.filter((v) => v != null); o.todo = T.length ? [T.filter(Boolean).length, T.length] : null; return o;
    };
    /* referencia de la liga (orden 006): con datos reales, las ventanas cortas por equipo se equivocan más que el promedio de la competición */
    const LG0 = AD.conjuntoHist && AD.conjuntoHist.deLiga ? AD.conjuntoHist.deLiga(p.c, p.f) : null, LGT = LG0 && LG0.length >= 20 ? fila(null, 'L', LG0).todo : null;
    const FL = fila(x.l, 'L'), FV = fila(x.v, 'V'), nm = eq(x.t);
    /* calidad de la evidencia (orden 002): según cuántos partidos comparables tiene el lado con menos datos en la ventana de 20 */
    const calidad = (A, B) => { const n = Math.min(A[2] ? A[2][1] : A[1] ? A[1][1] : A[0] ? A[0][1] : 0, B[2] ? B[2][1] : B[1] ? B[1][1] : B[0] ? B[0][1] : 0);
      const [cl0, t] = n >= 20 ? ['a', Lg('Evidencia: buena', 'Evidence: good')] : n >= 10 ? ['m', Lg('Evidencia: media', 'Evidence: fair')] : n >= 5 ? ['b', Lg('Evidencia: débil', 'Evidence: weak')] : ['n', Lg('Evidencia: s/d', 'Evidence: n/a')];
      return ` <span class="bj-cal bj-cal-${cl0}" title="${esc(Lg(`El equipo con menos datos tiene ${n} partidos comparables (de 20). Buena: 20; media: 10 a 19; débil: 5 a 9.`, `The team with less data has ${n} comparable matches (of 20). Good: 20; fair: 10-19; weak: 5-9.`))}">${t}</span>`; };
    const celda = (c) => (c ? celdaFr(c) : `<td class="nd">${Lg('s/d', 'n/a')}</td>`);
    return `<div class="bj-ev"><p class="bj-evt">${Lg('¿Cuántas veces se cumplió?', 'How often did it happen?')}${calidad(FL, FV)}${cargando ? ` <small>(${Lg('cargando el historial de córners y tarjetas…', 'loading corners and cards history…')})</small>` : ''}${sinH.length ? ` <small>(${Lg('córners por tiempo y remates sin historial por equipo: no entran en la cuenta', 'corners by half and shots have no per-team history: not counted')})</small>` : ''} <small>${Lg('mirado desde el lugar de cada equipo en este partido', 'from each team\'s side in this match')}</small></p>
      <div class="tabla-scroll"><table class="bj-evtab"><thead><tr><th></th><th>${Lg('Últ. 5', 'Last 5')}</th><th>10</th><th>20</th><th>50</th><th>100</th></tr></thead><tbody>
      <tr><th>${crest(x.l)}${esc(nm[0] || '')}</th>${FL.map(celda).join('')}</tr><tr><th>${crest(x.v)}${esc(nm[1] || '')}</th>${FV.map(celda).join('')}</tr>
      <tr class="bj-evl"><th>${Lg('Promedio de la liga', 'League average')} <small>${Lg('365 días', '365 days')}</small></th><td colspan="5">${LGT ? `<b>${LGT[0]}/${LGT[1]}</b> <small>${pcT(LGT[0] / LGT[1])}</small>` : `<span class="nd">${Lg('s/d para esta competición', 'n/a for this competition')}</span>`}</td></tr>
      <tr class="bj-evm"><th>${Lg('Modelo AD', 'AD model')}</th><td colspan="5"><b>${pcT(x.p)}</b></td></tr></tbody></table></div>
      ${(() => { const c = FL[0]; if (!c || !AD.prob) return ''; const M = AD.prob.muestra(c[0], c[1]); return `<p class="bj-chica">${Lg(`<b>Ojo con la muestra chica:</b> ${c[0]} de ${c[1]} en los últimos ${c[1]} es compatible con una frecuencia real entre ${pcT(M.ic[0])} y ${pcT(M.ic[1])} (intervalo del 95 %). Cuantos más partidos, más confiable; y el próximo rival cambia el contexto.`, `<b>Small sample warning:</b> ${c[0]} of ${c[1]} in the last ${c[1]} is compatible with a true rate between ${pcT(M.ic[0])} and ${pcT(M.ic[1])} (95% interval). More matches mean more reliable; and the next opponent changes the context.`)}</p>`; })()}
      <p class="nota">${Lg('Medido con 2.838 partidos reales: los últimos 5 de un equipo se equivocan más que el promedio de la liga. Usalos como contexto, no como estimación.', 'Measured on 2,838 real matches: a team\'s last 5 miss more than the league average. Use them as context, not as an estimate.')}</p>
      ${usaCJ ? `<p class="nota">${Lg('Córners y amarillas: partidos terminados con estadísticas de los dos equipos (API-Football, base conjunta). Los partidos sin estadísticas no cuentan.', 'Corners and yellows: finished matches with stats for both sides (API-Football, joint base). Matches without stats are left out.')}</p>` : ''}
      <p class="nota">${Lg('Lo histórico es lo que pasó; el modelo estima este partido con la fuerza de ambos rivales. s/d = sin datos suficientes (por ejemplo, sin resultado del entretiempo).', 'History is what happened; the model estimates this match using both sides\' strength. n/a = not enough data (e.g. no half-time score).')}</p></div>`;
  }
  const nomG = (g) => normG(g).split('&').filter(Boolean).map(etq).join(Lg(' y ', ' and '));
  /* ejemplo de FAVIO (8-dic): Barça-City con 4 selecciones (cuota 4,20) y Villa-PSG con 2 (2,72) */
  const EJEMPLOS = {
    ej1: [{id: 575415, k: 0, co: 'o:8.5', c1: 'o:3.5', am: 'o:2.5', casa: 4.2}, {id: 575416, k: 2, co: 'u:10.5', casa: 2.72}],
    /* ticket de FAVIO (8-dic 02:20 UTC): 5 condiciones en Barça-City, X2 en Villa-PSG y gana Bayern */
    ej2: [{id: 575415, k: 3, g: 'btts&T:u:4.5', c1: 'u:7.5', co: 'u:14.5', casa: 3.4}, {id: 575416, k: 5, casa: 1.31}, {id: 575417, k: 0, casa: 1.16}],
    /* segundo ticket de FAVIO (8-dic 02:22 UTC): 4 partidos */
    ej3: [{id: 575415, k: 3, g: 'T:u:4.5&T:o:1.5'}, {id: 575417, k: 0, casa: 1.16}, {id: 575413, k: 0, casa: 1.2}, {id: 575414, k: 5, casa: 1.67}],
    /* orden V3.0 (8-dic 02:37 UTC): 4 partidos y 13 condiciones, cuota final de la casa 3,54 (28,25 %) */
    ej4: [{id: 575415, g: 'T:o:1.5', casa: 1.1}, {id: 575286, g: 'T:u:5.5&T:o:1.5', c1: 'o:2.5', co: 'u:14.5&o:3.5', casa: 1.67}, {id: 575416, k: 5, g: 'T:o:1.5&T:u:7.5', co: 'u:15.5', am: 'u:7.5', casa: 1.62}, {id: 575417, k: 0, g: 'T:o:1.5', casa: 1.19}]};
  const nomE = (id) => (S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || '?';
  function cargarEjemplo(cual) {
    const E0 = EJEMPLOS[cual] || EJEMPLOS.ej1, L = [];
    for (const e of E0) { const p = partido(e.id); if (!p) continue; L.push({k: -1, g: '', co: '', c1: '', c2: '', am: '', ...e, id: String(e.id), p: 1, t: `${nomE(p.l)} - ${nomE(p.v)}`, l: String(p.l), v: String(p.v), c: String(p.c)}); }
    if (!L.length) { alert(Lg('El ejemplo ya no está disponible: esos partidos no están en los datos.', 'The example is no longer available.')); return; }
    if (lee().length && !confirm(Lg('Esto reemplaza tu análisis actual por el ejemplo. ¿Seguir?', 'This replaces your current analysis with the example. Continue?'))) return;
    S.ui.bjVista = 'partidos'; pon(recalc(L)); if (!/^#jugada/.test(location.hash)) location.hash = 'jugada'; else AD.rerender(); barra(); pulso();
  }
  const btnEj = () => `<button type="button" class="btn bj-ej" data-bjej="ej1">${Lg('Ejemplo: Barça-City + Villa-PSG', 'Example: Barça-City + Villa-PSG')}</button><button type="button" class="btn bj-ej" data-bjej="ej2">${Lg('Ticket 1: 3 partidos, 7 condiciones', 'Ticket 1: 3 matches, 7 conditions')}</button><button type="button" class="btn bj-ej" data-bjej="ej3">${Lg('Ticket 2: 4 partidos, 6 condiciones', 'Ticket 2: 4 matches, 6 conditions')}</button><button type="button" class="btn bj-ej" data-bjej="ej4">${Lg('Ticket V3: 4 partidos, 13 condiciones (3,54)', 'Ticket V3: 4 matches, 13 conditions (3.54)')}</button>`;
  const recalc = (L) => { let cambio = false; for (const x of L) { const p = partido(x.id), A = items(x).filter((q) => q.on), q = !A.length ? 1 : p ? pI(p, A) : null; if (q == null && x.p !== null) { x.p = null; cambio = true; } if (q != null && !(Math.abs(q - x.p) <= 1e-9)) { x.p = q; cambio = true; } if (x.vivo) { const pv = !A.length ? 1 : p ? pIV(p, A, x.vivo) : null; if (pv !== x.pv) { x.pv = pv; cambio = true; } } else if (x.pv != null) { delete x.pv; cambio = true; } } if (cambio) pon(L); return L; };
  /* al menos k aciertos de n partidos independientes (vista de sistema) */
  const alMenos = (P) => (AD.prob ? AD.prob.alMenos(P) : alMenos0(P));
  const alMenos0 = (P) => { let d = [1]; for (const p of P) { const n = new Array(d.length + 1).fill(0); d.forEach((v, i) => { n[i] += v * (1 - p); n[i + 1] += v * p; }); d = n; } const o = []; let acc = 0; for (let k = d.length - 1; k >= 0; k--) { acc += d[k]; o[k] = acc; } return o; };
  /* cómo viene cada equipo: últimos 5 */
  function forma(tid, hasta) {
    const U = AD.CP.ultimosDe ? AD.CP.ultimosDe(Number(tid), hasta || new Date().toISOString(), 5) : [];
    if (!U.length) return '';
    return `<span class="bj-fm">${U.map((q) => { const gl = q.l === Number(tid) ? q.gl : q.gv, gc = q.l === Number(tid) ? q.gv : q.gl, r = gl > gc ? 'G' : gl === gc ? 'E' : 'P'; return `<i class="f${r}" title="${gl}-${gc}">${en() ? {G: 'W', E: 'D', P: 'L'}[r] : r}</i>`; }).join('')}</span>`;
  }

  /* ---------- acontecimientos de un partido (orden de FAVIO 8-dic): varios por partido, cada uno se activa o desactiva sin borrarlo ----------
     Cada partido guarda k (resultado) y listas g (goles), co (córners), c1 (córners del 1.er tiempo) y am (amarillas) con códigos unidos por '&'.
     x.off: claves 'campo|código' desactivadas. Todo cálculo usa solo las activas. */
  const SPL = (s0) => (s0 ? String(s0).split('&').filter(Boolean) : []);
  function items(x) {
    const o = [], off = x.off || [];
    if (x.k >= 0) o.push({campo: 'k', cod: String(x.k)});
    for (const c of ['g', 'co', 'c1', 'c2', 'am', 'cl', 'cv', 'yl', 'yv', 'sl', 'sv', 'tl', 'tv']) for (const cod of SPL(x[c])) o.push({campo: c, cod});
    o.forEach((q) => { q.key = q.campo + '|' + q.cod; q.on = !off.includes(q.key); });
    return o;
  }
  function arma(I) { const z = {k: -1, g: [], co: [], c1: [], c2: [], am: [], cl: [], cv: [], yl: [], yv: [], sl: [], sv: [], tl: [], tv: []}; for (const q of I) { if (q.campo === 'k') z.k = Number(q.cod); else z[q.campo].push(q.cod); } return z; }
  /* córners y amarillas POR EQUIPO (orden AD Live Analysis Builder, 8-dic): el total que falta sale del mismo modelo validado y se reparte
     entre los equipos con una binomial. Reparto previo de córners = 0,317 + 0,424 × (goles esperados del local / total), que aprende de lo
     que va con peso 20; amarillas = 0,590 − 0,223 × lo mismo, fijo (aprender empeoraba). Validado en 1.940 partidos de Wyscout con el minuto
     de cada córner: a los 45' Brier 0,162 contra 0,202 de extrapolar el ritmo del equipo; calibración a ±4 pts. Así total, local y visitante
     salen de UNA distribución conjunta y son coherentes entre sí. */
  function partirCC(p, tipo, V) {
    const P = PCC(), e = esper(p); if (!P || !e) return null; const co = tipo === 'co';
    const oL = Number(co ? V.coL : V.amL), oV = Number(co ? V.coV : V.amV); if (!Number.isFinite(oL) || !Number.isFinite(oV)) return null;
    const o = oL + oV, mu = co ? muCo(p) : muAm(p), r = co ? rCo(p) : rAm(p), t = Number(V.min) || 0, ef = Fr(tipo, t <= 45 ? t : 45 + (t - 45) * 0.9);
    const th = mu / r, sh = r + o, mrem = ef >= 1 ? 0 : (sh * th * (1 - ef)) / (1 + ef * th), D = mrem > 0 ? nb(mrem, sh, 45) : [1];
    const xs = e.eh / (e.eh + e.ea), s0 = co ? 0.317 + 0.424 * xs : 0.590 - 0.223 * xs, s = Math.max(0.05, Math.min(0.95, co ? (20 * s0 + oL) / (20 + o) : s0));
    return {D, s, o, oL, oV, mrem, s0};
  }
  function pPartido(p, tipo, cT, cL, cV, V) {
    if (!cT && !cL && !cV) return 1; const Z = partirCC(p, tipo, V); if (!Z) return null; let tot = 0;
    Z.D.forEach((pn, n) => { if (pn < 1e-13 || !okCC(cT, Z.o + n)) return; if (!cL && !cV) { tot += pn; return; } binP(n, Z.s).forEach((b, j) => { if (okCC(cL, Z.oL + j) && okCC(cV, Z.oV + n - j)) tot += pn * b; }); });
    return Math.max(0, Math.min(1, tot));
  }
  /* distribución de la cantidad final: 'T' total, 'L' local, 'V' visitante; suma 1 */
  function distCC(p, tipo, V, lado) {
    const Z = partirCC(p, tipo, V); if (!Z) return null; const base = lado === 'L' ? Z.oL : lado === 'V' ? Z.oV : Z.o, out = new Map();
    Z.D.forEach((pn, n) => { if (pn < 1e-13) return; if (lado === 'T') { out.set(Z.o + n, (out.get(Z.o + n) || 0) + pn); return; } binP(n, Z.s).forEach((b, j) => { const k = lado === 'L' ? Z.oL + j : Z.oV + n - j; out.set(k, (out.get(k) || 0) + pn * b); }); });
    return {base, P: out, Z};
  }
  const V00 = {min: 0, gl: 0, gv: 0, hl: 0, hv: 0, co: 0, coL: 0, coV: 0, am: 0, amL: 0, amV: 0, rl: 0, rv: 0, shL: 0, shV: 0, otL: 0, otV: 0};
  /* REMATES por equipo (pedido de FAVIO 8-dic): esperado previo = a + b × goles esperados propios + c × goles esperados del rival
     (1.940 partidos de Wyscout con el minuto de cada remate), escalado a la definición de API-Football (13,55 remates y 4,53 al arco por
     equipo en 2.372 partidos de la temporada); lo que falta, con el reparto por tramo de 15' y aprendiendo de lo que va (gamma-Poisson).
     Validado fuera de muestra (mitad de los partidos): remates a los 45' Brier 0,122 contra 0,141 de extrapolar el ritmo; al arco 0,132
     contra 0,162; calibración a ±3 pts. Remates y goles están relacionados: por eso un remate solo combina con condiciones del mismo tipo. */
  const REM = {sh: {b: [10.32, 2.15, -1.57], r: 15.74, k: 13.55 / 11.10, cdf: [0, 0.135, 0.288, 0.463, 0.624, 0.787, 1]}, ot: {b: [2.90, 1.17, -0.44], r: 19.11, k: 4.53 / 3.88, cdf: [0, 0.132, 0.287, 0.456, 0.619, 0.784, 1]}};
  function distRem(p, kind, lado, V) {
    const e = esper(p), Q = REM[kind]; if (!e) return null; const o = Number(V[(kind === 'sh' ? 'sh' : 'ot') + (lado === 'l' ? 'L' : 'V')]); if (!Number.isFinite(o)) return null;
    const x = lado === 'l' ? e.eh : e.ea, xo = lado === 'l' ? e.ea : e.eh, mu = Math.max(1, (Q.b[0] + Q.b[1] * x + Q.b[2] * xo) * Q.k), t = Math.min(90, Number(V.min) || 0);
    let ef = 1; for (let i = 1; i < BT.length; i++) if (t <= BT[i]) { ef = Q.cdf[i - 1] + (Q.cdf[i] - Q.cdf[i - 1]) * (t - BT[i - 1]) / 15; break; }
    const th = mu / Q.r, sh = Q.r + o, mrem = ef >= 1 ? 0 : (sh * th * (1 - ef)) / (1 + ef * th);
    return {o, mu, mrem, D: mrem > 0 ? nb(mrem, sh, 70) : [1]};
  }
  const pRem = (p, campo, c, V) => { const Z = distRem(p, campo[0] === 's' ? 'sh' : 'ot', campo[1], V); return Z ? Math.max(0, Math.min(1, Z.D.reduce((a, q, n) => a + (okCC(c, Z.o + n) ? q : 0), 0))) : null; };
  function pZ(p, z, V) {
    const RG = ['sl', 'sv', 'tl', 'tv'].filter((c) => z[c].length);
    if (RG.length) { const otros = z.k >= 0 || ['g', 'co', 'am', 'c1', 'c2', 'cl', 'cv', 'yl', 'yv'].some((c) => z[c].length);
      if (otros || RG.length > 1) return null;   /* remates + otra cosa del mismo partido: dependencia no medida todavía → conjunta no disponible */
      return pRem(p, RG[0], z[RG[0]].join('&'), V || V00); }
    const eqC = z.cl.length || z.cv.length, eqA = z.yl.length || z.yv.length, J = (a) => a.join('&');
    if (eqC && (z.c1.length || z.c2.length)) return null;   /* córners por tiempo + por equipo: sin modelo conjunto validado */
    const base = V ? pElecVivo(p, z.k, J(z.g), eqC ? '' : J(z.co), eqA ? '' : J(z.am), J(z.c1), V, J(z.c2)) : pElec(p, z.k, J(z.g), eqC ? '' : J(z.co), eqA ? '' : J(z.am), J(z.c1), J(z.c2));
    if (base == null) return null; const W = V || V00;
    const a = eqC ? pPartido(p, 'co', J(z.co), J(z.cl), J(z.cv), W) : 1, b = eqA ? pPartido(p, 'am', J(z.am), J(z.yl), J(z.yv), W) : 1;
    return a == null || b == null ? null : base * a * b;
  }
  const pI = (p, I) => pZ(p, arma(I), null);
  const pIV = (p, I, V) => (V && window.ADX && window.ADX.sinVivoCalc && window.ADX.sinVivoCalc() ? null : pZ(p, arma(I), V));
  function txtI(q, x) { const [l, v] = eq(x.t); if (/^(cl|cv|yl|yv|sl|sv|tl|tv)$/.test(q.campo)) return `${q.campo[1] === 'l' ? l : v}: ${etqCC({c: 'co', y: 'am', s: 'sh', t: 'ot'}[q.campo[0]], q.cod).replace(/^./, (m) => m.toLowerCase())}`; return q.campo === 'k' ? nomK(Number(q.cod), l, v) : q.campo === 'g' ? etq(normG(q.cod)) : etqCC(q.campo, q.cod); }
  /* partidos que están en la base pero sin % del modelo (por ejemplo, equipos con muy pocos datos): se muestran como s/d y no entran en el % conjunto */
  const conModelo = (x) => { const p = partido(x.id); return !!(p && p.m && p.m.p1 != null); };
  const activos = (L) => L.filter((x) => conModelo(x) && items(x).some((q) => q.on));
  const sinModelo = (L) => L.filter((x) => !conModelo(x) && items(x).some((q) => q.on));
  const resto = (x) => !!(x.g || x.co || x.c1 || x.c2 || x.am || x.cl || x.cv || x.yl || x.yv || x.sl || x.sv || x.tl || x.tv);
  const VERSION_M = 'AD Mi análisis v3 (2026-12-08)';
  /* un solo formato para todo (orden 8-dic, punto 5): % con 1 decimal y cuota teórica 1/p con 2 decimales; adentro se calcula sin redondear */
  const P1 = (x) => (x == null || !Number.isFinite(x) ? Lg('s/d', 'n/a') : x > 0 && x < 0.001 ? '<0,1%' : nf(100 * x, 1) + '%');
  const CT = (x) => (x == null || !(x > 0) ? '—' : nf(1 / x, 1 / x >= 100 ? 0 : 2));
  /* CUOTA ESPERABLE (pedido de FAVIO 8-dic): la cuota teórica 1/p bajada por el margen típico de las casas en ese tipo de mercado.
     Margen medido en las cuotas guardadas de Betano (API-Football, 21 partidos de Champions y Europa, 8-dic): 1X2 2,4–4,9 %, goles
     más/menos 4,9–6,8 % (553 líneas), ambos marcan 6,9–7,1 %, córners 6,7–7,1 % (607 líneas), tarjetas 6,7–7,1 % (175), resultado
     exacto 25,4–25,9 %. Rango = cuartiles 25–75 %. En combinadas el margen se acumula (se multiplica por cada condición). Remates por
     equipo: el proveedor no los ofrece; se usa el margen de córners como referencia. Es una ESTIMACIÓN, no la cuota real de una casa. */
  const MARG = {k: [0.024, 0.049], dc: [0.049, 0.068], g: [0.049, 0.068], btts: [0.069, 0.071], ex: [0.254, 0.259], co: [0.067, 0.071], am: [0.067, 0.071], sh: [0.067, 0.071]};
  const catQ = (q) => (q.campo === 'k' ? (Number(q.cod) >= 3 ? 'dc' : 'k') : q.campo === 'g' ? (/btts/.test(q.cod) ? 'btts' : /^[LV]:e:/.test(q.cod) ? 'ex' : 'g') : /^(co|c1|c2|cl|cv)$/.test(q.campo) ? 'co' : /^(am|yl|yv)$/.test(q.campo) ? 'am' : 'sh');
  function ceRango(p, Q) { if (p == null || !(p > 0) || p >= 0.999 || !Q || !Q.length) return null; let lo = 1, hi = 1; const exV = Q.some((q) => /^V:e:/.test(q.cod)); for (const q of Q) { if (exV && /^L:e:/.test(q.cod)) continue; const m = MARG[catQ(q)]; lo *= 1 + m[0]; hi *= 1 + m[1]; } return [Math.max(1.01, 1 / p / hi), Math.max(1.01, 1 / p / lo)]; }
  const CE = (p, Q, cls) => { const r = ceRango(p, Q); return r ? `<span class="ce${cls ? ' ' + cls : ''}" title="${Lg('Estimación: cuota teórica menos el margen típico de las casas en este tipo de mercado. No es la cuota real.', 'Estimate: fair odds minus typical bookmaker margin. Not a real price.')}">${Lg('cuota esperable', 'expected odds')} ≈ <b>${nf(r[0], 2)}–${nf(r[1], 2)}</b></span>` : ''; };
  const QL = (L0) => activos(L0 || lee()).flatMap((x) => items(x).filter((q) => q.on));
  const QX = (x) => items(x).filter((q) => q.on);
  const compN = (c) => { try { return AD.CP.comp ? AD.CP.comp(c).n : c; } catch (e) { return c; } };
  const fh = (f) => { if (!f) return ''; const d = new Date(f), loc = en() ? 'en-GB' : 'es-AR'; return `${d.toLocaleDateString(loc, {weekday: 'short', day: 'numeric', month: 'short'})} · ${d.toLocaleTimeString(loc, {hour: '2-digit', minute: '2-digit'})}`; };
  const estadoV = (q, V) => { if (!V) return ''; const fin0 = Number(V.min) >= 90; if (q.pv == null) return `<span class="ma-es sd">${Lg('sin datos', 'no data')}</span>`;
    if (q.pv >= 0.9995) return `<span class="ma-es ok">${fin0 ? Lg('finalizada: cumplida', 'final: won') : Lg('cumplida', 'fulfilled')}</span>`;
    if (q.pv <= 0.0005) return `<span class="ma-es no">${fin0 ? Lg('finalizada: no se cumplió', 'final: lost') : Lg('imposible', 'impossible')}</span>`;
    return `<span class="ma-es pe">${Lg('pendiente', 'pending')}</span>`; };

  /* confiabilidad del % de cada partido (pedido 8-dic): pocos partidos en la base, Elo entre ligas o valor casi por defecto */
  function confiab(p) {
    const m = p && p.m; if (!m) return {n: 'sd', t: Lg('sin datos del modelo', 'no model data')};
    const mot = [], nmin = Math.min(m.nl ?? 999, m.nv ?? 999);
    if (nmin < 20) mot.push(Lg(`pocos partidos en la base (${nmin})`, `few matches in the database (${nmin})`));
    if ([m.p1, m.px, m.p2].every((v, i) => Math.abs(v - [0.5, 0.25, 0.25][i]) < 0.005)) mot.push(Lg('% casi por defecto (50/25/25)', 'near-default % (50/25/25)'));
    if (m.mod === 'eloCL') mot.push(Lg('Elo entre ligas (experimental)', 'cross-league Elo (experimental)'));
    if (m.mod === 'resp') return {n: 'baja', t: Lg('sin modelo propio: cuotas previas de la casa sin margen', 'no own model: bookmaker pre-match odds without margin')};
    if (Math.min(m.p1, m.p2) < 0.06) mot.push(Lg('% extremo: revisarlo', 'extreme %: double-check it'));
    const baja = nmin < 20 || mot.length >= 3 || mot.some((z) => /defecto|default/.test(z));
    return {n: baja ? 'baja' : mot.length ? 'media' : 'alta', t: mot.join(' · ') || Lg('modelo con historial suficiente', 'model with enough history')};
  }
  const chipConf = (p) => { const c = confiab(p); return `<span class="ma-cf ${c.n}" title="${esc(c.t)}">${Lg('Confiabilidad', 'Reliability')}: <b>${{alta: Lg('alta', 'high'), media: Lg('media', 'medium'), baja: Lg('baja', 'low'), sd: 's/d'}[c.n]}</b><small>${esc(c.t)}</small></span>`; };

  /* cálculo de un partido: cada acontecimiento solo, cómo baja al sumarlos (con la relación real), redundantes e incompatibles */
  function sels(x, p) {
    const I = items(x), V = x.vivo && !validarV(x.vivo).length ? x.vivo : null;
    I.forEach((q) => { q.txt = txtI(q, x); q.p = p ? pI(p, [q]) : null; if (V) q.pv = p ? pIV(p, [q], V) : null; });
    let A = I.filter((q) => q.on);
    const J = !A.length ? 1 : p ? pI(p, A) : null;
    if (A.length > 1 && J != null) A.forEach((q) => {
      const sin = pI(p, A.filter((z) => z !== q)); q.sin = sin;
      if (J > 1e-12 && sin != null && Math.abs(sin - J) < 1e-9 && q.p != null && q.p < 1 - 1e-9) q.red = true;   // ya está incluida en las otras
      if (J <= 1e-12 && q.p > 1e-12 && sin != null && sin > 1e-12) q.inc = true;   // choca con otra
    });
    A.forEach((q) => { if (q.p != null && q.p <= 1e-12) q.imp = true; });
    A = A.filter((q) => !q.red).concat(A.filter((q) => q.red));   // las redundantes al final: no bajan nada
    let prev = 1; const acc = [];
    A.forEach((q) => { acc.push(q); q.acum = p ? pI(p, acc) : null; q.fac = prev > 0 && q.acum != null ? q.acum / prev : null; q.caida = q.acum != null && prev != null ? prev - q.acum : null; prev = q.acum; if (V) q.acumV = pIV(p, acc, V); });
    const ind = A.reduce((a, q) => a * (q.p == null ? 1 : q.p), 1);
    return {I, A, J, ind, V};
  }


  /* ---------- EN VIVO AUTOMÁTICO (FAVIO 8-dic: "no quiero escribir nada") ----------
     Lee la tabla pública 'vivo' de Supabase, que llena la función vivo-auto cada 5 minutos con football-data.org (estado y
     marcador; el plan gratis lo da con demora y sin minuto) y The Odds API (1X2 en vivo, mediana de casas). El minuto se
     estima con la hora de inicio. Si el usuario escribe a mano, manda lo suyo hasta que toque "Volver a automático". */
  const VA = new Map(); let vaHora = null, vaErr = null;
  const minEst = (r) => {
    if (r.minuto != null) return r.minuto;
    if (r.estado === 'FINISHED') return 120;
    if (r.estado === 'PAUSED') return 45;
    const el = (Date.now() - new Date(r.inicio).getTime()) / 60000; if (!(el > 0)) return 0;
    return el <= 47 ? Math.max(1, Math.round(el)) : Math.max(46, Math.min(95, Math.round(el - 17)));   // 15' de entretiempo y ~2' de descuento
  };
  const EST_V = new Set(['IN_PLAY', 'PAUSED', 'LIVE', 'FINISHED']);
  async function leerVivo() {
    const cfg = window.AD_CUENTAS_CONFIG; if (!cfg || !cfg.url || !cfg.clave || typeof fetch !== 'function') return;
    const L = lee(), ids = L.filter((x) => { const p = partido(x.id), t = p && p.f ? new Date(p.f).getTime() : NaN; return Date.now() > t - 15 * 60000 && Date.now() < t + 4 * 3600000; }).map((x) => Number(x.id)).filter(Number.isFinite);
    if (!ids.length) return;
    try {
      const r = await fetch(`${cfg.url}/rest/v1/vivo?select=*&id=in.(${ids.join(',')})`, {headers: {apikey: cfg.clave}});
      if (!r.ok) { vaErr = r.status; return; }
      const F = await r.json(); vaErr = null; vaHora = new Date(); F.forEach((f) => VA.set(String(f.id), f));
    } catch (e) { vaErr = 'red'; return; }
    const L2 = lee(); let cambio = false;
    for (const x of L2) {
      const r = VA.get(String(x.id)); if (!r || !EST_V.has(r.estado) || x.vivoManual || r.gl == null) continue;
      const v = Object.assign({}, x.vivo || {}, {min: minEst(r), gl: r.gl, gv: r.gv, auto: r.actualizado, estado: r.estado, minFuente: r.minuto != null ? 'fuente' : 'estimado'});
      if (r.hl != null && (v.min >= 45 || r.estado !== 'IN_PLAY')) { v.hl = r.hl; v.hv = r.hv; }
      if (JSON.stringify(v) !== JSON.stringify(x.vivo)) { x.vivo = v; cambio = true; }
    }
    if (cambio) { pon(recalc(L2)); const a = document.activeElement; if (/^#jugada/.test(location.hash) && !(a && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) AD.rerender(); else barra(); }
  }
  /* En vivo con API-Football (tabla pública vivo_af, la llena la función de Supabase cada minuto): minuto, marcador,
     córners y amarillas para recalcular cada condición de la boleta (FAVIO 8-dic 15:20 ART: "esto no se actualiza"). */
  const AF_VIVO = new Set(['1H', '2H', 'HT', 'ET', 'BT', 'P', 'LIVE', 'INT']), AF_FIN = new Set(['FT', 'AET', 'PEN']);
  let afHora = null, afErr = null;
  async function leerVivoAF() {
    const cfg = window.AD_CUENTAS_CONFIG, AX = window.ADX; if (!cfg || !cfg.url || !cfg.clave || !AX || !AX.idApiDeBase || typeof fetch !== 'function') return;
    const mapa = {}; for (const x of lee()) { let a = null; try { a = AX.idApiDeBase(x.id); } catch (e) { a = null; } if (a) mapa[a] = String(x.id); }
    const ids = Object.keys(mapa); if (!ids.length) return;
    let F; try { const r = await fetch(`${cfg.url}/rest/v1/vivo_af?select=id,estado,minuto,extra,gl,gv,hl,hv,rojas_l,rojas_v,corners_l,corners_v,stats,actualizado&id=in.(${ids.join(',')})`, {headers: {apikey: cfg.clave}}); if (!r.ok) { afErr = r.status; return; } F = await r.json(); afErr = null; afHora = new Date(); } catch (e) { afErr = 'red'; return; }
    const L2 = lee(); let cambio = false;
    for (const r of F) {
      if (!AF_VIVO.has(r.estado) && !AF_FIN.has(r.estado)) continue;
      const x = L2.find((q) => String(q.id) === mapa[r.id]); if (!x || x.vivoManual || r.gl == null) continue;
      const st = Array.isArray(r.stats) ? r.stats : [], dato = (k) => { const z = st.find((w) => w[0] === k); return z ? [Number(z[1]) || 0, Number(z[2]) || 0] : null; };
      const fin = AF_FIN.has(r.estado), min = fin ? 90 : r.estado === 'HT' ? 45 : Math.max(0, Math.min(120, Number(r.minuto) || 0));
      const v = Object.assign({}, x.vivo || {}, {min, gl: Number(r.gl), gv: Number(r.gv), auto: r.actualizado, estado: fin ? 'FINISHED' : r.estado === 'HT' ? 'PAUSED' : 'IN_PLAY', minFuente: 'fuente', fuente: 'API-Football'});
      if (r.hl != null && r.estado !== '1H') { v.hl = Number(r.hl); v.hv = Number(r.hv); }
      if (r.corners_l != null || r.corners_v != null) { v.co = (Number(r.corners_l) || 0) + (Number(r.corners_v) || 0); v.coL = Number(r.corners_l) || 0; v.coV = Number(r.corners_v) || 0; }
      const am = dato('Yellow Cards'); if (am) { v.am = am[0] + am[1]; v.amL = am[0]; v.amV = am[1]; }
      const xg = dato('expected_goals'), po = st.find((w) => w[0] === 'Ball Possession'); if (xg) { v.xgL = xg[0]; v.xgV = xg[1]; } if (po) { v.poL = parseInt(po[1], 10); v.poV = parseInt(po[2], 10); }
      const sh = dato('Total Shots'), ot = dato('Shots on Goal'); if (sh) { v.shL = sh[0]; v.shV = sh[1]; } if (ot) { v.otL = ot[0]; v.otV = ot[1]; }
      v.rl = Number(r.rojas_l) || 0; v.rv = Number(r.rojas_v) || 0;
      /* córners del 1.er tiempo: mientras se juega el 1.er tiempo (y en el entretiempo) son los que van; después quedan fijos */
      if ((r.estado === '1H' || r.estado === 'HT') && num(v.co)) v.co1 = v.co;
      if (JSON.stringify(v) !== JSON.stringify(x.vivo)) { x.vivo = v; cambio = true; }
    }
    if (cambio) { pon(recalc(L2)); const a = document.activeElement; if (/^#jugada/.test(location.hash) && !(a && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) AD.rerender(); else barra(); }
  }
  setInterval(leerVivo, 60000); setTimeout(leerVivo, 1500);
  setInterval(() => { if (!document.hidden) leerVivoAF(); }, 60000); setTimeout(leerVivoAF, 2500); window.addEventListener('hashchange', () => setTimeout(leerVivoAF, 300));
  /* lo que ya va de cada condición, con el dato en vivo */
  /* V18: cada condición contra lo que va del partido, sin probabilidades. true = ya se dio, false = ya no se puede dar, null = falta jugar,
     undefined = no hay dato para comprobarla. fin: el partido terminó en los 90 minutos. */
  function condicion(q, v, fin) {
    const g0 = Number(v.gl), g1 = Number(v.gv), ht = num(v.hl) && num(v.hv), seg = fin || Number(v.min) > 45 || v.estado === 'PAUSED';
    const cmp = (val, t, n, cerrado) => { if (val == null) return cerrado ? undefined : null;
      if (cerrado) return t === 'o' ? val > n : t === 'u' ? val < n : t === 'a' ? val >= n : val === n;
      return t === 'o' ? (val > n ? true : null) : t === 'a' ? (val >= n ? true : null) : t === 'u' ? (val >= n ? false : null) : (val > n ? false : null); };
    if (q.campo === 'k') return fin ? RS(Number(q.cod)).includes(g0 > g1 ? 0 : g0 === g1 ? 1 : 2) : null;
    if (q.campo === 'g') {
      const R = normG(q.cod).split('&').map((c) => {
        if (c === 'btts') return g0 > 0 && g1 > 0 ? true : fin ? false : null; if (c === 'nbtts') return g0 > 0 && g1 > 0 ? false : fin ? true : null;
        const d1 = ht ? [Number(v.hl), Number(v.hv)] : null;
        if (/^R[12]:/.test(c)) { const uno = c[1] === '1', r = c.slice(3), cer = uno ? seg : fin; if (!cer) return null; if (!d1) return undefined; const [a, b] = uno ? d1 : [g0 - d1[0], g1 - d1[1]]; return r === '1' ? a > b : r === 'X' ? a === b : a < b; }
        const [am, t, n0] = c.split(':'), n = Number(n0); if (!t) return undefined;
        if (am === 'H1') return cmp(d1 ? d1[0] + d1[1] : seg ? null : g0 + g1, t, n, seg);
        if (am === 'H2') return seg && !d1 ? (fin ? undefined : null) : cmp(d1 ? g0 + g1 - d1[0] - d1[1] : 0, t, n, fin);
        return cmp(am === 'T' ? g0 + g1 : am === 'L' ? g0 : g1, t, n, fin); });
      return R.includes(false) ? false : R.includes(undefined) ? undefined : R.includes(null) ? null : true; }
    const [t, n0] = String(q.cod).split(':'), n = Number(n0), D = (z) => (num(z) ? Number(z) : null);
    /* córners por tiempo: solo guardamos el último número visto con la página abierta, así que después del descanso no alcanza para comprobar */
    if (q.campo === 'c1') { if (!seg) return cmp(D(v.co), t, n, false); const r = cmp(D(v.co1), t, n, false); return r == null ? undefined : r; }
    if (q.campo === 'c2') return seg ? undefined : null;
    const m = {co: v.co, am: v.am, cl: v.coL, cv: v.coV, yl: v.amL, yv: v.amV, sl: v.shL, sv: v.shV, tl: v.otL, tv: v.otV};
    return q.campo in m ? cmp(D(m[q.campo]), t, n, fin) : undefined;
  }
  function vaVa(q, x) {
    const v = x.vivo; if (!v || !num(v.min)) return '';
    const g0 = Number(v.gl) || 0, g1 = Number(v.gv) || 0, ht = num(v.hl);
    const cuenta = (val, t, n, w) => { if (val == null) return ''; const tx = Lg(`van ${val} ${w}`, `${val} ${w} so far`);
      if (t === 'a') return val >= n ? `${tx} · <b class="ok">✓ ${Lg('ya se cumplió', 'already won')}</b>` : `${tx} · ${Lg('faltan', 'needs')} ${n - val}`;
      if (t === 'o') return val > n ? `${tx} · <b class="ok">✓ ${Lg('ya se cumplió', 'already won')}</b>` : `${tx} · ${Lg('faltan', 'needs')} ${Math.floor(n) + 1 - val}`;
      if (t === 'u') return val > n ? `${tx} · <b class="ko">✗ ${Lg('ya no se cumple', 'already lost')}</b>` : `${tx} · ${Lg('margen', 'room')} ${Math.ceil(n) - 1 - val}`;
      return tx; };
    if (q.campo === 'k') return Lg(`marcador ${g0}-${g1}`, `score ${g0}-${g1}`);
    if (q.campo === 'g') { const c = normG(q.cod); if (c === 'btts' || c === 'nbtts') return Lg(`marcador ${g0}-${g1}`, `score ${g0}-${g1}`);
      const [am, t, n0] = c.split(':'), n = Number(n0); if (!t) return '';
      const val = am === 'T' ? g0 + g1 : am === 'L' ? g0 : am === 'V' ? g1 : am === 'H1' ? (ht ? Number(v.hl) + Number(v.hv) : v.min <= 45 ? g0 + g1 : null) : (ht ? g0 + g1 - Number(v.hl) - Number(v.hv) : v.min <= 45 ? 0 : null);
      return cuenta(val, t, n, Lg('goles', 'goals')); }
    const [t, n0] = String(q.cod).split(':'), n = Number(n0);
    if (q.campo === 'co') return cuenta(num(v.co) ? Number(v.co) : null, t, n, Lg('córners', 'corners'));
    if (q.campo === 'c1') return cuenta(num(v.co1) ? Number(v.co1) : v.min <= 45 && num(v.co) ? Number(v.co) : null, t, n, Lg('córners en el 1.er tiempo', '1st-half corners'));
    if (q.campo === 'c2') return cuenta(num(v.co) && num(v.co1) && v.min > 45 ? Number(v.co) - Number(v.co1) : v.min <= 45 ? 0 : null, t, n, Lg('córners en el 2.º tiempo', '2nd-half corners'));
    if (q.campo === 'am') return cuenta(num(v.am) ? Number(v.am) : null, t, n, Lg('amarillas', 'yellows'));
    const vq = {cl: v.coL, cv: v.coV, yl: v.amL, yv: v.amV, sl: v.shL, sv: v.shV, tl: v.otL, tv: v.otV}[q.campo]; if (q.campo in {cl: 1, cv: 1, yl: 1, yv: 1, sl: 1, sv: 1, tl: 1, tv: 1}) return cuenta(num(vq) ? Number(vq) : null, t, n, {c: Lg('córners', 'corners'), y: Lg('amarillas', 'yellows'), s: Lg('remates', 'shots'), t: Lg('remates al arco', 'on target')}[q.campo[0]]);
    return '';
  }
  const cabVivo = (x) => { const v = x.vivo; if (!v || !num(v.min)) return ''; const fin = v.estado === 'FINISHED';
    return `<div class="bj-vv">${fin ? Lg('Terminado', 'Full time') : `<span class="bj-vv-d"></span>${Lg('En vivo', 'Live')} ${v.estado === 'PAUSED' ? Lg('entretiempo', 'half-time') : v.min + "'"}`} · <b>${v.gl}-${v.gv}</b>${num(v.co) ? ` · ${Lg('córners', 'corners')} ${v.co}${num(v.coL) ? ` (${v.coL}-${v.coV})` : ''}` : ''}${num(v.am) ? ` · ${Lg('amarillas', 'yellows')} ${v.am}` : ''}${v.rl || v.rv ? ` · ${Lg('rojas', 'reds')} ${v.rl}-${v.rv}` : ''} <small>${v.fuente ? esc(v.fuente) : ''}${v.auto ? ' · ' + new Date(v.auto).toLocaleTimeString(en() ? 'en-GB' : 'es-AR', {hour: '2-digit', minute: '2-digit'}) : ''}</small></div>`; };
  const enVivo = (x) => !!(x.vivo && x.pv != null);

  AD.jugada = {
    eleccion(id) { const x = lee().find((q) => String(q.id) === String(id)); return x ? x.k : -1; },
    leer: lee, total, pElec, pElecVivo, validarV, alMenos, okG, items, sels: (x) => sels(x, partido(x.id)), vaVa, condicion, verificar: (g) => verificar(g), guardados: () => leeG(), conModelo: (x) => conModelo(x), refrescar: () => leerVivoAF(), MAX,
    /* guarda la boleta armada en 'ad_analisis_guardados'; no repite la última si es la misma: 'ok' | 'ya' | 'no' */
    guardar() { const g = foto(lee()); if (!g.partidos.length) return 'no'; const G = leeG(), u = G[G.length - 1], f = (q) => q.partidos.map((z) => z.id + ':' + z.acontecimientos.map((a) => a.clave).sort()).sort().join(); if (u && f(u) === f(g)) return 'ya'; G.push(g); return ponG(G) ? 'ok' : 'no'; },
    poner(L) { pon(recalc(L.slice(0, MAX))); barra(); }, VERSION: VERSION_M,
    /* fuente única de goles para todas las pantallas (83 vs 84 %): la misma grilla del modelo, ajustada al 1X2 */
    golesModelo(p, cod) { return pElec(p, -1, cod); }
  };

  /* ---------- barra fija: siempre visible con selecciones, link directo a #jugada ---------- */
  /* objetivo que elige el usuario (FAVIO 8-dic: "ver con todas mis selecciones si llego a un 30 % o no") */
  const objetivo = () => { try { const v = Number(localStorage.getItem('ad_objetivo')); return v >= 1 && v <= 99 ? v : 30; } catch (e) { return 30; } };
  const estadoObj = (T) => { const o = objetivo() / 100; if (T == null) return {ok: false, t: Lg('conjunta no disponible para esta combinación (remates junto con otras condiciones del mismo partido)', 'joint not available for this combination')}; return T >= o ? {ok: true, t: Lg(`llegás al objetivo de ${objetivo()} %`, `you reach your ${objetivo()}% target`)} : {ok: false, t: Lg(`te faltan ${nf(100 * (o - T), 1)} pts para tu ${objetivo()} %`, `${nf(100 * (o - T), 1)} pts short of your ${objetivo()}%`)}; };
  /* Boleta flotante única (FAVIO 8-dic 12:33 ART): todas las selecciones, de varios partidos y de dentro de cada partido,
     en un solo lugar. "Ver" la despliega encima de la página, sin salir; después se pasa al análisis completo. */
  const CSS_BOLETA = `.ce{display:inline-block;font:600 12.5px Inter,sans-serif;color:#c4b5fd;background:#8b5cf61f;border:1px dashed #8b5cf680;border-radius:8px;padding:1px 7px;margin-top:2px;white-space:nowrap}.ce b{color:#ede9fe}.ce.ce-s{font-size:11.5px}.ma-row .ce{white-space:normal;max-width:100%;overflow-wrap:anywhere}.ce.ce-bar{font-size:12px}.ce-big{color:#c4b5fd!important}

#barraJug .bjh{max-height:min(68vh,620px);overflow:auto;overscroll-behavior:contain;margin:-8px -12px 8px;padding:12px 14px 6px;border-bottom:1px solid #1d3050;background:#0a1426}
#barraJug .bjh[hidden]{display:none}
.bjh-cab{display:flex;align-items:center;gap:8px;justify-content:space-between;position:sticky;top:-12px;background:#0a1426;padding:4px 0 8px;z-index:1}
.bjh-cab h2{font-size:17px;margin:0;display:flex;gap:8px;align-items:center}.bjh-cab h2 small{font-size:12px;background:#13233d;border-radius:8px;padding:2px 8px;color:#bcd}
.bjh-x{min-width:44px;min-height:44px;border-radius:10px;border:1px solid #2a3d5c;background:#0f1c33;color:#fff;font-size:20px;cursor:pointer}
.bjh-cb{display:flex;gap:6px;align-items:center;flex-wrap:nowrap}.bjh-b{min-height:44px;padding:0 10px;border-radius:10px;border:1px solid #2a3d5c;background:#0f1c33;color:#cfe;font-size:13px;font-weight:600;cursor:pointer}
@media (max-width:420px){.bjh-cab{flex-wrap:wrap}.bjh-cab h2{flex:1 1 100%}.bjh-cb{flex:1 1 100%;justify-content:flex-end}}
.bjh-pth{display:flex;align-items:flex-start;gap:8px;justify-content:space-between}.bjh-pth h3{flex:1;min-width:0}.bjh-del{flex:none;min-width:44px;min-height:40px;border-radius:9px;border:1px solid #5c2a2a;background:#2a0f14;color:#fca5a5;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.bjh-s .bjh-ed{grid-column:2/-1;display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12px;color:#8aa0c2}.bjh-s .bjh-ed button{min-width:52px;min-height:36px;gap:4px;font-size:15px}.bjh-s .bjh-ed button small{font-size:11px;color:#33EBFF}
.bjh-pt{border:1px solid #1d3050;border-radius:12px;padding:10px 10px 6px;margin:0 0 10px;background:#0d182c}
.bjh-pt h3{font-size:14px;margin:0 0 6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.bjh-pt h3 small{color:#8aa0c2;font-weight:400}
.bjh-pt .bj-cr{width:18px;height:18px;object-fit:contain;display:inline-block;vertical-align:middle}
.bjh-s{display:grid;grid-template-columns:44px 1fr auto auto 44px;gap:4px;align-items:center;border-top:1px solid #16263f;padding:4px 0;font-size:13px}
.bjh-s.off{opacity:.5}.bjh-s.off .bjh-et{text-decoration:line-through}
.bj-resp{display:inline-block;margin:4px 6px 0 0;font:600 11.5px Inter;padding:2px 8px;border-radius:8px;background:#F59E0B22;color:#fbbf24;border:1px solid #F59E0B66}
.cons{border:1px solid #2a3d5c;border-radius:14px;padding:12px 14px;margin:12px 0;background:#0d182c}.cons h3{margin:0 0 4px;font-size:15px}.cons-r{display:grid;grid-template-columns:32px 1fr 4.2em;gap:8px;align-items:center;margin:10px 0 2px}.cons-r input[type=checkbox]{width:22px;height:22px;accent-color:#33EBFF}.cons-r label{font-weight:600;font-size:14px}.cons-r output{text-align:right;font:800 16px Inter}.cons-r.off label{text-decoration:line-through;opacity:.55}.cons input[type=range]{width:100%;accent-color:#33EBFF;grid-column:2/4}
.cons-t{display:grid;grid-template-columns:1fr 1fr;gap:10px;border-top:1px solid #22304d;margin-top:10px;padding-top:10px}.cons-t small{display:block;color:#9fb3d4}.cons-t b{font:800 28px Montserrat,Inter,sans-serif}.cons-bar{display:flex;height:12px;border-radius:99px;overflow:hidden;margin:8px 0;background:#ef4444}.cons-bar i{display:block;background:#22C55E}
html:has(body.con-jugada){scroll-padding-bottom:150px}body.con-jugada main{padding-bottom:170px}
.bj-vv{font-size:12.5px;color:#ffd0d0;margin:4px 0 6px;font-weight:600}.bj-vv small{color:#8aa0c2;font-weight:400}.bj-vv-d{display:inline-block;width:8px;height:8px;border-radius:50%;background:#ef4444;margin-right:5px;box-shadow:0 0 6px #ef4444}.bj-va{color:#ffd36b}.bj-va .ok{color:#4ade80}.bj-va .ko{color:#f87171}
.bjh-s .bjh-ac{grid-column:2/-1;font-size:12px;color:#9fb3d4;display:flex;gap:10px;flex-wrap:wrap;margin-top:-2px}.bjh-s .bjh-ac b{color:#33EBFF}.bjh-s .bjh-ac .baja{color:#fbbf24}
.bjh-ley{display:grid;grid-template-columns:44px 1fr auto auto 44px;gap:4px;font-size:11px;color:#8aa0c2;padding:0 0 2px}.bjh-ley span:nth-child(3),.bjh-ley span:nth-child(4){text-align:right}
.bjh-s button{min-width:44px;min-height:40px;border-radius:9px;border:1px solid #2a3d5c;background:#0f1c33;color:#cfe;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.bjh-s .bjh-on[aria-pressed="true"]{background:#00e5ff22;border-color:#00e5ff88;color:#00e5ff}
.bjh-p{font-weight:700;color:#e6f7ff;text-align:right;min-width:52px}.bjh-c{color:#9fb0cc;font-size:12px;text-align:right;min-width:52px}
.bjh-pie{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:space-between;border-top:1px dashed #24395a;margin-top:4px;padding-top:6px;font-size:12.5px;color:#9fb0cc}.bjh-pie b{color:#00e5ff}
.bjh-tot{border:1px solid #00e5ff55;border-radius:12px;padding:10px 12px;background:linear-gradient(180deg,#0f2238,#0b1628);margin:0 0 8px}
.bjh-tg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bjh-tg div{background:#0a1426;border-radius:9px;padding:8px}.bjh-tg small{display:block;color:#8aa0c2;font-size:11.5px}.bjh-tg b{font-size:18px;color:#fff}.bjh-tg .t1 b{color:#00e5ff;font-size:22px}
.bjh-nota{font-size:11.5px;color:#8aa0c2;margin:6px 0 0}
.bjh-acc{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 6px}.bjh-acc .btn{flex:1 1 160px;justify-content:center;min-height:44px;display:inline-flex;align-items:center}
.bjh-sd{color:#f5b971}
.bj-ir{background:none;border:0;font:inherit;text-align:left;cursor:pointer}
#barraJug .bjp{max-height:min(50vh,460px);overflow:auto;overscroll-behavior:contain;margin:-8px -12px 8px;padding:10px 12px;border-bottom:1px solid #1d3050;background:#0a1426}
.bjp-h{display:flex;align-items:center;gap:8px;margin-bottom:6px}.bjp-h b{flex:1;font-size:15px}.bjp-h .btn{min-height:34px;padding:4px 10px;font-size:13px}
.sl-live{font:700 11px Inter;color:#4ade80;display:inline-flex;align-items:center;gap:4px}.sl-live i{width:7px;height:7px;border-radius:50%;background:#22C55E;box-shadow:0 0 6px #22C55E}
.sl-l{list-style:none;margin:0;padding:0}.sl-r{display:grid;grid-template-columns:1fr auto 34px;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #16263f}
.sl-t b{display:block;font-size:13.5px}.sl-t small{display:block;color:#8aa0c2;font-size:11.5px}.sl-t .bx-chip{display:inline-block;margin-top:2px;font-size:10.5px;padding:1px 6px;border-radius:6px}
.sl-p{text-align:right}.sl-p b{display:block;font:800 16px Inter}.sl-p small{display:block;color:#8aa0c2;font-size:11px}.sl-x{width:32px;height:32px;border-radius:50%;border:1px solid #2a3d5c;background:#0f1c33;color:#cfe;cursor:pointer}
.sl-d{display:inline-block;font:700 11.5px Inter;white-space:nowrap}.sl-d.up{color:#4ade80}.sl-d.dn{color:#f87171}.sl-d.eq{color:#94a3b8}
.sl-tot{margin-top:8px;padding:10px;border:1px solid #22C55E66;border-radius:12px;background:#22C55E10;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 10px}.sl-tot>span{flex:1 1 100%;font-weight:700}.sl-tot>b{font:800 26px Inter;color:#4ade80}.sl-tot small{color:#9fb3d4}.sl-tot>div{flex:1 1 100%}
.sl-acc{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.sl-acc .btn{flex:1;min-height:38px;font-size:13px;justify-content:center}
.sl-det{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12.5px;color:#cfe;background:#0f1c33;border:1px solid #1d3050;border-radius:10px;padding:6px 10px;margin:6px 0}.sl-det>b{flex:1 1 100%}
.bjh-an{display:block;font-size:11.5px;color:#9fb3d4}.bjh-s .bjh-an{grid-column:2/-1;order:1}.bjh-s .bjh-ed{order:2}.bjh-s .bjh-ac{order:3}.sl-ch{width:100%;max-width:420px;height:auto;display:block}.bx-chip.prov{background:#22C55E22;color:#86efac}
#barraJug.fab{flex-direction:row;left:auto!important;right:14px;width:auto;max-width:calc(100vw - 28px);padding:0;margin-bottom:12px;background:none!important;border:0!important;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;display:flex;gap:6px;align-items:center}.bj-fab{display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 14px 6px 8px;border-radius:16px;border:1px solid #22C55E88;background:#0B1730;color:#e8f2ff;box-shadow:0 8px 24px #000a;cursor:pointer;font:inherit;text-align:left;position:relative}.bj-fab:focus-visible,.bj-fab-lat:focus-visible{outline:2px solid #33EBFF;outline-offset:2px}.bj-fab-n{position:absolute;top:-9px;right:-9px;min-width:24px;height:24px;border-radius:99px;background:#22C55E;color:#04121f;font:800 13px Inter;display:grid;place-items:center;padding:0 6px;border:2px solid #0B1220}.bj-fab-t{display:flex;flex-direction:column;line-height:1.15}.bj-fab-t small{font-size:11px;color:#9fb3d1}.bj-fab-t b{font-size:20px;color:#4ade80}.bj-fab-v{font:700 13px Inter;color:#04121f;background:#33EBFF;border-radius:10px;padding:8px 10px;white-space:nowrap}.bj-fab-lat{min-width:40px;min-height:40px;border-radius:12px;border:1px solid #33EBFF55;background:#0B1730;color:#33EBFF;font-size:18px;cursor:pointer}body.con-jugada.con-fab main{padding-bottom:90px}
@media(min-width:1200px){#barraJug.fab{right:auto!important;left:14px!important}#barraJug.abierta{top:76px;bottom:0!important;display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;align-items:stretch!important;max-height:none}#barraJug.abierta .bj-ir{flex:none}#barraJug.abierta .bjh{flex:1 1 auto;max-height:none!important;min-height:0}}
@media(min-width:1200px){#barraJug.parcial{backdrop-filter:none;-webkit-backdrop-filter:none;background:#0B1220}#barraJug.parcial .bjp{position:fixed;right:12px;top:84px;width:340px;max-height:calc(100vh - 220px);margin:0;border:1px solid #22C55E66;border-radius:14px;box-shadow:0 10px 30px #0008;z-index:60}body.con-slip-lat main{padding-right:360px}}
@media(min-width:900px){#barraJug.abierta{left:auto;right:16px;width:440px;border:1px solid #00e5ff55;border-radius:14px 14px 0 0}}
`;
  const CSS_LIVE = `.ma-tp{margin:12px 0;overflow-x:auto;max-width:100%;contain:inline-size}.ma-tp table{width:100%;border-collapse:collapse;font-size:14px}.ma-tp th{font-size:12px;color:#9fb3d4;text-align:right;padding:6px 8px;border-bottom:1px solid #2a3d5c;font-weight:600;white-space:nowrap}.ma-tp td{text-align:right;padding:6px 8px;border-bottom:1px solid #16263f;white-space:nowrap}.ma-tp th:nth-child(2),.ma-tp td:nth-child(2){text-align:left;white-space:normal}.ma-tp td:first-child,.ma-tp th:first-child{text-align:left;color:#8aa0c2;width:2em}.ma-tp td small{color:#8aa0c2}.ma-tp .ma-tp-pt td{text-align:left;font-weight:700;color:#fff;background:#0f1c33;padding-top:10px}.ma-tp .ma-tp-pt .bj-cr{width:18px;height:18px;vertical-align:middle;object-fit:contain}.ma-tp .ma-tp-cj td{background:#0b1a30;font-weight:600}.ma-tp .ma-tp-ac b{color:#33EBFF}.ma-tp .ma-tp-b{color:#fbbf24}.ma-tp .ma-tp-tot td{font-weight:800;font-size:15px;border-top:2px solid #33EBFF}
.e1{margin:10px 0}.e1-h{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.e1-sc{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;text-align:center;margin:8px 0}.e1-sc b{font:800 34px Montserrat,Inter,sans-serif}.e1-sc span{font-weight:700}
.e1-t{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:6px 0 10px}.e1-t button{flex:none;min-height:38px;padding:4px 14px;border-radius:99px;border:1px solid #2a3d5c;background:#0f1c33;color:#cfe;font:600 14px Inter;cursor:pointer}.e1-t button[aria-pressed=true]{background:#1e3a5c;color:#fff;border-color:#33EBFF}
.e1-f{margin:8px 0}.e1-l{display:flex;justify-content:space-between;font-size:15px}.e1-l b{font:800 18px Inter}.e1-b{height:9px;border-radius:99px;background:#1E293B;overflow:hidden;margin-top:4px}.e1-b i{display:block;height:100%;border-radius:99px}
.e1-k{display:grid;grid-template-columns:1fr 1fr;gap:10px;border-top:1px solid #22304d;margin-top:10px;padding-top:10px}.e1-k small{display:block;color:#9fb3d4}.e1-k b{font:800 22px Inter}
.bj-resp{display:inline-block;margin:4px 6px 0 0;font:600 11.5px Inter;padding:2px 8px;border-radius:8px;background:#F59E0B22;color:#fbbf24;border:1px solid #F59E0B66}
.lv-t th,.lv-t td{white-space:normal!important;padding:6px 5px;vertical-align:top}.lv-2 td:last-child{min-width:42%}.lv-p{list-style:none;padding:0}.lv-p li{display:block!important;margin:4px 0}
.e1 .nota{overflow-wrap:anywhere}
.lb-t td:first-child{min-width:9em}.lb-add{min-width:36px;min-height:34px;border-radius:10px;border:1px solid #33EBFF66;background:#0f1c33;color:#33EBFF;font:800 17px Inter;cursor:pointer}.lb-add.on{background:#33EBFF;color:#04121f}.lb-d .lb-add{min-height:28px;min-width:30px;font-size:14px;margin-top:2px}.lb-e{font:600 12px Inter;padding:2px 7px;border-radius:8px;white-space:nowrap}.lb-e.ok{background:#22C55E22;color:#4ade80}.lb-e.ko{background:#ef444422;color:#f87171}.lb-e.pe{background:#33EBFF14;color:#9fdcff}.lb-e.sd{color:#8aa0c2}.lb-h4{margin:12px 0 4px;font-size:14px;font-weight:700;cursor:pointer;padding:6px 0}.lb-dd{border-top:1px solid #22304d}.lb-k{grid-template-columns:repeat(4,1fr)}.lb-k b{font-size:18px}.lb-mi b{display:inline-block;min-width:1.6em;border-radius:99px;background:#33EBFF;color:#04121f;margin-left:4px}.lb-tw{overflow-x:auto;contain:inline-size}.ad-cta{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:12px 0;padding:14px 16px;border-radius:16px;border:1px solid #22C55E88;background:linear-gradient(135deg,#0f2a1f,#0B1730 70%);box-shadow:0 6px 20px #0006}.ad-cta-ic{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:#22C55E;color:#04121f;font:800 22px Inter;flex:none}.ad-cta-tx{flex:1 1 220px;min-width:0}.ad-cta-tx b{display:block;font-size:18px;color:#eafff2}.ad-cta-tx small{display:block;color:#a7c4b5;font-size:13px;margin-top:2px}.ad-cta-bs{display:flex;gap:8px;flex-wrap:wrap}.ad-cta-b{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:12px;background:#22C55E;color:#04121f;font:800 15px Inter;text-decoration:none;border:0;cursor:pointer}.ad-cta-b.sec{background:transparent;color:#4ade80;border:1px solid #22C55E88}#cs-desde.cs-desde-chico{opacity:.85;transform:scale(.97);transform-origin:left}.e1-pk{margin:10px 0}.e1-pk>small{display:block;color:#9fb3d1;font-size:12px;margin-bottom:6px}.e1-pk>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.e1-pb{display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:auto auto;align-items:center;gap:0 8px;padding:8px 10px;border-radius:12px;border:1px solid #33EBFF44;background:#0f1c33;color:#e8f2ff;cursor:pointer;text-align:left;font:inherit;min-height:52px}.e1-pb b{grid-row:1/3;font:800 16px Inter;color:#33EBFF}.e1-pb span{font:700 15px Inter}.e1-pb small{grid-column:2;font-size:11px;color:#9fb3d1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.e1-pb i{grid-column:3;grid-row:1/3;font-style:normal;font:800 18px Inter;color:#33EBFF}.e1-pb.on{background:#33EBFF;color:#04121f;border-color:#33EBFF}.e1-pb.on b,.e1-pb.on i,.e1-pb.on small{color:#04121f}.lb-cv{display:inline-block;margin-top:3px;font:600 11px Inter;color:#fbbf24;background:#fbbf2414;border-radius:6px;padding:1px 6px;white-space:nowrap}.lb-cv b{color:#fde68a}.lb-cv.sus{color:#8aa0c2;background:#94a3b814}.lb-mias{border:1px solid #22C55E55;border-radius:12px;padding:8px 10px;margin:0 0 10px;background:#22C55E0d}.lb-mias h3{margin:0 0 4px;font-size:15px}.lb-mias .bx-chip{font-size:10.5px;padding:1px 6px;border-radius:6px;display:inline-block}.bx-chip.ok{background:#22C55E22;color:#4ade80}.bx-chip.ko{background:#ef444422;color:#f87171}.bx-chip.des,.bx-chip.pen{background:#33EBFF14;color:#9fdcff}.bx-chip.sd{background:#94a3b822;color:#cbd5e1}
@media(max-width:600px){.lb-k{grid-template-columns:1fr 1fr}.lb-t th:nth-child(3),.lb-t td:nth-child(3),.lb-t th:nth-child(4),.lb-t td:nth-child(4){display:none}.lb-tb th:nth-child(6),.lb-tb td:nth-child(6){display:none}.lb-t td:first-child{min-width:0}.lb-e{padding:2px 4px;font-size:11px}}
@media(max-width:600px){.lv-1 th:nth-child(3),.lv-1 td:nth-child(3){display:none}.lv-t{font-size:13px}}`;
  function estilosLive() { if (document.getElementById('cssLive')) return; const st = document.createElement('style'); st.id = 'cssLive'; st.textContent = CSS_LIVE; document.head.appendChild(st); }
  function estilosBoleta() { if (document.getElementById('cssBoleta')) return; const st = document.createElement('style'); st.id = 'cssBoleta'; st.textContent = CSS_BOLETA; document.head.appendChild(st); }
  /* cuota de la casa del total: solo si cada partido tiene la suya (una selección con cuota o la combinada que escribió el usuario) */
  function casaTotal(A) { let c = 1, falta = 0; for (const x of A) { const q = casaB(x); if (q && q.c > 1) c *= q.c; else falta++; } return {c: falta ? null : c, falta}; }
  /* Tabla a la vista en Mi análisis (FAVIO 8-dic 14:45 ART): cada selección con su % AD y cuota de la casa, la conjunta de cada
     partido y el total, y cuánto baja el % a cada paso. Mismo cálculo que la boleta: dentro del partido juntas, entre partidos independientes. */
  /* Constructor (boceto de FAVIO 8-dic): un deslizador y un check por partido, arranca en la conjunta AD (en vivo si hay datos);
     se mueve para probar escenarios "¿y si...?" sin tocar lo guardado. Total = producto (partidos independientes). */
  function constructor(A) {
    if (!A.length) return '';
    return `<div class="cons" data-cons="1"><h3>${Lg('Constructor de probabilidad', 'Probability builder')}</h3><p class="nota" style="margin:0">${Lg('Arranca con la conjunta AD de cada partido. Mové el deslizador para probar otro valor o destildá un partido para sacarlo. No cambia tu boleta.', 'Starts at each match AD joint. Move the slider to try another value or untick a match. Does not change your slip.')}</p>
      ${A.map((x, i) => { const v = Math.round(1000 * pe(x)) / 10, nm = eq(x.t); return `<div class="cons-r"><input type="checkbox" checked data-consok="${i}" aria-label="${Lg('Incluir', 'Include')}"><label>${esc(nm[0] || '')} - ${esc(nm[1] || '')}${enVivo(x) ? ` <small style="color:#ffd0d0">${Lg('en vivo', 'live')}</small>` : ''}</label><output data-consv="${i}">${nf(v, 1)}%</output><input type="range" min="0" max="100" step="0.1" value="${v}" data-consr="${i}" aria-label="${Lg('Probabilidad', 'Probability')}"></div>`; }).join('')}
      <div class="cons-t"><div><small>${Lg('Cumplimiento total', 'Total success')}</small><b class="pos" data-consc="1">—</b></div><div><small>${Lg('Incumplimiento', 'Failure')}</small><b class="neg" data-consi="1">—</b></div></div>
      <div class="cons-bar"><i data-consb="1" style="width:0"></i></div><p class="nota" data-consn="1"></p></div>`;
  }
  function consCalc(box) {
    let T = 1, n = 0; box.querySelectorAll('.cons-r').forEach((r) => { const ok = r.querySelector('[data-consok]').checked, rg = r.querySelector('[data-consr]'), v = Number(rg.value) / 100; r.classList.toggle('off', !ok); r.querySelector('[data-consv]').textContent = nf(100 * v, 1) + '%'; rg.disabled = !ok; if (ok) { T *= v; n++; } });
    if (!n) T = null;
    box.querySelector('[data-consc]').textContent = T == null ? '—' : nf(100 * T, 1) + '%'; box.querySelector('[data-consi]').textContent = T == null ? '—' : nf(100 - 100 * T, 1) + '%';
    box.querySelector('[data-consb]').style.width = (T == null ? 0 : 100 * T) + '%';
    box.querySelector('[data-consn]').textContent = T == null ? Lg('Elegí al menos un partido.', 'Pick at least one match.') : Lg(`Partidos incluidos: ${n}. Cuota teórica ${CT(T)}. Entre partidos se asume independencia. Estimación, no garantía.`, `Matches included: ${n}. Fair odds ${CT(T)}.`);
  }
  document.addEventListener('input', (e) => { const b = e.target.closest && e.target.closest('[data-cons="1"]'); if (b) consCalc(b); });
  document.addEventListener('change', (e) => { const b = e.target.closest && e.target.closest('[data-cons="1"]'); if (b) consCalc(b); });
  new MutationObserver(() => { document.querySelectorAll('[data-cons="1"]:not([data-hecho])').forEach((bx) => { bx.setAttribute('data-hecho', '1'); consCalc(bx); }); }).observe(document.documentElement, {childList: true, subtree: true});
  function tablaPasos(L, A, T) {
    let acc = 1, accC = 1, accCok = true; const filas = [];
    for (const x of A) {
      const p = partido(x.id), I = items(x), ON = I.filter((q) => q.on), nm = eq(x.t), acc0 = acc; let prev = acc0;
      const ev = enVivo(x), pf = (Q) => (p ? (ev ? pIV(p, Q, x.vivo) : pI(p, Q)) : null);
      filas.push(`<tr class="ma-tp-pt"><td colspan="7">${crest(x.l)}${esc(nm[0] || '')} <small>vs</small> ${crest(x.v)}${esc(nm[1] || '')}${p ? ` <small>· ${esc(compN(p.c))} · ${esc(fh(p.f))}</small>` : ''}${tagResp(p)}${cabVivo(x)}</td></tr>`);
      ON.forEach((q, j) => {
        const v0 = p ? pI(p, [q]) : null, v = pf([q]), pj = pf(ON.slice(0, j + 1)), cq = cuotaSel(x, q), vv = ev ? vaVa(q, x) : '';
        if (cq) accC *= cq.c; else accCok = false;
        const a = pj == null ? null : acc0 * pj, baja = a == null ? null : prev - a; if (a != null) prev = a;
        filas.push(`<tr><td>${j + 1}</td><td>${esc(txtI(q, x))}${vv ? `<br><small class="bj-va">${vv}</small>` : ''}</td><td><b>${P1(v)}</b><small> · ${CT(v)}</small><br>${CE(v, [q])}${ev ? `<br><small>${Lg('en vivo · previo', 'live · pre-match')} ${P1(v0)}</small>` : ''}</td><td>${cq ? nf(cq.c, 2) + `<small> · ${P1(1 / cq.c)}</small>` : '—'}</td><td class="ma-tp-ac"><b>${P1(a)}</b><small> · ${CT(a)}</small></td><td class="${baja > 1e-9 ? 'ma-tp-b' : ''}">${baja == null ? '—' : baja > 1e-9 ? '↓ ' + nf(100 * baja, 1) + ' pts' : Lg('no baja', 'no drop')}</td><td>${accCok ? nf(accC, 2) : '—'}</td></tr>`);
      });
      const cb = casaB(x);
      filas.push(`<tr class="ma-tp-cj"><td></td><td>${Lg('Conjunta del partido', 'Match joint')}</td><td><b>${P1(pe(x))}</b><small> · ${CT(pe(x))}</small><br>${CE(pe(x), QX(x))}${enVivo(x) ? `<br><small>${Lg('en vivo · previo', 'live · pre-match')} ${P1(x.p)}</small>` : ''}</td><td>${cb ? nf(cb.c, 2) + `<small> · ${P1(1 / cb.c)}</small>` : `<small>${Lg('combinada: s/d', 'combined: n/a')}</small>`}</td><td class="ma-tp-ac"><b>${P1(acc0 * pe(x))}</b></td><td></td><td></td></tr>`);
      acc *= pe(x);
    }
    if (!filas.length) return '';
    const ct = casaTotal(A);
    estilosLive(); return `
    <div class="ma-tp"><h2 style="font-size:16px;margin:0 0 6px">${Lg('Paso a paso: cada selección y cómo baja tu %', 'Step by step: each pick and how your % drops')}</h2><table><thead><tr><th>#</th><th>${Lg('Selección', 'Pick')}</th><th>${Lg('% AD sola · cuota teórica', 'AD % alone · fair odds')}</th><th>${Lg('Cuota casa · implícito', 'Book odds · implied')}</th><th>${Lg('Acumulado AD · cuota teórica', 'AD running · fair odds')}</th><th>${Lg('Cuánto baja', 'Drop')}</th><th>${Lg('Casa acumulada', 'Book running')}</th></tr></thead><tbody>${filas.join('')}
    <tr class="ma-tp-tot"><td></td><td>${Lg('TOTAL de la boleta', 'Slip TOTAL')}</td><td></td><td>${ct.c ? nf(ct.c, 2) + `<small> · ${P1(1 / ct.c)}</small>` : `<small>${Lg('falta la combinada de', 'missing combined odds for')} ${ct.falta}</small>`}</td><td class="ma-tp-ac"><b>${P1(T)}</b><small> · ${CT(T)}</small><br>${CE(T, QL())}</td><td></td><td></td></tr></tbody></table>
    ${constructor(A)}
    <p class="nota">${Lg('"Acumulado" = probabilidad de que se cumpla todo hasta esa fila. Dentro de un partido las condiciones se calculan juntas (por eso a veces baja poco o nada); entre partidos se multiplican. "Casa acumulada" multiplica las cuotas sueltas de la casa: la combinada real del mismo partido suele ser más baja. Estimación, no garantía.', '"Running" = probability that everything up to that row happens. Within a match conditions are computed jointly; across matches they multiply. "Book running" multiplies single odds. Estimate, not a guarantee.')}</p></div>`;
  }
  /* edición de cada condición desde la hoja (FAVIO 9-dic): ‹ › mueve la línea, ⇅ cambia más/menos, muestra el % AD nuevo */
  const KORD = [0, 3, 1, 5, 2, 4];
  function codEd(campo, cod, op) {
    if (campo === 'k') { const j = KORD.indexOf(Number(cod)); if (j < 0 || op === 'sw') return null; return String(KORD[(j + (op === '+' ? 1 : KORD.length - 1)) % KORD.length]); }
    if (campo === 'g' && (cod === 'btts' || cod === 'nbtts')) return op === 'sw' ? (cod === 'btts' ? 'nbtts' : 'btts') : null;
    const m = /^(.*?)(o|u|a|e):(\d+(?:\.5)?)$/.exec(cod); if (!m) return null;
    const [, pre, t, nS] = m, n = Number(nS);
    if (op === 'sw') { const T2 = {o: 'u', u: 'o'}[t]; return T2 ? pre + T2 + ':' + nS : null; }
    const d = op === '+' ? 1 : -1, n2 = n + d, min = t === 'a' ? 1 : t === 'e' ? 0 : 0.5;
    if (n2 < min || n2 > 30) return null; return pre + t + ':' + (Number.isInteger(n2) ? String(n2) : n2.toFixed(1));
  }
  const etqEd = (campo, c2) => { if (c2 == null) return ''; if (campo === 'k') return ['1', 'X', '2', '1X', '12', 'X2'][Number(c2)] + ' '; if (c2 === 'btts' || c2 === 'nbtts') return (c2 === 'btts' ? Lg('sí', 'yes') : 'no') + ' '; const m = /(o|u|a|e):(\d+(?:\.5)?)$/.exec(c2); return m ? `${{o: Lg('más', 'over'), u: Lg('menos', 'under'), a: '≥', e: '='}[m[1]]} ${String(m[2]).replace('.', en() ? '.' : ',')} ` : ''; };
  function edBtns(i, q, x, p, cm, ev) {
    const arg = (op) => `${i}|${q.campo}|${q.cod}|${op}`, ops = ['-', 'sw', '+'].filter((op) => codEd(q.campo, q.cod, op) != null);
    if (!ops.length) return '';
    const pv = (op) => { if (!cm || !p) return ''; const c2 = codEd(q.campo, q.cod, op); try { const v = ev ? pIV(p, [{campo: q.campo, cod: c2}], x.vivo) : pI(p, [{campo: q.campo, cod: c2}]); return v == null ? '' : ` ${P1(v)}`; } catch (e) { return ''; } };
    const ic = {'-': '‹', '+': '›', sw: '⇅'}, tt = {'-': q.campo === 'k' ? Lg('Resultado anterior', 'Previous result') : Lg('Bajar la línea', 'Lower the line'), '+': q.campo === 'k' ? Lg('Resultado siguiente', 'Next result') : Lg('Subir la línea', 'Raise the line'), sw: Lg('Cambiar más / menos', 'Swap over / under')};
    return `<span class="bjh-ed"><small>${Lg('Editar', 'Edit')}:</small>${ops.map((op) => `<button type="button" data-bjed="${esc(arg(op))}" title="${tt[op]}" aria-label="${tt[op]}${pv(op)}">${ic[op]}<small>${etqEd(q.campo, codEd(q.campo, q.cod, op))}${pv(op).trim()}</small></button>`).join('')}</span>`;
  }
  function textoBoleta(A, T) {   /* compartir: solo condiciones y % AD, sin importes */
    const out = [Lg('Mi boleta AD · AnalyticData', 'My AD slip · AnalyticData')];
    A.forEach((x) => { const p = partido(x.id), nm = eq(x.t), ev = enVivo(x), cm = conModelo(x); out.push(''); out.push(`${nm[0] || ''} vs ${nm[1] || ''}${ev && x.vivo ? ` (${x.vivo.min}')` : ''}`);
      items(x).filter((q) => q.on).forEach((q) => { let v = null; try { v = cm && p ? (ev ? pIV(p, [q], x.vivo) : pI(p, [q])) : null; } catch (e) { v = null; } out.push(`• ${txtI(q, x)}: ${v == null ? 's/d' : P1(v)} AD`); }); });
    out.push(''); out.push(`${Lg('Total AD', 'AD total')}: ${P1(T)} · ${Lg('cuota teórica', 'fair odds')} ${CT(T)}`);
    out.push(Lg('Estimación, no garantía.', 'Estimate, not a guarantee.')); out.push(location.origin + location.pathname + '#boleta');
    return out.join('\n');
  }
  function hojaBoleta(L, A, T) {
    const enJ = /^#jugada/.test(location.hash), nSel = A.reduce((s0, x) => s0 + items(x).filter((q) => q.on).length, 0);
    /* acumulado (FAVIO 8-dic): cómo baja el % total a medida que se suma cada condición, en el orden de la boleta */
    let acc = 1, accC = 1, accCok = true;
    const filas = L.map((x, i) => {
      const p = partido(x.id), I = items(x); if (!I.length) return '';
      const nm = eq(x.t), cm = conModelo(x), ev = enVivo(x), pc = cm ? pe(x) : null, cb = casaB(x), ON = I.filter((q) => q.on), cuenta = !!(cm && p && A.includes(x)), acc0 = acc;
      let prev = acc0;
      const sel = I.map((q) => { const v0 = cm && p ? pI(p, [q]) : null, v = cm && p && ev ? pIV(p, [q], x.vivo) : v0, cq = cuotaSel(x, q), arg = `${i}|${q.campo}|${q.cod}`, vv = ev ? vaVa(q, x) : '';
        let ac = '';
        if (ev && (vv || v0 != null)) ac = `<span class="bjh-ac">${vv ? `<span class="bj-va">${vv}</span>` : ''}<span>${Lg('previo', 'pre-match')} ${P1(v0)}</span></span>`;
        if (cuenta && q.on) { const j = ON.indexOf(q), pj = ev ? pIV(p, ON.slice(0, j + 1), x.vivo) : pI(p, ON.slice(0, j + 1)); if (pj != null) { const a = acc0 * pj, baja = prev - a; prev = a; if (cq) accC *= cq.c; else accCok = false;
          ac += `<span class="bjh-ac">${Lg('Acumulado', 'Running total')}: <b>${P1(a)}</b> <span>${Lg('cuota teórica', 'fair odds')} ${CT(a)}</span>${baja > 1e-9 ? `<span class="baja">↓ ${nf(100 * baja, 1)} pts</span>` : `<span>${Lg('no baja: ya estaba cubierta', 'no drop: already covered')}</span>`}${accCok ? `<span>${Lg('casa acumulada', 'book running')} ${nf(accC, 2)}</span>` : ''}</span>`; } }
        return `<div class="bjh-s${q.on ? '' : ' off'}"><button type="button" class="bjh-on" data-bjon="${esc(arg)}" aria-pressed="${q.on}" aria-label="${q.on ? Lg('Desactivar', 'Turn off') : Lg('Activar', 'Turn on')}">${q.on ? CHECK : ''}</button>
          <span class="bjh-et">${esc(txtI(q, x))}</span><span class="bjh-p" title="${Lg('Probabilidad AD de esta condición sola', 'AD probability of this condition alone')}">${v == null ? `<span class="bjh-sd">s/d</span>` : P1(v)}</span>
          ${(() => { const a = pAntes(x, q); return a && a.p != null ? `<span class="bjh-an">${Lg('al elegir', 'when picked')} ${P1(a.p)} ${flecha(a.p, v)}</span>` : ''; })()}<span class="bjh-c" title="${Lg('Cuota de la casa', 'Bookmaker odds')}">${cq ? nf(cq.c, 2) : '—'}</span><button type="button" data-bjq="${esc(arg)}" aria-label="${Lg('Quitar', 'Remove')}">${TACHO}</button>${edBtns(i, q, x, p, cm, ev)}${ac}</div>`; }).join('');
      if (cuenta) acc *= pe(x);
      return `<section class="bjh-pt"><div class="bjh-pth"><h3>${crest(x.l)}${esc(nm[0] || '')} <small>vs</small> ${crest(x.v)}${esc(nm[1] || '')}${p ? ` <small>· ${esc(compN(p.c))} · ${esc(fh(p.f))}</small>` : ''}</h3><button type="button" class="bjh-del" data-bjdel="${i}" aria-label="${Lg('Quitar este partido de la boleta', 'Remove this match from the slip')}" title="${Lg('Quitar el partido', 'Remove match')}">${TACHO}</button></div>${tagResp(p)}${cabVivo(x)}<div class="bjh-ley"><span></span><span>${Lg('Condición', 'Condition')}</span><span>% AD</span><span>${Lg('Cuota casa', 'Book')}</span><span></span></div>${sel}
        <div class="bjh-pie"><span>${Lg('Conjunta del partido', 'Match joint')}${ev ? ' ' + Lg('en vivo', 'live') : ''}: <b>${cm ? P1(pc) : 's/d'}</b>${ev ? ` <small>(${Lg('previo', 'pre-match')} ${P1(x.p)})</small>` : ''} <small>(${Lg('cuota teórica', 'fair odds')} ${cm ? CT(pc) : '—'})</small> ${cm ? CE(pc, QX(x)) : ''}</span><span>${Lg('Casa', 'Book')}: ${cb ? `<b style="color:#fff">${nf(cb.c, 2)}</b> <small>→ ${P1(1 / cb.c)}</small>` : `<small>${Lg('s/d: escribí la cuota combinada en el análisis', 'n/a: type the combined odds in the analysis')}</small>`}</span></div>
        ${cm && p && ON.length > 1 ? (() => { const ind = ON.map((q) => (ev ? pIV(p, [q], x.vivo) : pI(p, [q]))); if (ind.some((z) => z == null)) return `<p class="bjh-nota">${Lg('Detalle del cálculo: la conjunta de este partido no está disponible para esta combinación (hay remates junto con otras condiciones: su dependencia todavía no está medida).', 'Joint not available for this combination.')}</p>`; const pr = ind.reduce((a, z) => a * z, 1);
          return `<div class="sl-det"><b>${Lg('Detalle del cálculo', 'Calculation detail')}</b>${ind.map((z, j) => `<span>P${j + 1} ${P1(z)}</span>`).join('')}<span>${Lg('Producto si fueran independientes', 'Product if independent')} ${P1(pr)}</span><span>${Lg('Ajuste por correlación', 'Correlation adjustment')} <b>${pc - pr >= 0 ? '+' : '−'}${nf(Math.abs(100 * (pc - pr)), 1)} pp</b></span><span>${Lg('Conjunta AD (ajustada)', 'AD joint (adjusted)')} <b>${P1(pc)}</b></span></div>`; })() : ''}
        ${ev && x.vivo ? `<p class="bjh-nota sl-fx">ⓘ ${[x.vivo.xgL != null ? `xG ${nf(x.vivo.xgL, 2)}-${nf(x.vivo.xgV, 2)}` : '', x.vivo.shL != null ? `${Lg('Remates', 'Shots')} ${x.vivo.shL}-${x.vivo.shV}` : '', x.vivo.coL != null ? `${Lg('Córners', 'Corners')} ${x.vivo.coL}-${x.vivo.coV}` : '', x.vivo.poL != null ? `${Lg('Posesión', 'Possession')} ${x.vivo.poL}%-${x.vivo.poV}%` : ''].filter(Boolean).join(' · ')}</p>` : ''}
        ${cm ? '' : `<p class="bjh-nota bjh-sd">${Lg('Este partido no tiene modelo: no entra en el total.', 'No model for this match: not in the total.')}</p>`}</section>`;
    }).join('');
    const ct = casaTotal(A), pi = ct.c ? 1 / ct.c : null, eo = estadoObj(T);
    return `<div class="bjh-cab"><h2>${Lg('Mi boleta AD', 'My AD slip')} <small>${A.length} ${A.length === 1 ? Lg('partido', 'match') : Lg('partidos', 'matches')} · ${nSel} ${nSel === 1 ? Lg('condición', 'condition') : Lg('condiciones', 'conditions')}</small></h2><div class="bjh-cb"><button type="button" class="bjh-b" data-bjsave="1" title="${Lg('Guardar', 'Save')}">${Lg('Guardar', 'Save')}</button><button type="button" class="bjh-b" data-bjshare="1" title="${Lg('Compartir', 'Share')}">${Lg('Compartir', 'Share')}</button><button type="button" class="bjh-x bjh-min" data-bjhoja="0" aria-label="${Lg('Minimizar la boleta', 'Minimize the slip')}" title="${Lg('Minimizar', 'Minimize')}">—</button><button type="button" class="bjh-x" data-bjmodo="min" aria-label="${Lg('Cerrar la boleta', 'Close the slip')}" title="${Lg('Cerrar', 'Close')}">×</button></div></div>
      ${filas}
      <div class="bjh-tot"><div class="bjh-tg"><div class="t1"><small>${Lg('Probabilidad AD de que se cumpla todo', 'AD probability that everything happens')}</small><b>${P1(T)}</b></div>
        <div><small>${Lg('Probabilidad de que falle algo', 'Probability that something fails')}</small><b>${P1(1 - T)}</b></div>
        <div><small>${Lg('Cuota teórica AD (1 ÷ probabilidad)', 'AD fair odds (1 ÷ probability)')}</small><b>${CT(T)}</b></div><div><small>${Lg('Cuota esperable en una casa (estimación)', 'Expected bookmaker odds (estimate)')}</small><b class="ce-big">${(() => { const r = ceRango(T, QL()); return r ? `${nf(r[0], 2)}–${nf(r[1], 2)}` : '—'; })()}</b></div>
        <div><small>${Lg('Cuota de la casa (total)', 'Bookmaker odds (total)')}</small><b>${ct.c ? nf(ct.c, 2) : '—'}</b>${ct.c ? `<small>${Lg('implícito', 'implied')} ${P1(pi)} · ${Lg('diferencia', 'difference')} ${(T - pi >= 0 ? '+' : '−') + nf(Math.abs(100 * (T - pi)), 1)} pts</small>` : `<small>${Lg(`falta la cuota de ${ct.falta} ${ct.falta === 1 ? 'partido' : 'partidos'}`, `missing odds for ${ct.falta} match(es)`)}</small>`}</div></div>
        <p class="bjh-nota ${eo.ok ? '' : 'bjh-sd'}">${eo.ok ? '✓' : '✗'} ${eo.t}</p><div class="sl-evo"><b>${Lg('Evolución de la probabilidad conjunta', 'Joint probability over time')}</b>${chartSlip(histSlip(A, T))}</div>${constructor(A)}
        <p class="bjh-nota">${Lg('Dentro de cada partido las condiciones se calculan juntas (no se multiplican si están relacionadas). Entre partidos distintos se toman como independientes: es una aproximación. La cuota implícita de la casa no es una probabilidad real: incluye su margen. Es una estimación, no una garantía.', 'Within a match conditions are computed jointly. Across matches they are treated as independent (an approximation). Implied odds include the bookmaker margin. This is an estimate, not a guarantee.')}</p></div>
      <div class="bjh-acc"><a class="btn cy" href="#boleta" data-bjhoja="0">${Lg('Abrir Mi Boleta AD', 'Open My AD Slip')} →</a>${enJ ? '' : `<a class="btn pri" href="#jugada" data-bjhoja="0">${Lg('Ver el análisis completo', 'See the full analysis')} →</a>`}<button type="button" class="btn" data-bjhoja="0">${Lg('Seguir eligiendo', 'Keep picking')}</button></div>`;
  }
  /* ---------- AD Analysis Slip (orden 8-dic): % al momento de elegir, historial de la conjunta, estados y panel parcial/lateral ---------- */
  function marcaSel(x, campo, cod) {   /* guarda el % de la condición en el momento de elegirla (no se modifica después) */
    const p = partido(x.id); if (!p) return; const q = {campo, cod: String(cod)}, ev = x.vivo && num(x.vivo.min);
    let v = null; try { v = ev ? pIV(p, [q], x.vivo) : pI(p, [q]); } catch (e) { v = null; }
    x.ps = x.ps || {}; const k = campo + '|' + cod; if (!x.ps[k]) x.ps[k] = {p: v, t: Date.now(), min: ev ? Number(x.vivo.min) : null};
  }
  const pAntes = (x, q) => (x.ps && x.ps[q.key] ? x.ps[q.key] : null);
  const flecha = (a, b) => { if (a == null || b == null) return ''; const d = b - a; if (Math.abs(d) < 0.0005) return `<span class="sl-d eq">= ${Lg('sin cambio', 'no change')}</span>`; return `<span class="sl-d ${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'} ${d > 0 ? '+' : '−'}${nf(Math.abs(100 * d), 1)} pp</span>`; };
  const KH = 'ad_slip_hist';
  function histSlip(A, T) {   /* evolución de la conjunta total (FAVIO: "antes X %", gráfico temporal) */
    const sig = A.map((x) => x.id + ':' + items(x).filter((q) => q.on).map((q) => q.key).join(',')).join(';'); let H;
    try { H = JSON.parse(localStorage.getItem(KH) || 'null'); } catch (e) { H = null; }
    if (!H || H.sig !== sig) H = {sig, pts: []};
    const last = H.pts[H.pts.length - 1];
    if (T != null && (!last || Math.abs(last.T - T) > 0.0005)) { H.pts.push({t: Date.now(), T}); if (H.pts.length > 120) H.pts.shift(); try { localStorage.setItem(KH, JSON.stringify(H)); } catch (e) { /* lleno */ } }
    return H.pts;
  }
  function chartSlip(P) {
    if (!P || P.length < 2) return `<p class="bjh-nota">${Lg('El gráfico aparece cuando la conjunta cambie (con el partido en vivo o al sumar o quitar condiciones se reinicia).', 'The chart appears when the joint changes.')}</p>`;
    const W = 340, H = 120, t0 = P[0].t, t1 = P[P.length - 1].t, X = (t) => 30 + (W - 40) * (t1 > t0 ? (t - t0) / (t1 - t0) : 1), Y = (v) => 10 + (H - 30) * (1 - v);
    const pts = P.map((z) => `${X(z.t).toFixed(1)},${Y(z.T).toFixed(1)}`).join(' '), hh = (t) => new Date(t).toLocaleTimeString(en() ? 'en-GB' : 'es-AR', {hour: '2-digit', minute: '2-digit'});
    return `<svg viewBox="0 0 ${W} ${H}" class="sl-ch" role="img" aria-label="${Lg('Evolución de la probabilidad conjunta', 'Joint probability over time')}">${[0, 0.5, 1].map((g) => `<line x1="30" x2="${W - 10}" y1="${Y(g)}" y2="${Y(g)}" stroke="#1d3050"/><text x="26" y="${Y(g) + 4}" font-size="10" fill="#8aa0c2" text-anchor="end">${100 * g}%</text>`).join('')}
      <polyline points="${pts}" fill="none" stroke="#22C55E" stroke-width="2.5"/>${P.map((z) => `<circle cx="${X(z.t)}" cy="${Y(z.T)}" r="3" fill="#22C55E"><title>${hh(z.t)} · ${P1(z.T)}</title></circle>`).join('')}
      <text x="30" y="${H - 4}" font-size="10" fill="#8aa0c2">${hh(t0)}</text><text x="${W - 10}" y="${H - 4}" font-size="10" fill="#8aa0c2" text-anchor="end">${hh(t1)}</text></svg>`;
  }
  /* panel parcial (celular: hoja inferior chica; escritorio ≥ 1200 px: panel lateral fijo) */
  function slipParcial(L, A, T, H) {
    const rows = []; L.forEach((x, i) => { const p = partido(x.id), cm = conModelo(x), ev = enVivo(x), nm = eq(x.t); items(x).filter((q) => q.on).forEach((q) => {
      const v = cm && p ? (ev ? pIV(p, [q], x.vivo) : pI(p, [q])) : null, a = pAntes(x, q), [ec, et] = estadoCond(q, x, ev ? v : null);
      rows.push(`<li class="sl-r"><div class="sl-t"><b>${esc(txtI(q, x))}</b><small>${esc(nm[0] || '')} - ${esc(nm[1] || '')}${ev ? ` · ${x.vivo.min}' ${x.vivo.gl}-${x.vivo.gv}` : ''}</small><span class="bx-chip ${ec}">${et}</span></div>
        <div class="sl-p"><b>${v == null ? 's/d' : P1(v)}</b>${a && a.p != null ? `<small>${Lg('antes', 'before')} ${P1(a.p)}</small>${flecha(a.p, v)}` : ''}</div>
        <button type="button" class="sl-x" data-bjq="${esc(`${i}|${q.campo}|${q.cod}`)}" aria-label="${Lg('Quitar', 'Remove')}">✕</button></li>`); }); });
    const ant = H && H.length > 1 ? H[H.length - 2].T : null;
    return `<section class="bjp" aria-label="${Lg('Mi análisis', 'My analysis')}"><div class="bjp-h"><b>${Lg('Mi análisis', 'My analysis')} (${rows.length})</b><span class="sl-live">${A.some(enVivo) ? `<i></i>${Lg('EN VIVO', 'LIVE')}` : ''}</span>
        <button type="button" class="btn" data-bjhoja="1">${Lg('Ver todo', 'View all')}</button><button type="button" class="btn" data-bjmodo="min" aria-label="${Lg('Minimizar', 'Minimize')}">—</button></div>
      <ul class="sl-l">${rows.slice(-8).join('')}</ul>${rows.length > 8 ? `<p class="bjh-nota">${Lg(`Se muestran las últimas 8 de ${rows.length}. "Ver todo" abre la boleta completa.`, 'Last 8 shown.')}</p>` : ''}
      <div class="sl-tot"><span>${Lg('Probabilidad conjunta', 'Joint probability')} <small>(${Lg('estimada', 'estimated')})</small></span><b>${P1(T)}</b>${ant != null ? `<small>(${Lg('antes', 'before')} ${P1(ant)})</small>${flecha(ant, T)}` : ''}<div>${CE(T, QL())}</div></div>${rangoTxt(A)}
      <div class="sl-acc"><a class="btn" href="#hoy" data-bjmodo="min">＋ ${Lg('Agregar partido', 'Add match')}</a><button type="button" class="btn" data-bjsave="1">${Lg('Guardar', 'Save')}</button><button type="button" class="btn" data-bjvac="1">${Lg('Limpiar', 'Clear')}</button></div></section>`;
  }
  function barra() {
    estilosBoleta();
    let b = document.getElementById('barraJug');
    if (!b) { b = document.createElement('div'); b.id = 'barraJug'; b.className = 'barra-sel bj'; b.setAttribute('role', 'region'); document.body.appendChild(b); }
    const L = recalc(lee()), A = activos(L), sel = document.getElementById('barraSel');
    const ocultar = !A.length || (sel && !sel.hidden) || /^#(banca|admin)/.test(location.hash);
    b.hidden = ocultar; document.body.classList.toggle('con-jugada', !ocultar);
    if (ocultar) { S.ui.bjHoja = false; b.classList.remove('abierta'); return; }
    const ab = !!S.ui.bjHoja; b.classList.toggle('abierta', ab);
    const lat = window.innerWidth >= 1200; if (S.ui.bjModo == null) S.ui.bjModo = 'min'; const par = !ab && S.ui.bjModo === 'par', fab = !ab && !par; b.classList.toggle('parcial', par); b.classList.toggle('fab', fab); document.body.classList.toggle('con-slip-lat', par && lat);
    b.setAttribute('aria-label', Lg('Mi boleta AD', 'My AD slip'));
    const tb = document.getElementById('tabbar'), hTb = tb && getComputedStyle(tb).display !== 'none' ? Math.round(tb.getBoundingClientRect().height) : 0;
    b.style.bottom = hTb + 'px'; document.documentElement.style.setProperty('--bj-alto', (hTb + 74) + 'px');
    const T = total(A), nSel = A.reduce((s0, x) => s0 + items(x).filter((q) => q.on).length, 0);
    const T0 = A.length > 1 ? total(A.slice(0, -1)) : null, eo = estadoObj(T), ct = casaTotal(A);
    const sc = b.querySelector('.bjh'), top0 = sc ? sc.scrollTop : 0;
    const HS = histSlip(A, T);
    /* Botón flotante (FAVIO 8-dic, mecánica del ticket de su captura, sin importes ni apuesta): cantidad de condiciones, % AD y cuota teórica; al tocarlo sube la hoja con todo */
    if (fab) { b.innerHTML = `<button type="button" class="bj-fab" data-bjhoja="1" aria-expanded="false" aria-label="${Lg(`Ver mi boleta: ${nSel} condiciones, total AD ${P1(T)}`, `View my slip: ${nSel} conditions, AD total ${P1(T)}`)}"><span class="bj-fab-n">${nSel}</span><span class="bj-fab-t"><small>${Lg('Mi boleta', 'My slip')} · AD</small><b class="bj-tot">${P1(T)}</b><small>${Lg('cuota', 'odds')} ${CT(T)}${ct.c ? ` · ${Lg('casa', 'book')} ${nf(ct.c, 2)}` : ''}</small></span><span class="bj-fab-v">${Lg('Ver', 'View')} ▴</span></button>${lat ? `<button type="button" class="bj-fab-lat" data-bjmodo="par" title="${Lg('Fijar la boleta al costado', 'Pin slip to the side')}" aria-label="${Lg('Fijar la boleta al costado', 'Pin slip to the side')}">⇤</button>` : ''}`; return; }
    b.innerHTML = `${par ? slipParcial(L, A, T, HS) : ''}<section class="bjh" ${ab ? '' : 'hidden'} aria-label="${Lg('Detalle de la boleta', 'Slip detail')}">${ab ? (() => { try { return hojaBoleta(L, A, T); } catch (e) { console.error(e); return `<p class="bjh-nota">${Lg('No se pudo armar el detalle de la boleta. Tocá "Ver el análisis completo".', 'Could not build the slip detail.')}</p><a class="btn pri" href="#jugada" data-bjhoja="0">${Lg('Ver el análisis completo', 'See the full analysis')} →</a>`; } })() : ''}</section>
      <button type="button" class="bj-ir" data-bjhoja="${ab ? 0 : 1}" aria-expanded="${ab}"><span class="bj-tx"><span class="bj-n1"><b>${Lg('Mi boleta', 'My slip')}</b> · ${A.length} ${A.length === 1 ? Lg('partido', 'match') : Lg('partidos', 'matches')} · ${nSel} ${nSel === 1 ? Lg('condición', 'condition') : Lg('condiciones', 'conditions')}</span>
      <span class="bj-n2">${Lg('Total AD', 'AD total')} <b class="bj-tot">${P1(T)}</b> <small>(${Lg('cuota teórica', 'fair odds')} ${CT(T)})</small> ${CE(T, QL(), 'ce-bar')}${ct.c ? ` <small>· ${Lg('casa', 'book')} ${nf(ct.c, 2)}</small>` : ''}${T0 != null ? ` <small class="bj-baja">${Lg('último partido', 'last match')} −${nf(100 * (T0 - T), 1)} pts</small>` : ''}</span>
      <span class="bj-n3 ${eo.ok ? 'ok' : 'no'}">${eo.ok ? '✓' : '✗'} ${eo.t}</span></span>
      <span class="btn pri bj-ver">${ab ? Lg('Cerrar ▾', 'Close ▾') : Lg('Ver ▴', 'View ▴')}</span></button>`;
    const bi = b.querySelector('.bj-ir'); if (bi && !ab) bi.setAttribute('data-bjmodo', par ? 'min' : 'par'), bi.removeAttribute('data-bjhoja');
    if (ab) { const n = b.querySelector('.bjh'); if (n) n.scrollTop = top0; }
  }
  const pulso = () => { const b = document.getElementById('barraJug'); if (!b || b.hidden) return; b.classList.remove('bj-pulso'); void b.offsetWidth; b.classList.add('bj-pulso'); };

  /* ---------- curva de la probabilidad conjunta al sumar condiciones ---------- */
  function curva(V0, etqX) {
    const n = V0.length, W = 400, H = 250, x0 = 40, x1 = W - 22, y0 = 24, y1 = H - 42;
    const X = (i) => x0 + ((x1 - x0) * i) / Math.max(1, n - 1), Y = (v) => y1 - (y1 - y0) * v;
    let s0 = '';
    [0, 0.2, 0.4, 0.6, 0.8, 1].forEach((g) => { s0 += `<line x1="${x0}" x2="${x1}" y1="${Y(g)}" y2="${Y(g)}" stroke="#1d3050" stroke-dasharray="3 4"/><text x="${x0 - 6}" y="${Y(g) + 4}" font-size="12" fill="#7f93b5" text-anchor="end">${100 * g}%</text>`; });
    if (!n) return '';
    const pts = V0.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
    s0 += `<polygon points="${X(0)},${y1} ${pts} ${X(n - 1)},${y1}" fill="url(#maGr)"/><polyline points="${pts}" fill="none" stroke="#00E5FF" stroke-width="2.5" class="pl-glow"/>`;
    const paso = n > 7 ? Math.ceil(n / 6) : 1;
    V0.forEach((v, i) => { const lab = i % paso === 0 || i === n - 1, an = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      s0 += `<circle cx="${X(i)}" cy="${Y(v)}" r="4.5" fill="#0a1426" stroke="#00E5FF" stroke-width="2"/>${lab ? `<text x="${X(i)}" y="${Y(v) - 10}" font-size="13" font-weight="700" fill="#e6f7ff" text-anchor="${an}">${P1(v)}</text>` : ''}<text x="${X(i)}" y="${H - 22}" font-size="11" fill="#8aa0c2" text-anchor="middle">${etqX ? etqX[i] : i + 1}</text>`; });
    s0 += `<text x="${(x0 + x1) / 2}" y="${H - 4}" font-size="11" fill="#8aa0c2" text-anchor="middle">${Lg('Cantidad de condiciones', 'Number of conditions')}</text>`;
    return `<svg class="ma-curva" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Evolución de la probabilidad conjunta', 'Joint probability evolution')}"><defs><linearGradient id="maGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00e5ff" stop-opacity=".32"/><stop offset="1" stop-color="#00e5ff" stop-opacity="0"/></linearGradient></defs>${s0}</svg>`;
  }

  const TACHO = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const vv = (x) => (x == null ? `<span class="bj-sd">${Lg('s/d: falta un dato', 'n/a: data missing')}</span>` : P1(x));
  const chipV = (x) => (x.vivo && num(x.vivo.min) ? ` <span class="bj-chv">${Lg('EN VIVO', 'LIVE')} ${x.vivo.min}' · ${num(x.vivo.gl) ? x.vivo.gl : 0}-${num(x.vivo.gv) ? x.vivo.gv : 0}</span>` : '');
  const imp = (c) => (c > 1 ? `<span class="ma-com">${Lg('cuota comercial', 'bookmaker odds')} ${nf(c, 2)} → <b>${P1(1 / c)}</b> ${Lg('implícito', 'implied')}</span>` : `<span class="ma-com nd">${Lg('cuota comercial: s/d', 'bookmaker odds: n/a')}</span>`);

  /* nivel A: frecuencia histórica de cada condición (resultado y goles) en los últimos 10 de cada equipo, desde su lugar en este partido */
  function histI(x, p, q) {
    if (!p || !AD.CP.ultimosDe || !(q.campo === 'k' || q.campo === 'g')) return null;
    const k = q.campo === 'k' ? Number(q.cod) : -1, g = q.campo === 'g' ? normG(q.cod) : ''; let ok = 0, n = 0;
    for (const [tid, rol] of [[x.l, 'L'], [x.v, 'V']]) for (const m of AD.CP.ultimosDe(Number(tid), p.f, 10)) {
      const ht = m.hl != null && m.hv != null; if (usaTiempos(g) && !ht) continue;
      const yo = m.l === Number(tid), gf = yo ? m.gl : m.gv, gc = yo ? m.gv : m.gl, f1 = ht ? (yo ? m.hl : m.hv) : 0, c1 = ht ? (yo ? m.hv : m.hl) : 0;
      const c = rol === 'L' ? {h1: f1, a1: c1, h2: gf - f1, a2: gc - c1} : {h1: c1, a1: f1, h2: gc - c1, a2: gf - f1}, hh = c.h1 + c.h2, aa = c.a1 + c.a2, r = hh > aa ? 0 : hh === aa ? 1 : 2;
      n++; if ((k < 0 || RS(k).includes(r)) && okG(g, c)) ok++;
    }
    return n ? {ok, n} : null;
  }
  const FUENTE = (q) => /^[st][lv]$/.test(q.campo) ? Lg('modelo de remates AD', 'AD shots model') : /^[cy][lv]$/.test(q.campo) ? Lg('reparto por equipo AD', 'AD per-team split') : (q.campo === 'k' ? Lg('modelo 1X2 AD', 'AD 1X2 model') : q.campo === 'g' ? Lg('goles esperados AD', 'AD expected goals') : q.campo === 'am' ? Lg('promedio de la liga', 'league average') : q.campo === 'co' ? Lg('promedio de la liga', 'league average') : Lg('promedio de la liga + reparto por tiempo', 'league average + half split'));
  const INCERT = (q, p) => { if (q.campo === 'c1' || q.campo === 'c2') return 'alta'; if (q.campo === 'co' || q.campo === 'am' || /^[cyst][lv]$/.test(q.campo)) return 'media'; const c = confiab(p).n; return c === 'alta' ? 'baja' : c === 'media' ? 'media' : 'alta'; };
  const INC_T = (n) => ({baja: Lg('baja', 'low'), media: Lg('media', 'medium'), alta: Lg('alta', 'high')}[n]);
  /* cuota de la casa de cada selección: la que escribe el usuario o, para 1, X y 2, la mediana de The Odds API que ya está en los datos */
  /* 8-dic (API-Football Pro): cuotas pre-partido de Betano (o Pinnacle/Bet365) precargadas en "Cuotas vs % AD" y en la jugada.
     Lo que escribe el usuario siempre manda. Las da ligas-hoy.js (data/fichas_af.json). */
  const casaAF = (id) => { try { const ia = AD.idApiDeBase && AD.idApiDeBase(id), f = ia && AD.fichaAF && AD.fichaAF(ia); return f && f.cuotas && f.cuotas.m ? f.cuotas : null; } catch (e) { return null; } };
  const horaAF = (c) => new Date(c.hora).toLocaleTimeString((window.ADI18N && window.ADI18N.locale()) || 'es-AR', {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  function cuotaSel(x, q) {
    const u = x.cs && x.cs[q.key]; if (u > 1) return {c: u, auto: false};
    /* partido en juego: solo cuota EN VIVO (API-Football /odds/live); la previa ya no sirve para comparar (FAVIO 8-dic) */
    if (x.vivo && /IN_PLAY|PAUSED|LIVE/.test(x.vivo.estado || '')) { const pp = partido(x.id), CV = pp ? cuotasVivas(pp) : null, z = CV && CV.m.get(q.key);
      if (z && !z.sus) return {c: z.o, auto: true, vivo: true, src: `API-Football en vivo (${z.mk}), ${CV.act ? new Date(CV.act).toLocaleTimeString() : 's/d'}`};
      const rv0 = VA.get(String(x.id)); if (!(q.campo === 'k' && Number(q.cod) <= 2 && rv0 && rv0.cuota_h)) return null; }
    { const ca = casaAF(x.id), c = ca && ca.m[q.key]; if (c > 1) return {c, auto: true, src: `${ca.casa}, ${horaAF(ca)} (API-Football)`}; }
    const rv = VA.get(String(x.id)); if (q.campo === 'k' && Number(q.cod) <= 2 && rv && rv.cuota_h && /IN_PLAY|PAUSED|LIVE/.test(rv.estado)) { const c = [rv.cuota_h, rv.cuota_d, rv.cuota_a][Number(q.cod)]; if (c > 1) return {c, auto: true, vivo: true, src: `The Odds API en vivo, mediana de ${rv.n_casas} casas, ${new Date(rv.cuotas_hora).toLocaleTimeString()}`}; }
    const o = (partido(x.id) || {}).o, pre = o && o.pre; if (q.campo === 'k' && pre && Number(q.cod) <= 2) { const c = [pre.h, pre.d, pre.a][Number(q.cod)]; if (c > 1) return {c, auto: true, src: `${pre.bk || 'The Odds API'}, ${pre.cap || ''}`}; }
    return null;
  }
  /* cuota de la casa del partido (nivel B): la escrita o, si hay una sola selección con cuota precargada, esa */
  function casaB(x) { if (x.casa > 1) return {c: x.casa, auto: false}; const A = items(x).filter((q) => q.on); if (A.length === 1) { const c = cuotaSel(x, A[0]); if (c) return c; } return null; }
  /* fila de un acontecimiento elegido: check (activar/desactivar), nombre, % del modelo, cuota teórica, tacho */
  function fila(q, i, V, x) {
    const val = V ? q.pv : q.p, flag = q.inc ? `<span class="ma-fl no">${Lg('incompatible', 'incompatible')}</span>` : q.imp ? `<span class="ma-fl no">${Lg('imposible', 'impossible')}</span>` : q.red ? `<span class="ma-fl am">${Lg('redundante: ya incluida', 'redundant: already implied')}</span>` : '';
    return `<li class="ma-row${q.on ? '' : ' off'}"><button type="button" class="ma-ck" data-bjon="${i}|${q.campo}|${esc(q.cod)}" aria-pressed="${q.on}" aria-label="${q.on ? Lg('Desactivar', 'Turn off') : Lg('Activar', 'Turn on')}: ${esc(q.txt)}">${q.on ? CHECK : ''}</button>
      <span class="ma-nm">${esc(q.txt)}${flag}${q.on ? estadoV(q, V) : `<span class="ma-fl">${Lg('desactivada: no cuenta', 'off: not counted')}</span>`}${V && q.on ? `<small class="bj-ant">${Lg('antes', 'before')} ${P1(q.p)}</small>` : ''}</span>
      <b class="ma-p">${vv(val)}</b><em class="ma-o" title="${Lg('cuota teórica 1/p, sin margen', 'fair odds 1/p, no margin')}">${CT(val)}</em>${CE(val, [q], 'ce-s')}
      <button type="button" class="bj-tr" data-bjq="${i}|${q.campo}|${esc(q.cod)}" aria-label="${Lg('Quitar', 'Remove')}: ${esc(q.txt)}" title="${Lg('Quitar', 'Remove')}">${TACHO}</button>
      ${q.on ? (() => { const p = partido(x.id), h = histI(x, p, q), u = INCERT(q, p); return `<p class="ma-a2"><span>${Lg('Histórico', 'History')}: ${h ? `<b>${h.ok}/${h.n}</b> (${P1(h.ok / h.n)})` : Lg('s/d', 'n/a')}</span><span>${Lg('Fuente', 'Source')}: ${FUENTE(q)}</span><span class="ma-in ${u}">${Lg('Incertidumbre', 'Uncertainty')}: ${INC_T(u)}</span></p>`; })() : ''}
      ${q.on ? (() => { const c = cuotaSel(x, q); return `<label class="ma-csa"><span>${Lg('Casa', 'Bookmaker')}</span><input type="number" min="1.01" step="0.01" inputmode="decimal" value="${c && !c.auto ? c.c : ''}" placeholder="${c && c.auto ? nf(c.c, 2) : '—'}" data-bjcs="${i}|${q.campo}|${esc(q.cod)}" aria-label="${Lg('Cuota de la casa', 'Bookmaker odds')}: ${esc(q.txt)}">${c ? `<b>${nf(c.c, 2)} → ${P1(1 / c.c)}</b>${c.auto ? `<small title="${esc(c.src)}">${c.vivo ? Lg('EN VIVO: mediana de casas', 'LIVE: bookmaker median') : Lg('auto: mediana de casas (antes del partido)', 'auto: pre-match bookmaker median')}</small>` : `<small>${Lg('manual', 'manual')}</small>`}${q.p != null ? `<small class="${q.p > 1 / c.c ? 'up' : 'dn'}">${Lg('modelo', 'model')} ${q.p > 1 / c.c ? '+' : '−'}${nf(Math.abs(100 * (q.p - 1 / c.c)), 1)} ${Lg('pts', 'pts')}</small>` : ''}` : `<small>${Lg('s/d: escribila si la ves', 'n/a: type it if you see it')}</small>`}</label>`; })() : ''}</li>`;
  }

  /* chips para sumar acontecimientos: tocás el nombre, el % o la cuota y se agrega (o se saca); nunca se duplica */
  const TABS = () => [['res', Lg('Resultado', 'Result')], ['gol', Lg('Goles', 'Goals')], ['cor', Lg('Córners', 'Corners')], ['tar', Lg('Tarjetas', 'Cards')], ['rem', Lg('Remates', 'Shots')], ['otr', Lg('Otros', 'Other')]];
  function chip(i, x, p, A, campo, cod, txt, selF) {
    const I = items(x), ya = I.find((q) => q.key === campo + '|' + cod), sel = selF ? selF() : !!ya, s1 = pI(p, [{campo, cod}]);
    let jt = '';
    if (!sel && A.length && s1 != null) { const j = pI(p, A.concat({campo, cod})); if (j != null) jt = `<small class="ma-jt">${Lg('con lo tuyo', 'with yours')} ${P1(j)}</small>`; }
    return `<button type="button" class="ma-chip${sel ? ' sel' : ''}" data-bjc="${i}|${campo}|${esc(cod)}" aria-pressed="${sel}"><span class="ma-ct">${sel ? CHECK : ''}${esc(txt)}</span><span class="ma-cv"><b>${P1(s1)}</b><em>${CT(s1)}</em></span>${jt}</button>`;
  }
  function selector(x, i, p, A) {
    const tab = (S.ui.bjTab && S.ui.bjTab[x.id]) || 'res', [l, v] = eq(x.t), ok = p && !empezo(p);
    if (!ok) return `<p class="nota">${Lg('El partido ya empezó o no tiene modelo: no se pueden sumar acontecimientos antes del partido. Usá "En vivo" para seguirlo.', 'The match has started or has no model: pre-match events cannot be added. Use "Live" to follow it.')}</p>`;
    const RK = x.k >= 0 ? RS(x.k) : [], tagL = ligaMedida(p) ? Lg('promedio de la liga', 'league average') : Lg('promedio general', 'overall average');
    const grupo = (t, h, tag) => `<div class="ma-gr"><p class="ma-gt">${t}${tag ? ` <small class="tag">${tag}</small>` : ''}</p><div class="ma-chips">${h}</div></div>`;
    const P = {
      res: grupo(Lg('Resultado final (tocá 1 y X para "1X")', 'Full-time result (tap 1 and X for "1X")'), [0, 1, 2].map((k) => chip(i, x, p, A, 'k', String(k), `${OPC[k]} · ${k === 0 ? l : k === 1 ? Lg('empate', 'draw') : v}`, () => RK.includes(k))).join(''))
        + grupo(Lg('Doble oportunidad', 'Double chance'), [3, 4, 5].map((k) => chip(i, x, p, A, 'k', String(k), `${OPC2[k]} · ${nomK(k, l, v)}`, () => x.k === k)).join('')),
      gol: esper(p) ? `<p class="nota">${Lg('Podés marcar "más de 1,5" y "menos de 5,5" a la vez: es el intervalo de 2 a 5 goles.', 'You can tick "over 1.5" and "under 5.5" together: that is the 2-to-5-goals range.')}</p>` + GRUPOS().map(([gt, G]) => grupo(gt, G.map((g) => chip(i, x, p, A, 'g', g, etq(g))).join(''))).join('') : `<p class="nota">${Lg('s/d: este partido no tiene goles esperados del modelo.', 'n/a: no expected goals for this match.')}</p>`,
      cor: PCC() ? [['co', Lg('Córners del partido', 'Match corners'), tagL], ['c1', Lg('Córners del 1.er tiempo', '1st-half corners'), Lg('estimado', 'estimated')], ['c2', Lg('Córners del 2.º tiempo', '2nd-half corners'), Lg('estimado', 'estimated')]].map(([t0, tit, tg]) =>
          grupo(`${tit} · ${Lg('más de', 'over')}`, CC[t0].filter((c) => c[0] === 'o').map((c) => chip(i, x, p, A, t0, c, etqCC(t0, c))).join(''), tg) + grupo(`${tit} · ${Lg('menos de', 'under')}`, CC[t0].filter((c) => c[0] === 'u').map((c) => chip(i, x, p, A, t0, c, etqCC(t0, c))).join(''))).join('')
        + (esper(p) ? [['cl', l], ['cv', v]].map(([cp, nm]) => grupo(`${esc(nm)} · ${Lg('córners', 'corners')}`, [2.5, 3.5, 4.5, 5.5, 6.5, 7.5].map((n) => chip(i, x, p, A, cp, `o:${n}`, etqCC('co', `o:${n}`))).join('') + [3.5, 4.5, 5.5].map((n) => chip(i, x, p, A, cp, `u:${n}`, etqCC('co', `u:${n}`))).join(''), Lg('por equipo · validado', 'per team · validated'))).join('') : '') + `<p class="nota">${Lg('Córners por equipo: el total del modelo repartido entre los dos según la fuerza de cada uno (validado en 1.940 partidos); total y por equipo salen de una sola distribución, así que se combinan bien.', 'Per-team corners from one joint distribution.')}</p>` + `<p class="nota">${Lg('Córners: promedio de la liga medido en 1.940 partidos. Los del 1.er y 2.º tiempo salen del total (47 % cae en el primero), así que se relacionan bien con el total. Podés marcar "más de" y "menos de" a la vez: es un intervalo.', 'Corners: league average measured on 1,940 matches. 1st/2nd-half corners come from the total (47% in the first half), so they relate properly to the total. You can tick "over" and "under" together: it is a range.')}</p>` : '',
      tar: PCC() ? grupo(`${Lg('Tarjetas amarillas', 'Yellow cards')} · ${Lg('más de', 'over')}`, CC.am.filter((c) => c[0] === 'o').map((c) => chip(i, x, p, A, 'am', c, etqCC('am', c))).join(''), tagL) + grupo(`${Lg('Tarjetas amarillas', 'Yellow cards')} · ${Lg('menos de', 'under')}`, CC.am.filter((c) => c[0] === 'u').map((c) => chip(i, x, p, A, 'am', c, etqCC('am', c))).join('')) + `<p class="ma-sd">${Lg('Tarjetas por equipo: s/d (no hay datos por equipo con permiso de uso).', 'Cards per team: n/a (no licensed per-team data).')}</p>` + `<p class="nota">${Lg('Amarillas: promedio de la liga ajustado por cómo termina el partido (los parejos tienen más). Las casas suelen contar todas las tarjetas; acá son las amarillas.', 'Yellows: league average adjusted by how the match ends (close ones have more). Bookmakers usually count all cards; here they are yellows.')}</p>` : '',
      rem: esper(p) ? [['sl', 'sh', l, [8.5, 10.5, 12.5, 14.5, 16.5]], ['sv', 'sh', v, [6.5, 8.5, 10.5, 12.5, 14.5]], ['tl', 'ot', l, [2.5, 3.5, 4.5, 5.5, 6.5]], ['tv', 'ot', v, [1.5, 2.5, 3.5, 4.5, 5.5]]].map(([cp, kd, nm, LN]) =>
          grupo(`${esc(nm)} · ${kd === 'sh' ? Lg('remates totales', 'total shots') : Lg('remates al arco', 'shots on target')}`, LN.map((n) => chip(i, x, p, A, cp, `o:${n}`, etqCC(kd, `o:${n}`))).join('') + LN.slice(1, 4).map((n) => chip(i, x, p, A, cp, `u:${n}`, etqCC(kd, `u:${n}`))).join(''), Lg('validado', 'validated'))).join('')
        + `<p class="nota">${Lg('Remates por equipo: modelo validado fuera de muestra (Wyscout, minuto de cada remate) y escalado a la definición de API-Football. Como los remates se relacionan con los goles, se combinan solo con condiciones del mismo tipo y equipo; con otras, la conjunta del partido queda "no disponible". Las casas de nuestro proveedor no ofrecen remates por equipo: podés cargar tu cuota.', 'Validated per-team shots model.')}</p>` : `<p class="ma-sd">s/d</p>`,
      otr: `<p class="ma-sd">${Lg('s/d: posesión, faltas, fueras de juego, goleador y minuto del primer gol esperan datos con permiso de uso.', 'n/a: possession, fouls, offsides, scorer and first-goal minute await licensed data.')}</p>`};
    return `<div class="ma-sel-b"><p class="ma-y">${Lg('<b>Y</b>: todo lo que marcás tiene que cumplirse a la vez. <b>O</b>: solo dentro del resultado (1 y X = local o empate).', '<b>AND</b>: everything you tick must happen together. <b>OR</b>: only within the result (1 and X = home or draw).')}</p>
      <div class="ma-tabs" role="tablist">${TABS().map(([k, t]) => `<button type="button" role="tab" class="ma-tab${tab === k ? ' act' : ''}" data-bjtab="${esc(String(x.id))}|${k}" aria-selected="${tab === k}">${t}</button>`).join('')}</div>
      ${TABS().map(([k]) => `<div class="ma-pn" data-bjpn="${esc(String(x.id))}|${k}"${tab === k ? '' : ' hidden'}>${P[k]}</div>`).join('')}
      <p class="nota">${Lg('Cada opción muestra su % sola y su cuota teórica; "con lo tuyo" es cuánto quedaría todo junto en este partido si la sumás.', 'Each option shows its own % and fair odds; "with yours" is what the whole match would be if you add it.')}</p></div>`;
  }

  /* ---------- tarjeta de cada partido (maqueta de FAVIO) ---------- */
  function porque(x, p, R) {
    if (!R.A.length) return '';
    const e = esper(p), fuente = (q) => q.campo === 'k' ? Lg('Modelo 1X2 de AD (40 % Poisson + 60 % Elo; en Champions, Elo entre ligas). Validado fuera de muestra.', 'AD 1X2 model (40% Poisson + 60% Elo; Elo across leagues in the Champions League). Out-of-sample validated.')
      : q.campo === 'g' ? Lg(`Goles esperados del modelo: local ${e ? nf(e.eh, 2) : 's/d'}, visitante ${e ? nf(e.ea, 2) : 's/d'}; 44,4 % de los goles en el 1.er tiempo (8.577 partidos); ajustado al 1X2 del modelo.`, `Model expected goals: home ${e ? nf(e.eh, 2) : 'n/a'}, away ${e ? nf(e.ea, 2) : 'n/a'}; 44.4% of goals in the 1st half (8,577 matches); adjusted to the model 1X2.`)
      : /^[st][lv]$/.test(q.campo) ? Lg('Modelo de remates por equipo: esperado previo según los goles esperados de cada equipo (Wyscout, 1.940 partidos, escalado a API-Football), y en vivo aprende de lo que va. Validado fuera de muestra.', 'Per-team shots model, out-of-sample validated.')
      : /^[cy][lv]$/.test(q.campo) ? Lg('Total del modelo repartido entre los equipos según su fuerza (córners aprenden de lo que va). Validado en 1.940 partidos de Wyscout.', 'Total split by team strength, validated.')
      : ccEq(p) && q.campo !== 'k' && q.campo !== 'g' ? (q.campo === 'am' ? Lg(`Modelo por equipo: ${nf(ccEq(p).am, 2)} amarillas esperadas (cada equipo contra este rival), ajustado por la diferencia de goles. Validado fuera de muestra con API-Football (plan Pro), 5 grandes, Argentina, Brasil y copas europeas, temporada 2026/27.`, 'Per-team yellow-card model, out-of-sample validated.') : Lg(`Modelo por equipo: ${nf(ccEq(p).co, 2)} córners esperados (cada equipo contra este rival). Validado fuera de muestra con API-Football (plan Pro), 5 grandes, Argentina, Brasil y copas europeas, temporada 2026/27.`, 'Per-team corner model, out-of-sample validated.'))
      : q.campo === 'am' ? Lg('Promedio de amarillas de la liga (1.940 partidos de Wyscout 2017/18, CC BY 4.0), ajustado por la diferencia final de goles. No distingue equipos.', 'League yellow-card average (1,940 Wyscout 2017/18 matches, CC BY 4.0), adjusted by final goal difference. Does not distinguish teams.')
      : Lg('Promedio de córners de la liga (1.940 partidos de Wyscout 2017/18, CC BY 4.0). No distingue equipos.', 'League corner average (1,940 Wyscout 2017/18 matches, CC BY 4.0). Does not distinguish teams.');
    return `<details class="ma-pq"><summary>${Lg('¿Por qué este porcentaje?', 'Why this percentage?')}</summary>
      <ul class="ma-pql">${R.A.map((q) => `<li><b>${esc(q.txt)}: ${P1(q.p)}</b><small>${fuente(q)}</small></li>`).join('')}</ul>
      <p class="nota">${Lg(`Datos de la base al ${esc((S.gen || '').slice(0, 16).replace('T', ' ') || 's/d')}. Modelo: ${VERSION_M}. El % es una predicción del modelo; la tabla de abajo es frecuencia histórica (lo que pasó), que no es lo mismo.`, `Database as of ${esc((S.gen || '').slice(0, 16).replace('T', ' ') || 'n/a')}. Model: ${VERSION_M}. The % is a model prediction; the table below is historical frequency (what happened), which is not the same.`)}</p>
      ${evid(x, p)}</details>`;
  }
  function tarjeta(x, i) {
    const p = partido(x.id), nm = eq(x.t), R = sels(x, p), id = esc(String(x.id)), V = R.V;
    const col = S.ui.bjCol && S.ui.bjCol[x.id], J = V ? x.pv : R.J, abierto = !R.I.length || S.ui.bjAct === String(x.id);
    const cab = `<div class="ma-cab"><span class="bj-num">${i + 1}</span><a class="ma-eq" href="#partido-${id}"><span>${crest(x.l)}<b>${esc(nm[0] || '')}</b></span><i>vs</i><span>${crest(x.v)}<b>${esc(nm[1] || '')}</b></span></a>
      <span class="ma-meta"><small>${esc(compN(p ? p.c : x.c))}</small><small>${p ? fh(p.f) : ''}</small></span>
      <button type="button" class="ma-chev" data-bjcol="${id}" aria-expanded="${!col}" aria-label="${col ? Lg('Expandir', 'Expand') : Lg('Contraer', 'Collapse')}">${col ? '▾' : '▴'}</button><button class="btn cb-x" data-bjdel="${i}" aria-label="${Lg('Quitar partido', 'Remove match')}">×</button></div>`;
    if (col) return `<li class="bj-card ma-card" data-bjcard="${id}">${cab}<p class="ma-mini">${R.A.length} ${Lg('acontecimientos', 'events')} · ${Lg('juntos', 'together')} <b class="ma-pj">${vv(J)}</b> · ${Lg('cuota teórica', 'fair odds')} ${CT(J)}${chipV(x)}</p></li>`;
    const est = p && empezo(p) ? `<p class="nota">${Lg('El partido ya empezó: se muestra el cálculo de antes del partido; cargá "En vivo" para actualizarlo.', 'The match has started: the pre-match calculation is shown; enter "Live" to update it.')}</p>` : '';
    const lista = R.I.length ? `<ul class="ma-rows">${R.I.map((q) => fila(q, i, V, x)).join('')}</ul>` : `<p class="ma-vacio">${Lg('Todavía no elegiste acontecimientos de este partido. Abrí "Agregar acontecimientos" y tocá los que quieras.', 'No events picked for this match yet. Open "Add events" and tap the ones you want.')}</p>`;
    const res = `<div class="ma-res"><p class="ma-st">${Lg('Todo junto en este partido', 'All together in this match')}${chipV(x)}</p>
      <div class="ma-kv"><span>${Lg('Prob. conjunta', 'Joint prob.')}</span><b class="ma-pj">${vv(J)}</b></div>
      <div class="ma-kv"><span>${Lg('Cuota teórica', 'Fair odds')}</span><b class="ma-ot">${CT(J)}</b></div>
      ${V ? `<div class="ma-kv"><span>${Lg('Antes del partido', 'Before kick-off')}</span><b class="ma-ot">${P1(R.J)}</b></div>` : ''}
      ${R.A.length ? `<div class="ma-kv"><span>${Lg('Condiciones', 'Conditions')}: ${R.A.length} · ${Lg('promedio', 'average')}</span><b class="ma-pa">${P1(R.A.reduce((a, q) => a + (q.p || 0), 0) / R.A.length)}</b></div><div class="ma-kv"><span>${Lg('Falla al menos una', 'At least one fails')}</span><b class="ma-ot">${R.J == null ? 's/d' : P1(1 - R.J)}</b></div>` : ''}
      ${R.A.length > 1 && R.J > 0 ? `<p class="ma-ind">${Lg(`Si fueran independientes: ${P1(R.ind)}. Con la relación real dentro del partido: ${P1(R.J)}.`, `If independent: ${P1(R.ind)}. With the real relation within the match: ${P1(R.J)}.`)}</p>` : ''}
      ${R.A.length > 1 ? (() => { const P0 = R.A.map((q) => q.p).filter((v) => v != null); if (P0.length < 2) return ''; const lo = Math.max(0, P0.reduce((s1, v) => s1 + v, 0) - (P0.length - 1)), hi = Math.min(...P0), cc = R.A.some((q) => ['co', 'c1', 'c2'].includes(q.campo)) && R.A.some((q) => !['co', 'c1', 'c2'].includes(q.campo));
        return `<p class="ma-fr">${Lg(`Límites matemáticos (Fréchet), sin suponer ninguna relación: entre <b>${P1(lo)}</b> y <b>${P1(hi)}</b>. El cálculo AD cae dentro de ese rango.`, `Mathematical bounds (Fréchet), assuming no relation: between <b>${P1(lo)}</b> and <b>${P1(hi)}</b>.`)}${cc ? ' ' + Lg('Ojo: la relación entre córners y goles no está medida; el modelo los toma como independientes, por eso el rango importa.', 'Note: the corners-goals relation is not measured; the model treats them as independent.') : ''}</p>`; })() : ''}
      ${(() => { const cb = casaB(x); return `<label class="ma-casa"><span>${Lg('Cuota de la casa del partido (todo junto)', 'Bookmaker odds for the match (all together)')}</span><input type="number" min="1.01" step="0.01" inputmode="decimal" value="${x.casa > 1 ? x.casa : ''}" data-bjcasa="${i}" placeholder="${cb && cb.auto ? nf(cb.c, 2) : '—'}"></label>
      ${cb ? `<p class="ma-cmp">${imp(cb.c)}${cb.auto ? ` <small>(${Lg('auto', 'auto')})</small>` : ''}<br>${Lg('Modelo', 'Model')} <b class="ma-pj">${P1(R.J)}</b> · ${CT(R.J)}: ${Math.abs(R.J - 1 / cb.c) < 0.005 ? Lg('casi lo mismo', 'about the same') : `${nf(Math.abs(100 * (R.J - 1 / cb.c)), 1)} ${Lg('puntos', 'points')} ${R.J > 1 / cb.c ? Lg('más', 'more') : Lg('menos', 'less')}`}</p>` : `<p class="ma-cmp"><span class="ma-com nd">${Lg('Para combinados la casa ajusta la cuota: escribí la que te muestra.', 'For combos the bookmaker adjusts the odds: type the one it shows.')}</span></p>`}`; })()}</div>`;
    const alerta = R.A.some((q) => q.inc) ? `<p class="ma-alerta no">${Lg('Hay condiciones incompatibles: no pueden cumplirse a la vez, por eso este partido da 0 %. Desactivá o quitá una.', 'Some conditions are incompatible: they cannot happen together, so this match is 0%. Turn one off or remove it.')}</p>`
      : R.A.some((q) => q.red) ? `<p class="ma-alerta am">${Lg('Hay una condición redundante: ya está incluida en otra (por ejemplo, ambos marcan ya implica más de 1,5 goles). No baja el %: no se penaliza dos veces.', 'A condition is redundant: it is implied by another (e.g. both teams score implies over 1.5 goals). It does not lower the %: no double penalty.')}</p>` : '';
    return `<li class="bj-card ma-card" data-bjcard="${id}">${cab}${chipConf(p)}${est}
      ${p ? `<div class="bj-forma"><span>${crest(x.l)}${forma(x.l, p.f)}</span><span>${crest(x.v)}${forma(x.v, p.f)}</span><small>${Lg('últimos 5 (G gana, E empata, P pierde; el más reciente primero)', 'last 5 (W/D/L, most recent first)')}</small></div>` : ''}
      <div class="ma-body"><div class="ma-sel"><p class="ma-st">${Lg('Acontecimientos seleccionados', 'Selected events')} (${R.A.length}${R.I.length > R.A.length ? ` ${Lg('de', 'of')} ${R.I.length}` : ''})</p>${lista}</div>${res}</div>${alerta}
      ${R.A.length > 1 && R.J != null ? `<div class="rg-bar bj-esc-p">${R.A.map((q, j) => `<div><span>${j ? '+ ' + esc(minus(q.txt)) : esc(q.txt)}</span><i><b class="rg-c" style="width:${100 * q.acum}%"></b></i><em>${P1(q.acum)}${j ? ` <small>−${nf(100 * q.caida, 1)}</small>` : ''}</em></div>`).join('')}</div>` : ''}
      <details class="ma-add"${abierto ? ' open' : ''}><summary>+ ${Lg('Agregar acontecimientos a este partido', 'Add events to this match')}</summary>${selector(x, i, p, R.A)}</details>
      ${p ? formVivo(x, i) : ''}${p ? porque(x, p, R) : ''}
      <div class="bj-links"><a href="#partido-${id}">${Lg('Análisis completo del partido', 'Full match analysis')} →</a></div></li>`;
  }

  /* O-165 (FAVIO 8-dic, PRIORIDAD): en la boleta en vivo, agrupar las selecciones por situación y por tipo,
     con la probabilidad en conjunto de cada grupo calculada con el mismo motor (no se multiplican: respeta las dependencias) */
  const TIPOS_V = () => [['k', Lg('Resultado', 'Result')], ['g', Lg('Goles', 'Goals')], ['co|c1|c2|cl|cv', Lg('Córners', 'Corners')], ['am|yl|yv', Lg('Tarjetas', 'Cards')], ['sl|sv|tl|tv', Lg('Remates', 'Shots')]];
  function gruposVivo(x, p, A) {
    if (!p) return '';
    const V = x.vivo, conj = (L) => { if (!L.length) return null; try { return pIV(p, L, V); } catch (e) { return null; } };
    const ya = A.filter((q) => q.pv != null && q.pv >= 0.9995), no = A.filter((q) => q.pv != null && q.pv <= 0.0005), sd = A.filter((q) => q.pv == null), jg = A.filter((q) => q.pv != null && q.pv > 0.0005 && q.pv < 0.9995);
    const item = (q) => `<li><span>${esc(q.txt)}</span><b>${P1(q.pv)}</b>${q.p != null ? `<small>${Lg('previo', 'pre-match')} ${P1(q.p)}</small>` : ''}</li>`;
    const caja = (cl, t, L, extra) => (L.length ? `<div class="bj-gv-c bj-gv-${cl}"><p><b>${t}</b> <small>(${L.length})</small>${extra || ''}</p><ul>${L.map(item).join('')}</ul></div>` : '');
    const pj = conj(jg), sit = caja('ya', Lg('Ya cumplidas', 'Already won'), ya)
      + caja('jg', Lg('En juego', 'Still open'), jg, jg.length > 1 && pj != null ? ` · ${Lg('todas juntas', 'all together')} <b>${P1(pj)}</b>` : '')
      + caja('no', Lg('Ya no se pueden cumplir', 'Can no longer happen'), no) + caja('sd', Lg('Sin dato en vivo', 'No live data'), sd);
    const tipos = TIPOS_V().map(([k, t]) => { const L = A.filter((q) => k.split('|').includes(q.campo)); if (!L.length) return ''; const c = conj(L), c0 = (() => { try { return pI(p, L); } catch (e) { return null; } })();
      return `<tr><th>${t} <small>(${L.length})</small></th><td><b>${P1(c)}</b></td><td><small>${P1(c0)}</small></td></tr>`; }).filter(Boolean);
    return `<div class="bj-gv"><p class="bj-gv-t">${Lg('Por situación', 'By situation')}</p><div class="bj-gv-g">${sit}</div>
      ${tipos.length > 1 ? `<p class="bj-gv-t">${Lg('Por tipo, en conjunto', 'By type, together')}</p><div class="tabla-scroll"><table class="bj-gv-tab"><thead><tr><th></th><th>${Lg('Ahora', 'Now')}</th><th>${Lg('Previo', 'Pre-match')}</th></tr></thead><tbody>${tipos.join('')}</tbody></table></div>` : ''}
      <p class="nota">${Lg(`Todo junto: ${P1(x.pv)}. Cada grupo se calcula con el mismo motor que la boleta, teniendo en cuenta que los acontecimientos de un mismo partido dependen entre sí; por eso no sale de multiplicar los %.`, `All together: ${P1(x.pv)}. Each group uses the same engine as the slip, accounting for dependence between events in one match, so it is not the product of the %.`)}</p></div>`;
  }

  /* carga en vivo, a mano: minuto, marcador y lo que va del partido */
  function formVivo(x, i) {
    const v = x.vivo || {}, err = x.vivo ? validarV(v) : [], t = Number(v.min), R = sels(x, partido(x.id)), z = arma(R.A);
    const campo = (k, et, ph, ok = true) => (ok ? `<label><span>${et}</span><input type="number" inputmode="numeric" min="${LIMV[k][0]}" max="${LIMV[k][1]}" step="1" value="${num(v[k]) ? v[k] : ''}" data-bjv="${i}:${k}" placeholder="${ph}"></label>` : '');
    const usaHT = usaTiempos(z.g.join('&')), hayCo = !!(z.co.length || z.c1.length || z.c2.length), falta = [];
    if (x.vivo && !err.length) {
      if (t >= 45 && usaHT && !(num(v.hl) && num(v.hv))) falta.push(Lg('el marcador del entretiempo', 'the half-time score'));
      if (hayCo && !num(v.co)) falta.push(Lg('los córners que van', 'corners so far'));
      if ((z.c1.length || z.c2.length) && t >= 45 && !num(v.co1)) falta.push(Lg('los córners del 1.er tiempo', '1st-half corners'));
      if (z.am.length && !num(v.am)) falta.push(Lg('las amarillas que van', 'yellows so far'));
    }
    const ya = R.A.filter((q) => q.pv != null && q.pv >= 0.9995), no = R.A.filter((q) => q.pv != null && q.pv <= 0.0005);
    return `<details class="bj-vivo"${x.vivo ? ' open' : ''}><summary>${x.vivo ? `<span class="bj-chv">${Lg('EN VIVO', 'LIVE')}</span> ` : ''}${Lg('En vivo: cargá cómo va el partido', 'Live: enter how the match is going')}</summary>
      ${x.vivo && x.vivo.auto && !x.vivoManual ? `<p class="bj-dob"><span class="bj-chv">AUTO</span> ${Lg(`Automático: estado y marcador de football-data.org (el plan gratis llega con unos minutos de demora), ${x.vivo.minFuente === 'estimado' ? 'minuto estimado con la hora de inicio' : 'minuto de la fuente'}. Última lectura: ${esc(new Date(x.vivo.auto).toLocaleTimeString())}. Córners y amarillas siguen siendo a mano (no hay fuente gratis).`, `Automatic: status and score from football-data.org (free plan, a few minutes late), ${x.vivo.minFuente === 'estimado' ? 'minute estimated from kick-off time' : 'minute from the source'}. Last read: ${esc(new Date(x.vivo.auto).toLocaleTimeString())}. Corners and yellows are still manual (no free source).`)}</p>` : ''}
      ${x.vivoManual ? `<button type="button" class="btn" data-bjvauto="${i}">${Lg('Volver a automático', 'Back to automatic')}</button>` : ''}
      <p class="nota">${Lg('Modo manual: escribí el minuto y el marcador; si elegiste córners o tarjetas, también lo que va. Todo se recalcula al salir de cada casilla. La carga automática espera una fuente gratis y confiable (s/d por ahora). Remates, remates al arco, xG y cambios: s/d en esta versión.', 'Manual mode: type the minute and the score; if you picked corners or cards, also the count so far. Everything updates when you leave each box. Automatic loading awaits a free, reliable source (n/a for now). Shots, shots on target, xG and substitutions: n/a in this version.')}</p>
      <div class="bj-vg">${campo('min', Lg('Minuto', 'Minute'), '60')}${campo('gl', Lg('Goles local', 'Home goals'), '0')}${campo('gv', Lg('Goles visitante', 'Away goals'), '0')}
        ${campo('hl', Lg('Local al entretiempo', 'Home at half-time'), '—', t >= 45 || usaHT)}${campo('hv', Lg('Visitante al entretiempo', 'Away at half-time'), '—', t >= 45 || usaHT)}
        ${campo('co', Lg('Córners que van', 'Corners so far'), '—', hayCo)}${campo('co1', Lg('Córners del 1.er tiempo', '1st-half corners'), '—', !!(z.c1.length || z.c2.length) && (t >= 45 || !num(v.min)))}
        ${campo('am', Lg('Amarillas que van', 'Yellows so far'), '—', !!z.am.length)}${campo('rl', Lg('Rojas local', 'Home reds'), '0')}${campo('rv', Lg('Rojas visitante', 'Away reds'), '0')}</div>
      ${err.length ? `<p class="bj-err" role="alert">${err.map(esc).join(' ')}</p>` : ''}${falta.length ? `<p class="bj-err">${Lg('Para calcular falta', 'To calculate, enter')}: ${falta.join(', ')}.</p>` : ''}
      ${x.vivo && !err.length && x.pv != null ? `<p class="bj-dob"><b>${Lg(`Minuto ${t}: este partido pasa de ${P1(x.p)} (antes del partido) a ${P1(x.pv)} ahora.`, `Minute ${t}: this match goes from ${P1(x.p)} (before kick-off) to ${P1(x.pv)} now.`)}</b> ${ya.length ? Lg(`Ya se cumplió: ${ya.map((q) => esc(minus(q.txt))).join(', ')}.`, `Already happened: ${ya.map((q) => esc(minus(q.txt))).join(', ')}.`) : ''} ${no.length ? Lg(`Ya no se puede cumplir: ${no.map((q) => esc(minus(q.txt))).join(', ')}.`, `Can no longer happen: ${no.map((q) => esc(minus(q.txt))).join(', ')}.`) : ''}</p>` : ''}
      ${x.vivo && !err.length && x.pv != null && R.A.length > 1 ? gruposVivo(x, partido(x.id), R.A) : ''}
      <p class="nota">${Lg('Goles y resultado: modelo AD Live (validado en 1.940 partidos). Córners y amarillas: lo que falta según el minuto y lo que va (a los 45\' y 60\' coincide con la realidad a ±1 punto). Revisá el minuto y el marcador en una fuente oficial.', 'Goals and result: AD Live model (validated on 1,940 matches). Corners and yellows: what is left given the minute and the count so far (within ±1 point of reality at 45\' and 60\'). Check minute and score with an official source.')}</p>
      ${x.vivo ? `<button type="button" class="btn" data-bjvq="${i}">${Lg('Quitar datos en vivo', 'Clear live data')}</button>` : ''}</details>`;
  }

  /* ---------- agregar otro partido sin salir de la pantalla ---------- */
  function buscador(L) {
    if (!S.ui.bjAdd) return '';
    if (L.length >= MAX) return `<section class="pan ma-bus" id="maBus"><p class="nota">${Lg(`Llegaste al máximo de ${MAX} partidos. Quitá uno para sumar otro.`, `You reached the maximum of ${MAX} matches. Remove one to add another.`)}</p></section>`;
    const ya = new Set(L.map((x) => String(x.id))), ahora = Date.now(), nm = (t) => (AD.CP.nom ? AD.CP.nom(t) : nomE(t));
    const P = (S.P || []).filter((p) => p.m && p.m.p1 != null && p.f && new Date(p.f).getTime() > ahora && !ya.has(String(p.id))).sort((a, b) => (a.f < b.f ? -1 : 1)).slice(0, 250);
    return `<section class="pan ma-bus" id="maBus"><div class="ma-bh"><h3>${Lg('Agregar otro partido', 'Add another match')}</h3><button type="button" class="btn" data-bjadd="0">${Lg('Cerrar', 'Close')}</button></div>
      <label class="ma-bq"><span class="sr">${Lg('Buscar', 'Search')}</span><input type="search" data-bjbus="1" placeholder="${Lg('Buscar equipo o liga', 'Search team or league')}" autocomplete="off"></label>
      <p class="nota">${Lg(`Partidos que todavía no empezaron y tienen % del modelo (${P.length}). Tu análisis no se pierde: el partido se suma abajo.`, `Upcoming matches with a model % (${P.length}). Your analysis is kept: the match is added below.`)}</p>
      <ul class="ma-bl">${P.map((p) => `<li data-q="${esc((nm(p.l) + ' ' + nm(p.v) + ' ' + compN(p.c)).toLowerCase())}"><button type="button" data-bjnuevo="${p.id}"><span class="ma-bt">${crest(p.l)}${esc(nomE(p.l))} - ${esc(nomE(p.v))}${crest(p.v)}</span><small>${esc(compN(p.c))} · ${fh(p.f)}</small><b>+</b></button></li>`).join('') || `<li class="nota">${Lg('No hay partidos próximos con modelo en los datos.', 'No upcoming matches with a model in the data.')}</li>`}</ul></section>`;
  }

  /* ---------- análisis guardados: originales inalterables para validar después (DataBank) ---------- */
  const KG = 'ad_analisis_guardados';
  const leeG = () => { try { const x = JSON.parse(localStorage.getItem(KG) || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
  const ponG = (G) => { try { localStorage.setItem(KG, JSON.stringify(G.slice(-50))); return true; } catch (e) { return false; } };
  function foto(L) {
    const A = activos(L), ahora = new Date().toISOString();
    const P = A.map((x) => { const p = partido(x.id), R = sels(x, p); return {id: x.id, partido: x.t, competicion: x.c, fecha: p && p.f, eleccion: {k: x.k, g: x.g || '', co: x.co || '', c1: x.c1 || '', c2: x.c2 || '', am: x.am || '', cl: x.cl || '', cv: x.cv || '', yl: x.yl || '', yv: x.yv || '', sl: x.sl || '', sv: x.sv || '', tl: x.tl || '', tv: x.tv || '', off: x.off || []},
      acontecimientos: R.A.map((q) => ({clave: q.key, texto: q.txt, p_individual: q.p, p_acumulada: q.acum})), p_conjunta: R.J, p_independiente: R.ind, cuota_teorica: R.J > 0 ? 1 / R.J : null, cuota_comercial: x.casa > 1 ? x.casa : null, cuota_comercial_efectiva: casaB(x), cuotas_por_seleccion: Object.fromEntries(R.A.map((q) => [q.key, cuotaSel(x, q)])),
      vivo: x.vivo ? {datos: x.vivo, p: x.pv, hora: ahora} : null, goles_esperados: esper(p)}; });
    const T = P.reduce((a, q) => a * (q.p_conjunta == null ? 1 : q.p_conjunta), 1), ev = P.flatMap((q) => q.acontecimientos);
    const fCC = CCE && CCE.fuente ? `córners y amarillas por equipo: ${CCE.fuente}, datos hasta ${CCE.hasta || '¿?'}; si falta un equipo, promedio de su liga` : 'córners y amarillas: promedio de liga (Wyscout 2017/18, CC BY 4.0)';
    return {id: 'AN-' + Date.now().toString(36).toUpperCase(), creado: ahora, version_modelo: VERSION_M, datos_al: S.gen || null, fuentes: ['modelo 1X2 AD', 'goles esperados AD', fCC],
      partidos: P, n_acontecimientos: ev.length, promedio_individual: ev.length ? ev.reduce((a, q) => a + (q.p_individual || 0), 0) / ev.length : null,
      promedio_individual_nota: 'promedio descriptivo: NO es la probabilidad conjunta', supuesto_entre_partidos: 'independencia (hipótesis, sin medir)', dependencias_compartidas: compartidos(A), p_total: T, p_falla_alguna: 1 - T, cuota_teorica_total: T > 0 ? 1 / T : null, resultado_final: null};
  }
  /* resultado y goles se pueden verificar con el marcador final; córners y tarjetas: s/d (no hay datos finales por partido) */
  function verificar(G) {
    let n = 0, fin0 = 0, ok = true, sd = false;
    for (const q of G.partidos) { n++; const p = partido(q.id); if (!p || p.gl == null || !(AD.CP.fin && AD.CP.fin(p))) { ok = null; continue; } fin0++;
      const hh = p.gl, aa = p.gv, ht = p.hl != null && p.hv != null, c = {h1: ht ? p.hl : 0, a1: ht ? p.hv : 0, h2: ht ? hh - p.hl : hh, a2: ht ? aa - p.hv : aa}, r = hh > aa ? 0 : hh === aa ? 1 : 2;
      for (const a of q.acontecimientos) { const [campo, cod] = a.clave.split('|'); if (campo === 'k') { if (!RS(Number(cod)).includes(r)) ok = ok === null ? null : false; } else if (campo === 'g') { if (usaTiempos(cod) && !ht) sd = true; else if (!okG(cod, c)) ok = ok === null ? null : false; } else sd = true; } }
    return {n, fin0, ok, sd};
  }
  /* P5 (orden V3.0 y V2.0 punto 12): cómo le fue al modelo en tus análisis guardados. Cada condición verificable (resultado y goles) de un
     partido terminado se cuenta una sola vez, con la estimación ORIGINAL (la del primer guardado). Brier, Log Loss y calibración por franja. */
  function medicion(G) {
    const vis = new Map(), J = new Map();
    for (const g of G.slice().sort((a0, b0) => (a0.creado < b0.creado ? -1 : 1))) for (const q of g.partidos) {
      const p = partido(q.id); if (!p || p.gl == null || !(AD.CP.fin && AD.CP.fin(p))) continue;
      const hh = p.gl, aa = p.gv, ht = p.hl != null && p.hv != null, c = {h1: ht ? p.hl : 0, a1: ht ? p.hv : 0, h2: ht ? hh - p.hl : hh, a2: ht ? aa - p.hv : aa}, r = hh > aa ? 0 : hh === aa ? 1 : 2;
      let todo = true, ok = true;
      for (const a0 of q.acontecimientos) { const [campo, cod] = a0.clave.split('|'); let y = null;
        if (campo === 'k') y = RS(Number(cod)).includes(r) ? 1 : 0; else if (campo === 'g' && !(usaTiempos(cod) && !ht)) y = okG(cod, c) ? 1 : 0;
        if (y == null || a0.p_individual == null) { todo = false; continue; } if (!y) ok = false;
        const k0 = `${q.id}|${a0.clave}`; if (!vis.has(k0)) vis.set(k0, {p: a0.p_individual, y}); }
      if (todo && q.p_conjunta != null && q.acontecimientos.length > 1 && !J.has(q.id)) J.set(q.id, {p: q.p_conjunta, y: ok ? 1 : 0});
    }
    const met = (X) => { if (!X.length) return null; const cl = (v) => Math.min(1 - 1e-6, Math.max(1e-6, v)); return {n: X.length, brier: X.reduce((s0, z) => s0 + (z.p - z.y) ** 2, 0) / X.length, ll: X.reduce((s0, z) => s0 - (z.y ? Math.log(cl(z.p)) : Math.log(1 - cl(z.p))), 0) / X.length, acierto: X.reduce((s0, z) => s0 + z.y, 0) / X.length, media: X.reduce((s0, z) => s0 + z.p, 0) / X.length}; };
    const I = [...vis.values()], F = [[0, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1.01]].map(([a0, b0]) => { const X = I.filter((z) => z.p >= a0 && z.p < b0); return {t: `${nf(100 * a0, 0)}–${nf(Math.min(100, 100 * b0), 0)}%`, n: X.length, p: X.length ? X.reduce((s0, z) => s0 + z.p, 0) / X.length : null, f: X.length ? X.reduce((s0, z) => s0 + z.y, 0) / X.length : null}; });
    return {ind: met(I), conj: met([...J.values()]), F};
  }
  function seccionMedicion(G) {
    const M = medicion(G), f3 = (v) => nf(v, 3);
    if (!M.ind) return `<div class="ma-med"><p class="ma-st">${Lg('Cómo le fue al modelo', 'How the model did')}</p><p class="nota">${Lg('Todavía no hay partidos terminados en tus análisis guardados. Cuando terminen, acá se mide cada condición de resultado y goles con Brier y Log Loss (córners y tarjetas: s/d, no hay datos finales por partido).', 'No finished matches in your saved analyses yet.')}</p></div>`;
    const fila = (t, m) => (m ? `<tr><th>${t}</th><td>${m.n}</td><td>${P1(m.media)}</td><td>${P1(m.acierto)}</td><td><b>${f3(m.brier)}</b></td><td>${f3(m.ll)}</td></tr>` : `<tr><th>${t}</th><td colspan="5" class="nd">s/d</td></tr>`);
    return `<div class="ma-med"><p class="ma-st">${Lg('Cómo le fue al modelo en tus análisis', 'How the model did in your analyses')} <span class="tag">${Lg('medido', 'measured')}</span></p>
      <div class="tabla-scroll"><table class="ma-tab-c"><thead><tr><th></th><th>n</th><th>${Lg('% medio AD', 'Avg AD %')}</th><th>${Lg('Se cumplió', 'Happened')}</th><th>Brier</th><th>Log Loss</th></tr></thead><tbody>${fila(Lg('Cada condición', 'Each condition'), M.ind)}${fila(Lg('Partido todo junto', 'Whole match'), M.conj)}</tbody></table></div>
      <p class="ma-st">${Lg('Calibración: ¿lo que AD dijo X % pasó X % de las veces?', 'Calibration: did X% happen X% of the time?')}</p>
      <div class="tabla-scroll"><table class="ma-tab-c"><thead><tr><th>${Lg('Franja', 'Band')}</th><th>n</th><th>${Lg('AD dijo', 'AD said')}</th><th>${Lg('Pasó', 'Happened')}</th></tr></thead><tbody>${M.F.map((z) => `<tr><td>${z.t}</td><td>${z.n}</td><td>${z.n ? P1(z.p) : '—'}</td><td>${z.n ? P1(z.f) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <p class="nota">${Lg(`Brier: 0 es perfecto; decir siempre 50 % da 0,250. Log Loss: más bajo es mejor; siempre 50 % da 0,693. Cada condición se cuenta una vez, con la estimación original del primer guardado. Con menos de 30 casos (hay ${M.ind.n}), la medición todavía es poco confiable.`, `Brier: 0 is perfect; always 50% gives 0.250. Log Loss: lower is better; always 50% gives 0.693. Fewer than 30 cases (there are ${M.ind.n}) is still unreliable.`)}</p></div>`;
  }
  function guardados() {
    const G = leeG(); if (!G.length) return '';
    return `<details class="pan ma-gd"><summary>${Lg('Mis análisis guardados', 'My saved analyses')} (${G.length})</summary>
      <p class="nota">${Lg('Cada análisis guarda los % originales con la hora y la versión del modelo, y no se modifica nunca: sirve para medir después si el modelo acertó (Brier y calibración). Se guarda solo en este navegador.', 'Each analysis keeps the original % with time and model version and is never modified: it is used later to measure whether the model was right (Brier and calibration). Stored only in this browser.')}</p>
      <ul class="ma-gl">${G.slice().reverse().map((g) => { const v = verificar(g); return `<li><div><b>${esc(g.id)}</b> · ${esc(fh(g.creado))}<small>${g.partidos.length} ${Lg('partidos', 'matches')} · ${g.n_acontecimientos} ${Lg('acont.', 'events')} · ${Lg('total', 'total')} ${P1(g.p_total)} · ${Lg('cuota teórica', 'fair odds')} ${CT(g.p_total)}</small>
        <small>${v.fin0 < v.n ? Lg(`Terminados: ${v.fin0} de ${v.n}`, `Finished: ${v.fin0} of ${v.n}`) : v.ok === false ? `<span class="ma-es no">${Lg('no se cumplió', 'lost')}</span>` : v.sd ? Lg('resultado y goles cumplidos; córners/tarjetas: s/d', 'result and goals won; corners/cards: n/a') : `<span class="ma-es ok">${Lg('se cumplió', 'won')}</span>`}</small></div>
        <span class="fila-btn"><button type="button" class="btn" data-bjrest="${esc(g.id)}">${Lg('Abrir', 'Open')}</button><button type="button" class="btn" data-bjexp="${esc(g.id)}">JSON</button><button type="button" class="btn" data-bjgdel="${esc(g.id)}" aria-label="${Lg('Borrar', 'Delete')}">×</button></span></li>`; }).join('')}</ul>
      ${seccionMedicion(G)}
      <div class="fila-btn"><button type="button" class="btn" data-bjexp="*">${Lg('Exportar todo (JSON para DataBank)', 'Export all (JSON for DataBank)')}</button></div></details>`;
  }
  const bajar = (nombre, obj) => { try { const b = new Blob([JSON.stringify(obj, null, 2)], {type: 'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) { alert(Lg('No se pudo descargar en este navegador.', 'Could not download in this browser.')); } };

  /* AD Marginal Probability Impact: caída en puntos porcentuales y caída relativa (80 → 60 % = −20 pp, −25 % relativo) */
  const caidaTxt = (antes, ahora) => { if (antes == null || ahora == null) return '—'; const d = antes - ahora; if (Math.abs(d) < 5e-5) return `<span class="ma-c0">${Lg('sin cambio', 'no change')}</span>`; return `−${nf(100 * d, 1)} ${Lg('pp', 'pp')}<small class="ma-rel">−${nf(antes > 0 ? 100 * d / antes : 0, 1)} % ${Lg('relativo', 'relative')}</small>`; };
  /* dependencias compartidas ENTRE partidos (paquete maestro 18-dic, §4): el mismo equipo en dos partidos del análisis o dos partidos
     del mismo equipo el mismo día. Solo se avisa; no se inventa una correlación. */
  function compartidos(A) {
    const eq = {}, o = [];
    for (const x of A) { const p = partido(x.id); if (!p) continue; for (const t of [p.l, p.v]) if (t != null) (eq[t] ||= []).push(x.id); }
    for (const [t, ids] of Object.entries(eq)) if (new Set(ids).size > 1) { const n = nomE(t); o.push(Lg(`el equipo ${n}`, `the team ${n}`)); }
    return o;
  }
  AD.jugadaCompartidos = compartidos;
  /* ---------- vista "Detalle del cálculo": A cada uno, B cada partido, C total, con la cuenta ---------- */
  function detalle(L) {
    const A = activos(L), T = total(A), conCasa = A.length && A.every((x) => casaB(x)), casaT = conCasa ? A.reduce((s0, x) => s0 * casaB(x).c, 1) : 0;
    const bloques = A.map((x, i) => { const p = partido(x.id), R = sels(x, p);
      return `<div class="bj-nb"><p class="bj-nt"><span class="bj-num">${i + 1}</span>${esc(x.t)}${chipV(x)}</p>
        <div class="tabla-scroll"><table class="ma-tab-c"><thead><tr><th>${Lg('Condición', 'Condition')}</th><th>${Lg('Sola', 'Alone')}</th><th>${Lg('Cuota teór.', 'Fair odds')}</th><th>${Lg('Acumulado', 'Cumulative')}</th><th>${Lg('Baja', 'Drop')}</th></tr></thead><tbody>
        ${R.A.map((q, j) => `<tr><td><span class="bj-lv bj-A">A</span> ${esc(q.txt)}${q.red ? ` <small class="ma-fl am">${Lg('redundante', 'redundant')}</small>` : ''}${q.inc ? ` <small class="ma-fl no">${Lg('incompatible', 'incompatible')}</small>` : ''}</td><td class="ma-pc">${P1(q.p)}</td><td>${CT(q.p)}</td><td class="ma-pc">${P1(q.acum)}</td><td>${j ? caidaTxt(R.A[j - 1].acum, q.acum) : '—'}</td></tr>`).join('')}
        <tr class="ma-trB"><td><span class="bj-lv bj-B">B</span> ${Lg('Este partido, todo junto', 'This match, all together')}</td><td class="ma-pc">${vv(x.vivo ? x.pv : R.J)}</td><td>${CT(x.vivo ? x.pv : R.J)}</td><td colspan="2">${imp(casaB(x) ? casaB(x).c : 0)}</td></tr></tbody></table></div>
        ${R.A.length > 1 ? `<p class="nota">${Lg(`Promedio descriptivo de sus condiciones (NO es la probabilidad conjunta): ${P1(R.A.reduce((a, q) => a + (q.p || 0), 0) / R.A.length)}. Multiplicadas como independientes: ${P1(R.ind)}. Con la relación real (grilla de marcadores del modelo): <b>${P1(R.J)}</b>.`, `Descriptive average of its conditions (NOT the joint probability): ${P1(R.A.reduce((a, q) => a + (q.p || 0), 0) / R.A.length)}. Multiplied as independent: ${P1(R.ind)}. With the real relation (model score grid): <b>${P1(R.J)}</b>.`)}</p>` : ''}</div>`; }).join('');
    const dep = compartidos(A);
    const formula = A.length > 1 ? `<p class="ma-form">C = ${A.map((x) => P1(pe(x))).join(' × ')} = <b>${P1(T)}</b></p>
      <p class="nota">${Lg('Entre partidos distintos se multiplica suponiendo que son independientes. Es un supuesto, no una medición.', 'Across different matches the probabilities are multiplied assuming independence. That is an assumption, not a measurement.')}</p>${rangoTxt(A)}
      ${dep.length ? `<p class="nota bj-dep" role="note">⚠ ${Lg(`Hay partidos que comparten ${dep.map((d) => esc(d)).join(', ')}. Sus resultados pueden estar relacionados y la independencia es menos creíble. Rango posible sin suponer nada (Fréchet): ${P1(Math.max(0, A.reduce((a, x) => a + pe(x), 0) - (A.length - 1)))} a ${P1(Math.min(...A.map(pe)))}.`, `Some matches share ${dep.map((d) => esc(d)).join(', ')}. Their outcomes may be related, so independence is less credible. Possible range with no assumption (Fréchet): ${P1(Math.max(0, A.reduce((a, x) => a + pe(x), 0) - (A.length - 1)))} to ${P1(Math.min(...A.map(pe)))}.`)}</p>` : ''}` : '';
    return `<section class="pan bj-niv"><h3>${Lg('Detalle del cálculo', 'Calculation detail')}</h3>
      <p class="bj-ley"><span><i class="bj-lv bj-A">A</i>${Lg('cada condición sola', 'each condition alone')}</span><span><i class="bj-lv bj-B">B</i>${Lg('el partido, todo junto', 'the match, all together')}</span><span><i class="bj-lv bj-C">C</i>${Lg('todo el análisis', 'whole analysis')}</span></p>
      <p class="ma-leg"><span class="ma-pc">${Lg('Prob. del modelo AD', 'AD model prob.')}</span><span class="ma-ot">${Lg('Cuota teórica = 1 ÷ prob., sin margen', 'Fair odds = 1 ÷ prob., no margin')}</span><span class="ma-com">${Lg('Cuota comercial (de la casa, con margen) y su % implícito', 'Bookmaker odds (with margin) and implied %')}</span></p>
      ${bloques}
      <div class="bj-nr bj-nrC"><span class="bj-lv bj-C">C</span><span class="bj-nm">${A.length > 1 ? Lg(`Los ${A.length} partidos juntos`, `All ${A.length} matches together`) : Lg('Tu análisis', 'Your analysis')}</span><b class="bj-vC">${P1(T)}</b>${conCasa ? imp(casaT) : `<span class="ma-com nd">${Lg('faltan cuotas comerciales', 'bookmaker odds missing')}</span>`}</div>
      ${formula}
      <p class="nota">${Lg('Dentro de un partido NO se multiplica: se suman los marcadores posibles en los que se cumple todo (por eso "ambos marcan" y "más de 1,5" no se penalizan dos veces). Entre partidos distintos sí se multiplica (se toman como independientes). Las cuotas no se suman ni se multiplican para sacar el %: la cuota teórica total sale de nuestra probabilidad total. A nunca es menor que B, y B nunca es menor que C.', 'Within a match we do NOT multiply: we add up the possible scores where everything holds (so "both score" and "over 1.5" are not penalised twice). Different matches are multiplied (treated as independent). Odds are not added or multiplied to get the %: total fair odds come from our total probability. A is never below B, and B never below C.')}</p></section>`;
  }

  /* ---------- vista "Evolución de la probabilidad" (maqueta Probabilidades acumuladas) ---------- */
  function evolucion(L) {
    const A = activos(L), pasos = []; let base = 1;
    A.forEach((x, i) => { const p = partido(x.id), R = sels(x, p); R.A.forEach((q) => pasos.push({i, x, q, v: base * (x.vivo && q.acumV != null ? q.acumV : q.acum)})); base *= pe(x); });
    const T = total(A), ev = pasos.map((s0) => s0.q.p).filter((v) => v != null), prom = ev.length ? ev.reduce((a, b) => a + b, 0) / ev.length : null;
    const red = pasos.filter((s0) => s0.q.red), inc = pasos.filter((s0) => s0.q.inc), cor = A.filter((x) => { const R = sels(x, partido(x.id)); return R.A.length > 1 && Math.abs(R.ind - R.J) >= 0.0005; });
    const tabla = `<div class="tabla-scroll"><table class="ma-tab-c"><thead><tr><th>#</th><th>${Lg('Condición', 'Condition')}</th><th>${Lg('Cálculo', 'Calculation')}</th><th>${Lg('Prob. conjunta', 'Joint prob.')}</th><th>${Lg('Baja (pp y relativa)', 'Drop (pp and relative)')}</th></tr></thead><tbody>
      ${pasos.map((s0, j) => `<tr><td>${j + 1}</td><td><small class="ma-mx">${Lg('P', 'M')}${s0.i + 1}</small> ${esc(s0.q.txt)}</td><td>${j ? `${P1(pasos[j - 1].v)} × ${nf(s0.q.fac == null ? 1 : s0.q.fac, 3)}` : P1(s0.v)}</td><td class="ma-pc">${P1(s0.v)}</td><td>${j ? caidaTxt(pasos[j - 1].v, s0.v) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <p class="nota">${Lg('El factor es la probabilidad de esa condición dado lo anterior (condicional): dentro de un partido no es su % sola. Una condición redundante tiene factor 1 y no baja nada.', 'The factor is the probability of that condition given the previous ones (conditional): within a match it is not its standalone %. A redundant condition has factor 1 and drops nothing.')}</p>`;
    const barras = pasos.map((s0, j) => `<div class="ma-sb"><span class="bj-num">${j + 1}</span><span class="ma-sbn">${esc(s0.q.txt)}<small>${esc(s0.x.t)}</small></span><b>${P1(s0.q.p)}</b><i><em style="width:${100 * (s0.q.p || 0)}%"></em></i></div>`).join('');
    const EJ = [0.8, 0.7, 0.6, 0.6], EJa = EJ.reduce((a, v) => (a.push((a.length ? a[a.length - 1] : 1) * v), a), []), EJt = EJa[3];
    const guia = `<details class="ma-gm"${pasos.length ? '' : ' open'}><summary>${Lg('Guía matemática: por qué un promedio alto no asegura una conjunta alta', 'Math guide: why a high average does not mean a high joint probability')}</summary>
      <p class="nota">${Lg('Ejemplo solo matemático, con 4 condiciones independientes (80 %, 70 %, 60 % y 60 %):', 'Purely mathematical example with 4 independent conditions (80%, 70%, 60% and 60%):')}</p>
      <div class="tabla-scroll"><table class="ma-tab-c"><thead><tr><th>${Lg('Condiciones', 'Conditions')}</th><th>${Lg('Cálculo', 'Calculation')}</th><th>${Lg('Prob. conjunta', 'Joint prob.')}</th></tr></thead><tbody>${EJa.map((v, n) => `<tr><td>${n + 1}</td><td>${EJ.slice(0, n + 1).map((z) => nf(z, 2)).join(' × ')}</td><td class="ma-pc">${nf(100 * v, 2)}%</td></tr>`).join('')}</tbody></table></div>
      <div class="ma-k4"><div><span>${Lg('Promedio individual', 'Average individual')}</span><b class="ma-g">${nf(100 * EJ.reduce((a, b) => a + b, 0) / 4, 1)}%</b></div><div class="cy"><span>${Lg('Las cuatro juntas', 'All four')}</span><b>${nf(100 * EJt, 2)}%</b></div><div class="am"><span>${Lg('Falla al menos una', 'At least one fails')}</span><b>${nf(100 * (1 - EJt), 2)}%</b></div><div><span>${Lg('Cuota teórica conjunta', 'Joint fair odds')}</span><b>${nf(1 / EJt, 2)}</b></div></div>
      <p class="nota">${Lg('El promedio es 67,5 %, pero que se cumplan las cuatro es 20,16 %: cada condición que sumás tiene que cumplirse también. Con condiciones del 80 % cada una: 1 → 80 %, 2 → 64 %, 3 → 51,2 %, 4 → 40,96 %, 5 → 32,77 %, 6 → 26,21 %. En tu análisis real, AD NO multiplica dentro de un partido: calcula la relación real.', 'The average is 67.5%, but all four happening is 20.16%: every condition you add must also happen. With 80% conditions: 1 → 80%, 2 → 64%, 3 → 51.2%, 4 → 40.96%, 5 → 32.77%, 6 → 26.21%. In your real analysis, AD does NOT multiply within a match: it computes the real relation.')}</p></details>`;
    const AM = alMenos(A.map(pe));
    const sist = A.length > 2 ? `<section class="pan"><h3>${Lg('Si no hace falta acertar todos los partidos (sistema)', 'If you do not need every match (system)')}</h3><div class="rg-bar">${AM.slice(1).map((v, i) => `<div><span>${Lg('Al menos', 'At least')} ${i + 1} ${Lg('de', 'of')} ${A.length}</span><i><b class="rg-c" style="width:${100 * v}%"></b></i><em>${P1(v)}</em></div>`).reverse().join('')}</div></section>` : '';
    return `<section class="pan ma-ev"><div class="ma-evh"><h3>${Lg('Probabilidades acumuladas', 'Cumulative probabilities')}</h3><p class="sub">${Lg('Cómo cambia la probabilidad al agregar más condiciones', 'How the probability changes as you add conditions')}</p></div>
      <p class="ma-intro">${Lg('Cuando combinás varias condiciones (en un mismo partido o en varios), la probabilidad de que se cumplan <b>todas</b> disminuye.', 'When you combine several conditions (in one match or several), the probability that <b>all</b> of them happen goes down.')}</p>
      <div class="ma-evg"><div class="ma-evc"><p class="ma-st">${Lg('Evolución de la probabilidad conjunta', 'Joint probability evolution')}</p>${curva(pasos.map((s0) => s0.v))}</div>
      <div class="ma-evs"><p class="ma-st">${Lg(`Tus ${pasos.length} condiciones`, `Your ${pasos.length} conditions`)}</p><div class="ma-sbs">${barras}</div>
        <div class="ma-k4"><div><span>${Lg('Promedio individual', 'Average individual')}</span><b class="ma-g">${P1(prom)}</b></div><div class="cy"><span>${Lg('Probabilidad conjunta', 'Joint probability')}</span><b>${P1(T)}</b></div><div class="am"><span>${Lg('Alguna condición falla', 'At least one fails')}</span><b>${P1(1 - T)}</b></div><div><span>${Lg('Cuota teórica conjunta', 'Joint fair odds')}</span><b>${CT(T)}</b></div></div></div></div>
      <p class="ma-st">${Lg('Detalle: cómo disminuye al agregar condiciones', 'Detail: how it drops as conditions are added')}</p>${tabla}
      <div class="ma-claves"><p class="ma-st">${Lg('Puntos clave de tu análisis', 'Key points of your analysis')}</p><ul>
        <li class="ok"><b>${Lg('Correlaciones', 'Correlations')}:</b> ${cor.length ? Lg(`en ${cor.map((x) => esc(x.t)).join(', ')} las condiciones se relacionan y el modelo lo tiene en cuenta.`, `in ${cor.map((x) => esc(x.t)).join(', ')} the conditions are related and the model accounts for it.`) : Lg('no hay condiciones relacionadas dentro de un mismo partido.', 'no related conditions within one match.')}</li>
        <li class="${red.length ? 'am' : 'ok'}"><b>${Lg('Redundantes', 'Redundant')}:</b> ${red.length ? Lg(`${red.map((s0) => esc(s0.q.txt)).join(', ')}: ya incluida en otra, no se penaliza dos veces.`, `${red.map((s0) => esc(s0.q.txt)).join(', ')}: already implied, not penalised twice.`) : Lg('ninguna.', 'none.')}</li>
        <li class="${inc.length ? 'no' : 'ok'}"><b>${Lg('Incompatibles', 'Incompatible')}:</b> ${inc.length ? Lg(`${inc.map((s0) => esc(s0.q.txt)).join(', ')}: no pueden cumplirse a la vez.`, `${inc.map((s0) => esc(s0.q.txt)).join(', ')}: cannot happen together.`) : Lg('ninguna.', 'none.')}</li></ul></div>
      <p class="ma-imp"><b>${Lg('Importante', 'Important')}</b> ${Lg('Dentro de cada partido AD calcula la relación real entre acontecimientos con su modelo de marcadores; entre partidos distintos se asume independencia. Córners y tarjetas usan el promedio de la liga. Es una estimación, no una recomendación.', 'Within each match AD computes the real relation between events with its score model; different matches are assumed independent. Corners and cards use the league average. It is an estimate, not a recommendation.')}</p>
      ${guia}</section>${simulador()}${sist}`;
  }

  /* ---------- CUOTAS VS % AD, línea por línea (capturas de FAVIO, 8-dic 02:58 UTC) ----------
     Cada línea que muestra la casa lleva al lado el % del modelo AD. Nunca "Pendiente": si no hay dato, "s/d";
     si sale del promedio de la liga, se dice. Tocar el % muestra de dónde sale. */
  const KM = 'ad_mercado_cuotas';
  const leeM = () => { try { const o = JSON.parse(localStorage.getItem(KM) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const ponM = (o) => { try { localStorage.setItem(KM, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } };
  /* amarillas: de cada amarilla, 35,1 % cae en el 1.er tiempo (mismo reparto por tramos de 15' del en vivo, validado ±1,1 pts) */
  const S1A = CDF.am[3];
  const binSum = (n, q, f) => { let t = Math.pow(1 - q, n), s0 = f(0) ? t : 0; for (let k = 1; k <= n; k++) { t *= ((n - k + 1) / k) * (q / (1 - q)); if (f(k)) s0 += t; } return s0; };
  /* distribución de amarillas del partido: promedio de la liga ajustado por la diferencia de goles esperada (más diferencia, menos tarjetas) */
  function amDist(p) {
    const P = PCC(), e = esper(p); if (!P || !e) return null;
    const key = `amd|${p.id}|${e.eh}|${e.ea}|${p.c}`; if (CACHE.has(key)) return CACHE.get(key);
    const H = pois(e.eh), A = pois(e.ea), w = [0, 0, 0, 0];
    for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) w[Math.min(3, Math.abs(i - j))] += H[i] * A[j];
    const sw = w.reduce((a, b) => a + b, 0), D = new Array(25).fill(0);
    w.forEach((wi, d) => nb(muAm(p) * P.amM[d], rAm(p), 25).forEach((v, n) => { D[n] += (wi / sw) * v; }));
    CACHE.set(key, D); return D;
  }
  const pAmX = (p, f) => { const D = amDist(p); return D ? D.reduce((s0, v, n) => s0 + v * f(n), 0) : null; };
  /* primer gol: carrera entre dos Poisson con los goles esperados de cada equipo */
  const pPrimer = (p, lado) => { const e = esper(p); if (!e) return null; const t = e.eh + e.ea, p0 = pElec(p, -1, 'T:e:0'); if (p0 == null) return null; return lado === 'N' ? p0 : (lado === 'L' ? e.eh : e.ea) / t * (1 - p0); };
  const LIN = (a, b) => { const o = []; for (let n = a; n <= b + 1e-9; n += 1) o.push(n); return o; };
  const ou = (pre, nombre, lineas, fp, extra) => lineas.flatMap((n) => [['o', Lg('Más de', 'Over')], ['u', Lg('Menos de', 'Under')]].map(([t, w]) => ({key: `${pre}|${t}:${n}`, par: `${pre}|${n}`, txt: `${w} ${nG(n)}${nombre ? ' ' + nombre : ''}`, p: fp(t, n), ...(extra ? extra(t, n) : {})})));
  function mercados(p, x) {
    const [l, v] = eq(x.t), m = p && p.m, ok = !!(m && m.p1 != null), G = (c) => (ok ? pElec(p, -1, c) : null), P = PCC();
    const EQ = ok && !!ccEq(p), ligaAm = ok && P && (P.am[p.c] != null || EQ), ligaCo = ok && P && (P.co[p.c] != null || EQ);
    return [
      {t: Lg('Resultado final (1X2)', 'Match result (1X2)'), tipo: 'k', filas: [0, 1, 2].map((k) => ({key: `k|${k}`, par: 'k', txt: nomK(k, l, v), p: ok ? [m.p1, m.px, m.p2][k] : null, add: `k|${k}`}))},
      {t: Lg('Goles totales Más/Menos', 'Total goals Over/Under'), tipo: 'g', filas: ou('g', '', LIN(0.5, 8.5), (t, n) => G(`T:${t}:${n}`), (t, n) => ({add: `g|T:${t}:${n}`, g: `T:${t}:${n}`}))},
      {t: Lg('Doble oportunidad', 'Double chance'), tipo: 'k', filas: [3, 4, 5].map((k) => ({key: `k|${k}`, par: `dc${k}`, txt: nomK(k, l, v), p: ok ? RS(k).reduce((a, r) => a + [m.p1, m.px, m.p2][r], 0) : null, add: `k|${k}`}))},
      {t: Lg('Ambos equipos anotarán', 'Both teams to score'), tipo: 'g', filas: [['btts', Lg('Sí', 'Yes')], ['nbtts', Lg('No', 'No')]].map(([c, w]) => ({key: `g|${c}`, par: 'btts', txt: w, p: G(c), add: `g|${c}`, g: c}))},
      {t: Lg('Goles en el 1.er tiempo', 'First-half goals'), tipo: 'g', filas: ou('h1', '', LIN(0.5, 2.5), (t, n) => G(`H1:${t}:${n}`), (t, n) => ({add: `g|H1:${t}:${n}`, g: `H1:${t}:${n}`}))},
      {t: Lg('Goles en el 2.º tiempo', 'Second-half goals'), tipo: 'g', filas: ou('h2', '', LIN(0.5, 3.5), (t, n) => G(`H2:${t}:${n}`), (t, n) => ({add: `g|H2:${t}:${n}`, g: `H2:${t}:${n}`}))},
      ...[['R1', Lg('Resultado del 1.er tiempo', 'First-half result')], ['R2', Lg('Resultado del 2.º tiempo (solo goles del 2.º)', 'Second-half result (2nd-half goals only)')]].map(([cd, tt]) => ({t: tt, tipo: 'g', filas: [['1', l], ['X', Lg('Empate', 'Draw')], ['2', v]].map(([r, w]) => ({key: `${cd}|${r}`, par: cd, txt: w, p: G(`${cd}:${r}`), add: `g|${cd}:${r}`, g: `${cd}:${r}`}))})),
      {t: Lg('Resultado exacto', 'Correct score'), tipo: 'g', nota: Lg('Los marcadores más comunes; "otro" junta todos los demás.', 'Most common scores; "other" groups the rest.'), filas: [...[0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].map((j) => ({key: `ex|${i}-${j}`, par: 'ex', txt: `${i} - ${j}`, p: G(`L:e:${i}&V:e:${j}`), add: `g|L:e:${i}&V:e:${j}`, g: `L:e:${i}&V:e:${j}`}))), {key: 'ex|otro', par: 'ex', txt: Lg('Otro resultado', 'Any other'), p: ok ? 1 - [0, 1, 2, 3].reduce((s0, i) => s0 + [0, 1, 2, 3].reduce((s1, j) => s1 + G(`L:e:${i}&V:e:${j}`), 0), 0) : null}]},
      {t: Lg(`Goles de ${l}`, `${l} goals`), tipo: 'g', filas: ou('gl', '', LIN(0.5, 3.5), (t, n) => G(`L:${t}:${n}`), (t, n) => ({add: `g|L:${t}:${n}`, g: `L:${t}:${n}`}))},
      {t: Lg(`Goles de ${v}`, `${v} goals`), tipo: 'g', filas: ou('gv', '', LIN(0.5, 3.5), (t, n) => G(`V:${t}:${n}`), (t, n) => ({add: `g|V:${t}:${n}`, g: `V:${t}:${n}`}))},
      {t: Lg('Primer gol (gol 1)', 'First goal'), tipo: 'pg', filas: [['L', l], ['N', Lg('Sin goles', 'No goals')], ['V', v]].map(([c, w]) => ({key: `pg|${c}`, par: 'pg', txt: w, p: ok ? pPrimer(p, c) : null}))},
      {t: Lg('Tarjetas totales Más/Menos', 'Total cards Over/Under'), tipo: 'am', liga: ligaAm, eq: EQ, nota: Lg('AD cuenta amarillas. Algunas casas cuentan la roja como 2 tarjetas: con una roja la línea de la casa sube.', 'AD counts yellow cards. Some bookmakers count a red as 2 cards.'), filas: ou('am', '', LIN(0.5, 8.5), (t, n) => (ok && P ? pElec(p, -1, '', '', `${t}:${n}`) : null), (t, n) => ({add: `am|${t}:${n}`}))},
      {t: Lg('Tarjetas en el 1.er tiempo', 'First-half cards'), tipo: 'am1', liga: ligaAm, eq: EQ, filas: ou('am1', '', LIN(0.5, 2.5), (t, n) => (ok ? pAmX(p, (N) => binSum(N, S1A, (k) => okCC(`${t}:${n}`, k))) : null))},
      {t: Lg('Tarjetas en el 2.º tiempo', 'Second-half cards'), tipo: 'am2', liga: ligaAm, eq: EQ, filas: ou('am2', '', LIN(0.5, 4.5), (t, n) => (ok ? pAmX(p, (N) => binSum(N, 1 - S1A, (k) => okCC(`${t}:${n}`, k))) : null))},
      {t: Lg('Tarjetas por equipo', 'Cards per team'), tipo: EQ ? 'eqcc' : 'nd', nota: EQ ? Lg('Por equipo: solo como condición suelta (todavía no se suma a la conjunta del partido).', 'Per team: single condition only (not yet in the match joint).') : '', filas: [...ou('aml', l, [0.5, 1.5, 2.5, 3.5], (t, n) => (EQ ? pEqCC(p, 'L', 'am', t, n) : null)), ...ou('amv', v, [0.5, 1.5, 2.5, 3.5], (t, n) => (EQ ? pEqCC(p, 'V', 'am', t, n) : null))]},
      {t: Lg('Ambos equipos reciben una tarjeta', 'Both teams get a card'), tipo: 'amb', liga: ligaAm, filas: [['si', Lg('Sí', 'Yes')], ['no', Lg('No', 'No')]].map(([c, w]) => ({key: `amb1|${c}`, par: 'amb1', txt: w, p: ok ? (c === 'si' ? 0 : 1) + (c === 'si' ? 1 : -1) * pAmX(p, (N) => binSum(N, 0.5, (k) => k >= 1 && N - k >= 1)) : null}))},
      {t: Lg('Ambos equipos reciben 2 tarjetas o más', 'Both teams get 2+ cards'), tipo: 'amb', liga: ligaAm, filas: [['si', Lg('Sí', 'Yes')], ['no', Lg('No', 'No')]].map(([c, w]) => ({key: `amb2|${c}`, par: 'amb2', txt: w, p: ok ? (c === 'si' ? 0 : 1) + (c === 'si' ? 1 : -1) * pAmX(p, (N) => binSum(N, 0.5, (k) => k >= 2 && N - k >= 2)) : null}))},
      {t: Lg('Tarjetas rojas', 'Red cards'), tipo: 'roja', filas: ou('roja', '', [0.5, 1.5], () => null)},
      {t: Lg('Córners totales', 'Total corners'), tipo: 'co', liga: ligaCo, eq: EQ, filas: ou('co', '', LIN(4.5, 16.5), (t, n) => (ok && P ? pCorner(p, `${t}:${n}`, '') : null), (t, n) => ({add: `co|${t}:${n}`}))},
      {t: Lg('Córners en el 1.er tiempo', 'First-half corners'), tipo: 'c1', liga: ligaCo, eq: EQ, filas: ou('c1', '', LIN(2.5, 5.5), (t, n) => (ok && P ? pCorner(p, '', `${t}:${n}`) : null), (t, n) => ({add: `c1|${t}:${n}`}))},
      {t: Lg('Córners en el 2.º tiempo', 'Second-half corners'), tipo: 'c2', liga: ligaCo, eq: EQ, filas: ou('c2', '', LIN(2.5, 6.5), (t, n) => (ok && P ? pCorner(p, '', '', `${t}:${n}`) : null), (t, n) => ({add: `c2|${t}:${n}`}))},
      {t: Lg('Córners por equipo', 'Corners per team'), tipo: EQ ? 'eqcc' : 'nd', nota: EQ ? Lg('Por equipo: solo como condición suelta (todavía no se suma a la conjunta del partido).', 'Per team: single condition only (not yet in the match joint).') : '', filas: [...ou('col', l, LIN(2.5, 7.5), (t, n) => (EQ ? pEqCC(p, 'L', 'co', t, n) : null)), ...ou('cov', v, LIN(2.5, 7.5), (t, n) => (EQ ? pEqCC(p, 'V', 'co', t, n) : null))]},
      {t: Lg('Remates', 'Shots'), tipo: 'nd', filas: [...ou('rt', Lg('remates totales', 'total shots'), [20.5, 24.5], () => null), ...ou('ra', Lg('remates al arco', 'shots on target'), [7.5, 9.5], () => null)]},
      {t: Lg('Jugadores (goles, asistencias, remates, tarjetas)', 'Players (goals, assists, shots, cards)'), tipo: 'nd', filas: [{key: 'jug|gol', par: 'jug', txt: Lg('Un jugador marca', 'Player to score'), p: null}, {key: 'jug|tar', par: 'jug2', txt: Lg('Un jugador recibe tarjeta', 'Player to be booked'), p: null}]}];
  }
  /* historial de una condición de resultado/goles desde el lugar del equipo, con filtros (FAVIO: 5/10/20/50/100, 365 días, local/visitante, competición) */
  function histF(tid, rol, p, k, g, filtro) {
    if (!AD.CP.ultimosDe) return null; let U = AD.CP.ultimosDe(Number(tid), p.f, 400);
    if (filtro === '365') { const d0 = new Date(new Date(p.f).getTime() - 365 * 864e5).toISOString(); U = U.filter((q) => q.f >= d0); }
    else if (filtro === 'sede') U = U.filter((q) => (rol === 'L' ? q.l === Number(tid) : q.v === Number(tid)));
    else if (filtro === 'comp') U = U.filter((q) => String(q.c) === String(p.c));
    else if (filtro === 'temp') { const d = new Date(p.f), cal = ['BSA', 'ARG', 'ARG1', 'MLS'].includes(String(p.c)), y0 = cal ? d.getUTCFullYear() : (d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1), d0 = cal ? `${y0}-01-01` : `${y0}-07-01`; U = U.filter((q) => q.f >= d0); }
    else U = U.slice(0, Number(filtro));
    let ok = 0, n = 0;
    for (const q of U) {
      const ht = q.hl != null && q.hv != null; if (usaTiempos(g) && !ht) continue;
      const yo = q.l === Number(tid), gf = yo ? q.gl : q.gv, gc = yo ? q.gv : q.gl, f1 = ht ? (yo ? q.hl : q.hv) : 0, c1 = ht ? (yo ? q.hv : q.hl) : 0;
      const c = rol === 'L' ? {h1: f1, a1: c1, h2: gf - f1, a2: gc - c1} : {h1: c1, a1: f1, h2: gc - c1, a2: gf - f1}, hh = c.h1 + c.h2, aa = c.a1 + c.a2, r = hh > aa ? 0 : hh === aa ? 1 : 2;
      n++; if ((k < 0 || RS(k).includes(r)) && okG(g, c)) ok++;
    }
    return n ? [ok, n] : null;
  }
  function origen(p, x, f, gr) {
    const [l, v] = eq(x.t), m = p && p.m, e = esper(p), P = PCC(), cf = confiab(p), li = [];
    const sd = (t) => `<span class="cv-sd">${Lg('s/d', 'n/a')}</span>${t ? ` <small>${t}</small>` : ''}`;
    if (!m || m.p1 == null) return `<div class="cv-or"><p>${Lg('Este partido no tiene modelo AD: todas las líneas quedan en s/d. No se inventa el número.', 'This match has no AD model: every line is n/a.')}</p></div>`;
    const tg = gr.tipo, esGol = tg === 'g' || tg === 'k' || tg === 'pg'; let fh = null;
    li.push([Lg('Modelo AD', 'AD model'), esGol ? Lg(`Goles esperados: ${esc(l)} ${nf(e.eh, 2)} · ${esc(v)} ${nf(e.ea, 2)} (Poisson por equipo y por tiempo; 44,4 % de los goles caen en el 1.er tiempo, medido en 8.577 partidos). Resultado del modelo: ${P1(m.p1)} / ${P1(m.px)} / ${P1(m.p2)}${m.mod === 'eloCL' ? ' (Elo de Champions)' : ' (40 % Poisson + 60 % Elo)'}; los goles se ajustan a ese 1X2.`, `Expected goals: ${esc(l)} ${nf(e.eh, 2)} · ${esc(v)} ${nf(e.ea, 2)}.`)
      : tg === 'roja' ? sd(Lg('no hay datos de expulsiones por liga con permiso de uso; no se calcula.', 'no licensed red-card data.'))
      : tg === 'nd' ? sd(Lg('requiere un proveedor con datos por equipo o por jugador (por ejemplo The Odds API trae la cuota comercial de algunas líneas, pero no el dato histórico). No se calcula.', 'needs a provider with per-team or per-player data. Not computed.'))
      : (tg === 'co' || tg === 'c1' || tg === 'c2' || tg === 'eqcc' || tg.startsWith('am')) && ccEq(p) && tg !== 'amb' ? (() => { const e = ccEq(p), es = (tg === 'eqcc' && /^(co|c)/.test(f.key)) || tg === 'co' || tg === 'c1' || tg === 'c2'; return es
          ? Lg(`Modelo por equipo: ${esc(l)} ${nf(e.coH, 2)} + ${esc(v)} ${nf(e.coA, 2)} = ${nf(e.co, 2)} córners esperados. Sale de cuántos córners saca y concede cada equipo comparado con su liga (${esc(l)}: saca ${nf(e.H.cf, 2)}× y concede ${nf(e.H.cc, 2)}× · ${esc(v)}: saca ${nf(e.A.cf, 2)}× y concede ${nf(e.A.cc, 2)}×), con más peso a lo reciente. Binomial negativa. ${tg === 'c1' || tg === 'c2' ? 'El 47,3 % cae en el 1.er tiempo. ' : ''}Validado fuera de muestra en 4.455 partidos de 2025/26 y 2026/27: mejora al promedio de liga.${e.misma ? '' : ' Entre equipos de ligas distintas (copas europeas) se promedian las dos ligas: aproximación no validada aparte.'}`, `Per-team model: ${nf(e.co, 2)} expected corners.`)
          : Lg(`Modelo por equipo: ${esc(l)} ${nf(e.amH, 2)} + ${esc(v)} ${nf(e.amA, 2)} = ${nf(e.am, 2)} amarillas esperadas antes del partido (cuántas recibe cada equipo y cuántas provoca al rival, comparado con su liga), ajustado por la diferencia de goles esperada. Validado fuera de muestra en 4.455 partidos: mejora al promedio de liga. El árbitro se probó (solo hay dato en la Premier) y casi no mejora, así que no se usa.${e.misma ? '' : ' Copas europeas: se promedian las dos ligas (aproximación).'}`, `Per-team model: ${nf(e.am, 2)} expected yellow cards.`); })()
      : tg === 'co' || tg === 'c1' || tg === 'c2' ? Lg(`Promedio de córners ${gr.liga ? 'de esta liga' : 'general (la liga no tiene datos propios)'}: ${nf(P.co[p.c] ?? P.coG, 2)} por partido, binomial negativa. ${tg === 'c1' || tg === 'c2' ? 'El 47,3 % cae en el 1.er tiempo y el 52,7 % en el 2.º (1.940 partidos de Wyscout; validado: 54,6 % vs 54,8 % real).' : ''} No distingue equipos.`, 'League corner average, negative binomial.')
      : Lg(`Promedio de amarillas ${gr.liga ? 'de esta liga' : 'general (la liga no tiene datos propios)'}: ${nf(P.am[p.c] ?? P.amG, 2)} por partido, ajustado por la diferencia de goles esperada (partidos parejos, más tarjetas).${tg === 'am1' || tg === 'am2' ? ' El 35,1 % de las amarillas cae en el 1.er tiempo y el 64,9 % en el 2.º (reparto por tramos de 15\', validado ±1,1 pts).' : ''}${tg === 'amb' ? ' Reparto entre equipos: 50/50 (supuesto; no hay tarjetas por equipo). Incertidumbre alta.' : ''}`, 'League yellow-card average adjusted by expected goal difference.')]);
    if (esGol && tg !== 'pg' && (tg === 'k' || f.g)) {
      const k = tg === 'k' ? Number(f.key.split('|')[1]) : -1, g = f.g || '';
      const FL = [['5', '5'], ['10', '10'], ['20', '20'], ['30', '30'], ['50', '50'], ['100', '100'], ['365', Lg('365 días', '365 days')], ['temp', Lg('esta temporada', 'this season')], ['sede', Lg('misma sede', 'same venue')], ['comp', Lg('misma competición', 'same competition')]];
      const fil = (tid, rol) => FL.map(([q]) => histF(tid, rol, p, k, g, q));
      const H = [[x.l, 'L', l], [x.v, 'V', v]].map(([tid, rol, nm]) => [nm, rol, fil(tid, rol)]);
      const cel = (c) => (c ? celdaFr(c) : `<td class="nd">s/d</td>`);
      const w20 = H[0][2][2]; let ic = '', bosque = ''; fh = w20 ? {c: w20, nm: l} : null;
      if (w20 && AD.prob) { const M = AD.prob.muestra(w20[0], w20[1]); ic = Lg(`Con ${w20[1]} partidos de ${esc(l)}, la frecuencia real puede estar entre ${pcT(M.ic[0])} y ${pcT(M.ic[1])} (95 %).`, `With ${w20[1]} matches, the true rate is between ${pcT(M.ic[0])} and ${pcT(M.ic[1])} (95%).`); }
      if (AD.prob) { const fx = (v) => 4 + v * 92, filas = FL.slice(0, 6).map(([q, t], i) => [t, H[0][2][i]]).filter(([, c]) => c && c[1] > 0);
        if (filas.length) bosque = `<figure class="cv-bq"><figcaption>${Lg(`Incertidumbre según tamaño de muestra (${esc(l)}, intervalo de Wilson 95 %)`, `Uncertainty by sample size (${esc(l)}, Wilson 95%)`)}</figcaption>${filas.map(([t, c]) => { const M = AD.prob.muestra(c[0], c[1]); return `<div class="cv-bqf"><span>${c[1]}</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><line x1="4" y1="5" x2="96" y2="5" class="cv-bq0"/><line x1="${fx(M.ic[0])}" y1="5" x2="${fx(M.ic[1])}" y2="5" class="cv-bq1"/><circle cx="${fx(M.f)}" cy="5" r="2.4" class="cv-bq2"/></svg><small>${pcT(M.f)} · ${pcT(M.ic[0])}–${pcT(M.ic[1])}</small></div>`; }).join('')}<p class="nota">${Lg('El punto es la frecuencia; la barra, dónde puede estar la frecuencia real. Con pocos partidos la barra es larga: no es evidencia concluyente.', 'The dot is the frequency; the bar is where the true rate may be. Few matches, long bar.')}</p></figure>`; }
      li.push([Lg('Historial (desde el lugar de cada equipo en este partido)', 'History (from each team\'s side)'), `<div class="tabla-scroll"><table class="bj-evtab cv-ht"><thead><tr><th></th>${FL.map(([, t], i) => `<th>${i ? t : Lg('Últ. 5', 'Last 5')}</th>`).join('')}</tr></thead><tbody>${H.map(([nm, rol, F]) => `<tr><th>${esc(nm)} <small>${rol === 'L' ? Lg('local', 'home') : Lg('visit.', 'away')}</small></th>${F.map(cel).join('')}</tr>`).join('')}</tbody></table></div>${ic ? `<small>${ic}</small>` : ''}${bosque}`]);
    } else li.push([Lg('Historial por equipo', 'Team history'), sd(tg === 'pg' ? Lg('no hay minuto de cada gol en la base.', 'no goal minutes in the data.') : esGol ? Lg('esta línea junta varios resultados; el historial se mira en cada marcador.', 'this line groups several results.') : Lg('no hay córners ni tarjetas por equipo con permiso de uso.', 'no licensed per-team corners/cards.'))]);
    li.push([Lg('Nivel del rival', 'Opponent level'), !esGol && ccEq(p) && tg !== 'roja' && tg !== 'nd' ? Lg('entra en el modelo: los córners y tarjetas de cada equipo se cruzan con los que concede o provoca su rival.', 'built in: each team is crossed with what the opponent concedes.') : esGol ? Lg('entra en el modelo: la fuerza de cada equipo sale de sus resultados contra rivales de distinto nivel.', 'built into the model (strength of both teams).') : sd(Lg('córners y tarjetas no se ajustan por rival.', 'corners and cards are not adjusted by opponent.'))]);
    li.push([Lg('Competición y fase', 'Competition and stage'), esc(compN(p.c)) + (p.stg ? ` · ${esc(({LEAGUE_STAGE: Lg('fase de liga', 'league phase'), GROUP_STAGE: Lg('fase de grupos', 'group stage'), REGULAR_SEASON: Lg('fase regular', 'regular season'), ROUND_OF_16: Lg('octavos', 'round of 16'), QUARTER_FINALS: Lg('cuartos', 'quarter-finals'), SEMI_FINALS: Lg('semifinal', 'semi-finals'), FINAL: Lg('final', 'final'), PLAYOFFS: Lg('repechaje', 'play-offs')})[p.stg] || String(p.stg).toLowerCase().replace(/_/g, ' '))}` : '') + (esGol ? ` · ${Lg('ver columna "misma competición"', 'see "same competition" column')}` : '')]);
    li.push([Lg('Alineaciones, lesiones y sanciones', 'Lineups, injuries and suspensions'), sd(Lg('sin fuente con permiso; las lesiones quedan internas hasta la revisión legal.', 'no licensed source.'))]);
    li.push([Lg('Árbitro y su promedio de tarjetas', 'Referee and card average'), sd(Lg('no hay datos de árbitros todavía.', 'no referee data yet.'))]);
    li.push([Lg('Correlaciones', 'Correlations'), tg === 'co' || tg === 'c1' || tg === 'c2' ? Lg('córners: independientes del marcador en el modelo (no se mezclan con goles).', 'corners: independent of the score in the model.') : tg.startsWith('am') ? Lg('tarjetas: dependen de la diferencia del marcador (medido); con goles se combinan dentro del partido.', 'cards depend on the score difference (measured).') : tg === 'roja' ? sd('') : Lg('goles y resultado se calculan juntos con la grilla de marcadores: "ambos marcan" y "más de 1,5" no se castigan dos veces.', 'goals and result are computed together on the score grid.')]);
    li.push([Lg('Calidad de los datos e incertidumbre', 'Data quality and uncertainty'), `${Lg('Confiabilidad del partido', 'Match reliability')}: <b>${{alta: Lg('alta', 'high'), media: Lg('media', 'medium'), baja: Lg('baja', 'low'), sd: 's/d'}[cf.n]}</b> <small>${esc(cf.t)}</small>${tg === 'amb' || tg === 'am1' || tg === 'am2' || tg === 'c1' || tg === 'c2' ? ` · ${Lg('incertidumbre alta', 'high uncertainty')}` : gr.liga === false ? ` · ${Lg('promedio general, incertidumbre alta', 'general average, high uncertainty')}` : ''}`]);
    /* cuatro indicadores que no se mezclan (orden Research & Historical Compliance V1.0, punto 3) */
    const cu = tg === 'k' && Number(f.key.split('|')[1]) < 3 && AD.cumplimiento ? AD.cumplimiento.banda(f.p) : null;
    const ev = fh ? (fh.c[1] < 20 ? ['am', Lg('Muestra histórica limitada', 'Limited historical sample'), Lg(`solo ${fh.c[1]} partidos de ${esc(fh.nm)} con este dato.`, `only ${fh.c[1]} matches.`)] : ['ok', Lg('Muestra histórica suficiente', 'Enough historical sample'), Lg(`${fh.c[1]} partidos de ${esc(fh.nm)}.`, `${fh.c[1]} matches.`)]) : ['am', Lg('Sin historial por equipo', 'No per-team history'), Lg('el % sale del modelo o del promedio de la liga.', 'the % comes from the model or league average.')];
    const cuatro = `<div class="cv-4"><div class="cy"><span>${Lg('Probabilidad AD', 'AD probability')}</span><b>${P1(f.p)}</b><small>${Lg('lo que estima el modelo', 'model estimate')}</small></div>
      <div><span>${Lg('Frecuencia histórica', 'Historical frequency')}</span><b>${fh ? pcT(fh.c[0] / fh.c[1]) : 's/d'}</b><small>${fh ? `${fh.c[0]}/${fh.c[1]} · ${esc(fh.nm)}, ${Lg('últ. 20', 'last 20')}` : Lg('sin datos por equipo', 'no team data')}</small></div>
      <div><span>${Lg('Cumplimiento del modelo', 'Model compliance')}</span><b>${cu ? pcT(cu.real) : 's/d'}</b><small>${cu ? Lg(`cuando dijo ${cu.de}–${cu.ha} % (${cu.n.toLocaleString('es-AR')} casos)`, `when it said ${cu.de}–${cu.ha}% (${cu.n} cases)`) : tg === 'k' && Number(f.key.split('|')[1]) < 3 ? Lg('cargando o sin casos', 'loading or no cases') : Lg('todavía no medido en este mercado', 'not measured yet for this market')}</small></div>
      <div><span>${Lg('Escenarios simulados', 'Simulated scenarios')}</span><b>${Lg('no aplica', 'n/a')}</b><small>${Lg('cálculo exacto, sin simulación', 'exact calculation, no simulation')}</small></div></div>
      <p class="cv-evq ${ev[0]}"><b>${ev[0] === 'ok' ? '✓' : 'ⓘ'} ${ev[1]}</b> ${ev[2]} ${Lg('Una frecuencia del 100 % no es una garantía, y acertar no es lo mismo que ganar plata.', 'A 100% frequency is not a guarantee, and being right is not the same as making money.')}</p>`;
    return `<div class="cv-or"><p class="cv-ort">${Lg('De dónde sale', 'Where it comes from')}: <b>${esc(f.txt)}</b> · ${Lg('AD', 'AD')} <b class="cy">${P1(f.p)}</b></p>${cuatro}<details class="cv-g cv-mas"><summary>${Lg('Ver explicación estadística', 'See the statistical explanation')}</summary><dl>${li.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>
      <p class="nota">${Lg('Una frecuencia histórica (por ejemplo "72 % de los últimos 54") es lo que pasó, no la probabilidad del próximo partido: el modelo mira también al rival y el contexto.', 'A historical frequency is what happened, not the next match probability.')}</p></div>`;
  }
  /* cuotas de las capturas de FAVIO (8-dic, 11:54-11:55 hora de su celular), cargables como ejemplo; sin marca de la casa */
  const CAPT = {575417: {'k|0': 1.15, 'k|1': 8, 'k|2': 18, 'g|o:0.5': 1.01, 'g|u:0.5': 16, 'g|o:1.5': 1.07, 'g|u:1.5': 8.5, 'g|o:2.5': 1.24, 'g|u:2.5': 4.05, 'g|o:3.5': 1.6, 'g|u:3.5': 2.35, 'g|o:4.5': 2.3, 'g|u:4.5': 1.62, 'g|o:5.5': 3.6, 'g|u:5.5': 1.3, 'g|o:6.5': 5.9, 'g|u:6.5': 1.13, 'g|o:7.5': 9.75, 'g|u:7.5': 1.06, 'g|o:8.5': 14, 'g|u:8.5': 1.02, 'g|btts': 1.72, 'g|nbtts': 2.05, 'h1|o:0.5': 1.17, 'h1|u:0.5': 4.9, 'h1|o:1.5': 1.72, 'h1|u:1.5': 2.1, 'h1|o:2.5': 3.1, 'h1|u:2.5': 1.36, 'pg|L': 1.18, 'pg|N': 16, 'pg|V': 4.75, 'gl|o:2.5': 1.45, 'gl|u:2.5': 2.62},
    575420: {'g|o:0.5': 1.02, 'g|u:0.5': 15, 'g|o:1.5': 1.1, 'g|u:1.5': 6.9, 'g|o:2.5': 1.34, 'g|u:2.5': 3.3, 'g|o:3.5': 1.82, 'g|u:3.5': 2, 'g|o:4.5': 2.77, 'g|u:4.5': 1.45, 'g|o:5.5': 4.6, 'g|u:5.5': 1.2, 'g|o:6.5': 7.8, 'g|u:6.5': 1.08, 'g|o:7.5': 12.5, 'g|u:7.5': 1.03, 'g|o:8.5': 16.5, 'g|u:8.5': 1.01,
      'am|o:0.5': 1.03, 'am|u:0.5': 10.25, 'am|o:1.5': 1.15, 'am|u:1.5': 5.1, 'am|o:2.5': 1.4, 'am|u:2.5': 2.8, 'am|o:3.5': 1.9, 'am|u:3.5': 1.85, 'am|o:4.5': 2.75, 'am|u:4.5': 1.42, 'am|o:5.5': 4.2, 'am|u:5.5': 1.2, 'am|o:6.5': 6.4, 'am|u:6.5': 1.1, 'am|o:7.5': 9, 'am|u:7.5': 1.04, 'am|o:8.5': 11.5, 'am|u:8.5': 1.01,
      'amb1|si': 1.35, 'amb1|no': 3.05, 'amb2|si': 2.67, 'amb2|no': 1.44, 'roja|o:0.5': 6.4, 'roja|u:0.5': 1.09, 'roja|o:1.5': 17.5, 'roja|u:1.5': 1.003, 'am1|o:0.5': 1.39, 'am1|u:0.5': 2.85, 'am1|o:1.5': 2.4, 'am1|u:1.5': 1.53}};
  /* ---------- P4 (orden V3.0): importar una captura de cuotas con IA ----------
     Claude lee la imagen con la cuenta de quien mira; nada se guarda hasta que el usuario revisa y confirma.
     No se transcriben saldos ni importes; la imagen no se guarda. Solo dentro del visor de Claude. */
  let IA = null, IAL = null;
  (async () => { try { const s = await window.claude?.use?.('sample'); if (!s) return; const lim = await s.limits().catch(() => null); if (lim && lim.images) { IA = s; IAL = lim.images; if (S.ui && S.ui.bjVista === 'merc') AD.rerender(); } } catch (e) { IA = null; } })();
  const IAERR = (c) => ({not_granted: Lg('No se dio permiso para usar Claude. Podés cargar las cuotas a mano.', 'Permission to use Claude was not given.'), rate_limited: Lg('Demasiadas lecturas seguidas. Probá en un rato.', 'Too many reads. Try later.'), image_rejected: Lg('La imagen no se pudo abrir (formato o tamaño).', 'The image could not be opened.'), cancelled: Lg('Lectura cancelada.', 'Reading cancelled.'), invalid_json: Lg('No se pudo leer la captura. Probá con una más nítida.', 'Could not read the screenshot.'), empty_completion: Lg('No se pudo leer la captura. Probá con una más nítida.', 'Could not read the screenshot.'), refused: Lg('Claude no quiso leer esta imagen.', 'Claude declined this image.')})[c] || Lg('No se pudo leer la captura ahora. Podés cargar las cuotas a mano.', 'Could not read the screenshot now.');
  let iaCtl = null;
  async function importarCaptura(id, files) {
    const p = partido(id); if (!IA || !p || !files || !files.length) return;
    const L = lee(), x0 = L.find((z) => String(z.id) === String(id)) || {id, t: `${nomE(p.l)} - ${nomE(p.v)}`, l: String(p.l), v: String(p.v)};
    const G0 = mercados(p, x0), lab = {}; G0.forEach((gr) => gr.filas.forEach((f) => { lab[f.key] = `${gr.t}: ${f.txt}`; }));
    const fs = [...files].filter((f) => !IAL.mediaTypes || IAL.mediaTypes.includes(f.type)).filter((f) => f.size <= IAL.maxInputBytes).slice(0, IAL.maxCount);
    if (!fs.length) { S.ui.mkImp = {id, est: 'err', msg: IAERR('image_rejected')}; AD.rerender(); return; }
    const prompt = `Sos un lector de capturas de pantalla de cuotas deportivas. Las imágenes son capturas de una casa de apuestas del partido de fútbol "${nomE(p.l)}" (local) contra "${nomE(p.v)}" (visitante).
Tarea: extraé SOLO las cuotas que se ven en la imagen para las líneas de la lista de abajo. Reglas:
- Devolvé cuotas en formato decimal (1,34 = 1.34). Si están en formato americano o fraccional, convertilas a decimal.
- Si una cuota no se lee con seguridad, no la incluyas. No inventes ni deduzcas cuotas que no estén en la imagen.
- "Más de"/"Over" y "Menos de"/"Under" con la línea exacta (por ejemplo 2.5). "1" = gana el local, "X" = empate, "2" = gana el visitante.
- NO transcribas saldos, importes apostados, ganancias, nombres de usuario ni la marca de la casa.
- Si la captura es claramente de otro partido, poné "partido_coincide": false y no devuelvas cuotas.
Respondé SOLO con este JSON: {"partido_coincide": true, "cuotas": [{"clave": "g|o:2.5", "cuota": 1.34}], "no_reconocidas": ["nombre corto de líneas visibles con cuota que no están en la lista"]}
Lista de claves válidas (clave = mercado: línea):
${Object.entries(lab).map(([k, t]) => `${k} = ${t}`).join('\n')}`;
    iaCtl = new AbortController(); S.ui.mkImp = {id, est: 'lee', n: fs.length}; AD.rerender();
    try {
      const r = await IA.json(prompt, {images: fs, signal: iaCtl.signal});
      const C = leeM()[id] || {}, vistos = new Set(), filas = [];
      for (const q of (r && Array.isArray(r.cuotas) ? r.cuotas : [])) {
        const k = String(q && q.clave || ''), c = Number(String(q && q.cuota).replace(',', '.'));
        if (!lab[k] || vistos.has(k) || !(c >= 1.001 && c <= 1000)) continue; vistos.add(k);
        filas.push({k, t: lab[k], c: Math.round(c * 1000) / 1000, antes: C[k] || null, on: true});
      }
      const otras = (r && Array.isArray(r.no_reconocidas) ? r.no_reconocidas : []).map((z) => String(z).slice(0, 80)).slice(0, 12);
      S.ui.mkImp = {id, est: 'rev', filas, otras, coincide: !(r && r.partido_coincide === false)};
    } catch (e) { S.ui.mkImp = {id, est: 'err', msg: IAERR(e && e.code)}; }
    iaCtl = null; S.ui.bjVista = 'merc'; S.ui.mkId = String(id); AD.rerender();
  }
  function bloqueImport(sel) {
    if (!IA) return '';
    const I = S.ui.mkImp && String(S.ui.mkImp.id) === String(sel) ? S.ui.mkImp : null;
    const nf3 = (c) => nf(c, Math.abs(c * 100 - Math.round(c * 100)) > 1e-6 ? 3 : 2);
    let cuerpo = '';
    if (I && I.est === 'lee') cuerpo = `<p class="cv-ia-est" role="status">${Lg(`Leyendo ${I.n > 1 ? I.n + ' capturas' : 'la captura'} con Claude… puede tardar hasta un minuto.`, 'Reading with Claude… up to a minute.')} <button type="button" class="btn" data-mkimpstop="1">${Lg('Detener', 'Stop')}</button></p>`;
    else if (I && I.est === 'err') cuerpo = `<p class="ma-aviso no" role="status">${esc(I.msg)}</p>`;
    else if (I && I.est === 'rev') {
      cuerpo = !I.coincide ? `<p class="ma-aviso no" role="status">${Lg('La captura parece de otro partido. Elegí el partido correcto arriba y volvé a importarla.', 'The screenshot seems to be from another match.')}</p>`
        : !I.filas.length ? `<p class="ma-aviso no" role="status">${Lg('No se reconoció ninguna línea de la lista. Cargá las cuotas a mano.', 'No line was recognised.')}</p>`
        : `<p class="sub" role="status">${Lg(`Claude leyó <b>${I.filas.length}</b> cuotas. <b>Revisalas</b> contra tu captura: destildá o corregí las que estén mal y recién ahí guardá.`, `Claude read ${I.filas.length} odds. Check them before saving.`)}</p>
        <div class="tabla-scroll"><table class="cv-t cv-ia-t"><thead><tr><th></th><th>${Lg('Línea', 'Line')}</th><th>${Lg('Cuota leída', 'Odds read')}</th><th>${Lg('Antes', 'Before')}</th></tr></thead><tbody>${I.filas.map((f, i) => `<tr><td><input type="checkbox" data-mkimpon="${i}"${f.on ? ' checked' : ''} aria-label="${Lg('Guardar', 'Save')}: ${esc(f.t)}"></td><td>${esc(f.t)}</td><td><input type="text" inputmode="decimal" class="cv-in" value="${nf3(f.c)}" data-mkimpc="${i}" aria-label="${Lg('Cuota leída', 'Odds read')}: ${esc(f.t)}"></td><td>${f.antes ? nf3(f.antes) : '—'}</td></tr>`).join('')}</tbody></table></div>
        <div class="fila-btn"><button type="button" class="btn pri" data-mkimpok="1">${Lg('Guardar las marcadas', 'Save checked')}</button><button type="button" class="btn" data-mkimpno="1">${Lg('Descartar', 'Discard')}</button></div>`;
      if (I.otras && I.otras.length) cuerpo += `<p class="nota">${Lg('Líneas de la captura que AD todavía no calcula', 'Lines AD does not compute yet')}: ${I.otras.map(esc).join(' · ')}</p>`;
      if (!I.filas.length || !I.coincide) cuerpo += `<div class="fila-btn"><button type="button" class="btn" data-mkimpno="1">${Lg('Cerrar', 'Close')}</button></div>`;
    }
    return `<div class="cv-ia"><div class="fila-btn"><label class="btn cv-ia-b">${Lg('Importar captura con IA', 'Import screenshot with AI')}<input type="file" accept="${esc((IAL.mediaTypes || ['image/*']).join(','))}"${IAL.maxCount > 1 ? ' multiple' : ''} data-mkfile="${sel}" class="cv-ia-f"></label></div>
      <p class="nota">${Lg('Claude lee las cuotas de tu captura con tu cuenta de Claude (te pide permiso la primera vez). La imagen no se guarda y no se copian saldos ni importes. Nada se carga sin que lo revises.', 'Claude reads the odds with your Claude account. The image is not stored; nothing is saved until you review it.')}</p>${cuerpo}</div>`;
  }
  function mercadosV(L) {
    const M = leeM(), ids = [...new Set(L.map((x) => String(x.id)).concat(Object.keys(M).filter((k) => Object.keys(M[k] || {}).length)))].filter((id) => partido(id));
    const sel = ids.includes(String(S.ui.mkId)) ? String(S.ui.mkId) : ids[0];
    const btnCap = `<button type="button" class="btn" data-mkej="1">${Lg('Cargar las cuotas de tus capturas (Bayern-Slavia y Man United-Leipzig, 8-dic)', 'Load the odds from your screenshots')}</button>`;
    if (!sel) return `<section class="pan cvm"><h3>${Lg('Cuotas de la casa vs % AD', 'Bookmaker odds vs AD %')}</h3><p class="sub">${Lg('Agregá un partido a tu análisis o cargá el ejemplo de tus capturas.', 'Add a match or load the screenshot example.')}</p><div class="fila-btn">${btnCap}</div></section>`;
    const p = partido(sel), x0 = L.find((z) => String(z.id) === sel) || {id: sel, t: `${nomE(p.l)} - ${nomE(p.v)}`, l: String(p.l), v: String(p.v)}, CAF = casaAF(sel), C = Object.assign({}, CAF ? CAF.m : {}, M[sel] || {}), G0 = mercados(p, x0), ok = conModelo(x0);
    const chips = `<div class="cv-ps">${ids.map((id) => { const q = partido(id); return `<button type="button" class="ma-chip${id === sel ? ' sel' : ''}" data-mkid="${id}" aria-pressed="${id === sel}">${crest(q.l)}${esc(nomE(q.l))} - ${esc(nomE(q.v))}${crest(q.v)}</button>`; }).join('')}</div>`;
    const notaAF = CAF ? `<p class="ev-auto"><b>${Lg('Cuotas precargadas', 'Preloaded odds')}</b> · ${Lg(`${esc(CAF.casa)}, actualizadas a las ${horaAF(CAF)} (API-Football). Si escribís otra cuota, manda la tuya.`, `${esc(CAF.casa)}, updated at ${horaAF(CAF)} (API-Football). Your own odds take priority.`)}</p>` : '';
    const imp0 = (c) => (c > 1 ? 1 / c : null);
    const tabla = (gr) => {
      const filas = gr.filas.map((f) => {
        const c = C[f.key], pi = imp0(c), pares = gr.filas.filter((z) => z.par === f.par), sm = pares.every((z) => C[z.key] > 1) ? pi / pares.reduce((a, z) => a + 1 / C[z.key], 0) : null;
        const dif = f.p != null && pi != null ? 100 * (f.p - pi) : null, sel0 = S.ui.mkSel === `${sel}|${f.key}`, enL = L.findIndex((z) => String(z.id) === sel);
        const ya = f.add && enL >= 0 && items(L[enL]).some((q) => q.key === f.add);
        const pAD = f.p == null ? `<span class="cv-sd">s/d</span>` : `${P1(f.p)}<small>${CT(f.p)}</small>`;
        return `<tr class="${sel0 ? 'cv-on' : ''}"><td>${esc(f.txt)}</td><td><input type="text" inputmode="decimal" class="cv-in" value="${c > 1 ? nf(c, Math.abs(c * 100 - Math.round(c * 100)) > 1e-6 ? 3 : 2) : ''}" placeholder="—" data-mkc="${sel}|${f.key}" aria-label="${Lg('Cuota de la casa', 'Bookmaker odds')}: ${esc(f.txt)}"></td>
          <td class="cv-imp">${pi != null ? `${P1(pi)}${sm != null ? `<small>${Lg('sin margen', 'no margin')} ${P1(sm)}</small>` : ''}` : '—'}</td>
          <td><button type="button" class="cv-ad${f.p == null ? ' nd' : ''}" data-mko="${sel}|${f.key}" aria-expanded="${sel0}" title="${Lg('Tocá para ver de dónde sale', 'Tap to see where it comes from')}">${pAD}</button></td>
          <td class="cv-dif ${dif == null ? '' : dif >= 0 ? 'pos' : 'neg'}">${dif == null ? '—' : (dif >= 0 ? '+' : '−') + nf(Math.abs(dif), 1)}</td>
          <td>${f.add && ok ? `<button type="button" class="cv-add${ya ? ' sel' : ''}" data-mkadd="${sel}|${f.add}" aria-pressed="${!!ya}" title="${ya ? Lg('Quitar de Mi análisis', 'Remove from My analysis') : Lg('Sumar a Mi análisis', 'Add to My analysis')}">${ya ? '✓' : '+'}</button>` : ''}</td></tr>${sel0 ? `<tr class="cv-ort-r"><td colspan="6">${origen(p, x0, f, gr)}</td></tr>` : ''}`;
      }).join('');
      const margen = (() => { const pr = [...new Set(gr.filas.map((f) => f.par))].map((k0) => gr.filas.filter((f) => f.par === k0)).filter((z) => z.every((f) => C[f.key] > 1)); if (!pr.length) return ''; const mg = pr.map((z) => z.reduce((a, f) => a + 1 / C[f.key], 0) - 1); return ` <small class="cv-mg">${Lg('margen de la casa', 'bookmaker margin')} ${nf(100 * Math.min(...mg), 1)}${mg.length > 1 ? `–${nf(100 * Math.max(...mg), 1)}` : ''} %</small>`; })();
      const tag = gr.tipo === 'eqcc' || (gr.eq && gr.tipo !== 'am1' && gr.tipo !== 'am2') ? Lg('por equipo · validado', 'per team · validated') : gr.eq ? Lg('por equipo + reparto por tiempo', 'per team + half split') : gr.tipo === 'nd' ? Lg('requiere proveedor', 'needs provider') : gr.tipo === 'roja' ? Lg('sin datos', 'no data') : gr.tipo === 'amb' || gr.tipo === 'am1' || gr.tipo === 'am2' ? Lg('promedio de liga + supuesto', 'league average + assumption') : gr.liga === true ? Lg('promedio de liga', 'league average') : gr.liga === false ? Lg('promedio general', 'general average') : Lg('modelo AD', 'AD model');
      return `<details class="cv-g"${gr.filas.some((f) => C[f.key] > 1) || S.ui.mkSel && S.ui.mkSel.startsWith(sel + '|') && gr.filas.some((f) => S.ui.mkSel === `${sel}|${f.key}`) ? ' open' : ''}><summary>${esc(gr.t)} <span class="tag">${tag}</span>${margen}</summary>${gr.nota ? `<p class="nota">${gr.nota}</p>` : ''}
        <div class="tabla-scroll"><table class="cv-t"><thead><tr><th>${Lg('Línea', 'Line')}</th><th>${Lg('Cuota casa', 'Odds')}</th><th>${Lg('Casa %', 'Book %')}</th><th>${Lg('AD %', 'AD %')}</th><th>${Lg('AD − casa', 'AD − book')}</th><th></th></tr></thead><tbody>${filas}</tbody></table></div></details>`;
    };
    return `<section class="pan cvm"><h3>${Lg('Cuotas de la casa vs % AD', 'Bookmaker odds vs AD %')}</h3>
      <p class="sub">${Lg('Cada línea con su % del modelo AD al lado. Escribí la cuota que ves y se calcula el % que supone la casa. <b>Tocá un % AD</b> para ver de dónde sale. Con <b>+</b> la sumás a Mi análisis.', 'Each line with its AD model % next to it. Type the odds you see; tap an AD % to see where it comes from.')}</p>
      ${chips}${notaAF}${bloqueImport(sel)}<p class="cv-cab">${chipConf(p)} <small>${esc(fh(p.f))} · ${esc(compN(p.c))}</small></p>
      ${ok ? '' : `<p class="ma-aviso no">${Lg('Este partido no tiene modelo AD: todas las líneas dicen s/d. No se inventa el número.', 'No AD model for this match: every line is n/a.')}</p>`}
      ${G0.map(tabla).join('')}
      <div class="fila-btn">${btnCap}${Object.keys(C).length ? `<button type="button" class="btn" data-mkborra="${sel}">${Lg('Borrar las cuotas de este partido', 'Clear this match odds')}</button>` : ''}</div>
      <details class="cv-g cv-est"><summary>${Lg('Estado de cada mercado: qué tiene datos reales y qué falta', 'Status of each market')}</summary><ul class="cum-l">
        <li><b>${Lg('Medido y validado', 'Measured and validated')}</b>: ${Lg('resultado 1X2 y doble oportunidad (validación fuera de muestra de 4.228 partidos y registro antes de cada partido; ver Cumplimiento histórico).', '1X2 and double chance.')}</li>
        <li><b>${Lg('Modelo AD, validado en parte', 'AD model, partly validated')}</b>: ${Lg('goles totales, por equipo, por tiempo, ambos marcan, resultado por tiempo, resultado exacto y primer gol. Salen de la misma grilla de marcadores ajustada al 1X2; el reparto 44,4 % en el 1.er tiempo está medido en 8.577 partidos. Falta un registro propio por línea.', 'goals markets from the same score grid; no per-line log yet.')}</li>
        <li><b>${Lg('Modelo por equipo, validado', 'Per-team model, validated')}</b>: ${Lg('córners y amarillas totales, por tiempo y por equipo cuando los dos equipos están medidos (API-Football plan Pro: 5 grandes, Argentina, Brasil y copas europeas, temporada 2026/27; validado fuera de muestra). Por equipo, solo como condición suelta. Si falta un equipo: promedio de la liga.', 'corners and yellow cards by team (10 leagues, out-of-sample tested).')}</li>
        <li><b>${Lg('Supuesto', 'Assumption')}</b>: ${Lg('ambos reciben tarjeta (reparto 50/50 entre equipos).', 'both teams booked (50/50 split).')}</li>
        <li><b>${Lg('Requiere proveedor (s/d)', 'Needs a provider (n/a)')}</b>: ${Lg('rojas, remates, jugadores y alineaciones; córners y tarjetas por equipo fuera de las 10 ligas medidas. Se puede escribir la cuota de la casa para ver su % implícito, pero AD no inventa el suyo.', 'per-team corners and cards, reds, shots, players.')}</li>
        <li><b>${Lg('Relaciones medidas entre mercados', 'Measured relations')}</b>: ${Lg('en 1.940 partidos (Wyscout, 2017/18): goles y córners no se relacionan (el modelo los toma independientes); las tarjetas suben cuando el partido está parejo (el modelo ya lo usa); córners y tarjetas, relación muy débil.', 'goals and corners unrelated; cards rise in close games; corners and cards weakly related.')}</li></ul></details>
      <p class="nota">${Lg('Casa % = 1 ÷ cuota (incluye el margen de la casa). Sin margen = repartido entre las dos opciones de la línea. AD − casa en puntos: positivo = AD le da más chance que la casa. Es una estimación, no una recomendación. Las cuotas que escribís quedan solo en este navegador.', 'Book % = 1 ÷ odds (includes margin). AD − book in points. An estimate, not a recommendation. Odds stay in this browser only.')}</p></section>`;
  }
  /* simulador educativo con deslizadores (captura de FAVIO: 90 % y 6 condiciones → 53,14 %) */
  function simOut(pp, n, dep = 0) {
    /* dependencia ilustrativa: mezcla de independencia (peso 1 − d) y dependencia total (peso d); las dos tienen las mismas probabilidades individuales */
    const J = (k) => (k ? (1 - dep) * Math.pow(pp, k) + dep * pp : 1), V0 = []; for (let i = 0; i <= n; i++) V0.push(J(i)); const T = V0[n], Ti = Math.pow(pp, n), fr = [Math.max(0, 1 - n * (1 - pp)), pp];
    const umb = [20, 30, 40, 50, 60, 70, 80, 90].map((u) => { let k = 0; while (k < 60 && J(k + 1) >= u / 100 - 1e-12) k++; return [u, k]; });
    const filas = LIN(1, 12).map((k) => { const v = J(k); return `<div class="ma-sb${k === n ? ' cv-sn' : ''}"><span class="bj-num">${k}</span><span class="ma-sbn">${k === 1 ? Lg('1 condición', '1 condition') : Lg(`${k} condiciones`, `${k} conditions`)}</span><b>${nf(100 * v, 2)}%</b><i><em style="width:${100 * v}%"></em></i>${k > 1 ? `<small class="cv-var">${Lg('Variación', 'Change')}: −${nf(100 * (J(k - 1) - v), 2)} pp · −${nf(100 * (J(k - 1) - v) / J(k - 1), 1)} % ${Lg('relativo', 'relative')}</small>` : ''}</div>`; }).join('');
    return `<div class="ma-k4"><div class="cy"><span>${Lg('Probabilidad conjunta', 'Joint probability')}</span><b>${nf(100 * T, 2)}%</b></div><div class="am"><span>${Lg('Al menos una no se cumple', 'At least one fails')}</span><b>${nf(100 * (1 - T), 2)}%</b></div><div><span>${Lg('Cuota teórica conjunta', 'Joint fair odds')}</span><b>${nf(1 / T, 2)}</b></div><div><span>${Lg('Cálculo', 'Calculation')}</span><b class="cv-fx">${nf(pp, 2)}<sup>${n}</sup></b></div></div>
      ${curva(V0, V0.map((_, i) => String(i)))}<div class="ma-sbs cv-sbs">${filas}</div>
      <p class="cv-fr2">${Lg(`Independientes: <b>${nf(100 * Ti, 2)}%</b>. Con la dependencia elegida: <b>${nf(100 * T, 2)}%</b>. Límites matemáticos (Fréchet), sea cual sea la relación: entre <b>${nf(100 * fr[0], 2)}%</b> y <b>${nf(100 * fr[1], 2)}%</b>. No es un intervalo de confianza.`, `Independent: ${nf(100 * Ti, 2)}%. With the chosen dependence: ${nf(100 * T, 2)}%. Fréchet bounds: ${nf(100 * fr[0], 2)}%–${nf(100 * fr[1], 2)}%.`)}</p>
      <div class="tabla-scroll"><table class="cv-t cv-umb"><caption>${Lg('Umbrales: ¿cuántas condiciones de este % entran antes de bajar del umbral?', 'Thresholds: how many conditions fit before dropping below?')}</caption><thead><tr><th>${Lg('Umbral', 'Threshold')}</th>${umb.map(([u]) => `<th>${u}%</th>`).join('')}</tr></thead><tbody><tr><th>${Lg('Condiciones', 'Conditions')}</th>${umb.map(([, k]) => `<td>${k >= 60 ? '60+' : k}</td>`).join('')}</tr></tbody></table></div>`;
  }
  function simulador() {
    const s0 = Object.assign({p: 90, n: 6, d: 0}, S.ui.sim);
    return `<section class="pan cv-sim"><h3>${Lg('Simulador: cómo baja el % al sumar condiciones', 'Simulator: how the % drops as you add conditions')}</h3>
      <label class="cv-rg"><span>${Lg('Probabilidad individual', 'Individual probability')} <b data-simv="p">${s0.p}%</b></span><input type="range" min="5" max="99" step="1" value="${s0.p}" data-bjsim="p" aria-label="${Lg('Probabilidad individual', 'Individual probability')}"><small><span>5%</span><span>50%</span><span>99%</span></small></label>
      <label class="cv-rg"><span>${Lg('Cantidad de condiciones', 'Number of conditions')} <b data-simv="n">${s0.n}</b></span><input type="range" min="1" max="12" step="1" value="${s0.n}" data-bjsim="n" aria-label="${Lg('Cantidad de condiciones', 'Number of conditions')}"><small><span>1</span><span>6</span><span>12</span></small></label>
      <label class="cv-rg"><span>${Lg('Dependencia entre condiciones (supuesto)', 'Dependence between conditions (assumption)')} <b data-simv="d">${s0.d}%</b></span><input type="range" min="0" max="100" step="5" value="${s0.d}" data-bjsim="d" aria-label="${Lg('Dependencia entre condiciones', 'Dependence between conditions')}"><small><span>${Lg('0 = independientes', '0 = independent')}</span><span>${Lg('100 = se cumplen juntas', '100 = all together')}</span></small></label>
      <div id="mkSimOut">${simOut(s0.p / 100, s0.n, s0.d / 100)}</div>
      <p class="nota">${Lg('Con dependencia 0 es independencia estadística; la dependencia es un supuesto ilustrativo, no un dato medido. No representa un partido real ni es una recomendación. En Mi análisis, dentro de un mismo partido AD no multiplica: calcula la relación real entre acontecimientos.', 'Example under statistical independence: not a real match.')}</p></section>`;
  }

  /* ---------- pantalla Mi análisis ---------- */
  V.jugada = () => {
    const L = recalc(lee()), A = activos(L);
    const cab = `<nav class="migas"><a href="#partidos">${Lg('Partidos', 'Matches')}</a><span>›</span><span>${Lg('Mi análisis', 'My analysis')}</span></nav>`;
    const btnAdd = `<button type="button" class="btn pri ma-addb" data-bjadd="1"${L.length >= MAX ? ' disabled' : ''}>+ ${Lg('Agregar otro partido', 'Add another match')}</button>`;
    if (!L.length) return `<div class="pl-neo bj-pg ma-pg">${cab}<section class="pan ma-top"><div class="ma-h"><div><h1>${Lg('Mi análisis', 'My analysis')} <span class="tag">${Lg('estimación', 'estimate')}</span></h1><p class="sub">${Lg('Armá tu escenario: uno o varios partidos, varios acontecimientos por partido.', 'Build your scenario: one or more matches, several events per match.')}</p></div>${btnAdd}</div>
      <p>${Lg('Tocá <b>+ Agregar otro partido</b> para elegir un partido y después sus acontecimientos (resultado, goles, córners, tarjetas). También podés tocar 1, X o 2 en Partidos.', 'Tap <b>+ Add another match</b> to pick a match and then its events (result, goals, corners, cards). You can also tap 1, X or 2 in Matches.')}</p>
      <div class="fila-btn"><a class="btn" href="#partidos">${Lg('Ir a Partidos', 'Go to Matches')}</a>${btnEj()}<button type="button" class="btn" data-bjvista="merc">${Lg('Cuotas de la casa vs % AD', 'Bookmaker odds vs AD %')}</button><button type="button" class="btn" data-bjvista="evol">${Lg('Simulador', 'Simulator')}</button><button type="button" class="btn" data-bjvista="cump">${Lg('Cumplimiento histórico', 'Historical compliance')}</button></div></section>${buscador(L)}${S.ui.bjVista === 'merc' ? mercadosV(L) : S.ui.bjVista === 'evol' ? simulador() : S.ui.bjVista === 'cump' && AD.cumplimiento ? AD.cumplimiento.panel() : ''}${guardados()}</div>`;
    const SM = sinModelo(L);
    const T = total(A), ev = A.flatMap((x) => sels(x, partido(x.id)).A), prom = ev.length ? ev.reduce((a, q) => a + (q.p || 0), 0) / ev.length : null;
    const hayCC = A.some((x) => x.co || x.c1 || x.c2 || x.am || x.cl || x.cv || x.yl || x.yv || x.sl || x.sv || x.tl || x.tv), hayInc = ev.some((q) => q.inc), hayRed = ev.some((q) => q.red);
    const kpi = (t, v, cl) => `<div class="ma-k ${cl || ''}"><span>${t}</span><b>${v}</b></div>`;
    const top = `<section class="pan ma-top"><div class="ma-h"><div><h1>${Lg('Mi análisis', 'My analysis')} <span class="tag">${Lg('estimación', 'estimate')}</span></h1><p class="sub">${Lg('Resumen de tu selección actual', 'Summary of your current selection')}</p></div>${btnAdd}</div>
      <div class="ma-kpis">${kpi(Lg('Partidos seleccionados', 'Selected matches'), A.length, 'cy')}${kpi(Lg('Acontecimientos', 'Events'), ev.length)}${kpi(Lg('Promedio individual', 'Average individual'), P1(prom), 'cy')}${kpi(Lg('Probabilidad conjunta', 'Joint probability'), P1(T), 'gr')}${kpi(Lg('Probabilidad de incumplimiento', 'Probability of failing'), P1(1 - T), 'am')}${kpi(Lg('Cuota teórica total', 'Total fair odds'), CT(T))}</div>${rangoTxt(A)}
      ${(() => { try { return tablaPasos(L, A, T); } catch (e) { console.error(e); return ''; } })()}
      ${(() => { const eo = estadoObj(T); return `<div class="ma-obj ${eo.ok ? 'ok' : 'no'}"><label>${Lg('Mi objetivo de probabilidad total', 'My total probability target')} <input type="number" inputmode="numeric" min="1" max="99" step="1" value="${objetivo()}" data-bjobj="1" aria-label="${Lg('Objetivo en %', 'Target %')}"> %</label><b>${eo.ok ? '✓' : '✗'} ${eo.t}</b><i><em style="width:${Math.min(100, 100 * T / (objetivo() / 100))}%"></em></i><small>${Lg('Se compara con el total real (todas tus selecciones juntas), no con el promedio.', 'Compared with the real total, not the average.')}</small></div>`; })()}
      ${SM.length ? `<p class="ma-aviso no">${Lg(`Sin datos del modelo: ${SM.map((x) => esc(x.t)).join(', ')}. No entran en la probabilidad conjunta (no se inventa el número); el total del modelo es de ${A.length} de ${A.length + SM.length} partidos.`, `No model data: ${SM.map((x) => esc(x.t)).join(', ')}. They are left out of the joint probability (no number is made up); the model total covers ${A.length} of ${A.length + SM.length} matches.`)}</p>` : ''}
      ${(() => { const A = activos(L).concat(SM), ok0 = A.length && A.every((x) => casaB(x)); if (!ok0) return `<p class="ma-cal"><span>${Lg('Cuota de la casa total', 'Total bookmaker odds')}: <small>${Lg(`falta en ${A.filter((x) => !casaB(x)).length} partido(s); escribila en cada tarjeta`, `missing in ${A.filter((x) => !casaB(x)).length} match(es); type it in each card`)}</small></span></p>`; const cT = A.reduce((a, x) => a * casaB(x).c, 1); return `<p class="ma-cas"><span>${Lg(`Cuota de la casa total (${A.length} partidos)`, `Total bookmaker odds (${A.length} matches)`)} <b>${nf(cT, 2)}</b> → ${Lg('la casa supone', 'the bookmaker implies')} <b>${P1(1 / cT)}</b></span><span>${Lg('Modelo AD', 'AD model')} <b class="cy">${P1(T)}</b> · ${CT(T)}${SM.length ? ` <small>(${Lg(`sin ${SM.length} partido(s) sin datos`, `without ${SM.length} match(es) with no data`)})</small>` : ''}</span></p>`; })()}
      <p class="ma-aviso${hayInc ? ' no' : ''}">${hayInc ? Lg('Hay condiciones incompatibles: el total da 0 %. Revisá el partido marcado.', 'There are incompatible conditions: the total is 0%. Check the flagged match.')
        : Lg('Dentro de cada partido se calcula la relación real entre acontecimientos; entre partidos distintos se asume independencia.', 'Within each match the real relation between events is computed; different matches are assumed independent.')}${hayRed ? ' ' + Lg('Hay condiciones redundantes: no bajan el %.', 'There are redundant conditions: they do not lower the %.') : ''}</p>
      <div class="ma-acc"><button type="button" class="btn" data-bjadd="1"${L.length >= MAX ? ' disabled' : ''}>+ ${Lg('Agregar partido', 'Add match')}</button><button type="button" class="btn" data-bjcond="1">+ ${Lg('Agregar condición', 'Add condition')}</button><button type="button" class="btn" data-bjsave="1">${Lg('Guardar análisis', 'Save analysis')}</button><button type="button" class="btn" data-bjvista="merc">${Lg('Comparar con mercado', 'Compare with market')}</button><button type="button" class="btn" data-bjviv="1">${Lg('Actualizar en vivo', 'Update live')}</button></div>
      <p class="ma-cal"><span>${Lg('Calidad de los datos', 'Data quality')}: <b>${hayCC ? Lg('media', 'medium') : Lg('alta', 'high')}</b> <small>${hayCC ? Lg('(córners y tarjetas: promedio de la liga)', '(corners and cards: league average)') : Lg('(resultado y goles del modelo validado)', '(result and goals from the validated model)')}</small></span><span>${Lg('Incertidumbre del modelo', 'Model uncertainty')}: <small>${Lg('es una estimación; el 1X2 tiene Brier 0,60 fuera de muestra (al nivel de los modelos sin cuotas)', 'it is an estimate; the 1X2 has out-of-sample Brier 0.60 (on par with odds-free models)')}</small></span></p></section>`;
    const vista = S.ui.bjVista || 'partidos';
    const tabs = `<div class="ma-vt" role="tablist">${[['partidos', `${Lg('Partidos', 'Matches')} (${L.length})`], ['detalle', Lg('Detalle del cálculo', 'Calculation detail')], ['evol', Lg('Evolución de la probabilidad', 'Probability evolution')], ['merc', Lg('Cuotas vs % AD', 'Odds vs AD %')], ['cump', Lg('Cumplimiento histórico', 'Historical compliance')]].map(([k, t]) => `<button type="button" role="tab" class="ma-vb${vista === k ? ' act' : ''}" data-bjvista="${k}" aria-selected="${vista === k}">${t}</button>`).join('')}</div>`;
    const resumen = `<div class="ma-resg"><p><b>${Lg('Resumen general', 'Overall summary')}</b> (${A.length} ${A.length === 1 ? Lg('partido', 'match') : Lg('partidos', 'matches')} · ${ev.length} ${Lg('acontecimientos', 'events')})</p><p>${Lg('Prob. conjunta total', 'Total joint prob.')}: <b class="ma-pcb">${P1(T)}</b> <span>|</span> ${Lg('Cuota teórica total', 'Total fair odds')}: <b class="ma-pcb">${CT(T)}</b></p>
      <div class="fila-btn">${btnAdd}<button type="button" class="btn" data-bjsave="1">${Lg('Guardar análisis', 'Save analysis')}</button></div></div>`;
    const sig = `<section class="pan"><h3>${Lg('¿Y ahora?', 'What next?')}</h3><div class="bj-next">
      <button type="button" class="bj-nx" data-bjbanca="1"><b>${Lg('Registrarlo en Mi banca', 'Record it in My bankroll')} →</b><small>${Lg('Se carga con el % del modelo. Vos ponés la cuota y el importe. Solo 18+.', 'Loaded with the model %. You add odds and amount. 18+ only.')}</small></button>
      <a class="bj-nx" href="#banca-riesgo"><b>${Lg('Ver el riesgo con tus otras jugadas', 'See the risk with your other records')} →</b><small>${Lg('Qué partidos se repiten, qué es incompatible y cuánto depende de uno solo.', 'Which matches repeat, what is incompatible and how much depends on one match.')}</small></a>
      <button type="button" class="bj-nx bj-nx-v" data-bjvac="1"><b>${Lg('Empezar de nuevo', 'Start over')}</b><small>${Lg('Borra todos los partidos de este análisis.', 'Clears every match in this analysis.')}</small></button></div><div class="fila-btn">${btnEj()}</div></section>`;
    const cuerpo = vista === 'detalle' ? detalle(L) : vista === 'evol' ? evolucion(L) : vista === 'merc' ? mercadosV(L) : vista === 'cump' ? (AD.cumplimiento ? AD.cumplimiento.panel() : '')
      : `<ol class="bj-lst ma-lst">${L.map((x, i) => tarjeta(x, i)).join('')}</ol>${resumen}${sig}`;
    return `<div class="pl-neo bj-pg ma-pg">${cab}${top}${buscador(L)}${tabs}<div class="ma-cuerpo">${cuerpo}</div>${guardados()}
      <p class="nota">${Lg('% del modelo AD. Cuota teórica = 1 ÷ %, sin margen; la cuota comercial la cargás vos. No es una recomendación ni una casa de apuestas.', 'AD model %. Fair odds = 1 ÷ %, no margin; you enter the bookmaker odds. Not a recommendation nor a bookmaker.')}</p></div>`;
  };

  /* ---------- 1X2 en vivo: Previa, cada gol y Actual (FAVIO 8-dic 15:24 ART, boceto de referencia sin sus números) ---------- */
  const momentos1x2 = (p) => {
    const AX = window.ADX, vd = AX && AX.vivoDeBase ? (() => { try { return AX.vivoDeBase(p.id); } catch (e) { return null; } })() : null; if (!vd) return null;
    const ev = (vd.eventos || []).filter((e) => e && e.tipo === 'Goal' && !/Missed/i.test(e.det || '')).map((e) => ({m: Number(e.m) + (Number(e.ex) || 0) / 100, mm: Number(e.m), lado: e.lado})).sort((a, b) => a.m - b.m);
    const rojas = (vd.eventos || []).filter((e) => e && e.tipo === 'Card' && /Red/i.test(e.det || ''));
    const est = (min, hasta) => { let gl = 0, gv = 0, hl = 0, hv = 0; for (const g of ev) { if (g.m > hasta) break; if (g.lado === 'l') gl++; else gv++; if (g.mm <= 45) { if (g.lado === 'l') hl++; else hv++; } }
      const rl = rojas.filter((r) => Number(r.m) <= hasta && r.lado === 'l').length, rv = rojas.filter((r) => Number(r.m) <= hasta && r.lado === 'v').length;
      return {min: Math.max(0, Math.min(120, Math.round(min))), gl, gv, hl, hv, rl, rv}; };
    const M = [{t: Lg('Previa', 'Pre-match'), pre: true}];
    const hitos = ev.map((g) => ({m: g.m, mm: g.mm, tipo: 'gol', lado: g.lado})).concat(rojas.map((r) => ({m: Number(r.m) + (Number(r.ex) || 0) / 100 + 0.001, mm: Number(r.m), tipo: 'roja', lado: r.lado}))).sort((a, b) => a.m - b.m);
    hitos.forEach((g) => M.push({t: `${g.mm}'${g.tipo === 'roja' ? ' 🟥' : ''}`, v: est(g.mm, g.m), hito: g}));
    const fin = vd.estado === 'FT' || vd.estado === 'AET' || vd.estado === 'PEN', ahora = fin ? 90 : vd.estado === 'HT' ? 45 : Number(vd.minuto) || 0;
    const va = est(ahora, 999); va.gl = vd.marcador[0]; va.gv = vd.marcador[1]; va.rl = vd.rojas ? vd.rojas[0] : va.rl; va.rv = vd.rojas ? vd.rojas[1] : va.rv;
    M.push({t: fin ? Lg('Final', 'Full time') : `${Lg('Actual', 'Now')} ${ahora}'`, v: va, act: true});
    for (const x of M) { if (x.pre) { x.p = [p.m.p1, p.m.px, p.m.p2]; continue; } const r = [0, 1, 2].map((k) => pGolVivo(p, k, '', x.v)); x.p = r.some((z) => z == null) ? null : r; }
    return {M, vd, hitos};
  };
  /* gráfico de la evolución: línea por resultado, con marcas de goles y rojas */
  function graficoEvol(M, nl, nv) {
    const P = M.filter((x) => x.p), W = 640, H0 = 230, x0 = 40, y0 = 14, w = W - x0 - 12, h = H0 - y0 - 34;
    const tm = (x) => (x.pre ? 0 : Math.min(95, x.v.min)), X = (t) => x0 + (t / 95) * w, Y = (v) => y0 + h - v * h;
    const lin = (k, col) => `<polyline fill="none" stroke="${col}" stroke-width="2.5" points="${P.map((x) => `${X(tm(x))},${Y(x.p[k])}`).join(' ')}"/>${P.map((x) => `<circle cx="${X(tm(x))}" cy="${Y(x.p[k])}" r="4" fill="${col}"><title>${esc(x.t)}: ${P1(x.p[k])}</title></circle>`).join('')}`;
    const marcas = M.filter((x) => x.hito).map((x) => `<line x1="${X(tm(x))}" x2="${X(tm(x))}" y1="${y0}" y2="${Y(0)}" stroke="${x.hito.tipo === 'roja' ? '#EF4444' : '#a78bfa'}" stroke-dasharray="4 4"/><text x="${X(tm(x))}" y="${y0 + 10}" fill="${x.hito.tipo === 'roja' ? '#fca5a5' : '#c4b5fd'}" font-size="11" text-anchor="middle">${x.hito.tipo === 'roja' ? '🟥' : '⚽'} ${x.v.gl}-${x.v.gv}</text>`).join('');
    const ejes = [0, 0.25, 0.5, 0.75, 1].map((v) => `<line x1="${x0}" x2="${x0 + w}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1E293B"/><text x="${x0 - 6}" y="${Y(v) + 4}" fill="#8aa0c2" font-size="11" text-anchor="end">${Math.round(100 * v)}%</text>`).join('') + [0, 15, 30, 45, 60, 75, 90].map((t) => `<text x="${X(t)}" y="${H0 - 12}" fill="#8aa0c2" font-size="11" text-anchor="middle">${t}'</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H0}" style="width:100%;height:auto;display:block" role="img" aria-label="${Lg('Evolución de probabilidades', 'Probability evolution')}">${ejes}${marcas}${lin(0, '#22C55E')}${lin(1, '#94A3B8')}${lin(2, '#3B9EFF')}</svg>
      <div class="lg2" style="margin-top:4px"><span><i style="background:#22C55E"></i>${esc(nl)}</span><span><i style="background:#94A3B8"></i>${Lg('Empate', 'Draw')}</span><span><i style="background:#3B9EFF"></i>${esc(nv)}</span><span><i style="background:#a78bfa"></i>${Lg('gol', 'goal')}</span><span><i style="background:#EF4444"></i>${Lg('roja', 'red')}</span></div>`;
  }
  function registra1x2(p, M) {   /* la previa y cada momento quedan registrados en este dispositivo para calibrar después; nunca se pisa uno guardado */
    try { const K0 = 'ad_vivo_1x2', R = JSON.parse(localStorage.getItem(K0) || '{}'), r = R[p.id] = R[p.id] || {pre: null, m: {}}; let c0 = false;
      if (!r.pre && M[0].p) { r.pre = M[0].p.map((z) => Math.round(z * 1000) / 1000); r.mod = p.m.mod || ''; c0 = true; }
      for (const x of M.slice(1)) if (x.p && x.v) { const k = `${x.v.min}|${x.v.gl}-${x.v.gv}`; if (!r.m[k]) { r.m[k] = {p: x.p.map((z) => Math.round(z * 1000) / 1000), h: new Date().toISOString()}; c0 = true; } }
      if (c0) localStorage.setItem(K0, JSON.stringify(R)); } catch (e) { /* sin almacenamiento */ }
  }

  /* =====================================================================================================
     AD LIVE PROBABILITY INTELLIGENCE V1.0 · etapa 1 (orden de FAVIO 8-dic 15:52 ART, docs/ordenes/ORDEN_AD_LIVE_PROBABILITY_INTELLIGENCE_V1_2026-12-08.md)
     Todo sale del mismo motor AD Live (goles con ritmo por tramo, estado del marcador y rojas medidos en la base) y de datos reales.
     xG y remates se MUESTRAN pero todavía NO mueven el %: falta validar su peso con historia en vivo (punto 7, no se inventan pesos).
     ===================================================================================================== */
  const SV = (stats, k) => { const z = (stats || []).find((w) => w[0] === k); if (!z) return null; const f = (u) => (u == null ? null : Number(String(u).replace('%', ''))); return [f(z[1]), f(z[2])]; };
  /* próximo gol: exacto bajo el modelo, minuto a minuto hasta el final */
  function proxGol(p, V) {
    const e = esper(p); if (!e) return null; const a = e.eh / 90, b = e.ea / 90, rl = Number(V.rl) || 0, rv = Number(V.rv) || 0, d = Math.max(-2, Math.min(2, (Number(V.gl) || 0) - (Number(V.gv) || 0)));
    const rj = (o, q) => (q > o ? VP.roja.mas : o > q ? VP.roja.menos : 1); let sobre = 1, L = 0, Vv = 0;
    for (let m = Math.min(VP.fin, Number(V.min)); m < VP.fin - 1e-9; m++) { const tr = VP.tramo[Math.min(5, Math.floor(m / 15))], lh = a * tr * VP.estado[d] * rj(rl, rv), la = b * tr * VP.estado[-d] * rj(rv, rl), tot = lh + la, pg = 1 - Math.exp(-tot); L += sobre * pg * lh / tot; Vv += sobre * pg * la / tot; sobre *= 1 - pg; }
    return {l: L, v: Vv, nadie: sobre};
  }
  /* fotos de las estadísticas en vivo (para las ventanas de Momentum); se guardan en este dispositivo mientras se mira el partido */
  function fotoStats(idBase, min, st) {
    if (!st || !st.length || !num(min)) return []; const K0 = 'ad_vivo_fotos';
    try { const R = JSON.parse(localStorage.getItem(K0) || '{}'), L = R[idBase] = R[idBase] || [], g = (k) => SV(st, k);
      const f = {m: Number(min), xg: g('expected_goals'), sh: g('Total Shots'), sot: g('Shots on Goal'), co: g('Corner Kicks'), po: g('Ball Possession')};
      if (!L.length || L[L.length - 1].m !== f.m) { L.push(f); if (L.length > 140) L.shift(); localStorage.setItem(K0, JSON.stringify(R)); }
      return conHist(idBase, L); } catch (e) { return conHist(idBase, []); }
  }
  /* historial del servidor (vivo_af_hist, hilo API-Football): se mezcla con las fotos del dispositivo por minuto */
  const histPed = new Set();
  function conHist(idBase, L) {
    const AX = window.ADX; let ia = null; try { ia = AX.idApiDeBase && AX.idApiDeBase(idBase); } catch (e) { ia = null; }
    if (!ia || !AX.vivoHistYa) return L;
    let H = []; try { H = AX.vivoHistYa(ia) || []; } catch (e) { H = []; }
    if (!histPed.has(ia) && AX.vivoHist) { histPed.add(ia); try { AX.vivoHist(ia).then((r) => { if (r && r.length && AD.rerender) AD.rerender(); }).catch(() => {}); } catch (e) { /* nada */ } }
    const M = new Map(L.map((f) => [f.m, f]));
    H.forEach((h) => { if (!h.stats || !h.stats.length) return; const g = (k) => SV(h.stats, k); M.set(Number(h.minuto), {m: Number(h.minuto), xg: g('expected_goals'), sh: g('Total Shots'), sot: g('Shots on Goal'), co: g('Corner Kicks'), po: g('Ball Possession'), srv: 1}); });
    return [...M.values()].sort((x, y) => x.m - y.m);
  }
  function momentum(F, ahora, vent) {
    const fin = F.filter((z) => z.m <= ahora).pop(); if (!fin) return null;
    const ini = vent ? [...F].reverse().find((z) => z.m <= ahora - vent) || null : {m: 0, xg: [0, 0], sh: [0, 0], sot: [0, 0], co: [0, 0]};
    if (!ini) return null; const dif = (k) => (fin[k] && ini[k] ? [fin[k][0] - ini[k][0], fin[k][1] - ini[k][1]] : null);
    const xg = dif('xg'), sh = dif('sh'), sot = dif('sot'), co = dif('co'), base = xg && xg[0] + xg[1] > 0.05 ? xg : sot && sot[0] + sot[1] > 0 ? sot : sh;
    if (!base || base[0] + base[1] <= 0) return {xg, sh, sot, co, sh0: null};
    return {xg, sh, sot, co, sh0: base[0] / (base[0] + base[1]), por: base === xg ? 'xG' : base === sot ? Lg('remates al arco', 'shots on target') : Lg('remates', 'shots')};
  }
  /* situaciones históricas parecidas: mismo marcador al entretiempo y fuerza previa parecida (sin usar nada posterior al 45') */
  function similares(p, V) {
    if (!(Number(V.min) >= 45) || !num(V.hl) || !num(V.hv)) return null;
    const p1 = p.m.p1, p2 = p.m.p2; let tol = 0.08, C = [];
    while (tol <= 0.2) { C = (S.P || []).filter((q) => q.st === 'FINISHED' && q.id !== p.id && q.m && q.m.p1 != null && q.hl === Number(V.hl) && q.hv === Number(V.hv) && Math.abs(q.m.p1 - p1) <= tol && Math.abs(q.m.p2 - p2) <= tol); if (C.length >= 40) break; tol += 0.04; }
    const n = C.length; if (!n) return {n: 0, tol}; const r = [0, 0, 0]; let mas = 0; C.forEach((q) => { r[q.gl > q.gv ? 0 : q.gl === q.gv ? 1 : 2]++; if (q.gl + q.gv > q.hl + q.hv) mas++; });
    return {n, tol, r, mas, ej: C.slice(-3).map((q) => `${nomE(q.l)} ${q.hl}-${q.hv} → ${q.gl}-${q.gv} ${nomE(q.v)}`)};
  }

  /* ---------- AD Live Analysis Builder (orden de FAVIO 8-dic, 16 puntos): elegir condiciones desde el partido en vivo ----------
     Cada fila: lo que va, la meta, cuánto falta, el % AD (de una distribución completa y coherente) y el botón para sumarla a Mi análisis.
     'a:N' = alcanzar N (N o más), 'e:N' = exactamente N, 'o:N,5' = más de, 'u:N,5' = menos de: códigos y cálculos distintos. */
  const LASTV = new Map();
  function builder(p, V, st, fijo) {
    LASTV.set(String(p.id), Object.assign({}, V));
    const nl = nomE(p.l), nv = nomE(p.v), L = lee(), x = L.find((z) => String(z.id) === String(p.id)), tab = fijo || (S.ui.lbTab || {})[p.id] || 'res', CV = cuotasVivas(p);
    const hm = (d) => (d ? new Date(d).toLocaleTimeString(en() ? 'en-GB' : 'es-AR', {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}) : 's/d');
    const cv = (campo, cod) => { const z = CV && CV.m.get(`${campo}|${cod}`); if (!z) return ''; return `<br><span class="lb-cv${z.sus ? ' sus' : ''}" title="${Lg(`Cuota en vivo del proveedor (${z.mk}), actualizada ${hm(CV.act)}. Implícita ${nf(100 / z.o, 1)} %, con margen de la casa.`, 'Live provider odds')}">${Lg('Casa en vivo', 'Live odds')} <b>${z.sus ? Lg('suspendida', 'suspended') : nf(z.o, 2)}</b> · ${hm(CV.act)}</span>`; };
    const ya = (campo, cod) => !!x && (campo === 'k' ? x.k === Number(cod) : SPL(x[campo]).includes(cod));
    const btn = (campo, cod) => { const on = ya(campo, cod); return `<button type="button" class="lb-add${on ? ' on' : ''}" data-mkadd="${p.id}|${campo}|${cod}" aria-pressed="${on}" title="${on ? Lg('Quitar de Mi análisis', 'Remove') : Lg('Sumar a Mi análisis', 'Add to My analysis')}">${on ? '✓' : '+'}</button>`; };
    const est = (q) => (q == null ? `<span class="lb-e sd">s/d</span>` : q >= 0.9995 ? `<span class="lb-e ok">${Lg('cumplida*', 'done*')}</span>` : q <= 0.0005 ? `<span class="lb-e ko">${Lg('imposible', 'impossible')}</span>` : `<span class="lb-e pe">${Lg('pendiente', 'pending')}</span>`);
    const fila = (t, act, meta, q, campo, cod) => { const falta = act == null || meta == null ? '' : typeof meta === 'number' ? Math.max(0, meta - act) : ''; return `<tr><td>${t}</td><td>${act == null ? '—' : act}</td><td>${meta == null ? '—' : meta}</td><td>${falta === '' ? '—' : falta}</td><td><b>${P1(q)}</b>${q != null && q > 0 && q < 1 ? `<br><small>${CT(q)}</small><br>${CE(q, [{campo, cod: String(cod)}], 'ce-s')}` : ''}${campo ? cv(campo, String(cod)) : ''}</td><td>${est(q)}</td><td>${campo && q != null ? btn(campo, cod) : ''}</td></tr>`; };
    const thead = `<thead><tr><th>${Lg('Condición', 'Condition')}</th><th>${Lg('Va', 'Now')}</th><th>${Lg('Meta', 'Target')}</th><th>${Lg('Falta', 'Left')}</th><th>% AD<br><small>${Lg('cuota teórica', 'fair odds')}</small></th><th>${Lg('Estado', 'Status')}</th><th></th></tr></thead>`;
    const tabla = (rows) => `<div class="lb-tw"><table class="t mini lv-t lb-t lb-tb">${thead}<tbody>${rows.join('')}</tbody></table></div>`;
    const pg = (k, g) => pGolVivo(p, k, g || '', V), G = V.gl + V.gv;
    let body = '';
    if (tab === 'res') {
      const lid = V.gl > V.gv ? 0 : V.gl < V.gv ? 2 : -1, R0 = [];
      R0.push(fila(Lg(`Gana ${nl}`, `${nl} win`), `${V.gl}-${V.gv}`, null, pg(0), 'k', '0'), fila(Lg('Empate', 'Draw'), `${V.gl}-${V.gv}`, null, pg(1), 'k', '1'), fila(Lg(`Gana ${nv}`, `${nv} win`), `${V.gl}-${V.gv}`, null, pg(2), 'k', '2'));
      R0.push(fila(Lg(`${nl} gana o empata`, `${nl} win or draw`), '', null, pg(3), 'k', '3'), fila(Lg(`${nv} gana o empata`, `${nv} win or draw`), '', null, pg(5), 'k', '5'));
      if (lid >= 0) { const lw = lid === 0 ? nl : nv, tw = lid === 0 ? nv : nl; R0.push(fila(Lg(`${lw} conserva la ventaja (gana)`, `${lw} holds the lead`), `${V.gl}-${V.gv}`, null, pg(lid), 'k', String(lid)), fila(Lg(`Remontada: gana ${tw}`, `Comeback: ${tw} win`), `${V.gl}-${V.gv}`, null, pg(2 - lid), 'k', String(2 - lid))); }
      if (V.min >= 45 && num(V.hl)) ['1', 'X', '2'].forEach((r) => R0.push(fila(Lg(`2.º tiempo: ${r === '1' ? nl : r === '2' ? nv : 'empate'}`, `2nd half: ${r}`), `${V.gl - V.hl}-${V.gv - V.hv}`, null, pg(-1, `R2:${r}`), 'g', `R2:${r}`)));
      const ex = []; for (let i = V.gl; i <= V.gl + 3; i++) for (let j = V.gv; j <= V.gv + 3; j++) ex.push([i, j, pg(-1, `L:e:${i}&V:e:${j}`)]);
      ex.sort((a, b) => b[2] - a[2]); ex.slice(0, 6).forEach(([i, j, q]) => R0.push(fila(Lg(`Resultado exacto ${i}-${j}`, `Correct score ${i}-${j}`), `${V.gl}-${V.gv}`, `${i}-${j}`, q, 'g', `L:e:${i}&V:e:${j}`)));
      body = tabla(R0) + `<p class="nota">${Lg('Resultado exacto: los 6 más probables desde el marcador actual. Mismo motor AD Live que el 1X2.', 'Top 6 correct scores.')}</p>`;
    } else if (tab === 'gol') {
      const R0 = [], prox = proxGol(p, V);
      for (let j = 1; j <= 4; j++) R0.push(fila(Lg(`Al menos ${G + j} goles (${j} más)`, `At least ${G + j} goals`), G, G + j, pg(-1, `T:o:${G + j - 0.5}`), 'g', `T:o:${G + j - 0.5}`));
      R0.push(fila(Lg('Ningún gol más', 'No more goals'), G, G, pg(-1, `T:u:${G + 0.5}`), 'g', `T:u:${G + 0.5}`));
      if (CV) CV.m.forEach((z, k) => { const m = k.match(/^g\|([TLV]):([ou]):(\d+\.5)$/); if (!m) return; const ya = m[1] === 'T' ? G : m[1] === 'L' ? V.gl : V.gv, n = Number(m[3]); if (n < ya || (m[1] === 'T' && m[2] === 'o' && n <= G + 3.5) || (m[1] === 'T' && m[2] === 'u' && n === G + 0.5) || (m[1] !== 'T' && m[2] === 'o' && n === ya + 0.5)) return; const who = m[1] === 'T' ? '' : ' ' + Lg('de', 'by') + ' ' + (m[1] === 'L' ? nl : nv); R0.push(fila(Lg(`${m[2] === 'o' ? 'Más' : 'Menos'} de ${nf(n, 1)} goles${who}`, `${m[2] === 'o' ? 'Over' : 'Under'} ${nf(n, 1)} goals${who}`), ya, m[2] === 'o' ? Math.ceil(n) : Math.floor(n), pg(-1, `${m[1]}:${m[2]}:${n}`), 'g', `${m[1]}:${m[2]}:${n}`)); });
      for (let j = 0; j <= 3; j++) R0.push(fila(Lg(`Exactamente ${G + j} goles`, `Exactly ${G + j} goals`), G, G + j, pg(-1, `T:e:${G + j}`), 'g', `T:e:${G + j}`));
      R0.push(fila(Lg(`${nl} marca otro`, `${nl} scores again`), V.gl, V.gl + 1, pg(-1, `L:o:${V.gl + 0.5}`), 'g', `L:o:${V.gl + 0.5}`), fila(Lg(`${nv} marca otro`, `${nv} scores again`), V.gv, V.gv + 1, pg(-1, `V:o:${V.gv + 0.5}`), 'g', `V:o:${V.gv + 0.5}`));
      R0.push(fila(Lg('Ambos marcan', 'Both score'), `${V.gl}-${V.gv}`, null, V.gl && V.gv ? 1 : pg(-1, 'btts'), 'g', 'btts'));
      if (V.min < 45) R0.push(fila(Lg('Más de 1,5 goles en el 1.er tiempo', 'Over 1.5 1st-half goals'), G, 2, pg(-1, 'H1:o:1.5'), 'g', 'H1:o:1.5'));
      else if (num(V.hl)) { const g2 = G - V.hl - V.hv; R0.push(fila(Lg(`Al menos ${g2 + 1} goles en el 2.º tiempo`, '2nd-half goals'), g2, g2 + 1, pg(-1, `H2:o:${g2 + 0.5}`), 'g', `H2:o:${g2 + 0.5}`)); }
      body = tabla(R0) + (prox ? `<p class="nota">${Lg('Próximo gol', 'Next goal')}: ${esc(nl)} <b>${P1(prox.l)}</b> · ${esc(nv)} <b>${P1(prox.v)}</b> · ${Lg('nadie', 'none')} <b>${P1(prox.nadie)}</b> ${Lg('(se muestra; todavía no se puede sumar a Mi análisis)', '(display only)')}</p>` : '');
    } else if (tab === 'co' || tab === 'am') {
      const tipo = tab, w = tipo === 'co' ? Lg('córners', 'corners') : Lg('amarillas', 'yellows'), cT = tipo === 'co' ? 'co' : 'am', cL = tipo === 'co' ? 'cl' : 'yl', cV = tipo === 'co' ? 'cv' : 'yv';
      const DT = distCC(p, tipo, V, 'T');
      if (!DT) body = `<p class="nota">${Lg(`s/d: falta lo que va de ${w} por equipo en el proveedor o el modelo de la liga.`, 'n/a')}</p>`;
      else {
        const bloque = (lado, nom, campo) => { const D = distCC(p, tipo, V, lado), b = D.base, R0 = []; let cum = 1;
          const ks = [...D.P.keys()].sort((a, c) => a - c); const top = Math.max(b + 6, ...ks.filter((k) => D.P.get(k) > 0.01));
          for (let n = b; n <= Math.min(top, b + 9); n++) { const pe = D.P.get(n) || 0; R0.push(`<tr><td><b>${n}</b></td><td>${P1(pe)}<br>${btn(campo, `e:${n}`)}${cv(campo, `e:${n}`)}</td><td>${n === b ? '100,0%<br><small>' + Lg('ya está', 'done') + '</small>' : P1(cum) + '<br>' + btn(campo, `a:${n}`) + cv(campo, `a:${n}`)}</td><td>${n === b ? '—' : '+' + (n - b)}</td></tr>`); cum -= pe; }
          return `<details class="lb-dd"${lado === 'T' ? ' open' : ''}><summary class="lb-h4">${esc(nom)} <small>${Lg('va', 'now')} ${b}</small></summary><div class="lb-tw"><table class="t mini lv-t lb-d"><thead><tr><th>${Lg('Final', 'Final')}</th><th>${Lg('Exactamente', 'Exactly')}</th><th>${Lg('Alcanzar (o más)', 'Reach (or more)')}</th><th>${Lg('Adicionales', 'More')}</th></tr></thead><tbody>${R0.join('')}</tbody></table></div></details>`; };
        const Z = DT.Z, sumT = [...DT.P.values()].reduce((a, c) => a + c, 0);
        let masL = 0, masV = 0, igu = 0; Z.D.forEach((pn, n) => binP(n, Z.s).forEach((bb, j) => { const fl = Z.oL + j, fv = Z.oV + n - j, q = pn * bb; if (fl > fv) masL += q; else if (fl < fv) masV += q; else igu += q; }));
        const hs = [Z.o + 0.5, Z.o + 1.5, Z.o + 2.5, Z.o + 3.5]; if (CV) CV.m.forEach((z, k) => { const m = k.match(new RegExp(`^${cT}\\|[ou]:(\\d+\\.5)$`)); if (m && Number(m[1]) > Z.o && !hs.includes(Number(m[1]))) hs.push(Number(m[1])); }); hs.sort((a, c) => a - c);
        const p0 = Z.D[0] || 0, lin = hs.map((h) => fila(Lg(`Más de ${nf(h, 1)} ${w}`, `Over ${nf(h, 1)} ${w}`), Z.o, Math.ceil(h), pPartido(p, tipo, `o:${h}`, '', '', V), cT, `o:${h}`) + fila(Lg(`Menos de ${nf(h, 1)} ${w}`, `Under ${nf(h, 1)} ${w}`), Z.o, Math.floor(h), pPartido(p, tipo, `u:${h}`, '', '', V), cT, `u:${h}`));
        body = `<div class="e1-k lb-k"><div><small>${Lg('Se esperan en lo que falta', 'Expected remaining')}</small><b>${nf(Z.mrem, 1)}</b></div><div><small>${Lg(`Próximo de ${nl}`, `Next: ${nl}`)}</small><b>${P1((1 - p0) * Z.s)}</b></div><div><small>${Lg(`Próximo de ${nv}`, `Next: ${nv}`)}</small><b>${P1((1 - p0) * (1 - Z.s))}</b></div><div><small>${Lg(`Ningún ${tipo === 'co' ? 'córner' : 'amarilla'} más`, 'No more')}</small><b>${P1(p0)}</b></div></div>
          <p class="nota">${Lg(`Termina con más ${w}`, `Ends with more ${w}`)}: ${esc(nl)} <b>${P1(masL)}</b> · ${Lg('igualdad', 'level')} <b>${P1(igu)}</b> · ${esc(nv)} <b>${P1(masV)}</b>. ${Lg(`Promedio histórico de referencia: ${nf(tipo === 'co' ? muCo(p) : muAm(p), 1)} ${w} por partido; reparto previo ${nf(100 * Z.s0, 0)} % local, ahora ${nf(100 * Z.s, 0)} %.`, '')}</p>
          ${tabla(lin)}${bloque('T', Lg(`Total de ${w}: distribución del final`, `Total ${w}: final distribution`), cT)}${bloque('L', `${nl}`, cL)}${bloque('V', `${nv}`, cV)}
          <p class="nota">${Lg(`Chequeo de coherencia: la distribución suma ${nf(100 * sumT, 1)} %, "alcanzar N+1" nunca supera a "alcanzar N" y lo que ya pasó figura al 100 %. "Alcanzar 7" (7 o más), "exactamente 7", "más de 7,5" (8 o más) y "menos de 7,5" (7 o menos) son condiciones distintas, con su propio código. Total, local y visitante salen de una sola distribución conjunta, así que se pueden combinar sin multiplicarlas a ciegas. ${tipo === 'co' ? 'Validado en 1.940 partidos (Wyscout): a los 45\' Brier 0,162 contra 0,202 de extrapolar el ritmo; calibración a ±4 pts.' : 'Amarillas por equipo: reparto validado (Wyscout); el total no depende del marcador en vivo.'} * "Cumplida" se confirma al final: el proveedor puede corregir datos.`, 'Coherent joint distribution.')}</p>`;
      }
    } else if (tab === 'rem') {
      const bloqueR = (kind, lado, nom, campo) => { const Z = distRem(p, kind, lado, V); if (!Z) return `<h4 class="lb-h4">${esc(nom)}</h4><p class="nota">s/d</p>`; const R0 = []; let cum = 1;
        for (let n = Z.o; n <= Z.o + (kind === 'sh' ? 12 : 7); n++) { const pe = Z.D[n - Z.o] || 0; R0.push(`<tr><td><b>${n}</b></td><td>${P1(pe)}<br>${btn(campo, `e:${n}`)}</td><td>${n === Z.o ? '100,0%<br><small>' + Lg('ya está', 'done') + '</small>' : P1(cum) + '<br>' + btn(campo, `a:${n}`)}</td><td>${n === Z.o ? '—' : '+' + (n - Z.o)}</td></tr>`); cum -= pe; if (cum < 0.005 && n > Z.o + 2) break; }
        return `<details class="lb-dd"${campo === 'sl' ? ' open' : ''}><summary class="lb-h4">${esc(nom)} <small>${Lg('va', 'now')} ${Z.o} · ${Lg('se esperan', 'expected')} ${nf(Z.mrem, 1)} ${Lg('más', 'more')}</small></summary><div class="lb-tw"><table class="t mini lv-t lb-d"><thead><tr><th>${Lg('Final', 'Final')}</th><th>${Lg('Exactamente', 'Exactly')}</th><th>${Lg('Alcanzar (o más)', 'Reach (or more)')}</th><th>${Lg('Adicionales', 'More')}</th></tr></thead><tbody>${R0.join('')}</tbody></table></div></details>`; };
      const K = [['Shots off Goal', Lg('Desviados', 'Off target')], ['Blocked Shots', Lg('Bloqueados', 'Blocked')], ['Shots insidebox', Lg('Dentro del área', 'Inside box')], ['Shots outsidebox', Lg('Fuera del área', 'Outside box')], ['Fouls', Lg('Faltas', 'Fouls')], ['Offsides', Lg('Fueras de juego', 'Offsides')], ['Goalkeeper Saves', Lg('Atajadas', 'Saves')], ['Red Cards', Lg('Rojas', 'Reds')], ['Ball Possession', Lg('Posesión', 'Possession')]];
      body = `${bloqueR('sh', 'l', Lg(`${nl}: remates totales`, `${nl}: total shots`), 'sl')}${bloqueR('sh', 'v', Lg(`${nv}: remates totales`, `${nv}: total shots`), 'sv')}${bloqueR('ot', 'l', Lg(`${nl}: remates al arco`, `${nl}: on target`), 'tl')}${bloqueR('ot', 'v', Lg(`${nv}: remates al arco`, `${nv}: on target`), 'tv')}
        <p class="nota">${Lg('Modelo de remates validado fuera de muestra (Wyscout, minuto de cada remate): a los 45\' Brier 0,122 contra 0,141 de extrapolar el ritmo (al arco 0,132 contra 0,162), calibración a ±3 pts; esperado previo escalado a la definición de API-Football. Los remates se relacionan con los goles y los córners: una condición de remates se combina solo con otras del mismo tipo y equipo; con lo demás la conjunta del partido queda "no disponible" hasta medir esa dependencia. Cuotas: las casas de nuestro proveedor no ofrecen remates por equipo (Bet365 solo por jugador); podés cargar la tuya en Mi análisis.', 'Validated shots model.')}</p>
        <h4 class="lb-h4">${Lg('Otros indicadores (solo se muestran)', 'Other stats (display only)')}</h4><div class="lb-tw"><table class="t mini lv-t"><thead><tr><th></th><th>${esc(nl)}</th><th>${esc(nv)}</th></tr></thead><tbody>${K.map(([k, t]) => { const a = SV(st, k); return `<tr><td>${t}</td><td>${a ? a[0] : 's/d'}</td><td>${a ? a[1] : 's/d'}</td></tr>`; }).join('')}</tbody></table></div>
        <p class="nota">${Lg('Desviados, bloqueados, dentro y fuera del área, faltas, fueras de juego, atajadas, rojas y posesión: todavía sin modelo validado de lo que falta, así que no se pueden sumar. No se inventan porcentajes.', 'No validated model yet.')}</p>`;
    }
    const mias = x ? items(x) : [], xv = x ? Object.assign({}, x, {vivo: Object.assign({}, x.vivo || {}, V, {estado: 'IN_PLAY'})}) : null;
    const misH = mias.length ? `<div class="lb-mias"><h3>${Lg('Tus condiciones en este partido', 'Your conditions in this match')}</h3><div class="lb-tw"><table class="t mini lv-t lb-t"><thead><tr><th>${Lg('Condición', 'Condition')}</th><th>${Lg('Actual', 'Now')}</th><th>${Lg('Objetivo', 'Target')}</th><th>% AD</th><th>${Lg('Variación', 'Change')}</th><th></th></tr></thead><tbody>${mias.map((q) => {
      const v = pIV(p, [q], V), m = medida(q, xv), a = pAntes(x, q), [ec, et] = estadoCond(q, xv, v), obj = m ? (m.t === 'o' ? '> ' + nf(m.n, 1) : m.t === 'u' ? '< ' + nf(m.n, 1) : m.t === 'a' ? '≥ ' + m.n : '= ' + m.n) : (q.campo === 'k' ? Lg('resultado', 'result') : '—');
      return `<tr class="${q.on ? '' : 'off'}"><td><b>${esc(txtI(q, x))}</b><br><span class="bx-chip ${ec}">${et}</span></td><td>${m ? m.val : `${V.gl}-${V.gv}`}</td><td>${obj}</td><td><b>${P1(v)}</b><br>${CE(v, [q], 'ce-s')}</td><td>${a && a.p != null ? `${flecha(a.p, v)}<br><small>${Lg('al elegir', 'when picked')} ${P1(a.p)}</small>` : '—'}</td><td><button type="button" class="sl-x" data-mkadd="${p.id}|${q.campo}|${esc(q.cod)}" aria-label="${Lg('Quitar', 'Remove')}">✕</button></td></tr>`; }).join('')}</tbody></table></div>
      <p class="nota">${Lg('Conjunta de este partido', 'This match joint')}: <b>${P1(pIV(p, mias.filter((q) => q.on), V))}</b> ${CE(pIV(p, mias.filter((q) => q.on), V), mias.filter((q) => q.on))}</p></div>` : '';
    body = misH + body;
    const n = L.reduce((a, z) => a + items(z).filter((q) => q.on).length, 0), resta = Math.max(0, VP.fin - V.min);
    const tabs = [['res', Lg('Resultado', 'Result')], ['gol', Lg('Goles', 'Goals')], ['co', Lg('Córners', 'Corners')], ['am', Lg('Tarjetas', 'Cards')], ['rem', Lg('Remates y más', 'Shots & more')]];
    return `<section class="pan e1 lb" id="builder-${p.id}"><div class="e1-h"><h2 style="margin:0">AD Live Analysis Builder</h2><button type="button" class="btn lb-mi" data-bjhoja="1">${Lg('Mi análisis', 'My analysis')} <b>${n}</b></button></div>
      <p class="nota" style="margin:4px 0 8px">${Lg(`Minuto ${V.min}' · quedan unos ${resta}' con el descuento · tocá + para sumar una condición a Mi análisis; podés sumar de varios partidos y no se borra al cambiar de partido.`, `Minute ${V.min}' · about ${resta}' left · tap + to add.`)}</p>
      ${fijo ? '' : `<div class="e1-t" role="tablist">${tabs.map(([k, t]) => `<button type="button" data-lbtab="${p.id}|${k}" aria-pressed="${k === tab}">${t}</button>`).join('')}</div>`}${tagResp(p)}${body}
      <p class="nota">${CV ? Lg(`"Casa en vivo": cuota del proveedor API-Football (/odds/live), actualizada ${hm(CV.act)}${CV.min != null ? `, minuto ${CV.min}` : ''}; se lee cada 2 o 3 minutos y el proveedor no dice de qué casa es. Solo aparece en las líneas que la casa tiene abiertas en este momento.${[...CV.m.values()].some((z) => /\*$/.test(z.mk)) ? ' * Tarjetas: la casa cuenta también las rojas; nuestro % es de amarillas.' : ''} La cuota es un precio, no una probabilidad.`, 'Live provider odds.') : Lg('Cuotas en vivo: el proveedor todavía no publicó cuotas para este partido (se leen cada 2 o 3 minutos). Junto a cada % va la cuota esperada estimada.', 'No live odds yet.')}</p></section>`;
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-lbtab]'); if (!b) return; const [id, k] = b.dataset.lbtab.split('|'); S.ui.lbTab = S.ui.lbTab || {}; S.ui.lbTab[id] = k; AD.rerender(); });
  /* lo que va del partido (minuto, marcador, rojas) + córners, amarillas y remates del proveedor */
  function vYst(p, v0) {
    const V = Object.assign({}, v0), AX = window.ADX; let st = null;
    try { const ia = AX.idApiDeBase(p.id), fa = ia && AX.fichaAF(ia); st = fa && fa.stats; } catch (e) { st = null; }
    const co = SV(st, 'Corner Kicks'), am = SV(st, 'Yellow Cards'); if (co) { V.co = co[0] + co[1]; V.coL = co[0]; V.coV = co[1]; } if (am) { V.am = am[0] + am[1]; V.amL = am[0]; V.amV = am[1]; } { const a = SV(st, 'Total Shots'), b = SV(st, 'Shots on Goal'); if (a) { V.shL = a[0]; V.shV = a[1]; } if (b) { V.otL = b[0]; V.otV = b[1]; } }
    return {V, st};
  }
  /* Cuotas EN VIVO del proveedor (vivo_af.cuotas_vivo, /odds/live cada 2-3 min) traducidas a nuestros códigos.
     "Match Corners Over 11" = 12 o más = alcanzar 12; "Exactly 11" = exactamente 11; "Under 11" = 10 o menos = menos de 10,5. */
  function cuotasVivas(p) {
    let c = null; try { const AX = window.ADX, ia = AX.idApiDeBase && AX.idApiDeBase(p.id), v = ia && AX.vivoAF && AX.vivoAF(ia); c = v && v.cuotas_vivo; } catch (e) { c = null; }
    if (!c || !c.m) return null; const out = new Map(), put = (k, o, sus, mk) => { o = Number(o); if (!(o > 1) || out.has(k)) return; out.set(k, {o, sus: !!sus, mk}); };
    const h = (x) => Number(x), K = {Home: 0, Draw: 1, Away: 2}, DC = {'Home or Draw': 3, 'Home or Away': 4, 'Away or Draw': 5};
    for (const [mk, vals] of Object.entries(c.m)) for (const [v, hc, o, sus] of vals || []) {
      const n = h(hc), med = hc != null && hc !== '' && isFinite(n) && Math.abs(n % 1 - 0.5) < 1e-9;
      if (mk === 'Fulltime Result' && v in K) put(`k|${K[v]}`, o, sus, mk);
      else if (mk === 'Double Chance' && v in DC) put(`k|${DC[v]}`, o, sus, mk);
      else if ((mk === 'Match Goals' || mk === 'Over/Under Line') && med) put(`g|T:${v === 'Over' ? 'o' : 'u'}:${n}`, o, sus, mk);
      else if (mk === 'Home Team Goals' && med) put(`g|L:${v === 'Over' ? 'o' : 'u'}:${n}`, o, sus, mk);
      else if (mk === 'Away Team Goals' && med) put(`g|V:${v === 'Over' ? 'o' : 'u'}:${n}`, o, sus, mk);
      else if (mk === 'Both Teams To Score' && v === 'Yes') put('g|btts', o, sus, mk);
      else if ((mk === 'Total Corners' || mk === 'Asian Corners') && med) put(`co|${v === 'Over' ? 'o' : 'u'}:${n}`, o, sus, mk);
      else if (mk === 'Match Corners' && isFinite(n) && n % 1 === 0) { if (v === 'Over') { put(`co|a:${n + 1}`, o, sus, mk); put(`co|o:${n + 0.5}`, o, sus, mk); } else if (v === 'Exactly') put(`co|e:${n}`, o, sus, mk); else if (v === 'Under') put(`co|u:${n - 0.5}`, o, sus, mk); }
      else if (mk === 'Total Cards' && med) put(`am|${v === 'Over' ? 'o' : 'u'}:${n}`, o, sus, mk + '*');
    }
    return {m: out, act: c.act, min: c.min, rec: c.act};
  }
  function panelLive(p, R) {
    const {M, vd} = R, act = M[M.length - 1]; if (!act.v || !act.p) return '';
    const {V, st} = vYst(p, act.v), nl = nomE(p.l), nv = nomE(p.v);
    const G = V.gl + V.gv, pg = (k, g) => pGolVivo(p, k, g || '', V), pre = M[0].p;
    /* previa / inicio / actual / última actualización */
    const ini = [0, 1, 2].map((k) => pGolVivo(p, k, '', {min: 0, gl: 0, gv: 0, hl: 0, hv: 0, rl: 0, rv: 0}));
    let ult = null; try { const r0 = JSON.parse(localStorage.getItem('ad_vivo_1x2') || '{}')[p.id]; const ks = r0 ? Object.keys(r0.m).filter((k) => k !== `${V.min}|${V.gl}-${V.gv}`) : []; if (ks.length) { const k = ks[ks.length - 1]; ult = {k, p: r0.m[k].p}; } } catch (e) { ult = null; }
    const pp = (a, b) => (a == null || b == null ? '' : `<small style="color:${b - a >= 0 ? '#4ade80' : '#f87171'}">${b - a >= 0 ? '+' : '−'}${nf(Math.abs(100 * (b - a)), 1)} pts</small>`);
    const tabla = `<div style="overflow-x:auto;contain:inline-size"><table class="t mini lv-t lv-1"><thead><tr><th></th><th>${Lg('Prepartido', 'Pre-match')}</th><th>${Lg('Al inicio', 'At kick-off')}</th><th>${Lg('Última actualización', 'Last update')}${ult ? ` <small>${esc(ult.k.replace('|', "' "))}</small>` : ''}</th><th>${Lg('Actual', 'Now')} ${V.min}'</th><th>${Lg('Variación vs previa', 'Change vs pre-match')}</th></tr></thead><tbody>
      ${[[Lg(`Gana ${nl}`, `${nl} win`), 0], [Lg('Empate', 'Draw'), 1], [Lg(`Gana ${nv}`, `${nv} win`), 2]].map(([t, k]) => `<tr><td>${esc(t)}</td><td>${P1(pre[k])}</td><td>${P1(ini[k])}</td><td>${ult ? P1(ult.p[k]) : 's/d'}</td><td><b>${P1(act.p[k])}</b></td><td>${pp(pre[k], act.p[k])}</td></tr>`).join('')}</tbody></table></div>
      <p class="nota">${Lg(`Suma actual: ${nf(100 * (act.p[0] + act.p[1] + act.p[2]), 1)} %. "Al inicio" es el mismo modelo con 0-0 en el minuto 0 (difiere de la previa solo por el ajuste de goles al 1X2).`, '')}</p>`;
    /* ¿Por qué esta estimación? descomposición exacta, en este orden: tiempo → marcador → rojas */
    const sinR = Object.assign({}, V, {rl: 0, rv: 0}), t00 = Object.assign({}, sinR, {gl: 0, gv: 0, hl: 0, hv: 0});
    const P00 = [0, 1, 2].map((k) => pGolVivo(p, k, '', t00)), PsR = [0, 1, 2].map((k) => pGolVivo(p, k, '', sinR));
    const fav = pre[0] >= pre[2] ? 0 : 2, nomF = fav === 0 ? nl : nv, pt = (a, b) => (a == null || b == null ? 's/d' : (b - a >= 0 ? '+' : '−') + nf(Math.abs(100 * (b - a)), 1) + ' pts');
    const hip = (lado) => { const W = Object.assign({}, V, lado === 'l' ? {gl: V.gl + 1} : {gv: V.gv + 1}); if (V.min < 45) { W.hl = W.gl; W.hv = W.gv; } return pGolVivo(p, fav, '', W); };
    const porque = `<details class="om" open><summary>${Lg('¿Por qué esta estimación?', 'Why this estimate?')} <small style="font-weight:400;color:#9fb3d4">${Lg(`victoria de ${nomF}`, `${nomF} win`)}</small></summary><div>
      <ul class="res lv-p" style="margin:6px 0"><li>${Lg('Fortaleza previa (modelo prepartido)', 'Pre-match strength')}: <b>${P1(pre[fav])}</b>${p.m.mod === 'resp' ? ' · ' + Lg('cuotas previas sin margen (baja confianza)', 'pre-match odds') : ''}</li>
      <li>${Lg(`Paso del tiempo (${V.min}' jugados con 0-0)`, 'Time elapsed')}: <b>${pt(pre[fav], P00[fav])}</b></li>
      <li>${Lg(`Marcador ${V.gl}-${V.gv}`, `Score ${V.gl}-${V.gv}`)}: <b>${pt(P00[fav], PsR[fav])}</b></li>
      <li>${Lg(`Rojas ${V.rl || 0}-${V.rv || 0}`, `Reds ${V.rl || 0}-${V.rv || 0}`)}: <b>${pt(PsR[fav], act.p[fav])}</b></li>
      <li>${Lg('Estimación actual', 'Current estimate')}: <b style="color:#33EBFF">${P1(act.p[fav])}</b></li></ul>
      <p class="nota" style="margin:0">${Lg('La suma de los pasos da exactamente el cambio total (se calculan en ese orden con el mismo motor). Qué la podría cambiar ahora:', 'Steps add up exactly to the total change. What could change it now:')} ${Lg(`un gol de ${nl}`, `a ${nl} goal`)} → <b>${P1(hip('l'))}</b> · ${Lg(`un gol de ${nv}`, `a ${nv} goal`)} → <b>${P1(hip('v'))}</b>.</p>
      <p class="nota">${Lg('Información que el % todavía NO usa: xG, remates, posesión, sustituciones y lesiones en el partido (se muestran abajo, pero su peso no está validado con historia en vivo). Incertidumbre: el modelo previo tiene Brier 0,600 en 7.589 partidos; el modelo en vivo todavía no tiene calibración propia (se está registrando).', 'Not used yet: xG, shots, possession, subs.')}</p></div></details>`;
    /* qué puede pasar en lo que falta */
    const prox = proxGol(p, V), cc = (tipo, c) => pCCvivo(p, tipo, c, '', V);
    const fila = (t, ya, v, nota) => `<tr><td>${t}</td><td>${ya}</td><td><b>${typeof v === 'string' ? v : P1(v)}</b>${nota ? `<br><small>${nota}</small>` : ''}</td></tr>`;
    const resta = [0, 1, 2, 3].map((j) => pg(-1, `T:e:${G + j}`)), r4 = resta.every((z) => z != null) ? 1 - resta.reduce((a, b) => a + b, 0) : null;
    const mercados = `<div style="overflow-x:auto;contain:inline-size"><table class="t mini lv-t lv-2"><thead><tr><th>${Lg('Estimación', 'Estimate')}</th><th>${Lg('Ya ocurrió', 'Already happened')}</th><th>${Lg('Probabilidad AD', 'AD probability')}</th></tr></thead><tbody>
      ${fila(Lg(`${nl} no pierde`, `${nl} doesn't lose`), `${V.gl}-${V.gv}`, pg(3))}${fila(Lg(`${nv} no pierde`, `${nv} doesn't lose`), `${V.gl}-${V.gv}`, pg(5))}
      ${V.gl !== V.gv ? fila(Lg(`${V.gl > V.gv ? nl : nv} conserva la ventaja (gana)`, 'Leader holds'), `${V.gl}-${V.gv}`, pg(V.gl > V.gv ? 0 : 2)) + fila(Lg('Pierde la ventaja (empate o remontada)', 'Lead lost'), '', 1 - pg(V.gl > V.gv ? 0 : 2)) + fila(Lg(`Remontada de ${V.gl > V.gv ? nv : nl}`, 'Comeback'), '', pg(V.gl > V.gv ? 2 : 0)) : ''}
      ${prox ? fila(Lg('Próximo gol', 'Next goal'), '', `${esc(nl)} ${P1(prox.l)} · ${esc(nv)} ${P1(prox.v)} · ${Lg('nadie', 'none')} ${P1(prox.nadie)}`) : ''}
      ${fila(Lg('Al menos un gol más', 'At least one more goal'), `${G} ${Lg('goles', 'goals')}`, resta[0] == null ? null : 1 - resta[0])}
      ${fila(Lg('Goles que faltan', 'Remaining goals'), '', resta[0] == null ? 's/d' : `0: ${P1(resta[0])} · 1: ${P1(resta[1])} · 2: ${P1(resta[2])} · 3: ${P1(resta[3])} · 4+: ${P1(r4)}`)}
      ${fila(Lg(`Más de ${nf(G + 1.5, 1)} goles en total`, `Over ${G + 1.5} total goals`), `${G}`, pg(-1, `T:o:${G + 1.5}`))}
      ${fila(Lg(`${nl} marca otro`, `${nl} scores again`), `${V.gl}`, pg(-1, `L:o:${V.gl + 0.5}`))}${fila(Lg(`${nv} marca otro`, `${nv} scores again`), `${V.gv}`, pg(-1, `V:o:${V.gv + 0.5}`))}
      ${fila(Lg('Ambos marcan', 'Both teams score'), V.gl && V.gv ? '✓ ' + Lg('ya ocurrió', 'already happened') : '', V.gl && V.gv ? 1 : pg(-1, 'btts'))}
      ${num(V.co) ? fila(Lg('Al menos un córner más', 'At least one more corner'), `${V.co}`, cc('co', `o:${V.co + 0.5}`)) + fila(Lg(`Más de ${nf(V.co + 2.5, 1)} córners`, `Over ${V.co + 2.5} corners`), `${V.co}`, cc('co', `o:${V.co + 2.5}`)) : fila(Lg('Córners adicionales', 'More corners'), 's/d', 's/d')}
      ${num(V.am) ? fila(Lg('Al menos una amarilla más', 'At least one more yellow'), `${V.am}`, cc('am', `o:${V.am + 0.5}`)) : fila(Lg('Tarjetas adicionales', 'More cards'), 's/d', 's/d')}
      ${fila(Lg('Remates y remates al arco adicionales', 'More shots'), (() => { const a = SV(st, 'Total Shots'), b = SV(st, 'Shots on Goal'); return a ? `${a[0]}-${a[1]} (${b ? b[0] + '-' + b[1] : '—'})` : 's/d'; })(), Lg('pendiente', 'pending'), Lg('falta un modelo validado de remates en vivo', 'no validated live shots model yet'))}
      </tbody></table></div><p class="nota">${Lg('Córners y amarillas: modelo por equipo y liga validado fuera de muestra, recalculado con lo que va. Próximo gol: el mismo ritmo de goles del modelo, minuto a minuto.', 'Corners and cards: validated per-team model.')}</p>`;
    /* AD Match Momentum (estimación) */
    const F = fotoStats(p.id, V.min, st), xg = SV(st, 'expected_goals'), sh = SV(st, 'Total Shots'), sot = SV(st, 'Shots on Goal'), pos = SV(st, 'Ball Possession');
    const ven = [[Lg('Partido completo', 'Full match'), 0], [Lg('Últimos 20\'', 'Last 20\''), 20], [Lg('Últimos 15\'', 'Last 15\''), 15], [Lg('Últimos 10\'', 'Last 10\''), 10], [Lg('Últimos 5\'', 'Last 5\''), 5]].map(([t, w]) => [t, momentum(F, V.min, w)]);
    const barM = (m) => (!m || m.sh0 == null ? `<small>s/d</small>` : `<div class="e1-b" style="display:flex;height:12px"><i style="width:${Math.round(100 * m.sh0)}%;background:#22C55E;border-radius:99px 0 0 99px"></i><i style="flex:1;background:#3B9EFF;border-radius:0 99px 99px 0"></i></div><small>${nf(100 * m.sh0, 0)} % - ${nf(100 - 100 * m.sh0, 0)} % · ${esc(m.por)}</small>`);
    const momen = `<div class="cmp" style="grid-template-columns:auto 1fr;gap:8px 12px">${ven.map(([t, m]) => `<span class="lb" style="text-align:left">${t}</span><div>${barM(m)}</div>`).join('')}</div>
      <p class="nota">${Lg(`Estimación con xG, remates al arco o remates (en ese orden, lo que haya en la ventana). No es dominio territorial medido: la API no trae posiciones ni ataques peligrosos. Las ventanas usan el historial del servidor (una foto cada 2 a 4 minutos, desde el 8-dic 18:58 UTC) más las fotos de este dispositivo: ${F.length} fotos, ${F.filter((z) => z.srv).length} del servidor.`, 'Estimate from xG/shots. Not measured territorial dominance.')}</p>
      ${xg ? `<p class="nota">${Lg(`Producción ofensiva hasta ahora: xG ${nf(xg[0], 2)}-${nf(xg[1], 2)} · remates ${sh ? sh[0] + '-' + sh[1] : 's/d'} · al arco ${sot ? sot[0] + '-' + sot[1] : 's/d'} · posesión ${pos ? pos[0] + '-' + pos[1] + ' %' : 's/d'}. Goles ${V.gl}-${V.gv} contra xG: ${V.gl - xg[0] >= 0 ? '+' : ''}${nf(V.gl - xg[0], 2)} y ${V.gv - xg[1] >= 0 ? '+' : ''}${nf(V.gv - xg[1], 2)}. Un xG alto no garantiza más goles: el % de arriba no lo usa hasta validar su peso.`, '')}</p>` : ''}`;
    /* situaciones parecidas */
    const SM = similares(p, V), sim = !SM ? `<p class="nota">${Lg('Disponible desde el entretiempo: la base guarda el marcador al descanso, no el minuto de cada gol, y no se usa información posterior al momento analizado.', 'Available from half-time.')}</p>`
      : !SM.n ? `<p class="nota">${Lg('No hay partidos con el mismo marcador al entretiempo y fuerza parecida.', 'No similar matches.')}</p>`
      : `<div class="e1-k" style="grid-template-columns:repeat(4,1fr)"><div><small>${Lg('Casos parecidos', 'Similar cases')}</small><b>${SM.n}</b></div><div><small>${Lg(`Gana ${nl}`, `${nl} win`)}</small><b style="color:#4ade80">${nf(100 * SM.r[0] / SM.n, 0)} %</b></div><div><small>${Lg('Empate', 'Draw')}</small><b>${nf(100 * SM.r[1] / SM.n, 0)} %</b></div><div><small>${Lg(`Gana ${nv}`, `${nv} win`)}</small><b style="color:#60a5fa">${nf(100 * SM.r[2] / SM.n, 0)} %</b></div></div>
        <p class="nota">${Lg(`Mismo marcador al entretiempo (${V.hl}-${V.hv}) y % previo de local y visitante a ±${nf(100 * SM.tol, 0)} pts. Hubo más goles en el 2.º tiempo en el ${nf(100 * SM.mas / SM.n, 0)} %. Ejemplos: ${SM.ej.join(' · ')}. Límites: no compara xG ni remates (la base histórica no los tiene por partido) ni el minuto exacto.${SM.n < 30 ? ' Muestra chica: solo orientativa.' : ''}`, '')}</p>`;
    /* horas */
    const hora = (d) => (d ? new Date(d).toLocaleTimeString(en() ? 'en-GB' : 'es-AR', {hour: '2-digit', minute: '2-digit', second: '2-digit'}) : 's/d');
    const horas = `<p class="nota">${Lg('Dato del proveedor', 'Provider data')}: ${hora(vd.hora)} · ${Lg('recibido', 'received')}: ${hora(window.ADX.vivoAFHora && window.ADX.vivoAFHora())} · ${Lg('procesado', 'processed')}: ${hora(Date.now())}${vd.hora && Date.now() - vd.hora > 5 * 60000 && !/FT|AET|PEN/.test(vd.estado) ? ` · <b class="warn">${Lg('datos desactualizados (más de 5 minutos)', 'stale data (5+ min)')}</b>` : ''}</p>`;
    return `<section class="pan e1"><h2 style="margin:0 0 6px">${Lg('AD Live Intelligence', 'AD Live Intelligence')} <small>${Lg('motor dinámico · etapa 1', 'dynamic engine · stage 1')}</small></h2>${horas}
      <h3 style="margin:10px 0 6px;font-size:15px">${Lg('Previa, inicio y ahora', 'Pre-match, kick-off and now')}</h3>${tabla}${porque}</section>${/^#partido-\d+\/(probabilidades|estadisticas|corners|tarjetas|remates)/.test(location.hash) ? '' : builder(p, V, st)}<section class="pan e1">
      <h3 style="margin:14px 0 6px;font-size:15px">${Lg('Qué puede pasar en lo que falta', 'What can still happen')}</h3>${mercados}
      <h3 style="margin:14px 0 6px;font-size:15px">AD Match Momentum <small style="font-weight:400;color:#fbbf24">${Lg('estimación, no validada', 'estimate, not validated')}</small></h3>${momen}
      <h3 style="margin:14px 0 6px;font-size:15px">AD Historical Match Similarity</h3>${sim}</section>`;
  }
  function evol1x2(p) {
    p = (p && partido(p.id)) || p; if (!p || !p.m || p.m.p1 == null) return '';
    const R = momentos1x2(p); if (!R) return ''; const {M} = R; registra1x2(p, M);
    S.ui.ev1x2 = S.ui.ev1x2 || {}; let i = S.ui.ev1x2[p.id]; if (i == null || i >= M.length) i = M.length - 1;
    const x = M[i], nl = nomE(p.l), nv = nomE(p.v), sc = x.v ? `${x.v.gl} - ${x.v.gv}` : '—';
    const bar = (t, v, col) => `<div class="e1-f"><div class="e1-l"><span>${esc(t)}</span><b style="color:${col}">${P1(v)}</b></div><div class="e1-b"><i style="width:${v == null ? 0 : Math.round(100 * v)}%;background:${col}"></i></div></div>`;
    const P = x.p, fav = P ? P.indexOf(Math.max(P[0], P[2])) : -1, und = fav === 0 ? 2 : 0;
    estilosLive(); return `
    <section class="pan e1"><div class="e1-h"><h2 style="margin:0">${Lg('Probabilidad 1X2 en vivo', 'Live 1X2 probability')} <small>AD Live</small></h2><small>${x.v ? `${Lg('Minuto', 'Minute')} ${x.v.min}'` : Lg('antes del partido', 'before kick-off')}</small></div>${tagResp(p)}
      <div class="e1-sc"><span>${esc(nl)}</span><div><b>${sc}</b><br><small>${x.pre ? Lg('Previa', 'Pre-match') : Lg('Marcador', 'Score')}</small></div><span>${esc(nv)}</span></div>
      <div class="e1-t" role="group">${M.map((z, j) => `<button type="button" data-ev1x2="${p.id}|${j}" aria-pressed="${j === i}">${esc(z.t)}</button>`).join('')}</div>
      ${P ? bar(Lg(`Victoria ${nl}`, `${nl} win`), P[0], '#22C55E') + bar(Lg('Empate', 'Draw'), P[1], '#94A3B8') + bar(Lg(`Victoria ${nv}`, `${nv} win`), P[2], '#3B9EFF')
        + (() => { /* FAVIO 8-dic: elegir 1, X, 2 y doble oportunidad desde acá mismo, con su % en vivo */
          const act = M[M.length - 1], V0 = act && act.v ? act.v : {min: 0, gl: 0, gv: 0, hl: 0, hv: 0, rl: 0, rv: 0}, L0 = lee(), xj = L0.find((z) => String(z.id) === String(p.id));
          const ops = [[0, '1', nl], [1, 'X', Lg('Empate', 'Draw')], [2, '2', nv], [3, '1X', Lg(`${nl} o empate`, `${nl} or draw`)], [5, 'X2', Lg(`${nv} o empate`, `${nv} or draw`)], [4, '12', Lg('Gana cualquiera', 'Either wins')]];
          return `<div class="e1-pk" role="group" aria-label="${Lg('Sumar a Mi análisis', 'Add to My analysis')}"><small>${Lg('Tocá para sumar a tu boleta', 'Tap to add to your slip')}${act && act.v ? ` · ${Lg('% con el', '% at')} ${act.v.min}' (${act.v.gl}-${act.v.gv})` : ''}</small><div>${ops.map(([k, c, t]) => { const v = pGolVivo(p, k, '', V0), on = !!xj && xj.k === k; return `<button type="button" class="e1-pb${on ? ' on' : ''}" data-mkadd="${p.id}|k|${k}" aria-pressed="${on}" title="${esc(t)}"><b>${c}</b><span>${P1(v)}</span><small>${esc(t)}</small><i>${on ? '✓' : '+'}</i></button>`; }).join('')}</div></div>`; })()
        + `<div class="e1-k"><div><small>${esc(und === 0 ? nl : nv)} ${Lg('empata o gana', 'draws or wins')}</small><b>${P1(P[1] + P[und])}</b></div><div><small>${Lg('Favorito', 'Favourite')} ${x.pre ? Lg('previo', 'pre-match') : Lg('en ese momento', 'at that moment')}</small><b>${esc(fav === 0 ? nl : nv)}</b></div></div>` : `<div class="vacio">${Lg('s/d: falta el marcador del entretiempo para ese momento.', 'n/a: half-time score missing.')}</div>`}
      ${(() => { const pre = M[0], act = M[M.length - 1]; if (!pre.p || !act.p) return '';
        const fp = pre.p[0] >= pre.p[2] ? 0 : 2, fa = act.p[0] >= act.p[2] ? 0 : 2, nom2 = (k) => (k === 0 ? nl : nv);
        const ant = i > 0 ? M[i - 1] : null, qc = ant && ant.p && P ? (() => { const h0 = x.hito, d = (k) => (P[k] - ant.p[k]) * 100, fx = (k) => `${d(k) >= 0 ? Lg('subió', 'rose') : Lg('bajó', 'fell')} de ${P1(ant.p[k])} a ${P1(P[k])}`;
          const que = h0 ? (h0.tipo === 'roja' ? Lg(`Roja para ${h0.lado === 'l' ? nl : nv} (${x.v.gl}-${x.v.gv}).`, `Red card.`) : Lg(`Gol de ${h0.lado === 'l' ? nl : nv} (${x.v.gl}-${x.v.gv}).`, `Goal (${x.v.gl}-${x.v.gv}).`)) : Lg(`Pasó el tiempo: del ${ant.pre ? 'inicio' : ant.v.min + "'"} al ${x.v ? x.v.min + "'" : '—'} con ${x.v ? x.v.gl + '-' + x.v.gv : '—'}.`, 'Time passed.');
          return `<div class="alerta info" style="margin-top:10px"><b>${Lg(`¿Qué cambió ${x.v ? 'a los ' + x.v.min + "'" : ''}?`, 'What changed?')}</b> ${esc(que)} ${Lg(`La victoria de ${nl} ${fx(0)}, el empate ${fx(1)} y la victoria de ${nv} ${fx(2)}.`, '')}</div>`; })() : '';
        const cv = act.v, dif = cv ? cv.gl - cv.gv : 0, pierde = dif > 0 ? 2 : dif < 0 ? 0 : -1;
        const comeback = pierde < 0 ? `<p class="nota">${Lg('Partido igualado: no hay remontada que medir ahora.', 'Level game: no comeback to measure.')}</p>` : `<div class="e1-k" style="grid-template-columns:repeat(3,1fr)"><div><small>${esc(nom2(pierde))} ${Lg('empata', 'draws')}</small><b>${P1(act.p[1])}</b></div><div><small>${esc(nom2(pierde))} ${Lg('remonta y gana', 'comes back and wins')}</small><b>${P1(act.p[pierde])}</b></div><div><small>${esc(nom2(2 - pierde))} ${Lg('conserva la ventaja', 'holds the lead')}</small><b style="color:#4ade80">${P1(act.p[2 - pierde])}</b></div></div>`;
        return `<div class="e1-k"><div><small>${Lg('Favorito previo', 'Pre-match favourite')}</small><b>${esc(nom2(fp))} <small style="display:inline;font-size:14px">${P1(pre.p[fp])}</small></b></div><div><small>${Lg('Favorito actual', 'Current favourite')}${cv ? ` (${cv.min}')` : ''}</small><b style="color:#33EBFF">${esc(nom2(fa))} <small style="display:inline;font-size:14px">${P1(act.p[fa])}</small></b></div></div>${qc}
          <h3 style="margin:14px 0 6px;font-size:15px">${Lg('Evolución de probabilidades', 'Probability evolution')}</h3><div style="overflow-x:auto"><table class="t mini"><thead><tr><th>${Lg('Momento', 'Moment')}</th><th>${esc(nl)}</th><th>${Lg('Empate', 'Draw')}</th><th>${esc(nv)}</th></tr></thead><tbody>${M.map((z, j) => `<tr${j === i ? ' style="background:#0B3A5E"' : ''}><td>${esc(z.t)}${z.v ? ` (${z.v.gl}-${z.v.gv})` : ' (0-0)'}</td><td style="color:#4ade80">${z.p ? P1(z.p[0]) : 's/d'}</td><td>${z.p ? P1(z.p[1]) : 's/d'}</td><td style="color:#60a5fa">${z.p ? P1(z.p[2]) : 's/d'}</td></tr>`).join('')}</tbody></table></div>
          <div style="margin-top:10px">${graficoEvol(M, nl, nv)}</div>
          <h3 style="margin:14px 0 6px;font-size:15px">Comeback Intelligence <small style="font-weight:400;color:#9fb3d4">${Lg('ahora, según AD Live', 'now, per AD Live')}</small></h3>${comeback}
          <p class="nota">${Lg('Para comparar con lo que pasó en partidos parecidos de nuestra base, mirá los escenarios adversos del', 'Compare with similar matches in the')} <a href="#lab">Research Lab</a>.</p>`; })()}
      <p class="nota">${Lg('Tocá Previa, el minuto de cada gol o Actual para ver cómo cambió. Se recalcula con el marcador, el minuto y las rojas (AD Live: goles que faltan con el ritmo del modelo previo). La previa y cada momento quedan registrados para calibrar. Estimación, no garantía.', 'Tap each moment to see how it changed. Estimate, not a guarantee.')}</p></section>${panelLive(p, R)}`;
  }
  AD.jugada.evol1x2 = evol1x2;
  /* Para la ficha del partido (pestañas Goles, Córners, Tarjetas, Remates): el constructor en vivo de esa pestaña.
     Funciona también sin modelo propio (respaldo con cuotas previas, baja confianza). Solo con el partido empezado. */
  AD.jugada.builderFicha = (id0, tab) => {
    const p = partido(id0); if (!p || !p.m || p.m.p1 == null || !empezo(p)) return '';
    const R = momentos1x2(p); if (!R) return ''; const act = R.M[R.M.length - 1]; if (!act.v) return '';
    const {V, st} = vYst(p, act.v); estilosLive(); return builder(p, V, st, tab);
  };
  AD.jugada.conRespaldo = (p) => (p ? respaldo(p) : p);
  try { estilosLive(); } catch (e) { /* estilos al primer uso */ }
  AD.jugada.esRespaldo = esResp;
  AD.jugada._test = {distCC, unoConModelo: () => (S.P || []).find((q) => q.m && q.m.p1 != null && esper(q) && PCC()),
    pC: (p, campo, cod, V) => pZ(p, arma([{campo, cod}]), V),
    pJ: (p, o, V) => { const I = []; for (const [c, v] of Object.entries(o)) for (const cod of v.split('&')) I.push({campo: c, cod}); return pZ(p, arma(I), V); }};


  /* =====================================================================================================
     MI BOLETA AD (#boleta) y AD DATABANK & PROBABILITY RESEARCH LAB (#lab) · bocetos de FAVIO 8-dic 15:27 ART
     Piso visual = bocetos (sus números son ilustrativos). Todo lo que se muestra acá sale de nuestra base y del vivo real.
     ===================================================================================================== */
  const CSS_PAG = `
.bx{--c1:#33EBFF;--ok:#22C55E;--ko:#EF4444;--am:#F59E0B;--az:#3B9EFF;max-width:1500px;margin:0 auto}
.bx-h{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:6px 0 14px}
.bx-h h1{margin:0;font:800 clamp(24px,3.4vw,36px)/1.1 Montserrat,Inter,sans-serif;display:flex;gap:10px;align-items:center}
.bx-h h1 i{font-style:normal;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(135deg,#0B3A5E,#0a1f3a);box-shadow:0 0 22px -6px #00E5FF;border:1px solid #33EBFF66;font-size:22px}
.bx-h p{margin:4px 0 0;color:#9fb3d4}
.bx-g{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:16px;align-items:start}
@media(max-width:1100px){.bx-g{grid-template-columns:minmax(0,1fr)}}
.bx-c{position:relative;border:1px solid #1f3b63;border-radius:18px;padding:14px;background:linear-gradient(180deg,#0f1d36ee,#0a1426ee);box-shadow:0 0 0 1px #00E5FF14,0 18px 40px -24px #00E5FF66;margin-bottom:14px;overflow:hidden}
.bx-c::before{content:'';position:absolute;inset:0 0 auto 0;height:2px;background:linear-gradient(90deg,transparent,#33EBFF,transparent);opacity:.7}
.bx-ct{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}
.bx-ct h2{margin:0;font:800 18px Montserrat,Inter,sans-serif;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.bx-ct h2 small{font:500 13px Inter;color:#9fb3d4}
.bx-live{display:inline-flex;gap:6px;align-items:center;font:700 12.5px Inter;padding:4px 10px;border-radius:99px;border:1px solid #22C55E66;background:#22C55E1a;color:#86efac}.bx-live i{width:8px;height:8px;border-radius:50%;background:#22C55E;box-shadow:0 0 8px #22C55E}
.bx-live.pre{border-color:#33EBFF55;background:#33EBFF14;color:#a5f3fc}.bx-live.pre i{background:#33EBFF;box-shadow:none}.bx-live.fin{border-color:#94A3B866;background:#94A3B81a;color:#cbd5e1}.bx-live.fin i{background:#94A3B8;box-shadow:none}
.bx-sc{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px;margin:10px 0}
@media(max-width:700px){.bx-sc{grid-template-columns:minmax(0,1fr)}}
.bx-m{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;border:1px solid #1f3b63;border-radius:14px;padding:10px;background:#0b1730}
.bx-m .t{display:flex;align-items:center;gap:8px;font:700 15px Inter;min-width:0}.bx-m .t.r{justify-content:flex-end;text-align:right}.bx-m .t span{overflow:hidden;text-overflow:ellipsis}
.bx-m .t .bj-cr{width:34px;height:34px;object-fit:contain;flex:none}
.bx-m b{font:800 28px Montserrat,Inter,sans-serif;white-space:nowrap;text-align:center}.bx-m b small{display:block;font:500 11px Inter;color:#9fb3d4}
.bx-st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;border:1px solid #1f3b63;border-radius:14px;padding:8px;background:#0b1730;font-size:12.5px}
.bx-st div{display:flex;flex-direction:column;gap:2px;align-items:center;text-align:center}.bx-st b{font:800 18px Inter}.bx-st small{color:#9fb3d4}
.bx-t{width:100%;border-collapse:separate;border-spacing:0 6px;font-size:14px}
.bx-t th{font:600 12px Inter;color:#9fb3d4;text-align:left;padding:0 8px}
.bx-t td{background:#0b1730;padding:8px;vertical-align:middle}.bx-t td:first-child{border-radius:10px 0 0 10px}.bx-t td:last-child{border-radius:0 10px 10px 0;text-align:right;white-space:nowrap}
.bx-t .pp{font:800 20px Inter;white-space:nowrap}.bx-t .pp small{display:block;font:500 11px Inter;color:#9fb3d4}
.bx-t button{min-width:40px;min-height:40px;border-radius:9px;border:1px solid #2a3d5c;background:#0f1c33;color:#cfe;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.bx-t button[aria-pressed=true]{background:#00e5ff22;border-color:#00e5ff88;color:#00e5ff}
.bx-t tr.off td{opacity:.5}
.bx-chip{display:inline-block;font:700 11.5px Inter;padding:3px 9px;border-radius:99px;border:1px solid;white-space:nowrap}
.bx-chip.ok{color:#86efac;border-color:#22C55E88;background:#22C55E1a}.bx-chip.prov{color:#bbf7d0;border-color:#22C55E55;background:#22C55E10}.bx-chip.des{color:#fde68a;border-color:#F59E0B88;background:#F59E0B1a}.bx-chip.pen{color:#a5f3fc;border-color:#33EBFF66;background:#33EBFF12}.bx-chip.ko{color:#fca5a5;border-color:#EF444488;background:#EF44441a}.bx-chip.sd{color:#cbd5e1;border-color:#94A3B866;background:#94A3B812}
.bx-pr{font-size:12.5px;color:#cfe0f5}.bx-pr .br{height:7px;border-radius:99px;background:#1E293B;overflow:hidden;margin-top:5px}.bx-pr .br i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#22C55E,#86efac)}
.bx-pr .br i.ko{background:linear-gradient(90deg,#EF4444,#fca5a5)}
@media(max-width:760px){.bx-t thead{display:none}.bx-t tr{display:grid;grid-template-columns:44px minmax(0,1fr) auto;background:#0b1730;border-radius:12px;margin-bottom:6px;padding:6px}.bx-t td{background:none;padding:4px}.bx-t td.cd{grid-column:2/4}.bx-t td.pp{grid-column:2/3}.bx-t td.es{grid-column:3/4;text-align:right}.bx-t td.pg{grid-column:1/4}.bx-t td:last-child{grid-column:1/4;text-align:right}}
.bx-s{position:sticky;top:80px}
.bx-r{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid #16263f;font-size:14px}.bx-r>i{font-style:normal;width:28px;text-align:center;color:#33EBFF}.bx-r small{display:block;color:#9fb3d4;font-size:11.5px}
.bx-r b{font:800 17px Inter}.bx-r b.big{font-size:22px;padding:4px 10px;border-radius:10px}.bx-r b.ok{color:#4ade80;border:1px solid #22C55E88;background:#22C55E14}.bx-r b.ko{color:#f87171;border:1px solid #EF444488;background:#EF444414}
.bx-bar{display:flex;height:34px;border-radius:99px;overflow:hidden;margin:12px 0 6px;font:800 14px Inter}.bx-bar span{display:grid;place-items:center;color:#fff;min-width:3.5em}.bx-bar .a{background:linear-gradient(90deg,#16a34a,#22C55E)}.bx-bar .b{background:linear-gradient(90deg,#dc2626,#EF4444);flex:1}
.bx-ley{font-size:12.5px;color:#cfe0f5}.bx-ley div{display:flex;gap:8px;align-items:center;margin:4px 0}.bx-ley i{width:10px;height:10px;border-radius:50%}
.bx-acc{display:flex;gap:8px;flex-wrap:wrap}
.bx-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px;margin-bottom:14px}
.bx-k .bx-c{margin:0;padding:14px 16px}.bx-k small{display:block;color:#9fb3d4;font-size:12.5px}.bx-k b{display:block;font:800 30px Montserrat,Inter,sans-serif;margin:4px 0;color:#e9f6ff}.bx-k span{font-size:12.5px;color:#9fb3d4}
.bx-g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:14px}@media(max-width:1000px){.bx-g2{grid-template-columns:minmax(0,1fr)}}
.bx-sv svg{width:100%;height:auto;display:block}
.bx-f{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-bottom:14px}.bx-f label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:#9fb3d4}.bx-f select{min-height:42px;background:#0b1730;color:#fff;border:1px solid #2a3d5c;border-radius:10px;padding:6px 10px;font:600 14px Inter}
.bx-esc{width:100%;border-collapse:collapse;font-size:14px}.bx-esc th{font:600 12px Inter;color:#9fb3d4;text-align:right;padding:8px;border-bottom:1px solid #2a3d5c}.bx-esc td{text-align:right;padding:10px 8px;border-bottom:1px solid #16263f}.bx-esc th:first-child,.bx-esc td:first-child{text-align:left}
.bx-conf{display:inline-flex;gap:2px;vertical-align:middle;margin-right:6px}.bx-conf i{width:10px;height:10px;border-radius:2px;background:#334155}.bx-conf i.on{background:#22C55E}
`;
  const estilosPag = () => { if (!document.getElementById('cssPag')) { const st = document.createElement('style'); st.id = 'cssPag'; st.textContent = CSS_PAG; document.head.appendChild(st); } };
  /* lo que va de cada condición, como número y meta (para la barra) */
  function medida(q, x) {
    const v = x.vivo; if (!v || !num(v.min)) return null;
    const g0 = Number(v.gl) || 0, g1 = Number(v.gv) || 0, ht = num(v.hl);
    let val = null, t = null, n = null;
    if (q.campo === 'g') { const c = normG(q.cod); if (c === 'btts') return {val: (g0 > 0) + (g1 > 0), meta: 2, t: 'o', n: 1.5}; if (c === 'nbtts') return null; const z = c.split(':'); t = z[1]; n = Number(z[2]); const am = z[0];
      val = am === 'T' ? g0 + g1 : am === 'L' ? g0 : am === 'V' ? g1 : am === 'H1' ? (ht ? Number(v.hl) + Number(v.hv) : v.min <= 45 ? g0 + g1 : null) : (ht ? g0 + g1 - Number(v.hl) - Number(v.hv) : v.min <= 45 ? 0 : null); }
    else if (q.campo === 'co' || q.campo === 'am' || q.campo === 'c1' || q.campo === 'c2') { const z = String(q.cod).split(':'); t = z[0]; n = Number(z[1]);
      val = q.campo === 'co' ? (num(v.co) ? Number(v.co) : null) : q.campo === 'am' ? (num(v.am) ? Number(v.am) : null) : q.campo === 'c1' ? (num(v.co1) ? Number(v.co1) : v.min <= 45 && num(v.co) ? Number(v.co) : null) : (num(v.co) && num(v.co1) && v.min > 45 ? Number(v.co) - Number(v.co1) : v.min <= 45 ? 0 : null); }
    else if (/^(cl|cv|yl|yv|sl|sv|tl|tv)$/.test(q.campo)) { const z = String(q.cod).split(':'); t = z[0]; n = Number(z[1]); const w = {cl: v.coL, cv: v.coV, yl: v.amL, yv: v.amV, sl: v.shL, sv: v.shV, tl: v.otL, tv: v.otV}[q.campo]; val = num(w) ? Number(w) : null; }
    if (val == null || !t) return null;
    return {val, t, n, meta: t === 'o' ? Math.floor(n) + 1 : t === 'u' ? Math.ceil(n) : n};   /* 'a' y 'e': la meta es n */
  }
  function seCumpleAhora(q, x) {
    const v = x.vivo; if (!v) return null; const g0 = Number(v.gl) || 0, g1 = Number(v.gv) || 0;
    if (q.campo === 'k') { const r = g0 > g1 ? 0 : g0 === g1 ? 1 : 2; return RS(Number(q.cod)).includes(r); }
    if (q.campo === 'g') { const ht = num(v.hl); if (usaTiempos(normG(q.cod)) && !ht && v.min > 45) return null; const h1 = ht ? Number(v.hl) : (v.min <= 45 ? g0 : 0), a1 = ht ? Number(v.hv) : (v.min <= 45 ? g1 : 0); return okG(q.cod, {h1, a1, h2: g0 - h1, a2: g1 - a1}); }
    const m = medida(q, x); if (!m) return null; return okCC(q.cod, m.val);
  }
  function estadoCond(q, x, pv) {
    const p = partido(x.id), v = x.vivo;
    if (!v || !num(v.min)) return p && empezo(p) ? ['sd', Lg('Sin información suficiente', 'Not enough information')] : ['pen', Lg('Pendiente', 'Pending')];
    if (v.estado === 'FINISHED' && v.auto && Date.now() - new Date(v.auto).getTime() < 3 * 60000) { const ok = seCumpleAhora(q, x); if (ok != null) return ['prov', ok ? Lg('Final provisional: se cumple (se confirma en 3 min por si el proveedor corrige)', 'Provisional: met') : Lg('Final provisional: no se cumple (se confirma en 3 min)', 'Provisional: not met')]; }   /* correcciones de VAR o del proveedor después del final */
    if (v.estado === 'FINISHED') { const ok = seCumpleAhora(q, x); return ok == null ? ['sd', Lg('Sin información suficiente', 'Not enough information')] : ok ? ['ok', Lg('Cumplida', 'Won')] : ['ko', Lg('No cumplida', 'Lost')]; }
    if (v.auto && Date.now() - new Date(v.auto).getTime() > 6 * 60000) return ['sd', Lg('Datos desactualizados', 'Stale data')];
    if (pv != null && pv >= 0.9995) return ['prov', Lg('Umbral alcanzado (se confirma al final)', 'Threshold reached (confirmed at full time)')];
    if (pv != null && pv <= 0.0005) return ['ko', Lg('Ya no se cumple', 'Lost')];
    const ok = seCumpleAhora(q, x); if (ok == null) return ['sd', Lg('Sin información suficiente', 'Not enough information')];
    return ok ? ['prov', Lg('Cumplida provisionalmente', 'Provisionally won')] : ['des', Lg('En desarrollo', 'In progress')];
  }
  const ICO = {k: '🏆', g: '⚽', co: '⚑', c1: '⚑', c2: '⚑', am: '▮'};
  const crestG = (id) => { const e = id != null && S.E && S.E[id]; return e && e.e ? `<img class="bj-cr" src="${esc(e.e)}" alt="" loading="lazy">` : '<span class="bj-cr"></span>'; };
  function tarjetaBoleta(x, i) {
    const p = partido(x.id), I = items(x), nm = eq(x.t), v = x.vivo, ev = enVivo(x), cm = conModelo(x);
    const est = !v || !num(v.min) ? (p && empezo(p) ? ['', Lg('Empezó · sin datos en vivo', 'Started · no live data')] : ['pre', p ? fh(p.f) : '']) : v.estado === 'FINISHED' ? ['fin', Lg('Terminado', 'Full time')] : ['', `${Lg('En vivo', 'Live')} · ${v.estado === 'PAUSED' ? Lg('entretiempo', 'HT') : v.min + "'"}`];
    const sc = v && num(v.min) ? `${v.gl} - ${v.gv}` : 'vs';
    const st = v && num(v.min) ? `<div class="bx-st"><div><small>${Lg('Goles', 'Goals')}</small><b>${Number(v.gl) + Number(v.gv)}</b><small>${v.gl}-${v.gv}</small></div><div><small>${Lg('Córners', 'Corners')}</small><b>${num(v.co) ? v.co : 's/d'}</b><small>${num(v.coL) ? `${v.coL}-${v.coV}` : ''}</small></div><div><small>${Lg('Amarillas', 'Yellows')}</small><b>${num(v.am) ? v.am : 's/d'}</b><small>${num(v.amL) ? `${v.amL}-${v.amV}` : ''}${v.rl || v.rv ? ` · ${Lg('rojas', 'reds')} ${v.rl}-${v.rv}` : ''}</small></div></div>`
      : `<div class="bx-st"><div><small>${Lg('Conjunta AD', 'AD joint')}</small><b>${cm ? P1(x.p) : 's/d'}</b><small>${cm ? CT(x.p) : ''}</small></div><div><small>${Lg('Condiciones', 'Conditions')}</small><b>${I.filter((q) => q.on).length}</b><small></small></div><div><small>${Lg('Cuota casa', 'Book odds')}</small><b>${casaB(x) ? nf(casaB(x).c, 2) : '—'}</b><small></small></div></div>`;
    const filas = I.map((q) => { const arg = `${i}|${q.campo}|${q.cod}`, v0 = cm && p ? pI(p, [q]) : null, pv = cm && p && ev ? pIV(p, [q], x.vivo) : v0, [ec, et] = estadoCond(q, x, ev ? pv : null), m = medida(q, x), vv = ev ? vaVa(q, x) : '';
      const fr = m ? Math.max(0, Math.min(1, m.meta ? m.val / m.meta : 0)) : null, mal = m && m.t === 'u' && m.val > m.n;
      return `<tr class="${q.on ? '' : 'off'}"><td><button type="button" data-bjon="${esc(arg)}" aria-pressed="${q.on}" aria-label="${q.on ? Lg('Desactivar', 'Turn off') : Lg('Activar', 'Turn on')}">${q.on ? CHECK : ''}</button></td>
        <td class="cd"><b>${ICO[q.campo] || '•'} ${esc(txtI(q, x))}</b></td>
        <td class="pp" style="color:${pv == null ? '#94a3b8' : pv >= 0.5 ? '#4ade80' : pv >= 0.25 ? '#fbbf24' : '#f87171'}">${P1(pv)}${ev ? `<small>${Lg('previo', 'pre-match')} ${P1(v0)}</small>` : `<small>${CT(pv)}</small>`}</td>
        <td class="es"><span class="bx-chip ${ec}">${et}</span></td>
        <td class="pg"><div class="bx-pr">${vv || (v && num(v.min) ? '' : Lg('Empieza a medirse con el partido', 'Measured once the match starts'))}${fr != null ? `<div class="br"><i class="${mal ? 'ko' : ''}" style="width:${Math.round(100 * (mal ? 1 : fr))}%"></i></div>` : ''}</div></td>
        <td><button type="button" data-bjq="${esc(arg)}" aria-label="${Lg('Quitar', 'Remove')}">${TACHO}</button></td></tr>`; }).join('');
    return `<section class="bx-c"><div class="bx-ct"><h2>⚽ ${i + 1}. ${esc(nm[0] || '')} <small>vs</small> ${esc(nm[1] || '')} <small>${p ? esc(compN(p.c)) : ''}</small></h2><span class="bx-live ${est[0]}"><i></i>${esc(est[1])}</span></div>${tagResp(p)}
      <div class="bx-sc"><div class="bx-m"><div class="t">${crestG(x.l)}<span>${esc(nm[0] || '')}</span></div><b>${sc}${ev ? `<small>${Lg('fuente', 'source')}: ${esc(v.fuente || '—')}</small>` : ''}</b><div class="t r"><span>${esc(nm[1] || '')}</span>${crestG(x.v)}</div></div>${st}</div>
      <div style="overflow-x:auto;contain:inline-size"><table class="bx-t"><thead><tr><th></th><th>${Lg('Condición seleccionada', 'Selected condition')}</th><th>${Lg('Probabilidad AD', 'AD probability')}</th><th>${Lg('Estado', 'Status')}</th><th>${Lg('Progreso / detalle', 'Progress / detail')}</th><th></th></tr></thead><tbody>${filas}</tbody></table></div>
      <div class="bjh-pie" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:13.5px;margin-top:4px"><span>${Lg('Conjunta del partido', 'Match joint')}${ev ? ' ' + Lg('en vivo', 'live') : ''}: <b style="color:#33EBFF">${cm ? P1(pe(x)) : 's/d'}</b>${ev ? ` <small>(${Lg('previo', 'pre-match')} ${P1(x.p)})</small>` : ''}</span>${p && empezo(p) ? `<a class="lnk" href="#partido-${p.id}">${Lg('Ver evolución del partido', 'See match evolution')} →</a>` : ''}</div></section>`;
  }
  function resumenBoleta(L, A, T) {
    const nC = A.reduce((s0, x) => s0 + items(x).filter((q) => q.on).length, 0), T0 = A.reduce((s0, x) => s0 * (x.p ?? 1), 1);
    const cf = A.map((x) => confiab(partido(x.id)).n), niv = cf.includes('baja') ? 'baja' : cf.includes('media') ? 'media' : 'alta';
    const hayCC = A.some((x) => x.co || x.c1 || x.c2 || x.am || x.cl || x.cv || x.yl || x.yv || x.sl || x.sv || x.tl || x.tv), vivoSin = A.some((x) => { const p = partido(x.id); return p && empezo(p) && !(x.vivo && num(x.vivo.min)); });
    const cal = vivoSin ? Lg('media (falta el vivo de algún partido)', 'medium') : hayCC ? Lg('media (córners y tarjetas: modelo por liga/equipo)', 'medium') : Lg('alta', 'high');
    const fila = (ic, t, sub, val, cl) => `<div class="bx-r"><i>${ic}</i><div>${t}${sub ? `<small>${sub}</small>` : ''}</div><b class="${cl || ''}">${val}</b></div>`;
    const a = A.length ? Math.round(1000 * T) / 10 : 0;
    return `<section class="bx-c bx-s"><div class="bx-ct"><h2>📊 ${Lg('Resumen de mi boleta', 'Slip summary')}</h2></div>
      ${fila('⚽', Lg('Partidos', 'Matches'), '', A.length)}${fila('☰', Lg('Condiciones', 'Conditions'), '', nC)}
      ${fila('◎', Lg('Probabilidad conjunta de cumplimiento', 'Joint probability'), CT(T) + ' ' + Lg('cuota teórica', 'fair odds') + ' · ' + CE(T, QL()), P1(A.length ? T : null), 'big ok')}
      ${fila('⚠', Lg('Probabilidad de incumplimiento', 'Failure probability'), Lg('al menos una condición no se cumple', 'at least one fails'), P1(A.length ? 1 - T : null), 'big ko')}
      ${fila('↗', Lg('Probabilidad original', 'Original probability'), Lg('al armar la boleta (previa)', 'when built (pre-match)'), P1(A.length ? T0 : null))}
      ${fila('⟳', Lg('Probabilidad actual', 'Current probability'), Lg('con el estado en vivo', 'with live state'), P1(A.length ? T : null))}
      ${fila('🛡', Lg('Nivel de confianza', 'Confidence'), A.length ? esc([...new Set(A.map((x) => confiab(partido(x.id))).filter((c) => c.n !== 'alta').flatMap((c) => c.t.split(' · ')))].slice(0, 3).join(' · ')) : '', {alta: Lg('Alta', 'High'), media: Lg('Media', 'Medium'), baja: Lg('Baja', 'Low')}[niv], niv === 'alta' ? 'ok' : niv === 'baja' ? 'ko' : '')}
      ${fila('🗄', Lg('Calidad de datos', 'Data quality'), cal, '', '')}
      <div class="bx-bar"><span class="a" style="width:${Math.max(a, 0)}%">${nf(a, 1)}%</span><span class="b">${nf(100 - a, 1)}%</span></div>
      <div class="bx-ley"><div><i style="background:#22C55E"></i>${Lg('Cumplimiento total (se cumplen todas)', 'All conditions met')}</div><div><i style="background:#EF4444"></i>${Lg('Incumplimiento (falla al menos una)', 'At least one fails')}</div></div>
      <p class="nota">${Lg('Datos en vivo', 'Live data')}: ${afHora ? Lg('actualizados a las', 'updated at') + ' ' + afHora.toLocaleTimeString(en() ? 'en-GB' : 'es-AR', {hour: '2-digit', minute: '2-digit', second: '2-digit'}) + ' (API-Football, cada 1 min)' : Lg('se leen cada minuto mientras haya partidos en juego', 'read every minute while matches are live')}.</p>
      <div class="alerta info" style="font-size:12.5px"><b>${Lg('Estimaciones, no predicciones seguras.', 'Estimates, not certain predictions.')}</b> ${Lg('Salen de modelos estadísticos validados con partidos anteriores, del vivo y de la historia. Cambian con el partido. No es una recomendación ni una casa de apuestas.', 'From validated statistical models, live data and history. Not a recommendation nor a bookmaker.')}</div>
      ${constructor(A)}</section>`;
  }
  V.boleta = () => {
    estilosPag(); const L = recalc(lee()), A = activos(L), T = total(A);
    const cab = `<div class="bx-h"><div><h1><i>📋</i>${Lg('Mi Boleta AD', 'My AD Slip')}</h1><p>${Lg('Constructor de escenarios probabilísticos · análisis en vivo', 'Probabilistic scenario builder · live analysis')}</p></div><div class="bx-acc"><a class="btn" href="#jugada">+ ${Lg('Agregar partido', 'Add match')}</a><button type="button" class="btn" data-bjsave="1">${Lg('Guardar', 'Save')}</button><button type="button" class="btn" data-bjvac="1">${Lg('Limpiar boleta', 'Clear slip')}</button><a class="btn" href="#lab">${Lg('Research Lab', 'Research Lab')} →</a></div></div>`;
    if (!L.length) return `<div class="bx">${cab}<section class="bx-c"><p>${Lg('Tu boleta está vacía. Elegí condiciones en un partido (pestaña Goles, Probabilidades o el Simulador) y aparecen acá.', 'Your slip is empty.')}</p><div class="fila-btn"><a class="btn pri" href="#partidos">${Lg('Ir a Partidos', 'Go to Matches')}</a>${btnEj()}</div></section></div>`;
    const SM = sinModelo(L);
    return `<div class="bx">${cab}<div class="bx-g"><div>${L.map((x, i) => items(x).length ? tarjetaBoleta(x, i) : '').join('')}${SM.length ? `<p class="ma-aviso no">${Lg('Sin datos del modelo', 'No model data')}: ${SM.map((x) => esc(x.t)).join(', ')}.</p>` : ''}</div>${resumenBoleta(L, A, T)}</div></div>`;
  };
  /* ---------- Research Lab: validación con nuestra base (partidos ya jugados, % calculado antes de cada partido) ---------- */
  const wilson = (k, n) => { if (!n) return [0, 0]; const z = 1.96, ph = k / n, d = 1 + z * z / n, c = (ph + z * z / (2 * n)) / d, h = (z * Math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n))) / d; return [Math.max(0, c - h), Math.min(1, c + h)]; };
  function labDatos(comp) {
    const F = (S.P || []).filter((q) => q.st === 'FINISHED' && q.gl != null && q.gv != null && (!comp || q.c === comp));
    const M = F.filter((q) => q.m && q.m.p1 != null);
    let br = 0, ll = 0, br2 = 0; const bins = Array.from({length: 10}, () => ({n: 0, p: 0, o: 0})), per = [];
    for (const q of M) { const y = q.gl > q.gv ? 0 : q.gl === q.gv ? 1 : 2, P = [q.m.p1, q.m.px, q.m.p2], b = P.reduce((s0, v, i) => s0 + (v - (i === y ? 1 : 0)) ** 2, 0);
      br += b; br2 += b * b; ll += -Math.log(Math.max(1e-6, P[y])); per.push(b); P.forEach((v, i) => { const k = bins[Math.min(9, Math.floor(v * 10))]; k.n++; k.p += v; k.o += i === y ? 1 : 0; }); }
    const n = M.length, mb = n ? br / n : null, sd = n > 1 ? Math.sqrt(Math.max(0, br2 / n - mb * mb)) : 0, ic = n ? [mb - 1.96 * sd / Math.sqrt(n), mb + 1.96 * sd / Math.sqrt(n)] : null;
    /* escenarios adversos con el marcador del entretiempo (la base no trae el minuto de cada gol) */
    const H = F.filter((q) => q.hl != null && q.hv != null), res = (q, lado) => { const a = lado === 'l' ? q.gl : q.gv, b = lado === 'l' ? q.gv : q.gl; return a > b ? 0 : a === b ? 1 : 2; };
    const esc0 = (t, ic0, L0, meta) => { const r = [0, 0, 0]; L0.forEach(([q, lado]) => r[res(q, lado)]++); return {t, ic: ic0, n: L0.length, r, meta}; };
    const perdiaPor = (d) => H.flatMap((q) => (q.hl - q.hv >= d ? [[q, 'v']] : q.hv - q.hl >= d ? [[q, 'l']] : []));
    const E = [
      esc0(Lg('Perdía por 2 o más al entretiempo', 'Trailing by 2+ at half-time'), '↘', perdiaPor(2), Lg('desde el 45\'', 'from 45\'')),
      esc0(Lg('Perdía por 1 al entretiempo', 'Trailing by 1 at half-time'), '↘', H.flatMap((q) => (q.hl - q.hv === 1 ? [[q, 'v']] : q.hv - q.hl === 1 ? [[q, 'l']] : [])), Lg('desde el 45\'', 'from 45\'')),
      esc0(Lg('Favorito previo (modelo ≥ 50 %) iba perdiendo al entretiempo', 'Pre-match favourite (model ≥ 50%) trailing at half-time'), '★', H.filter((q) => q.m && (q.m.p1 >= 0.5 ? q.hl < q.hv : q.m.p2 >= 0.5 ? q.hv < q.hl : false)).map((q) => [q, q.m.p1 >= 0.5 ? 'l' : 'v']), Lg('0\'-45\'', '0\'-45\'')),
      esc0(Lg('Ganaba por 2 o más al entretiempo (¿la pierde?)', 'Leading by 2+ at half-time (blown?)'), '⟳', H.flatMap((q) => (q.hl - q.hv >= 2 ? [[q, 'l']] : q.hv - q.hl >= 2 ? [[q, 'v']] : [])), Lg('desde el 45\'', 'from 45\'')),
      esc0(Lg('Local perdía al entretiempo', 'Home side trailing at half-time'), '⌂', H.filter((q) => q.hl < q.hv).map((q) => [q, 'l']), Lg('desde el 45\'', 'from 45\''))];
    let vivoReg = 0; try { vivoReg = Object.keys(JSON.parse(localStorage.getItem('ad_vivo_1x2') || '{}')).length; } catch (e) { vivoReg = 0; }
    const ece = n ? bins.reduce((t, k) => t + (k.n ? Math.abs(k.p - k.o) : 0), 0) / (3 * n) : null;
    const fr = [0, 1, 2].map((i) => M.filter((q) => (q.gl > q.gv ? 0 : q.gl === q.gv ? 1 : 2) === i).length / (n || 1));
    const bRef = n ? M.reduce((t, q) => { const y = q.gl > q.gv ? 0 : q.gl === q.gv ? 1 : 2; return t + fr.reduce((s0, v, i) => s0 + (v - (i === y ? 1 : 0)) ** 2, 0); }, 0) / n : null;
    return {n, nF: F.length, nH: H.length, mb, ll: n ? ll / n : null, ic, bins, E, vivoReg, ece, bRef};
  }
  function curvaSVG(bins) {
    const W = 520, H0 = 360, x0 = 48, y0 = 20, w = W - x0 - 16, h = H0 - y0 - 44, X = (v) => x0 + v * w, Y = (v) => y0 + h - v * h;
    const pts = bins.filter((b) => b.n >= 20).map((b) => [b.p / b.n, b.o / b.n, b.n]);
    const grid = [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => `<line x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1E293B"/><line y1="${Y(0)}" y2="${Y(1)}" x1="${X(v)}" x2="${X(v)}" stroke="#1E293B"/><text x="${X(0) - 8}" y="${Y(v) + 4}" fill="#8aa0c2" font-size="11" text-anchor="end">${nf(v, 1)}</text><text x="${X(v)}" y="${Y(0) + 16}" fill="#8aa0c2" font-size="11" text-anchor="middle">${nf(v, 1)}</text>`).join('');
    return `<svg viewBox="0 0 ${W} ${H0}" role="img" aria-label="${Lg('Curva de calibración', 'Calibration curve')}">${grid}<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="#cbd5e1" stroke-dasharray="6 5" stroke-width="1.5"/>
      <polyline fill="none" stroke="#33EBFF" stroke-width="2.5" points="${pts.map(([a, b]) => `${X(a)},${Y(b)}`).join(' ')}" style="filter:drop-shadow(0 0 4px #00E5FF)"/>${pts.map(([a, b, n0]) => `<circle cx="${X(a)}" cy="${Y(b)}" r="${Math.min(8, 3 + Math.log10(n0))}" fill="#33EBFF"><title>${nf(100 * a, 1)}% → ${nf(100 * b, 1)}% · ${n0}</title></circle>`).join('')}
      <text x="${X(0.5)}" y="${H0 - 6}" fill="#9fb3d4" font-size="12" text-anchor="middle">${Lg('Probabilidad estimada', 'Estimated probability')}</text><text transform="translate(12 ${Y(0.5)}) rotate(-90)" fill="#9fb3d4" font-size="12" text-anchor="middle">${Lg('Frecuencia observada', 'Observed frequency')}</text></svg>`;
  }
  V.lab = () => {
    estilosPag(); const comp = S.ui.labComp || '', D = labDatos(comp), D0 = comp ? labDatos('') : D;
    const comps = [...new Set((S.P || []).filter((q) => q.st === 'FINISHED' && q.m).map((q) => q.c))].sort();
    const conf = (n) => { const k = n >= 1000 ? 5 : n >= 400 ? 4 : n >= 150 ? 3 : n >= 50 ? 2 : n >= 15 ? 1 : 0; return `<span class="bx-conf">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span>${[Lg('Muy baja', 'Very low'), Lg('Baja', 'Low'), Lg('Media', 'Medium'), Lg('Medio-alta', 'Medium-high'), Lg('Alta', 'High'), Lg('Muy alta', 'Very high')][k]}`; };
    return `<div class="bx"><div class="bx-h"><div><h1><i>🧪</i>AD DataBank & Probability Research Lab</h1><p>${Lg('Validación histórica · investigación de probabilidades · escenarios adversos', 'Historical validation · probability research · adverse scenarios')}</p></div><div class="bx-acc"><span class="bx-live pre"><i></i>${Lg('Modelo', 'Model')}: 1X2 40 % Poisson + 60 % Elo · AD Live</span><span class="bx-live fin"><i></i>${Lg('Base al', 'Data as of')} ${esc(S.gen || '—')}</span></div></div>
      <div class="bx-f"><label>${Lg('Competición', 'Competition')}<select data-labcomp="1"><option value="">${Lg('Todas las competiciones', 'All competitions')}</option>${comps.map((c) => `<option value="${esc(c)}"${c === comp ? ' selected' : ''}>${esc(compN(c))}</option>`).join('')}</select></label></div>
      <div class="bx-k"><div class="bx-c"><small>◎ Brier Score (1X2)</small><b>${D.mb == null ? 's/d' : nf(D.mb, 3)}</b><span>${Lg('azar = 0,667 · menor es mejor', 'chance = 0.667 · lower is better')}</span></div>
        <div class="bx-c"><small>▮ Log Loss</small><b>${D.ll == null ? 's/d' : nf(D.ll, 3)}</b><span>${Lg('azar = 1,099', 'chance = 1.099')}</span></div>
        <div class="bx-c"><small>👥 ${Lg('Tamaño de muestra', 'Sample size')}</small><b>${nf(D.n, 0)}</b><span>${Lg('partidos con % previo', 'matches with pre-match %')} · ${nf(D.nF, 0)} ${Lg('jugados', 'played')}</span></div>
        <div class="bx-c"><small>🛡 ${Lg('Intervalo de confianza 95 % del Brier', '95% CI of Brier')}</small><b>${D.ic ? `[${nf(D.ic[0], 3)} – ${nf(D.ic[1], 3)}]` : 's/d'}</b><span>${Lg('sobre la muestra filtrada', 'on the filtered sample')}</span></div></div>
      <div class="bx-g2"><section class="bx-c bx-sv"><div class="bx-ct"><h2>${Lg('Curva de calibración del modelo', 'Model calibration curve')}</h2></div><p class="nota" style="margin-top:2px">${Lg('Cada punto: los % que dio el modelo en esa franja contra cuántas veces pasó. Franjas con 20 casos o más. Si los puntos siguen la diagonal, está bien calibrado.', 'Each point: model % in that band vs how often it happened.')}</p>${curvaSVG(D.bins)}</section>
        <section class="bx-c"><div class="bx-ct"><h2>${Lg('Escenarios históricos de resultados adversos', 'Historical adverse scenarios')}</h2></div><div style="overflow-x:auto;contain:inline-size"><table class="bx-esc"><thead><tr><th>${Lg('Escenario', 'Scenario')}</th><th>${Lg('Muestra', 'Sample')}</th><th>${Lg('Victoria', 'Win')}</th><th>${Lg('Empate', 'Draw')}</th><th>${Lg('Derrota', 'Loss')}</th><th>${Lg('Minuto', 'Minute')}</th><th>${Lg('Confianza', 'Confidence')}</th></tr></thead><tbody>
          ${D.E.map((e) => { const pc = (k) => (e.n ? nf(100 * e.r[k] / e.n, 1) + ' %' : 's/d'), ci = (k) => { const w = wilson(e.r[k], e.n); return e.n ? `<br><small style="color:#8aa0c2">${nf(100 * w[0], 0)}–${nf(100 * w[1], 0)}</small>` : ''; };
            return `<tr><td>${e.ic} ${esc(e.t)}</td><td>${nf(e.n, 0)}</td><td style="color:#4ade80">${pc(0)}${ci(0)}</td><td style="color:#fbbf24">${pc(1)}${ci(1)}</td><td style="color:#f87171">${pc(2)}${ci(2)}</td><td>${esc(e.meta)}</td><td style="white-space:nowrap">${conf(e.n)}</td></tr>`; }).join('')}</tbody></table></div>
          <p class="nota">${Lg(`Resultado final visto desde el equipo del escenario. ${nf(D.nH, 0)} partidos con marcador al entretiempo en nuestra base (football-data.org). Debajo de cada % va su intervalo de confianza del 95 % (Wilson). Nuestra base no trae el minuto de cada gol, así que los escenarios son por tiempo y no por minuto exacto ("antes del 30'" queda para cuando guardemos los eventos de API-Football).`, 'Final result from the scenario team perspective. 95% Wilson intervals under each %. Our database has half-time scores, not goal minutes.')}</p></section></div>
      ${(() => { const T = comps.map((c) => [c, labDatos(c)]).filter(([, d]) => d.n >= 30).sort((x, y) => y[1].n - x[1].n);
        return `<section class="bx-c"><div class="bx-ct"><h2>${Lg('Calibración por competición', 'Calibration by competition')}</h2></div><div style="overflow-x:auto;contain:inline-size"><table class="bx-esc"><thead><tr><th>${Lg('Competición', 'Competition')}</th><th>n</th><th>Brier</th><th>${Lg('Referencia', 'Baseline')}</th><th>${Lg('Mejora', 'Skill')}</th><th>ECE</th><th>Log Loss</th></tr></thead><tbody>
          <tr><td><b>${Lg('Todas', 'All')}</b></td><td>${nf(D0.n, 0)}</td><td><b>${nf(D0.mb, 3)}</b></td><td>${nf(D0.bRef, 3)}</td><td>${nf(100 * (1 - D0.mb / D0.bRef), 1)} %</td><td>${nf(100 * D0.ece, 1)} pts</td><td>${nf(D0.ll, 3)}</td></tr>
          ${T.map(([c, d]) => `<tr><td>${esc(compN(c))}</td><td>${nf(d.n, 0)}</td><td>${nf(d.mb, 3)}</td><td>${nf(d.bRef, 3)}</td><td style="color:${d.mb < d.bRef ? '#4ade80' : '#f87171'}">${nf(100 * (1 - d.mb / d.bRef), 1)} %</td><td>${nf(100 * d.ece, 1)} pts</td><td>${nf(d.ll, 3)}</td></tr>`).join('')}</tbody></table></div>
          <p class="nota">${Lg('Referencia: decir siempre la frecuencia de local, empate y visitante de esa misma muestra (no sabe nada de los equipos). Mejora = cuánto baja el Brier del modelo contra esa referencia. ECE = error medio de calibración: diferencia promedio entre el % dicho y lo que pasó, en franjas de 10 pts. Solo competiciones con 30 partidos o más. Son predicciones previas al partido; el motor en vivo se mide aparte cuando haya registros.', 'Baseline = always the sample frequencies. ECE = expected calibration error in 10-pt bands.')}</p></section>`; })()}
      <section class="bx-c"><div class="bx-ct"><h2>${Lg('Registro en vivo para calibrar', 'Live log for calibration')}</h2></div><p>${Lg(`En este dispositivo hay ${D.vivoReg} partidos con la previa y cada momento en vivo registrados. Se guardan solos al abrir la ficha de un partido en juego. Cuando haya suficientes, se mide el Brier del modelo en vivo con la misma tabla.`, `${D.vivoReg} matches logged on this device.`)}</p><p class="nota">${Lg('Todo lo de esta página sale de partidos reales de nuestra base. El % de cada partido se calculó antes de jugarse (validación fuera de muestra). Estimaciones, no garantías.', 'All numbers come from real matches in our database.')}</p></section></div>`;
  };
  document.addEventListener('change', (e) => { const t = e.target; if (t && t.matches && t.matches('[data-labcomp]')) { S.ui.labComp = t.value; AD.rerender(); } });

  /* ---------- en el análisis de cada partido: sumar a Mi análisis ---------- */
  const prevTC = AD.trasCabecera;
  AD.trasCabecera = (p) => {
    let h = '';
    try { h = typeof prevTC === 'function' ? prevTC(p) : ''; } catch (e) { h = ''; }
    try { if (p) { estilosLive(); const vivo = empezo(p) && !(p.st === 'FINISHED'), n = lee().reduce((a0, z) => a0 + items(z).filter((q) => q.on).length, 0);
      h = `<section class="ad-cta" aria-label="${Lg('Analizá tu probabilidad', 'Analyse your probability')}"><span class="ad-cta-ic" aria-hidden="true">%</span><div class="ad-cta-tx"><b>${Lg('Analizá tu probabilidad en este partido', 'Analyse your probability in this match')}</b><small>${vivo ? Lg('Elegí resultado, goles, córners, tarjetas o remates con lo que va del partido: te mostramos el % AD, la cuota esperable y la de la casa en vivo.', 'Pick result, goals, corners, cards or shots from the live state: AD %, expected odds and live book odds.') : Lg('Elegí resultado, goles, córners o tarjetas: te mostramos el % AD de cada uno, el de todo junto y la cuota esperable.', 'Pick result, goals, corners or cards: AD % of each, combined, and expected odds.')}</small></div>
        <div class="ad-cta-bs"><a class="ad-cta-b" href="#partido-${p.id}/${vivo ? 'corners' : 'probabilidades'}" data-ctasim="${p.id}">${Lg('Elegir condiciones', 'Pick conditions')} →</a>${n ? `<a class="ad-cta-b sec" href="#jugada">${Lg('Mi análisis', 'My analysis')} (${n})</a>` : ''}</div></section>` + h; } } catch (e) { /* sin franja */ }
    try {
      if (p && empezo(p)) { const pp = partido(p.id) || p; return h + evol1x2(pp); }
      const m = p && p.m; if (!m || m.p1 == null) return h;
      const t = `${nomE(p.l)} - ${nomE(p.v)}`, L = lee(), x = L.find((q) => String(q.id) === String(p.id)), k = x ? x.k : -1;
      return h + `<section class="pan bj-pc"><div class="bj-top"><b>${Lg('Sumar a Mi análisis', 'Add to My analysis')}</b>${L.length ? `<a href="#jugada">${Lg('Ver mi análisis', 'See my analysis')} (${L.length}) →</a>` : ''}</div>
        <div class="bj-ops">${[m.p1, m.px, m.p2].map((v, i) => `<button type="button" class="bj-op${k === i ? ' sel' : ''}" data-agpick="${p.id}" data-agk="${i}" data-agp="${v}" data-agt="${esc(t)}" data-agl="${p.l}" data-agv="${p.v}" data-agc="${esc(String(p.c))}" aria-pressed="${k === i}"><i>${OPC[i]}</i><b>${P1(v)}</b><small>${CT(v)} · ${i === 0 ? Lg('gana local', 'home win') : i === 1 ? Lg('empate', 'draw') : Lg('gana visitante', 'away win')}</small></button>`).join('')}</div>
        <div class="bj-ops bj-ops-dc">${[[3, '1X', m.p1 + m.px, Lg('local o empate', 'home or draw')], [5, 'X2', m.px + m.p2, Lg('visitante o empate', 'away or draw')], [4, '12', m.p1 + m.p2, Lg('no hay empate', 'no draw')]].map(([i, c, v, t0]) => `<button type="button" class="bj-op${k === i ? ' sel' : ''}" data-agpick="${p.id}" data-agk="${i}" data-agp="${v}" data-agt="${esc(t)}" data-agl="${p.l}" data-agv="${p.v}" data-agc="${esc(String(p.c))}" aria-pressed="${k === i}"><i>${c}</i><b>${P1(v)}</b><small>${CT(v)} · ${t0}</small></button>`).join('')}</div>
        <div class="fila-btn"><button type="button" class="btn" data-bjir="${p.id}" data-agt="${esc(t)}" data-agl="${p.l}" data-agv="${p.v}" data-agc="${esc(String(p.c))}">${Lg('+ Goles, córners y tarjetas de este partido', '+ Goals, corners and cards for this match')} →</button></div>
        <p class="nota">${Lg('Podés sumar varios acontecimientos de este partido y otros partidos. Todo se junta en Mi análisis.', 'You can add several events from this match and other matches. Everything goes to My analysis.')}</p></section>`;
    } catch (e) { return h; }
  };

  /* ---------- eventos ---------- */
  const limpiaOff = (x) => { if (!x.off) return; const K0 = new Set(items(x).map((q) => q.key)); x.off = x.off.filter((k0) => K0.has(k0)); if (!x.off.length) delete x.off; };
  const nuevo = (id, d) => ({id: String(id), k: -1, p: 1, t: d.agt, l: d.agl, v: d.agv, c: d.agc, g: '', co: '', c1: '', c2: '', am: ''});
  const listo = (L, id) => { pon(recalc(L)); if (id != null) S.ui.bjAct = String(id); AD.rerender(); barra(); pulso(); };
  document.addEventListener('click', (e) => {
    const e1 = e.target.closest && e.target.closest('[data-ev1x2]'); if (e1) { const [id0, j0] = e1.dataset.ev1x2.split('|'); S.ui.ev1x2 = S.ui.ev1x2 || {}; S.ui.ev1x2[id0] = Number(j0); AD.rerender(); return; }
    const t = e.target.closest && e.target.closest('[data-bjmodo],[data-bjhoja],[data-agpick],[data-bjdel],[data-bjvac],[data-bjbanca],[data-bjc],[data-bjq],[data-bjon],[data-bjej],[data-bjvq],[data-bjtab],[data-bjvista],[data-bjcol],[data-bjadd],[data-bjnuevo],[data-bjsave],[data-bjshare],[data-bjed],[data-bjrest],[data-bjexp],[data-bjgdel],[data-bjir],[data-bjvauto],[data-bjcond],[data-bjviv],[data-mkej],[data-mko],[data-mkadd],[data-mkid],[data-mkborra],[data-mkimpok],[data-mkimpno],[data-mkimpstop]'); if (!t) return;
    let L = lee(); const d = t.dataset;
    if (d.bjmodo) { S.ui.bjModo = d.bjmodo; S.ui.bjHoja = false; barra(); if (t.tagName !== 'A') return; }
    if (d.bjhoja != null) { S.ui.bjHoja = d.bjhoja === '1'; barra(); if (S.ui.bjHoja) { const h = document.querySelector('#barraJug .bjh-x'); if (h) h.focus({preventScroll: true}); } return; }
    if (d.mkimpstop) { if (iaCtl) iaCtl.abort(); return; }
    if (d.mkimpno) { S.ui.mkImp = null; AD.rerender(); return; }
    if (d.mkimpok) { const I = S.ui.mkImp; if (!I || I.est !== 'rev') return; const M = leeM(), id = String(I.id); M[id] = M[id] || {}; let n0 = 0; I.filas.forEach((f) => { if (f.on && f.c >= 1.001 && f.c <= 1000) { M[id][f.k] = f.c; n0++; } }); if (!Object.keys(M[id]).length) delete M[id]; ponM(M); S.ui.mkImp = null; S.ui.mkId = id; AD.rerender(); return; }
    if (d.mkid) { S.ui.mkId = d.mkid; S.ui.mkSel = null; AD.rerender(); return; }
    if (d.mko) { S.ui.mkSel = S.ui.mkSel === d.mko ? null : d.mko; S.ui.mkId = d.mko.split('|')[0]; AD.rerender(); setTimeout(() => { const o = document.querySelector('.cv-ort-r'); if (o) o.scrollIntoView({block: 'nearest'}); }, 0); return; }
    if (d.mkej) { const M = leeM(); for (const id of Object.keys(CAPT)) if (partido(id)) M[id] = Object.assign({}, M[id] || {}, CAPT[id]); ponM(M); S.ui.bjVista = 'merc'; S.ui.mkId = '575420'; AD.rerender(); return; }
    if (d.mkborra) { if (!confirm(Lg('¿Borrar las cuotas que cargaste en este partido?', 'Clear the odds of this match?'))) return; const M = leeM(); delete M[d.mkborra]; ponM(M); AD.rerender(); return; }
    if (d.mkadd) {   /* sumar o quitar la línea en Mi análisis (crea el partido si no estaba) */
      const [id, campo, cod] = d.mkadd.split('|'), p = partido(id); if (!p) return; let i = L.findIndex((x) => String(x.id) === String(id));
      if (i < 0) { if (L.length >= MAX) return; L.push(nuevo(p.id, {agt: `${nomE(p.l)} - ${nomE(p.v)}`, agl: String(p.l), agv: String(p.v), agc: String(p.c)})); i = L.length - 1; }
      const x = L[i]; if (!x.vivoManual && LASTV.has(String(id)) && (!x.vivo || !x.vivo.auto || (x.vivo.min || 0) < LASTV.get(String(id)).min)) x.vivo = Object.assign({}, x.vivo || {}, LASTV.get(String(id)), {auto: new Date().toISOString(), estado: 'IN_PLAY', fuente: 'API-Football'});   /* mismo estado del partido que ve el constructor */
      if (campo === 'k') x.k = x.k === Number(cod) ? -1 : Number(cod); else { const Ls = SPL(x[campo]); x[campo] = (Ls.includes(cod) ? Ls.filter((z) => z !== cod) : Ls.concat(cod)).join('&'); }
      if (items(x).some((q) => q.key === campo + '|' + cod)) marcaSel(x, campo, cod); else if (x.ps) delete x.ps[campo + '|' + cod];
      limpiaOff(x); pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (d.agpick) {
      const id = d.agpick, k = Number(d.agk), i = L.findIndex((x) => String(x.id) === String(id));
      if (i >= 0 && L[i].k === k) { if (resto(L[i])) L[i].k = -1; else L.splice(i, 1); }
      else if (i >= 0) { L[i].k = k; limpiaOff(L[i]); } else if (L.length < MAX) L.push({...nuevo(id, d), k, p: Number(d.agp)});
      pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (d.bjir) { if (!L.some((x) => String(x.id) === d.bjir) && L.length < MAX) L.push(nuevo(d.bjir, d)); S.ui.bjVista = 'partidos'; S.ui.bjAct = d.bjir; pon(recalc(L)); location.hash = 'jugada'; return; }
    if (d.bjc) {   /* tocar un acontecimiento: lo suma o lo saca (sin duplicar) */
      const [ix, campo, cod] = d.bjc.split('|'), x = L[Number(ix)]; if (!x) return;
      if (campo === 'k') {
        const c = Number(cod);
        if (c >= 3) x.k = x.k === c ? -1 : c;
        else { let R0 = x.k >= 0 ? RS(x.k).slice() : []; R0 = R0.includes(c) ? R0.filter((q) => q !== c) : R0.concat(c).sort(); x.k = R0.length === 1 ? R0[0] : R0.length === 2 ? {'0,1': 3, '0,2': 4, '1,2': 5}[R0.join()] : -1;
          if (R0.length === 3) setTimeout(() => alert(Lg('Marcar 1, X y 2 cubre todos los resultados: es lo mismo que no elegir resultado.', 'Picking 1, X and 2 covers every result: same as no result pick.')), 0); }
      } else if (['g', 'co', 'c1', 'c2', 'am', 'cl', 'cv', 'yl', 'yv', 'sl', 'sv', 'tl', 'tv'].includes(campo)) { const Ls = SPL(x[campo]); x[campo] = (Ls.includes(cod) ? Ls.filter((z) => z !== cod) : Ls.concat(cod)).join('&'); }
      if (items(x).some((q) => q.key === campo + '|' + cod)) marcaSel(x, campo, cod);
      limpiaOff(x); listo(L, x.id); return;
    }
    if (d.bjon) {   /* check: activar o desactivar sin borrar, todas las veces que quieras */
      const [ix, campo, cod] = d.bjon.split('|'), x = L[Number(ix)]; if (!x) return; const key = campo + '|' + cod, off = x.off || [];
      x.off = off.includes(key) ? off.filter((k0) => k0 !== key) : off.concat(key); if (!x.off.length) delete x.off; listo(L, null); return;
    }
    if (d.bjed) {   /* editar la condición desde la hoja: se reemplaza por la nueva (con su % al momento de elegirla) */
      const [ix, campo, cod, op] = d.bjed.split('|'), x = L[Number(ix)]; if (!x) return; const c2 = codEd(campo, cod, op); if (c2 == null) return;
      if (campo === 'k') x.k = Number(c2);
      else { const Ls = SPL(x[campo]); if (Ls.includes(c2)) { alert(Lg('Esa condición ya está en la boleta.', 'That condition is already in the slip.')); return; } x[campo] = Ls.map((z) => (z === cod ? c2 : z)).join('&'); }
      if (x.off) x.off = x.off.map((k0) => (k0 === campo + '|' + cod ? campo + '|' + c2 : k0));
      marcaSel(x, campo, c2); limpiaOff(x); listo(L, null); return;
    }
    if (d.bjshare) {
      const A = activos(L); if (!A.length) return; const tx = textoBoleta(A, total(A));
      if (navigator.share) { navigator.share({title: Lg('Mi boleta AD', 'My AD slip'), text: tx}).catch(() => {}); return; }
      const ok = () => alert(Lg('Boleta copiada: pegala donde quieras.', 'Slip copied.'));
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx).then(ok, () => prompt(Lg('Copiá el texto:', 'Copy the text:'), tx)); else prompt(Lg('Copiá el texto:', 'Copy the text:'), tx);
      return;
    }
    if (d.bjq) {   /* tacho: quitar ese acontecimiento */
      const [ix, campo, cod] = d.bjq.split('|'), x = L[Number(ix)]; if (!x) return;
      if (campo === 'k') x.k = -1; else x[campo] = SPL(x[campo]).filter((z) => z !== cod).join('&');
      limpiaOff(x); listo(L, null); return;
    }
    if (d.bjtab) {   /* pestañas del selector: sin redibujar, para no perder el lugar */
      const [id, k] = d.bjtab.split('|'); S.ui.bjTab = S.ui.bjTab || {}; S.ui.bjTab[id] = k;
      const card = t.closest('.ma-card'); if (card) { card.querySelectorAll('[data-bjtab]').forEach((b) => { const on = b.dataset.bjtab === d.bjtab; b.classList.toggle('act', on); b.setAttribute('aria-selected', on); }); card.querySelectorAll('[data-bjpn]').forEach((pn) => { pn.hidden = pn.dataset.bjpn !== d.bjtab; }); }
      return;
    }
    if (d.bjvista) { S.ui.bjVista = d.bjvista; AD.rerender(); const v0 = document.querySelector('.ma-vt'); if (v0) v0.scrollIntoView({block: 'start'}); return; }
    if (d.bjcol) { S.ui.bjCol = S.ui.bjCol || {}; S.ui.bjCol[d.bjcol] = !S.ui.bjCol[d.bjcol]; AD.rerender(); return; }
    if (d.bjadd != null) { S.ui.bjAdd = d.bjadd === '1'; AD.rerender(); if (S.ui.bjAdd) setTimeout(() => { const b0 = document.getElementById('maBus'); if (b0) { b0.scrollIntoView({block: 'start'}); } }, 0); return; }
    if (d.bjnuevo) {
      const p = partido(d.bjnuevo); if (!p || L.length >= MAX) return;
      L.push(nuevo(p.id, {agt: `${nomE(p.l)} - ${nomE(p.v)}`, agl: String(p.l), agv: String(p.v), agc: String(p.c)})); S.ui.bjAdd = false; S.ui.bjVista = 'partidos'; S.ui.bjTab = S.ui.bjTab || {}; S.ui.bjTab[String(p.id)] = 'res';
      listo(L, p.id); setTimeout(() => { const c = document.querySelector(`[data-bjcard="${p.id}"]`); if (c) c.scrollIntoView({block: 'start'}); }, 0); return;
    }
    if (d.bjsave) { const g = foto(L); if (!g.partidos.length) return; const G = leeG(); G.push(g); if (ponG(G)) alert(AD.simple && AD.simple.on() ? Lg('Boleta guardada. La ves en Historial.', 'Slip saved. See it in History.') : Lg(`Análisis guardado (${g.id}). Lo ves abajo en "Mis análisis guardados".`, `Analysis saved (${g.id}). See it below in "My saved analyses".`)); else alert(Lg('No se pudo guardar en este navegador.', 'Could not save in this browser.')); AD.rerender(); return; }
    if (d.bjrest) { const g = leeG().find((z) => z.id === d.bjrest); if (!g) return; if (L.length && !confirm(Lg('Esto reemplaza tu análisis actual por el guardado. ¿Seguir?', 'This replaces your current analysis with the saved one. Continue?'))) return;
      const N = g.partidos.map((q) => { const p = partido(q.id); return p ? {id: String(q.id), p: 1, t: q.partido, l: String(p.l), v: String(p.v), c: String(p.c), ...q.eleccion, casa: q.cuota_comercial || undefined} : null; }).filter(Boolean);
      S.ui.bjVista = 'partidos'; pon(recalc(N)); AD.rerender(); barra(); return; }
    if (d.bjexp) { const G = leeG(), x0 = d.bjexp === '*' ? G : G.find((z) => z.id === d.bjexp); if (x0) bajar(d.bjexp === '*' ? 'analisis_AD_todos.json' : `${d.bjexp}.json`, x0); return; }
    if (d.bjgdel) { if (!confirm(Lg('¿Borrar este análisis guardado?', 'Delete this saved analysis?'))) return; ponG(leeG().filter((z) => z.id !== d.bjgdel)); AD.rerender(); return; }
    if (d.bjvauto) { const x = L[Number(d.bjvauto)]; if (x) { delete x.vivoManual; delete x.vivo; delete x.pv; } pon(recalc(L)); AD.rerender(); leerVivo(); return; }
    if (d.bjcond) { S.ui.bjVista = 'partidos'; const last = L[L.length - 1]; if (!last) { S.ui.bjAdd = true; AD.rerender(); return; } S.ui.bjAct = String(last.id); AD.rerender(); setTimeout(() => { const a = document.querySelector(`[data-bjcard="${last.id}"] .ma-add`); if (a) { a.open = true; a.scrollIntoView({block: 'start'}); } }, 0); return; }
    if (d.bjviv) { leerVivo().then(() => { AD.rerender(); const m = vaErr ? Lg(`No se pudo leer el en vivo (${vaErr}). Si todavía no está la función de Supabase, se usa la carga manual.`, `Could not read live data (${vaErr}).`) : vaHora ? Lg(`En vivo leído a las ${vaHora.toLocaleTimeString()}.`, `Live data read at ${vaHora.toLocaleTimeString()}.`) : Lg('Ningún partido de tu análisis está en juego ahora.', 'None of your matches is in play now.'); alert(m); }); return; }
    if (d.bjej) { cargarEjemplo(d.bjej); return; }
    if (d.bjvq) { const x = L[Number(d.bjvq)]; if (x) { delete x.vivo; delete x.pv; x.vivoManual = true; } pon(recalc(L)); AD.rerender(); barra(); return; }
    if (d.bjdel) { L.splice(Number(d.bjdel), 1); pon(L); AD.rerender(); barra(); }
    else if (d.bjvac) { if (!confirm(Lg('¿Borrar todos los partidos de Mi análisis?', 'Clear every match from My analysis?'))) return; pon([]); AD.rerender(); barra(); }
    else if (d.bjbanca) {
      const A = activos(L);
      S.ui.bkPre = {partido: A.map((x) => x.t).join(' + ').slice(0, 80), acontecimiento: A.map((x) => cod(x)).join(' · ').slice(0, 80), prob: Math.round(1000 * total(A)) / 10, cuota: A.every((x) => casaB(x)) ? Math.round(100 * A.reduce((s2, x) => s2 * casaB(x).c, 1)) / 100 : null, conjunto: A.length > 1, categoria: '1X2', piernas: A.map((x) => ({id: x.id, t: x.t, k: x.k, p: x.p, c: x.c, ev: items(x).filter((q) => q.on).map((q) => q.key).join(';'), evt: queElige(x)}))};
      S.ui.bkIr = true; location.hash = 'banca';
    }
    barra();
  });
  document.addEventListener('input', (e) => {
    const el = e.target; if (el && el.dataset && el.dataset.bjsim) { const s0 = S.ui.sim = Object.assign({p: 90, n: 6, d: 0}, S.ui.sim); s0[el.dataset.bjsim] = Number(el.value); const o = document.getElementById('mkSimOut'); if (o) o.innerHTML = simOut(s0.p / 100, s0.n, s0.d / 100); document.querySelectorAll('[data-simv]').forEach((b) => { b.textContent = b.dataset.simv === 'n' ? s0.n : s0[b.dataset.simv] + '%'; }); return; }
    if (!el || !el.dataset || el.dataset.bjbus == null) return;
    const q = el.value.trim().toLowerCase(); document.querySelectorAll('.ma-bl li[data-q]').forEach((li) => { li.hidden = !!q && !li.dataset.q.includes(q); });
  });
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset) return;
    if (el.dataset.bjv != null) {
      const L = lee(), [ix, k] = el.dataset.bjv.split(':'), x = L[Number(ix)]; if (!x || !(k in LIMV)) return;
      const v = Object.assign({}, x.vivo || {}), raw = String(el.value).trim();
      if (raw === '') delete v[k]; else v[k] = Number(raw.replace(',', '.'));   // se guarda tal cual: si está mal, se avisa y no se calcula
      if (['min', 'gl', 'gv', 'hl', 'hv'].includes(k)) { x.vivoManual = true; delete v.auto; }
      if (Object.keys(v).length) x.vivo = v; else { delete x.vivo; delete x.pv; }
      pon(recalc(L)); AD.rerender(); barra(); pulso(); return;
    }
    if (el.dataset.mkfile != null) { const fl = el.files; importarCaptura(el.dataset.mkfile, fl ? [...fl] : []); el.value = ''; return; }
    if (el.dataset.mkimpon != null) { const I = S.ui.mkImp, f = I && I.filas && I.filas[Number(el.dataset.mkimpon)]; if (f) f.on = el.checked; return; }
    if (el.dataset.mkimpc != null) { const I = S.ui.mkImp, f = I && I.filas && I.filas[Number(el.dataset.mkimpc)], v = Number(String(el.value).replace(',', '.')); if (f) { if (v >= 1.001 && v <= 1000) f.c = v; else { f.on = false; const ck = document.querySelector(`[data-mkimpon="${el.dataset.mkimpc}"]`); if (ck) ck.checked = false; } } return; }
    if (el.dataset.mkc != null) {
      const [id, ...rk] = el.dataset.mkc.split('|'), key = rk.join('|'), M = leeM(), v = Number(String(el.value).replace(',', '.')); M[id] = M[id] || {};
      if (v >= 1.001 && v <= 1000) M[id][key] = v; else delete M[id][key]; if (!Object.keys(M[id]).length) delete M[id]; ponM(M); S.ui.mkId = id; AD.rerender(); return;
    }
    if (el.dataset.bjobj != null) { const v = Math.round(Number(String(el.value).replace(',', '.'))); try { if (v >= 1 && v <= 99) localStorage.setItem('ad_objetivo', String(v)); else localStorage.removeItem('ad_objetivo'); } catch (er) { /* sin almacenamiento */ } AD.rerender(); barra(); return; }
    if (el.dataset.bjcs != null) {
      const L = lee(), [ix, campo, cod] = el.dataset.bjcs.split('|'), x = L[Number(ix)]; if (!x) return; const v = Number(String(el.value).replace(',', '.')), key = campo + '|' + cod;
      x.cs = x.cs || {}; if (v >= 1.01 && v <= 1000) x.cs[key] = v; else delete x.cs[key]; if (!Object.keys(x.cs).length) delete x.cs; pon(L); AD.rerender(); return;
    }
    if (el.dataset.bjcasa == null) return;
    const L = lee(), x = L[Number(el.dataset.bjcasa)]; if (!x) return;
    const v = Number(String(el.value).replace(',', '.')); x.casa = v >= 1.01 && v <= 1000 ? v : null; pon(L);
    if (/^#jugada/.test(location.hash)) AD.rerender(); else barra();
  });
  /* al llegar desde el análisis: bajar directo al formulario de Mi banca o a la tarjeta del partido */
  const destino = () => {
    if (S.ui.bkIr && /^#banca$/.test(location.hash)) {
      const f = document.querySelector('form[data-bkform="reg"]'); if (!f) return;
      S.ui.bkIr = false; f.classList.add('bj-dest'); f.scrollIntoView({block: 'start'});
      const c = f.querySelector('[name=cuota]'); if (c && !c.value) try { c.focus({preventScroll: true}); } catch (er) { /* sin foco */ }
    } else if (S.ui.bjAct && S.ui.bjIr && /^#jugada/.test(location.hash)) {
      S.ui.bjIr = false; const c = document.querySelector(`[data-bjcard="${S.ui.bjAct}"]`); if (c) c.scrollIntoView({block: 'start'});
    }
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.ui.bjHoja) { S.ui.bjHoja = false; barra(); } });
  window.addEventListener('hashchange', () => { if (window.innerWidth < 1200) { S.ui.bjModo = 'min'; S.ui.bjHoja = false; } if (/^#jugada/.test(location.hash) && S.ui.bjAct) S.ui.bjIr = true; setTimeout(() => { barra(); destino(); }, 0); });
  window.addEventListener('storage', (e) => { if (e.key === K) barra(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', barra); else setTimeout(barra, 0);
  /* la barra del simulador puede aparecer o irse al redibujar: se revisa tras cada render */
  const rr = AD.rerender;
  if (typeof rr === 'function') AD.rerender = (...a) => { const r = rr(...a); barra(); setTimeout(destino, 0); return r; };
})();
