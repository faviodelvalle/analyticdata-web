# Inventario de integración · Paquete maestro AD Analytic del 18-dic-2026

Estado: **proyecto en pausa**. Por eso este inventario solo documenta: no cambia código, no prende tareas y no contrata nada. Se armó a partir de una revisión del repositorio analyticdata-web (main, 18-dic) y del mapa de las órdenes 001–007. Antes de tocar nada, al retomar, se vuelve a auditar.

Regla del paquete: sumar, nunca quitar. Esta orden se agrega a la 001–007, la Universal Sports y la de Capital y Plan. No reemplaza ninguna.

Leyenda: **Hecho** = existe y tiene prueba. **Parcial** = existe una parte. **Falta** = no existe. **Permiso** = depende de FAVIO, de una licencia o de un gasto.

| § | Tema | Estado | Qué hay hoy (para reaprovechar) | Qué falta |
|---|---|---|---|---|
| 1 | Pausa y principios | Hecho | Pausa aplicada el 18-dic. No es casa de apuestas: sin botones para apostar ni montos | — |
| 2 | Estructura y núcleo común | Parcial | ADX.analytics, ADX.conjuntoHist y motor-probabilidad.js v1.3 son compartidos. Tactical lee de Analytics | Contrato de intercambio versionado entre módulos. Adaptador por deporte |
| 3 | Eventos y filtros | Parcial | Mi análisis (#jugada): 1X2, doble oportunidad, goles exactos, "al menos N", más/menos, ambos marcan, goles por equipo y por tiempo, córners totales, por equipo y por tiempo, amarillas, remates. Ventanas de 5, 10, 20, 30, 50, 100 y 365 días, temporada, sede y competición | Ventana de 15, fechas propias, rival puntual y H2H como filtro por condición. Rojas, asistencias y jugadores en el constructor. Resultado global separado del de 90'. Líneas enteras con devolución |
| 4 | Motor de tres niveles | Parcial | Probabilidad por acontecimiento, por partido y total. Detecta incompatibles y redundantes. Muestra antes y después, caída en pp, complementaria, cuota teórica y límites de Fréchet (jugada.js, motor-probabilidad.js, riesgo.js). Dependencia dentro del partido por simulación conjunta | Dependencia entre partidos (equipos repetidos, misma fecha). Etiqueta de "promedio descriptivo, no es conjunta" en la boleta (hoy está en otras pantallas). Mover y duplicar condiciones |
| 5 | Ejemplo de FAVIO (90/95/87 y 5 grupos) | Parcial | Pruebas de coherencia (pruebas/builder_coherencia.js, probabilidad_orden002) | Agregar los dos casos del anexo como prueba fija (74,385 %, rango 72–87 %, total 32,3521 %) |
| 6 | Formatos y cuotas | Hecho | Selector %, cuota teórica o los dos. Cuota de la casa con fecha y fuente (API-Football, Betano). "¿Por qué esta estimación?" | Revisar que la probabilidad 0 nunca muestre cuota finita en todas las pantallas |
| 7 | Tres indicadores | Parcial | A) frecuencia k/n con Wilson; desde el 18-dic, con menos de 10 partidos se muestra "k de n" sin %. B) cumplimiento por bandas (cumplimiento.js, validar_bandas.py: 617 predicciones). C) simulaciones en motor y laboratorio | Mostrar A, B y C juntos para cada condición. Contar pendientes y anuladas aparte. Cumplimiento de combinaciones con predicciones conjuntas archivadas |
| 8 | Contexto y explicabilidad | Parcial | Forma, localía, descanso y congestión (ablación: no mejoran, rechazados). Alineación previa con available_at (1 de cada 4 partidos) | Lesiones y sanciones en la boleta, clima (Open-Meteo, sujeto a revisar sus términos), noticias de 24–48 h, respuesta tras gol o expulsión |
| 9 | DataBank y Simulator Lab | Parcial | Registro de predicciones 1X2 de solo agregado (782 versiones). Líneas congeladas a 48 h, 24 h y última, con liquidación automática. Exportación con sha256. Staging del SimLab | Snapshots en vivo como registro aparte. Correcciones de resultados como versión nueva. Esquema del anexo (match, event_definition, source, outcome…) como JSON versionado |
| 10 | Calibración y gobernanza | Parcial | Brier y log loss, walk-forward, panel #admin-modelos (6 pantallas), recalibración experimental (no se activa), registro de 88 errores, estados de modelo | Rollback documentado por modelo. Cobertura de intervalos. Criterio de promoción por liga escrito antes de medir |
| 11 | Capital y disciplina | Parcial | Mi banca, capital.js, banca-control.js: drawdown, ROI, límites, cierre y simulador educativo; Labouchère y Martingala solo como estudio de riesgo | Período de reflexión al cambiar un límite. Vistas quincenal, trimestral y semestral. Revisar que ningún objetivo sugiera importes |
| 12 | Panel de FAVIO | Parcial | #admin, #admin-intel, #admin-modelos, #admin-usuarios, Destacados del analista. Rol admin por SQL | Log de auditoría de acciones admin. Publicar estudios con marca humano/IA y versión |
| 13 | Interfaz Mobile First | Parcial | Norma responsive y pruebas Playwright de 320 a 2560 px en español e inglés | Probar también 360, 430, 1024, 1280 y 1440 px, horizontal y zoom 200 %. Arreglar el encabezado en inglés a 320 px (31 px de desborde). Aplicar las 16 referencias nuevas |
| 14 | Multideporte | Falta | Solo la orden Universal Sports documentada | Núcleo con adaptadores. Básquet en un silo de datos aparte (**Permiso**: hace falta una fuente con licencia) |
| 15 | Modelo comercial | Parcial | Todo gratis. Planes estudiados solo en papel | Banderas de plan apagadas en el código, sin cobro |
| 16 | Research Lab | Parcial | Dossiers X04 a X22 y Knowledge Bank | Prematchstats, Predictium, Sportacular y Outlier no están estudiados. El informe diario de las 07:00 sigue apagado por la pausa |
| 17 | Entrega | Hecho | Este inventario | — |

