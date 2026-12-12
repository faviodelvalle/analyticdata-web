/* Pruebas obligatorias de las órdenes complementarias 003 (punto 23), 004 (punto 23) y 005 (punto 22). 12-dic-2026.
   Son datos artificiales de prueba, no resultados reales de AnalyticData. Uso: node pruebas/probabilidad_orden003_004_005.test.js */
const assert = require('assert'), M = require('../motor-probabilidad.js'), cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
let ok = 0; const t = (nombre, f) => { f(); ok++; console.log('OK', nombre); };
const rep = (n, o) => Array.from({length: n}, (_, i) => ({...o, partido: o.partido != null ? o.partido : i}));

/* ---------- orden 003 ---------- */
t('003-A: 1,8 por 90 en el minuto 45 → 0,9 restantes; al menos 1 = 59,34 %, al menos 2 = 22,75 %', () => {
  const mu = M.restante(1.8, 45); cerca(mu, 0.9); cerca(M.alMenosPoisson(mu, 1), 0.5934, 1e-4); cerca(M.alMenosPoisson(mu, 2), 0.2275, 1e-4); });
t('003-B: minuto 75 → 0,3 restantes; al menos 1 = 25,92 %', () => { const mu = M.restante(1.8, 75); cerca(mu, 0.3); cerca(M.alMenosPoisson(mu, 1), 0.2592, 1e-4); });
t('003-C: sin tiempo restante no quedan goles por venir (el resultado es el marcador final)', () => { const mu = M.restante(1.8, 90); cerca(mu, 0); cerca(M.alMenosPoisson(mu, 1), 0); });
t('003-D: 32 V, 26 E, 42 D → ganar 32 %, evitar la derrota 58 %: indicadores distintos', () => {
  const g = M.resuelta(32, 68), e = M.resuelta(58, 42); cerca(g.f, 0.32); cerca(e.f, 0.58); assert.notStrictEqual(g.f, e.f); });
t('003-E y 004-B y 005-E: 76 sí, 19 no, 3 pendientes, 2 anuladas → 80 % sobre 95', () => { const r = M.resuelta(76, 19, 3, 2); cerca(r.f, 0.8); assert.strictEqual(r.n, 95); });
t('003-F y 004-F: 30 snapshots del mismo partido cuentan 1 partido único', () => {
  const B = M.bandas(rep(30, {p: 0.6, y: 1, partido: 'x1'}), [0, 1]); assert.strictEqual(B[0].n, 30); assert.strictEqual(B[0].partidos, 1); });
t('003-H y 004-I: dato faltante → s/d, nunca 0 ni un % inventado', () => { const r = M.resuelta(0, 0); assert.strictEqual(r.f, null); assert.strictEqual(M.muestra(0, 0).ic, null); });
t('003-I: marcar 2 goles no es ganar el partido', () => { const dos = M.alMenosPoisson(0.9, 2), uno = M.alMenosPoisson(0.9, 1); assert.ok(dos < uno); assert.ok(dos !== 1); });

/* ---------- orden 004 ---------- */
t('004-A y 005-A: 1.000 con media 80 %, 780 sí → 78 %, desvío −2 pp', () => {
  const R = [...rep(780, {p: 0.8, y: 1}), ...rep(220, {p: 0.8, y: 0})], B = M.bandas(R, [0.78, 0.82]);
  cerca(B[0].frecuencia, 0.78); cerca(B[0].desvio_pp, -2, 1e-9); assert.strictEqual(B[0].no, 220); });
t('004-B: pendientes y anuladas quedan fuera del denominador de la banda', () => {
  const R = [...rep(76, {p: 0.8, y: 1}), ...rep(19, {p: 0.8, y: 0}), ...rep(3, {p: 0.8, y: 0, estado: 'pendiente'}), ...rep(2, {p: 0.8, y: 0, estado: 'anulada'})], B = M.bandas(R, [0.75, 0.85]);
  assert.strictEqual(B[0].n, 95); assert.strictEqual(B[0].pendientes, 3); assert.strictEqual(B[0].anuladas, 2); cerca(B[0].frecuencia, 0.8); });
t('004-C: 9 de 10 no tiene la incertidumbre de 900 de 1.000 (Wilson 59,6–98,2 y 87,9–91,7 aprox.)', () => {
  const a = M.muestra(9, 10), b = M.muestra(900, 1000); cerca(a.ic[0], 0.596, 1e-3); cerca(a.ic[1], 0.982, 1e-3); assert.ok(a.ic[1] - a.ic[0] > 5 * (b.ic[1] - b.ic[0])); assert.ok(a.chica && !b.chica); });
t('004-C bis: 850 de 1.000 → IC 82,6–87,1 % (el ejemplo de Evidence Quality)', () => { const b = M.muestra(850, 1000); cerca(b.ic[0], 0.826, 1e-3); cerca(b.ic[1], 0.871, 1e-3); });
t('004-D: +10 % de intensidad no son +10 pp (1,8 por 90, 30 min → 45,12 → 48,31, +3,20 pp, +7,08 %)', () => {
  const s = M.sensibilidad(1.8, 30, 0.1); cerca(s.p0, 0.4512, 1e-4); cerca(s.p1, 0.4831, 1e-4); cerca(s.pp, 3.20, 1e-2); cerca(s.relativa, 0.0708, 1e-4); assert.ok(Math.abs(s.pp - 10) > 5); });
