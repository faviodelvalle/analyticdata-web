/* AnalyticData · escudos en textos libres (8-dic-2026, pedido de FAVIO: "que cada uno tenga su equipo y su escudo").
   Las boletas, el historial de Mi banca y las listas de los paneles guardan el partido como texto ("Bayern - Slavia",
   "Barça vs Man City + Arsenal-Chelsea"). Esta capa busca cada equipo en la base (S.E) y pone su escudo al lado del texto,
   sin cambiar el texto ni lo guardado. Si no reconoce un equipo, no inventa nada: deja el texto como estaba.
   También pone el logo de la competición en las barras "Competiciones más jugadas" y "Por competición". */
(function () {
  'use strict';
  const A = window.ADX = window.ADX || {};
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ç/g, 'c').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const RELLENO = /^(fc|cf|ac|as|sc|afc|ssc|club|cd|ca|sv|vfb|vfl|1 fc|rc|rcd|sl|ud|sd|fk|pae)\s+|\s+(fc|cf|ac|sc|afc|ssc|fk|fa|sk)$/g;
  /* nombres del proveedor (API-Football) que no se parecen al de la base */
  const ALIAS = {'psv eindhoven': 'psv', 'aek athens': 'pae aek', 'aek athens fc': 'pae aek', 'atletico madrid': 'atleti', 'paris saint germain': 'paris saint germain fc', 'bayern munchen': 'fc bayern munchen', 'inter': 'fc internazionale milano', 'sporting cp': 'sporting clube de portugal', 'celta vigo': 'celta', 'olympiakos piraeus': 'olympiakos', 'estac troyes': 'troyes', 'racing santander': 'santander', 'union st gilloise': 'union sg'};
  const limpio = (k) => k.replace(RELLENO, '').replace(RELLENO, '').trim();
  let IDX = null, LIST = null, nE = 0, CIDX = null, nC = 0;
  function datos() { return A.S || null; }
  function indice() {
    const S = datos(); const E = S && S.E; if (!E) return null;
    const n = Object.keys(E).length; if (IDX && n === nE) return IDX;
    nE = n; IDX = new Map();
    for (const id of Object.keys(E)) {
      const e = E[id]; if (!e) continue;
      for (const x of [e.n, e.s, e.sn, e.corto]) { const k = norm(x); if (k.length < 3) continue; if (!IDX.has(k)) IDX.set(k, id); const l = limpio(k); if (l.length >= 4 && !IDX.has(l)) IDX.set(l, id); }
    }
    LIST = [...IDX.keys()].filter((k) => k.length >= 4).sort((a, b) => b.length - a.length);
    return IDX;
  }
  /* busca un equipo para un lado del partido: igual, sin "FC/CF", o nombre completo contenido como palabras */
  function equipo(lado) {
    const I = indice(); if (!I) return null;
    const k = norm(lado); if (k.length < 3) return null;
    if (I.has(k)) return I.get(k);
    if (ALIAS[k] && I.has(ALIAS[k])) return I.get(ALIAS[k]);
    const l = limpio(k); if (I.has(l)) return I.get(l);
    if (k.length < 4) return null;
    const pal = ' ' + k + ' ';
    /* parecidos: solo si apuntan a un único equipo (ej.: "Racing Club" puede ser Lens o Santander → sin escudo) */
    const unico = (f) => { const ids = new Set(); for (const c of LIST) if (f(c)) ids.add(I.get(c)); return ids.size === 1 ? [...ids][0] : null; };
    return unico((c) => c.length >= 0.6 * k.length && pal.includes(' ' + c + ' ')) || unico((c) => c.length >= k.length + 2 && (' ' + c + ' ').includes(pal));
  }
  const SEP = /\s+(?:vs\.?|v\.?|x|contra|-|–|—)\s+|(?<=[^\s\d])[-–](?=[^\s\d])/i;
  /* devuelve la lista de ids reconocidos en el texto, en orden, sin repetir */
  function equiposEn(texto) {
    const out = [];
    for (const pierna of String(texto || '').split(/\s\+\s|\s\/\s|;|\n|,\s/)) {
      const t = pierna.replace(/\(.*?\)/g, ' ').trim(); if (!t) continue;
      const kt = norm(t), I = indice();
      const lados = I && (I.has(kt) || I.has(limpio(kt))) ? [t] : t.split(SEP);
      for (const s of lados.slice(0, 2)) { const id = equipo(s); if (id && !out.includes(id)) out.push(id); }
    }
    return out;
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  function imgEq(id) {
    const S = datos(); const e = S && S.E && S.E[id]; if (!e) return '';
    if (e.e) return `<img class="crest sm" src="${esc(e.e)}" alt="" width="20" height="20" loading="lazy" decoding="async">`;
    return `<span class="crest sm ph">${esc((e.tla || '?').slice(0, 3))}</span>`;
  }
  /* HTML con los escudos de un texto (para usar desde otras capas) */
  function escudosHTML(texto, max = 4) {
    const ids = equiposEn(texto); if (!ids.length) return '';
    const S = datos();
    const nombres = ids.map((id) => (S.E[id] && (S.E[id].s || S.E[id].n)) || '').filter(Boolean).join(', ');
    return `<span class="esc-par" role="img" aria-label="${esc(nombres)}">${ids.slice(0, max).map(imgEq).join('')}${ids.length > max ? `<small>+${ids.length - max}</small>` : ''}</span>`;
  }
  function compDe(texto) {
    const S = datos(); const C = S && S.C; if (!Array.isArray(C)) return null;
    if (!CIDX || C.length !== nC) { nC = C.length; CIDX = new Map(); for (const c of C) { if (!c) continue; for (const x of [c.n, c.c, c.corto]) { const k = norm(x); if (k.length >= 2 && !CIDX.has(k)) CIDX.set(k, c); } } }
    const k = norm(texto); return CIDX.get(k) || CIDX.get(k.replace(/^uefa /, '')) || null;
  }
  /* decorar lo que ya está en pantalla, una sola vez por elemento */
  const OBJ = '.cv2-bols-a > b, table.bk-h td > b, .sg-part, [data-esc-texto]';
  function decorar(raiz) {
    if (!indice()) return;
    (raiz || document).querySelectorAll(OBJ).forEach((el) => {
      if (el.dataset.escOk) return; el.dataset.escOk = '1';
      const h = escudosHTML(el.dataset.escTexto || el.textContent); if (!h) return;
      el.classList.add('esc-con'); el.insertAdjacentHTML('afterbegin', h);
    });
    (raiz || document).querySelectorAll('.cv2-bh li > span:first-child').forEach((el) => {
      if (el.dataset.escOk) return; el.dataset.escOk = '1';
      const c = compDe(el.textContent); if (!c || !c.e) return;
      el.classList.add('esc-con'); el.insertAdjacentHTML('afterbegin', `<img class="crest ce sm" src="${esc(c.e)}" alt="" width="18" height="18" loading="lazy" decoding="async">`);
    });
  }
  /* Lista "Hoy" y ficha de API-Football (ligas-hoy.js): los escudos vienen de media.api-sports.io, que la web de prueba
     (artifact) no deja cargar y entonces la imagen se borra sola. Si el equipo está en la base, se usa su escudo local
     (img/equipo_*.png), que carga en todos lados; si no está, se deja el del proveedor y, si falla, una sigla. */
  const EXT = /^https?:\/\/media\.api-sports\.io\//;
  function localDe(nombre) { const id = equipo(nombre); const S = datos(); const e = id && S && S.E && S.E[id]; return e && e.e && !EXT.test(e.e) ? e.e : null; }
  function sigla(nombre) { const t = norm(nombre).split(' ').filter((w) => w.length > 1 && !/^(fc|cf|ac|as|sc|afc|club|cd|ca|sv|fk|sk|nk)$/.test(w)); return (t.length > 1 ? t.slice(0, 3).map((w) => w[0]).join('') : (t[0] || '?').slice(0, 3)).toUpperCase(); }
  function crestEquipos(raiz) {
    (raiz || document).querySelectorAll('.hy-e, .fa-eq > h4').forEach((el) => {
      const sp = el.matches('.hy-e') ? el.querySelector(':scope > span') : null;
      const nombre = (sp ? sp.textContent : (el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild.textContent : el.textContent.replace(/\s*\S*$/, ''))).trim(); if (!nombre) return;
      const img = el.querySelector(':scope > img'), ph = el.querySelector(':scope > .crest.ph');
      if (img && !EXT.test(img.getAttribute('src') || '')) return;
      const loc = localDe(nombre);
      if (img) { if (loc) { img.removeAttribute('onerror'); img.src = loc; img.classList.add('crest'); } return; }
      if (ph && el.dataset.escSig === '1') return;
      const h = loc ? `<img class="crest sm" src="${esc(loc)}" alt="" width="20" height="20" decoding="async">` : `<span class="crest sm ph" aria-hidden="true">${esc(sigla(nombre))}</span>`;
      el.dataset.escSig = loc ? '' : '1';
      if (el.matches('.hy-e.l')) el.insertAdjacentHTML('beforeend', h); else el.insertAdjacentHTML('afterbegin', h);
    });
    (raiz || document).querySelectorAll('.lh-t').forEach((el) => {
      const img = el.querySelector(':scope > img'); if (img && !EXT.test(img.getAttribute('src') || '')) return;
      const c = compDe((el.querySelector(':scope > span') || el).textContent); if (!c || !c.e || EXT.test(c.e)) return;
      if (img) { img.removeAttribute('onerror'); img.src = c.e; } else el.insertAdjacentHTML('afterbegin', `<img src="${esc(c.e)}" alt="" width="22" height="22" decoding="async">`);
    });
  }
  let pend = false;
  function programar() { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; try { const r = document.getElementById('app') || document; decorar(r); crestEquipos(r); } catch (e) { /* nunca romper la página */ } }); }
  function iniciar() {
    const raiz = document.getElementById('app') || document.body; if (!raiz) return;
    new MutationObserver(programar).observe(raiz, {childList: true, subtree: true});
    programar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  A.escudos = {equiposEn, escudosHTML, equipo, decorar, crestEquipos};
})();
