/* Pruebas de AD Explica: las 26 de la referencia del ZIP Maestro V10 (test_explain_reference.py), pasadas a JS,
   más 4 del adaptador del En vivo. Uso: node pruebas/explica_v10.js */
const X = require('../explica.js');
let ok = 0, mal = 0;
const t = (nombre, fn) => { try { fn(); ok++; } catch (e) { mal++; console.log('FALLA', nombre, e.message); } };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
const lanza = (fn) => { let x = false; try { fn(); } catch (e) { x = true; } if (!x) throw new Error('no lanzó'); };
const A = X.hecho({fixture: 1, id: 'F1', metric: 'shots_on_target', side: 'home', value: 5, source: 'demo', definition: 'v1', unit: 'count', revision: 1, received: 100, available: 101});
const B = X.hecho({...A, id: 'F2', side: 'away', value: 2});
const rep = (o) => X.hecho({...A, ...o}), repB = (o) => X.hecho({...B, ...o});
const r = (facts, lang = 'es', raw = null) => X.informe(facts || [A, B], 1, 150, lang, raw);
const first = (facts) => r(facts).paragraphs[0].id;
t('values', () => { const p = r().paragraphs[0]; if (!/5/.test(p.text) || !/2/.test(p.text)) throw new Error(p.text); eq(p.evidence, ['F1', 'F2']); });
t('zero', () => eq(first([rep({value: 0}), B]), 'shots_on_target'));
t('missing', () => eq(first([A, repB({value: null})]), 'missing:shots_on_target'));
t('rights', () => eq(first([A, repB({rights: 'pending'})]), 'missing:shots_on_target'));
t('late_revocation', () => eq(first([A, B, repB({id: 'F3', revision: 2, rights: 'denied'})]), 'missing:shots_on_target'));
t('bad_quality', () => eq(first([A, repB({quality: 'conflict'})]), 'missing:shots_on_target'));
t('fixture_scope', () => eq(first([A, repB({fixture: 2})]), 'missing:shots_on_target'));
t('future', () => eq(first([A, repB({available: 151})]), 'missing:shots_on_target'));
t('stale', () => eq(X.informe([A, B], 1, 281).paragraphs[0].id, 'missing:shots_on_target'));
t('different_definition', () => eq(first([A, repB({definition: 'v2'})]), 'missing:shots_on_target'));
t('different_source', () => eq(first([A, repB({source: 'other'})]), 'missing:shots_on_target'));
t('different_unit', () => eq(first([A, repB({unit: 'percentage'})]), 'missing:shots_on_target'));
t('skew', () => eq(first([A, repB({received: 20, available: 21})]), 'missing:shots_on_target'));
t('two_sources', () => eq(first([A, B, rep({source: 'other'}), repB({source: 'other'})]), 'missing:shots_on_target'));
t('revision', () => { const c = rep({id: 'F3', revision: 2, value: 7, available: 140}); if (!/7/.test(r([c, B, A]).paragraphs[0].text)) throw new Error('sin 7'); });
t('replay', () => { const c = rep({id: 'F3', revision: 2, value: 7, available: 160}); eq(r([A, B, c]), r()); });
t('conflict', () => lanza(() => r([A, B, rep({value: 7})])));
t('negative', () => lanza(() => rep({value: -1})));
t('languages', () => { for (const l of ['es', 'pt', 'en', 'zh']) eq(r(null, l).paragraphs[0].evidence, ['F1', 'F2']); });
t('valid_selector', () => eq(r(null, 'es', '{"candidate_ids":["limit","shots_on_target"]}').mode, 'selected'));
t('invalid_selector', () => {
  for (const raw of ['{"candidate_ids":["unknown","limit"]}', '{"candidate_ids":["shots_on_target"]}', '{"candidate_ids":["limit"]}', '{"candidate_ids":["shots_on_target","shots_on_target","limit"]}',
    '{"candidate_ids":["shots_on_target","limit"],"text":"inventado"}', '{"candidate_ids":["shots_on_target","limit"],"candidate_ids":["shots_on_target","limit"]}', 'invalid', 'x'.repeat(1025), '{"candidate_ids":[{}]}']) {
    const x = r(null, 'es', raw); eq(x.mode, 'fallback'); eq(x.paragraphs, r().paragraphs);
  }
});
t('default', () => eq(r().mode, 'deterministic'));
t('hash', () => { eq(r().sha256, r().sha256); if (!/^[0-9a-f]{64}$/.test(r().sha256)) throw new Error('hash'); });
t('sha256 conocido', () => eq(X.sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
t('frequency', () => eq(X.frecuencia(3, 5).fraction, 0.6));
t('zero_denominator', () => eq(X.frecuencia(0, 0).fraction, null));
t('bad_frequency', () => lanza(() => X.frecuencia(4, 3)));
/* adaptador del En vivo */
const F = {id: 99, stats_hora: '2026-12-21T03:00:00Z', stats: [['Shots on Goal', 4, '1'], ['Total Shots', 9, 5], ['Corner Kicks', null, 3]]};
const corte = Math.floor(Date.parse(F.stats_hora) / 1000) + 30, H = X.desdeVivo(F);
t('vivo: 6 hechos', () => eq(H.length, 6));
t('vivo: remates comparables', () => { const p = X.informe(H, 99, corte, 'es', null, ['shots_on_target', 'total_shots']).paragraphs; eq(p[0].values, [4, 1]); eq(p[1].values, [9, 5]); });
t('vivo: córner sin dato local = falta', () => eq(X.informe(H, 99, corte, 'es', null, ['corners']).paragraphs[0].id, 'missing:corners'));
t('vivo: dato viejo (más de 3 min) = falta', () => eq(X.informe(H, 99, corte + 600).paragraphs[0].id, 'missing:shots_on_target'));
console.log(`${ok}/${ok + mal} pruebas OK`); process.exit(mal ? 1 : 0);
