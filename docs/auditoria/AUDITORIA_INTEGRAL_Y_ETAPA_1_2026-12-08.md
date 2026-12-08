# Auditoría integral y entrega de la etapa 1 · AD Analytics

8 de diciembre de 2026, hora argentina. Responde a la "Orden maestra de implementación y auditoría integral" de FAVIO (25 puntos, 12:04 ART).

## Cómo se repartió la orden

| Parte | Quién la hace |
|---|---|
| 01 auditoría, 02 estructura y logo, 12 Home, 13 ficha del partido, 15 y 16 paneles separados, 20 diseño y barra inferior, 22 prueba de Champions (navegación), 23 uso responsable, 25 informe | Este hilo: "Ordenar la web en tres divisiones" |
| 03 endpoints de API-Football, 04 DataBank, 16 y 17 consumo de consultas, 18 actualización en vivo, 19 registro de cuotas | Hilo "Sumar ligas activas con API-Football Pro" |
| 07 motor, 09 calibración, 10 simulador, 11 gráficos de probabilidad, 14 importación de boletas | Hilo "Integrar el Plan Maestro de AD Analytics" |

## 01. Diagnóstico: qué funciona, qué es demostración y qué falta

Revisé las 55 pantallas (`ADX.V`) en un navegador real, sin conexión al servidor de cuentas, y busqué en cada una errores, textos de ejemplo y huecos.

### La base de datos hoy (no lo que la API permitiría, lo que hay descargado)

- **10.419 partidos** en `data/partidos.json` (football-data.org, corte 8-dic 00:19 UTC). De ellos, **8.584 terminados** y **9.413 con estimación del modelo**.
- **241 equipos** y **10 competiciones**: Premier League, Championship, LaLiga, Serie A, Bundesliga, Ligue 1, Eredivisie, Primeira Liga, Brasileirão y Champions League.
- **Faltan** en la base principal: Europa League, Conference League, Liga Argentina, Libertadores, Sudamericana y selecciones. API-Football Pro las cubre; las carga el hilo de API-Football.
- **API-Football Pro** (`data/fichas_af.json`): hay ficha para los **18 partidos de Champions del 8 y el 9 de diciembre**. Cada una trae cuotas de la casa y bajas. Las alineaciones todavía no están, porque se publican cerca de una hora antes de cada partido.
- **Córners y tarjetas:** son el promedio de liga medido en **1.940 partidos de Wyscout** (CC BY 4.0). No hay datos por equipo: eso espera el banco histórico de `/fixtures/statistics`.

### Funciona con datos reales

- Partidos, en vivo, calendario, ligas, equipos y selecciones.
- La ficha de cada partido (ahora con 14 pestañas).
- Mi análisis (simulador multipartido), el analizador, el laboratorio de modelos, el rendimiento del modelo y el backtesting.
- Mis pronósticos, la Champions de la jornada en Inicio y las fuentes de datos.

### Funciona en modo demostración, rotulado EJEMPLO

Se ve como ejemplo sin cuenta y con datos reales con cuenta:

- Mi cuenta, Mi banca, Seguimiento de ROI y Mis logros.
- La consola de usuarios. El botón "Ver ejemplo" siempre dice EJEMPLO.

### Incompleto o casi vacío

- **#destacados** (Destacados del analista) y **#intuicion** (Mi intuición) muestran muy poco: son pruebas cerradas.
- **#competicion** sin una liga elegida da un error de JavaScript. Solo se llega desde un enlace con liga, así que el público no lo ve, pero conviene arreglarlo.
- **4 partidos de Champions sin estimación del modelo:** Villarreal - Sabah, Viking - Feyenoord, AEK - Galatasaray y LASK - Fenerbahçe. Les faltan partidos previos de algún equipo. La web los muestra como "sin estimación" y no inventa el %.

### Desconectado o pendiente de una acción de FAVIO