## Riesgos
- **Licencias:** los datos de API-Football no se pueden redistribuir. Escudos reales en modo prototipo (antes de vender: modo insignias). Football-Data.co.uk queda fuera.
- **Falsa precisión:** con muestras chicas o dependencias sin estimar. Mitigación: "k de n", límites de Fréchet y "no estimable".
- **Regulación:** ley argentina de ludopatía (X07). Las referencias OMS y UKGC no son un dictamen legal.
- **Mockups:** los números de los 16 PNG son ilustrativos. No se copian.

## Esfuerzo estimado al reactivar (orientativo)
1. Pruebas del ejemplo de FAVIO y etiqueta "no es conjunta" en la boleta: 1 sesión.
2. Indicadores A+B+C juntos por condición, con pendientes y anuladas: 2 a 3 sesiones.
3. Snapshots en vivo y correcciones con versión (DataBank): 2 sesiones.
4. Filtros que faltan (15, fechas propias, rival, H2H) y mover o duplicar condiciones: 2 sesiones.
5. Período de reflexión y vistas de capital: 1 sesión.
6. Interfaz con las referencias nuevas y la matriz de anchos ampliada: 3 a 4 sesiones.
7. Multideporte (adaptador básquet): depende de que FAVIO apruebe una fuente.

## Archivos del paquete
- Texto: docs/ordenes/paquete_maestro_2026-12-18/ (00 a 04 y este inventario).
- Referencias visuales (16 PNG, 32 MB): project files analyticdata-web/docs/ordenes/paquete_maestro_2026-12-18/Referencias_visuales/. No se suben al repositorio público.
