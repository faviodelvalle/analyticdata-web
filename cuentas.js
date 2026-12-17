/* CUENTAS REALES · AnalyticData (camino al 100 %, B2; Plan Maestro v2, sección 8; 2026-12-04)
   Conecta la web con Supabase (plan gratis) sin librerías: registro e ingreso con correo y contraseña, perfil FAN anónimo
   (lo genera el servidor), pronósticos sellados por el servidor (hora y huella SHA-256 encadenada), estrategias del
   Strategy Lab con versiones que no se pisan, logros y métricas que calcula el servidor, y el rol interno para administración.
   Respaldo: si el servidor no responde (por ejemplo, dentro del artifact de claude.ai, que bloquea conexiones externas),
   todo sigue igual que antes en este navegador y #cuenta muestra la demostración original. No borra nada local.
   Usa solo la clave publishable (window.AD_CUENTAS_CONFIG, cuentas-config.js). Se engancha con window.ADX (app.js). */
(function () {
  'use strict';
  const A = window.ADX, CFG = window.AD_CUENTAS_CONFIG;
  if (!A || !A.S || !A.V) return;
  const {S, V, esc} = A;
  const Lg = (es, en) => (S.cfg.lang === 'en' ? en : es);
  const LS = {get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado */ } }, del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* nada */ } }};
  const K_SES = 'ad_sb_sesion', K_ENV = 'ad_sb_enviados', K_EST = 'ad_sb_estrategias';
  const C = {estado: CFG && CFG.url && CFG.clave ? 'probando' : 'sin_config', ses: LS.get(K_SES), perfil: null, priv: null, rol: null, srv: null, logros: null, metricas: null, msg: null, err: null, ocupado: false, vista: null};

  /* ---------- cliente mínimo (Auth + PostgREST) ---------- */
  async function pedir(ruta, {metodo = 'GET', cuerpo, token, extra = {}, ms = 12000} = {}) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(CFG.url + ruta, {method: metodo, signal: ctl.signal, headers: Object.assign({apikey: CFG.clave, 'Content-Type': 'application/json'}, token ? {Authorization: 'Bearer ' + token} : {}, extra), body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)});
      const txt = await r.text(); let d = null; try { d = txt ? JSON.parse(txt) : null; } catch (e) { d = txt; }
      if (!r.ok) { const m = (d && (d.msg || d.message || d.error_description || d.error)) || ('Error ' + r.status); const e = new Error(m); e.status = r.status; e.code = d && (d.code || d.error_code); throw e; }
      return d;
    } finally { clearTimeout(t); }
  }
  const guardarSes = (d) => { C.ses = {access: d.access_token, refresh: d.refresh_token, vence: Date.now() + (d.expires_in || 3600) * 1000, uid: d.user && d.user.id, correo: d.user && d.user.email, desde: (C.ses && C.ses.desde) || new Date().toISOString()}; LS.set(K_SES, C.ses); };
  async function token() {
    if (!C.ses) return null;
    if (Date.now() < C.ses.vence - 60000) return C.ses.access;
    try { guardarSes(await pedir('/auth/v1/token?grant_type=refresh_token', {metodo: 'POST', cuerpo: {refresh_token: C.ses.refresh}})); return C.ses.access; }
    catch (e) { if (e.status >= 400 && e.status < 500) salirLocal(); return null; }
  }
  const rest = async (ruta, op = {}) => pedir('/rest/v1/' + ruta, Object.assign({}, op, {token: await token()}));

  /* ---------- CAPTCHA (Cloudflare Turnstile, pedido de FAVIO 9-dic: frenar robots que crean cuentas o prueban contraseñas) ----------
     Solo se activa si cuentas-config.js tiene la "site key" (turnstile). Casi siempre es invisible: Cloudflare muestra una
     casilla solo cuando duda. Supabase comprueba el resultado con la clave secreta, que nunca está en la web. */
  let tsCarga = null;
  const cargarTS = () => tsCarga || (tsCarga = new Promise((ok, mal) => {
    const sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true;
    sc.onload = ok; sc.onerror = () => { tsCarga = null; mal(new Error(Lg('No se pudo cargar la verificación anti-robots. Revisá la conexión y probá de nuevo.', 'Could not load the anti-bot check. Check your connection and try again.'))); };
    document.head.appendChild(sc);
  }));
  async function captcha() {
    if (!CFG.turnstile) return null;
    await cargarTS();
    return new Promise((ok, mal) => {
      let caja = document.getElementById('ad-captcha');
      if (!caja) { caja = document.createElement('div'); caja.id = 'ad-captcha'; caja.style.cssText = 'position:fixed;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999'; document.body.appendChild(caja); }
      let id = null;
      const fin = (f, v) => { clearTimeout(t); try { if (id != null) window.turnstile.remove(id); } catch (e) { /* ya no está */ } f(v); };
      const t = setTimeout(() => fin(mal, new Error(Lg('La verificación anti-robots tardó demasiado. Probá de nuevo.', 'The anti-bot check took too long. Try again.'))), 60000);
      id = window.turnstile.render(caja, {sitekey: CFG.turnstile, appearance: 'interaction-only', language: S.cfg.lang === 'en' ? 'en' : 'es',
        callback: (tok) => fin(ok, tok),
        'error-callback': () => fin(mal, new Error(Lg('No pudimos verificar que sos una persona. Probá de nuevo.', 'We could not verify you are human. Try again.')))});
    });
  }
  const conCaptcha = async (cuerpo) => { const tok = await captcha(); return tok ? Object.assign({}, cuerpo, {gotrue_meta_security: {captcha_token: tok}}) : cuerpo; };

  /* ---------- traducción de errores a lenguaje simple ---------- */
  function traducir(e) {
    const m = String(e && e.message || e), c = e && e.code;
    if (/invalid login|invalid_credentials/i.test(m) || c === 'invalid_credentials') return Lg('Correo o contraseña incorrectos.', 'Wrong email or password.');
    if (/not confirmed/i.test(m) || c === 'email_not_confirmed') return Lg('Falta confirmar el correo: abrí el enlace que te mandamos y después ingresá.', 'Please confirm your email first, using the link we sent you.');
    if (/already registered|user_already_exists/i.test(m)) return Lg('Ese correo ya tiene cuenta. Probá ingresar o recuperar la contraseña.', 'That email already has an account. Try logging in or resetting your password.');
    if (/password.*(6|characters|weak)/i.test(m) || c === 'weak_password') return Lg('La contraseña es muy corta o débil: usá al menos 8 caracteres.', 'Password too short or weak: use at least 8 characters.');
    if (/rate limit|too many|over_email_send_rate_limit/i.test(m)) return Lg('Se mandaron demasiados correos seguidos. Esperá unos minutos y probá de nuevo.', 'Too many emails sent. Wait a few minutes and try again.');
    if (/not authorized|email address.*invalid|email_address_invalid/i.test(m)) return Lg('El servidor de prueba todavía no puede mandar correos a esa dirección.', 'The test server cannot email that address yet.');
    if (/ya empezó/i.test(m)) return Lg('El partido ya empezó: el pronóstico previo está cerrado.', 'The match has started: pre-match forecasts are closed.');
    if (e && e.name === 'AbortError' || /fetch|network/i.test(m)) return Lg('No hay conexión con el servidor de cuentas.', 'No connection to the account server.');
    return Lg('No se pudo completar: ', 'Could not complete: ') + m;
  }

  /* ---------- estado de la sesión ---------- */
  async function probar() {
    if (C.estado === 'sin_config') return;
    try { await pedir('/auth/v1/settings', {ms: 7000}); C.estado = 'listo'; }
    catch (e) { C.estado = 'sin_servidor'; }
    if (C.estado === 'listo' && C.ses) await cargarCuenta();
    if (/^#(cuenta|panel|perfil|logros|portada)/.test(location.hash || '#portada')) A.rerender();
  }
  async function cargarCuenta() {
    try {
      const uid = C.ses.uid;
      const [p, pr, r] = await Promise.all([rest('perfil_fan?select=fan_id,nivel,alta,pais_visible,especialidades'), rest('identidad_privada?select=edad_verificada,estado&id_privado=eq.' + uid), rest('rol_usuario?select=rol&user_id=eq.' + uid)]);
      C.perfil = p && p[0] || null; C.priv = pr && pr[0] || null; C.rol = r && r[0] ? r[0].rol : null;
      if (C.perfil) {
        if (!S.cfg.fanIdLocal && S.cfg.fanId && S.cfg.fanId !== C.perfil.fan_id) S.cfg.fanIdLocal = S.cfg.fanId;
        S.cfg.fanId = C.perfil.fan_id; S.cfg.sesion = {alias: C.perfil.fan_id, real: true, desde: C.ses.desde};
      }
      if (C.priv && !C.priv.edad_verificada && S.cfg.mayor18) { await rest('identidad_privada?id_privado=eq.' + uid, {metodo: 'PATCH', cuerpo: {edad_verificada: true}}); C.priv.edad_verificada = true; }
      subir();
    } catch (e) { C.err = traducir(e); }
  }
  async function cargarServidor() {
    if (!C.ses || !C.perfil) return;
    try {
      const f = encodeURIComponent(C.perfil.fan_id);
      const [pr, re, me, es] = await Promise.all([
        rest('pronostico?select=id,id_partido,categoria,mercado,seleccion,creado_srv,huella_sha256,estado_eval&order=id.desc&limit=30'),
        rest('reconocimiento?select=tipo,division,fecha,codigo_verificacion,publico&fan_id=eq.' + f + '&order=fecha.desc'),
        rest('metricas_fan?select=periodo,categoria,n,aciertos,brier,ventaja_vs_modelo&order=periodo'),
        rest('estrategia?select=id,nombre,creada&order=id.desc&limit=20')]);
      C.srv = {pr: pr || [], es: es || []}; C.logros = re || []; C.metricas = me || [];
    } catch (e) { C.err = traducir(e); }
  }
  function salirLocal() {
    C.ses = null; C.perfil = C.priv = C.rol = C.srv = C.logros = C.metricas = null; LS.del(K_SES);
    if (S.cfg.sesion && S.cfg.sesion.real) delete S.cfg.sesion;
    if (S.cfg.fanIdLocal) { S.cfg.fanId = S.cfg.fanIdLocal; delete S.cfg.fanIdLocal; }
  }

  /* ---------- envío de pronósticos y estrategias (solo con cuenta; nunca borra lo local) ---------- */
  const MERC = (s) => (['1', 'X', '2'].includes(s) ? '1X2' : ['1X', 'X2', '12'].includes(s) ? 'doble_oportunidad' : /^[OU]25$/.test(s) ? 'goles_2_5' : /^BT[SN]$/.test(s) ? 'ambos_marcan' : 'otro');
  const r4 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 10000) / 10000);
  function fila(e) {
    const p = S.byId && S.byId.get(+e.id); if (!p || !p.f) return null;
    const ahora = new Date(), ini = new Date(p.f);
    const cat = e.origen === 'hist' ? 'practica_historica' : ahora < ini ? 'previo' : (p.st === 'IN_PLAY' || p.st === 'PAUSED') ? 'en_vivo' : 'practica_historica';
    const pb = {}; if (A.prob) for (const k of ['1', 'X', '2']) pb[k] = r4(A.prob(p, k));
    pb.eleccion = r4(e.prob);
    return {id_partido: +e.id, categoria: cat, mercado: MERC(e.sel), seleccion: String(e.sel), probabilidades: pb, inicio_partido: ini.toISOString()};
  }
  let subiendo = false;
  async function subir(todo) {
    if (subiendo || C.estado !== 'listo' || !C.ses || !C.perfil || !A.registro) return 0;
    subiendo = true; let n = 0;
    try {
      const env = new Set(LS.get(K_ENV + ':' + C.ses.uid) || []);
      const R = A.registro.leer().filter((e) => !env.has(e.origen + '|' + e.ref) && (todo || e.registrado >= C.ses.desde));
      for (const e of R) {
        const f = fila(e);
        if (f) { try { await rest('pronostico', {metodo: 'POST', cuerpo: f, extra: {Prefer: 'return=minimal'}}); n++; } catch (er) { if (er.status >= 500 || er.name === 'AbortError') throw er; C.err = traducir(er); } }
        env.add(e.origen + '|' + e.ref); LS.set(K_ENV + ':' + C.ses.uid, [...env]);
      }
      n += await subirEstrategias();
    } catch (e) { C.err = traducir(e); } finally { subiendo = false; }
    if (n) { C.msg = n === 1 ? Lg('Se guardó 1 registro nuevo en el servidor.', '1 new record saved on the server.') : Lg(`Se guardaron ${n} registros nuevos en el servidor.`, `${n} new records saved on the server.`); C.srv = null; if (location.hash.startsWith('#cuenta')) A.rerender(); }
    return n;
  }
  async function subirEstrategias() {
    const G = S.cfg.estrategias || [], mapa = LS.get(K_EST + ':' + C.ses.uid) || {}; let n = 0;
    for (const g of G) {
      const k = g.nom + '@' + g.creado; if (mapa[k]) continue;
      const e = await rest('estrategia', {metodo: 'POST', cuerpo: {nombre: String(g.nom || 'Estrategia').slice(0, 120)}, extra: {Prefer: 'return=representation'}});
      const id = e && e[0] && e[0].id; if (!id) continue;
      await rest('estrategia_version', {metodo: 'POST', cuerpo: {estrategia_id: id, version: 1, reglas: {liga: g.c || 'todas', mercado: g.mk, prob_min: g.min, prob_max: g.max}, periodo_backtest: 'antes del 01/07/2025', periodo_fuera_muestra: 'desde el 01/07/2025'}, extra: {Prefer: 'return=minimal'}});
      mapa[k] = id; LS.set(K_EST + ':' + C.ses.uid, mapa); n++;
    }
    return n;
  }
  if (A.registro && A.registro.sync) { const s0 = A.registro.sync; A.registro.sync = async (...a) => { const r = await s0(...a); subir(); return r; }; }

  /* ---------- enlaces que vuelven del correo (confirmación y nueva contraseña) ---------- */
  (function volverDelCorreo() {
    const h = location.hash || ''; if (!/access_token=|error_description=/.test(h)) return;
    const q = new URLSearchParams(h.slice(1));
    if (q.get('access_token')) { guardarSes({access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), expires_in: +q.get('expires_in') || 3600, user: null}); C.vista = q.get('type') === 'recovery' ? 'nueva' : null; C.msg = q.get('type') === 'recovery' ? null : Lg('Correo confirmado. Ya ingresaste.', 'Email confirmed. You are logged in.'); }
    else C.err = Lg('El enlace del correo venció o ya se usó. Pedí uno nuevo.', 'The email link expired or was already used. Request a new one.');
    try { history.replaceState(null, '', location.pathname + location.search + '#cuenta'); } catch (e) { location.hash = 'cuenta'; }
  })();
  async function completarUid() { if (C.ses && !C.ses.uid) { try { const u = await pedir('/auth/v1/user', {token: await token()}); C.ses.uid = u.id; C.ses.correo = u.email; LS.set(K_SES, C.ses); } catch (e) { salirLocal(); } } }

  /* ---------- acciones ---------- */
  const val = (id) => (document.getElementById(id) || {}).value || '';
  async function accion(tipo) {
    const correo = val('cu-correo').trim().toLowerCase(), clave = val('cu-clave'), mayor = !!document.getElementById('cu-18')?.checked, pais = val('cu-pais'), espT = val('cu-esp');
    C.msg = C.err = null; C.ocupado = true; A.rerender();
    try {
      if (tipo === 'registro' || tipo === 'ingreso' || tipo === 'recuperar') if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error(Lg('Escribí un correo válido.', 'Enter a valid email.'));
      if (tipo === 'registro') {
        if (!mayor) throw new Error(Lg('Para crear una cuenta tenés que tener 18 años o más.', 'You must be 18 or older to sign up.'));
        if (clave.length < 8) throw new Error(Lg('La contraseña tiene que tener al menos 8 caracteres.', 'Password must be at least 8 characters.'));
        S.cfg.mayor18 = true;
        const d = await pedir('/auth/v1/signup', {metodo: 'POST', cuerpo: await conCaptcha({email: correo, password: clave})});
        if (d && d.access_token) { guardarSes(d); await cargarCuenta(); C.msg = Lg('Cuenta creada. Ya ingresaste.', 'Account created. You are logged in.'); }
        else { C.vista = 'ingreso'; C.msg = Lg('Te mandamos un correo para confirmar la cuenta. Abrí el enlace y después ingresá acá con tu correo y contraseña.', 'We sent you an email to confirm your account. Open the link, then log in here.'); }
      } else if (tipo === 'ingreso') {
        guardarSes(await pedir('/auth/v1/token?grant_type=password', {metodo: 'POST', cuerpo: await conCaptcha({email: correo, password: clave})}));
        await cargarCuenta(); if (!C.perfil) C.err = Lg('Ingresaste, pero la cuenta todavía no tiene FAN #. Avisale al equipo.', 'Logged in, but the account has no FAN # yet.');
      } else if (tipo === 'recuperar') {
        await pedir('/auth/v1/recover', {metodo: 'POST', cuerpo: await conCaptcha({email: correo})});
        C.msg = Lg('Si el correo tiene cuenta, te llega un enlace para elegir una contraseña nueva.', 'If the email has an account, you will get a link to choose a new password.');
      } else if (tipo === 'nueva') {
        if (clave.length < 8) throw new Error(Lg('La contraseña tiene que tener al menos 8 caracteres.', 'Password must be at least 8 characters.'));
        await completarUid(); await pedir('/auth/v1/user', {metodo: 'PUT', token: await token(), cuerpo: {password: clave}});
        C.vista = null; await cargarCuenta(); C.msg = Lg('Contraseña cambiada.', 'Password changed.');
      } else if (tipo === 'perfil') {
        const esp = espT.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 6).map((x) => x.slice(0, 30));
        await rest('perfil_fan?fan_id=eq.' + encodeURIComponent(C.perfil.fan_id), {metodo: 'PATCH', cuerpo: {pais_visible: pais.trim().slice(0, 40) || null, especialidades: esp}});
        await cargarCuenta(); C.msg = Lg('Perfil público actualizado.', 'Public profile updated.');
      } else if (tipo === 'importar') {
        const n = await subir(true); C.msg = n ? Lg(`Listo: ${n} registros subidos con la hora del servidor de hoy.`, `Done: ${n} records uploaded with today's server time.`) : Lg('No había registros nuevos para subir.', 'No new records to upload.');
      } else if (tipo === 'salir') {
        try { await pedir('/auth/v1/logout', {metodo: 'POST', token: C.ses && C.ses.access}); } catch (e) { /* igual se cierra acá */ }
        salirLocal(); C.msg = Lg('Cerraste la sesión. Tus datos locales siguen en este navegador.', 'Logged out. Your local data stays in this browser.');
      }
    } catch (e) { C.err = e.status || e.name === 'AbortError' || /fetch/i.test(e.message) ? traducir(e) : e.message; }
    C.ocupado = false; C.srv = null; A.rerender();
  }

  /* ---------- vistas ---------- */
  const fec = (s) => { try { return new Date(s).toLocaleString((window.ADI18N && window.ADI18N.locale()) || 'es-AR', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'}); } catch (e) { return esc(s); } };
  const avisos = () => `${C.msg ? `<p class="alerta ok" role="status">${esc(C.msg)}</p>` : ''}${C.err ? `<p class="alerta err" role="alert">${esc(C.err)}</p>` : ''}`;
  const migas = (t) => `<nav class="migas"><a href="#portada">AnalyticData</a><span>›</span><span>${t}</span></nav>`;
  const CATN = {practica_historica: Lg('Práctica', 'Practice'), previo: Lg('Previo', 'Pre-match'), en_vivo: Lg('En vivo', 'Live')};
  const ESTN = {pendiente: Lg('Pendiente', 'Pending'), evaluado: Lg('Evaluado', 'Evaluated'), anulado: Lg('Anulado', 'Void')};
  const partido = (id) => { const p = S.byId && S.byId.get(+id); if (!p) return Lg('Partido ', 'Match ') + esc(id); const n = (t) => esc(S.E[t]?.s || S.E[t]?.n || t); return `${n(p.l)} vs ${n(p.v)}`; };

  function formulario(modo) {
    const reg = modo === 'registro', rec = modo === 'recuperar', nueva = modo === 'nueva', dis = C.ocupado ? 'disabled' : '';
    const titulo = reg ? Lg('Crear cuenta', 'Sign up') : rec ? Lg('Recuperar contraseña', 'Reset password') : nueva ? Lg('Elegí una contraseña nueva', 'Choose a new password') : Lg('Iniciar sesión', 'Log in');
    return `${migas(titulo)}<section class="pan pcuenta cu"><h1>${titulo}</h1>${avisos()}
    <form data-cuform="${reg ? 'registro' : rec ? 'recuperar' : nueva ? 'nueva' : 'ingreso'}" novalidate>
    ${nueva ? '' : `<label for="cu-correo">${Lg('Correo electrónico', 'Email')}</label><input type="email" id="cu-correo" autocomplete="email" inputmode="email" required>`}
    ${rec ? '' : `<label for="cu-clave">${nueva ? Lg('Contraseña nueva (8 caracteres o más)', 'New password (8+ characters)') : Lg('Contraseña', 'Password')}${reg ? Lg(' (8 caracteres o más)', ' (8+ characters)') : ''}</label><input type="password" id="cu-clave" autocomplete="${reg || nueva ? 'new-password' : 'current-password'}" required minlength="${reg || nueva ? 8 : 1}">`}
    ${reg ? `<label class="chk18"><input type="checkbox" id="cu-18" ${S.cfg.mayor18 ? 'checked' : ''}> ${Lg('Confirmo que tengo 18 años o más', 'I confirm I am 18 or older')}</label>` : ''}
    <button class="btn pri" type="submit" ${dis}>${C.ocupado ? Lg('Un momento…', 'One moment…') : reg ? Lg('Crear cuenta', 'Sign up') : rec ? Lg('Mandarme el enlace', 'Send me the link') : nueva ? Lg('Guardar contraseña', 'Save password') : Lg('Ingresar', 'Log in')}</button></form>
    <div class="fila-btn cu-alt">${reg ? `<a href="#cuenta">${Lg('Ya tengo cuenta', 'I already have an account')}</a>` : `<a href="#cuenta-registro">${Lg('Crear una cuenta nueva', 'Create a new account')}</a>`}${rec || nueva ? '' : `<button class="lnk" data-cuvista="recuperar" type="button">${Lg('Me olvidé la contraseña', 'Forgot password')}</button>`}</div>
    <p class="nota">${Lg('Una sola cuenta para AD Analytics, AD Tactical y AD Creator Studio. Tu correo queda privado: en la web solo se ve tu FAN #, que genera el servidor al azar. Solo mayores de 18. No es una casa de apuestas.', 'One account for all three products. Your email stays private: only your random FAN # is shown. 18+ only. Not a betting site.')}</p></section>`;
  }

  function vistaCuenta() {
    if (!C.srv) { C.srv = {pr: [], es: [], cargando: true}; cargarServidor().then(() => { if (location.hash.startsWith('#cuenta')) A.rerender(); }); }
    const P = C.perfil || {}, envS = new Set(LS.get(K_ENV + ':' + C.ses.uid) || []), pend = A.registro ? A.registro.leer().filter((e) => !envS.has(e.origen + '|' + e.ref)).length : 0;
    const pr = C.srv.pr || [], dis = C.ocupado ? 'disabled' : '';
    return `<div class="cu-cuenta">${migas(Lg('Mi cuenta', 'My account'))}<h1>${esc(P.fan_id || '…')}</h1>
    <p class="sub">${Lg('Cuenta real · tu identificador público. Nivel', 'Real account · your public ID. Level')}: <b>${esc(P.nivel || '—')}</b> · ${Lg('alta', 'joined')} ${P.alta ? fec(P.alta) : '—'}${C.rol ? ` · ${Lg('rol interno', 'internal role')}: <b>${esc(C.rol)}</b>` : ''}</p>${avisos()}
    <div class="sg2"><section class="pan"><h2>${Lg('Perfil público', 'Public profile')}</h2><p class="sub">${Lg('Esto es lo único que pueden ver otras personas. Nunca tu correo.', 'This is all other people can see. Never your email.')}</p>
      <form data-cuform="perfil"><label for="cu-pais">${Lg('País visible (opcional)', 'Visible country (optional)')}</label><input type="text" id="cu-pais" maxlength="40" value="${esc(P.pais_visible || '')}">
      <label for="cu-esp">${Lg('Especialidades, separadas por coma (opcional)', 'Specialties, comma separated (optional)')}</label><input type="text" id="cu-esp" maxlength="200" value="${esc((P.especialidades || []).join(', '))}" placeholder="${Lg('Ej.: Liga Profesional, selecciones', 'E.g. Premier League, national teams')}">
      <button class="btn pri" type="submit" ${dis}>${Lg('Guardar perfil', 'Save profile')}</button></form></section>
    <section class="pan"><h2>${Lg('Privado (solo vos)', 'Private (only you)')}</h2><p>${Lg('Correo', 'Email')}: <b>${esc(C.ses.correo || '—')}</b></p><p>${Lg('Mayor de 18 confirmado', '18+ confirmed')}: <b>${C.priv && C.priv.edad_verificada ? Lg('sí', 'yes') : Lg('no', 'no')}</b></p>
      <div class="fila-btn"><button class="btn" data-cuvista="nueva" type="button">${Lg('Cambiar contraseña', 'Change password')}</button><button class="btn" data-cuacc="salir" type="button" ${dis}>${Lg('Cerrar sesión', 'Log out')}</button></div></section></div>
    <section class="pan"><h2>${Lg('Pronósticos sellados por el servidor', 'Server-sealed forecasts')}</h2>
      <p class="sub">${Lg('Desde que ingresás, cada pronóstico nuevo se guarda también en el servidor: la hora la pone el servidor y no se puede cambiar después. Los pronósticos previos se cierran solos al empezar el partido.', 'From login on, each new forecast is also saved on the server with server time; it cannot be changed later. Pre-match forecasts close at kick-off.')}</p>
      ${pend ? `<p class="alerta info">${Lg(`Tenés ${pend} registros anteriores solo en este navegador. Si los subís, quedan con la hora de hoy (la del servidor), no con la original.`, `You have ${pend} earlier records only in this browser. If uploaded, they get today's server time, not the original.`)} <button class="btn" data-cuacc="importar" type="button" ${dis}>${Lg('Subir mis registros anteriores', 'Upload earlier records')}</button></p>` : ''}
      ${C.srv.cargando ? `<p class="sub">${Lg('Cargando…', 'Loading…')}</p>` : pr.length ? `<div class="scroll"><table class="t stack"><thead><tr><th>N.º</th><th>${Lg('Hora del servidor', 'Server time')}</th><th>${Lg('Partido', 'Match')}</th><th>${Lg('Elección', 'Pick')}</th><th>${Lg('Categoría', 'Category')}</th><th>${Lg('Estado', 'Status')}</th><th>${Lg('Huella', 'Hash')}</th></tr></thead><tbody>${pr.map((x) => `<tr><td>${x.id}</td><td>${fec(x.creado_srv)}</td><td>${partido(x.id_partido)}</td><td><b>${esc(x.seleccion)}</b></td><td>${CATN[x.categoria] || esc(x.categoria)}</td><td>${ESTN[x.estado_eval] || esc(x.estado_eval)}</td><td><code title="${esc(x.huella_sha256 || '')}">${esc((x.huella_sha256 || '').slice(0, 10))}…</code></td></tr>`).join('')}</tbody></table></div>` : `<p class="sub">${Lg('Todavía no hay pronósticos en el servidor. Registrá uno desde "Mis pronósticos" o la ficha de un partido.', 'No forecasts on the server yet.')}</p>`}
      <div class="fila-btn"><a class="btn" href="#pronosticos">${Lg('Mis pronósticos', 'My forecasts')}</a><a class="btn" href="#registro">${Lg('Registro único', 'Unified log')}</a></div></section>
    <div class="sg2"><section class="pan"><h2>Strategy Lab</h2><p class="sub">${Lg('Las estrategias que guardás se suben como versión 1 y nunca se sobrescriben.', 'Saved strategies are uploaded as version 1 and never overwritten.')}</p>${(C.srv.es || []).length ? `<ul class="res">${C.srv.es.map((e) => `<li><span>${esc(e.nombre)}</span><small class="sub">${fec(e.creada)}</small></li>`).join('')}</ul>` : `<p class="sub">${Lg('Ninguna todavía.', 'None yet.')}</p>`}<a class="btn" href="#estrategias">${Lg('Abrir Strategy Lab', 'Open Strategy Lab')}</a></section>
    <section class="pan"><h2>${Lg('Logros y métricas oficiales', 'Official achievements and metrics')}</h2>${(C.logros || []).length ? `<ul class="res">${C.logros.map((l) => `<li><span>${esc(l.tipo)}</span><small class="sub">${fec(l.fecha)} · ${Lg('código', 'code')} ${esc(l.codigo_verificacion)}</small></li>`).join('')}</ul>` : `<p class="sub">${Lg('Los calcula el servidor cuando tus pronósticos se evalúan. Todavía no hay ninguno.', 'Calculated by the server once forecasts are evaluated. None yet.')}</p>`}
      ${(C.metricas || []).length ? `<p class="sub">${C.metricas.map((m) => `${esc(m.periodo)} d · ${esc(m.categoria)}: ${m.aciertos}/${m.n}`).join(' · ')}</p>` : ''}<a class="btn" href="#logros">${Lg('Mis logros (práctica local)', 'My achievements (local practice)')}</a></section></div></div>`;
  }

  const vC = V.cuenta;
  V.cuenta = (arg) => {
    if (C.estado === 'listo') {
      if (C.vista === 'nueva' && C.ses) return formulario('nueva');
      if (C.ses && C.perfil) return vistaCuenta();
      if (C.ses && !C.perfil) { completarUid().then(cargarCuenta).then(() => A.rerender()); return `${migas(Lg('Cuenta', 'Account'))}<p class="sub">${Lg('Cargando tu cuenta…', 'Loading your account…')}</p>${avisos()}`; }
      return formulario(C.vista === 'recuperar' ? 'recuperar' : arg === 'registro' ? 'registro' : 'ingreso');
    }
    const base = typeof vC === 'function' ? vC(arg) : '';
    const nota = C.estado === 'probando' ? Lg('Conectando con el servidor de cuentas…', 'Connecting to the account server…')
      : Lg('Las cuentas reales ya existen, pero esta copia de la web no puede conectarse al servidor (por ejemplo, la vista privada de claude.ai bloquea conexiones externas). Funcionan en la versión pública de la web. Acá sigue la demostración, con tus datos en este navegador.', 'Real accounts exist, but this copy cannot reach the server. They work on the public website. The demo below keeps your data in this browser.');
    return `<p class="alerta info" role="status">${nota}</p>${base}`;
  };

  /* panel y portada: con cuenta real, el botón "salir" también cierra la sesión del servidor */
  document.addEventListener('click', (ev) => {
    const s = ev.target.closest('[data-salir]');
    if (s && C.ses) { ev.stopImmediatePropagation(); ev.preventDefault(); accion('salir').then(() => { location.hash = 'portada'; }); return; }
    const b = ev.target.closest('[data-cuacc],[data-cuvista]'); if (!b) return;
    if (b.dataset.cuvista) { C.vista = b.dataset.cuvista; C.msg = C.err = null; A.rerender(); return; }
    accion(b.dataset.cuacc);
  }, true);
  document.addEventListener('submit', (ev) => { const f = ev.target.closest('[data-cuform]'); if (!f) return; ev.preventDefault(); accion(f.dataset.cuform); });
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#cuenta')) { C.msg = C.err = null; if (C.vista !== 'nueva') C.vista = null; } });

  /* contador anónimo de uso (sin datos personales: solo la ruta y el día) */
  const vistos = new Set(); const d0 = A.despues;
  A.despues = (v) => { if (typeof d0 === 'function') d0(v); if (C.estado === 'listo' && v && !vistos.has(v)) { vistos.add(v); pedir('/rest/v1/rpc/contar_uso', {metodo: 'POST', cuerpo: {p_ruta: String(v), p_comp: ''}}).catch(() => {}); } };

  const st = document.createElement('style');
  st.textContent = '#app .cu form{display:grid;gap:6px;max-width:440px}#app .pan form{display:grid;gap:6px}#app .cu input[type=email],#app .cu input[type=password],#app .pan form input[type=text]{display:block;width:100%;min-height:44px;font:16px Inter,system-ui,sans-serif;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--card2);color:var(--ink);box-sizing:border-box;margin-bottom:6px}#app .cu .btn[type=submit],#app .pan form .btn{justify-self:start;min-height:44px}#app .cu-alt{margin:12px 0;align-items:center}#app .cu-cuenta>.pan,#app .cu-cuenta>.sg2{margin:12px 0}#app .lnk{background:none;border:0;color:var(--acc,#00E5FF);text-decoration:underline;font:inherit;min-height:44px;cursor:pointer;padding:0 4px}';
  document.head.appendChild(st);

  window.ADX = Object.assign(window.ADX, {cuenta: {estado: () => C.estado, sesion: () => (C.ses ? {fan_id: C.perfil && C.perfil.fan_id, rol: C.rol, correo: C.ses.correo || ''} : null), rest, token, subir}});
  probar();
})();
