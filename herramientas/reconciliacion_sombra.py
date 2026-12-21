"""AD Hybrid Distribution Reconciliation, en SOMBRA (Research Lab 014). 21-dic-2026, v2.
Uso: python3 -I herramientas/reconciliacion_sombra.py [data/partidos.json] [salida.json]
No toca producción ni lo publicado. Dos configuraciones sobre el MISMO conjunto de partidos (emparejado):
  v2   : q = Poisson(eh) x Poisson(ea) (goles esperados del v2, los que usa la ficha); objetivo t = 1X2 v2 publicado (p.m.e)
  4060 : q = Poisson(lh) x Poisson(la) (Poisson simple);   objetivo t = 0,4 Poisson + 0,6 Elo calibrado por tramos
         (copia del modelo A de build/lab_precision.py: Elo K=20, tabla de frecuencias reales por tramo de 50 puntos
         ajustada solo con partidos anteriores al corte; el empate sale de esa tabla, no de la expectativa de puntos)
En cada una: r(h,a) = q(h,a) * t_c / m_c  (proyección de mínima KL; conserva q dentro de cada clase L/E/V).
  m_c = 0 con t_c > 0: abstención registrada, sin epsilon. Malla 0..15; se registra la cola fuera de malla.
Se evalúan SOLO partidos terminados posteriores al corte del v2 (2025-07-01), con 10 o más partidos previos por equipo.
Métricas (menor es mejor): Brier 1X2 (0-2), Brier más de 2,5, Brier ambos marcan, log loss del marcador exacto,
CRPS discreto del total de goles; PIT aleatorizado del total (semilla fija). Base de comparación: frecuencia de la
liga en los 380 partidos anteriores (más de 2,5 y ambos marcan). IC 95 % por bootstrap de semanas (1.000, semilla fija).
Por liga: diferencia r - q en log loss del marcador y en más de 2,5. Es un diagnóstico, no una promoción."""
import json, math, sys, random, datetime as dt
import numpy as np
from collections import defaultdict
F = sys.argv[1] if len(sys.argv) > 1 else 'data/partidos.json'
D = json.load(open(F)); P = D['partidos']; CORTE = D.get('modelo_v2', {}).get('corte', '2025-07-01')
N = 16
def pois(l):
    o, t = [], math.exp(-l)
    for k in range(N): o.append(t); t *= l / (k + 1)
    return o
def clase(h, a): return 0 if h > a else 1 if h == a else 2
fin = lambda p: p.get('st') == 'FINISHED' and p.get('gl') is not None
res = lambda p: 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2
# ---------- Elo del modelo A (pre-partido) ----------
FN = sorted([p for p in P if fin(p)], key=lambda p: p['f'])
R, NN, pre = {}, {}, {}
for p in FN:
    rl, rv = R.get(p['l'], 1500), R.get(p['v'], 1500)
    pre[p['id']] = dict(d=rl - rv, nl=NN.get(p['l'], 0), nv=NN.get(p['v'], 0))
    e = 1 / (1 + 10 ** (-(rl - rv) / 400)); s = 1 if p['gl'] > p['gv'] else .5 if p['gl'] == p['gv'] else 0
    g = abs(p['gl'] - p['gv']); mm = 1 if g <= 1 else 1.5 if g == 2 else (11 + g) / 8
    R[p['l']] = rl + 20 * mm * (s - e); R[p['v']] = rv - 20 * mm * (s - e)
    NN[p['l']] = NN.get(p['l'], 0) + 1; NN[p['v']] = NN.get(p['v'], 0) + 1
binf = lambda d: max(-8, min(8, round(d / 50)))
T = defaultdict(lambda: [1, 1, 1])
for p in FN:
    if p['f'] < CORTE and pre[p['id']]['nl'] >= 10 and pre[p['id']]['nv'] >= 10: T[binf(pre[p['id']]['d'])][res(p)] += 1
def eloA(p):
    b = binf(pre[p['id']]['d'])
    if b not in T: return [1 / 3] * 3
    s = sum(T[b]); return [x / s for x in T[b]]
# ---------- base: frecuencia de la liga antes del partido ----------
# v3.1 (21-dic): solo partidos con kickoff ESTRICTAMENTE anterior (los de la misma hora no cuentan como ya jugados)
from itertools import groupby
liga_hist = defaultdict(list); base = {}
for _, G in groupby(FN, key=lambda p: p['f']):
    G = list(G)
    for p in G:
        L = liga_hist[p['c']][-380:]
        if len(L) >= 50: base[p['id']] = (sum(x[0] for x in L) / len(L), sum(x[1] for x in L) / len(L))
    for p in G: liga_hist[p['c']].append((p['gl'] + p['gv'] >= 3, p['gl'] > 0 and p['gv'] > 0))
