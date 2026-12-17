"""AD DataBank: inventario y exportación anonimizada para auditoría externa (órdenes 004 y 005, 12-dic-2026).

Uso: python3 -I herramientas/exportar_databank.py <carpeta_salida> [--backtest=<csv de lab_precision.py --filas>]

Lee solo archivos del repo (data/ y registro/). No usa claves, no llama a ninguna API y no incluye datos de usuarios
(las boletas, bancas y cuentas viven en el navegador o en Supabase y quedan fuera).
Separa siempre:
  - predicciones PUBLICADAS en su momento (registro_modelo.json y registro/lineas_previas.jsonl), y
  - predicciones RECONSTRUIDAS después (backtest de lab_precision.py), que no son historial operativo.
Los pendientes y anulados no entran en el denominador. Los datos faltantes quedan vacíos (nunca 0).
"""
import csv, glob, hashlib, json, math, os, sys
from collections import Counter, defaultdict
from datetime import datetime, timezone

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARG = [a for a in sys.argv[1:] if not a.startswith('--')]
SAL = ARG[0] if ARG else os.path.join(RAIZ, 'build', 'export')
BT = next((a.split('=', 1)[1] for a in sys.argv if a.startswith('--backtest=')), None)
os.makedirs(SAL, exist_ok=True)
J = lambda r: json.load(open(os.path.join(RAIZ, r), encoding='utf-8'))
AHORA = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
VERSION = 'ad-databank-export-v1'

# ---------- fuentes ----------
FD = J('data/partidos.json')['partidos']
CAT = J('data/catalogo.json')
EQN = {str(k): v.get('n') for k, v in CAT['equipos'].items()}
IND = J('data/equipos/indice.json')
AFN = {str(k): v.get('n') for k, v in IND['equipos'].items()}
F2A = {str(k): v for k, v in IND['fd2af'].items()}
REG = J('data/registro_modelo.json')
LIN = [json.loads(l) for l in open(os.path.join(RAIZ, 'registro/lineas_previas.jsonl'), encoding='utf-8') if l.strip()]

# partidos de API-Football (un archivo por equipo: el mismo partido aparece en los dos equipos → se deduplica por id)
AF, dup_af = {}, 0
for f in sorted(glob.glob(os.path.join(RAIZ, 'data', 'equipos', '*.json'))):
    if f.endswith('indice.json'): continue
    for p in json.load(open(f, encoding='utf-8')).get('partidos') or []:
        if p['id'] in AF: dup_af += 1; continue
        AF[p['id']] = p
FIN_AF = ('FT', 'AET', 'PEN')
fin_fd = lambda p: p.get('st') == 'FINISHED' and p.get('gl') is not None
res = lambda gl, gv: 'H' if gl > gv else 'D' if gl == gv else 'A'

def esc(nombre, filas, cab):
    with open(os.path.join(SAL, nombre), 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh); w.writerow(cab); w.writerows(filas)
    return len(filas)

# ---------- matches.csv ----------
M = []
for p in sorted(FD, key=lambda p: (p['f'], p['id'])):
    M.append(['fd:%d' % p['id'], 'football-data.org', p['c'], p.get('t'), p['f'], p['st'], 'fd:%s' % p['l'], EQN.get(str(p['l'])), 'fd:%s' % p['v'], EQN.get(str(p['v'])),
              p.get('gl'), p.get('gv'), p.get('hl'), p.get('hv'), res(p['gl'], p['gv']) if fin_fd(p) else '', F2A.get(str(p['l'])) and 'af:%s' % F2A.get(str(p['l'])) or '', F2A.get(str(p['v'])) and 'af:%s' % F2A.get(str(p['v'])) or ''])
for p in sorted(AF.values(), key=lambda p: (p['f'], p['id'])):
    fin = p.get('st') in FIN_AF and p.get('gl') is not None
    M.append(['af:%d' % p['id'], 'API-Football', 'af:%s' % p.get('lg'), p.get('t'), p['f'], p.get('st'), 'af:%s' % p['l'], AFN.get(str(p['l'])), 'af:%s' % p['v'], AFN.get(str(p['v'])),
              p.get('gl'), p.get('gv'), p.get('hl'), p.get('hv'), res(p['gl'], p['gv']) if fin else '', '', ''])
n_m = esc('matches.csv', M, ['match_id', 'source_id', 'competition_id', 'season', 'kickoff_utc', 'status', 'home_team_id', 'home_team', 'away_team_id', 'away_team',
                             'home_goals', 'away_goals', 'home_goals_ht', 'away_goals_ht', 'result_1x2', 'home_team_af_id', 'away_team_af_id'])

