"""Casos de borde del laboratorio privado (V19, tarea 4): datos faltantes, partidos pendientes, duplicados, muestras chicas
y precisión completa. Arma archivos de prueba en una carpeta temporal y corre herramientas/laboratorio_validacion.py
sobre ellos; no lee ni toca los datos reales.
Uso: python3 -I pruebas/laboratorio_validacion_casos.py
"""
import csv, json, os, subprocess, sys, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = tempfile.mkdtemp(prefix='labv_')
ok = falla = 0


def chk(nombre, cond, extra=''):
    global ok, falla
    ok += bool(cond); falla += (not cond)
    print(('OK    ' if cond else 'FALLA ') + nombre + (f'  ({extra})' if extra else ''))


# backtest: 40 partidos con los cinco modelos, 1 al que le falta "B", 1 fila repetida
filas = os.path.join(T, 'filas.csv')
with open(filas, 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['match_id', 'kickoff_utc', 'competition', 'model', 'p_home', 'p_draw', 'p_away', 'outcome', 'origin'])
    for i in range(41):
        out = 'HDA'[i % 3]
        for m in ('A', 'B', 'C', 'E', 'Em'):
            if i == 40 and m == 'B': continue
            pe = {'Em': (.5, .3, .2), 'E': (.5, .29, .21)}.get(m, (.4, .3, .3))
            w.writerow([1000 + i, f'2025-08-{1 + i % 28:02d}T15:00:00Z', 'PL' if i % 2 else 'PD', m, *pe, out, 'prueba'])
    w.writerow([1000, '2025-08-01T15:00:00Z', 'PD', 'Em', .5, .3, .2, 'H', 'prueba'])   # repetida
# universo: 3 evaluados válidos, 1 evaluado sin probabilidades, 1 repetido, 1 pendiente, 1 en juego
U = {'partidos': [
    {'fixture': 'fd:1', 'comp': 'PL', 'estado': 'evaluado', 'resultado': '1', 'marcador': '2-0', 'p_ppm': [500000, 300000, 200000]},
    {'fixture': 'fd:2', 'comp': 'PL', 'estado': 'evaluado', 'resultado': 'X', 'marcador': '1-1', 'p_ppm': [400000, 300000, 300000]},
    {'fixture': 'fd:3', 'comp': 'PD', 'estado': 'evaluado', 'resultado': '2', 'marcador': '0-1', 'p_ppm': [333334, 333333, 333333]},
    {'fixture': 'fd:4', 'comp': 'PD', 'estado': 'evaluado', 'resultado': '1', 'marcador': '1-0'},
    {'fixture': 'fd:1', 'comp': 'PL', 'estado': 'evaluado', 'resultado': '1', 'marcador': '2-0', 'p_ppm': [500000, 300000, 200000]},
    {'fixture': 'fd:5', 'comp': 'PL', 'estado': 'pendiente', 'p_ppm': [500000, 300000, 200000]},
    {'fixture': 'fd:6', 'comp': 'PL', 'estado': 'en_juego', 'p_ppm': [500000, 300000, 200000]}]}
json.dump(U, open(os.path.join(T, 'universo.json'), 'w'))
json.dump({'partidos': []}, open(os.path.join(T, 'partidos.json'), 'w'))
json.dump([], open(os.path.join(T, 'cobertura.json'), 'w'))
os.makedirs(os.path.join(T, 'pf', 'registro'))
# sombra: 2 congelados, 1 resuelto (el otro sigue sin jugarse) -> no debe calcular IC con 1 partido
with open(os.path.join(T, 'pf', 'registro', 'sombra_ad_mercado.jsonl'), 'w') as fh:
    fh.write(json.dumps({'id': 1, 'v2': [.5, .3, .2], 'retador': [.55, .27, .18]}) + '\n')
    fh.write(json.dumps({'id': 2, 'v2': [.5, .3, .2], 'retador': [.55, .27, .18]}) + '\n')
json.dump({'partidos': [{'id': 1, 'st': 'FINISHED', 'gl': 2, 'gv': 0}, {'id': 2, 'st': 'IN_PLAY', 'gl': 1, 'gv': 0}]},
          open(os.path.join(T, 'partidos.json'), 'w'))

env = dict(os.environ, AD_PF=os.path.join(T, 'pf'), AD_UNIVERSO=os.path.join(T, 'universo.json'),
           AD_PARTIDOS=os.path.join(T, 'partidos.json'), AD_COBERTURA=os.path.join(T, 'cobertura.json'))
r = subprocess.run([sys.executable, '-I', os.path.join(RAIZ, 'herramientas', 'laboratorio_validacion.py'), filas, os.path.join(T, 'sal')],
                   cwd=RAIZ, env=env, capture_output=True, text=True)
chk('el script corre con datos incompletos', r.returncode == 0, r.stderr[-300:])
o = json.load(open(os.path.join(T, 'sal', 'registro_experimentos.json')))
E = {e['id']: e for e in o['experimentos']}
chk('backtest: el partido sin el modelo B queda fuera de TODAS las comparaciones', E['BT-A']['n'] == 40 and E['BT-E']['n'] == 40, E['BT-A']['n'])
chk('backtest: la fila repetida no suma un partido', E['BT-A']['n'] == 40)
chk('backtest: nota con la cantidad excluida', '1 partidos sin todos' in (E['BT-A']['nota'] or ''))
chk('backtest: producción y candidato miden los mismos partidos', E['BT-A']['produccion_mismos_partidos']['n'] == E['BT-A']['metricas']['n'])
d = o['diagnostico_publicado']; c = o['calidad_cobertura']
chk('registro: cuenta solo evaluados válidos y únicos (3)', d['n'] == 3, d['n'])
chk('registro: informa 2 evaluados excluidos (sin probabilidades y repetido)', c['evaluados_excluidos_incompletos_o_repetidos'] == 2)
chk('registro: el pendiente y el en juego no entran', d['n'] == 3 and c['registro_estados'].get('pendiente') == 1 and c['registro_estados'].get('en_juego') == 1)
chk('registro: avisa muestra chica (n < 30)', d['aviso'] == 'muestra chica: no concluir')
chk('registro: cada segmento chico lleva aviso', all(g['aviso'] for s in d['segmentos'] for g in s['grupos']))
chk('registro: detecta el fixture repetido', c['duplicados_fixture'] == 1)
b = ((.5 - 1) ** 2 + .3 ** 2 + .2 ** 2 + .4 ** 2 + (.3 - 1) ** 2 + .3 ** 2 + .333334 ** 2 + .333333 ** 2 + (.333333 - 1) ** 2) / 3
chk('registro: Brier a precisión completa (6 decimales en la salida)', abs(d['total']['brier'] - round(b, 6)) < 1e-9, f"{d['total']['brier']} vs {b:.9f}")
s = E['SOMBRA-AD-MERCADO']
chk('sombra: el partido en juego no cuenta como resuelto', s['n'] == 1)
chk('sombra: con 1 resuelto no inventa intervalo', s['diferencia_vs_produccion'] is None)
chk('sombra: no promueve con muestra chica', s['estado'] == 'en evaluación')
chk('ningún experimento queda "aprobado por Favio" desde el script', all(e['estado'] != 'aprobado por Favio' for e in o['experimentos']))
chk('ascendidos sin archivo: pendiente y n 0', E['SOMBRA-ASCENDIDOS']['estado'] == 'pendiente' and E['SOMBRA-ASCENDIDOS']['n'] == 0)
print(f'\n{ok} OK, {falla} FALLA')
sys.exit(1 if falla else 0)
