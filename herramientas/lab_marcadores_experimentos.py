#!/usr/bin/env python3
"""AD Exact Score Lab · experimentos de mejora, una idea por vez (21-dic-2026). LABORATORIO PRIVADO.
Uso (desde la raíz del repo): python3 -I herramientas/lab_marcadores_experimentos.py
Escribe AD_LAB_DIR/experimentos_ultimo.json (privado). No cambia el registro ni ningún modelo registrado.

Protocolo (el mismo de lab_marcadores.py): cada candidato ajusta UN parámetro en S1 por log loss del marcador,
se informa S2 como control y se decide con T (desde 2026-03-01), pareado contra B (Dixon-Coles del v2),
con bootstrap por bloques de semana × liga. Regla para recomendar (no para promover): mejora en S2 y en T, con IC de T sin cero.
Ninguno se promueve solo: decide FAVIO.

  X1  B encogido hacia la liga: λ' = w·λ + (1−w)·promedio de la liga                     (idea del hilo de la Lab 014, otra fórmula)
  X2  B con empates inflados (Karlis y Ntzoufras 2003, Poisson con diagonal inflada)       ES-005
  X3  B con sobredispersión: binomial negativa con forma r                                  ES-001
  X4  rho de Dixon-Coles propio de cada liga (encogido hacia el general)                    ES-007
  X5  B mezclado con xG pasado (API-Football, emparejado por liga, día y nombre)            ES-006
  X6  una variable a la vez sobre B: λ·exp(b·z) con z = descanso, forma de 5 y Elo         punto 5 de la orden
"""
import difflib, json, math, os, re, sys, unicodedata
from collections import defaultdict
from datetime import datetime, timezone

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lab_marcadores as L  # noqa: E402  (no corre nada al importarse)


def ls_obs(M, p):
    return -math.log(max(1e-12, M[min(p['gl'], 10), min(p['gv'], 10)]))


def eval_cand(lab, conj, fn):
    a, b, sem = [], [], []
    for p in conj:
        Mb = lab.mat(p, 'B'); Mc = fn(p)
        if Mb is None or Mc is None:
            continue
        a.append(ls_obs(Mc, p)); b.append(ls_obs(Mb, p)); sem.append(datetime.fromtimestamp(p['t'], timezone.utc).strftime('%G-%V') + p['c'])
    if not a:
        return None
    d = L.boot_dif(a, b, sem)
    return dict(n=len(a), ll_cand=round(float(np.mean(a)), 4), ll_B=round(float(np.mean(b)), 4), dif=d['media'], ic95=d['ic95'])


def elegir(lab, s1, fam, grilla):
    best = None
    for g in grilla:
        sc = [ls_obs(fam(p, g), p) for p in s1 if fam(p, g) is not None]
        if not sc:
            continue
        v = float(np.mean(sc))
        if best is None or v < best[0]:
            best = (v, g)
    return best[1] if best else None


