"""Contrato neutral de métricas en vivo de AD (orden ZIP Maestro V3, 19-dic-2026).

Basado en el laboratorio 02_LAB_TECNICO de la orden, adaptado a nuestro stack:
- MetricPoint guarda el valor nativo del proveedor, con su unidad y su fuente. No se inventa escala.
- Nunca se convierte un nulo en cero, ni se deduce el período o el tiempo añadido.
- Un mismo id de origen con dos versiones distintas se marca como conflicto y se saca de la serie.
- Las claves incluyen fuente, métrica, período y minuto: "45+2" del 1T no choca con el 47 del 2T.
"""
from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from math import isfinite
from typing import Any

PERIODOS = ("1H", "2H", "ET1", "ET2")
RANGO = {p: i for i, p in enumerate(PERIODOS)}


@dataclass(frozen=True)
class MetricPoint:
    source: str
    source_id: str
    fixture_id: str
    participant_id: str
    period: str | None
    minute: int
    added_minute: int | None
    metric_key: str
    metric_value: float
    unit: str
    received_at: str
    quality: str = "ok"

    def clave(self) -> tuple:
        return (self.source, self.fixture_id, self.participant_id, self.metric_key, self.period, self.minute, self.added_minute)


def normalizar(registros: list[dict[str, Any]], *, fuente: str, fixture: str, participantes: set[str],
               metrica: str, unidad: str, recibido: str, exigir_periodo: bool = True):
    """Valida registros ya traducidos por un adaptador. Devuelve (puntos ordenados, problemas).

    Cada registro: source_id, fixture_id, participant_id, period, minute, added_minute (opcional), value.
    Si exigir_periodo es False, los puntos sin período se aceptan con quality='periodo_no_informado'
    y no se mezclan con los que sí lo tienen.
    """
    puntos: dict[str, MetricPoint] = {}
    conflictos: set[str] = set()
    problemas: list[tuple[str, str]] = []
    for r in registros:
        if not isinstance(r, Mapping):
            problemas.append(("", "registro_invalido")); continue
        sid = r.get("source_id")
        if not isinstance(sid, str) or not sid:
            problemas.append(("", "id_origen_invalido")); continue
        part = r.get("participant_id")
        if r.get("fixture_id") != fixture or not isinstance(part, str) or part not in participantes:
            problemas.append((sid, "mapeo_sin_verificar")); continue
        per, minuto, extra = r.get("period"), r.get("minute"), r.get("added_minute")
        calidad = "ok"
        if per is None and not exigir_periodo:
            calidad = "periodo_no_informado"
        elif per not in PERIODOS:
            problemas.append((sid, "tiempo_sin_verificar")); continue
        if type(minuto) is not int or minuto < 0 or (extra is not None and (type(extra) is not int or extra < 0)):
            problemas.append((sid, "tiempo_sin_verificar")); continue
        v = r.get("value")
        if v is None:
            problemas.append((sid, "nulo")); continue  # un hueco nunca es cero
        if type(v) not in (int, float) or not isfinite(v) or v < 0:
            problemas.append((sid, "valor_invalido")); continue
        p = MetricPoint(fuente, sid, fixture, part, per, minuto, extra, metrica, float(v), unidad, recibido, calidad)
        if sid in conflictos:
            problemas.append((sid, "conflicto_sin_resolver")); continue
        if sid in puntos and puntos[sid] != p:
            puntos.pop(sid); conflictos.add(sid)
            problemas.append((sid, "revision_en_conflicto")); continue
        puntos.setdefault(sid, p)
    orden = sorted(puntos.values(), key=lambda p: (p.quality != "ok", RANGO.get(p.period, 9), p.minute, p.added_minute or 0, p.participant_id, p.source_id))
    return orden, problemas


def cobertura(puntos: list[MetricPoint], problemas: list[tuple[str, str]]) -> dict[str, Any]:
    """MetricCoverage resumida para el panel de salud (V3-06)."""
    return {
        "puntos": len(puntos),
        "rechazados": len(problemas),
        "motivos": sorted({m for _, m in problemas}),
        "ultimo_minuto": max((p.minute for p in puntos), default=None),
    }
