/* Tabla de probabilidades por partido (#probabilidades, pedido de FAVIO 21-dic-2026).
   Revisa que cada fila muestre los mismos % que la ficha (1X2 v2 y ADX.jugada.golesModelo), que las pestañas cuenten bien,
   que en celular no haya desborde de la página y que no haya errores. Uso: node pruebas/tabla_probabilidades_aceptacion.js */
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
  for (const [w, h] of [[320, 640], [390, 844], [768, 1000], [1440, 900]]) {
    const p = await pagina(b, {viewport: {width: w, height: h}}); await p.goto(BASE + '#probabilidades-7d');
    await p.waitForFunction(() => window.ADX && ADX.S && ADX.S.P && ADX.S.P.length > 100 && ADX.jugada && ADX.tablaProb && document.querySelector('.tprob'), null, {timeout: 30000});
    const r = await p.evaluate(() => {
      const filas = [...document.querySelectorAll('.tp-t tbody tr:not(.tp-dia):not(.tp-liga)')], J = ADX.jugada, P = ADX.S.byId || new Map(ADX.S.P.map((q) => [q.id, q]));
      let dif = 0, suma = 0, mono = 0, sinLink = 0;
      for (const f of filas) {
        const a = f.querySelector('a[href^="#partido-"]'); if (!a) { sinLink++; continue; }
        const q = P.get(Number(a.getAttribute('href').slice(9))), v = [...f.querySelectorAll('.tp-v')].map((c) => c.textContent.trim());
        const e = [q.m.p1, q.m.px, q.m.p2, J.golesModelo(q, 'T:o:1.5'), J.golesModelo(q, 'T:o:2.5'), J.golesModelo(q, 'T:o:3.5'), J.golesModelo(q, 'btts')].map((x) => x == null ? 's/d' : Math.round(100 * x) + ' %');
        dif += v.some((x, i) => x !== e[i]) ? 1 : 0; suma = Math.max(suma, Math.abs(q.m.p1 + q.m.px + q.m.p2 - 1));
        const o = [3, 4, 5].map((i) => parseInt(v[i])); if (!(o[0] >= o[1] && o[1] >= o[2])) mono++;
      }
      const tabs = [...document.querySelectorAll('.tp-tab span')].map((s) => Number(s.textContent.replace(/\D/g, '')));
      return {n: filas.length, dif, suma, mono, sinLink, tabs, desborde: document.documentElement.scrollWidth > innerWidth + 1, apuesta: /apost|pick|cuota|\bbet\b/i.test(document.querySelector('.tprob').innerText)};
    });
    ok(`${w}px: hay filas`, r.n > 0, r.n + ' partidos');
    ok(`${w}px: los % coinciden con la ficha (1X2 v2 y goles reconciliados)`, r.dif === 0, r.dif + ' filas distintas');
    ok(`${w}px: 1X2 suma 1 y más de 1,5 ≥ 2,5 ≥ 3,5`, r.suma < 0.002 && r.mono === 0, `máx. desvío ${r.suma.toFixed(4)}`);
    ok(`${w}px: cada fila lleva a su ficha`, r.sinLink === 0);
    ok(`${w}px: la pestaña de 7 días cuenta lo que muestra`, r.tabs[1] === r.n, JSON.stringify(r.tabs));
    ok(`${w}px: sin desborde de la página ni palabras de apuesta`, !r.desborde && !r.apuesta);
    ok(`${w}px: sin errores de JavaScript`, p.errs.length === 0, p.errs.slice(0, 2).join(' | '));
    await p.close();
  }
  await b.close();
  const f = R.filter((x) => !x).length; console.log(`\n${R.length - f} OK, ${f} fallas`); process.exit(f ? 1 : 0);
})();
