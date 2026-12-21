/* AD EXPLICA · frases con evidencia (ZIP Maestro V10, CH-063 / CH-066 / CH-064; 21-dic-2026)
   Suma a la Lectura AD del En vivo y al Informe AD (CH-014 a CH-016); no reemplaza ninguno de los dos.
   Cuatro capas, todo determinista y sin inteligencia artificial:
     1) hechos: cada dato con partido, id, métrica, lado, valor, fuente, definición, unidad, revisión, hora de recepción,
        hora en que quedó disponible, derechos y calidad. Una corrección es una revisión nueva, nunca una sobrescritura.
     2) ultimos(): toma la última revisión disponible AL CORTE (nada posterior al corte entra) y frena si dos copias
        de la misma revisión dicen cosas distintas.
     3) candidatos(): frases ya escritas por plantilla, cada una con los ids de los hechos que la respaldan. Solo se
        compara lo comparable: misma fuente, definición y unidad, derechos aprobados, calidad válida, dato fresco y
        tomas con menos de 60 s de diferencia. Si no, se dice que no hay dato comparable.
     4) elegir(): un selector futuro (modelo local, en sombra) solo podría devolver {"candidate_ids":[...]}. Cualquier
        otra cosa (texto, ids inventados, duplicados, campos extra, sacar el aviso) se rechaza y queda la salida
        determinista. Nunca se muestra texto escrito por un modelo.
   Hoy NO hay ningún modelo conectado: el modo es siempre "deterministic". Se ve solo con la bandera ?explica=prueba.
   Calidad del dato no es confianza del pronóstico; una frecuencia n/N con N = 0 no es 0 %. */