- **SQL 007 de Supabase** (perfil con nombre y foto, lectura de boletas en la web pública).
- **Función `vivo-auto` de Supabase** (en vivo automático).
- **Clave de API de Claude** para leer capturas en la web pública.

### Seguridad

- No hay ninguna clave de API en los archivos de la web: busqué `x-apisports-key`, `ODDS_API_KEY`, `API_FOOTBALL_KEY`, `ANTHROPIC_API_KEY` y cadenas de 32 caracteres.
- Las claves viven solo en las rutinas del servidor.

### Uso responsable

No hay expresiones prohibidas como "apuesta segura", "resultado garantizado", "ganancia asegurada" o urgencia artificial. Un punto a revisar:

- El formulario de Mi banca tiene un "Modo de importe: **Recuperación con tope**". Solo registra cómo apostó el usuario, y el estudio de progresiones vive en el laboratorio con advertencias.
- Aun así, el punto 23 pide no incentivar la recuperación de pérdidas. Propongo cambiarle el nombre a "Progresión tras pérdida (registro)" o sacarlo del formulario. Es del hilo de banca: queda para que FAVIO decida.

### Copia de seguridad

Cada cambio va en una rama y un PR de GitHub, con todo el historial. La web de prueba (artifact) guarda todas sus versiones: la 245 es la anterior a esta etapa.

## 02. Estructura y logo

- La portada en árbol 1-2-3 (AnalyticData → Analytics, Tactical, Creator Studio) ya estaba (PR 6).
- El logo oficial está en el encabezado, la portada y el favicon (PR 9, unido a main).
- Desde cualquier pantalla de Analytics, "Volver a AnalyticData" lleva a la portada, y el selector de arriba lleva a Tactical y Creator.

## 13. Ficha integral del partido: 14 pestañas

El archivo es `ficha-partido.js`, con su hoja de estilos `ficha-partido.css`. Pestañas: Resumen · Probabilidades · Goles · Córners · Tarjetas · Remates · Jugadores · Alineaciones · Lesiones · Historial · Enfrentamientos · Contexto · En vivo · Validación.

| Pestaña | Qué muestra | De dónde sale |
|---|---|---|
| Probabilidades | % AD, cuota teórica AD, cuota de la casa, % implícito bruto, % sin margen, diferencia en pp y margen de la casa. Abajo, el motor y el mercado de antes. | Modelo AD + cuotas de API-Football, con casa, fecha y hora |
| Córners | Más y menos de 0,5 a 20,5 (de 6,5 a 13,5 a la vista, el resto en "Ver todas"), distribución y límite del cálculo | Modelo AD Combinar (promedio de liga). Lo real del partido, si hay estadísticas |
| Tarjetas | Amarillas de 0,5 a 10,5, distribución y límite | Modelo AD Combinar. Lo real, si hay estadísticas |
| Remates | Remates, al arco, bloqueados, dentro y fuera del área, atajadas, xG del proveedor, posesión y pases | API-Football `/fixtures/statistics`. Antes del partido dice "pendiente" |
| Jugadores | Minutos, nota del proveedor, goles, asistencias, remates y pases | API-Football `/fixtures/players`, al terminar |
| Alineaciones | Esquema, DT, titulares y suplentes | API-Football `/fixtures/lineups`, una hora antes. Hasta entonces dice la hora estimada |
| Lesiones | Bajas y dudas por equipo, con el motivo en castellano | API-Football `/injuries` |
| Historial | Forma reciente, comparativa y clasificación (las pestañas viejas, juntas) | football-data.org |
| Contexto | Días de descanso, partidos en 14 y 30 días, días hasta el próximo, y tabla | Cálculo propio con los partidos de la base |
| Validación | Para el 1X2 de hoy: en ese tramo, cuántos casos hubo, cuántos se cumplieron y la frecuencia real con IC 95 %. Abajo, el backtesting | Validación cronológica fuera de muestra |

