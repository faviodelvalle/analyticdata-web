"""ANALYTIC DATA - laboratorio de precisión del 1X2 (pedido de FAVIO, 2026-12-04).
Uso: python3 -I lab_precision.py <web/data/partidos.json> [salida.json]

Compara el modelo actual con métodos abiertos y conocidos, siempre con la misma regla:
se elige y ajusta todo con partidos ANTERIORES al corte (2025-07-01) y se mide en los
partidos posteriores (validación), igual que el laboratorio de la web (#modelos).

Modelos:
  A  actual: 40-60 de Poisson simple (últimos 20) y Elo calibrado por tramos (K=20, sin localía)
  B  Dixon-Coles con peso por tiempo (Dixon y Coles 1997): fuerzas de ataque y defensa por liga,
     localía propia de cada liga, partidos viejos pesan menos (vida media elegida en entrenamiento)
  C  Elo mejorado (estilo ClubElo/World Football Elo): localía, K y margen elegidos en entrenamiento,
     probabilidades con logística en vez de tramos
  D  momento (web/momento.js) como dato extra
  E  combinación de B y C con calibración final (temperatura y empate), pesos elegidos en entrenamiento
Métrica principal: Brier de 3 resultados (más bajo = mejor). También log-loss y acierto del favorito.
"""
import json, math, sys
from collections import defaultdict
from datetime import datetime
import numpy as np

CORTE = '2025-07-01'
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
ARCH = ARGS[0]
SAL = ARGS[1] if len(ARGS) > 1 else None
ESCRIBIR = '--escribir' in sys.argv   # agrega p.m.e (modelo v2) a partidos.json
P = json.load(open(ARCH, encoding='utf-8'))['partidos']
F = sorted([p for p in P if p.get('st') == 'FINISHED' and p.get('gl') is not None], key=lambda p: p['f'])
esfin = lambda p: p.get('st') == 'FINISHED' and p.get('gl') is not None
TODOS = sorted([p for p in P if p.get('l') and p.get('v') and p.get('st') not in ('CANCELLED', 'AWARDED')], key=lambda p: (p['f'], 0 if esfin(p) else 1))
res = lambda p: 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2
dia = lambda f: datetime.fromisoformat(f.replace('Z', '+00:00')).timestamp() / 86400.0


def evalua(L, f):
    br = ll = ac = 0.0
    for p in L:
        q, r = f(p), res(p)
        br += sum((q[i] - (1 if i == r else 0)) ** 2 for i in range(3))
        ll -= math.log(max(1e-6, q[r])); ac += 1 if max(range(3), key=lambda i: q[i]) == r else 0
    n = len(L) or 1
    return dict(n=len(L), brier=round(br / n, 4), logloss=round(ll / n, 4), acierto=round(ac / n, 4))


def norm(a):
    s = sum(a); return [x / s for x in a]


# ---------- A. modelo actual (copia exacta de labCalc en web/app.js) ----------
R, N, pre = {}, {}, {}
for p in F:
    rl, rv = R.get(p['l'], 1500), R.get(p['v'], 1500)
    pre[p['id']] = dict(d=rl - rv, nl=N.get(p['l'], 0), nv=N.get(p['v'], 0))
    e = 1 / (1 + 10 ** (-(rl - rv) / 400)); s = 1 if p['gl'] > p['gv'] else .5 if p['gl'] == p['gv'] else 0
    g = abs(p['gl'] - p['gv']); m = 1 if g <= 1 else 1.5 if g == 2 else (11 + g) / 8
    R[p['l']] = rl + 20 * m * (s - e); R[p['v']] = rv - 20 * m * (s - e)
    N[p['l']] = N.get(p['l'], 0) + 1; N[p['v']] = N.get(p['v'], 0) + 1
