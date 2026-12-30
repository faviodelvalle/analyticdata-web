/* Recorrido real de ingreso (30-dic-2026, después de las fallas que encontró FAVIO al probar el panel).
   Simula el servidor de cuentas (Supabase) con respuestas controladas y recorre lo que hace una persona:
   S1 sin sesión y carga lenta · S2 sesión vencida · S3 usuario común · S4 administrador desde "Administrador"
   S5 recuperar la contraseña (pedido + vuelta del enlace del correo) · S6 cerrar sesión.
   Uso: BASE=http://localhost:8765 ANCHOS=390,1440 node pruebas/ingreso_recorrido.js
   Lo que NO prueba (necesita la cuenta y el correo reales de FAVIO): que Supabase acepte la dirección de vuelta
   (Redirect URLs) y que el correo llegue. */
const {chromium} = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765').replace(/\/$/, '');
const ANCHOS = (process.env.ANCHOS || '390,1440').split(',').map(Number);
const SB = 'https://thgsxajlmpuppetlirfc.supabase.co';
const res = [];
const ok = (id, t, c, d = '') => { res.push([id, t, !!c, d]); console.log(`${c ? 'OK   ' : 'FALLA'} ${id} ${t}${d ? ' · ' + d : ''}`); };

async function pagina(b, ancho, srv) {
  const ctx = await b.newContext({viewport: {width: ancho, height: 900}});
  const p = await ctx.newPage();
  p.errores = []; p.on('pageerror', (e) => p.errores.push(e.message));
  p.pedidos = [];
  await p.route('**/*.js*', async (r) => { if (srv.lento) await new Promise((x) => setTimeout(x, 25)); return r.continue(); });
  await p.route(SB + '/**', async (r) => {
    const u = new URL(r.request().url()), ruta = u.pathname, m = r.request().method();
    p.pedidos.push(m + ' ' + ruta + u.search);
    if (srv.lento) await new Promise((x) => setTimeout(x, 1500));
    const j = (s, d) => r.fulfill({status: s, contentType: 'application/json', body: JSON.stringify(d)});
    const tok = {access_token: 'acc-' + srv.cuenta, refresh_token: 'ref-' + srv.cuenta, expires_in: 3600, user: {id: 'u-' + srv.cuenta, email: srv.cuenta + '@ejemplo.com'}};
    if (ruta === '/auth/v1/settings') return j(200, {});
    if (ruta === '/auth/v1/token' && u.searchParams.get('grant_type') === 'password') return j(200, tok);
    if (ruta === '/auth/v1/token') return srv.refreshFalla ? j(400, {error: 'invalid_grant', error_description: 'Invalid Refresh Token: Already Used'}) : j(200, tok);
    if (ruta === '/auth/v1/user') return j(200, tok.user);
    if (ruta === '/auth/v1/logout') return r.fulfill({status: 204, body: ''});
    if (ruta === '/auth/v1/recover') return j(200, {});
    if (ruta === '/rest/v1/perfil_fan') return j(200, [{fan_id: 'FAN #000777', nivel: 1, alta: '2026-12-01', pais_visible: null, especialidades: []}]);
    if (ruta === '/rest/v1/identidad_privada') return j(200, [{edad_verificada: true, estado: 'activo'}]);
    if (ruta === '/rest/v1/rol_usuario') return j(200, srv.cuenta === 'admin' ? [{rol: 'admin'}] : []);
    if (ruta.startsWith('/rest/v1/rpc/')) { srv.rpc.push(ruta.slice(13)); if (srv.cuenta !== 'admin' && /admin_/.test(ruta)) return j(403, {code: '42501', message: 'permission denied'}); return j(200, ruta.endsWith('admin_resumen') ? {altas_7: 3, activos_7: 5} : []); }
    if (ruta.startsWith('/rest/v1/')) return j(200, []);
    return j(404, {});
  });
  return p;
}
/* mira #app cada 40 ms y junta los títulos que llegan a pintarse */
async function mirar(p, ms) {
  const v = new Set(), t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const h = await p.evaluate(() => { const a = document.querySelector('#app'); if (!a) return ''; return [(a.querySelector('h1') || a.querySelector('p') || {}).textContent || '', a.querySelector('.acx') ? 'ACX' : '', /Consola de administración/.test(a.textContent) ? 'CONSOLA' : ''].join('|'); }).catch(() => '');
    if (h) v.add(h.trim()); await p.waitForTimeout(40);
  }
  return [...v];
}
const txt = (p) => p.evaluate(() => (document.querySelector('#app') || {}).textContent || '');
const esperarTexto = async (p, re, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await txt(p))) return true; await p.waitForTimeout(80); } return false; };