Lo anterior se conserva:

- Comparativa, Clasificación, Mercado y Análisis histórico siguen adentro de las pestañas nuevas.
- Los enlaces viejos (`#partido-ID/mercado`) abren la pestaña que los contiene.

## 20. Barra inferior del celular

- Ahora dice **Inicio · Partidos · Simulador · Mis análisis · Perfil**. En vivo queda adentro de Partidos y en el menú.
- La barra fija de "Mi análisis" (análisis activo) sigue visible en todas las pantallas cuando hay selecciones.

## 15 y 16. Paneles separados

- El panel de usuario (#cuenta) y la consola de administración (#admin, #admin-usuarios) ya eran pantallas distintas.
- Arreglo: el menú lateral mostraba "Roles y usuarios" a todo el mundo. Ahora solo lo ve una cuenta con rol interno, según la regla de FAVIO de que el público nunca ve un ingreso de administración.
- Los indicadores de API-Football en la consola (consumo por bolsa, estimado del día) los agrega el hilo de API-Football.

## 22. Prueba de Champions del 8 de diciembre

| Paso | Estado |
|---|---|
| 1 Importar los encuentros verificados | Hecho: los 18 partidos del 8 y 9-dic están en la base y enlazados con su id de API-Football. El duplicado AEK/PAE AEK ya no aparece. |
| 2 Cargar estadísticas históricas | Parcial: hay goles, resultados y forma. Las estadísticas por partido (remates, córners por equipo) esperan el banco histórico. |
| 3 Verificar cuotas | Hecho: los 18 tienen cuotas de la casa con fuente y hora. |
| 4 Alineaciones y bajas | Bajas hechas en los 18. Las alineaciones entran solas a las 13:50 y 16:50 ART. |
| 5 Estimaciones con datos | 14 de 18 con modelo. Los 4 sin modelo lo dicen y no inventan. |
| 6 Guardar las predicciones previas | El registro congelado lo maneja la rutina de 3 h. |
| 7 y 8 Simulador con 9 condiciones en 3 partidos | Hilo del Plan Maestro (Mi análisis v3 ya lo permite). |
| 9 Navegación desde el iPhone | Hecho en emulación de iPhone 13: Inicio → fila de Champions → ficha → pestaña → atrás. Falta la prueba en el iPhone real de FAVIO. |
| 10 Importar capturas | Hilo del Plan Maestro (ya existe en Cuotas vs % AD y en Mi banca). |
| 11 a 14 En vivo, resultados, evaluación y consumo | Esta noche, después de los partidos. |

## 24. Pruebas

| Prueba | Resultado |
|---|---|
| `pruebas/ficha_partido_aceptacion.js` (nueva) | 24/24 |
| `pruebas/estructura_aceptacion.js` | 18/18 |
| `pruebas/mi_analisis_aceptacion.js` | 16/16 |
| `pruebas/cumplimiento_aceptacion.js` | 27/27 |
| `pruebas/multimercado_v4_aceptacion.js` | 22/22 |

- La ficha no se desborda en ninguna de estas medidas: 320, 375, 768, 1024, 1440 y 2560 px, más 844×390 en horizontal.
- En la nube solo se prueba Chromium. Safari y Firefox reales quedan para el iPhone y la PC de FAVIO.

## Próximas prioridades

1. Que el hilo de API-Football saque su "Ficha completa" del Resumen, para no duplicar.
2. Banco histórico de `/fixtures/statistics` para dar córners, tarjetas y remates **por equipo**, con frecuencia histórica y muestra.
3. Filtros históricos universales del punto 06: últimos 5 a 100, días, local/visitante y tiempos. Necesitan ese banco.
4. Tarjetas de partido en el listado con cuotas y "ver estadísticas" desplegable (punto 12).
5. Arreglar `#competicion` sin liga y decidir el nombre del modo "Recuperación con tope".
