/* PRESIÓN POR MINUTO · laboratorio privado de AD Analytics (ZIP V16 y las dos capturas de FAVIO, 30-dic-2026)
   Pantalla: #admin-presion (solo admin y analista). TODO lo que se ve es un EJEMPLO inventado y rotulado: este archivo no consulta
   ningún proveedor, no lee la base y no guarda nada. Sirve para aprobar el diseño antes de decidir si se contrata una fuente.
   Contrato de datos "ad.presion.v1": {partido, presion: {estado, serie: [{m, l, v}]}, eventos: [{m, lado, tipo, jugador}]}.
   - Índice de 0 a 100. NO es probabilidad de gol. En cada minuto, como máximo un equipo es mayor que cero.
   - null = falta el dato (se ve rayado). 0 = la fuente informó cero (no hay barra). Nada se dibuja después del minuto actual.
   API: ADX.presionLab = {bloques, ventana, ranking, svg, ejemplos} (funciones puras, para las pruebas y para En vivo más adelante). */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A, U = S.ui || (S.ui = {});
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const nf = (x) => (x == null ? '—' : Math.round(x).toLocaleString(S.cfg && S.cfg.lang === 'en' ? 'en-US' : 'es-AR'));
  const CU = () => A.cuenta || null;
  const real = () => !!(CU() && CU().estado && CU().estado() === 'listo');
  const rolReal = () => { const s = real() && CU().sesion(); return s ? s.rol : null; };
  const COMPARABLE = 0.8;   /* para entrar al ranking hace falta el 80 % de los minutos de la ventana */

  /* ---------------- cálculo (funciones puras) ---------------- */
  const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  function resumen(serie, desde, hasta) {   /* minutos desde..hasta, ambos incluidos */
    const f = serie.filter((x) => x.m >= desde && x.m <= hasta && x.l != null && x.v != null);
    return {desde, hasta, l: media(f.map((x) => x.l)), v: media(f.map((x) => x.v)), n: f.length, de: Math.max(0, hasta - desde + 1)};
  }
  function bloques(serie, minuto, paso = 5) {
    const out = [], fin = Math.max(90, minuto);
    for (let a = 1; a <= fin; a += paso) {
      if (a > minuto) out.push({desde: a, hasta: a + paso - 1, l: null, v: null, n: 0, de: 0, futuro: true});
      else out.push(resumen(serie, a, Math.min(a + paso - 1, minuto)));
    }
    return out;
  }
  const ventana = (serie, minuto, n) => resumen(serie, Math.max(1, minuto - n + 1), minuto);
  function ranking(partidos, n) {
    const si = [], no = [];
    for (const p of partidos) {
      const m = p.partido.minuto, w = ventana(p.presion.serie, m, n);
      const comp = ['actual', 'parcial'].includes(p.presion.estado) && m >= n && w.n / n >= COMPARABLE;
      if (!comp) { no.push({p, w}); continue; }
      si.push({eq: p.partido.local, rival: p.partido.visitante, m, val: w.l, n: w.n}, {eq: p.partido.visitante, rival: p.partido.local, m, val: w.v, n: w.n});
    }
    return {si: si.sort((a, b) => b.val - a.val), no};
  }

  /* ---------------- ejemplos inventados (siempre iguales: usan una semilla fija) ---------------- */
  function inventar(local, visitante, minuto, semilla, extra = {}) {
    let s = semilla; const az = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const serie = []; let x = 0;
    for (let m = 1; m <= minuto; m++) {
      x = x * 0.72 + (az() - 0.46 + (extra.sesgo || 0)) * 92;
      const v = Math.max(-96, Math.min(96, x));
      serie.push({m, l: v > 6 ? Math.round(v) : 0, v: v < -6 ? Math.round(-v) : 0});
    }
    for (const h of extra.huecos || []) if (serie[h - 1]) serie[h - 1] = {m: h, l: null, v: null};
    return {contrato: 'ad.presion.v1', ejemplo: true, partido: {local, visitante, gl: extra.gl || 0, gv: extra.gv || 0, minuto}, presion: {estado: extra.huecos ? 'parcial' : 'actual', serie}, eventos: extra.ev || []};
  }
  let _ej = null;
  const ejemplos = () => (_ej || (_ej = [
    inventar('Equipo local', 'Equipo visitante', 70, 4217, {gl: 2, gv: 1, sesgo: 0.05, ev: [
      {m: 16, lado: 'l', tipo: 'gol', jugador: 'Jugador A'}, {m: 24, lado: 'v', tipo: 'amarilla', jugador: 'Jugador B'}, {m: 38, lado: 'v', tipo: 'gol', jugador: 'Jugador C'},
      {m: 49, lado: 'l', tipo: 'gol', jugador: 'Jugador D'}, {m: 58, lado: 'l', tipo: 'cambio', jugador: 'Jugador E'}, {m: 63, lado: 'v', tipo: 'roja', jugador: 'Jugador F'}]}),
    inventar('Atlético Ejemplo', 'Deportivo Muestra', 54, 991, {gv: 1, sesgo: -0.06, huecos: [20, 21, 22, 23, 41], ev: [{m: 31, lado: 'v', tipo: 'gol', jugador: 'Jugador G'}]}),
    inventar('Unión de Prueba', 'Club Simulado', 96, 7331, {gl: 1, gv: 1, ev: [{m: 12, lado: 'l', tipo: 'gol', jugador: 'Jugador H'}, {m: 12, lado: 'l', tipo: 'amarilla', jugador: 'Jugador H'}, {m: 93, lado: 'v', tipo: 'gol', jugador: 'Jugador I'}]}),
    inventar('Racing Ficticio', 'Sporting Inventado', 8, 555, {})]));
  const ESTADOS = () => ({
    normal: [Lg('Con datos', 'With data')],
    desactualizado: [Lg('Desactualizado', 'Stale'), Lg('La fuente dejó de actualizar', 'The source stopped updating'), Lg('El partido sigue, pero el último dato tiene más de 3 minutos. Se muestra lo último recibido.', 'The match goes on but the last reading is over 3 minutes old.')],
    sin_cobertura: [Lg('Sin cobertura', 'No coverage'), Lg('Este partido no tiene presión', 'No pressure for this match'), Lg('La fuente no la calcula para este partido. No significa que la presión sea cero.', 'The source does not compute it here. It does not mean zero.')],
    no_contratado: [Lg('No contratado', 'Not subscribed'), Lg('Fuente sin contratar', 'Source not subscribed'), Lg('La presión por minuto es un complemento pago que hoy no tenemos.', 'Per-minute pressure is a paid add-on we do not have.')],
    error: [Lg('Error', 'Error'), Lg('No se pudo leer la fuente', 'Could not read the source'), Lg('Se vuelve a intentar solo. No se muestran datos viejos como si fueran nuevos.', 'It retries by itself. Old data is not shown as new.')]});

  /* ---------------- gráfico ---------------- */
  const TX = () => ({gol: Lg('Gol', 'Goal'), amarilla: Lg('Amarilla', 'Yellow card'), roja: Lg('Roja', 'Red card'), cambio: Lg('Cambio', 'Substitution')});
  const ICO = {   /* dibujos propios de 16×16, centrados en 0,0 */
    gol: '<circle r="7" fill="#F2F5FA"/><path d="M0-3.4 3.2-1 2 2.8H-2L-3.2-1Z" fill="#0B0E13"/>',
    amarilla: '<rect x="-4.5" y="-6.5" width="9" height="13" rx="1.5" fill="#FACC15"/>',
    roja: '<rect x="-4.5" y="-6.5" width="9" height="13" rx="1.5" fill="#EF4444" stroke="#fff" stroke-width="1"/>',
    cambio: '<path d="M-6-2H4M1-5l3 3-3 3M6 3H-4M-1 0l-3 3 3 3" fill="none" stroke="#B9C2D0" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'};
  function svg(d, W, op = {}) {
    const {minuto} = d.partido, serie = d.presion.serie, max = Math.max(90, minuto), chico = W < 520;
    const H = chico ? 290 : 340, x0 = 30, x1 = W - 6, ev = op.eventos !== false, c0 = ev ? 36 : 10, c1 = H - (ev ? 58 : 26), mid = (c0 + c1) / 2, alto = (c1 - c0) / 2;
    const pasoX = (x1 - x0) / max, x = (m) => x0 + (m - 0.5) * pasoX, bw = Math.max(1.5, pasoX * 0.74);
    let g = '';
    for (const k of [100, 50]) for (const s of [-1, 1]) { const y = mid + s * alto * k / 100; g += `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="#38424F" stroke-dasharray="4 5"/><text x="${x0 - 5}" y="${y + 4}" text-anchor="end">${k}</text>`; }
    g += `<text x="${x0 - 5}" y="${mid + 4}" text-anchor="end">0</text>`;
    for (let m = 0; m <= max; m += chico ? 30 : 15) g += `<text x="${x0 + m * pasoX}" y="${H - (ev ? 40 : 8)}" text-anchor="${m === 0 ? 'start' : x0 + m * pasoX > x1 - 14 ? 'end' : 'middle'}">${m}′</text>`;
    for (const f of serie) {
      if (f.m > minuto) continue;
      if (f.l == null || f.v == null) { g += `<rect class="prs-hueco" x="${x0 + (f.m - 1) * pasoX}" y="${c0}" width="${pasoX}" height="${c1 - c0}" fill="url(#prsRay)"/>`; continue; }
      if (f.l > 0) g += `<rect class="prs-l" x="${x(f.m) - bw / 2}" y="${mid - alto * f.l / 100}" width="${bw}" height="${alto * f.l / 100}" fill="#45E0DC"/>`;
      if (f.v > 0) g += `<rect class="prs-v" x="${x(f.m) - bw / 2}" y="${mid}" width="${bw}" height="${alto * f.v / 100}" fill="#FF8585"/>`;
    }
    g += `<line x1="${x0}" x2="${x1}" y1="${mid}" y2="${mid}" stroke="#98A3B3"/>`;
    const xa = x0 + minuto * pasoX;
    g += `<line class="prs-ahora" x1="${xa}" x2="${xa}" y1="${c0 - 2}" y2="${c1 + 2}" stroke="#F2F5FA" stroke-dasharray="5 4" stroke-width="1.4"/>`;
    if (ev) for (const lado of ['l', 'v']) {   /* si dos eventos quedan pegados, se corren para que no se tapen */
      let ult = -99;
      for (const e of d.eventos.filter((z) => z.lado === lado && z.m <= minuto && ICO[z.tipo]).sort((a, b) => a.m - b.m)) {
        const px = Math.min(x1 - 8, Math.max(x(e.m), ult + 17)); ult = px;
        const y = lado === 'l' ? 17 : H - 15;
        g += `<line x1="${x(e.m)}" x2="${x(e.m)}" y1="${lado === 'l' ? c0 - 8 : mid}" y2="${lado === 'l' ? mid : c1 + 4}" stroke="${lado === 'l' ? '#45E0DC' : '#FF8585'}" stroke-opacity=".45"/><g class="prs-ev" transform="translate(${px} ${y})"><title>${esc(`${e.m}′ ${TX()[e.tipo]} · ${e.jugador || ''}`)}</title>${ICO[e.tipo]}</g>`;
      }
    }
    if (op.sel) g += `<line x1="${x(op.sel)}" x2="${x(op.sel)}" y1="${c0}" y2="${c1}" stroke="#FACC15" stroke-width="1.5"/>`;
    const t = Lg(`Presión por minuto, datos de ejemplo. ${d.partido.local} hacia arriba, ${d.partido.visitante} hacia abajo, hasta el minuto ${minuto}.`, `Pressure per minute, sample data. ${d.partido.local} up, ${d.partido.visitante} down, up to minute ${minuto}.`);
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t)}" data-x0="${x0}" data-paso="${pasoX}"><defs><pattern id="prsRay" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.6" height="6" fill="#5B6675"/></pattern></defs>${g}</svg>`;
  }
  function lectura(d, m) {
    const f = d.presion.serie[m - 1], es = d.eventos.filter((e) => e.m === m).map((e) => `${TX()[e.tipo]} (${esc(e.jugador || '')})`).join(' · ');
    const v = !f || f.l == null ? Lg('falta el dato de este minuto', 'no reading for this minute') : `<span class="l">${esc(d.partido.local)} ${nf(f.l)}</span> · <span class="v">${esc(d.partido.visitante)} ${nf(f.v)}</span>`;
    return `<b>${Lg('Minuto', 'Minute')} ${m}′</b> · ${v}${es ? '<br>' + es : ''}`;
  }
  function calor(d) {
    const B = bloques(d.presion.serie, d.partido.minuto);
    const celda = (b, k) => { const t = `${b.desde}–${b.hasta}′`; return b.futuro ? '<i></i>' : b.n === 0 ? `<i class="sin" title="${t}: ${Lg('sin datos', 'no data')}"></i>` : `<i class="${k}" style="--a:${(0.06 + 0.94 * Math.min(1, b[k] / 60)).toFixed(2)}" title="${t}: ${nf(b[k])} (${b.n}/${b.de} min)"></i>`; };
    const pie = B.map((b, i) => `<em>${i % 6 === 0 ? (b.desde - 1) + '′' : ''}</em>`).join('');
    return `<div class="prs-calor" style="--n:${B.length}" aria-hidden="true"><span>${Lg('Local', 'Home')}</span>${B.map((b) => celda(b, 'l')).join('')}<span>${Lg('Visita', 'Away')}</span>${B.map((b) => celda(b, 'v')).join('')}<span></span>${pie}</div>
      <p class="acx-nota">${Lg('Promedio cada 5 minutos: más color, más presión (el color llega al máximo desde 60). Rayado: sin datos. Vacío: todavía no se jugó.', 'Average every 5 minutes: more colour, more pressure (full colour from 60). Hatched: no data. Empty: not played yet.')}</p>
      <details class="acx-tbl"><summary>${Lg('Ver los números en una tabla', 'Show the numbers as a table')}</summary><div class="scroll"><table class="t"><thead><tr><th scope="col">${Lg('Minutos', 'Minutes')}</th><th scope="col">${Lg('Local', 'Home')}</th><th scope="col">${Lg('Visita', 'Away')}</th><th scope="col">${Lg('Datos', 'Readings')}</th></tr></thead><tbody>${B.filter((b) => !b.futuro).map((b) => `<tr><td>${b.desde}–${b.hasta}</td><td>${nf(b.l)}</td><td>${nf(b.v)}</td><td>${b.n}/${b.de}</td></tr>`).join('')}</tbody></table></div></details>`;
  }

  /* ---------------- pantalla ---------------- */
  const EJ = () => `<span class="acx-badge ej">${Lg('DATOS DE EJEMPLO', 'SAMPLE DATA')}</span>`;
  const actual = () => ejemplos()[U.prsP || 0] || ejemplos()[0];
  function vista() {
    const d = actual(), p = d.partido, E = ESTADOS(), est = E[U.prsE] ? U.prsE : 'normal', e = E[est], ver = est === 'normal' || est === 'desactualizado', n = U.prsN || 10, r = ranking(ejemplos(), n), con = U.prsEv !== false;
    const op = (xs, act) => xs.map(([k, t]) => `<option value="${k}"${String(k) === String(act) ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const faltan = d.presion.serie.filter((f) => f.l == null).length;
    return `<div class="acx-pag prs"><header class="acx-head"><div><p class="acx-ruta">AD ADMIN · ${Lg('LABORATORIO PRIVADO', 'PRIVATE LAB')}</p><h1>${Lg('Presión por minuto', 'Pressure per minute')}</h1><p class="acx-sub">${Lg('Diseño para aprobar. Los equipos y los números son inventados; todavía no hay ninguna fuente conectada.', 'Design for approval. Teams and numbers are invented; no source is connected yet.')}</p></div><div class="acx-acc">${EJ()}</div></header>
      <div class="prs-bar"><label>${Lg('Partido de ejemplo', 'Sample match')}<select data-prs="P">${op(ejemplos().map((x, i) => [i, `${x.partido.local} – ${x.partido.visitante} (${x.partido.minuto}′)`]), U.prsP || 0)}</select></label>
      <label>${Lg('Probar cómo se ve si…', 'Preview state')}<select data-prs="E">${op(Object.entries(E).map(([k, x]) => [k, x[0]]), est)}</select></label></div>
      <div class="prs-lay"><section class="acx-card"><h2 class="acx-h">${Lg('Intensidad ofensiva', 'Attacking intensity')}</h2>
        <div class="prs-marc"><b class="l">${esc(p.local)}</b><div><strong>${p.gl} – ${p.gv}</strong><small>${Lg('Minuto', 'Minute')} ${p.minuto}</small></div><b class="v">${esc(p.visitante)}</b></div>
        ${est !== 'normal' ? `<div class="prs-vacio" role="status"><b>${e[1]}</b>${e[2]}</div>` : ''}
        ${ver ? `<div class="prs-bar" style="margin-top:10px"><button type="button" class="prs-btn" data-prsev aria-pressed="${con}">${con ? Lg('Ocultar eventos', 'Hide events') : Lg('Mostrar eventos', 'Show events')}</button></div>
        <div class="prs-graf" data-prsg></div><p class="prs-lee" data-prslee aria-live="polite"></p>
        <label class="prs-rango">${Lg('Recorrer los minutos', 'Browse the minutes')}<input type="range" min="1" max="${p.minuto}" value="${Math.min(U.prsM || p.minuto, p.minuto)}" data-prsm></label>
        <ul class="prs-ley"><li><i style="background:#45E0DC"></i>${Lg('Local, hacia arriba', 'Home, up')}</li><li><i style="background:#FF8585"></i>${Lg('Visita, hacia abajo', 'Away, down')}</li>${faltan ? `<li><i style="background:repeating-linear-gradient(135deg,#5B6675 0 2px,#0B0E13 2px 5px)"></i>${Lg(`Sin dato (${faltan} min)`, `No reading (${faltan} min)`)}</li>` : ''}${con ? [...new Set(d.eventos.map((x) => x.tipo))].map((t) => `<li><svg viewBox="-8 -8 16 16" aria-hidden="true">${ICO[t]}</svg>${TX()[t]}</li>`).join('') : ''}</ul>
        <h3>${Lg('Mapa temporal de intensidad', 'Intensity timeline')}</h3>${calor(d)}` : ''}
        <p class="acx-nota">${Lg('Índice de 0 a 100. No es la probabilidad de marcar un gol.', 'Index from 0 to 100. It is not the probability of scoring.')}</p></section>
      <section class="acx-card"><h2 class="acx-h">${Lg('Ranking de presión', 'Pressure ranking')}</h2><div class="prs-bar" role="group" aria-label="${Lg('Ventana', 'Window')}">${[5, 10, 15].map((k) => `<button type="button" class="prs-btn" data-prsn="${k}" aria-pressed="${k === n}">${Lg('Últimos', 'Last')} ${k}′</button>`).join('')}</div>
        <ol class="prs-rank">${r.si.map((x, i) => `<li><span class="n">${i + 1}</span><b>${esc(x.eq)}</b><strong>${nf(x.val)}</strong><div class="b"><i style="width:${x.val.toFixed(1)}%"></i></div><small>${Lg('contra', 'vs')} ${esc(x.rival)} · ${x.m}′ · ${x.n}/${n} min</small></li>`).join('')}</ol>
        ${r.no.length ? `<p class="acx-nota">${Lg('Fuera del ranking por tener pocos minutos con dato: ', 'Left out, too few minutes with data: ')}${r.no.map((x) => esc(`${x.p.partido.local} – ${x.p.partido.visitante}`)).join(', ')}.</p>` : ''}
        <p class="acx-nota">${Lg('Promedio del índice en la ventana. El último número dice cuántos minutos tienen dato; entran los partidos con al menos el 80 %.', 'Index average in the window. The last figure is minutes with data. At least 80 % of minutes needed.')}</p></section></div></div>`;
  }
  function dibujar() {
    const c = document.querySelector('[data-prsg]'); if (!c) return;
    const d = actual(), W = Math.max(240, Math.round(c.clientWidth)), m = Math.min(U.prsM || d.partido.minuto, d.partido.minuto);
    c.innerHTML = svg(d, W, {eventos: U.prsEv !== false, sel: U.prsM ? m : 0}); c.dataset.w = W;
    const l = document.querySelector('[data-prslee]'); if (l) l.innerHTML = lectura(d, m);
    const r = document.querySelector('[data-prsm]'); if (r) { r.value = m; r.setAttribute('aria-valuetext', l ? l.textContent : ''); }
  }

  /* ---------------- enrutado: se cuelga de #admin y del menú de AD Admin sin editar admin-centro.js ---------------- */
  const prev = V.admin;
  V.admin = (arg) => {
    if (String(arg || '').split('/')[0] !== 'presion') return typeof prev === 'function' ? prev(arg) : '';
    if (real() && !rolReal()) return typeof prev === 'function' ? prev(arg) : '';
    const pv = A.adminCentro && A.adminCentro.puedeVer;
    if (pv && !pv('lab')) return `<div class="acx-pag"><div class="acx-vacio"><h1>${Lg('Presión por minuto', 'Pressure per minute')}</h1><p>${Lg('Tu rol no tiene acceso al laboratorio. Solo admin y analista.', 'Admins and analysts only.')}</p></div></div>`;
    return vista();
  };
  const esta = () => /^#admin-presion/.test(location.hash);
  const d0 = A.despues;
  A.despues = (v) => {
    if (typeof d0 === 'function') d0(v);
    if (v !== 'admin') return;
    try {
      const lab = document.querySelector('.acx-areas a[href="#admin-lab"]');
      if (lab && !lab.classList.contains('bloq') && !document.querySelector('.acx-areas a[href="#admin-presion"]')) {
        const li = lab.closest('li').cloneNode(true), a = li.querySelector('a'); a.href = '#admin-presion'; a.removeAttribute('aria-current');
        const b = a.querySelector('b'), s = a.querySelector('small'); if (b) b.textContent = Lg('Presión por minuto', 'Pressure per minute'); if (s) s.textContent = Lg('Privado: diseño con datos de ejemplo', 'Private: design with sample data');
        if (esta()) a.setAttribute('aria-current', 'page');
        lab.closest('li').after(li);
        if (esta() && innerWidth < 1100) { const box = li.closest('.acx-grupos'), ul = li.closest('.acx-areas'); for (const c of [box, ul]) if (c && c.scrollWidth > c.clientWidth + 1) c.scrollLeft += li.getBoundingClientRect().left - c.getBoundingClientRect().left - 12; }
      }
      if (esta()) dibujar();
    } catch (e) { /* nunca rompe la consola */ }
  };
  const refresca = (sel) => { A.rerender(); const n = sel && document.querySelector(sel); if (n) n.focus({preventScroll: true}); };
  document.addEventListener('change', (e) => { const k = e.target.dataset && e.target.dataset.prs; if (!k) return; if (k === 'P') { U.prsP = +e.target.value; U.prsM = 0; } else U.prsE = e.target.value; refresca(`[data-prs="${k}"]`); });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-prsev],[data-prsn]'); if (!t) return;
    if (t.dataset.prsn) { U.prsN = +t.dataset.prsn; refresca(`[data-prsn="${U.prsN}"]`); } else { U.prsEv = U.prsEv === false; refresca('[data-prsev]'); }
  });
  document.addEventListener('input', (e) => { if (e.target.dataset && e.target.dataset.prsm != null) { U.prsM = +e.target.value; dibujar(); } });
  const tocar = (e) => {
    const c = e.target.closest && e.target.closest('[data-prsg]'), s = c && c.querySelector('svg'); if (!s || (e.type === 'pointermove' && e.pointerType === 'mouse' && !e.isPrimary)) return;
    const m = Math.ceil((e.clientX - s.getBoundingClientRect().left - +s.dataset.x0) / +s.dataset.paso), q = Math.max(1, Math.min(actual().partido.minuto, m));
    if (q !== U.prsM) { U.prsM = q; dibujar(); }
  };
  document.addEventListener('pointerdown', tocar); document.addEventListener('pointermove', tocar);
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { const c = document.querySelector('[data-prsg]'); if (c && +c.dataset.w !== Math.round(c.clientWidth)) dibujar(); }, 120); });
  window.ADX = Object.assign(window.ADX, {presionLab: {bloques, ventana, ranking, svg, ejemplos}});
  if (esta()) setTimeout(() => A.rerender(), 0);
})();
