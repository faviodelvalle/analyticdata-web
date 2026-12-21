#!/usr/bin/env python3
"""Cruza las matrices del laboratorio (herramientas/lab_marcadores.py) con el código de referencia de la investigación V14
(pruebas/referencia_v14/scorelab_reference.py, datos FICTICIOS λ = 1,5 y μ = 0,9). Uso: python3 -I pruebas/lab_marcadores_referencia_v14.py
Sale con código 1 si alguna comparación falla."""
import os, sys
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(RAIZ, 'herramientas')); sys.path.insert(0, os.path.join(RAIZ, 'pruebas', 'referencia_v14'))
import numpy as np  # noqa: E402
import lab_marcadores as L  # noqa: E402
import scorelab_reference as R  # noqa: E402

fallas = []
def ok(n, c, info=''):
    print(('OK    ' if c else 'FALLA ') + n + (' · ' + info if info else '')); c or fallas.append(n)

l, m = 1.5, .9
R.run_tests()                                            # las pruebas propias de la referencia
ref = lambda f: np.array([[f(i, j) for j in range(L.G)] for i in range(L.G)])
Mp = L.m_pois(l, m); ok('V1 Poisson independiente igual a la referencia (11 × 11)', np.abs(Mp - ref(lambda x, y: R.independent(x, y, l, m))).max() < 1e-12)
ok('V2 masa fuera de 0–10 igual a la referencia', abs((1 - Mp.sum()) - 5.552069819e-7) < 1e-12, '%.3e' % (1 - Mp.sum()))
for rho in (-.1, .04):
    ok('V3 Dixon-Coles igual a la referencia con rho %+.2f' % rho, np.abs(L.m_dc(l, m, rho) - ref(lambda x, y: R.dc(x, y, l, m, rho))).max() < 1e-12)
ok('V4 con rho −0,1 el marcador más probable pasa de 1-0 a 1-1 (ejemplo de la V14)', L.resumen_matriz(L.m_dc(l, m, -.1))['top'][0][:2] == (1, 1) and L.resumen_matriz(Mp)['top'][0][:2] == (1, 0))
ok('V5 Poisson bivariado igual a la referencia (λ3 = 0,2)', np.abs(L.m_bp(l, m, .2) - ref(lambda x, y: R.bivariate(x, y, l - .2, m - .2, .2))).max() < 1e-12)
ok('V6 binomial negativa igual a la referencia (r = 3)', np.abs(L.pmf_nb(l, 3.0) - np.array([R.nb2(k, l, 3.0) for k in range(L.G)])).max() < 1e-12)
s = L.resumen_matriz(Mp); rs = R.summary(R.table(lambda x, y: R.independent(x, y, l, m))[0])
ok('V7 1X2, más de 2,5 y ambos marcan iguales a la referencia', all(abs(a - b) < 1e-6 for a, b in zip(s['p1x2'], (rs['l'], rs['e'], rs['v']))) and abs(s['o25'] - rs['over']) < 1e-6 and abs(s['btts'] - rs['btts']) < 1e-6)
ok('V8 top 5 en el mismo orden que la referencia', [t[:2] for t in s['top']] == [k for k, _ in rs['top']])
mat, resto = L.ppm_mat(Mp); ok('V9 la matriz guardada suma exactamente 1.000.000 con la cola', sum(map(sum, mat)) + resto == 1_000_000)
ok('V10 rho fuera de dominio: el laboratorio vuelve a rho 0 (la referencia lo rechaza)', np.allclose(L.m_dc(l, m, 1.0), Mp))
print('%d de %d OK' % (10 + 1 - len(fallas), 11)); sys.exit(1 if fallas else 0)
