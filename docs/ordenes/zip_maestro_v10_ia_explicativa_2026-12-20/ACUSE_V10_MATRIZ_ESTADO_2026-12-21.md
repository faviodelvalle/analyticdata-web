# Acuse y matriz de estado — ZIP Maestro V10 (IA explicativa verificable)

21-dic-2026. El ZIP llegó el 21-dic a las 02:45 UTC y tiene 145 archivos. Los hashes del manifiesto V10 coinciden todos. La V9 que trae adentro es igual a la que ya estaba guardada. Se agregó solo la capa V10, sin quitar nada, en project files, en `docs/ordenes/zip_maestro_v10_ia_explicativa_2026-12-20/`, junto con el ZIP original. Este repo es público, así que acá va solo este acuse. Tampoco se publica ningún benchmark de competidores.

## Inventario previo (punto 1 de la orden)
- **Informe AD** (`informe.js`, CH-014 a CH-016): ya trabaja con hechos numerados (F1, F2…) que tienen fuente, corte y muestra. Tiene un validador: cada número del texto tiene que estar en un hecho, no admite lenguaje de certeza ni de apuesta, y el 1X2 tiene que sumar 100. También arma el paquete de hechos con su revisión. Se reutiliza tal cual.
- **Lectura AD del En vivo** (`monitor.js`): es texto de plantilla armado directo con los datos, sin ids de evidencia. No se cambió: lo nuevo va debajo y solo se ve con la bandera.

## Estado por punto (P = propuesto, I = implementado, V = validado)

| Punto | Estado | Evidencia |
|---|---|---|
| CH-063: hechos con revisión, available_at ≤ corte, fuente, definición, unidad, derechos y calidad | I (en prueba) | `explica.js`: `hecho`, `ultimos`, `desdeVivo` |
| CH-063: frases candidatas con ids de evidencia; cálculo en código, no en IA | I (en prueba) | `candidatos`: remates al arco, remates y córners |
| CH-066: selector cerrado `{"candidate_ids":[…]}` con respaldo determinista | I | `elegir`; hoy no hay ningún modelo conectado |
| CH-066: adversarios (ids inventados, campos extra, duplicados, JSON roto, más de 1.024 caracteres, sacar el aviso) | I | `pruebas/explica_v10.js` |
| Las 26 pruebas de la referencia | V (sintético) | 31/31: las 26 portadas a JS, más 1 de sha256 y 4 del adaptador En vivo |
| CH-064: "Ver evidencia" con fuente, definición, valores, hora y hechos | I solo con `?explica=prueba` | captura a 390 px sin desborde horizontal |
| CH-064: preguntas rápidas por contexto | I (en prueba, fase 2) | 6 preguntas en el Informe AD, solo con `?explica=prueba`: forma, local y visitante, cruces, qué falta, fuentes y, si el partido terminó, qué pasó con el pronóstico. Responden con los mismos hechos F1, F2…, sin texto libre. Probado a 390 y 1440 px, sin desborde |
| CH-064: PT y chino | P (motor sí, web no) | el motor tiene ES/PT/EN/zh; la web hoy solo ES/EN; el chino necesita revisión nativa |
| CH-065: modelo local (llama.cpp / Ollama / Qwen) | P | sin descargar ni probar, como pide la orden |
| CH-067: puerta de publicación medida | I parcial | `pruebas/v10_puerta.js` sobre 9.413 informes reales: fidelidad 100 %, aislamiento 0, faltantes declarados 100 %, robustez 13/13 salidas inválidas al respaldo, latencia p95 1,8 ms. La utilidad (≥ 85 %) sigue pendiente: necesita evaluadores humanos |
| Derechos por territorio, uso y vencimiento | P | hoy `rights` vale 'approved' para lo que ya se muestra; falta conectar el registro de derechos de la V7 |
| Rollback sin borrar | I | la bandera está apagada por defecto; sacarla deja la web igual que antes |

## Límites declarados
- Ningún texto lo escribe una IA. El modo es siempre "determinista".
- Calidad del dato no es confianza del pronóstico. Una frecuencia con N = 0 devuelve null, no 0 %.
- Un conflicto de revisión frena la frase y muestra un aviso de calidad; no se publica un dato viejo como si fuera actual.
- No se cambió el modelo 1X2 ni sus probabilidades.
- El paso a producción, es decir prender la lectura verificable para todos, lo aprueba solo FAVIO.
