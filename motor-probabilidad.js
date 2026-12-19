/* AD PROBABILITY ENGINE v1 · motor de probabilidad separado del deporte (orden de FAVIO, 7-dic-2026 20:45 ART:
   "construir una arquitectura universal, con modelos especializados por deporte").
   Acá solo va la matemática que sirve para cualquier deporte. Lo propio de cada deporte (goles, córners, puntos, sets)
   vive en su módulo y le entrega probabilidades a este motor. Hoy el único módulo es fútbol (jugada.js, combinar.js, riesgo.js).
   Funciones puras, sin pantalla, sin datos de usuarios. */
(function (raiz) {
  'use strict';
  /* probabilidad conjunta de acontecimientos INDEPENDIENTES, paso a paso: cuánto queda y cuánto baja con cada uno */
  function conjunta(P) {
    let a = 1;
    return P.map((p) => { const antes = a; a *= p; return {agrega: p, anterior: antes, conjunta: a, baja_puntos: 100 * (antes - a), baja_relativa: antes > 0 ? (antes - a) / antes : 0, complementaria: 1 - a, cuota_teorica: a > 0 ? 1 / a : null}; });
  }
  /* distribución de aciertos (Poisson-binomial) y "al menos k de n" */
  function aciertos(P) {
    let d = [1];
    for (const p of P) { const n = new Array(d.length + 1).fill(0); d.forEach((v, i) => { n[i] += v * (1 - p); n[i + 1] += v * p; }); d = n; }
    return d;
  }
  function alMenos(P) { const d = aciertos(P), o = []; let acc = 0; for (let k = d.length - 1; k >= 0; k--) { acc += d[k]; o[k] = acc; } return o; }
  /* p = 0 (o nulo) no tiene precio finito: se devuelve null = "no disponible", nunca Infinity (paquete maestro 18-dic, §6) */
  const cuotaJusta = (p) => (p > 0 && p <= 1 ? 1 / p : null);
  const implicita = (cuota) => (cuota > 1 ? 1 / cuota : null);
  /* margen de la casa de un mercado completo (suma de implícitas − 1) y probabilidades sin margen (normalización simple) */
  function margen(cuotas) {
    /* una cuota decimal válida es > 1; con cualquier otra (0, 1, nula, texto) el margen no se puede calcular (error E4 del 19-dic) */
    if (!Array.isArray(cuotas) || !cuotas.length || cuotas.some((c) => !(Number(c) > 1))) return {margen: null, sinMargen: null, motivo: 'cuota no válida (debe ser mayor que 1)'};
    const s = cuotas.reduce((a, c) => a + 1 / c, 0); return {margen: s - 1, sinMargen: cuotas.map((c) => 1 / c / s)};
  }
  /* v1.5 (plan de 90 días, semana 4; informe 04 del 19-dic): tres formas de sacar el margen de un mercado COMPLETO.
     proporcional p=q/Q · Shin (Clarke, Kovalchik e Ingram 2017; z por bisección hasta que sumen 1) · potencia p=q^k (k por bisección).
     Ninguna da la probabilidad verdadera: es una referencia para comparar, no una verdad. Con Q<1 (sin margen o mercado anómalo)
     Shin y potencia no se aplican y se informa el motivo; nunca se inventa un valor. */
  function biseccion(f, a, b, tol = 1e-12, it = 200) { let fa = f(a); for (let i = 0; i < it && b - a > tol; i++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
  function sinMargenMetodo(cuotas, metodo = 'proporcional') {
    const base = margen(cuotas); if (base.margen == null) return {metodo, p: null, parametro: null, motivo: base.motivo};
    const q = cuotas.map((c) => 1 / c), Q = q.reduce((a, x) => a + x, 0);
    if (metodo === 'proporcional') return {metodo, p: q.map((x) => x / Q), parametro: {Q}, motivo: null};
    if (Q < 1 - 1e-12) return {metodo, p: null, parametro: {Q}, motivo: 'suma de implícitas menor que 1: mercado anómalo, no se aplica ' + metodo};
    if (Math.abs(Q - 1) <= 1e-12) return {metodo, p: q.slice(), parametro: metodo === 'shin' ? {z: 0} : {k: 1}, motivo: null};
    if (metodo === 'shin') {
      const pz = (z) => q.map((x) => (Math.sqrt(z * z + 4 * (1 - z) * x * x / Q) - z) / (2 * (1 - z)));
      const z = biseccion((z) => pz(z).reduce((a, x) => a + x, 0) - 1, 0, 0.999999);
      return {metodo, p: pz(z), parametro: {z}, motivo: null};
    }
    if (metodo === 'potencia') {
      let hi = 2; while (q.reduce((a, x) => a + x ** hi, 0) > 1 && hi < 1e3) hi *= 2;
      const k = biseccion((k) => q.reduce((a, x) => a + x ** k, 0) - 1, 1, hi);
      return {metodo, p: q.map((x) => x ** k), parametro: {k}, motivo: null};
    }
    return {metodo, p: null, parametro: null, motivo: 'método desconocido'};
  }
  const margenMetodos = (cuotas) => ['proporcional', 'shin', 'potencia'].map((m) => sinMargenMetodo(cuotas, m));
  /* cuota justa de una apuesta que puede devolverse (empate en hándicap asiático o total exacto): valor esperado 0
     ⇒ pGana·(O−1) = pPierde ⇒ O = 1 + pPierde/pGana. Sin pGana > 0 no hay precio finito: null. */
  const cuotaJustaPush = (pGana, pPierde) => (pGana > 0 && pPierde >= 0 && pGana + pPierde <= 1 + 1e-9 ? 1 + pPierde / pGana : null);
  /* v1.6 (plan de 90 días, semana 6): combinar selecciones 1X2 de uno o varios partidos SIN incoherencias.
     Dentro de un partido las selecciones son conjuntos de resultados (1, X, 2, 1X, 12, X2): se intersecan, así que un duplicado
     no cuenta dos veces, "1 y 1X" vale P(1) (anidada) y "1 y 2" vale 0 (contradictoria). Entre partidos distintos se informa la
     estimación con independencia (supuesto, rotulado) y el rango de Fréchet, que vale con cualquier dependencia.
     Se abstiene (p: null + motivo) si falta la distribución de un partido o no suma 1 (±0,01). */
  const SEL1X2 = {'1': [0], X: [1], '2': [2], '1X': [0, 1], '12': [0, 2], X2: [1, 2]};
  function combinar1X2(piernas) {
    if (!Array.isArray(piernas) || !piernas.length) return {p: null, motivo: 'sin selecciones'};
    const por = new Map();
    for (const g of piernas) {
      const s = SEL1X2[String(g.sel).toUpperCase()];
      if (!s) return {p: null, motivo: `selección desconocida: ${g.sel}`};
      const d = g.p1x2;
      if (!Array.isArray(d) || d.length !== 3 || d.some((x) => !(x >= 0 && x <= 1)) || Math.abs(d[0] + d[1] + d[2] - 1) > 0.01) return {p: null, motivo: `distribución 1X2 no válida en el partido ${g.partido}`};
      const prev = por.get(g.partido);
      if (prev && prev.d.some((x, i) => Math.abs(x - d[i]) > 1e-9)) return {p: null, motivo: `dos distribuciones distintas para el partido ${g.partido}`};
      const inter = prev ? prev.set.filter((k) => s.includes(k)) : s.slice();
      por.set(g.partido, {d, set: inter, sels: [...(prev ? prev.sels : []), String(g.sel).toUpperCase()]});
    }
    const partidos = [...por.entries()].map(([id, v]) => {
      const p = v.set.reduce((a, k) => a + v.d[k], 0) / (v.d[0] + v.d[1] + v.d[2]);
      const unicas = [...new Set(v.sels)];
      return {partido: id, resultados: v.set.map((k) => '1X2'[k]).join('') || '∅', p, contradictoria: !v.set.length, duplicadas: v.sels.length - unicas.length, anidada: unicas.length > 1 && v.set.length > 0};
    });
    const P = partidos.map((x) => x.p), indep = P.reduce((a, x) => a * x, 1);
    const rango = P.length > 1 ? [Math.max(0, P.reduce((a, x) => a + x, 0) - (P.length - 1)), Math.min(...P)] : [P[0], P[0]];
    return {p: indep, supuesto: P.length > 1 ? 'independencia entre partidos distintos (no medida)' : 'un solo partido: exacta', rango_frechet: rango,
      partidos, contradictoria: partidos.some((x) => x.contradictoria), cuota_teorica: indep > 0 ? 1 / indep : null, motivo: null};
  }
  /* sin evidencia de cómo se relacionan dos acontecimientos, P(A y B) solo se puede acotar (cotas de Fréchet) */
  const frechet = (pa, pb) => [Math.max(0, pa + pb - 1), Math.min(pa, pb)];
  /* cotas de Fréchet para N acontecimientos (anexo del paquete maestro): máx(0, Σp − (N − 1)) ≤ P(todos) ≤ mín(p) */
  const frechetN = (P) => (P && P.length ? [Math.max(0, P.reduce((a, p) => a + p, 0) - (P.length - 1)), Math.min(...P)] : null);
  /* una estimación conjunta coherente tiene que caer dentro de esas cotas */
  const dentroDeFrechet = (P, conjunta, tol = 1e-9) => { const f = frechetN(P); return !!f && conjunta >= f[0] - tol && conjunta <= f[1] + tol; };
  /* P(X = k) de Poisson por recurrencia: sirve también con λ = 0 (P(0) = 1), sin el NaN de la forma logarítmica (error E5) */
  function poissonPmf(lam, K) { const o = []; if (!(lam >= 0)) return null; let t = Math.exp(-lam); for (let k = 0; k < K; k++) { o.push(t); t *= lam / (k + 1); } return o; }
  /* frecuencia histórica con intervalo de Wilson al 95 % y aviso de muestra chica */
  function muestra(k, n, z = 1.96) {
    if (!(n > 0)) return {f: null, ic: null, chica: true};
    const f = k / n, d = 1 + (z * z) / n, c = (f + (z * z) / (2 * n)) / d, m = (z * Math.sqrt((f * (1 - f)) / n + (z * z) / (4 * n * n))) / d;
    return {f, ic: [Math.max(0, c - m), Math.min(1, c + m)], chica: n < 20};
  }
  /* calidad de una probabilidad frente al resultado (para validar cada fuente o variable nueva) */
  const brier = (p, y) => (p - y) * (p - y);
  const logLoss = (p, y) => -(y ? Math.log(Math.max(1e-12, p)) : Math.log(Math.max(1e-12, 1 - p)));
  /* ---- orden 002 (9-dic-2026): probabilidad condicional, tablas de contingencia, agrupaciones y calidad de simulación ---- */
  /* P(A y B) = P(A) × P(B|A). Si no hay P(B|A) medida, se informa el producto como hipótesis de independencia y las cotas de Fréchet. */
  function condicional(pa, pb, pbDadoA) {
    const fr = frechet(pa, pb), ind = pa * pb;
    if (pbDadoA == null) return {conjunta: null, independiente: ind, supuesto: 'independencia (hipótesis, sin medir)', frechet: fr};
    const c = pa * pbDadoA; return {conjunta: c, independiente: ind, supuesto: 'condicional medida', frechet: fr, coherente: c >= fr[0] - 1e-12 && c <= fr[1] + 1e-12};
  }
  /* tabla 2×2: ab = A y B, aNoB = A sin B, bNoA = B sin A, ninguno */
  function contingencia(ab, aNoB, bNoA, ninguno) {
    const n = ab + aNoB + bNoA + ninguno; if (!(n > 0)) return null;
    const nA = ab + aNoB, nB = ab + bNoA, pA = nA / n, pB = nB / n, pAB = ab / n;
    const den = Math.sqrt(nA * (n - nA) * nB * (n - nB)), phi = den > 0 ? (ab * ninguno - aNoB * bNoA) / den : null;
    const hal = [ab, aNoB, bNoA, ninguno].some((x) => x === 0) ? 0.5 : 0, or = ((ab + hal) * (ninguno + hal)) / ((aNoB + hal) * (bNoA + hal));
    const seLog = Math.sqrt(1 / (ab + hal) + 1 / (aNoB + hal) + 1 / (bNoA + hal) + 1 / (ninguno + hal));
    const celdas = [[ab, pA, pB], [aNoB, pA, 1 - pB], [bNoA, 1 - pA, pB], [ninguno, 1 - pA, 1 - pB]];
    const mi = celdas.reduce((s, [c, x, y]) => (c > 0 && x > 0 && y > 0 ? s + (c / n) * Math.log2((c / n) / (x * y)) : s), 0);
    return {n, pA, pB, pAB, pBdadoA: nA ? ab / nA : null, pAdadoB: nB ? ab / nB : null, independiente: pA * pB, lift: pA * pB > 0 ? pAB / (pA * pB) : null,
      phi, or, orIC: [Math.exp(Math.log(or) - 1.96 * seLog), Math.exp(Math.log(or) + 1.96 * seLog)], mi, ic: muestra(ab, n).ic, frechet: frechet(pA, pB), chica: n < 30 || Math.min(ab, aNoB, bNoA, ninguno) < 5, haldane: hal > 0};
  }
  /* agrupación de condiciones: cumplimientos individuales y simultáneos sobre los mismos partidos */
  function grupo(n, individuales, simultaneos) {
    if (!(n > 0)) return null; const P = individuales.map((k) => k / n), W = muestra(simultaneos, n);
    return {n, individuales: P, conjunta: simultaneos / n, incumple: 1 - simultaneos / n, cumplidos: simultaneos, no: n - simultaneos, ic: W.ic, chica: W.chica,
      independiente: P.reduce((a, p) => a * p, 1), frechet: [Math.max(0, P.reduce((a, p) => a + p, 0) - (P.length - 1)), Math.min(...P)], promedio_descriptivo: P.reduce((a, p) => a + p, 0) / P.length};
  }
  /* frecuencia resuelta: pendientes y anulados quedan fuera del denominador */
  function resuelta(cumplidas, incumplidas, pendientes = 0, anuladas = 0) {
    const n = cumplidas + incumplidas, W = muestra(cumplidas, n); return {f: W.f, ic: W.ic, n, pendientes, anuladas, chica: W.chica};
  }
  /* error estándar de Monte Carlo de una proporción simulada; no mide el error del modelo */
  const errorMC = (p, iteraciones) => (iteraciones > 0 ? Math.sqrt((p * (1 - p)) / iteraciones) : null);
  /* iteraciones necesarias para un error estándar objetivo (criterio de detención) */
  const iteracionesPara = (p, se) => Math.ceil((p * (1 - p)) / (se * se));
  /* ---------- v1.2 (órdenes 003, 004 y 005, 12-dic-2026) ---------- */
  /* P(X >= k) con X ~ Poisson(mu) */
  function alMenosPoisson(mu, k) { if (!(mu >= 0)) return null; let s = 0, t = Math.exp(-mu); for (let i = 0; i < k; i++) { s += t; t *= mu / (i + 1); } return Math.max(0, Math.min(1, 1 - s)); }
  /* goles esperados en el tiempo que queda, con intensidad constante (simplificación rotulada) */
  const restante = (lam90, minuto, total = 90) => Math.max(0, lam90 * (total - minuto) / total);
  /* laboratorio de sensibilidad: un cambio relativo de intensidad NO es un cambio igual en puntos de probabilidad */
  function sensibilidad(lam90, minRestantes, cambioRel, k = 1) {
    const mu0 = lam90 * minRestantes / 90, mu1 = mu0 * (1 + cambioRel), p0 = alMenosPoisson(mu0, k), p1 = alMenosPoisson(mu1, k);
    return {mu0, mu1, p0, p1, pp: 100 * (p1 - p0), relativa: p0 > 0 ? (p1 - p0) / p0 : null, supuesto: 'Poisson con intensidad constante; escenario hipotético, no coeficiente validado'};
  }
  /* clasificación con umbral definido ANTES de calcular; no reemplaza la evaluación de probabilidades */
  function clasificacion(tp, fp, fn, tn) { const n = tp + fp + fn + tn; return {n, precision: tp + fp ? tp / (tp + fp) : null, sensibilidad: tp + fn ? tp / (tp + fn) : null, especificidad: tn + fp ? tn / (tn + fp) : null, exactitud: n ? (tp + tn) / n : null}; }
  /* muestra aproximada para un margen ±e con 95 % (independencia) */
  const muestraNecesaria = (p, e, z = 1.96) => Math.ceil((z * z * p * (1 - p)) / (e * e));
  /* bandas no superpuestas [a, b): predicciones {p, y, partido, estado}; pendientes y anuladas fuera del denominador */
  function bandas(R, cortes) {
    return cortes.slice(0, -1).map((a, i) => { const b = cortes[i + 1], S = R.filter((r) => r.p >= a && (r.p < b || (i === cortes.length - 2 && r.p <= b)));
      const V = S.filter((r) => r.estado === undefined || r.estado === 'resuelta'), k = V.filter((r) => r.y).length, n = V.length, W = muestra(k, n), pm = n ? V.reduce((s0, r) => s0 + r.p, 0) / n : null;
      return {a, b, n, partidos: new Set(V.map((r) => r.partido)).size, si: k, no: n - k, pendientes: S.filter((r) => r.estado === 'pendiente').length, anuladas: S.filter((r) => r.estado === 'anulada').length,
        prob_media: pm, frecuencia: W.f, desvio_pp: n ? 100 * (W.f - pm) : null, ic: W.ic, chica: n < 30}; });
  }
  /* consenso entre modelos para el MISMO acontecimiento y horizonte (orden 006): describe el desacuerdo; el promedio no es una predicción validada
     y el rango entre modelos no es un intervalo de confianza */
  function consenso(P) {
    const v = P.filter((x) => x != null && isFinite(x)).slice().sort((a, b) => a - b), n = v.length; if (!n) return null;
    const media = v.reduce((a, x) => a + x, 0) / n, mediana = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2, de = Math.sqrt(v.reduce((a, x) => a + (x - media) ** 2, 0) / n);
    return {n, min: v[0], max: v[n - 1], media, mediana, desvio: de, discrepancia_pp: 100 * (v[n - 1] - v[0]), es_prediccion: false, nota: 'rango entre modelos, no intervalo de confianza'};
  }
  /* stress test: P(al menos k) con la intensidad movida ±variacion; rango de sensibilidad, no intervalo de confianza */
  function estres(mu, variacion, k = 1) { return {inferior: alMenosPoisson(mu * (1 - variacion), k), base: alMenosPoisson(mu, k), superior: alMenosPoisson(mu * (1 + variacion), k), nota: 'escenarios hipotéticos'}; }
  /* reducción relativa de una métrica de error (no autoriza promover un modelo por sí sola) */
  const reduccionRelativa = (antes, despues) => (antes > 0 ? (antes - despues) / antes : null);
  /* ===== orden 007 · inteligencia contextual ===== */
  /* ley de probabilidad total para un estado incierto (por ejemplo, si un jugador juega). Escenarios, no estimaciones validadas:
     los tres parámetros tienen que salir de datos propios antes de mostrarse como reales. */
  function probTotal(pEstado, pSi, pNo) {
    if ([pEstado, pSi, pNo].some((x) => x == null || !isFinite(x) || x < 0 || x > 1)) return null;
    const w = pEstado * pSi + (1 - pEstado) * pNo;
    return {ponderada: w, si_confirma: pSi, si_ausencia: pNo, dif_confirma_pp: 100 * (pSi - w), dif_ausencia_pp: 100 * (pNo - w),
      rel_ausencia: w > 0 ? (pNo - w) / w : null, rel_confirma: w > 0 ? (pSi - w) / w : null, es_escenario: true};
  }
  /* procedencia temporal: una variable solo entra en una predicción si se puede DEMOSTRAR que estaba disponible antes de calcularla.
     Sin available_at (o sin fecha de la predicción) no se puede demostrar → no entra. Fechas ISO en UTC. */
  const ts = (x) => (x == null ? NaN : Date.parse(x));
  function disponibleAntes(variable, prediccion_creada) {
    const a = ts(variable && (variable.available_at || variable.ingested_at)), p = ts(prediccion_creada);
    return isFinite(a) && isFinite(p) && a <= p;
  }
  function filtrarSnapshot(prediccion_creada, variables) {
    const ok = [], rechazadas = [];
    for (const v of variables || []) (disponibleAntes(v, prediccion_creada) ? ok : rechazadas).push(v);
    return {usables: ok, rechazadas, motivo: rechazadas.length ? 'publicadas o recibidas después de la predicción, o sin fecha demostrable' : null};
  }
  /* corte cronológico GLOBAL: ninguna fila de entrenamiento, de ninguna liga, puede ser posterior al corte de evaluación */
  function corteGlobal(entrenamiento, corte) {
    const c = ts(corte), malas = (entrenamiento || []).filter((r) => !(ts(r.fecha) < c));
    return {ok: malas.length === 0, posteriores: malas.length, ligas: [...new Set(malas.map((r) => r.liga))]};
  }
  /* registro de variables: entra a producción solo si mejora fuera de muestra (Brier menor sobre los MISMOS acontecimientos)
     y la mejora supera el margen; si empeora queda rechazada, y el resultado se conserva igual */
  function decidirVariable(brierBase, brierCon, margen = 0) {
    if (brierBase == null || brierCon == null) return {estado: 'pendiente', motivo: 'sin evaluación fuera de muestra'};
    const d = brierBase - brierCon;
    return d > margen ? {estado: 'aceptada para revisión', mejora: d, rel: d / brierBase, requiere: 'aprobación de FAVIO'} : {estado: 'rechazada', mejora: d, rel: d / brierBase};
  }
  const DEPORTES = {futbol: {estado: 'activo', modulos: ['1X2 (modelo combinado)', 'goles (Poisson por equipo y por tiempo)', 'córners y amarillas (binomial negativa por liga)']},
    basquet: {estado: 'futuro (fase 2)'}, tenis: {estado: 'futuro (fase 3)'}, beisbol: {estado: 'futuro'}, futbol_americano: {estado: 'futuro'}, hockey: {estado: 'futuro'}};
  const API = {conjunta, aciertos, alMenos, cuotaJusta, implicita, margen, sinMargenMetodo, margenMetodos, cuotaJustaPush, combinar1X2, frechet, frechetN, dentroDeFrechet, poissonPmf, muestra, brier, logLoss, condicional, contingencia, grupo, resuelta, errorMC, iteracionesPara, alMenosPoisson, restante, sensibilidad, clasificacion, muestraNecesaria, bandas, reduccionRelativa, consenso, estres, DEPORTES, probTotal, disponibleAntes, filtrarSnapshot, corteGlobal, decidirVariable, VERSION: 'AD Probability Engine v1.6'};
  /* 8-dic-2026: ADX.prob ya era la función prob(p, sel) de app.js (la usan estrategias.js, nivel.js, cuentas.js y portada-360.js).
     Se conserva como función y se le suman los métodos del motor, para que sirvan las dos formas: ADX.prob(p, '1') y ADX.prob.muestra(k, n). */
  if (raiz.ADX) { const f0 = raiz.ADX.prob; raiz.ADX.prob = typeof f0 === 'function' ? Object.assign(function () { return f0.apply(this, arguments); }, API) : API; }
  if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
