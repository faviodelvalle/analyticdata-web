"""Primera validación empírica por bandas (órdenes 004 y 005). Lee la exportación de exportar_databank.py.
Uso: python3 -I herramientas/validar_bandas.py <carpeta_export>
Separa lo PUBLICADO de lo RECONSTRUIDO. Pendientes y anulados fuera del denominador. Wilson 95 %.
Cuenta predicciones y partidos únicos (las 3 salidas de un 1X2 o varias líneas del mismo partido no son independientes)."""
import csv, json, math, os, sys
from collections import defaultdict

D = sys.argv[1]
BANDAS = [(0, .1), (.1, .2), (.2, .3), (.3, .4), (.4, .5), (.5, .6), (.6, .7), (.7, .75), (.75, .8), (.8, .85), (.85, .9), (.9, .95), (.95, .98), (.98, .99), (.99, 1.0001)]
def wilson(k, n, z=1.96):
    if n == 0: return None
    f = k / n; d = 1 + z * z / n; c = (f + z * z / (2 * n)) / d; m = z * math.sqrt(f * (1 - f) / n + z * z / (4 * n * n)) / d
    return [max(0, c - m), min(1, c + m)]
def tabla(R):
    """R: lista de (p, y, match_id)"""
    out = []
    for a, b in BANDAS:
        S = [r for r in R if a <= r[0] < b]
        if not S: continue
        n = len(S); k = sum(r[1] for r in S); pm = sum(r[0] for r in S) / n; ic = wilson(k, n)
        out.append(dict(banda='%g-%g %%' % (100 * a, min(100, 100 * b)), n=n, partidos=len({r[2] for r in S}), si=k, no=n - k, prob_media=round(pm, 4), frecuencia=round(k / n, 4),
                        desvio_pp=round(100 * (k / n - pm), 1), ic95=[round(ic[0], 4), round(ic[1], 4)], dentro=ic[0] <= pm <= ic[1]))
    return out
def metr(R):
    if not R: return {}
    n = len(R); br = sum((p - y) ** 2 for p, y, _ in R) / n; ll = -sum(math.log(min(1 - 1e-12, max(1e-12, p if y else 1 - p))) for p, y, _ in R) / n
    base = sum(y for _, y, _ in R) / n; brb = sum((base - y) ** 2 for _, y, _ in R) / n
    return dict(n=n, partidos=len({m for *_, m in R}), brier=round(br, 4), logloss=round(ll, 4), brier_base_frecuencia=round(brb, 4), frecuencia_media=round(base, 4))

rd = lambda f: list(csv.DictReader(open(os.path.join(D, f), encoding='utf-8')))
PS = {r['prediction_id']: r for r in rd('prediction_snapshots.csv')}
OS = rd('outcome_settlements.csv')
pub = defaultdict(list); estados = defaultdict(lambda: defaultdict(int))
for o in OS:
    p = PS[o['prediction_id']]; fam = '1X2' if p['event_type'] == '1x2' else p['event_type']
    estados[fam][o['settlement_status']] += 1
    if o['settlement_status'] != 'resolved': continue
    pub[fam].append((float(p['original_probability']), int(o['observed_outcome']), o['match_id']))
todos_pub = [r for v in pub.values() for r in v]
res = {'publicadas': {'global': {'metricas': metr(todos_pub), 'bandas': tabla(todos_pub)},
                      'por_mercado': {k: {'estados': dict(estados[k]), 'metricas': metr(v), 'bandas': tabla(v)} for k, v in sorted(pub.items())}}}
bt = os.path.join(D, 'backtest_reconstructed_1x2.csv')
if os.path.exists(bt):
    R = defaultdict(list); RL = defaultdict(lambda: defaultdict(list))
    for r in csv.DictReader(open(bt, encoding='utf-8')):
        for k, c in (('H', 'p_home'), ('D', 'p_draw'), ('A', 'p_away')):
            t = (float(r[c]), 1 if r['outcome'] == k else 0, r['match_id']); R[r['model']].append(t); RL[r['model']][r['competition']].append(t)
    res['reconstruidas_backtest'] = {m: {'metricas': metr(v), 'bandas': tabla(v), 'por_liga': {c: metr(x) | {'bandas_altas': [b for b in tabla(x) if b['prob_media'] >= .6]} for c, x in sorted(RL[m].items())}} for m, v in sorted(R.items())}
json.dump(res, open(os.path.join(D, 'validacion_bandas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for k, v in res['publicadas']['por_mercado'].items(): print('PUB', k, v['estados'], v['metricas'])
print('PUB global', res['publicadas']['global']['metricas'])
for b in res['publicadas']['global']['bandas']: print('  ', b)
for m, v in res.get('reconstruidas_backtest', {}).items():
    print('BT', m, v['metricas'])
    for b in v['bandas']: print('  ', b)
