"""Modelo simple para ligas SIN modelo propio (FAVIO 21-dic: "por qué no están estos partidos").
Confianza baja, en prueba (?otras=prueba). Solo usa el historial de API-Football que ya guardamos (0 consultas).
Modelo de Maher (Poisson con ataque y defensa por equipo, ajustados por la fuerza del rival), con peso que cae a la
mitad cada 180 días, regularizado hacia 1 y solo con partidos de kickoff anterior. Poisson independiente: no hay 1X2
propio con el cual reconciliar. Medido walk-forward (reajuste cada 14 días) en la 2.ª mitad del historial.
Uso: python3 -I herramientas/otras_ligas.py <historia/partidos.json> <data/ligas_hoy.json> <salida.json>
     python3 -I herramientas/otras_ligas.py medir <historia/partidos.json> <salida_medicion.json> """
import json, math, sys, os, time
from datetime import datetime, timedelta
G, HL, MAXD, IT, REG = 11, 180, 540, 30, 3.0
CON_MODELO = {39, 40, 140, 135, 78, 61, 88, 94, 71, 2}   # ligas con modelo propio (football-data): no se miden acá
FIN = {'FT', 'AET', 'PEN'}
T = lambda f: datetime.fromisoformat(f.replace('Z', '+00:00'))
def cargar(ruta):
    d = json.load(open(ruta, encoding='utf-8'))['partidos']
    P = [x for x in d.values() if x.get('st') in FIN and x.get('gl') is not None and x.get('gv') is not None]
    P.sort(key=lambda x: x['f']); return P
def ajustar(P, hasta):
    t0 = T(hasta); w = []
    for x in P:
        dt = (t0 - T(x['f'])).total_seconds() / 86400
        if 0 < dt <= MAXD: w.append((x, 0.5 ** (dt / HL)))
    eqs = {e for x, _ in w for e in (x['l'], x['v'])}; A = dict.fromkeys(eqs, 1.0); D = dict.fromkeys(eqs, 1.0); mu, h = 1.35, 1.15
    n = {e: 0 for e in eqs}
    for x, _ in w: n[x['l']] += 1; n[x['v']] += 1
    for _ in range(IT):
        nu = dict.fromkeys(eqs, REG); de = dict.fromkeys(eqs, REG)
        for x, k in w:
            nu[x['l']] += k * x['gl']; de[x['l']] += k * mu * h * D[x['v']]; nu[x['v']] += k * x['gv']; de[x['v']] += k * mu / h * D[x['l']]
        A = {e: nu[e] / de[e] for e in eqs}
        nu = dict.fromkeys(eqs, REG); de = dict.fromkeys(eqs, REG)
        for x, k in w:
            nu[x['v']] += k * x['gl']; de[x['v']] += k * mu * h * A[x['l']]; nu[x['l']] += k * x['gv']; de[x['l']] += k * mu / h * A[x['v']]
        D = {e: nu[e] / de[e] for e in eqs}
        g1 = sum(k * x['gl'] for x, k in w); e1 = sum(k * mu * h * A[x['l']] * D[x['v']] for x, k in w)
        g2 = sum(k * x['gv'] for x, k in w); e2 = sum(k * mu / h * A[x['v']] * D[x['l']] for x, k in w)
        mu *= math.sqrt((g1 / e1) * (g2 / e2)); h *= math.sqrt((g1 / e1) / (g2 / e2))
    return A, D, mu, h, n
def pois(l): o = [math.exp(-l)]; [o.append(o[-1] * l / k) for k in range(1, G)]; return o
def probs(lh, la):
    a, b = pois(lh), pois(la); r = [0, 0, 0]; o = {1.5: 0, 2.5: 0, 3.5: 0}; bt = 0; s = 0; top = []
    for h in range(G):
        for j in range(G):
            p = a[h] * b[j]; s += p; r[0 if h > j else 1 if h == j else 2] += p
            for t in o:
                if h + j > t: o[t] += p
            if h and j: bt += p
            top.append((p, f'{h}-{j}'))
    top.sort(reverse=True)
    return {'p1': r[0] / s, 'px': r[1] / s, 'p2': r[2] / s, 'o15': o[1.5] / s, 'o25': o[2.5] / s, 'o35': o[3.5] / s, 'bt': bt / s, 'top': [[t, round(p / s, 4)] for p, t in top[:3]], 'eh': lh, 'ea': la}
