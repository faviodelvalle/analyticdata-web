"""ANALYTIC DATA - laboratorio privado de validación (Orden Maestra V19, tarea 3; 31-dic-2026).

Uso:
  python3 -I herramientas/lab_precision.py data/partidos.json <lab.json> --filas=<filas.csv> --filas-todo
  python3 -I herramientas/laboratorio_validacion.py <filas.csv> [carpeta_salida]

Junta en un solo registro cada experimento del laboratorio con los mismos campos: id, hipótesis, versión, fecha de
inicio, datos, horizonte, n, Brier, log loss, calibración, diferencia pareada contra producción, intervalo y estado
(pendiente / en evaluación / rechazado / aprobado por Favio). Reglas:
  - Producción es el v2 (componente Em de lab_precision: Dixon-Coles + Elo calibrado + momento). Toda diferencia es
    candidato − producción sobre LOS MISMOS partidos, negativa = mejor.
  - Sin información futura: el backtest usa los parámetros elegidos antes del corte 2025-07-01 y ratings que solo ven
    partidos anteriores; las sombras usan probabilidades congeladas antes del inicio.
  - Ningún experimento pasa a "aprobado por Favio" desde este script: ese estado solo se escribe a mano con su OK.
  - No se repite un experimento rechazado sin hipótesis o datos nuevos: ver `puede_repetirse()`.
Solo lee. No toca modelos, predicciones selladas, ledger ni la web. La salida va a una carpeta privada (no al repo):
la sombra AD+mercado usa cuotas de API-Football y no se publica.
"""
import csv, json, math, os, random, sys
from collections import defaultdict
from datetime import datetime, timezone

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PF = os.environ.get('AD_PF', '/mnt/project-files/analyticdata-web')
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
FILAS = ARGS[0]
SAL = ARGS[1] if len(ARGS) > 1 else os.path.join(PF, 'laboratorio_validacion')
PROD = 'Em'
HOY = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ')


def leer(p):
    try:
        return json.load(open(p if os.path.isabs(p) else os.path.join(RAIZ, p), encoding='utf-8'))
    except (OSError, ValueError):
        return None


def brier(q, k):
    return sum((q[i] - (1 if i == k else 0)) ** 2 for i in range(3))


def logloss(q, k):
    return -math.log(max(q[k], 1e-12))


def ece(F):
    """Error de calibración: |dicho − real| promedio por tramo de 10 %, pesado por n, sobre las tres clases."""
    B = defaultdict(lambda: [0, 0, 0.0])
    for q, k in F:
        for i in range(3):
            t = min(9, int(q[i] * 10)); B[t][0] += 1; B[t][1] += (i == k); B[t][2] += q[i]
    N = sum(b[0] for b in B.values())
    return sum(abs(b[2] / b[0] - b[1] / b[0]) * b[0] for b in B.values()) / N


def metricas(F):
    n = len(F)
    return {'n': n, 'brier': sum(brier(q, k) for q, k in F) / n, 'logloss': sum(logloss(q, k) for q, k in F) / n,
            'acierto': sum(max(range(3), key=lambda i: q[i]) == k for q, k in F) / n, 'calibracion_ece': ece(F)}


def ic_bloques(d, bloques, B=2000, semilla=7):
    """Bootstrap por bloques (liga × semana), como el resto del laboratorio."""
    G = defaultdict(list)
    for x, b in zip(d, bloques): G[b].append(x)
    G = list(G.values()); rnd = random.Random(semilla); bs = []
    for _ in range(B):
        s = c = 0
        for _ in range(len(G)):
            g = G[rnd.randrange(len(G))]; s += sum(g); c += len(g)
        bs.append(s / c)
    bs.sort()
    return [bs[int(.025 * B)], bs[int(.975 * B) - 1]]


def ic_simple(d, B=2000, semilla=7):   # mismo que herramientas/mercado_vs_modelo.py, para que las cifras coincidan
    rnd = random.Random(semilla); n = len(d)
    bs = sorted(sum(d[rnd.randrange(n)] for _ in range(n)) / n for _ in range(B))
    return [bs[int(.025 * B)], bs[int(.975 * B) - 1]]


