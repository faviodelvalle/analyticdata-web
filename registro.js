/* REGISTRO ÚNICO DE PRONÓSTICOS · AD Analytics (Plan Maestro v2, Fase 1 y mejora M4, 2026-12-04)
   Junta en una sola lista (localStorage "ad_registro") los pronósticos guardados (ad_pron) y las elecciones
   de las jugadas a ciegas reveladas (ad_hist). NO borra ni cambia los registros anteriores: solo los lee y agrega.
   Categorías: practica_historica (partido ya jugado), previo (antes del partido), en_vivo (partido en juego).
   Cada entrada lleva un sello SHA-256 encadenado con la anterior: si se edita una entrada vieja, la verificación lo marca.
   Límite honesto: vive en este navegador. El sello no prueba la hora ante terceros hasta que exista un servidor con hora propia.
   Se engancha con window.ADX (app.js). No toca Tactical ni Creator Studio. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V) return;
  const {S, V, esc} = A;
  const CLAVE = 'ad_registro', MAX = 8000, CERO = '0'.repeat(64);
  const CAT = {practica_historica: 'Práctica histórica', previo: 'Previo al partido', en_vivo: 'En vivo', sin_clasificar: 'Sin clasificar'};
  const ORIGEN = {pron: 'Mis pronósticos', hist: 'Jugada a ciegas'};
  const leer = () => { try { const r = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(r) ? r : []; } catch (e) { return []; } };
  const escribir = (r) => { try { localStorage.setItem(CLAVE, JSON.stringify(r)); return true; } catch (e) { return false; } };
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const sha = async (t) => { try { if (!crypto || !crypto.subtle) return null; return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))); } catch (e) { return null; } };
  const cuerpo = (e) => JSON.stringify([e.n, e.cat, e.origen, e.ref, e.id, e.sel, e.creado, e.registrado, e.prob, e.cuota, e.ant]);

  function categoria(id, creado) {
    const p = S.byId && S.byId.get(+id);
    if (!p || !p.f) return 'sin_clasificar';
    const c = new Date(creado), ini = new Date(p.f);
    if (c < ini) return 'previo';
    if (p.st === 'IN_PLAY' || p.st === 'PAUSED') return 'en_vivo';
    return 'practica_historica';
  }

  let corriendo = false, otra = false, lleno = false, errorGuardar = false;
  async function paso() {
    if (!S.P || !S.P.length || !S.byId || !S.byId.size) return 0; /* espera a que carguen los partidos para clasificar bien */
    const R = leer();
    const vistos = new Set(R.map((e) => e.origen + '|' + e.ref));
    const nuevos = [];
    for (const x of S.pron || []) {
      const ref = x.id + '@' + x.creado;
      if (!vistos.has('pron|' + ref)) nuevos.push({origen: 'pron', ref, id: x.id, sel: x.sel, creado: x.creado, prob: x.prob ?? null, cuota: x.cuota ?? null, cat: categoria(x.id, x.creado)});
    }
    for (const j of S.hist || []) (j.picks || []).forEach((k, i) => {
      const ref = j.f + '#' + i;
      if (!vistos.has('hist|' + ref)) nuevos.push({origen: 'hist', ref, id: k[4] ?? null, sel: k[0], creado: j.f, prob: null, cuota: k[2] ?? null, cat: 'practica_historica'});
    });
    if (!nuevos.length) return 0;
    nuevos.sort((a, b) => (a.creado < b.creado ? -1 : a.creado > b.creado ? 1 : 0));
    let ant = R.length ? (R[R.length - 1].sello || CERO) : CERO;
    for (const e of nuevos) {
      if (R.length >= MAX) { lleno = true; break; }
      e.n = R.length + 1; e.registrado = new Date().toISOString(); e.ant = ant;
      e.sello = await sha(cuerpo(e)); if (e.sello) ant = e.sello;
      R.push(e);
    }
    errorGuardar = !escribir(R);
    return nuevos.length;
  }
  async function sync() {
    if (corriendo) { otra = true; return; }
    corriendo = true;
    let n = 0; try { do { otra = false; n += await paso(); } while (otra); } catch (e) { /* el registro nunca debe frenar la web */ } finally { corriendo = false; }
    if (n && location.hash === '#registro') A.rerender();
  }

  async function verificar() {
    const R = leer(); let ant = CERO;
    for (const e of R) {
      if (!e.sello) return {ok: null, n: R.length};
      if (e.ant !== ant) return {ok: false, n: e.n};
      if ((await sha(cuerpo(e))) !== e.sello) return {ok: false, n: e.n};
      ant = e.sello;
    }
    return {ok: true, n: R.length};
  }

  const pct = (v) => (v == null ? '—' : Math.round(v * 100) + ' %');
  const fec = (s) => { try { return new Date(s).toLocaleString(((window.ADI18N && window.ADI18N.locale()) || 'es-AR'), {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'}); } catch (e) { return esc(s); } };
  const partido = (id) => { const p = S.byId && S.byId.get(+id); if (!p) return id == null ? 'Partido no identificado (registro anterior)' : 'Partido ' + esc(id); const n = (t) => esc(S.E[t]?.s || S.E[t]?.n || 'Equipo ' + t); return `${n(p.l)} vs ${n(p.v)}`; };
  const resultado = (e) => {
    const p = S.byId && S.byId.get(+e.id);
    if (!p) return '—';
    if (!(p.st === 'FINISHED' && p.gl != null)) return 'Pendiente';
    const g = A.gana ? A.gana(e.sel, p) : undefined;
    return g === undefined ? '—' : g ? 'Acierto' : 'Fallo';
  };

  V.registro = () => {
    const R = leer(), f = S.ui.regCat || '', ver = S.ui.regVer || 50;
    const cuenta = (c) => R.filter((e) => e.cat === c).length;
    const L = R.filter((e) => !f || e.cat === f).slice().reverse();
    const chip = (k, t) => `<button data-regcat="${k}" aria-pressed="${f === k}">${t}</button>`;
    const v = S.ui.regVerif;
    const verTxt = !v ? '' : v.ok === true ? `<p class="sub" role="status">✔ Sello verificado: las ${v.n} entradas están intactas y en orden.</p>`
      : v.ok === false ? `<p class="sub" role="alert">⚠ La entrada n.º ${v.n} no coincide con su sello: fue modificada después de registrarse.</p>`
      : '<p class="sub" role="status">Este navegador no permite calcular el sello SHA-256 (hace falta una conexión segura).</p>';
    return `<h1>Registro único de pronósticos</h1>
  <p class="sub">Todos tus pronósticos en una sola lista, con fecha y hora de registro y un sello SHA-256 encadenado. Junta "Mis pronósticos" y las jugadas a ciegas reveladas, sin borrar ni cambiar esos registros. Es una herramienta de análisis: no es una recomendación de apuesta.</p>
  <div class="grid">
    <div class="card"><h3>Práctica histórica</h3><p style="font-size:28px;margin:4px 0">${cuenta('practica_historica')}</p><p class="sub">Partidos que ya se habían jugado.</p></div>
    <div class="card"><h3>Previo al partido</h3><p style="font-size:28px;margin:4px 0">${cuenta('previo')}</p><p class="sub">Registrados antes del comienzo.</p></div>
    <div class="card"><h3>En vivo</h3><p style="font-size:28px;margin:4px 0">${cuenta('en_vivo')}</p><p class="sub">Registrados con el partido en juego.</p></div>
  </div>
  <div class="fila-btn" style="margin:12px 0"><button class="btn pri" data-regverif="1">Verificar sello</button><button class="btn" data-regexp="1" ${R.length ? '' : 'disabled'}>Descargar copia (JSON)</button><a class="btn" href="#analisis" style="display:inline-flex;text-decoration:none">Volver a Mis análisis</a></div>
  ${verTxt}
  ${lleno ? `<p class="sub" role="alert">El registro llegó a ${MAX} entradas, el máximo que se guarda en este navegador. Descargá una copia; las cuentas de usuario resolverán este límite.</p>` : ''}
  ${errorGuardar ? '<p class="sub" role="alert">El navegador no dejó guardar el registro (espacio lleno o modo privado).</p>' : ''}
  <div class="seg" role="group" aria-label="Categoría" style="margin:8px 0">${chip('', 'Todas (' + R.length + ')')}${chip('practica_historica', 'Práctica')}${chip('previo', 'Previo')}${chip('en_vivo', 'En vivo')}</div>
  ${L.length ? `<div class="scroll"><table class="t stack"><thead><tr><th>N.º</th><th>Registrado</th><th>Partido</th><th>Elección</th><th>Prob. modelo</th><th>Categoría</th><th>Resultado</th><th>Sello</th></tr></thead><tbody>
  ${L.slice(0, ver).map((e) => `<tr><td>${e.n}</td><td>${fec(e.registrado)}${e.registrado && e.creado && e.registrado.slice(0, 16) !== String(e.creado).slice(0, 16) ? `<br><small class="sub">elegido ${fec(e.creado)}</small>` : ''}</td><td>${partido(e.id)}<br><small class="sub">${ORIGEN[e.origen] || ''}</small></td><td><b>${esc(e.sel)}</b></td><td>${pct(e.prob)}</td><td>${CAT[e.cat] || '—'}</td><td>${resultado(e)}</td><td><code title="${esc(e.sello || '')}">${e.sello ? esc(e.sello.slice(0, 10)) + '…' : '—'}</code></td></tr>`).join('')}
  </tbody></table></div>${L.length > ver ? '<div class="fila-btn" style="margin:8px 0"><button class="btn" data-regmas="1">Ver más</button></div>' : ''}`
      : '<p class="sub">Todavía no hay pronósticos registrados. Guardá uno desde la ficha de un partido o revelá una jugada a ciegas.</p>'}
  <details class="om" style="margin:12px 0"><summary>¿Qué garantiza el sello?</summary><div style="font-size:14px">Cada entrada guarda el sello de la anterior y se sella a sí misma con SHA-256. Si alguien cambia una entrada vieja en este navegador, la verificación lo detecta. Como todavía no hay servidor, el sello no prueba la hora ante otras personas: por eso no hay rankings públicos.</div></details>`;
  };

  /* botón de acceso en "Mis análisis" sin tocar su contenido */
  const vA = V.analisis;
  if (typeof vA === 'function') V.analisis = (...a) => vA(...a).replace('<a class="btn" href="#pronosticos">Mis pronósticos</a>', '<a class="btn" href="#pronosticos">Mis pronósticos</a><a class="btn" href="#registro">Registro único</a>');

  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-regcat],[data-regverif],[data-regexp],[data-regmas]');
    if (!b) return;
    const d = b.dataset;
    if (d.regcat !== undefined) { S.ui.regCat = d.regcat; S.ui.regVer = 50; A.rerender(); return; }
    if (d.regmas) { S.ui.regVer = (S.ui.regVer || 50) + 50; A.rerender(); return; }
    if (d.regverif) { await sync(); S.ui.regVerif = await verificar(); A.rerender(); return; }
    if (d.regexp) {
      const blob = new Blob([JSON.stringify({generado: new Date().toISOString(), aviso: 'Registro de AD Analytics guardado en este navegador. Sello SHA-256 encadenado.', registro: leer()}, null, 2)], {type: 'application/json'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'registro-ad-analytics.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  });

  window.ADX = Object.assign(window.ADX, {registro: {sync, verificar, leer}});
})();
