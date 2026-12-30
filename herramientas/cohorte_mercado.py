"""AD vs mercado sobre la MISMA cohorte del registro público (Orden V18, tarea 1). Solo lee; el informe es privado (usa cuotas de
API-Football): no va al repo público.
Cohorte: partidos evaluados del universo (data/ledger/universo.json) con una cuota 1X2 tomada ANTES del inicio (registro privado
cuotas_previas.jsonl; Pinnacle si hay, si no la última de otra casa). AD = la última versión sellada antes del inicio (p_ppm del ledger),
no la probabilidad actual. Mercado = 1/cuota normalizado (sin margen). Base "siempre local" y base de liga = frecuencias L/E/V de esa
competición con partidos TERMINADOS antes del inicio (sin usar el futuro).
Uso: python3 -I herramientas/cohorte_mercado.py [salida.md]"""
import json, os, sys, math, collections
from datetime import datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mercado_vs_modelo as MV
ts = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00'))
P, C, _ = MV.cargar()
by = {p['id']: p for p in P}
# cuotas: solo las tomadas antes del inicio; Pinnacle primero, luego la más cercana al inicio
ult = {}
for ln in open(MV.CUOTAS):
    r = json.loads(ln)
    if not ts(r['hora']) < ts(r['inicio']): continue
    a = ult.get(r['fixture'])
    if a is None or (r['casa'] == 'Pinnacle', r['hora']) > (a['casa'] == 'Pinnacle', a['hora']): ult[r['fixture']] = r
par = {}
amb = collections.Counter()
for p, r, mk in MV.emparejar(P, C, ult):
    amb[p['id']] += 1; par[p['id']] = (r, mk)
U = [u for u in json.load(open('data/ledger/universo.json'))['partidos'] if u['estado'] == 'evaluado']
RES = {'1': 0, 'X': 1, '2': 2}
def base_liga(p):
    L = [q for q in P if q['c'] == p['c'] and q.get('st') == 'FINISHED' and q.get('gl') is not None and q['f'] < p['f']][-380:]
    if len(L) < 30: return None
    n = collections.Counter(MV.res(q) for q in L); return [n[k] / len(L) for k in range(3)]
br = lambda q, k: sum((q[i] - (i == k)) ** 2 for i in range(3))
ll = lambda q, k: -math.log(max(1e-6, q[k]))
top = lambda q: max(range(3), key=lambda i: q[i])
F = []
for u in U:
    i = int(u['fixture'][3:]); p = by[i]
    if i not in par: continue
    r, mk = par[i]; k = RES[u['resultado']]; a = [x / 1e6 for x in u['p_ppm']]; b = base_liga(p)
    F.append(dict(id=i, c=p['c'], k=k, ad=a, mk=mk, bl=b, casa=r['casa'], af=r['fixture'], h=round((ts(r['inicio']) - ts(r['hora'])).total_seconds() / 3600, 1)))
n = len(F)
def met(key):
    G = [f for f in F if f[key] is not None]
    return len(G), sum(br(f[key], f['k']) for f in G) / len(G), sum(ll(f[key], f['k']) for f in G) / len(G), sum(top(f[key]) == f['k'] for f in G)
loc = sum(f['k'] == 0 for f in F)
dis = [f for f in F if top(f['ad']) != top(f['mk'])]
dA = sum(top(f['ad']) == f['k'] for f in dis); dM = sum(top(f['mk']) == f['k'] for f in dis); dN = len(dis) - dA - dM
pares = [br(f['ad'], f['k']) - br(f['mk'], f['k']) for f in F]; lo, hi = MV.ic(pares) if pares else (None, None)
porliga = collections.defaultdict(list)
for f in F: porliga[f['c']].append(f)
L = []
L.append('# AD v2 vs mercado sobre la misma cohorte del registro (privado)\n')
L.append(f"Corte: universo del {json.load(open('data/ledger/universo.json')).get('actualizado')}. {len(U)} partidos evaluados; {n} tienen cuota 1X2 tomada antes del inicio y emparejada (los demás no se comparan). Partidos con más de un emparejamiento: {sum(1 for v in amb.values() if v > 1)}.\n")
L.append('| Modelo (misma cohorte) | n | Brier | Log loss | Acierto del más probable |\n|---|---|---|---|---|')
for nom, key in (('AD v2, última versión sellada antes del inicio', 'ad'), ('Mercado sin margen', 'mk'), ('Frecuencia de la liga (antes del inicio)', 'bl')):
    m, b_, l_, a_ = met(key); L.append(f'| {nom} | {m} | {b_:.4f} | {l_:.4f} | {a_} ({100 * a_ / m:.1f} %) |')
L.append(f'| Siempre local | {n} | — | — | {loc} ({100 * loc / n:.1f} %) |')
L.append(f"\nDiferencia pareada Brier(AD) − Brier(mercado): {sum(pares) / n:+.4f}, IC 95 % bootstrap [{lo:+.4f}, {hi:+.4f}] (positivo = el mercado anduvo mejor).\n")
L.append(f'## Desacuerdos\nEn {len(dis)} de {n} partidos el resultado más probable de AD no es el del mercado. Acertó AD en {dA}, acertó el mercado en {dM} y ninguno en {dN} (salió el tercer resultado).\n')
L.append('| Liga | n | Brier AD | Brier mercado | Desacuerdos | AD acertó | Mercado acertó |\n|---|---|---|---|---|---|---|')
for c, G in sorted(porliga.items(), key=lambda x: -len(x[1])):
    D = [f for f in G if top(f['ad']) != top(f['mk'])]
    L.append(f"| {c} | {len(G)} | {sum(br(f['ad'], f['k']) for f in G) / len(G):.4f} | {sum(br(f['mk'], f['k']) for f in G) / len(G):.4f} | {len(D)} | {sum(top(f['ad']) == f['k'] for f in D)} | {sum(top(f['mk']) == f['k'] for f in D)} |")
L.append('\n## Detalle de cada desacuerdo\n| Partido (fd) | Fixture API-Football | Liga | Casa | Horas antes | AD más probable | Mercado más probable | Salió |\n|---|---|---|---|---|---|---|---|')
nm = lambda i: C.get(str(i), {}).get('s') or C.get(str(i), {}).get('n') or str(i)
X = '1X2'
for f in sorted(dis, key=lambda f: by[f['id']]['f']):
    p = by[f['id']]; L.append(f"| {f['id']} {nm(p['l'])}-{nm(p['v'])} | {f['af']} | {f['c']} | {f['casa']} | {f['h']} | {X[top(f['ad'])]} ({100 * max(f['ad']):.0f} %) | {X[top(f['mk'])]} ({100 * max(f['mk']):.0f} %) | {X[f['k']]} |")
L.append('\nMuestra chica: los intervalos son anchos. No es una validación independiente ni dice nada del futuro.')
out = sys.argv[1] if len(sys.argv) > 1 else None
txt = '\n'.join(L)
if out: open(out, 'w').write(txt + '\n')
print('\n'.join(L[:12]))
