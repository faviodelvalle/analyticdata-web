/* Pruebas de aceptación · AD Intelligence Lab, marcadores exactos (lab-marcadores.js), 21-dic-2026.
   Uso: BASE=http://localhost:8765 LAB_PAQUETE=/ruta/panel_lab.json node pruebas/lab_marcadores_aceptacion.js
   (ANCHOS=320,375,... opcional; CAPTURAS=/carpeta opcional). Sin LAB_PAQUETE solo se prueba el EJEMPLO.
   Comprueba: 10 apartados, aviso permanente de laboratorio privado, EJEMPLO marcado sin servidor, paquete real abierto en el
   navegador, filtros, exportación, permisos por rol con servidor simulado (sin rol, editor, analista, admin), que el repo
   público no tenga datos del laboratorio, y que no haya desbordes ni botones chicos de 320 a 2560 px. */
const {chromium} = require('playwright');
const fs = require('fs');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html';
const SB = 'https://thgsxajlmpuppetlirfc.supabase.co';
const ANCHOS = (process.env.ANCHOS || '320,375,390,480,768,1024,1280,1440,1920,2560').split(',').map(Number);
const PAQ = process.env.LAB_PAQUETE && fs.existsSync(process.env.LAB_PAQUETE) ? JSON.parse(fs.readFileSync(process.env.LAB_PAQUETE, 'utf8')) : null;
const CAP = process.env.CAPTURAS || '';
const SECC = ['resumen', 'proximos', '1x2', 'marcadores', 'comparador', 'experimentos', 'historial', 'errores', 'calibracion', 'calidad', 'investigacion'];
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, info = '') => { R.push([n, !!c]); console.log(`${c ? 'OK   ' : 'FALLA'} ${n}${info ? ' · ' + info : ''}`); };
  const nueva = async (w = 390, sb = null, h = null) => {
    const c = await b.newContext({viewport: {width: w, height: h || (w < 700 ? 844 : 900)}, locale: 'es-AR', acceptDownloads: true}); const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(w + ': ' + e.message)); p.on('dialog', (d) => d.accept());
    await p.route(SB + '/**', sb || ((r) => r.abort()));
    return {c, p, ev: (f, a) => p.evaluate(f, a), ir: async (x) => { await p.evaluate((y) => { if (location.hash === '#' + y) ADX.rerender(); else location.hash = y; }, x); await p.waitForTimeout(450); }};
  };
  const medir = (p) => p.evaluate(() => {
    const W = document.documentElement.clientWidth, sobra = document.documentElement.scrollWidth - W;
    const chicos = [...document.querySelectorAll('#app .lbx a, #app .lbx button, #app .lbx select, #app .lbx label.btn')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43.5; }).map((x) => x.textContent.trim().slice(0, 20));
    const cortados = [...document.querySelectorAll('#app .lbx h1, #app .lbx h2, #app .lbx h3')].filter((x) => x.scrollWidth > x.clientWidth + 1).length;
    return {sobra, chicos, cortados};
  });

  /* ============ 1. sin servidor: EJEMPLO marcado, 10 apartados ============ */
  {
    const {c, p, ev, ir} = await nueva(390);
    await p.goto(BASE + '#admin-lab'); await p.waitForTimeout(2500);
    ok('L1 el área aparece en el menú único de AD Admin', (await p.locator('#app .acx-areas a[href="#admin-lab"]').count()) === 1);
    ok('L2 aviso permanente "LABORATORIO PRIVADO — MODELOS EXPERIMENTALES"', /LABORATORIO PRIVADO — MODELOS EXPERIMENTALES/.test(await p.locator('#app .lbx-sello').innerText()));
    ok('L3 sin servidor muestra un EJEMPLO marcado', (await p.locator('#app .acx-badge.ej').count()) >= 1 && (await ev(() => ADX.labMarcadores.estado().ejemplo)));
    ok('L4 tiene los 11 apartados (suma Marcador por partido)', (await p.locator('#app .lbx-sub a').count()) === SECC.length);
    let bien = 0;
    for (const s of SECC) { await ir('admin-lab/' + s); const t = await p.locator('#app .lbx').innerText(); if (/LABORATORIO PRIVADO/.test(t) && /EJEMPLO/.test(t) && (await p.locator('#app .lbx-sub a[aria-current="page"]').getAttribute('href')) === '#admin-lab/' + s) bien++; }
    ok('L5 cada apartado abre, marca su pestaña y conserva el aviso y el EJEMPLO', bien === SECC.length, `${bien}/${SECC.length}`);
    await ir('admin-lab/marcadores');
    ok('L6 el ejemplo muestra matrices de calor', (await p.locator('#app .lbx-calor').count()) >= 4);
    const sell = await ev(() => fetch('data/lab_marcadores/sellos.json').then((r) => r.text()).catch(() => ''));
    ok('L7 el repo público solo tiene huellas (sin matrices ni probabilidades)', sell.length > 0 && !/matrix_ppm|top5|p1x2|lambda/.test(sell), `${sell.length} bytes`);
    const js = await ev(() => fetch('lab-marcadores.js').then((r) => r.text()));
    ok('L8 el código público no trae datos reales del laboratorio', !/fd:5\d{5}|af:1\d{6}/.test(js));
    await c.close();
  }

  /* ============ 2. paquete real abierto en el navegador ============ */
  if (PAQ) {
    const {c, p, ev, ir} = await nueva(1440);
    await p.goto(BASE + '#admin-lab'); await p.waitForTimeout(2500);
    await ev((o) => ADX.labMarcadores.usar(o), PAQ); await p.waitForTimeout(300);
    ok('R1 con el paquete real desaparece el EJEMPLO y dice "Datos reales"', !(await ev(() => ADX.labMarcadores.estado().ejemplo)) && /Datos reales/.test(await p.locator('#app .acx-head').innerText()));
    await ir('admin-lab/marcadores');
    const n20 = await p.locator('#app .lbx-partido').count();
    ok('R2 la prueba de 20 muestra 20 partidos con matriz', n20 === 20 && (await p.locator('#app .lbx-partido .lbx-calor').count()) === 20, `${n20}`);
    const top = await p.locator('#app .lbx-partido').first().locator('.lbx-top li').count();
    ok('R3 cada partido trae los 5 marcadores más probables', top === 5);
    await p.selectOption('[data-lbxf="grupo"]', 'todos'); await p.waitForTimeout(400);
    const nc = await p.locator('#app .lbx-partido').count();
    ok('R4 la cohorte completa muestra más partidos que la prueba', nc > 20, `${nc}`);
    const liga = await p.locator('[data-lbxf="liga"] option').nth(1).getAttribute('value');
    await p.selectOption('[data-lbxf="liga"]', liga); await p.waitForTimeout(400);
    const nl = await p.locator('#app .lbx-partido').count(), ligas = await p.locator('#app .lbx-liga').allInnerTexts();
    ok('R5 el filtro por liga funciona', nl > 0 && nl < nc && ligas.every((x) => x.startsWith(ligas[0].split(' · ')[0])), `${liga}: ${nl}`);
    await p.selectOption('[data-lbxf="liga"]', ''); await p.waitForTimeout(300);
    await p.selectOption('[data-lbxf="modelo"]', 'H'); await p.waitForTimeout(300);
    ok('R6 el filtro por modelo funciona', (await p.locator('#app .lbx-partido').count()) > 0);
    await p.selectOption('[data-lbxf="liga"]', ''); await p.selectOption('[data-lbxf="modelo"]', 'B'); await p.selectOption('[data-lbxf="grupo"]', '20'); await p.waitForTimeout(300);
    const [d1] = await Promise.all([p.waitForEvent('download'), p.click('[data-lbxexp="csv"]')]);
    const csv = fs.readFileSync(await d1.path(), 'utf8');
    ok('R7 exporta CSV con todas las predicciones', csv.split('\n').length > 40 && /match,modelo,liga/.test(csv), `${csv.split('\n').length - 1} filas`);
    const [d2] = await Promise.all([p.waitForEvent('download'), p.click('[data-lbxexp="json"]')]);
    ok('R8 exporta JSON', /"backtest"/.test(fs.readFileSync(await d2.path(), 'utf8')));
    await ir('admin-lab/comparador');
    const filas = await p.locator('#app .lbx-t tbody tr').count();
    ok('R9 el comparador lista los 9 modelos con referencias', filas >= 9 && /Frecuencia de la liga/.test(await p.locator('#app').innerText()));
    await ir('admin-lab/historial');
    ok('R10 historial separa prospectivo de retrospectivo y dibuja la evolución', /Prospectivo/.test(await p.locator('#app').innerText()) && (await p.locator('#app .lbx-fig polyline').count()) === 3);
    await ir('admin-lab/calibracion');
    ok('R11 calibración con intervalos de Wilson', (await p.locator('#app .lbx-ic').count()) > 3);
    await ir('admin-lab/experimentos');
    ok('R12 experimentos muestra los criterios fijados antes y los 20 elegidos', /ANTES de conocer los resultados/.test(await p.locator('#app .lbx-pre').first().innerText()));
    const tx = await p.locator('#app').innerText();
    ok('R13 experimentos muestra Maher con decaimiento, otras pruebas y potencia (V14)', /Maher con decaimiento/.test(tx) && /Potencia/.test(tx));
    if (CAP) await p.locator('#app section.lbx-card').filter({hasText: 'Maher con decaimiento'}).screenshot({path: `${CAP}/lab_v14_maher_1440.png`});
    await ir('admin-lab/calibracion');
    const tc = await p.locator('#app').innerText();
    ok('R14 calibración muestra métricas V14 (RPS, Brier conjunto) y PIT', /RPS 1X2/.test(tc) && /PIT discreto/.test(tc));
    if (CAP) await p.locator('#app section.lbx-card').filter({hasText: 'RPS 1X2'}).screenshot({path: `${CAP}/lab_v14_metricas_1440.png`});
    await ir('admin-lab/calidad');
    ok('R15 calidad muestra la auditoría de datos y el Brier de producción', /Auditoría de los datos/.test(await p.locator('#app').innerText()) && /Brier del 1X2 de producción/.test(await p.locator('#app').innerText()));
    await ir('admin-lab/proximos'); const tp = await p.locator('#app').innerText();
    ok('R16 marcador por partido: cada próximo partido muestra el marcador más probable y su top 3', (await p.locator('#app .lbx-prox-top').count()) >= 10 && /marcador más probable/.test(tp) && /1 de cada 8/.test(tp) && /No es una recomendación de apuesta/.test(tp));
    { const box = p.locator('#app .lbx-elegi').first(); await box.locator('[data-lado="h"]').selectOption('2'); await box.locator('[data-lado="a"]').selectOption('1');
      const r = await box.locator('[data-lbxelr]').innerText(), api = await ev(() => { const x = (ADX.labMarcadores.partido({match: document.querySelector('[data-lbxel]').dataset.lbxel})); return x ? ADX.labMarcadores.pct({match: x.match}, 2, 1) : null; });
      if (CAP) await p.locator('#app .lbx-prox').first().screenshot({path: `${CAP}/lab_elegi_marcador.png`});
      ok('R17 "Elegí tu marcador": al elegir 2-1 muestra su % y coincide con ADX.labMarcadores.pct', /2-1/.test(r) && /%/.test(r) && api > 0 && r.includes((100 * api).toFixed(1).replace('.', ',')), r + ' · api ' + api); }
    await c.close();
  }

  /* ============ 3. permisos con servidor simulado ============ */
  const simular = (rol, llamadas) => async (r) => {
    const u = r.request().url(); llamadas.push(u.replace(SB, ''));
    const j = (x, s = 200) => r.fulfill({status: s, contentType: 'application/json', body: JSON.stringify(x)});
    if (u.includes('/auth/v1/settings')) return j({});
    if (u.includes('/auth/v1/token')) return j({access_token: 'a', refresh_token: 'b', expires_in: 3600, user: {id: 'u1', email: 'persona@ejemplo.com'}});
    if (u.includes('/auth/v1/user')) return j({id: 'u1', email: 'persona@ejemplo.com'});
    if (u.includes('perfil_fan')) return j([{fan_id: 'FAN #004211', nivel: 'Observador', alta: '2026-12-04T10:00:00Z', especialidades: []}]);
    if (u.includes('rol_usuario')) return j(rol ? [{rol}] : []);
    if (u.includes('rpc/lab_ultimo')) return (rol === 'admin' || rol === 'analista_interno') ? j({id: 1, huella: 'x', cargado: '2026-12-21T05:00:00Z', contenido: PAQ || {backtest: {tabla: []}, predicciones: [], generado: '2026-12-21T05:00:00Z'}}) : j({message: 'sin_permiso', code: '42501'}, 403);
    if (u.includes('rpc/mis_permisos')) return rol ? j({rol, divisiones: ['todas'], permisos: []}) : j({message: 'sin rol', code: '42501'}, 403);
    if (u.includes('rpc/')) return j([]);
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
    await ir('admin-lab'); await ir('admin-lab/marcadores');
    ok('S1 un usuario común no ve el laboratorio', /Sección no disponible/.test(await p.locator('#app').innerText()) && !(await p.$('#app .lbx')));
    ok('S2 sin rol ni siquiera se pide el laboratorio al servidor', !llamadas.some((u) => /lab_ultimo/.test(u)));
    await c.close();
  }
  {
    const {c, p, ir, llamadas} = await entrar('editor');
    await ir('admin-lab');
    ok('S3 un Editor no entra al laboratorio', /no tiene acceso al laboratorio/.test(await p.locator('#app').innerText()) && !llamadas.some((u) => /lab_ultimo/.test(u)));
    await c.close();
  }
  for (const rol of ['analista_interno', 'admin']) {
    const {c, p, ir, llamadas} = await entrar(rol);
    await ir('admin-lab'); await p.waitForTimeout(1200);
    ok(`S4 ${rol} recibe el laboratorio del servidor (función con rol verificado)`, llamadas.some((u) => /rpc\/lab_ultimo/.test(u)) && /servidor, con permiso verificado/.test(await p.locator('#app').innerText()));
    if (rol === 'admin') {
      // S5: con la sesión ya guardada, entrar DIRECTO a #admin-lab con un servidor de cuentas lento (2,5 s): tiene que terminar en datos reales
      const p2 = await c.newPage(), base = simular(rol, []);
      await p2.route(SB + '/**', async (r) => { if (r.request().url().includes('/auth/v1/settings')) await new Promise((res) => setTimeout(res, 2500)); return base(r); });
      await p2.goto(BASE + '#admin-lab'); await p2.waitForTimeout(800);
      const antes = await p2.locator('#app').innerText();
      await p2.waitForTimeout(5000);
      const despues = await p2.locator('#app').innerText();
      ok('S5 entrando directo con la cuenta lenta: primero "Conectando", después datos reales del servidor', /Conectando con el servidor de cuentas/.test(antes) && /servidor, con permiso verificado/.test(despues) && !/demostración/.test(despues));
      await p2.close();
    }
    await c.close();
  }

  /* ============ 4. responsive: sin desbordes, botones de 44 px, títulos sin cortar ============ */
  let fallas = [];
  for (const w of ANCHOS) {
    const {c, p, ev, ir} = await nueva(w);
    await p.goto(BASE + '#admin-lab'); await p.waitForTimeout(2200);
    if (PAQ) { await ev((o) => ADX.labMarcadores.usar(o), PAQ); await p.waitForTimeout(200); }
    for (const s of SECC) {
      await ir('admin-lab/' + s); const m = await medir(p);
      if (m.sobra > 1 || m.chicos.length || m.cortados) fallas.push(`${w}px ${s}: sobra ${m.sobra}, chicos ${m.chicos.slice(0, 3).join('|')}, cortados ${m.cortados}`);
      if (CAP && [390, 768, 1440].includes(w) && ['resumen', 'proximos', 'marcadores', 'comparador', 'calibracion', 'calidad', 'experimentos'].includes(s)) await p.screenshot({path: `${CAP}/lab_${s}_${w}.png`, fullPage: false});
    }
    await c.close();
  }
  ok(`V1 sin desbordes, botones ≥ 44 px y títulos completos en ${ANCHOS.length} anchos × 11 apartados`, !fallas.length, fallas.slice(0, 6).join(' ; '));
  /* horizontal en celular */
  {
    const {c, p, ev, ir} = await nueva(844, null, 390);
    await p.goto(BASE + '#admin-lab/marcadores'); await p.waitForTimeout(2200);
    if (PAQ) { await ev((o) => ADX.labMarcadores.usar(o), PAQ); await p.waitForTimeout(200); }
    const m = await medir(p); ok('V2 celular en horizontal (844×390) sin desbordes', m.sobra <= 1, JSON.stringify(m).slice(0, 120));
    await c.close();
  }
  /* rutas viejas de administración siguen abriendo */
  {
    const {c, p, ir} = await nueva(1280);
    await p.goto(BASE + '#admin-centro'); await p.waitForTimeout(2000); let bien = 0;
    for (const h of ['admin', 'admin-centro', 'admin-modelos', 'admin-registro', 'admin-datos', 'admin-analytics']) { await ir(h); if (await p.$('#app > .acx .acx-nav')) bien++; }
    ok('V3 no se rompió ninguna pantalla de administración existente', bien === 6, `${bien}/6`);
    await c.close();
  }
  ok('V4 sin errores de JavaScript', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  const f = R.filter((x) => !x[1]).length; console.log(`\n${R.length - f}/${R.length} OK`); process.exit(f ? 1 : 0);
})();
