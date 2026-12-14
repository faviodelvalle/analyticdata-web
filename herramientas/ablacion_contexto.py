#!/usr/bin/env python3
"""Ablación de variables contextuales (orden 007, puntos 13 y 14). 14-dic-2026. Backtest reconstruido, no predicciones publicadas.

Pregunta: ¿el descanso o la congestión de calendario mejoran la estimación fuera de muestra?
- Partidos: data/partidos.json (football-data.org), terminados. El descanso y la congestión se calculan con TODOS los partidos
  previos del equipo en la base (liga y copas que tengamos); solo datos anteriores a cada partido.
- Base (M0): la mejor ventana del estudio de la orden 006 = últimos 50 de los dos equipos, regularizada hacia la liga (k = 10).
- Para que la comparación sea justa, todos los modelos se recalibran con la MISMA regresión logística:
    M0  logit(p) = a + b·logit(base)
    M1  M0 + días de descanso del local y del visitante (tope 10)
    M2  M0 + partidos jugados en los 14 días previos (local y visitante)
    M3  M0 + las dos cosas
- Corte cronológico GLOBAL único para todas las ligas: se ajusta con partidos anteriores al corte y se mide en los posteriores.
- Diferencia de Brier contra M0 con intervalo bootstrap por partido (2.000 remuestreos). Una variable se acepta para revisión
  solo si el intervalo entero queda por debajo de 0 (mejora); si no, queda rechazada o pendiente. Se guardan todas las pruebas.
Uso: python3 -I herramientas/ablacion_contexto.py [--corte=AAAA-MM-DD] [salida.json]
"""
import json, math, os, sys, random, datetime
from collections import defaultdict

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CORTES = next((a.split('=')[1].split(',') for a in sys.argv if a.startswith('--corte=')), ['2026-02-01', '2026-05-01'])
OUT = next((a for a in sys.argv[1:] if not a.startswith('--')), os.path.join(RAIZ, 'data', 'modelos', 'registro_variables.json'))
P = sorted([p for p in json.load(open(os.path.join(RAIZ, 'data/partidos.json'), encoding='utf-8'))['partidos']
            if p.get('st') == 'FINISHED' and p.get('gl') is not None], key=lambda p: (p['f'], p['id']))
EV = {'mas_2_5': lambda p: p['gl'] + p['gv'] > 2.5, 'ambos_marcan': lambda p: p['gl'] > 0 and p['gv'] > 0}
MIN, K = 50, 10
dia = lambda f: datetime.datetime.fromisoformat(f.replace('Z', '+00:00'))
hist, fechas = defaultdict(list), defaultdict(list)
liga = defaultdict(lambda: defaultdict(lambda: [0, 0]))
F = []
for p in P:
    H, A = hist[p['l']], hist[p['v']]
    if len(H) >= MIN and len(A) >= MIN and fechas[p['l']] and fechas[p['v']]:
        d = dia(p['f'])
        desc = [min(10, (d - fechas[t][-1]).total_seconds() / 86400) for t in (p['l'], p['v'])]
        cong = [sum(1 for x in fechas[t][-10:] if (d - x).days < 14) for t in (p['l'], p['v'])]
        r = {'f': p['f'][:10], 'c': p['c'], 'desc': desc, 'cong': cong}
        for e, f in EV.items():
            s, n = liga[p['c']][e]; base = s / n if n else 0.5
            a = sum(x[e] for x in H[-50:]); b = sum(x[e] for x in A[-50:])
            r[e] = ((a + b + K * base) / (100 + K), 1 if f(p) else 0)
        F.append(r)
    for t in (p['l'], p['v']):
        hist[t].append({e: 1 if f(p) else 0 for e, f in EV.items()}); fechas[t].append(dia(p['f']))
    for e, f in EV.items():
        liga[p['c']][e][0] += 1 if f(p) else 0; liga[p['c']][e][1] += 1

lg = lambda q: math.log(max(1e-6, q) / max(1e-6, 1 - q))
sig = lambda z: 1 / (1 + math.exp(-max(-30, min(30, z))))


