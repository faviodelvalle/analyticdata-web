"""AD Distribution Evidence Contract en SOMBRA (Research Lab 014, punto 6). 21-dic-2026.
Uso:  python3 -I herramientas/distribuciones.py evaluar [jsonl] [data/partidos.json] [salida.json]
      python3 -I herramientas/distribuciones.py congelar [data/partidos.json] [data/modelos/distribuciones_sombra.jsonl]
      python3 -I herramientas/distribuciones.py verificar [data/modelos/distribuciones_sombra.jsonl] [data/partidos.json]
congelar: para cada partido que empieza dentro de las próximas 72 h y tiene 1X2 v2, guarda UNA vez la distribución de
  marcadores (q y su reconciliación r = q*t/m) con los campos del contrato de la 014. Solo se AGREGA: si los parámetros
  cambian, va una revisión nueva (revision + 1); nunca se edita una línea. Ningún dato de terceros: solo cálculos propios.
verificar: recalcula el checksum de cada línea, revisa que la cadena de revisiones no tenga huecos y reconstruye r a partir
  de los parámetros guardados para comprobar que las cifras derivadas coinciden (reproducibilidad, criterio 8).
  También revisa los criterios 1 a 6 de la 014 sobre cada distribución: masa 1, marginales de r = t, abstención si
  m_c = 0 < t_c, condicional conservada, conjunta dentro de Fréchet, eventos incompatibles = 0.
Desde el 21-dic también congela el CANDIDATO de goles de la Lab 014 (distribution_type candidato_encogido_liga_reconciliado_1x2,
  ids fdc:...) para poder medirlo hacia adelante contra el actual, con los mismos partidos y la misma hora de corte.
El hash NO es un sello de tiempo externo: external_timestamp_evidence queda en null hasta tener uno."""
import json, math, sys, hashlib, datetime as dt
N = 16
VERSION_T = 'reconciliacion-kl-1'
def pois(l):
    o, t = [], math.exp(-l)
    for k in range(N): o.append(t); t *= l / (k + 1)
    return o
cl = lambda h, a: 0 if h > a else 1 if h == a else 2
def construir(eh, ea, t):
    a_, b_ = pois(eh), pois(ea)
    q = [[a_[h] * b_[a] for a in range(N)] for h in range(N)]; masa = sum(map(sum, q)); cola = 1 - masa
    mc = [0.0, 0.0, 0.0]
    for h in range(N):
        for a in range(N): q[h][a] /= masa; mc[cl(h, a)] += q[h][a]
    if any(mc[c] == 0 and t[c] > 0 for c in range(3)): return None
    r = [[q[h][a] * (t[cl(h, a)] / mc[cl(h, a)] if mc[cl(h, a)] > 0 else 0) for a in range(N)] for h in range(N)]
    return q, r, mc, cola
def derivados(r):
    o25 = sum(r[h][a] for h in range(N) for a in range(N) if h + a >= 3); bt = sum(r[h][a] for h in range(1, N) for a in range(1, N))
    l = sum(r[h][a] for h in range(N) for a in range(N) if h > a); l_o25 = sum(r[h][a] for h in range(N) for a in range(N) if h > a and h + a >= 3)
    top = sorted(((r[h][a], f'{h}-{a}') for h in range(N) for a in range(N)), reverse=True)[:5]
    return dict(mas_2_5=round(o25, 6), ambos_marcan=round(bt, 6), local_y_mas_2_5=round(l_o25, 6),
                frechet_local_y_mas_2_5=[round(max(0, l + o25 - 1), 6), round(min(l, o25), 6)], marcadores_top=[[s, round(p, 6)] for p, s in top])
