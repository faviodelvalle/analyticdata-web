# AD Intelligence: IA con información comprobable
El hub no necesita LLM para recopilar datos. Primero conectores deterministas, agregados, reglas y fuente. Después IA opcional.
## Fase cero: automatización sin IA de pago
- construir fact bag por fixture con IDs, valores, unidad, fecha, cobertura, observaciones y fuente; los facts provienen solo de origen autorizado.
- generar relato con plantilla a partir de marcador, estado y métricas disponibles; los datos omitidos se declaran faltantes. Comparación descriptiva con muestras similares, sin inferir causalidad, garantías o estrategias de apuestas.
- Mensajes: "El último dato recibido muestra X", "No hay registro de xG", "En N encuentros observados...". No afirmar "está por ocurrir".
## Fase 1: IA local opcional 
llama.cpp (runtime MIT) permite ejecutar pesos compatibles localmente; revisar licencia de pesos, datos de entrada y hardware. No descargar modelos ni instalar sin revisar entorno. Medir latencia, memoria, precisión factual, idioma y seguridad antes. La IA recibe JSON estructurado con facts autorizados, no acceso amplio a credenciales, red, funciones de pago o datos no licenciados.
Instrucción base: "Redactá una descripción deportiva factual. Usá exclusivamente IDs y facts entregados, especificá corte y fuente. No inventes estadísticas ni expliques un resultado como certeza. Marcá datos faltantes. No recomiendes apuestas, montos o automatizaciones. Devolvé frases con fact_ids. Si no hay evidencia, no afirmes."
## Fase 2: IA API externa si procede
Contrato de privacidad y fuentes, no compartir datos no transferibles, coste por reporte con tope, cache por facts+versión+idioma, aprobación de Favio. Se activa solo si supera baseline determinista en calidad y costo.
## QA de contenido
Comparar números, unidad, entidad, ventana y periodo con fact bag. Validar fuente y presencia de cita/ID. Una coincidencia numérica no basta para validar semántica. No publicar texto si falla; fallback plantilla. Registro inmutable de revisión y prompt/modelo. No confundir predicción con dato observado. Mantener estimación 40/60 separada, no cambiarla por LLM.
## Casos
- Sin presión licenciada: "No hay cobertura del indicador de presión en este encuentro."
- Datos atrasados: "Última observación a las ...; actualización demorada."
- Posesión sin tiros: no deducir superioridad o gol inminente.
- Proveedores discrepantes: mostrar estado en revisión sin resolver artificialmente.
