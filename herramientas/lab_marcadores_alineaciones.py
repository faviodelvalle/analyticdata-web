"""AD Exact Score Lab — X17: ¿las bajas y la alineación mejoran el marcador exacto por encima de X7?

Una sola idea, contra X7 (el mejor validado). Mismo protocolo del laboratorio:
  parámetro elegido en S1 (2025-07 a 2025-12), S2 de control (2026-01 y 02), decisión en T (desde 2026-03-01),
  bootstrap por bloques de semana × liga.
Señal: para cada equipo, sus 11 titulares habituales (más minutos en sus 8 partidos anteriores con alineación, mínimo 5)
y cuántos de ellos NO están en el once del partido. λ_equipo · exp(−a · ausentes_propios + b · ausentes_rival), centrados.
OJO: la alineación oficial se conoce ~1 h antes del inicio. Esto mide el valor de la información de alineaciones,
no de las bajas anunciadas días antes (eso sería el paso siguiente, con el endpoint de lesiones).
Datos: crudo/apifootball/historia/alineaciones.json (privado, bajado el 21-dic con fixtures?ids=, 484 consultas).
Salida: AD_LAB_DIR/alineaciones_ultimo.json
"""
import difflib, json, math, os, sys
from collections import defaultdict
from datetime import datetime, timezone
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lab_marcadores as L
import lab_marcadores_experimentos as E

POS = {}
ALI = os.path.join(L.AFDIR, 'historia', 'alineaciones.json')
VENTANA, MINIMO = 8, 5


def mapa_af(M, H, EQ):
    """id del partido del lab → id de API-Football (directo en ligas af; por fecha y nombres en ligas fd, como xg_por_partido)"""
    cat = json.load(open('data/catalogo.json', encoding='utf-8'))['equipos']
    por_dia = defaultdict(list)
    for h in H:
        c = E.LG.get(h.get('lg'))
        if c:
            por_dia[(c, h['f'][:10])].append(h)
    nm = lambda i: [E.nz((cat.get(str(i)) or {}).get('n', '')), E.nz((cat.get(str(i)) or {}).get('s', ''))]
    sim = lambda a, b: max(difflib.SequenceMatcher(None, a, x).ratio() for x in b)
    naf = lambda i: E.nz((EQ.get(str(i)) or [''])[0])
    out = {}
    for p in M:
        if not p['fin']:
            continue
        if p['src'] == 'af':
            out[p['id']] = int(p['id'][3:]); continue
        cand = por_dia.get((p['c'], p['f'][:10]), [])
        if not cand:
            continue
        il, iv = int(p['l'][2:]), int(p['v'][2:])
        sc = lambda h: sim(naf(h['l']), nm(il)) + sim(naf(h['v']), nm(iv))
        h = max(cand, key=sc)
        if sc(h) >= 1.2:
            out[p['id']] = h['id']
    return out


def ausencias(H, A):
    """por partido de API-Football: (ausentes del local, ausentes del visitante) entre sus 11 habituales"""
    hist = defaultdict(list)          # equipo → [(t, xi:set, minutos:dict)]
    for h in sorted(H, key=lambda h: h['f']):
        a = A.get(str(h['id']))
        if not a or len(a['l']) != 2:
            continue
        t = L.ts(h['f'])
        for eq in (h['l'], h['v']):
            ln = next((x for x in a['l'] if x['team'] == eq), None)
            if not ln or len(ln['xi']) < 11:
                continue
            mins = {int(pid): (v[1] or 0) for pid, v in a['m'].items() if v[0] == eq}
            if not mins:
                mins = {x[0]: 90 for x in ln['xi']}
            for x in ln['xi']:
                POS[x[0]] = x[1]
            hist[eq].append((t, {x[0] for x in ln['xi']}, mins))
    out = {}
    for h in H:
        a = A.get(str(h['id']))
        if not a or len(a['l']) != 2:
            continue
        t = L.ts(h['f']); r = []
        for eq in (h['l'], h['v']):
            prev = [x for x in hist.get(eq, []) if x[0] < t - 3 * 3600][-VENTANA:]
            act = next((x for x in hist.get(eq, []) if x[0] == t), None)
            if len(prev) < MINIMO or not act:
                r = None; break
            tot = defaultdict(float)
            for _, _, mins in prev:
                for pid, mn in mins.items():
                    tot[pid] += mn
            hab = [pid for pid, _ in sorted(tot.items(), key=lambda kv: -kv[1])[:11]]
            fuera = [pid for pid in hab if pid not in act[1]]
            r.append((len(fuera), sum(1 for q in fuera if POS.get(q) in ('M', 'F')), sum(1 for q in fuera if POS.get(q) in ('G', 'D'))))
        if r:
            out[h['id']] = tuple(r)
    return out


