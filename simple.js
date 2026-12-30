/* simple.js · AD Analytics en cuatro pantallas (aprobado por FAVIO el 30-dic-2026 como versión de prueba)
   Partidos · En vivo · Mi boleta · Historial. Nada se borra: todo lo demás queda en #mas, ordenado por tarea, y las pantallas
   completas siguen en #inicio-completo, #partidos-completa y #jugada-completa.
   APAGADO por defecto: el público ve la web de siempre. Se enciende en un navegador con ?simple=1 (o desde #mas) y se apaga con ?simple=0.
   No hace cuentas propias: los % salen de jugada.js (modelo publicado y su versión en vivo) y la presión de monitor.js.
   Va al final de index.html, porque envuelve las vistas que ya armaron los otros archivos. Para volver atrás alcanza con quitar el <script>. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S || !A.jugada) return;
  const {S, V, esc} = A, J = A.jugada, K = 'ad_simple';
  const LG = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() : (S.cfg && S.cfg.lang) || 'es');
  const T = (es, en) => (LG() === 'en' ? en : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  let activo = lee(K) === '1' || window.AD_SIMPLE === true;
  try { const q = new URLSearchParams(location.search).get('simple'); if (q === '1' || q === '0') { activo = q === '1'; guarda(K, q); } } catch (e) { /* sin URL */ }
  const on = () => activo;
  /* Mi boleta e Historial: solo para FAVIO (rol admin confirmado por el servidor) hasta que haya respuesta legal (V17, tarea 2).
     AD_PRUEBA_PRIVADA la define únicamente la copia privada de prueba, que no usa el servidor. */
  const rol = () => { try { const c = A.cuenta, x = c && c.estado && c.estado() === 'listo' && c.sesion && c.sesion(); return (x && x.rol) || null; } catch (e) { return null; } };
  /* Interruptor (FAVIO 30-dic 17:46: los porcentajes quedan públicos por ahora, como estadística y sin recomendar).
     Con 'privado' los % del modelo, el registro y los simuladores los ve solo FAVIO, y el público queda con datos y estadísticas. */
  const PORCENTAJES = window.AD_PORCENTAJES === 'privado' ? 'privado' : 'publico';
  const verPct = () => PORCENTAJES === 'publico' || privado();
  const RUTAS_PCT = ['probabilidades', 'mercados', 'modelos', 'espejo', 'prueba', 'lab', 'simulador', 'desafio', 'boleta', 'destacados', 'analizador'];
  let comoPublico = false;   /* FAVIO puede mirar la web como la vería cualquiera (Más funciones) */
  const privado = () => !comoPublico && duenio();
  const duenio = () => window.AD_PRUEBA_PRIVADA === true || rol() === 'admin';

  /* ---------- formato ---------- */
  const nf = (x, d = 0) => Number(x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d});
  const pc = (x) => (x == null || !Number.isFinite(x) ? T('s/d', 'n/a') : x > 0 && x < 0.005 ? '<1 %' : x < 1 && x > 0.995 ? '>99 %' : nf(100 * x) + ' %');
  const hora = (f) => new Date(f).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const clave = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const masDias = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1), minus = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const ic = (k, n) => (A.CP && A.CP.ic ? A.CP.ic(k, n || 22) : '');

  /* ---------- partidos: nuestra base + agenda completa del proveedor, sin repetir ---------- */
  const VIVO = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT']), FIN = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);
  const U = {dia: 0, lg: '', ab: null, todos: null, cap: false};
  const eqB = (id) => { const e = S.E && S.E[id]; return {n: (e && (e.s || e.n)) || '?', e: e && e.e}; };
  const compB = (c) => (S.C || []).find((x) => x.c === c) || {n: c};
  const previa = (x) => { const f = x.api && A.fichaAF && A.fichaAF(x.api); return f && f.prev && Array.isArray(f.prev.eq) && f.prev.eq.length ? f.prev.eq : null; };
  const nomApi = (x, lado) => { const f = x.api && A.fichaAF && A.fichaAF(x.api), n = f && (lado ? f.v : f.l); return typeof n === 'string' ? n : Array.isArray(n) ? n[1] : null; };
  let CACHE = null;
  function filas() {
    const LH = A.ligasHoy && A.ligasHoy(), AG = A.agendaTodas && A.agendaTodas();
    const sello = [S.P && S.P.length, S.gen, LH && LH.generado, AG && AG.generado].join('|');
    if (CACHE && CACHE.sello === sello) return CACHE.F;
    const desde = masDias(-1).setHours(0, 0, 0, 0), hasta = masDias(8).setHours(0, 0, 0, 0);
    const enl = new Map(((A.enlacesBase && A.enlacesBase()) || []).map((p) => [p.base, p.id])), usados = new Set(enl.values());
    const F = [];
    for (const p of S.P || []) { const t = Date.parse(p.f); if (!(t >= desde && t < hasta) || ['CANCELLED', 'POSTPONED'].includes(p.st)) continue;
      F.push({id: 'b' + p.id, p, api: enl.get(p.id) || null, f: p.f, lg: compB(p.c).n, pais: '', L: eqB(p.l), W: eqB(p.v)}); }
    const vistos = new Set();
    for (const D of [LH, AG]) for (const q of (D && D.partidos) || []) {
      const t = Date.parse(q.f); if (usados.has(q.id) || vistos.has(q.id) || !(t >= desde && t < hasta) || q.st === 'CANC') continue; vistos.add(q.id);
      const l = D.L && D.L.get(q.lg); F.push({id: 'a' + q.id, q, api: q.id, f: q.f, lg: (l && l.n) || '', pais: (l && l.pais) || '', L: {n: q.l[1], e: q.l[2]}, W: {n: q.v[1], e: q.v[2]}}); }
    F.sort((a, b) => a.f.localeCompare(b.f) || a.L.n.localeCompare(b.L.n));
    CACHE = {sello, F}; return F;
  }
  /* estado actual: el dato en vivo del proveedor manda; si es viejo se dice «sin confirmar» */
  function estado(x) {
    const LH = A.ligasHoy && A.ligasHoy(), a = x.api && ((LH && LH.partidos.find((q) => q.id === x.api)) || x.q), v = x.api && A.vivoAF && A.vivoAF(x.api);
    const p = x.p, o = {k: 'prog', min: null, gl: null, gv: null, rl: 0, rv: 0};
    if (a) {
      const e = A.estadoPartidoAF ? A.estadoPartidoAF(a) : 'prog', s = v && !(v.estado === 'NS' && a.st !== 'NS') ? {st: v.estado, gl: v.gl, gv: v.gv, min: v.minuto, hl: v.hl, hv: v.hv} : a;
      o.k = e === 'vivo' || e === 'desc' ? 'vivo' : e; o.ht = s.st === 'HT'; o.min = s.min; o.gl = s.gl; o.gv = s.gv; o.hl = s.st === '1H' ? null : s.hl; o.hv = s.st === '1H' ? null : s.hv; if (v) { o.rl = Number(v.rojas_l) || 0; o.rv = Number(v.rojas_v) || 0; }
      if (o.k !== 'prog' || !p || p.st !== 'FINISHED') return o;
    }
    if (!p) return o;
    o.gl = p.gl; o.gv = p.gv; o.min = p.min;
    if (p.st === 'FINISHED' && p.gl != null) o.k = 'fin';
    else if (['IN_PLAY', 'PAUSED'].includes(p.st)) { o.k = p.min != null ? 'vivo' : 'sinconf'; o.ht = p.st === 'PAUSED'; }
    else if (Date.parse(p.f) < Date.now() - 15 * 60e3) o.k = 'sinconf';
    return o;
  }
  const conM = (x) => !!(verPct() && x.p && x.p.m && x.p.m.p1 != null);
  /* datos del partido en juego con el formato que valida jugada.js */
  const enV = (e) => { if (e.k !== 'vivo' || e.min == null || e.gl == null) return null; const v = {min: e.ht ? 45 : Math.min(120, Number(e.min)), gl: Number(e.gl), gv: Number(e.gv), rl: e.rl, rv: e.rv}; if (e.hl != null && e.hv != null) { v.hl = Number(e.hl); v.hv = Number(e.hv); } return J.validarV(v).length ? null : v; };
  const prob = (p, V0, k, g) => { try { return V0 ? J.pElecVivo(p, k, g, '', '', '', V0) : J.pElec(p, k, g); } catch (e) { return null; } };
  const GOL = () => [['T:o:1.5', T('Más de 1,5 goles', 'Over 1.5 goals')], ['T:o:2.5', T('Más de 2,5 goles', 'Over 2.5 goals')], ['T:u:2.5', T('Menos de 2,5 goles', 'Under 2.5 goals')], ['btts', T('Ambos marcan', 'Both teams score')]];
  const escudo = (u) => (u ? `<img src="${esc(u)}" alt="" width="20" height="20" loading="lazy" onerror="this.style.visibility='hidden'">` : '<i class="sx-noe" aria-hidden="true"></i>');
  const equipo = (x, lado, e) => { const q = lado ? x.W : x.L, o = x.api && A.puestoForma ? A.puestoForma(x.api, lado, nomApi(x, lado)) : null, g = lado ? e.gv : e.gl;
    return `<span class="sx-e">${escudo(q.e)}<span class="sx-nm">${esc(q.n)}</span>${o && A.pfChip ? A.pfChip(o) : ''}${e.k !== 'prog' && g != null ? `<b class="sx-g">${g}</b>` : ''}</span>`; };
  const cuando = (x, e) => (e.k === 'vivo' ? `<span class="sx-t vivo"><b>${e.ht ? T('ET', 'HT') : esc(String(e.min ?? '')) + "'"}</b></span>` : `<span class="sx-t"><b>${hora(x.f)}</b>${e.k === 'fin' ? `<small>${T('Final', 'Final')}</small>` : e.k === 'sinconf' ? `<small>${T('sin confirmar', 'unconfirmed')}</small>` : e.k === 'parado' ? `<small>${T('suspendido', 'suspended')}</small>` : ''}</span>`);
  const pcV = (x, V0) => (V0 && x != null && x > 1 - 1e-6 ? T('ya se dio', 'done') : V0 && x != null && x < 1e-9 ? T('ya no', 'no longer') : pc(x));
  const elegidas = (id) => { const x = J.leer().find((q) => String(q.id) === String(id)); return new Set(x ? J.items(x).map((q) => q.key) : []); };
  function opciones(p, V0) {
    const y = elegidas(p.id), l = eqB(p.l).n, v = eqB(p.v).n;
    if (!privado()) y.clear();
    const b = (key, t, pr) => !privado() ? `<div class="sx-o"><span>${esc(t)}</span><b>${pcV(pr, V0)}</b></div>` : `<button type="button" class="sx-o" data-mkadd="${p.id}|${key}" data-sx-op="1" aria-pressed="${y.has(key)}"><span>${esc(t)}</span><b>${pcV(pr, V0)}</b></button>`;
    return `<div class="sx-os tres">${[T(`Gana ${l}`, `${l} win`), T('Empate', 'Draw'), T(`Gana ${v}`, `${v} win`)].map((t, i) => b('k|' + i, t, prob(p, V0, i, ''))).join('')}</div><div class="sx-os">${GOL().map(([g, t]) => b('g|' + g, t, prob(p, V0, -1, g))).join('')}</div>`;
  }
  /* datos observados de los dos equipos: siempre con cuántos partidos se contaron (k de n); si falta, s/d */
  function datos(x) {
    const E = previa(x); if (!E) return '';
    const q = [0, 1].map((l) => { const n = nomApi(x, l); return E.find((z) => z.n === n) || E[l] || {}; });
    const kn = (z, k) => (z.r10 && z.r10.n ? T(`${Math.round(z.r10[k] * z.r10.n / 100)} de ${z.r10.n}`, `${Math.round(z.r10[k] * z.r10.n / 100)} of ${z.r10.n}`) : 's/d'), pr = (v, d = 1) => (Number.isFinite(v) ? nf(v, d) : 's/d');
    const F = [[T('Puntos en los últimos 5', 'Points, last 5'), (z) => (z.momento && Number.isFinite(z.momento.p5) ? T(`${z.momento.p5} de 15`, `${z.momento.p5} of 15`) : 's/d')], [T('Partidos con más de 2,5 goles', 'Matches over 2.5 goals'), (z) => kn(z, 'o25')], [T('Partidos en que marcaron los dos', 'Both teams scored'), (z) => kn(z, 'btts')],
      [T('Goles a favor por partido', 'Goals for per match'), (z) => pr(z.r10 && z.r10.gf)], [T('Goles en contra por partido', 'Goals against per match'), (z) => pr(z.r10 && z.r10.gc)], [T('Remates por partido', 'Shots per match'), (z) => pr(z.st5 && z.st5.rem)], [T('Córners por partido', 'Corners per match'), (z) => pr(z.st5 && z.st5.cor)]];
    return `<table class="sx-tb"><caption>${T('Datos observados, no son probabilidades', 'Observed data, not probabilities')}</caption><thead><tr><th scope="col">${T('Dato', 'Stat')}</th><th scope="col">${esc(x.L.n)}</th><th scope="col">${esc(x.W.n)}</th></tr></thead><tbody>${F.map(([t, g]) => `<tr><th scope="row">${t}</th><td>${g(q[0])}</td><td>${g(q[1])}</td></tr>`).join('')}</tbody></table>`;
  }
  function fila(x) {
    const e = estado(x), V0 = conM(x) ? enV(e) : null, ab = U.ab === x.id;
    const cuerpo = `${cuando(x, e)}<span class="sx-eqs">${equipo(x, 0, e)}${equipo(x, 1, e)}</span>`;
    const dt = ab ? datos(x) : '';
    if (!conM(x)) {
      const n0 = verPct() ? `<span class="sx-n"><small>${T('sin estimación', 'no estimate')}</small></span>` : '<span></span>';
      if (previa(x)) return `<div class="sx-p${ab ? ' ab' : ''}"><button type="button" class="sx-f" data-sx-ab="${x.id}" aria-expanded="${ab}">${cuerpo}${n0}</button>${ab ? `<div class="sx-d">${dt}<p class="sx-ir"><a class="btn" href="#prepartido">${T('Más estadísticas', 'More statistics')}</a>${e.k === 'vivo' ? `<button type="button" class="btn" data-sx-vivo="${x.api}">${T('Ver en vivo', 'Watch live')}</button>` : ''}</p></div>` : ''}</div>`;
      const fi = x.api && A.fichaAF && A.fichaAF(x.api), h = x.p && verPct() ? '#partido-' + x.p.id : fi ? '#ficha-' + x.api : e.k === 'vivo' ? '#envivo' : '';
      const n = n0;
      return `<div class="sx-p">${h ? `<a class="sx-f" href="${h}">${cuerpo}${n}</a>` : `<div class="sx-f">${cuerpo}${n}</div>`}</div>`;
    }
    const m = x.p.m, P = V0 ? [0, 1, 2].map((i) => prob(x.p, V0, i, '')) : [m.p1, m.px, m.p2], k = P.indexOf(Math.max(...P)), q = [T('local', 'home'), T('empate', 'draw'), T('visitante', 'away')];
    let num;
    if (e.k === 'fin') { const r = e.gl > e.gv ? 0 : e.gl === e.gv ? 1 : 2; num = `<span class="sx-n"><b class="${r === k ? 'ok' : 'no'}">${r === k ? T('Se dio', 'Happened') : T('No se dio', 'Did not')}</b><small>${T('tenía', 'had')} ${q[k]} ${pc(P[k])}</small></span>`; }
    else num = `<span class="sx-n"><b>${pc(P[k])}</b><small>${q[k]}${e.k === 'sinconf' ? ' · ' + T('antes', 'pre-match') : ''}</small></span>`;
    const det = !ab ? '' : `<div class="sx-d">${e.k === 'fin' ? '' : `<p>${V0 ? T('Con el marcador de ahora.', 'With the current score.') : T('Antes del partido.', 'Before the match.')}${privado() ? ' ' + T('Tocá lo que quieras sumar a tu boleta.', 'Tap to add to your slip.') : ''}</p>${opciones(x.p, V0)}`}${dt}
      <p class="sx-ir"><a class="btn" href="#partido-${x.p.id}">${T('Ver el análisis completo', 'Full analysis')}</a>${e.k === 'vivo' && x.api ? `<button type="button" class="btn" data-sx-vivo="${x.api}">${T('Ver en vivo', 'Watch live')}</button>` : ''}${e.k !== 'fin' && privado() && elegidas(x.p.id).size ? `<a class="btn pri" href="#jugada">${T('Ver mi boleta', 'See my slip')}</a>` : ''}</p></div>`;
    return `<div class="sx-p${ab ? ' ab' : ''}"><button type="button" class="sx-f" data-sx-ab="${x.id}" aria-expanded="${ab}">${cuerpo}${num}</button>${det}</div>`;
  }
  const pie = () => `<footer class="sx-pie">${verPct() ? `<a href="#prueba">${T('Así nos fue', 'Track record')}</a>` : ''}<a href="#fuentes">${T('Fuentes de datos', 'Data sources')}</a><a href="#mas">${T('Más funciones', 'More features')}</a></footer>`;

  function partidos() {
    if (!S.P) return `<section class="sx"><h1>${T('Partidos', 'Matches')}</h1><p>${T('Cargando partidos…', 'Loading matches…')}</p></section>`;
    const F = filas(), k = clave(masDias(U.dia)), D = F.filter((x) => clave(x.f) === k), M = D.filter((x) => (verPct() ? conM(x) : !!previa(x)));
    const cargando = !(A.ligasHoy && A.ligasHoy()) || !(A.agendaTodas && A.agendaTodas());
    const todos = U.todos == null ? !M.length : U.todos, base = todos ? D : M;
    const ligas = [...new Map(base.map((x) => [x.lg + '|' + x.pais, x])).entries()].sort((a, b) => a[1].lg.localeCompare(b[1].lg));
    if (U.lg && !ligas.some(([z]) => z === U.lg)) U.lg = '';
    const L = base.filter((x) => !U.lg || x.lg + '|' + x.pais === U.lg);
    const est = new Map(L.map((x) => [x.id, estado(x).k])), ord = (x) => ({vivo: 0, sinconf: 1, prog: 2, parado: 3, fin: 4}[est.get(x.id)] ?? 2);
    L.sort((a, b) => ord(a) - ord(b) || a.f.localeCompare(b.f));
    const dia = (n) => (n === -1 ? T('Ayer', 'Yesterday') : n === 0 ? T('Hoy', 'Today') : n === 1 ? T('Mañana', 'Tomorrow') : mayus(masDias(n).toLocaleDateString(loc(), {weekday: 'short', day: 'numeric'})));
    const G = []; for (const x of L) { const z = x.lg + '|' + x.pais, g = G.find((q) => q.z === z); if (g) g.L.push(x); else G.push({z, n: x.lg, pais: x.pais, L: [x]}); }
    return `<section class="sx"><h1>${T('Partidos', 'Matches')}</h1>
      <div class="sx-dias" role="group" aria-label="${T('Día', 'Day')}">${[-1, 0, 1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" data-sx-dia="${n}" aria-pressed="${n === U.dia}">${dia(n)}</button>`).join('')}</div>
      <div class="sx-fl"><div class="sx-seg" role="group" aria-label="${T('Qué partidos mostrar', 'Which matches')}"><button type="button" data-sx-todos="0" aria-pressed="${!todos}">${(verPct() ? T('Con porcentajes', 'With percentages') : T('Con estadísticas', 'With statistics'))} (${M.length})</button><button type="button" data-sx-todos="1" aria-pressed="${todos}">${T('Todos', 'All')} (${cargando ? '…' : D.length})</button></div>
        <label class="sx-sel"><span class="sr">${T('Liga', 'League')}</span><select data-sx-liga="1"><option value="">${T('Todas las ligas', 'All leagues')}</option>${ligas.map(([z, x]) => `<option value="${esc(z)}" ${z === U.lg ? 'selected' : ''}>${esc(x.lg)}${x.pais ? ' · ' + esc(x.pais) : ''}</option>`).join('')}</select></label></div>
      ${G.map((g) => `<section class="sx-lg"><h2>${esc(g.n)}${g.pais ? ` <small>${esc(g.pais)}</small>` : ''}</h2><div class="sx-ps">${g.L.map(fila).join('')}</div></section>`).join('') || `<p class="sx-va" role="status">${cargando ? T('Cargando partidos…', 'Loading matches…') : todos ? T('No hay partidos para ese día.', 'No matches that day.') : T('Ese día no tenemos estos datos. Tocá «Todos» para ver el resto.', 'No data that day. Tap “All”.')}</p>`}
      <p class="sx-nota">${verPct() ? T('Número grande: la mayor de las tres estimaciones de nuestro modelo estadístico (local, empate o visitante). Si está en juego, ya cuenta el marcador y el minuto. No es una garantía ni una recomendación.', 'Big number: our statistical model estimate. In play it uses score and minute. Not a guarantee nor a recommendation.') : T('Tocá un partido para ver sus estadísticas.', 'Tap a match for its statistics.')}</p>${A.pfLeyenda ? A.pfLeyenda() : ''}${pie()}</section>`;
  }

  /* ---------- Mi boleta ---------- */
  const apiDe = (id) => { const x = filas().find((q) => q.p && String(q.p.id) === String(id)); return x ? x.api : null; };
  const vivoOk = (x) => !!(x.vivo && x.pv != null);
  const fin = (x) => vivoOk(x) && x.vivo.estado === 'FINISHED';
  const actual = (x) => (vivoOk(x) ? x.pv : x.p);
  const nombre = (x) => J.items(x).filter((q) => q.on);
  function lectura() {   /* lo único que se calcula acá es ordenar lo que ya entrega jugada.js */
    const L = J.leer(), A0 = L.filter((x) => J.conModelo(x) && nombre(x).length), R = A0.map((x) => ({x, p: actual(x), s: J.sels(x)}));
    const total = J.total(A0), antes = A0.some((x) => x.p == null) ? null : A0.reduce((a, x) => a * x.p, 1);
    return {L, R, fuera: L.filter((x) => !A0.includes(x)), total: A0.length ? total : null, antes, vivo: A0.some(vivoOk)};
  }
  const txt = (r) => r.s.A.map((q, i) => (i ? minus(q.txt) : q.txt)).join(T(' y ', ' and '));
  function boleta() {
    const B = lectura(), cap = U.cap && A.boleta ? `<section class="sx-cap" id="sx-cap"><h2>${T('Subir una captura', 'Upload a screenshot')}</h2>${A.boleta.bloque()}</section>` : '';
    const bCap = A.boleta ? `<button type="button" class="btn" data-sx-cap="1" aria-expanded="${!!U.cap}">${U.cap ? T('Cerrar la captura', 'Close screenshot') : T('Subir captura', 'Upload screenshot')}</button>` : '';
    if (!B.L.length) return `<section class="sx"><h1>${T('Mi boleta', 'My slip')}</h1><p class="sx-va">${T('Sumá selecciones desde Partidos o subí la captura de una boleta. Acá vas a ver qué probabilidad tiene de cumplirse entera.', 'Add picks from Matches or upload a slip screenshot. You will see the probability of the whole slip here.')}</p><div class="sx-ac"><a class="btn pri" href="#partidos">${T('Elegir partidos', 'Pick matches')}</a>${bCap}</div>${cap}${pie()}</section>`;
    const pend = B.R.filter((r) => r.p != null && !fin(r.x)), floja = pend.length && B.R.length > 1 ? pend.reduce((a, r) => (r.p < a.p ? r : a)) : null;
    const sin = floja && B.total != null && floja.p > 0 ? B.R.reduce((a, r) => (r === floja ? a : a * r.p), 1) : null;
    const ind = B.R.every((r) => r.s.A.every((q) => q.p != null)) ? B.R.reduce((a, r) => a * r.s.A.reduce((b, q) => b * q.p, 1), 1) : null, varias = B.R.some((r) => r.s.A.length > 1);
    const li = (r) => { const x = r.x, v = x.vivo, api = vivoOk(x) && !fin(x) ? apiDe(x.id) : null;
      return `<li class="sx-b"><div class="sx-bh"><span class="sx-bp">${esc(x.t)}</span><b>${fin(x) ? (r.p >= 0.5 ? T('Se cumplió', 'Won') : T('No se cumplió', 'Lost')) : pc(r.p)}</b></div>
        ${vivoOk(x) ? `<p class="sx-bv">${fin(x) ? T('Terminó', 'Full time') : `<span class="vivo">${v.estado === 'PAUSED' ? T('Entretiempo', 'Half-time') : v.min + "'"}</span>`} ${v.gl} – ${v.gv}<span> · ${T('antes del partido era', 'pre-match')} ${pc(x.p)}</span></p>` : `<p class="sx-bv">${(() => { const p = S.byId && S.byId.get(Number(x.id)); return p ? mayus(new Date(p.f).toLocaleDateString(loc(), {weekday: 'short', day: 'numeric', month: 'short'})) + ' · ' + hora(p.f) : ''; })()}</p>`}
        <ul>${r.s.A.map((q) => { const va = J.vaVa(q, x); return `<li><span>${esc(q.txt)}${va ? `<small>${va}</small>` : ''}</span>${r.s.A.length > 1 ? `<em>${pcV(vivoOk(x) ? q.pv : q.p, vivoOk(x))}</em>` : ''}<button type="button" class="sx-x" data-sx-quitar="${esc(x.id + '|' + q.key)}" aria-label="${esc(T('Quitar ', 'Remove ') + q.txt + ', ' + x.t)}">×</button></li>`; }).join('')}</ul>
        ${r === floja ? `<p class="sx-fj">${T('La más floja de la boleta', 'Weakest pick')}</p>` : ''}${api ? `<button type="button" class="btn" data-sx-vivo="${api}">${T('Ver en vivo', 'Watch live')}</button>` : ''}</li>`; };
    const n = B.total == null ? null : 100 * B.total;
    return `<section class="sx"><h1>${T('Mi boleta', 'My slip')}</h1><div class="sx-bg">
      <aside class="sx-k" aria-label="${T('Resultado de la boleta', 'Slip result')}"><p>${B.vivo ? T('Se cumple entera, ahora', 'Whole slip, right now') : T('Se cumple entera', 'Whole slip')}</p>
        <div class="sx-big">${B.R.length ? pc(B.total) : '—'}</div>
        ${B.R.length && B.total == null ? `<p>${T('Falta un dato para calcular una de las selecciones. No inventamos el número.', 'Missing data for one pick. We do not make up numbers.')}</p>` : ''}
        ${B.vivo && B.antes != null ? `<p>${T('Antes de los partidos era', 'Before the matches it was')} <b>${pc(B.antes)}</b>.</p>` : ''}
        ${n != null && n >= 1 && n < 99.5 ? `<p>${T(`Más o menos ${nf(n)} de cada 100 como esta.`, `About ${nf(n)} in 100 slips like this.`)}</p>` : ''}
        ${sin != null && sin - B.total >= 0.005 ? `<p>${T('Sin', 'Without')} «${esc(txt(floja))}» ${T('sube a', 'it rises to')} <b class="ok">${pc(sin)}</b>.</p>` : ''}
        ${varias && !B.vivo && ind != null && B.antes != null && Math.abs(ind - B.antes) >= 0.005 ? `<p>${T(`Multiplicando cada parte por separado daría ${pc(ind)}. Lo calculamos junto porque dentro de un mismo partido las selecciones están relacionadas.`, `Multiplying each part would give ${pc(ind)}. Picks from one match are related, so we compute them together.`)}</p>` : ''}
        ${B.fuera.length ? `<p class="no">${T('Sin estimación, no entra en el número', 'No estimate, not included')}: ${B.fuera.map((x) => esc(x.t)).join(', ')}.</p>` : ''}
        <small>${B.R.length > 1 ? T('Entre partidos distintos suponemos que uno no influye en el otro. ', 'Different matches are assumed independent. ') : ''}${T('Es una estimación, no una garantía ni una recomendación.', 'An estimate, not a guarantee nor a recommendation.')}</small></aside>
      <div><ul class="sx-bl">${B.R.map(li).join('')}${B.fuera.map((x) => `<li class="sx-b"><div class="sx-bh"><span class="sx-bp">${esc(x.t)}</span><b>${T('s/d', 'n/a')}</b></div><button type="button" class="btn" data-sx-quitar="${esc(x.id)}">${T('Quitar', 'Remove')}</button></li>`).join('')}</ul>
        <div class="sx-ac"><a class="btn pri" href="#partidos">${T('Sumar partido', 'Add match')}</a>${bCap}<button type="button" class="btn" data-sx-guardar="1">${T('Guardar en Historial', 'Save to History')}</button><a class="btn" href="#jugada-completa">${T('Córners, tarjetas y más', 'Corners, cards and more')}</a><button type="button" class="btn" data-bjvac="1">${T('Vaciar', 'Clear')}</button></div>${U.av ? `<p class="sx-av" role="status">${U.av}</p>` : ''}</div></div>${cap}${pie()}</section>`;
  }

  /* ---------- Historial: boletas guardadas + registros de Mi banca, sin repetir ---------- */
  function registros() {
    const o = [];
    for (const g of J.guardados()) { let v; try { v = J.verificar(g); } catch (e) { continue; }
      o.push({t: g.creado, tit: g.partidos.map((q) => q.partido).join(' + '), sub: g.partidos.map((q) => q.acontecimientos.map((a) => a.texto).join(', ')).join(' · '), p: g.p_total, r: v.fin0 < v.n || v.ok == null ? 'pend' : v.ok === false ? 'no' : v.sd ? 'sd' : 'ok', ids: g.partidos.map((q) => String(q.id)).sort().join(), id: g.id}); }
    const b = A.banca && A.banca.leer ? A.banca.leer() : null;
    for (const r of (b && b.reg) || []) { const p = r.prob > 0 ? (r.prob > 1 ? r.prob / 100 : r.prob) : null, ids = (r.piernas || []).map((q) => String(q.id)).sort().join(), e = {ganado: 'ok', perdido: 'no', pendiente: 'pend'}[r.estado] || 'otro';
      const ig = ids && o.find((q) => q.id && q.ids === ids && p != null && q.p != null && Math.abs(q.p - p) < 0.006); if (ig) { if (e === 'ok' || e === 'no') ig.r = e; continue; }
      o.push({t: r.fecha, tit: r.partido, sub: r.acontecimiento, p, r: e}); }
    return o.sort((a, z) => String(z.t).localeCompare(String(a.t)));
  }
  function historial() {
    const R = registros(), C = R.filter((r) => (r.r === 'ok' || r.r === 'no') && r.p != null), g = C.filter((r) => r.r === 'ok').length, e = C.reduce((a, r) => a + r.p, 0);
    const ES = {ok: [T('Se cumplió', 'Won'), 'ok'], no: [T('No se cumplió', 'Lost'), 'no'], pend: [T('Pendiente', 'Pending'), ''], sd: [T('Sin verificar', 'Unverified'), ''], otro: [T('Anulada o parcial', 'Void or partial'), '']};
    return `<section class="sx"><h1>${T('Historial', 'History')}</h1><div class="sx-bg">
      <aside class="sx-k"><p>${T('Boletas cumplidas', 'Slips won')}</p><div class="sx-big">${C.length ? T(`${g} de ${C.length}`, `${g} of ${C.length}`) : '—'}</div>
        ${C.length ? `<p>${T('Lo esperable según los porcentajes era', 'Expected from the percentages')}: <b>${nf(e, 1)}</b>.</p>${C.length < 30 ? `<p>${T('Con menos de 30 boletas todavía no se distingue la habilidad de la suerte.', 'With fewer than 30 slips, skill and luck cannot be told apart.')}</p>` : ''}` : `<p>${T('Cuando termine una boleta guardada, acá vas a ver cuántas cumpliste contra cuántas eran esperables.', 'When a saved slip ends you will see wins against expected wins.')}</p>`}
        <details><summary>${T('Mi capital (opcional)', 'My bankroll (optional)')}</summary><p>${T('Si querés llevar cuánta plata pusiste y cuánto volvió, está en Mi banca. No hace falta para usar la página. Solo mayores de 18.', 'To track money, use My bankroll. It is optional. 18+ only.')}</p><a class="btn" href="#banca">${T('Abrir Mi banca', 'Open My bankroll')}</a></details></aside>
      <div>${R.length ? `<ul class="sx-hl">${R.slice(0, 60).map((r) => `<li><div><b>${esc(r.tit)}</b><span>${esc(r.sub || '')}</span><small>${esc(new Date(String(r.t).length === 10 ? r.t + 'T12:00:00' : r.t).toLocaleDateString(loc(), {day: 'numeric', month: 'short'}))}${r.p != null ? ` · ${T('tenía', 'had')} ${pc(r.p)}` : ''}</small></div><em class="${ES[r.r][1]}">${ES[r.r][0]}</em>${r.id ? `<button type="button" class="btn" data-bjrest="${esc(r.id)}" aria-label="${esc(T('Abrir ', 'Open ') + r.tit)}">${T('Abrir', 'Open')}</button>` : ''}</li>`).join('')}</ul>` : `<p class="sx-va">${T('Todavía no guardaste boletas. Armá una y tocá «Guardar en Historial».', 'No saved slips yet.')}</p><a class="btn pri" href="#jugada">${T('Ir a Mi boleta', 'Go to My slip')}</a>`}
        ${R.some((r) => r.r === 'sd') ? `<p class="sx-nota">${T('«Sin verificar»: tiene córners, tarjetas o remates y todavía no guardamos el dato final para comprobarlos.', '“Unverified”: includes corners, cards or shots without a stored final figure.')}</p>` : ''}</div></div>${pie()}</section>`;
  }

  /* ---------- Más funciones: todo lo demás, una sola vez y por tarea ---------- */
  const MAS = () => [
    [T('Más de Partidos', 'More on Matches'), [['calendario', T('Calendario', 'Calendar')], ['competiciones', T('Ligas y países', 'Leagues and countries')], ['selecciones', T('Selecciones', 'National teams')], ['buscar', T('Buscar', 'Search')], ['destacados', T('Destacados del analista', 'Analyst picks')], ['hoy', T('Agenda de hoy, todas las ligas', 'Today, all leagues')], ['partidos-completa', T('Partidos, vista completa', 'Matches, full view')]]],
    [T('Analizar un partido', 'Analyse a match'), [['prepartido', T('Prepartido', 'Pre-match')], ['analizador', T('Comparar dos equipos', 'Compare two teams')], ['estadisticas', T('Estadísticas', 'Statistics')], ['mercados', T('Mercados', 'Markets')], ['probabilidades', T('Tabla de probabilidades', 'Probability table')]]],
    [privado() ? T('Más de Mi boleta', 'More on My slip') : T('Simular', 'Simulate'), [['jugada-completa', T('Análisis detallado', 'Detailed analysis')], ['boleta', T('Constructor de escenarios', 'Scenario builder')], ['simulador', T('Simulador histórico', 'Historical simulator')], ['desafio', T('Desafío del finde', 'Weekend challenge')]]],
    [T('Más de Historial', 'More on History'), [['banca', T('Mi banca', 'My bankroll')], ['seguimiento', T('Seguimiento y ROI', 'Tracking and ROI')], ['rendimiento', T('Mi rendimiento', 'My performance')], ['analisis', T('Análisis guardados', 'Saved analyses')], ['mi', T('Mi perfil', 'My profile')], ['portal', T('Mi portal personal', 'My portal')]]],
    [T('Cómo trabaja el modelo', 'How the model works'), [['prueba', T('Así nos fue', 'Track record')], ['espejo', T('Espejo de calibración', 'Calibration mirror')], ['modelos', T('Modelos y precisión', 'Models and accuracy')], ['lab', 'Research Lab'], ['fuentes', T('Fuentes de datos', 'Data sources')]]],
    [T('Cuenta', 'Account'), [['cuenta', T('Mi cuenta', 'My account')], ['perfil', T('Perfil y ajustes', 'Profile and settings')], ['planes', T('Planes', 'Plans')], ['ayuda', T('Ayuda', 'Help')], ['portada', T('AnalyticData: la empresa', 'AnalyticData: the company')], ...(rol() ? [['admin-usuarios', T('Roles y usuarios', 'Roles and users')], ['admin', T('Administración', 'Administration')]] : []), ...(A.analisisIA && A.analisisIA.esAdmin() ? [['analisisia', T('Análisis IA con AnalyticData', 'AI analysis')]] : [])]]
  ];
  const SOLO = ['destacados', 'boleta', 'jugada-completa', 'desafio', 'banca', 'seguimiento', 'rendimiento', 'analisis', 'portal', 'mi', 'lab'];   /* fuera del menú público: recomendación, juego o seguimiento de dinero */
  const mas = () => `<section class="sx"><h1>${T('Más funciones', 'More features')}</h1><p class="sx-nota">${T('Todo lo que ya tenías sigue acá, una sola vez.', 'Everything you had is still here, listed once.')}</p><div class="sx-mg">${MAS().map(([t, L]) => [t, L.filter(([h]) => V[h.split('-')[0]] && (privado() || !SOLO.includes(h)) && (verPct() || !RUTAS_PCT.includes(h)))]).filter(([, L]) => L.length).map(([t, L]) => `<nav aria-label="${esc(t)}"><h2>${esc(t)}</h2><ul>${L.map(([h, n]) => `<li><a href="#${h}">${esc(n)}</a></li>`).join('')}</ul></nav>`).join('')}</div>
    <div class="sx-ac">${duenio() ? `<button type="button" class="btn pri" data-sx-pub="1">${comoPublico ? T('Volver a verla como vos', 'Back to my view') : T('Verla como la ve el público', 'View as the public')}</button>` : ''}<button type="button" class="btn" data-sx-modo="0">${T('Volver a la versión completa', 'Back to the full version')}</button></div></section>`;

  /* ---------- vistas: solo se reemplazan cuando la versión simple está encendida ---------- */
  const v0 = {inicio: V.inicio, partidos: V.partidos, jugada: V.jugada, envivo: V.envivo};
  V.inicio = function (arg) { return on() && arg !== 'completo' ? partidos() : v0.inicio.call(this, arg === 'completo' ? undefined : arg); };
  V.partidos = function (arg) { return on() && !arg ? partidos() : v0.partidos.call(this, arg === 'completa' ? undefined : arg); };
  V.jugada = function (arg) { return on() && !arg ? (privado() ? boleta() : reservada(T('Mi boleta', 'My slip'))) : (arg === 'completa' && on() ? `<p class="sx-volver"><a class="btn" href="#jugada">‹ ${T('Volver a Mi boleta', 'Back to My slip')}</a></p>` : '') + v0.jugada.call(this, arg === 'completa' ? undefined : arg); };
  const reservada = (t) => `<section class="sx"><h1>${t}</h1><p class="sx-va">${T('Esta parte todavía está en prueba privada. Si sos el administrador, ingresá con tu cuenta.', 'This part is still in private testing.')}</p><div class="sx-ac"><a class="btn pri" href="#cuenta">${T('Ingresar', 'Log in')}</a><a class="btn" href="#partidos">${T('Ir a Partidos', 'Go to Matches')}</a></div>${pie()}</section>`;
  V.historial = () => (privado() ? historial() : reservada(T('Historial', 'History')));
  V.mas = mas;
  for (const k of RUTAS_PCT) { const f0 = V[k]; if (typeof f0 === 'function') V[k] = function () { return on() && !verPct() ? reservada(T('Sección en prueba', 'Section in testing')) : f0.apply(this, arguments); }; }
  /* En vivo es el monitor de siempre: acá solo se suma la tira con los partidos de la boleta */
  function tira() {
    const B = lectura(), E = B.R.filter((r) => vivoOk(r.x) && !fin(r.x)); if (!E.length) return '';
    return `<section class="sx-tira" aria-label="${T('Tu boleta en vivo', 'Your slip, live')}"><a class="sx-tt" href="#jugada"><span>${T('Tu boleta ahora', 'Your slip now')}</span><b>${pc(B.total)}</b></a>${E.map((r) => { const api = apiDe(r.x.id), v = r.x.vivo; return `<button type="button" ${api ? `data-sx-vivo="${api}"` : 'disabled'}><span><b>${esc(r.x.t)}</b> ${v.gl} – ${v.gv} <span class="vivo">${v.estado === 'PAUSED' ? T('ET', 'HT') : v.min + "'"}</span></span><small>${esc(txt(r))}: ${pc(r.p)}</small></button>`; }).join('')}</section>`;
  }
  V.envivo = function (arg) { const h = v0.envivo.call(this, arg); if (!on() || arg) return h; const t = privado() ? tira() : ''; return t ? h.replace('<div class="mo-bar">', t + '<div class="mo-bar">') : h; };

  /* ---------- menú único ---------- */
  const NAV = () => [['partidos', 'ball', T('Partidos', 'Matches')], ['envivo', 'play', T('En vivo', 'Live')], ['jugada', 'layers', T('Mi boleta', 'My slip')], ['historial', 'history', T('Historial', 'History')]].filter(([h]) => privado() || (h !== 'jugada' && h !== 'historial')).concat(privado() ? [] : [['prepartido', 'compare', T('Estadísticas', 'Statistics')], ['mas', 'grid', T('Más', 'More')]]);
  const PADRE = {inicio: 'partidos', partido: 'partidos', ficha: 'partidos', hoy: 'partidos', calendario: 'partidos', competicion: 'partidos', competiciones: 'partidos', selecciones: 'partidos', seleccion: 'partidos', buscar: 'partidos', equipo: 'partidos', prepartido: 'partidos', analizador: 'partidos', favoritos: 'partidos', boleta: 'jugada', banca: 'historial', seguimiento: 'historial', rendimiento: 'historial', analisis: 'historial', simulador: 'jugada'};
  const cuenta = () => { const n = J.leer().filter((x) => J.items(x).length).length; return n ? `<i class="sx-c">${n}<span class="sr"> ${T('partidos en la boleta', 'matches in the slip')}</span></i>` : ''; };
  let ult = '';
  function menu() {
    if (!on()) return;
    const sg = LG() + '|' + rol() + privado(), $ = (q) => document.querySelector(q), m = $('#menu'), s = $('#side'), t = $('#tabbar');
    const li = (cl, n) => NAV().map(([h, i, x]) => `<a class="${cl}" href="#${h}">${ic(i, n)}<span>${x}</span></a>`).join('');
    if (m && (!m.querySelector('.sx-n1') || ult !== sg)) { m.querySelectorAll('a').forEach((a) => a.remove()); m.insertAdjacentHTML('afterbegin', li('sx-n1', 20)); }
    if (t && (!t.querySelector('.sx-n1') || ult !== sg)) { t.innerHTML = li('sx-n1', 22); t.dataset.ae = LG(); }
    if (s) { const v = s.querySelector('nav.ae-nav'); if (!v || !v.classList.contains('sx-nav') || ult !== sg) {
      const h = `<nav class="ae-nav sx-nav" data-nav aria-label="${T('Secciones de AD Analytics', 'AD Analytics sections')}">${li('it', 19)}<hr>${privado() ? `<a class="it" href="#mas">${ic('grid', 19)}<span>${T('Más funciones', 'More features')}</span></a>` : ''}${verPct() ? `<a class="it" href="#prueba">${ic('chart', 19)}<span>${T('Así nos fue', 'Track record')}</span></a>` : ''}<a class="it" href="#cuenta">${ic('user', 19)}<span>${T('Mi cuenta', 'My account')}</span></a></nav>`;
      s.querySelectorAll('nav').forEach((n) => n.remove()); s.insertAdjacentHTML('afterbegin', h); } }
    ult = sg;
    document.querySelectorAll('#menu a[href="#jugada"],#tabbar a[href="#jugada"]').forEach((a) => { const c = a.querySelector('.sx-c'), n = cuenta(); if ((c ? c.outerHTML : '') !== n) { if (c) c.remove(); if (n) a.insertAdjacentHTML('beforeend', n); } });
    if (A.estructura && A.estructura.marcarActual) A.estructura.marcarActual();
  }
  const pintar = () => { document.body.classList.toggle('ad-simple', on()); document.body.classList.toggle('sin-pct', on() && !verPct()); menu(); };
  const d0 = A.despues;
  A.despues = function (v) { if (typeof d0 === 'function') d0.apply(this, arguments); try { pintar(); enTarjeta(); setTimeout(menu, 60); } catch (e) { console.error(e); } };
  /* dentro del partido abierto en En vivo: sumar a la boleta sin salir */
  function enTarjeta() {
    if (!on() || !/^#envivo$/.test(location.hash)) return;
    const c = document.querySelector('#app .mo-c.grande[data-mo-id]'); if (!c || c.querySelector('.sx-sum')) return;
    const x = filas().find((q) => q.api === Number(c.dataset.moId)), e = x && estado(x), V0 = x && conM(x) ? enV(e) : null; if (e && e.k === 'fin') return;
    if (!verPct()) return;
    const h = V0 ? `<p>${T('Cómo puede terminar, según nuestro modelo.', 'How it may end, per our model.')}${privado() ? ' ' + T('Tocá para sumarlo a tu boleta.', 'Tap to add to your slip.') : ''}</p>${opciones(x.p, V0)}` : `<p>${T('En este partido no tenemos estimación en vivo.', 'No live estimate for this match.')}</p>`;
    const p = c.querySelector('footer.mo-cf'), s = `<section class="sx-sum">${h}</section>`; if (p) p.insertAdjacentHTML('beforebegin', s); else c.insertAdjacentHTML('beforeend', s);
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-sx-dia],[data-sx-todos],[data-sx-ab],[data-sx-vivo],[data-sx-quitar],[data-sx-cap],[data-sx-modo],[data-sx-op],[data-sx-pub],[data-sx-guardar],[data-bjrest]'); if (!b) return;
    const d = b.dataset;
    if (d.sxOp) { setTimeout(() => J.refrescar(), 30); return; }   /* lo suma jugada.js (data-mkadd); acá solo se pide el dato en vivo */
    if (d.bjrest) { if (on() && /^#historial/.test(location.hash)) location.hash = '#jugada'; return; }
    if (d.sxPub) { comoPublico = !comoPublico; U.cap = false; location.hash = '#partidos'; A.rerender(); return; }
    if (d.sxGuardar) { const r = J.guardar(); U.av = r === 'ok' ? T('Guardada. La ves en <a href="#historial">Historial</a>.', 'Saved. See <a href="#historial">History</a>.') : r === 'ya' ? T('Esta boleta ya estaba guardada en <a href="#historial">Historial</a>.', 'Already saved in <a href="#historial">History</a>.') : T('No se pudo guardar en este navegador.', 'Could not save in this browser.'); A.rerender(); U.av = ''; return; }
    if (d.sxDia != null) { U.dia = Number(d.sxDia); U.ab = null; U.todos = null; }
    else if (d.sxTodos) U.todos = d.sxTodos === '1';
    else if (d.sxAb) U.ab = U.ab === d.sxAb ? null : d.sxAb;
    else if (d.sxCap) { U.cap = !U.cap; if (U.cap) setTimeout(() => { const c = document.getElementById('sx-cap'); if (c) c.scrollIntoView({block: 'start'}); }, 0); }
    else if (d.sxModo) { activo = d.sxModo === '1'; guarda(K, d.sxModo); location.hash = '#partidos'; location.reload(); return; }
    else if (d.sxVivo) { const M = A.monitorVivo; if (M && M.UI) { M.UI.foco = Number(d.sxVivo); M.UI.vista = 'enfoque'; M.UI.pais = ''; M.UI.soloFav = false; M.UI.soloStats = false; } if (/^#envivo$/.test(location.hash)) { A.rerender(); const c = document.querySelector('.mo-c.grande'); if (c) c.scrollIntoView({block: 'start'}); } else location.hash = '#envivo'; return; }
    else if (d.sxQuitar) { const [id, campo, cod] = d.sxQuitar.split('|'), L = J.leer(), i = L.findIndex((x) => String(x.id) === id); if (i < 0) return;
      if (campo) { const x = L[i], key = campo + '|' + cod; if (campo === 'k') x.k = -1; else x[campo] = String(x[campo]).split('&').filter((z) => z !== cod).join('&'); if (x.ps) delete x.ps[key]; if (x.off) x.off = x.off.filter((z) => z !== key); }
      if (!campo || !J.items(L[i]).length) L.splice(i, 1); J.poner(L); }
    A.rerender();
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t && t.dataset && t.dataset.sxLiga) { U.lg = t.value; A.rerender(); } });

  /* la primera vez que se usa la versión simple, En vivo abre con un solo partido grande y la lista al lado; después manda lo que elija la persona */
  if (on() && !lee('ad_simple_ev')) { guarda('ad_simple_ev', '1'); if (A.monitorVivo && A.monitorVivo.UI) A.monitorVivo.UI.vista = 'enfoque'; }
  /* de vuelta de una prueba, un enlace para reencender; el público nunca lo ve porque nunca tocó el interruptor */
  A.simple = {on, PADRE, filas, estado, lectura, registros, cerrarCaptura: () => { U.cap = false; }, VERSION: 'AD Analytics simple v1 (2026-12-30)'};
  if (!on()) { if (lee(K) === '0') document.addEventListener('DOMContentLoaded', volverASimple); return; }
  function volverASimple() { const s = document.getElementById('side'); if (s && !s.querySelector('[data-sx-modo]')) s.insertAdjacentHTML('beforeend', `<button type="button" class="btn" data-sx-modo="1">${T('Probar la versión simple', 'Try the simple version')}</button>`); }
  let vio = false; const espera = setInterval(() => { const l = !!(A.ligasHoy && A.ligasHoy() && A.agendaTodas && A.agendaTodas()); if (l && !vio) { vio = true; clearInterval(espera); if (/^#(inicio|partidos)?$/.test(location.hash) && !document.querySelector('#app select:focus')) A.rerender(); } }, 400);
  /* minuto y estado se redibujan aunque no cambie el marcador */
  setInterval(() => { if (!document.hidden && /^#(inicio|partidos|jugada)$/.test(location.hash) && !document.querySelector('#app select:focus,#app input:focus')) A.rerender(); }, 60e3);
  pintar();
  for (const id of ['side', 'tabbar', 'menu']) { const n = document.getElementById(id); if (n) new MutationObserver(() => { if (!n.querySelector('.sx-n1,.sx-nav')) menu(); }).observe(n, {childList: true}); }
  if (S.P && S.P.length && A.render) A.render();
})();
