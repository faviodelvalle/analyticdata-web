/* Aceptación · Presión por minuto (presion-lab.js, #admin-presion). Todo con datos inventados.
   Uso: servir la raíz en 8777 y correr  node pruebas/presion_lab_aceptacion.js   (CAPTURAS=/carpeta opcional; BASE opcional) */
const {chromium} = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8777', CAP = process.env.CAPTURAS || '';
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const ANCHOS = process.env.ANCHOS ? process.env.ANCHOS.split(',').map((x) => [+x, 900]) : [[320, 640], [375, 812], [390, 844], [480, 900], [768, 1024], [844, 390], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of ANCHOS) {
    const c = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: CAP ? 2 : 1, locale: 'es-AR', hasTouch: w < 1100}), p = await c.newPage();
    const errs = [], fuera = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('request', (r) => { if (/sportmonks/i.test(r.url())) fuera.push(r.url()); });
    await p.route(/supabase\.co/, (r) => r.abort());
    await p.goto(BASE + '/index.html#admin-presion'); await p.waitForSelector('[data-prsg] svg', {timeout: 20000}); await p.waitForTimeout(500);
    const d = await p.evaluate(() => {
      const q = (s) => [...document.querySelectorAll(s)], r = (e) => e.getBoundingClientRect(), g = r(document.querySelector('[data-prsg] svg'));
      const ev = q('.prs-ev').map(r), pisa = ev.some((a, i) => ev.some((z, j) => j > i && a.left < z.right - 1 && z.left < a.right - 1 && a.top < z.bottom - 1 && z.top < a.bottom - 1));
      return {sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth, ej: /DATOS DE EJEMPLO/.test(document.querySelector('.prs').textContent),
        chicos: q('.prs button,.prs select,.prs input,.prs summary').filter((e) => r(e).height < 44).length, letra: Math.min(...q('.prs-graf text').map((e) => parseFloat(getComputedStyle(e).fontSize) * g.width / e.ownerSVGElement.viewBox.baseVal.width)),
        fuera: q('.prs-graf text,.prs-ev').filter((e) => r(e).left < g.left - 1 || r(e).right > g.right + 1).length, pisa, menu: q('.acx-areas a[href="#admin-presion"][aria-current=page]').length,
        cols: getComputedStyle(document.querySelector('.prs-lay')).gridTemplateColumns.split(' ').length, bg: getComputedStyle(document.body).backgroundColor}; });
    chk(d.sobra <= 0 && !d.fuera && !d.pisa, `${w}: sin desborde, textos dentro del gráfico y eventos sin superponerse (${d.sobra}/${d.fuera}/${d.pisa})`);
    chk(d.ej && d.menu === 1, `${w}: rótulo DATOS DE EJEMPLO y entrada en el menú de AD Admin`);
    chk(!d.chicos && d.letra >= 11.5, `${w}: controles de 44 px y letra del gráfico legible (${d.chicos}, ${d.letra.toFixed(1)} px)`);
    chk(d.cols === (w >= 1440 ? 2 : 1), `${w}: distribución propia del tamaño (${d.cols} columna/s)`);
    chk(!errs.length && !fuera.length, `${w}: sin errores y sin consultas al proveedor ${errs.join('|')}`);
    chk(/no empezó/.test(await p.innerText('.prs-res')) && (await p.locator('.prs-crit .falta').count()) === 6, `${w}: sin prueba, el resultado dice que no empezó y los 6 mínimos faltan`);
    if (CAP) await p.screenshot({path: `${CAP}/presion_${w}.png`, fullPage: true});
    if (w === 390) {
      const L = await p.evaluate(() => { const {bloques, ventana, ranking, ejemplos, svg} = ADX.presionLab, E = ejemplos(), s = E[1].presion.serie, r = ranking(E, 10), n = document.createElement('div'); n.innerHTML = svg(E[1], 400);
        const X = E[0].presion.serie.slice(); X.push({m: 71, l: 90, v: 0}); const f = document.createElement('div'); f.innerHTML = svg({...E[0], presion: {estado: 'actual', serie: X}}, 400);
        const cero = {partido: {local: 'a', visitante: 'b', minuto: 3}, eventos: [], presion: {serie: [{m: 1, l: 0, v: 0}, {m: 2, l: null, v: null}, {m: 3, l: 30, v: 0}]}}; const z = document.createElement('div'); z.innerHTML = svg(cero, 400);
        return {uno: E.every((e) => e.presion.serie.every((q) => !(q.l > 0 && q.v > 0))), hu: n.querySelectorAll('.prs-hueco').length, bl: bloques(s, 54)[4], fut: bloques(s, 54).filter((q) => q.futuro).length, v: ventana([{m: 1, l: 10, v: 0}, {m: 2, l: null, v: null}, {m: 3, l: 30, v: 0}], 3, 5),
          no: r.no.length, orden: r.si.every((q, i) => !i || r.si[i - 1].val >= q.val), extra: f.querySelectorAll('.prs-l').length === E[0].presion.serie.filter((q) => q.l > 0).length, z: [z.querySelectorAll('.prs-l,.prs-v').length, z.querySelectorAll('.prs-hueco').length]}; });
      chk(L.uno, 'en cada minuto, como máximo un equipo es mayor que cero'); chk(L.hu === 5 && L.bl.n === 2 && L.bl.de === 5, `los 5 minutos sin dato se ven rayados y el bloque 21–25 dice 2/5 (${L.bl.n}/${L.bl.de})`);
      chk(L.v.l === 20 && L.v.n === 2 && L.v.de === 3, 'el promedio no cuenta el faltante como cero'); chk(L.fut === 7 && L.extra, 'nada se dibuja después del minuto actual'); chk(L.no === 1 && L.orden, 'ranking ordenado y sin el partido con pocos minutos'); chk(L.z[0] === 1 && L.z[1] === 1, 'cero no se confunde con faltante');
      await p.focus('[data-prsm]'); await p.keyboard.press('Home'); chk(/Minuto 1′/.test(await p.innerText('[data-prslee]')), 'el control de minutos funciona con teclado');
      const bx = await p.locator('[data-prsg] svg').boundingBox(); await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); chk(/Minuto 4\d′/.test(await p.innerText('[data-prslee]')), 'tocar el gráfico muestra ese minuto');
      await p.click('[data-prsev]'); chk((await p.locator('.prs-ev').count()) === 0 && /Mostrar/.test(await p.innerText('[data-prsev]')), 'los eventos se ocultan'); await p.click('[data-prsev]');
      await p.click('[data-prsn="5"]'); chk((await p.getAttribute('[data-prsn="5"]', 'aria-pressed')) === 'true', 'cambia la ventana del ranking');
      for (const k of ['sin_cobertura', 'no_contratado', 'error']) { await p.selectOption('[data-prs="E"]', k); chk((await p.locator('[data-prsg]').count()) === 0 && (await p.locator('.prs-vacio').count()) === 1, `${k}: mensaje claro y ningún gráfico`); }
      await p.selectOption('[data-prs="E"]', 'desactualizado'); chk((await p.locator('[data-prsg] svg').count()) === 1 && /más de 3 minutos/.test(await p.innerText('.prs-vacio')), 'desactualizado: avisa y muestra lo último');
      for (const r of ['admin-lab', 'admin-centro', 'envivo']) { await p.evaluate((x) => { location.hash = x; }, r); await p.waitForTimeout(700); chk((await p.locator('.prs').count()) === 0 && (await p.innerText('#app')).length > 80, `#${r} sigue funcionando`); }
      chk(!errs.length, 'recorrido completo sin errores ' + errs.join('|'));
    }
    await c.close();
  }
  /* Prueba privada: la base contesta con datos inventados que tienen la forma de prueba_sm_panel() (SQL 019) */
  const serie = Array.from({length: 95}, (_, i) => ({m: i + 1, l: i % 9 < 5 ? 30 + i % 40 : 0, v: i % 9 >= 5 ? 25 + i % 30 : 0}));
  const part = (o) => Object.assign({id_af: 1, liga: 39, id_sm: 5, mapa: 'confirmado', verificado: null, cierre: 1, estado: 'actual', serie, eventos: [{m: 30, lado: 'l', tipo: 'gol_penal', jugador: 'Jugador <b>X</b>'}, {m: 40, lado: 'v', tipo: 'var'}], gl: 1, gv: 0, local: 'Equipo Uno', visitante: 'Equipo Dos', local_sm: 'Equipo Uno', visitante_sm: 'Equipo Dos'}, o);
  const crit = (k, valor, resultado) => ({clave: k, valor, resultado});
  const panel = {informe: {dictamen: 'no_cumple', partidos: 41, minimo_partidos: 30, criterios: [crit('partidos_con_presion', 0.8999, 'no_cumple'), crit('minutos_con_dato', 0.973, 'cumple'), crit('demora_p95_s', 88, 'cumple'), crit('bien_emparejados', 0.97, 'falta'), crit('consultas_exitosas', 0.998, 'cumple'), crit('uso_del_cupo', 0.09, 'cumple')], utilidad: {conclusion: 'sin_diferencia_clara'}},
    partidos: [part({}), part({id_af: 2, mapa: 'revisar', local: 'Bayern Múnich', visitante: 'Colonia', local_sm: 'FC Bayern München', visitante_sm: '1. FC Köln', cierre: 0, serie: serie.slice(0, 40)}), part({id_af: 3, id_sm: null, serie: null, mapa: 'sin_pareja'})]};
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900]]) {
    const c = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: CAP ? 2 : 1, locale: 'es-AR'}), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.route(/supabase\.co/, (r) => r.abort());
    await p.goto(BASE + '/index.html#hoy'); await p.waitForFunction(() => window.ADX && ADX.presionLab && ADX.cuenta, null, {timeout: 20000}); await p.waitForTimeout(500);
    await p.evaluate((d) => { window.__ped = []; ADX.cuenta = Object.assign({}, ADX.cuenta, {estado: () => 'listo', sesion: () => ({fan_id: 'FAN', rol: 'admin', correo: ''}), rest: async (r, o) => { window.__ped.push([r, o && o.cuerpo]); if (r === 'rpc/prueba_sm_panel') return d; if (r === 'rpc/prueba_sm_verificar') { d.partidos.find((x) => x.id_af === o.cuerpo.p_id).verificado = o.cuerpo.p_ok; return null; } throw Object.assign(new Error('404'), {status: 404}); }}); location.hash = 'admin-presion'; }, JSON.parse(JSON.stringify(panel)));
    await p.waitForFunction(() => /PRUEBA PRIVADA/.test((document.querySelector('.prs') || {}).textContent || ''), null, {timeout: 15000}); await p.waitForTimeout(400);
    const t = await p.innerText('.prs'), d = await p.evaluate(() => ({sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth, ops: document.querySelectorAll('[data-prs="P"] option').length, chicos: [...document.querySelectorAll('.prs button')].filter((e) => e.getBoundingClientRect().height < 44).length, ev: document.querySelectorAll('.prs-ev').length, inj: document.querySelectorAll('.prs-ev b').length, rk: document.querySelectorAll('.prs-rank li').length, aria: document.querySelector('[data-prsg] svg').getAttribute('aria-label')}));
    chk(d.sobra <= 0 && !d.chicos && !errs.length, `${w}: prueba privada sin desborde, botones de 44 px y sin errores (${d.sobra}/${d.chicos}) ${errs.join('|')}`);
    chk(!/EJEMPLO/.test(t) && /No son públicos/.test(t) && !/ejemplo/.test(d.aria) && d.ops === 2 && d.ev === 1 && !d.inj, `${w}: muestra solo los partidos reales con datos y avisa que son privados`);
    chk(/No conviene contratarlo/.test(t) && /89,9 %/.test(t) && !/90 %\s*No cumple/.test(t) && /ventaja clara/.test(t), `${w}: dictamen, mínimos y utilidad (89,99 % no se redondea a 90)`);
    chk(d.rk === 2, `${w}: el ranking usa solo los partidos en juego`);
    if (CAP) await p.screenshot({path: `${CAP}/prueba_${w}.png`, fullPage: true});
    await p.click('[data-prsok="2"]'); await p.waitForFunction(() => !document.querySelector('[data-prsok]')); chk(await p.evaluate(() => window.__ped.some(([r, c]) => r === 'rpc/prueba_sm_verificar' && c.p_id === 2 && c.p_ok === true)), `${w}: confirmar un emparejamiento lo guarda y lo saca de la lista`);
    await c.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
