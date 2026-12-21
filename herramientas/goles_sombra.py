"""AD Count Calibration en SOMBRA (Research Lab 014, ad-count-calibration). 21-dic-2026.
Uso: python3 -I herramientas/goles_sombra.py [data/partidos.json] [salida.json]
Pregunta: los mercados de goles de la ficha (más de 2,5, ambos marcan, marcador) ¿le ganan a la frecuencia de la liga?
Hallazgo previo (reconciliacion_sombra.py): NO. El Poisson del v2 queda peor que el promedio de la liga en los dos.
Candidato coherente (una sola matriz, sin mezclar marginales):
   lambda_local'  = w * eh + (1 - w) * promedio de goles del local en la liga (últimos 380 partidos ya jugados)
   lambda_visita' = w * ea + (1 - w) * promedio de goles del visitante en la liga
   q' = Poisson x Poisson con esas medias;  r' = q' * t_c / m_c con t = 1X2 v2 publicado (1X2 sin cambios).
Validación cronológica sin mirar el test: los partidos terminados posteriores al corte del v2 (2025-07-01) se parten en
dos mitades por fecha. w se elige en la PRIMERA mitad (grilla 0..1 de a 0,1, mínimo de Brier más de 2,5 + ambos marcan) y
se evalúa una sola vez en la SEGUNDA. IC 95 % por bootstrap de semanas (1.000, semilla fija). No se promueve nada."""
import json, math, sys, random, datetime as dt
from collections import defaultdict
F = sys.argv[1] if len(sys.argv) > 1 else 'data/partidos.json'
D = json.load(open(F)); P = D['partidos']; CORTE = D.get('modelo_v2', {}).get('corte', '2025-07-01')
N = 16
def pois(l):
    o, t = [], math.exp(-l)
    for k in range(N): o.append(t); t *= l / (k + 1)
    return o
cl = lambda h, a: 0 if h > a else 1 if h == a else 2
FN = sorted([p for p in P if p.get('st') == 'FINISHED' and p.get('gl') is not None], key=lambda p: p['f'])
lg = defaultdict(list); cal = defaultdict(list); filas = []
# v3.1 (21-dic): solo partidos con kickoff ESTRICTAMENTE anterior. Antes, los partidos de la misma hora que quedaban antes en el
# orden entraban como "ya jugados" (fuga mínima). Ahora se calcula todo el grupo de la misma hora y recién después se suma.
from itertools import groupby
for _, G in groupby(FN, key=lambda p: p['f']):
    G = list(G)
    for p in G:
        m = p.get('m') or {}; L = lg[p['c']][-380:]; Hc = cal[p['c']][-200:]
        kcal = (sum(x[0] for x in Hc) + 270) / (sum(x[1] for x in Hc) + 270) if Hc else 1.0   # goles reales / esperados, últimos 200 ya jugados, encogido hacia 1
        if p['f'] >= CORTE and m.get('eh') is not None and 'e' in m and len(L) >= 50:
            n = len(L)
            filas.append(dict(p=p, mh=sum(x[0] for x in L) / n, ma=sum(x[1] for x in L) / n, bo=sum(x[2] for x in L) / n, bb=sum(x[3] for x in L) / n, k=kcal,
                              sem=dt.date.fromisoformat(p['f'][:10]).isocalendar()[:2]))
    for p in G:
        m = p.get('m') or {}
        if m.get('eh') is not None: cal[p['c']].append((p['gl'] + p['gv'], m['eh'] + m['ea']))
        lg[p['c']].append((p['gl'], p['gv'], p['gl'] + p['gv'] >= 3, p['gl'] > 0 and p['gv'] > 0))
def puntajes(f, wv):
    w, uk = wv if isinstance(wv, tuple) else (wv, 0)
    p, m = f['p'], f['p']['m']; k = f['k'] if uk else 1.0
    a_, b_ = pois(w * m['eh'] * k + (1 - w) * f['mh']), pois(w * m['ea'] * k + (1 - w) * f['ma'])
    q = [[a_[h] * b_[a] for a in range(N)] for h in range(N)]; s = sum(map(sum, q))
    mc = [0.0, 0.0, 0.0]
    for h in range(N):
        for a in range(N): q[h][a] /= s; mc[cl(h, a)] += q[h][a]
    if any(mc[c] == 0 and m['e'][c] > 0 for c in range(3)): return None
    r = [[q[h][a] * m['e'][cl(h, a)] / mc[cl(h, a)] for a in range(N)] for h in range(N)]
    po = sum(r[h][a] for h in range(N) for a in range(N) if h + a >= 3); pb = sum(r[h][a] for h in range(1, N) for a in range(1, N))
    y3, yb = p['gl'] + p['gv'] >= 3, p['gl'] > 0 and p['gv'] > 0
    tg = p['gl'] + p['gv']
    o15 = sum(r[h][a] for h in range(N) for a in range(N) if h + a >= 2); o35 = sum(r[h][a] for h in range(N) for a in range(N) if h + a >= 4)
    lm = 1 - sum(r[0][a] for a in range(N)); vm = 1 - sum(r[h][0] for h in range(N))
    return dict(o25=(po - y3) ** 2, btts=(pb - yb) ** 2, ll=-math.log(max(r[min(p['gl'], N - 1)][min(p['gv'], N - 1)], 1e-12)), po=po, pb=pb,
                o15=(o15 - (tg >= 2)) ** 2, o35=(o35 - (tg >= 4)) ** 2, lm=(lm - (p['gl'] > 0)) ** 2, vm=(vm - (p['gv'] > 0)) ** 2)
