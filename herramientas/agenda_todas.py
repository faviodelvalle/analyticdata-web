#!/usr/bin/env python3
"""Agenda completa y salud de la API (V15, Prompt 1, 30-dic-2026).

Uso: python3 -I herramientas/agenda_todas.py <carpeta crudo/apifootball> <carpeta data de la web>

0 consultas: lee las respuestas que la carga de cada 3 h ya guardó. La consulta por fecha de API-Football trae TODAS
las competiciones del día; hasta ahora solo se usaban las elegidas y el resto se descartaba.

Escribe:
  agenda_todas.json  ayer, hoy y mañana (día de Argentina, horas en UTC) con todas las competiciones que informa el
                     proveedor. Solo agenda: equipo, hora, estado y marcador. No pide estadísticas de esas ligas.
  salud_api.json     consultas, errores, 429, demoras y repetidas por día, y la conciliación agenda / API.
No inventa: un dato que falta queda ausente, nunca en 0. No escribe la clave ni datos de usuarios.
"""
import glob, json, os, sys
from collections import Counter
from datetime import datetime, timedelta, timezone

CRUDO, SALIDA = sys.argv[1], sys.argv[2]
ZONA, AR = 'America/Argentina/Buenos_Aires', timezone(timedelta(hours=-3))
ISO = '%Y-%m-%dT%H:%M:%SZ'
AHORA = datetime.now(timezone.utc)
PROG, FIN = {'NS', 'TBD'}, {'FT', 'AET', 'PEN', 'AWD', 'WO'}
APLAZ, DESC = {'PST', 'CANC', 'ABD', 'SUSP', 'INT'}, {'HT', 'BT'}


def grupo(st):
    return ('programado' if st in PROG else 'finalizado' if st in FIN else 'aplazado' if st in APLAZ
            else 'descanso' if st in DESC else 'en_juego')


def leer(ruta):
    try:
        with open(ruta, encoding='utf-8') as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return None


def guardar(nombre, dato):
    dest = os.path.join(SALIDA, nombre); tmp = dest + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as fh:
        json.dump(dato, fh, ensure_ascii=False, separators=(',', ':'))
    os.replace(tmp, dest)


def fecha_arch(ruta):
    return datetime.fromtimestamp(os.path.getmtime(ruta), timezone.utc)


def dia(delta):
    return (AHORA.astimezone(AR) + timedelta(days=delta)).strftime('%Y-%m-%d')


def limites_utc(d):
    ini = datetime.strptime(d, '%Y-%m-%d').replace(tzinfo=AR)
    return ini, ini + timedelta(days=1)


# cobertura declarada por el proveedor para la temporada en curso: [eventos, alineaciones, estadísticas, cuotas]
COB = {}
for x in (leer(os.path.join(CRUDO, 'leagues__current-true.json')) or {}).get('response') or []:
    t = next((s for s in x['seasons'] if s.get('current')), None)
    if t:
        c = t.get('coverage') or {}; f = c.get('fixtures') or {}
        COB[x['league']['id']] = [int(bool(f.get(k))) for k in ('events', 'lineups', 'statistics_fixtures')] + [int(bool(c.get('odds')))]

elegidas = leer(os.path.join(SALIDA, 'ligas_hoy.json')) or {}
IDS_WEB = {p['id'] for p in elegidas.get('partidos') or []}
LIGAS_WEB = {l['id'] for l in elegidas.get('ligas') or []}

