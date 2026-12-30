# Cambios de AD Analytics

- 2026-12-21 19:50 UTC · Pruebas: `pruebas/ficha_partido_aceptacion.js` ya no se corta en el paso 7 (iPhone) cuando el partido del 8-dic no figura en Inicio; entra por enlace y sigue. Quedan 7 controles que dependen de los datos de API-Football de ese día (cuotas, bajas, jugadores), que ya rotaron: hace falta pasar la prueba a un partido vigente. Sin cambios en la web.
## 2026-12-30 · Registro público: solo partidos terminados
- herramientas/ledger.py evaluaba cualquier partido con goles cargados: 5 de Premier en juego (19:30Z) entraban con el marcador parcial en #prueba (284 evaluados, Brier 0,6252). Ahora exige st FINISHED, como registro_predicciones.py y calibracion_espejo.py. Universo regenerado: 279 evaluados, Brier 0,6221. Los pronósticos sellados no cambian (verificar OK). Prueba: pruebas/ledger_solo_terminados.py.

