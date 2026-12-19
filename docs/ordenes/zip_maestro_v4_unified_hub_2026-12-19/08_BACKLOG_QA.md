# Tareas V4 incrementales para Claude
| ID | Acción | Criterio |
|---|---|---|
| HUB-01 | Inventario/commit base | no se pierde ningún módulo |
| HUB-02 | Registry de fuentes | licencia/territorio/plan/estado/metric por fuente |
| HUB-03 | Mapping IDs | confirmación fixture, equipo, liga; conflicto bloqueado |
| HUB-04 | Conectores readonly | API existente y adaptadores sintéticos, sin compras |
| HUB-05 | Arbitraje de datos | origen y unidad exactos; no mezclar métricas |
| HUB-06 | Quota guard | límites, reservas, backoff, budget=0 para nuevas compras |
| HUB-07 | Cache y snapshot | misma observación para varios lectores, revisión monotónica |
| HUB-08 | Streaming UI | update desde caché, reconexión/fallback |
| HUB-09 | Atlas global | navegación por país, liga, estado, ficha única |
| HUB-10 | Gráficos | propia UI y accesibilidad, valores observados, huecos |
| HUB-11 | Facts y plantillas | respuestas con evidencias y fallbacks |
| HUB-12 | IA controlada opcional | modelo/hardware/licencia y evaluación previa |
| HUB-13 | Monitor | cobertura, frescura, errores y quota |
| HUB-14 | Experimento free | aplicar protocolo, revisar acceso/términos |
| HUB-15 | Auditoría calidad | tests nulos, duplicados, fuentes, vigencia, permisos |
| HUB-16 | Evaluación comercial | cotización, no compras |
| HUB-17 | Integración V2 global | legal, privacidad, identidad, no habilitar regiones sin revisión |
| HUB-18 | Rollback | flags por módulo, backup, no reset de datos |
Fases: P0 HUB-01 a 07; P1 HUB-08 a 11/13; P2 HUB-12/14/15; P3 HUB-16/17. Rollback transversal. Reusar lo existente y marcar bloqueos, estimar después de inspección.
## Pruebas
- Fuente sin licencia, territorio incorrecto, métrica no disponible, mismatching fixture, unidades distintas, null frente a cero, datos retrasados.
- Selección determinista de primaria autorizada. Si primaria stale, fuente compatible puede aparecer con etiqueta explícita; no cambio silencioso de modelo o índice. Diferencia de definición bloquea fusión.
- Cuota/hora vs cuota/día independientes, requests canceladas, cache compartida, credencial ausente, source flag apagado.
- Páginas 360/390/430px y escritorio, accesibilidad, datos vacíos, sin reflow por vivo, no inventar timestamps.
- Revisión de licencias y terms, no publicar tokens ni datasets de investigación. Regresión del baseline y pruebas previas.
## Evidencia
Laboratorio incluido ejecuta casos sintéticos únicamente. El resto de pruebas se realiza después en staging conectado con autorización real; no afirmar que se ejecutó.
