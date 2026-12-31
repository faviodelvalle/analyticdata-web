/* Panel comercial, simulador y planes (31-dic-2026). Servidor de cuentas SIMULADO y números INVENTADOS.
   Uso: python3 -m http.server 8777  ·  node pruebas/negocio_aceptacion.js [carpeta de capturas] */
const {chromium} = require('playwright');
const N = require('../negocio-calculo.js');
const BASE = process.env.BASE || 'http://localhost:8777', SB = 'https://thgsxajlmpuppetlirfc.supabase.co', CAP = process.argv[2];
let ok = 0, mal = 0; const chk = (c, m) => { c ? ok++ : mal++; console.log(c ? 'OK  ' : 'MAL ', m); };
const ESC = {parte_plus: 0, plus_ars: 0, plus_usd: 0, parte_3: 0, parte_6: 0, parte_12: 0, desc_3: 0, desc_6: 0, desc_12: 0, empresas: 0, precio_empresa: 0, ganancias: 0, opciones: [{t: 'Prueba A', c: {precio_ars: 2000}}, {t: 'Prueba B', c: {parte_plus: 100, plus_ars: 500}}], meta_usd: 100, usuarios: 1000, suscriptores: 50, precio_ars: 1000, precio_usd: 10, exterior: 0, diarios: 50, avisos_dia: 1, entrega: 200 / 3, altas: 0, altas_gratis: 0, devoluciones: 0, android: 0, ios: 0, comision_android: 0, comision_ios: 0, tiendas: 0, costo_gratis: 0, costo_pago: 0, reserva: 0, ecpm: 1, publicidad: 10, cac: 5, conversion: 5, bajas: 10, api: 10, proveedor2: 0, base: 0, alojamiento: 0, contador: 0, sueldo: 0, comision: 0, comision_ext: 0, comision_ext_fija: 0, iva: 0, iibb: 0, dolar: 1000, euro: 1, tope_gasto: '', escala: [{letra: 'A', tope: 1e6, cuota: 1000}, {letra: 'B', tope: 2e6, cuota: 2000}]};
const mes = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 7);
/* cuentas a mano: 50×1000 + 10.000 avisos (10 USD = 10.000) − 1.000 − 10.000 api − 10.000 publicidad = 39.000 */
{ const m = N.mes(ESC); chk(Math.round(m.resultado) === 39000 && Math.round(m.avisos) === 10000 && m.categoria === 'A', `cuenta a mano: resultado 39.000 (${m.resultado})`);
  chk(N.equilibrio(ESC).n === 11, `equilibrio en 11 suscriptores (${N.equilibrio(ESC).n})`);
  const a = N.anio(ESC); chk(Math.abs(a.meses[1].clientes - 47) < 1e-9, `mes 2: 50 − 10 % + 2 = 47 (${a.meses[1].clientes})`);
  chk(N.revisar({...ESC, dolar: 0}).join() === 'dolar' && N.revisar({...ESC, precio_ars: ''}).join() === 'precio_ars', 'un supuesto vacío o en cero inválido no se calcula');
  chk(N.alertas({...ESC, tope_gasto: 20}).lista.some((x) => x.k === 'tope'), 'alerta si el gasto pasa el presupuesto');
  const inf = [{por_dia: 100, usd: 10}, {por_dia: 1000, usd: 10}, {por_dia: 3000, usd: 50}];
  chk(N.baseSegun({usuarios: 4000, diarios: 50, infra: inf}) === 30 && N.baseSegun({usuarios: 10, diarios: 50, infra: inf}) === 10 && N.baseSegun({usuarios: 9e6, diarios: 50, infra: inf}) === null && N.baseSegun(ESC) === null, 'costo de la base según usuarios por día; fuera del estudio no inventa');
  const D = {...ESC, parte_plus: 50, plus_ars: 500, plus_usd: 5, parte_12: 50, desc_12: 20}, pc = N.porCliente(D);
  chk(Math.abs(pc.ars - 675) < 1e-9 && Math.abs(pc.cobros - (0.5 + 0.5 / 12)) < 1e-9, `mitad Plus a 500 y mitad Pro a 1.000, mitad por año con 20 % menos: 675 por mes (${pc.ars})`);
  chk(N.revisar({...ESC, parte_3: 60, parte_12: 50}).includes('parte_12'), 'las duraciones no pueden sumar más del 100 %');
  const X = {...ESC, exterior: 100, precio_usd: 1, comision_ext: 5, comision_ext_fija: 0.5}, dj = (o) => N.dejaCliente({...X, ...o}) / 1000;
  chk(Math.abs(dj({}) - 0.45) < 1e-9 && Math.abs(dj({parte_12: 100}) - (0.95 - 0.5 / 12)) < 1e-9, 'USD 1 con comisión de 5 % más 0,50 deja 0,45; pagando por año, 0,91');
  chk(Math.round(N.mes({...ESC, empresas: 2, precio_empresa: 100}).api) === 200000, 'dos empresas a USD 100 suman 200.000');
  { const q = {...ESC, publicidad: 0, api: 5000, usuarios: 0, escala: [{letra: 'A', tope: 1e15, cuota: 0}]}, z = N.equilibrio(q); chk(z.n === 5000 && N.mes(q, 4999).resultado < 0, `el equilibrio también es exacto con miles de clientes (${z.n})`); }
  chk(N.mes({...ESC, ganancias: 50}).ganancias === 0 && N.mes({...ESC, ganancias: 50}, 5000).ganancias > 0, 'Ganancias se estima solo pasado el monotributo');
  { const L = N.escalones(ESC, [120, 200000]); chk(L[1].gratis === 4e6 && L[1].repone < L[1].queda, '200.000 suscriptores con 5 % de conversión son 4.000.000 de registrados'); }
  const r = N.mesReal([], mes); chk(r.resultado === null && r.publicidad === null, 'mes sin cargar: nulo, no cero'); }

