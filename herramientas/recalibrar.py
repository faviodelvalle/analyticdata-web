#!/usr/bin/env python3
"""Recalibración EXPERIMENTAL (orden 004 punto 9 y orden 006): isotónica (PAV) por resultado sobre el backtest reconstruido.
No toca ningún modelo publicado ni lo activa. Sirve para decidir si vale la pena llevarle a FAVIO un candidato E calibrado.

Walk-forward simple: se ajusta con los partidos ANTERIORES al corte y se mide solo en los posteriores.
Uso: python3 herramientas/recalibrar.py [backtest.csv] [corte AAAA-MM-DD] [salida.json]
"""
import csv, json, sys, math, os, collections

SRC = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/analyticdata-web/export/ad_databank_2026-12-12/backtest_reconstructed_1x2.csv'
CORTE = sys.argv[2] if len(sys.argv) > 2 else '2026-02-26'
OUT = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), '..', 'data', 'modelos', 'recalibracion_experimental.json')
CORTES = [0, .1, .2, .3, .4, .5, .6, .7, .75, .8, .85, .9, .95, 1.0001]


def pav(xs, ys):
    """isotónica creciente: devuelve lista de (x_max, valor) por bloque"""
    b = []
    for x, y in sorted(zip(xs, ys)):
        b.append([x, y, 1])
        while len(b) > 1 and b[-2][1] / b[-2][2] >= b[-1][1] / b[-1][2]:
            x2, s2, n2 = b.pop(); b[-1][0] = x2; b[-1][1] += s2; b[-1][2] += n2
    return [(x, s / n) for x, s, n in b]


def aplicar(f, p):
    for x, v in f:
        if p <= x:
            return v
    return f[-1][1]


def wilson(k, n, z=1.96):
    if not n:
        return [None, None]
    p = k / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; m = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(c - m, 4), round(c + m, 4)]


def metricas(F):
    """F: lista de (probs[3], outcome) → Brier de 3 resultados, log loss y bandas por resultado"""
    br = ll = 0; B = collections.defaultdict(lambda: [0, 0, 0.0])
    for p, o in F:
        y = [1 if o == s else 0 for s in 'HDA']
        br += sum((a - b) ** 2 for a, b in zip(p, y)); ll -= math.log(max(1e-9, p['HDA'.index(o)]))
        for a, b in zip(p, y):
            i = next(j for j in range(len(CORTES) - 1) if CORTES[j] <= a < CORTES[j + 1]); B[i][0] += 1; B[i][1] += b; B[i][2] += a
    bandas = []
    for i in sorted(B):
        n, k, s = B[i]; ic = wilson(k, n)
        bandas.append(dict(banda=f'{round(100 * CORTES[i])}-{min(100, round(100 * CORTES[i + 1]))} %', n=n, si=k, prob_media=round(s / n, 4), frecuencia=round(k / n, 4),
                           desvio_pp=round(100 * (k / n - s / n), 1), ic95=ic, dentro=ic[0] <= s / n <= ic[1]))
    return dict(partidos=len(F), brier=round(br / len(F), 4), logloss=round(ll / len(F), 4), bandas=bandas, bandas_fuera=[b['banda'] for b in bandas if not b['dentro']])


P = collections.defaultdict(dict)
for r in csv.DictReader(open(SRC, encoding='utf-8')):
    P[(r['match_id'], r['kickoff_utc'][:10])][r['model']] = ([float(r['p_home']), float(r['p_draw']), float(r['p_away'])], r['outcome'])
res = dict(experimental=True, activo=False, metodo='isotónica (PAV) por resultado renormalizada, y temperatura de un parámetro', corte=CORTE,
           regla='Se ajusta solo con partidos anteriores al corte y se mide en los posteriores. No se publica ni se activa sin la aprobación de FAVIO.', modelos={})
for M in ('A', 'E'):
    tr = [(v[M][0], v[M][1]) for (mid, f), v in P.items() if M in v and f < CORTE]
    te = [(v[M][0], v[M][1]) for (mid, f), v in P.items() if M in v and f >= CORTE]
    fs = [pav([p[i] for p, o in tr], [1 if o == 'HDA'[i] else 0 for p, o in tr]) for i in range(3)]
    cal = []
    for p, o in te:
        q = [max(1e-4, aplicar(fs[i], p[i])) for i in range(3)]; s = sum(q); cal.append(([x / s for x in q], o))
    # temperatura: un solo parámetro t (p**t renormalizado), elegido por log loss en el entrenamiento; se sobreajusta mucho menos que la isotónica
    tem = lambda p, t: [x ** t / sum(y ** t for y in p) for x in p]
    llt = lambda F, t: -sum(math.log(max(1e-9, tem(p, t)['HDA'.index(o)])) for p, o in F)
    t = min([x / 100 for x in range(60, 161, 2)], key=lambda t: llt(tr, t))
    res['modelos'][M] = dict(entrenamiento=len(tr), sin_recalibrar=metricas(te), recalibrado=metricas(cal),
                             temperatura=dict(t=t, **metricas([(tem(p, t), o) for p, o in te])))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for M, v in res['modelos'].items():
    a, b = v['sin_recalibrar'], v['recalibrado']
    c = v['temperatura']; print(M, 'temperatura t =', c['t'], '| Brier', c['brier'], '| LL', c['logloss'], '| fuera', c['bandas_fuera'])
    print(M, 'entrena', v['entrenamiento'], 'prueba', a['partidos'], '| Brier', a['brier'], '→', b['brier'], '| LL', a['logloss'], '→', b['logloss'], '| fuera', a['bandas_fuera'], '→', b['bandas_fuera'])
