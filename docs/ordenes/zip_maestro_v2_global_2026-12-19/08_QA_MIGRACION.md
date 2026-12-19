# Plan aditivo de integración y QA
1. Crear inventario de rutas, componentes, esquema, API, modelos, jobs, tests y usuarios. Registrar estado inicial, hash SHA/commit y checklist manual.
2. Rama nueva; primero flags y catálogo sin cambios en comportamiento existente. Migraciones únicamente de nuevas tablas/columnas compatibles y nullable/default cuando proceda. Backfill optativo con dry run, backup y conteo.
3. Tema AD Atlas opt-in; rutas anteriores sin modificación destructiva. Reusar componentes existentes. Review de Favio antes de activar por defecto.
4. Iteración funcional: catálogo, banderas, fichas, histórica, comparación, auditoría; vivo después de medir cobertura. Billing desacoplado, sandbox y sin producción.
5. Entregar commits pequeños, capturas de antes/después, reporte de fallos, mapa de archivos y rollback por flag. No eliminar módulos por no implementados ni limpiar base.

## Gates de aceptación
- Base original: mismas rutas, datos, credenciales, tablas y pronósticos históricos. Ninguna pérdida. Suite antigua pasa o fallos base documentados; comparar conteo de fixtures, usuarios, predicciones y modelos antes/después.
- Banderas: código especial, null, internacional, URL rota, accesibilidad, país vs idioma, búsqueda con acentos, favoritos persistentes, 360/390 px.
- Datos: null≠0, timestamps, cobertura falsa, duplicados, retraso, corrección, eventos no disponibles, corte temporal, nulos no convertidos en éxitos.
- Estadística: sumas, muestra, ventanas, coherencia de distribuciones, calibración fuera de muestra, registro de fallos. No inventar rendimiento comparativo.
- Móvil/desktop: navegación, zoom 200%, foco, contrastes, no overflow, listas largas, estados vacíos y diferidos.
- Cobros: sandbox solo, webhooks firmados, duplicados, orden inverso, cancelación clara, rechazo de región no aprobada, monedas, impuestos, sin ocultar rubro.
- Seguridad/privacidad: credenciales backend, RBAC, rate limiting, política de datos, autorización de activos y fuentes.
- China: no publicar ni habilitar checkout sin gates legales/contractuales.
- Verificación de diseño: comparar con baseline interno de AD, no buscar copia visual indistinguible de un tercero.

## Checklist de entrega de Claude
- [ ] Reporte de inventario con AD/UI IDs, archivo y estado EXISTE/PARCIAL/FALTA/BLOQUEADO.
- [ ] Diagrama de arquitectura actual y propuesta incremental.
- [ ] PR por fase y migraciones revisadas.
- [ ] Tests ejecutados con resultados reales.
- [ ] Evidencia visual responsive.
- [ ] Plan de desactivación por feature flag y respaldo.
- [ ] Registro de decisiones y dudas para Favio.
- [ ] No declarar implementación terminada antes de verificar.

## Etapas sin tiempos inventados
P0 catalogación y calidad + preservación; P1 UI/estadística original; P2 centro en vivo; P3 internacionalización, pruebas de oferta y cobros sandbox; P4 lanzamiento por territorio aprobado. Estimar horas/costos recién al conocer el repo y cotizaciones.
