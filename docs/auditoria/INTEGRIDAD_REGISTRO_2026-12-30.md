# Integridad del registro público: antes y después (Orden V17, tarea 1)

30-dic-2026. Revisión interna, no es una auditoría independiente.

## Qué pasó
- El 30-dic a las 19:43 UTC, `herramientas/ledger.py construir` tomó como terminado cualquier partido con goles cargados.
- Cinco partidos de Premier que empezaron a las 19:30 UTC estaban en juego (IN_PLAY en football-data.org). Igual entraron al universo como "evaluados", con el marcador parcial:
  - fd:560712 Fulham–Arsenal, 0-0
  - fd:560713, 0-0
  - fd:560715, 0-0
  - fd:560717 Manchester United–Sunderland, 1-0
  - fd:560721, 0-0
- Son los dos casos que vio la auditoría V17. En la pantalla en vivo (API-Football) Fulham–Arsenal iba 1-2 al descanso, mientras que el registro tenía la foto de football-data.org de unos minutos antes. No fue un problema de identificadores: el emparejamiento de los 284 partidos con API-Football da el mismo partido.

## Corrección
- Commit `2eb3de294` en main, 30-dic 20:30 UTC aprox.
- El universo ahora exige `st == 'FINISHED'`, la misma regla que ya usaban `registro_predicciones.py`, `calibracion_espejo.py`, `distribuciones.py` y la web (`registro.js`, `informe.js`, `app.js`).
- Los adjudicados (AWARDED), aplazados, suspendidos, el entretiempo y los partidos en juego no entran.
- El universo y el resumen son archivos derivados: se regeneran en cada corrida.
- Los pronósticos sellados (`pronosticos.jsonl`) y los lotes no se tocaron: `ledger.py verificar` da 0 antes y después.

| | Antes (6ed3fa11f) | Después |
|---|---|---|
| Partidos evaluados | 284 | 279 |
| Brier, última versión antes del inicio | 0,6252 | 0,6221 |
| Log loss | 1,0384 | 1,0344 |
| Acierto del más probable | 43,7 % | 44,1 % |
| Evaluados con versión de 24 h o más | 250 | 245 |
| Brier de esa versión | 0,6221 | 0,6183 |
| sha256 de universo.json (primeros 16) | 003a22a951eba584 | 1d71b1c3cbfa5030 |
| sha256 de resumen.json (primeros 16) | 6d354b284b5e55f7 | fc99e327cb9aba3d |

Cada número tiene su propio conjunto y se muestra por separado:
- **Validación histórica reconstruida:** 4.684 partidos, Brier 0,5977 (`calibracion_espejo.json`). Es un backtest y no se mezcla con lo publicado.
- **Producción, última versión sellada:** 279 partidos.
- **Producción, versión de 24 h o más:** 245 partidos.

## Comprobación cruzada de los 279 (herramientas/auditar_registro.py)
- **Estado final en football-data.org:** 279 de 279 con FINISHED. Sin ids repetidos y sin partidos que falten en la base.
- **Sellado:** las 279 versiones evaluadas tienen su hash entre los pronósticos sellados y se sellaron antes del inicio.
- **Contra API-Football:** se emparejan los 279, con 0 marcadores distintos, 0 resultados distintos y 0 estados no terminales.
  - Fuentes: `crudo/apifootball/historia/partidos.json` y las fotos diarias `fixtures__date-*.json`.
  - El emparejamiento usa la hora de inicio (±3 h) y los nombres. Hay alias para Wolves, Rennes y AZ.
- **El mismo control sobre la versión anterior** marca justo los 5 partidos en juego.

## Pruebas nuevas
- `pruebas/ledger_solo_terminados.py`: falla si una fila del universo no figura FINISHED.
- `pruebas/ledger_transiciones.py`: se reconstruye en una copia temporal con 6 partidos cambiados de estado. Son IN_PLAY, PAUSED y SUSPENDED con goles parciales, TIMED con goles, POSTPONED y AWARDED.
  - Ninguno de los 6 queda evaluado y los demás no cambian.
  - Se mantiene el mismo sha256 de los pronósticos y verificar da 0.
  - Comprueba también el UTC: la hora de sellado tiene que ser anterior a la de inicio, comparadas en tiempo real.
  - Resultado: 12 de 12 OK.

## Reglas que quedan (para aprobar)
1. Un partido cuenta solo con estado final FINISHED en la fuente del registro (football-data.org).
2. En liga cuenta el resultado de los 90 minutos. Si alguna vez hubiera alargue o penales, se toma el de 90 minutos.
3. Los adjudicados, aplazados, suspendidos y anulados quedan fuera del cálculo.
4. Si API-Football muestra otro marcador final, el partido queda en cuarentena: se lista y no se corrige solo. Hoy hay 0.
5. Los pronósticos sellados nunca se modifican. Cada corrección del universo se documenta con el antes, el después y los hashes, como en este informe.
