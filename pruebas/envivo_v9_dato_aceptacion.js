/* En vivo V9 (CH-058, CH-060, CH-061): ficha del dato, marcador sin actualizar, huecos y correcciones en el gráfico,
   avisos sin repetir y corrección de un gol. Datos SINTÉTICOS: se interceptan las lecturas de vivo_af y vivo_af_hist.
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/envivo_v9_dato_aceptacion.js */
const {chromium} = require('playwright');
const abrirTb = async (p) => { const t = await p.$('[data-mo-tbx][aria-expanded="false"]'); if (t && await t.isVisible()) { await t.click(); await p.waitForTimeout(300); } };   // V11: en celular y tablet las opciones están en "Vista y filtros"
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
let ahora = Date.now(); const iso = (ms) => new Date(ms).toISOString();
const st = (tl, tv, pl, pv) => [['Shots on Goal', 1, 1], ['Total Shots', tl, tv], ['Shots insidebox', 1, 1], ['Corner Kicks', 2, 1], ['Total passes', pl, pv], ['Ball Possession', '55%', '45%']];
const base = {extra: null, hl: null, hv: null, rojas_l: 0, rojas_v: 0, ev: [], eq: null};
const armar = () => [
  Object.assign({}, base, {id: 9001, liga: 140, estado: '2H', minuto: 60, inicio: iso(ahora - 65 * 60e3), l: 'Local Uno', v: 'Visita Uno', gl: 1, gv: 0, stats: st(9, 4, 300, 250), stats_hora: iso(ahora - 40e3), actualizado: iso(ahora - 30e3)}),
  Object.assign({}, base, {id: 9002, liga: 39, estado: '1H', minuto: 30, inicio: iso(ahora - 80 * 60e3), l: 'Local Dos', v: 'Visita Dos', gl: 0, gv: 0, stats: st(3, 3, 120, 120), stats_hora: iso(ahora - 50 * 60e3), actualizado: iso(ahora - 50 * 60e3)}),
];
/* 9001: fotos del 45 al 60 sin las de 53 y 54 y una corrección de remates en el 58 */
const armarHist = () => { const hist = []; let tl = 4;
for (let m = 45; m <= 60; m++) { if (m === 53 || m === 54) continue; tl = m === 58 ? tl - 1 : tl + (m % 2); hist.push({id: 9001, minuto: m, t: iso(ahora - (61 - m) * 60e3), stats: st(tl, 4, 200 + 6 * m, 150 + 5 * m)}); } return hist; };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    ahora = Date.now(); const filas = armar(), hist = armarHist();
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.route(/\/rest\/v1\/vivo_af\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(filas)}));
    await p.route(/\/rest\/v1\/vivo_af_hist\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(hist)}));
    await p.goto('http://localhost:8777/#envivo'); await p.waitForTimeout(5000); await abrirTb(p);
    const lista = await p.evaluate(() => ({viejo: [...document.querySelectorAll('[data-mo-id="9002"] .mo-sd.viejo')].map((e) => e.textContent), resumen: (document.querySelector('.mo-salud') || {}).textContent || ''}));
    chk(lista.viejo.length > 0 && /sin actualizar/.test(lista.viejo[0]), `${w}: el partido sin datos nuevos dice "Marcador sin actualizar" (${lista.viejo[0] || '-'})`);
    chk(/Marcador sin actualizar/.test(lista.resumen), `${w}: el resumen del estado de los datos lo cuenta`);
    const act = await p.$eval('.mo-act', (e) => e.textContent).catch(() => '');
    chk(/Último dato del proveedor/.test(act) && /leído/.test(act), `${w}: la hora de arriba es la del proveedor, no la de nuestra lectura`);
    await p.click('[data-mo-foco="9001"]'); await p.waitForTimeout(600);
    const e1 = await p.evaluate(() => ({hueco: document.querySelectorAll('.mo-c.grande .mo-g rect.hueco').length, corr: document.querySelectorAll('.mo-c.grande .mo-g path.corr').length,
      ficha: !!document.querySelector('.mo-c.grande .mo-fd'), filas: [...document.querySelectorAll('.mo-c.grande .mo-fd li b')].map((x) => x.textContent), ley: (document.querySelector('.mo-c.grande .mo-ley') || {}).textContent || '',
      tit: (document.querySelector('.mo-c.grande .mo-g rect.hueco title') || {}).textContent || ''}));
    chk(e1.hueco >= 1 && /53'–55'/.test(e1.tit), `${w}: sin lectura de 1 minuto entre 53' y 55' (faltan 53 y 54; el 55 llega tras 3 min) se marca rayado y no se une (${e1.tit})`);
    chk(e1.corr === 1, `${w}: la corrección de remates del 58' se marca en el gráfico`);
    chk(/Sin lectura/.test(e1.ley) && /Corrección/.test(e1.ley), `${w}: la leyenda explica hueco y corrección`);
    await p.click('.mo-c.grande .mo-fd > summary'); await p.waitForTimeout(200);
    chk(e1.ficha && e1.filas[0] === 'Al día' && e1.filas[1] === 'Al día', `${w}: ficha del dato con marcador y estadísticas por separado (${e1.filas.join(', ')})`);
    await p.click('.mo-c.grande [data-mo-tab="stats"]'); await p.waitForTimeout(300);
    const vt = await p.evaluate(() => [...document.querySelectorAll('.mo-c.grande .mo-vt-c')].map((c) => c.textContent.replace(/\s+/g, ' ')));
    chk(vt.length === 3 && /\+/.test(vt[0]) && /—/.test(vt[1]), `${w}: últimos 5' con dato y últimos 10' con "—" por la corrección del 58' (${(vt[1] || '').slice(0, 60)})`);
    await p.click('.mo-c.grande [data-mo-tab="ataque"]'); await p.waitForTimeout(300);
    chk(await p.$$eval('.mo-c.grande .mo-tg2 tbody tr', (x) => x.length) >= 10, `${w}: el gráfico tiene su tabla alternativa`);
    await p.click('[data-mo-foco="9002"]').catch(() => null); await p.waitForTimeout(400);
    if (!(await p.$('.mo-c.grande[data-mo-id="9002"]'))) { await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ad_monitor')); s.foco = 9002; localStorage.setItem('ad_monitor', JSON.stringify(s)); }); await p.reload(); await p.waitForTimeout(4500); await abrirTb(p); }
    const e2 = await p.evaluate(() => ({open: (document.querySelector('.mo-c.grande .mo-fd') || {}).open, av: (document.querySelector('.mo-c.grande .mo-fd-av') || {}).textContent || '', est: document.querySelector('.mo-c.grande .mo-mi') && document.querySelector('.mo-c.grande .mo-mi').textContent}));
    chk(e2.open && /no lo damos por terminado/.test(e2.av), `${w}: sin datos nuevos la ficha se abre sola y no da el partido por terminado`);
    const desb = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    chk(!desb, `${w}: sin desborde`);
    const toques = await p.evaluate(() => [...document.querySelectorAll('.mo-fd > summary')].filter((e) => e.getBoundingClientRect().height < 43.5).length);
    chk(toques === 0, `${w}: la ficha se abre con un toque de 44 px`);
    if (w === 390) {
      await p.screenshot({path: '/tmp/v9_390.png', fullPage: false});
      await p.click('[data-mo-ajp="1"]'); await p.waitForTimeout(300); await p.click('[data-mo-al="on"]'); await p.waitForTimeout(300);
      const n = await p.evaluate(() => { const M = window.ADX.monitorVivo, f0 = {id: 7, estado: '2H', gl: 0, gv: 0, rojas_l: 0, rojas_v: 0, l: 'A', v: 'B', liga: 140}, f1 = Object.assign({}, f0, {gl: 1, minuto: 50});
        M.alertasDe(f0, f1); M.alertasDe(f0, f1); M.alertasDe(f0, f1);   // la misma lectura llega tres veces
        const g = document.querySelectorAll('.mo-al-i.gol').length;
        M.alertasDe(f1, f0);   // el proveedor saca el gol
        return {g, c: document.querySelectorAll('.mo-al-i.corr').length, txt: (document.querySelector('.mo-al-i.corr') || {}).textContent || ''}; });
      chk(n.g === 1, `el mismo gol leído 3 veces da un solo aviso (${n.g})`);
      chk(n.c === 1 && /Corrección del marcador/.test(n.txt), `un gol anulado da un aviso de corrección (${n.txt.replace('×', '')})`);
      chk(await p.$eval('.mo-cam b', (x) => x.textContent).catch(() => '') === '2', 'la campana cuenta 2 avisos sin leer');
      await p.click('[data-mo-cam]'); await p.waitForTimeout(300);
      chk(await p.$$eval('#moCam li', (x) => x.length) === 2, 'el centro de avisos lista los 2 avisos');
      await p.click('#moCam [data-mo-mute="7"]'); await p.waitForTimeout(300);
      await p.evaluate(() => { const M = window.ADX.monitorVivo, f0 = {id: 7, estado: '2H', gl: 1, gv: 0, rojas_l: 0, rojas_v: 0, l: 'A', v: 'B', liga: 140}; M.alertasDe(f0, Object.assign({}, f0, {gl: 2, minuto: 70})); });
      chk(await p.$$eval('#moCam li', (x) => x.length).catch(() => 0) === 2 && (await p.evaluate(() => JSON.parse(localStorage.getItem('ad_avisos_hist')).length)) === 2, 'partido silenciado: no suma avisos');
      await p.reload(); await p.waitForTimeout(4000); await abrirTb(p);
      const hh = await p.evaluate(() => JSON.parse(localStorage.getItem('ad_avisos_hist') || '[]').filter((a) => a.id === 7));
      chk(hh.length === 2 && hh.every((a) => a.leido), 'el historial queda guardado y al abrir la campana quedan leídos');
      await p.evaluate(() => { localStorage.setItem('ad_flags', JSON.stringify({v9: false})); }); await p.reload(); await p.waitForTimeout(4500); await abrirTb(p);
      chk(!(await p.$('.mo-fd')) && !(await p.$('.mo-g rect.hueco')) && !(await p.$('.mo-sd.viejo')), 'con el interruptor v9 apagado vuelve la versión anterior');
      await p.evaluate(() => localStorage.removeItem('ad_flags'));
    }
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
