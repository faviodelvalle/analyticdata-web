/* AD Intelligence Lab · Laboratorio de marcadores exactos (orden AD Exact Score Intelligence Lab V1.0, 21-dic-2026).
   LABORATORIO PRIVADO — MODELOS EXPERIMENTALES. Solo admin y analista.
   - Se cuelga del centro AD Admin (admin-centro.js) como área #admin-lab, con 10 apartados: #admin-lab/<apartado>.
   - La protección real está en el servidor: los datos salen de la función lab_ultimo() (SQL 018), que vuelve a comprobar el rol,
     y de la tabla lab_paquete con RLS. Este archivo NO trae datos reales: sin servidor muestra un EJEMPLO simulado y marcado,
     o el paquete que el administrador abra desde su propio equipo (panel_lab.json, se lee en el navegador y no se sube).
   - No modifica el 1X2 de producción, ni el registro, ni el ledger. Solo lee y muestra. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const U = S.ui || (S.ui = {});
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg && S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? '—' : nf(100 * x, d) + ' %');
  const CU = () => A.cuenta || null;
  const real = () => !!(CU() && CU().estado && CU().estado() === 'listo');
  const sesReal = () => (real() && CU().sesion()) || null;
  const AC = () => A.adminCentro || {};
  const hora = (f) => { const d = new Date(f); return isNaN(d) ? '—' : d.toLocaleString(LOC(), {weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false}); };
  const NOM = {REF_L: Lg('Frecuencia de la liga', 'League frequency'), REF_P: Lg('Poisson de la liga', 'League Poisson'), A: 'AD Poisson', B: 'AD Dixon-Coles', C: Lg('AD Poisson bivariado', 'AD Bivariate Poisson'),
    D: 'AD Elo + Poisson', E: 'AD xG Intelligence', F: 'AD Machine Learning', G: 'AD Bayesian', H: 'AD Ensemble', BX: Lg('AD Dixon-Coles + xG (candidato)', 'AD Dixon-Coles + xG (candidate)'), BXD: Lg('AD Dixon-Coles + xG con Elo (candidato)', 'AD Dixon-Coles + xG with Elo (candidate)'), X7: Lg('X7 · Dixon-Coles + xG con Elo', 'X7 · DC + xG with Elo'), B2: Lg('B2 · Maher con decaimiento', 'B2 · Maher with decay'), X16: Lg('X16 · X7 con Maher', 'X16 · X7 with Maher')};
  const LIGA = {PL: 'Premier League · ENG', ELC: 'Championship · ENG', PD: 'LaLiga · ESP', SA: 'Serie A · ITA', BL1: 'Bundesliga · ALE', FL1: 'Ligue 1 · FRA', DED: 'Eredivisie · NED',
    PPL: 'Primeira Liga · POR', BSA: 'Brasileirão · BRA', TR1: 'Süper Lig · TUR', GR1: 'Super League · GRE', SC1: 'Premiership · ESC', BE1: 'Pro League · BEL', CH1: 'Super League · SUI'};
  const SECC = () => [
    ['resumen', Lg('Resumen general', 'Overview')], ['proximos', Lg('Marcador por partido', 'Score per match')], ['1x2', Lg('Laboratorio 1X2', '1X2 lab')], ['marcadores', Lg('Marcadores exactos', 'Exact scores')],
    ['comparador', Lg('Comparador de modelos', 'Model comparison')], ['experimentos', Lg('Experimentos activos', 'Active experiments')], ['historial', Lg('Historial y precisión', 'History and accuracy')],
    ['errores', Lg('Análisis de errores', 'Error analysis')], ['calibracion', Lg('Calibración', 'Calibration')], ['calidad', Lg('Calidad de datos', 'Data quality')],
    ['investigacion', Lg('Investigación científica', 'Scientific research')]];

  /* ---------------- datos ---------------- */
  const D = {estado: 'nada', paq: null, err: null, origen: null, t: 0};
  async function cargar() {
    if (D.estado === 'cargando' || D.origen === 'archivo') return;
    const s = sesReal();
    if (s && s.rol) {
      D.estado = 'cargando';
      try {
        const r = await CU().rest('rpc/lab_ultimo', {metodo: 'POST', cuerpo: {}});
        if (r && r.contenido) { D.paq = r.contenido; D.origen = 'servidor'; D.huella = r.huella; D.estado = 'ok'; }
        else { D.estado = 'vacio'; }
      } catch (e) {
        const m = String(e && e.message) + (e && e.code || '');
        D.err = /42501|sin_permiso/.test(m) ? 'sin_permiso' : /PGRST202|42883|404|function/i.test(m) ? 'sin_sql' : 'error'; D.estado = 'error';
      }
      if (/^#admin-lab/.test(location.hash)) A.rerender();
    } else {
      if (D.estado === 'nada') D.estado = 'demo';
      // la cuenta se conecta en segundo plano: si todavía está probando, volver a mirar (hasta 20 veces, cada 1,5 s)
      if (CU() && CU().estado && CU().estado() === 'probando' && (D.reint = (D.reint || 0) + 1) <= 20) setTimeout(() => { if (/^#admin-lab/.test(location.hash)) A.rerender(); }, 1500);
    }
  }
  const ejemplo = () => (D._ej || (D._ej = generarEjemplo()));
  const paquete = () => (D.paq || (D.estado !== 'ok' ? ejemplo() : null));
  const esEj = () => !D.paq;

  /* EJEMPLO: números simulados con un Poisson; no son partidos ni resultados reales. Se ve marcado en cada pantalla. */
  function generarEjemplo() {
    const fac = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800];
    const pm = (l) => fac.map((f, k) => Math.exp(-l) * Math.pow(l, k) / f);
    const mat = (a, b) => { const x = pm(a), y = pm(b); return x.map((p) => y.map((q) => p * q)); };
    const eqs = [['Equipo A', 'Equipo B', 1.9, 0.8], ['Equipo C', 'Equipo D', 1.3, 1.2], ['Equipo E', 'Equipo F', 1.1, 0.9], ['Equipo G', 'Equipo H', 2.1, 1.6]];
    const pred = [];
    eqs.forEach(([h, a, lh, la], i) => ['B', 'H', 'REF_L'].forEach((k) => {
      const f = k === 'REF_L' ? 0.85 : k === 'H' ? 1.02 : 1;
      const M = mat(lh * f, la * (k === 'REF_L' ? 1.1 : 1)), flat = [];
      M.forEach((r, x) => r.forEach((q, y) => flat.push([x + '-' + y, q])));
      flat.sort((u, v) => v[1] - u[1]);
      let p1 = 0, px = 0, p2 = 0; M.forEach((r, x) => r.forEach((q, y) => { if (x > y) p1 += q; else if (x === y) px += q; else p2 += q; }));
      pred.push({match: 'ej:' + i, model: k, comp: 'EJ', kickoff: '2026-12-26T15:00:00Z', home: h, away: a, primary: k === 'B', top5: flat.slice(0, 5).map(([s, q]) => [s, +q.toFixed(4)]),
        p1x2: [p1, px, p2], over25: 0.5, btts: 0.5, lambda_: [lh, la], hash: 'ejemplo', matrix_ppm: M.slice(0, 7).map((r) => r.slice(0, 7).map((q) => Math.round(q * 1e6))), rest_ppm: 0});
    }));
    const fila = (k, ll, t1, t5) => ({k, modelo: NOM[k], n: 1000, top1: t1, top3: t1 * 2.6, top5: t5, logloss_marcador: ll, brier_1x2: 0.61, acierto_1x2: 0.49, mae_total: 1.33, brier_o25: 0.245, brier_btts: 0.246, top1_ic: [t1 - 0.02, t1 + 0.02], top5_ic: [t5 - 0.03, t5 + 0.03]});
    return {ejemplo: true, lab: 'ejemplo', generado: '2026-12-21T00:00:00Z',
      backtest: {tabla: [fila('REF_L', 3.09, 0.11, 0.45), fila('A', 2.99, 0.11, 0.47), fila('B', 2.97, 0.12, 0.47), fila('H', 2.96, 0.12, 0.48)], vs_frecuencia_liga: {}, cobertura: {T: 1000, comunes: 1000, por_modelo: {}, sin_datos: {}},
        parametros: {}, por_mes: {}, calibracion_top1: {}, calibracion_celdas: {}, errores: {}, frecuencia_real: [], protocolo: {}},
      protocolo: {experiment: 'EXP-ES-EJEMPLO', criterios: Lg('Ejemplo: aquí se ven los criterios fijados antes de los partidos.', 'Example criteria.'), seleccion_20: eqs.map(([h, a], i) => ({match: 'ej:' + i, tipo: 'libre', home: h, away: a, comp: 'EJ', kickoff: '2026-12-26T15:00:00Z'})), cohorte: []},
      proximos: {generado: '2026-12-21T00:00:00Z', con_x7: 0, acierto_medido: {n: 1000, top1: 0.12, top3: 0.32, top5: 0.47},
        partidos: pred.filter((x) => x.model === 'B').map((x) => Object.assign({}, x, {modelo: 'B', top3: x.top5.slice(0, 3), goles_esperados: x.lambda_}))},
      predicciones: pred, evaluacion: null, registro: {registros: pred.length, hash_final: 'ejemplo'}};
  }

  /* ---------------- piezas ---------------- */
  const card = (t, cuerpo, cls = '') => `<section class="acx-card lbx-card ${cls}"><h2 class="acx-h">${t}</h2>${cuerpo}</section>`;
  const nota = (t) => `<p class="acx-nota">${t}</p>`;
  const tabla = (cab, filas, cls = '') => `<div class="scroll lbx-scroll"><table class="t acx-t lbx-t ${cls}"><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c, i) => `<td data-l="${esc(String(cab[i]).replace(/<[^>]+>/g, ''))}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const kpi = (t, v, s, cls = '') => `<div class="acx-k lbx-k ${cls}"><span class="acx-k-t">${t}</span><b>${v}</b><small>${s}</small></div>`;
  const ic = (a) => (a && a[0] != null ? `<small class="lbx-ic">${pc(a[0])}–${pc(a[1])}</small>` : '');
  const sello = () => `<div class="lbx-sello" role="note"><b>${Lg('LABORATORIO PRIVADO — MODELOS EXPERIMENTALES', 'PRIVATE LAB — EXPERIMENTAL MODELS')}</b><span>${Lg('Uso interno. No es una recomendación ni una certeza: son probabilidades en estudio.', 'Internal use. Not advice nor certainty: probabilities under study.')}</span></div>`;
  function aviso() {
    if (!esEj()) return `<p class="alerta ok lbx-origen">${Lg('Datos reales del laboratorio', 'Real lab data')} · ${D.origen === 'archivo' ? Lg('paquete abierto desde este equipo (no se subió)', 'package opened locally') : Lg('servidor, con permiso verificado', 'server, permission checked')} · ${Lg('generado', 'generated')} ${esc(hora(paquete().generado))}</p>`;
    const motivo = D.estado === 'error' && D.err === 'sin_sql' ? Lg('Falta correr el SQL 018 en Supabase para leer el laboratorio desde el servidor.', 'SQL 018 not run yet.')
      : D.estado === 'error' && D.err === 'sin_permiso' ? Lg('Tu cuenta no tiene rol de admin o analista: el servidor no entrega el laboratorio.', 'Your account lacks the role.')
      : D.estado === 'vacio' ? Lg('El servidor todavía no tiene un paquete cargado (falta correr carga_panel.sql).', 'No package loaded on the server yet.')
      : CU() && CU().estado && CU().estado() === 'probando' ? Lg('Conectando con el servidor de cuentas… mientras tanto ves un EJEMPLO con números simulados.', 'Connecting to the account server…')
      : real() && !CU().sesion() ? Lg('Ingresá con tu cuenta de admin o analista para ver los datos reales. Mientras tanto ves un EJEMPLO con números simulados.', 'Sign in with an admin or analyst account to see real data.')
      : real() && !(CU().sesion() || {}).rol ? Lg('Tu cuenta no tiene rol de admin o analista: el servidor no entrega el laboratorio.', 'Your account lacks the role.')
      : Lg('Sin servidor de cuentas en esta vista: lo que ves es un EJEMPLO con números simulados.', 'No accounts server here: this is a simulated EXAMPLE.');
    return `<div class="alerta info lbx-ej"><span class="acx-badge ej">${Lg('EJEMPLO', 'EXAMPLE')}</span> ${motivo}
      <label class="btn lbx-abrir">${Lg('Abrir paquete del laboratorio', 'Open lab package')}<input type="file" accept=".json,application/json" data-lbxarchivo="1" class="vh"></label></div>`;
  }
  function subnav(act) {
    return `<nav class="lbx-sub" aria-label="${Lg('Apartados del laboratorio', 'Lab sections')}">${SECC().map(([k, t], i) => `<a href="#admin-lab/${k}" ${k === act ? 'aria-current="page"' : ''}><span>${i + 1}</span>${esc(t)}</a>`).join('')}</nav>`;
  }
  function cabeza(t, s) {
    return `<header class="acx-head"><div><p class="acx-ruta">AD ADMIN · AD INTELLIGENCE LAB</p><h1>${t}</h1>${s ? `<p class="acx-sub">${s}</p>` : ''}</div>
      <div class="acx-acc">${esEj() ? `<span class="acx-badge ej">${Lg('EJEMPLO', 'EXAMPLE')}</span>` : `<span class="acx-badge ok">${Lg('Datos reales', 'Real data')}</span>`}
      <button type="button" class="btn" data-lbxexp="json">${Lg('Exportar JSON', 'Export JSON')}</button><button type="button" class="btn" data-lbxexp="csv">${Lg('Exportar CSV', 'Export CSV')}</button></div></header>`;
  }
  const filtros = (P) => {
    const ligas = [...new Set(P.map((p) => p.comp))].sort(), mods = [...new Set(P.map((p) => p.model))];
    const sel = (k, op, v) => `<select data-lbxf="${k}"><option value="">${Lg('Todas', 'All')}</option>${op.map((o) => `<option value="${esc(o)}" ${v === o ? 'selected' : ''}>${esc(LIGA[o] || NOM[o] || o)}</option>`).join('')}</select>`;
    return `<div class="lbx-filtros"><label>${Lg('País y liga', 'Country and league')}${sel('liga', ligas, U.lbxLiga || '')}</label><label>${Lg('Modelo', 'Model')}${sel('modelo', mods, U.lbxMod || 'B')}</label>
      <label>${Lg('Partidos', 'Matches')}<select data-lbxf="grupo"><option value="20" ${U.lbxGrupo !== 'todos' ? 'selected' : ''}>${Lg('Prueba de 20', 'Test of 20')}</option><option value="todos" ${U.lbxGrupo === 'todos' ? 'selected' : ''}>${Lg('Cohorte completa', 'Full cohort')}</option></select></label></div>`;
  };

  /* matriz de calor 0..5 + "6+" (accesible: cada celda dice su valor) */
  function calor(p, real) {
    const M = p.matrix_ppm; if (!M) return nota(Lg('La matriz completa se guarda en el registro; en el panel se muestra solo para la prueba de 20.', 'Full matrix kept in the registry.'));
    const n = 6, mx = Math.max(...M.slice(0, n).flatMap((r) => r.slice(0, n)));
    const top = p.top5 && p.top5[0] && p.top5[0][0];
    let h = `<p class="lbx-ejes">${Lg('Filas: goles del local', 'Rows: home goals')} (${esc(p.home || '')}) · ${Lg('columnas: goles del visitante', 'columns: away goals')} (${esc(p.away || '')})</p><table class="lbx-calor" aria-label="${Lg('Probabilidad de cada marcador, local en filas y visitante en columnas', 'Score probabilities')}"><thead><tr><th scope="col"><span class="vh">${Lg('Local', 'Home')}</span></th>${[...Array(n).keys()].map((j) => `<th scope="col">${j}</th>`).join('')}</tr></thead><tbody>`;
    for (let i = 0; i < n; i++) {
      h += `<tr><th scope="row">${i}</th>`;
      for (let j = 0; j < n; j++) {
        const q = M[i][j] / 1e6, a = Math.max(0.06, Math.pow(M[i][j] / mx, 0.7)), k = i + '-' + j;
        const cls = [k === top ? 'top' : '', real === k ? 'real' : '', a > 0.55 ? 'claro' : ''].join(' ');
        h += `<td class="${cls}" style="--a:${a.toFixed(3)}" title="${k}: ${pc(q, 1)}"><span>${q >= 0.005 ? nf(100 * q, 0) : '·'}</span><span class="vh">${k} ${pc(q, 1)}</span></td>`;
      }
      h += '</tr>';
    }
    return h + `</tbody></table><p class="lbx-ley"><span class="lbx-l top"></span>${Lg('más probable', 'most likely')}${real ? `<span class="lbx-l real"></span>${Lg('resultado real', 'actual result')}` : ''} · ${Lg('valores en %', 'values in %')}</p>`;
  }

  /* barras simples (SVG) para comparar una métrica entre modelos */
  function barras(L, clave, menor = true, fmt = (x) => nf(x, 3)) {
    const v = L.filter((t) => t[clave] != null); if (!v.length) return '';
    const vals = v.map((t) => t[clave]), lo = Math.min(...vals), hi = Math.max(...vals), mejor = menor ? lo : hi;
    return `<ul class="lbx-barras">${v.map((t) => { const w = hi === lo ? 100 : 20 + 80 * (menor ? (hi - t[clave]) / (hi - lo) : (t[clave] - lo) / (hi - lo));
      return `<li class="${t[clave] === mejor ? 'mejor' : ''} ${/^REF/.test(t.k) ? 'ref' : ''}"><span>${esc(NOM[t.k] || t.k)}</span><i style="width:${w.toFixed(1)}%"></i><b>${fmt(t[clave])}</b></li>`; }).join('')}</ul>`;
  }

  /* ---------------- apartados ---------------- */
  const P = () => paquete() || {};
  const BT = () => P().backtest || {};
  const tablaBT = () => BT().tabla || [];
  const fila = (k) => tablaBT().find((t) => t.k === k) || {};
  const evalDe = (m, k) => ((P().evaluacion || {}).filas || []).find((f) => f.match === m && f.model === k);

  function vResumen() {
    const b = fila('B'), r = fila('REF_L'), h = fila('H'), ev = P().evaluacion, prot = P().protocolo || {}, n20 = (prot.seleccion_20 || []).length;
    const r20 = ev && ev.resumen && ev.resumen.prueba_20 && ev.resumen.prueba_20.B;
    const mejor = tablaBT().filter((t) => t.logloss_marcador != null).sort((x, y) => x.logloss_marcador - y.logloss_marcador)[0];
    const et = [[1, 20], [2, 100], [3, 500], [4, 1000], [5, 5000], [6, 10000]], hechos = ev ? ev.resultados_disponibles || 0 : 0;
    return `${cabeza(Lg('Resumen general', 'Overview'), Lg('¿Cuánto podemos anticipar del marcador exacto con nuestros propios datos? Evidencia medida, sin promesas.', 'How much of the exact score can we anticipate?'))}
      <div class="acx-kpis">
        ${kpi(Lg('Prueba prospectiva', 'Prospective test'), `${nf(r20 ? r20.n : 0)} / ${nf(n20)}`, Lg('partidos de la prueba de 20 ya evaluados', 'evaluated'))}
        ${kpi(Lg('Top 1 exacto (histórico, B)', 'Top-1 exact (B)'), pc(b.top1), `${Lg('referencia de la liga', 'league reference')} ${pc(r.top1)}`)}
        ${kpi(Lg('Top 5 exacto (histórico, B)', 'Top-5 exact (B)'), pc(b.top5), `${Lg('referencia de la liga', 'league reference')} ${pc(r.top5)}`)}
        ${kpi(Lg('Mejor log loss del marcador', 'Best score log loss'), mejor ? nf(mejor.logloss_marcador, 3) : '—', mejor ? `${esc(NOM[mejor.k] || mejor.k)} · ${Lg('más bajo es mejor', 'lower is better')}` : '')}</div>
      <div class="acx-lay">
        ${card(Lg('Etapas de la investigación', 'Research stages'), `<ol class="lbx-etapas">${et.map(([e, n]) => { const f = Math.min(1, hechos / n); return `<li><span>${Lg('Etapa', 'Stage')} ${e} · ${nf(n)} ${Lg('partidos', 'matches')}</span><i role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${Math.min(n, hechos)}" aria-label="${Lg('Etapa', 'Stage')} ${e}"><b style="width:${(100 * f).toFixed(1)}%"></b></i><small>${nf(Math.min(n, hechos))}</small></li>`; }).join('')}</ol>
          ${nota(Lg('Solo cuentan partidos evaluados con predicción registrada ANTES del inicio. El histórico reconstruido se mide aparte.', 'Only pre-registered, evaluated matches count.'))}`)}
        ${card(Lg('Qué ya sabemos (histórico, prueba final)', 'What we know'), `<ul class="acx-chk">
          <li>${Lg('Acertar el marcador exacto es difícil: el modelo principal acierta el más probable en', 'Top-1 hit rate')} ${pc(b.top1)} ${Lg('de los partidos; decir siempre', 'always saying')} ${esc((BT().siempre_el_mas_frecuente || {}).marcador || '1-1')} ${Lg('acierta', 'hits')} ${pc((BT().siempre_el_mas_frecuente || {}).top1)}.</li>
          <li>${Lg('Donde sí ganamos con claridad es en la distribución completa: log loss', 'Full distribution: log loss')} ${nf(b.logloss_marcador, 3)} ${Lg('contra', 'vs')} ${nf(r.logloss_marcador, 3)} ${Lg('de la frecuencia de la liga.', 'league frequency.')}</li>
          <li>${Lg('El ensamble (H) es el mejor en log loss', 'Ensemble (H) best log loss')}: ${nf(h.logloss_marcador, 3)}. ${Lg('No se promueve a producción: es experimental.', 'Not promoted.')}</li></ul>`)}
        ${card(Lg('Registro inalterable', 'Immutable registry'), `<p class="lbx-hash"><b>${nf((P().registro || {}).registros)}</b> ${Lg('registros encadenados con SHA-256', 'SHA-256 chained records')}</p><p class="lbx-mono">${esc(String((P().registro || {}).hash_final || '—'))}</p>
          ${nota(Lg('En el repo público solo se publican estas huellas (data/lab_marcadores/sellos.json); el contenido queda privado. El commit fecha el registro.', 'Only hashes are public.'))}`)}
      </div>`;
  }

  /* "Elegí tu marcador": el admin escribe un resultado y ve su % (de la misma matriz, 0..6 goles por lado) */
  const pctDe = (p, h, a) => (p && p.matrix_ppm && p.matrix_ppm[h] && p.matrix_ppm[h][a] != null ? p.matrix_ppm[h][a] / 1e6 : null);
  const textoPct = (p, h, a) => {
    const q = pctDe(p, h, a); if (q == null) return Lg('Sin dato para ese marcador.', 'No data for that score.');
    const rank = p.matrix_ppm.flat().filter((v) => v > q * 1e6).length + 1, n = q > 0 ? Math.round(1 / q) : null;
    return `<b>${h}-${a}</b> · <b>${pc(q, 1)}</b> · ${Lg('puesto', 'rank')} ${rank} ${Lg('de 49', 'of 49')}${n ? ` · ${Lg('sale alrededor de 1 vez cada', 'happens about once every')} ${nf(n)} ${Lg('partidos así', 'such matches')}` : ''}`;
  };
  function eligeMarcador(p) {
    const id = esc(p.match), [h, a] = (p.top3 && p.top3[0] ? p.top3[0][0] : '1-1').split('-').map(Number);
    const sel = (lado, v, nom) => `<label><span>${esc(nom)}</span><select data-lbxel="${id}" data-lado="${lado}">${[0, 1, 2, 3, 4, 5, 6].map((k) => `<option value="${k}" ${k === v ? 'selected' : ''}>${k}</option>`).join('')}</select></label>`;
    return `<fieldset class="lbx-elegi"><legend>${Lg('Elegí tu marcador', 'Pick your score')}</legend><div>${sel('h', h, p.home)}<span aria-hidden="true">–</span>${sel('a', a, p.away)}</div>
      <p class="lbx-elegi-r" aria-live="polite" data-lbxelr="${id}">${textoPct(p, h, a)}</p></fieldset>`;
  }
  const proxDe = (q) => {
    const X = (P().proximos || {}).partidos || []; if (!q) return null;
    const nz = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(fc|cf|afc|sc|cd|club|de|sl)\b/g, '').replace(/[^a-z0-9]/g, '');
    return X.find((p) => p.match === q.match || (q.id != null && p.match === 'fd:' + q.id))
      || (q.home && q.away ? X.find((p) => (!q.kickoff || String(p.kickoff).slice(0, 10) === String(q.kickoff).slice(0, 10)) && (nz(p.home).includes(nz(q.home)) || nz(q.home).includes(nz(p.home))) && (nz(p.away).includes(nz(q.away)) || nz(q.away).includes(nz(p.away)))) : null) || null;
  };

  /* Marcador exacto de los próximos partidos (prioridad de FAVIO, 21-dic): mejor modelo validado (X7) con respaldo B */
  function vProximos() {
    const X = P().proximos, am = (X && X.acierto_medido) || {};
    if (!X) return `${cabeza(Lg('Marcador por partido', 'Score per match'))}${nota(Lg('Este paquete todavía no trae los próximos partidos. Se generan con herramientas/lab_marcadores_proximos.py.', 'This package has no upcoming matches yet.'))}`;
    const ligas = [...new Set(X.partidos.map((p) => p.comp))].sort();
    const L = X.partidos.filter((p) => !U.lbxLiga || p.comp === U.lbxLiga);
    const fila = (p) => {
      if (!p.top3) return `<article class="lbx-prox"><header><p class="lbx-liga">${esc(LIGA[p.comp] || p.comp)} · ${esc(hora(p.kickoff))}</p><h3>${esc(p.home)} <span>vs</span> ${esc(p.away)}</h3></header>${nota(Lg('Sin datos suficientes para este partido.', 'Not enough data.'))}</article>`;
      const [s1, q1] = p.top3[0], g = s1.split('-').map(Number), quien = g[0] > g[1] ? p.home : g[0] < g[1] ? p.away : null;
      return `<article class="lbx-prox">
        <header><p class="lbx-liga">${esc(LIGA[p.comp] || p.comp)} · ${esc(hora(p.kickoff))}</p><h3>${esc(p.home)} <span>vs</span> ${esc(p.away)}</h3></header>
        <p class="lbx-prox-uno"><b aria-label="${Lg('Marcador más probable', 'Most likely score')} ${esc(s1)}">${esc(s1)}</b><span>${pc(q1, 1)}</span><small>${quien ? `${Lg('gana', 'wins')} ${esc(quien)}` : Lg('empate', 'draw')} · ${Lg('marcador más probable', 'most likely score')}</small></p>
        <ol class="lbx-prox-top" aria-label="${Lg('Los 3 marcadores más probables', 'Top 3 scores')}">${p.top3.map(([s, q], i) => `<li><span>${i + 1}</span><b>${esc(s)}</b><small>${pc(q, 1)}</small></li>`).join('')}</ol>
        <dl class="lbx-dl"><div><dt>1 · X · 2</dt><dd>${(p.p1x2 || []).map((x) => pc(x, 0)).join(' · ')}</dd></div><div><dt>${Lg('Goles esperados', 'Expected goals')}</dt><dd>${nf(p.goles_esperados[0], 2)} – ${nf(p.goles_esperados[1], 2)}</dd></div>
          <div><dt>${Lg('Más de 2,5', 'Over 2.5')}</dt><dd>${pc(p.over25, 0)}</dd></div><div><dt>${Lg('Ambos marcan', 'Both score')}</dt><dd>${pc(p.btts, 0)}</dd></div></dl>
        ${eligeMarcador(p)}
        <details class="lbx-prox-mas"><summary>${Lg('Ver la matriz completa', 'See full matrix')} · <span class="acx-rot ${p.modelo === 'X7' ? 'real' : 'nd'}">${p.modelo === 'X7' ? Lg('modelo X7 (con xG y Elo)', 'X7 model') : Lg('modelo B (sin xG para este partido)', 'B model')}</span></summary>${calor(p, null)}</details></article>`;
    };
    return `${cabeza(Lg('Marcador exacto por partido', 'Exact score per match'), Lg('El resultado más probable según AnalyticData y los 3 primeros, para los próximos partidos. Calculado con nuestra historia, el xG de API-Football y el Elo.', 'Most likely result per upcoming match.'))}
      <p class="alerta info lbx-acierto">${Lg('Cómo leerlo: en', 'How to read it: in')} ${nf(am.n)} ${Lg('partidos ya jugados, el marcador más probable acertó', 'past matches the most likely score hit')} <b>${pc(am.top1)}</b> (${Lg('alrededor de 1 de cada 8', 'about 1 in 8')}); ${Lg('alguno de los 3 primeros,', 'one of the top 3,')} <b>${pc(am.top3)}</b>; ${Lg('alguno de los 5,', 'one of the top 5,')} <b>${pc(am.top5)}</b>. ${Lg('No es una recomendación de apuesta.', 'Not betting advice.')}</p>
      <div class="lbx-filtros"><label>${Lg('País y liga', 'Country and league')}<select data-lbxf="liga"><option value="">${Lg('Todas', 'All')}</option>${ligas.map((o) => `<option value="${esc(o)}" ${U.lbxLiga === o ? 'selected' : ''}>${esc(LIGA[o] || o)}</option>`).join('')}</select></label></div>
      <p class="acx-nota">${nf(L.length)} ${Lg('partidos', 'matches')} · ${nf(X.con_x7)} ${Lg('con el modelo X7', 'with X7')} · ${Lg('generado', 'generated')} ${esc(hora(X.generado))}</p>
      <div class="lbx-grid lbx-grid-prox">${L.map(fila).join('') || nota(Lg('Sin partidos con estos filtros.', 'No matches.'))}</div>`;
  }

  function v1x2() {
    const L = tablaBT();
    return `${cabeza(Lg('Laboratorio 1X2', '1X2 lab'), Lg('El 1X2 que sale de cada matriz de marcadores. No confundir con la precisión del marcador exacto. El 1X2 de producción no se toca.', 'The 1X2 implied by each score matrix.'))}
      <div class="acx-lay">${card(Lg('Brier del 1X2 derivado (más bajo es mejor)', '1X2 Brier'), barras(L, 'brier_1x2', true, (x) => nf(x, 4)) + nota(Lg('Azar = 0,667. El 1X2 v2 de producción se audita en Modelos y calibración.', 'Random = 0.667.')))}
      ${card(Lg('Acierto del resultado (1X2)', '1X2 hit rate'), tabla([Lg('Modelo', 'Model'), Lg('Acierto', 'Hit'), 'IC 95 %', 'Log loss 1X2'], L.map((t) => [esc(NOM[t.k] || t.k), pc(t.acierto_1x2), ic(t.acierto_1x2_ic), nf(t.logloss_1x2, 4)])))}
      ${card(Lg('Dónde se mide el campeón', 'Champion'), `<div class="acx-rap"><a href="#admin-modelos"><span><b>${Lg('Modelos y calibración', 'Models and calibration')}</b><small>${Lg('1X2 v2 de producción, retadores y ledger', 'Production 1X2 v2')}</small></span></a></div>`)}</div>`;
  }

  function vMarcadores() {
    const prot = P().protocolo || {}, sel = new Set((prot.seleccion_20 || []).map((s) => s.match));
    const tipo = Object.fromEntries((prot.seleccion_20 || []).map((s) => [s.match, s.tipo]));
    const all = (P().predicciones || []).filter((p) => p.top5);
    const mod = U.lbxMod || 'B';
    let L = all.filter((p) => p.model === mod && (U.lbxGrupo === 'todos' || sel.has(p.match)) && (!U.lbxLiga || p.comp === U.lbxLiga));
    L.sort((a, b) => (a.kickoff < b.kickoff ? -1 : 1));
    const tarjeta = (p) => {
      const e = evalDe(p.match, p.model), r = e && e.real;
      const est = !e ? `<span class="acx-rot nd">${Lg('pendiente', 'pending')}</span>` : e.acierto_top1 ? `<span class="acx-rot real">${Lg('acierto exacto', 'exact hit')}</span>` : e.acierto_top5 ? `<span class="acx-rot est">${Lg('en el top 5', 'in top 5')}</span>` : `<span class="acx-rot err">${Lg('fuera del top 5', 'outside top 5')}</span>`;
      return `<article class="lbx-partido ${e ? (e.acierto_top1 ? 'ok' : e.acierto_top5 ? 'casi' : 'mal') : ''}">
        <header><p class="lbx-liga">${esc(LIGA[p.comp] || p.comp)} · ${esc(hora(p.kickoff))}${tipo[p.match] ? ` · ${esc(tipo[p.match])}` : ''}</p><h3>${esc(p.home)} <span>vs</span> ${esc(p.away)}</h3>${est}</header>
        <div class="lbx-pcuerpo"><div>${calor(p, r)}</div><div>
          <dl class="lbx-dl"><div><dt>${Lg('Goles esperados', 'Expected goals')}</dt><dd>${nf(p.lambda_ && p.lambda_[0], 2)} – ${nf(p.lambda_ && p.lambda_[1], 2)}</dd></div>
          <div><dt>1 · X · 2</dt><dd>${(p.p1x2 || []).map((x) => pc(x, 0)).join(' · ')}</dd></div>
          <div><dt>${Lg('Más de 2,5', 'Over 2.5')}</dt><dd>${pc(p.over25, 0)}</dd></div><div><dt>${Lg('Ambos marcan', 'Both score')}</dt><dd>${pc(p.btts, 0)}</dd></div>
          ${r ? `<div><dt>${Lg('Resultado', 'Result')}</dt><dd><b>${esc(r)}</b> · ${Lg('puesto', 'rank')} ${nf(e.rank)} · ${pc(e.p_real, 1)}</dd></div>` : ''}</dl>
          <ol class="lbx-top">${(p.top5 || []).map(([s, q], i) => `<li class="${r === s ? 'real' : ''}"><span>${i + 1}</span><b>${esc(s)}</b><i style="width:${Math.min(100, q * 500).toFixed(1)}%"></i><small>${pc(q, 1)}</small></li>`).join('')}</ol></div></div>
        <p class="lbx-mono" title="${Lg('Huella SHA-256 de esta predicción', 'SHA-256')}">${esc(String(p.hash || '').slice(0, 16))}…</p></article>`;
    };
    return `${cabeza(Lg('Laboratorio de marcadores exactos', 'Exact score lab'), Lg('Matriz completa por partido (suma 100 % con la cola), registrada antes del inicio. El modelo principal del experimento es AD Dixon-Coles.', 'Full matrix per match, registered before kick-off.'))}
      ${filtros(all)}<p class="acx-nota">${nf(L.length)} ${Lg('partidos', 'matches')}</p><div class="lbx-grid">${L.map(tarjeta).join('') || nota(Lg('Sin partidos con estos filtros.', 'No matches.'))}</div>`;
  }

  function vComparador() {
    const L = tablaBT(), vs = BT().vs_frecuencia_liga || {};
    return `${cabeza(Lg('Comparador de modelos', 'Model comparison'), Lg('Prueba final histórica (desde 2026-03-01), mismos partidos para todos. Parámetros elegidos antes, nunca mirando esta prueba.', 'Final historical test.'))}
      ${card(Lg('Precisión del marcador exacto', 'Exact score accuracy'), tabla([Lg('Modelo', 'Model'), 'n', 'Top 1', 'Top 3', 'Top 5', Lg('Log loss marcador', 'Score log loss'), Lg('Error goles (total)', 'Goal error'), Lg('Brier más de 2,5', 'Over 2.5 Brier'), Lg('Brier ambos marcan', 'BTTS Brier')],
        L.map((t) => [`<b>${esc(NOM[t.k] || t.k)}</b>${/^REF/.test(t.k) ? ` <span class="acx-rot nd">${Lg('referencia', 'reference')}</span>` : ''}`, nf(t.n), pc(t.top1) + ic(t.top1_ic), pc(t.top3), pc(t.top5) + ic(t.top5_ic), nf(t.logloss_marcador, 3), nf(t.mae_total, 2), nf(t.brier_o25, 4), nf(t.brier_btts, 4)])), 'acx-ancho')}
      <div class="acx-lay">${card(Lg('Log loss del marcador (más bajo es mejor)', 'Score log loss'), barras(L, 'logloss_marcador'))}
      ${card(Lg('Contra la frecuencia de la liga', 'vs league frequency'), tabla([Lg('Modelo', 'Model'), Lg('Diferencia', 'Difference'), 'IC 95 %', Lg('Lectura', 'Reading')], Object.entries(vs).map(([k, d]) => [esc(NOM[k] || k), nf(d.media, 4), `${nf(d.ic95[0], 4)} a ${nf(d.ic95[1], 4)}`,
        d.ic95[1] < 0 ? `<span class="acx-rot real">${Lg('mejor, IC sin cero', 'better')}</span>` : d.ic95[0] > 0 ? `<span class="acx-rot err">${Lg('peor', 'worse')}</span>` : `<span class="acx-rot nd">${Lg('no concluyente', 'inconclusive')}</span>`])) + nota(Lg('Bootstrap por bloques de semana y liga, 1.000 remuestreos.', 'Block bootstrap.')))}</div>
      ${BT().ligas_api_football ? card(Lg('Ligas con historia corta (API-Football)', 'Short-history leagues'), tabla([Lg('Modelo', 'Model'), 'n', 'Top 1', 'Top 5', 'Log loss'], Object.entries(BT().ligas_api_football.tabla || {}).map(([k, t]) => [esc(NOM[k] || k), nf(t.n), pc(t.top1), pc(t.top5), nf(t.logloss_marcador, 3)])) + nota(esc(BT().ligas_api_football.nota || ''))) : ''}`;
  }

  function vExperimentos() {
    const prot = P().protocolo || {}, par = BT().parametros || {}, E = BT().experimento_E_xg;
    const estado = [['REF_L', Lg('referencia', 'reference')], ['REF_P', Lg('referencia', 'reference')], ['A', Lg('activo', 'active')], ['B', Lg('activo · principal', 'active · primary')], ['C', par.l3 === 0 ? Lg('activo · λ3 = 0: sin dependencia positiva en S1', 'λ3 = 0') : Lg('activo', 'active')],
      ['D', Lg('activo', 'active')], ['E', Lg('experimento aparte (historial con xG)', 'separate experiment')], ['F', Lg('activo · peor que B: pocos datos de entrenamiento', 'active · below B')], ['G', Lg('activo', 'active')], ['H', Lg('activo · pesos en S2', 'active · weights on S2')]];
    return `${cabeza(Lg('Experimentos activos', 'Active experiments'), Lg('Cada experimento fija sus criterios antes de conocer los resultados. Los modelos descartados se conservan con su motivo.', 'Pre-registered experiments.'))}
      <div class="acx-lay">${card(`${esc(prot.experiment || 'EXP-ES-001')} · ${Lg('primera prueba prospectiva', 'first prospective test')}`, `<pre class="lbx-pre">${esc(prot.criterios || '')}</pre>
        ${tabla([Lg('Partido', 'Match'), Lg('Liga', 'League'), Lg('Inicio', 'Kick-off'), Lg('Tipo', 'Type')], (prot.seleccion_20 || []).map((s) => [`${esc(s.home)} – ${esc(s.away)}`, esc(LIGA[s.comp] || s.comp), esc(hora(s.kickoff)), esc(s.tipo)]))}
        ${nota(`${Lg('Cohorte completa registrada', 'Full cohort')}: ${nf((prot.cohorte || []).length)} ${Lg('partidos', 'matches')}. ${Lg('Registrado', 'Registered')}: ${esc(hora(prot.generated_at))}.`)}`, 'acx-ancho')}
      ${card(Lg('Estado de cada modelo', 'Model status'), tabla([Lg('Modelo', 'Model'), Lg('Estado', 'Status')], estado.map(([k, s]) => [esc(NOM[k]), esc(s)])))}
      ${card(Lg('Parámetros (elegidos en S1 y S2)', 'Parameters'), tabla([Lg('Parámetro', 'Parameter'), Lg('Valor', 'Value')], Object.entries(par).map(([k, v]) => [esc(k), esc(JSON.stringify(v))])))}
      ${(() => { const X = (P().experimentos || {}).candidatos; if (!X) return ''; return card(Lg('Mejoras probadas una por vez (contra B)', 'One-at-a-time improvements (vs B)'), tabla([Lg('Código', 'Code'), Lg('Idea', 'Idea'), Lg('Línea', 'Line'), Lg('Parámetro (S1)', 'Parameter'), 'S2', Lg('Prueba final', 'Final test'), 'IC 95 %', Lg('Lectura', 'Reading')],
        Object.entries(X).map(([k, x]) => [esc(k), esc(x.nombre), esc(x.linea || ''), esc(JSON.stringify(x.parametro)), x.S2 ? nf(x.S2.dif, 4) : '—', x.T ? `${nf(x.T.dif, 4)} <small class="lbx-ic">n ${nf(x.T.n)}</small>` : '—', x.T ? `${nf(x.T.ic95[0], 4)} a ${nf(x.T.ic95[1], 4)}` : '—',
          x.lectura ? `<span class="acx-rot real">${esc(x.lectura)}</span>` : x.recomendado ? (x.prospectivo ? `<span class="acx-rot real">${Lg('mejora: prueba prospectiva', 'improves: prospective test')} ${esc(x.prospectivo)}</span>` : `<span class="acx-rot est">${Lg('mejora, sin prueba aparte', 'improves, no separate test')}</span>`) : (x.T && x.T.ic95[0] > 0) ? `<span class="acx-rot err">${Lg('empeora: descartado', 'worse: discarded')}</span>` : `<span class="acx-rot nd">${Lg('sin mejora clara: se conserva', 'no clear gain: kept')}</span>`]))
        + (X.X7 && X.X7.vs_H_T ? nota(`${Lg('X7 contra H, el mejor ensamble registrado, en la prueba final', 'X7 vs H on the final test')}: ${nf(X.X7.vs_H_T.dif, 4)} (IC ${nf(X.X7.vs_H_T.ic95[0], 4)} a ${nf(X.X7.vs_H_T.ic95[1], 4)}, n ${nf(X.X7.vs_H_T.n)})`) : '') + nota(Lg('Diferencia de log loss del marcador contra B (negativo = mejor). Bootstrap por bloques de semana y liga. Ninguno se promueve solo: decide el director.', 'Score log-loss difference vs B.')), 'acx-ancho'); })()}
      ${(P().protocolos || []).filter((x) => x.experiment !== (prot.experiment || 'EXP-ES-001')).map((x) => card(esc(x.experiment), `<pre class="lbx-pre">${esc(x.criterios || '')}</pre>${nota(`${Lg('Registrado', 'Registered')}: ${esc(hora(x.generated_at))} · ${nf((x.cohorte || []).length)} ${Lg('partidos', 'matches')}`)}`, 'acx-ancho')).join('')}
      ${E ? card('E · AD xG Intelligence', `<p>${Lg('Mismo Poisson, cambia solo la variable: goles pasados contra xG pasado (prueba desde 2026-03-01).', 'Same Poisson, only the input changes.')}</p>${tabla([Lg('Variable', 'Input'), Lg('Log loss marcador', 'Score log loss')], Object.entries(E.logloss_marcador_prueba || {}).map(([k, v]) => [esc(k), nf(v, 4)]))}${nota(`n = ${nf(E.n_prueba)} · w xG = ${esc(String(E.w_xg_elegido))}. ${esc(E.nota || '')}`)}`) : ''}
      ${v14Exp()}</div>`;
  }

  function vHistorial() {
    const ev = P().evaluacion, pm = BT().por_mes || {}, meses = Object.keys(pm).filter((m) => !U.lbxDesde || m >= U.lbxDesde);
    const serie = (k) => meses.map((m) => (pm[m][k] || {}).logloss_marcador);
    const all = meses.flatMap((m) => ['REF_L', 'B', 'H'].map((k) => (pm[m][k] || {}).logloss_marcador)).filter((x) => x != null);
    const lo = Math.min(...all), hi = Math.max(...all), W = 600, Hh = 160;
    const pts = (s) => s.map((v, i) => v == null ? null : `${(20 + i * (W - 40) / Math.max(1, meses.length - 1)).toFixed(1)},${(10 + (Hh - 30) * (v - lo) / Math.max(1e-9, hi - lo)).toFixed(1)}`).filter(Boolean).join(' ');
    const graf = meses.length ? `<figure class="acx-fig lbx-fig"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${Lg('Log loss del marcador por mes', 'Monthly score log loss')}"><polyline points="${pts(serie('REF_L'))}" class="ref"/><polyline points="${pts(serie('B'))}" class="b"/><polyline points="${pts(serie('H'))}" class="h"/></svg>
      <figcaption><span class="lbx-l ref"></span>${NOM.REF_L} <span class="lbx-l b"></span>${NOM.B} <span class="lbx-l h"></span>${NOM.H} · ${Lg('más abajo es mejor', 'lower is better')} · ${esc(meses[0] || '')} → ${esc(meses[meses.length - 1] || '')}</figcaption></figure>` : '';
    const R = ev && ev.resumen || {};
    return `${cabeza(Lg('Historial y precisión', 'History and accuracy'), Lg('Prospectivo (registrado antes del partido) y retrospectivo (reconstruido) se muestran separados.', 'Prospective and retrospective kept apart.'))}
      ${card(Lg('Prospectivo: predicciones registradas antes del inicio', 'Prospective'), ev ? tabla([Lg('Grupo', 'Group'), Lg('Modelo', 'Model'), 'n', 'Top 1', 'Top 3', 'Top 5', 'Log loss'], Object.entries(R).flatMap(([g, o]) => Object.entries(o).map(([k, t]) => [g === 'prueba_20' ? Lg('Prueba de 20', 'Test of 20') : Lg('Cohorte', 'Cohort'), esc(NOM[k] || k), nf(t.n), nf(t.top1), nf(t.top3), nf(t.top5), nf(t.logloss_marcador, 3)])))
        + nota(`${Lg('Pendientes de resultado', 'Pending')}: ${nf(ev.pendientes)}.`) : nota(Lg('Todavía no terminó ningún partido registrado.', 'No registered match has finished yet.')), 'acx-ancho')}
      ${card(Lg('Retrospectivo: evolución mensual (prueba final)', 'Retrospective: monthly'), `<label class="lbx-filtros"><span>${Lg('Desde', 'From')}</span><select data-lbxf="desde"><option value="">${Lg('Todo', 'All')}</option>${Object.keys(pm).map((m) => `<option ${U.lbxDesde === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>${graf}
        ${tabla([Lg('Mes', 'Month'), 'n', `${NOM.REF_L}`, `${NOM.B}`, `${NOM.H}`, `Top 1 B`], meses.map((m) => [esc(m), nf((pm[m].B || {}).n), nf((pm[m].REF_L || {}).logloss_marcador, 3), nf((pm[m].B || {}).logloss_marcador, 3), nf((pm[m].H || {}).logloss_marcador, 3), pc((pm[m].B || {}).top1)]))}`, 'acx-ancho')}`;
  }

  function vErrores() {
    const E = (BT().errores || {}).B || {}, c = E.causas || {}, tot = Object.values(c).reduce((a, b) => a + b, 0) || 1;
    return `${cabeza(Lg('Análisis de errores', 'Error analysis'), Lg('Por qué falla el marcador más probable. Lo que pasa después del inicio explica, pero nunca cambia la predicción original.', 'Why the top score fails.'))}
      <div class="acx-lay">${card(Lg('Causas (modelo principal, prueba final)', 'Causes'), `<ul class="lbx-barras">${Object.entries(c).map(([k, v]) => `<li class="${k === 'acierto' ? 'mejor' : ''}"><span>${esc(k)}</span><i style="width:${(100 * v / tot).toFixed(1)}%"></i><b>${pc(v / tot, 0)}</b></li>`).join('')}</ul>
        ${nota(Lg('Reglas: local sobreestimado si λ local − goles ≥ 1; visitante subestimado si goles − λ visitante ≥ 1; demasiados goles si el total previsto supera al real en 1,5; muy pocos si el real supera en 2; variabilidad natural si el resultado estaba en el top 5.', 'Rules.'))}`)}
      ${card(Lg('Sesgo de goles por liga (previsto − real)', 'Goal bias by league'), tabla([Lg('Liga', 'League'), 'n', Lg('Local', 'Home'), Lg('Visitante', 'Away')], Object.entries(E.sesgo_por_liga || {}).map(([k, v]) => [esc(LIGA[k] || k), nf(v.n), nf(v.local, 3), nf(v.visitante, 3)])) + nota(Lg('Negativo = el modelo previó menos goles de los que hubo.', 'Negative = under-predicted.')))}
      ${card(Lg('Marcadores reales más frecuentes', 'Most frequent actual scores'), tabla([Lg('Marcador', 'Score'), 'n', Lg('Frecuencia', 'Share')], (BT().frecuencia_real || []).map((f) => [esc(f.m), nf(f.n), pc(f.f)])))}</div>`;
  }

  function vCalibracion() {
    const C = BT().calibracion_top1 || {}, CC = (BT().calibracion_celdas || {}).H || (BT().calibracion_celdas || {}).B || [];
    const hm = BT().heatmap_promedio && (BT().heatmap_promedio.H || BT().heatmap_promedio.B), hr = BT().heatmap_real;
    const mini = (M, t) => M ? `<figure class="lbx-mini"><figcaption>${t}</figcaption>${calor({matrix_ppm: M.map((r) => r.map((q) => Math.round(q * 1e6))), top5: []}, null)}</figure>` : '';
    return `${cabeza(Lg('Calibración', 'Calibration'), Lg('¿Cuando decimos 12 %, pasa el 12 % de las veces? Con intervalos de confianza de Wilson.', 'Does 12 % happen 12 % of the time?'))}
      <div class="acx-lay">${card(Lg('Probabilidad del marcador más probable', 'Top-score probability'), tabla([Lg('Tramo', 'Band'), 'n', Lg('Dicho', 'Said'), Lg('Real', 'Actual'), 'IC 95 %'], (C.B || []).map((b) => [esc(b.tramo), nf(b.n), pc(b.dicho), pc(b.real), ic(b.ic)])) + nota(NOM.B))}
      ${card(Lg('Todas las celdas de la matriz', 'All matrix cells'), tabla([Lg('Tramo', 'Band'), Lg('Celdas', 'Cells'), Lg('Dicho', 'Said'), Lg('Real', 'Actual'), 'IC 95 %'], CC.map((b) => [esc(b.tramo), nf(b.celdas), pc(b.dicho, 2), pc(b.real, 2), ic(b.ic)])) + nota(NOM.H))}
      ${card(Lg('Matriz promedio: prevista contra real', 'Average matrix: predicted vs actual'), `<div class="lbx-par">${mini(hm, Lg('Prevista', 'Predicted'))}${mini(hr, Lg('Real', 'Actual'))}</div>`, 'acx-ancho')}
      ${v14Calib()}</div>`;
  }

  const V14 = () => P().v14 || null;
  const V14M = ['REF_L', 'REF_P', 'A', 'B', 'B2', 'C', 'D', 'F', 'G', 'H', 'X7', 'X16'];
  function v14Calib() {
    const v = V14(); if (!v || !v.metricas_v14) return '';
    const m = v.metricas_v14.modelos || {}, ks = V14M.filter((k) => m[k]);
    const tk = (x, k) => `${pc(x.topk[k].esperado)} / ${pc(x.topk[k].observado)}`;
    return card(Lg('Métricas de la investigación V14 (mismo universo)', 'V14 metrics (same universe)'), tabla([Lg('Modelo', 'Model'), 'Log loss', Lg('Brier conjunto', 'Joint Brier'), 'RPS 1X2', 'Brier 1X2'],
      ks.map((k) => [esc(NOM[k] || k), nf(m[k].logloss, 3), nf(m[k].brier_conjunto, 4), nf(m[k].rps_1x2, 4), nf(m[k].brier_1x2, 4)]))
      + nota(`${Lg('Prueba final, partidos donde todos los modelos tienen dato', 'Final test, common matches')}: ${nf(v.metricas_v14.n)}. ${Lg('Menos es mejor en las cuatro.', 'Lower is better.')}`), 'acx-ancho')
      + card(Lg('Top 1, 3 y 5: lo que dice el modelo contra lo que pasó', 'Top-k: said vs actual'), tabla([Lg('Modelo', 'Model'), 'Top 1', 'Top 3', 'Top 5'], ks.map((k) => [esc(NOM[k] || k), tk(m[k], '1'), tk(m[k], '3'), tk(m[k], '5')]))
      + nota(Lg('Primero lo dicho (masa promedio de los k marcadores más probables), después lo real (cuántas veces el resultado cayó entre esos k). Si están cerca, el modelo está bien calibrado.', 'Said vs actual.')))
      + card(Lg('PIT discreto: ¿los goles salen como dice el modelo?', 'Discrete PIT'), tabla([Lg('Modelo', 'Model'), Lg('Goles local', 'Home goals'), Lg('Goles visitante', 'Away goals'), Lg('Total', 'Total')],
        ks.map((k) => [esc(NOM[k] || k), ...['local', 'visitante', 'total'].map((t) => { const p = m[k].pit[t]; return `<span class="acx-rot ${p.chi2 > v.metricas_v14.modelos[k].pit_chi2_critico_9gl_95 ? 'err' : 'real'}">χ² ${nf(p.chi2, 1)}</span>`; })]))
        + nota(Lg('Diez tramos; si el modelo está calibrado, cada tramo tiene cerca del 10 % de los partidos. Con χ² mayor a 16,9 el desvío ya no se explica por azar (95 %). Semilla fija.', 'Ten bins; χ² above 16.9 is a significant miss.')));
  }

  function vCalidad() {
    const c = BT().cobertura || {}, f = BT().fuentes || {};
    return `${cabeza(Lg('Calidad de datos', 'Data quality'), Lg('Cobertura, faltantes y origen de cada dato. Un faltante se registra como faltante: nunca se reemplaza por cero.', 'Coverage and missing data.'))}
      <div class="acx-lay">${card(Lg('Cobertura por modelo (prueba final)', 'Coverage'), tabla([Lg('Modelo', 'Model'), Lg('Con predicción', 'With forecast'), Lg('Sin datos', 'No data')], Object.keys(c.por_modelo || {}).map((k) => [esc(NOM[k] || k), nf(c.por_modelo[k]), nf((c.sin_datos || {})[k])])) + nota(`${Lg('Partidos de la prueba', 'Test matches')}: ${nf(c.T)} · ${Lg('comunes a todos los modelos', 'common to all')}: ${nf(c.comunes)}`))}
      ${card(Lg('Fuentes y versiones', 'Sources and versions'), tabla([Lg('Fuente', 'Source'), Lg('Actualizado', 'Updated'), 'SHA-256'], [['football-data.org (data/partidos.json)', esc(f.fd_generado || '—'), `<span class="lbx-mono">${esc(String(f.fd_sha256 || '').slice(0, 16))}…</span>`],
        [Lg('API-Football (historial privado)', 'API-Football (private history)'), esc(f.af_actualizado || '—'), `<span class="lbx-mono">${esc(String(f.af_sha256 || '').slice(0, 16))}…</span>`]]) + nota(`${Lg('Versión del laboratorio', 'Lab version')}: ${esc(String(BT().lab || P().lab || '—'))} · ${Lg('generado', 'generated')} ${esc(hora(BT().generado))}`))}
      ${v14Calidad()}
      ${card(Lg('Variables: disponibles y faltantes', 'Variables'), tabla([Lg('Variable', 'Variable'), Lg('Estado', 'Status')], VARS().map(([v, s, cls]) => [esc(v), `<span class="acx-rot ${cls}">${esc(s)}</span>`])), 'acx-ancho')}</div>`;
  }
  const VARS = () => [
    [Lg('Historial de partidos (2024–2026, 9 ligas + 5 con una temporada)', 'Match history'), Lg('en uso', 'in use'), 'real'], [Lg('Últimos 5, 10 y 20 partidos', 'Last 5/10/20'), Lg('en uso (F)', 'in use (F)'), 'real'],
    [Lg('Goles a favor y en contra', 'Goals for/against'), Lg('en uso', 'in use'), 'real'], [Lg('Rendimiento de local y de visitante', 'Home/away form'), Lg('en uso (F)', 'in use (F)'), 'real'],
    [Lg('Fortaleza ofensiva y defensiva (Dixon-Coles)', 'Attack/defence'), Lg('en uso (B, G)', 'in use (B, G)'), 'real'], [Lg('Calidad de los rivales (vía Dixon-Coles y Elo)', 'Opponent quality'), Lg('en uso', 'in use'), 'real'],
    ['Rating Elo', Lg('en uso (D, F)', 'in use (D, F)'), 'real'], [Lg('xG y xGA históricos', 'Historical xG'), Lg('experimento E (API-Football)', 'experiment E'), 'est'],
    [Lg('Remates y remates al arco', 'Shots'), Lg('medido (X10, X11): sirve si falta el xG; encima del xG no suma', 'measured (X10, X11)'), 'real'], [Lg('Eficacia de definición y arqueros', 'Finishing/keepers'), Lg('medido (X12): no suma', 'measured (X12): no gain'), 'real'],
    [Lg('Distribución temporal de los goles', 'Goal timing'), Lg('disponible (eventos), falta probar', 'available, untested'), 'est'], [Lg('Descanso entre partidos', 'Rest days'), Lg('en uso (F)', 'in use (F)'), 'real'],
    [Lg('Alineaciones confirmadas', 'Confirmed line-ups'), Lg('faltante en el histórico (solo 1 h antes)', 'missing in history'), 'nd'], [Lg('Lesiones y suspensiones verificadas', 'Injuries/suspensions'), Lg('faltante (revisión legal pendiente)', 'missing'), 'nd'],
    [Lg('Cambios de entrenador', 'Coach changes'), Lg('faltante', 'missing'), 'nd'], [Lg('Viajes', 'Travel'), Lg('faltante', 'missing'), 'nd'], [Lg('Rendimiento por campeonato y por temporada', 'By competition/season'), Lg('en uso (por liga)', 'in use (by league)'), 'real']];

  function v14Calidad() {
    const v = V14(); if (!v || !v.auditoria) return '';
    const a = v.auditoria.api_football || {}, fd = v.auditoria.football_data || {}, fu = v.auditoria.fugas || {}, b = v.brier_produccion || {};
    return card(Lg('Auditoría de los datos (V14, ES-01)', 'Data audit'), tabla([Lg('Control', 'Check'), Lg('Resultado', 'Result')], [
      [Lg('Partidos terminados (historial API-Football)', 'Finished matches'), nf(a.terminados)], [Lg('Con estadísticas', 'With stats'), nf(a.con_estadisticas)], [Lg('Con xG de los dos equipos', 'With xG for both'), nf(a.con_xg_ambos)],
      [Lg('Competiciones', 'Competitions'), nf(a.competiciones)], [Lg('Ids duplicados', 'Duplicate ids'), nf(a.ids_duplicados)], [Lg('Sin goles', 'Missing goals'), nf(a.sin_goles)], [Lg('xG fuera de rango', 'xG out of range'), nf(a.xg_fuera_de_rango)],
      [Lg('Con prórroga o penales (copas, fuera del laboratorio)', 'Extra time or penalties'), nf(a.con_prorroga_o_penales)], [Lg('Partidos football-data.org', 'football-data.org matches'), nf(fd.total)],
      [Lg('Variables con un dato posterior al inicio (fuga)', 'Leakage'), nf(fu.partidos_con_dato_posterior)]]) + nota(esc(a.nota_90_min || '')))
      + card(Lg('Brier del 1X2 de producción (se revisa la cifra de ~0,63)', 'Production 1X2 Brier'), tabla([Lg('Tramo', 'Period'), 'n', Lg('Producción', 'Production'), Lg('Frecuencia pasada', 'Past frequency'), Lg('Uniforme', 'Uniform')],
        ['todo', 'desde_2026-03-01'].filter((k) => b[k]).map((k) => [k === 'todo' ? Lg('Todo', 'All') : Lg('Desde marzo de 2026', 'Since March 2026'), nf(b[k].n), nf(b[k].brier_suma, 4), nf(b[k].frecuencia_pasada, 4), nf(b[k].uniforme, 4)]))
        + nota(Lg('Suma de las tres clases (uniforme = 0,667, menos es mejor). Es un cálculo de solo lectura: producción no se toca.', 'Sum over 3 classes; read-only.')));
  }

  function v14Exp() {
    const v = V14(); if (!v || !v.maher_decaimiento) return '';
    const md = v.maher_decaimiento, po = v.potencia || {}, z = v.zip || {}, x = v.x16 || {};
    const dif = (d) => d ? `${nf(d.dif, 4)} <small class="lbx-ic">(${nf(d.ic95[0], 4)} a ${nf(d.ic95[1], 4)})</small>` : '—';
    return card(Lg('Maher con decaimiento temporal (V14, ES-04 y ES-012)', 'Maher with time decay'), tabla([Lg('Mitad de vida', 'Half-life'), Lg('Log loss en S2', 'S2 log loss'), Lg('Prueba final contra B', 'Final test vs B')],
      Object.entries(md.por_mitad_de_vida || {}).map(([k, r]) => [k === 'None' ? Lg('sin decaimiento', 'none') : `${k} ${Lg('días', 'days')}${String(md.elegida_en_S2) === k ? ' ✓' : ''}`, nf(r.S2_logloss, 4), dif(r.T_vs_B)]))
      + nota(`${Lg('Elegida en S2', 'Chosen on S2')}: ${esc(String(md.elegida_en_S2))} ${Lg('días', 'days')}. ${Lg('Con rho de Dixon-Coles', 'With DC rho')}: ${dif(md.DC_con_esa_mitad_T_vs_B)}. ${esc(md.nota || '')}`), 'acx-ancho')
      + card(Lg('Otras pruebas V14', 'Other V14 tests'), tabla([Lg('Prueba', 'Test'), Lg('Resultado', 'Result'), Lg('Lectura', 'Reading')], [
        [Lg('Poisson inflado en ceros (ES-14)', 'Zero-inflated Poisson'), `π = ${nf(z.pi_elegido_S1, 2)} · ${Lg('con π = 0,04', 'π = 0.04')}: ${dif(z.T_pi_004)}`, `<span class="acx-rot err">${Lg('no mejora: descartado', 'no gain')}</span>`],
        [esc(x.nombre || 'X16'), `${Lg('contra X7', 'vs X7')}: ${dif(x.T_vs_X7)}`, `<span class="acx-rot nd">${Lg('igual a X7: no suma', 'same as X7')}</span>`]]))
      + card(Lg('Potencia: cuántos partidos hacen falta', 'Statistical power'), tabla([Lg('Diferencia a detectar', 'Difference'), Lg('Partidos', 'Matches')],
        [...Object.entries(po.partidos_para_ver_dif_logloss || {}).map(([k, n]) => [`Log loss ${esc(k)}`, nf(n)]), ...Object.entries(po.partidos_para_ver_dif_top1 || {}).map(([k, n]) => [`Top 1 ${esc(k)}`, nf(n)])])
        + nota(`${Lg('Calculado con X7 contra B en la prueba final', 'X7 vs B')} (n ${nf(po.n)}; ${Lg('pares que difieren en el top 1', 'discordant top-1 pairs')} ${pc(po.top1_pares_discordantes)}). ${esc(po.nota || '')}`));
  }

  function vInvestigacion() {
    const ES = [['ES-001', Lg('Distribución de Poisson y estimación de goles', 'Poisson and goal estimation'), 'P0', Lg('implementado (A, REF_P)', 'implemented')], ['ES-002', 'Dixon-Coles', 'P0', Lg('implementado (B, principal)', 'implemented')],
      ['ES-003', Lg('Comparación contra plataformas externas', 'External platforms'), 'P0', Lg('estudio en informe privado; registrar sus pronósticos solo si sus términos lo permiten', 'private report')], ['ES-004', Lg('Validación histórica sin información futura', 'No-leak validation'), 'P0', Lg('implementado (S1/S2/T, walk-forward)', 'implemented')],
      ['ES-005', Lg('Poisson bivariado', 'Bivariate Poisson'), 'P1', Lg('implementado (C): λ3 = 0 en S1', 'implemented')], ['ES-006', Lg('Influencia del xG', 'xG influence'), 'P1', Lg('experimento E medido', 'measured')],
      ['ES-007', Lg('Modelos por liga', 'League models'), 'P1', Lg('medido por liga; ajuste propio pendiente', 'pending')], ['ES-008', 'Machine Learning', 'P2', Lg('implementado (F), peor que B', 'implemented')],
      ['ES-009', Lg('Modelos bayesianos', 'Bayesian'), 'P2', Lg('implementado (G)', 'implemented')], ['ES-010', Lg('Predicción durante el partido', 'In-play'), 'P2', Lg('después (AD Live Intelligence)', 'later')],
      ['ES-011', Lg('Combinación de modelos', 'Ensembles'), 'P2', Lg('implementado (H)', 'implemented')], ['ES-012', Lg('Auditoría previa a la publicación', 'Pre-release audit'), 'P3', Lg('condiciones del punto 15', 'conditions')]];
    const REF = [['Dixon, M. y Coles, S. (1997)', 'Modelling association football scores and inefficiencies in the football betting market. JRSS C 46(2).'], ['Karlis, D. y Ntzoufras, I. (2003)', 'Analysis of sports data by using bivariate Poisson models. JRSS D 52(3).'],
      ['Gneiting, T. y Raftery, A. (2007)', 'Strictly proper scoring rules, prediction, and estimation. JASA 102(477).'], ['Reade, J., Singleton, C. y Brown, A. (2021)', 'Evaluating strange forecasts: the curious case of football match scorelines. Scottish Journal of Political Economy 68(2).'],
      ['Maher, M. (1982)', 'Modelling association football scores. Statistica Neerlandica 36(3).']];
    return `${cabeza(Lg('Investigación científica', 'Scientific research'), Lg('Líneas de investigación comunes con ChatGPT (ES-###) y bibliografía. Mismos criterios de medición para los dos.', 'Shared research lines.'))}
      <div class="acx-lay">${card(Lg('Líneas de investigación', 'Research lines'), tabla(['Código', Lg('Investigación', 'Research'), Lg('Prioridad', 'Priority'), Lg('Estado', 'Status')], ES.map((r) => r.map(esc))), 'acx-ancho')}
      ${card(Lg('Bibliografía', 'References'), `<ul class="lbx-bib">${REF.map(([a, t]) => `<li><b>${esc(a)}</b> ${esc(t)}</li>`).join('')}</ul>`)}
      ${card(Lg('Dos capacidades separadas', 'Two capabilities'), tabla(['AD Prepartido Intelligence', 'AD Live Intelligence'], [[Lg('Pronóstico antes del encuentro (este laboratorio)', 'Pre-match (this lab)'), Lg('Actualización durante el encuentro (más adelante)', 'In-play (later)')], [Lg('Historial, forma y goles esperados', 'History and xG'), Lg('Rendimiento en vivo, tiempo restante y marcador actual', 'Live stats, time, score')]]))}
      ${card(Lg('Condiciones para mostrarlo a usuarios (punto 15)', 'Release conditions'), `<ul class="acx-chk"><li>${Lg('Evidencia suficiente y reproducible', 'Sufficient, reproducible evidence')}</li><li>${Lg('Probabilidades razonablemente calibradas', 'Calibrated')}</li><li>${Lg('Comparado con referencias simples', 'Compared to baselines')}</li><li>${Lg('Resultados negativos registrados', 'Negative results logged')}</li><li>${Lg('Limitaciones conocidas y una interfaz que no confunda probabilidad con certeza', 'Known limits')}</li><li>${Lg('Autorización expresa de Favio Delvalle', 'Explicit approval by the director')}</li></ul>`)}</div>`;
  }

  const VISTAS = {resumen: vResumen, proximos: vProximos, '1x2': v1x2, marcadores: vMarcadores, comparador: vComparador, experimentos: vExperimentos, historial: vHistorial, errores: vErrores, calibracion: vCalibracion, calidad: vCalidad, investigacion: vInvestigacion};

  function vista(arg) {
    cargar();
    const sub = String(arg || '').split('/')[1] || 'resumen', f = VISTAS[sub] || vResumen;
    if (D.estado === 'cargando' && !D.paq) return `<div class="acx-pag lbx">${sello()}<p class="alerta info">${Lg('Cargando el laboratorio…', 'Loading…')}</p></div>`;
    return `<div class="acx-pag lbx">${sello()}${subnav(VISTAS[sub] ? sub : 'resumen')}${aviso()}${f()}</div>`;
  }

  /* ---------------- exportar (CSV y JSON del paquete que se está viendo) ---------------- */
  function bajar(nombre, tipo, txt) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type: tipo})); a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function exportar(fmt) {
    const p = paquete(), pre = esEj() ? 'EJEMPLO_' : '';
    if (fmt === 'json') return bajar(pre + 'ad_lab_marcadores.json', 'application/json', JSON.stringify(p, null, 1));
    const q = (s) => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
    const filas = [['match', 'modelo', 'liga', 'inicio_utc', 'local', 'visitante', 'lambda_local', 'lambda_visit', 'top1', 'top3', 'top5', 'p1', 'px', 'p2', 'mas_2_5', 'ambos_marcan', 'real', 'acierto_top1', 'acierto_top5', 'hash', 'origen'].join(',')];
    (p.predicciones || []).filter((x) => x.top5).forEach((x) => { const e = evalDe(x.match, x.model);
      filas.push([x.match, x.model, x.comp, x.kickoff, x.home, x.away, x.lambda_ && x.lambda_[0], x.lambda_ && x.lambda_[1], x.top5[0][0], x.top5.slice(0, 3).map((t) => t[0]).join(' '), x.top5.map((t) => t[0]).join(' '),
        ...(x.p1x2 || []).map((v) => (+v).toFixed(4)), x.over25, x.btts, e ? e.real : '', e ? e.acierto_top1 : '', e ? e.acierto_top5 : '', x.hash, esEj() ? 'EJEMPLO' : 'prospectivo'].map(q).join(',')); });
    bajar(pre + 'ad_lab_marcadores.csv', 'text/csv;charset=utf-8', '\ufeff' + filas.join('\n'));
  }

  /* ---------------- enrutado: se cuelga de #admin (después de admin-centro.js) ---------------- */
  const prev = V.admin;
  V.admin = (arg) => {
    const a = String(arg || '').split('/')[0];
    if (a !== 'lab') return typeof prev === 'function' ? prev(arg) : '';
    if (real()) { const s = sesReal(); if (!s || !s.rol) return typeof prev === 'function' ? prev(arg) : ''; }   /* "Sección no disponible" de cuentas-v2.js */
    const pv = AC().puedeVer;
    if (pv && !pv('lab')) return `<div class="acx-pag"><div class="acx-vacio"><h1>AD Intelligence Lab</h1><p>${Lg('Tu rol no tiene acceso al laboratorio. Solo admin y analista.', 'Admins and analysts only.')}</p><a class="btn pri" href="#admin-centro">${Lg('Volver al resumen', 'Back')}</a></div></div>`;
    return vista(arg);
  };
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-lbxexp]'); if (!t) return; exportar(t.dataset.lbxexp);
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.lbxel) {
      const p = proxDe({match: t.dataset.lbxel}), box = t.closest('.lbx-elegi'); if (!p || !box) return;
      const v = (l) => +box.querySelector(`[data-lado="${l}"]`).value, r = box.querySelector('[data-lbxelr]'); if (r) r.innerHTML = textoPct(p, v('h'), v('a')); return;
    }
    if (t.dataset && t.dataset.lbxf) {
      const k = t.dataset.lbxf; if (k === 'liga') U.lbxLiga = t.value; if (k === 'modelo') U.lbxMod = t.value || 'B'; if (k === 'grupo') U.lbxGrupo = t.value; if (k === 'desde') U.lbxDesde = t.value;
      A.rerender(); const n = document.querySelector(`[data-lbxf="${k}"]`); if (n) n.focus(); return;
    }
    if (t.dataset && t.dataset.lbxarchivo && t.files && t.files[0]) {
      const r = new FileReader();
      r.onload = () => { try { const o = JSON.parse(r.result); if (!o || !o.backtest) throw new Error('formato'); D.paq = o; D.origen = 'archivo'; D.estado = 'ok'; A.rerender(); } catch (e) { alert(Lg('El archivo no es un paquete del laboratorio (panel_lab.json).', 'Not a lab package.')); } };
      r.readAsText(t.files[0]);
    }
  });
  window.ADX = Object.assign(window.ADX, {labMarcadores: {usar: (o) => { D.paq = o; D.origen = 'archivo'; D.estado = 'ok'; if (/^#admin-lab/.test(location.hash)) A.rerender(); }, estado: () => ({estado: D.estado, origen: D.origen, ejemplo: esEj()}), SECC,
    /* para #probabilidades y la boleta (solo admin): asegurar() trae el paquete del servidor si la sesión tiene rol;
       partido({id | match | home, away, kickoff}) → {top3, top5, p1x2, matrix_ppm, modelo} o null; pct(partido, h, a) → 0..1 o null */
    asegurar: async () => { if (!D.paq && sesReal() && sesReal().rol) await cargar(); return D.estado === 'ok' && !esEj(); },
    partido: (q) => (esEj() ? null : proxDe(q)), pct: (q, h, a) => (esEj() ? null : pctDe(proxDe(q), +h, +a))}});
  if (/^#admin-lab/.test(location.hash)) setTimeout(() => A.rerender(), 0);
})();
