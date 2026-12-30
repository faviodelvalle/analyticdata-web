/* Análisis IA con AnalyticData (FAVIO 30-dic-2026): subir la captura de una boleta (una o dos si es larga), ver su % de cumplirse y
   llevar lo ganado y lo perdido. Solo para la cuenta admin.
   Prueba el recorrido real con el lector gratis del navegador (Tesseract.js, servido desde node_modules de TESS_DIR en lugar de jsDelivr):
   - fabrica una boleta con 3 partidos REALES de la base que todavía no se jugaron (formato tipo Betano) y la corta en dos capturas con
     una selección repetida en el corte;
   - las dos juntas y la segunda sumada después tienen que dar UNA boleta de 3 partidos, sin selecciones repetidas, con % del motor;
   - se agrega a Mi banca, se marca ganada y el control muestra lo ganado.
   Uso: TESS_DIR=/ruta/con/node_modules node pruebas/analisis_ia_aceptacion.js */
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TESS = path.join(process.env.TESS_DIR || '', 'node_modules');
const MIME = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.gz': 'application/gzip'};
const BASE = 'http://ad.local/index.html';
const SHOT = process.env.SHOT || '';
function tessArchivo(u) {
  const n = u.pathname.split('/').pop();
  if (/tesseract\.min\.js$/.test(n)) return path.join(TESS, 'tesseract.js/dist/tesseract.min.js');
  if (/worker\.min\.js$/.test(n)) return path.join(TESS, 'tesseract.js/dist/worker.min.js');
  if (/^tesseract-core/.test(n)) return path.join(TESS, 'tesseract.js-core', n);
  const m = /^(spa|eng)\.traineddata\.gz$/.exec(n); if (m) return path.join(TESS, '@tesseract.js-data', m[1], '4.0.0', n);
  return null;
}
async function pagina(b, opc) {
  const c = await b.newContext(Object.assign({locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires'}, opc)); const p = await c.newPage();
  await p.route('**/*', async (r) => { const u = new URL(r.request().url());
    if (u.hostname === 'ad.local') { const f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(f)) return r.fulfill({status: 404, body: ''}); return r.fulfill({status: 200, body: fs.readFileSync(f), headers: {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}}); }
    const t = tessArchivo(u); if (t && fs.existsSync(t)) return r.fulfill({status: 200, body: fs.readFileSync(t), headers: {'content-type': MIME[path.extname(t)] || 'application/octet-stream', 'access-control-allow-origin': '*'}});
    return r.abort(); });
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); return p;
}
const R = []; const ok = (n, c, i = '') => { R.push(!!c); console.log((c ? 'OK    ' : 'FALLA ') + n + (i ? '  · ' + i : '')); };
const ROL = (rol) => { const c = ADX.cuenta || (ADX.cuenta = {}); c.estado = () => 'listo'; c.sesion = () => (rol ? {alias: 'FAVIO', rol} : null); c.token = async () => null; c.rest = async () => { throw new Error('sin servidor en la prueba'); }; };

async function arranque(p, lang) {
  await p.goto(BASE + '#portada'); await p.waitForFunction(() => window.ADX && ADX.S && ADX.S.P && ADX.S.P.length > 100 && ADX.boleta && ADX.jugada && ADX.banca && ADX.analisisIA, null, {timeout: 40000});
  await p.evaluate((lg) => { localStorage.clear(); ADX.S.cfg.lang = lg; ADX.S.cfg.sesion = {alias: 'FAVIO', t: Date.now()}; ADX.S.cfg.mayor18 = true; }, lang);
}
async function boletaImagenes(b, partidos) {
  /* boleta clara, tipo Betano: selección y cuota arriba, mercado, local y visitante; total, importe */
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff;font:600 30px/1.35 Arial,sans-serif;color:#111;width:760px">
  <div style="padding:24px 28px">${partidos.map((x) => `<div class="pt" style="padding:18px 0;border-bottom:2px solid #ddd"><div>${x.sel}&nbsp;&nbsp;&nbsp;${x.cuota}</div><div style="font-weight:400">${x.mercado}</div><div>${x.l}</div><div>${x.v}</div></div>`).join('')}
  <div style="padding-top:18px">Cuota total ${x2(partidos)}</div><div>Importe 1.000</div></div></body>`;
  function x2(P) { return P.reduce((a, x) => a * Number(x.cuota.replace(',', '.')), 1).toFixed(2).replace('.', ','); }
  const c = await b.newContext({viewport: {width: 760, height: 400}, deviceScaleFactor: 1}); const p = await c.newPage(); await p.setContent(html);
  const r = await p.evaluate(() => { const B = [...document.querySelectorAll('.pt')].map((e) => { const q = e.getBoundingClientRect(); return {y: q.top, h: q.height}; }); return {B, H: document.body.scrollHeight}; });
  const full = await p.screenshot({fullPage: true});
  /* corte: la 1.ª captura llega hasta el final del 2.º partido; la 2.ª arranca en el 2.º partido (se repite en el corte) */
  const y1 = Math.ceil(r.B[1].y + r.B[1].h + 4), y2 = Math.floor(r.B[1].y - 4);
  const a = await p.screenshot({clip: {x: 0, y: 0, width: 760, height: y1}, fullPage: true});
  const z = await p.screenshot({clip: {x: 0, y: y2, width: 760, height: r.H - y2}, fullPage: true});
  await c.close();
  return {full, a, z};
}
const archivo = (n, buf) => ({name: n, mimeType: 'image/png', buffer: buf});
async function esperarLectura(p) { await p.waitForFunction(() => ADX.S.ui.bol && ADX.S.ui.bol.est !== 'lee', null, {timeout: 180000}); return p.evaluate(() => ({est: ADX.S.ui.bol.est, msg: ADX.S.ui.bol.msg || '', d: ADX.S.ui.bol.d ? {n: ADX.S.ui.bol.d.partidos.length, ids: ADX.S.ui.bol.d.partidos.map((x) => String(x.id)), sels: ADX.S.ui.bol.d.partidos.map((x) => x.sels.map((s) => s.cods.join('+'))), cap: ADX.S.ui.bol.d.capturas || 1} : null})); }

(async () => {
  const b = await chromium.launch();
  /* 0) partidos reales de la base, con modelo y por jugarse */
  const p0 = await pagina(b, {viewport: {width: 1366, height: 900}}); await arranque(p0, 'es');
  const P = await p0.evaluate(() => { const ya = new Set(); const nm = (id) => ADX.S.E[id].n; const L = ADX.S.P.filter((q) => q.m && q.m.p1 != null && Date.parse(q.f) > Date.now() + 3600e3 && Date.parse(q.f) < Date.now() + 6 * 864e5)
      .filter((q) => { const a = nm(q.l), v = nm(q.v); if (!a || !v || ya.has(q.l) || ya.has(q.v) || /[^A-Za-z .-]/.test(a + v) || a.length > 18 || v.length > 18) return false; ya.add(q.l); ya.add(q.v); return true; });
    return L.slice(0, 3).map((q) => ({id: String(q.id), l: nm(q.l), v: nm(q.v)})); });
  await p0.close();
  ok('hay 3 partidos reales por jugarse para fabricar la boleta', P.length === 3, P.map((x) => x.l + ' - ' + x.v).join(' / '));
  const filas = [{sel: `Gana ${P[0].l}`, mercado: 'Resultado final', cuota: '1,85', cod: 'k|0'}, {sel: 'Más de 2,5', mercado: 'Total de goles', cuota: '1,90', cod: 'g|T:o:2.5'}, {sel: 'Sí', mercado: 'Ambos equipos marcan', cuota: '1,75', cod: 'g|btts'}].map((f, i) => Object.assign(f, P[i]));
  const IMG = await boletaImagenes(b, filas);
  if (SHOT) { fs.writeFileSync(`${SHOT}/aia_captura_1.png`, IMG.a); fs.writeFileSync(`${SHOT}/aia_captura_2.png`, IMG.z); }

  for (const [w, lang, ocr] of [[320, 'es', false], [390, 'es', true], [768, 'en', false], [1366, 'es', true], [2560, 'en', false]]) {
    const p = await pagina(b, {viewport: {width: w, height: 900}}); await arranque(p, lang);
    /* sin rol admin: no hay entrada y la página dice que no está disponible */
    await p.evaluate(ROL, 'usuario'); await p.evaluate(() => { location.hash = '#analisisia'; }); await p.waitForTimeout(700);
    const priv = await p.evaluate(() => ({no: !document.querySelector('#app .aia-h') && !!document.querySelector('#app .aia h1'), ent: document.querySelectorAll('.aia-in').length}));
    ok(`${w}px ${lang}: un usuario común no ve la página ni la entrada`, priv.no && priv.ent === 0, JSON.stringify(priv));
    /* admin: entrada visible en su cuenta y en el menú */
    await p.evaluate(ROL, 'admin'); await p.evaluate(() => { location.hash = '#cuenta'; }); await p.waitForTimeout(900);
    if (await p.locator('[data-bkform="cfg"] input[name=inicial]').count()) { await p.fill('[data-bkform="cfg"] input[name=inicial]', '100000'); await p.click('[data-bkform="cfg"] button[type=submit]'); await p.waitForTimeout(500); }
    const ent = await p.evaluate(() => ({card: document.querySelectorAll('#app .aia-card').length, menu: document.querySelectorAll('.aia-in[href="#analisisia"]').length}));
    ok(`${w}px ${lang}: el admin ve "Análisis IA con AnalyticData" en su cuenta y en el menú`, ent.card === 1 && ent.menu >= 2, JSON.stringify(ent));
    await p.click('#app .aia-card'); await p.waitForTimeout(800);
    const v = await p.evaluate(() => ({h: (document.querySelector('#app .aia-h h1') || {}).innerText || '', up: document.querySelectorAll('#app [data-bolfile="1"]').length, kps: document.querySelectorAll('#app .aia-kp').length, ov: document.documentElement.scrollWidth > innerWidth + 1}));
    ok(`${w}px ${lang}: la página abre con el botón de subir captura y el control de ganado y perdido`, /An[aá]lisis IA|AI analysis/.test(v.h) && v.up === 1 && v.kps === 4, JSON.stringify(v));
    ok(`${w}px ${lang}: sin desborde horizontal`, !v.ov);
    if (SHOT) await p.screenshot({path: `${SHOT}/aia_${w}_${lang}.png`, fullPage: true});

    if (ocr) {
      /* A) las dos capturas juntas */
      await p.setInputFiles('#app [data-bolfile="1"]', [archivo('boleta_1.png', IMG.a), archivo('boleta_2.png', IMG.z)]);
      const r1 = await esperarLectura(p);
      const esp = filas.map((f) => [f.cod]);
      ok(`${w}px: dos capturas juntas = una boleta de 3 partidos sin repetir el del corte`, r1.d && r1.d.n === 3 && JSON.stringify(r1.d.ids.slice().sort()) === JSON.stringify(P.map((x) => x.id).sort()), JSON.stringify(r1));
      ok(`${w}px: cada partido tiene su selección una sola vez`, r1.d && JSON.stringify(r1.d.ids.map((id) => r1.d.sels[r1.d.ids.indexOf(id)])) === JSON.stringify(P.map((x, i) => esp[i])), JSON.stringify(r1.d && r1.d.sels));
      const C = await p.evaluate(() => { const C = ADX.boleta.calcular(ADX.S.ui.bol.d); return {t: C.total, prod: C.res.reduce((a, r) => a * r.conj, 1), cuota: C.cuotaT, txt: document.querySelector('#app .bol-tot').innerText}; });
      ok(`${w}px: el % de cumplirse sale del motor (producto de los partidos) y compara con la casa`, C.t > 0 && C.t < 1 && Math.abs(C.t - C.prod) < 1e-9 && C.cuota > 5 && /%/.test(C.txt), `${(100 * C.t).toFixed(1)} % · cuota ${C.cuota && C.cuota.toFixed(2)}`);
      if (SHOT) await p.locator('#bol-rev').screenshot({path: `${SHOT}/aia_revision_${w}.png`});
      /* B) una captura y después sumar la otra */
      await p.click('#app [data-bolno]'); await p.waitForTimeout(300);
      await p.setInputFiles('#app [data-bolfile="1"]', [archivo('boleta_1.png', IMG.a)]);
      const r2 = await esperarLectura(p);
      ok(`${w}px: la 1.ª captura sola lee sus 2 partidos y ofrece sumar la otra`, r2.d && r2.d.n === 2 && await p.locator('#app [data-bolfile="sumar"]').count() === 1, JSON.stringify(r2));
      await p.setInputFiles('#app [data-bolfile="sumar"]', [archivo('boleta_2.png', IMG.z)]);
      const r3 = await esperarLectura(p);
      ok(`${w}px: sumar la 2.ª captura completa la misma boleta (3 partidos, 2 capturas, sin duplicados)`, r3.d && r3.d.n === 3 && r3.d.cap === 2 && r3.d.sels.every((s) => s.length === 1), JSON.stringify(r3));
      /* C) agregar a la banca y marcar ganada */
      const imp = await p.inputValue('#app [data-bolimp]');
      ok(`${w}px: el importe de la boleta se leyó`, Number(imp) === 1000, imp);
      await p.click('#app [data-bolok]'); await p.waitForTimeout(600);
      const reg = await p.evaluate(() => { const R = ADX.banca.leer().reg; return R.length ? {n: R.length, t: R[R.length - 1].t, prob: R[R.length - 1].prob, nota: R[R.length - 1].nota} : null; });
      ok(`${w}px: la boleta queda en Mi banca con su %`, reg && reg.n === 1 && Number(reg.prob) > 0 && /captura/i.test(reg.nota), JSON.stringify(reg));
      await p.selectOption(`#app .aia-lista select[data-bkest="${reg.t}"]`, 'ganado'); await p.waitForTimeout(500);
      const kp = await p.evaluate(() => [...document.querySelectorAll('#app .aia-kp')].map((e) => e.innerText.replace(/\s+/g, ' ')));
      ok(`${w}px: al marcarla ganada, el control muestra lo ganado y el neto`, /1 boleta ganada/.test(kp[0]) && !/s\/d/.test(kp[0]) && /\+/.test(kp[2]), kp.join(' | '));
      if (SHOT) await p.screenshot({path: `${SHOT}/aia_final_${w}.png`, fullPage: true});
    }
    ok(`${w}px ${lang}: sin errores de JavaScript`, p.errs.length === 0, p.errs.slice(0, 2).join(' | '));
    await p.close();
  }
  await b.close();
  const f = R.filter((x) => !x).length; console.log(`\n${R.length - f} OK, ${f} fallas`); process.exit(f ? 1 : 0);
})();
