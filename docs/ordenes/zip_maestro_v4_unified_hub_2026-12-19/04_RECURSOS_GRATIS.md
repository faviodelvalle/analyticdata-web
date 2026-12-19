# Inventario FREE FIRST — qué podemos empezar sin nuevas suscripciones
Fecha de lectura 19/12/2026. Gratis no implica derechos comerciales o capacidad ilimitada. No se han abierto cuentas ni generado credenciales.

## Datos
| Recurso | Oferta pública | Uso propuesto | Límite |
|---|---|---|---|
| API-Football Free | 100 llamadas/día; temporadas limitadas | prueba de conectores, agenda y catálogo | no sostener todos los partidos en vivo |
| API-Football Pro ya existente | 7500/día según publicación | seguir usando cuenta actual si habilitada | no es gratuito pero no sumar otra suscripción |
| Sportmonks Free | 4 ligas: Dinamarca Superliga, Escocia Premiership, dos rotatorias; 180 llamadas/hora; declara no pedir tarjeta | aprender estructura JSON, fixtures, eventos; cobertura puntual según cuenta | no permite elegir ligas sudamericanas ni Pressure Index gratuito |
| Football-data.org Free | 12 competiciones, 10 req/min, resultados retrasados | reconciliación histórica básica y catálogo si autorizado | no usar como feed real-time |
| OpenFootball football.json | repositorio declara CC0, fixtures y resultados JSON | prototipo e históricos con verificación de procedencia | upstream no necesariamente actualizado diariamente; no en vivo |
| StatsBomb Open Data | eventos/lineups históricos seleccionados, 360 algunos partidos, atribución requerida | experimentos de laboratorio con permiso | no licencia abierta automática de redistribución comercial |
| Datos sintéticos controlados | generados por AD para pruebas | desarrollo UI, fallos, límites, regresiones | jamás producción ni predicción real |

## Herramientas de software
- Apache ECharts: Apache-2.0, gráficos web interactivos y módulos selectivos. Si ya hay una librería de calidad, no sustituirla sin beneficio medido.
- PostgreSQL: licencia libre; usar instancia actual si existe, no migrar por capricho. Tablas de observaciones y catálogos aditivas.
- Valkey: BSD-3-Clause para cache y estructuras de datos. No agregar un servidor antes de medir necesidad; RAM/hosting cuestan.
- SSE/EventSource estándar web: envío unidireccional de cambios. No pide una suscripción de software, sí infraestructura.
- OpenTelemetry: instrumentación abierta, debe conectarse a un backend de almacenamiento. No prometer monitoreo infinito sin costo.
- llama.cpp: runtime MIT para inferencia local; los pesos del modelo tienen licencias separadas y el uso consume hardware, energía y operación. No asumir modelo gratuito/comercial sin verificarlo. Primera versión de IA son plantillas basadas en facts, sin tokens ni GPU adicional.
- Testing: Python estándar en laboratorio, pruebas existentes de Claude en producción; browser automation cuando habilitada, Lighthouse/Web Vitals si ya herramientas disponibles.
- Flags i18n: usar idioma y bandera retornada por fuente autorizada según V2; no descargar ni redistribuir escudos de competidores.

## Constancia de acceso
URL de registro Sportmonks https://www.sportmonks.com/football-api/free-plan/ (no se ha registrado usuario). API-Football https://www.api-football.com/pricing. Football-data.org https://www.football-data.org/pricing. No activar trials de pago. Claude puede desarrollar adaptadores con fixtures sintéticos antes de obtener claves. Si Favio aprueba plan gratuito y términos, introducir token en gestor de secretos de backend, nunca en chat/frontend.
