#!/usr/bin/env python3
"""AD Exact Score Lab · tareas de la investigación V14 (21-dic-2026). LABORATORIO PRIVADO.
Uso (desde la raíz del repo): python3 -I herramientas/lab_marcadores_v14.py
Escribe AD_LAB_DIR/v14_ultimo.json (privado). No cambia el registro, ni ningún modelo registrado, ni el 1X2 de producción.

  ES-01  auditoría de los datos: cobertura por liga y proveedor, duplicados, estados, 90 minutos, xG, fechas
  ES-01b cifra de Brier "~0,63": se recalcula el 1X2 de producción con la convención de suma (uniforme = 0,667)
  ES-04  B2 Maher regularizado (ataque, defensa y localía, sin rho) y decaimiento temporal ES-012:
         mitad de vida 90 / 180 / 365 / 730 días o sin decaimiento, reajuste semanal solo con lo anterior,
         la mitad de vida se elige en S2 y se informa T. También DC (rho del laboratorio) con esa mitad de vida.
  ES-06  métricas nuevas sobre el mismo universo: Brier conjunto (121 celdas + resto), RPS 1X2 (orden V, E, L),
         PIT discreto de goles local, visitante y total (semilla fija), top-k esperado contra observado,
         entropía (mapa de predictibilidad) y cantidad de marcadores para cubrir 50 % y 80 % de la masa
  ES-14  Poisson inflado en ceros (ZIP) con la media de B conservada, parámetro elegido en S1
  X16    X7 con B2 (Maher con la mitad de vida elegida en S2) en lugar de B: mismos pesos de X7 (xG 0,2; D 0,4), nada se elige en T
  P2     potencia: cuántos partidos hacen falta para que una diferencia como la de X7 contra B se vea
Todo con datos reales del laboratorio; ningún ejemplo es ficticio salvo que se diga.
"""
import json, math, os, sys
from collections import Counter, defaultdict
from datetime import datetime, timezone

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lab_marcadores as L  # noqa: E402
import lab_marcadores_experimentos as E  # noqa: E402

G = L.G
SEMILLA = 7


# ---------------- ES-01 auditoría ----------------
def auditoria(M):
    out = {}
    HJ = json.load(open(L.HIST, encoding='utf-8')); H = list(HJ['partidos'].values())
    est = Counter(h.get('st') for h in H); ids = Counter(h['id'] for h in H)
    xg2 = lambda h: all(((h.get('s') or {}).get(x) or {}).get('xg') is not None for x in ('l', 'v'))
    por = defaultdict(lambda: dict(n=0, stats=0, xg=0, desde='9999', hasta='0000', aet=0, nombre=''))
    for h in H:
        d = por[h['lg']]; d['n'] += 1; d['stats'] += bool(h.get('s')); d['xg'] += xg2(h); d['aet'] += h.get('st') in ('AET', 'PEN')
        d['desde'] = min(d['desde'], h['f'][:10]); d['hasta'] = max(d['hasta'], h['f'][:10]); d['nombre'] = h.get('ln', '')
    out['api_football'] = dict(total=len(H), terminados=sum(est[s] for s in ('FT', 'AET', 'PEN')), estados=dict(est), ids_duplicados=sum(1 for v in ids.values() if v > 1),
                               con_estadisticas=sum(1 for h in H if h.get('s')), con_xg_ambos=sum(1 for h in H if xg2(h)),
                               sin_goles=sum(1 for h in H if h.get('gl') is None or h.get('gv') is None),
                               xg_fuera_de_rango=sum(1 for h in H if xg2(h) and not all(0 <= h['s'][x]['xg'] <= 8 for x in ('l', 'v'))),
                               temporadas=dict(sorted(Counter(str(h.get('t')) for h in H).items())), competiciones=len(por),
                               con_prorroga_o_penales=est['AET'] + est['PEN'],
                               nota_90_min='AET/PEN son copas: el laboratorio solo usa ligas (sin prórroga), así que el marcador es el de 90 minutos más añadido.',
                               por_competicion=sorted(({'id': k, **v} for k, v in por.items()), key=lambda r: -r['n'])[:40])
    fd = [p for p in M if p['src'] == 'fd']
    cfd = defaultdict(lambda: dict(n=0, terminados=0, con_v2=0, con_eh=0, desde='9999', hasta='0000'))
    for p in fd:
        d = cfd[p['c']]; d['n'] += 1; d['terminados'] += bool(p['fin']); d['con_v2'] += p['m'].get('e') is not None; d['con_eh'] += p['m'].get('eh') is not None
        d['desde'] = min(d['desde'], p['f'][:10]); d['hasta'] = max(d['hasta'], p['f'][:10])
    out['football_data'] = dict(total=len(fd), ids_duplicados=sum(1 for v in Counter(p['id'] for p in fd).values() if v > 1), por_liga=dict(sorted(cfd.items())))
    # fuga temporal: ninguna variable usa un partido igual o posterior al inicio
    fugas = sum(1 for p in M if p.get('V') and p['V'].get('ultimo_dato') and p['V']['ultimo_dato'] >= p['f'])
    out['fugas'] = dict(partidos_con_dato_posterior=fugas, regla='V.ultimo_dato < inicio para todo partido')
    return out


