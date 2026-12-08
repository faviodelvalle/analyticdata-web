/* Pruebas de la estructura (orden de FAVIO 8-dic-2026): portada en árbol 1-2-3, menú de AD Analytics por grupos,
   navegación entre divisiones, modo invitado y que nada se desborde de 320 a 2560 px.
   Uso: node pruebas/estructura_aceptacion.js   (sirve los archivos del repo sin levantar servidor; BASE=url para probar otra copia) */
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MIME = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const BASE = process.env.BASE || 'http://ad.local/index.html';
async function pagina(b, w, h) {
  const c = await b.newContext({viewport: {width: w, height: h}, locale: 'es-AR'}); const p = await c.newPage();
  await p.route(/supabase\.co/, r => r.abort());
  if (!process.env.BASE) await p.route('**/*', async r => { const u = new URL(r.request().url()); if (u.hostname !== 'ad.local') return r.abort();
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({status: 404, body: ''});
    r.fulfill({status: 200, body: fs.readFileSync(f), headers: {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}}); });
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p;
}
const R = []; const ok = (n, c, i = '') => { R.push(!!c); console.log((c ? 'OK    ' : 'FALLA ') + n + (i ? '  · ' + i : '')); };
const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(450); };
(async () => {
  const b = await chromium.launch();
  const p = await pagina(b, 390, 844); await p.goto(BASE); await p.waitForTimeout(2500);
  // 1. portada
  const ramas = await p.$$eval('.ae-ramas > li a', a => a.map(x => x.getAttribute('href')));
  ok('1 portada con tres ramas 1-2-3', ramas.join() === '#inicio,#tactical,#creator', ramas.join());
  ok('1b DataBank como infraestructura, no como división', await p.evaluate(() => !!document.querySelector('.ae-db') && document.querySelectorAll('.ae-ramas>li').length === 3));
  ok('1c qué nos diferencia y metodología', await p.evaluate(() => document.querySelectorAll('.ae-card').length === 4 && document.querySelectorAll('.ae-met li').length === 4));
  ok('1d la portada anterior sigue en #portada-detalle', await p.evaluate(async () => { location.hash = '#portada-detalle'; await new Promise(r => setTimeout(r, 500)); return !!document.querySelector('#app .lp') && !document.querySelector('.ae-home'); }));
  // 2. AD Analytics
  await ir(p, '#inicio');
  const grupos = await p.$$eval('#side .ae-gt', g => g.map(x => x.textContent));
  ok('2 menú de Analytics en 4 grupos', grupos.join('|') === 'Explorar|Analizar|Mi espacio|Cuenta', grupos.join('|'));
  const cuenta = await p.$$eval('#side .ae-g:last-child a', a => a.map(x => x.getAttribute('href')).join());
  ok('2b perfil y planes dentro de Analytics; el público no ve el ingreso de administración', /#perfil/.test(cuenta) && !/#admin-usuarios/.test(cuenta) && /#planes/.test(cuenta), cuenta);
  const tb = await p.$$eval('#tabbar > a', a => a.map(x => x.getAttribute('href')).join());
  ok('2c barra inferior (orden 8-dic 12:04): Inicio, Partidos, Simulador, Mis análisis, Perfil', tb === '#inicio,#partidos,#jugada,#analisis,#cuenta', tb);
  await p.click('#btnMenu'); await p.waitForTimeout(300);
  ok('2d el botón de menú abre todas las secciones', await p.evaluate(() => document.getElementById('side').classList.contains('open')));
  await p.click('#side .ae-volver'); await p.waitForTimeout(500);
  ok('2e desde el menú se vuelve a la portada', await p.evaluate(() => !!document.querySelector('.ae-home')));
  await ir(p, '#inicio');
  ok('2f accesos rápidos: simulador, importar y mi panel', await p.evaluate(() => [...document.querySelectorAll('.ae-ac')].map(a => a.getAttribute('href')).join() === '#jugada,#jugada,#cuenta'));
  const cl = await p.evaluate(() => [document.querySelectorAll('.ae-cl .ae-pt').length, ADX.S.P.filter(x => x.c === 'CL' && Math.abs(new Date(x.f) - Date.now()) < 5 * 864e5).length]);
  ok('2g Champions League de la jornada en el inicio', cl[0] > 0, `${cl[0]} partidos en pantalla`);
  // 3. navegación entre divisiones y atrás/adelante
  await ir(p, '#partidos'); await ir(p, '#tactical');
  ok('3 desde Tactical se ve el selector de divisiones', await p.evaluate(() => !!document.querySelector('.dv2-sel a[href="#inicio"]') || !!document.querySelector('.dv2-bar a[href="#inicio"]')));
  await p.goBack(); await p.waitForTimeout(500);
  ok('3b atrás vuelve a Partidos', await p.evaluate(() => location.hash === '#partidos'));
  await p.goForward(); await p.waitForTimeout(500);
  ok('3c adelante vuelve a Tactical', await p.evaluate(() => location.hash === '#tactical'));
  // 4. invitado
  await ir(p, '#jugada');
  ok('4 invitado usa Mi análisis', await p.evaluate(() => !!document.querySelector('.cv2-invitado') && !document.querySelector('.cv2-puerta')));
  await ir(p, '#banca');
  ok('4b Mi banca sigue pidiendo perfil', await p.evaluate(() => !!document.querySelector('.cv2-puerta')));
  ok('4c sin errores de JavaScript', !p.errs.length, p.errs.join(' | '));
  // 5. sin desbordes horizontales
  const fallas = [];
  for (const [w, h] of [[320, 640], [375, 812], [390, 844], [480, 900], [768, 1024], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [844, 390]]) {
    const q = await pagina(b, w, h); await q.goto(BASE + '#portada'); await q.waitForTimeout(1800);
    for (const r of ['#portada', '#inicio', '#jugada']) { await ir(q, r); const x = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 1) fallas.push(`${w}px ${r} +${x}`); }
    await q.context().close();
  }
  ok('5 sin desborde horizontal de 320 a 2560 px y en horizontal', !fallas.length, fallas.join(', '));
  await b.close();
  console.log(`\n${R.filter(Boolean).length}/${R.length} controles OK`); process.exit(R.every(Boolean) ? 0 : 1);
})();
