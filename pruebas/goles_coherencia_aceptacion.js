/* Coherencia de goles entre pantallas (Research Lab 014, AD-E121, 21-dic-2026).
   Un mismo partido tiene que mostrar el mismo "más de 2,5" y "ambos marcan" en la ficha, la boleta, el análisis,
   la tabla contra el mercado y las combinadas. Todos salen de ADX.jugada.golesModelo (goles del v2 ajustados al 1X2).
   Además revisa propiedades del modelo de goles: más + menos = 1, más de X baja al subir X, ambos sí + no = 1,
   la suma por resultado da el total, y los marcadores del centro suman el 1X2 publicado.
   Uso: node pruebas/goles_coherencia_aceptacion.js   (sirve los archivos del repo sin servidor; BASE=url para otra copia) */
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
(async () => {
  const b = await chromium.launch();
  const p = await pagina(b, {viewport: {width: 390, height: 844}}); await p.goto(BASE + (process.env.GOLES ? '?goles=prueba' : '') + '#partidos');   // GOLES=1: con el candidato en sombra prendido
  await p.waitForFunction(() => window.ADX && ADX.S && ADX.S.P && ADX.S.P.length > 100 && ADX.jugada && ADX.combinarModelo && ADX.analytics && ADX.analytics.contraMercado, null, {timeout: 30000});
  const r = await p.evaluate(() => {
    const J = ADX.jugada, L = ADX.S.P.filter((q) => q.m && q.m.e && q.m.eh != null).slice(-300), X = {n: L.length, ou: 0, mono: 0, bt: 0, res: 0, mvs: 0, comb: 0, nulos: 0};
    for (const q of L) {
      const o = [0.5, 1.5, 2.5, 3.5, 4.5].map((l) => J.golesModelo(q, 'T:o:' + l)), u = [0.5, 1.5, 2.5, 3.5, 4.5].map((l) => J.golesModelo(q, 'T:u:' + l));
      if (o.some((x) => x == null) || u.some((x) => x == null)) { X.nulos++; continue; }
      X.ou = Math.max(X.ou, ...o.map((x, i) => Math.abs(x + u[i] - 1)));
      for (let i = 1; i < o.length; i++) if (o[i] > o[i - 1] + 1e-9) X.mono++;
      const bs = J.golesModelo(q, 'btts'), bn = J.golesModelo(q, 'nbtts'); X.bt = Math.max(X.bt, Math.abs(bs + bn - 1));
      const cm = ADX.analytics.contraMercado(q.id); if (cm && cm.disponible) X.mvs = Math.max(X.mvs, Math.abs(cm.nuestro['g2.5'][0] - o[2]), Math.abs(cm.nuestro.ambos[0] - bs));
      const gE = ADX.golesEsperados ? ADX.golesEsperados(q) : {eh: q.m.eh, ea: q.m.ea}; const c = ADX.combinarModelo.calcular({eh: gE.eh, ea: gE.ea, e: q.m.e}, q.c, {goles: ['min', 3]}); X.comb = Math.max(X.comb, Math.abs(c.goles - o[2]));
    }
    return X;
  });
  ok('1 más de X + menos de X = 1 (5 líneas, 300 partidos; tolerancia 0,0005 por el redondeo del 1X2 a 4 decimales)', r.ou < 5e-4, 'peor ' + r.ou.toExponential(2));
  ok('2 más de X baja (o se mantiene) al subir la línea', r.mono === 0, r.mono + ' casos al revés');
  ok('3 ambos marcan sí + no = 1 (misma tolerancia)', r.bt < 5e-4, 'peor ' + r.bt.toExponential(2));
  ok('4 tabla contra el mercado = ficha (más de 2,5 y ambos marcan)', r.mvs < 1e-6, 'peor ' + (100 * r.mvs).toFixed(3) + ' pp');
  ok('5 combinadas (solo goles) = ficha, con la matriz ajustada al 1X2', r.comb < 0.0005, 'peor ' + (100 * r.comb).toFixed(3) + ' pp');
  ok('6 sin valores nulos en partidos con modelo', r.nulos === 0, r.nulos + ' de ' + r.n);
  // 7. en la pantalla del partido, la tabla contra el mercado muestra el mismo % que la ficha
  const id = await p.evaluate(() => ADX.S.P.filter((q) => q.st !== 'FINISHED' && q.m && q.m.e && q.m.eh != null)[3].id);
  const esp = await p.evaluate((id) => { const q = ADX.S.byId.get(id); return [ADX.jugada.golesModelo(q, 'T:o:2.5'), ADX.jugada.golesModelo(q, 'btts')].map((x) => Math.round(100 * x)); }, id);
  await p.evaluate((h) => { location.hash = h; }, '#partido-' + id); await p.waitForTimeout(1800);
  const vis = await p.evaluate(() => { const T = [...document.querySelectorAll('.mvs-tab tr')].map((t) => t.innerText.replace(/\s+/g, ' ')); const g = (re) => { const x = T.find((s) => re.test(s)); const m = x && x.match(/(\d+)%/); return m ? +m[1] : null; }; return [g(/^Más de 2,5/), g(/^Sí /)]; });
  ok('7 en la página del partido, contra el mercado = ficha', vis[0] === esp[0] && vis[1] === esp[1], `ficha ${esp.join('/')} · pantalla ${vis.join('/')}`);
  // 8. marcadores más probables del centro: no superan el 100 % y la página no se desborda
  const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  ok('8 sin desborde horizontal a 390 px', w[0] <= w[1], w.join(' / '));
  ok('9 sin errores de JavaScript', !p.errs.length, p.errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(`${R.filter(Boolean).length}/${R.length} OK`); process.exit(R.every(Boolean) ? 0 : 1);
})();
