# Contrato de adaptadores y series temporales AD Live
## Observable vs desconocido
Sportmonks documenta registros con id, fixture_id, participant_id, minute, pressure y, según documentación de series, separación de periodos. El índice es relativo entre equipos; no es porcentaje ni una medida de tracking directo. El ejemplo público documenta para un minuto un equipo con cero y otro positivo; validar semántica y no exigir que ambos estén siempre disponibles. No transformar a porcentaje arbitrario ni suavizar huecos. 
- API-Football: estadísticas acumuladas, no equivalentes al Pressure Index.
- Sportmonks: índice derivado de proveedor si contratado. Se mostraría literalmente con unidad acorde a contrato y fuente.
- Opta/tracking: otra categoría técnica, no intercambiar ni llamar idénticas. El cálculo de proveedor no se convierte en algoritmo propio.

## Data contracts propuestos
ProviderFixtureMapping{provider, provider_fixture_id, ad_fixture_id, mapping_evidence, mapping_status, reviewed_at}; ProviderParticipantMapping{provider, provider_participant_id, ad_team_id, ad_fixture_id, side, reviewed_at}; MetricPoint{source, fixture_id, participant_id, period, minute, added_minute, metric_key, metric_value, unit, observed_at_nullable, received_at, source_revision, quality}; MetricCoverage{fixture_id, metric, expected_points_if_defined, received_points, last_received_at, source_status}.
Keys incl. provider/metric/period. No deducir added time o periodo de campo ausente. Una etiqueta de display 45+2 no debe colisionar con 47 del segundo tiempo. Timestamp de ingesta no es momento de la jugada. Para payloads sin periodo, preservar valores originales y no fusionar periodos/filas de origen incierto; normalizador de laboratorio los rechaza con motivo, hasta validar contrato y mapping. No asumir que el minuto usa el mismo origen en distintos feeds.
 
## Adaptador de presión
- Entrada payload de ejemplo de documentación: array pressure; query GET /v3/football/fixtures/{id}?include=pressure (token solo en backend). No emitir requests en producción por defecto.
- Validar ID de fixture, participant, minuto, dato numérico finito, periodo definido para representar cronología; rechazar nulos y negativos no soportados sin convertir a cero.
- Para la demo aislada se usa contrato normalizado con periodo explícito, field period y minute convencional sintético. No afirmar que la API devolvió esas claves exactas: revisar nombres reales y normalizar en el adaptador específico.
- Duplicados idénticos por id+payload: idempotentes; mismo id con distinta versión: registrar conflicto/corrección y no sobrescribir silenciosamente.
- Almacenar valor nativo, no una escala inventada; ordenar por periodo/minuto/evidencia. Gráfico AD original con bins observados, marcas de fuente, puntos sin conexiones sobre huecos y etiqueta de métrica. Si falta acceso a pressure, mantener vista descriptiva de tiros/córners, no mezclar unidades.
- Situación de calidad: live/fresh, stale, unavailable, partial, paused. Los umbrales se parametrizan tras medir SLA efectivo.

## Arquitectura operativa
1. Colector único por proveedor y ventana, cola y control de cuota; cache de agenda.
2. Normalizador y validación por schema. Hash con canonical JSON; mantener privado el payload si licencia permite; aplicar política de retención.
3. Persistencia idempotente y reconciliación. Separar lecturas provisionales y finales; no duplicar resultados.
4. API interna /ad/fixtures/{id}/metrics?source=... y /ad/data-health, respetar permisos y flags; cache y respuesta parcial con origen.
5. Frontend: render incremental, fallback de fuente solo si cambia claramente etiqueta, nunca sustituir una métrica por otra silenciosamente. No abrir endpoints a terceros si licencia lo impide.
6. Observabilidad: p50/p95 entrega, cobertura por campo, llamadas por minuto/hora/día, códigos 429/5xx, desincronización, discrepancias, error de mapping, cache hit y tiempo del usuario.

## Separación de producto
No ofrecer alertas de oportunidad de apostar ni automatizar apuestas. Las alertas permitidas son de eventos deportivos, calidad/frescura y favoritos opt-in. Presión descriptiva no se usa para alterar motor 40/60 sin experimento independiente y aprobación.
