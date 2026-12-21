/* Armar la boleta sin captura en Mi banca > Mi capital (pedido de FAVIO, 21-dic-2026).
   Elegir partidos de hoy y los próximos 7 días, el mercado de cada selección y la cuota (precargada si ya la tenemos):
   el % AD y la cuota teórica tienen que salir del motor de Mi análisis (ADX.jugada.sels), simple y combinada.
   Uso: node pruebas/boleta_armar_aceptacion.js */
const {chromium, devices} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MIME = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const BASE = process.env.BASE || 'http://ad.local/index.html';
async function pagina(b, opc) {
  const c = await b.newContext(Object.assign({locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires'}, opc)); const p = await c.newPage();
  await p.route(/supabase\.co/, r => r.abort());
  if (!process.env.BASE) await p.route('**/*', async r => { const u = new URL(r.request().url()); if (u.hostname !== 'ad.local') return r.abort();
    const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({status: 404, body: ''});
    r.fulfill({status: 200, body: fs.readFileSync(f), headers: {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}}); });
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p;
}
const R = []; const ok = (n, c, i = '') => { R.push(!!c); console.log((c ? 'OK    ' : 'FALLA ') + n + (i ? '  · ' + i : '')); };
const SHOT = process.env.SHOT || '';
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const p = await pagina(b, {viewport: {width: w, height: 900}});
    await p.goto(BASE + '#portada'); await p.waitForFunction(() => window.ADX && ADX.S && ADX.S.P && ADX.S.P.length > 100 && ADX.boleta && ADX.jugada, null, {timeout: 30000});
    await p.evaluate(() => { localStorage.clear(); ADX.S.cfg.sesion = {alias: 'Prueba', t: Date.now()}; ADX.S.cfg.mayor18 = true; location.hash = '#banca'; }); await p.waitForTimeout(1200);
    if (await p.locator('[data-bkform="cfg"] input[name=inicial]').count()) { await p.fill('[data-bkform="cfg"] input[name=inicial]', '100000'); await p.click('[data-bkform="cfg"] button[type=submit]'); await p.waitForTimeout(600); }
    ok(`${w}px: el botón para armar la boleta está en Cargar una boleta`, await p.locator('#mi-capital [data-bolarmar]').count() === 1);
    await p.click('[data-bolarmar]'); await p.waitForTimeout(300);
    const ops = await p.$$eval('[data-boladd] option', (o) => o.map((x) => x.value).filter(Boolean));
    const lista = await p.evaluate((ids) => ids.every((id) => { const q = ADX.S.byId.get(Number(id)); return q && q.m && Date.parse(q.f) > Date.now() && Date.parse(q.f) < Date.now() + 7.01 * 864e5; }), ops);
    ok(`${w}px: lista partidos por jugarse en los próximos 7 días, con modelo`, ops.length > 1 && lista, ops.length + ' partidos');
    /* uno con cuotas guardadas, si hay */
    const conC = await p.evaluate((ids) => ids.find((id) => { try { const ia = ADX.idApiDeBase(Number(id)), f = ia && ADX.fichaAF(ia); return f && f.cuotas && f.cuotas.m && f.cuotas.m['k|0'] > 1; } catch (e) { return false; } }) || null, ops);
    await p.selectOption('[data-boladd]', conC || ops[0]); await p.waitForTimeout(250);
    await p.selectOption('[data-bolcod="0.0"]', 'k|0'); await p.waitForTimeout(250);
    if (conC) { const r = await p.evaluate((id) => { const ia = ADX.idApiDeBase(Number(id)); return {esp: ADX.fichaAF(ia).cuotas.m['k|0'], val: Number(document.querySelector('[data-bolcuota="0.0"]').value)}; }, conC); ok(`${w}px: la cuota disponible se completa sola`, Math.abs(r.esp - r.val) < 1e-9, `${r.val}`); }
    else { await p.fill('[data-bolcuota="0.0"]', '2.1'); await p.dispatchEvent('[data-bolcuota="0.0"]', 'change'); await p.waitForTimeout(200); }
    const simple = await p.evaluate(() => { const d = ADX.S.ui.bol.d, C = ADX.boleta.calcular(d), q = ADX.S.byId.get(Number(d.partidos[0].id)); return {t: C.total, m: q.m.p1, txt: document.querySelector('.bol-tot').innerText}; });
    ok(`${w}px: simple: el % AD es el 1X2 de producción y muestra la cuota teórica`, Math.abs(simple.t - simple.m) < 0.002 && /cuota teórica/.test(simple.txt), `${(100 * simple.t).toFixed(1)} %`);
    const otro = (await p.$$eval('[data-boladd] option', (o) => o.map((x) => x.value).filter(Boolean)))[0];
    await p.selectOption('[data-boladd]', otro); await p.waitForTimeout(250);
    await p.selectOption('[data-bolcod="1.0"]', 'g|T:o:2.5'); await p.waitForTimeout(250);
    await p.fill('[data-bolcuota="1.0"]', '1.8'); await p.dispatchEvent('[data-bolcuota="1.0"]', 'change'); await p.waitForTimeout(250);
    await p.click('[data-bolsel="1"]'); await p.waitForTimeout(200); await p.selectOption('[data-bolcod="1.1"]', 'g|btts'); await p.waitForTimeout(250);
    const comb = await p.evaluate(() => { const d = ADX.S.ui.bol.d, C = ADX.boleta.calcular(d), J = ADX.jugada, q2 = ADX.S.byId.get(Number(d.partidos[1].id));
      const x = {id: q2.id, t: '', l: String(q2.l), v: String(q2.v), k: -1, g: 'T:o:2.5&btts', co: '', c1: '', c2: '', am: '', cl: '', cv: '', yl: '', yv: '', off: []};
      return {total: C.total, prod: C.res[0].conj * C.res[1].conj, j2: J.sels(x).J, c2: C.res[1].conj, ov: document.documentElement.scrollWidth > innerWidth + 1}; });
    ok(`${w}px: combinada: conjunta del partido con el motor de Mi análisis y total = producto de partidos`, Math.abs(comb.c2 - comb.j2) < 1e-9 && Math.abs(comb.total - comb.prod) < 1e-9, `${(100 * comb.total).toFixed(1)} %`);
    ok(`${w}px: sin desborde de la página`, !comb.ov);
    if (SHOT) await p.locator('#bol-rev').screenshot({path: `${SHOT}/boleta_armar_${w}.png`});
    if (!conC) { /* sin cuota del partido 2 selección 2: se completa */ }
    await p.fill('[data-bolcuota="1.1"]', '1.9'); await p.dispatchEvent('[data-bolcuota="1.1"]', 'change');
    await p.fill('[data-bolimp]', '1000'); await p.dispatchEvent('[data-bolimp]', 'change'); await p.click('[data-bolok]'); await p.waitForTimeout(500);
    const reg = await p.evaluate(() => { const R = ADX.banca.leer().reg, x = R[R.length - 1]; return x ? {nota: x.nota, cuota: Number(x.cuota), prob: Number(x.prob), n: R.length, bol: !!ADX.S.ui.bol} : null; });
    ok(`${w}px: se agrega a Mi banca con su % AD y su cuota`, reg && reg.n === 1 && /Armada/.test(reg.nota) && reg.cuota > 1 && Math.abs(reg.prob - Math.round(1000 * comb.total) / 10) < 0.051 && !reg.bol, JSON.stringify(reg));
    ok(`${w}px: sin errores de JavaScript`, p.errs.length === 0, p.errs.slice(0, 2).join(' | '));
    await p.close();
  }
  await b.close();
  const f = R.filter((x) => !x).length; console.log(`\n${R.length - f} OK, ${f} fallas`); process.exit(f ? 1 : 0);
})();