def brier_produccion(M):
    """ES-01b: Brier 1X2 del modelo en producción (p.m.e) con la convención de suma sobre las 3 clases"""
    out = {}
    for nombre, filtro in (('todo', lambda p: True), ('desde_2026-03-01', lambda p: p['f'] >= L.T0)):
        b, bu, bf, n = [], [], [], 0
        frec = Counter()
        for p in sorted((p for p in M if p['src'] == 'fd' and p['fin'] and p['m'].get('e') and filtro(p)), key=lambda p: p['t']):
            e = p['m']['e']; q = [e[0], e[1], e[2]] if isinstance(e, (list, tuple)) else None
            if not q or abs(sum(q) - 1) > .02:
                continue
            o = (p['gl'] > p['gv'], p['gl'] == p['gv'], p['gl'] < p['gv'])
            b.append(sum((qi - oi) ** 2 for qi, oi in zip(q, o))); bu.append(sum((1 / 3 - oi) ** 2 for oi in o))
            tot = sum(frec.values())
            if tot >= 100:
                f = [frec[k] / tot for k in range(3)]; bf.append(sum((fi - oi) ** 2 for fi, oi in zip(f, o)))
            frec[o.index(True)] += 1; n += 1
        out[nombre] = dict(n=n, brier_suma=round(float(np.mean(b)), 4) if b else None, brier_por_clase=round(float(np.mean(b)) / 3, 4) if b else None,
                           uniforme=round(float(np.mean(bu)), 4) if bu else None, frecuencia_pasada=round(float(np.mean(bf)), 4) if bf else None)
    out['nota'] = 'Convención de suma (uniforme 0,667). Dividido por 3 da la convención por clase que usaba el registro publicado.'
    return out


# ---------------- ES-04 Maher y decaimiento ----------------
MITADES = [90, 180, 365, 730, None]


