/* Fuentes: estado de los datos (semáforo con texto) y comparador football-data.org / API-Football (19-dic-2026).
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/fuentes_salud_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8777/#fuentes'); await p.waitForTimeout(6500);
    const r = await p.evaluate(() => ({est: [...document.querySelectorAll('.sd-e')].map((e) => e.textContent), k: document.querySelectorAll('.sd-k li').length,
      viejo: document.body.innerText.includes('Requieren un proveedor pago'), apif: document.body.innerText.includes('API-Football (plan Pro'), desb: document.documentElement.scrollWidth > innerWidth,
      gris: [...document.querySelectorAll('.sd-e')].some((e) => getComputedStyle(e).filter !== 'none')}));
    chk(r.est.length === 5 && r.est.every((t) => /Al día|Atrasado|Frenado/.test(t)), `${w}: 5 archivos con estado en texto (${r.est.join(', ')})`);
    chk(r.k === 4, `${w}: comparador con 4 indicadores`);
    chk(!r.viejo && r.apif, `${w}: la tabla de fuentes ya no dice que API-Football no está contratado`);
    chk(!r.desb, `${w}: sin desborde`);
    chk(!r.gris, `${w}: ningún estilo global apaga el semáforo`);
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    if (w === 390) {
      const u = await p.evaluate(() => { const E = window.ADX.saludDatos.estado, h = 36e5, n = Date.now();
        return [E(n - 1 * h, 3)[1], E(n - 6 * h, 3)[1], E(n - 10 * h, 3)[1], E('error', 3)[1], E(null, 3)[1], window.ADX.saludDatos.fecha('2026-12-19 13:43 UTC') === Date.parse('2026-12-19T13:43Z')]; });
      chk(u[0] === 'Al día' && u[1] === 'Atrasado' && u[2] === 'Frenado' && u[3] === 'No se pudo leer' && u[4] === 'Leyendo…' && u[5], `reglas del semáforo: ${u.join(' · ')}`);
      const c = await p.evaluate(() => { const A = window.ADX, prev = A.enlacesBase, S = A.S, b0 = S.P[0];
        A.enlacesBase = () => [{base: b0.id, f: b0.f, st: 'FT', gl: (b0.gl ?? 0) + 1, gv: b0.gv ?? 0, l: [1, 'X'], v: [2, 'Y']}];
        const st0 = b0.st, gl0 = b0.gl; b0.st = 'FINISHED'; if (b0.gl == null) { b0.gl = 0; b0.gv = 0; }
        const r = A.saludDatos.comparar(); A.enlacesBase = prev; b0.st = st0; b0.gl = gl0; return r; });
      chk(c.ambos === 1 && c.igual === 0 && c.dif.length === 1, 'un marcador distinto aparece en la lista de diferencias');
    }
    await ctx.close();
  }
  await b.close(); console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
