# AD: una web, un usuario, múltiples recursos compatibles
Todos los módulos son propuestas aditivas con navegación original, no afirmación de estado real del repo.
| Módulo | Funciones | Primera versión | Extensión futura |
|---|---|---|---|
| AD Home/Atlas | Agenda, países con banderas, ligas, favoritos, búsqueda | catálogo + fixtures actuales | filtros de cobertura |
| AD Live | marcador, tiempo, estado, cronología, datos por equipo | API-Football con fecha/frescura | series pressure autorizadas |
| AD DataBank | temporadas, resultados, formas, clasificación, historial | datos existentes + abiertos permitidos | nuevos territorios/licencias |
| AD Compare | equipos, ligas, H2H, local/visitante, mitades | agregados con denominador | campos avanzados licenciados |
| AD Analytics | análisis prepartido, 365d/30d/10P/5P, 1X2 baseline | conservar motor actual | validación científica, solo con aprobación |
| AD Intelligence | hechos explicados en lenguaje natural, contexto y limitaciones | plantillas deterministas | IA local o API autorizada, sin inventar |
| AD Reports | ficha diaria e histórica, exportación autorizada | hechos y metadatos | formatos bajo permisos |
| AD Lab | metodología, calibración, registro de revisiones | baseline y tests | comparativas de modelos fuera de muestra |
| AD Health | latencia, falta de datos, fuentes, cuota | alertas operativas | métricas integrales de proveedores |
| AD Account | preferencias/idioma/notificaciones de eventos | existente + flags | suscripciones con gates V2 |
## Vista de partido única
Cabecera país, liga, fase, estado, minuto y reloj de fuente. Secciones: resumen, cronología, comparación, tendencias observadas, histórico, alineaciones, metodología y disponibilidad. Una sola URL canónica. No separar usuarios por proveedor ni exigir múltiples cuentas externas. UI nativa con fuente visible y no promesas de inmediatez indebidas.
## Visuales prioritarios
Marcador, goles/rojas/amarillas/sustituciones, tiros, posesión, córners, mitades, tabla de liga, tendencias de equipo, histograma por intervalos basado en eventos disponibles, gráfica original de actividad, indicadores de calidad. Dejar xG, pressure, pases espaciales, mapas de calor y tracking como capacidades optativas sujetas a data. Nunca inventar posiciones o presión calculada a partir de campos incompatibles. 
## Internacional 
Español, portugués, inglés inicialmente; zh-Hans investigación, no comercialización hasta aprobación. Banderas por país y selector de competición, no por idioma. Mismo backend de datos y políticas regionales. Ver V2.
