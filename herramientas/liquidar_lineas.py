#!/usr/bin/env python3
"""Liquidación de las líneas congeladas antes del partido (registro/lineas_previas.jsonl). Reemplaza a registro_vivo/liquidar_lineas.py,
que necesitaba un MAPA de ids a mano en cada tanda.

- Goles, 1X2, ambos marcan y 1.er tiempo: data/partidos.json (football-data.org).
- Córners y amarillas: el partido de API-Football se busca solo, por los dos equipos (data/equipos/indice.json fd2af) y la fecha,
  primero en los terminados archivados (crudo/apifootball/terminados/) y si no en data/fichas_af.json. Si no se encuentra, queda pendiente.
- Una liquidación por partido, código y horizonte. Solo agrega renglones. Las líneas sin horizonte (8 y 9-dic) cuentan como 'ultima'.
Uso: python3 -I herramientas/liquidar_lineas.py [--escribir]   (sin --escribir solo muestra qué haría)
"""
import json, glob, os, sys, collections, datetime

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = os.path.join(RAIZ, 'registro', 'lineas_previas.jsonl')
COPIA = '/mnt/project-files/analyticdata-web/registro_vivo/lineas_previas.jsonl'
TERM = os.environ.get('AD_TERMINADOS', '/mnt/project-files/analyticdata-web/crudo/apifootball/terminados')
P = {x['id']: x for x in json.load(open(os.path.join(RAIZ, 'data/partidos.json'), encoding='utf-8'))['partidos']}
FD2AF = {int(k): v for k, v in json.load(open(os.path.join(RAIZ, 'data/equipos/indice.json'), encoding='utf-8')).get('fd2af', {}).items()}
STAT = {'co': 'Corner Kicks', 'am': 'Yellow Cards'}
CAT = json.load(open(os.path.join(RAIZ, 'data/catalogo.json'), encoding='utf-8'))['equipos']
import unicodedata, re
VACIAS = {'fc', 'cf', 'afc', 'sc', 'ac', 'as', 'ss', 'us', 'cd', 'ud', 'sd', 'rc', 'rcd', 'club', 'de', 'da', 'do', 'the', 'and', 'calcio', 'football', 'futbol', 'sporting', '1', '04', '05', '1899', '1900', '1907', '1909', '1910', 'sv', 'tsg', 'vfl', 'vfb', 'bv', 'fk', 'sk', 'ca', 'cr', 'ec', 'se', 'rb', 'sl', 'cp'}
def tokens(nombre):
    t = unicodedata.normalize('NFKD', nombre or '').encode('ascii', 'ignore').decode().lower()
    return {w for w in re.split(r'[^a-z0-9]+', t) if w and w not in VACIAS}
def parecido(a, b):
    A, B = a, b
    return len(A & B) / len(A | B) if A and B else 0
def nombres_fd(tid):
    e = CAT.get(str(tid)) or {}
    return tokens(e.get('n')) | tokens(e.get('s'))

# índice (local_af, visitante_af, fecha) -> totales de córners y amarillas
IDX, POR_DIA = {}, {}
for f in glob.glob(os.path.join(TERM, '*.json')):
    try:
        d = json.load(open(f, encoding='utf-8'))
    except Exception:
        continue
    E = d.get('estadisticas') or []
    if len(E) != 2 or not d.get('completo'):
        continue
    tot = {}
    for c, k in STAT.items():
        v = [dict(E[i].get('total') or []).get(k) for i in (0, 1)]
        if None not in v:
            tot[c] = int(v[0] or 0) + int(v[1] or 0)
    IDX[(d['local'][0], d['visitante'][0], d['fecha'][:10])] = (tot, 'crudo/apifootball/terminados (API-Football /fixtures/statistics)', d['id'])
    POR_DIA.setdefault(d['fecha'][:10], []).append((tokens(d['local'][1]), tokens(d['visitante'][1]), (tot, 'crudo/apifootball/terminados (API-Football /fixtures/statistics), cruce por nombre y fecha', d['id'])))
