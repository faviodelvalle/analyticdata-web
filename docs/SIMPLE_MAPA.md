# AD Analytics en cuatro pantallas: qué se unió y dónde quedó cada función

Estado: versión de prueba, **apagada** para todos. Se enciende en un navegador con `?simple=1` y se apaga con `?simple=0`. Código: `simple.js` y `simple.css`.

## Menú
| | Dueño (cuenta de administrador) | Público |
|---|---|---|
| 1 | Partidos | Partidos |
| 2 | En vivo | En vivo |
| 3 | Mi boleta | Estadísticas (`#prepartido`) |
| 4 | Historial | Más funciones |

Mi boleta e Historial quedan solo para la cuenta del dueño hasta tener respuesta legal.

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
Destacados del analista, constructor de escenarios, análisis detallado, desafío, banca, seguimiento y ROI, rendimiento, análisis guardados, perfil y portal personales, Research Lab. Salen del menú, no son un control de seguridad: quien escribe la dirección las abre igual que hoy, salvo Mi boleta e Historial.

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

## ¿Se cumplen los porcentajes? (`#espejo`, 31-dic-2026)
- Muestra, cada 100 partidos, qué porcentaje dimos y qué pasó. El gráfico, Brier, Wilson y la tabla por liga siguen completos en «Ver detalle técnico».
- «Publicados» dice «Dijimos»; «Reconstruidos» dice «El modelo daba», porque esos porcentajes se calcularon después.

## Reglas de los números
- Los porcentajes son estadística: siempre con «no es una garantía ni una recomendación».
- Las frecuencias observadas van con su base («7 de 10») y separadas de la estimación del modelo.
- Si falta un dato se lee «s/d» o «sin estimación». Mientras carga se lee «Cargando», nunca un cero.
- Dentro de un mismo partido la boleta usa la probabilidad conjunta del modelo, no la multiplicación.
- `window.AD_PORCENTAJES = 'privado'` (o `PORCENTAJES` en `simple.js`) oculta al público los porcentajes del modelo y el registro. Hoy están públicos por decisión del 30-dic-2026.

## Prueba
`BASE=http://localhost:8777 node pruebas/simple_aceptacion.js` (320 a 2560 px, dueño, público, en vivo simulado, captura y versión apagada). Solo Chromium; falta Safari en un iPhone real.
