"""El universo del AD Proof Ledger solo evalúa partidos TERMINADOS (aviso del 30-dic-2026: 5 partidos de Premier en juego
figuraban como evaluados con el marcador parcial). Cada fila del universo tiene que ser un partido con st FINISHED en data/partidos.json,
y un partido en juego no puede aparecer. Uso: python3 -I pruebas/ledger_solo_terminados.py"""
import json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P = json.load(open(os.path.join(R, 'data/partidos.json')))
P = P if isinstance(P, list) else P.get('partidos', P.get('p'))
st = {p['id']: p.get('st') for p in P}
U = json.load(open(os.path.join(R, 'data/ledger/universo.json')))['partidos']
mal = [u for u in U if st.get(int(u['fixture'][3:])) != 'FINISHED']
vivos = [p['id'] for p in P if p.get('st') in ('IN_PLAY', 'PAUSED') and p.get('gl') is not None]
print(f"universo {len(U)} partidos, {len(mal)} sin terminar; partidos en juego con goles en la base: {len(vivos)}")
for u in mal[:10]: print('  FALLA', u['fixture'], u['kickoff'], u.get('estado'), u.get('marcador'), st.get(int(u['fixture'][3:])))
sys.exit(1 if mal else 0)
