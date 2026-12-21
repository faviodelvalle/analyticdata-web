/* Prepartido en celular (21-dic-2026): la etiqueta "local / visit." es chica (antes heredaba el tamaño del marcador, 26–30 px)
   y cada partido muestra primero 5 datos; el resto ("Más datos") se despliega en celular y viene abierto en tablet y PC.
   Uso: servir la raíz en 8777 y correr node pruebas/prepartido_celular_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const p = await b.newPage({viewport: {width: w, height: 900}});
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8777/#prepartido'); await p.waitForTimeout(6000);
    const r = await p.evaluate(() => { const c = document.querySelector('.pp-c .pp-cond:not(:empty)'), m = [...document.querySelectorAll('.pp-c .pp-mas')];
      return {fs: c ? parseFloat(getComputedStyle(c).fontSize) : null, n: m.length, abiertos: m.filter((x) => x.open).length, filas: (document.querySelector('.pp-c > .mo-st') || {children: []}).children.length,
        sum: m[0] ? m[0].querySelector('summary').getBoundingClientRect().height : 0, alto: document.documentElement.scrollHeight, desb: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1}; });
    chk(r.fs != null && r.fs <= 12, `${w}: "local / visit." chica (${r.fs} px)`);
    chk(r.n > 0 && r.filas === 5, `${w}: 5 datos principales a la vista (${r.filas})`);
    chk(w < 768 ? r.abiertos === 0 : r.abiertos === r.n, `${w}: "Más datos" ${w < 768 ? 'cerrado en celular' : 'abierto en tablet y PC'} (${r.abiertos}/${r.n})`);
    chk(r.sum >= 44, `${w}: se abre con un toque de 44 px (${Math.round(r.sum)})`);
    if (w < 768 && r.n) {
      await p.click('.pp-c .pp-mas > summary'); await p.waitForTimeout(300);
      chk(await p.evaluate(() => { const d = document.querySelector('.pp-c .pp-mas'); return d.open && d.querySelectorAll('.mo-st > *').length === 4 && !!d.querySelector('.pp-xg, .pp-hi'); }), `${w}: al abrir aparecen los otros 4 datos, los tramos y el xG`);
    }
    chk(!r.desb, `${w}: sin desborde (alto de la página ${r.alto} px)`);
    if (w === 390) await p.screenshot({path: '/tmp/pre_390.png'});
    chk(!errs.length, `${w}: sin errores ${errs.join(' | ')}`);
    await p.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
