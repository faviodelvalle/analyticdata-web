# Piloto de fuente y calidad
Estado: protocolo, no ejecutado con datos reales.
## Matriz de evaluación
- Muestra 30 partidos autorizados, 5 ligas objetivo (diferentes categorías/geografía según licencia), al menos dos jornadas y horas diversas, corte UTC.
- Para cada sistema: programado/live/final, puntos esperados solo si proveedor lo define, válidos/ausentes/duplicados, latencia de recepción vs timestamp fuente si está, fuente de validación permitida.
- Medir p50/p95 de retraso real solo cuando exista timestamp de origen comparable y relojes sincronizados; si solo hay minuto, medir tiempo entre observaciones, no retraso real. No usar la televisión como reloj absoluto.
- Medir % fixtures con campo, completitud por periodo, contradicciones, minutos no mapeados, divergencias marcador, correcciones, 429 y 5xx, costo por fixture y por día. Separar dato no soportado, error y dato ausente.
- Gates propuestos para discusión: 100% identificación válida o bloqueo; 0 nulos convertidos a cero; 0 secretos expuestos; 0 conflictos sin registro; umbral de completitud/latencia específico de fuente tras confirmación de SLA. No declarar precisión basándose en 30 partidos de piloto.
- Comparación entre proveedores: misma definición, participante y ventana; si métrica distinta, comparar disponibilidad/operación, no igualdad estadística. No usar datos de rivales privados.
## Ensayo de carga
Ejecutar en entorno no productivo: 25/100/300 lectores concurrentes de cache local con carga sintética, 1 colector, perfiles 4G y dispositivo modesto, latencia API interna p95, error rate, cuota y cache hits. Estos son escenarios, no mediciones. Evitar solicitudes a terceros durante stress.
## Estados y pruebas críticas
- Duplicado exacto, corrección, payload vacío, participante desconocido, tiempo añadido, partido pausado, reloj de fuente atrasado, caídas, red móvil intermitente.
- La recuperación de SSE/polling hace snapshot + control de versión. No emitir puntos duplicados ni perder eventos por reconexión.
- UI de error accesible, spinner con tiempo acotado, "última actualización" y "datos parciales".
- Regresión de V2 y baseline: conteos de usuarios, fixtures, predicciones, modelos y rutas, con backup y flags.
## Entregable piloto
Un CSV por fuente y jornada; ficha de cada cobertura; capturas propias de staging; incisos de contrato; costo real; recomendación documentada sin prometer cobertura ni rentabilidad.
