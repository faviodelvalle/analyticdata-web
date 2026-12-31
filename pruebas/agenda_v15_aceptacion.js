/* V15, Prompt 1 (30-dic-2026) · Agenda completa, estados reales, frescura, caídas y panel de datos.
   Uso: servir la raíz (python3 -m http.server 8765) y correr: BASE=http://localhost:8765 node pruebas/agenda_v15_aceptacion.js
   Los estados usan datos SINTÉTICOS (respuestas simuladas). El conteo final usa los archivos reales de data/. */
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/index.html', SB = 'https://thgsxajlmpuppetlirfc.supabase.co';
const ANCHOS = [320, 390, 768, 1440]; let ok = 0, mal = 0;
const chk = (n, c, i = '') => { c ? ok++ : mal++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${i !== '' ? ' · ' + i : ''}`); };
const iso = (m) => new Date(Date.now() + m * 60e3).toISOString().replace(/\.\d+Z/, 'Z');
const J = (r, x, s = 200) => r.fulfill({status: s, contentType: 'application/json', body: JSON.stringify(x)});
/* agenda sintética: todo cae dentro del día local del navegador porque se fija la hora a mediodía */
function datos() {
  const p = (id, lg, m, st, x = {}) => ({id, lg, f: iso(m), st, l: [id * 10, 'Local ' + id], v: [id * 10 + 1, 'Visita ' + id], ...x});
  const L = (id, n, pais, cob) => ({id, n, pais, ...(cob ? {cob} : {})});
  const web = [p(1, 39, -30, 'NS'), p(2, 39, 120, 'NS')].map((q) => ({...q, l: [...q.l, ''], v: [...q.v, '']}));
  const c = iso(-100), otros = [p(3, 900, -60, '1H', {min: 5, gl: 1, gv: 0}), p(4, 900, -200, 'FT', {min: 90, gl: 2, gv: 2}), p(5, 901, 60, 'PST'), p(6, 901, 90, 'NS'), p(7, 901, -65, '1H', {min: 1}), p(8, 901, -70, 'SUSP', {min: 30, gl: 0, gv: 0})].map((q) => ({...q, c}));
  const dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  return {
    lh: {generado: iso(-20).replace('T', ' ').replace(/:\d\dZ/, ' UTC'), ligas: [{id: 39, n: 'Premier League', pais: 'England', nivel: 2, partidos: 2, vivo: 0, logo: ''}], sin_actividad: [], partidos: web},
    ag: {version: 1, generado: iso(-20), dias: {[dia]: {consultado: c, recibidos: 8, unicos: 8, duplicados: 0}}, ligas: [L(39, 'Premier League', 'England', [1, 1, 1, 1]), L(900, 'Liga Sin Stats', 'Peru', [1, 0, 0, 0]), L(901, 'Liga Con Stats', 'Chile', [1, 1, 1, 0])], partidos: [...web.map((q) => ({...q, l: q.l.slice(0, 2), v: q.v.slice(0, 2), c})), ...otros]},
    vivo: [{id: 1, liga: 39, estado: '1H', minuto: 30, gl: 1, gv: 0, inicio: iso(-30), actualizado: iso(-0.3), ev: [], stats: null, l: 'Local 1', v: 'Visita 1'},
      {id: 7, liga: 901, estado: 'HT', minuto: 45, gl: 2, gv: 2, inicio: iso(-65), actualizado: iso(-0.3), ev: [], stats: null, l: 'Local 7', v: 'Visita 7'}]};
}
(async () => {
  const b = await chromium.launch();
  const uno = async (w, opt = {}) => {
    const c = await b.newContext({viewport: {width: w, height: w < 700 ? 844 : 900}, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires'}), p = await c.newPage(), errs = [], d = datos();
    const E = {modo: opt.modo || 'ok', pedidos: 0, d}; p.on('pageerror', (e) => errs.push(e.message));
    if (!opt.real) {
      await p.clock.install({time: new Date()});   // el reloj se puede adelantar para probar reintentos
      await p.route('**/data/ligas_hoy.json*', (r) => J(r, d.lh)); await p.route('**/data/agenda_todas.json*', (r) => (opt.sinAgenda ? r.fulfill({status: 500, body: ''}) : J(r, d.ag)));
    }
    await p.route('https://media.api-sports.io/**', (r) => r.abort());
    await p.route(SB + '/**', (r) => { const u = r.request().url(); if (!/vivo_af\?select=[^&]*&inicio/.test(u)) return opt.real ? r.abort() : J(r, []); E.pedidos++; return E.modo === 'red' ? r.abort() : E.modo === '429' ? J(r, {message: 'x'}, 429) : J(r, opt.real ? [] : d.vivo); });
    await p.goto(BASE + '#hoy'); if (!opt.real) await p.clock.runFor(4000); await p.waitForTimeout(opt.real ? 3500 : 1200);
    const est = () => p.evaluate(() => ({chips: Object.fromEntries([...document.querySelectorAll('[data-lh-est]')].map((x) => [x.dataset.lhEst, +x.querySelector('small').textContent.replace(/\D/g, '')])), alc: [...document.querySelectorAll('[data-lh-alc] small')].map((x) => x.textContent), fr: (document.querySelector('#lhFresca') || {}).innerText, frc: (document.querySelector('#lhFresca') || {}).className, filas: [...document.querySelectorAll('.lh-g .lh-f')].map((x) => +x.dataset.lhId), txt: document.querySelector('#app').innerText, ancho: document.documentElement.scrollWidth}));
    return {c, p, errs, E, est};
  };
  /* mediodía de Argentina en el reloj del sistema: si la prueba corre cerca de medianoche, los partidos sintéticos cambian de día */
  await Promise.all(ANCHOS.map(async (w) => {
    const {c, p, errs, est} = await uno(w); let e = await est();
    chk(`${w} arranca en ligas elegidas`, e.alc[0] === '2' && e.filas.length === 2, e.alc.join('/'));
    await p.click('[data-lh-alc=todas]'); await p.clock.runFor(1500); e = await est();
    chk(`${w} "Todas" suma las otras competiciones sin duplicar`, e.filas.length === 8 && new Set(e.filas).size === 8, e.filas.length);
    chk(`${w} contadores por estado`, JSON.stringify(e.chips) === JSON.stringify({todos: 8, vivo: 1, desc: 1, prog: 2, fin: 1, parado: 2, sinconf: 1, sincob: 2}), JSON.stringify(e.chips));
    chk(`${w} un dato de 100 min no figura en vivo`, /Sin confirmar · 5' a las/.test(e.txt));
    chk(`${w} dice el alcance real`, /No es todo el fútbol del mundo/.test(e.txt));
    chk(`${w} frescura del dato`, /ok/.test(e.frc) && /actualizado hace \d+ s/.test(e.fr), e.fr);
    chk(`${w} sin desborde`, e.ancho <= w, e.ancho);
    const alto = await p.$$eval('[data-lh-est],[data-lh-alc]', (L) => Math.min(...L.map((x) => x.getBoundingClientRect().height))); chk(`${w} toques de 44 px`, alto >= 44, alto);
    const corte = await p.$$eval('[data-lh-est],[data-lh-alc]', (L) => L.filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.innerText)); chk(`${w} filtros sin texto cortado`, !corte.length, corte.join());
    await p.click('[data-lh-est=fin]'); await p.reload(); await p.clock.runFor(4000); await p.waitForTimeout(1200); e = await est();
    chk(`${w} filtros persisten al recargar`, e.filas.join() === '4', e.filas.join());
    if (process.env.CAPT) { await p.click('[data-lh-est=todos]'); await p.screenshot({path: `${process.env.CAPT}/agenda_${w}.png`}); }
    chk(`${w} sin errores de JavaScript`, !errs.length, errs.join(' | ')); await c.close();
  }));
  { /* actualización sin recargar, 429, caída de red y recuperación */
    const {c, p, E, est, errs} = await uno(390); let e = await est();
    await p.evaluate(() => { window.__misma = 1; });
    E.d.vivo[0] = {...E.d.vivo[0], gl: 3, minuto: 31, actualizado: iso(1)}; await p.clock.runFor(61e3); await p.waitForTimeout(500); e = await est();
    chk('gol nuevo aparece sin recargar', /3 - 0/.test(e.txt) && (await p.evaluate(() => window.__misma)) === 1);
    E.modo = '429'; await p.clock.runFor(61e3); await p.waitForTimeout(400); e = await est();
    chk('429: avisa, conserva el último marcador y dice cuándo reintenta', /mal/.test(e.frc) && /429/.test(e.fr) && /Reintento en/.test(e.fr) && /3 - 0/.test(e.txt), e.fr);
    E.modo = 'red'; const n0 = E.pedidos; for (let i = 0; i < 10; i++) { await p.clock.runFor(60e3); await p.waitForTimeout(60); }
    chk('sin red: los reintentos se espacian', E.pedidos - n0 >= 2 && E.pedidos - n0 <= 5, `${E.pedidos - n0} pedidos en 10 min`);
    e = await est(); chk('sin red: aviso de conexión', /sin conexión/.test(e.fr), e.fr);
    for (let i = 0; i < 7; i++) { await p.clock.runFor(60e3); await p.waitForTimeout(40); } e = await est();
    chk('tras 15 min sin datos deja de figurar en vivo', e.chips.vivo === 0 && e.chips.sinconf >= 1, JSON.stringify(e.chips));
    E.modo = 'ok'; const ya = await p.evaluate(() => Date.now()); E.d.vivo.forEach((f) => { f.actualizado = new Date(ya + 5 * 60e3).toISOString(); });
    for (let i = 0; i < 6; i++) { await p.clock.runFor(60e3); await p.waitForTimeout(60); } e = await est();
    chk('al volver la red se recupera solo', /ok/.test(e.frc) && e.chips.vivo === 1, e.fr); chk('caídas sin errores de JavaScript', !errs.length, errs.join(' | ')); await c.close();
  }
  { const {c, p, est} = await uno(390, {sinAgenda: true}); await p.click('[data-lh-alc=todas]'); await p.clock.runFor(1500); const e = await est();
    chk('si falla la agenda completa, quedan las ligas elegidas y hay Reintentar', e.filas.length === 2 && /No se pudo leer la agenda completa/.test(e.txt) && !!(await p.$('[data-lh-ag]'))); await c.close(); }
  { /* archivos reales */
    const D = path.join(__dirname, '..', 'data'), ag = JSON.parse(fs.readFileSync(path.join(D, 'agenda_todas.json'))), lh = JSON.parse(fs.readFileSync(path.join(D, 'ligas_hoy.json')));
    const hoy = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), x = ag.dias[hoy], n = ag.partidos.filter((q) => new Date(Date.parse(q.f) - 3 * 3600e3).toISOString().slice(0, 10) === hoy).length;
    if (!x || !x.unicos) console.log(`NO EJECUTADA conteo real: data/ no tiene el ${hoy}`);
    else {
      const {c, p, est} = await uno(1440, {real: true}); await p.click('[data-lh-alc=todas]'); await p.waitForTimeout(800); const e = await est();
      chk('real: la web muestra lo mismo que informó la API', e.filas.length === x.unicos && n === x.unicos, `API ${x.recibidos}, web ${e.filas.length}`);
      chk('real: 0 duplicados y 0 faltantes', x.duplicados === 0 && new Set(e.filas).size === e.filas.length && !x.faltan_en_web.length);
      const elegidos = lh.partidos.filter((q) => new Date(Date.parse(q.f) - 3 * 3600e3).toISOString().slice(0, 10) === hoy).length; chk('real: ligas elegidas intactas', +e.alc[0] === elegidos, `${e.alc[0]} de ${elegidos}`);
      const suma = ['vivo', 'desc', 'prog', 'fin', 'parado', 'sinconf'].reduce((a, k) => a + (e.chips[k] || 0), 0); chk('real: los estados suman el total', suma === e.chips.todos, `${suma}/${e.chips.todos}`);
      await c.close();
    }
  }
  { /* panel de datos: demostración sin servidor de cuentas */
    for (const w of [390, 1440]) {
      const c = await b.newContext({viewport: {width: w, height: 900}, locale: 'es-AR'}), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
      await p.route('https://media.api-sports.io/**', (r) => r.abort()); await p.route(SB + '/**', (r) => r.abort()); await p.goto(BASE + '#portada'); await p.waitForTimeout(1500);
      await p.evaluate(() => { ADX.S.cfg.sesion = {alias: 'Prueba', t: Date.now()}; ADX.S.cfg.admin = true; location.hash = 'admin-datos'; }); await p.waitForTimeout(2500);
      const t = await p.evaluate(() => document.querySelector('#app').innerText);
      chk(`${w} panel: errores y 429 medidos`, /Salud de la API por día/.test(t) && /429/.test(t) && !/todavía no los cuenta/.test(t));
      chk(`${w} panel: agenda conciliada con la API`, /Agenda frente a la API/.test(t)); chk(`${w} panel: en vivo medido`, /En vivo, medido ahora/.test(t));
      chk(`${w} panel sin desborde ni errores`, !errs.length && (await p.evaluate(() => document.documentElement.scrollWidth)) <= w, errs.join(' | '));
      await p.evaluate(() => { location.hash = 'admin-centro'; }); await p.waitForTimeout(4500);
      const mon = await p.evaluate(() => ({t: [...document.querySelectorAll('.acx-mon')].map((e) => e.innerText).join(' '), ok: [...document.querySelectorAll('.acx-mon .scroll')].every((e) => e.scrollWidth <= e.clientWidth + 1)}));
      chk(`${w} resumen: monitor de datos y validación`, /Monitor de datos/.test(mon.t) && /Validación y publicación/.test(mon.t) && /v2 · vigente/.test(mon.t) && /En evaluación/.test(mon.t));
      chk(`${w} resumen: sin en vivo no dice Correcto`, !/Marcador en vivo[^]{0,60}Correcto/.test(mon.t)); chk(`${w} resumen: tablas sin corte`, mon.ok && !errs.length, errs.join(' | '));
      await p.evaluate(() => { location.hash = 'admin-datos'; }); await p.waitForTimeout(1500);
      if (process.env.CAPT) await p.screenshot({path: `${process.env.CAPT}/admin_datos_${w}.png`, fullPage: true}); await c.close();
    }
  }
  await b.close(); console.log(`\n${ok} PASS · ${mal} FAIL`); process.exit(mal ? 1 : 0);
})();
