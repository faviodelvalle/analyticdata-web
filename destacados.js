/* DESTACADOS DEL ANALISTA · AD Bankroll Control (aprobado por FAVIO 2026-12-07, punto 3).
   - Pestaña en #admin-analytics para crear (solo rol admin) y lista #destacados para cuentas con 18+ confirmado.
   - Se sellan en el servidor antes del partido (docs/supabase/003_destacados_analista.sql): no se editan ni se borran.
   - Historial público obligatorio con todos los fallos: aciertos frente a la probabilidad media anunciada, Brier y ROI teórico a importe fijo.
   - Lenguaje: "probabilidad destacada por el analista". Sin casas de apuestas, sin importes sugeridos, sin notificaciones.
   - Solo prueba cerrada hasta la revisión legal. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.V || !AD.S || !AD.CP) return;
  const {V, S, esc} = AD, {nf, nom, fin} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const cta = () => AD.cuenta || null;
  const ST = {d: null, pedido: false, err: null, msg: null};
  const esAdmin = () => { const s = cta() && cta().sesion(); return !!(s && s.rol === 'admin'); };
  const pc = (x, d = 0) => (x == null ? '—' : nf(100 * x, d) + '%');

  /* ---------- evaluación (pura) ---------- */
  function resultado(x) {
    const p = S.byId && S.byId.get(Number(x.id_partido));
    if (!p || !fin(p) || p.gl == null) return null;
    const r = p.gl > p.gv ? '1' : p.gl === p.gv ? 'X' : '2';
    return {ok: r === x.acontecimiento, marcador: `${p.gl}-${p.gv}`};
  }
  function historial(L) {
    const E = L.map((x) => ({x, r: resultado(x)})).filter((e) => e.r);
    const n = E.length, ac = E.filter((e) => e.r.ok).length;
    const pm = n ? E.reduce((s, e) => s + Number(e.x.prob_modelo), 0) / n : null;
    const brier = n ? E.reduce((s, e) => s + (Number(e.x.prob_modelo) - (e.r.ok ? 1 : 0)) ** 2, 0) / n : null;
    const C = E.filter((e) => Number(e.x.cuota_referencia) > 1), roi = C.length ? C.reduce((s, e) => s + (e.r.ok ? Number(e.x.cuota_referencia) - 1 : -1), 0) / C.length : null;
    return {total: L.length, n, ac, acierto: n ? ac / n : null, pm, brier, roi, nRoi: C.length, pend: L.length - n};
  }
  AD.destacados = {historial, resultado};

  async function cargar() {
    const c = cta(); if (!c || ST.pedido) return; ST.pedido = true;
    try { const x = await c.rest('destacado?select=*&order=id.desc&limit=200'); ST.d = Array.isArray(x) ? x : []; ST.err = null; }
    catch (e) { ST.err = Lg('No se pudieron leer los destacados. Falta correr el SQL 003 o tu cuenta no tiene 18+ confirmado.', 'Could not read highlights. SQL 003 is not run yet or your account has no 18+ confirmation.'); ST.d = []; }
    AD.rerender();
  }

  function tablaHist(L) {
    const H = historial(L);
    return `<div class="akg"><div class="ak"><span>${Lg('Destacados', 'Highlights')}</span><b>${H.total}</b><small>${H.pend} ${Lg('sin resultado aún', 'pending')}</small></div>
      <div class="ak"><span>${Lg('Aciertos', 'Hits')}</span><b>${pc(H.acierto, 1)}</b><small>${H.ac} / ${H.n} · ${Lg('anunciado', 'announced')} ${pc(H.pm, 1)}</small></div>
      <div class="ak"><span>Brier</span><b>${H.brier == null ? '—' : nf(H.brier, 3)}</b><small>${Lg('menos es mejor', 'lower is better')}</small></div>
      <div class="ak"><span>${Lg('ROI teórico, importe fijo', 'Theoretical ROI, flat stake')}</span><b>${pc(H.roi, 1)}</b><small>${H.nRoi} ${Lg('con cuota de referencia', 'with reference odds')}</small></div></div>
      ${H.n && H.n < 30 ? `<p class="nota">${Lg('Muestra chica: con menos de 30 destacados terminados el % todavía depende mucho del azar.', 'Small sample: with fewer than 30 settled highlights the % still depends heavily on chance.')}</p>` : ''}
      ${L.length ? `<div class="scroll"><table class="t"><thead><tr><th>${Lg('Partido', 'Match')}</th><th>${Lg('Elección', 'Pick')}</th><th>${Lg('Modelo AD', 'AD model')}</th><th>${Lg('Mercado', 'Market')}</th><th>${Lg('Resultado', 'Result')}</th><th>${Lg('Sello', 'Seal')}</th></tr></thead><tbody>
        ${L.map((x) => { const r = resultado(x); return `<tr><td><b>${esc(x.partido)}</b><br><small>${esc(x.competicion || '')} · ${new Date(x.inicio_partido).toLocaleString(en() ? 'en-GB' : 'es-AR', {dateStyle: 'short', timeStyle: 'short'})}</small>${x.nota ? `<details class="om"><summary>${Lg('Respaldo', 'Support')}</summary><ul>${(x.respaldo || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul><p>${esc(x.nota)}</p></details>` : ''}</td>
          <td>${esc(x.acontecimiento)}</td><td>${pc(Number(x.prob_modelo), 1)}</td><td>${x.prob_mercado ? pc(Number(x.prob_mercado), 1) : '—'}</td><td>${r ? `${r.ok ? '✓' : '✗'} ${esc(r.marcador)}` : '—'}</td><td><code>${esc(String(x.huella_sha256 || '').slice(0, 10))}</code></td></tr>`; }).join('')}</tbody></table></div>` : `<p class="nota">${Lg('Todavía no hay destacados.', 'No highlights yet.')}</p>`}`;
  }

  function formAdmin() {
    const prox = (S.P || []).filter((p) => !fin(p) && p.m && new Date(p.f).getTime() > Date.now() + 5 * 60e3).sort((a, b) => a.f.localeCompare(b.f)).slice(0, 60);
    return `<form class="adx-form bk-f" data-dsform="1"><h3>${Lg('Nuevo destacado (se sella al guardar y no se puede editar)', 'New highlight (sealed on save, cannot be edited)')}</h3>
      <label class="bk-ancho">${Lg('Partido', 'Match')}<select name="id" required>${prox.map((p) => `<option value="${p.id}">${esc(nom(p.l))} - ${esc(nom(p.v))} · ${esc(p.f.slice(0, 16).replace('T', ' '))}</option>`).join('')}</select></label>
      <label>${Lg('Elección', 'Pick')}<select name="k"><option>1</option><option>X</option><option>2</option></select></label>
      <label>${Lg('Probabilidad del mercado sin margen (%)', 'Market probability without margin (%)')}<input type="number" name="pm" min="1" max="99" step="0.1" inputmode="decimal"></label>
      <label>${Lg('Cuota de referencia', 'Reference odds')}<input type="number" name="c" min="1.01" step="0.01" inputmode="decimal"></label>
      <label>${Lg('Muestra (partidos)', 'Sample (matches)')}<input type="number" name="n" min="0" step="1"></label>
      <label>${Lg('Intervalo', 'Interval')}<input name="iv" maxlength="60" placeholder="${Lg('ej.: 48–62 %', 'e.g. 48–62%')}"></label>
      ${[1, 2, 3].map((i) => `<label class="bk-ancho">${Lg('Dato de respaldo verificable', 'Verifiable supporting fact')} ${i}<input name="r${i}" maxlength="160" required></label>`).join('')}
      <label class="bk-ancho">${Lg('Nota del analista', 'Analyst note')}<input name="nota" maxlength="500"></label>
      <p class="nota bk-ancho">${Lg('La probabilidad del modelo AD se toma sola del partido. Sin casas de apuestas, sin importes y sin palabras como "seguro".', 'The AD model probability is taken from the match. No bookmakers, no amounts and no words like "sure".')}</p>
      <div class="fila-btn bk-ancho"><button class="btn pri" type="submit">${Lg('Sellar destacado', 'Seal highlight')}</button></div>${ST.msg ? `<p class="sub" role="status">${esc(ST.msg)}</p>` : ''}</form>`;
  }

  function bloque(admin) {
    const c = cta(), est = c ? c.estado() : 'sin_servidor', ses = c ? c.sesion() : null;
    if (!c || est !== 'listo') return `<div class="adx-vacio">${Lg('Los destacados viven en el servidor de cuentas. Desde la vista privada de claude.ai está bloqueado: abrilo en la web pública con tu cuenta.', 'Highlights live on the accounts server, which is blocked from the private claude.ai view: open it on the public site with your account.')}</div>`;
    if (!ses) return `<div class="adx-vacio">${Lg('Ingresá con tu cuenta para ver los destacados.', 'Sign in to see highlights.')}</div><div class="fila-btn"><a class="btn pri" href="#cuenta">${Lg('Ingresar', 'Sign in')}</a></div>`;
    cargar();
    if (!ST.d) return `<p class="sub" role="status">${Lg('Cargando…', 'Loading…')}</p>`;
    return (ST.err ? `<div class="adx-vacio">${esc(ST.err)}</div>` : '') + (admin && esAdmin() ? formAdmin() : '') + tablaHist(ST.d);
  }

  const aviso = () => `<p class="nota">${Lg('Probabilidades destacadas por el analista para la prueba cerrada. Se sellan antes del partido y el historial muestra todos los fallos. No es una recomendación de apuesta ni sugiere importes. Solo mayores de 18.', 'Probabilities highlighted by the analyst for the closed trial. They are sealed before kick-off and the history shows every miss. Not betting advice and no amounts are suggested. 18+ only.')}</p>`;

  V.destacados = () => {
    if (!S.cfg.mayor18) return `<h1>${Lg('Destacados del analista', 'Analyst highlights')}</h1><section class="pan"><p>${Lg('Probabilidades que el analista destaca antes del partido, con su historial completo de aciertos y fallos. No es una recomendación de apuesta.', 'Probabilities the analyst highlights before kick-off, with the full record of hits and misses. Not betting advice.')}</p><p>${Lg('Solo para mayores de 18 años.', '18+ only.')}</p><div class="fila-btn"><button type="button" class="btn pri" data-bkc18="1">${Lg('Confirmo que tengo 18 años o más', 'I confirm I am 18 or older')}</button></div></section>`;
    return `<h1>${Lg('Destacados del analista', 'Analyst highlights')} <span class="tag">${Lg('prueba cerrada', 'closed trial')}</span></h1>${aviso()}<section class="pan">${bloque(false)}</section>`;
  };

  /* pestaña dentro de #admin-analytics */
  if (V.admin) {
    const prevA = V.admin;
    V.admin = (arg) => {
      let h = prevA(arg);
      if (String(arg || '').split('/')[0] !== 'analytics') return h;
      const sec = `<div class="adx-bloque" id="adx-dest"><h2 class="adx-h">${Lg('Destacados del analista', 'Analyst highlights')}</h2>${aviso()}${bloque(true)}</div>`;
      const i = h.lastIndexOf('</div>'); h = i >= 0 ? h.slice(0, i) + sec + h.slice(i) : h + sec;
      return h.replace(`>Intelligence Center</button>`, `>Intelligence Center</button><button type="button" class="adx-chip" data-adxir="adx-dest">${Lg('Destacados del analista', 'Analyst highlights')}</button>`);
    };
  }
  if (V.banca) { const prevB = V.banca; V.banca = (...a) => prevB(...a).replace('<section class="pan bkc">', `<p class="nota"><a href="#destacados">${Lg('Destacados del analista (prueba cerrada) →', 'Analyst highlights (closed trial) →')}</a></p><section class="pan bkc">`); }

  document.addEventListener('submit', async (e) => {
    const f = e.target.closest && e.target.closest('[data-dsform]'); if (!f) return;
    e.preventDefault();
    const c = cta(); if (!c) return;
    const d = Object.fromEntries(new FormData(f).entries()), p = S.byId.get(Number(d.id)); if (!p || !p.m) return;
    const k = d.k, pmod = k === '1' ? p.m.p1 : k === 'X' ? p.m.px : p.m.p2, n = (v) => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
    const texto = [d.r1, d.r2, d.r3, d.nota].join(' ');
    if (/segur|fij[oa]\b|apost[aá]|garantiz|sure|bet now|lock/i.test(texto)) { ST.msg = Lg('Quitá palabras como "seguro", "fijo" o "apostá".', 'Remove words like "sure" or "bet now".'); AD.rerender(); return; }
    const cuerpo = {id_partido: p.id, partido: `${nom(p.l)} - ${nom(p.v)}`, competicion: p.c, inicio_partido: p.f, acontecimiento: k, prob_modelo: Math.round(pmod * 1e4) / 1e4,
      prob_mercado: n(d.pm) != null ? n(d.pm) / 100 : null, cuota_referencia: n(d.c), muestra: n(d.n), intervalo: d.iv || null, respaldo: [d.r1, d.r2, d.r3].map((x) => String(x).trim()), nota: String(d.nota || '').trim() || null};
    if (!confirm(Lg('Una vez sellado no se puede editar ni borrar. ¿Sellar?', 'Once sealed it cannot be edited or deleted. Seal?'))) return;
    try { await c.rest('destacado', {metodo: 'POST', cuerpo, extra: {Prefer: 'return=minimal'}}); ST.msg = Lg('Destacado sellado.', 'Highlight sealed.'); ST.pedido = false; ST.d = null; }
    catch (er) { ST.msg = Lg('No se pudo sellar: ', 'Could not seal: ') + (er && er.message ? er.message : ''); }
    AD.rerender();
  });
})();
