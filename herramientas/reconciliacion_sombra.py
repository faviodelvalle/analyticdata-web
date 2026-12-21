"""AD Hybrid Distribution Reconciliation, en SOMBRA (Research Lab 014). 21-dic-2026.
Uso: python3 -I herramientas/reconciliacion_sombra.py [data/partidos.json] [salida.json]
No toca producción ni lo publicado. Para cada partido con 1X2 v2 (p.m.e) y goles esperados (eh, ea):
  q(h,a) = Poisson(eh) x Poisson(ea) en malla 0..15 (se registra la masa de cola fuera de la malla);
  m_c = masa de q en local / empate / visita; t_c = 1X2 v2 (lo que se publica);
  r(h,a) = q(h,a) * t_c / m_c  (proyección de mínima KL que conserva q dentro de cada clase).
  m_c = 0 con t_c > 0: abstención registrada, sin epsilon.
Evalúa SOLO partidos terminados posteriores al corte del v2 (sus parámetros se ajustaron antes): Brier de más de 2,5 y
de ambos marcan, log loss del marcador exacto, CRPS discreto y PIT aleatorizado (semilla fija) del total de goles.
Intervalos por bootstrap de bloques por semana (semilla fija). Es un diagnóstico, no una promoción."""
import json, math, sys, random, datetime as dt
from collections import defaultdict
F = sys.argv[1] if len(sys.argv) > 1 else 'data/partidos.json'
D = json.load(open(F)); P = D['partidos']; CORTE = D.get('modelo_v2', {}).get('corte', '2025-07-01')
N = 16
def pois(l):
    o, t = [], math.exp(-l)
    for k in range(N): o.append(t); t *= l / (k + 1)
    return o
def clase(h, a): return 0 if h > a else 1 if h == a else 2
rng = random.Random(20261221)
filas, abst, cola_max, inc = [], 0, 0.0, []
for p in P:
    m = p.get('m') or {}
    if 'e' not in m or m.get('eh') is None: continue
    a_, b_ = pois(m['eh']), pois(m['ea'])
    q = [[a_[h] * b_[a] for a in range(N)] for h in range(N)]
    masa = sum(map(sum, q)); cola_max = max(cola_max, 1 - masa)
    q = [[x / masa for x in f] for f in q]
    mc = [0.0, 0.0, 0.0]
    for h in range(N):
        for a in range(N): mc[clase(h, a)] += q[h][a]
    t = m['e']
    if any(mc[c] == 0 and t[c] > 0 for c in range(3)): abst += 1; continue
    inc.append(100 * max(abs(mc[c] - t[c]) for c in range(3)))
    r = [[q[h][a] * (t[clase(h, a)] / mc[clase(h, a)] if mc[clase(h, a)] > 0 else 0) for a in range(N)] for h in range(N)]
    if p.get('st') != 'FINISHED' or p.get('gl') is None or p['f'] < CORTE: continue
    gl, gv = min(p['gl'], N - 1), min(p['gv'], N - 1); tot = p['gl'] + p['gv']
    u = rng.random(); sem = dt.date.fromisoformat(p['f'][:10]).isocalendar()[:2]
    fila = dict(sem=sem, c=p['c'])
    for nom, M in (('q', q), ('r', r)):
        o25 = sum(M[h][a] for h in range(N) for a in range(N) if h + a >= 3)
        bt = sum(M[h][a] for h in range(1, N) for a in range(1, N))
        T = [0.0] * (2 * N)
        for h in range(N):
            for a in range(N): T[h + a] += M[h][a]
        Fc, s, crps = [], 0.0, 0.0
        for k in range(2 * N): s += T[k]; Fc.append(s); crps += (s - (1 if tot <= k else 0)) ** 2
        y = min(tot, 2 * N - 1); pit = (Fc[y - 1] if y > 0 else 0) + u * T[y]
        fila[nom] = dict(o25=(o25 - (tot >= 3)) ** 2, btts=(bt - (p['gl'] > 0 and p['gv'] > 0)) ** 2,
                         ll=-math.log(max(M[gl][gv], 1e-12)), crps=crps, pit=pit)
    filas.append(fila)
def media(k, nom, L): return sum(f[nom][k] for f in L) / len(L)
sem = defaultdict(list)
for f in filas: sem[f['sem']].append(f)
B = list(sem.values()); rb = random.Random(20261222)
res = {}
for k in ('o25', 'btts', 'll', 'crps'):
    d0 = media(k, 'r', filas) - media(k, 'q', filas); bs = []
    for _ in range(1000):
        L = [f for b in (rb.choice(B) for _ in B) for f in b]
        bs.append(media(k, 'r', L) - media(k, 'q', L))
    bs.sort()
    res[k] = dict(q=round(media(k, 'q', filas), 6), r=round(media(k, 'r', filas), 6), dif_r_menos_q=round(d0, 5), ic95=[round(bs[25], 5), round(bs[974], 5)])
hist = {nom: [0] * 10 for nom in ('q', 'r')}
for f in filas:
    for nom in ('q', 'r'): hist[nom][min(9, int(f[nom]['pit'] * 10))] += 1
inc.sort()
out = dict(generado=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), estado='SOMBRA: diagnóstico, no promovido', corte_v2=CORTE,
           n_partidos_con_v2=len(inc) + abst, abstenciones=abst, cola_max_fuera_malla=cola_max,
           incoherencia_1x2_pp=dict(mediana=round(inc[len(inc) // 2], 2), p90=round(inc[int(.9 * len(inc))], 2), max=round(inc[-1], 2)),
           n_evaluados=len(filas), semanas=len(B), metricas=res, pit_total_goles_deciles=hist,
           nota='menor es mejor en todas; IC por bootstrap de semanas (1.000, semilla 20261222); PIT con semilla 20261221')
json.dump(out, open(sys.argv[2], 'w') if len(sys.argv) > 2 else sys.stdout, ensure_ascii=False, indent=1)
