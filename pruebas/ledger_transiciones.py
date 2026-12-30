"""Transiciones de estado en el AD Proof Ledger (Orden V17, tarea 1). Copia los datos a una carpeta temporal, cambia el estado de
7 partidos ya evaluados y reconstruye el universo allí (los archivos del repo no se tocan):
  IN_PLAY, PAUSED (entretiempo) y SUSPENDED con goles parciales, TIMED con goles cargados, POSTPONED y CANCELLED sin goles y AWARDED
  -> ninguno puede quedar evaluado; los demás quedan igual; los pronósticos sellados no cambian (mismo sha256) y verificar da 0.
También comprueba UTC: inicio y hora de sellado en formato Z, y que el sellado sea anterior al inicio en tiempo real (no solo como texto).
Uso: python3 -I pruebas/ledger_transiciones.py"""
import json, os, sys, shutil, subprocess, tempfile, hashlib
from datetime import datetime
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
T = tempfile.mkdtemp(prefix='ledger_')
os.makedirs(os.path.join(T, 'data'), exist_ok=True)
for f in ('data/partidos.json', 'data/registro_modelo.json'): shutil.copy(os.path.join(R, f), os.path.join(T, f))
shutil.copytree(os.path.join(R, 'data/ledger'), os.path.join(T, 'data/ledger'))
shutil.copytree(os.path.join(R, 'herramientas'), os.path.join(T, 'herramientas'))
sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()
s0 = sha(os.path.join(T, 'data/ledger/pronosticos.jsonl'))
U0 = json.load(open(os.path.join(T, 'data/ledger/universo.json')))['partidos']
ev = [u for u in U0 if u['estado'] == 'evaluado'][:7]
PJ = json.load(open(os.path.join(T, 'data/partidos.json'))); by = {p['id']: p for p in PJ['partidos']}
CAMBIO = [('IN_PLAY', True), ('PAUSED', True), ('SUSPENDED', True), ('TIMED', True), ('POSTPONED', False), ('AWARDED', True), ('CANCELLED', False)]
toc = {}
for u, (st, goles) in zip(ev, CAMBIO):
    p = by[int(u['fixture'][3:])]; p['st'] = st
    if not goles: p['gl'] = p['gv'] = None
    toc[u['fixture']] = st
json.dump(PJ, open(os.path.join(T, 'data/partidos.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
r = subprocess.run([sys.executable, '-I', 'herramientas/ledger.py', 'construir'], cwd=T, capture_output=True, text=True)
v = subprocess.run([sys.executable, '-I', 'herramientas/ledger.py', 'verificar'], cwd=T, capture_output=True, text=True)
U1 = json.load(open(os.path.join(T, 'data/ledger/universo.json')))['partidos']
f1 = {u['fixture'] for u in U1}
res = []
ok = lambda n, c, i='': (res.append(bool(c)), print(('OK    ' if c else 'FALLA ') + n + (('  · ' + i) if i else '')))
ok('construir termina bien', r.returncode == 0, r.stdout.strip()[-120:] + r.stderr.strip()[-200:])
for fx, st in toc.items(): ok(f'{st}: {fx} no queda en el universo', fx not in f1)
ok('los demás partidos quedan igual', len(U1) == len(U0) - len(toc) and all(u in U1 for u in U0 if u['fixture'] not in toc), f'{len(U0)} -> {len(U1)}')
ok('los pronósticos sellados no cambian (mismo sha256)', sha(os.path.join(T, 'data/ledger/pronosticos.jsonl')) == s0)
ok('verificar da 0', v.returncode == 0, v.stdout.strip()[-120:])
ids = [u['fixture'] for u in U1]; ok('sin ids repetidos en el universo', len(ids) == len(set(ids)))
SH = {}
for l in open(os.path.join(T, 'data/ledger/pronosticos.jsonl')):
    if l.strip(): x = json.loads(l); SH[x['sha256']] = json.loads(x['c'])
z = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00'))
mal = [u['fixture'] for u in U1 if u['estado'] == 'evaluado' and not (SH[u['ultima']]['forecast_at'].endswith('Z') and u['kickoff'].endswith('Z') and z(SH[u['ultima']]['forecast_at']) < z(u['kickoff']))]
ok('UTC: cada versión evaluada se selló antes del inicio (en tiempo real, formato Z)', not mal, ','.join(mal[:5]))
shutil.rmtree(T, ignore_errors=True)
f = res.count(False); print(f'\n{len(res) - f} OK, {f} fallas'); sys.exit(1 if f else 0)
