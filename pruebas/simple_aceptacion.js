/* AD Analytics en cuatro pantallas (simple.js, 30-dic-2026). Datos del repo; el en vivo se simula sobre un partido real de la base.
   Uso: servir la raíz en 8777 (o BASE=http://...) y correr: node pruebas/simple_aceptacion.js [bloque]   bloques: anchos | dueno | publico | apagada | captura */
const {chromium} = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8777', solo = process.argv[2];
let ok = 0, mal = 0; const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const num = (t) => Number(String(t).replace(/[^\d,]/g, '').replace(',', '.'));
async function abrir(b, w, o = {}) {
  const ctx = await b.newContext({viewport: {width: w, height: w < 700 ? 844 : 900}, hasTouch: w < 1100}), p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message)); p.on('dialog', (d) => { p.dlg = d.message(); d.accept(); });
  await p.route(/media\.api-sports\.io|crests|jsdelivr/, (r) => r.abort());
  await p.route(/supabase\.co/, (r) => { if (o.cuelga) return; const u = r.request().url(); const q = o.vivo && /\/vivo_af\?/.test(u) ? o.vivo : []; return r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(q)}); });
  await p.addInitScript((c) => { if (c.duenio) window.AD_PRUEBA_PRIVADA = true; if (c.pct) window.AD_PORCENTAJES = c.pct; if (c.ls && !sessionStorage.x) { sessionStorage.x = 1; for (const k in c.ls) localStorage.setItem(k, c.ls[k]); } }, {duenio: o.duenio, pct: o.pct, ls: o.ls});
  return p;
}
const ir = async (p, h, q = '?simple=1') => { await p.goto(`${BASE}/index.html${q}#${h}`); await p.waitForFunction(() => window.ADX && ADX.S && ADX.S.P && ADX.S.P.length && !document.getElementById('carga'), null, {timeout: 20000}); await p.waitForTimeout(700); };
/* dos partidos por jugar, con modelo y de fechas próximas */
const proximos = (p) => p.evaluate(() => ADX.S.P.filter((q) => q.m && q.m.p1 != null && Date.parse(q.f) > Date.now() + 36e5).sort((a, b) => a.f.localeCompare(b.f)).slice(0, 2).map((q) => ({id: q.id, k: ADX.jugada.pElec(q, 0, ''), g: ADX.jugada.pElec(q, -1, 'T:o:2.5'), kg: ADX.jugada.pElec(q, 0, 'T:o:2.5')})));
const B = {
  async anchos(b) {
    await Promise.all([320, 360, 390, 480, 768, 1024, 1280, 1440, 1920, 2560].map(async (w) => {
      const p = await abrir(b, w, {duenio: true}); await ir(p, 'partidos');
      const [x] = await proximos(p); await p.evaluate((id) => { ADX.jugada.poner([{id: String(id), t: 'Equipo Uno De Nombre Muy Largo - Equipo Dos De Nombre Muy Largo', k: 0, g: 'T:o:2.5', c: 'PL'}]); }, x.id);
      for (const h of ['partidos', 'jugada', 'historial', 'mas', 'envivo']) {
        await p.evaluate((z) => { location.hash = z; }, h); await p.waitForTimeout(350); if (h === 'partidos') { const f = p.locator('button.sx-f').first(); if (await f.count()) await f.click(); }
        const r = await p.evaluate(() => ({ov: document.documentElement.scrollWidth - innerWidth, ch: [...document.querySelectorAll('.sx button,.sx .btn,.sx select,.sx-pie a,.sx-mg a,#tabbar a')].filter((e) => { const z = e.getBoundingClientRect(); return z.width && (z.height < 43.5 || z.width < 43.5); }).map((e) => e.outerHTML.slice(0, 80)),
          menus: ['#menu', '#tabbar', '#side'].filter((q) => { const e = document.querySelector(q), z = e.getBoundingClientRect(); return getComputedStyle(e).visibility !== 'hidden' && z.width && z.height; }).length}));
        chk(r.ov <= 0 && !r.ch.length && r.menus === 1, `${w}px #${h}: sin desborde, controles de 44 px, un solo menú ${r.ov > 0 || r.ch.length || r.menus !== 1 ? JSON.stringify(r) : ''}`);
      }
      chk(!p.errs.length, `${w}px sin errores ${p.errs.join(' | ')}`); await p.context().close();
    }));
  },
  async dueno(b) {
    const p = await abrir(b, 390, {duenio: true}); await ir(p, 'partidos'); const [x, y] = await proximos(p);
    chk((await p.locator('#tabbar a span:not(.sr)').allInnerTexts()).join() === 'Partidos,En vivo,Mi boleta,Historial', 'cuatro destinos');
    const dia = await p.evaluate((id) => { const d = new Date(ADX.S.byId.get(id).f), h = new Date(); d.setHours(12, 0, 0, 0); h.setHours(12, 0, 0, 0); return Math.round((d - h) / 864e5); }, x.id);
    if (dia >= 0 && dia <= 7) { await p.locator(`[data-sx-dia="${dia}"]`).click(); await p.locator(`[data-sx-ab="b${x.id}"]`).click(); await p.locator(`[data-mkadd="${x.id}|k|0"]`).click(); await p.locator(`[data-mkadd="${x.id}|g|T:o:2.5"]`).click();
      chk(await p.locator('.sx-o[aria-pressed=true]').count() === 2, 'dos selecciones marcadas en el partido'); chk((await p.locator('.sx-d').innerText()).includes('no son probabilidades') || await p.evaluate((id) => !document.querySelector('.sx-tb'), x.id), 'datos observados separados de la estimación'); }
    else await p.evaluate((id) => ADX.jugada.poner([{id: String(id), t: 'A - B', k: 0, g: 'T:o:2.5'}]), x.id);
    await p.locator('#tabbar a[href="#jugada"]').click(); await p.waitForTimeout(300);
    const g1 = num(await p.locator('.sx-big').innerText()); chk(Math.abs(g1 - 100 * x.kg) <= 0.51, `mismo partido: conjunta ${g1} % = modelo ${(100 * x.kg).toFixed(1)} % (multiplicando: ${(100 * x.k * x.g).toFixed(1)} %)`);
    if (Math.abs(x.kg - x.k * x.g) >= 0.005) chk((await p.locator('.sx-k').innerText()).includes('Multiplicando'), 'explica la diferencia con multiplicar');
    await p.evaluate((id) => { ADX.jugada.poner(ADX.jugada.leer().concat([{id: String(id), t: 'C - D', k: 0, g: ''}])); ADX.rerender(); }, y.id);
    const g2 = num(await p.locator('.sx-big').innerText()); chk(Math.abs(g2 - 100 * x.kg * y.k) <= 0.51, 'dos partidos: producto de las conjuntas'); chk((await p.locator('.sx-k').innerText()).includes('no una garantía'), 'aviso de estimación');
    chk(await p.locator('#tabbar .sx-c').innerText().then((t) => t.startsWith('2')), 'el menú cuenta 2 partidos');
    await p.locator('[data-sx-guardar]').click(); await p.locator('[data-sx-guardar]').click(); chk((await p.locator('.sx-av').innerText()).includes('ya estaba guardada'), 'guardar dos veces no duplica');
    await p.evaluate(() => { location.hash = 'historial'; }); await p.waitForTimeout(300); chk(await p.locator('.sx-hl li').count() === 1 && (await p.locator('.sx-hl').innerText()).includes('Pendiente'), 'historial: una boleta pendiente'); chk((await p.locator('.sx-big').innerText()) === '—', 'sin terminadas no muestra un cero');
    /* terminado: se cumple y no se cumple */
    const r = await p.evaluate((id) => { const q = ADX.S.byId.get(id); const o = {st: q.st, gl: q.gl, gv: q.gv}; const L = JSON.parse(localStorage.ad_analisis_guardados); L[0].partidos = L[0].partidos.filter((z) => String(z.id) === String(id)); localStorage.ad_analisis_guardados = JSON.stringify(L); const t = []; for (const [st, a, c] of [['IN_PLAY', 3, 0], ['FINISHED', 3, 0], ['FINISHED', 1, 0]]) { Object.assign(q, {st, gl: a, gv: c}); ADX.rerender(); t.push(document.querySelector('.sx-hl em').innerText); } Object.assign(q, o); return t; }, x.id);
    chk(r.join() === 'Pendiente,Se cumplió,No se cumplió', `no liquida un partido en juego: ${r.join(' / ')}`);
    await p.evaluate(() => { location.hash = 'jugada'; }); await p.waitForTimeout(300); const n = await p.locator('.sx-b').count(); await p.locator('.sx-x').last().click(); chk(await p.locator('.sx-b').count() === n - 1, 'quitar la única selección saca el partido');
    await p.locator('a[href="#jugada-completa"]').click(); await p.waitForTimeout(400); chk(await p.locator('.ma-pg').count() === 1, 'la vista detallada sigue entera');
    for (const h of ['partidos-completa', 'inicio-completo', 'hoy', 'prepartido', 'calendario', 'competiciones', 'boleta', 'banca', 'seguimiento', 'prueba', 'espejo', 'modelos', 'fuentes', 'lab', 'simulador', 'desafio', 'portal', 'mi', 'destacados', 'cuenta', 'perfil', 'planes', 'ayuda', 'analisis', 'rendimiento', 'mercados', 'probabilidades', 'analizador', 'estadisticas', 'selecciones', 'buscar']) { await p.evaluate((z) => { location.hash = z; }, h); await p.waitForTimeout(120); const t = (await p.locator('#app').innerText()).length; if (t < 60) chk(false, `#${h} vacía`); }
    chk(!p.errs.length, `31 direcciones anteriores abren sin errores ${p.errs.join(' | ')}`); await p.context().close();
  },
  async vivo(b) {   /* partido de la base que figura en la agenda del proveedor, puesto en juego 2-0 al 70' */
    const p0 = await abrir(b, 1280, {duenio: true}); await ir(p0, 'partidos'); await p0.waitForTimeout(1200);
    const x = await p0.evaluate(() => { const e = ADX.enlacesBase().find((q) => { const s = ADX.S.byId.get(q.base); return s && s.m && s.m.p1 != null && s.st !== 'FINISHED'; }); return e && {base: e.base, api: e.id, lg: e.lg, l: e.l[1], v: e.v[1], f: e.f}; }); await p0.context().close();
    if (!x) { console.log('AVISO sin partidos enlazados por jugar: bloque vivo no corrido'); return; }
    const now = Date.now(), fila = {id: x.api, liga: x.lg, estado: '2H', minuto: 70, extra: null, inicio: new Date(now - 88 * 60e3).toISOString(), actualizado: new Date(now).toISOString(), stats_hora: new Date(now).toISOString(), l: x.l, v: x.v, gl: 2, gv: 0, hl: 1, hv: 0, rojas_l: 0, rojas_v: 0, corners_l: 5, corners_v: 2, ev: [], stats: [['Total Shots', 14, 6], ['Shots on Goal', 6, 2], ['Corner Kicks', 5, 2], ['Ball Possession', '58%', '42%'], ['Yellow Cards', 1, 2]]};
    const p = await abrir(b, 1280, {duenio: true, vivo: [fila]}); await ir(p, 'jugada'); await p.evaluate((id) => { ADX.jugada.poner([{id: String(id), t: 'Local - Visita', k: 0, g: 'T:o:1.5'}]); ADX.rerender(); ADX.jugada.refrescar(); }, x.base); await p.waitForTimeout(1200);
    const k = await p.locator('.sx-k').innerText(), bl = await p.locator('.sx-bl').innerText(), pre = await p.evaluate((id) => 100 * ADX.jugada.pElec(ADX.S.byId.get(id), 0, 'T:o:1.5'), x.base);
    chk(Math.abs(num(await p.locator('.sx-big').innerText()) - pre) <= 0.51, `con el partido 2-0 la estimación sigue siendo la previa: ${pre.toFixed(1)}`); chk(/antes de los partidos/i.test(k) && /Calculada con datos del \d/.test(k), 'la estimación dice que es previa y trae fecha');
    chk(!/ahora/i.test(k + bl) && !/sube a|más floja/i.test(k + bl), 'sin porcentaje recalculado ni sugerencia de qué quitar'); chk(/Se dio, falta el final/.test(bl) && /Pendiente/.test(bl) && /API-Football, /.test(bl), 'condiciones: dada y pendiente, con fuente y hora');
    chk(/1\s*se dieron/.test(k) && /1\s*pendientes/.test(k), 'resumen: 1 dada, 1 pendiente');
    const R = await p.evaluate(() => { const J = ADX.jugada, q = (campo, cod) => ({campo, cod}), v = {min: 70, gl: 1, gv: 0, hl: 1, hv: 0, co: 7, estado: 'IN_PLAY'}, f = {...v, min: 90, estado: 'FINISHED'}, c = (a, w, z) => String(J.condicion(q(...a), w, z));
      return [c(['k', 0], v, false), c(['k', 0], f, true), c(['k', 1], f, true), c(['g', 'T:u:0.5'], v, false), c(['g', 'T:u:2.5'], v, false), c(['g', 'T:u:2.5'], f, true), c(['g', 'btts'], v, false), c(['g', 'btts'], f, true), c(['g', 'H1:o:0.5'], v, false), c(['g', 'T:o:0.5&btts'], v, false), c(['co', 'o:6.5'], v, false), c(['co', 'o:9.5'], f, true), c(['am', 'o:3.5'], f, true), c(['c2', 'o:3.5'], f, true), c(['g', 'H1:o:0.5'], {...f, hl: null, hv: null}, true)].join(); });
    chk(R === 'null,true,false,false,null,true,null,false,true,null,true,false,undefined,undefined,undefined', 'reglas de cada condición: ' + R);
    const E = await p.evaluate((id) => { const q = ADX.S.byId.get(id), o = {st: q.st, gl: q.gl, gv: q.gv}, L = ADX.jugada.leer(), m = (d, v) => { Object.assign(q, o, d); const l = ADX.jugada.leer(); l[0].vivo = v; ADX.jugada.poner(l); ADX.rerender(); return [...document.querySelectorAll('.sx-bl .sx-es')].map((e) => e.innerText).join('/'); };
      const v = L[0].vivo, r = [m({st: 'CANCELLED'}, v), m({st: 'FINISHED', gl: 1, gv: 0}, {...v, estado: 'FINISHED', min: 90}), m({st: 'FINISHED', gl: 2, gv: 0}, {...v, estado: 'FINISHED', min: 90}), m({st: 'POSTPONED'}, v)]; m({}, v); return r; }, x.base);
    chk(E.join('|') === 'Anulada/Anulada|No verificable/No verificable|Se cumplió/Se cumplió|Pendiente/Pendiente', 'anulado, fuentes que no coinciden, terminado y postergado: ' + E.join('|')); await p.evaluate(() => ADX.rerender());
    await p.locator('[data-sx-vivo]').first().click(); await p.waitForTimeout(1200); chk(await p.locator(`.mo-c.grande[data-mo-id="${x.api}"]`).count() === 1, 'Ver en vivo abre ese partido'); chk(await p.locator('.sx-tira').count() === 1 && await p.locator('.sx-sum [data-mkadd]').count() === 7, 'En vivo: tira de la boleta y opciones en el partido');
    await p.locator('.sx-sum [data-mkadd$="|g|btts"]').click(); await p.waitForTimeout(300); chk(await p.evaluate(() => ADX.jugada.leer()[0].g.includes('btts')), 'se suma a la boleta desde En vivo'); chk(/No es la probabilidad de un gol/.test(await p.locator('.sx-ata').innerText()) && await p.locator('.mo-hd .sub').count() === 0, 'En vivo: aclara el índice y deja un solo contador');
    { const q = await abrir(b, 390, {duenio: true, cuelga: true}); await ir(q, 'envivo'); chk((await q.locator('.mo-n').innerText()) === 'Cargando', 'En vivo mientras carga: «Cargando», no 0'); await q.context().close(); }
    chk(!p.errs.length, 'vivo sin errores ' + p.errs.join(' | ')); await p.context().close();
  },
  async espejo(b) {   /* calibración en palabras simples: los números salen del archivo, y publicado y reconstruido no se mezclan */
    const J = JSON.parse(require('fs').readFileSync(__dirname + '/../data/modelos/calibracion_espejo.json', 'utf8')), v = (f) => J.fuentes[f].clases.flatMap((c) => [Math.round(100 * c.p_media), Math.round(100 * c.frecuencia)]).join();
    await Promise.all([320, 390, 768, 1440].map(async (w) => { const p = await abrir(b, w); await ir(p, 'espejo'); await p.waitForSelector('.epf');
      const nums = async () => (await p.locator('.epf-r b').allInnerTexts()).slice(0, 6).map(Number).join(), tx = () => p.locator('.epf').innerText();
      chk(await nums() === v('publicado') && /Dijimos/.test(await tx()) && /publicamos antes/.test(await tx()), `${w}: publicados, con sus números`);
      await p.locator('.epf-op [data-ep-f=validacion]').click(); const t = await tx(); chk(await nums() === v('validacion') && /El modelo daba/.test(t) && !/Dijimos/.test(t) && /No los publicamos/.test(t), `${w}: reconstruidos, dicho sin confundir`);
      chk(!/Brier|Wilson/.test(t), `${w}: lo técnico está plegado`); await p.locator('.epf-d>summary').click(); await p.waitForTimeout(200); await p.locator('.epf-d [data-ep-cl="X"]').click(); await p.waitForTimeout(200);
      chk(/Brier/.test(await tx()) && /Wilson/.test(await tx()) && await p.locator('.epf-d svg.ep-svg').isVisible() && await p.locator('.epf-d a[download]').count() === 1, `${w}: el detalle completo sigue y no se cierra al usarlo`);
      chk(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !p.errs.length, `${w}: sin desborde ni errores`);
      if (w === 390) { await p.evaluate(() => { location.hash = 'envivo'; }); await p.waitForTimeout(600); chk(/ligas que seguimos/.test(await p.locator('.mo-hd').innerText()) && !/en el mundo/.test(await p.locator('.mo-hd').innerText()), 'En vivo: aclara que son las ligas que seguimos'); }
      await p.context().close(); }));
  },
  async publico(b) {
    const p = await abrir(b, 390); await ir(p, 'partidos'); chk(!/boleta|historial/i.test(await p.locator('#tabbar').innerText()), 'público: sin Mi boleta ni Historial en el menú'); chk(await p.locator('[data-mkadd]').count() === 0, 'público: nada para sumar');
    await p.evaluate(() => { location.hash = 'jugada'; }); await p.waitForTimeout(250); chk(/prueba privada/.test(await p.locator('#app').innerText()), 'público: #jugada reservada'); await p.evaluate(() => { location.hash = 'historial'; }); await p.waitForTimeout(250); chk(/prueba privada/.test(await p.locator('#app').innerText()), 'público: #historial reservado');
    await p.evaluate(() => { location.hash = 'mas'; }); await p.waitForTimeout(250); chk(!/Destacados|Mi banca|Desafío/.test(await p.locator('#app').innerText()), 'público: sin recomendaciones, banca ni desafíos en Más'); await p.context().close();
    const q = await abrir(b, 390, {pct: 'privado'}); await ir(q, 'partidos'); await q.waitForTimeout(600); chk(!/\d+ %\s*\n?(local|empate|visitante)/.test(await q.locator('#app').innerText()) && await q.locator('.sx-o').count() === 0, 'interruptor: sin porcentajes del modelo'); chk(!/Así nos fue/.test(await q.locator('#app').innerText()), 'interruptor: sin registro'); await q.evaluate(() => { location.hash = 'probabilidades'; }); await q.waitForTimeout(250); chk(/prueba privada/.test(await q.locator('#app').innerText()), 'interruptor: #probabilidades reservada'); chk(!q.errs.length, 'interruptor sin errores ' + q.errs.join(' | ')); await q.context().close();
  },
  async apagada(b) {
    const p = await abrir(b, 1280); await ir(p, 'inicio', ''); chk(!(await p.evaluate(() => document.body.classList.contains('ad-simple'))) && await p.locator('.sx').count() === 0 && await p.locator('.ae-nav:not(.sx-nav) a').count() >= 25, 'apagada: la web de siempre, con su menú completo');
    await p.evaluate(() => { location.hash = 'jugada'; }); await p.waitForTimeout(300); chk(await p.locator('.ma-pg').count() === 1, 'apagada: Mi análisis de siempre'); chk(!p.errs.length, 'apagada sin errores ' + p.errs.join(' | ')); await p.context().close();
  },
  async captura(b) {   /* lectura simulada de una captura; el lector real se prueba en analisis_ia_aceptacion.js */
    const p = await abrir(b, 390, {duenio: true}); await ir(p, 'jugada'); const [x, y] = await proximos(p); await p.locator('[data-sx-cap]').click(); chk(await p.locator('#sx-cap input[type=file]').count() >= 1, 'se puede subir la captura');
    await p.evaluate(([a, c]) => { const n = (id) => { const q = ADX.S.byId.get(id); return [ADX.S.E[q.l].n, ADX.S.E[q.v].n]; }, P = [a, c].map((id) => { const [l, v] = n(id); return {local: l, visitante: v, selecciones: [{texto: 'Gana ' + l, codigo: 'k|0', cuota: 1.9}]}; }); ADX.boleta._cargar({partidos: P}); }, [x.id, y.id]); await p.waitForTimeout(400);
    const u = p.locator('[data-bolusar]'); chk(await u.count() === 1, 'aparece «Usar como mi boleta»'); if (await u.count()) { await u.click(); await p.waitForTimeout(400); const L = await p.evaluate(() => ADX.jugada.leer().map((q) => [q.id, q.k])); chk(L.length === 2 && L.every((q) => q[1] === 0), 'la captura pasa a Mi boleta sin cargar importe ' + JSON.stringify(L) + (p.dlg || '')); chk(Math.abs(num(await p.locator('.sx-big').innerText()) - 100 * x.k * y.k) <= 0.51, 'con el mismo % que armarla a mano'); }
    chk(!p.errs.length, 'captura sin errores ' + p.errs.join(' | ')); await p.context().close();
  }
};
(async () => { const b = await chromium.launch(); await Promise.all(Object.entries(B).filter(([k]) => !solo || k === solo).map(async ([k, f]) => { try { await f(b); } catch (e) { chk(false, `${k}: ${e.message.slice(0, 300)}`); } })); await b.close(); console.log(`\n${ok} bien, ${mal} mal`); process.exit(mal ? 1 : 0); })();
