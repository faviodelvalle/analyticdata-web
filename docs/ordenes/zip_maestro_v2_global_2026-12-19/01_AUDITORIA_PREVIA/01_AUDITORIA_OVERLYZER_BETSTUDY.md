# ANALYTICDATA | Auditoría competitiva de Overlyzer y BetStudy
**Fecha de corte:** 19/12/2026 (Argentina) · **Fase 1:** investigación pública documental y cinco capturas suministradas por Favio.  
**Destinatarios:** Favio Delvalle, dirección de AnalyticData; Claude, implementación.  
**Alcance:** funcionalidades, cobertura declarada, datos, UX, riesgos, requisitos, arquitectura y control de calidad. No se inició sesión ni se probaron suscripciones, no se inspeccionó código privado ni se realizaron extracciones masivas. La fase autenticada queda pendiente. Las cifras de los competidores son declaraciones de sus sitios, no auditorías independientes.

## 1. Decisión estratégica
Overlyzer se ha expandido desde el análisis en vivo hacia una suite prepartido; BetStudy ofrece navegación estadística por país, competición, club y encuentro, además de probabilidades públicas y H2H. AD debe construir una suite de inteligencia deportiva original, no duplicar interfaces, ni revender datos de terceros. Mantener el modelo 1X2 vigente (40 % Poisson, 60 % Elo) como baseline versionado, no suponer que esos pesos son óptimos. La diferenciación debe medirse por calidad de datos, explicabilidad, calibración, registro íntegro de errores, experiencia móvil y disponibilidad real.

## 2. Overlyzer: inventario documental
Fuente primaria O1–O8 de la sección referencias.
| Área | Función observada o declarada | AD: decisión |
|---|---|---|
| En vivo | Lista de encuentros concurrentes, minuto, marcador, liga, local/visitante | Centro de partidos con estados y búsqueda |
| Presión | Dos curvas, promedio de encuentro y ventana reciente de diez minutos | Índice original de actividad observada; no llamarlo probabilidad ni afirmar equivalencia |
| Estadística | Posesión, ataques, remates, tiros al arco/desviados, córners, tarjetas | Mostrar solo campos disponibles con fuente y hora |
| Cronología | Goles, tarjetas, córners y penales seleccionables | Eventos verificables; no inventar minuto de córners de totales acumulados |
| Cuotas | Pantalla pública muestra 1X2 anterior y durante el juego | Referencia informativa separada del modelo; comprobar licencia y antigüedad |
| Filtros | Configuración, guardado y reglas predeterminadas; alertas anunciadas | Filtros de investigación transparentes y notificaciones opt-in de eventos/fuentes |
| Rankings | Goles, resultados, mitades, córners, tarjetas y categorías avanzadas; filtros de periodo, fecha y mínimo de partidos | Tabla exploratoria con n, cobertura y periodo |
| Estadística de próximos encuentros | Comparativa de frecuencias por equipo y combinadas | Separar frecuencia histórica de una probabilidad prospectiva |
| Promedios | Comparación de métricas a favor/en contra, incluido xG donde exista | Matriz bilateral con unidad y denominador |
| Tablas de competición | Estadísticas de temporada y división total/local/visitante | Perfiles de liga, tabla adaptable |
| Informes IA | Seis categorías, una muestra gratuita diaria, otras condicionadas a plan | Resumen automático basado en facts propios; no generar picks ni predicciones no verificadas |
| Ajustes | Cinco disposiciones de lista, paletas, estilo, capas de eventos, idioma, sonido, restauración | UI propia, densidad adaptable, preferencias persistentes, accesibilidad |
| Apps | iOS y Android anunciados | Aplicación web adaptable primero |
| Monetización | €19/mes o €49/3 meses en portada; renovación automática declarada | Evaluar membresía de estadísticas e historial; sin contratación automática |

