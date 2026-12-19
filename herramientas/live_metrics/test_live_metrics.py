"""python3 -I -m unittest herramientas.live_metrics.test_live_metrics  (desde la raíz del repo). Datos sintéticos."""
import unittest

from herramientas.live_metrics import adaptador_sportmonks as sm
from herramientas.live_metrics.adaptador_apifootball import desde_hist
from herramientas.live_metrics.contrato import normalizar

BASE = dict(fuente="sintetico", fixture="F1", participantes={"A", "B"}, metrica="m", unidad="u", recibido="t0")


def r(sid, **k):
    d = {"source_id": sid, "fixture_id": "F1", "participant_id": "A", "period": "1H", "minute": 10, "value": 3}
    d.update(k)
    return d


class Contrato(unittest.TestCase):
    def test_nulo_no_es_cero(self):
        p, x = normalizar([r("1", value=None)], **BASE)
        self.assertEqual(p, []); self.assertEqual(x, [("1", "nulo")])

    def test_cero_valido(self):
        p, _ = normalizar([r("1", value=0)], **BASE)
        self.assertEqual(p[0].metric_value, 0.0)

    def test_45_mas_2_distinto_de_47(self):
        p, _ = normalizar([r("1", minute=45, added_minute=2), r("2", period="2H", minute=47)], **BASE)
        self.assertEqual(len({q.clave() for q in p}), 2)
        self.assertEqual([q.period for q in p], ["1H", "2H"])

    def test_conflicto_no_se_sobrescribe(self):
        p, x = normalizar([r("1"), r("1", value=4), r("1")], **BASE)
        self.assertEqual(p, []); self.assertIn(("1", "revision_en_conflicto"), x); self.assertIn(("1", "conflicto_sin_resolver"), x)

    def test_duplicado_identico(self):
        p, x = normalizar([r("1"), r("1")], **BASE)
        self.assertEqual(len(p), 1); self.assertEqual(x, [])

    def test_mapeo_y_periodo(self):
        _, x = normalizar([r("1", fixture_id="F2"), r("2", participant_id="Z"), r("3", period=None), r("4", minute=-1)], **BASE)
        self.assertEqual([m for _, m in x], ["mapeo_sin_verificar", "mapeo_sin_verificar", "tiempo_sin_verificar", "tiempo_sin_verificar"])

    def test_negativo_e_infinito(self):
        _, x = normalizar([r("1", value=-1), r("2", value=float("inf")), r("3", value="5")], **BASE)
        self.assertEqual({m for _, m in x}, {"valor_invalido"})


class ApiFootball(unittest.TestCase):
    def test_fotos_acumuladas_sin_periodo(self):
        st = lambda a, b: [{"team": {"id": 10}, "statistics": [{"type": "Total Shots", "value": a}]},
                           {"team": {"id": 20}, "statistics": [{"type": "Total Shots", "value": b}]}]
        filas = [{"minuto": 5, "t": "x1", "stats": st(1, 0)}, {"minuto": 6, "t": "x2", "stats": st(2, None)}]
        p, x, cob = desde_hist(filas, fixture="99", equipos=("10", "20"))
        self.assertEqual(len(p), 3); self.assertEqual(x[0][1], "nulo")
        self.assertTrue(all(q.unit == "acumulado" and q.quality == "periodo_no_informado" for q in p))
        self.assertEqual(cob["ultimo_minuto"], 6)

    def test_formato_compacto_de_vivo_apif(self):
        filas = [{"minuto": 19, "t": "x", "stats": [["Total Shots", 5, 1], ["expected_goals", "0.47", None]]}]
        p, x, _ = desde_hist(filas, fixture="9", equipos=("L", "V"))
        self.assertEqual([(q.participant_id, q.metric_value) for q in p], [("L", 5.0), ("V", 1.0)])
        _, x2, _ = desde_hist(filas, fixture="9", equipos=("L", "V"), metrica="expected_goals")
        self.assertEqual(x2[0][1], "nulo")


class Sportmonks(unittest.TestCase):
    def test_apagado_por_defecto(self):
        with self.assertRaises(RuntimeError):
            sm.desde_payload({}, fixture="1", equipos=("a", "b"), recibido="t")

    def test_payload_sintetico(self):
        sm.HABILITADO = True
        try:
            pl = {"data": {"pressure": [{"id": 1, "fixture_id": 7, "participant_id": 3, "period": "1H", "minute": 1, "pressure": 0},
                                        {"id": 2, "fixture_id": 7, "participant_id": 4, "period": "1H", "minute": 1, "pressure": 12.5}]}}
            p, x, _ = sm.desde_payload(pl, fixture="7", equipos=("3", "4"), recibido="t")
            self.assertEqual([q.metric_value for q in p], [0.0, 12.5]); self.assertEqual(p[0].unit, "indice_proveedor"); self.assertEqual(x, [])
        finally:
            sm.HABILITADO = False


if __name__ == "__main__":
    unittest.main()