# ---------- matrices ----------
abst, cola_max, inc = defaultdict(int), 0.0, defaultdict(list)
def matriz(lh, la, t, nombre):
    global cola_max
    a_, b_ = pois(lh), pois(la)
    q = [[a_[h] * b_[a] for a in range(N)] for h in range(N)]
    masa = sum(map(sum, q)); cola_max = max(cola_max, 1 - masa)
    q = [[x / masa for x in f] for f in q]
    mc = [0.0, 0.0, 0.0]
    for h in range(N):
        for a in range(N): mc[clase(h, a)] += q[h][a]
    if any(mc[c] == 0 and t[c] > 0 for c in range(3)): abst[nombre] += 1; return None
    inc[nombre].append(100 * max(abs(mc[c] - t[c]) for c in range(3)))
    r = [[q[h][a] * (t[clase(h, a)] / mc[clase(h, a)] if mc[clase(h, a)] > 0 else 0) for a in range(N)] for h in range(N)]
    return q, r
# ---------- energy y variogram score (ad-joint-score-diagnostics). Escalas y pesos FIJADOS ANTES de mirar resultados (21-dic):
# energy: norma euclídea sobre (goles local, goles visitante), beta = 1; variogram: p = 0,5, un solo par (local, visitante), peso 1.
_HA = np.array([(h, a) for h in range(N) for a in range(N)], dtype=float)
_DD = np.sqrt(((_HA[:, None, :] - _HA[None, :, :]) ** 2).sum(-1))
_VG = np.abs(_HA[:, 0] - _HA[:, 1]) ** 0.5
def conjuntas(M, p):
    v = np.asarray(M, dtype=float).ravel(); y = np.array([min(p['gl'], N - 1), min(p['gv'], N - 1)], dtype=float)
    es = float(v @ np.sqrt(((_HA - y) ** 2).sum(-1)) - 0.5 * v @ _DD @ v)
    vs = float((abs(y[0] - y[1]) ** 0.5 - v @ _VG) ** 2)
    return es, vs
def metricas(M, p, u):
    gl, gv = min(p['gl'], N - 1), min(p['gv'], N - 1); tot = p['gl'] + p['gv']; y3 = res(p)
    c3 = [0.0, 0.0, 0.0]; o25 = bt = 0.0; Tt = [0.0] * (2 * N)
    for h in range(N):
        for a in range(N):
            x = M[h][a]; c3[clase(h, a)] += x; Tt[h + a] += x
            if h + a >= 3: o25 += x
            if h and a: bt += x
    s = crps = 0.0; Fc = []
    for k in range(2 * N): s += Tt[k]; Fc.append(s); crps += (s - (1 if tot <= k else 0)) ** 2
    y = min(tot, 2 * N - 1); es, vs = conjuntas(M, p)
    return dict(energy=es, variogram=vs, b1x2=sum((c3[i] - (i == y3)) ** 2 for i in range(3)), o25=(o25 - (tot >= 3)) ** 2,
                btts=(bt - (p['gl'] > 0 and p['gv'] > 0)) ** 2, ll=-math.log(max(M[gl][gv], 1e-12)), crps=crps,
                pit=(Fc[y - 1] if y > 0 else 0) + u * Tt[y])
# ---------- calibración de conteos en línea (ad-count-calibration, candidato): factor por liga = goles reales /
# goles esperados del v2 en los últimos W partidos YA JUGADOS de esa liga, encogido hacia 1 (S partidos de peso)
W, S = 200, 100
cal_hist = defaultdict(list); KCAL = {}
for _, G in groupby(FN, key=lambda p: p['f']):
    G = list(G)
    for p in G:
        Hc = cal_hist[p['c']][-W:]
        KCAL[p['id']] = (sum(x[0] for x in Hc) + S * 2.7) / (sum(x[1] for x in Hc) + S * 2.7) if Hc else 1.0
    for p in G:
        m0 = p.get('m') or {}
        if m0.get('eh') is not None: cal_hist[p['c']].append((p['gl'] + p['gv'], m0['eh'] + m0['ea']))
