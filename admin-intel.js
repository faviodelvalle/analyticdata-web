/* AD ADMIN INTELLIGENCE (#admin-intel) · orden de FAVIO "AD PERSONAL DASHBOARD & ADMIN INTELLIGENCE V1.0" (8-dic-2026), puntos 14 a 19 y 21.
   Pestaña nueva de la consola de administración (admin.js). Se carga ANTES de cuentas-v2.js: así el control de rol de
   cuentas-v2 (con servidor, toda la administración es solo para cuentas con rol) también cubre esta pestaña.
   Reglas: solo números agregados y anónimos; nunca correos ni importes por persona. La vista previa usa datos ficticios.
   No duplica: el consumo detallado de API-Football sigue en #admin-analytics (ligas-hoy.js) y la calibración completa en #lab. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const U = S.ui || (S.ui = {});
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg && S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const LSg = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const LSp = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* nada */ } };
  const CU = () => A.cuenta || null;
  const real = () => !!(CU() && CU().estado && CU().estado() === 'listo');
  const fn = (f) => typeof f === 'function';
  const fH = (f) => { const d = new Date(f); return isNaN(d) ? '—' : d.toLocaleString(LOC(), {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'}); };

  const SECS = () => [['resumen', Lg('Resumen', 'Overview')], ['usuarios', Lg('Usuarios', 'Users')], ['funciones', Lg('Funcionalidades', 'Features')], ['motor', Lg('Motor probabilístico', 'Probability engine')], ['datos', Lg('Partidos y DataBank', 'Matches & DataBank')], ['api', Lg('Control de API', 'API control')], ['seguridad', Lg('Seguridad y permisos', 'Security & permissions')], ['auditoria', Lg('Auditoría', 'Audit')], ['vista', Lg('Vista previa', 'Preview')]];
  const kpi = (t, v, s, c = '') => `<div class="adi-kpi"><span>${t}</span><b class="${c}">${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
  const card = (t, h, id = '') => `<section class="adi-card"${id ? ` id="${id}"` : ''}><h3>${t}</h3>${h}</section>`;
  const est = (ok, t) => `<span class="adi-est ${ok === true ? 'ok' : ok === false ? 'ko' : 'av'}">${ok === true ? '●' : ok === false ? '✕' : '◐'} ${t}</span>`;

  /* ================= inventario de módulos (punto 17) ================= */
  const verDe = (arch) => { const s = [...document.scripts].find((x) => (x.getAttribute('src') || '').split('?')[0] === arch); if (!s) return {v: null, f: null}; const q = (s.getAttribute('src').split('?v=')[1] || ''); const m = q.match(/^(\d{4})(\d{2})(\d{2})/); return {v: q || Lg('sin versión', 'no version'), f: m ? `${m[1]}-${m[2]}-${m[3]}` : null}; };
  const MOD = () => [
    {k: 'analytic', n: 'AD Analytic', arch: 'app.js', rutas: ['partidos', 'hoy', 'partido', 'competiciones'], chk: () => S.P.length > 0 && fn(V.partidos), datos: () => `${nf(S.P.length)} ${Lg('partidos', 'matches')} · ${Lg('datos al', 'data as of')} ${S.gen ? fH(S.gen) : '—'}`, dep: 'football-data.org · modelo v2 (Dixon-Coles + Elo) · data/partidos.json', pruebas: ['estructura_aceptacion.js', 'ficha_partido_aceptacion.js'], pend: Lg('Revisión de licencias antes de abrir al público.', 'License review before public launch.')},
    {k: 'team', n: 'AD Team Intelligence', arch: 'equipo-intel.js', rutas: ['equipos', 'equipo'], chk: () => !!A.teamIntel && fn(V.equipos), datos: () => 'data/equipos/*.json', dep: 'API-Football Pro', pruebas: ['team_intelligence_aceptacion.js'], pend: Lg('Ventanas largas con historia 2025/26.', 'Long windows with 2025/26 history.')},
    {k: 'trends', n: 'AD Trends Intelligence', arch: 'equipo-intel.js', rutas: ['equipo'], chk: () => !!A.teamIntel, datos: () => Lg('pestaña Tendencias de cada equipo', 'Trends tab per team'), dep: 'AD Team Intelligence', pruebas: ['team_intelligence_aceptacion.js'], pend: Lg('Tendencias por liga completa.', 'League-wide trends.')},
    {k: 'live', n: 'AD Live Probability Intelligence', arch: 'live-center.js', rutas: ['envivo'], chk: () => fn(A.vivoHist) && fn(V.envivo), datos: () => Lg('Supabase vivo_af + vivo_af_hist', 'Supabase live tables'), dep: 'API-Football Pro · función vivo-apif', pruebas: ['builder_coherencia.js'], pend: Lg('Etapa 2 con el historial del servidor.', 'Stage 2 with server history.')},
    {k: 'momentum', n: 'AD Match Momentum', arch: 'momento.js', rutas: ['partido', 'equipo'], chk: () => fn(A.momentoEquipo), datos: () => Lg('forma y momento del modelo', 'model form and momentum'), dep: 'AD Analytic', pruebas: [], pend: Lg('Momento minuto a minuto en vivo.', 'Minute-by-minute live momentum.')},
    {k: 'slip', n: 'AD Analysis Slip', arch: 'jugada.js', rutas: ['jugada', 'boleta'], chk: () => !!(A.jugada && fn(A.jugada.sels)) && fn(V.jugada), datos: () => `${nf(LSg('ad_analisis_guardados', []).length)} ${Lg('análisis guardados en este navegador', 'analyses saved in this browser')}`, dep: 'AD Analytic · motor-probabilidad.js · boleta-ia.js', pruebas: ['mi_analisis_aceptacion.js', 'multimercado_v4_aceptacion.js', 'probabilidad_punto23.test.js'], pend: Lg('Córners y tarjetas sin dato final por partido.', 'No final corners/cards per match.')},
    {k: 'sim', n: 'AD Simulator', arch: 'simlab.js', rutas: ['simulador'], chk: () => fn(V.simulador), datos: () => Lg('simulador de partidos y multimercado', 'match and multi-market simulator'), dep: 'AD Analytic', pruebas: ['multimercado_v4_aceptacion.js'], pend: '—'},
    {k: 'portal', n: 'AD Personal Dashboard', arch: 'portal.js', rutas: ['portal', 'banca', 'seguimiento', 'cuenta'], chk: () => !!A.portal && !!A.banca && fn(V.portal), datos: () => Lg('Mi banca + análisis guardados (banca_usuario, analisis_usuario)', 'Bankroll + saved analyses'), dep: 'banca.js · cuentas-v2.js · SQL 005/012', pruebas: ['portal_recorrido.js'], pend: Lg('SQL 012 en el servidor; MFA del administrador.', 'SQL 012 on server; admin MFA.')},
    {k: 'databank', n: 'AD DataBank', arch: 'app.js', rutas: ['admin'], chk: () => S.P.length > 1000 && Object.keys(S.E || {}).length > 100, datos: () => `${nf(S.P.length)} ${Lg('partidos', 'matches')} · ${nf(Object.keys(S.E || {}).length)} ${Lg('equipos', 'teams')} · ${nf((S.C || []).length)} ${Lg('competiciones', 'competitions')}`, dep: Lg('football-data, Wyscout (CC BY), football-data.co.uk (ROJO: solo prototipo)', 'football-data, Wyscout, football-data.co.uk (RED)'), pruebas: [], pend: Lg('Reemplazar fuentes en ROJO antes de abrir al público.', 'Replace RED sources before public launch.')}];
  function estadoMods() {
    const errs = LSg('ad_err_log', []);
    return MOD().map((m) => { let ok = false; try { ok = !!m.chk(); } catch (e) { ok = false; }
      const rutasOk = m.rutas.filter((r) => fn(V[r])), ver = verDe(m.arch), E = errs.filter((x) => m.rutas.some((r) => (x.r || '').replace('#', '').split('-')[0] === r));
      return Object.assign({}, m, {ok, rutasOk, ver, errores: E.length, ultErr: E.length ? E[E.length - 1] : null}); });
  }
  function sFunciones() {
    const M = estadoMods(), base = LSg('ad_func_base', null), prueba = LSg('ad_func_prueba', null);
    const regr = base ? M.filter((m) => base[m.k] && ((base[m.k].ok && !m.ok) || base[m.k].rutas.some((r) => !m.rutasOk.includes(r)))) : [];
    const filas = M.map((m) => { const pr = prueba && prueba.r[m.k];
      return `<tr><td data-l="${Lg('Módulo', 'Module')}"><b>${esc(m.n)}</b><small>${esc(m.arch)}</small></td><td data-l="${Lg('Estado', 'Status')}">${est(m.ok && m.rutasOk.length === m.rutas.length ? true : m.ok ? null : false, m.ok ? (m.rutasOk.length === m.rutas.length ? Lg('operativo', 'operational') : Lg('rutas faltantes', 'missing routes')) : Lg('no carga', 'not loaded'))}</td>
        <td data-l="${Lg('Versión', 'Version')}">${esc(m.ver.v || '—')}<small>${m.ver.f ? Lg('actualizado', 'updated') + ' ' + m.ver.f : ''}</small></td><td data-l="${Lg('Datos', 'Data')}">${esc(m.datos())}</td>
        <td data-l="${Lg('Errores (este navegador)', 'Errors (this browser)')}">${m.errores ? `<span class="adi-ko">${m.errores}</span><small>${esc((m.ultErr && m.ultErr.m) || '')}</small>` : '<span class="adi-ok">0</span>'}</td>
        <td data-l="${Lg('Pruebas', 'Tests')}">${m.pruebas.length ? m.pruebas.map((p) => `<small>${esc(p)}</small>`).join('') : '<small>—</small>'}${pr ? `<small class="${pr.ok ? 'adi-ok' : 'adi-ko'}">${Lg('render', 'render')} ${pr.ok ? 'OK' : Lg('falló', 'failed')}: ${esc(pr.det)}</small>` : ''}</td>
        <td data-l="${Lg('Dependencias', 'Dependencies')}"><small>${esc(m.dep)}</small></td><td data-l="${Lg('Pendiente', 'Pending')}"><small>${esc(m.pend)}</small></td></tr>`; }).join('');
    return `${regr.length ? `<p class="adi-ej" role="alert"><b>${Lg('Posible regresión', 'Possible regression')}:</b> ${regr.map((m) => esc(m.n)).join(', ')} ${Lg('funcionaba en la referencia y ahora no.', 'worked in the baseline and now does not.')}</p>` : base ? `<p class="adi-nota">✓ ${Lg('Sin regresiones contra la referencia del', 'No regressions against the baseline of')} ${fH(base._t)}.</p>` : ''}
      <div class="adi-kpis">${kpi(Lg('Módulos', 'Modules'), nf(M.length))}${kpi(Lg('Operativos', 'Operational'), nf(M.filter((m) => m.ok && m.rutasOk.length === m.rutas.length).length), '', 'adi-ok')}${kpi(Lg('Con problemas', 'With issues'), nf(M.filter((m) => !m.ok || m.rutasOk.length < m.rutas.length).length), '', M.some((m) => !m.ok) ? 'adi-ko' : '')}${kpi(Lg('Errores registrados', 'Logged errors'), nf(LSg('ad_err_log', []).length), Lg('últimos 50, este navegador', 'last 50, this browser'))}${kpi(Lg('Prueba de render', 'Render test'), prueba ? fH(prueba.t) : '—')}</div>
      ${card(Lg('Inventario de módulos', 'Module inventory'), `<div class="scroll"><table class="adi-t"><thead><tr><th>${Lg('Módulo', 'Module')}</th><th>${Lg('Estado', 'Status')}</th><th>${Lg('Versión', 'Version')}</th><th>${Lg('Datos', 'Data')}</th><th>${Lg('Errores', 'Errors')}</th><th>${Lg('Pruebas', 'Tests')}</th><th>${Lg('Dependencias', 'Dependencies')}</th><th>${Lg('Pendiente', 'Pending')}</th></tr></thead><tbody>${filas}</tbody></table></div>
        <div class="fila-btn"><button class="btn pri" type="button" data-adiprobar="1">${Lg('Probar todas las pantallas ahora', 'Test all screens now')}</button><button class="btn" type="button" data-adibase="1">${Lg('Fijar este estado como referencia', 'Set this state as baseline')}</button><button class="btn" type="button" data-adierr="1">${Lg('Vaciar registro de errores', 'Clear error log')}</button></div>
        <p class="adi-nota">${Lg('"Probar" arma cada pantalla de cada módulo y avisa si alguna falla o queda vacía. Con una referencia fijada, si una actualización desactiva una función que antes andaba, aparece arriba como posible regresión. Las pruebas automáticas completas (Playwright) están en pruebas/.', '"Test" renders every screen; with a baseline, regressions show above.')}</p>`)}`;
  }
  function probarTodo() {
    const r = {};
    for (const m of MOD()) { let ok = true, det = '';
      for (const ru of m.rutas) { if (!fn(V[ru])) { ok = false; det = `#${ru} ${Lg('no existe', 'missing')}`; break; } try { const h = String(V[ru]('') || ''); if (h.length < 40) { ok = false; det = `#${ru} ${Lg('vacía', 'empty')}`; break; } } catch (e) { ok = false; det = `#${ru}: ${String(e && e.message || e).slice(0, 80)}`; break; } }
      r[m.k] = {ok, det: ok ? `${m.rutas.length} ${Lg('pantallas', 'screens')}` : det}; }
    LSp('ad_func_prueba', {t: new Date().toISOString(), r});
  }

  /* ================= auditoría del motor (punto 18) ================= */
  let MC = null;
  function motor() {
    if (MC && MC.n0 === S.P.length) return MC;
    const F = (S.P || []).filter((q) => q.st === 'FINISHED' && q.gl != null && q.m && q.m.p1 != null);
    const cl = (v) => Math.min(1 - 1e-6, Math.max(1e-6, v));
    const reg = (X) => X.length ? {n: X.length, br: X.reduce((s, z) => s + z.b, 0) / X.length, ll: X.reduce((s, z) => s + z.l, 0) / X.length} : null;
    const X = F.map((q) => { const y = q.gl > q.gv ? 0 : q.gl === q.gv ? 1 : 2, P = [q.m.p1, q.m.px, q.m.p2]; return {q, y, b: P.reduce((s, v, i) => s + (v - (i === y ? 1 : 0)) ** 2, 0), l: -Math.log(cl(P[y])), P}; });
    const porComp = Object.entries(X.reduce((o, z) => { (o[z.q.c] ||= []).push(z); return o; }, {})).map(([c, L]) => ({c, nom: (S.CC && S.CC[c] && S.CC[c].n) || c, ...reg(L)})).filter((x) => x.n >= 30).sort((a, z) => z.n - a.n);
    const porMes = Object.entries(X.reduce((o, z) => { (o[(z.q.f || '').slice(0, 7)] ||= []).push(z); return o; }, {})).map(([m, L]) => ({m, ...reg(L)})).filter((x) => x.n >= 20).sort((a, z) => a.m.localeCompare(z.m)).slice(-18);
    const bins = Array.from({length: 10}, () => ({n: 0, p: 0, o: 0})); for (const z of X) z.P.forEach((v, i) => { const k = bins[Math.min(9, Math.floor(v * 10))]; k.n++; k.p += v; k.o += i === z.y ? 1 : 0; });
    /* categorías: goles con el mismo modelo de toda la web (A.jugada.golesModelo), últimos 1.500 partidos */
    const cat = [['1X2', reg(X)]];
    if (A.jugada && fn(A.jugada.golesModelo)) for (const [t, cod, ok] of [[Lg('Más de 2,5 goles', 'Over 2.5 goals'), 'T:o:2.5', (q) => q.gl + q.gv > 2.5], [Lg('Ambos marcan', 'BTTS'), 'btts', (q) => q.gl > 0 && q.gv > 0], [Lg('Más de 1,5 goles', 'Over 1.5 goals'), 'T:o:1.5', (q) => q.gl + q.gv > 1.5]]) {
      const Y = []; for (const z of X.slice(-1500)) { let p = null; try { p = A.jugada.golesModelo(z.q, cod); } catch (e) { p = null; } if (p == null || !isFinite(p)) continue; const y = ok(z.q) ? 1 : 0; Y.push({b: (p - y) ** 2, l: -Math.log(cl(y ? p : 1 - p))}); } cat.push([t, reg(Y)]); }
    MC = {n0: S.P.length, tot: reg(X), nFin: (S.P || []).filter((q) => q.st === 'FINISHED').length, nEst: (S.P || []).filter((q) => q.m && q.m.p1 != null).length, porComp, porMes, bins, cat};
    return MC;
  }
  const RM = {d: null, pedido: false, err: false};
  function registroModelo() {
    if (RM.pedido) return; RM.pedido = true;
    fetch('data/registro_modelo.json').then((r) => r.json()).then((d) => { RM.d = d; if (/^#admin-intel-motor/.test(location.hash)) A.rerender(); }).catch(() => { RM.err = true; });
  }
  function versiones() {
    if (!RM.d) return `<p class="adi-nota">${RM.err ? Lg('No se pudo leer data/registro_modelo.json.', 'Could not read the model registry.') : Lg('Cargando el registro de predicciones congeladas…', 'Loading frozen predictions…')}</p>`;
    const P = RM.d.predicciones || [], ult = new Map(); for (const x of P) { const o = ult.get(x.i); if (!o || x.n < o.n) ult.set(x.i, x); }
    let n = 0, bF = 0, bA = 0, nA = 0;
    for (const x of ult.values()) { const q = S.byId && S.byId.get(x.i); if (!q || q.st !== 'FINISHED' || q.gl == null) continue; const y = q.gl > q.gv ? 0 : q.gl === q.gv ? 1 : 2; n++; bF += x.p.reduce((s, v, i) => s + (v - (i === y ? 1 : 0)) ** 2, 0); if (q.m && q.m.p1 != null) { nA++; bA += [q.m.p1, q.m.px, q.m.p2].reduce((s, v, i) => s + (v - (i === y ? 1 : 0)) ** 2, 0); } }
    return `<div class="adi-kpis">${kpi(Lg('Predicciones congeladas', 'Frozen predictions'), nf(P.length), `${Lg('modelo', 'model')} ${esc(RM.d.modelo || '')} · ${Lg('sello encadenado sha256', 'chained sha256 seal')}`)}${kpi(Lg('Ya evaluadas', 'Evaluated'), nf(n))}${kpi(Lg('Brier congelado (antes del partido)', 'Frozen Brier (pre-match)'), n ? nf(bF / n, 3) : '—')}${kpi(Lg('Brier de la base actual, mismos partidos', 'Current base Brier, same matches'), nA ? nf(bA / nA, 3) : '—', nA ? `${nf(nA)} ${Lg('partidos', 'matches')}` : '')}</div>
      <p class="adi-nota">${Lg('Comparación entre versiones: la predicción congelada antes del partido contra la que hoy tiene la base para esos mismos partidos. Si la base mejora mucho más que la congelada, hay que revisar que no se esté usando información posterior al partido.', 'Version comparison: frozen pre-match prediction vs current base for the same matches.')}</p>`;
  }
  function lineaSVG(P, campo, fmt) {
    if (P.length < 2) return `<p class="adi-nota">${Lg('Faltan meses con suficientes partidos.', 'Not enough months.')}</p>`;
    const W = 640, H = 190, x0 = 46, x1 = W - 10, y0 = 12, y1 = H - 30, v = P.map((p) => p[campo]), lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 0.01;
    const X = (i) => x0 + (i * (x1 - x0)) / (P.length - 1), Y = (z) => y1 - ((z - lo + sp * 0.1) / (sp * 1.2)) * (y1 - y0);
    return `<svg class="adi-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Evolución mensual del Brier', 'Monthly Brier')}">${[lo, (lo + hi) / 2, hi].map((z) => `<line x1="${x0}" x2="${x1}" y1="${Y(z)}" y2="${Y(z)}" stroke="#1E2D48"/><text x="${x0 - 6}" y="${Y(z) + 4}" fill="#8F9DBB" font-size="11" text-anchor="end">${fmt(z)}</text>`).join('')}
      <path d="${P.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p[campo]).toFixed(1)}`).join('')}" fill="none" stroke="#22D3EE" stroke-width="2"/>${P.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p[campo]).toFixed(1)}" r="4" fill="#22D3EE"><title>${p.m}: ${fmt(p[campo])} (${p.n})</title></circle>`).join('')}
      ${[0, P.length - 1].map((i) => `<text x="${X(i)}" y="${H - 10}" fill="#8F9DBB" font-size="11" text-anchor="${i ? 'end' : 'start'}">${P[i].m}</text>`).join('')}</svg>`;
  }
  function sMotor() {
    registroModelo();
    const M = motor();
    if (!M.tot) return card(Lg('Motor probabilístico', 'Probability engine'), `<p class="adi-nota">${Lg('Todavía no cargaron los partidos.', 'Matches not loaded yet.')}</p>`);
    const cal = M.bins.filter((b) => b.n >= 20).map((b, i) => `<tr><td data-l="${Lg('Franja', 'Band')}">${nf(100 * b.p / b.n, 0)} %</td><td data-l="${Lg('Casos', 'Cases')}">${nf(b.n)}</td><td data-l="${Lg('Observado', 'Observed')}">${nf(100 * b.o / b.n, 1)} %</td><td data-l="${Lg('Diferencia', 'Gap')}" class="${Math.abs(b.o / b.n - b.p / b.n) > 0.05 ? 'adi-av' : ''}">${b.o / b.n - b.p / b.n >= 0 ? '+' : '−'}${nf(Math.abs(100 * (b.o / b.n - b.p / b.n)), 1)} pp</td></tr>`).join('');
    return `<div class="adi-kpis">${kpi(Lg('Estimaciones generadas', 'Estimates generated'), nf(M.nEst), Lg('partidos con 1X2 del modelo', 'matches with model 1X2'))}${kpi(Lg('Estimaciones evaluadas', 'Estimates evaluated'), nf(M.tot.n))}${kpi('Brier 1X2', nf(M.tot.br, 3), Lg('más bajo es mejor · uniforme = 0,667', 'lower is better'))}${kpi('Log Loss 1X2', nf(M.tot.ll, 3), Lg('uniforme = 1,099', 'uniform = 1.099'))}${kpi(Lg('Partidos terminados', 'Finished matches'), nf(M.nFin))}</div>
      <div class="adi-grid">${card(Lg('Evolución mensual del Brier 1X2', 'Monthly 1X2 Brier'), lineaSVG(M.porMes, 'br', (z) => nf(z, 3)))}
      ${card(Lg('Calibración 1X2', '1X2 calibration'), `<div class="scroll"><table class="adi-t"><thead><tr><th>${Lg('Estimado', 'Estimated')}</th><th>${Lg('Casos', 'Cases')}</th><th>${Lg('Observado', 'Observed')}</th><th>${Lg('Diferencia', 'Gap')}</th></tr></thead><tbody>${cal}</tbody></table></div><p class="adi-nota">${Lg('Detalle completo, intervalos y escenarios en', 'Full detail in')} <a href="#lab">Research Lab</a>.</p>`)}</div>
      ${card(Lg('Errores por categoría estadística', 'Errors by statistical category'), `<div class="scroll"><table class="adi-t"><thead><tr><th>${Lg('Categoría', 'Category')}</th><th>${Lg('Casos', 'Cases')}</th><th>Brier</th><th>Log Loss</th></tr></thead><tbody>${M.cat.map(([t, r]) => `<tr><td data-l="${Lg('Categoría', 'Category')}">${esc(t)}</td><td data-l="${Lg('Casos', 'Cases')}">${r ? nf(r.n) : '—'}</td><td data-l="Brier">${r ? nf(r.br, 3) : '—'}</td><td data-l="Log Loss">${r ? nf(r.ll, 3) : '—'}</td></tr>`).join('')}<tr><td data-l="${Lg('Categoría', 'Category')}">${Lg('Córners y tarjetas', 'Corners and cards')}</td><td colspan="3" class="adi-nd">${Lg('s/d: la base no tiene el dato final por partido', 'n/a: no final data per match')}</td></tr></tbody></table></div><p class="adi-nota">${Lg('En goles el Brier es de una sola probabilidad (sí/no): no se compara directo con el 1X2, que suma tres.', 'Goal Brier is binary, not comparable with 3-way 1X2.')}</p>`)}
      ${card(Lg('Errores por competición (mínimo 30 partidos)', 'Errors by competition (min. 30)'), `<div class="scroll"><table class="adi-t"><thead><tr><th>${Lg('Competición', 'Competition')}</th><th>${Lg('Partidos', 'Matches')}</th><th>Brier</th><th>Log Loss</th><th>${Lg('Calidad de muestra', 'Sample quality')}</th></tr></thead><tbody>${M.porComp.slice(0, 20).map((x) => `<tr><td data-l="${Lg('Competición', 'Competition')}">${esc(x.nom)}</td><td data-l="${Lg('Partidos', 'Matches')}">${nf(x.n)}</td><td data-l="Brier" class="${x.br > M.tot.br + 0.03 ? 'adi-av' : ''}">${nf(x.br, 3)}</td><td data-l="Log Loss">${nf(x.ll, 3)}</td><td data-l="${Lg('Calidad', 'Quality')}">${x.n >= 300 ? Lg('buena', 'good') : x.n >= 100 ? Lg('media', 'fair') : Lg('baja', 'low')}</td></tr>`).join('')}</tbody></table></div>`)}
      ${card(Lg('Errores por minuto (en vivo)', 'Errors by minute (live)'), `<p class="adi-nota">${Lg('La base histórica no guarda el minuto de cada gol, así que el error por minuto todavía no se puede medir con miles de partidos. El en vivo guarda sus momentos desde el 8-dic (tabla vivo_af_hist); la calibración por competición del en vivo está en', 'Per-minute error needs live history (since Dec 8).')} <a href="#envivo">${Lg('En vivo', 'Live')}</a>.</p>`)}
      ${card(Lg('Versiones del modelo y comparación', 'Model versions and comparison'), versiones())}
      <p class="adi-nota">${Lg('Regla: los resultados económicos de las personas nunca se usan para personalizar recomendaciones. Esta auditoría mide solo probabilidades contra resultados deportivos.', 'Rule: personal money results are never used to personalise recommendations.')}</p>`;
  }

  /* ================= usuarios agregados (punto 15) ================= */
  const RU = {d: null, err: null, pedido: false};
  function pedirUsuarios(forzar) {
    if (!real() || (RU.pedido && !forzar)) return; RU.pedido = true; RU.err = null;
    CU().rest('rpc/admin_portal_resumen', {metodo: 'POST', cuerpo: {}}).then((d) => { RU.d = d; A.rerender(); }).catch((e) => { RU.err = /admin_portal_resumen|PGRST202|42883|404/i.test(String(e && e.message) + (e && (e.code || e.status) || '')) ? 'sin_sql' : (e && e.message) || 'error'; A.rerender(); });
  }
  function ejemploU() {
    return {registrados: 1240, nuevos_7: 86, nuevos_30: 310, activos_7: 402, activos_30: 911, con_banca: 214, con_analisis: 530, analisis: 4120, operaciones: 3310, pendientes: 140, finalizadas: 3050, bajas_pendientes: 2, accesos_excepcionales_30: 0, errores_7: 17,
      por_moneda: [{moneda: 'ARS', usuarios: 160, operaciones: 2500, importe_liquidado: 41000000, neto: -2900000}, {moneda: 'USD', usuarios: 31, operaciones: 520, importe_liquidado: 18000, neto: -900}],
      uso_rutas_7: [['partidos', 5200], ['jugada', 3100], ['envivo', 2600], ['equipo', 1900], ['portal', 1200], ['banca', 700]].map(([ruta, n]) => ({ruta, n})),
      dispositivos_7: [{tipo: 'movil', perfil: 'registrado', n: 2100}, {tipo: 'movil', perfil: 'invitado', n: 1800}, {tipo: 'escritorio', perfil: 'registrado', n: 900}, {tipo: 'tablet', perfil: 'invitado', n: 240}],
      sesiones_dia: Array.from({length: 30}, (_, i) => ({d: new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10), n: 120 + Math.round(40 * Math.sin(i / 3)) + i * 3}))};
  }
  function sUsuarios() {
    pedirUsuarios(false);
    const ej = !!U.adiEj, d = ej ? ejemploU() : RU.d;
    const cab = ej ? `<p class="adi-ej" role="status"><b>EJEMPLO</b> · ${Lg('números inventados para ver el diseño', 'made-up numbers')} <button class="btn" type="button" data-adiej="0">${Lg('Salir del ejemplo', 'Exit example')}</button></p>` : '';
    if (!d) return `${cab}${card(Lg('Usuarios', 'Users'), `<p class="adi-nota">${!real() ? Lg('Demostración sin servidor: no hay usuarios reales.', 'Demo without server: no real users.') : RU.err === 'sin_sql' ? Lg('Falta correr el SQL 012 en Supabase para ver estos números.', 'Run SQL 012 on Supabase first.') : RU.err ? esc(RU.err) : Lg('Cargando…', 'Loading…')}</p><button class="btn" type="button" data-adiej="1">${Lg('Ver ejemplo', 'View example')}</button>`)}`;
    const disp = {}; for (const x of d.dispositivos_7 || []) disp[x.tipo] = (disp[x.tipo] || 0) + x.n;
    const perf = {}; for (const x of d.dispositivos_7 || []) perf[x.perfil] = (perf[x.perfil] || 0) + x.n;
    const mx = Math.max(1, ...(d.uso_rutas_7 || []).map((x) => x.n));
    const barras = (L, k, v) => `<ul class="adi-bl">${L.map((x) => `<li><span>${esc(x[k])}</span><i style="--w:${(100 * x[v] / Math.max(1, ...L.map((y) => y[v]))).toFixed(0)}%"></i><b>${nf(x[v])}</b></li>`).join('')}</ul>`;
    return `${cab}<div class="adi-kpis">${kpi(Lg('Usuarios registrados', 'Registered users'), nf(d.registrados))}${kpi(Lg('Activos 7 días', 'Active 7 days'), nf(d.activos_7), `${nf(d.activos_30)} ${Lg('en 30 días', 'in 30 days')}`)}${kpi(Lg('Nuevos registros', 'New sign-ups'), nf(d.nuevos_7), `${nf(d.nuevos_30)} ${Lg('en 30 días', 'in 30 days')}`)}${kpi(Lg('Visitas como invitado (7 días)', 'Guest visits (7 days)'), nf(perf.invitado || 0))}${kpi(Lg('Errores de navegación (7 días)', 'Navigation errors (7 days)'), nf(d.errores_7))}</div>
      <div class="adi-kpis">${kpi(Lg('Con portal financiero', 'With financial portal'), nf(d.con_banca))}${kpi(Lg('Con análisis guardados', 'With saved analyses'), nf(d.con_analisis), `${nf(d.analisis)} ${Lg('análisis', 'analyses')}`)}${kpi(Lg('Operaciones declaradas', 'Declared operations'), nf(d.operaciones), `${nf(d.pendientes)} ${Lg('pendientes', 'pending')}`)}${kpi(Lg('Pedidos de baja', 'Deletion requests'), nf(d.bajas_pendientes), Lg('se completan en Supabase', 'completed in Supabase'))}${kpi(Lg('Accesos excepcionales (30 días)', 'Exceptional accesses (30 days)'), nf(d.accesos_excepcionales_30))}</div>
      <div class="adi-grid">${card(Lg('Uso de los módulos (7 días)', 'Module usage (7 days)'), (d.uso_rutas_7 || []).length ? `<ul class="adi-bl">${d.uso_rutas_7.map((x) => `<li><span>#${esc(x.ruta)}</span><i style="--w:${(100 * x.n / mx).toFixed(0)}%"></i><b>${nf(x.n)}</b></li>`).join('')}</ul>` : `<p class="adi-nota">—</p>`)}
      ${card(Lg('Dispositivos (sesiones, 7 días)', 'Devices (sessions, 7 days)'), Object.keys(disp).length ? barras(Object.entries(disp).map(([t, n]) => ({t: t === 'movil' ? Lg('Celular', 'Phone') : t === 'tablet' ? 'Tablet' : Lg('Computadora', 'Desktop'), n})), 't', 'n') : `<p class="adi-nota">${Lg('Se empieza a contar con esta versión.', 'Counting starts with this version.')}</p>`)}</div>
      ${card(Lg('Importes declarados, solo agregados por moneda', 'Declared amounts, aggregated by currency only'), (d.por_moneda || []).length ? `<div class="scroll"><table class="adi-t"><thead><tr><th>${Lg('Moneda', 'Currency')}</th><th>${Lg('Personas', 'People')}</th><th>${Lg('Operaciones', 'Operations')}</th><th>${Lg('Importe liquidado', 'Settled amount')}</th><th>${Lg('Neto agregado', 'Aggregate net')}</th></tr></thead><tbody>${d.por_moneda.map((m) => `<tr><td data-l="${Lg('Moneda', 'Currency')}">${esc(m.moneda)}</td><td data-l="${Lg('Personas', 'People')}">${nf(m.usuarios)}</td><td data-l="${Lg('Operaciones', 'Operations')}">${nf(m.operaciones)}</td><td data-l="${Lg('Importe', 'Amount')}">${nf(m.importe_liquidado)}</td><td data-l="${Lg('Neto', 'Net')}">${nf(m.neto)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="adi-nota">${Lg('Se muestran solo monedas con 3 o más personas, para que no se pueda deducir el importe de nadie.', 'Only currencies with 3+ people are shown.')}</p>`)}
      <p class="adi-nota">${Lg('Sin correos, sin importes por persona y sin rankings por dinero. La lista de cuentas (solo FAN #) y los roles están en', 'No emails, no per-person amounts, no money rankings. Accounts and roles are in')} <a href="#admin-usuarios">${Lg('Usuarios y roles', 'Users and roles')}</a>.</p>
      <div class="fila-btn">${!ej ? `<button class="btn" type="button" data-adiej="1">${Lg('Ver ejemplo', 'View example')}</button>` : ''}${real() && !ej ? `<button class="btn" type="button" data-adirec="1">${Lg('Actualizar', 'Refresh')}</button>` : ''}</div>`;
  }

  /* ================= partidos, competiciones y DataBank ================= */
  function sDatos() {
    const P = S.P || [], fin = P.filter((q) => q.st === 'FINISHED').length, vivo = P.filter((q) => ['IN_PLAY', 'PAUSED'].includes(q.st)).length, prox = P.filter((q) => ['SCHEDULED', 'TIMED'].includes(q.st)).length, susp = P.filter((q) => ['POSTPONED', 'SUSPENDED', 'CANCELLED'].includes(q.st)).length;
    const sinMod = P.filter((q) => q.st === 'FINISHED' && !(q.m && q.m.p1 != null)).length, sinHT = P.filter((q) => q.st === 'FINISHED' && q.hl == null).length;
    const comp = Object.entries(P.reduce((o, q) => { const x = o[q.c] ||= {n: 0, f: 0, m: 0}; x.n++; if (q.st === 'FINISHED') x.f++; if (q.m && q.m.p1 != null) x.m++; return o; }, {})).sort((a, z) => z[1].n - a[1].n);
    return `<div class="adi-kpis">${kpi(Lg('Partidos en la base', 'Matches in base'), nf(P.length), S.gen ? Lg('datos al', 'as of') + ' ' + fH(S.gen) : '')}${kpi(Lg('Terminados', 'Finished'), nf(fin))}${kpi(Lg('Por jugarse', 'Upcoming'), nf(prox))}${kpi(Lg('En vivo ahora', 'Live now'), nf(vivo))}${kpi(Lg('Suspendidos o aplazados', 'Suspended or postponed'), nf(susp))}</div>
      <div class="adi-kpis">${kpi(Lg('Competiciones', 'Competitions'), nf((S.C || []).length))}${kpi(Lg('Equipos', 'Teams'), nf(Object.keys(S.E || {}).length))}${kpi(Lg('Terminados sin modelo', 'Finished without model'), nf(sinMod), '', sinMod ? 'adi-av' : '')}${kpi(Lg('Terminados sin entretiempo', 'Finished without half-time'), nf(sinHT), Lg('afecta condiciones por tiempo', 'affects half-time conditions'))}</div>
      ${card(Lg('Competiciones', 'Competitions'), `<div class="scroll"><table class="adi-t"><thead><tr><th>${Lg('Competición', 'Competition')}</th><th>${Lg('Partidos', 'Matches')}</th><th>${Lg('Terminados', 'Finished')}</th><th>${Lg('Con modelo', 'With model')}</th></tr></thead><tbody>${comp.slice(0, 40).map(([c, x]) => `<tr><td data-l="${Lg('Competición', 'Competition')}">${esc((S.CC && S.CC[c] && S.CC[c].n) || c)}</td><td data-l="${Lg('Partidos', 'Matches')}">${nf(x.n)}</td><td data-l="${Lg('Terminados', 'Finished')}">${nf(x.f)}</td><td data-l="${Lg('Con modelo', 'With model')}">${nf(x.m)}</td></tr>`).join('')}</tbody></table></div>`)}
      <p class="adi-nota">${Lg('Licencias de cada fuente (VERDE, AMARILLO, ROJO, GRIS) y cobertura completa en', 'Source licences and coverage in')} <a href="#admin-analytics">${Lg('Operación de Analytics', 'Analytics operations')}</a>.</p>`;
  }

  /* ================= control de API (punto 19) ================= */
  function sApi() {
    const c = fn(A.fichaAFConsumo) ? A.fichaAFConsumo() : null;
    if (!c) return card(Lg('Control de API', 'API control'), `<p class="adi-nota">${Lg('Todavía no cargó el consumo de API-Football (data/fichas_af.json).', 'API usage not loaded yet.')}</p>`);
    const bol = Object.entries(c.bolsas || {});
    return `<div class="adi-kpis">${kpi(Lg('Límite diario contratado', 'Contracted daily limit'), nf(c.plan_dia), 'API-Football Pro')}${kpi(Lg('Tope propio del día', 'Own daily cap'), nf(c.tope))}${kpi(Lg('Consultas usadas hoy', 'Calls used today'), nf(c.usadas), c.dia || '', c.usadas >= c.tope * 0.85 ? 'adi-av' : '')}${kpi(Lg('Disponibles en la cuenta', 'Available on account'), nf(c.restantes_cuenta))}${kpi(Lg('Partidos monitoreados', 'Matches monitored'), nf(c.partidos_seguidos), `${nf(c.pendientes)} ${Lg('por jugarse', 'upcoming')}`)}</div>
      <div class="adi-grid">${card(Lg('Consumo por endpoint', 'Usage by endpoint'), `<ul class="adi-bl">${Object.entries(c.por_endpoint || {}).sort((a, z) => z[1] - a[1]).map(([k, n], i, L) => `<li><span><code>${esc(k)}</code></span><i style="--w:${(100 * n / L[0][1]).toFixed(0)}%"></i><b>${nf(n)}</b></li>`).join('')}</ul>`)}
      ${card(Lg('Bolsas del día (usadas / tope)', 'Daily buckets (used / cap)'), `<ul class="adi-bl">${bol.map(([k, [u, t]]) => `<li><span>${esc(k)}</span><i style="--w:${t ? Math.min(100, 100 * u / t).toFixed(0) : 0}%"></i><b>${nf(u)} / ${t ? nf(t) : '—'}</b></li>`).join('')}</ul>`)}</div>
      ${card(Lg('Estado de recopilación, caché y latencia', 'Collection, cache and latency'), `<ul class="adi-nota" style="padding-left:18px"><li>${Lg('Arquitectura centralizada: el servidor consulta al proveedor y guarda el resultado; cada persona lee nuestra copia (JSON y Supabase). Ningún usuario consulta al proveedor: no hay consultas duplicadas por usuario.', 'Centralised: the server queries the provider; users read our copy.')}</li><li>${Lg('Verificado en el código del navegador (8-dic): ninguna clave de API ni llamada directa a API-Football; solo imágenes públicas de escudos y banderas.', 'Verified in browser code: no API keys or direct provider calls.')}</li><li>${Lg('Estimado del día', 'Day estimate')}: ${nf(c.estimado_dia)} ${Lg('consultas', 'calls')} · ${Lg('alertas al 70, 85 y 95 % del tope', 'alerts at 70, 85 and 95%')}${c.alerta ? ` · <b class="adi-av">${Lg('alerta activa', 'alert active')} ${c.alerta} %</b>` : ''}.</li><li>${Lg('Latencia y errores por endpoint: s/d en el navegador; los registra la función del servidor (pendiente de exponerlos acá).', 'Latency and errors per endpoint: n/a in browser yet.')}</li></ul>`)}
      <p class="adi-nota">${Lg('Detalle por hora, por competición y partidos excluidos en', 'Hourly, per-competition detail and exclusions in')} <a href="#admin-analytics">${Lg('Operación de Analytics', 'Analytics operations')}</a>.</p>`;
  }

  /* ================= seguridad y permisos (punto 21) ================= */
  function sSeguridad() {
    const F = [
      [true, Lg('Autenticación segura', 'Secure authentication'), Lg('Supabase Auth con correo y contraseña; sesión con token que vence.', 'Supabase Auth with expiring tokens.')],
      [true, Lg('Roles y separación usuario / administrador', 'Roles and user/admin separation'), Lg('rol_usuario + tiene_rol() en cada función de administración; el público nunca ve un ingreso de administrador.', 'rol_usuario + tiene_rol() in every admin function.')],
      [null, Lg('Autenticación multifactor del administrador', 'Admin multi-factor authentication'), Lg('PENDIENTE: activar MFA (TOTP) en Supabase → Authentication → Multi-Factor y exigirla para el rol admin.', 'PENDING: enable TOTP MFA in Supabase.')],
      [true, Lg('Cifrado de comunicaciones', 'Encrypted transport'), Lg('Todo por HTTPS (GitHub Pages y Supabase).', 'All over HTTPS.')],
      [true, Lg('Protección de datos guardados', 'Stored data protection'), Lg('Seguridad por fila (RLS): cada persona solo lee y cambia sus filas (banca_usuario, analisis_usuario, perfil_privado). Supabase cifra el disco.', 'Row-level security on personal tables.')],
      [true, Lg('Auditoría de accesos', 'Access audit'), Lg('auditoria_admin con sello SHA-256 encadenado; accesos excepcionales con motivo obligatorio (SQL 012).', 'Chained SHA-256 audit; exceptional access needs a reason.')],
      [null, Lg('Copias de seguridad', 'Backups'), Lg('Plan gratis de Supabase: sin copias automáticas recuperables por el usuario. Recomendado antes de testers: plan Pro (copias diarias) o exportación programada.', 'Free plan has no user-restorable backups.')],
      [true, Lg('Recuperación ante errores', 'Error recovery'), Lg('Cada navegador conserva su copia local y la vuelve a subir; el informe y la exportación JSON permiten restaurar a mano.', 'Local copy and JSON export allow manual restore.')],
      [true, Lg('Limitación de solicitudes', 'Rate limiting'), Lg('Lectura de boletas con IA: 30 por día por persona; límites propios de Supabase en la API.', 'AI slip reading: 30/day per person.')],
      [true, Lg('Validación de entradas', 'Input validation'), Lg('Formularios con tipos y rangos; en el servidor, checks de tamaño y formato (fotos, FAN #, motivos).', 'Typed forms; server-side checks.')],
      [true, Lg('Claves fuera del navegador', 'Keys outside the browser'), Lg('El navegador solo tiene la clave pública de Supabase. Las de API-Football, The Odds API y Anthropic viven en funciones del servidor.', 'Only the public Supabase key is in the browser.')],
      [true, Lg('Sin confiar solo en el navegador', 'Not relying on the browser alone'), Lg('Permisos de administrador siempre verificados en el servidor; los datos financieros se guardan en la cuenta (SQL 005/012). localStorage es solo una copia de trabajo.', 'Admin permissions checked server-side.')]];
    return `<div class="adi-kpis">${kpi(Lg('Controles activos', 'Active controls'), nf(F.filter((x) => x[0]).length), '', 'adi-ok')}${kpi(Lg('Pendientes', 'Pending'), nf(F.filter((x) => x[0] !== true).length), '', 'adi-av')}</div>
      ${card(Lg('Controles de seguridad', 'Security controls'), `<div class="scroll"><table class="adi-t"><thead><tr><th>${Lg('Control', 'Control')}</th><th>${Lg('Estado', 'Status')}</th><th>${Lg('Cómo', 'How')}</th></tr></thead><tbody>${F.map(([ok, t, d]) => `<tr><td data-l="${Lg('Control', 'Control')}"><b>${t}</b></td><td data-l="${Lg('Estado', 'Status')}">${est(ok, ok ? Lg('activo', 'active') : Lg('pendiente', 'pending'))}</td><td data-l="${Lg('Cómo', 'How')}"><small>${d}</small></td></tr>`).join('')}</tbody></table></div>`)}
      ${card(Lg('Gestión de permisos', 'Permission management'), `<p class="adi-nota">${Lg('Roles: administrador (todo, con auditoría), analista y editor (contenido, sin datos de personas) y usuario. Se asignan con motivo en', 'Roles are assigned with a reason in')} <a href="#admin-usuarios">${Lg('Usuarios y roles', 'Users and roles')}</a>. ${Lg('Arquitectura: GitHub Pages sirve solo archivos públicos; todo lo sensible (cuentas, roles, datos personales y claves) pasa por Supabase y sus funciones.', 'GitHub Pages serves public files only; sensitive operations go through Supabase.')}</p>`)}`;
  }

  /* ================= auditoría (accesos excepcionales) ================= */
  const AU = {d: null, err: null, pedido: false};
  function sAuditoria() {
    if (real() && !AU.pedido) { AU.pedido = true; CU().rest('rpc/admin_accesos', {metodo: 'POST', cuerpo: {p_limite: 30}}).then((d) => { AU.d = d || []; A.rerender(); }).catch((e) => { AU.err = /admin_accesos|PGRST202|404/i.test(String(e && e.message)) ? 'sin_sql' : 'error'; A.rerender(); }); }
    const lista = !real() ? `<p class="adi-nota">${Lg('Demostración sin servidor.', 'Demo without server.')}</p>` : AU.err === 'sin_sql' ? `<p class="adi-nota">${Lg('Falta correr el SQL 012.', 'Run SQL 012 first.')}</p>` : !AU.d ? `<p class="adi-nota">${Lg('Cargando…', 'Loading…')}</p>` : AU.d.length ? `<div class="scroll"><table class="adi-t"><thead><tr><th>${Lg('Fecha', 'Date')}</th><th>${Lg('Cuenta revisada', 'Account')}</th><th>${Lg('Motivo', 'Reason')}</th><th>${Lg('Administrador', 'Admin')}</th></tr></thead><tbody>${AU.d.map((a) => `<tr><td data-l="${Lg('Fecha', 'Date')}">${fH(a.creado)}</td><td data-l="${Lg('Cuenta', 'Account')}">${esc(a.objetivo_fan)}</td><td data-l="${Lg('Motivo', 'Reason')}">${esc(a.motivo)}</td><td data-l="${Lg('Admin', 'Admin')}">${esc(a.actor_fan || '—')}</td></tr>`).join('')}</tbody></table></div>` : `<p class="adi-nota">${Lg('Sin accesos excepcionales registrados.', 'No exceptional accesses.')}</p>`;
    return `${card(Lg('Accesos excepcionales a datos de una persona', 'Exceptional access to a person\'s data'), `${lista}${real() ? `<form class="adi-form" data-adiform="acceso"><label class="pt-f"><span>FAN #</span><input name="fan" pattern="FAN #[0-9]{6}" placeholder="FAN #000000" required></label><label class="pt-f"><span>${Lg('Motivo (mínimo 10 caracteres)', 'Reason (min 10 chars)')}</span><input name="motivo" minlength="10" maxlength="300" required></label><div class="fila-btn"><button class="btn" type="submit">${Lg('Registrar acceso excepcional', 'Log exceptional access')}</button></div></form>` : ''}<p class="adi-nota">${Lg('Solo con una incidencia que lo justifique (por ejemplo, un pedido de la propia persona). Registrar no abre ningún dato: deja constancia antes de revisar en Supabase.', 'Only with a justified incident. Logging opens nothing; it records before reviewing.')}</p>`)}
      ${card(Lg('Cambios de roles y estados', 'Role and status changes'), `<p class="adi-nota">${Lg('La auditoría sellada de cambios de rol y estado está en', 'Sealed role/status audit is in')} <a href="#admin-usuarios">${Lg('Usuarios y roles', 'Users and roles')}</a>.</p>`)}`;
  }

  /* ================= vista previa de experiencias (punto 16) ================= */
  function sVista() {
    const base = location.pathname, F = [['invitado', Lg('Invitado en celular', 'Guest on phone'), 390, 'jugada'], ['nuevo', Lg('Usuario nuevo en tablet', 'New user on tablet'), 820, 'portal'], ['historial', Lg('Usuario con historial en computadora', 'User with history on desktop'), 1280, 'portal']];
    const sel = U.adiVista || '';
    return `<p class="adi-nota">${Lg('Cada vista usa una cuenta de prueba con datos ficticios dentro de un marco aislado: no usa la identidad ni los datos de ninguna persona real y no guarda nada.', 'Each preview uses a test account with fictitious data in an isolated frame; nothing is saved.')}</p>
      <div class="fila-btn">${F.map(([k, t]) => `<button class="btn ${sel === k ? 'pri' : ''}" type="button" data-adivista="${k}" aria-pressed="${sel === k}">${t}</button>`).join('')}<a class="btn" href="#portal-resumen" data-ptprev="historial">${Lg('Abrir el portal con datos ficticios aquí', 'Open the portal with fictitious data here')}</a></div>
      ${sel ? (() => { const [k, t, w, r] = F.find((x) => x[0] === sel); const esc0 = Math.min(1, 1100 / w); return `<div class="adi-frames" style="grid-template-columns:1fr"><div class="adi-frame"><p>${t} · ${w} px · ${Lg('datos ficticios', 'fictitious data')}</p><div style="width:${Math.round(w * esc0)}px;height:${Math.round(760 * esc0)}px;max-width:100%;overflow:hidden"><iframe title="${esc(t)}" src="${esc(base)}?ptprev=${k}#${r}" width="${w}" height="760" style="transform:scale(${esc0.toFixed(3)})" loading="lazy" sandbox="allow-scripts allow-same-origin"></iframe></div></div></div>`; })() : ''}
      <p class="adi-nota">${Lg('Las pruebas automáticas recorren las mismas pantallas en 320 a 2560 px (pruebas/portal_recorrido.js).', 'Automated tests cover 320 to 2560 px.')}</p>`;
  }

  /* ================= resumen ================= */
  function sResumen() {
    const M = estadoMods(), mo = motor(), c = fn(A.fichaAFConsumo) ? A.fichaAFConsumo() : null;
    pedirUsuarios(false); const d = RU.d;
    return `<div class="adi-kpis">${kpi(Lg('Módulos operativos', 'Operational modules'), `${M.filter((m) => m.ok).length} / ${M.length}`, '', M.every((m) => m.ok) ? 'adi-ok' : 'adi-ko')}${kpi(Lg('Usuarios registrados', 'Registered users'), d ? nf(d.registrados) : '—', d ? `${nf(d.activos_7)} ${Lg('activos en 7 días', 'active in 7 days')}` : (real() ? Lg('requiere SQL 012', 'needs SQL 012') : Lg('demostración', 'demo')))}${kpi('Brier 1X2', mo.tot ? nf(mo.tot.br, 3) : '—', mo.tot ? `${nf(mo.tot.n)} ${Lg('partidos', 'matches')}` : '')}${kpi(Lg('API hoy', 'API today'), c ? `${nf(c.usadas)} / ${nf(c.tope)}` : '—', c ? `${nf(c.restantes_cuenta)} ${Lg('disponibles en la cuenta', 'left on account')}` : '')}${kpi(Lg('Partidos en la base', 'Matches in base'), nf((S.P || []).length), S.gen ? fH(S.gen) : '')}</div>
      <div class="adi-grid">${card(Lg('Estado de funcionalidades', 'Feature status'), `<ul class="adi-bl" style="grid-template-columns:1fr">${M.map((m) => `<li style="grid-template-columns:1fr auto"><span>${esc(m.n)}</span>${est(m.ok, m.ok ? Lg('operativo', 'operational') : Lg('revisar', 'check'))}</li>`).join('')}</ul><a class="btn" href="#admin-intel-funciones">${Lg('Ver inventario', 'See inventory')}</a>`)}
      ${card(Lg('Pendientes de FAVIO para completar esta orden', 'Pending owner actions'), `<ol class="adi-nota" style="padding-left:18px"><li>${Lg('Correr el SQL 012 en Supabase (portal en la cuenta, baja, resumen agregado).', 'Run SQL 012 on Supabase.')}</li><li>${Lg('Activar la autenticación multifactor para el administrador.', 'Enable admin MFA.')}</li><li>${Lg('Decidir copias de seguridad (plan Pro de Supabase o exportación programada).', 'Decide on backups.')}</li></ol>`)}</div>`;
  }

  /* ================= vista ================= */
  const RENDER = {resumen: sResumen, usuarios: sUsuarios, funciones: sFunciones, motor: sMotor, datos: sDatos, api: sApi, seguridad: sSeguridad, auditoria: sAuditoria, vista: sVista};
  function vista(arg) {
    const sub = String(arg || '').replace(/^intel-?/, '') || 'resumen', sec = RENDER[sub] ? sub : 'resumen';
    let cuerpo = ''; try { cuerpo = RENDER[sec](); } catch (e) { cuerpo = `<p class="adi-ej" role="alert">${Lg('No se pudo armar esta sección', 'Could not build this section')}: ${esc(e && e.message || '')}</p>`; }
    return `<div class="adx"><div class="adi"><nav class="migas"><a href="#admin">${Lg('Administración', 'Admin')}</a><span>›</span><span>AD Admin Intelligence</span></nav>
      <header class="adx-head"><div><p class="adx-ruta">AD ADMIN INTELLIGENCE</p><h1>${esc(SECS().find(([k]) => k === sec)[1])}</h1><p class="adi-nota">${Lg('Visión integral de la plataforma con números agregados. Separado del portal personal.', 'Platform-wide view with aggregated numbers. Separate from the personal portal.')}</p></div></header>
      <nav class="adi-nav" aria-label="${Lg('Secciones de AD Admin Intelligence', 'AD Admin Intelligence sections')}">${SECS().map(([k, t]) => `<a href="#admin-intel-${k}" class="${k === sec ? 'on' : ''}" ${k === sec ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>${cuerpo}</div></div>`;
  }
  const vAdm = V.admin;
  V.admin = (arg) => (/^intel/.test(String(arg || '')) ? vista(arg) : (fn(vAdm) ? vAdm(arg) : ''));

  /* pestaña en la consola */
  const d0 = A.despues;
  A.despues = (v) => {
    if (fn(d0)) d0(v);
    if (v === 'admin') { const n = document.querySelector('#app .adx-tabs'); if (n && !n.querySelector('[href="#admin-intel"]')) n.insertAdjacentHTML('beforeend', `<a href="#admin-intel" style="--dc:#22D3EE"><b>Admin Intelligence</b><span>${Lg('Módulos, motor, API, seguridad', 'Modules, engine, API, security')}</span></a>`); }
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-adiprobar],[data-adibase],[data-adierr],[data-adiej],[data-adirec],[data-adivista]'); if (!t || !t.closest('.adi')) return;
    const D = t.dataset;
    if (D.adiprobar) probarTodo();
    else if (D.adibase) { const o = {_t: new Date().toISOString()}; for (const m of estadoMods()) o[m.k] = {ok: m.ok, rutas: m.rutasOk}; LSp('ad_func_base', o); }
    else if (D.adierr) { if (!confirm(Lg('¿Vaciar el registro de errores de este navegador?', 'Clear this browser\'s error log?'))) return; LSp('ad_err_log', []); }
    else if (D.adiej != null) U.adiEj = D.adiej === '1';
    else if (D.adirec) pedirUsuarios(true);
    else if (D.adivista) U.adiVista = U.adiVista === D.adivista ? '' : D.adivista;
    A.rerender();
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-adiform="acceso"]'); if (!f) return; e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    CU().rest('rpc/admin_registrar_acceso', {metodo: 'POST', cuerpo: {p_fan: d.fan.trim(), p_motivo: d.motivo.trim()}}).then(() => { AU.pedido = false; AU.d = null; A.rerender(); }).catch((err) => alert(Lg('No se pudo registrar: ', 'Could not log: ') + (err && err.message || '')));
  });
  A.adminIntel = {MOD, estadoMods, motor, probarTodo};
})();
