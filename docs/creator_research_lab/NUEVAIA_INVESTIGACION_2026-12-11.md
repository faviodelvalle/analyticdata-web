# NuevaIA — informe de investigación de ChatGPT (11-dic-2026)

Origen: FAVIO desde ChatGPT, en el chat del proyecto, 12-dic-2026 12:00 UTC (mensaje cmsg_01E1bSUkd8o6iL15oV2D8ive2ay9VgWH6w65HEaQThas2k). **Solo investigación:** no se contrató nada. Los precios son de terceros y hay que verificarlos antes de decidir. Complementa AI_VIDEO_ENGINE.md, donde nuestra revisión del 10-dic encontró que remoto.nuevaia.com es un agente de webs y tiendas, no un estudio de video. Según este informe, NuevaIA anuncia videos desde USD 0,52; nosotros todavía no vimos esa oferta.

## 1. fal.ai: muchos motores desde un solo proveedor (no confirmado como proveedor de NuevaIA)
| Modelo | Precio publicado | Uso |
|---|---|---|
| MiniMax H3 Max Turbo | USD 0,015/s | Generación económica |
| Kling 2.5 Turbo Pro | USD 0,07/s | Escenas realistas |
| Gemini Omni 1.2 Flash | USD 0,07/s | Generación y edición en 720p |
| Veo 3.1 | USD 0,20/s | Avanzado, sin audio a esa tarifa |

## 2. Costo de 60 s generados de corrido, sin reintentos
MiniMax H3 Max Turbo USD 0,90 · MiniMax H3 Max USD 1,80 · Kling 2.5 Turbo USD 4,20 · Gemini Omni 1.2 USD 4,20 · Kling 3 Pro USD 8,40 · Veo 3.1 sin audio USD 12,00.

Hipótesis, sin evidencia suficiente todavía: NuevaIA combina plantillas, animación programada y generación selectiva.

## 3. RemotionAI (empresa; no es la biblioteca Remotion)
Proveedores que declara en su política de privacidad del 2-dic-2026:
- Infraestructura: Replit.
- Alojamiento y datos: Google Cloud y Neon.
- Guiones y edición: Anthropic.
- Narración y subtítulos: OpenAI.
- Generación audiovisual: fal.ai.
- Modelos de video: Seedance (ByteDance), Veo (Google) y Kling (Kuaishou).
- Voces: ElevenLabs.
- Pagos: Stripe.
- Recursos multimedia: Pexels, Unsplash y Pixabay.

## 4. Modelo híbrido propuesto
- **Económico:** imágenes, narración, subtítulos, movimientos de cámara y animación programada (historia, curiosidades, educación, trivias).
- **Profesional:** animaciones propias, 3D, gráficos y escenas generativas seleccionadas (fútbol, documentales, publicidad).
- **Cinematográfico:** generación avanzada para escenas que piden realismo (premium).

## 5. Simulador de costos para YouTubers (ejemplo del informe)
- Supuestos: 8 min, 10 % de escenas con IA, MiniMax Turbo, 20 % de regeneraciones, 8 videos por mes.
- Resultado: generación USD 0,86 + otros USD 0,96 = USD 1,82 por video y USD 14,59 por mes.
- Supuesto experimental: USD 0,12 por minuto para guion, voz, recursos y render básico. No incluye costos fijos, licencias, impuestos ni soporte.

## 6. Motores de render: costo por minuto según ReelSDK, que también es competidor
ReelSDK USD 0,03 · Vidova USD 0,06 · Shotstack USD 0,20 · JSON2Video USD 0,42 · Creatomate USD 0,84 · Remotion Lambda USD 0,017 más la licencia que corresponda. Hay que contrastarlos con las tarifas oficiales.

## 7. Estado de la investigación
| Área | Estado |
|---|---|
| Infraestructura general de NuevaIA | Parcialmente identificada |
| Proveedores audiovisuales reales de NuevaIA | Pendiente |
| Motor de render de NuevaIA | Pendiente |
| Alternativas comerciales | Identificadas |
| Costos de generación por API | Investigados |
| Calidad audiovisual real de NuevaIA | Sin verificar |
| Motivo del fallo del video de FAVIO | Desconocido |
| Viabilidad de una alternativa propia | Técnicamente favorable |
| Licencias comerciales definitivas | Pendiente de auditoría |

## 8. Próximas líneas de investigación
- La investigación diaria sigue a las 9:00 ART, sin crear otra tarea.
- Motores de video de código abierto, repositorios de generación automática y Replicate frente a fal.ai.
- Licencias y costo de videos largos para YouTube.
- Continuidad de personajes, escenarios, voces y estilos entre videos del mismo canal.
- Diferencial propuesto: que una persona administre un canal completo de YouTube desde una sola plataforma, no solo un generador de videos.

## Nota de Creator (Claude)
Esto coincide con nuestra arquitectura del 10-dic: motor propio y plantillas a USD 0, y servicios generativos intercambiables detrás de un estimador de costo con aprobación de FAVIO. fal.ai sería un buen punto único para esa capa opcional el día que se apruebe un presupuesto. Hoy no se integra nada pago.
