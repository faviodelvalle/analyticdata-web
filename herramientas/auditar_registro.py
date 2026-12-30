"""Auditoría de integridad del registro público (Orden V17, tarea 1, 30-dic-2026). Solo lee: no cambia pronósticos ni el ledger.
Para cada partido del universo (data/ledger/universo.json) comprueba:
  1. estado final en football-data.org (st FINISHED) y que no haya ids repetidos;
  2. el marcador contra API-Football (crudo/apifootball/historia/partidos.json), emparejando por hora de inicio (±3 h) y nombres;
     estados terminales de API-Football: FT, AET, PEN (en liga no hay alargue; si lo hubiera, el registro usa el resultado de 90 min);
  3. que la versión evaluada se haya sellado antes del inicio y que su hash exista en los pronósticos sellados.
Discrepancias = cuarentena (se listan, no se corrigen solas).
Uso: python3 -I herramientas/auditar_registro.py [ruta historia API-Football] [salida.json]"""
import json, os, sys, re, unicodedata, collections
from datetime import datetime, timedelta
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
HIST = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/analyticdata-web/crudo/apifootball/historia/partidos.json'
OUT = sys.argv[2] if len(sys.argv) > 2 else None
ts = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00'))
P = json.load(open(os.path.join(R, 'data/partidos.json'))); P = P if isinstance(P, list) else P.get('partidos', P.get('p'))
by = {p['id']: p for p in P}
EQ = json.load(open(os.path.join(R, 'data/catalogo.json')))['equipos']
U = json.load(open(os.environ.get('UNIV') or os.path.join(R, 'data/ledger/universo.json')))['partidos']
SH = {}
for l in open(os.path.join(R, 'data/ledger/pronosticos.jsonl')):
    l = l.strip()
    if l: x = json.loads(l); SH[x['sha256']] = json.loads(x['c'])