# ---------- match_statistics.csv y match_events.csv (API-Football) ----------
STN = {'xg': 'expected_goals', 'sh': 'shots_total', 'so': 'shots_on_target', 'sf': 'shots_off_target', 'sb': 'shots_blocked', 'si': 'shots_inside_box', 'sa': 'shots_outside_box',
       'co': 'corners', 'am': 'yellow_cards', 'ro': 'red_cards', 'fo': 'fouls', 'of': 'offsides', 'po': 'possession_pct', 'pa': 'passes_total', 'pc': 'passes_accurate', 'at': 'goalkeeper_saves'}
ST, EV, con_st, con_ev, con_xg, st_ceros = [], [], 0, 0, 0, 0
for p in AF.values():
    s = p.get('s') or {}
    if s.get('l') and s.get('v'):
        # un lado entero en 0 o vacío = dato faltante (no un 0 real)
        if not any(s['l'].get(k) for k in ('sh', 'co', 'pa')) or not any(s['v'].get(k) for k in ('sh', 'co', 'pa')): st_ceros += 1
        else:
            con_st += 1; con_xg += 1 if s['l'].get('xg') is not None and s['v'].get('xg') is not None else 0
            for lado, t in (('home', 'l'), ('away', 'v')):
                for k, v in s[t].items():
                    if v is not None: ST.append(['af:%d' % p['id'], lado, STN.get(k, k), v, 'full_time'])
    if p.get('ev'):
        con_ev += 1
        TIPO = {'G': 'goal', 'A': 'yellow_card', 'R': 'red_card', 'P': 'penalty_goal', 'O': 'own_goal', 'S': 'substitution', 'V': 'var'}
        for e in p['ev']:
            EV.append(['af:%d' % p['id'], e[0], e[1] if len(e) > 1 else '', {'l': 'home', 'v': 'away'}.get(e[2] if len(e) > 2 else '', ''), TIPO.get(e[3] if len(e) > 3 else '', e[3] if len(e) > 3 else '')])
n_st = esc('match_statistics.csv', ST, ['match_id', 'side', 'statistic', 'value', 'period'])
n_ev = esc('match_events.csv', EV, ['match_id', 'minute', 'extra_minute', 'side', 'event_type'])

# ---------- prediction_snapshots.csv + outcome_settlements.csv ----------
FDI = {p['id']: p for p in FD}
PS, OS = [], []
# a) 1X2 publicado (registro versionado, sello encadenado): cada versión es un snapshot; se liquida solo la última antes del inicio
ult = {}
for q in REG['predicciones']:
    if q['r'] < q['f'] and (q['i'] not in ult or q['r'] > ult[q['i']]['r']): ult[q['i']] = q
for q in REG['predicciones']:
    for k, nombre in enumerate(('home_win', 'draw', 'away_win')):
        pid = 'reg:%s:v%s:%s' % (q['i'], q['n'], nombre)
        PS.append([pid, 'fd:%s' % q['i'], '1x2:%s' % nombre, '1x2', nombre, '', 'full_time', '', q['c'], q['r'], q['r'], 'pre_match', q['p'][k], '', 'v2', '', q['h'], 'registro_modelo.json', 'publicada', 1 if ult.get(q['i']) is q else 0])
        if ult.get(q['i']) is q:
            p = FDI.get(q['i'])
            if p and fin_fd(p): est, obs = 'resolved', 1 if res(p['gl'], p['gv']) == 'HDA'[k] else 0
            elif p and p.get('st') in ('CANCELLED', 'AWARDED', 'POSTPONED'): est, obs = 'void', ''
            else: est, obs = 'pending', ''
            OS.append([pid, 'fd:%s' % q['i'], est, obs, '%s-%s' % (p['gl'], p['gv']) if p and fin_fd(p) else '', 'football-data.org', '' if est == 'pending' else AHORA])
