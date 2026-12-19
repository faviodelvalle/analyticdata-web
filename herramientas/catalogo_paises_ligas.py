"""Catálogo de países (con bandera) y de ligas en curso de API-Football · ZIP Maestro V2 Global, UI02 y UI23 (19-dic-2026).

Gasta 2 consultas (/countries y /leagues?current=true). Correrlo una vez por semana alcanza.
Salida:
  data/paises.json  -> {"England": {"c": "GB-ENG", "f": "https://media.api-sports.io/flags/gb-eng.svg"}, ...}
  data/ligas_catalogo.json -> {"39": ["Premier League", "England", "League"], ...}  (nombre, país, tipo)
Las banderas y logos se usan con la URL que devuelve el proveedor (no se arman rutas a mano).
El nombre en castellano del país lo pone la web con Intl.DisplayNames a partir del código, así sirve para cualquier idioma.

Uso: API_FOOTBALL_KEY=... python3 -I herramientas/catalogo_paises_ligas.py
"""
import json
import os
import pathlib
import urllib.request

BASE = "https://v3.football.api-sports.io"
RAIZ = pathlib.Path(__file__).resolve().parent.parent


def api(ruta):
    req = urllib.request.Request(BASE + ruta, headers={"x-apisports-key": os.environ["API_FOOTBALL_KEY"]})
    with urllib.request.urlopen(req, timeout=60) as r:
        d = json.load(r)
    if d.get("errors"):
        raise SystemExit(f"API-Football: {d['errors']}")
    return d["response"]


def main():
    paises = {}
    for p in api("/countries"):
        if p.get("name"):
            paises[p["name"]] = {"c": p.get("code"), "f": p.get("flag")}
    ligas = {}
    for x in api("/leagues?current=true"):
        lg, pa = x["league"], x["country"]
        ligas[str(lg["id"])] = [lg["name"], pa.get("name"), lg.get("type")]
        if pa.get("name") and pa["name"] not in paises:
            paises[pa["name"]] = {"c": pa.get("code"), "f": pa.get("flag")}
    meta = {"fuente": "API-Football v3 (/countries, /leagues?current=true)", "consultas": 2}
    (RAIZ / "data/paises.json").write_text(json.dumps({"meta": meta, "paises": paises}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (RAIZ / "data/ligas_catalogo.json").write_text(json.dumps({"meta": meta, "ligas": ligas}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(paises)} países, {len(ligas)} ligas en curso")


if __name__ == "__main__":
    main()
