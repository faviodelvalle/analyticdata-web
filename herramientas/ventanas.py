"""Comparación de ventanas históricas fuera de muestra (orden 006, punto 12). 12-dic-2026.
Uso: python3 -I herramientas/ventanas.py [salida.json]
Para cada partido terminado (data/partidos.json), estima "más de 2,5 goles" y "ambos marcan" con la frecuencia de los
últimos N partidos de cada equipo ANTES de esa fecha (sin información futura). Todas las ventanas se miden sobre el MISMO
conjunto de partidos (los dos equipos con al menos --min previos; 50 por defecto, 100 da muy pocos partidos), para que la comparación sea válida.
Ventanas: 5, 10, 20, 30, 50, 100; también la versión regularizada hacia el promedio de la liga (peso k = 10).
Es un backtest reconstruido: no son predicciones publicadas."""
import json, math, os, sys
from collections import defaultdict
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = sorted([p for p in json.load(open(os.path.join(RAIZ, 'data/partidos.json'), encoding='utf-8'))['partidos'] if p.get('st') == 'FINISHED' and p.get('gl') is not None], key=lambda p: (p['f'], p['id']))
EV = {'mas_2_5': lambda p: p['gl'] + p['gv'] > 2.5, 'ambos_marcan': lambda p: p['gl'] > 0 and p['gv'] > 0}
MIN = int(next((a.split('=')[1] for a in sys.argv if a.startswith('--min=')), 50))
VENT = [v for v in [5, 10, 20, 30, 50, 100] if v <= MIN]; K = 10
hist = defaultdict(list)          # equipo -> lista de (resultado por evento) en orden
liga = defaultdict(lambda: defaultdict(lambda: [0, 0]))   # liga -> evento -> [sí, n] acumulado ANTES
filas = []
for p in P:
    H, A = hist[p['l']], hist[p['v']]
    if len(H) >= MIN and len(A) >= MIN:
        r = {'id': p['id'], 'c': p['c'], 'f': p['f']}
        for e, f in EV.items():
            y = 1 if f(p) else 0; s, n = liga[p['c']][e]; base = s / n if n else 0.5
            r[e] = {'y': y, 'base': base}
            for N in VENT:
                a = sum(x[e] for x in H[-N:]); b = sum(x[e] for x in A[-N:])
                r[e][N] = (a + b) / (2 * N)
                r[e]['r%d' % N] = (a + b + K * base) / (2 * N + K)     # regularizada
        filas.append(r)
    for t in (p['l'], p['v']): hist[t].append({e: 1 if f(p) else 0 for e, f in EV.items()})
    for e, f in EV.items(): liga[p['c']][e][0] += 1 if f(p) else 0; liga[p['c']][e][1] += 1
br = lambda xs: sum((q - y) ** 2 for q, y in xs) / len(xs)
ll = lambda xs: -sum(math.log(min(1 - 1e-9, max(1e-9, q if y else 1 - q))) for q, y in xs) / len(xs)
out = {'partidos': len(filas), 'desde': filas[0]['f'][:10] if filas else None, 'hasta': filas[-1]['f'][:10] if filas else None, 'regla': 'mismo conjunto de partidos para todas las ventanas; solo datos anteriores', 'eventos': {}}
for e in EV:
    t = {'promedio_de_la_liga': {'brier': round(br([(r[e]['base'], r[e]['y']) for r in filas]), 4)}}
    for N in VENT:
        t['ultimos_%d' % N] = {'brier': round(br([(r[e][N], r[e]['y']) for r in filas]), 4), 'logloss': round(ll([(r[e][N], r[e]['y']) for r in filas]), 4)}
        t['ultimos_%d_regularizada' % N] = {'brier': round(br([(r[e]['r%d' % N], r[e]['y']) for r in filas]), 4), 'logloss': round(ll([(r[e]['r%d' % N], r[e]['y']) for r in filas]), 4)}
    mejor = min(t, key=lambda k: t[k]['brier']); out['eventos'][e] = {'tabla': t, 'mejor': mejor, 'frecuencia': round(sum(r[e]['y'] for r in filas) / len(filas), 4)}
out['minimo_previos'] = MIN
ARG = [a for a in sys.argv[1:] if not a.startswith('--')]
if ARG: json.dump(out, open(ARG[0], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
