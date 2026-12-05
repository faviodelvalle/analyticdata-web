/* AD SCOUTING · Player Intelligence & Recruitment (sección de AD Tactical con navegación propia)
   Órdenes de FAVIO del 4-dic-2026 (22 y 36 puntos) y decisión del 5-dic: "dentro de Tactical por ahora".
   Rutas:  #scouting                  panel de inicio con 10 módulos
           #scouting-jugadores        buscador de jugadores (banco propio, Wikidata CC0)
           #scouting-jugador-AD-JUG-… ficha con trayectoria
           #scouting-<módulo>         módulo todavía sin contenido: «Próximamente»
   Datos: data/scouting_jugadores.json y data/scouting_tray/NN.json (build/databank/exportar_scouting_web.py).
   Reglas: sin fotos (iniciales), sin lesiones públicas (internas hasta revisión legal), sin valores de terceros,
   menores de 18 excluidos, faltante = «Sin datos». Archivo propio: solo usa window.ADX. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V) return;
  const esc = A.esc || ((s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]));
  const D = {j: null, meta: null, err: false, pedido: false, tray: {}, trayPed: {}};
  const UI = {q: '', liga: '', puesto: '', edad: '', ver: 30};
  const nf = (x) => Number(x).toLocaleString('es-AR');
  const enScouting = () => location.hash.startsWith('#scouting');
  const re = () => { if (enScouting()) (A.rerender || A.render)(); };

  function cargar() {
    if (D.pedido) return; D.pedido = true;
    fetch('data/scouting_jugadores.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => { D.meta = d.meta; D.j = d.j.map((r) => ({id: r[0], n: r[1], nac: r[2], pais: r[3], pos: r[4], alt: r[5], liga: r[6], club: r[7], conf: r[8]})); D.porId = new Map(D.j.map((x) => [x.id, x])); re(); })
      .catch(() => { D.err = true; re(); });
  }
  function cargarTray(id) {
    const n = String(parseInt(id.split('-').pop(), 10) % 20).padStart(2, '0');
    if (D.trayPed[n]) return; D.trayPed[n] = true;
    fetch('data/scouting_tray/' + n + '.json').then((r) => r.json()).then((d) => { Object.assign(D.tray, d); re(); }).catch(() => { D.tray['_err' + n] = true; re(); });
  }

  const hoy = new Date();
  const edad = (f) => { if (!f) return null; const d = new Date(f + 'T00:00:00'); if (isNaN(d)) return null; let e = hoy.getFullYear() - d.getFullYear(); const m = hoy.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && hoy.getDate() < d.getDate())) e--; return e; };
  const grupo = (p) => { p = (p || '').toLowerCase(); if (!p) return ''; if (/guardameta|portero|arquero/.test(p)) return 'ARQ'; if (/defens|lateral|zaguero|carrilero|líbero/.test(p)) return 'DEF'; if (/delanter|extremo|punta|ariete|atacante/.test(p)) return 'DEL'; return 'MED'; };
  const GRUPOS = {ARQ: 'Arquero', DEF: 'Defensor', MED: 'Mediocampista', DEL: 'Delantero'};
  const iniciales = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const fFecha = (f) => (f ? f.split('-').reverse().join('/') : '—');
  const anio = (f) => (f ? f.slice(0, 4) : '…');

  /* ---- iconos (trazo, 24×24) ---- */
  const P = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    chart: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 15l3-4 3 3 4-6"/>',
    news: '<rect x="4" y="3" width="14" height="18" rx="2"/><path d="M8 7h6M8 11h6M8 15h4"/><path d="M18 8h2v11a2 2 0 0 1-2 2"/>',
    pulse: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    scale: '<path d="M12 3v18M5 21h14M6 7h12"/><path d="M6 7l-3 6a3 3 0 0 0 6 0zM18 7l-3 6a3 3 0 0 0 6 0z"/>',
    team: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c1-3.5 3.5-5 6-5s5 1.5 6 5M15 15c2.5 0 5 1.2 6 4"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    doc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v3h6V3M9 11h6M9 15h4"/>',
    back: '<path d="M15 5l-7 7 7 7"/>'
  };
  const ic = (k, s = 22) => `<svg class="scx-i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;

  /* ---- los 10 módulos de la referencia, en español (agrupan las 30 unidades de la orden) ---- */
  const MOD = [
    {k: 'jugadores', i: 'user', t: 'Jugadores', s: 'Rendimiento y trayectoria', on: true},
    {k: 'contratos', i: 'pen', t: 'Contratos', s: 'Contratos y renovaciones', q: ['Fecha de vencimiento y tipo de vínculo, solo de fuentes oficiales', 'Calendario de vencimientos a 30 días, 6, 12 y 24 meses', 'Cada dato rotulado: oficial, periodístico, estimado o desconocido']},
    {k: 'mercado', i: 'chart', t: 'Mercado', s: 'Valoración económica', q: ['Valor deportivo propio, con rango e incertidumbre', 'Transferencias confirmadas con su nivel de evidencia', 'Nunca valores de mercado copiados de terceros']},
    {k: 'noticias', i: 'news', t: 'Noticias', s: 'Noticias y consenso', q: ['Titular, medio, fecha y link (nunca el artículo completo)', 'Qué primicia originó cada noticia', 'Historial de acierto de cada fuente']},
    {k: 'lesiones', i: 'pulse', t: 'Lesiones y recuperación', s: 'Disponibilidad y regreso', interno: true, q: ['Se cargan bajas confirmadas por los clubes, con su link', 'Quedan internas hasta la revisión legal (datos de salud sensibles)', 'Sin diagnósticos ni riesgo de lesión en porcentaje']},
    {k: 'busqueda', i: 'search', t: 'Búsqueda de jugadores', s: 'Filtros por liga, puesto y edad', on: true, a: 'jugadores'},
    {k: 'normativa', i: 'scale', t: 'Normativa', s: 'Reglamentos deportivos', q: ['Reglamento FIFA de transferencias que rige desde el 1-ene-2027', 'Ventanas, cupos y reglas por país, con fuente y vigencia', 'Información orientativa: no reemplaza a un abogado']},
    {k: 'planteles', i: 'team', t: 'Planificación de planteles', s: 'Para directores deportivos', q: ['Edades, puestos cubiertos y contratos del plantel', 'Reemplazos posibles por puesto', 'Escenarios a tres temporadas con el presupuesto que cargue el club']},
    {k: 'proyeccion', i: 'trend', t: 'Proyección', s: 'Escenarios a futuro', q: ['Escenarios conservador, central y favorable con rango', 'Solo después de validar el método hacia atrás', 'Nunca un puntaje sin muestra suficiente']},
    {k: 'informes', i: 'doc', t: 'Informes', s: 'Informes profesionales', q: ['Ficha, trayectoria, rendimiento y fuentes en PDF', 'Envío a AD Creator Studio para video', 'Nivel de confianza y fecha de actualización en cada dato']}
  ];

  const top = () => (A.lpTop ? A.lpTop('portada-productos') : '');
  const migas = (extra) => `<nav class="scx-migas" aria-label="Ubicación"><a href="#tactical">AD Tactical</a><span aria-hidden="true">›</span>${extra ? `<a href="#scouting">AD Scouting</a><span aria-hidden="true">›</span><span>${esc(extra)}</span>` : '<span>AD Scouting</span>'}</nav>`;
  const marco = (cuerpo) => `<div class="lp lp-in">${top()}<main class="scx">${cuerpo}</main></div>`;
  const pie = () => `<p class="scx-fuente">Fuente: ${esc(D.meta ? D.meta.fuente : 'Wikidata (CC0 1.0)')}, consultada el 4-dic-2026. Datos que cualquiera puede editar: confianza media. Sin fotos, sin lesiones públicas y sin menores de 18.</p>`;

  function inicio() {
    const n = D.j ? nf(D.j.length) : '…';
    const eco = [['#inicio', 'AD Analytics', 'Estadísticas y modelos', 'an'], ['#tactical', 'AD Tactical', 'Inteligencia táctica', 'ta'], ['#creator', 'AD Creator Studio', 'Producción audiovisual', 'cr']]
      .map(([h, t, s, c]) => `<a class="scx-eco ${c}" href="${h}"><b>${t}</b><span>${s}</span></a>`).join('');
    const kpi = [[n, 'jugadores con ficha'], ['7', 'ligas'], [D.meta ? nf(D.meta.clubes) : '…', 'clubes en trayectorias'], [D.meta ? nf(D.meta.tramos) : '…', 'tramos de carrera']]
      .map(([v, t]) => `<div class="scx-kpi"><b>${v}</b><span>${t}</span></div>`).join('');
    const cards = MOD.map((m) => {
      const est = m.on ? `<em class="scx-est on">${m.k === 'jugadores' ? n + ' fichas' : 'Disponible'}</em>` : m.interno ? '<em class="scx-est int">Interno</em>' : '<em class="scx-est">Próximamente</em>';
      return `<a class="scx-mod${m.on ? ' on' : ''}" href="#scouting-${m.a || m.k}">${ic(m.i)}<span class="scx-mt"><b>${m.t}</b><span>${m.s}</span></span>${est}</a>`;
    }).join('');
    return marco(`${migas()}
