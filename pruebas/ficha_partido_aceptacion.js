/* Pruebas de la ficha integral del partido (orden maestra de implementación, FAVIO 8-dic-2026, puntos 13, 20, 22 y 24).
   Usa la jornada de Champions del 8-dic como caso real: Barça - Man City (575415) y Villarreal - Sabah (575413, sin modelo).
   Uso: node pruebas/ficha_partido_aceptacion.js   (sirve los archivos del repo sin servidor; BASE=url para probar otra copia)
   Nota: los datos de API-Football (bajas, cuotas) salen de data/fichas_af.json; si ese archivo cambia, algunas cifras cambian,
   pero las pruebas solo miran que estén y que digan su fuente. */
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
const ir = async (p, h, ms = 600) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(ms); };
const tab = async (p, k) => { await p.click(`#app .tabs [data-tab="${k}"]`); await p.waitForTimeout(500); };
const texto = (p) => p.evaluate(() => document.getElementById('app').innerText);
(async () => {
  const b = await chromium.launch();
  const p = await pagina(b, {viewport: {width: 390, height: 844}}); await p.goto(BASE + '#partidos'); await p.waitForTimeout(3500);
  await ir(p, '#partido-575415', 1200);
  const T = await p.$$eval('#app .tabs [data-tab]', x => x.map(b => b.textContent.trim()));
  ok('1 la ficha tiene 14 pestañas en el orden pedido', T.join('|') === 'Resumen|Probabilidades|Goles|Córners|Tarjetas|Remates|Jugadores|Alineaciones|Lesiones|Historial|Enfrentamientos|Contexto|En vivo|Validación', T.join('|'));
  const K = await p.$$eval('#app .tabs [data-tab]', x => x.map(b => b.dataset.tab));
  let vacias = [];
  for (const k of K) { await tab(p, k); const sel = await p.$eval('#app .tabs [aria-selected="true"]', b => b.dataset.tab); const n = (await texto(p)).length; if (sel !== k || n < 600) vacias.push(k + ':' + n); }
  ok('1b cada pestaña abre y muestra contenido', !vacias.length, vacias.join(' '));
  ok('1c sin errores de JavaScript al recorrer las 14', !p.errs.length, p.errs.slice(0, 2).join(' | '));
  // 2. datos reales con fuente
  await tab(p, 'probabilidades'); let t = await texto(p);
  ok('2 Probabilidades: % AD, cuota teórica, cuota de la casa, % implícito, sin margen y diferencia en pp', /Cuota teórica AD/.test(t) && /Cuota de la casa/.test(t) && /% implícito bruto/.test(t) && /% sin margen/.test(t) && / pp/.test(t));
  ok('2b la cuota dice fuente, fecha y hora, y aclara que no es probabilidad estadística', /Fuente de la cuota: .+ vía API-Football, .+\d{2}:\d{2}/.test(t) && /no es una probabilidad estadística/.test(t));
  await tab(p, 'lesiones'); t = await texto(p);
  ok('2c Lesiones: bajas por equipo, del proveedor, en castellano', (await p.$$('#app .fp-bj li')).length > 0 && /API-Football/.test(t) && /Lesión/.test(t));
  await tab(p, 'alineaciones'); t = await texto(p);
  ok('2d Alineaciones antes de publicarse: pendiente con hora estimada y endpoint', /Pendiente/i.test(t) && /\/fixtures\/lineups/.test(t) && /una hora antes/.test(t));
  await tab(p, 'remates'); t = await texto(p);
  ok('2e Remates sin datos: pendiente y sin números inventados', /\/fixtures\/statistics/.test(t) && !(await p.$('#app .fp-st')));
  // 3. córners y tarjetas
  await tab(p, 'corners'); t = await texto(p);
  const lineas = await p.$$eval('#app .fp-mas table tbody tr', x => x.map(r => r.cells[0].textContent.trim()));
  ok('3 Córners: líneas de 0,5 a 20,5 (todas en "Ver todas")', lineas.length === 21 && lineas[0] === '0,5' && lineas[20] === '20,5', lineas.length + ' líneas');
  const mono = await p.$$eval('#app .fp-mas table tbody tr', x => x.map(r => parseFloat(r.cells[1].querySelector('b').textContent.replace(/[<>]/g, '').replace(',', '.'))));
  ok('3b el % de "más de" baja al subir la línea (nunca sube)', mono.every((v, i) => !i || v <= mono[i - 1] + 1e-9), mono.slice(0, 5).join(','));
  ok('3c Córners aclara su límite (promedio de liga, no distingue equipos)', /no distingue equipos/.test(t) && /estimación AD/.test(t));
  await tab(p, 'tarjetas'); t = await texto(p);
  ok('3d Tarjetas: líneas de amarillas y límite del cálculo', /amarillas/.test(t) && /No distingue equipos ni árbitro/.test(t));
  // 4. validación y contexto
  await tab(p, 'historico'); await p.waitForTimeout(2500); t = await texto(p);
  ok('4 Validación: casos, cumplidos y frecuencia real del tramo de cada %', /Cuando AD dijo entre/.test(t) && /casos y se cumplieron/.test(t) && /IC 95/.test(t));
  ok('4b Validación: las predicciones se congelan y no se corrigen después', /nunca se corrigen después/.test(t));
  await tab(p, 'contexto'); t = await texto(p);
  ok('4c Contexto: días de descanso y partidos en 14 días de cada equipo', /Días de descanso/.test(t) && /Partidos en 14 días/.test(t));
  // 4d. jugadores antes del partido (plantel 2026/27 + cuotas por jugador) y todos los mercados de la casa
  await ir(p, '#partido-575415', 900); await tab(p, 'jugadores'); t = await texto(p);
  ok('4d Jugadores: remates al arco por jugador con últimos 5 y 1+/2+/3+ AD', /Al arco por PJ/.test(t) && /Últimos 5/.test(t) && /1\+ AD/.test(t) && (await p.$$('#app .fp-u5')).length >= 10);
  const cuJ = await p.$$eval('#app .fp-jp td small', s => s.filter(x => /%$/.test(x.textContent)).length);
  ok('4e Jugadores: goleadores y remates totales con cuota por jugador de la casa y su % implícito', /Goleadores/.test(t) && /remates totales/i.test(t) && /Bet365/.test(t) && cuJ >= 10, cuJ + ' cuotas cruzadas');
  ok('4f Jugadores: tarjetas por jugador y método explicado (no es recomendación)', /Amonestado · AD/.test(t) && /Poisson/.test(t) && /No es una recomendación/.test(t));
  await tab(p, 'probabilidades'); t = await texto(p);
  const nM = await p.$$eval('#app details.fp-mk', d => d.length);
  ok('4g Probabilidades: todos los mercados de la casa, con fuente y hora', /Todos los mercados de la casa/.test(t) && nM >= 40, nM + ' mercados');
  // 5. enlaces viejos y partido sin modelo
  await ir(p, '#partido-575415/mercado', 900);
  ok('5 un enlace viejo (/mercado) abre la pestaña nueva que lo contiene', (await p.$eval('#app .tabs [aria-selected="true"]', b => b.dataset.tab)) === 'probabilidades');
  await ir(p, '#partido-575413', 900); await tab(p, 'corners'); t = await texto(p);
  ok('5b partido sin modelo (Villarreal - Sabah): no inventa córners', /no tiene estimación del modelo/.test(t));
  // 6. barra inferior y navegación
  const tb = await p.$$eval('#tabbar a', a => a.map(x => x.getAttribute('href') + '=' + x.textContent.trim()));
  ok('6 barra inferior: Inicio · Partidos · Simulador · Mis análisis · Perfil', tb.join() === '#inicio=Inicio,#partidos=Partidos,#jugada=Simulador,#analisis=Mis análisis,#cuenta=Perfil', tb.join());
  const menu = await p.$$eval('#side nav.ae-nav a', a => a.map(x => x.getAttribute('href')));
  ok('6b el público no ve el ingreso de administración', !menu.includes('#admin-usuarios') && !menu.some(h => /^#admin/.test(h || '')));
  // 7. iPhone (emulación): de la lista de Champions a la ficha, cambiar de pestaña y volver sin perder lo elegido
  const ip = await pagina(b, devices['iPhone 13']); await ip.goto(BASE + '#inicio'); await ip.waitForTimeout(3500);
  const fila = await ip.$('.ae-cl a[href="#partido-575415"], a[href^="#partido-575415"]');
  // La jornada del 8-dic ya no figura en Inicio: si la fila no está, se entra por el enlace (mismo camino del router).
  if (fila) { await fila.tap(); await ip.waitForTimeout(1200); } else { await ir(ip, '#partido-575415', 1200); }
  ok('7 iPhone: desde Inicio se entra a Barça - Man City' + (fila ? ' tocando la fila' : ' (por enlace: el partido ya no está en Inicio)'), /^#partido-575415/.test(new URL(ip.url()).hash), new URL(ip.url()).hash);
  await ip.tap('#app .tabs [data-tab="corners"]'); await ip.waitForTimeout(600);
  const enVista = await ip.$eval('#app .tabs [aria-selected="true"]', (b) => { const r = b.getBoundingClientRect(); return r.left >= -2 && r.right <= innerWidth + 2; });
  ok('7b iPhone: la pestaña elegida queda a la vista en la barra', enVista);
  await ip.goBack(); await ip.waitForTimeout(900);
  ok('7c iPhone: "atrás" vuelve a Inicio', /^#inicio/.test(new URL(ip.url()).hash), new URL(ip.url()).hash);
  ok('7d iPhone: sin errores de JavaScript', !ip.errs.length, ip.errs.slice(0, 2).join(' | '));
  // 8. sin desborde en las pestañas más cargadas
  const malos = [];
  for (const [w, h] of [[320, 640], [375, 667], [768, 1024], [1024, 768], [1440, 900], [2560, 1440], [844, 390]]) {
    const q = await pagina(b, {viewport: {width: w, height: h}}); await q.goto(BASE + '#partido-575415'); await q.waitForTimeout(2500);
    for (const k of ['probabilidades', 'corners', 'lesiones', 'contexto', 'historico']) { await tab(q, k); const d = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (d > 1) malos.push(`${w}px ${k} +${d}`); }
    await q.context().close();
  }
  ok('8 sin desborde horizontal de 320 a 2560 px y en horizontal', !malos.length, malos.join(', '));
  await b.close();
  const n = R.filter(Boolean).length; console.log(`\n${n}/${R.length} controles OK`); process.exit(n === R.length ? 0 : 1);
})();
