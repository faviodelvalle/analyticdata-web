#!/usr/bin/env python3
"""Agrega las fotos por minuto del en vivo a una exportación de exportar_databank.py (V15, 30-dic-2026).

Uso: python3 -I herramientas/exportar_fotos_vivo.py <carpeta de la exportación>
Lee solo la tabla pública vivo_af_hist (0 consultas al proveedor) con la clave publicable de la web. Un dato que falta queda vacío.
"""
import csv, hashlib, json, os, re, sys, urllib.request
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = sys.argv[1]
cfg = open(os.path.join(RAIZ, 'cuentas-config.js'), encoding='utf-8').read()
URL, K = re.search(r"url: '([^']+)", cfg)[1], re.search(r"clave: '([^']+)", cfg)[1]
filas, n = [], 0
while True:
    r = urllib.request.Request(f'{URL}/rest/v1/vivo_af_hist?select=id,minuto,gl,gv,stats,t&order=id,minuto&limit=1000&offset={n}', headers={'apikey': K})
    x = json.load(urllib.request.urlopen(r, timeout=60)); filas += x; n += len(x)
    if len(x) < 1000: break
tipos = sorted({s[0] for f in filas for s in f.get('stats') or []})
with open(os.path.join(SAL, 'live_snapshots.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.writer(fh); w.writerow(['match_id', 'minute', 'received_at_utc', 'home_goals', 'away_goals', 'origin'] + [f'{t}|{l}' for t in tipos for l in ('home', 'away')])
    for f in filas:
        s = {z[0]: z[1:3] for z in f.get('stats') or []}
        w.writerow([f"af:{f['id']}", f['minuto'], f['t'], f['gl'], f['gv'], 'observado'] + [v for t in tipos for v in (s.get(t) or [None, None])])
J = lambda a: os.path.join(SAL, a)
d = json.load(open(J('data_dictionary.json'), encoding='utf-8'))
d['live_snapshots.csv'] = ('Una fila por partido y minuto tal como la recibió el servidor (API-Football), últimos 14 días. received_at_utc es la hora de recepción. '
                           'Las estadísticas son ACUMULADAS hasta ese minuto, también la posesión. origin = observado: ni reconstruido ni simulado. Vacío = sin dato.')
json.dump(d, open(J('data_dictionary.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
m = json.load(open(J('export_manifest.json'), encoding='utf-8'))
for a in ('live_snapshots.csv', 'data_dictionary.json'):
    b = open(J(a), 'rb').read(); m['files'][a] = {'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}
json.dump(m, open(J('export_manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(filas), 'fotos de', len({f['id'] for f in filas}), 'partidos ·', len(tipos), 'estadísticas')
