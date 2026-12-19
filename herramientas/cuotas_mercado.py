"""AD Market Reference Archive · archivo de cuotas PREVIAS 1X2 (19-dic-2026).
Para qué: medir el modelo AD contra la referencia del mercado y, si se valida fuera de muestra, combinarlos.
Hoy no hay historial de cuotas con licencia (Football-Data.co.uk queda fuera), así que se arma uno propio desde ahora.

Uso:
  python3 -I herramientas/cuotas_mercado.py fichas  [salida privada]   # agrega lo que trae data/fichas_af.json
  python3 -I herramientas/cuotas_mercado.py git     [salida privada]   # rescata snapshots del historial de git de fichas_af.json
  python3 -I herramientas/cuotas_mercado.py api --dias 7 [salida privada]  # API-Football: últimos días de las 10 ligas del modelo
Reglas: solo agrega (nunca reescribe), solo cuotas tomadas ANTES del inicio, una línea por (partido, casa, hora).
Las cuotas son datos de API-Football (uso interno, no se redistribuyen): el archivo vive en el repo privado / project files.
"""
import json, os, sys, subprocess, time, urllib.request, urllib.parse
from datetime import datetime, timedelta, timezone

LIGAS = {39: 'PL', 140: 'PD', 135: 'SA', 78: 'BL1', 61: 'FL1', 88: 'DED', 94: 'PPL', 40: 'ELC', 71: 'BSA', 2: 'CL'}
CASAS = [4, 8, 11, 32]   # Pinnacle, Bet365, 1xBet, Betano: se toma la primera disponible, en ese orden
ARGS = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith('--') and sys.argv[i - 1] != '--dias']
MODO = ARGS[0] if ARGS else 'fichas'
# Privado: son datos de API-Football y no se publican en este repo.
SAL = ARGS[1] if len(ARGS) > 1 else os.environ.get('AD_CUOTAS_PREVIAS', '/mnt/project-files/analyticdata-web/registro/cuotas_previas.jsonl')


def existentes():
    s = set()
    if os.path.exists(SAL):
        for x in open(SAL, encoding='utf-8'):
            try: j = json.loads(x); s.add((str(j['fixture']), j['casa'], j['hora']))
            except Exception: pass
    return s


def agregar(filas):
    ya, n = existentes(), 0
    with open(SAL, 'a', encoding='utf-8') as f:
        for r in filas:
            k = (str(r['fixture']), r['casa'], r['hora'])
            if k in ya or not (r['hora'] < r['inicio']) or any(not (c > 1) for c in r['o']): continue
            ya.add(k); f.write(json.dumps(r, ensure_ascii=False) + '\n'); n += 1
    return n


def de_fichas(j, origen):
    out = []
    for fid, v in (j.get('fichas') or {}).items():
        c = v.get('cuotas') or {}; m = c.get('m') or {}
        if v.get('lg') in LIGAS and all(k in m for k in ('k|0', 'k|1', 'k|2')) and c.get('hora'):
            out.append(dict(fixture=int(fid), liga=LIGAS[v['lg']], inicio=v['f'], local=v.get('l'), visitante=v.get('v'), casa=c.get('casa'),
                            hora=c['hora'], o=[m['k|0'], m['k|1'], m['k|2']], origen=origen))
    return out


def api(ruta, **q):
    url = 'https://v3.football.api-sports.io/' + ruta + '?' + urllib.parse.urlencode(q)
    req = urllib.request.Request(url, headers={'x-apisports-key': os.environ['API_FOOTBALL_KEY']})
    with urllib.request.urlopen(req, timeout=40) as r: return json.load(r)


if MODO == 'fichas':
    print('agregadas', agregar(de_fichas(json.load(open('data/fichas_af.json', encoding='utf-8')), 'fichas')))
elif MODO == 'git':
    H = subprocess.run(['git', 'log', '--all', '--format=%H', '--', 'data/fichas_af.json'], capture_output=True, text=True).stdout.split()
    filas = []
    for h in reversed(H):
        try: filas += de_fichas(json.loads(subprocess.run(['git', 'show', f'{h}:data/fichas_af.json'], capture_output=True, text=True).stdout), 'git ' + h[:7])
        except Exception: pass
    print('agregadas', agregar(filas))
elif MODO == 'api':
    dias = int(sys.argv[sys.argv.index('--dias') + 1]) if '--dias' in sys.argv else 7
    hoy = datetime.now(timezone.utc).date(); filas, consultas = [], 0
    for lg, c in LIGAS.items():
        for d in range(dias, -1, -1):
            fecha = (hoy - timedelta(days=d)).isoformat()
            fx = api('fixtures', league=lg, date=fecha, season=2026 if lg != 71 else 2026); consultas += 1
            info = {x['fixture']['id']: x for x in fx.get('response', [])}
            if not info: continue
            pag = 1
            while True:
                od = api('odds', league=lg, date=fecha, season=2026, bet=1, page=pag); consultas += 1
                for x in od.get('response', []):
                    fid = x['fixture']['id']; I = info.get(fid)
                    if not I: continue
                    bk = {b['id']: b for b in x.get('bookmakers', [])}
                    b = next((bk[i] for i in CASAS if i in bk), None)
                    if not b: continue
                    v = {o['value']: float(o['odd']) for o in b['bets'][0]['values']}
                    if not all(k in v for k in ('Home', 'Draw', 'Away')): continue
                    filas.append(dict(fixture=fid, liga=c, inicio=I['fixture']['date'].replace('+00:00', 'Z'), local=I['teams']['home']['name'], visitante=I['teams']['away']['name'],
                                      casa=b['name'], hora=x.get('update', '').replace('+00:00', 'Z'), o=[v['Home'], v['Draw'], v['Away']], origen='api odds'))
                tot = od.get('paging', {}).get('total', 1)
                if pag >= tot: break
                pag += 1
            time.sleep(0.15)
    print('consultas', consultas, 'agregadas', agregar(filas))
