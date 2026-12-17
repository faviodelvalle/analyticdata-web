#!/usr/bin/env python3
"""Panel de modelos de la orden 006 (Adaptive Model Intelligence) para #admin-modelos.

Junta en data/modelos/panel_006.json, con números agregados y propios (sin datos de terceros fila por fila):
  - validación por bandas de lo PUBLICADO (validacion_bandas.json)
  - backtest RECONSTRUIDO de A y E por bandas y por liga (siempre aparte de lo publicado)
  - acuerdo A vs E por partido: histograma de la diferencia máxima y Brier donde discrepan (backtest_reconstructed_1x2.csv)
  - coherencia matemática (coherencia.json) y ventanas históricas (ventanas.json)
  - registro de versiones (model_versions.json)

Uso: python3 herramientas/panel_modelos.py [carpeta_export] [salida]
Por defecto lee la última exportación de los project files.
"""
import csv, json, sys, os, collections, datetime

EXP = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/analyticdata-web/export/ad_databank_2026-12-12'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'data', 'modelos', 'panel_006.json')
J = lambda f: json.load(open(os.path.join(EXP, f), encoding='utf-8'))

val, coh, ven, mv = J('validacion_bandas.json'), J('coherencia.json'), J('ventanas.json'), J('model_versions.json')


def flaco(b):
    return {k: b[k] for k in ('banda', 'n', 'partidos', 'si', 'prob_media', 'frecuencia', 'desvio_pp', 'ic95', 'dentro')}


pub = val['publicadas']
publicado = dict(metricas=pub['global']['metricas'], bandas=[flaco(b) for b in pub['global']['bandas']],
                 por_mercado={m: dict(metricas=d['metricas'], fuera=[b['banda'] for b in d['bandas'] if not b['dentro']])
                              for m, d in pub['por_mercado'].items()})
bt = {}
for k, d in val['reconstruidas_backtest'].items():
    bt[k] = dict(metricas=d['metricas'], bandas=[flaco(b) for b in d['bandas']],
                 por_liga={l: {x: v[x] for x in ('n', 'partidos', 'brier', 'logloss', 'brier_base_frecuencia')} for l, v in d['por_liga'].items()})

# acuerdo A vs E partido a partido (mismo partido, mismo horizonte: antes del inicio)
P = collections.defaultdict(dict)
with open(os.path.join(EXP, 'backtest_reconstructed_1x2.csv'), encoding='utf-8') as f:
    for r in csv.DictReader(f):
        P[r['match_id']][r['model']] = ([float(r['p_home']), float(r['p_draw']), float(r['p_away'])], r['outcome'], r['competition'])
cortes = [0, 2, 4, 6, 8, 10, 15, 100]
hist = [0] * (len(cortes) - 1)
por_tramo = [dict(n=0, bA=0.0, bE=0.0) for _ in hist]
por_liga = collections.defaultdict(lambda: dict(n=0, dif=0.0, grandes=0))
for mid, m in P.items():
    if 'A' not in m or 'E' not in m:
        continue
    (a, o, c), (e, _, _) = m['A'], m['E']
    d = 100 * max(abs(x - y) for x, y in zip(a, e))
    i = next(j for j in range(len(hist)) if cortes[j] <= d < cortes[j + 1])
    hist[i] += 1
    y = [1 if o == s else 0 for s in 'HDA']
    t = por_tramo[i]; t['n'] += 1
    t['bA'] += sum((p - q) ** 2 for p, q in zip(a, y)); t['bE'] += sum((p - q) ** 2 for p, q in zip(e, y))
    L = por_liga[c]; L['n'] += 1; L['dif'] += d; L['grandes'] += d >= 10
acuerdo = dict(coh['acuerdo_modelos'])
acuerdo['tramos'] = [dict(desde=cortes[j], hasta=cortes[j + 1] if cortes[j + 1] < 100 else None, partidos=hist[j],
                          brierA=round(por_tramo[j]['bA'] / por_tramo[j]['n'], 4) if por_tramo[j]['n'] else None,
                          brierE=round(por_tramo[j]['bE'] / por_tramo[j]['n'], 4) if por_tramo[j]['n'] else None) for j in range(len(hist))]
acuerdo['por_liga'] = {l: dict(partidos=v['n'], dif_media_pp=round(v['dif'] / v['n'], 2), con_10pp=v['grandes']) for l, v in sorted(por_liga.items())}

import subprocess
try:
    LOG = subprocess.run(['git', 'log', '--format=%h|%ad|%s', '--date=short', '-40', '--', 'herramientas', 'motor-probabilidad.js', 'data/registro_modelo.json', 'conjunto.js'],
                         capture_output=True, text=True, cwd=os.path.join(os.path.dirname(__file__), '..')).stdout.strip().splitlines()
    auditoria = [dict(zip(('commit', 'fecha', 'cambio'), l.split('|', 2))) for l in LOG if not l.split('|', 2)[-1].startswith('Datos ')][:10]
except Exception:
    auditoria = []
out = dict(
    generado=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'),
    fuente='Exportación interna ' + os.path.basename(EXP.rstrip('/')),
    reglas=['Lo publicado y lo reconstruido (backtest) van siempre por separado.',
            'Un modelo nuevo pasa a producción solo con la aprobación de FAVIO.',
            'Las bandas usan intervalo de Wilson al 95 %; pendientes y anuladas fuera del denominador.'],
    publicado=publicado, backtest=bt, acuerdo=acuerdo,
    coherencia=dict(chequeos=coh['chequeos'], hallazgos=coh['n_hallazgos']),
    ventanas=ven, versiones=mv, auditoria=auditoria,
)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(OUT, os.path.getsize(OUT), 'bytes ·', sum(hist), 'partidos A/E ·', [h for h in hist])