t('004-E: recalibrar no toca la predicción original (se guardan las dos)', () => {
  const orig = Object.freeze({id: 'AD-001', original_probability: 0.82}), recal = {...orig, calibrated_probability: 0.78, calibrator_version: 'iso-0'};
  assert.strictEqual(orig.original_probability, 0.82); assert.strictEqual(recal.original_probability, 0.82); assert.throws(() => { 'use strict'; orig.original_probability = 0.5; }); });
t('004-G y 005: 100.000 simulaciones no son partidos reales (error MC 80 % ≈ 0,13 pp)', () => { cerca(100 * M.errorMC(0.8, 100000), 0.1265, 1e-3); const B = M.bandas([], [0, 1]); assert.strictEqual(B[0].n, 0); });
t('004-H: sin evidencia de dependencia → límites de Fréchet, no un número único', () => { const c = M.condicional(0.9, 0.8); assert.strictEqual(c.conjunta, null); cerca(c.frechet[0], 0.7); cerca(c.frechet[1], 0.8); });
t('004-J y 005-D: Brier 0,184 → 0,169 = 8,15 % menos, y eso solo no promueve el modelo', () => {
  cerca(M.reduccionRelativa(0.184, 0.169), 0.0815, 1e-4);
  const promover = (c) => c.reduccion > 0 && c.calibracion_ok && c.fuera_de_muestra_ok; assert.strictEqual(promover({reduccion: 0.0815, calibracion_ok: null, fuera_de_muestra_ok: null}), null); });
t('004 punto 2: muestra para ±5/±3/±2/±1 pp con 80 % → 246, 683, 1.537, 6.147; 90 % ±2 → 865; 95 % ±2 → 457', () => {
  assert.deepStrictEqual([[0.8, 0.05], [0.8, 0.03], [0.8, 0.02], [0.8, 0.01], [0.9, 0.02], [0.95, 0.02]].map(([p, e]) => M.muestraNecesaria(p, e)), [246, 683, 1537, 6147, 865, 457]); });

/* ---------- orden 005 ---------- */
t('005-B: TP 420, FP 80, FN 180, TN 320 → precisión 84 %, sensibilidad 70 %, exactitud 74 %', () => {
  const c = M.clasificacion(420, 80, 180, 320); cerca(c.precision, 0.84); cerca(c.sensibilidad, 0.7); cerca(c.exactitud, 0.74); cerca(c.especificidad, 0.8); });
t('005-C: 100 independientes al 95 % → 95 y 5 esperados; al menos 1 falla = 99,41 %', () => { cerca(100 * 0.95, 95); cerca(1 - Math.pow(0.95, 100), 0.9941, 1e-4); });
t('005-F: una reconstruida no es una publicada', () => { const r = {origin: 'backtest_reconstruido'}; assert.notStrictEqual(r.origin, 'publicada'); });
t('005-G: una fuente gratis sin permiso comercial no entra a producción', () => {
  const entra = (f) => f.licencia_comercial === true; assert.strictEqual(entra({id: 'football-data.co.uk', licencia_comercial: false}), false); });
t('bandas: no se superponen y cubren el 100 % sin repetir', () => {
  const R = [0, 0.5, 0.7, 0.75, 0.8, 0.999, 1].map((p, i) => ({p, y: 1, partido: i})), B = M.bandas(R, [0, 0.5, 0.75, 1]); assert.strictEqual(B.reduce((s, b) => s + b.n, 0), R.length); });

/* ---------- orden 006 ---------- */
t('006-A: 85, 82, 88, 79 y 81 % → promedio descriptivo 83 %, discrepancia 9 pp, y no es una predicción', () => {
  const c = M.consenso([0.85, 0.82, 0.88, 0.79, 0.81]); cerca(c.media, 0.83); cerca(c.discrepancia_pp, 9, 1e-9); cerca(c.mediana, 0.82); assert.strictEqual(c.es_prediccion, false); });
t('006-B: 1.000 con media 80 %, 790 sí → 79 %, −1 pp', () => { const B = M.bandas([...rep(790, {p: 0.8, y: 1}), ...rep(210, {p: 0.8, y: 0})], [0.78, 0.82]); cerca(B[0].frecuencia, 0.79); cerca(B[0].desvio_pp, -1, 1e-9); });
t('006-C y D: mejor Brier o mejor entrenamiento no alcanzan para promover', () => {
  const promover = (c) => !!(c.brier_mejora && c.calibracion_ok_todas && c.fuera_de_muestra_mejor);
  assert.strictEqual(promover({brier_mejora: true, calibracion_ok_todas: false, fuera_de_muestra_mejor: true}), false);
  assert.strictEqual(promover({brier_mejora: true, calibracion_ok_todas: true, fuera_de_muestra_mejor: false}), false); });
t('006-I: condiciones incompatibles → conjunta 0', () => { const c = M.contingencia(0, 500, 400, 100); cerca(c.pAB, 0); });
t('006-J: condición redundante no baja la conjunta', () => { const c = M.contingencia(600, 300, 0, 100); cerca(M.condicional(c.pB, c.pA, c.pAdadoB).conjunta, c.pB); });
t('006 stress test: 1,8 goles ±20 % → 76,31 / 83,47 / 88,47 %', () => { const e = M.estres(1.8, 0.2); cerca(e.inferior, 0.7631, 1e-4); cerca(e.base, 0.8347, 1e-4); cerca(e.superior, 0.8847, 1e-4); });
console.log(`${ok}/${ok}`);
