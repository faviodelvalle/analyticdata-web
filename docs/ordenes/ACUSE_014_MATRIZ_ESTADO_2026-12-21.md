# Acuse de lectura y matriz de estado — Research Lab 014

21-dic-2026. Claude (hilo de órdenes de probabilidad de AD Analytics).

## Acuse
- Leí completo el Research Lab 014 (puntos 1 a 10 y nota de cierre). Queda guardado sin cambios en `RESEARCH_LAB_014_2026-12-20.md`. Suma al conocimiento acumulado (órdenes 001–007, paquete maestro del 18-dic, 10 informes de innovación del 19-dic). No reemplaza nada.
- Informes 008 a 013 de ChatGPT: **no los recibí en este hilo ni están en el repo**. Si existen en la carpeta de Drive de ChatGPT, hace falta que FAVIO los reenvíe para confirmar lectura. No confirmo lectura de lo que no leí.

## Aclaración importante sobre el motor
- **En producción el 1X2 NO es el 40/60.** Desde el 4-dic el 1X2 publicado es el **modelo v2**: Dixon-Coles con peso por tiempo + Elo + momento, combinados con regresión logística multinomial ajustada antes del corte 2025-07-01 (`build/lab_precision.py`, campo `p.m.e`). Brier de validación: v2 0,5971 contra 40/60 0,6025 (4.458 partidos).
- El 40/60 sigue como **referencia declarada y comparación** (modelo A), como pide la 014.
- **Cómo sale el empate (AD-E122):** en el 40/60 el Elo NO usa la expectativa de puntos: se convierte en 1X2 con una tabla de frecuencias reales por tramo de diferencia de Elo (empate observado por tramo). En el v2 el empate sale de la regresión multinomial. En los dos casos el empate es explícito.
- **Normalización:** el 40/60 mezcla dos vectores que ya suman 1 y vuelve a normalizar; el v2 sale de un softmax (suma 1 exacto).

## Hallazgo real: AD-E121 existe en producción
- **Corrección del 21-dic, madrugada (suma, no quita):** la ficha y la boleta YA reconciliaban los goles con el 1X2 v2 (`ADX.jugada.golesModelo`, r = q·t/m). La incoherencia real estaba en otras pantallas que seguían con el Poisson sin ajustar: el análisis del partido (`app.js` pO25, pBTTS, prob), la tabla contra el mercado (`mercado-vs.js`), el "Resultado más probable" (`centro.js`) y los goles dentro de las combinadas (`combinar.js`). En 400 partidos próximos, la diferencia entre pantallas llegaba a 28,8 pp en más de 2,5 (mediana 6,6) y 19,0 pp en ambos marcan (mediana 4,5). Se unifica en la rama `pruebas/goles-coherencia` (PR 38). Lo de abajo describe la matriz de goles antes de reconciliar.
- El 1X2 publicado viene del v2, pero **los mercados de goles (más de 2,5, ambos marcan, marcador) salen de un Poisson aparte** (goles esperados `eh`, `ea`). La matriz de goles y el 1X2 no hablan el mismo idioma.
- Medido sobre 6.264 partidos reales con v2: la diferencia entre el 1X2 de la matriz y el 1X2 publicado tiene **mediana 3,89 pp, p90 7,57 pp, máximo 18,23 pp**.

## Prueba en sombra con datos reales (no promovida)
Herramienta: `herramientas/reconciliacion_sombra.py` (salida `data/modelos/reconciliacion_sombra.json`). Aplica r = q·t_c/m_c con t = 1X2 v2. Malla 0–15, cola máxima fuera de malla 0,00003. Abstenciones por m_c = 0: ninguna. Se evaluaron 4.635 partidos terminados posteriores al corte del v2, en 69 semanas. Los intervalos salen de un bootstrap por semanas, con 1.000 réplicas y semilla fija.

| Métrica (menor es mejor) | Poisson actual q | Reconciliado r | r − q | IC 95 % |
|---|---|---|---|---|
| Brier más de 2,5 | 0,24791 | 0,24769 | −0,00022 | [−0,00047; +0,00001] |
| Brier ambos marcan | 0,24792 | 0,24784 | −0,00008 | [−0,00028; +0,00011] |
| Log loss marcador exacto | 2,93471 | 2,93001 | −0,00469 | [−0,00819; −0,00133] |
| CRPS total de goles | 0,90457 | 0,90418 | −0,00039 | [−0,00080; +0,00001] |

Lectura: r no empeora ninguna métrica medida. Mejora con intervalo que no toca el cero solo en el marcador exacto. En goles y ambos marcan la mejora es mínima y no concluyente. El PIT discreto aleatorizado del total de goles es casi igual entre q y r, con pocos casos en el decil más bajo (390 contra unos 460 esperados), lo que sugiere que el modelo subestima un poco los partidos de pocos goles. Es una pista, no un diagnóstico causal. **No se promueve.** Pasar r a producción requiere la aprobación de FAVIO en tarjeta.

