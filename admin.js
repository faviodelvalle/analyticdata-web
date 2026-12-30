/* CONSOLA DE ADMINISTRACIÓN UNIFICADA · AnalyticData (pedido de FAVIO, 4-dic-2026)
   Reemplaza la vista #admin por una consola con una pestaña por división:
     #admin            AnalyticData central (estado, avance, infraestructura, etapas)
     #admin-analytics  AD Analytics: operación (el panel anterior completo, sin quitar nada),
                       AD FAN Management & Integrity Center (punto 23 y 27) y AD Intelligence Center (punto 24)
     #admin-tactical   AD Tactical
     #admin-creator    AD Creator Studio
   Reglas: sin datos personales; donde todavía no hay sistema que mida, se muestra "—" y nunca un valor inventado.
   Lo que se cuenta sale de los datos de la base o de lo guardado en ESTE navegador.
   Archivo propio: solo usa window.ADX. No toca cuentas, base de datos, registro.js, Tactical ni Creator. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const vAnterior = V.admin; /* panel de operación de Analytics (proveedores, módulos, simulador, cobertura) */
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg && S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const LS = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const cuantos = (v) => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0);
  const fmtF = (f) => { if (!f) return '—'; const d = new Date(f); return isNaN(d) ? '—' : d.toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit', year: 'numeric'}); };

  /* ---- avance (lee el mismo data/avance.json que avance.js) ---- */
  const AV = {d: null, pedido: false, err: false};
  function cargarAvance() {
    if (AV.pedido) return; AV.pedido = true;
    fetch('data/avance.json', {cache: 'no-store'}).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => { AV.d = d; if (location.hash.startsWith('#admin')) A.rerender(); })
      .catch(() => { AV.err = true; if (location.hash.startsWith('#admin')) A.rerender(); });
  }
  /* 30-dic-2026: estado comprobado por punto; el porcentaje estimado del 8-dic ya no se muestra */
  const etapa = () => (AV.d && AV.d.etapa) || null;
  const cuantosAv = (e) => ((etapa() && etapa().puntos) || []).filter((x) => x.e === e).length;

  /* ---- piezas de interfaz ---- */
  const DIV = [
    {k: '', t: 'AnalyticData', s: Lg('Central', 'Central'), c: '#22D3EE', av: 'portada'},
    {k: 'analytics', t: 'AD Analytics', s: Lg('Estadísticas y probabilidades', 'Statistics and probabilities'), c: '#3B82F6', av: 'analytics'},
    {k: 'tactical', t: 'AD Tactical', s: Lg('Inteligencia táctica', 'Tactical intelligence'), c: '#22C55E', av: 'tactical'},
    {k: 'creator', t: 'AD Creator Studio', s: Lg('Producción audiovisual', 'Video production'), c: '#8B5CF6', av: 'creator'}];
  const kpi = (t, v, s, est = '') => `<div class="adx-k ${est}"><span>${t}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
  const estado = (e, t) => `<span class="est ${e}">${t}</span>`;
  const sec = (id, titulo, sub, cuerpo) => `<section class="adx-sec" id="${id}" aria-labelledby="${id}-t"><h2 id="${id}-t">${titulo}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${cuerpo}</section>`;
  const tabla = (cab, filas) => `<div class="scroll"><table class="t stack adx-t"><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const indice = (items) => `<nav class="adx-ind" aria-label="${Lg('En esta pestaña', 'On this tab')}">${items.map(([id, t]) => `<button type="button" class="adx-chip" data-adxir="${id}">${t}</button>`).join('')}</nav>`;
  const barra = (pct, color, etiqueta) => `<div class="adx-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct || 0)}" aria-label="${esc(etiqueta)}"><i style="width:${Math.max(0, Math.min(100, pct || 0))}%;background:${color}"></i></div>`;
  const barras = (pares, color) => pares.length ? `<ul class="adx-barras">${pares.map(([t, n, max]) => `<li><span>${t}</span>${barra(100 * n / (max || 1), color, t + ': ' + n)}<b>${nf(n)}</b></li>`).join('')}</ul>` : `<p class="sub">${Lg('Todavía no hay datos en este navegador.', 'No data in this browser yet.')}</p>`;

  function pestañas(k) {
    return `<nav class="adx-tabs" aria-label="${Lg('Divisiones', 'Divisions')}">${DIV.map((d) => `<a href="#admin${d.k ? '-' + d.k : ''}" style="--dc:${d.c}" ${d.k === k ? 'aria-current="page"' : ''}><b>${d.t}</b><span>${d.s}</span></a>`).join('')}</nav>`;
  }
  function cabecera(k) {
    return `<header class="adx-head"><p class="adx-ruta">${Lg('Administración interna', 'Internal admin')}</p><h1>${Lg('Consola de administración', 'Admin console')}</h1>
  <div class="alerta info">${Lg('Consola interna. Con el servidor de cuentas solo entra una cuenta con rol de administrador (hoy, solo la del dueño). Los números salen de la base, de API-Football o de lo guardado en este navegador; donde dice "—" no existe aún el sistema que lo mide y no se completa con valores inventados. Los correos nunca se muestran: solo el FAN #.', 'Internal console. With the accounts server only an admin-role account can enter. Figures come from the database, API-Football or this browser; "—" means not measured yet. Emails are never shown, only the FAN #.')}</div>
  ${pestañas(k)}</header>`;
  }

  /* ---- etapas del panel (lo que se puede hacer hoy y lo que espera servidor) ---- */
  const ETAPAS = () => [
    [Lg('Ahora · sin servidor', 'Now · no server'), estado('on', Lg('En curso', 'In progress')), Lg('Consola unificada, estado de cada división, proveedores, licencias, auditoría del registro local, métricas de datos y del modelo.', 'Unified console, division status, providers, licences, local log audit, data and model metrics.')],
    [Lg('Fase 2 · cuentas', 'Phase 2 · accounts'), estado('mid', Lg('Espera servicio de cuentas', 'Waiting for accounts service')), Lg('Ingreso de administrador con roles, expedientes, reclamos, usuarios por estado, bitácora de acciones sensibles.', 'Admin sign-in with roles, case files, claims, users by status, sensitive-action log.')],
    [Lg('Fase 6 · uso real', 'Phase 6 · real usage'), estado('off', Lg('Espera usuarios', 'Waiting for users')), Lg('Intelligence Center con actividad diaria, retención, partidos más consultados e inteligencia colectiva (siempre agregada y anónima).', 'Intelligence Center with daily activity, retention, most viewed matches and collective intelligence (always aggregated and anonymous).')],
    [Lg('Lanzamiento', 'Launch'), estado('off', Lg('Pendiente', 'Pending')), Lg('Suscripciones, facturación y permisos por plan, después de la revisión jurídica.', 'Subscriptions, billing and per-plan permissions, after the legal review.')]];

  /* ================= CENTRAL ================= */
  function central() {
    cargarAvance();
    const E = etapa(), P = (E && E.puntos) || [];
    const tarjetas = DIV.slice(1).map((d) => { return `<a class="adx-div" href="#admin-${d.k}" style="--dc:${d.c}"><b>${d.t}</b><span class="sub">${d.s}</span>
      <small>${d.k !== 'analytics' ? Lg('Fuera de la etapa actual, centrada en AD Analytics.', 'Outside the current stage, focused on AD Analytics.') : E ? `${nf(cuantosAv('listo'))} ${Lg('listos', 'done')} · ${nf(cuantosAv('curso'))} ${Lg('en curso', 'in progress')} · ${nf(cuantosAv('pendiente'))} ${Lg('pendientes', 'pending')}` : AV.err ? Lg('No se pudo leer el avance.', 'Could not read progress.') : Lg('Cargando avance…', 'Loading progress…')}</small></a>`; }).join('');
    const infra = [
      ['GitHub', Lg('Repositorio privado con historial', 'Private repository with history'), estado('on', Lg('Activo', 'Active'))],
      [Lg('Respaldos', 'Backups'), Lg('Copias en la carpeta del proyecto', 'Copies in the project folder'), estado('on', Lg('Activo', 'Active'))],
      [Lg('Pruebas automáticas', 'Automated tests'), 'Playwright + axe-core, 10 anchos', estado('on', Lg('Activo', 'Active'))],
      [Lg('Versión de pruebas separada', 'Separate staging version'), '—', estado('off', Lg('Pendiente', 'Pending'))],
      [Lg('Cuentas y base de datos', 'Accounts and database'), Lg('Supabase, plan gratuito', 'Supabase, free plan'), estado('on', Lg('Activo', 'Active'))],
      [Lg('Ingreso de administrador', 'Admin sign-in'), Lg('Clave, roles y mínimo privilegio', 'Password, roles, least privilege'), estado('on', Lg('Activo: solo cuentas con rol', 'Active: role accounts only'))],
      [Lg('Dominio propio', 'Own domain'), '—', estado('off', Lg('Pendiente', 'Pending'))]];
    return `${cabecera('')}
  <div class="adx-kg">${kpi(Lg('Partes listas de AD Analytics', 'AD Analytics parts done'), E ? `${nf(cuantosAv('listo'))} / ${nf(P.length)}` : '—', E ? Lg('actualizado ', 'updated ') + fmtF(E.actualizado) : '')}
   ${kpi(Lg('Divisiones', 'Divisions'), '3', 'Analytics · Tactical · Creator')}
   ${kpi(Lg('Partidos en la base', 'Matches in database'), nf((S.P || []).length), nf((S.C || []).length) + Lg(' competiciones', ' competitions'))}
   ${kpi(Lg('Gasto en servicios', 'Service spend'), Lg('USD 16 / mes', 'USD 16 / month'), Lg('API-Football Pro desde el 8-dic', 'API-Football Pro since 8 Dec'))}
   ${kpi(Lg('Usuarios registrados', 'Registered users'), '—', Lg('ver la pestaña Usuarios', 'see the Users tab'))}</div>
  ${sec('adx-div', Lg('Divisiones', 'Divisions'), Lg('Tocá una división para abrir su panel.', 'Tap a division to open its panel.'), `<div class="adx-divg">${tarjetas}</div>`)}
  <div class="adx-2">
  ${sec('adx-infra', Lg('Infraestructura compartida', 'Shared infrastructure'), '', tabla([Lg('Pieza', 'Item'), Lg('Detalle', 'Detail'), Lg('Estado', 'Status')], infra))}
  ${sec('adx-etapas', Lg('Etapas del panel de administración', 'Admin panel stages'), '', tabla([Lg('Etapa', 'Stage'), Lg('Estado', 'Status'), Lg('Qué incluye', 'What it includes')], ETAPAS()))}
  </div>
  ${P.length ? sec('adx-partes', Lg('Avance de AD Analytics', 'AD Analytics progress'), Lg('Estado comprobado de cada parte. Detalle en ', 'Verified status of each part. Detail in ') + '<a href="#avance">' + Lg('Avance', 'Progress') + '</a>.', tabla([Lg('Parte', 'Part'), Lg('Estado', 'Status')], P.map((x) => [esc(x.t), x.e === 'listo' ? estado('on', Lg('Listo', 'Done')) : x.e === 'curso' ? estado('mid', Lg('En curso', 'In progress')) : estado('off', Lg('Pendiente', 'Pending'))]))) : ''}`;
  }

  /* ================= AD ANALYTICS ================= */
  const ROLES = () => [
    ['FAN', Lg('Usa la plataforma con su número FAN; ve solo su historial.', 'Uses the platform with their FAN number; sees only their own history.'), Lg('Ninguno', 'None')],
    [Lg('Analista en evaluación', 'Analyst under review'), Lg('Publica en práctica; su historial se mide antes de habilitarlo.', 'Publishes in practice mode; history is measured before enabling.'), Lg('Ninguno', 'None')],
    [Lg('Moderador', 'Moderator'), Lg('Revisa reportes y publicaciones. No ve datos personales.', 'Reviews reports and posts. Does not see personal data.'), Lg('Seudónimo y actividad', 'Pseudonym and activity')],
    [Lg('Auditor de integridad', 'Integrity auditor'), Lg('Revisa alertas, sellos y correcciones. Toda acción queda registrada.', 'Reviews alerts, seals and corrections. Every action is logged.'), Lg('Expediente sin contacto', 'Case file without contact data')],
    [Lg('Administrador', 'Administrator'), Lg('Gestiona roles y configuración. Acceso a datos personales solo con motivo registrado.', 'Manages roles and settings. Personal data only with a logged reason.'), Lg('Completo, con bitácora', 'Full, logged')]];
  const RIESGOS = () => [
    [Lg('Pronósticos retroactivos', 'Retroactive forecasts'), Lg('Categoría "práctica histórica" separada; sello encadenado', '"Historical practice" category kept apart; chained seal'), estado('on', Lg('Local', 'Local'))],
    [Lg('Borrar errores o editar el historial', 'Deleting errors or editing history'), Lg('El sello SHA-256 detecta cambios en entradas viejas', 'SHA-256 seal detects changes to old entries'), estado('on', Lg('Local', 'Local'))],
    [Lg('Cambiar una estrategia después del resultado', 'Changing a strategy after the result'), Lg('Versionado de estrategias con fecha', 'Dated strategy versioning'), estado('mid', Lg('Diseño', 'Design'))],
    [Lg('Cuentas duplicadas, bots, intercambio de cuentas', 'Duplicate accounts, bots, account sharing'), Lg('Requiere servidor: límites, verificación y señales de uso', 'Needs server: limits, verification and usage signals'), estado('off', Lg('Fase 2', 'Phase 2'))],
    [Lg('Manipulación de rankings', 'Ranking manipulation'), Lg('Rankings solo con hora del servidor y muestra mínima', 'Rankings only with server time and minimum sample'), estado('off', Lg('Fase 2', 'Phase 2'))],
    [Lg('Partidos suspendidos o corregidos', 'Suspended or corrected matches'), Lg('Procedimiento de corrección registrado', 'Logged correction procedure'), estado('mid', Lg('En curso', 'In progress'))]];

  function integrity() {
    const R = (A.registro && A.registro.leer) ? A.registro.leer() : LS('ad_registro', []);
    const cat = (c) => R.filter((e) => e.cat === c).length, v = S.ui.regVerif;
    const verTxt = !v ? Lg('Sin verificar en esta visita.', 'Not verified on this visit.')
      : v.ok === true ? '✔ ' + Lg(`Las ${v.n} entradas están intactas y en orden.`, `All ${v.n} entries are intact and in order.`)
      : v.ok === false ? '⚠ ' + Lg(`La entrada n.º ${v.n} no coincide con su sello.`, `Entry #${v.n} does not match its seal.`)
      : Lg('Este navegador no permite calcular el sello (hace falta conexión segura).', 'This browser cannot compute the seal (secure connection needed).');
    const estados = [[Lg('Registrados', 'Registered')], [Lg('Activos', 'Active')], [Lg('Invitados', 'Guests')], [Lg('Gratuitos', 'Free')], ['Premium'], [Lg('Suspendidos', 'Suspended')], [Lg('Analistas en evaluación', 'Analysts under review')], [Lg('Analistas habilitados', 'Enabled analysts')], [Lg('Analistas destacados', 'Featured analysts')]];
    return `${sec('adx-roles', Lg('Roles y permisos', 'Roles and permissions'), Lg('Definición para cuando existan cuentas (mínimo privilegio). Hoy no hay usuarios asignados.', 'Definition for when accounts exist (least privilege). No users assigned today.'), tabla([Lg('Rol', 'Role'), Lg('Qué puede hacer', 'What it can do'), Lg('Datos que ve', 'Data it sees')], ROLES()))}
  ${sec('adx-usuarios', Lg('Usuarios por estado', 'Users by status'), Lg('Se completan con el servicio de cuentas (Fase 2).', 'Filled in by the accounts service (Phase 2).'), `<div class="adx-kg adx-kg-s">${estados.map(([t]) => kpi(t, '—', '')).join('')}</div>`)}
  ${sec('adx-auditoria', Lg('Auditoría del registro de pronósticos', 'Forecast log audit'), Lg('Registro único con sello SHA-256 encadenado, guardado en este navegador. El sello no prueba la hora ante terceros hasta tener servidor.', 'Single log with chained SHA-256 seal, stored in this browser. The seal does not prove time to third parties until there is a server.'),
    `<div class="adx-kg">${kpi(Lg('Entradas', 'Entries'), nf(R.length), Lg('en este navegador', 'in this browser'))}${kpi(Lg('Práctica histórica', 'Historical practice'), nf(cat('practica_historica')), '')}${kpi(Lg('Previas al partido', 'Before kick-off'), nf(cat('previo')), '')}${kpi(Lg('En vivo', 'Live'), nf(cat('en_vivo')), '')}</div>
    <div class="fila-btn"><button type="button" class="btn pri" data-regverif="1">${Lg('Verificar sello', 'Verify seal')}</button><a class="btn" href="#registro">${Lg('Abrir registro', 'Open log')}</a></div><p class="sub" role="status">${verTxt}</p>`)}
  ${sec('adx-expedientes', Lg('Expedientes, incidencias y reclamos', 'Case files, incidents and claims'), Lg('Cada usuario tendrá un expediente interno de acceso restringido. Ninguna sanción definitiva sale solo de una detección automática: siempre hay revisión y derecho a reclamo.', 'Each user will have a restricted internal case file. No final sanction comes from automated detection alone: there is always review and a right to appeal.'),
    `<div class="adx-kg adx-kg-s">${kpi(Lg('Expedientes abiertos', 'Open case files'), '—', '')}${kpi(Lg('Incidencias', 'Incidents'), '—', '')}${kpi(Lg('Reclamos', 'Claims'), '—', '')}${kpi(Lg('Acciones sensibles registradas', 'Logged sensitive actions'), '—', '')}</div>
    <div class="adx-vacio">${Lg('Sin cuentas todavía: no hay expedientes. Cuando existan, cada acción administrativa sensible quedará registrada con quién, cuándo y por qué.', 'No accounts yet: no case files. When they exist, every sensitive admin action will be logged with who, when and why.')}</div>`)}
  ${sec('adx-riesgos', Lg('Prevención de manipulación', 'Manipulation prevention'), '', tabla([Lg('Riesgo', 'Risk'), Lg('Control', 'Control'), Lg('Estado', 'Status')], RIESGOS()))}
  ${sec('adx-tablas', Lg('De dónde saldrá cada dato', 'Where each figure will come from'), Lg('Tablas previstas en el Plan Maestro v2 (sección 8). Hoy existe solo la versión local de este navegador.', 'Tables planned in Master Plan v2 (section 8). Today only the local browser version exists.'), tabla([Lg('Bloque', 'Block'), Lg('Tabla en el servidor', 'Server table'), Lg('Hoy, en este navegador', 'Today, in this browser')], [
    [Lg('Identidad y perfil', 'Identity and profile'), '<code>identidad_privada</code> · <code>perfil_fan</code>', esc((S.cfg && S.cfg.fanId) || '—')],
    [Lg('Pronósticos y evaluación', 'Forecasts and evaluation'), '<code>pronostico</code> · <code>evaluacion</code> · <code>metricas_fan</code>', nf(R.length) + Lg(' entradas del registro', ' log entries')],
    [Lg('Estrategias', 'Strategies'), '<code>estrategia</code>', nf(cuantos(S.cfg && S.cfg.estrategias)) + Lg(' guardadas', ' saved')],
    [Lg('Rankings y reconocimientos', 'Rankings and recognitions'), '<code>ranking_snapshot</code> · <code>reconocimiento</code>', Lg('Solo práctica en Mis logros', 'Practice only in My achievements')],
    [Lg('Auditoría y reclamos', 'Audit and claims'), '<code>auditoria_admin</code> · <code>incidencia</code> / <code>reclamo</code>', '—'],
    [Lg('Uso agregado', 'Aggregated usage'), '<code>evento_uso</code>', '—']]))}`;
  }

  function intelligence() {
    const R = (A.registro && A.registro.leer) ? A.registro.leer() : LS('ad_registro', []);
    const porComp = {}, porSel = {}, porProb = [0, 0, 0, 0, 0];
    for (const e of R) {
      const p = S.byId && S.byId.get(+e.id), c = p ? ((S.CC && S.CC[p.c] && S.CC[p.c].n) || p.c) : Lg('Sin partido', 'No match');
      porComp[c] = (porComp[c] || 0) + 1; porSel[e.sel] = (porSel[e.sel] || 0) + 1;
      if (e.prob != null && isFinite(e.prob)) { const x = e.prob > 1 ? e.prob / 100 : e.prob; porProb[Math.min(4, Math.max(0, Math.floor(x * 5)))]++; }
    }
    const top = (o) => { const L = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8), m = L.length ? L[0][1] : 1; return L.map(([t, n]) => [esc(String(t)), n, m]); };
    const mProb = Math.max(1, ...porProb);
    const base = Object.entries((S.P || []).reduce((o, p) => { o[p.c] = (o[p.c] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]);
    const mB = base.length ? base[0][1] : 1;
    const F = (S.P || []).filter((p) => p.st === 'FINISHED'), ht = F.filter((p) => p.hl != null).length;
    return `${sec('adx-uso', Lg('Participación general', 'Overall engagement'), Lg('Usuarios activos, retención, sesiones y conversión: llegan con cuentas y con un registro de uso agregado sin datos personales (Fase 6).', 'Active users, retention, sessions and conversion: arrive with accounts and an aggregated usage log without personal data (Phase 6).'),
    `<div class="adx-kg adx-kg-s">${[Lg('Activos por día', 'Daily active'), Lg('Activos por semana', 'Weekly active'), Lg('Activos por mes', 'Monthly active'), Lg('Nuevos registros', 'New sign-ups'), Lg('Retención', 'Retention'), Lg('Conversión a suscriptor', 'Subscriber conversion')].map((t) => kpi(t, '—', '')).join('')}</div>`)}
  ${sec('adx-datos', Lg('Datos deportivos en la base', 'Sports data in the database'), Lg('Datos reales que hoy alimentan AD Analytics.', 'Real data feeding AD Analytics today.'),
    `<div class="adx-kg">${kpi(Lg('Partidos', 'Matches'), nf((S.P || []).length), nf(F.length) + Lg(' finalizados', ' finished'))}${kpi(Lg('Competiciones', 'Competitions'), nf((S.C || []).length), '')}${kpi(Lg('Equipos', 'Teams'), nf(cuantos(S.E)), '')}${kpi(Lg('Completitud', 'Completeness'), nf(100 * ht / (F.length || 1), 1) + '%', Lg('marcador al descanso', 'half-time score'), 'ok')}</div>
    <h3>${Lg('Partidos por competición', 'Matches by competition')}</h3>${barras(base.map(([c, n]) => [esc((S.CC && S.CC[c] && S.CC[c].n) || c), n, mB]), 'var(--acc)')}`)}
  ${sec('adx-analitica', Lg('Inteligencia analítica (este navegador)', 'Analytical intelligence (this browser)'), Lg('Muestra de cómo se verá la inteligencia colectiva. Hoy cuenta solo los pronósticos guardados en este navegador; con cuentas será agregada y anónima.', 'Preview of how collective intelligence will look. Today it counts only forecasts stored in this browser; with accounts it will be aggregated and anonymous.'),
    `<div class="adx-2"><div><h3>${Lg('Pronósticos por competición', 'Forecasts by competition')}</h3>${barras(top(porComp), 'var(--cy)')}</div>
    <div><h3>${Lg('Resultados más elegidos', 'Most chosen outcomes')}</h3>${barras(top(porSel), 'var(--cy)')}</div></div>
    <h3>${Lg('Distribución de la probabilidad del modelo en lo elegido', 'Model probability distribution of picks')}</h3>${R.length ? barras(['0–20 %', '20–40 %', '40–60 %', '60–80 %', '80–100 %'].map((t, i) => [t, porProb[i], mProb]), 'var(--acc)') : barras([], '')}`)}
  ${sec('adx-comercial', Lg('Métricas comerciales', 'Commercial metrics'), Lg('Sin planes pagos: no hay ingresos, suscripciones ni cancelaciones que medir. Los costos de operación se estiman en el simulador de la pestaña Operación.', 'No paid plans: no revenue, subscriptions or cancellations to measure. Operating costs are estimated in the simulator on the Operations tab.'),
    `<div class="adx-kg adx-kg-s">${kpi(Lg('Suscriptores', 'Subscribers'), '—', '')}${kpi(Lg('Ingresos', 'Revenue'), '—', '')}${kpi(Lg('Gasto en servicios', 'Service spend'), Lg('USD 16 / mes', 'USD 16 / month'), 'API-Football Pro')}</div>`)}`;
  }

  /* ---- servidor de cuentas (cuentas.js expone window.ADX.cuenta; se carga después de este archivo) ---- */
  const SRV = {pedido: false, d: null, err: null, msg: null};
  const cta = () => (window.ADX && window.ADX.cuenta) || null;
  const rolDe = (ses) => { const r = ses && ses.rol; return Array.isArray(r) ? r : r ? [r] : []; };
  const esRol = (ses, ...q) => rolDe(ses).some((r) => r === 'admin' || q.includes(r));
  async function cargarServidor() {
    const c = cta(); if (!c || SRV.pedido) return; SRV.pedido = true;
    const desde = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    const pide = (r) => c.rest(r).then((x) => (Array.isArray(x) ? x : []));
    const [roles, inc, aud, uso] = await Promise.allSettled([
      pide('rol_usuario?select=rol'), pide('incidencia?select=tipo,estado'),
      pide('auditoria_admin?select=id,accion,objetivo,motivo,fecha,huella&order=id.desc&limit=20'),
      pide('evento_uso?select=ruta,competicion,contador&fecha=gte.' + desde + '&limit=2000')]);
    const v = (x) => (x.status === 'fulfilled' ? x.value : null);
    SRV.d = {roles: v(roles), inc: v(inc), aud: v(aud), uso: v(uso)};
    if ([roles, inc, aud, uso].every((x) => x.status === 'rejected')) SRV.err = Lg('El servidor no respondió.', 'The server did not respond.');
    if (location.hash.startsWith('#admin-analytics')) A.rerender();
  }
  function servidor() {
    const c = cta(), est = c ? c.estado() : 'sin_servidor', ses = c ? c.sesion() : null;
    const t = Lg('Conexión con el servidor de cuentas', 'Accounts server connection');
    /* cuentas.js no vuelve a dibujar #admin al terminar de cargar: se reintenta unas veces mientras llega la sesión o el rol */
    const esperando = est === 'probando' || (est === 'listo' && ses && !rolDe(ses).length && (SRV.intentos || 0) < 8);
    if (esperando) { SRV.intentos = (SRV.intentos || 0) + 1; clearTimeout(SRV.t); SRV.t = setTimeout(() => { if (location.hash.startsWith('#admin-analytics')) A.rerender(); }, 1000); }
    if (esperando && est === 'listo') return sec('adx-srv', t, '', `<p class="sub" role="status">${Lg('Cargando tu cuenta…', 'Loading your account…')}</p>`);
    if (!c || est !== 'listo') {
      const txt = est === 'probando' ? Lg('Comprobando el servidor de cuentas…', 'Checking the accounts server…')
        : Lg('Modo local: desde la vista privada de claude.ai el servidor de cuentas está bloqueado. En la web pública, ingresá con una cuenta que tenga rol admin o moderador para ver los datos reales.', 'Local mode: the accounts server is blocked from the private claude.ai view. On the public site, sign in with an admin or moderator account to see real data.');
      return sec('adx-srv', t, '', `<div class="adx-vacio" role="status">${txt}</div>`);
    }
    if (!ses) return sec('adx-srv', t, '', `<div class="adx-vacio">${Lg('El servidor responde. Ingresá con una cuenta de administración para ver los datos reales.', 'The server is up. Sign in with an admin account to see real data.')}</div><div class="fila-btn"><a class="btn pri" href="#cuenta">${Lg('Ingresar', 'Sign in')}</a></div>`);
    if (!esRol(ses, 'moderador')) return sec('adx-srv', t, '', `<div class="adx-vacio">${Lg('Tu cuenta no tiene rol de administración. Los roles los asigna un administrador en la tabla rol_usuario.', 'Your account has no admin role. Roles are assigned by an administrator in the rol_usuario table.')}</div>`);
    cargarServidor();
    const D = SRV.d, admin = esRol(ses);
    if (!D) return sec('adx-srv', t, '', `<p class="sub" role="status">${SRV.err ? esc(SRV.err) : Lg('Cargando datos del servidor…', 'Loading server data…')}</p>`);
    const abiertos = (tipo) => (D.inc ? nf(D.inc.filter((x) => x.tipo === tipo && (x.estado === 'abierto' || x.estado === 'en_revision')).length) : '—');
    const porRol = {}; (D.roles || []).forEach((r) => { porRol[r.rol] = (porRol[r.rol] || 0) + 1; });
    const porRuta = {}; (D.uso || []).forEach((u) => { porRuta[u.ruta] = (porRuta[u.ruta] || 0) + (u.contador || 0); });
    const rutas = Object.entries(porRuta).sort((a, b) => b[1] - a[1]).slice(0, 10), mR = rutas.length ? rutas[0][1] : 1;
    return sec('adx-srv', t, Lg('Datos reales del servidor. Sesión: ', 'Real server data. Session: ') + esc(ses.fan_id || '—') + ' · ' + esc(rolDe(ses).join(', ')),
      `<div class="adx-kg">${kpi(Lg('Cuentas con rol interno', 'Accounts with internal role'), D.roles ? nf(D.roles.length) : '—', Object.entries(porRol).map(([r, n]) => esc(r) + ' ' + n).join(' · '))}${kpi(Lg('Incidencias abiertas', 'Open incidents'), abiertos('incidencia'), '')}${kpi(Lg('Reclamos abiertos', 'Open claims'), abiertos('reclamo'), '')}${kpi(Lg('Visitas en 30 días', 'Visits in 30 days'), D.uso ? nf(Object.values(porRuta).reduce((a, b) => a + b, 0)) : '—', Lg('agregadas, sin datos personales', 'aggregated, no personal data'))}</div>
      ${admin ? `<h3>${Lg('Secciones más visitadas (30 días)', 'Most visited sections (30 days)')}</h3>${barras(rutas.map(([r, n]) => [esc(r), n, mR]), 'var(--cy)')}
      <h3>${Lg('Bitácora de acciones sensibles', 'Sensitive actions log')}</h3>${D.aud && D.aud.length ? tabla([Lg('Fecha', 'Date'), Lg('Acción', 'Action'), Lg('Objetivo', 'Target'), Lg('Motivo', 'Reason'), Lg('Huella', 'Hash')], D.aud.map((a) => [fmtF(a.fecha), esc(a.accion), esc(a.objetivo || '—'), esc(a.motivo), '<code>' + esc(String(a.huella || '').slice(0, 12)) + '…</code>'])) : `<p class="sub">${Lg('Sin acciones registradas.', 'No actions logged.')}</p>`}` : `<p class="sub">${Lg('La bitácora y el uso agregado los ve solo el rol admin.', 'The log and aggregated usage are visible to admins only.')}</p>`}
      <form class="adx-form" data-adxaud="1"><h3>${Lg('Registrar una acción en la bitácora', 'Log an action')}</h3>
       <label>${Lg('Acción', 'Action')}<input name="accion" required maxlength="80" autocomplete="off"></label>
       <label>${Lg('Objetivo (por ejemplo FAN #)', 'Target (e.g. FAN #)')}<input name="objetivo" maxlength="80" autocomplete="off"></label>
       <label>${Lg('Motivo', 'Reason')}<input name="motivo" required maxlength="300" autocomplete="off"></label>
       <div class="fila-btn"><button class="btn pri" type="submit">${Lg('Registrar', 'Log')}</button></div>${SRV.msg ? `<p class="sub" role="status">${esc(SRV.msg)}</p>` : ''}</form>`);
  }

  function analytics() {
    let op = '';
    try { op = typeof vAnterior === 'function' ? vAnterior() : ''; } catch (e) { op = `<p class="sub">${Lg('No se pudo armar el panel de operación.', 'Could not build the operations panel.')}</p>`; }
    op = op.replace(/^\s*<h1>[\s\S]*?<\/h1>\s*/, '').replace(/^\s*<div class="alerta info">[\s\S]*?<\/div>\s*/, '');
    /* accesibilidad del panel anterior: íconos de la matriz con rol de imagen y tablas desplazables alcanzables con teclado */
    op = op.replace(/<span class="mx ([a-z]+)" title=/g, '<span class="mx $1" role="img" title=')
      .replace(/<div class="scroll">/g, `<div class="scroll" tabindex="0" role="region" aria-label="${Lg('Tabla desplazable', 'Scrollable table')}">`);
    return `${cabecera('analytics')}${indice([['adx-op', Lg('Operación', 'Operations')], ['adx-ic', 'Management & Integrity Center'], ['adx-int', 'Intelligence Center']])}
  <div class="adx-bloque" id="adx-op"><h2 class="adx-h">${Lg('Operación', 'Operations')}</h2><p class="sub">${Lg('Proveedores, módulos, consumo de API y cobertura de datos.', 'Providers, modules, API usage and data coverage.')}</p>${op}</div>
  <div class="adx-bloque" id="adx-ic"><h2 class="adx-h">AD FAN Management &amp; Integrity Center</h2><p class="sub">${Lg('Plan Maestro, puntos 23 y 27. Fase 2 inicial.', 'Master Plan, items 23 and 27. Early Phase 2.')}</p>${servidor()}${integrity()}</div>
  <div class="adx-bloque" id="adx-int"><h2 class="adx-h">AD Intelligence Center</h2><p class="sub">${Lg('Plan Maestro, punto 24. Fase 6.', 'Master Plan, item 24. Phase 6.')}</p>${intelligence()}</div>`;
  }

  /* ================= AD TACTICAL ================= */
  function tactical() {
    const T = (k) => LS('ad_tac_' + k, null);
    const mod = [
      ['#tactical-pizarra', Lg('Pizarra 2D y 3D', '2D and 3D board'), estado('on', Lg('Activo', 'Active'))],
      ['#tactical-registro', Lg('Registro de partido', 'Match log'), estado('on', Lg('Activo', 'Active'))],
      ['#tactical-visual', Lg('Visualizaciones (calor, zonas, remates)', 'Visuals (heat, zones, shots)'), estado('on', Lg('Activo', 'Active'))],
      ['#tactical-consultas', Lg('Consultas periodísticas', 'Journalist queries'), estado('on', Lg('Activo', 'Active'))],
      ['#tactical-informes', Lg('Informes previos', 'Pre-match reports'), estado('on', Lg('Activo', 'Active'))],
      ['#tactical-equipos', Lg('Fichas de equipos y jugadores', 'Team and player sheets'), estado('mid', Lg('Datos parciales', 'Partial data'))],
      ['#tactical-red', Lg('Red de analistas', 'Analyst network'), estado('mid', Lg('Ejemplo ficticio', 'Fictional example'))],
      ['#tactical-matriz', Lg('Matriz de proveedores', 'Provider matrix'), estado('on', Lg('Activo', 'Active'))]];
    const lic = [
      ['martj42 (resultados internacionales)', 'CC0', estado('on', Lg('En uso', 'In use'))],
      ['football-data.org', Lg('Términos propios, con atribución', 'Own terms, with attribution'), estado('on', Lg('En uso', 'In use'))],
      ['StatsBomb Open Data', Lg('Solo investigación, no comercial', 'Research only, non-commercial'), estado('mid', Lg('Solo demostración interna', 'Internal demo only'))],
      ['SkillCorner Open Data', Lg('MIT con crédito', 'MIT with credit'), estado('mid', Lg('Candidato', 'Candidate'))],
      ['Sportmonks', Lg('Requiere permiso escrito', 'Needs written permission'), estado('off', Lg('Bloqueado', 'Blocked'))],
      ['Ultralytics YOLO', 'AGPL-3.0', estado('off', Lg('Evitar', 'Avoid'))]];
    return `${cabecera('tactical')}${indice([['adx-t-uso', Lg('Contenido guardado', 'Saved content')], ['adx-t-mod', Lg('Módulos', 'Modules')], ['adx-t-lic', Lg('Fuentes y licencias', 'Sources and licences')], ['adx-t-etapas', Lg('Etapas', 'Stages')]])}
  ${sec('adx-t-uso', Lg('Contenido guardado en este navegador', 'Content saved in this browser'), '',
    `<div class="adx-kg">${kpi(Lg('Escenas de pizarra', 'Board scenes'), nf(cuantos(T('escenas'))), '')}${kpi(Lg('Registros de partido', 'Match logs'), nf(cuantos(T('registros'))), '')}${kpi(Lg('Tácticas guardadas', 'Saved tactics'), nf(cuantos(T('tacticas'))), '')}${kpi(Lg('Consultas', 'Queries'), nf(cuantos(T('consultas'))), '')}${kpi(Lg('Aportes a la red', 'Network contributions'), nf(cuantos(T('red_aportes'))), Lg('ejemplo local', 'local example'))}${kpi(Lg('Analistas en la red', 'Network analysts'), '—', Lg('requiere cuentas', 'needs accounts'))}</div>`)}
  ${sec('adx-t-mod', Lg('Módulos', 'Modules'), '', tabla([Lg('Módulo', 'Module'), Lg('Estado', 'Status'), ''], mod.map(([h, t, e]) => [t, e, `<a class="btn adx-abrir" href="${h}">${Lg('Abrir', 'Open')}</a>`])))}
  ${sec('adx-t-lic', Lg('Fuentes y licencias', 'Sources and licences'), Lg('Resumen de ad-tactical/docs/TACTICAL_LICENSES.md.', 'Summary of ad-tactical/docs/TACTICAL_LICENSES.md.'), tabla([Lg('Fuente', 'Source'), Lg('Licencia', 'Licence'), Lg('Estado', 'Status')], lic))}
  ${sec('adx-t-etapas', Lg('Etapas del panel de Tactical', 'Tactical panel stages'), '', tabla([Lg('Etapa', 'Stage'), Lg('Qué suma', 'What it adds')], [
    [Lg('Ahora', 'Now'), Lg('Estado de módulos, contenido guardado y licencias.', 'Module status, saved content and licences.')],
    [Lg('Con cuentas', 'With accounts'), Lg('Analistas de la red, aportes verificados y moderación del consenso.', 'Network analysts, verified contributions and consensus moderation.')],
    [Lg('Con datos de eventos', 'With event data'), Lg('Consumo de proveedores, partidos procesados y calidad del dato.', 'Provider usage, processed matches and data quality.')]]))}`;
  }

  /* ================= AD CREATOR STUDIO ================= */
  function creator() {
    const st = LS('ad_cs_v1', null), P = (st && Array.isArray(st.proyectos)) ? st.proyectos : [];
    const porF = {}; P.forEach((p) => { porF[p.formato || '—'] = (porF[p.formato || '—'] || 0) + 1; });
    let versiones = 0; try { for (let i = 0; i < localStorage.length; i++) if (String(localStorage.key(i)).startsWith('ad_cs_ver_')) versiones++; } catch (e) { /* sin acceso */ }
    const ult = P.map((p) => p.actualizado).filter(Boolean).sort().pop();
    const L = P.slice().sort((a, b) => String(b.actualizado).localeCompare(String(a.actualizado))).slice(0, 12);
    const prov = [
      ['football-data.org', Lg('Resultados y calendario', 'Results and fixtures'), estado('on', Lg('En uso', 'In use'))],
      ['Opta, StatsBomb, Sportmonks, API-Football', Lg('Eventos para gráficos reales', 'Events for real charts'), estado('mid', Lg('En investigación; publicar video requiere contrato', 'Researching; video publishing needs a contract'))],
      ['SkillCorner, Second Spectrum, Metrica', Lg('Tracking para reconstrucción', 'Tracking for reconstruction'), estado('mid', Lg('En investigación', 'Researching'))],
      [Lg('Voces sintéticas', 'Synthetic voices'), Lg('Narración', 'Narration'), estado('off', Lg('Pendiente: hoy solo voz real', 'Pending: real voice only today'))]];
    return `${cabecera('creator')}${indice([['adx-c-uso', Lg('Proyectos', 'Projects')], ['adx-c-prov', Lg('Proveedores', 'Providers')], ['adx-c-etapas', Lg('Etapas', 'Stages')]])}
  ${sec('adx-c-uso', Lg('Proyectos guardados en este navegador', 'Projects saved in this browser'), '',
    `<div class="adx-kg">${kpi(Lg('Proyectos', 'Projects'), nf(P.length), '')}${kpi(Lg('Versiones guardadas', 'Saved versions'), nf(versiones), '')}${kpi(Lg('Última edición', 'Last edit'), fmtF(ult), '')}${kpi(Lg('Videos publicados', 'Published videos'), '—', Lg('requiere cuentas', 'needs accounts'))}</div>
    <h3>${Lg('Por formato', 'By format')}</h3>${barras(Object.entries(porF).sort((a, b) => b[1] - a[1]).map(([f, n], _, a) => [esc(f), n, a[0][1]]), '#8B5CF6')}
    ${L.length ? tabla([Lg('Proyecto', 'Project'), Lg('Formato', 'Format'), Lg('Escenas', 'Scenes'), Lg('Actualizado', 'Updated')], L.map((x) => [esc(x.nombre || '—'), esc(x.formato || '—'), nf(cuantos(x.escenas)), fmtF(x.actualizado)])) : ''}
    <div class="fila-btn"><a class="btn" href="#creator-proyectos">${Lg('Abrir proyectos', 'Open projects')}</a></div>`)}
  ${sec('adx-c-prov', Lg('Proveedores y licencias', 'Providers and licences'), Lg('No se contrató nada. Resumen de docs/CREATOR_STUDIO_PROVIDERS.md.', 'Nothing contracted. Summary of docs/CREATOR_STUDIO_PROVIDERS.md.'), tabla([Lg('Proveedor', 'Provider'), Lg('Para qué', 'For'), Lg('Estado', 'Status')], prov))}
  ${sec('adx-c-etapas', Lg('Etapas del panel de Creator Studio', 'Creator Studio panel stages'), '', tabla([Lg('Etapa', 'Stage'), Lg('Qué suma', 'What it adds')], [
    [Lg('Ahora', 'Now'), Lg('Proyectos, versiones y formatos guardados en el navegador; proveedores.', 'Projects, versions and formats stored in the browser; providers.')],
    [Lg('Con cuentas', 'With accounts'), Lg('Proyectos por creador, almacenamiento en la nube y cupos de exportación.', 'Projects per creator, cloud storage and export quotas.')],
    [Lg('Con publicación', 'With publishing'), Lg('Videos publicados por red social y control de derechos de imagen y datos.', 'Published videos per platform and image and data rights control.')]]))}`;
  }

  V.admin = (arg) => {
    const k = String(arg || '').split('/')[0];
    try {
      if (k === 'analytics') return `<div class="adx">${analytics()}</div>`;
      if (k === 'tactical') return `<div class="adx">${tactical()}</div>`;
      if (k === 'creator') return `<div class="adx">${creator()}</div>`;
      return `<div class="adx">${central()}</div>`;
    } catch (e) {
      return typeof vAnterior === 'function' ? vAnterior() : `<p>${Lg('No se pudo armar la consola.', 'Could not build the console.')}</p>`;
    }
  };

  /* índice interno: desplaza sin cambiar la ruta (el hash se usa para navegar) */
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-adxir]');
    if (!b) return;
    const t = document.getElementById(b.dataset.adxir);
    if (!t) return;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || (S.cfg && S.cfg.sinAnim);
    t.scrollIntoView({behavior: quieto ? 'auto' : 'smooth', block: 'start'});
    t.setAttribute('tabindex', '-1'); t.focus({preventScroll: true});
  });

  /* bitácora: cada acción queda registrada en auditoria_admin (la huella la pone el servidor) */
  document.addEventListener('submit', async (ev) => {
    const f = ev.target.closest && ev.target.closest('[data-adxaud]');
    if (!f) return; ev.preventDefault();
    const c = cta(); if (!c) return;
    const d = Object.fromEntries(new FormData(f));
    try {
      await c.rest('auditoria_admin', {metodo: 'POST', cuerpo: {accion: String(d.accion).trim(), objetivo: String(d.objetivo || '').trim() || null, motivo: String(d.motivo).trim()}, extra: {Prefer: 'return=minimal'}});
      SRV.msg = Lg('Acción registrada.', 'Action logged.'); SRV.pedido = false; SRV.d = null;
    } catch (e) { SRV.msg = Lg('No se pudo registrar: ', 'Could not log: ') + (e && e.message ? e.message : ''); }
    A.rerender();
  });

  window.ADX = Object.assign(window.ADX, {adminConsola: {version: 2}});
})();