def ajustar(X, y, it=60):
    """regresión logística por Newton-Raphson (con un poco de regularización para estabilidad)"""
    m = len(X[0]); w = [0.0] * m
    for _ in range(it):
        g = [0.0] * m; Hm = [[1e-6 * (i == j) for j in range(m)] for i in range(m)]
        for x, t in zip(X, y):
            q = sig(sum(a * b for a, b in zip(w, x))); r = q - t; v = q * (1 - q)
            for i in range(m):
                g[i] += r * x[i]
                for j in range(m):
                    Hm[i][j] += v * x[i] * x[j]
        # resolver Hm · d = g (Gauss)
        M = [row[:] + [g[i]] for i, row in enumerate(Hm)]
        for i in range(m):
            piv = max(range(i, m), key=lambda k: abs(M[k][i])); M[i], M[piv] = M[piv], M[i]
            for k in range(m):
                if k != i:
                    c = M[k][i] / M[i][i]
                    M[k] = [a - c * b for a, b in zip(M[k], M[i])]
        d = [M[i][m] / M[i][i] for i in range(m)]
        w = [a - b for a, b in zip(w, d)]
        if max(abs(x) for x in d) < 1e-8:
            break
    return w


DISENO = {'M0 base recalibrada': lambda r, e: [1, lg(r[e][0])],
          'M1 + descanso': lambda r, e: [1, lg(r[e][0]), r['desc'][0] / 10, r['desc'][1] / 10],
          'M2 + congestión 14 días': lambda r, e: [1, lg(r[e][0]), r['cong'][0] / 4, r['cong'][1] / 4],
          'M3 + descanso y congestión': lambda r, e: [1, lg(r[e][0]), r['desc'][0] / 10, r['desc'][1] / 10, r['cong'][0] / 4, r['cong'][1] / 4]}
def correr(CORTE):
    R = {'corte_global': CORTE, 'eventos': {}, 'variables': []}
    TR = [r for r in F if r['f'] < CORTE]; TE = [r for r in F if r['f'] >= CORTE]
    random.seed(7)
    B_IDX = [[random.randrange(len(TE)) for _ in TE] for _ in range(2000)]
    R.update(entrenamiento=len(TR), evaluacion=len(TE))
    for e in EV:
        pred, tabla = {}, {}
        for nom, fx in DISENO.items():
            w = ajustar([fx(r, e) for r in TR], [r[e][1] for r in TR])
            pred[nom] = [(sig(sum(a * b for a, b in zip(w, fx(r, e)))), r[e][1]) for r in TE]
            tabla[nom] = {'brier': round(sum((q - y) ** 2 for q, y in pred[nom]) / len(TE), 5), 'coeficientes': [round(x, 4) for x in w]}
        tabla['sin recalibrar (ventana 50 regularizada)'] = {'brier': round(sum((r[e][0] - r[e][1]) ** 2 for r in TE) / len(TE), 5)}
        for nom in list(DISENO)[1:]:
            dif = [(a[0] - a[1]) ** 2 - (b[0] - b[1]) ** 2 for a, b in zip(pred[nom], pred['M0 base recalibrada'])]
            boots = sorted(sum(dif[i] for i in idx) / len(idx) for idx in B_IDX)
            lo, hi, med = boots[50], boots[1949], sum(dif) / len(dif)
            estado = 'aceptada para revisión (requiere aprobación de FAVIO)' if hi < 0 else ('rechazada' if lo > 0 or med >= 0 else 'pendiente: mejora no significativa')
            tabla[nom].update(dif_vs_M0=round(med, 6), ic95=[round(lo, 6), round(hi, 6)], estado=estado)
            R['variables'].append({'variable': nom.split('+ ')[-1], 'evento': e, 'dif_brier': round(med, 6), 'ic95': [round(lo, 6), round(hi, 6)], 'estado': estado})
        R['eventos'][e] = {'frecuencia_evaluacion': round(sum(r[e][1] for r in TE) / len(TE), 4), 'modelos': tabla}

    return R


res = {'generado': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'), 'origen': 'backtest reconstruido (no publicado)',
       'desde': F[0]['f'] if F else None, 'hasta': F[-1]['f'] if F else None, 'partidos': len(F),
       'regla': 'mismo conjunto de partidos y acontecimientos para todos los modelos; corte común para todas las ligas; una variable se acepta para revisión solo si el IC 95 % bootstrap de la diferencia de Brier queda entero por debajo de 0',
       'limitacion': 'el descanso y la congestión se calculan con los partidos de data/partidos.json (ligas y Champions); faltan copas nacionales y Europa League, así que el descanso real puede ser menor',
       'pruebas': [correr(c) for c in CORTES]}
res['variables'] = res['pruebas'][-1]['variables']
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for R in res['pruebas']:
    print('corte', R['corte_global'], R['entrenamiento'], '/', R['evaluacion'])
    for v in R['variables']:
        print('  ', v['evento'], v['variable'], v['dif_brier'], v['ic95'], v['estado'])
