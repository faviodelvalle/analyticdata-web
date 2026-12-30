/* AnalyticData · Avance del proyecto (pedido de FAVIO, 2-dic-2026).
   Archivo propio: no modifica Analytic, Tactical ni Creator Studio. Solo usa window.ADX (expuesto al final de app.js).
   Lee data/avance.json › etapa (puntos con estado listo, curso o pendiente, según la auditoría).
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
/* 30-dic-2026: se muestra el estado comprobado de cada parte (listo, en curso, pendiente). El porcentaje estimado del 8-dic
   queda guardado en data/avance.json (partes, historial) pero ya no se publica: no se podía comprobar. */
const EST = () => [['listo', Lg('Listo', 'Done')], ['curso', Lg('En curso', 'In progress')], ['pendiente', Lg('Pendiente', 'Pending')]];
const puntos = () => (D.datos && D.datos.etapa && D.datos.etapa.puntos) || [];
const cuenta = (e) => puntos().filter((x) => x.e === e).length;

V.avance = () => {
  cargar();
  const cab = `<section class="x-ph"><span class="x-kick">${Lg('Avance del proyecto', 'Project progress')}</span><h1>${Lg('Qué está listo y qué falta en AD Analytics', 'What is done and what is left in AD Analytics')}</h1><p>${Lg('Estado comprobado de cada parte, sin porcentajes estimados.', 'Verified status of each part, with no estimated percentages.')}</p></section>`;
  const E = D.datos && D.datos.etapa;
  if (!E) return `<div class="lp lp-in">${lpTop('empresa')}<div class="x-corp">${cab}<section class="x-box"><p>${D.err || D.datos ? Lg('No se pudo leer el archivo de avance. ', 'Could not read the progress file. ') + esc(D.err || '') : Lg('Cargando…', 'Loading…')}</p></section></div></div>`;
  return `<div class="lp lp-in">${lpTop('empresa')}<div class="x-corp av">${cab}
  <p class="av-mute">${Lg('Actualizado', 'Updated')} ${fmtF(E.actualizado)} · ${esc(E.fuente || '')}</p>
  <div class="av-cols">${EST().map(([e, t]) => `<section class="av-col ${e}"><h2>${t} <b>${nf(cuenta(e))}</b></h2><ul>${puntos().filter((x) => x.e === e).map((x) => `<li><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul></section>`).join('')}</div>
  </div></div>`;
};

/* franja en la portada y acceso en la empresa (se agregan después de cada render, sin tocar app.js) */
function franja() {
  if (!puntos().length) return '';
  return `<a class="av-strip" href="#avance"><div class="av-st"><span class="x-kick">${Lg('Avance de AD Analytics', 'AD Analytics progress')}</span><small>${Lg('Actualizado', 'Updated')} ${fmtF(D.datos.etapa.actualizado)}</small></div>
   <div class="av-sum">${EST().map(([e, t]) => `<span class="${e}"><b>${nf(cuenta(e))}</b> ${e === 'listo' ? Lg('partes listas', 'parts done') : e === 'pendiente' ? Lg('pendientes', 'pending') : t.toLowerCase()}</span>`).join('')}</div>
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
.av-mute{color:#94A3B8;font-size:14px;margin:0}
.av-cols{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
@media(min-width:768px){.av-cols{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(min-width:1100px){.av-cols{grid-template-columns:repeat(3,minmax(0,1fr))}}
.av-col{border:1px solid #1C2529;border-radius:12px;padding:16px;background:#0C1013;min-width:0;--c:#5EEAD4}.av-col.curso,.av-sum .curso{--c:#FCD34D}.av-col.pendiente,.av-sum .pendiente{--c:#CBD5E1}.av-sum .listo{--c:#5EEAD4}
.av-col h2{display:flex;justify-content:space-between;font-size:17px;margin:0 0 6px;color:var(--c)}
.av-col ul{list-style:none;margin:0;padding:0}.av-col li{display:flex;flex-direction:column;gap:2px;padding:10px 0;border-top:1px solid #1C2529;font-size:14px;line-height:1.45}.av-col li b{color:#F1F5F9}.av-col li span{color:#A3B1C2}
.av-strip{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px 28px;align-items:center;border:1px solid #1C2529;border-radius:14px;padding:16px clamp(16px,2.5vw,28px);background:#0C1013;color:#E2E8F0;text-decoration:none}
.av-strip:hover{border-color:#22D3EE55}.av-st{display:flex;flex-direction:column}.av-st small{color:#94A3B8;font-size:12px}
.av-sum{display:flex;flex-wrap:wrap;gap:6px 24px;font-size:14px;color:#CBD5E1}.av-sum b{font-size:24px;color:var(--c)}
.av-ver{color:#22D3EE;font-size:14px;white-space:nowrap}
@media(max-width:760px){.av-strip{grid-template-columns:minmax(0,1fr)}}`;
const st = document.createElement('style'); st.id = 'av-css'; st.textContent = css; document.head.appendChild(st);

cargar();
})();
