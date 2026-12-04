/* AnalyticData · Avance del proyecto (pedido de FAVIO, 2-dic-2026).
   Archivo propio: no modifica Analytic, Tactical ni Creator Studio. Solo usa window.ADX (expuesto al final de app.js).
   Lee data/avance.json (porcentajes estimados, nota por parte e historial). Las mejoras nocturnas actualizan ese archivo.
   Ruta: #avance. Además agrega una franja con el avance total en la portada y un acceso en la página de la empresa. */
(() => {
const A = window.ADX; if (!A) return;
const {V, S, esc, lpTop} = A;
const Lg = (es, en) => S.cfg && S.cfg.lang === 'en' ? en : es;
const D = {datos: null, err: null, pedido: false};
const nf = x => Number(x).toLocaleString('es-AR', {maximumFractionDigits: 0});
const fmtF = f => { const [y, m, d] = String(f).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const enRuta = () => { const h = location.hash.slice(1) || 'portada'; return h === 'avance' || h === 'portada' || h.startsWith('portada-') || h === 'empresa' || h.startsWith('empresa-'); };

function cargar() {
  if (D.pedido) return; D.pedido = true;
  fetch('data/avance.json', {cache: 'no-store'}).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(d => { D.datos = d; if (enRuta()) A.rerender(); })
    .catch(e => { D.err = String(e); if (location.hash.slice(1) === 'avance') A.rerender(); });
}
const total = (P) => { const w = P.reduce((s, p) => s + (p.peso || 1), 0); return w ? P.reduce((s, p) => s + p.pct * (p.peso || 1), 0) / w : 0; };
const totalHist = (h, P) => total(P.map(p => ({peso: p.peso, pct: h[p.id] ?? p.pct})));

const barra = (pct, color, alto = 12, etiqueta = '') => `<div class="av-bar" style="--c:${color};--h:${alto}px" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" ${etiqueta ? `aria-label="${esc(etiqueta)}"` : ''}><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;

function curva(H, P) {
  if (!H || H.length < 2) return `<p class="av-mute">${Lg('El gráfico de evolución aparece desde la segunda medición. Cada noche se agrega un punto.', 'The trend chart appears from the second measurement onward. A point is added every night.')}</p>`;
  const W = 600, Hh = 140, pad = 24, n = H.length, xs = i => pad + (W - 2 * pad) * i / (n - 1), ys = v => Hh - pad - (Hh - 2 * pad) * v / 100;
  const pts = H.map((h, i) => [xs(i), ys(totalHist(h, P))]);
  return `<svg class="av-curva" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${Lg('Evolución del avance total', 'Total progress over time')}">
   ${[0, 25, 50, 75, 100].map(v => `<line x1="${pad}" x2="${W - pad}" y1="${ys(v)}" y2="${ys(v)}" stroke="#ffffff10"/><text x="${pad - 6}" y="${ys(v) + 4}" text-anchor="end">${v}</text>`).join('')}
   <polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#22D3EE" stroke-width="2"/>
   ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#22D3EE"><title>${fmtF(H[i].fecha)} · ${nf(totalHist(H[i], P))}%</title></circle>`).join('')}
   <text x="${pad}" y="${Hh - 4}">${fmtF(H[0].fecha)}</text><text x="${W - pad}" y="${Hh - 4}" text-anchor="end">${fmtF(H[n - 1].fecha)}</text></svg>`;
}

V.avance = () => {
  cargar();
  const d = D.datos;
  const cab = `<section class="x-ph"><span class="x-kick">${Lg('Avance del proyecto', 'Project progress')}</span><h1>${Lg('Cuánto falta para la versión 1.0', 'How far we are from version 1.0')}</h1><p>${Lg('Porcentaje general y por producto. Se actualiza cada noche con las mejoras automáticas.', 'Overall and per-product percentage. Updated every night by the automatic improvements.')}</p></section>`;
  if (!d) return `<div class="lp lp-in">${lpTop('empresa')}<div class="x-corp">${cab}<section class="x-box"><p>${D.err ? Lg('No se pudo leer el archivo de avance. ', 'Could not read the progress file. ') + esc(D.err) : Lg('Cargando…', 'Loading…')}</p></section></div></div>`;
  const P = d.partes || [], T = total(P), H = d.historial || [], prev = H.length > 1 ? H[H.length - 2] : null;
  const delta = p => { if (!prev || prev[p.id] == null) return ''; const x = p.pct - prev[p.id]; return x ? `<span class="av-d ${x > 0 ? 'up' : 'dn'}">${x > 0 ? '+' : ''}${nf(x)}</span>` : ''; };
  const dT = prev ? T - totalHist(prev, P) : 0;
  return `<div class="lp lp-in">${lpTop('empresa')}<div class="x-corp av">
  ${cab}
  <section class="av-total"><div class="av-tt"><div><span class="x-kick">${Lg('Avance general', 'Overall progress')}</span><b class="av-big">${nf(T)}<small>%</small></b>${dT ? `<span class="av-d ${dT > 0 ? 'up' : 'dn'}">${dT > 0 ? '+' : ''}${nf(dT)} ${Lg('desde la medición anterior', 'since last measurement')}</span>` : ''}</div>
   <div class="av-meta"><span class="av-tag">${Lg('Estimación', 'Estimate')}</span><span>${Lg('Actualizado', 'Updated')} ${fmtF(d.actualizado)}</span></div></div>
   ${barra(T, '#22D3EE', 18, Lg('Avance general', 'Overall progress'))}
   <div class="av-mix" aria-hidden="true">${P.map(p => `<span style="--c:${p.color};flex:${p.peso}"><i style="width:${p.pct}%"></i></span>`).join('')}</div>
   <div class="av-ley">${P.map(p => `<span><i style="background:${p.color}"></i>${esc(p.nombre)} · ${Lg('peso', 'weight')} ${p.peso}%</span>`).join('')}</div></section>
  <section class="av-grid">${P.map(p => `<article class="av-card" style="--c:${p.color}"><header><h2>${esc(p.nombre)}</h2><span class="av-pct">${nf(p.pct)}%${delta(p)}</span></header>
   ${barra(p.pct, p.color, 10, p.nombre)}
   <p>${esc(p.nota || '')}</p>${p.siguiente ? `<p class="av-sig"><b>${Lg('Lo próximo', 'Next')}:</b> ${esc(p.siguiente)}</p>` : ''}</article>`).join('')}</section>
  <section class="x-box"><span class="x-kick">${Lg('Evolución', 'Trend')}</span>${curva(H, P)}
   ${H.length ? `<ul class="av-hist">${H.slice(-8).reverse().map(h => `<li><b>${fmtF(h.fecha)}</b><span>${nf(totalHist(h, P))}%</span><small>${esc(h.nota || '')}</small></li>`).join('')}</ul>` : ''}</section>
  <section class="x-box"><span class="x-kick">${Lg('Cómo se mide', 'How it is measured')}</span><p class="av-mute">${esc(d.metodo || '')}</p></section>
  </div></div>`;
};

/* franja en la portada y acceso en la empresa (se agregan después de cada render, sin tocar app.js) */
function franja() {
  const d = D.datos; if (!d) return '';
  const P = d.partes || [], T = total(P);
  return `<a class="av-strip" href="#avance"><div class="av-st"><span class="x-kick">${Lg('Avance del proyecto', 'Project progress')}</span><b>${nf(T)}%</b><small>${Lg('Estimación', 'Estimate')} · ${fmtF(d.actualizado)}</small></div>
   <div class="av-sb">${barra(T, '#22D3EE', 12, Lg('Avance general', 'Overall progress'))}<div class="av-mini">${P.map(p => `<span style="--c:${p.color}"><em>${esc(p.nombre)}</em>${barra(p.pct, p.color, 5, p.nombre)}<b>${nf(p.pct)}%</b></span>`).join('')}</div></div>
   <span class="av-ver">${Lg('Ver detalle', 'See details')} →</span></a>`;
}
const prevDespues = A.despues;
A.despues = function (v) {
  if (typeof prevDespues === 'function') { try { prevDespues.apply(this, arguments); } catch (e) { console.error(e); } }
  try {
    if (v === 'avance') document.body.classList.add('corp');
    if (v === 'portada' || v === 'empresa') {
      cargar();
      const foot = document.querySelector('#app .lp-foot') || document.querySelector('#app .pfoot');
      if (foot && !document.querySelector('#app .av-strip') && D.datos) foot.insertAdjacentHTML('beforebegin', franja());
      const nav = document.querySelector('#app .lp-foot nav') || document.querySelector('#app .pfoot nav');
      if (nav && !nav.querySelector('a[href="#avance"]')) nav.insertAdjacentHTML('afterbegin', `<a href="#avance">${Lg('Avance', 'Progress')}</a>`);
    }
  } catch (e) { console.error(e); }
};

const css = `
.av-bar{height:var(--h);border-radius:99px;background:#ffffff12;overflow:hidden}.av-bar i{display:block;height:100%;border-radius:inherit;background:var(--c);transition:width .8s ease}
.av-total{border:1px solid #1E293B;border-radius:14px;padding:clamp(16px,3vw,28px);background:#0E1626;display:flex;flex-direction:column;gap:14px}
.av-tt{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}.av-big{display:block;font:800 clamp(44px,7vw,72px)/1 Montserrat,Inter;color:#E2E8F0}.av-big small{font-size:.45em;color:#94A3B8;margin-left:4px}
.av-meta{display:flex;flex-direction:column;align-items:flex-end;gap:6px;color:#94A3B8;font-size:13px}.av-tag{border:1px solid #F59E0B66;color:#FCD34D;border-radius:99px;padding:2px 10px;font-size:12px}
.av-d{display:inline-block;font-size:13px;margin-left:8px;color:#94A3B8}.av-d.up{color:#4ADE80}.av-d.dn{color:#F87171}
.av-mix{display:flex;gap:4px;height:8px}.av-mix span{background:#ffffff12;border-radius:99px;overflow:hidden;min-width:0}.av-mix i{display:block;height:100%;background:var(--c)}
.av-ley{display:flex;flex-wrap:wrap;gap:6px 16px;color:#94A3B8;font-size:12.5px}.av-ley i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;vertical-align:middle}
.av-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px}
.av-card{border:1px solid #1E293B;border-top:3px solid var(--c);border-radius:12px;padding:16px;background:#0E1626;display:flex;flex-direction:column;gap:10px;min-width:0}
.av-card header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.av-card h2{font:700 17px/1.2 Montserrat,Inter;margin:0}.av-pct{font:800 24px/1 Montserrat,Inter;color:var(--c);white-space:nowrap}
.av-card p{margin:0;color:#CBD5E1;font-size:14px;line-height:1.5}.av-card .av-sig{color:#94A3B8;font-size:13px}.av-mute{color:#94A3B8;font-size:14px}
.av-curva{width:100%;height:auto;max-height:200px;margin-top:8px}.av-curva text{fill:#64748B;font-size:11px}
.av-hist{list-style:none;padding:0;margin:12px 0 0;display:flex;flex-direction:column}.av-hist li{display:grid;grid-template-columns:90px 52px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid #1E293B;font-size:13.5px}.av-hist small{color:#94A3B8}
.av-strip{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:18px 28px;align-items:center;border:1px solid #1E293B;border-radius:14px;padding:18px clamp(16px,2.5vw,28px);background:#0E1626;color:#E2E8F0;text-decoration:none}
.av-strip:hover{border-color:#22D3EE55}.av-st{display:flex;flex-direction:column}.av-st b{font:800 38px/1.05 Montserrat,Inter}.av-st small{color:#94A3B8;font-size:12px}
.av-mini{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:12px}.av-mini span{display:flex;flex-direction:column;gap:4px;min-width:0}.av-mini em{font-style:normal;color:#94A3B8;font-size:12px;line-height:1.25;overflow-wrap:anywhere}.av-mini b{font-size:13px;color:#E2E8F0;color:color-mix(in srgb,var(--c) 50%,#fff)}
.av-ver{color:#22D3EE;font-size:14px;white-space:nowrap}
@media(max-width:760px){.av-strip{grid-template-columns:1fr}.av-mini{grid-template-columns:repeat(2,minmax(0,1fr))}.av-meta{align-items:flex-start}.av-hist li{grid-template-columns:80px 44px minmax(0,1fr)}}
@media(prefers-reduced-motion:reduce){.av-bar i{transition:none}}body.sin-anim .av-bar i{transition:none}`;
const st = document.createElement('style'); st.id = 'av-css'; st.textContent = css; document.head.appendChild(st);

cargar();
})();
