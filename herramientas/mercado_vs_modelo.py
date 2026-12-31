#!/usr/bin/env python3
"""AD vs mercado (1X2): evaluación y registro en sombra del retador "AD+mercado".

Uso (desde la raíz del repo):
  python3 -I herramientas/mercado_vs_modelo.py evaluar   # Brier de AD v2, mercado sin margen y mezclas, con IC pareado
  python3 -I herramientas/mercado_vs_modelo.py sombra    # congela el retador 50/50 de los partidos que aún no empezaron

Reglas:
- Las cuotas vienen del archivo privado de herramientas/cuotas_mercado.py (API-Football, no se publican).
- El registro en sombra es solo de agregado: nunca se corrige ni se borra una fila.
- Criterio de promoción PRE-REGISTRADO (19-dic-2026): el retador "AD+mercado 50/50" reemplaza
  al v2 en la web solo si, sobre las filas en sombra ya resueltas, n >= 385 y el IC 95 % pareado
  (bootstrap, 2.000 remuestreos, semilla 7) de Brier(retador) - Brier(v2) queda entero debajo de 0.
  Hasta entonces la web sigue mostrando el v2 y el mercado, si se muestra, va aparte como referencia.
"""
import json, os, re, sys, random, difflib, unicodedata
from datetime import datetime, timezone

PRIV = os.environ.get('AD_REGISTRO_PRIVADO', '/mnt/project-files/analyticdata-web/registro')
CUOTAS = os.path.join(PRIV, 'cuotas_previas.jsonl')
SOMBRA = os.path.join(PRIV, 'sombra_ad_mercado.jsonl')
LG = {39: 'PL', 140: 'PD', 135: 'SA', 78: 'BL1', 61: 'FL1', 88: 'DED', 94: 'PPL', 40: 'ELC', 71: 'BSA', 2: 'CL'}
PESO_AD = 0.5          # mezcla pre-registrada
N_MIN = 385
# Candidato en sombra (23-dic-2026): ascendido visitante en las 5 grandes. Solo se mide, no cambia la web.
ASC = os.path.join(PRIV, 'sombra_ascendidos.jsonl')
ASC_LIGAS = {'PL', 'PD', 'SA', 'BL1', 'FL1'}
ASC_S = 0.21            # elegido con la 1.ª mitad (docs privados BRECHA_MERCADO_ASCENDIDOS_2026-12-23.md)
ASC_HORAS = 48          # se congela una vez, dentro de las 48 h previas al inicio


def nz(s):
    s = unicodedata.normalize('NFD', (s or '').lower()).encode('ascii', 'ignore').decode()
    s = re.sub(r'\b(fc|cf|ac|afc|sc|ss|as|ssc|us|cd|ud|rc|rcd|sv|vfb|vfl|tsg|1\.|fsv|sl|sporting clube de|sad)\b', '', s)
    return s.replace('-', ' ').strip()


def cargar():
    P = json.load(open('data/partidos.json'))['partidos']
    C = json.load(open('data/catalogo.json'))['equipos']
    ult = {}
    if os.path.exists(CUOTAS):
        for ln in open(CUOTAS):
            r = json.loads(ln)
            k = r['fixture']
            a = ult.get(k)
            # preferimos Pinnacle; dentro de la misma casa, la cuota más cercana al inicio
            if a is None or (r['casa'] == 'Pinnacle', r['hora']) > (a['casa'] == 'Pinnacle', a['hora']):
                ult[k] = r
    return P, C, ult


def emparejar(P, C, ult):
    nm = lambda i: [nz(C.get(str(i), {}).get('n', '')), nz(C.get(str(i), {}).get('s', ''))]
    sim = lambda a, b: max(difflib.SequenceMatcher(None, a, x).ratio() for x in b)
    por_dia = {}
    for p in P:
        por_dia.setdefault((p['c'], p['f'][:10]), []).append(p)
    out = []
    for r in ult.values():
        c = r['liga'] if isinstance(r['liga'], str) else LG.get(r['liga'])
        cand = por_dia.get((c, r['inicio'][:10]), [])
        if not cand:
            continue
        sc = lambda p: sim(nz(r['local']), nm(p['l'])) + sim(nz(r['visitante']), nm(p['v']))
        best = max(cand, key=sc)
        if sc(best) < 1.2 or not best.get('m'):
            continue
        q = [1 / x for x in r['o']]
        Q = sum(q)
        out.append((best, r, [x / Q for x in q]))
    return out


def brier(q, k):
    return sum((q[i] - (i == k)) ** 2 for i in range(3))


def ic(d, B=2000, semilla=7):
    rnd = random.Random(semilla)
    n = len(d)
    bs = sorted(sum(d[rnd.randrange(n)] for _ in range(n)) / n for _ in range(B))
    return bs[int(0.025 * B)], bs[int(0.975 * B) - 1]


def ad(m):
    return m.get('e') or [m['p1'], m['px'], m['p2']]


def mezcla(a, b, w=PESO_AD):
    return [w * x + (1 - w) * y for x, y in zip(a, b)]


def res(p):
    return 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2


