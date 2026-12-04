/* =====================================================================
   INSIGNIAS PROPIAS · AnalyticData (decisión de FAVIO, 2026-12-04)
   Los escudos de clubes y los logos de ligas son marcas de sus dueños. Por eso la web muestra
   insignias propias: una forma única con la sigla del equipo (o de la liga) y colores de la paleta
   de AnalyticData, asignados siempre igual para cada equipo.
   - No se borra ningún dato: la ruta original queda guardada en .escudo de cada equipo y liga.
     Las imágenes de web/img/ siguen en la carpeta, pero la web ya no las pide.
   - Se carga ANTES de app.js y cambia solo la respuesta de data/catalogo.json, así que funciona igual
     en Analytics, Tactical, Creator y en cualquier tamaño (las insignias usan el mismo lugar que los escudos).
   - Para volver atrás alcanza con quitar el <script src="insignias.js"> de index.html.
   ===================================================================== */
(function () {
  'use strict';
  /* fondos oscuros (texto blanco con contraste ≥ 4,5:1) y franjas claras */
  const FONDO = ['#1E3A8A', '#9F1239', '#166534', '#7C2D12', '#581C87', '#0F766E', '#92400E', '#334155', '#BE123C', '#075985', '#3F6212', '#6D28D9', '#0E7490', '#A21CAF', '#B45309', '#1D4ED8'];
  const FRANJA = ['#F8FAFC', '#FACC15', '#38BDF8', '#F87171', '#4ADE80', '#FDBA74', '#C4B5FD', '#00E5FF'];
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const escXml = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'})[c]);
  const sigla = (tla, n) => {
    const t = (tla || '').replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑ]/g, '').toUpperCase();
    if (t) return t.slice(0, 3);
    const p = String(n || '?').replace(/\b(FC|CF|SC|AC|AS|SV|CD|SD|UD|RC|AFC|CA|SE)\b/gi, '').trim().split(/\s+/).filter(Boolean);
    return (p.length > 1 ? p.slice(0, 3).map(x => x[0]).join('') : (p[0] || '?').slice(0, 3)).toUpperCase();
  };
  const svg = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  const FUENTE = "font-family='Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif' font-weight='800' text-anchor='middle'";

  /* equipo: escudo de forma propia, color de fondo + franja diagonal + sigla */
  function insigniaEquipo(id, e) {
    const h = hash((e && e.n) || id), f = FONDO[h % FONDO.length], z = FRANJA[(h >>> 8) % FRANJA.length];
    const t = escXml(sigla(e && e.tla, e && e.n)), fs = t.length > 2 ? 11.5 : 15;
    return svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><defs><clipPath id='k'><path d='M20 2l15 5v12c0 9.5-6.3 16.2-15 19-8.7-2.8-15-9.5-15-19V7z'/></clipPath></defs><g clip-path='url(#k)'><rect width='40' height='40' fill='${f}'/><path d='M-4 33L44 13v6L-4 39z' fill='${z}' opacity='.9'/></g><path d='M20 2l15 5v12c0 9.5-6.3 16.2-15 19-8.7-2.8-15-9.5-15-19V7z' fill='none' stroke='#ffffff' stroke-opacity='.35' stroke-width='1.2'/><text x='20' y='24' font-size='${fs}' ${FUENTE} fill='#fff' stroke='${f}' stroke-width='2.4' paint-order='stroke'${t.length > 2 ? " textLength='24' lengthAdjust='spacingAndGlyphs'" : ''}>${t}</text></svg>`);
  }
  /* liga o copa: cuadrado redondeado con su color y su código */
  function insigniaLiga(c) {
    const f = /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : FONDO[hash(c.c) % FONDO.length];
    const t = escXml(String(c.c || sigla('', c.n)).slice(0, 3).toUpperCase()), fs = t.length > 2 ? 12 : 14;
    return svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><rect x='2' y='2' width='36' height='36' rx='10' fill='${f}'/><rect x='2.6' y='2.6' width='34.8' height='34.8' rx='9.4' fill='none' stroke='#fff' stroke-opacity='.35' stroke-width='1.2'/><text x='20' y='25' font-size='${fs}' ${FUENTE} fill='#fff' stroke='#0B1222' stroke-opacity='.55' stroke-width='2.2' paint-order='stroke'>${t}</text></svg>`);
  }

  function transformar(d) {
    try {
      const E = d && d.equipos;
      if (E) for (const id of Object.keys(E)) { const e = E[id]; if (!e) continue; if (e.e && !e.escudo) e.escudo = e.e; e.e = insigniaEquipo(id, e); }
      const C = d && d.competiciones;
      if (Array.isArray(C)) for (const c of C) { if (!c) continue; if (c.e && !c.escudo) c.escudo = c.e; c.e = insigniaLiga(c); } /* siempre: aunque el catálogo venga sin imagen (e: null) */
    } catch (e) { /* si algo falla, quedan los datos como vinieron */ }
    return d;
  }

  const f0 = window.fetch && window.fetch.bind(window);
  if (f0) window.fetch = function (u, o) {
    const url = typeof u === 'string' ? u : (u && u.url) || '';
    const p = f0(u, o);
    if (!/(^|\/)data\/catalogo\.json(\?|$)/.test(url)) return p;
    return p.then(r => !r.ok ? r : r.clone().json().then(d => new Response(JSON.stringify(transformar(d)), {status: r.status, statusText: r.statusText, headers: {'content-type': 'application/json'}})).catch(() => r));
  };

  /* texto de créditos: los escudos ya no vienen de football-data.org */
  const credito = () => document.querySelectorAll('p.sub').forEach(p => {
    for (const n of p.childNodes) if (n.nodeType === 3 && n.nodeValue.includes('Escudos: football-data.org')) n.nodeValue = n.nodeValue.replace('Escudos: football-data.org.', 'Insignias propias de AnalyticData; los escudos oficiales son de cada club.');
  });
  try { new MutationObserver(credito).observe(document.documentElement, {childList: true, subtree: true}); } catch (e) { }

  /* las ligas se mostraban sobre un círculo blanco: la insignia propia no lo necesita */
  try { const st = document.createElement('style'); st.textContent = '.crest.ce[src^="data:"]{background:none!important;padding:0!important;border-radius:0!important}'; (document.head || document.documentElement).appendChild(st); } catch (e) { }

  window.ADINSIGNIAS = {insigniaEquipo, insigniaLiga, sigla, transformar};
})();
