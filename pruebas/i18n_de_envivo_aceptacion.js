/* Alemán de En vivo, Prepartido y Fuentes (19-dic-2026): con el idioma en alemán no quedan textos fijos de estas pantallas en
   español, no hay desborde a 320/390/768/1440 y los nombres de equipos no se traducen.
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/i18n_de_envivo_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
/* frases fijas que tienen que aparecer traducidas (una muestra por pantalla) */
const FIJAS = {
  envivo: ['Se actualiza solo cada 1 minuto', 'Buscar equipo, liga o país', 'Más ataque ahora', 'Ataque: remates, córners y xG'],
  prepartido: ['Cómo llega cada equipo: promedios, frecuencias y en qué minutos hace y recibe goles. Son datos históricos observados, no el pronóstico del modelo.', 'Goles a favor', 'Ambos marcan', 'Valla invicta'],
  ligas: ['Rendimiento por liga', 'Ordenar por', 'Solo ese día', 'Temporada actual'],
  fuentes: ['Estado de los datos ahora', 'Comparador de fuentes', 'Terminados en las dos', 'Mismo marcador'],
};
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8777/?idiomas=prueba#envivo'); await p.waitForTimeout(5000);
    await p.evaluate(() => window.ADX.idiomas.cambiar('de')); await p.waitForTimeout(1500);
    const texto = () => p.evaluate(() => document.getElementById('app').innerText + ' ' + [...document.querySelectorAll('#app [placeholder],#app [aria-label]')].map((e) => e.getAttribute('placeholder') || e.getAttribute('aria-label')).join(' '));
    for (const [ruta, frases] of Object.entries(FIJAS)) {
      if (ruta === 'ligas') { await p.goto('http://localhost:8777/?idiomas=prueba#prepartido'); await p.waitForTimeout(3500); await p.$eval('[data-pp-vista="ligas"]', (e) => e.click()); await p.waitForTimeout(1500); }
      else if (ruta !== 'envivo') { await p.goto(`http://localhost:8777/?idiomas=prueba#${ruta}`); await p.waitForTimeout(ruta === 'fuentes' ? 6000 : 4500); if (ruta === 'prepartido') { await p.$eval('[data-pp-vista="comparar"]', (e) => e.click()); await p.waitForTimeout(3000); } }
      await p.waitForTimeout(800);
      const t = await texto();
      const quedan = frases.filter((f) => t.includes(f));
      chk(quedan.length === 0, `${w} ${ruta}: frases fijas en alemán${quedan.length ? ' (quedan: ' + quedan.join(' | ') + ')' : ''}`);
      chk(!(await p.evaluate(() => { const a = document.getElementById('app'); return a.scrollWidth > a.clientWidth + 1 || [...a.children].some((e) => e.getBoundingClientRect().right > innerWidth + 1); })), `${w} ${ruta}: sin desborde del contenido en alemán (el encabezado con el selector de idioma de prueba se mide aparte)`);
      if (w === 390) await p.screenshot({path: `/tmp/de_${ruta}.png`});
    }
    if (w === 390) {
      const u = await p.evaluate(() => window.ADX.monitorVivo.hechos({id: 1, l: 'Bayern', v: 'Werder', estado: 'FT', gl: 0, gv: 2, stats: [], ev: []}));
      chk(u[0] === 'Werder gewann 2-0 auswärts.', `resumen en alemán sin traducir el nombre: "${u[0]}"`);
    }
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
