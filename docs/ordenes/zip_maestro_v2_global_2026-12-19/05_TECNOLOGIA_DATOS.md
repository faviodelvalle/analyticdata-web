# Tecnología, proveedores y factibilidad
## Observado versus no verificado
Overlyzer ofrece web, iOS/Android, gráficos, ajustes, filtros, informes y rankings. Su portada muestra recursos de escudos servidos desde CDN de Sportmonks; eso no demuestra exclusividad de proveedor, ni el framework frontend, base de datos, algoritmo, infraestructura, velocidad efectiva o contrato. No atribuirle React, Node, Python, IA específica ni fórmula propietaria sin evidencia. BetStudy presenta fichas predictivas y H2H; tampoco se conocen modelos, datos y calibración completos.
## AD: arquitectura propuesta, no obligación de reemplazar stack
- Adaptador de proveedores → normalización → persistencia → agregados versionados → API interna → frontend. Reutilizar stack y componentes existentes. Si necesita Redis, colas o streaming, evaluar métricas antes de añadir.
- Mantener un colector central; cache por fixture y periodo; eventos push desde nuestro servidor únicamente sobre datos recibidos. Monitoreo de antigüedad y fallos. No prometer streaming subsegundo.
- Contrato por entidad: source, source_id, observed_at, received_at, availability, quality, revision, as_of.
| Endpoint API-Football | Uso | Precaución |
|---|---|---|
| /countries | países/banderas | flag null, códigos especiales |
| /leagues | ligas/temporadas/cobertura | true no garantiza completitud |
| /fixtures | calendario/resultados/estados | fechas UTC, estados, revisión |
| /fixtures?live=all | agenda en curso | cache común, no consultar por usuario |
| /fixtures/statistics | tiros, posesión, córners, tarjetas | actualizado aproximadamente cada minuto, ausencia no es cero |
| /fixtures/statistics?half=true | mitades | combinar con cobertura y año; conservar null |
| /fixtures/events | eventos publicados | no asumir que todo córner tiene timestamp |
| /fixtures/headtohead | historia bilateral | corte temporal, competiciones comparables |
| /standings | posiciones | temporada/etapa, no inferir una tabla inexistente |
| /teams | identificadores/escudos | derechos y correspondencia |
| /fixtures/lineups | alineaciones | distinguir confirmadas de faltantes |
| /injuries | bajas documentadas | fecha, cobertura y sin diagnóstico inferido |
## Rutas internas propuestas (adaptar a las ya existentes)
GET /ad/catalog/countries · /leagues · /fixtures · /fixtures/:id · /fixtures/:id/activity · /teams/:id/history · /leagues/:id/summary · /h2h · /model/audit · /data-health. No exponer claves, endpoints upstream ni datos licenciados para reventa.
## Cobertura y presupuesto
API-Football documenta Pro 7500 llamadas/día; verificar la cuenta efectiva. Ejemplo de 50 partidos * 100 minutos = 5000 peticiones solo de estadísticas con intervalo 60 s, sin agenda, eventos ni backfill. Planificar por cuota diaria y rate limit efectivo, cache, prioridades de datos, backoff y circuit breaker. Mantener última observación identificada como tal; no rellenar huecos.
## Proveedores alternativos para investigación comercial
Sportmonks, Stats Perform/Opta, Sportradar y API-Football; requerir cotizaciones y derechos para territorios, datos históricos, almacenamiento, distribución, gráficos derivados, idiomas, latencia por campo, SLA y terminación/portabilidad. No están contratados ni se han verificado precios o acceso.
- MLS/U.S. Soccer anunció un acuerdo oficial de datos con Stats Perform: verificar vigencia, derechos de uso y sublicencia por competición.
- Caso FBref/Stathead: informó en enero 2026 eliminación de datos avanzados por terminación de acceso. Lección: contratos claros, capa intercambiable, separar activos licenciados de datos propios, estrategia de continuidad contractual.
## Medición
Auditar benchmark propio (no de competidores sin acceso permitido): latencia mediana y p95 observada, % de eventos válidos, % cobertura real por liga/temporada/campo, discrepancias, nulos, correcciones, tiempo de respuesta y consumo diario. Guardar evidencia. Modelo 40/60 se preserva, cambios experimentales nunca sustituyen automáticamente el baseline.
