/* #fuentes › "Demoras del en vivo ahora" (21-dic-2026): hace cuánto llegó el marcador y las estadísticas de cada partido en
   juego, fotos por minuto, huecos, correcciones e intervalo entre fotos. Datos SINTÉTICOS (se interceptan vivo_af y vivo_af_hist).
   Uso: servir la raíz en 8777 y correr node pruebas/fuentes_demoras_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const iso = (ms) => new Date(ms).toISOString();
const st = (m) => [['Total Shots', Math.round(m / 5), Math.round(m / 8)], ['Corner Kicks', Math.round(m / 9), 1]];
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const now = Date.now();
    const filas = [
      {id: 9301, liga: 140, estado: '2H', minuto: 60, inicio: iso(now - 80 * 60e3), l: 'Local Uno', v: 'Visita Uno', gl: 1, gv: 0, ev: [], stats: st(60), stats_hora: iso(now - 40e3), actualizado: iso(now - 30e3)},
      {id: 9302, liga: 39, estado: '1H', minuto: 30, inicio: iso(now - 90 * 60e3), l: 'Local Dos', v: 'Visita Dos', gl: 0, gv: 0, ev: [], stats: st(30), stats_hora: iso(now - 50 * 60e3), actualizado: iso(now - 50 * 60e3)},
      {id: 9303, liga: 78, estado: '1H', minuto: 10, inicio: iso(now - 12 * 60e3), l: 'Local Tres', v: 'Visita Tres', gl: 0, gv: 0, ev: [], stats: [], stats_hora: null, actualizado: iso(now - 20e3)}];
    const hist = []; for (let m = 1; m <= 60; m++) { if (m === 40 || m === 41) continue; hist.push({id: 9301, minuto: m, t: iso(now - (61 - m) * 60e3), stats: st(m)}); }
    const p = await b.newPage({viewport: {width: w, height: 900}});
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.route(/\/rest\/v1\/vivo_af\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(filas)}));
    await p.route(/\/rest\/v1\/vivo_af_hist\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(hist)}));
    await p.goto('http://localhost:8777/#fuentes'); await p.waitForTimeout(7000);
    const d = await p.evaluate(() => { const s = document.getElementById('sdDem'); if (!s) return null; const sec = s.closest('section');
      const fila = (t) => [...sec.querySelectorAll('tbody tr')].find((r) => r.textContent.includes(t));
      const txt = (r, i) => (r ? r.children[i].textContent.replace(/\s+/g, ' ').trim() : '');
      const r1 = fila('Local Uno'), r2 = fila('Local Dos'), r3 = fila('Local Tres');
      return {k: [...sec.querySelectorAll('.sd-k b')].map((x) => x.textContent), primero: sec.querySelector('tbody tr').textContent.includes('Local Dos'),
        u: [txt(r1, 2), txt(r1, 3), txt(r1, 4), txt(r1, 5), txt(r1, 7)], ok1: r1 && r1.children[2].querySelector('.sd-e.ok') != null, mal2: r2 && r2.children[2].querySelector('.sd-e.mal') != null,
        tres: txt(r3, 3), desb: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1}; });
    chk(!!d, `${w}: aparece "Demoras del en vivo ahora" en #fuentes`);
    if (d) {
      chk(d.k[0] === '3' && d.k[3] === '1', `${w}: 3 en juego y 1 con el marcador sin actualizar (${d.k.join(' · ')})`);
      chk(d.primero, `${w}: el partido más demorado va primero`);
      chk(/hace (3\d|4[0-5]) s/.test(d.u[0]) && /hace (4\d|5[0-5]) s/.test(d.u[1]) && d.ok1, `${w}: marcador hace ~30 s y estadísticas hace ~40 s (lo que tardó la prueba), en verde (${d.u[0]} / ${d.u[1]})`);
      chk(d.mal2, `${w}: 50 min sin marcador = rojo`);
      chk(d.u[2] === '58' && d.u[3] === '3 min' && d.u[4] === '60 s', `${w}: 58 fotos, 3 min de hueco (faltan 40 y 41; el 42 llega tras un salto, como en V9) y 60 s entre fotos (${d.u.slice(2).join(' / ')})`);
      chk(/sin datos del proveedor/.test(d.tres), `${w}: sin estadísticas se dice, no se pone 0`);
      chk(!d.desb, `${w}: sin desborde`);
    }
    chk(!errs.length, `${w}: sin errores ${errs.join(' | ')}`);
    await p.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
