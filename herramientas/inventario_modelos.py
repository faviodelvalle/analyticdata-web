"""ANALYTIC DATA - inventario del laboratorio de modelos (Directiva Global Intelligence, punto 9; 19-dic-2026).
Uso: python3 -I herramientas/inventario_modelos.py <lab.json> [salida]
  <lab.json>  salida de herramientas/lab_precision.py (validación fuera de muestra con corte 2025-07-01)
  [salida]    por defecto data/modelos/inventario.json

Junta en un solo archivo qué modelo está en producción, cuál se preserva como comparación, cuál corre en sombra,
cuáles son candidatos y qué variables se rechazaron, con la regla para cambiar cada estado.
Solo lee; no modifica modelos, registros ni el ledger. Del archivo privado de sombra toma SOLO la cantidad de filas
(las cuotas son de API-Football y no se publican). Las cifras de las variables rechazadas del 1X2 vienen de las
pruebas del 19-dic (ver la memoria del proyecto y docs/CHANGELOG.md); las de goles, de data/modelos/registro_variables.json.
"""
import json, os, sys
from datetime import datetime, timezone

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
LAB = json.load(open(ARGS[0], encoding='utf-8'))
SAL = ARGS[1] if len(ARGS) > 1 else 'data/modelos/inventario.json'
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOMBRA = os.environ.get('AD_SOMBRA', '/mnt/project-files/analyticdata-web/registro/sombra_ad_mercado.jsonl')


def leer(rel):
    try:
        return json.load(open(os.path.join(RAIZ, rel), encoding='utf-8'))
    except (OSError, ValueError):
        return None


tab = {r['k']: r for r in LAB['tabla']}
val = lambda k: {x: tab[k][x] for x in ('n', 'brier', 'logloss', 'acierto')} if k in tab else None
ledger = leer('data/ledger/resumen.json') or {}
pub = None
if ledger.get('principal'):
    pr, t24 = ledger['principal'], ledger.get('secundario') or {}
    pub = {'n': pr.get('n'), 'brier': pr.get('brier'), 'logloss': pr.get('logloss'), 'acierto': pr.get('acierto'),
           't24_n': t24.get('n'), 't24_brier': t24.get('brier'), 'actualizado': ledger.get('actualizado')}
try:
    n_sombra = sum(1 for l in open(SOMBRA, encoding='utf-8') if l.strip())
except OSError:
    n_sombra = None

modelos = [
    {'id': 'v2', 'nombre': 'AD 1X2 v2: Dixon-Coles con peso por tiempo + Elo logístico, calibrado, con momento',
     'nombre_en': 'AD 1X2 v2: time-weighted Dixon-Coles + logistic Elo, calibrated, with momentum',
     'rol': 'produccion', 'uso': 'Probabilidades 1X2 que ve el usuario y que se registran en el ledger.',
     'validacion': val('Em'), 'publicado': pub,
     'regla': 'Solo lo reemplaza un retador que pase la regla preregistrada y que FAVIO apruebe.'},
    {'id': '40-60', 'nombre': 'Combinado 40 % Poisson + 60 % Elo (modelo de la decisión del 2-dic)',
     'nombre_en': 'Blend 40% Poisson + 60% Elo (decision of 2 Dec)',
     'rol': 'preservado', 'uso': 'Se preserva sin cambios: es la comparación fija del laboratorio (#modelos) y el respaldo cuando un partido no tiene v2.',
     'validacion': val('A'), 'publicado': None,
     'regla': 'No se borra ni se modifica (directiva, puntos 2 y 9).'},
    {'id': 'ad-mercado', 'nombre': 'Retador AD + mercado 50/50 (cuota sin margen)',
     'nombre_en': 'Challenger AD + market 50/50 (margin-free odds)',
     'rol': 'sombra', 'uso': 'Se congela antes de cada partido en un archivo privado; no se muestra al usuario.',
     'validacion': None, 'publicado': None, 'n_sombra': n_sombra, 'n_meta': 385,
     'regla': 'Pasa a revisión solo con n ≥ 385 resueltos en sombra y el IC 95 % pareado de la diferencia de Brier entero debajo de 0. Decide FAVIO.'},
    {'id': 'E', 'nombre': 'Combinado B + C calibrado, sin momento', 'nombre_en': 'Calibrated B + C blend, no momentum',
     'rol': 'componente', 'uso': 'Base del v2; el momento suma muy poco.', 'validacion': val('E'), 'publicado': None,
     'regla': 'Referencia interna.'},
    {'id': 'B', 'nombre': 'Dixon-Coles con peso por tiempo', 'nombre_en': 'Time-weighted Dixon-Coles',
     'rol': 'componente', 'uso': 'Parte del v2; también da los goles esperados.', 'validacion': val('B'), 'publicado': None,
     'regla': 'Referencia interna.'},
    {'id': 'C', 'nombre': 'Elo mejorado con logística', 'nombre_en': 'Improved Elo with logistic link',
     'rol': 'componente', 'uso': 'Parte del v2.', 'validacion': val('C'), 'publicado': None, 'regla': 'Referencia interna.'},
    {'id': 'cl-elo', 'nombre': 'Champions League: Elo entre ligas', 'nombre_en': 'Champions League: cross-league Elo',
     'rol': 'experimental', 'uso': 'Solo partidos de Champions, rotulado como experimental en #modelos.', 'validacion': None,
     'publicado': None, 'regla': 'Se valida aparte contra la frecuencia de la Champions.'},
    {'id': 'azar', 'nombre': 'Azar (1/3 cada uno)', 'nombre_en': 'Chance (1/3 each)', 'rol': 'piso',
     'uso': 'Piso de comparación: un modelo útil tiene que quedar debajo.', 'validacion': val('azar'), 'publicado': None, 'regla': '—'},
]

