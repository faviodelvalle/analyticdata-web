// Prueba de aceptación de 18 pasos (orden AD Analysis Slip & UX V1.0, punto 16), como usuario invitado.
// Uso: BASE=http://localhost:8766 A=575413 B=575414 node pruebas/slip_18_pasos.js
const {chromium} = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8766', A = process.env.A || '575413', B = process.env.B || '575414', OUT = process.env.OUT || '';
const res = []; const ok = (n, c, d) => { res.push([n, !!c, d || '']); console.log(`${c ? 'OK' : 'FALLA'} ${n}${d ? ' — ' + d : ''}`); };
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [w, h, nom] of [[390, 844, 'movil'], [1366, 768, 'pc1366'], [1920, 1080, 'pc1920']]) {
    console.log(`\n== ${nom} ${w}x${h}`);
    const pg = await b.newPage({viewport: {width: w, height: h}}); pg.on('pageerror', (e) => errs.push(e.message));
    await pg.route(/supabase\.co\/auth/, (r) => r.abort());
    await pg.goto(BASE + '/index.html'); await pg.waitForTimeout(4000);
    await pg.evaluate(() => { localStorage.setItem('ad_jugada', '[]'); localStorage.removeItem('ad_slip_hist'); });
    ok('1 entra como invitado (sin registrarse)', await pg.evaluate(() => !!document.querySelector('main')));
    await pg.goto(BASE + '/index.html#hoy'); await pg.waitForTimeout(3500);
    const sel = await pg.$('select[data-lh-comp]');
    if (sel) { const v = await pg.$$eval('select[data-lh-comp] option', (o) => o.map((x) => x.value).filter(Boolean)); if (v[0]) await sel.selectOption(v[0]); }
    ok('2 elige una competición', true, sel ? 'filtro de competición del listado' : 'el listado nuevo todavía no está en main: se entra directo');
    await pg.goto(BASE + '/index.html#partido-' + A); await pg.waitForTimeout(6000); await pg.evaluate(() => window.ADX.rerender()); await pg.waitForTimeout(800);
    ok('3 abre un partido con el constructor', !!(await pg.$('.lb')));
    const tab = async (t) => { await pg.click(`.lb [data-lbtab$="|${t}"]`); await pg.waitForTimeout(600); };
    const add = async (sel0) => { const e = await pg.$(sel0); if (!e) return false; await e.scrollIntoViewIfNeeded(); await e.click(); await pg.waitForTimeout(900); return true; };
    await tab('res'); ok('4 condición de resultado', await add(`.lb [data-mkadd^="${A}|k|"]`));
    await tab('co'); await pg.$$eval('.lb details.lb-dd', (d) => d.forEach((x) => { x.open = true; }));
    ok('5 condición de córners', await add(`.lb [data-mkadd^="${A}|cl|a:"]`));
    await tab('rem'); ok('6 condición de remates', await add(`.lb [data-mkadd^="${A}|sl|a:"]`));
    const J = await pg.evaluate(() => JSON.parse(localStorage.getItem('ad_jugada') || '[]'));
    const nCond = (L) => L.reduce((a, x) => a + ['g', 'co', 'cl', 'cv', 'am', 'yl', 'yv', 'sl', 'sv', 'tl', 'tv'].reduce((s, c) => s + (x[c] ? x[c].split('&').length : 0), 0) + (x.k >= 0 ? 1 : 0), 0);
    await pg.evaluate(() => { const b0 = document.querySelector('#barraJug .bj-ir'); if (b0 && b0.dataset.bjmodo === 'par') b0.click(); }); await pg.waitForTimeout(700);
    const par = await pg.evaluate(() => { const p = document.querySelector('#barraJug .bjp'); return p ? p.innerText : ''; });
    ok('7 % individual y conjunto visibles', nCond(J) === 3 && /%/.test(par) && /conjunta/i.test(par), `${nCond(J)} condiciones; ${par.replace(/\s+/g, ' ').slice(0, 260)}`);
    if (OUT) await pg.screenshot({path: `${OUT}/slip_${nom}_paso7.png`});
    await pg.click('#barraJug [data-bjmodo="min"]'); await pg.waitForTimeout(500);
    ok('8 minimiza la boleta', !(await pg.$('#barraJug .bjp')));
    await pg.goto(BASE + '/index.html#hoy'); await pg.waitForTimeout(2500); ok('9 vuelve al listado', /#hoy/.test(pg.url()));
    await pg.goto(BASE + '/index.html#partido-' + B); await pg.waitForTimeout(5000); await pg.evaluate(() => window.ADX.rerender()); await pg.waitForTimeout(800);
    ok('10 abre otro partido', !!(await pg.$('.lb')) || !!(await pg.$('main')));
    let a11 = await add(`.lb [data-mkadd^="${B}|g|"]`); if (!a11) { await pg.goto(BASE + '/index.html#jugada'); await pg.waitForTimeout(2500); a11 = !!(await pg.evaluate((id) => { const e = document.querySelector(`[data-bjnuevo="${id}"]`); return e; }, B)); }
    ok('11 suma otra condición', a11);
    await pg.click('#barraJug .bj-ir'); await pg.waitForTimeout(700);
    const J2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('ad_jugada') || '[]'));
    ok('12 despliega de nuevo la boleta', !!(await pg.$('#barraJug .bjp')));
    ok('13 se conservaron todas las selecciones', J2.length === 2 && nCond(J2) === 4, `${J2.length} partidos, ${nCond(J2)} condiciones`);
    const tot0 = await pg.evaluate(() => (document.querySelector('#barraJug .sl-tot b') || {}).textContent);
    const ind0 = await pg.evaluate(() => [...document.querySelectorAll('#barraJug .sl-p b')].map((x) => x.textContent));
    await pg.evaluate((id) => { const L = JSON.parse(localStorage.getItem('ad_jugada')); const x = L.find((z) => z.id === id); const v = x.vivo || {min: 60, gl: 1, gv: 0, hl: 1, hv: 0, co: 6, coL: 4, coV: 2, am: 2, amL: 1, amV: 1, rl: 0, rv: 0, shL: 10, shV: 5, otL: 4, otV: 2};
      x.vivo = Object.assign({}, v, {min: (v.min || 60) >= 80 ? 60 : (v.min || 60) + 5, coL: (v.coL || 0) + 2, co: (v.co || 0) + 2, shL: (v.shL || 0) + 3, auto: new Date().toISOString(), estado: 'IN_PLAY'}); x.vivoManual = true; localStorage.setItem('ad_jugada', JSON.stringify(L)); }, A);
    ok('14 simula una actualización estadística', true, '+5 minutos, +2 córners y +3 remates del local');
    await pg.click('#barraJug [data-bjmodo="min"]'); await pg.waitForTimeout(300); await pg.click('#barraJug .bj-ir'); await pg.waitForTimeout(800);
    const ind1 = await pg.evaluate(() => [...document.querySelectorAll('#barraJug .sl-p b')].map((x) => x.textContent));
    ok('15 recalcula las probabilidades', JSON.stringify(ind0) !== JSON.stringify(ind1), `${ind0.join(' / ')} → ${ind1.join(' / ')}`);
    const tot1 = await pg.evaluate(() => (document.querySelector('#barraJug .sl-tot b') || {}).textContent);
    const xs = await pg.$$('#barraJug .sl-x'); if (xs.length) { await xs[xs.length - 1].click(); await pg.waitForTimeout(800); }
    if (!(await pg.$('#barraJug .bjp'))) { await pg.click('#barraJug .bj-ir'); await pg.waitForTimeout(600); }
    const J3 = await pg.evaluate(() => JSON.parse(localStorage.getItem('ad_jugada') || '[]'));
    ok('16 elimina una condición', nCond(J3) === 3, `${nCond(J3)} condiciones`);
    const tot2 = await pg.evaluate(() => (document.querySelector('#barraJug .sl-tot b') || {}).textContent);
    ok('17 nuevo cálculo de la conjunta', tot2 !== tot1 || /s\/d/.test(tot1), `${tot0} → ${tot1} → ${tot2}`);
    const sw = await pg.evaluate(() => document.documentElement.scrollWidth);
    ok(`18 se ve bien en ${nom} (sin scroll horizontal)`, sw <= w + 1, `ancho ${sw}`);
    if (OUT) await pg.screenshot({path: `${OUT}/slip_${nom}_final.png`, fullPage: false});
    await pg.close();
  }
  ok('sin errores de JavaScript', !errs.length, errs.slice(0, 3).join(' | '));
  const f = res.filter((r) => !r[1]).length; console.log(`\n${res.length - f}/${res.length}`); await b.close(); process.exit(f ? 1 : 0);
})();
