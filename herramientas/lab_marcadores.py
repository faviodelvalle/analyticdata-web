#!/usr/bin/env python3
"""AD Exact Score Intelligence Lab V1.0 (orden de FAVIO, 21-dic-2026). LABORATORIO PRIVADO — MODELOS EXPERIMENTALES.

Uso (desde la raíz del repo analyticdata-web):
  python3 -I herramientas/lab_marcadores.py backtest      # validación histórica con orden temporal estricto
  python3 -I herramientas/lab_marcadores.py prospectivo   # registra (solo agrega) predicciones de partidos que todavía no empezaron
  python3 -I herramientas/lab_marcadores.py evaluar       # mide las predicciones registradas cuyo partido ya terminó (archivo aparte)
  python3 -I herramientas/lab_marcadores.py verificar     # recalcula la cadena de hashes; código 3 si algo no coincide
  python3 -I herramientas/lab_marcadores.py panel         # arma el paquete del panel (#admin-lab) y el SQL de carga para Supabase

Reglas (punto 2 de la orden):
- No toca el 1X2 de producción (p.m.e) ni data/registro_modelo.json ni el ledger: solo LEE data/partidos.json.
- Los datos de API-Football son privados: este script los lee del disco de proyecto y escribe TODO en AD_LAB_DIR
  (por defecto /mnt/project-files/analyticdata-web/lab_marcadores), fuera del repo web público. En el repo público
  solo se guarda data/lab_marcadores/sellos.json: huellas SHA-256 sin contenido, para fechar el registro.
- Faltante = None/NaN, nunca 0. Nada se inventa: si no hay datos suficientes, el modelo no predice y se cuenta como faltante.
- Matriz de 0 a 10 goles por equipo (121 celdas) más "resto" = masa de la cola; todo suma 1.

Modelos (punto 6):
  REF_L  frecuencia histórica de marcadores de la liga (730 días anteriores, suavizada)      referencia simple
  REF_P  Poisson con el promedio de goles de la liga (sin información de equipos)            referencia simple
  A      AD Poisson: λ del Poisson simple de producción (m.lh/m.la, últimos 20) o equivalente propio
  B      AD Dixon-Coles: λ del v2 de producción (m.eh/m.ea) + corrección de marcadores bajos (rho)
  C      AD Poisson bivariado (Karlis y Ntzoufras 2003): covarianza λ3 sobre los λ de B
  D      AD Elo + Poisson: λ de la liga movido por la diferencia de Elo, combinado con A
  F      AD Machine Learning: gradient boosting con pérdida Poisson (scikit-learn), con faltantes nativos
  G      AD Bayesian: fuerzas de ataque y defensa Gamma-Poisson dinámicas, predictiva binomial negativa
  H      AD Ensemble: mezcla lineal de matrices, pesos elegidos en S2 (nunca en la prueba final)
  E      AD xG Intelligence: experimento aparte sobre el historial de API-Football (xG pasado vs goles pasados)

Protocolo temporal (punto 11): S1 = 2025-07-01 a 2025-12-31 (ajuste de parámetros y entrenamiento de F),
S2 = 2026-01-01 a 2026-02-28 (pesos del ensamble), T = desde 2026-03-01 (evaluación final, no se toca para elegir nada).
Cada partido usa solo partidos terminados ANTES de su inicio.
"""
import bisect, csv, glob, hashlib, io, json, math, os, sys
from collections import Counter, defaultdict, deque
from datetime import datetime, timezone

import numpy as np

VERSION = 'lab-marcadores-1.0.1'   # 1.0.1: solo cambia el informe de ligas de API-Football; los modelos son los de 1.0.0 (registro EXP-ES-001)
G = 11                                   # 0..10 goles
PART = os.environ.get('AD_PART', 'data/partidos.json')   # para evaluar con los datos frescos de main sin tocar la rama
AFDIR = os.environ.get('AD_AF_DIR', '/mnt/project-files/analyticdata-web/crudo/apifootball')
HIST = os.path.join(AFDIR, 'historia', 'partidos.json')
OUT = os.environ.get('AD_LAB_DIR', '/mnt/project-files/analyticdata-web/lab_marcadores')
SELLOS = 'data/lab_marcadores/sellos.json'
S1, S2, T0 = '2025-07-01', '2026-01-01', '2026-03-01'
# ligas que football-data.org no cubre y API-Football sí, con historial suficiente (una temporada)
AF_LIGAS = {203: ('TR1', 'Süper Lig', 'Turquía'), 197: ('GR1', 'Super League 1', 'Grecia'), 179: ('SC1', 'Premiership', 'Escocia'),
            144: ('BE1', 'Jupiler Pro League', 'Bélgica'), 207: ('CH1', 'Super League', 'Suiza')}
FD_NOM = {'PL': ('Premier League', 'Inglaterra'), 'ELC': ('Championship', 'Inglaterra'), 'PD': ('LaLiga', 'España'), 'SA': ('Serie A', 'Italia'),
          'BL1': ('Bundesliga', 'Alemania'), 'FL1': ('Ligue 1', 'Francia'), 'DED': ('Eredivisie', 'Países Bajos'), 'PPL': ('Primeira Liga', 'Portugal'),
          'BSA': ('Brasileirão', 'Brasil')}
MODELOS = ['REF_L', 'REF_P', 'A', 'B', 'C', 'D', 'F', 'G', 'H']
NOMBRE = {'REF_L': 'Frecuencia de la liga (referencia)', 'REF_P': 'Poisson de la liga (referencia)', 'A': 'AD Poisson', 'B': 'AD Dixon-Coles',
          'C': 'AD Poisson bivariado', 'D': 'AD Elo + Poisson', 'F': 'AD Machine Learning', 'G': 'AD Bayesian', 'H': 'AD Ensemble'}
NOW = lambda: datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
ts = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()
iso = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00')).astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
LF = np.array([math.lgamma(k + 1) for k in range(G)])
K = np.arange(G)


