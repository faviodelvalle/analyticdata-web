# Plan unificado de AD Creator Studio (12-dic-2026)

Une tres órdenes de FAVIO sin quitar nada:
- **A** · AI Video Engine (10-dic): docs/ordenes/ORDEN_CREATOR_AI_VIDEO_ENGINE_2026-12-10.md
- **B** · Orden Maestra 3.0 (12-dic 12:01, reenviada 12:18 igual): docs/ordenes/ORDEN_CREATOR_STUDIO_3_0_2026-12-12.md
- **C** · Evolución Integral V3.0 (12-dic 12:25, 41 puntos): docs/ordenes/ORDEN_CREATOR_EVOLUCION_INTEGRAL_V3_0_2026-12-12.md

Leyenda: **Validado** = probado con Playwright/ffprobe (solo Chromium en la nube; iPhone real pendiente). **Implementado** = en la web, sin prueba en dispositivo real. **Propuesto** = documentado, sin código. **Falta** = no empezado. **Espera a FAVIO** = necesita decisión, material o pago.

## 1. Las fases de C sobre las prioridades de B

| Fase de C (§38) | Prioridades de B (§11) | Estado |
|---|---|---|
| F1 Prototipo funcional: guardado, voz, video, transcripción, guion, storyboard, importar, AD Analytic, exportación | P0, P1, P3 | Validado en Chromium salvo transcripción en Safari (sin Whisper, se escribe a mano) |
| F2 Producción asistida: editor multicapa, narración, subtítulos, imágenes, animaciones, render, miniaturas | P2, P4 | Parcial: subtítulos, 15 plantillas, voz propia en el video automático (v138), miniatura. Falta voz sintética (espera OK), música autorizada |
| F3 Proveedores: clips IA, motor multimodelo, costos, presupuestos | P2/P4 (voz e IA) | Propuesto: arquitectura en AI_VIDEO_ENGINE.md §4. Nada pago sin OK |
| F4 Inteligencia deportiva avanzada: Tactical, 2D, 3D, estadísticas | P4 | Parcial: pizarra 2D, 3D ADX.visual, datos reales de Analytic con fuente |
| F5 Plataforma universal: YouTube, educación, historia, empresas, multiformato | P5, P6 | Parcial: video sin partido desde texto (v137), 16:9 y 9:16 a la vez. Falta investigación automática de temas (necesita IA de texto) |
| F6 Comercialización: créditos, suscripciones, rentabilidad | P8 | Falta. Espera a FAVIO |

## 2. Los 41 puntos de C, uno por uno