def main():
    M, fuentes, lab, fin = L.preparar()
    s1, s2 = lab.s1, lab.s2
    T = [p for p in fin if p['f'] >= L.T0 and p['src'] == 'fd']
    rho = lab.par['rho']; out = dict(lab=L.VERSION, generado=L.NOW(), base='B (AD Dixon-Coles, rho %s)' % rho, protocolo=__doc__.split('Protocolo')[1].split('X1')[0].strip(), candidatos={})

    def registra(k, nombre, fam, grilla, fuente_es):
        g = elegir(lab, s1, fam, grilla)
        r = dict(nombre=nombre, linea=fuente_es, parametro=g, S2=eval_cand(lab, s2, lambda p: fam(p, g)), T=eval_cand(lab, T, lambda p: fam(p, g)))
        r['recomendado'] = bool(r['S2'] and r['T'] and r['S2']['dif'] < 0 and r['T']['dif'] < 0 and r['T']['ic95'][1] < 0)
        out['candidatos'][k] = r; print(k, nombre, g, r['S2'] and r['S2']['dif'], r['T'], flush=True)

    # X1 encogimiento
    def x1(p, w):
        b = L.lam_B(p); V = p['V']
        if not b or V['mh'] is None:
            return None
        return L.m_dc(w * b[0] + (1 - w) * V['mh'], w * b[1] + (1 - w) * V['ma'], rho)
    registra('X1', 'B encogido hacia el promedio de la liga', x1, [1.0, .9, .8, .7, .6, .5, .4], 'ES-001')

    # X2 diagonal inflada
    def x2(p, q):
        b = L.lam_B(p)
        if not b:
            return None
        Mx = L.m_dc(*b, rho); D = np.diag(np.diag(Mx)); s = D.sum()
        return (1 - q) * Mx + q * D / s if s > 0 else Mx
    registra('X2', 'B con empates inflados (diagonal)', x2, [0, .01, .02, .03, .05, .08], 'ES-005')

    # X3 binomial negativa
    def x3(p, r):
        b = L.lam_B(p)
        if not b:
            return None
        if r is None:
            return L.m_dc(*b, rho)
        return np.outer(L.pmf_nb(b[0], r), L.pmf_nb(b[1], r))
    registra('X3', 'B con sobredispersión (binomial negativa)', x3, [None, 200.0, 50.0, 20.0, 10.0, 5.0], 'ES-001')

    # X4 rho por liga, encogido: rho_c = (n_c·rho_ml_c + k·rho) / (n_c + k)
    rho_c = {}
    for c in {p['c'] for p in s1}:
        Lc = [p for p in s1 if p['c'] == c and L.lam_B(p)]
        rho_c[c] = (min(np.arange(-.2, .2001, .02), key=lambda r: sum(ls_obs(L.m_dc(*L.lam_B(p), r), p) for p in Lc)), len(Lc))

    def x4(p, k):
        b = L.lam_B(p)
        if not b:
            return None
        rc, n = rho_c.get(p['c'], (rho, 0))
        return L.m_dc(*b, (n * rc + k * rho) / (n + k) if n + k > 0 else rho)
    registra('X4', 'rho de Dixon-Coles propio de cada liga', x4, [1e9, 800.0, 300.0, 100.0, 30.0], 'ES-007')
    out['candidatos']['X4']['rho_por_liga_S1'] = {c: dict(rho=round(float(v[0]), 2), n=v[1]) for c, v in sorted(rho_c.items())}

    # X5 xG pasado (emparejado con API-Football)
    xg = xg_por_partido(M)
    out['cobertura_xg'] = dict(T=sum(1 for p in T if p['id'] in xg), S1=sum(1 for p in s1 if p['id'] in xg), S2=sum(1 for p in s2 if p['id'] in xg))

    def x5(p, w):
        b = L.lam_B(p); x = xg.get(p['id']); V = p['V']
        if not b or not x or V['mh'] is None:
            return None
        mu = (V['mh'] + V['ma']) / 2
        lxh = V['mh'] * (x[0] / mu) * (x[3] / mu); lxa = V['ma'] * (x[2] / mu) * (x[1] / mu)
        f = lambda a, c: math.exp((1 - w) * math.log(max(a, .05)) + w * math.log(max(c, .05)))
        return L.m_dc(f(b[0], lxh), f(b[1], lxa), rho)
    registra('X5', 'B mezclado con xG pasado (últimos 10 con dato)', x5, [0, .1, .2, .3, .4, .5], 'ES-006')
    out['candidatos']['X5']['nota'] = 'Solo partidos con xG de los dos equipos (≥ 5 de los últimos 10, terminados antes del inicio). Faltante = sin dato, no cero.'

    # X6 una variable a la vez
    for var, z in (('descanso', lambda V: None if V['descanso_l'] is None or V['descanso_v'] is None else max(-1, min(1, (min(V['descanso_l'], 14) - min(V['descanso_v'], 14)) / 7))),
                   ('forma_5', lambda V: None if V['gf5_l'] is None or V['gf5_v'] is None else max(-1, min(1, ((V['gf5_l'] - V['gc5_l']) - (V['gf5_v'] - V['gc5_v'])) / 3))),
                   ('elo', lambda V: None if V['elo_d'] is None else max(-1.5, min(1.5, V['elo_d'] / 400)))):
        def x6(p, bb, z=z):
            b = L.lam_B(p); zz = z(p['V'])
            if not b or zz is None:
                return None
            return L.m_dc(b[0] * math.exp(bb * zz), b[1] * math.exp(-bb * zz), rho)
        registra('X6_' + var, 'B + %s (una variable)' % var, x6, [-.15, -.1, -.05, 0, .05, .1, .15], 'punto 5')
    os.makedirs(L.OUT, exist_ok=True)
    json.dump(out, open(os.path.join(L.OUT, 'experimentos_ultimo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('escrito', os.path.join(L.OUT, 'experimentos_ultimo.json'))


# ---------- emparejar football-data con API-Football para el xG (misma regla que herramientas/experimento_xg.py) ----------
LG = {39: 'PL', 140: 'PD', 135: 'SA', 78: 'BL1', 61: 'FL1', 88: 'DED', 94: 'PPL', 40: 'ELC', 71: 'BSA'}


def nz(s):
    s = unicodedata.normalize('NFD', (s or '').lower()).encode('ascii', 'ignore').decode()
    s = re.sub(r'\b(fc|cf|ac|afc|sc|ss|as|ssc|us|cd|ud|rc|rcd|sv|vfb|vfl|tsg|1\.|fsv|sl|sporting clube de|sad)\b', '', s)
    return s.replace('-', ' ').strip()


def xg_por_partido(M):
    if not os.path.exists(L.HIST):
        return {}
    HJ = json.load(open(L.HIST, encoding='utf-8')); H = list(HJ['partidos'].values()); EQ = HJ['equipos']
    cat = json.load(open('data/catalogo.json', encoding='utf-8'))['equipos']
    xg_eq = defaultdict(list)
    for h in H:
        s = h.get('s') or {}; xl, xv = (s.get('l') or {}).get('xg'), (s.get('v') or {}).get('xg')
        if xl is None or xv is None or h.get('st') not in ('FT', 'AET', 'PEN'):
            continue
        t = L.ts(h['f']); xg_eq[h['l']].append((t, xl, xv)); xg_eq[h['v']].append((t, xv, xl))
    for v in xg_eq.values():
        v.sort()
    por_dia = defaultdict(list)
    for h in H:
        c = LG.get(h.get('lg'))
        if c:
            por_dia[(c, h['f'][:10])].append(h)
    nm = lambda i: [nz((cat.get(str(i)) or {}).get('n', '')), nz((cat.get(str(i)) or {}).get('s', ''))]
    sim = lambda a, b: max(difflib.SequenceMatcher(None, a, x).ratio() for x in b)
    naf = lambda i: nz((EQ.get(str(i)) or [''])[0])

    def rec(af, t0):
        Lx = [x for x in xg_eq.get(af, []) if x[0] < t0 - 3 * 3600][-10:]
        if len(Lx) < 5:
            return None
        return sum(x[1] for x in Lx) / len(Lx), sum(x[2] for x in Lx) / len(Lx)
    out = {}
    for p in M:
        if p['src'] != 'fd':
            continue
        cand = por_dia.get((p['c'], p['f'][:10]), [])
        if not cand:
            continue
        il, iv = int(p['l'][2:]), int(p['v'][2:])
        sc = lambda h: sim(naf(h['l']), nm(il)) + sim(naf(h['v']), nm(iv))
        h = max(cand, key=sc)
        if sc(h) < 1.2:
            continue
        a, b = rec(h['l'], p['t']), rec(h['v'], p['t'])
        if a and b:
            out[p['id']] = (a[0], a[1], b[0], b[1])     # xG a favor / en contra del local, ídem visitante
    return out




# ---------- EXP-ES-002: registro prospectivo del candidato X5 (B + xG) para los partidos que todavía no empezaron ----------
PROT2 = """EXP-ES-002 (agregado el 21-dic, después de EXP-ES-001; no lo reemplaza):
1. Candidato BX = B (Dixon-Coles del v2) mezclado con xG pasado: λ = λ_B^(1−w) · λ_xG^w, con w = 0,2 elegido en S1.
   λ_xG local = μh · (xG a favor local / μ) · (xG en contra visitante / μ), promedios de los últimos 10 partidos con xG (mínimo 5) terminados antes del inicio.
2. Motivo: en el histórico (T desde 2026-03-01, 1.664 partidos con xG) bajó el log loss del marcador 0,0124 contra B, IC 95 % −0,0176 a −0,0072, y también en S2.
   Como se eligió mirando T, el histórico NO es prueba independiente: la prueba válida es esta, prospectiva.
3. Mismos partidos de la cohorte de EXP-ES-001 que todavía no empezaron y tienen xG de los dos equipos. Se compara contra B en los mismos partidos.
4. Se mide la primera versión registrada. El modelo principal de EXP-ES-001 sigue siendo B."""


def xg_equipo_af():
    HJ = json.load(open(L.HIST, encoding='utf-8')); xg_eq = defaultdict(list)
    for h in HJ['partidos'].values():
        s = h.get('s') or {}; xl, xv = (s.get('l') or {}).get('xg'), (s.get('v') or {}).get('xg')
        if xl is None or xv is None or h.get('st') not in ('FT', 'AET', 'PEN'):
            continue
        t = L.ts(h['f']); xg_eq[h['l']].append((t, xl, xv)); xg_eq[h['v']].append((t, xv, xl))
    for v in xg_eq.values():
        v.sort()
    return xg_eq, HJ['equipos']


def xg_proximos(M, cands):
    """xG reciente de los equipos de partidos sin jugar: ids de API-Football directos (ligas af) o emparejados por nombre (ligas fd)"""
    import glob
    xg_eq, EQ = xg_equipo_af(); cat = json.load(open('data/catalogo.json', encoding='utf-8'))['equipos']
    fx = defaultdict(list)
    for fn in glob.glob(os.path.join(L.AFDIR, 'fixtures__date-*_timezone-*.json')):
        try:
            r = json.load(open(fn, encoding='utf-8')).get('response') or []
        except Exception:
            continue
        for x in r:
            c = LG.get(x['league']['id'])
            if c:
                fx[(c, L.iso(x['fixture']['date'])[:10])].append((x['teams']['home']['id'], x['teams']['home']['name'], x['teams']['away']['id'], x['teams']['away']['name']))
    sim = lambda a, b: max(difflib.SequenceMatcher(None, a, x).ratio() for x in b)
    nm = lambda i: [nz((cat.get(str(i)) or {}).get('n', '')), nz((cat.get(str(i)) or {}).get('s', ''))]

    def rec(af, t0):
        Lx = [x for x in xg_eq.get(af, []) if x[0] < t0 - 3 * 3600][-10:]
        return (sum(x[1] for x in Lx) / len(Lx), sum(x[2] for x in Lx) / len(Lx)) if len(Lx) >= 5 else None
    out = {}
    for p in cands:
        if p['src'] == 'af':
            ida, idb = int(p['l'][2:]), int(p['v'][2:])
        else:
            cs = fx.get((p['c'], p['f'][:10]), [])
            if not cs:
                continue
            il, iv = int(p['l'][2:]), int(p['v'][2:])
            sc = lambda h: sim(nz(h[1]), nm(il)) + sim(nz(h[3]), nm(iv))
            h = max(cs, key=sc)
            if sc(h) < 1.2:
                continue
            ida, idb = h[0], h[2]
        a, b = rec(ida, p['t']), rec(idb, p['t'])
        if a and b:
            out[p['id']] = (a[0], a[1], b[0], b[1])
    return out


def registrar_exp2():
    import hashlib
    M, fuentes, lab, fin = L.preparar()
    fn, R = L.leer_registro()
    prot1 = next(r for r in R if r.get('schema') == 'ad.exactscore.protocol.v1' and r['experiment'] == 'EXP-ES-001')
    if any(r.get('experiment') == 'EXP-ES-002' for r in R):
        print('EXP-ES-002 ya registrado'); return
    ahora = datetime.now(timezone.utc).timestamp(); gen = L.NOW(); rho = lab.par['rho']
    coh = set(prot1['cohorte']); cands = [p for p in M if p['id'] in coh and not p['fin'] and p['t'] > ahora + 1800]
    xg = xg_proximos(M, cands); prev = R[-1]['hash']; nuevos = []

    def sella(o):
        nonlocal prev
        o['prev_hash'] = prev; o['hash'] = hashlib.sha256(L.canon(o).encode()).hexdigest(); prev = o['hash']; nuevos.append(o)
    sella(dict(schema='ad.exactscore.protocol.v1', experiment='EXP-ES-002', generated_at=gen, lab_version=L.VERSION, criterios=PROT2, modelo_candidato='BX', compara_contra='B',
               w=0.2, cohorte=[p['id'] for p in cands if p['id'] in xg], sin_xg=[p['id'] for p in cands if p['id'] not in xg]))
    for p in cands:
        x = xg.get(p['id']); b = L.lam_B(p); V = p['V']
        if not x or not b or V['mh'] is None:
            continue
        mu = (V['mh'] + V['ma']) / 2
        lxh = V['mh'] * (x[0] / mu) * (x[3] / mu); lxa = V['ma'] * (x[2] / mu) * (x[1] / mu)
        f = lambda a, c: math.exp(0.8 * math.log(max(a, .05)) + 0.2 * math.log(max(c, .05)))
        Mx = L.m_dc(f(b[0], lxh), f(b[1], lxa), rho); mat, resto = L.ppm_mat(Mx); r = L.resumen_matriz(Mx)
        sella(dict(schema='ad.exactscore.v1', match=p['id'], model='BX', model_name='AD Dixon-Coles + xG (candidato)', lab_version=L.VERSION, generated_at=gen, kickoff=p['f'], comp=p['c'],
                   home=p['nl'], away=p['nv'], primary=False, experiments=['EXP-ES-002'],
                   data=dict(source='football-data.org + xG de API-Football (privado)' if p['src'] == 'fd' else 'API-Football (historial privado)', file_generated=fuentes['af_actualizado'],
                             file_sha256=fuentes['af_sha256'], last_match_used=V['ultimo_dato']),
                   features={'xgf_l': round(x[0], 3), 'xga_l': round(x[1], 3), 'xgf_v': round(x[2], 3), 'xga_v': round(x[3], 3)}, params={'rho': rho, 'w_xg': 0.2},
                   lambda_=[round(r['lh'], 4), round(r['la'], 4)], grid=L.G, matrix_ppm=mat, rest_ppm=resto, top5=[['%d-%d' % (a, c), round(q, 5)] for a, c, q in r['top']],
                   p1x2=[round(v, 5) for v in r['p1x2']], over25=round(r['o25'], 5), btts=round(r['btts'], 5)))
    with open(fn, 'a', encoding='utf-8') as fh:
        for o in nuevos:
            fh.write(L.canon(o) + '\n')
    L.sellos(fn)
    print('EXP-ES-002 registrados', len(nuevos) - 1, 'de', len(cands), 'partidos')


if __name__ == '__main__':
    registrar_exp2() if len(sys.argv) > 1 and sys.argv[1] == 'registrar_exp2' else main()
