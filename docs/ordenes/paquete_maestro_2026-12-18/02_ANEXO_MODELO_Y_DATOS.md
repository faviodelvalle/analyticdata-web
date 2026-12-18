# Anexo técnico — modelo y datos
Complementa la orden maestra. No es código productivo ni resultado validado.
## Matemática
- Frecuencia real k/n: n = eventos liquidados sí/no; excluir pendientes/anulados, informar su conteo aparte.
- A∩B: P(A)·P(B|A). Cadena para N eventos: P(A1) × P(A2|A1) × ... . Producto de marginales solo bajo independencia. Si falta dependencia: max(0, suma de p − (N−1)) ≤ P(todos) ≤ min(p). No usar promedio.
- P(no todos) = 1 − P(todos); diferencia en pp = 100 × (p_nuevo − p_anterior); reducción relativa = 100 × (p_anterior − p_nuevo)/p_anterior (si p_anterior>0). Duplicado exacto no modifica la intersección, incompatibilidad la hace cero. Un evento contenido dentro de otro no debe multiplicarse nuevamente.
- Cuota teórica decimal = 1/p para p>0; p=0 sin precio finito, nulo = no estimable. Cuota externa q implica 1/q, no necesariamente probabilidad real; el margen y las reglas afectan la comparación. Líneas con push requieren modelar resultados aparte.
- Intervalos para frecuencias: Wilson o métodos adecuados, indicar confianza, N y supuestos. Observaciones dependientes requieren métodos que consideren agrupamientos; el error Monte Carlo no representa toda la incertidumbre del modelo.
- Calibración: media de probabilidades de una banda predefinida vs k/n observado. Brier binario = media((p−y)^2), Log Loss penaliza confianza errónea; evitar log(0) usando criterio numérico documentado. Benchmarkar contra frecuencia base, modelos simples y versiones anteriores.
## Caso de prueba de cinco grupos independientes (hipotético)
| Grupo | P individual del grupo | P acumulada |
|---|---:|---:|
| 1 | 74,385% | 74,385% |
| 2 | 82% | 60,9957% |
| 3 | 85% | 51,846345% |
| 4 | 78% | 40,4401491% |
| 5 | 80% | 32,35211928% |
No son predicciones reales; no trasladar independencia hipotética a partidos reales sin validar.
## Esquema de interoperabilidad propuesto
- match: match_id, sport, competition, season, start_at_utc, participant_ids, venue, status, source_id.
- event_definition: event_id, match_id, metric, scope, threshold, operator, settlement_policy, data_version.
- source: source_id, url, license_status, retrieved_at, published_at, data_quality, null_reason.
- prediction_snapshot: id, event_ids, group_id, model_id, model_version, dataset_version, as_of_utc, horizon, probability, method, assumptions, dependency_status, uncertainty_lower/upper, status, rationale, provenance.
- historical_evidence: filter_definition, as_of_utc, sample_n, fulfilled_n, unfulfilled_n, pending_n, void_n, observed_fraction, interval, source_ids.
- calibration_bucket: sport, competition, event_type, model_version, horizon, bin_low/high, sample_n, mean_predicted, observed, errors, interval, Brier, LogLoss, window_start/end.
- simulation_summary: prediction_id, simulation_n, fulfilled_n, simulated_fraction, random_seed, config_version, MC error, model uncertainty when available.
- outcome: event_id, status_yes/no/pending/void, observed_value, verified_at, source_id, rules_version, correction_version.
- personal_ledger: user_id, currency, timestamp, record_type, amount, status, source; separate user data and model analytics. No personal data in public research.
- admin_audit: actor_role, action, timestamp, target, previous/new version, reason, approval, rollback_reference.
## ROI e historial
ROI histórico = resultado neto / importe total histórico computable ×100, con denominador y reglas publicados; si cero, no definido. Crecimiento neto: separar aportes y retiros; usar metodología adecuada para flujos y explicarla. Drawdown: (máximo histórico previo ajustado − valor actual ajustado)/máximo previo. Un saldo de 1 millón a 2 millones sin flujos es +100%, no una promesa ni calendario de crecimiento.
## Puntos de datos no confirmados
VERIFICAR cobertura, licencia comercial de bases, calidad de históricos, resultados por tiempo, cuotas externas, permisos de escudos, costos, versiones de software y estado actual del repo. No adjuntamos base histórica ni resultados nuevos verificados.
