/* AnalyticData · Ficha integral del partido en 14 pestañas (orden maestra de implementación, punto 13, FAVIO 8-dic-2026).
   Resumen · Probabilidades · Goles · Córners · Tarjetas · Remates · Jugadores · Alineaciones · Lesiones · Historial ·
   Enfrentamientos · Contexto · En vivo · Validación histórica.
   - No borra nada: las pestañas viejas (Comparativa, Clasificación, Mercado, Análisis histórico) siguen adentro de las nuevas,
     y los enlaces viejos (#partido-ID/comparativa, /mercado…) abren la pestaña nueva que las contiene.
   - Datos reales de API-Football (plan Pro) cuando ligas-hoy.js los trae en data/fichas_af.json: estadísticas, alineaciones,
     bajas, jugadores, eventos y cuotas de la casa. Si falta un bloque, la pestaña lo dice ("pendiente") y nombra el endpoint.
   - Córners y tarjetas: modelo propio AD Combinar (binomial negativa con el promedio de la liga, medido en 1.940 partidos
     de Wyscout). Se aclara que no distingue equipos. Nunca se presenta como dato del proveedor.
   - Frecuencia histórica, % AD, % implícito de la casa y validación se muestran por separado: no se mezclan. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S || !A.TAB || !A.CP) return;
  const en = () => (window.ADI18N && window.ADI18N.lang ? window.ADI18N.lang() === 'en' : false);
  const {S, esc} = A, {nf, nom, Lg} = A.CP, T0 = A.TAB, O = Object.assign({}, A.TAB);   /* O = pestañas originales, antes de reemplazarlas */
  const loc = () => (window.ADI18N && window.ADI18N.locale()) || 'es-AR';
  const hora = (iso) => new Date(iso).toLocaleTimeString(loc(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const fechaC = (iso) => new Date(iso).toLocaleDateString(loc(), {day: 'numeric', month: 'short'});
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? '—' : nf(100 * x, d) + '%');
  const pcL = (x) => (x == null ? '—' : x > 0.999 ? '>99,9%' : x < 0.001 ? '<0,1%' : pc(x));   /* nunca mostrar 100 % ni 0 % por redondeo */
  const ct = (x) => (x > 0 ? nf(1 / x, 2) : '—');
  const ok = (f) => { try { return f(); } catch (e) { return ''; } };
  A.fichaPestanas = true;   /* aviso a ligas-hoy.js: la ficha completa ya se reparte en pestañas */

  /* ---------- datos de API-Football (si están) ---------- */
  function af(p) { try { const ia = A.idApiDeBase && A.idApiDeBase(p.id); return ia && A.fichaAF ? A.fichaAF(ia) : null; } catch (e) { return null; } }
  const num = (v) => (v == null ? null : typeof v === 'string' ? parseFloat(v) : v);
  const STAT = {'Shots on Goal': Lg('Remates al arco', 'Shots on target'), 'Shots off Goal': Lg('Remates desviados', 'Shots off target'), 'Total Shots': Lg('Remates totales', 'Total shots'), 'Blocked Shots': Lg('Remates bloqueados', 'Blocked shots'),
    'Shots insidebox': Lg('Remates dentro del área', 'Shots inside box'), 'Shots outsidebox': Lg('Remates fuera del área', 'Shots outside box'), Fouls: Lg('Faltas', 'Fouls'), 'Corner Kicks': Lg('Córners', 'Corners'),
    Offsides: Lg('Fueras de juego', 'Offsides'), 'Ball Possession': Lg('Posesión', 'Possession'), 'Yellow Cards': Lg('Amarillas', 'Yellow cards'), 'Red Cards': Lg('Rojas', 'Red cards'), 'Goalkeeper Saves': Lg('Atajadas', 'Saves'),
    'Total passes': Lg('Pases totales', 'Total passes'), 'Passes accurate': Lg('Pases completados', 'Accurate passes'), 'Passes %': Lg('Precisión de pases', 'Pass accuracy'), expected_goals: Lg('Goles esperados (xG, del proveedor)', 'Expected goals (provider xG)'), goals_prevented: Lg('Goles evitados', 'Goals prevented')};
  function barrasStats(f, tipos) {
    if (!f || !Array.isArray(f.stats)) return '';
    const F = tipos.map((t) => f.stats.find((s) => s[0] === t)).filter((s) => s && (s[1] != null || s[2] != null));
    if (!F.length) return '';
    return `<div class="fp-st">${F.map(([t, a, b]) => { const x = num(a) || 0, y = num(b) || 0, tot = x + y || 1;
      return `<div class="fp-sr"><b>${esc(a ?? 0)}</b><span>${esc(STAT[t] || t)}<i class="fp-bar" aria-hidden="true"><i style="width:${(100 * x / tot).toFixed(1)}%"></i></i></span><b>${esc(b ?? 0)}</b></div>`; }).join('')}</div>`;
  }
  const cabEq = (p) => `<div class="fp-cabeq"><span>${escudo(p.l)}${nom(p.l)}</span><span>${nom(p.v)}${escudo(p.v)}</span></div>`;
  function escudo(id) { const e = S.E[id]; return e && e.e ? `<img class="crest sm" src="${esc(e.e)}" alt="" width="20" height="20" loading="lazy">` : ''; }
  const pend = (que, endpoint, cuando) => `<div class="fp-pend" role="note"><b>${Lg('Pendiente', 'Pending')}</b><p>${que}</p>${endpoint ? `<p class="nota">${Lg('Fuente prevista', 'Planned source')}: API-Football <code>${esc(endpoint)}</code>${cuando ? ' · ' + cuando : ''}.</p>` : ''}</div>`;
  const fuenteAF = (f) => `<p class="nota fp-fu">${Lg('Datos del proveedor API-Football (plan Pro)', 'Provider data: API-Football (Pro plan)')}${f && f.act ? ` · ${Lg('actualizado', 'updated')} ${fechaC(f.act)} ${hora(f.act)}` : ''}. ${Lg('Puede haber demoras respecto del partido real.', 'There may be delays versus the real match.')}</p>`;
  const sec = (t, h, extra = '') => `<section class="pan fp-sec"><h2>${t}${extra}</h2>${h}</section>`;
  const estadoAF = (f) => (f ? (['FT', 'AET', 'PEN'].includes(f.st) ? 'fin' : ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE'].includes(f.st) ? 'vivo' : 'pre') : null);
  const terminado = (p) => p.st === 'FINISHED' || p.gl != null && p.st !== 'IN_PLAY' && p.st !== 'PAUSED';

  /* ---------- modelo propio para córners y tarjetas (AD Combinar) ---------- */
  function preM(p) { const m = p && p.m; if (!m) return null; const gE = A.golesEsperados ? A.golesEsperados(p) : null; const eh = gE ? gE.eh : m.eh ?? m.lh, ea = gE ? gE.ea : m.ea ?? m.la; const e = m.e || (m.p1 != null ? [m.p1, m.px, m.p2] : null); return eh == null || ea == null ? null : {eh, ea, e}; }   /* e: 1X2 publicado, para r = q·t/m (Lab 014) */
  function lineas(p, campo, max) {
    const CM = A.combinarModelo, pr = preM(p); if (!CM || !pr) return null;
    const liga = String(p.c), out = [];
    for (let n = 0; n <= max; n++) { const r = CM.calcular(pr, liga, {[campo]: ['min', n + 1]}); out.push({l: n + 0.5, mas: r[campo]}); }
    const dist = []; for (let k = 0; k <= max + 1; k++) { const r = CM.calcular(pr, liga, {[campo]: ['eq', k]}); dist.push(r[campo]); }
    const medida = liga in (campo === 'corners' ? CM.P.co : CM.P.am);
    const media = campo === 'corners' ? (CM.P.co[liga] ?? CM.P.coG) : (CM.P.am[liga] ?? CM.P.amG);
    return {L: out, dist, medida, media, pid: p.id};
  }
  function histograma(dist, color, eje) {
    const W = 320, H = 120, n = dist.length, bw = (W - 20) / n, mx = Math.max(...dist, 0.0001);
    const bars = dist.map((v, k) => `<rect x="${10 + k * bw + 1}" y="${H - 22 - (H - 34) * v / mx}" width="${Math.max(1, bw - 2)}" height="${(H - 34) * v / mx}" rx="2" fill="${color}"><title>${k} ${eje}: ${pc(v)}</title></rect>`).join('');
    const tk = dist.map((v, k) => (k % (n > 14 ? 4 : 2) === 0 ? `<text x="${10 + k * bw + bw / 2}" y="${H - 8}" text-anchor="middle" class="fp-ax">${k}</text>` : '')).join('');
    return `<figure class="fp-fig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${Lg('Distribución estimada', 'Estimated distribution')} (${eje})">${bars}${tk}</svg><figcaption class="nota">${Lg('Distribución estimada por el modelo AD (cada barra = probabilidad de terminar con esa cantidad exacta).', 'Distribution estimated by the AD model (each bar = probability of that exact count).')}</figcaption></figure>`;
  }
  function tablaLineas(R, casa, campoCasa, desde, hasta, foco) {
    const t1 = tablaL(R, casa, campoCasa, foco[0], foco[1]);
    return t1 + `<details class="fp-mas"><summary>${Lg(`Ver todas las líneas (${nf(desde, 1)} a ${nf(hasta, 1)})`, `See all lines (${desde} to ${hasta})`)}</summary>${tablaL(R, casa, campoCasa, desde, hasta)}</details>`
      + `<p class="nota">${Lg('Debajo de cada % AD va su cuota teórica (1 ÷ probabilidad, sin margen). En la casa, debajo de la cuota va su % implícito bruto (1 ÷ cuota, con el margen incluido). No son lo mismo: la casa suma su margen.', 'Under each AD % is its fair odds (1 ÷ probability). Under each book price is its raw implied % (1 ÷ odds, margin included).')}</p>`;
  }
  /* FAVIO 9-dic: cada % de las tablas se toca para sumarlo (o sacarlo) de la boleta */
  const CODC = {g: 'g|T:', gl: 'g|L:', gv: 'g|V:', h1: 'g|H1:', h2: 'g|H2:', co: 'co|', am: 'am|'};
  function elegido(pid, campo, cod) { try { const x = (A.jugada.leer() || []).find((z) => String(z.id) === String(pid)); if (!x) return false; if (campo === 'k') return x.k === Number(cod); return String(x[campo] || '').split('&').includes(cod); } catch (e) { return false; } }
  function pick(pid, full, v, extra) { if (!pid || v == null || !isFinite(v)) return `<b>${pcL(v)}</b><small>${ct(v)}</small>`; const i = full.indexOf('|'), campo = full.slice(0, i), cod = full.slice(i + 1), on = elegido(pid, campo, cod);
    return `<button type="button" class="fp-pick${on ? ' on' : ''}" data-mkadd="${pid}|${campo}|${esc(cod)}" aria-pressed="${on}" title="${on ? Lg('Quitar de mi boleta', 'Remove from my slip') : Lg('Sumar a mi boleta', 'Add to my slip')}"><b>${pcL(v)}</b><small>${ct(v)}</small><i aria-hidden="true">${on ? '✓' : '+'}</i></button>`; }
  function tablaL(R, casa, campoCasa, desde, hasta) {
    const filas = R.L.filter((x) => x.l >= desde && x.l <= hasta).map((x) => {
      const co = casa && casa['' + campoCasa + '|o:' + x.l], cu = casa && casa['' + campoCasa + '|u:' + x.l];
      const cc = CODC[campoCasa];
      return `<tr><td>${nf(x.l, 1)}</td><td>${cc ? pick(R.pid, `${cc}o:${x.l}`, x.mas) : `<b>${pcL(x.mas)}</b><small>${ct(x.mas)}</small>`}</td><td>${cc ? pick(R.pid, `${cc}u:${x.l}`, 1 - x.mas) : `<b>${pcL(1 - x.mas)}</b><small>${ct(1 - x.mas)}</small>`}</td><td>${co ? `${nf(co, 2)}<small>${pc(1 / co)}</small>` : '—'}</td><td>${cu ? `${nf(cu, 2)}<small>${pc(1 / cu)}</small>` : '—'}</td></tr>`; }).join('');
    return `<div class="scroll"><table class="t fp-lin"><thead><tr><th>${Lg('Línea', 'Line')}</th><th>${Lg('Más · AD', 'Over · AD')}</th><th>${Lg('Menos · AD', 'Under · AD')}</th><th>${Lg('Casa más', 'Book over')}</th><th>${Lg('Casa menos', 'Book under')}</th></tr></thead><tbody>${filas}</tbody></table></div>`;
  }
  const botonSim = (p, tab, txt) => { const t = `${nom(p.l)} - ${nom(p.v)}`.replace(/<[^>]+>/g, '');
    return `<div class="fila-btn"><button type="button" class="btn pri" data-fp-sim="${esc(tab)}" data-bjir="${p.id}" data-agt="${esc(t)}" data-agl="${p.l}" data-agv="${p.v}" data-agc="${esc(String(p.c))}">${txt}</button></div>`; };

  /* ---------- pestañas ---------- */
  const N = {};
  /* los 54 mercados de la casa, tal como los publica (nombre traducido cuando es claro) */
  const MERC = {'Match Winner': '1X2 del partido', 'Home/Away': 'Local o visitante (sin empate)', 'Second Half Winner': '1X2 del 2.º tiempo', 'Asian Handicap': 'Hándicap asiático', 'Goals Over/Under': 'Goles: más/menos', 'Goals Over/Under First Half': 'Goles 1.er tiempo: más/menos', 'Goals Over/Under - Second Half': 'Goles 2.º tiempo: más/menos', 'HT/FT Double': 'Medio tiempo / final', 'Both Teams Score': 'Ambos marcan', 'Exact Score': 'Resultado exacto', 'Highest Scoring Half': 'Tiempo con más goles', 'Correct Score - First Half': 'Resultado exacto 1.er tiempo', 'Double Chance': 'Doble oportunidad', 'First Half Winner': '1X2 del 1.er tiempo', 'Total - Home': 'Goles del local', 'Total - Away': 'Goles del visitante', 'Asian Handicap First Half': 'Hándicap asiático 1.er tiempo', 'Double Chance - First Half': 'Doble oportunidad 1.er tiempo', 'Double Chance - Second Half': 'Doble oportunidad 2.º tiempo', 'Both Teams Score - First Half': 'Ambos marcan 1.er tiempo', 'Both Teams To Score - Second Half': 'Ambos marcan 2.º tiempo', 'Odd/Even': 'Goles par/impar', 'Home win both halves': 'Local gana ambos tiempos', 'Away win both halves': 'Visitante gana ambos tiempos', 'Exact Goals Number': 'Cantidad exacta de goles', 'To Win Either Half': 'Gana al menos un tiempo', 'Home Team Exact Goals Number': 'Goles exactos del local', 'Away Team Exact Goals Number': 'Goles exactos del visitante', 'Results/Both Teams Score': 'Resultado y ambos marcan', 'First 10 min Winner': 'Gana los primeros 10 minutos', 'Corners 1x2': 'Córners 1X2', 'Corners Over Under': 'Córners: más/menos', 'Exact Goals Number - First Half': 'Goles exactos 1.er tiempo', 'Home Team Total Goals(1st Half)': 'Goles del local 1.er tiempo', 'Away Team Total Goals(1st Half)': 'Goles del visitante 1.er tiempo', 'Home Team Total Goals(2nd Half)': 'Goles del local 2.º tiempo', 'Away Team Total Goals(2nd Half)': 'Goles del visitante 2.º tiempo', 'Draw No Bet (1st Half)': 'Empate no válido 1.er tiempo', 'Draw No Bet (2nd Half)': 'Empate no válido 2.º tiempo', 'Home team will score in both halves': 'Local marca en ambos tiempos', 'Away team will score in both halves': 'Visitante marca en ambos tiempos', 'To Score in Both Halves': 'Hay gol en ambos tiempos', 'Corners Asian Handicap': 'Córners hándicap asiático', 'Home Corners Over/Under': 'Córners del local', 'Away Corners Over/Under': 'Córners del visitante', 'Own Goal': 'Gol en contra', '1x2 - 60 minutes': '1X2 a los 60 minutos', '1x2 - 30 minutes': '1X2 a los 30 minutos', 'Total Corners (1st Half)': 'Córners 1.er tiempo', 'Corners. Odd/Even': 'Córners par/impar', 'Cards Over/Under': 'Tarjetas: más/menos', 'Cards Asian Handicap': 'Tarjetas hándicap asiático', 'Home Team Total Cards': 'Tarjetas del local', 'Away Team Total Cards': 'Tarjetas del visitante'};
  const VAL = (v, p) => { if (en()) return String(v); return String(v).replace(/^Over /, 'Más de ').replace(/^Under /, 'Menos de ').replace(/^Home$/, nom(p.l)).replace(/^Away$/, nom(p.v)).replace(/^Draw$/, 'Empate').replace(/^Yes$/, 'Sí').replace(/^Odd$/, 'Impar').replace(/^Even$/, 'Par').replace(/^Home\//, 'Local/').replace(/^Draw\//, 'Empate/').replace(/^Away\//, 'Visitante/').replace(/\/Home$/, '/Local').replace(/\/Draw$/, '/Empate').replace(/\/Away$/, '/Visitante').replace(/(\d)\.(\d)/g, '$1,$2'); };
  function todosMercados(p, f) {
    const T = f && f.cuotas && f.cuotas.todas; if (!T || !Object.keys(T).length) return '';
    const k = Object.keys(T);
    return sec(`${Lg('Todos los mercados de la casa', 'All bookmaker markets')} (${k.length})`, `<p class="nota">${Lg(`Cuotas de ${esc(f.cuotas.casa || 'la casa')} vía API-Football, ${fechaC(f.cuotas.hora)} ${hora(f.cuotas.hora)}. Debajo de cada cuota va su % implícito (precio de la casa, con margen). Donde AD tiene modelo, la comparación está en las pestañas Goles, Córners y Tarjetas.`, `${esc(f.cuotas.casa || 'Book')} prices via API-Football. Implied % shown under each price.`)}</p>
      ${k.map((n) => { const L = (T[n] || []).map((x, i) => [x, i]).sort((x, y) => { const nx = parseFloat(String(x[0][0]).replace(/^[^\d-]*/, '')), ny = parseFloat(String(y[0][0]).replace(/^[^\d-]*/, '')); return isFinite(nx) && isFinite(ny) && nx !== ny ? nx - ny : x[1] - y[1]; }).map((x) => x[0]); let s = 0; L.forEach(([, c]) => { if (c > 1) s += 1 / c; });
        return `<details class="fp-mk"><summary><span>${esc(en() ? n : MERC[n] || n)}</span><small>${L.length}</small></summary><ul class="fp-mkl">${L.map(([v, c]) => `<li><span>${esc(VAL(v, p))}</span><b>${c > 1 ? nf(c, 2) : '—'}</b><small>${c > 1 ? pc(1 / c) : ''}</small></li>`).join('')}</ul></details>`; }).join('')}`, ` <span class="tag">${Lg('dato del proveedor', 'provider data')}</span>`);
  }
  N.probabilidades = (p) => {
    const f = af(p), M = f && f.cuotas && f.cuotas.m, m = p.m;
    let cuotas = '';
    if (M && m) {
      const k = [0, 1, 2].map((i) => M['k|' + i]), s = k.reduce((a, c) => a + (c > 1 ? 1 / c : 0), 0), mg = s ? s - 1 : null;
      const fil = [[Lg('Gana', 'Win') + ' ' + nom(p.l), m.p1, k[0]], [Lg('Empate', 'Draw'), m.px, k[1]], [Lg('Gana', 'Win') + ' ' + nom(p.v), m.p2, k[2]]];
      cuotas = sec(Lg('Probabilidad AD frente a la cuota de la casa', 'AD probability vs bookmaker price'), `<div class="scroll"><table class="t fp-cmp"><thead><tr><th></th><th>${Lg('% AD', 'AD %')}</th><th>${Lg('Cuota teórica AD', 'AD fair odds')}</th><th>${Lg('Cuota de la casa', 'Book odds')}</th><th>${Lg('% implícito bruto', 'Raw implied %')}</th><th>${Lg('% sin margen', 'No-margin %')}</th><th>${Lg('Diferencia', 'Gap')}</th></tr></thead><tbody>
        ${fil.map(([t, pa, c]) => { const sm = c > 1 && s ? 1 / c / s : null, d = pa != null && sm != null ? pa - sm : null; return `<tr><td>${t}</td><td><b>${pc(pa)}</b></td><td>${ct(pa)}</td><td>${c > 1 ? nf(c, 2) : '—'}</td><td>${c > 1 ? pc(1 / c) : '—'}</td><td>${pc(sm)}</td><td class="${d == null ? '' : d > 0 ? 'pos' : 'neg'}">${d == null ? '—' : (d > 0 ? '+' : '') + nf(100 * d, 1) + ' pp'}</td></tr>`; }).join('')}</tbody></table></div>
        <p class="nota">${Lg(`Fuente de la cuota: ${esc(f.cuotas.casa || 'casa')} vía API-Football, ${fechaC(f.cuotas.hora)} ${hora(f.cuotas.hora)}. Margen de la casa en 1X2: ${mg != null ? nf(100 * mg, 1) + ' %' : 's/d'} (suma de los tres % implícitos menos 100). El % sin margen reparte ese margen en proporción; es una aproximación. La probabilidad implícita de una cuota no es una probabilidad estadística: es el precio de la casa.`, `Price source: ${esc(f.cuotas.casa || 'book')} via API-Football. 1X2 margin: ${mg != null ? nf(100 * mg, 1) + '%' : 'n/a'}.`)}</p>`, ` <span class="tag">${Lg('dato del proveedor + cálculo propio', 'provider data + own calculation')}</span>`);
    } else cuotas = sec(Lg('Cuota de la casa', 'Bookmaker price'), pend(Lg('Todavía no hay cuotas cargadas para este partido. No se muestran cuotas viejas ni inventadas.', 'No prices loaded for this match yet.'), '/odds', Lg('cada 3 h antes del partido', 'every 3 h before kickoff')));
    return lbF(p, 'res') + cuotas + ok(() => todosMercados(p, f)) + ok(() => O.probabilidades(p)) + ok(() => O.mercado(p));
  };
  /* Goles: líneas como en la casa (total 0,5 a 8,5; por equipo; por tiempo) con el mismo modelo que Mi análisis */
  /* constructor en vivo de Mi análisis para cada pestaña (FAVIO 8-dic: elegir líneas aunque falte el modelo previo, con la cuota en vivo) */
  const lbF = (p, tab) => ok(() => (A.jugada && A.jugada.builderFicha ? A.jugada.builderFicha(p.id, tab) : ''));
  const pR = (p) => ok(() => (A.jugada && A.jugada.conRespaldo ? A.jugada.conRespaldo(p) : p)) || p;
  const tagBaja = (q) => (q && q.m && q.m.mod === 'resp' ? `<p class="nota fp-baja">${Lg('Estimación de baja confianza: este partido no tiene modelo propio (faltan partidos previos de algún equipo), así que se parte de las cuotas previas de la casa sin margen y del promedio de la liga.', 'Low-confidence estimate: no own model, based on pre-match odds without margin and the league average.')}</p>` : '');
  /* ---------- Evidence Panel por condición (orden 002, punto 9): % AD frente a lo que pasó en los últimos partidos de cada equipo ----------
     Fuente: base conjunta (partidos terminados con estadísticas de los dos equipos, API-Football). Se cuenta el total del partido
     (córners, amarillas o goles) en los partidos de cada equipo, de local o de visitante. Frecuencia observada, no pronóstico. */
  function panelEvid(p, campo, adDe, focos) {
    const CJ = A.conjuntoHist && A.conjuntoHist.deEquipo; if (!CJ || !p) return '';
    const W = {co: Lg('córners', 'corners'), am: Lg('amarillas', 'yellow cards'), g: Lg('goles', 'goals')}[campo];
    const tit = Lg(`Evidencia por condición · ${W}`, `Evidence by condition · ${W}`), tag = ` <span class="tag">${Lg('dato real + estimación AD', 'real data + AD estimate')}</span>`;
    const UL = CJ(p.l, p.f, 20), UV = CJ(p.v, p.f, 20);
    if (UL == null || UV == null) return sec(tit, `<p class="nota">${Lg('Cargando el historial de los equipos…', 'Loading team history…')}</p>`, tag);
    if (UL.length < 5 && UV.length < 5) return sec(tit, `<p class="nota">${Lg('s/d: ninguno de los dos equipos tiene 5 partidos con estadísticas en la base. No se muestra frecuencia.', 'n/a: neither team has 5 matches with stats in the base.')}</p>`, tag);
    const val = (q) => (campo === 'co' ? q.col + q.cov : campo === 'am' ? q.aml + q.amv : q.gl + q.gv);
    const LG = A.conjuntoHist.deLiga ? A.conjuntoHist.deLiga(p.c, p.f) : null, nL = LG && LG.length >= 20 ? LG.length : 0;
    const fr = (U, l, n) => { const V = U.slice(0, n); return V.length >= Math.min(n, 5) ? [V.filter((q) => val(q) > l).length, V.length] : null; };
    const MU = A.prob && A.prob.muestra, nE = Math.min(UL.length, UV.length);
    const [cq, tq] = nE >= 20 ? ['a', Lg('buena', 'good')] : nE >= 10 ? ['m', Lg('media', 'fair')] : nE >= 5 ? ['b', Lg('débil', 'weak')] : ['n', 's/d'];
    const celda = (U, l) => { const c20 = fr(U, l, 20), c5 = fr(U, l, 5), c10 = fr(U, l, 10);
      if (!c20) return `<td class="nd">s/d</td>`;
      if (c20[1] < 10) return `<td class="fp-ev-chica" title="${Lg('Muestra chica: con menos de 10 partidos no se muestra el %.', 'Small sample: no % under 10 matches.')}"><b>${Lg(`${c20[0]} de ${c20[1]}`, `${c20[0]} of ${c20[1]}`)}</b> <small>${Lg('muestra chica', 'small sample')}</small><br><small class="fp-ev-v">5: ${c5 ? c5[0] + '/' + c5[1] : 's/d'}</small></td>`;
      return `<td><b>${c20[0]}/${c20[1]}</b> <small>${pc(c20[0] / c20[1], 0)}</small><br><small class="fp-ev-v">5: ${c5 ? c5[0] + '/' + c5[1] : 's/d'} · 10: ${c10 ? c10[0] + '/' + c10[1] : 's/d'}</small></td>`; };
    const filas = focos.map((l) => {
      const ad = adDe(l), a = fr(UL, l, 20), b = fr(UV, l, 20), k = (a ? a[0] : 0) + (b ? b[0] : 0), n = (a ? a[1] : 0) + (b ? b[1] : 0), M = n >= 5 && MU ? MU(k, n) : null;
      const fuera = M && ad != null && (ad < M.ic[0] || ad > M.ic[1]);
      return `<tr><td>${Lg('Más de', 'Over')} ${nf(l, 1)}</td><td><b>${pcL(ad)}</b></td>${celda(UL, l)}${celda(UV, l)}<td>${M ? `<b>${pc(M.f, 0)}</b><br><small>${pc(M.ic[0], 0)}–${pc(M.ic[1], 0)}</small>` : 's/d'}</td><td>${nL ? (() => { const kL = LG.filter((q) => val(q) > l).length; return `<b>${pc(kL / nL, 0)}</b><br><small>${kL}/${nL}</small>`; })() : '<span class="nd">s/d</span>'}</td><td class="fp-ev-d">${M && ad != null ? (fuera ? `<span class="fp-ev-x">${ad > M.ic[1] ? Lg('AD más alto que lo visto', 'AD above history') : Lg('AD más bajo que lo visto', 'AD below history')}</span>` : `<small>${Lg('dentro del rango', 'within range')}</small>`) : '—'}</td></tr>`;
    }).join('');
    return sec(tit, `<p class="nota fp-ev-cal"><span class="fp-cal fp-cal-${cq}">${Lg('Calidad de la evidencia', 'Evidence quality')}: ${tq}</span> ${Lg(`${nom(p.l)} tiene ${UL.length} y ${nom(p.v)} ${UV.length} partidos comparables (de 20).`, `${nom(p.l)} has ${UL.length} and ${nom(p.v)} ${UV.length} comparable matches (of 20).`)}</p>
      <div class="scroll"><table class="t fp-ev"><thead><tr><th>${Lg('Condición', 'Condition')}</th><th>% AD</th><th>${escudo(p.l)}${nom(p.l)} <small>${Lg('últ. 20', 'last 20')}</small></th><th>${escudo(p.v)}${nom(p.v)} <small>${Lg('últ. 20', 'last 20')}</small></th><th>${Lg('Juntos', 'Both')} <small>IC 95 %</small></th><th>${Lg('Liga', 'League')} <small>${Lg('365 días', '365 days')}</small></th><th>${Lg('Lectura', 'Reading')}</th></tr></thead><tbody>${filas}</tbody></table></div>
      <p class="nota">${Lg(`Cuenta el total de ${W} del partido en los últimos partidos de cada equipo (de local o de visitante), antes de esta fecha. "Juntos" suma los dos equipos y muestra dónde puede estar la frecuencia real (Wilson 95 %). Si el % AD queda fuera de ese rango, conviene mirarlo con cuidado; no quiere decir que el modelo esté mal. "Liga" es la misma condición en todos los partidos de la competición del último año: medido con 2.838 partidos reales, los últimos 5 de un equipo se equivocan más que ese promedio. Fuente: partidos terminados con estadísticas de API-Football; los que no tienen estadísticas no cuentan.`, `Counts total match ${W} in each team's recent matches (home or away), before this date. "Both" pools the two teams with a Wilson 95% interval. AD % outside that range deserves a closer look; it does not mean the model is wrong. "League" is the same condition across the competition over the last year: measured on 2,838 real matches, a team's last 5 miss more than that average. Source: finished matches with stats from API-Football.`)}</p>`, tag);
  }
  N.estadisticas = (p) => {
    const J = A.jugada, f = af(p), M = f && f.cuotas && f.cuotas.m;
    const base = lbF(p, 'gol') + ok(() => O.estadisticas(p)), p0 = p; p = pR(p);
    if (!J || !J.golesModelo || !p.m) return base;
    const linea = (pref, a, b) => { const L = []; for (let x = a; x <= b + 1e-9; x += 1) { const v = J.golesModelo(p, `${pref}:o:${x}`); if (v == null || !isFinite(v)) return null; L.push({l: x, mas: v}); } return {L, pid: p.id}; };
    const bloque = (tit, pref, casa, a, b, foco) => { const R = linea(pref, a, b); if (!R) return ''; return `<h3 class="fp-h3">${tit}</h3>` + (foco ? tablaLineas(R, M, casa, a, b, foco) : tablaL(R, M, casa, a, b)); };
    const btts = (() => { const v = J.golesModelo(p, 'btts'); if (v == null) return ''; const cs = M && M['g|btts'], cn = M && M['g|nbtts'];
      return `<h3 class="fp-h3">${Lg('Ambos equipos marcan', 'Both teams to score')}</h3><div class="scroll"><table class="t fp-lin"><thead><tr><th></th><th>% AD</th><th>${Lg('Cuota de la casa', 'Book odds')}</th></tr></thead><tbody><tr><td>${Lg('Sí', 'Yes')}</td><td>${pick(p.id, 'g|btts', v)}</td><td>${cs ? `${nf(cs, 2)}<small>${pc(1 / cs)}</small>` : '—'}</td></tr><tr><td>No</td><td>${pick(p.id, 'g|nbtts', 1 - v)}</td><td>${cn ? `${nf(cn, 2)}<small>${pc(1 / cn)}</small>` : '—'}</td></tr></tbody></table></div>`; })();
    const h = bloque(Lg('Goles del partido · más y menos de 0,5 a 8,5', 'Match goals · over/under 0.5 to 8.5'), 'T', 'g', 0.5, 8.5, [0.5, 4.5])
      + btts
      + bloque(`${Lg('Goles de', 'Goals by')} ${nom(p.l)}`, 'L', 'gl', 0.5, 4.5)
      + bloque(`${Lg('Goles de', 'Goals by')} ${nom(p.v)}`, 'V', 'gv', 0.5, 4.5)
      + bloque(Lg('Goles del 1.er tiempo', '1st-half goals'), 'H1', 'h1', 0.5, 3.5)
      + bloque(Lg('Goles del 2.º tiempo', '2nd-half goals'), 'H2', 'h2', 0.5, 2.5);
    return lbF(p0, 'gol') + sec(Lg('Líneas de goles: % AD y cuota de la casa', 'Goal lines: AD % and book odds'), tagBaja(p) + h + `<p class="nota">${Lg('El % AD sale del modelo de goles (Poisson ajustado al 1X2 del modelo AD), el mismo que usa Mi análisis. La cuota de la casa es la última que trajo API-Football', 'AD % from the goals model, same as My analysis. Book odds: latest from API-Football')}${f && f.cuotas ? ` (${esc(f.cuotas.casa || '')}, ${fechaC(f.cuotas.hora)} ${hora(f.cuotas.hora)})` : ''}. ${Lg('Ninguna línea es una recomendación.', 'No line is a recommendation.')}</p>` + botonSim(p, 'gol', Lg('Sumar goles de este partido al Simulador', 'Add goals from this match to the Simulator')), ` <span class="tag">${Lg('estimación AD + cuota de la casa', 'AD estimate + book odds')}</span>`) + ok(() => panelEvid(p0, 'g', (l) => J.golesModelo(p, `T:o:${l}`), [0.5, 1.5, 2.5, 3.5])) + ok(() => O.estadisticas(p0));
  };
  N.corners = (p) => {
    const f = af(p), pb = pR(p), R = lineas(pb, 'corners', 20), real = barrasStats(f, ['Corner Kicks']), lb = lbF(p, 'co');
    const enJuego = real ? sec(estadoAF(f) === 'vivo' ? Lg('Córners en el partido (en vivo)', 'Corners in the match (live)') : Lg('Córners del partido', 'Match corners'), cabEq(p) + real + fuenteAF(f), ` <span class="tag">${Lg('dato real', 'real data')}</span>`) : '';
    if (!R) return enJuego + (lb || sec(Lg('Córners', 'Corners'), pend(Lg('Este partido no tiene estimación del modelo ni cuotas previas para armar una de respaldo. No se calcula.', 'No model estimate for this match.'), '', '')));
    const lim = R.medida ? Lg(`Promedio de esta liga medido en Wyscout: ${nf(R.media, 2)} córners por partido.`, `League average measured in Wyscout: ${nf(R.media, 2)} corners per match.`) : Lg(`Esta competición no está en la muestra medida: se usa el promedio general de ${nf(R.media, 2)} córners por partido (5 ligas grandes, Mundial y Euro).`, `Competition not in the measured sample: overall average ${nf(R.media, 2)} corners per match.`);
    return enJuego + lb + sec(lb ? Lg('Líneas de córners antes del partido · más y menos de 0,5 a 20,5', 'Pre-match corner lines') : Lg('Líneas de córners del partido · más y menos de 0,5 a 20,5', 'Match corner lines · over/under 0.5 to 20.5'), tagBaja(pb) + tablaLineas(R, f && f.cuotas && f.cuotas.m, 'co', 0.5, 20.5, [6.5, 13.5]) + histograma(R.dist.slice(0, 22), '#19ABC4', Lg('córners', 'corners'))
      + `<div class="fp-lim"><b>${Lg('Límite del cálculo', 'Limitation')}</b><p>${lim} ${Lg('El modelo todavía no distingue equipos: dos partidos de la misma liga dan el mismo %. Córners por equipo y por tiempo con datos propios: pendientes. La frecuencia histórica de cada equipo está en el panel de evidencia de abajo.', 'The model does not yet tell teams apart. Per-team and per-half model: pending. Each team\'s history is in the evidence panel below.')}</p></div>`
      + botonSim(p, 'cor', Lg('Sumar córners de este partido al Simulador', 'Add corners from this match to the Simulator')), ` <span class="tag">${Lg('estimación AD', 'AD estimate')}</span>`) + ok(() => panelEvid(p, 'co', (l) => { const z = R.L.find((x) => Math.abs(x.l - l) < 1e-9); return z ? z.mas : null; }, [7.5, 8.5, 9.5, 10.5, 11.5]));
  };
  N.tarjetas = (p) => {
    const f = af(p), pb = pR(p), R = lineas(pb, 'amarillas', 10), real = barrasStats(f, ['Yellow Cards', 'Red Cards', 'Fouls']), lb = lbF(p, 'am');
    const enJuego = real ? sec(Lg('Disciplina en el partido', 'Discipline in the match'), cabEq(p) + real + fuenteAF(f), ` <span class="tag">${Lg('dato real', 'real data')}</span>`) : '';
    if (!R) return enJuego + (lb || sec(Lg('Tarjetas', 'Cards'), pend(Lg('Este partido no tiene estimación del modelo ni cuotas previas para armar una de respaldo. No se calcula.', 'No model estimate for this match.'), '', '')));
    return enJuego + lb + sec(lb ? Lg('Tarjetas amarillas antes del partido · más y menos de 0,5 a 10,5', 'Pre-match yellow cards') : Lg('Tarjetas amarillas del partido · más y menos de 0,5 a 10,5', 'Match yellow cards · over/under 0.5 to 10.5'), tagBaja(pb) + tablaLineas(R, f && f.cuotas && f.cuotas.m, 'am', 0.5, 10.5, [1.5, 6.5]) + histograma(R.dist.slice(0, 12), '#D97E33', Lg('amarillas', 'yellows'))
      + `<div class="fp-lim"><b>${Lg('Límite del cálculo', 'Limitation')}</b><p>${Lg(`Promedio de la liga (${nf(R.media, 2)} amarillas por partido${R.medida ? '' : ', promedio general porque esta competición no está medida'}), ajustado por lo parejo del marcador esperado: los partidos parejos tienen más tarjetas. No distingue equipos ni árbitro. Rojas, tarjetas por equipo y por tiempo, faltas y estadística arbitral: pendientes del banco histórico (/fixtures/statistics y /fixtures/events).`, `League average, adjusted by expected score margin. No team or referee split yet.`)}</p></div>`
      + botonSim(p, 'tar', Lg('Sumar tarjetas de este partido al Simulador', 'Add cards from this match to the Simulator')), ` <span class="tag">${Lg('estimación AD', 'AD estimate')}</span>`) + ok(() => panelEvid(p, 'am', (l) => { const z = R.L.find((x) => Math.abs(x.l - l) < 1e-9); return z ? z.mas : null; }, [2.5, 3.5, 4.5, 5.5]));
  };
  N.remates = (p) => {
    const f = af(p), real = barrasStats(f, ['expected_goals', 'Total Shots', 'Shots on Goal', 'Shots off Goal', 'Blocked Shots', 'Shots insidebox', 'Shots outsidebox', 'Goalkeeper Saves', 'Offsides', 'Ball Possession', 'Total passes', 'Passes accurate', 'Passes %']);
    const pre = sec(Lg('Promedios de remates de cada equipo', 'Team shot averages'), pend(Lg('Los promedios de remates, eficiencia y conversión por equipo necesitan el historial de estadísticas de partidos terminados. Se calculan cuando el banco histórico tenga al menos 10 partidos válidos por equipo; mientras tanto no se muestra un número.', 'Per-team shot averages need the finished-match statistics history.'), '/fixtures/statistics', Lg('banco histórico (descarga nocturna)', 'historical bank (nightly)')));
    const lb = lbF(p, 'rem');
    if (real) return lb + sec(estadoAF(f) === 'vivo' ? Lg('Remates, posesión y pases (en vivo)', 'Shots, possession and passes (live)') : Lg('Remates, posesión y pases del partido', 'Shots, possession and passes'), cabEq(p) + real + fuenteAF(f), ` <span class="tag">${Lg('dato real', 'real data')}</span>`) + pre;
    return sec(Lg('Remates del partido', 'Match shots'), pend(estadoAF(f) === 'pre' || !terminado(p) ? Lg('Las estadísticas de remates, posesión y pases llegan cuando empieza el partido (en vivo, solo destacados) o cuando termina.', 'Shot stats arrive when the match starts (live, featured only) or ends.') : Lg('Este partido terminado todavía no tiene estadísticas cargadas.', 'No stats loaded yet for this finished match.'), '/fixtures/statistics', '')) + pre;
  };
  /* ---------- jugadores antes del partido: plantel 2026/27 + cuotas por jugador (como en las capturas de Betano) ---------- */
  const sinAc = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 .'-]/g, ' ').replace(/\s+/g, ' ').trim();
  /* "P. Christiansen" (plantel) ↔ "Peter Christiansen" (cuotas): inicial + apellido; si no, apellido único */
  function claveNom(n) { const s = sinAc(n), m = s.match(/^([a-z])\.\s*(.+)$/); if (m) return {ini: m[1], ape: m[2]}; const t = s.split(' '); return {ini: t[0][0], ape: t.length > 1 ? t.slice(1).join(' ') : t[0], ult: t[t.length - 1]}; }
  function cruzador(plantel) {
    const J = []; (plantel || []).forEach((t, ti) => (t.j || []).forEach((j) => J.push({ti, j, k: claveNom(j[0])})));
    const cache = {};
    return (nombre) => {
      if (nombre in cache) return cache[nombre];
      const k = claveNom(nombre), ult = sinAc(nombre).split(' ').pop();
      let c = J.filter((x) => x.k.ape === k.ape && x.k.ini === k.ini);
      if (c.length !== 1) c = J.filter((x) => x.k.ini === k.ini && (x.k.ape === ult || x.k.ape.split(' ').pop() === ult));
      if (c.length !== 1) c = J.filter((x) => x.k.ape.split(' ').pop() === ult);
      if (c.length !== 1) { const T = sinAc(nombre).split(' ').filter((w) => w.length > 1), dentro = (A0, B0) => A0.length && A0.every((w) => B0.includes(w));   /* "Fermín" ↔ "Fermin Lopez", "Pau Cubarsí Paredes" ↔ "Pau Cubarsi" */
        c = J.filter((x) => { const P0 = sinAc(x.j[0]).split(' ').filter((w) => w.length > 1 && !/\.$/.test(w)); return dentro(P0, T) || dentro(T, P0); }); }
      return (cache[nombre] = c.length === 1 ? c[0] : null);
    };
  }
  const pois = (lam, n) => { if (!(lam >= 0)) return null; let s = 0, t = Math.exp(-lam); for (let k = 0; k < n; k++) { s += t; t *= lam / (k + 1); } return Math.max(0, 1 - s); };   /* P(X ≥ n) */
  const POSJ = {Goalkeeper: Lg('ARQ', 'GK'), Defender: Lg('DEF', 'DEF'), Midfielder: Lg('MED', 'MID'), Attacker: Lg('DEL', 'FWD'), Forward: Lg('DEL', 'FWD')};
  const cuotaTd = (c) => (c > 1 ? `<td>${nf(c, 2)}<small>${pc(1 / c)}</small></td>` : '<td>—</td>');
  const u5 = (a) => `<span class="fp-u5" aria-label="${Lg('Últimos 5 partidos, del más reciente al más viejo', 'Last 5 matches, newest first')}">${(a || []).map((x) => x == null ? `<i class="nj" title="${Lg('no jugó', 'did not play')}">–</i>` : `<i class="${x >= 2 ? 'a2' : x >= 1 ? 'a1' : ''}">${esc(x)}</i>`).join('')}</span>`;
  function titulares(f) { const S0 = new Set(); (f.alin || []).forEach((a) => (a.xi || []).forEach((j) => S0.add(sinAc(j[1])))); return S0; }
  function jugPre(p, f) {
    const PL = f.plantel, cj = f.cuotas && f.cuotas.jug, M = (cj && cj.m) || {}, casaJ = esc((cj && cj.casa) || 'casa'), cruz = cruzador(PL);
    const XI = titulares(f), hayXI = XI.size > 0;
    const xi = (j) => (hayXI ? (XI.has(sinAc(j[0])) ? `<span class="tag ok">${Lg('titular', 'starter')}</span>` : '') : '');
    /* cuotas por jugador indexadas por fila del plantel */
    const idx = (merc, conLinea) => { const o = new Map(); (M[merc] || []).forEach(([n, c]) => { let nombre = n, lin = 1; if (conLinea) { const m = String(n).match(/^(.*) - (\d+)$/); if (!m) return; nombre = m[1]; lin = +m[2]; } const x = cruz(nombre); if (!x) return; if (!o.has(x.j)) o.set(x.j, {}); o.get(x.j)[lin] = c; }); return o; };
    const tirosC = new Map([...idx('Home Player Shots', true), ...idx('Away Player Shots', true)]);
    const arcoC = idx('Away Player Shots On Target Total'), golC = idx('Anytime Goal Scorer'), goaC = idx('Player to Score or Assist');
    const esc0 = (ti) => { const id = ti ? p.v : p.l; return escudo(id); };
    const util = (j) => j[3] > 0 && j[4] >= 90;   /* al menos 90 minutos en la temporada */
    const porPJ = (j, i) => j[i] / j[3];
    /* 1) Remates al arco */
    const arco = PL.map((t, ti) => { const L = t.j.filter((j) => util(j) && j[2] !== 'Goalkeeper').sort((a, b) => porPJ(b, 6) - porPJ(a, 6));
      const fila = (j) => { const lam = porPJ(j, 6), c = arcoC.get(j); return `<tr><td class="fp-jn"><b>${esc(j[0])}</b><small>${[POSJ[j[2]], j[3] + ' PJ'].filter(Boolean).join(' · ')}</small>${xi(j)}</td><td>${nf(lam, 2)}</td><td>${u5(j[11])}</td><td><b>${pcL(pois(lam, 1))}</b></td><td>${pcL(pois(lam, 2))}</td><td>${pcL(pois(lam, 3))}</td>${cuotaTd(c && c[1])}</tr>`; };
      const cab = `<thead><tr><th>${Lg('Jugador', 'Player')}</th><th>${Lg('Al arco por PJ', 'On target per app')}</th><th>${Lg('Últimos 5', 'Last 5')}</th><th>1+ AD</th><th>2+ AD</th><th>3+ AD</th><th>${casaJ}</th></tr></thead>`;
      return sec(`${esc0(ti)}${esc(t.eq)}`, `<div class="scroll"><table class="t fp-jt fp-jp">${cab}<tbody>${L.slice(0, 8).map(fila).join('')}</tbody></table></div>${L.length > 8 ? `<details class="fp-mas"><summary>${Lg(`Ver los ${L.length} jugadores`, `See all ${L.length} players`)}</summary><div class="scroll"><table class="t fp-jt fp-jp">${cab}<tbody>${L.slice(8).map(fila).join('')}</tbody></table></div></details>` : ''}`); }).join('');
    /* 2) Remates totales con cuota de la casa por línea */
    const tiros = PL.map((t, ti) => { const L = t.j.filter((j) => util(j) && j[2] !== 'Goalkeeper').sort((a, b) => porPJ(b, 5) - porPJ(a, 5)).slice(0, 8);
      return sec(`${esc0(ti)}${esc(t.eq)} · ${Lg('remates totales', 'total shots')}`, `<div class="scroll"><table class="t fp-jt fp-jp"><thead><tr><th>${Lg('Jugador', 'Player')}</th><th>${Lg('Remates por PJ', 'Shots per app')}</th>${[1, 2, 3].map((n) => `<th>${n}+ AD</th><th>${n}+ ${casaJ}</th>`).join('')}</tr></thead><tbody>
        ${L.map((j) => { const lam = porPJ(j, 5), c = tirosC.get(j) || {}; return `<tr><td class="fp-jn"><b>${esc(j[0])}</b><small>${POSJ[j[2]] || ''}</small>${xi(j)}</td><td>${nf(lam, 2)}</td>${[1, 2, 3].map((n) => `<td><b>${pcL(pois(lam, n))}</b></td>${cuotaTd(c[n])}`).join('')}</tr>`; }).join('')}</tbody></table></div>`); }).join('');
    /* 3) Goleadores */
    const G = []; PL.forEach((t, ti) => t.j.forEach((j) => { if (util(j)) G.push({ti, j, ad: pois(porPJ(j, 7), 1), c: (golC.get(j) || {})[1], ga: (goaC.get(j) || {})[1], adga: pois((j[7] + j[8]) / j[3], 1)}); }));
    G.sort((a, b) => b.ad - a.ad);
    const filG = (g) => `<tr><td class="fp-jn"><b>${esc0(g.ti)}${esc(g.j[0])}</b><small>${g.j[7]} ${Lg('goles', 'goals')} · ${g.j[8]} ${Lg('asist.', 'ast.')} · ${g.j[3]} PJ</small>${xi(g.j)}</td><td><b>${pcL(g.ad)}</b></td>${cuotaTd(g.c)}<td><b>${pcL(g.adga)}</b></td>${cuotaTd(g.ga)}</tr>`;
    const cabG = `<thead><tr><th>${Lg('Jugador', 'Player')}</th><th>${Lg('Marca · AD', 'Scores · AD')}</th><th>${Lg('Marca', 'Scores')} · ${casaJ}</th><th>${Lg('Marca o asiste · AD', 'Score or assist · AD')}</th><th>${Lg('Marca o asiste', 'Score or assist')} · ${casaJ}</th></tr></thead>`;
    const goles = sec(Lg('Goleadores: marca en cualquier momento', 'Anytime goalscorer'), `<div class="scroll"><table class="t fp-jt fp-jp">${cabG}<tbody>${G.slice(0, 10).map(filG).join('')}</tbody></table></div><details class="fp-mas"><summary>${Lg(`Ver los ${G.length} jugadores`, `See all ${G.length} players`)}</summary><div class="scroll"><table class="t fp-jt fp-jp">${cabG}<tbody>${G.slice(10).map(filG).join('')}</tbody></table></div></details>`);
    /* 4) Tarjetas por jugador */
    const tarj = PL.map((t, ti) => { const L = t.j.filter(util).sort((a, b) => porPJ(b, 9) - porPJ(a, 9)).slice(0, 8);
      return sec(`${esc0(ti)}${esc(t.eq)} · ${Lg('tarjetas', 'cards')}`, `<div class="scroll"><table class="t fp-jt fp-jp"><thead><tr><th>${Lg('Jugador', 'Player')}</th><th>${Lg('Amarillas', 'Yellows')}</th><th>${Lg('Rojas', 'Reds')}</th><th>PJ</th><th>${Lg('Amonestado · AD', 'Booked · AD')}</th></tr></thead><tbody>
        ${L.map((j) => `<tr><td class="fp-jn"><b>${esc(j[0])}</b><small>${POSJ[j[2]] || ''}</small>${xi(j)}</td><td>${j[9]}</td><td>${j[10]}</td><td>${j[3]}</td><td><b>${pcL(pois(porPJ(j, 9), 1))}</b></td></tr>`).join('')}</tbody></table></div>`); }).join('');
    const fc = M['First Card Received (3 way)'];
    const primera = fc ? `<p class="nota">${Lg('Primera tarjeta del partido', 'First card of the match')} (${casaJ}): ${fc.map(([n, c]) => `${esc(n === 'Home' ? nom(p.l) : n === 'Away' ? nom(p.v) : Lg('ninguna', 'none'))} <b>${nf(c, 2)}</b> (${pc(1 / c)})`).join(' · ')}.</p>` : '';
    const metodo = `<div class="fp-lim"><b>${Lg('Cómo se calcula el % AD por jugador', 'How the AD % per player is computed')}</b><p>${Lg(`Con los números de cada jugador en la temporada 2026/27 (todas las competiciones de su club, API-Football): promedio por partido jugado y distribución de Poisson. Es una estimación simple: supone que juega los minutos de siempre y no ajusta por el rival ni por la localía. Solo jugadores con 90 minutos o más. Las cuotas por jugador son de ${casaJ} porque Betano no publica mercados de jugadores en la API; si una cuota no aparece es porque la casa no la ofrece o el nombre no se pudo cruzar sin dudas. ${hayXI ? 'La marca "titular" sale de la alineación confirmada.' : 'Las alineaciones confirmadas llegan cerca de una hora antes del partido.'} No es una recomendación de apuesta.`, `Season 2026/27 per-appearance averages with a Poisson distribution. Simple estimate: assumes usual minutes, no opponent or venue adjustment. Player prices from ${casaJ}. Not betting advice.`)}</p></div>`;
    return `<p class="fp-sub">${Lg('Remates al arco', 'Shots on target')}</p><div class="fp-2c fp-2cw">${arco}</div>${goles}<p class="fp-sub">${Lg('Remates totales', 'Total shots')}</p><div class="fp-2c fp-2cw">${tiros}</div><p class="fp-sub">${Lg('Tarjetas', 'Cards')}</p><div class="fp-2c">${tarj}</div><section class="pan">${primera}${metodo}${fuenteAF(f)}</section>`;
  }
  N.jugadores = (p) => {
    const f = af(p), pre = f && Array.isArray(f.plantel) && f.plantel.length ? ok(() => jugPre(p, f)) : '';
    if (f && Array.isArray(f.jug) && f.jug.length) {
      return f.jug.map((t) => sec(esc(t.eq), `<div class="scroll"><table class="t fp-jt"><thead><tr><th>#</th><th>${Lg('Jugador', 'Player')}</th><th>${Lg('Pos.', 'Pos.')}</th><th>Min</th><th>${Lg('Nota', 'Rating')}</th><th>G</th><th>A</th><th>${Lg('Rem.', 'Shots')}</th><th>${Lg('Pases', 'Passes')}</th><th>%</th></tr></thead><tbody>
        ${t.j.filter((j) => j[3] > 0).map((j) => `<tr><td>${esc(j[1] ?? '')}</td><td class="fp-jn">${esc(j[0])}</td><td>${esc(j[2] || '')}</td><td>${esc(j[3] ?? '')}</td><td>${j[4] ? esc(j[4]) : '—'}</td><td>${esc(j[5] ?? 0)}</td><td>${esc(j[6] ?? 0)}</td><td>${esc(j[7] ?? 0)}</td><td>${esc(j[8] ?? 0)}</td><td>${j[9] != null ? esc(j[9]) : '—'}</td></tr>`).join('')}</tbody></table></div>`)).join('') + `<section class="pan">${fuenteAF(f)}<p class="nota">${Lg('La nota es la calificación del proveedor, no de AnalyticData.', 'Rating is the provider\'s, not AnalyticData\'s.')}</p></section>` + (pre ? `<details class="fp-mas"><summary>${Lg('Datos de la temporada antes del partido', 'Pre-match season data')}</summary>${pre}</details>` : '');
    }
    if (pre) return pre;
    return sec(Lg('Jugadores', 'Players'), pend(Lg('Las estadísticas individuales (minutos, goles, asistencias, remates, pases, duelos, tarjetas, atajadas) llegan cuando termina el partido. El rendimiento reciente de cada jugador sale del banco histórico.', 'Individual stats arrive after the match.'), '/fixtures/players', Lg('al terminar', 'after full time')));
  };
  N.alineaciones = (p) => {
    const f = af(p);
    if (f && Array.isArray(f.alin) && f.alin.length === 2) {
      const POS = {G: Lg('Arquero', 'GK'), D: Lg('Defensor', 'DEF'), M: Lg('Mediocampista', 'MID'), F: Lg('Delantero', 'FWD')};
      const li = (j) => `<li><span class="fp-n">${esc(j[0] ?? '–')}</span><span>${esc(j[1] || '')}</span><small>${esc(POS[j[2]] || j[2] || '')}</small></li>`;
      return `<div class="fp-2c">${f.alin.map((a) => sec(`${a.logo ? `<img class="crest sm" src="${esc(a.logo)}" alt="" width="20" height="20" loading="lazy" onerror="this.remove()">` : ''}${esc(a.eq)}`, `<p class="nota">${Lg('Esquema', 'Formation')} <b>${esc(a.form || 's/d')}</b> · DT ${esc(a.dt || 's/d')}</p><ol class="fp-xi">${a.xi.map(li).join('')}</ol><details class="fp-sup"><summary>${Lg('Suplentes', 'Bench')} (${a.sup.length})</summary><ol class="fp-xi">${a.sup.map(li).join('')}</ol></details>`)).join('')}</div>` + `<section class="pan">${fuenteAF(f)}</section>`;
    }
    const cuando = p.f ? Lg(`Se publican alrededor de una hora antes del partido (cerca de las ${hora(new Date(Date.parse(p.f) - 3600e3).toISOString())}) y aparecen acá solas.`, 'Published about an hour before kickoff.') : '';
    return sec(Lg('Alineaciones', 'Line-ups'), pend(Lg('Todavía no están las alineaciones confirmadas. ', 'Confirmed line-ups not available yet. ') + cuando, '/fixtures/lineups', ''));
  };
  const MOT = {Injury: 'Lesión', Suspended: 'Suspendido', 'Red Card': 'Expulsión', 'Yellow Cards': 'Acumulación de amarillas', Illness: 'Enfermedad', Knock: 'Golpe', Inactive: 'Inactivo', 'Coach\'s decision': 'Decisión técnica', 'Lack of fitness': 'Falta de ritmo', Rest: 'Descanso'};
  const PARTE = {Knee: 'rodilla', Muscle: 'muscular', Calf: 'gemelo', Ankle: 'tobillo', Hamstring: 'isquiotibiales', Groin: 'ingle', Thigh: 'muslo', Foot: 'pie', Back: 'espalda', Hip: 'cadera', Shoulder: 'hombro', Head: 'cabeza', Achilles: 'tendón de Aquiles', Hand: 'mano', Wrist: 'muñeca', Toe: 'dedo del pie', Leg: 'pierna', Adductor: 'aductor', Abdominal: 'abdominal', Ligament: 'ligamentos', Shin: 'tibia', Heel: 'talón', Rib: 'costilla', Concussion: 'conmoción'};
  function motivo(t) {
    if (!t) return ''; if (en()) return t; if (MOT[t]) return MOT[t];
    const m = String(t).match(/^([A-Za-z]+) Injury(.*)$/); if (m && PARTE[m[1]]) return `Lesión: ${PARTE[m[1]]}${m[2] ? ' (' + m[2].replace(/^\s*-\s*/, '') + ')' : ''}`;
    return t;
  }
  N.lesiones = (p) => {
    const f = af(p);
    if (f && Array.isArray(f.bajas)) {
      const eqs = [f.l, f.v], TB = {'Missing Fixture': Lg('Baja', 'Out'), Questionable: Lg('Duda', 'Doubtful')};
      return `<div class="fp-2c">${eqs.map((eq, i) => { const B = f.bajas.filter((b) => b.eq === eq);
        return sec(`${escudo(i ? p.v : p.l)}${esc(eq)}`, B.length ? `<ul class="fp-bj">${B.map((b) => `<li><b>${esc(b.jug)}</b><span class="tag ${b.tipo === 'Questionable' ? 'am' : 'no'}">${esc(TB[b.tipo] || b.tipo || '')}</span><small>${esc(motivo(b.motivo))}</small></li>`).join('')}</ul>` : `<p class="nota">${Lg('El proveedor no informa bajas para este equipo.', 'The provider reports no absences for this team.')}</p>`); }).join('')}</div><section class="pan">${fuenteAF(f)}<p class="nota">${Lg('Datos de salud: solo lo que publica el proveedor; no se agregan rumores ni opiniones.', 'Health data: only what the provider publishes.')}</p></section>`;
    }
    return sec(Lg('Lesiones y suspensiones', 'Injuries and suspensions'), pend(Lg('Todavía no hay bajas cargadas para este partido.', 'No absences loaded yet.'), '/injuries', Lg('cada 3 h antes del partido', 'every 3 h before kickoff')));
  };
  N.forma = (p) => ok(() => O.forma(p)) + ok(() => O.comparativa(p)) + ok(() => O.clasificacion(p));
  N.contexto = (p) => {
    const ant = (id) => S.P.filter((q) => (q.l === id || q.v === id) && q.id !== p.id && Date.parse(q.f) < Date.parse(p.f) && q.gl != null).sort((a, b) => Date.parse(b.f) - Date.parse(a.f));
    const sig = (id) => S.P.filter((q) => (q.l === id || q.v === id) && q.id !== p.id && Date.parse(q.f) > Date.parse(p.f)).sort((a, b) => Date.parse(a.f) - Date.parse(b.f));
    const dias = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5;
    const fila = (id) => { const A0 = ant(id), u = A0[0], s = sig(id)[0], n14 = A0.filter((q) => dias(q.f, p.f) <= 14).length, n30 = A0.filter((q) => dias(q.f, p.f) <= 30).length;
      return `<tr><td class="fp-eqc">${escudo(id)}${nom(id)}</td><td>${u ? `<b>${nf(dias(u.f, p.f), 1)}</b><small>${fechaC(u.f)}</small>` : '—'}</td><td>${n14}</td><td>${n30}</td><td>${s ? `<b>${nf(dias(p.f, s.f), 1)}</b><small>${fechaC(s.f)}</small>` : '—'}</td></tr>`; };
    const tabla = `<div class="scroll"><table class="t fp-ctx"><thead><tr><th>${Lg('Equipo', 'Team')}</th><th>${Lg('Días de descanso', 'Rest days')}</th><th>${Lg('Partidos en 14 días', 'Matches in 14 days')}</th><th>${Lg('En 30 días', 'In 30 days')}</th><th>${Lg('Días hasta el próximo', 'Days to next')}</th></tr></thead><tbody>${fila(p.l)}${fila(p.v)}</tbody></table></div>
      <p class="nota">${Lg('Calculado con los partidos de nuestra base (football-data.org y API-Football). Si un equipo jugó una copa que no está en la base, el descanso real puede ser menor. El modelo todavía no pondera el descanso: se muestra como contexto, sin porcentaje inventado.', 'Computed from matches in our base. Rest is shown as context; the model does not weight it yet.')}</p>`;
    return sec(Lg('Descanso y calendario', 'Rest and schedule'), tabla, ` <span class="tag">${Lg('dato derivado', 'derived data')}</span>`) + ok(() => O.clasificacion(p))
      + sec(Lg('Cambios de entrenador, viaje y clima', 'Coach changes, travel and weather'), pend(Lg('Cambios de DT y contexto competitivo se suman con el banco histórico. Lo táctico de AD Tactical entra solo como contexto con evidencia, nunca como dato estadístico.', 'Coach changes and competitive context come with the historical bank.'), '/coachs', ''));
  };
  N.vivo = (p) => {
    const f = af(p), EVT = {'Normal Goal': Lg('Gol', 'Goal'), 'Own Goal': Lg('Gol en contra', 'Own goal'), Penalty: Lg('Gol de penal', 'Penalty goal'), 'Missed Penalty': Lg('Penal errado', 'Missed penalty'), 'Yellow Card': Lg('Amarilla', 'Yellow'), 'Red Card': Lg('Roja', 'Red'), 'Second Yellow card': Lg('Doble amarilla', 'Second yellow')};
    const ev = f && Array.isArray(f.ev) ? f.ev.filter((e) => ['Goal', 'Card', 'Var', 'subst'].includes(e[3])) : [];
    const evH = ev.length ? sec(Lg('Eventos del partido', 'Match events'), `<ol class="fp-ev">${ev.map((e) => `<li class="${e[2] === f.l ? 'l' : 'v'}"><b>${esc(e[0])}'${e[1] ? '+' + esc(e[1]) : ''}</b> ${e[3] === 'subst' ? Lg(`Cambio: entra ${esc(e[6] || '')}, sale ${esc(e[5] || '')}`, `Sub: ${esc(e[6] || '')} for ${esc(e[5] || '')}`) : `${esc(EVT[e[4]] || e[4] || e[3])} · ${esc(e[5] || '')}`}<small>${esc(e[2])}</small></li>`).join('')}</ol>${fuenteAF(f)}`) : '';
    return ok(() => O.vivo(p)) + evH;
  };
  N.historico = (p) => {
    const C = A.cumplimiento, m = p.m;
    let val = '';
    if (C && m) {
      let falta = false;
      const fil = [[Lg('Gana', 'Win') + ' ' + nom(p.l), m.p1], [Lg('Empate', 'Draw'), m.px], [Lg('Gana', 'Win') + ' ' + nom(p.v), m.p2]].map(([t, pr]) => {
        const u = C.banda(pr); if (!u) falta = true;
        return `<li class="fp-vi"><div class="fp-vt"><span>${t}</span><b>${pc(pr)}</b><small>${Lg('AD hoy', 'AD today')}</small></div>${u ? `<div class="fp-vd"><p>${Lg(`Cuando AD dijo entre <b>${nf(u.de, 0)} y ${nf(u.ha, 0)} %</b>, hubo <b>${nf(u.n, 0)}</b> casos y se cumplieron <b>${nf(u.k, 0)}</b>: <b class="cy">${pc(u.real)}</b> de verdad`, `When AD said ${nf(u.de, 0)}–${nf(u.ha, 0)}%, ${nf(u.n, 0)} cases, ${nf(u.k, 0)} happened: ${pc(u.real)}`)} <small>(${Lg('IC 95 %', '95% CI')} ${pc(u.ic && u.ic[0], 0)}–${pc(u.ic && u.ic[1], 0)})</small>.</p>${u.dentro ? `<span class="tag ok">${Lg('dentro del margen', 'within margin')}</span>` : `<span class="tag am">${u.dev < 0 ? Lg('AD fue optimista en este tramo', 'AD optimistic in this band') : Lg('AD fue prudente en este tramo', 'AD cautious in this band')}</span>`}${u.chica ? ` <span class="tag">${Lg('muestra chica', 'small sample')}</span>` : ''}</div>` : `<div class="fp-vd"><p class="nota">${Lg('Cargando la validación…', 'Loading validation…')}</p></div>`}</li>`; }).join('');
      val = sec(Lg('¿Cuántas veces se cumplió un % parecido?', 'How often did a similar % come true?'), `<ul class="fp-vl">${fil}</ul>
        <p class="nota">${Lg('Validación cronológica fuera de muestra del modelo 1X2 (partidos que el modelo no vio al calibrarse). Un tramo con pocos casos todavía puede moverse mucho. Córners, tarjetas y goles por línea: sin registro propio todavía (s/d). Las predicciones previas se congelan antes del partido y nunca se corrigen después.', 'Out-of-sample chronological validation of the 1X2 model.')}</p>`, ` <span class="tag">${Lg('validación', 'validation')}</span>`);
      if (!falta) N.historico.reint = 0;
      if (falta && (N.historico.reint = (N.historico.reint || 0) + 1) < 8) setTimeout(() => { if (/^#partido/.test(location.hash) && S.ui.tab === 'historico') A.rerender(); }, 700);
    }
    return val + ok(() => O.historico(p));
  };

  /* ---------- lista de 14 pestañas (en el mismo arreglo que usa app.js) ---------- */
  const NUEVAS = [['general', Lg('Resumen', 'Summary'), 'bars'], ['probabilidades', Lg('Probabilidades', 'Probabilities'), 'target'], ['estadisticas', Lg('Goles', 'Goals'), 'ball'], ['corners', Lg('Córners', 'Corners'), 'flag'],
    ['tarjetas', Lg('Tarjetas', 'Cards'), 'card'], ['remates', Lg('Remates', 'Shots'), 'fire'], ['jugadores', Lg('Jugadores', 'Players'), 'people'], ['alineaciones', Lg('Alineaciones', 'Line-ups'), 'grid'],
    ['lesiones', Lg('Lesiones', 'Injuries'), 'info'], ['forma', Lg('Historial', 'Form'), 'trend'], ['h2h', Lg('Enfrentamientos', 'Head to head'), 'history'], ['contexto', Lg('Contexto', 'Context'), 'compare'],
    ['vivo', Lg('En vivo', 'Live'), 'play'], ['historico', Lg('Validación', 'Validation'), 'check']];
  const VIEJA = {comparativa: 'forma', clasificacion: 'contexto', mercado: 'probabilidades'};
  for (const k of Object.keys(N)) { const prev = T0[k]; T0[k] = N[k]; if (prev) T0[k].anterior = prev; }

  const vP = A.V.partido;
  A.V.partido = (arg, ...r) => {
    const [id, tb] = String(arg).split('/');
    if (tb && VIEJA[tb]) arg = [id, VIEJA[tb]].concat(String(arg).split('/').slice(2)).join('/');
    if (VIEJA[S.ui.tab]) S.ui.tab = VIEJA[S.ui.tab];
    try { if (A.cumplimiento) A.cumplimiento.banda(0.5); } catch (e) { /* precarga de la validación */ }
    let h = vP(arg, ...r);
    /* la pestaña activa queda a la vista en la barra (celular) */
    requestAnimationFrame(() => { const b = document.querySelector('#app .tabs [aria-selected="true"]'); if (b && b.scrollIntoView) b.scrollIntoView({block: 'nearest', inline: 'center'}); });
    /* app.js arma la barra con sus 10 pestañas: se reemplaza por la de 14 (el contenido sale del mismo objeto TAB) */
    const i0 = h.indexOf('<div class="tabs" role="tablist"'), i1 = i0 >= 0 ? h.indexOf('</div>', i0) : -1;
    if (i0 < 0 || i1 < 0) return h;
    const t = T0[S.ui.tab] ? S.ui.tab : 'general', ic = A.CP.ic || (() => '');
    const barra = `<div class="tabs fp-tabs" role="tablist" aria-label="${Lg('Secciones del partido', 'Match sections')}">${NUEVAS.map(([k, n, i]) => `<button role="tab" data-tab="${k}" aria-selected="${t === k}">${ic(i, 16)} ${n}</button>`).join('')}</div>`;
    return h.slice(0, i0) + barra + h.slice(i1 + 6);
  };
  /* el botón "sumar al Simulador" de Córners y Tarjetas abre Mi análisis en esa solapa */
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-fp-sim]'); if (!b) return;
    S.ui.bjTab = Object.assign({}, S.ui.bjTab, {[String(b.dataset.bjir)]: b.dataset.fpSim});
  }, true);
  A.fichaPartido = {N, NUEVAS, af};
})();
