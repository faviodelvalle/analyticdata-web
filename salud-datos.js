/* SALUD DE LOS DATOS y COMPARADOR DE FUENTES · AD Analytics (V7 CH-047 "Calidad", informe de la referencia L1, 19-dic-2026)
   Se suma a la página #fuentes sin quitar nada:
   1) Estado de los datos ahora: cuándo se generó cada archivo, cada cuánto debería renovarse y un semáforo con texto.
   2) Comparador de fuentes: los partidos terminados que están en las dos fuentes (football-data.org y API-Football)
      se cruzan por fecha y nombres; se cuenta cuántos coinciden en el marcador y se listan los que no.
   Solo lee archivos que ya están publicados; 0 consultas a proveedores. Un dato que falta se dice, no se inventa. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.S || !A.V) return;
  const {S, V} = A;
  const esc = A.esc || ((s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));
  const lang = () => (window.ADI18N && window.ADI18N.lang && window.ADI18N.lang()) || 'es';
  const T = (es, en) => (lang() === 'en' ? en : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nf = (x, d = 0) => Number(x).toLocaleString(loc(), {maximumFractionDigits: d, minimumFractionDigits: d});

  /* fechas de los archivos: "2026-12-19 13:43 UTC", "2026-12-19T16:54Z" o ISO completo */
  const fecha = (s) => { if (!s) return null; const t = Date.parse(String(s).replace(' UTC', 'Z').replace(' ', 'T')); return Number.isFinite(t) ? t : null; };
  const META = {};
  let pedido = false;
  function cargar() {
    if (pedido) return; pedido = true;
    const leer = (k, url, campo) => fetch(url, {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => { META[k] = fecha(j[campo]); }).catch(() => { META[k] = 'error'; })
      .finally(() => { if (/^#fuentes/.test(location.hash) && A.rerender) A.rerender(); });
    leer('equipos', 'data/equipos/indice.json', 'gen');
    leer('ligas', 'data/ligas_rendimiento.json', 'gen');
    leer('ledger', 'data/ledger/resumen.json', 'actualizado');
    leer('agenda', 'data/ligas_hoy.json', 'generado');
  }
  /* cada fila: clave, nombre, de dónde sale, cada cuánto se renueva (horas) */
  const FILAS = [
    ['agenda', ['Agenda de partidos y resultados (API-Football)', 'Fixtures and results (API-Football)'], 3],
    ['equipos', ['Historial de equipos para Prepartido', 'Team history for Pre-match'], 3],
    ['ligas', ['Rendimiento por liga', 'League performance'], 3],
    ['base', ['Base de partidos del modelo (football-data.org)', 'Model match base (football-data.org)'], 3],
    ['ledger', ['Registro sellado de pronósticos', 'Sealed forecast record'], 24],
  ];
  function edad(ms) {
    const m = Math.round(ms / 60e3);
    if (m < 60) return T(`hace ${m} min`, `${m} min ago`);
    const h = m / 60; if (h < 48) return T(`hace ${nf(h, h < 10 ? 1 : 0)} h`, `${nf(h, h < 10 ? 1 : 0)} h ago`);
    return T(`hace ${nf(h / 24, 0)} días`, `${nf(h / 24, 0)} days ago`);
  }
  /* semáforo con texto (no solo color): al día hasta 1,5 veces el ritmo, atrasado hasta 3 veces, frenado después */
  function estado(t, horas) {
    if (t === 'error') return ['mal', T('No se pudo leer', 'Could not read')];
    if (t == null) return ['esp', T('Leyendo…', 'Reading…')];
    const h = (Date.now() - t) / 36e5;
    return h <= horas * 1.5 ? ['ok', T('Al día', 'Up to date')] : h <= horas * 3 ? ['atr', T('Atrasado', 'Behind')] : ['mal', T('Frenado', 'Stalled')];
  }
  function tablaSalud() {
    cargar();
    META.base = fecha(S.gen);
    const filas = FILAS.map(([k, n, h]) => { const t = META[k], [c, txt] = estado(t, h); return `<tr><td><b>${esc(T(n[0], n[1]))}</b></td><td data-l="${esc(T('Ritmo', 'Rhythm'))}">${T(`cada ${h} h`, `every ${h} h`)}</td><td data-l="${esc(T('Generado', 'Generated'))}">${typeof t === 'number' ? `${esc(new Date(t).toLocaleString(loc(), {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}))} <small>(${esc(edad(Date.now() - t))})</small>` : '–'}</td><td data-l="${esc(T('Estado', 'Status'))}"><span class="sd-e ${c}">${esc(txt)}</span></td></tr>`; }).join('');
    return `<section class="sd" aria-labelledby="sdT"><h2 id="sdT">${T('Estado de los datos ahora', 'Data status now')}</h2>
      <p class="sub">${T('Cuándo se generó cada archivo que usa la web y cada cuánto debería renovarse. "Atrasado" es más de 1,5 veces ese tiempo; "Frenado", más de 3 veces. El en vivo se mide aparte, en la pantalla En vivo (se lee cada 1 minuto).', 'When each file the site uses was generated and how often it should refresh. "Behind" means more than 1.5 times that; "Stalled", more than 3 times. Live data is measured separately on the Live screen (read every minute).')}</p>
      <div class="scroll"><table class="t sd-t sd-sal"><thead><tr><th>${T('Dato', 'Data')}</th><th>${T('Ritmo', 'Rhythm')}</th><th>${T('Generado', 'Generated')}</th><th>${T('Estado', 'Status')}</th></tr></thead><tbody>${filas}</tbody></table></div></section>`;
  }

  /* comparador: football-data (S.P) frente a API-Football (agenda), solo terminados a los 90' en las dos */
  function comparar() {
    const L = A.enlacesBase ? A.enlacesBase() : [];
    const byId = S.byId || new Map((S.P || []).map((p) => [p.id, p]));
    const out = {cruzados: L.length, ambos: 0, igual: 0, dif: [], hora: 0};
    for (const p of L) {
      const b = byId.get(p.base); if (!b) continue;
      if (Math.abs(Date.parse(b.f) - Date.parse(p.f)) > 15 * 60e3) out.hora++;
      if (p.st !== 'FT' || b.st !== 'FINISHED' || p.gl == null || b.gl == null) continue;
      out.ambos++;
      if (p.gl === b.gl && p.gv === b.gv) out.igual++; else out.dif.push({p, b});
    }
    return out;
  }
  let reintentos = 0;
  function bloqueComparador() {
    const LH = A.ligasHoy && A.ligasHoy();
    if ((!LH || !S.P) && reintentos++ < 20) setTimeout(() => { if (/^#fuentes/.test(location.hash) && A.rerender) A.rerender(); }, 1500);
    if (!LH || !S.P) return `<section class="sd"><h2>${T('Comparador de fuentes', 'Source comparison')}</h2><p class="sub">${T('Cargando la agenda de API-Football…', 'Loading the API-Football schedule…')}</p></section>`;
    const c = comparar(), d = c.dif;
    const pc = c.ambos ? (100 * c.igual) / c.ambos : null;
    return `<section class="sd" aria-labelledby="sdC"><h2 id="sdC">${T('Comparador de fuentes', 'Source comparison')}</h2>
      <p class="sub">${T(`Partidos que están en las dos fuentes (football-data.org para el modelo y API-Football para el resto), del ${esc(String(LH.desde || ''))} al ${esc(String(LH.hasta || ''))}. Se cruzan por liga, horario y nombres de los equipos.`, `Matches present in both sources (football-data.org for the model and API-Football for the rest), from ${esc(String(LH.desde || ''))} to ${esc(String(LH.hasta || ''))}. Matched by league, kick-off and team names.`)}</p>
      <ul class="sd-k"><li><span>${T('Cruzados', 'Matched')}</span><b>${nf(c.cruzados)}</b></li><li><span>${T('Terminados en las dos', 'Finished in both')}</span><b>${nf(c.ambos)}</b></li>
        <li><span>${T('Mismo marcador', 'Same score')}</span><b>${pc == null ? '–' : `${nf(pc, 0)} %`}</b><small>${c.igual}/${c.ambos}</small></li><li><span>${T('Horario distinto (+15 min)', 'Different kick-off (15+ min)')}</span><b>${nf(c.hora)}</b></li></ul>
      ${d.length ? `<div class="scroll"><table class="t sd-t"><caption class="sd-cap">${T('Marcadores que no coinciden: se revisan a mano antes de usarlos en el modelo.', 'Scores that do not match: checked by hand before the model uses them.')}</caption><thead><tr><th>${T('Partido', 'Match')}</th><th>API-Football</th><th>football-data.org</th></tr></thead><tbody>${d.map(({p, b}) => `<tr><td>${esc(p.l[1])} – ${esc(p.v[1])}<small> · ${esc(new Date(p.f).toLocaleDateString(loc()))}</small></td><td>${p.gl}-${p.gv}</td><td>${b.gl}-${b.gv}</td></tr>`).join('')}</tbody></table></div>`
        : c.ambos ? `<p class="sd-okm">${T('Todos los marcadores coinciden.', 'All scores match.')}</p>` : `<p class="sub">${T('Todavía no hay partidos terminados en las dos fuentes en este período.', 'No matches finished in both sources in this period yet.')}</p>`}
      <p class="nota">${T('Si las fuentes no coinciden, la web muestra el dato de API-Football en el en vivo y el de football-data.org en el modelo, y lo deja anotado acá. No se corrige ningún dato a mano sin revisarlo.', 'If sources disagree, the site shows API-Football in live views and football-data.org in the model, and logs it here. No data is edited by hand without review.')}</p></section>`;
  }

  /* Demoras del en vivo ahora: lee lo mismo que la pantalla En vivo (nuestra tabla pública, 0 consultas al proveedor) */
  let pidioVivo = 0;
  const dur = (x) => (x == null ? '—' : x < 90 ? T(`${x} s`, `${x} s`) : x < 5400 ? T(`${Math.round(x / 60)} min`, `${Math.round(x / 60)} min`) : T(`${nf(x / 3600, 1)} h`, `${nf(x / 3600, 1)} h`));
  function bloqueDemoras() {
    const M = A.monitorVivo; if (!M || !M.demoras) return '';
    const d = M.demoras();
    if (!d.leido && Date.now() - pidioVivo > 20e3) { pidioVivo = Date.now(); M.leer(); setTimeout(() => { if (/^#fuentes/.test(location.hash) && A.rerender) A.rerender(); }, 3500); }
    const r = d.resumen, cls = (x, lim) => (x == null ? '' : x <= lim ? 'ok' : x <= 3 * lim ? 'atr' : 'mal');
    const cuerpo = !d.leido ? `<p class="sub">${d.falla ? T('No se pudo leer el en vivo.', 'Could not read live data.') : T('Leyendo el en vivo…', 'Reading live data…')}</p>`
      : !r.n ? `<p class="sub">${T('No hay partidos en juego ahora. Cuando haya, acá se ve hace cuánto llegó cada dato.', 'No matches in play now. When there are, this shows how long ago each data point arrived.')}</p>`
      : `<ul class="sd-k"><li><span>${T('Partidos en juego', 'Matches in play')}</span><b>${nf(r.n)}</b></li><li><span>${T('Marcador: mediana / peor 10 %', 'Score: median / worst 10%')}</span><b>${dur(r.marcadorMed)}</b><small>${dur(r.marcadorP90)}</small></li>
          <li><span>${T('Estadísticas: mediana / peor 10 %', 'Stats: median / worst 10%')}</span><b>${dur(r.statsMed)}</b><small>${dur(r.statsP90)}</small></li><li><span>${T('Marcador sin actualizar', 'Score not updating')}</span><b>${nf(r.viejos)}</b><small>${T(`${nf(r.sinStats)} sin estadísticas`, `${nf(r.sinStats)} without stats`)}</small></li></ul>
        <div class="scroll"><table class="t sd-t sd-dem"><thead><tr><th>${T('Partido', 'Match')}</th><th>${T('Min.', 'Min.')}</th><th>${T('Marcador', 'Score')}</th><th>${T('Estadísticas', 'Stats')}</th><th>${T('Fotos', 'Snapshots')}</th><th>${T('Huecos', 'Gaps')}</th><th>${T('Correcciones', 'Corrections')}</th><th>${T('Entre fotos', 'Between snapshots')}</th></tr></thead>
        <tbody>${d.partidos.slice().sort((a, b) => (b.marcador ?? -1) - (a.marcador ?? -1)).map((x) => `<tr><td><b>${esc(x.l)} – ${esc(x.v)}</b><small>${esc(x.liga)}</small></td><td data-l="${esc(T('Min.', 'Min.'))}">${esc(x.minuto)}</td>
          <td data-l="${esc(T('Marcador', 'Score'))}"><span class="sd-e ${cls(x.marcador, 90)}">${T('hace', '')} ${dur(x.marcador)}${lang() === 'en' && x.marcador != null ? ' ago' : ''}</span></td>
          <td data-l="${esc(T('Estadísticas', 'Stats'))}">${x.conStats ? `<span class="sd-e ${cls(x.stats, 180)}">${T('hace', '')} ${dur(x.stats)}${lang() === 'en' && x.stats != null ? ' ago' : ''}</span>` : T('sin datos del proveedor', 'no provider data')}</td>
          <td data-l="${esc(T('Fotos', 'Snapshots'))}">${nf(x.fotos)}</td><td data-l="${esc(T('Huecos', 'Gaps'))}">${x.huecos == null ? '—' : T(`${nf(x.huecos)} min`, `${nf(x.huecos)} min`)}</td><td data-l="${esc(T('Correcciones', 'Corrections'))}">${x.corr == null ? '—' : nf(x.corr)}</td><td data-l="${esc(T('Entre fotos', 'Between snapshots'))}">${dur(x.intervalo == null ? null : Math.round(x.intervalo))}</td></tr>`).join('')}</tbody></table></div>`;
    return `<section class="sd" aria-labelledby="sdDem"><h2 id="sdDem">${T('Demoras del en vivo ahora', 'Live data delays now')}</h2>
      <p class="sub">${T('Hace cuánto llegó a nuestro servidor el último marcador y las últimas estadísticas de cada partido en juego, y cómo vienen las fotos por minuto. Se lee lo mismo que la pantalla En vivo, sin consultas extra al proveedor. Verde: hasta 1,5 min el marcador y 3 min las estadísticas.', 'How long ago our server received the latest score and stats for each match in play, and how the per-minute snapshots are coming in. Same data as the Live screen, no extra provider calls. Green: score within 1.5 min, stats within 3 min.')}</p>
      ${cuerpo}<p class="nota">${T('"Huecos" = minutos sin foto de 1 minuto; "Correcciones" = una cuenta del proveedor que bajó. Son horas de recepción, no la hora del evento en la cancha.', '"Gaps" = minutes without a 1-minute snapshot; "Corrections" = a provider count that went down. These are reception times, not the time of the event on the pitch.')}</p></section>`;
  }
  const vF = V.fuentes;
  if (typeof vF === 'function') V.fuentes = (...a) => {
    const h = vF(...a), extra = tablaSalud() + bloqueDemoras() + bloqueComparador();
    const i = h.indexOf('<h2>Casos especiales</h2>');
    return i > 0 ? h.slice(0, i) + extra + h.slice(i) : h + extra;
  };
  A.saludDatos = {estado, comparar, fecha};
})();