rechazadas = [
    {'variable': 'Liga como variable', 'mercado': '1X2', 'dif_brier': 0.0018, 'ic95': None, 'estado': 'rechazada'},
    {'variable': 'Días de descanso', 'mercado': '1X2', 'dif_brier': 0.0008, 'ic95': None, 'estado': 'rechazada'},
    {'variable': 'Champions entre semana', 'mercado': '1X2', 'dif_brier': 0.0002, 'ic95': None, 'estado': 'rechazada'},
    {'variable': 'Reajuste mensual', 'mercado': '1X2', 'dif_brier': -0.0002, 'ic95': None, 'estado': 'rechazada (el IC incluye 0)'},
    {'variable': 'Grilla de Elo más amplia', 'mercado': '1X2', 'dif_brier': None, 'ic95': None, 'estado': 'rechazada (no mejoró)'},
]
rv = leer('data/modelos/registro_variables.json') or {}
for v in rv.get('variables', []):
    rechazadas.append({'variable': v.get('variable'), 'mercado': v.get('evento'), 'dif_brier': v.get('dif_brier'),
                       'ic95': v.get('ic95'), 'estado': v.get('estado')})

ex = leer('data/modelos/experimento_xg.json')
if ex and ex.get('ventana_1') and ex.get('ventana_2'):
    v1, v2 = ex['ventana_1'], ex['ventana_2']
    rechazadas.insert(0, {'variable': 'xG pasado (CH-008, dos ventanas)', 'mercado': '1X2',
                          'dif_brier': round((v1['delta'] * v1['n'] + v2['delta'] * v2['n']) / (v1['n'] + v2['n']), 5),
                          'ic95': None, 'estado': f"{ex['estado']} (V1 {v1['delta']:+.4f} IC [{v1['ic95'][0]:+.4f}, {v1['ic95'][1]:+.4f}]; V2 {v2['delta']:+.4f} IC [{v2['ic95'][0]:+.4f}, {v2['ic95'][1]:+.4f}]; umbral −0,005)"})

es = leer('data/modelos/calibracion_espejo.json')
cs = (es or {}).get('correccion_sesgo')
if cs and cs.get('ventana_1') and cs.get('ventana_2'):
    w1, w2 = cs['ventana_1'], cs['ventana_2']
    rechazadas.insert(0, {'variable': 'Corrección del sesgo por clase (espejo de calibración)', 'mercado': '1X2',
                          'dif_brier': round((w1['delta'] * w1['n'] + w2['delta'] * w2['n']) / (w1['n'] + w2['n']), 5), 'ic95': None,
                          'estado': f"{cs['estado']} (V1 {w1['delta']:+.4f} IC [{w1['ic95'][0]:+.4f}, {w1['ic95'][1]:+.4f}]; V2 {w2['delta']:+.4f} IC [{w2['ic95'][0]:+.4f}, {w2['ic95'][1]:+.4f}])"})

af = leer('data/modelos/auditoria_fuga.json')
fuga_txt = (f"Auditoría de fuga temporal ({af['generado'][:10]}): con todos los resultados desde el {af['fecha_D']} alterados, "
            f"{af['distintos_antes_de_D']} de {af['pronosticos_antes_de_D']} pronósticos anteriores cambiaron y {af['cambian_desde_D']} de {af['pronosticos_desde_D']} posteriores sí cambiaron: {af['veredicto']}.") if af else None

out = {
    'generado': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
    'validacion': {'corte': LAB['corte'], 'n_entrenamiento': LAB['n_entrenamiento'], 'n_validacion': LAB['n_validacion'],
                   'desde': LAB['desde'], 'hasta': LAB['hasta'], 'generado': LAB['generado']},
    'reglas': [
        'Laboratorio separado de producción: nada del laboratorio cambia lo que ve el usuario sin aprobación de FAVIO.',
        'Un modelo o variable nueva entra solo si mejora fuera de muestra: mismos partidos, mismo corte, IC 95 % de la diferencia de Brier entero debajo de 0.',
        'Lo publicado (ledger) y lo reconstruido (validación) se muestran siempre por separado.',
        'El modelo 40/60 se preserva como comparación y respaldo; no se borra.',
    ],
    'registro_temporal': {
        'archivo': 'data/ledger/pronosticos.jsonl',
        'campos': ['forecast_at', 'kickoff', 'model', 'version', 'p_ppm', 'schema'],
        'descripcion': 'Cada pronóstico guarda cuándo se hizo (forecast_at), para qué partido y hora de inicio, con qué modelo y versión, y su huella SHA-256 dentro de un lote con raíz Merkle. Solo se agregan líneas.',
        'auditoria_fuga': fuga_txt,
        'limite': 'Todavía no guarda la fecha del último dato usado por cada fuente; se sumará en un esquema nuevo (ad.forecast.v2) solo para líneas nuevas, sin tocar las publicadas.',
    },
    'modelos': modelos,
    'rechazadas': rechazadas,
}
os.makedirs(os.path.dirname(os.path.abspath(SAL)), exist_ok=True)
json.dump(out, open(SAL, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('inventario:', SAL, '| modelos', len(modelos), '| rechazadas', len(rechazadas), '| sombra', n_sombra)
