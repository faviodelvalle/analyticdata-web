# AD Team Intelligence — informe de la orden de 16 puntos (8-dic-2026)

Orden completa: `docs/ordenes/ORDEN_TEAM_INTELLIGENCE_2026-12-08.md` (carpeta del proyecto). Prueba: `node pruebas/team_intelligence_aceptacion.js` → **30/30 controles OK**.

## Qué existía, qué estaba apagado y qué se perdió
| Función | Estado encontrado | Qué se hizo |
|---|---|---|
| Página de equipo `#equipo-<id>` (app.js, `fichaEquipo`) | Existía. Solo goles y resultados de football-data.org; filtros 5/10/30/365 días y local/visitante. | Se mantiene intacta en `#equipoClasico-<id>` y con enlace desde la pestaña Estadísticas. `#equipo-<id>` abre ahora el perfil nuevo. |
| Córners, remates, faltas y tarjetas por equipo | **Apagado.** Venían de Football-Data.co.uk, que el DataBank marcó ROJO el 4-dic (`AD_USAR_COUK_NO_COMERCIAL`). Desde entonces 0 de 10.419 partidos tenían `s`, y la ficha decía "Sin estadísticas". | Recuperado con API-Football Pro (registros propios por partido). |
| Acceso al equipo desde el partido | **No existía** en la ficha nueva (ficha-partido.js) ni en centro.js. Solo había enlaces desde tablas de liga, Equipos y Buscar. | Barra "Perfil histórico de cada equipo" en cada partido, con Barcelona, rival y "Comparar los dos". Escudo y nombre de la cabecera también llevan al perfil. "Volver al partido" en el perfil. |
| Filtro por competición en el equipo | No existía. | Agregado. |
| Tendencias tipo "7 de 8" | No existían. | AD Trends Intelligence dentro del perfil. |
| River, Boca y equipos argentinos | Sin perfil (Argentina no está en football-data.org). | Con perfil por API-Football (`#equipo-af-435`, `#equipo-af-451`), en Equipos y en Buscar. |

## Qué se incorporó
- **14 pestañas**: Resumen, Forma reciente, Estadísticas, Historial, Competiciones, Goles, Córners, Remates, Tarjetas, Situaciones, Tendencias, Jugadores (con foto), Comparador y Probabilidades.
- **Filtros combinables**: últimos 5/10/15/20/30/50/100 o todos; 7/30/90/180/365 días, temporada actual, anterior, rango de fechas; todas las oficiales, con amistosos, liga, Champions, Europa League, copas, supercopas, internacionales, amistosos aparte y cada competición; todos/local/visitante/neutral (neutral estimado: finales a partido único o fuera del estadio habitual); partido completo, 1.er tiempo, 2.º tiempo y tramos de 15'. "✕ Borrar filtros", resumen de "Datos en uso" y filtros plegables en celular.
- **Tendencias**: busca la ventana de 5 a 20 partidos más sólida (límite inferior de Wilson al 95 %), exige 75 % y 15 puntos sobre la frecuencia general de todos los equipos (así no aparecen obviedades). Cada tarjeta: equipo, indicador, competición, condición, ✓/✗ por partido, cumple, no cumple, %, racha actual, incertidumbre, frecuencia general, cobertura, período, fecha de actualización, ventanas 5/10/20/50/100 y la lista de partidos.
- **Competiciones**: tabla LaLiga / Champions / … / Todas las oficiales; "Todas" se calcula con los partidos, no promediando promedios.
- **Comparador**: lado a lado con la misma muestra, condición de cada equipo (local contra visitante por defecto), enfrentamientos directos como muestra aparte, tendencias coincidentes y contradictorias.
- **Probabilidades**: las 6 capas separadas, modelo AD del próximo partido, acierto del modelo en partidos del equipo (Brier y aciertos desde el 01/07/2025) y frecuencia conjunta real frente a multiplicar frecuencias sueltas.
- **API para el motor**: `ADX.teamIntel` (cargar, partidos con filtros, indicador, frecuenciaConjunta, tendencias, wilson).

## Datos y consultas
- Script: `build/api_football_historia.py` (carpeta del proyecto). Calendario por liga y temporada + lotes de 20 partidos con `/fixtures?ids=` (trae estadísticas y eventos juntos). Cada partido se pide una sola vez (clave = id de API-Football). Errores y reintentos en `crudo/apifootball/historia/_corridas.jsonl`.
- Temporada 2026/27 (y 2026 en Argentina y Brasil): **200 consultas**, 3.268 partidos, 2.672 con estadísticas, 303 equipos con perfil, 123 unidos a la base. Jugadores con foto: sale de las mismas respuestas, sin consultas extra.
- Temporada anterior: estimado **≈225 consultas**, una sola vez. Actualización diaria: ~30 consultas (calendarios cada 12 h + partidos nuevos).
- El perfil no consulta la API: lee `data/equipos/<id>.json` (≈15–40 KB por equipo).

## Limitaciones (sin cobertura, se muestra así en la web)
- Córners, remates, faltas, posesión y pases solo del partido completo: la fuente no los da por tiempo en el pedido por lotes.
- Producción de remates mientras pierde y rendimiento minuto a minuto después de una expulsión: no hay remates por minuto.
- Faltas recibidas = faltas cometidas por el rival.
- Copa del Rey y otras copas aparecen cuando se juegan en la temporada cargada.
- Cancha neutral es una estimación.
- Licencia de API-Football en GRIS (prototipo), anotada en el registro único.
