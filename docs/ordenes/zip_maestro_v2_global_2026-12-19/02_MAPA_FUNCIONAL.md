# Mapa funcional competitivo — requisitos acumulativos AD
Fuentes: Overlyzer público (O1–O9), BetStudy (B1–B6), capturas. No constituye verificación de rendimiento ni de funciones privadas.
| ID | Ruta o módulo | Función | Implementación AD original |
|---|---|---|---|
| UI01 | Inicio | Agenda, acceso a prepartido/vivo, información de producto | Inicio con selector fecha y país, búsqueda y acceso a auditoría |
| UI02 | Catálogo | País, liga y competición | Jerarquía continente → país → liga → temporada; bandera + nombre |
| UI03 | Vivo | Listado de encuentros simultáneos, estado y cronología | Monitor con rail de competiciones y detalle central, fuente y frescura |
| UI04 | Vivo | Series de actividad de dos equipos, símbolo de evento | Barras divergentes originales por intervalos observados y cronología debajo |
| UI05 | Vivo | Estadísticas de tiros, posesión, córners, tarjetas | Comparativas bilaterales, valores y unidades; null visible |
| UI06 | Vivo | Marcador, fase, minuto | Estado coherente con proveedor; no reloj ficticio |
| UI07 | Vivo | Cinco disposiciones de lista observadas | Vista lista, tarjetas densas, enfoque y escritorio múltiple, propias |
| UI08 | Vivo y pre | Filtros generales y guardados | Filtros descriptivos por competición, fecha, estado, cobertura, métricas y muestra |
| UI09 | Prepartido | Rankings por métrica | Históricos con denominador y fecha de corte |
| UI10 | Prepartido | Comparar próximos encuentros | Muestras y frecuencias separadas de predicción modelada |
| UI11 | Prepartido | Promedios anotado/recibido/total | Comparación a favor/en contra, localía y unidad |
| UI12 | Liga | Clasificación más tabla analítica | Temporada, posición, partidos, ganado/empatado/perdido, GF/GC, GF+GC |
| UI13 | Liga | Desgloses primera/segunda mitad, goles, tarjetas y córners | Columnas configurables, cobertura independiente de cada dato |
| UI14 | Equipo | Forma reciente | 365d, 30d, 10P, 5P; lista de partidos fuente |
| UI15 | H2H | Historial bilateral y localía | Comparador de equipos, rangos temporales y muestra pequeña señalada |
| UI16 | Informe | Resúmenes diarios y por encuentro | Generación basada en hechos AD y plantillas versionadas |
| UI17 | Ajustes | Color de los equipos | Color accesible y marcadores diferenciados |
| UI18 | Ajustes | Eventos visibles | Goles, rojas, amarillas, penales y córners solo si se conocen timestamps |
| UI19 | Ajustes | Idiomas, sonido, preferencias | I18n, silenciar, opt-in de notificaciones de eventos, reinicio |
| UI20 | Cuenta | Condiciones de servicio/suscripción | Portal AD con plan, facturas, cancelación transparente y privacidad |
| UI21 | Auditoría | Diferenciación no verificada en rivales | Predicciones congeladas, calibración, errores y procedencia |
| UI22 | Contexto | Análisis situacional | Alineaciones y descanso con fecha/hora; información ausente explícita |
| UI23 | Países | Agrupación y banderas | Identificación geográfica correcta, sin banderas nacionales falsas en torneos internacionales |
| UI24 | Móvil | Controles compactos | Navegación inferior, filtros en drawer, no hover obligatorio |
| UI25 | Compartir | Resumen de una ficha | Enlace a datos autorizados, sin exportar datos no licenciados |
| UI26 | Calidad | Estado de datos | Monitor de retardo, corrección, nulos y cobertura por campo |
| UI27 | Internacional | Localización | Idioma, zona horaria, moneda, territorio y policy independientes |
| UI28 | Comercial | Oferta por región | Membresía de estadísticas, revisión legal y procesador previa |

## Pantallas a revisar si hay sesión autorizada
Suscripción y acceso, filtros completos, lista de favoritos, opciones de lista, histórico/replay, definición de factores, disponibilidad de xG, comportamiento de preferencias, ayuda y exportación si existe. Documentar observado/logueado/propuesto; nunca afirmar que una función de pago existe sin evidencia. No usar endpoints privados ni automatización masiva. Contrastar diseño móvil y escritorio con estados sin datos.
