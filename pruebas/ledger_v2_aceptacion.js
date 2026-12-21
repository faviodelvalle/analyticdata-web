/* Prueba del AD Proof Ledger v2 (#prueba, prueba.js + herramientas/ledger.py), 19-dic-2026.
   Uso: servir la raíz en 8766 y correr node pruebas/ledger_v2_aceptacion.js
   1) Herramienta: ppm suma 1.000.000; verificar da 0; una línea alterada hace que verificar falle (código 3).
   2) Página: indicadores, calibración, verificación en el navegador (✓ con el registro real, ✗ con uno alterado),
      horizonte T-24 h, filtro por liga y sin desborde en 320/390/768/1366/2560 px, español e inglés. */
const {chromium} = require('playwright');
const {execFileSync} = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const alterar = (linea) => linea.replace(/p_ppm\\":\[(\d)/, (m, d) => m.slice(0, -1) + ((+d + 1) % 10));
(async () => {
  /* 1) herramienta, en una copia temporal */
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-'));
  for (const d of ['data/ledger', 'herramientas']) fs.mkdirSync(path.join(tmp, d), {recursive: true});
  for (const f of ['data/registro_modelo.json', 'data/partidos.json', 'herramientas/ledger.py', 'data/ledger/pronosticos.jsonl', 'data/ledger/lotes.json']) fs.copyFileSync(f, path.join(tmp, f));
  const run = (m) => { try { execFileSync('python3', ['-I', 'herramientas/ledger.py', m], {cwd: tmp, stdio: 'pipe'}); return 0; } catch (e) { return e.status; } };
  chk(run('verificar') === 0, 'verificar: el registro publicado coincide');
  const L = fs.readFileSync(path.join(tmp, 'data/ledger/pronosticos.jsonl'), 'utf8').split('\n');
  chk(L.filter(Boolean).every((l) => JSON.parse(JSON.parse(l).c).p_ppm.reduce((a, b) => a + b, 0) === 1000000), 'cada pronóstico suma 1.000.000 ppm');
  L[5] = alterar(L[5]);
  fs.writeFileSync(path.join(tmp, 'data/ledger/pronosticos.jsonl'), L.join('\n'));
  chk(run('verificar') === 3, 'verificar: una probabilidad alterada se detecta');
  chk(run('construir') === 3, 'construir: no escribe sobre una línea alterada');
  /* 2) página */
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 390, height: 844}});
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('http://localhost:8766/#prueba'); await p.waitForSelector('.pz-k', {timeout: 20000});
  chk((await p.$$('.pz-k')).length === 4, 'cuatro indicadores');
  chk(await p.$('.pz-cal circle'), 'gráfico de calibración con puntos');
  await p.click('[data-pz-ver]'); await p.waitForSelector('.pz-v li', {timeout: 15000});
  chk((await p.$$('.pz-v li.ok')).length >= 3, 'verificación real: huella, raíz y anticipación ✓');
  await p.click('[data-pz-hz="secundario"]'); await p.waitForTimeout(300);
  chk(await p.$eval('[data-pz-hz="secundario"]', (x) => x.getAttribute('aria-pressed')) === 'true', 'horizonte T-24 h');
  await p.click('[data-pz-comp="PL"]'); await p.waitForTimeout(300);
  chk(await p.$$eval('.pz-lista tbody tr', (r) => r.length) > 0, 'filtro por liga con filas');
  /* CH-1107: instrucciones para verificar sin la página, y que el algoritmo descrito reproduce la raíz publicada */
  chk(await p.$('details.pz-rep summary'), 'bloque "Verificalo sin esta página"');
  await p.click('details.pz-rep summary'); await p.waitForTimeout(150);
  chk((await p.$$('details.pz-rep[open] ol li')).length === 5, 'cinco pasos reproducibles');
  chk((await p.$eval('details.pz-rep summary', (x) => x.getBoundingClientRect().height)) >= 44, 'resumen táctil de 44 px');
  {
    const cr = require('crypto');
    const lin = fs.readFileSync('data/ledger/pronosticos.jsonl', 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x));
    const lotes = JSON.parse(fs.readFileSync('data/ledger/lotes.json', 'utf8'));
    const H = (b) => cr.createHash('sha256').update(b).digest();
    const raizN = (cs) => { let n = cs.map((c) => H(Buffer.concat([Buffer.from([0]), Buffer.from(c, 'utf8')]))); while (n.length > 1) { if (n.length % 2) n.push(n[n.length - 1]); const s2 = []; for (let i = 0; i < n.length; i += 2) s2.push(H(Buffer.concat([Buffer.from([1]), n[i], n[i + 1]]))); n = s2; } return n[0].toString('hex'); };
    chk(lin.every((l) => H(Buffer.from(l.c, 'utf8')).toString('hex') === l.sha256), 'huella = SHA-256 de c, en todas las líneas (Node, sin la página)');
    chk(lotes.every((lo) => raizN(lin.filter((l) => l.lote === lo.lote).map((l) => l.c)) === lo.raiz), `las ${lotes.length} raíces se reproducen con el algoritmo descrito`);
  }
  for (const lang of ['es', 'en']) {
    await p.evaluate((l) => { if (window.ADI18N && window.ADI18N.set) window.ADI18N.set(l); }, lang);
    for (const w of [320, 390, 768, 1366, 2560]) {
      await p.setViewportSize({width: w, height: 900}); await p.waitForTimeout(250);
      const r = await p.evaluate(() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth}));
      chk(r.sw <= r.cw + 1, `${lang} ${w}px sin desborde horizontal de la página`);
    }
  }
  /* registro alterado servido al navegador */
  const p2 = await b.newPage({viewport: {width: 1366, height: 900}});
  await p2.route('**/data/ledger/pronosticos.jsonl', async (route) => {
    const r = await route.fetch();
    const t = (await r.text()).split('\n').map((x) => (x ? alterar(x) : x));
    route.fulfill({response: r, body: t.join('\n')});
  });
  await p2.goto('http://localhost:8766/#prueba'); await p2.waitForSelector('[data-pz-ver]', {timeout: 20000});
  await p2.click('[data-pz-ver]'); await p2.waitForSelector('.pz-v li', {timeout: 15000});
  chk((await p2.$$('.pz-v li.mal')).length >= 1, 'registro alterado en el navegador: la verificación falla');
  chk(!errs.length, 'sin errores de página ' + errs.join(' | '));
  await b.close();
  console.log(`\n${ok}/${ok + mal}`); process.exit(mal ? 1 : 0);
})();