def pareada(cand, prod, ks, bloques=None):
    d = [brier(a, k) - brier(b, k) for a, b, k in zip(cand, prod, ks)]
    dl = [logloss(a, k) - logloss(b, k) for a, b, k in zip(cand, prod, ks)]
    f = (lambda x: ic_bloques(x, bloques)) if bloques else ic_simple
    return {'brier': sum(d) / len(d), 'ic95_brier': f(d), 'logloss': sum(dl) / len(dl), 'ic95_logloss': f(dl),
            'bootstrap': 'bloques liga × semana' if bloques else 'partidos'}


def redondear(x, n=6):
    if isinstance(x, float): return round(x, n)
    if isinstance(x, list): return [redondear(v, n) for v in x]
    if isinstance(x, dict): return {k: redondear(v, n) for k, v in x.items()}
    return x


R = []   # registro


def exp(**k):
    base = dict(id=None, hipotesis=None, version=None, fecha_inicio=None, datos=None, horizonte=None, n=None,
                metricas=None, produccion_mismos_partidos=None, diferencia_vs_produccion=None, estado='pendiente',
                regla=None, nota=None)
    base.update(k); R.append(base)


# ---------- 1. backtest reconstruido: A, B, C, E contra producción (Em) en los mismos partidos ----------
por = defaultdict(dict)
for r in csv.DictReader(open(FILAS, encoding='utf-8')):
    por[r['match_id']][r['model']] = r