### 2.1 Hallazgos y límites
- Overlyzer anuncia más de 2.000 ligas y competiciones, más de 250.000 usuarios y 500.000 descargas. Registro anterior menciona más de 800 competiciones; otra página más de 1.000. No resolver esa inconsistencia como si fuera cobertura efectiva; pedir catálogo por temporadas, endpoint y campo.
- Su documentación pública describe un factor ofensivo, pero no permite reconstruir de forma verificable sus pesos, denominadores, ingestión o calibración. Una curva de actividad no es una probabilidad de gol.
- El demosite permite visualizar algunos encuentros sin suscripción; no prueba totalidad de datos ni precisión.
- La portada carga escudos desde un dominio de CDN de Sportmonks. Eso no prueba que toda la información, los cálculos o el streaming provengan de Sportmonks. Confirmar con proveedor.
- La página pública de rankings muestra conteos de éxito y n; esto es útil, pero no permite inferir que la frecuencia observada es una predicción calibrada.
- La pantalla de informes menciona categorías 1X2, goles por encima/debajo de 2,5, córners, tarjetas y goles de primera mitad. Que exista una explicación IA no valida una estimación.
- Sus términos, sección 8 (O8), restringen el uso comercial y reproducción de sus datos y activos sin consentimiento escrito. No copiar sus históricos, código, diseños, textos o visualizaciones; construir desde fuente autorizada y documentación propia.

### 2.2 UX observada en captura del usuario
El gráfico de referencia cambia colores de local/visitante, estilo y visibilidad de cinco tipos de eventos. El elemento que interesa es la capacidad de personalizar sin interrumpir el análisis. AD debe proporcionar una composición visual diferenciada: gráfico de barras temporales netas o dos pequeñas series alineadas, etiquetas, patrones además de colores, área de eventos independiente y texto alternativo. No replicar la pantalla.

## 3. BetStudy: inventario documental
| Área | Evidencia pública | AD: propuesta |
|---|---|---|
| Página de entrada | Listado diario con distribuciones 1X2 o goles, enlace a encuentro y competición | Portada de investigación con fuentes, estado y fecha |
| Catálogo | Competiciones nacionales/internacionales, incluyendo Argentina y Paraguay | Directorio continente → país → liga → temporada |
| Ficha de liga | Calendario, resultados, estadísticas resumidas y proporciones de resultado, goles y descanso | Ficha calculada con universo de partidos explícito |
| Ficha de partido | Distribución 1X2, doble resultado, líneas de goles de 1,5 a 5,5, ambos marcan | Motor matemático propio con coherencia cruzada |
| H2H | Selector de dos equipos, historial, forma, condición de localía y resultados | Comparador independiente con antigüedad, muestra y contexto |
| Forma | Últimos seis resultados y listas recientes de hasta diez | Ventanas AD de 365/30 días y 10/5 partidos, sin mezclarlas |
| Intervalos | Tablas de goles cada 15 minutos por equipos y temporada | Histograma de anotados/recibidos, n, reglas para añadido |
| Difusión | Canal Telegram y artículos | Noticias metodológicas opcionales, sin mensajes de presión |
| Idiomas | Inglés, español, francés, portugués y alemán visibles | Español primero; internacionalización estructural |
| Cuenta | Formulario público, edad mínima declarada 18 años, consentimiento y opción de marketing | No se verificó la funcionalidad privada; no replicar captación invasiva |

### 3.1 Auditoría de consistencia de una ficha
En una ficha pública fechada 19/12/2026, el portal muestra las tres probabilidades 1X2 (61%,16%,23%) que suman 100%; las dobles combinaciones publicadas (77%,84%,39%) coinciden aritméticamente con las sumas correspondientes. Las probabilidades de superar umbrales de goles observadas son no crecientes. No es validación de exactitud: los resultados aún pueden ser incorrectos y no sabemos si procedimientos o datos se congelaron antes del partido. Esa comprobación es solo un test de integridad de presentación. En el mismo documento el encabezado de probabilidad a veces muestra el mayor de los dos resultados, no necesariamente el evento que encabeza el apartado. AD debe etiquetar explícitamente a qué evento pertenece cada cifra. Fuente B3.
### 3.2 Limitaciones
- No queda probado por las páginas consultadas qué algoritmo, proveedores, intervalos de confianza, calibración, verificación histórica íntegra o licencias usa BetStudy. No confundir afirmaciones promocionales con auditoría.
- Un H2H de pocos partidos puede reflejar coincidencia; cambio de entrenador, plantel, categoría o sede limita comparabilidad. El H2H debe ser descriptivo y no un ajuste manual arbitrario.
- Un registro gratuito no equivale a derechos de explotación comercial; revisar condiciones antes de cualquier integración.
- Un gráfico de intervalos no debe dividir goles por todos los partidos si la cobertura de eventos es incompleta.

