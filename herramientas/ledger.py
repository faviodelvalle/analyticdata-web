#!/usr/bin/env python3
"""AD Proof Ledger v2: registro público y verificable de los pronósticos 1X2 (Orden de Innovación, 19-dic-2026).

Uso (desde la raíz del repo):
  python3 -I herramientas/ledger.py construir   # agrega al ledger lo nuevo de data/registro_modelo.json y recalcula el resumen
  python3 -I herramientas/ledger.py verificar   # recalcula cada hash y cada raíz; sale con código 3 si algo no coincide

De dónde sale: data/registro_modelo.json (desde el 4-dic, solo se agrega, sello encadenado). El ledger NO cambia ese registro:
lo traduce a un formato verificable por cualquiera.
- Cada pronóstico es un JSON canónico (claves ordenadas, sin espacios, solo enteros y texto ASCII, compatible con RFC 8785),
  con las probabilidades en enteros por millón que suman 1.000.000 (redondeo por mayor resto).
- sha256 del JSON canónico = huella del pronóstico. Hoja Merkle = sha256(0x00 + bytes canónicos);
  nodo = sha256(0x01 + izquierda + derecha); si un nivel es impar se duplica el último.
- Un lote = los pronósticos registrados en la misma corrida (mismo momento). Su raíz se publica en data/ledger/lotes.json.
  El commit en GitHub fecha la publicación; un sello externo independiente (OpenTimestamps) queda pendiente de habilitar.
- Universo: todo partido terminado de las competiciones registradas desde el 4-dic entra en data/ledger/universo.json,
  con pronóstico o con el motivo por el que no lo tuvo. Nada se esconde.
- Resumen: dos horizontes fijados de antemano. Principal = última versión antes del inicio. Secundario = primera versión
  registrada con 24 h o más de anticipación (T-24 h). Brier (0 a 2), log loss, acierto con Wilson y bandas con Wilson.
- Solo agrega: si una línea ya publicada no coincide al recalcular, no escribe nada y sale con código 3.
Hash = huella, no firma ni prueba de fecha por sí solo.
"""
import hashlib, json, math, os, sys
from datetime import datetime, timezone

REG = 'data/registro_modelo.json'
PARTIDOS = 'data/partidos.json'
DIR = 'data/ledger'
PRON = os.path.join(DIR, 'pronosticos.jsonl')
LOTES = os.path.join(DIR, 'lotes.json')
UNIV = os.path.join(DIR, 'universo.json')
RES = os.path.join(DIR, 'resumen.json')
INICIO_REGISTRO = '2026-12-04T17:23:16Z'
BANDAS = [(i / 10, (i + 1) / 10) for i in range(10)]


def canon(o):
    return json.dumps(o, sort_keys=True, separators=(',', ':'), ensure_ascii=True)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def ppm(p):
    """[p1, px, p2] -> enteros por millón que suman 1.000.000 (mayor resto, desempate por orden)."""
    s = sum(p)
    x = [v / s * 1_000_000 for v in p]
    base = [math.floor(v) for v in x]
    falta = 1_000_000 - sum(base)
    orden = sorted(range(3), key=lambda i: (-(x[i] - base[i]), i))
    for i in orden[:falta]:
        base[i] += 1
    return base


def payload(e):
    return {'schema': 'ad.forecast.v1', 'fixture': 'fd:%d' % e['i'], 'comp': e['c'], 'kickoff': e['f'],
            'forecast_at': e['r'], 'version': e['n'], 'moment': e.get('mo') or 'previa', 'model': e.get('mv') or 'v2',
            'market': '1X2_90', 'p_ppm': ppm(e['p']), 'chain': e['h']}


def hoja(c):
    return hashlib.sha256(b'\x00' + c.encode()).digest()


def raiz(hojas):
    nivel = list(hojas)
    if not nivel:
        return None
    while len(nivel) > 1:
        if len(nivel) % 2:
            nivel.append(nivel[-1])
        nivel = [hashlib.sha256(b'\x01' + nivel[i] + nivel[i + 1]).digest() for i in range(0, len(nivel), 2)]
    return nivel[0].hex()


