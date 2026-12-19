# Sistema visual original: AD Atlas / AD Analytics
**Dirección aprobada por Favio:** moderna, seria, oscura, internacional, legible; banderas protagonizan navegación. No replicar el diseño de competidores. Los tokens son propuesta para revisión, no sustitución de marca que ya exista.

## Composición
- Escritorio ≥ 1200: cabecera de búsqueda/fecha/usuario, rail izquierdo de países y favoritos, columna central de encuentros y panel contextual de detalle. El panel central usa agrupación geográfica y filas de datos, no reproducciones idénticas de las tarjetas de Overlyzer.
- Tablet 768–1199: rail colapsable, detalle debajo o lateral.
- Móvil 360–767: cabecera breve, chips horizontales de países favoritos con bandera + código, selector agrupado, fichas compactas, detalle en pantalla completa, navegación inferior Agenda/Explorar/En vivo/Auditoría/Perfil. No forzar 3 columnas.
- Primera visita: por defecto mostrar país escogido o favoritos existentes; no inferir nacionalidad por idioma ni obligar a compartir ubicación.
- Densidad: cómoda, compacta, estudio; respetar zoom 200%. Fila con bandera, país/torneo, visor de estado, equipos, marcador, hora, icono favorito. Evitar animaciones llamativas o colores de certeza.
- Fuente UI: sistema o fuente con licencia aprobada; cifras tabulares. Texto tamaño base 14–16 px, controles táctiles objetivo 44px, títulos 20–28px, contraste AA.
- Fondo #0B111B, tarjetas #152332, cian #00C5D4, azul #638BFF, texto #F1F5F9. No utilizar estos tokens si contradicen un sistema ya aprobado: añadir tema nuevo detrás de feature flag y conservar el anterior.
- Gráfico AD propio: barras opuestas de actividad observada por tipo de métrica y tiempo, eje claro y carril independiente de eventos timestamped. Sin inventar valores, hueco para falta de muestra. Etiquetas y formas además de color. No utilizar curva suavizada si el dato son snapshots discretos.
- Estados: programado, en curso, descanso, finalizado, pospuesto, suspendido, sin cobertura, retrasado, desconocido. Diferenciar estado de partido y estado de fuente.

## Banderas: integración de primera clase
Fuente oficial API-Football v3: GET /countries incluye name, code, flag. GET /leagues incluye country y logo de liga, más temporadas y coverage. Consumir la URL flag real devuelta; no inferir rutas desde nombres traducidos.
- Documenta CDN https://media.api-sports.io/flags/{country_code}.svg. Puede haber códigos especiales GB-ENG o discrepancia entre ejemplos, por lo que siempre usar flag retornada y mantener código original.
- Guardar país original, identificador interno estable, provider_code nullable, flag_url nullable, display_name_i18n, region_key, status, source, fetched_at. Vincular league.country mediante mapping revisado, no por traducción aproximada.
- Argentina 🇦🇷, Paraguay 🇵🇾, Brasil 🇧🇷, Uruguay 🇺🇾, Chile 🇨🇱, Colombia 🇨🇴, Perú 🇵🇪, Ecuador 🇪🇨, Bolivia 🇧🇴, Venezuela 🇻🇪; EE.UU. 🇺🇸, China 🇨🇳, México 🇲🇽, España 🇪🇸. Emoji de esta lista solo referencia conceptual, el render usa activos autorizados.
- Selecciones/clubes internacionales: icono globo original, etiqueta "Internacional"/"CONMEBOL"/"UEFA" según catálogo aprobado. No confundir país anfitrión, nacionalidad de club, federación y alcance competitivo. No inventar bandera si dataset devuelve null.
- Ligas GB-ENG/GB-SCT/GB-WLS/GB-NIR: respetar distinción proveedor, no sustituir silenciosamente banderas.
- Flag de 24×16px o 28×18px, bordes suaves, object-fit contain, espacio reservado. Texto visible siempre. Si falla CDN, inicial ISO + texto; no recargar en bucle. Alt vacío decorativo si texto adyacente aporta identificación.
- Cachear catálogo conforme a licencias, allowlist de origen, no ejecutar SVG remoto como HTML, CSP, fallback local neutral. Revisar derechos de cada logo (el API no concede todos los derechos de marcas).
- Banderas indican países/competiciones; idiomas se muestran por autónimo (Español, Português, English, 简体中文), no con banderas.
- Filtros múltiples geográficos permiten marcar favoritos y persistir IDs; seleccionar país actualiza liga válida, URL compartible y cantidad de encuentros realmente disponibles.

## Matriz visual de entregas
Diseñar y revisar capturas de 390×844 y 1440×900 para agenda, ficha de partido, ajustes de gráfico, tabla estadística, país, preferencias y estados vacíos. Presentar a Favio antes de cambiar tema global. Ver prototipo conceptual HTML incluido; no es la pantalla de producción.
