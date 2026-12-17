/* CUENTAS v2 · AnalyticData (pedido de FAVIO, 7-dic-2026: "creación de usuario para usuario y para administrador,
   con gráficos, imágenes, todo bien centrado, sin errores, para celular, tablet y computadora")
   Capa visual y funcional encima de cuentas.js (servidor Supabase) y del modo demostración de app.js. No borra nada:
     #cuenta            acceso centrado de usuario, ilustración propia (8-dic: sin pestaña de administrador al público)
     #cuenta-registro   crear cuenta de usuario
     #admin-reclamar    página sin enlaces para reclamar la administración inicial (el servidor la permite solo si no hay admin)
     #cuenta (con sesión) Mi cuenta: avatar propio, indicadores, 5 gráficos y los datos del servidor de siempre
     #admin-usuarios    consola de usuarios: altas, actividad, roles, uso por sección, tabla con cambio de rol y auditoría
   Reglas: datos reales cuando existen; si no hay datos, "—" y un botón "Ver ejemplo" que se rotula EJEMPLO en el gráfico.
   El correo nunca se muestra a otros ni al administrador (solo FAN #). Paleta de gráficos validada (CVD) sobre #111A2E.
   SQL del servidor: docs/supabase/004_admin_usuarios.sql (lo ejecuta FAVIO una vez). */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const Lg = (es, en) => (S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const pc = (x, d = 0) => (x == null || !isFinite(x) ? '—' : nf(100 * x, d) + '%');
  const PAL = ['#19ABC4', '#D97E33', '#8F7BEA', '#36A86E'];      /* categórica validada (dark, #111A2E) */
  const EST = {ok: '#22C55E', err: '#F05252', pend: '#6B7A99'};    /* estados: siempre con texto al lado */
  const U = S.ui;
  const CU = () => A.cuenta || null;
  const real = () => !!(CU() && CU().estado() === 'listo');
  const sesReal = () => (real() && CU().sesion()) || null;
  const sesDemo = () => (S.cfg.sesion && !S.cfg.sesion.real ? S.cfg.sesion : null);
  const LSg = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const fecC = (s) => { try { return new Date(s).toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit', year: 'numeric'}); } catch (e) { return '—'; } };
  const DIA = 864e5;

  /* =================== ilustraciones propias (SVG, sin marcas de terceros) =================== */
  function ilusAcceso() {
    return `<svg class="cv2-ilus" viewBox="0 0 420 300" role="img" aria-label="${Lg('Ilustración: cancha vista desde arriba con pases y probabilidades', 'Illustration: pitch from above with passes and probabilities')}">
  <defs><linearGradient id="cv2g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0E2A3A"/><stop offset="1" stop-color="#0B1426"/></linearGradient>
  <linearGradient id="cv2g2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#00E5FF"/><stop offset="1" stop-color="#2E9BFF"/></linearGradient></defs>
  <rect x="10" y="10" width="400" height="280" rx="22" fill="url(#cv2g1)" stroke="#22304D"/>
  <g fill="none" stroke="#2A4660" stroke-width="1.5"><rect x="40" y="40" width="340" height="220" rx="4"/><line x1="210" y1="40" x2="210" y2="260"/><circle cx="210" cy="150" r="34"/>
  <rect x="40" y="95" width="52" height="110"/><rect x="328" y="95" width="52" height="110"/><rect x="40" y="125" width="18" height="50"/><rect x="362" y="125" width="18" height="50"/></g>
  <g class="cv2-pases" fill="none" stroke="url(#cv2g2)" stroke-width="2.5" stroke-linecap="round"><path d="M92 210 C140 190 160 120 205 112"/><path d="M205 112 C250 104 270 170 300 176"/><path d="M300 176 C330 180 340 150 352 146"/></g>
  <g><circle cx="92" cy="210" r="8" fill="#19ABC4"/><circle cx="205" cy="112" r="8" fill="#19ABC4"/><circle cx="300" cy="176" r="8" fill="#19ABC4"/><circle cx="352" cy="146" r="8" fill="#19ABC4" class="cv2-pulso"/>
  <circle cx="150" cy="70" r="7" fill="#D97E33"/><circle cx="262" cy="230" r="7" fill="#D97E33"/><circle cx="330" cy="88" r="7" fill="#D97E33"/></g>
  <g class="cv2-flota"><rect x="232" y="22" width="150" height="46" rx="10" fill="#111A2E" stroke="#2A3A5A"/><text x="246" y="41" fill="#8796B5" font-size="11" font-family="Inter,sans-serif">${Lg('Probabilidad local', 'Home win')}</text>
  <rect x="246" y="49" width="120" height="7" rx="3.5" fill="#22304D"/><rect x="246" y="49" width="74" height="7" rx="3.5" fill="#00E5FF"/><text x="372" y="41" text-anchor="end" fill="#EEF3FF" font-size="13" font-weight="700" font-family="Manrope,sans-serif">62%</text></g>
  <g class="cv2-flota2"><rect x="28" y="232" width="128" height="50" rx="10" fill="#111A2E" stroke="#2A3A5A"/><polyline points="40,270 60,262 78,266 98,252 118,256 142,242" fill="none" stroke="#36A86E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><text x="40" y="250" fill="#8796B5" font-size="10.5" font-family="Inter,sans-serif">${Lg('Tu precisión', 'Your accuracy')}</text></g>
</svg>`;
  }
  function ilusAdmin() {
    return `<svg class="cv2-ilus" viewBox="0 0 420 300" role="img" aria-label="${Lg('Ilustración: escudo de seguridad conectado a paneles de datos', 'Illustration: security shield connected to data panels')}">
  <defs><linearGradient id="cv2g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16324A"/><stop offset="1" stop-color="#0B1426"/></linearGradient>
  <linearGradient id="cv2g4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00E5FF"/><stop offset="1" stop-color="#8F7BEA"/></linearGradient></defs>
  <rect x="10" y="10" width="400" height="280" rx="22" fill="url(#cv2g3)" stroke="#22304D"/>
  <g stroke="#2A4660" stroke-width="1.5" fill="none" class="cv2-pases"><path d="M210 150 L96 78"/><path d="M210 150 L324 78"/><path d="M210 150 L96 224"/><path d="M210 150 L324 224"/></g>
  <g fill="#111A2E" stroke="#2A3A5A"><rect x="40" y="50" width="112" height="56" rx="10"/><rect x="268" y="50" width="112" height="56" rx="10"/><rect x="40" y="196" width="112" height="56" rx="10"/><rect x="268" y="196" width="112" height="56" rx="10"/></g>
  <g><rect x="54" y="80" width="10" height="16" rx="2" fill="#19ABC4"/><rect x="68" y="72" width="10" height="24" rx="2" fill="#19ABC4"/><rect x="82" y="66" width="10" height="30" rx="2" fill="#19ABC4"/><rect x="96" y="76" width="10" height="20" rx="2" fill="#19ABC4"/><rect x="110" y="62" width="10" height="34" rx="2" fill="#19ABC4"/>
  <circle cx="300" cy="78" r="16" fill="none" stroke="#22304D" stroke-width="7"/><circle cx="300" cy="78" r="16" fill="none" stroke="#8F7BEA" stroke-width="7" stroke-dasharray="70 101" transform="rotate(-90 300 78)"/><rect x="326" y="66" width="42" height="6" rx="3" fill="#22304D"/><rect x="326" y="80" width="30" height="6" rx="3" fill="#22304D"/>
  <polyline points="54,238 72,228 90,232 108,214 126,220 140,208" fill="none" stroke="#D97E33" stroke-width="2.5" stroke-linecap="round"/>
  <rect x="282" y="210" width="84" height="7" rx="3.5" fill="#22304D"/><rect x="282" y="224" width="84" height="7" rx="3.5" fill="#22304D"/><rect x="282" y="238" width="84" height="7" rx="3.5" fill="#22304D"/><rect x="282" y="210" width="60" height="7" rx="3.5" fill="#36A86E"/><rect x="282" y="224" width="40" height="7" rx="3.5" fill="#36A86E"/><rect x="282" y="238" width="22" height="7" rx="3.5" fill="#36A86E"/></g>
  <g class="cv2-pulso2"><path d="M210 92 L258 110 V150 C258 182 236 204 210 214 C184 204 162 182 162 150 V110 Z" fill="#0E1628" stroke="url(#cv2g4)" stroke-width="3"/>
  <path d="M190 152 L205 167 L232 136" fill="none" stroke="#00E5FF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>
</svg>`;
  }
  /* avatar determinístico a partir del FAN # (escudo geométrico propio) */
  function avatar(id, tam = 72) {
    const n = parseInt(String(id || '').replace(/\D/g, ''), 10) || 0, h = n % 4, k = (n >> 2) % 3;
    const c1 = PAL[h], c2 = PAL[(h + 2) % 4], dig = String(n % 1000).padStart(3, '0'), gid = 'cv2av' + n + tam;
    const patron = k === 0 ? `<path d="M10 40 L70 40" stroke="${c2}" stroke-width="6" opacity=".75"/>` : k === 1 ? `<path d="M40 8 L40 72" stroke="${c2}" stroke-width="6" opacity=".75"/>` : `<path d="M14 18 L66 62" stroke="${c2}" stroke-width="6" opacity=".75"/>`;
    return `<svg class="cv2-av" width="${tam}" height="${tam}" viewBox="0 0 80 80" role="img" aria-label="${Lg('Insignia de', 'Badge of')} ${esc(id || 'FAN')}"><defs><clipPath id="${gid}"><path d="M40 4 L72 15 V40 C72 58 58 70 40 76 C22 70 8 58 8 40 V15 Z"/></clipPath></defs>
  <g clip-path="url(#${gid})"><rect width="80" height="80" fill="${c1}"/>${patron}<rect y="46" width="80" height="34" fill="#0B1426" opacity=".55"/></g>
  <path d="M40 4 L72 15 V40 C72 58 58 70 40 76 C22 70 8 58 8 40 V15 Z" fill="none" stroke="#EEF3FF" stroke-opacity=".35" stroke-width="2"/>
  <text x="40" y="66" text-anchor="middle" fill="#EEF3FF" font-family="Manrope,sans-serif" font-weight="800" font-size="15">${dig}</text></svg>`;
  }
  const icono = {
    analytics: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    tactical: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4v16" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    creator: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 10l5-3v10l-5-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    banca: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 10h18M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18M12 3l9 5H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    escudo: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    usuario: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  /* =================== gráficos SVG (sin librerías; tooltip propio + tabla accesible) =================== */
  const marcaEj = (ej) => (ej ? `<span class="cv2-ej" title="${Lg('Datos inventados para mostrar el diseño', 'Made-up data to preview the design')}">${Lg('EJEMPLO', 'EXAMPLE')}</span>` : '');
  const tablaDe = (cab, filas) => `<details class="cv2-tabla"><summary>${Lg('Ver como tabla', 'View as table')}</summary><div class="scroll"><table class="t"><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  const vacio = (t, cta) => `<div class="cv2-vacio"><svg viewBox="0 0 120 64" width="120" height="64" aria-hidden="true"><rect x="4" y="40" width="16" height="20" rx="3" fill="#22304D"/><rect x="28" y="28" width="16" height="32" rx="3" fill="#22304D"/><rect x="52" y="16" width="16" height="44" rx="3" fill="#22304D"/><rect x="76" y="32" width="16" height="28" rx="3" fill="#22304D"/><rect x="100" y="8" width="16" height="52" rx="3" fill="#2A3A5A"/></svg><p>${t}</p>${cta || ''}</div>`;
  function tarjeta(titulo, sub, cuerpo, ej, extra = '') {
    return `<section class="cv2-graf ${extra}"><header><h3>${titulo}</h3>${marcaEj(ej)}</header>${sub ? `<p class="cv2-sub">${sub}</p>` : ''}${cuerpo}</section>`;
  }
  /* barras verticales; d = [{t, v, tt}] */
  function barrasV(d, {color = PAL[0], alto = 150, fmt = (v) => nf(v), W = 320} = {}) {
    const H = alto, pb = 22, pt = 14, n = d.length, max = Math.max(1, ...d.map((x) => x.v || 0));
    const bw = Math.max(2, Math.min(W > 400 ? 36 : 28, (W - 8) / n - (W > 400 ? 8 : 6))), paso = (W - 8) / n;
    const lineas = [0.5, 1].map((f) => { const y = pt + (H - pt - pb) * (1 - f); return `<line x1="0" x2="${W}" y1="${y}" y2="${y}" class="cv2-grid"/><text x="0" y="${y - 3}" class="cv2-ax">${fmt(max * f)}</text>`; }).join('');
    const barras = d.map((x, i) => { const h = (H - pt - pb) * (x.v || 0) / max, cx = 4 + paso * i + paso / 2, y = H - pb - h;
      const r = Math.min(4, h / 2, bw / 2);
      const path = h > 0 ? `<path d="M${cx - bw / 2} ${H - pb} V${y + r} Q${cx - bw / 2} ${y} ${cx - bw / 2 + r} ${y} H${cx + bw / 2 - r} Q${cx + bw / 2} ${y} ${cx + bw / 2} ${y + r} V${H - pb} Z" fill="${color}"/>` : '';
      return `<g class="cv2-hit" data-tt="${esc(x.tt || x.t + ': ' + fmt(x.v))}" tabindex="0"><rect x="${cx - paso / 2}" y="${pt}" width="${paso}" height="${H - pt}" fill="transparent"/>${path}${(n <= (W > 400 ? 16 : 10) || i % Math.ceil(n / (W > 400 ? 12 : 7)) === 0) ? `<text x="${cx}" y="${H - 6}" text-anchor="middle" class="cv2-ax">${esc(x.t)}</text>` : ''}</g>`; }).join('');
    return `<svg class="cv2-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(d.map((x) => x.t + ' ' + fmt(x.v)).join(', '))}">${lineas}<line x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}" class="cv2-base"/>${barras}</svg>`;
  }
  /* tres tamaños del mismo gráfico; el contenedor muestra el que corresponde a su ancho (container queries) */
  const adapt = (fn, d, o = {}) => `<div class="cv2-v cv2-vn">${fn(d, Object.assign({}, o, {W: 320}))}</div><div class="cv2-v cv2-vm">${fn(d, Object.assign({}, o, {W: 560, alto: (o.alto || 150) + 20}))}</div><div class="cv2-v cv2-vx">${fn(d, Object.assign({}, o, {W: 900, alto: (o.alto || 150) + 40}))}</div>`;
  /* línea con área; d = [{t, v}] */
  function linea(d, {color = PAL[0], alto = 150, fmt = (v) => nf(v), W = 320, cero = true} = {}) {
    const H = alto, pb = 22, pt = 14, n = d.length; if (n < 2) return '';
    const vs = d.map((x) => x.v), lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi - lo) * 0.12 || 1, mn = cero ? Math.min(0, lo) : lo - pad, mx = cero ? Math.max(hi, mn + 1) : hi + pad, X = (i) => 6 + (W - 12) * i / (n - 1), Y = (v) => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn));
    const pts = d.map((x, i) => `${X(i).toFixed(1)},${Y(x.v).toFixed(1)}`).join(' ');
    const area = `M${X(0)} ${H - pb} L${pts.split(' ').join(' L')} L${X(n - 1)} ${H - pb} Z`;
    const hits = d.map((x, i) => `<g class="cv2-hit" data-tt="${esc(x.tt || x.t + ': ' + fmt(x.v))}" tabindex="0"><rect x="${X(i) - (W / n) / 2}" y="${pt}" width="${W / n}" height="${H - pt}" fill="transparent"/><circle cx="${X(i)}" cy="${Y(x.v)}" r="${n > 40 ? 0 : n > 20 ? 2.5 : 4}" fill="${color}" stroke="#111A2E" stroke-width="2" class="cv2-pt"/></g>`).join('');
    const rot = [...new Set(W > 400 ? [0, Math.floor((n - 1) / 4), Math.floor((n - 1) / 2), Math.floor(3 * (n - 1) / 4), n - 1] : [0, Math.floor((n - 1) / 2), n - 1])].map((i) => `<text x="${X(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" class="cv2-ax">${esc(d[i].t)}</text>`).join('');
    const ref = (cero ? [mx] : [hi]).map((v) => `<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="cv2-grid"/><text x="0" y="${Y(v) - 3}" class="cv2-ax">${fmt(v)}</text>`).join('');
    return `<svg class="cv2-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(Lg('Serie de', 'Series of') + ' ' + n + ' ' + Lg('puntos, último', 'points, last') + ' ' + fmt(vs[n - 1]))}">${ref}<line x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}" class="cv2-base"/><path d="${area}" fill="${color}" opacity=".14"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${hits}${rot}</svg>`;
  }
  /* dona; d = [{t, v, c}] con leyenda de texto (nunca solo color) */
  function dona(d, centro, sub) {
    const tot = d.reduce((s, x) => s + (x.v || 0), 0), R = 52, C = 2 * Math.PI * R; let ac = 0;
    const arcos = tot ? d.filter((x) => x.v > 0).map((x) => { const l = C * x.v / tot, gap = d.filter((y) => y.v > 0).length > 1 ? 2 : 0;
      const s = `<circle class="cv2-hit" data-tt="${esc(x.t + ': ' + nf(x.v) + ' (' + pc(x.v / tot) + ')')}" tabindex="0" cx="70" cy="70" r="${R}" fill="none" stroke="${x.c}" stroke-width="16" stroke-dasharray="${Math.max(0, l - gap)} ${C}" stroke-dashoffset="${-ac}" transform="rotate(-90 70 70)"/>`; ac += l; return s; }).join('') : `<circle cx="70" cy="70" r="${R}" fill="none" stroke="#22304D" stroke-width="16"/>`;
    return `<div class="cv2-dona"><svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="${esc(d.map((x) => x.t + ' ' + nf(x.v)).join(', '))}">${arcos}<text x="70" y="70" text-anchor="middle" class="cv2-dn">${centro}</text><text x="70" y="88" text-anchor="middle" class="cv2-ax">${sub || ''}</text></svg>
  <ul class="cv2-ley">${d.map((x) => `<li><i style="background:${x.c}"></i><span>${x.t}</span><b>${nf(x.v)}</b>${tot ? `<small>${pc(x.v / tot)}</small>` : ''}</li>`).join('')}</ul></div>`;
  }
  /* barras horizontales; d = [{t, v, max?, txt?}] */
  function barrasH(d, color = PAL[0], fmt = (v) => nf(v)) {
    const max = Math.max(1, ...d.map((x) => x.max || x.v || 0));
    return `<ul class="cv2-bh">${d.map((x) => `<li class="cv2-hit" data-tt="${esc(x.tt || x.t + ': ' + (x.txt || fmt(x.v)))}" tabindex="0"><span>${x.t}</span><div class="cv2-bhb"><i style="width:${Math.max(0, Math.min(100, 100 * (x.v || 0) / (x.max || max)))}%;background:${x.c || color}"></i></div><b>${x.txt || fmt(x.v)}</b></li>`).join('')}</ul>`;
  }
  /* calibración: probabilidad elegida (x) vs acierto real (y) por tramo */
  function calibracion(tr) {
    const W = 320, H = 200, p = 28, X = (v) => p + (W - p - 8) * v, Y = (v) => H - p - (H - p - 10) * v;
    const ejes = [0, 0.5, 1].map((v) => `<line x1="${X(0)}" x2="${X(1)}" y1="${Y(v)}" y2="${Y(v)}" class="cv2-grid"/><text x="${X(0) - 4}" y="${Y(v) + 4}" text-anchor="end" class="cv2-ax">${pc(v)}</text><text x="${X(v)}" y="${H - 8}" text-anchor="middle" class="cv2-ax">${pc(v)}</text>`).join('');
    const pts = tr.filter((t) => t.n).map((t) => `<g class="cv2-hit" data-tt="${esc(`${t.t}: ${Lg('elegiste en promedio', 'avg pick')} ${pc(t.esp)} · ${Lg('acertaste', 'hit')} ${pc(t.real)} (${t.n})`)}" tabindex="0"><circle cx="${X(t.esp)}" cy="${Y(t.real)}" r="${Math.min(14, 5 + Math.sqrt(t.n) * 1.6)}" fill="${PAL[2]}" fill-opacity=".85" stroke="#111A2E" stroke-width="2"/></g>`).join('');
    return `<svg class="cv2-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Calibración: probabilidad elegida contra acierto real', 'Calibration: chosen probability vs real hit rate')}">${ejes}<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="#8796B5" stroke-dasharray="4 4" stroke-width="1.5"/>${pts}</svg><p class="cv2-leyl"><span><svg width="26" height="8" aria-hidden="true"><line x1="0" y1="4" x2="26" y2="4" stroke="#8796B5" stroke-dasharray="4 4" stroke-width="1.5"/></svg>${Lg('calibración perfecta', 'perfect calibration')}</span><span><i style="background:${PAL[2]}"></i>${Lg('tus tramos (tamaño = cantidad)', 'your bands (size = count)')}</span></p>`;
  }

  /* =================== visual futurista: esfera 3D liviana (canvas) y anillos =================== */
  /* Esfera: cada punto es un registro o un usuario. Sin librerías; se detiene sola fuera de pantalla y con movimiento reducido queda quieta. */
  const ESF = new Map(); let esN = 0;
  function esfera(puntos, etiqueta, alto = 260) {
    const id = 'cv2es' + (++esN); ESF.set(id, (puntos || []).slice(0, 500));
    return `<div class="cv2-esf"><canvas id="${id}" class="cv2-esf-c" style="height:${alto}px" role="img" aria-label="${esc(etiqueta || '')}"></canvas></div>`;
  }
  function fib(n) { const P = [], g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i / Math.max(1, n - 1)) * 2, r = Math.sqrt(1 - y * y), t = g * i; P.push([Math.cos(t) * r, y, Math.sin(t) * r]); } return P; }
  function arrancarEsfera(cv) {
    if (cv.dataset.on) return; cv.dataset.on = '1';
    const P = ESF.get(cv.id) || [], base = fib(Math.max(P.length, 1)), ctx = cv.getContext('2d'); if (!ctx) return;
    const quieto = S.cfg.sinAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ang = 0.6, visible = true, raf = 0; const tilt = 0.38, ct = Math.cos(tilt), st = Math.sin(tilt);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible && !raf && !quieto) raf = requestAnimationFrame(frame); }) : null; if (io) io.observe(cv);
    const rot = (x, y, z) => { const ca = Math.cos(ang), sa = Math.sin(ang); const x1 = x * ca + z * sa, z1 = -x * sa + z * ca; return [x1, y * ct - z1 * st, y * st + z1 * ct]; };
    function frame() {
      raf = 0; if (!cv.isConnected) { if (io) io.disconnect(); return; }
      const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.4, cx = w / 2, cy = h / 2;
      const gr = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.25); gr.addColorStop(0, 'rgba(0,229,255,0.10)'); gr.addColorStop(1, 'rgba(0,229,255,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,229,255,0.16)';
      for (let k = -2; k <= 2; k++) { const la = k * 0.5, y = Math.sin(la), r = Math.cos(la); ctx.beginPath(); for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2, p = rot(Math.cos(t) * r, y, Math.sin(t) * r); i ? ctx.lineTo(cx + p[0] * R, cy - p[1] * R) : ctx.moveTo(cx + p[0] * R, cy - p[1] * R); } ctx.stroke(); }
      for (let m = 0; m < 6; m++) { const lo = m / 6 * Math.PI; ctx.beginPath(); for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2, p = rot(Math.cos(t) * Math.cos(lo), Math.sin(t), Math.cos(t) * Math.sin(lo)); i ? ctx.lineTo(cx + p[0] * R, cy - p[1] * R) : ctx.moveTo(cx + p[0] * R, cy - p[1] * R); } ctx.stroke(); }
      const Q = P.map((p, i) => { const q = rot(...base[i]); return {x: cx + q[0] * R, y: cy - q[1] * R, z: q[2], c: p.c || '#00E5FF', s: p.s || 1}; }).sort((a, b) => a.z - b.z);
      for (const q of Q) { const d = (q.z + 1) / 2; ctx.globalAlpha = 0.25 + 0.75 * d; ctx.fillStyle = q.c; ctx.shadowColor = q.c; ctx.shadowBlur = d > 0.6 ? 10 : 0; ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.6, (2.2 + 2.2 * Math.min(3, q.s)) * (0.55 + 0.45 * d)), 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      if (!quieto && visible) { ang += 0.0045; raf = requestAnimationFrame(frame); }
    }
    frame();
  }
  const iniciarEsferas = () => document.querySelectorAll('#app canvas.cv2-esf-c').forEach(arrancarEsfera);
  addEventListener('resize', () => document.querySelectorAll('#app canvas.cv2-esf-c').forEach((c) => { delete c.dataset.on; arrancarEsfera(c); }));
  /* anillos concéntricos: a = [{t, v (0 a 1), c, txt}] */
  function anillos(a, centro, sub) {
    const R0 = 62, paso = 13;
    const arcos = a.slice(0, 4).map((x, i) => { const r = R0 - i * paso, C = 2 * Math.PI * r, v = Math.max(0, Math.min(1, x.v || 0));
      return `<circle cx="80" cy="80" r="${r}" fill="none" stroke="#18233B" stroke-width="8"/><circle class="cv2-hit cv2-anillo" data-tt="${esc(x.t + ': ' + (x.txt || pc(v)))}" tabindex="0" cx="80" cy="80" r="${r}" fill="none" stroke="${x.c}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(C * v).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 80 80)" style="--cv2g:${x.c}"/>`; }).join('');
    return `<div class="cv2-dona cv2-anillos"><svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="${esc(a.map((x) => x.t + ' ' + (x.txt || pc(x.v))).join(', '))}">${arcos}<text x="80" y="80" text-anchor="middle" class="cv2-dn">${centro || ''}</text><text x="80" y="97" text-anchor="middle" class="cv2-ax">${sub || ''}</text></svg>
  <ul class="cv2-ley">${a.map((x) => `<li><i style="background:${x.c};box-shadow:0 0 8px ${x.c}"></i><span>${x.t}</span><b>${x.txt || pc(x.v)}</b><small></small></li>`).join('')}</ul></div>`;
  }

  /* tooltip único para todos los gráficos */
  let tip = null;
  function mostrarTip(el) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'cv2-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    tip.textContent = el.dataset.tt; tip.hidden = false;
    const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.left + r.width / 2 - tw / 2, y = r.top - th - 8; x = Math.max(8, Math.min(innerWidth - tw - 8, x)); if (y < 8) y = r.bottom + 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  const ocultarTip = () => { if (tip) tip.hidden = true; };
  document.addEventListener('pointerover', (e) => { const h = e.target.closest && e.target.closest('.cv2-hit'); if (h) mostrarTip(h); });
  document.addEventListener('pointerout', (e) => { const h = e.target.closest && e.target.closest('.cv2-hit'); if (h && !h.contains(e.relatedTarget)) ocultarTip(); });
  document.addEventListener('focusin', (e) => { const h = e.target.closest && e.target.closest('.cv2-hit'); if (h) mostrarTip(h); else ocultarTip(); });
  addEventListener('scroll', ocultarTip, {passive: true}); addEventListener('hashchange', ocultarTip);

  /* =================== datos del usuario (registro local + servidor) =================== */
  function datosUsuario(ej) {
    if (ej) return ejemploUsuario();
    const R = A.registro ? A.registro.leer() : [];
    const sem = []; const hoy = new Date(); hoy.setHours(0, 0, 0, 0); const lunes = new Date(hoy - ((hoy.getDay() + 6) % 7) * DIA);
    for (let i = 7; i >= 0; i--) { const d0 = new Date(lunes - i * 7 * DIA); sem.push({d0, t: d0.toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit'}), v: 0}); }
    let ok = 0, mal = 0, pend = 0, brS = 0, brN = 0; const cat = {}, tram = [[0, 0.4], [0.4, 0.55], [0.55, 0.7], [0.7, 1.01]].map(([a, b]) => ({a, b, n: 0, g: 0, s: 0}));
    const dias = new Set();
    for (const e of R) {
      const f = new Date(e.registrado || e.creado); if (!isNaN(f)) { dias.add(f.toISOString().slice(0, 10)); for (let i = sem.length - 1; i >= 0; i--) if (f >= sem[i].d0) { sem[i].v++; break; } }
      const p = S.byId && S.byId.get(+e.id), fin = p && p.gl != null && p.gv != null, g = fin && A.gana ? A.gana(e.sel, p) : null;
      const c = cat[e.cat || 'sin_clasificar'] ||= {n: 0, g: 0, ev: 0}; c.n++;
      if (g == null) { pend++; continue; }
      c.ev++; if (g) { ok++; c.g++; } else mal++;
      if (e.prob > 0 && e.prob <= 1) { brS += Math.pow((g ? 1 : 0) - e.prob, 2); brN++; const t = tram.find((x) => e.prob >= x.a && e.prob < x.b); if (t) { t.n++; t.g += g ? 1 : 0; t.s += e.prob; } }
    }
    const b = A.banca ? A.banca.leer() : null, m = b && A.banca.metricas ? A.banca.metricas(b) : null;
    return {n: R.length, ok, mal, pend, brier: brN ? brS / brN : null, dias: dias.size, sem: sem.map(({t, v}) => ({t, v})), cat,
      tram: tram.map((t) => ({t: t.a === 0 ? '<40%' : t.b > 1 ? '>70%' : `${Math.round(t.a * 100)}–${Math.round(t.b * 100)}%`, n: t.n, esp: t.n ? t.s / t.n : null, real: t.n ? t.g / t.n : null})),
      curva: m && m.curva && m.curva.length > 2 ? m.curva.slice(1).map((x, i) => ({t: x.f ? x.f.slice(5).split('-').reverse().join('/') : '#' + (i + 1), v: x.c})) : null, moneda: b && b.moneda};
  }
  function ejemploUsuario() {
    const sem = [3, 5, 2, 7, 6, 9, 4, 8], t = (i) => { const d = new Date(Date.now() - (7 - i) * 7 * DIA); return d.toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit'}); };
    let c = 1000; const curva = [40, -25, 60, -30, 15, 80, -45, 30, 55, -20, 70, 25].map((d, i) => ({t: '#' + (i + 1), v: (c += d)}));
    return {n: 44, ok: 21, mal: 15, pend: 8, brier: 0.214, dias: 19, sem: sem.map((v, i) => ({t: t(i), v})),
      cat: {previo: {n: 26, g: 13, ev: 21}, en_vivo: {n: 6, g: 2, ev: 4}, practica_historica: {n: 12, g: 6, ev: 11}},
      tram: [{t: '<40%', n: 6, esp: 0.33, real: 0.3}, {t: '40–55%', n: 12, esp: 0.48, real: 0.5}, {t: '55–70%', n: 11, esp: 0.62, real: 0.55}, {t: '>70%', n: 7, esp: 0.76, real: 0.86}],
      curva, moneda: 'ARS', ej: true};
  }
  const CATN = () => ({previo: Lg('Previo al partido', 'Pre-match'), en_vivo: Lg('En vivo', 'Live'), practica_historica: Lg('Práctica histórica', 'Historical practice'), sin_clasificar: Lg('Sin clasificar', 'Unclassified')});

  /* =================== vista: acceso (sin sesión) =================== */
  const migas = (t) => `<nav class="migas"><a href="#portada">AnalyticData</a><span>›</span><span>${t}</span></nav>`;
  function avisosDe(base) { return (String(base).match(/<p class="alerta (?:ok|err|info)"[^>]*>[\s\S]*?<\/p>/g) || []).filter((x) => !/no puede conectarse|cannot reach|Conectando|Connecting/.test(x)).join(''); }
  function acceso(arg, base) {
    const admin = false, modoReal = real();   /* FAVIO 8-dic 11:19 ART: el público nunca ve un ingreso de administrador */
    const m = String(base || '').match(/data-cuform="(\w+)"/), modo = modoReal ? (m ? m[1] : 'ingreso') : (arg === 'registro' ? 'registro' : 'ingreso');
    const reg = modo === 'registro' && !admin, rec = modo === 'recuperar', nueva = modo === 'nueva';
    const ocupado = /Un momento…|One moment…/.test(base || '');
    const titulo = admin ? Lg('Acceso de administración', 'Admin access') : reg ? Lg('Creá tu cuenta', 'Create your account') : rec ? Lg('Recuperar contraseña', 'Reset password') : nueva ? Lg('Elegí una contraseña nueva', 'Choose a new password') : Lg('Ingresá a tu cuenta', 'Log in to your account');
    const bajada = admin ? Lg('Para el equipo interno. El permiso de administrador lo da el servidor según tu rol: no se puede activar desde la página.', 'For the internal team. Admin permission is granted by the server based on your role.')
      : reg ? Lg('Una sola cuenta para AD Analytics, AD Tactical y AD Creator Studio. Gratis durante el prototipo.', 'One account for all three products. Free during the prototype.')
        : Lg('Seguí tus pronósticos, tu precisión y tu banca en un solo panel.', 'Track your forecasts, accuracy and bankroll in one dashboard.');
    const tabs = '';
    let form;
    if (modoReal) {
      const fm = admin ? 'ingreso' : modo;
      form = `<form data-cuform="${fm}" ${admin ? 'data-cv2admin="1"' : ''} novalidate class="cv2-form">
      ${nueva ? '' : `<label for="cu-correo">${Lg('Correo electrónico', 'Email')}</label><input type="email" id="cu-correo" autocomplete="email" inputmode="email" required placeholder="nombre@correo.com">`}
      ${rec ? '' : `<label for="cu-clave">${nueva || reg ? Lg('Contraseña (8 caracteres o más)', 'Password (8+ characters)') : Lg('Contraseña', 'Password')}</label><div class="cv2-clave"><input type="password" id="cu-clave" autocomplete="${reg || nueva ? 'new-password' : 'current-password'}" required minlength="${reg || nueva ? 8 : 1}"><button type="button" class="cv2-ver" data-cv2ver="1" aria-label="${Lg('Mostrar contraseña', 'Show password')}" aria-pressed="false">${Lg('Ver', 'Show')}</button></div>${reg || nueva ? `<div class="cv2-fuerza" aria-live="polite"><i></i><span>${Lg('Usá letras, números y un símbolo', 'Use letters, numbers and a symbol')}</span></div>` : ''}`}
      ${reg ? `<label class="chk18"><input type="checkbox" id="cu-18" ${S.cfg.mayor18 ? 'checked' : ''}> ${Lg('Confirmo que tengo 18 años o más', 'I confirm I am 18 or older')}</label>` : ''}
      <button class="btn pri cv2-ancho" type="submit" ${ocupado ? 'disabled' : ''}>${ocupado ? Lg('Un momento…', 'One moment…') : admin ? Lg('Ingresar como administrador', 'Log in as admin') : reg ? Lg('Crear cuenta', 'Sign up') : rec ? Lg('Mandarme el enlace', 'Send me the link') : nueva ? Lg('Guardar contraseña', 'Save password') : Lg('Ingresar', 'Log in')}</button></form>
      <div class="cv2-alt">${admin ? `<a href="#cuenta">${Lg('Soy usuario', 'I am a user')}</a>` : reg ? `<a href="#cuenta">${Lg('Ya tengo cuenta', 'I already have an account')}</a>` : `<a href="#cuenta-registro">${Lg('Crear una cuenta nueva', 'Create a new account')}</a>`}${rec || nueva ? `<a href="#cuenta">${Lg('Volver a ingresar', 'Back to log in')}</a>` : `<button class="lnk" data-cuvista="recuperar" type="button">${Lg('Me olvidé la contraseña', 'Forgot password')}</button>`}</div>`;
    } else {
      const falta = S.ui.falta18 ? `<p class="alerta err" role="alert">${Lg('Para crear una cuenta tenés que tener 18 años o más.', 'You must be 18 or older.')}</p>` : '';
      form = admin
        ? `<p class="alerta info" role="status">${Lg('Esta copia de la web no llega al servidor de cuentas (por ejemplo, la vista privada de claude.ai bloquea conexiones). Podés ver la consola de usuarios en modo demostración, sin datos reales.', 'This copy cannot reach the account server. You can preview the users console in demo mode.')}</p>
          <a class="btn pri cv2-ancho" href="#admin-usuarios">${icono.escudo}<span>${Lg('Ver la consola de usuarios (demostración)', 'Preview the users console (demo)')}</span></a>`
        : `<p class="alerta info" role="status">${Lg('Demostración: esta copia de la web no llega al servidor de cuentas. Tu cuenta de prueba queda solo en este navegador; en la web pública se usa la cuenta real con correo y contraseña.', 'Demo: this copy cannot reach the account server. Your test account stays in this browser.')}</p>
          <div class="cv2-form"><label for="aliasDemo">${Lg('Nombre privado (solo lo ves vos)', 'Private name (only you see it)')}</label><input type="text" id="aliasDemo" maxlength="24" placeholder="${Lg('Ej.: Favio', 'E.g. Alex')}" value="${esc(S.cfg.alias || '')}">
          <label class="chk18"><input type="checkbox" id="mayor18" ${S.cfg.mayor18 ? 'checked' : ''}> ${Lg('Confirmo que tengo 18 años o más', 'I confirm I am 18 or older')}</label>${falta}
          <button class="btn pri cv2-ancho" data-entrar="1" type="button">${reg ? Lg('Crear cuenta de demostración', 'Create demo account') : Lg('Entrar en modo demostración', 'Enter demo mode')}</button></div>
          <div class="cv2-alt">${reg ? `<a href="#cuenta">${Lg('Ya tengo cuenta', 'I already have an account')}</a>` : `<a href="#cuenta-registro">${Lg('Crear una cuenta nueva', 'Create a new account')}</a>`}</div>`;
    }
    const ventajas = admin
      ? [[icono.usuario, Lg('Usuarios y roles', 'Users and roles'), Lg('Altas, actividad y permisos', 'Sign-ups, activity, permissions')], [icono.analytics, Lg('Gráficos de uso', 'Usage charts'), Lg('Qué secciones se usan', 'Which sections are used')], [icono.escudo, Lg('Auditoría sellada', 'Sealed audit'), Lg('Cada cambio queda firmado', 'Every change is signed')]]
      : [[icono.analytics, Lg('Tu precisión', 'Your accuracy'), Lg('Aciertos, Brier y calibración', 'Hits, Brier, calibration')], [icono.banca, Lg('Tu banca', 'Your bankroll'), Lg('Evolución privada', 'Private evolution')], [icono.escudo, Lg('Privacidad', 'Privacy'), Lg('Solo se ve tu FAN #', 'Only your FAN # is public')]];
    return `<div class="cv2 cv2-acceso${admin ? ' es-admin' : ''}">${migas(titulo)}
  <div class="cv2-acc-grid">
    <aside class="cv2-acc-arte" aria-hidden="false">${admin ? ilusAdmin() : ilusAcceso()}
      <ul class="cv2-vent">${ventajas.map(([i, t, s]) => `<li><span class="cv2-ico">${i}</span><div><b>${t}</b><small>${s}</small></div></li>`).join('')}</ul></aside>
    <section class="cv2-acc-card cu" aria-labelledby="cv2-tit">${tabs}<h1 id="cv2-tit">${titulo}</h1><p class="cv2-sub">${bajada}</p>${avisosDe(base)}${form}
      <p class="nota cv2-nota">${Lg('Tu correo queda privado: en la web solo se ve tu FAN #, que genera el servidor al azar. Solo mayores de 18. AnalyticData no es una casa de apuestas.', 'Your email stays private: only your random FAN # is shown. 18+ only. Not a betting site.')}</p></section>
  </div></div>`;
  }

  /* =================== vista: Mi cuenta (con sesión) =================== */
  /* =================== Perfil del usuario (FAVIO 8-dic 11:19 ART): nombre editable y foto, ligado a su correo ===================
     Se guarda en el navegador y, con cuenta real, en la tabla perfil_privado (007_perfil_y_lecturas.sql, RLS: solo su dueño).
     El administrador no lo ve: en la consola sigue apareciendo solo el FAN #. */
  const PKEY = (fan) => 'ad_perfil:' + String(fan || 'demo');
  const perfilLeer = (fan) => Object.assign({nombre: '', foto: '', at: 0}, LSg(PKEY(fan), {}));
  const perfilPoner = (fan, p) => { try { localStorage.setItem(PKEY(fan), JSON.stringify(p)); } catch (e) { U.cv2PfErr = Lg('No hay espacio en este navegador para la foto. Probá con otra más chica.', 'No space for the photo.'); } };
  const PS = {pedido: {}, estado: ''};
  async function bajarPerfil(fan) {
    if (PS.pedido[fan] || !real()) return; PS.pedido[fan] = 1;
    try {
      const f = await CU().rest('perfil_privado?select=nombre,foto,actualizado&limit=1'); const r = Array.isArray(f) && f[0];
      if (r) { const L = perfilLeer(fan), t = Date.parse(r.actualizado) || 0; if (t > (L.at || 0)) { perfilPoner(fan, {nombre: r.nombre || '', foto: r.foto || '', at: t}); A.rerender(); } }
      PS.estado = 'ok';
    } catch (e) { PS.estado = /perfil_privado|PGRST205|42P01|404/i.test(String(e.message) + (e.code || '') + (e.status || '')) ? 'sin_sql' : 'error'; }
  }
  async function subirPerfil(p) {
    if (!real() || !sesReal()) return;
    try { await CU().rest('perfil_privado?on_conflict=user_id', {metodo: 'POST', cuerpo: {nombre: p.nombre || null, foto: p.foto || null}, extra: {Prefer: 'resolution=merge-duplicates,return=minimal'}}); PS.estado = 'ok'; }
    catch (e) { PS.estado = /perfil_privado|PGRST205|42P01|404/i.test(String(e.message) + (e.code || '') + (e.status || '')) ? 'sin_sql' : 'error'; }
    A.rerender();
  }
  function achicar(file) {
    return new Promise((ok, mal) => { const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { const L = 256, c = document.createElement('canvas'); c.width = L; c.height = L; const x = c.getContext('2d'), m = Math.min(img.width, img.height);
        x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, L, L); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.85)); };
      img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('img')); }; img.src = url; });
  }
  function editorPerfil(PF, fan, correo) {
    const fo = U.cv2PfFoto !== undefined ? U.cv2PfFoto : PF.foto;
    const est = !real() ? Lg('Se guarda en este navegador (demostración).', 'Saved in this browser (demo).') : PS.estado === 'sin_sql' ? Lg('Por ahora se guarda en este navegador: falta activar 007_perfil_y_lecturas.sql en el servidor.', 'Browser only until 007 is enabled.') : Lg('Se guarda en tu cuenta. Nadie más lo ve: el equipo solo ve tu FAN #.', 'Saved to your account. Only you see it.');
    return `<section class="cv2-graf cv2-perfil" id="cv2-perfil" aria-label="${Lg('Editar perfil', 'Edit profile')}"><header><h3>${Lg('Tu perfil', 'Your profile')}</h3></header>
  <form class="cv2-capf cv2-pf" data-cv2pf="1">
    <div class="cv2-pf-foto">${fo ? `<img class="cv2-foto" src="${esc(fo)}" width="96" height="96" alt="${Lg('Vista previa de tu foto', 'Photo preview')}">` : avatar(fan, 96)}
      <div class="cv2-pf-b"><label class="btn cv2-pf-sub">${Lg(fo ? 'Cambiar foto' : 'Subir foto', fo ? 'Change photo' : 'Upload photo')}<input type="file" accept="image/*" data-cv2pffoto="1" aria-label="${Lg('Elegir foto de perfil', 'Choose profile photo')}"></label>${fo ? `<button type="button" class="btn" data-cv2pfquitar="1">${Lg('Quitar foto', 'Remove photo')}</button>` : ''}</div></div>
    <label>${Lg('Tu nombre', 'Your name')}<input name="nombre" maxlength="60" autocomplete="name" data-cv2pfnom="1" value="${esc(U.cv2PfNom != null ? U.cv2PfNom : PF.nombre || (sesDemo() && sesDemo().alias) || '')}" placeholder="${Lg('Ej.: Favio del Valle', 'E.g. Alex Smith')}"></label>
    <label>${Lg('Correo', 'Email')}<input value="${esc(correo || Lg('(demostración, sin correo)', '(demo, no email)'))}" readonly aria-readonly="true"></label>
    ${U.cv2PfErr ? `<p class="alerta err" role="alert">${esc(U.cv2PfErr)}</p>` : ''}
    <p class="cv2-sub cv2-pf-n">${est}</p>
    <button class="btn pri" type="submit">${Lg('Guardar perfil', 'Save profile')}</button><button class="btn" type="button" data-cv2edit="0">${Lg('Cancelar', 'Cancel')}</button>
  </form></section>`;
  }
  const fanActual = () => { const sr = sesReal(); return (sr && sr.fan_id) || (A.fanId ? A.fanId() : S.cfg.fanId) || 'FAN'; };
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest && ev.target.closest('[data-cv2edit],[data-cv2pfquitar]'); if (!t) return;
    if (t.dataset.cv2edit != null) { U.cv2Edit = t.dataset.cv2edit === '1' ? !U.cv2Edit : false; U.cv2PfFoto = undefined; U.cv2PfErr = ''; U.cv2PfNom = null; A.rerender(); if (U.cv2Edit) { const s = document.getElementById('cv2-perfil'); if (s) s.scrollIntoView({block: 'nearest'}); } }
    else { U.cv2PfFoto = ''; A.rerender(); }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target; if (!t || !t.dataset || !t.dataset.cv2pffoto || !t.files || !t.files[0]) return;
    const f = t.files[0]; if (!/^image\//.test(f.type) || f.size > 15 * 1024 * 1024) { U.cv2PfErr = Lg('Elegí una imagen (hasta 15 MB).', 'Choose an image (up to 15 MB).'); A.rerender(); return; }
    achicar(f).then((u) => { U.cv2PfFoto = u; U.cv2PfErr = ''; A.rerender(); }).catch(() => { U.cv2PfErr = Lg('No se pudo abrir la imagen.', 'Could not open the image.'); A.rerender(); });
  });
  document.addEventListener('input', (ev) => { const t = ev.target; if (t && t.dataset && t.dataset.cv2pfnom) U.cv2PfNom = t.value; });
  document.addEventListener('submit', (ev) => {
    const f = ev.target.closest && ev.target.closest('[data-cv2pf]'); if (!f) return; ev.preventDefault();
    const fan = fanActual(), P0 = perfilLeer(fan), nombre = String(new FormData(f).get('nombre') || '').trim().slice(0, 60);
    const p = {nombre, foto: U.cv2PfFoto !== undefined ? U.cv2PfFoto : P0.foto, at: Date.now()};
    U.cv2PfErr = ''; perfilPoner(fan, p); if (U.cv2PfErr) { A.rerender(); return; }
    U.cv2Edit = false; U.cv2PfFoto = undefined; U.cv2PfNom = null; A.rerender(); subirPerfil(p);
  });

  function miCuenta(base) {
    const sr = sesReal(), sd = sesDemo(), ej = !!U.cv2Ej, D = datosUsuario(ej);
    const fan = (sr && sr.fan_id) || (A.fanId ? A.fanId() : S.cfg.fanId) || 'FAN';
    const rol = sr && sr.rol, nombre = sd ? sd.alias : null;
    const correo = (sr && CU().sesion().correo) || '', PF = perfilLeer(fan); if (sr) bajarPerfil(fan);
    const ev = D.ok + D.mal, acierto = ev ? D.ok / ev : null;
    const kpi = (t, v, s, ico, tono = '') => `<div class="cv2-kpi ${tono}"><span class="cv2-ico">${ico}</span><div><small>${t}</small><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div></div>`;
    const catD = Object.entries(D.cat).map(([k, c]) => ({t: CATN()[k] || k, v: c.ev ? c.g / c.ev : 0, max: 1, txt: c.ev ? `${pc(c.g / c.ev)} · ${c.g}/${c.ev}` : `— · ${c.n}`}));
    const hayDatos = D.n > 0;
    const cta = `<div class="cv2-ctas"><a class="btn pri" href="#partidos">${Lg('Registrar un pronóstico', 'Log a forecast')}</a>${ej ? '' : `<button class="btn" type="button" data-cv2ej="1">${Lg('Ver ejemplo', 'View example')}</button>`}</div>`;
    const g1 = tarjeta(Lg('Actividad por semana', 'Weekly activity'), Lg('Pronósticos registrados en las últimas 8 semanas', 'Forecasts logged in the last 8 weeks'),
      hayDatos ? adapt(barrasV, D.sem, {color: PAL[0]}) + tablaDe([Lg('Semana del', 'Week of'), Lg('Pronósticos', 'Forecasts')], D.sem.map((x) => [x.t, nf(x.v)])) : vacio(Lg('Todavía no registraste pronósticos.', 'No forecasts yet.'), cta), ej, 'cv2-g-ancho');
    const g2 = tarjeta(Lg('Resultados', 'Results'), Lg('Sobre los partidos ya terminados', 'On finished matches'),
      hayDatos ? dona([{t: Lg('Acertados', 'Hit'), v: D.ok, c: EST.ok}, {t: Lg('Fallados', 'Missed'), v: D.mal, c: EST.err}, {t: Lg('Pendientes', 'Pending'), v: D.pend, c: EST.pend}], pc(acierto), Lg('acierto', 'hit rate')) : vacio(Lg('Sin resultados todavía.', 'No results yet.')), ej);
    const g3 = tarjeta(Lg('Acierto por tipo', 'Hit rate by type'), Lg('Previo, en vivo y práctica histórica', 'Pre-match, live and practice'),
      catD.length ? barrasH(catD, PAL[3], (v) => pc(v)) : vacio(Lg('Sin datos por tipo.', 'No data by type.')), ej);
    const g4 = tarjeta(Lg('Calibración', 'Calibration'), Lg('Si elegís opciones del 60 %, ¿acertás cerca del 60 %? Los puntos sobre la diagonal son buena señal.', 'Picks at 60% should hit about 60%. Points near the diagonal are good.'),
      D.tram.some((t) => t.n) ? calibracion(D.tram) + tablaDe([Lg('Tramo', 'Band'), Lg('Elegido', 'Chosen'), Lg('Real', 'Real'), 'n'], D.tram.map((t) => [t.t, pc(t.esp), pc(t.real), nf(t.n)])) : vacio(Lg('Hace falta al menos un partido terminado con probabilidad.', 'Needs at least one finished match with probability.')), ej);
    const g5 = tarjeta(Lg('Evolución de mi banca', 'My bankroll'), Lg('Privada: vive solo en este navegador', 'Private: stays in this browser'),
      D.curva ? adapt(linea, D.curva, {color: PAL[1], cero: false, fmt: (v) => nf(v) + (D.moneda ? ' ' + D.moneda : '')}) : vacio(Lg('Cargá tu banca para ver la curva.', 'Set up your bankroll to see the curve.'), `<div class="cv2-ctas"><a class="btn" href="#banca">${Lg('Abrir Mi banca', 'Open my bankroll')}</a></div>`), ej);
    const BR = ej ? Array.from({length: 44}, (_, i) => ({estado: i < D.ok ? 'ganado' : i < D.ok + D.mal ? 'perdido' : 'pendiente'})) : ((A.banca && A.banca.leer().reg) || []);
    const nG = BR.filter((r) => r.estado === 'ganado').length, nP = BR.filter((r) => r.estado === 'perdido').length, nPe = BR.filter((r) => r.estado === 'pendiente').length;
    const ptsU = BR.map((r) => ({c: r.estado === 'ganado' ? '#22C55E' : r.estado === 'perdido' ? '#F05252' : '#7EEBFF', s: 1}));
    const g6 = tarjeta(Lg('Mi esfera de jugadas', 'My picks sphere'), Lg('Cada punto es un registro de Mi banca: verde ganado, rojo perdido, celeste pendiente.', 'Each dot is a bankroll record: green won, red lost, cyan pending.'),
      ptsU.length ? esfera(ptsU, Lg(`${ptsU.length} registros: ${nG} ganados, ${nP} perdidos, ${nPe} pendientes`, `${ptsU.length} records`)) + `<p class="cv2-leyl"><span><i style="background:#22C55E"></i>${Lg('Ganados', 'Won')} <b>${nf(nG)}</b></span><span><i style="background:#F05252"></i>${Lg('Perdidos', 'Lost')} <b>${nf(nP)}</b></span><span><i style="background:#7EEBFF"></i>${Lg('Pendientes', 'Pending')} <b>${nf(nPe)}</b></span></p>` : vacio(Lg('Registrá jugadas en Mi banca y aparecen acá.', 'Log picks in My bankroll to see them here.'), `<div class="cv2-ctas"><a class="btn" href="#banca">${Lg('Abrir Mi banca', 'Open my bankroll')}</a></div>`), ej, 'cv2-g-ancho cv2-neo');
    const g7 = tarjeta(Lg('Mis anillos', 'My rings'), Lg('Acierto, precisión del pronóstico y constancia del mes', 'Hit rate, forecast precision and monthly consistency'),
      anillos([{t: Lg('Acierto', 'Hit rate'), v: acierto || 0, c: '#00E5FF', txt: pc(acierto)}, {t: Lg('Precisión (1 − Brier)', 'Precision (1 − Brier)'), v: D.brier == null ? 0 : 1 - D.brier, c: '#8F7BEA', txt: D.brier == null ? '—' : pc(1 - D.brier)}, {t: Lg('Días activos (de 30)', 'Active days (of 30)'), v: Math.min(1, D.dias / 30), c: '#22C55E', txt: `${nf(Math.min(D.dias, 30))}/30`}], pc(acierto), Lg('acierto', 'hit rate')), ej, 'cv2-neo cv2-g-tab');
    const prods = [['analytics', 'AD Analytics', Lg('Estadísticas y probabilidades', 'Stats and probabilities'), '#partidos'], ['tactical', 'AD Tactical', Lg('Pizarra e inteligencia táctica', 'Tactical board'), '#tactical'], ['creator', 'AD Creator Studio', Lg('Videos de análisis', 'Analysis videos'), '#creator']];
    const serv = sr && base ? `<details class="cv2-serv" ${U.cv2Serv ? 'open' : ''} data-cv2serv="1"><summary>${icono.escudo}<span>${Lg('Datos del servidor: perfil público, pronósticos sellados, estrategias y logros', 'Server data: public profile, sealed forecasts, strategies, achievements')}</span></summary><div class="cv2-serv-c">${base.replace(/<nav class="migas">[\s\S]*?<\/nav>/, '').replace(/<h1>[\s\S]*?<\/h1>\s*<p class="sub">[\s\S]*?<\/p>/, '')}</div></details>` : '';
    return `<div class="cv2 cv2-mia">${migas(Lg('Mi cuenta', 'My account'))}
  ${ej ? `<p class="alerta warn cv2-ejb" role="status"><b>${Lg('EJEMPLO', 'EXAMPLE')}.</b> ${Lg('Estos números son inventados para mostrar cómo se ve el panel. No son tus datos.', 'These numbers are made up to preview the dashboard. Not your data.')} <button class="btn" type="button" data-cv2ej="0">${Lg('Volver a mis datos', 'Back to my data')}</button></p>` : ''}
  <section class="cv2-hero">
    <div class="cv2-hero-id">${PF.foto ? `<img class="cv2-foto" src="${esc(PF.foto)}" width="76" height="76" alt="${Lg('Tu foto de perfil', 'Your profile photo')}">` : avatar(fan, 76)}<div><p class="cv2-chip ${sr ? 'ok' : 'demo'}">${sr ? Lg('Cuenta real', 'Real account') : Lg('Cuenta de demostración', 'Demo account')}${rol ? ` · ${esc(rol)}` : ''}</p><h1>${esc(PF.nombre || nombre || fan)}</h1>
      <p class="cv2-sub">${PF.nombre || nombre ? `<b>${esc(fan)}</b> · ` : ''}${correo ? `${esc(correo)} · ${Lg('tu correo solo lo ves vos', 'only you see your email')}` : Lg('Tu identificador público es tu FAN #. Nadie ve tu correo.', 'Your public ID is your FAN #. Nobody sees your email.')}</p></div></div>
    <div class="cv2-hero-acc">${rol ? `<a class="btn pri" href="#admin-usuarios">${icono.escudo}<span>${Lg('Consola de administración', 'Admin console')}</span></a>` : ''}<a class="btn pri" href="#portal">${icono.analytics}<span>${Lg('Mi portal personal', 'My personal portal')}</span></a><a class="btn" href="#seguimiento">${icono.analytics}<span>${Lg('Seguimiento de ROI', 'ROI tracking')}</span></a><a class="btn" href="#panel">${Lg('Panel central', 'Main panel')}</a><button class="btn" type="button" data-cv2edit="1" aria-expanded="${!!U.cv2Edit}">${Lg('Editar perfil', 'Edit profile')}</button><button class="btn" data-salir="1" type="button">${Lg('Cerrar sesión', 'Log out')}</button></div>
  </section>
  ${U.cv2Edit ? editorPerfil(PF, fan, correo) : ''}
  ${panelCapital('cuenta')}
  <div class="cv2-kpis">${kpi(Lg('Pronósticos', 'Forecasts'), nf(D.n), `${nf(D.pend)} ${Lg('pendientes', 'pending')}`, icono.analytics)}${kpi(Lg('Acierto', 'Hit rate'), pc(acierto), ev ? `${D.ok}/${ev}` : Lg('sin evaluar', 'not evaluated'), icono.escudo, acierto == null ? '' : acierto >= 0.5 ? 'pos' : 'neg')}${kpi('Brier', D.brier == null ? '—' : nf(D.brier, 3), Lg('más bajo es mejor', 'lower is better'), icono.tactical)}${kpi(Lg('Días activos', 'Active days'), nf(D.dias), Lg('con al menos un registro', 'with at least one log'), icono.usuario)}</div>
  ${!hayDatos && !D.curva ? `<section class="cv2-graf cv2-g-full cv2-inicio">${ilusAcceso()}<div><h3>${Lg('Tu panel se arma solo', 'Your dashboard builds itself')}</h3><p class="cv2-sub">${Lg('Cuando registres pronósticos o cargues tu banca, acá aparecen tu actividad por semana, tus resultados, el acierto por tipo, tu calibración y la evolución de tu banca.', 'Once you log forecasts or set up your bankroll, your activity, results, hit rate by type, calibration and bankroll appear here.')}</p><div class="cv2-ctas cv2-izq"><a class="btn pri" href="#partidos">${Lg('Registrar un pronóstico', 'Log a forecast')}</a><a class="btn" href="#banca">${Lg('Abrir Mi banca', 'Open my bankroll')}</a><button class="btn" type="button" data-cv2ej="1">${Lg('Ver ejemplo', 'View example')}</button></div></div></section>` : `<div class="cv2-grafs">${g1}${g2}${g3}${g4}${g5}${g6}${g7}</div>`}
  <section class="cv2-prods" aria-label="${Lg('Tus productos', 'Your products')}">${prods.map(([k, n, s, h]) => `<a class="cv2-prod p-${k}" href="${h}"><span class="cv2-ico">${icono[k]}</span><div><b>${n}</b><small>${s}</small></div><span class="cv2-flecha" aria-hidden="true">›</span></a>`).join('')}</section>
  ${serv}
</div>`;
  }

  /* =================== Mi capital (FAVIO, 8-dic-2026 10:45 ART): capital, boletas, saldo y distribución a la vista =================== */
  /* Reusa los formularios de banca.js (data-bkform="cfg" y "reg"): pasan por los mismos bloqueos de plan.js y banca-control.js. */
  const hoyL = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const MONEDAS = ['ARS', 'USD', 'EUR', 'BRL', 'CLP', 'UYU', 'PYG', 'MXN', 'COP', 'PEN', 'u.'];
  const tieneCapital = (b) => b.inicial > 0 || b.reg.length > 0 || b.mov.length > 0;
  function panelCapital(donde) {
    const BK = A.banca; if (!BK) return '';
    const b = BK.leer(), M = BK.metricas(b), f = (v) => BK.fmtM(v, b), virt = b.modo === 'virtual';
    const pausa = b.lim && b.lim.pausaHasta && b.lim.pausaHasta >= hoyL();
    const aviso = U.bkAviso ? `<p class="alerta warn cv2-cap-av" role="status">${esc(U.bkAviso)}</p>` : '';
    const dondeG = real() && sesReal() ? Lg('Se guarda en tu cuenta y en este navegador.', 'Saved to your account and this browser.') : Lg('Se guarda en este navegador. Con cuenta real también queda en tu cuenta.', 'Saved in this browser. With a real account it is also saved to your account.');
    const cab = (sub) => `<header class="cv2-cap-h"><span class="cv2-ico">${icono.banca}</span><div><h2>${Lg('Mi capital', 'My capital')}${virt ? ` <span class="cv2-ej">${Lg('SIMULACIÓN', 'SIMULATION')}</span>` : ''}</h2><p class="cv2-sub">${sub}</p></div></header>`;
    if (!tieneCapital(b)) {
      return `<section class="cv2-cap cv2-cap-ini" id="mi-capital" aria-label="${Lg('Mi capital', 'My capital')}">${cab(Lg('Empezá en dos pasos. ', 'Start in two steps. ') + dondeG)}
  ${aviso}<form class="cv2-capf" data-bkform="cfg"><input type="hidden" name="modo" value="personal">
    <p class="cv2-paso"><b>1</b><span>${Lg('Cargá el capital con el que empezás', 'Enter your starting capital')}</span></p>
    <label>${Lg('Capital inicial', 'Starting capital')}<input name="inicial" type="number" min="1" step="0.01" inputmode="decimal" required placeholder="${Lg('Ej.: 100000', 'E.g. 1000')}"></label>
    <label>${Lg('Moneda', 'Currency')}<select name="moneda">${MONEDAS.map((m) => `<option ${m === (b.moneda || 'ARS') ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <button class="btn pri" type="submit">${Lg('Guardar mi capital', 'Save my capital')}</button></form>
  <p class="cv2-paso cv2-paso2"><b>2</b><span>${Lg('Después cargás cada boleta (importe, cuota y resultado) y el saldo se actualiza solo.', 'Then add each slip (amount, odds, result) and the balance updates itself.')}</span></p>
</section>`;
    }
    const tono = (v) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
    const kpi = (t, v, s, tn = '') => `<div class="cv2-kpi ${tn}"><div><small>${t}</small><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div></div>`;
    const kpis = `<div class="cv2-cap-k">${kpi(Lg('Capital inicial', 'Starting capital'), f(b.inicial), M.aportes || M.retiros ? Lg(`+ aportes ${f(M.aportes)} · retiros ${f(M.retiros)}`, `+ deposits ${f(M.aportes)} · withdrawals ${f(M.retiros)}`) : '')}
      ${kpi(Lg('Saldo actual', 'Current balance'), f(M.actual), Lg('capital + resultado', 'capital + result'), tono(M.neto))}
      ${kpi(Lg('Disponible', 'Available'), f(M.disp), Lg('saldo menos lo que está en juego', 'balance minus what is in play'))}
      ${kpi(Lg('En juego', 'In play'), f(M.expo), `${nf(M.pend)} ${M.pend === 1 ? Lg('boleta pendiente', 'pending slip') : Lg('boletas pendientes', 'pending slips')}`)}
      ${kpi(Lg('Resultado', 'Result'), (M.neto > 0 ? '+' : '') + f(M.neto), `${nf(M.gan)} ${M.gan === 1 ? Lg('ganada', 'won') : Lg('ganadas', 'won')} · ${nf(M.per)} ${M.per === 1 ? Lg('perdida', 'lost') : Lg('perdidas', 'lost')}`, tono(M.neto))}
      ${kpi('ROI', M.roi == null ? '—' : (M.roi > 0 ? '+' : '') + pc(M.roi, 1), M.imp ? Lg(`sobre ${f(M.imp)} apostado`, `on ${f(M.imp)} staked`) : Lg('sin boletas liquidadas', 'no settled slips'), tono(M.roi || 0))}</div>`;
    const ESTB = [['pendiente', Lg('Pendiente', 'Pending')], ['ganado', Lg('Ganada', 'Won')], ['perdido', Lg('Perdida', 'Lost')], ['anulado', Lg('Anulada (devuelta)', 'Void (refunded)')]];
    const form = pausa ? `<p class="alerta info">${Lg(`Pausa voluntaria activa hasta el ${esc(b.lim.pausaHasta)}. La carga de boletas vuelve después.`, `Voluntary break active until ${esc(b.lim.pausaHasta)}.`)}</p>` : `<form class="cv2-capf cv2-bol" data-bkform="reg">
      <input type="hidden" name="categoria" value="${Lg('Otro', 'Other')}"><input type="hidden" name="acontecimiento" value=""><input type="hidden" name="competicion" value=""><input type="hidden" name="prob" value=""><input type="hidden" name="modoImp" value="fijo"><input type="hidden" name="nota" value="">
      <label class="cv2-bol-p">${Lg('Boleta o partido', 'Slip or match')}<input name="partido" required maxlength="120" placeholder="${Lg('Ej.: Boca-River o combinada de 3', 'E.g. match or 3-leg multiple')}"></label>
      <label>${Lg('Importe', 'Amount')}<input name="importe" type="number" min="0.01" step="0.01" inputmode="decimal" required></label>
      <label>${Lg('Cuota', 'Odds')}<input name="cuota" type="number" min="1.01" step="0.01" inputmode="decimal" required></label>
      <label>${Lg('Estado', 'Status')}<select name="estado">${ESTB.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label>${Lg('Fecha', 'Date')}<input name="fecha" type="date" value="${hoyL()}" required></label>
      <label class="cv2-chk"><input type="checkbox" name="conjunto"> ${Lg('Combinada', 'Multiple')}</label>
      <button class="btn pri" type="submit">${Lg('Agregar boleta', 'Add slip')}</button></form>`;
    const bolOn = !!(U.bol && U.bol.est === 'rev');
    const carga = pausa || !A.boleta ? form : A.boleta.bloque() + `<details class="cv2-mano" data-cv2mano="1" ${U.cv2Mano ? 'open' : ''}><summary>${Lg('O cargala a mano', 'Or add it manually')}</summary>${form}</details>`;
    const ult = M.R.slice().reverse().slice(0, donde === 'banca' ? 5 : 6);
    const lista = ult.length ? `<ul class="cv2-bols">${ult.map((r) => { const g = BK.liquidado(r) ? BK.ganancia(r) : null;
      return `<li class="e-${r.estado}"><div class="cv2-bols-a"><b>${esc(r.partido || '—')}</b><small>${esc(r.fecha || '')} · ${Lg('cuota', 'odds')} ${nf(r.cuota, 2)} · ${f(r.importe)}${r.conjunto ? ' · ' + Lg('combinada', 'multiple') : ''}</small></div>
        <select data-bkest="${esc(r.t)}" aria-label="${Lg('Resultado de', 'Result of')} ${esc(r.partido || '')}">${[...ESTB, ['parcial', Lg('Parcial', 'Partial')]].map(([k, l]) => `<option value="${k}" ${r.estado === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <span class="cv2-bols-g ${g == null ? '' : g >= 0 ? 'pos' : 'neg'}">${g == null ? (r.estado === 'pendiente' ? Lg('en juego', 'in play') : '—') : (g > 0 ? '+' : '') + f(g)}</span></li>`; }).join('')}</ul>` : `<p class="cv2-sub">${Lg('Todavía no cargaste boletas. Cargá la primera arriba.', 'No slips yet. Add the first one above.')}</p>`;
    const pie = `<div class="cv2-ctas cv2-izq">${donde === 'banca' ? '' : `<a class="btn" href="#banca">${Lg('Ver todo en Mi banca', 'Open my bankroll')}</a>`}<a class="btn" href="#seguimiento">${icono.analytics}<span>${Lg('Seguimiento de ROI', 'ROI tracking')}</span></a>${donde === 'banca' ? '' : `<a class="btn" href="#banca" data-cv2capcfg="1">${Lg('Cambiar capital o aportes', 'Change capital or deposits')}</a>`}</div>`;
    if (donde === 'banca') {
      return `<section class="cv2-cap cv2-cap-b" id="mi-capital">${cab(Lg(`Saldo <b>${f(M.actual)}</b> · disponible <b>${f(M.disp)}</b> · en juego <b>${f(M.expo)}</b>. `, `Balance <b>${f(M.actual)}</b> · available <b>${f(M.disp)}</b> · in play <b>${f(M.expo)}</b>. `) + dondeG)}${aviso}
  <h3 class="cv2-cap-t">${Lg('Cargar una boleta', 'Add a slip')}</h3>${carga}<h3 class="cv2-cap-t">${Lg('Últimas boletas', 'Latest slips')}</h3>${lista}${pie}</section>`;
    }
    const dist = dona([{t: Lg('Disponible', 'Available'), v: Math.max(0, M.disp), c: PAL[0]}, {t: Lg('En juego', 'In play'), v: M.expo, c: PAL[1]}], pc(M.actual > 0 ? M.expo / M.actual : null), Lg('en juego', 'in play'));
    const gp = barrasH([{t: Lg('Ganancias', 'Gains'), v: M.bruG, max: Math.max(M.bruG, M.bruP, 1), c: EST.ok, txt: '+' + f(M.bruG)}, {t: Lg('Pérdidas', 'Losses'), v: M.bruP, max: Math.max(M.bruG, M.bruP, 1), c: EST.err, txt: '−' + f(M.bruP)}, {t: Lg('Neto', 'Net'), v: Math.abs(M.neto), max: Math.max(M.bruG, M.bruP, 1), c: M.neto >= 0 ? EST.ok : EST.err, txt: (M.neto > 0 ? '+' : M.neto < 0 ? '−' : '') + f(Math.abs(M.neto))}]);
    const cv = M.curva.length > 1 ? M.curva.map((x, i) => ({t: x.f ? x.f.slice(5).split('-').reverse().join('/') : Lg('inicio', 'start'), v: x.c, tt: `${x.f || Lg('inicio', 'start')}: ${f(x.c)}`})) : null;
    const g1 = tarjeta(Lg('Cómo está tu capital', 'Your capital split'), Lg('Disponible y en juego (boletas pendientes)', 'Available and in play (pending slips)'), dist);
    const g2 = tarjeta(Lg('Ganancias y pérdidas', 'Gains and losses'), Lg('Sobre boletas liquidadas', 'On settled slips'), gp);
    const g3 = tarjeta(Lg('Evolución del saldo', 'Balance over time'), Lg('Después de cada boleta liquidada, aporte o retiro', 'After each settled slip, deposit or withdrawal'),
      cv && cv.length > 2 ? adapt(linea, cv, {color: PAL[0], cero: false, fmt: (v) => f(v)}) + tablaDe([Lg('Fecha', 'Date'), Lg('Saldo', 'Balance')], cv.map((x) => [x.t, f(x.v)])) : vacio(Lg('La curva aparece con la segunda boleta liquidada.', 'The curve appears after the second settled slip.')), false, 'cv2-g-ancho');
    return `<section class="cv2-cap" id="mi-capital" aria-label="${Lg('Mi capital', 'My capital')}">${cab(dondeG)}${aviso}${kpis}
  <div class="cv2-cap-g">${g1}${g2}${g3}</div>
  <div class="cv2-cap-2${bolOn ? ' bol-on' : ''}"><div><h3 class="cv2-cap-t">${Lg('Cargar una boleta', 'Add a slip')}</h3>${carga}</div><div><h3 class="cv2-cap-t">${Lg('Últimas boletas', 'Latest slips')}</h3>${lista}</div></div>${pie}</section>`;
  }
  /* acceso evidente: botón "Mi capital" en el encabezado, entradas en el menú lateral y aviso en Inicio */
  function accesoCapital(v) {
    const BK = A.banca, b = BK ? BK.leer() : null, M = b && tieneCapital(b) ? BK.metricas(b) : null;
    const marca = document.querySelector('header.top .marca');
    if (marca) {
      let a = marca.querySelector('.cv2-capbtn');
      if (!a) { a = document.createElement('a'); a.className = 'cv2-capbtn'; a.href = '#cuenta'; const m = marca.querySelector('#btnModo'); marca.insertBefore(a, m || null); marca.classList.add('cv2-hcap'); }
      const txt = M ? BK.fmtM(M.actual, b) : Lg('Cargar', 'Set up');
      a.innerHTML = `${icono.banca}<span class="cv2-capbtn-t"><small>${Lg('Mi capital', 'My capital')}</small><b>${esc(txt)}</b></span>`;
      a.setAttribute('aria-label', Lg('Mi capital', 'My capital') + (M ? ': ' + txt : ''));
      a.toggleAttribute('aria-current', v === 'cuenta' && !/admin/.test(location.hash));
    }
    const side = document.querySelector('#side nav');
    if (side && !side.querySelector('[href="#cuenta"]')) {
      const ref = side.querySelector('[href="#analisis"]');
      const it = (h, t, ico) => `<a class="it" href="#${h}">${ico.replace('width="22" height="22"', 'width="20" height="20"')}<span>${t}</span></a>`;
      const html = it('cuenta', Lg('Mi capital y cuenta', 'My capital & account'), icono.banca) + it('banca', Lg('Mi banca (boletas)', 'My bankroll (slips)'), icono.banca) + it('seguimiento', Lg('Seguimiento de ROI', 'ROI tracking'), icono.analytics);
      if (ref) ref.insertAdjacentHTML('beforebegin', html); else side.insertAdjacentHTML('afterbegin', html);
    }
    const menu = document.getElementById('menu');
    if (menu && !menu.querySelector('[href="#cuenta"]')) menu.insertAdjacentHTML('beforeend', `<a href="#cuenta">${icono.banca.replace('width="22" height="22"', 'width="20" height="20"')}<span>${Lg('Mi capital', 'My capital')}</span></a>`);
    if (v === 'inicio') {
      const app = document.getElementById('app');
      if (app && !app.querySelector('.cv2-capini')) app.insertAdjacentHTML('afterbegin', `<a class="cv2-capini" href="#cuenta"><span class="cv2-ico">${icono.banca}</span><span><b>${Lg('Mi capital', 'My capital')}${M ? ': ' + esc(BK.fmtM(M.actual, b)) : ''}</b><small>${M ? Lg(`Disponible ${esc(BK.fmtM(M.disp, b))} · en juego ${esc(BK.fmtM(M.expo, b))} · resultado ${esc(BK.fmtM(M.neto, b))}`, `Available ${esc(BK.fmtM(M.disp, b))} · in play ${esc(BK.fmtM(M.expo, b))}`) : Lg('Cargá tu capital y tus boletas, y seguí tu saldo y tu ROI.', 'Set up your capital and slips, and track your balance and ROI.')}</small></span><span class="cv2-flecha" aria-hidden="true">›</span></a>`);
    }
    if (v === 'banca' && !location.hash.replace('#', '').split('-')[1]) {
      const app = document.getElementById('app'), ya = app && app.querySelector('#mi-capital');
      if (app && !ya && !app.querySelector('.cv2-puerta')) { const ancla = app.querySelector('.akg'); const h = `<div class="cv2 cv2-capw">${panelCapital('banca')}</div>`; if (ancla) ancla.insertAdjacentHTML('beforebegin', h); }
    }
  }

  /* =================== consola: usuarios (administrador) =================== */
  const AD = {d: null, us: null, au: null, j: null, jerr: null, seg: null, segErr: null, err: null, cargando: false, pedido: 0, msg: null};
  async function rpc(fn, cuerpo = {}) { return CU().rest('rpc/' + fn, {metodo: 'POST', cuerpo}); }
  async function cargarAdmin(forzar) {
    if (!real() || !sesReal() || AD.cargando || (!forzar && AD.pedido && Date.now() - AD.pedido < 60000)) return;
    AD.cargando = true; AD.pedido = Date.now(); AD.err = null;
    try { const [d, us, au] = await Promise.all([rpc('admin_resumen'), rpc('admin_usuarios', {p_busca: '', p_limite: 300}), rpc('admin_auditoria', {p_limite: 12})]); AD.d = d; AD.us = us || []; AD.au = au || [];
      try { AD.seg = await rpc('admin_seguridad', {p_dias: 7}); AD.segErr = null; } catch (e3) { AD.seg = null; AD.segErr = /admin_seguridad|function|404|PGRST202/i.test(String(e3.message) + (e3.code || '') + (e3.status || '')) ? 'sin_sql' : String(e3.message || e3); }
      try { AD.j = await rpc('admin_juego'); AD.jerr = null; } catch (e2) { AD.j = null; AD.jerr = /admin_juego|function|404|PGRST202/i.test(String(e2.message) + (e2.code || '') + (e2.status || '')) ? 'sin_sql' : String(e2.message || e2); } }
    catch (e) { AD.err = /admin_resumen|function|404|PGRST202/i.test(String(e.message) + (e.code || '') + (e.status || '')) ? 'sin_sql' : /permiso|permission|42501|solo admin/i.test(String(e.message) + (e.code || '')) ? 'sin_rol' : String(e.message || e); }
    AD.cargando = false; if (location.hash.startsWith('#admin-usuarios')) A.rerender();
  }
  /* ---- qué juegan los usuarios (admin_juego, SQL 005) ---- */
  function ejemploJuego() {
    let s = 11; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const comps = ['Liga Profesional', 'Premier League', 'LaLiga', 'Serie A', 'Brasileirão', 'Champions League'];
    const por_fan = Array.from({length: 38}, (_, i) => { const reg = 3 + Math.floor(rnd() * 60), ap = reg * (800 + Math.floor(rnd() * 2500)), neto = Math.round(ap * (rnd() * 0.5 - 0.22)), g = Math.round(reg * (0.35 + rnd() * 0.3));
      return {fan_id: 'FAN #' + String(100000 + Math.floor(rnd() * 899999)), registros: reg, pendientes: Math.floor(rnd() * 4), apostado: ap, neto, ganados: g, perdidos: Math.max(0, reg - g - 2), ultimo: new Date(Date.now() - Math.floor(rnd() * 9) * DIA).toISOString().slice(0, 10), competicion: comps[Math.floor(rnd() * comps.length)], cuota_media: +(1.5 + rnd() * 1.6).toFixed(2)}; }).sort((a, b) => b.registros - a.registros);
    const por_dia = Array.from({length: 30}, (_, i) => ({d: new Date(Date.now() - (29 - i) * DIA).toISOString().slice(0, 10), n: Math.round(20 + i * 1.6 + 14 * Math.sin(i / 2.6) + rnd() * 8), neto: Math.round((rnd() - 0.45) * 40000)}));
    const sum = (k) => por_fan.reduce((t, f) => t + f[k], 0);
    return {usuarios: por_fan.length, registros: sum('registros'), pendientes: sum('pendientes'), apostado: sum('apostado'), neto: sum('neto'), ganados: sum('ganados'), perdidos: sum('perdidos'), por_dia, por_fan,
      moneda: 'ARS', competiciones: comps.map((t, i) => ({t, n: 260 - i * 38, liq: 240 - i * 35, g: Math.round((240 - i * 35) * (0.42 + rnd() * 0.2))})),
      cuotas: [['<1,50', 310, 220], ['1,50–1,99', 420, 230], ['2,00–2,99', 280, 110], ['3,00–4,99', 120, 30], ['5,00+', 40, 5]].map(([t, n, g]) => ({t, n, g}))};
  }
  function seccionJuego(ej) {
    const J = ej ? ejemploJuego() : AD.j;
    const cab = `<header><h3>${Lg('Qué juegan los usuarios', 'What users play')}</h3>${marcaEj(ej)}</header><p class="cv2-sub">${Lg('Sale de Mi banca de cada cuenta, solo en cantidades agregadas: competiciones, cuotas y acierto. Por FAN # se ven cantidades, nunca importes ni el correo; los importes van sumados por moneda y solo con 3 o más personas en esa moneda.', 'From each account\'s bankroll: competitions, odds, result and ROI, overall and by FAN #. Email is never shown.')}</p>`;
    if (!J) return `<section class="cv2-graf cv2-g-full cv2-juego" id="cv2-s-juego">${cab}${vacio(AD.jerr === 'sin_sql' ? Lg('Falta activar 005_banca_usuario.sql en el servidor para ver qué juegan los usuarios.', 'Run 005_banca_usuario.sql on the server first.') : real() ? Lg('Todavía no hay registros de banca guardados en cuentas.', 'No bankroll records saved in accounts yet.') : Lg('En la demostración no hay usuarios reales. Tocá "Ver ejemplo".', 'No real users in the demo. Tap "View example".'))}</section>`;
    const liq = (J.ganados || 0) + (J.perdidos || 0), roi = J.apostado ? J.neto / J.apostado : null, acF = (f) => { const l = (f.ganados || 0) + (f.perdidos || 0); return l ? f.ganados / l : null; }, enGan = (J.por_fan || []).filter((f) => acF(f) != null && acF(f) >= 0.5).length;
    const mini = (t, v, tono = '') => `<div class="cv2-mini ${tono}"><small>${t}</small><b>${v}</b></div>`;
    const ton = (v) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
    const puntos = (J.por_fan || []).map((f) => ({c: acF(f) == null ? '#7EEBFF' : acF(f) >= 0.5 ? '#19ABC4' : '#8F7BEA', s: Math.sqrt(f.registros || 1) / 3}));
    const dia = (J.por_dia || []).map((x) => { const f = new Date(x.d + 'T12:00:00'); const t = f.toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit'}); return {t, v: x.n, tt: `${t}: ${nf(x.n)} ${Lg('registros', 'records')}`}; });
    const comps = (J.competiciones || []).map((c) => ({t: esc(c.t), v: c.n, txt: `${nf(c.n)} · ${c.liq ? nf(100 * c.g / c.liq, 0) + '% ' + Lg('acierto', 'hit') : '—'}`, c: PAL[0]}));
    const cuotas = (J.cuotas || []).map((c) => ({t: esc(c.t), v: c.n, txt: `${nf(c.n)} · ${c.n ? nf(100 * c.g / c.n, 0) : '—'}% ${Lg('acierto', 'hit')}`, c: PAL[2]}));
    const F = J.por_fan || [];
    const tabla = F.length ? `<div class="scroll"><table class="t cv2-tu cv2-tj"><thead><tr><th scope="col">FAN #</th><th scope="col">${Lg('Registros', 'Records')}</th><th scope="col">${Lg('Acierto', 'Hit rate')}</th><th scope="col">${Lg('Cuota media', 'Avg odds')}</th><th scope="col">${Lg('Juega más', 'Plays most')}</th></tr></thead><tbody>${F.slice(0, U.cv2JTodo ? 300 : 15).map((f) => { const l = (f.ganados || 0) + (f.perdidos || 0);
      return `<tr><td data-l="FAN #"><span class="cv2-tu-id">${avatar(f.fan_id, 28)}<span><b>${esc(f.fan_id)}</b><small>${f.ultimo ? fecC(f.ultimo + 'T12:00:00') : ''}</small></span></span></td><td data-l="${Lg('Registros', 'Records')}">${nf(f.registros)}${f.pendientes ? ` <small class="cv2-sub">(${nf(f.pendientes)} ${Lg('pend.', 'pend.')})</small>` : ''}</td><td data-l="${Lg('Acierto', 'Hit rate')}">${l ? nf(100 * f.ganados / l, 0) + '%' : '—'}</td><td data-l="${Lg('Cuota media', 'Avg odds')}">${f.cuota_media == null ? '—' : nf(f.cuota_media, 2)}</td><td data-l="${Lg('Juega más', 'Plays most')}">${esc(f.competicion || '—')}</td></tr>`; }).join('')}</tbody></table></div>` : '';
    return `<section class="cv2-graf cv2-g-full cv2-juego" id="cv2-s-juego">${cab}
    <div class="cv2-minis">${mini(Lg('Usuarios con banca', 'Users with bankroll'), nf(J.usuarios))}${mini(Lg('Registros', 'Records'), nf(J.registros))}${J.apostado != null ? mini(Lg('Importe registrado', 'Recorded amount') + (J.moneda ? ' · ' + esc(J.moneda) : ''), nf(J.apostado)) + mini(Lg('Resultado', 'Result'), (J.neto > 0 ? '+' : '') + nf(J.neto), ton(J.neto)) + mini('ROI', roi == null ? '—' : (roi > 0 ? '+' : '') + nf(100 * roi, 1) + '%', ton(roi)) : ''}${(J.por_moneda || []).length && J.apostado == null ? (J.por_moneda || []).map((m) => mini(Lg('Importe registrado', 'Recorded amount') + ' · ' + esc(m.moneda), nf(m.imp) + ' · ' + (m.neto > 0 ? '+' : '') + nf(m.neto), ton(m.neto))).join('') : ''}${mini(Lg('Acierto', 'Hit rate'), liq ? nf(100 * J.ganados / liq, 0) + '%' : '—')}</div>
    <div class="cv2-grafs cv2-jg">
      <div class="cv2-graf cv2-neo"><header><h3>${Lg('Esfera de usuarios', 'User sphere')}</h3></header><p class="cv2-sub">${Lg('Cada punto es un FAN #: cian con acierto del 50 % o más, violeta por debajo; más grande, más registros. Sin importes por persona.', 'Each dot is a FAN #: green in profit, red in loss; bigger means more records.')}</p>${esfera(puntos, Lg(`${puntos.length} usuarios, ${enGan} con acierto ≥ 50 %`, `${puntos.length} users, ${enGan} in profit`))}<p class="cv2-leyl"><span><i style="background:#19ABC4"></i>${Lg('Acierto ≥ 50 %', 'Hit ≥ 50%')}: <b>${nf(enGan)}</b></span><span><i style="background:#8F7BEA"></i>${Lg('Acierto < 50 %', 'Hit < 50%')}: <b>${nf(F.filter((f) => acF(f) != null && acF(f) < 0.5).length)}</b></span></p></div>
      <div class="cv2-graf cv2-neo"><header><h3>${Lg('Anillos de rendimiento', 'Performance rings')}</h3></header><p class="cv2-sub">${Lg('Comunidad completa', 'Whole community')}</p>${anillos([{t: Lg('Acierto', 'Hit rate'), v: liq ? J.ganados / liq : 0, c: '#00E5FF', txt: liq ? nf(100 * J.ganados / liq, 0) + '%' : '—'}, {t: Lg('Usuarios con acierto ≥ 50 %', 'Users with hit ≥ 50%'), v: F.length ? enGan / F.length : 0, c: '#19ABC4', txt: F.length ? nf(100 * enGan / F.length, 0) + '%' : '—'}, {t: Lg('Liquidados', 'Settled'), v: J.registros ? liq / J.registros : 0, c: '#8F7BEA', txt: J.registros ? nf(100 * liq / J.registros, 0) + '%' : '—'}], liq ? nf(100 * J.ganados / liq, 0) + '%' : '—', Lg('acierto', 'hit rate'))}</div>
      <div class="cv2-graf cv2-neo cv2-g-ancho"><header><h3>${Lg('Registros por día', 'Records per day')}</h3></header><p class="cv2-sub">${Lg('Últimos 30 días', 'Last 30 days')}</p>${dia.length > 1 ? adapt(linea, dia, {color: '#00E5FF'}) : vacio('—')}</div>
      <div class="cv2-graf"><header><h3>${Lg('Competiciones más jugadas', 'Most played competitions')}</h3></header>${comps.length ? barrasH(comps) : vacio('—')}</div>
      <div class="cv2-graf"><header><h3>${Lg('Cuotas que eligen', 'Odds they pick')}</h3></header><p class="cv2-sub">${Lg('Cantidad y acierto por tramo', 'Count and hit rate by band')}</p>${cuotas.length ? barrasH(cuotas) : vacio('—')}</div>
    </div>
    <h3 class="cv2-h3t">${Lg('Por FAN #', 'By FAN #')}</h3>${tabla || vacio('—')}${F.length > 15 ? `<div class="cv2-ctas"><button class="btn" type="button" data-cv2jtodo="${U.cv2JTodo ? 0 : 1}">${U.cv2JTodo ? Lg('Ver menos', 'Show less') : Lg(`Ver los ${F.length} usuarios`, `Show all ${F.length} users`)}</button></div>` : ''}</section>`;
  }
  function ejemploAdmin() {
    const dias = (n, f) => Array.from({length: n}, (_, i) => { const d = new Date(Date.now() - (n - 1 - i) * DIA); return {d: d.toISOString().slice(0, 10), n: f(i)}; });
    const al = [1, 0, 2, 1, 3, 2, 0, 4, 2, 3, 5, 2, 1, 6, 3, 4, 2, 5, 7, 3, 4, 6, 2, 8, 5, 6, 4, 9, 7, 6];
    return {d: {total: 129, altas_7: 41, activos_7: 37, pron_total: 1864, suspendidos: 1, altas_dia: dias(30, (i) => al[i]), pron_dia: dias(30, (i) => 30 + Math.round(25 * Math.sin(i / 3) + i * 2.2)),
      roles: [{rol: 'usuario', n: 124}, {rol: 'analista_interno', n: 2}, {rol: 'moderador', n: 2}, {rol: 'admin', n: 1}],
      uso: [{ruta: 'partido', n: 812}, {ruta: 'partidos', n: 640}, {ruta: 'portada', n: 455}, {ruta: 'banca', n: 211}, {ruta: 'tactical', n: 176}, {ruta: 'creator', n: 133}, {ruta: 'cuenta', n: 98}, {ruta: 'scouting', n: 74}]},
    us: [['FAN #004211', 'Analista', 'admin', 'activo', 96], ['FAN #318840', 'Observador', 'usuario', 'activo', 41], ['FAN #552019', 'Observador', 'moderador', 'activo', 23], ['FAN #090375', 'Observador', 'usuario', 'suspendido', 3], ['FAN #771602', 'Observador', 'usuario', 'activo', 12], ['FAN #260948', 'Observador', 'analista_interno', 'activo', 58]]
      .map(([fan_id, nivel, rol, estado, pronosticos], i) => ({fan_id, nivel, rol, estado, pronosticos, alta: new Date(Date.now() - (i * 5 + 2) * DIA).toISOString(), ultimo: new Date(Date.now() - i * DIA).toISOString()})),
    au: [{fecha: new Date().toISOString(), actor: 'FAN #004211', accion: 'rol', objetivo: 'FAN #552019 → moderador', motivo: Lg('Modera la prueba de votos', 'Moderates the vote test')}]};
  }
  const ROLES = () => ({usuario: Lg('Usuario', 'User'), analista_interno: Lg('Analista interno', 'Internal analyst'), moderador: Lg('Moderador', 'Moderator'), admin: Lg('Administrador', 'Administrator')});
  function tabsAdmin() {
    const T = [['', 'AnalyticData', Lg('Central', 'Central'), '#22D3EE'], ['analytics', 'AD Analytics', Lg('Estadísticas', 'Statistics'), '#3B82F6'], ['tactical', 'AD Tactical', Lg('Táctica', 'Tactics'), '#22C55E'], ['creator', 'AD Creator Studio', Lg('Video', 'Video'), '#8B5CF6'], ['usuarios', Lg('Usuarios', 'Users'), Lg('Cuentas y roles', 'Accounts and roles'), '#00E5FF']];
    return `<nav class="adx-tabs" aria-label="${Lg('Divisiones', 'Divisions')}">${T.map(([k, t, s, c]) => `<a href="#admin${k ? '-' + k : ''}" style="--dc:${c}" ${k === 'usuarios' ? 'aria-current="page"' : ''}><b>${t}</b><span>${s}</span></a>`).join('')}</nav>`;
  }
  function reclamar() {
    const sr = sesReal();
    if (!real() || !sr) return `<div class="cv2 cv2-adm">${migas(Lg('Sección', 'Section'))}<div class="cv2-centro"><h1>${Lg('Sección no disponible', 'Section not available')}</h1><p class="cv2-sub">${Lg('Esta sección no existe o tu cuenta no tiene acceso.', 'This section does not exist or your account has no access.')}</p><a class="btn pri" href="#cuenta">${Lg('Ir a Mi cuenta', 'Go to my account')}</a></div></div>`;
    if (sr.rol) return `<div class="cv2 cv2-adm">${migas(Lg('Administración', 'Admin'))}<div class="cv2-centro"><h1>${Lg('Ya sos administrador', 'You are already an admin')}</h1><a class="btn pri" href="#admin-usuarios">${Lg('Abrir la consola', 'Open the console')}</a></div></div>`;
    return `<div class="cv2 cv2-adm">${migas(Lg('Usuarios', 'Users'))}<div class="cv2-centro">${ilusAdmin()}<h1>${Lg('Tu cuenta no es de administrador', 'Your account is not an admin')}</h1><p class="cv2-sub">${Lg('Si sos la primera persona del equipo y todavía no hay ningún administrador, podés reclamar la administración inicial. Después, solo un administrador puede dar roles.', 'If no admin exists yet, you can claim initial administration. Afterwards only an admin can grant roles.')}</p>${AD.msg ? `<p class="alerta info" role="status">${esc(AD.msg)}</p>` : ''}<div class="cv2-ctas"><button class="btn pri" type="button" data-cv2rec="1">${Lg('Reclamar administración inicial', 'Claim initial admin')}</button><button class="btn" type="button" data-cv2eja="1">${Lg('Ver ejemplo', 'View example')}</button></div></div></div>`;
  }
  function consolaUsuarios() {
    const sr = sesReal(), ej = !!U.cv2EjA;
    let aviso = '', X = null;
    if (real()) {
      if (!sr) return `<div class="cv2 cv2-adm">${migas(Lg('Sección', 'Section'))}<div class="cv2-centro"><h1>${Lg('Sección no disponible', 'Section not available')}</h1><p class="cv2-sub">${Lg('Esta sección no existe o tu cuenta no tiene acceso.', 'This section does not exist or your account has no access.')}</p><a class="btn pri" href="#cuenta">${Lg('Ir a Mi cuenta', 'Go to my account')}</a></div></div>`;
      if (!sr.rol) return `<div class="cv2 cv2-adm">${migas(Lg('Sección', 'Section'))}<div class="cv2-centro"><h1>${Lg('Sección no disponible', 'Section not available')}</h1><p class="cv2-sub">${Lg('Esta sección no existe o tu cuenta no tiene acceso.', 'This section does not exist or your account has no access.')}</p><a class="btn pri" href="#cuenta">${Lg('Ir a Mi cuenta', 'Go to my account')}</a></div></div>`;
      if (!ej) { cargarAdmin(); X = AD.d ? {d: AD.d, us: AD.us, au: AD.au} : null;
        if (AD.err === 'sin_sql') aviso = `<p class="alerta warn" role="status">${Lg('Falta activar las funciones de administración en el servidor (archivo 004_admin_usuarios.sql). Mientras tanto se ve "—".', 'Admin functions are not enabled on the server yet (004_admin_usuarios.sql).')}</p>`;
        else if (AD.err === 'sin_rol') aviso = `<p class="alerta err" role="alert">${Lg('El servidor dice que tu cuenta no tiene permiso de administrador.', 'The server says your account is not an admin.')}</p>`;
        else if (AD.err) aviso = `<p class="alerta err" role="alert">${esc(AD.err)}</p>`;
        else if (AD.cargando && !X) aviso = `<p class="cv2-sub" role="status">${Lg('Cargando datos del servidor…', 'Loading server data…')}</p>`; }
    } else if (!ej) aviso = `<p class="alerta info" role="status">${Lg('Demostración: esta copia no llega al servidor, así que no hay usuarios reales para mostrar ("—"). Con "Ver ejemplo" se ve el diseño con datos inventados y rotulados.', 'Demo: this copy cannot reach the server, so there are no real users ("—"). "View example" shows the design with labelled made-up data.')}</p>`;
    if (ej) X = ejemploAdmin();
    const d = X && X.d || {}, us = (X && X.us) || [], au = (X && X.au) || [];
    const kpi = (t, v, s, ico, tono = '') => `<div class="cv2-kpi ${tono}"><span class="cv2-ico">${ico}</span><div><small>${t}</small><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div></div>`;
    const corta = (s) => { const f = new Date(s + 'T12:00:00'); return isNaN(f) ? s : f.toLocaleDateString(LOC(), {day: '2-digit', month: '2-digit'}); };
    const altas = (d.altas_dia || []).map((x) => ({t: corta(x.d), v: x.n, tt: `${corta(x.d)}: ${nf(x.n)} ${Lg('altas', 'sign-ups')}`}));
    const pron = (d.pron_dia || []).map((x) => ({t: corta(x.d), v: x.n, tt: `${corta(x.d)}: ${nf(x.n)} ${Lg('pronósticos', 'forecasts')}`}));
    const RL = ROLES(), cR = {usuario: PAL[0], analista_interno: PAL[3], moderador: PAL[1], admin: PAL[2]};
    const roles = (d.roles || []).map((r) => ({t: RL[r.rol] || r.rol, v: r.n, c: cR[r.rol] || PAL[0]}));
    const uso = (d.uso || []).map((u) => ({t: '#' + u.ruta, v: u.n}));
    const q = (U.cv2Bus || '').toLowerCase(), fr = U.cv2Rol || '';
    const filas = us.filter((u) => (!q || u.fan_id.toLowerCase().includes(q)) && (!fr || (u.rol || 'usuario') === fr));
    const g = [
      tarjeta(Lg('Altas por día', 'Sign-ups per day'), Lg('Últimos 30 días', 'Last 30 days'), altas.length ? adapt(barrasV, altas, {color: PAL[0]}) + tablaDe([Lg('Día', 'Day'), Lg('Altas', 'Sign-ups')], altas.map((x) => [x.t, nf(x.v)])) : vacio(Lg('Sin datos de altas.', 'No sign-up data.')), ej, 'cv2-g-ancho'),
      tarjeta(Lg('Roles', 'Roles'), Lg('Cuentas por permiso', 'Accounts by permission'), roles.length ? dona(roles, nf(roles.reduce((s, r) => s + r.v, 0)), Lg('cuentas', 'accounts')) : vacio('—'), ej),
      tarjeta(Lg('Uso por sección', 'Usage by section'), Lg('Visitas anónimas de los últimos 7 días (sin datos personales)', 'Anonymous visits, last 7 days'), uso.length ? barrasH(uso, PAL[1]) : vacio(Lg('Sin visitas contadas.', 'No visits counted.')), ej),
      tarjeta(Lg('Pronósticos sellados por día', 'Sealed forecasts per day'), Lg('Actividad real de los usuarios, últimos 30 días', 'Real user activity, last 30 days'), pron.length > 1 ? adapt(linea, pron, {color: PAL[2]}) + tablaDe([Lg('Día', 'Day'), Lg('Pronósticos', 'Forecasts')], pron.map((x) => [x.t, nf(x.v)])) : vacio(Lg('Sin pronósticos en el servidor.', 'No forecasts on the server.')), ej, 'cv2-g-ancho')];
    const sel = (u) => `<select data-cv2rol="${esc(u.fan_id)}" aria-label="${Lg('Rol de', 'Role of')} ${esc(u.fan_id)}" ${ej ? 'disabled' : ''}>${Object.entries(RL).map(([k, t]) => `<option value="${k}" ${(u.rol || 'usuario') === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    const tabla = us.length ? `<div class="cv2-filtros"><label class="cv2-bus"><span class="vh">${Lg('Buscar FAN #', 'Search FAN #')}</span><input type="search" data-cv2bus="1" placeholder="${Lg('Buscar FAN #…', 'Search FAN #…')}" value="${esc(U.cv2Bus || '')}"></label>
      <label><span class="vh">${Lg('Filtrar por rol', 'Filter by role')}</span><select data-cv2frol="1"><option value="">${Lg('Todos los roles', 'All roles')}</option>${Object.entries(RL).map(([k, t]) => `<option value="${k}" ${fr === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><span class="cv2-sub">${nf(filas.length)} / ${nf(us.length)}</span></div>
      <div class="scroll"><table class="t cv2-tu"><thead><tr><th scope="col">${Lg('Usuario', 'User')}</th><th scope="col">${Lg('Alta', 'Joined')}</th><th scope="col">${Lg('Pronósticos', 'Forecasts')}</th><th scope="col">${Lg('Último', 'Last')}</th><th scope="col">${Lg('Estado', 'Status')}</th><th scope="col">${Lg('Rol', 'Role')}</th></tr></thead><tbody>
      ${filas.slice(0, 200).map((u) => `<tr><td data-l="${Lg('Usuario', 'User')}"><span class="cv2-tu-id">${avatar(u.fan_id, 32)}<span><b>${esc(u.fan_id)}</b><small>${esc(u.nivel || '')}</small></span></span></td><td data-l="${Lg('Alta', 'Joined')}">${fecC(u.alta)}</td><td data-l="${Lg('Pronósticos', 'Forecasts')}">${nf(u.pronosticos)}</td><td data-l="${Lg('Último', 'Last')}">${u.ultimo ? fecC(u.ultimo) : '—'}</td><td data-l="${Lg('Estado', 'Status')}"><span class="cv2-est ${u.estado === 'activo' ? 'ok' : 'err'}">${u.estado === 'activo' ? '● ' + Lg('Activo', 'Active') : '■ ' + Lg('Suspendido', 'Suspended')}</span>${ej ? '' : ` <button class="lnk" type="button" data-cv2est="${esc(u.fan_id)}" data-a="${u.estado === 'activo' ? 'suspendido' : 'activo'}">${u.estado === 'activo' ? Lg('Suspender', 'Suspend') : Lg('Reactivar', 'Reactivate')}</button>`}</td><td data-l="${Lg('Rol', 'Role')}">${sel(u)}</td></tr>`).join('')}</tbody></table></div>`
      : vacio(Lg('No hay usuarios para mostrar.', 'No users to show.'));
    const audit = au.length ? `<ul class="cv2-au">${au.map((a) => `<li><span class="cv2-ico">${icono.escudo}</span><div><b>${esc(a.accion)} · ${esc(a.objetivo || '')}</b><small>${fecC(a.fecha)} · ${esc(a.actor || '')} · ${esc(a.motivo || '')}</small></div></li>`).join('')}</ul>` : `<p class="cv2-sub">${Lg('Sin cambios registrados.', 'No changes logged.')}</p>`;
    return `<div class="cv2 cv2-adm">${migas(Lg('Administración › Usuarios', 'Admin › Users'))}
  <header class="adx-head cv2-adm-head"><div><p class="adx-ruta">AD ADMIN</p><h1>${Lg('Usuarios y roles', 'Users and roles')}</h1></div>${ej || !real() ? `<span class="cv2-badge">${icono.escudo}<span>${ej ? Lg('Datos de ejemplo', 'Example data') : Lg('Demostración', 'Demo')}</span></span>` : `<span class="cv2-badge ok">${icono.escudo}<span>${Lg('Servidor conectado', 'Server connected')}</span></span>`}</header>${tabsAdmin()}
  <div class="cv2-adm-lay"><aside class="cv2-side" aria-label="${Lg('Secciones', 'Sections')}">${[['cv2-s-res', icono.analytics, Lg('Resumen', 'Overview')], ['cv2-s-graf', icono.tactical, Lg('Gráficos', 'Charts')], ['cv2-s-juego', icono.banca, Lg('Qué juegan', 'What they play')], ['cv2-s-cu', icono.usuario, Lg('Cuentas', 'Accounts')], ['cv2-s-au', icono.escudo, Lg('Auditoría', 'Audit')], ['cv2-s-seg', icono.escudo, Lg('Seguridad', 'Security')]].map(([id, i, t], k) => `<button type="button" data-cv2ir="${id}" class="${k === 0 ? 'on' : ''}">${i}<span>${t}</span></button>`).join('')}</aside><div class="cv2-adm-main">
  ${ej ? `<p class="alerta warn cv2-ejb" role="status"><b>${Lg('EJEMPLO', 'EXAMPLE')}.</b> ${Lg('Usuarios y números inventados para mostrar el diseño. No son cuentas reales.', 'Made-up users and numbers to preview the design.')} <button class="btn" type="button" data-cv2eja="0">${Lg('Salir del ejemplo', 'Exit example')}</button></p>` : aviso}
  ${AD.msg && sr && sr.rol ? `<p class="alerta ok" role="status">${esc(AD.msg)}</p>` : ''}
  <div class="cv2-kpis" id="cv2-s-res">${kpi(Lg('Cuentas', 'Accounts'), nf(d.total), d.suspendidos ? `${nf(d.suspendidos)} ${Lg('suspendidas', 'suspended')}` : '', icono.usuario, d.suspendidos ? 'neg' : '')}${kpi(Lg('Altas 7 días', 'Sign-ups 7d'), nf(d.altas_7), '', icono.analytics, d.altas_7 ? 'pos' : '')}${kpi(Lg('Activos 7 días', 'Active 7d'), nf(d.activos_7), Lg('con un pronóstico o más', 'with 1+ forecast'), icono.tactical)}${kpi(Lg('Pronósticos sellados', 'Sealed forecasts'), nf(d.pron_total), '', icono.escudo)}</div>
  <div class="cv2-ctas cv2-der">${!ej ? `<button class="btn" type="button" data-cv2eja="1">${Lg('Ver ejemplo', 'View example')}</button>` : ''}${real() && sr && sr.rol && !ej ? `<button class="btn" type="button" data-cv2recargar="1">${Lg('Actualizar', 'Refresh')}</button>` : ''}</div>
  <div class="cv2-grafs" id="cv2-s-graf">${g.join('')}</div>
  ${seccionJuego(ej)}
  <section class="cv2-graf cv2-g-full" id="cv2-s-cu"><header><h3>${Lg('Cuentas', 'Accounts')}</h3>${marcaEj(ej)}</header><p class="cv2-sub">${Lg('Solo se muestra el FAN #: el correo de cada persona es privado, también para la administración. Cada cambio de rol o estado pide un motivo y queda sellado en la auditoría.', 'Only FAN # is shown; emails stay private. Each role or status change asks for a reason and is sealed in the audit log.')}</p>${tabla}</section>
  <section class="cv2-graf cv2-g-full" id="cv2-s-au"><header><h3>${Lg('Auditoría reciente', 'Recent audit')}</h3>${marcaEj(ej)}</header>${audit}</section>
  ${seguridadHTML(ej)}</div></div></div>`;
  }
  /* ---- seguridad: IP bloqueadas y señales de robots (admin_seguridad, SQL 013; pedido de FAVIO 9-dic) ---- */
  function seguridadHTML(ej) {
    const hora = (t) => { try { return new Date(t).toLocaleString(S.cfg.lang === 'en' ? 'en-GB' : 'es-AR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}); } catch (e) { return '—'; } };
    const d = ej ? {bloqueadas: [{ip: '203.0.113.7', hasta: Date.now() + 8e7, motivo: 'robot detectado: webdriver', creada: Date.now() - 3e6}], senales: [{ip: '203.0.113.7', n: 5, fuertes: 4, ultima: Date.now() - 3e6, motivos: ['webdriver', 'trampa']}], excesos: [], escrituras_24h: 412} : AD.seg;
    let cuerpo;
    if (!d) cuerpo = `<p class="cv2-sub">${AD.segErr === 'sin_sql' ? Lg('Falta correr el SQL 013 de seguridad en Supabase. Cuando esté, acá aparecen las IP bloqueadas y los robots detectados.', 'Security SQL 013 has not been run in Supabase yet.') : AD.segErr ? esc(AD.segErr) : Lg('Cargando…', 'Loading…')}</p>`;
    else {
      const fila = (cols) => `<tr>${cols.map((c) => `<td>${c}</td>`).join('')}</tr>`;
      const tabla = (tit, cab, filas, vacio) => `<h4 style="font-size:var(--t3,14px);margin:14px 0 4px">${tit}</h4>${filas.length ? `<div class="cv2-tabla" style="overflow-x:auto"><table><thead><tr>${cab.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>` : `<p class="cv2-sub">${vacio}</p>`}`;
      cuerpo = `<p class="cv2-sub">${Lg('Escrituras a la base en las últimas 24 h', 'Database writes, last 24 h')}: <b>${Number(d.escrituras_24h || 0).toLocaleString('es-AR')}</b></p>`
        + tabla(Lg('IP bloqueadas ahora', 'Blocked IPs now'), ['IP', Lg('Motivo', 'Reason'), Lg('Hasta', 'Until'), ''], (d.bloqueadas || []).map((b) => fila([esc(b.ip), esc(b.motivo), hora(b.hasta), ej ? '' : `<button class="btn" type="button" data-cv2desb="${esc(b.ip)}">${Lg('Desbloquear', 'Unblock')}</button>`])), Lg('Ninguna IP bloqueada.', 'No blocked IPs.'))
        + tabla(Lg('Señales de robots (7 días)', 'Bot signals (7 days)'), ['IP', Lg('Señales', 'Signals'), Lg('Fuertes', 'Strong'), Lg('Motivos', 'Reasons'), Lg('Última', 'Last')], (d.senales || []).map((x) => fila([esc(x.ip), x.n, x.fuertes, esc((x.motivos || []).join(', ')), hora(x.ultima)])), Lg('Sin señales de robots.', 'No bot signals.'))
        + tabla(Lg('Excesos de pedidos (7 días)', 'Rate-limit hits (7 days)'), ['IP', Lg('Veces', 'Times'), Lg('Última', 'Last')], (d.excesos || []).map((x) => fila([esc(x.ip), x.n, hora(x.ultima)])), Lg('Nadie superó el límite.', 'Nobody hit the limit.'));
    }
    return `<section class="cv2-graf cv2-g-full" id="cv2-s-seg"><header><h3>${Lg('Seguridad', 'Security')}</h3>${marcaEj(ej)}</header>${cuerpo}</section>`;
  }
  async function cambiar(tipo, fan, valor) {
    const motivo = prompt(Lg(`Motivo del cambio para ${fan} (queda en la auditoría):`, `Reason for changing ${fan} (kept in the audit log):`));
    if (!motivo || motivo.trim().length < 3) { AD.msg = Lg('Cambio cancelado: hace falta un motivo.', 'Change cancelled: a reason is required.'); A.rerender(); return; }
    try { await rpc(tipo === 'rol' ? 'admin_asignar_rol' : 'admin_estado_usuario', tipo === 'rol' ? {p_fan: fan, p_rol: valor, p_motivo: motivo.trim()} : {p_fan: fan, p_estado: valor, p_motivo: motivo.trim()}); AD.msg = Lg('Cambio guardado y sellado en la auditoría.', 'Change saved and sealed.'); }
    catch (e) { AD.msg = Lg('No se pudo guardar: ', 'Could not save: ') + (e.message || e); }
    await cargarAdmin(true); A.rerender();
  }

  /* =================== enganches de rutas =================== */
  const vCuenta = V.cuenta;
  V.cuenta = (arg) => {
    const base = typeof vCuenta === 'function' ? vCuenta(arg === 'admin' ? undefined : arg) : '';
    const sr = sesReal();
    if (sr && sr.fan_id) {
      if (/data-cuform="nueva"/.test(base)) return acceso('nueva', base);
      if (arg === 'admin' || sessionStorage.getItem('cv2_ir_admin')) { try { sessionStorage.removeItem('cv2_ir_admin'); } catch (e) { /* nada */ } if (sr.rol) { setTimeout(() => { location.hash = 'admin-usuarios'; }, 0); } }
      return miCuenta(base);
    }
    if (real() && S.cfg.sesion && S.cfg.sesion.real === undefined && CU().sesion()) return base; /* cargando la cuenta */
    if (!real() && sesDemo()) return miCuenta('');
    if (real() && CU().sesion() && !sr.fan_id && /Cargando|Loading/.test(base)) return `<div class="cv2 cv2-centro">${base}</div>`;
    return acceso(arg, real() ? base : '');
  };
  const vAdmin = V.admin;
  /* con servidor, toda la administración (#admin y sus pestañas) es solo para cuentas con rol; el público ve "no disponible" */
  V.admin = (arg) => {
    if (arg === 'reclamar') return reclamar();
    if (real()) { const sr = sesReal(); if (!sr || !sr.rol) return `<div class="cv2 cv2-adm">${migas(Lg('Sección', 'Section'))}<div class="cv2-centro"><h1>${Lg('Sección no disponible', 'Section not available')}</h1><p class="cv2-sub">${Lg('Esta sección no existe o tu cuenta no tiene acceso.', 'This section does not exist or your account has no access.')}</p><a class="btn pri" href="#cuenta">${Lg('Ir a Mi cuenta', 'Go to my account')}</a></div></div>`; }
    return arg === 'usuarios' ? consolaUsuarios() : (typeof vAdmin === 'function' ? vAdmin(arg) : '');
  };
  /* panel central (demo): acceso directo a Mi cuenta con gráficos */
  const vPanel = V.panel;
  V.panel = (arg) => { const h = typeof vPanel === 'function' ? vPanel(arg) : ''; if (!S.cfg.sesion) return h; return h.replace(/(<\/h1>)/, `$1<p class="cv2-panel-l"><a class="btn pri" href="#cuenta">${icono.analytics}<span>${Lg('Mi cuenta: precisión, banca y gráficos', 'My account: accuracy, bankroll, charts')}</span></a></p>`); };

  /* pestaña "Usuarios" también en las demás pestañas de la consola */
  const d0 = A.despues;
  A.despues = (v) => {
    if (typeof d0 === 'function') d0(v);
    iniciarEsferas();
    try { accesoCapital(v); } catch (e) { /* nada */ }
    if (v === 'admin' && !location.hash.startsWith('#admin-usuarios')) { const n = document.querySelector('#app .adx-tabs'); if (n && !n.querySelector('[href="#admin-usuarios"]')) n.insertAdjacentHTML('beforeend', `<a href="#admin-usuarios" style="--dc:#00E5FF"><b>${Lg('Usuarios', 'Users')}</b><span>${Lg('Cuentas y roles', 'Accounts and roles')}</span></a>`); }
  };

  /* =================== eventos =================== */
  document.addEventListener('click', (ev) => {
    const ir = ev.target.closest('[data-cv2ir]'); if (ir) { const el = document.getElementById(ir.dataset.cv2ir); if (el) el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'}); document.querySelectorAll('[data-cv2ir]').forEach((b) => b.classList.toggle('on', b === ir)); return; }
    const jt = ev.target.closest('[data-cv2jtodo]'); if (jt) { U.cv2JTodo = jt.dataset.cv2jtodo === '1'; A.rerender(); return; }
    const db = ev.target.closest('[data-cv2desb]'); if (db) { const ip = db.dataset.cv2desb; if (confirm(Lg(`¿Desbloquear la IP ${ip}?`, `Unblock IP ${ip}?`))) rpc('admin_desbloquear_ip', {p_ip: ip}).then(() => cargarAdmin(true)).catch((e) => alert(e.message || e)); return; }
    const t = ev.target.closest('[data-cv2ej],[data-cv2eja],[data-cv2ver],[data-cv2rec],[data-cv2recargar],[data-cv2est]'); if (!t) return;
    if (t.dataset.cv2ej != null) { U.cv2Ej = t.dataset.cv2ej === '1'; A.rerender(); }
    else if (t.dataset.cv2eja != null) { U.cv2EjA = t.dataset.cv2eja === '1'; A.rerender(); }
    else if (t.dataset.cv2ver) { const i = document.getElementById('cu-clave'); if (i) { const v = i.type === 'password'; i.type = v ? 'text' : 'password'; t.textContent = v ? Lg('Ocultar', 'Hide') : Lg('Ver', 'Show'); t.setAttribute('aria-pressed', String(v)); t.setAttribute('aria-label', v ? Lg('Ocultar contraseña', 'Hide password') : Lg('Mostrar contraseña', 'Show password')); } }
    else if (t.dataset.cv2rec) { rpc('admin_reclamar_inicial').then((ok) => { AD.msg = ok ? Lg('Listo: ahora sos administrador. Volvé a ingresar para cargar el rol.', 'Done: you are now admin. Log in again to load the role.') : Lg('Ya existe un administrador. Pedile que te dé el rol.', 'An admin already exists. Ask them for the role.'); A.rerender(); }).catch((e) => { AD.msg = /function|PGRST202|404/i.test(String(e.message) + (e.code || '') + (e.status || '')) ? Lg('Falta activar 004_admin_usuarios.sql en el servidor.', 'Run 004_admin_usuarios.sql on the server first.') : String(e.message || e); A.rerender(); }); }
    else if (t.dataset.cv2recargar) cargarAdmin(true);
    else if (t.dataset.cv2est) cambiar('estado', t.dataset.cv2est, t.dataset.a);
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.cv2rol) cambiar('rol', t.dataset.cv2rol, t.value);
    else if (t.dataset && t.dataset.cv2frol) { U.cv2Rol = t.value; A.rerender(); }
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.cv2bus) { U.cv2Bus = t.value; clearTimeout(U._cv2T); U._cv2T = setTimeout(() => { A.rerender(); const i = document.querySelector('[data-cv2bus]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }
    else if (t.id === 'cu-clave' && t.closest('.cv2')) { const f = t.closest('.cv2').querySelector('.cv2-fuerza'); if (!f) return; const v = t.value, p = (v.length >= 8) + /[a-záéíóúñ]/i.test(v) + /\d/.test(v) + /[^\w\s]/.test(v) + (v.length >= 12);
      const ni = [Lg('Muy débil', 'Very weak'), Lg('Débil', 'Weak'), Lg('Aceptable', 'Fair'), Lg('Buena', 'Good'), Lg('Muy buena', 'Very good'), Lg('Excelente', 'Excellent')][p];
      f.dataset.n = p; f.querySelector('span').textContent = Lg('Seguridad', 'Strength') + ': ' + ni; }
  });
  document.addEventListener('toggle', (ev) => { if (ev.target.dataset && ev.target.dataset.cv2serv) U.cv2Serv = ev.target.open; if (ev.target.dataset && ev.target.dataset.cv2mano) U.cv2Mano = ev.target.open; }, true);
  document.addEventListener('submit', (ev) => { const f = ev.target.closest && ev.target.closest('[data-cv2admin]'); if (f) { try { sessionStorage.setItem('cv2_ir_admin', '1'); } catch (e) { /* nada */ } } }, true);

  /* =================== ingreso obligatorio antes de calcular (FAVIO, 7-dic-2026 23:26 ART) =================== */
  /* Mi análisis / Mi jugada (#jugada), Mi banca (#banca), Mis análisis (#analisis) y el seguimiento (#seguimiento) piden perfil.
     Con servidor: cuenta real. Sin servidor (vista privada de claude.ai): cuenta de demostración. Ver partidos sigue libre. */
  /* vista previa del administrador (admin-intel.js, punto 16): ?ptprev=invitado simula un invitado; nuevo/historial, una cuenta de prueba con datos ficticios */
  const PTPREV = (() => { try { return new URLSearchParams(location.search).get('ptprev') || ''; } catch (e) { return ''; } })();
  const conPerfil = () => (PTPREV === 'invitado' ? false : PTPREV === 'nuevo' || PTPREV === 'historial' ? true : real() ? !!(sesReal() && sesReal().fan_id) : !!S.cfg.sesion);
  /* 8-dic-2026, orden maestra de FAVIO (punto 9): Mi análisis (#jugada) se usa también como invitado (simulador e importar).
     Guardar el análisis sí pide perfil, y lo que el invitado armó queda en el dispositivo y vuelve después de ingresar. */
  const RUTAS_PERFIL = ['banca', 'analisis', 'seguimiento', 'portal'];
  const NOMBRE = () => ({jugada: Lg('Mi análisis', 'My analysis'), banca: Lg('Mi banca', 'My bankroll'), analisis: Lg('Mis análisis', 'My analyses'), seguimiento: Lg('Seguimiento de ROI', 'ROI tracking'), portal: Lg('Mi portal personal', 'My personal portal')});
  function puerta(ruta, arg) {
    try { sessionStorage.setItem('cv2_volver', ruta + (arg ? '-' + arg : '')); } catch (e) { /* nada */ }
    const base = real() ? vCuenta() : '';
    const html = acceso(undefined, base);
    return html.replace('<p class="cv2-sub">', `<p class="alerta info cv2-puerta" role="status">${icono.escudo}<span>${Lg(`Para usar <b>${NOMBRE()[ruta]}</b> ingresá con tu perfil. Así tus cálculos, tu banca y tu ROI quedan guardados a tu nombre y podés seguirlos día a día.`, `Log in to use <b>${NOMBRE()[ruta]}</b>, so your calculations, bankroll and ROI are saved to your profile.`)}</span></p><p class="cv2-sub">`);
  }
  function volver() { let v = null; try { v = sessionStorage.getItem('cv2_volver'); sessionStorage.removeItem('cv2_volver'); } catch (e) { /* nada */ } if (v) setTimeout(() => { location.hash = v; }, 0); return !!v; }
  for (const r of RUTAS_PERFIL) {
    const prev = V[r];
    if (typeof prev !== 'function' && r !== 'seguimiento') continue;
    V[r] = (arg) => (conPerfil() ? (typeof V['_' + r] === 'function' ? V['_' + r](arg) : prev(arg)) : puerta(r, arg));
  }
  if (typeof V.jugada === 'function') {
    const vJug = V.jugada;
    V.jugada = (arg) => { const h = vJug(arg); if (conPerfil()) return h;
      const aviso = `<p class="alerta info cv2-invitado" role="status">${icono.escudo}<span>${Lg('<b>Modo invitado.</b> Podés armar tu análisis, simular e importar capturas. Lo que hagas queda en este dispositivo. Para guardarlo en tu historial y verlo en otro equipo, <a href="#cuenta" data-cv2-guardar="1">ingresá o creá tu cuenta</a>: no se pierde nada.', '<b>Guest mode.</b> You can build your analysis, simulate and import screenshots. It stays on this device. To save it to your history and see it on another device, <a href="#cuenta" data-cv2-guardar="1">log in or create an account</a>: nothing is lost.')}</span></p>`;
      const i = h.indexOf('</h1>'); return i >= 0 ? h.slice(0, i + 5) + aviso + h.slice(i + 5) : aviso + h; };
    /* guardar un análisis como invitado: lleva al ingreso y, al volver, el análisis sigue armado */
    document.addEventListener('click', (e) => {
      const t = e.target.closest && e.target.closest('[data-bjsave],[data-cv2-guardar]'); if (!t || conPerfil()) return;
      e.preventDefault(); e.stopPropagation();
      try { sessionStorage.setItem('cv2_volver', 'jugada'); } catch (err) { /* nada */ }
      location.hash = '#cuenta';
    }, true);
  }
  /* al ingresar, volver a la pantalla que se quería usar */
  const vCuenta2 = V.cuenta;
  V.cuenta = (arg) => { const h = vCuenta2(arg); if (conPerfil() && !/data-cuform="nueva"/.test(h)) { let v = null; try { v = sessionStorage.getItem('cv2_volver'); } catch (e) { /* nada */ } if (v && arg !== 'admin') volver(); } return h; };
  const vPanel2 = V.panel;
  V.panel = (arg) => { if (conPerfil()) { let v = null; try { v = sessionStorage.getItem('cv2_volver'); } catch (e) { /* nada */ } if (v) volver(); } return vPanel2(arg); };

  /* =================== Mi banca guardada en la cuenta (Supabase, tabla banca_usuario, 005_banca_usuario.sql) =================== */
  /* Formato intacto: se guarda el mismo objeto de localStorage 'ad_banca'. Reglas:
     - primera vez en este navegador con esta cuenta: se unen servidor y navegador por el campo t (no se pierde nada);
     - después, el navegador manda; si en el servidor hay algo más nuevo y acá no hubo cambios, se trae lo del servidor. */
  const SY = {estado: 'sin_cuenta', at: null, ultimo: null, err: null};
  const K_SY = 'ad_banca_sync';
  const crudo = () => { try { return localStorage.getItem('ad_banca') || ''; } catch (e) { return ''; } };
  function unir(a, b) {
    const porT = (x, y) => { const m = new Map(); for (const r of x || []) m.set(r.t, r); for (const r of y || []) { const o = m.get(r.t); if (!o || (o.estado === 'pendiente' && r.estado && r.estado !== 'pendiente')) m.set(r.t, r); } return [...m.values()]; };
    return Object.assign({}, b, a, {reg: porT(a.reg, b.reg), mov: porT(a.mov, b.mov), inicial: a.inicial || b.inicial, moneda: a.moneda || b.moneda});
  }
  function aplicar(obj) {
    if (!A.banca) return;
    const B = A.banca.leer(); for (const k of Object.keys(B)) if (!(k in obj)) delete B[k]; Object.assign(B, obj); A.banca.guardar();
  }
  async function bajar() {
    const sr = sesReal(); if (!sr || !sr.fan_id || !A.banca) { SY.estado = real() ? 'sin_cuenta' : 'sin_servidor'; return; }
    const uid = (LSg('ad_sb_sesion', {}) || {}).uid, mk = LSg(K_SY, {}) || {};
    try {
      const f = await CU().rest('banca_usuario?select=datos,actualizado&limit=1');
      const srv = f && f[0], loc = A.banca.leer(), locStr = crudo();
      if (!srv) { await subir(true); return; }
      if (mk.uid !== uid) aplicar(unir(loc, srv.datos || {}));                       /* primera vez acá */
      else if (srv.actualizado > (mk.at || '') && locStr === mk.hash) aplicar(srv.datos || {});  /* cambió en otro dispositivo */
      SY.estado = 'ok'; SY.at = srv.actualizado;
      if (crudo() !== (srv.datos ? JSON.stringify(srv.datos) : '')) await subir(true);
      else { localStorage.setItem(K_SY, JSON.stringify({uid, at: srv.actualizado, hash: crudo()})); SY.ultimo = crudo(); }
    } catch (e) { SY.estado = /banca_usuario|PGRST205|42P01|404/i.test(String(e.message) + (e.code || '') + (e.status || '')) ? 'sin_sql' : 'error'; SY.err = e.message; }
  }
  async function subir(forzar) {
    const sr = sesReal(); if (!sr || !sr.fan_id || !A.banca) return;
    const c = crudo(); if (!c || (!forzar && c === SY.ultimo)) return;
    const uid = (LSg('ad_sb_sesion', {}) || {}).uid;
    try {
      const r = await CU().rest('banca_usuario?on_conflict=user_id', {metodo: 'POST', cuerpo: {datos: JSON.parse(c)}, extra: {Prefer: 'resolution=merge-duplicates,return=representation'}});
      const at = (r && r[0] && r[0].actualizado) || new Date().toISOString();
      SY.estado = 'ok'; SY.at = at; SY.ultimo = c; localStorage.setItem(K_SY, JSON.stringify({uid, at, hash: c}));
    } catch (e) { SY.estado = /banca_usuario|PGRST205|42P01|404/i.test(String(e.message) + (e.code || '') + (e.status || '')) ? 'sin_sql' : 'error'; SY.err = e.message; }
  }
  let syInicio = false;
  setInterval(() => { if (!syInicio && sesReal() && sesReal().fan_id) { syInicio = true; bajar().then(() => { if (/^#(banca|seguimiento|cuenta)/.test(location.hash)) A.rerender(); }); } else if (syInicio && SY.estado === 'ok') subir(false); if (!sesReal()) syInicio = false; }, 4000);
  addEventListener('pagehide', () => { if (SY.estado === 'ok') subir(false); });
  const estadoSync = () => {
    if (!real()) return {c: 'demo', t: Lg('Demostración: tus datos quedan en este navegador', 'Demo: data stays in this browser')};
    if (!sesReal()) return {c: 'demo', t: Lg('Sin ingresar', 'Not logged in')};
    if (SY.estado === 'ok') return {c: 'ok', t: Lg('Guardado en tu cuenta', 'Saved to your account') + (SY.at ? ' · ' + new Date(SY.at).toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'}) : '')};
    if (SY.estado === 'sin_sql') return {c: 'demo', t: Lg('Solo en este navegador: falta activar 005_banca_usuario.sql', 'Browser only: 005_banca_usuario.sql not enabled')};
    if (SY.estado === 'error') return {c: 'demo', t: Lg('No se pudo guardar en la cuenta; queda en este navegador', 'Could not save to account; kept in this browser')};
    return {c: 'demo', t: Lg('Conectando con tu cuenta…', 'Connecting to your account…')};
  };

  window.ADX = Object.assign(window.ADX, {cuentasV2: {avatar, barrasV, linea, dona, barrasH, adapt, tarjeta, tablaDe, vacio, marcaEj, PAL, EST, icono, migas, conPerfil, estadoSync, subirBanca: () => subir(true)}});
})();