## 4. Auditoría del tercer sitio aportado
Las capturas de apuestas-estadisticas.com muestran un índice editorial, ejemplos anecdóticos de contexto y sesgos, y promociones con cuenta regresiva. El pie se identifica como agregador afiliado. Sus ilustraciones no son prueba documental de los paneles reales. Extraer únicamente conceptos generales: alfabetización estadística, sesgos, importancia de contexto y fuentes. No usar bonos, llamadas a depositar, urgencia artificial o testimonios anecdóticos como evidencia de rendimiento. No se verificaron independientemente las anécdotas de las capturas.

## 5. Matriz de integración priorizada (sin adjudicar rendimiento a competidores)
| ID | Componente AD original | Inspiración | Prioridad | Estado de fuente |
|---|---|---|---|---|
| AD-01 | Catálogo/mapa de cobertura real por liga y campo | Ambas | P0 | API /leagues |
| AD-02 | Ficha de liga y temporada | BetStudy | P0 | /fixtures, /standings |
| AD-03 | Ficha de equipo, 365/30/10/5 y localía | Ambas | P0 | /fixtures |
| AD-04 | Comparador H2H con lista de partidos | BetStudy | P0 | /fixtures/headtohead |
| AD-05 | Distribuciones 1X2 versionadas con archivo público | BetStudy | P0 | Motor AD |
| AD-06 | Tarjetas de calidad, frescura y procedencia | Diferenciación AD | P0 | Metadatos de ingestión |
| AD-07 | Estadísticas por mitades y 15 minutos | Ambas | P1 | /fixtures/events + scores |
| AD-08 | Tabla multidimensional configurable | Overlyzer | P1 | Agregados propios |
| AD-09 | Comparador de promedios por equipo | Overlyzer | P1 | Agregados propios |
| AD-10 | Centro en vivo con cronología de eventos | Overlyzer | P1 | /fixtures?live=all |
| AD-11 | Gráfico de actividad observada | Overlyzer | P1 | Snapshots /fixtures/statistics |
| AD-12 | Marcadores favoritos, filtros guardados | Overlyzer | P1 | Backend AD |
| AD-13 | Configuración de densidad, capas, colores | Overlyzer | P2 | Preferencias propias |
| AD-14 | Informes descriptivos IA verificables | Ambas | P2 | Facts propios |
| AD-15 | Descanso, calendario, alineaciones y bajas | Capturas | P2 | /fixtures, /injuries, /fixtures/lineups |
| AD-16 | Panel público de calibración y fallos | Diferenciación AD | P0 | Predicciones congeladas + resultados |
| AD-17 | Historial de revisiones/estado de datos | Diferenciación AD | P0 | Registro propio |
| AD-18 | Educación estadística y límites | Capturas | P0 | Material original |

## 6. API-Football Pro: capacidad y brechas
A1 documenta estadísticas de equipo por partido, actualizadas cada minuto: tiros, córners, posesión, tarjetas, pases y otros campos. El parámetro half=true dispone de datos desde la temporada 2024 según documentación. La disponibilidad real varía por competición. A2 muestra un ejemplo con expected_goals: verificar campo y cobertura antes de anunciarlo. Las estadísticas acumuladas no representan tracking espacial, presión táctica medida, PPDA ni una secuencia completa de ataques. Ataques peligrosos no figuran en la lista v3 consultada de estadísticas; no fabricarlos. Córners por minuto tampoco se deducen de un contador cuando sube varios a la vez o llega tarde. Para tracking/eventos finos explorar proveedores licenciados y costos solo después de medir cobertura y autorización.