def predecir(fit, l, v):
    A, D, mu, h, n = fit
    if l not in A or v not in A or min(n[l], n[v]) < 5: return None
    return probs(mu * h * A[l] * D[v], mu / h * A[v] * D[l]) | {'n': min(n[l], n[v])}
def medir(ruta):
    P = cargar(ruta); mid = P[len(P) // 2]['f']; fr = [1, 1, 1]; f25 = [1, 1]; S = dict(m=0, b=0, m25=0, b25=0, n=0); fit = cur = None
    for x in P:
        y = [x['gl'] > x['gv'], x['gl'] == x['gv'], x['gl'] < x['gv']]; o = x['gl'] + x['gv'] > 2.5
        if x['f'] >= mid and x['lg'] not in CON_MODELO:
            if cur is None or T(x['f']) - cur > timedelta(days=14): cur = T(x['f']); fit = ajustar(P, x['f'])
            q = predecir(fit, x['l'], x['v'])
            if q:
                t = sum(fr); S['n'] += 1
                S['m'] += sum(([q['p1'], q['px'], q['p2']][i] - y[i]) ** 2 for i in range(3)); S['b'] += sum((fr[i] / t - y[i]) ** 2 for i in range(3))
                S['m25'] += (q['o25'] - o) ** 2; S['b25'] += (f25[1] / sum(f25) - o) ** 2
        for i in range(3): fr[i] += y[i]
        f25[o] += 1
    n = S['n']
    return {'partidos': n, 'desde': mid[:10], 'brier_1x2_modelo': round(S['m'] / n, 4), 'brier_1x2_base': round(S['b'] / n, 4), 'brier_o25_modelo': round(S['m25'] / n, 4), 'brier_o25_base': round(S['b25'] / n, 4),
            'nota': 'solo ligas sin modelo propio, 2.a mitad del historial, reajuste cada 14 dias con partidos anteriores; base = frecuencia acumulada', 'medido': time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime())}
def main():
    if sys.argv[1] == 'medir':
        m = medir(sys.argv[2]); json.dump(m, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(json.dumps(m, ensure_ascii=False)); return
    hist, hoy, sal = sys.argv[1:4]
    med_r = os.path.join(os.path.dirname(sal), 'otras_ligas_medicion.json')
    try: med = json.load(open(med_r, encoding='utf-8')); viejo = time.time() - os.path.getmtime(med_r) > 7 * 86400
    except Exception: med, viejo = None, True
    if viejo: med = medir(hist); json.dump(med, open(med_r, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    P = cargar(hist); H0 = json.load(open(hoy, encoding='utf-8')); fit = ajustar(P, time.strftime('%Y-%m-%dT%H:%M:%S+00:00', time.gmtime())); out = {}
    for x in H0['partidos']:
        if x.get('st') not in ('NS', 'TBD') or x.get('lg') in CON_MODELO: continue
        q = predecir(fit, x['l'][0], x['v'][0])
        if q: out[str(x['id'])] = {k: (round(v, 4) if isinstance(v, float) else v) for k, v in q.items()}
    json.dump({'generado': time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime()), 'modelo': 'AD simple v1 (Maher, confianza baja, en prueba)', 'parametros': {'vida_media_dias': HL, 'max_dias': MAXD, 'reg': REG, 'mu': round(fit[2], 3), 'local': round(fit[3], 3)},
               'medicion': med, 'partidos': out}, open(sal, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'partidos con modelo simple; medicion', med['brier_1x2_modelo'], 'contra base', med['brier_1x2_base'])
if __name__ == '__main__': main()
