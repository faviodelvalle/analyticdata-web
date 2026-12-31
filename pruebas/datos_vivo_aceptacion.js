/* Lectura única del en vivo (datos-vivo.js): las pantallas muestran lo mismo leyendo de la base o de la instantánea, con menos pedidos.
   Datos de muestra propios, todo en 127.0.0.1. Uso: node pruebas/datos_vivo_aceptacion.js [carpeta de la versión anterior, para comparar] */
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), {abrir} = require('./carga/servidor_local');
let ok = 0, mal = 0; const chk = (c, m) => { c ? ok++ : mal++; console.log(c ? 'OK  ' : 'MAL ', m); };
const RAIZ = path.resolve(__dirname, '..'), ANTES = process.argv[2], AHORA = Date.now(), iso = (min) => new Date(AHORA + min * 60e3).toISOString();
const LH = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/ligas_hoy.json'), 'utf8')), PS = LH.partidos.slice(0, 12);
const st = (k) => [['Total Shots', 2 + k, 1 + (k >> 1)], ['Shots on Goal', 1 + (k >> 2), k >> 3], ['Shots insidebox', 1 + (k >> 1), k >> 2], ['Corner Kicks', k >> 2, k >> 3], ['Yellow Cards', 1, 2], ['Ball Possession', '55%', '45%'], ['expected_goals', (k / 40).toFixed(2), (k / 70).toFixed(2)]];
let extra = 0;   // minutos transcurridos en la prueba
const filas = () => PS.map((p, i) => { const fin = i === 11, min = fin ? 90 : 20 + 5 * i + extra; return {id: p.id, liga: p.lg, estado: fin ? 'FT' : '1H', minuto: min, extra: null, inicio: iso(fin ? -115 : -(20 + 5 * i)), l: p.l[1], v: p.v[1], gl: i % 3, gv: extra >= 2 && i === 0 ? 1 : 0, hl: null, hv: null, rojas_l: 0, rojas_v: i === 1 ? 1 : 0, remates_l: 5, remates_v: 3, a_puerta_l: 2, a_puerta_v: 1, xg_l: 0.6, xg_v: 0.3, corners_l: 3, corners_v: 1, posesion_l: 55, posesion_v: 45,
  ev: [...(i % 3 ? [[10, null, p.l[1], 'Goal', 'Normal Goal', 'Uno', null]] : []), ...(i === 1 ? [[15, null, p.v[1], 'Card', 'Red Card', 'Dos', null]] : []), [17, null, p.l[1], 'Card', 'Yellow Card', 'Tres', null]], stats: i === 9 ? [] : st(min), stats_hora: iso(extra), actualizado: iso(extra), eq: [p.l[0], p.v[0]], desfase_s: 10, cuotas_act: i < 3 ? iso(extra) : null, cuotas_hora: i < 3 ? iso(extra) : null}; });
