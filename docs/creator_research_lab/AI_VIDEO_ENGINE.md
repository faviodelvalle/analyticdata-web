# AD Creator Studio · AI Video Engine: diagnóstico, licencias, arquitectura, presupuesto y cronograma

Research Lab de Creator · 10-dic-2026 · Orden: docs/ordenes/ORDEN_CREATOR_AI_VIDEO_ENGINE_2026-12-10.md
Cuando un dato no se pudo comprobar en la fuente ese día, dice **(no verificado)**. No es asesoría legal.

## 1. Resumen
- **P0 hecho.** Auditoría funcional en iPhone, Android, tablet y PC antes de tocar nada: 13 de 13 controles OK, exportación incluida. La transcripción sigue necesitando voz real.
- **P1 hecho (v135).** «Video automático de 30 s» (#creator-auto) y generador sin intervención tools/creator_auto_mp4.js. Primer MP4 real: 30,00 s, 720×1280, H.264 + AAC, 0,98 MB, verificado con ffprobe. Costo USD 0.
- **La referencia pedida no es un estudio de video.** https://remoto.nuevaia.com/ es «NuevaIA Remoto», un agente que crea sitios web, apps, tiendas, informes e imágenes. En la página no aparecen generación de video, plantillas de video, 3D, UGC, narración ni exportación de video. Sí hay dos ideas útiles en sus términos (nuevaia.com/terminos): créditos mensuales de IA que se ajustan al costo del proveedor, y un agente de WhatsApp Business. La empresa no figura (razón social «[PENDIENTE]»; ley colombiana).
- **Estrategia recomendada.** Motor propio (canvas + Three.js) con plantillas programáticas a costo 0. La IA generativa paga queda como opción, detrás de un estimador de costo y de la aprobación de FAVIO.

## 2. Diagnóstico técnico (lo que ya existe)
| Paso del flujo pedido | Estado hoy en Creator |
|---|---|
| Investigación y datos | Datos reales de partidos (football-data.org, API-Football), Knowledge Bank y ADX de Analytics y Tactical |
| Guion | Por reglas, sin IA paga: pedido escrito o dictado, 7 pasos del criterio táctico, marcador de afirmaciones con fuente |
| Storyboard y escenas | Escenas editables una por una (portada, datos, racha, pizarra 2D, 3D Three.js, video propio con dibujos, fotos, texto, cierre) |
| Narración | Voz propia grabada o subida. **Falta**: voz sintética con licencia (P2) |
| Música | **Falta**: biblioteca con derechos |
| Subtítulos | Sí, en el video y en .srt |
| Edición | Editor por escenas con deshacer, versiones y plantillas propias. **Falta**: línea de tiempo multicapa profesional |
| Render y exportación | En el navegador (canvas + MediaRecorder): MP4 H.264 en Safari y Chrome; MP4 VP9 o WebM donde no hay H.264. En el servidor: Playwright + FFmpeg a H.264 |
| Derechos | AD Rights Intelligence por material y control antes de exportar |
| Proyectos | Guardado en el navegador. **Falta**: cuentas y nube (P6) |

## 3. Licencias y costos
| Tecnología | Licencia / uso comercial | Costo | Decisión |
|---|---|---|---|
| Three.js | MIT | 0 | **Usar** (ya está en ADX.visual) |
| FFmpeg | LGPL; con libx264 el binario es GPL. Usado como programa aparte en el servidor no obliga a liberar nuestro código. H.264 puede tener regalías de patentes en productos comerciales | 0 | **Usar** en el servidor |
| Mediabunny (WebCodecs) | MPL-2.0 (no verificado) | 0 | **Evaluar** para MP4 H.264 en el navegador sin servidor |
| Remotion | Gratis hasta 3 personas. Más grande: US$25 por puesto/mes, o US$0,01 por render con mínimo de US$100/mes. Exige React | 0 hoy | **No por ahora**: habría que reescribir el editor en React |
| Blender | GPL; lo que se renderiza es del autor y se puede usar comercialmente | 0 | **Usar** offline para clips 3D realistas (PC de FAVIO) |
| Whisper / whisper.cpp / transformers.js | MIT (no verificado hoy) | 0 | **Usar** para subtítulos automáticos (P2) |
| Kokoro-82M (kokoro-js) | Apache-2.0, en el navegador | 0 | **Candidato n.º 1 de voz gratis** (falta verificar si tiene español) |
| Piper (piper1-gpl) | GPLv3 desde v1.3; cada voz con su licencia | 0 | Plan B de voz, en el servidor |
| ElevenLabs | API US$0,04–0,08 por 1.000 caracteres; música US$0,15/min | 30 s de voz ≈ US$0,02–0,04 | Solo con OK de FAVIO |
| Coqui XTTS-v2 | Solo no comercial (también las salidas) | — | **Descartar** |
| MusicGen | Pesos CC-BY-NC | — | **Descartar** |
| Stable Audio 3 (abierto) | Gratis con ingresos < US$1M/año; el audio es del usuario | 0 + GPU | Evaluar más adelante |
| ComfyUI | GPL-3.0; usado como servicio por HTTP no obliga a liberar nuestro código | 0 + GPU | Opcional, backend futuro |
| FLUX.1 schnell / dev | schnell Apache-2.0 (no verificado hoy); dev no permite servirlo comercialmente | 0 + GPU | Solo schnell |
| Runway (Gen-4 Turbo, Gen-4.5) | API por créditos | US$0,05–0,12 por segundo | Solo con OK |
| Kling 3.0 | API | ~US$0,09–0,17 por segundo | Solo con OK |
| Google Veo 3.1 | API | US$0,05–0,40 por segundo | Solo con OK |
| Wan 2.2 | Apache-2.0; ≥24 GB de VRAM | 0 + GPU | Opción propia si hay GPU |
| LTX-2 | Gratis con ingresos < US$10M | 0 + GPU | Opción propia |
| HunyuanVideo | No aplica en UE, Reino Unido ni Corea | — | **Descartar** |
| OpenAI Sora 2 | Cerrado el 24-sep-2026 | — | **Descartar** |

Fuentes: remotion.dev/docs/license/pricing, ffmpeg.org/legal.html, blender.org/support/faq, github.com/OHF-Voice/piper1-gpl, elevenlabs.io/pricing/api, huggingface.co/hexgrad/Kokoro-82M, github.com/coqui-ai/TTS/discussions/4145, MusicGen model card, github.com/Comfy-Org/ComfyUI, bfl.ai/legal/non-commercial-license-terms, docs.dev.runwayml.com/guides/pricing, github.com/Wan-Video/Wan2.2, ltx.io/model/license, developers.openai.com (Sora 2).

## 4. Repositorios candidatos
1. three.js (MIT): escenas 3D y reconstrucciones.
2. Mediabunny (MPL-2.0, no verificado): MP4 H.264 en el navegador.
3. kokoro-js + Kokoro-82M (Apache-2.0): voz gratis en el navegador.
4. piper1-gpl (GPLv3): voz en el servidor.
5. whisper-web / whisper.cpp: subtítulos automáticos.
6. ComfyUI (GPL-3.0): backend opcional de imagen y video.
7. Wan 2.2 (Apache-2.0): video generativo propio.
8. LTX-2 (Community License): video generativo propio.
9. FLUX.1 schnell (Apache-2.0): fondos y storyboards.
10. Remotion (licencia propia): referencia de arquitectura.

## 5. Arquitectura propuesta
Un solo motor y cinco módulos encima. Nada se borra: los módulos reorganizan lo que ya funciona.
- **Motor (AD Motion Engine + ADX.visual):** proyecto en JSON → escenas → render en canvas/Three.js → exportación. Dos salidas: navegador (MediaRecorder o WebCodecs) y servidor (Playwright + FFmpeg) para producción automática.
- **Servicios intercambiables con estimador de costo:** voz (propia → Kokoro → Piper → ElevenLabs), subtítulos (Whisper), música (biblioteca con derechos → generada), imagen y video generativo (FLUX schnell, Wan o LTX propios → Runway, Kling o Veo por API). Cada servicio declara licencia, costo por uso y si necesita aprobación.
- **Módulos:**
  - **AD Sports Studio:** lo actual de fútbol, el video automático de 30 s y los datos de Analytics y Tactical.
  - **AD Social Studio:** formatos 9:16, 1:1 y 16:9, texto para publicar y exportación por red.
  - **AD Animation Studio:** pizarra 2D, 3D y animaciones reutilizables de ADX.visual.
  - **AD Business Studio:** plantillas de publicidad, emprendimiento y educación (ya hay 4 generales).
  - **AD Professional Editor:** el editor actual y, en fase 2, la línea de tiempo multicapa.
- **Más adelante (P6):** cuentas y proyectos en Supabase (ya existe), créditos con estimación previa e historial, planes, y WhatsApp Business (pedido → video).

## 6. Presupuesto
- **P0 a P5 con el camino recomendado: USD 0.** Navegador, Three.js, FFmpeg, Kokoro o Piper, Whisper, plantillas propias, y GitHub Actions o la PC de FAVIO para el render automático.
- **Opcional, solo con aprobación:**
  - Voz ElevenLabs ≈ US$0,02–0,04 por video de 30 s.
  - Video generativo por API ≈ US$1,5–12 por cada 30 s generados.
  - GPU propia para Wan o LTX: a cotizar (no verificado).
  - Remotion: solo si el equipo pasa de 3 personas.
  - WhatsApp Business: costo por conversación de Meta (a cotizar, no verificado).

## 7. Cronograma propuesto (por etapas; cada una se publica y se prueba antes de seguir)
| Etapa | Qué | Depende de |
|---|---|---|
| P1 ✓ | Video automático de 30 s en MP4 | — |
| P2 | Voz sintética gratis (Kokoro, si tiene español; si no, Piper) dentro del video automático; subtítulos desde la voz con Whisper; reemplazar una escena del video automático sin rearmar todo | OK de FAVIO para sumar una voz sintética, rotulada como tal |
| P3 | 6 a 8 animaciones 2D y 3D reutilizables con ADX.visual (transiciones, contadores, cancha 3D, gráficos) | Hilo AD Visual Engine |
| P4 | Video automático con reconstrucción táctica (pizarra «C · Simulación ilustrativa» o eventos reales) y estadísticas de jugador | Datos de Tactical y DataBank |
| P5 | Business y Social Studio: publicidad, clase y emprendimiento con el mismo motor | — |
| P6 | Cuentas, créditos, estimador de costo, historial, planes y WhatsApp | Decisiones comerciales y de pago de FAVIO |

## 8. Decisiones que necesita FAVIO
1. ¿Tenés otro link de referencia de video? remoto.nuevaia.com no hace video.
2. ¿Aprobás probar una voz sintética gratis (Kokoro o Piper) para P2? Se rotula «voz sintética», nunca reemplaza tu voz sin que lo pidas y no se clona ninguna voz.
3. Lo pago (ElevenLabs, Runway, Kling, Veo, GPU) queda apagado hasta que lo autorices.
4. Para ChatGPT: este documento está listo para pegarle y que lo audite.
