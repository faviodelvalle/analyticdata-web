/* CONTROL DE LA PROYECCIÓN DE TEMPORADA · AD Analytics (camino al 100 %, A5; 2026-12-04)
   Muestra al final de #modelos el resultado de build/backtest_proyeccion.py (data/backtest_proyeccion.json):
   temporadas ya terminadas, cortadas en la mitad, simuladas con lo que se sabía al corte y comparadas con la tabla final real. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V || typeof A.V.modelos !== 'function') return;
  const {S, V, esc} = A;
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d) => (x == null || !isFinite(x) ? '—' : x.toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pct = (x) => (x == null ? '—' : nf(100 * x, 0) + ' %');
  let D = null, cargando = false;
  const cargar = () => { if (D || cargando) return; cargando = true; fetch('data/backtest_proyeccion.json').then((r) => r.json()).then((d) => { D = d; if (location.hash === '#modelos') A.rerender(); }).catch(() => { D = {error: true}; }); };

  function seccion() {
    cargar();
    if (!D || D.error || !D.resumen) return '';
    const r = D.resumen, nom = (c) => esc(((S.C || []).find((x) => x.c === c) || {}).n || c);
    const temp = (t, c) => (c === 'BSA' ? String(t) : `${t}/${String(t + 1).slice(2)}`);
    return `<section class="pan" style="margin-top:12px" id="control-proyeccion"><h2 style="margin-top:0">Control de la proyección de temporada</h2>
  <p class="sub">Tomamos ${r.temporadas} temporadas ya terminadas (${r.equipos} equipos), las cortamos en la mitad y simulamos la segunda mitad 10.000 veces, usando solo lo que se sabía en ese momento. Después comparamos con la tabla final real.</p>
  <div class="akg"><div class="ak"><span>Error medio en puntos</span><b>${nf(r.mae_modelo, 1)}</b><small>por equipo, al final de la temporada</small></div>
  <div class="ak"><span>Referencia "mantiene el ritmo"</span><b>${nf(r.mae_ritmo, 1)}</b><small>puntos por partido de la 1.ª mitad × partidos totales</small></div>
  <div class="ak"><span>Puntos reales dentro del rango del 90 %</span><b>${pct(r.dentro_90)}</b><small>lo ideal sería 90 %</small></div></div>
  <p style="margin:10px 0 0">${r.mae_modelo < r.mae_ritmo ? `La proyección erra menos que la referencia simple (${nf(r.mae_ritmo - r.mae_modelo, 1)} puntos menos por equipo).` : 'La proyección no mejora a la referencia simple.'} ${r.dentro_90 < 0.87 ? `El rango del 90 % es angosto de más: los puntos reales quedaron dentro el ${pct(r.dentro_90)} de las veces. Hay que ensancharlo; falta sumar más incertidumbre a la fuerza de los equipos.` : 'El rango del 90 % está bien calibrado.'}</p>
  <div class="scroll"><table class="t stack"><thead><tr><th style="text-align:left">Liga</th><th>Temporada</th><th>Corte</th><th>Error medio (pts)</th><th>Referencia (pts)</th><th>Dentro del 90 %</th><th>Prob. que le daba al campeón real</th></tr></thead><tbody>
  ${D.temporadas.map((s) => `<tr><td style="text-align:left">${nom(s.c)}</td><td>${temp(s.t, s.c)}</td><td>${esc(s.corte)}</td><td>${nf(s.mae_modelo, 1)}</td><td>${nf(s.mae_ritmo, 1)}</td><td>${pct(s.dentro_90)}</td><td>${pct(s.p_campeon)}</td></tr>`).join('')}</tbody></table></div>
  <p class="nota"><span>Método: ${esc(D.metodo)}</span> <span>Las temporadas 2024/25 arrancan con poca historia (la base empieza en 2024), así que su Elo al corte es menos preciso. Solo temporadas completas. El desvío de la fuerza se eligió mirando estas mismas temporadas, así que la calibración hay que confirmarla con las que terminen después. Es una medición, no una recomendación.</span></p></section>`;
  }
  const vM = V.modelos;
  V.modelos = (...a) => { const h = vM(...a); let s = ''; try { s = seccion(); } catch (e) { s = ''; } return h + s; };
})();