def maher_semanal(M, lab):
    """λ de Maher (rho 0) por partido FD y por mitad de vida, reajuste semanal con lo terminado antes; ventana 730 días"""
    por = defaultdict(list)
    for p in sorted((p for p in M if p['src'] == 'fd'), key=lambda p: p['t']):
        por[p['c']].append(p)
    lam = {m: {} for m in MITADES}
    for c, Lc in por.items():
        for mv in MITADES:
            xi = 0.0 if mv is None else math.log(2) / mv
            fit, sem, hist = None, None, []
            for p in Lc:
                t = p['t']; s = int(t // (7 * 86400))
                if s != sem:
                    sem = s; hv = [h for h in hist if t - h[0] <= 730 * 86400]
                    fit = L.ajusta_dc([(h[0] / 86400, *h[1:]) for h in hv], t / 86400, xi=xi) if len(hv) >= 60 else None
                if fit and p['l'] in fit['ix'] and p['v'] in fit['ix']:
                    a, d = fit['at'], fit['de']; i, j = fit['ix'][p['l']], fit['ix'][p['v']]
                    lam[mv][p['id']] = (fit['mu'] * fit['hf'] * a[i] * d[j], fit['mu'] * a[j] * d[i])
                if p['fin']:
                    hist.append((t, p['l'], p['v'], p['gl'], p['gv']))
    return lam


# ---------------- ES-06 métricas ----------------
def metricas(conj, fn, rng_seed=SEMILLA):
    rng = np.random.default_rng(rng_seed)
    ll, bj, rps, b1, ent, tk_q, tk_h, cov = [], [], [], [], [], {1: [], 3: [], 5: []}, {1: [], 3: [], 5: []}, {50: [[], []], 80: [[], []]}
    pit = {'local': [], 'visitante': [], 'total': []}
    for p in conj:
        Mx = fn(p)
        if Mx is None:
            continue
        resto = max(0.0, 1 - Mx.sum()); gl, gv = p['gl'], p['gv']
        po = Mx[gl, gv] if gl < G and gv < G else resto       # 11 o más: masa de la cola (no pasa en estos datos)
        ll.append(-math.log(max(po, 1e-12)))
        O = np.zeros((G, G))
        if gl < G and gv < G:
            O[gl, gv] = 1
        bj.append(float(((Mx - O) ** 2).sum() + (resto - (0 if gl < G and gv < G else 1)) ** 2))
        pL, pE, pV = np.tril(Mx, -1).sum(), np.trace(Mx), np.triu(Mx, 1).sum(); s = pL + pE + pV
        q = [pV / s, pE / s, pL / s]; o = [gl < gv, gl == gv, gl > gv]
        rps.append(((q[0] - o[0]) ** 2 + (q[0] + q[1] - o[0] - o[1]) ** 2) / 2)
        b1.append(sum((qi - oi) ** 2 for qi, oi in zip(q, o)))
        f = Mx.flatten(); f = f[f > 0]; ent.append(float(-(f * np.log(f)).sum()))
        orden = np.lexsort((np.arange(G * G), -Mx.flatten()))        # desempate estable por (x, y)
        acum = np.cumsum(Mx.flatten()[orden]); real = gl * G + gv if gl < G and gv < G else -1
        for k in (1, 3, 5):
            tk_q[k].append(float(acum[k - 1])); tk_h[k].append(real in orden[:k])
        for c in (50, 80):
            nk = int(np.searchsorted(acum, c / 100) + 1); cov[c][0].append(nk); cov[c][1].append(real in orden[:nk])
        # PIT discreto: U = F(y−1) + V·P(Y = y)
        for nom, marg, y in (('local', Mx.sum(1), gl), ('visitante', Mx.sum(0), gv), ('total', np.array([np.trace(np.fliplr(Mx), G - 1 - k) for k in range(2 * G - 1)]), gl + gv)):
            marg = marg / marg.sum(); Fm = np.concatenate([[0], np.cumsum(marg)])
            y = min(y, len(marg) - 1); pit[nom].append(float(Fm[y] + rng.random() * marg[y]))
    if not ll:
        return None
    pit_r = {}
    for nom, u in pit.items():
        h = np.histogram(u, bins=10, range=(0, 1))[0]; e = len(u) / 10
        pit_r[nom] = dict(bins=h.tolist(), chi2=round(float(((h - e) ** 2 / e).sum()), 2), max_desvio=round(float(np.abs(h / len(u) - .1).max()), 4))
    return dict(n=len(ll), logloss=round(float(np.mean(ll)), 4), brier_conjunto=round(float(np.mean(bj)), 4), rps_1x2=round(float(np.mean(rps)), 4), brier_1x2=round(float(np.mean(b1)), 4),
                entropia=round(float(np.mean(ent)), 3), topk={str(k): dict(esperado=round(float(np.mean(tk_q[k])), 4), observado=round(float(np.mean(tk_h[k])), 4),
                                                                              ic=L.wilson(int(sum(tk_h[k])), len(tk_h[k]))) for k in (1, 3, 5)},
                cobertura={str(c): dict(marcadores_media=round(float(np.mean(cov[c][0])), 2), observado=round(float(np.mean(cov[c][1])), 4)) for c in (50, 80)},
                pit=pit_r, pit_chi2_critico_9gl_95=16.92)


def main():
    M, fuentes, lab, fin = L.preparar()
    s1, s2 = lab.s1, lab.s2
    T = [p for p in fin if p['f'] >= L.T0 and p['src'] == 'fd']
    rho = lab.par['rho']
    out = dict(lab=L.VERSION, generado=L.NOW(), tipo='retrospectivo (backtest), NO son predicciones publicadas antes de los partidos', fuentes=fuentes, protocolo=__doc__.strip())
    out['auditoria'] = auditoria(M); print('auditoría', out['auditoria']['api_football']['terminados'], out['auditoria']['api_football']['con_xg_ambos'], 'fugas', out['auditoria']['fugas'], flush=True)
    out['brier_produccion'] = brier_produccion(M); print('brier producción', out['brier_produccion'], flush=True)

    # X7 (candidato de EXP-ES-003), mismo cálculo que en lab_marcadores_experimentos.py
    xg = E.xg_por_partido(M)
    f_ = lambda a, c, w: math.exp((1 - w) * math.log(max(a, .05)) + w * math.log(max(c, .05)))

    def x7(p):
        b = L.lam_B(p); x = xg.get(p['id']); V = p['V']; Md = lab.mat(p, 'D')
        if not b or not x or V['mh'] is None or Md is None:
            return None
        mu = (V['mh'] + V['ma']) / 2
        return 0.6 * L.m_dc(f_(b[0], V['mh'] * (x[0] / mu) * (x[3] / mu), .2), f_(b[1], V['ma'] * (x[2] / mu) * (x[1] / mu), .2), rho) + 0.4 * Md

    # ES-04 Maher con decaimiento
    lam = maher_semanal(M, lab)
    B2 = lambda mv: (lambda p: L.m_pois(*lam[mv][p['id']]) if p['id'] in lam[mv] else None)
    DCx = lambda mv: (lambda p: L.m_dc(*lam[mv][p['id']], rho) if p['id'] in lam[mv] else None)
    S2fd = [p for p in s2 if p['src'] == 'fd']
    mh = {}
    for mv in MITADES:
        r2 = [E.ls_obs(B2(mv)(p), p) for p in S2fd if B2(mv)(p) is not None]
        mh[str(mv)] = dict(S2_n=len(r2), S2_logloss=round(float(np.mean(r2)), 4) if r2 else None, T_vs_B=E.eval_cand(lab, T, B2(mv)))
    elegida = min((mv for mv in MITADES if mh[str(mv)]['S2_logloss']), key=lambda mv: mh[str(mv)]['S2_logloss'])
    out['maher_decaimiento'] = dict(por_mitad_de_vida=mh, elegida_en_S2=elegida, DC_con_esa_mitad_T_vs_B=E.eval_cand(lab, T, DCx(elegida)),
                                    nota='B2 = Maher regularizado (k = 6) sin rho; reajuste semanal con partidos terminados antes, ventana 730 días, mínimo 60 partidos de la liga.')
    print('Maher', {k: (v['S2_logloss'], v['T_vs_B'] and v['T_vs_B']['dif']) for k, v in mh.items()}, 'elegida', elegida, flush=True)

    # X16: X7 con B2 en lugar de B (sin nuevos parámetros: mitad de vida de S2, pesos de X7)
    def x16(p):
        if p['id'] not in lam[elegida]:
            return None
        b = lam[elegida][p['id']]; x = xg.get(p['id']); V = p['V']; Md = lab.mat(p, 'D')
        if not x or V['mh'] is None or Md is None:
            return None
        mu = (V['mh'] + V['ma']) / 2
        return 0.6 * L.m_dc(f_(b[0], V['mh'] * (x[0] / mu) * (x[3] / mu), .2), f_(b[1], V['ma'] * (x[2] / mu) * (x[1] / mu), .2), rho) + 0.4 * Md

    def contra(conj, fa, fb):
        a, b, sem = [], [], []
        for p in conj:
            Ma, Mb = fa(p), fb(p)
            if Ma is None or Mb is None:
                continue
            a.append(E.ls_obs(Ma, p)); b.append(E.ls_obs(Mb, p)); sem.append(datetime.fromtimestamp(p['t'], timezone.utc).strftime('%G-%V') + p['c'])
        if not a:
            return None
        d = L.boot_dif(a, b, sem); return dict(n=len(a), dif=d['media'], ic95=d['ic95'])
    out['x16'] = dict(nombre='X7 con Maher (mitad de vida %s días) en lugar de B' % elegida, S2_vs_X7=contra(S2fd, x16, x7), T_vs_X7=contra(T, x16, x7), T_vs_B=contra(T, x16, lambda p: lab.mat(p, 'B')),
                      T_vs_H=contra(T, x16, lambda p: lab.mat(p, 'H')))
    print('X16', out['x16'], flush=True)

    # ES-14 ZIP: cada marginal con media de B conservada, π elegido en S1
    def zip_(p, pi):
        b = L.lam_B(p)
        if not b:
            return None
        if pi == 0:
            return L.m_dc(*b, rho)
        mg = []
        for m in b:
            v = (1 - pi) * L.pmf_p(m / (1 - pi)); v[0] += pi; mg.append(v)
        return np.outer(*mg)
    piz = E.elegir(lab, s1, zip_, [0, .02, .04, .06, .08])
    out['zip'] = dict(pi_elegido_S1=piz, S2=E.eval_cand(lab, s2, lambda p: zip_(p, piz)), T=E.eval_cand(lab, T, lambda p: zip_(p, piz)),
                      T_pi_004=E.eval_cand(lab, T, lambda p: zip_(p, .04)))
    print('ZIP', out['zip'], flush=True)

    # ES-06 métricas sobre el mismo universo (partidos de T donde todos tienen dato)
    fams = {k: (lambda p, k=k: lab.mat(p, k)) for k in L.MODELOS}
    fams['X7'] = x7; fams['B2'] = B2(elegida); fams['X16'] = x16
    comun = [p for p in T if all(f(p) is not None for f in fams.values())]
    out['metricas_v14'] = dict(universo='T, partidos donde los %d modelos tienen dato' % len(fams), n=len(comun), modelos={k: metricas(comun, f) for k, f in fams.items()})
    print('métricas', {k: (v['logloss'], v['rps_1x2'], v['brier_conjunto']) for k, v in out['metricas_v14']['modelos'].items()}, flush=True)
    # mapa de predictibilidad por liga con X7
    out['predictibilidad_por_liga'] = {c: metricas([p for p in comun if p['c'] == c], x7) for c in sorted({p['c'] for p in comun})}

    # P2 potencia: X7 contra B en T
    d1, dl = [], []
    for p in T:
        a, b = x7(p), lab.mat(p, 'B')
        if a is None or b is None:
            continue
        real = (min(p['gl'], 10), min(p['gv'], 10))
        top = lambda Mx: divmod(int(np.lexsort((np.arange(G * G), -Mx.flatten()))[0]), G)
        d1.append(int(top(a) == real) - int(top(b) == real)); dl.append(E.ls_obs(a, p) - E.ls_obs(b, p))
    d1, dl = np.array(d1), np.array(dl); z = 1.96 + 0.8416
    qd = float((d1 != 0).mean()); dlt = float(d1.mean()); vll = float(dl.var(ddof=1)); mll = float(dl.mean())
    nll = lambda D: int(math.ceil(z * z * vll / D ** 2))
    n1 = lambda D: int(math.ceil(z * z * (qd - D * D) / D ** 2))
    out['potencia'] = dict(n=len(dl), top1_pares_discordantes=round(qd, 4), top1_diferencia=round(dlt, 4), logloss_diferencia=round(mll, 4), var_dif_logloss=round(vll, 4),
                           partidos_para_ver_dif_logloss={'observada %.4f' % mll: nll(abs(mll)) if mll else None, '0,005': nll(.005), '0,010': nll(.01)},
                           partidos_para_ver_dif_top1={'+2 pp': n1(.02), '+3 pp': n1(.03), '+5 pp': n1(.05)},
                           nota='α = 0,05 bilateral, potencia 80 %, partidos independientes (supuesto). Agrupamiento y múltiples pruebas piden más.')
    print('potencia', out['potencia'], flush=True)
    os.makedirs(L.OUT, exist_ok=True)
    json.dump(out, open(os.path.join(L.OUT, 'v14_ultimo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1, default=str)
    print('escrito', os.path.join(L.OUT, 'v14_ultimo.json'))


if __name__ == '__main__':
    main()
