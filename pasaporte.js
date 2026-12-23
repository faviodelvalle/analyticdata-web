/* AD EVIDENCE PASSPORT · Pasaporte de evidencia del pronóstico (plan de 90 días, semana 7; informe 06 n.º 2; 23-dic-2026)
   Se suma al Informe AD (#informe-<id>), arriba de "Hechos usados", sin cambiar el informe:
   1. Modelo y validación: versión en producción y su Brier fuera de muestra (data/modelos/inventario.json).
   2. Registro: si el pronóstico está en el ledger, cuándo se registró por primera vez, cuántas versiones tiene y la huella
      de la última, con enlace al verificador (data/ledger/pronosticos.jsonl). Si no está, se dice.
   3. Calibración de la banda: para cada resultado, qué pasó históricamente cuando el modelo dio una probabilidad de esa banda
      (validación del v2 en data/modelos/calibracion_espejo.json), con n y Wilson. Con menos de 30 casos no se muestra %.
   Todo es lectura; si un archivo no carga, esa parte dice "no disponible" y el resto sigue. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.V.informe || !A.informeAD) return;
  const {V, esc} = A;
  const en = () => !!(window.ADI18N && window.ADI18N.lang && window.ADI18N.lang() === 'en');
  const T = (es, ing) => (en() ? ing : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const pc = (x, d = 0) => (x == null || !isFinite(x) ? '—' : (100 * x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}) + ' %');
  const nf = (x, d = 3) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const fh = (iso) => new Date(iso).toLocaleString(loc(), {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const MIN_BANDA = 30;
  const D = {inv: undefined, esp: undefined, led: undefined, cargando: false};

  function cargar() {
    if (D.cargando || D.inv !== undefined) return; D.cargando = true;
    const j = (u) => fetch(u, {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const t = (u) => fetch(u, {cache: 'no-cache'}).then((r) => (r.ok ? r.text() : null)).catch(() => null);
    Promise.all([j('data/modelos/inventario.json'), j('data/modelos/calibracion_espejo.json'), t('data/ledger/pronosticos.jsonl')]).then(([inv, esp, txt]) => {
      D.inv = inv; D.esp = esp; D.led = null;
      if (txt) {
        const m = new Map();
        for (const ln of txt.split('\n')) {
          if (!ln) continue;
          try { const o = JSON.parse(ln), c = JSON.parse(o.c), k = c.fixture; const a = m.get(k) || []; a.push({at: c.forecast_at, ko: c.kickoff, v: c.version, p: c.p_ppm, sha: o.sha256, lote: o.lote, model: c.model}); m.set(k, a); } catch (e) { /* línea ilegible: se ignora */ }
        }
        D.led = m;
      }
    }).finally(() => { D.cargando = false; if (location.hash.startsWith('#informe')) A.rerender(); });
  }

  function banda(c, p) {
    const F = D.esp && D.esp.fuentes && D.esp.fuentes.validacion; if (!F) return null;
    const C = F.clases.find((x) => x.clase === c); if (!C) return null;
    return C.bandas.find((b) => p >= b.desde && (p < b.hasta || (b.hasta === 1 && p === 1))) || null;
  }

  function pasaporte(id) {
    if (D.inv === undefined) { cargar(); return `<section class="psp" aria-label="${T('Pasaporte de evidencia', 'Evidence passport')}"><h2 class="inf-h2">${T('Pasaporte de evidencia', 'Evidence passport')}</h2><p class="nota">${T('Cargando…', 'Loading…')}</p></section>`; }
    const I = A.informeAD(id); if (!I) return '';
    const p = I.p, m = p.m || {}, pr = m.e || (m.p1 != null ? [m.p1, m.px, m.p2] : null);
    const v2 = D.inv && (D.inv.modelos || []).find((x) => x.id === 'v2');
    const fila = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    /* 1. modelo */
    const mod = pr ? (m.e ? 'v2' : T('combinado 40/60 (respaldo)', '40/60 blend (fallback)')) : null;
    const b1 = [fila(T('Modelo', 'Model'), mod ? esc(mod) : T('sin estimación para este partido', 'no estimate for this match')),
      fila(T('Validación fuera de muestra', 'Out-of-sample validation'), v2 && v2.validacion && m.e ? `Brier ${nf(v2.validacion.brier)} · n ${v2.validacion.n.toLocaleString(loc())}` : T('no disponible', 'not available')),
      fila(T('Registro público', 'Public record'), v2 && v2.publicado && m.e ? `Brier ${nf(v2.publicado.brier)} · n ${v2.publicado.n} <a href="#prueba">${T('ver', 'see')}</a>` : T('no disponible', 'not available'))].join('');
    /* 2. ledger */
    let b2;
    if (D.led === null) b2 = fila(T('Huella', 'Fingerprint'), T('el registro no se pudo leer', 'the ledger could not be read'));
    else {
      const L = (D.led.get('fd:' + p.id) || []).slice().sort((a, b) => (a.at < b.at ? -1 : 1));
      if (!L.length) b2 = fila(T('En el registro', 'In the ledger'), T('todavía no: se registra cuando el partido entra en la ventana de pronósticos', 'not yet: it is recorded when the match enters the forecast window'));
      else {
        const u = L[L.length - 1], antes = (Date.parse(u.ko) - Date.parse(u.at)) / 36e5;
        b2 = [fila(T('Primera versión registrada', 'First version recorded'), esc(fh(L[0].at))), fila(T('Versiones', 'Versions'), String(L.length)),
          fila(T('Última versión', 'Latest version'), `${esc(fh(u.at))} · ${antes >= 0 ? T(`${Math.round(antes)} h antes del inicio`, `${Math.round(antes)} h before kick-off`) : T('después del inicio', 'after kick-off')}`),
          fila(T('Huella SHA-256', 'SHA-256 fingerprint'), `<code title="${esc(u.sha)}">${esc(u.sha.slice(0, 12))}…</code> <a href="#prueba">${T('verificar', 'verify')}</a>`)].join('');
      }
    }
    /* 3. calibración de la banda */
    let b3 = '';
    if (pr && m.e) {
      const N = [T('Local', 'Home'), T('Empate', 'Draw'), T('Visitante', 'Away')];
      b3 = pr.map((q, i) => {
        const b = banda('1X2'[i], q);
        if (!b) return fila(N[i], T('sin datos de calibración', 'no calibration data'));
        const rango = `${Math.round(b.desde * 100)}–${Math.round(b.hasta * 100)} %`;
        if (b.n < MIN_BANDA) return fila(N[i], T(`banda ${rango}: solo ${b.n} casos, sin conclusión`, `band ${rango}: only ${b.n} cases, no conclusion`));
        return fila(N[i], T(`cuando dijo ${rango}, pasó ${pc(b.frecuencia)} (n ${b.n.toLocaleString(loc())}; Wilson ${pc(b.wilson95[0])}–${pc(b.wilson95[1])})`, `when it said ${rango}, it happened ${pc(b.frecuencia)} (n ${b.n.toLocaleString(loc())}; Wilson ${pc(b.wilson95[0])}–${pc(b.wilson95[1])})`));
      }).join('');
    }
    return `<section class="psp" aria-labelledby="psp-h"><h2 class="inf-h2" id="psp-h">${T('Pasaporte de evidencia', 'Evidence passport')}</h2>
      <div class="psp-g"><div class="psp-c"><h3>${T('Modelo', 'Model')}</h3><dl>${b1}</dl></div><div class="psp-c"><h3>${T('Registro verificable', 'Verifiable record')}</h3><dl>${b2}</dl></div>
      ${b3 ? `<div class="psp-c"><h3>${T('¿Qué pasó antes con probabilidades así?', 'What happened before with probabilities like these?')}</h3><dl>${b3}</dl><p class="nota">${T('Validación reconstruida del v2.', 'Rebuilt v2 validation.')} <a href="#espejo">${T('Espejo de calibración', 'Calibration mirror')}</a></p></div>` : ''}</div>
      <p class="nota">${T('El pasaporte dice de dónde sale el número y cómo le fue al modelo en casos parecidos. No es una garantía para este partido.', 'The passport says where the number comes from and how the model did in similar cases. It is not a guarantee for this match.')}</p></section>`;
  }

  const prev = V.informe;
  V.informe = function (arg) {
    const h = prev.apply(this, arguments), id = String(arg).split('/')[0];
    const k = h.indexOf('<h2 class="inf-h2">');
    return k < 0 ? h : h.slice(0, k) + pasaporte(id) + h.slice(k);
  };
  A.pasaporte = (id) => ({inv: !!D.inv, esp: !!D.esp, led: D.led ? D.led.size : null, html: pasaporte(id)});

  const st = document.createElement('style');
  st.textContent = `.psp{max-width:1180px}.psp-g{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}@media(min-width:900px){.psp-g{grid-template-columns:repeat(3,minmax(0,1fr))}}
.psp-c{border:1px solid var(--dv-borde,#2A3A5A);border-radius:var(--dv-r-l,16px);background:var(--dv-s1,#111A2E);padding:12px 14px;min-width:0}.psp-c h3{font-size:14px;margin:0 0 6px;color:var(--dv-cian,#00E5FF)}
.psp-c dl{margin:0;display:grid}.psp-c dl>div{display:grid;gap:2px;padding:6px 0;border-bottom:1px solid var(--dv-borde-suave,#22304D)}.psp-c dt{font-size:12px;color:var(--dv-tx3,#8796B5)}.psp-c dd{margin:0;font-size:13.5px;overflow-wrap:anywhere}
.psp-c a{color:var(--dv-cian,#00E5FF)}.psp-c code{font-size:12px}`;
  document.head.appendChild(st);
})();