async function abrir(b, w, op) {
  const ctx = await b.newContext({viewport: {width: w, height: 900}}), p = await ctx.newPage(); p.errs = []; p.ped = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('request', (r) => p.ped.push(r.url())); p.on('dialog', (d) => d.accept('error de carga'));
  const reg = [];
  await p.route(SB + '/**', async (r) => { const u = new URL(r.request().url()).pathname, j = (s, d) => r.fulfill({status: s, contentType: 'application/json', body: JSON.stringify(d)});
    if (u === '/auth/v1/settings') return j(200, {}); if (u.endsWith('/perfil_fan')) return j(200, [{fan_id: 'FAN #000777'}]); if (u.endsWith('/identidad_privada')) return j(200, [{edad_verificada: true, estado: 'activo'}]);
    if (u.endsWith('/rol_usuario')) return j(200, op.rol ? [{rol: op.rol}] : []);
    if (/admin_negocio/.test(u) && op.sinSql) return j(404, {code: 'PGRST202', message: 'Could not find the function'}); if (/admin_/.test(u) && op.rol !== 'admin') return j(403, {code: '42501'});
    const c = r.request().postDataJSON && r.request().method() === 'POST' ? r.request().postDataJSON() : {};
    if (u.endsWith('/admin_negocio')) return j(200, {hoy: mes + '-28', mide_desde: mes + '-01', registrados: 40, altas_mes: [{mes, n: 4}], activos_hoy: 7, activos_mes: 21, retencion: {semana: {n: 10, vuelven: 4}, mes: {n: 0, vuelven: 0}}, registro: reg, suscriptores: null, escenarios: {base: {datos: ESC}}});
    if (u.endsWith('/admin_negocio_cargar')) { reg.push({id: reg.length + 1, mes: c.p_mes.slice(0, 7), clave: c.p_clave, valor: c.p_valor, moneda: c.p_moneda, cambio: c.p_cambio, fuente: c.p_fuente, estado: c.p_estado}); return j(200, reg.length); }
    if (u.endsWith('/admin_negocio_quitar')) { reg.splice(0, 1); return j(200, null); } if (u.endsWith('/admin_portal_resumen')) return j(200, {registrados: 40});
    return j(200, /rpc/.test(u) ? {} : []); });
  if (op.sesion) await p.addInitScript(() => localStorage.setItem('ad_sb_sesion', JSON.stringify({access: 'a', refresh: 'r', vence: Date.now() + 3e6, uid: 'u1', correo: 'x@ejemplo.com', desde: '2026-01-01'})));
  return p;
}
const ir = async (p, h, ms = 1500) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(ms); };
const txt = (p) => p.evaluate(() => document.querySelector('#app').innerText);
const revisa = async (p, w, n) => { const r = await p.evaluate(() => ({d: document.documentElement.scrollWidth - innerWidth, ch: [...document.querySelectorAll('.ngc button, .ngc a.btn, .ngc input:not([type=file]), .ngc select, .ngc summary, .mdl-barra button, .mdl-ver button')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).length, co: [...document.querySelectorAll('.neg-cmp dd,.neg-cmp dt,#negOut .scroll,.neg-tres p,.acx-k b,.neg-t td,.neg-c>span:first-child')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length})); chk(r.d <= 0 && !r.ch && !r.co, `${w} ${n}: sin desborde, sin botones chicos ni textos cortados ${JSON.stringify(r)}`); if (CAP) await p.screenshot({path: `${CAP}/${n}_${w}.png`, fullPage: true}); };

(async () => {
  const b = await chromium.launch();
  for (const w of (process.env.ANCHOS || '320,390,768,1024,1440,2560').split(',').map(Number)) {
    const p = await abrir(b, w, {rol: 'admin', sesion: true}); await p.goto(BASE + '/?simple=1#admin-negocio'); await p.waitForTimeout(4000);
    let t = await txt(p);
    chk(/AD Business Intelligence/.test(t) && /Usuarios registrados[\s\S]*?40/.test(t) && /40 %/.test(t) && /4 de 10 cuentas/.test(t), `${w}: panel con registrados, activos y retención del servidor`);
    chk(/Suscriptores pagos[\s\S]{0,30}N\/D[\s\S]{0,20}cobros apagados/.test(t) && /Descargas[\s\S]{0,30}N\/D/.test(t) && /Resultado de[\s\S]{0,40}N\/D/.test(t), `${w}: sin fuente dice «N/D»`);
    await revisa(p, w, 'panel');
    if (w === 390) {
      await p.selectOption('[name=clave]', 'gas_publicidad'); await p.selectOption('[name=moneda]', 'USD'); await p.fill('[name=valor]', '1.234,50'); await p.fill('[name=cambio]', '1000'); await p.fill('[name=fuente]', 'Factura de prueba'); await p.click('.neg-form [type=submit]'); await p.waitForTimeout(900); t = await txt(p);
      chk(/USD 1\.234,50/.test(t) && /−\$ 1\.234\.500/.test(t) && /308\.625/.test(t), 'cargar un gasto: resultado −$ 1.234.500 y costo por registro $ 308.625');
      await p.click('[data-neg-quitar]'); await p.waitForTimeout(900); chk(/Nada cargado en este mes/.test(await txt(p)), 'quitar el gasto cargado');
    }
    await ir(p, 'admin-simulador'); t = await txt(p); chk(/SIMULACIÓN/.test(t) && /A tres años/.test(t) && /\$ 39\.000/.test(t) && /EQUILIBRIO|equilibrio/.test(t), `${w}: simulador rotulado y con los supuestos del servidor`); chk(/Comparar precios/.test(t) && /Prueba B/.test(t) && /200\.000/.test(t) && /ningún proveedor nos permite revender/.test(t), `${w}: compara precios y llega a 200.000 suscriptores`);
    await revisa(p, w, 'simulador');
    if (w === 390) { await p.click('[data-neg-us="10000"]'); await p.waitForTimeout(200); chk(await p.inputValue('[data-neg-s=suscriptores]') === '500' && /\$ 57[0-9]\.|\$ 5[0-9]{2}\./.test(await txt(p)), '10.000 usuarios calcula 500 suscriptores');
      await p.fill('[data-neg-s=precio_ars]', ''); chk(/Faltan supuestos/.test(await txt(p)), 'un campo vacío avisa y no calcula'); await p.click('[data-neg-acc=base]'); chk(/\$ 39\.000/.test(await txt(p)), 'volver a los supuestos del estudio'); await p.click('[data-neg-acc=guardar]'); await p.waitForTimeout(500); chk(/Simulación guardada/.test(await txt(p)), 'guardar la simulación');
      await p.click('[data-neg-su="200000"]'); chk(await p.inputValue('[data-neg-s=usuarios]') === '4000000', '200.000 suscriptores calcula 4.000.000 de usuarios'); await p.click('[data-neg-acc=base]'); await p.click('[data-neg-op="0"]'); chk(await p.inputValue('[data-neg-s=precio_ars]') === '2000', '«Usar» carga ese precio en el simulador'); }
    await ir(p, 'planes', 2500); t = await txt(p); chk(/AD Gratis/.test(t) && /AD Plus/.test(t) && /AD Pro/.test(t) && /AD API/.test(t) && !/USD [1-9]/.test(t) && /Precio por definir/.test(t) && !/USD (19|49|179)/.test(t) && /6 meses/.test(t) && /Sin anuncios/.test(t), `${w}: cuatro niveles sin precio publicado`);
    await revisa(p, w, 'planes');
    await p.click('[data-mdl=gratis]'); await p.waitForTimeout(1500); chk(await p.locator('.mdl-av').count() === 1 && /Así se vería AD Gratis/.test(await p.innerText('body')), `${w}: vista previa de AD Gratis con un espacio de aviso apagado`); await revisa(p, w, 'gratis_partidos');
    await ir(p, 'envivo', 2500); chk(await p.locator('.mdl-av').count() === 0 && await p.locator('.mdl-pro').count() === 1 && !(await p.locator('.mo-tbx').first().isVisible().catch(() => false)), `${w}: En vivo sin avisos y con lo de AD Pro señalado`); if (CAP) await p.screenshot({path: `${CAP}/gratis_envivo_${w}.png`});
    await p.click('.mdl-barra [data-mdl=plus]'); await p.waitForTimeout(800); chk(await p.locator('.mdl-av,.mdl-pro').count() === 0 && await p.locator('.mo-tbx').first().isVisible().catch(() => false), `${w}: AD Plus con En vivo completo y sin avisos`); await ir(p, 'prepartido', 1500); chk(await p.locator('.mdl-pro').count() === 1, `${w}: en AD Plus, Prepartido completo queda para AD Pro`); await revisa(p, w, 'plus_prepartido'); await ir(p, 'envivo', 1500);
    await p.click('.mdl-barra [data-mdl=pro]'); await p.waitForTimeout(800); chk(await p.locator('.mdl-av,.mdl-pro').count() === 0, `${w}: AD Pro completo y sin avisos`);
    await p.click('.mdl-barra [data-mdl=no]'); await p.waitForTimeout(500); chk(await p.locator('.mdl-barra').count() === 0 && !(await p.evaluate(() => document.body.dataset.adPlan)), `${w}: salir deja la web como siempre`);
    chk(!p.errs.length, `${w}: sin errores ${p.errs.join(' | ')}`); chk(!p.ped.some((u) => /googlesyndication|doubleclick|admob|mercadopago|stripe|paddle|paypal/i.test(u)), `${w}: ningún pedido a publicidad ni a cobros`);
    await p.context().close();
  }
  for (const [n, op, re] of [['sin sesión', {}, /Sección no disponible/], ['usuario común', {sesion: true}, /no tiene permiso de administrador/], ['editor', {sesion: true, rol: 'editor'}, /Tu rol no tiene acceso/]]) {
    const p = await abrir(b, 390, op); await p.goto(BASE + '/#admin-negocio'); await p.waitForTimeout(3500); chk(re.test(await txt(p)), `${n}: no ve el panel`); await ir(p, 'admin-simulador'); chk(re.test(await txt(p)), `${n}: no ve el simulador`); chk(!p.ped.some((u) => /rpc\/admin_negocio/.test(u)), `${n}: no se piden datos del negocio`); await p.context().close(); }
  { const p = await abrir(b, 390, {sesion: true, rol: 'admin', sinSql: true}); await p.goto(BASE + '/#admin-negocio'); await p.waitForTimeout(3500); const t = await txt(p); chk(/40/.test(t) && /falta correr el SQL 020/.test(t), 'sin el SQL 020: registrados reales y el resto explica qué falta'); await ir(p, 'admin-simulador'); chk(/no están cargados en el servidor/.test(await txt(p)), 'simulador sin supuestos: no inventa');
    chk(p.ped.filter((u) => /marcar_actividad/.test(u)).length === 1, 'la actividad se marca una vez por día'); await p.context().close(); }
  /* apagado en un dominio público: ?plan=gratis no hace nada a quien no es administrador */
  { const p = await abrir(b, 390, {}); await p.route('http://web.prueba/**', (r) => { const u = new URL(r.request().url()); return r.continue({url: BASE + u.pathname + u.search}).catch(() => {}); }); await p.route('http://web.prueba/**', async (r) => { const u = new URL(r.request().url()); const x = await fetch(BASE + u.pathname); r.fulfill({status: x.status, contentType: x.headers.get('content-type'), body: Buffer.from(await x.arrayBuffer())}); });
    await p.goto('http://web.prueba/index.html?plan=gratis&simple=1#partidos'); await p.waitForTimeout(5000); chk(await p.locator('.sx').count() > 0 && await p.locator('.mdl-barra,.mdl-av,.mdl-pro').count() === 0, 'público: ?plan=gratis no cambia nada'); await ir(p, 'planes', 1500); chk(await p.locator('.mdl-ver').count() === 0 && await p.locator('.pl-grid').count() === 1, 'público: Planes sin los botones de vista previa'); await p.context().close(); }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
