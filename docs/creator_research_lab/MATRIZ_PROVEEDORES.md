# Matriz de proveedores audiovisuales · AD Creator Studio

Versión 1 · 18-dic-2026 · Orden Evolución Integral V3.0 §4–§5. Acumulativa: cada revisión suma, no borra.

**Cómo leerla.** Hay tres estados. «Verificado» es un dato que leímos en la página oficial el 10-dic. «Terceros» viene del informe de ChatGPT o de tablas de intermediarios y todavía no lo verificamos. «Sin datos» quiere decir que nadie lo investigó aún. Ningún proveedor está activo ni contratado: Creator hoy usa solo herramientas propias a USD 0. Los precios son de API comercial, no de suscripciones personales.

**Resumen:** 32 proveedores · 11 con datos verificados (2 solo en parte) · 6 con datos de terceros · 15 sin datos.

| Proveedor | Tipo | API | Costo por segundo | Costo por minuto / voz | Derechos y licencia | Alternativa económica | Estado | Fuente y fecha |
|---|---|---|---|---|---|---|---|---|
| Runway (Gen-4 Turbo, Gen-4.5) | Video generativo | Sí, por créditos | USD 0,05–0,12 | USD 3,00–7,20 | — · Puede haber cargos por resolución, audio y regeneraciones | Wan o LTX propios | Verificado | docs.dev.runwayml.com/guides/pricing · 2026-12-10 |
| Kling AI (3.0, 2.5 Turbo, 4.0) | Video generativo | Sí | USD 0,07–0,235 | USD 4,20–14,10 | — | MiniMax Hailuo (más barato) | Terceros | fal.ai y Runway Dev según el informe de ChatGPT · 2026-12-11 |
| MiniMax Hailuo (H3, 3 Lite) | Video generativo | Sí, vía fal.ai o Runway | USD 0,015–0,03 | USD 0,90–1,80 | — · 480p en la tarifa más baja | — | Terceros | fal.ai y Runway Dev según el informe de ChatGPT · 2026-12-11 |
| Google Veo 3.1 | Video generativo | Sí | USD 0,05–0,40 (0,20 sin audio en fal.ai) | USD 3,00–24,00 | — | Kling o MiniMax | Verificado en parte | Google y fal.ai · 2026-12-10 |
| OpenAI Sora 2 | Video generativo | No (cerrado el 24-sep-2026) | — | — | — · Servicio cerrado | Veo o Kling | Verificado | developers.openai.com · 2026-12-10 |
| Alibaba Wan 2.2 / 3.0 | Video generativo (abierto) | Modelo propio; 3.0 también por API de terceros | 0 + GPU propia (Wan 3.0 por API: USD 0,10) | 0 + GPU (API: USD 6,00) | Apache-2.0 (Wan 2.2) · Necesita ≥24 GB de VRAM | — | Verificado en parte | github.com/Wan-Video/Wan2.2 · 2026-12-10 |
| LTX-Video / LTX-2 | Video generativo (abierto) | Modelo propio | 0 + GPU propia | 0 + GPU | Gratis con ingresos menores a USD 10 M | — | Verificado | ltx.io/model/license · 2026-12-10 |
| LTX Studio | Estudio de video con IA | Sin verificar | — | — | — | — | Sin datos | — |
| Luma AI | Video generativo | Sin verificar | — | — | — | — | Sin datos | — |
| Pika | Video generativo | Sin verificar | — | — | — | — | Sin datos | — |
| PixVerse | Video generativo | Sin verificar | — | — | — | — | Sin datos | — |
| Seedance (ByteDance) | Video generativo | Vía fal.ai (según RemotionAI) | — | — | — | — | Terceros | Política de privacidad de RemotionAI (2-dic-2026), según ChatGPT · 2026-12-11 |
| Vidu | Video generativo | Sin verificar | — | — | — | — | Sin datos | — |
| Gemini Omni 1.2 Flash | Video generativo y edición | Sí, vía fal.ai o Runway | USD 0,07 | USD 4,20 | — · 720p | — | Terceros | fal.ai y Runway Dev según el informe de ChatGPT · 2026-12-11 |
| Adobe Firefly | Imagen y video generativo | Sin verificar | — | — | — · Una suscripción personal no incluye API comercial | — | Sin datos | — |
| fal.ai | Intermediario multimodelo | Sí | Según el modelo (USD 0,015–0,20) | — | — | Replicate | Terceros | Informe de ChatGPT del 11-dic · 2026-12-11 |
| Replicate | Intermediario multimodelo | Sí (sin verificar) | — | — | — | fal.ai | Sin datos | — |
| Hugging Face | Modelos abiertos y alojamiento | Sí (sin verificar) | — | — | Según la licencia de cada modelo | — | Sin datos | — |
| ComfyUI | Orquestador abierto de imagen y video | Propio, por HTTP | 0 + GPU | 0 + GPU | GPL-3.0; usado como servicio no obliga a liberar nuestro código | — | Verificado | github.com/Comfy-Org/ComfyUI · 2026-12-10 |
| ElevenLabs | Voz, doblaje, música | Sí | — | USD 0,04–0,08 por 1.000 caracteres (30 s ≈ USD 0,02–0,04) | — · Clonación solo con consentimiento | Kokoro o Piper (gratis) | Verificado | elevenlabs.io/pricing/api · 2026-12-10 |
| Kokoro-82M | Voz (abierta, en el navegador) | Propio | 0 | 0 | Apache-2.0 | Piper | Verificado | huggingface.co/hexgrad/Kokoro-82M · 2026-12-10 |
| Piper (piper1-gpl) | Voz (abierta, en el servidor) | Propio | 0 | 0 | GPLv3; cada voz con su licencia | Kokoro | Verificado | github.com/OHF-Voice/piper1-gpl · 2026-12-10 |
| HeyGen | Avatares | Sin verificar | — | — | — · Avatares solo autorizados | — | Sin datos | — |
| Synthesia | Avatares | Sin verificar | — | — | — · Avatares solo autorizados | — | Sin datos | — |
| Descript | Edición por texto | Sin verificar | — | — | — | — | Sin datos | — |
| CapCut | Editor | Sin verificar | — | — | — | — | Sin datos | — |
| Canva | Diseño (FAVIO tiene conector) | Conector conectado en este proyecto | — | — | — · Una suscripción personal no incluye API comercial | — | Sin datos | — |
| Figma | Diseño (FAVIO tiene conector) | Conector conectado en este proyecto | — | — | — | — | Sin datos | — |
| DaVinci Resolve | Editor profesional (escritorio) | No es API web | — | — | — | — | Sin datos | — |
| Remotion (biblioteca) | Render programático | Propio | 0 hasta 3 personas | — | Licencia propia: USD 25 por puesto/mes, o USD 0,01 por render con mínimo de USD 100/mes · Exige React | Nuestro motor actual (canvas + FFmpeg) | Verificado | remotion.dev/docs/license/pricing · 2026-12-10 |
| FFmpeg | Render y control de calidad | Propio | 0 | 0 | LGPL; con libx264 el binario es GPL (programa aparte) · H.264 puede tener regalías de patentes | — | Verificado | ffmpeg.org/legal.html · 2026-12-10 |
| Creatomate / Shotstack | Render por API (comparativo) | Sí | — | Creatomate USD 0,84 · Shotstack USD 0,20 (según ReelSDK, que es competidor) | — | FFmpeg propio | Terceros | Tabla de ReelSDK citada por ChatGPT · 2026-12-11 |

**Los 26 campos de la orden** (modelo, versión, resolución, duración máxima, tiempo de generación, calidad, consistencia de personajes, movimiento, audio, español, geografía, política de datos, escalabilidad, integración, etc.) están en [matriz_proveedores.json](matriz_proveedores.json). Lo que no está verificado figura vacío, no estimado.

**Próximas verificaciones, por prioridad:**
1. Kokoro en español (decide la voz gratis de P2).
2. Precios oficiales de fal.ai y Replicate para MiniMax, Kling y Veo (hoy son de terceros).
3. Luma, Pika, PixVerse, Vidu y Seedance: API, precio y derechos comerciales.
4. HeyGen y Synthesia: API y reglas de avatares autorizados.
5. Si las condiciones de Canva y Figma permiten uso comercial desde una web propia.

Mientras no haya una investigación programada, esta matriz se actualiza cuando llega una orden o cuando avanzo con Creator.