## Matriz de estado (P = propuesto, I = implementado, V = validado con datos reales)

| Ítem 014 | Estado | Evidencia |
|---|---|---|
| Reconciliación r = q·t/m (ad-hybrid-distribution-reconciliation) | I en sombra, V parcial | reconciliacion_sombra.py; tabla de arriba |
| Abstención si m_c = 0 < t_c (AD-E123) | I | contador `abstenciones` |
| Masa de cola registrada (AD-E124) | I | `cola_max_fuera_malla` |
| Medias reconciliadas rotuladas aparte (AD-E125) | I en prueba | PR 38: el panel de goles esperados muestra las del Poisson y, aparte, "Ajustadas al 1X2 del modelo (las que usan los %)". Ej. 567387: 0,84 y 1,41 contra 0,74 y 1,56 |
| PIT discreto aleatorizado (AD-E126, ad-count-calibration) | I en sombra | deciles en el JSON, semilla 20261221 |
| CRPS discreto | I en sombra | idem |
| Energy / variogram score (ad-joint-score-diagnostics) | I en sombra | reconciliacion_sombra v3: energy euclídeo (beta 1) y variogram (p 0,5), fijados antes de mirar. r − q (v2): energy −0,0020 [−0,0036; −0,0003], variogram −0,0018 [−0,0029; −0,0006]. r(v2) − r(40/60): energy −0,0095, variogram −0,0027, IC sin cero |
| Calibración marginal ≠ conjunta (AD-E127) | I | conjunto.js y motor v1.6 ya usan la conjunta de la matriz y Fréchet; no multiplican marginales |
| Comparación con 40/60 como objetivo t | I en sombra | hecho el 21-dic: r(v2) gana a r(40/60) en todas las métricas (ver ampliación) |
| Contrato de distribución (ad-distribution-evidence-contract, 22 campos) | I en sombra | herramientas/distribuciones.py: congelar (solo agrega, checksum, revisión y cadena) y verificar (código 3 si falla). external_timestamp_evidence = null: falta evidencia temporal externa. Falta sumarlo a la rutina de 3 h |
| Panel 4 estados con N, Wilson y ventanas 5/10/20/50/100 | I en buena parte | cumplimiento.js, #prueba y #espejo; O-161 muestra "k de n" sin % con menos de 10 |
| "Sin datos" en vez de 0 %, anulados fuera del denominador | I | motor v1.6 `resuelta`, `muestra` |
| Monte Carlo separado de lo observado | I | motor `errorMC`, simulador aparte |
| available_at posterior al corte rechazado (criterio 11) | I | motor v1.3 `disponibleAntes`, `corteGlobal`; auditoria_fuga.py |
| Snapshots inmutables (criterio 12) | I | ledger.py verificar (cadena de hash) |
| Pruebas responsive y accesibilidad (criterio 15) | I parcial | pruebas Playwright en pruebas/, solo Chromium en la nube |
| Gratuidad, sin cobros ni recomendaciones (criterio 16) | I | todo gratis; sin botones de apuesta |
| Básquet (P3) | P | después de fútbol |
| Exportación real anonimizada con manifiesto | I (12-dic) | export/ad_databank_2026-12-12.zip con sha256; uso interno, los datos de API-Football no se redistribuyen |
| Competidores (punto 7) | P | se suman al registro de investigación; sin afirmar exclusividad (AD-E130) |

Los riesgos AD-E121 a E130 quedan registrados. AD-E121 está **confirmado** en el código actual, en las pantallas que no usaban golesModelo (ver la corrección de arriba y el PR 38). El resto queda pendiente de auditoría o cubierto como se indica arriba.

## Ampliación 21-dic, madrugada (reconciliacion_sombra v2 y goles_sombra v1)
Conjunto emparejado de 4.458 partidos posteriores al corte, con 10 o más partidos previos por equipo.
- **Con el 40/60 como objetivo** (q = Poisson simple, t = 0,4 Poisson + 0,6 Elo por tramos): r también mejora a q. En el 1X2 matricial (−0,0031) y en el CRPS (−0,0017) los IC no tocan el cero. Pero **r con el v2 le gana a r con el 40/60** en todo: 1X2 −0,0058, marcador −0,0199 y CRPS −0,0074, también con IC que no tocan el cero. El 40/60 queda como referencia, como pide la 014.
- **Hallazgo incómodo:** en "más de 2,5" y "ambos marcan", los goles del v2 (con o sin reconciliar) **no le ganan a la frecuencia de la liga**: +0,0011 y +0,0018 de Brier, peor, con IC que tocan el cero. Coincide con lo que ya había mostrado ventanas.py.
- **Candidato que sí le gana:** encoger los goles esperados hacia el promedio de la liga, usando λ' = 0,4·λ del modelo + 0,6·promedio de la liga, con un factor de calibración en línea por liga, y después reconciliar con el 1X2 v2. Lo eligió la primera mitad cronológica (2.317 partidos) y se evaluó una sola vez en la segunda (2.318 partidos, del 7-mar al 20-dic-2026):
  - contra los goles actuales: más de 2,5 −0,0033 [−0,0052; −0,0013], ambos marcan −0,0028 [−0,0047; −0,0011], marcador −0,0045 (con IC que toca el cero);
  - contra la frecuencia de la liga: más de 2,5 −0,0017 y ambos marcan −0,0013, los dos con IC que tocan apenas el cero;
  - calibración de "más de 2,5": todavía se queda corta entre 1 y 3,5 pp en las bandas del 40 % al 70 %, porque en 2026 hay más goles.
  - Por liga mejora en 7 de 9. España (PD) y Francia (FL1) quedan peor, sin significancia.
