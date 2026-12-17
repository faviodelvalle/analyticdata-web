#!/usr/bin/env python3
"""Registro de errores de lo PUBLICADO (orden 001 punto 15, orden 006): fallos de alta confianza, con etiquetas objetivas.

Fallo de alta confianza = predicción publicada y resuelta con p >= 0,70 que no se cumplió, o p <= 0,30 que sí se cumplió.
Clasificación (sin inventar causas):
  - "variabilidad": la banda de esa probabilidad está DENTRO del IC 95 % en la validación; el fallo es compatible con la probabilidad.
  - "posible exceso de confianza": la banda está FUERA del IC 95 %; el modelo se pasa en ese rango.
  - "muestra chica": la banda tiene menos de 20 predicciones; no se puede decir cuál de las dos.
Las causas de contexto (lesiones, rotaciones, expulsiones) quedan s/d hasta que se guarden alineaciones y eventos.
Uso: python3 herramientas/registro_errores.py [carpeta_export] [salida.json]
"""
import csv, json, os, sys, collections

EXP = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/analyticdata-web/export/ad_databank_2026-12-12'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'data', 'modelos', 'registro_errores.json')
rd = lambda f: list(csv.DictReader(open(os.path.join(EXP, f), encoding='utf-8')))
PS = {r['prediction_id']: r for r in rd('prediction_snapshots.csv')}
VB = json.load(open(os.path.join(EXP, 'validacion_bandas.json'), encoding='utf-8'))['publicadas']['global']['bandas']


def banda(p):
    for b in VB:
        a, c = [float(x) / 100 for x in b['banda'].replace(' %', '').split('-')]
        if a <= p < c or (c >= 1 and p >= a):
            return b
    return None


E, total = [], 0
for o in rd('outcome_settlements.csv'):
    if o['settlement_status'] != 'resolved':
        continue
    total += 1
    s = PS[o['prediction_id']]; p = float(s['original_probability']); y = int(o['observed_outcome'])
    if not ((p >= .7 and y == 0) or (p <= .3 and y == 1)):
        continue
    conf = p if p >= .5 else 1 - p  # confianza en lo que NO pasó
    b = banda(p)
    cat = 'muestra chica' if not b or b['n'] < 20 else ('variabilidad' if b['dentro'] else 'posible exceso de confianza')
    E.append(dict(partido=o['match_id'], mercado='1X2' if s['event_type'] == '1x2' else s['event_type'], seleccion=s['event_selection'], linea=s['event_threshold'] or None,
                  competicion=s['competition_id'], fecha=s['predicted_at'][:10], probabilidad=p, se_cumplio=bool(y), resultado=o['observed_value'],
                  confianza_contraria=round(conf, 4), banda=b['banda'] if b else None, banda_n=b['n'] if b else 0, categoria=cat, causa_contexto='s/d'))
E.sort(key=lambda e: (-e['confianza_contraria'], e['fecha']))
for i, e in enumerate(E, 1):
    e['id'] = 'ERR-%04d' % i
out = dict(definicion='Predicción publicada con p >= 70 % que no se cumplió, o p <= 30 % que sí se cumplió.',
           resueltas=total, fallos=len(E), por_categoria=dict(collections.Counter(e['categoria'] for e in E)),
           por_mercado=dict(collections.Counter(e['mercado'] for e in E)), errores=E,
           nota='Las causas de contexto quedan s/d hasta guardar alineaciones y eventos de los partidos terminados.')
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(total, 'resueltas ·', len(E), 'fallos de alta confianza ·', out['por_categoria'], out['por_mercado'])