# b) líneas previas publicadas (registro/lineas_previas.jsonl) y su liquidación
liq = {(x['partido'], x['cod']): x for x in LIN if x.get('tipo') == 'liquidacion'}
for x in LIN:
    if x.get('tipo'): continue
    campo, cod = x['cod'].split('|', 1)
    pid = 'lin:%s:%s' % (x['partido'], x['cod'])
    p = FDI.get(x['partido'])
    PS.append([pid, 'fd:%s' % x['partido'], x['cod'], x['mercado'], x['linea'], cod.split(':')[-1] if ':' in cod else '', 'first_half' if cod.startswith('H1') else 'full_time', '', p['c'] if p else '',
               x['registrado'], x['registrado'], 'pre_match', x['p_ad'], '', x.get('modelo', ''), '', '', 'registro/lineas_previas.jsonl', 'publicada', 1])
    z = liq.get((x['partido'], x['cod']))
    est = 'resolved' if z and z.get('estado') == 'liquidada' else 'void' if z and z.get('estado') == 'anulada' else 'pending'
    OS.append([pid, 'fd:%s' % x['partido'], est, z.get('resultado') if z and est == 'resolved' else '', z.get('real') if z else '', z.get('fuente') if z else '', z.get('liquidado') if z else ''])
n_ps = esc('prediction_snapshots.csv', PS, ['prediction_id', 'match_id', 'event_definition_id', 'event_type', 'event_selection', 'event_threshold', 'event_period', 'team_id', 'competition_id',
                                            'predicted_at', 'published_at', 'prediction_horizon', 'original_probability', 'calibrated_probability', 'model_version', 'calibrator_version',
                                            'data_snapshot_id', 'source_id', 'origin', 'is_final_pre_match'])
n_os = esc('outcome_settlements.csv', OS, ['prediction_id', 'match_id', 'settlement_status', 'observed_outcome', 'observed_value', 'source_id', 'settled_at'])

# c) backtest reconstruido (opcional): va en archivo propio, nunca mezclado con lo publicado
n_bt = 0
if BT and os.path.exists(BT):
    import shutil; shutil.copy(BT, os.path.join(SAL, 'backtest_reconstructed_1x2.csv')); n_bt = sum(1 for _ in open(BT)) - 1

# grupos y simulaciones: no hay registro en el servidor todavía (las boletas son del usuario y no se exportan)
esc('prediction_groups.csv', [], ['group_id', 'created_at', 'n_events', 'joint_probability', 'method', 'model_version', 'settlement_status', 'observed_outcome'])
esc('prediction_group_events.csv', [], ['group_id', 'prediction_id', 'position'])
esc('simulation_runs.csv', [], ['run_id', 'created_at', 'match_id', 'iterations', 'seed', 'model_version', 'parameters', 'result_summary'])

