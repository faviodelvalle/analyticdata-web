"""Parte data/banderas.json (2,2 MB, se bajaba entero en cada primera visita) en una lista liviana + un archivo por bandera pesada.
Uso: python3 -I herramientas/banderas_livianas.py   (solo hace falta si cambia banderas.json)"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent / "data"
d = json.loads((R / "banderas.json").read_text(encoding="utf-8"))
(R / "banderas").mkdir(exist_ok=True)
chicas = {c: s for c, s in d["svg"].items() if len(s) <= 1500}
for c, s in d["svg"].items():
    if c in chicas: continue
    if "xmlns=" not in s[:s.index(">")]: s = s.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"', 1)
    if "xlink:" in s and "xmlns:xlink" not in s: s = s.replace("<svg", '<svg xmlns:xlink="http://www.w3.org/1999/xlink"', 1)
    (R / "banderas" / f"{c}.svg").write_text(s, encoding="utf-8")
(R / "banderas_lista.json").write_text(json.dumps({"licencia": d["licencia"], "paises": d["paises"], "svg": chicas, "sueltas": sorted(set(d["svg"]) - set(chicas))}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(chicas), "en la lista,", len(d["svg"]) - len(chicas), "sueltas")
