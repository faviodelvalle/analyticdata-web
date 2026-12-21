"""Calibración en línea del 1X2 por liga, en SOMBRA (Research Lab 014 + meta de FAVIO "subir la precisión"). 21-dic-2026.
Uso: python3 -I herramientas/calibracion_liga_sombra.py [data/partidos.json] [salida.json]
Pregunta: ¿el 1X2 v2 publicado (p.m.e) se equivoca de forma sistemática en alguna liga (más empates, más localía) y una
corrección en línea lo mejora fuera de muestra?
Candidato: para cada liga, con los últimos W partidos YA JUGADOS (kickoff estrictamente anterior) que tenían v2,
   f_c = (ocurridos_c + S·media_c) / (esperados_c + S·media_c),  c = local, empate, visitante
   t'_c ∝ t_c · f_c  (y se normaliza). S grande = casi sin corrección; S chico = corrige mucho.
Validación: partidos posteriores al corte del v2, partidos en dos mitades por fecha. W y S se eligen SOLO en la primera mitad
(grilla chica fijada antes de mirar) y se evalúan una vez en la segunda. IC 95 % por bootstrap de semanas (1.000, semilla fija).
Además, walk-forward mensual: W y S se eligen cada mes con todo lo anterior. No cambia nada de lo publicado."""
import json, math, sys, random, datetime as dt
from collections import defaultdict
from itertools import groupby

F = sys.argv[1] if len(sys.argv) > 1 else 'data/partidos.json'
D = json.load(open(F)); P = D['partidos']; CORTE = D.get('modelo_v2', {}).get('corte', '2025-07-01')
res = lambda p: 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2
FN = sorted([p for p in P if p.get('st') == 'FINISHED' and p.get('gl') is not None], key=lambda p: p['f'])
GW, GS = (100, 200, 380), (25, 50, 100, 200, 400)
hist = defaultdict(list); filas = []
for _, G in groupby(FN, key=lambda p: p['f']):
    G = list(G)
    for p in G:
        e = (p.get('m') or {}).get('e')
        if not e or p['f'] < CORTE: continue
        H = hist[p['c']]
        fac = {}
        for W in GW:
            X = H[-W:]
            if len(X) < 50: continue
            ocu = [sum(1 for x in X if x[0] == c) for c in range(3)]; esp = [sum(x[1][c] for x in X) for c in range(3)]
            med = [esp[c] / len(X) for c in range(3)]
            for S in GS: fac[(W, S)] = [(ocu[c] + S * med[c]) / (esp[c] + S * med[c]) for c in range(3)]
        filas.append(dict(p=p, e=e, fac=fac, sem=dt.date.fromisoformat(p['f'][:10]).isocalendar()[:2], mes=p['f'][:7]))
    for p in G:
        e = (p.get('m') or {}).get('e')
        if e: hist[p['c']].append((res(p), e))
def prob(f, k):
    if k is None or k not in f['fac']: return f['e']
    t = [f['e'][c] * f['fac'][k][c] for c in range(3)]; s = sum(t); return [x / s for x in t]
def pun(f, k):
    q = prob(f, k); y = res(f['p'])
    return dict(b=sum((q[c] - (c == y)) ** 2 for c in range(3)), ll=-math.log(max(q[y], 1e-12)))
GR = [None] + [(W, S) for W in GW for S in GS]
nom = lambda k: 'sin corrección' if k is None else f'W={k[0]} S={k[1]}'
filas = [f for f in filas if len(f['fac']) == len(GW) * len(GS)]   # mismo conjunto para todas las variantes
h = len(filas) // 2; A, B = filas[:h], filas[h:]
media = lambda L, k, m: sum(pun(f, k)[m] for f in L) / len(L)
ent = {nom(k): round(media(A, k, 'b'), 6) for k in GR}
kb = min(GR, key=lambda k: media(A, k, 'b'))
def comp(L, k1, k0, m, reps=1000, sem=20261225):
    rb = random.Random(sem); d = lambda X: sum(pun(f, k1)[m] - pun(f, k0)[m] for f in X) / len(X)
    bl = defaultdict(list)
    for f in L: bl[f['sem']].append(f)
    BL = list(bl.values()); bs = sorted(d([f for b in (rb.choice(BL) for _ in BL) for f in b]) for _ in range(reps))
    return dict(dif=round(d(L), 5), ic95=[round(bs[int(.025 * reps)], 5), round(bs[int(.975 * reps) - 1], 5)])
prueba = dict(n=len(B), desde=B[0]['p']['f'][:10], hasta=B[-1]['p']['f'][:10], elegido=nom(kb),
              brier=dict(actual=round(media(B, None, 'b'), 5), candidato=round(media(B, kb, 'b'), 5)),
              candidato_menos_actual=dict(brier=comp(B, kb, None, 'b'), logloss=comp(B, kb, None, 'll')))
# calibración del empate por bandas, actual contra candidato
for k, nm in ((None, 'actual'), (kb, 'candidato')):
    bd = defaultdict(lambda: [0, 0, 0.0])
    for f in B:
        q = prob(f, k)[1]; x = bd[min(9, int(q * 20))]; x[0] += 1; x[1] += res(f['p']) == 1; x[2] += q
    prueba['empate_bandas_' + nm] = {f'{5 * i}-{5 * i + 5} %': dict(n=v[0], predicho=round(100 * v[2] / v[0], 1), observado=round(100 * v[1] / v[0], 1)) for i, v in sorted(bd.items()) if v[0] >= 40}
pl = defaultdict(list)
for f in B: pl[f['p']['c']].append(f)
prueba['por_liga'] = {c: dict(n=len(L), brier=comp(L, kb, None, 'b', 300)) for c, L in sorted(pl.items()) if len(L) >= 100}
wf = []
for M in sorted({f['mes'] for f in B}):
    prev = [f for f in filas if f['mes'] < M]; cur = [f for f in B if f['mes'] == M]
    if len(prev) < 500 or len(cur) < 50: continue
    km = min(GR, key=lambda k: media(prev, k, 'b'))
    wf.append(dict(mes=M, n=len(cur), elegido=nom(km), dif=round(media(cur, km, 'b') - media(cur, None, 'b'), 5)))
tot = sum(x['n'] for x in wf)
prueba['walk_forward_mensual'] = dict(meses=wf, ponderado=round(sum(x['dif'] * x['n'] for x in wf) / tot, 5) if tot else None,
                                      meses_mejor=sum(x['dif'] < 0 for x in wf), de=len(wf))
out = dict(generado=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), estado='SOMBRA: candidato, no promovido',
           version='calibracion-liga-sombra v1', corte_v2=CORTE,
           entrenamiento=dict(n=len(A), desde=A[0]['p']['f'][:10], hasta=A[-1]['p']['f'][:10], grilla_brier=ent, elegido=nom(kb)),
           prueba=prueba, nota='menor es mejor; dif = candidato menos actual; W y S elegidos solo con la primera mitad (y cada mes con lo anterior)')
json.dump(out, open(sys.argv[2], 'w') if len(sys.argv) > 2 else sys.stdout, ensure_ascii=False, indent=1)
