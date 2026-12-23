/* AD PROTECCIÓN · Diario, límites y pausa (plan de 90 días, semana 8; informe 07 "Banca, disciplina y protección"; 23-dic-2026)
   Se suma a Mi banca (banca.js, banca-control.js, plan.js) sin cambiar lo que ya hacen. Todo sigue solo en este navegador.
   1. La pausa no se acorta: ni el campo "Pausa hasta" ni los botones de 24 h, 7 o 30 días pueden adelantar el fin de una
      pausa activa, y "Borrar todo" borra los datos pero conserva la pausa.
   2. Subir o quitar un límite mensual (pérdida o importe) no rige al instante: queda pendiente ENFRIAR_H horas.
      Bajarlo rige al instante (igual que el plan de banca).
   3. Registro retrospectivo: cada registro nuevo guarda cuándo se cargó. Si la fecha del registro es anterior al día en que
      se cargó, el historial lo marca "cargado después".
   4. Ayuda: con la pausa activa y en la sección de pausa se muestra una línea de ayuda gratuita.
   El enfriamiento queda en 24 h hasta que FAVIO decida entre 24 y 72 h (informe 07 propone 72 h). */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.V || !AD.V.banca || !AD.banca || !AD.S) return;
  const {V, S, esc} = AD, BK = AD.banca;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const ENFRIAR_H = 24, H = 36e5;
  const LIMS = ['perdidaMes', 'importeMes'];
  const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dia = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const fh = (ms) => new Date(ms).toLocaleString(en() ? 'en-GB' : 'es-AR', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const pausaActiva = (b) => !!(b.lim && b.lim.pausaHasta && b.lim.pausaHasta >= hoy());
  const prot = (b) => (b.prot ||= {pend: {}});

  /* aplica los aumentos de límite cuyo enfriamiento ya terminó */
  function aplicar(b) {
    const P = prot(b).pend; let cambio = false;
    for (const k of LIMS) if (P[k] && Date.now() >= P[k].rige) { b.lim[k] = P[k].v; delete P[k]; cambio = true; }
    if (cambio) BK.guardar();
  }

  const AYUDA = () => `<div class="pt-ayuda" role="note"><b>${Lg('Ayuda gratuita', 'Free help')}</b> ${Lg('Si el juego te preocupa, podés hablar con alguien. Provincia de Buenos Aires: <a href="tel:08004444000">0800-444-4000</a> (gratuita). En otras provincias, buscá el programa de juego responsable de tu provincia.', 'If gambling worries you, you can talk to someone. Buenos Aires Province (Argentina): <a href="tel:08004444000">0800-444-4000</a> (free). Elsewhere, look for your local responsible-gambling programme.')}</div>`;

  /* --- 1 y 2: interceptar antes de que banca.js guarde --- */
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-bkform="lim"],[data-ptform="lim"]'); if (!f) return;
    const b = BK.leer(), P = prot(b).pend, avisos = [];
    const inP = f.querySelector('[name="pausaHasta"]');
    if (inP && pausaActiva(b) && (!inP.value || inP.value < b.lim.pausaHasta)) { inP.value = b.lim.pausaHasta; avisos.push(Lg(`La pausa sigue hasta el ${b.lim.pausaHasta}: no se puede acortar.`, `The break continues until ${b.lim.pausaHasta}: it cannot be shortened.`)); }
    for (const k of LIMS) {
      const el = f.querySelector(`[name="${k}"]`); if (!el) continue;
      const viejo = Number(b.lim[k]) || 0, nuevo = Math.max(0, Number(String(el.value).replace(',', '.')) || 0);
      const sube = viejo > 0 && (nuevo === 0 || nuevo > viejo);
      if (sube) { P[k] = {v: nuevo, rige: Date.now() + ENFRIAR_H * H}; el.value = String(viejo); avisos.push(Lg(`El cambio de un límite hacia arriba rige el ${fh(P[k].rige)}.`, `Raising a limit takes effect on ${fh(P[k].rige)}.`)); }
      else delete P[k];   /* bajar (o dejar igual) rige ya y cancela un aumento pendiente */
    }
    S.ui.ptAviso = avisos.join(' ');
  }, true);

  let pausaAntes = null;
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-bkcpausa],[data-bkborrar]'); if (!t) return;
    const b = BK.leer();
    if (t.dataset.bkcpausa && pausaActiva(b)) {
      const d = new Date(Date.now() + Number(t.dataset.bkcpausa) * 24 * H), nueva = dia(d.getTime());
      if (nueva <= b.lim.pausaHasta) { e.preventDefault(); e.stopImmediatePropagation(); S.ui.ptAviso = Lg(`Ya tenés una pausa hasta el ${b.lim.pausaHasta}. Solo se puede alargar.`, `You already have a break until ${b.lim.pausaHasta}. It can only be extended.`); AD.rerender(); }
    }
    if (t.dataset.bkborrar) pausaAntes = pausaActiva(b) ? {hasta: b.lim.pausaHasta, prot: b.prot} : null;
  }, true);
  /* después de banca.js: "Borrar todo" conserva la pausa activa */
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-bkborrar]'); if (!t || !pausaAntes) return;
    const b = BK.leer();
    if (b.lim.pausaHasta !== pausaAntes.hasta) { b.lim.pausaHasta = pausaAntes.hasta; BK.guardar(); S.ui.ptAviso = Lg('Se borraron tus datos. La pausa sigue activa.', 'Your data was deleted. The break is still active.'); AD.rerender(); }
    pausaAntes = null;
  });

  /* --- 3: sello de carga en los registros nuevos (después de banca.js) --- */
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-bkform="reg"]'); if (!f) return;
    const b = BK.leer(), r = b.reg[b.reg.length - 1];
    if (!r || r.cargado) return;
    const ms = parseInt(String(r.t).slice(0, 8), 36);
    if (!(Math.abs(Date.now() - ms) < 10000)) return;   /* no es el que se acaba de guardar */
    r.cargado = new Date().toISOString();
    if (r.fecha && r.fecha < dia(Date.now())) r.retro = true;
    BK.guardar(); AD.rerender();
  });

  /* --- vista --- */
  const prevB = V.banca;
  V.banca = function () {
    const b = BK.leer(); aplicar(b);
    let h = prevB.apply(this, arguments);
    const P = prot(b).pend, pausa = pausaActiva(b);
    /* registros retrospectivos */
    for (const r of b.reg) if (r.retro) h = h.split(`<button class="btn cb-x" data-bkdel="${r.t}"`).join(`<small class="pt-retro" title="${esc(Lg('Cargado el ', 'Recorded on ') + fh(Date.parse(r.cargado)))}">${Lg('cargado después', 'recorded later')}</small> <button class="btn cb-x" data-bkdel="${r.t}"`);
    /* el campo de pausa no ofrece fechas anteriores al fin de la pausa activa */
    if (pausa) h = h.replace(/(name="pausaHasta" value="[^"]*")/, `$1 min="${b.lim.pausaHasta}"`);
    /* límites pendientes y aviso */
    const pend = LIMS.filter((k) => P[k]).map((k) => Lg(`${k === 'perdidaMes' ? 'Pérdida máxima por mes' : 'Importe máximo por mes'}: pasa a ${P[k].v ? BK.fmtM(P[k].v, b) : 'sin límite'} el ${fh(P[k].rige)}.`, `${k === 'perdidaMes' ? 'Max loss per month' : 'Max amount per month'}: becomes ${P[k].v ? BK.fmtM(P[k].v, b) : 'no limit'} on ${fh(P[k].rige)}.`));
    const nota = `<p class="nota pt-nota">${Lg(`Bajar un límite rige al instante. Subirlo o quitarlo rige a las ${ENFRIAR_H} horas. Una pausa activa solo se puede alargar.`, `Lowering a limit applies at once. Raising or removing it applies after ${ENFRIAR_H} hours. An active break can only be extended.`)}</p>`
      + (pend.length ? `<div class="bk-alerta pt-pend">${pend.map(esc).join('<br>')}</div>` : '');
    if (h.includes('<!--/bk-lim-->')) h = h.replace('<!--/bk-lim-->', nota + '<!--/bk-lim-->');
    else { const k = h.indexOf('data-bkform="lim"'); if (k >= 0) { const z = h.indexOf('</form>', k); if (z > 0) h = h.slice(0, z + 7) + nota + h.slice(z + 7); } }
    const av = S.ui.ptAviso ? `<div class="bk-alerta pt-av" role="status">${esc(S.ui.ptAviso)}</div>` : '';
    S.ui.ptAviso = '';
    /* ayuda: arriba si hay pausa; si no, junto a la sección de pausa */
    const i = h.indexOf('</h1>');
    if (i >= 0 && (av || pausa)) h = h.slice(0, i + 5) + av + (pausa ? AYUDA() : '') + h.slice(i + 5);
    if (!pausa) { const j = h.indexOf('data-bkcpausa="30"'); if (j >= 0) { const z = h.indexOf('</p>', j); if (z > 0) h = h.slice(0, z + 4) + AYUDA() + h.slice(z + 4); } }
    return h;
  };
  /* el mismo enfriamiento en el formulario de límites del portal (#portal) */
  if (V.portal) {
    const prevP = V.portal;
    V.portal = function () {
      const b = BK.leer(); aplicar(b);
      let h = prevP.apply(this, arguments);
      const k = h.indexOf('data-ptform="lim"'); if (k < 0) return h;
      const z = h.indexOf('</form>', k); if (z < 0) return h;
      const P = prot(b).pend, pend = LIMS.filter((x) => P[x]).map((x) => Lg(`${x === 'perdidaMes' ? 'Límite de pérdida por mes' : 'Límite de gasto por mes'}: pasa a ${P[x].v ? BK.fmtM(P[x].v, b) : 'sin límite'} el ${fh(P[x].rige)}.`, `${x === 'perdidaMes' ? 'Monthly loss limit' : 'Monthly spending limit'}: becomes ${P[x].v ? BK.fmtM(P[x].v, b) : 'no limit'} on ${fh(P[x].rige)}.`));
      const av = S.ui.ptAviso ? `<div class="bk-alerta pt-av" role="status">${esc(S.ui.ptAviso)}</div>` : ''; S.ui.ptAviso = '';
      return h.slice(0, z + 7) + av + `<p class="nota pt-nota">${Lg(`Bajar un límite rige al instante. Subirlo o quitarlo rige a las ${ENFRIAR_H} horas.`, `Lowering a limit applies at once. Raising or removing it applies after ${ENFRIAR_H} hours.`)}</p>` + (pend.length ? `<div class="bk-alerta pt-pend">${pend.map(esc).join('<br>')}</div>` : '') + h.slice(z + 7);
    };
  }
  AD.proteccion = {ENFRIAR_H, aplicar, pausaActiva};

  const st = document.createElement('style');
  st.textContent = `.pt-ayuda{border:1px solid var(--dv-borde,#2A3A5A);border-left:3px solid var(--dv-cian,#00E5FF);border-radius:12px;padding:10px 12px;margin:10px 0;font-size:13.5px;line-height:1.45;overflow-wrap:anywhere}
.pt-ayuda a{color:var(--dv-cian,#00E5FF);font-weight:600;white-space:nowrap}.pt-retro{display:inline-block;font-size:11px;padding:1px 6px;border-radius:8px;border:1px solid var(--dv-borde,#2A3A5A);color:var(--dv-tx3,#8796B5);white-space:nowrap}`;
  document.head.appendChild(st);
})();
