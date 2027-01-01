# Cambios de AD Analytics

- 2026-12-21 19:50 UTC · Pruebas: `pruebas/ficha_partido_aceptacion.js` ya no se corta en el paso 7 (iPhone) cuando el partido del 8-dic no figura en Inicio; entra por enlace y sigue. Quedan 7 controles que dependen de los datos de API-Football de ese día (cuotas, bajas, jugadores), que ya rotaron: hace falta pasar la prueba a un partido vigente. Sin cambios en la web.

## 2027-01-01 · Arreglos chicos de la auditoría P1 (sin publicar, esperan OK de FAVIO)
- Informe del partido: las llamadas F1, F2… bajan a su fuente dentro del mismo informe y la marcan; antes mandaban a Inicio.
- #hoy: singular correcto («1 partido de 1 liga principal…»), antes decía «1 ligas».
- #mercados: las cuotas de The Odds API (última captura 4-dic) muestran «sin actualizar desde esa fecha» en vez de «se actualiza una vez por día», y la nota del modelo dice v2 en vez de 40/60. No se borró nada.
- Prueba: informe, #hoy y #mercados en 320/390/768/1366/2560 px, es y en: 30/30 sin errores de consola ni desborde.

## 2026-12-30 · Análisis IA con AnalyticData (privado, solo admin)
- Nueva página #analisisia, visible solo con la cuenta admin: subir la captura de una boleta, ver el % de que se cumpla con el motor de Mi análisis y llevar lo ganado, lo perdido, el neto y lo que está en juego (Mi banca).
- Boleta larga en dos capturas: se suben juntas o se suma la segunda después; el mismo partido y la misma selección repetidos en el corte cuentan una sola vez (boleta-ia.js v3).
- Las capturas se leen en el dispositivo con el lector gratis y no se guardan ni se publican. Prueba: pruebas/analisis_ia_aceptacion.js (42/42, con lector real).

## 2026-12-30 · Registro público: solo partidos terminados
- herramientas/ledger.py evaluaba cualquier partido con goles cargados: 5 de Premier en juego (19:30Z) entraban con el marcador parcial en #prueba (284 evaluados, Brier 0,6252). Ahora exige st FINISHED, como registro_predicciones.py y calibracion_espejo.py. Universo regenerado: 279 evaluados, Brier 0,6221. Los pronósticos sellados no cambian (verificar OK). Prueba: pruebas/ledger_solo_terminados.py.