- **Sensibilidad (goles_sombra v2, solo informativa):** la mejora no depende de un w exacto: con w entre 0,2 y 0,6 queda entre −0,0029 y −0,0033 en más de 2,5 y entre −0,0026 y −0,0028 en ambos marcan. Los IC se sostienen con bloques de 1, 2 y 4 semanas. Por tercios de la prueba mejora en los tres, pero en el último (17-oct al 20-dic) la mejora en ambos marcan casi desaparece (−0,0004), así que hay que seguir midiéndolo.
- **Walk-forward mensual (goles_sombra v3):** cada mes, w y el factor se eligen solo con los partidos anteriores y se evalúa ese mes. En los 8 meses se eligió siempre w = 0,4 con factor. Sobre 2.290 partidos: más de 2,5 −0,0034 y ambos marcan −0,0028 contra lo actual; −0,0016 y −0,0013 contra la frecuencia de la liga. Gana a lo actual en 7 de 8 meses (más de 2,5) y 8 de 8 (ambos marcan). Diciembre en más de 2,5 queda igual (+0,0002).
- **Otros mercados (v3.2):** el candidato no empeora ninguno. Más de 1,5 −0,0027 y más de 3,5 −0,0025, marca el local −0,0015, todos con IC sin cero. Marca el visitante −0,0009, con IC que toca el cero.
- **Medición hacia adelante:** `herramientas/distribuciones.py congelar` ahora guarda también el candidato (ids `fdc:`, tipo `candidato_encogido_liga_reconciliado_1x2`) junto al actual, con la misma hora de corte. Así, cuando se sume a la rutina de 3 h, se podrán comparar los dos con partidos que todavía no se jugaron. `verificar` reconstruye los dos (12 líneas, 0 errores; una copia alterada sale con código 3).
- **Control de fuga (v3.1):** los promedios de la liga y el factor en línea ahora usan solo partidos con kickoff estrictamente anterior (antes entraban algunos de la misma hora). Los resultados no cambian en la cuarta cifra (más de 2,5 −0,0033, ambos marcan −0,0028).
- Estado: **candidato en sombra, no promovido.** Cambiaría los porcentajes de goles que se ven en la ficha, así que necesita la aprobación de FAVIO en una tarjeta. Herramienta: `herramientas/goles_sombra.py`, con salida en `data/modelos/goles_sombra.json`.

## Reentrenamiento del v2 (prueba de deriva, 21-dic)
Se reentrenó el v2 con corte 2026-03-07 (en vez de 2025-07-01) y se comparó contra el v2 congelado en los mismos 2.250 partidos posteriores: Brier 1X2 0,5997 contra 0,6004 (−0,0007). La diferencia es despreciable, así que **no hay deriva** y reentrenar no justifica cambiar producción. Fue una corrida de laboratorio fuera del repo; no se tocó `build/lab_precision.py` ni lo publicado.

## Calibración en línea del 1X2 por liga (21-dic, descartada)
Herramienta: `herramientas/calibracion_liga_sombra.py` (salida `data/modelos/calibracion_liga_sombra.json`). Corrige el 1X2 v2 por liga con lo ocurrido contra lo esperado en los últimos W partidos ya jugados, encogido con peso S. W y S se eligieron en la primera mitad (2.092 partidos, W = 100, S = 400) y se probó una vez en la segunda (2.093 partidos): Brier 0,59862 contra 0,59860 del actual, diferencia +0,00002 [−0,00063; +0,00062]. En el walk-forward mensual mejora solo 2 de 7 meses. **No mejora: se descarta.** El 1X2 v2 no tiene un sesgo por liga que se pueda corregir así; el empate está calibrado dentro de 1 a 4 pp por banda.

## Próximo paso propuesto
1. Sumar el 40/60 como segundo objetivo t en la misma prueba en sombra.
2. Correr la prueba por liga. Si r sigue sin empeorar nada, se le presenta a FAVIO en una tarjeta, con la opción de usar r para los mercados de goles de la ficha.
