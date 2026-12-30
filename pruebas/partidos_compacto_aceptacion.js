/* Partidos compacto y todo negro (FAVIO 19-dic-2026, iPhone: "todavía está en azul… el partido en el celular se ve muy feo,
   tiene que ser más chico, así entra más información, más centrado").
   Revisa: filas de partido bajas, sin desborde ni nombres encimados, toques de 44 px de alto, la fila lleva al análisis,
   las funciones de antes siguen (favoritos, 1 X 2, pestañas, orden, plegar) y ninguna pantalla conserva fondos azul noche.
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/partidos_compacto_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
/* mismo criterio que negro.js: oscuro con fuerte tinte azul */
const NAVY = `(c) => { const m = c.match(/rgba?\\((\\d+), (\\d+), (\\d+)(?:, ([\\d.]+))?/); if (!m) return false;
  const [r, g, b, a] = [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
  return a > 0.3 && Math.max(r, g, b) <= 0x5A && b - r >= 21 && b >= 1.8 * Math.max(r, 1) && b >= g && g - r <= 22; }`;
(async () => {
  const b = await chromium.launch();
  for (const w of [320, 390, 768, 1440]) {
    const ctx = await b.newContext({viewport: {width: w, height: 900}}); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:8777/#partidos'); await p.waitForTimeout(3500);
    await p.click('[data-agtab=proximos]'); await p.waitForTimeout(500);
    const hayHoy = await p.$('[data-agvent=hoy]'); if (hayHoy) { await p.click('[data-agvent=hoy]'); await p.waitForTimeout(400); }
    let n = await p.$$eval('.ag-card', (x) => x.length);
    if (!n) { await p.click('[data-agvent=7d]'); await p.waitForTimeout(400); n = await p.$$eval('.ag-card', (x) => x.length); }
    chk(n > 0, `${w}: hay filas de partido (${n})`);
    const r = await p.evaluate((navy) => { const NAV = eval(navy), C = [...document.querySelectorAll('.ag-card')];
      const alto = Math.max(0, ...C.filter((c) => !c.querySelector('.pf')).map((c) => c.getBoundingClientRect().height)), altoPf = Math.max(0, ...C.filter((c) => c.querySelector('.pf')).map((c) => c.getBoundingClientRect().height));
      const fuera = C.filter((c) => { const R = c.getBoundingClientRect(); return [...c.querySelectorAll('.ag-nm,.ag-op,.ag-fav,.ag-t')].some((e) => { const q = e.getBoundingClientRect(); return q.left < R.left - 1 || q.right > R.right + 1; }); }).length;
      const encima = C.filter((c) => { const nm = [...c.querySelectorAll('.ag-nm')].map((e) => e.getBoundingClientRect()), op = c.querySelector('.ag-1x2,.ag-sin'); if (!op) return false; const o = op.getBoundingClientRect(); return nm.some((q) => q.right > o.left + 1); }).length;
      const toques = [...document.querySelectorAll('.ag-card .ag-op, .ag-card .ag-fav, .ag-card a.ag-ir, .ag-tabs button')].filter((e) => e.getBoundingClientRect().height < 44 - 0.5).length;
      const link = C.filter((c) => c.querySelector('a.ag-ir[href^="#partido-"]')).length;
      const conProb = C.filter((c) => c.querySelectorAll('.ag-op').length === 3).length;
      const fondo = [...document.querySelectorAll('#app *, body, header.top, .tabbar')].filter((e) => { const s = getComputedStyle(e); if (s.display === 'none') return false; const bi = s.backgroundImage; return NAV(s.backgroundColor) || (bi && bi !== 'none' && (bi.match(/rgba?\([^)]+\)/g) || []).some(NAV)); }).length;
      return {alto, altoPf, fuera, encima, toques, link, conProb, fondo, desb: document.documentElement.scrollWidth > innerWidth, n: C.length,
        guia: !!document.querySelector('.ag-guia'), card: getComputedStyle(C[0]).backgroundColor, tabs: getComputedStyle(document.querySelector('.ag-tabs')).backgroundColor};
    }, NAVY);
    chk(r.alto <= 64, `${w}: cada partido ocupa una fila baja (máx ${Math.round(r.alto)} px; antes 125 px)`);
    chk(r.altoPf <= 84, `${w}: con puesto y termómetro (30-dic) la fila sigue baja (máx ${Math.round(r.altoPf)} px, una línea chica más por equipo)`);
    chk(!r.desb, `${w}: sin desborde horizontal`);
    chk(r.fuera === 0, `${w}: nada se sale de su fila`);
    chk(r.encima === 0, `${w}: los nombres no se enciman con las casillas 1 X 2`);
    chk(r.toques === 0, `${w}: pestañas, casillas, estrella y fila con 44 px de alto`);
    chk(r.link > 0, `${w}: la fila lleva al análisis (#partido-…) en ${r.link} de ${r.n}`);
    chk(r.conProb > 0, `${w}: probabilidades 1 X 2 del modelo presentes (${r.conProb})`);
    chk(r.guia, `${w}: una línea de orientación arriba de la lista`);
    const sumas = await p.$$eval('.ag-card .ag-1x2', (G) => G.map((g) => [...g.querySelectorAll('.ag-op b')].reduce((s2, b) => s2 + parseInt(b.textContent, 10), 0)));
    chk(sumas.length > 0 && sumas.every((x) => x === 100), `${w}: 1 + X + 2 suman 100 en todas las filas (${[...new Set(sumas)].join(', ')})`);
    { const sub = await p.$eval('.ag-sub', (e) => e.textContent).catch(() => ''), m = sub.match(/Los (\d+) partidos/), n = await p.$$eval('.ag-lst > *', (r) => r.length).catch(() => 0);
      chk(!m || +m[1] === n, `${w}: el subtítulo dice ${m ? m[1] : '—'} y se ven ${n}`); }
    chk(/competici/.test(await p.$eval('.ag-uni', (e) => e.textContent).catch(() => '')), `${w}: se ve el universo de la lista`);
    chk(r.fondo === 0, `${w}: Partidos sin fondos azul noche (fila ${r.card}, pestañas ${r.tabs})`);
    if (w === 390) {
      /* funciones de antes: favorito, plegar, orden por hora (lista sin grupos con la liga en cada fila) */
      const id = await p.$eval('.ag-fav', (e) => e.dataset.agfav);
      await p.click(`.ag-fav[data-agfav="${id}"]`); await p.waitForTimeout(300);
      chk(await p.$eval(`.ag-fav[data-agfav="${id}"]`, (e) => e.getAttribute('aria-pressed') === 'true'), 'la estrella guarda el favorito');
      await p.click('[data-agtab=favoritos]'); await p.waitForTimeout(300);
      chk(await p.$$eval('.ag-card', (x) => x.length) >= 1, 'el favorito aparece en Favoritos');
      await p.click(`.ag-fav[data-agfav="${id}"]`); await p.waitForTimeout(300);
      await p.click('[data-agtab=proximos]'); await p.waitForTimeout(300);
      await p.click('[data-agpleg]'); await p.waitForTimeout(300);
      chk(await p.$$eval('details.ag-grp[open]', (x) => x.length) === 0, 'Contraer todas sigue funcionando');
      await p.click('[data-agpleg]'); await p.waitForTimeout(300);
      await p.selectOption('[data-agord]', 'hora'); await p.waitForTimeout(300);
      chk(await p.$$eval('.ag-card .ag-lgm', (x) => x.length) > 0, 'orden por hora: cada fila muestra su liga');
      await p.selectOption('[data-agord]', 'ligas'); await p.waitForTimeout(300);
      await p.click('[data-agtab=destacados]'); await p.waitForTimeout(400);
      const d = await p.evaluate(() => ({n: document.querySelectorAll('.ag-card').length, txt: (document.querySelector('.ag-sub') || {}).innerText || '', tn: document.querySelectorAll('.ag-tn').length}));
      chk(d.n > 0 && d.n <= 8 && /importantes/.test(d.txt) && d.txt.length < 140, `Destacados: ${d.n} partidos y un texto corto (${d.txt.length} letras)`);
      chk(d.tn > 0, 'Destacados: la tendencia por liga sigue');
      await p.click('[data-agtab=resultados]'); await p.waitForTimeout(400);
      chk(await p.$$eval('.vacio, .ag-card', (x) => x.length) > 0, 'Resultados sigue mostrando filas o un aviso');
      await p.screenshot({path: '/tmp/partidos_390.png'});
    }
    chk(errs.length === 0, `${w}: sin errores ${errs.join(' | ')}`);
    await ctx.close();
  }
  /* todo negro: otras pantallas del sitio */
  const ctx = await b.newContext({viewport: {width: 390, height: 844}}); const p = await ctx.newPage();
  const rutas = ['inicio', 'portada', 'estadisticas', 'simulador', 'jugada', 'banca', 'perfil', 'prepartido', 'envivo', 'competiciones', 'equipos', 'tactical', 'creator', 'scouting', 'modelos', 'espejo', 'prueba', 'fuentes', 'planes', 'calendario', 'mercados', 'hoy'];
  const azules = [];
  for (const r of rutas) {
    await p.goto('http://localhost:8777/#' + r); await p.waitForTimeout(1500);
    const n = await p.evaluate((navy) => { const NAV = eval(navy); return [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); if (s.display === 'none') return false; const bi = s.backgroundImage; return NAV(s.backgroundColor) || (bi && bi !== 'none' && (bi.match(/rgba?\([^)]+\)/g) || []).some(NAV)); }).length; }, NAVY);
    if (n) azules.push(`${r} ${n}`);
  }
  chk(azules.length === 0, `todo negro: ${rutas.length} pantallas sin fondos azul noche ${azules.join(', ')}`);
  const v = await p.evaluate(() => [window.ADNegro.valor('#131D33'), window.ADNegro.valor('#262E3A'), window.ADNegro.valor('#00E5FF'), window.ADNegro.valor('linear-gradient(#0E1628, #22C55E)')]);
  chk(v[0] === '#0c1013' && v[1] === '#262E3A' && v[2] === '#00E5FF' && v[3] === 'linear-gradient(#07090a, #22C55E)', `negro.js: azul noche → negro; escala negra y acentos intactos (${v.join(' · ')})`);
  await b.close();
  console.log(`\n${ok}/${ok + mal} verificaciones`); process.exit(mal ? 1 : 0);
})();
