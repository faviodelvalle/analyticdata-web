/* Congelación cronológica de líneas antes del partido (orden 007, punto 4; órdenes 001 y 009 del registro previo).
   Calcula con el MISMO motor de la web (ADX.jugada.pElec, sin duplicar cálculos) el % AD de 1X2, goles, ambos marcan,
   1.er tiempo, córners y amarillas de los partidos que empiezan en las próximas 60 h, y los agrega a registro/lineas_previas.jsonl.
   Horizonte según las horas que faltan: '48h' (36 a 60 h), '24h' (12 a 36 h) y 'ultima' (menos de 12 h, la última antes del inicio).
   Reglas: solo agrega renglones; nunca cambia ni borra uno guardado; una línea por partido, código y horizonte (la primera que se
   registró en ese horizonte es la que vale). Si en un horizonte no se pudo calcular, no se inventa: queda ausente.
   Uso: servir la raíz del repo en http://localhost:8766 y correr  node herramientas/congelar_lineas.js registro/lineas_previas.jsonl */
const {chromium} = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'registro/lineas_previas.jsonl';
const BASE = process.env.AD_BASE || 'http://localhost:8766/index.html';
(async () => {
  const previas = new Set();
  if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) {
    if (!l.trim()) continue; const d = JSON.parse(l); if (d.tipo === 'liquidacion') continue;
    previas.add(`${d.partido}|${d.cod}|${d.horizonte || 'ultima'}`);
  }
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.route(/supabase\.co|api-sports/, (r) => r.abort());
  await pg.goto(BASE + '#jugada'); await pg.waitForTimeout(4000);
  const R = await pg.evaluate(() => {
    const S = ADX.S, J = ADX.jugada, ahora = new Date(), iso = ahora.toISOString();
    const hz = (f) => { const h = (Date.parse(f) - ahora.getTime()) / 36e5; return h <= 0 || h > 60 ? null : h > 36 ? '48h' : h > 12 ? '24h' : 'ultima'; };
    const P = S.P.filter((p) => p.m && p.m.p1 != null && hz(p.f));
    const L = []; const nom = (id) => (S.E[id] && (S.E[id].s || S.E[id].n)) || String(id);
    const lin = (a, z) => { const o = []; for (let n = a; n <= z + 1e-9; n++) o.push(n); return o; };
    for (const p of P) {
      const h = hz(p.f);
      const add = (mercado, linea, cod, v) => { if (v != null && isFinite(v)) L.push({partido: p.id, competicion: p.c, nombre: nom(p.l) + '-' + nom(p.v), inicio: p.f, horizonte: h, mercado, linea, cod, p_ad: Math.round(v * 1e6) / 1e6}); };
      [['1', p.m.p1], ['X', p.m.px], ['2', p.m.p2]].forEach(([k, v]) => add('1X2', k, 'k|' + '1X2'.indexOf(k), v));
      for (const n of lin(0.5, 5.5)) add('goles totales', 'más de ' + n, 'g|T:o:' + n, J.pElec(p, -1, 'T:o:' + n));
      add('ambos marcan', 'sí', 'g|btts', J.pElec(p, -1, 'btts'));
      for (const n of lin(0.5, 2.5)) add('goles 1.er tiempo', 'más de ' + n, 'g|H1:o:' + n, J.pElec(p, -1, 'H1:o:' + n));
      for (const n of lin(6.5, 12.5)) add('córners totales', 'más de ' + n, 'co|o:' + n, J.pElec(p, -1, '', 'o:' + n));
      for (const n of lin(2.5, 6.5)) add('amarillas totales', 'más de ' + n, 'am|o:' + n, J.pElec(p, -1, '', '', 'o:' + n));
    }
    return {ahora: iso, n: P.length, L, version: J.VERSION, datos: S.gen || null};
  });
  await b.close();
  const nuevas = R.L.filter((x) => !previas.has(`${x.partido}|${x.cod}|${x.horizonte}`));
  if (nuevas.length) fs.appendFileSync(OUT, nuevas.map((x) => JSON.stringify({...x, registrado: R.ahora, prediction_created_at: R.ahora, fixture_start_at: x.inicio,
    modelo: R.version, data_snapshot: R.datos, cc: 'por equipo si hay datos (cc_equipos), si no promedio de liga'})).join('\n') + '\n');
  const porH = {}; for (const x of nuevas) porH[x.horizonte] = (porH[x.horizonte] || 0) + 1;
  console.log(JSON.stringify({ahora: R.ahora, partidos_en_ventana: R.n, lineas_calculadas: R.L.length, nuevas: nuevas.length, por_horizonte: porH}));
})();