A3 indica 7.500 peticiones/día para Pro, 75.000 para Ultra y 150.000 para Mega; los precios cambian incluso entre página de precios y tutorial. Confirmar en la cuenta de Favio antes de presupuestar. Modelo de cuota: para N partidos de 100 minutos cubiertos a una llamada/minuto, N×100 llamadas solo en estadísticas. 50 partidos = 5.000; 75 partidos = 7.500, sin eventos ni otras tareas. No es capacidad concurrente garantizada; el límite por minuto también importa. Implementar colector único, caché, backoff, presupuesto diario, prioridad por cobertura y control de concurrencia; no multiplicar llamadas por usuarios conectados. Si falta cuota, marcar actualización demorada y nunca interpolar como dato real.

## 7. Plan de validación de competencia y siguiente fase
Antes de contratar, revisar páginas públicas, demo, muestra AI y catálogo. Si Favio elige registrar cuenta, iniciar sesión él mismo, sin enviar contraseñas en chat; aceptar solo condiciones que revise, sin vincular casa de apuestas. Con sesión autorizada, inspeccionar pantallas habilitadas únicamente de forma manual, si los términos lo permiten. Inventario: menús, filtros, búsqueda, columnas, tipos de gráfico, navegación móvil, estados vacíos, preferencias, performance percibida, ayuda y cancelación. Documentar qué es público, autenticado y de pago. No saltar controles ni extraer información de otros usuarios. Solicitar al proveedor cualquier permiso de explotación comercial necesario.

Pruebas de producto propuestas: 10 fichas históricas, 10 fichas prepartido sin anticipar resultados, dos ligas sudamericanas y dos europeas, segmentación por fútbol femenino/juvenil cuando haya cobertura, cinco casos con campos ausentes, duplicados o correcciones. Para comparar precisión, protocolo prospectivo preregistrado y fechas de corte homogéneas; no seleccionar aciertos retrospectivamente, no publicar métricas de competidores si no existe permiso/archivo verificable. Un piloto limitado sirve para QA de flujo, no para afirmar superioridad estadística.

## 8. Referencias verificadas
Fuentes primarias consultadas 19/12/2026. Páginas dinámicas pueden cambiar; las afirmaciones de marketing no están verificadas externamente.
- O1 https://www.overlyzer.com/en — suite, planes y alcance declarado
- O2 https://www.overlyzer.com/es/live — demo, estadísticas, leyenda y cronología
- O3 https://www.overlyzer.com/en/settings — preferencias
- O4 https://www.overlyzer.com/en/prematch — rankings y filtros
- O5 https://www.overlyzer.com/en/prematch/upcoming — próximos encuentros
- O6 https://www.overlyzer.com/en/prematch/match-averages — promedios
- O7 https://www.overlyzer.com/en/prematch/reports — informes IA
- O8 https://www.overlyzer.com/en/terms — términos, sección 8
- O9 https://www.overlyzer.com/es/register — registro y planes; contrastar vigencia con O1
- O10 https://www.overlyzer.com/en/live — explicación de factor ofensivo y filtros
- B1 https://www.betstudy.com/ — catálogo y distribuciones
- B2 https://www.betstudy.com/soccer-stats/ — ligas
- B3 https://www.betstudy.com/prediction/19735078/bayer-04-leverkusen-eintracht-frankfurt/ — ficha sometida a revisión aritmética
- B4 https://www.betstudy.com/es/h2h/ — comparador
- B5 https://www.betstudy.com/soccer-stats/c/argentina/primera-division/ — ejemplo de liga argentina
- B6 https://www.betstudy.com/soccer-stats/c/england/premier-league/d/scores/ — intervalos de anotación
- B7 https://www.betstudy.com/register.php — formulario
- B8 https://www.betstudy.com/login.php — inicio
- A1 https://www.api-football.com/documentation-v3 — endpoints
- A2 https://www.api-football.com/news/post/uefa-champions-league-20262027-sports-data-explained-with-api-football — ejemplo xG y parsing
- A3 https://www.api-football.com/pricing — límites publicados, confirmar plan efectivo
- A4 https://www.api-football.com/news/post/how-to-get-started-with-api-football-the-complete-beginners-guide — tutorial
- U1 cinco capturas aportadas por el usuario; evidencia visual, no de exactitud ni de licencias.