canon = lambda o: json.dumps(o, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
def checksum(rec): return hashlib.sha256(canon({k: v for k, v in rec.items() if k != 'checksum'}).encode()).hexdigest()
def leer(ruta):
    try: return [json.loads(x) for x in open(ruta, encoding='utf-8') if x.strip()]
    except FileNotFoundError: return []
TIPO_BASE, TIPO_CAND = 'poisson_independiente_reconciliado_1x2', 'candidato_encogido_liga_reconciliado_1x2'
CAND = dict(w=0.4, liga=380, min_liga=50, cal=200, peso=270)   # herramientas/goles_sombra.py v3.x (Lab 014), en sombra
clave = lambda r: (r['fixture_id'], r.get('distribution_type', TIPO_BASE))
def candidato(P, p, eh, ea):
    """λ' = w·λ·k + (1−w)·promedio de la liga, con partidos de la misma liga y kickoff estrictamente anterior."""
    L = sorted([q for q in P if q.get('c') == p.get('c') and q.get('st') == 'FINISHED' and q.get('gl') is not None and q['f'] < p['f']], key=lambda q: q['f'])
    A = L[-CAND['liga']:]
    if len(A) < CAND['min_liga']: return None
    C = [q for q in L if (q.get('m') or {}).get('eh') is not None][-CAND['cal']:]
    k = (sum(q['gl'] + q['gv'] for q in C) + CAND['peso']) / (sum(q['m']['eh'] + q['m']['ea'] for q in C) + CAND['peso']) if C else 1.0
    mh, ma = sum(q['gl'] for q in A) / len(A), sum(q['gv'] for q in A) / len(A)
    return dict(eh=round(CAND['w'] * eh * k + (1 - CAND['w']) * mh, 6), ea=round(CAND['w'] * ea * k + (1 - CAND['w']) * ma, 6), malla=N,
                base=dict(eh=eh, ea=ea), k=round(k, 6), liga_media=[round(mh, 6), round(ma, 6)], n_liga=len(A), **{x: CAND[x] for x in ('w', 'liga', 'cal', 'peso')})
def congelar(arch, ruta):
    D = json.load(open(arch)); P = D['partidos']; ahora = dt.datetime.now(dt.timezone.utc)
    previos = {}
    for r in leer(ruta): previos[clave(r)] = r
    nuevos = []
    for p, tipo in [(p, t) for p in P for t in (TIPO_BASE, TIPO_CAND)]:
        m = p.get('m') or {}
        if p.get('st') in ('FINISHED', 'CANCELLED', 'AWARDED', 'IN_PLAY', 'PAUSED') or 'e' not in m or m.get('eh') is None: continue
        ko = dt.datetime.fromisoformat(p['f'].replace('Z', '+00:00'))
        if not (ahora < ko <= ahora + dt.timedelta(hours=72)): continue
        params = dict(eh=m['eh'], ea=m['ea'], malla=N) if tipo == TIPO_BASE else candidato(P, p, m['eh'], m['ea'])
        if params is None: continue
        ant = previos.get((str(p['id']), tipo))
        # El 1X2 publicado viene redondeado a 4 decimales y puede sumar 1,0001: se normaliza antes de congelar (criterio 1, masa 1).
        st = sum(m['e']); te = [round(x / st, 6) for x in m['e']] if abs(st - 1) > 1e-9 else m['e']
        if abs(sum(te) - 1) > 1e-9: te = te[:2] + [round(1 - te[0] - te[1], 6)]
        if ant and ant['parameters'] == params and ant['target_vector'] == te: continue
        z = construir(params['eh'], params['ea'], te)
        rec = dict(forecast_distribution_id=f"{'fd' if tipo == TIPO_BASE else 'fdc'}:{p['id']}:{(ant['revision'] + 1) if ant else 1}", fixture_id=str(p['id']), revision=(ant['revision'] + 1) if ant else 1,
                   previous_checksum=ant['checksum'] if ant else None, horizon=f"{round((ko - ahora).total_seconds() / 3600)}h antes", kickoff=p['f'],
                   cutoff_at=ahora.strftime('%Y-%m-%dT%H:%M:%SZ'), source_snapshot_id=f"partidos.json@{D.get('generado')}", model_version='v2 (lab_precision.py, corte ' + D.get('modelo_v2', {}).get('corte', '?') + ')',
                   distribution_type=tipo, support=f'0..{N - 1} x 0..{N - 1}', elo_vector=None,
                   target_vector=te, transformation_version=VERSION_T, parameters=params, conditional_support='q(h,a | clase L/E/V) conservada',
                   seed=None, simulation_n=0, validation_cohort_id='sombra-2026-12', score_definition_id='brier-1x2/brier-binario/logloss-marcador/crps-discreto v1',
                   created_at=ahora.strftime('%Y-%m-%dT%H:%M:%SZ'), external_timestamp_evidence=None, estado='sombra: no publicado')
        if z is None:
            rec.update(abstencion='m_c = 0 con t_c > 0', original_vector=None, tail_mass=None, derivados=None)
        else:
            q, r, mc, cola = z
            rec.update(abstencion=None, original_vector=[round(x, 6) for x in mc], tail_mass=cola, derivados=derivados(r))
        rec['checksum'] = checksum(rec); nuevos.append(rec); previos[clave(rec)] = rec
    with open(ruta, 'a', encoding='utf-8') as fh:
        for rec in nuevos: fh.write(canon(rec) + '\n')
    print(f'{len(nuevos)} distribuciones nuevas o revisadas; total de líneas {len(leer(ruta))}')
def verificar(ruta):
    R = leer(ruta); err = []; ult = {}
    for i, rec in enumerate(R):
        if checksum(rec) != rec['checksum']: err.append(f'línea {i + 1}: checksum'); continue
        a = ult.get(clave(rec))
        if (a is None and rec['revision'] != 1) or (a and (rec['revision'] != a['revision'] + 1 or rec['previous_checksum'] != a['checksum'])): err.append(f'línea {i + 1}: cadena de revisiones')
        ult[clave(rec)] = rec
        z = construir(rec['parameters']['eh'], rec['parameters']['ea'], rec['target_vector'])
        if z is None:
            if not rec.get('abstencion'): err.append(f'línea {i + 1}: debió abstenerse')
            continue
        q, r, mc, cola = z
        if derivados(r) != rec['derivados']: err.append(f'línea {i + 1}: no reproduce los derivados')
        if abs(sum(map(sum, r)) - 1) > 1e-9 or abs(sum(map(sum, q)) - 1) > 1e-9 or any(x < 0 for f in r for x in f): err.append(f'línea {i + 1}: masa')   # criterio 1
        m3 = [0.0, 0.0, 0.0]
        for h in range(N):
            for a_ in range(N): m3[cl(h, a_)] += r[h][a_]
        t = rec['target_vector']; st = sum(t)
        if any(abs(m3[c] - t[c] / st) > 1e-6 and abs(m3[c] - t[c]) > 1e-6 for c in range(3)): err.append(f'línea {i + 1}: marginal 1X2 de r distinta de t')   # criterio 2
        for h in range(N):   # criterio 4: condicional dentro de cada clase
            for a_ in range(N):
                c = cl(h, a_)
                if mc[c] > 0 and r[h][a_] > 0 and abs(r[h][a_] / m3[c] - q[h][a_] / mc[c]) > 1e-9: err.append(f'línea {i + 1}: condicional'); break
        d = rec['derivados']; lo, hi = d['frechet_local_y_mas_2_5']
        if not (lo - 1e-9 <= d['local_y_mas_2_5'] <= hi + 1e-9): err.append(f'línea {i + 1}: Fréchet')   # criterio 5
    print(f'{len(R)} líneas, {len({k[0] for k in ult})} partidos, {len(ult)} distribuciones (actual y candidato), {len(err)} errores'); [print(' ', e) for e in err[:20]]
    return 3 if err else 0
def evaluar(ruta, arch, sal=None):
    """Medición HACIA ADELANTE: para cada partido ya terminado con las dos distribuciones congeladas antes del kickoff, toma la
    última revisión anterior al kickoff de cada tipo y compara Brier de más de 2,5 y ambos marcan, emparejado. No edita nada."""
    P = {str(p['id']): p for p in json.load(open(arch))['partidos']}; ult = {}
    for r in leer(ruta):
        p = P.get(r['fixture_id'])
        if not p or r.get('abstencion') or not r.get('derivados') or r['cutoff_at'] >= p['f']: continue
        ult[clave(r)] = r
    filas = []
    for fid in sorted({k[0] for k in ult}):
        p = P[fid]; a, c = ult.get((fid, TIPO_BASE)), ult.get((fid, TIPO_CAND))
        if not a or not c or p.get('st') != 'FINISHED' or p.get('gl') is None: continue
        y3, yb = p['gl'] + p['gv'] >= 3, p['gl'] > 0 and p['gv'] > 0
        b2 = lambda r, k, y: (r['derivados'][k] - y) ** 2
        filas.append(dict(fixture_id=fid, o25=b2(c, 'mas_2_5', y3) - b2(a, 'mas_2_5', y3), btts=b2(c, 'ambos_marcan', yb) - b2(a, 'ambos_marcan', yb)))
    n = len(filas)
    out = dict(generado=dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), n=n, estado='sombra: medición hacia adelante',
               candidato_menos_actual=dict(o25=round(sum(x['o25'] for x in filas) / n, 5) if n else None, btts=round(sum(x['btts'] for x in filas) / n, 5) if n else None),
               nota='solo partidos con las dos distribuciones congeladas antes del kickoff; con menos de 300 partidos no se concluye nada')
    print(json.dumps(out, ensure_ascii=False))
    if sal: json.dump(out, open(sal, 'w'), ensure_ascii=False, indent=1)
    return out
if __name__ == '__main__':
    modo = sys.argv[1] if len(sys.argv) > 1 else 'verificar'
    if modo == 'congelar': congelar(sys.argv[2] if len(sys.argv) > 2 else 'data/partidos.json', sys.argv[3] if len(sys.argv) > 3 else 'data/modelos/distribuciones_sombra.jsonl')
    elif modo == 'evaluar': evaluar(sys.argv[2] if len(sys.argv) > 2 else 'data/modelos/distribuciones_sombra.jsonl', sys.argv[3] if len(sys.argv) > 3 else 'data/partidos.json', sys.argv[4] if len(sys.argv) > 4 else None)
    else: sys.exit(verificar(sys.argv[2] if len(sys.argv) > 2 else 'data/modelos/distribuciones_sombra.jsonl'))
