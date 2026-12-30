/* En vivo en celular (21-dic-2026, capturas de FAVIO de la referencia L1 como piso visual, estilo propio):
   curva suave con área y goles sobre la curva, gráfico más alto en celular, eje cada 15', pestañas sin cortar,
   eventos en línea de tiempo central con córners vistos en las fotos por minuto y la probabilidad 1 X 2 SELLADA
   antes del partido (no cuotas). Datos SINTÉTICOS: se interceptan vivo_af, vivo_af_hist y el registro público.
   Uso: servir la raíz en 8777 (python3 -m http.server 8777) y correr: node pruebas/envivo_celular_aceptacion.js */
const {chromium} = require('playwright');
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('OK  ', m); } else { mal++; console.log('MAL ', m); } };
const iso = (ms) => new Date(ms).toISOString();
const st = (m) => [['Shots on Goal', Math.round(m / 12), Math.round(m / 18)], ['Total Shots', Math.round(m / 5), Math.round(m / 8)], ['Shots insidebox', Math.round(m / 8), Math.round(m / 12)],
  ['Corner Kicks', Math.round(m / 9), Math.round(m / 15)], ['Total passes', 6 * m, 5 * m], ['Ball Possession', '56%', '44%'], ['Yellow Cards', 1, 2], ['Red Cards', 0, 0], ['expected_goals', (m / 50).toFixed(2), (m / 90).toFixed(2)]];
