# AD Analytics en cuatro pantallas: qué se unió y dónde quedó cada función

Estado: versión de prueba, **apagada** para todos. Se enciende en un navegador con `?simple=1` y se apaga con `?simple=0`. Código: `simple.js` y `simple.css`.

## Menú
| | Dueño (cuenta de administrador) | Público |
|---|---|---|
| 1 | Partidos | Partidos |
| 2 | En vivo | En vivo |
| 3 | Mi boleta | Historial (solo el de AD) |
| 4 | Historial | Más funciones |

Mi boleta y Mi historial quedan solo para la cuenta del dueño hasta tener respuesta legal. El perfil sigue arriba.

## Qué se unió
| Pantalla nueva | Reúne | La vista anterior sigue en |
|---|---|---|
| Partidos (`#partidos`, `#inicio`) | Inicio, Partidos, Agenda de hoy | `#inicio-completo`, `#partidos-completa`, `#hoy`, `#calendario` |
| En vivo (`#envivo`) | El monitor en vivo, más una tira con la boleta y el botón para sumar | es la misma pantalla |
| Mi boleta (`#jugada`) | Mi análisis, constructor y carga de capturas | `#jugada-completa`, `#boleta`, `#analisisia` |
| Historial (`#historial`) | Análisis guardados y registros de Mi banca, sin repetir | `#analisis`, `#banca`, `#seguimiento`, `#rendimiento` |
| Más funciones (`#mas`) | Índice único de todo lo demás | cada una en su dirección de siempre |

No se borró ninguna función: todas las direcciones anteriores siguen abriendo.

## Qué no ve el público en «Más funciones»
Destacados del analista, constructor de escenarios, análisis detallado, desafío, banca, seguimiento y ROI, rendimiento, análisis guardados, perfil y portal personales, Research Lab. Salen del menú, no son un control de seguridad: quien escribe la dirección las abre igual que hoy, salvo Mi boleta y Mi historial. Research Lab, modelos, motor y avance están en el grupo «Administrador».

## Seguimiento de la boleta (V18, tarea 4)
- El porcentaje es el de antes del partido, con la fecha de los datos. Se congela al empezar y no cambia con el marcador.
- Durante el partido cada condición dice: pendiente, se dio (falta el final), ya no se da (falta el final), se cumplió, no se cumplió, anulada o no verificable, con fuente y hora.
- No verificable: fue a alargue, las dos fuentes traen resultados distintos, o falta el dato (por ejemplo, córners por tiempo después del descanso).
- No sugiere qué selección quitar, ni montos.
- El recálculo minuto a minuto (`jugada.js`, `envivo.js`) sigue en el código y en la web de siempre; solo lo apaga la versión simple (`ADX.sinVivoCalc`).

## En vivo (V18, tarea 3)
- Un contador, el del título. «Cargando» hasta la primera lectura.
- Vista y filtros plegados también en computadora.
- El índice de ataque se rotula como reparto de actividad, no probabilidad de gol. Sin lecturas no se dibuja.
- Diferencia con la V18: propone Partidos, Mi análisis, Evidencia y Cuenta; se mantuvo el diseño ya aprobado, con En vivo como pantalla propia.

## Historial (V19)
- **Mi historial** (`#historial`, privado): boletas y registros guardados en el navegador del dueño.
- **Historial AD** (`#historial-ad`, público): «Así funciona nuestro modelo» (`#espejo`) y «Partido por partido» (`#prueba`). Los dos historiales nunca se suman.
- «Así funciona nuestro modelo» muestra primero lo publicado. Publicados y Publicados 24 h antes dicen «Estimamos»; Reconstruidos dice «Habría estimado», porque se calculó después. Partidos, acierto, Brier, mejora y barras salen de `calibracion_espejo.json`; los fallos más grandes, del registro. Lo técnico sigue entero en «Ver detalle técnico».

## Ficha del partido (V19)
- `#partido-<id>` y `#ficha-<id>`: Resumen, Estadísticas (incluye la tarjeta de Prepartido) y Probabilidades. La ficha de siempre, con sus 14 secciones, está en `/completa`; los enlaces con sección (`/corners`) abren la completa.
- «De dónde salen estos datos»: estado (definitivo, provisorio, pendiente, anulado, sin confirmar), fuente y fecha, versión del modelo, muestra, incertidumbre y qué falta.
- Probabilidades compara la estimación con la frecuencia observada en estimaciones parecidas, con muestra y margen.
- Si un partido terminó y sus estadísticas quedaron a mitad del juego (goles que no suman el resultado o menos de 300 pases), se avisa y no se muestran como finales.

## Reglas de los números
- Los porcentajes son estadística: siempre con «no es una garantía ni una recomendación».
- Las frecuencias observadas van con su base («7 de 10») y separadas de la estimación del modelo.
- Si falta un dato se lee «s/d» o «sin estimación». Mientras carga se lee «Cargando», nunca un cero.
- Dentro de un mismo partido la boleta usa la probabilidad conjunta del modelo, no la multiplicación.
- `window.AD_PORCENTAJES = 'privado'` (o `PORCENTAJES` en `simple.js`) oculta al público los porcentajes del modelo y el registro. Hoy están públicos por decisión del 30-dic-2026.

## Prueba
`BASE=http://localhost:8777 node pruebas/simple_aceptacion.js` (320 a 2560 px, dueño, público, en vivo simulado, captura y versión apagada). Solo Chromium; falta Safari en un iPhone real.
