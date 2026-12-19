# AD | Especificación de implementación original
Dependencia: auditoría pública del 19/12/2026. No asumir acceso a repositorio ni afirmar que se ha modificado el producto. Implementación incremental sobre código existente, con flags; no mezclar con Cursos UBA ni otros proyectos.

## Arquitectura
1. Adaptador API-Football server-side; claves en secretos, nunca frontend. Identificar liga, temporada, fixture y equipo por ID del proveedor, con mapping explícito para futuros proveedores.
2. Ingestión idempotente: conservar timestamps de observación/recepción, hash, versión del esquema, registro de errores y correcciones. UTC en persistencia; hora local en UI.
3. Normalizar numéricos y porcentajes por etiqueta type (no índice), distinguir null de cero, aplicar validación por rango y reglas de consistencia.
4. Capa de agregados para liga, equipo y H2H, calculados al corte temporal, con resultados concluidos y reglas explícitas de prórroga/penaltis/abandono.
5. Motor de probabilidades separado de frecuencia histórica y datos de mercado; registro histórico inmutable, controlado por versión.
6. API interna de consulta y eventos, caché por fixture/as-of/filtros; un colector para todos los usuarios; actualizaciones con SSE/WebSocket o polling del caché. No prometer segundos si el proveedor actualiza por minuto.
7. Frontend de identidad propia que mantenga funcionalidad móvil. Accesibilidad de contraste, navegación por teclado, lectores de pantalla y alertas sin color exclusivo.

## Entidades propuestas (adaptar al esquema existente)
- league_coverage(league_id, season_id, field_key, declared, observed_ratio, from_date, until_date, last_checked_at)
- fixtures(id, provider_fixture_id, kickoff_utc, status, regulation_home, regulation_away, halftime_home, halftime_away, revision)
- fixture_metric_snapshots(fixture_id, team_id, metric, value_nullable, observed_at, received_at, elapsed, data_quality, source)
- fixture_events(fixture_id, source_event_key, event_type, elapsed, added_time, team_id, player_id, revision, received_at)
- aggregate_stats(entity_type, entity_id, as_of, window_type, window_value, venue, competition_scope, metric, numerator, denominator, eligible_count, coverage, value, definition_version)
- prediction_snapshot(fixture_id, generated_at, horizon, model_version, features_version, p_home, p_draw, p_away, inputs_hash, data_quality, status)
- prediction_outcome(snapshot_id, observed_result, adjudicated_at, scoring_status, result_revision)
- user_preferences(user_id, locale, favorite_ids, density, chart_layers, palette, alert_opt_in)
- saved_filters(user_id, id, definition_json, name, updated_at)
- correction_log(entity_type, entity_id, field_name, old_value, new_value, reason, at)
- report_fact(report_id, fact_id, source_id, as_of, literal_value, unit, evidence)

## Agregación histórica
- Ventanas 365 y 30 días = tiempo calendario previo a as_of. Ventanas 10 y 5 = últimos N partidos concluidos comparables antes de as_of. No completar artificialmente una muestra pequeña.
- Filtros: liga, temporada, competición, condición local/visitante, periodo, equipo, mínimos de muestra, cobertura, género y categoría si están correctamente identificados.
- Exponer cantidad de eventos observados, partidos elegibles y cobertura por métrica.
- Resultado reglamentario 90'+añadido separado de tanda y prórroga. Las mitades se derivan del marcador al descanso y final reglamentario cuando están disponibles. Para eventos por intervalo, usar convenciones no solapadas de minuto oficial y conservar añadido; intervalos 1–15, 16–30, 31–45+, 46–60, 61–75, 76–90+. Registrar definición y comprobar suma.
- No inferir eventos exactos a partir de snapshots acumulados. Si existen revisiones negativas, reconciliar sin tratar la diferencia como actividad negativa.

## Módulo actividad observada en directo
No replicar cálculo o identidad de Overlyzer. Mostrar actividad verificable (tiros, córners acumulados, posesión si disponible) con unidades, intervalos de captura, marcador, evento y cobertura. Sin tracking, no etiquetarla como presión táctica real. Primera versión: curvas pequeñas o barras de variaciones observadas por intervalo de muestreo separadas por tipo de métrica, sin convertirlas a probabilidad ni prometer anticipación de goles. La ventana de visualización sigue reloj del encuentro y tolera interrupciones/gaps. Datos perdidos se muestran como huecos. La hora de última actualización está visible.
Opcional: investigar posteriormente un índice descriptivo de actividad con definición y versión transparentes; evaluación independiente antes de cualquier interpretación predictiva.

