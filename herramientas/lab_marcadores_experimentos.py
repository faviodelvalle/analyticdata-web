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
  X7  X5 (w fijo en 0,2) combinado con D (Elo + Poisson), peso elegido en S1; también contra H   ES-011
  X8  X5 (w fijo en 0,2) con empates inflados (X2 encima de X5)                              ES-005 + ES-006
  X10 B mezclado con remates al arco pasados (en lugar del xG), para ligas sin xG          punto 5
  X11 X7 más remates al arco (¿suman algo encima del xG?)                                    punto 5
  X12 X7 con eficacia de definición (goles − xG de los últimos 10): λ·exp(−b·z)              punto 5
  X13 largo de la ventana de xG de X7 (5, 10, 15 o 20 partidos), elegido en S1             ES-006
  X14 X7 con el nivel de goles del visitante corregido (λ_v · c, c elegido en S1)            punto 12 (sesgo)
  X9  ensamble H rehecho con BX en lugar de B: pesos por log loss en S2 (como H), se mide en T contra B, H y X7   ES-011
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

    # X7 y X8: se apilan sobre X5 con su w ya elegido (0,2 en S1); se comparan contra B y, X7, también contra H
    w5 = out['candidatos']['X5']['parametro'] or 0.2

    def x7(p, a):
        Mx = x5(p, w5); Md = lab.mat(p, 'D')
        if Mx is None or Md is None:
            return None
        return (1 - a) * Mx + a * Md
    registra('X7', 'B con xG combinado con D (Elo + Poisson)', x7, [0, .2, .3, .4, .5, .6], 'ES-011')
    a7 = out['candidatos']['X7']['parametro']
    for nom, conj in (('S2', s2), ('T', T)):
        a, h, sem = [], [], []
        for p in conj:
            Mc = x7(p, a7); Mh = lab.mat(p, 'H')
            if Mc is None or Mh is None:
                continue
            a.append(ls_obs(Mc, p)); h.append(ls_obs(Mh, p)); sem.append(datetime.fromtimestamp(p['t'], timezone.utc).strftime('%G-%V') + p['c'])
        if a:
            d = L.boot_dif(a, h, sem)
            out['candidatos']['X7']['vs_H_' + nom] = dict(n=len(a), ll_cand=round(float(np.mean(a)), 4), ll_H=round(float(np.mean(h)), 4), dif=d['media'], ic95=d['ic95'])
    print('X7 vs H', out['candidatos']['X7'].get('vs_H_S2'), out['candidatos']['X7'].get('vs_H_T'), flush=True)

    def x8(p, q):
        Mx = x5(p, w5)
        if Mx is None:
            return None
        D = np.diag(np.diag(Mx)); sd = D.sum()
        return (1 - q) * Mx + q * D / sd if sd > 0 else Mx
    registra('X8', 'B con xG y empates inflados', x8, [0, .01, .02, .03, .05], 'ES-005')

    # X9 ensamble con xG: mismos componentes que H pero BX en lugar de B, pesos ajustados en S2 (no en T)
    from scipy.optimize import minimize
    K9 = ['REF_L', 'BX', 'C', 'D', 'F', 'G']
    m9 = lambda p, j: x5(p, w5) if j == 'BX' else lab.mat(p, j)
    L9 = [p for p in s2 if all(m9(p, j) is not None for j in K9)]
    P9 = np.array([[m9(p, j)[min(p['gl'], 10), min(p['gv'], 10)] for j in K9] for p in L9])
    r9 = minimize(lambda z: -np.mean(np.log(np.maximum(1e-12, P9 @ (np.exp(z) / np.exp(z).sum())))), np.zeros(len(K9)), method='Nelder-Mead', options=dict(maxiter=4000, xatol=1e-4, fatol=1e-7))
    w9 = np.exp(r9.x) / np.exp(r9.x).sum(); w9 = np.where(w9 > 0.001, w9, 0); w9 = w9 / w9.sum()

    def x9(p, _=None):
        Ms = [m9(p, j) for j, w in zip(K9, w9) if w > 0]
        if any(M_ is None for M_ in Ms):
            return None
        return sum(w * M_ for w, M_ in zip([w for w in w9 if w > 0], Ms))
    r = dict(nombre='Ensamble con xG (BX en lugar de B, pesos en S2)', linea='ES-011', parametro={j: round(float(w), 3) for j, w in zip(K9, w9) if w > 0}, n_S2=len(L9),
             S2=eval_cand(lab, s2, x9), T=eval_cand(lab, T, x9))
    for nom, ref in (('H', lambda p: lab.mat(p, 'H')), ('X7', lambda p: x7(p, a7))):
        a, h, sem = [], [], []
        for p in T:
            Mc = x9(p); Mr = ref(p)
            if Mc is None or Mr is None:
                continue
            a.append(ls_obs(Mc, p)); h.append(ls_obs(Mr, p)); sem.append(datetime.fromtimestamp(p['t'], timezone.utc).strftime('%G-%V') + p['c'])
        if a:
            d = L.boot_dif(a, h, sem); r['vs_%s_T' % nom] = dict(n=len(a), dif=d['media'], ic95=d['ic95'])
    r['recomendado'] = bool(r['T'] and r['T']['ic95'][1] < 0 and r.get('vs_X7_T') and r['vs_X7_T']['ic95'][1] < 0)
    r['lectura'] = 'confirma X7: los pesos salen de S2 sin mirar T y llegan casi a lo mismo' if r.get('vs_X7_T') and r['vs_X7_T']['ic95'][0] < 0 < r['vs_X7_T']['ic95'][1] and r['T'] and r['T']['ic95'][1] < 0 else None
    out['candidatos']['X9'] = r; print('X9', r, flush=True)

    # X10–X12: remates al arco y eficacia de definición (variables "falta probar" del apartado Calidad de datos)
    sa = xg_por_partido(M, 'sa'); fin_ = xg_por_partido(M, 'fin')
    out['cobertura_remates'] = dict(T=sum(1 for p in T if p['id'] in sa), S1=sum(1 for p in s1 if p['id'] in sa))
    vals = [v for x in sa.values() for v in x]; mus = float(np.mean(vals)) if vals else 1.0
    f_ = lambda a, c, w: math.exp((1 - w) * math.log(max(a, .05)) + w * math.log(max(c, .05)))

    def lam_sa(p):
        x = sa.get(p['id']); V = p['V']
        if not x or V['mh'] is None:
            return None
        return V['mh'] * (x[0] / mus) * (x[3] / mus), V['ma'] * (x[2] / mus) * (x[1] / mus)

    def x10(p, w):
        b = L.lam_B(p); ls = lam_sa(p)
        if not b or not ls:
            return None
        return L.m_dc(f_(b[0], ls[0], w), f_(b[1], ls[1], w), rho)
    registra('X10', 'B mezclado con remates al arco pasados', x10, [0, .1, .2, .3, .4], 'punto 5')

    def lam_bx(p):
        b = L.lam_B(p); x = xg.get(p['id']); V = p['V']
        if not b or not x or V['mh'] is None:
            return None
        mu = (V['mh'] + V['ma']) / 2
        return f_(b[0], V['mh'] * (x[0] / mu) * (x[3] / mu), w5), f_(b[1], V['ma'] * (x[2] / mu) * (x[1] / mu), w5)

    def x11(p, w):
        bx = lam_bx(p); ls = lam_sa(p); Md = lab.mat(p, 'D')
        if not bx or not ls or Md is None:
            return None
        return (1 - a7) * L.m_dc(f_(bx[0], ls[0], w), f_(bx[1], ls[1], w), rho) + a7 * Md
    registra('X11', 'X7 más remates al arco', x11, [0, .05, .1, .15, .2, .3, .4], 'punto 5')

    def x12(p, bb):
        bx = lam_bx(p); z = fin_.get(p['id']); Md = lab.mat(p, 'D')
        if not bx or not z or Md is None:
            return None
        zl, zv = max(-1, min(1, z[0])), max(-1, min(1, z[2]))     # goles − xG por partido, a favor de cada equipo
        return (1 - a7) * L.m_dc(bx[0] * math.exp(-bb * zl), bx[1] * math.exp(-bb * zv), rho) + a7 * Md
    registra('X12', 'X7 con eficacia de definición (goles − xG)', x12, [-.3, -.2, -.1, 0, .1, .2, .3], 'punto 5')
    for k, fam in (('X11', x11), ('X12', x12)):
        g = out['candidatos'][k]['parametro']
        for nom, conj in (('S2', s2), ('T', T)):
            a, h, sem = [], [], []
            for p in conj:
                Mc = fam(p, g); Mr = x7(p, a7)
                if Mc is None or Mr is None:
                    continue
                a.append(ls_obs(Mc, p)); h.append(ls_obs(Mr, p)); sem.append(datetime.fromtimestamp(p['t'], timezone.utc).strftime('%G-%V') + p['c'])
            if a:
                d = L.boot_dif(a, h, sem); out['candidatos'][k]['vs_X7_' + nom] = dict(n=len(a), dif=d['media'], ic95=d['ic95'])
        v2, vt = out['candidatos'][k].get('vs_X7_S2'), out['candidatos'][k].get('vs_X7_T')
        out['candidatos'][k]['lectura'] = ('suma encima de X7' if v2 and vt and v2['dif'] < 0 and vt['ic95'][1] < 0 else 'no suma encima de X7') + (' (%+.4f, IC %+.4f a %+.4f)' % (vt['dif'], *vt['ic95']) if vt else '')
        print(k, 'vs X7', v2, vt, flush=True)

    # X13 ventana del xG (X7 usa 10). Solo partidos con dato en TODAS las ventanas, para comparar lo mismo
    XV = {n: xg_por_partido(M, 'xg', n) for n in (5, 10, 15, 20)}
    comun = set.intersection(*[set(v) for v in XV.values()])

    def x13(p, n):
        x = XV[n].get(p['id']) if p['id'] in comun else None; b = L.lam_B(p); V = p['V']; Md = lab.mat(p, 'D')
        if not x or not b or V['mh'] is None or Md is None:
            return None
        mu = (V['mh'] + V['ma']) / 2
        return (1 - a7) * L.m_dc(f_(b[0], V['mh'] * (x[0] / mu) * (x[3] / mu), w5), f_(b[1], V['ma'] * (x[2] / mu) * (x[1] / mu), w5), rho) + a7 * Md
    registra('X13', 'X7 con otra ventana de xG (partidos)', x13, [5, 10, 15, 20], 'ES-006')
    out['candidatos']['X13']['T_por_ventana'] = {str(n): eval_cand(lab, T, lambda p, n=n: x13(p, n)) for n in (5, 10, 15, 20)}
    print('X13 por ventana', {k: v and v['dif'] for k, v in out['candidatos']['X13']['T_por_ventana'].items()}, flush=True)

    # X7 por liga (robustez): contra B y contra H en T
    pl = {}
    for c in sorted({p['c'] for p in T}):
        Tc = [p for p in T if p['c'] == c]
        e = eval_cand(lab, Tc, lambda p: x7(p, a7))
        if e:
            hh = [ls_obs(lab.mat(p, 'H'), p) for p in Tc if x7(p, a7) is not None and lab.mat(p, 'H') is not None]
            e['ll_H'] = round(float(np.mean(hh)), 4) if hh else None; pl[c] = e
    out['candidatos']['X7']['por_liga_T'] = pl
    pm = {}
    for mes in sorted({p['f'][:7] for p in T}):
        Tm = [p for p in T if p['f'][:7] == mes and x7(p, a7) is not None and lab.mat(p, 'H') is not None]
        if len(Tm) >= 30:
            c7 = [ls_obs(x7(p, a7), p) for p in Tm]; cb = [ls_obs(lab.mat(p, 'B'), p) for p in Tm]; ch = [ls_obs(lab.mat(p, 'H'), p) for p in Tm]
            pm[mes] = dict(n=len(Tm), vs_B=round(float(np.mean(c7) - np.mean(cb)), 4), vs_H=round(float(np.mean(c7) - np.mean(ch)), 4))
    out['candidatos']['X7']['por_mes_T'] = pm
    print('X7 por mes', pm, flush=True)
    print('X7 por liga', {c: (v['n'], v['dif'], v['ll_cand'] - (v['ll_H'] or 0)) for c, v in pl.items()}, flush=True)

    # X14 sesgo del visitante (X7 se queda corto con el visitante): solo BX se escala; D queda igual
    def x14(p, c):
        bx = lam_bx(p); Md = lab.mat(p, 'D')
        if not bx or Md is None:
            return None
        return (1 - a7) * L.m_dc(bx[0], bx[1] * c, rho) + a7 * Md
    registra('X14', 'X7 con más goles para el visitante', x14, [.96, 1.0, 1.03, 1.06, 1.09, 1.12], 'punto 12')
    g = out['candidatos']['X14']['parametro']; e = eval_cand(lab, T, lambda p: x14(p, g))
    a, h, sem = [], [], []
    for p in T:
        Mc = x14(p, g); Mr = x7(p, a7)
        if Mc is None or Mr is None:
            continue
        a.append(ls_obs(Mc, p)); h.append(ls_obs(Mr, p)); sem.append(datetime.fromtimestamp(p['t'], timezone.utc).strftime('%G-%V') + p['c'])
    d = L.boot_dif(a, h, sem); out['candidatos']['X14']['vs_X7_T'] = dict(n=len(a), dif=d['media'], ic95=d['ic95'])
    out['candidatos']['X14']['lectura'] = ('suma encima de X7' if d['ic95'][1] < 0 else 'no suma encima de X7') + ' (%+.4f, IC %+.4f a %+.4f)' % (d['media'], *d['ic95'])
    print('X14 vs X7', g, d, flush=True)

    # calibración de X7 en T (antes de pensar en mostrarlo): celdas, top 1, goles y derivados, contra B en los mismos partidos
    T7 = [p for p in T if x7(p, a7) is not None]
    cal = dict(n=len(T7), celdas_X7=L.calib_celdas(T7, lambda p: x7(p, a7)), celdas_B=L.calib_celdas(T7, lambda p: lab.mat(p, 'B')))
    for nom, fn in (('X7', lambda p: x7(p, a7)), ('B', lambda p: lab.mat(p, 'B'))):
        rs = [(L.resumen_matriz(fn(p)), p) for p in T7]
        cal['goles_' + nom] = dict(dicho_local=round(float(np.mean([r['lh'] for r, _ in rs])), 3), dicho_visit=round(float(np.mean([r['la'] for r, _ in rs])), 3),
                                   real_local=round(float(np.mean([p['gl'] for _, p in rs])), 3), real_visit=round(float(np.mean([p['gv'] for _, p in rs])), 3),
                                   brier_o25=round(float(np.mean([(r['o25'] - (p['gl'] + p['gv'] >= 3)) ** 2 for r, p in rs])), 4),
                                   brier_btts=round(float(np.mean([(r['btts'] - (p['gl'] > 0 and p['gv'] > 0)) ** 2 for r, p in rs])), 4),
                                   brier_1x2=round(float(np.mean([sum((q - o) ** 2 for q, o in zip(r['p1x2'], (p['gl'] > p['gv'], p['gl'] == p['gv'], p['gl'] < p['gv']))) for r, p in rs])), 4),
                                   top1=round(float(np.mean([(r['top'][0][0], r['top'][0][1]) == (min(p['gl'], 10), min(p['gv'], 10)) for r, p in rs])), 4),
                                   top5=round(float(np.mean([(min(p['gl'], 10), min(p['gv'], 10)) in [(a, b) for a, b, _ in r['top']] for r, p in rs])), 4))
    out['candidatos']['X7']['calibracion_T'] = cal
    print('X7 calib', cal['goles_X7'], cal['goles_B'], flush=True)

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
    for k, e in (('X5', 'EXP-ES-002'), ('X7', 'EXP-ES-003')):
        out['candidatos'][k]['prospectivo'] = e
    out['candidatos']['X8']['nota'] = 'Casi lo mismo que X5 (diferencia entre los dos ≈ 0,0007): no se registra aparte.'
    os.makedirs(L.OUT, exist_ok=True)
    json.dump(out, open(os.path.join(L.OUT, 'experimentos_ultimo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('escrito', os.path.join(L.OUT, 'experimentos_ultimo.json'))


# ---------- emparejar football-data con API-Football para el xG (misma regla que herramientas/experimento_xg.py) ----------
LG = {39: 'PL', 140: 'PD', 135: 'SA', 78: 'BL1', 61: 'FL1', 88: 'DED', 94: 'PPL', 40: 'ELC', 71: 'BSA'}


def nz(s):
    s = unicodedata.normalize('NFD', (s or '').lower()).encode('ascii', 'ignore').decode()
    s = re.sub(r'\b(fc|cf|ac|afc|sc|ss|as|ssc|us|cd|ud|rc|rcd|sv|vfb|vfl|tsg|1\.|fsv|sl|sporting clube de|sad)\b', '', s)
    return s.replace('-', ' ').strip()


def xg_por_partido(M, key='xg', ventana=10):
    """promedio de los últimos 10 (mínimo 5) partidos terminados antes del inicio con el dato `key` de los dos lados.
    key: 'xg' (xG), 'sa' (remates al arco) o 'fin' (goles menos xG, eficacia de definición)"""
    if not os.path.exists(L.HIST):
        return {}
    HJ = json.load(open(L.HIST, encoding='utf-8')); H = list(HJ['partidos'].values()); EQ = HJ['equipos']
    cat = json.load(open('data/catalogo.json', encoding='utf-8'))['equipos']
    xg_eq = defaultdict(list)

    def dato(h, lado):
        s = (h.get('s') or {}).get(lado) or {}
        if key == 'fin':
            g = h.get('gl' if lado == 'l' else 'gv')
            return None if s.get('xg') is None or g is None else g - s['xg']
        return s.get(key)
    for h in H:
        xl, xv = dato(h, 'l'), dato(h, 'v')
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
        Lx = [x for x in xg_eq.get(af, []) if x[0] < t0 - 3 * 3600][-ventana:]
        if len(Lx) < min(5, ventana):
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


# ---------- EXP-ES-003: registro prospectivo del candidato X7 (B + xG combinado con D) ----------
PROT3 = """EXP-ES-003 (agregado el 21-dic, después de EXP-ES-001 y EXP-ES-002; no reemplaza a ninguno):
1. Candidato BXD = 0,6 · BX + 0,4 · D, donde BX es el candidato de EXP-ES-002 (w de xG = 0,2) y D es AD Elo + Poisson. El peso 0,4 se eligió en S1.
2. Motivo: en el histórico (T desde 2026-03-01, 1.610 partidos con xG) bajó el log loss del marcador 0,0170 contra B (IC 95 % −0,0236 a −0,0099)
   y 0,0046 contra H, el mejor ensamble registrado (IC 95 % −0,0078 a −0,0014). La idea surgió después de ver X5 en T: el histórico NO es prueba independiente.
3. Mismos partidos de la cohorte de EXP-ES-001 que todavía no empezaron y tienen xG de los dos equipos. Se compara contra B, BX y H en los mismos partidos.
4. Se mide la primera versión registrada. El modelo principal de EXP-ES-001 sigue siendo B."""


def registrar_exp3():
    import hashlib
    M, fuentes, lab, fin = L.preparar()
    fn, R = L.leer_registro()
    prot1 = next(r for r in R if r.get('schema') == 'ad.exactscore.protocol.v1' and r['experiment'] == 'EXP-ES-001')
    if any(r.get('experiment') == 'EXP-ES-003' for r in R):
        print('EXP-ES-003 ya registrado'); return
    ahora = datetime.now(timezone.utc).timestamp(); gen = L.NOW(); rho = lab.par['rho']; A = 0.4
    coh = set(prot1['cohorte']); cands = [p for p in M if p['id'] in coh and not p['fin'] and p['t'] > ahora + 1800]
    xg = xg_proximos(M, cands); prev = R[-1]['hash']; nuevos = []

    def sella(o):
        nonlocal prev
        o['prev_hash'] = prev; o['hash'] = hashlib.sha256(L.canon(o).encode()).hexdigest(); prev = o['hash']; nuevos.append(o)
    filas = []
    for p in cands:
        x = xg.get(p['id']); b = L.lam_B(p); V = p['V']; Md = lab.mat(p, 'D')
        if not x or not b or V['mh'] is None or Md is None:
            continue
        mu = (V['mh'] + V['ma']) / 2
        lxh = V['mh'] * (x[0] / mu) * (x[3] / mu); lxa = V['ma'] * (x[2] / mu) * (x[1] / mu)
        f = lambda a, c: math.exp(0.8 * math.log(max(a, .05)) + 0.2 * math.log(max(c, .05)))
        filas.append((p, x, (1 - A) * L.m_dc(f(b[0], lxh), f(b[1], lxa), rho) + A * Md))
    sella(dict(schema='ad.exactscore.protocol.v1', experiment='EXP-ES-003', generated_at=gen, lab_version=L.VERSION, criterios=PROT3, modelo_candidato='BXD', compara_contra=['B', 'BX', 'H'],
               w=0.2, peso_D=A, cohorte=[p['id'] for p, _, _ in filas], sin_dato=[p['id'] for p in cands if p['id'] not in {q['id'] for q, _, _ in filas}]))
    for p, x, Mx in filas:
        V = p['V']; mat, resto = L.ppm_mat(Mx); r = L.resumen_matriz(Mx)
        sella(dict(schema='ad.exactscore.v1', match=p['id'], model='BXD', model_name='AD Dixon-Coles + xG con Elo (candidato)', lab_version=L.VERSION, generated_at=gen, kickoff=p['f'], comp=p['c'],
                   home=p['nl'], away=p['nv'], primary=False, experiments=['EXP-ES-003'],
                   data=dict(source='football-data.org + xG de API-Football (privado)' if p['src'] == 'fd' else 'API-Football (historial privado)', file_generated=fuentes['af_actualizado'],
                             file_sha256=fuentes['af_sha256'], last_match_used=V['ultimo_dato']),
                   features={'xgf_l': round(x[0], 3), 'xga_l': round(x[1], 3), 'xgf_v': round(x[2], 3), 'xga_v': round(x[3], 3), 'elo_d': V.get('elo_d')},
                   params={'rho': rho, 'w_xg': 0.2, 'peso_D': A},
                   lambda_=[round(r['lh'], 4), round(r['la'], 4)], grid=L.G, matrix_ppm=mat, rest_ppm=resto, top5=[['%d-%d' % (a, c), round(q, 5)] for a, c, q in r['top']],
                   p1x2=[round(v, 5) for v in r['p1x2']], over25=round(r['o25'], 5), btts=round(r['btts'], 5)))
    with open(fn, 'a', encoding='utf-8') as fh:
        for o in nuevos:
            fh.write(L.canon(o) + '\n')
    L.sellos(fn)
    print('EXP-ES-003 registrados', len(nuevos) - 1, 'de', len(cands), 'partidos')


if __name__ == '__main__':
    arg = sys.argv[1] if len(sys.argv) > 1 else ''
    registrar_exp2() if arg == 'registrar_exp2' else registrar_exp3() if arg == 'registrar_exp3' else main()
