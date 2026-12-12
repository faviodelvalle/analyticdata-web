"""AD Mathematical Consistency Engine v0 y AD Model Agreement v0 (orden 006, puntos 6 y 7). 12-dic-2026.
Uso: python3 -I herramientas/coherencia.py <carpeta_export>
Revisa lo PUBLICADO (prediction_snapshots.csv): probabilidades en [0,1], 1X2 que suma 1, umbrales monótonos
(más de 1,5 no puede superar a más de 0,5), 1.er tiempo no mayor que el partido para el mismo umbral.
Mide el acuerdo entre los modelos A y E del backtest (rango entre modelos ≠ intervalo de confianza)."""
import csv, json, os, statistics, sys
from collections import defaultdict
D = sys.argv[1]
PS = list(csv.DictReader(open(os.path.join(D, 'prediction_snapshots.csv'), encoding='utf-8')))
hall, n_chk = [], defaultdict(int)
for r in PS:
    p = float(r['original_probability']); n_chk['rango'] += 1
    if not 0 <= p <= 1: hall.append(dict(tipo='fuera de [0,1]', id=r['prediction_id'], p=p))
# 1X2 por versión publicada
g = defaultdict(dict)
for r in PS:
    if r['event_type'] == '1x2': g[r['data_snapshot_id'] or r['prediction_id'].rsplit(':', 1)[0]][r['event_selection']] = float(r['original_probability'])
for k, v in g.items():
    if len(v) == 3:
        n_chk['1x2'] += 1; s = sum(v.values())
        if abs(s - 1) > 0.002: hall.append(dict(tipo='1X2 no suma 100 %', id=k, suma=round(s, 4)))
# umbrales "más de" dentro de cada partido y mercado (solo lo publicado, versión final)
L = defaultdict(list)
for r in PS:
    c = r['event_definition_id']
    if r['source_id'].endswith('lineas_previas.jsonl') and ':o:' in c:
        campo, cod = c.split('|', 1); per = cod.split(':')[0] if campo == 'g' else campo
        L[(r['match_id'], campo, per)].append((float(cod.split(':')[-1]), float(r['original_probability']), r['prediction_id']))
for k, v in L.items():
    v.sort()
    for (l1, p1, i1), (l2, p2, i2) in zip(v, v[1:]):
        n_chk['umbrales'] += 1
        if p2 > p1 + 1e-9: hall.append(dict(tipo='umbral más alto con más probabilidad', partido=k[0], mercado=k[1] + ':' + k[2], linea_baja=l1, p_baja=p1, linea_alta=l2, p_alta=p2))
# 1.er tiempo ≤ partido completo para el mismo umbral
for (m, campo, per), v in L.items():
    if campo == 'g' and per == 'H1':
        T = {l: p for l, p, _ in L.get((m, 'g', 'T'), [])}
        for l, p, _ in v:
            if l in T:
                n_chk['periodos'] += 1
                if p > T[l] + 1e-9: hall.append(dict(tipo='1.er tiempo mayor que el partido', partido=m, linea=l, p_h1=p, p_total=T[l]))
# acuerdo entre modelos A y E (backtest reconstruido)
acu = None; bt = os.path.join(D, 'backtest_reconstructed_1x2.csv')
if os.path.exists(bt):
    M = defaultdict(dict)
    for r in csv.DictReader(open(bt, encoding='utf-8')): M[r['match_id']][r['model']] = (float(r['p_home']), float(r['p_draw']), float(r['p_away']), r['outcome'])
    dif = [max(abs(a - b) for a, b in zip(x['A'][:3], x['E'][:3])) for x in M.values() if 'A' in x and 'E' in x]
    grande = [x for x in M.values() if 'A' in x and 'E' in x and max(abs(a - b) for a, b in zip(x['A'][:3], x['E'][:3])) >= 0.10]
    def brier(xs, k): return sum(sum((q - (1 if x[k][3] == 'HDA'[i] else 0)) ** 2 for i, q in enumerate(x[k][:3])) for x in xs) / len(xs) if xs else None
    acu = dict(partidos=len(dif), diferencia_max_media_pp=round(100 * statistics.mean(dif), 2), mediana_pp=round(100 * statistics.median(dif), 2),
               p90_pp=round(100 * sorted(dif)[int(.9 * len(dif))], 2), con_desacuerdo_10pp=len(grande),
               brier3_en_desacuerdo={'A': round(brier(grande, 'A'), 4), 'E': round(brier(grande, 'E'), 4)} if grande else None,
               nota='El rango entre modelos muestra desacuerdo, no es un intervalo de confianza.')
out = dict(chequeos=dict(n_chk), hallazgos=hall, n_hallazgos=len(hall), acuerdo_modelos=acu)
json.dump(out, open(os.path.join(D, 'coherencia.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(dict(chequeos=dict(n_chk), n_hallazgos=len(hall), primeros=hall[:8], acuerdo=acu), ensure_ascii=False, indent=1))
