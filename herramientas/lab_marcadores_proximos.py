"""AD Exact Score Lab — marcador más probable y top 3 de los próximos partidos (privado, solo admin).

Prioridad de FAVIO (21-dic): ver por partido el resultado exacto según AnalyticData.
Usa el mejor modelo validado del laboratorio:
  X7 (BXD) = 0,6 · Dixon-Coles (goles del v2 mezclados con xG pasado, w = 0,2) + 0,4 · Elo + Poisson (D)
  Si falta el xG o el Elo del partido, cae a B (Dixon-Coles del v2) y lo dice en `modelo`.
No es una recomendación de apuesta. El acierto medido fuera de muestra va en `acierto_medido`.

Salida: AD_LAB_DIR/proximos.json (lo suma `lab_marcadores.py panel` al paquete del panel #admin-lab).
Uso: AD_PART=/tmp/partidos_main.json python3 herramientas/lab_marcadores_proximos.py [dias=8]
"""
import json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lab_marcadores as L
import lab_marcadores_experimentos as E

W_XG, PESO_D = 0.2, 0.4      # los mismos de EXP-ES-003 (elegidos en S1 y S2, nunca en T)


def acierto_medido():
    """acierto real en el backtest T (2.303 partidos desde marzo de 2026), del archivo del laboratorio, no inventado"""
    fn = os.path.join(L.OUT, 'backtest_ultimo.json')
    if not os.path.exists(fn):
        return None
    bt = json.load(open(fn, encoding='utf-8'))
    b = next((t for t in bt.get('tabla', []) if t['k'] == 'B'), None)
    ex_fn = os.path.join(L.OUT, 'experimentos_ultimo.json')
    x7 = None
    if os.path.exists(ex_fn):
        x7 = (json.load(open(ex_fn, encoding='utf-8')).get('candidatos') or {}).get('X7')
    return dict(n=b['n'], top1=b['top1'], top3=b['top3'], top5=b['top5'], siempre_1_1=0.117,
                nota='Acierto del modelo B fuera de muestra. X7 tiene mejor log loss (%s) y casi el mismo acierto del top 1.'
                     % (x7['T']['dif'] if x7 else 's/d')) if b else None


def main():
    dias = float(sys.argv[1]) if len(sys.argv) > 1 else 8
    M, fuentes, lab, fin = L.preparar()
    ahora = time.time(); rho = lab.par['rho']
    fut = sorted((p for p in M if not p['fin'] and ahora - 2 * 3600 <= p['t'] <= ahora + dias * 86400), key=lambda p: p['t'])
    xg = E.xg_proximos(M, fut)
    f = lambda a, c: math.exp((1 - W_XG) * math.log(max(a, .05)) + W_XG * math.log(max(c, .05)))
    filas = []
    for p in fut:
        b = L.lam_B(p); V = p['V']; x = xg.get(p['id']); Md = lab.mat(p, 'D')
        if b and x and V['mh'] is not None and Md is not None:
            mu = (V['mh'] + V['ma']) / 2
            lxh = V['mh'] * (x[0] / mu) * (x[3] / mu); lxa = V['ma'] * (x[2] / mu) * (x[1] / mu)
            Mx, mod = (1 - PESO_D) * L.m_dc(f(b[0], lxh), f(b[1], lxa), rho) + PESO_D * Md, 'X7'
        else:
            Mx, mod = lab.mat(p, 'B'), 'B'
        if Mx is None:
            filas.append(dict(match=p['id'], comp=p['c'], kickoff=p['f'], home=p['nl'], away=p['nv'], modelo=None, estado='sin_datos'))
            continue
        r = L.resumen_matriz(Mx); mat, resto = L.ppm_mat(Mx)
        filas.append(dict(match=p['id'], comp=p['c'], kickoff=p['f'], home=p['nl'], away=p['nv'], modelo=mod,
                          top3=[['%d-%d' % (a, c), round(q, 4)] for a, c, q in r['top'][:3]],
                          top5=[['%d-%d' % (a, c), round(q, 4)] for a, c, q in r['top']],
                          p1x2=[round(v, 4) for v in r['p1x2']], over25=round(r['o25'], 4), btts=round(r['btts'], 4),
                          goles_esperados=[round(r['lh'], 2), round(r['la'], 2)], production_1x2=p['m'].get('e'),
                          matrix_ppm=[row[:7] for row in mat[:7]], rest_ppm=resto))
    out = dict(lab=L.VERSION, generado=L.NOW(), dias=dias, modelo_principal='X7 (BXD) con respaldo B',
               aviso='LABORATORIO PRIVADO — marcador exacto experimental, no es recomendación de apuesta',
               acierto_medido=acierto_medido(), n=len(filas), con_x7=sum(1 for x in filas if x.get('modelo') == 'X7'), partidos=filas)
    os.makedirs(L.OUT, exist_ok=True)
    json.dump(out, open(os.path.join(L.OUT, 'proximos.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('proximos', out['n'], 'con X7', out['con_x7'])
    for x in filas[:60]:
        print(x['kickoff'][:16], x['comp'], x['home'], '-', x['away'], x.get('modelo'), x.get('top3'))


if __name__ == '__main__':
    main()
