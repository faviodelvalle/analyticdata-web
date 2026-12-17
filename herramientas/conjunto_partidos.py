"""Base para AD Joint Historical Compliance (orden 002, 9-dic-2026).
Une los partidos terminados de data/equipos/*.json (API-Football, plan Pro, uso de prototipo), sin duplicados,
y guarda una fila compacta por partido en data/conjunto_partidos.json.
Solo entran partidos con estadísticas cargadas para los dos equipos (si un lado viene todo en 0, se descarta: es dato faltante, no un 0 real).
Uso: python3 herramientas/conjunto_partidos.py"""
import json, glob, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCH = [f for f in glob.glob(os.path.join(RAIZ, 'data', 'equipos', '*.json')) if not f.endswith('indice.json')]
filas, vistos, sin_stats = [], set(), 0
for f in sorted(ARCH):
    d = json.load(open(f, encoding='utf-8'))
    for p in d.get('partidos') or []:
        if p.get('st') not in ('FT', 'AET', 'PEN') or p['id'] in vistos:
            continue
        vistos.add(p['id'])
        s = p.get('s') or {}
        L, V = s.get('l') or {}, s.get('v') or {}
        lleno = lambda x: sum((x.get(k) or 0) for k in ('sb', 'fo', 'co', 'at')) > 0
        if not (L and V and lleno(L) and lleno(V)) or p.get('gl') is None or p.get('hl') is None:
            sin_stats += 1
            continue
        filas.append([p['id'], p['f'][:10], p.get('lg'), p['gl'], p['gv'], p['hl'], p['hv'],
                      L.get('co') or 0, V.get('co') or 0, L.get('am') or 0, V.get('am') or 0, L.get('ro') or 0, V.get('ro') or 0, p.get('l'), p.get('v')])
filas.sort(key=lambda r: r[1])
ligas, equipos = {}, {}
for f in ARCH:
    d = json.load(open(f, encoding='utf-8'))
    equipos[str(d['id'])] = d.get('n')
    for p in d.get('partidos') or []:
        if p.get('lg') is not None:
            ligas[str(p['lg'])] = p.get('ln')
# por tiempo (orden 003, P1): córners y amarillas de cada tiempo, de los terminados que archiva el hilo de API-Football
# (crudo/apifootball/terminados/<id>.json en los project files; solo los marcados completos). id -> [c1l, c1v, c2l, c2v, a1l, a1v, a2l, a2v]
CRUDO = os.environ.get('AD_TERMINADOS', '/mnt/project-files/analyticdata-web/crudo/apifootball/terminados')
def _v(lst, k):
    for t, v in lst or []:
        if t == k:
            return v or 0
    return None
por_tiempo = {}
for f in sorted(glob.glob(os.path.join(CRUDO, '*.json'))):
    try:
        d = json.load(open(f, encoding='utf-8'))
    except Exception:
        continue
    E = d.get('estadisticas') or []
    if not d.get('completo') or len(E) != 2:
        continue
    fila = [_v(E[i].get(h), k) for k in ('Corner Kicks', 'Yellow Cards') for h in ('t1', 't2') for i in (0, 1)]
    if None not in fila:
        por_tiempo[str(d['id'])] = fila
IND = os.path.join(RAIZ, 'data', 'equipos', 'indice.json')
# equivalencia de ids football-data -> API-Football (la usa la boleta para el historial de córners y tarjetas por equipo)
fd2af = (json.load(open(IND, encoding='utf-8')).get('fd2af') or {}) if os.path.exists(IND) else {}
out = {'version': 1, 'generado': __import__('datetime').datetime.now(__import__('datetime').timezone.utc).strftime('%Y-%m-%dT%H:%MZ'),
       'fuente': 'API-Football (plan Pro, uso de prototipo) · unión propia de AnalyticData, sin duplicados',
       'columnas': ['id', 'fecha', 'liga', 'gl', 'gv', 'hl', 'hv', 'col', 'cov', 'aml', 'amv', 'rol', 'rov', 'local', 'visitante'],
       'nota': 'Solo partidos terminados con estadísticas de los dos equipos. Los que no tienen estadísticas no entran (no se cuentan como 0).',
       'descartados_sin_stats': sin_stats, 'ligas': ligas, 'equipos': equipos, 'fd2af': fd2af, 'n': len(filas), 'p': filas,
       'por_tiempo_columnas': ['c1l', 'c1v', 'c2l', 'c2v', 'a1l', 'a1v', 'a2l', 'a2v'], 'por_tiempo': por_tiempo}
json.dump(out, open(os.path.join(RAIZ, 'data', 'conjunto_partidos.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(por_tiempo), 'con datos por tiempo;', len(filas), 'partidos;', sin_stats, 'descartados sin estadísticas;', len(ligas), 'competiciones')
