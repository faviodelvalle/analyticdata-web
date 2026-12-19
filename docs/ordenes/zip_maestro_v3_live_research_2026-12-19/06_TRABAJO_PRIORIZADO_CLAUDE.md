# Tickets incrementales para Claude
| ID | Tarea | Aceptación | Riesgo |
|---|---|---|---|
| V3-01 | Auditar repositorio y generar baseline | SHA, rutas, entidades, tests y diferencia cero de datos | no acceso actual |
| V3-02 | Adaptador neutral | API-Football actual sigue funcionando | acoplamiento |
| V3-03 | Registro de mappings de IDs | cada fixture/participante validado, conflicto bloqueado | torneos y equipos homónimos |
| V3-04 | Normalizador pressure sandbox | tests sintéticos, fuente y unidad conservadas | payload real sin validar |
| V3-05 | Persistencia de series | keys por fuente/periodo, revisiones auditables | duplicado/VAR |
| V3-06 | Panel de salud | cobertura, frescura, nulos, rechazos y cuota | mala interpretación |
| V3-07 | Gráfico descriptivo original | series visibles, no porcentaje falso, huecos explícitos | licencia |
| V3-08 | QA de 30 fixtures con permiso | informe real sin selección retrospectiva | comercial |
| V3-09 | Filtros de países | flag y nombre, persistencia, fallback y teclado | activos/licencias |
| V3-10 | Perf y mobile | mediciones, mejoras sin regresión | presupuesto |
| V3-11 | SEO internacional | canonical, hreflang, sitemaps, revisión de rutas | páginas duplicadas |
| V3-12 | Auditoría de contrato y cotizaciones | matrices de liga/field, costos y territorios firmes | proveedor |
| V3-13 | Prueba de internacionalización | idioma distinto de moneda, zona horaria y policy | legal |
| V3-14 | Registro de deuda técnica | decisiones y pendientes con responsable | alcance |
Cada ticket: branch, diff, pruebas, revisión y rollback opt-in. No ejecutar migraciones destructivas, no cambiar producción, no sustituir proveedor actual, no adquirir datos.
## Entregas sugeridas
E1 diagnóstico + V3-02/03/04 aislados; E2 visualización y calidad en staging; E3 piloto autorizado y comparación de proveedores; E4 móvil y SEO; E5 decisión comercial por Favio. Estimar duración solo tras ver repo y disponibilidad de fuente.
