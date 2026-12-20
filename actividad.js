/* ACTIVIDAD OBSERVADA · AD Analytics (19-dic-2026)
   Origen: auditoría de las referencias L1 y L2 (fase 1) que FAVIO mandó el 19-dic. Se toma la IDEA (ver cómo se mueve el partido
   tramo a tramo, con eventos que se prenden y apagan y colores elegibles) y se construye un gráfico propio, sin copiar diseño,
   textos ni cálculos de terceros.
   Qué muestra: lo que el proveedor (API-Football) contó entre dos lecturas seguidas del servidor (tabla vivo_af_hist):
   remates, remates al arco, córners, remates dentro del área o xG. Local hacia arriba, visitante hacia abajo (con rayas,
   para no depender del color). Cada barra ocupa el tramo real entre dos lecturas; donde falta una lectura queda un hueco.
   Qué NO es: no es presión táctica (no hay tracking), no es probabilidad de gol y no anticipa nada. No se inventa el minuto
   de un córner: los córners se ven por tramo. Una corrección del proveedor que baja un contador se marca y no se dibuja
   como actividad negativa.
   API: ADX.actividadVivo(d) -> HTML (d = partido del Live Match Center: {p, v, f, st, min}).
        ADX.actividadTramos(hist, clave) -> [{d, h, l, v, corr}] (para pruebas y otros módulos). */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A) return;
  const esc = A.esc || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));
  const en = () => !!(window.ADI18N && window.ADI18N.lang && window.ADI18N.lang() === 'en');
  const T = (es, ing) => (en() ? ing : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 0) => Number(x).toLocaleString(loc(), {maximumFractionDigits: d});

  const LS = 'ad_actividad';
  const BASE = {met: 'Total Shots', cl: '#37c46f', cv: '#3ea0ff', ev: {gol: true, penal: true, roja: true, amarilla: true, cambio: false}};
  let pref;
  try { pref = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { pref = null; }
  pref = Object.assign({}, BASE, pref || {});
  pref.ev = Object.assign({}, BASE.ev, (pref && pref.ev) || {});
  const guardar = () => { try { localStorage.setItem(LS, JSON.stringify(pref)); } catch (e) { /* sin espacio */ } };
  const color = (c, def) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : def);

  const MET = [
    ['Total Shots', 'Remates', 'Shots', 0],
    ['Shots on Goal', 'Remates al arco', 'Shots on target', 0],
    ['Corner Kicks', 'Córners', 'Corners', 0],
    ['Shots insidebox', 'Remates dentro del área', 'Shots inside the box', 0],
    ['expected_goals', 'xG (goles esperados)', 'xG (expected goals)', 2],
  ];
  const EVS = [
    ['gol', 'Goles', 'Goals'], ['penal', 'Penales', 'Penalties'], ['roja', 'Rojas', 'Red cards'],
    ['amarilla', 'Amarillas', 'Yellow cards'], ['cambio', 'Cambios', 'Substitutions'],
  ];

  /* null ≠ 0: un contador ausente no se toma como cero (salvo el arranque, que por definición es 0) */
  const val = (stats, k, lado) => {
    const x = (stats || []).find((z) => z[0] === k); if (!x) return null;
    const v = x[lado + 1]; if (v == null || v === '') return null;
    const n = parseFloat(v); return isFinite(n) ? n : null;
  };
  function tramos(hist, k) {
    const out = []; let prev = null;
    const orden = (hist || []).filter((f) => f && f.minuto != null).slice().sort((a, b) => a.minuto - b.minuto);
    for (const f of orden) {
      const desde = prev ? prev.minuto : 0;
      if (f.minuto <= desde) continue;
      const lado = (l) => {
        const c = val(f.stats, k, l), p = prev ? val(prev.stats, k, l) : 0;
        if (c == null || p == null) return {x: null, corr: false};
        const dd = c - p; return dd < 0 ? {x: 0, corr: true} : {x: Math.round(dd * 100) / 100, corr: false};
      };
      const a = lado(0), b = lado(1);
      out.push({d: desde, h: f.minuto, l: a.x, v: b.x, corr: a.corr || b.corr});
      prev = f;
    }
    return out;
  }
  A.actividadTramos = tramos;

  const tipo = (e) => {
    const t = e[3], det = String(e[4] || '');
    const r = [];
    if (t === 'Goal' && !/Missed/i.test(det)) r.push('gol');
    if (/Penalty/i.test(det)) r.push('penal');
    if (t === 'Card') r.push(/Red|Second/i.test(det) ? 'roja' : 'amarilla');
    if (t === 'subst') r.push('cambio');
    return r;
  };
  const nomEv = {gol: ['Gol', 'Goal'], penal: ['Penal', 'Penalty'], roja: ['Roja', 'Red card'], amarilla: ['Amarilla', 'Yellow card'], cambio: ['Cambio', 'Substitution']};

  function svg(d, tr, evs, mx, xmax, ult, vivo) {
    const W = (window.innerWidth || 640) < 600 ? 380 : 640, H = (window.innerWidth || 640) < 600 ? 220 : 236, X0 = 34, X1 = W - 8, EV = 22, Y0 = EV + 6, Y1 = H - EV - 22, MID = (Y0 + Y1) / 2, ALT = (Y1 - Y0) / 2 - 2;
    const x = (m) => X0 + (Math.min(m, xmax) / xmax) * (X1 - X0);
    const y = (n) => (n / mx) * ALT;
    const cl = color(pref.cl, BASE.cl), cv = color(pref.cv, BASE.cv);
    const nl = esc(d.p.l[1]), nv = esc(d.p.v[1]);
    let g = `<defs><pattern id="actRay" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${cv}"/><rect width="2" height="6" fill="rgba(4,18,31,.55)"/></pattern>
      <pattern id="actHueco" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="1.5" height="6" fill="#3b4c6b"/></pattern></defs>`;
    g += `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="rgba(255,255,255,.02)"/>`;
    for (const m of [15, 30, 45, 60, 75, 90]) if (m <= xmax) g += `<line x1="${x(m)}" x2="${x(m)}" y1="${Y0}" y2="${Y1}" stroke="${m === 45 ? '#5d7aa8' : '#1c2a45'}" stroke-width="${m === 45 ? 1.4 : 1}" ${m === 45 ? 'stroke-dasharray="4 3"' : ''}/><text x="${x(m)}" y="${H - 6}" text-anchor="middle" class="act-t">${m}'</text>`;
    g += `<text x="${X0 - 4}" y="${Y0 + 10}" text-anchor="end" class="act-t">${nf(mx, 1)}</text><text x="${X0 - 4}" y="${Y1}" text-anchor="end" class="act-t">${nf(mx, 1)}</text><text x="${X0 - 4}" y="${MID + 4}" text-anchor="end" class="act-t">0</text>`;
    for (const t of tr) {
      const xa = x(t.d) + 0.8, w = Math.max(1.5, x(t.h) - x(t.d) - 1.6);
      const tit = `${t.d}'–${t.h}': ${nl} ${t.l == null ? T('sin dato', 'no data') : nf(t.l, 2)} · ${nv} ${t.v == null ? T('sin dato', 'no data') : nf(t.v, 2)}${t.corr ? ' · ' + T('el proveedor corrigió un contador', 'provider corrected a counter') : ''}`;
      if (t.l == null && t.v == null) { g += `<rect x="${xa}" y="${Y0}" width="${w}" height="${Y1 - Y0}" fill="url(#actHueco)"><title>${esc(tit)}</title></rect>`; continue; }
      if (t.l != null && t.l > 0) g += `<rect x="${xa}" y="${MID - y(t.l)}" width="${w}" height="${y(t.l)}" rx="2" fill="${cl}"><title>${esc(tit)}</title></rect>`;
      if (t.v != null && t.v > 0) g += `<rect x="${xa}" y="${MID}" width="${w}" height="${y(t.v)}" rx="2" fill="url(#actRay)" stroke="${cv}" stroke-width=".8"><title>${esc(tit)}</title></rect>`;
      if (t.l == null) g += `<rect x="${xa}" y="${Y0}" width="${w}" height="${MID - Y0}" fill="url(#actHueco)"><title>${esc(tit)}</title></rect>`;
      if (t.v == null) g += `<rect x="${xa}" y="${MID}" width="${w}" height="${Y1 - MID}" fill="url(#actHueco)"><title>${esc(tit)}</title></rect>`;
      if (t.corr) g += `<text x="${xa + w / 2}" y="${MID - 3}" text-anchor="middle" class="act-c">!<title>${esc(tit)}</title></text>`;
      g += `<rect x="${xa}" y="${Y0}" width="${w}" height="${Y1 - Y0}" fill="transparent"><title>${esc(tit)}</title></rect>`;
    }
    if (vivo && ult < xmax && d.min != null && d.min > ult) g += `<rect x="${x(ult)}" y="${Y0}" width="${Math.max(0, x(Math.min(d.min, xmax)) - x(ult))}" height="${Y1 - Y0}" fill="url(#actHueco)" opacity=".7"><title>${esc(T('Sin lectura todavía desde el minuto ' + ult, 'No reading yet since minute ' + ult))}</title></rect>`;
    g += `<line x1="${X0}" x2="${X1}" y1="${MID}" y2="${MID}" stroke="#5d7aa8" stroke-width="1"/>`;
    /* franjas de eventos: local arriba, visitante abajo */
    const marca = (k, cx, cy, col) => (k === 'gol' ? `<circle cx="${cx}" cy="${cy}" r="6" fill="#fff" stroke="${col}" stroke-width="2.5"/>`
      : k === 'penal' ? `<path d="M${cx} ${cy - 7}L${cx + 7} ${cy}L${cx} ${cy + 7}L${cx - 7} ${cy}Z" fill="none" stroke="#fff" stroke-width="2"/>`
      : k === 'roja' ? `<rect x="${cx - 4}" y="${cy - 6}" width="8" height="12" rx="1.5" fill="#ff5a6e"/>`
      : k === 'amarilla' ? `<rect x="${cx - 4}" y="${cy - 6}" width="8" height="12" rx="1.5" fill="#ffd23f"/>`
      : `<path d="M${cx - 6} ${cy - 2}h10l-3-3M${cx + 6} ${cy + 2}h-10l3 3" fill="none" stroke="#b9c6e2" stroke-width="1.6"/>`);
    for (const e of evs) {
      const lado = e[2] === d.p.l[1] ? 0 : 1, cx = x(e[0]), cy = lado ? H - EV - 8 : EV / 2 + 2;
      for (const k of tipo(e)) if (pref.ev[k]) g += `<g class="act-e">${marca(k, cx, cy, lado ? cv : cl)}<title>${esc(`${e[0]}'${e[1] ? '+' + e[1] : ''} · ${T(nomEv[k][0], nomEv[k][1])} · ${e[2]}${e[5] ? ' · ' + e[5] : ''}`)}</title></g>`;
    }
    const lbl = `${T('Gráfico de actividad observada', 'Observed activity chart')}: ${nl} ${T('arriba', 'above')}, ${nv} ${T('abajo', 'below')}`;
    return `<svg class="act-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(lbl)}" preserveAspectRatio="xMidYMid meet">${g}</svg>`;
  }

  A.actividadVivo = function (d) {
    if (!d || !d.p) return '';
    const id = d.p.id, hist = A.vivoHistYa ? A.vivoHistYa(id) : [];
    const vivo = !!(d.v && d.min != null && !['FT', 'AET', 'PEN', 'NS'].includes(d.st));
    const met = MET.find((m) => m[0] === pref.met) || MET[0];
    const cl = color(pref.cl, BASE.cl), cv = color(pref.cv, BASE.cv);
    const evs = ((d.v && Array.isArray(d.v.ev) && d.v.ev.length ? d.v.ev : Array.isArray(d.f && d.f.ev) ? d.f.ev : []) || []).filter((e) => e && e[0] != null);
    const chips = `<div class="lmc-chips" role="group" aria-label="${esc(T('Qué contar', 'What to count'))}">${MET.map((m) => `<button type="button" data-act-met="${esc(m[0])}" aria-pressed="${m[0] === met[0]}">${esc(T(m[1], m[2]))}</button>`).join('')}</div>`;
    const evChips = `<div class="lmc-chips act-evc" role="group" aria-label="${esc(T('Eventos en el gráfico', 'Events on the chart'))}">${EVS.map(([k, es, ing]) => `<button type="button" data-act-ev="${k}" aria-pressed="${!!pref.ev[k]}">${esc(T(es, ing))}</button>`).join('')}</div>`;
    const colores = `<div class="act-col"><label><input type="color" data-act-col="cl" value="${cl}"> ${esc(d.p.l[1])} <small>(${T('lleno', 'solid')})</small></label><label><input type="color" data-act-col="cv" value="${cv}"> ${esc(d.p.v[1])} <small>(${T('rayado', 'striped')})</small></label><button type="button" class="act-rst" data-act-rst="1">${T('Colores originales', 'Default colours')}</button></div>`;
    if (!hist.length) {
      return `${chips}<p class="nota">${T('Todavía no hay lecturas guardadas de este partido. El servidor guarda una lectura de las estadísticas cada pocos minutos mientras se juega; el gráfico aparece con la segunda.', 'No saved readings for this match yet. The server stores a stats reading every few minutes during play; the chart appears from the second one.')}</p>`;
    }
    const tr = tramos(hist, met[0]);
    const conDato = tr.filter((t) => t.l != null || t.v != null);
    if (!conDato.length) {
      return `${chips}<p class="nota">${T(`El proveedor no informa "${met[1]}" en este partido. No se completa con ceros.`, `The provider does not report "${met[2]}" for this match. It is not filled with zeros.`)}</p>`;
    }
    const ult = hist[hist.length - 1].minuto, xmax = Math.max(95, ult, vivo && d.min ? d.min : 0);
    const mx = Math.max(met[3] ? 0.3 : 1, ...conDato.flatMap((t) => [t.l || 0, t.v || 0]));
    const suma = (k) => conDato.reduce((s, t) => s + (t[k] || 0), 0);
    const largo = tr.length ? (tr[tr.length - 1].h - tr[0].d) / tr.length : 0;
    const huecos = tr.length - conDato.length, corr = tr.filter((t) => t.corr).length;
    const fila = (t) => `<tr><th scope="row">${t.d}'–${t.h}'</th><td>${t.l == null ? '—' : nf(t.l, met[3])}</td><td>${t.v == null ? '—' : nf(t.v, met[3])}</td><td>${t.corr ? T('corregido', 'corrected') : ''}</td></tr>`;
    return `${chips}
      <div class="act-ley"><span><i style="background:${cl}"></i>${esc(d.p.l[1])}</span><span><i class="r" style="background:${cv}"></i>${esc(d.p.v[1])}</span><span><i class="h"></i>${T('sin lectura', 'no reading')}</span></div>
      ${svg(d, tr, evs, mx, xmax, ult, vivo)}
      ${evChips}
      ${colores}
      <p class="act-res">${esc(T(met[1], met[2]))}: <b>${esc(d.p.l[1])} ${nf(suma('l'), met[3])}</b> · <b>${esc(d.p.v[1])} ${nf(suma('v'), met[3])}</b>. ${T('Lecturas', 'Readings')}: ${hist.length} · ${T('tramo promedio', 'average gap')} ${nf(largo, 1)} min · ${T('última lectura', 'last reading')}: ${ult}'${huecos ? ` · ${T('tramos sin dato', 'gaps')}: ${huecos}` : ''}${corr ? ` · ${T('correcciones del proveedor', 'provider corrections')}: ${corr}` : ''}.</p>
      <details class="act-tab"><summary>${T('Ver los datos como tabla', 'Show the data as a table')}</summary><div class="act-sc"><table><caption>${esc(T(met[1], met[2]))} ${T('por tramo entre lecturas', 'per interval between readings')}</caption><thead><tr><th scope="col">${T('Tramo', 'Interval')}</th><th scope="col">${esc(d.p.l[1])}</th><th scope="col">${esc(d.p.v[1])}</th><th scope="col">${T('Nota', 'Note')}</th></tr></thead><tbody>${tr.map(fila).join('')}</tbody></table></div></details>
      <p class="nota">${T('Lo que contó el proveedor (API-Football) entre dos lecturas del servidor. No es presión táctica ni probabilidad de gol, y no anticipa goles. Los córners no traen minuto exacto: se ven por tramo.', 'What the provider (API-Football) counted between two server readings. It is not tactical pressure or a goal probability, and it does not predict goals. Corners have no exact minute: they are shown per interval.')}</p>`;
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-act-met],[data-act-ev],[data-act-rst]'); if (!b) return;
    if (b.dataset.actMet) pref.met = b.dataset.actMet;
    else if (b.dataset.actEv) pref.ev[b.dataset.actEv] = !pref.ev[b.dataset.actEv];
    else { pref.cl = BASE.cl; pref.cv = BASE.cv; }
    guardar(); if (A.rerender) A.rerender();
  });
  document.addEventListener('change', (e) => {
    const i = e.target; if (!i || !i.dataset || !i.dataset.actCol) return;
    pref[i.dataset.actCol] = color(i.value, BASE[i.dataset.actCol]); guardar(); if (A.rerender) A.rerender();
  });

  const st = document.createElement('style');
  st.textContent = `
.act-svg{display:block;width:100%;height:auto;max-height:300px;margin:4px 0}
.act-svg .act-t{font:11px Inter,sans-serif;fill:#8fb4e6}.act-svg .act-c{font:700 12px Inter,sans-serif;fill:#ffd23f}
.act-ley{display:flex;flex-wrap:wrap;gap:12px;font-size:12.5px;color:#cfe0ff;margin:2px 0}.act-ley span{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow-wrap:anywhere}
.act-ley i{width:14px;height:10px;border-radius:2px;flex:none}.act-ley i.r{background-image:repeating-linear-gradient(45deg,transparent 0 3px,rgba(4,18,31,.55) 3px 5px)!important}.act-ley i.h{background:repeating-linear-gradient(-45deg,#3b4c6b 0 1.5px,transparent 1.5px 5px);border:1px solid #3b4c6b}
.act-res{font-size:12.5px;color:#b9c6e2;margin:6px 0}.act-res b{color:#e8f0ff}
.act-tab{margin:6px 0}.act-tab>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--lc,#00E5FF);font-size:13px}
.act-sc{overflow-x:auto}.act-tab table{width:100%;border-collapse:collapse;font-size:12.5px}.act-tab caption{text-align:left;color:#8fb4e6;padding:4px 0}.act-tab th,.act-tab td{padding:5px 6px;border-top:1px solid #22304d;text-align:right}.act-tab th[scope=row],.act-tab thead th:first-child{text-align:left}
.act-col{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:13px}.act-col label{display:inline-flex;align-items:center;gap:6px;min-height:44px;overflow-wrap:anywhere}.act-col input[type=color]{width:44px;height:36px;border:1px solid #2E4A78;border-radius:8px;background:transparent;padding:2px;cursor:pointer}
.act-rst{min-height:44px;padding:0 12px;border-radius:999px;border:1px solid #2E4A78;background:transparent;color:#cfe0ff;font:600 13px Inter,sans-serif;cursor:pointer}
.act-col input:focus-visible,.act-rst:focus-visible,.act-tab>summary:focus-visible{outline:2px solid var(--lc,#00E5FF);outline-offset:2px}
`;
  document.head.appendChild(st);
})();