def prueba(hojas, idx):
    """Camino de inclusión: lista de [lado, hash] desde la hoja hasta la raíz."""
    nivel, camino = list(hojas), []
    while len(nivel) > 1:
        if len(nivel) % 2:
            nivel.append(nivel[-1])
        par = idx ^ 1
        camino.append(['L' if par < idx else 'R', nivel[par].hex()])
        nivel = [hashlib.sha256(b'\x01' + nivel[i] + nivel[i + 1]).digest() for i in range(0, len(nivel), 2)]
        idx //= 2
    return camino


def leer_jsonl(p):
    return [json.loads(x) for x in open(p)] if os.path.exists(p) else []


def construir_lineas(reg):
    out = []
    for e in reg['predicciones']:
        c = canon(payload(e))
        out.append({'c': c, 'sha256': sha(c.encode()), 'lote': e['r']})
    return out


def verificar():
    reg = json.load(open(REG))
    pub = leer_jsonl(PRON)
    nuevas = construir_lineas(reg)
    for i, l in enumerate(pub):
        if i >= len(nuevas) or l['c'] != nuevas[i]['c'] or l['sha256'] != sha(l['c'].encode()):
            print(f'NO COINCIDE la línea {i + 1} del ledger')
            return 3
    lotes = json.load(open(LOTES)) if os.path.exists(LOTES) else []
    por = {}
    for l in pub:
        por.setdefault(l['lote'], []).append(hoja(l['c']))
    for lo in lotes:
        if raiz(por.get(lo['lote'], [])) != lo['raiz']:
            print(f"NO COINCIDE la raíz del lote {lo['lote']}")
            return 3
    print(f'ledger verificado: {len(pub)} pronósticos, {len(lotes)} lotes')
    return 0


def wilson(k, n, z=1.96):
    if n == 0:
        return None
    p = k / n
    d = 1 + z * z / n
    c = p + z * z / (2 * n)
    m = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return [round((c - m) / d, 4), round((c + m) / d, 4)]


def evaluar(filas):
    """filas: [(p[3] en ppm, resultado 0/1/2)]"""
    n = len(filas)
    if not n:
        return {'n': 0}
    br = ll = ac = 0.0
    bandas = [[0, 0, 0.0] for _ in BANDAS]
    for pp, r in filas:
        p = [x / 1e6 for x in pp]
        br += sum((p[k] - (k == r)) ** 2 for k in range(3))
        ll += -math.log(max(p[r], 1e-6))
        ac += max(range(3), key=lambda k: p[k]) == r
        for k in range(3):
            b = min(int(p[k] * 10), 9)
            bandas[b][0] += 1
            bandas[b][1] += (k == r)
            bandas[b][2] += p[k]
    return {'n': n, 'brier': round(br / n, 4), 'brier_azar': round(2 / 3, 4), 'logloss': round(ll / n, 4),
            'acierto': round(ac / n, 4), 'acierto_wilson95': wilson(int(ac), n),
            'bandas': [{'desde': lo, 'hasta': hi, 'n': b[0], 'ocurrio': b[1],
                        'p_media': round(b[2] / b[0], 4) if b[0] else None,
                        'frecuencia': round(b[1] / b[0], 4) if b[0] else None,
                        'wilson95': wilson(b[1], b[0])} for (lo, hi), b in zip(BANDAS, bandas)]}


def ts(s):
    return datetime.strptime(s, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)