def sha_file(p):
    h = hashlib.sha256()
    with open(p, 'rb') as fh:
        for b in iter(lambda: fh.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


# ======================= matrices =======================
def pmf_p(l):
    l = max(l, 1e-6); return np.exp(-l + K * math.log(l) - LF)


def pmf_nb(m, r):
    """binomial negativa con media m y forma r (r→∞ = Poisson)"""
    m = max(m, 1e-6); p = r / (r + m)
    lg = np.array([math.lgamma(k + r) - math.lgamma(r) for k in range(G)]) - LF
    return np.exp(lg + r * math.log(p) + K * math.log(1 - p))


def m_pois(lh, la):
    return np.outer(pmf_p(lh), pmf_p(la))


def m_dc(lh, la, rho):
    M = m_pois(lh, la)
    t00, t01, t10, t11 = 1 - lh * la * rho, 1 + lh * rho, 1 + la * rho, 1 - rho
    if min(t00, t01, t10, t11) <= 0:
        return M
    M[0, 0] *= t00; M[0, 1] *= t01; M[1, 0] *= t10; M[1, 1] *= t11   # suma total sin cambios (propiedad de Dixon-Coles)
    return M


def m_bp(lh, la, l3):
    """Poisson bivariado: X = Y1 + Y3, Y = Y2 + Y3 con medias marginales lh y la"""
    l3 = min(l3, 0.9 * min(lh, la)); l1, l2 = lh - l3, la - l3
    p1, p2, p3 = pmf_p(l1), pmf_p(l2), pmf_p(l3)
    M = np.zeros((G, G))
    for k in range(G):
        M[k:, k:] += p3[k] * np.outer(p1[:G - k], p2[:G - k])
    return M


def m_freq(cnt, n, lh, la, alfa=20.0):
    """frecuencia observada de la liga + alfa partidos ficticios repartidos con la forma Poisson de la liga"""
    return (cnt + alfa * m_pois(lh, la)) / (n + alfa)


def resumen_matriz(M):
    resto = max(0.0, 1.0 - M.sum())
    p1 = np.tril(M, -1).sum(); px = np.trace(M); p2 = np.triu(M, 1).sum(); s = p1 + px + p2
    tot = np.add.outer(K, K)
    o25 = M[tot >= 3].sum() + resto
    btts = M[1:, 1:].sum() + resto
    orden = np.argsort(-M, axis=None)[:5]
    top = [(int(i // G), int(i % G), float(M.flat[i])) for i in orden]
    return dict(p1x2=[p1 / s, px / s, p2 / s], o25=float(o25), btts=float(btts), top=top, resto=resto,
                lh=float((M.sum(1) * K).sum()), la=float((M.sum(0) * K).sum()))


def ppm_mat(M):
    """matriz + resto en enteros por millón que suman exactamente 1.000.000 (mayor resto)"""
    v = np.append(M.flatten(), max(0.0, 1 - M.sum())); v = v / v.sum() * 1e6
    b = np.floor(v).astype(int); falta = 1_000_000 - int(b.sum())
    for i in np.argsort(-(v - b), kind='stable')[:falta]:
        b[i] += 1
    return b[:-1].reshape(G, G).tolist(), int(b[-1])


# ======================= datos =======================
def cargar():
    D = json.load(open(PART, encoding='utf-8'))
    cat = json.load(open('data/catalogo.json', encoding='utf-8'))['equipos']
    nomfd = lambda i: (cat.get(str(i)) or {}).get('n') or str(i)
    M = []
    for p in D['partidos']:
        if p.get('c') not in FD_NOM or not p.get('l') or not p.get('v') or p.get('st') in ('CANCELLED', 'AWARDED', 'POSTPONED'):
            continue
        fin = p.get('st') == 'FINISHED' and p.get('gl') is not None
        M.append(dict(id='fd:%d' % p['id'], src='fd', c=p['c'], f=iso(p['f']), l='fd%d' % p['l'], v='fd%d' % p['v'], nl=nomfd(p['l']), nv=nomfd(p['v']),
                      gl=p['gl'] if fin else None, gv=p['gv'] if fin else None, fin=fin, m=p.get('m') or {}))
    gen_fd = D.get('generado')
    gen_af = None
    if os.path.exists(HIST):
        H = json.load(open(HIST, encoding='utf-8')); gen_af = H.get('actualizado')
        eq = H['equipos']; nomaf = lambda i: (eq.get(str(i)) or [str(i)])[0]
        vistos = set()
        for h in H['partidos'].values():
            if h.get('lg') not in AF_LIGAS:
                continue
            fin = h.get('st') in ('FT', 'AET', 'PEN') and h.get('gl') is not None
            if h.get('st') in ('FT', 'AET', 'PEN') and not fin:
                continue
            gl, gv = h.get('gl'), h.get('gv')
            if fin and h.get('st') in ('AET', 'PEN') and h.get('hl') is not None:
                pass   # liga: no hay alargue; se deja el resultado de 90' que trae el proveedor
            M.append(dict(id='af:%d' % h['id'], src='af', c=AF_LIGAS[h['lg']][0], f=iso(h['f']), l='af%d' % h['l'], v='af%d' % h['v'], nl=nomaf(h['l']), nv=nomaf(h['v']),
                          gl=gl if fin else None, gv=gv if fin else None, fin=fin, m={}))
            vistos.add(h['id'])
        # próximos partidos (sin jugar) de esas ligas, de las agendas por día que ya baja la rutina (no gasta consultas)
        for fn in sorted(glob.glob(os.path.join(AFDIR, 'fixtures__date-*_timezone-*.json'))):
            try:
                r = json.load(open(fn, encoding='utf-8')).get('response') or []
            except Exception:
                continue
            for x in r:
                lg, fx = x['league']['id'], x['fixture']
                if lg not in AF_LIGAS or fx['id'] in vistos or fx['status']['short'] not in ('NS', 'TBD'):
                    continue
                vistos.add(fx['id'])
                M.append(dict(id='af:%d' % fx['id'], src='af', c=AF_LIGAS[lg][0], f=iso(fx['date']), l='af%d' % x['teams']['home']['id'], v='af%d' % x['teams']['away']['id'],
                              nl=x['teams']['home']['name'], nv=x['teams']['away']['name'], gl=None, gv=None, fin=False, m={}))
    M.sort(key=lambda p: (p['f'], p['id']))
    return M, dict(fd_generado=gen_fd, af_actualizado=gen_af, fd_sha256=sha_file(PART), af_sha256=sha_file(HIST) if os.path.exists(HIST) else None)


# ======================= variables previas al partido (punto 5) =======================
def variables(M):
    """Una pasada en orden temporal. Cada partido ve solo partidos terminados antes de su inicio."""
    eqh = defaultdict(list)            # equipo -> [(t, gf, gc, local)]
    lig = defaultdict(list)            # liga -> [(t, gl, gv)]
    R, N = {}, Counter()
    pend = []                          # terminados que todavía no se volcaron (mismo instante)
    for p in M:
        t = ts(p['f']); p['t'] = t
        while pend and pend[0]['t'] < t:
            q = pend.pop(0)
            eqh[q['l']].append((q['t'], q['gl'], q['gv'], 1)); eqh[q['v']].append((q['t'], q['gv'], q['gl'], 0))
            lig[q['c']].append((q['t'], q['gl'], q['gv']))
            rl, rv = R.get(q['l'], 1500), R.get(q['v'], 1500)
            e = 1 / (1 + 10 ** (-(rl - rv + 60) / 400)); s = 1 if q['gl'] > q['gv'] else .5 if q['gl'] == q['gv'] else 0
            g = abs(q['gl'] - q['gv']); mg = 1 if g <= 1 else 1.5 if g == 2 else (11 + g) / 8
            R[q['l']] = rl + 20 * mg * (s - e); R[q['v']] = rv - 20 * mg * (s - e); N[q['l']] += 1; N[q['v']] += 1
        L = [x for x in lig[p['c']] if t - x[0] <= 365 * 86400]
        if len(L) >= 30:
            mh, ma = sum(x[1] for x in L) / len(L), sum(x[2] for x in L) / len(L)
        else:
            mh = ma = None
        L2 = [x for x in lig[p['c']] if t - x[0] <= 730 * 86400]
        cnt = np.zeros((G, G))
        for x in L2:
            cnt[min(x[1], 10), min(x[2], 10)] += 1

        def ult(e, n, solo=None):
            h = [x for x in eqh[e] if solo is None or x[3] == solo][-n:]
            if len(h) < max(3, n // 2):
                return None, None, len(h)
            return sum(x[1] for x in h) / len(h), sum(x[2] for x in h) / len(h), len(h)
        V = dict(mh=mh, ma=ma, n_liga=len(L), elo_d=(R.get(p['l'], 1500) - R.get(p['v'], 1500) + 60) if N[p['l']] >= 10 and N[p['v']] >= 10 else None,
                 elo_nl=N[p['l']], elo_nv=N[p['v']])
        for n in (5, 10, 20):
            V['gf%d_l' % n], V['gc%d_l' % n], _ = ult(p['l'], n)
            V['gf%d_v' % n], V['gc%d_v' % n], _ = ult(p['v'], n)
        V['gfloc10_l'], V['gcloc10_l'], _ = ult(p['l'], 10, 1)
        V['gfvis10_v'], V['gcvis10_v'], _ = ult(p['v'], 10, 0)
        dl = [x[0] for x in eqh[p['l']]]; dv = [x[0] for x in eqh[p['v']]]
        V['descanso_l'] = round((t - dl[-1]) / 86400, 1) if dl else None
        V['descanso_v'] = round((t - dv[-1]) / 86400, 1) if dv else None
        V['ultimo_dato'] = datetime.fromtimestamp(max([x[0] for x in lig[p['c']]] or [0]), timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ') if lig[p['c']] else None
        p['V'] = V; p['cnt'] = cnt; p['n2'] = len(L2)
        if p['fin']:
            pend.append(p)
    return M


# ======================= Dixon-Coles propio para ligas de API-Football =======================
def ajusta_dc(hist, t0, xi=0.002, k=6.0):
    eq = sorted({x for h in hist for x in (h[1], h[2])}); ix = {e: n for n, e in enumerate(eq)}
    H = np.array([ix[h[1]] for h in hist]); A = np.array([ix[h[2]] for h in hist])
    gh = np.array([h[3] for h in hist], float); ga = np.array([h[4] for h in hist], float)
    w = np.exp(-xi * (t0 - np.array([h[0] for h in hist])))
    n = len(eq); at = np.ones(n); de = np.ones(n)
    mu = max(.3, (w * (gh + ga)).sum() / (2 * w.sum())); hf = 1.2
    for _ in range(25):
        eh = mu * hf * at[H] * de[A]; ea = mu * at[A] * de[H]
        at = (np.bincount(H, w * gh, n) + np.bincount(A, w * ga, n) + k) / (np.bincount(H, w * eh / at[H], n) + np.bincount(A, w * ea / at[A], n) + k)
        at /= np.exp(np.log(at).mean())
        eh = mu * hf * at[H] * de[A]; ea = mu * at[A] * de[H]
        de = (np.bincount(A, w * gh, n) + np.bincount(H, w * ga, n) + k) / (np.bincount(A, w * eh / de[A], n) + np.bincount(H, w * ea / de[H], n) + k)
        de /= np.exp(np.log(de).mean())
        eh = mu * hf * at[H] * de[A]; ea = mu * at[A] * de[H]
        hf = (w * gh).sum() / max(1e-9, (w * eh / hf).sum())
        mu = (w * (gh + ga)).sum() / max(1e-9, (w * (eh / mu + ea / mu)).sum())
    return dict(ix=ix, at=at, de=de, mu=mu, hf=hf)


def dc_af(M):
    """mismo método que el v2 (lab_precision.py), reajuste semanal, solo con lo anterior; mínimo 40 partidos de la liga"""
    por = defaultdict(list)
    for p in M:
        if p['src'] == 'af':
            por[p['c']].append(p)
    for c, L in por.items():
        fit, sem, hist = None, None, []
        for p in L:
            t = p['t']; s = int(t // (7 * 86400))
            if s != sem:
                sem = s; hv = [h for h in hist if t - h[0] <= 730 * 86400]
                fit = ajusta_dc(hv, t / 86400.0 * 86400 / 86400) if False else (ajusta_dc([(h[0] / 86400, *h[1:]) for h in hv], t / 86400) if len(hv) >= 40 else None)
            if fit and p['l'] in fit['ix'] and p['v'] in fit['ix']:
                a, d = fit['at'], fit['de']; i, j = fit['ix'][p['l']], fit['ix'][p['v']]
                p['m']['eh'] = float(fit['mu'] * fit['hf'] * a[i] * d[j]); p['m']['ea'] = float(fit['mu'] * a[j] * d[i]); p['m']['dc_propio'] = True
            if p['fin']:
                hist.append((t, p['l'], p['v'], min(p['gl'], 10), min(p['gv'], 10)))


# ======================= AD Bayesian (G) =======================
def bayes(M, delta=0.985, s0=8.0):
    """ataque y defensa por equipo ~ Gamma(α, β) con olvido δ hacia el prior; predictiva NB por equipo (incertidumbre incluida)"""
    st = {}
    out = {}
    for p in M:
        V = p['V']
        if V['mh'] is None:
            continue
        for e in (p['l'], p['v']):
            if e not in st:
                st[e] = [s0, s0, s0, s0, 0]      # αa, βa, αd, βd, n
        a_l, d_l, a_v, d_v = st[p['l']], st[p['l']], st[p['v']], st[p['v']]
        Ed_v = st[p['v']][2] / st[p['v']][3]; Ed_l = st[p['l']][2] / st[p['l']][3]
        Ea_l = st[p['l']][0] / st[p['l']][1]; Ea_v = st[p['v']][0] / st[p['v']][1]
        if st[p['l']][4] >= 5 and st[p['v']][4] >= 5:
            mh = V['mh'] * Ea_l * Ed_v; ma = V['ma'] * Ea_v * Ed_l
            out[p['id']] = (mh, st[p['l']][0], ma, st[p['v']][0])     # media y forma (α del ataque) de cada lado
        if p['fin']:
            gl, gv = min(p['gl'], 10), min(p['gv'], 10)
            for e in (p['l'], p['v']):
                s = st[e]
                for i in range(4):
                    s[i] = delta * s[i] + (1 - delta) * s0
            sl, sv = st[p['l']], st[p['v']]
            sl[0] += gl; sl[1] += V['mh'] * Ed_v          # ataque local
            sv[2] += gl; sv[3] += V['mh'] * Ea_l          # defensa visitante (goles recibidos)
            sv[0] += gv; sv[1] += V['ma'] * Ed_l
            sl[2] += gv; sl[3] += V['ma'] * Ea_v
            sl[4] += 1; sv[4] += 1
    return out


# ======================= λ por modelo =======================
def lam_A(p):
    m, V = p['m'], p['V']
    if m.get('lh') is not None and m.get('la') is not None:
        return m['lh'], m['la']
    if V['mh'] is None or V['gf20_l'] is None or V['gf20_v'] is None:
        return None
    mu = (V['mh'] + V['ma']) / 2
    return V['mh'] * (V['gf20_l'] / mu) * (V['gc20_v'] / mu), V['ma'] * (V['gf20_v'] / mu) * (V['gc20_l'] / mu)


def lam_B(p):
    m = p['m']
    return (m['eh'], m['ea']) if m.get('eh') is not None and m.get('ea') is not None else None


def lam_D(p, beta, w):
    V, a = p['V'], lam_A(p)
    if V['mh'] is None or V['elo_d'] is None or a is None:
        return None
    eh, ea = V['mh'] * math.exp(beta * V['elo_d'] / 400), V['ma'] * math.exp(-beta * V['elo_d'] / 400)
    return math.exp(w * math.log(eh) + (1 - w) * math.log(max(a[0], .05))), math.exp(w * math.log(ea) + (1 - w) * math.log(max(a[1], .05)))


FEATS = ['mh', 'ma', 'elo_d', 'gf5_l', 'gc5_l', 'gf5_v', 'gc5_v', 'gf10_l', 'gc10_l', 'gf10_v', 'gc10_v', 'gf20_l', 'gc20_l', 'gf20_v', 'gc20_v',
         'gfloc10_l', 'gcloc10_l', 'gfvis10_v', 'gcvis10_v', 'descanso_l', 'descanso_v']


def xrow(p):
    V, m = p['V'], p['m']
    x = [V.get(k) for k in FEATS] + [m.get('eh'), m.get('ea'), m.get('lh'), m.get('la')]
    return [np.nan if v is None else float(v) for v in x]


# ======================= construcción de todas las matrices =======================
class Lab:
    def __init__(self, M):
        self.M = M; self.par = {}

    def score(self, L, fn):
        s, n = 0.0, 0
        for p in L:
            Mx = fn(p)
            if Mx is None:
                continue
            s += -math.log(max(1e-12, Mx[min(p['gl'], 10), min(p['gv'], 10)])); n += 1
        return s / max(1, n), n

    def ajustar(self, fin):
        s1 = [p for p in fin if S1 <= p['f'] < S2 and p['src'] == 'fd']
        s2 = [p for p in fin if S2 <= p['f'] < T0 and p['src'] == 'fd']
        self.s1, self.s2 = s1, s2
        # rho de Dixon-Coles (B) por máxima verosimilitud en S1
        Lb = [p for p in s1 if lam_B(p)]
        self.par['rho'] = min(np.arange(-0.20, 0.2001, 0.01), key=lambda r: self.score(Lb, lambda p: m_dc(*lam_B(p), r))[0])
        self.par['rho'] = round(float(self.par['rho']), 2)
        # λ3 del bivariado (C)
        self.par['l3'] = min([0, .02, .05, .08, .12, .16, .2, .25, .3], key=lambda l3: self.score(Lb, lambda p: m_bp(*lam_B(p), l3))[0])
        # β y w del Elo + Poisson (D)
        La = [p for p in s1 if lam_D(p, 1, 1)]
        best = min(((b, w) for b in (.4, .6, .8, 1.0, 1.2, 1.5) for w in (0, .25, .5, .75, 1)), key=lambda bw: self.score(La, lambda p: m_pois(*lam_D(p, *bw)))[0])
        self.par['beta'], self.par['w'] = best
        # bayesiano (G): olvido y fuerza del prior
        mejor = None
        for de in (0.97, 0.98, 0.985, 0.99, 0.995):
            for s0 in (4.0, 8.0, 16.0):
                B = bayes(self.M, de, s0)
                sc = self.score([p for p in s1 if p['id'] in B], lambda p: np.outer(pmf_nb(B[p['id']][0], B[p['id']][1]), pmf_nb(B[p['id']][2], B[p['id']][3])))[0]
                if not mejor or sc < mejor[0]:
                    mejor = (sc, de, s0, B)
        _, self.par['delta'], self.par['s0'], self.B = mejor
        # ML (F): entrenado SOLO con S1 (también para medir S2 y T); para lo prospectivo se reentrena con todo lo terminado
        self.F = self._entrena_F([p for p in s1 if lam_B(p)])
        # ensamble (H): pesos en S2
        self._pesos_H(s2)

    def _entrena_F(self, L):
        try:
            from sklearn.ensemble import HistGradientBoostingRegressor
        except Exception:
            return None
        X = np.array([xrow(p) for p in L]); yh = np.array([p['gl'] for p in L]); ya = np.array([p['gv'] for p in L])
        mk = lambda: HistGradientBoostingRegressor(loss='poisson', max_depth=3, learning_rate=0.04, max_iter=250, min_samples_leaf=40, l2_regularization=1.0, random_state=7)
        fh, fa = mk().fit(X, yh), mk().fit(X, ya)
        self.par['F_n'] = len(L)
        return fh, fa

    def mat(self, p, k):
        V = p['V']
        if k == 'REF_L':
            return m_freq(p['cnt'], p['n2'], V['mh'], V['ma']) if V['mh'] is not None and p['n2'] >= 60 else None
        if k == 'REF_P':
            return m_pois(V['mh'], V['ma']) if V['mh'] is not None else None
        if k == 'A':
            a = lam_A(p); return m_pois(*a) if a else None
        if k == 'B':
            b = lam_B(p); return m_dc(*b, self.par['rho']) if b else None
        if k == 'C':
            b = lam_B(p); return m_bp(*b, self.par['l3']) if b else None
        if k == 'D':
            d = lam_D(p, self.par['beta'], self.par['w']); return m_pois(*d) if d else None
        if k == 'F':
            if not self.F or not lam_B(p):
                return None
            x = np.array([xrow(p)])
            return m_dc(float(self.F[0].predict(x)[0]), float(self.F[1].predict(x)[0]), self.par['rho'])
        if k == 'G':
            b = self.B.get(p['id'])
            return np.outer(pmf_nb(b[0], b[1]), pmf_nb(b[2], b[3])) if b else None
        if k == 'H':
            usa = [(w, j) for w, j in zip(self.par['H'], self.HK) if w > 0.001]     # solo los modelos con peso
            Ms = [self.mat(p, j) for _, j in usa]
            if any(x is None for x in Ms):
                return None
            return sum(w * x for (w, _), x in zip(usa, Ms)) / sum(w for w, _ in usa)
        raise KeyError(k)

    def _pesos_H(self, s2):
        from scipy.optimize import minimize
        self.HK = ['REF_L', 'B', 'C', 'D', 'F', 'G']
        L = [p for p in s2 if all(self.mat(p, j) is not None for j in self.HK)]
        P = np.array([[self.mat(p, j)[min(p['gl'], 10), min(p['gv'], 10)] for j in self.HK] for p in L])
        f = lambda z: -np.mean(np.log(np.maximum(1e-12, P @ (np.exp(z) / np.exp(z).sum()))))
        r = minimize(f, np.zeros(len(self.HK)), method='Nelder-Mead', options=dict(maxiter=4000, xatol=1e-4, fatol=1e-7))
        w = np.exp(r.x) / np.exp(r.x).sum()
        self.par['H'] = [round(float(x), 4) for x in w]; self.par['H_n'] = len(L)


# ======================= métricas (punto 10) =======================
def wilson(k, n, z=1.96):
    if not n:
        return [None, None]
    p = k / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return [round(max(0, c - h), 4), round(min(1, c + h), 4)]


def tipo(p, Mb):
    r = resumen_matriz(Mb); f = max(r['p1x2'][0], r['p1x2'][2]); tot = r['lh'] + r['la']
    t = ['favorito claro' if f >= 0.60 else 'equilibrado' if f < 0.42 else 'intermedio']
    t.append('muchos goles' if tot >= 3.0 else 'pocos goles' if tot <= 2.3 else 'goles medios')
    return t


def fila_eval(p, Mx):
    gl, gv = min(p['gl'], 10), min(p['gv'], 10)
    r = resumen_matriz(Mx)
    rank = int((Mx > Mx[gl, gv]).sum()) + 1
    res = 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2
    q = r['p1x2']
    o = 1 if p['gl'] + p['gv'] >= 3 else 0; b = 1 if p['gl'] > 0 and p['gv'] > 0 else 0
    return dict(rank=rank, top1=rank == 1, top3=rank <= 3, top5=rank <= 5, ls=-math.log(max(1e-12, Mx[gl, gv])), p_obs=float(Mx[gl, gv]),
                p_top1=r['top'][0][2], br1x2=sum((q[i] - (1 if i == res else 0)) ** 2 for i in range(3)), ll1x2=-math.log(max(1e-12, q[res])),
                hit1x2=int(np.argmax(q)) == res, eh=r['lh'] - p['gl'], ea=r['la'] - p['gv'], etot=r['lh'] + r['la'] - p['gl'] - p['gv'],
                bro25=(r['o25'] - o) ** 2, brbtts=(r['btts'] - b) ** 2, top=r['top'], lh=r['lh'], la=r['la'])


def agrega(F):
    n = len(F)
    if not n:
        return dict(n=0)
    s = lambda k: sum(f[k] for f in F)
    t1, t3, t5, h = s('top1'), s('top3'), s('top5'), s('hit1x2')
    return dict(n=n, top1=round(t1 / n, 4), top1_ic=wilson(t1, n), top3=round(t3 / n, 4), top3_ic=wilson(t3, n), top5=round(t5 / n, 4), top5_ic=wilson(t5, n),
                logloss_marcador=round(s('ls') / n, 4), brier_1x2=round(s('br1x2') / n, 4), logloss_1x2=round(s('ll1x2') / n, 4), acierto_1x2=round(h / n, 4),
                acierto_1x2_ic=wilson(h, n), mae_local=round(sum(abs(f['eh']) for f in F) / n, 3), mae_visit=round(sum(abs(f['ea']) for f in F) / n, 3),
                sesgo_local=round(s('eh') / n, 3), sesgo_visit=round(s('ea') / n, 3), mae_total=round(sum(abs(f['etot']) for f in F) / n, 3),
                brier_o25=round(s('bro25') / n, 4), brier_btts=round(s('brbtts') / n, 4), p_top1_media=round(s('p_top1') / n, 4))


def boot_dif(a, b, semanas, B=1000, seed=7):
    """diferencia pareada de log loss del marcador (a − b), bootstrap por bloques de semana ISO"""
    d = np.array(a) - np.array(b); blq = defaultdict(list)
    for i, w in enumerate(semanas):
        blq[w].append(i)
    ks = list(blq); rng = np.random.default_rng(seed); ms = []
    for _ in range(B):
        idx = [i for k in rng.choice(len(ks), len(ks)) for i in blq[ks[k]]]
        ms.append(d[idx].mean())
    return dict(media=round(float(d.mean()), 4), ic95=[round(float(np.percentile(ms, 2.5)), 4), round(float(np.percentile(ms, 97.5)), 4)], n=len(d))


def calib_top1(F):
    B = defaultdict(lambda: [0, 0, 0.0])
    for f in F:
        t = min(6, int(f['p_top1'] / 0.03)); B[t][0] += 1; B[t][1] += f['top1']; B[t][2] += f['p_top1']
    return [dict(tramo='%d-%d %%' % (3 * t, 3 * t + 3) if t < 6 else '18 % o más', n=v[0], dicho=round(v[2] / v[0], 4), real=round(v[1] / v[0], 4), ic=wilson(v[1], v[0]))
            for t, v in sorted(B.items())]


def calib_celdas(L, fn):
    cortes = [0, .01, .02, .04, .06, .08, .10, .13, .16, 1.01]; B = [[0, 0, 0.0] for _ in cortes[:-1]]
    for p in L:
        Mx = fn(p); gl, gv = min(p['gl'], 10), min(p['gv'], 10)
        for i in range(G):
            for j in range(G):
                q = Mx[i, j]; b = bisect.bisect_right(cortes, q) - 1; B[b][0] += 1; B[b][1] += (i == gl and j == gv); B[b][2] += q
    return [dict(tramo='%g-%g %%' % (100 * cortes[i], 100 * min(1, cortes[i + 1])), celdas=v[0], dicho=round(v[2] / v[0], 4) if v[0] else None,
                 real=round(v[1] / v[0], 4) if v[0] else None, ic=wilson(v[1], v[0])) for i, v in enumerate(B) if v[0]]


def errores(L, fn):
    """punto 12: por qué falla el marcador más probable (solo explica; no cambia ninguna predicción)"""
    c = Counter(); por_liga = defaultdict(lambda: [0, 0.0, 0.0])
    for p in L:
        f = fila_eval(p, fn(p)); pl = por_liga[p['c']]; pl[0] += 1; pl[1] += f['eh']; pl[2] += f['ea']
        if f['top1']:
            c['acierto'] += 1; continue
        if f['eh'] >= 1.0: c['local sobreestimado'] += 1
        elif -f['ea'] >= 1.0: c['visitante subestimado'] += 1
        elif f['etot'] >= 1.5: c['demasiados goles previstos'] += 1
        elif -f['etot'] >= 2.0: c['muy pocos goles previstos'] += 1
        elif f['top5']: c['variabilidad natural (en el top 5)'] += 1
        else: c['fuera del top 5 sin sesgo claro'] += 1
    return dict(causas=dict(c.most_common()), sesgo_por_liga={k: dict(n=v[0], local=round(v[1] / v[0], 3), visitante=round(v[2] / v[0], 3)) for k, v in sorted(por_liga.items())})


def frecuencia_marcadores(L):
    c = Counter('%d-%d' % (min(p['gl'], 9), min(p['gv'], 9)) for p in L); n = len(L)
    return [dict(m=k, n=v, f=round(v / n, 4)) for k, v in c.most_common(15)]


# ======================= backtest =======================
def preparar():
    M, fuentes = cargar(); variables(M); dc_af(M)
    lab = Lab(M); fin = [p for p in M if p['fin']]
    lab.ajustar(fin)
    return M, fuentes, lab, fin


def cmd_backtest():
    t_ini = datetime.now(timezone.utc)
    M, fuentes, lab, fin = preparar()
    T = [p for p in fin if p['f'] >= T0]
    out = dict(lab=VERSION, generado=NOW(), tipo='retrospectivo (backtest reconstruido, NO son predicciones publicadas antes de los partidos)',
               fuentes=fuentes, protocolo=dict(S1=[S1, S2], S2=[S2, T0], T=[T0, max(p['f'] for p in fin)[:10]],
                                               regla='cada partido usa solo partidos terminados antes de su inicio; parámetros en S1, pesos del ensamble en S2, T solo se mide'),
               parametros={k: v for k, v in lab.par.items()}, modelos={k: NOMBRE[k] for k in MODELOS})
    comunes = [p for p in T if all(lab.mat(p, k) is not None for k in MODELOS)]
    out['cobertura'] = dict(T=len(T), comunes=len(comunes), por_modelo={k: sum(1 for p in T if lab.mat(p, k) is not None) for k in MODELOS},
                            sin_datos={k: sum(1 for p in T if lab.mat(p, k) is None) for k in MODELOS},
                            por_fuente=dict(Counter(p['src'] for p in T)), ligas_af_sin_fd=dict(Counter(p['c'] for p in T if p['src'] == 'af')))
    F = {k: [fila_eval(p, lab.mat(p, k)) for p in comunes] for k in MODELOS}
    out['tabla'] = [dict(k=k, modelo=NOMBRE[k], **agrega(F[k])) for k in MODELOS]
    sem = [datetime.fromtimestamp(p['t'], timezone.utc).strftime('%G-%V') + p['c'] for p in comunes]
    out['vs_frecuencia_liga'] = {k: boot_dif([f['ls'] for f in F[k]], [f['ls'] for f in F['REF_L']], sem) for k in MODELOS if k != 'REF_L'}
    out['vs_poisson'] = {k: boot_dif([f['ls'] for f in F[k]], [f['ls'] for f in F['A']], sem) for k in MODELOS if k not in ('A',)}
    # referencia ingenua para el top 1: decir siempre el marcador más frecuente de S1 (elegido antes de T)
    fr = Counter((min(p['gl'], 10), min(p['gv'], 10)) for p in lab.s1); mf = fr.most_common(1)[0][0]
    k1 = sum(1 for p in comunes if (min(p['gl'], 10), min(p['gv'], 10)) == mf)
    out['siempre_el_mas_frecuente'] = dict(marcador='%d-%d' % mf, n=len(comunes), top1=round(k1 / len(comunes), 4), top1_ic=wilson(k1, len(comunes)))
    # ligas que solo cubre API-Football (una temporada de historia, Dixon-Coles propio): se miden aparte
    af = [p for p in T if p['src'] == 'af' and all(lab.mat(p, k) is not None for k in ('REF_P', 'B'))]
    out['ligas_api_football'] = dict(n=len(af), ligas=dict(Counter(p['c'] for p in af)),
                                     nota='historia corta y parcial (solo la temporada actual y los equipos que ya baja la rutina): A, D, F y G casi nunca tienen datos suficientes',
                                     tabla={k: agrega([fila_eval(p, lab.mat(p, k)) for p in af]) for k in ('REF_P', 'B')})
    out['por_liga'] = {}
    for c in sorted({p['c'] for p in comunes}):
        ix = [i for i, p in enumerate(comunes) if p['c'] == c]
        out['por_liga'][c] = {k: agrega([F[k][i] for i in ix]) for k in ('REF_L', 'A', 'B', 'G', 'H')}
    out['por_tipo'] = {}
    tp = [tipo(p, lab.mat(p, 'B')) for p in comunes]
    for t in ('favorito claro', 'intermedio', 'equilibrado', 'muchos goles', 'goles medios', 'pocos goles'):
        ix = [i for i, x in enumerate(tp) if t in x]
        out['por_tipo'][t] = {k: agrega([F[k][i] for i in ix]) for k in ('REF_L', 'A', 'B', 'H')}
    out['por_mes'] = {}
    for mes in sorted({p['f'][:7] for p in comunes}):
        ix = [i for i, p in enumerate(comunes) if p['f'][:7] == mes]
        out['por_mes'][mes] = {k: agrega([F[k][i] for i in ix]) for k in ('REF_L', 'A', 'B', 'H')}
    out['calibracion_top1'] = {k: calib_top1(F[k]) for k in ('REF_L', 'A', 'B', 'H')}
    out['calibracion_celdas'] = {k: calib_celdas(comunes, lambda p, k=k: lab.mat(p, k)) for k in ('B', 'H')}
    out['errores'] = {k: errores(comunes, lambda p, k=k: lab.mat(p, k)) for k in ('B', 'H')}
    out['frecuencia_real'] = frecuencia_marcadores(comunes)
    out['heatmap_promedio'] = {k: (sum(lab.mat(p, k) for p in comunes) / len(comunes))[:6, :6].round(4).tolist() for k in ('B', 'H')}
    real = np.zeros((6, 6))
    for p in comunes:
        if p['gl'] < 6 and p['gv'] < 6:
            real[p['gl'], p['gv']] += 1
    out['heatmap_real'] = (real / len(comunes)).round(4).tolist()
    # S2 también, para ver estabilidad (pesos del ensamble salen de acá: H en S2 es optimista)
    c2 = [p for p in lab.s2 if all(lab.mat(p, k) is not None for k in MODELOS)]
    out['tabla_S2'] = [dict(k=k, **agrega([fila_eval(p, lab.mat(p, k)) for p in c2])) for k in MODELOS]
    out['experimento_E_xg'] = experimento_xg()
    out['duracion_s'] = round((datetime.now(timezone.utc) - t_ini).total_seconds(), 1)
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, 'backtest_%s.json' % out['generado'][:10])
    json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(out, open(os.path.join(OUT, 'backtest_ultimo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # filas por partido (exportación CSV, punto 13): retrospectivas
    with open(os.path.join(OUT, 'backtest_filas.csv'), 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh); w.writerow(['match_id', 'kickoff_utc', 'liga', 'modelo', 'lambda_local', 'lambda_visit', 'top1', 'top3', 'top5', 'p_marcador_real', 'rank', 'real', 'origen'])
        for i, p in enumerate(comunes):
            for k in MODELOS:
                f = F[k][i]
                w.writerow([p['id'], p['f'], p['c'], k, round(f['lh'], 3), round(f['la'], 3), '%d-%d' % f['top'][0][:2], ' '.join('%d-%d' % t[:2] for t in f['top'][:3]),
                            ' '.join('%d-%d' % t[:2] for t in f['top'][:5]), round(f['p_obs'], 5), f['rank'], '%d-%d' % (p['gl'], p['gv']), 'backtest_reconstruido'])
    print(json.dumps(out['tabla'], ensure_ascii=False, indent=0))
    print('parametros', out['parametros'])
    print('vs REF_L', out['vs_frecuencia_liga'])
    print('escrito', dst)


# ======================= E: xG (experimento aparte, historial de API-Football) =======================
def experimento_xg():
    """¿Predice mejor el marcador un Poisson con xG pasado que uno con goles pasados? Mismos partidos, mismo método.
    λ_local = μh · (atq_local/μ) · (def_visit/μ), con promedios de los últimos 10 partidos con dato (mínimo 5), solo partidos anteriores."""
    if not os.path.exists(HIST):
        return dict(estado='sin historial de API-Football en este equipo')
    H = json.load(open(HIST, encoding='utf-8'))['partidos']
    L = sorted([h for h in H.values() if h.get('st') == 'FT' and h.get('gl') is not None and h.get('lg') in (39, 140, 135, 78, 61, 88, 94, 40, 71, 144, 179, 197, 203, 207, 128)],
               key=lambda h: h['f'])
    eq = defaultdict(list); lig = defaultdict(list); filas = []
    for h in L:
        t = ts(h['f']); lg = h['lg']
        Lg = [x for x in lig[lg] if t - x[0] <= 365 * 86400]
        xs = (h.get('s') or {})
        xl, xv = (xs.get('l') or {}).get('xg'), (xs.get('v') or {}).get('xg')

        def prom(e, idx):
            v = [x[idx] for x in eq[e] if x[idx] is not None][-10:]
            return sum(v) / len(v) if len(v) >= 5 else None
        if len(Lg) >= 30:
            mh, ma = sum(x[1] for x in Lg) / len(Lg), sum(x[2] for x in Lg) / len(Lg); mu = (mh + ma) / 2
            g = [prom(h['l'], 1), prom(h['l'], 2), prom(h['v'], 1), prom(h['v'], 2)]
            x = [prom(h['l'], 3), prom(h['l'], 4), prom(h['v'], 3), prom(h['v'], 4)]
            if None not in g and None not in x:
                lg_ = (mh * g[0] / mu * g[3] / mu, ma * g[2] / mu * g[1] / mu)
                lx_ = (mh * x[0] / mu * x[3] / mu, ma * x[2] / mu * x[1] / mu)
                filas.append((h['f'], lg, h['gl'], h['gv'], lg_, lx_))
        eq[h['l']].append((t, h['gl'], h['gv'], xl, xv)); eq[h['v']].append((t, h['gv'], h['gl'], xv, xl))
        lig[lg].append((t, h['gl'], h['gv']))
    sel = [f for f in filas if f[0] < T0]; tst = [f for f in filas if f[0] >= T0]

    def ls(F, w):
        s = 0
        for f in F:
            lh = math.exp(w * math.log(max(.05, f[5][0])) + (1 - w) * math.log(max(.05, f[4][0])))
            la = math.exp(w * math.log(max(.05, f[5][1])) + (1 - w) * math.log(max(.05, f[4][1])))
            s += -math.log(max(1e-12, m_pois(lh, la)[min(f[2], 10), min(f[3], 10)]))
        return s / max(1, len(F))
    wbest = min([0, .25, .5, .75, 1], key=lambda w: ls(sel, w)) if sel else None
    res = dict(estado='medido', n_seleccion=len(sel), n_prueba=len(tst), w_xg_elegido=wbest,
               logloss_marcador_prueba={'goles pasados': round(ls(tst, 0), 4), 'xG pasado': round(ls(tst, 1), 4), 'mezcla elegida': round(ls(tst, wbest), 4) if wbest is not None else None},
               nota='Cálculo propio con xG de API-Football (privado): solo se guardan agregados. Mismo método de Poisson, cambia solo la variable.')
    return res


# ======================= registro prospectivo inalterable (punto 9) =======================
def canon(o):
    return json.dumps(o, sort_keys=True, separators=(',', ':'), ensure_ascii=True)


def leer_registro():
    fn = os.path.join(OUT, 'registro', 'predicciones.jsonl')
    if not os.path.exists(fn):
        return fn, []
    return fn, [json.loads(l) for l in open(fn, encoding='utf-8') if l.strip()]


SELECCION = """Criterios fijados ANTES de conocer los resultados (EXP-ES-001, primera prueba de 20 partidos):
1. Ventana: partidos con inicio entre el momento del registro + 6 h y el 2026-12-27 23:59 UTC.
2. Universo: ligas con modelo B (Dixon-Coles) disponible para ambos equipos: las 9 de football-data.org y 5 de API-Football (Turquía, Grecia, Escocia, Bélgica, Suiza).
3. Se registra la COHORTE COMPLETA de la ventana (todos los partidos elegibles) con todos los modelos.
4. La prueba de 20 es un subconjunto determinista de la cohorte: se ordena por hora de inicio y se llenan cupos por tipo
   (favorito claro 4, equilibrado 4, muchos goles 3, pocos goles 3, equipos ofensivos 2, equipos defensivos 2, libre 2),
   con un máximo de 5 partidos por liga y al menos 1 por liga disponible mientras haya cupo. Los tipos salen del modelo B antes del partido:
   favorito claro = mayor probabilidad de ganar ≥ 60 %; equilibrado = ninguno pasa 42 %; muchos goles = goles esperados totales ≥ 3,0;
   pocos goles = ≤ 2,3; ofensivos = los dos equipos con promedio de goles a favor (últimos 10) ≥ 1,6; defensivos = los dos con goles en contra ≤ 1,0.
5. Modelo principal para medir el experimento (definido antes): B (AD Dixon-Coles, usa los goles del v2 de producción). Los demás son secundarios y se miden igual.
6. Versión que se mide: la PRIMERA registrada de cada partido (si después se registra otra, se guarda pero no reemplaza a la primera).
7. Métricas: top 1, top 3 y top 5 exactos; log loss del marcador; Brier y acierto 1X2 derivados de la matriz; error de goles; Brier de más de 2,5 y ambos marcan.
   Referencias: frecuencia de la liga (REF_L) y Poisson de la liga (REF_P). Con 20 partidos los intervalos son muy anchos: es una validación inicial, no una conclusión."""


def seleccionar_20(cands, lab):
    cupos = [('favorito claro', 4), ('equilibrado', 4), ('muchos goles', 3), ('pocos goles', 3), ('ofensivos', 2), ('defensivos', 2), ('libre', 2)]
    info = []
    for p in cands:
        r = resumen_matriz(lab.mat(p, 'B')); f = max(r['p1x2'][0], r['p1x2'][2]); tot = r['lh'] + r['la']; V = p['V']
        tags = set()
        if f >= .60: tags.add('favorito claro')
        if f < .42: tags.add('equilibrado')
        if tot >= 3.0: tags.add('muchos goles')
        if tot <= 2.3: tags.add('pocos goles')
        if (V['gf10_l'] or 0) >= 1.6 and (V['gf10_v'] or 0) >= 1.6: tags.add('ofensivos')
        if V['gc10_l'] is not None and V['gc10_v'] is not None and V['gc10_l'] <= 1.0 and V['gc10_v'] <= 1.0: tags.add('defensivos')
        tags.add('libre'); info.append((p, tags))
    elegidos, por_liga = [], Counter()
    ligas = sorted({p['c'] for p, _ in info})
    # primero, uno por liga (el primero por hora que cumpla algún cupo con lugar)
    usado = Counter()
    def cabe(tags):
        for t, n in cupos:
            if t in tags and usado[t] < n:
                return t
        return None
    for c in ligas:
        for p, tags in info:
            if p['c'] == c and p not in [e[0] for e in elegidos]:
                t = cabe(tags)
                if t:
                    elegidos.append((p, t)); usado[t] += 1; por_liga[c] += 1; break
    for p, tags in info:
        if len(elegidos) >= 20:
            break
        if p in [e[0] for e in elegidos] or por_liga[p['c']] >= 5:
            continue
        t = cabe(tags)
        if t:
            elegidos.append((p, t)); usado[t] += 1; por_liga[p['c']] += 1
    return elegidos


def cmd_prospectivo():
    M, fuentes, lab, fin = preparar()
    # para lo prospectivo, F se reentrena con todo lo terminado (los demás parámetros quedan como en S1/S2)
    lab.F = lab._entrena_F([p for p in fin if lam_B(p) and p['src'] == 'fd'])
    ahora = datetime.now(timezone.utc).timestamp(); gen = NOW()
    hasta = ts(os.environ.get('AD_LAB_HASTA', '2026-12-27T23:59:59Z'))
    cands = [p for p in M if not p['fin'] and ahora + 6 * 3600 <= p['t'] <= hasta and lab.mat(p, 'B') is not None]
    fn, R = leer_registro(); os.makedirs(os.path.dirname(fn), exist_ok=True)
    ya = {(r['match'], r['model']) for r in R if r.get('schema') == 'ad.exactscore.v1'}
    prev = R[-1]['hash'] if R else '0' * 64
    exp_existe = any(r.get('schema') == 'ad.exactscore.protocol.v1' and r.get('experiment') == 'EXP-ES-001' for r in R)
    nuevos = []

    def sella(o):
        nonlocal prev
        o['prev_hash'] = prev; o['hash'] = hashlib.sha256(canon(o).encode()).hexdigest(); prev = o['hash']; nuevos.append(o)
    if not exp_existe:
        el = seleccionar_20(cands, lab)
        sella(dict(schema='ad.exactscore.protocol.v1', experiment='EXP-ES-001', generated_at=gen, lab_version=VERSION, criterios=SELECCION, modelo_principal='B',
                   version_que_se_mide='primera', seleccion_20=[dict(match=p['id'], tipo=t, comp=p['c'], kickoff=p['f'], home=p['nl'], away=p['nv']) for p, t in el],
                   cohorte=[p['id'] for p in cands], parametros=lab.par | {'H_modelos': lab.HK}))
    for p in cands:
        for k in MODELOS:
            if (p['id'], k) in ya:
                continue
            Mx = lab.mat(p, k)
            if Mx is None:
                sella(dict(schema='ad.exactscore.v1', match=p['id'], model=k, generated_at=gen, kickoff=p['f'], comp=p['c'], home=p['nl'], away=p['nv'],
                           lab_version=VERSION, estado='sin_datos', faltantes=[c for c, v in p['V'].items() if v is None]))
                continue
            mat, resto = ppm_mat(Mx); r = resumen_matriz(Mx)
            sella(dict(schema='ad.exactscore.v1', match=p['id'], model=k, model_name=NOMBRE[k], lab_version=VERSION, generated_at=gen, kickoff=p['f'], comp=p['c'],
                       home=p['nl'], away=p['nv'], primary=(k == 'B'), experiments=['EXP-ES-001'],
                       data=dict(source='football-data.org (data/partidos.json)' if p['src'] == 'fd' else 'API-Football (historial privado)',
                                 file_generated=fuentes['fd_generado'] if p['src'] == 'fd' else fuentes['af_actualizado'],
                                 file_sha256=fuentes['fd_sha256'] if p['src'] == 'fd' else fuentes['af_sha256'], last_match_used=p['V']['ultimo_dato']),
                       features={c: (round(v, 4) if isinstance(v, float) else v) for c, v in p['V'].items()},
                       params={'rho': lab.par['rho']} if k in ('B', 'F') else {'l3': lab.par['l3']} if k == 'C' else {'beta': lab.par['beta'], 'w': lab.par['w']} if k == 'D'
                       else {'delta': lab.par['delta'], 's0': lab.par['s0']} if k == 'G' else {'pesos': dict(zip(lab.HK, lab.par['H']))} if k == 'H' else {},
                       production_1x2=p['m'].get('e'), dc_propio=bool(p['m'].get('dc_propio')),
                       lambda_=[round(r['lh'], 4), round(r['la'], 4)], grid=G, matrix_ppm=mat, rest_ppm=resto,
                       top5=[['%d-%d' % (a, b), round(q, 5)] for a, b, q in r['top']], p1x2=[round(x, 5) for x in r['p1x2']],
                       over25=round(r['o25'], 5), btts=round(r['btts'], 5)))
    with open(fn, 'a', encoding='utf-8') as fh:
        for o in nuevos:
            fh.write(canon(o) + '\n')
    sellos(fn)
    print('registradas', len(nuevos), 'cohorte', len(cands))


def sellos(fn):
    """huellas para el repo público: sin contenido, solo hashes y la raíz del lote"""
    R = [json.loads(l) for l in open(fn, encoding='utf-8') if l.strip()]
    lotes = defaultdict(list)
    for r in R:
        lotes[r['generated_at']].append(r['hash'])
    os.makedirs(os.path.dirname(SELLOS), exist_ok=True)
    json.dump(dict(lab=VERSION, nota='AD Exact Score Lab (privado). Solo huellas SHA-256: el contenido queda fuera del repo público. El commit fecha el registro.',
                   cadena_ultimo=R[-1]['hash'] if R else None, registros=len(R),
                   lotes=[dict(generado=k, n=len(v), primero=v[0], ultimo=v[-1], raiz=hashlib.sha256(''.join(v).encode()).hexdigest()) for k, v in sorted(lotes.items())]),
              open(SELLOS, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def cmd_verificar():
    fn, R = leer_registro(); prev = '0' * 64
    for i, r in enumerate(R):
        h = r.get('hash'); o = {k: v for k, v in r.items() if k != 'hash'}
        if o.get('prev_hash') != prev or hashlib.sha256(canon(o).encode()).hexdigest() != h:
            print('ROTO en la línea', i + 1); sys.exit(3)
        prev = h
    print('cadena OK', len(R), 'registros')


def resultados():
    """resultados oficiales de 90': football-data (público) y API-Football (privado)"""
    res = {}
    for p in json.load(open(PART, encoding='utf-8'))['partidos']:
        if p.get('st') == 'FINISHED' and p.get('gl') is not None:
            res['fd:%d' % p['id']] = (p['gl'], p['gv'])
    if os.path.exists(HIST):
        for h in json.load(open(HIST, encoding='utf-8'))['partidos'].values():
            if h.get('st') == 'FT' and h.get('gl') is not None:
                res['af:%d' % h['id']] = (h['gl'], h['gv'])
    return res


def cmd_evaluar():
    fn, R = leer_registro(); res = resultados()
    prot = next((r for r in R if r.get('schema') == 'ad.exactscore.protocol.v1'), None)
    primeras = {}
    for r in R:
        if r.get('schema') == 'ad.exactscore.v1' and r.get('matrix_ppm') and (r['match'], r['model']) not in primeras:
            primeras[(r['match'], r['model'])] = r
    filas = []
    for (mid, k), r in primeras.items():
        if mid not in res:
            continue
        gl, gv = res[mid]; Mx = np.array(r['matrix_ppm']) / 1e6
        p = dict(gl=gl, gv=gv); f = fila_eval(p, Mx)
        filas.append(dict(match=mid, model=k, comp=r['comp'], kickoff=r['kickoff'], home=r['home'], away=r['away'], real='%d-%d' % (gl, gv),
                          top1=r['top5'][0][0], top3=[t[0] for t in r['top5'][:3]], top5=[t[0] for t in r['top5']], acierto_top1=f['top1'], acierto_top3=f['top3'],
                          acierto_top5=f['top5'], p_real=round(f['p_obs'], 5), rank=f['rank'], lambda_=r['lambda_'], p1x2=r['p1x2'], prediccion_hash=r['hash']))
    sel = {s['match'] for s in (prot or {}).get('seleccion_20', [])}
    resumen = {}
    for grupo, cond in (('prueba_20', lambda f: f['match'] in sel), ('cohorte', lambda f: True)):
        resumen[grupo] = {}
        for k in MODELOS + sorted({f['model'] for f in filas} - set(MODELOS)):   # incluye candidatos registrados aparte (BX de EXP-ES-002, BXD de EXP-ES-003)
            F = [f for f in filas if f['model'] == k and cond(f)]
            if not F:
                continue
            n = len(F); t1 = sum(f['acierto_top1'] for f in F); t3 = sum(f['acierto_top3'] for f in F); t5 = sum(f['acierto_top5'] for f in F)
            resumen[grupo][k] = dict(n=n, top1=t1, top3=t3, top5=t5, top1_ic=wilson(t1, n), top5_ic=wilson(t5, n),
                                     logloss_marcador=round(sum(-math.log(max(1e-12, f['p_real'])) for f in F) / n, 4))
    out = dict(lab=VERSION, generado=NOW(), nota='Evaluación separada del registro: se calcula de nuevo cada vez, nunca modifica las predicciones.',
               registro_hash_final=R[-1]['hash'] if R else None, resultados_disponibles=len({f['match'] for f in filas}),
               pendientes=len({m for m, _ in primeras} - set(res)), resumen=resumen, filas=filas)
    json.dump(out, open(os.path.join(OUT, 'evaluacion_prospectiva.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(resumen, ensure_ascii=False))


def cmd_panel():
    """paquete único para el panel #admin-lab (privado) + SQL de carga a Supabase con lectura solo para admin/analista"""
    fn, R = leer_registro()
    bt = json.load(open(os.path.join(OUT, 'backtest_ultimo.json'), encoding='utf-8'))
    ev_fn = os.path.join(OUT, 'evaluacion_prospectiva.json')
    ev = json.load(open(ev_fn, encoding='utf-8')) if os.path.exists(ev_fn) else None
    prot = next((r for r in R if r.get('schema') == 'ad.exactscore.protocol.v1'), None)
    pred = [r for r in R if r.get('schema') == 'ad.exactscore.v1']
    sel = {s['match'] for s in (prot or {}).get('seleccion_20', [])}
    # para el panel: solo la primera versión de cada partido y modelo; la matriz completa va solo para la prueba de 20
    vistos, P = set(), []
    for r in pred:
        if (r['match'], r['model']) in vistos:
            continue
        vistos.add((r['match'], r['model']))
        x = {k: r.get(k) for k in ('match', 'model', 'comp', 'kickoff', 'home', 'away', 'generated_at', 'primary', 'top5', 'p1x2', 'over25', 'btts', 'lambda_', 'hash', 'estado', 'production_1x2')}
        if r['match'] in sel and r.get('matrix_ppm'):
            x['matrix_ppm'] = [row[:7] for row in r['matrix_ppm'][:7]]; x['rest_ppm'] = r['rest_ppm']
        P.append(x)
    ex_fn = os.path.join(OUT, 'experimentos_ultimo.json')
    ex = json.load(open(ex_fn, encoding='utf-8')) if os.path.exists(ex_fn) else None
    v14_fn = os.path.join(OUT, 'v14_ultimo.json')     # herramientas/lab_marcadores_v14.py (auditoría, métricas nuevas, Maher, potencia)
    v14 = json.load(open(v14_fn, encoding='utf-8')) if os.path.exists(v14_fn) else None
    if v14:
        v14 = {k: v14.get(k) for k in ('generado', 'auditoria', 'brier_produccion', 'maher_decaimiento', 'zip', 'x16', 'metricas_v14', 'predictibilidad_por_liga', 'potencia')}
        v14['auditoria'] = {k: v for k, v in (v14['auditoria'] or {}).items()}
        if v14['auditoria'].get('api_football'):
            v14['auditoria']['api_football'] = {k: v for k, v in v14['auditoria']['api_football'].items() if k != 'por_competicion'}
    protocolos = [r for r in R if r.get('schema') == 'ad.exactscore.protocol.v1']
    px_fn = os.path.join(OUT, 'proximos.json')     # herramientas/lab_marcadores_proximos.py (marcador por partido, X7 con respaldo B)
    proximos = json.load(open(px_fn, encoding='utf-8')) if os.path.exists(px_fn) else None
    paquete = dict(lab=VERSION, generado=NOW(), aviso='LABORATORIO PRIVADO — MODELOS EXPERIMENTALES', backtest=bt, protocolo=prot, protocolos=protocolos, experimentos=ex, v14=v14, proximos=proximos, predicciones=P, evaluacion=ev,
                   registro=dict(registros=len(R), hash_final=R[-1]['hash'] if R else None))
    dst = os.path.join(OUT, 'panel_lab.json')
    json.dump(paquete, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    txt = json.dumps(paquete, ensure_ascii=False, separators=(',', ':'))
    tag = '$lab' + hashlib.sha256(txt.encode()).hexdigest()[:8] + '$'
    sql = ('-- AD Exact Score Lab: carga del paquete %s (%s). Correr DESPUÉS de docs/supabase/018_lab_marcadores.sql\n'
           'insert into public.lab_paquete (version, generado, contenido) values (%s, %s, %s%s%s::jsonb);\n') % (
        VERSION, paquete['generado'], "'" + VERSION + "'", "'" + paquete['generado'] + "'", tag, txt, tag)
    open(os.path.join(OUT, 'carga_panel.sql'), 'w', encoding='utf-8').write(sql)
    print('panel', dst, round(len(txt) / 1024), 'KB')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'backtest'
    {'backtest': cmd_backtest, 'prospectivo': cmd_prospectivo, 'evaluar': cmd_evaluar, 'verificar': cmd_verificar, 'panel': cmd_panel}[cmd]()
