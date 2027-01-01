/* INFORME AD DEL PARTIDO · motor determinista (Directiva Global Intelligence, punto 8; plantilla del informe 05; 19-dic-2026)
   Primera pieza de la "IA modular": NO usa ningún modelo de lenguaje ni servicio pago. Arma el informe con plantillas fijas
   a partir de HECHOS con identificador (F1, F2…), cada uno con fuente, fecha de corte y tamaño de muestra.
   Un validador revisa el texto antes de mostrarlo:
     1) cada número del texto tiene que estar en algún hecho citado;
     2) no puede haber palabras de certeza, urgencia o recuperación ("seguro", "fija", "garantizado", "apostá", "recuperar"…);
     3) las probabilidades suman 100 %.
   Si algo falla, el informe no se muestra y se dice por qué. Si un dato falta, el informe dice que falta.
   Ruta: #informe-<id del partido>. Enlace desde la página del partido (ADX.trasCabecera, sin tocar lo que ya había).
   API: ADX.informeAD(id) -> {hechos, parrafos, validacion}. Los hechos sirven para un motor de lenguaje futuro, que solo
   podrá redactar con ellos. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, V, esc} = A;
  const en = () => !!(window.ADI18N && window.ADI18N.lang && window.ADI18N.lang() === 'en');
  const T = (es, ing) => (en() ? ing : es);
  const loc = () => (window.ADI18N && window.ADI18N.locale && window.ADI18N.locale()) || 'es-AR';
  const nom = (id) => (S.E && S.E[id] ? S.E[id].s || S.E[id].n : T('Equipo ', 'Team ') + id);
  const compN = (c) => (S.CC && S.CC[c] ? S.CC[c].n : c);
  const pct = (x) => Math.round(100 * x);
  const fin = (p) => p.gl != null && p.gv != null && p.st === 'FINISHED';   /* adjudicados fuera, como en estadísticas */
  const fechaC = (iso) => new Date(iso).toLocaleDateString(loc(), {day: 'numeric', month: 'short', year: 'numeric'});
  const ATRASO_DIAS = 30;   /* más días sin partidos guardados = posible atraso de datos (receso, copa fuera de base o fuente caída) */
  const PROHIBIDAS = /\b(segur[oa]s?|fija|garantizad[oa]s?|garantía|apost[aá]|apuesta ya|no te lo pierdas|recuper[aá]r?|infalible|certeza absoluta|sure|guaranteed|lock|bet now|chase)\b/i;

  function previos(eq, antes, filtro) {
    return (S.P || []).filter((p) => fin(p) && p.f < antes && (p.l === eq || p.v === eq) && (!filtro || filtro(p))).sort((a, b) => (a.f < b.f ? 1 : -1));
  }
  function resumen(eq, L) {
    let g = 0, e = 0, d = 0, gf = 0, gc = 0;
    for (const p of L) { const loc_ = p.l === eq, a = loc_ ? p.gl : p.gv, b = loc_ ? p.gv : p.gl; gf += a; gc += b; if (a > b) g++; else if (a === b) e++; else d++; }
    return {n: L.length, g, e, d, gf, gc, desde: L.length ? L[L.length - 1].f : null, hasta: L.length ? L[0].f : null};
  }

  /* validador: párrafos [{txt, refs: [hechos]}] -> lista de errores (vacía = publicable) */
  function validar(pars) {
    const errores = [];
    for (const pa of pars) {
      const citados = new Set(); for (const h of (pa.refs || []).filter(Boolean)) { (h.valores || []).forEach((v) => citados.add(String(v))); (h.texto.match(/\d+/g) || []).forEach((x) => citados.add(x)); }
      const nums = pa.txt.replace(/\b(v2|1X2)\b/g, '').match(/\d+/g) || [];
      for (const x of nums) if (!citados.has(x)) errores.push(T(`número sin hecho que lo respalde: ${x}`, `number without a supporting fact: ${x}`));
      if (PROHIBIDAS.test(pa.txt)) errores.push(T('lenguaje de certeza o de apuesta', 'certainty or betting language'));
    }
    return errores;
  }
  A.informeValidar = validar;

  A.informeAD = function (id) {
    const p = S.byId && S.byId.get(+id);
    if (!p) return null;
    const H = [], add = (h) => { h.id = 'F' + (H.length + 1); H.push(h); return h; };
    const corte = p.f, fuenteRes = T('Resultados de football-data.org guardados por AnalyticData', 'football-data.org results stored by AnalyticData');
    const f1 = add({key: 'identity', unit: 'text', tipo: T('Identidad', 'Identity'), texto: `${compN(p.c)} · ${nom(p.l)} vs ${nom(p.v)} · ${fechaC(p.f)}`, valores: [], fuente: 'football-data.org', corte: p.f});
    /* probabilidades del modelo en producción */
    const m = p.m || {};
    const pr = m.e || (m.p1 != null ? [m.p1, m.px, m.p2] : null);
    let f2 = null;
    if (pr) {
      const v = pr.map(pct), dif = 100 - v.reduce((a, b) => a + b, 0);
      v[v.indexOf(Math.max(...v))] += dif;   /* redondeo que suma 100, documentado */
      f2 = add({key: 'model_1x2', unit: 'percent', modelo: m.e ? 'v2' : 'comb', crudo: pr.slice(), tipo: T('Estimación del modelo', 'Model estimate'), texto: T(`Modelo ${m.e ? 'v2' : 'Poisson+Elo'}: local ${v[0]} %, empate ${v[1]} %, visitante ${v[2]} %`, `Model ${m.e ? 'v2' : 'Poisson+Elo'}: home ${v[0]} %, draw ${v[1]} %, away ${v[2]} %`), valores: v, fuente: T('Modelo propio de AnalyticData (estimación, no certeza)', 'AnalyticData own model (estimate, not certainty)'), corte: T('datos anteriores al partido', 'data before the match')});
    }
    /* forma reciente: 5 y 10 */
    const fo = {};
    for (const [eq, lado] of [[p.l, 'l'], [p.v, 'v']]) {
      const L = previos(eq, corte);
      for (const n of [5, 10]) {
        const r = resumen(eq, L.slice(0, n));
        fo[lado + n] = r.n ? add({key: `form_last_${n}`, unit: 'count', lado, tipo: T(`Últimos ${n} partidos`, `Last ${n} matches`), equipo: eq, texto: T(`${nom(eq)}: ${r.g} G, ${r.e} E, ${r.d} P; ${r.gf} goles a favor y ${r.gc} en contra (n ${r.n})`, `${nom(eq)}: ${r.g} W, ${r.e} D, ${r.d} L; ${r.gf} scored and ${r.gc} conceded (n ${r.n})`), valores: [r.g, r.e, r.d, r.gf, r.gc, r.n, n], fuente: fuenteRes, corte, r}) : null;
      }
    }
    /* condición: local en casa, visitante fuera (últimos 10) */
    const cl = resumen(p.l, previos(p.l, corte, (q) => q.l === p.l).slice(0, 10)), cv = resumen(p.v, previos(p.v, corte, (q) => q.v === p.v).slice(0, 10));
    const fCl = cl.n ? add({key: 'home_record_10', unit: 'count', lado: 'l', tipo: T('Como local', 'At home'), equipo: p.l, texto: T(`${nom(p.l)} de local: ${cl.g} G, ${cl.e} E, ${cl.d} P (n ${cl.n})`, `${nom(p.l)} at home: ${cl.g} W, ${cl.e} D, ${cl.d} L (n ${cl.n})`), valores: [cl.g, cl.e, cl.d, cl.n], fuente: fuenteRes, corte}) : null;
    const fCv = cv.n ? add({key: 'away_record_10', unit: 'count', lado: 'v', tipo: T('Como visitante', 'Away'), equipo: p.v, texto: T(`${nom(p.v)} de visitante: ${cv.g} G, ${cv.e} E, ${cv.d} P (n ${cv.n})`, `${nom(p.v)} away: ${cv.g} W, ${cv.e} D, ${cv.d} L (n ${cv.n})`), valores: [cv.g, cv.e, cv.d, cv.n], fuente: fuenteRes, corte}) : null;
    /* historial entre ambos */
    const h2 = (S.P || []).filter((q) => fin(q) && q.f < corte && ((q.l === p.l && q.v === p.v) || (q.l === p.v && q.v === p.l))).sort((a, b) => (a.f < b.f ? 1 : -1)).slice(0, 6);
    let fH = null;
    if (h2.length) {
      const r = resumen(p.l, h2);
      fH = add({key: 'head_to_head_6', unit: 'count', tipo: T('Historial entre ambos', 'Head to head'), texto: T(`En los últimos ${r.n} cruces guardados, ${nom(p.l)} ganó ${r.g}, empataron ${r.e} y perdió ${r.d} (desde ${fechaC(r.desde)})`, `In the last ${r.n} stored meetings, ${nom(p.l)} won ${r.g}, drew ${r.e} and lost ${r.d} (since ${fechaC(r.desde)})`), valores: [r.n, r.g, r.e, r.d], fuente: fuenteRes, corte, lista: h2.map((q) => `${fechaC(q.f)}: ${nom(q.l)} ${q.gl}-${q.gv} ${nom(q.v)}`)});
    }
    /* descanso (solo competiciones de nuestra base) */
    const desc = (eq) => { const u = previos(eq, corte)[0]; return u ? Math.floor((Date.parse(corte) - Date.parse(u.f)) / 864e5) : null; };
    const dl = desc(p.l), dv = desc(p.v);
    const fD = dl != null && dv != null ? add({key: 'rest_days', unit: 'days', tipo: T('Días desde el último partido', 'Days since last match'), texto: T(`${nom(p.l)}: ${dl} días; ${nom(p.v)}: ${dv} días`, `${nom(p.l)}: ${dl} days; ${nom(p.v)}: ${dv} days`), valores: [dl, dv], fuente: fuenteRes, corte, limite: T('Solo cuenta partidos de las competiciones de nuestra base; copas y selecciones pueden faltar. En nuestras pruebas, el descanso no mejoró el pronóstico.', 'Only counts matches in our competitions; cups and national teams may be missing. In our tests, rest did not improve the forecast.')}) : null;
    /* faltantes declarados */
    const falta = [T('alineaciones confirmadas', 'confirmed line-ups'), T('lesiones y suspensiones verificadas', 'verified injuries and suspensions'), T('xG histórico por equipo', 'historical team xG')];

    /* plantillas */
    const ref = (...fs) => fs.filter(Boolean).map((f) => `<sup><a href="#inf-${f.id}" class="inf-ref">${f.id}</a></sup>`).join('');
    const P_ = [];
    P_.push({txt: T(`${nom(p.l)} recibe a ${nom(p.v)} por ${compN(p.c)}.`, `${nom(p.l)} host ${nom(p.v)} in ${compN(p.c)}.`), refs: [f1]});
    if (f2) {
      const v = f2.valores, mx = Math.max(...v), empMax = ((c) => c[0] - c[1] < 0.005)([...f2.crudo].sort((x, y) => y - x))   /* empate real en el máximo (antes del redondeo a 100) */, i = v.indexOf(mx), nombres = [T('una victoria local', 'a home win'), T('un empate', 'a draw'), T('una victoria visitante', 'an away win')];
      const tono = v[i] >= 60 ? T('es el resultado más probable, con margen', 'is the most likely result, by a margin') : v[i] >= 45 ? T('es el resultado más probable, sin ser dominante', 'is the most likely result, without dominating') : T('apenas encabeza un reparto parejo', 'only narrowly leads an even split');
      if (empMax) P_.push({txt: T(`Para el modelo no hay un resultado que encabece: ${v[0]} % local, ${v[1]} % empate y ${v[2]} % visitante. Es una estimación, no una certeza.`, `For the model no result leads: ${v[0]} % home, ${v[1]} % draw and ${v[2]} % away. It is an estimate, not a certainty.`), refs: [f2]});
      else P_.push({txt: T(`Para el modelo, ${nombres[i]} ${tono}: ${v[0]} % local, ${v[1]} % empate y ${v[2]} % visitante. Es una estimación, no una certeza.`, `For the model, ${nombres[i]} ${tono}: ${v[0]} % home, ${v[1]} % draw and ${v[2]} % away. It is an estimate, not a certainty.`), refs: [f2]});
    } else P_.push({txt: T('El modelo todavía no tiene una estimación para este partido.', 'The model has no estimate for this match yet.'), refs: []});
    const fl5 = fo.l5, fv5 = fo.v5;
    if (fl5 && fv5) P_.push({txt: T(`En sus últimos ${fl5.r.n} partidos, ${nom(p.l)} ganó ${fl5.r.g} y ${nom(p.v)} ganó ${fv5.r.g} de ${fv5.r.n}. Con muestras tan chicas, la forma reciente orienta pero no decide: en nuestras pruebas, "últimos 5" fue la ventana menos confiable.`, `In their last ${fl5.r.n} matches, ${nom(p.l)} won ${fl5.r.g} and ${nom(p.v)} won ${fv5.r.g} of ${fv5.r.n}. With samples this small, recent form is a hint, not a verdict: in our tests, "last 5" was the least reliable window.`), refs: [fl5, fv5, fo.l10, fo.v10]});
    if (fCl || fCv) P_.push({txt: T(`Por condición: ${fCl ? `${nom(p.l)} ganó ${cl.g} de sus últimos ${cl.n} de local` : 'no hay partidos de local guardados'}; ${fCv ? `${nom(p.v)} ganó ${cv.g} de sus últimos ${cv.n} de visitante` : 'no hay partidos de visitante guardados'}.`, `By venue: ${fCl ? `${nom(p.l)} won ${cl.g} of their last ${cl.n} at home` : 'no home matches stored'}; ${fCv ? `${nom(p.v)} won ${cv.g} of their last ${cv.n} away` : 'no away matches stored'}.`), refs: [fCl, fCv]});
    P_.push(fH ? {txt: T(`Entre ellos hay ${fH.valores[0]} cruces guardados: ${nom(p.l)} ganó ${fH.valores[1]}, empataron ${fH.valores[2]} y perdió ${fH.valores[3]}. Planteles y entrenadores cambian: es contexto, no un ajuste del modelo.`, `There are ${fH.valores[0]} stored meetings: ${nom(p.l)} won ${fH.valores[1]}, drew ${fH.valores[2]} and lost ${fH.valores[3]}. Squads and coaches change: this is context, not a model adjustment.`), refs: [fH]} : {txt: T('No hay cruces entre ambos en nuestra base.', 'No meetings between them in our database.'), refs: []});
    if (fD) P_.push({txt: T(`Descanso: ${dl} días para ${nom(p.l)} y ${dv} días para ${nom(p.v)}, contando solo nuestras competiciones.`, `Rest: ${dl} days for ${nom(p.l)} and ${dv} days for ${nom(p.v)}, counting only our competitions.`), refs: [fD]});
    const viejo = [[p.l, dl], [p.v, dv]].filter(([, d]) => d != null && d > ATRASO_DIAS);
    if (fD && viejo.length) P_.push({txt: T(`Atención: ${viejo.map(([e, d]) => `el último partido guardado de ${nom(e)} es de hace ${d} días`).join(' y ')}; puede faltar información reciente.`, `Note: ${viejo.map(([e, d]) => `the last stored match of ${nom(e)} was ${d} days ago`).join(' and ')}; recent information may be missing.`), refs: [fD], atraso: true});
    P_.push({txt: T(`Falta: ${falta.join(', ')}. Cuando estén disponibles con fuente, se suman.`, `Missing: ${falta.join(', ')}. They will be added when available with a source.`), refs: []});

    const errores = validar(P_);
    if (f2 && f2.valores.reduce((a, b) => a + b, 0) !== 100) errores.push(T('las probabilidades no suman 100 %', 'probabilities do not sum to 100%'));
    return {p, hechos: H, parrafos: P_.map((x) => ({txt: x.txt, refs: x.refs.filter(Boolean).map((f) => f.id), html: esc(x.txt) + ' ' + ref(...x.refs)})), validacion: {ok: !errores.length, errores}, plantilla: 'informe-ad v1 (determinista)', falta, atraso: viejo.map(([e, d]) => ({equipo: e, dias: d}))};
  };

  /* Paquete de hechos con el esquema del informe CH-014 (maestro V5, 19-dic): fixture_id, revision, as_of, facts[], missing[].
     revision = huella corta del contenido de los hechos: si se corrige un resultado guardado, cambia sola. Los hechos son de
     resultados guardados o del modelo propio (quality 'stored' o 'model'); nunca 'synthetic' en producción. */
  const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  A.informeFactBag = function (id, I) {
    I = I || A.informeAD(id); if (!I) return null;
    const p = I.p, lado = (h) => (h.lado === 'l' ? 'home' : h.lado === 'v' ? 'away' : h.equipo === p.l ? 'home' : h.equipo === p.v ? 'away' : 'match');
    const facts = I.hechos.map((h) => ({id: h.id, key: h.key, team: lado(h), value: h.valores, unit: h.unit, definition: 'informe-ad v1', source: h.fuente,
      received_at: /^\d{4}-/.test(h.corte) ? h.corte : p.f, quality: h.key === 'model_1x2' ? 'model' : 'stored', text: h.texto}));
    const missing = I.falta.slice(); if (!I.hechos.some((h) => h.key === 'model_1x2')) missing.unshift('model_1x2');
    return {fixture_id: String(p.id), revision: fnv(JSON.stringify(facts.map((f) => [f.key, f.team, f.value]))), as_of: p.f, facts, missing,
      stale: I.atraso, template: I.plantilla, valid: I.validacion.ok};
  };

  function control(I) {
    const B = A.informeFactBag(null, I), citados = new Set(I.parrafos.flatMap((x) => x.refs)).size;
    const fila = (k, v, cls = '') => `<div><dt>${k}</dt><dd class="${cls}">${v}</dd></div>`;
    return `<aside class="inf-ctl" aria-label="${T('Control del informe', 'Report check')}"><h2>${T('Control del informe', 'Report check')}</h2><dl>
      ${fila(T('Motor', 'Engine'), T('Plantilla fija (sin IA generativa)', 'Fixed template (no generative AI)'))}
      ${fila(T('Validación', 'Validation'), I.validacion.ok ? T('Aprobada', 'Passed') : T('No aprobada', 'Failed'), I.validacion.ok ? 'ok' : 'mal')}
      ${fila(T('Hechos citados', 'Facts cited'), `${citados} / ${I.hechos.length}`)}
      ${fila(T('Sin cobertura', 'Not covered'), String(B.missing.length))}
      ${fila(T('Presión en vivo', 'Live pressure'), T('No aplica antes del partido', 'Not applicable before kickoff'))}
      ${fila('xG', T('Sin fuente por equipo', 'No team source'))}
      ${fila(T('Datos al día', 'Data up to date'), I.atraso.length ? T('Posible atraso', 'Possibly stale') : T('Sí', 'Yes'), I.atraso.length ? 'mal' : 'ok')}
      ${fila(T('Revisión', 'Revision'), `<code>${B.revision}</code>`)}
    </dl><p class="nota">${T('Sin garantías ni certezas.', 'No guarantees or certainties.')}</p></aside>`;
  }
  /* Preguntas rápidas (ZIP V10, CH-064), solo con ?explica=prueba. Responden con los mismos hechos del informe: no hay
     texto libre ni chatbot. Cada respuesta dice fuente, corte y muestra. Frecuencia histórica no es probabilidad futura. */
  const EXPLICA = (() => { try { return /[?&#]explica=prueba\b/.test(location.href) || localStorage.getItem('ad_explica') === 'prueba'; } catch (e) { return false; } })();
  function preguntas(I) {
    if (!EXPLICA) return '';
    const H = (re) => I.hechos.filter((h) => re.test(h.key));
    const lista = (hs, vacio) => hs.length ? `<ul>${hs.map((h) => `<li>${esc(h.texto)} <a class="inf-ref" href="#inf-${h.id}">${h.id}</a><small>${T('Fuente', 'Source')}: ${esc(h.fuente)} · ${T('corte', 'cut-off')}: ${esc(/^\d{4}-/.test(h.corte) ? fechaC(h.corte) : String(h.corte))}</small></li>`).join('')}</ul>` : `<p>${vacio}</p>`;
    const sinDato = T('Sin datos guardados para responder esto.', 'No stored data to answer this.');
    const Q = [
      [T('¿Qué forma reciente tiene cada equipo?', 'What is each team\'s recent form?'), lista(H(/^form_last_/), sinDato) + `<p class="nota">${T('Es lo que pasó en esa muestra; no es la probabilidad del próximo partido.', 'This is what happened in that sample; it is not the probability for the next match.')}</p>`],
      [T('¿Cómo les va de local y de visitante?', 'How do they do at home and away?'), lista(H(/^(home|away)_record_10$/), sinDato)],
      [T('¿Qué pasó entre ellos antes?', 'What happened between them before?'), lista(H(/^head_to_head_6$/), T('No hay cruces guardados entre estos equipos.', 'No stored meetings between these teams.'))],
      [T('¿Qué datos faltan?', 'What data is missing?'), `<ul>${I.falta.map((x) => `<li>${esc(x)}</li>`).join('')}${I.atraso.length ? `<li>${T('Posible atraso de datos en uno de los equipos.', 'Possible data delay for one of the teams.')}</li>` : ''}</ul>`],
      [T('¿De dónde salen los datos?', 'Where does the data come from?'), `<ul>${[...new Set(I.hechos.map((h) => h.fuente))].map((f) => `<li>${esc(f)}</li>`).join('')}</ul><p class="nota">${T('Calidad del dato no es confianza del pronóstico.', 'Data quality is not forecast confidence.')}</p>`]
    ];
    if (fin(I.p)) {
      const m = I.hechos.find((h) => h.key === 'model_1x2'), r = I.p.gl > I.p.gv ? 0 : I.p.gl === I.p.gv ? 1 : 2, nomR = [T('local', 'home'), T('empate', 'draw'), T('visitante', 'away')][r];
      Q.push([T('¿Qué pasó con el pronóstico?', 'How did the forecast do?'), m ? `<p>${T(`Terminó ${I.p.gl}-${I.p.gv} (${nomR}). El modelo le daba ${m.valores[r]} % a ese resultado.`, `It ended ${I.p.gl}-${I.p.gv} (${nomR}). The model gave that result ${m.valores[r]}%.`)} <a class="inf-ref" href="#inf-${m.id}">${m.id}</a></p><p class="nota">${T('Un partido solo no dice si el modelo es bueno o malo. Lo publicado y sellado antes de cada partido está en ', 'One match alone does not say whether the model is good. What was published and sealed before each match is in ')}<a href="#prueba">${T('Así nos fue', 'Track record')}</a>.</p>` : `<p>${sinDato}</p>`]);
    }
    return `<section class="inf-q" aria-label="${T('Preguntas rápidas', 'Quick questions')}"><h2 class="inf-h2">${T('Preguntas rápidas (prueba)', 'Quick questions (test)')}</h2>${Q.map(([q, a]) => `<details><summary>${q}</summary><div>${a}</div></details>`).join('')}</section>`;
  }
  V.informe = (arg) => {
    const I = A.informeAD(String(arg).split('/')[0]);
    const migas = `<nav class="migas"><a href="#partidos">${T('Partidos', 'Matches')}</a><span>›</span>${I ? `<a href="#partido-${I.p.id}">${T('Análisis del partido', 'Match analysis')}</a><span>›</span>` : ''}<span>${T('Informe AD', 'AD report')}</span></nav>`;
    if (!I) return `${migas}<div class="vacio">${T('Partido no encontrado.', 'Match not found.')}</div>`;
    const cuerpo = I.validacion.ok
      ? I.parrafos.map((x) => `<p>${x.html}</p>`).join('')
      : `<div class="aviso">${T('El informe no se publica porque no pasó la validación:', 'The report is not published because it failed validation:')} ${I.validacion.errores.map(esc).join('; ')}</div>`;
    return `${migas}<section class="inf">
      <span class="inf-k">${T('INFORME AD · PLANTILLA DETERMINISTA', 'AD REPORT · DETERMINISTIC TEMPLATE')}</span>
      <h1>${esc(nom(I.p.l))} vs ${esc(nom(I.p.v))}</h1>
      <p class="sub">${esc(compN(I.p.c))} · ${esc(fechaC(I.p.f))}. ${T('Escrito con plantillas fijas a partir de los hechos de abajo: sin inteligencia artificial generativa. Cada número lleva su referencia.', 'Written with fixed templates from the facts below: no generative AI. Every number carries its reference.')}</p>
      <div class="inf-g"><div class="inf-c">${cuerpo}</div>${control(I)}</div>
      ${preguntas(I)}
      <h2 class="inf-h2">${T('Hechos usados', 'Facts used')}</h2>
      <ol class="inf-f">${I.hechos.map((h) => `<li id="inf-${h.id}"><b>${h.id} · ${esc(h.tipo)}</b><span>${esc(h.texto)}</span>${h.lista ? `<small>${h.lista.map(esc).join(' · ')}</small>` : ''}<small>${T('Fuente', 'Source')}: ${esc(h.fuente)} · ${T('corte', 'cut-off')}: ${esc(/^\d{4}-/.test(h.corte) ? new Date(h.corte).toLocaleString(loc(), {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}) : h.corte)}${h.limite ? ' · ' + esc(h.limite) : ''}</small></li>`).join('')}</ol>
      <p class="nota">${T('Validación', 'Validation')}: ${I.validacion.ok ? T('cada número del texto está en un hecho citado, las probabilidades suman 100 % y no hay lenguaje de certeza ni de apuesta.', 'every number in the text is in a cited fact, probabilities sum to 100% and there is no certainty or betting language.') : T('falló', 'failed')} · ${esc(I.plantilla)}. ${T('No es una recomendación de apuesta.', 'Not a betting recommendation.')}</p>
      <p><a class="btn" href="#partido-${I.p.id}">${T('Volver al análisis del partido', 'Back to match analysis')}</a> <a class="btn" href="#prueba">${T('Cómo le fue al modelo', 'How the model has done')}</a></p>
    </section>`;
  };

  /* enlace en la página del partido, sumado a lo que ya había */
  const prevTC = A.trasCabecera;
  A.trasCabecera = (p) => `${prevTC ? prevTC(p) : ''}<p class="inf-link"><a class="btn" href="#informe-${p.id}">${T('Leer el informe AD del partido', 'Read the AD match report')} ›</a></p>`;

  /* las llamadas F1, F2… bajan a su fuente dentro del mismo informe sin cambiar la ruta (antes #inf-F1 iba a Inicio) */
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a.inf-ref[href^="#inf-"]');
    if (!a) return;
    const li = document.getElementById(a.getAttribute('href').slice(1));
    if (!li) return;
    e.preventDefault();
    document.querySelectorAll('.inf-f li.inf-on').forEach((x) => x.classList.remove('inf-on'));
    li.classList.add('inf-on');
    li.scrollIntoView({behavior: 'smooth', block: 'center'});
  });

  const st = document.createElement('style');
  st.textContent = `
.inf{max-width:1180px}.inf>.sub,.inf>.inf-f,.inf>.inf-h2{max-width:820px}.inf-g{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}@media (min-width:1100px){.inf-g{grid-template-columns:minmax(0,820px) minmax(240px,320px)}}
.inf-ctl{border:1px solid var(--dv-borde,#2A3A5A);border-radius:var(--dv-r-l,16px);background:var(--dv-s1,#111A2E);padding:14px 16px;align-self:start}.inf-ctl h2{font-size:16px;margin:0 0 8px}.inf-ctl dl{margin:0;display:grid}.inf-ctl dl>div{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--dv-borde,#2A3A5A)}.inf-ctl dt{color:var(--dv-cian,#00E5FF);font-weight:600;font-size:13px}.inf-ctl dd{margin:0;text-align:right;font-size:13px;overflow-wrap:anywhere}.inf-ctl dd.ok{color:var(--dv-verde,#22C55E)}.inf-ctl dd.mal{color:var(--dv-ambar,#F59E0B)}.inf-ctl .nota{color:var(--dv-ambar,#F59E0B);margin:10px 0 0}.inf-k{display:inline-block;font:700 11px/1 var(--dv-mono,monospace);letter-spacing:.14em;color:var(--dv-cian,#00E5FF);border:1px solid var(--dv-borde,#2A3A5A);border-radius:999px;padding:6px 10px}
.inf h1{margin:10px 0 4px;overflow-wrap:anywhere}.inf-c{border:1px solid var(--dv-borde,#2A3A5A);border-radius:var(--dv-r-l,16px);background:var(--dv-s1,#111A2E);padding:14px 16px;font-size:15px;line-height:1.6}
.inf-c p{margin:0 0 10px}.inf-ref{color:var(--dv-cian,#00E5FF);text-decoration:none;font-size:11px;margin-left:2px}.inf-h2{font-size:17px;margin:18px 0 6px}
.inf-f{list-style:none;margin:0;padding:0;display:grid;gap:8px}.inf-f li{display:grid;gap:2px;border-left:3px solid var(--dv-borde-fuerte,#3B4F77);padding:6px 10px;background:var(--dv-elevado,#0E1628);border-radius:0 8px 8px 0}
.inf-f li:target,.inf-f li.inf-on{border-left-color:var(--dv-cian,#00E5FF)}.inf-f b{font-size:13px}.inf-f span{font-size:14px;overflow-wrap:anywhere}.inf-f small{font-size:12px;color:var(--dv-tx3,#8796B5);overflow-wrap:anywhere}
.inf-q{max-width:820px}.inf-q details{border:1px solid var(--dv-borde,#2A3A5A);border-radius:10px;margin:6px 0;background:var(--dv-s1,#111A2E)}.inf-q summary{cursor:pointer;min-height:44px;display:flex;align-items:center;padding:0 12px;font-size:15px}.inf-q summary:focus-visible{outline:2px solid var(--dv-cian,#00E5FF);outline-offset:2px}.inf-q details>div{padding:0 12px 10px;font-size:14px}.inf-q ul{margin:4px 0;padding-left:18px}.inf-q li small{display:block;font-size:12px;color:var(--dv-tx3,#8796B5)}
.inf .btn,.inf-link .btn{min-height:44px;display:inline-flex;align-items:center;text-decoration:none;margin:4px 6px 4px 0}.inf-link{margin:8px 0}
`;
  document.head.appendChild(st);
})();
