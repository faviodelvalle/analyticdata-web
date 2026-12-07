/* MI JUGADA DE VARIOS PARTIDOS · pedido de FAVIO (2026-12-07 19:31 ART):
   "seleccionar dos partidos y que la probabilidad al unir esas elecciones me muestre según el cálculo total qué % hay de que tenga éxito".
   - En la lista de Partidos (agenda.js) el 1, la X y el 2 de cada partido que no empezó se pueden tocar. Una elección por partido.
   - Barra fija abajo: % de cada elección y % de que se cumplan todas (producto: un partido no influye en otro).
   - Se pasa al combinador (misma lista 'ad_combinar') o a Mi banca (registro prellenado, la cuota la pone el usuario).
   - Solo en este navegador (localStorage 'ad_jugada'). Estimación del modelo, nunca cuotas de una casa. */
(function () {
  'use strict';
  const AD = window.ADX;
  if (!AD || !AD.S || !AD.CP) return;
  const {S, esc} = AD, {nf} = AD.CP;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : S.cfg && S.cfg.lang === 'en');
  const Lg = (es, eng) => (en() ? eng : es);
  const K = 'ad_jugada', MAX = 12;
  const lee = () => { try { const x = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return MEM; } };
  let MEM = [];
  const pon = (L) => { MEM = L; try { localStorage.setItem(K, JSON.stringify(L)); } catch (e) { /* queda en memoria */ } };
  const fmt = (x) => (AD.vista ? AD.vista.fmt(x) : x < 0.005 && x > 0 ? '<1%' : nf(100 * x, x < 0.1 ? 1 : 0) + '%');
  const OPC = ['1', 'X', '2'];
  const nomOp = (t, k) => { const [l, v] = String(t).split(' - '); return k === 0 ? Lg(`gana ${l}`, `${l} win`) : k === 1 ? Lg('empate', 'draw') : Lg(`gana ${v}`, `${v} win`); };
  const total = (L) => L.reduce((s, x) => s * x.p, 1);
  let abierto = false;

  /* ---------- ticket: una fila por selección, % y cuota, y cómo baja el % acumulado ---------- */
  const crest = (id) => { const e = id != null && S.E && S.E[id]; return e && e.e ? `<img class="bj-cr" src="${esc(e.e)}" alt="" loading="lazy">` : '<span class="bj-cr"></span>'; };
  const modo = () => (AD.vista ? AD.vista.modo() : 'pct');
  const cuo = (x) => (x > 0 ? nf(x, x >= 10 ? 1 : 2) : '—');
  const pcT = (x) => (x < 0.005 && x > 0 ? '<1%' : nf(100 * x, x < 0.1 ? 1 : 0) + '%');
  function ticket(L) {
    const m = modo(), verP = m !== 'cuota', verC = m !== 'pct';
    let acu = 1, acuCasa = 1, conCasa = L.every((x) => x.casa > 1);
    const filas = L.map((x, i) => {
      const antes = acu; acu *= x.p; if (x.casa > 1) acuCasa *= x.casa;
      const nm = String(x.t).split(' - '), sel = x.k === 0 ? nm[0] : x.k === 2 ? nm[1] : Lg('Empate', 'Draw');
      const comp = x.casa > 1 ? (() => { const pi = 1 / x.casa, dif = x.p - pi; return `<small class="bj-cmp ${dif > 0 ? 'mas' : 'menos'}">${Lg('cuota que viste', 'odds you saw')} ${cuo(x.casa)} → ${pcT(pi)} ${Lg('implícita', 'implied')} · ${Lg('modelo', 'model')} ${dif >= 0 ? '+' : '−'}${nf(Math.abs(100 * dif), 1)} ${Lg('puntos', 'pts')}</small>`; })() : '';
      return `<li class="bj-sel"><div class="bj-cab"><b>${OPC[x.k]} · ${esc(sel)}</b><span class="bj-val">${verP ? `<b>${pcT(x.p)}</b>` : ''}${verC ? `<span class="bj-c">${cuo(1 / x.p)}</span>` : ''}</span><button class="btn cb-x" data-bjdel="${i}" aria-label="${Lg('Quitar', 'Remove')}">×</button></div>
        <div class="bj-eqs"><span>${crest(x.l)}${esc(nm[0] || '')}</span><span>${crest(x.v)}${esc(nm[1] || '')}</span></div>
        <div class="bj-acu"><span>${i ? Lg('Acumulado', 'Running total') : Lg('Primera selección', 'First pick')}</span><i><em style="width:${Math.max(1, Math.round(100 * acu))}%"></em></i><b>${pcT(acu)}${i ? ` <small>(−${nf(100 * (antes - acu), 1)} ${Lg('pts', 'pts')})</small>` : ''}</b></div>
        <label class="bj-casa">${Lg('Cuota que viste (opcional)', 'Odds you saw (optional)')}<input type="number" min="1.01" step="0.01" inputmode="decimal" value="${x.casa > 1 ? x.casa : ''}" data-bjcasa="${i}"></label>${comp}</li>`;
    }).join('');
    const T = total(L);
    return `<div class="bj-det"><div class="bj-top"><b>${Lg('Mi combinación', 'My combination')} <span class="tag">${Lg('estimación', 'estimate')}</span></b>${AD.vista ? AD.vista.selector() : ''}</div>
      <ol class="bj-lst">${filas}</ol>
      <div class="bj-sum"><div><span>${Lg('Probabilidad de que se cumplan todas', 'Probability all happen')}</span><b>${pcT(T)}</b></div>
        <div><span>${Lg('Que falle al menos una', 'At least one fails')}</span><b>${pcT(1 - T)}</b></div>
        <div><span>${Lg('Cuota teórica total (1 ÷ %)', 'Total fair odds (1 ÷ %)')}</span><b>${cuo(1 / T)}</b></div>
        ${conCasa ? `<div><span>${Lg('Cuota total con las que viste', 'Total with the odds you saw')}</span><b>${cuo(acuCasa)}</b><small>${Lg('implícita', 'implied')} ${pcT(1 / acuCasa)} · ${Lg('modelo', 'model')} ${pcT(T)}</small></div>` : ''}</div>
      <p class="bj-n">${Lg('% del modelo AD antes del partido. Supuesto: partidos distintos son independientes, por eso se multiplica y el total baja con cada selección. Dentro de un mismo partido no se multiplica (para eso está el combinador del partido). La cuota teórica es la del modelo, sin margen; la que viste es la que cargás vos. No es una recomendación.', 'AD model % before kick-off. Assumption: different matches are independent, so it multiplies and the total drops with each pick. Within one match it is not multiplied (use the match combiner). Fair odds are the model\'s, without margin; the one you saw is what you enter. Not a recommendation.')}</p>
      <div class="fila-btn"><button class="btn" data-bjcomb="1">${Lg('Pasar al combinador', 'Send to combiner')}</button><button class="btn" data-bjbanca="1">${Lg('Registrar en Mi banca', 'Record in My bankroll')}</button><button class="btn" data-bjvac="1">${Lg('Vaciar', 'Clear')}</button></div></div>`;
  }

  AD.jugada = {
    eleccion(id) { const x = lee().find((q) => String(q.id) === String(id)); return x ? x.k : -1; },
    leer: lee, total
  };

  function barra() {
    let b = document.getElementById('barraJug');
    if (!b) { b = document.createElement('div'); b.id = 'barraJug'; b.className = 'barra-sel bj'; b.setAttribute('role', 'region'); document.body.appendChild(b); }
    const L = lee(), sel = document.getElementById('barraSel');
    const ocultar = !L.length || (sel && !sel.hidden) || /^#(banca|admin)/.test(location.hash);
    b.hidden = ocultar; document.body.classList.toggle('con-jugada', !ocultar);
    if (ocultar) return;
    b.setAttribute('aria-label', Lg('Mi jugada', 'My picks'));
    const T = total(L);
    b.innerHTML = (abierto ? ticket(L) : '') + `<div class="bj-fila"><button class="bj-res" data-bjtog="1" aria-expanded="${abierto}"><span>${Lg('Mi combinación', 'My combination')}: ${L.length} ${L.length === 1 ? Lg('selección', 'pick') : Lg('selecciones', 'picks')}</span><small>${L.map((x) => fmt(x.p)).join(' × ')}</small></button>
      <b class="bj-tot">${Lg('Todo junto', 'All together')}: ${fmt(T)}</b></div>`;
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-agpick],[data-bjtog],[data-bjdel],[data-bjvac],[data-bjcomb],[data-bjbanca]'); if (!t) return;
    let L = lee(); const d = t.dataset;
    if (d.agpick) {
      const id = d.agpick, k = Number(d.agk), i = L.findIndex((x) => String(x.id) === String(id));
      if (i >= 0 && L[i].k === k) L.splice(i, 1);
      else { const x = {id, k, p: Number(d.agp), t: d.agt, l: d.agl, v: d.agv, c: d.agc}; if (i >= 0) L[i] = x; else if (L.length < MAX) L.push(x); }
      pon(L); AD.rerender(); barra(); return;
    }
    if (d.bjtog) abierto = !abierto;
    else if (d.bjdel) { L.splice(Number(d.bjdel), 1); pon(L); AD.rerender(); }
    else if (d.bjvac) { pon([]); abierto = false; AD.rerender(); }
    else if (d.bjcomb) {
      let C; try { C = JSON.parse(localStorage.getItem('ad_combinar') || '[]'); } catch (er) { C = []; }
      for (const x of L) { C = C.filter((c) => String(c.id) !== String(x.id)); C.push({id: Number(x.id) || x.id, titulo: x.t.replace(' - ', '-'), texto: `${OPC[x.k]} (${nomOp(x.t, x.k)})`, p: x.p, v: 'AD 1X2'}); }
      try { localStorage.setItem('ad_combinar', JSON.stringify(C.slice(-12))); } catch (er) { /* sin almacenamiento */ }
      location.hash = 'partido-' + L[L.length - 1].id; abierto = false;
    } else if (d.bjbanca) {
      S.ui.bkPre = {partido: L.map((x) => x.t).join(' + ').slice(0, 80), acontecimiento: L.map((x) => OPC[x.k]).join(' · ').slice(0, 80), prob: Math.round(1000 * total(L)) / 10, cuota: L.every((x) => x.casa > 1) ? Math.round(100 * L.reduce((s2, x) => s2 * x.casa, 1)) / 100 : null, conjunto: L.length > 1, categoria: '1X2', piernas: L.map((x) => ({id: x.id, t: x.t, k: x.k, p: x.p, c: x.c}))};
      abierto = false; location.hash = 'banca';
    }
    barra();
  });
  document.addEventListener('change', (e) => {
    const el = e.target; if (!el || !el.dataset || el.dataset.bjcasa == null) return;
    const L = lee(), x = L[Number(el.dataset.bjcasa)]; if (!x) return;
    const v = Number(String(el.value).replace(',', '.')); x.casa = v >= 1.01 && v <= 1000 ? v : null; pon(L); barra();
  });
  window.addEventListener('hashchange', () => setTimeout(barra, 0));
  window.addEventListener('storage', (e) => { if (e.key === K) barra(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', barra); else setTimeout(barra, 0);
  /* la barra del simulador puede aparecer o irse al redibujar: se revisa tras cada render */
  const rr = AD.rerender;
  if (typeof rr === 'function') AD.rerender = (...a) => { const r = rr(...a); barra(); return r; };
})();
