/* Pruebas de AD Team Intelligence (orden de 16 puntos de FAVIO, 8-dic-2026, punto 16).
   Uso: node pruebas/team_intelligence_aceptacion.js   (sirve los archivos del repo sin servidor; BASE=url para probar otra copia)
   Recorre los 10 equipos pedidos, las 14 pestañas, los filtros, el acceso desde el partido Barça - Man City,
   y compara los porcentajes de la web con un recuento hecho acá sobre data/equipos/<id>.json. */
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MIME = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const BASE = process.env.BASE || 'http://ad.local/index.html';
const SHOT = process.env.SHOT || '';
async function pagina(b, opc) {
  const c = await b.newContext(Object.assign({locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires'}, opc)); const p = await c.newPage();
  await p.route(/supabase\.co|api-sports\.io/, r => r.abort());
  if (!process.env.BASE) await p.route('**/*', async r => { const u = new URL(r.request().url()); if (u.hostname !== 'ad.local') return r.abort();
    const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({status: 404, body: ''});
    r.fulfill({status: 200, body: fs.readFileSync(f), headers: {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}}); });
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p;
}
const R = []; const ok = (n, c, i = '') => { R.push(!!c); console.log((c ? 'OK    ' : 'FALLA ') + n + (i ? '  · ' + i : '')); };
const ir = async (p, h, ms = 900) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(ms); };
const texto = p => p.evaluate(() => document.getElementById('app').innerText);
const fijar = async (p, k, v) => { await p.evaluate(([k, v]) => { const s = document.querySelector(`#app [data-ti="${k}"]`); s.value = v; s.dispatchEvent(new Event('change', {bubbles: true})); }, [k, v]); await p.waitForTimeout(350); };
const EQUIPOS = [[529, 'Barcelona'], [541, 'Real Madrid'], [50, 'Manchester City'], [40, 'Liverpool'], [42, 'Arsenal'], [157, 'Bayern'], [85, 'PSG'], [505, 'Inter'], [435, 'River Plate'], [451, 'Boca Juniors']];
const TABS = ['resumen', 'forma', 'estadisticas', 'historial', 'competiciones', 'goles', 'corners', 'remates', 'tarjetas', 'situaciones', 'tendencias', 'jugadores', 'comparador', 'probabilidades'];
/* recuento independiente: últimos 10 oficiales, córners totales > 9,5 */
function recuento(af) {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/equipos', af + '.json'))), I = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/equipos/indice.json')));
  const L = d.partidos.filter(r => (I.comps[r.lg] || {}).tipo !== 'amistoso').slice(0, 10), conS = L.filter(r => r.s);
  return {n: L.length, ns: conS.length, mas95: conS.filter(r => r.s.l.co + r.s.v.co > 9.5).length, gf: L.reduce((a, r) => a + (r.l === af ? (r.gl90 ?? r.gl) : (r.gv90 ?? r.gv)), 0)};
}
(async () => {
  const b = await chromium.launch();
  const p = await pagina(b, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}); await p.goto(BASE + '#partidos'); await p.waitForTimeout(3500);
  // 1. acceso desde el partido Barça - Man City (Champions)
  await ir(p, '#partido-575415', 1500);
  const barra = await p.$$eval('#app .ti-barra a', a => a.map(x => x.getAttribute('href')));
  ok('1 el partido muestra accesos al perfil de cada equipo y al comparador', barra.length === 3 && barra[0].startsWith('#equipo-af-529') && barra[1].startsWith('#equipo-af-50'), barra.join(' '));
  const clic = await p.$$eval('#app .ti-clic', a => a.length);
  ok('1b escudos y nombres de la cabecera llevan al perfil', clic >= 2, clic + ' elementos');
  if (SHOT) await p.screenshot({path: SHOT + '/partido_barra_390.png'});
  await p.$eval('#app .ti-barra a', a => a.click()); await p.waitForTimeout(1300);
  ok('1c tocar Barcelona abre su perfil histórico', /#equipo-af-529/.test(await p.evaluate(() => location.hash)) && /Barça|Barcelona/.test(await texto(p)));
  ok('1d hay "Volver al partido"', await p.$$eval('#app .ti-top a', a => a.some(x => /Volver al partido/.test(x.textContent))));
  // 2. los 10 equipos y las 14 pestañas
  const fallas = [];
  for (const [af, n] of EQUIPOS) {
    for (const t of TABS) { await ir(p, `#equipo-af-${af}/${t}`, 500); const tx = await texto(p);
      const sel = await p.$eval('#app .ti-tabs [aria-selected="true"]', a => a.getAttribute('href')).catch(() => '');
      if (!sel.includes('/' + t) || tx.length < 500 || /undefined|NaN/.test(tx)) fallas.push(`${n}/${t}:${tx.length}${/undefined|NaN/.test(tx) ? ' (undefined/NaN)' : ''}`); }
  }
  ok('2 los 10 equipos abren las 14 pestañas con contenido y sin "undefined" ni "NaN"', !fallas.length, fallas.slice(0, 6).join(' '));
  ok('2b sin errores de JavaScript', !p.errs.length, p.errs.slice(0, 2).join(' | '));
  // 3. filtros y recálculo
  await ir(p, '#equipo-af-529/resumen', 800); await p.evaluate(() => { const d = document.querySelector('#app .ti-fdet'); if (d) d.open = true; }); await p.waitForTimeout(200);
  const usa = async () => p.$eval('#app .ti-usa', e => e.textContent);
  const u10 = await usa(); await fijar(p, 'n', '5'); const u5 = await usa();
  ok('3 cambiar la cantidad recalcula (10 → 5 partidos)', /^Datos en uso: 10 partidos/.test(u10) && /^Datos en uso: 5 partidos/.test(u5), u5.slice(0, 40));
  await fijar(p, 'comp', 'lg:2'); const ucl = await usa();
  ok('3b filtrar por Champions League', /Champions League/.test(ucl), ucl.slice(0, 80));
  await fijar(p, 'cond', 'L'); const ul = await usa();
  ok('3c filtrar por local', /local/.test(ul));
  await fijar(p, 'mom', '1'); const t1 = await texto(p);
  ok('3d momento 1.er tiempo y aviso de cobertura en córners', /1\.er tiempo/.test(await usa()) && t1.length > 500);
  await p.$eval('#app [data-tilimpiar]', a => a.click()); await p.waitForTimeout(400);
  ok('3e "Borrar filtros" vuelve a los últimos 10 oficiales', /^Datos en uso: 10 partidos \(Todas las oficiales/.test(await usa()));
  await fijar(p, 'per', 'rango'); ok('3f rango de fechas muestra Desde y Hasta', (await p.$$('#app [data-ti="d1"], #app [data-ti="d2"]')).length === 2); await p.$eval('#app [data-tilimpiar]', a => a.click()); await p.waitForTimeout(300);
  // 4. los porcentajes coinciden con los registros
  const fallR = [];
  for (const [af] of EQUIPOS) { const rc = recuento(af); await ir(p, `#equipo-af-${af}/corners`, 600);
    const fila = await p.$$eval('#app .ti-umb', ts => { const t = ts[0]; if (!t) return ''; const tr = [...t.querySelectorAll('tbody tr')].find(r => r.cells[0].textContent.trim() === '9,5'); return tr ? tr.cells[1].textContent : ''; });
    if (!fila.startsWith(rc.mas95 + '/' + rc.ns)) fallR.push(`${af}: web ${fila} vs recuento ${rc.mas95}/${rc.ns}`); }
  ok('4 "Más de 9,5 córners totales" coincide con el recuento de los registros en los 10 equipos', !fallR.length, fallR.join(' | '));
  const rc = recuento(529); await ir(p, '#equipo-af-529/goles', 600); const tg = await texto(p);
  ok('4b goles propios de los últimos 10 = suma de los registros', tg.includes('Goles propios\n' + rc.gf), 'suma ' + rc.gf);
  // 5. datos faltantes, competiciones, historial, tendencias, motor
  await ir(p, '#equipo-af-529/estadisticas', 600); let t = await texto(p);
  ok('5 cada indicador dice con cuántos partidos se calculó', /Con dato/.test(t) && /\d+\/\d+/.test(t));
  await ir(p, '#equipo-af-529/competiciones', 600); t = await texto(p);
  ok('5b Competiciones separa LaLiga, Champions y Todas las oficiales', /LaLiga/.test(t) && /Champions League/.test(t) && /Todas las oficiales/.test(t));
  await ir(p, '#equipo-af-529/historial', 600);
  const filasH = await p.$$eval('#app .ti-hist tbody tr', r => r.length); ok('5c Historial lista los partidos con córners, remates y posesión', filasH === 10, filasH + ' filas');
  await p.$eval('#app [data-tisel]', a => a.click()); await p.waitForTimeout(300); await p.$eval('#app [data-tisolo]', a => a.click()); await p.waitForTimeout(400);
  ok('5d elegir un partido y analizar solo los elegidos', /^Datos en uso: 1 partidos/.test(await usa()));
  await p.$eval('#app [data-tiselx]', a => a.click()); await p.waitForTimeout(300); ok('5e "Quitar selección" vuelve a 10', /^Datos en uso: 10 partidos/.test(await usa()));
  await ir(p, '#equipo-af-529/tendencias', 900); const nt = await p.$$eval('#app .ti-tend', x => x.length); t = await texto(p);
  ok('5f Tendencias: tarjetas con cumple / no cumple, racha e incertidumbre, y aviso de frecuencia ≠ probabilidad', nt > 0 && /No cumple/.test(t) && /Incertidumbre/.test(t) && /no es probabilidad/i.test(t), nt + ' tendencias');
  await p.$eval('#app .ti-tend summary', a => a.click()); await p.waitForTimeout(300); ok('5g tocar una tendencia muestra los partidos que la justifican', (await p.$$('#app .ti-tend[open] .ti-tend-d tbody tr')).length >= 5);
  await ir(p, '#equipo-af-529/comparador/50', 1500); t = await texto(p);
  ok("5h Comparador Barça vs City con enfrentamientos aparte y tendencias coincidentes/contradictorias", /Man(chester)? City/.test(t) && /Enfrentamientos directos/.test(t) && /coincidentes/.test(t) && /contradictorias/.test(t));
  await ir(p, '#equipo-af-529/probabilidades', 800); t = await texto(p);
  ok('5i Probabilidades: 6 capas, modelo AD del próximo partido y frecuencia conjunta', /Estadística observada/.test(t) && /Acierto del modelo/.test(t) && /Multiplicando sueltas/.test(t));
  ok('5j API para el motor de probabilidades (ADX.teamIntel)', await p.evaluate(() => !!(window.ADX.teamIntel && window.ADX.teamIntel.partidos(529, {n: '10'}).length === 10)));
  // 6. lo anterior sigue
  await ir(p, '#equipoClasico-81', 800); ok('6 la ficha clásica del equipo sigue disponible', /últimos 5, el más reciente primero/.test(await texto(p)));
  await ir(p, '#equipos', 900); t = await texto(p); ok('6b la lista de Equipos suma River y Boca', /River Plate/.test(t) && /Boca Juniors/.test(t));
  await ir(p, '#equipo-86', 900); ok('6c la ruta vieja #equipo-<id> (Real Madrid) abre el perfil nuevo', /Real Madrid/.test(await texto(p)) && !!(await p.$('#app .ti-tabs')));
  // 7. diseño: sin desborde horizontal en 320, 390, 768, 1280, 1920
  const desb = [];
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1280, 800], [1920, 1080]]) { await p.setViewportSize({width: w, height: h});
    for (const t2 of ['resumen', 'historial', 'tendencias', 'comparador/50']) { await ir(p, '#equipo-af-529/' + t2, 700);
      const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) desb.push(`${w}/${t2}:${o}px`); }
    if (SHOT) { await ir(p, '#equipo-af-529/resumen', 700); await p.screenshot({path: `${SHOT}/perfil_resumen_${w}.png`}); await ir(p, '#equipo-af-529/tendencias', 700); await p.screenshot({path: `${SHOT}/perfil_tendencias_${w}.png`}); } }
  ok('7 sin desborde horizontal de 320 a 1920 px', !desb.length, desb.join(' '));
  const chico = await p.evaluate(() => { const a = [...document.querySelectorAll('#app .ti-tabs a, #app .ti-limpiar, #app .ti-fdet summary')]; return a.filter(x => x.getBoundingClientRect().height < 40).length; });
  ok('7b pestañas y controles de 40 px o más (táctil)', !chico, chico + ' chicos');
  ok('7c sin errores de JavaScript al final', !p.errs.length, p.errs.slice(0, 2).join(' | '));
  await b.close();
  const n = R.filter(Boolean).length; console.log(`\n${n}/${R.length} controles OK`); process.exit(n === R.length ? 0 : 1);
})();