def evaluar():
    P, C, ult = cargar()
    F = [(p, r, mk) for p, r, mk in emparejar(P, C, ult) if p.get('st') == 'FINISHED' and p.get('gl') is not None]
    print(f'Partidos terminados con cuota previa emparejada: {len(F)}')
    if not F:
        return
    modelos = {'AD v2': lambda p, mk: ad(p['m']), 'Mercado sin margen': lambda p, mk: mk,
               'AD+mercado 50/50 (retador)': lambda p, mk: mezcla(ad(p['m']), mk)}
    for nom, f in modelos.items():
        print(f'  {nom:28s} Brier {sum(brier(f(p, mk), res(p)) for p, r, mk in F) / len(F):.4f}')
    d = [brier(mezcla(ad(p['m']), mk), res(p)) - brier(ad(p['m']), res(p)) for p, r, mk in F]
    lo, hi = ic(d)
    print(f'  retador - v2: {sum(d) / len(d):+.4f}  IC95 [{lo:+.4f}, {hi:+.4f}]  (exploratorio, no es la prueba en sombra)')
    sombra_estado(P)
    asc_estado(P)


def sombra_estado(P):
    if not os.path.exists(SOMBRA):
        print('Sombra: todavía sin filas.')
        return
    fin = {p['id']: p for p in P if p.get('st') == 'FINISHED' and p.get('gl') is not None}
    S = [json.loads(x) for x in open(SOMBRA)]
    R = [(s, fin[s['id']]) for s in S if s['id'] in fin]
    print(f'Sombra: {len(S)} congeladas, {len(R)} resueltas (mínimo para decidir: {N_MIN}).')
    if len(R) < 2:
        return
    d = [brier(s['retador'], res(p)) - brier(s['v2'], res(p)) for s, p in R]
    lo, hi = ic(d)
    veredicto = 'PROMOVER' if len(R) >= N_MIN and hi < 0 else 'seguir en sombra'
    print(f'  retador - v2 (sombra): {sum(d) / len(d):+.4f}  IC95 [{lo:+.4f}, {hi:+.4f}]  -> {veredicto}')


def ascendido_visitante(P, p):
    prev = {q['l'] for q in P if q['c'] == p['c'] and q['t'] == p['t'] - 1} | {q['v'] for q in P if q['c'] == p['c'] and q['t'] == p['t'] - 1}
    return bool(prev) and p['v'] not in prev and p['l'] in prev


def corregir_asc(e, s=ASC_S):
    import math
    a = [e[0] * math.exp(s), e[1], e[2] * math.exp(-s)]
    t = sum(a)
    return [round(x / t, 4) for x in a]


def sombra_asc(P):
    from datetime import timedelta
    ahora = datetime.now(timezone.utc)
    lim = (ahora + timedelta(hours=ASC_HORAS)).strftime('%Y-%m-%dT%H:%M:%SZ')
    ah = ahora.strftime('%Y-%m-%dT%H:%M:%SZ')
    ya = {json.loads(x)['id'] for x in open(ASC)} if os.path.exists(ASC) else set()
    nuevas = []
    for p in P:
        if p['id'] in ya or p['c'] not in ASC_LIGAS or p.get('gl') is not None or not p.get('m'):
            continue
        if not (ah < p['f'] <= lim) or not ascendido_visitante(P, p):
            continue
        v2 = [round(x, 4) for x in ad(p['m'])]
        nuevas.append(dict(id=p['id'], c=p['c'], f=p['f'], congelado=ah, v2=v2, candidato=corregir_asc(v2), s=ASC_S))
    if nuevas:
        with open(ASC, 'a') as fh:
            for n in nuevas:
                fh.write(json.dumps(n, ensure_ascii=False) + '\n')
    print(f'sombra ascendidos: {len(nuevas)} congelados ahora ({len(ya) + len(nuevas)} en total)')


def asc_estado(P):
    if not os.path.exists(ASC):
        return
    fin = {p['id']: p for p in P if p.get('st') == 'FINISHED' and p.get('gl') is not None}
    S = [json.loads(x) for x in open(ASC)]
    R = [(s, fin[s['id']]) for s in S if s['id'] in fin]
    print(f'Sombra ascendidos: {len(S)} congelados, {len(R)} resueltos.')
    if len(R) >= 2:
        d = [brier(s['candidato'], res(p)) - brier(s['v2'], res(p)) for s, p in R]
        lo, hi = ic(d)
        print(f'  candidato - v2: {sum(d) / len(d):+.4f}  IC95 [{lo:+.4f}, {hi:+.4f}]  (solo medición; no cambia la web)')


def sombra():
    P, C, ult = cargar()
    sombra_asc(P)
    ahora = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    ya = set()
    if os.path.exists(SOMBRA):
        ya = {json.loads(x)['id'] for x in open(SOMBRA)}
    nuevas = []
    for p, r, mk in emparejar(P, C, ult):
        # solo antes del inicio, con cuota tomada antes del inicio, y una sola vez por partido
        if p['id'] in ya or p.get('gl') is not None or p['f'] <= ahora or r['hora'] >= r['inicio']:
            continue
        v2 = [round(x, 4) for x in ad(p['m'])]
        mk = [round(x, 4) for x in mk]
        nuevas.append(dict(id=p['id'], c=p['c'], f=p['f'], congelado=ahora, v2=v2, mercado=mk,
                           retador=[round(x, 4) for x in mezcla(v2, mk)], peso_ad=PESO_AD,
                           casa=r['casa'], hora_cuota=r['hora'], fixture_af=r['fixture']))
    if nuevas:
        os.makedirs(PRIV, exist_ok=True)
        with open(SOMBRA, 'a') as fh:
            for n in nuevas:
                fh.write(json.dumps(n, ensure_ascii=False) + '\n')
    print(f'sombra: {len(nuevas)} partidos congelados ahora ({len(ya) + len(nuevas)} en total)')


if __name__ == '__main__':
    modo = sys.argv[1] if len(sys.argv) > 1 else 'evaluar'
    {'evaluar': evaluar, 'sombra': sombra}[modo]()