try:
    FI = json.load(open(os.path.join(RAIZ, 'data/fichas_af.json'), encoding='utf-8'))['fichas']
    for fid, f in FI.items():
        if f.get('st') != 'FT' or not f.get('stats'):
            continue
        st = {s[0]: s for s in f['stats']}; tot = {}
        for c, k in STAT.items():
            s = st.get(k)
            if s and s[1] is not None and s[2] is not None:
                tot[c] = int(s[1]) + int(s[2])
        key = (f.get('li'), f.get('vi'), str(f.get('f', ''))[:10])
        if None not in key and key not in IDX:
            IDX[key] = (tot, 'fichas_af.json (API-Football /fixtures/statistics)', fid)
except Exception:
    pass

L = [json.loads(l) for l in open(REG, encoding='utf-8') if l.strip()]
ya = {(x['partido'], x['cod'], x.get('horizonte') or 'ultima') for x in L if x.get('tipo') == 'liquidacion'}
ahora = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
nuevas, brier, sin_af = [], collections.defaultdict(list), set()
for x in L:
    h = x.get('horizonte') or 'ultima'
    if x.get('tipo') or (x['partido'], x['cod'], h) in ya:
        continue
    p = P.get(x['partido'])
    if not p or p.get('st') != 'FINISHED' or p.get('gl') is None:
        continue
    campo, cod = x['cod'].split('|', 1); gl, gv, hl, hv = p['gl'], p['gv'], p.get('hl'), p.get('hv')
    out, fuente, real = None, 'partidos.json (football-data.org)', None
    if campo == 'k':
        out = [gl > gv, gl == gv, gl < gv][int(cod)]; real = f'{gl}-{gv}'
    elif campo == 'g':
        if cod == 'btts':
            out = gl > 0 and gv > 0; real = f'{gl}-{gv}'
        else:
            amb, _, n = cod.split(':'); n = float(n)
            if amb == 'T':
                out = gl + gv > n; real = gl + gv
            elif amb == 'H1' and hl is not None:
                out = hl + hv > n; real = hl + hv
    elif campo in STAT:
        key = (FD2AF.get(p['l']), FD2AF.get(p['v']), p['f'][:10])
        hit = IDX.get(key)
        if not hit:  # sin equivalencia de ids: cruce por nombres el mismo día, solo si hay un único candidato claro
            cand = [c for c in POR_DIA.get(p['f'][:10], []) if parecido(nombres_fd(p['l']), c[0]) >= 0.5 and parecido(nombres_fd(p['v']), c[1]) >= 0.5]
            hit = cand[0][2] if len(cand) == 1 else None
        if hit and campo in hit[0]:
            real = hit[0][campo]; out = real > float(cod.split(':')[1]); fuente = hit[1]
        else:
            sin_af.add(x['partido'])
    if out is None:
        continue  # queda pendiente: se vuelve a intentar en la próxima corrida (no se escribe un renglón vacío)
    fila = {'tipo': 'liquidacion', 'partido': x['partido'], 'nombre': x['nombre'], 'horizonte': h, 'mercado': x['mercado'], 'linea': x['linea'], 'cod': x['cod'],
            'p_ad': x['p_ad'], 'real': real, 'resultado': int(out), 'estado': 'liquidada', 'brier': round((x['p_ad'] - int(out)) ** 2, 6), 'fuente': fuente, 'liquidado': ahora}
    nuevas.append(fila); ya.add((x['partido'], x['cod'], h)); brier[(x['mercado'], h)].append(fila['brier'])
if '--escribir' in sys.argv and nuevas:
    with open(REG, 'a', encoding='utf-8') as fh:
        for n in nuevas:
            fh.write(json.dumps(n, ensure_ascii=False) + '\n')
    if os.path.isdir(os.path.dirname(COPIA)):
        import shutil; shutil.copyfile(REG, COPIA)
print(len(nuevas), 'liquidaciones nuevas;', len(sin_af), 'partidos terminados sin córners/amarillas todavía')
for (m, h), b in sorted(brier.items()):
    print(f'  {m} [{h}]: n={len(b)} Brier={sum(b) / len(b):.3f}')
