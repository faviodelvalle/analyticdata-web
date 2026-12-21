/* TODO NEGRO · AnalyticData (FAVIO 19-dic-2026: "todavía está en azul… no tenemos toda la página web en negra")
   Muchos módulos (de distintas etapas) escriben sus fondos azul noche con colores fijos (#131D33, #0F172A, #22304D…)
   en hojas .css, en <style> que agregan al cargar o en style="" de su HTML. Este archivo los pasa a la escala negra
   del tema (las mismas variables --dv-* de monitor.css) sin tocar los archivos de cada módulo:
   - solo cambia FONDOS, BORDES y SOMBRAS (nunca el color del texto ni los acentos: cian, verde, rojo, violeta);
   - solo colores oscuros con tinte azul (azul noche); los grises, verdes y los azules vivos de acento no se tocan;
   - corre al cargar, con cada hoja o <style> nuevo y con cada HTML que pinta la app.
   Apagado: NEGRO = false (vuelve todo a como lo dejó cada módulo). Prueba: pruebas/partidos_compacto_aceptacion.js */
(function () {
  'use strict';
  const NEGRO = true;
  if (!NEGRO || !document.documentElement.classList.contains('tema-negro')) return;
  /* escala negra del tema (monitor.css, html.tema-negro), de la más oscura a la más clara */
  const ESCALA = [[14, [7, 9, 10]], [22, [7, 9, 10]], [32, [12, 16, 19]], [42, [18, 22, 29]], [55, [27, 33, 43]], [72, [38, 46, 58]], [95, [56, 66, 79]]];
  const PROPS = /^(background|background-color|background-image|border|border-(top|right|bottom|left)(-color)?|border-color|box-shadow|outline|outline-color|--.*)$/;
  const cache = new Map();
  function aNegro(r, g, b) {
    /* azul noche: oscuro, el azul manda y no es un cian/verde de acento */
    /* fuerte tinte azul: b − r ≥ 21 y b ≥ 1,8 × r. Así la propia escala negra (#262E3A, #38424F…) y los grises pizarra quedan igual */
    if (Math.max(r, g, b) > 0x5A || b - r < 21 || b < 1.8 * Math.max(r, 1) || b < g || g - r > 22) return null;
    const y = 0.3 * r + 0.59 * g + 0.11 * b;
    for (const [tope, c] of ESCALA) if (y < tope) return c;
    return ESCALA[ESCALA.length - 1][1];
  }
  const hex2 = (n) => n.toString(16).padStart(2, '0');
  /* reemplaza dentro de un valor CSS: #rgb, #rrggbb, #rrggbbaa, rgb() y rgba() */
  function valor(v) {
    if (!v || (v.indexOf('#') < 0 && v.indexOf('rgb') < 0)) return v;
    if (cache.has(v)) return cache.get(v);
    let out = v.replace(/#([0-9a-f]{3,8})\b/gi, (m, h) => {
      if (![3, 4, 6, 8].includes(h.length)) return m;
      const x = h.length <= 4 ? h.split('').map((c) => c + c).join('') : h;
      const c = aNegro(parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16));
      return c ? '#' + c.map(hex2).join('') + (x.length === 8 ? x.slice(6, 8) : '') : m;
    });
    out = out.replace(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*([,/]\s*[\d.%]+)?\s*\)/gi, (m, r, g, b, a) => {
      const c = aNegro(+r, +g, +b);
      return c ? (a ? `rgba(${c.join(', ')}, ${a.replace(/^[,/]\s*/, '')})` : `rgb(${c.join(', ')})`) : m;
    });
    cache.set(v, out);
    return out;
  }
  /* con var() adentro, el navegador guarda el valor en la forma corta (background, border…) y deja vacías las largas */
  const CORTAS = ['background', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'outline'];
  function cambiar(st, p) {
    const v = st.getPropertyValue(p); if (!v) return;
    const n = valor(v); if (n !== v) st.setProperty(p, n, st.getPropertyPriority(p));
  }
  function decl(st) {
    for (let i = 0; i < st.length; i++) if (PROPS.test(st[i])) cambiar(st, st[i]);
    for (const p of CORTAS) cambiar(st, p);
  }
  function reglas(lista) {
    for (const r of lista) {
      if (r.style) decl(r.style);
      if (r.cssRules) reglas(r.cssRules);
    }
  }
  const hechas = new WeakSet();
  function hoja(s) {
    if (!s || hechas.has(s)) return;
    let L; try { L = s.cssRules; } catch (e) { return; } // otra procedencia (fuentes): no se puede ni hace falta
    if (!L) return;
    hechas.add(s); reglas(L);
  }
  function hojas() { for (const s of document.styleSheets) hoja(s); }
  function enLinea(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    if (raiz.hasAttribute && raiz.hasAttribute('style')) decl(raiz.style);
    for (const el of raiz.querySelectorAll('[style]')) decl(el.style);
  }
  /* hoja <style> que un módulo vuelve a escribir: se vuelve a pasar */
  function estilo(el) { if (el.sheet) { hechas.delete(el.sheet); hoja(el.sheet); } }
  hojas();
  document.addEventListener('DOMContentLoaded', () => { hojas(); enLinea(document.body); });
  window.addEventListener('load', () => { hojas(); enLinea(document.body); });
  document.addEventListener('load', (e) => { if (e.target && e.target.tagName === 'LINK') hoja(e.target.sheet); }, true);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'attributes') { if (m.target.style) decl(m.target.style); continue; }
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) { if (n.parentNode && n.parentNode.tagName === 'STYLE') estilo(n.parentNode); continue; }
        if (n.tagName === 'STYLE') estilo(n); else if (n.tagName === 'LINK') hoja(n.sheet); else enLinea(n);
      }
      if (m.target && m.target.tagName === 'STYLE') estilo(m.target);
    }
  }).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['style']});
  window.ADNegro = {valor, aNegro, hojas}; // corre en el <head>, antes de que exista ADX
})();