def base(f):
    p = f['p']; return dict(o25=(f['bo'] - (p['gl'] + p['gv'] >= 3)) ** 2, btts=(f['bb'] - (p['gl'] > 0 and p['gv'] > 0)) ** 2)
h = len(filas) // 2; A, B = filas[:h], filas[h:]
grilla = [(i / 10, uk) for uk in (0, 1) for i in range(11)]   # (w, usa factor de calibración en línea)
def media(L, w, k): X = [puntajes(f, w) for f in L]; X = [x for x in X if x]; return sum(x[k] for x in X) / len(X)
ent = {f'w={w[0]} cal={w[1]}': dict(o25=round(media(A, w, 'o25'), 6), btts=round(media(A, w, 'btts'), 6), ll=round(media(A, w, 'll'), 5)) for w in grilla}
wb = min(grilla, key=lambda w: ent[f'w={w[0]} cal={w[1]}']['o25'] + ent[f'w={w[0]} cal={w[1]}']['btts'])
for f in B: f['m1'] = puntajes(f, (1.0, 0)); f['mw'] = puntajes(f, wb); f['b'] = base(f)
B = [f for f in B if f['m1'] and f['mw']]
def comp(L, g1, g0, k, reps=1000, sem=20261223):
    rb = random.Random(sem); d = lambda X: sum(f[g1][k] - f[g0][k] for f in X) / len(X)
    bl = defaultdict(list)
    for f in L: bl[f['sem']].append(f)
    BL = list(bl.values()); bs = sorted(d([f for b in (rb.choice(BL) for _ in BL) for f in b]) for _ in range(reps))
    return dict(dif=round(d(L), 5), ic95=[round(bs[int(.025 * reps)], 5), round(bs[int(.975 * reps) - 1], 5)])
prueba = dict(n=len(B), desde=B[0]['p']['f'][:10], hasta=B[-1]['p']['f'][:10],
              medias={g: {k: round(sum(f[g][k] for f in B) / len(B), 6) for k in (('o25', 'btts', 'll') if g != 'b' else ('o25', 'btts'))} for g in ('m1', 'mw', 'b')},
              encogido_menos_actual={k: comp(B, 'mw', 'm1', k) for k in ('o25', 'btts', 'll')},
              otros_mercados_menos_actual={k: comp(B, 'mw', 'm1', k) for k in ('o15', 'o35', 'lm', 'vm')},   # 014: si empeora alguno, se documenta
              encogido_menos_liga={k: comp(B, 'mw', 'b', k) for k in ('o25', 'btts')},
              actual_menos_liga={k: comp(B, 'm1', 'b', k) for k in ('o25', 'btts')})
# calibración por bandas de "más de 2,5" en la prueba (encogido)
bandas = defaultdict(lambda: [0, 0, 0.0])
for f in B:
    x = bandas[min(9, int(f['mw']['po'] * 10))]; x[0] += 1; x[1] += f['p']['gl'] + f['p']['gv'] >= 3; x[2] += f['mw']['po']
prueba['calibracion_mas25_encogido'] = {f'{10 * k}-{10 * k + 10} %': dict(n=v[0], predicho=round(100 * v[2] / v[0], 1), observado=round(100 * v[1] / v[0], 1)) for k, v in sorted(bandas.items()) if v[0] >= 30}
pl = defaultdict(list)
for f in B: pl[f['p']['c']].append(f)
prueba['por_liga'] = {c: dict(n=len(L), o25=comp(L, 'mw', 'm1', 'o25', 300), btts=comp(L, 'mw', 'm1', 'btts', 300)) for c, L in sorted(pl.items()) if len(L) >= 100}
# ---------- sensibilidad (014 §4: análisis de sensibilidad de bloque). SOLO INFORMATIVA: no cambia el w elegido. ----------
# 1) vecinos de w en la prueba: si el resultado depende de un w exacto, el candidato es frágil.
vec = [(round(wb[0] + d, 1), wb[1]) for d in (-0.2, -0.1, 0.0, 0.1, 0.2) if 0 <= wb[0] + d <= 1]
sens_w = {}
for wv in vec:
    X = [(puntajes(f, wv), f['m1']) for f in B]; X = [(x, y) for x, y in X if x]
    sens_w[f'w={wv[0]} cal={wv[1]}'] = {k: round(sum(x[k] - y[k] for x, y in X) / len(X), 5) for k in ('o25', 'btts')}
