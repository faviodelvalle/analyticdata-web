"""Validación del Índice AD de Ataque contra el próximo gol (competir con la referencia L1, 19-dic-2026).

Pregunta: ¿el índice de los últimos 10 minutos anticipa qué equipo marca en los 10 minutos siguientes?
La referencia L1 nunca publicó cuánto acierta su curva de presión; nosotros lo medimos y lo publicamos.

Datos: fotos de estadísticas acumuladas de la tabla pública vivo_af_hist (Supabase) y goles de vivo_af.ev.
Solo lectura con la clave publicable (la misma que usa la web). No consulta API-Football.

Método (definición versionada, IA v0):
  IA = 3·Δal arco + 1,5·Δremates en el área no al arco + 1·Δotros remates + 1·Δcórners + 10·ΔxG + 0,02·(posesión−50) por minuto
  - Cada diferencia entre dos fotos se reparte en partes iguales entre los minutos del tramo.
  - Tramos de más de 10 minutos = hueco: no se reparten (no se inventa actividad).
  - Una diferencia negativa (corrección del proveedor) cuenta como 0.
  - Ventana: suma de los 10 minutos previos al minuto t, solo con fotos tomadas hasta t (sin mirar el futuro).
    Etiqueta: el equipo marca en (t, t+10].
Métrica: AUC (0,5 = azar) del índice contra solo remates totales y solo remates al arco, con n de casos.
Regla: el índice entra a la web como métrica descriptiva; solo se usa para anticipar si su AUC supera a la de
los remates solos con al menos 200 partidos con fotos por minuto.

V6 (19-dic, CH-030): se suma en SOMBRA la fórmula candidata v3 del paquete V6, que no reemplaza a la v0:
  A3 = 4·Δal arco + 1,5·Δ(remates − al arco) + 2·Δcórners; null si falta un dato o al arco > remates.
  Se compara con la misma ventana y etiqueta. Solo se adopta si gana con la regla de los 200 partidos.

Uso: python3 -I herramientas/validar_indice_ataque.py [salida.json]
"""
import json
import os
import sys
import urllib.request

URL = os.environ.get("SUPABASE_URL", "https://thgsxajlmpuppetlirfc.supabase.co")
CLAVE = "sb_publishable_rJR3AzRgdCeLnLTQqP9ejA_pwMK96Ha"  # publicable (pública en la web)
PESOS = {"al_arco": 3.0, "en_area": 1.5, "otros": 1.0, "corners": 1.0, "xg": 10.0}
VERSION = "IA v0 (19-dic-2026)"


def leer(tabla, select, extra=""):
    filas, desde = [], 0
    while True:
        req = urllib.request.Request(
            f"{URL}/rest/v1/{tabla}?select={select}{extra}",
            headers={"apikey": CLAVE, "Range": f"{desde}-{desde + 999}"},
        )
        with urllib.request.urlopen(req, timeout=60) as r:
            lote = json.load(r)
        filas += lote
        if len(lote) < 1000:
            return filas
        desde += 1000


def num(v):
    if v is None:
        return None
    if isinstance(v, str):
        v = v.replace("%", "").strip()
        try:
            return float(v)
        except ValueError:
            return None
    return float(v)


def foto(stats):
    d = {t: (num(a), num(b)) for t, a, b in stats}
    out = {}
    for i in (0, 1):
        g = lambda k: (d.get(k) or (None, None))[i]
        tot, arco, area = g("Total Shots"), g("Shots on Goal"), g("Shots insidebox")
        out[i] = {
            "tot": tot, "arco": arco, "area": area, "corners": g("Corner Kicks"),
            "xg": g("expected_goals"), "pos": g("Ball Possession"),
        }
    return out


def auc(pos, neg):
    if not pos or not neg:
        return None
    todos = sorted([(v, 1) for v in pos] + [(v, 0) for v in neg])
    # rango promedio con empates
    rangos, i = {}, 0
    while i < len(todos):
        j = i
        while j < len(todos) and todos[j][0] == todos[i][0]:
            j += 1
        for k in range(i, j):
            rangos[k] = (i + j + 1) / 2
        i = j
    suma = sum(rangos[k] for k, (_, y) in enumerate(todos) if y == 1)
    return (suma - len(pos) * (len(pos) + 1) / 2) / (len(pos) * len(neg))


