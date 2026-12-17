/* Buscador de equipos (pedido de FAVIO, 9-dic-2026): "poder buscar y escribir el equipo así te lleva a ese equipo".
   - Botón "Buscar equipo" fijo en el encabezado, en todas las pantallas (lupa sola en celular).
   - Caja "Buscá tu equipo" arriba del Inicio de Analytics.
   - Atajo de teclado: "/" abre el buscador.
   Sugiere mientras se escribe (sin distinguir mayúsculas ni tildes) y al elegir lleva directo al perfil del equipo:
   clubes con historial de API-Football → #equipo-af-<id>; clubes solo de la base → #equipo-<id>; selecciones → #seleccion-<nombre>.
   Al final siempre ofrece "Buscar en toda la web" (#buscar, que ya existía). No reemplaza nada existente. */
(() => {
  const A = window.ADX; if (!A || !A.V) return;
  const S = A.S, V = A.V, esc = A.esc;
  const EN = () => S.cfg && S.cfg.lang === 'en';
  const T = (es, en) => (EN() ? en : es);
  const normz = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const LUPA = '<svg class="bq-ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

  /* ---------- catálogo de equipos ---------- */
  let IND = null, CAT = null, catSel = false;
  fetch('data/equipos/indice.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(j => { IND = j; CAT = null; refrescar(); }).catch(() => {});
  function catalogo() {
    const conSel = !!S.SEL;
    if (CAT && catSel === conSel) return CAT;
    const out = [], fdUsado = new Set();
    if (IND && IND.equipos) for (const [af, e] of Object.entries(IND.equipos)) {
      const fd = e.fd != null ? String(e.fd) : null, B = fd && S.E ? S.E[fd] : null; if (fd) fdUsado.add(fd);
      const n = (B && (B.s || B.n)) || e.n, alt = [e.n, B && B.n, B && B.s].filter(Boolean).join(' ');
      out.push({n, alt: normz(n + ' ' + alt), logo: (B && B.e) || e.logo, href: '#equipo-af-' + af, tipo: T('Club · historial completo', 'Club · full history'), peso: e.np || 0});
    }
    if (S.E) for (const [id, B] of Object.entries(S.E)) {
      if (fdUsado.has(String(id)) || !B || !B.n) continue;
      const n = B.s || B.n;
      out.push({n, alt: normz(B.n + ' ' + (B.s || '')), logo: B.e, href: '#equipo-' + id, tipo: T('Club', 'Club'), peso: 0});
    }
    if (S.SEL && S.SEL.equipos) for (const [n, x] of Object.entries(S.SEL.equipos)) {
      let vis = n; try { vis = String(A.selNom(n)).replace(/<[^>]+>/g, '').trim() || n; } catch (e) { /* nombre original */ }
      out.push({n: vis, alt: normz(n + ' ' + vis), iso: x.iso, href: '#seleccion-' + encodeURIComponent(n), tipo: T('Selección', 'National team') + (x.conf ? ' · ' + x.conf : ''), peso: -1});
    }
    catSel = conSel; CAT = out; return out;
  }
  function buscar(q) {
    const t = normz(q); if (!t) return [];
    const tok = t.split(' ');
    const R = [];
    for (const e of catalogo()) {
      if (!tok.every(k => e.alt.includes(k))) continue;
      const nn = normz(e.n);
      const pt = nn === t ? 0 : nn.startsWith(t) ? 1 : (' ' + e.alt).includes(' ' + tok[0]) ? 2 : 3;
      R.push([pt, -e.peso, e.n.length, e]);
    }
    R.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const vistos = new Set(), out = [];
    for (const r of R) { const k = r[3].href; if (vistos.has(k)) continue; vistos.add(k); out.push(r[3]); if (out.length >= 8) break; }
    return out;
  }
  const marcaHtml = e => e.logo ? `<img class="bq-esc" src="${esc(e.logo)}" alt="" loading="lazy" width="28" height="28" onerror="this.outerHTML='<span class=&quot;bq-esc bq-ph&quot; aria-hidden=&quot;true&quot;>'+this.dataset.ini+'</span>'" data-ini="${esc(e.n.slice(0, 3).replace(/[^\p{L}\p{N} ]/gu, ''))}">`
    : e.iso && A.flag ? `<span class="bq-esc bq-flag">${A.flag(e.iso)}</span>` : `<span class="bq-esc bq-ph" aria-hidden="true">${esc(e.n.slice(0, 3))}</span>`;

  /* ---------- un buscador (combobox accesible) ---------- */
  let nId = 0;
  function montar(caja, alElegir) {
    const id = 'bq' + (++nId), inp = caja.querySelector('input'), lista = caja.querySelector('.bq-lista');
    lista.id = id + '-l'; inp.setAttribute('aria-controls', lista.id);
    let act = -1, res = [];
    const pintar = () => {
      const q = inp.value.trim();
      if (q && !S.SEL && A.cargarSel) { try { A.cargarSel(); } catch (e) { /* sin selecciones */ } }
      res = q.length ? buscar(q) : []; act = res.length ? 0 : -1;
      if (!q) { lista.hidden = true; inp.setAttribute('aria-expanded', 'false'); lista.innerHTML = ''; return; }
      const todo = `<li role="option" id="${id}-t" class="bq-op bq-todo" data-href="#buscar-${esc(encodeURIComponent(q))}">${LUPA}<span><b>${T('Buscar', 'Search')} “${esc(q)}” ${T('en toda la web', 'everywhere')}</b><small>${T('Ligas, países, partidos y fechas', 'Leagues, countries, matches and dates')}</small></span></li>`;
      lista.innerHTML = (res.length ? res.map((e, i) => `<li role="option" id="${id}-${i}" class="bq-op" data-href="${esc(e.href)}">${marcaHtml(e)}<span><b>${esc(e.n)}</b><small>${esc(e.tipo)}</small></span></li>`).join('')
        : `<li class="bq-vacio" role="presentation">${IND ? T('No encontramos ese equipo. Revisá cómo se escribe o probá con parte del nombre.', 'No team found. Check the spelling or try part of the name.') : T('Cargando equipos…', 'Loading teams…')}</li>`) + todo;
      lista.hidden = false; inp.setAttribute('aria-expanded', 'true'); marcar();
    };
    const ops = () => [...lista.querySelectorAll('.bq-op')];
    const marcar = () => { ops().forEach((o, i) => o.setAttribute('aria-selected', i === act ? 'true' : 'false'));
      const o = ops()[act]; if (o) { inp.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({block: 'nearest'}); } else inp.removeAttribute('aria-activedescendant'); };
    const ir = href => { if (!href) return; inp.value = ''; memo.v = ''; memo.foco = false; pintar(); alElegir && alElegir(); if (location.hash === href) { try { A.rerender(); } catch (e) { /* nada */ } } else location.hash = href; };
    inp.addEventListener('input', pintar);
    inp.addEventListener('focus', () => { if (inp.value.trim()) pintar(); });
    inp.addEventListener('keydown', e => {
      const n = ops().length;
      if (e.key === 'ArrowDown' && n) { e.preventDefault(); act = (act + 1) % n; marcar(); }
      else if (e.key === 'ArrowUp' && n) { e.preventDefault(); act = (act - 1 + n) % n; marcar(); }
      else if (e.key === 'Enter') { e.preventDefault(); const o = ops()[act >= 0 ? act : n - 1]; if (o) ir(o.dataset.href); }
      else if (e.key === 'Escape') { if (inp.value) { inp.value = ''; pintar(); } else alElegir && alElegir(true); }
    });
    lista.addEventListener('mousedown', e => e.preventDefault()); /* que el clic no cierre antes de elegir */
    lista.addEventListener('click', e => { const o = e.target.closest('.bq-op'); if (o) ir(o.dataset.href); });
    caja._pintar = pintar;
    return inp;
  }
  const cajaHtml = (cls, ph) => `<div class="bq-caja ${cls}" role="search"><label class="bq-campo">${LUPA}<span class="bq-sr">${T('Buscar equipo', 'Search team')}</span>
    <input type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(ph)}"></label>
    <ul class="bq-lista" role="listbox" aria-label="${T('Equipos encontrados', 'Teams found')}" hidden></ul></div>`;

  /* ---------- panel del encabezado ---------- */
  let panel = null, btn = null, inpPanel = null;
  function abrir() {
    if (!panel) {
      panel = document.createElement('div'); panel.className = 'bq-panel'; panel.hidden = true;
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', T('Buscar equipo', 'Search team'));
      panel.innerHTML = `<div class="bq-velo" data-bq-cerrar></div><div class="bq-hoja"><div class="bq-fila">${cajaHtml('bq-en-panel', T('Escribí el equipo: Boca, Barça, Argentina…', 'Type a team: Boca, Barça, Argentina…'))}<button type="button" class="bq-cerrar" data-bq-cerrar aria-label="${T('Cerrar buscador', 'Close search')}">✕</button></div>
        <p class="bq-ayuda">${T('Elegí un equipo y te llevamos a su perfil. Con Enter vas al primero.', 'Pick a team to open its profile. Enter opens the first one.')}</p></div>`;
      document.body.appendChild(panel);
      inpPanel = montar(panel.querySelector('.bq-caja'), () => cerrar());
      panel.addEventListener('click', e => { if (e.target.closest('[data-bq-cerrar]')) cerrar(); });
      panel.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar();
        if (e.key === 'Tab') { const f = [...panel.querySelectorAll('input,button')]; const i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } });
    }
    panel.hidden = false; document.documentElement.classList.add('bq-abierto'); if (btn) btn.setAttribute('aria-expanded', 'true');
    setTimeout(() => inpPanel.focus(), 30);
  }
  function cerrar() {
    if (!panel || panel.hidden) return; panel.hidden = true; document.documentElement.classList.remove('bq-abierto');
    if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.focus({preventScroll: true}); }
  }
  function ponerBoton() {
    const marca = document.querySelector('header.top .marca'); if (!marca) return;
    btn = marca.querySelector('.bq-btn');
    if (!btn) {
      btn = document.createElement('button'); btn.type = 'button'; btn.className = 'bq-btn';
      btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', abrir);
    }
    btn.innerHTML = `${LUPA}<span class="bq-btn-t">${T('Buscar equipo', 'Search team')}</span><kbd class="bq-kbd" aria-hidden="true">/</kbd>`;
    btn.setAttribute('aria-label', T('Buscar equipo', 'Search team'));
    btn.title = T('Buscar equipo (atajo: /)', 'Search team (shortcut: /)');
    const ref = marca.querySelector('.cv2-capbtn') || marca.querySelector('#btnModo') || marca.querySelector('.avatar');
    if (btn.parentNode !== marca || btn.nextElementSibling !== ref) marca.insertBefore(btn, ref || null);
    ajustar();
  }
  /* en celulares muy angostos, con el botón "volver" visible, no entra todo: ahí la lupa se oculta
     (queda la caja del Inicio y "Buscar" del menú) para no cortar el encabezado */
  function ajustar() {
    const marca = btn && btn.parentNode; if (!marca) return;
    btn.classList.remove('bq-oculto');
    if (innerWidth < 600 && (marca.scrollWidth > marca.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1)) btn.classList.add('bq-oculto');
  }
  addEventListener('resize', () => { clearTimeout(ajustar._t); ajustar._t = setTimeout(ajustar, 120); });
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault(); abrir();
  });

  /* ---------- caja en el Inicio de Analytics ---------- */
  const vI = V.inicio;
  if (typeof vI === 'function') V.inicio = function (...a) {
    const h = vI.apply(this, a);
    return typeof h === 'string' ? `<section class="bq-inicio" aria-label="${T('Buscá tu equipo', 'Find your team')}"><h2 class="bq-inicio-t">${T('Buscá tu equipo', 'Find your team')}</h2>${cajaHtml('bq-en-inicio', T('Escribí el nombre: River, Real Madrid, Brasil…', 'Type a name: River, Real Madrid, Brazil…'))}</section>` + h : h;
  };
  /* si la pantalla se vuelve a dibujar mientras se escribe (en vivo, idioma), se conserva lo escrito y el foco */
  const memo = {v: '', foco: false};
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('.bq-en-inicio')) { memo.v = e.target.value; memo.foco = true; } });
  document.addEventListener('focusout', e => { if (e.target.closest && e.target.closest('.bq-en-inicio')) setTimeout(() => { const a = document.activeElement; memo.foco = !!(a && a.closest && a.closest('.bq-en-inicio')) || !document.body.contains(e.target); }, 0); });
  function montarInicio() {
    document.querySelectorAll('#app .bq-en-inicio:not([data-bq])').forEach(c => { c.dataset.bq = '1'; const i = montar(c);
      if (memo.foco && memo.v && !i.value) { i.value = memo.v; i.focus({preventScroll: true}); c._pintar(); } });
  }
  function refrescar() {
    ponerBoton(); montarInicio();
    document.querySelectorAll('.bq-caja').forEach(c => { const i = c.querySelector('input'); if (c._pintar && i && i.value.trim() && document.activeElement === i) c._pintar(); });
  }
  /* el encabezado y #app se vuelven a dibujar: se reengancha sin tocar otras capas */
  const app = document.getElementById('app');
  if (app) new MutationObserver(() => { if (app.querySelector('.bq-en-inicio:not([data-bq])')) montarInicio(); }).observe(app, {childList: true, subtree: true});
  const head = document.querySelector('header.top');
  if (head) new MutationObserver(() => { const m = head.querySelector('.marca'); if (m && (!m.contains(btn) || (m.querySelector('.cv2-capbtn') && btn.nextElementSibling !== m.querySelector('.cv2-capbtn')))) ponerBoton(); }).observe(head, {childList: true, subtree: true});
  window.addEventListener('hashchange', () => { cerrar(); setTimeout(refrescar, 0); setTimeout(ajustar, 600); });
  /* catálogo nuevo cuando llegan selecciones o cambia el idioma */
  window.addEventListener('ad:idioma', () => { CAT = null; refrescar(); });
  refrescar();
  if (S.P && /^#inicio$/.test(location.hash) && !document.querySelector('#app .bq-inicio')) { try { A.rerender(); } catch (e) { /* se dibuja en la próxima vista */ } }
  A.buscadorEquipos = {abrir, cerrar, buscar};
})();
