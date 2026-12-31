/* BOLETA DESDE CAPTURA (FAVIO, 8-dic-2026 11:15 ART): "no tenemos que cargar el partido manualmente, tenemos que cargar una imagen…
   y que eso nos demuestre una probabilidad de acierto en base a nuestra base de datos".
   1) Lee la captura de la boleta (Betano, bet365, etc.): partidos, selecciones, cuotas, importe.
      Lector: Claude con la cuenta de quien mira (visor de Claude) o la función "leer-boleta" de Supabase (web pública).
   2) Muestra lo detectado para corregir: partido de nuestra base, acontecimiento y cuota de cada selección.
   3) Calcula con el motor de Mi análisis (ADX.jugada.sels, sin duplicar cálculos): % AD de cada selección, conjunta por partido
      (con la relación real entre selecciones del mismo partido) y total de la boleta. Compara con el % de la casa (1/cuota).
   4) Recién al confirmar la agrega a Mi banca con el formulario de banca.js (pasa por los límites de plan.js y banca-control.js).
   La imagen no se guarda. No se leen saldos, usuarios ni códigos de la boleta. Sin sugerencias de importes. */
(function () {
  'use strict';
  const A = window.ADX;
  if (!A || !A.V || !A.S) return;
  const {S, esc} = A;
  const Lg = (es, en) => (S.cfg.lang === 'en' ? en : es);
  const LOC = () => (S.cfg.lang === 'en' ? 'en-US' : 'es-AR');
  const nf = (x, d = 0) => (x == null || !isFinite(x) ? '—' : Number(x).toLocaleString(LOC(), {maximumFractionDigits: d, minimumFractionDigits: d}));
  const P1 = (x) => (x == null ? Lg('s/d', 'n/a') : x > 0 && x < 0.001 ? '<0,1%' : nf(100 * x, 1) + '%');
  const U = S.ui;
  const hoyL = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const DIA = 864e5;

  /* ---------- lectores ---------- */
  let IA = null, IAL = null;
  (async () => { try { const s = await window.claude?.use?.('sample'); if (!s) return; const lim = await s.limits().catch(() => null); if (lim && lim.images) { IA = s; IAL = lim.images; if (/^#(cuenta|banca)/.test(location.hash)) A.rerender(); } } catch (e) { IA = null; } })();
  const CFG = () => window.AD_CUENTAS_CONFIG || null;
  const conCuenta = () => !!(A.cuenta && A.cuenta.estado && A.cuenta.estado() === 'listo' && A.cuenta.sesion && A.cuenta.sesion());
  const hayLector = () => true;   /* siempre: lector gratis en el dispositivo si no hay Claude */
  const MAXB = 5 * 1024 * 1024, MAXN = 3;

  /* gramática de acontecimientos: la misma de Mi análisis (jugada.js) */
  const GRAM = `Códigos válidos (campo|código). L = equipo local (el primero de la boleta), V = visitante:
- k|0 gana el local · k|1 empate · k|2 gana el visitante · k|3 doble oportunidad 1X · k|4 doble oportunidad 12 · k|5 doble oportunidad X2
- g|T:o:2.5 más de 2,5 goles en el partido · g|T:u:2.5 menos de 2,5 (cualquier línea .5)
- g|btts ambos equipos marcan: sí · g|nbtts ambos marcan: no
- g|H1:o:0.5 más de 0,5 goles en el 1.er tiempo (H1:u:… menos) · g|H2:o:1.5 goles del 2.º tiempo
- g|R1:1 / g|R1:X / g|R1:2 resultado del 1.er tiempo · g|R2:1 / R2:X / R2:2 resultado del 2.º tiempo (solo goles del 2.º)
- g|L:o:1.5 el local hace más de 1,5 goles (L:u:… menos) · g|V:o:0.5 el visitante hace más de 0,5
- g|L:e:2&V:e:1 resultado exacto 2-1 (local-visitante)
- co|o:9.5 más de 9,5 córners totales (co|u:… menos) · c1|o:4.5 córners 1.er tiempo · c2|o:4.5 córners 2.º tiempo
- am|o:4.5 más de 4,5 tarjetas totales (am|u:… menos)
- null si no es ninguno de estos (jugadores, hándicap asiático, minutos, etc.)
Si una selección junta dos cosas (por ejemplo "Local y más de 1,5 goles"), uní los códigos con " + " (k|0 + g|T:o:1.5).`;
  const PROMPT = `Sos un lector de capturas de boletas de apuestas deportivas de fútbol (Betano, bet365, Codere, etc.). Pueden venir varias capturas de la MISMA boleta.
Extraé la boleta en JSON. Reglas:
- Cada partido con su local y visitante tal como figuran (el primero es el local) y todas sus selecciones con la cuota de cada una.
- Cuotas en formato decimal (1,85 = 1.85). Si están en americano o fraccional, convertilas.
- "importe" = lo apostado en la boleta (número, sin símbolo). "cuota_total" = la cuota total de la boleta si se ve. "estado" = pendiente, ganada o perdida si la boleta lo muestra; si no, null.
- No inventes nada: lo que no se lee con seguridad va como null.
- NO transcribas saldos de la cuenta, nombres de usuario, códigos ni números de la boleta, ni la marca de la casa.
- Si la imagen no es una boleta de fútbol, poné "es_boleta": false.
${GRAM}
Respondé SOLO con este JSON: {"es_boleta": true, "partidos": [{"local": "…", "visitante": "…", "fecha": "AAAA-MM-DD o null", "competicion": "… o null", "selecciones": [{"texto": "mercado: selección, como figura", "codigo": "k|0 o null", "cuota": 1.85}]}], "cuota_total": 4.2, "importe": 1000, "estado": null}`;
  const ERR = (c) => ({not_granted: Lg('No se dio permiso para usar Claude. Podés cargar la boleta a mano.', 'Permission to use Claude was not given.'), rate_limited: Lg('Demasiadas lecturas seguidas. Probá en un rato.', 'Too many reads. Try later.'), image_rejected: Lg('La imagen no se pudo abrir (formato o tamaño, hasta 5 MB).', 'The image could not be opened.'), cancelled: Lg('Lectura cancelada.', 'Reading cancelled.'), invalid_json: Lg('No se pudo leer la captura. Probá con una más nítida.', 'Could not read the screenshot.'), empty_completion: Lg('No se pudo leer la captura. Probá con una más nítida.', 'Could not read the screenshot.'), refused: Lg('No se pudo leer esta imagen.', 'This image could not be read.'),
    ocr_carga: Lg('No se pudo descargar el lector de texto (hace falta internet la primera vez). Probá de nuevo o cargala a mano.', 'Could not load the text reader.'), sin_funcion: Lg('En la web pública el lector de capturas todavía no está activado. Mientras tanto podés leer la boleta en la versión de Claude de AnalyticData o cargarla a mano.', 'The screenshot reader is not enabled on the public site yet.'), sin_cuenta: Lg('Para leer capturas en la web pública tenés que ingresar con tu cuenta.', 'Log in to read screenshots on the public site.'), cupo: Lg('Llegaste al máximo de lecturas de hoy. Mañana se renueva.', 'Daily read limit reached.')}[c] || Lg('No se pudo leer la captura. Probá de nuevo o cargala a mano.', 'Could not read the screenshot.'));
  const b64 = (f) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => mal(r.error); r.readAsDataURL(f); });
  async function leerServidor(fs) {
    const cfg = CFG(); if (!cfg) throw {code: 'sin_funcion'};
    const tk = A.cuenta.token ? await A.cuenta.token() : null; if (!tk) throw {code: 'sin_cuenta'};
    const imagenes = await Promise.all(fs.map(async (f) => ({tipo: f.type, datos: await b64(f)})));
    const r = await fetch(cfg.url + '/functions/v1/leer-boleta', {method: 'POST', signal: ctl && ctl.signal, headers: {apikey: cfg.clave, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'}, body: JSON.stringify({imagenes})});
    if (r.status === 404) throw {code: 'sin_funcion'};
    if (r.status === 429) throw {code: 'cupo'};
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.ok) throw {code: (j && j.error) || 'x'};
    return j.boleta;
  }

  /* ---------- lector GRATIS en el dispositivo (FAVIO 9-dic: sin IA paga): Tesseract.js lee el texto de la captura en el navegador
     y se arma la boleta buscando en ese texto los partidos de nuestra base y los mercados conocidos. La imagen no sale del dispositivo
     (solo se descargan el programa y el idioma desde jsDelivr la primera vez). Todo se revisa y se corrige antes de confirmar. */
  const TESS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  let tessP = null;
  const cargaTess = () => tessP || (tessP = new Promise((ok, mal) => { if (window.Tesseract) return ok(window.Tesseract); const sc = document.createElement('script'); sc.src = TESS; sc.async = true; sc.onload = () => ok(window.Tesseract); sc.onerror = () => { tessP = null; mal({code: 'ocr_carga'}); }; document.head.appendChild(sc); }));
  /* agranda y pasa a gris con contraste: el texto chico de las boletas se lee mejor */
  const prepImg = (f) => new Promise((ok) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { try { const k = Math.min(2, 2400 / Math.max(im.width, im.height)) || 1, c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height), a = d.data; let s0 = 0; for (let i = 0; i < a.length; i += 4) s0 += 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]; const osc = s0 / (a.length / 4) < 128; for (let i = 0; i < a.length; i += 4) { let g = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]; if (osc) g = 255 - g; g = g < 150 ? Math.max(0, g - 40) : 255; a[i] = a[i + 1] = a[i + 2] = g; } x.putImageData(d, 0, 0); URL.revokeObjectURL(u); ok(c); } catch (e) { ok(f); } }; im.onerror = () => ok(f); im.src = u; });
  const sinAc = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const CUOTA = /(?:^|[\s(])(\d{1,3}[.,]\d{1,3})(?=$|[\s)])/g;
  function textoABoleta(txt) {
    const lin = String(txt || '').split(/\n+/).map((x) => x.trim()).filter(Boolean), low = lin.map(sinAc);
    /* 1) partidos de nuestra base (de 2 días atrás a 12 adelante) cuyos dos equipos aparecen en el texto */
    const tiene = (i, id) => { const e = S.E && S.E[id]; if (!e) return false; return [e.n, e.s].filter(Boolean).some((n) => { const T = tok(n); return T.length && T.every((w) => low[i].includes(w)) && sim(lin[i], n) >= 0.5; }); };
    const ahora = Date.now(), hits = [];
    for (const p of S.P || []) { const t = Date.parse(p.f); if (!(t > ahora - 2 * DIA && t < ahora + 12 * DIA)) continue;
      const IL = [], IV = []; for (let i = 0; i < lin.length; i++) { if (tiene(i, p.l)) IL.push(i); if (tiene(i, p.v)) IV.push(i); }
      let best = null; for (const il of IL) for (const iv of IV) { const d = Math.abs(il - iv); if (d && d <= 3 && (!best || d < best.d || (d === best.d && il < iv && !(best.il < best.iv)))) best = {d, il, iv}; }
      if (best) hits.push({p, i0: Math.min(best.il, best.iv), i1: Math.max(best.il, best.iv)}); }
    hits.sort((a, b) => a.i0 - b.i0);
    const usados = new Set(), H = hits.filter((h) => { if (usados.has(h.i0)) return false; usados.add(h.i0); usados.add(h.i1); return true; });
    if (!H.length) return {es_boleta: false, texto: lin.slice(0, 40)};
    /* 2) cada partido se lleva las líneas entre el partido anterior y el suyo (en Betano la selección va arriba de los equipos) */
    const enEq = (i) => H.some((h) => i >= h.i0 && i <= h.i1);
    const dueno = (i) => { const sig = H.find((h) => h.i0 === i + 2); if (sig) return sig; let ant = null; for (const h of H) if (h.i1 < i) ant = h; return ant || H[0]; };
    const partidos = H.map((h, j) => {
      const nl = nomEq(h.p.l), nv = nomEq(h.p.v), sels = [];
      for (let i = 0; i < lin.length; i++) {
        if (enEq(i) || dueno(i) !== h) continue;
        const t = low[i], nx = low[i + 1] || '', ctx = t + ' ' + nx, cu = [...lin[i].replace(/(m[aá]s|menos)( de)? \d{1,2}[.,]5/i, ' ').matchAll(CUOTA)].map((m) => Number(m[1].replace(',', '.'))).filter((v) => v > 1 && v < 1000);
        let cod = null; const mm = t.match(/(mas|menos)(?: de)? (\d{1,2})[.,]5/);
        if (mm) { const ou = mm[1] === 'mas' ? 'o' : 'u', n = mm[2] + '.5', ladoL = tok(nl).some((w) => nx.includes(w)), ladoV = tok(nv).some((w) => nx.includes(w)), lado = ladoL && !ladoV ? 'L' : ladoV && !ladoL ? 'V' : '';
          if (/esquina|corner/.test(ctx)) cod = lado ? `${lado === 'L' ? 'cl' : 'cv'}|${ou}:${n}` : `co|${ou}:${n}`;
          else if (/tarjet/.test(ctx)) cod = lado ? `${lado === 'L' ? 'yl' : 'yv'}|${ou}:${n}` : `am|${ou}:${n}`;
          else if (/1(er|°|º)? ?(tiempo|mitad)|primer/.test(ctx)) cod = `g|H1:${ou}:${n}`; else cod = lado ? `g|${lado}:${ou}:${n}` : `g|T:${ou}:${n}`; }
        else if (/ambos/.test(ctx) && /\bsi\b/.test(t)) cod = 'g|btts';
        else if (/ambos/.test(ctx) && /\bno\b/.test(t)) cod = 'g|nbtts';
        else if (/empate/.test(t) && !/doble/.test(ctx)) cod = 'k|1';
        else if (/doble|o empate/.test(ctx) && (tok(nl).some((w) => t.includes(w)) || /\b1x\b/.test(t))) cod = 'k|3';
        else if (/doble|o empate/.test(ctx) && (tok(nv).some((w) => t.includes(w)) || /\bx2\b/.test(t))) cod = 'k|5';
        else if (/resultado|ganador|1x2/.test(nx + ' ' + t) && tok(nl).some((w) => t.includes(w))) cod = 'k|0';
        else if (/resultado|ganador|1x2/.test(nx + ' ' + t) && tok(nv).some((w) => t.includes(w))) cod = 'k|2';
        if (cod) sels.push({texto: (lin[i] + (lin[i + 1] && !CUOTA.test(lin[i + 1]) ? ' · ' + lin[i + 1] : '')).slice(0, 90), codigo: cod, cuota: cu[0] || null});
        CUOTA.lastIndex = 0;
      }
      /* cuota suelta en la línea del equipo (Betano la pone a la derecha) */
      if (sels.length === 1 && !sels[0].cuota) { for (let i = Math.max(0, h.i0 - 3); i <= h.i1; i++) { const c = [...lin[i].matchAll(CUOTA)].map((m) => Number(m[1].replace(',', '.'))).filter((v) => v > 1 && v < 1000); if (c.length) { sels[0].cuota = c[0]; break; } } }
      return {local: nomE(h.p.l), visitante: nomE(h.p.v), fecha: new Date(h.p.f).toISOString().slice(0, 10), competicion: null, selecciones: sels.length ? sels : [{texto: Lg('Selección no reconocida: elegila abajo', 'Selection not recognised'), codigo: null, cuota: null}]};
    });
    const tot = low.findIndex((t) => /combinada|cuota total|cuotas totales/.test(t)); let cuota_total = null;
    if (tot >= 0) { const c = [...lin[tot].matchAll(CUOTA)].map((m) => Number(m[1].replace(',', '.'))).filter((v) => v > 1); cuota_total = c.length ? c[c.length - 1] : null; }
    /* importe apostado (9-dic): "Importe", "Apuesta", "Monto" o "Stake" seguido de un número; formato argentino 1.000,50 o inglés 1,000.50 */
    const montoN = (t) => { let x = String(t).replace(/[^\d.,]/g, ''); if (!x) return null; if (/,\d{1,2}$/.test(x)) x = x.replace(/\./g, '').replace(',', '.'); else if (/\.\d{3}$/.test(x) || /,\d{3}$/.test(x)) x = x.replace(/[.,]/g, ''); else x = x.replace(/,/g, ''); const v = Number(x); return v > 0 && v < 1e8 ? v : null; };
    let importe = null;
    for (let i = 0; i < low.length && importe == null; i++) { const m = /(importe|apuesta total|apuesta|monto|stake)\b[^\d]{0,12}([\d][\d.,]*)/.exec(low[i]); if (m && !/ganancia|pago|retorno|posible/.test(low[i])) importe = montoN(m[2]); }
    let estado = null; if (low.some((t) => /\bganada\b|\bganaste\b/.test(t))) estado = 'ganada'; else if (low.some((t) => /\bperdida\b|\bperdiste\b/.test(t))) estado = 'perdida';
    return {es_boleta: true, partidos, cuota_total, importe, estado, ocr: true};
  }
  async function leerOCR(fs) {
    const T = await cargaTess(); if (!T) throw {code: 'ocr_carga'};
    let txt = ''; for (const f of fs) { const img = await prepImg(f); const r = await T.recognize(img, 'spa+eng'); txt += '\n' + ((r && r.data && r.data.text) || ''); }
    return textoABoleta(txt);
  }
  let ctl = null;
  async function leer(files, sumar) {
    let fs = [...files].filter((f) => /^image\//.test(f.type));
    if (IA && IAL) fs = fs.filter((f) => (!IAL.mediaTypes || IAL.mediaTypes.includes(f.type)) && f.size <= IAL.maxInputBytes).slice(0, Math.min(MAXN, IAL.maxCount || MAXN));
    else fs = fs.filter((f) => f.size <= MAXB).slice(0, MAXN);
    if (!fs.length) { U.bol = {est: 'err', msg: ERR('image_rejected')}; A.rerender(); return; }
    const previa = sumar && U.bol && U.bol.est === 'rev' && U.bol.d ? U.bol.d : null;
    ctl = new AbortController(); U.bol = {est: 'lee', n: fs.length, previa}; A.rerender();
    try {
      const r = IA ? await IA.json(PROMPT, {images: fs, signal: ctl.signal}) : await leerOCR(fs);
      if (previa && r && r.es_boleta !== false && Array.isArray(r.partidos) && r.partidos.length) { r._n = fs.length; U.bol = {est: 'rev', d: fusionar(previa, r), aviso: Lg('Sumé la otra captura a esta boleta. Lo que se repetía en el corte quedó una sola vez.', 'Added the other screenshot to this slip; repeated picks kept once.')}; }
      else if (previa) U.bol = {est: 'rev', d: previa, aviso: Lg('En esa captura no encontré partidos de nuestra base. La boleta quedó como estaba.', 'No matches from our base in that screenshot; slip unchanged.')};
      else if (!r || r.es_boleta === false || !Array.isArray(r.partidos) || !r.partidos.length) U.bol = {est: 'err', msg: r && r.texto ? Lg('Leí el texto de la captura pero no encontré partidos de los próximos días de nuestra base. Probá con una captura más cerca de la boleta (que se vean los dos equipos) o cargala a mano.', 'Read the text but found no matches from our base.') : Lg('No encontré una boleta de fútbol en la imagen. Probá con otra captura o cargala a mano.', 'No football slip found in the image.')};
      else { U.bol = {est: 'rev', d: preparar(r)}; U.bol.d.capturas = fs.length; }
    } catch (e) { U.bol = previa ? {est: 'rev', d: previa, aviso: e && e.name === 'AbortError' ? ERR('cancelled') : ERR(e && e.code)} : {est: 'err', msg: e && e.name === 'AbortError' ? ERR('cancelled') : ERR(e && e.code)}; }
    ctl = null; A.rerender();
    const el = document.getElementById('bol-rev'); if (el) el.scrollIntoView({block: 'start', behavior: 'auto'});
  }

  /* ---------- partido de nuestra base: comparación de nombres sin acentos ni siglas ---------- */
  const VACIAS = /\b(fc|cf|ac|sc|afc|ssc|fk|sk|as|ss|cd|rc|rcd|ud|sd|ca|club|de|del|la|el|the|calcio|sv|vfb|vfl|tsg|bv|cp|sporting club)\b/g;
  const tok = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(VACIAS, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
  const sim = (a, b) => { const X = tok(a), Y = tok(b); if (!X.length || !Y.length) return 0; let h = 0; for (const w of X) if (Y.some((z) => z === w || (w.length >= 4 && (z.startsWith(w) || w.startsWith(z))))) h++; return h / Math.max(X.length, Y.length); };
  const nomE = (id) => (S.E && S.E[id] && (S.E[id].n || S.E[id].s)) || '?';
  const corto = (id) => (S.E && S.E[id] && (S.E[id].s || S.E[id].n)) || '?';
  const nomEq = (id) => { const e = S.E && S.E[id]; return e ? [e.n, e.s].filter(Boolean).join(' ') : ''; };
  function candidatos(pt) {
    const f0 = pt.fecha && /^\d{4}-\d{2}-\d{2}$/.test(pt.fecha) ? new Date(pt.fecha + 'T12:00:00Z').getTime() : Date.now();
    const out = [];
    for (const p of S.P || []) {
      const t = Date.parse(p.f); if (!(t > f0 - 2 * DIA && t < f0 + 12 * DIA)) continue;
      const d = sim(pt.local, nomEq(p.l)) + sim(pt.visitante, nomEq(p.v)), r = sim(pt.local, nomEq(p.v)) + sim(pt.visitante, nomEq(p.l));
      const s = Math.max(d, r); if (s >= 0.5) out.push({id: p.id, s: s + (p.m && p.m.p1 != null ? 0.05 : 0) - Math.abs(t - f0) / (40 * DIA), inv: r > d});
    }
    return out.sort((a, b) => b.s - a.s).slice(0, 5);
  }
  /* si la boleta tiene el partido al revés que nuestra base, se dan vuelta los códigos (local ↔ visitante) */
  const INV_K = {0: 2, 2: 0, 3: 5, 5: 3, 1: 1, 4: 4};
  function invertir(cod) {
    const [campo, c] = cod.split('|');
    if (campo === 'k') return 'k|' + INV_K[c];
    const SW = {cl: 'cv', cv: 'cl', yl: 'yv', yv: 'yl'}; if (SW[campo]) return SW[campo] + '|' + c;
    if (campo !== 'g') return cod;
    return 'g|' + c.split('&').map((x) => x.replace(/^L:/, '@:').replace(/^V:/, 'L:').replace(/^@:/, 'V:').replace(/^(R[12]):([12])$/, (m, r, w) => r + ':' + (w === '1' ? '2' : '1'))).sort().join('&');
  }
  const VALIDO = /^(k\|[0-5]|g\|(T|H1|H2|L|V):[ou]:\d{1,2}\.5|g\|n?btts|g\|R[12]:[1X2]|g\|L:e:\d&V:e:\d|(co|c1|c2|am|cl|cv|yl|yv)\|[ou]:\d{1,2}\.5)$/;
  const partes = (codigo) => String(codigo || '').split('+').map((s) => s.trim()).filter(Boolean);
  /* BOLETA EN VARIAS CAPTURAS (FAVIO 30-dic): una boleta larga puede venir en dos imágenes y el corte repite partidos o selecciones.
     Se juntan en una sola: el mismo partido (por id de nuestra base o, si no está, por los nombres leídos) va una vez, y la misma
     selección (mismo acontecimiento, o mismo texto si no tiene código) también. Si una copia trae la cuota y la otra no, queda la cuota. */
  const clavePt = (pt) => (pt.id ? 'id:' + pt.id : 'n:' + sinAc(pt.local) + '|' + sinAc(pt.visitante));
  const claveSel = (s) => (s.cods && s.cods.length ? 'c:' + s.cods.slice().sort().join('+') : 't:' + sinAc(s.texto).replace(/\s+/g, ' ').trim());
  function unir(base, nuevos) {
    const out = base.slice();
    for (const pt of nuevos) {
      const k = clavePt(pt), ya = out.find((x) => clavePt(x) === k);
      const lista = ya ? ya.sels : [];
      for (const s of pt.sels || []) {
        if (!s.cods.length && /no reconocida|not recognised/i.test(s.texto) && (ya ? ya.sels.length : lista.length)) continue;
        const o = lista.find((x) => claveSel(x) === claveSel(s));
        if (o) { if (!(o.cuota > 1) && s.cuota > 1) o.cuota = s.cuota; continue; }
        lista.push(s);
      }
      if (ya) { const nr = ya.sels.filter((x) => x.cods.length || !/no reconocida|not recognised/i.test(x.texto)); if (nr.length) ya.sels = nr; }
      else out.push(Object.assign({}, pt, {sels: lista}));
    }
    return out;
  }
  function fusionar(d, r) {
    const n = preparar(r);
    d.partidos = unir(d.partidos, n.partidos);
    if (!d.cuota_total && n.cuota_total) d.cuota_total = n.cuota_total;
    else if (n.partidos.length) d.cuota_total = d.cuota_total && n.cuota_total && n.cuota_total > d.cuota_total ? n.cuota_total : d.cuota_total;
    if (!d.importe && n.importe) d.importe = n.importe;
    if (d.estado === 'pendiente' && n.estado !== 'pendiente') d.estado = n.estado;
    d.capturas = (d.capturas || 1) + (r._n || 1);
    return d;
  }
  function preparar(r) {
    const num = (v) => { const x = Number(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null; };
    const partidos = r.partidos.slice(0, 20).map((pt) => {
      const loc = String(pt.local || '').slice(0, 60), vis = String(pt.visitante || '').slice(0, 60);
      const C = candidatos({local: loc, visitante: vis, fecha: pt.fecha});
      return {local: loc, visitante: vis, comp: String(pt.competicion || '').slice(0, 60), cand: C, id: C[0] ? C[0].id : '', inv: C[0] ? C[0].inv : false,
        sels: (Array.isArray(pt.selecciones) ? pt.selecciones : []).slice(0, 12).map((s) => ({texto: String(s.texto || '').slice(0, 90), cods: partes(s.codigo).filter((c) => VALIDO.test(c)), cuota: num(s.cuota) > 1 ? num(s.cuota) : null}))};
    });
    return {partidos: unir([], partidos), cuota_total: num(r.cuota_total) > 1 ? num(r.cuota_total) : null, importe: num(r.importe) > 0 ? num(r.importe) : null, estado: ['ganada', 'perdida', 'pendiente'].includes(r.estado) ? r.estado : 'pendiente', fecha: hoyL()};
  }

  /* ---------- cálculo con el motor de Mi análisis ---------- */
  function xDe(pt, cods) {
    const p = S.byId && S.byId.get(Number(pt.id)); if (!p) return null;
    const x = {id: p.id, t: `${corto(p.l)} - ${corto(p.v)}`, l: String(p.l), v: String(p.v), k: -1, g: '', co: '', c1: '', c2: '', am: '', cl: '', cv: '', yl: '', yv: '', off: []};
    const L = {g: [], co: [], c1: [], c2: [], am: [], cl: [], cv: [], yl: [], yv: []};
    for (const c0 of cods) { const c = pt.inv ? invertir(c0) : c0; const [campo, cod] = c.split('|'); if (campo === 'k') { if (x.k >= 0 && x.k !== Number(cod)) return {x, choque: true}; x.k = Number(cod); } else L[campo].push(...cod.split('&')); }
    for (const k of Object.keys(L)) x[k] = [...new Set(L[k])].join('&');
    return {x, p};
  }
  function calcular(d) {
    const J = A.jugada; if (!J || !J.sels) return null;
    let total = 1, conTodo = true;
    const res = d.partidos.map((pt) => {
      const conM = (() => { const p = S.byId && S.byId.get(Number(pt.id)); return !!(p && p.m && p.m.p1 != null); })();
      const sel = pt.sels.map((s) => { if (!s.on && s.on !== undefined) return {p: null, off: true}; if (!conM || !s.cods.length) return {p: null}; const z = xDe(pt, s.cods); if (!z || z.choque) return {p: z && z.choque ? 0 : null}; try { return {p: J.sels(z.x).J}; } catch (e) { return {p: null}; } });
      const act = pt.sels.filter((s, i) => s.on !== false);
      let conj = null;
      if (conM && act.length && act.every((s) => s.cods.length)) { const z = xDe(pt, act.flatMap((s) => s.cods)); if (z && z.choque) conj = 0; else if (z) { try { conj = J.sels(z.x).J; } catch (e) { conj = null; } } }
      if (!act.length) { /* partido sin selecciones activas: no cuenta */ } else if (conj == null) conTodo = false; else total *= conj;
      const ind = sel.reduce((a, q) => a * (q.p == null || q.off ? 1 : q.p), 1);
      return {sel, conj, ind, conM};
    });
    const cuotas = d.partidos.flatMap((pt) => pt.sels.filter((s) => s.on !== false).map((s) => s.cuota));
    const cuotaT = d.cuota_total || (cuotas.length && cuotas.every((c) => c > 1) ? cuotas.reduce((a, c) => a * c, 1) : null);
    return {res, total: res.some((r) => r.conj != null) ? total : null, completo: conTodo, cuotaT, casa: cuotaT ? 1 / cuotaT : null};
  }
  /* historial propio en el mismo rango de probabilidad de la casa (Mi banca) */
  function historial(casa) {
    const BK = A.banca; if (!BK || casa == null) return '';
    const M = BK.metricas(BK.leer()); const R = (M.rangos || []).find((r) => { const [a, z] = r.t === '<25%' ? [0, 0.25] : r.t === '>70%' ? [0.7, 1.01] : r.t.replace(/%/g, '').split('–').map((v) => Number(v) / 100); return casa >= a && casa < z; });
    if (!R || !R.n) return `<p class="nota">${Lg('Tu historial en este rango aparece cuando tengas boletas liquidadas con cuotas parecidas.', 'Your history in this range appears once you have settled slips with similar odds.')}</p>`;
    return `<p class="nota">${Lg(`Tu historial con cuotas de este rango (${esc(R.t)}): acertaste ${nf(100 * R.real, 0)} % en ${R.n} ${R.n === 1 ? 'boleta' : 'boletas'} (la casa esperaba ${nf(100 * R.esp, 0)} %).`, `Your history in this range (${esc(R.t)}): ${nf(100 * R.real, 0)}% over ${R.n} slips.`)}</p>`;
  }

  /* marcador exacto en el selector: solo admin y analista interno (el laboratorio de marcadores es privado; FAVIO 21-dic) */
  const esInterno = () => { try { const c = A.cuenta, x = c && c.estado && c.estado() === 'listo' && c.sesion && c.sesion(); return !!(x && ['admin', 'analista_interno'].includes(x.rol)); } catch (e) { return false; } };
  /* ---------- opciones del selector de acontecimiento ---------- */
  function opciones(pt) {
    const p = S.byId && S.byId.get(Number(pt.id)), l = p ? corto(p.l) : pt.local || Lg('Local', 'Home'), v = p ? corto(p.v) : pt.visitante || Lg('Visitante', 'Away');
    const [L0, V0] = pt.inv ? [v, l] : [l, v];   /* los códigos se escriben como figuran en la boleta */
    const ln = (a, b) => { const o = []; for (let x = a; x <= b; x++) o.push(x + 0.5); return o; };
    const g = (pre, t, lin) => { const j = pre.endsWith('|') ? '' : ':'; return lin.flatMap((n) => [[`${pre}${j}o:${n}`, `${t} ${Lg('más de', 'over')} ${nf(n, 1)}`], [`${pre}${j}u:${n}`, `${t} ${Lg('menos de', 'under')} ${nf(n, 1)}`]]); };
    return [
      [Lg('Resultado', 'Result'), [['k|0', `${Lg('Gana', 'Win')} ${L0}`], ['k|1', Lg('Empate', 'Draw')], ['k|2', `${Lg('Gana', 'Win')} ${V0}`], ['k|3', `1X (${L0} ${Lg('o empate', 'or draw')})`], ['k|4', `12 (${Lg('no hay empate', 'no draw')})`], ['k|5', `X2 (${V0} ${Lg('o empate', 'or draw')})`]]],
      [Lg('Goles', 'Goals'), [...g('g|T', Lg('Goles', 'Goals'), ln(0, 5)), ['g|btts', Lg('Ambos marcan: sí', 'BTTS: yes')], ['g|nbtts', Lg('Ambos marcan: no', 'BTTS: no')], ...g('g|H1', Lg('Goles 1.er tiempo', '1st-half goals'), ln(0, 2)), ...g('g|H2', Lg('Goles 2.º tiempo', '2nd-half goals'), ln(0, 3)), ...g('g|L', `${Lg('Goles de', 'Goals')} ${L0}`, ln(0, 3)), ...g('g|V', `${Lg('Goles de', 'Goals')} ${V0}`, ln(0, 3))]],
      [Lg('Tiempos', 'Halves'), [['g|R1:1', `1.er T: ${L0}`], ['g|R1:X', Lg('1.er T: empate', '1st H: draw')], ['g|R1:2', `1.er T: ${V0}`], ['g|R2:1', `2.º T: ${L0}`], ['g|R2:X', Lg('2.º T: empate', '2nd H: draw')], ['g|R2:2', `2.º T: ${V0}`]]],
      ...(esInterno() ? [[Lg('Marcador exacto (solo admin)', 'Exact score (admin only)'), [0, 1, 2, 3, 4, 5, 6].flatMap((h) => [0, 1, 2, 3, 4, 5, 6].map((j) => [`g|L:e:${h}&V:e:${j}`, `${L0} ${h} - ${j} ${V0}`]))]] : []),
      [Lg('Córners y tarjetas', 'Corners and cards'), [...g('co|', Lg('Córners', 'Corners'), ln(6, 12)), ...g('c1|', Lg('Córners 1.er T', '1st-H corners'), ln(2, 5)), ...g('c2|', Lg('Córners 2.º T', '2nd-H corners'), ln(2, 6)), ...g('am|', Lg('Tarjetas', 'Cards'), ln(0, 8)), ...g('cl|', Lg('Córners de', 'Corners') + ' ' + L0, ln(1, 8)), ...g('cv|', Lg('Córners de', 'Corners') + ' ' + V0, ln(1, 8)), ...g('yl|', Lg('Tarjetas de', 'Cards') + ' ' + L0, ln(0, 4)), ...g('yv|', Lg('Tarjetas de', 'Cards') + ' ' + V0, ln(0, 4))]],
    ];
  }
  /* ---------- armar la boleta acá, sin captura (FAVIO 21-dic): partidos de nuestra base con modelo y cuotas disponibles ----------
     Cuotas: las pre-partido que ya guarda API-Football en data/fichas_af.json (la misma fuente que Mi análisis). Si no hay, se escribe a mano. */
  const casaAF = (id) => { try { const ia = A.idApiDeBase && A.idApiDeBase(id), f = ia && A.fichaAF && A.fichaAF(ia); return f && f.cuotas && f.cuotas.m ? f.cuotas : null; } catch (e) { return null; } };
  const claveAF = (cod) => { const [campo, c] = String(cod).split('|'); if (campo !== 'g') return cod; const m = /^(T|H1|L|V):([ou]:\d+\.5)$/.exec(c); if (m) return {T: 'g', H1: 'h1', L: 'gl', V: 'gv'}[m[1]] + '|' + m[2]; return c === 'btts' || c === 'nbtts' ? cod : null; };
  const cuotaDisp = (pt, cod) => { if (!pt.id || pt.inv) return null; const ca = casaAF(pt.id), k = ca && claveAF(cod), c = k && ca.m[k]; return c > 1 ? {c, casa: ca.casa || 'API-Football'} : null; };
  const empezado = (p) => Date.parse(p.f) <= Date.now() || /IN_PLAY|PAUSED|LIVE|FINISHED|AWARDED/.test(p.st || '');
  function disponibles(d) {
    const ya = new Set(d.partidos.map((pt) => String(pt.id))), hasta = Date.now() + 7 * DIA;
    return (S.P || []).filter((p) => p.m && p.m.p1 != null && !empezado(p) && Date.parse(p.f) <= hasta && !ya.has(String(p.id))).sort((a, b) => a.f.localeCompare(b.f));
  }
  function selAgregar(d) {
    const L = disponibles(d); if (!L.length) return `<p class="cv2-sub">${Lg('No hay más partidos con modelo en los próximos 7 días.', 'No more modelled matches in the next 7 days.')}</p>`;
    const dia = (f) => new Date(f).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}), hh = (f) => new Date(f).toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
    const G = new Map(); for (const p of L) { const k = dia(p.f); if (!G.has(k)) G.set(k, []); G.get(k).push(p); }
    const compN = (c) => (A.CP && A.CP.comp ? (A.CP.comp(c) || {}).n : c) || c;
    return `<label class="bol-add"><span>${d.partidos.length ? Lg('Sumar otro partido', 'Add another match') : Lg('Elegí un partido', 'Pick a match')}</span><select data-boladd="1"><option value="">${Lg('Partidos de hoy y los próximos 7 días…', 'Today and next 7 days…')}</option>${[...G].map(([k, ps]) => `<optgroup label="${esc(k)}">${ps.map((p) => `<option value="${p.id}">${hh(p.f)} · ${esc(nomE(p.l))} - ${esc(nomE(p.v))} · ${esc(compN(p.c))}${casaAF(p.id) ? ' · ' + Lg('con cuotas', 'with odds') : ''}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  }
  const textoDe = (pt, cod) => { for (const [, o] of opciones(pt)) for (const [c, w] of o) if (c === cod) return w; return cod; };

  function selectCod(pi, si, s, pt) {
    const OP = opciones(pt), cur = s.cods.join(' + '), todos = OP.flatMap(([, o]) => o.map(([c]) => c));
    const extra = cur && !todos.includes(cur) ? `<option value="${esc(cur)}" selected>${esc(s.cods.length > 1 ? Lg('Combinación leída', 'Read combo') + ': ' + cur : cur)}</option>` : '';
    return `<select data-bolcod="${pi}.${si}" aria-label="${Lg('Acontecimiento de AD', 'AD event')}"><option value="">${s.cods.length || s.texto ? Lg('Otro (sin % AD)', 'Other (no AD %)') : Lg('Elegí el mercado…', 'Pick the market…')}</option>${extra}${OP.map(([t, o]) => `<optgroup label="${esc(t)}">${o.map(([c, w]) => { const q = cuotaDisp(pt, c); return `<option value="${c}" ${cur === c ? 'selected' : ''}>${esc(w)}${q ? ' · ' + Lg('cuota', 'odds') + ' ' + nf(q.c, 2) : ''}</option>`; }).join('')}</optgroup>`).join('')}</select>`;
  }

  /* ---------- bloque visible ---------- */
  function bloque() {
    const B = U.bol || {};
    const subir = `<label class="btn pri bol-subir">${'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3v13H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg>'}<span>${B.est === 'rev' ? Lg('Leer otra captura', 'Read another screenshot') : Lg('Subir captura de la boleta', 'Upload slip screenshot')}</span><input type="file" accept="image/*" multiple data-bolfile="1" aria-label="${Lg('Elegir captura de la boleta', 'Choose slip screenshot')}"></label>`;
    const sumarB = B.est === 'rev' && B.d && !B.d.manual ? `<label class="btn bol-subir bol-sumar"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${Lg('Sumar otra captura de esta misma boleta', 'Add another screenshot of this slip')}</span><input type="file" accept="image/*" multiple data-bolfile="sumar" aria-label="${Lg('Elegir la otra parte de la boleta', 'Choose the other part of the slip')}"></label>` : '';
    const armar = B.est === 'rev' && B.d && B.d.manual ? '' : `<button type="button" class="btn bol-armar" data-bolarmar="1"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${Lg('Elegir partidos y cuotas acá', 'Pick matches and odds here')}</span></button>`;
    const intro = `<div class="bol-intro">${subir}${sumarB}${armar}<p class="cv2-sub">${Lg('Sacá una captura de tu boleta (Betano, bet365 u otra) y subila. Si es larga, subí las dos capturas juntas (o sumá la segunda después): se leen como una sola boleta y lo que se repite en el corte cuenta una vez. AD lee en tu celular partidos, selecciones, cuotas e importe (si se ven), te los muestra para corregir y calcula la probabilidad con nuestra base. La imagen no se guarda. O elegí vos los partidos y los mercados, con las cuotas que ya tenemos.', 'Upload a screenshot of your slip. AD reads matches, picks, odds and stake, lets you fix them and computes the probability with our database. The image is not stored.')}${hayLector() ? '' : ' ' + Lg('Para leer capturas, ingresá con tu cuenta.', 'Log in to read screenshots.')}</p></div>`;
    if (B.est === 'lee') return `<section class="bol" aria-live="polite">${intro}<p class="bol-est" role="status"><span class="bol-spin" aria-hidden="true"></span>${Lg(`Leyendo ${B.n > 1 ? B.n + ' capturas' : 'la captura'}… puede tardar hasta un minuto.`, 'Reading… up to a minute.')} <button type="button" class="btn" data-bolcancel="1">${Lg('Cancelar', 'Cancel')}</button></p></section>`;
    if (B.est === 'err') return `<section class="bol">${intro}<p class="alerta warn" role="status">${esc(B.msg)}</p></section>`;
    if (B.est !== 'rev' || !B.d) return `<section class="bol">${intro}</section>`;
    const d = B.d, C = calcular(d), cuo = (c) => (c > 1 ? nf(c, 2) : '—');
    const filas = d.partidos.map((pt, pi) => {
      const R = C ? C.res[pi] : null;
      const opts = pt.cand.map((c) => { const p = S.byId.get(Number(c.id)); return `<option value="${c.id}|${c.inv ? 1 : 0}" ${String(c.id) === String(pt.id) ? 'selected' : ''}>${esc(nomE(p.l))} - ${esc(nomE(p.v))} · ${esc(A.fecha ? A.fecha(p.f) : p.f.slice(0, 10))}${p.m && p.m.p1 != null ? '' : ' · ' + Lg('sin modelo', 'no model')}</option>`; }).join('');
      const selP = `<select data-bolpart="${pi}" aria-label="${Lg('Partido en la base de AD', 'Match in AD database')}">${opts}<option value="" ${pt.id ? '' : 'selected'}>${Lg('No está en la base (sin % AD)', 'Not in database (no AD %)')}</option></select>`;
      const ss = pt.sels.map((s, si) => { const q = R ? R.sel[si] : {}; const casa = s.cuota > 1 ? 1 / s.cuota : null, dif = q.p != null && casa != null ? 100 * (q.p - casa) : null;
        return `<li class="${s.on === false ? 'off' : ''}"><label class="bol-chk"><input type="checkbox" data-bolon="${pi}.${si}" ${s.on === false ? '' : 'checked'} aria-label="${Lg('Incluir', 'Include')} ${esc(s.texto)}"></label>
          <div class="bol-s">${pt.manual ? '' : `<b>${esc(s.texto || '—')}</b>`}${selectCod(pi, si, s, pt)}</div>
          <label class="bol-c"><small>${Lg('Cuota', 'Odds')}</small><input type="number" min="1.01" step="0.01" inputmode="decimal" value="${s.cuota || ''}" data-bolcuota="${pi}.${si}">${s.cAuto ? `<small class="bol-cs">${esc(s.cAuto)}</small>` : ''}</label>
          <div class="bol-p"><small>% AD</small><b>${P1(q.p)}</b><em>${Lg('casa', 'book')} ${P1(casa)}${dif != null ? ` · <span class="${dif >= 0 ? 'pos' : 'neg'}">${dif >= 0 ? '+' : ''}${nf(dif, 1)} pts</span>` : ''}</em></div></li>`; }).join('');
      const conj = R && R.conj != null ? `<p class="bol-pc">${Lg('Conjunta del partido', 'Match joint')}: <b>${P1(R.conj)}</b>${pt.sels.filter((s) => s.on !== false).length > 1 && R.ind ? ` <small>(${Lg('si fueran independientes', 'if independent')} ${P1(R.ind)}; ${Lg('la diferencia es la relación real entre las selecciones', 'difference = real dependence')})</small>` : ''}</p>`
        : `<p class="bol-pc sd">${!pt.id ? Lg('Elegí el partido de nuestra base para calcular.', 'Pick the match from our database.') : R && !R.conM ? Lg('Este partido está en la base pero sin % del modelo.', 'In database but without model %.') : Lg('Hay selecciones sin acontecimiento de AD: elegilo en cada una para calcular la conjunta.', 'Pick an AD event for every selection.')}</p>`;
      return `<article class="bol-pt"><header><span class="bol-n">${pi + 1}</span><div><b>${esc(pt.local)} - ${esc(pt.visitante)}</b><small>${pt.manual ? esc(pt.sub || '') : Lg('leído en la captura', 'read from screenshot')}</small></div><button type="button" class="bol-qp" data-bolqp="${pi}" aria-label="${Lg('Quitar partido', 'Remove match')}" title="${Lg('Quitar partido', 'Remove match')}">×</button></header>${pt.manual ? '' : selP}<ul class="bol-sels">${ss}</ul><button type="button" class="btn bol-mas" data-bolsel="${pi}">+ ${Lg('Sumar otra selección de este partido', 'Add another pick for this match')}</button>${conj}</article>`;
    }).join('');
    const T = C || {}, dif = T.total != null && T.casa != null ? 100 * (T.total - T.casa) : null;
    const tot = `<div class="bol-tot"><div class="bol-kp"><small>${Lg('Acierto estimado por AD', 'AD estimated hit')}</small><b>${P1(T.total)}</b><em>${T.total != null ? Lg(`cuota teórica ${cuo(1 / T.total)}`, `fair odds ${cuo(1 / T.total)}`) : Lg('falta elegir partido o acontecimiento', 'missing match or event')}${T.total != null && !T.completo ? ' · ' + Lg('parcial: hay selecciones sin % AD', 'partial') : ''}</em></div>
      <div class="bol-kp"><small>${Lg('Lo que paga la casa', 'Bookmaker implied')}</small><b>${P1(T.casa)}</b><em>${Lg('cuota', 'odds')} ${cuo(T.cuotaT)}${d.cuota_total ? '' : ' ' + Lg('(producto de las cuotas)', '(product of odds)')}</em></div>
      <div class="bol-kp ${dif == null ? '' : dif >= 0 ? 'pos' : 'neg'}"><small>${Lg('Diferencia', 'Difference')}</small><b>${dif == null ? '—' : (dif >= 0 ? '+' : '') + nf(dif, 1) + ' pts'}</b><em>${dif == null ? '' : dif >= 0 ? Lg('AD ve más chances que la casa', 'AD sees more chance than the book') : Lg('la casa paga menos de lo que estima AD', 'the book pays less than AD estimates')}</em></div></div>
      ${historial(T.casa)}<p class="nota">${Lg('Estimación del modelo con datos históricos; no garantiza resultados. AnalyticData no recibe dinero ni ejecuta apuestas.', 'Model estimate from historical data; no guarantee.')}</p>`;
    const conf = `<div class="cv2-capf bol-conf"><label>${Lg('Importe apostado', 'Stake')}<input type="number" min="0.01" step="0.01" inputmode="decimal" value="${d.importe || ''}" data-bolimp="1" required></label>
      <label>${Lg('Estado', 'Status')}<select data-bolest="1">${[['pendiente', Lg('Pendiente', 'Pending')], ['ganada', Lg('Ganada', 'Won')], ['perdida', Lg('Perdida', 'Lost')]].map(([k, w]) => `<option value="${k}" ${d.estado === k ? 'selected' : ''}>${w}</option>`).join('')}</select></label>
      <label>${Lg('Fecha', 'Date')}<input type="date" value="${esc(d.fecha)}" data-bolfecha="1"></label>
      <button type="button" class="btn pri" data-bolok="1">${Lg('Agregar boleta a mi banca', 'Add slip to my bankroll')}</button><button type="button" class="btn" data-bolno="1">${Lg('Descartar', 'Discard')}</button></div>`;
    const tit = d.manual ? `<h3 class="cv2-cap-t">${Lg('Armá tu boleta', 'Build your slip')}</h3><p class="cv2-sub">${Lg('Elegí los partidos y el mercado de cada selección. Si ya tenemos la cuota la completamos; si no, escribila. El % AD y la cuota teórica se calculan al instante, simple o combinada.', 'Pick the matches and the market of each pick. Known odds are filled in; otherwise type them. AD % and fair odds update instantly.')}</p>`
      : `<h3 class="cv2-cap-t">${Lg('Revisá lo que leí', 'Check what I read')}${d.capturas > 1 ? ` <small class="bol-ncap">${Lg(`${d.capturas} capturas, una boleta`, `${d.capturas} screenshots, one slip`)}</small>` : ''}</h3>${B.aviso ? `<p class="alerta info" role="status">${esc(B.aviso)}</p>` : ''}<p class="cv2-sub">${Lg('Corregí lo que esté mal antes de agregarla: partido de nuestra base, acontecimiento y cuota de cada selección.', 'Fix anything wrong before adding it.')}</p>`;
    const vacio = !d.partidos.length;
    const usar = !vacio && A.simple && A.simple.on() ? `<div class="fila-btn"><button type="button" class="btn pri" data-bolusar="1">${Lg('Usar como mi boleta', 'Use as my slip')}</button><button type="button" class="btn" data-bolno="1">${Lg('Descartar', 'Discard')}</button></div><p class="cv2-sub">${Lg('No hace falta cargar el importe. Si querés llevar la plata, completá lo de abajo.', 'No stake needed. To track money, fill in the form below.')}</p>` : '';
    return `<section class="bol" id="bol-rev">${intro}${tit}${filas}${selAgregar(d)}${vacio ? `<div class="fila-btn"><button type="button" class="btn" data-bolno="1">${Lg('Cancelar', 'Cancel')}</button></div>` : usar + tot + conf}</section>`;
  }

  /* ---------- agregar a la banca con el formulario de banca.js ---------- */
  function agregar() {
    const d = U.bol && U.bol.d; if (!d) return;
    const C = calcular(d) || {}, imp = Number(String(d.importe).replace(',', '.'));
    if (!(imp > 0)) { U.bkAviso = Lg('Falta el importe apostado.', 'Missing stake.'); A.rerender(); return; }
    if (!(C.cuotaT >= 1.01)) { U.bkAviso = Lg('Falta la cuota: completala en cada selección.', 'Missing odds.'); A.rerender(); return; }
    const PT = d.partidos.filter((pt) => pt.sels.some((s) => s.on !== false));
    const nombre = PT.map((pt) => { const p = pt.id && S.byId.get(Number(pt.id)); return p ? `${corto(p.l)} - ${corto(p.v)}` : `${pt.local} - ${pt.visitante}`; }).join(' + ').slice(0, 200);
    const acont = PT.map((pt) => pt.sels.filter((s) => s.on !== false).map((s) => s.texto).join(' y ')).join(' · ').slice(0, 300);
    const piernas = PT.map((pt) => { const i = d.partidos.indexOf(pt), r = C.res && C.res[i]; const p = pt.id && S.byId.get(Number(pt.id)); return {id: pt.id || undefined, t: p ? `${nomE(p.l)} - ${nomE(p.v)}` : `${pt.local} - ${pt.visitante}`, ev: 'boleta:' + pt.sels.filter((s) => s.on !== false).map((s) => s.cods.join('+') || '?').join(';'), evt: pt.sels.filter((s) => s.on !== false).map((s) => s.texto).join(' y '), p: r && r.conj != null ? r.conj : null, c: p ? p.c : ''}; });
    const comp = PT.map((pt) => { const p = pt.id && S.byId.get(Number(pt.id)); return p && A.CP && A.CP.comp ? (A.CP.comp(p.c) || {}).n : pt.comp; }).filter(Boolean)[0] || '';
    U.bkPre = {partido: nombre, piernas: piernas.filter((x) => x.p != null)};
    const f = document.createElement('form'); f.dataset.bkform = 'reg'; f.hidden = true;
    const campos = {fecha: d.fecha || hoyL(), partido: nombre, competicion: comp, categoria: PT.length > 1 ? Lg('Combinada', 'Multiple') : Lg('Otro', 'Other'), acontecimiento: acont, cuota: String(Math.round(C.cuotaT * 100) / 100), importe: String(imp), prob: C.total != null ? String(Math.round(1000 * C.total) / 10) : '', estado: {ganada: 'ganado', perdida: 'perdido'}[d.estado] || 'pendiente', modoImp: 'fijo', nota: d.manual ? Lg('Armada en AnalyticData', 'Built in AnalyticData') : Lg('Cargada desde captura', 'Added from screenshot')};
    for (const [k, v] of Object.entries(campos)) { const i = document.createElement('input'); i.name = k; i.value = v; f.appendChild(i); }
    if (PT.reduce((a, pt) => a + pt.sels.filter((s) => s.on !== false).length, 0) > 1) { const i = document.createElement('input'); i.type = 'checkbox'; i.name = 'conjunto'; i.checked = true; f.appendChild(i); }
    const btn = document.createElement('button'); btn.type = 'submit'; f.appendChild(btn);
    document.body.appendChild(f);
    const antes = A.banca ? A.banca.leer().reg.length : 0;
    f.requestSubmit ? f.requestSubmit(btn) : btn.click();
    f.remove();
    const despues = A.banca ? A.banca.leer().reg.length : 0;
    if (despues > antes) { U.bol = null; U.bkAviso = (U.bkAviso ? U.bkAviso + ' ' : '') + Lg('Boleta agregada a tu banca.', 'Slip added.'); A.rerender(); }
  }

  /* ---------- usar la captura como Mi boleta (versión simple, 30-dic): sin importe ni banca ---------- */
  function usarBoleta() {
    const d = U.bol && U.bol.d, J = A.jugada; if (!d || !J || !J.poner) return;
    const L = [], fuera = [];
    for (const pt of d.partidos) {
      const act = pt.sels.filter((s) => s.on !== false); if (!act.length) continue;
      const nom = `${pt.local} - ${pt.visitante}`, z = pt.id && act.every((s) => s.cods.length) ? xDe(pt, act.flatMap((s) => s.cods)) : null;
      if (!z || z.choque || L.some((x) => String(x.id) === String(pt.id))) { fuera.push(nom); continue; }
      const {x, p} = z; x.id = String(p.id); x.c = String(p.c); if (act.length === 1 && act[0].cuota > 1 && !act[0].cAuto) x.casa = act[0].cuota; L.push(x);
    }
    if (!L.length) { alert(Lg('Falta elegir el partido o la selección. Corregí lo marcado y probá de nuevo.', 'Pick the match or selection first.')); return; }
    if (L.length > J.MAX) { alert(Lg(`Mi boleta admite hasta ${J.MAX} partidos y esta tiene ${L.length}. Quitá algunos y probá de nuevo.`, `My slip takes up to ${J.MAX} matches.`)); return; }
    if (fuera.length && !confirm(Lg(`No puedo calcular: ${fuera.join(', ')}. ¿Seguir sin ${fuera.length === 1 ? 'ese partido' : 'esos partidos'}? El porcentaje no los va a incluir.`, `Cannot compute: ${fuera.join(', ')}. Continue without them?`))) return;
    if (J.leer().length && !confirm(Lg('Ya tenés una boleta armada. ¿La reemplazo por esta?', 'Replace your current slip?'))) return;
    J.poner(L); U.bol = null; if (A.simple) A.simple.cerrarCaptura(); A.rerender(); J.refrescar();
  }

  /* ---------- eventos ---------- */
  const ij = (s) => s.split('.').map(Number);
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || !t.dataset) return;
    const d = U.bol && U.bol.d;
    if (t.dataset.bolfile) { if (t.files && t.files.length) leer(t.files, t.dataset.bolfile === 'sumar'); t.value = ''; return; }
    if (!d) return;
    if (t.dataset.bolpart != null) { const pt = d.partidos[Number(t.dataset.bolpart)]; const [id, inv] = t.value.split('|'); pt.id = id || ''; pt.inv = inv === '1'; A.rerender(); }
    else if (t.dataset.bolcod) { const [i, j] = ij(t.dataset.bolcod), pt = d.partidos[i], s = pt.sels[j]; s.cods = partes(t.value).filter((c) => VALIDO.test(c));
      if (pt.manual) { s.texto = s.cods.length ? textoDe(pt, s.cods[0]) : ''; if (!s.cuota || s.cAuto) { const q = s.cods.length === 1 ? cuotaDisp(pt, s.cods[0]) : null; s.cuota = q ? q.c : null; s.cAuto = q ? Lg('cuota de ', 'odds from ') + q.casa : ''; d.cuota_total = null; } }
      A.rerender(); }
    else if (t.dataset.boladd) { const p = S.byId && S.byId.get(Number(t.value)); if (!p) return; const cn = (A.CP && A.CP.comp ? (A.CP.comp(p.c) || {}).n : p.c) || p.c;
      d.partidos.push({local: nomE(p.l), visitante: nomE(p.v), comp: cn, cand: [{id: p.id, inv: false}], id: p.id, inv: false, manual: true, sub: `${cn} · ${A.fecha ? A.fecha(p.f) : p.f.slice(0, 10)} ${new Date(p.f).toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'})}`, sels: [{texto: '', cods: [], cuota: null}]});
      d.cuota_total = null; A.rerender(); }
    else if (t.dataset.bolon) { const [i, j] = ij(t.dataset.bolon); d.partidos[i].sels[j].on = t.checked; A.rerender(); }
    else if (t.dataset.bolcuota) { const [i, j] = ij(t.dataset.bolcuota); const v = Number(String(t.value).replace(',', '.')); d.partidos[i].sels[j].cuota = v > 1 ? v : null; d.partidos[i].sels[j].cAuto = ''; d.cuota_total = null; A.rerender(); }
    else if (t.dataset.bolimp) d.importe = t.value;
    else if (t.dataset.bolest) d.estado = t.value;
    else if (t.dataset.bolfecha) d.fecha = t.value;
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-bolusar],[data-bolok],[data-bolno],[data-bolcancel],[data-bolarmar],[data-bolsel],[data-bolqp]'); if (!t) return;
    const d = U.bol && U.bol.d;
    if (t.dataset.bolarmar) { U.bol = {est: 'rev', d: {partidos: [], manual: true, cuota_total: null, importe: null, estado: 'pendiente', fecha: hoyL()}}; A.rerender(); setTimeout(() => { const x = document.querySelector('[data-boladd]'); if (x) x.focus(); }, 0); return; }
    if (t.dataset.bolsel != null && d) { d.partidos[Number(t.dataset.bolsel)].sels.push({texto: '', cods: [], cuota: null}); d.cuota_total = null; A.rerender(); return; }
    if (t.dataset.bolqp != null && d) { d.partidos.splice(Number(t.dataset.bolqp), 1); d.cuota_total = null; if (!d.partidos.length && !d.manual) U.bol = null; A.rerender(); return; }
    if (t.dataset.bolusar) { usarBoleta(); return; }
    if (t.dataset.bolok) agregar();
    else if (t.dataset.bolno) { U.bol = null; A.rerender(); }
    else if (t.dataset.bolcancel && ctl) ctl.abort();
  });

  /* ejemplo para pruebas automáticas (no se muestra en la interfaz) */
  A.boleta = {textoABoleta, bloque, preparar, fusionar, unir, calcular, invertir, candidatos, hayLector, _cargar: (r) => { U.bol = {est: 'rev', d: preparar(r)}; A.rerender(); }, _sumar: (r) => { if (U.bol && U.bol.d) { U.bol = {est: 'rev', d: fusionar(U.bol.d, r)}; A.rerender(); } }, claveAF, cuotaDisp, disponibles, VERSION: 'AD Boleta desde captura v3 (2026-12-30): boleta en varias capturas sin repetir selecciones'};
})();