const EVR = (f) => f.ev.filter((e) => e[3] !== 'Card' || /Red/.test(e[4])).map((e) => ({m: e[0], ex: e[1], lado: e[2] === f.l ? 'l' : 'v', tipo: e[3], det: e[4], jug: e[5]}));
const CUO = {act: iso(0), min: 20, seg: '20:00', parado: false, bloqueado: false, casa: null, fuente: 'x', m: {'Fulltime Result': [['Home', null, '1.80', false, null], ['Draw', null, '3.40', false, null], ['Away', null, '4.50', false, null]], 'Match Goals': [['Over', '2.5', '1.90', false, true], ['Under', '2.5', '1.90', false, true]]}};
const hist = () => filas().filter((f) => f.stats.length).flatMap((f) => Array.from({length: f.minuto}, (_, k) => ({id: f.id, minuto: k + 1, gl: 0, gv: 0, stats: st(k + 1), t: iso(extra - (f.minuto - k - 1))})));
const colH = () => { const H = hist(), k = [...new Set(H.flatMap((h) => h.stats.map((s) => s[0])))].sort(), g = new Map(); for (const h of H) { if (!g.has(h.id)) g.set(h.id, []); g.get(h.id).push([h.minuto, h.gl, h.gv, Math.floor(Date.parse(h.t) / 1000), k.flatMap((n) => { const s = h.stats.find((z) => z[0] === n); return s ? [s[1], s[2]] : [null, null]; })]); } return {k, p: [...g]}; };
let caida = 0;
const rest = (u) => {
  if (caida) return [caida, '{}'];
  const a = u.pathname.match(/^\/rest\/archivo\/(\w+)\.json$/); if (a) return [200, JSON.stringify({ahora: () => ({filas: filas()}), hist: colH, detalle: () => ({cuotas: Object.fromEntries(PS.slice(0, 3).map((p) => [p.id, CUO])), corr: []})}[a[1]]())];
  const t = u.pathname.split('/').pop(), sel = u.searchParams.get('select'), id = u.searchParams.get('id') || '', k = sel && sel !== '*' ? sel.split(',') : null;
  let F = t === 'vivo_af' ? filas().map((f) => ({...f, eventos: EVR(f), periodos: null, cuotas_vivo: f.cuotas_act ? CUO : null})) : t === 'vivo_af_hist' ? hist() : t === 'vivo_af_correccion' ? [] : null; if (!F) return [404, '{"code":"PGRST205"}'];
  const m = id.match(/^in\.\((.*)\)$/), e = id.match(/^eq\.(\d+)$/); if (m) { const S = new Set(m[1].split(',').map(Number)); F = F.filter((f) => S.has(f.id)); } if (e) F = F.filter((f) => f.id === +e[1]);
  const gt = u.searchParams.get('t'); if (gt) F = F.filter((f) => f.t > new Date(gt.slice(3)).toISOString());
  if (k) F = F.map((f) => Object.fromEntries(k.map((x) => [x, f[x]]))); return [200, JSON.stringify(F)];
};
(async () => {
  let S; const cambia = {'cuentas-config.js': () => `window.AD_CUENTAS_CONFIG={url:'${S.url}',clave:'local'};`, 'data/ligas_hoy.json': (t) => { const d = JSON.parse(t); d.partidos.slice(0, 12).forEach((p, i) => { p.f = filas()[i].inicio; p.st = 'NS'; p.gl = p.gv = null; }); return JSON.stringify(d); }};
  const b = await chromium.launch(), T = {};
  const correr = async (modo, raiz) => {
    extra = 0; caida = 0; S = await abrir({raiz, rest, cambia}); const cx = await b.newContext({viewport: {width: 390, height: 844}}), p = await cx.newPage(), er = []; await cx.route('https://**', (r) => (/api-sports/.test(r.request().url()) ? r.fulfill({contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>'}) : r.abort()));   // nada sale a internet
    p.on('pageerror', (e) => er.push(e.message));
    await p.clock.install({time: new Date(AHORA)}); const q = modo === 'instantanea' ? '?instantanea=' + encodeURIComponent(S.url + '/rest/archivo') : '', X = {};
    const txt = () => p.evaluate(() => document.querySelector('#app').innerText.replace(/hace \d+ s(eg)?|en \d+ s|\d+:\d\d:\d\d/g, '·').replace(/\s+/g, ' '));
    const pas = async (ms) => { await p.clock.runFor(ms); await p.waitForTimeout(350); };
    await p.goto(S.url + '/index.html' + q + '#envivo'); await p.waitForTimeout(2200); await pas(4000); X.envivo = await txt();
    const P = () => S.pedidos.filter((x) => x.tipo === 'rest'); S.pedidos.length = 0; for (let i = 0; i < 3; i++) { extra++; await pas(60000); } X.min = P().length / 3; X.base = P().filter((x) => !/archivo/.test(x.ruta)).length; X.KB = P().reduce((a, x) => a + x.bytes, 0) / 3 / 1024; X.envivo3 = await txt();
    X.cu = P().filter((x) => /cuotas_vivo|select=\*|detalle/.test(x.ruta)).length;
    for (const h of ['#hoy', '#envivo-' + PS[0].id, '#envivo-' + PS[1].id]) { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(500); await pas(3000); await p.waitForTimeout(700); await pas(1500); X[h] = await txt(); }
    X.prob = P().filter((x) => x.st !== 200).map((x) => x.ruta.slice(0, 80));
    await p.evaluate(() => { location.hash = '#envivo'; }); await pas(1000); caida = 503; extra++; await pas(60000); extra++; await pas(60000); X.caido = await txt(); X.marcador = await p.evaluate((id) => { const f = window.ADX.vivoAF(id); return f && [f.gl, f.gv]; }, PS[0].id); caida = 0; await pas(300000); X.vuelve = await p.evaluate((id) => window.ADX.vivoAF(id).minuto, PS[0].id);
    X.er = er; T[modo] = X; await cx.close(); S.cerrar();
  };
  if (ANTES) await correr('antes', ANTES); await correr('directo', RAIZ); await correr('instantanea', RAIZ);
  const d = T.directo, n = T.instantanea, dif = (a, z) => { let i = 0; while (i < a.length && a[i] === z[i]) i++; return a === z ? 'igual' : `…${a.slice(Math.max(0, i - 40), i + 60)} ≠ …${z.slice(Math.max(0, i - 40), i + 60)}`; };
  chk(d.envivo.length > 800 && /1H|[0-9]+'/.test(d.envivo), `En vivo tiene contenido (${d.envivo.length} letras)`);
  for (const k of ['envivo', 'envivo3', '#hoy', '#envivo-' + PS[0].id, '#envivo-' + PS[1].id]) { if (ANTES) chk(T.antes[k] === d[k], `${k}: antes = directo · ${dif(T.antes[k], d[k])}`); chk(d[k] === n[k], `${k}: directo = instantánea · ${dif(d[k], n[k])}`); }
  if (ANTES) console.log(`     antes: ${T.antes.min.toFixed(1)} pedidos y ${T.antes.KB.toFixed(1)} KB por minuto`);
  chk(d.min <= 2, `directo: ${d.min.toFixed(1)} pedidos y ${d.KB.toFixed(1)} KB por minuto (máximo 2)`); chk(n.min <= 1.01 && n.base === 0, `instantánea: ${n.min.toFixed(1)} pedido y ${n.KB.toFixed(1)} KB por minuto, ${n.base} a la base`);
  chk(d.cu === 0 && n.cu === 0, 'las cuotas no se bajan si no se miran'); chk(/1[.,]80|1[.,]8/.test(d['#envivo-' + PS[0].id]), 'dentro del partido las cuotas en vivo aparecen');
  for (const [k, x] of [['directo', d], ['instantánea', n]]) { chk(!x.prob.length, `${k}: sin pedidos con error ${x.prob[0] || ''}`); chk(x.marcador && x.marcador[1] === 1, `${k}: servidor caído, conserva el último marcador (${x.marcador})`); chk(x.vuelve >= 24, `${k}: al volver se recupera solo (minuto ${x.vuelve})`); chk(!x.er.length, `${k}: sin errores de página ${x.er[0] || ''}`); }
  console.log(`${ok}/${ok + mal} correctas`); await b.close(); process.exit(mal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
