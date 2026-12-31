"""ANALYTIC DATA - AD Calibration Mirror (plan de 90 días, semana 3; informe 06 n.º 3 del 19-dic-2026).
Uso (desde la raíz del repo): python3 -I herramientas/calibracion_espejo.py [salida]
  salida por defecto: data/modelos/calibracion_espejo.json

Curvas de calibración del 1X2 por CLASE (local, empate, visitante), por liga y por fuente, con intervalo de Wilson,
y Brier contra una línea de base que no mira el futuro:
  - publicado: data/ledger/universo.json (última versión antes del inicio) y su horizonte T-24 h. Pronósticos reales, sellados.
  - validacion: data/partidos.json, v2 (p.m.e) en partidos terminados desde el corte 2025-07-01. Reconstruido (backtest).
Línea de base "frecuencia de la liga": proporción de local/empate/visitante en la liga con los partidos terminados ANTES
de cada partido (suavizado +1). Δ = Brier(modelo) − Brier(base), pareado, IC 95 % por bootstrap de bloques
(competición × semana ISO), 2.000 remuestreos, semilla 7. Brier Skill = 1 − Brier(modelo)/Brier(base).
Solo lee. No cambia modelos ni registros. Lo publicado y lo reconstruido van siempre por separado.
"""
import json, math, os, random, sys
from bisect import bisect_left
from collections import defaultdict
from datetime import datetime, timezone

SAL = sys.argv[1] if len(sys.argv) > 1 else 'data/modelos/calibracion_espejo.json'
CORTE = '2025-07-01'
BANDAS = [(i / 10, (i + 1) / 10) for i in range(10)]
P = json.load(open('data/partidos.json', encoding='utf-8'))['partidos']
U = json.load(open('data/ledger/universo.json', encoding='utf-8'))
fin = lambda p: p.get('st') == 'FINISHED' and p.get('gl') is not None and p.get('gv') is not None
res = lambda p: 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2

# línea de base sin mirar el futuro: frecuencias acumuladas por liga, por fecha
hist = defaultdict(list)
for p in sorted((p for p in P if fin(p)), key=lambda p: p['f']):
    hist[p['c']].append((p['f'], res(p)))
acum = {}
for c, L in hist.items():
    fechas, cuentas, cnt = [], [], [1, 1, 1]
    for f, r in L:
        fechas.append(f); cnt = cnt[:]; cnt[r] += 1; cuentas.append(cnt)
    acum[c] = (fechas, cuentas)


def base(c, f):
    if c not in acum:
        return [1 / 3] * 3
    fechas, cuentas = acum[c]
    i = bisect_left(fechas, f) - 1          # solo partidos que empezaron antes
    cnt = cuentas[i] if i >= 0 else [1, 1, 1]
    s = sum(cnt)
    return [x / s for x in cnt]


def wilson(k, n, z=1.96):
    if not n:
        return [None, None]
    ph = k / n; d = 1 + z * z / n; c = (ph + z * z / (2 * n)) / d; m = z * math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n)) / d
    return [round(max(0, c - m), 4), round(min(1, c + m), 4)]


br = lambda q, k: sum((q[i] - (i == k)) ** 2 for i in range(3))


def bootstrap(filas, B=2000, semilla=7):
    bl = defaultdict(list)
    for r in filas:
        y, w, _ = datetime.fromisoformat(r['f'].replace('Z', '+00:00')).isocalendar()
        bl[(r['c'], y, w)].append(br(r['q'], r['k']) - br(r['b'], r['k']))
    BL = list(bl.values()); rnd = random.Random(semilla); bs = []
    for _ in range(B):
        m = [BL[rnd.randrange(len(BL))] for _ in BL]
        bs.append(sum(sum(x) for x in m) / sum(len(x) for x in m))
    bs.sort()
    return [round(bs[int(.025 * B)], 4), round(bs[int(.975 * B) - 1], 4)]


def resumen(filas, con_liga=True):
    n = len(filas)
    if not n:
        return {'n': 0}
    bm = sum(br(r['q'], r['k']) for r in filas) / n
    bb = sum(br(r['b'], r['k']) for r in filas) / n
    ll = -sum(math.log(max(1e-12, r['q'][r['k']])) for r in filas) / n
    clases = []
    for c in range(3):
        pm = sum(r['q'][c] for r in filas) / n; k = sum(r['k'] == c for r in filas)
        bandas = []
        for lo, hi in BANDAS:
            X = [r for r in filas if lo <= r['q'][c] < hi or (hi == 1 and r['q'][c] == 1)]
            kk = sum(r['k'] == c for r in X)
            bandas.append({'desde': lo, 'hasta': hi, 'n': len(X), 'ocurrio': kk,
                           'p_media': round(sum(r['q'][c] for r in X) / len(X), 4) if X else None,
                           'frecuencia': round(kk / len(X), 4) if X else None, 'wilson95': wilson(kk, len(X))})
        w = wilson(k, n)
        clases.append({'clase': '1X2'[c], 'p_media': round(pm, 4), 'frecuencia': round(k / n, 4), 'wilson95': w,
                       'sesgo_pp': round(100 * (pm - k / n), 1), 'fuera_de_wilson': not (w[0] <= pm <= w[1]), 'bandas': bandas})
    # acierto: el resultado con más probabilidad fue el que ocurrió (en empate de probabilidades, el primero, igual que ledger.py)
    ac = sum(r['q'].index(max(r['q'])) == r['k'] for r in filas)
    out = {'n': n, 'aciertos': ac, 'aciertos_wilson95': wilson(ac, n), 'brier': round(bm, 4), 'brier_base_liga': round(bb, 4), 'brier_azar': round(2 / 3, 4), 'logloss': round(ll, 4),
           'skill_vs_liga': round(1 - bm / bb, 4), 'skill_vs_azar': round(1 - bm / (2 / 3), 4),
           'delta_vs_liga': round(bm - bb, 4), 'ic95_delta_vs_liga': bootstrap(filas) if n >= 30 else None, 'clases': clases}
    if con_liga:
        por = defaultdict(list)
        for r in filas:
            por[r['c']].append(r)
        out['ligas'] = [{'c': c, 'n': len(L), 'brier': round(sum(br(r['q'], r['k']) for r in L) / len(L), 4),
                         'brier_base_liga': round(sum(br(r['b'], r['k']) for r in L) / len(L), 4)} for c, L in sorted(por.items()) if len(L) >= 20]
    return out