## Modelo y transparencia
- Preservar baseline existente 40% Poisson y 60% Elo con distribución de empate explícita en Elo; no combinar una probabilidad binaria con tres categorías sin homologarlas.
- Cada predicción es una distribución completa y se emite con datos exclusivamente disponibles a la fecha de cálculo. Separar revisiones prepartido y cualquier modelo en vivo futuro.
- La suma de probabilidades es 1 dentro de tolerancia numérica. Doble resultado, si se muestra, debe ser una derivación coherente de la distribución; los umbrales de goles deben respetar monotonicidad. Frecuencia observada histórica nunca se rotula como probabilidad futura.
- Evaluar walk-forward con partidos ordenados temporalmente y prueba verdaderamente fuera de muestra; no ajustar hiperparámetros según conjunto de test. Comparar Poisson, Elo, mezcla y baseline empírico en Brier multicategoría/log loss y curvas de calibración con tamaño de muestra. Reportar cobertura, incertidumbre, resultados por liga cuando n lo permita y aclarar exclusiones. Mantener todas las observaciones elegibles, no eliminar fallos.
- No afirmar rentabilidad, certeza o superioridad competitiva sin evidencia. No introducir mecanismos de devolución de pérdidas, recomendaciones de importe a arriesgar o urgencia de apostar.

## Vistas originales
A. Inicio: agenda por fecha, búsqueda, cobertura, estado de fuente, navegación a liga/equipo.
B. Liga: resumen descriptivo, calendario, clasificación, filtros por temporada y localía, barras temporales de goles.
C. Equipo: perfil y métricas con selector 365d/30d/10/5, comparabilidad y lista de datos.
D. Encuentro: marcador, estado, predicción AD versionada, históricos, H2H, contexto verificable, cronología.
E. Vivo: lista adaptable, favorito, eventos, gráfico de actividad, fuente y retraso.
F. Auditoría: distribución de probabilidades, fecha de emisión, resultado, correcciones, calibración, muestra.
G. Laboratorio: comparación de modelos, definiciones estadísticas, datos disponibles, metodología.
H. Preferencias: idioma, tamaño de tarjetas, paleta accesible, capas y notificaciones opt-in de cambios relevantes, con silencio.

## Contexto e informes IA
Variables verificables: descanso en horas según calendario, acumulación de encuentros, sede, competición, alineaciones confirmadas y bajas documentadas. No inferir fatiga individual, lesión o motivación fuera de información verificable. Distancia solo desde sedes verificadas, no itinerario real. No asignar variaciones probabilísticas ad hoc.
El reporte automático recibe facts estructurados y sus IDs, no genera números. Cada número y afirmación factual necesita referencia; si falta información decir no disponible; validación previa a publicación; prohibir expresiones de certeza, urgencia o recuperación de pérdidas. Registrar versión de plantilla y modelo.

## QA: criterios de aceptación
| Prueba | Resultado exigido |
|---|---|
| Null vs 0 | null se ve como no disponible, cero como 0 |
| Corte temporal | ningún partido o alineación posterior al as_of pertenece al pronóstico |
| 5/10 | lista de partidos reproduce agregado y n real |
| 30/365 | cálculo usa días, no cantidad de partidos |
| Localía | local/visitante usa fixtures correctos; neutral queda explícito |
| Duplicados | reingesta no multiplica evento/partido |
| Corrección VAR | evento y marcador convergen; queda rastro |
| Desconexión | gráfico sin invención, etiqueta desactualizado |
| Intervalos | goles elegibles suman y añadido se asigna correctamente |
| 1X2 | p suman 1; ninguna <0 o >1 |
| Líneas goles | monotonía de P(total>umbral) |
| Cuota API | sistema no supera presupuesto definido y degrada de forma visible |
| Dos usuarios | una ingestión, no dos llamadas al proveedor |
| IA | todos los números trazables o rechazo de publicación |
| UI móvil | 360/390/430 px sin desborde, controles legibles, tablas con scroll o cards |
| Accesibilidad | no depender solo de color, accesible por teclado |
| Seguridad | secretos server-side, RBAC, rate limits, logs sin credenciales |
| Licencias | validación contractual previa a redistribución y uso de marcas |
| Auditoría | predicción congelada, fallo conservado, corrección versionada |
| Estadística | muestra y cobertura junto a frecuencia; métricas fuera de muestra |

## Fases
P0: revisar repositorio, cobertura/contratos, pipeline, entidades, fichas y transparencia.
P1: tablas comparativas, históricos por intervalos, centro vivo descriptivo y calidad.
P2: preferencias accesibles, informes verificables, contexto, pruebas extendidas, operación.
Estimar después de inspeccionar código y esquema; no inventar tiempo ni declarar trabajo concluido. Entregar PRs pequeños con migraciones reversibles, tests y capturas de UI originales.
