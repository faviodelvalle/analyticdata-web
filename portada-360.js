/* =====================================================================
   PORTADA · PANEL "INTELIGENCIA FUTBOLÍSTICA 360°" · AnalyticData (referencia visual de FAVIO, 2026-12-04)
   Los números de la referencia eran ilustrativos: acá TODO sale de datos reales.
   - Próximo partido: el primer partido programado de la base (football-data.org) con la probabilidad del modelo.
   - Táctica, jugador, mapa de calor, remates y contexto: la final del Mundial 2018 (Francia 4-2 Croacia),
     con los eventos reales de Wyscout (datos abiertos, CC BY 4.0). Se carga solo ese partido (~90 KB).
   Celular 1 columna, tablet 2, computadora panel de 3 columnas. Capa aparte: se carga después de portada-v3.js.
   Para quitarla alcanza con borrar su <script> y su <link> de index.html.
   ===================================================================== */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.V.portada) return;
  const V = A.V, S = A.S, esc = A.esc || (s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]));
  const LG = () => (S && S.cfg && S.cfg.lang) || 'es';
  const L = (es, en, de) => (LG() === 'en' ? en : LG() === 'de' && de != null ? de : es);
  const LOC = () => ({en: 'en-GB', de: 'de-DE'})[LG()] || 'es-AR';
  const pc = (x, d = 0) => (x == null || isNaN(x) ? '—' : (100 * x).toLocaleString(LOC(), {minimumFractionDigits: d, maximumFractionDigits: d}) + '%');
  const nf = x => Number(x).toLocaleString(LOC());
  const ID_FINAL = 2058017; /* final del Mundial 2018 */
  const C1 = '#4F8BFF', C2 = '#F2555A'; /* Francia, Croacia */
  const IC = {
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3v1a3 3 0 0 0-2 5 3 3 0 0 0 3 5h2V4zM15 4a3 3 0 0 1 3 3v1a3 3 0 0 1 2 5 3 3 0 0 1-3 5h-2V4z"/>',
    pitch: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="M12 4.5v15"/><circle cx="12" cy="12" r="3"/>',
    cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 12l9-5M12 12v10M12 12L3 7"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  const ic = (k, s = 18) => `<svg class="q-ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

  /* ---------- datos del partido de muestra (cache) ---------- */
  let M = null, cargando = false, fallo = false;
  function cargar() {
    if (M || cargando || fallo) return;
    cargando = true;
    fetch(`data/wy/wc2018/m_${ID_FINAL}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { M = analizar(d); cargando = false; repintar(); })
      .catch(() => { fallo = true; cargando = false; repintar(); });
  }
  function repintar() {
    const el = document.getElementById('q360-final');
    if (el) el.outerHTML = bloqueFinal();
  }
  const tag = (e, t) => Array.isArray(e[11]) && e[11].includes(t);
  const minuto = e => e[4] / 60 + (e[3] === 2 ? 45 : 0);

  function analizar(d) {
    const ev = d.ev || [], J = d.jug || [];
    const eq = d.eq || [];
    const R = {eq, J, n: [0, 1].map(() => ({pases: 0, pasesOk: 0, rem: 0, remArco: 0, corn: 0, faltas: 0})), heat: Array.from({length: 2}, () => Array(12 * 8).fill(0)), rem: [[], []], jug: {}, red: {}, pos: {}};
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i], t = e[1]; if (t !== 0 && t !== 1) continue;
      const k = R.n[t], tipo = e[5], sub = e[6];
      const pj = R.jug[e[2]] || (R.jug[e[2]] = {acc: 0, pas: 0, pasOk: 0, rem: 0, duel: 0, duelOk: 0, area: 0});
      pj.acc++;
      if (e[7] != null && e[8] != null) {
        const cx = Math.min(11, Math.floor(e[7] / 100 * 12)), cy = Math.min(7, Math.floor(e[8] / 100 * 8));
        R.heat[t][cy * 12 + cx]++;
        if (e[7] >= 84 && e[8] >= 19 && e[8] <= 81) pj.area++;
        const p = R.pos[e[2]] || (R.pos[e[2]] = [0, 0, 0]); p[0] += e[7]; p[1] += e[8]; p[2]++;
      }
      if (tipo === 8) {
        k.pases++; pj.pas++;
        if (tag(e, 1801)) {
          k.pasesOk++; pj.pasOk++;
          for (let j = i + 1; j < Math.min(ev.length, i + 4); j++) { const f = ev[j]; if (f[1] === t && f[2] !== e[2]) { const c = e[2] < f[2] ? e[2] + '-' + f[2] : f[2] + '-' + e[2]; R.red[c] = (R.red[c] || 0) + 1; break; } if (f[1] !== t) break; }
        }
      }
      const remate = tipo === 10 || (tipo === 3 && (sub === 33 || sub === 35));
      if (remate) { k.rem++; pj.rem++; if (tag(e, 1801) || tag(e, 101)) k.remArco++; R.rem[t].push([minuto(e), tag(e, 101)]); }
      if (tipo === 3 && sub === 30) k.corn++;
      if (tipo === 2) k.faltas++;
      if (tipo === 1) { pj.duel++; if (tag(e, 703)) pj.duelOk++; }
    }
    /* jugador destacado: el de Francia con más acciones con la pelota */
    const fr = J.map((j, i) => ({i, j})).filter(x => x.j[2] === 0 && R.jug[x.i]);
    fr.sort((a, b) => R.jug[b.i].acc - R.jug[a.i].acc);
    R.top = fr[0] ? fr[0].i : null;
    return R;
  }

  /* ---------- piezas gráficas (SVG, cancha 120×80) ---------- */
  const cancha = (cont, extra = '') => `<svg class="q-pitch" viewBox="-2 -2 124 84" role="img" ${extra}><rect x="0" y="0" width="120" height="80" rx="2" fill="#0B2A1F"/>${Array.from({length: 6}, (_, i) => `<rect x="${i * 20}" y="0" width="10" height="80" fill="#0E3325"/>`).join('')}<g fill="none" stroke="#8FD9B6" stroke-opacity=".55" stroke-width=".5"><rect x="0" y="0" width="120" height="80"/><path d="M60 0v80"/><circle cx="60" cy="40" r="9"/><rect x="0" y="18" width="18" height="44"/><rect x="102" y="18" width="18" height="44"/><rect x="0" y="30" width="6" height="20"/><rect x="114" y="30" width="6" height="20"/></g>${cont}</svg>`;

  function svgTactica(R) {
    const tit = R.J.map((j, i) => ({j, i})).filter(x => x.j[2] === 0 && x.j[4] === 1 && R.pos[x.i]);
    const P = {}; for (const x of tit) { const p = R.pos[x.i]; P[x.i] = [p[0] / p[2] * 1.2, p[1] / p[2] * 0.8]; }
    const ed = Object.entries(R.red).map(([k, n]) => [k.split('-').map(Number), n]).filter(([[a, b], n]) => P[a] && P[b] && n >= 3);
    const mx = Math.max(1, ...ed.map(x => x[1]));
    const lin = ed.map(([[a, b], n]) => `<line x1="${P[a][0].toFixed(1)}" y1="${P[a][1].toFixed(1)}" x2="${P[b][0].toFixed(1)}" y2="${P[b][1].toFixed(1)}" stroke="#2EE6A6" stroke-opacity="${(0.25 + 0.6 * n / mx).toFixed(2)}" stroke-width="${(0.4 + 1.8 * n / mx).toFixed(2)}"/>`).join('');
    const pts = tit.map(x => { const [cx, cy] = P[x.i], ape = x.j[1].split(' ').slice(-1)[0]; return `<g><title>${esc(x.j[1])}</title><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.2" fill="${C1}" stroke="#fff" stroke-width=".6"/><text x="${cx.toFixed(1)}" y="${(cy + 6.6).toFixed(1)}" font-size="3.4" text-anchor="middle" fill="#EEF3FF" font-family="Inter,sans-serif" font-weight="600">${esc(ape)}</text></g>`; }).join('');
    return cancha(lin + pts, `aria-label="${esc(L('Posición media y red de pases de Francia en la final del Mundial 2018', 'Average position and passing network of France in the 2018 World Cup final', 'Durchschnittsposition und Passnetz Frankreichs im WM-Finale 2018'))}"`);
  }
  function svgCalor(R, t) {
    const H = R.heat[t], mx = Math.max(1, ...H);
    const cel = H.map((v, k) => { if (!v || v / mx < .12) return ''; const x = (k % 12) * 10, y = Math.floor(k / 12) * 10, a = v / mx; const col = a > .66 ? '#F43F5E' : a > .4 ? '#F59E0B' : a > .2 ? '#FACC15' : '#22D3EE'; return `<rect x="${x}" y="${y}" width="10" height="10" fill="${col}" opacity="${(0.15 + 0.75 * a).toFixed(2)}"/>`; }).join('');
    return cancha(`<g style="filter:blur(3.5px)">${cel}</g>`, `aria-label="${esc(L('Mapa de calor de las acciones de Francia', 'Heat map of France actions', 'Heatmap der Aktionen Frankreichs'))}"`);
  }
  function svgRemates(R) {
    const W = 300, H = 120, px = m => 24 + (Math.min(m, 95) / 95) * (W - 32), tot = Math.max(1, R.rem[0].length, R.rem[1].length), py = n => H - 18 - n / tot * (H - 30);
    const linea = (arr, c) => { let s = `M${px(0)} ${py(0)}`, n = 0; const ok = []; for (const [m, g] of arr.slice().sort((a, b) => a[0] - b[0])) { s += ` H${px(m).toFixed(1)}`; n++; s += ` V${py(n).toFixed(1)}`; if (g) ok.push([px(m), py(n)]); } s += ` H${px(95)}`; return `<path d="${s}" fill="none" stroke="${c}" stroke-width="2"/>` + ok.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${c}" stroke="#fff" stroke-width="1"/>`).join(''); };
    const ejes = [0, 15, 30, 45, 60, 75, 90].map(m => `<text x="${px(m)}" y="${H - 4}" font-size="9" text-anchor="middle" fill="#8796B5">${m}'</text>`).join('') + [0, Math.round(tot / 2), tot].map(n => `<text x="18" y="${py(n) + 3}" font-size="9" text-anchor="end" fill="#8796B5">${n}</text><line x1="22" x2="${W - 6}" y1="${py(n)}" y2="${py(n)}" stroke="#22304D" stroke-width=".6"/>`).join('');
    return `<svg class="q-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L('Remates acumulados por minuto; los círculos son goles', 'Cumulative shots by minute; circles are goals', 'Kumulierte Schüsse pro Minute; Kreise sind Tore'))}">${ejes}${linea(R.rem[1], C2)}${linea(R.rem[0], C1)}</svg>`;
  }
  function svgRadar(vals) {
    const n = vals.length, c = 60, r = 44, pt = (i, k) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * r * k, c + Math.sin(a) * r * k]; };
    const red = [0.25, 0.5, 0.75, 1].map(k => `<polygon points="${vals.map((_, i) => pt(i, k).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#22304D" stroke-width=".8"/>`).join('');
    const ejes = vals.map((_, i) => { const [x, y] = pt(i, 1); return `<line x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#22304D" stroke-width=".8"/>`; }).join('');
    const pol = `<polygon points="${vals.map((v, i) => pt(i, Math.max(.06, v[1])).map(x => x.toFixed(1)).join(',')).join(' ')}" fill="#00E5FF33" stroke="#00E5FF" stroke-width="1.6"/>`;
    const et = vals.map((v, i) => { const [x, y] = pt(i, 1.24); return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" font-size="8.5" text-anchor="middle" fill="#B6C3DE" font-family="Inter,sans-serif">${esc(v[0])}</text>`; }).join('');
    return `<svg class="q-radar" viewBox="-14 -6 148 132" role="img" aria-label="${esc(L('Perfil del jugador comparado con el resto de los jugadores del partido', 'Player profile compared with the other players in the match', 'Spielerprofil im Vergleich zu den anderen Spielern des Spiels'))}">${red}${ejes}${pol}${et}</svg>`;
  }

  /* ---------- tarjetas ---------- */
  const tarjeta = (cls, kick, color, titulo, cuerpo, pie) => `<article class="q-card ${cls}" style="--c:${color}"><header class="q-ch"><span class="q-kick">${kick}</span><h3>${titulo}</h3></header>${cuerpo}${pie ? `<footer class="q-pie">${pie}</footer>` : ''}</article>`;

  function proximo() {
    const ahora = new Date().toISOString();
    const P = (S.P || []).filter(p => p.m && p.f >= ahora && !(p.st === 'FINISHED')).sort((a, b) => a.f.localeCompare(b.f));
    const p = P[0];
    const kick = 'AD Analytics';
    if (!p) return tarjeta('q-prox', kick, '#00E5FF', L('Próximo partido', 'Next match', 'Nächstes Spiel'), `<p class="q-vacio">${L('No hay partidos próximos con modelo en los datos cargados.', 'No upcoming matches with a model in the loaded data.', 'Keine kommenden Spiele mit Modell in den geladenen Daten.')}</p>`);
    const E = id => (S.E && S.E[id]) || {}, nom = id => esc(E(id).s || E(id).n || '?'), cr = id => E(id).e ? `<img class="q-cr" src="${esc(E(id).e)}" alt="" loading="lazy">` : '';
    const C = (S.C || []).find(c => c.c === p.c) || {};
    const f = new Date(p.f), cuando = f.toLocaleDateString(LOC(), {weekday: 'short', day: 'numeric', month: 'short'}) + ' · ' + f.toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
    const m = p.m, pr = k => (A.prob ? A.prob(p, k) : null);
    const mx = Math.max(m.p1, m.px, m.p2);
    const caja = (lab, v) => `<div class="q-p${v === mx ? ' on' : ''}"><b>${pc(v, 1)}</b><span>${lab}</span></div>`;
    const fila = (t, v) => `<li><span>${t}</span><i style="--w:${Math.round(100 * (v || 0))}%"></i><b>${pc(v)}</b></li>`;
    const cuerpo = `<div class="q-duelo"><div>${cr(p.l)}<b>${nom(p.l)}</b></div><div class="q-mid"><small>${esc(C.n || '')}</small><span>${cuando}</span></div><div>${cr(p.v)}<b>${nom(p.v)}</b></div></div>
      <div class="q-1x2">${caja(L('Gana ', 'Win ', 'Sieg ') + nom(p.l), m.p1)}${caja(L('Empate', 'Draw', 'Remis'), m.px)}${caja(L('Gana ', 'Win ', 'Sieg ') + nom(p.v), m.p2)}</div>
      <ul class="q-barras">${fila(L('Más de 2,5 goles', 'Over 2.5 goals', 'Über 2,5 Tore'), pr('O25'))}${fila(L('Ambos marcan', 'Both teams score', 'Beide treffen'), pr('BTS'))}${fila(L('Local o empate', 'Home or draw', 'Heim oder Remis'), pr('1X'))}</ul>`;
    return tarjeta('q-prox', kick, '#00E5FF', L('Próximo partido', 'Next match', 'Nächstes Spiel'), cuerpo,
      `<span>${L('Probabilidad del modelo AnalyticData, no es una cuota.', 'AnalyticData model probability, not odds.', 'Wahrscheinlichkeit des AnalyticData-Modells, keine Quote.')}</span><a href="#partido-${p.id}">${L('Ver análisis', 'See analysis', 'Analyse ansehen')} ${ic('arrow', 14)}</a>`);
  }

  function bloqueFinal() {
    const fuente = L('Final del Mundial 2018 · Francia 4-2 Croacia · eventos reales Wyscout (CC BY 4.0)', '2018 World Cup final · France 4-2 Croatia · real Wyscout events (CC BY 4.0)', 'WM-Finale 2018 · Frankreich 4:2 Kroatien · echte Wyscout-Ereignisse (CC BY 4.0)');
    if (!M) {
      const msg = fallo ? L('No se pudieron cargar los eventos del partido de muestra.', 'The sample match events could not be loaded.', 'Die Ereignisse des Beispielspiels konnten nicht geladen werden.') : L('Cargando eventos reales…', 'Loading real events…', 'Echte Ereignisse werden geladen…');
      return `<div id="q360-final" class="q-final q-cargando"><p class="q-vacio">${msg}</p></div>`;
    }
    const R = M, n0 = R.n[0], n1 = R.n[1], eq = R.eq;
    const nomEq = t => esc((eq[t] && eq[t].n) || '');
    /* táctica */
    const tac = tarjeta('q-tac', 'AD Tactical', '#2EE6A6', L('Análisis táctico', 'Tactical analysis', 'Taktische Analyse'), `${svgTactica(R)}<p class="q-nota">${L('Posición media de los titulares de Francia y red de pases (líneas más gruesas = más pases entre los dos).', 'Average position of France starters and passing network (thicker lines = more passes between the two).', 'Durchschnittsposition der Startelf Frankreichs und Passnetz (dickere Linien = mehr Pässe zwischen beiden).')}</p>`,
      `<span>${fuente}</span><a href="#tactical-visual">${L('Abrir la pizarra', 'Open the board', 'Taktiktafel öffnen')} ${ic('arrow', 14)}</a>`);
    /* jugador */
    let jug = '';
    if (R.top != null) {
      const j = R.J[R.top], s = R.jug[R.top];
      const todos = Object.entries(R.jug).filter(([, v]) => v.acc >= 15).map(([, v]) => v);
      const mx = k => Math.max(1, ...todos.map(v => typeof k === 'function' ? k(v) : v[k]));
      const prec = v => (v.pas ? v.pasOk / v.pas : 0), duelo = v => (v.duel ? v.duelOk / v.duel : 0);
      const vals = [[L('Pases', 'Passes', 'Pässe'), s.pasOk / mx('pasOk')], [L('Precisión', 'Accuracy', 'Genauigkeit'), prec(s)], [L('Remates', 'Shots', 'Schüsse'), s.rem / mx('rem')], [L('Duelos', 'Duels', 'Zweikämpfe'), duelo(s)], [L('Área rival', 'Final box', 'Strafraum'), s.area / mx('area')]];
      const ini = j[1].split(/[ .]+/).filter(Boolean).map(x => x[0]).slice(0, 2).join('');
      const pos = ({GK: L('Arquero', 'Goalkeeper', 'Torwart'), DF: L('Defensor', 'Defender', 'Verteidiger'), MD: L('Mediocampista', 'Midfielder', 'Mittelfeldspieler'), FW: L('Delantero', 'Forward', 'Stürmer')})[j[3]] || '';
      const dat = (t, v) => `<li><span>${t}</span><b>${v}</b></li>`;
      jug = tarjeta('q-jug', L('Rendimiento del jugador', 'Player performance', 'Spielerleistung'), '#A98BFF', esc(j[1]),
        `<div class="q-jcab"><span class="q-av" aria-hidden="true">${esc(ini)}</span><div><b>${pos} · ${nomEq(0)}</b><small>${L('El jugador de Francia con más acciones en la final', 'The France player with the most actions in the final', 'Der Spieler Frankreichs mit den meisten Aktionen im Finale')}</small></div></div>
         <div class="q-jbody">${svgRadar(vals)}<ul class="q-datos">${dat(L('Acciones', 'Actions', 'Aktionen'), nf(s.acc))}${dat(L('Pases precisos', 'Accurate passes', 'Genaue Pässe'), `${nf(s.pasOk)}/${nf(s.pas)}`)}${dat(L('Precisión de pase', 'Pass accuracy', 'Passquote'), pc(prec(s)))}${dat(L('Remates', 'Shots', 'Schüsse'), nf(s.rem))}${dat(L('Duelos ganados', 'Duels won', 'Gewonnene Zweikämpfe'), `${nf(s.duelOk)}/${nf(s.duel)}`)}${dat(L('Toques en el área rival', 'Touches in the final box', 'Ballkontakte im Strafraum'), nf(s.area))}</ul></div>`,
        `<span>${L('Radar: comparado con los jugadores del partido con 15 acciones o más.', 'Radar: compared with players in the match with 15+ actions.', 'Radar: verglichen mit Spielern des Spiels mit mindestens 15 Aktionen.')}</span>`);
    }
    /* mapa de calor */
    const calor = tarjeta('q-cal', 'AD Tactical', '#2EE6A6', L('Mapa de calor del equipo', 'Team heat map', 'Team-Heatmap'), `${svgCalor(R, 0)}<p class="q-nota">${L(`Dónde tuvo la pelota ${nomEq(0)} (ataca hacia la derecha).`, `Where ${nomEq(0)} had the ball (attacking to the right).`, `Wo ${nomEq(0)} den Ball hatte (Angriff nach rechts).`)}</p>`);
    /* remates */
    const rem = tarjeta('q-rem', 'AD Analytics', '#00E5FF', L('Remates por minuto', 'Shots by minute', 'Schüsse pro Minute'), `<div class="q-ley"><span style="--c:${C1}">${nomEq(0)} · ${nf(n0.rem)}</span><span style="--c:${C2}">${nomEq(1)} · ${nf(n1.rem)}</span></div>${svgRemates(R)}<p class="q-nota">${L('Remates acumulados; cada círculo es un gol. No es xG: la fuente abierta no lo trae.', 'Cumulative shots; each circle is a goal. Not xG: the open source does not include it.', 'Kumulierte Schüsse; jeder Kreis ist ein Tor. Kein xG: die offene Quelle enthält es nicht.')}</p>`);
    /* contexto */
    const pos = n0.pases + n1.pases ? n0.pases / (n0.pases + n1.pases) : null;
    const fila = (t, a, b, wa) => `<li><b>${a}</b><span>${t}</span><b>${b}</b><i style="--w:${Math.round(100 * (wa == null ? .5 : wa))}%"></i></li>`;
    const ctx = tarjeta('q-ctx', 'AD Analytics', '#00E5FF', L('Contexto del partido', 'Match context', 'Spielkontext'),
      `<div class="q-marc"><span style="--c:${C1}">${nomEq(0)}</span><b>${eq[0] ? eq[0].gol : ''} - ${eq[1] ? eq[1].gol : ''}</b><span style="--c:${C2}">${nomEq(1)}</span></div>
       <ul class="q-ctx-l">${fila(L('Posesión (por pases)', 'Possession (by passes)', 'Ballbesitz (nach Pässen)'), pc(pos), pc(pos == null ? null : 1 - pos), pos)}${fila(L('Remates (al arco)', 'Shots (on target)', 'Schüsse (aufs Tor)'), `${n0.rem} (${n0.remArco})`, `${n1.rem} (${n1.remArco})`, n0.rem / Math.max(1, n0.rem + n1.rem))}${fila(L('Pases precisos', 'Accurate passes', 'Genaue Pässe'), pc(n0.pasesOk / Math.max(1, n0.pases)), pc(n1.pasesOk / Math.max(1, n1.pases)), null)}${fila(L('Córners', 'Corners', 'Ecken'), n0.corn, n1.corn, n0.corn / Math.max(1, n0.corn + n1.corn))}${fila(L('Faltas', 'Fouls', 'Fouls'), n0.faltas, n1.faltas, n0.faltas / Math.max(1, n0.faltas + n1.faltas))}</ul>`,
      `<span>${fuente}</span>`);
    return `<div id="q360-final" class="q-final">${tac}${jug}${calor}${rem}${ctx}</div>`;
  }

  function panel() {
    cargar();
    const caps = [['db', L('Datos reales', 'Real data', 'Echte Daten')], ['clock', L('Base histórica', 'Historical base', 'Historische Basis')], ['brain', L('Modelo y probabilidades', 'Model and probabilities', 'Modell und Wahrscheinlichkeiten')], ['pitch', L('Análisis táctico', 'Tactical analysis', 'Taktische Analyse')], ['cube', L('Visualización 2D y 3D', '2D and 3D visualisation', '2D- und 3D-Visualisierung')], ['play', L('Producción de video', 'Video production', 'Videoproduktion')]];
    return `<section class="q360" aria-labelledby="q360-h">
      <div class="q-head"><div><span class="q-eco">${L('Ecosistema integrado', 'Integrated ecosystem', 'Integriertes Ökosystem')}</span><h2 id="q360-h">${L('Inteligencia futbolística 360°', '360° football intelligence', '360°-Fußballintelligenz')}</h2><p>${L('Probabilidades, táctica, rendimiento y video sobre los mismos datos reales. Esta es una vista de muestra con datos verdaderos, no ilustrativos.', 'Probabilities, tactics, performance and video on the same real data. This is a sample view with true data, not illustrative figures.', 'Wahrscheinlichkeiten, Taktik, Leistung und Video auf denselben echten Daten. Eine Beispielansicht mit echten, nicht illustrativen Zahlen.')}</p></div>
      <ul class="q-caps">${caps.map(([k, t]) => `<li>${ic(k, 20)}<span>${t}</span></li>`).join('')}</ul></div>
      <div class="q-grid">${proximo()}${bloqueFinal()}</div>${databank()}</section>`;
  }

  /* franja AD DataBank: de dónde salen los datos, con su licencia y la fecha de actualización real */
  function databank() {
    let cb = null; try { cb = A.cifrasBase ? A.cifrasBase() : null; } catch (e) { }
    const fu = [];
    if (cb && cb.clubes) fu.push(esc(cb.clubes.fuente));
    if (cb && cb.selecciones) fu.push(esc(cb.selecciones.fuente));
    fu.push('Wyscout (CC BY 4.0)');
    let al = '';
    try { if (cb && cb.clubes && cb.clubes.datosAl) al = new Date(cb.clubes.datosAl).toLocaleString(LOC(), {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}); } catch (e) { }
    return `<aside class="q-db" aria-label="AD DataBank">${ic('db', 20)}<div><b>AD DataBank</b><span>${L('Banco de datos propio que alimenta las tres divisiones. Fuentes', 'Own data bank feeding the three divisions. Sources', 'Eigene Datenbank für alle drei Bereiche. Quellen')}: ${fu.join(' · ')}${al ? `. ${L('Datos al', 'Data as of', 'Stand')} ${esc(al)}` : ''}.</span></div><a href="#fuentes">${L('Fuentes y licencias', 'Sources and licences', 'Quellen und Lizenzen')} ${ic('arrow', 14)}</a></aside>`;
  }

  /* árbol de la empresa (pedido de FAVIO, 5-dic): al entrar se ve AnalyticData arriba y sus tres ramas, con para qué sirve cada una */
  function arbol() {
    const R = [
      ['#inicio', '#00E5FF', 'brain', 'AD Analytics', L('Estadísticas y probabilidades', 'Statistics and probabilities', 'Statistiken und Wahrscheinlichkeiten'), L('Para saber qué puede pasar en un partido: tablas, forma, modelo y su porcentaje de acierto.', 'To know what may happen in a match: tables, form, the model and its hit rate.', 'Um zu wissen, was im Spiel passieren kann: Tabellen, Form, Modell und Trefferquote.')],
      ['#tactical', '#2EE6A6', 'pitch', 'AD Tactical', L('Inteligencia táctica', 'Tactical intelligence', 'Taktische Intelligenz'), L('Para verlo en la cancha: pizarra, posiciones, red de pases y vista 2D y 3D.', 'To see it on the pitch: board, positions, passing network, 2D and 3D view.', 'Um es auf dem Platz zu sehen: Taktiktafel, Positionen, Passnetz, 2D- und 3D-Ansicht.')],
      ['#creator', '#A98BFF', 'play', 'AD Creator Studio', L('Producción de video', 'Video production', 'Videoproduktion'), L('Para contarlo en video: guion, gráficos y edición con los mismos datos.', 'To tell it on video: script, graphics and editing with the same data.', 'Um es im Video zu erzählen: Skript, Grafiken und Schnitt mit denselben Daten.')]
    ];
    return `<section class="q-arbol" aria-labelledby="q-arbol-h">
      <div class="q-raiz"><div class="q-4d" aria-hidden="true"></div><span class="q-sim">4D · ${L('Simulación ilustrativa', 'Illustrative simulation', 'Illustrative Simulation')}</span><div class="q-rtit"><span class="q-eco">${L('La empresa', 'The company', 'Das Unternehmen')}</span><h2 id="q-arbol-h">AnalyticData</h2><p>${L('Un solo banco de datos reales y una sola cuenta para tres ramas.', 'One bank of real data and one account for three branches.', 'Eine echte Datenbank und ein Konto für drei Bereiche.')}</p></div></div>
      <ul class="q-ramas">${R.map(([h, c, k, n, t, d]) => `<li style="--c:${c}"><a href="${h}"><span class="q-rico">${VIZ[k]}</span><span class="q-rtx"><b>${n}</b><em>${t}</em><small>${d}</small></span><span class="q-ir">${L('Entrar', 'Enter', 'Öffnen')} ${ic('arrow', 14)}</span></a></li>`).join('')}</ul>
    </section>`;
  }

  /* mini escenas animadas de cada rama (SVG + CSS, sin 3D: livianas en celular) */
  const VIZ = {
    brain: `<svg class="q-viz" viewBox="0 0 64 64" aria-hidden="true"><path class="q-vz-g" d="M8 54h48M8 40h48M8 26h48"/><rect class="q-vz-b b1" x="12" y="20" width="8" height="34" rx="2"/><rect class="q-vz-b b2" x="28" y="20" width="8" height="34" rx="2"/><rect class="q-vz-b b3" x="44" y="20" width="8" height="34" rx="2"/><path class="q-vz-l" d="M10 44 L24 34 L34 38 L54 16"/><circle class="q-vz-d" cx="54" cy="16" r="3"/></svg>`,
    pitch: `<svg class="q-viz" viewBox="0 0 64 64" aria-hidden="true"><rect class="q-vz-g" x="6" y="12" width="52" height="40" rx="3"/><path class="q-vz-g" d="M32 12v40"/><circle class="q-vz-g" cx="32" cy="32" r="7"/><path class="q-vz-l p" d="M16 24 L30 40 L46 26"/><circle class="q-vz-j a1" cx="16" cy="24" r="3"/><circle class="q-vz-j a2" cx="30" cy="40" r="3"/><circle class="q-vz-j a3" cx="46" cy="26" r="3"/><circle class="q-vz-r r1" cx="38" cy="34" r="2.6"/><circle class="q-vz-r r2" cx="24" cy="30" r="2.6"/></svg>`,
    play: `<svg class="q-viz" viewBox="0 0 64 64" aria-hidden="true"><rect class="q-vz-g" x="8" y="8" width="48" height="30" rx="3"/><path class="q-vz-t" d="M28 16v14l11-7z"/><rect class="q-vz-c c1" x="8" y="44" width="16" height="6" rx="2"/><rect class="q-vz-c c2" x="26" y="44" width="12" height="6" rx="2"/><rect class="q-vz-c c3" x="40" y="44" width="16" height="6" rx="2"/><path class="q-vz-w" d="M8 57h4M14 55v4M18 54v6M22 56v2M26 55v4M30 53v8M34 56v2M38 55v4M42 54v6M46 56v2M50 55v4M54 57h2"/><path class="q-vz-h" d="M8 41v22"/></svg>`
  };

  /* escena 4D del encabezado: jugada simulada en bucle con el motor compartido ADX.visual (rotulada "Simulación ilustrativa") */
  function escenaPortada() {
    /* L ataca hacia x = 105. Cada pista: [t, x, y]. Pelota: [t, x, y, z, poseedor] */
    const L = [['l1', 'def', [[0, 38, 52], [3, 44, 50], [12, 50, 48]]], ['l2', 'med', [[0, 46, 26], [2, 55, 20], [4, 60, 22], [12, 66, 26]]], ['l3', 'med', [[0, 58, 38], [2, 64, 40], [4, 70, 40], [6, 76, 38], [12, 80, 36]]],
      ['l4', 'del', [[0, 70, 58], [4, 76, 58], [6.5, 82, 58], [8, 86, 56], [12, 88, 52]]], ['l5', 'del', [[0, 74, 30], [4, 82, 30], [6.5, 89, 31], [8.5, 95, 32], [12, 97, 33]]], ['l6', 'del', [[0, 72, 14], [5, 84, 16], [8, 92, 20], [12, 94, 22]]]];
    const V = [['v1', 'def', [[0, 86, 40], [4, 88, 42], [6.5, 90, 48], [8.5, 94, 36], [12, 96, 35]]], ['v2', 'def', [[0, 86, 28], [4, 88, 30], [8.5, 92, 30], [12, 94, 30]]], ['v3', 'def', [[0, 84, 52], [6.5, 84, 56], [12, 88, 54]]],
      ['v4', 'med', [[0, 72, 36], [3, 66, 38], [5, 72, 40], [12, 80, 40]]], ['v5', 'med', [[0, 66, 22], [2, 58, 22], [4, 62, 24], [12, 70, 28]]], ['vg', 'arq', [[0, 102, 34], [8.5, 102, 33], [9.2, 103, 35.5], [12, 102, 34]]]];
    const jug = [...L.map(([id, linea, pista]) => ({id, eq: 'L', linea, pista})), ...V.map(([id, linea, pista]) => ({id, eq: 'V', linea, arquero: linea === 'arq', pista}))];
    const balon = [[0, 38.6, 51.5, 0, 'l1'], [2, 55, 20.6, 0, 'l2'], [2.4, 55.5, 20.8, 0, 'l2'], [4, 69.4, 40, 0, 'l3'], [4.4, 70, 40, 0, 'l3'], [6.5, 81.4, 57.6, 0, 'l4'], [7, 82, 57, 0, 'l4'],
      [8.5, 94.6, 32, 1.2, 'l5'], [9.3, 105.4, 35.2, 1.4, ''], [12, 105.6, 35.2, 0, '']];
    return {duracion: 12, tipoDato: 'simulacion', fuente: 'AnalyticData', metodo: 'Jugada ilustrativa para la portada; no es un partido real.',
      equipos: {L: {nombre: 'AD', sigla: 'AD', color: '#06B6D4', color2: '#0B1222', short: '#0B1222', medias: '#06B6D4'}, V: {nombre: 'Rival', sigla: 'RIV', color: '#E2E8F0', color2: '#94A3B8', short: '#334155', medias: '#E2E8F0'}},
      jugadores: jug, balon};
  }
  function cargarMotor() {
    if (A.visual && A.visual.crear) return Promise.resolve(A.visual);
    return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'visual-engine.js?v=20261205b'; s.async = true;
      s.onload = () => A.visual && A.visual.crear ? ok(A.visual) : mal(new Error('ADX.visual')); s.onerror = () => { s.remove(); mal(new Error('visual-engine')); }; document.head.appendChild(s); });
  }
  let motor4d = null, host4d = null, obs4d = null;
  function webgl() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }
  function montar4D() {
    const host = document.querySelector('.q-4d');
    if (!host || host === host4d) return;
    if (motor4d) { try { motor4d.destruir(); } catch (e) { } motor4d = null; }
    if (obs4d) { obs4d.disconnect(); obs4d = null; }
    host4d = host;
    const quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, ahorro = navigator.connection && navigator.connection.saveData;
    if (quieto || ahorro || !webgl() || !('IntersectionObserver' in window)) return; /* queda el fondo estático */
    const arrancar = () => {
      if (!host.isConnected) return;
      cargarMotor().then(V => V.crear(host, {camara: 'tv', marca: 'AnalyticData', etiqueta: 'Jugada 4D ilustrativa', escena: escenaPortada()})).then(m => {
        if (!host.isConnected) { m.destruir(); return; }
        motor4d = m; m.capa('etiquetas', false); m.capa('espacios', false); m.capa('presion', false);
        m.on('play', on => { if (!on && host.isConnected) setTimeout(() => { if (motor4d === m) { m.tiempo(0); m.reproducir(true); } }, 1200); });
        m.reproducir(true); host.classList.add('on');
        const cv = host.querySelector('canvas'); if (cv) { cv.tabIndex = -1; cv.style.pointerEvents = 'none'; }
        obs4d = new IntersectionObserver(E => E.forEach(e => m.pausa && m.pausa(!e.isIntersecting)), {rootMargin: '80px'}); obs4d.observe(host);
      }).catch(e => { host.classList.add('sin3d'); if (window.console) console.warn('portada 4D:', e && e.message); });
    };
    /* el 3D se descarga después de mostrar la página, para que la portada cargue rápido */
    if ('requestIdleCallback' in window) requestIdleCallback(arrancar, {timeout: 2500}); else setTimeout(arrancar, 900);
  }
  new MutationObserver(() => { if (host4d && !host4d.isConnected && motor4d) { try { motor4d.destruir(); } catch (e) { } motor4d = null; if (obs4d) obs4d.disconnect(); host4d = null; } const h = document.querySelector('.q-4d'); if (h && h !== host4d) montar4D(); })
    .observe(document.body, {childList: true, subtree: true});

  function insertar(html) {
    try {
      const h = html.indexOf('<section class="lp-hero p3-hero"');
      if (h >= 0) { const hj = html.indexOf('</section>', h); if (hj >= 0) { const hk = hj + 10; html = html.slice(0, hk) + arbol() + html.slice(hk); } }
      const i = html.indexOf('<section class="p3-cif"');
      if (i < 0) return html;
      const j = html.indexOf('</section>', i);
      if (j < 0) return html;
      const k = j + '</section>'.length;
      return html.slice(0, k) + panel() + html.slice(k);
    } catch (e) { return html; }
  }
  const orig = V.portada;
  V.portada = function () { const h = orig.apply(this, arguments); return insertar(h); };
  try { const r = (location.hash.slice(1) || 'portada').split('-')[0]; if (r === 'portada' && A.render) A.render(); } catch (e) { }
  window.ADX.portada360 = {analizar, panel};
})();