partidos, ligas, dias = {}, {}, {}
for delta in (-1, 0, 1):
    d = dia(delta)
    ruta = os.path.join(CRUDO, f"fixtures__date-{d}_timezone-{ZONA.replace('/', '-')}.json")
    r = leer(ruta)
    if r is None or r.get('errors'):
        dias[d] = {'error': 'sin respuesta guardada del proveedor'}
        continue
    resp, consultado = r.get('response') or [], fecha_arch(ruta).strftime(ISO)
    ini, fin = limites_utc(d)
    ids, fuera, cuenta = set(), 0, Counter()
    for x in resp:
        f, lg, eq, g = x['fixture'], x['league'], x['teams'], x.get('goals') or {}
        ini_p = datetime.fromtimestamp(f['timestamp'], timezone.utc)
        if not ini <= ini_p < fin:
            fuera += 1
        if f['id'] in ids:
            continue
        ids.add(f['id']); st = f['status']['short']; cuenta[grupo(st)] += 1
        p = {'id': f['id'], 'lg': lg['id'], 'f': ini_p.strftime(ISO), 'st': st, 'c': consultado,
             'l': [eq['home']['id'], eq['home']['name']], 'v': [eq['away']['id'], eq['away']['name']]}
        if f['status'].get('elapsed') is not None: p['min'] = f['status']['elapsed']
        if g.get('home') is not None: p['gl'], p['gv'] = g['home'], g['away']
        pen = (x.get('score') or {}).get('penalty') or {}
        if pen.get('home') is not None: p['pl'], p['pv'] = pen['home'], pen['away']
        partidos[f['id']] = p   # si un partido cambió de día, vale la última respuesta leída
        if lg['id'] not in ligas:
            ligas[lg['id']] = {'id': lg['id'], 'n': lg['name'], 'pais': lg['country']}
            if lg['id'] in COB: ligas[lg['id']]['cob'] = COB[lg['id']]
    pg = r.get('paging') or {}
    web = {i for i in ids if i in IDS_WEB}
    dias[d] = {'consultado': consultado, 'desde_utc': ini.astimezone(timezone.utc).strftime(ISO), 'hasta_utc': fin.astimezone(timezone.utc).strftime(ISO),
               'recibidos': len(resp), 'unicos': len(ids), 'duplicados': len(resp) - len(ids), 'fuera_del_dia': fuera,
               'paginas': pg.get('total'), 'pagina': pg.get('current'), 'elegidos': len(web),
               'faltan_en_web': sorted(p['id'] for p in partidos.values() if p['id'] in ids and p['lg'] in LIGAS_WEB and p['id'] not in IDS_WEB),
               'estados': dict(cuenta)}
usadas = {p['lg'] for p in partidos.values()}
guardar('agenda_todas.json', {
    'version': 1, 'generado': AHORA.strftime(ISO), 'fuente': 'API-Football (plan Pro)', 'zona': ZONA, 'dias': dias,
    'ligas': [ligas[i] for i in sorted(usadas)], 'partidos': sorted(partidos.values(), key=lambda p: (p['f'], p['id']))})

# ---------- salud de la API: últimos 14 días de registro de consultas (hora UTC, el día del cupo del proveedor) ----------
def pct(v, q):
    v = sorted(v)
    return v[min(len(v) - 1, int(q * len(v)))] if v else None


hist = []
for ruta in sorted(glob.glob(os.path.join(CRUDO, '_log_*.jsonl')))[-14:]:
    n = err = c429 = red = rep = rotas = 0; ms = []; ult = None; ej = Counter()
    for ln in open(ruta, encoding='utf-8'):
        if not ln.strip(): continue
        try: x = json.loads(ln)
        except ValueError: rotas += 1; continue
        n += 1; ult = x.get('t') or ult
        if x.get('ms') is not None: ms.append(x['ms'])
        cuerpo = json.dumps(x.get('err'), ensure_ascii=False).lower() if x.get('err') else ''
        limite = x.get('http') == 429 or 'ratelimit' in cuerpo or 'too many' in cuerpo
        if x.get('fallo') or x.get('err') or (x.get('http') or 200) >= 400:
            err += 1; ej[f"{x.get('ruta')} · {x.get('http') or x.get('fallo') or 'error del proveedor'}"] += 1
        c429 += limite
        red += bool(x.get('fallo')) and not x.get('http')
        rep += x.get('cache_previa_h') is not None and x['cache_previa_h'] < 24
    hist.append({'dia': os.path.basename(ruta)[5:15], 'consultas': n, 'errores': err, 'e429': c429, 'red': red,
                 'repetidas': rep, 'ms_med': pct(ms, .5), 'ms_p95': pct(ms, .95), 'ultima': ult, 'lineas_rotas': rotas,
                 'detalle': dict(ej.most_common(5))})
st = leer(os.path.join(CRUDO, 'status.json')) or {}
req = (st.get('response') or {}).get('requests') or {} if isinstance(st.get('response'), dict) else {}
cuenta = None
if req.get('limit_day'):
    cuenta = {'usadas': req.get('current'), 'limite': req['limit_day'], 'medido': fecha_arch(os.path.join(CRUDO, 'status.json')).strftime(ISO)}
guardar('salud_api.json', {'version': 1, 'generado': AHORA.strftime(ISO), 'alcance': 'consultas de los scripts de carga; la función en vivo lleva su propia cuenta en el servidor',
                           'cuenta': cuenta, 'dias': hist, 'agenda': dias})
for d, x in dias.items():
    print(d, json.dumps(x, ensure_ascii=False))
print('partidos', len(partidos), '· ligas', len(usadas), '· con cobertura declarada', sum(1 for i in usadas if i in COB))
print('hoy API', hist[-1] if hist else None, cuenta)
