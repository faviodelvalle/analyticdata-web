/* Planes V8 (19-dic-2026; AD Gratis y AD Pro desde el 31-dic): beta gratuita, precios sin definir, ahorro calculado, moneda por mercado sin convertir,
   ningún botón de pago activo ni llamada a una pasarela, la página anterior se conserva y Mi cuenta muestra el plan.
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/planes_v8_aceptacion.js */
const {chromium} = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8777', ANCHOS = (process.env.ANCHOS || '320,390,768,1440').split(',').map(Number);
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const PASARELAS = /mercadopago|stripe|paypal|checkout|pagos?\.|payment/i;
(async () => {
  const b = await chromium.launch();
  for (const w of ANCHOS) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = [], pedidos = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('request', (r) => pedidos.push(r.url()));
    await p.goto(BASE + '/#planes'); await p.waitForTimeout(4500);
    const r = await p.evaluate(() => ({h1: document.querySelector('.pl h1') && document.querySelector('.pl h1').textContent, beta: !!document.querySelector('.pl-beta'),
      pro: document.querySelector('[aria-label="AD Pro"] .pl-p').textContent.trim(), act: [...document.querySelectorAll('.pl button:not([disabled])')].filter((x) => /pag|compr|suscrib|checkout/i.test(x.textContent)).length,
      ant: !!document.querySelector('.pl-ant'), form: document.querySelectorAll('.pl form, .pl input[type=tel], .pl input[autocomplete^="cc-"]').length}));
    chk(r.h1 === 'Planes' && r.beta, `${w}: página Planes con aviso de beta gratuita`);
    chk(/por definir/i.test(r.pro), `${w}: AD Pro sin precio publicado "${r.pro}"`);
    chk(await p.evaluate(() => [...document.querySelectorAll('[data-pl-meses]')].map((e) => e.dataset.plMeses).join()) === '1,3,6,12', `${w}: plazos de 1, 3, 6 y 12 meses`);
    chk(await p.evaluate(() => ['AD Gratis', 'AD Plus', 'AD Pro', 'AD API'].every((x) => document.querySelector(`[aria-label="${x}"]`)) && /Sin anuncios/.test(document.querySelector('[aria-label="AD Pro"]').innerText) && ADX.planes.catalogo().publicidad === false && ADX.planes.catalogo().cobros === false), `${w}: los cuatro niveles a la vista, cobros y publicidad apagados`);
    /* la cuenta del ahorro se prueba con precios INVENTADOS, solo en memoria */
    await p.evaluate(() => { const c = ADX.planes.catalogo(); for (const [m, v] of [[1, 1900], [3, 4900], [12, 17900]]) c.precios.push({plan: 'pro', mercado: 'GLOBAL', moneda: 'USD', meses: m, monto_menor: v}); c.precios.push({plan: 'plus', mercado: 'GLOBAL', moneda: 'USD', meses: 1, monto_menor: 1000}); c.descuentos[6] = 25; });
    chk(r.act === 0 && r.form === 0, `${w}: ningún botón de pago activo ni campo de tarjeta`);
    chk(r.ant, `${w}: la página anterior de planes sigue (desplegable)`);
    await p.$eval('[data-pl-meses="3"]', (e) => e.click()); await p.waitForTimeout(300);
    const t3 = await p.evaluate(() => document.querySelector('[aria-label="AD Pro"]').innerText);
    chk(/USD 49/.test(t3) && /14,04 %/.test(t3), `${w}: trimestral USD 49 con ahorro 14,04 %`);
    await p.$eval('[data-pl-meses="6"]', (e) => e.click()); await p.waitForTimeout(300); const t6 = await p.evaluate(() => [document.querySelector('[aria-label="AD Plus"]').innerText, document.querySelector('[aria-label="AD Pro"]').innerText]);
    chk(/USD 45/.test(t6[0]) && /25 %/.test(t6[0]), `${w}: Plus de 6 meses calculado con el descuento, USD 45 y 25 % menos`);
    await p.$eval('[data-pl-meses="12"]', (e) => e.click()); await p.waitForTimeout(300);
    const t12 = await p.evaluate(() => document.querySelector('[aria-label="AD Pro"]').innerText);
    chk(/USD 179/.test(t12) && /21,49 %/.test(t12), `${w}: anual USD 179 con ahorro 21,49 %`);
    await p.selectOption('[data-pl-mercado]', 'AR'); await p.waitForTimeout(300);
    const ta = await p.evaluate(() => document.querySelector('[aria-label="AD Pro"]').innerText);
    chk(/por definir/.test(ta) && !/USD/.test(ta) && !/ahorro/i.test(ta), `${w}: Argentina sin precio no muestra dólares ni ahorro inventado`);
    await p.selectOption('[data-pl-mercado]', 'GLOBAL'); await p.$eval('[data-pl-meses="1"]', (e) => e.click()); await p.waitForTimeout(300);
    chk(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: sin desborde`);
    const tam = await p.evaluate(() => Math.min(...[...document.querySelectorAll('.pl [data-pl-meses], .pl [data-pl-mercado]')].map((e) => e.getBoundingClientRect().height)));
    chk(tam >= 44, `${w}: controles de 44 px o más (${tam})`);
    if (w === 390 || w === 1440) await p.screenshot({path: `/tmp/pl${w}.png`, fullPage: w === 390});
    await p.goto(BASE + '/#cuenta'); await p.waitForTimeout(2500);
    chk(await p.evaluate(() => !!document.querySelector('.pl-cuenta a[href="#planes"]')), `${w}: Mi cuenta muestra el plan y enlaza a Planes`);
    chk(!pedidos.some((u) => PASARELAS.test(u)), `${w}: 0 llamadas a pasarelas de pago`);
    if (w === 390) {
      const u = await p.evaluate(() => { const P = window.ADX.planes; let e = 0; try { P.ahorro(1900.5, 4900, 3); } catch (x) { e++; } return [P.ahorro(1900, 4900, 3), P.ahorro(1900, 17900, 12), P.ahorro(1900.5, 4900, 3), P.ahorro(0, 4900, 3), P.monto({moneda: 'PYG', monto_menor: 150000}), P.monto({moneda: 'USD', monto_menor: null})]; });
      chk(u[0] === 14.04 && u[1] === 21.49 && u[2] === null && u[3] === null, `ahorro calculado y precios inválidos rechazados (${u.slice(0, 4).join(', ')})`);
      chk(/^PYG 150\.000$/.test(u[4]) && u[5] === null, `guaraníes sin decimales inventados ("${u[4]}") y sin monto = null`);
    }
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
