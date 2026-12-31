/* Un solo simulador: negocio-calculo.js contra el motor V20 que mandó FAVIO (pruebas/v20/motor.js, copia sin cambios).
   Con los impuestos argentinos en cero, los dos tienen que dar lo mismo. Los números son al azar, no del negocio.
   Uso: node pruebas/negocio_motor_v20.js */
const N = require('../negocio-calculo.js'), V = require('./v20/motor.js');
let ok = 0, mal = 0; const chk = (c, m) => { c ? ok++ : mal++; console.log(c ? 'OK  ' : 'MAL ', m); };
let x = 7; const az = (a, b) => { x = (x * 48271) % 2147483647; return a + (b - a) * x / 2147483647; }, ent = (a, b) => Math.floor(az(a, b));
/* del formato V20 al nuestro: la venta web va por "exterior" (USD, sin IVA) y los costos fijos por alojamiento */
const pasar = (v) => ({usuarios: v.mau - v.paid, suscriptores: v.paid, parte_plus: 0, plus_ars: 0, plus_usd: 0, parte_3: 0, parte_6: 0, parte_12: 0, desc_3: 0, desc_6: 0, desc_12: 0, empresas: 0, precio_empresa: 0, ganancias: 0, precio_ars: 0, precio_usd: v.price, exterior: 100, diarios: v.daily * 100, avisos_dia: v.ads, entrega: v.delivery * 100, ecpm: v.ecpm, publicidad: v.weeklyAd * 52 / 12, cac: 0, conversion: 0, bajas: 0, altas: 0, altas_gratis: 0,
  devoluciones: v.refunds * 100, android: v.android * 100, ios: v.ios * 100, comision: 0, comision_ext: v.webFee * 100, comision_ext_fija: 0, comision_android: v.androidFee * 100, comision_ios: v.iosFee * 100, tiendas: v.storeAnnual, costo_gratis: v.freeCost, costo_pago: v.paidCost, reserva: v.reserve * 100,
  api: 0, proveedor2: 0, base: 0, alojamiento: v.fixed, contador: 0, sueldo: 0, iva: 0, iibb: 0, dolar: 1, euro: 1, tope_gasto: '', escala: [{letra: '-', tope: 1e15, cuota: 0}]});
const cerca = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
let igual = 0, eq = 0, conEq = 0, pr = 0; const T = 500;
for (let i = 0; i < T; i++) {
  const an = az(0, 0.6), io = az(0, 0.4), mau = ent(100, 200000), v = {mau, paid: ent(0, mau / 5), price: az(1, 30), daily: az(0, 1), delivery: az(0, 1), ads: az(0, 5), days: 30, ecpm: az(0, 5), web: 1 - an - io, android: an, ios: io, webFee: az(0, 0.1), androidFee: az(0, 0.3), iosFee: az(0, 0.3), refunds: az(0, 0.1), reserve: az(0, 0.2), weeklyAd: az(0, 500), fixed: az(0, 2000), storeAnnual: az(0, 300), freeCost: az(0, 0.02), paidCost: az(0, 1)};
  const a = V.calculate(v), s = pasar(v), b = N.mes(s);
  if (!N.revisar(s).length && cerca(b.resultado, a.net) && cerca(b.ingresos, a.gross) && cerca(b.gastos, a.costs) && cerca(b.comisiones, a.commission) && cerca(b.devoluciones, a.returned) && cerca(b.reserva, a.taxReserve) && cerca(b.impresiones, a.impressions)) igual++;
  /* el punto de equilibrio V20 deja fijo el total y pasa gratuitos a pagos: se comprueba con nuestras cuentas a esos números */
  if (a.breakEvenPaid != null) { conEq++; const r = (n) => N.mes({...s, usuarios: mau - n}, n).resultado, n = a.breakEvenPaid; if (r(n) >= -1e-6 && (n === 0 || r(n - 1) < 1e-6)) eq++; }
  /* proyección V20: redondea personas y empieza un mes después; la nuestra no redondea. Con altas iguales a cero bajas coincide */
  const alt = ent(0, 50), p = V.project(v, {months: 36, newPaid: alt, churn: 0, newFree: 0}), q = N.anio({...s, altas: alt}, 37).meses;
  if (p.every((m, k) => m.paid === Math.round(q[k + 1].clientes) && cerca(q[k + 1].resultado, m.net))) pr++;
}
chk(igual === T, `ingresos, gastos, comisiones, devoluciones, reserva, avisos y resultado iguales en ${igual} de ${T} casos`);
chk(eq === conEq && conEq > 50, `punto de equilibrio V20 confirmado en ${eq} de ${conEq} casos`);
chk(pr === T, `proyección a 36 meses igual en ${pr} de ${T} casos`);
chk(N.revisar({...pasar({mau: 10, paid: 1, price: 1, daily: 0.1, delivery: 1, ads: 1, days: 30, ecpm: 1, web: 0, android: 0.7, ios: 0.4, webFee: 0, androidFee: 0, iosFee: 0, refunds: 0, reserve: 0, weeklyAd: 0, fixed: 0, storeAnnual: 0, freeCost: 0, paidCost: 0})}).includes('ios'), 'Android más iPhone no puede pasar del 100 %');
console.log(`\n${ok}/${ok + mal} correctas`); process.exit(mal ? 1 : 0);