| § | Tema | Estado | Qué hay / qué sigue |
|---|---|---|---|
| 1 | Orden fundamental (sumar, no quitar) | Vigente | Norma «no borramos nada de lo viejo» |
| 2 | Sports Creator y Universal Creator con un solo motor | Implementado (v140) | #creator-auto con dos entradas, «Deportes» y «Tema libre», sobre el mismo motor |
| 3 | Investigación permanente de NuevaIA | Implementado (manual) | NUEVAIA_INVESTIGACION_2026-12-11.md. Confirmado: «NuevaIA Remoto» es un agente de webs/tiendas. Programada: espera a FAVIO |
| 4–5 | Departamento y matriz de proveedores (26 campos) | Implementado v1 (18-dic) | MATRIZ_PROVEEDORES.md + matriz_proveedores.json: 32 proveedores, estado de verificación y fecha por fila. Faltan datos de 15 |
| 6 | Motor multimodelo (económico/equilibrado/profesional/máximo/manual) | Propuesto | Hoy solo hay modo económico (todo propio, USD 0) |
| 7 | Conector con Analytic, Tactical, DataBank, Probabilidad, SimLab, Live | Parcial | Resultado, descanso, racha, métricas y fichas con fuente. Faltan alineaciones, sustituciones, xG por partido y probabilidades en el video |
| 8 | Videos deportivos automáticos por tipo de contenido | **En curso (v139)** | Siguiente paso del motor: elegir tipo de contenido en el video automático |
| 9 | Opinión personal del creador | Implementado | Escenas de opinión vacías hasta que el creador escribe; no se atribuyen frases (v137). Rótulos dato/estimación/simulación/opinión |
| 10 | De la idea al video (17 pasos) | Parcial | Idea → guion → escenas → voz → subtítulos → vista previa → exportar funcionan. Falta storyboard visual y selección de imágenes |
| 11 | Universal Creator por temas | Parcial | Texto libre sin partido. Faltan asistentes por tema |
| 12 | Editor de guiones | Implementado | Versiones, teleprompter, 7 pasos, duración estimada. Falta corrección ortográfica y mejora narrativa (necesita IA de texto) |
| 13 | Voice Studio | Parcial | Grabación, recorte, volumen. Falta voz sintética (espera OK), limpieza de ruido, transcripción en iPhone |
| 14 | Corregir grabar video, idea, guardado, transcripción | Validado en Chromium | Auditoría 13/13 en 4 perfiles (10 y 12-dic). **Falta prueba de FAVIO en iPhone** |
| 15 | Generación de clips por proveedores | Propuesto | Arquitectura modular en §4 del informe. Nada activado |
| 16 | Image Studio | Parcial | Miniatura y fotos propias. Generación de imágenes: proveedores pagos, espera OK |
| 17 | Banco de medios con licencias | Parcial | Mi biblioteca con origen y derechos. Falta Pexels/Pixabay/Wikimedia |
| 18 | Tactical Video Engine | Parcial | Pizarra 2D con momentos; 3D. Rótulo «Simulación ilustrativa» |
| 19 | Editor multicapa | Implementado | Línea de tiempo con 5 pistas, capas, cortar/duplicar/mover escenas |
| 20 | Producción combinada (no todo con IA cara) | Implementado | Es el enfoque actual: datos, animación, voz y subtítulos a USD 0 |
| 21 | Reutilizar en Shorts/Reels/TikTok | Implementado (v141) | 16:9 y 9:16 a la vez, y «Clips cortos»: un video largo en clips verticales de hasta 60 s con su tramo de voz |
| 22 | YouTube Intelligence | Parcial | Texto para publicar, títulos. Sin promesas de vistas |
| 23–24 | Costos y optimizador | Parcial (v140) | Costo estimado visible antes de crear (USD 0 hoy) y guardado en el proyecto. Falta el optimizador con precios reales |
| 25–26 | Modelo económico de NuevaIA y simulador de rentabilidad | Falta | Solo con precios públicos verificables |
| 27–29 | Créditos, modalidades A–D, planes | Falta | No se activan cobros. Espera a FAVIO |
| 30 | Panel de FAVIO | Parcial | Consola #admin tiene pestaña Creator. Faltan costos y proveedores |
| 31 | Panel del usuario | Implementado | Inicio, nuevo proyecto, grabar, escribir, importar, editar, exportar, guardar |
| 32–33 | Identidad visual y Mobile First (8 anchos) | Validado | Las pruebas pasan a 320, 375, 390, 430, 768, 1024, 1440 y 1920 desde v139 |
| 34 | Seguridad y derechos | Vigente | Sin claves en el frontend, sin clonación de voz, escudos fuera del video |
| 35 | Esquema de datos (21 tablas) | Propuesto | Hoy todo vive en el navegador (IndexedDB). Las tablas van con Supabase cuando FAVIO lo apruebe |
| 36 | 19 SKILL.md | Falta | Se proponen de a 3 para que FAVIO las guarde |
| 37 | Investigación diaria programada | Espera a FAVIO | Se le preguntó el 12-dic |
| 39 | Pruebas obligatorias | Ver CHANGELOG | Cada versión anota qué se probó y qué no |
| 40 | 18 entregables | En curso | 1–4 en AI_VIDEO_ENGINE.md §1 y §9; 5 en §4; 6 en NUEVAIA_*; 15 en CREATOR_STUDIO_CHANGELOG.md |

## 3. Orden de trabajo (sin gastar)
1. Motor deportivo por tipo de contenido (§8) en el video automático.
2. Estimación de costo visible (USD 0 hoy) y registro por proyecto (§23).
3. Matriz de proveedores de 26 campos (§5), solo con datos oficiales y fecha.
4. Entrada separada Sports / Universal (§2, §31).
5. Corte de video largo en clips (§21).
Con OK de FAVIO: voz sintética (§13), investigación diaria (§37), proveedores de clips e imágenes (§15–16), Supabase para el esquema (§35).