(function (raiz) {
  'use strict';
  const METRICAS = {
    shots_on_target: {api: 'Shots on Goal', es: 'remates al arco', pt: 'chutes no alvo', en: 'shots on target', zh: '射正'},
    total_shots: {api: 'Total Shots', es: 'remates', pt: 'finalizações', en: 'shots', zh: '射门'},
    corners: {api: 'Corner Kicks', es: 'córners', pt: 'escanteios', en: 'corners', zh: '角球'}
  };
  const TXT = {
    es: {l: 'El local', v: 'el visitante', reg: 'registró', falta: (m) => `No hay datos comparables de ${m}.`, aviso: 'Dato descriptivo; no es una probabilidad ni anticipa goles.'},
    pt: {l: 'O mandante', v: 'o visitante', reg: 'registrou', falta: (m) => `Não há dados comparáveis de ${m}.`, aviso: 'Dado descritivo; não é uma probabilidade nem antecipa gols.'},
    en: {l: 'Home', v: 'away', reg: 'recorded', falta: (m) => `Comparable ${m} data is unavailable.`, aviso: 'Descriptive data; not a probability and does not predict goals.'},
    zh: {l: '主队', v: '客队', reg: '记录了', falta: (m) => `暂无可比较的${m}数据。`, aviso: '描述性数据，并非概率，也不预测进球。'}   /* chino: revisión nativa pendiente */
  };
  const entero = (x) => typeof x === 'number' && Number.isInteger(x);

  function hecho(o) {
    const f = Object.assign({rights: 'approved', quality: 'valid'}, o);
    if (!entero(f.fixture) || f.fixture <= 0 || !entero(f.revision) || f.revision < 0) throw new Error('identity');
    if ((f.side !== 'home' && f.side !== 'away') || !f.id || !f.source || !f.definition) throw new Error('scope');
    if (!entero(f.received) || !entero(f.available) || f.available < f.received) throw new Error('clock');
    if (f.value != null && (!entero(f.value) || f.value < 0)) throw new Error('counter');
    if (f.value === undefined) f.value = null;
    return Object.freeze(f);
  }
  const clave = (f) => `${f.metric}|${f.side}|${f.source}`;
  const igual = (a, b) => JSON.stringify(a, Object.keys(a).sort()) === JSON.stringify(b, Object.keys(b).sort());

  function ultimos(facts, fixture, corte) {
    const res = new Map(), vistos = new Map();
    for (const f of facts) {
      if (f.fixture !== fixture || f.available > corte) continue;
      const k = clave(f) + '#' + f.revision;
      if (vistos.has(k) && !igual(vistos.get(k), f)) throw new Error('conflicting revision');
      vistos.set(k, f);
      const old = res.get(clave(f));
      if (!old || f.revision > old.revision) res.set(clave(f), f);
    }
    return [...res.values()];
  }
  function comparables(a, b, corte, maxEdad = 180) {
    return a.rights === 'approved' && b.rights === 'approved' && a.quality === 'valid' && b.quality === 'valid'
      && a.metric === b.metric && a.unit === 'count' && b.unit === 'count' && a.source === b.source && a.definition === b.definition
      && a.value != null && b.value != null && corte - a.received >= 0 && corte - a.received <= maxEdad
      && corte - b.received >= 0 && corte - b.received <= maxEdad && Math.abs(a.received - b.received) <= 60;
  }
  function candidatos(facts, fixture, corte, lang = 'es', metricas = ['shots_on_target']) {
    if (!TXT[lang]) throw new Error('language');
    const t = TXT[lang], filas = ultimos(facts, fixture, corte), out = [];
    for (const m of metricas) {
      const nom = METRICAS[m][lang], a = filas.filter((f) => f.metric === m && f.side === 'home'), b = filas.filter((f) => f.metric === m && f.side === 'away');
      const pares = [];
      for (const x of a) for (const y of b) if (comparables(x, y, corte)) pares.push([x, y]);
      if (pares.length !== 1) { out.push({id: 'missing:' + m, text: t.falta(nom), evidence: [], critical: true}); continue; }
      const [x, y] = pares[0];
      out.push({id: m, text: lang === 'zh' ? `${t.l}${t.reg}${x.value}次${nom}，${t.v}${t.reg}${y.value}次。` : `${t.l} ${t.reg} ${x.value} ${nom}; ${t.v} ${t.reg} ${y.value}.`,
        evidence: [x.id, y.id], critical: false, values: [x.value, y.value], source: x.source, definition: x.definition, received: [x.received, y.received]});
    }
    out.push({id: 'limit', text: t.aviso, evidence: [], critical: true});
    return out;
  }
  function elegir(cands, raw) {
    const por = new Map(cands.map((c) => [c.id, c]));
    if (raw == null) return [cands, 'deterministic'];
    if (typeof raw !== 'string' || raw.length > 1024) return [cands, 'fallback'];
    try {
      /* claves repetidas: JSON.parse se queda con la última en silencio, así que se rechazan antes */
      const claves = raw.match(/"((?:[^"\\]|\\.)*)"\s*:/g) || [];
      if (new Set(claves).size !== claves.length) throw new Error('duplicate key');
      const o = JSON.parse(raw);
      if (!o || typeof o !== 'object' || Array.isArray(o) || Object.keys(o).length !== 1 || !('candidate_ids' in o)) throw new Error('shape');
      const ids = o.candidate_ids;
      if (!Array.isArray(ids) || ids.length < 1 || ids.length > cands.length || ids.some((i) => typeof i !== 'string')) throw new Error('ids');
      if (new Set(ids).size !== ids.length || ids.some((i) => !por.has(i))) throw new Error('ids');
      if (cands.some((c) => c.critical && !ids.includes(c.id))) throw new Error('critical');
      if (cands.some((c) => !c.critical) && ids.every((i) => por.get(i).critical)) throw new Error('evidence');
      return [ids.map((i) => por.get(i)), 'selected'];
    } catch (e) { return [cands, 'fallback']; }
  }
  /* sha-256 en JS puro (sin dependencias), para la huella del informe */
  function sha256(str) {
    const K = [], H = [];
    let n = 2, c = 0;
    const frac = (x) => ((x - Math.floor(x)) * 4294967296) >>> 0;
    while (c < 64) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (c < 8) H[c] = frac(Math.sqrt(n)); K[c] = frac(Math.cbrt(n)); c++; } n++; }
    const b = unescape(encodeURIComponent(str)), L = b.length, W = [];
    const words = [];
    for (let i = 0; i < L; i++) words[i >> 2] |= b.charCodeAt(i) << (24 - 8 * (i % 4));
    words[L >> 2] |= 0x80 << (24 - 8 * (L % 4));
    const nb = (((L + 8) >> 6) + 1) * 16; for (let i = 0; i < nb; i++) words[i] = words[i] | 0;
    words[nb - 1] = L * 8;
    const r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let j = 0; j < nb; j += 16) {
      let [a, bb, cc, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        if (i < 16) W[i] = words[j + i]; else W[i] = (r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3)) + W[i - 16] + (r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10)) + W[i - 7] | 0;
        const t1 = h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i] | 0, t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & cc) ^ (bb & cc)) | 0;
        h = g; g = f; f = e; e = d + t1 | 0; d = cc; cc = bb; bb = a; a = t1 + t2 | 0;
      }
      H[0] = H[0] + a | 0; H[1] = H[1] + bb | 0; H[2] = H[2] + cc | 0; H[3] = H[3] + d | 0; H[4] = H[4] + e | 0; H[5] = H[5] + f | 0; H[6] = H[6] + g | 0; H[7] = H[7] + h | 0;
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  const canon = (o) => Array.isArray(o) ? '[' + o.map(canon).join(',') + ']' : o && typeof o === 'object' ? '{' + Object.keys(o).sort().map((k) => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}' : JSON.stringify(o);
  function informe(facts, fixture, corte, lang = 'es', salidaModelo = null, metricas) {
    const [elegidos, modo] = elegir(candidatos(facts, fixture, corte, lang, metricas), salidaModelo);
    const body = {fixture, as_of: corte, language: lang, template_version: 'AD-explica-1', mode: modo, paragraphs: elegidos};
    body.sha256 = sha256(canon(body));
    return body;
  }
  function frecuencia(k, n) {
    if (!entero(k) || !entero(n) || k < 0 || k > n) throw new Error('frequency');
    return {k, n, fraction: n === 0 ? null : k / n, kind: 'observed_frequency'};
  }
  /* adaptador del En vivo: stats de API-Football [[clave, local, visita], ...] tomadas a la hora stats_hora */
  function desdeVivo(f) {
    if (!f || !f.id || !Array.isArray(f.stats) || !f.stats_hora) return [];
    const rec = Math.floor(new Date(f.stats_hora).getTime() / 1000);
    if (!isFinite(rec)) return [];
    const out = [];
    for (const [m, d] of Object.entries(METRICAS)) {
      const fila = f.stats.find((z) => z[0] === d.api);
      if (!fila) continue;
      ['home', 'away'].forEach((side, i) => {
        const x = fila[i + 1], v = x == null || x === '' ? null : Number(x);
        try { out.push(hecho({fixture: +f.id, id: `${m}:${side}:${rec}`, metric: m, side, value: Number.isInteger(v) && v >= 0 ? v : null,
          source: 'API-Football', definition: d.api, unit: 'count', revision: rec, received: rec, available: rec})); } catch (e) { /* dato inválido: queda fuera y la frase dice que falta */ }
      });
    }
    return out;
  }
  const API = {METRICAS, hecho, ultimos, comparables, candidatos, elegir, informe, frecuencia, desdeVivo, sha256, VERSION: 'AD Explica v1 (determinista)'};
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (raiz && raiz.ADX) raiz.ADX.explica = API;
})(typeof window !== 'undefined' ? window : null);
