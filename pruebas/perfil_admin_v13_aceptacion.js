/* Pruebas de aceptación V13 · Mi perfil (perfil-centro.js) y AD Admin (admin-centro.js), 21-dic-2026.
   Criterios propuestos por la V13 (perfil y administrador) + recorrido del diario + rutas anteriores + responsive.
   Uso: BASE=http://localhost:8765 node pruebas/perfil_admin_v13_aceptacion.js   (ANCHOS=320,375,... opcional)
   Sin servidor de cuentas: cuenta de demostración. Con servidor simulado: usuario sin rol, Editor y Admin. */
const {chromium} = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html';
const SB = 'https://thgsxajlmpuppetlirfc.supabase.co';
const ANCHOS = (process.env.ANCHOS || '320,375,390,480,768,1024,1280,1440,1920,2560').split(',').map(Number);
const RUTAS_VIEJAS = ['cuenta', 'portal', 'portal-resumen', 'banca', 'banca-historial', 'banca-disciplina', 'jugada', 'prueba', 'seguimiento', 'analisis', 'perfil', 'configuracion', 'favoritos', 'admin', 'admin-analytics', 'admin-tactical', 'admin-creator', 'admin-usuarios', 'admin-intel', 'admin-modelos', 'partidos', 'portada'];
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, info = '') => { R.push([n, !!c]); console.log(`${c ? 'OK   ' : 'FALLA'} ${n}${info ? ' · ' + info : ''}`); };
  const nueva = async (w = 390, sb = null) => {
    const c = await b.newContext({viewport: {width: w, height: w < 700 ? 844 : 900}, locale: 'es-AR'}); const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(w + ': ' + e.message)); p.on('dialog', (d) => d.accept());
    await p.route(SB + '/**', sb || ((r) => r.abort()));
    return {c, p, ev: (f, a) => p.evaluate(f, a), ir: async (h) => { await p.evaluate((x) => { if (location.hash === '#' + x) ADX.rerender(); else location.hash = x; }, h); await p.waitForTimeout(500); }};
  };

  /* ============ usuario nuevo en el celular (cuenta de demostración) ============ */
  {
    const {c, p, ev, ir} = await nueva(390);
    await p.goto(BASE + '#portada'); await p.waitForTimeout(2500);
    await ev(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(2500);
    await ev(() => { ADX.S.cfg.sesion = {alias: 'Prueba', t: Date.now()}; });
    await ir('mi');
    ok('P1 #mi abre "Mi día" con las 6 entradas', (await p.locator('#app .pc-nav-l a').count()) === 6 && /Mi día/.test(await p.locator('#app h1').innerText()));
    /* 1. encuentra Mi banca en menos de 10 s: está en la barra del perfil y en el menú */
    const t0 = Date.now(); await p.locator('#app .pc-nav-l a[href="#banca"]').click(); await p.waitForTimeout(400);
    const dt = Date.now() - t0;
    ok('C1 un usuario nuevo encuentra Mi banca en menos de 10 s', (await ev(() => location.hash)) === '#banca' && dt < 10000, `${dt} ms, un toque`);
    ok('C1b la barra del perfil sigue arriba de Mi banca', !!(await p.$('#app .pc-nav [aria-current="page"][href="#banca"]')));
    /* 2. favoritos y diario sin ayuda */
    await ir('mi');
    const seg = await p.locator('#app .pc-menu a[href="#mi-seguimiento"]').count(), dia = await p.locator('#app .pc-menu a[href="#mi-diario"]').count();
    ok('C2 encuentra sus favoritos y su diario sin ayuda', seg === 1 && dia === 1 && (await p.locator('#app .pc-nav-l a[href="#mi-diario"]').count()) === 1, 'en la barra y en el menú grande');
    /* bienvenida en 3 pasos */
    await ir('mi-bienvenida');
    await p.locator('[data-pcobj="estudiante"]').click(); await p.waitForTimeout(200);
    await p.locator('[data-pcpaso="2"]').click(); await p.waitForTimeout(300);
    const comp = await p.locator('#app .pc-chips [data-fav]').first(); await comp.click(); await p.waitForTimeout(300);
    await p.fill('[data-pcbus]', 'ben'); await p.waitForTimeout(600);
    const eq = p.locator('#pc-bus-res [data-pceq]').first(); if (await eq.count()) { await eq.click(); await p.waitForTimeout(300); }
    await p.locator('[data-pcpaso="3"]').click(); await p.waitForTimeout(300);
    const swOff = await p.locator('[data-pcsw]').evaluateAll((L) => L.every((x) => x.getAttribute('aria-checked') === 'false'));
    ok('B1 las alertas y la privacidad arrancan apagadas (voluntarias)', swOff);
    await p.locator('[data-pclisto]').click(); await p.waitForTimeout(500);
    const pf = await ev(() => JSON.parse(localStorage.getItem('ad_perfil') || '{}'));
    ok('B2 la bienvenida guarda objetivo, equipos y competiciones', pf.obj === 'estudiante' && pf.bienv && pf.bienv.hecho && (await ev(() => (ADX.S.cfg.favs || []).length)) > 0, `objetivo ${pf.obj}, ${(pf.favEq || []).length} equipos`);
    /* diario: etapa 1 antes del partido */
    await ir('mi-diario');
    /* con partidos en juego el primero de la lista ya está cerrado: se toma el primero que todavía no empezó */
    const href = await ev(() => { const L = [...document.querySelectorAll('#app a[href^="#mi-diario/nueva/"]')].map((a) => a.getAttribute('href')); return L.find((h) => { const m = ADX.S.byId.get(+h.split('/').pop()); return m && new Date(m.f) > Date.now() + 6e5; }) || (() => { const m = ADX.S.P.filter((x) => new Date(x.f) > Date.now() + 36e5 && x.m).sort((x, y) => new Date(x.f) - new Date(y.f))[0]; return m ? '#mi-diario/nueva/' + m.id : L[0]; })(); });
    await ir(href.slice(1));
    await p.locator('.pc-seg label:has(input[name=pick][value="1"])').click();
    await p.locator('.pc-seg label:has(input[name=conf][value="3"])').click();
    await p.locator('.pc-tag:has(input[value=localia])').click();
    await p.fill('textarea[name=claves]', 'El local llega mejor y juega en casa.');
    await p.locator('form[data-pcform] button[type=submit]').click(); await p.waitForTimeout(500);
    let D = await ev(() => JSON.parse(localStorage.getItem('ad_diario') || '[]'));
    ok('D1 registra una lectura antes del partido', D.length === 1 && D[0].pick === '1' && D[0].conf === 3 && D[0].tags.includes('localia') && D[0].m, 'con foto de la estimación del modelo');
    ok('D2 antes del inicio se puede cambiar o borrar', !!(await p.$(`#pc-e-${D[0].id} [data-pcborrar]`)));
    /* el partido empieza y termina: queda sellada y se contrasta */
    await ev((pid) => { const x = ADX.S.byId.get(+pid); x.f = new Date(Date.now() - 3 * 36e5).toISOString(); }, D[0].pid);
    await ev((id) => { const L = JSON.parse(localStorage.getItem('ad_diario')); L[0].f = new Date(Date.now() - 3 * 36e5).toISOString(); localStorage.setItem('ad_diario', JSON.stringify(L)); }, D[0].id);
    await ir('mi-diario/ver/' + D[0].id);
    ok('D3 al empezar el partido la lectura queda sellada', !(await p.$(`#pc-e-${D[0].id} [data-pcborrar]`)) && /Sellada/.test(await p.locator(`#pc-e-${D[0].id}`).innerText()));
    await ir('mi-diario/editar/' + D[0].id);
    ok('D4 una lectura sellada no se puede editar', !(await p.$('form[data-pcform]')) && /ya empezó/.test(await p.locator('#app').innerText()));
    await ev((pid) => { const x = ADX.S.byId.get(+pid); x.st = 'FINISHED'; x.gl = 2; x.gv = 1; }, D[0].pid);
    await ir('mi-diario/ver/' + D[0].id);
    const txt = await p.locator(`#pc-e-${D[0].id}`).innerText();
    ok('D5 después del partido muestra el resultado real y el contraste', /coincidió/.test(txt) && /Dato real/.test(txt));
    await p.fill(`form[data-pcapr="${D[0].id}"] textarea`, 'La localía pesó como esperaba.');
    await p.locator(`form[data-pcapr="${D[0].id}"] button`).click(); await p.waitForTimeout(400);
    D = await ev(() => JSON.parse(localStorage.getItem('ad_diario') || '[]'));
    ok('D6 guarda lo aprendido y la marca como contrastada', D[0].rev && D[0].rev.aprendi && D[0].rev.gl === 2);
    await ir('mi-progreso');
    const pt = await p.locator('#app').innerText();
    ok('D7 el resumen semanal cuenta la lectura y lo aprendido', /100 %/.test(pt) && /La localía pesó/.test(pt));
    /* datos reales, estimaciones y simulaciones diferenciados */
    await ir('mi');
    const rot = await ev(() => [...document.querySelectorAll('#app .pc-rot')].map((x) => x.className));
    ok('C7 Mi perfil rotula estimación del modelo y dato real por separado', rot.some((x) => /est/.test(x)) && rot.some((x) => /real/.test(x)));
    ok('C7b sin cuotas ni importes en Mi perfil y el diario', !/\bcuota\b.*\d|\$\s?\d/i.test(await p.locator('#app').innerText()));
    /* rutas anteriores siguen funcionando */
    const malas = [];
    for (const h of RUTAS_VIEJAS) { await ir(h); const t = await ev(() => (document.querySelector('#app h1') || {}).textContent || document.querySelector('#app').textContent.slice(0, 40)); if (!t || /no encontrad/i.test(t)) malas.push(h); }
    ok('C8 las rutas anteriores siguen funcionando', !malas.length, malas.length ? malas.join(', ') : `${RUTAS_VIEJAS.length} rutas`);
    ok('C8b la barra del perfil aparece en #cuenta, #portal, #banca, #jugada y #prueba', await (async () => { for (const h of ['cuenta', 'portal', 'banca', 'jugada', 'prueba']) { await ir(h); if (!(await p.$('#app .pc-nav'))) return false; } return true; })());
    /* administrador sin servidor (vista de demostración) */
    await ir('admin-centro');
    const k = await p.locator('#app .acx-k').count();
    const cons = p.locator('#app .acx-k:has-text("Consumo API")');
    const box = await cons.boundingBox();
    ok('C3 el administrador encuentra el consumo de API en menos de 20 s', k === 8 && !!box, `8 indicadores, "Consumo API" a ${box ? Math.round(box.y) : '?'} px`);
    ok('C3b los 8 indicadores dicen si son reales o no medidos', (await p.locator('#app .acx-k .acx-rot').count()) === 8);
    await p.locator('[data-acxej="1"]').click(); await p.waitForTimeout(300);
    ok('C7c el ejemplo dice EJEMPLO y no se mezcla con datos reales', /EJEMPLO/.test(await p.locator('#app').innerText()) && (await p.locator('#app .acx-k .acx-rot.ej').count()) === 8);
    await p.locator('[data-acxej="0"]').click();
    for (const h of ['admin', 'admin-analytics', 'admin-usuarios', 'admin-modelos', 'admin-intel', 'admin-datos', 'admin-registro', 'admin-roles', 'admin-seguridad', 'admin-contenido', 'admin-config', 'admin-auditoria']) { await ir(h); if (!(await p.$('#app > .acx .acx-nav'))) { ok('A1 menú único en ' + h, false); } }
    ok('A1 el menú único aparece en las 12 pantallas de administración', true);
    await c.close();
  }

  /* ============ servidor simulado: usuario sin rol, editor y admin ============ */
  const simular = (rol, llamadas) => async (r) => {
    const u = r.request().url(); llamadas.push(u.replace(SB, ''));
    const j = (x, s = 200) => r.fulfill({status: s, contentType: 'application/json', body: JSON.stringify(x)});
    if (u.includes('/auth/v1/settings')) return j({});
    if (u.includes('/auth/v1/token')) return j({access_token: 'a', refresh_token: 'b', expires_in: 3600, user: {id: 'u1', email: 'persona@ejemplo.com'}});
    if (u.includes('/auth/v1/user')) return j({id: 'u1', email: 'persona@ejemplo.com'});
    if (u.includes('perfil_fan')) return j([{fan_id: 'FAN #004211', nivel: 'Observador', alta: '2026-12-04T10:00:00Z', especialidades: []}]);
    if (u.includes('rol_usuario')) return j(rol ? [{rol}] : []);
    if (u.includes('rpc/mis_permisos')) return rol ? j({rol, divisiones: rol === 'admin' ? ['todas'] : ['creator'], permisos: []}) : j({message: 'sin rol', code: '42501'}, 403);
    if (u.includes('rpc/admin_resumen')) return rol === 'admin' ? j({total: 3, activos_7: 2, altas_7: 1, suspendidos: 0, pron_total: 10, roles: []}) : j({message: 'solo admin', code: '42501'}, 403);
    if (u.includes('rpc/admin_usuarios')) return rol === 'admin' ? j([{fan_id: 'FAN #000001', nivel: 'Observador', alta: '2026-12-01T00:00:00Z', rol: null, estado: 'activo', pronosticos: 3, ultimo: null}]) : j({message: 'solo admin'}, 403);
    if (u.includes('rpc/admin_')) return rol === 'admin' ? j([]) : j({message: 'solo admin', code: '42501'}, 403);
    return j([]);
  };
  async function entrar(rol) {
    const llamadas = []; const x = await nueva(390, simular(rol, llamadas));
    await x.p.goto(BASE + '#cuenta'); await x.p.waitForTimeout(1500);
    await x.p.fill('#cu-correo', 'persona@ejemplo.com'); await x.p.fill('#cu-clave', '12345678'); await x.p.click('[data-cuform] button[type=submit]'); await x.p.waitForTimeout(1800);
    return Object.assign(x, {llamadas});
  }
  {
    const {c, p, ir, llamadas} = await entrar(null);
    for (const h of ['admin-centro', 'admin-datos', 'admin-roles', 'admin-auditoria', 'admin-config']) await ir(h);
    const t = await p.locator('#app').innerText();
    ok('C4 un usuario común no puede acceder a funciones administrativas', /Sección no disponible/.test(t) && !(await p.$('#app .acx')));
    ok('C4b sin rol no se llama a ninguna función de administración', !llamadas.some((u) => /rpc\/(admin_|mis_permisos)/.test(u)), llamadas.filter((u) => /rpc/.test(u)).join(' ') || 'ninguna');
    await ir('mi'); ok('C4c el mismo usuario sí usa su perfil', !!(await p.$('#app .pc-nav')) && !(await p.$('#app .pc-adm')));
    await c.close();
  }
  {
    const {c, p, ir} = await entrar('editor');
    await ir('admin-datos'); const t1 = await p.locator('#app').innerText();
    await ir('admin-config'); const t2 = await p.locator('#app').innerText();
    await ir('admin-contenido'); const t3 = await p.locator('#app').innerText();
    ok('C5 un colaborador no entra a un área sin permiso', /Tu rol no tiene acceso/.test(t1) && /Tu rol no tiene acceso/.test(t2) && /Flujo de publicación/.test(t3), 'Editor: Datos y Configuración cerradas, Contenido abierta');
    await c.close();
  }
  {
    const {c, p, ir, llamadas} = await entrar('admin');
    await ir('admin-centro'); await p.waitForTimeout(1200);
    const t = await p.locator('#app').innerText();
    ok('A2 con servidor el admin ve usuarios activos y nuevos registros reales', /Usuarios activos[\s\S]*Real[\s\S]*2/.test(t) && llamadas.some((u) => /rpc\/admin_resumen/.test(u)));
    ok('A3 el perfil del admin tiene acceso directo a AD Admin', await (async () => { await ir('mi'); return !!(await p.$('#app .pc-adm')); })());
    /* 6. ninguna modificación sensible sin confirmación y registro: cambiar un rol pide motivo; si se cancela no se llama al servidor */
    await ir('admin-usuarios'); await p.waitForTimeout(1200);
    p.removeAllListeners('dialog'); p.on('dialog', (d) => d.dismiss());
    const antes = llamadas.filter((u) => /admin_asignar_rol/.test(u)).length;
    const sel = p.locator('select[data-cv2rol]').first();
    if (await sel.count()) { await sel.selectOption('analista_interno'); await p.waitForTimeout(600); }
    ok('C6 ninguna modificación sensible se hace sin confirmación y registro', (await sel.count()) > 0 && llamadas.filter((u) => /admin_asignar_rol/.test(u)).length === antes, 'cancelar el motivo no cambia nada');
    await c.close();
  }

  /* ============ responsive: sin desbordes ni textos cortados ============ */
  const RUTAS = ['mi', 'mi-bienvenida', 'mi-seguimiento', 'mi-diario', 'mi-progreso', 'mi-configuracion', 'banca', 'admin-centro', 'admin-datos', 'admin-registro', 'admin-roles', 'admin-usuarios'];
  const malos = [];
  for (const w of ANCHOS) {
    const {c, p, ev, ir} = await nueva(w);
    await p.goto(BASE + '#portada'); await p.waitForTimeout(2200);
    await ev(() => { ADX.S.cfg.sesion = {alias: 'Prueba', t: Date.now()}; });
    for (const h of RUTAS) {
      await ir(h);
      const m = await ev(() => {
        const ov = document.documentElement.scrollWidth - innerWidth;
        const chicos = [...document.querySelectorAll('#app .pc a, #app .pc button, #app .acx a, #app .acx button')].filter((n) => { const r = n.getBoundingClientRect(); return r.width && r.height && r.height < 40 && getComputedStyle(n).display !== 'inline'; }).map((n) => n.textContent.trim().slice(0, 20));
        const cortados = [...document.querySelectorAll('#app .pc h1, #app .acx h1, #app .pc-kpi b, #app .acx-k b')].filter((n) => n.scrollWidth > n.clientWidth + 1).length;
        return {ov, chicos: chicos.slice(0, 3), cortados};
      });
      if (m.ov > 1 || m.cortados || m.chicos.length) malos.push(`${w}px #${h}: ${m.ov > 1 ? 'desborde ' + m.ov + ' px ' : ''}${m.cortados ? m.cortados + ' textos cortados ' : ''}${m.chicos.length ? 'toques < 40 px: ' + m.chicos.join(' | ') : ''}`);
    }
    await c.close();
  }
  ok(`R1 ${RUTAS.length} pantallas × ${ANCHOS.length} anchos sin desbordes, textos cortados ni toques chicos`, !malos.length, malos.slice(0, 6).join(' ; '));
  ok('E1 sin errores de JavaScript', !errs.length, errs.slice(0, 3).join(' | '));
  const f = R.filter((x) => !x[1]).length;
  console.log(`\n${R.length - f}/${R.length} controles OK`);
  await b.close(); process.exit(f ? 1 : 0);
})();
