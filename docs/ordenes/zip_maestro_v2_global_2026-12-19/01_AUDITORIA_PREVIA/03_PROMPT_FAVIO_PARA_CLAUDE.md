# ORDEN DE IMPLEMENTACIÓN · ANALYTICDATA

Claude, te adjunto auditoría de Overlyzer y BetStudy del 19/12/2026 y especificación técnica. Trabajá únicamente sobre AnalyticData. Primero inspeccioná el repositorio, esquema, rutas, modelo 40% Poisson/60% Elo, proveedor API-Football Pro y contratos de datos. No des por hecho que la investigación ha probado la precisión de terceros ni que el código de AD está preparado.

Objetivo: integrar conceptos útiles de producto mediante una implementación original, con datos licenciados y trazabilidad. No copiar UIs, textos, código, bases de datos o fórmulas privadas de terceros. Preservá lo ya funcional; no modifiques producción hasta revisar pruebas.

1. Mapear cada ID AD-01 a AD-18 como existente, parcial, faltante o bloqueado, con archivo/ruta, dependencias, costo de API, pruebas y estimación.
2. Priorizar calidad/cobertura de fuente, fichas de liga y equipos, ventanas 365/30/10/5, H2H con tamaño de muestra, y registro auditable de probabilidades.
3. Implementar panel descriptivo en directo sobre datos realmente disponibles, sin atribuir capacidades de tracking o segundos de refresco que la API no soporta.
4. Separar hechos, agregados históricos, estimaciones y referencias de mercado. Versionar modelos, conservar aciertos y errores, medir calibración fuera de muestra.
5. Diseñar interfaz original, móvil y accesible. Preferencias y filtros propios. No imitar capturas.
6. Elaborar informe IA exclusivamente con hechos trazables, sin cifras inventadas ni garantía.
7. Hacer control de quota, nulos, correcciones, fuga temporal, coherencia probabilística, seguridad y licencias.
8. Entregar plan de cambios, migraciones reversibles, PRs, pruebas y evidencia real. No decir que algo está implementado si no ha pasado pruebas.
9. Registrar como pendiente la evaluación de un panel autenticado de los competidores. No automatizar ingreso ni extraer datos de suscripciones.

Empezá por el diagnóstico del repositorio y la matriz de trazabilidad. Indicá qué ya existe y qué hay que construir. No cambies la identidad visual ni dupliques diseño de los competidores. Entrega primero P0 para revisión de Favio.
