# Plan de aceptación, auditoría y reactivación
Estado: solo documentación. El proyecto está en pausa hasta nueva autorización.
## P1 — Núcleo estadístico
- Intersección con una condición = marginal; A∩A=A; A∩¬A=0; subevento ∩ superevento = subevento.
- Comparar ejemplo 90/95/87%: promedio 90,6667%, producto bajo independencia 74,385%, límites 72–87%. Cualquier estimación fuera de límites falla.
- Ejemplo 5 grupos del anexo: total 32,35211928% y complemento 67,64788072%. Al sumar una condición, probabilidad conjunta no aumenta manteniendo modelo y datos.
- Cero, uno, nulo, contradicción, duplicado, líneas con devolución, evento cancelado, doble conteo, grupo vacío y fechas en distinta zona horaria; no mostrar infinito como cuota utilizable. Mostrar origen y supuestos.
## P1 — Cumplimiento y auditoría
- 392 sí +108 no =500, media 80%, observado 78,4%, desvío -1,6 pp. Agregar pendientes/anulados no modifica denominador de liquidados, pero se informa. 79.200 de 100.000 simulaciones debe conservarse como dato separado. Un n=0 no presenta 0% como evidencia.
- Probar inmutabilidad de snapshots, resultados corregidos con versiones, deduplicación, separación temporal entrenamiento/test, ausencia de filtración del futuro, registros reproducibles, calibración comparada con baseline.
- Definir criterios de promoción por modelo y liga antes de evaluar; no fijar umbrales de precisión inventados.
## P1 — Diseño responsive
- Probar a 320, 360, 390, 430, 768, 1024, 1280 y 1440 px, orientación vertical/horizontal, zoom 200%, nombres largos, traducción y equipos sin escudo. Verificar sin solapamientos, scroll horizontal global, texto ilegible o botones inaccesibles. Contraste AA como objetivo; teclado y lector de pantalla. Comprobar estado vacío, carga, error, partido sin datos, resultados pendientes.
- Revisar detalle de partido, constructor, vista resumen/desplegable, historial, panel de capital, panel admin, rol no autorizado. Los mockups no acreditan pruebas.
## P1 — Integridad y protección
- Confirmar procedencia/fecha/licencia; bloquear datos no autorizados. RBAC, auditoría, privacidad y permisos por usuario.
- Verificar que un objetivo alcanzado o límite de pérdida/exposición/tiempo no amplía automáticamente límites, que las pausas actúan dentro de la herramienta y que no se sugieren recuperaciones ni incrementos de importes.
## P2 — Producto y comercio
- Inicialmente todas las vistas gratuitas. Arquitectura de planes con bandera desactivada, sin cobros. Medir calidad, uso y costos antes de decidir.
- Integrar fútbol, después validar básquet en silo de datos; otros adaptadores cuando sean viables.
## Orden de ejecución posterior a autorización
1. Inventario del repositorio y habilidades existentes, esquema y licencias.
2. Núcleo de eventos y cálculos con tests.
3. Registro inmutable DataBank, calibración y cohortes.
4. Constructor y UI responsive.
5. Panel usuario/administrador, datos y gobernanza.
6. Piloto, feedback, métricas y correcciones.
7. Ampliación multideportiva y evaluación de planes.
No se hizo una revisión del código ni una validación real de predicciones en esta consolidación.
