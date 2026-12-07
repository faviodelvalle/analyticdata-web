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
    b.innerHTML = `${abierto ? `<div class="bj-det"><ul>${L.map((x, i) => `<li><span><b>${esc(x.t)}</b> · ${OPC[x.k]} ${esc(nomOp(x.t, x.k))}</span><b class="bj-p">${fmt(x.p)}</b><button class="btn cb-x" data-bjdel="${i}" aria-label="${Lg('Quitar', 'Remove')}">×</button></li>`).join('')}</ul>
        <p class="bj-n">${Lg('Estimación del modelo antes del partido. Entre partidos distintos el % se multiplica, porque un partido no influye en otro.', 'Model estimate before kick-off. Across different matches the % is multiplied, since one match does not affect another.')}</p>
        <div class="fila-btn"><button class="btn" data-bjcomb="1">${Lg('Pasar al combinador', 'Send to combiner')}</button><button class="btn" data-bjbanca="1">${Lg('Registrar en Mi banca', 'Record in My bankroll')}</button><button class="btn" data-bjvac="1">${Lg('Vaciar', 'Clear')}</button></div></div>` : ''}
      <div class="bj-fila"><button class="bj-res" data-bjtog="1" aria-expanded="${abierto}"><span>${Lg('Mi jugada', 'My picks')}: ${L.length} ${L.length === 1 ? Lg('partido', 'match') : Lg('partidos', 'matches')}</span><small>${L.map((x) => fmt(x.p)).join(' × ')}</small></button>
      <b class="bj-tot">${Lg('Todo junto', 'All together')}: ${fmt(T)}</b></div>`;
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-agpick],[data-bjtog],[data-bjdel],[data-bjvac],[data-bjcomb],[data-bjbanca]'); if (!t) return;
    let L = lee(); const d = t.dataset;
    if (d.agpick) {
      const id = d.agpick, k = Number(d.agk), i = L.findIndex((x) => String(x.id) === String(id));
      if (i >= 0 && L[i].k === k) L.splice(i, 1);
      else { const x = {id, k, p: Number(d.agp), t: d.agt}; if (i >= 0) L[i] = x; else if (L.length < MAX) L.push(x); }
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
      S.ui.bkPre = {partido: L.map((x) => x.t).join(' + ').slice(0, 80), acontecimiento: L.map((x) => OPC[x.k]).join(' · ').slice(0, 80), prob: Math.round(1000 * total(L)) / 10, conjunto: L.length > 1, categoria: '1X2'};
      abierto = false; location.hash = 'banca';
    }
    barra();
  });
  window.addEventListener('hashchange', () => setTimeout(barra, 0));
  window.addEventListener('storage', (e) => { if (e.key === K) barra(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', barra); else setTimeout(barra, 0);
  /* la barra del simulador puede aparecer o irse al redibujar: se revisa tras cada render */
  const rr = AD.rerender;
  if (typeof rr === 'function') AD.rerender = (...a) => { const r = rr(...a); barra(); return r; };
})();