<section class="scx-hero"><span class="scx-tag">Sección de AD Tactical</span><h1>AD Scouting</h1><p>Inteligencia de jugadores y contrataciones</p></section>
<div class="scx-ecos" aria-label="Se apoya en">${eco}</div>
${D.err ? '<p class="scx-aviso">No se pudo cargar el banco de jugadores. Probá recargar la página.</p>' : `<div class="scx-kpis">${kpi}</div>`}
<h2 class="scx-h2">Módulos</h2><div class="scx-grid">${cards}</div>${pie()}`);
  }

  function filtrar() {
    const q = UI.q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return D.j.filter((x) => {
      if (UI.liga && x.liga !== UI.liga) return false;
      if (UI.puesto && grupo(x.pos) !== UI.puesto) return false;
      if (UI.edad) { const e = edad(x.nac); if (e == null) return false; const [a, b] = UI.edad.split('-').map(Number); if (e < a || e > b) return false; }
      if (q) { const t = (x.n + ' ' + (x.club || '') + ' ' + (x.pais || '')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); if (!t.includes(q)) return false; }
      return true;
    });
  }
  const fila = (x) => { const e = edad(x.nac); return `<li><a class="scx-fila" href="#scouting-jugador-${esc(x.id)}"><span class="scx-av" aria-hidden="true">${esc(iniciales(x.n))}</span><span class="scx-ft"><b>${esc(x.n)}</b><span>${[e != null ? e + ' años' : null, GRUPOS[grupo(x.pos)] || null, x.pais].filter(Boolean).map(esc).join(' · ') || 'Sin datos'}</span></span><span class="scx-fc">${esc(x.club || 'Club sin dato')}<small>${esc((D.meta && D.meta.ligas[x.liga]) || '')}</small></span></a></li>`; };
  function lista() {
    if (!D.j) return D.err ? '<p class="scx-aviso">No se pudo cargar el banco de jugadores.</p>' : '<p class="scx-cargando">Cargando jugadores…</p>';
    const r = filtrar();
    return `<p class="scx-cuenta" aria-live="polite">${nf(r.length)} jugadores</p><ul class="scx-lista">${r.slice(0, UI.ver).map(fila).join('')}</ul>${r.length > UI.ver ? `<button class="scx-mas" type="button" data-scx-mas>Ver ${nf(Math.min(30, r.length - UI.ver))} más</button>` : ''}`;
  }
  function jugadores() {
    const ligas = D.meta ? Object.entries(D.meta.ligas) : [];
    const sel = (id, lbl, val, ops) => `<label class="scx-campo"><span>${lbl}</span><select id="${id}" data-scx="${id}"><option value="">Todas</option>${ops.map(([v, t]) => `<option value="${v}"${val === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
    return marco(`${migas('Jugadores')}<h1 class="scx-h1">Jugadores</h1><p class="scx-sub">Banco propio de las primeras divisiones de Argentina, Brasil, Inglaterra, España, Italia, Alemania y Francia.</p>
<div class="scx-filtros"><label class="scx-campo scx-q"><span>Buscar</span><input type="search" id="scx-q" data-scx="q" value="${esc(UI.q)}" placeholder="Nombre, club o país" autocomplete="off"></label>
${sel('liga', 'Liga', UI.liga, ligas)}${sel('puesto', 'Puesto', UI.puesto, Object.entries(GRUPOS))}${sel('edad', 'Edad', UI.edad, [['18-21', 'Hasta 21'], ['22-25', '22 a 25'], ['26-29', '26 a 29'], ['30-33', '30 a 33'], ['34-60', '34 o más']])}</div>
<div id="scx-res">${lista()}</div>${pie()}`);
  }

  function ficha(id) {
    if (!D.j) return marco(`${migas('Jugador')}<p class="scx-cargando">${D.err ? 'No se pudo cargar el banco de jugadores.' : 'Cargando…'}</p>`);
    const x = D.porId.get(id);
    if (!x) return marco(`${migas('Jugador')}<p class="scx-aviso">No encontramos ese jugador en el banco.</p><a class="scx-volver" href="#scouting-jugadores">${ic('back', 18)}Volver a jugadores</a>`);
    cargarTray(id);
    const e = edad(x.nac);
    const dato = (t, v) => `<div><dt>${t}</dt><dd>${v == null || v === '' ? '<span class="scx-sd">Sin datos</span>' : esc(v)}</dd></div>`;
    const tr = D.tray[id];
    const tray = !tr ? '<p class="scx-cargando">Cargando trayectoria…</p>' : !tr.length ? '<p class="scx-sd">Sin datos de trayectoria.</p>'
      : `<ol class="scx-tl" tabindex="0" aria-label="Trayectoria, de la más reciente a la más antigua">${tr.slice().sort((a, b) => (b[1] || '').localeCompare(a[1] || '')).map((t) => `<li class="${t[2] ? '' : 'act'}"><b>${esc(t[0] || 'Club sin nombre')}</b><span>${t[1] ? anio(t[1]) : 'Inicio sin dato'} – ${t[2] ? anio(t[2]) : 'actual'}</span></li>`).join('')}</ol>`;
    const prox = [['Estadísticas de la temporada', 'Próximamente'], ['Lesiones y disponibilidad', 'Interno'], ['Contrato', 'Próximamente'], ['Valor deportivo', 'Próximamente']]
      .map(([t, s]) => `<li><span>${t}</span><em class="scx-est${s === 'Interno' ? ' int' : ''}">${s}</em></li>`).join('');
    return marco(`${migas(x.n)}<a class="scx-volver" href="#scouting-jugadores">${ic('back', 18)}Jugadores</a>
<section class="scx-cab"><span class="scx-av g" aria-hidden="true">${esc(iniciales(x.n))}</span><div><h1 class="scx-h1">${esc(x.n)}</h1><p>${[e != null ? e + ' años' : null, GRUPOS[grupo(x.pos)], x.club].filter(Boolean).map(esc).join(' · ')}</p></div></section>
<div class="scx-dos"><section class="scx-pan"><h2>Ficha</h2><dl class="scx-dl">${dato('Nacimiento', x.nac ? fFecha(x.nac) : null)}${dato('Nacionalidad', x.pais)}${dato('Posición', x.pos)}${dato('Altura', x.alt ? x.alt + ' cm' : null)}${dato('Club actual', x.club)}${dato('Liga', D.meta.ligas[x.liga])}${dato('Pie hábil', null)}${dato('Confianza del dato', x.conf === 'baja' ? 'Baja: el club actual puede estar desactualizado' : 'Media')}</dl></section>
<section class="scx-pan"><h2>Trayectoria</h2>${tray}</section></div>
<section class="scx-pan"><h2>Próximos módulos de esta ficha</h2><ul class="scx-prox">${prox}</ul></section>
<p class="scx-fuente">Fuente: Wikidata (CC0 1.0), id interno ${esc(x.id)}. Incluye clubes y selecciones. Sin foto: se usan iniciales hasta tener derechos de imagen.</p>`);
  }

  function modulo(k) {
    const m = MOD.find((z) => z.k === k);
    if (!m) return inicio();
    return marco(`${migas(m.t)}<a class="scx-volver" href="#scouting">${ic('back', 18)}AD Scouting</a>
<section class="scx-cab">${ic(m.i, 34)}<div><h1 class="scx-h1">${m.t}</h1><p>${m.s}</p></div><em class="scx-est${m.interno ? ' int' : ''}">${m.interno ? 'Interno' : 'Próximamente'}</em></section>
<section class="scx-pan"><h2>Qué va a tener</h2><ul class="scx-q">${(m.q || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
<p class="scx-fuente">Este módulo todavía no tiene datos. No mostramos cifras de ejemplo para que nada se confunda con un dato real.</p>`);
  }

  A.V.scouting = (arg = '') => {
    cargar();
    const a = String(arg || '');
    if (!a) return inicio();
    if (a === 'jugadores') return jugadores();
    if (a.startsWith('jugador-')) return ficha(a.slice(8));
    return modulo(a);
  };

  /* filtros sin perder el foco del buscador */
  const pintarRes = () => { const r = document.getElementById('scx-res'); if (r) r.innerHTML = lista(); };
  let tq;
  document.addEventListener('input', (e) => {
    const k = e.target && e.target.dataset && e.target.dataset.scx; if (!k) return;
    if (k === 'q') { UI.q = e.target.value; UI.ver = 30; clearTimeout(tq); tq = setTimeout(pintarRes, 150); }
  });
  document.addEventListener('change', (e) => {
    const k = e.target && e.target.dataset && e.target.dataset.scx; if (!k || k === 'q') return;
    UI[k] = e.target.value; UI.ver = 30; pintarRes();
  });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-scx-mas]')) { UI.ver += 30; pintarRes(); } });

  if (enScouting()) A.render();
})();