def main():
    M, fuentes, lab, fin = L.preparar(); rho = lab.par['rho']
    HJ = json.load(open(L.HIST, encoding='utf-8')); H = list(HJ['partidos'].values())
    A = json.load(open(ALI, encoding='utf-8'))
    aus = ausencias(H, A); mp = mapa_af(M, H, HJ['equipos']); xg = E.xg_por_partido(M)
    f_ = lambda a, c, w: math.exp((1 - w) * math.log(max(a, .05)) + w * math.log(max(c, .05)))
    feat = {p['id']: aus[mp[p['id']]] for p in fin if p['id'] in mp and mp[p['id']] in aus}
    mu3 = [float(np.mean([x[s_][k] for x in feat.values() for s_ in (0, 1)])) if feat else 0.0 for k in range(3)]
    print('partidos con ausencias', len(feat), 'media de ausentes (total, ataque, defensa)', [round(m, 2) for m in mu3], flush=True)

    def x7(p, a=0.0, b=0.0, modo='total'):
        """modo total (X17): ausentes propios bajan el ataque propio (a) y los del rival lo suben (b).
        modo linea (X18): solo cuentan los ausentes de mitad de cancha y ataque (a) y los de arco y defensa del rival (b)."""
        lb = L.lam_B(p); x = xg.get(p['id']); V = p['V']; ld = L.lam_D(p, lab.par['beta'], lab.par['w'])
        if not lb or not x or V['mh'] is None or not ld:
            return None
        kh = ka = 1.0
        if a or b:
            if p['id'] not in feat:
                return None
            h_, v_ = feat[p['id']]
            if modo == 'total':
                kh = math.exp(-a * (h_[0] - mu3[0]) + b * (v_[0] - mu3[0])); ka = math.exp(-a * (v_[0] - mu3[0]) + b * (h_[0] - mu3[0]))
            else:
                kh = math.exp(-a * (h_[1] - mu3[1]) + b * (v_[2] - mu3[2])); ka = math.exp(-a * (v_[1] - mu3[1]) + b * (h_[2] - mu3[2]))
        mu = (V['mh'] + V['ma']) / 2
        lh = f_(lb[0], V['mh'] * (x[0] / mu) * (x[3] / mu), .2) * kh; la = f_(lb[1], V['ma'] * (x[2] / mu) * (x[1] / mu), .2) * ka
        return 0.6 * L.m_dc(lh, la, rho) + 0.4 * L.m_pois(ld[0] * kh, ld[1] * ka)

    con = [p for p in fin if p['id'] in feat and x7(p) is not None]
    s1 = [p for p in con if L.S1 <= p['f'] < L.S2]; s2 = [p for p in con if L.S2 <= p['f'] < L.T0]; T = [p for p in con if p['f'] >= L.T0]
    print('S1', len(s1), 'S2', len(s2), 'T', len(T), flush=True)
    grid = [(a, b) for a in (0, .01, .02, .03, .04, .06, .08) for b in (0, .01, .02, .03, .04, .06, .08)]

    def top(conj, fn):
        k1 = k3 = 0
        for p in conj:
            Mx = fn(p); o = np.argsort(-Mx, axis=None)[:3]; real = min(p['gl'], 10) * L.G + min(p['gv'], 10)
            k1 += int(o[0] == real); k3 += int(real in o)
        return dict(top1=round(k1 / len(conj), 4), top3=round(k3 / len(conj), 4)) if conj else None

    def prueba(modo, nombre):
        ll = lambda conj, a, b: float(np.mean([E.ls_obs(x7(p, a, b, modo), p) for p in conj]))
        ajuste = {f'{a},{b}': round(ll(s1, a, b), 5) for a, b in grid}
        a, b = min(grid, key=lambda g: ajuste[f'{g[0]},{g[1]}'])

        def contra(conj):
            u, v, sem = [], [], []
            for p in conj:
                u.append(E.ls_obs(x7(p, a, b, modo), p)); v.append(E.ls_obs(x7(p), p)); sem.append(datetime.fromtimestamp(p['t'], timezone.utc).strftime('%G-%V') + p['c'])
            d = L.boot_dif(u, v, sem); return dict(n=len(u), ll_cand=round(float(np.mean(u)), 4), ll_X7=round(float(np.mean(v)), 4), dif=d['media'], ic95=d['ic95'])
        rS2, rT = contra(s2), contra(T)
        r = dict(nombre=nombre, parametros_S1=dict(a=a, b=b), ajuste_S1=ajuste, S2=rS2, T=rT, top_T=top(T, lambda p: x7(p, a, b, modo)),
                 recomendado=bool(rS2['dif'] < 0 and rT['ic95'][1] < 0))
        print(modo, json.dumps({k: r[k] for k in ('parametros_S1', 'S2', 'T', 'top_T', 'recomendado')}), flush=True)
        return r
    out = dict(lab=L.VERSION, generado=L.NOW(), experimento='bajas y alineación sobre X7', linea='ES-007 (alineaciones)',
               protocolo=__doc__.strip(), media_ausentes=dict(total=round(mu3[0], 3), ataque=round(mu3[1], 3), defensa=round(mu3[2], 3)),
               n=dict(con_dato=len(con), S1=len(s1), S2=len(s2), T=len(T)), top_T_X7=top(T, x7),
               X17=prueba('total', 'X17 · X7 con titulares habituales ausentes (todos)'),
               X18=prueba('linea', 'X18 · X7 con ausentes por línea (ataque propio, defensa rival)'))
    json.dump(out, open(os.path.join(L.OUT, 'alineaciones_ultimo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('X7 top T', out['top_T_X7'])


if __name__ == '__main__':
    main()
