"""ANALYTIC DATA - CH-008 (maestro V5, 19-dic-2026): ¿suma el xG pasado al 1X2 v2? Una variable a la vez.
Uso (desde la raíz del repo): python3 -I herramientas/experimento_xg.py [salida_publica.json]

Protocolo preregistrado (docs/informes/CH007_CH008_EVIDENCIA_Y_PROTOCOLO_2026-12-19.md):
- Base: v2 en producción (p.m.e de data/partidos.json, partidos terminados).
- Variable única: diferencia de xG reciente = (xG a favor − xG en contra, promedio de los últimos N partidos con xG del local)
  − (lo mismo del visitante). Solo partidos que terminaron al menos 24 h antes del inicio (vale para T-24 h y T-30 min).
  xG vacío = sin dato (no es 0). Fuente: historial de API-Football (privado; aquí solo salen agregados propios).
- Candidato: p_k ∝ p_v2,k · exp(b·d·s_k), s = (+1, 0, −1). Un solo parámetro b, ajustado SOLO en entrenamiento
  (partidos antes de 2026-01-01) por mínimo Brier. Nada se ajusta mirando la evaluación.
- Evaluación en dos ventanas independientes: V1 = 2026-01-01 a 2026-06-30, V2 = desde 2026-07-01.
- Δ = Brier(candidato) − Brier(v2), pareado. IC 95 % por bootstrap de bloques (competición × semana ISO), 2.000 remuestreos, semilla 7.
- Gate: Δ ≤ −0,005, IC entero debajo de 0 y en las DOS ventanas. Aun así no se promueve solo: decide FAVIO.
"""
import json, math, os, re, sys, random, difflib, unicodedata
from datetime import datetime, timedelta
from collections import defaultdict

HIST = os.environ.get('AD_HISTORIA', '/mnt/project-files/analyticdata-web/crudo/apifootball/historia/partidos.json')
SAL = sys.argv[1] if len(sys.argv) > 1 else 'data/modelos/experimento_xg.json'
N_XG, MIN_XG, DIAS_MAX = 10, 5, 150
CORTE_ENT, CORTE_V2 = '2026-01-01', '2026-07-01'
LG = {39: 'PL', 140: 'PD', 135: 'SA', 78: 'BL1', 61: 'FL1', 88: 'DED', 94: 'PPL', 40: 'ELC', 71: 'BSA'}
ts = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()


def nz(s):
    s = unicodedata.normalize('NFD', (s or '').lower()).encode('ascii', 'ignore').decode()
    s = re.sub(r'\b(fc|cf|ac|afc|sc|ss|as|ssc|us|cd|ud|rc|rcd|sv|vfb|vfl|tsg|1\.|fsv|sl|sporting clube de|sad)\b', '', s)
    return s.replace('-', ' ').strip()


P = json.load(open('data/partidos.json', encoding='utf-8'))['partidos']
C = json.load(open('data/catalogo.json', encoding='utf-8'))['equipos']
HJ = json.load(open(HIST, encoding='utf-8'))
H, EQ = list(HJ['partidos'].values()), HJ['equipos']

# xG por equipo de API-Football, ordenado por fecha
xg_eq = defaultdict(list)
for h in H:
    s = h.get('s') or {}
    xl, xv = (s.get('l') or {}).get('xg'), (s.get('v') or {}).get('xg')
    if xl is None or xv is None or h.get('st') not in ('FT', 'AET', 'PEN'):
        continue
    t = ts(h['f'])
    xg_eq[h['l']].append((t, xl, xv)); xg_eq[h['v']].append((t, xv, xl))
for v in xg_eq.values():
    v.sort()

# emparejar partidos de football-data (v2) con API-Football: misma liga, mismo día, nombres parecidos
por_dia = defaultdict(list)
for h in H:
    c = LG.get(h.get('lg'))
    if c:
        por_dia[(c, h['f'][:10])].append(h)
nm = lambda i: [nz(C.get(str(i), {}).get('n', '')), nz(C.get(str(i), {}).get('s', ''))]
sim = lambda a, b: max(difflib.SequenceMatcher(None, a, x).ratio() for x in b)
nombre_af = lambda i: nz((EQ.get(str(i)) or [''])[0])


def rec(af, t0):
    corte = t0 - 24 * 3600 - 2 * 3600        # terminó al menos 24 h antes del inicio
    L = [x for x in xg_eq.get(af, []) if x[0] <= corte and x[0] >= t0 - DIAS_MAX * 86400][-N_XG:]
    if len(L) < MIN_XG:
        return None
    return sum(x[1] - x[2] for x in L) / len(L), len(L)


