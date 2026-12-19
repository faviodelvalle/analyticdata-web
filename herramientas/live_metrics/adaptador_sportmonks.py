"""Adaptador Sportmonks Pressure Index: APAGADO hasta que FAVIO autorice una prueba o un contrato.

No hace ninguna consulta. Solo traduce un payload ya recibido (GET /v3/football/fixtures/{id}?include=pressure,
token únicamente en el servidor) al contrato neutral. Los nombres reales de los campos se confirman contra la
respuesta real antes de usarlo; acá se usan los de la documentación pública (id, fixture_id, participant_id,
minute, pressure). El valor se guarda tal cual: es un índice relativo del proveedor, no un porcentaje ni una
probabilidad de gol, y no entra al modelo 40/60.
"""
from __future__ import annotations

from typing import Any

from .contrato import cobertura, normalizar

HABILITADO = False  # cambiar solo con OK escrito de FAVIO


def desde_payload(payload: dict[str, Any], *, fixture: str, equipos: tuple[str, str], recibido: str):
    if not HABILITADO:
        raise RuntimeError("Sportmonks está deshabilitado hasta la autorización de FAVIO")
    filas = ((payload or {}).get("data") or {}).get("pressure") or []
    regs = [{"source_id": str(r.get("id")), "fixture_id": str(r.get("fixture_id")), "participant_id": str(r.get("participant_id")),
             "period": r.get("period"), "minute": r.get("minute"), "added_minute": r.get("added_minute"), "value": r.get("pressure")}
            for r in filas if isinstance(r, dict)]
    pts, prob = normalizar(regs, fuente="sportmonks", fixture=fixture, participantes=set(equipos),
                           metrica="pressure_index", unidad="indice_proveedor", recibido=recibido)
    return pts, prob, cobertura(pts, prob)
