# Cambios de AD Analytics

## 2026-12-31 · AD Business Intelligence y cuatro niveles (todo apagado)
- Planes: AD Gratis (Free), AD Plus, AD Pro y AD API para empresas, sin precio publicado, con 10 mercados y descuento por duración preparados. Sin cobros ni botón de pago. Vista previa de AD Plus para el administrador.
- El panel comercial pasa a llamarse AD Business Intelligence: datos reales de un lado y simulador rotulado del otro. El simulador suma Plus y Pro, pagos de 3, 6 y 12 meses, API para empresas, Ganancias estimadas, comparación de precios y cuentas de 120 a 200.000 suscriptores. Los importes siguen solo en la base privada.
- SQL 016 (borrador, sin correr): cada suscripción abre solo lo de su plan; antes cualquiera daba Pro.
- Pruebas: pruebas/rls/planes_local.sh, y ampliadas las de negocio y planes.

## 2026-12-31 · AD Gratis, AD Pro, panel comercial y simulador (todo apagado)
- Planes: AD Gratis y AD Pro, con plazos de 1, 3, 6 y 12 meses y precio por definir. Sin cobros, sin publicidad y sin botón de pago. Se quitaron los precios de referencia viejos.
- modalidades.js: solo el administrador puede mirar la web como la vería cada plan. Los espacios de aviso están vacíos y apagados, y solo existen en Partidos y en la ficha del partido.
- admin-negocio.js: #admin-negocio (métricas reales o N/D, carga a mano con fuente y como confirmada o estimada) y #admin-simulador (todo rotulado como simulación). Solo para el rol admin. Cuentas en negocio-calculo.js, sin importes: los supuestos viven en la base privada.
- SQL 020 (docs/supabase/020_negocio.sql), sin correr: días de actividad, registro del negocio y supuestos. Va después de la 019. Sin correrla, el panel lo avisa y el resto de la web sigue igual.
- cuentas.js marca un ingreso por día y por cuenta para medir activos y retención; «Borrar todos mis datos» también lo borra.
- Paquete V20 de FAVIO: un solo simulador. negocio-calculo.js suma las cuentas de su motor (web, Android y iPhone, devoluciones, tiendas, costo por usuario, tres años) y pruebas/negocio_motor_v20.js comprueba que dan lo mismo. La actividad se guarda por plataforma, retención exacta del día 7 y del día 30. El día se cuenta en hora argentina, no UTC.
- Pruebas: pruebas/negocio_aceptacion.js, pruebas/planes_v8_aceptacion.js y pruebas/rls/negocio_local.sh.

## 2026-12-31 · Vista simple: columnas fijas y En vivo más directo (apagada)
- Partidos: hora, escudo, puesto, forma, goles y estimación en columnas fijas; si falta un dato, su lugar queda vacío.
- La forma de los últimos 5 va como barra, sin %, para que no se lea como probabilidad. "Estimación previa" pasa al título de la columna.
- En vivo: primero el partido y su gráfico; tramos, repetición y datos quedan en "Más de este partido"; estado de los datos, ranking y leyenda, al final. La lista usa las mismas columnas.

## 2026-12-30 · Cuatro pantallas (versión de prueba, apagada)
- simple.js y simple.css: Partidos, En vivo, Mi boleta e Historial, y un índice único con el resto de las funciones. Solo se ve con `?simple=1`; sin eso la web es la de siempre. Mapa en docs/SIMPLE_MAPA.md.
- Mi boleta muestra la estimación de antes de los partidos, con fecha, y qué condiciones se dieron, faltan, se anularon o no se pueden verificar (V18). No recalcula el % en vivo. Solo para la cuenta de administrador.
- jugada.js: una boleta cargada desde una captura quedaba sin % (recalc no completaba el valor que faltaba). Corregido.
- ligas-hoy.js: también se enlazan con nuestra base los partidos de Championship, Eredivisie y Portugal.
- V19 (31-dic, solo en la versión simple): «Así funciona nuestro modelo», Mi historial separado de Historial AD, ficha del partido con Resumen, Estadísticas y Probabilidades y el respaldo de cada dato; laboratorio en el grupo Administrador. `calibracion_espejo.py` suma aciertos y versión del modelo.
- 31-dic: #hoy dice «1 liga» y no «1 ligas».
- Prueba: pruebas/simple_aceptacion.js.

- 2026-12-21 19:50 UTC · Pruebas: `pruebas/ficha_partido_aceptacion.js` ya no se corta en el paso 7 (iPhone) cuando el partido del 8-dic no figura en Inicio; entra por enlace y sigue. Quedan 7 controles que dependen de los datos de API-Football de ese día (cuotas, bajas, jugadores), que ya rotaron: hace falta pasar la prueba a un partido vigente. Sin cambios en la web.

## 2026-12-30 · Análisis IA con AnalyticData (privado, solo admin)
- Nueva página #analisisia, visible solo con la cuenta admin: subir la captura de una boleta, ver el % de que se cumpla con el motor de Mi análisis y llevar lo ganado, lo perdido, el neto y lo que está en juego (Mi banca).
- Boleta larga en dos capturas: se suben juntas o se suma la segunda después; el mismo partido y la misma selección repetidos en el corte cuentan una sola vez (boleta-ia.js v3).
- Las capturas se leen en el dispositivo con el lector gratis y no se guardan ni se publican. Prueba: pruebas/analisis_ia_aceptacion.js (42/42, con lector real).

## 2026-12-30 · Registro público: solo partidos terminados
- herramientas/ledger.py evaluaba cualquier partido con goles cargados: 5 de Premier en juego (19:30Z) entraban con el marcador parcial en #prueba (284 evaluados, Brier 0,6252). Ahora exige st FINISHED, como registro_predicciones.py y calibracion_espejo.py. Universo regenerado: 279 evaluados, Brier 0,6221. Los pronósticos sellados no cambian (verificar OK). Prueba: pruebas/ledger_solo_terminados.py.

