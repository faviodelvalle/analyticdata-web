/* Aceptación de la orden Simulador Multimercado V4.0 (8-dic-2026): coherencia de líneas, intervalos, doble oportunidad,
   resultado por tiempo y exacto, mercados s/d y simulador de umbrales. Uso: BASE=http://localhost:8765/index.html node pruebas/multimercado_v4_aceptacion.js */
const {chromium} = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/index.html';
(async () => {
  const b = await chromium.launch(); let ok = 0, mal = 0; const t = (n, c, d = '') => { c ? ok++ : mal++; console.log(c ? 'OK' : 'FALLA', n, d); };
  for (const [w, lang] of [[320, 'es'], [390, 'es'], [768, 'en'], [1440, 'es']]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}), p = await ctx.newPage(), errs = [];
    await p.route(/supabase\.co/, (r) => r.abort()); p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
    await p.goto(BASE + (lang === 'en' ? '?idiomas=prueba' : '') + '#jugada'); await p.waitForTimeout(2500);
    await p.evaluate((lang) => { localStorage.clear(); if (lang === 'en') ADX.idiomas.cambiar('en'); ADX.S.cfg.sesion = {fan: 'X', demo: true}; ADX.S.ui.bjVista = 'merc'; ADX.rerender(); }, lang);
    await p.waitForTimeout(400); await p.locator('[data-mkej]').first().evaluate((x) => x.click()); await p.waitForTimeout(600);
    if (w === 390) {
      const r = await p.evaluate(() => {
        const pr = ADX.S.byId.get(575420), G = (c) => ADX.jugada.pElec(pr, -1, c), mono = (pre, a, z) => { const v = []; for (let n = a; n <= z; n++) v.push(G(`${pre}:o:${n + 0.5}`)); return v.every((x, i) => !i || x <= v[i - 1] + 1e-12) && v.every((x) => x >= 0 && x <= 1); };
        const ex = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) ex.push(G(`L:e:${i}&V:e:${j}`));
        const m = pr.m;
        return {mono: ['T', 'H1', 'H2', 'L', 'V'].every((q) => mono(q, 0, 7)), ou: [G('T:o:2.5') + G('T:u:2.5')], inter: [G('T:o:1.5&T:u:5.5'), G('T:o:1.5') - G('T:o:5.5')], o25o15: G('T:o:2.5') <= G('T:o:1.5'),
          r1: G('R1:1') + G('R1:X') + G('R1:2'), r2: G('R2:1') + G('R2:X') + G('R2:2'), ex: ex.reduce((a, x) => a + x, 0), dc: [m.p1 + m.px], contra: G('T:o:3.5&T:u:2.5'), h12: [G('H1:o:0.5&H2:u:0.5&T:u:0.5')]};
      });
      t('líneas coherentes (más de 2,5 ≤ más de 1,5, en total, tiempos y equipos)', r.mono && r.o25o15);
      t('más + menos de la misma línea = 100 %', Math.abs(r.ou[0] - 1) < 1e-9, r.ou[0].toFixed(6));
      t('más de 1,5 y menos de 5,5 = entre 2 y 5 goles', Math.abs(r.inter[0] - r.inter[1]) < 1e-9, r.inter.map((x) => x.toFixed(4)).join(' = '));
      t('resultado 1.er tiempo suma 100 %', Math.abs(r.r1 - 1) < 1e-9, r.r1.toFixed(6));
      t('resultado 2.º tiempo suma 100 %', Math.abs(r.r2 - 1) < 1e-9, r.r2.toFixed(6));
      t('resultados exactos 0-3 suman menos de 100 %', r.ex > 0.5 && r.ex < 1, r.ex.toFixed(4));
      t('contradictorias (más de 3,5 y menos de 2,5) = 0', r.contra === 0, String(r.contra));
      t('imposible (gol en el 1.er tiempo y 0 en total) = 0', r.h12[0] === 0, String(r.h12[0]));
      const v = await p.evaluate(() => { document.querySelectorAll('.cv-g').forEach((d) => { d.open = true; }); const g = [...document.querySelectorAll('.cv-g summary')].map((x) => x.innerText); const dc = [...document.querySelectorAll('[data-mko^="575420|k|3"]')].map((x) => x.innerText); const nd = [...document.querySelectorAll('[data-mko*="|rt|"],[data-mko*="|jug|"]')].map((x) => x.innerText); const eqc = [...document.querySelectorAll('[data-mko*="|col|"]')].map((x) => x.innerText); return {g, dc, nd, eqc, pend: document.body.innerText.includes('Pendiente')}; });
      t('nuevos bloques: doble oportunidad, 2.º tiempo, resultado exacto, por equipo, remates, jugadores', ['Doble oportunidad', '2.º tiempo', 'Resultado exacto', 'Córners por equipo', 'Remates', 'Jugadores'].every((k) => v.g.some((x) => x.includes(k))), String(v.g.length) + ' bloques');
      t('mercados sin datos dicen s/d, nunca "Pendiente"', v.nd.length >= 4 && v.nd.every((x) => /s\/d/.test(x)) && !v.pend, `${v.nd.length} líneas`);
      t('córners por equipo con % del modelo por equipo (Man United y Leipzig están en las ligas medidas)', v.eqc.length >= 6 && v.eqc.every((x) => /%/.test(x)), `${v.eqc.length} líneas`);
      await p.evaluate(() => { ADX.S.ui.bjVista = 'evol'; ADX.rerender(); }); await p.waitForTimeout(300);
      const sim = async (pp, n, d) => p.evaluate(([pp, n, d]) => { for (const [k, v] of [['p', pp], ['n', n], ['d', d]]) { const r = document.querySelector(`[data-bjsim="${k}"]`); r.value = v; r.dispatchEvent(new Event('input', {bubbles: true})); } return {k: document.querySelector('#mkSimOut .ma-k4 b').innerText, u: [...document.querySelectorAll('.cv-umb td')].map((x) => x.innerText)}; }, [pp, n, d]);
      const s1 = await sim(90, 6, 0), s2 = await sim(90, 6, 100), s3 = await sim(90, 10, 0);
      t('simulador: 90 % y 6 condiciones = 53,14 %', /53[,.]14/.test(s1.k), s1.k);
      t('simulador: dependencia total = 90 %', /90[,.]00/.test(s2.k), s2.k);
      t('simulador: 10 condiciones = 34,87 %', /34[,.]87/.test(s3.k), s3.k);
      t('umbrales: al 90 %, 11 condiciones antes de bajar del 30 %', s3.u[1] === '11', s3.u.join(' '));
      await p.screenshot({path: 'multimercado_390.png', fullPage: false});
    }
    const sw = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    t(`${w}px ${lang}: sin desborde`, sw[0] <= sw[1], sw.join('/')); t(`${w}px ${lang}: sin errores`, !errs.length, errs.join(' | '));
    await ctx.close();
  }
  console.log(`${ok}/${ok + mal}`); await b.close(); process.exit(mal ? 1 : 0);
})();
