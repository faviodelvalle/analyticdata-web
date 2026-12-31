/* AD ADMIN · Negocio (orden de FAVIO, 31-dic-2026, puntos 4 y 5)
     #admin-negocio     panel comercial: 15 métricas, cada una con su origen. Lo que no tiene fuente dice "N/D", nunca 0.
     #admin-simulador   simulador financiero: todo lo que muestra está rotulado como simulación y no se mezcla con el panel.
   PRIVADO: lo comprueba el servidor (SQL 020, funciones admin_negocio*: solo rol admin). Este archivo es público y por eso
   NO lleva precios, costos ni supuestos: llegan de la base o de un archivo que carga el administrador.
   No activa cobros, avisos ni contrataciones. Va después de admin-centro.js; las cuentas están en negocio-calculo.js. */
(function () {
  'use strict';
  const A = window.ADX, N = window.AD_NEGOCIO;
  if (!A || !A.V || !N || !A.adminCentro || !A.adminCentro.piezas) return;
  const {V, esc} = A, {kpi, card, nota, tabla, cabeza} = A.adminCentro.piezas;
  const COPIA = window.AD_NEGOCIO_COPIA || null;      /* solo la copia privada de prueba, sin servidor */
  const CU = () => A.cuenta || null;
  const real = () => !!(CU() && CU().estado && CU().estado() === 'listo');
  const rol = () => { const s = real() && CU().sesion(); return s ? s.rol : null; };
  const rpc = (fn, cuerpo = {}) => CU().rest('rpc/' + fn, {metodo: 'POST', cuerpo});
  const falta = (e) => /PGRST202|42883|404|could not find/i.test(`${e && e.message} ${e && e.code} ${e && e.status}`);
  const enNeg = () => /^#admin-(negocio|simulador)/.test(location.hash);
  const nf = (x, d = 0) => (x == null || !Number.isFinite(Number(x)) ? '—' : Number(x).toLocaleString('es-AR', {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pesos = (x) => (x == null || !Number.isFinite(x) ? '—' : `${x < 0 ? '−' : ''}$ ${nf(Math.abs(Math.round(x)))}`);
  const usd = (x) => (x == null || !Number.isFinite(x) ? '—' : `${x < 0 ? '−' : ''}USD ${nf(Math.abs(Math.round(x)))}`);
  const pct = (x, d = 0) => nf(100 * x, d) + ' %';
  const mesT = (m) => { const [a, b] = m.split('-'); const t = new Date(Date.UTC(+a, +b - 1, 15)).toLocaleDateString('es-AR', {month: 'long', year: 'numeric', timeZone: 'UTC'}); return t[0].toUpperCase() + t.slice(1); };
  const mesHoy = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 7);
  const CLAVES = {ing_suscripciones: 'Ingreso: suscripciones', ing_avisos: 'Ingreso: avisos', ing_otros: 'Ingreso: otros', gas_publicidad: 'Gasto: publicidad', gas_api: 'Gasto: proveedores de datos', gas_infraestructura: 'Gasto: servidores, base y dominio', gas_impuestos: 'Gasto: impuestos', gas_comisiones: 'Gasto: comisiones de cobro', gas_otros: 'Gasto: otros', n_descargas: 'Cantidad: descargas de la app', n_impresiones: 'Cantidad: avisos mostrados'};

  const D = {d: null, base: null, err: null, t: 0, yendo: false, s: null, base0: null, msg: null, mes: mesHoy(), f: {}};
  const copiaDe = (x) => JSON.parse(JSON.stringify(x));
  async function cargar(forzar) {
    if (COPIA) { if (!D.s) { D.base0 = copiaDe(COPIA.escenario); D.s = copiaDe(COPIA.escenario); D.err = 'copia'; } return; }
    if (!real() || rol() !== 'admin' || D.yendo || (!forzar && D.t && Date.now() - D.t < 60e3)) return;
    D.yendo = true;
    try { D.d = await rpc('admin_negocio'); D.err = null; const E = D.d.escenarios || {}; D.base0 = E.base ? E.base.datos : D.base0; if (!D.s) { const x = E.guardado || E.base; D.s = x ? copiaDe(x.datos) : null; } }
    catch (e) { D.err = falta(e) ? 'sin_sql' : 'error'; }
    if (D.err) { try { D.base = await rpc('admin_portal_resumen'); } catch (e) { D.base = null; } }
    D.yendo = false; D.t = Date.now(); if (enNeg()) A.rerender();
  }

  /* el aviso vale solo para la pantalla donde se produjo */
  const mensaje = () => (D.msg && D.msg[2] === location.hash ? `<p class="alerta ${D.msg[0]}" role="status">${esc(D.msg[1])}</p>` : '');
  const decir = (c, t) => { D.msg = [c, t, location.hash]; };

  /* ================= panel comercial ================= */
  const K = (t, v, s, tipo, est, h) => kpi(t, v == null ? 'N/D' : v, s, v == null ? 'nada' : tipo, (v == null ? 'neg-sd ' : '') + (est || ''), h);
  function vistaPanel() {
    cargar();
    const d = D.d, m = N.mesReal(d && d.registro, D.mes), c = A.fichaAFConsumo && A.fichaAFConsumo();
    const espera = COPIA ? 'esta copia no se conecta con el servidor' : D.err === 'sin_sql' ? 'falta correr el SQL 020 en Supabase' : D.err ? 'el servidor no respondió' : !real() ? 'se lee del servidor de cuentas' : 'cargando…';
    const reg = d ? d.registrados : D.base ? D.base.registrados : null, alt = d && (d.altas_mes.find((x) => x.mes === D.mes) || {n: 0}).n;
    const sinAct = d && !d.mide_desde ? 'todavía no entró ninguna cuenta desde que se mide' : null, desde = d && d.mide_desde ? `se mide desde el ${d.mide_desde.split('-').reverse().join('/')}` : '';
    const PL = d && d.plataformas ? Object.entries(d.plataformas).filter((x) => x[1]) : [], plat = PL.length > 1 ? ` (${PL.map(([k, n]) => `${{web: 'web', android: 'Android', ios: 'iPhone'}[k] || k} ${nf(n)}`).join(', ')})` : '';
    const ret = (k, dias) => { const r = d && d.retencion[k]; return !r ? [null, espera] : r.n ? [pct(r.vuelven / r.n), `${nf(r.vuelven)} de ${nf(r.n)} cuentas volvieron ${k === 'semana' ? 'el día 7' : 'el día 30'}`] : [null, `hace falta una cuenta con ${dias} días o más`]; };
    const rs = ret('semana', 8), rm = ret('mes', 31), mano = (x) => (x == null ? (d ? 'nada cargado en este mes' : espera) : 'suma de lo cargado a mano');
    const g = (t, L) => `<h2 class="acx-h neg-g">${t}</h2><div class="acx-kpis">${L.join('')}</div>`;
    const cpr = m.publicidad != null && alt ? m.publicidad / alt : null;
    const meses = Array.from({length: 12}, (_, i) => { const x = new Date(Date.now() - 3 * 36e5); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() - i); return x.toISOString().slice(0, 7); });
    const F = ((d && d.registro) || []).filter((f) => f.mes === D.mes);
    return `<div class="acx-pag ngc">${cabeza('AD Business Intelligence', 'Datos reales del negocio. Cada número dice de dónde sale. N/D quiere decir que todavía no hay dato.', `<div class="acx-acc"><label class="neg-mes"><span>Mes</span><select data-neg-mes="1">${meses.map((x) => `<option value="${x}" ${x === D.mes ? 'selected' : ''}>${mesT(x)}</option>`).join('')}</select></label><a class="btn" href="#admin-simulador">Abrir el simulador</a></div>`)}
      <p class="alerta info" role="note"><b>Cobros y publicidad: apagados.</b> ${COPIA ? 'Esta es una copia de prueba, sin conexión con el servidor.' : 'Se encienden solo con la aprobación de FAVIO.'}${D.err === 'sin_sql' ? ' El panel se completa cuando se corra el SQL 020 en Supabase.' : ''}${D.err === 'error' ? ' El servidor no respondió. Probá de nuevo en un minuto.' : ''}</p>
      ${mensaje()}
      ${g('Personas', [
        K('Usuarios registrados', reg == null ? null : nf(reg), reg == null ? espera : 'cuentas creadas, total', 'real', '', '#admin-usuarios'),
        K('Activos por día', d && d.activos_hoy != null ? nf(d.activos_hoy) : null, d ? sinAct || `cuentas que entraron hoy, ${desde}` : espera, 'real'),
        K('Activos por mes', d && d.activos_mes != null ? nf(d.activos_mes) : null, d ? sinAct || `cuentas distintas en 30 días${plat}, ${desde}` : espera, 'real'),
        K('Retención al día 7', rs[0], rs[1], 'real'), K('Retención al día 30', rm[0], rm[1], 'real'),
        K('Descargas', m.descargas == null ? null : nf(m.descargas), m.descargas == null ? 'no hay app publicada' : 'cargado a mano desde Google Play', 'mano')])}
      ${g('Avisos', [
        K('Avisos mostrados', m.impresiones == null ? null : nf(m.impresiones), m.impresiones == null ? 'publicidad apagada' : 'cargado a mano desde Google', 'mano'),
        K('eCPM', m.ecpm == null ? null : pesos(m.ecpm), m.ecpm == null ? 'necesita ingresos y avisos mostrados' : 'ingreso cada 1.000 avisos', 'mano'),
        K('Ingresos por avisos', m.avisos == null ? null : pesos(m.avisos), m.avisos == null ? 'publicidad apagada' : 'cargado a mano desde Google', 'mano')])}
      ${g('Suscripciones', [
        K('Suscriptores pagos', null, 'cobros apagados'), K('Ingreso mensual recurrente', null, 'cobros apagados'),
        K('Costo por suscriptor nuevo', null, 'necesita suscriptores pagos')])}
      ${g('Gastos', [
        K('Gasto en publicidad', m.publicidad == null ? null : pesos(m.publicidad), mano(m.publicidad), 'mano'),
        K('Costo por registro', cpr == null ? null : pesos(cpr), cpr == null ? 'necesita gasto en publicidad y registros del mes' : `gasto dividido ${nf(alt)} registros, incluye a los que llegaron solos`, 'calc'),
        K('Consumo de API', c ? pct(c.usadas / (c.tope || 1), 1) : null, c ? `${nf(c.usadas)} de ${nf(c.tope)} consultas hoy` : COPIA ? espera : 'sin lectura de hoy', 'real', '', '#admin-datos'),
        K('Costos operativos', m.operativos == null ? null : pesos(m.operativos), m.operativos == null ? mano(null) : 'datos, servidores, impuestos y otros', 'mano')])}
      <section class="acx-card neg-res"><h2 class="acx-h">Resultado de ${mesT(D.mes).toLowerCase()}</h2><p class="acx-big ${m.resultado == null ? 'neg-nd' : m.resultado < 0 ? 'neg-mal' : 'neg-ok'}">${m.resultado == null ? 'N/D' : pesos(m.resultado)}</p>
        ${m.resultado == null ? nota('Aparece cuando cargues los ingresos y gastos del mes acá abajo.') : `<dl class="neg-dl"><div><dt>Ingresos cargados</dt><dd>${m.ingresos == null ? 'ninguno' : pesos(m.ingresos)}</dd></div><div><dt>Gastos cargados</dt><dd>${m.gastos == null ? 'ninguno' : pesos(m.gastos)}</dd></div></dl>${nota('Es la cuenta de lo que cargaste. Si falta un gasto, el resultado real es menor.' + (m.estimado ? ' Incluye importes estimados, todavía sin confirmar.' : ''))}`}</section>
      ${d ? card('Cargar un ingreso, un gasto o una cantidad', formulario()) + card(`Cargado en ${mesT(D.mes).toLowerCase()}`, F.length ? tabla(['Qué', 'Valor', 'En pesos', 'De dónde sale', ''], F.map((f) => [esc(CLAVES[f.clave] || f.clave) + (f.estado === 'estimado' ? ' (estimado)' : ''), f.moneda ? `${f.moneda} ${nf(f.valor, f.valor % 1 ? 2 : 0)}` : nf(f.valor), f.moneda ? pesos(f.valor * f.cambio) : '—', esc(f.fuente), `<button type="button" class="btn acx-btn" data-neg-quitar="${f.id}">Quitar</button>`])) : nota('Nada cargado en este mes.')) : ''}</div>`;
  }
  function formulario() {
    const f = D.f, op = (k, t) => `<option value="${k}" ${f.clave === k ? 'selected' : ''}>${t}</option>`, dinero = !/^n_/.test(f.clave || 'gas_api'), mon = f.moneda || 'ARS';
    return `<form class="neg-form" data-neg-form="1"><label>Qué cargás<select name="clave" data-neg-cl="1">${Object.entries(CLAVES).map(([k, t]) => op(k, t)).join('')}</select></label>
      <label>${dinero ? 'Importe' : 'Cantidad'}<input name="valor" type="text" inputmode="decimal" required value="${esc(f.valor || '')}" placeholder="${dinero ? '26,50' : '1200'}"></label>
      ${dinero ? `<label>Moneda<select name="moneda" data-neg-cl="1">${['ARS', 'USD', 'EUR'].map((x) => `<option ${x === mon ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${mon === 'ARS' ? '' : `<label>Pesos por ${mon} ese día<input name="cambio" type="text" inputmode="decimal" required value="${esc(f.cambio || '')}"></label>`}` : ''}
      <label>Estado<select name="estado" data-neg-cl="1"><option value="confirmado">Confirmado</option><option value="estimado" ${f.estado === 'estimado' ? 'selected' : ''}>Estimado</option></select></label>
      <label class="neg-an">De dónde sale<input name="fuente" type="text" required minlength="3" maxlength="200" value="${esc(f.fuente || '')}" placeholder="Factura de diciembre"></label>
      <button class="btn pri" type="submit" ${D.yendo ? 'disabled' : ''}>Cargar en ${mesT(D.mes).toLowerCase()}</button></form>`;
  }
  /* "1.234,50", "1234,5" y "1234.5" valen lo mismo; "1.234" se lee como mil doscientos treinta y cuatro */
  function leerNum(t) { let x = String(t).trim().replace(/[\s$]/g, ''); if (x.includes(',')) x = x.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, ''); return /^\d+(\.\d+)?$/.test(x) ? Number(x) : NaN; }

  /* ================= simulador ================= */
  const GRUPOS = [['Usuarios y suscriptores', ['usuarios', 'suscriptores', 'parte_plus', 'conversion', 'bajas', 'altas', 'altas_gratis']], ['Precios de Plus y Pro', ['plus_ars', 'precio_ars', 'plus_usd', 'precio_usd', 'exterior', 'devoluciones']], ['Duración y descuentos', ['parte_3', 'desc_3', 'parte_6', 'desc_6', 'parte_12', 'desc_12']], ['API para empresas', ['empresas', 'precio_empresa']], ['Web, Android y iPhone', ['android', 'ios', 'comision', 'comision_ext', 'comision_ext_fija', 'comision_android', 'comision_ios', 'tiendas']], ['Avisos en AD Gratis', ['diarios', 'avisos_dia', 'entrega', 'ecpm']], ['Publicidad que pagamos', ['publicidad', 'cac', 'tope_gasto']], ['Datos e infraestructura', ['api', 'proveedor2', 'base', 'alojamiento', 'costo_gratis', 'costo_pago', 'contador', 'sueldo']], ['Impuestos estimados y cambio', ['iva', 'iibb', 'ganancias', 'reserva', 'dolar', 'euro']]];
  const ESC = [120, 1000, 10000, 50000, 100000, 200000];
  const CAMPO = Object.fromEntries(N.CAMPOS.map((c) => [c[0], c]));
  const distinto = () => D.base0 && D.s && N.CAMPOS.some(([k]) => String(D.s[k] ?? '') !== String(D.base0[k] ?? ''));
  const VAC = () => Object.assign(Object.fromEntries(N.CAMPOS.map(([k]) => [k, ''])), {escala: []});
  function vistaSim() {
    cargar(); if (!D.s && !(real() && !D.t)) D.s = VAC();
    if (!D.s) return `<div class="acx-pag ngc">${cabeza('Simulador financiero', '')}<p role="status">Cargando…</p></div>`;
    const s = D.s, campo = (k) => { const [, t, u] = CAMPO[k]; return `<label class="neg-c"><span>${t}</span><span class="neg-i"><input type="number" inputmode="decimal" step="any" min="${CAMPO[k][3]}" max="${CAMPO[k][4]}" data-neg-s="${k}" value="${s[k] == null ? '' : esc(s[k])}">${u ? `<i>${u}</i>` : ''}</span></label>`; };
    return `<div class="acx-pag ngc">${cabeza('Simulador financiero', 'Cambiá un número y mirá qué pasa. No son resultados reales ni modifica nada de la web.', `<div class="acx-acc"><a class="btn" href="#admin-negocio">Volver al panel</a></div>`)}
      <p class="neg-sim" role="note"><b>SIMULACIÓN</b> Todo lo de esta pantalla sale de supuestos.</p>
      ${mensaje()}
      <div class="neg-lay"><div class="neg-out" id="negOut" aria-live="polite">${resultados()}</div>
      <form class="neg-in" onsubmit="return false" aria-label="Supuestos">
        <fieldset class="neg-esc"><legend>Usuarios de AD Gratis</legend>${[100, 1000, 10000, 100000, 500000, 1000000].map((n) => `<button type="button" class="btn" data-neg-us="${n}">${nf(n)}</button>`).join('')}<small>Cada botón también calcula los suscriptores con «Registrados que pagan»${s.infra ? ' y ajusta el costo de la base de datos' : ''}.</small></fieldset>
        <fieldset class="neg-esc"><legend>Suscriptores pagos</legend>${ESC.map((n) => `<button type="button" class="btn" data-neg-su="${n}">${nf(n)}</button>`).join('')}<small>Cada botón también calcula cuántos usuarios gratis harían falta.</small></fieldset>
        ${GRUPOS.map(([t, ks], i) => `<details class="acx-card" ${i < 2 || innerWidth >= 1100 ? 'open' : ''}><summary>${t}</summary><div class="neg-cs">${ks.map(campo).join('')}</div></details>`).join('')}
        <div class="acx-acc">${COPIA ? '' : `<button type="button" class="btn pri" data-neg-acc="guardar">Guardar esta simulación</button>`}<button type="button" class="btn" data-neg-acc="base" ${D.base0 ? '' : 'disabled'}>Volver a los supuestos del estudio</button><label class="btn neg-arch">Cargar supuestos desde un archivo<input type="file" accept="application/json,.json" data-neg-arch="1"></label></div></form></div></div>`;
  }
  const AL = {
    perdida: (a) => `Con estos números se pierden ${pesos(a.v)} por mes.`,
    tope: (a) => `El gasto (${usd(a.v)}) supera tu presupuesto de ${usd(a.de)} por mes.`,
    tope_cerca: (a) => `El gasto (${usd(a.v)}) ya usa más del 80 % de tu presupuesto de ${usd(a.de)}.`,
    sin_equilibrio: (a) => `Ni con ${nf(a.v)} suscriptores se cubren los gastos.`,
    recae: (a) => `Al llegar a ${nf(a.v)} suscriptores se vuelve a perder plata, por el salto de impuestos.`,
    reposicion: (a) => `Entran ${nf(a.v, 1)} suscriptores por mes y se van ${nf(a.de, 1)}: la base se achica.`,
    recupero: (a) => `Recuperar lo que cuesta un suscriptor lleva ${nf(a.v, 1)} meses y se queda ${nf(a.de, 1)} en promedio.`,
    regimen: () => 'La facturación pasa el tope del monotributo. Pasás a IVA y Ganancias, que acá van estimados.',
    regimen_cerca: (a) => `La facturación ya usa el ${pct(a.v)} del tope del monotributo.`};
  function resultados() {
    const s = D.s, mal = N.revisar(s);
    if (mal.length) { const c = mal.filter((k) => CAMPO[k]); return `<section class="acx-card" role="status"><h2 class="acx-h">Faltan supuestos</h2><p>${c.length > 6 ? 'Los supuestos del estudio no están cargados en el servidor. Podés cargarlos desde un archivo.' : c.length ? 'Revisá: ' + c.map((k) => CAMPO[k][1].toLowerCase()).join(', ') + '.' : 'Falta la escala del monotributo.'}</p>${nota('Sin esos números no se calcula nada.')}</section>`; }
    const m = N.mes(s), a = N.anio(s), e = N.equilibrio(s), al = N.alertas(s), d = N.num(s.dolar), sg = (x) => (x < 0 ? 'neg-mal' : 'neg-ok');
    const fila = (t, x, n) => `<tr><th scope="row">${t}${n ? `<small>${n}</small>` : ''}</th><td>${pesos(x)}</td><td>${pesos(x * 12)}</td></tr>`;
    const si = (t, x) => (x ? fila(t, -x) : ''), P = N.anio(s, 36).meses;
    return `<section class="neg-tres"><div class="acx-card"><h2>Por mes</h2><p class="${sg(m.resultado)}">${pesos(m.resultado)}</p><small>${usd(m.resultado / d)}</small></div>
        <div class="acx-card"><h2>En 12 meses</h2><p class="${sg(a.resultado)}">${pesos(a.resultado)}</p><small>${usd(a.resultado / d)}, con bajas y altas. Termina con ${nf(a.meses[11].clientes)} suscriptores</small></div>
        <div class="acx-card"><h2>Punto de equilibrio</h2><p>${e.n == null ? 'No se llega' : nf(e.n)}</p><small>${e.n == null ? `ni con ${nf(e.max)} suscriptores` : e.n === 0 ? 'los avisos cubren los gastos' : `suscriptores para no perder. Simulás ${nf(s.suscriptores)}`}</small></div></section>
      <section class="acx-card"><h2 class="acx-h">Alertas</h2>${al.lista.length ? `<ul class="acx-at">${al.lista.map((x) => `<li class="${x.nivel === 'mal' ? 'err' : 'warn'}"><b class="neg-niv">${x.nivel === 'mal' ? 'Riesgo' : 'Atención'}</b><span>${AL[x.k](x)}</span></li>`).join('')}</ul>` : '<p class="neg-ok">Sin alertas con estos supuestos.</p>'}</section>
      ${card('Resultado de cada mes, en dólares', grafico(a.meses, d))}
      ${s.opciones && s.opciones.length ? card('Comparar precios', comparacion(s)) : ''}
      ${card('De 120 a 200.000 suscriptores', `<div class="scroll"><table class="t neg-t neg-e"><thead><tr><th scope="col">Suscriptores</th><th scope="col">Factura</th><th scope="col">Queda</th><th scope="col">Con avisos</th></tr></thead><tbody>${N.escalones(s, ESC).map((x) => { const v = (y) => (x.sinBase ? 'N/D' : cor(y)); return `<tr><th scope="row">${nf(x.n)}<small>${nf(x.gratis)} registrados</small></th><td>${cor(x.factura)}</td><td>${v(x.queda)}</td><td>${v(x.repone)}</td></tr>`; }).join('')}</tbody></table></div>` + nota(`Dólares por mes (M son millones), con los precios de arriba y ${nf(s.conversion, 1)} % de registrados que pagan. «Queda» no incluye publicidad. «Con avisos» descuenta lo que cuesta reemplazar a los que se van: conseguir ${nf(s.bajas, 1)} % de clientes nuevos cada mes a ${usd(N.num(s.cac))} cada uno. Es una cuenta, no un pronóstico.`))}
      ${card('A tres años, si nada cambia', tabla(['Mes', 'Suscriptores', 'Resultado acumulado'], [6, 12, 24, 36].map((k) => [k, nf(P[k - 1].clientes), usd(P[k - 1].acumulado / d)])))}
      <section class="acx-card"><h2 class="acx-h">De dónde sale</h2><div class="scroll"><table class="t neg-t"><thead><tr><th scope="col">Concepto</th><th scope="col">Por mes</th><th scope="col">Por año</th></tr></thead><tbody>
        ${fila('Suscripciones', m.suscripciones, `${nf(m.clientes)} suscriptores`)}${m.api ? fila('API para empresas', m.api, `${nf(s.empresas)} empresas, si un proveedor lo permite`) : ''}${si('Devoluciones', m.devoluciones)}${fila('Avisos', m.avisos, `${nf(m.impresiones)} avisos mostrados`)}${fila('Comisiones de cobro', -m.comisiones)}${si('Tiendas de apps', m.tiendas)}${fila('Ingresos Brutos', -m.iibb)}${fila(m.categoria == null ? 'IVA a pagar' : 'Monotributo', -m.impuesto, m.categoria == null ? 'pasa el tope del monotributo' : `categoría ${esc(m.categoria)}`)}${si('Ganancias', m.ganancias)}${si('Reserva extra', m.reserva)}${fila('Proveedores de datos', -m.datos, 'con IVA')}${fila('Base y alojamiento', -m.infra, 'con IVA')}${si('Costo por usuario', m.porUsuario)}${fila('Publicidad', -m.publicidad, 'con IVA')}${fila('Contador', -m.contador)}${fila('Sueldos', -m.sueldo)}</tbody><tfoot>${fila('Resultado', m.resultado)}</tfoot></table></div>
        ${nota(`Costo estimado por registro: ${usd(N.num(s.cac) * N.num(s.conversion) / 100)}. Por año repite el mismo mes 12 veces; «En 12 meses» suma las bajas y las altas. Los impuestos son una estimación: los confirma el contador. ${s.infra ? 'Si escribís los usuarios a mano, revisá también el costo de la base de datos: solo lo ajustan los botones.' : 'El costo de infraestructura no sube solo con los usuarios: cambialo a mano.'}`)}</section>`;
  }
  const cor = (y) => { const a = Math.abs(y); return (y < 0 ? '−' : '') + (a >= 1e6 ? nf(a / 1e6, 2) + ' M' : nf(Math.round(a))); };
  const usd2 = (x) => (x == null || !Number.isFinite(x) ? '—' : `${x < 0 ? '−' : ''}USD ${nf(Math.abs(x), 2)}`);
  function comparacion(s) {
    const f = N.comparar(s, s.opciones, s.meta_usd);
    const L = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`, no = (n) => (n == null ? 'No se llega' : nf(n));
    return `<div class="neg-cmp">${f.map((x, i) => `<article><h3>${esc(x.t)}</h3><dl class="neg-dl">${L('Deja cada cliente por mes', usd2(x.deja))}${L('Clientes para no perder', no(x.minimo))}${s.meta_usd ? L(`Clientes para que queden ${usd(s.meta_usd)} por mes`, no(x.meta)) : ''}${L('Tope para conseguir un cliente', usd2(x.maximo))}</dl><button type="button" class="btn" data-neg-op="${i}" aria-label="Usar ${esc(x.t)}">Usar en el simulador</button></article>`).join('')}</div>`
      + nota('Precios experimentales, sin aprobar y sin cobrar. Las cuentas no incluyen publicidad. El ingreso por empresas está condicionado: hoy ningún proveedor nos permite revender sus datos. El tope es lo máximo que podés pagar en avisos por un cliente sin perder con él, según cuánto se queda.');
  }
  function grafico(M, d) {
    const v = M.map((m) => m.resultado / d), ch = innerWidth < 768, W = ch ? 330 : 640, H = 190, mx = Math.max(0, ...v), mn = Math.min(0, ...v), rango = mx - mn || 1, alto = H - 44, y = (x) => 22 + (mx - x) / rango * alto, bw = W / 12, an = ch ? 16 : 24, y0 = y(0);
    const barra = (x, i) => { const cx = i * bw + bw / 2, h = Math.max(1, Math.abs(y(x) - y0)), r = Math.min(4, h), a = cx - an / 2, b = cx + an / 2, up = x >= 0, p = up ? `M${a} ${y0}V${y0 - h + r}Q${a} ${y0 - h} ${a + r} ${y0 - h}H${b - r}Q${b} ${y0 - h} ${b} ${y0 - h + r}V${y0}Z` : `M${a} ${y0}V${y0 + h - r}Q${a} ${y0 + h} ${a + r} ${y0 + h}H${b - r}Q${b} ${y0 + h} ${b} ${y0 + h - r}V${y0}Z`;
      return `<g class="neg-b" tabindex="0" role="img" aria-label="Mes ${i + 1}: ${usd(x)}, ${nf(M[i].clientes)} suscriptores" data-neg-b="Mes ${i + 1}: ${usd(x)} · ${nf(M[i].clientes)} suscriptores"><rect x="${i * bw}" y="0" width="${bw}" height="${H}" fill="transparent"/><path d="${p}" fill="${up ? '#19ABC4' : '#D97E33'}"/>${i === 0 || i === 11 ? `<text x="${cx}" y="${up ? y0 - h - 6 : y0 + h + 15}" text-anchor="${i ? 'end' : 'start'}" dx="${i ? an / 2 : -an / 2}">${nf(Math.round(x))}</text>` : ''}</g>`; };
    return `<figure class="neg-fig"><svg viewBox="0 0 ${W} ${H}" aria-label="Resultado simulado de 12 meses, en dólares"><line x1="0" x2="${W}" y1="${y0}" y2="${y0}"/>${v.map(barra).join('')}</svg><div class="neg-ej" aria-hidden="true">${v.map((_, i) => `<span>${i + 1}</span>`).join('')}</div><p class="neg-tip" data-neg-tip="1">Tocá una barra para ver el mes. Celeste: gana. Naranja: pierde.</p>
      <details class="acx-tbl"><summary>Ver como tabla</summary>${tabla(['Mes', 'Suscriptores', 'Resultado', 'Acumulado'], M.map((m, i) => [String(i + 1), nf(m.clientes), usd(m.resultado / d), usd(m.acumulado / d)]))}</details></figure>`;
  }

  /* ================= eventos ================= */
  const pinta = () => { const o = document.getElementById('negOut'); if (o) { const ab = !!o.querySelector('.neg-fig details[open]'); o.innerHTML = resultados(); if (ab) { const x = o.querySelector('.neg-fig details'); if (x) x.open = true; } } };
  const valores = () => { for (const i of document.querySelectorAll('[data-neg-s]')) i.value = D.s[i.dataset.negS] ?? ''; };
  document.addEventListener('input', (ev) => { const k = ev.target.dataset && ev.target.dataset.negS; if (!k || !D.s) return; D.s[k] = ev.target.value === '' ? null : Number(ev.target.value); pinta(); });
  document.addEventListener('change', (ev) => {
    const t = ev.target; if (!t.dataset) return;
    if (t.dataset.negMes) { D.mes = t.value; D.msg = null; A.rerender(); }
    else if (t.dataset.negCl) { const f = t.closest('form'); for (const e of f.elements) if (e.name) D.f[e.name] = e.value; A.rerender(); }
    else if (t.dataset.negArch && t.files[0]) t.files[0].text().then((x) => { const s = JSON.parse(x), m = N.revisar(s); if (m.length) throw new Error(m.join()); D.s = copiaDe(s); D.base0 = D.base0 || copiaDe(s); decir('info', 'Supuestos cargados.'); A.rerender(); }).catch(() => { decir('warn', 'Ese archivo no tiene todos los supuestos. No se cambió nada.'); A.rerender(); });
  });
  document.addEventListener('submit', async (ev) => {
    const f = ev.target.closest && ev.target.closest('[data-neg-form]'); if (!f) return; ev.preventDefault();
    for (const e of f.elements) if (e.name) D.f[e.name] = e.value;
    const x = D.f, din = !/^n_/.test(x.clave), v = leerNum(x.valor), c = !din ? null : (x.moneda || 'ARS') === 'ARS' ? 1 : leerNum(x.cambio);
    if (!Number.isFinite(v) || (!din && v % 1) || (din && !(c > 0))) { decir('warn', 'Revisá el número: escribilo como 1234,50.'); A.rerender(); return; }
    try { await rpc('admin_negocio_cargar', {p_mes: D.mes + '-01', p_clave: x.clave, p_valor: v, p_moneda: din ? x.moneda || 'ARS' : null, p_cambio: c, p_fuente: x.fuente, p_estado: x.estado || 'confirmado'}); D.f = {clave: x.clave}; decir('info', 'Cargado. Quedó en la auditoría.'); await cargar(true); }
    catch (e) { decir('warn', 'No se pudo cargar. No se guardó nada.'); A.rerender(); }
  });
  document.addEventListener('click', async (ev) => {
    const t = ev.target.closest && ev.target.closest('[data-neg-us],[data-neg-su],[data-neg-op],[data-neg-acc],[data-neg-quitar]'); if (!t) return;
    if (t.dataset.negUs) { D.s.usuarios = +t.dataset.negUs; const c = N.num(D.s.conversion); if (Number.isFinite(c)) D.s.suscriptores = Math.round(D.s.usuarios * c / 100); const bs = N.baseSegun(D.s); if (bs != null) D.s.base = bs; valores(); pinta(); return; }
    if (t.dataset.negSu) { const c = N.num(D.s.conversion); D.s.suscriptores = +t.dataset.negSu; if (c > 0) D.s.usuarios = Math.round(D.s.suscriptores * 100 / c); const bs = N.baseSegun(D.s); if (bs != null) D.s.base = bs; valores(); pinta(); return; }
    if (t.dataset.negOp) { Object.assign(D.s, copiaDe(D.s.opciones[+t.dataset.negOp].c)); valores(); pinta(); const c = document.querySelector('.neg-tres'); if (c) c.scrollIntoView({block: 'center'}); return; }
    if (t.dataset.negQuitar) { const mo = prompt('¿Por qué lo quitás? Queda en la auditoría.'); if (!mo || mo.trim().length < 3) return; try { await rpc('admin_negocio_quitar', {p_id: +t.dataset.negQuitar, p_motivo: mo.trim()}); decir('info', 'Quitado.'); await cargar(true); } catch (e) { decir('warn', 'No se pudo quitar.'); A.rerender(); } return; }
    if (t.dataset.negAcc === 'base' && D.base0) { D.s = copiaDe(D.base0); valores(); pinta(); return; }
    if (t.dataset.negAcc === 'guardar') { if (N.revisar(D.s).length) { decir('warn', 'Completá los supuestos antes de guardar.'); A.rerender(); return; } try { await rpc('admin_negocio_escenario', {p_nombre: 'guardado', p_datos: D.s}); decir('info', 'Simulación guardada.'); } catch (e) { decir('warn', falta(e) ? 'Para guardar falta correr el SQL 020 en Supabase.' : 'No se pudo guardar.'); } A.rerender(); }
  });
  const tip = (ev) => { const b = ev.target.closest && ev.target.closest('[data-neg-b]'); if (b) b.closest('figure').querySelector('[data-neg-tip]').textContent = b.dataset.negB; };
  for (const e of ['pointerover', 'focusin', 'click']) document.addEventListener(e, tip);

  /* ================= enrutado: solo administrador ================= */
  const prev = V.admin;
  V.admin = (arg) => {
    const v = {negocio: vistaPanel, simulador: vistaSim}[String(arg || '').split('/')[0]];
    if (!v || (real() && !rol())) return prev(arg);
    return real() && rol() !== 'admin' ? A.adminCentro.sinAcceso('negocio') : v();
  };
  A.adminNegocio = {leerNum};
})();
