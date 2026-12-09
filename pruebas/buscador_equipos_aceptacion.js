/* Pruebas del buscador de equipos (pedido de FAVIO, 9-dic-2026).
   Uso: node pruebas/buscador_equipos_aceptacion.js   (sirve los archivos del repo sin servidor; SHOT=carpeta guarda capturas) */
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOT = process.env.SHOT || '';
const MIME = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp'};
const R = []; const ok = (n, c, i = '') => { R.push(!!c); console.log((c ? 'OK    ' : 'FALLA ') + n + (i ? '  · ' + i : '')); };
async function pagina(b, opc) {
  const c = await b.newContext(Object.assign({locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires'}, opc)); const p = await c.newPage();
  await p.route('**/*', async r => { const u = new URL(r.request().url()); if (u.hostname !== 'ad.local') return r.abort();
    const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({status: 404, body: ''});
    r.fulfill({status: 200, body: fs.readFileSync(f), headers: {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}}); });
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://ad.local/index.html#inicio'); await p.waitForTimeout(3500); return p;
}
const ANCHOS = [[320, 640, 'celular chico'], [390, 844, 'iPhone'], [480, 900, 'Android grande'], [844, 390, 'celular horizontal'], [768, 1024, 'tablet'], [1024, 768, 'tablet horizontal'], [1200, 800, 'notebook chica'], [1280, 800, 'notebook'], [1440, 900, 'notebook grande'], [1920, 1080, 'monitor'], [2560, 1440, 'monitor 2K']];
(async () => {
  const b = await chromium.launch();
  for (const [w, h, n] of ANCHOS) {
    const p = await pagina(b, {viewport: {width: w, height: h}, hasTouch: w < 1100});
    const m = await p.evaluate(() => { const b = document.querySelector('header.top .bq-btn'); if (!b) return null; const r = b.getBoundingClientRect();
      const otros = [...document.querySelectorAll('header.top .marca > *')].filter(e => e !== b && e.offsetWidth).map(e => e.getBoundingClientRect());
      return {w: r.width, h: r.height, vis: r.right <= innerWidth + 0.5 && r.left >= 0, choca: otros.some(o => o.left < r.right - 1 && o.right > r.left + 1 && o.top < r.bottom - 1 && o.bottom > r.top + 1), desb: document.documentElement.scrollWidth > innerWidth + 1}; });
    ok(`${w}px ${n}: botón visible, ≥44 px, sin superponerse ni desbordar`, m && m.vis && m.w >= 44 && m.h >= 44 && !m.choca && !m.desb, JSON.stringify(m));
    const ini = await p.$('#app .bq-inicio input'); ok(`${w}px: caja "Buscá tu equipo" en el Inicio`, !!ini);
    await p.click('header.top .bq-btn'); await p.waitForTimeout(200);
    await p.keyboard.type('boca'); await p.waitForTimeout(250);
    const ops = await p.$$eval('.bq-panel .bq-op b', a => a.map(x => x.textContent));
    if (SHOT && [390, 768, 1280].includes(w)) await p.screenshot({path: `${SHOT}/buscador_${w}.png`});
    ok(`${w}px: escribir "boca" sugiere Boca Juniors`, /Boca/.test(ops[0] || ''), ops.slice(0, 3).join(', '));
    await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
    const hs = await p.evaluate(() => location.hash), pan = await p.evaluate(() => document.querySelector('.bq-panel').hidden);
    ok(`${w}px: Enter lleva al perfil del equipo y cierra el buscador`, /^#equipo-af-451/.test(hs) && pan, hs);
    ok(`${w}px: sin errores de JavaScript`, !p.errs.length, p.errs.slice(0, 2).join(' | '));
    await p.context().close();
  }
  const p = await pagina(b, {viewport: {width: 390, height: 844}, hasTouch: true});
  const casos = [['barca', /Barça|Barcelona/, /^#equipo-af-529/], ['REAL madrid', /Real Madrid/, /^#equipo-af-541/], ['river', /River/, /^#equipo-af-435/], ['manchester city', /Man(chester)? City/, /^#equipo-af-50\b/]];
  for (const [q, rx, rh] of casos) {
    await p.fill('#app .bq-inicio input', ''); await p.type('#app .bq-inicio input', q); await p.waitForTimeout(250);
    const o = await p.$('#app .bq-inicio .bq-op'); const t = o ? await o.innerText() : '';
    await o.click(); await p.waitForTimeout(1000); const hs = await p.evaluate(() => location.hash);
    ok(`Inicio: "${q}" → ${t.split('\n')[0]} (sin tildes ni mayúsculas)`, rx.test(t) && rh.test(hs), hs);
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForTimeout(900);
  }
  await p.type('#app .bq-inicio input', 'argentina'); await p.waitForTimeout(1500); await p.type('#app .bq-inicio input', ' ');
  await p.waitForTimeout(300); const sel = await p.$$eval('#app .bq-inicio .bq-op', a => a.map(x => [x.innerText.replace(/\n/g, ' | '), x.dataset.href]));
  ok('Selecciones: "argentina" ofrece la selección', sel.some(([t, h]) => /Selecci/.test(t) && /^#seleccion-/.test(h)), sel.slice(0, 3).map(x => x[0]).join(' / '));
  await p.fill('#app .bq-inicio input', 'zzqqx'); await p.waitForTimeout(250);
  const v = await p.$eval('#app .bq-inicio .bq-lista', e => e.innerText);
  ok('Sin resultados: mensaje claro y opción de buscar en toda la web', /No encontramos/.test(v) && /toda la web/.test(v));
  await p.press('#app .bq-inicio input', 'Enter'); await p.waitForTimeout(800);
  ok('Enter sin equipo lleva al buscador general (#buscar)', /^#buscar-zzqqx/.test(await p.evaluate(() => location.hash)));
  await p.evaluate(() => { location.hash = '#partidos'; }); await p.waitForTimeout(800); await p.keyboard.press('/'); await p.waitForTimeout(200);
  ok('Atajo "/" abre el buscador desde cualquier pantalla', await p.evaluate(() => !document.querySelector('.bq-panel').hidden && document.activeElement.closest('.bq-panel') != null));
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  ok('Escape cierra y devuelve el foco al botón', await p.evaluate(() => document.querySelector('.bq-panel').hidden && document.activeElement.classList.contains('bq-btn')));
  ok('Accesibilidad: combobox con listbox y etiqueta', await p.evaluate(() => { const i = document.querySelector('.bq-panel input'); return i.getAttribute('role') === 'combobox' && !!document.getElementById(i.getAttribute('aria-controls')) && !!i.closest('label').textContent.trim(); }));
  ok('Sin errores de JavaScript (recorrido)', !p.errs.length, p.errs.slice(0, 2).join(' | '));
  await b.close();
  const f = R.filter(x => !x).length; console.log(`\n${R.length - f} de ${R.length} controles OK`); process.exit(f ? 1 : 0);
})();