def main():
    hist = leer("vivo_af_hist", "id,minuto,stats")
    ids = sorted({h["id"] for h in hist})
    partidos = {}
    for i in range(0, len(ids), 100):
        lote = ",".join(str(x) for x in ids[i:i + 100])
        for p in leer("vivo_af", "id,l,v,estado,ev", f"&id=in.({lote})"):
            partidos[p["id"]] = p
    casos = {"ia": ([], []), "tot": ([], []), "arco": ([], []), "v3": ([], [])}
    usados, por_min = 0, 0
    for pid in ids:
        p = partidos.get(pid)
        if not p or not p.get("ev"):
            continue
        fotos = sorted((h for h in hist if h["id"] == pid and h["stats"]), key=lambda h: h["minuto"])
        if len(fotos) < 4:
            continue
        goles = {0: [], 1: []}
        for e in p["ev"]:
            if e[3] == "Goal" and e[4] != "Missed Penalty" and e[0] is not None:
                lado = 0 if e[2] == p["l"] else 1 if e[2] == p["v"] else None
                if lado is not None:
                    goles[lado].append(e[0])
        # serie por minuto: [ia, tot, arco] por equipo
        serie = {0: {}, 1: {}}
        for a, b in zip(fotos, fotos[1:]):
            m0, m1 = a["minuto"], b["minuto"]
            if m1 <= m0 or m1 - m0 > 10:
                continue
            fa, fb = foto(a["stats"]), foto(b["stats"])
            for lado in (0, 1):
                x, y = fa[lado], fb[lado]
                d = lambda k: max(0.0, (y[k] or 0) - (x[k] or 0)) if y[k] is not None and x[k] is not None else 0.0
                arco, tot = d("arco"), d("tot")
                area_no_arco = max(0.0, d("area") - arco)
                otros = max(0.0, tot - arco - area_no_arco)
                pos = y["pos"] if y["pos"] is not None else 50.0
                ia = (PESOS["al_arco"] * arco + PESOS["en_area"] * area_no_arco + PESOS["otros"] * otros
                      + PESOS["corners"] * d("corners") + PESOS["xg"] * d("xg"))
                n = m1 - m0
                v3 = None
                if None not in (x["tot"], y["tot"], x["arco"], y["arco"], x["corners"], y["corners"]):
                    dt, da, dc = y["tot"] - x["tot"], y["arco"] - x["arco"], y["corners"] - x["corners"]
                    if min(dt, da, dc) >= 0 and da <= dt:
                        v3 = 4 * da + 1.5 * (dt - da) + 2 * dc
                for m in range(m0 + 1, m1 + 1):
                    serie[lado][m] = (ia / n + 0.02 * (pos - 50), tot / n, arco / n, m1, None if v3 is None else v3 / n)
            por_min += (m1 - m0 == 1)
        usados += 1
        for t in range(10, 81):
            for lado in (0, 1):
                # sin mirar el futuro: solo tramos cuya foto final ya existía en el minuto t
                ventana = [v if v and v[3] <= t else None for v in (serie[lado].get(m) for m in range(t - 9, t + 1))]
                if sum(v is not None for v in ventana) < 7:
                    continue
                s = [sum(v[k] for v in ventana if v) for k in range(3)]
                marca = any(t < g <= t + 10 for g in goles[lado])
                for k, nombre in enumerate(("ia", "tot", "arco")):
                    casos[nombre][0 if marca else 1].append(s[k])
                v3s = [v[4] for v in ventana if v and v[4] is not None]
                if len(v3s) >= 7:
                    casos["v3"][0 if marca else 1].append(sum(v3s))
    res = {
        "version": VERSION, "pesos": PESOS, "partidos_usados": usados,
        "tramos_de_1_minuto": por_min,
        "casos_con_gol": len(casos["ia"][0]), "casos_sin_gol": len(casos["ia"][1]),
        "auc": {k: (round(auc(*v), 3) if auc(*v) is not None else None) for k, v in casos.items()},
        "nota": "AUC 0,5 = azar. Con menos de 200 partidos con fotos por minuto el resultado es solo orientativo.",
    }
    print(json.dumps(res, ensure_ascii=False, indent=2))
    if len(sys.argv) > 1:
        with open(sys.argv[1], "w", encoding="utf-8") as f:
            json.dump(res, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
