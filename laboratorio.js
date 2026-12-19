/* LABORATORIO DE MODELOS · estado de cada modelo (Directiva Global Intelligence, punto 9; 19-dic-2026)
   Agrega arriba de #modelos una tabla con qué modelo está en producción, cuál se preserva (40/60), cuál corre en sombra,
   los componentes y las variables rechazadas, con la regla para cambiar cada estado y el registro temporal del ledger.
   Datos: data/modelos/inventario.json (herramientas/inventario_modelos.py). No cambia ningún cálculo de app.js:
   envuelve V.modelos y suma una sección. Lo publicado y lo reconstruido van en columnas separadas. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.V.modelos) return;
  const {V, esc} = A;
  const en = () => !!(window.ADI18N && window.ADI18N.lang && window.ADI18N.lang() === 'en');
  const T = (es, ing) => (en() ? ing : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 4) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pc = (x) => (x == null || !isFinite(x) ? '—' : (100 * x).toLocaleString(loc(), {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' %');
  const D = {inv: null, err: null, cargando: false};
  const ROL = {
    produccion: ['Producción', 'Production', 'lb-pro'], preservado: ['Preservado', 'Preserved', 'lb-pre'],
    sombra: ['En sombra', 'Shadow', 'lb-som'], componente: ['Componente', 'Component', 'lb-com'],
    experimental: ['Experimental', 'Experimental', 'lb-exp'], piso: ['Piso', 'Floor', 'lb-com'],
  };

  function cargar() {
    if (D.inv || D.cargando || D.err) return; D.cargando = true;
    fetch('data/modelos/inventario.json', {cache: 'no-cache'})
      .then((r) => { if (!r.ok) throw new Error('inventario ' + r.status); return r.json(); })
      .then((j) => { D.inv = j; })
      .catch((e) => { D.err = String(e.message || e); })
      .finally(() => { D.cargando = false; if (location.hash.startsWith('#modelos') && A.rerender) A.rerender(); });
  }
  function estilos() {
    if (document.getElementById('lb-css')) return;
    const s = document.createElement('style'); s.id = 'lb-css';
    s.textContent = `.lb-rol{display:inline-block;white-space:nowrap;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:600;border:1px solid currentColor}
.lb-pro{color:var(--dv-cian,#22d3ee)}.lb-pre{color:var(--dv-verde,#4ade80)}.lb-som{color:var(--dv-violeta,#a78bfa)}.lb-com,.lb-exp{color:var(--dv-texto2,#94a3b8)}
.lb-lista{display:grid;gap:10px;margin-top:10px}
.lb-m{border:1px solid rgba(148,163,184,.22);border-radius:12px;padding:12px 14px;display:grid;gap:10px;grid-template-columns:minmax(0,1.6fr) minmax(0,2fr)}
.lb-m.lb-x-pro{border-color:color-mix(in srgb,var(--dv-cian,#22d3ee) 55%,transparent)}
.lb-cab{min-width:0}.lb-cab b{display:block;overflow-wrap:anywhere}.lb-cab small{display:block;opacity:.8;margin-top:4px;overflow-wrap:anywhere}.lb-cab .lb-rol{margin-bottom:6px}
.lb-kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;align-content:start}
.lb-kp div{min-width:0}.lb-kp span{display:block;font-size:12px;opacity:.75}.lb-kp b{font-variant-numeric:tabular-nums}.lb-kp small{display:block;font-size:12px;opacity:.75}
.lb-rg{grid-column:1/-1;font-size:13px;opacity:.85;overflow-wrap:anywhere}
@media (max-width:900px){.lb-m{grid-template-columns:1fr}}
@media (max-width:420px){.lb-kp{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
    document.head.appendChild(s);
  }

  function seccion() {
    if (D.err) return `<section class="pan lb" style="margin-top:12px"><p class="nota">${T('No se pudo cargar el estado de los modelos.', 'Could not load model status.')}</p></section>`;
    if (!D.inv) { cargar(); return `<section class="pan lb" style="margin-top:12px"><p class="nota">${T('Cargando el estado de los modelos…', 'Loading model status…')}</p></section>`; }
    estilos();
    const I = D.inv, v = I.validacion;
    const fila = (m) => {
      const r = ROL[m.rol] || [m.rol, m.rol, 'lb-com'], va = m.validacion, pu = m.publicado;
      const pub = pu ? `${nf(pu.brier, 3)}<small>n ${pu.n}${pu.t24_n ? ` · T-24 h ${nf(pu.t24_brier, 3)} (n ${pu.t24_n})` : ''}</small>`
        : m.n_sombra != null ? `${m.n_sombra} / ${m.n_meta}<small>${T('en sombra', 'in shadow')}</small>` : '—';
      return `<article class="lb-m lb-x-${m.rol === 'produccion' ? 'pro' : 'otro'}" role="listitem"><div class="lb-cab"><span class="lb-rol ${r[2]}">${T(r[0], r[1])}</span><b>${esc(T(m.nombre, m.nombre_en || m.nombre))}</b><small>${esc(m.uso)}</small></div>
<div class="lb-kp"><div><span>${T('Brier validación', 'Validation Brier')}</span><b>${va ? nf(va.brier) : '—'}</b></div><div><span>Log loss</span><b>${va ? nf(va.logloss) : '—'}</b></div>
<div><span>${T('Acierta el más probable', 'Top pick')}</span><b>${va ? pc(va.acierto) : '—'}</b></div><div><span>${m.n_sombra != null ? T('Avance en sombra', 'Shadow progress') : T('Brier publicado', 'Published Brier')}</span><b>${pub}</b></div></div>
<div class="lb-rg"><b>${T('Regla para cambiar', 'Rule to change')}:</b> ${esc(m.regla)}</div></article>`;
    };
    const rech = I.rechazadas.map((x) => `<li><b>${esc(x.variable)}</b> (${esc(x.mercado || '')}): ${x.dif_brier == null ? '' : `${T('diferencia de Brier', 'Brier difference')} ${x.dif_brier > 0 ? '+' : ''}${nf(x.dif_brier)}`}${x.ic95 ? `, IC 95 % [${nf(x.ic95[0])}, ${nf(x.ic95[1])}]` : ''} · ${esc(x.estado)}</li>`).join('');
    const rt = I.registro_temporal;
    return `<section class="pan lb" style="margin-top:12px" aria-labelledby="lb-h"><h2 id="lb-h" style="margin-top:0">${T('Estado de cada modelo', 'Status of each model')}</h2>
<p class="sub">${T(`El laboratorio está separado de producción. Validación fuera de muestra: se entrena con ${v.n_entrenamiento.toLocaleString(loc())} partidos anteriores al ${esc(v.corte)} y se mide en ${v.n_validacion.toLocaleString(loc())} partidos posteriores (${esc(v.desde)} a ${esc(v.hasta)}). El Brier publicado sale del registro verificable: son pronósticos hechos antes de cada partido.`,
      `The lab is separate from production. Out-of-sample validation: trained on ${v.n_entrenamiento.toLocaleString(loc())} matches before ${esc(v.corte)} and measured on ${v.n_validacion.toLocaleString(loc())} later matches (${esc(v.desde)} to ${esc(v.hasta)}). Published Brier comes from the verifiable record: forecasts made before each match.`)}</p>
<div class="lb-lista" role="list">${I.modelos.map(fila).join('')}</div>
<p class="nota">${T('Validación y publicado no se comparan entre sí: son partidos y períodos distintos. Más bajo es mejor; el azar da 0,667 de Brier.', 'Validation and published are not comparable: different matches and periods. Lower is better; chance gives 0.667 Brier.')} <a href="#prueba">${T('Ver el registro verificable', 'See the verifiable record')}</a></p>
<details style="margin-top:8px"><summary>${T(`Variables probadas y rechazadas (${I.rechazadas.length})`, `Variables tested and rejected (${I.rechazadas.length})`)}</summary><ul class="nota">${rech}</ul></details>
<details style="margin-top:8px"><summary>${T('Registro temporal de cada pronóstico', 'Time record of each forecast')}</summary><p class="nota">${esc(rt.descripcion)} ${T('Campos', 'Fields')}: ${rt.campos.map((c) => `<code>${esc(c)}</code>`).join(', ')}. ${esc(rt.limite)}${rt.auditoria_fuga ? ' ' + esc(rt.auditoria_fuga) : ''}</p></details>
<p class="nota">${I.reglas.map(esc).join(' ')}</p></section>`;
  }

  const prev = V.modelos;
  V.modelos = function () {
    const h = prev.apply(this, arguments);
    const i = h.indexOf('</p>');
    return i < 0 ? h + seccion() : h.slice(0, i + 4) + seccion() + h.slice(i + 4);
  };
  A.labInventario = () => D.inv;
})();
