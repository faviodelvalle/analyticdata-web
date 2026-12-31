/* ANÁLISIS IA CON ANALYTICDATA (FAVIO 30-dic-2026): "dentro de mi panel tengo que poder subir print de pantallas y que Analytic me diga
   qué % tengo para que eso se cumpla, y que así también lleve un control de lo que se ganó y se perdió… a veces puede ser una boleta
   que contenga dos imágenes porque es largo… por ahora va a ser mi página, solo para mí".
   - Ruta #analisisia. Se ve SOLO con una sesión real de rol admin (en la web pública, la cuenta de FAVIO). A cualquier otra persona,
     y sin sesión, le muestra "Sección no disponible" y no aparece la entrada. Ocultar es comodidad: los datos son del navegador de quien mira.
   - Reutiliza boleta-ia.js (lector, revisión, % con el motor de Mi análisis, alta en Mi banca) y banca.js (ganado, perdido, ROI). No duplica cálculos.
   - Las capturas se leen en el dispositivo y no se guardan ni se publican. Lo que no se puede estimar dice s/d. Nada pago. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const Lg = (es, en) => (S.cfg && S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg && S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? Lg('s/d', 'n/a') : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const RUTA = 'analisisia';

  const esAdmin = () => { try { const c = A.cuenta; if (!c || !c.estado || c.estado() !== 'listo') return false; const s = c.sesion && c.sesion(); return !!(s && s.rol === 'admin'); } catch (e) { return false; } };
  const ICO = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3v13H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18.5 2.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="currentColor"/></svg>';
  const DESDE_CAPTURA = /captura|screenshot|AnalyticData/i;

  function resumen() {
    const BK = A.banca; if (!BK) return `<p class="alerta info">${Lg('Mi banca no está cargada en esta página.', 'Bankroll not loaded.')}</p>`;
    const b = BK.leer(), M = BK.metricas(b), f = (v) => (v == null ? Lg('s/d', 'n/a') : BK.fmtM(v, b));
    const kp = (t, v, s, c = '') => `<div class="aia-kp ${c}"><small>${t}</small><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div>`;
    const neto = M.L.length ? M.neto : null;
    return `<div class="aia-kps">
      ${kp(Lg('Ganado', 'Won'), M.L.length ? f(M.bruG) : Lg('s/d', 'n/a'), Lg(`${M.gan} ${M.gan === 1 ? 'boleta ganada' : 'boletas ganadas'}`, `${M.gan} won`), 'pos')}
      ${kp(Lg('Perdido', 'Lost'), M.L.length ? f(M.bruP) : Lg('s/d', 'n/a'), Lg(`${M.per} ${M.per === 1 ? 'boleta perdida' : 'boletas perdidas'}`, `${M.per} lost`), 'neg')}
      ${kp(Lg('Resultado neto', 'Net result'), neto == null ? Lg('s/d', 'n/a') : (neto > 0 ? '+' : '') + f(neto), M.roi == null ? Lg('sin boletas liquidadas', 'no settled slips') : `ROI ${(M.roi >= 0 ? '+' : '') + nf(100 * M.roi, 1)} %`, neto == null ? '' : neto >= 0 ? 'pos' : 'neg')}
      ${kp(Lg('En juego', 'In play'), f(M.expo), Lg(`${M.pend} ${M.pend === 1 ? 'pendiente' : 'pendientes'}`, `${M.pend} pending`))}
    </div>`;
  }

  function lista() {
    const BK = A.banca; if (!BK) return '';
    const b = BK.leer(), R = b.reg.filter((r) => DESDE_CAPTURA.test(r.nota || '')).sort((x, y) => (y.fecha + y.t).localeCompare(x.fecha + x.t)).slice(0, 20);
    if (!R.length) return `<p class="cv2-sub">${Lg('Todavía no cargaste boletas desde acá. Cuando agregues una, aparece en esta lista y la marcás como ganada o perdida cuando termine.', 'No slips loaded from here yet.')}</p>`;
    const EST = [['pendiente', Lg('Pendiente', 'Pending')], ['ganado', Lg('Ganada', 'Won')], ['perdido', Lg('Perdida', 'Lost')], ['anulado', Lg('Anulada', 'Void')]];
    return `<ul class="aia-lista">${R.map((r) => { const g = BK.ganancia(r), liq = BK.liquidado(r);
      return `<li><div class="aia-l1"><b>${esc(r.partido || '—')}</b><small>${esc(r.fecha || '')} · ${Lg('cuota', 'odds')} ${nf(r.cuota, 2)} · ${Lg('importe', 'stake')} ${esc(BK.fmtM(r.importe, b))}</small>${r.acontecimiento ? `<small class="aia-ev">${esc(r.acontecimiento)}</small>` : ''}</div>
        <div class="aia-l2"><span class="aia-p"><small>% AD</small><b>${r.prob !== '' && r.prob != null && isFinite(Number(r.prob)) ? nf(Number(r.prob), 1) + ' %' : Lg('s/d', 'n/a')}</b></span>
        <span class="aia-p ${liq ? (g >= 0 ? 'pos' : 'neg') : ''}"><small>${Lg('Resultado', 'Result')}</small><b>${liq ? (g > 0 ? '+' : '') + esc(BK.fmtM(g, b)) : '—'}</b></span>
        <label class="aia-est"><small>${Lg('Estado', 'Status')}</small><select data-bkest="${esc(r.t)}" aria-label="${Lg('Estado de la boleta', 'Slip status')} ${esc(r.partido || '')}">${EST.map(([k, w]) => `<option value="${k}" ${r.estado === k ? 'selected' : ''}>${w}</option>`).join('')}</select></label></div></li>`; }).join('')}</ul>
      <p class="nota"><a href="#banca">${Lg('Ver todo en Mi banca', 'See everything in My bankroll')} ›</a></p>`;
  }

  function vista() {
    if (!esAdmin()) return `<div class="cv2 aia"><div class="cv2-centro"><h1>${Lg('Sección no disponible', 'Section not available')}</h1><p class="cv2-sub">${Lg('Esta sección no existe o tu cuenta no tiene acceso.', 'This section does not exist or your account has no access.')}</p><a class="btn pri" href="#cuenta">${Lg('Ir a Mi cuenta', 'Go to my account')}</a></div></div>`;
    const bol = A.boleta ? A.boleta.bloque() : `<p class="alerta warn">${Lg('El lector de boletas no se cargó. Recargá la página.', 'Slip reader not loaded. Reload.')}</p>`;
    return `<div class="cv2 aia">
      <header class="aia-h"><p class="aia-ruta">AD ANALYTICS · ${Lg('PRIVADO', 'PRIVATE')}</p><h1>${ICO}<span>${Lg('Análisis IA con AnalyticData', 'AI analysis with AnalyticData')}</span></h1>
        <p class="cv2-sub">${Lg('Subí la captura de tu boleta (una o dos si es larga). AnalyticData lee partidos, selecciones y cuotas, te deja corregir y te dice qué probabilidad tiene de cumplirse con nuestra base. Al agregarla queda en tu control de ganado y perdido.', 'Upload your slip screenshot (one or two if long). AnalyticData reads it, lets you fix it and gives the probability from our database. Added slips go to your won/lost tracking.')}</p>
        <p class="aia-priv">${Lg('Solo vos ves esta página. Las capturas se leen en tu dispositivo y no se guardan ni se publican.', 'Only you see this page. Screenshots are read on your device and are not stored or published.')}</p></header>
      <section class="aia-sec" aria-label="${Lg('Ganado y perdido', 'Won and lost')}"><h2>${Lg('Tu control', 'Your tracking')}</h2>${resumen()}</section>
      <section class="aia-sec" aria-label="${Lg('Cargar boleta', 'Load slip')}"><h2>${Lg('Nueva boleta', 'New slip')}</h2>${bol}</section>
      <section class="aia-sec" aria-label="${Lg('Boletas cargadas', 'Loaded slips')}"><h2>${Lg('Boletas cargadas desde acá', 'Slips loaded here')}</h2>${lista()}</section>
    </div>`;
  }
  V[RUTA] = vista;

  /* entrada visible solo para el admin: encabezado, menú lateral, menú del celular y su panel (#cuenta y consola #admin) */
  function entrada(v) {
    const on = esAdmin();
    const quitar = () => document.querySelectorAll('.aia-in').forEach((n) => n.remove());
    if (!on) { quitar(); return; }
    const tx = Lg('Análisis IA', 'AI analysis'), href = '#' + RUTA;
    const side = document.querySelector('#side nav');
    if (side && !side.querySelector('.aia-in')) side.insertAdjacentHTML('afterbegin', `<a class="it aia-in" href="${href}">${ICO}<span>${Lg('Análisis IA con AnalyticData', 'AI analysis with AnalyticData')}</span></a>`);
    const menu = document.getElementById('menu');
    if (menu && !menu.querySelector('.aia-in')) menu.insertAdjacentHTML('beforeend', `<a class="aia-in" href="${href}">${ICO}<span>${tx}</span></a>`);
    document.querySelectorAll('.aia-in').forEach((a) => a.setAttribute('aria-current', v === RUTA ? 'page' : 'false'));
    if (v === 'cuenta' || v === 'admin' || v === 'portal') {
      const app = document.getElementById('app');
      if (app && !app.querySelector('.aia-card, .ngc')) {
        const h = `<a class="aia-card aia-in" href="${href}">${ICO}<span><b>${Lg('Análisis IA con AnalyticData', 'AI analysis with AnalyticData')}</b><small>${Lg('Subí la captura de tu boleta y mirá su % y tu ganado/perdido. Solo vos la ves.', 'Upload your slip screenshot and see its % and your won/lost. Only you see it.')}</small></span><span class="aia-fl" aria-hidden="true">›</span></a>`;
        const h1 = app.querySelector('h1');
        if (h1) h1.insertAdjacentHTML('afterend', h); else app.insertAdjacentHTML('afterbegin', h);
      }
    }
  }
  const d0 = A.despues;
  A.despues = (v) => { if (typeof d0 === 'function') d0(v); try { entrada(v); } catch (e) { /* nada */ } };

  const st = document.createElement('style');
  st.textContent = `#app .aia{max-width:1100px;margin:0 auto;padding:4px 0 24px}
#app .aia-h h1{display:flex;align-items:center;gap:10px;margin:2px 0 6px}#app .aia-h h1 svg{width:28px;height:28px;color:var(--dv-cian,#00E5FF);flex:none}
#app .aia-ruta{font-size:11px;letter-spacing:.12em;color:var(--dv-cian,#00E5FF);margin:0}
#app .aia-priv{font-size:12.5px;color:var(--dv-tx3,#8796B5);border-left:3px solid var(--dv-cian,#00E5FF);padding:4px 10px;margin:8px 0 0}
#app .aia-sec{background:var(--dv-panel,#0B1220);border:1px solid var(--dv-borde,#1E2A44);border-radius:14px;padding:14px;margin:14px 0}
#app .aia-sec h2{font-size:16px;margin:0 0 10px}
#app .aia-kps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
@media (min-width:768px){#app .aia-kps{grid-template-columns:repeat(4,minmax(0,1fr))}}
#app .aia-kp{border:1px solid var(--dv-borde,#1E2A44);border-radius:12px;padding:10px;min-width:0}
#app .aia-kp small,#app .aia-kp em{display:block;font-size:12px;color:var(--dv-tx3,#8796B5);font-style:normal;overflow-wrap:anywhere}
#app .aia-kp b{display:block;font-size:20px;margin:2px 0;overflow-wrap:anywhere}
#app .aia-kp.pos b,#app .aia-p.pos b{color:#37c46f}#app .aia-kp.neg b,#app .aia-p.neg b{color:#ff5a6e}
#app .aia-lista{list-style:none;margin:0;padding:0;display:grid;gap:8px}
#app .aia-lista li{border:1px solid var(--dv-borde,#1E2A44);border-radius:12px;padding:10px;display:grid;gap:8px}
@media (min-width:768px){#app .aia-lista li{grid-template-columns:minmax(0,1fr) auto;align-items:center}}
#app .aia-l1{min-width:0}#app .aia-l1 b{display:block;overflow-wrap:anywhere}#app .aia-l1 small{display:block;color:var(--dv-tx3,#8796B5);font-size:12px;overflow-wrap:anywhere}
#app .aia-l2{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}
#app .aia-p small,#app .aia-est small{display:block;font-size:11px;color:var(--dv-tx3,#8796B5)}#app .aia-est select{min-height:40px}
#app .aia-card{display:flex;align-items:center;gap:12px;border:1px solid var(--dv-cian,#00E5FF);border-radius:14px;padding:12px 14px;margin:10px 0;text-decoration:none;color:inherit;background:rgba(0,229,255,.06)}
#app .aia-card svg{width:26px;height:26px;color:var(--dv-cian,#00E5FF);flex:none}#app .aia-card b{display:block}#app .aia-card small{display:block;color:var(--dv-tx3,#8796B5);font-size:12.5px}
#app .aia-card>span:nth-child(2){flex:1;min-width:0}#app .aia-fl{font-size:22px;color:var(--dv-cian,#00E5FF)}
#app .bol-sumar{border-style:dashed}#app .bol-ncap{font-size:12px;color:var(--dv-cian,#00E5FF);font-weight:500}
.aia-in svg{flex:none}`;
  document.head.appendChild(st);
  A.analisisIA = {esAdmin, vista, VERSION: 'Análisis IA con AnalyticData v1 (2026-12-30)'};
})();
