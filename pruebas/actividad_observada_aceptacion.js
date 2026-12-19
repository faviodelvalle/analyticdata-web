/* Prueba del gráfico "Actividad observada" (actividad.js, 19-dic-2026).
   Uso: servir la raíz en 8766 (python3 -m http.server 8766) y correr: node pruebas/actividad_observada_aceptacion.js [idApi]
   1) Unidad: tramos con null ≠ 0, corrección negativa marcada y sin actividad negativa.
   2) Navegador: el gráfico aparece en el Live Match Center, cambia de métrica, prende y apaga eventos, guarda colores,
      ofrece tabla accesible y no desborda en 320/390/768/1366/2560 px (español e inglés). */
const {chromium} = require('playwright');
const ID = process.argv[2] || '1653657';
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 390, height: 844}});
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8766/#envivo-' + ID); await p.waitForTimeout(2500);
  /* 1) unidad */
  const u = await p.evaluate(() => {
    const T = window.ADX.actividadTramos;
    const h = [{minuto: 10, stats: [['Total Shots', 2, 1]]}, {minuto: 20, stats: [['Total Shots', null, 3]]}, {minuto: 30, stats: [['Total Shots', 5, 2]]}];
    return T(h, 'Total Shots');
  });
  chk(u.length === 3 && u[0].l === 2 && u[0].v === 1, 'primer tramo parte de 0 en el arranque');
  chk(u[1].l === null && u[1].v === 2, 'null del proveedor queda como sin dato, no como 0');
  chk(u[2].l === null && u[2].v === 0 && u[2].corr === true, 'contador que baja: corrección marcada, sin actividad negativa');
  /* 2) navegador */
  await p.waitForSelector('.act-svg', {timeout: 20000}).catch(() => {});
  chk(await p.$('.act-svg'), 'gráfico visible en el Live Match Center');
  const barras = await p.$$eval('.act-svg rect[rx]', (r) => r.length); chk(barras > 0, 'hay barras de actividad: ' + barras);
  await p.click('[data-act-met="Corner Kicks"]'); await p.waitForTimeout(300);
  chk(await p.$eval('[data-act-met="Corner Kicks"]', (x) => x.getAttribute('aria-pressed')) === 'true', 'cambia a córners');
  const antes = await p.$$eval('.act-e', (r) => r.length);
  await p.click('[data-act-ev="cambio"]'); await p.waitForTimeout(300);
  const despues = await p.$$eval('.act-e', (r) => r.length);
  chk(despues !== antes || antes === 0, `prender/apagar cambios modifica las marcas (${antes} → ${despues})`);
  await p.evaluate(() => { const i = document.querySelector('[data-act-col="cl"]'); i.value = '#ff8800'; i.dispatchEvent(new Event('change', {bubbles: true})); });
  await p.waitForTimeout(300);
  chk(JSON.parse(await p.evaluate(() => localStorage.getItem('ad_actividad'))).cl === '#ff8800', 'color del local guardado');
  chk(await p.$('.act-svg rect[fill="#ff8800"]'), 'el gráfico usa el color elegido');
  await p.click('[data-act-rst]'); await p.waitForTimeout(300);
  chk(await p.$('.act-tab table'), 'tabla alternativa disponible');
  chk(await p.$eval('.act-svg', (s) => !!s.getAttribute('aria-label')), 'el gráfico tiene descripción accesible');
  for (const lang of ['es', 'en']) {
    await p.evaluate((l) => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set(l); }, lang);
    for (const w of [320, 390, 768, 1366, 2560]) {
      await p.setViewportSize({width: w, height: 900}); await p.waitForTimeout(250);
      const r = await p.evaluate(() => { const bx = document.querySelector('.act-box'); if (!bx) return null; const a = bx.getBoundingClientRect(); return {sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, dentro: [...bx.querySelectorAll('*')].every((n) => { const q = n.getBoundingClientRect(); return q.width === 0 || (q.right <= a.right + 1 && q.left >= a.left - 1) || n.closest('.act-sc'); })}; });
      chk(r && r.sw <= r.cw + 1 && r.dentro, `${lang} ${w}px sin desborde`);
    }
  }
  chk(!errs.length, 'sin errores de página ' + errs.join(' | '));
  await b.close();
  console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