(async () => {
  const b = await chromium.launch();
  for (const W of ANCHOS) {
    console.log(`\n— ${W} px —`);
    /* S1: sin sesión, todo lento */
    { const srv = {cuenta: 'nadie', rpc: [], lento: true}; const p = await pagina(b, W, srv);
      await p.goto(BASE + '/index.html#admin-centro', {waitUntil: 'commit'});
      const v = await mirar(p, 7000);
      ok('S1', `${W} sin sesión: nunca se pinta la consola ni el menú de administración`, !v.some((x) => /ACX|CONSOLA/.test(x)), v.join(' → '));
      ok('S1b', `${W} sin sesión: termina en "Sección no disponible" con "Ingresar como administrador"`, /Sección no disponible/.test(await txt(p)) && /Ingresar como administrador/.test(await txt(p)));
      ok('S1c', `${W} sin sesión: no se llama a ninguna función admin_`, !srv.rpc.some((x) => /^admin_/.test(x)), srv.rpc.join(' '));
      await p.context().close(); }
    /* S2: sesión vencida y renovación rechazada (refresh ya usado en otra pestaña) */
    { const srv = {cuenta: 'admin', rpc: [], refreshFalla: true}; const p = await pagina(b, W, srv);
      await p.addInitScript(() => { if (!sessionStorage.getItem('s2')) { sessionStorage.setItem('s2', '1'); localStorage.setItem('ad_sb_sesion', JSON.stringify({access: 'viejo', refresh: 'viejo', vence: Date.now() - 3600e3, uid: 'u-admin', correo: 'admin@ejemplo.com', desde: '2026-12-21'})); } });
      await p.goto(BASE + '/index.html#admin-centro');
      const v = await mirar(p, 3500);
      ok('S2', `${W} sesión vencida: no se pinta la consola`, !v.some((x) => /ACX|CONSOLA/.test(x)), v.join(' → '));
      ok('S2b', `${W} sesión vencida: pide ingresar de nuevo y borra la sesión vieja`, /Ingresar como administrador/.test(await txt(p)) && !(await p.evaluate(() => localStorage.getItem('ad_sb_sesion'))));
      await p.evaluate(() => { location.hash = 'cuenta'; }); await p.waitForTimeout(600);
      ok('S2c', `${W} sesión vencida: #cuenta muestra el formulario de ingreso con las dos entradas`, await p.locator('#app form[data-cuform="ingreso"]').count() === 1 && /Usuario/.test(await p.locator('#app .cv2-tabs').innerText()) && /Administrador/.test(await p.locator('#app .cv2-tabs').innerText()));
      await p.context().close(); }
    /* S3: usuario común entra por "Usuario" y prueba el panel */
    { const srv = {cuenta: 'usuario', rpc: []}; const p = await pagina(b, W, srv);
      await p.goto(BASE + '/index.html#cuenta'); await p.waitForTimeout(1200);
      await p.fill('#cu-correo', 'usuario@ejemplo.com'); await p.fill('#cu-clave', 'clave-de-prueba'); await p.click('#app form[data-cuform="ingreso"] button[type=submit]');
      ok('S3', `${W} usuario: ingresa y ve su FAN #`, await esperarTexto(p, /FAN #000777/));
      await p.evaluate(() => { location.hash = 'admin-centro'; }); const v = await mirar(p, 1500);
      ok('S3b', `${W} usuario: el panel dice que su cuenta no tiene permiso, sin pintar la consola`, /no tiene permiso de administrador/.test(await txt(p)) && !v.some((x) => /ACX|CONSOLA/.test(x)), v.join(' → '));
      ok('S3c', `${W} usuario: no se llama a funciones admin_`, !srv.rpc.some((x) => /^admin_/.test(x)), srv.rpc.join(' '));
      await p.evaluate(() => { location.hash = 'cuenta-admin'; }); await p.waitForTimeout(500);
      ok('S3d', `${W} usuario que elige "Administrador": avisa que la cuenta no tiene permiso`, /no tiene permiso de administrador/.test(await txt(p)));
      await p.context().close(); }
    /* S4: administrador entra por "Administrador" */
    { const srv = {cuenta: 'admin', rpc: []}; const p = await pagina(b, W, srv);
      await p.goto(BASE + '/index.html#cuenta'); await p.waitForTimeout(1200);
      await p.click('#app .cv2-tabs a[href="#cuenta-admin"]'); await p.waitForTimeout(400);
      ok('S4', `${W} la pestaña "Administrador" abre el acceso de administración`, /Acceso de administración/.test(await txt(p)));
      await p.fill('#cu-correo', 'admin@ejemplo.com'); await p.fill('#cu-clave', 'clave-de-prueba'); await p.click('#app form[data-cuform="ingreso"] button[type=submit]');
      const llego = await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 6000) { if (await p.evaluate(() => location.hash) === '#admin-centro') return true; await p.waitForTimeout(80); } return false; })();
      ok('S4b', `${W} admin: después de ingresar va solo al Resumen general`, llego);
      ok('S4c', `${W} admin: ve los 8 indicadores y el menú`, await esperarTexto(p, /Usuarios activos/) && await p.locator('#app .acx .acx-nav').count() === 1);
      ok('S4d', `${W} admin: los usuarios activos salen del servidor`, await esperarTexto(p, /Usuarios activos[\s\S]{0,40}5/));
      await p.context().close(); }
    /* S5: recuperar la contraseña */
    { const srv = {cuenta: 'admin', rpc: []}; const p = await pagina(b, W, srv);
      await p.goto(BASE + '/index.html#cuenta'); await p.waitForTimeout(1200);
      await p.click('#app [data-cuvista="recuperar"]'); await p.waitForTimeout(300);
      await p.fill('#cu-correo', 'admin@ejemplo.com'); await p.click('#app form[data-cuform="recuperar"] button[type=submit]'); await p.waitForTimeout(800);
      await p.click('#app a[href="#cuenta"]:has-text("Volver a ingresar")'); await p.waitForTimeout(400);
      ok('S5c', `${W} desde "Recuperar contraseña", "Volver a ingresar" vuelve al formulario con contraseña`, await p.locator('#app form[data-cuform="ingreso"] #cu-clave').count() === 1);
      await p.click('#app [data-cuvista="recuperar"]'); await p.waitForTimeout(300);
      await p.evaluate(() => { location.hash = 'portada'; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = 'cuenta'; }); await p.waitForTimeout(500);
      ok('S5d', `${W} salir de "Recuperar contraseña" y volver a abrir #cuenta muestra el ingreso`, await p.locator('#app form[data-cuform="ingreso"] #cu-clave').count() === 1);
      await p.click('#app [data-cuvista="recuperar"]'); await p.waitForTimeout(300);
      await p.fill('#cu-correo', 'admin@ejemplo.com'); await p.click('#app form[data-cuform="recuperar"] button[type=submit]'); await p.waitForTimeout(800);
      const rq = p.pedidos.find((x) => /\/auth\/v1\/recover/.test(x)) || '';
      ok('S5', `${W} recuperar: el pedido dice a dónde volver (esta página, no la raíz del dominio)`, decodeURIComponent(rq).includes('redirect_to=' + BASE + '/'), decodeURIComponent(rq));
      await p.goto('about:blank');   /* el enlace del correo abre la página de cero, no es un cambio de # */
      await p.goto(BASE + '/index.html#access_token=tok-rec&refresh_token=ref-rec&expires_in=3600&token_type=bearer&type=recovery'); await p.waitForTimeout(1500);
      ok('S5b', `${W} el enlace del correo abre "Elegí una contraseña nueva"`, await p.locator('#app form[data-cuform="nueva"]').count() === 1 && /contraseña nueva/i.test(await txt(p)));
      await p.context().close(); }
    /* S6: cerrar sesión desde la barra del perfil */
    { const srv = {cuenta: 'admin', rpc: []}; const p = await pagina(b, W, srv);
      await p.goto(BASE + '/index.html#cuenta-admin'); await p.waitForTimeout(1200);
      await p.fill('#cu-correo', 'admin@ejemplo.com'); await p.fill('#cu-clave', 'clave-de-prueba'); await p.click('#app form[data-cuform="ingreso"] button[type=submit]');
      await esperarTexto(p, /Usuarios activos/);
      await p.evaluate(() => { location.hash = 'mi'; }); await p.waitForTimeout(700);
      const bt = p.locator('#app .pc-salir');
      const caja = await bt.boundingBox().catch(() => null);
      ok('S6', `${W} "Cerrar sesión" está a la vista en la barra del perfil y es cómodo de tocar`, !!caja && caja.height >= 40 && caja.x >= 0 && caja.x + caja.width <= W + 1, caja ? `${Math.round(caja.width)}×${Math.round(caja.height)} en x=${Math.round(caja.x)}` : 'no aparece');
      if (caja) { await bt.scrollIntoViewIfNeeded(); await bt.click(); }
      await p.waitForTimeout(900);
      ok('S6b', `${W} al cerrar sesión se avisa al servidor y se borra la sesión del navegador`, p.pedidos.some((x) => /\/auth\/v1\/logout/.test(x)) && !(await p.evaluate(() => localStorage.getItem('ad_sb_sesion'))));
      await p.evaluate(() => { location.hash = 'admin-centro'; }); await p.waitForTimeout(600);
      ok('S6c', `${W} después de salir, el panel ya no se abre`, /Sección no disponible/.test(await txt(p)) && await p.locator('#app .acx').count() === 0);
      ok('E1', `${W} sin errores de JavaScript`, !p.errores.length, p.errores.slice(0, 3).join(' | '));
      await p.context().close(); }
  }
  await b.close();
  const f = res.filter((r) => !r[2]).length;
  console.log(`\n${res.length - f}/${res.length} controles OK`);
  process.exit(f ? 1 : 0);
})();
