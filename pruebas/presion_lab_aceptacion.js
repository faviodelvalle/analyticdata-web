/* Aceptación · Presión por minuto (presion-lab.js, #admin-presion). Todo con datos de ejemplo.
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
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
