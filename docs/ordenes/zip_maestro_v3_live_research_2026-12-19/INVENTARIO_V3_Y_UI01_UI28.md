# Inventario V3-01 y UI01–UI28 frente al repo (19-dic-2026)

Rama `claude/project-thread-i67v46`, commit base 1ef5585 (PR 21). Revisado por archivo y por pantalla en el navegador de pruebas (Chromium, 320–1440 px). No se tocaron datos, usuarios ni el modelo 1X2.

**Aclaración a la orden:** el 1X2 en producción no es el 40/60, es el v2 (ver MATRIZ_AD01_AD18.md). Queda igual.

## Base (V3-01)
- Proveedor actual: API-Football Pro. La función `vivo-apif` corre cada 1 minuto y procesa 20 partidos por consulta con `/fixtures?ids=`. Las tablas son `vivo_af`, `vivo_af_hist` (fotos por minuto), `vivo_af_correccion`, `vivo_af_version` y `af_control`.
- Pruebas de interfaz: `pruebas/` (Playwright) y `pruebas/actividad_observada_aceptacion.js` (22/22). Las pruebas nuevas están en `herramientas/live_metrics/test_live_metrics.py` (11/11).
- Bandera de producción: `LOTES=true`, `TODAS=true` (guardar todos los partidos en vivo a 0 consultas extra, pendiente de redespliegue). Sportmonks está apagado.

