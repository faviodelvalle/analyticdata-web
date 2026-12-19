# Comparativa técnica y comercial de fuentes deportivas
Fecha 19/12/2026. Fuentes públicas oficiales; las cifras de proveedores no constituyen verificación independiente. No se han contratado ni consultado sus APIs autenticadas. 
| Proveedor | Evidencia pública consultada | Posible papel para AD |
|---|---|---|
| API-Football (actual) | /fixtures/statistics: actualización documentada por minuto; catálogo, estados, eventos, H2H. Pro publica 7500 peticiones/día | Fuente actual, mantenerla; usar cobertura real y snapshots |
| Sportmonks | pressure por participante/minuto (include); live fixtures y estadísticas en includes; declara 2200+ ligas, plan Starter 5 ligas | Piloto especializado para series descriptivas, si licencia y cobertura lo permiten |
| Sportradar | Soccer API documenta 650+ competiciones en paquete, nueve niveles de profundidad y feed delta 10 s | Alternativa enterprise para eventos detallados; cotizar y medir |
| Stats Perform/Opta | Oferta Opta Vision con tracking y eventos, declara más de 80 competiciones | Alternativa futura de análisis táctico real; obtener permiso/cotización |
| Hudl StatsBomb Open Data | datasets históricos seleccionados, eventos, alineaciones y algunos 360; condiciones de atribución | Laboratorio histórico no comercial sujeto a licencia; no asumir permiso de reventa |
| Football-data.org | plan gratuito 12 competiciones y resultados retrasados; planes con marcador en directo | Comparación básica de resultados donde el contrato y cobertura permiten, no presión |

## Precio publicado (no presupuesto contractual)
| Fuente | Entrada publicada | Escala |
|---|---|---|
| API-Football | Pro, confirmar precio actual de cuenta | 7500/día según pricing oficial |
| Sportmonks | Starter €29/mes facturación mensual; 5 ligas, 2000 llamadas/hora | Growth €99/mes 30 ligas; Pro €249/mes 120 ligas; Enterprise desde €499 |
| Sportmonks Pressure Index | página adicional enumera €24/79/199 por mes pagado anualmente junto con niveles de liga | No interpretar como recargo confirmado ni sumar automáticamente: pedir precio final del plan+add-on, cobertura y condiciones trial |
| Football-data.org | €0 con 12 competiciones y marcador retrasado | €12/mes livescores; €29 light con histórico indicado; €49 estándar 30 competiciones |
| Sportradar / Stats Perform | VERIFICAR comercial | solicitar contrato y listado de competiciones, sin inventar valores |

**Hallazgo de discrepancia:** guía genérica Trends indica series temporales incluidas en base, mientras página comercial Pressure Index lo denomina add-on. El presupuesto y acceso de pressure quedan VERIFICAR. Solicitar confirmación escrita, desactivar autocobros durante evaluación y no consumir prueba sin aprobación de Favio.

## Evaluación inicial propuesta: 5 ligas objetivo, no cobertura comprobada
Primera argentina, Brasileirão, Paraguay Primera, Libertadores, una liga europea de control. Si alguna no incluye el indicador, reemplazar solo dentro de un protocolo documentado. Criterio: elegir 5 dentro de cobertura contratada; no equivale a acceso ni disponibilidad en fecha actual.
Evaluar 30 encuentros autorizados (pilot descriptivo, no inferencia de superioridad), por lo menos dos ventanas de hora con concurrencia distinta, sin seleccionar por resultado deportivo.

## Preguntas de cotización para enviar a proveedor
1. ¿En qué torneos/temporadas/partidos exactos se entrega pressure? ¿Cuántos minutos válidos por fixture y cobertura histórica?
2. ¿Qué retraso medio/p95 y política de correcciones documentan? ¿Se incluye added time, period y unit?
3. ¿La métrica es relativa, su escala tiene techo documentado, cómo se calcula y cómo debe atribuirse? No pedir fórmula privada.
4. ¿Qué plan y add-on habilitan endpoint, límites por entidad y rate limit de pico? ¿Costo total mensual/anual, moneda, IVA y renovación?
5. ¿Permiten gráfico derivado en SaaS de pago, multiidioma, Argentina/LatAm/EEUU/UE/China según permiso local? ¿Restricciones de incorporación a informes, muestras, almacenamiento y exportación?
6. ¿Pueden usarse logos/banderas? ¿Licencias adicionales? ¿Atribución requerida?
7. ¿Qué reglas aplican a backups, eliminación al terminar, retención, soporte, SLA y portabilidad?
8. ¿Permiten pruebas de evaluación con datos de producción, comparación técnica y publicación de resultados? ¿Requisitos de sandbox?
9. ¿Qué ocurre con juegos aplazados, datos faltantes, VAR y cambios de fuente?
10. ¿Existe precio separado por histórico, xG, eventos espaciales, suscripciones o acceso desde múltiples usuarios?

No enviar mensajes ni contratar desde este paquete. Claude debe preparar alternativas y Favio decidir.
