/* ASÍ NOS FUE · AD Proof Ledger v2 (Orden de Innovación y Directiva Global Intelligence, punto 9; 19-dic-2026)
   Página #prueba: todos los pronósticos 1X2 del modelo en producción publicados ANTES de cada partido, aciertos y fallos
   con la misma prominencia, Brier, log loss, calibración por bandas con Wilson y un verificador que cualquiera puede usar.
   Datos: data/ledger/ (herramientas/ledger.py, solo agrega). El verificador recalcula en el navegador la huella SHA-256
   del pronóstico y la raíz Merkle de su lote, y las compara con lo publicado.
   Una huella prueba que el pronóstico no cambió; la fecha la da el commit público. El sello externo independiente
   (OpenTimestamps) todavía no está habilitado y la página lo dice. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const en = () => !!(window.ADI18N && window.ADI18N.lang && window.ADI18N.lang() === 'en');
  const T = (es, ing) => (en() ? ing : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 3) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}));
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? '—' : (100 * x).toLocaleString(loc(), {minimumFractionDigits: d, maximumFractionDigits: d}) + ' %');
  const D = {res: null, univ: null, lotes: null, lineas: null, err: null, cargando: false, ver: {}};
  const ui = {hz: 'principal', comp: 'todas', ver: 40};

  function cargar() {
    if (D.res || D.cargando) return; D.cargando = true;
    const j = (u) => fetch(u, {cache: 'no-cache'}).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
    Promise.all([j('data/ledger/resumen.json'), j('data/ledger/universo.json'), j('data/ledger/lotes.json')])
      .then(([r, u, l]) => { D.res = r; D.univ = u; D.lotes = l; })
      .catch((e) => { D.err = String(e.message || e); })
      .finally(() => { D.cargando = false; if (location.hash.startsWith('#prueba')) A.rerender(); });
  }
  const lineas = () => (D.lineas ? Promise.resolve(D.lineas) : fetch('data/ledger/pronosticos.jsonl', {cache: 'no-cache'}).then((r) => r.text())
    .then((t) => (D.lineas = t.split('\n').filter(Boolean).map((x) => JSON.parse(x)))));
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  const h256 = (u8) => crypto.subtle.digest('SHA-256', u8).then((b) => new Uint8Array(b));
  async function raiz(cs) {
    const te = new TextEncoder();
    let nivel = await Promise.all(cs.map((c) => h256(cat(new Uint8Array([0]), te.encode(c)))));
    while (nivel.length > 1) {
      if (nivel.length % 2) nivel.push(nivel[nivel.length - 1]);
      const sig = [];
      for (let i = 0; i < nivel.length; i += 2) sig.push(await h256(cat(new Uint8Array([1]), nivel[i], nivel[i + 1])));
      nivel = sig;
    }
    return hex(nivel[0]);
  }
  async function verificar(sha) {
    D.ver[sha] = {estado: 'calc'}; A.rerender();
    try {
      if (!(window.crypto && crypto.subtle)) throw new Error(T('Este navegador no permite calcular SHA-256', 'This browser cannot compute SHA-256'));
      const L = await lineas();
      const l = L.find((x) => x.sha256 === sha);
      if (!l) throw new Error(T('El pronóstico no está en el registro publicado', 'Forecast not found in the published ledger'));
      const propia = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(l.c)));
      const lote = (D.lotes || []).find((x) => x.lote === l.lote);
      const r = await raiz(L.filter((x) => x.lote === l.lote).map((x) => x.c));
      const o = JSON.parse(l.c);
      const horas = (Date.parse(o.kickoff) - Date.parse(o.forecast_at)) / 36e5;
      D.ver[sha] = {estado: 'ok', huella: propia === sha, raiz: !!lote && lote.raiz === r, horas, lote: l.lote, n: lote ? lote.n : 0, ext: lote && lote.sello_externo, c: l.c, r};
    } catch (e) { D.ver[sha] = {estado: 'error', msg: String(e.message || e)}; }
    A.rerender();
  }
  const partido = (id) => (S.P || []).find((p) => p.id === id);
  const nombre = (id) => (A.CP && A.CP.nom ? A.CP.nom(id) : String(id));
  const compN = (c) => (A.CP && A.CP.comp ? A.CP.comp(c).n : c);

  function calibracion(b) {
    const W = 320, H = 240, X0 = 38, Y0 = 12, X1 = W - 10, Y1 = H - 30;
    const x = (v) => X0 + v * (X1 - X0), y = (v) => Y1 - v * (Y1 - Y0);
    let g = `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="var(--dv-s1,#111A2E)"/>`;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) g += `<line x1="${x(t)}" x2="${x(t)}" y1="${Y0}" y2="${Y1}" stroke="var(--dv-borde-suave,#22304D)"/><line x1="${X0}" x2="${X1}" y1="${y(t)}" y2="${y(t)}" stroke="var(--dv-borde-suave,#22304D)"/><text x="${x(t)}" y="${H - 14}" text-anchor="middle" class="pz-t">${Math.round(t * 100)}%</text><text x="${X0 - 4}" y="${y(t) + 4}" text-anchor="end" class="pz-t">${Math.round(t * 100)}%</text>`;
    g += `<line x1="${x(0)}" y1="${y(0)}" x2="${x(1)}" y2="${y(1)}" stroke="var(--dv-tx3,#8796B5)" stroke-dasharray="4 4"/>`;
    for (const k of b) {
      if (!k.n) continue;
      const cx = x(k.p_media), cy = y(k.frecuencia), w = k.wilson95;
      g += `<g><line x1="${cx}" x2="${cx}" y1="${y(w[0])}" y2="${y(w[1])}" stroke="var(--dv-cian,#00E5FF)" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${Math.min(8, 3 + Math.sqrt(k.n) / 3)}" fill="var(--dv-cian,#00E5FF)" stroke="var(--dv-fondo,#0A1020)" stroke-width="1.5"/><title>${esc(`${Math.round(k.desde * 100)}–${Math.round(k.hasta * 100)} %: ${T('dijimos', 'we said')} ${pc(k.p_media)}, ${T('pasó', 'happened')} ${pc(k.frecuencia)} (n ${k.n}; Wilson ${pc(w[0])}–${pc(w[1])})`)}</title></g>`;
    }
    g += `<text x="${(X0 + X1) / 2}" y="${H - 1}" text-anchor="middle" class="pz-t">${T('Probabilidad publicada', 'Published probability')}</text>`;
    return `<svg class="pz-cal" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T('Calibración: probabilidad publicada contra frecuencia observada, con intervalo de Wilson del 95 %. La diagonal es la calibración perfecta.', 'Calibration: published probability against observed frequency, with 95% Wilson interval. The diagonal is perfect calibration.'))}">${g}</svg>`;
  }

  function verCaja(sha) {
    const v = D.ver[sha]; if (!v) return '';
    if (v.estado === 'calc') return `<div class="pz-v">${T('Calculando…', 'Computing…')}</div>`;
    if (v.estado === 'error') return `<div class="pz-v mal">${esc(v.msg)}</div>`;
    const s = (ok, si, no) => `<li class="${ok ? 'ok' : 'mal'}"><b aria-hidden="true">${ok ? '✓' : '✗'}</b> ${ok ? si : no}</li>`;
    return `<div class="pz-v"><ul>
      ${s(v.huella, T('La huella SHA-256 recalculada en tu navegador coincide con la publicada.', 'The SHA-256 fingerprint recomputed in your browser matches.'), T('La huella NO coincide.', 'The fingerprint does NOT match.'))}
      ${s(v.raiz, T(`La raíz Merkle del lote (${v.n} pronósticos) coincide.`, `The batch Merkle root (${v.n} forecasts) matches.`), T('La raíz del lote NO coincide.', 'The batch root does NOT match.'))}
      ${s(v.horas > 0, T(`Registrado ${nf(v.horas, 1)} h antes del inicio.`, `Registered ${nf(v.horas, 1)} h before kick-off.`), T('Registrado después del inicio: no cuenta.', 'Registered after kick-off: does not count.'))}
      <li class="pend"><b aria-hidden="true">○</b> ${v.ext ? T('Sello externo: ', 'External stamp: ') + esc(v.ext) : T('Sello externo independiente: pendiente de habilitar. Hoy la fecha la da el commit público en GitHub.', 'Independent external stamp: not enabled yet. Today the date comes from the public GitHub commit.')}</li></ul>
      <details><summary>${T('Ver el pronóstico exacto que se firmó', 'Show the exact canonical forecast')}</summary><pre class="pz-pre">${esc(v.c)}</pre><p class="nota">${T('Raíz del lote', 'Batch root')} ${esc(v.lote)}: <code>${esc(v.r)}</code></p></details></div>`;
  }

  V.prueba = () => {
    cargar();
    const migas = `<nav class="migas"><a href="#estadisticas">${T('Estadísticas', 'Statistics')}</a><span>›</span><span>${T('Así nos fue', 'Track record')}</span></nav>`;
    if (D.err) return `${migas}<h1>${T('Así nos fue', 'Track record')}</h1><div class="vacio">${T('No se pudo leer el registro publicado', 'Could not read the published ledger')}: ${esc(D.err)}</div>`;
    if (!D.res) return `${migas}<h1>${T('Así nos fue', 'Track record')}</h1><p class="sub">${T('Cargando el registro…', 'Loading the ledger…')}</p>`;
    const R = D.res, E = R[ui.hz] || {n: 0};
    const comps = D.univ.competiciones || [];
    let U = D.univ.partidos.filter((u) => ui.comp === 'todas' || u.comp === ui.comp);
    const evaluados = U.filter((u) => u.estado === 'evaluado');
    const kpi = (t, v, s) => `<div class="pz-k"><small>${t}</small><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`;
    const fec = (iso) => new Date(iso).toLocaleDateString(loc(), {day: 'numeric', month: 'short'});
    const fila = (u) => {
      const id = +u.fixture.slice(3), p = partido(id), sec = ui.hz === 'secundario', sha = sec ? u.t24 : u.ultima;
      const eq = p ? `${nombre(p.l)} – ${nombre(p.v)}` : esc(u.fixture);
      if (u.estado === 'evaluado' && sec && !u.t24) return `<tr><td>${esc(fec(u.kickoff))}</td><td>${esc(compN(u.comp))}</td><td>${eq}</td><td colspan="3">${T('Sin versión con 24 h de anticipación', 'No version 24 h ahead')}</td><td>${esc(u.marcador)}</td><td></td></tr>`;
      if (u.estado !== 'evaluado') return `<tr><td>${esc(fec(u.kickoff))}</td><td>${esc(compN(u.comp))}</td><td>${eq}</td><td colspan="3">${T('Sin pronóstico', 'No forecast')}: ${esc(u.motivo || '')}</td><td>${esc(u.marcador)}</td><td></td></tr>`;
      const pp = (sec ? u.t24_p_ppm : u.p_ppm).map((x) => x / 1e6), top = pp.indexOf(Math.max(...pp)), r = '1X2'.indexOf(u.resultado);
      return `<tr><td>${esc(fec(u.kickoff))}</td><td>${esc(compN(u.comp))}</td><td>${eq}</td>${pp.map((x, k) => `<td class="${k === r ? 'pz-r' : ''}" data-l="${'1X2'[k]}">${pc(x, 0)}</td>`).join('')}<td><b>${esc(u.marcador)}</b> <span class="pz-tag ${top === r ? 'ok' : 'mal'}">${top === r ? T('acertó el más probable', 'top pick right') : T('falló el más probable', 'top pick wrong')}</span></td><td>${nf(sec ? u.t24_brier : u.brier)} ${sha ? `<button type="button" class="pz-b" data-pz-ver="${esc(sha)}" aria-expanded="${!!D.ver[sha]}">${T('Verificar', 'Verify')}</button>` : ''}</td></tr>${sha && D.ver[sha] ? `<tr class="pz-vr"><td colspan="8">${verCaja(sha)}</td></tr>` : ''}`;
    };
    return `${migas}<section class="pz lmc">
      <h1>${T('Así nos fue', 'Track record')}</h1>
      <p class="sub">${T(`Todos los pronósticos 1X2 del modelo en producción (${esc(R.modelo)}), publicados antes de cada partido, con aciertos y fallos. Cada pronóstico tiene una huella SHA-256 y entra en una raíz Merkle por lote, que podés verificar acá mismo.`, `Every 1X2 forecast of the production model (${esc(R.modelo)}), published before each match, hits and misses alike. Each forecast has a SHA-256 fingerprint and goes into a Merkle root per batch, which you can verify right here.`)}</p>
      <div class="lmc-chips" role="group" aria-label="${T('Horizonte', 'Horizon')}">${[['principal', T('Última versión antes del inicio', 'Last version before kick-off')], ['secundario', T('24 h antes o más', '24 h or more before')]].map(([k, t]) => `<button type="button" data-pz-hz="${k}" aria-pressed="${ui.hz === k}">${t}</button>`).join('')}</div>
      <div class="pz-ks">${kpi(T('Partidos evaluados', 'Matches scored'), E.n.toLocaleString(loc()), T(`de ${R.universo} jugados en las ligas registradas`, `of ${R.universo} played in covered leagues`))}
        ${kpi('Brier', nf(E.brier), T('0 perfecto · 0,667 al azar', '0 perfect · 0.667 random'))}
        ${kpi('Log loss', nf(E.logloss), T('menor es mejor · 1,099 al azar', 'lower is better · 1.099 random'))}
        ${kpi(T('Acierto del más probable', 'Top-pick hit rate'), pc(E.acierto), E.acierto_wilson95 ? `IC 95 % ${pc(E.acierto_wilson95[0])}–${pc(E.acierto_wilson95[1])}` : '')}</div>
      <p class="nota">${esc(R.nota)} ${T(`Registro: ${R.pronosticos} versiones en ${R.lotes} lotes; actualizado ${esc(String(R.actualizado || '').replace('T', ' ').slice(0, 16))} UTC.`, `Ledger: ${R.pronosticos} versions in ${R.lotes} batches; updated ${esc(String(R.actualizado || '').replace('T', ' ').slice(0, 16))} UTC.`)}</p>
      <div class="pz-cols">
        <section class="lmc-box"><h3>${T('Calibración: ¿lo que dijimos pasó?', 'Calibration: did what we said happen?')}</h3>${calibracion(E.bandas || [])}
          <div class="pz-sc"><table class="pz-t2"><caption>${T('Cada probabilidad publicada (tres por partido), por banda', 'Each published probability (three per match), by band')}</caption><thead><tr><th scope="col">${T('Banda', 'Band')}</th><th scope="col">n</th><th scope="col">${T('Dijimos', 'We said')}</th><th scope="col">${T('Pasó', 'Happened')}</th><th scope="col">Wilson 95 %</th></tr></thead><tbody>
          ${(E.bandas || []).map((k) => `<tr><th scope="row">${Math.round(k.desde * 100)}–${Math.round(k.hasta * 100)} %</th><td>${k.n}</td><td>${k.n ? pc(k.p_media) : '—'}</td><td>${k.n ? pc(k.frecuencia) : '—'}</td><td>${k.n ? `${pc(k.wilson95[0])}–${pc(k.wilson95[1])}` : T('sin datos', 'no data')}</td></tr>`).join('')}</tbody></table></div>
          <p class="nota">${T('Si los puntos caen cerca de la diagonal, las probabilidades están bien calibradas. Con pocas observaciones el intervalo es ancho: no se saca conclusión.', 'Points near the diagonal mean well-calibrated probabilities. With few observations the interval is wide: no conclusion is drawn.')}</p></section>
        <section class="lmc-box"><h3>${T('Qué prueba y qué no', 'What it proves and what it does not')}</h3><ul class="pz-l">
          <li>${T('La huella prueba que el pronóstico no cambió después de publicarse.', 'The fingerprint proves the forecast did not change after publication.')}</li>
          <li>${T('La fecha la da el commit público del repositorio. El sello externo independiente todavía no está habilitado.', 'The date comes from the public repository commit. The independent external stamp is not enabled yet.')}</li>
          <li>${T('Un pronóstico verificable no es un pronóstico acertado. Se publican todos, también los que fallaron.', 'A verifiable forecast is not a correct one. All are published, including misses.')}</li>
          <li>${T('Son estimaciones estadísticas, no recomendaciones ni promesas de ganancia.', 'These are statistical estimates, not recommendations or promises of profit.')}</li></ul>
          <details class="pz-rep"><summary>${T('Verificalo sin esta página', 'Verify it without this page')}</summary>
            <ol class="pz-l">
              <li>${T('Descargá el registro: <code>data/ledger/pronosticos.jsonl</code> y <code>data/ledger/lotes.json</code> del repositorio público.', 'Download the ledger: <code>data/ledger/pronosticos.jsonl</code> and <code>data/ledger/lotes.json</code> from the public repository.')}</li>
              <li>${T('La huella de cada pronóstico es el SHA-256 del texto del campo <code>c</code>, tal cual, en UTF-8.', 'Each forecast fingerprint is the SHA-256 of the <code>c</code> field text, as is, in UTF-8.')}</li>
              <li>${T('La raíz del lote usa hojas SHA-256(0x00 + c) y nodos SHA-256(0x01 + izquierda + derecha); si un nivel es impar, se repite el último.', 'The batch root uses leaves SHA-256(0x00 + c) and nodes SHA-256(0x01 + left + right); an odd level repeats its last node.')}</li>
              <li>${T('Con Python 3: <code>python3 -I herramientas/ledger.py verificar</code> recalcula todo y termina con código 3 si algo no coincide.', 'With Python 3: <code>python3 -I herramientas/ledger.py verificar</code> recomputes everything and exits with code 3 if anything does not match.')}</li>
              <li>${T('La fecha de publicación es la del commit que agregó la línea (<code>git log --follow data/ledger/pronosticos.jsonl</code>). Hasta que haya sello externo, esa fecha depende del repositorio.', 'The publication date is that of the commit that added the line (<code>git log --follow data/ledger/pronosticos.jsonl</code>). Until there is an external stamp, that date depends on the repository.')}</li>
            </ol></details></section>
      </div>
      <h2 class="pz-h2">${T('Partido por partido', 'Match by match')} <small>(${evaluados.length} ${T('evaluados', 'scored')})</small></h2>
      <div class="lmc-chips" role="group" aria-label="${T('Competición', 'Competition')}">${['todas', ...comps].map((c) => `<button type="button" data-pz-comp="${esc(c)}" aria-pressed="${ui.comp === c}">${c === 'todas' ? T('Todas', 'All') : esc(compN(c))}</button>`).join('')}</div>
      <div class="pz-sc"><table class="pz-t2 pz-lista"><thead><tr><th scope="col">${T('Fecha', 'Date')}</th><th scope="col">${T('Liga', 'League')}</th><th scope="col">${T('Partido', 'Match')}</th><th scope="col">1</th><th scope="col">X</th><th scope="col">2</th><th scope="col">${T('Resultado', 'Result')}</th><th scope="col">Brier</th></tr></thead>
        <tbody>${U.slice(0, ui.ver).map(fila).join('')}</tbody></table></div>
      ${U.length > ui.ver ? `<p><button type="button" class="pz-b" data-pz-mas="1">${T(`Ver ${Math.min(40, U.length - ui.ver)} más`, `Show ${Math.min(40, U.length - ui.ver)} more`)}</button></p>` : ''}
      <p class="nota">${T('En verde, el resultado que ocurrió. Descargá el registro completo:', 'Green marks what happened. Download the full ledger:')} <a href="data/ledger/pronosticos.jsonl" download>pronosticos.jsonl</a> · <a href="data/ledger/lotes.json" download>lotes.json</a> · <a href="data/ledger/universo.json" download>universo.json</a></p>
      <p class="nota">${T('¿Sobreestima el local, el empate o la visita?', 'Does it overestimate home, draw or away?')} <a href="#espejo">${T('Ver el espejo de calibración', 'See the calibration mirror')}</a></p>
    </section>`;
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-pz-hz],[data-pz-comp],[data-pz-ver],[data-pz-mas]'); if (!b) return;
    if (b.dataset.pzHz) ui.hz = b.dataset.pzHz;
    else if (b.dataset.pzComp) { ui.comp = b.dataset.pzComp; ui.ver = 40; }
    else if (b.dataset.pzMas) ui.ver += 40;
    else { verificar(b.dataset.pzVer); return; }
    A.rerender();
  });

  const st = document.createElement('style');
  st.textContent = `
.pz .sub{max-width:72ch}.pz-ks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}@media(min-width:1024px){.pz-ks{grid-template-columns:repeat(4,minmax(0,1fr))}}
.pz-k{border:1px solid var(--dv-borde,#2A3A5A);border-radius:var(--dv-r-m,12px);background:var(--dv-s1,#111A2E);padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}
.pz-k small{font-size:12px;color:var(--dv-tx3,#8796B5)}.pz-k b{font-size:24px;font-family:var(--dv-titulo,inherit);font-variant-numeric:tabular-nums}.pz-k span{font-size:12px;color:var(--dv-tx2,#B6C3DE);overflow-wrap:anywhere}
.pz-cols{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:1024px){.pz-cols{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}}
.pz-cal{display:block;width:100%;max-width:520px;height:auto;margin:0 auto 6px}.pz-cal .pz-t{font:11px Inter,sans-serif;fill:var(--dv-tx3,#8796B5)}
.pz-sc{overflow-x:auto}.pz-t2{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.pz-t2 caption{text-align:left;color:var(--dv-tx3,#8796B5);font-size:12px;padding:4px 0}
.pz-t2 th,.pz-t2 td{padding:6px;border-top:1px solid var(--dv-borde-suave,#22304D);text-align:right;vertical-align:top}.pz-t2 th[scope=row],.pz-t2 thead th:first-child,.pz-lista td:nth-child(-n+3),.pz-lista th:nth-child(-n+3){text-align:left}
.pz-lista td{white-space:nowrap}.pz-lista td:nth-child(3){min-width:150px;white-space:normal}.pz-vr td{text-align:left!important;white-space:normal!important;border-top:0}.pz-v{max-width:640px}.pz-lista td:last-child{min-width:110px}.pz-r{color:var(--dv-ok,#22C55E);font-weight:800}
.pz-tag{display:inline-block;font-size:11px;padding:2px 6px;border-radius:999px;border:1px solid var(--dv-borde,#2A3A5A);white-space:nowrap}.pz-tag.ok{color:var(--dv-ok,#22C55E)}.pz-tag.mal{color:var(--dv-aviso,#F5A524)}
.pz-b{min-height:44px;min-width:44px;padding:0 12px;border-radius:999px;border:1px solid var(--dv-borde-fuerte,#3B4F77);background:transparent;color:var(--dv-tx,#EEF3FF);font:600 13px Inter,sans-serif;cursor:pointer;margin-top:4px}
.pz-b:focus-visible{outline:2px solid var(--dv-cian,#00E5FF);outline-offset:2px}
.pz-v{text-align:left;margin-top:6px;font-size:12.5px;max-width:420px}.pz-v ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}.pz-v li.ok b{color:var(--dv-ok,#22C55E)}.pz-v li.mal b,.pz-v.mal{color:var(--dv-error,#F05252)}.pz-v li.pend b{color:var(--dv-aviso,#F5A524)}
.pz-v summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--dv-cian,#00E5FF)}.pz-pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px var(--dv-mono,monospace);background:var(--dv-s2,#18233B);padding:8px;border-radius:8px}.pz-v code{overflow-wrap:anywhere;font-size:11px}
@media(max-width:640px){.pz-lista thead{display:none}.pz-lista,.pz-lista tbody{display:block}
.pz-lista tr:not(.pz-vr){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 8px;padding:10px 0;border-top:1px solid var(--dv-borde-suave,#22304D)}
.pz-lista td{border:0!important;padding:2px 0!important;text-align:left!important;white-space:normal}
.pz-lista td:nth-child(1){grid-column:1;color:var(--dv-tx3,#8796B5)}.pz-lista td:nth-child(2){grid-column:2/4;color:var(--dv-tx3,#8796B5)}
.pz-lista td:nth-child(3){grid-column:1/4;font-weight:700;min-width:0}.pz-lista td[data-l]::before{content:attr(data-l) " · ";color:var(--dv-tx3,#8796B5);font-weight:400}
.pz-lista td:nth-child(7){grid-column:1/3}.pz-lista td:nth-child(8){grid-column:3;text-align:right!important}.pz-lista td:nth-child(8)::before{content:"Brier ";color:var(--dv-tx3,#8796B5)}
.pz-lista td[colspan]{grid-column:1/4}.pz-vr{display:block}.pz-vr td{display:block}}
.pz-l{margin:0;padding-left:18px;font-size:13.5px;line-height:1.5}.pz-h2{font-size:18px;margin:18px 0 6px}.pz-h2 small{font-size:13px;color:var(--dv-tx3,#8796B5);font-weight:400}
.pz-rep{margin-top:10px;border-top:1px solid var(--dv-borde-suave,#22304D);padding-top:6px}.pz-rep summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700;font-size:13.5px}
.pz-rep code{font-size:12px;overflow-wrap:anywhere;background:var(--dv-s2,#16203A);padding:1px 4px;border-radius:4px}.pz-rep ol{padding-left:20px}.pz-rep li{margin:4px 0}
`;
  document.head.appendChild(st);
})();