# ---------- inventario ----------
fd_fin = [p for p in FD if fin_fd(p)]
af_fin = [p for p in AF.values() if p.get('st') in FIN_AF and p.get('gl') is not None]
est_os = Counter(r[2] for r in OS)
inv = {
    'generado': AHORA,
    'partidos_unicos': {'football_data': len(FD), 'football_data_terminados': len(fd_fin), 'api_football': len(AF), 'api_football_terminados': len(af_fin),
                        'nota': 'Son dos fuentes con ids distintos: no se suman como partidos únicos (hay partidos que están en las dos). Registros repetidos de API-Football descartados: %d (el mismo partido en el archivo de cada equipo).' % dup_af},
    'competiciones': {'football_data': sorted({p['c'] for p in FD}), 'api_football': len({p.get('lg') for p in AF.values()})},
    'temporadas': {'football_data': sorted({p.get('t') for p in FD if p.get('t')}), 'api_football': sorted({p.get('t') for p in AF.values() if p.get('t')})},
    'equipos': {'football_data': len({p['l'] for p in FD} | {p['v'] for p in FD}), 'api_football': len({p['l'] for p in AF.values()} | {p['v'] for p in AF.values()})},
    'con_goles': len(fd_fin) + len(af_fin),
    'con_goles_por_tiempo': {'football_data': sum(1 for p in fd_fin if p.get('hl') is not None), 'api_football': sum(1 for p in af_fin if p.get('hl') is not None)},
    'con_corners_tarjetas_remates': con_st, 'estadisticas_vacias_descartadas': st_ceros, 'con_xg': con_xg,
    'con_cronologia_eventos': con_ev, 'con_alineaciones': 'solo partidos próximos (fichas_af.json); no hay histórico guardado',
    'con_estadisticas_por_tiempo': 0,
    'predicciones_publicadas': {'1x2_snapshots': len(REG['predicciones']), '1x2_partidos': len({q['i'] for q in REG['predicciones']}), 'lineas_previas': sum(1 for x in LIN if not x.get('tipo')),
                                'liquidaciones': {'resueltas': est_os.get('resolved', 0), 'pendientes': est_os.get('pending', 0), 'anuladas': est_os.get('void', 0)}},
    'predicciones_reconstruidas_backtest': n_bt, 'simulaciones_registradas': 0,
    'duplicados': {'api_football_repetidos_entre_equipos': dup_af},
}
json.dump(inv, open(os.path.join(SAL, 'inventario.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

json.dump({'models': [
    {'model_version': 'v2', 'name': 'AD 1X2 combinado (40 % Poisson + 60 % Elo) con registro versionado', 'status': 'activo', 'origin': 'publicada', 'file': 'data/registro_modelo.json'},
    {'model_version': 'AD Mi análisis v3 (2026-12-08)', 'name': 'Goles (Poisson ajustado al 1X2), córners y amarillas (binomial negativa por liga o equipo)', 'status': 'activo', 'origin': 'publicada', 'file': 'registro/lineas_previas.jsonl'},
    {'model_version': 'A', 'name': 'Backtest del modelo actual', 'status': 'referencia', 'origin': 'backtest_reconstruido', 'train_until': '2025-07-01'},
    {'model_version': 'E', 'name': 'Candidato Dixon-Coles + Elo calibrado', 'status': 'candidato (no promovido)', 'origin': 'backtest_reconstruido', 'train_until': '2025-07-01'}],
    'calibrators': [], 'nota': 'No hay calibrador activo: calibrated_probability va vacío.'}, open(os.path.join(SAL, 'model_versions.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump({'sources': [
    {'source_id': 'football-data.org', 'uso': 'resultados y calendario', 'licencia': 'plan gratuito; uso no comercial sin autorización', 'redistribucion': 'no'},
    {'source_id': 'API-Football', 'uso': 'estadísticas, eventos, cuotas', 'licencia': 'plan Pro pago; sus términos no permiten revender ni redistribuir los datos crudos', 'redistribucion': 'no'},
    {'source_id': 'registro_modelo.json / lineas_previas.jsonl', 'uso': 'predicciones propias de AnalyticData', 'licencia': 'propia', 'redistribucion': 'sí'},
    {'source_id': 'football-data.co.uk', 'uso': 'ninguno (fuera del producto desde el 8-dic)', 'licencia': 'restringe uso comercial y entrenamiento de IA', 'redistribucion': 'no'}],
    'aviso': 'Esta exportación es para la auditoría interna de AnalyticData. No publicar ni redistribuir los datos de terceros.'}, open(os.path.join(SAL, 'data_sources.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump({
    'matches.csv': 'Un renglón por partido y fuente. match_id con prefijo fd: (football-data.org) o af: (API-Football). result_1x2 = H/D/A solo si terminó. Vacío = sin dato.',
    'match_statistics.csv': 'Formato largo: match_id, side (home/away), statistic, value, period. Solo partidos de API-Football con estadísticas reales de los dos equipos.',
    'match_events.csv': 'Cronología: minuto, minuto añadido, lado y tipo (goal, yellow_card, red_card...).',
    'prediction_snapshots.csv': 'Cada predicción publicada antes del partido, inmutable. original_probability entre 0 y 1. is_final_pre_match = 1 marca la que se liquida (para no contar 2 veces el mismo partido). origin = publicada.',
    'outcome_settlements.csv': 'Resultado de cada predicción final: resolved (observed_outcome 1/0), pending o void. Pendientes y anulados no van al denominador.',
    'backtest_reconstructed_1x2.csv': 'Probabilidades RECONSTRUIDAS después (lab_precision.py, entrenado hasta 2025-07-01, medido desde 2025-07). No son historial operativo.',
    'prediction_groups.csv / prediction_group_events.csv': 'Vacíos: las combinaciones las arma cada usuario y no se exportan.',
    'simulation_runs.csv': 'Vacío: todavía no se guardan corridas de simulación en el servidor.',
    'inventario.json': 'Conteos del DataBank al momento de exportar.'}, open(os.path.join(SAL, 'data_dictionary.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

man = {'export_version': VERSION, 'generated_at': AHORA, 'credenciales': 'ninguna', 'datos_personales': 'ninguno', 'files': {}}
for f in sorted(os.listdir(SAL)):
    if f == 'export_manifest.json': continue
    b = open(os.path.join(SAL, f), 'rb').read(); man['files'][f] = {'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()}
json.dump(man, open(os.path.join(SAL, 'export_manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(inv, ensure_ascii=False, indent=1))
print('archivos:', n_m, 'partidos;', n_st, 'estadísticas;', n_ev, 'eventos;', n_ps, 'predicciones;', n_os, 'liquidaciones;', n_bt, 'backtest')
