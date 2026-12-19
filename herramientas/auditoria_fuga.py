"""ANALYTIC DATA - auditoría de fuga temporal del 1X2 v2 (plan de 90 días, semana 5; 19-dic-2026).
Uso (desde la raíz del repo): python3 -I herramientas/auditoria_fuga.py [fecha_D] [salida]
  fecha_D por defecto 2026-09-01; salida por defecto data/modelos/auditoria_fuga.json

Pregunta: ¿el pronóstico de un partido usa información de partidos posteriores?
Prueba: se corre herramientas/lab_precision.py --escribir dos veces sobre copias de data/partidos.json:
  A = datos reales; B = los mismos datos, pero con TODOS los resultados desde la fecha D cambiados (marcador invertido
  y goles sumados). Si no hay fuga, el v2 de cada partido anterior a D tiene que ser idéntico en A y en B.
Además, como control positivo, los partidos desde D tienen que cambiar en algo (si no, la prueba no mide nada).
No toca data/partidos.json: trabaja en un directorio temporal.
"""
import json, os, shutil, subprocess, sys, tempfile
from datetime import datetime, timezone

D = sys.argv[1] if len(sys.argv) > 1 else '2026-09-01'
SAL = sys.argv[2] if len(sys.argv) > 2 else 'data/modelos/auditoria_fuga.json'
LAB = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lab_precision.py')
orig = json.load(open('data/partidos.json', encoding='utf-8'))
tmp = tempfile.mkdtemp(prefix='ad_fuga_')
try:
    a, b = os.path.join(tmp, 'a.json'), os.path.join(tmp, 'b.json')
    json.dump(orig, open(a, 'w', encoding='utf-8'))
    alt = json.loads(json.dumps(orig)); cambiados = 0
    for p in alt['partidos']:
        if p['f'] >= D and p.get('gl') is not None and p.get('gv') is not None:
            p['gl'], p['gv'] = p['gv'] + 2, p['gl']; cambiados += 1
    json.dump(alt, open(b, 'w', encoding='utf-8'))
    for f in (a, b):
        r = subprocess.run([sys.executable, '-I', LAB, f, '--escribir'], capture_output=True, text=True)
        if r.returncode:
            sys.exit('lab_precision falló: ' + r.stderr[-500:])
    PA = {p['id']: p for p in json.load(open(a))['partidos']}
    PB = {p['id']: p for p in json.load(open(b))['partidos']}
finally:
    shutil.rmtree(tmp, ignore_errors=True)

e = lambda p: (p.get('m') or {}).get('e')
antes = [i for i, p in PA.items() if p['f'] < D and e(p)]
despues = [i for i, p in PA.items() if p['f'] >= D and e(p)]
distintos_antes = [i for i in antes if e(PA[i]) != e(PB.get(i, {}))]
cambian_despues = sum(1 for i in despues if e(PA[i]) != e(PB.get(i, {})))
out = {'generado': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'fecha_D': D,
       'resultados_alterados_desde_D': cambiados, 'pronosticos_antes_de_D': len(antes), 'distintos_antes_de_D': len(distintos_antes),
       'ejemplos_distintos': distintos_antes[:10], 'pronosticos_desde_D': len(despues), 'cambian_desde_D': cambian_despues,
       'veredicto': 'sin fuga' if not distintos_antes and cambian_despues > 0 else ('FUGA: revisar' if distintos_antes else 'prueba no concluyente (el control no cambió)'),
       'metodo': 'lab_precision --escribir sobre datos reales y sobre datos con resultados futuros alterados; los pronósticos anteriores a D deben ser idénticos.'}
os.makedirs(os.path.dirname(os.path.abspath(SAL)), exist_ok=True)
json.dump(out, open(SAL, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
sys.exit(3 if distintos_antes else 0)