rng = random.Random(20261221); filas = []
for p in FN:
    kcal = KCAL[p['id']]
    m = p.get('m') or {}
    if p['f'] < CORTE or 'e' not in m or m.get('eh') is None or m.get('lh') is None or p['id'] not in base: continue
    if pre[p['id']]['nl'] < 10 or pre[p['id']]['nv'] < 10: continue
    el = eloA(p); t4060 = [.4 * x + .6 * y for x, y in zip([m['p1'], m['px'], m['p2']], el)]; s4 = sum(t4060); t4060 = [x / s4 for x in t4060]
    A = matriz(m['eh'], m['ea'], m['e'], 'v2'); B = matriz(m['lh'], m['la'], t4060, '4060'); C = matriz(m['eh'] * kcal, m['ea'] * kcal, m['e'], 'v2cal')
    if not A or not B or not C: continue
    u = rng.random(); bo, bb = base[p['id']]
    fila = dict(sem=dt.date.fromisoformat(p['f'][:10]).isocalendar()[:2], c=p['c'],
                base=dict(o25=(bo - (p['gl'] + p['gv'] >= 3)) ** 2, btts=(bb - (p['gl'] > 0 and p['gv'] > 0)) ** 2))
    for nom, (q, r) in (('v2', A), ('4060', B), ('v2cal', C)):
        fila[nom + '_q'] = metricas(q, p, u); fila[nom + '_r'] = metricas(r, p, u)
    filas.append(fila)
sem = defaultdict(list)
for f in filas: sem[f['sem']].append(f)
BL = list(sem.values())
def media(L, g, k): return sum(f[g][k] for f in L) / len(L)
def comparar(g1, g0, k, L=None, reps=1000, semilla=20261222):
    L = L or filas; rb = random.Random(semilla)
    d0 = media(L, g1, k) - media(L, g0, k)
    bl = defaultdict(list)
    for f in L: bl[f['sem']].append(f)
    B_ = list(bl.values()); bs = []
    for _ in range(reps):
        X = [f for b in (rb.choice(B_) for _ in B_) for f in b]
        bs.append(media(X, g1, k) - media(X, g0, k))
    bs.sort()
    return dict(dif=round(d0, 5), ic95=[round(bs[int(.025 * reps)], 5), round(bs[int(.975 * reps) - 1], 5)])
K = ('b1x2', 'o25', 'btts', 'll', 'crps', 'energy', 'variogram')
out = dict(generado=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), estado='SOMBRA: diagnóstico, no promovido', version='reconciliacion-sombra v3.1',
           corte_v2=CORTE, n_evaluados=len(filas), semanas=len(BL), abstenciones=dict(abst), cola_max_fuera_malla=cola_max,
           incoherencia_1x2_pp={k: dict(mediana=round(sorted(v)[len(v) // 2], 2), p90=round(sorted(v)[int(.9 * len(v))], 2), max=round(max(v), 2)) for k, v in inc.items()},
           medias={g: {k: round(media(filas, g, k), 6) for k in K} for g in ('v2_q', 'v2_r', '4060_q', '4060_r', 'v2cal_r')},
           base_liga={k: round(media(filas, 'base', k), 6) for k in ('o25', 'btts')},
           r_menos_q={cfg: {k: comparar(cfg + '_r', cfg + '_q', k) for k in K} for cfg in ('v2', '4060')},
           v2r_menos_4060r={k: comparar('v2_r', '4060_r', k) for k in K},
           v2r_menos_base={k: comparar('v2_r', 'base', k) for k in ('o25', 'btts')},
           v2calr_menos_v2r={k: comparar('v2cal_r', 'v2_r', k) for k in K},
           v2calr_menos_base={k: comparar('v2cal_r', 'base', k) for k in ('o25', 'btts')})
pl = defaultdict(list)
for f in filas: pl[f['c']].append(f)
out['por_liga'] = {c: dict(n=len(L), ll_r_menos_q=comparar('v2_r', 'v2_q', 'll', L, 300), o25_r_menos_q=comparar('v2_r', 'v2_q', 'o25', L, 300))
                   for c, L in sorted(pl.items()) if len(L) >= 150}
out['pit_total_goles_deciles'] = {g: [sum(1 for f in filas if min(9, int(f[g]['pit'] * 10)) == d) for d in range(10)] for g in ('v2_q', 'v2_r', '4060_r', 'v2cal_r')}
out['nota'] = 'menor es mejor; energy (euclídea, beta 1) y variogram (p 0,5) fijados antes de mirar; dif = primero menos segundo; IC por bootstrap de semanas; por liga 300 réplicas; PIT con semilla 20261221'
json.dump(out, open(sys.argv[2], 'w') if len(sys.argv) > 2 else sys.stdout, ensure_ascii=False, indent=1)
