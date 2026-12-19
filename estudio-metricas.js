/* ESTUDIO: ¿CÓMO PUNTUAR A UN FAN? · AD Analytics (Plan Maestro v2: decisión D3, mejoras M1 y M2, 2026-12-04)
   Simulación con partidos reales ya jugados y cuatro perfiles de usuario simulados. Compara tres métricas:
   % de aciertos, ventaja sobre la frecuencia histórica de la liga y ventaja sobre el modelo AD.
   Ventaja = promedio de (acierto 1/0 − probabilidad que la referencia le daba a la opción elegida).
   Rotulado como estudio: no cambia ningún puntaje de la web. Agrega una sección al final de #modelos. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V || typeof A.V.modelos !== 'function') return;
  const {S, V} = A;
  const nf = (x, d) => (x == null || !isFinite(x) ? '—' : x.toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const sg = (x, d) => (x > 0 ? '+' : '') + nf(x, d);
  const rng = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const res = (p) => (p.gl > p.gv ? 0 : p.gl === p.gv ? 1 : 2);
  const argmax = (q) => (q[0] >= q[1] && q[0] >= q[2] ? 0 : q[1] >= q[2] ? 1 : 2);
  /* intervalo de Wilson al 95 %: límite inferior (M2, ajuste por muestra) */
  const wilson = (k, n) => { if (!n) return null;   /* n = 0: sin evidencia, nunca 0 % (error E6) */ const z = 1.96, ph = k / n, d = 1 + z * z / n; return (ph + z * z / (2 * n) - z * Math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n))) / d; };

  let cache = null;
  function calcular() {
    const L = S.P.filter((p) => p.st === 'FINISHED' && p.gl != null && p.m && p.m.p1 != null);
    if (L.length < 300) return null;
    const freq = {};
    for (const p of L) { const f = (freq[p.c] ||= [0, 0, 0, 0]); f[res(p)]++; f[3]++; }
    const D = L.map((p) => ({r: res(p), m: [p.m.p1, p.m.px, p.m.p2], h: freq[p.c].slice(0, 3).map((x) => x / freq[p.c][3])}));
    const PERF = [
      ['azar', 'Elige al azar', (d, r) => Math.floor(r() * 3)],
      ['local', 'Siempre gana el local', () => 0],
      ['fav', 'Copia al favorito del modelo', (d) => argmax(d.m)],
      ['info', 'Con ventaja real (simulado)', (d, r) => (r() < 0.1 ? d.r : argmax(d.m))]
    ];
    const TAM = [10, 50, 200], REP = 400, out = {};
    const R = rng(20261204);
    for (const n of TAM) {
      const acc = {}; for (const [k] of PERF) acc[k] = {ac: [], vh: [], vm: []};
      for (let i = 0; i < REP; i++) {
        const M = []; for (let j = 0; j < n; j++) M.push(D[Math.floor(R() * D.length)]);
        for (const [k, , f] of PERF) {
          let ac = 0, vh = 0, vm = 0;
          for (const d of M) { const e = f(d, R), g = e === d.r ? 1 : 0; ac += g; vh += g - d.h[e]; vm += g - d.m[e]; }
          acc[k].ac.push(ac / n); acc[k].vh.push(vh / n); acc[k].vm.push(vm / n);
        }
      }
      const prom = (a) => a.reduce((s, x) => s + x, 0) / a.length;
      const pos = (a) => a.filter((x) => x > 0).length / a.length;
      out[n] = {};
      for (const [k] of PERF) out[n][k] = {ac: prom(acc[k].ac), vh: prom(acc[k].vh), vm: prom(acc[k].vm), vmPos: pos(acc[k].vm), vhPos: pos(acc[k].vh)};
    }
    return {n: L.length, PERF, TAM, out, ej: {a: wilson(9, 10), b: wilson(680, 1000)}};
  }

  function seccion() {
    if (!cache) cache = calcular();
    const C = cache;
    if (!C) return '';
    const pct = (x) => nf(100 * x, 1) + ' %';
    const pts = (x) => sg(100 * x, 1) + ' pts';
    const fila = (t, f) => `<tr><td style="text-align:left">${t}</td>${C.PERF.map(([k]) => `<td>${f(k)}</td>`).join('')}</tr>`;
    const tabla = (n) => { const o = C.out[n]; return `<h3 style="margin:14px 0 6px">Con ${n} pronósticos por persona</h3><div class="scroll"><table class="t stack"><thead><tr><th style="text-align:left">Métrica</th>${C.PERF.map(([, t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>
      ${fila('% de aciertos', (k) => pct(o[k].ac))}
      ${fila('Ventaja sobre la frecuencia de la liga', (k) => pts(o[k].vh))}
      ${fila('Ventaja sobre el modelo AD', (k) => pts(o[k].vm))}
      ${fila('Veces con ventaja positiva sobre el modelo', (k) => pct(o[k].vmPos))}
      </tbody></table></div>`; };
    const o200 = C.out[200];
    return `<section class="pan" style="margin-top:12px" id="estudio-metricas"><h2 style="margin-top:0">Estudio: cómo puntuar a un FAN</h2>
  <p class="sub">Simulación con ${C.n.toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'))} partidos reales ya jugados y cuatro perfiles de usuario <b>simulados</b> (no son personas). Se sortean ${C.TAM.join(', ')} partidos, 400 veces por tamaño. Sirve para decidir la métrica principal (decisión D3): no cambia ningún puntaje de la web.</p>
  <p class="sub"><b>Ventaja sobre una referencia</b> = promedio de (acierto 1 o 0 − probabilidad que la referencia le daba a lo que elegiste), en puntos. Elegir al favorito no suma solo por ser favorito: suma si gana más seguido de lo que la referencia esperaba.</p>
  ${C.TAM.map(tabla).join('')}
  <h3 style="margin:14px 0 6px">Qué muestra</h3>
  <ul style="margin:0 0 8px 18px;line-height:1.5">
    <li>Con 200 pronósticos, quien copia al favorito del modelo acierta ${pct(o200.fav.ac)} y quien elige al azar ${pct(o200.azar.ac)}, pero ninguno de los dos agrega información al modelo: su ventaja sobre el modelo queda cerca de cero (${pts(o200.fav.vm)} y ${pts(o200.azar.vm)}). El % de aciertos premia copiar al favorito; la ventaja sobre el modelo no.</li>
    <li>El perfil con información extra en 1 de cada 10 partidos saca ${pts(o200.info.vm)} sobre el modelo. La ventaja sobre la frecuencia de la liga también le da puntos a quien solo copia al modelo (${pts(o200.fav.vh)}), por eso sirve como dato secundario.</li>
    <li>Con pocos pronósticos el azar pesa mucho: el perfil con ventaja real termina con ventaja positiva el ${pct(C.out[10].info.vmPos)} de las veces con 10 pronósticos y el ${pct(o200.info.vmPos)} con 200. Por eso hace falta un mínimo de pronósticos y un ajuste por muestra (M2).</li>
  </ul>
  <p class="sub"><b>Ajuste por muestra (M2), con el ejemplo del plan:</b> 9 aciertos de 10 (90 %) contra 680 de 1.000 (68 %). Con el límite inferior del intervalo de Wilson al 95 %, quedan ${pct(C.ej.a)} y ${pct(C.ej.b)}: el de 1.000 pronósticos queda primero, porque su resultado es mucho más seguro.</p>
  <p class="nota">Limitaciones: los perfiles son simulados; la frecuencia de la liga se calcula con todos los partidos de la base (incluye partidos posteriores, aceptable para un estudio); el modelo usado es el principal (40 % Poisson + 60 % Elo), que solo usa partidos anteriores a cada uno. Solo mercado 1X2. Herramienta de análisis: no es una recomendación de apuesta.</p>
  </section>`;
  }

  const vM = V.modelos;
  V.modelos = (...a) => { const h = vM(...a); let s = ''; try { s = seccion(); } catch (e) { s = ''; } return h + s; };
  window.ADX = Object.assign(window.ADX, {estudioMetricas: () => (cache ||= calcular())});
})();