def construir():
    reg = json.load(open(REG))
    pub = leer_jsonl(PRON)
    nuevas = construir_lineas(reg)
    for i, l in enumerate(pub):
        if i >= len(nuevas) or l['c'] != nuevas[i]['c']:
            print(f'La línea {i + 1} ya publicada no coincide: no se escribe nada.')
            return 3
    agregar = nuevas[len(pub):]
    os.makedirs(DIR, exist_ok=True)
    if agregar:
        with open(PRON, 'a') as fh:
            for l in agregar:
                fh.write(json.dumps(l, ensure_ascii=True, separators=(',', ':')) + '\n')
    todas = pub + agregar
    por, orden = {}, []
    for l in todas:
        if l['lote'] not in por:
            orden.append(l['lote'])
        por.setdefault(l['lote'], []).append(hoja(l['c']))
    viejos = {x['lote']: x for x in (json.load(open(LOTES)) if os.path.exists(LOTES) else [])}
    lotes, idx = [], 0
    for lo in orden:
        r = raiz(por[lo])
        if lo in viejos and viejos[lo]['raiz'] != r:
            print(f'La raíz ya publicada del lote {lo} cambió: no se escribe nada.')
            return 3
        lotes.append({'lote': lo, 'n': len(por[lo]), 'desde': idx, 'raiz': r, 'sello_externo': (viejos.get(lo) or {}).get('sello_externo')})
        idx += len(por[lo])
    json.dump(lotes, open(LOTES, 'w'), ensure_ascii=False, indent=0)

    # universo y evaluación
    P = json.load(open(PARTIDOS))['partidos']
    comps = sorted({json.loads(l['c'])['comp'] for l in todas})
    por_partido = {}
    for l in todas:
        o = json.loads(l['c'])
        por_partido.setdefault(int(o['fixture'][3:]), []).append((o, l['sha256']))
    univ, ult, t24 = [], [], []
    for p in P:
        if p['c'] not in comps or p.get('gl') is None or p.get('st') != 'FINISHED' or p['f'] < INICIO_REGISTRO:
            continue
        r = 0 if p['gl'] > p['gv'] else 1 if p['gl'] == p['gv'] else 2
        vs = sorted([v for v in por_partido.get(p['id'], []) if v[0]['forecast_at'] < v[0]['kickoff']], key=lambda v: v[0]['forecast_at'])
        fila = {'fixture': 'fd:%d' % p['id'], 'comp': p['c'], 'kickoff': p['f'], 'resultado': '1X2'[r], 'marcador': f"{p['gl']}-{p['gv']}"}
        if not vs:
            fila['estado'] = 'sin_pronostico'
            fila['motivo'] = 'no se registró ninguna versión antes del inicio (registro iniciado el 4-dic a las 17:23 UTC; ventana de 14 días)'
        else:
            u = vs[-1]
            fila.update(estado='evaluado', ultima=u[1], ultima_horas=round((ts(u[0]['kickoff']) - ts(u[0]['forecast_at'])).total_seconds() / 3600, 1), p_ppm=u[0]['p_ppm'])
            ult.append((u[0]['p_ppm'], r))
            prim = [v for v in vs if (ts(v[0]['kickoff']) - ts(v[0]['forecast_at'])).total_seconds() >= 24 * 3600]
            if prim:
                fila['t24'] = prim[0][1]
                fila['t24_p_ppm'] = prim[0][0]['p_ppm']
                q = [x / 1e6 for x in prim[0][0]['p_ppm']]
                fila['t24_brier'] = round(sum((q[k] - (k == r)) ** 2 for k in range(3)), 4)
                t24.append((prim[0][0]['p_ppm'], r))
            p_ = [x / 1e6 for x in u[0]['p_ppm']]
            fila['brier'] = round(sum((p_[k] - (k == r)) ** 2 for k in range(3)), 4)
        univ.append(fila)
    univ.sort(key=lambda x: x['kickoff'], reverse=True)
    json.dump({'actualizado': reg.get('actualizado'), 'competiciones': comps, 'partidos': univ}, open(UNIV, 'w'), ensure_ascii=False, separators=(',', ':'))
    res = {'actualizado': reg.get('actualizado'), 'modelo': 'v2 (producción)', 'pronosticos': len(todas), 'lotes': len(lotes),
           'universo': len(univ), 'sin_pronostico': sum(1 for u in univ if u['estado'] == 'sin_pronostico'),
           'principal': dict(evaluar(ult), horizonte='última versión antes del inicio'),
           'secundario': dict(evaluar(t24), horizonte='primera versión con 24 h o más de anticipación'),
           'nota': 'Brier de 3 resultados: 0 perfecto, 0,667 al azar uniforme, 2 el peor. Muestra chica: los intervalos son anchos. No es una promesa de acierto.'}
    json.dump(res, open(RES, 'w'), ensure_ascii=False, indent=1)
    print(f"ledger: +{len(agregar)} pronósticos ({len(todas)} en total), {len(lotes)} lotes; universo {len(univ)} partidos, "
          f"evaluados {res['principal']['n']} (Brier {res['principal'].get('brier')}), T-24 h {res['secundario']['n']}")
    return 0


if __name__ == '__main__':
    modo = sys.argv[1] if len(sys.argv) > 1 else 'construir'
    sys.exit({'construir': construir, 'verificar': verificar}[modo]())