# 2) bloques del bootstrap: 1, 2 y 4 semanas.
def comp_bloque(L, g1, g0, k, semanas, reps=1000, sem=20261224):
    rb = random.Random(sem); d = lambda X: sum(f[g1][k] - f[g0][k] for f in X) / len(X)
    bl = defaultdict(list)
    for f in L: y, w = f['sem']; bl[(y, (w - 1) // semanas)].append(f)
    BL = list(bl.values()); bs = sorted(d([f for b in (rb.choice(BL) for _ in BL) for f in b]) for _ in range(reps))
    return [round(bs[int(.025 * reps)], 5), round(bs[int(.975 * reps) - 1], 5)]
sens_b = {f'{s_} sem': {k: comp_bloque(B, 'mw', 'm1', k, s_) for k in ('o25', 'btts')} for s_ in (1, 2, 4)}
# 3) por tercios cronológicos de la prueba: ¿la mejora se sostiene en el tiempo o solo en un tramo?
t3 = len(B) // 3
sens_t = {f'{B[i * t3]["p"]["f"][:10]} a {B[min(len(B), (i + 1) * t3) - 1]["p"]["f"][:10]}': {k: round(sum(f['mw'][k] - f['m1'][k] for f in B[i * t3:(i + 1) * t3]) / t3, 5) for k in ('o25', 'btts')} for i in range(3)}
# 4) walk-forward mensual de verdad: para cada mes de la prueba, w (y si usa el factor) se eligen con TODOS los partidos
#    anteriores a ese mes (ventana creciente desde el corte del v2) y se evalúa ese mes. Así se ve si el método, no un w fijo,
#    sigue ganando cuando se reajusta con lo que había en cada momento.
mes = lambda f: f['p']['f'][:7]
TODO = [f for f in filas]
wf = []; memo = {}
def pun(f, wv):
    k = (f['p']['id'], wv)
    if k not in memo: memo[k] = puntajes(f, wv)
    return memo[k]
for M_ in sorted({mes(f) for f in B}):
    prev = [f for f in TODO if mes(f) < M_]; cur = [f for f in B if mes(f) == M_]
    if len(prev) < 500 or len(cur) < 50: continue
    sc = lambda wv: sum((lambda x: x['o25'] + x['btts'] if x else 0)(pun(f, wv)) for f in prev)
    wm = min(grilla, key=sc)
    X = [(pun(f, wm), f['m1'], f['b']) for f in cur]; X = [x for x in X if x[0]]
    wf.append(dict(mes=M_, n=len(X), w=wm[0], cal=wm[1],
                   o25=round(sum(a['o25'] - c['o25'] for a, c, _ in X) / len(X), 5), btts=round(sum(a['btts'] - c['btts'] for a, c, _ in X) / len(X), 5),
                   o25_liga=round(sum(a['o25'] - z['o25'] for a, _, z in X) / len(X), 5), btts_liga=round(sum(a['btts'] - z['btts'] for a, _, z in X) / len(X), 5)))
tot = sum(x['n'] for x in wf)
prueba['walk_forward_mensual'] = dict(meses=wf, ponderado=dict(n=tot, **{k: round(sum(x[k] * x['n'] for x in wf) / tot, 5) for k in ('o25', 'btts', 'o25_liga', 'btts_liga')}),
                                      meses_mejor_que_actual=dict(o25=sum(x['o25'] < 0 for x in wf), btts=sum(x['btts'] < 0 for x in wf), de=len(wf)),
                                      nota='w y factor elegidos cada mes solo con partidos anteriores; dif = candidato menos actual o menos liga')
prueba['sensibilidad'] = dict(vecinos_w=sens_w, ic95_por_bloque=sens_b, tercios=sens_t,
                              nota='informativa: el w ya estaba elegido con la primera mitad; dif = candidato menos actual (negativo = mejor)')
out = dict(generado=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), estado='SOMBRA: candidato, no promovido', version='goles-sombra v3.2',
           corte_v2=CORTE, entrenamiento=dict(n=len(A), desde=A[0]['p']['f'][:10], hasta=A[-1]['p']['f'][:10], grilla=ent, w_elegido=wb), prueba=prueba,
           nota='menor es mejor; dif = primero menos segundo; w elegido solo con la primera mitad; IC por bootstrap de semanas')
json.dump(out, open(sys.argv[2], 'w') if len(sys.argv) > 2 else sys.stdout, ensure_ascii=False, indent=1)
