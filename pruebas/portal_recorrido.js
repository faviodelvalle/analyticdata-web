/* Prueba obligatoria de la orden "AD PERSONAL DASHBOARD & ADMIN INTELLIGENCE V1.0" (punto 24).
   Recorrido de 15 pasos de un usuario + pruebas de administrador, permisos, privacidad, errores, seguridad y responsive.
   Uso: BASE=http://localhost:8765 node pruebas/portal_recorrido.js   (ANCHOS=320,375,... opcional)
   Sin servidor de cuentas (Supabase bloqueado): cuenta de demostración. Con servidor simulado: permisos de administrador. */
const {chromium} = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html';
const SB = 'https://thgsxajlmpuppetlirfc.supabase.co';
const ANCHOS = (process.env.ANCHOS || '320,375,390,480,768,1024,1280,1440,1920,2560').split(',').map(Number);
const SECS = ['resumen', 'capital', 'analisis', 'boletas', 'historial', 'gyp', 'calendario', 'estadisticas', 'informes', 'limites', 'config', 'privacidad'];
const ADI = ['resumen', 'usuarios', 'funciones', 'motor', 'datos', 'api', 'seguridad', 'auditoria', 'vista'];
(async () => {
  const b = await chromium.launch(); const R = []; const ok = (n, c, info = '') => { R.push([n, !!c, info]); console.log(`${c ? 'OK   ' : 'FALLA'} ${n}${info ? ' · ' + info : ''}`); };
  const errs = [];
  /* ============ recorrido de 15 pasos (celular, 390 px) ============ */
  const ctx = await b.newContext({viewport: {width: 390, height: 844}, locale: 'es-AR', acceptDownloads: true});
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push('recorrido: ' + e.message)); p.on('dialog', (d) => d.accept());
  await p.route(SB + '/**', (r) => r.abort());
  const ev = (f, a) => p.evaluate(f, a), ir = async (h) => { await ev((x) => { location.hash = x; }, h); await p.waitForTimeout(450); };
  const clic = async (sel) => { const l = p.locator(sel).first(); try { await l.scrollIntoViewIfNeeded({timeout: 3000}); await l.click({timeout: 3000}); } catch (e) { await l.evaluate((x) => x.click()); } await p.waitForTimeout(300); };
  const banca = () => ev(() => JSON.parse(localStorage.getItem('ad_banca') || '{}'));
  await p.goto(BASE + '#jugada'); await p.waitForTimeout(2500);
  await ev(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(2500);
  // 1. invitado
  ok('1 ingresa como invitado', await p.$('.cv2-invitado') && !(await ev(() => !!(ADX.S.cfg && ADX.S.cfg.sesion))));
  // 2 y 3. selecciona partidos y crea un análisis
  await clic('[data-bjej="ej1"]');
  const J = await ev(() => JSON.parse(localStorage.getItem('ad_jugada') || '[]'));
  ok('2 selecciona partidos', J.length >= 2, `${J.length} partidos`);
  ok('3 crea un análisis', J.some((x) => x.k >= 0 || x.g), 'con condiciones');
  // 4. registrarse (al guardar sin perfil va al ingreso)
  await clic('[data-bjsave="1"]'); await p.waitForTimeout(400);
  const h4 = await ev(() => location.hash);
  if (await p.$('#aliasDemo')) { await p.fill('#aliasDemo', 'Prueba'); await p.check('#mayor18'); await clic('[data-entrar]'); await p.waitForTimeout(900); }
  ok('4 se registra', await ev(() => !!ADX.S.cfg.sesion), `guardar llevó a ${h4}`);
  // 5. guardar el análisis
  if (!(await ev(() => location.hash)).startsWith('#jugada')) await ir('jugada');
  await clic('[data-bjsave="1"]'); await p.waitForTimeout(400);
  const G = await ev(() => JSON.parse(localStorage.getItem('ad_analisis_guardados') || '[]'));
  ok('5 guarda el análisis', G.length === 1 && G[0].p_total > 0, G[0] ? `${G[0].id} · conjunta ${(100 * G[0].p_total).toFixed(1)} %` : '');
  // el análisis aparece en el portal como "solo análisis"
  await ir('portal-analisis');
  ok('5b el análisis está en Mis análisis y no implica dinero', (await p.locator('.pt-anl li').count()) === 1 && /solo análisis/.test(await p.locator('.pt-anl').innerText()));
  // 6. capital inicial
  await ir('portal-config');
  await p.fill('[data-ptform="cfg"] input[name=inicial]', '100000'); await p.selectOption('[data-ptform="cfg"] select[name=moneda]', 'ARS');
  await clic('[data-ptform="cfg"] button[type=submit]');
  ok('6 configura el capital inicial', (await banca()).inicial === 100000);
  // 7. operación externa ya realizada, vinculada al análisis
  await ir('portal-boletas');
  await p.selectOption('[data-ptform="op"] select[name=analisis]', G[0].id); await p.waitForTimeout(500);
  await p.fill('[data-ptform="op"] input[name=importe]', '10000'); await p.fill('[data-ptform="op"] input[name=cuota]', '3.5');
  await p.fill('[data-ptform="op"] input[name=ref]', 'BOLETA-123');
  if (await p.$('[data-ptform="op"] input[name=adulto]')) await p.check('[data-ptform="op"] input[name=adulto]');
  await clic('[data-ptform="op"] button[type=submit]');
  let B = await banca();
  ok('7 registra una operación externa', B.reg && B.reg.length === 1 && B.reg[0].analisis === G[0].id && B.reg[0].ref === 'BOLETA-123' && B.reg[0].estado === 'pendiente', B.reg && B.reg[0] ? `${B.reg[0].partido.slice(0, 40)} · pendiente` : '');
  // 8. historial
  await ir('portal-historial');
  const tl = await p.locator('.pt-tl').innerText().catch(() => '');
  ok('8 consulta su historial', /Análisis/.test(tl) && /Operación declarada/.test(tl));
  // 9. confirma el importe recuperado (0)
  await ir('portal-boletas');
  if (!(await p.$('[data-ptform="rec"]'))) await clic('[data-ptopab]');
  await p.fill('[data-ptform="rec"] input[name=recuperado]', '0'); await clic('[data-ptform="rec"] button[type=submit]');
  B = await banca();
  ok('9 confirma el importe recuperado', B.reg[0].estado === 'perdido');
  // 10. verificación contable (ejemplo de la orden: 100.000 − 10.000 = 90.000, −10 %)
  const K = await ev(() => { const c = ADX.portal.cuentas(ADX.banca.leer()); return {saldo: c.saldo, var: c.variacion, neto: c.acum, comp: c.comprometido, disp: c.disponible}; });
  await ir('portal-capital');
  const verif = await p.locator('.pt-verif').getAttribute('class');
  ok('10 cálculos contables (ejemplo de la orden)', Math.abs(K.saldo - 90000) < 1e-6 && Math.abs(K.var + 0.1) < 1e-9 && Math.abs(K.neto + 10000) < 1e-6 && /ok/.test(verif), `saldo ${K.saldo} · variación ${(100 * K.var).toFixed(1)} % · libro ${/ok/.test(verif) ? 'cuadra' : 'NO cuadra'}`);
  // 10a. los controles de Mi banca (aprobados por FAVIO) siguen valiendo desde el portal: con 10 % perdido hoy se frena el registro
  await ir('portal-boletas'); const nA = (await banca()).reg.length;
  await p.selectOption('[data-ptform="op"] select[name=analisis]', ''); await p.waitForTimeout(300);
  await p.fill('[data-ptform="op"] [name=partido]', 'Bloqueada'); await p.fill('[data-ptform="op"] [name=acontecimiento]', 'Prueba'); await p.fill('[data-ptform="op"] [name=importe]', '1000'); await p.fill('[data-ptform="op"] [name=cuota]', '2');
  await clic('[data-ptform="op"] button[type=submit]');
  const msgA = await p.locator('.pt-msg').first().innerText().catch(() => '');
  ok('10a la pérdida máxima frena registros nuevos con aviso neutral', (await banca()).reg.length === nA && /pérdida máxima (del día|de la semana)/.test(msgA), msgA.slice(0, 90));
  await ir('portal-limites'); await p.fill('[data-ptform="lim"] input[name=pausaHasta]', ''); await clic('[data-ptform="lim"] button[type=submit]');
  const pz = (await banca()).lim.pausaHasta;
  ok('10a2 una pausa activa no se puede acortar desde el portal', !!pz, 'pausa hasta ' + pz);
  /* solo para seguir la prueba: se simula que pasaron los 7 días */
  await ev(() => { const b = ADX.banca.leer(); b.lim.pausaHasta = ''; ADX.banca.guardar(); });
  await ir('portal-boletas');
  // corrección de fecha (error manual) con motivo: la operación pasa a hace 20 días
  const t0 = (await banca()).reg[0].t, d20 = await ev(() => { const d = new Date(Date.now() - 20 * 864e5); return d.toISOString().slice(0, 10); });
  await ev((t) => { ADX.S.ui.ptOpAb = t; ADX.rerender(); }, t0); await p.waitForTimeout(300);
  await p.locator('[data-ptform="fix"]').evaluate((f) => f.closest('details').open = true);
  await p.fill('[data-ptform="fix"] input[name=fecha]', d20); await p.fill('[data-ptform="fix"] input[name=motivo]', 'La cargué con la fecha equivocada');
  await clic('[data-ptform="fix"] button[type=submit]');
  const dias = (n) => ev((k) => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10), n);
  await ir('portal-capital');
  // 10b. más casos: aporte (no es ganancia), retiro (no es pérdida), ganancia, parcial, anulada, pendiente y otra moneda
  await p.selectOption('[data-ptform="mov"] select[name=tipo]', 'aporte'); await p.fill('[data-ptform="mov"] input[name=importe]', '20000'); await clic('[data-ptform="mov"] button[type=submit]');
  await p.selectOption('[data-ptform="mov"] select[name=tipo]', 'retiro'); await p.fill('[data-ptform="mov"] input[name=importe]', '5000'); await clic('[data-ptform="mov"] button[type=submit]');
  await ir('portal-boletas');
  const op = async (o) => { await p.selectOption('[data-ptform="op"] select[name=analisis]', ''); await p.waitForTimeout(300); for (const [k, v] of Object.entries(o)) { const s = `[data-ptform="op"] [name=${k}]`; if ((await p.locator(s).evaluate((x) => x.tagName)) === 'SELECT') await p.selectOption(s, v); else await p.fill(s, v); } await clic('[data-ptform="op"] button[type=submit]'); };
  await op({partido: 'Ganadora', acontecimiento: 'Prueba', fecha: await dias(15), importe: '5000', cuota: '2.5', est: 'finalizada', recuperado: '12500'});
  await op({partido: 'Parcial', acontecimiento: 'Prueba', fecha: await dias(14), importe: '4000', cuota: '3', est: 'finalizada', recuperado: '1000'});
  await op({partido: 'Anulada', acontecimiento: 'Prueba', fecha: await dias(13), importe: '3000', cuota: '2', est: 'anulada'});
  await op({partido: 'Pendiente', acontecimiento: 'Prueba', fecha: await dias(2), importe: '2000', cuota: '2'});
  await op({partido: 'En dólares sin tipo de cambio', acontecimiento: 'Prueba', fecha: await dias(1), importe: '10', moneda: 'USD', cuota: '2'});
  const sinTc = (await banca()).reg.length;
  await op({partido: 'En dólares', acontecimiento: 'Prueba', fecha: await dias(1), importe: '10', moneda: 'USD', tc: '1000', tcFecha: '2026-12-08', cuota: '2'});
  B = await banca();
  const K2 = await ev(() => { const c = ADX.portal.cuentas(ADX.banca.leer()); return {saldo: c.saldo, neto: c.acum, comp: c.comprometido, disp: c.disponible, gan: c.gan, per: c.per}; });
  // inicial 100000 + aporte 20000 − retiro 5000 + netos (−10000 + 7500 − 3000 + 0) = 109500; comprometido 2000 + 10000 (USD)
  ok('10b aportes, retiros, ganancia, parcial, anulada, pendiente', Math.abs(K2.saldo - 109500) < 1e-6 && Math.abs(K2.neto + 5500) < 1e-6 && Math.abs(K2.comp - 12000) < 1e-6 && Math.abs(K2.disp - 97500) < 1e-6 && Math.abs(K2.gan - 7500) < 1e-6 && Math.abs(K2.per - 13000) < 1e-6, JSON.stringify(K2));
  const usd = B.reg.find((r) => r.partido === 'En dólares');
  ok('10c no mezcla monedas sin tipo de cambio', sinTc === 5 && usd && usd.importe === 10000 && usd.monedaOrig === 'USD' && usd.tc === 1000 && usd.tcFecha === '2026-12-08', usd ? `USD 10 × 1000 = ${usd.importe} ARS` : 'sin operación en USD');
  // corrección con historial
  await ir('portal-boletas'); const tGan = B.reg.find((r) => r.partido === 'Ganadora').t;
  await ev((t) => { ADX.S.ui.ptOpAb = t; ADX.rerender(); }, tGan); await p.waitForTimeout(300);
  await p.locator('[data-ptform="fix"]').evaluate((f) => f.closest('details').open = true);
  await p.fill('[data-ptform="fix"] input[name=recuperado]', '12000'); await p.fill('[data-ptform="fix"] input[name=motivo]', 'Me equivoqué al cargar lo recuperado');
  await clic('[data-ptform="fix"] button[type=submit]');
  const rg = (await banca()).reg.find((r) => r.t === tGan);
  ok('10d corrección con historial de modificaciones', rg.hist.length === 1 && Math.abs(rg.importe * rg.cuota - 12000) < 1e-6 && rg.hist[0].antes.recuperado === 12500, `${rg.hist.length} cambio, antes 12.500, ahora 12.000`);
  // 11. calendario
  await ir('portal-calendario');
  const hoy = await ev(() => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); });
  await clic(`[data-ptdia="${hoy}"]`);
  const det = await p.locator('.pt-caldet').innerText().catch(() => '');
  const ayer = await dias(1); await ev((f) => { ADX.S.ui.ptCal = {v: 'mes', f, sel: f}; ADX.rerender(); }, ayer); await p.waitForTimeout(300);
  const det2 = await p.locator('.pt-caldet').innerText().catch(() => '');
  ok('11 consulta el calendario', /Análisis realizados/.test(det) && /Operaciones registradas/.test(det2), 'hoy: análisis · ayer: operación en USD');
  for (const v of ['dia', 'semana', 'anio', 'mes']) await clic(`[data-ptcalv="${v}"]`);
  ok('11b vistas día, semana, mes y año', (await p.locator('.pt-cal').count()) === 1);
  // 12. exportar informe (PDF y CSV)
  await ir('portal-informes'); await clic('[data-ptrapido="todo"]');
  const [dPdf] = await Promise.all([p.waitForEvent('download'), p.locator('[data-ptform="inf"] button[value=pdf]').click()]);
  const pdf = require('fs').readFileSync(await dPdf.path()).toString('latin1');
  const [dCsv] = await Promise.all([p.waitForEvent('download'), p.locator('[data-ptform="inf"] button[value=csv]').click()]);
  const csv = require('fs').readFileSync(await dCsv.path(), 'utf8');
  ok('12 exporta informes PDF y CSV', pdf.startsWith('%PDF-1.4') && /%%EOF$/.test(pdf) && /Limitaciones/.test(pdf) && /OPERACIONES DECLARADAS/.test(csv) && /ANÁLISIS ESTADÍSTICOS/.test(csv) && /Limitaciones/.test(csv), `PDF ${pdf.length} bytes, ${(pdf.match(/\/Type \/Page\b/g) || []).length} páginas · CSV ${csv.split('\n').length} líneas`);
  require('fs').writeFileSync('/tmp/informe_prueba.pdf', pdf, 'latin1');
  // 13. límites
  await ir('portal-limites');
  await p.fill('[data-ptform="lim"] input[name=importeMes]', '10000'); await p.fill('[data-ptform="lim"] input[name=perdidaMes]', '10000'); await p.fill('[data-ptform="lim"] input[name=minDia]', '60');
  await clic('[data-ptform="lim"] button[type=submit]');
  B = await banca();
  const avisoLim = await p.locator('#app').innerText();
  ok('13 configura límites y ve avisos neutrales', B.lim.importeMes === 10000 && B.lim.perdidaMes === 10000 && B.portal.minDia === 60 && /Llegaste al límite que fijaste/.test(avisoLim) && !/recuper(á|a) lo perdido|subí el importe/i.test(avisoLim));
  // el límite de gasto bloquea registrar más (pasa por los controles de Mi banca)
  await ir('portal-boletas'); const n0 = (await banca()).reg.length;
  await op({partido: 'Sobre el límite', acontecimiento: 'Prueba', importe: '50000', cuota: '2'});
  const n1 = (await banca()).reg.length;
  const m13 = await p.locator('.pt-msg').first().innerText().catch(() => '');
  ok('13b un importe por encima de los límites no se registra y el aviso es neutral', n1 === n0 && m13 && !/recuper|sub(í|i)r? el importe/i.test(m13.replace(/recuperado/g, '')), m13.slice(0, 100));
  // 14. cerrar sesión
  await ir('cuenta'); await clic('[data-salir]'); await p.waitForTimeout(500);
  ok('14 cierra sesión', !(await ev(() => !!ADX.S.cfg.sesion)));
  await ir('portal'); ok('14b sin sesión el portal pide ingresar', !!(await p.$('.cv2-puerta')));
  // 15. vuelve a ingresar y comprueba persistencia
  await p.reload(); await p.waitForTimeout(2000);
  await ir('cuenta'); if (await p.$('#aliasDemo')) { await p.fill('#aliasDemo', 'Prueba'); await p.check('#mayor18'); await clic('[data-entrar]'); await p.waitForTimeout(800); }
  await ir('portal-resumen');
  const B2 = await banca(), G2 = await ev(() => JSON.parse(localStorage.getItem('ad_analisis_guardados') || '[]'));
  const res = await p.locator('.pt-kpis').first().innerText().catch(() => '');
  ok('15 vuelve a ingresar y sus datos siguen', B2.reg.length === n1 && G2.length === 1 && B2.lim.importeMes === 10000 && /109\.000/.test(res), `${B2.reg.length} operaciones, ${G2.length} análisis, saldo en pantalla ${/109\.000/.test(res) ? '109.000 (tras la corrección de 12.500 a 12.000)' : res.slice(0, 80)}`);
  await p.screenshot({path: '/tmp/pt_resumen_390.png', fullPage: false});

  /* ============ privacidad ============ */
  await ir('portal-privacidad');
  const [dJ] = await Promise.all([p.waitForEvent('download'), p.locator('[data-ptexp]').click()]);
  const J2 = JSON.parse(require('fs').readFileSync(await dJ.path(), 'utf8'));
  ok('P1 exporta todos sus datos', J2.banca && J2.banca.reg.length === n1 && J2.analisis_guardados.length === 1);
  ok('P2 nada del correo ni de claves en la exportación', !/@|service_role|sk-ant/.test(JSON.stringify(J2)));
  /* registro financiero apagado: la estadística sigue */
  await ir('portal-config'); await p.uncheck('[data-ptform="cfg"] input[name=fin]'); await clic('[data-ptform="cfg"] button[type=submit]');
  await ir('portal-boletas'); const off = await p.locator('.pt-main').innerText();
  await ir('portal-analisis'); const anOff = await p.locator('.pt-anl li').count();
  ok('P3 sin registro financiero, la parte estadística sigue', /registro financiero está apagado/.test(off) && anOff === 1);
  await ir('portal-config'); await p.check('[data-ptform="cfg"] input[name=fin]'); await clic('[data-ptform="cfg"] button[type=submit]');
  /* ocultar importes */
  await ir('portal-limites'); await p.check('[data-ptform="lim"] input[name=ocultar]'); await clic('[data-ptform="lim"] button[type=submit]');
  await ir('portal-resumen'); ok('P4 ocultar importes', /•••/.test(await p.locator('.pt-kpis').first().innerText()));
  await ir('portal-limites'); await p.uncheck('[data-ptform="lim"] input[name=ocultar]'); await clic('[data-ptform="lim"] button[type=submit]');
  await ir('portal-privacidad'); await clic('[data-ptborrar="ops"]');
  ok('P5 borra operaciones y movimientos', (await banca()).reg.length === 0 && (await banca()).mov.length === 0 && (await banca()).inicial === 100000);
  await ctx.close();

  /* ============ administrador: demostración (sin servidor) ============ */
  const c2 = await b.newContext({viewport: {width: 1440, height: 900}, locale: 'es-AR'}); const a = await c2.newPage(); a.on('pageerror', (e) => errs.push('admin: ' + e.message)); a.on('dialog', (d) => d.accept());
  await a.route(SB + '/**', (r) => r.abort());
  await a.goto(BASE + '#admin-intel'); await a.waitForTimeout(2500);
  let fallaAdi = [];
  for (const s of ADI) { await a.evaluate((x) => { location.hash = 'admin-intel-' + x; }, s); await a.waitForTimeout(s === 'motor' ? 1800 : 500); const t = await a.locator('.adi').innerText().catch(() => ''); if (!t || /No se pudo armar/.test(t)) fallaAdi.push(s); }
  ok('A1 las 9 secciones de Admin Intelligence se arman', !fallaAdi.length, fallaAdi.join(', '));
  await a.evaluate(() => { location.hash = 'admin-intel-funciones'; }); await a.waitForTimeout(400);
  await a.locator('[data-adiprobar]').click(); await a.waitForTimeout(2500);
  const pr = await a.evaluate(() => JSON.parse(localStorage.getItem('ad_func_prueba') || 'null'));
  const malos = pr ? Object.entries(pr.r).filter(([, v]) => !v.ok).map(([k, v]) => k + ': ' + v.det) : ['sin prueba'];
  ok('A2 inventario: todas las pantallas de los 9 módulos se arman', !malos.length, malos.join(' · '));
  await a.locator('[data-adibase]').click(); await a.waitForTimeout(300);
  ok('A3 detecta regresiones contra una referencia', /Sin regresiones/.test(await a.locator('.adi').innerText()));
  await a.evaluate(() => { location.hash = 'admin-intel-motor'; }); await a.waitForTimeout(1500);
  const mt = await a.locator('.adi').innerText();
  ok('A4 auditoría del motor con Brier, Log Loss y categorías', /Brier 1X2/.test(mt) && /Más de 2,5 goles/.test(mt) && /Predicciones congeladas/.test(mt));
  await a.evaluate(() => { location.hash = 'admin-intel-usuarios'; }); await a.waitForTimeout(400); await a.locator('[data-adiej="1"]').first().click(); await a.waitForTimeout(300);
  const us = await a.locator('.adi').innerText();
  ok('A5 usuarios: solo agregados, sin correos ni importes por persona', /EJEMPLO/.test(us) && !/@/.test(us) && !/FAN #\d{6}.*\d{3}\.\d{3}/.test(us));
  await a.evaluate(() => { location.hash = 'admin-intel-vista'; }); await a.waitForTimeout(300); await a.locator('[data-adivista="historial"]').click(); await a.waitForTimeout(3500);
  const fr = a.frames().find((f) => /ptprev=historial/.test(f.url()));
  const frTxt = fr ? await fr.locator('.ptl').innerText().catch(() => '') : '';
  ok('A6 vista previa con datos ficticios', /VISTA PREVIA/.test(frTxt) && /Ejemplo/.test(frTxt));
  const realB = await a.evaluate(() => localStorage.getItem('ad_banca'));
  ok('A7 la vista previa no toca los datos reales', !realB || !/Ejemplo Norte/.test(realB));
  await c2.close();

  /* ============ permisos con servidor simulado: usuario sin rol ============ */
  const c3 = await b.newContext({viewport: {width: 390, height: 844}}); const q = await c3.newPage(); q.on('pageerror', (e) => errs.push('permisos: ' + e.message));
  const llamadas = [];
  await q.route(SB + '/**', async (r) => { const u = r.request().url(); llamadas.push(u.replace(SB, '')); const j = (x, s = 200) => r.fulfill({status: s, contentType: 'application/json', body: JSON.stringify(x)});
    if (u.includes('/auth/v1/settings')) return j({}); if (u.includes('/auth/v1/token')) return j({access_token: 'a', refresh_token: 'b', expires_in: 3600, user: {id: 'u1', email: 'persona@ejemplo.com'}});
    if (u.includes('/auth/v1/user')) return j({id: 'u1', email: 'persona@ejemplo.com'});
    if (u.includes('perfil_fan')) return j([{fan_id: 'FAN #004211', nivel: 'Observador', alta: '2026-12-04T10:00:00Z', especialidades: []}]);
    if (u.includes('rpc/admin_')) return j({message: 'solo admin', code: '42501'}, 403);
    return j([]); });
  await q.goto(BASE + '#cuenta'); await q.waitForTimeout(1500);
  await q.fill('#cu-correo', 'persona@ejemplo.com'); await q.fill('#cu-clave', '12345678'); await q.click('[data-cuform] button[type=submit]'); await q.waitForTimeout(1800);
  for (const h of ['admin-intel', 'admin-intel-usuarios', 'admin-intel-motor']) { await q.evaluate((x) => { location.hash = x; }, h); await q.waitForTimeout(500); }
  const tq = await q.locator('#app').innerText();
  ok('S1 un usuario sin rol no ve Admin Intelligence', /Sección no disponible/.test(tq) && !/AD ADMIN INTELLIGENCE/.test(tq));
  ok('S2 sin rol no se llama a ninguna función de administración', !llamadas.some((u) => /rpc\/admin_/.test(u)), llamadas.filter((u) => /rpc/.test(u)).join(' '));
  await q.evaluate(() => { location.hash = 'portal'; }); await q.waitForTimeout(800);
  ok('S3 con cuenta real el portal abre', !!(await q.$('.ptl')));
  const enPag = await q.evaluate(() => [...document.scripts].map((s) => s.textContent).join(' ') + document.documentElement.outerHTML);
  ok('S4 sin claves de API en la página', !/service_role\s*[:=]\s*['"]ey|sk-ant-|x-apisports-key\s*[:=]/i.test(enPag));
  await c3.close();

  /* ============ responsive: 12 secciones × anchos ============ */
  const rr = [];
  for (const w of ANCHOS) {
    const c = await b.newContext({viewport: {width: w, height: w < 700 ? 844 : 900}, locale: 'es-AR'}); const r = await c.newPage(); r.on('pageerror', (e) => errs.push(w + ': ' + e.message));
    await r.route(SB + '/**', (x) => x.abort());
    await r.goto(BASE + '?ptprev=historial#portal'); await r.waitForTimeout(2200);
    for (const s of SECS) {
      await r.evaluate((x) => { location.hash = 'portal-' + x; }, s); await r.waitForTimeout(250);
      if (s === 'analisis') { const bt = await r.$('[data-ptanab]'); if (bt) { await bt.click(); await r.waitForTimeout(200); } }
      const m = await r.evaluate(() => { const W = document.documentElement.clientWidth, o = [], gr = [], chi = [];
        for (const el of document.querySelectorAll('.ptl *')) { const rc = el.getBoundingClientRect(); if (!rc.width || getComputedStyle(el).visibility === 'hidden') continue; if (el.closest('.scroll') && !el.classList.contains('scroll') && !(innerWidth < 640 && el.closest('.pt-t'))) continue;
          if (rc.right > W + 1 || rc.left < -1) o.push((el.className && el.className.baseVal === undefined ? el.className : el.tagName) + '@' + Math.round(rc.right));
          const cs = getComputedStyle(el); if (el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) { const fs = parseFloat(cs.fontSize); if (W < 640 && fs > 18 && !/^H1$/.test(el.tagName)) gr.push(el.tagName + ' ' + fs); if (fs < 9) chi.push(el.tagName + ' ' + fs); } }
        const tap = [...document.querySelectorAll('.ptl button, .ptl a.btn, .pt-bot a, .pt-side a, .ptl input, .ptl select')].filter((x) => { const rc = x.getBoundingClientRect(); return rc.width && rc.height && (rc.height < 40 || rc.width < 40) && x.type !== 'hidden' && x.type !== 'checkbox' && !x.closest('.pt-cal'); }).map((x) => (x.dataset && Object.keys(x.dataset)[0]) || x.tagName);
        return {o: [...new Set(o)].slice(0, 4), gr: [...new Set(gr)].slice(0, 3), chi: [...new Set(chi)].slice(0, 3), tap: [...new Set(tap)].slice(0, 4), side: !!document.querySelector('.pt-side') && getComputedStyle(document.querySelector('.pt-side')).display !== 'none', bot: !!document.querySelector('.pt-bot') && getComputedStyle(document.querySelector('.pt-bot')).display !== 'none'}; });
      const navOk = w >= 1100 ? m.side && !m.bot : !m.side && m.bot;
      if (m.o.length || m.gr.length || m.chi.length || m.tap.length || !navOk) rr.push(`${w}/${s}: ${m.o.length ? 'desborda ' + m.o.join(',') : ''}${m.gr.length ? ' grande ' + m.gr.join(',') : ''}${m.chi.length ? ' diminuta ' + m.chi.join(',') : ''}${m.tap.length ? ' toque<40 ' + m.tap.join(',') : ''}${navOk ? '' : ' navegación incorrecta'}`);
      if ([320, 768, 1440].includes(w) && ['resumen', 'calendario', 'boletas'].includes(s)) await r.screenshot({path: `/tmp/pt_${s}_${w}.png`, fullPage: true});
    }
    await r.evaluate(() => { location.hash = 'admin-intel-funciones'; }); await r.waitForTimeout(400);
    const ao = await r.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.adi *')].filter((el) => { const rc = el.getBoundingClientRect(); return rc.width && !el.closest('.scroll, .adi-nav') && rc.right > W + 1; }).length; });
    if (ao) rr.push(`${w}/admin-intel: ${ao} elementos desbordan`);
    await c.close();
  }
  ok(`R1 responsive ${ANCHOS.length} anchos × 12 secciones + admin`, !rr.length, rr.slice(0, 12).join(' | '));
  ok('E1 sin errores de JavaScript', !errs.length, errs.slice(0, 5).join(' | '));
  await b.close();
  const f = R.filter((x) => !x[1]).length; console.log(`\n${R.length - f}/${R.length} controles OK`); process.exit(f ? 1 : 0);
})();