K = {'H': 0, 'D': 1, 'A': 2}
ids = [i for i, m in por.items() if all(x in m for x in ('A', 'B', 'C', 'E', 'Em'))]
EXCL_BT = len(por) - len(ids)   # partidos a los que les falta algún modelo: fuera de todas las comparaciones
ids.sort(key=lambda i: por[i]['Em']['kickoff_utc'])
q = lambda i, m: [float(por[i][m][x]) for x in ('p_home', 'p_draw', 'p_away')]
ks = [K[por[i]['Em']['outcome']] for i in ids]
def semana(f):
    return int((datetime.fromisoformat(f.replace('Z', '+00:00')).timestamp() // 86400) // 7)
bl = [(por[i]['Em']['competition'], semana(por[i]['Em']['kickoff_utc'])) for i in ids]
prod = [q(i, PROD) for i in ids]
M_PROD = metricas(list(zip(prod, ks)))
desde, hasta = por[ids[0]]['Em']['kickoff_utc'][:10], por[ids[-1]]['Em']['kickoff_utc'][:10]
DATOS_BT = f'data/partidos.json (football-data.org), ligas sin Champions, {desde} a {hasta}; parámetros elegidos antes del corte 2025-07-01 y ratings que solo ven partidos anteriores'
for mid, hip, ver, estado, regla in [
    ('A', 'El combinado 40 % Poisson + 60 % Elo (decisión del 2-dic) iguala o mejora al v2.', '40-60', 'rechazado',
     'Se conserva solo como comparación fija; no vuelve a producción.'),
    ('B', 'Dixon-Coles con peso por tiempo, solo, mejora al v2.', 'B (lab_precision)', 'rechazado',
     'Es componente del v2; solo no lo supera.'),
    ('C', 'Elo con logística, solo, mejora al v2.', 'C (lab_precision)', 'rechazado', 'Es componente del v2; solo no lo supera.'),
    ('E', 'El combinado B + C calibrado sin momento iguala al v2 (el momento no suma).', 'E (lab_precision)', 'en evaluación',
     'Si el IC incluye 0, el momento no se justifica por sí solo; se decide con más partidos hacia adelante.')]:
    c = [q(i, mid) for i in ids]
    dif = pareada(c, prod, ks, bl)
    if mid != 'E':
        estado = 'rechazado' if dif['ic95_brier'][0] > 0 else ('en evaluación' if dif['ic95_brier'][1] >= 0 else 'mejor que producción: pedir OK a Favio')
    else:
        estado = 'en evaluación' if dif['ic95_brier'][0] <= 0 <= dif['ic95_brier'][1] else ('rechazado' if dif['ic95_brier'][0] > 0 else 'mejor que producción: pedir OK a Favio')
    exp(id=f'BT-{mid}', hipotesis=hip, version=ver, fecha_inicio='2025-07-01 (corte del backtest)', datos=DATOS_BT,
        horizonte='antes del inicio, con la información disponible esa semana (reconstruido, no publicado)',
        n=len(ids), metricas=metricas(list(zip(c, ks))), produccion_mismos_partidos=M_PROD, diferencia_vs_produccion=dif,
        estado=estado, regla=regla, nota=f'{EXCL_BT} partidos sin todos los modelos quedaron fuera de todas las comparaciones')

# ---------- 2. sombras hacia adelante (probabilidades congeladas antes del inicio) ----------
P = (leer(os.environ.get('AD_PARTIDOS', 'data/partidos.json')) or {}).get('partidos', [])
FIN = {p['id']: p for p in P if p.get('st') == 'FINISHED' and p.get('gl') is not None}
res = lambda p: 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2


def jsonl(n):
    p = os.path.join(PF, 'registro', n)
    return [json.loads(x) for x in open(p, encoding='utf-8')] if os.path.exists(p) else None


for nombre, archivo, clave, hip, ver, fecha, horiz, nmin in [
    ('SOMBRA-AD-MERCADO', 'sombra_ad_mercado.jsonl', 'retador',
     'Mezclar 50/50 el v2 con la cuota sin margen (Pinnacle primero) mejora al v2.', 'ad-mercado 50/50', '2026-12-19',
     'congelado antes del inicio con la última cuota previa', 385),
    ('SOMBRA-ASCENDIDOS', 'sombra_ascendidos.jsonl', 'candidato',
     'Bajar la probabilidad del ascendido visitante en las 5 grandes (s = 0,21) mejora al v2.', 'ascendidos s=0.21', '2026-12-23',
     'congelado una vez dentro de las 48 h previas', 385)]:
    S = jsonl(archivo)
    if S is None:
        exp(id=nombre, hipotesis=hip, version=ver, fecha_inicio=fecha, datos=f'registro/{archivo} (privado)', horizonte=horiz,
            n=0, estado='pendiente', regla=f'n ≥ {nmin} resueltos e IC95 entero debajo de 0',
            nota='Todavía no se congeló ningún partido (no hubo ascendido visitante en las 5 grandes dentro de las 48 h).')
        continue
    Rr = [(s, FIN[s['id']]) for s in S if s['id'] in FIN]
    kk = [res(p) for s, p in Rr]; c = [s[clave] for s, p in Rr]; pv = [s['v2'] for s, p in Rr]
    dif = pareada(c, pv, kk) if len(Rr) >= 2 else None
    veredicto = 'en evaluación'
    if dif and len(Rr) >= nmin and dif['ic95_brier'][1] < 0: veredicto = 'mejor que producción: pedir OK a Favio'
    exp(id=nombre, hipotesis=hip, version=ver, fecha_inicio=fecha, datos=f'registro/{archivo} (privado: cuotas de API-Football)',
        horizonte=horiz, n=len(Rr), metricas=metricas(list(zip(c, kk))) if Rr else None,
        produccion_mismos_partidos=metricas(list(zip(pv, kk))) if Rr else None, diferencia_vs_produccion=dif, estado=veredicto,
        regla=f'n ≥ {nmin} resueltos e IC95 entero debajo de 0 (hoy {len(Rr)} de {nmin})', nota=f'{len(S)} congelados en total')

D = leer('data/modelos/distribuciones_evaluacion.json') or {}
exp(id='SOMBRA-GOLES', hipotesis='La distribución de goles candidata (goles-sombra v3.2) mejora más de 2,5 y ambos marcan.',
    version='goles-sombra v3.2', fecha_inicio='2026-12-21', datos='data/modelos/distribuciones_evaluacion.json',
    horizonte='congelado antes del inicio', n=D.get('n'), diferencia_vs_produccion={'brier_o25': D.get('candidato_menos_actual', {}).get('o25'),
    'brier_btts': D.get('candidato_menos_actual', {}).get('btts'), 'ic95': None}, estado='en evaluación',
    regla='n ≥ 300 antes de concluir', nota='Mercados de goles, no 1X2. Sin IC hasta llegar a 300.')

# ---------- 3. otros experimentos ya medidos (se traen tal cual, con su fuente) ----------
CL = leer('data/modelos/calibracion_liga_sombra.json') or {}
pr = CL.get('prueba', {})
exp(id='CAL-LIGA', hipotesis='Calibrar el v2 por liga (W, S) mejora el 1X2.', version=CL.get('version'), fecha_inicio='2026-12-21',
    datos='data/modelos/calibracion_liga_sombra.json', horizonte='antes del inicio (reconstruido)', n=pr.get('n'),
    diferencia_vs_produccion={'brier': pr.get('candidato_menos_actual', {}).get('brier', {}).get('dif'),
                              'ic95_brier': pr.get('candidato_menos_actual', {}).get('brier', {}).get('ic95')},
    estado='rechazado', regla='IC incluye 0 (+0,00002): no mejora.')
AL = leer(os.path.join(PF, 'lab_marcadores', 'alineaciones_ultimo.json')) or {}
x18 = AL.get('X18', {}).get('T', {})
exp(id='ALINEACIONES-1X2', hipotesis='Los titulares habituales ausentes (once oficial) mejoran el 1X2 del v2.',
    version='pendiente (base X18 del laboratorio de marcadores)', fecha_inicio=None,
    datos='crudo/apifootball/historia/alineaciones.json (privado, API-Football)', horizonte='~1 h antes del inicio (cuando sale el once)',
    n=AL.get('n', {}).get('con_dato'), estado='pendiente', regla='Mismo protocolo: parámetro en S1, control S2, decisión en T, IC por bloques.',
    nota=f"En marcador exacto (privado) X18 mejoró el log loss en T: {x18.get('dif')} IC {x18.get('ic95')} (n {x18.get('n')}). Falta medirlo en 1X2 y separar el horizonte de 1 h del de 24 h.")
INV = leer('data/modelos/inventario.json') or {}
for j, r in enumerate(INV.get('rechazadas', [])):
    exp(id=f'RECH-{j + 1:02d}', hipotesis=f"{r['variable']} mejora {r['mercado']}.", version='registrado', datos='data/modelos/inventario.json (rechazadas)',
        horizonte='reconstruido', diferencia_vs_produccion={'brier': r.get('dif_brier'), 'ic95_brier': r.get('ic95')},
        estado='rechazado' if r['estado'].startswith('rechazada') else 'en evaluación', nota=r['estado'])
REC = leer('data/modelos/recalibracion_experimental.json') or {}
exp(id='RECAL-ISO-TEMP', hipotesis='Recalibración isotónica o por temperatura mejora el 1X2.', version=REC.get('metodo'),
    fecha_inicio=REC.get('corte'), datos='data/modelos/recalibracion_experimental.json', horizonte='reconstruido',
    estado='rechazado', nota='Medido sobre el 40/60 (A) y el E; no superó al modelo sin recalibrar. Ver el archivo.')


# ---------- 4. diagnóstico de errores del registro publicado (287) por tipo de partido ----------
U = leer(os.environ.get('AD_UNIVERSO', 'data/ledger/universo.json')) or {}
RK = {'1': 0, 'X': 1, '2': 2}
EV0 = [u for u in U.get('partidos', []) if u.get('estado') == 'evaluado']
# un evaluado sin las tres probabilidades o sin resultado válido no se cuenta (y se informa); los duplicados se cuentan una vez
_vistos, EV = set(), []
for u in EV0:
    if len(u.get('p_ppm') or []) == 3 and u.get('resultado') in RK and u.get('fixture') not in _vistos:
        _vistos.add(u.get('fixture')); EV.append(u)


def seg(nombre, f):
    G = defaultdict(list)
    for u in EV:
        G[f(u)].append(([x / 1e6 for x in u['p_ppm']], RK[u['resultado']]))
    out = []
    for g, F in sorted(G.items(), key=lambda x: str(x[0])):
        m = metricas(F)
        out.append({'segmento': g, **m, 'aviso': 'muestra chica: no concluir' if m['n'] < 30 else None})
    return {'por': nombre, 'grupos': out}


def banda_fav(u):
    p = max(u['p_ppm']) / 1e6
    return '≥ 60 %' if p >= .6 else '50-60 %' if p >= .5 else '40-50 %' if p >= .4 else '< 40 %'


DIAG = {'n': len(EV), 'aviso': 'muestra chica: no concluir' if len(EV) < 30 else None, 'total': metricas([([x / 1e6 for x in u['p_ppm']], RK[u['resultado']]) for u in EV]) if EV else None,
        'segmentos': [seg('liga', lambda u: u['comp']), seg('favorito del modelo', lambda u: banda_fav(u)),
                      seg('resultado real', lambda u: {'1': 'ganó local', 'X': 'empate', '2': 'ganó visitante'}[u['resultado']]),
                      seg('favorito local o visitante', lambda u: 'local' if u['p_ppm'][0] >= u['p_ppm'][2] else 'visitante')],
        'empates': {'p_media_empate': sum(u['p_ppm'][1] for u in EV) / 1e6 / len(EV) if EV else None,
                    'frecuencia_empate': sum(u['resultado'] == 'X' for u in EV) / len(EV) if EV else None,
                    'empate_como_favorito': sum(u['p_ppm'][1] == max(u['p_ppm']) for u in EV)}}

# ---------- 5. calidad y cobertura de datos por liga ----------
COB = leer(os.environ.get('AD_COBERTURA', 'data/cobertura.json')) or []
CAL = []
for c in COB:
    fin = c.get('finalizados') or 0
    CAL.append({'liga': c['c'], 'partidos': c.get('partidos'), 'finalizados': fin, 'con_modelo': c.get('con_modelo'),
                'pct_con_modelo': (c.get('con_modelo') or 0) / fin if fin else None, 'dif_marcador': c.get('dif_marcador'),
                'en_registro_publicado': sum(u['comp'] == c['c'] for u in EV)})
pend = [u for u in U.get('partidos', []) if u.get('estado') != 'evaluado']
CALIDAD = {'por_liga': CAL, 'registro_estados': dict(sorted(
    {e: sum(u.get('estado') == e for u in U.get('partidos', [])) for e in {u.get('estado') for u in U.get('partidos', [])}}.items())),
    'duplicados_fixture': len(U.get('partidos', [])) - len({u['fixture'] for u in U.get('partidos', [])}),
    'evaluados_sin_marcador': sum(not u.get('marcador') for u in EV),
    'evaluados_excluidos_incompletos_o_repetidos': len(EV0) - len(EV)}


def puede_repetirse(variable, version_datos, hipotesis_nueva=False):
    """Regla V19: un experimento rechazado solo se repite con hipótesis nueva o datos nuevos (otra versión de datos)."""
    previos = [r for r in R if r['estado'] == 'rechazado' and variable.lower() in (r['hipotesis'] or '').lower()]
    return not previos or hipotesis_nueva or all(version_datos != r.get('datos') for r in previos)


os.makedirs(SAL, exist_ok=True)
out = {'generado': HOY, 'produccion': {'id': 'v2', 'componente_backtest': PROD,
       'detalle': 'Dixon-Coles con peso por tiempo + Elo logístico, calibrado, con momento (p.m.e de lab_precision.py, app.js lo usa como p1/px/p2)'},
       'regla_estado': 'pendiente / en evaluación / rechazado / aprobado por Favio. "Aprobado por Favio" solo con su OK por escrito; este script nunca lo escribe.',
       'experimentos': redondear(R), 'diagnostico_publicado': redondear(DIAG), 'calidad_cobertura': redondear(CALIDAD)}
json.dump(out, open(os.path.join(SAL, 'registro_experimentos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{len(R)} experimentos -> {SAL}/registro_experimentos.json')
for r in R:
    d = r['diferencia_vs_produccion'] or {}
    print(f"  {r['id']:18s} n {str(r['n']):>5s}  Δ {d.get('brier')}  IC {d.get('ic95_brier')}  {r['estado']}")
