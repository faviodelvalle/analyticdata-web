/* AD ADMIN · centro de administración ordenado (FAVIO 21-dic-2026, propuesta V13 de ChatGPT, P0 y P1)
   No borra ni reemplaza ninguna consola: agrega un menú único a TODAS las pantallas #admin* y cinco áreas nuevas.
   Áreas (orden de la V13):
     Resumen general ...... #admin-centro      8 indicadores operativos, consumo de API por hora y "Requieren atención"
     Usuarios y roles ..... #admin-usuarios    (existente, cuentas-v2.js) + #admin-roles (matriz de permisos)
     Seguridad ............ #admin-seguridad   (admin_seguridad del SQL 013)
     Datos y proveedores .. #admin-datos       consumo por hora, competición y endpoint; frescura y cobertura
     Modelos y calibración  #admin-modelos     (existente, admin-modelos.js)
     Registro público ..... #admin-registro    pronósticos sellados, evaluados y pendientes (y #prueba)
     Contenido y textos ... #admin-contenido   flujo proponer → revisar → autorizar (P2, sin publicar nada todavía)
     Configuración ........ #admin-config      parámetros e integraciones (solo lectura)
     Auditoría ............ #admin-auditoria   quién hizo cada cambio y cuándo (admin_auditoria)
   Divisiones: AnalyticData central (#admin), Analytics (#admin-analytics), Tactical (#admin-tactical), Creator (#admin-creator), Inteligencia (#admin-intel).
   PERMISOS: los decide el servidor. Las funciones admin_* rechazan a quien no tiene el rol (SQL 004, 013 y 017, RLS).
   Este archivo solo ordena lo que se muestra; ocultar un botón nunca es la protección.
   Regla de datos: cada número dice si es dato real, estimación o ejemplo. Donde no hay medición, "—". */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const U = S.ui || (S.ui = {});
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg && S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const CU = () => A.cuenta || null;
  const real = () => !!(CU() && CU().estado && CU().estado() === 'listo');
  const sesReal = () => (real() && CU().sesion()) || null;
  const rpc = (fn, cuerpo = {}) => CU().rest('rpc/' + fn, {metodo: 'POST', cuerpo});
  const falta = (e) => /function|PGRST202|PGRST205|42P01|42883|404/i.test(String(e && e.message) + (e && e.code || '') + (e && e.status || ''));
  const hora = (f) => { const d = new Date(f); return isNaN(d) ? '—' : d.toLocaleString(LOC(), {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false}); };
  const SVG = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    res: SVG('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
    us: SVG('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>'),
    seg: SVG('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
    dat: SVG('<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6M4.5 11.5v6c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-6"/>'),
    mod: SVG('<path d="M4 19V5M4 19h16"/><path d="M7 15l4-4 3 3 5-6"/>'),
    reg: SVG('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    con: SVG('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    cfg: SVG('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
    aud: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    neg: SVG('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'),
    av: SVG('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>'),
    ok: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    rel: SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v4"/><circle cx="12" cy="15.5" r=".6" fill="currentColor"/>')
  };

  /* ---------------- roles del equipo (V13): Admin, Editor, Analista, Soporte ---------------- */
  /* rol en la base → nombre visible. 'moderador' (rol viejo del SQL 001) se muestra como Soporte. */
  const ROL_T = () => ({admin: 'Admin', editor: Lg('Editor', 'Editor'), analista_interno: Lg('Analista', 'Analyst'), soporte: Lg('Soporte', 'Support'), moderador: Lg('Soporte', 'Support')});
  const rolDe = () => { const s = sesReal(); return s && s.rol ? (s.rol === 'moderador' ? 'soporte' : s.rol) : (real() ? null : 'admin'); };
  /* matriz de la V13. Valores: si, no, lim (limitado), cons (consulta), prop (proponer), aprob (aprobar), aut (autorizar), seg (según permiso), esc (escalar), restr (restringido) */
  const MATRIZ = () => [
    ['usuarios', Lg('Gestionar usuarios', 'Manage users'), 'si', 'no', 'no', 'lim'],
    ['permisos', Lg('Modificar permisos', 'Change permissions'), 'si', 'no', 'no', 'no'],
    ['proveedores', Lg('Configurar proveedores', 'Configure providers'), 'si', 'no', 'cons', 'no'],
    ['contenido', Lg('Editar contenido', 'Edit content'), 'si', 'si', 'prop', 'no'],
    ['modelos', Lg('Validar modelos', 'Validate models'), 'aprob', 'no', 'si', 'no'],
    ['publicar', Lg('Publicar cambios', 'Publish changes'), 'aut', 'seg', 'prop', 'no'],
    ['seguridad', Lg('Gestionar seguridad', 'Manage security'), 'si', 'no', 'no', 'esc'],
    ['privados', Lg('Acceder a datos privados del usuario', 'Access private user data'), 'restr', 'no', 'no', 'restr']];
  const VAL_T = () => ({si: Lg('Sí', 'Yes'), no: 'No', lim: Lg('Limitado', 'Limited'), cons: Lg('Consulta', 'View'), prop: Lg('Proponer', 'Propose'), aprob: Lg('Aprobar', 'Approve'), aut: Lg('Autorizar', 'Authorise'), seg: Lg('Según permiso', 'If granted'), esc: Lg('Escalar', 'Escalate'), restr: Lg('Restringido', 'Restricted')});
  const COL = {admin: 2, editor: 3, analista_interno: 4, soporte: 5};
  /* qué área puede abrir cada rol (solo para ordenar la pantalla; el servidor vuelve a comprobar) */
  const AREAS = () => [
    {k: 'centro', h: '#admin-centro', t: Lg('Resumen general', 'Overview'), s: Lg('Indicadores y alertas operativas', 'KPIs and operational alerts'), i: IC.res, r: ['admin', 'editor', 'analista_interno', 'soporte']},
    {k: 'usuarios', h: '#admin-usuarios', t: Lg('Usuarios y roles', 'Users and roles'), s: Lg('Cuentas, estados y permisos', 'Accounts, status and permissions'), i: IC.us, r: ['admin', 'soporte'], extra: ['roles']},
    {k: 'seguridad', h: '#admin-seguridad', t: Lg('Seguridad', 'Security'), s: Lg('Incidencias, accesos y bloqueos', 'Incidents, access and blocks'), i: IC.seg, r: ['admin', 'soporte']},
    {k: 'datos', h: '#admin-datos', t: Lg('Datos y proveedores', 'Data and providers'), s: Lg('API, consumo, frescura, errores y cobertura', 'API, usage, freshness, errors, coverage'), i: IC.dat, r: ['admin', 'analista_interno']},
    {k: 'modelos', h: '#admin-modelos', t: Lg('Modelos y calibración', 'Models and calibration'), s: Lg('Estado, versiones y evaluación', 'Status, versions and evaluation'), i: IC.mod, r: ['admin', 'analista_interno']},
    {k: 'lab', h: '#admin-lab', t: Lg('AD Intelligence Lab', 'AD Intelligence Lab'), s: Lg('Privado: marcadores exactos y modelos experimentales', 'Private: exact scores and experimental models'), i: IC.mod, r: ['admin', 'analista_interno']},
    {k: 'negocio', h: '#admin-negocio', t: Lg('Business Intelligence', 'Business Intelligence'), s: Lg('Usuarios, ingresos, gastos y resultado', 'Users, revenue, costs and result'), i: IC.neg, r: ['admin']},
    {k: 'simulador', h: '#admin-simulador', t: Lg('Simulador financiero', 'Financial simulator'), s: Lg('Precio, avisos, gastos y equilibrio', 'Price, ads, costs and break-even'), i: IC.mod, r: ['admin']},
    {k: 'registro', h: '#admin-registro', t: Lg('Registro público', 'Public ledger'), s: Lg('Pronósticos, resultados y trazabilidad', 'Forecasts, results and traceability'), i: IC.reg, r: ['admin', 'analista_interno', 'editor']},
    {k: 'contenido', h: '#admin-contenido', t: Lg('Contenido y textos', 'Content and copy'), s: Lg('Edición y publicación', 'Editing and publishing'), i: IC.con, r: ['admin', 'editor', 'analista_interno']},
    {k: 'config', h: '#admin-config', t: Lg('Configuración', 'Settings'), s: Lg('Parámetros e integraciones', 'Parameters and integrations'), i: IC.cfg, r: ['admin']},
    {k: 'auditoria', h: '#admin-auditoria', t: Lg('Auditoría', 'Audit'), s: Lg('Quién realizó cada cambio y cuándo', 'Who changed what and when'), i: IC.aud, r: ['admin']}];
  const DIVS = () => [['', 'AnalyticData', Lg('Central', 'Central')], ['analytics', 'Analytics', Lg('Estadísticas', 'Statistics')], ['tactical', 'Tactical', Lg('Táctica', 'Tactics')], ['creator', 'Creator', Lg('Video', 'Video')], ['intel', Lg('Inteligencia', 'Intelligence'), Lg('Módulos', 'Modules')]];
  function areaDe(arg) {
    const a = String(arg || '').split('/')[0];
    if (a === 'roles') return 'usuarios';
    if (/^modelos/.test(a)) return 'modelos';
    if (AREAS().some((x) => x.k === a)) return a;
    return null;
  }
  const puedeVer = (k) => { const r = rolDe(); if (!r) return false; const ar = AREAS().find((x) => x.k === k); return !ar || ar.r.includes(r); };

  /* ---------------- datos que lee el centro ---------------- */
  const D = {cargando: false, t: 0, res: null, resErr: null, inc: null, incErr: null, perm: null, permErr: null, seg: null, segErr: null, aud: null, audErr: null, lh: null, rm: null, sa: null, saErr: false};
  async function cargar(forzar) {
    if (D.cargando || (!forzar && Date.now() - D.t < 60e3)) return;
    D.cargando = true;
    const tareas = [];
    if (!(A.ligasHoy && A.ligasHoy())) tareas.push(fetch('data/ligas_hoy.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).then((d) => { D.lh = d; }).catch(() => {}));
    /* V15: errores, 429, demoras, historial por día y conciliación de la agenda (herramientas/agenda_todas.py) */
    tareas.push(fetch('data/salud_api.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => { D.sa = d; D.saErr = false; }).catch(() => { D.saErr = true; }));
    if (!D.rm) tareas.push(fetch('data/registro_modelo.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).then((d) => { D.rm = d; }).catch(() => {}));
    if (sesReal() && sesReal().rol) {
      tareas.push(rpc('admin_resumen').then((d) => { D.res = d; D.resErr = null; }).catch((e) => { D.resErr = falta(e) ? 'sin_sql' : 'sin_permiso'; }));
      tareas.push(CU().rest('incidencia?select=id,tipo,estado,creado&estado=in.(abierto,en_revision)&order=creado.desc&limit=50').then((d) => { D.inc = d || []; D.incErr = null; }).catch((e) => { D.incErr = falta(e) ? 'sin_sql' : 'sin_permiso'; }));
      tareas.push(rpc('mis_permisos').then((d) => { D.perm = d; D.permErr = null; }).catch((e) => { D.permErr = falta(e) ? 'sin_sql' : 'error'; }));
      tareas.push(rpc('admin_seguridad', {p_dias: 7}).then((d) => { D.seg = d; D.segErr = null; }).catch((e) => { D.segErr = falta(e) ? 'sin_sql' : 'sin_permiso'; }));
      tareas.push(rpc('admin_auditoria', {p_limite: 100}).then((d) => { D.aud = d || []; D.audErr = null; }).catch((e) => { D.audErr = falta(e) ? 'sin_sql' : 'sin_permiso'; }));
    }
    await Promise.all(tareas);
    D.cargando = false; D.t = Date.now();
    if (/^#admin/.test(location.hash)) A.rerender();
  }
  const LH = () => (A.ligasHoy && A.ligasHoy()) || D.lh;
  const consumo = () => (A.fichaAFConsumo && A.fichaAFConsumo()) || null;
  const VIVO = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP']);
  const FINAL = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);
  function medir() {
    const lh = LH(), c = consumo(), ps = (lh && lh.partidos) || [];
    const hoyAR = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
    const edo = A.estadoPartidoAF || ((p) => (VIVO.has(p.st) ? 'vivo' : FINAL.has(p.st) ? 'fin' : 'prog')), vivos = ps.filter((p) => /^(vivo|desc)$/.test(edo(p))), hoy = ps.filter((p) => new Date(new Date(p.f).getTime() - 3 * 36e5).toISOString().slice(0, 10) === hoyAR);
    const conStats = vivos.filter((p) => { const f = A.fichaAF && A.fichaAF(p.id); return f && f.stats && (Array.isArray(f.stats) ? f.stats.length : Object.keys(f.stats).length); });
    const hoyUTC = new Date().toISOString().slice(0, 10), sh = ((D.sa && D.sa.dias) || []).find((x) => x.dia === hoyUTC) || null;
    const rm = D.rm, pr = (rm && rm.predicciones) || [];
    const evaluables = pr.filter((x) => { const p = S.byId && S.byId.get(+x.i); return p && p.st === 'FINISHED' && p.gl != null; });
    const evIds = new Set(evaluables.map((x) => x.i)), evaluados = rm && rm.evaluacion ? rm.evaluacion.n : null;
    const pend = pr.filter((x) => !evIds.has(x.i) && new Date(x.f).getTime() < Date.now() - 3 * 36e5);
    return {
      activos: D.res ? D.res.activos_7 : null, altas: D.res ? D.res.altas_7 : null,
      vivos: lh ? vivos.length : null, hoy: lh ? hoy.length : null, hoyFin: hoy.filter((p) => FINAL.has(p.st)).length,
      cobertura: vivos.length ? conStats.length / vivos.length : null,
      uso: c ? c.usadas / (c.tope || 1) : null, usadas: c ? c.usadas : null, tope: c ? c.tope : null, plan: c ? c.plan_dia : null,
      errores: sh && sh.consultas ? sh.errores / sh.consultas : null, sh,
      evaluables: rm ? new Set(evaluables.map((x) => x.i)).size : null, evaluados, pendientesEval: rm && evaluados != null ? Math.max(0, new Set(evaluables.map((x) => x.i)).size - evaluados) : null, sinResultado: pend.length,
      incidentes: D.inc ? D.inc.length : null,
      genLH: lh && lh.generado, genRM: rm && (rm.actualizado || rm.creado), genP: S.gen, c};
  }
  const EJ = {activos: 128, altas: 14, vivos: 24, cobertura: 0.83, uso: 0.64, errores: 0.021, evaluables: 36, incidentes: 2, hora: [2, 4, 5, 3, 6, 8, 5, 3, 4, 5, 1, 2, 3, 4, 6, 7, 9, 6, 4, 3, 5, 6, 4, 3]};

  /* ---------------- piezas ---------------- */
  const tipo = (t) => ({real: `<span class="acx-rot real">${Lg('Real', 'Real')}</span>`, est: `<span class="acx-rot est">${Lg('Estimado', 'Estimated')}</span>`, ej: `<span class="acx-rot ej">${Lg('Ejemplo', 'Example')}</span>`, nd: `<span class="acx-rot nd">${Lg('Sin medición', 'Not measured')}</span>`, nada: '', mano: `<span class="acx-rot est">${Lg('Cargado a mano', 'Entered by hand')}</span>`, calc: `<span class="acx-rot est">${Lg('Calculado', 'Computed')}</span>`}[t]);
  const kpi = (t, v, s, ti, est = '', h = '') => `<${h ? `a href="${h}"` : 'div'} class="acx-k ${est}"><span class="acx-k-t">${t}${tipo(ti)}</span><b>${v}</b><small>${s}</small></${h ? 'a' : 'div'}>`;
  const card = (t, cuerpo, cls = '', id = '') => `<section class="acx-card ${cls}"${id ? ` id="${id}"` : ''}><h2 class="acx-h">${t}</h2>${cuerpo}</section>`;
  const nota = (t) => `<p class="acx-nota">${t}</p>`;
  const tabla = (cab, filas) => `<div class="scroll"><table class="t acx-t"><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c, i) => `<td data-l="${esc(String(cab[i]).replace(/<[^>]+>/g, ''))}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  function barrasHora(vals, titulo) {
    const max = Math.max(1, ...vals), W = 480, H = 150, n = vals.length, bw = W / n, top = vals.indexOf(Math.max(...vals));
    const ahora = new Date(Date.now() - 3 * 36e5).getUTCHours();
    const barras = vals.map((v, i) => { const h = (v / max) * (H - 26); return `<rect x="${(i * bw + 2).toFixed(1)}" y="${(H - 18 - h).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${Math.max(v ? 2 : 0, h).toFixed(1)}" rx="3" class="${i === top && v ? 'pico' : i === ahora ? 'ahora' : ''}"><title>${String(i).padStart(2, '0')} h: ${nf(v)}</title></rect>`; }).join('');
    const ejesH = `<div class="acx-ejes" aria-hidden="true">${[0, 4, 8, 12, 16, 20].map((h) => `<span style="left:${((h + 0.5) / n * 100).toFixed(2)}%">${String(h).padStart(2, '0')}h</span>`).join('')}</div>`;
    const guias = [0.25, 0.5, 0.75, 1].map((f) => `<line x1="0" x2="${W}" y1="${(H - 18 - f * (H - 26)).toFixed(1)}" y2="${(H - 18 - f * (H - 26)).toFixed(1)}"/>`).join('');
    return `<figure class="acx-fig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}" preserveAspectRatio="none"><g class="g">${guias}</g>${barras}</svg>${ejesH}
      <details class="acx-tbl"><summary>${Lg('Ver como tabla', 'Show as table')}</summary>${tabla([Lg('Hora (Argentina)', 'Hour (Argentina)'), Lg('Consultas', 'Requests')], vals.map((v, i) => [String(i).padStart(2, '0') + ' h', nf(v)]).filter((f, i) => vals[i]))}</details></figure>`;
  }
  const porHoraAR = (c) => { const v = Array(24).fill(0); for (const [h, n] of Object.entries((c && c.por_hora_utc) || {})) v[(+h + 21) % 24] += +n || 0; return v; };

  /* ---------------- menú único de la administración ---------------- */
  function menu(act, arg) {
    const r = rolDe(), dv = String(arg || '');
    const divAct = dv === '' ? '' : ['analytics', 'tactical', 'creator'].includes(dv.split('/')[0]) ? dv.split('/')[0] : /^intel/.test(dv) ? 'intel' : null;
    return `<aside class="acx-nav" aria-label="${Lg('Administración', 'Administration')}">
      <a class="acx-marca" href="#admin-centro"><b>AD Admin</b><small>${r ? esc(ROL_T()[r] || r) : ''}${real() ? '' : ' · ' + Lg('demostración', 'demo')}</small></a>
      <div class="acx-grupos">${[['op', Lg('Operación', 'Operations'), ['centro', 'usuarios', 'seguridad', 'datos', 'modelos', 'lab']], ['neg', Lg('Negocio', 'Business'), ['negocio', 'simulador']], ['pub', Lg('Publicación', 'Publishing'), ['registro', 'contenido']], ['sis', Lg('Sistema', 'System'), ['config', 'auditoria']]].map(([g, gt, ks]) => `<p class="acx-g" id="acx-g-${g}">${gt}</p><ul class="acx-areas" aria-labelledby="acx-g-${g}">${AREAS().filter((a) => ks.includes(a.k)).map((a) => { const ok = puedeVer(a.k); return `<li><a href="${a.h}" ${a.k === act ? 'aria-current="page"' : ''} class="${ok ? '' : 'bloq'}" ${ok ? '' : `aria-describedby="acx-bloq"`}>${a.i}<span><b>${a.t}</b><small>${a.s}</small></span></a></li>`; }).join('')}</ul>`).join('')}</div>
      <p class="acx-g" id="acx-g-div">${Lg('División activa', 'Active division')}</p><nav class="acx-div" aria-labelledby="acx-g-div">${DIVS().map(([k, t, s]) => `<a href="#admin${k ? '-' + k : ''}" ${divAct === k ? 'aria-current="page"' : ''} title="${esc(s)}">${esc(t)}</a>`).join('')}</nav>
      <p class="vh" id="acx-bloq">${Lg('Tu rol no tiene acceso a esta área', 'Your role cannot open this area')}</p></aside>`;
  }
  function sinAcceso(k) {
    const a = AREAS().find((x) => x.k === k);
    return `<div class="acx-vacio"><h1>${a ? a.t : ''}</h1><p>${Lg('Tu rol no tiene acceso a esta área. Si lo necesitás, pedíselo a un administrador: el cambio queda registrado en la auditoría.', 'Your role cannot open this area. Ask an admin; the change is logged.')}</p><a class="btn pri" href="#admin-centro">${Lg('Volver al resumen', 'Back to overview')}</a></div>`;
  }
  const cabeza = (t, s, extra = '') => `<header class="acx-head"><div><p class="acx-ruta">AD ADMIN</p><h1>${t}</h1>${s ? `<p class="acx-sub">${s}</p>` : ''}</div>${extra}</header>`;
  const badge = () => (U.acxEj ? `<span class="acx-badge ej">${Lg('EJEMPLO', 'EXAMPLE')}</span>` : !real() ? `<span class="acx-badge">${Lg('Demostración', 'Demo')}</span>` : `<span class="acx-badge ok">${Lg('Servidor conectado', 'Server connected')}</span>`);
  const pideServidor = (err) => (err === 'sin_sql' ? Lg('falta el SQL en el servidor', 'SQL missing on server') : err === 'sin_permiso' ? Lg('tu rol no lo puede ver', 'your role cannot see it') : !real() ? Lg('se mide con cuentas reales', 'measured with real accounts') : Lg('cargando…', 'loading…'));

  /* ================= Resumen general ================= */
  function vistaCentro() {
    cargar();
    const ej = !!U.acxEj, m = medir();
    const val = (k, real, fmt) => (ej ? fmt(EJ[k]) : real == null ? '—' : fmt(real));
    const pct = (x) => nf(100 * x, x < 0.1 ? 1 : 0) + ' %';
    const k8 = [
      kpi(Lg('Usuarios activos', 'Active users'), val('activos', m.activos, nf), ej ? Lg('últimos 7 días', 'last 7 days') : m.activos == null ? pideServidor(D.resErr) : Lg('con actividad en 7 días', 'active in 7 days'), ej ? 'ej' : m.activos == null ? 'nd' : 'real', '', '#admin-usuarios'),
      kpi(Lg('Nuevos registros', 'New sign-ups'), val('altas', m.altas, nf), ej ? Lg('últimos 7 días', 'last 7 days') : m.altas == null ? pideServidor(D.resErr) : Lg('altas en 7 días', 'sign-ups in 7 days'), ej ? 'ej' : m.altas == null ? 'nd' : 'real', '', '#admin-usuarios'),
      kpi(Lg('Partidos activos', 'Live matches'), val('vivos', m.vivos, nf), ej ? Lg('en juego ahora', 'in play now') : m.vivos == null ? Lg('cargando la agenda…', 'loading…') : `${Lg('en juego ahora', 'in play now')} · ${nf(m.hoy)} ${Lg('hoy', 'today')}`, ej ? 'ej' : m.vivos == null ? 'nd' : 'real', '', '#admin-datos'),
      kpi(Lg('Cobertura en vivo', 'Live coverage'), val('cobertura', m.cobertura, pct), ej ? Lg('partidos en juego con estadísticas', 'live matches with stats') : m.cobertura == null ? Lg('sin partidos en juego ahora', 'no live matches now') : Lg('en juego con estadísticas del proveedor', 'live with provider stats'), ej ? 'ej' : m.cobertura == null ? 'nd' : 'real', '', '#admin-datos'),
      kpi(Lg('Consumo API', 'API usage'), val('uso', m.uso, pct), ej ? Lg('del tope diario', 'of daily cap') : m.uso == null ? Lg('cargando el consumo…', 'loading…') : `${nf(m.usadas)} ${Lg('de', 'of')} ${nf(m.tope)} ${Lg('(tope propio)', '(own cap)')}`, ej ? 'ej' : m.uso == null ? 'nd' : 'real', m.uso >= 0.85 && !ej ? 'err' : m.uso >= 0.7 && !ej ? 'warn' : '', '#admin-datos'),
      kpi(Lg('Errores API', 'API errors'), val('errores', m.errores, pct), ej ? Lg('respuestas con error', 'error responses') : m.errores == null ? Lg('sin registro de consultas hoy', 'no request log today') : `${nf(m.sh.errores)} ${Lg('de', 'of')} ${nf(m.sh.consultas)} ${Lg('consultas de carga', 'loader requests')} · 429: ${nf(m.sh.e429)}`, ej ? 'ej' : m.errores == null ? 'nd' : 'real', '', '#admin-datos'),
      kpi(Lg('Pronósticos evaluables', 'Evaluable forecasts'), val('evaluables', m.evaluables, nf), ej ? Lg('con resultado final', 'with final result') : m.evaluables == null ? Lg('cargando el registro…', 'loading…') : `${Lg('con resultado', 'with result')} · ${nf(m.evaluados)} ${Lg('evaluados', 'evaluated')}`, ej ? 'ej' : m.evaluables == null ? 'nd' : 'real', '', '#admin-registro'),
      kpi(Lg('Incidentes abiertos', 'Open incidents'), val('incidentes', m.incidentes, nf), ej ? Lg('reclamos e incidencias', 'claims and incidents') : m.incidentes == null ? pideServidor(D.incErr) : Lg('abiertos o en revisión', 'open or in review'), ej ? 'ej' : m.incidentes == null ? 'nd' : 'real', m.incidentes && !ej ? 'warn' : '', '#admin-seguridad')];
    const horas = ej ? EJ.hora : porHoraAR(m.c);
    const graf = card(`${Lg('Consumo de API por hora', 'API usage per hour')} ${tipo(ej ? 'ej' : m.c ? 'real' : 'nd')}`, horas.some(Boolean) ? barrasHora(horas, Lg('Consultas a API-Football por hora, hora de Argentina', 'API-Football requests per hour, Argentina time')) + nota(ej ? Lg('Valores inventados para mostrar el diseño.', 'Made-up values.') : `${Lg('Hora de Argentina. El día del proveedor empieza a las 21:00, así que las barras de 21 a 23 h son de anoche. El pico está en verde. Plan', 'Argentina time. The provider day starts at 21:00, so 21-23 h bars are from last night. Peak in green. Plan')}: ${nf(m.plan)} ${Lg('por día', 'per day')}.`) : nota(Lg('Todavía no hay consultas registradas hoy.', 'No requests logged today yet.')), 'acx-ancho');
    return `<div class="acx-pag">${cabeza(Lg('Resumen general', 'Overview'), ej ? Lg('Indicadores ficticios de funcionamiento diario', 'Fictitious daily KPIs') : Lg('Qué funciona, qué está demorado y qué requiere una intervención.', 'What works, what is delayed and what needs action.'), `<div class="acx-acc">${badge()}<button type="button" class="btn" data-acxej="${ej ? 0 : 1}" aria-pressed="${ej}">${ej ? Lg('Salir del ejemplo', 'Exit example') : Lg('Ver ejemplo', 'View example')}</button>${real() ? `<button type="button" class="btn" data-acxrec="1">${Lg('Actualizar', 'Refresh')}</button>` : ''}</div>`)}
      ${ej ? `<p class="alerta warn" role="status"><b>${Lg('EJEMPLO', 'EXAMPLE')}.</b> ${Lg('Números inventados para ver el diseño. No son datos reales.', 'Made-up numbers to preview the design.')}</p>` : ''}
      <div class="acx-kpis">${k8.join('')}</div>
      <div class="acx-lay">${graf}${card(Lg('Requieren atención', 'Need attention'), atencion(m, ej))}</div>
      ${ej ? '' : bloqueControl(m)}
      ${card(Lg('Accesos rápidos', 'Shortcuts'), `<div class="acx-rap">${AREAS().filter((a) => a.k !== 'centro' && puedeVer(a.k)).map((a) => `<a href="${a.h}">${a.i}<span><b>${a.t}</b><small>${a.s}</small></span></a>`).join('')}</div>`)}</div>`;
  }
  /* Referencia visual 10 de FAVIO (30-dic): qué proceso anda, cuándo corrió por última vez y qué está validado. Solo mediciones reales. */
  function bloqueControl(m) {
    const ms = (f) => { const t = typeof f === 'number' ? f : f ? new Date(String(f).replace(' UTC', 'Z').replace(/^(\d{4}-\d\d-\d\d) /, '$1T')).getTime() : NaN; return Number.isFinite(t) && t > 0 ? t : null; };
    const E = {ok: Lg('Correcto', 'OK'), dem: Lg('Demorado', 'Delayed'), par: Lg('Parcial', 'Partial'), err: Lg('Con error', 'Error'), esp: Lg('En espera', 'Idle'), nd: Lg('Sin medición', 'Not measured')};
    const est = (c, t) => `<span class="acx-sit ${c}">${t || E[c]}</span>`;
    const fila = (n, f, h, d) => { const t = ms(f); return [`<b>${n}</b><small class="acx-det">${d}</small>`, est(t == null ? 'nd' : Date.now() - t > h * 36e5 ? 'dem' : 'ok'), t == null ? '—' : esc(hora(t))]; };
    const v = A.vivoSalud ? A.vivoSalud() : null, dm0 = A.monitorVivo && A.monitorVivo.demoras ? A.monitorVivo.demoras() : null, r = dm0 && dm0.leido ? dm0.resumen : null;
    if (dm0 && !dm0.leido && !bloqueControl.pidio) { bloqueControl.pidio = true; A.monitorVivo.leer(); setTimeout(() => { if (/^#admin-centro/.test(location.hash)) A.rerender(); }, 3500); }
    const huecos = r ? dm0.partidos.reduce((n, x) => n + (x.huecos || 0), 0) : 0, vt = r && r.n && r.marcadorMed != null ? Date.now() - r.marcadorMed * 1000 : v && ms(v.dato), nv = r ? r.n : m.vivos;
    const vivo = (v && v.seguidos) || (dm0 && dm0.falla) ? 'err' : !r && !(v && v.lecturas) ? 'nd' : !nv ? 'esp' : vt && Date.now() - vt > 5 * 6e4 ? 'dem' : 'ok';
    const sh = m.sh, ult = sh && sh.ultima ? `${sh.dia}T${sh.ultima}Z` : null;
    const filas = [
      fila(Lg('Calendario y agenda', 'Calendar'), m.genLH, 4, Lg('Se carga cada 3 horas', 'Loaded every 3 hours')),
      fila(Lg('Partidos, resultados y modelo', 'Matches, results and model'), m.genP, 7, Lg('Se carga cada 3 horas', 'Loaded every 3 hours')),
      [`<b>${Lg('Marcador en vivo', 'Live score')}</b><small class="acx-det">${nv ? `${nf(nv)} ${Lg('en juego ahora', 'in play now')}` : Lg('Cada minuto, con partidos en juego', 'Every minute, during matches')}</small>`, est(vivo), vt ? esc(hora(vt)) : '—'],
      [`<b>${Lg('Estadísticas y posesión en vivo', 'Live stats and possession')}</b><small class="acx-det">${r && r.n ? `${nf(r.sinStats)} ${Lg('sin estadísticas', 'without stats')} · ${nf(huecos)} ${Lg('minutos sin captura', 'minutes missing')}` : Lg('Se mide con partidos en juego', 'Measured during matches')}</small>`, est(!r ? 'nd' : !r.n ? 'esp' : r.sinStats || huecos ? 'par' : 'ok'), r && r.n && r.statsMed != null ? esc(hora(Date.now() - r.statsMed * 1000)) : '—'],
      fila(Lg('Registro de pronósticos', 'Forecast log'), m.genRM, 7, Lg('Sellado antes de cada partido', 'Sealed before each match')),
      [`<b>${Lg('Consultas a la API', 'API requests')}</b><small class="acx-det">${sh ? `${nf(sh.errores)} ${Lg('errores', 'errors')} · 429: ${nf(sh.e429)} · ${nf(sh.consultas)} ${Lg('hoy', 'today')}` : Lg('Sin registro de hoy', 'No log today')}</small>`, est(!sh ? 'nd' : sh.errores || sh.e429 ? 'err' : 'ok'), ult ? esc(hora(ult)) : '—']];
    const val = [
      [`<b>${Lg('Modelo vigente', 'Active model')}</b><small class="acx-det">${Lg('Dixon-Coles + Elo, calibrado', 'Dixon-Coles + Elo, calibrated')}</small>`, D.rm ? est('ok', `${esc(D.rm.modelo || 'v2')} · ${Lg('vigente', 'active')}`) : est('nd')],
      [`<b>${Lg('Mezcla con mercado', 'Market blend')}</b><small class="acx-det">${Lg('Se decide con 385 partidos resueltos o más', 'Decided with 385 or more settled matches')}</small>`, est('par', Lg('En evaluación', 'Under evaluation'))],
      [`<b>${Lg('Cambios sin validación', 'Unvalidated changes')}</b><small class="acx-det">${Lg('Exigen prueba fuera de muestra y aprobación', 'Need out-of-sample test and approval')}</small>`, est('esp', Lg('Bloqueados', 'Blocked'))],
      [`<b>${Lg('Marcador exacto', 'Exact score')}</b><small class="acx-det">${Lg('No se publica', 'Not public')}</small>`, est('esp', Lg('Solo admin', 'Admin only'))]];
    return `<div class="acx-lay">${card(Lg('Monitor de datos', 'Data monitor'), tabla([Lg('Proceso', 'Process'), Lg('Estado', 'Status'), Lg('Último dato', 'Last data')], filas) + nota(Lg('Si falla la fuente se muestra el último dato con su hora. Nunca se rellena.', 'If the source fails, the last data is shown with its time. Never filled in.')), 'acx-mon')}${card(Lg('Validación y publicación', 'Validation and publishing'), tabla([Lg('Control', 'Control'), Lg('Estado', 'Status')], val) + `<p><a class="btn" href="#admin-auditoria">${Lg('Ver auditoría', 'View audit log')}</a></p>`, 'acx-mon')}</div>`;
  }
  function atencion(m, ej) {
    const L = [];
    if (ej) { L.push(['warn', Lg('Retraso en estadísticas del proveedor', 'Provider stats delayed'), '#admin-datos'], ['info', Lg('Pronósticos pendientes de evaluación', 'Forecasts pending evaluation'), '#admin-registro']); }
    else {
      if (m.uso != null && m.uso >= 0.7) L.push([m.uso >= 0.85 ? 'err' : 'warn', `${Lg('Consumo de API al', 'API usage at')} ${nf(100 * m.uso)} % ${Lg('del tope diario', 'of daily cap')}`, '#admin-datos']);
      const vieja = (f, h) => f && Date.now() - new Date(String(f).replace(' UTC', 'Z').replace(' ', 'T')).getTime() > h * 36e5;
      if (vieja(m.genLH, 4)) L.push(['warn', `${Lg('La agenda de ligas no se actualiza desde', 'League agenda not updated since')} ${esc(hora(String(m.genLH).replace(' UTC', 'Z').replace(' ', 'T')))}`, '#admin-datos']);
      if (vieja(m.genP, 30)) L.push(['warn', `${Lg('La base de partidos no se actualiza desde', 'Match base not updated since')} ${esc(hora(m.genP))}`, '#admin-datos']);
      if (m.vivos && m.cobertura != null && m.cobertura < 0.8) L.push(['warn', `${Lg('Partidos en juego sin estadísticas', 'Live matches without stats')}: ${nf(Math.round(m.vivos * (1 - m.cobertura)))}`, '#admin-datos']);
      if (m.pendientesEval) L.push(['info', `${nf(m.pendientesEval)} ${Lg('pronósticos con resultado esperan la próxima evaluación', 'forecasts with result await evaluation')}`, '#admin-registro']);
      if (m.incidentes) L.push(['warn', `${nf(m.incidentes)} ${Lg('incidentes abiertos', 'open incidents')}`, '#admin-seguridad']);
      if (real() && D.permErr === 'sin_sql') L.push(['info', Lg('Roles de equipo: falta correr el SQL 017 en Supabase', 'Team roles: SQL 017 not run yet'), '#admin-roles']);
      if (real() && D.segErr === 'sin_sql') L.push(['info', Lg('Seguridad: falta correr el SQL 013 en Supabase', 'Security: SQL 013 not run yet'), '#admin-seguridad']);
      if (!real()) L.push(['info', Lg('Demostración: los indicadores de usuarios e incidentes se miden con el servidor de cuentas', 'Demo: user and incident KPIs need the accounts server'), '#admin-usuarios']);
    }
    const acc = (h) => ({'#admin-datos': Lg('Investigar', 'Investigate'), '#admin-registro': Lg('Revisar', 'Review'), '#admin-seguridad': Lg('Ver evento', 'View event'), '#admin-roles': Lg('Ver pasos', 'See steps'), '#admin-usuarios': Lg('Ver', 'View')}[h] || Lg('Ver', 'View'));
    return L.length ? `<ul class="acx-at">${L.map(([c, t, h]) => `<li class="${c}">${c === 'info' ? IC.rel : IC.av}<span>${t}</span><a class="btn acx-btn ${c}" href="${h}">${acc(h)}</a></li>`).join('')}</ul>` : `<p class="acx-ok">${IC.ok}<span>${Lg('Nada requiere atención ahora.', 'Nothing needs attention now.')}</span></p>`;
  }

  /* ================= V15 · salud de la API, agenda conciliada y en vivo medido ================= */
  const dm = (d) => { const [, m, x] = String(d).split('-'); return `${x}/${m}`; };
  function bloqueSalud(m) {
    const s = D.sa;
    if (!s) return card(Lg('Salud de la API', 'API health'), nota(D.saErr ? Lg('No se pudo leer data/salud_api.json. Se genera en cada carga de 3 horas.', 'Could not read data/salud_api.json.') : Lg('Cargando…', 'Loading…')), 'acx-ancho acx-todo');
    const ms = (x) => (x == null ? '—' : nf(x) + ' ms'), malo = (n) => (n ? `<b class="acx-mal">${nf(n)}</b>` : nf(n));
    const dias = tabla([Lg('Día (UTC)', 'Day (UTC)'), Lg('Consultas', 'Requests'), Lg('Errores', 'Errors'), '429', Lg('Red', 'Network'), Lg('Repetidas', 'Repeated'), Lg('Demora típica', 'Typical delay'), Lg('Peor 5 %', 'Worst 5%')],
      (s.dias || []).slice().reverse().map((x) => [dm(x.dia), nf(x.consultas), malo(x.errores), malo(x.e429), malo(x.red), nf(x.repetidas), ms(x.ms_med), ms(x.ms_p95)]));
    const E = {programado: Lg('programados', 'scheduled'), en_juego: Lg('en juego', 'in play'), descanso: Lg('descanso', 'half-time'), finalizado: Lg('finalizados', 'finished'), aplazado: Lg('aplazados o suspendidos', 'postponed')};
    const ag = tabla([Lg('Día (Argentina)', 'Day (Argentina)'), Lg('Recibidos', 'Received'), Lg('Únicos', 'Unique'), Lg('Duplicados', 'Duplicates'), Lg('En ligas elegidas', 'In selected leagues'), Lg('Faltan en la web', 'Missing on site'), Lg('Estados al consultar', 'States when fetched'), Lg('Consultado', 'Fetched')],
      Object.entries(s.agenda || {}).map(([d, x]) => (x.error ? [dm(d), '—', '—', '—', '—', '—', esc(x.error), '—'] : [dm(d), nf(x.recibidos), nf(x.unicos), malo(x.duplicados), nf(x.elegidos), malo((x.faltan_en_web || []).length), '<span class="acx-env">' + esc(Object.entries(x.estados || {}).map(([k, n]) => `${nf(n)} ${E[k] || k}`).join(', ')) + '</span>', esc(hora(x.consultado))])));
    const v = A.vivoSalud ? A.vivoSalud() : null, d = A.monitorVivo && A.monitorVivo.demoras ? A.monitorVivo.demoras() : null, r = d && d.resumen;
    if (d && !d.leido && !vistaDatos.pidio) { vistaDatos.pidio = true; A.monitorVivo.leer(); setTimeout(() => { if (/^#admin-datos/.test(location.hash)) A.rerender(); }, 3500); }
    const seg = (x) => (x == null ? '—' : x < 90 ? nf(x) + ' s' : nf(x / 60) + ' min');
    const viv = tabla([Lg('Medición', 'Measure'), Lg('Valor', 'Value')], [
      [Lg('Partidos en juego guardados por el servidor', 'Live matches stored by server'), r && d.leido ? nf(r.n) : '—'],
      [Lg('Antigüedad del marcador: mediana / peor 10 %', 'Score age: median / worst 10%'), r && r.n ? `${seg(r.marcadorMed)} / ${seg(r.marcadorP90)}` : '—'],
      [Lg('Antigüedad de estadísticas: mediana / peor 10 %', 'Stats age: median / worst 10%'), r && r.n ? `${seg(r.statsMed)} / ${seg(r.statsP90)}` : '—'],
      [Lg('En juego sin estadísticas del proveedor', 'Live without provider stats'), r && r.n ? nf(r.sinStats) : '—'],
      [Lg('Lecturas de esta pantalla: correctas / fallidas / 429', 'Reads on this page: ok / failed / 429'), v ? `${nf(v.lecturas)} / ${nf(v.fallos)} / ${nf(v.n429)}` : '—']]);
    return card(`${Lg('En vivo, medido ahora', 'Live, measured now')} ${tipo(r && r.n ? 'real' : 'nd')}`, viv + nota(r && r.n ? Lg('Hora en que el servidor recibió cada dato, comparada con la hora actual.', 'Server receive time against current time.') : Lg('Se mide solo cuando hay partidos en juego.', 'Measured only with live matches.')), 'acx-ancho acx-todo')
      + card(`${Lg('Agenda frente a la API', 'Schedule vs API')} ${tipo('real')}`, ag + nota(Lg('Compara la respuesta por fecha del proveedor con lo que publica la web, por número de partido. El día va de 00:00 a 24:00 de Argentina.', 'Compares the provider response with the site by match id.')), 'acx-ancho acx-todo')
      + card(`${Lg('Salud de la API por día', 'API health per day')} ${tipo('real')}`, dias + nota(`${Lg('Consultas de los scripts de carga. La función en vivo corre en el servidor y no expone sus errores: esa parte sigue sin medición.', 'Loader requests only. The live function does not expose its errors.')} ${s.cuenta ? `${Lg('Uso total de la cuenta informado por el proveedor', 'Account usage per provider')}: ${nf(s.cuenta.usadas)} ${Lg('de', 'of')} ${nf(s.cuenta.limite)} (${esc(hora(s.cuenta.medido))}).` : ''}`), 'acx-ancho acx-todo');
  }

  /* ================= Datos y proveedores ================= */
  function vistaDatos() {
    cargar();
    const m = medir(), c = m.c, lh = LH();
    const NB = {calendario: Lg('Calendario y ligas', 'Calendar and leagues'), previa: Lg('Previas', 'Previews'), plantel: Lg('Planteles', 'Squads'), vivo: Lg('En vivo', 'Live'), resultados: Lg('Resultados y estadísticas', 'Results and stats'), terminados: Lg('Terminados', 'Finished'), historia: Lg('Historia (de noche)', 'History (night)')};
    const bolsas = c && c.bolsas ? tabla([Lg('Bolsa', 'Bucket'), Lg('Usadas', 'Used'), Lg('Tope', 'Cap'), '%'], Object.entries(c.bolsas).map(([k, [u, t]]) => [esc(NB[k] || k), nf(u), nf(t), t ? nf(100 * u / t) + ' %' : '—'])) : nota('—');
    const nomLiga = (k) => (lh && lh.ligas && (lh.ligas.find((l) => String(l.id) === String(k)) || {}).n) || (k === 'varias' ? Lg('Varias ligas a la vez', 'Several leagues') : Lg('Liga ', 'League ') + k);
    const totC = c && c.por_competicion ? Object.values(c.por_competicion).reduce((a, n) => a + (+n || 0), 0) : 0;
    const porComp = c && c.por_competicion && Object.keys(c.por_competicion).length ? tabla([Lg('Competición', 'Competition'), Lg('Consultas', 'Requests'), Lg('Parte del día', 'Share of day')], Object.entries(c.por_competicion).sort((a, b) => b[1] - a[1]).map(([k, n]) => [esc(nomLiga(k)), nf(n), `<span class="acx-mini"><i style="width:${(100 * n / (totC || 1)).toFixed(1)}%"></i></span> ${nf(100 * n / (totC || 1))} %`])) : nota(Lg('Sin consultas por competición hoy.', 'None today.'));
    const porEnd = c && c.por_endpoint && Object.keys(c.por_endpoint).length ? tabla(['Endpoint', Lg('Consultas', 'Requests')], Object.entries(c.por_endpoint).sort((a, b) => b[1] - a[1]).map(([k, n]) => [`<code>${esc(k)}</code>`, nf(n)])) : nota('—');
    const fr = (t, f) => [esc(t), f ? esc(hora(String(f).replace(' UTC', 'Z').replace(' ', 'T'))) : '—'];
    return `<div class="acx-pag">${cabeza(Lg('Datos y proveedores', 'Data and providers'), Lg('Consumo, frescura, errores y cobertura de los datos. El detalle completo de API-Football sigue en Analytics › Operación.', 'Usage, freshness, errors and coverage. Full API-Football detail stays in Analytics › Operations.'), badge())}
      <div class="acx-kpis">${kpi(Lg('Usadas hoy', 'Used today'), nf(m.usadas), `${Lg('tope propio', 'own cap')} ${nf(m.tope)} · ${Lg('plan', 'plan')} ${nf(m.plan)}`, c ? 'real' : 'nd')}${kpi(Lg('Estimado del día', 'Day estimate'), nf(c && c.estimado_dia), `${nf(c && c.partidos_seguidos)} ${Lg('partidos seguidos', 'matches followed')}`, c ? 'est' : 'nd')}${kpi(Lg('Le quedan a la cuenta', 'Account remaining'), nf(c && c.restantes_cuenta), Lg('según el proveedor', 'per provider'), c ? 'real' : 'nd')}${kpi(Lg('Errores', 'Errors'), m.errores == null ? '—' : nf(100 * m.errores, 1) + ' %', m.errores == null ? Lg('sin registro de consultas hoy', 'no request log today') : `${nf(m.sh.errores)} ${Lg('errores', 'errors')} · ${nf(m.sh.e429)} 429 · ${nf(m.sh.red)} ${Lg('fallos de red', 'network failures')}`, m.errores == null ? 'nd' : 'real')}</div>
      <div class="acx-lay">${card(Lg('Cuota de consultas', 'Request quota'), c ? `<div class="acx-cuota"><div class="acx-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(100 * (m.uso || 0))}" aria-label="${Lg('Uso del tope diario', 'Daily cap usage')}"><i style="width:${Math.min(100, 100 * (m.uso || 0)).toFixed(1)}%"></i></div><b>${nf(100 * (m.uso || 0), m.uso < 0.1 ? 1 : 0)} %</b></div><div class="acx-cuota-l"><span>${nf(m.usadas)} ${Lg('usadas', 'used')}</span><span>${nf(m.tope)} ${Lg('tope propio', 'own cap')}</span></div>${nota(Lg('Alertas internas al 70, 85 y 95 % del tope. El plan del proveedor da ' + nf(m.plan) + ' por día; el tope propio deja margen para la función en vivo.', 'Internal alerts at 70/85/95 %.'))}` : nota('—'))}
      ${card(`${Lg('Por hora (Argentina)', 'Per hour (Argentina)')} ${tipo(c ? 'real' : 'nd')}`, porHoraAR(c).some(Boolean) ? barrasHora(porHoraAR(c), Lg('Consultas por hora', 'Requests per hour')) : nota(Lg('Sin consultas hoy.', 'No requests today.')), 'acx-ancho')}
      ${bloqueSalud(m)}
      ${card(Lg('Por bolsa', 'By bucket'), bolsas)}${card(Lg('Por competición', 'By competition'), porComp, 'acx-ancho')}${card(Lg('Por endpoint', 'By endpoint'), porEnd)}
      ${card(Lg('Frescura de los datos', 'Data freshness'), tabla([Lg('Fuente', 'Source'), Lg('Última actualización', 'Last update')], [fr(Lg('Agenda de ligas (API-Football)', 'League agenda'), m.genLH), fr(Lg('Base de partidos y modelo', 'Match base and model'), m.genP), fr(Lg('Registro público de pronósticos', 'Public forecast ledger'), m.genRM)]))}
      ${card(Lg('Cobertura en vivo', 'Live coverage'), m.vivos ? `<p class="acx-big">${nf(100 * (m.cobertura || 0))} %</p>${nota(`${nf(m.vivos)} ${Lg('partidos en juego ahora', 'live now')}`)}` : nota(Lg('No hay partidos en juego ahora. Hoy hay', 'No live matches now. Today there are') + ` ${nf(m.hoy)} ${Lg('partidos en la agenda', 'scheduled')} (${nf(m.hoyFin)} ${Lg('terminados', 'finished')}).`))}
      </div></div>`;
  }

  /* ================= Registro público ================= */
  function vistaRegistro() {
    cargar();
    const m = medir(), e = D.rm && D.rm.evaluacion;
    return `<div class="acx-pag">${cabeza(Lg('Registro público', 'Public ledger'), Lg('Pronósticos sellados antes de cada partido, resultados y trazabilidad.', 'Forecasts sealed before kick-off, results and traceability.'), badge())}
      <div class="acx-kpis">${kpi(Lg('Pronósticos registrados', 'Logged forecasts'), nf(D.rm && D.rm.predicciones && D.rm.predicciones.length), Lg('versiones selladas', 'sealed versions'), D.rm ? 'real' : 'nd')}${kpi(Lg('Con resultado', 'With result'), nf(m.evaluables), Lg('partidos distintos', 'distinct matches'), D.rm ? 'real' : 'nd')}${kpi(Lg('Evaluados', 'Evaluated'), nf(m.evaluados), e ? `Brier ${nf(e.brier, 3)} · ${Lg('acierto', 'hit')} ${nf(100 * e.acierto)} %` : '', e ? 'real' : 'nd')}${kpi(Lg('Pendientes de evaluar', 'Pending evaluation'), nf(m.pendientesEval), Lg('se evalúan en la próxima corrida', 'next run'), D.rm ? 'real' : 'nd', m.pendientesEval ? 'warn' : '')}</div>
      ${e && e.muestra_chica ? `<p class="alerta warn">${Lg('Muestra chica: el intervalo de confianza del Brier va de', 'Small sample: Brier CI from')} ${nf(e.brier_ic95[0], 3)} ${Lg('a', 'to')} ${nf(e.brier_ic95[1], 3)}. ${Lg('El campeón declarado sigue siendo el combinado 40 % Poisson + 60 % Elo hasta validar otro.', 'The declared champion stays 40/60 until another is validated.')}</p>` : ''}
      ${e && e.ligas ? card(Lg('Por competición', 'By competition'), tabla([Lg('Liga', 'League'), 'n', 'Brier', 'Log loss', Lg('Acierto', 'Hit')], Object.entries(e.ligas).sort((a, b) => b[1].n - a[1].n).map(([k, x]) => [esc((S.CC && S.CC[k] && S.CC[k].n) || k), nf(x.n), nf(x.brier, 3), nf(x.logloss, 3), nf(100 * x.acierto) + ' %']))) : ''}
      <div class="acx-rap"><a href="#prueba">${IC.reg}<span><b>${Lg('Página pública "Así nos fue"', 'Public track record page')}</b><small>${Lg('Verificación con huella SHA-256 y raíz Merkle', 'SHA-256 and Merkle verification')}</small></span></a><a href="#admin-modelos">${IC.mod}<span><b>${Lg('Modelos y calibración', 'Models and calibration')}</b><small>${Lg('Campeón, retadores y validación', 'Champion and challengers')}</small></span></a></div></div>`;
  }

  /* ================= Usuarios y roles › matriz ================= */
  function vistaRoles() {
    cargar();
    const r = rolDe(), M = MATRIZ(), VT = VAL_T();
    const filas = M.map(([, t, ...v]) => [esc(t), ...v.map((x, i) => `<span class="acx-p ${x}">${esc(VT[x])}</span>`)]);
    const srv = D.perm ? `<p class="alerta ok">${Lg('Permisos leídos del servidor', 'Permissions read from server')}: <b>${esc(ROL_T()[D.perm.rol] || D.perm.rol || '—')}</b>${D.perm.divisiones ? ' · ' + Lg('divisiones', 'divisions') + ': ' + esc((D.perm.divisiones || []).join(', ')) : ''}</p>` : real() ? `<p class="alerta info">${D.permErr === 'sin_sql' ? Lg('Los roles Editor y Soporte y el permiso por división se activan al correr el SQL 017 (docs/supabase/017_roles_equipo.sql). Hasta entonces valen los roles de antes: admin, moderador y analista_interno.', 'Run SQL 017 to enable Editor, Support and per-division permissions.') : Lg('Cargando permisos…', 'Loading…')}</p>` : `<p class="alerta info">${Lg('Demostración: con el servidor, cada persona ve solo lo que su rol permite y el servidor lo vuelve a comprobar en cada pedido.', 'Demo: with the server each person only sees what their role allows, re-checked server-side.')}</p>`;
    return `<div class="acx-pag">${cabeza(Lg('Roles del equipo', 'Team roles'), Lg('Qué puede hacer cada rol. Lo comprueba el servidor (RLS y funciones), no la pantalla.', 'What each role can do, enforced by the server.'), badge())}${srv}
      ${card(Lg('Matriz de permisos', 'Permission matrix'), tabla([Lg('Permiso', 'Permission'), 'Admin', Lg('Editor', 'Editor'), Lg('Analista', 'Analyst'), Lg('Soporte', 'Support')], filas) + nota(Lg('Tu rol', 'Your role') + ': <b>' + esc(r ? ROL_T()[r] || r : '—') + '</b>. ' + Lg('Cada cambio de rol o de estado pide un motivo y una confirmación, y queda sellado en la auditoría.', 'Each role or status change needs a reason and confirmation and is sealed in the audit log.')), 'acx-ancho')}
      ${card(Lg('Acceso por división', 'Access by division'), `<p>${Lg('Un colaborador solo entra a la división que se le asigne (Analytics, Tactical, Creator o todas). El administrador puede entrar a todas.', 'A collaborator only enters assigned divisions. Admins enter all.')}</p>${nota(Lg('Se guarda en la tabla rol_division (SQL 017) y lo verifica la función puede_division() en el servidor.', 'Stored in rol_division (SQL 017), checked by puede_division().'))}`)}
      <div class="acx-rap"><a href="#admin-usuarios">${IC.us}<span><b>${Lg('Cuentas', 'Accounts')}</b><small>${Lg('Asignar roles y estados (con motivo)', 'Assign roles and status (with reason)')}</small></span></a><a href="#admin-auditoria">${IC.aud}<span><b>${Lg('Auditoría', 'Audit')}</b><small>${Lg('Historial de cambios', 'Change history')}</small></span></a></div></div>`;
  }

  /* ================= Seguridad ================= */
  function vistaSeguridad() {
    cargar();
    const s = D.seg;
    const cuerpo = s ? `<div class="acx-kpis">${kpi(Lg('IP bloqueadas', 'Blocked IPs'), nf(s.bloqueadas != null ? s.bloqueadas : (s.ips_bloqueadas || []).length), Lg('ahora', 'now'), 'real')}${kpi(Lg('Excesos (7 días)', 'Excess (7 days)'), nf(s.excesos != null ? s.excesos : s.excesos_7), Lg('pedidos por encima del límite', 'over limit'), 'real')}${kpi(Lg('Señales de robot', 'Bot signals'), nf(s.senales != null ? s.senales : s.senales_7), Lg('reportadas por guardia.js', 'from guardia.js'), 'real')}${kpi(Lg('Incidentes abiertos', 'Open incidents'), nf(D.inc && D.inc.length), '', D.inc ? 'real' : 'nd')}</div>${nota(Lg('Para desbloquear una IP, usá la sección Seguridad dentro de Usuarios (pide confirmación y queda registrado).', 'To unblock an IP use Users › Security.'))}`
      : `<p class="alerta info">${D.segErr === 'sin_sql' ? Lg('El control de accesos y bloqueos se activa al correr el SQL 013 (seguridad de la base) en Supabase.', 'Access control needs SQL 013 on Supabase.') : D.segErr === 'sin_permiso' ? Lg('Tu rol no puede ver la seguridad. Soporte puede escalar un caso a un administrador.', 'Your role cannot see security.') : !real() ? Lg('Demostración: la seguridad se lee del servidor (admin_seguridad).', 'Demo: security is read from the server.') : Lg('Cargando…', 'Loading…')}</p>`;
    const inc = D.inc && D.inc.length ? tabla([Lg('Tipo', 'Type'), Lg('Estado', 'Status'), Lg('Fecha', 'Date')], D.inc.slice(0, 20).map((x) => [esc(x.tipo), esc(x.estado), esc(hora(x.creado))])) : nota(D.inc ? Lg('Sin incidentes abiertos.', 'No open incidents.') : '—');
    return `<div class="acx-pag">${cabeza(Lg('Seguridad', 'Security'), Lg('Incidencias, accesos y bloqueos.', 'Incidents, access and blocks.'), badge())}${cuerpo}
      <div class="acx-lay">${card(Lg('Incidencias y reclamos', 'Incidents and claims'), inc)}${card(Lg('Lista de control', 'Checklist'), `<ul class="acx-chk"><li>${Lg('Claves privilegiadas (service_role) fuera del navegador', 'Privileged keys kept off the browser')}: <b>${Lg('sí, solo en funciones del servidor', 'yes, server functions only')}</b></li><li>${Lg('Tablas con RLS', 'Tables with RLS')}: <b>${Lg('sí (SQL 001 a 017)', 'yes')}</b></li><li>${Lg('Doble factor del administrador', 'Admin 2FA')}: <b>${Lg('pendiente de activar en Supabase', 'pending in Supabase')}</b></li><li>${Lg('Límite por IP y bloqueo de robots', 'Per-IP limit and bot blocking')}: <b>${D.segErr === 'sin_sql' ? Lg('pendiente (SQL 013)', 'pending (SQL 013)') : s ? Lg('activo', 'active') : '—'}</b></li></ul>`)}</div></div>`;
  }

  /* ================= Contenido y textos (P2) ================= */
  function vistaContenido() {
    const r = rolDe();
    const paso = (n, t, s, quien) => `<li><span class="acx-n">${n}</span><span><b>${t}</b><small>${s}</small><em>${quien}</em></span></li>`;
    return `<div class="acx-pag">${cabeza(Lg('Contenido y textos', 'Content and copy'), Lg('Edición y publicación con revisión y autorización.', 'Editing and publishing with review and approval.'), badge())}
      <p class="alerta info">${Lg('Etapa P2: el editor de textos todavía no publica nada. Hoy los textos se cambian en el código con un PR que FAVIO aprueba. Así se va a ordenar cuando se active:', 'Stage P2: the editor does not publish yet. Today copy changes go through a PR approved by FAVIO.')}</p>
      ${card(Lg('Flujo de publicación', 'Publishing flow'), `<ol class="acx-flujo">${paso(1, Lg('Proponer', 'Propose'), Lg('Cualquier rol del equipo escribe el cambio en borrador.', 'Any team role drafts the change.'), Lg('Editor · Analista', 'Editor · Analyst'))}${paso(2, Lg('Revisar', 'Review'), Lg('Otra persona revisa ortografía, datos y fuentes.', 'Someone else checks spelling, data and sources.'), Lg('Editor', 'Editor'))}${paso(3, Lg('Autorizar', 'Authorise'), Lg('El administrador aprueba y se publica. Queda en la auditoría con fecha y autor.', 'Admin approves and it goes live, logged.'), 'Admin')}</ol>`, 'acx-ancho')}
      ${card(Lg('Qué entra en esta área', 'What this area covers'), `<ul class="acx-chk"><li>${Lg('Textos de portada y de cada división', 'Home and division copy')}</li><li>${Lg('Avisos legales y de juego responsable', 'Legal and responsible gaming notices')}</li><li>${Lg('Destacados del analista (ya existe en #admin-analytics, SQL 003)', 'Analyst highlights (exists, SQL 003)')}</li><li>${Lg('Traducciones (inglés y alemán, ocultos hasta completar)', 'Translations (EN/DE hidden until complete)')}</li></ul>${nota(Lg('Tu rol', 'Your role') + ': ' + esc(r ? ROL_T()[r] || r : '—'))}`)}</div>`;
  }

  /* ================= Configuración ================= */
  function vistaConfig() {
    const m = medir(), c = m.c, cfg = window.AD_CUENTAS_CONFIG || window.ADX_CUENTAS || {};
    const fila = (t, v, est) => [esc(t), v, `<span class="acx-p ${est}">${est === 'si' ? Lg('Activo', 'On') : est === 'no' ? Lg('Apagado', 'Off') : Lg('Pendiente', 'Pending')}</span>`];
    return `<div class="acx-pag">${cabeza(Lg('Configuración', 'Settings'), Lg('Parámetros e integraciones. Solo lectura: los cambios se hacen con un PR o en el panel del proveedor y quedan registrados.', 'Read-only parameters and integrations.'), badge())}
      ${card(Lg('Integraciones', 'Integrations'), tabla([Lg('Integración', 'Integration'), Lg('Detalle', 'Detail'), Lg('Estado', 'Status')], [
        fila('Supabase (cuentas y RLS)', real() ? Lg('conectado', 'connected') : Lg('sin servidor en esta vista', 'no server in this view'), real() ? 'si' : 'pend'),
        fila('API-Football Pro', c ? `${nf(c.usadas)} / ${nf(c.tope)} ${Lg('hoy', 'today')}` : '—', c ? 'si' : 'pend'),
        fila('The Odds API', Lg('plan gratis, tarea diaria', 'free plan, daily job'), 'si'),
        fila(Lg('Cobros y suscripciones', 'Billing and subscriptions'), Lg('apagados durante el prototipo (SQL 016 en borrador)', 'off during prototype'), 'no'),
        fila('Cloudflare Turnstile (CAPTCHA)', Lg('apagado hasta cargar la clave', 'off until key is set'), 'pend')]), 'acx-ancho')}
      ${card(Lg('Parámetros', 'Parameters'), tabla([Lg('Parámetro', 'Parameter'), Lg('Valor', 'Value')], [[Lg('Modelo campeón 1X2', '1X2 champion model'), Lg('v2: Dixon-Coles + Elo, calibrado. Respaldo: 40 % Poisson + 60 % Elo', 'v2: Dixon-Coles + Elo, calibrated. Fallback: 40 % Poisson + 60 % Elo')], [Lg('Tope propio de API-Football por día', 'Own API-Football daily cap'), c ? nf(c.tope) : '—'], [Lg('Plan del proveedor por día', 'Provider daily plan'), c ? nf(c.plan_dia) : '—'], [Lg('Tema', 'Theme'), Lg('Negro (toda la plataforma)', 'Black (whole platform)')], [Lg('Idioma público', 'Public language'), Lg('Español (inglés y alemán en prueba)', 'Spanish (EN/DE in test)')], [Lg('Plataforma', 'Platform'), Lg('Prototipo gratuito, sin cobros', 'Free prototype, no billing')]]))}</div>`;
  }

  /* ================= Auditoría ================= */
  function vistaAuditoria() {
    cargar();
    const q = String(U.acxAudQ || '').toLowerCase(), L = (D.aud || []).filter((a) => !q || JSON.stringify(a).toLowerCase().includes(q));
    const cuerpo = D.aud ? (L.length ? tabla([Lg('Fecha', 'Date'), Lg('Acción', 'Action'), Lg('Objetivo', 'Target'), Lg('Quién', 'Who'), Lg('Motivo', 'Reason')], L.map((a) => [esc(hora(a.fecha)), esc(a.accion), esc(a.objetivo || ''), esc(a.actor || ''), esc(a.motivo || '')])) : nota(Lg('Sin cambios que coincidan.', 'No matching changes.')))
      : `<p class="alerta info">${D.audErr === 'sin_sql' ? Lg('La auditoría se activa con el SQL 004 en Supabase.', 'Audit needs SQL 004.') : D.audErr === 'sin_permiso' ? Lg('Solo un administrador ve la auditoría.', 'Only admins see the audit log.') : !real() ? Lg('Demostración: la auditoría se lee del servidor. Cada cambio queda encadenado con SHA-256 y no se puede borrar.', 'Demo: audit is read from the server, SHA-256 chained, append-only.') : Lg('Cargando…', 'Loading…')}</p>`;
    return `<div class="acx-pag">${cabeza(Lg('Auditoría', 'Audit'), Lg('Quién realizó cada cambio y cuándo. Solo se agrega: nada se edita ni se borra.', 'Who changed what and when. Append-only.'), badge())}
      ${D.aud ? `<label class="acx-bus"><span class="vh">${Lg('Buscar en la auditoría', 'Search audit')}</span><input type="search" data-acxaud="1" value="${esc(U.acxAudQ || '')}" placeholder="${Lg('Buscar acción, FAN # o motivo…', 'Search action, FAN # or reason…')}"></label>` : ''}${card(Lg('Últimos cambios', 'Latest changes'), cuerpo, 'acx-ancho')}</div>`;
  }

  /* ================= enrutado ================= */
  const prev = V.admin;
  V.admin = (arg) => {
    const a = String(arg || '').split('/')[0];
    const nuevo = {centro: vistaCentro, datos: vistaDatos, registro: vistaRegistro, roles: vistaRoles, seguridad: vistaSeguridad, contenido: vistaContenido, config: vistaConfig, auditoria: vistaAuditoria}[a];
    if (!nuevo) return typeof prev === 'function' ? prev(arg) : '';
    if (real()) { const s = sesReal(); if (!s || !s.rol) return typeof prev === 'function' ? prev(arg) : ''; } /* el aviso "Sección no disponible" de cuentas-v2.js */
    const k = a === 'roles' ? 'usuarios' : a;
    return puedeVer(k) ? nuevo(arg) : sinAcceso(k);
  };

  /* 30-dic (FAVIO: "aparece y desaparece"): app.js no dibuja ninguna pantalla #admin* hasta que bloqueo() devuelva null.
     Antes se veía un instante la consola de demostración mientras cargaban los módulos o se comprobaba la sesión. */
  const LOCAL = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
  const cajaAcc = (t, p, btns) => `<div class="acx-verif" data-acx-verif="1"><div class="cv2-centro"><h1>${t}</h1><p class="cv2-sub">${p}</p><div class="fila-btn">${btns}</div></div></div>`;
  A.accesoAdmin = {
    bloqueo() {
      const arg = (location.hash.slice(1).split(/-(.+)/)[1]) || '';
      if (document.readyState === 'loading' || !CU() || !CU().estado) return `<div class="acx-verif" data-acx-verif="1" role="status"><p>${Lg('Verificando tu acceso…', 'Checking your access…')}</p></div>`;
      const e = CU().estado();
      if (e === 'probando' || (e === 'listo' && CU().sesion() && !CU().sesion().fan_id && !CU().sesion().rol && CU().sesionCargando && CU().sesionCargando())) return `<div class="acx-verif" data-acx-verif="1" role="status"><p>${Lg('Verificando tu acceso…', 'Checking your access…')}</p></div>`;
      if (e === 'sin_config') return null;                                  /* copia sin servidor configurado: demostración */
      if (e === 'sin_servidor') return LOCAL ? null : cajaAcc(Lg('No pudimos comprobar tu acceso', 'We could not check your access'), Lg('El servidor de cuentas no respondió. Revisá la conexión y probá de nuevo.', 'The account server did not answer.'), `<button class="btn pri" type="button" onclick="location.reload()">${Lg('Probar de nuevo', 'Try again')}</button>`);
      if (arg === 'reclamar') return null;                                  /* página sin enlaces para reclamar la administración inicial */
      const s = sesReal();
      if (s && s.rol) return null;
      return cajaAcc(Lg('Sección no disponible', 'Section not available'), s ? Lg('Tu cuenta no tiene permiso de administrador.', 'Your account has no admin role.') : Lg('Para entrar al panel de administración, ingresá con tu cuenta de administrador.', 'Log in with your admin account.'),
        s ? `<a class="btn pri" href="#cuenta">${Lg('Ir a Mi cuenta', 'Go to my account')}</a>` : `<a class="btn pri" href="#cuenta-admin">${Lg('Ingresar como administrador', 'Log in as admin')}</a><a class="btn" href="#cuenta">${Lg('Ingresar como usuario', 'Log in as user')}</a>`);
    }
  };
  document.addEventListener('readystatechange', () => { if (/^#admin/.test(location.hash) && A.rerender) A.rerender(); });

  /* menú único en todas las pantallas #admin* (las viejas también), sin tocar su contenido */
  const d0 = A.despues;
  A.despues = (v) => {
    if (typeof d0 === 'function') d0(v);
    try {
      document.body.classList.toggle('con-acx', v === 'admin');
      if (v !== 'admin') return;
      const app = document.getElementById('app'); if (!app || app.querySelector(':scope > .acx') || app.querySelector('[data-acx-verif]')) return;
      if (real() && !(sesReal() && sesReal().rol)) return;   /* público o sin rol: no se arma el menú */
      const arg = (location.hash.slice(1).split(/-(.+)/)[1]) || '';
      const act = areaDe(arg);
      const caja = document.createElement('div'); caja.className = 'acx';
      caja.innerHTML = menu(act, arg) + '<div class="acx-main"></div>';
      const main = caja.querySelector('.acx-main');
      while (app.firstChild) main.appendChild(app.firstChild);
      app.appendChild(caja);
      const cur = caja.querySelector('.acx-areas [aria-current="page"]'); if (cur && innerWidth < 1100) { const box = cur.closest('.acx-grupos'); if (box) box.scrollLeft = cur.offsetLeft - 12; }
    } catch (e) { /* nunca rompe la consola */ }
  };

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-acxej],[data-acxrec]'); if (!t) return;
    if (t.dataset.acxej != null) { U.acxEj = t.dataset.acxej === '1'; A.rerender(); }
    else if (t.dataset.acxrec) cargar(true);
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target; if (!t.dataset || !t.dataset.acxaud) return;
    U.acxAudQ = t.value; clearTimeout(U._acxT);
    U._acxT = setTimeout(() => { A.rerender(); const i = document.querySelector('[data-acxaud]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
  });
  /* al entrar a la administración se va directo al resumen nuevo (#admin sigue siendo la pestaña Central) */
  window.ADX = Object.assign(window.ADX, {adminCentro: {AREAS, MATRIZ, medir, rolDe, puedeVer, sinAcceso, piezas: {kpi, card, nota, tabla, cabeza}}});
  if (/^#admin/.test(location.hash)) setTimeout(() => A.rerender(), 0);
})();
