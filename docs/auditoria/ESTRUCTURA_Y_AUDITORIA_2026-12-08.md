# Orden maestra del 8-dic-2026: auditoría, estructura y navegación (fases 1 a 3)

Versión de prueba: artifact ANALYTIC DATA, versión 237 (https://claude.ai/artifact/Ff7bQ3uCiC4sDKBdgECSBj).
Código: rama `claude/project-thread-ltmkk0` de analyticdata-web.

## 1. Auditoría (fase 1)

| # | Hallazgo | Estado |
|---|---|---|
| A1 | `motor-probabilidad.js` pisaba `ADX.prob` (la función del modelo) con un objeto. Rompía **Strategy Lab** (#estrategias, error de JavaScript), los niveles FAN (`nivel.js`), las probabilidades que se guardan en la cuenta (`cuentas.js`) y el panel 360 de la portada vieja. | Corregido: `ADX.prob` vuelve a ser función y conserva los métodos del motor. |
| A2 | El menú lateral de Analytics tenía 17 enlaces sin orden y le faltaban 9 secciones (Mi análisis, Mi banca, Seguimiento, Mi cuenta, Roles, En vivo, Destacados, Modelos, Fuentes): solo se llegaba desde tarjetas sueltas. | Corregido: menú en 4 grupos con 25 secciones. |
| A3 | Encabezado de escritorio deformado: botón «Volver» de 300 px y «Modo: producción» partido en dos renglones, por reglas globales `.tx` y `.lg` de otro módulo. | Corregido. |
| A4 | Mi análisis exigía cuenta, contra el punto 9 (modo invitado). | Corregido: invitado usa el simulador e importa; guardar pide cuenta y conserva lo armado. Mi banca, Mis análisis y Seguimiento siguen pidiendo cuenta. |
| A5 | Partido duplicado en Destacados: «AEK Athens - Galatasaray» (calendario de The Odds API) y «PAE AEK - Galatasaray» (football-data.org). | Abierto: hay que unir los nombres de las dos fuentes (DataBank, claves de partido). |
| A6 | Villarreal-Sabah, Viking-Feyenoord y AEK-Galatasaray sin estimación (falta historia de un equipo en la base). Se muestran «Sin estimación», no se inventa nada. | Limitación de datos. |
| A7 | «Importar análisis» existe dentro de Mi análisis → Cuotas vs % AD, por partido. No hay todavía un importador de un ticket completo con varias imágenes que detecte plataforma, partidos y cuota total. | Parcial (fase 6). |
| A8 | SQL 004, 005 y 006 de Supabase sin correr: sin eso no hay historial en la nube ni en vivo automático. | Requiere a FAVIO. |
| A9 | Firefox y Safari reales no se pueden probar en la nube (solo Chromium). | Requiere prueba en el iPhone y la PC. |

## 2. Qué cambió

- **Portada (HOME corporativo)**: «Una empresa. Tres divisiones.», árbol AnalyticData → 1 AD Analytics, 2 AD Tactical, 3 AD Creator Studio (para qué sirve cada una, qué tiene y botón Entrar), AD DataBank abajo como infraestructura compartida (no como cuarta división), «Qué nos diferencia» y «Nuestra metodología» (datos con fuente, modelos propios, validación histórica, IA para explicar). La portada larga anterior sigue en «Presentación completa» (#portada-detalle). Árbol vertical en celular, con dos columnas internas en tablet y ramas lado a lado en computadora.
- **AD Analytics**: menú por grupos (Explorar, Analizar, Mi espacio, Cuenta con perfil, roles, planes y ayuda) y «Volver a AnalyticData» arriba. Barra inferior del boceto: Inicio · En vivo · Partidos · Simulador · Mi panel.
- **Inicio de AD Analytics**: primero los accesos Simulador, Importar análisis y Mi panel; después la Champions League de la jornada (en vivo primero, hora local, escudos, 1 X 2 del modelo o «Sin estimación», fuente y hora de los datos); el mapa «Todo AD Analytics» al final.

## 3. Champions League de hoy

Calendario de football-data.org (API oficial, plan gratis), datos al 08/12/2026 00:19 UTC: jornada 6 de la fase de liga, 9 partidos el martes 8 y 9 el miércoles 9, todos reales (ninguno de demostración).

## 4. Pruebas

- `pruebas/estructura_aceptacion.js` (nueva): 18/18 en la rama y en la versión 237. Incluye 320, 375, 390, 480, 768, 1024, 1280, 1440, 1920 y 2560 px y celular horizontal, sin desborde.
- Pruebas de los otros hilos, sin romper nada: Mi análisis 16/16, Cumplimiento 27/27, Multimercado V4 22/22, motor 8/8.

## 5. Archivos

Nuevos: `estructura.js`, `estructura.css`, `pruebas/estructura_aceptacion.js`, este informe. Modificados: `index.html`, `cuentas-v2.js` (modo invitado en #jugada), `motor-probabilidad.js` (A1).

## 6. Cómo probarlo en el iPhone

1. Abrí https://claude.ai/artifact/Ff7bQ3uCiC4sDKBdgECSBj
2. Portada: tenés que ver el árbol 1-2-3 y AD DataBank abajo. Tocá «Entrar a AD Analytics».
3. Inicio de Analytics: arriba Simulador, Importar análisis y Mi panel; abajo los partidos de Champions de hoy con hora de Argentina.
4. Tocá Simulador en la barra de abajo sin iniciar sesión: tiene que decir «Modo invitado». Armá un ejemplo y tocá «Guardar análisis»: te lleva a ingresar y, al volver, el análisis sigue.
5. Tocá el botón de tres rayas (arriba a la izquierda): ves todas las secciones por grupo y «Volver a AnalyticData».

## 7. Próximo (fases 4 a 10)

Unir el partido duplicado (A5), importador de ticket completo (A7), modalidad A de expansión rápida en el listado, y la prueba completa con resultados de esta noche.
