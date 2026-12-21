"""Semana 2 del plan de 90 días (Orden de Innovación, informe 10): contrato del 1X2 y pruebas de suma, tiempo,
faltantes y licencia. 21-dic-2026. Solo lee; no cambia ningún dato ni lo publicado.
Uso: python3 -I pruebas/contrato_1x2_semana2.py [data/partidos.json] [data/ledger/pronosticos.jsonl]
Sale con código 0 si todo pasa, 1 si falla alguna prueba crítica. Las observaciones (AMARILLO) no hacen fallar.

Contrato del 1X2 publicado (modelo v2, p.m.e):
  C1 suma:      p1 + px + p2 = 1 (tolerancia 0,0015 por redondeo a 4 decimales); cada valor en (0, 1); sin NaN.
  C2 goles:     si hay 1X2 v2, hay goles esperados eh y ea finitos y positivos (los mercados de goles salen de ahí).
  C3 faltantes: partido sin modelo = sin porcentaje (no se inventa); se cuenta cuántos hay y por qué competición.
  C4 tiempo:    en el registro (ledger), cada pronóstico tiene forecast_at ANTES del kickoff; sha256 del contenido
                canónico correcto; p_ppm suma 1.000.000; sin dos versiones iguales del mismo pronóstico.
  C5 versión:   lo registrado en el ledger está marcado como modelo v2, mercado 1X2_90 y esquema ad.forecast.v1.
  C6 licencia:  los archivos con datos de terceros se listan con su fuente (VERDE propio, AMARILLO terceros con
                condiciones). No hace fallar: es un inventario para la revisión de FAVIO.
"""
import json, math, sys, hashlib
from collections import Counter, defaultdict
from datetime import datetime

PART = sys.argv[1] if len(sys.argv) > 1 else 'data/partidos.json'
LED = sys.argv[2] if len(sys.argv) > 2 else 'data/ledger/pronosticos.jsonl'
fallas, obs, ok = [], [], []
ts = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()

D = json.load(open(PART, encoding='utf-8')); P = D['partidos']
# ---------- C1 / C2 / C3 ----------
con, sin, peor_suma, malos = 0, Counter(), 0.0, []
sin_goles = []
for p in P:
    m = p.get('m') or {}
    e = m.get('e')
    if not e:
        if p.get('st') not in ('CANCELLED', 'AWARDED', 'POSTPONED'): sin[p.get('c')] += 1
        continue
    con += 1
    if len(e) != 3 or any(x is None or not isinstance(x, (int, float)) or math.isnan(x) or not 0 < x < 1 for x in e):
        malos.append(p['id']); continue
    peor_suma = max(peor_suma, abs(sum(e) - 1))
    eh, ea = m.get('eh'), m.get('ea')
    if eh is None or ea is None or not (math.isfinite(eh) and math.isfinite(ea)) or eh <= 0 or ea <= 0: sin_goles.append(p['id'])
(fallas if malos else ok).append(f'C1 valores en (0,1) y sin NaN: {len(malos)} partidos mal de {con}' + (f' (ej. {malos[:5]})' if malos else ''))
(fallas if peor_suma > 0.0015 else ok).append(f'C1 suma del 1X2 v2: peor desvío {peor_suma:.5f} (tolerancia 0,0015) en {con} partidos')
(fallas if sin_goles else ok).append(f'C2 goles esperados presentes con 1X2: {len(sin_goles)} partidos sin eh/ea válidos' + (f' (ej. {sin_goles[:5]})' if sin_goles else ''))
obs.append(f'C3 partidos sin modelo (la web muestra s/d, no un porcentaje): {sum(sin.values())}, por competición {dict(sin.most_common(8))}')

# ---------- C4 / C5 ----------
byid = {p['id']: p for p in P}
n = 0; despues, hash_mal, suma_mal, dup, campos, difpub = [], [], [], [], Counter(), []
vistos = defaultdict(set)
for i, linea in enumerate(open(LED, encoding='utf-8'), 1):
    if not linea.strip(): continue
    r = json.loads(linea); n += 1
    if hashlib.sha256(r['c'].encode('utf-8')).hexdigest() != r['sha256']: hash_mal.append(i)
    c = json.loads(r['c'])
    if ts(c['forecast_at']) >= ts(c['kickoff']): despues.append((i, c['fixture'], c['forecast_at'], c['kickoff']))
    if sum(c['p_ppm']) != 1_000_000: suma_mal.append(i)
    clave = (c['fixture'], c['market'], c['moment'], c['version'])
    if r['sha256'] in vistos[clave]: dup.append(i)
    vistos[clave].add(r['sha256'])
    campos[(c.get('model'), c.get('market'), c.get('schema'))] += 1
(fallas if despues else ok).append(f'C4 pronóstico antes del kickoff: {len(despues)} de {n} registrados después' + (f' (ej. {despues[:3]})' if despues else ''))
(fallas if hash_mal else ok).append(f'C4 sha256 del contenido canónico: {len(hash_mal)} de {n} no coinciden' + (f' (líneas {hash_mal[:5]})' if hash_mal else ''))
(fallas if suma_mal else ok).append(f'C4 p_ppm suma 1.000.000: {len(suma_mal)} de {n} no suman' + (f' (líneas {suma_mal[:5]})' if suma_mal else ''))
(fallas if dup else ok).append(f'C4 sin duplicados exactos: {len(dup)} repetidos')
raros = {k: v for k, v in campos.items() if k != ('v2', '1X2_90', 'ad.forecast.v1')}
(fallas if raros else ok).append(f'C5 modelo, mercado y esquema: {dict(campos)}')
# lo registrado contra lo que hoy muestra la web (solo informativo: la web puede haberse recalculado después del registro,
# y lo registrado NUNCA se modifica)
ult = {}
for linea in open(LED, encoding='utf-8'):
    if not linea.strip(): continue
    c = json.loads(json.loads(linea)['c'])
    if c['fixture'].startswith('fd:'): ult[int(c['fixture'][3:])] = c
for fid, c in ult.items():
    p = byid.get(fid); e = p and (p.get('m') or {}).get('e')
    if e: difpub.append(max(abs(c['p_ppm'][j] / 1e6 - e[j]) for j in range(3)))
if difpub:
    difpub.sort()
    obs.append(f'C4 último registrado vs 1X2 que muestra hoy la web, en {len(difpub)} partidos: mediana {100 * difpub[len(difpub) // 2]:.2f} pp, '
               f'máximo {100 * difpub[-1]:.2f} pp (el registro es inmutable; la web puede actualizar antes del partido)')

# ---------- C6 ----------
LIC = [('data/partidos.json', 'football-data.org (calendario y resultados) + cálculos propios', 'AMARILLO'),
       ('data/fichas_af.json', 'API-Football (cuotas, bajas, alineaciones, estadísticas)', 'AMARILLO'),
       ('data/cuotas.json', 'The Odds API (cuotas de referencia, mediana sin nombrar casas)', 'AMARILLO'),
       ('data/ledger/pronosticos.jsonl', 'propio (pronósticos del modelo v2)', 'VERDE'),
       ('data/modelos/', 'propio (diagnósticos en sombra)', 'VERDE')]
for f, fuente, color in LIC: obs.append(f'C6 {color}: {f} = {fuente}')

print('Contrato 1X2 · semana 2 del plan de 90 días')
for x in ok: print('  OK   ', x)
for x in fallas: print('  FALLA', x)
for x in obs: print('  OBS  ', x)
print(f'{len(ok)} OK, {len(fallas)} fallas, {len(obs)} observaciones')
sys.exit(1 if fallas else 0)