## UI01–UI28
| ID | Estado | Dónde está / qué falta |
|---|---|---|
| UI01 Inicio | PARCIAL | Existe #hoy (ligas-hoy.js) con buscador y filtros. Falta el selector de fecha y de país en el Inicio. |
| UI02 Catálogo | PARCIAL | data/paises.json (171 países) y data/ligas_catalogo.json (1.246 ligas) se generaron hoy. Falta la navegación continente → país → liga → temporada. |
| UI03 Vivo monitor | HECHO | monitor.js (#envivo): tarjetas, país, frescura y fuente al pie. |
| UI04 Series de actividad | HECHO | Gráfico de barras divergentes por minuto con los eventos debajo (monitor.js) y actividad.js en el centro del partido. |
| UI05 Estadísticas | HECHO | Pestaña Estadísticas con el valor de cada lado. Cuando no hay dato se muestra "–", nunca 0. |
| UI06 Marcador, fase y minuto | HECHO | Lo que informa el proveedor, entretiempo incluido. No hay reloj inventado. |
| UI07 Vistas | HECHO | Tarjetas, Ancho, Compacta y Enfoque. Falta una quinta vista, "escritorio múltiple". |
| UI08 Filtros guardados | PARCIAL | País, favoritos, "con estadísticas", orden y búsqueda, guardados en el navegador. Faltan los filtros con nombre. |
| UI09 Rankings prepartido | HECHO | #prepartido, vista Ranking (6 métricas, con n por equipo). |
| UI10 Comparar próximos | HECHO | #prepartido, vista Comparar: frecuencias separadas del modelo. Hoy hay historial para 14 de 51 partidos. |
| UI11 Promedios a favor y en contra | HECHO | #prepartido: a favor, en contra y total, por condición local/visitante. |
| UI12 Tabla de liga | PARCIAL | tablas.js. Falta GF+GC con columnas configurables. |
| UI13 Desglose por mitades | PARCIAL | Hay datos por tiempo en crudo/apifootball/terminados. Falta mostrarlos en la interfaz. |
| UI14 Forma 365d/30d/10P/5P | HECHO | equipo-intel.js (AD-03). |
| UI15 H2H | HECHO | Ficha del partido y previa. Falta marcar cuando la muestra es chica. |
| UI16 Informes | BLOQUEADO | Necesita la clave de API de Claude (AD-14). |
| UI17 Color de equipos | HECHO | Azul y ámbar con contraste AA. actividad.js deja elegir los colores. |
| UI18 Eventos visibles | HECHO | Goles y rojas en el gráfico, todos los eventos en la pestaña, filtros en actividad.js. |
| UI19 Idioma y preferencias | PARCIAL | Hay i18n ES/EN/DE y tema negro (tema.js). Falta el sonido y los avisos opt-in (P3). |
| UI20 Suscripción | BLOQUEADO | Es comercial y necesita decisión de FAVIO. |
| UI21 Auditoría y calibración | PARCIAL | Modelos y precisión (admin-modelos.js, backtest.js). Falta el panel público de calibración (AD-16). |
| UI22 Contexto | PARCIAL | Alineaciones 75 minutos antes en la ficha. Falta el descanso entre partidos. |
| UI23 Banderas | HECHO | Bandera más nombre, con el código de país si la imagen falla. Las copas internacionales salen como "Internacional", sin bandera nacional. |
| UI24 Móvil | PARCIAL | Una columna con navegación inferior y botones de 44 px. Falta pasar los filtros a un panel lateral en el celular. |
| UI25 Compartir | FALTA | |
| UI26 Estado de datos | PARCIAL | Cada tarjeta muestra el estado (al día, demorado, parcial, pausado o sin datos) y hay una auditoría del dato en live-center.js. Falta el panel de cobertura por campo (V3-06 completo). |
| UI27 Localización | BLOQUEADO | Solo investigación (P3). |
| UI28 Oferta por región | BLOQUEADO | Solo investigación y necesita decisión de FAVIO. |

**Resumen:** 14 HECHO, 9 PARCIAL, 1 FALTA y 4 BLOQUEADO (actualizado con el Prepartido). AD-07 (goles por tramos de 15') también está hecho.

## Tickets V3
| ID | Estado |
|---|---|
| V3-01 | Este documento. |
| V3-02 y V3-04 | Contrato neutral y adaptadores (herramientas/live_metrics). API-Football sigue igual y Sportmonks está apagado. |
| V3-03 | Pendiente. Se puede empezar por mapear los ids de API-Football ↔ Sportmonks cuando haya prueba. |
| V3-05 | Ya existe vivo_af_hist con clave id+minuto, más vivo_af_correccion y vivo_af_version. |
| V3-06 | PARCIAL: estado por tarjeta. Falta el panel. |
| V3-07 | HECHO: el gráfico es descriptivo, sin porcentajes falsos, y los huecos de más de 10 minutos quedan vacíos. |
| V3-08 | Necesita autorización (30 partidos con permiso). |
| V3-09 | HECHO. |
| V3-10 a V3-14 | Pendientes. V3-12 (cotizaciones) se hace solo con OK de FAVIO: no se manda ninguna consulta a proveedores. |

## A incorporar sí o sí cuando se pague (FAVIO 19-dic: "mientras todo gratis, pero tené en cuenta lo que tenemos que incorporar sí o sí")
Orden: copiar las funciones de Overlyzer y mejorarlas. Mientras tanto, todo con lo gratis y nada se compra sin su OK.

| Qué | Por qué | Fuente y costo publicado | Mientras tanto (gratis) |
|---|---|---|---|
| Índice de presión por minuto | Es el gráfico central de Overlyzer, siempre lleno | Sportmonks Pressure Index: Starter 29 €/mes (5 ligas) + extra de 9 a 29 €/mes; Growth 99 € (30 ligas) | Índice AD de Ataque + capa de dominio por pases (19-dic) |
| Ataques y ataques peligrosos | Están detrás de la presión y del "factor ofensivo" | Sportmonks (incluido en las estadísticas en vivo de los planes pagos) | No hay equivalente en API-Football |
| xG en más ligas | API-Football lo da solo en algunas | Sportmonks, complemento xG | El xG de API-Football donde existe |
| Cobertura de estadísticas en ligas chicas | Hoy el 25 % de los partidos en vivo tiene estadísticas | Sportmonks Growth/Pro o Sportradar (a cotizar) | Marcador y eventos, con el aviso "Parcial" |
| Mapas de tiros y de calor | Necesitan coordenadas | Opta/Stats Perform, StatsBomb (a cotizar) | No se muestran: nunca se inventan |
| Informes con IA | La "Lectura AD" larga en lenguaje natural | Clave de API de Claude, pago por uso | Lectura AD con plantillas (19-dic) |
