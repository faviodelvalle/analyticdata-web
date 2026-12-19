"""Adaptador API-Football (fuente actual, sigue funcionando igual).

Traduce las fotos de vivo_af_hist (id, minuto, stats, t) a MetricPoint. Las estadísticas de API-Football son
ACUMULADAS, no un índice de presión: la unidad queda 'acumulado'. vivo_af_hist no informa el período, así que
no se deduce: los puntos quedan con quality='periodo_no_informado'.
"""
from __future__ import annotations

from typing import Any

from .contrato import cobertura, normalizar

CLAVES = {
    "Shots on Goal": "remates_al_arco",
    "Total Shots": "remates",
    "Shots insidebox": "remates_en_area",
    "Corner Kicks": "corners",
    "expected_goals": "xg",
}


def _num(v: Any):
    if v is None:
        return None
    if isinstance(v, str):
        v = v.strip().rstrip("%")
        try:
            return float(v)
        except ValueError:
            return None
    return v if isinstance(v, (int, float)) else None


def desde_hist(filas: list[dict[str, Any]], *, fixture: str, equipos: tuple[str, str], metrica: str = "Total Shots"):
    """filas de vivo_af_hist. Acepta el formato compacto que guarda vivo-apif ([tipo, local, visitante], con
    equipos = (id_local, id_visitante)) y el crudo de la API ([{'team': {'id'}, 'statistics': [...]}])."""
    regs = []
    for f in filas:
        pares = []
        for lado in f.get("stats") or []:
            if isinstance(lado, list) and len(lado) == 3:
                if lado[0] == metrica:
                    pares += [(equipos[0], lado[1]), (equipos[1], lado[2])]
            elif isinstance(lado, dict):
                eq = str((lado.get("team") or {}).get("id"))
                pares.append((eq, next((s.get("value") for s in (lado.get("statistics") or []) if s.get("type") == metrica), None)))
        for eq, val in pares:
            regs.append({"source_id": f"{fixture}:{eq}:{f.get('minuto')}:{f.get('t')}", "fixture_id": fixture,
                         "participant_id": eq, "period": None, "minute": f.get("minuto"), "value": _num(val)})
    pts, prob = normalizar(regs, fuente="api-football", fixture=fixture, participantes=set(equipos),
                           metrica=CLAVES.get(metrica, metrica), unidad="acumulado", recibido="vivo_af_hist",
                           exigir_periodo=False)
    return pts, prob, cobertura(pts, prob)
