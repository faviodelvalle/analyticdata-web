/* Puesto en la liga y termómetro de cómo llega cada equipo (pedido de FAVIO, 30-dic-2026).
   - Puesto: la tabla del proveedor (API-Football, standings) que guarda la previa en data/fichas_af.json (prev.eq[].liga.pos).
   - Termómetro: puntos sacados sobre los posibles en los últimos 5 partidos de cualquier competición (prev.eq[].momento.p5 y forma).
   Es solo informativo, forma reciente: no es una probabilidad y no cambia el modelo. Si falta el dato se dice «s/d», nunca se inventa.
   Usa ADX.fichaAF (ligas-hoy.js), por eso va después de ese archivo. */
(function () {
  const A = window.ADX;
  if (!A) return;
  const esc = A.esc || ((s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));
  const T = (es, en) => ((window.ADI18N && /^en/.test(window.ADI18N.locale ? window.ADI18N.locale() : '')) ? en : es);
  const PT = {V: 3, E: 1, D: 0, W: 3, L: 0};
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  /* lado 0 = local, 1 = visitante; nombre opcional para emparejar si el orden de la ficha no coincide */
  A.puestoForma = (idApi, lado, nombre) => {
    const fi = A.fichaAF && A.fichaAF(idApi), eq = fi && fi.prev && Array.isArray(fi.prev.eq) ? fi.prev.eq : null;
    if (!eq || !eq.length) return null;
    let e = nombre ? eq.find((x) => norm(x.n) === norm(nombre)) : null;
    if (!e) e = eq[lado] || null;
    if (!e) return null;
    const lg = e.liga || {}, f5 = String(e.forma || '').slice(0, 5).toUpperCase(), n = f5.length;
    let p5 = e.momento && Number.isFinite(e.momento.p5) ? e.momento.p5 : null;
    if (p5 == null && n) p5 = [...f5].reduce((s, c) => s + (PT[c] ?? 0), 0);
    return {
      pos: Number.isFinite(lg.pos) ? lg.pos : null, de: Number.isFinite(lg.equipos) ? lg.equipos : null, liga: lg.n || lg.grupo || '',
      pts: Number.isFinite(lg.pts) ? lg.pts : null, pj: Number.isFinite(lg.pj) ? lg.pj : null,
      f5, n, p5, pct: n && p5 != null ? Math.round(100 * p5 / (3 * n)) : null, t: fi.prev.t || null,
    };
  };
  const nivel = (p) => (p >= 67 ? 'al' : p >= 34 ? 'me' : 'ba');
  /* chip compacto: «16.º» + termómetro con % ; mismo HTML en En vivo, Prepartido y Partidos */
  A.pfChip = (o) => {
    if (!o) return `<span class="pf pf-nd" title="${esc(T('Sin dato de tabla ni de forma reciente', 'No table or recent form data'))}">s/d</span>`;
    const pos = o.pos != null ? `<b class="pf-p">${o.pos}.º<span class="sr"> ${esc(T(`de ${o.de || '?'} en ${o.liga}`, `of ${o.de || '?'} in ${o.liga}`))}</span></b>` : `<b class="pf-p pf-nd">${T('s/d', 'n/a')}</b>`;
    const ter = o.pct != null
      ? `<span class="pf-t ${nivel(o.pct)}" style="--p:${(o.pct / 100).toFixed(2)}"><i aria-hidden="true"></i><span>${o.pct} %</span><span class="sr"> ${esc(T(`forma reciente: ${o.p5} de ${3 * o.n} puntos en los últimos ${o.n}`, `recent form: ${o.p5} of ${3 * o.n} points in the last ${o.n}`))}</span></span>`
      : `<span class="pf-t pf-nd">${T('s/d', 'n/a')}</span>`;
    const tit = [o.pos != null ? T(`Puesto ${o.pos} de ${o.de || '?'} en ${o.liga}${o.pts != null ? ` · ${o.pts} pts en ${o.pj} PJ` : ''}`, `Position ${o.pos} of ${o.de || '?'} in ${o.liga}`) : T('Sin tabla de la liga', 'No league table'),
      o.pct != null ? T(`Cómo llega: ${o.p5} de ${3 * o.n} puntos en los últimos ${o.n} (${o.f5.split('').join(' ')}). Es forma reciente, no una probabilidad.`, `Recent form: ${o.p5} of ${3 * o.n} points in the last ${o.n}. Not a probability.`) : T('Sin forma reciente', 'No recent form')].join('\n');
    return `<span class="pf" title="${esc(tit)}">${pos}${ter}</span>`;
  };
  A.pfLeyenda = () => `<p class="pf-ley"><b>7.º</b> ${T('puesto en su liga', 'league position')} · <span class="pf-t me" style="--p:.4"><i aria-hidden="true"></i></span><b>40 %</b> ${T('cómo llega (puntos de los últimos 5 sobre 15, no es probabilidad) · s/d = sin dato', 'recent form (points from the last 5 out of 15, not a probability) · n/a = no data')}</p>`;
  A.pfDe = (idApi, lado, nombre) => A.pfChip(A.puestoForma(idApi, lado, nombre));
})();
