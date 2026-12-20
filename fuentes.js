/* FUENTES DE DATOS · AD Analytics (Plan Maestro v2, Fase 1: registro de fuentes visible, 2026-12-04)
   Página #fuentes: de dónde sale cada dato, con qué licencia, hasta qué fecha y cómo se tratan los casos especiales
   (adjudicados, postergados, suspendidos, cancelados, prórroga y penales). Solo lee lo que ya cargó app.js. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V) return;
  const {S, V, esc} = A;
  const f10 = (s) => esc(String(s || '—').slice(0, 10));
  const cnt = (st) => (S.P || []).filter((p) => p.st === st).length;

  V.fuentes = () => {
    if (!S.SEL && A.cargarSel) A.cargarSel();
    const sel = S.SEL;
    const fin = (S.P || []).filter((p) => p.st === 'FINISHED' && p.gl != null).length;
    const prox = (S.P || []).filter((p) => p.st === 'SCHEDULED' || p.st === 'TIMED').length;
    const F = [
      ['Resultados de clubes', 'football-data.org (plan gratuito)', `10 competiciones, temporadas 2024 a 2026: ${(S.P || []).length.toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'))} partidos (${fin.toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'))} jugados y ${prox} programados), marcador final y al descanso, calendario.`, 'Términos del plan gratuito de football-data.org. No se republican sus datos en bruto.', f10(S.gen)],
      ['Resultados de selecciones', 'martj42/international_results (GitHub)', `Partidos internacionales masculinos de selecciones mayores${sel ? ` (base histórica de ${(+sel.total_historico).toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'))} partidos; la web carga desde ${f10(sel.desde)})` : ''}, goleadores y tandas de penales.`, 'CC0 1.0 (dominio público).', sel ? `${f10(sel.generado)} (último partido ${f10(sel.ultimo)})` : 'cargando…'],
      ['Probabilidades 1X2', 'Modelo propio de AnalyticData', 'Combinado 40 % Poisson + 60 % Elo. Para cada partido usa solo partidos anteriores. Champions: Elo entre ligas.', 'Propio. Es una estimación estadística, no una recomendación.', f10(S.gen)],
      ['En vivo, estadísticas, xG, eventos, alineaciones e historial de equipos', 'API-Football (plan Pro, contratado el 8-dic-2026)', 'Marcador y estadísticas en vivo cada 1 minuto, eventos, xG del proveedor, alineaciones, cuotas de la previa, y el historial de partidos de cada equipo que usa Prepartido (se renueva cada 3 horas).', 'Términos de API-Football. Los cálculos propios (Índice AD, frecuencias, promedios) son de AnalyticData.', A.ligasHoy && A.ligasHoy() ? f10(A.ligasHoy().generado) : '—'],
      ['Banderas', 'flag-icons 7.2.3', '270 banderas de países y regiones.', 'MIT.', '—'],
      ['Cuotas de referencia 1X2', 'The Odds API (plan gratuito, 500 consultas por mes)', 'Mediana de las casas de la región EU para las ligas que cubrimos (Brasileirão cuando su temporada esté activa). Se guarda la primera captura y la última antes del inicio. Sirven para medir el mercado y el ROI teórico en unidades virtuales; no se nombra ninguna casa y no son recomendaciones.', 'Términos de uso de The Odds API. Revisar antes de abrir la web al público.', (S.CU && S.CU.generado) ? f10(S.CU.generado) : 'diaria']
    ];
    const NO = [
      ['Football-Data.co.uk', 'Sus términos no permiten procesar los datos con inteligencia artificial.'],
      ['Cuotas de casas de apuestas por scraping', 'No se hace scraping masivo ni se vulneran términos de servicio.'],
      ['Cuotas de casas por scraping o páginas de terceros', 'Solo se usan cuotas que entrega un proveedor contratado o autorizado.']
    ];
    const ESP = [
      ['Adjudicado', cnt('AWARDED'), 'Resultado decidido fuera de la cancha. Cuenta en la tabla de posiciones, como en la oficial, pero no en estadísticas, rachas ni en el modelo.'],
      ['Postergado', cnt('POSTPONED'), 'Se muestra con su estado. No entra en estadísticas hasta que se juegue.'],
      ['Suspendido', cnt('SUSPENDED'), 'Se muestra con su estado. No entra en estadísticas ni en la tabla.'],
      ['Cancelado', cnt('CANCELLED'), 'Se muestra con su estado. No entra en estadísticas ni en la tabla.'],
      ['Prórroga y penales (clubes)', '—', 'Se liquidan a los 90 minutos: el resultado del modelo y de los pronósticos es el del tiempo reglamentario.'],
      ['Prórroga y penales (selecciones)', '—', 'El marcador incluye la prórroga; las tandas de penales se muestran aparte.']
    ];
    return `<nav class="migas"><a href="#estadisticas">Estadísticas</a><span>›</span><span>Fuentes de datos</span></nav><h1>Fuentes de datos</h1>
  <p class="sub">De dónde sale cada dato de AD Analytics, con qué licencia y hasta qué fecha. Ningún dato se inventa: si una fuente no lo trae, la web lo dice.</p>
  <div class="scroll"><table class="t stack"><thead><tr><th>Dato</th><th>Fuente</th><th>Qué trae</th><th>Licencia o términos</th><th>Actualizado</th></tr></thead><tbody>
  ${F.map((r) => `<tr>${r.map((x, i) => `<td style="overflow-wrap:anywhere">${i === 0 ? `<b>${x}</b>` : x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <h2>Casos especiales</h2>
  <div class="scroll"><table class="t stack"><thead><tr><th>Caso</th><th>Partidos en la base</th><th>Cómo se trata</th></tr></thead><tbody>
  ${ESP.map(([a, n, b]) => `<tr><td><b>${a}</b></td><td>${n}</td><td>${b}</td></tr>`).join('')}</tbody></table></div>
  <h2>Qué no se usa y por qué</h2>
  <ul class="sub" style="line-height:1.5">${NO.map(([a, b]) => `<li><b>${a}:</b> ${b}</li>`).join('')}</ul>
  <p class="nota">La cobertura por liga (partidos, descanso, modelo) está en <a href="#configuracion">Configuración</a>. Herramienta de análisis: no es una recomendación de apuesta.</p>`;
  };

  const vE = V.estadisticas;
  if (typeof vE === 'function') V.estadisticas = (...a) => vE(...a).replace('<a class="btn" href="#modelos">Laboratorio de modelos</a>', '<a class="btn" href="#modelos">Laboratorio de modelos</a><a class="btn" href="#fuentes">Fuentes de datos</a>');
  const vC = V.configuracion;
  if (typeof vC === 'function') V.configuracion = (...a) => vC(...a).replace('<h2>Fuentes y cobertura</h2>', '<h2>Fuentes y cobertura</h2><p class="sub"><a href="#fuentes">Ver todas las fuentes, licencias y casos especiales</a></p>');
})();