binf = lambda d: max(-8, min(8, round(d / 50)))
tr = [p for p in F if p['f'] < CORTE and pre[p['id']]['nl'] >= 10 and pre[p['id']]['nv'] >= 10]
T = defaultdict(lambda: [1, 1, 1])
for p in tr: T[binf(pre[p['id']]['d'])][res(p)] += 1
eloA = lambda p: norm(T[binf(pre[p['id']]['d'])]) if binf(pre[p['id']]['d']) in T else [1 / 3] * 3
PO = lambda p: [p['m']['p1'], p['m']['px'], p['m']['p2']]
trc = [p for p in F if p['f'] < CORTE and p.get('m') and pre[p['id']]['nl'] >= 10 and pre[p['id']]['nv'] >= 10]
mixA = lambda w: (lambda p: [w * PO(p)[i] + (1 - w) * eloA(p)[i] for i in range(3)])
wA = min([i / 10 for i in range(11)], key=lambda w: evalua(trc, mixA(w))['brier'])
modA = mixA(wA)
VA = [p for p in F if p['f'] >= CORTE and p.get('m') and pre[p['id']]['nl'] >= 10 and pre[p['id']]['nv'] >= 10]
TRAIN = trc  # mismos partidos de entrenamiento que usa la web para elegir pesos

# ---------- B. Dixon-Coles con peso por tiempo ----------
fac = [math.factorial(i) for i in range(11)]
PM = np.array([[1.0]])


def probs_dc(lh, la, rho):
    i = np.arange(11)
    ph = np.exp(-lh) * lh ** i / np.array(fac); pa = np.exp(-la) * la ** i / np.array(fac)
    M = np.outer(ph, pa)
    M[0, 0] *= 1 - lh * la * rho; M[0, 1] *= 1 + lh * rho; M[1, 0] *= 1 + la * rho; M[1, 1] *= 1 - rho
    p1 = np.tril(M, -1).sum(); px = np.trace(M); p2 = np.triu(M, 1).sum(); s = p1 + px + p2
    return [p1 / s, px / s, p2 / s]


def ajusta(hist, t0, xi, k):
    """Máxima verosimilitud Poisson ponderada (Maher/Dixon-Coles) con encogimiento k hacia el promedio."""
    eq = sorted({x for h in hist for x in (h[1], h[2])}); ix = {e: n for n, e in enumerate(eq)}
    if not hist: return None
    H = np.array([ix[h[1]] for h in hist]); A = np.array([ix[h[2]] for h in hist])
    gh = np.array([h[3] for h in hist], float); ga = np.array([h[4] for h in hist], float)
    w = np.exp(-xi * (t0 - np.array([h[0] for h in hist])))
    n = len(eq); at = np.ones(n); de = np.ones(n)
    mu = max(.3, (w * (gh + ga)).sum() / (2 * w.sum())); hf = 1.2
    for _ in range(25):
        eh = mu * hf * at[H] * de[A]; ea = mu * at[A] * de[H]
        num = np.bincount(H, w * gh, n) + np.bincount(A, w * ga, n) + k
        den = np.bincount(H, w * eh / at[H], n) + np.bincount(A, w * ea / at[A], n) + k
        at = num / den; at /= np.exp(np.log(at).mean())
        eh = mu * hf * at[H] * de[A]; ea = mu * at[A] * de[H]
        num = np.bincount(A, w * gh, n) + np.bincount(H, w * ga, n) + k
        den = np.bincount(A, w * eh / de[A], n) + np.bincount(H, w * ea / de[H], n) + k
        de = num / den; de /= np.exp(np.log(de).mean())
        eh = mu * hf * at[H] * de[A]; ea = mu * at[A] * de[H]
        hf = (w * gh).sum() / max(1e-9, (w * eh / hf).sum())
        mu = (w * (gh + ga)).sum() / max(1e-9, (w * (eh / mu + ea / mu)).sum())
    return dict(ix=ix, at=at, de=de, mu=mu, hf=hf)