H = json.load(open(HIST)); HP, HE = H['partidos'], H['equipos']
VAC = re.compile(r'\b(fc|cf|ac|sc|afc|ssc|fk|sk|as|ss|cd|rc|rcd|ud|sd|ca|club|de|del|la|el|the|calcio|sv|vfb|vfl|tsg|bv|cp|1|04|05|1899|1846|1848|1907|1909|1910|1913)\b')
def tok(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    T = {w for w in re.sub(r'[^a-z0-9 ]', ' ', VAC.sub(' ', s)).split() if len(w) > 1}
    return {ALIAS.get(w, w) for w in T}
ALIAS = {'wolverhampton': 'wolves', 'rennais': 'rennes', 'alkmaar': 'az'}
def sim(a, b):
    A, B = a, b
    if not A or not B: return 0
    h = sum(1 for w in A if any(w == z or (len(w) >= 4 and (z.startswith(w) or w.startswith(z))) for z in B))
    return h / min(len(A), len(B))
nom = lambda i: ' '.join(filter(None, [EQ.get(str(i), {}).get('n'), EQ.get(str(i), {}).get('s')]))
porDia = collections.defaultdict(list)
for x in HP.values():
    x = dict(x, nl=(HE.get(str(x['l'])) or [''])[0], nv=(HE.get(str(x['v'])) or [''])[0], fuente='historia'); porDia[x['f'][:10]].append(x)
# 2.ª fuente de API-Football: las fotos del calendario por día (crudo/apifootball/fixtures__date-*.json). Pueden ser anteriores al final.
CR = os.path.dirname(os.path.dirname(HIST))
ya = {x['id'] for v in porDia.values() for x in v}
for n in sorted(os.listdir(CR)):
    if not n.startswith('fixtures__date-') or not n.endswith('.json'): continue
    try: d = json.load(open(os.path.join(CR, n)))
    except Exception: continue
    for r in d.get('response') or []:
        fx = r['fixture']
        if fx['id'] in ya: continue
        ya.add(fx['id']); ft = (r.get('score') or {}).get('fulltime') or {}
        f = datetime.fromtimestamp(fx['timestamp'], tz=ts('2000-01-01T00:00:00Z').tzinfo).strftime('%Y-%m-%dT%H:%M:%S+00:00')
        porDia[f[:10]].append({'id': fx['id'], 'f': f, 'nl': r['teams']['home']['name'], 'nv': r['teams']['away']['name'], 'gl': r['goals']['home'], 'gv': r['goals']['away'],
                               'gl90': ft.get('home'), 'gv90': ft.get('away'), 'st': fx['status']['short'], 'fuente': 'foto ' + n[15:25]})
def buscar(p):
    t = ts(p['f']); L = []
    for d in {(t + timedelta(days=k)).strftime('%Y-%m-%d') for k in (-1, 0, 1)}: L += porDia.get(d, [])
    tl, tv = tok(nom(p['l'])), tok(nom(p['v'])); C = []
    for x in L:
        if abs((ts(x['f']) - t).total_seconds()) > 3 * 3600: continue
        s = sim(tl, tok(x['nl'])) + sim(tv, tok(x['nv']))
        if s >= 1.5: C.append((s, x))
    C.sort(key=lambda z: -z[0])
    if len({z[1]['id'] for z in C if z[0] == C[0][0]}) > 1 if C else False: AMB.append([p['id'], sorted({z[1]['id'] for z in C if z[0] == C[0][0]})])
    return C[0][1] if C else None
AMB = []
rep = {'universo': len(U), 'ids_repetidos': [], 'no_terminados': [], 'sin_partido': [], 'hash_desconocido': [], 'sellado_tarde': [],
       'af_emparejados': 0, 'pares': {}, 'ambiguos': AMB, 'af_sin_par': [], 'af_no_terminal': [], 'af_marcador_distinto': [], 'resultado_distinto': []}
c = collections.Counter(u['fixture'] for u in U); rep['ids_repetidos'] = [k for k, n in c.items() if n > 1]
for u in U:
    i = int(u['fixture'][3:]); p = by.get(i)
    if not p: rep['sin_partido'].append(u['fixture']); continue
    if p.get('st') != 'FINISHED': rep['no_terminados'].append([u['fixture'], p.get('st')])
    if u.get('estado') == 'evaluado':
        o = SH.get(u.get('ultima'))
        if not o: rep['hash_desconocido'].append(u['fixture'])
        elif not o['forecast_at'] < o['kickoff']: rep['sellado_tarde'].append(u['fixture'])
    x = buscar(p)
    if not x: rep['af_sin_par'].append([u['fixture'], u['comp'], p['f'], nom(p['l']), nom(p['v'])]); continue
    rep['af_emparejados'] += 1; rep['pares'][u['fixture']] = x['id']
    if x.get('st') not in ('FT', 'AET', 'PEN'): rep['af_no_terminal'].append([u['fixture'], x['id'], x.get('st'), x['fuente']]); continue
    gl, gv = (x['gl'], x['gv']) if x.get('st') == 'FT' else (x.get('gl90', x['gl']), x.get('gv90', x['gv']))
    if (gl, gv) != (p['gl'], p['gv']):
        rep['af_marcador_distinto'].append([u['fixture'], x['id'], f"{p['gl']}-{p['gv']}", f"{gl}-{gv}", x.get('st'), x['fuente']])
        r1 = (p['gl'] > p['gv']) - (p['gl'] < p['gv']); r2 = (gl > gv) - (gl < gv)
        if r1 != r2: rep['resultado_distinto'].append(u['fixture'])
for k, v in rep.items(): print(f"{k}: {v if isinstance(v, int) else len(v)}")
for z in AMB[:10]: print('   ambiguo', z)
for k in ('no_terminados', 'af_no_terminal', 'af_marcador_distinto', 'af_sin_par'):
    for z in rep[k][:12]: print('  ', k, z)
if OUT: json.dump(rep, open(OUT, 'w'), ensure_ascii=False, indent=1)
grave = AMB or rep['ids_repetidos'] or rep['no_terminados'] or rep['sin_partido'] or rep['hash_desconocido'] or rep['sellado_tarde'] or rep['resultado_distinto']
sys.exit(3 if grave else 0)