filas, sin_par, sin_xg = [], 0, 0
for p in P:
    if p.get('st') != 'FINISHED' or p.get('gl') is None or not (p.get('m') or {}).get('e'):
        continue
    cand = por_dia.get((p['c'], p['f'][:10]), [])
    if not cand:
        sin_par += 1; continue
    sc = lambda h: sim(nombre_af(h['l']), nm(p['l'])) + sim(nombre_af(h['v']), nm(p['v']))
    h = max(cand, key=sc)
    if sc(h) < 1.2:
        sin_par += 1; continue
    t0 = ts(p['f'])
    a, b = rec(h['l'], t0), rec(h['v'], t0)
    if not a or not b:
        sin_xg += 1; continue
    k = 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2
    filas.append(dict(f=p['f'], c=p['c'], e=p['m']['e'], d=a[0] - b[0], k=k))

S = (1, 0, -1)


def cand(e, d, b):
    w = [e[i] * math.exp(b * d * S[i]) for i in range(3)]
    s = sum(w)
    return [x / s for x in w]


br = lambda q, k: sum((q[i] - (i == k)) ** 2 for i in range(3))
ent = [r for r in filas if r['f'] < CORTE_ENT]
v1 = [r for r in filas if CORTE_ENT <= r['f'] < CORTE_V2]
v2 = [r for r in filas if r['f'] >= CORTE_V2]
grid = [i / 200 for i in range(-60, 61)]
b_opt = min(grid, key=lambda b: sum(br(cand(r['e'], r['d'], b), r['k']) for r in ent)) if ent else 0.0


def evaluar(L, b, B=2000, semilla=7):
    if not L:
        return None
    d = [br(cand(r['e'], r['d'], b), r['k']) - br(r['e'], r['k']) for r in L]
    bloques = defaultdict(list)
    for r, x in zip(L, d):
        y, w, _ = datetime.fromisoformat(r['f'].replace('Z', '+00:00')).isocalendar()
        bloques[(r['c'], y, w)].append(x)
    BL = list(bloques.values()); rnd = random.Random(semilla); bs = []
    for _ in range(B):
        m = [BL[rnd.randrange(len(BL))] for _ in BL]
        n = sum(len(x) for x in m)
        bs.append(sum(sum(x) for x in m) / n)
    bs.sort()
    return {'n': len(L), 'bloques': len(BL), 'brier_v2': round(sum(br(r['e'], r['k']) for r in L) / len(L), 4),
            'brier_candidato': round(sum(br(cand(r['e'], r['d'], b), r['k']) for r in L) / len(L), 4),
            'delta': round(sum(d) / len(d), 5), 'ic95': [round(bs[int(.025 * B)], 5), round(bs[int(.975 * B) - 1], 5)]}


R1, R2 = evaluar(v1, b_opt), evaluar(v2, b_opt)
pasa = lambda R: R is not None and R['delta'] <= -0.005 and R['ic95'][1] < 0
estado = 'candidata para revisión de FAVIO' if pasa(R1) and pasa(R2) else 'rechazada'
if R1 is None or R2 is None or min(R1['n'], R2['n']) < 100:
    estado = 'sin muestra suficiente'
out = {'generado': datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'), 'variable': 'xG pasado (diferencia de xG reciente)',
       'protocolo': 'docs CH-007/CH-008 del 19-dic: una variable, b ajustado solo en entrenamiento, dos ventanas, bloques competición × semana',
       'parametros': {'ultimos_n': N_XG, 'minimo_con_xg': MIN_XG, 'dias_max': DIAS_MAX, 'margen_horas': 24, 'b': b_opt},
       'cobertura': {'v2_terminados': sum(1 for p in P if p.get('st') == 'FINISHED' and (p.get('m') or {}).get('e')),
                     'sin_emparejar': sin_par, 'sin_xg_suficiente': sin_xg, 'con_xg': len(filas)},
       'entrenamiento': {'n': len(ent), 'hasta': CORTE_ENT}, 'ventana_1': R1, 'ventana_2': R2,
       'gate': 'Δ ≤ −0,005 y IC 95 % entero debajo de 0 en las dos ventanas', 'estado': estado,
       'nota': 'Cálculo propio a partir de xG de API-Football; no se publican datos de partidos ni xG.'}
os.makedirs(os.path.dirname(os.path.abspath(SAL)), exist_ok=True)
json.dump(out, open(SAL, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
