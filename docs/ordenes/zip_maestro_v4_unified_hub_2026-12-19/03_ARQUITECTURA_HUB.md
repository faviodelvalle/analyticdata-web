# Arquitectura AD Unified Intelligence Hub
## Flujo propuesto
Fuentes (API-Football, Sportmonks, abiertos autorizados, proveedores pro futuros) -> adaptadores independientes -> catálogo y mapping -> validación y reconciliación -> almacenamiento permitido -> agregados/engine existente -> API interna -> interfaz Atlas y servicios explicativos. No usar web scraping, iframes ajenos ni datos privados de competidores. Solo centralizar derechos obtenidos.
## Capas propias vs tercerizadas
| Capa | Propia o tercera | Alternativa técnica | Condición |
|---|---|---|---|
| Identidad, UX, favoritos, búsqueda | propia | reutilizar stack AD, tema Atlas opt-in | no sustituir módulos |
| Proveedor resultados | tercero | API-Football existente | licencia y cuota |
| Catálogo alternativo | tercero | Sportmonks free; football-data.org free | restricciones, acceso bajo revisión |
| Histórico abierto | tercero | OpenFootball CC0; StatsBomb Open Data investigación | validar procedencia y permiso caso a caso |
| Normalización, mappings, validación | propia | adaptadores versionados | no asumir IDs universales |
| Base de datos | propia | PostgreSQL si compatible; conservar actual | software libre no alojamiento gratis |
| Cache/cola | propia | existente o Valkey si escala justifica | costo de RAM y operaciones |
| Streaming frontend | propia | SSE/polling de cache, WebSocket si necesario | no simular latencia proveedor |
| Visualización | propia | ECharts Apache-2.0 si encaja con UI | no reproducir gráficos propietarios |
| Motor probabilístico | propio | conservar baseline 40/60, calibración y auditoría | sin garantías |
| IA explicación | propia con runtime opcional | plantillas primero; llama.cpp si hardware/licencias permiten | fuentes y hechos validados |
| Observabilidad | propia | OpenTelemetry, backend existente | costo almacenamiento |
| Billing | tercero + lógica propia | V2; desactivado sin aprobación | legal/rubro/país |
## Catálogo, cobertura, arbitraje
- Cada entidad tiene AD ID interno; tabla source_mapping explícita por provider/fixture/team/league/season, evidencias y estado. Match por nombre/fecha nunca suficiente sin resolver conflicto. Competición internacional no tiene país falso.
- Feature registry: source, metric_key, definition, unit, data_class (basic/event/pressure/tracking/model), territory, league_id, season, permitted_use, rights_review, access_state, source_priority, ttl_s, limit_window, cost, reviewed_at. Los valores sin comprobación son null/pending.
- Fuente primaria por fixture y por métrica, no por marca global. Fuentes secundarias solo con misma definición comprobada y autorización. No mezclar índices de presión distintos ni xG de modelos diferentes como si fueran comparables. Comparar versiones en pestañas explícitas.
- Reconciliación: resultados incompatibles se marcan para resolución; conservar observaciones permitidas y revisión, mostrar estado parcial. Nunca reemplazar valor faltante por cero o inferir eventos exactos.
- Validar territorio, derechos, entitlement, cuota, mapping y frescura antes de llamar a proveedor. Evitar que un cliente active proveedores; servidor decide con config y feature flags.
- Capturar timestamps de origen si los ofrece, tiempo de recepción y versión; no llamar latencia real a diferencia de ingesta. Data provenance en cada respuesta y UI.

## Transporte y cuota
Un colector server-side por fuente y grupo de encuentros. Publicar snapshot inicial con version, evento delta monotónico y cursor. Client SSE recibe cambios; reconectar con cursor si posible, recuperar snapshot si gap; validar autorización y cerrar suscripción cuando no está visible. No usar SSE como si mejorara frecuencia del feed: actualiza navegador con datos realmente recibidos. Polling de cache es alternativa simple; WebSocket solo si requiere comunicación bidireccional.
Planificador con reservas de cuota, backoff, 429, fallos, TTL diferenciado por live/pre/post. No lanzar una llamada por usuario. Sin datos: mostrar última observación etiquetada o estado ausente. Evitar saturar infraestructura o exceder contrato. Proveedores desactivados por defecto hasta autorización.
## Data contracts orientativos
FixtureView{id,league_id,local,visitor,state,kickoff_utc,score_regulation,metrics[],observed_source,revision}
MetricView{id,metric_key,definition_version,value_nullable,unit,source,source_type,observed_at_nullable,received_at,quality,rights_scope}
Snapshot{fixture_id,version,generated_at,coverage,metric_views[],warnings[]}
ProviderEntitlement{provider,plan,approved,territories,metrics,renewal,rate_windows,verified_at}
ADReport{fact_ids,generated_at,template_version,model_version_nullable,content,validation_status}
No definir el esquema físico sin revisar repositorio.