def predice_dc(xi, k, ventana=730):
    """Para cada partido de liga, ajusta con lo anterior de esa liga (reajuste semanal)."""
    out, porc = {}, defaultdict(list)
    for p in TODOS:
        if p['c'] != 'CL': porc[p['c']].append(p)
    for c, L in porc.items():
        fit, semana, hist = None, None, []
        for p in L:
            t = dia(p['f']); s = int(t // 7)
            if s != semana:
                semana = s; hv = [h for h in hist if t - h[0] <= ventana]
                fit = ajusta(hv, t, xi, k) if len(hv) >= 60 else None
            if fit and p['l'] in fit['ix'] and p['v'] in fit['ix']:
                a, d = fit['at'], fit['de']; i, j = fit['ix'][p['l']], fit['ix'][p['v']]
                out[p['id']] = (fit['mu'] * fit['hf'] * a[i] * d[j], fit['mu'] * a[j] * d[i])
            if esfin(p): hist.append((t, p['l'], p['v'], min(p['gl'], 10), min(p['gv'], 10)))
    return out


def rho_ml(lam, L):
    mejor, rb = -1e18, 0
    for r in np.arange(-0.2, 0.2001, 0.01):
        v = 0
        for p in L:
            if p['id'] not in lam: continue
            a, b = lam[p['id']]; x, y = min(p['gl'], 10), min(p['gv'], 10)
            t = 1 - a * b * r if (x, y) == (0, 0) else 1 + a * r if (x, y) == (0, 1) else 1 + b * r if (x, y) == (1, 0) else 1 - r if (x, y) == (1, 1) else 1
            v += -a + x * math.log(a) - b + y * math.log(b) + math.log(max(1e-9, t))
        if v > mejor: mejor, rb = v, round(float(r), 2)
    return rb


TRB = [p for p in F if p['f'] < CORTE and p['c'] != 'CL']
grilla = []
for xi in (0.0, 0.001, 0.0015, 0.002, 0.003, 0.006):           # vida media: infinita, ~460, ~230, ~115 días
    for k in (2.0, 6.0, 12.0):
        lam = predice_dc(xi, k)
        f = lambda p, lam=lam: probs_dc(*lam[p['id']], 0) if p['id'] in lam else modA(p)
        b = evalua([p for p in TRAIN if p['id'] in lam], f)['brier']
        grilla.append((b, xi, k)); print(f'  DC xi={xi} k={k}: Brier entrenamiento {b}', flush=True)
_, XI, K = min(grilla)
LAM = predice_dc(XI, K)
RHO = rho_ml(LAM, [p for p in TRB if p['id'] in LAM])
modB = lambda p: probs_dc(*LAM[p['id']], RHO) if p['id'] in LAM else modA(p)
print('DC elegido', XI, K, 'rho', RHO, flush=True)

def ajusta_softmax(X, y, l2=1e-3, iters=4000, lr=0.2):
    X = np.hstack([X, np.ones((len(X), 1))]); W = np.zeros((X.shape[1], 3))
    Y = np.eye(3)[y]
    for _ in range(iters):
        Z = X @ W; Z -= Z.max(1, keepdims=True); E = np.exp(Z); Pp = E / E.sum(1, keepdims=True)
        G = X.T @ (Pp - Y) / len(X) + l2 * W; G[:, 2] = 0; W -= lr * G; W[:, 2] = 0
    return W


def pred_softmax(W, x):
    z = np.append(np.array(x), 1.0) @ W; z -= z.max(); e = np.exp(z); return list(e / e.sum())


# ---------- C. Elo mejorado con logística ----------
def corre_elo(K, Hm, mg):
    R, N, d = {}, {}, {}
    for p in TODOS:
        rl, rv = R.get(p['l'], 1500), R.get(p['v'], 1500)
        d[p['id']] = (rl - rv + Hm, N.get(p['l'], 0), N.get(p['v'], 0))
        if not esfin(p): continue
        e = 1 / (1 + 10 ** (-(rl - rv + Hm) / 400)); s = 1 if p['gl'] > p['gv'] else .5 if p['gl'] == p['gv'] else 0
        g = abs(p['gl'] - p['gv']); m = (1 if g <= 1 else 1.5 if g == 2 else (11 + g) / 8) if mg else 1
        R[p['l']] = rl + K * m * (s - e); R[p['v']] = rv - K * m * (s - e)
        N[p['l']] = N.get(p['l'], 0) + 1; N[p['v']] = N.get(p['v'], 0) + 1
    return d


mejorC = None
for K_ in (15, 20, 30):
    for Hm in (0, 50, 80):
        for mg in (True,):
            d = corre_elo(K_, Hm, mg)
            L = [p for p in TRAIN]
            par = ajusta_softmax(np.array([[d[p['id']][0] / 400] for p in L]), np.array([res(p) for p in L]))
            b = evalua(L, lambda p: pred_softmax(par, [d[p['id']][0] / 400]))['brier']
            print(f'  Elo K={K_} H={Hm}: Brier entrenamiento {b}', flush=True)
            if not mejorC or b < mejorC[0]: mejorC = (b, K_, Hm, mg, par, d)
_, KC, HC, MGC, PARC, DC_ = mejorC
modC = lambda p: pred_softmax(PARC, [DC_[p['id']][0] / 400])

# ---------- D. momento (misma fórmula que web/momento.js) ----------
porEq = defaultdict(list)
for p in F:
    porEq[p['l']].append(p); porEq[p['v']].append(p)


def momento(eq, f):
    L = [q for q in porEq[eq] if q['f'] < f][-8:]
    if len(L) < 4: return 50.0
    pts, esp = [], []
    for q in L:
        loc = q['l'] == eq; gf, gc = (q['gl'], q['gv']) if loc else (q['gv'], q['gl'])
        pts.append(3 if gf > gc else 1 if gf == gc else 0)
        if q.get('m'):
            a = [q['m']['p1'], q['m']['px'], q['m']['p2']]; esp.append(3 * (a[0] if loc else a[2]) + a[1])
        else: esp.append(None)
    u6 = [(x, e) for x, e in zip(pts[-6:], esp[-6:]) if e is not None]
    sobre = sum(x - e for x, e in u6) / len(u6) if u6 else 0
    tend = (sum(pts[-4:]) / 4 - sum(pts[-8:-4]) / max(1, len(pts[-8:-4]))) if len(pts) >= 8 else 0
    dg = []
    for q in L[-5:]:
        loc = q['l'] == eq; dg.append((q['gl'] - q['gv']) if loc else (q['gv'] - q['gl']))
    return 50 + 50 * math.tanh(.9 * sobre + .25 * tend + .2 * sum(dg) / len(dg))


MOM = {p['id']: momento(p['l'], p['f']) - momento(p['v'], p['f']) for p in TODOS}

# ---------- E. combinación + calibración (logística multinomial sobre log-probabilidades) ----------
def feats(p, con_mom):
    b, c = modB(p), modC(p)
    x = [math.log(b[0] / b[2]), math.log(b[1]), math.log(c[0] / c[2]), math.log(c[1])]
    if con_mom: x.append(MOM[p['id']] / 50)
    return x


TRE = [p for p in TRAIN if p['id'] in LAM]
Xs = np.array([feats(p, False) for p in TRE]); ys = np.array([res(p) for p in TRE])
W0 = ajusta_softmax(Xs, ys); modE = lambda p: pred_softmax(W0, feats(p, False)) if p['id'] in LAM else modC(p)
Xm = np.array([feats(p, True) for p in TRE])
W1 = ajusta_softmax(Xm, ys); modEm = lambda p: pred_softmax(W1, feats(p, True)) if p['id'] in LAM else modC(p)
coef_mom = round(float(W1[4, 0] - W1[4, 1]), 3)
# diferencia E contra A con intervalo bootstrap (1.000 remuestreos de los partidos de validación)
def brier1(q, r): return sum((q[i] - (1 if i == r else 0)) ** 2 for i in range(3))

# ---------- resultados ----------
VB = [p for p in VA if p['c'] != 'CL']   # las ligas (CL no tiene Poisson en la web)
tabla = []
for clave, nombre, f in [('A', f'Actual ({round(100 * wA)} % Poisson + {round(100 - 100 * wA)} % Elo)', modA),
                         ('B', f'Dixon-Coles con peso por tiempo (vida media {round(math.log(2) / XI) if XI else "sin"} días, rho {RHO})', modB),
                         ('C', f'Elo mejorado (K {KC}, localía {HC}, logística)', modC),
                         ('E', 'Combinado B + C calibrado', modE),
                         ('Em', 'Combinado B + C calibrado + momento', modEm),
                         ('azar', 'Azar (1/3 cada uno)', lambda p: [1 / 3] * 3)]:
    tabla.append(dict(k=clave, modelo=nombre, **evalua(VB, f)))
por_liga = {}
for c in sorted({p['c'] for p in VB}):
    L = [p for p in VB if p['c'] == c]
    por_liga[c] = {k: evalua(L, f)['brier'] for k, f in (('A', modA), ('E', modE))} | {'n': len(L)}
# calibración del ganador: probabilidad dicha vs frecuencia real, en 10 tramos
def calib(f):
    B = defaultdict(lambda: [0, 0, 0.0])
    for p in VB:
        q, r = f(p), res(p)
        for i in range(3):
            t = min(9, int(q[i] * 10)); B[t][0] += 1; B[t][1] += (1 if r == i else 0); B[t][2] += q[i]
    return [dict(tramo=f'{t * 10}-{t * 10 + 10} %', n=B[t][0], dicho=round(B[t][2] / B[t][0], 3), real=round(B[t][1] / B[t][0], 3)) for t in sorted(B) if B[t][0] >= 20]
out = dict(generado=datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC'), corte=CORTE, n_entrenamiento=len(TRAIN), n_validacion=len(VB),
           desde=VB[0]['f'][:10], hasta=VB[-1]['f'][:10], tabla=tabla, por_liga=por_liga, coef_momento=coef_mom,
           calibracion_A=calib(modA), calibracion_E=calib(modE),
           parametros=dict(wA=wA, dc_xi=XI, dc_k=K, rho=RHO, elo_K=KC, elo_H=HC, elo_W=PARC.round(5).tolist(), W=W0.round(5).tolist()))
VBd = np.array([brier1(modE(p), res(p)) - brier1(modA(p), res(p)) for p in VB]); rng = np.random.default_rng(7)
bs = [VBd[rng.integers(0, len(VBd), len(VBd))].mean() for _ in range(1000)]
out['dif_E_menos_A'] = dict(media=round(float(VBd.mean()), 4), ic95=[round(float(np.percentile(bs, 2.5)), 4), round(float(np.percentile(bs, 97.5)), 4)])
print('dif E-A', out['dif_E_menos_A'])
print(json.dumps(out['tabla'], ensure_ascii=False, indent=1))
print('por liga', por_liga)
print('momento coef', coef_mom)
if SAL: json.dump(out, open(SAL, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# filas por predicción (orden 005, exportación para auditoría): RECONSTRUIDAS, no publicadas en su momento
FIL = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--filas=')), None)
if FIL:
    import csv
    with open(FIL, 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh); w.writerow(['match_id', 'kickoff_utc', 'competition', 'model', 'p_home', 'p_draw', 'p_away', 'outcome', 'origin'])
        for p in VB:
            for k, f in (('A', modA), ('E', modE)) + ((('B', modB), ('C', modC), ('Em', modEm)) if '--filas-todo' in sys.argv else ()):
                q = f(p); w.writerow([p['id'], p['f'], p['c'], k, *[round(float(x), 4) for x in q], 'HDA'[res(p)], 'backtest_reconstruido'])
    print('filas escritas en', FIL)

if ESCRIBIR:
    n = 0
    for p in P:
        if p.get('m') and p['id'] in LAM and p['f'] >= CORTE and p['c'] != 'CL':
            q = modEm(p); p['m']['e'] = [round(float(x), 4) for x in q]
            p['m']['eh'], p['m']['ea'] = round(float(LAM[p['id']][0]), 2), round(float(LAM[p['id']][1]), 2); n += 1
    D = json.load(open(ARCH, encoding='utf-8')); D['partidos'] = P
    D['modelo_v2'] = dict(brier_validacion={t['k']: t['brier'] for t in tabla}, n_validacion=len(VB), corte=CORTE, metodo='Dixon-Coles con peso por tiempo + Elo + momento, combinados con regresión logística ajustada antes del corte')
    json.dump(D, open(ARCH, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('modelo v2 escrito en', n, 'partidos')