const EV = [[9, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador A'], [17, null, 'Visita Sur', 'Card', 'Yellow Card', 'Jugador B'], [23, null, 'Local Norte', 'Card', 'Yellow Card', 'Jugador C'],
  [38, null, 'Visita Sur', 'Goal', 'Normal Goal', 'Jugador D'], [44, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador E'], [52, null, 'Visita Sur', 'Card', 'Yellow Card', 'Jugador F'],
  [58, null, 'Visita Sur', 'subst', 'Substitution 1', 'Jugador G'], [61, null, 'Local Norte', 'Goal', 'Normal Goal', 'Jugador H']];
function datos() {
  const now = Date.now();
  const f = (id, liga, min, l, v, gl, gv, ev) => ({id, liga, estado: min > 45 ? '2H' : '1H', minuto: min, extra: null, inicio: iso(now - (min + 18) * 60e3), l, v, gl, gv, rojas_l: 0, rojas_v: 0, hl: null, hv: null, eq: null, ev, stats: st(min), stats_hora: iso(now - 30e3), actualizado: iso(now - 30e3)});
  const filas = [f(9101, 140, 67, 'Local Norte', 'Visita Sur', 3, 1, EV), f(9102, 39, 34, 'Local Oeste', 'Visita Este', 0, 0, [])];
  const hist = [];
  for (const x of filas) for (let m = 1; m <= x.minuto; m++) {
    if (x.id === 9102 && m >= 20 && m <= 22) continue;   // hueco de 3 minutos: la curva se corta, no se inventa
    const s = st(m); s[1][1] = Math.max(0, s[1][1] + Math.round(2 * Math.sin(m / 5)));
    hist.push({id: x.id, minuto: m, t: iso(now - (x.minuto - m) * 60e3), stats: s});
  }
  const c = JSON.stringify({fixture: 'fd:777', forecast_at: iso(now - 30 * 36e5), kickoff: iso(now - 85 * 60e3), market: '1X2_90', model: 'v2', p_ppm: [512300, 251200, 236500]});
  return {filas, hist, led: JSON.stringify({c, sha256: 'ab'.repeat(32), lote: 'x'}) + '\n'};
}
async function abrir(b, w, h, prev = {aj: {estilo: 'curva', v21: 1, v22: 1}}) {   // estas pruebas son del estilo «Curva»; el superpuesto tiene la suya (envivo_superpuesto_aceptacion.js)
  const D = datos();
  const ctx = await b.newContext({viewport: {width: w, height: h}}); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/\/rest\/v1\/vivo_af\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(D.filas)}));
  await p.route(/\/rest\/v1\/vivo_af_hist\?/, (r) => r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(D.hist)}));
  await p.route(/data\/ledger\/pronosticos\.jsonl/, (r) => r.fulfill({status: 200, contentType: 'text/plain', body: D.led}));
  if (prev) await p.addInitScript((v) => localStorage.setItem('ad_monitor', v), JSON.stringify(prev));
  await p.goto('http://localhost:8777/#envivo'); await p.waitForTimeout(5000);
  await p.evaluate(() => { const o = window.ADX.idBaseDeApi; window.ADX.idBaseDeApi = (id) => (id === 9101 ? 777 : o ? o(id) : null); window.ADX.rerender(); });
  await p.waitForTimeout(800); await p.evaluate(() => window.ADX.rerender()); await p.waitForTimeout(300);
  return {ctx, p, errs, D};
}
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1440, 900]]) {
    const {ctx, p, errs, D} = await abrir(b, w, h);
    const c = '[data-mo-id="9101"]';
    const g = await p.evaluate((c) => { const s = document.querySelector(c + ' .mo-g'); if (!s) return null; const r = s.getBoundingClientRect();
      return {cu: s.querySelectorAll('path.cu').length, barras: s.querySelectorAll('rect.l:not(.dom),rect.v:not(.dom)').length, goles: s.querySelectorAll('.gs circle').length, alto: r.height, ancho: r.width,
        ticks: [...document.querySelectorAll(c + ' .mo-gx span')].map((x) => x.textContent)}; }, c);
    chk(g && g.cu === 2 && g.barras === 0, `${w}: estilo de entrada = curva suave, local arriba y visitante abajo, sin barras (${JSON.stringify(g && {cu: g.cu, barras: g.barras})})`);
    chk(g && g.goles === 4, `${w}: los 4 goles van sobre la curva (${g && g.goles})`);
    chk(g && g.alto >= 0.38 * g.ancho && g.alto >= 110 && g.alto <= 280, `${w}: gráfico protagonista y legible en todo dispositivo, 110–280 px (28-dic: tarjetas más anchas en PC) (${g && Math.round(g.alto)} px de ${g && Math.round(g.ancho)})`);
    chk(g && g.ticks.join(',') === "0',15',30',45',60',75',90'", `${w}: eje cada 15' (${g && g.ticks.join(' ')})`);
    const cortes = await p.evaluate(() => document.querySelectorAll('[data-mo-id="9102"] .mo-g path.cu').length);
    chk(cortes >= 4, `${w}: el hueco de 20' a 22' corta la curva en dos tramos por lado (${cortes} trazos)`);
    const pm = await p.evaluate((c) => { const e = document.querySelector(c + ' .mo-pm'); return e ? {t: e.textContent.replace(/\s+/g, ' '), n: [...e.querySelectorAll('b')].map((x) => parseInt(x.lastChild.textContent.replace(/\D/g, ''), 10)), a: (e.querySelector('a') || {}).hash, tit: e.title} : null; }, c);
    chk(pm && pm.n.join(',') === '51,25,24' && pm.a === '#prueba', `${w}: modelo antes del partido 51/25/24 (suma 100) enlazado al registro sellado (${pm && pm.t})`);
    chk(pm && /No son cuotas/.test(pm.tit) && !/cuota/i.test(pm.t), `${w}: se aclara que no son cuotas y no aparece la palabra en la línea`);
    const tabs = await p.evaluate((c) => { const t = document.querySelector(c + ' .mo-tabs'); return {cortado: [...t.querySelectorAll('button')].filter((x) => x.scrollWidth > x.clientWidth + 1).length, sobra: t.scrollWidth - t.clientWidth, alto: Math.min(...[...t.querySelectorAll('button')].map((x) => x.getBoundingClientRect().height))}; }, c);
    chk(tabs.cortado === 0 && (w < 360 || tabs.sobra <= 1), `${w}: pestañas sin texto cortado${w < 360 ? ' (en 320 se deslizan)' : ' y entran todas'} (${JSON.stringify(tabs)})`);
    chk(w >= 480 || tabs.alto >= 44, `${w}: pestañas de 44 px en celular (${tabs.alto})`);
    await p.click(`${c} [data-mo-tab="eventos"]`); await p.waitForTimeout(400);
    const ev = await p.evaluate((c) => { const L = [...document.querySelectorAll(c + ' .mo-tl li')];
      return {n: L.length, corner: L.filter((x) => x.classList.contains('corner')).length, cl: L.filter((x) => x.classList.contains('corner') && x.classList.contains('l')).length,
        lados: L.filter((x) => !x.classList.contains('corner')).every((x) => (x.classList.contains('l') ? x.children[0].className === 'mo-tlx' : x.children[2].className === 'mo-tlx')),
        txt: L.map((x) => x.textContent.replace(/\s+/g, ' ').trim()), cab: (document.querySelector(c + ' .mo-tlh') || {}).textContent || '', nota: !!document.querySelector(c + ' .mo-tln')}; }, c);
    const ult = D.hist.filter((x) => x.id === 9101), cc = (i) => ult[ult.length - 1].stats[3][i + 1] - ult[0].stats[3][i + 1];
    chk(ev.n === 8 + ev.corner && ev.corner === cc(0) + cc(1) && ev.cl === cc(0), `${w}: 8 eventos del proveedor + ${cc(0) + cc(1)} córners vistos en las fotos (${ev.corner}, local ${ev.cl})`);
    chk(ev.lados, `${w}: local a la izquierda y visitante a la derecha de la línea de minutos`);
    chk(ev.txt.some((t) => /4\.º gol · Jugador H/.test(t)) && ev.txt.some((t) => /3\.ª amarilla/.test(t)), `${w}: ordinales bien escritos (4.º gol, 3.ª amarilla)`);
    chk(/Local Norte/.test(ev.cab) && /Visita Sur/.test(ev.cab) && ev.nota, `${w}: cabecera con los dos equipos y nota de qué son los córners derivados`);
    const desb = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    chk(!desb, `${w}: sin desborde horizontal`);
    if (w === 390) await p.screenshot({path: '/tmp/celular_390.png'});
    chk(!errs.length, `${w}: sin errores de página ${errs.join(' | ')}`);
    await ctx.close();
  }
  /* P1: al recargar en la misma sesión se conservan la pestaña elegida de cada partido y la posición de la lista */
  {
    const {ctx, p} = await abrir(b, 390, 500);
    await p.click('[data-mo-id="9102"] [data-mo-tab="stats"]'); await p.waitForTimeout(300);
    await p.evaluate(() => scrollTo(0, 700)); await p.waitForTimeout(600);
    const y0 = await p.evaluate(() => scrollY);
    await p.reload(); await p.waitForTimeout(5500);
    const r = await p.evaluate(() => ({tab: (document.querySelector('[data-mo-id="9102"] [data-mo-tab][aria-selected="true"]') || {}).dataset, y: scrollY}));
    chk(r.tab && r.tab.moTab === 'stats', `recarga: la pestaña Estadísticas del partido sigue elegida (${r.tab && r.tab.moTab})`);
    chk(Math.abs(r.y - y0) <= 60, `recarga: vuelve a la misma altura de la lista (${Math.round(y0)} → ${Math.round(r.y)})`);
    await ctx.close();
  }
  /* Ajustes › Eventos en el gráfico › Córners (vistos en las fotos): antes estaba deshabilitado */
  {
    const {ctx, p, D} = await abrir(b, 390, 844, {aj: {estilo: 'curva', v21: 1, v22: 1, ev: {gol: true, roja: true, corner: true}}});
    const n = await p.evaluate(() => document.querySelectorAll('[data-mo-id="9101"] .mo-g .ev.corner').length);
    const u = D.hist.filter((x) => x.id === 9101), cc = u[u.length - 1].stats[3][1] - u[0].stats[3][1] + u[u.length - 1].stats[3][2] - u[0].stats[3][2];
    chk(n === cc, `córners en el gráfico cuando se eligen (${n} de ${cc})`);
    await ctx.close();
    const o = await abrir(b, 390, 844);
    chk(await o.p.evaluate(() => document.querySelectorAll('.mo-g .ev.corner').length) === 0, 'córners apagados por defecto');
    await o.ctx.close();
  }
  /* Repetición minuto a minuto en la vista grande: marcador según eventos y estadísticas de la foto de ese minuto */
  for (const w of [390, 1440]) {
    const {ctx, p, D} = await abrir(b, w, 900);
    await p.click('[data-mo-foco="9101"]'); await p.waitForTimeout(600);
    const r0 = await p.$('.mo-c.grande [data-mo-rp="9101"]');
    chk(!!r0, `${w}: la vista grande trae "Repetir el partido"`);
    if (r0) {
      const mover = async (m) => { await p.$eval('.mo-c.grande [data-mo-rp="9101"]', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); }, m); await p.waitForTimeout(150);
        return p.evaluate(() => ({out: document.querySelector('.mo-c.grande .mo-rp output').textContent, m: document.querySelector('.mo-c.grande .mo-rp-m').textContent.replace(/\s+/g, ' ').trim(),
          rem: [...document.querySelectorAll('.mo-c.grande .mo-rp dd')].slice(0, 2).map((x) => x.textContent), linea: (document.querySelector('.mo-c.grande .mo-g line.rp') || {getAttribute: () => null}).getAttribute('x1'),
          vt: document.querySelector('.mo-c.grande [data-mo-rp]').getAttribute('aria-valuetext')})); };
      const a = await mover(30), h30 = D.hist.find((x) => x.id === 9101 && x.minuto === 30).stats[1];
      chk(a.out === "30'" && /Local Norte 1\s*–\s*0 Visita Sur/.test(a.m), `${w}: en el 30' el marcador era 1–0 (${a.m})`);
      chk(a.rem[0] === String(h30[1]) && a.rem[1] === String(h30[2]), `${w}: remates de la foto del 30' (${a.rem.join('-')} = ${h30[1]}-${h30[2]})`);
      chk(a.linea != null && /Minuto 30: Local Norte 1, Visita Sur 0/.test(a.vt), `${w}: línea del minuto en el gráfico y texto para lector de pantalla`);
      const b2 = await mover(50);
      chk(/2\s*–\s*1/.test(b2.m) && +b2.linea > +a.linea, `${w}: en el 50' 2–1 y la línea avanza (${b2.m})`);
    }
    await ctx.close();
  }
  /* Comparar dos partidos en vivo, lado a lado */
  for (const w of [320, 390, 768, 1440]) {
    const {ctx, p, D} = await abrir(b, w, 900);
    await p.click('[data-mo-id="9101"] [data-mo-cmpx="9101"]'); await p.waitForTimeout(400);
    chk(/Tocá "Comparar" en otro partido/.test(await p.$eval('.mo-cmp1', (e) => e.textContent).catch(() => '')), `${w}: con uno elegido pide el segundo`);
    await p.click('[data-mo-id="9102"] [data-mo-cmpx="9102"]'); await p.waitForTimeout(600);
    const c = await p.evaluate(() => { const t = document.querySelector('.mo-cmp2 table'); if (!t) return null;
      const fila = (n) => [...t.querySelectorAll('tbody tr')].find((r) => r.querySelector('th').textContent === n);
      return {cols: t.querySelectorAll('thead th').length, marc: [...fila('Marcador').querySelectorAll('td')].map((x) => x.textContent), rem: [...fila('Remates').querySelectorAll('td')].map((x) => x.textContent),
        graf: document.querySelectorAll('.mo-cmp2 .mo-g').length, desb: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        pres: [...document.querySelectorAll('[data-mo-cmpx="9101"],[data-mo-cmpx="9102"]')].filter((x) => x.closest('.mo-c')).map((x) => x.getAttribute('aria-pressed'))}; });
    const s1 = D.filas[0].stats.find((x) => x[0] === 'Total Shots'), s2 = D.filas[1].stats.find((x) => x[0] === 'Total Shots');
    chk(c && c.cols === 3 && c.marc.join('|') === '3 – 1|0 – 0', `${w}: tabla con los dos partidos y su marcador (${c && c.marc.join(' / ')})`);
    chk(c && c.rem.join('|') === `${s1[1]} – ${s1[2]}|${s2[1]} – ${s2[2]}`, `${w}: remates de cada partido, sin mezclar (${c && c.rem.join(' / ')})`);
    chk(c && c.graf === 2 && c.pres.every((x) => x === 'true'), `${w}: un gráfico por partido y botones marcados`);
    chk(c && !c.desb, `${w}: la comparación no desborda la página`);
    await p.reload(); await p.waitForTimeout(5500);
    chk(!!(await p.$('.mo-cmp2')), `${w}: la comparación sigue al recargar en la misma sesión`);
    await p.click('.mo-cmp2 [data-mo-cmpx="limpiar"]'); await p.waitForTimeout(400);
    chk(!(await p.$('.mo-cmp2')) && !(await p.$('.mo-cmp1')), `${w}: "Cerrar" la quita`);
    if (w === 390) { await p.click('[data-mo-id="9101"] [data-mo-cmpx="9101"]'); await p.click('[data-mo-id="9102"] [data-mo-cmpx="9102"]'); await p.waitForTimeout(700); await (await p.$('.mo-cmp2')).screenshot({path: '/tmp/cmp_390.png'}); }
    await ctx.close();
  }
  /* migraciones únicas: 21-dic mañana barras → curva (v21); 21-dic tarde todos pasan una vez al superpuesto (v22); después manda lo que elija cada uno */
  for (const [prev, esp] of [[{aj: {estilo: 'barras'}}, 'sup'], [{aj: {estilo: 'barras', v21: 1}}, 'sup'], [{aj: {estilo: 'ema'}}, 'sup'], [{aj: {estilo: 'ema', v21: 1, v22: 1}}, 'ema'], [{aj: {estilo: 'barras', v21: 1, v22: 1}}, 'barras']]) {
    const {ctx, p} = await abrir(b, 390, 844, prev);
    const e = await p.evaluate(() => { const s = document.querySelector('[data-mo-id="9101"] .mo-g'); return s ? s.getAttribute('class') : ''; });
    chk(e.includes('est-' + esp), `migración: ${JSON.stringify(prev.aj)} → ${esp} (${e})`);
    await ctx.close();
  }
  await b.close();
  console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
})();
