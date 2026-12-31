/* AD Analytics · cuentas del simulador financiero (FAVIO, 31-dic-2026, punto 5). Funciones puras, sin pantalla.
   NO lleva cifras del negocio: este repositorio es público. Los supuestos llegan de la base (solo administrador) o de un archivo.
   Son las fórmulas de la calculadora del estudio de precios (impuestos argentinos) unidas a las del motor V20 de FAVIO
   (web, Android y iPhone, devoluciones, tiendas y costo por usuario). Con los mismos datos da lo mismo que cada uno: pruebas/negocio_motor_v20.js. Todo en pesos salvo que diga USD.
   Uso en el navegador: window.AD_NEGOCIO. En Node: require('./negocio-calculo.js'). */
(function (raiz) {
  'use strict';
  /* clave, qué es, unidad, mínimo, máximo. Porcentajes de 0 a 100. */
  const CAMPOS = [
    ['usuarios', 'Usuarios activos por mes en AD Gratis', '', 0, 1e7], ['suscriptores', 'Suscriptores de AD Pro', '', 0, 1e6],
    ['precio_ars', 'Precio mensual en Argentina', 'ARS', 0, 1e7], ['precio_usd', 'Precio mensual en el exterior', 'USD', 0, 1e4], ['exterior', 'Suscriptores del exterior', '%', 0, 100],
    ['diarios', 'Usuarios del mes que entran cada día', '%', 0, 100], ['avisos_dia', 'Avisos por usuario y día', '', 0, 100], ['entrega', 'Avisos que se llegan a mostrar', '%', 0, 100], ['ecpm', 'eCPM: ingreso cada 1.000 avisos', 'USD', 0, 500],
    ['publicidad', 'Gasto en publicidad por mes, sin IVA', 'USD', 0, 1e6], ['cac', 'Costo de conseguir un suscriptor, sin IVA', 'USD', 0, 1e5], ['conversion', 'Registrados que pagan', '%', 0, 100], ['bajas', 'Suscriptores que se van por mes', '%', 0, 100], ['altas', 'Suscriptores nuevos por mes sin publicidad', '', 0, 1e6], ['altas_gratis', 'Usuarios gratis nuevos por mes', '', 0, 1e7], ['devoluciones', 'Devoluciones', '%', 0, 100],
    ['android', 'Ventas dentro de la app Android', '%', 0, 100], ['ios', 'Ventas dentro de la app iPhone', '%', 0, 100],
    ['api', 'API-Football', 'USD', 0, 1e5], ['proveedor2', 'Segundo proveedor de datos', 'EUR', 0, 1e5], ['base', 'Base de datos', 'USD', 0, 1e5], ['alojamiento', 'Alojamiento, dominio y correo', 'USD', 0, 1e6],
    ['tiendas', 'Google Play y App Store, por año', 'USD', 0, 1e5], ['costo_gratis', 'Costo por usuario gratis y mes', 'USD', 0, 1e3], ['costo_pago', 'Costo por suscriptor y mes', 'USD', 0, 1e3],
    ['contador', 'Contador', 'ARS', 0, 1e9], ['sueldo', 'Sueldos', 'ARS', 0, 1e10],
    ['comision', 'Comisión de cobro en la web, Argentina, sin IVA', '%', 0, 100], ['comision_ext', 'Comisión de cobro en la web, exterior', '%', 0, 100], ['comision_ext_fija', 'Fijo por cobro en el exterior', 'USD', 0, 100],
    ['comision_android', 'Comisión de Google Play', '%', 0, 100], ['comision_ios', 'Comisión de App Store', '%', 0, 100], ['reserva', 'Reserva extra para impuestos', '%', 0, 100],
    ['iva', 'IVA', '%', 0, 100], ['iibb', 'Ingresos Brutos', '%', 0, 100],
    ['dolar', 'Pesos por dólar', 'ARS', 1, 1e6], ['euro', 'Dólares por euro', 'USD', 0.1, 10],
    ['tope_gasto', 'Presupuesto máximo de gasto por mes (vacío: sin tope)', 'USD', 0, 1e7]];
  const OPC = new Set(['tope_gasto']);
  const num = (v) => (typeof v === 'number' ? v : v == null || String(v).trim() === '' ? NaN : Number(v));

  /* devuelve los campos que faltan o están fuera de rango: con uno solo no se calcula nada */
  function revisar(s) {
    const mal = [];
    for (const [k, , , a, b] of CAMPOS) { const v = num(s && s[k]); if (Number.isNaN(v) && OPC.has(k)) continue; if (!Number.isFinite(v) || v < a || v > b) mal.push(k); }
    if (num(s && s.android) + num(s && s.ios) > 100) mal.push('ios');
    const E = s && s.escala; if (!Array.isArray(E) || !E.length || E.some((e) => !(e.tope > 0) || !(e.cuota >= 0))) mal.push('escala');
    return mal;
  }

  /* parte de lo cobrado que se lleva cada canal: lo que no se vende en una app se vende en la web */
  function canales(s) { const an = num(s.android) / 100, io = num(s.ios) / 100, w = Math.max(0, 1 - an - io), t = an * num(s.comision_android) / 100 + io * num(s.comision_ios) / 100; return {ar: w * num(s.comision) / 100 * (1 + num(s.iva) / 100) + t, ex: w * num(s.comision_ext) / 100 + t, fija: w * num(s.comision_ext_fija)}; }
  const DIAS = 30;
  function mes(s, clientes, gratis) {
    const n = clientes == null ? num(s.suscriptores) : clientes, x = num(s.exterior) / 100, d = num(s.dolar), iva = num(s.iva) / 100;
    const ar = n * (1 - x) * num(s.precio_ars), ex = n * x * num(s.precio_usd) * d;
    const us = gratis == null ? num(s.usuarios) : gratis, impresiones = us * num(s.diarios) / 100 * num(s.avisos_dia) * DIAS * num(s.entrega) / 100, avisos = impresiones / 1000 * num(s.ecpm) * d;
    const ingresos = ar + ex + avisos, q = 1 - num(s.devoluciones) / 100, devoluciones = (ar + ex) * (1 - q), queda = ingresos - devoluciones, C = canales(s);
    const comisiones = q * (ar * C.ar + ex * C.ex + n * x * C.fija * d);
    const iibb = q * ar * num(s.iibb) / 100, reserva = queda * num(s.reserva) / 100;
    const tiendas = num(s.tiendas) / 12 * d, porUsuario = (us * num(s.costo_gratis) + n * num(s.costo_pago)) * d;
    const anual = queda * 12, E = s.escala, tope = E[E.length - 1].tope, cat = E.find((e) => anual <= e.tope) || null;
    const impuesto = cat ? cat.cuota : q * ar / (1 + iva) * iva;
    const datos = (num(s.api) + num(s.proveedor2) * num(s.euro)) * (1 + iva) * d, infra = (num(s.base) + num(s.alojamiento)) * (1 + iva) * d;
    const publicidad = num(s.publicidad) * (1 + iva) * d, contador = num(s.contador), sueldo = num(s.sueldo);
    const gastos = devoluciones + comisiones + iibb + reserva + impuesto + tiendas + porUsuario + datos + infra + publicidad + contador + sueldo;
    return {clientes: n, gratis: us, devoluciones, reserva, tiendas, porUsuario, suscripciones: ar + ex, avisos, impresiones, ingresos, comisiones, iibb, impuesto, categoria: cat ? cat.letra || '' : null, datos, infra, publicidad, contador, sueldo, gastos, resultado: ingresos - gastos, usoTope: anual / tope};
  }

  /* 12 meses (o los que se pidan): cada mes se van las bajas y entran los que trae el gasto en publicidad más los que llegan solos. El primer mes son los suscriptores de hoy. */
  function anio(s, H = 12) {
    const altas = (num(s.cac) > 0 ? num(s.publicidad) / num(s.cac) : 0) + num(s.altas), M = []; let n = num(s.suscriptores), acum = 0;
    for (let i = 0; i < H; i++) { if (i) n = n * (1 - num(s.bajas) / 100) + altas; const m = mes(s, n, num(s.usuarios) + i * num(s.altas_gratis)); acum += m.resultado; M.push(Object.assign(m, {acumulado: acum})); }
    const suma = (k) => M.reduce((a, m) => a + m[k], 0);
    return {meses: M, altas, ingresos: suma('ingresos'), gastos: suma('gastos'), resultado: acum, fijo: mes(s).resultado * 12};
  }

  /* menor cantidad de suscriptores con resultado cero o positivo. Un salto de impuestos puede volver a dar pérdida más arriba: se informa en "recae". */
  function equilibrio(s, max = 20000) {
    let n = null, recae = null;
    for (let i = 0; i <= max; i++) { const r = mes(s, i).resultado; if (n == null) { if (r >= 0) n = i; } else if (r < 0) { recae = i; break; } }
    return {n, recae, max};
  }

  function alertas(s) {
    const m = mes(s), a = anio(s), e = equilibrio(s), L = [], d = num(s.dolar), iva = num(s.iva) / 100, tope = num(s.tope_gasto);
    if (m.resultado < 0) L.push({k: 'perdida', nivel: 'mal', v: -m.resultado});
    if (Number.isFinite(tope) && tope > 0) { const g = m.gastos / d; if (g > tope) L.push({k: 'tope', nivel: 'mal', v: g, de: tope}); else if (g > 0.8 * tope) L.push({k: 'tope_cerca', nivel: 'ojo', v: g, de: tope}); }
    if (e.n == null) L.push({k: 'sin_equilibrio', nivel: 'mal', v: e.max}); else if (e.recae != null) L.push({k: 'recae', nivel: 'ojo', v: e.recae});
    const bajas = num(s.suscriptores) * num(s.bajas) / 100;
    if (num(s.suscriptores) > 0 && a.altas < bajas) L.push({k: 'reposicion', nivel: 'mal', v: a.altas, de: bajas});
    /* lo que deja un suscriptor por mes después de devoluciones, comisión, Ingresos Brutos, reserva y su costo, contra lo que cuesta conseguirlo */
    const x = num(s.exterior) / 100, C = canales(s), q = 1 - num(s.devoluciones) / 100, r = num(s.reserva) / 100,
      deja = q * ((1 - x) * num(s.precio_ars) * (1 - C.ar - num(s.iibb) / 100 - r) + x * (num(s.precio_usd) * (1 - C.ex - r) - C.fija) * d) - num(s.costo_pago) * d;
    const costo = num(s.cac) * (1 + iva) * d, recupero = deja > 0 ? costo / deja : Infinity, vida = num(s.bajas) > 0 ? 100 / num(s.bajas) : Infinity;
    if (costo > 0 && recupero > vida) L.push({k: 'recupero', nivel: 'mal', v: recupero, de: vida});
    if (m.categoria == null) L.push({k: 'regimen', nivel: 'mal', v: m.usoTope}); else if (m.usoTope > 0.8) L.push({k: 'regimen_cerca', nivel: 'ojo', v: m.usoTope});
    return {lista: L, recupero, vida, deja};
  }

  /* costo mensual de la base según los usuarios por día, entre los escalones del estudio (s.infra, privado). null si no están cargados o se pasa del último */
  function baseSegun(s) {
    const T = s && s.infra, u = num(s && s.usuarios) * num(s && s.diarios) / 100; if (!Array.isArray(T) || !T.length || !Number.isFinite(u)) return null;
    const i = T.findIndex((x) => x.por_dia >= u); if (i < 0) return null; if (!i) return T[0].usd;
    const a = T[i - 1], b = T[i]; return Math.round(a.usd + (b.usd - a.usd) * (u - a.por_dia) / (b.por_dia - a.por_dia));
  }

  /* resultado real de un mes con lo cargado a mano. null cuando no se cargó nada: nunca un cero inventado */
  function mesReal(filas, m) {
    const F = (filas || []).filter((f) => f.mes === m), s = (re) => { const G = F.filter((f) => re.test(f.clave)); return G.length ? G.reduce((a, f) => a + Number(f.valor) * (f.cambio == null ? 1 : Number(f.cambio)), 0) : null; };
    const ingresos = s(/^ing_/), gastos = s(/^gas_/), avisos = s(/^ing_avisos$/), impresiones = s(/^n_impresiones$/);
    return {estimado: F.some((f) => f.estado === 'estimado'), ingresos, gastos, resultado: ingresos == null && gastos == null ? null : (ingresos || 0) - (gastos || 0), avisos, suscripciones: s(/^ing_suscripciones$/), publicidad: s(/^gas_publicidad$/), api: s(/^gas_api$/), operativos: s(/^gas_(api|infraestructura|impuestos|comisiones|otros)$/), descargas: s(/^n_descargas$/), impresiones, ecpm: avisos != null && impresiones ? avisos / impresiones * 1000 : null};
  }
  const API = {CAMPOS, OPC, num, revisar, mes, anio, equilibrio, alertas, mesReal, baseSegun};
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.AD_NEGOCIO = API;
})(typeof window !== 'undefined' ? window : globalThis);