val = [{'f': p['f'], 'c': p['c'], 'q': p['m']['e'], 'k': res(p), 'b': base(p['c'], p['f'])}
       for p in P if fin(p) and p['f'] >= CORTE and (p.get('m') or {}).get('e')]
RS = {'1': 0, 'X': 1, '2': 2}
pub, t24 = [], []
for u in U['partidos']:
    if u.get('estado') != 'evaluado' or u.get('resultado') not in RS:
        continue
    k = RS[u['resultado']]
    if u.get('p_ppm'):
        pub.append({'f': u['kickoff'], 'c': u['comp'], 'q': [x / 1e6 for x in u['p_ppm']], 'k': k, 'b': base(u['comp'], u['kickoff'])})
    if u.get('t24_p_ppm'):
        t24.append({'f': u['kickoff'], 'c': u['comp'], 'q': [x / 1e6 for x in u['t24_p_ppm']], 'k': k, 'b': base(u['comp'], u['kickoff'])})

# ¿Se corrige el sesgo por clase? Prueba preregistrada (protocolo CH-008): p_k ∝ p_k·exp(a_k), a = (a1, 0, a2),
# ajustado SOLO con la validación anterior a 2026; evaluado en V1 (2026-ene a jun) y V2 (desde 2026-jul). Gate: Δ ≤ −0,005 e IC < 0 en ambas.
def corr(e, a):
    w = [e[0] * math.exp(a[0]), e[1], e[2] * math.exp(a[1])]; s = sum(w)
    return [x / s for x in w]


ent = [r for r in val if r['f'] < '2026-01-01']
g = [i / 100 for i in range(-20, 21)]
a_opt = min(((x, y) for x in g for y in g), key=lambda ab: sum(br(corr(r['q'], ab), r['k']) for r in ent)) if ent else (0, 0)


def ventana(L):
    if not L:
        return None
    F = [dict(r, b=r['q'], q=corr(r['q'], a_opt)) for r in L]      # base = v2 sin corregir
    d = sum(br(r['q'], r['k']) - br(r['b'], r['k']) for r in F) / len(F)
    return {'n': len(F), 'delta': round(d, 5), 'ic95': bootstrap(F)}


W1 = ventana([r for r in val if '2026-01-01' <= r['f'] < '2026-07-01']); W2 = ventana([r for r in val if r['f'] >= '2026-07-01'])
ok = lambda w: w and w['delta'] <= -0.005 and w['ic95'][1] < 0
correccion = {'variable': 'corrección del sesgo por clase (local/visitante)', 'parametros': {'a_local': a_opt[0], 'a_visitante': a_opt[1]},
              'entrenamiento_n': len(ent), 'ventana_1': W1, 'ventana_2': W2,
              'estado': 'candidata para revisión de FAVIO' if ok(W1) and ok(W2) else 'rechazada'}

try:
    MODELO = json.load(open('data/ledger/resumen.json', encoding='utf-8')).get('modelo')
except OSError:
    MODELO = None
out = {'modelo': MODELO, 'generado': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
       'metodo': 'Calibración por clase con Wilson 95 %; línea de base = frecuencia de la liga con partidos anteriores (suavizado +1); Δ pareado con IC por bloques competición × semana.',
       'fuentes': {
           'publicado': {'titulo': 'Publicado: última versión antes del inicio', 'tipo': 'sellado', 'actualizado': U.get('actualizado'), **resumen(pub)},
           't24': {'titulo': 'Publicado: 24 h antes o más', 'tipo': 'sellado', 'actualizado': U.get('actualizado'), **resumen(t24)},
           'validacion': {'titulo': f'Validación del v2 desde {CORTE} (reconstruido)', 'tipo': 'backtest', 'desde': CORTE, **resumen(val)},
       }, 'correccion_sesgo': correccion}
os.makedirs(os.path.dirname(os.path.abspath(SAL)), exist_ok=True)
json.dump(out, open(SAL, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('corrección', correccion)
for k, v in out['fuentes'].items():
    print(k, v['n'], 'Brier', v.get('brier'), 'base liga', v.get('brier_base_liga'), 'Δ', v.get('delta_vs_liga'), v.get('ic95_delta_vs_liga'),
          '| sesgos', [(c['clase'], c['sesgo_pp'], c['fuera_de_wilson']) for c in v.get('clases', [])])
