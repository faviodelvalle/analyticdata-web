/* ANALYTIC DATA - aplicación web (etapa 1). Todo se calcula en el navegador a partir de data/*.json.
   Reglas: una cuota que no existe no se inventa; el modo demostración está rotulado en cada número. */
{
const $ = s => document.querySelector(s);
/* idioma de fechas y números: el del sistema común de idiomas (i18n.js); español de Argentina por defecto */
const LOC = () => { try { return (window.ADI18N && window.ADI18N.locale()) || 'es-AR'; } catch (e) { return 'es-AR'; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const LS = {get(k, d) { try { const v = localStorage.getItem('ad_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
            set(k, v) { try { localStorage.setItem('ad_' + k, JSON.stringify(v)); } catch (e) {} }};
const S = {P: [], byId: new Map(), E: {}, C: [], CC: {}, F: null, cob: [],
  sel: new Set(LS.get('sel', [])), cfg: Object.assign({modo: 'real', cuota: 'pre', stake: 10, capital: 100, modalidad: 'ind', ciegas: true, reparto: false, modoJuego: 'analitica', moneda: 'USD', v: 3}, (c => c.v === 3 ? c : {})(LS.get('cfg', {}))),
  revelado: LS.get('revelado', false),
  intu: LS.get('intu', {}), hist: LS.get('hist', []), ui: {}, pron: LS.get('pron', []), filtro: LS.get('filtro', {estado: 'FINISHED'})};
const guardar = () => { if (S.noGuardar) return; LS.set('sel', [...S.sel]); LS.set('cfg', S.cfg); LS.set('intu', S.intu); LS.set('pron', S.pron); LS.set('filtro', S.filtro); LS.set('revelado', S.revelado); LS.set('hist', S.hist); if (window.ADX && window.ADX.registro) window.ADX.registro.sync(); };
let MON = ' USD';
const oculto = p => S.cfg.ciegas && !S.revelado && fin(p) && !location.hash.startsWith('#competicion') && !location.hash.startsWith('#inicio') && location.hash !== '';
const nf = (x, d = 2) => x == null || isNaN(x) ? '—' : x.toLocaleString(LOC(), {minimumFractionDigits: d, maximumFractionDigits: d});
const sg = (x, d = 2) => x == null ? '—' : (x > 0 ? '+' : '') + nf(x, d);
const cls = x => x == null || x === 0 ? 'neu' : x > 0 ? 'pos' : 'neg';
const fechaD = s => { if (s instanceof Date || typeof s === 'number') return new Date(s); let t = String(s || '').trim().replace(/ UTC$/, 'Z'); if (/^\d{4}-\d{2}-\d{2} \d/.test(t)) t = t.replace(' ', 'T'); const d = new Date(t); return isNaN(d) ? new Date(String(s)) : d; };
const fecha = (s, h) => { const d = fechaD(s); if (isNaN(d)) return String(s || '—'); return d.toLocaleDateString(LOC(), {day: '2-digit', month: 'short', year: '2-digit'}) + (h ? ' ' + d.toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'}) : ''); };
const HOY = new Date().toISOString();
const res = p => p.gl > p.gv ? '1' : p.gl === p.gv ? 'X' : '2';
const fin = p => p.st === 'FINISHED' && p.gl != null;
/* partido adjudicado por decisión (AWARDED): cuenta en la tabla de posiciones como en la oficial, pero no en estadísticas ni en el modelo */
const adj = p => p.st === 'AWARDED' && p.gl != null;
const gana = (sel, p) => ({'1': p.gl > p.gv, 'X': p.gl === p.gv, '2': p.gl < p.gv, '1X': p.gl >= p.gv, 'X2': p.gl <= p.gv, '12': p.gl !== p.gv, O25: p.gl + p.gv > 2, U25: p.gl + p.gv <= 2, BTS: p.gl > 0 && p.gv > 0, BTN: !(p.gl > 0 && p.gv > 0)})[sel];
const LBLK = {O25: '+2,5', U25: '−2,5', BTS: 'AM sí', BTN: 'AM no'};
const GRUPO = s => ['1', 'X', '2'].includes(s) ? '1x2' : ['1X', 'X2', '12'].includes(s) ? 'doble' : 'goles';
const GRUPO_N = {'1x2': 'Resultado final (1X2)', doble: 'Doble oportunidad', goles: 'Goles (2,5 y ambos marcan)'};
const regNames = (() => { try { return new Intl.DisplayNames(['es'], {type: 'region'}); } catch (e) { return null; } })();
const SUB = {'gb-eng': 'Inglaterra', 'gb-sct': 'Escocia', 'gb-wls': 'Gales', 'gb-nir': 'Irlanda del Norte', eu: 'Europa (UEFA)', 'es-ct': 'Cataluña', 'es-ga': 'Galicia', 'es-pv': 'País Vasco', un: 'Naciones Unidas', arab: 'Liga Árabe'};
const pais = c => SUB[c] || (regNames && c.length === 2 ? (() => { try { return regNames.of(c.toUpperCase()); } catch (e) { return null; } })() : null) || (S.F?.paises.find(x => x.c === c)?.n) || c;
const flag = c => S.F && S.F.svg[c] ? `<span class="flag" title="${esc(pais(c))}">${S.F.svg[c]}</span>` : `<span class="flag" title="Bandera no disponible" style="background:var(--soft)"></span>`;
const crest = (id, cl = '') => { const e = S.E[id]; return e && e.e ? `<img class="crest ${cl}" src="${esc(e.e)}" alt="" loading="lazy">` : `<span class="crest ph ${cl}" title="Escudo no disponible">${esc((e?.tla || '?').slice(0, 3))}</span>`; };
const nom = id => esc(S.E[id]?.s || S.E[id]?.n || 'Equipo ' + id);
const comp = c => S.CC[c] || {n: c, pais: 'un', color: '#888'};

/* ---------- cuotas ---------- */
function cuota(p, sel) {
  const o = p.o && (p.o[S.cfg.cuota]);
  if (!o) { if (S.cfg.modo !== 'demo' || !p.m) return null;   // demostración: cuota simulada a partir del modelo (+5% de margen), rotulada
    const q = prob(p, sel); return q ? {v: Math.max(1.01, 1 / (q * 1.05)), bk: 'cuota simulada del modelo', cap: 'demostración', est: true} : null; }
  const k = {'1': 'h', 'X': 'd', '2': 'a'}[sel];
  if (k) return {v: o[k], bk: o.bk, cap: o.cap, est: false};
  if (S.cfg.modo !== 'demo') return null;   // 1X / X2 reales no existen en nuestras fuentes
  if (!['1X', 'X2', '12'].includes(sel)) return null;
  const a = sel === '1X' ? [o.h, o.d] : sel === '12' ? [o.h, o.a] : [o.d, o.a];
  return {v: 1 / (1 / a[0] + 1 / a[1]), bk: o.bk, cap: o.cap, est: true};
}
const prob = (p, sel) => { if (!p.m) return null; const m = p.m, t = m.lh + m.la, o = 1 - Math.exp(-t) * (1 + t + t * t / 2), b = (1 - Math.exp(-m.lh)) * (1 - Math.exp(-m.la));
  const oc = golesCoherente(m, 'T:o:2.5') ?? o, bc = golesCoherente(m, 'btts') ?? b;   /* mismo cálculo que la ficha (Lab 014) */
  return ({'1': m.p1, 'X': m.px, '2': m.p2, '1X': m.p1 + m.px, 'X2': m.px + m.p2, '12': m.p1 + m.p2, O25: oc, U25: 1 - oc, BTS: bc, BTN: 1 - bc})[sel]; };

/* ---------- cuotas de referencia (The Odds API, plan gratis · camino al 100 %, B1) ----------
   Cuota de referencia = mediana de las casas de la región EU (no se nombra ninguna casa). Solo sirve para medir el mercado
   y el ROI teórico en unidades virtuales. AD Analytics no es casa de apuestas ni recomienda apuestas. */
const implicita = o => { if (!o || !o.h || !o.d || !o.a) return null; const s = 1 / o.h + 1 / o.d + 1 / o.a; return {p: [1 / o.h / s, 1 / o.d / s, 1 / o.a / s], mg: s - 1}; };
const cuFuente = o => `The Odds API · mediana de ${o.n} casa${o.n === 1 ? '' : 's'} · ${fecha(o.t, true)}`;
function aplicarCuotas(d) {
  S.CU = d; const ahora = new Date().toISOString();
  for (const x of d.eventos || []) { const p = x.id != null && S.byId.get(x.id); if (!p) continue;
    const mk = o => ({h: o.h, d: o.d, a: o.a, n: o.n, t: o.t, bk: 'The Odds API (mediana de ' + o.n + ' casas)', cap: 'capturada ' + fecha(o.t, true)});
    p.o = {pre: mk(x.pr), ap: mk(x.ap)}; if (p.f <= ahora) p.o.cie = p.o.pre; x.p = p; }
}
function evalCuotas() {   // ROI teórico del modelo con la cuota de referencia: 1 unidad virtual por partido, resultado más probable según el modelo
  const r = {n: 0, ok: 0, neto: 0, pend: 0};
  for (const x of S.CU?.eventos || []) { const p = x.p; if (!p || !p.m) continue; if (!fin(p)) { r.pend++; continue; }
    const i = [p.m.p1, p.m.px, p.m.p2].indexOf(Math.max(p.m.p1, p.m.px, p.m.p2)), c = [x.pr.h, x.pr.d, x.pr.a][i];
    r.n++; if (gana(['1', 'X', '2'][i], p)) { r.ok++; r.neto += c - 1; } else r.neto -= 1; }
  r.roi = r.n ? 100 * r.neto / r.n : null; return r;
}
function cuotasRef() {
  const D = S.CU; if (!D) return '<div class="vacio">Cargando cuotas de referencia…</div>';
  const ahora = new Date().toISOString(), E = D.eventos.filter(x => x.f > ahora), R = evalCuotas(), pc = v => nf(100 * v, 0) + '%';
  const ult = D.eventos.reduce((m, x) => x.pr.t > m ? x.pr.t : m, '');
  return `<h2 id="cuotas-ref">Cuotas de referencia del mercado <span class="tag real">datos reales</span></h2>
  <p class="sub">Fuente: The Odds API (plan gratuito). Cuota de referencia = mediana de las casas de la región EU, mercado 1X2. Última captura: <b>${ult ? fecha(ult, true) : '—'}</b> · ${ult && (Date.now() - Date.parse(ult)) > 2 * 864e5 ? `<span class="tag">sin actualizar desde esa fecha</span> La captura diaria de esta fuente está apagada; las cuotas de la previa de cada partido están en su ficha.` : 'se actualiza una vez por día.'} AnalyticData no vende apuestas, no recibe dinero, no arma boletos y no recomienda ninguna selección.</p>
  <div class="kpis">${[['Próximos con cuota', E.length], ['Ligas cubiertas', new Set(D.eventos.map(x => x.c)).size], ['Medidos (ya jugados)', R.n], ['ROI teórico del modelo', R.n ? sg(R.roi, 1) + '%' : '—', R.n ? cls(R.roi) : 'neu']].map(([t, v, c]) => `<div class="kpi"><span>${t}</span><b class="${c || ''}">${v}</b></div>`).join('')}</div>
  <p class="nota">ROI teórico en unidades virtuales: 1 unidad por partido sobre el resultado que el modelo ve más probable, con la cuota de referencia capturada antes del inicio. ${R.n ? `${R.ok} de ${R.n} acertados, ${sg(R.neto)} u. netas.` : `Se completa a medida que terminan los ${R.pend} partidos ya vinculados.`} Es una medición del modelo, no una recomendación. El pasado no garantiza resultados futuros.</p>
  <div class="scroll"><table class="t stack"><thead><tr><th>Fecha</th><th>Partido</th><th>Mercado 1 · X · 2</th><th>Modelo 1 · X · 2</th><th>Margen</th><th>Cuota ref. 1 · X · 2</th></tr></thead><tbody>
  ${E.slice(0, 60).map(x => { const I = implicita(x.pr), p = x.p, C = comp(x.c), m = p && p.m;
    const eq = (id, n) => id != null && S.E[id] ? nom(id) : esc(n);
    return `<tr><td>${fecha(x.f, true)}</td><td>${compIco(C)} ${p ? `<a href="#partido-${p.id}">${eq(x.l, x.ln)} – ${eq(x.v, x.vn)}</a>` : `${eq(x.l, x.ln)} – ${eq(x.v, x.vn)}`}</td><td><b>${I.p.map(pc).join(' · ')}</b></td><td>${m ? [m.p1, m.px, m.p2].map(pc).join(' · ') : '<span class="neu">sin modelo</span>'}</td><td>${nf(100 * I.mg, 1)}%</td><td class="neu">${[x.pr.h, x.pr.d, x.pr.a].map(v => nf(v)).join(' · ')}</td></tr>`; }).join('')}</tbody></table></div>
  <p class="nota">Mercado = probabilidad implícita normalizada (1 / cuota, sin el margen). Modelo = AnalyticData v2 (Dixon-Coles + Elo calibrado), el mismo que se muestra en cada partido. "Sin modelo": el partido todavía no está en nuestro calendario.${D.cupo ? ` Consultas gratuitas restantes este mes: ${D.cupo.restantes} de 500.` : ''}</p>`;
}

/* ---------- simulación ---------- */
const stakeEf = n => S.cfg.reparto && n ? S.cfg.capital / n : S.cfg.stake;
function simular(partidos, elegir) {
  const ps = [...partidos].filter(fin).sort((a, b) => a.f.localeCompare(b.f)), ST = stakeEf(ps.length);
  const r = {n: ps.length, sel: 0, g: 0, pe: 0, inv: 0, ret: 0, pb: 0, conCuota: 0, ganCuota: 0, est: false, sumC: 0, curva: [0], filas: [], rachaG: 0, rachaP: 0, dd: 0};
  let cap = 0, max = 0, rg = 0, rp = 0;
  for (const p of ps) {
    const s = elegir(p); if (!s) continue;
    r.sel++; const ok = gana(s, p); ok ? r.g++ : r.pe++;
    const c = cuota(p, s); let neto = null;
    if (c) { r.conCuota++; r.inv += ST; r.sumC += c.v; if (c.est) r.est = true;
      const ret = ok ? c.v * ST : 0; r.ret += ret; if (ok) r.pb += c.v; neto = ret - ST; if (ok) r.ganCuota++;
      cap += neto; r.curva.push(cap); max = Math.max(max, cap); r.dd = Math.max(r.dd, max - cap);
      if (ok) { rg++; rp = 0; } else { rp++; rg = 0; } r.rachaG = Math.max(r.rachaG, rg); r.rachaP = Math.max(r.rachaP, rp); }
    r.filas.push({p, s, ok, c, neto, acum: c ? cap : null});
  }
  r.neto = r.inv ? r.ret - r.inv : null; r.roi = r.inv ? 100 * r.neto / r.inv : null; r.roiCap = r.inv ? 100 * r.neto / S.cfg.capital : null;
  r.pct = r.sel ? 100 * r.g / r.sel : null; r.cProm = r.conCuota ? r.sumC / r.conCuota : null; r.eq = r.cProm ? 100 / r.cProm : null;
  return r;
}
function combinada(partidos, elegir) {
  const ps = partidos.filter(fin); let c = 1, ok = true, falta = 0, est = false;
  for (const p of ps) { const s = elegir(p); if (!s) continue; const q = cuota(p, s); if (!q) { falta++; continue; } if (q.est) est = true; c *= q.v; if (!gana(s, p)) ok = false; }
  if (falta || !ps.length) return {nc: true, falta};
  const ST = S.cfg.reparto ? S.cfg.capital : S.cfg.stake;
  return {c, ok, neto: ok ? ST * c - ST : -ST, est};
}
function spark(curva) {
  if (curva.length < 2) return '';
  const W = 300, H = 46, mn = Math.min(0, ...curva), mx = Math.max(0, ...curva), sp = mx - mn || 1;
  const pts = curva.map((v, i) => `${(i / (curva.length - 1) * W).toFixed(1)},${(H - 3 - (v - mn) / sp * (H - 6)).toFixed(1)}`).join(' ');
  const y0 = (H - 3 - (0 - mn) / sp * (H - 6)).toFixed(1), u = curva.at(-1);
  return `<div class="spark"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Evolución del beneficio"><line x1="0" x2="${W}" y1="${y0}" y2="${y0}" stroke="var(--line)" stroke-dasharray="3 3"/><polyline points="${pts}" fill="none" stroke="var(--${u > 0 ? 'pos' : u < 0 ? 'neg' : 'neu'})" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div>`;
}
function panel(titulo, r, comb) {
  const demo = r.est, sinRoi = r.neto == null;
  const tono = sinRoi ? '' : r.neto > 0 ? 'p-pos' : r.neto < 0 ? 'p-neg' : '';
  let cuerpo;
  if (S.cfg.modalidad === 'comb' && comb) {
    cuerpo = comb.nc ? `<div class="neto neu" style="font-size:20px">no calculable</div><div class="sub">${comb.falta ? comb.falta + ' partidos sin cuota real del mercado.' : 'Sin partidos.'}</div>`
      : `<div class="neto ${cls(comb.neto)}">${sg(comb.neto)}${MON}</div><div class="roi ${cls(comb.neto)}">Cuota combinada ${nf(comb.c)} · ${comb.ok ? 'acertada' : 'fallada'}</div>`;
  } else {
    cuerpo = sinRoi ? `<div class="neto neu" style="font-size:20px">no calculable</div><div class="sub" style="margin:0">No hay cuota histórica real de este mercado. Abajo, el resultado deportivo real.</div>`
      : `<div class="neto ${cls(r.neto)}">${sg(r.neto)}${MON}</div><div class="roi ${cls(r.roi)}">ROI ${sg(r.roi, 1)}%</div>`;
  }
  return `<section class="panel ${tono} ${demo ? 'es-demo' : ''}" aria-label="${esc(titulo)}">
    <h3><span>${esc(titulo)}</span>${demo ? '<span class="tag demo">DEMOSTRACIÓN · cuota estimada</span>' : sinRoi ? '<span class="tag">sin cuota real</span>' : '<span class="tag real">cuotas reales</span>'}</h3>
    ${cuerpo}
    <dl><dt>Partidos</dt><dd>${r.sel}</dd><dt>Ganadas</dt><dd class="${r.g ? 'pos' : 'neu'}">${r.g}</dd><dt>Perdidas</dt><dd class="${r.pe ? 'neg' : 'neu'}">${r.pe}</dd>
    <dt>% aciertos</dt><dd>${nf(r.pct, 1)}%</dd><dt>Inversión</dt><dd>${r.inv ? nf(r.inv) + MON : '—'}</dd><dt>Retorno bruto</dt><dd>${r.inv ? nf(r.ret) + MON : '—'}</dd>
    ${r.inv ? `<dt>Puntos comprometidos</dt><dd>${r.conCuota}</dd><dt>Puntos brutos</dt><dd>${nf(r.pb)}</dd><dt>Puntos netos</dt><dd class="${cls(r.pb - r.conCuota)}">${sg(r.pb - r.conCuota)}</dd>` : ''}
    ${r.inv && r.conCuota < r.sel ? `<dt>Sin cuota</dt><dd class="neu">${r.sel - r.conCuota}</dd>` : ''}</dl>
    ${S.cfg.modalidad === 'ind' ? spark(r.curva) : ''}</section>`;
}
function paneles(ps) {
  if (S.cfg.ciegas && !S.revelado) { const fz = ps.filter(fin), el = fz.filter(p => S.intu[p.id]).length;
    return `<section class="panel" style="border-top-color:var(--acc)"><h3><span>JUGADA EN CURSO · resultados ocultos</span><span class="tag">a ciegas</span></h3>
    <div class="neto" style="font-size:26px">${fz.length} partidos · ${nf(fz.length * stakeEf(fz.length))}${MON} por estrategia</div>
    <p class="sub" style="margin:4px 0 10px">Elegiste vos ${el} de ${fz.length} partidos (botones 1X / X2 en cada uno). Mirá estadísticas y probabilidades, decidí, y recién después revelá.</p>
    <button class="btn pri" data-revelar="1">Revelar mis aciertos</button></section>`; }
  return panelesAbiertos(ps); }
function panelesAbiertos(ps) {
  const a = simular(ps, () => '1X'), b = simular(ps, () => 'X2');
  const conPick = ps.filter(p => S.intu[p.id] && fin(p));
  const mia = conPick.length ? `<div style="margin-top:2px">${panel(`MI SELECCIÓN · ${conPick.length} de ${ps.filter(fin).length} partidos elegidos`, simular(conPick, p => S.intu[p.id]), combinada(conPick, p => S.intu[p.id]))}</div>` : '';
  return `<div class="paneles">${panel('ESTRATEGIA 1X · local o empate', a, combinada(ps, () => '1X'))}${panel('ESTRATEGIA X2 · empate o visitante', b, combinada(ps, () => 'X2'))}</div>${mia}`;
}

/* ---------- tarjeta de partido ---------- */
function tarjeta(p, opts = {}) {
  const C = comp(p.c), ocu = oculto(p), f = fin(p) && !ocu, r = f ? res(p) : null;
  const intuitiva = S.cfg.ciegas && !S.revelado && S.cfg.modoJuego === 'intuitiva';
  const op = (k, lbl) => { const c = cuota(p, k), w = f && gana(k, p), pr = prob(p, k);
    const t = c ? esc(c.bk + ', ' + c.cap) + (c.est ? ' · estimada' : '') : 'sin cuota real';
    const b = `<i>${LBLK[k] || k}</i><b class="${intuitiva || pr == null ? 'neu' : ''}">${intuitiva || pr == null ? '·' : nf(100 * pr, 0) + '%'}</b><small>${c ? 'cuota ' + nf(c.v) + (c.est ? '*' : '') : lbl}</small>`;
    return fin(p) && opts.check !== false ? `<button type="button" class="op ${w ? 'w' : ''}" data-pick="${p.id}" data-v="${k}" aria-pressed="${S.intu[p.id] === k}" title="${lbl} · cuota: ${t}">${b}</button>` : `<div class="op ${w ? 'w' : ''}" title="${lbl} · cuota: ${t}">${b}</div>`; };
  const pr = intuitiva ? 'Modo intuitivo: sin estadísticas ni probabilidades.' : p.m ? (fin(p) && opts.check !== false ? 'Probabilidad del modelo AnalyticData antes del partido. Tocá una opción para marcar tu pronóstico: es una práctica, no una apuesta.' : 'Probabilidad del modelo AnalyticData. Las cuotas aparecen solo cuando hay un proveedor real conectado.') : 'Sin historia suficiente para estimar probabilidades.';
  return `<article class="pt ${S.sel.has(p.id) ? 'sel' : ''}" data-id="${p.id}">
    ${opts.check === false ? '<span></span>' : `<input type="checkbox" aria-label="Seleccionar partido" data-sel="${p.id}" ${S.sel.has(p.id) ? 'checked' : ''}>`}
    <div><div class="cab">${flag(C.pais)}<span style="color:${esc(C.color)};font-weight:800">●</span>${esc(C.n)} · ${fecha(p.f, !f)}${p.dur ? ' · <span class="tag">' + (p.dur === 'PENALTY_SHOOTOUT' ? 'penales' : 'alargue') + ': 90\'</span>' : ''}${ocu ? ' · <span class="tag">resultado oculto</span>' : f ? '' : ' · <span class="tag">próximo</span>'}</div>
    <div class="eqs" ${intuitiva ? '' : `data-ficha="${p.id}"`}><div class="eq l"><span>${nom(p.l)}</span>${crest(p.l)}</div>
    <div class="mc">${ocu ? '?-?' : f ? `${p.gl}-${p.gv}` : 'vs'}${p.hl != null && f ? `<small>desc. ${p.hl}-${p.hv}</small>` : ''}</div>
    <div class="eq">${crest(p.v)}<span>${nom(p.v)}</span></div></div>
    <div class="mk"><div class="mk-g"><span class="mk-t">Resultado final · 1X2</span><div class="mk-o">${op('1', 'Local')}${op('X', 'Empate')}${op('2', 'Visitante')}</div></div>
    <div class="mk-g"><span class="mk-t">Doble oportunidad</span><div class="mk-o">${op('1X', 'Local o empate')}${op('X2', 'Empate o visit.')}${op('12', 'Sin empate')}</div></div>
    <div class="mk-g"><span class="mk-t">Goles</span><div class="mk-o">${op('O25', 'Más de 2,5')}${op('U25', 'Menos de 2,5')}${op('BTS', 'Ambos marcan')}</div></div></div>
    <div class="prob">${pr}</div>${opts.extra || ''}</div></article>`;
}

/* ---------- filtros de partidos ---------- */
const VENT = [['', 'Todo'], ['3h', 'Próximas 3 h'], ['12h', '12 h'], ['24h', '24 h'], ['manana', 'Mañana'], ['48h', '48 h'], ['semana', 'Esta semana'], ['mes', 'Este mes']];
function enVentana(p, v) {
  if (!v) return true; const now = new Date(), t = new Date(p.f); if (t < now) return false;
  const h = {'3h': 3, '12h': 12, '24h': 24, '48h': 48}[v]; if (h) return t - now <= h * 36e5;
  const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (v === 'manana') { const a = new Date(d0); a.setDate(a.getDate() + 1); const b = new Date(a); b.setDate(b.getDate() + 1); return t >= a && t < b; }
  if (v === 'semana') { const b = new Date(d0); b.setDate(b.getDate() + (7 - ((d0.getDay() + 6) % 7))); return t < b; }
  if (v === 'mes') return t < new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return true;
}
const chipsVentana = () => `<div class="chips" role="group" aria-label="Cuándo">${VENT.map(([k, t]) => `<button class="chip" data-vent="${k}" aria-pressed="${(S.filtro.vent || '') === k}">${k ? ic('cal', 16) + ' ' : ''}${t} <small>${k ? S.P.filter(p => enVentana(p, k)).length : ''}</small></button>`).join('')}</div>`;
function filtrar(F = S.filtro) {
  if (F.solosel) return S.P.filter(p => S.sel.has(p.id)).sort((a, b) => a.f.localeCompare(b.f));
  const e = (F.equipo || '').trim().toLowerCase();
  return S.P.filter(p => enVentana(p, F.vent) && (!F.comp || p.c === F.comp) && (!F.estado || (F.estado === 'FINISHED' ? fin(p) : !fin(p) && p.f >= HOY.slice(0, 10)))
    && (!e || (nom(p.l) + ' ' + nom(p.v)).toLowerCase().includes(e)) && (!F.desde || p.f.slice(0, 10) >= F.desde) && (!F.hasta || p.f.slice(0, 10) <= F.hasta)
    && (!F.res || (fin(p) && res(p) === F.res)) && (!F.conCuota || p.o?.[S.cfg.cuota])
    && (!F.cmin || (cuota(p, '1')?.v >= +F.cmin)) && (!F.cmax || (cuota(p, '1')?.v <= +F.cmax)));
}
let rng = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
function azar(lista, n, semilla) { const r = rng(semilla); const a = [...lista]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); }
function muestraDistribuida(n = 100) {
  const desde = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10), out = [];
  const comps = S.C.map(c => c.c), k = Math.floor(n / comps.length), r = rng(20261201);
  for (const c of comps) {
    const el = S.P.filter(p => p.c === c && fin(p) && p.f.slice(0, 10) >= desde);
    if (!el.length) continue; const t = el.length / k;
    for (let i = 0; i < k; i++) { const b = el.slice(Math.floor(i * t), Math.floor((i + 1) * t)); if (b.length) out.push(b[Math.floor(r() * b.length)]); }
  }
  return out;
}

/* ---------- vistas ---------- */
const V = {};
const LIGA_PESO = {PL: 1, PD: 1, SA: 1, BL1: 1, FL1: 1, CL: 1.1, PPL: .85, DED: .85, BSA: .9, ELC: .75};
function ppg(c) { // puntos por partido de cada equipo en la temporada actual de la competición
  if (S._ppg?.[c]) return S._ppg[c]; const C = comp(c), t = Math.max(...C.temporadas), x = {};
  for (const p of S.P) if (p.c === c && p.t === t && fin(p)) for (const [id, gf, gc] of [[p.l, p.gl, p.gv], [p.v, p.gv, p.gl]]) { const o = x[id] ||= {pj: 0, pts: 0}; o.pj++; o.pts += gf > gc ? 3 : gf === gc ? 1 : 0; }
  (S._ppg ||= {})[c] = x; return x; }
function relevancia(p) { const t = ppg(p.c), a = t[p.l], b = t[p.v]; const f = o => o && o.pj ? o.pts / o.pj : 1.2; return (f(a) + f(b)) * (LIGA_PESO[p.c] || .7); }
function destacados(n = 20) {
  const prox = S.P.filter(p => !fin(p) && p.f >= HOY && (!S.filtro.chip || p.c === S.filtro.chip)); if (!prox.length) return {dia: null, L: []};
  const dias = [...new Set(prox.map(p => p.f.slice(0, 10)))].sort(); let L = [], usados = [];
  for (const d of dias) { L = L.concat(prox.filter(p => p.f.slice(0, 10) === d)); usados.push(d); if (L.length >= n) break; }
  return {dias: usados, L: L.sort((a, b) => relevancia(b) - relevancia(a)).slice(0, n)};
}
const red = `<svg class="red" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#19d3ff" stop-opacity=".0"/><stop offset="1" stop-color="#19d3ff" stop-opacity=".7"/></linearGradient></defs>
  <g stroke="#2f6bff" stroke-opacity=".18">${Array.from({length: 13}, (_, i) => `<line x1="${i * 50}" y1="0" x2="${i * 50}" y2="300"/>`).join('')}${Array.from({length: 7}, (_, i) => `<line x1="0" y1="${i * 50}" x2="600" y2="${i * 50}"/>`).join('')}</g>
  <polyline fill="none" stroke="url(#lg)" stroke-width="2.5" points="260,230 300,205 340,214 380,170 420,182 460,120 500,136 540,80 600,60"/>
  <g fill="#19d3ff">${[[380, 170], [460, 120], [540, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>
  <g fill="none" stroke="#fff" stroke-opacity=".14"><circle cx="520" cy="230" r="46"/><line x1="520" y1="184" x2="520" y2="276"/></g></svg>`;
const compCard = c => `<a class="card comp-card" style="--c:${esc(c.color)};text-decoration:none;color:inherit" href="#competicion-${esc(c.c)}"><div class="cn">${c.e ? `<img class="crest ce" src="${esc(c.e)}" alt="">` : ''}${flag(c.pais)} ${esc(c.n)}</div>
  <div class="sub" style="margin:6px 0 0">${esc(pais(c.pais))} · ${c.tipo === 'liga' ? 'Liga nacional' : 'Torneo internacional'} · ${c.partidos} partidos · cuotas: ${esc(c.fuente_cuotas || 'API-Football, antes de cada partido')}</div></a>`;

V.partidos = () => {
  const F = S.filtro, L = filtrar(), sel = S.P.filter(p => S.sel.has(p.id));
  const lim = +(F.ver || 60);
  return selectorHub('partidos') + `<h1>Partidos</h1><div class="aviso"><b>Cómo jugar:</b> 1) Tocá "10 al azar" (o 20, 50, 100) o marcá partidos. Los resultados quedan ocultos. 2) En cada partido mirá estadísticas y probabilidades (tocá los equipos) y marcá tu pronóstico. 3) Tocá <b>Revelar</b>: ves tus aciertos y tu rendimiento comparado con 1X y X2 automáticos, en unidades virtuales (sin dinero real), con ${S.cfg.reparto ? 'el capital virtual de ' + S.cfg.capital + MON + ' repartido entre los partidos' : S.cfg.stake + MON + ' por partido'}.</div>
  <div class="fila-btn" style="margin-bottom:6px"><div class="seg" role="group" aria-label="Resultados"><button data-ciegas="1" aria-pressed="${S.cfg.ciegas}">A ciegas</button><button data-ciegas="0" aria-pressed="${!S.cfg.ciegas}">Ver resultados</button></div>
  <div class="seg" role="group" aria-label="Qué partidos ver"><button data-solosel="1" aria-pressed="${!!F.solosel}" ${S.sel.size ? '' : 'disabled'}>Mi jugada (${S.sel.size})</button><button data-solosel="0" aria-pressed="${!F.solosel}">Todos los partidos</button></div>
  ${S.cfg.ciegas ? `<div class="seg" role="group" aria-label="Modalidad"><button data-modojuego="intuitiva" aria-pressed="${S.cfg.modoJuego === 'intuitiva'}">Intuitiva</button><button data-modojuego="analitica" aria-pressed="${S.cfg.modoJuego !== 'intuitiva'}">Analítica</button></div>` : ''}</div>
  <div class="chips" role="group" aria-label="Liga">${[{c: '', n: 'Todas las ligas', pais: null}, ...S.C].map(c => `<button class="chip" data-fchip="${c.c}" aria-pressed="${(S.filtro.comp || '') === c.c}">${c.pais ? flag(c.pais) : ''} ${esc(c.n)}</button>`).join('')}</div>
  ${chipsVentana()}
  ${sel.length ? paneles(sel) + `<div class="fila-btn" style="margin:4px 0 10px"><span class="sub" style="margin:0">${sel.filter(fin).length} finalizados de ${sel.length} seleccionados · ${S.cfg.modalidad === 'ind' ? 'selecciones individuales' : 'combinada'} · ${S.cfg.reparto ? nf(stakeEf(sel.filter(fin).length)) + MON + ' por partido (capital de ' + S.cfg.capital + MON + ' repartido)' : S.cfg.stake + MON + ' por partido'}</span>
   <div class="seg" role="group" aria-label="Modalidad"><button data-modalidad="ind" aria-pressed="${S.cfg.modalidad === 'ind'}">Individuales</button><button data-modalidad="comb" aria-pressed="${S.cfg.modalidad === 'comb'}">Combinada</button></div>
   ${S.cfg.ciegas && S.revelado ? '<button class="btn pri" data-nueva="1">Nueva jugada a ciegas</button>' : ''}</div>` : '<div class="aviso">Seleccioná partidos para ver los paneles 1X y X2.</div>'}
  <details class="mas" ${F.abierto ? 'open' : ''} id="detFiltros"><summary>Filtros (${L.length.toLocaleString(LOC())} partidos)</summary><div class="filtros">
   <label>Competición<select data-f="comp"><option value="">Todas</option>${S.C.map(c => `<option value="${c.c}" ${F.comp === c.c ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select></label>
   <label>Estado<select data-f="estado"><option value="FINISHED" ${F.estado === 'FINISHED' ? 'selected' : ''}>Finalizados</option><option value="PROX" ${F.estado === 'PROX' ? 'selected' : ''}>Próximos</option><option value="" ${!F.estado ? 'selected' : ''}>Todos</option></select></label>
   <label>Equipo<input type="search" data-f="equipo" value="${esc(F.equipo || '')}" placeholder="Buscar"></label>
   <label>Desde<input type="date" data-f="desde" value="${esc(F.desde || '')}"></label><label>Hasta<input type="date" data-f="hasta" value="${esc(F.hasta || '')}"></label>
   <label>Resultado<select data-f="res"><option value="">Todos</option>${[['1', 'Gana local'], ['X', 'Empate'], ['2', 'Gana visitante']].map(([v, t]) => `<option value="${v}" ${F.res === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
   <label>Cuota local mín.<input type="number" step="0.05" min="1" data-f="cmin" value="${esc(F.cmin || '')}"></label><label>Cuota local máx.<input type="number" step="0.05" min="1" data-f="cmax" value="${esc(F.cmax || '')}"></label>
   <label>Cuota real<select data-f="conCuota"><option value="">Con o sin cuota</option><option value="1" ${F.conCuota ? 'selected' : ''}>Solo con cuota</option></select></label></div>${filtrosGuardados()}</details>
  <div class="fila-btn rapidos" style="margin:8px 0"><span class="sub" style="margin:0">Selección rápida de los filtrados:</span>${[[5, 'Prueba'], [10, 'Pequeño'], [20, 'Corto'], [50, 'Mediano'], [100, 'Largo']].map(([n, t]) => `<button class="btn" data-rapido="${n}" title="${t} plazo">${n} al azar</button>`).join('')}<button class="btn" data-ultimos="10">Últimos 10</button><button class="btn" data-todos="1">Marcar visibles</button><button class="btn" data-limpiar="1">Limpiar (${S.sel.size})</button></div>
  <div class="lista">${L.slice(-lim).reverse().map(p => tarjeta(p)).join('') || '<div class="vacio">Ningún partido cumple los filtros.</div>'}</div>
  ${L.length > lim ? `<div style="text-align:center;margin:14px"><button class="btn" data-vermas="1">Ver más (${lim} de ${L.length})</button></div>` : ''}
  ${S.cfg.modo === 'demo' ? '<p class="sub" style="margin-top:14px">* Cuota estimada a partir del 1X2 real (solo en modo demostración).</p>' : ''}<p class="sub" style="margin-top:6px">Cuotas: ${esc(S.cfg.cuota === 'cie' ? 'cierre' : 'previa')} de la fuente indicada en cada partido.</p>`;
};

V.intuicion = () => {
  const sel = S.P.filter(p => S.sel.has(p.id) && fin(p));
  if (!sel.length) return `<h1>Mi intuición</h1><div class="vacio">Primero seleccioná partidos finalizados en <a href="#partidos">Partidos</a>.</div>`;
  if (S.cfg.ciegas && !S.revelado) return `<h1>Mi intuición</h1><div class="aviso">Jugada en curso con resultados ocultos. Elegí 1X o X2 en cada partido desde <a href="#partidos">Partidos</a> y tocá Revelar.</div>`;
  const mia = simular(sel, p => S.intu[p.id]), a = simular(sel, () => '1X'), b = simular(sel, () => 'X2');
  const fila = (t, r) => `<tr><td>${t}</td><td>${r.sel}</td><td class="pos">${r.g}</td><td class="neg">${r.pe}</td><td>${nf(r.pct, 1)}%</td><td class="${cls(r.neto)}">${r.neto == null ? 'no calculable' : sg(r.neto)}</td><td class="${cls(r.roi)}">${r.roi == null ? '—' : sg(r.roi, 1) + '%'}</td></tr>`;
  const det = new Map(mia.filas.map(x => [x.p.id, x]));
  return `<h1>Mi intuición</h1><p class="sub">Elegí qué habrías jugado en cada partido. Se guarda en este navegador y se compara con las estrategias automáticas sobre los mismos partidos.</p>
  <div class="scroll"><table class="t stack"><thead><tr><th>Estrategia</th><th>Partidos</th><th>Ganadas</th><th>Perdidas</th><th>% aciertos</th><th>Beneficio</th><th>ROI</th></tr></thead><tbody>
  ${fila('<b>Mi selección</b>' + (mia.est ? ' <span class="tag demo">incluye estimadas</span>' : ''), mia)}${fila('Automática 1X', a)}${fila('Automática X2', b)}</tbody></table></div>
  <h2>Partido por partido</h2><div class="lista">${[...sel].sort((x, y) => x.f.localeCompare(y.f)).map(p => { const d = det.get(p.id), s = S.intu[p.id];
    const extra = `<div class="picks" role="group" aria-label="Mi elección" style="margin-top:8px">${['1X', 'X2', '1', 'X', '2'].map(k => `<button data-pick="${p.id}" data-v="${k}" aria-pressed="${s === k}">${k}</button>`).join('')}<button data-pick="${p.id}" data-v="" aria-pressed="${!s}">No juego</button></div>
    ${d ? `<div class="prob">Mi selección ${d.s}: <b class="${d.ok ? 'pos' : 'neg'}">${d.ok ? 'acertada' : 'fallada'}</b> · cuota ${d.c ? nf(d.c.v) + (d.c.est ? ' (estimada)' : '') : 'sin cuota real'} · ${d.neto == null ? 'rentabilidad no calculable' : `<b class="${cls(d.neto)}">${sg(d.neto)}${MON}</b> · acumulado <b class="${cls(d.acum)}">${sg(d.acum)}${MON}</b>`}</div>` : ''}`;
    return tarjeta(p, {check: false, extra}); }).join('')}</div>`;
};

const ESTR = [['A', 'Gana el local', () => '1'], ['B', 'Empate', () => 'X'], ['C', 'Gana el visitante', () => '2'], ['D', '1X: local o empate', () => '1X'], ['E', 'X2: empate o visitante', () => 'X2'],
  ['F', 'Valor esperado (modelo preliminar)', p => mejorEV(p, -Infinity)], ['G', 'Solo con ventaja (EV ≥ +5%)', p => mejorEV(p, 0.05, 10)]];
function mejorEV(p, umbral, minN = 0) {
  if (!p.m || Math.min(p.m.nl, p.m.nv) < minN) return null; let best = null;
  for (const s of ['1', 'X', '2']) { const c = cuota(p, s); if (!c) continue; const ev = prob(p, s) * c.v - 1; if (ev >= umbral && (!best || ev > best.ev)) best = {s, ev}; }
  return best && best.s;
}
V.simulador = () => {
  const usarSel = S.cfg.simSel && S.sel.size, base = usarSel ? S.P.filter(p => S.sel.has(p.id)) : muestraDistribuida(100);
  const R = ESTR.map(([k, n, f]) => ({k, n, r: simular(base, f)}));
  const porComp = {}; for (const p of base) porComp[p.c] = (porComp[p.c] || 0) + 1;
  const rangos = [['< 1,50', 0, 1.5], ['1,50 a 2,50', 1.5, 2.5], ['> 2,50', 2.5, 99]];
  return `<h1>Simulador histórico</h1><p class="sub">Las siete estrategias sobre los mismos ${base.filter(fin).length} partidos. ${usarSel ? 'Muestra: tu selección.' : 'Muestra: 100 partidos finalizados de los últimos 365 días, 10 por competición, sorteados con semilla fija.'}</p>
  <div class="fila-btn"><div class="seg" role="group"><button data-simsel="0" aria-pressed="${!usarSel}">Muestra distribuida de 100</button><button data-simsel="1" aria-pressed="${!!usarSel}" ${S.sel.size ? '' : 'disabled'}>Mi selección (${S.sel.size})</button></div>${usarSel ? '' : '<button class="btn" data-cargarmuestra="1">Usar esta muestra en Partidos</button>'}</div>
  <p class="sub">${Object.entries(porComp).map(([c, n]) => `${flag(comp(c).pais)} ${esc(comp(c).n)}: ${n}`).join(' · ')}</p>
  <div class="aviso">F y G usan un modelo de goles preliminar (Poisson simple, solo partidos anteriores a cada encuentro, sin validar todavía). Con 100 partidos, un ROI positivo puede ser suerte: no prueba que una estrategia sea sostenible.</div>
  <div class="scroll"><table class="t stack"><thead><tr><th>Estrategia</th><th>Selecciones</th><th>Ganadas</th><th>Perdidas</th><th>% aciertos</th><th>Cuota prom.</th><th>Equilibrio</th><th>Beneficio</th><th>ROI invertido</th><th>Sobre capital</th><th>Racha +/−</th><th>Drawdown</th></tr></thead><tbody>
  ${R.map(({k, n, r}) => `<tr><td><b>${k}</b> ${esc(n)}${r.est ? ' <span class="tag demo">estimada</span>' : ''}</td><td>${r.sel}</td><td class="pos">${r.g}</td><td class="neg">${r.pe}</td><td>${nf(r.pct, 1)}%</td><td>${nf(r.cProm)}</td><td>${r.eq ? nf(r.eq, 1) + '%' : '—'}</td>
   <td class="${cls(r.neto)}">${r.neto == null ? 'no calculable' : sg(r.neto)}</td><td class="${cls(r.roi)}">${r.roi == null ? '—' : sg(r.roi, 1) + '%'}</td><td class="${cls(r.roiCap)}">${r.roiCap == null ? '—' : sg(r.roiCap, 1) + '%'}</td><td>${r.inv ? r.rachaG + ' / ' + r.rachaP : '—'}</td><td class="${r.dd ? 'neg' : 'neu'}">${r.inv ? nf(r.dd) : '—'}</td></tr>`).join('')}</tbody></table></div>
  <h2>Evolución del beneficio acumulado</h2><div class="card"><div class="fig" id="figCap"></div><div id="leyenda" class="sub" style="margin:6px 0 0"></div></div>
  <h2>Por competición</h2><div class="scroll"><table class="t stack"><thead><tr><th>Competición</th>${R.map(x => `<th>${x.k}</th>`).join('')}</tr></thead><tbody>
  ${Object.keys(porComp).map(c => `<tr><td>${flag(comp(c).pais)} ${esc(comp(c).n)}</td>${ESTR.map(([k, n, f]) => { const r = simular(base.filter(p => p.c === c), f); return `<td class="${cls(r.neto)}">${r.neto == null ? `${r.g}/${r.sel}` : sg(r.neto, 1)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="sub">Beneficio en unidades; donde no hay cuota real se muestra aciertos/selecciones.</p>
  <h2>Por rango de cuota de la selección</h2><div class="scroll"><table class="t stack"><thead><tr><th>Rango</th>${R.slice(0, 5).map(x => `<th>${x.k}</th>`).join('')}</tr></thead><tbody>
  ${rangos.map(([t, lo, hi]) => `<tr><td>${t}</td>${ESTR.slice(0, 5).map(([k, n, f]) => { const r = simular(base, p => { const s = f(p), c = cuota(p, s); return c && c.v >= lo && c.v < hi ? s : null; }); return `<td class="${cls(r.neto)}">${r.inv ? sg(r.neto, 1) + ` (${r.sel})` : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
};
function dibujarCapital() {
  const s = $('#figCap'); if (!s) return;
  const usarSel = S.cfg.simSel && S.sel.size, base = usarSel ? S.P.filter(p => S.sel.has(p.id)) : muestraDistribuida(100);
  const cols = ['#1f4fff', '#8a919c', '#e07b00', '#0a9396', '#9b5de5', '#111', '#d63384'];
  const R = ESTR.map(([k, n, f], i) => ({k, c: cols[i], r: simular(base, f)})).filter(x => x.r.curva.length > 1);
  const ro = new ResizeObserver(() => draw());
  const draw = () => { if (!s.isConnected) { ro.disconnect(); return; } const W = s.clientWidth, H = s.clientHeight; if (!R.length) { s.innerHTML = '<div class="vacio">Sin cuotas reales para dibujar.</div>'; return; }
    const all = R.flatMap(x => x.r.curva), mn = Math.min(0, ...all), mx = Math.max(0, ...all), L = Math.max(...R.map(x => x.r.curva.length)) - 1, pad = 34;
    const X = i => pad + i / L * (W - pad - 10), Y = v => 10 + (mx - v) / ((mx - mn) || 1) * (H - 30);
    const ticks = [mn, 0, mx].filter((v, i, a) => a.indexOf(v) === i);
    s.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Beneficio acumulado por estrategia">${ticks.map(t => `<line x1="${pad}" x2="${W - 10}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--line)" ${t === 0 ? '' : 'stroke-dasharray="3 3"'}/><text x="${pad - 4}" y="${Y(t) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${sg(t, 0)}</text>`).join('')}
      ${R.map(x => `<polyline fill="none" stroke="${x.c}" stroke-width="2" points="${x.r.curva.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>`).join('')}<text x="${W - 10}" y="${H - 4}" text-anchor="end" font-size="11" fill="var(--mute)">selecciones con cuota, en orden de fecha</text></svg>`;
    const lz = $('#leyenda'); if (!lz) return; lz.innerHTML = R.map(x => `<span style="white-space:nowrap;margin-right:12px"><span style="display:inline-block;width:12px;height:3px;background:${x.c};vertical-align:middle"></span> ${x.k} ${sg(x.r.curva.at(-1), 1)}</span>`).join(''); };
  ro.observe(s);
}

/* ---------- equipos ---------- */
function estadisticas(tid, hasta) {
  const ms = S.P.filter(p => fin(p) && (p.l === tid || p.v === tid) && (!hasta || p.f < hasta)).sort((a, b) => b.f.localeCompare(a.f));
  const lado = p => p.l === tid ? {gf: p.gl, gc: p.gv, hf: p.hl, hc: p.hv, loc: true, s: p.s && {t: p.s.HS, ta: p.s.HST, co: p.s.HC, cc: p.s.AC, fa: p.s.HF, am: p.s.HY, ro: p.s.HR}} : {gf: p.gv, gc: p.gl, hf: p.hv, hc: p.hl, loc: false, s: p.s && {t: p.s.AS, ta: p.s.AST, co: p.s.AC, cc: p.s.HC, fa: p.s.AF, am: p.s.AY, ro: p.s.AR}};
  const agg = L => { const x = L.map(lado), n = x.length; if (!n) return {n: 0};
    const o = {n, g: x.filter(a => a.gf > a.gc).length, e: x.filter(a => a.gf === a.gc).length, gf: x.reduce((s, a) => s + a.gf, 0), gc: x.reduce((s, a) => s + a.gc, 0),
      cero: x.filter(a => a.gc === 0).length, btts: x.filter(a => a.gf > 0 && a.gc > 0).length, o25: x.filter(a => a.gf + a.gc > 2.5).length};
    o.p = n - o.g - o.e; const h = x.filter(a => a.hf != null); o.nh = h.length;
    if (h.length) { o.hf = h.reduce((s, a) => s + a.hf, 0); o.hc = h.reduce((s, a) => s + a.hc, 0); o.sf = h.reduce((s, a) => s + a.gf - a.hf, 0); o.sc = h.reduce((s, a) => s + a.gc - a.hc, 0);
      const est = (f) => { const y = h.filter(f); return {n: y.length, g: y.filter(a => a.gf > a.gc).length, e: y.filter(a => a.gf === a.gc).length, p: y.filter(a => a.gf < a.gc).length}; };
      o.ganHT = est(a => a.hf > a.hc); o.empHT = est(a => a.hf === a.hc); o.perHT = est(a => a.hf < a.hc);
      o.marcaHT = h.filter(a => a.hf > 0).length; o.recibeHT = h.filter(a => a.hc > 0).length; }
    const s = x.filter(a => a.s && a.s.co != null); o.ns = s.length;
    if (s.length) for (const k of ['t', 'ta', 'co', 'cc', 'fa', 'am', 'ro']) o[k] = s.reduce((t, a) => t + (a.s[k] || 0), 0) / s.length;
    return o; };
  const ref = hasta || new Date().toISOString(), y = new Date(new Date(ref) - 365 * 864e5).toISOString();
  const anio = ms.filter(p => p.f >= y), out = {};
  for (const [k, L] of [['u5', ms.slice(0, 5)], ['u10', ms.slice(0, 10)], ['u30', ms.slice(0, 30)], ['a365', anio]])
    out[k] = {gen: agg(L), loc: agg(L.filter(p => p.l === tid)), vis: agg(L.filter(p => p.v === tid))};
  out.racha = ms.slice(0, 5).map(p => { const a = lado(p); return a.gf > a.gc ? 'V' : a.gf === a.gc ? 'E' : 'D'; });
  out.ult = ms.slice(0, 10);
  return out;
}
const pc = (a, n) => n ? `${a}/${n} (${Math.round(100 * a / n)}%)` : '—';
function bloqueEq(st, per, amb) {
  const o = st[per][amb]; if (!o.n) return '<div class="vacio">Sin partidos en este período.</div>';
  const r = (t, v) => `<div class="stat"><span>${t}</span><b>${v}</b></div>`;
  const tr = x => x && x.n ? `${x.g}-${x.e}-${x.p} de ${x.n}` : '—';
  return r('Partidos', o.n) + r('Ganados-empatados-perdidos', `<span class="pos">${o.g}</span>-<span class="neu">${o.e}</span>-<span class="neg">${o.p}</span>`) + r('Goles a favor / en contra', `${o.gf} / ${o.gc}`)
    + r('Promedio de goles a favor / en contra', `${nf(o.gf / o.n)} / ${nf(o.gc / o.n)}`) + r('Diferencia de goles', `<span class="${cls(o.gf - o.gc)}">${sg(o.gf - o.gc, 0)}</span>`)
    + r('Vallas invictas', pc(o.cero, o.n)) + r('Ambos marcan', pc(o.btts, o.n)) + r('Más de 2,5 goles', pc(o.o25, o.n)) + r('Menos de 2,5 goles', pc(o.n - o.o25, o.n))
    + `<h3 style="margin-top:12px">Primer y segundo tiempo</h3>` + (o.nh ? r('Goles 1.er tiempo a favor / en contra', `${o.hf} / ${o.hc}`) + r('Goles 2.º tiempo a favor / en contra', `${o.sf} / ${o.sc}`)
    + r('Marca en el 1.er tiempo', pc(o.marcaHT, o.nh)) + r('Recibe en el 1.er tiempo', pc(o.recibeHT, o.nh))
    + r('Ganando al descanso → final G-E-P', tr(o.ganHT)) + r('Empatando al descanso → final G-E-P', tr(o.empHT)) + r('Perdiendo al descanso → final G-E-P', tr(o.perHT))
    + r('Ventajas del descanso conservadas', o.ganHT.n ? pc(o.ganHT.g, o.ganHT.n) : '—') + r('Remonta tras ir perdiendo al descanso (no pierde)', o.perHT.n ? pc(o.perHT.g + o.perHT.e, o.perHT.n) : '—') : '<div class="sub">Sin marcador al descanso.</div>')
    + `<h3 style="margin-top:12px">Estadísticas complementarias (promedio)</h3>` + (o.ns ? r('Partidos con estadísticas', o.ns) + r('Tiros / al arco', `${nf(o.t, 1)} / ${nf(o.ta, 1)}`) + r('Córners a favor / en contra', `${nf(o.co, 1)} / ${nf(o.cc, 1)}`) + r('Faltas', nf(o.fa, 1)) + r('Amarillas / rojas', `${nf(o.am, 2)} / ${nf(o.ro, 2)}`) : '<div class="sub">Sin estadísticas para estos partidos.</div>')
    + `<p class="sub" style="margin-top:8px">No disponible en las fuentes actuales: minuto de cada gol (primer gol, franjas, después del 60' y 75'), con un jugador menos, posesión, xG, xGA, córners por tiempo, fuera de juego, atajadas, precisión de pases, rivales de nivel comparable.</p>`;
}
function fichaEquipo(tid, hasta, per = 'u10', amb = 'gen') {
  const st = estadisticas(tid, hasta);
  return `<div class="cn" style="display:flex;gap:10px;align-items:center;margin-bottom:8px">${crest(tid)}<h2 style="margin:0">${nom(tid)}</h2></div>
   <div class="racha" style="margin-bottom:8px">${st.racha.map(r => `<span class="r${r}">${r}</span>`).join('') || '—'} <small class="sub">últimos 5, el más reciente primero</small></div>
   <div class="fila-btn" style="margin-bottom:8px"><div class="seg" role="group">${[['u5', '5'], ['u10', '10'], ['u30', '30'], ['a365', '365 días']].map(([k, t]) => `<button data-per="${k}" data-eq="${tid}" aria-pressed="${per === k}">${t}</button>`).join('')}</div>
   <div class="seg" role="group">${[['gen', 'General'], ['loc', 'Local'], ['vis', 'Visitante']].map(([k, t]) => `<button data-amb="${k}" data-eq="${tid}" aria-pressed="${amb === k}">${t}</button>`).join('')}</div></div>
   ${bloqueEq(st, per, amb)}`;
}
const UI = {per: 'u10', amb: 'gen'};
V.equipos = () => {
  const q = (S.filtro.eqq || '').toLowerCase();
  const porComp = S.C.map(c => ({c, eq: [...new Set(S.P.filter(p => p.c === c.c && p.t === Math.max(...c.temporadas)).flatMap(p => [p.l, p.v]))].filter(t => !q || nom(t).toLowerCase().includes(q)).sort((a, b) => nom(a).localeCompare(nom(b)))}));
  return `<h1>Equipos</h1><label class="sub" style="display:block;max-width:360px">Buscar<input type="search" data-f="eqq" value="${esc(S.filtro.eqq || '')}" placeholder="Nombre del equipo"></label>
  ${porComp.filter(x => x.eq.length).map(x => `<h2>${flag(x.c.pais)} ${esc(x.c.n)}</h2><div class="grid">${x.eq.map(t => `<a class="card" style="display:flex;gap:8px;align-items:center;text-decoration:none;color:inherit" href="#equipo-${t}">${crest(t)}<b>${nom(t)}</b></a>`).join('')}</div>`).join('')}`;
};
V.equipo = (tid) => `<a href="#equipos">← Equipos</a><div class="card" style="margin-top:10px" id="fichaEq">${fichaEquipo(+tid, null, UI.per, UI.amb)}</div>
  <h2>Últimos partidos</h2><div class="lista">${estadisticas(+tid).ult.map(p => tarjeta(p)).join('')}</div>`;
V.analizador = () => {
  const eqs = Object.keys(S.E).map(Number).filter(t => S.P.some(p => p.l === t || p.v === t)).sort((a, b) => nom(a).localeCompare(nom(b)));
  const a = S.cfg.anA || eqs[0], b = S.cfg.anB || eqs[1], opt = sel => eqs.map(t => `<option value="${t}" ${t === sel ? 'selected' : ''}>${nom(t)}</option>`).join('');
  return `<h1>Analizador estadístico</h1><p class="sub">Compará dos equipos lado a lado con el mismo período y condición.</p>
  <div class="filtros"><label>Equipo A<select data-an="anA">${opt(a)}</select></label><label>Equipo B<select data-an="anB">${opt(b)}</select></label></div>
  <div class="vs"><div class="card">${fichaEquipo(a, null, UI.per, UI.amb)}</div><div class="card">${fichaEquipo(b, null, UI.per, UI.amb)}</div></div>`;
};

/* ---------- competiciones ---------- */
const CONTINENTE = {'gb-eng': 'Europa', es: 'Europa', it: 'Europa', de: 'Europa', fr: 'Europa', nl: 'Europa', pt: 'Europa', eu: 'Europa', br: 'Sudamérica', ar: 'Sudamérica', us: 'Norteamérica', mx: 'Norteamérica'};
function compsPorContinente() { const G = {};
  for (const c of S.C) { const k = CONTINENTE[c.pais] || 'Otros'; ((G[k] ||= {})[c.tipo === 'liga' ? pais(c.pais) : 'Torneos internacionales de clubes'] ||= []).push(c); }
  return ['Europa', 'Sudamérica', 'Norteamérica', 'Otros'].filter(k => G[k]).map(k => `<h2>${k} <small class="sub">(${Object.values(G[k]).flat().length})</small></h2>${Object.entries(G[k]).sort(([a], [b]) => (a.startsWith('Torneos') ? 1 : 0) - (b.startsWith('Torneos') ? 1 : 0) || a.localeCompare(b, 'es')).map(([p, L]) => `<h3 style="margin:12px 0 6px;display:flex;gap:6px;align-items:center">${L[0].tipo === 'liga' ? flag(L[0].pais) : ''}${esc(p)}</h3><div class="grid">${L.map(compCard).join('')}</div>`).join('')}`).join('')
   + '<p class="nota">Organizadas por continente y país. Las ligas disponibles dependen del plan gratuito de football-data.org; otras (Argentina, MLS, Liga MX) requieren un proveedor pago.</p>'; }
V.competiciones = () => `<h1>Competiciones</h1>${compsPorContinente()}
  <h2>Países</h2><p class="sub">Base de ${S.F ? S.F.paises.length : 0} países y territorios con su bandera (flag-icons, licencia MIT). Federación y emblema federativo: pendientes de una fuente con licencia.</p>
  <label class="sub" style="display:block;max-width:360px">Buscar país<input type="search" data-f="paisq" value="${esc(S.filtro.paisq || '')}"></label>
  <div class="flags">${S.F ? S.F.paises.filter(p => !S.filtro.paisq || pais(p.c).toLowerCase().includes(S.filtro.paisq.toLowerCase())).map(p => `<div>${flag(p.c)}<span>${esc(pais(p.c))}<br><small class="sub">${esc(p.c.toUpperCase())}${p.iso ? '' : ' · no ISO'}</small></span></div>`).join('') : ''}</div>`;
function statsComp(ps) {
  const F = ps.filter(fin), n = F.length; if (!n) return '<h2 id="sec-estadisticas">Estadísticas de la temporada</h2><div class="vacio">Todavía no hay partidos jugados.</div>';
  const pc = f => nf(100 * F.filter(f).length / n, 0) + '%', g = F.reduce((a, p) => a + p.gl + p.gv, 0);
  return `<h2 id="sec-estadisticas">Estadísticas de la temporada</h2><div class="akg"><div class="ak"><span>Goles por partido</span><b>${nf(g / n, 2)}</b><small>${n} partidos</small></div><div class="ak"><span>Gana local / empate / visita</span><b>${pc(p => p.gl > p.gv)} · ${pc(p => p.gl === p.gv)} · ${pc(p => p.gl < p.gv)}</b><small>resultado final</small></div><div class="ak"><span>Más de 2,5 goles</span><b>${pc(p => p.gl + p.gv > 2)}</b><small>de los partidos</small></div><div class="ak"><span>Ambos marcan</span><b>${pc(p => p.gl > 0 && p.gv > 0)}</b><small>de los partidos</small></div></div>`;
}
function iaComp(ps) {
  const P = ps.filter(p => !fin(p) && p.f >= HOY && p.m).map(p => { const s = [['1', p.m.p1, nom(p.l)], ['X', p.m.px, 'Empate'], ['2', p.m.p2, nom(p.v)]].sort((a, b) => b[1] - a[1])[0]; return [p, s]; }).sort((a, b) => b[1][1] - a[1][1]).slice(0, 3);
  return `<h2 id="sec-ia">Análisis del modelo</h2><p class="sub">Los próximos partidos donde el modelo AnalyticData ve un favorito más claro. Es estadística, no una recomendación de apuesta; la calibración del modelo se muestra en cada partido.</p>${P.length ? `<div class="hl">${P.map(([p, s]) => filaPartido(p, 'ampliada') + `<p class="nota" style="margin:2px 0 10px">Favorito según el modelo: <b>${s[2]}</b> (${nf(100 * s[1], 0)}%).</p>`).join('')}</div>` : '<div class="vacio">Sin partidos próximos con modelo.</div>'}`;
}
/* ---------- laboratorio de modelos (orden integral 20 y 22) ----------
   Compara, con los mismos partidos de validación, el Poisson actual contra un Elo calibrado y dos referencias.
   Entrenamiento: partidos antes del corte. Validación: partidos desde el corte. Nada usa información posterior al partido. */
const LAB_CORTE = '2025-07-01', LAB_K = 20, LAB_BIN = 50, PO = p => p.m.pois || [p.m.p1, p.m.px, p.m.p2];
function labCalc() {
  if (S._lab) return S._lab;
  const F = S.P.filter(fin).sort((a, b) => a.f.localeCompare(b.f)), R = {}, N = {}, pre = new Map();
  for (const p of F) { const rl = R[p.l] ?? 1500, rv = R[p.v] ?? 1500; pre.set(p.id, {d: rl - rv, nl: N[p.l] || 0, nv: N[p.v] || 0});
    const e = 1 / (1 + 10 ** (-(rl - rv) / 400)), s = p.gl > p.gv ? 1 : p.gl === p.gv ? .5 : 0, g = Math.abs(p.gl - p.gv), m = g <= 1 ? 1 : g === 2 ? 1.5 : (11 + g) / 8;
    R[p.l] = rl + LAB_K * m * (s - e); R[p.v] = rv - LAB_K * m * (s - e); N[p.l] = (N[p.l] || 0) + 1; N[p.v] = (N[p.v] || 0) + 1; }
  for (const p of S.P) if (!fin(p) && !pre.has(p.id)) pre.set(p.id, {d: (R[p.l] ?? 1500) - (R[p.v] ?? 1500), nl: N[p.l] || 0, nv: N[p.v] || 0});
  const res = p => p.gl > p.gv ? 0 : p.gl === p.gv ? 1 : 2, bin = d => Math.max(-8, Math.min(8, Math.round(d / LAB_BIN)));
  const tr = F.filter(p => p.f < LAB_CORTE && pre.get(p.id).nl >= 10 && pre.get(p.id).nv >= 10), T = {}, B = {};
  for (const p of tr) { const k = bin(pre.get(p.id).d), r = res(p); (T[k] ||= [1, 1, 1])[r]++; (B[p.c] ||= [1, 1, 1])[r]++; }
  const norm = a => { const s = a[0] + a[1] + a[2]; return a.map(x => x / s); }, tot = norm(tr.reduce((a, p) => (a[res(p)]++, a), [1, 1, 1]));
  const va = F.filter(p => p.f >= LAB_CORTE && p.m && pre.get(p.id).nl >= 10 && pre.get(p.id).nv >= 10);
  /* Dixon-Coles: mismos goles esperados del Poisson, con corrección rho de los marcadores 0-0, 1-0, 0-1 y 1-1; rho se ajusta por máxima verosimilitud en entrenamiento */
  const fac = [1]; for (let i = 1; i <= 10; i++) fac[i] = fac[i - 1] * i;
  const pois = (l, k) => Math.exp(-l) * l ** k / fac[k], tau = (x, y, a, b, r) => x === 0 && y === 0 ? 1 - a * b * r : x === 0 && y === 1 ? 1 + a * r : x === 1 && y === 0 ? 1 + b * r : x === 1 && y === 1 ? 1 - r : 1;
  const dc = (a, b, r) => { const q = [0, 0, 0]; for (let x = 0; x <= 10; x++) for (let y = 0; y <= 10; y++) { const v = pois(a, x) * pois(b, y) * tau(x, y, a, b, r); q[x > y ? 0 : x === y ? 1 : 2] += v; } return norm(q); };
  const trm = F.filter(p => p.f < LAB_CORTE && p.m && p.m.lh != null), llr = r => trm.reduce((s, p) => { const a = p.m.lh, b = p.m.la, x = Math.min(p.gl, 10), y = Math.min(p.gv, 10); return s + Math.log(Math.max(1e-9, pois(a, x) * pois(b, y) * tau(x, y, a, b, r))); }, 0);
  let rho = 0, mejor = -Infinity; for (let r = -0.2; r <= 0.2001; r += 0.01) { const v = llr(r); if (v > mejor) { mejor = v; rho = +r.toFixed(2); } }
  /* combinación: promedio ponderado de Poisson y Elo; el peso se elige con el Brier de entrenamiento */
  const eloP = p => norm(T[bin(pre.get(p.id).d)] || [1, 1, 1]), trc = trm.filter(p => pre.get(p.id).nl >= 10 && pre.get(p.id).nv >= 10);
  const brierL = (L, f) => L.reduce((s, p) => { const q = f(p), r = res(p); return s + q.reduce((t, x, i) => t + (x - (i === r ? 1 : 0)) ** 2, 0); }, 0) / (L.length || 1);
  const mix = w => p => [0, 1, 2].map(i => w * PO(p)[i] + (1 - w) * eloP(p)[i]);
  let wB = 1, bB = Infinity; for (const w of [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1]) { const v = brierL(trc, mix(w)); if (v < bB) { bB = v; wB = w; } }
  const MOD = [['poisson', 'Poisson (modelo anterior)', p => PO(p)], ['dc', 'Dixon-Coles', p => p.m.lh != null ? dc(p.m.lh, p.m.la, rho) : PO(p)], ...(F.some(p => p.m && p.m.e) ? [['v2', 'Modelo v2: Dixon-Coles + Elo + momento, calibrado · modelo actual', p => p.m.e || mix(wB)(p)]] : []), ['mix', `Combinado (${Math.round(100 * wB)}% Poisson + ${Math.round(100 - 100 * wB)}% Elo)${F.some(p => p.m && p.m.e) ? ' · modelo anterior' : ' · modelo actual'}`, mix(wB)], ['elo', 'Elo calibrado', p => norm(T[bin(pre.get(p.id).d)] || [1, 1, 1])],
    ['base', 'Frecuencia de la liga', p => B[p.c] ? norm(B[p.c]) : tot], ['azar', 'Azar (1/3 cada uno)', () => [1 / 3, 1 / 3, 1 / 3]]];
  const evalua = (L, f) => { let br = 0, ll = 0, ac = 0; for (const p of L) { const q = f(p), r = res(p); br += q.reduce((s, x, i) => s + (x - (i === r ? 1 : 0)) ** 2, 0); ll -= Math.log(Math.max(1e-6, q[r])); ac += q.indexOf(Math.max(...q)) === r ? 1 : 0; } const n = L.length || 1; return {n: L.length, brier: br / n, ll: ll / n, ac: ac / n}; };
  const tabla = MOD.map(([k, t, f]) => ({k, ...evalua(va, f), t}));
  const liga = S.C.map(c => { const L = va.filter(p => p.c === c.c); return {c: c.c, n: L.length, r: Object.fromEntries(MOD.map(([k, , f]) => [k, evalua(L, f)]))}; }).filter(x => x.n >= 30);
  const tramos = Object.keys(T).map(Number).sort((a, b) => a - b).map(k => ({k, n: T[k][0] + T[k][1] + T[k][2] - 3, p: norm(T[k])}));
  return S._lab = {tabla, liga, tramos, rho, wB, pre, eloP, R, eloD: d => norm(T[bin(d)] || [1, 1, 1]), mixW: mix(wB), ntrm: trm.length, ntrc: trc.length, ntr: tr.length, nva: va.length, desde: va[0]?.f, hasta: va.at(-1)?.f};
}
V.modelos = () => { const L = labCalc(), best = [...L.tabla].sort((a, b) => a.brier - b.brier)[0], P = L.tabla.find(x => x.k === 'poisson'), E = L.tabla.find(x => x.k === 'elo');
  const d = (a, b) => Math.abs(a - b) < .001 ? `<b class="neu">casi igual (${a < b ? '' : '+'}${nf(a - b, 4)})</b>` : `<b class="${a < b ? 'pos' : 'neg'}">${a < b ? 'mejor' : 'peor'} (${a < b ? '' : '+'}${nf(a - b, 4)})</b>`;
  return `<nav class="migas"><a href="#estadisticas">Estadísticas</a><span>›</span><span>Laboratorio de modelos</span></nav><h1>Laboratorio de modelos</h1>
  <p class="sub">Comparación de modelos de probabilidad 1X2 con los mismos ${L.nva.toLocaleString(LOC())} partidos de validación (${fecha(L.desde)} a ${fecha(L.hasta)}). Los parámetros se ajustan solo con los ${L.ntr.toLocaleString(LOC())} partidos de entrenamiento, anteriores al ${fecha(LAB_CORTE + 'T12:00:00Z')}. Es una medición estadística, no una recomendación.</p>
  <div class="akg"><div class="ak"><span>Mejor Brier en validación</span><b>${esc(best.t.split(' (')[0])}</b><small>Brier ${nf(best.brier, 4)}</small></div><div class="ak"><span>Elo contra Poisson (Brier)</span><b>${nf(E.brier - P.brier, 4)}</b><small>${E.brier < P.brier ? 'Elo es mejor' : 'Poisson es mejor'} (más bajo es mejor)</small></div><div class="ak"><span>Elo contra Poisson (log loss)</span><b>${nf(E.ll - P.ll, 4)}</b><small>${E.ll < P.ll ? 'Elo es mejor' : 'Poisson es mejor'}</small></div><div class="ak"><span>Partidos de validación</span><b>${L.nva.toLocaleString(LOC())}</b><small>ambos equipos con 10 o más partidos previos</small></div></div>
  <section class="pan" style="margin-top:12px"><h2 style="margin-top:0">Resultado global</h2><div class="scroll"><table class="t"><thead><tr><th style="text-align:left">Modelo</th><th>Brier</th><th>Log loss</th><th>Acierta el más probable</th><th>Contra Poisson</th></tr></thead><tbody>
  ${L.tabla.map(x => `<tr><td style="text-align:left"><b>${esc(x.t)}</b></td><td>${nf(x.brier, 4)}</td><td>${nf(x.ll, 4)}</td><td>${nf(100 * x.ac, 1)}%</td><td>${x.k === 'poisson' ? '—' : d(x.brier, P.brier)}</td></tr>`).join('')}</tbody></table></div>
  <p class="nota">Brier: error cuadrático de las tres probabilidades (0 es perfecto, 0,667 es el azar). Log loss: castiga más las probabilidades altas que fallan (1,099 es el azar). En los dos, más bajo es mejor. Diferencias de pocas milésimas pueden deberse a la muestra y no prueban que un modelo sea mejor.</p></section>
  <section class="pan" style="margin-top:12px"><h2 style="margin-top:0">Por liga (Brier)</h2><div class="scroll"><table class="t stack"><thead><tr><th style="text-align:left">Liga</th><th>Partidos</th>${L.tabla.map(x => `<th>${esc(x.t.split(' (')[0])}</th>`).join('')}</tr></thead><tbody>
  ${L.liga.map(r => { const m = Math.min(...Object.values(r.r).map(v => v.brier)); return `<tr><td style="text-align:left">${compIco(comp(r.c))} ${esc(comp(r.c).n)}</td><td>${r.n}</td>${L.tabla.map(x => `<td>${r.r[x.k].brier === m ? '<b>' + nf(r.r[x.k].brier, 3) + '</b>' : nf(r.r[x.k].brier, 3)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div><p class="nota">En negrita, el mejor de cada liga. Solo ligas con 30 o más partidos de validación.</p></section>
  <section class="pan" style="margin-top:12px"><h2 style="margin-top:0">Cómo se calcula el Elo</h2><p class="sub">Todos los equipos empiezan en 1500 y se actualizan después de cada partido jugado (K = ${LAB_K}, con un factor mayor cuando la diferencia de goles es de 2 o más). Para pasar del Elo a tres probabilidades, se agrupan los partidos de entrenamiento por diferencia de Elo (local menos visitante, tramos de ${LAB_BIN} puntos) y se cuenta cuántas veces ganó el local, empataron o ganó la visita. La ventaja de local queda dentro de esas frecuencias. Limitación: la base empieza en 2024, así que el Elo arranca sin historia previa y puede quedar en desventaja frente a un Elo con décadas de partidos.</p>
  <div class="scroll"><table class="t"><thead><tr><th>Diferencia de Elo</th><th>Partidos de entrenamiento</th><th>Local</th><th>Empate</th><th>Visita</th></tr></thead><tbody>${L.tramos.map(t => `<tr><td>${t.k === -8 ? '≤ ' + (-8 * LAB_BIN) : t.k === 8 ? '≥ ' + 8 * LAB_BIN : (t.k * LAB_BIN - LAB_BIN / 2) + ' a ' + (t.k * LAB_BIN + LAB_BIN / 2)}</td><td>${t.n}</td><td>${nf(100 * t.p[0], 0)}%</td><td>${nf(100 * t.p[1], 0)}%</td><td>${nf(100 * t.p[2], 0)}%</td></tr>`).join('')}</tbody></table></div></section>
  <section class="pan" style="margin-top:12px"><h2 style="margin-top:0">Dixon-Coles y combinado</h2><p class="sub"><b>Dixon-Coles</b> usa los mismos goles esperados del Poisson y corrige la probabilidad de los marcadores bajos (0-0, 1-0, 0-1 y 1-1) con un parámetro rho. Rho ajustado con ${L.ntrm.toLocaleString(LOC())} partidos de entrenamiento: <b>${nf(L.rho, 2)}</b>${Math.abs(L.rho) >= .2 ? ' (en el borde del rango probado)' : ''}. <b>Combinado</b> promedia Poisson y Elo; el peso (${Math.round(100 * L.wB)}% Poisson) se eligió con el Brier de ${L.ntrc.toLocaleString(LOC())} partidos de entrenamiento, sin mirar la validación.</p></section>
  ${(v => v && v.n ? `<section class="pan" style="margin-top:12px"><h2 style="margin-top:0">${Lg('Champions League: Elo entre ligas', 'Champions League: cross-league Elo')} <span class="tag">${Lg('experimental', 'experimental')}</span></h2><p class="sub">${Lg(`El Poisson se calcula dentro de cada liga y no sirve para la Champions, que cruza equipos de ligas de distinto nivel. El Elo de arriba es uno solo para todos los equipos y los partidos de Champions conectan las ligas, así que se usa la misma tabla de tramos. Validación con los ${v.n} partidos de Champions jugados desde el corte (ambos equipos con 10 o más partidos en el Elo); entrenamiento: ${v.ntr} partidos de Champions anteriores. ${v.prox ? `Hoy cubre ${v.prox} partidos próximos.` : 'Los datos actuales no traen partidos de Champions por jugar: cuando la fuente los publique, se calculan con este mismo modelo.'}`, `The Poisson model is fitted within each league and does not work for the Champions League, which crosses leagues of different levels. The Elo above is a single pool for every team and Champions League matches link the leagues, so the same Elo bands are used. Validation on the ${v.n} Champions League matches played since the cut-off (both teams with 10+ Elo matches); training: ${v.ntr} earlier Champions League matches. ${v.prox ? `It currently covers ${v.prox} upcoming matches.` : 'The current data has no upcoming Champions League matches; when the source publishes them, they will use this same model.'}`)}</p>
  <div class="scroll"><table class="t"><thead><tr><th style="text-align:left">${Lg('Modelo', 'Model')}</th><th>Brier</th><th>Log loss</th><th>${Lg('Acierta', 'Top pick')}</th></tr></thead><tbody>${[[Lg('Elo entre ligas', 'Cross-league Elo'), v.elo], [Lg('Frecuencia histórica', 'Historical frequency'), v.base], [Lg('Azar (1/3)', 'Chance (1/3)'), v.azar]].map(([t, r], i) => `<tr><td style="text-align:left">${i ? esc(t) : '<b>' + esc(t) + '</b>'}</td><td>${nf(r.brier, 4)}</td><td>${nf(r.ll, 4)}</td><td>${nf(100 * r.ac, 1)}%</td></tr>`).join('')}</tbody></table></div>
  <p class="nota">${Lg(`Goles esperados en la Champions: promedio de goles de la Champions en entrenamiento (${nf(v.tot, 2)} por partido) repartido entre los dos equipos según el Elo. Es una estimación simple; ambos marcan y más/menos goles de la Champions salen de ahí. Con ${v.n} partidos la diferencia puede deberse en parte a la muestra. No incluye el Poisson combinado ni se mezcla con la validación de las ligas.`, `Champions League expected goals: the competition's training average (${nf(v.tot, 2)} per match) split between both teams by Elo. It is a simple estimate; both-teams-to-score and over/under come from it. With ${v.n} matches, part of the difference may be sample noise. It is not part of the league validation.`)}</p></section>` : '')(S._clVal)}
  <p class="nota">Monte Carlo no se evalúa aparte porque, con los mismos goles esperados, reproduce las probabilidades del Poisson. Datos: resultados de football-data.org.</p>`; };
/* ---------- modelo principal: combinado Poisson + Elo (decisión de FAVIO, 2026-12-02) ----------
   Se aplica a los partidos desde el corte de validación (01/07/2025) y a los próximos, cuando ambos equipos tienen 10 o más partidos en el Elo.
   Antes del corte, y si falta historia, queda el Poisson: así ninguna probabilidad usa partidos posteriores ni datos con los que se calibró.
   El Poisson original queda guardado en p.m.pois; los goles esperados (lh, la) y los mercados de goles siguen siendo del Poisson. */
function aplicarCombinado() { try { const L = labCalc();
  for (const p of S.P) { if (!p.m || p.m.pois || p.f < LAB_CORTE) continue; const e = L.pre.get(p.id); if (!e || e.nl < 10 || e.nv < 10) continue;
    const q = p.m.e || L.mixW(p); p.m.pois = [p.m.p1, p.m.px, p.m.p2]; [p.m.p1, p.m.px, p.m.p2] = q.map(v => +v.toFixed(4)); p.m.mod = p.m.e ? 'v2' : 'comb'; }
  } catch (e) { console.error('modelo combinado', e); } }
/* ---------- Champions League: Elo entre ligas (backlog "Modelo para Champions League", 2026-12-03) ----------
   El Poisson por liga no sirve para la Champions porque mezcla equipos de ligas de distinto nivel. Se usa el Elo del laboratorio,
   que es uno solo para todos los equipos: los partidos de Champions conectan las ligas entre sí. Las tres probabilidades salen de la
   misma tabla de tramos de Elo calibrada con partidos de entrenamiento (antes del 01/07/2025). Solo partidos desde el corte y próximos,
   con ambos equipos con 10 o más partidos en el Elo. Goles esperados: promedio de goles de la Champions en entrenamiento, repartido
   entre los dos equipos según el Elo (estimación simple, rotulada). Validación propia en S._clVal contra la frecuencia de la Champions. */
function aplicarCL() { try { const L = labCalc(), res = q => q.gl > q.gv ? 0 : q.gl === q.gv ? 1 : 2;
  const tr = S.P.filter(q => q.c === 'CL' && fin(q) && q.f < LAB_CORTE); if (tr.length < 50) return;
  const tot = tr.reduce((s, q) => s + q.gl + q.gv, 0) / tr.length, fr = tr.reduce((a, q) => (a[res(q)]++, a), [1, 1, 1]), sf = fr[0] + fr[1] + fr[2], base = fr.map(x => x / sf);
  const poi = (k, l) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return Math.exp(-l) * l ** k / f; };
  const dif = a => { let w = 0, v = 0; for (let x = 0; x <= 10; x++) for (let y = 0; y <= 10; y++) { const q = poi(x, a) * poi(y, tot - a); if (x > y) w += q; else if (x < y) v += q; } return w - v; };
  const tabla = []; for (let a = .05; a <= tot - .05 + 1e-9; a += .05) tabla.push([+a.toFixed(2), dif(a)]);
  for (const p of S.P) { if (p.c !== 'CL' || p.m || p.f < LAB_CORTE) continue; const e = L.pre.get(p.id); if (!e || e.nl < 10 || e.nv < 10) continue;
    const q = L.eloP(p), d = q[0] - q[2], lh = tabla.reduce((b, t) => Math.abs(t[1] - d) < Math.abs(b[1] - d) ? t : b)[0];
    p.m = {p1: +q[0].toFixed(4), px: +q[1].toFixed(4), p2: +q[2].toFixed(4), lh, la: +(tot - lh).toFixed(2), nl: e.nl, nv: e.nv, mod: 'eloCL'}; }
  const va = S.P.filter(q => q.c === 'CL' && fin(q) && q.m && q.m.mod === 'eloCL'), ev = f => { let br = 0, ll = 0, ac = 0; for (const q of va) { const P = f(q), r = res(q); br += P.reduce((s, x, i) => s + (x - (i === r ? 1 : 0)) ** 2, 0); ll -= Math.log(Math.max(1e-6, P[r])); ac += P.indexOf(Math.max(...P)) === r ? 1 : 0; } const n = va.length || 1; return {brier: br / n, ll: ll / n, ac: ac / n}; };
  S._clVal = {n: va.length, ntr: tr.length, tot, elo: ev(q => [q.m.p1, q.m.px, q.m.p2]), base: ev(() => base), azar: ev(() => [1 / 3, 1 / 3, 1 / 3]), prox: S.P.filter(q => q.c === 'CL' && !fin(q) && q.m && q.m.mod === 'eloCL').length};
  } catch (e) { console.error('modelo Champions', e); } }
const clNota = () => { const v = S._clVal; return v && v.n ? Lg(`Champions League: Elo entre ligas (experimental). Validado en ${v.n} partidos de Champions desde el 01/07/2025: Brier ${nf(v.elo.brier, 3)} contra ${nf(v.base.brier, 3)} de la frecuencia histórica de la Champions (más bajo es mejor). Goles esperados: promedio de goles de la Champions (${nf(v.tot, 2)} por partido) repartido según el Elo, es una estimación.`, `Champions League: cross-league Elo (experimental). Validated on ${v.n} Champions League matches since 1 July 2025: Brier ${nf(v.elo.brier, 3)} vs ${nf(v.base.brier, 3)} for the competition's historical frequency (lower is better). Expected goals: the competition's average (${nf(v.tot, 2)} per match) split by Elo, an estimate.`) : ''; };
/* ---------- buscador global (orden integral 24) y filtros guardados ---------- */
const normz = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const sinTag = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
function resumenFiltro(f) { const p = [];
  if (f.comp) p.push(comp(f.comp).n); p.push(f.estado === 'FINISHED' ? 'Finalizados' : f.estado === 'PROX' ? 'Próximos' : 'Todos');
  if (f.equipo) p.push('“' + f.equipo + '”'); if (f.desde || f.hasta) p.push((f.desde ? fecha(f.desde + 'T12:00:00Z') : '…') + ' a ' + (f.hasta ? fecha(f.hasta + 'T12:00:00Z') : '…'));
  if (f.res) p.push({1: 'gana local', X: 'empate', 2: 'gana visitante'}[f.res]); if (f.vent) p.push((VENT.find(v => v[0] === f.vent) || [, ''])[1]); return p.join(' · '); }
const CLAVES_F = ['comp', 'estado', 'equipo', 'desde', 'hasta', 'res', 'conCuota', 'cmin', 'cmax', 'vent'];
function filtrosGuardados(guardar = true) { const G = S.cfg.filtrosG || [];
  return `<div class="fila-btn" style="margin:6px 0"><span class="sub" style="margin:0">Mis filtros:</span>${G.length ? G.map((g, i) => `<span class="chip" style="display:inline-flex;gap:4px;align-items:center;padding-right:4px"><button class="lnk" data-fgapl="${i}" style="background:none;border:0;color:inherit;cursor:pointer;font:inherit;min-height:32px">${esc(g.n)}</button><button data-fgdel="${i}" aria-label="Borrar filtro ${esc(g.n)}" title="Borrar" style="background:none;border:0;color:var(--mute);cursor:pointer;min-width:28px;min-height:32px">×</button></span>`).join('') : '<span class="sub" style="margin:0">todavía ninguno (se guardan desde Filtros, en Partidos)</span>'}
   ${guardar ? '<button class="btn" data-fgsave="1" style="min-height:36px">Guardar los filtros actuales</button>' : ''}</div>`; }
function buscarRes(q) {
  const t = normz(q).trim(); if (t.length < 2) return '<p class="sub">Escribí al menos 2 letras. Podés buscar una liga, un país, un equipo, una selección, un partido (“Arsenal Chelsea”), una fecha (2025-05-18 o 18/05/2025) o una temporada (2025).</p>';
  const tok = t.split(/\s+/).filter(Boolean), ok = s => { const n = normz(s); return tok.every(k => n.includes(k)); }, out = [];
  const fx = t.match(/^(\d{4})-(\d{2})-(\d{2})$/) || (m => m && [m[0], m[3], m[2].padStart(2, '0'), m[1].padStart(2, '0')])(t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)), dia = fx ? `${fx[1]}-${fx[2]}-${fx[3]}` : null, anio = /^(19|20)\d{2}$/.test(t) ? +t : null;
  const sec = (tit, n, html) => n ? `<section class="pan" style="margin-top:10px"><h2 style="margin-top:0">${tit} <small class="sub">(${n})</small></h2>${html}</section>` : '';
  /* ligas y países */
  const C = S.C.filter(c => ok(c.n + ' ' + c.c + ' ' + pais(c.pais)));
  out.push(sec('Competiciones', C.length, `<div class="grid">${C.map(compCard).join('')}</div>`));
  const PA = S.F ? S.F.paises.filter(p => ok(pais(p.c))).slice(0, 12) : [];
  out.push(sec('Países', PA.length, `<div class="drows">${PA.map(p => { const ls = S.C.filter(c => c.pais === p.c); return `<div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${flag(p.c)} <b>${esc(pais(p.c))}</b> <span class="sub" style="margin:0">${ls.length ? ls.map(c => `<a href="#competicion-${c.c}">${esc(c.n)}</a>`).join(' · ') : 'sin liga en la base gratuita'}</span></div>`; }).join('')}</div>`));
  /* equipos de club que aparecen en partidos */
  const usados = S._eqUsados ||= new Set(S.P.flatMap(p => [p.l, p.v])), EQ = [...usados].filter(id => S.E[id] && ok((S.E[id].n || '') + ' ' + (S.E[id].s || ''))).slice(0, 16);
  out.push(sec('Equipos', EQ.length, `<div class="grid">${EQ.map(id => { const ult = S.P.filter(p => (p.l === id || p.v === id)).at(-1); return `<a class="card" href="#equipo-${id}" style="display:flex;gap:10px;align-items:center;text-decoration:none;color:inherit">${crest(id)}<span><b>${nom(id)}</b><br><small class="sub">${ult ? esc(comp(ult.c).n) : ''}</small></span></a>`; }).join('')}</div>`));
  /* selecciones */
  if (!S.SEL) cargarSel();
  const SE = S.SEL ? Object.keys(S.SEL.equipos).filter(n => ok(n + ' ' + sinTag(selNom(n)))).slice(0, 16) : [];
  out.push(S.SEL ? sec('Selecciones', SE.length, `<div class="grid">${SE.map(n => `<a class="card" href="${selLink(n)}" style="display:flex;gap:10px;align-items:center;text-decoration:none;color:inherit">${S.SEL.equipos[n].iso ? flag(S.SEL.equipos[n].iso) : ''}<b>${selNom(n)}</b><small class="sub" style="margin-left:auto">${esc(S.SEL.equipos[n].conf || '')}</small></a>`).join('')}</div>`) : '<p class="nota">Cargando selecciones…</p>');
  /* partidos */
  let PP = [];
  if (dia) PP = S.P.filter(p => p.f.slice(0, 10) === dia);
  else if (!anio && t.length >= 3) PP = S.P.filter(p => ok(sinTag(nom(p.l)) + ' ' + sinTag(nom(p.v)) + ' ' + (S.E[p.l]?.n || '') + ' ' + (S.E[p.v]?.n || '') + ' ' + comp(p.c).n));
  if (!dia && PP.length > 300) PP = []; /* búsqueda demasiado amplia: se muestran equipos */
  const prox = PP.filter(p => !fin(p) && p.f >= HOY).sort((a, b) => a.f.localeCompare(b.f)).slice(0, 6), pas = PP.filter(fin).sort((a, b) => b.f.localeCompare(a.f)).slice(0, 14);
  out.push(sec(dia ? 'Partidos del ' + fecha(dia + 'T12:00:00Z') : 'Partidos', PP.length, `${prox.length ? '<h3>Próximos</h3><div class="hl">' + prox.map(p => filaPartido(p, S.cfg.vista || 'horizontal')).join('') + '</div>' : ''}${pas.length ? '<h3 style="margin-top:10px">Jugados (más recientes primero)</h3><div class="hl">' + pas.map(p => filaPartido(p, S.cfg.vista || 'horizontal')).join('') + '</div>' : ''}
   ${PP.length > prox.length + pas.length ? `<p class="nota">Se muestran ${prox.length + pas.length} de ${PP.length}.</p>` : ''}${dia ? `<button class="btn" data-irpart="${dia}|${dia}|">Ver los ${PP.length} en Partidos</button>` : ''}`));
  /* temporadas */
  if (anio) { const T = S.C.filter(c => c.temporadas.includes(anio));
    out.push(sec('Temporada ' + anio, T.length, `<div class="drows">${T.map(c => { const ps = S.P.filter(p => p.c === c.c && p.t === anio), f0 = ps[0]?.f.slice(0, 10), f1 = ps.at(-1)?.f.slice(0, 10); return `<div class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${compIco(c)} <b>${esc(c.n)} ${anio}${c.c === 'BSA' ? '' : '/' + String(anio + 1).slice(2)}</b><span class="sub" style="margin:0">${ps.length} partidos · ${fecha(f0 + 'T12:00:00Z')} a ${fecha(f1 + 'T12:00:00Z')}</span><button class="btn" data-irpart="${f0}|${f1}|${c.c}" style="margin-left:auto;min-height:36px">Ver en Partidos</button></div>`; }).join('')}</div>`)); }
  const r = out.join(''); return r.replace(/<p class="nota">Cargando selecciones…<\/p>/, '').trim() ? r : '<div class="vacio">Sin resultados. Probá con otra palabra o revisá la ortografía.</div>';
}
V.buscar = arg => { if (arg) S.ui.q = decodeURIComponent(arg); const q = S.ui.q || '';
  return `<h1>Buscar</h1><p class="sub">Un solo buscador para ligas, países, equipos, selecciones, partidos, fechas y temporadas de la base. No distingue mayúsculas ni tildes.</p>
  <label class="sub" style="display:block;max-width:560px">Qué buscás<input type="search" data-buscar="1" value="${esc(q)}" placeholder="Ej.: Boca, Premier, Argentina, 18/05/2025, 2025" autocomplete="off"></label>
  ${filtrosGuardados(false)}<div id="bus-res">${buscarRes(q)}</div>`; };
/* ---------- zonas de la tabla (orden integral 12) ----------
   Referencia del formato de cada liga. Champions League: formato oficial UEFA de la fase de liga desde 2024/25.
   Ligas: formato vigente en 2025/26; los cupos internacionales dependen además de las copas nacionales y del ranking UEFA o CONMEBOL. */
const ZK = {ucl: ['Champions League', '#00E5FF'], uclq: ['Champions League (fase previa)', '#0099FF'], uel: ['Europa League', '#F59E0B'], uecl: ['Conference League', '#A78BFA'], eur: ['Copas europeas (según copas y ranking UEFA)', '#F59E0B'],
  lib: ['Copa Libertadores', '#00E5FF'], libq: ['Copa Libertadores (fase previa)', '#0099FF'], sud: ['Copa Sudamericana', '#F59E0B'],
  asc: ['Ascenso directo', '#00E5FF'], ascp: ['Play-off de ascenso', '#0099FF'], prom: ['Promoción (play-off por la permanencia)', '#F97316'], desc: ['Descenso', '#EF4444'],
  o8: ['Octavos de final directo', '#00E5FF'], po: ['Play-off de eliminación', '#0099FF'], elim: ['Eliminado', '#EF4444']};
const ZONAS = {
  CL: {z: [[1, 8, 'o8'], [9, 24, 'po'], [25, 36, 'elim']], ref: 'Formato oficial de la fase de liga de la UEFA (desde 2024/25).', ok: true},
  PL: {z: [[1, 4, 'ucl'], [5, 5, 'uel'], [6, 6, 'uecl'], [18, 20, 'desc']]},
  PD: {z: [[1, 4, 'ucl'], [5, 5, 'uel'], [6, 6, 'uecl'], [18, 20, 'desc']]},
  SA: {z: [[1, 4, 'ucl'], [5, 5, 'uel'], [6, 6, 'uecl'], [18, 20, 'desc']]},
  BL1: {z: [[1, 4, 'ucl'], [5, 5, 'uel'], [6, 6, 'uecl'], [16, 16, 'prom'], [17, 18, 'desc']]},
  FL1: {z: [[1, 3, 'ucl'], [4, 4, 'uclq'], [5, 5, 'uel'], [6, 6, 'uecl'], [16, 16, 'prom'], [17, 18, 'desc']]},
  PPL: {z: [[1, 1, 'ucl'], [2, 2, 'uclq'], [3, 4, 'eur'], [16, 16, 'prom'], [17, 18, 'desc']]},
  DED: {z: [[1, 1, 'ucl'], [2, 2, 'uclq'], [3, 3, 'eur'], [16, 16, 'prom'], [17, 18, 'desc']]},
  ELC: {z: [[1, 2, 'asc'], [3, 6, 'ascp'], [22, 24, 'desc']]},
  BSA: {z: [[1, 4, 'lib'], [5, 6, 'libq'], [7, 12, 'sud'], [17, 20, 'desc']]}};
const zonaDe = (cod, pos) => { const Z = ZONAS[cod]; const z = Z && Z.z.find(([a, b]) => pos >= a && pos <= b); return z ? z[2] : null; };
function zonasLeyenda(cod) { const Z = ZONAS[cod]; if (!Z) return '<p class="nota">Sin zonas cargadas para esta competición.</p>';
  const ks = [...new Set(Z.z.map(z => z[2]))];
  return `<div class="nota" style="display:flex;flex-wrap:wrap;gap:4px 14px;margin:6px 0 2px">${ks.map(k => { const r = Z.z.filter(z => z[2] === k).map(([a, b]) => a === b ? a : a + '-' + b).join(', '); return `<span style="display:inline-flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:2px;background:${ZK[k][1]}"></i>${ZK[k][0]} (${r})</span>`; }).join('')}</div>
  <p class="nota" style="margin:2px 0 8px">${Z.ok ? Z.ref : 'Zonas de referencia según el formato de la liga en 2025/26, <b>sin verificar todavía con el reglamento oficial de esta temporada</b>. Los cupos internacionales pueden correrse según quién gane las copas nacionales y el ranking de la confederación.'}</p>`; }
/* ---------- evolución por equipo: posición y puntos acumulados después de cada jornada ---------- */
function evolucionEquipo(cod, ps) {
  const F = ps.filter(p => fin(p) && p.md != null), mds = [...new Set(F.map(p => p.md))].sort((a, b) => a - b); if (mds.length < 2) return '';
  const eqs = [...new Set(ps.flatMap(p => [p.l, p.v]))], n = eqs.length, hist = {}; eqs.forEach(id => hist[id] = []);
  const acc = {}; eqs.forEach(id => acc[id] = {pts: 0, dg: 0, gf: 0, pj: 0});
  for (const md of mds) { for (const p of F.filter(p => p.md === md)) for (const [id, gf, gc] of [[p.l, p.gl, p.gv], [p.v, p.gv, p.gl]]) { const a = acc[id]; a.pj++; a.gf += gf; a.dg += gf - gc; a.pts += gf > gc ? 3 : gf === gc ? 1 : 0; }
    const orden = [...eqs].sort((a, b) => acc[b].pts - acc[a].pts || acc[b].dg - acc[a].dg || acc[b].gf - acc[a].gf);
    orden.forEach((id, i) => hist[id].push({md, pos: i + 1, pts: acc[id].pts, pj: acc[id].pj})); }
  const lider = mds.map((_, i) => Math.max(...eqs.map(id => hist[id][i].pts))), med = mds.map((_, i) => eqs.reduce((s, id) => s + hist[id][i].pts, 0) / n);
  const orden0 = [...eqs].sort((a, b) => hist[a].at(-1).pos - hist[b].at(-1).pos), sel = eqs.includes(+S.ui['evoEq_' + cod]) ? +S.ui['evoEq_' + cod] : orden0[0], h = hist[sel];
  const W = 560, H = 200, pl = 34, pr = 12, pt = 12, pb = 26, X = i => pl + (W - pl - pr) * (mds.length === 1 ? .5 : i / (mds.length - 1)), paso = Math.ceil(mds.length / 10);
  const ejeX = mds.map((m, i) => i % paso === 0 || i === mds.length - 1 ? `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" font-size="13" fill="var(--mute)">${m}</text>` : '').join('');
  const Z = ZONAS[cod], Yp = v => pt + (H - pt - pb) * (v - 1) / Math.max(1, n - 1);
  const bandas = Z ? Z.z.map(([a, b, k]) => `<rect x="${pl}" width="${W - pl - pr}" y="${Yp(a - .5)}" height="${Yp(b + .5) - Yp(a - .5)}" fill="${ZK[k][1]}" fill-opacity=".09"/>`).join('') : '';
  const gPos = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Posición de ${nom(sel)} después de cada jornada" style="display:block;min-width:440px">${bandas}${[1, Math.ceil(n / 2), n].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Yp(v)}" y2="${Yp(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${Yp(v) + 4}" text-anchor="end" font-size="13" fill="var(--mute)">${v}</text>`).join('')}${ejeX}
   <polyline fill="none" stroke="var(--cy)" stroke-width="2.5" stroke-linejoin="round" points="${h.map((r, i) => `${X(i).toFixed(1)},${Yp(r.pos).toFixed(1)}`).join(' ')}"/>${h.map((r, i) => `<circle cx="${X(i)}" cy="${Yp(r.pos)}" r="3.5" fill="var(--cy)"><title>Jornada ${r.md}: puesto ${r.pos}, ${r.pts} pts</title></circle>`).join('')}</svg>`;
  const mxP = Math.max(3, ...lider), Yq = v => pt + (H - pt - pb) * (1 - v / mxP), line = (arr, c, dash = '') => `<polyline fill="none" stroke="${c}" stroke-width="2.2" ${dash ? `stroke-dasharray="${dash}"` : ''} points="${arr.map((v, i) => `${X(i).toFixed(1)},${Yq(v).toFixed(1)}`).join(' ')}"/>`;
  const gPts = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Puntos acumulados por jornada" style="display:block;min-width:440px">${[0, Math.round(mxP / 2), mxP].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Yq(v)}" y2="${Yq(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${Yq(v) + 4}" text-anchor="end" font-size="13" fill="var(--mute)">${v}</text>`).join('')}${ejeX}
   ${line(lider, 'var(--ink)', '2 4')}${line(med, 'var(--mute)', '6 4')}${line(h.map(r => r.pts), 'var(--cy)')}</svg>`;
  const u = h.at(-1), mejor = Math.min(...h.map(r => r.pos)), peor = Math.max(...h.map(r => r.pos)), zk = zonaDe(cod, u.pos);
  return `<h3 style="margin-top:16px" id="sec-evoequipo">Evolución por equipo</h3><p class="sub">Posición y puntos después de cada jornada, recalculados con los resultados jugados hasta esa jornada (desempate: puntos, diferencia de gol y goles a favor; los reglamentos oficiales pueden usar otros criterios).</p>
  <label class="sub" style="display:block;max-width:360px">Equipo<select data-dash="evoEq_${cod}">${orden0.map(id => `<option value="${id}" ${id === sel ? 'selected' : ''}>${hist[id].at(-1).pos}. ${nom(id)}</option>`).join('')}</select></label>
  <div class="akg" style="margin-top:10px"><div class="ak"><span>Puesto actual</span><b>${u.pos}°</b><small>${zk ? ZK[zk][0] : 'zona media'}</small></div><div class="ak"><span>Mejor y peor puesto</span><b>${mejor}° · ${peor}°</b><small>en ${h.length} jornadas</small></div><div class="ak"><span>Puntos</span><b>${u.pts}</b><small>${u.pj} partidos · líder ${lider.at(-1)}</small></div><div class="ak"><span>Distancia al líder</span><b>${lider.at(-1) - u.pts}</b><small>puntos</small></div></div>
  <div class="sg2" style="margin-top:10px"><section class="pan"><h3>Posición por jornada</h3><div class="scroll">${gPos}</div><p class="nota" style="margin:6px 0 0">Arriba es el primer puesto. Las franjas de color son las zonas de la tabla.</p></section>
  <section class="pan"><h3>Puntos acumulados</h3><div class="scroll">${gPts}</div><p class="nota" style="margin:6px 0 0"><span style="display:inline-block;width:14px;height:3px;background:var(--cy);vertical-align:middle"></span> equipo · <span style="display:inline-block;width:14px;border-top:2px dotted var(--ink);vertical-align:middle"></span> líder de cada jornada · <span style="display:inline-block;width:14px;border-top:2px dashed var(--mute);vertical-align:middle"></span> promedio de la liga</p></section></div>`;
}
/* ---------- partidos por jornada (orden integral 5) ---------- */
function jornadasComp(cod, ps) {
  const mds = [...new Set(ps.filter(p => p.md != null).map(p => p.md))].sort((a, b) => a - b); if (!mds.length) return '';
  const jug = mds.filter(m => ps.some(p => p.md === m && fin(p))), def = jug.length ? jug.at(-1) : mds[0], k = 'md_' + cod + '_' + (ps[0]?.t || ''), md = mds.includes(+S.ui[k]) ? +S.ui[k] : def, L = ps.filter(p => p.md === md).sort((a, b) => a.f.localeCompare(b.f));
  const F = L.filter(fin), g = F.reduce((s, p) => s + p.gl + p.gv, 0), i = mds.indexOf(md);
  return `<h2 id="sec-jornadas">Partidos por jornada</h2><div class="fila-btn" style="align-items:flex-end"><label class="sub" style="display:block;min-width:200px;margin:0">Jornada<select data-dash="${k}">${mds.map(m => `<option value="${m}" ${m === md ? 'selected' : ''}>Jornada ${m}${jug.includes(m) ? '' : ' (por jugarse)'}</option>`).join('')}</select></label>
   <button class="btn" data-mdir="${k}|${mds[i - 1] ?? ''}" ${i > 0 ? '' : 'disabled'} aria-label="Jornada anterior">← Anterior</button><button class="btn" data-mdir="${k}|${mds[i + 1] ?? ''}" ${i < mds.length - 1 ? '' : 'disabled'} aria-label="Jornada siguiente">Siguiente →</button></div>
   <p class="sub" style="margin:8px 0">${L.length} partidos · ${F.length} jugados${F.length ? ` · ${g} goles (${nf(g / F.length, 2)} por partido) · local ${F.filter(p => p.gl > p.gv).length}, empate ${F.filter(p => p.gl === p.gv).length}, visita ${F.filter(p => p.gl < p.gv).length}` : ''}</p>
   <div class="hl">${L.map(p => filaPartido(p, S.cfg.vista || 'horizontal')).join('')}</div>`;
}
/* ---------- evolución de la temporada (orden integral 11) ----------
   Solo resultados reales de football-data.org. Goles por jornada, promedio móvil de 3 jornadas y regularidad por equipo. */
function evolucionComp(ps, T) {
  const F = ps.filter(p => fin(p) && p.md != null), J = {};
  for (const p of F) { const j = J[p.md] ||= {md: p.md, n: 0, g: 0, l: 0, e: 0, v: 0}; j.n++; j.g += p.gl + p.gv; p.gl > p.gv ? j.l++ : p.gl === p.gv ? j.e++ : j.v++; }
  const L = Object.values(J).sort((a, b) => a.md - b.md);
  if (L.length < 2) return '<h2 id="sec-evolucion">Evolución de la temporada</h2><div class="vacio">Hacen falta al menos dos jornadas jugadas.</div>';
  const prom = L.map(j => j.g / j.n), mov = prom.map((_, i) => { const w = L.slice(Math.max(0, i - 2), i + 1); return w.reduce((a, j) => a + j.g, 0) / w.reduce((a, j) => a + j.n, 0); });
  const tot = F.reduce((a, p) => a + p.gl + p.gv, 0) / F.length, mx = Math.max(4, ...prom) * 1.1;
  const W = 560, H = 220, pl = 34, pr = 10, pt = 12, pb = 28, bw = (W - pl - pr) / L.length, y = v => pt + (H - pt - pb) * (1 - v / mx), x = i => pl + bw * (i + .5);
  const ejes = [0, 1, 2, 3, 4].filter(v => v <= mx).map(v => `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" font-size="13" fill="var(--mute)">${v}</text>`).join('');
  const paso = Math.ceil(L.length / 10), barras = L.map((j, i) => `<rect x="${x(i) - bw * .34}" y="${y(prom[i])}" width="${bw * .68}" height="${y(0) - y(prom[i])}" rx="2" fill="var(--acc)" fill-opacity=".55"><title>Jornada ${j.md}: ${nf(prom[i], 2)} goles por partido (${j.n} partidos)</title></rect>${i % paso === 0 || i === L.length - 1 ? `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" font-size="13" fill="var(--mute)">${j.md}</text>` : ''}`).join('');
  const linea = `<polyline fill="none" stroke="var(--cy)" stroke-width="2.5" stroke-linejoin="round" points="${mov.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/>`;
  const media = `<line x1="${pl}" x2="${W - pr}" y1="${y(tot)}" y2="${y(tot)}" stroke="var(--ink)" stroke-opacity=".6" stroke-dasharray="4 4"/>`;
  const ult = L.slice(-3), u3 = ult.reduce((a, j) => a + j.g, 0) / ult.reduce((a, j) => a + j.n, 0);
  /* regularidad: puntos de cada partido del equipo en orden de fecha */
  const R = {}; for (const p of ps.filter(fin).sort((a, b) => a.f.localeCompare(b.f))) for (const [id, gf, gc] of [[p.l, p.gl, p.gv], [p.v, p.gv, p.gl]]) (R[id] ||= []).push({pts: gf > gc ? 3 : gf === gc ? 1 : 0, gf, gc});
  const de = a => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };
  const filas = T.map((t, i) => { const a = R[t.id] || [], n = a.length; if (n < 3) return ''; const ppg = a.reduce((s, r) => s + r.pts, 0) / n, u = a.slice(-5), u5 = u.reduce((s, r) => s + r.pts, 0) / u.length, d = u5 - ppg;
    return `<tr><td>${i + 1}</td><td style="text-align:left"><a href="#equipo-${t.id}" style="display:inline-flex;gap:6px;align-items:center;color:inherit">${crest(t.id)}${nom(t.id)}</a></td><td>${nf(ppg, 2)}</td><td>${nf(u5, 2)}</td><td class="${d > .3 ? 'pos' : d < -.3 ? 'neg' : 'neu'}">${d > 0 ? '+' : ''}${nf(d, 2)}</td><td class="opc">${u.map(r => `<span class="tag" style="min-width:18px;text-align:center;${r.pts === 3 ? 'border:1px solid var(--pos);color:var(--pos)' : r.pts === 0 ? 'border:1px solid var(--neg);color:var(--neg)' : ''}">${r.pts === 3 ? 'G' : r.pts ? 'E' : 'P'}</span>`).join(' ')}</td><td>${nf(de(a.map(r => r.pts)), 2)}</td><td class="opc">${nf(de(a.map(r => r.gf)), 2)}</td></tr>`; }).join('');
  return `<h2 id="sec-evolucion">Evolución de la temporada</h2><p class="sub">Calculado con los ${F.length} partidos jugados que tienen jornada asignada. Datos reales de resultados, sin estimaciones.</p>
  <div class="akg"><div class="ak"><span>Goles por partido (temporada)</span><b>${nf(tot, 2)}</b><small>${L.length} jornadas</small></div><div class="ak"><span>Últimas 3 jornadas</span><b>${nf(u3, 2)}</b><small class="${u3 - tot > .2 ? 'pos' : u3 - tot < -.2 ? 'neg' : 'neu'}">${u3 >= tot ? '+' : ''}${nf(u3 - tot, 2)} contra la temporada</small></div><div class="ak"><span>Jornada con más goles</span><b>${(j => `J${j.md} · ${nf(j.g / j.n, 2)}`)(L.reduce((a, j) => j.g / j.n > a.g / a.n ? j : a))}</b><small>por partido</small></div><div class="ak"><span>Jornada con menos goles</span><b>${(j => `J${j.md} · ${nf(j.g / j.n, 2)}`)(L.reduce((a, j) => j.g / j.n < a.g / a.n ? j : a))}</b><small>por partido</small></div></div>
  <section class="pan" style="margin-top:10px"><h3>Goles por partido en cada jornada</h3>
  <div class="scroll"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Goles por partido en cada jornada, con promedio móvil de 3 jornadas" style="display:block;min-width:440px;max-height:280px">${ejes}${barras}${media}${linea}</svg></div>
  <p class="nota" style="margin:6px 0 0"><span style="display:inline-block;width:12px;height:10px;background:var(--acc);opacity:.55;border-radius:2px"></span> promedio de la jornada · <span style="display:inline-block;width:14px;height:3px;background:var(--cy);vertical-align:middle"></span> promedio móvil de 3 jornadas (ponderado por partidos) · <span style="display:inline-block;width:14px;border-top:2px dashed var(--ink);opacity:.6;vertical-align:middle"></span> media de la temporada. Eje horizontal: número de jornada.</p></section>
  <h3 style="margin-top:16px">Regularidad por equipo</h3><p class="sub">Puntos por partido de la temporada contra los últimos 5 partidos. El desvío mide cuánto varían los puntos (o los goles a favor) de un partido a otro: cuanto más bajo, más regular. Orden de la tabla de posiciones; mínimo 3 partidos.</p>
  <div class="scroll"><table class="t stack"><thead><tr><th>#</th><th style="text-align:left">Equipo</th><th>Pts/PJ</th><th>Pts/PJ últ. 5</th><th>Tendencia</th><th class="opc">Últimos 5 (→ más reciente)</th><th>Desvío pts</th><th class="opc">Desvío GF</th></tr></thead><tbody>${filas}</tbody></table></div>`;
}
/* ---------- exportar e importar los datos guardados en el navegador ---------- */
async function exportarDatos() {
  const datos = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('ad_')) { try { datos[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { datos[k] = localStorage.getItem(k); } } } } catch (e) {}
  guardar(); const json = JSON.stringify({formato: 'analyticdata-respaldo', version: 1, exportado: new Date().toISOString(), datos}, null, 1), nombre = 'analyticdata_respaldo_' + new Date().toISOString().slice(0, 10) + '.json', blob = new Blob([json], {type: 'application/json'}), m = $('#resp-msg');
  let dl = null; try { dl = window.claude?.use ? await window.claude.use('downloads') : null; } catch (e) {}
  if (dl) { try { await dl.save({filename: nombre, data: blob}); if (m) m.textContent = `Guardado: ${Object.keys(datos).length} grupos de datos.`; } catch (err) { if (m) m.textContent = err?.code === 'declined' ? 'No se guardó.' : 'No se pudo guardar el archivo.'; } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); if (m) m.textContent = 'Descarga iniciada.';
}
function importarDatos(file) {
  const m = $('#resp-msg'); if (!file) return; const r = new FileReader();
  r.onload = () => { let o; try { o = JSON.parse(r.result); } catch (e) { m.textContent = 'El archivo no es un respaldo válido (no es JSON).'; return; }
    if (!o || o.formato !== 'analyticdata-respaldo' || typeof o.datos !== 'object') { m.textContent = 'El archivo no es un respaldo de AnalyticData.'; return; }
    const ks = Object.keys(o.datos).filter(k => k.startsWith('ad_')); if (!ks.length) { m.textContent = 'El respaldo está vacío.'; return; }
    if (!confirm(`Se van a reemplazar ${ks.length} grupos de datos de este navegador con el respaldo exportado el ${fecha(o.exportado, true)}\n\n¿Seguir?`)) { m.textContent = 'Importación cancelada.'; return; }
    try { for (const k of ks) localStorage.setItem(k, JSON.stringify(o.datos[k])); } catch (e) { m.textContent = 'Este navegador no deja guardar datos.'; return; }
    m.textContent = 'Respaldo importado. Recargando…'; S.noGuardar = true; setTimeout(() => location.reload(), 400); };
  r.readAsText(file);
}
/* ---------- proyección de la temporada (backlog de innovación B-011, mejora nocturna 2026-12-04) ----------
   Simula 10.000 veces los partidos que faltan de la temporada actual de cada liga y cuenta en qué puesto termina cada equipo.
   Probabilidad de cada partido: la del modelo principal (combinado o Poisson) si el partido ya está en el calendario de la base;
   si no está (la base gratuita no trae todo el fixture), se deduce del formato ida y vuelta (cada equipo recibe una vez a cada rival)
   y se usa el Elo calibrado del laboratorio con el Elo actual de los dos equipos. Desempate simplificado: diferencia de gol actual
   y, si sigue igual, sorteo. Semilla fija: con los mismos datos da siempre el mismo resultado. Es una estimación, no un pronóstico seguro.
   Incertidumbre de la fuerza (2026-12-04, camino al 100 %): en cada simulación la fuerza de cada equipo se corre al azar
   (normal con desvío SIM_SIGMA puntos Elo). Con 0, el rango del 90 % contenía los puntos reales solo el 83 % de las veces en
   15 temporadas terminadas; con 40, el 90 % (build/backtest_proyeccion.py). */
const SIM_N = 10000, SIM_SIGMA = 40;
/* Desempate de la proyección según el reglamento de cada liga (mejora nocturna 2026-12-07). Al final de la temporada todos los
   cruces están jugados, así que el criterio de "puntos entre sí" se puede aplicar dentro de cada simulación.
   h2h: LaLiga, Serie A y Liga Portugal (puntos entre los empatados, después diferencia de gol entre ellos y después general).
   vic: Brasileirão (más victorias, después diferencia de gol). dg: el resto (Premier, Championship, Bundesliga, Ligue 1,
   Eredivisie): diferencia de gol primero. Fuentes: goal.com y trivela.com.br (criterios de cada liga), flashscore.pt (Liga Portugal). */
const SIM_DES = {PD: 'h2h', SA: 'h2h', PPL: 'h2h', BSA: 'vic'};
const ZCORTO = {ucl: ['Champions', 'Champions'], uclq: ['Champions (previa)', 'Champions (qual.)'], uel: ['Europa League', 'Europa League'], uecl: ['Conference', 'Conference'], eur: ['Copas europeas', 'European cups'],
  lib: ['Libertadores', 'Libertadores'], libq: ['Libertadores (previa)', 'Libertadores (qual.)'], sud: ['Sudamericana', 'Sudamericana'],
  asc: ['Ascenso directo', 'Automatic promotion'], ascp: ['Play-off de ascenso', 'Promotion play-off'], prom: ['Promoción', 'Relegation play-off'], desc: ['Descenso', 'Relegation'],
  o8: ['Octavos directo', 'Round of 16'], po: ['Play-off', 'Play-off'], elim: ['Eliminado', 'Eliminated']};
function simTemporada(cod, t, ps) { try {
  const clave = cod + t + ':' + ps.filter(fin).length + ':' + S.cfg.lang; if (S._simT?.[clave]) return S._simT[clave];
  const L = labCalc(), ids = [...new Set(ps.flatMap(p => [p.l, p.v]))], n = ids.length, ix = new Map(ids.map((id, i) => [id, i]));
  if (n < 10 || !L.R) return '';
  const REG = SIM_DES[cod] || 'dg', h0 = new Float64Array(n * n), hg0 = new Float64Array(n * n), w0 = new Float64Array(n);
  const pts0 = new Array(n).fill(0), dg = new Array(n).fill(0), pj = new Array(n).fill(0), pares = new Set(ps.map(p => p.l + '-' + p.v)), fx = [];
  let nCal = 0, nDed = 0, nMod = 0;
  for (const p of ps) { const a = ix.get(p.l), b = ix.get(p.v);
    if (fin(p) || adj(p)) { pj[a]++; pj[b]++; dg[a] += p.gl - p.gv; dg[b] += p.gv - p.gl; hg0[a * n + b] += p.gl - p.gv; hg0[b * n + a] += p.gv - p.gl;
      if (p.gl > p.gv) { pts0[a] += 3; h0[a * n + b] += 3; w0[a]++; } else if (p.gl < p.gv) { pts0[b] += 3; h0[b * n + a] += 3; w0[b]++; } else { pts0[a]++; pts0[b]++; h0[a * n + b]++; h0[b * n + a]++; } continue; }
    let q; if (p.m && p.m.p1 != null) { const s = p.m.p1 + p.m.px + p.m.p2; q = [p.m.p1 / s, p.m.px / s]; nMod++; } else { const e = L.eloD((L.R[p.l] ?? 1500) - (L.R[p.v] ?? 1500)); q = [e[0], e[1]]; }
    fx.push([a, b, q[0], q[1], p]); nCal++; }
  for (const x of ids) for (const y of ids) if (x !== y && !pares.has(x + '-' + y)) { const e = L.eloD((L.R[x] ?? 1500) - (L.R[y] ?? 1500)); fx.push([ix.get(x), ix.get(y), e[0], e[1], null]); nDed++; }
  if (!fx.length) return '';
  /* generador pseudoaleatorio con semilla fija (mulberry32) */
  let sem = 20261204; const rnd = () => { sem |= 0; sem = sem + 0x6D2B79F5 | 0; let r = Math.imul(sem ^ sem >>> 15, 1 | sem); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
  const t0 = performance.now(), pos = ids.map(() => new Uint32Array(n)), muestras = ids.map(() => new Uint16Array(SIM_N)), pts = new Float64Array(n), orden = ids.map((_, i) => i), des = new Float64Array(n), fz = new Float64Array(n), h = new Float64Array(n * n), win = new Float64Array(n), kp = new Float64Array(n), kd = new Float64Array(n);
  for (let s = 0; s < SIM_N; s++) {
    for (let i = 0; i < n; i++) { pts[i] = pts0[i]; des[i] = dg[i] + rnd() * .5; fz[i] = Math.pow(10, SIM_SIGMA * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()) / 400); }
    if (REG === 'h2h') h.set(h0); else if (REG === 'vic') win.set(w0);
    for (const [a, b, p1, px] of fx) { const w = fz[a] / fz[b], g = p1 * w, e = (1 - p1 - px) / w, tt = g + px + e, r = rnd() * tt;
      if (r < g) { pts[a] += 3; h[a * n + b] += 3; win[a]++; } else if (r < g + px) { pts[a]++; pts[b]++; h[a * n + b]++; h[b * n + a]++; } else { pts[b] += 3; h[b * n + a] += 3; win[b]++; } }
    if (REG === 'vic') orden.sort((i, j) => pts[j] - pts[i] || win[j] - win[i] || des[j] - des[i]);
    else if (REG === 'h2h') { orden.sort((i, j) => pts[j] - pts[i] || des[j] - des[i]);
      for (let k = 0; k < n;) { let m = k + 1; while (m < n && pts[orden[m]] === pts[orden[k]]) m++;
        if (m - k > 1) { const gr = orden.slice(k, m);
          for (const i of gr) { let hp = 0, hd = 0; for (const j of gr) if (j !== i) { hp += h[i * n + j]; hd += hg0[i * n + j]; } kp[i] = hp; kd[i] = hd; }
          gr.sort((i, j) => kp[j] - kp[i] || kd[j] - kd[i] || des[j] - des[i]); for (let q = 0; q < gr.length; q++) orden[k + q] = gr[q]; }
        k = m; } }
    else orden.sort((i, j) => pts[j] - pts[i] || des[j] - des[i]);
    for (let k = 0; k < n; k++) { pos[orden[k]][k]++; muestras[orden[k]][s] = pts[orden[k]]; }
  }
  const ms = Math.round(performance.now() - t0), Z = (ZONAS[cod]?.z || []).filter(([a, b]) => a <= n && !(a === 1 && b === 1));
  const pc = c => { const v = 100 * c / SIM_N; return c === 0 ? '<span class="sub" style="margin:0">—</span>' : v < 1 ? '&lt;1%' : v > 99 && c < SIM_N ? '&gt;99%' : nf(v, 0) + '%'; };
  const filas = ids.map((id, i) => { const m = [...muestras[i]].sort((a, b) => a - b), media = m.reduce((a, b) => a + b, 0) / SIM_N;
    return {id, i, media, p5: m[Math.floor(.05 * SIM_N)], p95: m[Math.floor(.95 * SIM_N)], z: Z.map(([a, b]) => { let c = 0; for (let k = a - 1; k < b; k++) c += pos[i][k]; return c; })}; })
    .sort((a, b) => b.media - a.media || pts0[b.i] - pts0[a.i]);
  const rq = new Array(n).fill(0); for (const [a, b] of fx) { rq[a]++; rq[b]++; } const r0 = Math.min(...rq), r1 = Math.max(...rq);
  const resta = r0 === r1 ? Lg(`${r0} por equipo`, `${r0} per team`) : Lg(`entre ${r0} y ${r1} por equipo`, `${r0} to ${r1} per team`), col = Z.map(([a, b, k]) => `${Lg(ZCORTO[k][0], ZCORTO[k][1])} <small class="sub" style="margin:0;display:block">${Lg(a === b ? a + '.º' : a + '.º–' + b + '.º', a === b ? '#' + a : '#' + a + '–' + b)}</small>`);
  const barra = (c, k) => { const v = c / SIM_N; return `<span style="display:block;height:4px;margin-top:3px;border-radius:2px;background:${ZK[k][1]};width:${Math.max(v ? 4 : 0, Math.round(100 * v))}%;opacity:.85" aria-hidden="true"></span>`; };
  const tabla = `<div class="scroll"><table class="t proyt"><thead><tr><th class="pfix" style="text-align:left">${Lg('# · Equipo', '# · Team')}</th><th>${Lg('PJ', 'MP')}</th><th>${Lg('Pts', 'Pts')}</th><th>${Lg('Pts proy.', 'Proj. pts')}</th><th>${Lg('Rango 90 %', '90% range')}</th><th>${Lg('Campeón', 'Champion')}</th>${col.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>
    ${filas.map((f, k) => `<tr><td class="pfix" style="text-align:left"><a href="#equipo-${f.id}" style="display:inline-flex;gap:6px;align-items:center;color:inherit"><span class="sub" style="margin:0;min-width:1.4em;text-align:right">${k + 1}</span>${crest(f.id)}${nom(f.id)}</a></td><td>${pj[f.i]}</td><td>${pts0[f.i]}</td><td><b>${nf(f.media, 1)}</b></td><td><small class="sub" style="margin:0;white-space:nowrap">${f.p5}–${f.p95}</small></td><td>${pc(pos[f.i][0])}${barra(pos[f.i][0], 'ucl')}</td>${f.z.map((c, j) => `<td>${pc(c)}${barra(c, Z[j][2])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const maxC = Math.max(...filas.map(f => Math.max(...pos[f.i])));
  const grilla = `<details style="margin-top:10px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center"><b>${Lg('Ver la probabilidad de cada puesto', 'See the probability of each position')}</b></summary>
    <p class="sub" style="margin:6px 0">${Lg('Porcentaje de las simulaciones en que cada equipo termina en cada puesto. Cuanto más intenso el color, más probable.', 'Share of simulations in which each team finishes in each position. The stronger the colour, the more likely.')}</p><div class="scroll"><table class="t" style="font-size:12px;min-width:${120 + 34 * n}px"><thead><tr><th style="text-align:left">${Lg('Equipo', 'Team')}</th>${ids.map((_, k) => `<th scope="col" style="padding:4px 2px">${k + 1}</th>`).join('')}</tr></thead><tbody>
    ${filas.map(f => `<tr><th scope="row" style="text-align:left;white-space:nowrap;font-weight:500;border-bottom:1px solid var(--line)">${nom(f.id)}</th>${ids.map((_, k) => { const c = pos[f.i][k], v = c / SIM_N; return `<td style="padding:4px 2px;text-align:center;${c ? `background:rgba(0,229,255,${(.06 + .3 * c / maxC).toFixed(2)})` : ''}">${c ? (v < .005 ? '·' : Math.round(100 * v)) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="nota">${Lg('Números en %; “·” = menos de 0,5 %; vacío = no pasó en ninguna simulación.', 'Numbers in %; “·” = under 0.5%; blank = never happened in any simulation.')}</p></details>`;
  /* detalle desplegable por equipo (orden de corrección de Analytics, punto 16 / P4, mejora nocturna 2026-12-05):
     puesto más probable, distribución de los puntos finales, puntos esperados en lo que falta, dificultad del calendario
     restante (Elo medio de los rivales, solo para ordenar) y los próximos partidos del calendario con su 1X2 del modelo. */
  const eloR = id => L.R[id] ?? 1500, rivR = ids.map(() => []), xpR = new Float64Array(n), prox = ids.map(() => []);
  for (const [a, b, p1, px, p] of fx) { const p2 = Math.max(0, 1 - p1 - px); rivR[a].push(eloR(ids[b])); rivR[b].push(eloR(ids[a])); xpR[a] += 3 * p1 + px; xpR[b] += 3 * p2 + px;
    if (p && p.f) { prox[a].push([p, ids[b], 'L', p1, px, p2]); prox[b].push([p, ids[a], 'V', p2, px, p1]); } }
  const difM = rivR.map(r => r.length ? r.reduce((x, y) => x + y, 0) / r.length : null), difOrd = ids.map((_, i) => i).filter(i => difM[i] != null).sort((i, j) => difM[j] - difM[i]), difPos = new Map(difOrd.map((i, k) => [i, k + 1]));
  const histo = (i, media) => { const m = muestras[i], cnt = new Map(); let lo = 1e9, hi = -1; for (let s = 0; s < SIM_N; s++) { const v = m[s]; cnt.set(v, (cnt.get(v) || 0) + 1); if (v < lo) lo = v; if (v > hi) hi = v; }
    const paso = Math.max(1, Math.ceil((hi - lo + 1) / 30)), cub = []; for (let v = lo; v <= hi; v += paso) { let c = 0; for (let k = v; k < v + paso; k++) c += cnt.get(k) || 0; cub.push([v, c]); }
    const mx = Math.max(...cub.map(x => x[1])) || 1;
    return `<div role="img" aria-label="${Lg(`Distribución de los puntos finales: de ${lo} a ${hi}, promedio ${nf(media, 1)}`, `Final points distribution: ${lo} to ${hi}, mean ${nf(media, 1)}`)}" style="display:flex;align-items:flex-end;gap:1px;height:56px;margin:6px 0 2px;max-width:420px">${cub.map(([v, c]) => `<span title="${v}${paso > 1 ? '–' + (v + paso - 1) : ''} pts · ${nf(100 * c / SIM_N, 1)}%" style="flex:1;min-width:2px;height:${Math.max(c ? 3 : 0, Math.round(100 * c / mx))}%;background:var(--c2,#22d3ee);opacity:.8;border-radius:1px 1px 0 0"></span>`).join('')}</div>
    <div class="sub" style="margin:0;display:flex;justify-content:space-between;max-width:420px;font-size:11px"><span>${lo} pts</span><span>${hi} pts</span></div>`; };
  const pct = v => v < .005 ? '&lt;1' : nf(100 * v, 0);
  const detalle = `<details style="margin-top:10px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center"><b>${Lg('Detalle por equipo: puntos, puesto y calendario que falta', 'Team detail: points, position and remaining fixtures')}</b></summary>
    <p class="sub" style="margin:6px 0">${Lg('Tocá un equipo para ver cómo se reparten sus puntos finales en las simulaciones, su puesto más probable, cuántos puntos espera el modelo en lo que falta y qué tan difícil es su calendario restante.', 'Tap a team to see how its final points spread across simulations, its most likely position, the points the model expects from the remaining matches and how hard its remaining schedule is.')}</p>
    ${filas.map((f, k) => { const i = f.i, pz = pos[i], mp = pz.reduce((b, c, j) => c > pz[b] ? j : b, 0); let acu = 0, pLo = 0, pHi = n - 1; for (let j = 0; j < n; j++) { acu += pz[j]; if (acu < .05 * SIM_N) pLo = j + 1; if (acu >= .95 * SIM_N) { pHi = j; break; } }
      const pr = prox[i].filter(x => x[0].f >= HOY || !fin(x[0])).sort((x, y) => String(x[0].f).localeCompare(String(y[0].f))).slice(0, 5), dp = difPos.get(i), nr = rivR[i].length;
      return `<details class="pdet" style="border-top:1px solid var(--line);padding:2px 0"><summary style="cursor:pointer;min-height:44px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="sub" style="margin:0;min-width:1.4em;text-align:right">${k + 1}</span>${crest(f.id)}<b style="min-width:0;overflow-wrap:anywhere">${nom(f.id)}</b><span class="sub" style="margin:0 0 0 auto">${nf(f.media, 1)} ${Lg('pts proy.', 'proj. pts')}</span></summary>
      <div style="padding:4px 0 10px 4px">
      <div class="akg"><div class="ak"><span>${Lg('Puesto más probable', 'Most likely position')}</span><b>${Lg(mp + 1 + '.º', '#' + (mp + 1))}</b><small>${pct(pz[mp] / SIM_N)}% ${Lg('de las simulaciones', 'of simulations')}</small></div>
      <div class="ak"><span>${Lg('Rango de puestos 90 %', '90% position range')}</span><b>${pLo === pHi ? Lg(pLo + 1 + '.º', '#' + (pLo + 1)) : Lg(`${pLo + 1}.º–${pHi + 1}.º`, `#${pLo + 1}–${pHi + 1}`)}</b><small>${Lg('donde termina 9 de cada 10 veces', 'where it ends 9 times out of 10')}</small></div>
      <div class="ak"><span>${Lg('Puntos esperados en lo que falta', 'Expected points from remaining')}</span><b>${nf(xpR[i], 1)}</b><small>${Lg(`en ${nr} partidos (de ${3 * nr} posibles)`, `in ${nr} matches (out of ${3 * nr})`)}</small></div>
      <div class="ak"><span>${Lg('Calendario restante', 'Remaining schedule')}</span><b>${!dp ? '—' : dp <= difOrd.length / 2 ? Lg(`${dp}.º más difícil`, `#${dp} hardest`) : Lg(`${difOrd.length - dp + 1}.º más fácil`, `#${difOrd.length - dp + 1} easiest`)}</b><small>${Lg(`de ${difOrd.length}, por la fuerza de los rivales (Elo del modelo)`, `of ${difOrd.length}, by rival strength (model Elo)`)}</small></div></div>
      <p class="sub" style="margin:8px 0 0">${Lg('Puntos finales en las 10.000 simulaciones', 'Final points in the 10,000 simulations')} <span class="tag">${Lg('simulación', 'simulation')}</span></p>${histo(i, f.media)}
      ${pr.length ? `<p class="sub" style="margin:10px 0 4px">${Lg('Próximos partidos en el calendario (gana · empata · pierde, modelo AD)', 'Next fixtures in the database (win · draw · loss, AD model)')}</p><ul style="list-style:none;margin:0;padding:0">${pr.map(([p, r, lv, g, e, d]) => `<li style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:4px 0;border-bottom:1px solid var(--line)"><a href="#partido-${p.id}" style="display:inline-flex;gap:6px;align-items:center;color:inherit;text-decoration:none;min-height:32px;min-width:0"><span class="sub" style="margin:0;white-space:nowrap">${fecha(p.f)}</span><span class="sub" style="margin:0">${lv === 'L' ? Lg('vs', 'vs') : Lg('en cancha de', 'at')}</span>${crest(r)}<span style="overflow-wrap:anywhere">${nom(r)}</span></a><small style="margin-left:auto;white-space:nowrap">${pct(g)}% · ${pct(e)}% · ${pct(d)}%</small></li>`).join('')}</ul>` : `<p class="nota" style="margin:8px 0 0">${Lg('Ningún partido pendiente de este equipo figura todavía con fecha en el calendario de la base; los que faltan se deducen del formato.', 'No pending match of this team has a date in the database yet; the remaining ones are deduced from the format.')}</p>`}
      </div></details>`; }).join('')}
    <p class="nota">${Lg('“Puntos esperados en lo que falta” suma, partido por partido, 3 × probabilidad de ganar + 1 × probabilidad de empatar, sin el ajuste al azar de la fuerza. El orden del calendario usa el Elo medio de los rivales que faltan y sirve solo para comparar dentro de la liga. Todo es estimación del modelo.', '“Expected points from remaining” adds, match by match, 3 × win probability + 1 × draw probability, without the random strength shift. The schedule ranking uses the mean Elo of the remaining rivals and is only meant for comparison within the league. Everything is a model estimate.')}</p></details>`;
  const html = `<h2 id="sec-proyeccion">${Lg('Proyección de la temporada', 'Season projection')} <span class="tag">${Lg('estimación', 'estimate')}</span></h2>
  <p class="sub">${Lg(`Simulamos ${SIM_N.toLocaleString(LOC())} veces ${fx.length === 1 ? 'el único partido que falta' : `los ${fx.length} partidos que faltan`} (${resta}) y contamos en qué puesto termina cada equipo. Son porcentajes de un modelo estadístico, no cuotas ni recomendaciones de apuesta.`, `We simulate the ${fx.length} remaining match${fx.length === 1 ? '' : 'es'} (${resta}) ${SIM_N.toLocaleString('en-US')} times and count where each team finishes. These are percentages from a statistical model, not odds or betting advice.`)}</p>
  ${tabla}${grilla}${detalle}
  <p class="nota">${Lg(`Cómo se calcula: cada partido que falta se juega al azar con las probabilidades de local, empate y visita del modelo AnalyticData. ${nCal ? `${nCal} partidos están en el calendario de la base${nMod ? ` (${nMod} con la probabilidad del modelo principal)` : ''}` : 'Ningún partido pendiente está en el calendario de la base'}${nDed ? `; ${nDed} se deducen del formato ida y vuelta (cada equipo recibe una vez a cada rival) y usan el Elo calibrado del laboratorio de modelos con el Elo actual` : ''}. Como la fuerza real de cada equipo no se conoce con exactitud, en cada simulación se corre un poco al azar (desvío de 40 puntos Elo); así el rango del 90 % contuvo los puntos reales el 90 % de las veces en 15 temporadas terminadas. “Pts proyectados”: promedio y rango donde cae el 90 % de las simulaciones. ${REG === 'h2h' ? `Desempate según el reglamento de la liga: entre los equipos empatados en puntos gana el que sacó más puntos en los partidos entre ellos (los jugados y los simulados); si siguen iguales, la diferencia de gol entre ellos en los partidos ya jugados, después la diferencia de gol general actual y, por último, sorteo.${cod === 'SA' ? ' En la Serie A, un empate por el título o por el descenso se define con un partido extra, que acá no se simula.' : ''}` : REG === 'vic' ? 'Desempate según el reglamento del Brasileirão: más victorias primero; después diferencia de gol actual y, si sigue igual, sorteo.' : 'Desempate: diferencia de gol, como en el reglamento de esta liga; como se simula el resultado y no el marcador, se usa la diferencia de gol actual y, si sigue igual, sorteo.'} Las zonas son las de la tabla de arriba (referencia del formato). Semilla fija: con los mismos datos el resultado se repite. Calculado en ${ms} ms en este dispositivo.`,
    `How it works: each remaining match is played at random with the AnalyticData model's home, draw and away probabilities. ${nCal ? `${nCal} matches are in the database fixture list${nMod ? ` (${nMod} with the main model's probability)` : ''}` : 'No pending match is in the database fixture list'}${nDed ? `; ${nDed} are deduced from the double round-robin format (each team hosts every rival once) and use the model lab's calibrated Elo with the current Elo` : ''}. Since each team's true strength is not known exactly, it is shifted slightly at random in every simulation (40 Elo points standard deviation); this way the 90% range contained the actual points 90% of the time in 15 finished seasons. “Projected pts”: mean and the range covering 90% of simulations. ${REG === 'h2h' ? `Tie-break as in the league rules: among teams level on points, the one with more points in their mutual matches (played and simulated) ranks higher; then goal difference in their matches already played, then current overall goal difference and finally a draw.${cod === 'SA' ? ' In Serie A a tie for the title or for relegation goes to an extra match, which is not simulated here.' : ''}` : REG === 'vic' ? 'Tie-break as in the Brasileirão rules: most wins first, then current goal difference and finally a draw.' : 'Tie-break: goal difference, as in this league\'s rules; since results (not scores) are simulated, the current goal difference is used, then a draw.'} Zones are those of the table above (format reference). Fixed seed: same data, same result. Computed in ${ms} ms on this device.`)}</p>`;
  (S._simTit ||= {})[cod + t] = Object.fromEntries(ids.map((id, i) => [id, pos[i][0] / SIM_N]));   /* % de campeón, para la cabecera del centro por partido (centro.js) */
  (S._simT ||= {})[clave] = html; return html;
  } catch (e) { console.error('proyección de la temporada', e); return ''; } }
V.competicion = (arg) => {
  const [cod, sec] = String(arg || '').split('/'); S.ui.irA = sec || null;
  const C = comp(cod), tMax = Math.max(...C.temporadas), t = C.temporadas.includes(+S.ui['temp_' + cod]) ? +S.ui['temp_' + cod] : tMax, ps = S.P.filter(p => p.c === cod && p.t === t), tabla = {};
  const tl = x => x + (C.c === 'BSA' ? '' : '/' + String(x + 1).slice(2));
  for (const p of ps.filter(fin)) for (const [id, gf, gc] of [[p.l, p.gl, p.gv], [p.v, p.gv, p.gl]]) { const x = tabla[id] ||= {id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0}; x.pj++; x.gf += gf; x.gc += gc; gf > gc ? x.g++ : gf === gc ? x.e++ : x.p++; }
  const T = Object.values(tabla).map(x => ({...x, pts: 3 * x.g + x.e})).sort((a, b) => b.pts - a.pts || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf);
  const simH = t === tMax && C.tipo === 'liga' ? simTemporada(cod, t, ps) : '';
  return `<a href="#competiciones">← Competiciones</a><div class="card comp-card" style="--c:${esc(C.color)};margin-top:10px;cursor:default"><div class="cn">${C.e ? `<img class="crest ce" src="${esc(C.e)}" alt="">` : ''}${flag(C.pais)} <h1 style="margin:0">${esc(C.n)}</h1></div>
  <p class="sub" style="margin:6px 0 0">${esc(pais(C.pais))} · temporada ${tl(t)} · ${ps.filter(fin).length} jugados de ${ps.length}</p>
  <label class="sub" style="display:block;max-width:260px;margin:8px 0 0">Temporada<select data-dash="temp_${cod}">${[...C.temporadas].sort((a, b) => b - a).map(x => `<option value="${x}" ${x === t ? 'selected' : ''}>${tl(x)}${x === tMax ? ' (actual)' : ''}</option>`).join('')}</select></label></div>
  ${t !== tMax ? `<div class="aviso" style="margin-top:8px">Estás viendo una temporada anterior (${tl(t)}). Tabla, estadísticas, evolución y jornadas corresponden a esa temporada.</div>` : ''}
  <nav class="hgl" style="margin:10px 0" aria-label="Secciones">${[['tabla', 'Tabla'], ...(simH ? [['proyeccion', Lg('Proyección', 'Projection')]] : []), ['estadisticas', 'Estadísticas'], ['evolucion', 'Evolución'], ['jornadas', 'Jornadas'], ['calendario', 'Calendario'], ['resultados', 'Resultados'], ['ia', 'Análisis IA']].map(([k, t]) => `<a href="#competicion-${cod}/${k}" aria-current="${sec === k ? 'true' : 'false'}">${t}</a>`).join('')}</nav>
  <h2 id="sec-tabla">Tabla de posiciones</h2>${C.tipo !== 'liga' ? '<p class="sub">Tabla única de la fase de liga, calculada con los resultados; no incluye eliminatorias.</p>' : ''}
  <div class="scroll"><table class="t tpos"><thead><tr><th>#</th><th style="text-align:left">Equipo</th><th>PJ</th><th class="opc">G</th><th class="opc">E</th><th class="opc">P</th><th>GF:GC</th><th>Pts</th></tr></thead><tbody>
  ${T.map((x, i) => `<tr><td${(k => k ? ` style="box-shadow:inset 4px 0 0 ${ZK[k][1]}" title="${esc(ZK[k][0])}"` : '')(zonaDe(cod, i + 1))}>${i + 1}</td><td style="text-align:left"><a href="#equipo-${x.id}" style="display:inline-flex;gap:6px;align-items:center;color:inherit">${crest(x.id)}${nom(x.id)}</a></td><td>${x.pj}</td><td class="opc">${x.g}</td><td class="opc">${x.e}</td><td class="opc">${x.p}</td><td>${x.gf}:${x.gc}</td><td><b>${x.pts}</b></td></tr>`).join('')}</tbody></table></div>
  ${zonasLeyenda(cod)}
  ${simH}
  ${statsComp(ps)}
  ${evolucionComp(ps, T)}
  ${evolucionEquipo(cod, ps)}
  ${jornadasComp(cod, ps)}
  <h2 id="sec-calendario">Próximos</h2><div class="hl">${ps.filter(p => !fin(p) && p.f >= HOY).slice(0, 10).map(p => filaPartido(p, S.cfg.vista || 'horizontal')).join('') || '<div class="vacio">Sin partidos próximos.</div>'}</div>
  <h2 id="sec-resultados">Últimos resultados</h2><div class="hl">${ps.filter(fin).slice(-10).reverse().map(p => filaPartido(p, S.cfg.vista || 'horizontal')).join('')}</div>
  ${iaComp(ps)}`;
};

/* ---------- pronósticos ---------- */
function rendimientoPron() {
  let inv = 0, ret = 0, g = 0, pe = 0, pend = 0;
  for (const x of S.pron) { const p = S.byId.get(x.id); if (!p || !fin(p)) { pend++; continue; } const ok = gana(x.sel, p); ok ? g++ : pe++; if (x.cuota) { inv += x.stake; ret += ok ? x.cuota * x.stake : 0; } }
  return {inv, ret, neto: inv ? ret - inv : null, g, pe, pend};
}
V.pronosticos = () => {
  const prox = S.P.filter(p => !fin(p) && p.f >= HOY).slice(0, 40);
  return `<h1>Mis pronósticos</h1><p class="sub">Un pronóstico registrado no se puede modificar. Se guarda con la fecha, la probabilidad del modelo y la cuota disponible en ese momento. Se guarda solo en este navegador hasta que exista la base de datos en línea.</p>
  ${S.pron.length ? `<div class="lista">${[...S.pron].reverse().map(x => { const p = S.byId.get(x.id); if (!p) return ''; const f = fin(p), ok = f && gana(x.sel, p);
    return tarjeta(p, {check: false, extra: `<div class="prob">Registrado ${fecha(x.creado, true)} · <b>${esc(x.sel)}</b> · prob. ${x.prob != null ? nf(100 * x.prob, 0) + '%' : '—'} · cuota ${x.cuota ? nf(x.cuota) + ' (' + esc(x.bk) + ')' : 'sin cuota capturada'} · ${f ? `<b class="${ok ? 'pos' : 'neg'}">${ok ? 'acertado' : 'fallado'}</b>${x.cuota ? ` · <b class="${ok ? 'pos' : 'neg'}">${sg(ok ? x.cuota * x.stake - x.stake : -x.stake)}${MON}</b>` : ''}` : '<span class="neu">pendiente</span>'}${x.just ? '<br>' + esc(x.just) : ''}</div>`}); }).join('')}</div>` : '<div class="vacio">Todavía no registraste pronósticos.</div>'}
  <h2>Registrar sobre próximos partidos</h2><div class="lista">${prox.map(p => tarjeta(p, {check: false, extra: `<div class="picks" style="margin-top:8px">${['1', 'X', '2', '1X', 'X2'].map(k => `<button data-pron="${p.id}" data-v="${k}" ${S.pron.some(x => x.id === p.id) ? 'disabled' : ''}>${k}</button>`).join('')}</div>`})).join('') || '<div class="vacio">No hay partidos próximos en los datos.</div>'}</div>`;
};
V.rendimientoViejo = () => {
  const r = rendimientoPron(), sel = S.P.filter(p => S.sel.has(p.id)), mia = simular(sel, p => S.intu[p.id]);
  const k = (t, v, c = '') => `<div class="kpi"><span>${t}</span><b class="${c}">${v}</b></div>`;
  return `<h1>Rendimiento y ROI</h1><h2>Pronósticos registrados <span class="tag real">reales</span></h2>
  <div class="kpis">${k('Pronósticos', S.pron.length)}${k('Acertados', r.g, r.g ? 'pos' : 'neu')}${k('Fallados', r.pe, r.pe ? 'neg' : 'neu')}${k('Pendientes', r.pend, 'neu')}${k('Beneficio', r.inv ? sg(r.neto) + MON : '—', cls(r.neto))}${k('ROI', r.inv ? sg(100 * r.neto / r.inv, 1) + '%' : '—', cls(r.neto))}</div>
  <p class="sub">Los pronósticos sobre próximos partidos guardan la cuota de referencia del mercado (The Odds API, mediana) disponible al registrarlos; el beneficio y el ROI se expresan en unidades virtuales teóricas.</p>
  <h2>Mi intuición sobre partidos pasados <span class="tag">histórico simulado</span></h2>
  <div class="kpis">${k('Capital inicial', S.cfg.capital + MON)}${k('Capital simulado', mia.inv ? nf(S.cfg.capital + mia.neto) + MON : '—', cls(mia.neto))}${k('Beneficio', mia.neto == null ? '—' : sg(mia.neto) + MON, cls(mia.neto))}${k('ROI', mia.roi == null ? '—' : sg(mia.roi, 1) + '%', cls(mia.roi))}
   ${k('% aciertos', nf(mia.pct, 1) + '%')}${k('Selecciones', mia.sel)}${k('Racha + / −', mia.inv ? mia.rachaG + ' / ' + mia.rachaP : '—')}${k('Drawdown máx.', mia.inv ? nf(mia.dd) + MON : '—', mia.dd ? 'neg' : 'neu')}</div>
  ${mia.est ? '<p><span class="tag demo">incluye cuotas estimadas (modo demostración)</span></p>' : ''}${spark(mia.curva) || '<div class="vacio" style="margin-top:10px">Elegí partidos en <a href="#intuicion">Mi intuición</a> para ver tu curva.</div>'}`;
};
V.analisis = () => `<h1>Mis análisis</h1><div class="fila-btn" style="margin-bottom:10px"><a class="btn" href="#intuicion">Mi jugada a ciegas</a><a class="btn" href="#pronosticos">Mis pronósticos</a><a class="btn pri" href="#rendimiento">Mi rendimiento (dashboard)</a></div>` + historialHtml() + V.rendimientoViejo().replace('<h1>Rendimiento y ROI</h1>', '');
V.estadisticas = () => `<div class="fila-btn" style="margin:6px 0"><a class="btn" href="#equipos">Equipos</a><a class="btn" href="#analizador">Comparar dos equipos</a><a class="btn" href="#modelos">Laboratorio de modelos</a><a class="btn" href="#motor">Rendimiento del modelo</a></div>` + V.competiciones().replace('<h1>Competiciones</h1>', '<h1>Estadísticas</h1>');
V.perfil = () => V.configuracion().replace('<h1>Configuración</h1>', '<h1>Perfil y configuración</h1><p class="sub">Estas preferencias se guardan en este navegador. Si ingresás con tu cuenta, tu diario de análisis también se guarda en el servidor.</p><div class="fila-btn" style="margin:4px 0 12px"><a class="btn pri" href="#logros" style="display:inline-flex;text-decoration:none">🏅 Mis logros</a><a class="btn" href="#desafio" style="display:inline-flex;text-decoration:none">🎯 Desafío del finde</a></div>');
V.configuracion = () => `<h1>Configuración</h1>
  <div class="grid"><div class="card"><h3>Modo de cuotas 1X / X2</h3><div class="seg" role="group"><button data-modo="real" aria-pressed="${S.cfg.modo === 'real'}">Datos reales</button><button data-modo="demo" aria-pressed="${S.cfg.modo === 'demo'}">Demostración</button></div>
   <p class="sub" style="margin-top:8px">Real: 1X y X2 sin cuota histórica, ROI "no calculable". Demostración: cuota 1X = 1 / (1/local + 1/empate) con las cuotas reales 1X2; rotulada como estimada en todos lados. Nunca se mezcla con resultados reales.</p></div>
  <div class="card"><h3>Cuota usada</h3><div class="seg" role="group"><button data-cuota="cie" aria-pressed="${S.cfg.cuota === 'cie'}">Cierre</button><button data-cuota="pre" aria-pressed="${S.cfg.cuota === 'pre'}">Previa</button></div>
   <p class="sub" style="margin-top:8px">Fuente: The Odds API (plan gratuito), mediana de las casas, desde el 04/12/2026. Previa = última captura; cierre = última captura antes del inicio. Los partidos anteriores siguen sin cuota histórica.</p></div>
  <div class="card"><h3>Simulación virtual (${MON.trim()})</h3>${FLAG.monedaReal ? `<div class="seg" role="group" aria-label="Moneda" style="margin-bottom:8px"><button data-moneda="USD" aria-pressed="${S.cfg.moneda !== 'ARS'}">Dólares (USD)</button><button data-moneda="ARS" aria-pressed="${S.cfg.moneda === 'ARS'}">Pesos argentinos (ARS)</button></div>` : '<p class="sub">Simulación histórica en unidades (u.): 1 unidad por pronóstico. No representa dinero ni ganancias reales.</p>'}<div class="seg" role="group"><button data-reparto="1" aria-pressed="${!!S.cfg.reparto}">Repartir el capital</button><button data-reparto="0" aria-pressed="${!S.cfg.reparto}">Importe fijo</button></div>
   <div class="filtros"><label>Capital virtual (${MON.trim()})<input type="number" min="1" step="1" data-cfg="capital" value="${S.cfg.capital}"></label><label>Importe fijo por partido (${MON.trim()})<input type="number" min="0.1" step="0.1" data-cfg="stake" value="${S.cfg.stake}"></label></div>
   <p class="sub">Repartir: 5 partidos = 20${MON} cada uno, 10 = 10, 20 = 5, 50 = 2, 100 = 1 (con 100${MON} de capital).</p></div>
  <div class="card"><h3>Datos guardados en este navegador</h3><p class="sub">${S.sel.size} partidos seleccionados · ${Object.keys(S.intu).length} elecciones de intuición · ${S.pron.length} pronósticos.</p><button class="btn" data-borrar="1">Borrar selección e intuición</button></div>
  <div class="card"><h3>Respaldo de mis datos</h3><p class="sub">Guardá en un archivo tu historial, pronósticos, jugadas, desafíos y preferencias, o cargalo en otro navegador. Mientras no haya cuentas en línea, es la forma de no perderlos.</p><div class="fila-btn"><button class="btn pri" data-exportar="1">Exportar (.json)</button><label class="btn" style="cursor:pointer">Importar<input type="file" accept="application/json,.json" data-importar="1" style="position:absolute;opacity:0;width:1px;height:1px"></label></div><p class="sub" id="resp-msg" role="status" style="margin:8px 0 0"></p></div></div>
  <h2>Fuentes y cobertura</h2><p class="sub">Datos generados: ${esc(S.gen)}. Resultados y marcador al descanso: football-data.org. Cuotas: ninguna fuente autorizada conectada todavía. Banderas: flag-icons (MIT).</p>
  <div class="scroll"><table class="t stack"><thead><tr><th>Competición</th><th>Partidos</th><th>Finalizados</th><th>Con cuota</th><th>Con estadísticas</th><th>Con descanso</th><th>Con modelo</th><th>Marcador distinto</th></tr></thead><tbody>
  ${S.cob.map(x => `<tr><td>${flag(comp(x.c).pais)} ${esc(comp(x.c).n)}</td><td>${x.partidos}</td><td>${x.finalizados}</td><td>${x.con_cuota}</td><td>${x.con_stats}</td><td>${x.con_descanso}</td><td>${x.con_modelo}</td><td class="${x.dif_marcador ? 'neg' : 'neu'}">${x.dif_marcador}</td></tr>`).join('')}</tbody></table></div>
  <h2>Qué falta conectar</h2><ul class="sub"><li>Cuotas históricas 1X2 reales: pendiente de tu decisión (The Odds API, USD 30). Football-Data.co.uk no se usa porque sus términos no permiten procesarlo con IA.</li><li>Cuotas reales de 1X y X2, Betano y BetWarrior: ninguna fuente con historial disponible.</li><li>Escudos: football-data.org los publica, pero esta página solo puede mostrar imágenes incluidas en ella; se suman en la próxima versión.</li><li>Cuotas actuales para pronósticos futuros: requiere proveedor (The Odds API, USD 30/mes, sin aprobar).</li><li>Eventos con minuto (primer gol, franjas, expulsiones), xG, posesión: requiere API-Football o Sportmonks.</li><li>Liga Argentina, MLS, Liga MX, Europa League, Conference League: no están en el plan gratuito de football-data.org.</li><li>Fotos de estadios y partidos: falta una fuente de imágenes con licencia.</li></ul>`;

/* ---------- ficha de partido (modal) ---------- */
function abrirFicha(id) {
  const p = S.byId.get(+id); if (!p) return;
  if (S.fichaAbierta !== p.id) S.ui.tab = 'general';
  $('#modal').innerHTML = `<div class="modal" data-cerrar="1"><div role="dialog" aria-modal="true" aria-label="Análisis del partido"><div class="fila-btn" style="justify-content:flex-end;margin-bottom:6px"><a class="btn" href="#partido-${p.id}">Abrir como página</a><button class="btn" data-cerrar="1">Cerrar</button></div>
   ${p.dif ? `<div class="aviso">Las fuentes no coinciden en el marcador: ${esc(p.dif)}.</div>` : ''}${analisisCompleto(p)}</div></div>`;
  S.fichaAbierta = p.id;
}

/* ---------- rediseño según las imágenes de referencia ---------- */
const COL = {l: '#00a3cc', x: '#5a6fe6', v: '#e8506a'};   // paleta validada (modo oscuro): local, empate, visitante
const IC = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
  pin: '<path d="M15 3l6 6-3 1-4 4 .5 4.5L13 20l-4-4-5 5M9 16l-4-4 1.5-1.5L11 11l4-4z"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.6h-5L8 10.4z"/><path d="M12 3v4.5M16 10.4l4.3-1.4M14.5 15l2.6 3.8M9.5 15l-2.6 3.8M8 10.4L3.7 9"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  bars: '<path d="M5 20v-7M10 20V9M15 20V5M20 20v-9"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h4"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4v4h-4z"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  compare: '<path d="M7 4v16M17 4v16M3 8h8M13 16h8"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  card: '<rect x="7" y="3" width="10" height="18" rx="2"/>',
  chart: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  fire: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 1-2 1-4 1-7z"/>',
  scale: '<path d="M12 4v16M6 20h12M4 8h16M6 8l-3 6h6zM18 8l-3 6h6z"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><path d="M10 10h4v4h-4z"/>',
  check: '<path d="M5 12l4 4 10-10"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  news: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/>',
  people: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20a6 6 0 0 1 12 0M14 20a4.5 4.5 0 0 1 8 0"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'};
const ic = (k, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${IC[k] || ''}</svg>`;
const compIco = (C, cl = '') => C.e ? `<img class="crest ce ${cl}" src="${esc(C.e)}" alt="">` : flag(C.pais);
const STG = {LEAGUE_STAGE: 'Fase de liga', PLAYOFFS: 'Playoffs', LAST_16: 'Octavos de final', QUARTER_FINALS: 'Cuartos de final', SEMI_FINALS: 'Semifinales', FINAL: 'Final', REGULAR_SEASON: ''};
const etapa = p => (STG[p.stg] ?? '') || (p.md ? 'Fecha ' + p.md : '');
const hhmm = f => new Date(f).toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
const cuando = f => { const d = new Date(f), k = x => x.toDateString(); return k(d) === k(new Date()) ? 'Hoy ' + hhmm(f) : k(d) === k(new Date(Date.now() + 864e5)) ? 'Mañana ' + hhmm(f) : d.toLocaleDateString(LOC(), {weekday: 'short', day: 'numeric', month: 'short'}) + ' · ' + hhmm(f); };
const poi = (k, l) => Math.exp(-l) * l ** k / [1, 1, 2, 6][k];
/* Coherencia de goles (Research Lab 014, AD-E121; 21-dic-2026): estas cifras salen del MISMO cálculo que la ficha y la boleta
   (ADX.jugada.golesModelo: goles esperados del v2, ajustados para que el resultado coincida con el 1X2 publicado).
   Antes salían de un Poisson simple aparte y podían diferir hasta 29 puntos en el mismo partido. Si jugada.js no está, queda el Poisson. */
const _mDeP = new WeakMap();
const partidoDeM = m => { let p = _mDeP.get(m); if (!p) { for (const q of S.P || []) if (q.m) _mDeP.set(q.m, q); p = _mDeP.get(m); } return p; };
const golesCoherente = (m, cod) => { try { const J = window.ADX && window.ADX.jugada, p = J && J.golesModelo && partidoDeM(m); const v = p ? J.golesModelo(p, cod) : null; return v != null && isFinite(v) ? v : null; } catch (e) { return null; } };
/* goles esperados que se MUESTRAN: los mismos que alimentan los % (eh/ea del v2; si no hay, lh/la). Antes se mostraba lh/la
   (Poisson simple del modelo anterior) al lado de % que salen del v2 (Lab 014, 21-dic). */
const gEsp = p => { const m = p && p.m; if (!m) return null; const g = window.ADX && window.ADX.golesEsperados ? window.ADX.golesEsperados(p) : null; return g || {eh: m.eh ?? m.lh, ea: m.ea ?? m.la}; };
/* AD-E125 (Lab 014): medias del marcador DESPUÉS de ajustar al 1X2 (r = q·t/m). Se rotulan aparte de las del Poisson. */
const mediasR = p => { const g = gEsp(p), m = p && p.m; if (!g || !m || !(g.eh > 0) || !(g.ea > 0)) return null; const t = m.e || [m.p1, m.px, m.p2]; if (!t || t.some(x => !(x > 0))) return null;
  const K = 13, pv = l => { const o = [Math.exp(-l)]; for (let k = 1; k < K; k++) o.push(o[k - 1] * l / k); return o; }, A = pv(g.eh), B = pv(g.ea), c = (i, j) => i > j ? 0 : i === j ? 1 : 2, mc = [0, 0, 0];
  for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) mc[c(i, j)] += A[i] * B[j];
  if (mc.some(x => !(x > 0))) return null; let s = 0, h = 0, a = 0;
  for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { const r = A[i] * B[j] * t[c(i, j)] / mc[c(i, j)]; s += r; h += i * r; a += j * r; }
  return {eh: h / s, ea: a / s}; };
const pO25 = m => m ? golesCoherente(m, 'T:o:2.5') ?? 1 - [0, 1, 2].reduce((s, k) => s + poi(k, m.lh + m.la), 0) : null;
const pBTTS = m => m ? golesCoherente(m, 'btts') ?? (1 - Math.exp(-m.lh)) * (1 - Math.exp(-m.la)) : null;
const riesgo = m => { if (!m) return null; const x = Math.max(m.p1, m.px, m.p2); return x >= .55 ? ['Bajo', 'r-bajo'] : x >= .42 ? ['Medio', 'r-medio'] : ['Alto', 'r-alto']; };
const ultimosDe = (tid, hasta, n = 10) => S.P.filter(q => fin(q) && (q.l === tid || q.v === tid) && q.f < hasta).sort((a, b) => b.f.localeCompare(a.f)).slice(0, n);
const letra = (q, tid) => { const a = q.l === tid ? q.gl : q.gv, b = q.l === tid ? q.gv : q.gl; return a > b ? 'V' : a === b ? 'E' : 'D'; };
const fdots = (tid, hasta) => { const L = ultimosDe(tid, hasta, 5).reverse(); return L.length ? `<span class="fd" title="Últimos ${L.length} antes del partido; el más reciente a la derecha">${L.map(q => `<span class="${letra(q, tid)}" title="${fecha(q.f)} · ${nom(q.l)} ${q.gl}-${q.gv} ${nom(q.v)}">${letra(q, tid)}</span>`).join('')}</span>` : '<span class="nota">sin partidos previos</span>'; };
const h2h = p => S.P.filter(q => fin(q) && q.f < p.f && ((q.l === p.l && q.v === p.v) || (q.l === p.v && q.v === p.l))).sort((a, b) => b.f.localeCompare(a.f));
const filaRes = q => `<div class="hr"><span class="a"><span>${nom(q.l)}</span>${crest(q.l, 'sm')}</span><span class="s">${q.gl} - ${q.gv}<small>${fecha(q.f)} · ${esc(comp(q.c).n)}</small></span><span class="b">${crest(q.v, 'sm')}<span>${nom(q.v)}</span></span></div>`;
let _sid = 0;
// Fondo tecnológico propio (sin personas ni marcas): estadio nocturno, campo digital con mapa de calor, conexiones y balón con estela.
function heroArte() {
  const i = ++_sid, r = rng(31 + i);
  const W = 640, H = 300;
  // proyección en perspectiva del campo (x,y en 0..1 del campo -> pantalla)
  const P = (x, y) => { const t = y, top = 150, bot = 292, yy = top + (bot - top) * t, half = 150 + 160 * t; return [(330 + (x - .5) * 2 * half).toFixed(1), yy.toFixed(1)]; };
  const ln = (a, b, extra = '') => { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`; };
  const grid = [];
  for (let k = 0; k <= 10; k++) grid.push(ln([k / 10, 0], [k / 10, 1]));
  for (let k = 0; k <= 6; k++) grid.push(ln([0, k / 6], [1, k / 6]));
  const calor = [[.3, .55, 70, '#00E5FF', .45], [.62, .4, 60, '#0099FF', .5], [.48, .78, 80, '#22C55E', .28], [.75, .7, 50, '#F59E0B', .3]].map(([x, y, rr, c, o]) => { const [cx, cy] = P(x, y); return `<ellipse cx="${cx}" cy="${cy}" rx="${rr * (1 + y)}" ry="${rr * .38 * (1 + y)}" fill="url(#hc${i})" style="color:${c}" opacity="${o}"><animate attributeName="opacity" values="${o};${(o * .55).toFixed(2)};${o}" dur="${5 + r() * 4 | 0}s" repeatCount="indefinite"/></ellipse>`; }).join('');
  const nodos = [[.2, .3], [.38, .62], [.55, .35], [.7, .58], [.86, .4], [.5, .85], [.28, .85]];
  const np = nodos.map(n => P(...n));
  const conex = [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [5, 3], [6, 1], [2, 4]].map(([a, b]) => `<line x1="${np[a][0]}" y1="${np[a][1]}" x2="${np[b][0]}" y2="${np[b][1]}" stroke="#00E5FF" stroke-opacity=".45" stroke-width="1" stroke-dasharray="3 4"><animate attributeName="stroke-dashoffset" from="0" to="-14" dur="1.6s" repeatCount="indefinite"/></line>`).join('');
  const pts = np.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#0B1220" stroke="#33EBFF" stroke-width="1.6"/>`).join('');
  const ruta = 'M' + [np[6], np[1], np[2], np[3], np[4]].map(p => p.join(' ')).join(' L ');
  const part = Array.from({length: 70}, () => `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 200).toFixed(0)}" r="${(.5 + r() * 1.3).toFixed(1)}" fill="${r() > .5 ? '#00E5FF' : '#9fd8ff'}" opacity="${(.15 + r() * .5).toFixed(2)}"><animate attributeName="cy" values="${(r() * 200).toFixed(0)};${(r() * 140).toFixed(0)}" dur="${8 + r() * 10 | 0}s" repeatCount="indefinite" calcMode="linear"/></circle>`).join('');
  const luces = [70, 190, 470, 590].map(x => `<circle cx="${x}" cy="40" r="46" fill="url(#hl${i})"/><g fill="#fff">${[0, 1, 2].map(k => `<rect x="${x - 15 + k * 11}" y="36" width="8" height="5" rx="1"/>`).join('')}</g><path d="M${x} 46 L${x - 120} 300 L${x + 120} 300Z" fill="url(#hb${i})" opacity=".18"/>`).join('');
  const sparks = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => `${(470 + k * 16)},${(120 - [6, 14, 10, 22, 18, 30, 26, 38, 44][k])}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
  <radialGradient id="hg${i}" cx=".5" cy=".75" r=".8"><stop offset="0" stop-color="#0099FF" stop-opacity=".35"/><stop offset="1" stop-color="#0B1220" stop-opacity="0"/></radialGradient>
  <radialGradient id="hl${i}"><stop offset="0" stop-color="#fff"/><stop offset=".2" stop-color="#bff6ff" stop-opacity=".8"/><stop offset="1" stop-color="#00E5FF" stop-opacity="0"/></radialGradient>
  <linearGradient id="hb${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff6ff"/><stop offset="1" stop-color="#bff6ff" stop-opacity="0"/></linearGradient>
  <radialGradient id="hc${i}"><stop offset="0" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
  <linearGradient id="hp${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A2440"/><stop offset="1" stop-color="#0B3A5E"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#hg${i})"/>${luces}
  <g opacity=".55">${Array.from({length: 120}, () => `<circle cx="${(r() * W).toFixed(0)}" cy="${(112 + r() * 34).toFixed(0)}" r="${(.6 + r()).toFixed(1)}" fill="#3a5ea8"/>`).join('')}</g>
  <polygon points="${[P(0, 0), P(1, 0), P(1, 1), P(0, 1)].map(p => p.join(',')).join(' ')}" fill="url(#hp${i})" stroke="#00E5FF" stroke-opacity=".6"/>
  <g stroke="#33EBFF" stroke-opacity=".14" stroke-width=".8">${grid.join('')}</g>
  <g stroke="#cfefff" stroke-opacity=".55" stroke-width="1.2" fill="none">${ln([.5, 0], [.5, 1])}<ellipse cx="${P(.5, .5)[0]}" cy="${P(.5, .5)[1]}" rx="52" ry="17"/></g>
  ${calor}${conex}${pts}
  <path id="hr${i}" d="${ruta}" fill="none" stroke="#33EBFF" stroke-width="2" stroke-opacity=".8" stroke-linecap="round" stroke-dasharray="6 8"><animate attributeName="stroke-dashoffset" from="0" to="-28" dur="1.2s" repeatCount="indefinite"/></path>
  <g><circle r="9" fill="#00E5FF" opacity=".25"/><circle r="5.5" fill="#fff" stroke="#0B1220" stroke-width="1"/><animateMotion dur="6s" repeatCount="indefinite" rotate="0"><mpath href="#hr${i}"/></animateMotion></g>
  <polyline points="${sparks}" fill="none" stroke="#00E5FF" stroke-width="2" opacity=".55"/>
  ${part}</svg>`;
}
function estadio() {
  const i = ++_sid, r = rng(7 + i);
  const pub = Array.from({length: 160}, () => { const a = r() * Math.PI * 2, k = .8 + r() * .18; return `<circle cx="${(160 + Math.cos(a) * 150 * k).toFixed(1)}" cy="${(112 + Math.sin(a) * 60 * k).toFixed(1)}" r="${(.6 + r() * .9).toFixed(1)}" fill="${r() > .72 ? '#a8ddff' : '#3a5ea8'}" opacity="${(.35 + r() * .6).toFixed(2)}"/>`; }).join('');
  const luz = ([x, y]) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 44}" stroke="#4a6aa8" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="26" fill="url(#sl${i})"/><rect x="${x - 7}" y="${y - 3}" width="14" height="6" rx="1" fill="#fff"/>`;
  return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
  <radialGradient id="sg${i}" cx=".5" cy=".6" r=".7"><stop offset="0" stop-color="#1d58e0" stop-opacity=".6"/><stop offset="1" stop-color="#060a13" stop-opacity="0"/></radialGradient>
  <linearGradient id="sp${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2aa35d"/><stop offset="1" stop-color="#0f5f36"/></linearGradient>
  <radialGradient id="sl${i}"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#d4f3ff" stop-opacity=".9"/><stop offset="1" stop-color="#19d3ff" stop-opacity="0"/></radialGradient></defs>
  <rect width="320" height="180" fill="url(#sg${i})"/>
  <ellipse cx="160" cy="112" rx="154" ry="64" fill="#0b1830" stroke="#2f6bff" stroke-opacity=".7"/><ellipse cx="160" cy="112" rx="132" ry="51" fill="#0a1428" stroke="#19d3ff" stroke-opacity=".25"/>${pub}
  <ellipse cx="160" cy="115" rx="108" ry="35" fill="#0c3523"/>
  <polygon points="92,92 228,92 256,138 64,138" fill="url(#sp${i})"/>
  <g fill="#fff" opacity=".06"><polygon points="106,92 120,92 104,138 86,138"/><polygon points="134,92 148,92 141,138 123,138"/><polygon points="162,92 176,92 178,138 160,138"/><polygon points="190,92 204,92 215,138 197,138"/></g>
  <g fill="none" stroke="#e8fff1" stroke-opacity=".75" stroke-width=".9"><polygon points="92,92 228,92 256,138 64,138"/><line x1="160" y1="92" x2="160" y2="138"/><ellipse cx="160" cy="115" rx="16" ry="7"/><polygon points="89,97 110,97 88,133 67,133"/><polygon points="231,97 210,97 232,133 253,133"/></g>
  ${[[34, 22], [286, 22], [104, 6], [216, 6]].map(luz).join('')}</svg>`;
}
const pizarra = `<svg class="pz" viewBox="0 0 200 130" aria-hidden="true"><g fill="none" stroke="#19d3ff" stroke-width="1.5"><rect x="4" y="4" width="192" height="122" rx="4"/><line x1="100" y1="4" x2="100" y2="126"/><circle cx="100" cy="65" r="18"/><rect x="4" y="35" width="30" height="60"/><rect x="166" y="35" width="30" height="60"/><path d="M40 90 Q70 40 120 50" stroke-dasharray="4 4"/><path d="M118 46l6 4-7 3"/></g><g fill="#19d3ff">${[[50, 30], [60, 95], [80, 65], [130, 35], [140, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g><g stroke="#fff" stroke-width="2">${[[150, 60], [120, 100], [160, 30]].map(([x, y]) => `<path d="M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8"/>`).join('')}</g></svg>`;

/* gráficos */
function donut(segs, big, sub, S0 = 150) {
  const r = 56, C = 2 * Math.PI * r; let a = 0;
  const g = segs.filter(s => s.v > 0).map(s => { const L = s.v * C, d = Math.max(L - (segs.length > 1 ? 3 : 0), 0); const el = `<circle cx="75" cy="75" r="${r}" fill="none" stroke="${s.c}" stroke-width="16" stroke-dasharray="${d.toFixed(1)} ${(C - d).toFixed(1)}" stroke-dashoffset="${(-a).toFixed(1)}" transform="rotate(-90 75 75)"><title>${esc(s.t)}</title></circle>`; a += L; return el; }).join('');
  return `<svg class="dn" viewBox="0 0 150 150" width="${S0}" height="${S0}" role="img" aria-label="${esc(segs.map(s => s.t).join(', '))}"><circle cx="75" cy="75" r="${r}" fill="none" stroke="#16223d" stroke-width="16"/>${g}<text x="75" y="76" text-anchor="middle" font-size="28" font-weight="800" fill="#fff" font-family="Inter,sans-serif">${big}</text><text x="75" y="97" text-anchor="middle" font-size="12" fill="#b9c6e2" font-family="Inter,sans-serif">${sub}</text></svg>`;
}
function lineas(series, o = {}) {
  const W = o.w || 340, H = o.h || 170, L = 30, R = 10, T = 10, B = o.xLab ? 22 : 8;
  const n = Math.max(0, ...series.map(s => s.pts.length)); if (!n) return '<div class="vacio">Sin datos.</div>';
  const mx = o.yMax ?? Math.max(1, ...series.flatMap(s => s.pts.map(p => p.y)));
  const X = i => L + (n === 1 ? (W - L - R) / 2 : i / (n - 1) * (W - L - R)), Y = v => T + (1 - v / mx) * (H - T - B), yf = o.yfmt || (v => nf(v, v % 1 ? 1 : 0));
  const tk = [0, mx / 2, mx];
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria || 'gráfico de líneas')}">${tk.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="#1b2741" ${t ? 'stroke-dasharray="3 4"' : ''}/><text x="${L - 6}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#8c9ab6" font-family="Inter,sans-serif">${yf(t)}</text>`).join('')}
   ${series.map(s => `<polyline fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" points="${s.pts.map((p, i) => X(i).toFixed(1) + ',' + Y(p.y).toFixed(1)).join(' ')}"/>${s.pts.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${n > 40 ? 1.6 : n > 15 ? 2.6 : 4}" fill="${s.c}" stroke="#0a1224" stroke-width="2"><title>${p.t}</title></circle><circle cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="11" fill="transparent"><title>${p.t}</title></circle>`).join('')}`).join('')}
   ${o.xLab ? `<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle" font-size="10.5" fill="#8c9ab6" font-family="Inter,sans-serif">${esc(o.xLab)}</text>` : ''}</svg></div>`;
}

/* piezas del análisis de partido */
function opCaja(p, k, lbl, click) {
  const c = cuota(p, k), f = fin(p) && !oculto(p), w = f && gana(k, p);
  const pr = prob(p, k), vePr = pr != null && !(S.cfg.ciegas && !S.revelado && S.cfg.modoJuego === 'intuitiva'), inner = `<small>${lbl}</small><b class="${vePr ? '' : 'nd'}">${vePr ? nf(100 * pr, 0) + '%' : '—'}</b><small>${c ? 'cuota ref. ' + nf(c.v) + (c.est ? '*' : '') : 'sin cuota'}</small>`, tt = c ? 'Cuota ' + (c.est ? 'estimada (demostración)' : 'real') : 'Sin cuota real';
  return click ? `<button type="button" class="oc ${w ? 'w' : ''}" data-pick="${p.id}" data-v="${k}" aria-pressed="${S.intu[p.id] === k}" title="${tt}">${inner}</button>` : `<div class="oc ${w ? 'w' : ''}" title="${tt}">${inner}</div>`;
}
function mercadosCaja(p) {
  const click = FLAG.seleccionManual && fin(p);
  return `<div class="mg"><div class="mg-t">Resultado final (1X2)</div><div class="ocs">${opCaja(p, '1', '1 · Local', click)}${opCaja(p, 'X', 'X · Empate', click)}${opCaja(p, '2', '2 · Visitante', click)}</div></div>
  <div class="mg"><div class="mg-t">Doble oportunidad</div><div class="ocs">${opCaja(p, '1X', '1X · Local o empate', click)}${opCaja(p, 'X2', 'X2 · Empate o visit.', click)}${opCaja(p, '12', '12 · Local o visit.', click)}</div></div>
  <div class="mg"><div class="mg-t">Goles</div><div class="ocs">${opCaja(p, 'O25', 'Más de 2,5', click)}${opCaja(p, 'U25', 'Menos de 2,5', click)}${opCaja(p, 'BTS', 'Ambos marcan', click)}</div></div>
  <p class="nota">${S.cfg.modo === 'demo' ? '* Cuota simulada (modo demostración): sale de la probabilidad del modelo con 5% de margen. No es la cuota de ninguna casa.' : (p.o?.pre ? 'Número grande: probabilidad del modelo. "Cuota ref.": mediana del mercado (The Odds API), ' + esc(p.o.pre.cap) + ' · solo 1X2; los demás mercados no tienen cuota en el plan gratuito.' : 'Número grande: probabilidad del modelo. "Sin cuota": este partido no tiene cuota de referencia capturada.')}${click ? ' Tocá una opción para elegirla en tu jugada.' : ''}<br>Fuente de cuotas: ${S.cfg.modo === 'demo' ? 'simulación del modelo' : p.o?.pre ? 'The Odds API, mediana de ' + p.o.pre.n + ' casas' : 'sin cuota capturada para este partido'} · Probabilidades: modelo AnalyticData (datos de ${esc(S.gen || '—')}).</p>`;
}
function probBarras(p) {
  if (!p.m) return `<p class="nota">Sin probabilidad: ${p.c === 'CL' ? 'en la Champions League el modelo (Elo entre ligas) cubre solo partidos desde el 01/07/2025 con equipos de 10 o más partidos en el Elo.' : 'no hay historia suficiente de los equipos.'}</p>`;
  return [[nom(p.l) + ' (1)', p.m.p1, COL.l], ['Empate (X)', p.m.px, COL.x], [nom(p.v) + ' (2)', p.m.p2, COL.v]].map(([t, v, c]) => `<div class="pb"><span class="pbl"><i style="background:${c}"></i>${t}</span><span class="tr"><i style="width:${(100 * v).toFixed(1)}%;background:${c}"></i></span><b>${nf(100 * v, 0)}%</b></div>`).join('');
}
const apilada = p => p.m ? `<div class="stk" role="img" aria-label="Local ${nf(100 * p.m.p1, 0)}%, empate ${nf(100 * p.m.px, 0)}%, visitante ${nf(100 * p.m.p2, 0)}%">${[[p.m.p1, COL.l, 'Local'], [p.m.px, '#7b8cf0', 'Empate'], [p.m.p2, COL.v, 'Visitante']].map(([v, c, t]) => `<span style="flex:${v.toFixed(3)};background:${c};color:#0B1220" title="${t}: ${nf(100 * v, 0)}%">${nf(100 * v, 0)}%</span>`).join('')}</div>` : '';
function comparativa(p) {
  const a = estadisticas(p.l, p.f).u10.gen, b = estadisticas(p.v, p.f).u10.gen;
  if (!a.n || !b.n) return '<div class="vacio">Sin partidos previos suficientes en la base.</div>';
  const F = [['Goles a favor (prom.)', a.gf / a.n, b.gf / b.n, 1, ''], ['Goles en contra (prom.)', a.gc / a.n, b.gc / b.n, 1, ''], ['Puntos por partido', (3 * a.g + a.e) / a.n, (3 * b.g + b.e) / b.n, 2, ''], ['Partidos ganados', 100 * a.g / a.n, 100 * b.g / b.n, 0, '%'], ['Más de 2,5 goles', 100 * a.o25 / a.n, 100 * b.o25 / b.n, 0, '%'], ['Ambos marcan', 100 * a.btts / a.n, 100 * b.btts / b.n, 0, '%'], ['Vallas invictas', 100 * a.cero / a.n, 100 * b.cero / b.n, 0, '%']];
  return `<div class="cmph"><span>${crest(p.l, 'sm')} ${nom(p.l)}</span><span>${nom(p.v)} ${crest(p.v, 'sm')}</span></div><div class="cmp">${F.map(([t, x, y, d, u]) => { const m = Math.max(x, y) || 1; return `<span class="v">${nf(x, d)}${u}</span><span class="bl"><i style="width:${(100 * x / m).toFixed(1)}%;background:${COL.l}"></i></span><span class="lb">${t}</span><span class="br"><i style="width:${(100 * y / m).toFixed(1)}%;background:${COL.v}"></i></span><span class="v r">${nf(y, d)}${u}</span>`; }).join('')}</div>
  <p class="nota">Últimos ${a.n} y ${b.n} partidos antes de este encuentro (todas las competiciones de la base). Posesión, córners y tarjetas: sin fuente todavía.</p>`;
}
function kpiStrip(p) {
  const m = p.m, r = riesgo(m);
  return `<div class="kst"><div><span class="kt">${ic('target', 16)} Goles esperados</span><div class="kv kv2"><span>${m ? nf(gEsp(p).eh) : '—'}<small>${nom(p.l)}</small></span><span>${m ? nf(gEsp(p).ea) : '—'}<small>${nom(p.v)}</small></span></div><small>${m && m.mod === 'eloCL' ? 'estimación: promedio de la Champions repartido según el Elo' : (m && m.eh != null ? 'modelo v2, Dixon-Coles (no es xG)' : 'modelo Poisson (no es xG)')}</small></div>
  <div><span class="kt">${ic('compare', 16)} Ambos marcan</span><div class="kv">${m ? nf(100 * pBTTS(m), 0) + '%' : '—'}</div><small>probabilidad del modelo</small></div>
  <div><span class="kt">${ic('ball', 16)} Más de 2,5 goles</span><div class="kv">${m ? nf(100 * pO25(m), 0) + '%' : '—'}</div><small>probabilidad del modelo</small></div>
  ${(I => `<div><span class="kt">${ic('scale', 16)} Margen del mercado</span><div class="kv${I ? '' : ' nd'}">${I ? nf(100 * I.mg, 1) + '%' : '—'}</div><small>${I ? 'cuota de referencia, The Odds API' : 'sin cuota capturada'}</small></div>`)(implicita(p.o?.pre))}
  <div><span class="kt">${ic('bars', 16)} Nivel de riesgo</span><div class="kv">${r ? `<span class="riesgo ${r[1]}">${r[0]}</span>` : '—'}</div><small>según el modelo</small></div></div>`;
}
function tendencia(p) {
  const s = [[p.l, COL.l], [p.v, COL.v]].map(([id, c]) => ({c, pts: ultimosDe(id, p.f, 10).reverse().map(q => { const gf = q.l === id ? q.gl : q.gv; return {y: gf, t: `${nom(id)}: ${gf} gol${gf === 1 ? '' : 'es'} contra ${q.l === id ? nom(q.v) : nom(q.l)} (${fecha(q.f)})`}; })}));
  return `<div class="lg2"><span><i style="background:${COL.l}"></i>${nom(p.l)}</span><span><i style="background:${COL.v}"></i>${nom(p.v)}</span></div>` + lineas(s, {yMax: Math.max(4, ...s.flatMap(x => x.pts.map(q => q.y))), xLab: 'Goles marcados en los últimos 10 partidos (del más viejo al más reciente)', aria: 'Goles marcados por partido de cada equipo'});
}
function dist(p) {
  if (!p.m) return probBarras(p);
  const k = [[p.m.p1, COL.l, nom(p.l) + ' (1)'], [p.m.px, COL.x, 'Empate (X)'], [p.m.p2, COL.v, nom(p.v) + ' (2)']], top = k.reduce((a, b) => b[0] > a[0] ? b : a);
  return `<div class="dist">${donut(k.map(([v, c, t]) => ({v, c, t: `${t}: ${nf(100 * v, 0)}%`})), nf(100 * top[0], 0) + '%', top[2].replace(/ \(.\)$/, '').slice(0, 16))}<ul>${k.map(([v, c, t]) => `<li><span><i style="background:${c}"></i>${t}</span><b>${nf(100 * v, 0)}%</b></li>`).join('')}</ul></div><p class="nota">Modelo preliminar sin validar: solo usa partidos anteriores a este.</p>`;
}
function resumen(p) {
  const a = estadisticas(p.l, p.f).u10.gen, b = estadisticas(p.v, p.f).u10.gen, out = [];
  if (a.n && b.n) { const pa = (3 * a.g + a.e) / a.n, pb = (3 * b.g + b.e) / b.n;
    out.push(Math.abs(pa - pb) < .15 ? `Forma pareja: ${nf(pa)} y ${nf(pb)} puntos por partido en los últimos 10.` : `${pa > pb ? nom(p.l) : nom(p.v)} llega con mejor forma: ${nf(Math.max(pa, pb))} puntos por partido contra ${nf(Math.min(pa, pb))} (últimos 10).`);
    out.push(`${nom(p.l)} marca ${nf(a.gf / a.n)} y recibe ${nf(a.gc / a.n)} goles por partido; ${nom(p.v)} marca ${nf(b.gf / b.n)} y recibe ${nf(b.gc / b.n)}.`); }
  if (p.m) { const r = riesgo(p.m); out.push(`Probabilidad de más de 2,5 goles según el modelo: ${nf(100 * pO25(p.m), 0)}%. Ambos marcan: ${nf(100 * pBTTS(p.m), 0)}%.`);
    out.push(`Nivel de riesgo: <span class="riesgo sm ${r[1]}">${r[0]}</span> (el resultado más probable tiene ${nf(100 * Math.max(p.m.p1, p.m.px, p.m.p2), 0)}%).`); }
  const H = h2h(p); if (H.length) { const gl = H.filter(q => q.l === p.l ? q.gl > q.gv : q.gv > q.gl).length, gv = H.filter(q => q.l === p.v ? q.gl > q.gv : q.gv > q.gl).length; out.push(`Enfrentamientos previos en la base: ${H.length}. ${nom(p.l)} ganó ${gl}, ${nom(p.v)} ${gv} y ${H.length - gl - gv} fueron empate.`); }
  else out.push('No hay enfrentamientos previos en la base (temporadas 2024 a 2026).');
  out.push('Sin cuotas reales no se puede medir si la cuota tiene valor.');
  return `<ul class="res">${out.map(t => `<li>${ic('info', 16)}<span>${t}</span></li>`).join('')}</ul>`;
}
function otrosMercados(p) {
  const a = estadisticas(p.l, p.f).u10.gen, b = estadisticas(p.v, p.f).u10.gen;
  return `<details class="om"><summary>${ic('ball', 16)} Goles (más / menos)</summary><div>${p.m ? `Modelo: más de 2,5 goles ${nf(100 * pO25(p.m), 0)}% · ambos marcan ${nf(100 * pBTTS(p.m), 0)}%.<br>` : ''}${a.n ? `Últimos 10 con más de 2,5 goles: ${nom(p.l)} ${a.o25}/${a.n}, ${nom(p.v)} ${b.o25}/${b.n}.` : ''}<br>Sin cuotas de este mercado. Todavía no se puede elegir en la jugada.</div></details>
  <details class="om"><summary>${ic('flag', 16)} Córners</summary><div>Sin datos: la fuente actual (football-data.org, plan gratuito) no trae córners.</div></details>
  <details class="om"><summary><span style="display:inline-block;width:12px;height:16px;border-radius:2px;background:#f5c518;margin:0 2px"></span> Tarjetas</summary><div>Sin datos: la fuente actual no trae tarjetas.</div></details>
  <details class="om"><summary>${ic('grid', 16)} Otros mercados</summary><div>Hándicap, marcador exacto, primer gol: pendientes de una fuente con eventos y cuotas.</div></details>`;
}
function cabecera(p) {
  const C = comp(p.c), ocu = oculto(p), f = fin(p) && !ocu;
  return `<section class="pan acab"><div class="art">${estadio()}</div>
  <div class="duelo"><div class="lado">${crest(p.l, 'xxl')}<b>${nom(p.l)}</b>${fdots(p.l, p.f)}</div>
   <div class="centro">${compIco(C, 'lg')}<small>${esc(C.n)}</small><small>${esc(etapa(p))}</small><span class="vsx">${f || adj(p) ? `${p.gl} - ${p.gv}` : ocu ? '? - ?' : 'VS'}</span>${adj(p) ? '<small class="tag">Resultado adjudicado por decisión: cuenta en la tabla, no en estadísticas ni en el modelo</small>' : ''}<small>${ic('cal', 14)} ${f || ocu ? fecha(p.f, true) : cuando(p.f)}</small>${ocu ? '<span class="tag">resultado oculto</span>' : ''}${f && p.hl != null ? `<small>descanso ${p.hl}-${p.hv}</small>` : ''}<small class="estp">${esc(ESTADO[p.st] || p.st)} · datos al ${esc((S.gen || '').slice(0, 10) || '—')}</small>${chipCalidad(p)}</div>
   <div class="lado">${crest(p.v, 'xxl')}<b>${nom(p.v)}</b>${fdots(p.v, p.f)}</div></div>
  <div class="pres"><h3>Probabilidad de resultado</h3>${probBarras(p)}</div></section>`;
}
/* ---------- Orden integral: centro de análisis en 10 pestañas ---------- */
const FLAG = {seleccionManual: false, monedaReal: false}; /* monedaReal: Plan Maestro v2, D2 (FAVIO 2026-12-04): el ROI teórico se expresa en unidades; los botones USD/ARS quedan ocultos, el código se conserva */ // Orden integral, punto 18: la elección manual de cuotas queda oculta (el código se conserva)
const ESTADO = {FINISHED: 'Finalizado', TIMED: 'Programado', SCHEDULED: 'Programado', IN_PLAY: 'En juego', PAUSED: 'Entretiempo', POSTPONED: 'Postergado', SUSPENDED: 'Suspendido', CANCELLED: 'Cancelado', AWARDED: 'Adjudicado'};
const esCopa = c => c === 'CL';
const ldj = (q, tid) => { const a = q.l === tid ? q.gl : q.gv, b = q.l === tid ? q.gv : q.gl; return {gf: a, gc: b, r: a > b ? 'V' : a === b ? 'E' : 'D', loc: q.l === tid, hf: q.hl == null ? null : q.l === tid ? q.hl : q.hv, hc: q.hl == null ? null : q.l === tid ? q.hv : q.hl}; };
const AF = () => S.ui.af || (S.ui.af = {amb: 'gen', n: '10', comp: 'todas', modo: 'prom'});
// partidos de un equipo antes del encuentro, según los filtros
function muestra(tid, p, f, lado) {
  let L = S.P.filter(q => fin(q) && (q.l === tid || q.v === tid) && q.f < p.f);
  if (f.comp === 'misma') L = L.filter(q => q.c === p.c);
  const amb = f.amb === 'lv' ? lado : f.amb;
  if (amb === 'loc') L = L.filter(q => q.l === tid); else if (amb === 'vis') L = L.filter(q => q.v === tid);
  L.sort((a, b) => b.f.localeCompare(a.f));
  if (f.n === 'temp') L = L.filter(q => q.t === p.t); else if (/^\d+d$/.test(f.n)) { const d = new Date(new Date(p.f) - parseInt(f.n) * 864e5).toISOString(); L = L.filter(q => q.f >= d); } else if (f.n === 'ant') L = L.filter(q => q.t < p.t); else if (f.n !== 'todo') L = L.slice(0, +f.n);
  return L;
}
function agregar(L, tid) {
  const x = L.map(q => ldj(q, tid)), n = x.length, o = {n, V: 0, E: 0, D: 0, gf: 0, gc: 0, cero: 0, sinm: 0, btts: 0, ov: {}, nh: 0, hf: 0, hc: 0, sf: 0, sc: 0, mxV: 0, mxSinP: 0, mxD: 0};
  let rV = 0, rS = 0, rD = 0;
  for (const a of [...x].reverse()) { o[a.r]++; o.gf += a.gf; o.gc += a.gc; if (!a.gc) o.cero++; if (!a.gf) o.sinm++; if (a.gf && a.gc) o.btts++;
    for (const l of [0.5, 1.5, 2.5, 3.5, 4.5, 5.5]) o.ov[l] = (o.ov[l] || 0) + (a.gf + a.gc > l ? 1 : 0);
    if (a.hf != null) { o.nh++; o.hf += a.hf; o.hc += a.hc; o.sf += a.gf - a.hf; o.sc += a.gc - a.hc; }
    rV = a.r === 'V' ? rV + 1 : 0; rS = a.r !== 'D' ? rS + 1 : 0; rD = a.r === 'D' ? rD + 1 : 0; o.mxV = Math.max(o.mxV, rV); o.mxSinP = Math.max(o.mxSinP, rS); o.mxD = Math.max(o.mxD, rD); }
  o.pts = 3 * o.V + o.E; o.ind = n ? Math.round(100 * o.pts / (3 * n)) : null; o.actual = x.length ? (() => { const r0 = x[0].r; let k = 0; while (k < x.length && x[k].r === r0) k++; return k + ' ' + {V: 'victoria', E: 'empate', D: 'derrota'}[r0] + (k > 1 ? (r0 === 'V' ? 's' : r0 === 'E' ? 's' : 's') : ''); })() : '—';
  return o;
}
const bAF = (k, ops) => `<div class="seg" role="group">${ops.map(([v, t]) => `<button data-af="${k}" data-afv="${v}" aria-pressed="${AF()[k] === v}">${t}</button>`).join('')}</div>`;
const filtrosAF = (modo = true) => `<div class="afil">${bAF('amb', [['gen', 'Global'], ['loc', 'Local'], ['vis', 'Visitante'], ['lv', 'Local vs visitante']])}<label class="selp">Período <select data-afsel="n">${[['3', 'Últimos 3'], ['5', 'Últimos 5'], ['6', 'Últimos 6'], ['10', 'Últimos 10'], ['12', 'Últimos 12'], ['15', 'Últimos 15'], ['20', 'Últimos 20'], ['30', 'Últimos 30'], ['50', 'Últimos 50'], ['100', 'Últimos 100'], ['500', 'Últimos 500'], ['30d', 'Últimos 30 días'], ['90d', 'Últimos 90 días'], ['180d', 'Últimos 180 días'], ['365d', 'Últimos 365 días'], ['temp', 'Temporada actual'], ['ant', 'Temporadas anteriores'], ['todo', 'Todo el historial']].map(([v, t]) => `<option value="${v}" ${AF().n === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${bAF('comp', [['misma', 'Esta competición'], ['todas', 'Todas']])}${modo ? bAF('modo', [['tot', 'Totales'], ['prom', 'Promedios'], ['pct', 'Porcentajes'], ['rach', 'Rachas']]) : ''}</div>`;
const PER_TXT = n => ({temp: 'temporada actual', ant: 'temporadas anteriores', todo: 'todo el historial disponible'})[n] || (/^\d+d$/.test(n) ? 'últimos ' + parseInt(n) + ' días antes del partido' : 'últimos ' + n + ' partidos');
/* Ficha de origen (Plan Maestro v2, Fase 1 y punto 6): período, fuente y fecha de los datos junto a cada muestra */
const origenTxt = () => `<span class="origen">Período: ${PER_TXT(AF().n)}${AF().amb === 'loc' ? ', solo de local' : AF().amb === 'vis' ? ', solo de visitante' : AF().amb === 'lv' ? ', local de local y visitante de visitante' : ''}${AF().comp === 'misma' ? ', misma competición' : ''}. Fuente: resultados de football-data.org (plan gratuito). Datos actualizados: ${esc(fecha(S.gen))}.</span>`;
const muestraTxt = (a, b, p) => `<p class="nota">${origenTxt()} Muestra: ${a.n} partidos de ${nom(p.l)} y ${b.n} de ${nom(p.v)}, siempre anteriores a este encuentro.${/^\d+$/.test(AF().n) && (a.n < +AF().n || b.n < +AF().n) ? ' La base tiene menos partidos que los pedidos: se usan todos los disponibles (cobertura parcial).' : ''}${a.n < 10 || b.n < 10 ? ' <b class="warn">Muestra chica (menos de 10): solo exploratoria.</b>' : a.n >= 30 && b.n >= 30 ? ' Muestra representativa (30 o más).' : ' Muestra intermedia (10 a 29).'}</p>`;
function barraCmp(t, x, y, fmt) { const m = Math.max(x, y) || 1; return `<span class="v">${fmt(x)}</span><span class="bl"><i style="width:${(100 * x / m).toFixed(1)}%;background:${COL.l}"></i></span><span class="lb">${t}</span><span class="br"><i style="width:${(100 * y / m).toFixed(1)}%;background:${COL.v}"></i></span><span class="v r">${fmt(y)}</span>`; }
function comparativa2(p) {
  const f = AF(), A = muestra(p.l, p, f, 'loc'), B = muestra(p.v, p, f, 'vis'), a = agregar(A, p.l), b = agregar(B, p.v);
  if (!a.n || !b.n) return filtrosAF() + '<div class="vacio">Sin partidos suficientes con estos filtros.</div>';
  let filas;
  if (f.modo === 'rach') filas = [['Racha actual', a.actual, b.actual, 1], ['Máx. victorias seguidas', a.mxV, b.mxV], ['Máx. partidos sin perder', a.mxSinP, b.mxSinP], ['Máx. derrotas seguidas', a.mxD, b.mxD]].map(([t, x, y, txt]) => txt ? `<span class="v">${x}</span><span></span><span class="lb">${t}</span><span></span><span class="v r">${y}</span>` : barraCmp(t, x, y, v => v));
  else { const K = [['Partidos', 'n', 0], ['Victorias', 'V'], ['Empates', 'E'], ['Derrotas', 'D'], ['Puntos', 'pts'], ['Goles a favor', 'gf'], ['Goles en contra', 'gc'], ['Sin recibir goles', 'cero'], ['Sin marcar', 'sinm'], ['Ambos marcan', 'btts']];
    const val = (o, k) => f.modo === 'tot' || k === 'n' ? o[k] : f.modo === 'prom' ? o[k] / o.n : 100 * o[k] / (k === 'pts' ? 3 * o.n : ['gf', 'gc'].includes(k) ? (o.gf + o.gc || 1) : o.n);
    const fm = k => v => k === 'n' || f.modo === 'tot' ? nf(v, 0) : f.modo === 'prom' ? nf(v, 2) : nf(v, 0) + '%';
    filas = K.map(([t, k]) => barraCmp(t + (f.modo === 'prom' && k !== 'n' ? ' (por partido)' : f.modo === 'pct' && k === 'pts' ? ' (% de los posibles)' : f.modo === 'pct' && ['gf', 'gc'].includes(k) ? ' (% del total)' : ''), val(a, k), val(b, k), fm(k)));
    filas.push(`<span class="v">${sg(a.gf - a.gc, 0)}</span><span></span><span class="lb">Diferencia de goles</span><span></span><span class="v r">${sg(b.gf - b.gc, 0)}</span>`); }
  return `${filtrosAF()}<div class="cmph"><span>${crest(p.l, 'sm')} ${nom(p.l)}</span><span>${nom(p.v)} ${crest(p.v, 'sm')}</span></div><div class="cmp">${filas.join('')}</div>${muestraTxt(a, b, p)}
  <p class="nota">Los colores identifican a cada equipo, no indican cuál es mejor (más goles en contra no es mejor).</p>
  <details class="om"><summary>${ic('info', 16)} Córners, tarjetas, remates, remates al arco, posesión, xG y xGA</summary><div>No se muestran: la fuente actual no los trae. Se agregan cuando se conecte un proveedor autorizado. No se completan con valores inventados.</div></details>`;
}
// forma reciente con V/E/D, diferencia de goles e índice 0-100
const chipVED = (q, tid) => { const a = ldj(q, tid), d = a.gf - a.gc; return `<a class="ved ${a.r}" href="#partido-${q.id}" title="${fecha(q.f)} · ${nom(q.l)} ${q.gl}-${q.gv} ${nom(q.v)}">${a.r}<small>${d > 0 ? '+' : ''}${d}</small></a>`; };
function filaHist(q, tid) { const a = ldj(q, tid), d = a.gf - a.gc;
  return `<a class="h2r" href="#partido-${q.id}" aria-label="${fecha(q.f)}: ${nom(q.l)} ${q.gl} a ${q.gv} ${nom(q.v)}"><span class="hd">${fecha(q.f)}<small>${esc(comp(q.c).n)} · ${esc(etapa(q) || '—')}</small></span><span class="tg ${esCopa(q.c) ? 'copa' : 'liga'}">${esCopa(q.c) ? 'Copa' : 'Liga'}</span><span class="ht l">${crest(q.l, 'sm')}<span>${nom(q.l)}</span></span><span class="hs">${q.gl} - ${q.gv}${q.hl != null ? `<small>1T ${q.hl}-${q.hv}</small>` : ''}</span><span class="ht v">${crest(q.v, 'sm')}<span>${nom(q.v)}</span></span><span class="hc">${a.loc ? 'L' : 'V'}</span><span class="ved ${a.r}">${a.r}<small>${d > 0 ? '+' : ''}${d}</small></span></a>`; }
function forma2(p) {
  const f = AF(), nmax = S.ui.nh || 10;
  return filtrosAF(false) + `<p class="nota">${origenTxt()}</p><div class="vs2">${[[p.l, 'loc'], [p.v, 'vis']].map(([id, lado]) => { const L = muestra(id, p, f, lado), o = agregar(L, id), U5 = L.slice(0, 5).reverse();
    return `<section class="pan"><div class="fr"><h2 style="margin:0;display:flex;gap:8px;align-items:center">${crest(id)} ${nom(id)}</h2></div>
    <div class="vedrow">${U5.map(q => chipVED(q, id)).join('') || '<span class="nota">sin partidos</span>'}</div>
    <div class="indice"><div><b>${o.ind ?? '—'}</b><small>/100</small></div><span>Índice de rendimiento<br><small>% de puntos obtenidos sobre los posibles en ${o.n} partido${o.n === 1 ? '' : 's'}. No es la probabilidad de ganar el próximo.</small></span></div>
    <div class="hlist">${L.slice(0, nmax).map(q => filaHist(q, id)).join('') || '<p class="nota">Sin partidos previos con estos filtros.</p>'}</div></section>`; }).join('')}</div>
  <div class="fila-btn" style="justify-content:center;margin-top:10px"><button class="btn" data-nh="${nmax + 10}">Ver más partidos</button><a class="btn" href="#calendario">Calendario completo</a></div>
  <p class="nota">V victoria · E empate · D derrota, con la diferencia de goles. Tocá un resultado para ver ese partido. L/V: jugó de local o visitante.</p>
  <section class="pan" style="margin-top:12px"><h2>Puntos acumulados en la temporada</h2>${evolPuntos(p)}</section>`;
}
function evolPuntos(p) {
  const s = [[p.l, COL.l], [p.v, COL.v]].map(([id, c]) => { let acc = 0; return {c, pts: S.P.filter(q => fin(q) && q.c === p.c && q.t === p.t && q.f < p.f && (q.l === id || q.v === id)).sort((a, b) => a.f.localeCompare(b.f)).map(q => { const a = ldj(q, id); acc += a.r === 'V' ? 3 : a.r === 'E' ? 1 : 0; return {y: acc, t: `${nom(id)}: ${acc} pts tras ${fecha(q.f)} (${q.gl}-${q.gv})`}; })}; });
  if (!s[0].pts.length && !s[1].pts.length) return '<div class="vacio">Sin partidos de esta competición y temporada antes del encuentro.</div>';
  return `<div class="lg2"><span><i style="background:${COL.l}"></i>${nom(p.l)}</span><span><i style="background:${COL.v}"></i>${nom(p.v)}</span></div>` + lineas(s, {xLab: 'Partidos jugados en la temporada', aria: 'Puntos acumulados', w: 760, h: 220});
}
// tabla de posiciones calculada con resultados reales anteriores al partido
function tablaPos(c, t, hasta, modo) {
  const T = {}; const row = id => T[id] || (T[id] = {id, pj: 0, v: 0, e: 0, d: 0, gf: 0, gc: 0, ult: []});
  const L = S.P.filter(q => q.c === c && q.t === t && (fin(q) || adj(q)) && q.f < hasta).sort((a, b) => a.f.localeCompare(b.f));
  for (const q of S.P) if (q.c === c && q.t === t) { row(q.l); row(q.v); }
  for (const q of L) for (const [id, loc] of [[q.l, true], [q.v, false]]) { if (modo === 'loc' && !loc) continue; if (modo === 'vis' && loc) continue; const r = row(id), a = ldj(q, id); r.ult.push(a.r); }
  for (const r of Object.values(T)) { const qs = L.filter(q => (modo !== 'vis' && q.l === r.id) || (modo !== 'loc' && q.v === r.id)); const use = modo === 'forma' ? qs.slice(-5) : qs;
    for (const q of use) { const a = ldj(q, r.id); r.pj++; r[{V: 'v', E: 'e', D: 'd'}[a.r]]++; r.gf += a.gf; r.gc += a.gc; } r.pts = 3 * r.v + r.e; r.dg = r.gf - r.gc; r.ult = r.ult.slice(-5); }
  return Object.values(T).sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || nom(a.id).localeCompare(nom(b.id)));
}
function clasificacion(p) {
  if (esCopa(p.c)) return '<div class="vacio">Champions League: la tabla de la fase de liga se agrega cuando la fuente informe las fases. Por ahora no se calcula para no mezclar etapas.</div>';
  const modo = S.ui.tmodo || 'gen', T = tablaPos(p.c, p.t, p.f, modo);
  return `<div class="afil"><div class="seg" role="group">${[['gen', 'General'], ['loc', 'Local'], ['vis', 'Visitante'], ['forma', 'Forma (últ. 5)']].map(([k, t]) => `<button data-tmodo="${k}" aria-pressed="${modo === k}">${t}</button>`).join('')}</div></div>
  <div class="scroll tpos"><table class="t"><thead><tr><th>#</th><th class="eq">Equipo</th><th>PJ</th><th>V</th><th>E</th><th>D</th><th>GF</th><th>GC</th><th>DG</th><th>Pts</th><th>Últimos 5</th></tr></thead><tbody>
  ${T.map((r, i) => `<tr class="${r.id === p.l || r.id === p.v ? 'hl' : ''}"><td>${i + 1}</td><td class="eq">${crest(r.id, 'sm')} ${nom(r.id)}</td><td>${r.pj}</td><td>${r.v}</td><td>${r.e}</td><td>${r.d}</td><td>${r.gf}</td><td>${r.gc}</td><td>${sg(r.dg, 0)}</td><td><b>${r.pts}</b></td><td><span class="vedmini">${r.ult.map(x => `<i class="${x}">${x}</i>`).join('')}</span></td></tr>`).join('')}</tbody></table></div>
  <p class="nota">Calculada con los resultados reales de la temporada ${p.t}/${String(p.t + 1).slice(2)} anteriores a este partido. Desempate: puntos, diferencia y goles a favor (cada liga tiene reglas propias). Zonas de copas, ascenso y descenso: pendientes de cargar las reglas oficiales de cada liga.</p>
  <section class="pan" style="margin-top:12px"><h2>Posición por fecha</h2>${evolPos(p)}</section>`;
}
function evolPos(p, tam = {w: 760, h: 220}) {
  const mds = [...new Set(S.P.filter(q => q.c === p.c && q.t === p.t && fin(q) && q.f < p.f && q.md).map(q => q.md))].sort((a, b) => a - b);
  if (mds.length < 2) return '<div class="vacio">Todavía no hay suficientes fechas jugadas.</div>';
  const N = new Set(S.P.filter(q => q.c === p.c && q.t === p.t).flatMap(q => [q.l, q.v])).size;
  const s = [[p.l, COL.l], [p.v, COL.v]].map(([id, c]) => ({c, pts: mds.map(md => { const lim = S.P.filter(q => q.c === p.c && q.t === p.t && q.md === md && fin(q)).map(q => q.f).sort().pop(); const T = tablaPos(p.c, p.t, lim + 'Z', 'gen'); const pos = T.findIndex(r => r.id === id) + 1; return {y: N + 1 - pos, t: `${nom(id)}: ${pos}.º tras la fecha ${md}`}; })}));
  return `<div class="lg2"><span><i style="background:${COL.l}"></i>${nom(p.l)}</span><span><i style="background:${COL.v}"></i>${nom(p.v)}</span></div>` + lineas(s, {yMax: N, yfmt: v => v < 1 ? '' : (N + 1 - Math.round(v)) + '.º', xLab: `Fechas 1 a ${mds[mds.length - 1]} · el 1.º arriba`, aria: 'Posición en la tabla por fecha', ...tam});
}
// H2H
function h2h2(p) {
  const H = h2h(p), n = H.length;
  if (!n) return '<div class="vacio">Sin enfrentamientos previos en la base (temporadas 2024 a 2026).</div>';
  const gA = H.reduce((s, q) => s + (q.l === p.l ? q.gl : q.gv), 0), gB = H.reduce((s, q) => s + (q.l === p.v ? q.gl : q.gv), 0);
  const wA = H.filter(q => ldj(q, p.l).r === 'V').length, wB = H.filter(q => ldj(q, p.v).r === 'V').length, e = n - wA - wB;
  const tot = q => q.gl + q.gv, pct = k => nf(100 * k / n, 0) + '%';
  const mismaLocalia = H.filter(q => q.l === p.l), mlA = mismaLocalia.filter(q => q.gl > q.gv).length;
  return `${n < 5 ? `<div class="alerta warn">Solo ${n} enfrentamiento${n === 1 ? '' : 's'} en la base: la muestra es insuficiente para sacar conclusiones sólidas.</div>` : ''}
  <div class="h2hk"><div><b style="color:${COL.l}">${wA}</b><small>${nom(p.l)} (${pct(wA)})</small></div><div><b>${e}</b><small>Empates (${pct(e)})</small></div><div><b style="color:${COL.v}">${wB}</b><small>${nom(p.v)} (${pct(wB)})</small></div></div>
  <div class="mkt3">${[['Goles de ' + nom(p.l), gA], ['Goles de ' + nom(p.v), gB], ['Promedio de goles', nf((gA + gB) / n, 2)], ['Ambos marcan', pct(H.filter(q => q.gl && q.gv).length)], ['Más de 1,5', pct(H.filter(q => tot(q) > 1.5).length)], ['Más de 2,5', pct(H.filter(q => tot(q) > 2.5).length)], ['Más de 3,5', pct(H.filter(q => tot(q) > 3.5).length)], [`Con ${nom(p.l)} de local`, mismaLocalia.length ? `${mlA} de ${mismaLocalia.length} ganados` : '—']].map(([t, v]) => `<div><small>${t}</small><b>${v}</b></div>`).join('')}</div>
  <p class="nota">Período: ${fecha(H[n - 1].f)} a ${fecha(H[0].f)} · ${n} partido${n === 1 ? '' : 's'}.</p>${H.map(q => filaHist(q, p.l)).join('')}`;
}
// goles, córners y tarjetas
function goles2(p) {
  const f = AF(), A = muestra(p.l, p, f, 'loc'), B = muestra(p.v, p, f, 'vis'), a = agregar(A, p.l), b = agregar(B, p.v), per = S.ui.gper || 'ft';
  if (!a.n || !b.n) return filtrosAF(false) + '<div class="vacio">Sin partidos suficientes con estos filtros.</div>';
  const golesDe = (L, tid) => L.map(q => { const x = ldj(q, tid); if (per === 'ft') return [x.gf, x.gc]; if (x.hf == null) return null; return per === '1t' ? [x.hf, x.hc] : [x.gf - x.hf, x.gc - x.hc]; }).filter(Boolean);
  const GA = golesDe(A, p.l), GB = golesDe(B, p.v), fr = (G, fn) => { if (!G.length) return '—'; const k = G.filter(fn).length; return G.length < 10 ? `<span style="opacity:.62;font-size:.92em" title="Muestra chica: ${k} de ${G.length} partidos. No alcanza para un porcentaje.">${k} de ${G.length}</span>` : nf(100 * k / G.length, 0) + '%'; };   // con menos de 10 partidos, "2 de 2" y no un 100 % (FAVIO 8-dic)
  const pre = per === 'ft' ? 'T' : per === '1t' ? 'H1' : 'H2', ft = per === 'ft';
  /* cada fila se puede sumar a la boleta (FAVIO 8-dic: "no me deja seleccionar y cargar mi boleta"): [texto, frecuencia, código del partido, código local, código visitante] */
  const filas = [...(S.ui.gmas ? [0.5, 1.5, 2.5, 3.5, 4.5, 5.5] : [1.5, 2.5, 3.5]).flatMap(l => [[`Más de ${nf(l, 1)}`, g => g[0] + g[1] > l, `${pre}:o:${l}`], [`Menos de ${nf(l, 1)}`, g => g[0] + g[1] < l, `${pre}:u:${l}`]]), ['Ambos marcan', g => g[0] && g[1], ft && 'btts'], ['Ambos no marcan', g => !(g[0] && g[1]), ft && 'nbtts'], ['El equipo marca', g => g[0] > 0, 0, ft && 'L:o:0.5', ft && 'V:o:0.5'], ['Recibe gol', g => g[1] > 0, 0, ft && 'V:o:0.5', ft && 'L:o:0.5'], ['Valla invicta', g => !g[1], 0, ft && 'V:e:0', ft && 'L:e:0'], ['No marca', g => !g[0], 0, ft && 'L:e:0', ft && 'V:e:0']];
  const J = window.ADX && window.ADX.jugada, xj = J && J.leer ? J.leer().find(x => String(x.id) === String(p.id)) : null, ya = cod => !!xj && String(xj.g || '').split('&').includes(cod);
  const bSel = (cod, et) => { if (!cod || !J) return ''; let v = null; try { v = J.golesModelo(p, cod); } catch (e) { v = null; } const on = ya(cod); if (v == null && !on) return `<small class="neu" title="Este partido no tiene modelo AD (pocos partidos de algún equipo): no entra en la boleta.">${et ? esc(et) + ': ' : ''}s/d</small>`; return `<button type="button" class="btn gsel" data-mkadd="${p.id}|g|${cod}" aria-pressed="${on}" title="${on ? 'Quitar de mi boleta' : 'Sumar a mi boleta'}" style="min-height:36px;padding:4px 10px;font-size:13px;${on ? 'background:linear-gradient(180deg,#33EBFF,#0aa5d8);color:#03121f;border-color:#7fe6ff' : ''}">${on ? '✓' : '+'} ${et ? esc(et) + ' ' : ''}${v == null ? 's/d' : nf(100 * v, 1) + '%'}</button>`; };
  const celSel = ([, , c, cl, cv]) => c ? bSel(c) : (cl || cv) ? `<span style="display:inline-flex;gap:4px;flex-wrap:wrap;justify-content:center">${bSel(cl, nom(p.l))}${bSel(cv, nom(p.v))}</span>` : '<small class="neu">—</small>';
  return `${filtrosAF(false)}${muestraTxt(a, b, p)}<div class="afil"><div class="seg" role="group">${[['ft', 'Partido completo'], ['1t', 'Primer tiempo'], ['2t', 'Segundo tiempo']].map(([k, t]) => `<button data-gper="${k}" aria-pressed="${per === k}">${t}</button>`).join('')}</div></div>
  <div class="scroll"><table class="t gtab"><thead><tr><th>Frecuencia histórica</th><th>${crest(p.l, 'sm')} ${nom(p.l)}</th><th>${crest(p.v, 'sm')} ${nom(p.v)}</th><th>Elegir para mi boleta<br><small style="font-weight:400">% del modelo AD</small></th></tr></thead><tbody>${filas.map(F => `<tr><td>${F[0]}</td><td>${fr(GA, F[1])}</td><td>${fr(GB, F[1])}</td><td>${celSel(F)}</td></tr>`).join('')}
  <tr><td>Goles a favor / en contra por partido</td><td>${GA.length ? nf(GA.reduce((s, g) => s + g[0], 0) / GA.length) + ' / ' + nf(GA.reduce((s, g) => s + g[1], 0) / GA.length) : '—'}</td><td>${GB.length ? nf(GB.reduce((s, g) => s + g[0], 0) / GB.length) + ' / ' + nf(GB.reduce((s, g) => s + g[1], 0) / GB.length) : '—'}</td><td></td></tr></tbody></table></div><p class="nota"><b>Tocá el botón de la derecha</b> para sumar esa condición a tu boleta (abajo, "Ver"). El botón muestra el % del modelo AD para este partido; las columnas de los equipos son lo que pasó antes.</p>
  <div class="fila-btn" style="justify-content:center;margin:6px 0"><button class="btn" data-gmas="${S.ui.gmas ? 0 : 1}">${S.ui.gmas ? 'Ver menos líneas' : 'Ver más líneas (0,5 a 5,5)'}</button></div><p class="nota">Frecuencia histórica: lo que pasó en ${GA.length} y ${GB.length} partidos anteriores. No es la probabilidad del próximo partido (esa está en la pestaña Probabilidades).${per !== 'ft' ? ' El segundo tiempo se calcula como final menos descanso.' : ''}</p>
  <p class="nota">Córners y tarjetas, con líneas de más y menos, por equipo y en vivo: <a href="#partido-${p.id}/corners">pestaña Córners</a> · <a href="#partido-${p.id}/tarjetas">pestaña Tarjetas</a>.</p>
  <details class="om"><summary>${ic('bars', 16)} Ficha completa de cada equipo</summary><div class="vs"><div>${fichaEquipo(p.l, p.f, UI.per, UI.amb)}</div><div>${fichaEquipo(p.v, p.f, UI.per, UI.amb)}</div></div></details>`;
}
// probabilidades: frecuencia histórica, mercado y modelo
function validacionModelo(c) {
  const L = S.P.filter(q => fin(q) && q.m && (c ? q.c === c : q.m.mod !== 'eloCL')); if (!L.length) return null;
  let br = 0, ll = 0, ac = 0; const bins = Array.from({length: 5}, () => ({n: 0, p: 0, o: 0}));
  for (const q of L) { const y = q.gl > q.gv ? 0 : q.gl === q.gv ? 1 : 2, P = [q.m.p1, q.m.px, q.m.p2];
    br += P.reduce((s, v, i) => s + (v - (i === y ? 1 : 0)) ** 2, 0); ll += -Math.log(Math.max(1e-6, P[y])); if (P.indexOf(Math.max(...P)) === y) ac++;
    P.forEach((v, i) => { const b = bins[Math.min(4, Math.floor(v * 5))]; b.n++; b.p += v; b.o += i === y ? 1 : 0; }); }
  return {n: L.length, brier: br / L.length, ll: ll / L.length, ac: ac / L.length, bins};
}
function probabilidades(p) {
  const m = p.m, F = S.P.filter(q => fin(q) && q.c === p.c && q.f < p.f), n = F.length, fr = fn => n ? F.filter(fn).length / n : null;
  const A = [fr(q => q.gl > q.gv), fr(q => q.gl === q.gv), fr(q => q.gl < q.gv)], C = m ? [m.p1, m.px, m.p2] : [null, null, null];
  const V = validacionModelo(p.c), G = validacionModelo(null), pc1 = v => v == null ? '—' : nf(100 * v, 1) + '%';
  const Q = calidadInfo(p), IM = implicita(p.o?.pre);
  return `${Q.nivel === 'Baja' ? `<div class="alerta warn"><b>Datos insuficientes: análisis no concluyente.</b> ${esc(Q.det)}.</div>` : `<p class="nota">Calidad de la información: <b>${Q.nivel}</b> (${esc(Q.det)}). Mide cuántos datos hay, no qué tan probable es un resultado.</p>`}<div class="alerta info">Tres conceptos distintos: <b>A</b> lo que pasó históricamente, <b>B</b> lo que paga el mercado (1 / cuota) y <b>C</b> lo que estima nuestro modelo. Ninguno garantiza el resultado.</div>
  <div class="scroll"><table class="t"><thead><tr><th>Resultado</th><th>A · Frecuencia histórica<br><small>${esc(comp(p.c).n)}, ${n} partidos</small></th><th>B · Implícita del mercado</th><th>C · Modelo AnalyticData</th></tr></thead><tbody>
  ${[['1 · ' + nom(p.l), 0], ['X · Empate', 1], ['2 · ' + nom(p.v), 2]].map(([t, i]) => `<tr><td>${t}</td><td>${pc1(A[i])}</td><td${IM ? '' : ' class="neu"'}>${IM ? pc1(IM.p[i]) : 'sin cuota'}</td><td><b>${pc1(C[i])}</b></td></tr>`).join('')}
  ${m ? [['Más de 2,5 goles', fr(q => q.gl + q.gv > 2.5), pO25(m)], ['Ambos marcan', fr(q => q.gl && q.gv), pBTTS(m)]].map(([t, a, c]) => `<tr><td>${t}</td><td>${pc1(a)}</td><td class="neu">sin proveedor</td><td><b>${pc1(c)}</b></td></tr>`).join('') : ''}</tbody></table></div>
  <p class="nota">B se calcula como 1 / cuota decimal. Con las tres cuotas 1X2, la suma de inversas menos 1 es el margen del mercado, y se muestran también las probabilidades normalizadas. ${IM ? ` Margen del mercado: ${nf(100 * IM.mg, 1)}%. Fuente de B: ${esc(cuFuente(p.o.pre))}` : ' Este partido no tiene cuota de referencia capturada.'}${m ? ` ${m.mod === 'eloCL' ? ' ' + clNota() + ` Equipos con ${m.nl} y ${m.nv} partidos en el Elo.` : ` 1X2 de este partido: modelo ${m.mod === 'comb' ? 'combinado (40% Poisson + 60% Elo)' : 'Poisson'}. Goles esperados (Poisson): ${nf(m.lh)} y ${nf(m.la)}; equipos con ${m.nl} y ${m.nv} partidos de historia.`}` : ''}</p>
  ${m ? `<section class="pan" style="margin-top:12px"><h2>Distribución del modelo</h2>${dist(p)}</section>` : `<div class="vacio">${probBarras(p)}</div>`}
  <section class="pan" style="margin-top:12px"><h2>¿Qué tan bien calibrado está el modelo?</h2>${G ? `<div class="mkt3">${[[esc(comp(p.c).n), V], ['Todas las ligas', G]].filter(x => x[1]).map(([t, v]) => `<div><small>${t} · ${v.n} partidos</small><b>Brier ${nf(v.brier, 3)}</b><small>Log loss ${nf(v.ll, 3)} · acierta el favorito ${nf(100 * v.ac, 0)}%</small></div>`).join('')}<div><small>Referencia: azar (1/3 cada uno)</small><b>Brier 0,667</b><small>Log loss 1,099</small></div></div>
  <div class="scroll"><table class="t"><thead><tr><th>Probabilidad dada</th><th>Casos</th><th>Promedio dado</th><th>Ocurrió</th></tr></thead><tbody>${G.bins.map((b, i) => `<tr><td>${i * 20}–${i * 20 + 20}%</td><td>${b.n}</td><td>${b.n ? nf(100 * b.p / b.n, 0) + '%' : '—'}</td><td>${b.n ? nf(100 * b.o / b.n, 0) + '%' : '—'}</td></tr>`).join('')}</tbody></table></div>
  <p class="nota">Validación con partidos ya jugados: cada probabilidad se calculó solo con información previa. Más bajo es mejor en Brier y log loss. Si "promedio dado" y "ocurrió" se parecen, el modelo está bien calibrado. Modelo: combinado (40% Poisson + 60% Elo) desde el 01/07/2025 y en los próximos partidos; antes de esa fecha, Poisson. Champions League: Elo entre ligas desde el 01/07/2025 ("Todas las ligas" no la incluye). Detalle en el <a href="#modelos">Laboratorio de modelos</a>.</p>` : '<div class="vacio">Sin partidos validables.</div>'}</section>`;
}
// mercado: solo cuotas reales vía API
const MERC_CAT = [['Resultado final', ['1', 'X', '2']], ['Doble oportunidad', ['1X', 'X2', '12']], ['Goles', ['Más de 2,5', 'Menos de 2,5', 'Ambos marcan: sí', 'Ambos marcan: no']], ['Primer tiempo y otros', ['Resultado 1T', 'Sin empate', 'Hándicap europeo', 'Hándicap asiático', 'Marcador exacto', 'Próximo gol']], ['Córners y tarjetas', ['Córners más/menos', 'Tarjetas más/menos']]];
function mercado(p) {
  const cat = S.ui.mcat ?? 0;
  return `<div class="alerta info">Esta sección muestra solo cuotas reales de mercado, tomadas de proveedores conectados por API. AnalyticData no vende apuestas, no recibe dinero y no arma boletos.</div>
  <div class="afil"><div class="seg" role="group">${MERC_CAT.map(([t], i) => `<button data-mcat="${i}" aria-pressed="${cat === i}">${t}</button>`).join('')}</div></div>
  <div class="scroll"><table class="t"><thead><tr><th>Selección</th><th>Proveedor</th><th>Cuota decimal</th><th>Apertura</th><th>Cierre</th><th>Prob. implícita</th><th>Actualizado</th><th>Disponibilidad</th></tr></thead><tbody>
  ${MERC_CAT[cat][1].map((s, i) => { const o = p.o?.pre, I = implicita(o); if (cat === 0 && I) { const k = 'hda'[i];
    return `<tr><td>${s}</td><td>The Odds API (mediana de ${o.n})</td><td>${nf(o[k])}</td><td>${nf(p.o.ap[k])}</td><td>${p.o.cie ? nf(p.o.cie[k]) : 'pendiente'}</td><td><b>${nf(100 * I.p[i], 1)}%</b></td><td>${fecha(o.t, true)}</td><td><span class="tag real">real · referencia</span></td></tr>`; }
    return `<tr><td>${s}</td><td class="neu">—</td><td class="neu">—</td><td class="neu">—</td><td class="neu">—</td><td class="neu">—</td><td class="neu">—</td><td><span class="tag">${cat === 0 ? 'sin cuota capturada' : 'fuera del plan gratuito'}</span></td></tr>`; }).join('')}</tbody></table></div>
  <div class="vs" style="margin-top:12px"><section class="pan"><h2>Margen del mercado</h2>${implicita(p.o?.pre) ? `<div class="kpis"><div class="kpi"><span>Suma de 1/cuota − 1</span><b>${nf(100 * implicita(p.o.pre).mg, 1)}%</b></div></div>` : '<div class="vacio">Se calcula con las tres cuotas 1X2: suma de 1/cuota − 1.</div>'}</section><section class="pan"><h2>Evolución de la cuota</h2>${p.o?.ap ? `<div class="kpis">${['1', 'X', '2'].map((k, i) => { const x = 'hda'[i], d = p.o.pre[x] - p.o.ap[x]; return `<div class="kpi"><span>${k} · apertura → última</span><b>${nf(p.o.ap[x])} → ${nf(p.o.pre[x])}</b><small class="${d ? '' : 'neu'}">${d ? (d > 0 ? 'sube ' : 'baja ') + nf(Math.abs(d)) : 'sin cambios'}</small></div>`; }).join('')}</div>` : '<div class="vacio">Se arma con la primera y la última captura de la cuota de referencia.</div>'}</section></div>
  <p class="nota">Proveedor conectado: The Odds API, plan gratuito (mercado 1X2, una captura por día). Cuota de referencia = mediana de las casas de la región EU; no se muestra ninguna casa en particular. Apertura = primera captura; cierre = última captura antes del inicio. Los demás mercados quedan fuera del plan gratuito.</p>`;
}
// análisis histórico (backtesting de metodologías simples con resultados reales)
const METODOS = [['fav', 'Favorito del modelo (1X2)', (q, m) => { const P = [m.p1, m.px, m.p2], i = P.indexOf(Math.max(...P)); return ['1', 'X', '2'][i]; }], ['loc', 'Siempre gana el local', () => '1'], ['dob', 'Doble oportunidad del favorito', (q, m) => m.p1 >= m.p2 ? '1X' : 'X2'], ['o25', 'Más de 2,5 si el modelo da más de 55%', (q, m) => pO25(m) > .55 ? 'O25' : null]];
function historico(p) {
  const met = S.ui.met || 'fav', N = S.ui.btn || 100, M = METODOS.find(x => x[0] === met);
  const L = S.P.filter(q => fin(q) && q.m && q.c === p.c && q.f < p.f).sort((a, b) => b.f.localeCompare(a.f)).slice(0, N).reverse();
  const picks = L.map(q => [q, M[2](q, q.m)]).filter(x => x[1]), n = picks.length, ok = picks.filter(([q, k]) => gana(k, q)).length;
  let r = 0, mxA = 0, mxF = 0, a = 0, b = 0; const ev = [];
  picks.forEach(([q, k], i) => { const g = gana(k, q); a = g ? a + 1 : 0; b = g ? 0 : b + 1; mxA = Math.max(mxA, a); mxF = Math.max(mxF, b); r += g; ev.push({y: 100 * r / (i + 1), t: `${i + 1} partidos: ${nf(100 * r / (i + 1), 1)}% de aciertos`}); });
  const w = wilson(ok, n);
  return `<div class="afil"><div class="seg" role="group">${METODOS.map(([k, t]) => `<button data-met="${k}" aria-pressed="${met === k}">${t}</button>`).join('')}</div>${`<div class="seg" role="group">${[10, 50, 100, 500, 1000].map(k => `<button data-btn="${k}" aria-pressed="${N === k}">${k}</button>`).join('')}</div>`}</div>
  ${n ? `<div class="mkt3">${[['Observaciones', n], ['Aciertos', ok], ['Fallos', n - ok], ['Anulados', 0], ['% de aciertos', nf(100 * ok / n, 1) + '%'], ['Rango probable (95%)', w ? `${nf(100 * w[0], 0)}–${nf(100 * w[1], 0)}%` : '—'], ['Racha máx. de aciertos', mxA], ['Racha máx. de fallos', mxF], ['Cuota media / ROI / drawdown', 'sin cuotas históricas']].map(([t, v]) => `<div><small>${t}</small><b>${v}</b></div>`).join('')}</div>
  <section class="pan" style="margin-top:12px"><h2>Evolución del % de aciertos</h2>${lineas([{c: COL.l, pts: ev}], {yMax: 100, yfmt: v => nf(v, 0) + '%', xLab: `Últimos ${n} partidos de ${comp(p.c).n} antes de este, del más viejo al más nuevo`, aria: 'Porcentaje acumulado de aciertos', w: 760, h: 220})}</section>` : '<div class="vacio">Sin partidos con modelo para esta metodología.</div>'}
  <p class="nota">Backtesting con resultados reales y probabilidades calculadas solo con información previa a cada partido (sin mirar el futuro). La rentabilidad (retorno, beneficio, ROI y drawdown) necesita cuotas históricas reales: se calcula cuando haya proveedor. El pasado no garantiza resultados futuros. Para probar tu propia estrategia a ciegas usá el <a href="#simulador">Simulador histórico</a>.</p>`;
}
function vivo(p) {
  const st = ESTADO[p.st] || p.st;
  return `<div class="mkt3">${[['Estado del partido', st], ['Marcador', fin(p) && !oculto(p) ? `${p.gl} - ${p.gv}` : '—'], ['Minuto de juego', '—'], ['Seguimiento en vivo', '<span class="tag">no disponible</span>'], ['Última actualización de datos', esc(S.gen || '—')]].map(([t, v]) => `<div><small>${t}</small><b>${v}</b></div>`).join('')}</div>
  <div class="alerta warn">El seguimiento en vivo no está conectado: la fuente actual (plan gratuito) no entrega eventos minuto a minuto. No se simulan posiciones ni movimientos de la pelota.</div>
  <div class="scroll"><table class="t"><thead><tr><th>Dato en vivo</th><th>Estado</th></tr></thead><tbody>${['Goles', 'Córners', 'Tarjetas', 'Sustituciones', 'Remates y remates al arco', 'Posesión', 'Ataques y ataques peligrosos', 'Cancha animada con coordenadas reales', 'Presión ofensiva', 'Alineaciones', 'Lesiones y suspensiones', 'Noticias'].map(t => `<tr><td>${t}</td><td><span class="tag">pendiente de proveedor</span></td></tr>`).join('')}</tbody></table></div>`;
}
function calidadInfo(p) {
  const m = p.m, n = Math.min(m?.nl || 0, m?.nv || 0), h = h2h(p).length, edad = (Date.now() - new Date(S.gen || 0)) / 864e5 || 99;
  const pts = (m ? 2 : 0) + (n >= 15 ? 2 : n >= 8 ? 1 : 0) + (h >= 3 ? 1 : 0) + (edad <= 2 ? 1 : 0);
  const nivel = !m || n < 8 ? 'Baja' : pts >= 5 ? 'Alta' : 'Media';
  const det = `Modelo: ${m ? 'sí' : 'no'} · historia: ${m ? m.nl + ' y ' + m.nv + ' partidos' : '—'} · H2H: ${h} · datos de hace ${nf(edad, 0)} día${Math.round(edad) === 1 ? '' : 's'} · cuotas, córners y alineaciones: sin fuente`;
  return {nivel, det};
}
const chipCalidad = p => { const c = calidadInfo(p); return `<span class="calq ${c.nivel}" title="${esc(c.det)}">Calidad de información: ${c.nivel}</span>`; };
/* ---------- Context Engine: datos clave y contexto del partido ---------- */
const DIA = 864e5, dias = (a, b) => Math.round((new Date(b) - new Date(a)) / DIA * 10) / 10;
const partidosEq = tid => S.P.filter(q => q.l === tid || q.v === tid).sort((a, b) => a.f.localeCompare(b.f));
function cargaEq(tid, p, ventana) {
  const L = partidosEq(tid), i = L.findIndex(q => q.id === p.id), prev = i > 0 ? L[i - 1] : null, next = i >= 0 && i < L.length - 1 ? L[i + 1] : null;
  const desde = new Date(new Date(p.f) - ventana * DIA).toISOString(), hasta = new Date(+new Date(p.f) + ventana * DIA).toISOString();
  const antes = L.filter(q => q.f >= desde && q.f < p.f), despues = L.filter(q => q.f > p.f && q.f <= hasta);
  return {prev, next, descanso: prev ? dias(prev.f, p.f) : null, hastaProx: next ? dias(p.f, next.f) : null, antes, despues, en7: L.filter(q => q.f < p.f && q.f >= new Date(new Date(p.f) - 7 * DIA).toISOString()).length};
}
const relevante = q => esCopa(q.c) ? (STG[q.stg] || 'Copa internacional') : '';
function filaCal(q, tid, p) { const loc = q.l === tid, riv = loc ? q.v : q.l, d = dias(p.f, q.f), f = fin(q) && !(oculto(p) && q.f >= p.f);
  return `<a class="crow ${q.id === p.id ? 'este' : ''} ${esCopa(q.c) ? 'imp' : ''}" href="#partido-${q.id}"><span class="cd">${q.id === p.id ? 'este partido' : (d > 0 ? '+' : '') + nf(d, 0) + ' días'}<small>${fecha(q.f)}</small></span><span class="cc">${compIco(comp(q.c))}<span>${esc(comp(q.c).n)}${relevante(q) ? ` · <b>${esc(relevante(q))}</b>` : ''}</span></span><span class="cr">${loc ? 'L' : 'V'} vs ${crest(riv, 'sm')} ${nom(riv)}</span><span class="cs">${f ? (() => { const a = ldj(q, tid); return `<span class="ved ${a.r}">${a.r}<small>${q.gl}-${q.gv}</small></span>`; })() : ''}</span></a>`; }
function calendarioCtx(p) {
  const v = S.ui.cv || 7, A = cargaEq(p.l, p, v), B = cargaEq(p.v, p, v);
  const k = (t, x) => `<div><small>${t}</small><b>${x == null ? '—' : nf(x, 0) + ' día' + (Math.round(x) === 1 ? '' : 's')}</b></div>`;
  const dif = A.descanso != null && B.descanso != null ? A.descanso - B.descanso : null;
  return `<div class="afil"><div class="seg" role="group">${[3, 7, 14].map(n => `<button data-cv="${n}" aria-pressed="${v === n}">±${n} días</button>`).join('')}</div></div>
  <div class="mkt3">${k('Descanso de ' + nom(p.l), A.descanso)}${k('Descanso de ' + nom(p.v), B.descanso)}${k('Hasta el próximo de ' + nom(p.l), A.hastaProx)}${k('Hasta el próximo de ' + nom(p.v), B.hastaProx)}</div>
  ${dif != null && Math.abs(dif) >= 2 ? `<p class="nota">${dif < 0 ? nom(p.l) : nom(p.v)} llega con ${nf(Math.abs(dif), 0)} días menos de descanso. Es un factor de contexto, no confirma rotaciones ni menor rendimiento.</p>` : ''}
  <div class="vs2">${[[p.l, A], [p.v, B]].map(([id, C]) => `<section class="pan"><h3 style="display:flex;gap:8px;align-items:center;margin:0 0 8px">${crest(id, 'sm')} ${nom(id)}</h3>${[...C.antes, p, ...C.despues].map(q => filaCal(q, id, p)).join('')}</section>`).join('')}</div>
  <p class="nota">Fuente: calendario oficial de football-data.org (solo las competiciones que cubre el plan gratuito: copas nacionales no incluidas). Minutos por jugador: pendiente de proveedor.</p>`;
}
const CTX_DEMO = [['pend', 'Posible rotación', 'Equipo local', 'Disputa una semifinal internacional dentro de 72 horas.', 'Alta'], ['conf', 'Baja confirmada', 'Equipo visitante', 'Delantero titular no disponible por lesión.', 'Alta'], ['conf', 'Recuperación confirmada', 'Equipo local', 'Un futbolista importante regresó a la convocatoria.', 'Media'], ['ctx', 'Carga competitiva', 'Equipo visitante', 'Tres encuentros disputados durante los últimos siete días.', 'Media'], ['pend', 'Alineaciones pendientes', 'Ambos equipos', 'Las formaciones oficiales todavía no fueron publicadas.', 'Alta']];
function contextoItems(p) {
  const A = cargaEq(p.l, p, 7), B = cargaEq(p.v, p, 7), out = [];
  for (const [id, C] of [[p.l, A], [p.v, B]]) {
    const corto = C.descanso != null && Math.round(C.descanso) < 4;
    if (C.en7 >= 2 || corto) out.push(['ctx', corto ? 'Descanso corto' : 'Carga competitiva', nom(id), `${C.en7} partido${C.en7 === 1 ? '' : 's'} en los 7 días previos${C.prev ? `; ${nf(C.descanso, 0)} días desde el anterior (${esc(comp(C.prev.c).n)})` : ''}.`, 'Media', 'calendario']);
    if (C.next && esCopa(C.next.c) && Math.round(C.hastaProx) <= 4) out.push(['ctx', 'Compromiso internacional cercano', nom(id), `Juega ${esc(comp(C.next.c).n)}${relevante(C.next) ? ' (' + esc(relevante(C.next)) + ')' : ''} ${nf(C.hastaProx, 0)} días después. Puede haber rotación: no está confirmada.`, 'Alta', 'calendario']);
  }
  const H = h2h(p).length; if (H < 3) out.push(['ctx', 'Pocos enfrentamientos previos', 'Ambos equipos', `${H} partido${H === 1 ? '' : 's'} entre sí en la base: el historial dice poco.`, 'Baja', 'base propia']);
  if (!p.m) out.push(['pend', 'Sin probabilidad del modelo', 'Ambos equipos', p.c === 'CL' ? 'El modelo de la Champions cubre solo partidos desde el 01/07/2025 con equipos de 10 o más partidos en el Elo.' : 'No hay historia suficiente.', 'Media', 'modelo']);
  const real = out.map(x => ({e: x[0], t: x[1], q: x[2], d: x[3], r: x[4], fu: x[5], demo: false}));
  const demo = S.cfg.modo === 'demo' ? CTX_DEMO.map(x => ({e: x[0], t: x[1], q: x[2], d: x[3], r: x[4], fu: 'demostración', demo: true})) : [];
  const ord = {Alta: 0, Media: 1, Baja: 2};
  return [...real, ...demo].sort((a, b) => ord[a.r] - ord[b.r]);
}
function contextoCaja(p) {
  const I = contextoItems(p), f = S.ui.ctxf || 'todos', N = k => I.filter(x => x.e === k).length, V = f === 'todos' ? I : I.filter(x => x.e === f);
  const EST = {conf: 'Confirmado', pend: 'Pendiente', ctx: 'Contexto'};
  return `<details class="pan ctxbox" ${S.ui.ctxopen ? 'open' : ''}><summary><span>${ic('info', 18)} <b>Datos clave y contexto del partido</b></span><span class="ctxn"><i class="conf">${N('conf')}</i><i class="pend">${N('pend')}</i><i class="ctx">${N('ctx')}</i></span></summary>
  <div class="afil" style="margin-top:10px"><div class="seg" role="group">${[['todos', 'Todos'], ['conf', 'Confirmados'], ['pend', 'Pendientes'], ['ctx', 'Contexto']].map(([k, t]) => `<button data-ctxf="${k}" aria-pressed="${f === k}">${t}</button>`).join('')}</div></div>
  ${S.cfg.modo === 'demo' ? '<div class="alerta warn">Los elementos marcados "demostración" son ejemplos ilustrativos: no son noticias reales de estos equipos.</div>' : ''}
  <div class="ctxl">${V.map(x => `<div class="ctxi ${x.e} ${x.demo ? 'demo' : ''}"><span class="tagc ${x.e}">${EST[x.e]}</span><div><b>${x.t}</b> · <small>${esc(x.q)}</small><p>${x.d}</p><small>Relevancia: ${x.r} · Fuente: ${x.fu}${x.demo ? '' : ` · verificado ${esc((S.gen || '').slice(0, 10))}`}</small></div></div>`).join('') || '<p class="nota">Nada en este filtro.</p>'}</div>
  <p class="nota">Lesiones, sanciones, alineaciones y noticias de las últimas 24 y 48 horas: sin fuente conectada todavía. El contexto real sale del calendario y de la base propia, sin impacto numérico asignado.</p>
  <h3 style="margin:14px 0 8px">Calendario competitivo</h3>${calendarioCtx(p)}</details>`;
}
/* resumen del partido en una vista (referencias de FAVIO, datos reales) */
const anillo = (v, c, t) => { const r = 26, L = 2 * Math.PI * r; return `<div class="ring"><svg viewBox="0 0 64 64" width="70" height="70" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#1E293B" stroke-width="6"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(L * v).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><b>${v == null ? '—' : nf(100 * v, 0) + '%'}</b><small>${t}</small></div>`; };
const barra2 = (v, c) => `<span class="b2"><i style="width:${Math.max(0, Math.min(100, v || 0))}%;background:${c}"></i></span>`;
function ultimos5(id, p) {
  return `<table class="t mini"><thead><tr><th>Fecha</th><th>Rival</th><th>L/V</th><th>Res.</th></tr></thead><tbody>${ultimosDe(id, p.f, 5).map(q => { const a = ldj(q, id); return `<tr title="${esc(comp(q.c).n)}"><td>${fecha(q.f).slice(0, 6)}${esCopa(q.c) ? ' <em class="cp">copa</em>' : ''}</td><td class="ell"><a href="#partido-${q.id}">${nom(a.loc ? q.v : q.l)}</a></td><td>${a.loc ? 'L' : 'V'}</td><td><span class="ved sm ${a.r}">${a.gf}-${a.gc}</span></td></tr>`; }).join('') || '<tr><td colspan="4">Sin partidos previos.</td></tr>'}</tbody></table>`;
}
function resumenVista(p) {
  const m = p.m, F5 = id => agregar(muestra(id, p, {amb: 'gen', n: '5', comp: 'todas'}, ''), id), fa = F5(p.l), fb = F5(p.v);
  const temp = id => agregar(S.P.filter(q => fin(q) && q.c === p.c && q.t === p.t && q.f < p.f && (q.l === id || q.v === id)).sort((a, b) => b.f.localeCompare(a.f)), id), ta = temp(p.l), tb = temp(p.v);
  const L10 = id => ultimosDe(id, p.f, 10), A10 = L10(p.l), B10 = L10(p.v), both = [...A10, ...B10];
  const ht = id => { const L = S.P.filter(q => fin(q) && q.hl != null && (q.l === id || q.v === id) && q.f < p.f).sort((a, b) => b.f.localeCompare(a.f)).slice(0, 20).map(q => ldj(q, id)), n = L.length; return {n, g: L.filter(a => a.hf > a.hc).length / (n || 1), e: L.filter(a => a.hf === a.hc).length / (n || 1), d: L.filter(a => a.hf < a.hc).length / (n || 1)}; }, ha = ht(p.l), hb = ht(p.v);
  const ctx = contextoItems(p).slice(0, 4), EST = {conf: 'ok', pend: 'warn', ctx: 'info'};
  const A = cargaEq(p.l, p, 14), B = cargaEq(p.v, p, 14);
  const cmpRows = [['Partidos jugados', 'n'], ['Victorias', 'V'], ['Empates', 'E'], ['Derrotas', 'D'], ['Goles a favor', 'gf'], ['Goles en contra', 'gc'], ['Ambos marcan', 'btts', 1], ['Vallas invictas', 'cero', 1]];
  return `<div class="rs">
  <section class="pan rs-prob"><h3>Probabilidades <small>(modelo AnalyticData)</small></h3>${m ? `<div class="rings">${anillo(m.p1, COL.l, 'Local')}${anillo(m.px, COL.x, 'Empate')}${anillo(m.p2, COL.v, 'Visitante')}</div><div class="dob"><span>1X <b>${nf(100 * (m.p1 + m.px), 0)}%</b></span><span>X2 <b>${nf(100 * (m.px + m.p2), 0)}%</b></span><span>12 <b>${nf(100 * (m.p1 + m.p2), 0)}%</b></span></div>` : `<div class="vacio">${calidadInfo(p).nivel === 'Baja' ? 'Datos insuficientes.' : ''} ${p.c === 'CL' ? 'Partido fuera de la cobertura del modelo de la Champions.' : 'Sin modelo.'}</div>`}</section>
  <section class="pan rs-forma"><h3>Índice de forma <small>(últimos 5)</small></h3><div class="if2">${[[p.l, fa, COL.l], [p.v, fb, COL.v]].map(([id, o, c]) => `<div><span>${crest(id, 'sm')} ${nom(id)}</span><b>${o.ind ?? '—'}<small>/100</small></b>${barra2(o.ind, c)}</div>`).join('')}</div><p class="nota">% de puntos obtenidos. No es probabilidad de ganar.</p></section>
  <section class="pan rs-xg"><h3>Goles esperados <small>(modelo)</small></h3>${m ? `<div class="if2">${[[p.l, gEsp(p).eh, COL.l], [p.v, gEsp(p).ea, COL.v]].map(([id, v, c]) => `<div><span>${nom(id)}</span><b>${nf(v)}</b>${barra2(v / 3 * 100, c)}</div>`).join('')}</div><p class="nota">Poisson del modelo; no es xG de remates.${(r => r ? ` Ajustadas al 1X2 del modelo (las que usan los %): ${nf(r.eh)} y ${nf(r.ea)}.` : '')(mediasR(p))}${window.ADX && ADX.golesCandidato && ADX.golesCandidato.activo ? ' <b>Prueba (Lab 014):</b> goles encogidos hacia el promedio de la liga, solo en este navegador; no es lo que ve el público.' : ''}</p>` : '<div class="vacio">Sin modelo.</div>'}</section>
  <section class="pan rs-ami"><h3>Índice de Mercado <small>(AMI)</small></h3>${(I => `<div class="ami3">${['1', 'X', '2'].map((k, i) => `<div><b>${I ? nf(100 * I.p[i], 0) + '%' : '—'}</b><small>${k}</small></div>`).join('')}</div><p class="nota">${I ? 'Probabilidad implícita del mercado, sin margen. ' + esc(cuFuente(p.o.pre)) : 'Este partido no tiene cuota de referencia capturada.'}</p>`)(implicita(p.o?.pre))}</section>
  <section class="pan rs-ctx"><h3>${ic('info', 16)} Datos clave y contexto</h3>${ctx.map(x => `<div class="ck ${EST[x.e]}"><i></i><div><b>${x.t}</b><span>${esc(x.q)}: ${x.d}</span></div></div>`).join('') || '<p class="nota">Sin novedades detectadas.</p>'}<button class="lnk" data-abrirctx="1">Ver todo el contexto ${ic('arrow', 14)}</button></section>
  <section class="pan rs-pos"><h3>Evolución de posición por fecha</h3>${esCopa(p.c) ? '<div class="vacio">No aplica en copas.</div>' : evolPos(p, {w: 460, h: 250})}</section>
  <section class="pan rs-cmp"><h3>Comparativa de la temporada <small>(${esc(comp(p.c).n)})</small></h3>${ta.n && tb.n ? `<div class="cmpt"><span class="h">${nom(p.l)}</span><span class="h"></span><span class="h r">${nom(p.v)}</span>${cmpRows.map(([t, k, pc]) => { const x = pc ? 100 * ta[k] / ta.n : ta[k], y = pc ? 100 * tb[k] / tb.n : tb[k], f = v => pc ? nf(v, 0) + '%' : v; return `<span class="v">${f(x)}</span><span class="lb">${t}</span><span class="v r">${f(y)}</span>`; }).join('')}<span class="v">${sg(ta.gf - ta.gc, 0)}</span><span class="lb">Diferencia de goles</span><span class="v r">${sg(tb.gf - tb.gc, 0)}</span></div>` : '<div class="vacio">Todavía no hay partidos de esta temporada.</div>'}</section>
  <section class="pan rs-gol"><h3>Goles: tendencia <small>(últimos 10 de cada uno)</small></h3><table class="t mini"><thead><tr><th>Línea</th><th>Más de</th><th>Menos de</th></tr></thead><tbody>${[0.5, 1.5, 2.5, 3.5].map(l => { const n = both.length || 1, o = both.filter(q => q.gl + q.gv > l).length / n; return `<tr><td>${nf(l, 1)}</td><td class="pos">${nf(100 * o, 0)}%</td><td>${nf(100 - 100 * o, 0)}%</td></tr>`; }).join('')}</tbody></table><p class="nota">Frecuencia histórica de ${both.length} partidos.</p></section>
  <section class="pan rs-ht"><h3>Al descanso <small>(últimos 20)</small></h3><table class="t mini"><thead><tr><th></th><th>${nom(p.l)}</th><th>${nom(p.v)}</th></tr></thead><tbody>${[['Gana', 'g'], ['Empata', 'e'], ['Pierde', 'd']].map(([t, k]) => `<tr><td>${t}</td><td>${nf(100 * ha[k], 0)}%</td><td>${nf(100 * hb[k], 0)}%</td></tr>`).join('')}</tbody></table><p class="nota">${ha.n} y ${hb.n} partidos con marcador al descanso.</p></section>
  <section class="pan rs-u1"><h3>${crest(p.l, 'sm')} Últimos 5 · ${nom(p.l)}</h3>${ultimos5(p.l, p)}</section>
  <section class="pan rs-u2"><h3>${crest(p.v, 'sm')} Últimos 5 · ${nom(p.v)}</h3>${ultimos5(p.v, p)}</section>
  <section class="pan rs-cal"><h3>${ic('cal', 16)} Calendario y carga <small>(±14 días)</small></h3><div class="cal2">${[[p.l, A], [p.v, B]].map(([id, C]) => `<div><b>${nom(id)}</b>${C.despues.slice(0, 3).map(q => `<span>${fecha(q.f).slice(0, 6)} · ${esc(comp(q.c).n)} ${q.l === id ? '(L)' : '(V)'}${esCopa(q.c) ? ' <em>copa</em>' : ''}</span>`).join('') || '<span class="nota">sin partidos próximos</span>'}<small>Descanso previo: ${A === C ? (A.descanso == null ? '—' : nf(A.descanso, 0) + ' días') : (B.descanso == null ? '—' : nf(B.descanso, 0) + ' días')}</small></div>`).join('')}</div></section>
  </div>`;
}
const TABS = [['general', 'Resumen', 'bars'], ['comparativa', 'Comparativa', 'compare'], ['estadisticas', 'Estadísticas', 'chart'], ['forma', 'Forma reciente', 'trend'], ['clasificacion', 'Clasificación', 'trophy'], ['h2h', 'Historial H2H', 'history'], ['probabilidades', 'Probabilidades', 'target'], ['mercado', 'Mercado', 'layers'], ['historico', 'Análisis histórico', 'chart'], ['vivo', 'En vivo', 'play']];
IC.trend = IC.chart;
const proyeccion = p => { if (!p.m) return 'sin modelo para este partido'; const k = [[p.m.p1, `${nom(p.l)} gana`], [p.m.px, 'Empate'], [p.m.p2, `${nom(p.v)} gana`]].reduce((a, b) => b[0] > a[0] ? b : a); return `${k[1]} (${nf(100 * k[0], 0)}%)`; };
const TAB = {
  general: p => resumenVista(p),
  generalClasico: p => { const H = h2h(p); return `<div class="ag">
   <section class="pan" style="grid-area:merc"><h2>Probabilidades del modelo</h2>${mercadosCaja(p)}${otrosMercados(p)}</section>
   <section class="pan" style="grid-area:comp"><h2>Comparativa de equipos <small>(últimos 10 partidos)</small></h2>${comparativa(p)}</section>
   <section class="pan" style="grid-area:forma"><h2>Forma reciente</h2><div class="fr"><span>${crest(p.l, 'sm')} ${nom(p.l)}</span>${fdots(p.l, p.f)}</div><div class="fr"><span>${crest(p.v, 'sm')} ${nom(p.v)}</span>${fdots(p.v, p.f)}</div><p class="nota">V victoria · E empate · D derrota. El más reciente, a la derecha.</p></section>
   <section class="pan" style="grid-area:h2h"><h2>Últimos enfrentamientos (H2H)</h2>${H.slice(0, 3).map(filaRes).join('') || '<p class="nota">Sin enfrentamientos previos en la base.</p>'}</section>
   <div style="grid-area:kst">${kpiStrip(p)}</div>
   <section class="pan" style="grid-area:tend"><h2>Tendencia de goles</h2>${tendencia(p)}</section>
   <section class="pan" style="grid-area:dist"><h2>Distribución de probabilidades</h2>${dist(p)}</section>
   <section class="pan" style="grid-area:res"><h2>Resumen del análisis</h2>${resumen(p)}</section>
   <section class="pan cta" style="grid-area:cta"><span class="cico">${ic('cpu', 44)}</span><div><b>Análisis con modelo estadístico</b><div class="sub" style="margin:2px 0 0">Resultados reales, forma y un modelo de goles. No usa inteligencia artificial generativa ni garantiza resultados.</div></div>
    <span class="cico s2">${ic('target', 44)}</span><div><b>Proyección principal:</b><div class="big">${proyeccion(p)}</div></div>
    <button class="btn cy" data-tab="historico">${ic('chart', 16)} Ver análisis histórico</button></section></div>`; },
  comparativa: p => `<section class="pan">${comparativa2(p)}</section>`,
  estadisticas: p => `<section class="pan"><h2>Estadísticas de goles</h2>${goles2(p)}</section>`,
  forma: forma2,
  clasificacion: p => `<section class="pan"><h2>Tabla de posiciones · ${esc(comp(p.c).n)}</h2>${clasificacion(p)}</section>`,
  h2h: p => `<section class="pan"><h2>Historial entre ${nom(p.l)} y ${nom(p.v)}</h2>${h2h2(p)}</section>`,
  probabilidades: p => `<section class="pan"><h2>Motor de probabilidades</h2>${probabilidades(p)}</section>`,
  mercado: p => `<section class="pan"><h2>Análisis de mercado</h2>${mercado(p)}</section>`,
  historico: p => `<section class="pan"><h2>Análisis histórico (backtesting)</h2>${historico(p)}</section>`,
  vivo: p => `<section class="pan"><h2>Seguimiento en vivo</h2>${vivo(p)}</section>`};
function analisisCompleto(p) {
  const t = TAB[S.ui.tab] ? S.ui.tab : 'general';
  return `<nav class="migas"><a href="#partidos">Partidos</a><span>›</span><a href="#competicion-${esc(p.c)}">${esc(comp(p.c).n)}</a><span>›</span><span>Análisis del partido</span></nav>${cabecera(p)}${window.ADX && window.ADX.trasCabecera ? window.ADX.trasCabecera(p) : ''}${contextoCaja(p)}
  <div class="tabs" role="tablist" style="margin-top:12px">${TABS.map(([k, n, i]) => `<button role="tab" data-tab="${k}" aria-selected="${t === k}" class="${['alineaciones', 'noticias'].includes(k) ? 'nd' : ''}">${ic(i, 16)} ${n}</button>`).join('')}</div>${TAB[t](p)}`;
}
V.partido = arg => { const [id, tb, cx] = String(arg).split('/'); if (tb && TAB[tb]) S.ui.tab = tb; if (cx === 'contexto') S.ui.ctxopen = true; const p = S.byId.get(+id); return p ? analisisCompleto(p) : '<div class="vacio">Partido no encontrado.</div>'; };

/* inicio */
function analisisMini(p) {
  if (!p) return '<section class="pan h-anal"><h2>Análisis del partido</h2><div class="vacio">No hay partidos próximos en los datos.</div></section>';
  const C = comp(p.c), t = S.ui.mtab || 'mercados';
  const body = {mercados: () => `<div class="mm"><div>${mercadosCaja(p)}</div><div><div class="mg-t">Probabilidad estimada</div>${probBarras(p)}${apilada(p)}</div></div>`,
    estadisticas: () => comparativa(p), historial: () => `<div class="vs"><div>${ultimosDe(p.l, p.f, 5).map(filaRes).join('')}</div><div>${ultimosDe(p.v, p.f, 5).map(filaRes).join('')}</div></div>`,
    h2h: () => h2h(p).slice(0, 5).map(filaRes).join('') || '<p class="nota">Sin enfrentamientos previos en la base.</p>'}[t]();
  return `<section class="pan h-anal" id="anal"><div class="ph"><h2>Análisis del partido</h2><span class="pill">${compIco(C)} ${esc(C.n)}</span></div>
  <div class="duelo"><div class="lado">${crest(p.l, 'xl')}<b>${nom(p.l)}</b>${fdots(p.l, p.f)}</div><div class="centro"><span class="vsx">VS</span><small>${cuando(p.f)}</small><small>${esc(etapa(p))}</small></div><div class="lado">${crest(p.v, 'xl')}<b>${nom(p.v)}</b>${fdots(p.v, p.f)}</div></div>
  <div class="tabs" role="tablist">${[['mercados', 'Probabilidades'], ['estadisticas', 'Estadísticas'], ['historial', 'Historial'], ['h2h', 'H2H']].map(([k, n]) => `<button role="tab" data-mtab="${k}" aria-selected="${t === k}">${n}</button>`).join('')}</div>${body}
  <div class="fila-btn" style="margin-top:12px"><a class="btn pri" href="#partido-${p.id}">Ver análisis completo ${ic('arrow', 16)}</a>${FLAG.seleccionManual ? '<a class="btn" href="#pronosticos">Registrar pronóstico</a>' : ''}</div></section>`;
}
function simRapido() {
  const n = S.ui.qn || 10;
  return `<section class="pan h-sim">${pizarra}<div class="ph"><h2>${ic('target', 24)} Simulador rápido</h2></div>
  <p class="sub" style="margin:0 0 10px">Elegí cuántos partidos pasados querés jugar a ciegas. Se sortean de los últimos 365 días${S.filtro.chip ? ' de ' + esc(comp(S.filtro.chip).n) : ''} y el resultado queda oculto hasta que revelás.</p>
  <div class="qn" role="group" aria-label="Cantidad de partidos">${[5, 10, 20, 50, 100].map(k => `<button data-qn="${k}" aria-pressed="${n === k}">${k}</button>`).join('')}</div>
  <div class="fila-btn" style="margin-bottom:8px">${FLAG.monedaReal ? `<div class="seg" role="group" aria-label="Moneda"><button data-moneda="USD" aria-pressed="${S.cfg.moneda !== 'ARS'}">USD</button><button data-moneda="ARS" aria-pressed="${S.cfg.moneda === 'ARS'}">ARS</button></div>` : '<span class="tag">Unidades virtuales (u.)</span>'}
   <div class="seg" role="group" aria-label="Importe"><button data-reparto="0" aria-pressed="${!S.cfg.reparto}">Fijo por partido</button><button data-reparto="1" aria-pressed="${!!S.cfg.reparto}">Repartir capital</button></div></div>
  <span class="lbl">${S.cfg.reparto ? 'Capital virtual total' : 'Importe virtual por partido'} (${MON.trim()})</span><div class="step"><button data-qcap="-1" aria-label="Restar">−</button><output>${(S.cfg.reparto ? S.cfg.capital : S.cfg.stake).toLocaleString(LOC())}</output><button data-qcap="1" aria-label="Sumar">+</button></div>
  <p class="nota" style="margin-bottom:10px">${S.cfg.reparto ? `${nf(S.cfg.capital / n)}${MON} por partido.` : `${n} partidos × ${S.cfg.stake.toLocaleString(LOC())}${MON} = ${(n * S.cfg.stake).toLocaleString(LOC())}${MON} en juego.`} Así medís tu estrategia con unidades virtuales, sin dinero real. Modalidad:</p>
  <div class="seg" role="group" aria-label="Modalidad" style="margin-bottom:12px"><button data-modojuego="intuitiva" aria-pressed="${S.cfg.modoJuego === 'intuitiva'}">Intuitiva</button><button data-modojuego="analitica" aria-pressed="${S.cfg.modoJuego !== 'intuitiva'}">Analítica</button></div>
  <button class="btn cy ancho" data-qsim="1">${ic('play', 16)} Simular análisis</button>
  <a class="lnk" href="#simulador" style="margin-top:8px">Simulador histórico de 100 partidos (estrategias A a G) ${ic('arrow', 14)}</a></section>`;
}
function tuRendimiento() {
  const H = S.hist, picks = H.flatMap(h => h.picks), n = picks.length, g = picks.filter(x => x[1]).length;
  if (!n) return `<section class="pan h-rend"><div class="ph"><h2>Tu rendimiento</h2></div><div class="vacio">Todavía no revelaste ninguna jugada. Elegí 5 o 10 partidos en el simulador rápido, pronosticá y tocá "Revelar". Acá vas a ver tus aciertos.</div></section>`;
  const netoOk = H.every(h => h.neto != null), neto = netoOk ? H.reduce((s, h) => s + h.neto, 0) : null, inv = H.reduce((s, h) => s + (h.inv || 0), 0);
  let ac = 0, tot = 0; const curva = H.map((h, i) => { ac += h.picks.filter(x => x[1]).length; tot += h.picks.length; return {y: 100 * ac / tot, t: `Jugada ${i + 1} (${fecha(h.f)}): ${nf(100 * ac / tot, 0)}% de aciertos acumulado`}; });
  return `<section class="pan h-rend"><div class="ph"><h2>Tu rendimiento <small>(${n} pronósticos en ${H.length} jugada${H.length > 1 ? 's' : ''})</small></h2></div>
  <div class="rend">${donut([{v: g / n, c: COL.l, t: `Aciertos: ${g} de ${n}`}], nf(100 * g / n, 0) + '%', 'Aciertos', 128)}
  <ul class="rk"><li><span class="ok">${ic('check', 16)}</span> Aciertos: <b>${g}</b></li><li><span class="ko">${ic('x', 16)}</span> Fallos: <b>${n - g}</b></li><li>${ic('star', 16)} Beneficio: <b class="${cls(neto)}">${neto == null ? 'no calculable' : sg(neto) + MON}</b></li><li>${ic('bars', 16)} ROI: <b class="${cls(neto)}">${neto == null || !inv ? '—' : sg(100 * neto / inv, 1) + '%'}</b></li></ul>
  <div class="rl">${H.length > 1 ? lineas([{c: COL.l, pts: curva}], {yMax: 100, h: 130, yfmt: v => v + '%', xLab: '% de aciertos acumulado, jugada por jugada', aria: 'Porcentaje de aciertos acumulado'}) : '<p class="nota">La curva aparece desde la segunda jugada revelada.</p>'}</div></div>
  ${neto == null ? '<p class="nota">Sin cuotas reales, el beneficio y el ROI no se pueden calcular.</p>' : ''}</section>`;
}
function resumenMercado() {
  const picks = S.hist.flatMap(h => h.picks);
  const fila = (t, i, L) => { const g = L ? L.filter(x => x[1]).length : 0, v = L && L.length ? 100 * g / L.length : null;
    return `<div class="pb"><span class="pbl">${i} ${t}</span><span class="tr">${v != null ? `<i style="width:${v.toFixed(1)}%;background:${COL.l}"></i>` : ''}</span><b>${v != null ? nf(v, 0) + '%' : '—'}</b></div><div class="nota" style="margin:-6px 0 4px">${L ? (L.length ? `${g} acierto${g === 1 ? '' : 's'} de ${L.length}` : 'todavía sin jugadas') : 'mercado sin datos todavía'}</div>`; };
  return `<section class="pan h-merc"><div class="ph"><h2>Resumen por mercado</h2></div>
  ${fila('Resultado final (1X2)', ic('ball', 16), picks.filter(x => ['1', 'X', '2'].includes(x[0])))}${fila('Doble oportunidad', ic('layers', 16), picks.filter(x => ['1X', 'X2', '12'].includes(x[0])))}
  ${fila('Goles (2,5 y ambos marcan)', ic('chart', 16), picks.filter(x => GRUPO(x[0]) === 'goles'))}${fila('Córners', ic('flag', 16), null)}${fila('Tarjetas', ic('card', 16), null)}
  <p class="nota">Tus aciertos por mercado en las jugadas reveladas. Goles, córners y tarjetas se suman cuando haya datos.</p></section>`;
}
/* arquitectura: ANALYTIC DATA · Sports Intelligence Platform */
Object.assign(IC, {db: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
  lab: '<path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7.5 15h9"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V4z"/><path d="M14 8h3M14 12h5M14 16h3M17 8v-2M19 12h1M17 16v2"/><circle cx="17" cy="5" r="1"/><circle cx="20.5" cy="12" r="1"/><circle cx="17" cy="19" r="1"/>',
  mkt: '<path d="M3 20h18M6 17v-3M10 17v-6M14 17v-4M18 17V9"/><path d="M4 11l5-5 4 3 7-6"/>'});
const ARQ = [['db', 'Data Engine', 'Estadísticas históricas y en vivo', 'on', 'Histórico activo · en vivo pendiente', '#estadisticas'],
  ['news', 'Context Engine', 'Noticias, calendario y disponibilidad', 'mid', 'Calendario activo · noticias pendientes', '#calendario'],
  ['mkt', 'Market Index', 'Consenso de cuotas de mercado', 'mid', 'The Odds API · 1X2, una captura diaria', '#mercados'],
  ['brain', 'AI Engine', 'Modelos propios de análisis', 'on', 'Modelo estadístico A activo', '#partidos'],
  ['lab', 'AI Lab', 'Validación y aprendizaje', 'mid', 'Calibración y backtesting activos', '#simulador'],
  ['people', 'Community', 'Analistas, ROI y rankings', 'mid', 'Rendimiento personal · rankings pendientes', '#rendimiento']];
const arquitectura = () => `<section class="pan arq h-arq" aria-labelledby="arqT"><div class="arq-top">${ic('brain', 38)}<b id="arqT">ANALYTIC DATA</b><span>Sports Intelligence Platform</span></div>
  <div class="arq-g">${ARQ.map(([i, t, d, e, est, h]) => `<a class="arq-m ${e}" href="${h}">${ic(i, 26)}<b>${t}</b><span>${d}</span><small><i></i>${est}</small></a>`).join('')}</div>
  <div class="arq-flow" aria-hidden="true"><span></span></div>
  <div class="arq-bot"><b>ANALYTIC DATA INTELLIGENCE</b><span>Análisis integral, verificable y actualizado</span></div></section>`;
/* panel de administración interno (#admin): no está en el menú (punto 68) */
V.admin = () => {
  cargarSel();
  const F = S.P.filter(fin), ht = F.filter(p => p.hl != null).length, V0 = validacionModelo(null), u = S.ui.sim || (S.ui.sim = {usu: 1000, vis: 5, par: 40, fr: 15, hs: 12});
  const k = (t, v, s, c = '') => `<div class="ak ${c}"><span>${t}</span><b>${v}</b><small>${s}</small></div>`;
  const porDia = Math.round(u.par * (u.hs * 60 / u.fr)), sinCache = u.usu * u.vis, mes = porDia * 30;
  const inp = (key, t, min, max, step) => `<label>${t}<input type="number" data-sim="${key}" value="${u[key]}" min="${min}" max="${max}" step="${step}"></label>`;
  return `<h1>Panel de administración <small class="sub">(interno)</small></h1>
  <div class="alerta info">Página interna: con el servidor de cuentas solo entra una cuenta con rol de administrador. Los números salen de la base y de API-Football. Donde dice "—" todavía no hay sistema que lo mida: no se completa con valores inventados. <button type="button" class="lnk" data-adxir="adx-a-apif">Ver consultas de API-Football de hoy ↓</button></div>
  <div class="akg">${k('Partidos en la base', S.P.length.toLocaleString(LOC()), F.length.toLocaleString(LOC()) + ' finalizados')}${k('Competiciones', S.C.length, 'base principal (football-data.org); más ligas vía API-Football')}${k('Equipos', Object.keys(S.E).length, 'con escudo oficial')}
  ${k('Completitud de datos', nf(100 * ht / (F.length || 1), 2) + '%', 'marcador al descanso', 'ok')}${k('Modelo (Brier 1X2)', V0 ? nf(V0.brier, 3) : '—', V0 ? V0.n.toLocaleString(LOC()) + ' partidos · azar 0,667' : '', 'ok')}${k('Gasto en servicios', 'USD 16 / mes', 'API-Football Pro desde el 8-dic; el resto, planes gratis')}</div>
  <div class="adm2">
  <section class="pan"><h2>Proveedores y APIs</h2><div class="scroll"><table class="t"><thead><tr><th>Proveedor</th><th>Datos</th><th>Plan</th><th>Estado</th><th>Última sincronización</th></tr></thead><tbody>
   <tr><td>football-data.org</td><td>Partidos, resultados, descanso, escudos</td><td>Gratis</td><td><span class="est on">Activo</span></td><td>${esc(S.gen || '—')}</td></tr>
   <tr><td>martj42/international_results</td><td>Selecciones: resultados desde 1872, penales y goleadores</td><td>CC0 (libre)</td><td><span class="est on">Activo</span></td><td>${S.SEL ? 'hasta ' + esc(S.SEL.ultimo) : '…'}</td></tr>
   <tr><td>API-Football</td><td>Fichas de partidos: cuotas, bajas, alineaciones, estadísticas, eventos y en vivo de destacados</td><td>Pro · USD 16/mes · 7.500 consultas/día</td><td><span class="est on">Activo</span></td><td>rutina cada 3 h</td></tr>
   <tr><td>The Odds API</td><td>Cuotas prepartido de varias casas (mediana)</td><td>Gratis · 500 créditos/mes</td><td><span class="est on">Activo</span></td><td>tarea diaria</td></tr>
   <tr><td>Histórico por equipo (córners, tarjetas, remates)</td><td>Banco histórico de estadísticas por partido</td><td>API-Football Pro</td><td><span class="est mid">En construcción</span></td><td>—</td></tr>
   <tr><td>Lesiones y sanciones</td><td>Bajas y dudas de cada partido</td><td>API-Football Pro</td><td><span class="est on">Activo</span></td><td>rutina cada 3 h</td></tr>
   <tr><td>Noticias (Context Engine)</td><td>Contexto de 24 y 48 h</td><td>—</td><td><span class="est off">Sin elegir</span></td><td>—</td></tr></tbody></table></div></section>
  <section class="pan"><h2>Módulos</h2>${ARQ.map(([i, t, d, e, est]) => `<div class="amod">${ic(i, 20)}<b>${t}</b><span class="est ${e}">${est}</span></div>`).join('')}</section></div>
  <section class="pan"><h2>Simulador de consumo de API</h2><p class="sub">Con la arquitectura centralizada (proveedor → nuestra base y caché → usuarios), las consultas al proveedor dependen de cuántos partidos seguimos, no de cuántos usuarios hay.</p>
   <div class="simf">${inp('usu', 'Usuarios activos por día', 0, 1e7, 100)}${inp('vis', 'Fichas que abre cada usuario', 1, 100, 1)}${inp('par', 'Partidos con cuotas por día', 0, 2000, 10)}${inp('fr', 'Actualizar cuotas cada (min)', 1, 240, 1)}${inp('hs', 'Horas de seguimiento previas', 1, 72, 1)}</div>
   <div class="akg">${k('Consultas al proveedor por día', porDia.toLocaleString(LOC()), 'con caché central', 'ok')}${k('Por mes', mes.toLocaleString(LOC()), 'plan gratis de The Odds API: 500 créditos', mes > 500 ? 'warn' : 'ok')}${k('Sin caché serían', sinCache.toLocaleString(LOC()) + ' / día', 'una consulta por ficha abierta', 'err')}${k('Ahorro por caché', sinCache > porDia ? nf(100 * (1 - porDia / sinCache), 1) + '%' : '—', 'consultas evitadas')}</div>
   <p class="nota">Cada consulta puede costar más de un crédito según la cantidad de mercados y regiones. Precios de planes pagos: a confirmar con el proveedor antes de decidir. No se contrata nada sin autorización.</p></section>
  <section class="pan"><h2>Usuarios y comunidad</h2><div class="akg">${k('Usuarios registrados', '—', 'se ven en la pestaña Usuarios')}${k('Usuarios activos', '—', 'se ven en la pestaña Usuarios')}${k('Suscriptores', '—', 'sin planes pagos')}${k('Jugadas en este navegador', S.hist.length, 'guardadas solo en este equipo')}</div>
   <p class="nota">Antes de habilitar cuentas: política de privacidad (Ley 25.326), alias, perfiles públicos opcionales, exportar y borrar cuenta, mayores de 18. El perfil del usuario va a ser una pantalla separada de este panel.</p></section>
  ${indicadoresCobertura()}${matrizCobertura()}`;
};
/* AnalyticData Achievements · Mis logros (práctica local; la emisión real requiere cuentas y verificación) */
const NIVEL = {bronce: ['#cd7f32', 'Bronce'], plata: ['#c0c7d1', 'Plata'], oro: ['#f5c518', 'Oro'], platino: ['#9fe7f5', 'Platino'], diamante: ['#33EBFF', 'Diamante'], elite: ['#a78bfa', 'Élite']};
// criterios configurables (borrador): calidad y muestra mínima, nunca volumen solo
const LOGROS = [
  ['bronce', '🥉', 'Primeros pasos', 'Completar 20 pronósticos evaluados.', st => [st.n, 20]],
  ['bronce', '📅', 'Desafío completo', 'Completar un desafío de fin de semana (5 + 5).', st => [Math.min(1, st.dComp), 1]],
  ['bronce', '⚽', 'Explorador de ligas', 'Pronósticos evaluados en 3 competiciones distintas.', st => [st.ligas, 3]],
  ['plata', '🥈', 'Constancia', '60 pronósticos en 4 semanas distintas o más.', st => [Math.min(st.n / 60, st.semanas / 4) * 60, 60]],
  ['plata', '🎯', 'Le ganaste al modelo', 'En 3 desafíos completos, más aciertos que la elección de AnalyticData.', st => [Math.min(3, st.dGan), 3]],
  ['oro', '🥇', 'Rendimiento destacado', 'Con 100 o más pronósticos, el límite inferior del rango 95% supera el 55%.', st => [st.n >= 100 ? Math.min(55, 100 * st.wlo) : Math.min(54, st.n * .54), 55]],
  ['platino', '🎓', 'Especialista de liga', '50 o más pronósticos en una liga con límite inferior del 95% sobre 55%.', st => [Math.min(55, 100 * st.espLo), 55]],
  ['diamante', '💎', 'Excelencia estadística', 'Calibración y precisión sostenidas en 300 o más pronósticos. Criterio a definir con datos.', () => [0, 1]],
  ['elite', '🏆', 'Campeón', 'Primer puesto de un ranking mensual o anual.', () => [0, 1], 'Requiere cuentas y ranking'],
  ['elite', '🛡', 'Analista verificado', 'Historial auditable con sello de hora en el servidor.', () => [0, 1], 'Requiere cuentas']];
function statsLocales() {
  const P = S.hist.flatMap(h => (h.picks || []).map(x => ({ok: x[1], c: x[3], f: h.f}))), n = P.length, ok = P.filter(x => x.ok).length, w = wilson(ok, n);
  const porLiga = {}; P.forEach(x => { (porLiga[x.c] = porLiga[x.c] || [0, 0])[0]++; if (x.ok) porLiga[x.c][1]++; });
  const espLo = Math.max(0, ...Object.values(porLiga).filter(([m]) => m >= 50).map(([m, o]) => wilson(o, m)[0]));
  const semanas = new Set(P.map(x => { const d = new Date(x.f); return d.getFullYear() + '-' + Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 6048e5); })).size;
  return {n, ok, wlo: w ? w[0] : 0, ligas: Object.keys(porLiga).length, espLo, semanas, ...statsDesafio()};
}
const fanId = () => { if (!S.cfg.fanId) { let n = 0; try { n = crypto.getRandomValues(new Uint32Array(1))[0] % 1e6; } catch (e) { n = Math.floor(Math.random() * 1e6); } S.cfg.fanId = 'FAN #' + String(n).padStart(6, '0'); guardar(); } return S.cfg.fanId; }; /* Plan Maestro v2, D1: nombre público generado; en el prototipo es local y provisorio */
const medalla = (lv, ico, on) => `<span class="med ${on ? 'on' : ''}" style="--mc:${NIVEL[lv][0]}"><span>${ico}</span></span>`;
V.logros = () => {
  const st = statsLocales(), alias = fanId();
  return `<nav class="migas"><a href="#perfil">Perfil</a><span>›</span><span>Mis logros</span></nav><h1>Mis logros</h1>
  <div class="alerta warn"><b>Modo práctica.</b> Tus logros se calculan con las jugadas guardadas en este navegador. Hasta que existan cuentas y verificación en el servidor, no se emiten diplomas ni reconocimientos oficiales, y no hay premios anunciados.</div>
  <div class="akg"><div class="ak"><span>Pronósticos evaluados</span><b>${st.n}</b><small>en este navegador</small></div><div class="ak"><span>Aciertos</span><b>${st.ok}</b><small>${st.n ? nf(100 * st.ok / st.n, 1) + '%' : '—'}</small></div><div class="ak"><span>Rango probable (95%)</span><b>${st.n ? nf(100 * st.wlo, 0) + '% o más' : '—'}</b><small>límite inferior</small></div><div class="ak"><span>Competiciones</span><b>${st.ligas}</b><small>${st.semanas} semana${st.semanas === 1 ? '' : 's'} activas</small></div></div>
  <h2>Reconocimientos</h2><div class="lgg">${LOGROS.map(([lv, ico, t, d, fn, req]) => { const [v, max] = fn(st), ok = !req && v >= max, pct = Math.max(0, Math.min(100, 100 * v / max));
    return `<div class="lg ${ok ? 'on' : ''}">${medalla(lv, ico, ok)}<div><small style="color:${NIVEL[lv][0]}">${NIVEL[lv][1]}</small><b>${t}</b><p>${d}</p>${req ? `<span class="tag">${req}</span>` : `<span class="b2"><i style="width:${pct.toFixed(0)}%;background:${NIVEL[lv][0]}"></i></span><small>${ok ? 'Alcanzado en práctica' : 'Progreso ' + nf(pct, 0) + '%'}</small>`}</div></div>`; }).join('')}</div>
  <p class="nota">Ningún logro se gana solo por volumen: todos piden una muestra mínima y calidad medida con un rango de confianza. Los criterios son un borrador configurable desde administración.</p>
  <h2>Vista previa del diploma</h2><div class="dipl" role="img" aria-label="Ejemplo de diploma, sin validez"><div class="dw">EJEMPLO · SIN VALIDEZ</div>
   <div class="dh">${ic('brain', 30)}<b>ANALYTIC DATA</b><span>Sports Intelligence Platform</span></div>
   <div class="dt">Reconocimiento</div><div class="dn">${esc(alias)}</div><div class="dm2">${medalla('oro', '🥇', true)}<b>Rendimiento destacado · Oro</b></div>
   <div class="ds"><span>Período<br><b>—</b></span><span>Pronósticos<br><b>—</b></span><span>Aciertos<br><b>—</b></span><span>Ranking<br><b>—</b></span></div>
   <div class="df"><span>N.º de certificado<br><b>AD-AAAA-XXXXXX</b></span><span class="qr">QR de verificación<br><small>se activa con cuentas</small></span><span>Emitido<br><b>—</b></span></div>
   <p class="dl">Reconocimiento interno de AnalyticData basado en estadísticas verificadas en la plataforma. No es una certificación académica ni profesional.</p></div>
  <p class="nota">Cuando estén las cuentas: el diploma congela las estadísticas del momento en que se obtuvo, lleva un número único y un QR con link de verificación, y se puede compartir en formato horizontal, cuadrado o vertical. En público solo aparece tu identificador FAN (por ejemplo ${esc(fanId())}), nunca tu nombre ni tus datos de contacto. Vos elegís qué logros son públicos.</p>`;
};
/* Desafío de fin de semana: 5 partidos elige AnalyticData + 5 elige el usuario. Unidades virtuales, sin dinero real. */
const finde = (base = new Date()) => { const d = new Date(base); d.setHours(0, 0, 0, 0); const w = d.getDay(); d.setDate(d.getDate() + (w === 0 ? -2 : w === 1 ? -3 : 5 - w)); const h = new Date(d); h.setDate(h.getDate() + 4); return {ini: d, fin: h, k: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')}; };
const findePasado = () => { const a = finde(); return finde(new Date(+a.ini - 7 * 864e5)); };
const partidosFinde = W => S.P.filter(p => p.m && p.f >= W.ini.toISOString() && p.f < W.fin.toISOString()).sort((a, b) => a.f.localeCompare(b.f));
function eleccionAD(L) {  // las 5 de mayor probabilidad del modelo (1, X o 2), máximo 2 por competición
  const C = L.map(p => { const s = [['1', p.m.p1], ['X', p.m.px], ['2', p.m.p2]].sort((a, b) => b[1] - a[1])[0]; return [p, s[0], s[1]]; }).sort((a, b) => b[2] - a[2]);
  const out = [], porC = {}; for (const [p, s] of C) { if ((porC[p.c] || 0) >= 2) continue; porC[p.c] = (porC[p.c] || 0) + 1; out.push([p.id, s]); if (out.length === 5) break; } return out;
}
const cuotaDes = (p, s) => { const c = cuota(p, s); if (c && !c.est) return {v: c.v, real: true}; const q = prob(p, s); return q ? {v: 1 / q, real: false} : null; };
function evalDes(G) {  // G = [[id, sel], ...]
  const r = {n: G.length, res: 0, ok: 0, inv: 0, neto: 0, pend: 0};
  G.forEach(([id, s]) => { const p = S.byId.get(id); if (!p || !fin(p)) { r.pend++; return; } r.res++; const ok = gana(s, p), c = cuotaDes(p, s); if (ok) r.ok++; if (c) { r.inv++; r.neto += ok ? c.v - 1 : -1; } });
  r.roi = r.inv ? 100 * r.neto / r.inv : null; return r;
}
const desafios = () => S.des || (S.des = LS.get('desafios', {}));
const guardarDes = () => LS.set('desafios', S.des);
const desCompleto = d => d.yo.length >= 5 && (d.tipo === 'practica' ? d.rev : evalDes([...d.ad, ...d.yo]).pend === 0);
function statsDesafio() { const D = Object.values(desafios()).filter(desCompleto); return {dComp: D.length, dGan: D.filter(d => evalDes(d.yo).ok > evalDes(d.ad).ok).length}; }
V.desafio = () => {
  const tipo = S.ui.dtipo || 'real', W = tipo === 'real' ? finde() : findePasado(), key = tipo + ':' + W.k, D = desafios()[key], L = partidosFinde(W), ahora = new Date().toISOString();
  const rango = W.ini.toLocaleDateString(LOC(), {day: 'numeric', month: 'short'}) + ' al ' + new Date(+W.fin - 1).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'});
  const ciego = tipo === 'practica' && !(D && D.rev), selBtn = (id, v, on, dis) => `<button class="dsb ${on ? 'on' : ''}" data-dpk="${id}" data-v="${v}" ${dis ? 'disabled' : ''} aria-pressed="${on}" aria-label="${v === '1' ? 'Gana local' : v === 'X' ? 'Empate' : 'Gana visitante'}">${v}</button>`;
  const res = (p, s) => { if (!fin(p) || ciego) return `<span class="dsr pend">${tipo === 'practica' ? 'oculto' : 'pendiente'}</span>`; const ok = gana(s, p); return `<span class="dsr ${ok ? 'ok' : 'ko'}">${p.gl}-${p.gv} ${ok ? '✓' : '✗'}</span>`; };
  const fila = (p, inner) => `<div class="dsf"><small>${new Date(p.f).toLocaleDateString(LOC(), {weekday: 'short', day: 'numeric'})} ${hhmm(p.f)} · ${esc(comp(p.c).n)}</small><div class="dse"><span>${crest(p.l)}${nom(p.l)}</span><span>${crest(p.v)}${nom(p.v)}</span></div>${inner}</div>`;
  const tabs = `<div class="chips">${[['real', 'Este fin de semana'], ['practica', 'Práctica: fin de semana pasado']].map(([v, t]) => `<button class="chip" data-dtipo="${v}" aria-pressed="${tipo === v}">${t}</button>`).join('')}</div>`;
  const cab = `<h1>Desafío de fin de semana</h1><p class="sub">AnalyticData elige 5 partidos con su modelo y vos elegís otros 5 con tu criterio. Comparamos aciertos y rendimiento con unidades virtuales. No hay dinero real ni premios.</p>${tabs}`;
  if (L.length < 10) return cab + `<div class="vacio">Del ${rango} hay ${L.length} partido${L.length === 1 ? '' : 's'} con modelo en la base: hacen falta al menos 10. Volvé cuando se actualicen los datos.</div>`;
  if (!D) { const pre = eleccionAD(L.filter(p => tipo === 'practica' || p.f > ahora));
    return cab + `<section class="pan"><h2>${tipo === 'real' ? 'Fin de semana del ' + rango : 'Práctica con el fin de semana del ' + rango}</h2><p>${L.length} partidos disponibles. ${tipo === 'practica' ? 'Los resultados quedan ocultos hasta que reveles: es como jugarlo en vivo.' : 'Tus elecciones se pueden cambiar hasta que empiece cada partido.'}</p>
      <ol class="pasos"><li>Al empezar, AnalyticData congela sus 5 elecciones (no cambian después).</li><li>Vos elegís 5 partidos distintos y marcás 1, X o 2.</li><li>${tipo === 'practica' ? 'Revelás los resultados' : 'Cuando terminen los partidos'} y comparamos los dos grupos y el promedio.</li><li>Si querés, seguís eligiendo de a 5 más para medir mejor tu rendimiento.</li></ol>
      <button class="btn pri" data-dini="${key}" ${pre.length < 5 ? 'disabled' : ''}>Empezar desafío</button></section>`; }
  const usados = new Set(D.ad.map(x => x[0])), yoM = new Map(D.yo), lim = D.lim || 5, ra = evalDes(D.ad), ry = evalDes(D.yo), rt = evalDes([...D.ad, ...D.yo]), lleno = D.yo.length >= lim;
  const kp = (t, r, n) => `<div class="ak"><span>${t}</span><b>${ciego ? '—' : r.ok + ' / ' + n}</b><small>${ciego ? 'se ve al revelar' : r.pend ? r.pend + ' pendiente' + (r.pend > 1 ? 's' : '') : r.roi == null ? 'sin cuotas' : 'rendimiento ' + sg(r.roi, 1) + '%'}</small></div>`;
  const veredicto = ciego || ra.pend || ry.pend || D.yo.length < 5 ? '' : `<div class="alerta ${ry.ok > ra.ok ? 'ok' : ry.ok === ra.ok ? 'info' : 'warn'}">${ry.ok > ra.ok ? '¡Le ganaste al modelo este fin de semana!' : ry.ok === ra.ok ? 'Empataste con el modelo.' : 'Esta vez el modelo acertó más.'} Con 5 partidos por grupo la diferencia puede ser suerte: lo valioso es el acumulado de varios desafíos.</div>`;
  const hist = Object.entries(desafios()).filter(([, d]) => desCompleto(d)).sort((a, b) => b[0].localeCompare(a[0]));
  const acum = hist.reduce((a, [, d]) => { const x = evalDes(d.ad), y = evalDes(d.yo); a.an += x.res; a.ao += x.ok; a.yn += y.res; a.yo += y.ok; a.ai += x.inv; a.anet += x.neto; a.yi += y.inv; a.ynet += y.neto; return a; }, {an: 0, ao: 0, yn: 0, yo: 0, ai: 0, anet: 0, yi: 0, ynet: 0});
  return cab + `<p class="nota">${tipo === 'real' ? 'Fin de semana del ' + rango : 'Práctica · fin de semana del ' + rango + (ciego ? ' · resultados ocultos' : '')}</p>
  <div class="akg">${kp('AnalyticData', ra, D.ad.length)}${kp('Vos', ry, D.yo.length)}${kp('Promedio del desafío', rt, D.ad.length + D.yo.length)}<div class="ak"><span>Elegidos por vos</span><b>${D.yo.length} / ${lim}</b><small>${lleno ? 'completo' : 'faltan ' + (lim - D.yo.length)}</small></div></div>${veredicto}
  <div class="dsg"><section class="pan"><h2>Elección de AnalyticData</h2>${D.ad.map(([id, s]) => { const p = S.byId.get(id), c = cuotaDes(p, s); return p ? fila(p, `<div class="dsx"><span class="dsb on fija">${s}</span><small>${nf(100 * prob(p, s), 0)}% · cuota ${c ? nf(c.v, 2) : '—'}${c && !c.real ? '*' : ''}</small>${res(p, s)}</div>`) : ''; }).join('')}</section>
  <section class="pan"><h2>Tu elección</h2><p class="sub">${lleno ? 'Ya elegiste tus partidos. Tocá otra opción para cambiarla' + (tipo === 'real' ? ' antes de que empiece el partido' : '') + ', o la misma para quitarla.' : 'Elegí ' + (lim - D.yo.length) + ' más: marcá 1 (local), X (empate) o 2 (visitante).' + (tipo === 'real' ? ' Tocá el partido para analizarlo.' : '')}</p>
   ${L.filter(p => !usados.has(p.id)).map(p => { const s = yoM.get(p.id), bloq = (tipo === 'real' && p.f <= ahora) || (tipo === 'practica' && D.rev); return fila(p, `<div class="dsx">${['1', 'X', '2'].map(v => selBtn(p.id, v, s === v, bloq || (!s && lleno))).join('')}${s ? res(p, s) : bloq && tipo === 'real' ? '<span class="dsr pend">empezó</span>' : ''}</div>`).replace('<div class="dse">', tipo === 'real' ? `<div class="dse" data-ficha="${p.id}" role="button" tabindex="0">` : '<div class="dse">'); }).join('')}</section></div>
  <div class="fila-btn">${tipo === 'practica' && !D.rev ? `<button class="btn pri" data-drev="${key}" ${D.yo.length < 5 ? 'disabled' : ''}>Revelar resultados</button>` : ''}${lleno && (tipo === 'real' || !D.rev) && L.length - usados.size > D.yo.length ? `<button class="btn" data-dmas="${key}">Seguir eligiendo: 5 partidos más</button>` : ''}<button class="btn" data-dbor="${key}">Borrar este desafío</button></div>
  <p class="nota">* Cuota justa del modelo (1 / probabilidad, sin margen de casa): se usa solo cuando el partido no tiene cuota de referencia real (The Odds API). Rendimiento = unidades netas / unidades jugadas × 100, con 1 unidad virtual por partido. Con cuotas justas, elegir siempre lo que dice el modelo da cerca de 0% a la larga: si vos sumás más, tu criterio agrega información. Cuando haya proveedor de cuotas, se usan las reales.</p>
  <h2>Acumulado: vos contra el modelo</h2>${hist.length ? `<div class="akg"><div class="ak"><span>Desafíos completos</span><b>${hist.length}</b><small>en este navegador</small></div><div class="ak"><span>Tus aciertos</span><b>${acum.yn ? nf(100 * acum.yo / acum.yn, 1) + '%' : '—'}</b><small>${acum.yo} de ${acum.yn}</small></div><div class="ak"><span>Aciertos del modelo</span><b>${acum.an ? nf(100 * acum.ao / acum.an, 1) + '%' : '—'}</b><small>${acum.ao} de ${acum.an}</small></div><div class="ak"><span>Rendimiento vos / modelo</span><b>${acum.yi ? sg(100 * acum.ynet / acum.yi, 1) : '—'}% / ${acum.ai ? sg(100 * acum.anet / acum.ai, 1) : '—'}%</b><small>unidades virtuales</small></div></div>
   <div class="scroll"><table class="t stack"><thead><tr><th>Fin de semana</th><th>Tipo</th><th>Modelo</th><th>Vos</th><th>Rend. modelo</th><th>Rend. vos</th></tr></thead><tbody>${hist.map(([k, d]) => { const x = evalDes(d.ad), y = evalDes(d.yo); return `<tr><td>${k.split(':')[1]}</td><td>${d.tipo === 'practica' ? 'Práctica' : 'En vivo'}</td><td>${x.ok}/${x.n}</td><td>${y.ok}/${y.n}</td><td class="${cls(x.roi)}">${x.roi == null ? '—' : sg(x.roi, 1) + '%'}</td><td class="${cls(y.roi)}">${y.roi == null ? '—' : sg(y.roi, 1) + '%'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="vacio">Cuando completes tu primer desafío, acá vas a ver tu acumulado contra el modelo.</div>'}
  <p class="nota">Ranking entre usuarios: se activa cuando existan cuentas. Tus desafíos completos suman en <a href="#logros">Mis logros</a>.</p>`;
};
/* Centro de partidos (referencias funcionales: SofaScore y OneFootball, con identidad propia) */
const HUBT = [['partidos', 'Partidos', 'ball'], ['ligas', 'Ligas', 'trophy'], ['favoritos', 'Favoritos', 'star'], ['envivo', 'En vivo', 'chart']];
const selectorHub = act => `<nav class="hubsel" aria-label="Vista de partidos">${HUBT.map(([k, t, i]) => `<a href="#${k}" aria-current="${act === k ? 'page' : 'false'}">${ic(i, 16)}<span>${t}</span>${k === 'envivo' ? '<i class="vivo-dot" aria-hidden="true"></i>' : ''}</a>`).join('')}</nav>`;
const favs = () => (S.cfg.favs ||= []);
const ordenComps = () => { const F = favs(); return [...F.map(c => S.CC[c]).filter(Boolean), ...S.C.filter(c => !F.includes(c.c))]; };
const VISTAS = [['horizontal', 'Horizontal'], ['compacta', 'Compacta'], ['ampliada', 'Estadística ampliada']];
const ORDENES = [['comp', 'Por competición'], ['crono', 'Cronológico']];
function filaPartido(p, vista, conComp) {
  const C = comp(p.c), f = fin(p), m = p.m, vivo = ['IN_PLAY', 'PAUSED'].includes(p.st), w = f ? (p.gl > p.gv ? 'l' : p.gl < p.gv ? 'v' : '') : '';
  const hoy = new Date(p.f).toDateString() === new Date().toDateString();
  const t = f ? `<b>${p.gl} - ${p.gv}</b><small>Final</small>` : adj(p) ? `<b>${p.gl} - ${p.gv}</b><small>Adjudicado</small>` : vivo ? (p.gl != null ? `<b class="vv">${p.gl} - ${p.gv}</b><small>${p.st === 'PAUSED' ? 'Entretiempo' : p.min != null ? p.min + "'" : ESTADO[p.st]} · en vivo</small>` : `<b class="vv">${ESTADO[p.st]}</b><small>en vivo</small>`) : `<b>${hhmm(p.f)}</b><small>${hoy ? 'Prepartido' : new Date(p.f).toLocaleDateString(LOC(), {weekday: 'short', day: 'numeric', month: 'short'})}</small>`;
  const pr = m ? `<span class="hp" title="Probabilidad del modelo: local, empate y visitante"><i>${nf(100 * m.p1, 0)}</i><i class="x">${nf(100 * m.px, 0)}</i><i class="v">${nf(100 * m.p2, 0)}</i></span>` : '<span class="hp na">sin modelo</span>';
  const ext = vista === 'ampliada' && m ? `<span class="hx"><span class="hbar" aria-hidden="true"><i style="width:${(100 * m.p1).toFixed(1)}%"></i><i class="x" style="width:${(100 * m.px).toFixed(1)}%"></i><i class="v" style="width:${(100 * m.p2).toFixed(1)}%"></i></span><small>+2,5 goles <b>${nf(100 * prob(p, 'O25'), 0)}%</b></small><small>Ambos marcan <b>${nf(100 * prob(p, 'BTS'), 0)}%</b></small><small>Goles esperados <b>${nf(gEsp(p).eh, 1)} - ${nf(gEsp(p).ea, 1)}</b></small></span>` : '';
  return `<a class="hrow v-${vista} ${conComp ? 'ck' : ''}" href="#partido-${p.id}" aria-label="${nom(p.l)} contra ${nom(p.v)}">${conComp ? `<small class="hc">${compIco(C)} ${esc(C.n)}</small>` : ''}<span class="he l ${w === 'l' ? 'gan' : ''}">${crest(p.l)}<span>${nom(p.l)}</span></span><span class="ht">${t}</span><span class="he v ${w === 'v' ? 'gan' : ''}">${crest(p.v)}<span>${nom(p.v)}</span></span>${pr}<span class="chev" aria-hidden="true">›</span>${ext}</a>`;
}
function grupoComp(C, ps, vista, fav, iFav, nFav) {
  const cerr = (S.cfg.colap || []).includes(C.c), id = 'g-' + C.c, ord = fav && S.ui.ordenar;
  return `<section class="hg ${fav ? 'fav' : ''}"><div class="hgh">
    <button class="hgt" data-col="${C.c}" aria-expanded="${!cerr}" aria-controls="${id}">${compIco(C)}<span><b>${esc(C.n)}</b><small>${flag(C.pais)} ${esc(pais(C.pais))} · ${ps.length} partido${ps.length === 1 ? '' : 's'}</small></span><span class="car" aria-hidden="true">${cerr ? '▸' : '▾'}</span></button>
    ${ord ? `<button class="hgb" data-fmov="${C.c}" data-d="-1" ${iFav === 0 ? 'disabled' : ''} aria-label="Subir ${esc(C.n)}">▲</button><button class="hgb" data-fmov="${C.c}" data-d="1" ${iFav === nFav - 1 ? 'disabled' : ''} aria-label="Bajar ${esc(C.n)}">▼</button>` : ''}
    <button class="hgb pin ${fav ? 'on' : ''}" data-fav="${C.c}" aria-pressed="${fav}" aria-label="${fav ? 'Desfijar ' : 'Fijar '}${esc(C.n)}" title="${fav ? 'Desfijar' : 'Fijar como favorita'}">${ic('pin', 18)}</button></div>
    <div id="${id}" ${cerr ? 'hidden' : ''}><div class="hl">${ps.map(p => filaPartido(p, vista)).join('') || '<div class="vacio">Sin partidos en este período.</div>'}</div>
    <nav class="hgl" aria-label="Accesos de ${esc(C.n)}"><a href="#competicion-${C.c}/tabla">Ver clasificación</a><a href="#competicion-${C.c}/estadisticas">Estadísticas</a><a href="#competicion-${C.c}/calendario">Calendario</a><a href="#competicion-${C.c}/resultados">Resultados</a><a class="ia" href="#competicion-${C.c}/ia">${ic('brain', 16)} Análisis IA</a></nav></div></section>`;
}
function vistaHub(modo) {
  const vista = S.cfg.vista || 'horizontal', orden = S.cfg.orden || 'comp', est = S.cfg.hubEst || 'prox', F = favs(), ahora = new Date().toISOString();
  let L = modo === 'envivo' ? S.P.filter(p => ['IN_PLAY', 'PAUSED'].includes(p.st))
    : est === 'res' ? S.P.filter(p => fin(p) && p.f >= new Date(Date.now() - 7 * 864e5).toISOString()).sort((a, b) => b.f.localeCompare(a.f))
    : S.P.filter(p => !fin(p) && p.f >= ahora && enVentana(p, S.filtro.vent || 'semana')).sort((a, b) => a.f.localeCompare(b.f));
  if (modo === 'favoritos') L = L.filter(p => F.includes(p.c));
  const opc = (k, arr, cur) => `<div class="chips" role="group">${arr.map(([v, t]) => `<button class="chip" data-hpref="${k}" data-v="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div>`;
  const tit = {ligas: 'Ligas', favoritos: 'Favoritos', envivo: 'En vivo'}[modo];
  let cuerpo;
  if (modo === 'envivo' && !L.length) { const pr = S.P.filter(p => !fin(p) && p.f >= ahora && enVentana(p, '3h'));
    cuerpo = `<div class="vacio">No hay partidos en juego en este momento. El seguimiento minuto a minuto necesita un proveedor con eventos en vivo; hoy los datos se actualizan una vez por día.</div><h2>Empiezan en las próximas 3 horas</h2><div class="hl">${pr.map(p => filaPartido(p, vista, true)).join('') || '<div class="vacio">Ninguno.</div>'}</div>`; }
  else if (modo === 'favoritos' && !F.length) cuerpo = `<div class="vacio">Todavía no fijaste ligas. Tocá una liga para fijarla:</div><div class="chips wrap">${S.C.map(c => `<button class="chip" data-fav="${c.c}" aria-pressed="false">${compIco(c)} ${esc(c.n)}</button>`).join('')}</div>`;
  else if (orden === 'crono' || modo === 'envivo') { const dias = [...new Set(L.map(p => new Date(p.f).toDateString()))];
    cuerpo = dias.map(d => { const ps = L.filter(p => new Date(p.f).toDateString() === d); return `<h2 class="hday">${new Date(ps[0].f).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})}</h2><div class="hl">${ps.map(p => filaPartido(p, vista, true)).join('')}</div>`; }).join('') || '<div class="vacio">No hay partidos en este período.</div>'; }
  else { const g = C => { const i = F.indexOf(C.c); return grupoComp(C, L.filter(p => p.c === C.c), vista, i >= 0, i, F.length); };
    const mis = F.length ? `<div class="hmis"><h2>${ic('pin', 18)} Mis competiciones</h2>${F.length > 1 ? `<button class="btn" data-ordenar="1" aria-pressed="${!!S.ui.ordenar}">${S.ui.ordenar ? 'Listo' : 'Ordenar ⇅'}</button>` : ''}</div>${F.map(c => S.CC[c]).filter(Boolean).map(g).join('')}` : '';
    const otras = modo === 'favoritos' ? '' : S.C.filter(c => !F.includes(c.c) && L.some(p => p.c === c.c)).map(g).join('');
    cuerpo = (mis + (otras ? `<div class="hmis"><h2>${F.length ? 'Otras competiciones' : 'Competiciones'}</h2></div>` + (F.length ? '' : '<p class="nota">Tocá el pin de una liga para fijarla arriba.</p>') + otras : '')) || '<div class="vacio">No hay partidos en este período.</div>'; }
  return (modo === 'ligas' ? selectorAmbito('clubes') : '') + selectorHub(modo) + `<h1>${tit}</h1><p class="sub">${modo === 'envivo' ? 'Partidos en juego.' : 'Fijá tus ligas con el pin y ordenalas: aparecen primero. Tus preferencias quedan guardadas en tu perfil.'}</p>
  ${modo === 'envivo' ? '' : `<div class="hbar2">${opc('hubEst', [['prox', 'Próximos'], ['res', 'Resultados (7 días)']], est)}${est === 'prox' ? `<div class="chips" role="group">${VENT.filter(([k]) => k).map(([k, t]) => `<button class="chip" data-hvent="${k}" aria-pressed="${(S.filtro.vent || 'semana') === k}">${t}</button>`).join('')}</div>` : ''}${opc('vista', VISTAS, vista)}${opc('orden', ORDENES, orden)}</div>`}
  ${cuerpo}`;
}
V.ligas = () => vistaHub('ligas');
V.favoritos = () => vistaHub('favoritos');
V.envivo = () => vistaHub('envivo');
/* AnalyticData Global · selecciones nacionales y confederaciones (fuente: martj42/international_results, CC0) */
function cargarSel() { if (S.SEL || S.selCargando) return; S.selCargando = true; fetch('data/selecciones.json').then(r => r.json()).then(d => { S.SEL = d; d.T = d.torneos.map(([n, tipo, cf]) => ({n, tipo, cf})); d.P = d.partidos.map(x => ({f: x[0], l: d.nombres[x[1]], v: d.nombres[x[2]], gl: x[3], gv: x[4], t: d.T[x[5]], neu: !!x[6], pr: x[7], pen: x[8], el: x[9], ev: x[10], pais: x[11]})); rerender(); }).catch(() => { S.selError = true; rerender(); }); }
const TES = {'Friendly': 'Amistoso', 'FIFA World Cup': 'Copa Mundial de la FIFA', 'FIFA World Cup qualification': 'Eliminatorias mundialistas', 'UEFA Euro': 'Eurocopa', 'UEFA Euro qualification': 'Eliminatorias de la Eurocopa', 'Copa América': 'Copa América', 'African Cup of Nations': 'Copa Africana de Naciones', 'African Cup of Nations qualification': 'Eliminatorias de la Copa Africana', 'AFC Asian Cup': 'Copa Asiática', 'AFC Asian Cup qualification': 'Eliminatorias de la Copa Asiática', 'Gold Cup': 'Copa Oro', 'Gold Cup qualification': 'Eliminatorias de la Copa Oro', 'Oceania Nations Cup': 'Copa de Naciones de la OFC', 'Confederations Cup': 'Copa Confederaciones', 'CONMEBOL–UEFA Cup of Champions': 'Finalissima', 'FIFA Series': 'FIFA Series'};
const TIPOS = {amistoso: ['Amistoso', '#94a3b8'], mundial: ['Mundial', '#f5c518'], eliminatoria: ['Eliminatoria mundialista', '#00E5FF'], continental: ['Torneo continental', '#22C55E'], 'eliminatoria continental': ['Eliminatoria continental', '#3B82F6'], 'nations league': ['Nations League', '#a78bfa'], intercontinental: ['Intercontinental', '#f59e0b'], 'otro torneo': ['Otro torneo', '#64748b']};
const CONFS = ['CONMEBOL', 'UEFA', 'CONCACAF', 'AFC', 'CAF', 'OFC'];
const tNom = t => esc(TES[t.n] || t.n);
const tChip = t => `<span class="tchip" style="--tc:${TIPOS[t.tipo][1]}">${TIPOS[t.tipo][0]}</span>`;
const selE = n => S.SEL.equipos[n] || null;
const selNom = n => { const e = selE(n); return esc(e?.es || (e?.iso ? pais(e.iso) : '') || n); };
const selFlag = (n, cl = '') => { const e = selE(n); return e?.iso ? `<span class="sflag ${cl}">${flag(e.iso)}</span>` : `<span class="sflag ph ${cl}" title="Bandera no disponible">${esc(n.slice(0, 3).toUpperCase())}</span>`; };
const selLink = n => `#seleccion-${encodeURIComponent(n)}`;
const probElo = (a, b, neu) => { const t = Math.max(-12, Math.min(12, Math.round((a - b + (neu ? 0 : 100)) / 50))); return S.SEL.modelo.tramos[t]; };
const confDe = n => selE(n)?.conf || '';
const selectorAmbito = act => `<nav class="hubsel amb" aria-label="Ámbito"><a href="#ligas" aria-current="${act === 'clubes' ? 'page' : 'false'}">${ic('trophy', 16)}<span>Clubes</span></a><a href="#selecciones" aria-current="${act === 'selecciones' ? 'page' : 'false'}">${ic('globe', 16)}<span>Selecciones</span></a><a href="#internacionales" aria-current="${act === 'internacionales' ? 'page' : 'false'}">${ic('layers', 16)}<span>Competiciones</span></a></nav>`;
const cargandoSel = () => { cargarSel(); return S.selError ? '<div class="alerta err">No se pudieron cargar los datos de selecciones.</div>' : '<div class="vacio">Cargando datos de selecciones…</div>'; };
function filaSel(p, foco) {
  const w = p.gl > p.gv ? 'l' : p.gl < p.gv ? 'v' : '', pen = p.pen ? ` <small>(pen. ${p.pen === 1 ? selNom(p.l) : selNom(p.v)})</small>` : '';
  return `<div class="srow"><small class="sm">${new Date(p.f + 'T12:00:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: 'numeric'})} · ${tNom(p.t)} ${tChip(p.t)}${p.neu ? ' <span class="tag">neutral</span>' : ''}</small>
   <a class="se ${w === 'l' ? 'gan' : ''}" href="${selLink(p.l)}">${selFlag(p.l)}<span>${selNom(p.l)}</span></a><b class="ss">${p.gl} - ${p.gv}</b><a class="se v ${w === 'v' ? 'gan' : ''}" href="${selLink(p.v)}">${selFlag(p.v)}<span>${selNom(p.v)}</span></a>${pen}</div>`;
}
const FTIPO = [['', 'Todos'], ['ofi', 'Oficiales'], ['amistoso', 'Amistosos'], ['elim', 'Eliminatorias'], ['continental', 'Continentales'], ['mundial', 'Mundiales'], ['nations league', 'Nations League']];
const pasaTipo = (t, f) => !f || (f === 'ofi' ? t.tipo !== 'amistoso' : f === 'elim' ? t.tipo.startsWith('eliminatoria') : t.tipo === f);
V.selecciones = () => {
  if (!S.SEL) return selectorAmbito('selecciones') + '<h1>Selecciones</h1>' + cargandoSel();
  const D = S.SEL, cf = S.ui.sconf || '', q = (S.filtro.selq || '').toLowerCase(), ft = S.ui.stipo || '';
  const FIFA = Object.entries(D.equipos).filter(([, e]) => e.mf), rank = Object.entries(D.elo).filter(([n]) => selE(n)?.mf && (!cf || confDe(n) === cf)).sort((a, b) => a[1][1] - b[1][1]);
  const dest = ['Argentina', 'Brazil', 'Spain', 'France', 'Paraguay', 'Germany', 'Japan', 'Uruguay'];
  const busc = q ? Object.keys(D.equipos).filter(n => (n + ' ' + selNom(n)).toLowerCase().includes(q)).slice(0, 30) : [];
  const ult = D.P.filter(p => pasaTipo(p.t, ft) && (!cf || confDe(p.l) === cf || confDe(p.v) === cf)).slice(-20).reverse();
  return selectorAmbito('selecciones') + `<h1>Selecciones nacionales</h1><p class="sub">Resultados reales de ${D.P.length.toLocaleString(LOC())} partidos internacionales desde 2010 (último: ${fecha(D.ultimo)}). Fuente abierta con licencia CC0. El ranking es un Elo propio documentado, no el ranking FIFA.</p>
  <div class="akg"><div class="ak"><span>Asociaciones FIFA</span><b>${FIFA.length}</b><small>en 6 confederaciones</small></div><div class="ak"><span>Asociaciones sin FIFA</span><b>${Object.values(D.equipos).filter(e => !e.mf).length}</b><small>miembros de una confederación</small></div><div class="ak"><span>Partidos en base</span><b>${D.P.length.toLocaleString(LOC())}</b><small>${D.total_historico.toLocaleString(LOC())} desde 1872 para el Elo</small></div><div class="ak"><span>Modelo Elo</span><b>Brier ${nf(D.modelo.brier, 3)}</b><small>azar ${nf(D.modelo.brier_azar, 3)} · ${D.modelo.n_eval.toLocaleString(LOC())} partidos de prueba</small></div></div>
  <h2>Explorar por confederación</h2><div class="cfg">${CONFS.map(c => { const m = FIFA.filter(([, e]) => e.conf === c).length, na = Object.values(D.equipos).filter(e => !e.mf && e.conf === c).length, top = Object.entries(D.elo).filter(([n]) => confDe(n) === c && selE(n)?.mf).sort((a, b) => a[1][1] - b[1][1])[0];
    return `<a class="cfc" href="#confederacion-${c}"><b>${c}</b><span>${esc(D.confs[c].reg)}</span><small>${m} asociaciones FIFA${na ? ` + ${na} sin FIFA` : ''}</small>${top ? `<small class="ctop">${selFlag(top[0])} ${selNom(top[0])} · Elo ${top[1][0]}</small>` : ''}</a>`; }).join('')}</div>
  <h2>Selecciones destacadas</h2><div class="sdest">${dest.filter(n => D.elo[n]).map(n => `<a href="${selLink(n)}">${selFlag(n, 'xl')}<b>${selNom(n)}</b><small>Elo ${D.elo[n][0]} · #${D.elo[n][1]}</small></a>`).join('')}</div>
  <h2>Buscar selección</h2><label class="sub" style="display:block;max-width:420px">Nombre<input type="search" data-f="selq" value="${esc(S.filtro.selq || '')}" placeholder="Ej.: Paraguay, Japón, Marruecos"></label>
  ${q ? `<div class="sgrid">${busc.map(n => `<a class="sit" href="${selLink(n)}">${selFlag(n)}<span>${selNom(n)}<small>${esc(confDe(n))}${selE(n).mf ? '' : ' · sin FIFA'}</small></span></a>`).join('') || '<div class="vacio">Sin coincidencias.</div>'}</div>` : ''}
  <h2>Ranking Elo AnalyticData</h2><div class="chips wrap" role="group" aria-label="Confederación"><button class="chip" data-sconf="" aria-pressed="${!cf}">Todas</button>${CONFS.map(c => `<button class="chip" data-sconf="${c}" aria-pressed="${cf === c}">${c}</button>`).join('')}</div>
  <div class="scroll"><table class="t"><thead><tr><th>#</th><th style="text-align:left">Selección</th><th>Conf.</th><th>Elo</th><th class="opc">Partidos desde 2010</th></tr></thead><tbody>${rank.slice(0, S.ui.smas ? 250 : 20).map(([n, [e]], i) => `<tr><td>${i + 1}</td><td style="text-align:left"><a class="tl" href="${selLink(n)}">${selFlag(n)} ${selNom(n)}</a></td><td>${confDe(n)}</td><td><b>${e}</b></td><td class="opc">${D.P.filter(p => p.l === n || p.v === n).length}</td></tr>`).join('')}</tbody></table></div>
  ${rank.length > 20 ? `<button class="btn" data-smas="1">${S.ui.smas ? 'Ver menos' : 'Ver las ' + rank.length}</button>` : ''}
  <p class="nota">Elo propio con el método público de World Football Elo: K = 60 en Mundiales, 50 en torneos continentales, 40 en eliminatorias y Nations League, 30 en otros torneos y 20 en amistosos; se ajusta por diferencia de goles y suma 100 puntos al local salvo en campo neutral. No es el ranking oficial de la FIFA, que todavía no tenemos de una fuente autorizada.</p>
  <h2>Últimos partidos internacionales</h2><div class="chips wrap" role="group">${FTIPO.map(([k, t]) => `<button class="chip" data-stipo="${k}" aria-pressed="${ft === k}">${t}</button>`).join('')}</div><div class="slist">${ult.map(p => filaSel(p)).join('') || '<div class="vacio">Sin partidos.</div>'}</div>`;
};
V.confederacion = c => {
  if (!S.SEL) return cargandoSel(); const D = S.SEL; if (!D.confs[c]) return '<div class="vacio">Confederación no encontrada.</div>';
  const mem = Object.entries(D.equipos).filter(([, e]) => e.conf === c), fifa = mem.filter(([, e]) => e.mf).sort((a, b) => (D.elo[a[0]]?.[1] || 999) - (D.elo[b[0]]?.[1] || 999)), otros = mem.filter(([, e]) => !e.mf);
  const tor = D.T.filter(t => t.cf === c), ps = D.P.filter(p => p.t.cf === c).slice(-15).reverse();
  return selectorAmbito('selecciones') + `<nav class="migas"><a href="#selecciones">Selecciones</a><span>›</span><span>${c}</span></nav><h1>${c}</h1><p class="sub">${esc(D.confs[c].reg)} · ${esc(D.confs[c].comp)}. ${fifa.length} asociaciones afiliadas a la FIFA${otros.length ? ` y ${otros.length} miembro${otros.length > 1 ? 's' : ''} de la confederación sin afiliación FIFA` : ''}. La pertenencia institucional no siempre coincide con la geografía (por ejemplo, Australia está en la AFC).</p>
  <h2>Asociaciones afiliadas a la FIFA</h2><div class="sgrid">${fifa.map(([n, e]) => `<a class="sit" href="${selLink(n)}">${selFlag(n)}<span>${selNom(n)}<small>${esc(e.fifa || '')}${D.elo[n] ? ' · Elo ' + D.elo[n][0] : ' · sin partidos recientes'}</small></span></a>`).join('')}</div>
  ${otros.length ? `<h2>Miembros sin afiliación FIFA</h2><div class="sgrid">${otros.map(([n]) => `<a class="sit" href="${selLink(n)}">${selFlag(n)}<span>${selNom(n)}<small>no compiten en eliminatorias mundialistas</small></span></a>`).join('')}</div>` : ''}
  <h2>Competiciones de la confederación en la base</h2><div class="scroll"><table class="t"><thead><tr><th style="text-align:left">Competición</th><th>Tipo</th><th>Partidos desde 2010</th><th>Último</th></tr></thead><tbody>${tor.map(t => { const L = D.P.filter(p => p.t === t); return `<tr><td style="text-align:left">${tNom(t)}</td><td>${tChip(t)}</td><td>${L.length}</td><td>${L.length ? fecha(L[L.length - 1].f) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
  <h2>Últimos partidos</h2><div class="slist">${ps.map(p => filaSel(p)).join('') || '<div class="vacio">Sin partidos.</div>'}</div>`;
};
function eloChart(H) {
  if (!H || H.length < 2) return '<div class="vacio">Sin historia suficiente.</div>';
  const W = 520, Hh = 170, L = 40, R = 20, T = 10, B = 22, ys = H.map(x => x[1]), mn = Math.floor(Math.min(...ys) / 50) * 50 - 50, mx = Math.ceil(Math.max(...ys) / 50) * 50 + 50;
  const X = i => L + i / (H.length - 1) * (W - L - R), Y = v => T + (1 - (v - mn) / (mx - mn)) * (Hh - T - B);
  return `<div class="chart"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Evolución del Elo">${[mn, (mn + mx) / 2, mx].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1b2741"/><text x="${L - 4}" y="${Y(v) + 3}" text-anchor="end" font-size="10" fill="#8c9ab6" font-family="Inter">${Math.round(v)}</text>`).join('')}
   <polyline fill="none" stroke="#00E5FF" stroke-width="2.2" points="${H.map((x, i) => X(i).toFixed(1) + ',' + Y(x[1]).toFixed(1)).join(' ')}"/>${H.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x[1]).toFixed(1)}" r="2.6" fill="#00E5FF"><title>${x[0]}: ${x[1]}</title></circle>${i % 2 === 0 || i === H.length - 1 ? `<text x="${X(i).toFixed(1)}" y="${Hh - 6}" text-anchor="middle" font-size="10" fill="#8c9ab6" font-family="Inter">${x[0]}</text>` : ''}`).join('')}</svg></div>`;
}
const SN = [['3', 'Últimos 3'], ['5', '5'], ['10', '10'], ['15', '15'], ['20', '20'], ['30', '30'], ['365d', '365 días'], ['2a', '2 años'], ['4a', '4 años'], ['ciclo', 'Ciclo mundialista actual'], ['ciclo22', 'Ciclo 2022-2026'], ['todo', 'Desde 2010']];
/* Goleadores, goles por tramo y tandas de penales por selección (martj42, CC0). Archivo aparte, carga diferida. */
function cargarGol() { if (S.GOL || S.golCargando) return; S.golCargando = true; fetch('data/goleadores_sel.json').then(r => r.json()).then(d => { S.GOL = d; rerender(); }).catch(() => { S.golError = true; rerender(); }); }
function golesSel(n, parte = 'todo') {
  if (!S.GOL) { cargarGol(); return `<section class="pan gsel"><h2>${parte === 'tramo' ? 'Goles por tramo del partido' : parte === 'tandas' ? 'Tandas de penales' : 'Goleadores y penales'}</h2><p class="nota">${S.golError ? 'No se pudieron cargar los goleadores.' : 'Cargando goleadores…'}</p></section>`; }
  const D = S.GOL, g = D.equipos[n]; if (!g) return '';
  const pct = (a, b) => b ? nf(100 * a / b, 0) + ' %' : '—';
  const riv = x => selE(x) ? `<a href="${selLink(x)}">${selNom(x)}</a>` : esc(x);
  const cob = g.gt != null ? `<p class="nota">Cobertura: <b>${g.gr} de ${g.gt} goles</b> desde 2010 tienen goleador registrado (${pct(g.gr, g.gt)}). La base registra casi todas las eliminatorias mundialistas y los grandes torneos, pero <b>no los amistosos</b>: los totales de cada jugador son parciales. Goleadores hasta el ${fecha(D.goleadores_hasta)}. No depende de los filtros de arriba.</p>` : '';
  const tabla = (cap, cab, filas) => filas.length ? `<div class="scroll"><table class="t"><caption class="sub" style="text-align:left;caption-side:top;padding:0 0 6px">${cap}</caption><thead><tr>${cab.map((c, i) => `<th${i ? '' : ' style="text-align:left"'}>${c}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>` : '<p class="nota">Sin goles registrados.</p>';
  const rec = g.r ? tabla('Desde 2010, partidos con registro', ['Jugador', 'Goles', 'De penal'], g.r.map(([j, c, p]) => `<tr><td style="text-align:left">${esc(j)}</td><td>${c}</td><td>${p}</td></tr>`)) : '';
  const his = g.h ? tabla('Historia completa, partidos con registro', ['Jugador', 'Goles', 'Período'], g.h.map(([j, c, a, b]) => `<tr><td style="text-align:left">${esc(j)}</td><td>${c}</td><td>${a === b ? a : a + '–' + b}</td></tr>`)) : '';
  let tr = '';
  if (g.mf) {
    const mx = Math.max(1, ...g.mf, ...g.mc), sf = g.mf.reduce((a, b) => a + b, 0), sc = g.mc.reduce((a, b) => a + b, 0);
    const p1f = g.mf[0] + g.mf[1] + g.mf[2], p2f = g.mf[3] + g.mf[4] + g.mf[5], p1c = g.mc[0] + g.mc[1] + g.mc[2], p2c = g.mc[3] + g.mc[4] + g.mc[5];
    tr = `<section class="pan"><h3>Goles por tramo del partido</h3><p class="sub">A favor <i class="gsw gf"></i> · En contra <i class="gsw gc"></i></p>
    <div class="gtr" role="table" aria-label="Goles a favor y en contra por tramo de minutos">${D.tramos.map((t, i) => `<div class="gtf" role="row"><span role="rowheader">${t === 'Prórroga' ? t : t + "'"}</span><div class="gbb" role="cell"><i class="gf" style="width:${78 * g.mf[i] / mx}%"></i><b>${g.mf[i]}</b></div><div class="gbb" role="cell"><i class="gc" style="width:${78 * g.mc[i] / mx}%"></i><b>${g.mc[i]}</b></div></div>`).join('')}</div>
    <p class="nota">Primer tiempo: ${p1f} a favor y ${p1c} en contra. Segundo tiempo: ${p2f} a favor y ${p2c} en contra. ${sf} goles a favor y ${sc} en contra con minuto registrado; el descuento se cuenta en el minuto 45 o 90.${g.pe ? ` ${g.pe} goles de penal (${pct(g.pe, g.gr)} de los registrados).` : ''}${g.ec ? ` ${g.ec} en contra del rival.` : ''}</p></section>`;
  }
  let ta = '';
  if (g.ta) {
    const [w, l] = g.ta;
    ta = `<section class="pan"><h3>Tandas de penales</h3><p><b>${w + l}</b> tanda${w + l === 1 ? '' : 's'} en la historia: ganó <b>${w}</b> y perdió <b>${l}</b> (${pct(w, w + l)} ganadas).</p>
    <div class="scroll"><table class="t"><thead><tr><th style="text-align:left">Fecha y torneo</th><th style="text-align:left">Rival</th><th>Resultado</th></tr></thead><tbody>${g.tl.map(([f, r, gano, t]) => `<tr><td style="text-align:left">${fecha(f)}<br><small class="sub">${esc(TES[t] || t || '—')}</small></td><td style="text-align:left">${riv(r)}</td><td><span class="tag ${gano ? 'real' : ''}">${gano ? 'Ganó' : 'Perdió'}</span></td></tr>`).join('')}</tbody></table></div>
    <p class="nota">Últimas ${g.tl.length}. Tandas registradas hasta el ${fecha(D.tandas_hasta)}.</p></section>`;
  }
  const fte = '<p class="nota">Fuente: martj42/international_results (CC0 1.0), archivos goalscorers.csv y shootouts.csv.</p>';
  if (parte === 'jug') return `<section class="gsel"><h2>Goleadores</h2>${cob}<div class="sg2"><section class="pan"><h3>Goleadores recientes</h3>${rec}</section><section class="pan"><h3>Goleadores históricos</h3>${his}</section></div>${fte}</section>`;
  if (parte === 'tramo') return tr ? `<div class="gsel">${tr}${fte}</div>` : '';
  if (parte === 'tandas') return ta ? `<div class="gsel">${ta}</div>` : '';
  return `<section class="gsel"><h2>Goleadores y penales</h2>${cob}<div class="sg2"><section class="pan"><h3>Goleadores recientes</h3>${rec}</section><section class="pan"><h3>Goleadores históricos</h3>${his}</section></div>
  <div class="sg2">${tr}${ta}</div><p class="nota">Fuente: martj42/international_results (CC0 1.0), archivos goalscorers.csv y shootouts.csv.</p></section>`;
}
/* Comparador lado a lado entre dos selecciones: misma ventana (últimos 4 años, todos los partidos) para las dos. */
function selStats(x) {
  const D = S.SEL, desde = new Date(new Date(D.ultimo) - 1461 * 864e5).toISOString().slice(0, 10);
  const L = D.P.filter(p => (p.l === x || p.v === x) && p.f >= desde), m = L.length, my = p => p.l === x ? [p.gl, p.gv] : [p.gv, p.gl], yo = p => p.l === x ? 1 : 2;
  const G = L.filter(p => my(p)[0] > my(p)[1]).length, E = L.filter(p => my(p)[0] === my(p)[1]).length;
  const comp = L.filter(p => p.t.tipo !== 'amistoso'), gc = comp.filter(p => my(p)[0] > my(p)[1]).length;
  const mp = L.filter(p => p.pr === yo(p)), fuertes = L.filter(p => { const r = p.l === x ? p.v : p.l; return D.elo[r] && D.elo[r][1] <= 30; });
  const gol = S.GOL?.equipos[x], el = D.elo[x];
  return {desde, m, G, E, P: m - G - E, gf: L.reduce((a, p) => a + my(p)[0], 0), gcn: L.reduce((a, p) => a + my(p)[1], 0), vi: L.filter(p => my(p)[1] === 0).length,
    comp: comp.length, gcomp: gc, mp: mp.length, mpg: mp.filter(p => my(p)[0] > my(p)[1]).length,
    fu: fuertes.length, fug: fuertes.filter(p => my(p)[0] > my(p)[1]).length, fue: fuertes.filter(p => my(p)[0] === my(p)[1]).length,
    elo: el?.[0], rk: el?.[1], ta: gol?.ta, top: gol?.r?.[0]};
}
function compararSel(n, riv) {
  const A = selStats(n), B = selStats(riv), pc = (k, t) => t ? nf(100 * k / t, 0) + ' %' : '—', pr = (k, t) => t ? nf(k / t, 2) : '—';
  /* cada fila: etiqueta, texto A, texto B, valor numérico A, valor B, mayor es mejor (1), menor (-1) o sin comparar (0) */
  const F = [
    ['Elo (cálculo propio)', A.elo ?? '—', B.elo ?? '—', A.elo, B.elo, 1],
    ['Puesto mundial por Elo', A.rk ? '#' + A.rk : '—', B.rk ? '#' + B.rk : '—', A.rk, B.rk, -1],
    ['Partidos jugados', A.m, B.m, A.m, B.m, 0],
    ['Ganados · empatados · perdidos', `${A.G} · ${A.E} · ${A.P}`, `${B.G} · ${B.E} · ${B.P}`, 0, 0, 0],
    ['% de victorias', pc(A.G, A.m), pc(B.G, B.m), A.m && A.G / A.m, B.m && B.G / B.m, 1],
    ['% de victorias sin amistosos', pc(A.gcomp, A.comp) + ` (${A.comp})`, pc(B.gcomp, B.comp) + ` (${B.comp})`, A.comp && A.gcomp / A.comp, B.comp && B.gcomp / B.comp, 1],
    ['Goles a favor por partido', pr(A.gf, A.m), pr(B.gf, B.m), A.m && A.gf / A.m, B.m && B.gf / B.m, 1],
    ['Goles en contra por partido', pr(A.gcn, A.m), pr(B.gcn, B.m), A.m && A.gcn / A.m, B.m && B.gcn / B.m, -1],
    ['Vallas invictas', pc(A.vi, A.m), pc(B.vi, B.m), A.m && A.vi / A.m, B.m && B.vi / B.m, 1],
    ['Gana cuando marca primero', pc(A.mpg, A.mp) + ` (${A.mp})`, pc(B.mpg, B.mp) + ` (${B.mp})`, A.mp && A.mpg / A.mp, B.mp && B.mpg / B.mp, 1],
    ['Contra el top 30 del Elo (G-E-P)', A.fu ? `${A.fug}-${A.fue}-${A.fu - A.fug - A.fue}` : '—', B.fu ? `${B.fug}-${B.fue}-${B.fu - B.fug - B.fue}` : '—', A.fu && (A.fug + A.fue / 2) / A.fu, B.fu && (B.fug + B.fue / 2) / B.fu, 1],
    ['Tandas de penales (historia)', A.ta ? `${A.ta[0]} ganadas de ${A.ta[0] + A.ta[1]}` : '—', B.ta ? `${B.ta[0]} ganadas de ${B.ta[0] + B.ta[1]}` : '—', A.ta && A.ta[0] / (A.ta[0] + A.ta[1]), B.ta && B.ta[0] / (B.ta[0] + B.ta[1]), 0],
    ['Máximo goleador desde 2010*', A.top ? esc(A.top[0]) + ' (' + A.top[1] + ')' : '—', B.top ? esc(B.top[0]) + ' (' + B.top[1] + ')' : '—', 0, 0, 0]];
  const mejor = (a, b, s) => !s || a == null || b == null || a === b || (typeof a !== 'number') || (typeof b !== 'number') ? [0, 0] : (s * (a - b) > 0 ? [1, 0] : [0, 1]);
  const filas = F.map(([t, ta, tb, a, b, s]) => { const [ma, mb] = mejor(a, b, s); return `<tr><th scope="row" style="text-align:left;font-weight:500">${t}</th><td class="${ma ? 'cmpw' : ''}">${ta}</td><td class="${mb ? 'cmpw' : ''}">${tb}</td></tr>`; }).join('');
  if (!S.GOL) cargarGol();
  return `<section class="pan cmpsel"><h3>Lado a lado</h3><p class="sub">Últimos 4 años (desde el ${fecha(A.desde)}), todos los partidos de cada una.</p>
  <div class="scroll"><table class="t"><thead><tr><th style="text-align:left">Indicador</th><th>${selFlag(n)} ${selNom(n)}</th><th>${selFlag(riv)} ${selNom(riv)}</th></tr></thead><tbody>${filas}</tbody></table></div>
  <p class="nota">Resaltado = mejor valor de la fila. Las dos selecciones juegan contra rivales distintos: un porcentaje alto contra rivales débiles no vale lo mismo que contra rivales fuertes; por eso se muestra el balance contra el top 30 del Elo. *Goleadores solo de partidos con registro (sin amistosos). Comparación descriptiva, no pronóstico.</p></section>`;
}
V.seleccion = arg => {
  if (!S.SEL) return cargandoSel(); const D = S.SEL, n = decodeURIComponent(arg || ''), e = selE(n); const capa = ['hist', 'part', 'jug'].includes(S.ui.scapa) ? S.ui.scapa : 'hist';
  const todos = D.P.filter(p => p.l === n || p.v === n); if (!todos.length && !e) return '<div class="vacio">Selección no encontrada.</div>';
  const u = S.ui, N = u.sn || '10', ft = u.stipo2 || '', cond = u.scond || '', rc = u.src || '';
  const hoy = D.ultimo, dd = d => new Date(new Date(hoy) - d * 864e5).toISOString().slice(0, 10);
  let L = todos.filter(p => pasaTipo(p.t, ft) && (!cond || (cond === 'neutral' ? p.neu : !p.neu && (cond === 'local' ? p.l === n : p.v === n))) && (!rc || confDe(p.l === n ? p.v : p.l) === rc));
  if (N === '365d') L = L.filter(p => p.f >= dd(365)); else if (N === '2a') L = L.filter(p => p.f >= dd(730)); else if (N === '4a') L = L.filter(p => p.f >= dd(1461)); else if (N === 'ciclo') L = L.filter(p => p.f >= '2026-07-20'); else if (N === 'ciclo22') L = L.filter(p => p.f >= '2022-12-19' && p.f <= '2026-07-19'); else if (N !== 'todo') L = L.slice(-+N);
  const m = L.length, my = p => p.l === n ? [p.gl, p.gv] : [p.gv, p.gl], G = L.filter(p => my(p)[0] > my(p)[1]).length, E = L.filter(p => my(p)[0] === my(p)[1]).length, gf = L.reduce((a, p) => a + my(p)[0], 0), gc = L.reduce((a, p) => a + my(p)[1], 0);
  const pc = k => m ? nf(100 * k / m, 0) + '%' : '—', yo = p => p.l === n ? 1 : 2;
  const mp = L.filter(p => p.pr === yo(p)), rp = L.filter(p => p.pr && p.pr !== yo(p)), conGol = L.filter(p => p.pr);
  const kp = (t, v, s) => `<div class="ak"><span>${t}</span><b>${v}</b><small>${s}</small></div>`;
  const vsC = CONFS.map(c => { const X = L.filter(p => confDe(p.l === n ? p.v : p.l) === c); if (!X.length) return ''; const g = X.filter(p => my(p)[0] > my(p)[1]).length, em = X.filter(p => my(p)[0] === my(p)[1]).length; return `<tr><td style="text-align:left">${c}</td><td>${X.length}</td><td>${g}</td><td>${em}</td><td>${X.length - g - em}</td><td>${nf(100 * g / X.length, 0)}%</td></tr>`; }).join('');
  const el = D.elo[n], rkC = el ? Object.entries(D.elo).filter(([x]) => confDe(x) === e?.conf && selE(x)?.mf).sort((a, b) => a[1][1] - b[1][1]).findIndex(([x]) => x === n) + 1 : 0;
  const riv = u.sriv && u.sriv !== n ? u.sriv : '', h2h = riv ? todos.filter(p => p.l === riv || p.v === riv) : [];
  const ND = t => `<li><span>${t}</span><b class="nd">Datos no disponibles</b></li>`;
  const cont = D.continentales[n] || {}, mund = D.mundiales[n] || [];
  const opts = (k, arr, cur, lb) => `<label>${lb}<select data-sus="${k}">${arr.map(([v, t]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  return selectorAmbito('selecciones') + `<nav class="migas"><a href="#selecciones">Selecciones</a><span>›</span>${e ? `<a href="#confederacion-${e.conf}">${e.conf}</a><span>›</span>` : ''}<span>${selNom(n)}</span></nav>
  <section class="sfh">${selFlag(n, 'xxl')}<div><h1>${selNom(n)}</h1><p class="sub">${esc(n)}${e?.fifa ? ' · código FIFA ' + esc(e.fifa) : ''} · ${e ? esc(e.conf) + (e.mf ? ' · asociación afiliada a la FIFA' : ' · miembro de la confederación sin afiliación FIFA') : 'fuera del catálogo de confederaciones'}</p>
   <div class="fila-btn">${el ? `<span class="tag real">Elo ${el[0]} · #${el[1]} del mundo${rkC ? ' · #' + rkC + ' en ' + e.conf : ''}</span>` : '<span class="tag">sin partidos desde 2022</span>'}<span class="tag">Selección mayor masculina</span></div></div></section>
  <div class="scapas" role="tablist" aria-label="Capas del análisis">${[['hist', 'Histórica', 'datos reales'], ['part', 'Partido', 'parcial'], ['jug', 'Jugadores', 'parcial']].map(([k, t, s]) => `<button role="tab" data-scapa="${k}" aria-selected="${capa === k}">${t}<small>${s}</small></button>`).join('')}</div>
  ${capa === 'hist' ? `<h2>Rendimiento</h2><div class="sfil">${opts('sn', SN.map(([v, t]) => [v, /^\d+$/.test(v) ? 'Últimos ' + v + ' partidos' : t]), N, 'Muestra')}${opts('stipo2', FTIPO, ft, 'Tipo de partido')}${opts('scond', [['', 'Todas'], ['local', 'Local'], ['visitante', 'Visitante'], ['neutral', 'Campo neutral']], cond, 'Condición')}${opts('src', [['', 'Cualquier confederación'], ...CONFS.map(c => [c, c])], rc, 'Confederación del rival')}</div>
  <p class="nota">Muestra: <b>${m} partido${m === 1 ? '' : 's'}</b>${m ? `, del ${fecha(L[0].f)} al ${fecha(L[m - 1].f)}` : ''}. Las selecciones juegan pocos partidos por año: con muestras chicas, los porcentajes cambian mucho.${m && m < 10 ? ' <b>Análisis no concluyente</b> con menos de 10 partidos.' : ''}</p>
  <div class="akg">${kp('Ganados · empatados · perdidos', m ? `${G} · ${E} · ${m - G - E}` : '—', m ? pc(G) + ' de victorias' : 'sin partidos')}${kp('Goles a favor · en contra', m ? `${gf} · ${gc}` : '—', m ? nf(gf / m, 2) + ' · ' + nf(gc / m, 2) + ' por partido' : '')}${kp('Vallas invictas', pc(L.filter(p => my(p)[1] === 0).length), 'partidos sin recibir goles')}${kp('Ambos marcan · más de 2,5', pc(L.filter(p => p.gl > 0 && p.gv > 0).length) + ' · ' + pc(L.filter(p => p.gl + p.gv > 2).length), 'del total')}
   ${kp('Cuando marca primero', mp.length ? nf(100 * mp.filter(p => my(p)[0] > my(p)[1]).length / mp.length, 0) + '% gana' : '—', mp.length + (mp.length === 1 ? ' partido' : ' partidos') + ' con datos de goleadores')}${kp('Cuando recibe el primer gol', rp.length ? nf(100 * rp.filter(p => my(p)[0] >= my(p)[1]).length / rp.length, 0) + '% no pierde' : '—', rp.length + (rp.length === 1 ? ' partido' : ' partidos') + ' · remontadas: ' + rp.filter(p => my(p)[0] > my(p)[1]).length)}${kp('Definiciones por penales', L.filter(p => p.pen).length ? L.filter(p => p.pen === yo(p)).length + ' de ' + L.filter(p => p.pen).length + ' ganadas' : '—', 'el marcador incluye la prórroga')}${kp('Datos de goleadores', pc(conGol.length), 'partidos con minuto del primer gol')}</div>` : ''}
  ${capa === 'part' ? `<h2>Capa de partido</h2><p class="sub">Lo que pasa dentro de cada partido. Hoy solo hay goles con minuto (base abierta); el resto necesita un proveedor de estadísticas de partido.</p>${golesSel(n, 'tramo')}<details class="om" open><summary>${ic('info', 16)} Indicadores sin datos todavía</summary><ul class="nd-l">${['Goles esperados (xG)', 'Córners', 'Tarjetas', 'Remates y remates al arco', 'Posesión', 'Rendimiento por tiempo (1.º y 2.º)', 'Resultado a los 90 minutos separado de la prórroga'].map(ND).join('')}</ul><p class="nota">Necesitan un proveedor con estadísticas de partido (por ejemplo API-Football). No se completan con estimaciones.</p></details>` : ''}
  ${capa === 'hist' ? `<div class="sg2"><section class="pan"><h2>Evolución del Elo</h2>${eloChart(D.eloHist[n])}<p class="nota">Valor a fin de cada año (cálculo propio desde 1872).</p></section>
  <section class="pan"><h2>Contra cada confederación</h2>${vsC ? `<div class="scroll"><table class="t"><thead><tr><th style="text-align:left">Rival</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>% G</th></tr></thead><tbody>${vsC}</tbody></table></div>` : '<div class="vacio">Sin partidos con estos filtros.</div>'}</section></div>
  ${golesSel(n, 'tandas')}
  <h2>Partidos</h2><div class="slist">${[...L].reverse().slice(0, 30).map(p => filaSel(p)).join('') || '<div class="vacio">Sin partidos con estos filtros.</div>'}</div>
  <h2>Comparar con otra selección</h2><label class="sub" style="display:block;max-width:420px">Rival<select data-sriv="1"><option value="">Elegí una selección</option>${Object.keys(D.elo).sort((a, b) => selNom(a).localeCompare(selNom(b), 'es')).map(x => `<option value="${esc(x)}" ${x === riv ? 'selected' : ''}>${selNom(x)}</option>`).join('')}</select></label>
  ${riv ? (() => { const a = D.elo[n]?.[0], b = D.elo[riv]?.[0]; const pn = a && b ? probElo(a, b, true) : null, pl = a && b ? probElo(a, b, false) : null, g = h2h.filter(p => my(p)[0] > my(p)[1]).length, em = h2h.filter(p => my(p)[0] === my(p)[1]).length;
    return compararSel(n, riv) + `<div class="sg2"><section class="pan"><h3>Historial directo desde 2010</h3><p>${h2h.length ? `${selNom(n)} ganó ${g}, empataron ${em} y ${selNom(riv)} ganó ${h2h.length - g - em}.` : 'No se enfrentaron desde 2010.'}</p><div class="slist">${[...h2h].reverse().slice(0, 6).map(p => filaSel(p)).join('')}</div></section>
     <section class="pan"><h3>Probabilidad estimada (modelo Elo)</h3>${pn ? `<p class="sub">Campo neutral</p><div class="hbar big"><i style="width:${100 * pn[0]}%"></i><i class="x" style="width:${100 * pn[1]}%"></i><i class="v" style="width:${100 * pn[2]}%"></i></div><p>${selNom(n)} <b>${nf(100 * pn[0], 0)}%</b> · empate <b>${nf(100 * pn[1], 0)}%</b> · ${selNom(riv)} <b>${nf(100 * pn[2], 0)}%</b></p>
      <p class="sub">${selNom(n)} de local</p><p>${nf(100 * pl[0], 0)}% · ${nf(100 * pl[1], 0)}% · ${nf(100 * pl[2], 0)}%</p><p class="nota">Probabilidad estimada por el modelo, no frecuencia histórica ni cuota. Validado con ${D.modelo.n_eval.toLocaleString(LOC())} partidos desde 2018: Brier ${nf(D.modelo.brier, 3)} contra ${nf(D.modelo.brier_azar, 3)} del azar. Por tipo: ${Object.entries(D.modelo.por_tipo).map(([k, v]) => TIPOS[k][0].toLowerCase() + ' ' + nf(v, 3)).join(', ')}. No considera planteles ni lesiones.</p>` : '<div class="vacio">Análisis no concluyente: falta Elo de alguna de las dos.</div>'}</section></div>`; })() : ''}
  <div class="sg2"><section class="pan"><h2>Copas del Mundo</h2>${mund.length ? `<p><b>${mund.length}</b> participaciones: ${mund.join(', ')}.</p>` : '<p>Sin participaciones registradas.</p>'}</section>
  <section class="pan"><h2>Torneos continentales</h2>${Object.keys(cont).length ? Object.entries(cont).map(([t, y]) => `<p><b>${esc(TES[t] || t)}</b>: ${y.length} ediciones (${y.length > 6 ? '…, ' : ''}${y.slice(-6).join(', ')}).</p>`).join('') : '<p>Sin participaciones registradas.</p>'}</section></div>` : ''}
  ${capa === 'jug' ? `<h2>Capa de jugadores</h2><p class="sub">Goleadores con datos reales de la base abierta; plantel, minutos y lesiones necesitan un proveedor.</p>${golesSel(n, 'jug')}<section class="pan"><h2>Ficha institucional y plantel</h2><ul class="nd-l">${['Ranking FIFA y su evolución', 'Escudo de la federación', 'Entrenador', 'Convocatoria y plantel actual', 'Lesiones y suspensiones', 'Títulos obtenidos', 'Estadísticas individuales'].map(ND).join('')}</ul><p class="nota">Estos datos necesitan una fuente autorizada (FIFA para el ranking, un proveedor para planteles). Ya están previstos en la estructura y se completan sin cambiar la pantalla.</p></section>` : ''}`;
};
const CATI = [
  ['Copa Mundial de la FIFA', 'FIFA World Cup', 'mundial', 'FIFA', 'Mayor'], ['Eliminatorias mundialistas (las 6 confederaciones)', 'FIFA World Cup qualification', 'eliminatoria', 'FIFA', 'Mayor'], ['Repechaje intercontinental', 'FIFA World Cup qualification', 'eliminatoria', 'FIFA', 'Mayor'],
  ['Copa América', 'Copa América', 'continental', 'CONMEBOL', 'Mayor'], ['Eurocopa', 'UEFA Euro', 'continental', 'UEFA', 'Mayor'], ['Eliminatorias de la Eurocopa', 'UEFA Euro qualification', 'eliminatoria continental', 'UEFA', 'Mayor'], ['UEFA Nations League', 'UEFA Nations League', 'nations league', 'UEFA', 'Mayor'],
  ['CONCACAF Nations League', 'CONCACAF Nations League', 'nations league', 'CONCACAF', 'Mayor'], ['Copa Oro', 'Gold Cup', 'continental', 'CONCACAF', 'Mayor'], ['Copa Africana de Naciones', 'African Cup of Nations', 'continental', 'CAF', 'Mayor'], ['Eliminatorias de la Copa Africana', 'African Cup of Nations qualification', 'eliminatoria continental', 'CAF', 'Mayor'],
  ['Copa Asiática', 'AFC Asian Cup', 'continental', 'AFC', 'Mayor'], ['Copa de Naciones de la OFC', 'Oceania Nations Cup', 'continental', 'OFC', 'Mayor'], ['Finalissima', 'CONMEBOL–UEFA Cup of Champions', 'intercontinental', 'FIFA', 'Mayor'], ['Copa Confederaciones (histórica, hasta 2017)', 'Confederations Cup', 'intercontinental', 'FIFA', 'Mayor'],
  ['Amistosos internacionales', 'Friendly', 'amistoso', '', 'Mayor'], ['Torneos regionales (COSAFA, Copa del Golfo, AFF, SAFF…)', '*otro', 'otro torneo', '', 'Mayor'],
  ['Mundial femenino', '', 'mundial', 'FIFA', 'Femenino'], ['Amistosos internacionales femeninos', '', 'amistoso', '', 'Femenino'], ['Mundial Sub-20', '', 'mundial', 'FIFA', 'Juvenil'], ['Mundial Sub-17', '', 'mundial', 'FIFA', 'Juvenil'], ['Mundiales juveniles femeninos', '', 'mundial', 'FIFA', 'Juvenil femenino'], ['Juegos Olímpicos', '', 'mundial', 'FIFA', 'Sub-23'], ['Amistosos juveniles', '', 'amistoso', '', 'Juvenil']];
const CATC = [['UEFA Champions League', 'CL'], ['UEFA Europa League', ''], ['UEFA Conference League', ''], ['Copa Libertadores', ''], ['Copa Sudamericana', ''], ['Recopa Sudamericana', ''], ['Mundial de Clubes FIFA', ''], ['Copa Intercontinental FIFA', ''], ['CONCACAF Champions Cup', ''], ['AFC Champions League Elite', ''], ['AFC Champions League Two', ''], ['CAF Champions League', ''], ['CAF Confederation Cup', ''], ['OFC Champions League', '']];
V.internacionales = () => {
  const D = S.SEL; if (!D) return selectorAmbito('internacionales') + '<h1>Competiciones internacionales</h1>' + cargandoSel();
  const cnt = k => k === '*otro' ? D.P.filter(p => p.t.tipo === 'otro torneo').length : D.P.filter(p => p.t.n === k).length;
  return selectorAmbito('internacionales') + `<h1>Competiciones internacionales</h1><p class="sub">Catálogo ampliable. <span class="est on">Con datos</span> = resultados reales integrados. <span class="est off">Pendiente de proveedor</span> = prevista en la estructura, sin datos todavía.</p>
  <h2>Selecciones nacionales</h2><div class="scroll"><table class="t"><thead><tr><th style="text-align:left">Competición</th><th>Tipo</th><th>Conf.</th><th>Categoría</th><th>Partidos desde 2010</th><th>Estado</th></tr></thead><tbody>${CATI.map(([n, k, tp, cf, cat]) => { const c = k ? cnt(k) : 0; return `<tr><td style="text-align:left">${esc(n)}</td><td><span class="tchip" style="--tc:${TIPOS[tp][1]}">${TIPOS[tp][0]}</span></td><td>${cf || '—'}</td><td>${cat}</td><td>${c || '—'}</td><td><span class="est ${c ? 'on' : 'off'}">${c ? 'Con datos' : 'Pendiente de proveedor'}</span></td></tr>`; }).join('')}</tbody></table></div>
  <p class="nota">Los resultados de selecciones mayores masculinas vienen de una base abierta (CC0). Femenino, juveniles, olímpicos, alineaciones y estadísticas de partido necesitan un proveedor. En total hay ${D.T.length} torneos distintos en la base desde 2010.</p>
  <h2>Clubes</h2><div class="scroll"><table class="t"><thead><tr><th style="text-align:left">Competición</th><th>Estado</th><th></th></tr></thead><tbody>${CATC.map(([n, c]) => `<tr><td style="text-align:left">${esc(n)}</td><td><span class="est ${c ? 'on' : 'off'}">${c ? 'Con datos (football-data.org)' : 'Pendiente de proveedor'}</span></td><td>${c ? `<a href="#competicion-${c}">Ver</a>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
};
function matrizCobertura() {
  const SI = '<span class="mx on" title="Integrado" aria-label="integrado"></span>', PR = '<span class="mx mid" title="Lo ofrece un proveedor, sin contratar ni verificar" aria-label="en proveedor"></span>', NO = '<span class="mx off" title="Sin datos" aria-label="sin datos"></span>';
  const COLS = ['Calendario', 'Resultados', 'Descanso', 'Est. básicas', 'Avanzadas', 'Córners', 'Tarjetas', 'Remates', 'xG', 'Alineaciones', 'Jugadores', 'Lesiones', 'Noticias', 'Cuotas', 'En vivo'];
  const club = [SI, SI, SI, SI, PR, PR, PR, PR, PR, PR, PR, PR, NO, PR, PR], sel = [NO, SI, NO, SI, PR, PR, PR, PR, PR, PR, PR, PR, NO, PR, PR], pend = COLS.map(() => PR);
  const filas = [...S.C.map(c => [c.n, pais(c.pais), c.tipo === 'liga' ? 'Liga de clubes' : 'Internacional de clubes', 'football-data.org (gratis)', 'Diaria', 'USD 0', 'Uso no comercial: revisar', club]),
    ['Selecciones mayores (Mundial, eliminatorias, continentales, Nations League, amistosos)', 'Mundial', 'Selecciones', 'martj42/international_results (CC0)', 'Manual', 'USD 0', 'CC0: uso libre', sel],
    ['Copa Libertadores, Sudamericana y otras de clubes', 'Mundial', 'Internacional de clubes', 'API-Football o Sportmonks (sin contratar)', '—', 'A cotizar', 'Sin verificar', pend],
    ['Femenino, juveniles y olímpicos', 'Mundial', 'Selecciones', 'API-Football o Sportmonks (sin contratar)', '—', 'A cotizar', 'Sin verificar', pend]];
  return `<section class="pan"><h2>Matriz de cobertura internacional</h2><p class="sub">${SI} integrado · ${PR} lo ofrece algún proveedor según su web, sin contratar ni verificar · ${NO} sin datos. Los derechos comerciales se revisan antes de contratar (ver DATA_PROVIDERS.md).</p>
   <div class="scroll"><table class="t mxt"><thead><tr><th style="text-align:left">Competición</th><th>País</th><th>Tipo</th><th>Proveedor</th>${COLS.map(c => `<th>${c}</th>`).join('')}<th>Actualización</th><th>Coste</th><th>Derechos</th></tr></thead><tbody>${filas.map(([n, p, t, pr, fr, co, de, v]) => `<tr><td style="text-align:left">${esc(n)}</td><td>${esc(p)}</td><td>${t}</td><td>${pr}</td>${v.map(x => `<td>${x}</td>`).join('')}<td>${fr}</td><td>${co}</td><td>${de}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function indicadoresCobertura() {
  const F = S.P.filter(fin), dsc = F.filter(p => p.hl != null).length, D = S.SEL, k = (t, v, s, c = '') => `<div class="ak ${c}"><span>${t}</span><b>${v}</b><small>${s}</small></div>`;
  const tot = CATI.length + CATC.length, cub = (D ? CATI.filter(([, kk]) => kk && (kk === '*otro' || D.P.some(p => p.t.n === kk))).length : 0) + CATC.filter(([, c]) => c).length;
  return `<section class="pan"><h2>Indicadores de cobertura y calidad</h2><div class="akg">${k('Competiciones del catálogo con datos', D ? nf(100 * cub / tot, 0) + '%' : '…', cub + ' de ' + tot)}${k('Partidos de clubes con resultado al descanso', nf(100 * dsc / F.length, 2) + '%', dsc.toLocaleString(LOC()) + ' de ' + F.length.toLocaleString(LOC()))}${k('Partidos con alineaciones', '0%', 'sin proveedor', 'warn')}${k('Partidos con cuotas', '0%', 'sin proveedor', 'warn')}${k('Selecciones con dato de primer gol', D ? nf(100 * D.P.filter(p => p.pr).length / D.P.length, 0) + '%' : '…', 'goleadores con minuto')}${k('Noticias verificadas', '0%', 'Context Engine sin fuente')}${k('Última actualización clubes', esc(S.gen || '—'), 'football-data.org')}${k('Último partido de selecciones', D ? fecha(D.ultimo) : '…', 'base CC0, actualización manual')}</div>
   <p class="nota">Cobertura no es precisión: tener más datos no garantiza mejores pronósticos. La precisión se mide aparte con la calibración del modelo.</p></section>`;
}
/* Portada de AnalyticData: la marca y sus tres productos */
const PROTO_TACTICAL = 'https://claude.ai/artifact/8Niczcau9r5NFnv7yAYmxE';
const artNucleo = () => `<svg class="pnuc" viewBox="0 0 320 320" aria-hidden="true"><defs><radialGradient id="pg1"><stop offset="0" stop-color="#00E5FF" stop-opacity=".55"/><stop offset="1" stop-color="#00E5FF" stop-opacity="0"/></radialGradient></defs>
  <circle cx="160" cy="160" r="150" fill="url(#pg1)" opacity=".35"/>
  ${[120, 92, 64].map((r, i) => `<g><circle cx="160" cy="160" r="${r}" fill="none" stroke="#00E5FF" stroke-opacity="${.18 + i * .08}" stroke-dasharray="${4 + i * 3} ${8 + i * 2}"/><animateTransform attributeName="transform" type="rotate" from="${i % 2 ? 360 : 0} 160 160" to="${i % 2 ? 0 : 360} 160 160" dur="${24 - i * 6}s" repeatCount="indefinite"/>
   <circle cx="${160 + r}" cy="160" r="${5 - i}" fill="${['#00E5FF', '#0099FF', '#a78bfa'][i]}"/></g>`).join('')}
  ${Array.from({length: 10}, (_, i) => { const a = i / 10 * 2 * Math.PI, x = 160 + 42 * Math.cos(a), y = 160 + 42 * Math.sin(a); return `<line x1="160" y1="160" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#00E5FF" stroke-opacity=".35"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#00E5FF"><animate attributeName="opacity" values=".25;1;.25" dur="${2 + (i % 4) * .6}s" begin="${i * .3}s" repeatCount="indefinite"/></circle>`; }).join('')}
  <circle cx="160" cy="160" r="22" fill="#0B1220" stroke="#00E5FF" stroke-width="2"><animate attributeName="r" values="20;25;20" dur="3s" repeatCount="indefinite"/></circle>
  <text x="160" y="166" text-anchor="middle" font-family="Montserrat,Inter" font-weight="800" font-size="17" fill="#00E5FF">AD</text></svg>`;
const artAnalytics = () => `<svg viewBox="0 0 300 150" aria-hidden="true">${[[30, 40], [30, 110], [110, 25], [110, 75], [110, 125], [190, 50], [190, 100], [265, 75]].map(([x, y], i, A) => '').join('')}
  ${(() => { const L1 = [[30, 40], [30, 110]], L2 = [[110, 25], [110, 75], [110, 125]], L3 = [[190, 50], [190, 100]], O = [[265, 75]]; let s = '', k = 0;
    for (const [A, B] of [[L1, L2], [L2, L3], [L3, O]]) for (const a of A) for (const b of B) { const id = 'pa' + k++; s += `<path id="${id}" d="M${a[0]} ${a[1]} L${b[0]} ${b[1]}" stroke="#00E5FF" stroke-opacity=".22"/><circle r="2.4" fill="#00E5FF"><animateMotion dur="${1.6 + (k % 5) * .35}s" begin="${(k % 7) * .25}s" repeatCount="indefinite"><mpath href="#${id}"/></animateMotion></circle>`; }
    return s + [...L1, ...L2, ...L3, ...O].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="7" fill="#0B1220" stroke="${i === 7 ? '#22C55E' : '#00E5FF'}" stroke-width="2"/>`).join(''); })()}
  <g transform="translate(232 112)">${[0, 1, 2, 3].map(i => `<rect x="${i * 11}" y="0" width="8" height="30" rx="2" fill="#0099FF" opacity=".8"><animate attributeName="height" values="${[10, 22, 16, 28][i]};${[26, 12, 28, 14][i]};${[10, 22, 16, 28][i]}" dur="${2.2 + i * .3}s" repeatCount="indefinite"/><animate attributeName="y" values="${30 - [10, 22, 16, 28][i]};${30 - [26, 12, 28, 14][i]};${30 - [10, 22, 16, 28][i]}" dur="${2.2 + i * .3}s" repeatCount="indefinite"/></rect>`).join('')}</g></svg>`;
const artTactical = () => `<svg viewBox="0 0 300 150" aria-hidden="true"><rect x="8" y="8" width="284" height="134" rx="8" fill="#0d3b2a" stroke="#22C55E" stroke-opacity=".5"/><line x1="150" y1="8" x2="150" y2="142" stroke="#bbf7d0" stroke-opacity=".35"/><circle cx="150" cy="75" r="20" fill="none" stroke="#bbf7d0" stroke-opacity=".35"/><rect x="8" y="45" width="30" height="60" fill="none" stroke="#bbf7d0" stroke-opacity=".35"/><rect x="262" y="45" width="30" height="60" fill="none" stroke="#bbf7d0" stroke-opacity=".35"/>
  ${[[60, 40, 95, 55], [60, 110, 100, 95], [100, 75, 140, 70], [120, 35, 170, 30], [125, 115, 175, 120]].map(([a, b, c, d], i) => `<circle r="6" fill="#00E5FF" stroke="#fff" stroke-width="1.2"><animate attributeName="cx" values="${a};${c};${a}" dur="${5 + i * .4}s" repeatCount="indefinite"/><animate attributeName="cy" values="${b};${d};${b}" dur="${5 + i * .4}s" repeatCount="indefinite"/></circle>`).join('')}
  ${[[220, 50, 190, 60], [215, 100, 185, 92], [245, 75, 215, 75], [180, 30, 200, 40]].map(([a, b, c, d], i) => `<circle r="6" fill="#e8506a" stroke="#fff" stroke-width="1.2"><animate attributeName="cx" values="${a};${c};${a}" dur="${4.6 + i * .5}s" repeatCount="indefinite"/><animate attributeName="cy" values="${b};${d};${b}" dur="${4.6 + i * .5}s" repeatCount="indefinite"/></circle>`).join('')}
  <path d="M100 75 Q150 40 205 62" fill="none" stroke="#f5c518" stroke-width="2" stroke-dasharray="6 5"><animate attributeName="stroke-dashoffset" values="22;0" dur="1.2s" repeatCount="indefinite"/></path>
  <circle r="3.5" fill="#fff"><animateMotion dur="3s" repeatCount="indefinite" path="M100 75 Q150 40 205 62"/></circle></svg>`;
const artCreator = () => `<svg viewBox="0 0 300 150" aria-hidden="true"><rect x="10" y="10" width="180" height="104" rx="8" fill="#111827" stroke="#a78bfa" stroke-opacity=".6"/>
  <polyline fill="none" stroke="#00E5FF" stroke-width="2.4" points="22,92 50,80 78,86 106,60 134,66 162,38 178,44" stroke-dasharray="220" stroke-dashoffset="220"><animate attributeName="stroke-dashoffset" values="220;0;0;220" keyTimes="0;.45;.85;1" dur="5s" repeatCount="indefinite"/></polyline>
  <circle cx="100" cy="62" r="16" fill="#a78bfa" opacity=".18"><animate attributeName="r" values="14;20;14" dur="2.4s" repeatCount="indefinite"/></circle><path d="M95 54 L109 62 L95 70 Z" fill="#a78bfa"/>
  <rect x="10" y="124" width="180" height="6" rx="3" fill="#1E293B"/><rect x="10" y="124" width="0" height="6" rx="3" fill="#a78bfa"><animate attributeName="width" values="0;180" dur="5s" repeatCount="indefinite"/></rect>
  ${[0, 1, 2, 3].map(i => `<rect x="205" y="${16 + i * 22}" width="0" height="9" rx="4" fill="${i ? '#334155' : '#00E5FF'}"><animate attributeName="width" values="0;${[85, 70, 80, 55][i]};${[85, 70, 80, 55][i]};0" keyTimes="0;.3;.85;1" dur="5s" begin="${i * .35}s" repeatCount="indefinite"/></rect>`).join('')}
  ${[['YT', 0], ['TT', 1], ['IG', 2]].map(([t, i]) => `<g transform="translate(${208 + i * 30} 112)"><rect width="24" height="24" rx="6" fill="#1E293B" stroke="#a78bfa" stroke-opacity=".5"/><text x="12" y="16" text-anchor="middle" font-size="9" font-family="Inter" font-weight="700" fill="#c4b5fd">${t}</text><animateTransform attributeName="transform" type="translate" values="${208 + i * 30} 112;${208 + i * 30} 106;${208 + i * 30} 112" dur="2s" begin="${i * .4}s" repeatCount="indefinite"/></g>`).join('')}</svg>`;
const Lg = (es, en) => S.cfg.lang === 'en' ? en : es;
const PRODUCTOS = [
  ['analytics', 'AD Analytics', 'Estadística y probabilidades de fútbol', 'Partidos de clubes y selecciones con datos reales, modelos propios validados, simulador histórico a ciegas, desafíos y medición de tu rendimiento.', 'Disponible · prototipo', 'on', '#inicio', 'Explorar Analytic', artAnalytics],
  ['tactical', 'AD Tactical', 'Análisis táctico profesional', 'Pizarra táctica interactiva, mapas de calor y, más adelante, reconstrucciones en 3D de jugadas y movimientos de jugadores.', 'En desarrollo · prototipo de pizarra', 'mid', '#tactical', 'Explorar AD Tactical', artTactical],
  ['creator', 'AD Creator Studio', 'Producción audiovisual deportiva', 'Transformá información deportiva en contenido audiovisual profesional: informes, guiones, gráficos y videos para tus redes.', 'En desarrollo · prototipo de configurador', 'mid', '#creator', 'Explorar Creator Studio', artCreator]];
const artParticulas = () => `<svg class="ppart-bg" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Array.from({length: 46}, (_, i) => { const x = (i * 97) % 1000, y = (i * 53) % 420, r = 1 + (i % 3) * .7, d = 6 + (i % 7); return `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 5 ? '#00E5FF' : '#a78bfa'}" opacity=".5"><animate attributeName="cy" values="${y};${(y - 30 + 420) % 420};${y}" dur="${d}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".15;.7;.15" dur="${d / 2}s" repeatCount="indefinite"/></circle>`; }).join('')}
  ${Array.from({length: 8}, (_, i) => `<line x1="${i * 130}" y1="0" x2="${i * 130 + 200}" y2="420" stroke="#00E5FF" stroke-opacity=".05"/>`).join('')}</svg>`;
const artTimeline = () => `<svg viewBox="0 0 300 150" aria-hidden="true"><rect x="8" y="8" width="284" height="134" rx="10" fill="#0f1024" stroke="#a78bfa" stroke-opacity=".5"/>
  ${[['Video', 24, ['#7c3aed', '#6d28d9', '#8b5cf6']], ['Gráficos', 58, ['#0099FF', '#00E5FF']], ['Texto', 92, ['#a78bfa', '#c4b5fd', '#a78bfa']], ['Audio', 126, ['#334155']]].map(([t, y, cs]) => `<text x="16" y="${y + 4}" font-size="9" fill="#94a3b8" font-family="Inter">${t}</text>${cs.map((c, i) => `<rect x="${64 + i * (cs.length === 1 ? 0 : 74)}" y="${y - 9}" width="${cs.length === 1 ? 218 : 66}" height="18" rx="4" fill="${c}" opacity=".85"/>`).join('')}`).join('')}
  <path d="M64 134 ${Array.from({length: 22}, (_, i) => `L${64 + i * 10} ${126 + (i % 2 ? -5 : 5) * ((i % 5) / 4)}`).join(' ')}" stroke="#94a3b8" fill="none"/>
  <g><line x1="64" y1="12" x2="64" y2="140" stroke="#fff" stroke-width="2"/><path d="M58 12 h12 l-6 7z" fill="#fff"/><animateTransform attributeName="transform" type="translate" values="0 0;218 0;0 0" dur="8s" repeatCount="indefinite"/></g></svg>`;
const SEC = [
  ['analytics', 'AD Analytics', 'Plataforma internacional de estadísticas e inteligencia deportiva.', 'International sports statistics and intelligence platform.', artAnalytics, [['Estadísticas mundiales: clubes y selecciones', 1], ['Confederaciones y competiciones internacionales', 1], ['Comparativas y probabilidades con modelo validado', 1], ['Backtesting y ROI simulado (unidades virtuales)', 1], ['Logros y diplomas (modo práctica)', 1], ['Contexto competitivo y calendario', 1], ['Información de mercado', 0], ['Noticias recientes', 0], ['Comunidad y rankings', 0]]],
  ['tactical', 'AD Tactical', 'Plataforma profesional de análisis táctico futbolístico.', 'Professional football tactical analysis platform.', artTactical, [['Pizarra táctica y canchas 2D', 2], ['Sistemas de juego y flechas tácticas', 2], ['Movimientos de jugadores', 2], ['Reconstrucciones 3D', 0], ['Mapas de calor y posicionamiento', 0], ['Análisis y comparativas de jugadas', 0], ['Análisis de video (con herramientas y derechos)', 0]]],
  ['creator', 'AD Creator Studio', 'Plataforma de creación de contenido audiovisual deportivo.', 'Sports audiovisual content creation platform.', artTimeline, [['Configurador de piezas y gráficos', 2], ['Guiones con datos verificados', 0], ['Storyboards y línea de tiempo', 0], ['Animaciones 2D y reconstrucciones 3D', 0], ['Formatos para YouTube, Instagram y TikTok', 0], ['Exportación de contenido', 0], ['Herramientas de IA para edición', 0]]]];
const ESTF = [['Planificado', 'off', 'Planned'], ['Disponible', 'on', 'Available'], ['Prototipo', 'mid', 'Prototype']];
const MATRIZ = [['Estadísticas deportivas', 1, 1, 1], ['Probabilidades estadísticas', 1, 0, 0], ['Análisis contextual', 1, 1, 1], ['Rankings y ROI simulado', 1, 0, 0], ['Pizarra táctica', 0, 1, 1], ['Reconstrucciones 2D y 3D', 0, 1, 1], ['Mapas de calor', 1, 1, 1], ['Análisis de movimientos', 0, 1, 1], ['Producción de videos', 0, 0, 1], ['Storyboard audiovisual', 0, 0, 1], ['Inteligencia artificial', 1, 1, 1], ['Cuenta de usuario compartida', 1, 1, 1]];
const sesion = () => S.cfg.sesion || null;
V.portada = () => { const se = sesion(), M = S.SEL?.modelo;
  return `<div class="portada">
  <header class="pcab"><a class="plogo" href="#portada"><b>Analytic<em>Data</em></b><small>SPORTS INTELLIGENCE &amp; TECHNOLOGY</small></a>
   <nav class="pnav" aria-label="Secciones">${[['p-prod', Lg('Productos', 'Products')], ['p-tec', Lg('Tecnología', 'Technology')], ['p-planes', Lg('Planes', 'Plans')], ['p-nos', Lg('Nosotros', 'About')]].map(([k, t]) => `<button data-irsec="${k}">${t}</button>`).join('')}</nav>
   <div class="pacc"><div class="plang" role="group" aria-label="Idioma"><button data-lang="es" aria-pressed="${S.cfg.lang !== 'en'}">ES</button><button data-lang="en" aria-pressed="${S.cfg.lang === 'en'}">EN</button></div>
   <button class="btn panim" data-anim="1" aria-pressed="${S.cfg.sinAnim ? 'true' : 'false'}" title="${Lg('Reducir animaciones', 'Reduce motion')}">${S.cfg.sinAnim ? '▶' : '❚❚'}<span>${S.cfg.sinAnim ? Lg('Animar', 'Animate') : Lg('Reducir animaciones', 'Reduce motion')}</span></button>
   ${se ? `<a class="btn pri" href="#panel">${ic('people', 16)} ${esc(se.alias)}</a>` : `<a class="btn" href="#cuenta">${Lg('Iniciar sesión', 'Log in')}</a><a class="btn pri" href="#cuenta-registro">${Lg('Registrarse', 'Sign up')}</a>`}</div></header>
  <section class="phero">${artParticulas()}<div class="pht"><span class="pkick">${Lg('Sports Intelligence Platform', 'Sports Intelligence Platform')}</span><h1>${Lg('El fútbol desde', 'Football from')} <span>${Lg('una nueva perspectiva', 'a new perspective')}</span></h1>
   <p class="pslog">${Lg('Datos. Inteligencia artificial. Táctica. Creación.', 'Data. Artificial intelligence. Tactics. Creation.')}</p>
   <p>${Lg('AnalyticData reúne, verifica y explica información de fútbol con modelos estadísticos e inteligencia artificial propios. Una empresa, tres soluciones tecnológicas: para analizar, para entender la táctica y para crear contenido.', 'AnalyticData gathers, verifies and explains football information with its own statistical models and artificial intelligence. One company, three technology solutions: to analyse, to understand tactics and to create content.')}</p>
   <div class="fila-btn"><button class="btn pri" data-irsec="p-prod">${Lg('Ver los productos', 'See the products')}</button><a class="btn" href="#inicio">${Lg('Entrar a AD Analytics', 'Open AD Analytics')}</a></div></div><div class="phart">${artNucleo()}</div></section>
  <div class="pprods" id="p-prod">${PRODUCTOS.map(([k, n, s, d, est, e, href, cta, art]) => `<article class="pprod p-${k}"><div class="ppart ${k === 'tactical' ? 'p3d' : ''}">${art()}</div><div class="ppb"><span class="est ${e}">${Lg(est, e === 'on' ? 'Available · prototype' : 'In development · prototype')}</span><h3>${n}</h3><b>${Lg(s, {analytics: 'Football statistics and probabilities', tactical: 'Professional tactical analysis', creator: 'Sports audiovisual production'}[k])}</b><p>${Lg(d, {analytics: 'Club and national-team matches with real data, validated in-house models, blind historical simulator, challenges and performance tracking.', tactical: 'Interactive tactics board, heat maps and, later, 3D reconstructions of plays and player movement.', creator: 'Turn sports information into professional audiovisual content: reports, scripts, graphics and videos for your channels.'}[k])}</p><a class="btn ${k === 'analytics' ? 'pri' : ''}" href="${href}">${Lg(cta, {analytics: 'Explore AD Analytics', tactical: 'Explore AD Tactical', creator: 'Explore Creator Studio'}[k])} ${ic('arrow', 14)}</a></div></article>`).join('')}</div>
  ${SEC.map(([k, n, des, den, art, F], i) => `<section class="psec p-${k} ${i % 2 ? 'inv' : ''}"><div class="psv ${k === 'tactical' ? 'p3d' : ''}">${art()}</div><div><h2>${n}</h2><p class="sub">${Lg(des, den)}</p><ul class="pfeat">${F.map(([t, e]) => `<li><span>${t}</span><span class="est ${ESTF[e][1]}">${Lg(ESTF[e][0], ESTF[e][2])}</span></li>`).join('')}</ul><a class="btn ${k === 'analytics' ? 'pri' : ''}" href="${PRODUCTOS.find(p => p[0] === k)[6]}">${Lg('Acceder', 'Open')} ${n} ${ic('arrow', 14)}</a></div></section>`).join('')}
  <section class="pan" id="p-tec"><h2>${Lg('Nuestra tecnología', 'Our technology')}</h2><div class="ptec">${[['brain', Lg('Inteligencia artificial', 'Artificial intelligence'), Lg('Modelos estadísticos propios, evaluados con partidos que no vieron.', 'In-house statistical models, tested on unseen matches.')], ['db', Lg('Ingeniería de datos', 'Data engineering'), Lg('Fuentes con licencia, una base central con caché y adaptadores para sumar proveedores sin duplicar datos.', 'Licensed sources, one central cached database and adapters to add providers without duplicates.')], ['lab', Lg('Metodología estadística', 'Statistical methodology'), Lg(`Cada modelo se mide contra el azar antes de mostrarse, con resultados publicados.`, `Every model is measured against chance before it is shown, with published results.`)], ['check', Lg('Calidad y transparencia', 'Quality and transparency'), Lg('Cada dato muestra fuente, período y muestra. Lo que falta dice "Datos no disponibles".', 'Every figure shows source, period and sample size. Missing data says "Not available".')]].map(([i, t, d]) => `<div>${ic(i, 24)}<b>${t}</b><small>${d}</small></div>`).join('')}</div>
   <h3>${Lg('Cómo se conectan los productos', 'How the products connect')}</h3><div class="pflujo"><div class="p-analytics"><b>AD Analytics</b><small>${Lg('estadísticas del partido', 'match statistics')}</small></div><span>→</span><div class="p-tactical"><b>AD Tactical</b><small>${Lg('análisis táctico', 'tactical analysis')}</small></div><span>→</span><div class="p-creator"><b>AD Creator Studio</b><small>${Lg('contenido audiovisual', 'audiovisual content')}</small></div></div><p class="nota">${Lg('Siempre respetando las licencias de uso y exportación de cada dato.', 'Always respecting each data source\'s usage and export licences.')}</p>
   <h3>${Lg('Qué ofrece cada producto', 'What each product offers')}</h3><div class="scroll"><table class="t"><thead><tr><th style="text-align:left">${Lg('Funcionalidad', 'Feature')}</th><th class="c-an">AD Analytics</th><th class="c-ta">AD Tactical</th><th class="c-cr">Creator Studio</th></tr></thead><tbody>${MATRIZ.map(([t, ...v]) => `<tr><td style="text-align:left">${t}</td>${v.map(x => `<td>${x ? '<span class="ok">✓</span>' : '<span class="neu">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="nota">${Lg('Propuesta inicial: se pueden habilitar funciones cruzadas más adelante.', 'Initial proposal: cross-product features can be enabled later.')}</p></section>
  
  <section class="pan pemp" id="p-nos"><span id="sec-nosotros"></span><h2>${Lg('Sobre nosotros', 'About us')}</h2>
   <div class="sg2"><div><h3>${Lg('Qué es AnalyticData', 'What AnalyticData is')}</h3><p>${Lg('Una empresa de inteligencia deportiva en desarrollo, con tres productos que comparten tecnología, datos y una única cuenta de usuario.', 'A sports-intelligence company in development, with three products sharing technology, data and a single user account.')}</p>
    <h3>${Lg('Misión', 'Mission')}</h3><p>${Lg('Recopilar, verificar, procesar y explicar información deportiva con tecnología propia, de forma transparente.', 'To collect, verify, process and explain sports information with our own technology, transparently.')}</p>
    <h3>${Lg('Visión', 'Vision')}</h3><p>${Lg('Ser una plataforma mundial de inteligencia deportiva para clubes y selecciones, reconocida por la calidad y la transparencia de su información.', 'To be a global sports-intelligence platform for clubs and national teams, known for the quality and transparency of its information.')}</p></div>
    <div><div class="ppil">${[['globe', 'Global'], ['brain', 'Intelligence'], ['cal', 'Context'], ['check', 'Verified'], ['people', 'Community']].map(([i, t]) => `<div>${ic(i, 20)}<b>AnalyticData ${t}</b></div>`).join('')}</div>
    <ul class="res">${[Lg('No somos una casa de apuestas: no recibimos apuestas ni manejamos dinero de juego.', 'We are not a bookmaker: we take no bets and handle no gambling money.'), Lg('No prometemos resultados: mostramos probabilidades con su incertidumbre.', 'We promise no results: we show probabilities with their uncertainty.'), Lg('No inventamos datos, clientes ni acuerdos.', 'We do not invent data, clients or partnerships.')].map(t => `<li>${ic('check', 16)}<span>${t}</span></li>`).join('')}</ul></div></div>
   <details class="om"><summary>${ic('info', 16)} ${Lg('Preguntas frecuentes', 'FAQ')}</summary>${[[Lg('¿Cuesta algo?', 'Does it cost anything?'), Lg('No. Hoy es un prototipo gratuito.', 'No. It is a free prototype today.')], [Lg('¿Necesito una cuenta para cada producto?', 'Do I need an account per product?'), Lg('No. Va a haber una sola cuenta para los tres productos.', 'No. There will be one account for all three products.')], [Lg('¿De dónde salen los datos?', 'Where does the data come from?'), Lg('De fuentes con licencia que se indican en cada pantalla.', 'From licensed sources named on each screen.')]].map(([q, a]) => `<p><b>${q}</b><br>${a}</p>`).join('')}</details>
   <div class="plegal" id="sec-contacto"><div><b>${Lg('Contacto', 'Contact')}</b><small>${Lg('Canal de contacto: a definir.', 'Contact channel: to be defined.')}</small></div><div><b>${Lg('Privacidad', 'Privacy')}</b><small>${Lg('Política en preparación (Ley 25.326). Hoy los datos quedan solo en tu navegador.', 'Policy in preparation. Today data stays in your browser only.')}</small></div><div><b>${Lg('Condiciones de uso', 'Terms of use')}</b><small>${Lg('En preparación, con revisión legal antes de abrir cuentas.', 'In preparation, with legal review before accounts open.')}</small></div></div></section>
  <footer class="pfoot"><span>${[Lg('Sobre nosotros', 'About'), Lg('Tecnología', 'Technology'), Lg('Planes', 'Plans'), Lg('Contacto', 'Contact'), Lg('Privacidad', 'Privacy')].join(' · ')}</span><span>© 2026 AnalyticData</span></footer></div>`; };
V.cuenta = arg => { const reg = arg === 'registro', se = sesion();
  if (se) return `<nav class="migas"><a href="#portada">AnalyticData</a><span>›</span><span>Cuenta</span></nav><h1>Ya iniciaste sesión</h1><p>Estás como <b>${esc(se.alias)}</b> (cuenta de demostración). Tu identificador público es <b>${esc(fanId())}</b>.</p><div class="fila-btn"><a class="btn pri" href="#panel">Ir al panel</a><button class="btn" data-salir="1">Cerrar sesión</button></div>`;
  return `<nav class="migas"><a href="#portada">AnalyticData</a><span>›</span><span>${reg ? 'Registrarse' : 'Iniciar sesión'}</span></nav><section class="pan pcuenta"><h1>${reg ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
  <div class="alerta warn"><b>Demostración.</b> Todavía no hay cuentas reales ni servidor: no se pide contraseña ni email y nada sale de este navegador. Sirve para ver cómo va a funcionar el panel central.</div>
  <p>Tu nombre público va a ser tu identificador FAN: <b>${esc(fanId())}</b>. Lo genera AnalyticData y no permite saber quién sos.</p>
  <label class="sub" style="display:block;margin:12px 0">Nombre privado (solo lo ves vos)<input type="text" id="aliasDemo" maxlength="24" placeholder="Ej.: Favio" value="${esc(S.cfg.alias || '')}"></label>
  <label class="chk18"><input type="checkbox" id="mayor18" ${S.cfg.mayor18 ? 'checked' : ''}> Confirmo que tengo 18 años o más</label>${S.ui.falta18 ? '<p class="alerta err" role="alert">Para crear una cuenta tenés que tener 18 años o más.</p>' : ''}
  <button class="btn pri" data-entrar="1">${reg ? 'Crear cuenta de demostración' : 'Entrar en modo demostración'}</button>
  <p class="nota">Cuando existan las cuentas: una sola cuenta para AD Analytics, AD Tactical y AD Creator Studio, con privacidad (Ley 25.326), mayores de 18 y opción de exportar o borrar tus datos.</p></section>`; };
const PRODR = {modelos: 'analytics', motor: 'analytics', buscar: 'analytics', inicio: 'analytics', partidos: 'analytics', hoy: 'analytics', jugar: 'analytics', partido: 'analytics', selecciones: 'analytics', ligas: 'analytics', simulador: 'analytics', estadisticas: 'analytics', tactical: 'tactical', creator: 'creator'};
V.panel = () => { const se = sesion(); if (!se) return `<nav class="migas"><a href="#portada">AnalyticData</a><span>›</span><span>Panel</span></nav><h1>Panel central</h1><div class="vacio">Iniciá sesión (modo demostración) para ver tu panel. <a href="#cuenta">Iniciar sesión</a></div>`;
  const rec = (S.cfg.recientes || []).slice(0, 6);
  return `<nav class="migas"><a href="#portada">AnalyticData</a><span>›</span><span>Panel</span></nav><h1>Hola, ${esc(se.alias)}</h1><p class="sub">Tu identificador público: <b>${esc(fanId())}</b>. Tu nombre privado solo lo ves vos. Panel central de AnalyticData. Una sola cuenta para los tres productos: cambiás de producto sin volver a iniciar sesión. Cuenta de demostración.</p>
  <div class="pprods">${PRODUCTOS.map(([k, n, s, , est, e, href, , art]) => `<article class="pprod p-${k}"><div class="ppart ${k === 'tactical' ? 'p3d' : ''}">${art()}</div><div class="ppb"><span class="est ${e}">${est}</span><h3>${n}</h3><b>${s}</b><small class="sub">Herramientas habilitadas: ${{analytics: 'todas las del prototipo', tactical: 'prototipo de pizarra', creator: 'prototipo de configurador'}[k]}</small><a class="btn ${k === 'analytics' ? 'pri' : ''}" href="${href}">Abrir ${n} ${ic('arrow', 14)}</a></div></article>`).join('')}</div>
  <div class="sg2"><section class="pan"><h2>Suscripción</h2><p><b>Gratis · prototipo</b>. Acceso completo a lo que existe hoy. Sin cobros.</p><a href="#planes">Ver planes</a></section>
  <section class="pan"><h2>Accesos recientes</h2>${rec.length ? `<ul class="res">${rec.map(r => `<li>${ic('arrow', 14)}<a href="#${esc(r[0])}">${esc(r[1])}</a><small class="sub">${fecha(r[2], true)}</small></li>`).join('')}</ul>` : '<p class="sub">Todavía no hay accesos.</p>'}</section></div>
  <div class="fila-btn"><a class="btn" href="#perfil">Perfil y ajustes</a><a class="btn" href="#logros">Mis logros</a><button class="btn" data-salir="1">Cerrar sesión</button></div>`; };
const vistaProducto = (k, extra) => { const [, n, s, d, est, e, , , art] = PRODUCTOS.find(p => p[0] === k);
  return `<nav class="migas"><a href="#portada">AnalyticData</a><span>›</span><span>${n}</span></nav><section class="phero ph2"><div class="pht"><span class="est ${e}">${est}</span><h1>${n}</h1><p><b>${s}.</b> ${d}</p></div><div class="phart wide">${art()}</div></section>${extra}`; };
V.tactical = () => vistaProducto('tactical', `<div class="sg2"><section class="pan"><h2>Qué va a tener</h2><ul class="res">${['Pizarra táctica: formaciones, movimientos, flechas, zonas y presión.', 'Mapas de calor de posicionamiento e influencia.', 'Reconstrucción 3D de goles y situaciones tácticas.', 'Seguimiento de movimientos individuales.', 'Exportación de imágenes y animaciones.'].map(t => `<li>${ic('check', 16)}<span>${t}</span></li>`).join('')}</ul></section>
  <section class="pan"><h2>Estado</h2><p>Primera etapa (diagnóstico) terminada. Hay un prototipo de pizarra 2D con equipos ficticios y datos de ejemplo.</p><p class="nota">Los datos tácticos abiertos que existen (por ejemplo, StatsBomb) no permiten uso comercial, así que el producto pago va a necesitar datos propios o con licencia.</p><a class="btn pri" href="${PROTO_TACTICAL}" target="_blank" rel="noopener">Ver el prototipo de pizarra ${ic('arrow', 14)}</a></section></div>`);
V.creator = () => vistaProducto('creator', `<div class="sg2"><section class="pan"><h2>Qué va a tener</h2><ul class="res">${['Informes estadísticos automáticos de partidos y equipos.', 'Guiones para videos con datos verificados.', 'Gráficos con la identidad de cada creador.', 'Formatos para YouTube, TikTok e Instagram.', 'Más adelante: videos generados automáticamente.'].map(t => `<li>${ic('check', 16)}<span>${t}</span></li>`).join('')}</ul></section>
  <section class="pan"><h2>Estado</h2><p>Primera etapa (diagnóstico) terminada. Hay un prototipo del configurador con datos de ejemplo.</p><p class="nota">El contenido para canales monetizados solo va a usar datos con licencia que lo permita.</p><a class="btn pri" href="${PROTO_TACTICAL}" target="_blank" rel="noopener">Ver el prototipo del configurador ${ic('arrow', 14)}</a></section></div>`);
/* ===== Corporate v2: estilo sobrio y técnico (referencias de FAVIO adaptadas) ===== */
const PC = {analytics: ['#3B82F6', 'AD Analytics', 'Estadísticas e inteligencia deportiva', 'Football statistics and intelligence', '#inicio', 'bars'], tactical: ['#34D399', 'AD Tactical', 'Análisis táctico profesional', 'Professional tactical analysis', '#tactical', 'compare'], creator: ['#A78BFA', 'AD Creator Studio', 'Producción audiovisual deportiva', 'Sports audiovisual production', '#creator', 'doc']};
const artGlobo = () => { const R = 118, cx = 160, cy = 150;
  const mer = Array.from({length: 6}, (_, i) => `<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${R}" fill="none" stroke="#22D3EE" stroke-opacity=".28"><animate attributeName="rx" values="${R};${R * .02};${R}" dur="14s" begin="${-i * 14 / 6}s" repeatCount="indefinite"/></ellipse>`).join('');
  const par = [-.66, -.33, 0, .33, .66].map(k => `<ellipse cx="${cx}" cy="${cy + k * R}" rx="${(R * Math.sqrt(1 - k * k)).toFixed(1)}" ry="${(R * Math.sqrt(1 - k * k) * .18).toFixed(1)}" fill="none" stroke="#22D3EE" stroke-opacity=".2"/>`).join('');
  const pts = Array.from({length: 26}, (_, i) => { const a = i * 2.4, r = R * (.25 + (i * 37 % 70) / 100), x = cx + r * Math.cos(a) * .95, y = cy + r * Math.sin(a) * .8; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="#E2E8F0"><animate attributeName="opacity" values=".1;.9;.1" dur="${3 + i % 5}s" begin="${i * .2}s" repeatCount="indefinite"/></circle>`; }).join('');
  return `<svg class="x-globo" viewBox="0 0 320 300" aria-hidden="true"><circle cx="${cx}" cy="${cy}" r="${R}" fill="#0B1424" stroke="#22D3EE" stroke-opacity=".55"/>${par}${mer}${pts}
   <circle cx="${cx}" cy="${cy}" r="${R + 16}" fill="none" stroke="#334155" stroke-dasharray="2 6"><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="60s" repeatCount="indefinite"/></circle>
   <circle r="3.5" fill="#22D3EE"><animateMotion dur="9s" repeatCount="indefinite" path="M${cx - R - 16} ${cy} a${R + 16} ${R + 16} 0 1 1 ${2 * (R + 16)} 0 a${R + 16} ${R + 16} 0 1 1 ${-2 * (R + 16)} 0"/></circle></svg>`; };
const xSpark = (vals, c, w = 220, h = 54) => { const mx = Math.max(...vals), mn = Math.min(...vals), X = i => 4 + i * (w - 8) / (vals.length - 1), Y = v => h - 6 - (v - mn) / (mx - mn || 1) * (h - 14);
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" class="x-spark" aria-hidden="true"><path d="${d} L${X(vals.length - 1)} ${h} L4 ${h}Z" fill="${c}" opacity=".08"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="600" stroke-dashoffset="600"><animate attributeName="stroke-dashoffset" values="600;0" dur="2.4s" fill="freeze"/></path><circle r="2.6" fill="${c}"><animateMotion dur="6s" repeatCount="indefinite" path="${d}"/></circle></svg>`; };
const xRing = (p, c, lbl) => { const r = 26, L = 2 * Math.PI * r; return `<svg viewBox="0 0 64 64" class="x-ring" aria-label="${lbl}"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#1E293B" stroke-width="5"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(L * p).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="36" text-anchor="middle" font-family="Inter" font-weight="700" font-size="13" fill="#E2E8F0">${Math.round(100 * p)}%</text></svg>`; };
const PIZ = {l: [[1, 8, 50], [3, 22, 82], [4, 22, 62], [5, 22, 38], [2, 22, 18], [6, 38, 50], [8, 44, 70], [10, 46, 32], [7, 62, 82], [9, 66, 50], [11, 62, 18]], v: [[1, 92, 50], [2, 78, 20], [4, 78, 40], [5, 78, 60], [3, 78, 80], [6, 64, 36], [8, 64, 64], [10, 56, 50], [7, 48, 20], [9, 50, 76], [11, 40, 54]]};
const artTablero = (big) => { const W = 600, H = 360, P = (x, y) => [40 + x / 100 * (W - 80), 30 + y / 100 * (H - 60)];
  const heat = [[44, 70, '#F59E0B'], [62, 22, '#EF4444'], [30, 50, '#F59E0B'], [66, 52, '#EF4444']].map(([x, y, c], i) => { const [a, b] = P(x, y); return `<ellipse cx="${a}" cy="${b}" rx="58" ry="38" fill="url(#hg${i})"/><defs><radialGradient id="hg${i}"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`; }).join('');
  const ply = (s, col, k) => s.map(([n, x, y], i) => { const [a, b] = P(x, y), dx = (k === 'l' ? 1 : -1) * (6 + i % 3 * 4), dy = (i % 2 ? 5 : -5); return `<g><animateTransform attributeName="transform" type="translate" values="0 0;${dx} ${dy};0 0" dur="${5 + i % 4}s" repeatCount="indefinite"/><circle cx="${a}" cy="${b}" r="11" fill="${col}" stroke="#0B1220" stroke-width="2"/><text x="${a}" y="${b + 4}" text-anchor="middle" font-family="Inter" font-weight="700" font-size="11" fill="#fff">${n}</text></g>`; }).join('');
  const [p1x, p1y] = P(46, 32), [p2x, p2y] = P(66, 50), [p3x, p3y] = P(62, 82), [p4x, p4y] = P(80, 70);
  return `<svg viewBox="0 0 ${W} ${H}" class="x-board ${big ? 'big' : ''}" aria-label="Pizarra táctica de ejemplo"><rect x="20" y="12" width="${W - 40}" height="${H - 24}" rx="6" fill="#0E2A22"/>${Array.from({length: 10}, (_, i) => `<rect x="${40 + i * (W - 80) / 10}" y="30" width="${(W - 80) / 10}" height="${H - 60}" fill="${i % 2 ? '#10302A' : '#0E2A22'}"/>`).join('')}
   <g fill="none" stroke="#A7F3D0" stroke-opacity=".5" stroke-width="1.5"><rect x="40" y="30" width="${W - 80}" height="${H - 60}"/><line x1="${W / 2}" y1="30" x2="${W / 2}" y2="${H - 30}"/><circle cx="${W / 2}" cy="${H / 2}" r="44"/><rect x="40" y="${H / 2 - 80}" width="80" height="160"/><rect x="${W - 120}" y="${H / 2 - 80}" width="80" height="160"/><rect x="40" y="${H / 2 - 36}" width="28" height="72"/><rect x="${W - 68}" y="${H / 2 - 36}" width="28" height="72"/></g>
   ${heat}<g stroke="#34D399" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M${p1x} ${p1y} Q${(p1x + p2x) / 2} ${p1y - 40} ${p2x} ${p2y - 14}" stroke-dasharray="7 6"><animate attributeName="stroke-dashoffset" values="26;0" dur="1.1s" repeatCount="indefinite"/></path><path d="M${p3x} ${p3y} L${p4x} ${p4y}"/><path d="M${p4x - 10} ${p4y - 4} L${p4x} ${p4y} L${p4x - 6} ${p4y + 9}"/></g>
   ${ply(PIZ.l, '#0EA5E9', 'l')}${ply(PIZ.v, '#E11D48', 'v')}<circle r="5" fill="#fff" stroke="#0B1220"><animateMotion dur="3.2s" repeatCount="indefinite" path="M${p1x} ${p1y} Q${(p1x + p2x) / 2} ${p1y - 40} ${p2x} ${p2y - 14}"/></circle></svg>`; };
const artEditor = () => `<svg viewBox="0 0 600 340" class="x-editor" aria-label="Editor de video de ejemplo"><rect x="0" y="0" width="600" height="340" rx="10" fill="#0D0F1E"/>
  ${['▣', '▤', 'T', '◫', '▥', '♪'].map((t, i) => `<rect x="10" y="${12 + i * 34}" width="28" height="28" rx="6" fill="${i ? '#151833' : '#4C1D95'}"/><text x="24" y="${31 + i * 34}" text-anchor="middle" font-size="13" fill="${i ? '#94A3B8' : '#EDE9FE'}" font-family="Inter">${t}</text>`).join('')}
  <rect x="50" y="12" width="540" height="196" rx="6" fill="#0E2A22"/><g fill="none" stroke="#A7F3D0" stroke-opacity=".35"><rect x="66" y="26" width="300" height="168"/><line x1="216" y1="26" x2="216" y2="194"/><circle cx="216" cy="110" r="28"/></g>
  ${[[120, 80, '#0EA5E9'], [170, 140, '#0EA5E9'], [250, 90, '#E11D48'], [300, 150, '#E11D48'], [200, 60, '#0EA5E9']].map(([x, y, c], i) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"><animate attributeName="cx" values="${x};${x + 18};${x}" dur="${4 + i}s" repeatCount="indefinite"/></circle>`).join('')}
  <text x="72" y="46" font-family="Inter" font-weight="700" font-size="11" fill="#E2E8F0">AnalyticData</text>
  <rect x="384" y="26" width="192" height="168" rx="6" fill="#0D0F1E" fill-opacity=".85" stroke="#A78BFA" stroke-opacity=".4"/><text x="396" y="46" font-family="Inter" font-size="10" font-weight="700" fill="#C4B5FD" letter-spacing="1">ESTADÍSTICAS · EJEMPLO</text>
  ${[['Posesión', .62], ['Remates', .58], ['Al arco', .5], ['xG', .66]].map(([t, v], i) => `<text x="396" y="${72 + i * 32}" font-family="Inter" font-size="10.5" fill="#CBD5E1">${t}</text><rect x="396" y="${78 + i * 32}" width="168" height="4" rx="2" fill="#1E1B4B"/><rect x="396" y="${78 + i * 32}" width="${168 * v}" height="4" rx="2" fill="#A78BFA"><animate attributeName="width" values="0;${168 * v}" dur="1.6s" fill="freeze"/></rect>`).join('')}
  <rect x="50" y="216" width="540" height="18" fill="#0D0F1E"/><text x="60" y="229" font-family="Inter" font-size="10" fill="#94A3B8">❚❚  ▶   00:24 / 03:17</text><rect x="190" y="224" width="300" height="3" rx="1.5" fill="#1E293B"/><rect x="190" y="224" width="96" height="3" rx="1.5" fill="#A78BFA"/>
  ${[['Video', '#6D28D9', [[0, 300], [310, 230]]], ['Gráficos', '#0284C7', [[20, 190], [380, 150]]], ['Texto', '#7C3AED', [[0, 260]]], ['Audio', '#334155', [[0, 540]]]].map(([t, c, seg], i) => `<text x="10" y="${258 + i * 21}" font-family="Inter" font-size="10" fill="#94A3B8">${t}</text>${seg.map(([x, w]) => `<rect x="${54 + x}" y="${247 + i * 21}" width="${w}" height="15" rx="3" fill="${c}" opacity=".9"/>`).join('')}`).join('')}
  <g><line x1="150" y1="242" x2="150" y2="332" stroke="#F0ABFC" stroke-width="1.5"/><path d="M144 240h12l-6 7z" fill="#F0ABFC"/><animateTransform attributeName="transform" type="translate" values="0 0;420 0;0 0" dur="12s" repeatCount="indefinite"/></g></svg>`;
function partidoDemo() { const D = destacados(20), p = (D.L || []).find(x => x.m) || S.P.filter(x => !fin(x) && x.m && x.f >= HOY)[0]; return p || null; }
function demoAnalytic() { const p = partidoDemo(); if (!p) return '<div class="vacio">Sin partidos próximos con modelo.</div>';
  const C = comp(p.c), u5 = id => S.P.filter(x => fin(x) && (x.l === id || x.v === id) && x.f < p.f).slice(-5), res = (x, id) => { const a = x.l === id ? x.gl : x.gv, b = x.l === id ? x.gv : x.gl; return a > b ? 'V' : a === b ? 'E' : 'D'; };
  const gm = id => { const L = u5(id); return L.length ? L.reduce((s, x) => s + (x.l === id ? x.gl : x.gv), 0) / L.length : 0; }, gc = id => { const L = u5(id); return L.length ? L.reduce((s, x) => s + (x.l === id ? x.gv : x.gl), 0) / L.length : 0; };
  const fila = (t, a, b, f = 1) => { const s = a + b || 1; return `<div class="x-cmp"><b>${nf(a, f)}</b><span><i style="width:${100 * a / s}%"></i><em style="width:${100 * b / s}%"></em></span><b>${nf(b, f)}</b><small>${t}</small></div>`; };
  return `<a class="x-match" href="#partido-${p.id}"><div class="x-mh"><span>${compIco(C)} ${esc(C.n)}</span><span class="x-tag">${ic('brain', 14)} Análisis IA</span></div>
   <div class="x-mt"><div>${crest(p.l)}<b>${nom(p.l)}</b></div><div class="x-mtime"><small>${cuando(p.f).split(' ')[0]}</small><b>${hhmm(p.f)}</b></div><div>${crest(p.v)}<b>${nom(p.v)}</b></div></div>
   <div class="x-probs"><small>Probabilidades del modelo</small><div>${[['Local', p.m.p1, '#22D3EE'], ['Empate', p.m.px, '#94A3B8'], ['Visitante', p.m.p2, '#A78BFA']].map(([t, v, c]) => `<div class="x-pb" style="--c:${c}"><small>${t}</small><b>${nf(100 * v, 1)}%</b></div>`).join('')}</div></div>
   <div class="x-mg"><div><small>Últimos 5 (promedios reales)</small>${fila('Goles a favor', gm(p.l), gm(p.v), 1)}${fila('Goles en contra', gc(p.l), gc(p.v), 1)}${fila('Goles esperados (modelo)', gEsp(p).eh, gEsp(p).ea, 2)}</div>
   <div><small>Forma reciente</small>${[p.l, p.v].map(id => `<div class="x-form">${crest(id)}${u5(id).map(x => `<span class="f${res(x, id)}">${res(x, id)}</span>`).join('')}</div>`).join('')}</div></div></a>`; }
const xHead = (k) => `<nav class="x-ptabs" aria-label="Productos">${Object.entries(PC).map(([kk, [c, n, , , href, i]]) => `<a href="${href}" style="--c:${c}" aria-current="${k === kk ? 'page' : 'false'}">${ic(i, 16)}<span>${n}</span></a>`).join('')}</nav>`;
const xFila = (k, vis) => { const [c, n, s, se, href, i] = PC[k]; return `<a class="x-prow" href="${href}" style="--c:${c}"><div class="x-pri">${ic(i, 26)}<div><b>${n}</b><small>${Lg(s, se)}</small></div><span class="x-go">›</span></div><div class="x-prv">${vis}</div></a>`; };
const visAnalytic = () => { const p = partidoDemo(); return `<div class="x-va">${xSpark([1.2, 1.5, 1.3, 1.9, 1.7, 2.2, 2.0, 2.6, 2.4, 2.9], '#22D3EE')}${p ? xRing(Math.max(p.m.p1, p.m.p2), '#22D3EE', 'probabilidad del favorito') : ''}</div>`; };
const visTactical = () => `<div class="x-vt p3d">${artTablero()}</div>`;
const visCreator = () => `<div class="x-vc">${artEditor()}</div>`;
const INFRA = [['brain', 'IA'], ['db', 'Datos'], ['people', 'Usuarios'], ['check', 'Seguridad'], ['layers', 'Sincronización']];
V.empresa = (arg) => { const M = S.SEL?.modelo; if (arg) S.ui.irA = arg;
  return `<div class="x-corp">${lpTop('empresa')}
  <section class="x-ph"><span class="x-kick">${Lg('La empresa', 'The company')}</span><h1>${Lg('Una empresa, tres productos especializados y complementarios', 'One company, three specialised and complementary products')}</h1><p>${Lg('Qué hace cada producto, cómo se conectan, nuestra tecnología, quiénes somos y cómo contactarnos.', 'What each product does, how they connect, our technology, who we are and how to reach us.')}</p></section>
  <section class="x-sec" style="--c:#3B82F6"><div class="x-st"><span class="x-kick">AD Analytics</span><h2>${Lg('Estadísticas e inteligencia deportiva', 'Football statistics and intelligence')}</h2><p>${Lg('Estadísticas, probabilidades, predicciones e inteligencia futbolística para investigar, comparar y comprender el rendimiento.', 'Statistics, probabilities, predictions and football intelligence to research, compare and understand performance.')}</p>
    <div class="x-feat">${[['target', Lg('Probabilidades', 'Probabilities'), Lg('Modelo calibrado y medido', 'Calibrated, measured model')], ['globe', Lg('Información mundial', 'Worldwide data'), Lg('Equipos y competiciones de todo el mundo', 'Teams and competitions worldwide')], ['brain', Lg('Modelos predictivos', 'Predictive models'), Lg('Validados con partidos que no vieron', 'Tested on unseen matches')]].map(([i, t, d]) => `<div>${ic(i, 20)}<b>${t}</b><small>${d}</small></div>`).join('')}</div>
    <a class="btn pri" href="#inicio">${Lg('Explorar AD Analytics', 'Explore AD Analytics')} ${ic('arrow', 14)}</a></div><div class="x-sv x-ilu">${LPI.analytics('#3B82F6')}</div></section>
  <section class="x-sec inv" style="--c:#34D399"><div class="x-st"><span class="x-kick">AD Tactical · ${Lg('prototipo', 'prototype')}</span><h2>${Lg('Análisis táctico profesional', 'Professional tactical analysis')}</h2><p>${Lg('Herramientas para analizar, comprender y explicar el juego: pizarra, sistemas, movimientos, mapas de calor y reconstrucciones.', 'Tools to analyse, understand and explain the game: board, systems, movement, heat maps and reconstructions.')}</p>
    <div class="x-feat">${[['compare', Lg('Pizarra táctica', 'Tactics board'), Lg('Prototipo', 'Prototype')], ['chart', Lg('Movimientos de jugadores', 'Player movement'), Lg('Planificado', 'Planned')], ['layers', Lg('Reconstrucciones 2D y 3D', '2D and 3D reconstructions'), Lg('Planificado', 'Planned')]].map(([i, t, d]) => `<div>${ic(i, 20)}<b>${t}</b><small>${d}</small></div>`).join('')}</div>
    <a class="btn" href="#tactical">${Lg('Explorar AD Tactical', 'Explore AD Tactical')} ${ic('arrow', 14)}</a></div><div class="x-sv"><div class="x-boardw"><div class="x-bbar"><span class="x-chip">4-3-3 ▾</span><span class="x-chip">▶ 1.0x</span></div>${artTablero(true)}<small class="x-ej">${Lg('Datos de ejemplo · jugadores ficticios', 'Sample data · fictional players')}</small></div></div></section>
  <section class="x-sec" style="--c:#A78BFA"><div class="x-st"><span class="x-kick">AD Creator Studio · ${Lg('prototipo', 'prototype')}</span><h2>${Lg('Producción audiovisual deportiva', 'Sports audiovisual production')}</h2><p>${Lg('Creá, analizá y producí contenido de fútbol con datos verificables: storyboard, edición, gráficos 2D y 3D y exportación para tus redes.', 'Create, analyse and produce football content with verifiable data: storyboard, editing, 2D/3D graphics and export.')}</p>
    <div class="x-feat">${[['doc', 'Storyboard', Lg('Escenas, gráficos y guion', 'Scenes, graphics and script')], ['layers', Lg('Edición audiovisual', 'Video editing'), Lg('Línea de tiempo y capas', 'Timeline and layers')], ['arrow', Lg('Exportación', 'Export'), 'YouTube · Instagram · TikTok']].map(([i, t, d]) => `<div>${ic(i, 20)}<b>${t}</b><small>${d}</small></div>`).join('')}</div>
    <a class="btn" href="#creator">${Lg('Explorar Creator Studio', 'Explore Creator Studio')} ${ic('arrow', 14)}</a></div><div class="x-sv">${artEditor()}<small class="x-ej">${Lg('Vista de ejemplo · sin imágenes de jugadores reales', 'Sample view · no real player images')}</small></div></section>
  <section class="x-infra" id="p-tec"><div><span class="x-kick">${Lg('Infraestructura', 'Infrastructure')}</span><h2>${Lg('Infraestructura tecnológica compartida', 'Shared technology infrastructure')}</h2></div><div class="x-inf">${INFRA.map(([i, t]) => `<div>${ic(i, 22)}<span>${t}</span></div>`).join('')}</div></section>
  ${x$resto(M)}</div>`; };
const x$rows = () => xFila('analytics', visAnalytic()) + xFila('tactical', visTactical()) + xFila('creator', visCreator());

const x$resto = M => `<div class="x-resto">  <section class="pan" id="p-tec2"><h2>${Lg('Nuestra tecnología', 'Our technology')}</h2><div class="ptec">${[['brain', Lg('Inteligencia artificial', 'Artificial intelligence'), Lg('Modelos estadísticos propios, evaluados con partidos que no vieron.', 'In-house statistical models, tested on unseen matches.')], ['db', Lg('Ingeniería de datos', 'Data engineering'), Lg('Fuentes con licencia, una base central con caché y adaptadores para sumar proveedores sin duplicar datos.', 'Licensed sources, one central cached database and adapters to add providers without duplicates.')], ['lab', Lg('Metodología estadística', 'Statistical methodology'), Lg(`Cada modelo se mide contra el azar antes de mostrarse, con resultados publicados.`, `Every model is measured against chance before it is shown, with published results.`)], ['check', Lg('Calidad y transparencia', 'Quality and transparency'), Lg('Cada dato muestra fuente, período y muestra. Lo que falta dice "Datos no disponibles".', 'Every figure shows source, period and sample size. Missing data says "Not available".')]].map(([i, t, d]) => `<div>${ic(i, 24)}<b>${t}</b><small>${d}</small></div>`).join('')}</div>
   <h3>${Lg('Cómo se conectan los productos', 'How the products connect')}</h3><div class="pflujo"><div class="p-analytics"><b>AD Analytics</b><small>${Lg('estadísticas del partido', 'match statistics')}</small></div><span>→</span><div class="p-tactical"><b>AD Tactical</b><small>${Lg('análisis táctico', 'tactical analysis')}</small></div><span>→</span><div class="p-creator"><b>AD Creator Studio</b><small>${Lg('contenido audiovisual', 'audiovisual content')}</small></div></div><p class="nota">${Lg('Siempre respetando las licencias de uso y exportación de cada dato.', 'Always respecting each data source\'s usage and export licences.')}</p>
   <h3>${Lg('Qué ofrece cada producto', 'What each product offers')}</h3><div class="scroll"><table class="t"><thead><tr><th style="text-align:left">${Lg('Funcionalidad', 'Feature')}</th><th class="c-an">AD Analytics</th><th class="c-ta">AD Tactical</th><th class="c-cr">Creator Studio</th></tr></thead><tbody>${MATRIZ.map(([t, ...v]) => `<tr><td style="text-align:left">${t}</td>${v.map(x => `<td>${x ? '<span class="ok">✓</span>' : '<span class="neu">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="nota">${Lg('Propuesta inicial: se pueden habilitar funciones cruzadas más adelante.', 'Initial proposal: cross-product features can be enabled later.')}</p></section>
  <section class="pan" id="p-planes"><h2>${Lg('Planes y suscripciones', 'Plans and subscriptions')}</h2><p class="sub">${Lg('Hoy todo es un prototipo gratuito: no se cobra nada ni se piden datos de pago. Los precios se definen más adelante.', 'Everything is a free prototype today: nothing is charged and no payment details are requested. Prices will be defined later.')}</p>
   <div class="pplanes">${[['AD Analytics', 'p-analytics', Lg('Un producto', 'One product')], ['AD Tactical', 'p-tactical', Lg('Un producto', 'One product')], ['AD Creator Studio', 'p-creator', Lg('Un producto', 'One product')], [Lg('Combinado de dos', 'Any two'), 'p-combo', Lg('Elegí dos productos', 'Pick two products')], [Lg('Acceso completo', 'Full access'), 'p-full', Lg('Los tres productos', 'All three products')]].map(([t, c, s]) => `<div class="pplan ${c}"><b>${t}</b><small>${s}</small><span>${Lg('Precio a definir', 'Price to be defined')}</span></div>`).join('')}</div>
   <p class="nota">${Lg('Cada plan va a tener permisos, funciones y límites de consumo propios, administrables desde el panel.', 'Each plan will have its own permissions, features and usage limits, managed from the admin panel.')}</p></section>
  <section class="pan pemp" id="p-nos"><h2>${Lg('Sobre nosotros', 'About us')}</h2>
   <div class="sg2"><div><h3>${Lg('Qué es AnalyticData', 'What AnalyticData is')}</h3><p>${Lg('Una empresa de inteligencia deportiva en desarrollo, con tres productos que comparten tecnología, datos y una única cuenta de usuario.', 'A sports-intelligence company in development, with three products sharing technology, data and a single user account.')}</p>
    <h3>${Lg('Misión', 'Mission')}</h3><p>${Lg('Recopilar, verificar, procesar y explicar información deportiva con tecnología propia, de forma transparente.', 'To collect, verify, process and explain sports information with our own technology, transparently.')}</p>
    <h3>${Lg('Visión', 'Vision')}</h3><p>${Lg('Ser una plataforma mundial de inteligencia deportiva para clubes y selecciones, reconocida por la calidad y la transparencia de su información.', 'To be a global sports-intelligence platform for clubs and national teams, known for the quality and transparency of its information.')}</p></div>
    <div><div class="ppil">${[['globe', 'Global'], ['brain', 'Intelligence'], ['cal', 'Context'], ['check', 'Verified'], ['people', 'Community']].map(([i, t]) => `<div>${ic(i, 20)}<b>AnalyticData ${t}</b></div>`).join('')}</div>
    <ul class="res">${[Lg('No somos una casa de apuestas: no recibimos apuestas ni manejamos dinero de juego.', 'We are not a bookmaker: we take no bets and handle no gambling money.'), Lg('No prometemos resultados: mostramos probabilidades con su incertidumbre.', 'We promise no results: we show probabilities with their uncertainty.'), Lg('No inventamos datos, clientes ni acuerdos.', 'We do not invent data, clients or partnerships.')].map(t => `<li>${ic('check', 16)}<span>${t}</span></li>`).join('')}</ul></div></div>
   <details class="om"><summary>${ic('info', 16)} ${Lg('Preguntas frecuentes', 'FAQ')}</summary>${[[Lg('¿Cuesta algo?', 'Does it cost anything?'), Lg('No. Hoy es un prototipo gratuito.', 'No. It is a free prototype today.')], [Lg('¿Necesito una cuenta para cada producto?', 'Do I need an account per product?'), Lg('No. Va a haber una sola cuenta para los tres productos.', 'No. There will be one account for all three products.')], [Lg('¿De dónde salen los datos?', 'Where does the data come from?'), Lg('De fuentes con licencia que se indican en cada pantalla.', 'From licensed sources named on each screen.')]].map(([q, a]) => `<p><b>${q}</b><br>${a}</p>`).join('')}</details>
   <div class="plegal"><div><b>${Lg('Contacto', 'Contact')}</b><small>${Lg('Canal de contacto: a definir.', 'Contact channel: to be defined.')}</small></div><div><b>${Lg('Privacidad', 'Privacy')}</b><small>${Lg('Política en preparación (Ley 25.326). Hoy los datos quedan solo en tu navegador.', 'Policy in preparation. Today data stays in your browser only.')}</small></div><div><b>${Lg('Condiciones de uso', 'Terms of use')}</b><small>${Lg('En preparación, con revisión legal antes de abrir cuentas.', 'In preparation, with legal review before accounts open.')}</small></div></div></section>
  <footer class="pfoot"><span>${[Lg('Sobre nosotros', 'About'), Lg('Tecnología', 'Technology'), Lg('Planes', 'Plans'), Lg('Contacto', 'Contact'), Lg('Privacidad', 'Privacy')].join(' · ')}</span><span>© 2026 AnalyticData</span></footer></div>`;
const xTiles = (F) => `<div class="x-tiles">${F.map(([t, e]) => `<div class="x-tile"><b>${t}</b><span class="est ${ESTF[e][1]}">${Lg(ESTF[e][0], ESTF[e][2])}</span></div>`).join('')}</div>`;
const xRail = (L) => `<div class="x-rail" aria-hidden="true">${L.map((i, k) => `<span class="${k ? '' : 'on'}">${ic(i, 18)}</span>`).join('')}</div>`;
V.panel = () => { const se = sesion(), rec = (S.cfg.recientes || []).slice(0, 6);
  return `<div class="x-corp x-pnl"><nav class="migas"><a href="#portada">AnalyticData</a><span>›</span><span>Panel central</span></nav>
  <div class="x-pnh"><div><span class="x-kick">${Lg('Panel central', 'Central panel')}</span><h1>${se ? `${Lg('Hola', 'Hi')}, ${esc(se.alias)}` : Lg('Panel central', 'Central panel')}</h1><p class="sub">${Lg('Una sola cuenta para los tres productos: cambiás de producto sin volver a iniciar sesión.', 'One account for all three products.')} ${se ? Lg('Cuenta de demostración.', 'Demo account.') + ' ' + Lg('Tu identificador público', 'Your public ID') + ': <b>' + esc(fanId()) + '</b>.' : ''}</p></div>
   <div class="fila-btn">${se ? `<a class="btn" href="#perfil">${Lg('Perfil y ajustes', 'Profile')}</a><button class="btn" data-salir="1">${Lg('Cerrar sesión', 'Log out')}</button>` : `<a class="btn pri" href="#cuenta">${Lg('Iniciar sesión (demostración)', 'Log in (demo)')}</a>`}</div></div>
  <div class="x-rows">${x$rows()}</div>
  <section class="x-infra sm"><div><span class="x-kick">${Lg('Infraestructura compartida', 'Shared infrastructure')}</span></div><div class="x-inf">${INFRA.map(([i, t]) => `<div>${ic(i, 20)}<span>${t}</span></div>`).join('')}</div></section>
  <div class="x-g2"><section class="x-box"><span class="x-kick">${Lg('Suscripción', 'Subscription')}</span><b class="x-big">${Lg('Gratis · prototipo', 'Free · prototype')}</b><p class="sub">${Lg('Acceso a todo lo que existe hoy. Sin cobros ni datos de pago.', 'Access to everything available today. No charges.')}</p><a class="btn" href="#portada">${Lg('Ver planes', 'See plans')}</a></section>
   <section class="x-box"><span class="x-kick">${Lg('Accesos recientes', 'Recent')}</span>${rec.length ? `<ul class="x-rec">${rec.map(r => `<li><a href="#${esc(r[0])}">${esc(r[1])}</a><small>${fecha(r[2], true)}</small></li>`).join('')}</ul>` : `<p class="sub">${Lg('Todavía no hay accesos.', 'No recent activity yet.')}</p>`}</section></div></div>`; };
V.tactical = () => { const F = SEC[1][5];
  return `<div class="x-corp x-prod" style="--c:#34D399">${xHead('tactical')}
  <section class="x-ph"><span class="x-kick">AD Tactical · ${Lg('prototipo', 'prototype')}</span><h1>${Lg('Análisis táctico profesional', 'Professional tactical analysis')}</h1><p>${Lg('Herramientas para analizar, comprender y explicar el juego: pizarra, sistemas, movimientos, mapas de calor y reconstrucciones.', 'Tools to analyse, understand and explain the game.')}</p>
   <div class="fila-btn"><a class="btn pri" href="${PROTO_TACTICAL}" target="_blank" rel="noopener">${Lg('Abrir la pizarra (prototipo)', 'Open the board (prototype)')} ${ic('arrow', 14)}</a></div></section>
  <div class="x-work">${xRail(['compare', 'arrow', 'target', 'layers', 'chart', 'play'])}<div class="x-boardw"><div class="x-bbar"><span class="x-chip">4-3-3 ▾</span><span class="x-chip">▶ 1.0x</span><span class="x-chip on">${Lg('Mapa de calor', 'Heat map')}</span><span class="x-chip on">${Lg('Flechas', 'Arrows')}</span></div>${artTablero(true)}<small class="x-ej">${Lg('Datos de ejemplo · equipos y jugadores ficticios', 'Sample data · fictional teams and players')}</small></div></div>
  <section class="x-box"><span class="x-kick">${Lg('Funciones', 'Features')}</span>${xTiles(F)}</section>
  <section class="x-box"><span class="x-kick">${Lg('Estado', 'Status')}</span><p>${Lg('Primera etapa (diagnóstico) terminada. Hay un prototipo de pizarra 2D con equipos ficticios y datos de ejemplo.', 'Stage one done. There is a 2D board prototype with fictional teams.')}</p><p class="nota">${Lg('Los datos tácticos abiertos que existen (por ejemplo, StatsBomb) no permiten uso comercial, así que el producto pago va a necesitar datos propios o con licencia.', 'Open tactical datasets do not allow commercial use; the paid product will need own or licensed data.')}</p></section></div>`; };
V.creator = () => { const F = SEC[2][5];
  return `<div class="x-corp x-prod" style="--c:#A78BFA">${xHead('creator')}
  <section class="x-ph"><span class="x-kick">AD Creator Studio · ${Lg('prototipo', 'prototype')}</span><h1>${Lg('Producción audiovisual deportiva', 'Sports audiovisual production')}</h1><p>${Lg('Creá, analizá y producí contenido de fútbol con datos verificables: storyboard, edición, gráficos 2D y 3D y exportación para tus redes.', 'Create football content with verifiable data.')}</p>
   <div class="fila-btn"><a class="btn pri" href="${PROTO_TACTICAL}" target="_blank" rel="noopener">${Lg('Ver el prototipo del configurador', 'See the configurator prototype')} ${ic('arrow', 14)}</a></div></section>
  <div class="x-work"><div class="x-edw">${artEditor()}<small class="x-ej">${Lg('Vista de ejemplo · sin imágenes de jugadores reales', 'Sample view · no real player images')}</small></div></div>
  <section class="x-box"><span class="x-kick">${Lg('Fuentes de contenido', 'Content sources')}</span><div class="x-src">${[['bars', Lg('Datos de AD Analytics', 'AD Analytics data'), 'on'], ['compare', Lg('Análisis de AD Tactical', 'AD Tactical analysis'), 'mid'], ['doc', Lg('Plantillas', 'Templates'), 'off'], ['brain', Lg('IA generativa', 'Generative AI'), 'off']].map(([i, t, e]) => `<div>${ic(i, 18)}<span>${t}</span><span class="est ${e}">${Lg(...{on: ['Disponible', 'Available'], mid: ['Prototipo', 'Prototype'], off: ['Planificado', 'Planned']}[e])}</span></div>`).join('')}</div></section>
  <section class="x-box"><span class="x-kick">${Lg('Funciones', 'Features')}</span>${xTiles(F)}</section>
  <section class="x-box"><span class="x-kick">${Lg('Estado', 'Status')}</span><p>${Lg('Primera etapa (diagnóstico) terminada. Hay un prototipo del configurador con datos de ejemplo.', 'Stage one done. There is a configurator prototype with sample data.')}</p><p class="nota">${Lg('El contenido para canales monetizados solo va a usar datos con licencia que lo permita.', 'Content for monetised channels will only use properly licensed data.')}</p></section></div>`; };

/* ===== Portada corporativa limpia (orden de FAVIO 2026-12-02): una empresa, tres accesos ===== */
const lpLogo = (s = 34) => `<svg width="${Math.round(s * 44 / 34)}" height="${s}" viewBox="0 0 44 34" aria-hidden="true"><g fill="#E2E8F0"><circle cx="2" cy="31" r="2"/><rect x="7" y="23" width="6" height="11" rx="1.2"/><rect x="15" y="17" width="6" height="17" rx="1.2"/><rect x="23" y="10" width="6" height="24" rx="1.2"/></g><rect x="31" y="2" width="6" height="32" rx="1.2" fill="#3B82F6"/></svg>`;
const LPI = {
 analytics: c => `<svg viewBox="0 0 260 150" aria-hidden="true"><g stroke="#ffffff10">${[30, 60, 90, 120].map(y => `<line x1="10" y1="${y}" x2="250" y2="${y}"/>`).join('')}</g>
  ${[34, 52, 46, 70, 64, 88].map((h, i) => `<rect x="${24 + i * 26}" y="${135 - h}" width="14" height="${h}" rx="2" fill="${c}" opacity="${.25 + i * .1}"><animate attributeName="height" values="${h * .6};${h};${h * .6}" dur="${6 + i % 3}s" repeatCount="indefinite"/><animate attributeName="y" values="${135 - h * .6};${135 - h};${135 - h * .6}" dur="${6 + i % 3}s" repeatCount="indefinite"/></rect>`).join('')}
  <polyline points="24,96 54,84 84,90 114,62 144,68 174,40" fill="none" stroke="#E2E8F0" stroke-width="1.6" stroke-opacity=".8"/>${[[24, 96], [54, 84], [84, 90], [114, 62], [144, 68], [174, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#E2E8F0"/>`).join('')}
  <circle cx="222" cy="62" r="22" fill="none" stroke="#ffffff14" stroke-width="7"/><circle cx="222" cy="62" r="22" fill="none" stroke="${c}" stroke-width="7" stroke-dasharray="90 200" transform="rotate(-90 222 62)"><animate attributeName="stroke-dasharray" values="70 200;100 200;70 200" dur="7s" repeatCount="indefinite"/></circle></svg>`,
 tactical: c => `<svg viewBox="0 0 260 150" aria-hidden="true"><g fill="none" stroke="#ffffff22"><path d="M40 140 L80 14 H180 L220 140 Z"/><path d="M60 77 H200"/><ellipse cx="130" cy="77" rx="26" ry="11"/><path d="M98 14 L94 34 H166 L162 14"/></g>
  <path d="M100 112 Q130 70 170 54" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="5 5"><animate attributeName="stroke-dashoffset" values="20;0" dur="1.6s" repeatCount="indefinite"/></path><path d="M164 50 L172 53 L167 60" fill="none" stroke="${c}" stroke-width="1.6"/>
  ${[[100, 112], [130, 118], [160, 110], [84, 90], [176, 88], [110, 84], [150, 82], [130, 60], [104, 42], [156, 40]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${i === 0 ? c : '#E2E8F0'}" opacity="${i === 0 ? 1 : .85}"><animate attributeName="cx" values="${x};${x + (i % 2 ? 4 : -4)};${x}" dur="${5 + i % 4}s" repeatCount="indefinite"/></circle>`).join('')}</svg>`,
 creator: c => `<svg viewBox="0 0 260 150" aria-hidden="true"><rect x="30" y="12" width="200" height="88" rx="6" fill="#ffffff08" stroke="#ffffff22"/><path d="M42 86 Q90 60 130 70 T218 50" fill="none" stroke="#ffffff22"/><circle cx="130" cy="56" r="15" fill="none" stroke="#E2E8F0" stroke-opacity=".8"/><path d="M125 48 L138 56 L125 64 Z" fill="#E2E8F0"/>
  ${[[0, 30, 70], [1, 40, 120], [2, 30, 40], [2, 120, 90]].map(([r, x, w]) => `<rect x="${x}" y="${110 + r * 12}" width="${w}" height="7" rx="3" fill="${r === 1 ? c : '#ffffff26'}" opacity="${r === 1 ? .8 : 1}"/>`).join('')}<rect x="170" y="110" width="60" height="7" rx="3" fill="#ffffff26"/>
  <g><line x1="80" y1="105" x2="80" y2="140" stroke="${c}" stroke-width="1.4"/><animateTransform attributeName="transform" type="translate" values="0 0;140 0;0 0" dur="14s" repeatCount="indefinite"/></g></svg>`};
const LPP = [['analytics', '#3B82F6', 'AD Analytics', '#inicio', 'Comprender los datos.', 'Understanding the data.', 'Estadísticas, probabilidades, predicciones e inteligencia futbolística. Una plataforma para investigar, comparar y comprender el rendimiento de equipos y jugadores de todo el mundo.', 'Statistics, probabilities, predictions and football intelligence. A platform to research, compare and understand the performance of teams and players worldwide.'],
 ['tactical', '#22C55E', 'Tactical', '#tactical', 'Comprender el juego.', 'Understanding the game.', 'Análisis táctico profesional, estructuras colectivas, movimientos individuales, transiciones, estrategias, investigación y comprensión profunda del fútbol.', 'Professional tactical analysis: team structures, individual movement, transitions, strategy and deep understanding of football.'],
 ['creator', '#8B5CF6', 'Creator Studio', '#creator', 'Comunicar el juego.', 'Communicating the game.', 'Estudios futbolísticos, producción audiovisual, gráficos animados, reconstrucciones 2D y 3D y herramientas profesionales para periodistas, medios y creadores de contenido.', 'Football studies, audiovisual production, animated graphics, 2D and 3D reconstructions and professional tools for journalists, media and content creators.']];
const lpTop = (act) => { const se = sesion(); return `<header class="lp-top"><a class="lp-logo" href="#portada">${lpLogo(26)}<b>AnalyticData</b></a>
  <nav class="lp-nav" aria-label="AnalyticData">${[['portada', Lg('Inicio', 'Home')], ['empresa', Lg('La empresa', 'Company')], ['portada-productos', Lg('Productos', 'Products')], ['empresa-contacto', Lg('Contacto', 'Contact')]].map(([h, t]) => `<a href="#${h}" ${act === h ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <div class="lp-acc"><div class="plang" role="group" aria-label="Idioma"><button data-lang="es" aria-pressed="${S.cfg.lang !== 'en'}">ES</button><button data-lang="en" aria-pressed="${S.cfg.lang === 'en'}">EN</button></div>
  <button class="lp-ic" data-anim="1" aria-pressed="${S.cfg.sinAnim ? 'true' : 'false'}" title="${S.cfg.sinAnim ? Lg('Activar animaciones', 'Enable motion') : Lg('Reducir animaciones', 'Reduce motion')}" aria-label="${Lg('Animaciones', 'Motion')}">${S.cfg.sinAnim ? '▶' : '❚❚'}</button>
  ${se ? `<a class="lp-ic" href="#panel" title="${esc(se.alias)}" aria-label="Panel">${ic('user', 18)}</a>` : `<a class="lp-ic" href="#cuenta" title="${Lg('Iniciar sesión', 'Log in')}" aria-label="${Lg('Iniciar sesión', 'Log in')}">${ic('user', 18)}</a>`}</div></header>`; };
V.portada = (arg) => { if (arg === 'productos') S.ui.irA = 'productos';
  return `<div class="lp">${lpTop('portada')}
  <section class="lp-hero"><div class="lp-brand">${lpLogo(44)}<b>AnalyticData</b></div><span class="lp-kick">${Lg('Inteligencia futbolística integral', 'Integrated football intelligence')}</span>
   <h1>${Lg('Una empresa.', 'One company.')} <span>${Lg('Tres maneras de comprender el fútbol.', 'Three ways to understand football.')}</span></h1>
   <p>${Lg('Transformamos datos futbolísticos en inteligencia, conocimiento táctico y contenido audiovisual profesional.', 'We turn football data into intelligence, tactical knowledge and professional audiovisual content.')}</p></section>
  <section class="lp-cards" id="sec-productos" aria-label="${Lg('Productos', 'Products')}">${LPP.map(([k, c, n, href, t, te, d, de]) => `<a class="lp-card" href="${href}" style="--c:${c}"><div class="lp-ilu">${LPI[k](c)}</div><div class="lp-cb"><span class="lp-n"><i>AD</i> ${n}</span><h2>${Lg(t, te)}</h2><p>${Lg(d, de)}</p><span class="lp-btn">${Lg('Explorar', 'Explore')} AD ${n} ${ic('arrow', 15)}</span></div></a>`).join('')}</section>
  <section class="lp-pil">${[['db', Lg('Infraestructura central de información', 'Central information infrastructure')], ['people', Lg('Una sola cuenta para los tres productos', 'One account for all three products')], ['check', Lg('Fuentes y licencias siempre visibles', 'Sources and licences always visible')]].map(([i, t]) => `<div>${ic(i, 20)}<span>${t}</span></div>`).join('')}</section>
  <footer class="lp-foot"><span>© 2026 AnalyticData</span><nav><a href="#empresa">${Lg('La empresa', 'Company')}</a><a href="#empresa-contacto">${Lg('Contacto', 'Contact')}</a><a href="#empresa-contacto">${Lg('Privacidad', 'Privacy')}</a></nav></footer></div>`; };

const CORP = ['portada', 'empresa', 'cuenta', 'panel', 'tactical', 'creator', 'scouting'];
{ const envolver = (k, act) => { const f = V[k]; V[k] = a => `<div class="lp lp-in">${lpTop(act)}${f(a)}</div>`; };
  envolver('cuenta', ''); envolver('panel', ''); envolver('tactical', 'portada-productos'); envolver('creator', 'portada-productos'); }
V.inicio = () => {
  const finz = S.P.filter(fin), D = destacados(20), chip = S.filtro.chip || '', rend = rendimientoPron();
  const ligas = S.C.filter(c => S.P.some(p => p.c === c.c && !fin(p) && p.f >= HOY));
  const sel = D.L.find(p => p.id === S.ui.dest) || D.L[0], unDia = D.dias && D.dias.length === 1, esHoy = unDia && new Date(D.dias[0] + 'T12:00:00').toDateString() === new Date().toDateString();
  const hora = f => unDia ? hhmm(f) : new Date(f).toLocaleDateString(LOC(), {weekday: 'short', day: 'numeric'}) + '<br>' + hhmm(f);
  return `<div class="home">
  <section class="hero2 h-hero"><div class="art">${heroArte()}</div><div class="hc"><h1><span class="nw">Analiza <span class="d">·</span></span> <span class="nw">Simula <span class="d">·</span></span> <span class="nw">Evalúa <span class="d">·</span></span> <span class="nw">Mejora</span></h1>
   <p>Estadísticas reales, simulaciones históricas y análisis de rendimiento para tomar mejores decisiones. No es una casa de apuestas y no garantiza resultados.</p>
   <div class="feats"><a href="#simulador">${ic('target', 34)}<span>${Lg('Simulador<br>histórico', 'Historical<br>simulator')}</span></a><a href="#mercados">${ic('layers', 34)}<span>${Lg('Múltiples<br>mercados', 'Multiple<br>markets')}</span></a><a href="#analisis">${ic('bars', 34)}<span>${Lg('Rendimiento<br>y ROI', 'Performance<br>and ROI')}</span></a><a href="#analizador">${ic('cpu', 34)}<span>${Lg('Modelo<br>estadístico', 'Statistical<br>model')}</span></a></div></div></section>
  ${arquitectura()}
  <nav class="qicons h-icons" aria-label="Accesos"><a href="#partidos">${ic('ball', 26)}Partidos</a><a href="#simulador">${ic('target', 26)}Simulador</a><a href="#estadisticas">${ic('bars', 26)}Estadísticas</a><a href="#competiciones">${ic('trophy', 26)}Ligas</a></nav>
  <div class="chips h-chips" role="group" aria-label="Filtrar por liga"><button class="chip" data-chip="" aria-pressed="${!chip}">${ic('fire', 18)} Destacados</button>${ligas.map(c => `<button class="chip" data-chip="${c.c}" aria-pressed="${chip === c.c}">${compIco(c)} ${esc(c.n)}</button>`).join('')}<a class="chip" href="#competiciones" style="text-decoration:none">+ Ligas</a></div>
  <section class="pan h-lista"><div class="ph"><h2>Partidos destacados ${esHoy ? 'de hoy' : 'próximos'} (${D.L.length})</h2><button class="lnk" data-vertodos="1">Ver todos ${ic('arrow', 14)}</button></div>
   <p class="nota" style="margin:0 0 8px">${D.dias ? (esHoy ? '' : (unDia ? fecha(D.dias[0] + 'T12:00:00Z') : 'Del ' + fecha(D.dias[0] + 'T12:00:00Z') + ' al ' + fecha(D.dias.at(-1) + 'T12:00:00Z')) + '. ') : ''}Ordenados por relevancia deportiva (puntos por partido de ambos equipos × peso de la liga). Tocá uno para analizarlo.</p>
   ${D.L.length ? `<div class="drows">${D.L.map(p => { const C = comp(p.c); return `<button class="drow" data-dest="${p.id}" aria-pressed="${sel && sel.id === p.id}"><span class="dm"><span class="dc">${compIco(C)}<small>${esc(C.n)}</small></span><span class="dh">${hora(p.f)}</span></span><span class="de">${crest(p.l)}<span>${nom(p.l)}</span></span><span class="dvs">VS</span><span class="de">${crest(p.v)}<span>${nom(p.v)}</span></span>${ic('bars', 16)}</button>`; }).join('')}</div>` : '<div class="vacio">No hay partidos próximos en los datos descargados.</div>'}</section>
  ${analisisMini(sel)}
  <div class="abajo">${simRapido()}${tuRendimiento()}${resumenMercado()}</div>
  <div class="h-extra"><div class="kpis"><div class="kpi"><span>Partidos reales analizables</span><b>${finz.length.toLocaleString(LOC())}</b></div><div class="kpi"><span>Competiciones</span><b>${S.C.length}</b></div>
   <div class="kpi"><span>Próximos partidos</span><b>${S.P.filter(p => !fin(p) && p.f >= HOY).length}</b></div><div class="kpi"><span>Mis pronósticos</span><b>${S.pron.length}</b></div><div class="kpi"><span>Rendimiento de pronósticos</span><b class="${cls(rend.neto)}">${rend.inv ? sg(rend.neto) + MON : '—'}</b></div></div>
   <h2>¿Cómo funciona?</h2><div class="grid">${[['1', 'Elegí 5, 10, 20, 50 o 100 partidos', 'Históricos para practicar a ciegas o próximos para registrar tu pronóstico.'], ['2', 'Pronosticá', '1X2 o doble oportunidad, con o sin estadísticas (modo intuitivo o analítico).'], ['3', 'Revelá y medí', 'Aciertos, rendimiento y riesgo, comparado con estrategias automáticas.']].map(([n, t, d]) => `<div class="card"><b class="grad" style="font:800 28px Montserrat,Inter,sans-serif">${n}</b><h3 style="margin:4px 0">${t}</h3><p class="sub" style="margin:0">${d}</p></div>`).join('')}</div>
   <h2>Ligas</h2><div class="grid">${S.C.map(compCard).join('')}</div>
   <p class="sub" style="margin-top:18px">Las simulaciones no son recomendaciones de apuestas. Una muestra de 10 o 20 partidos no demuestra que un método funcione. Escudos: football-data.org.</p></div></div>`;
};
V.mercados = () => {
  const F = S.P.filter(fin), pc2 = (a, n) => n ? nf(100 * a / n, 1) + '%' : '—';
  const si = '<span class="pos">sí</span>', no = '<span class="neu">no</span>';
  const M = [['Resultado final 1X2', si, si, '<span class="pos">sí, referencia (The Odds API)</span>', si], ['Doble oportunidad 1X / X2 / 12', si, si, 'solo estimada (modo demostración)', si], ['Más / menos de 2,5 goles', si, si, no, 'próximamente'], ['Ambos marcan', si, si, no, 'próximamente'], ['Goles en el primer tiempo', si, no, no, no], ['Córners', no, no, no, no], ['Tarjetas', no, no, no, no], ['Hándicap, marcador exacto, primer gol', 'parcial', no, no, no]];
  return `<h1>Mercados</h1><p class="sub">Qué mercados se pueden analizar hoy y con qué datos. Nada de esta tabla se completa con datos inventados.</p>
  <div class="scroll"><table class="t stack"><thead><tr><th>Mercado</th><th>Resultados históricos</th><th>Probabilidad del modelo</th><th>Cuota real</th><th>Se elige en la jugada</th></tr></thead><tbody>${M.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <h2>Frecuencia real por liga</h2><p class="sub">Porcentaje de partidos finalizados en la base (temporadas 2024 a 2026) en que se cumplió cada mercado.</p>
  <div class="scroll"><table class="t stack"><thead><tr><th>Competición</th><th>Partidos</th><th>Gana local</th><th>Empate</th><th>Gana visitante</th><th>1X</th><th>X2</th><th>+2,5 goles</th><th>Ambos marcan</th></tr></thead><tbody>
  ${S.C.map(c => { const L = F.filter(p => p.c === c.c), n = L.length; return `<tr><td>${compIco(c)} ${esc(c.n)}</td><td>${n}</td><td>${pc2(L.filter(p => p.gl > p.gv).length, n)}</td><td>${pc2(L.filter(p => p.gl === p.gv).length, n)}</td><td>${pc2(L.filter(p => p.gl < p.gv).length, n)}</td><td>${pc2(L.filter(p => p.gl >= p.gv).length, n)}</td><td>${pc2(L.filter(p => p.gl <= p.gv).length, n)}</td><td>${pc2(L.filter(p => p.gl + p.gv > 2).length, n)}</td><td>${pc2(L.filter(p => p.gl > 0 && p.gv > 0).length, n)}</td></tr>`; }).join('')}</tbody></table></div>
  ${cuotasRef()}`;
};
function registrarJugada() {
  const ps = S.P.filter(p => S.sel.has(p.id) && fin(p) && S.intu[p.id]); if (!ps.length) return;
  const r = simular(ps, p => S.intu[p.id]);
  S.hist.push({f: new Date().toISOString(), n: ps.length, picks: ps.map(p => { const c = cuota(p, S.intu[p.id]); return [S.intu[p.id], gana(S.intu[p.id], p) ? 1 : 0, c ? +c.v.toFixed(3) : null, p.c, p.id]; }), neto: r.neto, est: r.est, mon: S.cfg.moneda, inv: r.inv, est: r.est, modo: S.cfg.modoJuego});
  S.hist = S.hist.slice(-300);
}
const NAVTOP = [['inicio', 'Inicio', 'home'], ['partidos', 'Partidos', 'ball'], ['simulador', 'Simulador', 'target'], ['estadisticas', 'Estadísticas', 'bars'], ['analisis', 'Mis análisis', 'doc']];
const NAVSIDE = [['portada', 'AnalyticData', 'layers'], ['inicio', 'Inicio', 'home'], ['buscar', 'Buscar', 'search'], ['partidos', 'Partidos', 'ball'], ['calendario', 'Calendario', 'cal'], ['competiciones', 'Ligas y países', 'trophy'], ['selecciones', 'Selecciones', 'globe'], ['analizador', 'Analizar partido', 'compare'], ['estadisticas', 'Estadísticas', 'bars'], ['simulador', 'Simulador histórico', 'target'], ['desafio', 'Desafío del finde', 'trophy'], ['analisis', 'Mis análisis', 'layers'], ['rendimiento', 'Mi rendimiento', 'chart'], ['mercados', 'Mercados', 'grid'], ['perfil', 'Perfil y ajustes', 'cog'], ['planes', 'Suscripciones', 'star'], ['ayuda', 'Ayuda', 'info']];
const NAVTAB = [['inicio', 'Inicio', 'home'], ['envivo', 'En vivo', 'play'], ['partidos', 'Partidos', 'ball'], ['competiciones', 'Ligas', 'trophy'], ['simulador', 'Simulador', 'target'], ['analisis', 'Mis análisis', 'doc']];   /* orden del boceto de FAVIO (P2, 2026-12-04) */
function armarMarco() {
  $('#menu').innerHTML = NAVTOP.map(([h, t, i]) => `<a href="#${h}">${ic(i, 20)}<span>${t}</span></a>`).join('');
  $('#side').innerHTML = `<nav data-nav aria-label="Secciones" style="display:flex;flex-direction:column;gap:3px">${NAVSIDE.map(([h, t, i]) => `<a class="it" href="#${h}">${ic(i, 20)}<span>${t}</span></a>`).join('')}</nav><hr>
   <div class="plan"><b>${ic('star', 18)} Plan actual: Gratis</b><p>Prototipo: todas las funciones están habilitadas. Todavía no hay planes pagos ni cobros.</p></div>`;
  $('#tabbar').innerHTML = NAVTAB.map(([h, t, i]) => `<a href="#${h}">${ic(i, 22)}<span>${t}</span></a>`).join('');
}
const cerrarMenu = () => { $('#side').classList.remove('open'); $('#velo').hidden = true; $('#btnMenu').setAttribute('aria-expanded', 'false'); };

/* ---------- dashboard personal, calendario, planes y ayuda ---------- */
function wilson(g, n) { if (!n) return null; const z = 1.96, c = (g + z * z / 2) / (n + z * z), m = z * Math.sqrt(g * (n - g) / n + z * z / 4) / (n + z * z); return [Math.max(0, c - m), Math.min(1, c + m)]; }
function agregado(L) {
  const n = L.length, g = L.filter(x => x.ok).length, C = L.filter(x => x.c), pc = C.length, pb = C.reduce((s, x) => s + (x.ok ? x.c : 0), 0);
  let rg = 0, rp = 0, mg = 0, mp = 0; for (const x of L) { if (x.ok) { rg++; rp = 0; } else { rp++; rg = 0; } mg = Math.max(mg, rg); mp = Math.max(mp, rp); }
  return {n, g, e: n - g, pct: n ? 100 * g / n : null, w: wilson(g, n), pc, pb, pn: pb - pc, roi: pc ? 100 * (pb - pc) / pc : null, mg, mp};
}
const pctTxt = a => a.pct == null ? '—' : `${nf(a.pct, 1)}% <small class="sub">(${nf(100 * a.w[0], 0)}–${nf(100 * a.w[1], 0)}%)</small>`;
function filaAgg(t, a) { return `<tr><td>${t}</td><td>${a.n}</td><td class="pos">${a.g}</td><td class="neg">${a.e}</td><td>${pctTxt(a)}</td><td>${a.pc || '—'}</td><td>${a.pc ? nf(a.pb) : '—'}</td><td class="${cls(a.pc ? a.pn : null)}">${a.pc ? sg(a.pn) : '—'}</td><td class="${cls(a.roi)}">${a.roi == null ? '—' : sg(a.roi, 1) + '%'}</td></tr>`; }
const CAB_AGG = '<thead><tr><th>Grupo</th><th>Pronósticos</th><th>Aciertos</th><th>Errores</th><th>% aciertos (rango 95%)</th><th>Puntos comprometidos</th><th>Puntos brutos</th><th>Puntos netos</th><th>Rendimiento</th></tr></thead>';
function historialHtml() {
  if (!S.hist.length) return '';
  return `<h2>Historial de simulaciones</h2><div class="scroll"><table class="t stack"><thead><tr><th>Fecha</th><th>Partidos</th><th>Modalidad</th><th>Aciertos</th><th>% aciertos</th><th>Resultado virtual</th></tr></thead><tbody>${[...S.hist].reverse().map(h => { const g = h.picks.filter(x => x[1]).length;
    return `<tr><td>${fecha(h.f, true)}</td><td>${h.picks.length}</td><td>${h.modo === 'intuitiva' ? 'Intuitiva' : 'Analítica'}</td><td>${g}</td><td>${nf(100 * g / h.picks.length, 1)}%</td><td class="${cls(h.neto)}">${h.neto == null ? 'no calculable' : sg(h.neto) + ' ' + (h.mon || 'USD') + (h.est ? ' *' : '')}</td></tr>`; }).join('')}</tbody></table></div>${S.hist.some(h => h.est) ? '<p class="nota">* con cuotas simuladas (modo demostración).</p>' : ''}`;
}
V.rendimiento = () => {
  const per = S.ui.per2 || 'todo', liga = S.ui.liga2 || '', merc = S.ui.merc2 || '';
  const desde = per === '7' ? Date.now() - 7 * 864e5 : per === '30' ? Date.now() - 30 * 864e5 : 0;
  const H = S.hist.filter(h => +new Date(h.f) >= desde);
  const P = H.flatMap(h => h.picks.map(x => ({sel: x[0], ok: !!x[1], c: x[2] ?? null, comp: x[3] ?? null, modo: h.modo || 'analitica', f: h.f}))).filter(x => (!liga || x.comp === liga) && (!merc || GRUPO(x.sel) === merc));
  const A = agregado(P), k = (t, v, c = '', sub = '') => `<div class="kpi"><span>${t}</span><b class="${c}">${v}</b>${sub ? `<small class="sub" style="display:block">${sub}</small>` : ''}</div>`;
  const sel = (key, val, ops) => `<select data-dash="${key}">${ops.map(([v, t]) => `<option value="${v}" ${val === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  let ac = 0, tot = 0; const curva = H.map((h, i) => { ac += h.picks.filter(x => x[1]).length; tot += h.picks.length; return {y: 100 * ac / tot, t: `Jugada ${i + 1} (${fecha(h.f)}): ${nf(100 * ac / tot, 0)}% acumulado`}; });
  const grupos = (fn, nombres) => [...new Set(P.map(fn))].filter(x => x != null).map(g => filaAgg(nombres(g), agregado(P.filter(x => fn(x) === g)))).join('');
  return `<h1>Mi rendimiento</h1><p class="sub">Tus jugadas reveladas del simulador a ciegas. Los porcentajes llevan un rango de incertidumbre del 95%: con pocos partidos el rango es amplio y la conclusión es débil. Rendimiento pasado no garantiza resultados futuros.</p>
  <div class="filtros"><label>Período${sel('per2', per, [['todo', 'Todo'], ['30', 'Últimos 30 días'], ['7', 'Últimos 7 días']])}</label><label>Liga${sel('liga2', liga, [['', 'Todas'], ...S.C.map(c => [c.c, c.n])])}</label><label>Mercado${sel('merc2', merc, [['', 'Todos'], ...Object.entries(GRUPO_N)])}</label></div>
  ${!P.length ? '<div class="vacio">Todavía no hay jugadas reveladas con estos filtros. Probá el <a href="#inicio">simulador rápido</a>.</div>' : `
  <div class="kpis">${k('Pronósticos', A.n)}${k('Aciertos', A.g, 'pos')}${k('Errores', A.e, A.e ? 'neg' : 'neu')}${k('% aciertos', A.pct == null ? '—' : nf(A.pct, 1) + '%', '', A.w ? `rango 95%: ${nf(100 * A.w[0], 0)} a ${nf(100 * A.w[1], 0)}%` : '')}${k('% errores', A.pct == null ? '—' : nf(100 - A.pct, 1) + '%')}
   ${k('Puntos comprometidos', A.pc || '—')}${k('Puntos brutos', A.pc ? nf(A.pb) : '—')}${k('Puntos netos', A.pc ? sg(A.pn) : '—', cls(A.pc ? A.pn : null))}${k('Rendimiento (ROI virtual)', A.roi == null ? 'no calculable' : sg(A.roi, 1) + '%', cls(A.roi))}${k('Racha + / −', A.mg + ' / ' + A.mp)}</div>
  ${A.pc ? '' : '<p class="nota">Puntos y ROI necesitan cuotas. No hay cuotas reales conectadas; activá el modo demostración en Perfil para verlos con cuotas simuladas (rotuladas).</p>'}
  <p class="nota">Puntos: cada selección compromete 1 punto; si acertás sumás la cuota como puntos brutos (cuota 2,00 = 2 puntos brutos, 1 neto); si fallás perdés el punto. ROI = puntos netos / puntos comprometidos × 100.</p>
  <div class="vs" style="margin-top:12px"><section class="pan"><h2>Evolución</h2>${H.length > 1 ? lineas([{c: COL.l, pts: curva}], {yMax: 100, h: 150, yfmt: v => v + '%', xLab: '% de aciertos acumulado por jugada', aria: 'Evolución del porcentaje de aciertos'}) : '<p class="nota">La curva aparece desde la segunda jugada.</p>'}</section>
  <section class="pan"><h2>Intuición vs análisis</h2><div class="scroll"><table class="t stack">${CAB_AGG}<tbody>${filaAgg('Modalidad intuitiva', agregado(P.filter(x => x.modo === 'intuitiva')))}${filaAgg('Modalidad analítica', agregado(P.filter(x => x.modo !== 'intuitiva')))}</tbody></table></div><p class="nota">Si los rangos se superponen, todavía no se puede decir que una modalidad sea mejor.</p></section></div>
  <h2>Por mercado</h2><div class="scroll"><table class="t stack">${CAB_AGG}<tbody>${grupos(x => GRUPO(x.sel), g => GRUPO_N[g])}</tbody></table></div>
  <h2>Por liga</h2><div class="scroll"><table class="t stack">${CAB_AGG}<tbody>${grupos(x => x.comp, c => `${compIco(comp(c))} ${esc(comp(c).n)}`)}</tbody></table></div>
  <h2>Por período</h2><div class="scroll"><table class="t stack">${CAB_AGG}<tbody>${[['Últimos 7 días', 7], ['Últimos 30 días', 30], ['Todo', 1e5]].map(([t, d]) => filaAgg(t, agregado(P.filter(x => +new Date(x.f) >= Date.now() - d * 864e5)))).join('')}</tbody></table></div>`}
  ${historialHtml()}
  <p class="nota" style="margin-top:14px">Córners y tarjetas no aparecen porque todavía no hay datos confiables de esos mercados.</p>`;
};
V.calendario = () => {
  const c = S.filtro.calc || '', L = S.P.filter(p => !fin(p) && p.f >= HOY && (!c || p.c === c) && enVentana(p, S.filtro.vent)).sort((a, b) => a.f.localeCompare(b.f)).slice(0, 150);
  const dias = [...new Set(L.map(p => new Date(p.f).toDateString()))];
  return `<h1>Calendario</h1><p class="sub">Próximos partidos de las ${S.C.length} competiciones con probabilidades propias, en tu hora local. Tocá uno para ver su análisis.</p><p class="nota"><a href="#hoy">Ver la agenda del día con todas las ligas</a></p>
  <div class="chips" role="group" aria-label="Liga"><button class="chip" data-calc="" aria-pressed="${!c}">Todas</button>${S.C.map(x => `<button class="chip" data-calc="${x.c}" aria-pressed="${c === x.c}">${compIco(x)} ${esc(x.n)}</button>`).join('')}</div>${chipsVentana()}
  ${L.length ? '' : '<div class="vacio">No hay partidos en este período. Probá con una ventana más larga.</div>'}${dias.map(d => { const ps = L.filter(p => new Date(p.f).toDateString() === d); return `<h2>${esc(cuando(ps[0].f).split(/ ·| \d/)[0] === 'Hoy' ? 'Hoy' : new Date(ps[0].f).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}))} <small class="sub">(${ps.length})</small></h2>
   <div class="drows">${ps.map(p => { const C = comp(p.c); return `<a class="drow" href="#partido-${p.id}" style="text-decoration:none"><span class="dm"><span class="dc">${compIco(C)}<small>${esc(C.n)}</small></span><span class="dh">${hhmm(p.f)}</span></span><span class="de">${crest(p.l)}<span>${nom(p.l)}</span></span><span class="dvs">VS</span><span class="de">${crest(p.v)}<span>${nom(p.v)}</span></span>${ic('bars', 16)}</a>`; }).join('')}</div>`; }).join('') || '<div class="vacio">Sin partidos próximos en los datos.</div>'}`;
};
V.planes = () => `<h1>Suscripciones</h1><div class="aviso"><b>Hoy AnalyticData es un prototipo gratuito.</b> No hay planes pagos, no se cobra nada y no se piden datos de tarjeta.</div>
  <div class="grid" style="margin-top:12px"><section class="pan"><h2>Gratis <small>(actual)</small></h2><ul class="res"><li>${ic('check', 16)}<span>Simulador a ciegas de 5 a 100 partidos</span></li><li>${ic('check', 16)}<span>Análisis de partido con modelo estadístico</span></li><li>${ic('check', 16)}<span>Dashboard personal guardado en este navegador</span></li></ul></section>
  <section class="pan"><h2>Pro <small>(propuesta, sin precio confirmado)</small></h2><ul class="res"><li>${ic('info', 16)}<span>Cuotas reales y mercados de córners y tarjetas (cuando se contrate un proveedor)</span></li><li>${ic('info', 16)}<span>Historial en la nube y varios dispositivos</span></li><li>${ic('info', 16)}<span>Estadísticas avanzadas y alertas</span></li></ul><button class="btn" disabled>No disponible todavía</button></section></div>
  <h2>Escenario comercial de referencia</h2><p class="sub">Del documento maestro, sin validar: 10.000 usuarios × 2% de conversión = 200 suscriptores × USD 9,99 ≈ USD 1.998 por mes, antes de costos de datos, comisiones de pago e impuestos. La viabilidad la estudia otra línea de trabajo.</p>
  <p class="nota">AnalyticData no es una casa de apuestas: no recibe apuestas, no administra dinero de juego y no paga premios.</p><div class="x-resto" style="margin-top:16px"><section class="pan" id="p-planes"><h2>${Lg('Planes y suscripciones', 'Plans and subscriptions')}</h2><p class="sub">${Lg('Hoy todo es un prototipo gratuito: no se cobra nada ni se piden datos de pago. Los precios se definen más adelante.', 'Everything is a free prototype today: nothing is charged and no payment details are requested. Prices will be defined later.')}</p>
   <div class="pplanes">${[['AD Analytics', 'p-analytics', Lg('Un producto', 'One product')], ['AD Tactical', 'p-tactical', Lg('Un producto', 'One product')], ['AD Creator Studio', 'p-creator', Lg('Un producto', 'One product')], [Lg('Combinado de dos', 'Any two'), 'p-combo', Lg('Elegí dos productos', 'Pick two products')], [Lg('Acceso completo', 'Full access'), 'p-full', Lg('Los tres productos', 'All three products')]].map(([t, c, s]) => `<div class="pplan ${c}"><b>${t}</b><small>${s}</small><span>${Lg('Precio a definir', 'Price to be defined')}</span></div>`).join('')}</div>
   <p class="nota">${Lg('Cada plan va a tener permisos, funciones y límites de consumo propios, administrables desde el panel.', 'Each plan will have its own permissions, features and usage limits, managed from the admin panel.')}</p></section></div>`;
V.ayuda = () => `<h1>Ayuda</h1>${[
  ['¿Qué es AnalyticData?', 'Una plataforma de estadística deportiva para analizar partidos, simular decisiones con partidos pasados y medir qué tan bien pronosticás. No es una casa de apuestas y no garantiza resultados.'],
  ['¿Cómo funciona el simulador a ciegas?', 'Elegís 5, 10, 20, 50 o 100 partidos que ya se jugaron, sin ver el resultado. Pronosticás cada uno (por intuición o mirando estadísticas anteriores al partido) y tocás Revelar. Ahí ves aciertos, puntos y tu rendimiento con unidades virtuales (10 por partido o un capital repartido). Es práctica: no hay dinero real.'],
  ['¿Por qué no puedo cambiar una elección después de revelar?', 'Para que el resultado mida tu decisión real, sin corregirla sabiendo el final.'],
  ['¿Qué diferencia hay entre % de aciertos y rendimiento?', 'El % de aciertos cuenta cuántas acertaste. El rendimiento (ROI) depende de las cuotas: podés acertar mucho con cuotas bajas y aun así perder.'],
  ['¿Cómo se calculan los puntos?', 'Cada selección compromete 1 punto. Si acertás, sumás la cuota como puntos brutos (cuota 2,00 = 2 puntos brutos y 1 neto). Si fallás, perdés el punto.'],
  ['¿Qué significa "—" en una cuota?', 'Que no hay una cuota real conectada para ese mercado. En modo demostración aparece una cuota simulada con asterisco, calculada con el modelo: no es la cuota de una casa.'],
  ['¿De dónde salen los datos?', 'Resultados y calendario de la base del modelo: football-data.org (10 competiciones). Agenda del día, en vivo, estadísticas y cuotas: API-Football. Escudos: football-data.org y API-Football. Banderas: flag-icons (licencia MIT). Probabilidades: modelo propio preliminar que solo usa partidos anteriores.'],
  ['¿Dónde se guardan mis datos?', 'Las preferencias se guardan en este navegador. Si ingresás con tu cuenta, tu diario de análisis también se guarda en el servidor.']].map(([q, a]) => `<details class="om" style="margin:8px 0"><summary>${ic('info', 16)} ${q}</summary><div style="font-size:14px">${a}</div></details>`).join('')}`;

/* ---------- enrutador y eventos ---------- */
function render() {
  const h = (location.hash.slice(1) || 'portada'), [v, arg] = h.split(/-(.+)/);
  const fn = V[v] || V.inicio;
  const MENU = {registro: 'analisis', estrategias: 'analisis', fuentes: 'estadisticas', modelos: 'estadisticas', motor: 'estadisticas', buscar: 'inicio', cuenta: 'inicio', panel: 'inicio', portada: 'inicio', tactical: 'inicio', creator: 'inicio', seleccion: 'estadisticas', confederacion: 'estadisticas', internacionales: 'estadisticas', ligas: 'partidos', favoritos: 'partidos', envivo: 'partidos', hoy: 'partidos', jugar: 'simulador', partido: 'partidos', calendario: 'partidos', planes: 'perfil', ayuda: 'perfil', mercados: 'estadisticas', equipo: 'estadisticas', equipos: 'estadisticas', competicion: 'estadisticas', competiciones: 'estadisticas', intuicion: 'analisis', pronosticos: 'analisis', rendimiento: 'analisis', configuracion: 'perfil'};
  const SIDE = {seleccion: 'selecciones', confederacion: 'selecciones', internacionales: 'selecciones', competicion: 'competiciones', partido: 'partidos', equipo: 'estadisticas', equipos: 'estadisticas'};
  document.querySelectorAll('[data-nav]').forEach(n => { const hs = [...n.querySelectorAll('a')].map(a => a.getAttribute('href').slice(1)), k = [v, SIDE[v], MENU[v]].find(x => x && hs.includes(x));
    n.querySelectorAll('a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href').slice(1) === k ? 'page' : 'false')); });
  if (!FLAG.monedaReal && S.cfg.moneda !== 'U') { S.cfg.moneda = 'U'; S.cfg.stake = 1; S.cfg.capital = 100; }
  MON = S.cfg.moneda === 'U' ? ' u.' : ' ' + (S.cfg.moneda || 'USD');
  if (PRODR[v] && S.cfg.sesion) { const R = (S.cfg.recientes ||= []), t = {analytics: 'AD Analytics', tactical: 'AD Tactical', creator: 'AD Creator Studio'}[PRODR[v]] + ' · ' + (v === 'partido' ? 'partido' : v); if (!R[0] || R[0][0] !== h) R.unshift([h, t, new Date().toISOString()]); R.length = Math.min(R.length, 10); }
  document.body.classList.toggle('sin-anim', !!S.cfg.sinAnim); document.body.classList.toggle('corp', CORP.includes(v));
  /* administración: nada se dibuja hasta que el servidor confirme el rol (admin-centro.js define ADX.accesoAdmin) */
  const GA = v === 'admin' ? (window.ADX && window.ADX.accesoAdmin) : null, bloq = v === 'admin' ? (GA ? GA.bloqueo() : '<div class="acx-verif" data-acx-verif="1" role="status"><p>Verificando tu acceso…</p></div>') : null;
  $('#app').innerHTML = bloq || fn(arg); if (S.cfg.sinAnim || matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('#app svg').forEach(s => s.pauseAnimations && s.pauseAnimations());
  $('#btnModo').innerHTML = '<i class="modo-pt" aria-hidden="true"></i><span class="modo-tx">' + (S.cfg.modo === 'demo' ? '<span class="lg">Modo: </span>DEMOSTRACIÓN' : '<span class="lg">Modo: </span>producción') + '</span>'; $('#btnModo').setAttribute('aria-label', S.cfg.modo === 'demo' ? Lg('Modo: demostración', 'Mode: demo') : Lg('Modo: producción', 'Mode: production')); $('#btnModo').title = S.cfg.modo === 'demo' ? 'Datos de demostración, separados de los de producción' : 'Producción: datos verificados de las fuentes, estadísticas calculadas y estimaciones del modelo, cada una rotulada'; $('#btnModo').classList.toggle('demo', S.cfg.modo === 'demo');
  const b = $('#barraSel'); b.hidden = !S.sel.size || v === 'partidos'; document.body.classList.toggle('con-barra', !b.hidden);
  if (S.sel.size && S.cfg.ciegas && !S.revelado) b.innerHTML = `<span>${S.sel.size} seleccionados · resultados ocultos</span><a class="btn pri" href="#partidos" style="text-decoration:none;display:inline-flex;align-items:center">Ir a la jugada</a>`;
  else if (S.sel.size) { const sel = S.P.filter(p => S.sel.has(p.id)), a = simular(sel, () => '1X'), c = simular(sel, () => 'X2');
    const t = r => r.neto == null ? `${r.g}/${r.sel} aciertos` : `<b style="color:${r.neto > 0 ? '#37c46f' : r.neto < 0 ? '#ff5a6e' : '#9aa3af'}">${sg(r.neto)}${MON}</b>`;
    b.innerHTML = `<span>${S.sel.size} seleccionados · 1X ${t(a)} · X2 ${t(c)}</span><a class="btn pri" href="#partidos" style="text-decoration:none;display:inline-flex;align-items:center">Ver paneles</a>`; }
  if (v === 'simulador') dibujarCapital();
  if (window.ADX && window.ADX.despues) window.ADX.despues(v); /* AD Creator Studio (creator.js) */
  guardar();
}
document.addEventListener('input', e => { const t = e.target; if (!t.dataset || !t.dataset.buscar) return; S.ui.q = t.value; clearTimeout(S._qT); S._qT = setTimeout(() => { const r = document.getElementById('bus-res'); if (r) r.innerHTML = buscarRes(S.ui.q); }, 180); });
/* Al refrescar datos se conserva el scroll y también el foco (y el cursor de un campo de texto), para que quien está
   escribiendo o navegando con teclado no pierda su lugar (V11 P0, QA de anchos). Solo si el foco estaba en #app. */
function focoClave() {
  const a = document.activeElement, app = document.getElementById('app');
  if (!a || a === document.body || !app || !app.contains(a)) return null;
  const q = (x) => (window.CSS && CSS.escape ? CSS.escape(x) : String(x).replace(/["\\]/g, '\\$&'));
  let sel = a.id ? '#' + q(a.id) : '';
  if (!sel) { const d = [...a.attributes].find((x) => x.name.startsWith('data-')); if (d) sel = `${a.tagName.toLowerCase()}[${d.name}="${q(d.value)}"]`; }
  if (!sel) return null;
  let s = null, e = null; try { s = a.selectionStart; e = a.selectionEnd; } catch (_) {}
  return {sel, s, e};
}
function focoVolver(f) {
  if (!f) return;
  let el = null; try { el = document.querySelector(f.sel); } catch (_) { return; }
  if (!el || document.activeElement === el) return;
  try { el.focus({preventScroll: true}); if (f.s != null && el.setSelectionRange) el.setSelectionRange(f.s, f.e); } catch (_) {}
}
function rerender() { const y = scrollY, f = focoClave(); render(); scrollTo(0, y); focoVolver(f); }
addEventListener('hashchange', () => { $('#modal').innerHTML = ''; S.fichaAbierta = null; S.ui.tab = 'general'; cerrarMenu(); render(); scrollTo(0, 0); if (S.ui.irA) { document.getElementById('sec-' + S.ui.irA)?.scrollIntoView(); S.ui.irA = null; } });
$('#btnMenu').addEventListener('click', () => { const o = !$('#side').classList.contains('open'); $('#side').classList.toggle('open', o); $('#velo').hidden = !o; $('#btnMenu').setAttribute('aria-expanded', String(o)); });
$('#velo').addEventListener('click', cerrarMenu);
$('#btnModo').addEventListener('click', () => { S.cfg.modo = S.cfg.modo === 'demo' ? 'real' : 'demo'; rerender(); if (S.fichaAbierta && $('#modal').innerHTML) abrirFicha(S.fichaAbierta); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.importar) { importarDatos(t.files && t.files[0]); t.value = ''; return; }
  if (t.dataset.sel) { const id = +t.dataset.sel; t.checked ? S.sel.add(id) : S.sel.delete(id); rerender(); return; }
  if (t.dataset.f) { S.filtro[t.dataset.f] = t.value; S.filtro.ver = 60; S.filtro.abierto = true; rerender(); const n = document.querySelector(`[data-f="${t.dataset.f}"]`); if (n && t.type === 'search') { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } return; }
  if (t.dataset.sim) { const v = parseFloat(t.value); if (v >= 0) { S.ui.sim[t.dataset.sim] = v; rerender(); const n = document.querySelector(`[data-sim="${t.dataset.sim}"]`); n && n.focus(); } return; }
  if (t.dataset.sus) { S.ui[t.dataset.sus] = t.value; rerender(); return; }
  if (t.dataset.sriv) { S.ui.sriv = t.value; rerender(); return; }
  if (t.dataset.afsel) { AF()[t.dataset.afsel] = t.value; rerender(); return; }
  if (t.dataset.dash) { S.ui[t.dataset.dash] = t.value; rerender(); return; }
  if (t.dataset.an) { S.cfg[t.dataset.an] = +t.value; rerender(); return; }
  if (t.dataset.cfg) { const v = parseFloat(t.value); if (v > 0) { S.cfg[t.dataset.cfg] = v; rerender(); } }
});
document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-ficha],[data-cerrar]'); if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.cerrar !== undefined && (e.target === t)) { $('#modal').innerHTML = ''; S.fichaAbierta = null; return; }
  if (d.ficha) { abrirFicha(d.ficha); return; }
  if (d.rapido) { S.revelado = false; S.filtro.solosel = true; const L = filtrar({...S.filtro, solosel: false}).filter(fin); azar(L, +d.rapido, Date.now() % 1e9 | 0).forEach(p => S.sel.add(p.id)); S.sel = new Set([...S.sel]); rerender(); return; }
  if (d.ultimos) { S.filtro.solosel = true; filtrar({...S.filtro, solosel: false}).filter(fin).slice(-d.ultimos).forEach(p => S.sel.add(p.id)); rerender(); return; }
  if (d.todos) { filtrar().slice(-(+(S.filtro.ver || 60))).forEach(p => S.sel.add(p.id)); rerender(); return; }
  if (d.limpiar) { S.sel.clear(); S.revelado = false; S.filtro.solosel = false; rerender(); return; }
  if (d.revelar) { S.revelado = true; registrarJugada(); rerender(); return; }
  if (d.sconf !== undefined) { S.ui.sconf = d.sconf; rerender(); return; }
  if (d.stipo !== undefined) { S.ui.stipo = d.stipo; rerender(); return; }
  if (d.smas) { S.ui.smas = !S.ui.smas; rerender(); return; }
  if (d.su) { S.ui[d.su] = d.v; rerender(); return; }
  if (d.lang) { S.cfg.lang = d.lang; rerender(); return; }
  if (d.anim) { S.cfg.sinAnim = !S.cfg.sinAnim; rerender(); return; }
  if (d.entrar) { if (!document.getElementById('mayor18')?.checked) { S.ui.falta18 = true; rerender(); return; } S.ui.falta18 = false; S.cfg.mayor18 = true; fanId(); const a = (document.getElementById('aliasDemo')?.value || '').trim().slice(0, 24) || 'Analista'; S.cfg.sesion = {alias: a, demo: true, desde: new Date().toISOString()}; S.cfg.alias = a; location.hash = 'panel'; return; }
  if (d.salir) { delete S.cfg.sesion; guardar(); location.hash = 'portada'; return; }
  if (d.irsec) { document.getElementById(d.irsec)?.scrollIntoView({behavior: 'smooth'}); return; }
  if (d.hpref) { S.cfg[d.hpref] = d.v; rerender(); return; }
  if (d.hvent) { S.filtro.vent = d.hvent; rerender(); return; }
  if (d.fav) { const F = favs(), i = F.indexOf(d.fav); i >= 0 ? F.splice(i, 1) : F.push(d.fav); rerender(); return; }
  if (d.fmov) { const F = favs(), i = F.indexOf(d.fmov), j = i + +d.d; if (i >= 0 && j >= 0 && j < F.length) [F[i], F[j]] = [F[j], F[i]]; rerender(); return; }
  if (d.ordenar) { S.ui.ordenar = !S.ui.ordenar; rerender(); return; }
  if (d.col) { const A = (S.cfg.colap ||= []), i = A.indexOf(d.col); i >= 0 ? A.splice(i, 1) : A.push(d.col); rerender(); return; }
  if (d.dtipo) { S.ui.dtipo = d.dtipo; rerender(); return; }
  if (d.dini) { const [tp] = d.dini.split(':'), W = tp === 'real' ? finde() : findePasado(), ah = new Date().toISOString(); desafios()[d.dini] = {tipo: tp, k: W.k, f: ah, ad: eleccionAD(partidosFinde(W).filter(p => tp === 'practica' || p.f > ah)), yo: [], lim: 5, rev: false}; guardarDes(); rerender(); return; }
  if (d.dpk) { const key = (S.ui.dtipo || 'real') + ':' + ((S.ui.dtipo || 'real') === 'real' ? finde() : findePasado()).k, D = desafios()[key]; if (!D) return; const id = +d.dpk, i = D.yo.findIndex(x => x[0] === id); if (i >= 0 && D.yo[i][1] === d.v) D.yo.splice(i, 1); else if (i >= 0) D.yo[i][1] = d.v; else if (D.yo.length < (D.lim || 5)) D.yo.push([id, d.v]); guardarDes(); rerender(); return; }
  if (d.drev) { const D = desafios()[d.drev]; if (D) { D.rev = true; guardarDes(); } rerender(); return; }
  if (d.dmas) { const D = desafios()[d.dmas]; if (D) { D.lim = (D.lim || 5) + 5; guardarDes(); } rerender(); return; }
  if (d.dbor) { if (!confirm('¿Borrar este desafío? Se pierden tus elecciones.')) return; delete desafios()[d.dbor]; guardarDes(); rerender(); return; }
  if (d.dest) { S.ui.dest = +d.dest; if (innerWidth < 900) { location.hash = 'partido-' + d.dest; return; } rerender(); return; } /* 7-dic: en celular, tocar el partido abre su análisis (pedido de FAVIO) */
  if (d.calc !== undefined) { S.filtro.calc = d.calc; rerender(); return; }
  if (d.mtab) { S.ui.mtab = d.mtab; rerender(); return; }
  if (d.vent !== undefined) { S.filtro.vent = d.vent; if (d.vent && S.filtro.estado === 'FINISHED') S.filtro.estado = ''; S.filtro.solosel = false; S.filtro.ver = 60; rerender(); return; }
  if (d.abrirctx) { S.ui.ctxopen = true; rerender(); document.querySelector('.ctxbox')?.scrollIntoView({behavior: 'smooth'}); return; }
  if (d.gmas !== undefined) { S.ui.gmas = d.gmas === '1'; rerender(); return; }
  if (d.cv) { S.ui.cv = +d.cv; S.ui.ctxopen = true; rerender(); return; }
  if (d.ctxf) { S.ui.ctxf = d.ctxf; S.ui.ctxopen = true; rerender(); return; }
  if (d.af) { AF()[d.af] = d.afv; rerender(); return; }
  if (d.nh) { S.ui.nh = +d.nh; rerender(); return; }
  if (d.tmodo) { S.ui.tmodo = d.tmodo; rerender(); return; }
  if (d.gper) { S.ui.gper = d.gper; rerender(); return; }
  if (d.mcat !== undefined) { S.ui.mcat = +d.mcat; rerender(); return; }
  if (d.met) { S.ui.met = d.met; rerender(); return; }
  if (d.btn) { S.ui.btn = +d.btn; rerender(); return; }
  if (d.tab) { S.ui.tab = d.tab; if ($('#modal').innerHTML && S.fichaAbierta) { const y = $('.modal>div').scrollTop; abrirFicha(S.fichaAbierta); $('.modal>div').scrollTop = y; } else rerender(); return; }
  if (d.qn) { S.ui.qn = +d.qn; rerender(); return; }
  if (d.qcap) { const ars = S.cfg.moneda === 'ARS', k = S.cfg.reparto ? 'capital' : 'stake', st = (S.cfg.reparto ? 10 : 1) * (ars ? 1000 : 1); S.cfg[k] = Math.max(st, Math.round((S.cfg[k] + Math.sign(+d.qcap) * st) / st) * st); rerender(); return; }
  if (d.moneda) { if (d.moneda !== S.cfg.moneda) { const f = d.moneda === 'ARS' ? 1000 : 1 / 1000; S.cfg.capital *= f; S.cfg.stake *= f; S.cfg.moneda = d.moneda; } rerender(); return; }
  if (d.qsim) { if (S.sel.size && S.cfg.ciegas && !S.revelado && !confirm('Tenés una jugada sin revelar. ¿Empezar otra nueva?')) return;
    const desde = new Date(Date.now() - 365 * 864e5).toISOString(), L = S.P.filter(p => fin(p) && p.f >= desde && (!S.filtro.chip || p.c === S.filtro.chip));
    S.sel = new Set(azar(L, S.ui.qn || 10, Date.now() % 1e9 | 0).map(p => p.id)); S.intu = {}; S.revelado = false; S.cfg.ciegas = true; S.filtro.solosel = true; location.hash = 'partidos'; return; }
  if (d.vertodos) { S.filtro = {estado: 'PROX', comp: S.filtro.chip || ''}; location.hash = 'partidos'; return; }
  if (d.scapa) { S.ui.scapa = d.scapa; rerender(); return; }
  if (d.solosel) { S.filtro.solosel = d.solosel === '1'; S.filtro.ver = 60; rerender(); return; }
  if (d.simpartido) { if (S.revelado) { S.sel.clear(); S.intu = {}; S.revelado = false; } S.sel.add(+d.simpartido); S.cfg.ciegas = true; S.filtro.solosel = true; location.hash = 'partidos'; if ($('#modal').innerHTML) { $('#modal').innerHTML = ''; S.fichaAbierta = null; render(); } return; }
  if (d.nueva) { S.sel.clear(); for (const k in S.intu) delete S.intu[k]; S.revelado = false; S.filtro.solosel = false; rerender(); scrollTo(0, 0); return; }
  if (d.chip !== undefined) { S.filtro.chip = d.chip; rerender(); return; }
  if (d.fchip !== undefined) { S.filtro.comp = d.fchip; S.filtro.solosel = false; S.filtro.ver = 60; rerender(); return; }
  if (d.modojuego) { S.cfg.modoJuego = d.modojuego; rerender(); return; }
  if (d.reparto) { S.cfg.reparto = d.reparto === '1'; rerender(); return; }
  if (d.ciegas) { if (d.ciegas === '0' && S.cfg.ciegas && !S.revelado && S.sel.size) { if (!confirm('Ver los resultados revela tu jugada actual y la registra tal como está. ¿Seguir?')) return; S.revelado = true; registrarJugada(); }
    S.cfg.ciegas = d.ciegas === '1'; rerender(); return; }
  if (d.vermas) { S.filtro.ver = (+(S.filtro.ver || 60)) + 60; rerender(); return; }
  if (d.dash) return;
  if (d.modalidad) { S.cfg.modalidad = d.modalidad; rerender(); return; }
  if (d.pick) { const id = +d.pick; if (S.revelado && S.sel.has(id) && S.cfg.ciegas) { alert('Esta jugada ya fue revelada: las elecciones no se pueden cambiar. Empezá una nueva jugada.'); return; } if (!d.v || S.intu[id] === d.v) delete S.intu[id]; else { S.intu[id] = d.v; S.sel.add(id); } rerender(); return; }
  if (d.simsel) { S.cfg.simSel = d.simsel === '1'; rerender(); return; }
  if (d.cargarmuestra) { S.sel = new Set(muestraDistribuida(100).map(p => p.id)); location.hash = 'partidos'; return; }
  if (d.modo) { S.cfg.modo = d.modo; rerender(); return; }
  if (d.cuota) { S.cfg.cuota = d.cuota; rerender(); return; }
  if (d.exportar) { exportarDatos(); return; }
  if (d.fgsave) { const f = {}; CLAVES_F.forEach(k => { if (S.filtro[k]) f[k] = S.filtro[k]; }); const G = (S.cfg.filtrosG ||= []); const n = resumenFiltro(f); if (!G.some(g => g.n === n)) G.push({n, f, creado: new Date().toISOString()}); if (G.length > 12) G.shift(); rerender(); return; }
  if (d.fgapl !== undefined) { const g = (S.cfg.filtrosG || [])[+d.fgapl]; if (g) { CLAVES_F.forEach(k => delete S.filtro[k]); Object.assign(S.filtro, g.f, {solosel: false, abierto: true, ver: 60}); if (!g.f.estado) S.filtro.estado = ''; location.hash === '#partidos' ? rerender() : (location.hash = '#partidos'); } return; }
  if (d.fgdel !== undefined) { (S.cfg.filtrosG || []).splice(+d.fgdel, 1); rerender(); return; }
  if (d.mdir) { const [k, v] = d.mdir.split('|'); if (v) { S.ui[k] = v; rerender(); } return; }
  if (d.irpart) { const [a, b, c] = d.irpart.split('|'); CLAVES_F.forEach(k => delete S.filtro[k]); Object.assign(S.filtro, {desde: a, hasta: b, comp: c || '', estado: '', solosel: false, abierto: true, ver: 60}); location.hash = '#partidos'; return; }
  if (d.borrar) { S.sel.clear(); S.intu = {}; rerender(); return; }
  if (d.per || d.amb) { if (d.per) UI.per = d.per; if (d.amb) UI.amb = d.amb; if ($('#modal').innerHTML && S.fichaAbierta) { const y = $('.modal>div').scrollTop; abrirFicha(S.fichaAbierta); $('.modal>div').scrollTop = y; } else rerender(); return; }
  if (d.pron) { const p = S.byId.get(+d.pron); if (!p || S.pron.some(x => x.id === p.id)) return; const c = cuota(p, d.v);
    S.pron.push({id: p.id, sel: d.v, creado: new Date().toISOString(), prob: prob(p, d.v), cuota: c && !c.est ? c.v : null, bk: c && !c.est ? c.bk : null, stake: S.cfg.stake,
      just: p.m ? `Modelo preliminar: ${d.v} ${nf(100 * prob(p, d.v), 0)}%` : 'Sin probabilidad del modelo'}); rerender(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').innerHTML) { $('#modal').innerHTML = ''; S.fichaAbierta = null; } });

/* ---------- carga ---------- */
Promise.all(['data/partidos.json', 'data/catalogo.json', 'data/cobertura.json'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); })))
 .then(([P, K, cob]) => {
  armarMarco(); S.P = P.partidos; S.gen = P.generado; S.byId = new Map(S.P.map(p => [p.id, p])); S.E = K.equipos; S.C = K.competiciones; S.CC = Object.fromEntries(S.C.map(c => [c.c, c])); S.cob = cob;
  for (const id of [...S.sel]) if (!S.byId.has(id)) S.sel.delete(id);
  aplicarCombinado(); aplicarCL();
  render();
  /* banderas: las simples vienen en la lista; las de dibujo pesado (escudos) son un archivo cada una y se bajan solo si se ven */
  fetch('data/banderas_lista.json').then(r => r.json()).then(F => { for (const c of F.sueltas) F.svg[c] = `<img src="data/banderas/${c}.svg" alt="" loading="lazy" style="width:100%;height:100%;display:block;object-fit:cover">`; S.F = F; rerender(); }).catch(() => {});
  fetch('data/cuotas.json').then(r => r.json()).then(d => { aplicarCuotas(d); rerender(); }).catch(() => { S.CU = {eventos: [], error: true}; });
 }).catch(err => { $('#app').innerHTML = `<div class="vacio">No se pudieron cargar los datos (${esc(err.message)}).</div>`; });
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('ctxbox')) S.ui.ctxopen = e.target.open; }, true);
/* control de calidad automático (?qa=1): revisa desbordes y botones chicos en todas las pantallas */
function qaRun() {
  const R = ['portada', 'portada-productos', 'empresa', 'empresa-contacto', 'tactical', 'creator', 'cuenta', 'cuenta-registro', 'panel', 'inicio', 'partidos', 'calendario', 'competiciones', 'competicion-PL', 'simulador', 'analisis', 'rendimiento', 'mercados', 'estadisticas', 'perfil', 'logros', 'desafio', 'ligas', 'favoritos', 'envivo', 'competicion-PL/ia', 'selecciones', 'confederacion-CONMEBOL', 'confederacion-OFC', 'seleccion-Argentina', 'seleccion-Paraguay', 'seleccion-Zanzibar', 'internacionales', 'planes', 'ayuda', 'admin', ...['general', 'comparativa', 'estadisticas', 'forma', 'clasificacion', 'h2h', 'probabilidades', 'mercado', 'historico', 'vivo'].map(t => 'partido-538164/' + t + (t === 'general' ? '/contexto' : ''))];
  R.push('equipos', 'analizador', 'intuicion', 'pronosticos', 'configuracion', 'equipo-' + Object.keys(S.E)[0], ...S.C.map(c => 'competicion-' + c.c), ...['tabla', 'estadisticas', 'calendario', 'resultados'].map(k => 'competicion-PD/' + k));
  const W = innerWidth, out = {ancho: W, pantallas: []}, rotos = new Set();
  const scrollable = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (/(auto|scroll|hidden)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) return true; } return false; };
  const nombre = e => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  for (const r of R) {
    history.replaceState(null, '', '#' + r); S.ui.tab = 'general'; let err = null; try { render(); } catch (e) { err = String(e && e.message || e); }
    const txt = document.querySelector('#app').innerText, raros = (txt.match(/undefined|NaN|\[object|null%|Infinity/g) || []).slice(0, 3);
    document.querySelectorAll('#app a[href^="#"]').forEach(a => { const h = a.getAttribute('href').slice(1); if (!h) return; const v = h.split(/-(.+)/)[0]; if (!V[v]) rotos.add(r + ' → #' + h); });
    const fuera = [...document.querySelectorAll('#app *')].filter(e => { if (e.closest('svg') && e.tagName !== 'svg') return false; const b = e.getBoundingClientRect(); return b.width && (b.right > W + 1 || b.left < -1) && !scrollable(e); }).slice(0, 4).map(nombre);
    const chicos = W < 700 ? [...document.querySelectorAll('#app button, #app a')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.height && b.height < 24 && !scrollable(e) && !e.closest('p, td, li, .nota, small'); }).slice(0, 4).map(e => nombre(e.parentElement) + '>' + nombre(e) + ' ' + Math.round(e.getBoundingClientRect().height) + 'px') : [];
    out.pantallas.push({r, desborde: document.documentElement.scrollWidth > W + 1, fuera, chicos, err, raros});
  }
  out.rotos = [...rotos];
  const pre = document.createElement('pre'); pre.id = 'qa'; pre.textContent = JSON.stringify(out); document.body.appendChild(pre);
}
if (/[?&]qa=1/.test(location.search)) { const t = setInterval(() => { if (S.P && S.P.length) cargarSel(); if (S.P && S.P.length && S.SEL && document.querySelector('#app').children.length) { clearInterval(t); qaRun(); } }, 200); }

/* puente para módulos que se cargan aparte (creator.js) */

/* ---------- ajustes de accesibilidad de Analytic (auditoría responsive 2026-12-02) ----------
   Estilos propios de Analytic inyectados desde app.js para no tocar el bloque común de index.html. */
{ const st = document.createElement('style'); st.id = 'an-a11y'; st.textContent = `
.pb .pbl{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.2}
.drow .de span{-webkit-line-clamp:3;overflow-wrap:anywhere;hyphens:auto}
.gsel{margin-top:8px}.gsel caption{font-size:12.5px}
.gtr{display:grid;gap:6px;margin:8px 0}.gtf{display:grid;grid-template-columns:64px 1fr 1fr;gap:8px;align-items:center;font-size:13px}
.gbb{display:flex;align-items:center;gap:6px;min-width:0}.gbb i{display:block;height:12px;border-radius:3px;min-width:2px}.gbb b{font-size:12.5px;font-variant-numeric:tabular-nums}
.cmpsel{margin:10px 0}.cmpsel table{table-layout:fixed;width:100%}.cmpsel thead th:first-child{width:38%}.cmpsel th,.cmpsel td{overflow-wrap:anywhere;white-space:normal}.cmpsel td{text-align:right}.cmpsel thead th{text-align:right;vertical-align:bottom}.cmpsel td.cmpw{font-weight:700;color:var(--ok,#22C55E)}.cmpsel thead .sflag{display:flex;justify-content:flex-end;margin-bottom:4px}
@media (max-width:480px){.cmpsel th,.cmpsel td{font-size:12.5px;padding-left:4px;padding-right:4px}}
.scapas{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:14px 0 6px;padding:4px;border:1px solid var(--line,#1E293B);border-radius:12px}.scapas button{min-height:48px;border:0;border-radius:9px;background:transparent;color:inherit;font:600 14px Inter,system-ui,sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}.scapas button small{font-weight:400;font-size:11px;opacity:.75}.scapas button[aria-selected=true]{background:var(--soft,#1E293B);box-shadow:inset 0 -2px 0 #00E5FF}
#app .nd-l li{flex-wrap:wrap;min-width:0;gap:2px 8px}#app .nd-l li>span{min-width:0;overflow-wrap:anywhere}
.gf{background:#22C55E}.gc{background:#e8506a}.gsw{display:inline-block;width:10px;height:10px;border-radius:2px;vertical-align:middle}
@container (max-width:440px){.drow .de span{font-size:10.5px;letter-spacing:-.01em}}
#app .pcuenta input[type=text]{display:block;width:100%;min-height:44px;margin-top:6px;box-sizing:border-box}#app .origen{display:block;margin-bottom:2px}#app .chk18{display:flex;align-items:center;gap:10px;min-height:44px;margin:4px 0 12px;cursor:pointer}#app .chk18 input{width:22px;height:22px;flex:none}
/* barra superior en celular (2026-12-07): con el botón Volver y el selector de idioma el botón de modo se salía 19-45 px de la pantalla. En 480 px o menos pasa a un círculo de 44 px con un punto de estado (verde = producción, rayado = demostración); el texto queda para lectores de pantalla y en el title. */
.modo .modo-pt{display:none}
@media (max-width:480px){.marca .modo{position:relative;flex:none;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;display:inline-grid;place-items:center;border-radius:50%}.marca .modo .modo-tx{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}.marca .modo .modo-pt{display:block;width:12px;height:12px;border-radius:50%;background:#22C55E;box-shadow:0 0 0 3px #22C55E33}.marca .modo.demo .modo-pt{background:#fff;box-shadow:0 0 0 3px #ffffff44}.marca .logo{min-width:0}}
@media (max-width:360px){.marca{gap:4px;padding-left:8px;padding-right:8px}.marca .logo .lt b{font-size:16px}}
@media (max-width:899px),(pointer:coarse){#app .chip,#app .lnk,#app [data-mtab],#app [data-moneda],#app [data-reparto],#app [data-modojuego],#app .seg>button,#app .hgl a{min-height:44px}#app .drow{min-height:46px}#app td a{min-height:44px;display:inline-flex;align-items:center}#app .lnk{display:inline-flex;align-items:center}}
`; document.head.appendChild(st); }
window.ADX = Object.assign(window.ADX || {}, {S, V, render, rerender, esc, fecha, lpLogo, xTiles, SEC, PROTO_TACTICAL});
window.ADX = Object.assign(window.ADX, {lpTop, cargarSel, selNom, selectorHub, flag, pais});
window.ADX = Object.assign(window.ADX, {gana, fanId, prob});
window.ADX = Object.assign(window.ADX, {TAB, CP: {nf, Lg, comp, fin, ultimosDe, ldj, nom, h2h, ic, simTemporada}}); /* centro por partido (centro.js, P2) */ /* registro único (registro.js) e identificador FAN compartido con Tactical */ /* AD Tactical (tactical.js) */
}
