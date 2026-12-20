#!/usr/bin/env python3
"""Tabla de rendimiento por liga (informe L8 / V6 CH-028).

Lee el registro propio de partidos (crudo/apifootball/historia/partidos.json, que arma
build/api_football_historia.py) y escribe data/ligas_rendimiento.json con, por liga y temporada:
partidos registrados, goles por partido, % de local / empate / visitante, más de 2,5, ambos marcan,
goles del 1.er tiempo, córners, tarjetas y xG por partido, y goles por tramo de 15 minutos.

Reglas:
- Solo partidos terminados (FT, AET, PEN). Los goles son a los 90' (gl90/gv90 si existen).
- Cada dato tiene su propio n: un partido sin estadísticas no cuenta como cero.
- Es una frecuencia histórica observada, no una probabilidad del modelo.
- 0 consultas a la API: usa lo que ya está guardado.

Uso: python3 -I herramientas/ligas_rendimiento.py <partidos.json> [data/ligas_rendimiento.json]
"""
import json
import os
import sys
from collections import defaultdict
from datetime import datetime, timezone

FIN = {'FT', 'AET', 'PEN'}
MIN_N = 10          # menos partidos que esto no se publica
TEMPORADAS = 2      # las dos últimas temporadas de cada liga


def g90(p, k):
    v = p.get(k + '90')
    return p.get(k) if v is None else v


def con_stats(p):
    s = p.get('s') or {}
    l, v = s.get('l'), s.get('v')
    if not l or not v:
        return False
    return any((x or 0) > 0 for x in list(l.values()) + list(v.values()))


def tramo(m):
    return 0 if m <= 15 else 1 if m <= 30 else 2 if m <= 45 else 3 if m <= 60 else 4 if m <= 75 else 5


def r(x, d):
    return None if x is None else round(x, d)


def resumir(ps):
    n = len(ps)
    gl = [g90(p, 'gl') for p in ps]
    gv = [g90(p, 'gv') for p in ps]
    tot = [a + b for a, b in zip(gl, gv)]
    o = {
        'n': n,
        'desde': min(p['f'] for p in ps)[:10],
        'hasta': max(p['f'] for p in ps)[:10],
        'goles': r(sum(tot) / n, 3),
        'gl': r(sum(gl) / n, 3),
        'gv': r(sum(gv) / n, 3),
        'l': r(sum(1 for a, b in zip(gl, gv) if a > b) / n, 4),
        'e': r(sum(1 for a, b in zip(gl, gv) if a == b) / n, 4),
        'v': r(sum(1 for a, b in zip(gl, gv) if a < b) / n, 4),
        'o25': r(sum(1 for t in tot if t > 2.5) / n, 4),
        'o15': r(sum(1 for t in tot if t > 1.5) / n, 4),
        'btts': r(sum(1 for a, b in zip(gl, gv) if a > 0 and b > 0) / n, 4),
        'cero': r(sum(1 for t in tot if t == 0) / n, 4),
    }
    ht = [p['hl'] + p['hv'] for p in ps if p.get('hl') is not None and p.get('hv') is not None]
    o['ht'] = r(sum(ht) / len(ht), 3) if ht else None
    o['htN'] = len(ht)
    st = [p for p in ps if con_stats(p)]
    o['sN'] = len(st)
    if st:
        o['co'] = r(sum((p['s']['l'].get('co') or 0) + (p['s']['v'].get('co') or 0) for p in st) / len(st), 2)
        o['tj'] = r(sum((p['s'][k].get('am') or 0) + (p['s'][k].get('ro') or 0) for p in st for k in ('l', 'v')) / len(st), 2)
        o['rem'] = r(sum((p['s']['l'].get('sh') or 0) + (p['s']['v'].get('sh') or 0) for p in st) / len(st), 2)
    else:
        o['co'] = o['tj'] = o['rem'] = None
    xg = [p for p in ps if (p.get('s') or {}).get('l', {}).get('xg') is not None and (p.get('s') or {}).get('v', {}).get('xg') is not None]
    o['xgN'] = len(xg)
    o['xg'] = r(sum(p['s']['l']['xg'] + p['s']['v']['xg'] for p in xg) / len(xg), 3) if xg else None
    # goles por tramo de 15' (sin alargue): solo partidos con eventos, o 0-0 sin eventos (no falta nada)
    tr = [0] * 6
    evN = 0
    for p, t in zip(ps, tot):
        ev = p.get('ev')
        if isinstance(ev, list) and ev:
            evN += 1
            for e in ev:
                if e[3] in ('G', 'GP', 'GE') and e[0] <= 90:
                    tr[tramo(e[0])] += 1
        elif t == 0:
            evN += 1
    o['tr'] = tr
    o['evN'] = evN
    return o


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    origen = sys.argv[1]
    destino = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'data', 'ligas_rendimiento.json')
    with open(origen, encoding='utf-8') as fh:
        D = json.load(fh)
    P = D.get('partidos', D)
    grupos = defaultdict(list)
    nombres = {}
    for p in P.values():
        if p.get('st') not in FIN or p.get('gl') is None or p.get('gv') is None:
            continue
        grupos[(p['lg'], p['t'])].append(p)
        nombres[p['lg']] = p.get('ln') or nombres.get(p['lg'])
    cat = {}
    ruta_cat = os.path.join(os.path.dirname(destino), 'ligas_catalogo.json')
    if os.path.exists(ruta_cat):
        with open(ruta_cat, encoding='utf-8') as fh:
            cat = json.load(fh).get('ligas', {})
    por_liga = defaultdict(list)
    for (lg, t), ps in grupos.items():
        if len(ps) >= MIN_N:
            por_liga[lg].append((t, ps))
    ligas = []
    for lg, temps in por_liga.items():
        temps.sort(key=lambda x: -x[0])
        c = cat.get(str(lg)) or []
        ligas.append({
            'id': lg,
            'n': nombres.get(lg) or (c[0] if c else f'Liga {lg}'),
            'pais': c[1] if len(c) > 1 else '',
            'tipo': c[2] if len(c) > 2 else '',
            'temps': [dict(resumir(ps), t=t) for t, ps in temps[:TEMPORADAS]],
        })
    ligas.sort(key=lambda x: (-x['temps'][0]['n'], x['id']))
    out = {
        'gen': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ'),
        'fuente': 'API-Football (plan Pro) · partidos guardados por AnalyticData; cálculo propio',
        'nota': 'Frecuencias observadas en nuestro registro, no probabilidades. Cada dato tiene su n; sin dato no es cero.',
        'min_n': MIN_N,
        'ligas': ligas,
    }
    with open(destino, 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(ligas)} ligas -> {destino} ({os.path.getsize(destino) // 1024} KB)')


if __name__ == '__main__':
    main()
