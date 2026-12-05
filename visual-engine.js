/* =====================================================================
   AD VISUAL ENGINE · motor gráfico compartido de AnalyticData (v0.1, 5-dic-2026)
   Orden "Next Generation Visual Engine V2.0" de FAVIO. Evaluación técnica en
   docs/visual_engine/VISUAL_ENGINE_EVALUACION_V1.md
   - Un solo motor para AD Tactical, AD Creator Studio y AD Analytics (y AD Gaming).
   - Usa la MISMA copia de Three.js r128 (MIT) que ya está en vendor/three.min.js. No suma otra.
   - NO calcula estadísticas: dibuja lo que le pasan (Analytics, Tactical, DataBank o una simulación).
   - Toda escena lleva rótulo de tipo de dato. Si no lo trae, se rotula "Simulación ilustrativa".
   - Coordenadas de cancha en metros: x 0–105 (el equipo L ataca hacia x = 105), y 0–68.
   API: ADX.visual.crear(host, opciones) → Promise<motor>. Ver docs/visual_engine/ADX_VISUAL_API.md
   ===================================================================== */
(function () {
  'use strict';
  const ADX = window.ADX = window.ADX || {};
  if (ADX.visual) return;

  const VERSION = '0.1.2';
  const L_CANCHA = 105, A_CANCHA = 68;
  const ROTULOS = {
    real: {t: 'Dato real', c: '#22d3a6'},
    estimado: {t: 'Estimado', c: '#60a5fa'},
    modelo: {t: 'Métrica de modelo', c: '#a78bfa'},
    simulacion: {t: 'Simulación ilustrativa', c: '#fbbf24'},
    opinion: {t: 'Opinión', c: '#f472b6'}
  };
  /* rampa de color de los mapas de calor (azul noche → cian → verde → amarillo → rojo) */
  const RAMPA = [[0, [10, 20, 60, 0]], [.12, [20, 60, 160, 150]], [.3, [0, 170, 220, 200]], [.5, [40, 200, 120, 215]], [.7, [240, 220, 60, 230]], [.85, [250, 140, 30, 240]], [1, [230, 40, 40, 250]]];

  let promThree = null;
  function cargarThree(base) {
    if (window.THREE && window.THREE.WebGLRenderer) return Promise.resolve(window.THREE);
    if (promThree) return promThree;
    promThree = new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = (base || 'vendor/') + 'three.min.js'; s.async = true;
      s.onload = () => window.THREE && window.THREE.WebGLRenderer ? ok(window.THREE) : mal(new Error('THREE'));
      s.onerror = () => { promThree = null; mal(new Error('No se pudo descargar el motor 3D')); };
      document.head.appendChild(s);
    });
    return promThree;
  }

  function calidadAuto() {
    const w = Math.min(screen.width, screen.height), nc = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    if (w < 500 && (nc <= 4 || mem <= 3)) return 'baja';
    if (w < 900) return 'media';
    return 'alta';
  }

  /* ---------- utilidades de datos (puras, reutilizables sin 3D) ---------- */
  function interp(pista, t) { /* pista: [[t, x, y, (z)], ...] ordenada por t */
    if (!pista || !pista.length) return null;
    if (t <= pista[0][0]) return pista[0];
    const n = pista.length; if (t >= pista[n - 1][0]) return pista[n - 1];
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pista[m][0] <= t) lo = m; else hi = m; }
    const a = pista[lo], b = pista[hi], k = (t - a[0]) / (b[0] - a[0] || 1), r = [t];
    for (let i = 1; i < a.length; i++) r.push(typeof a[i] === 'number' ? a[i] + (b[i] - a[i]) * k : a[i]);
    return r;
  }
  function areaPoligono(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  function colorRampa(v) {
    v = Math.max(0, Math.min(1, v));
    for (let i = 1; i < RAMPA.length; i++) if (v <= RAMPA[i][0]) { const [a, ca] = RAMPA[i - 1], [b, cb] = RAMPA[i], k = (v - a) / (b - a); return ca.map((c, j) => Math.round(c + (cb[j] - c) * k)); }
    return RAMPA[RAMPA.length - 1][1];
  }
  /* Mapa de calor CONTINUO por estimación de densidad (núcleo gaussiano). Reemplaza la cuadrícula.
     puntos: [[x, y, peso?], ...] en metros. Devuelve {canvas, max, sigma}. */
  function calorKDE(puntos, op) {
    op = op || {}; const W = op.ancho || 210, H = Math.round(W * A_CANCHA / L_CANCHA), sigma = op.sigma || 6;
    const D = new Float32Array(W * H), sx = W / L_CANCHA, sy = H / A_CANCHA, rad = Math.ceil(sigma * 3 * sx), k2 = 1 / (2 * (sigma * sx) ** 2);
    const ker = []; for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const w = Math.exp(-(dx * dx + dy * dy) * k2); if (w > .01) ker.push(dx, dy, w); }
    for (const p of puntos) { const cx = Math.round(p[0] * sx), cy = Math.round(p[1] * sy), pw = p[2] == null ? 1 : p[2];
      for (let i = 0; i < ker.length; i += 3) { const x = cx + ker[i], y = cy + ker[i + 1]; if (x >= 0 && y >= 0 && x < W && y < H) D[y * W + x] += ker[i + 2] * pw; } }
    let max = 0; for (const v of D) if (v > max) max = v;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), img = g.createImageData(W, H);
    for (let i = 0; i < D.length; i++) { const col = colorRampa(max ? Math.sqrt(D[i] / max) : 0); img.data.set(col, i * 4); }
    g.putImageData(img, 0, 0);
    return {canvas: c, datos: D, ancho: W, alto: H, max, sigma};
  }
  function leyendaCalor(ancho) { const c = document.createElement('canvas'); c.width = ancho || 160; c.height = 10; const g = c.getContext('2d'), img = g.createImageData(c.width, 10);
    for (let x = 0; x < c.width; x++) { const col = colorRampa(x / (c.width - 1)); col[3] = 255; for (let y = 0; y < 10; y++) img.data.set(col, (y * c.width + x) * 4); }
    g.putImageData(img, 0, 0); return c; }

  /* ---------- texturas hechas en canvas (propias, sin archivos de terceros) ---------- */
  function texCesped(T3, calidad) {
    const S = calidad === 'baja' ? 1 : 2, W = 1050 * S / 1, H = 680 * S / 1, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), k = W / L_CANCHA;
    const fr = 14; for (let i = 0; i < fr; i++) { g.fillStyle = i % 2 ? '#256b29' : '#2b7a2f'; g.fillRect(i * W / fr, 0, W / fr + 1, H); }
    const ruido = g.createImageData(W, H); for (let i = 0; i < ruido.data.length; i += 4) { const v = Math.random() * 26; ruido.data[i] = 0; ruido.data[i + 1] = v; ruido.data[i + 2] = 0; ruido.data[i + 3] = 40; }
    const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(ruido, 0, 0); g.drawImage(tmp, 0, 0);
    const vig = g.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, W * .7); vig.addColorStop(0, 'rgba(255,255,230,.06)'); vig.addColorStop(1, 'rgba(0,10,0,.22)'); g.fillStyle = vig; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = .14 * k; const m = v => v * k, R = (x, y, w, h) => g.strokeRect(m(x), m(y), m(w), m(h));
    R(0, 0, L_CANCHA, A_CANCHA); g.beginPath(); g.moveTo(m(52.5), 0); g.lineTo(m(52.5), H); g.stroke();
    g.beginPath(); g.arc(m(52.5), m(34), m(9.15), 0, 7); g.stroke();
    for (const lado of [0, 1]) { const x0 = lado ? L_CANCHA - 16.5 : 0, x1 = lado ? L_CANCHA - 5.5 : 0;
      R(x0, 13.84, 16.5, 40.32); R(x1, 24.84, 5.5, 18.32); const px = lado ? L_CANCHA - 11 : 11;
      g.beginPath(); g.arc(m(px), m(34), m(.25), 0, 7); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.arc(m(px), m(34), m(9.15), lado ? Math.PI - .93 : -.93, lado ? Math.PI + .93 : .93); g.stroke(); }
    g.beginPath(); g.arc(m(52.5), m(34), m(.3), 0, 7); g.fill();
    const t = new T3.CanvasTexture(c); t.anisotropy = 8; t.encoding = T3.sRGBEncoding; return t;
  }
  function texPublico(T3) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#0d1626'; g.fillRect(0, 0, 512, 128);
    const tonos = ['#1e293b', '#334155', '#475569', '#7c2d12', '#1e3a8a', '#9f1239', '#e2e8f0', '#0f766e', '#facc15', '#64748b'];
    for (let y = 2; y < 128; y += 6) for (let x = (y / 6 % 2) * 3; x < 512; x += 6) { g.fillStyle = tonos[(Math.random() * tonos.length) | 0]; g.globalAlpha = .55 + Math.random() * .45; g.fillRect(x, y, 4, 4); }
    g.globalAlpha = 1; const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; return t;
  }
  function texCartel(T3, texto) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#0b1b34'); gr.addColorStop(.5, '#0f2a4a'); gr.addColorStop(1, '#0b1b34'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 64);
    g.font = '600 34px Inter, Arial, sans-serif'; g.textBaseline = 'middle';
    for (let x = 20; x < 1024; x += 340) { for (let i = 0; i < 4; i++) { g.fillStyle = '#2ee6c5'; g.fillRect(x + i * 9, 44 - i * 7, 6, 8 + i * 7); } g.fillStyle = '#e6f6ff'; g.fillText(texto, x + 44, 34); }
    const t = new T3.CanvasTexture(c); t.wrapS = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; return t;
  }
  function texRayado(T3, color) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = color; g.lineWidth = 10;
    for (let i = -128; i < 256; i += 26) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke(); }
    const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; return t;
  }
  function texBalon(T3) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f8fafc'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#1f2937';
    for (const [x, y] of [[16, 16], [48, 40], [80, 16], [112, 40], [32, 56], [96, 56], [64, 4]]) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); } g.fill(); }
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; return t;
  }

  /* ---------- futbolista: cuerpo humano proporcionado, articulado y animado (geometría propia) ---------- */
  const PIEL = ['#c68b59', '#8d5524', '#e0ac69', '#f1c27d', '#a0663d'];
  function crearJugador(T3, cache, eq, i, fantasma) {
    const mat = (col, extra) => { const key = col + (fantasma ? 'f' : '') + (extra || ''); if (!cache.m[key]) cache.m[key] = fantasma ? new T3.MeshBasicMaterial({color: col, transparent: true, opacity: .22, depthWrite: false}) : new T3.MeshStandardMaterial({color: col, roughness: extra === 'b' ? .4 : .75, metalness: 0}); return cache.m[key]; };
    const geo = (k, f) => cache.g[k] || (cache.g[k] = f());
    const piel = mat(fantasma ? eq.color : PIEL[i % PIEL.length]), cam = !fantasma && eq.rayas ? matRayas(T3, cache, eq) : mat(eq.color), cam2 = mat(eq.color2 || eq.color), pan = mat(eq.short || '#0f172a'), med = mat(eq.medias || eq.color), bot = mat('#111827', 'b'), pelo = mat(fantasma ? eq.color : ['#1c1917', '#3f2a1d', '#0c0a09'][i % 3]);
    const cil = (r1, r2, h) => geo('c' + r1 + r2 + h, () => { const g = new T3.CylinderGeometry(r1, r2, h, 10, 1); g.translate(0, -h / 2, 0); return g; });
    const M = (g, m) => { const o = new T3.Mesh(g, m); o.castShadow = !fantasma; return o; };
    const raiz = new T3.Group(), cad = new T3.Group(); cad.position.y = .98; raiz.add(cad);
    const tronco = new T3.Group(); cad.add(tronco);
    const torso = M(geo('torso', () => { const g = new T3.CylinderGeometry(.205, .15, .56, 12, 1); g.translate(0, .28, 0); g.scale(1, 1, .62); return g; }), cam); tronco.add(torso);
    const franja = M(geo('franja', () => { const g = new T3.CylinderGeometry(.207, .16, .2, 12, 1, true, -.5, 1); g.translate(0, .32, 0); g.scale(1, 1, .63); return g; }), cam2); tronco.add(franja);
    const cuello = M(cil(.05, .055, .09), piel); cuello.position.y = .63; tronco.add(cuello);
    const cabeza = M(geo('cab', () => { const g = new T3.SphereGeometry(.112, 14, 12); g.scale(.92, 1.1, 1); return g; }), piel); cabeza.position.y = .69; tronco.add(cabeza);
    const pel = M(geo('pelo', () => { const g = new T3.SphereGeometry(.118, 14, 8, 0, 6.283, 0, 1.45); g.scale(.94, 1.06, 1.03); return g; }), pelo); pel.position.y = .705; pel.rotation.x = -.25; tronco.add(pel);
    const sh = M(geo('short', () => { const g = new T3.CylinderGeometry(.16, .19, .24, 12, 1); g.translate(0, -.07, 0); g.scale(1, 1, .7); return g; }), pan); cad.add(sh);
    const brazo = lado => { const h = new T3.Group(); h.position.set(lado * .225, .53, 0); tronco.add(h);
      const sup = M(cil(.055, .045, .29), cam); h.add(sup); const co = new T3.Group(); co.position.y = -.29; h.add(co);
      const ant = M(cil(.042, .033, .26), piel); co.add(ant); const mano = M(geo('mano', () => new T3.SphereGeometry(.042, 8, 6)), piel); mano.position.y = -.28; co.add(mano); h.rotation.z = lado * .12; return {h, co}; };
    const pierna = lado => { const h = new T3.Group(); h.position.set(lado * .095, -.05, 0); cad.add(h);
      const mus = M(cil(.085, .062, .45), piel); h.add(mus); const ro = new T3.Group(); ro.position.y = -.45; h.add(ro);
      const pan2 = M(cil(.062, .045, .42), med); ro.add(pan2); const bo = M(geo('bota', () => { const g = new T3.BoxGeometry(.085, .07, .25); g.translate(0, 0, .05); return g; }), bot); bo.position.y = -.44; ro.add(bo); return {h, ro}; };
    const bi = brazo(-1), bd = brazo(1), pi = pierna(-1), pd = pierna(1);
    raiz.userData = {cad, tronco, bi, bd, pi, pd, fase: Math.random() * 6};
    return raiz;
  }
  function matRayas(T3, cache, eq) { const key = 'r' + eq.color + eq.color2; if (cache.m[key]) return cache.m[key];
    const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? eq.color2 : eq.color; g.fillRect(i * 12.8, 0, 12.8, 32); }
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; return (cache.m[key] = new T3.MeshStandardMaterial({map: t, roughness: .75})); }
  function animarJugador(j, vel, dt, fijo) {
    const u = j.userData, v = Math.min(vel, 9), amp = Math.min(1, v / 7);
    if (!fijo) u.fase += dt * (4 + v * 1.25);
    const f = u.fase, s = Math.sin(f), c = Math.cos(f);
    u.pi.h.rotation.x = s * .85 * amp; u.pd.h.rotation.x = -s * .85 * amp;
    u.pi.ro.rotation.x = Math.max(0, c) * 1.25 * amp + .05; u.pd.ro.rotation.x = Math.max(0, -c) * 1.25 * amp + .05;
    u.bi.h.rotation.x = -s * .75 * amp; u.bd.h.rotation.x = s * .75 * amp;
    u.bi.co.rotation.x = -.35 - .6 * amp; u.bd.co.rotation.x = -.35 - .6 * amp;
    u.tronco.rotation.x = .05 + amp * .22; u.cad.position.y = .98 - amp * .06 + Math.abs(s) * .045 * amp;
    if (v < .4) { const r = Math.sin(f * .5) * .02; u.tronco.rotation.z = r; }
  }

  /* =====================================================================
     MOTOR
     ===================================================================== */
  async function crear(host, op) {
    op = op || {};
    const T3 = await cargarThree(op.base);
    const calidad = op.calidad && op.calidad !== 'auto' ? op.calidad : calidadAuto();
    let ren;
    try { ren = new T3.WebGLRenderer({antialias: calidad !== 'baja', preserveDrawingBuffer: true, powerPreference: 'high-performance'}); }
    catch (e) { throw new Error('Este navegador no pudo iniciar el 3D (WebGL)'); }
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, calidad === 'alta' ? 2 : calidad === 'media' ? 1.5 : 1));
    ren.outputEncoding = T3.sRGBEncoding; ren.toneMapping = T3.ACESFilmicToneMapping; ren.toneMappingExposure = .92;
    ren.shadowMap.enabled = calidad === 'alta'; ren.shadowMap.type = T3.PCFSoftShadowMap;
    const cv = ren.domElement; cv.className = 'adv-canvas'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', op.etiqueta || 'Vista 3D de la jugada'); cv.tabIndex = 0;
    host.appendChild(cv);
    const capaHTML = document.createElement('div'); capaHTML.className = 'adv-etq'; capaHTML.setAttribute('aria-hidden', 'true'); host.appendChild(capaHTML);

    const scene = new T3.Scene(); scene.background = new T3.Color('#07101f'); scene.fog = new T3.Fog('#07101f', 140, 320);
    const cam = new T3.PerspectiveCamera(38, 1, .3, 600); cam.position.set(0, 40, 70);
    const cam2d = new T3.OrthographicCamera(-60, 60, 40, -40, .1, 300); cam2d.position.set(0, 120, 0); cam2d.up.set(0, 0, -1); cam2d.lookAt(0, 0, 0);
    const cache = {m: {}, g: {}};
    const W = (x, y, z) => new T3.Vector3(x - L_CANCHA / 2, z || 0, y - A_CANCHA / 2);

    /* luces */
    scene.add(new T3.HemisphereLight('#bcd7ff', '#1b3a1c', .75));
    const sol = new T3.DirectionalLight('#fff4e0', 1.15); sol.position.set(-40, 80, 30); scene.add(sol); scene.add(sol.target);
    if (ren.shadowMap.enabled) { sol.castShadow = true; const s = sol.shadow; s.mapSize.set(2048, 2048); Object.assign(s.camera, {left: -65, right: 65, top: 45, bottom: -45, near: 10, far: 200}); s.bias = -.0006; }
    const rel = new T3.DirectionalLight('#7dd3fc', .35); rel.position.set(50, 40, -40); scene.add(rel);

    /* estadio: césped, entorno, tribunas, techo, torres de luz y carteles */
    const suelo = new T3.Mesh(new T3.PlaneGeometry(150, 110), new T3.MeshStandardMaterial({color: '#245a27', roughness: 1})); suelo.rotation.x = -Math.PI / 2; suelo.position.y = -.02; suelo.receiveShadow = true; scene.add(suelo);
    const cesped = new T3.Mesh(new T3.PlaneGeometry(L_CANCHA, A_CANCHA), new T3.MeshStandardMaterial({map: texCesped(T3, calidad), roughness: .92})); cesped.rotation.x = -Math.PI / 2; cesped.receiveShadow = true; scene.add(cesped);
    const pub = texPublico(T3), cartel = texCartel(T3, op.marca || 'AnalyticData');
    const matPub = new T3.MeshStandardMaterial({map: pub, roughness: 1}), matEst = new T3.MeshStandardMaterial({color: '#0f1a2c', roughness: .8, metalness: .2});
    const estadio = new T3.Group(); scene.add(estadio);
    const lados = [[0, -48, 140, 0], [0, 48, 140, Math.PI], [-80, 0, 106, Math.PI / 2], [80, 0, 106, -Math.PI / 2]];
    for (const [x, z, largo, rot] of lados) {
      const lado = new T3.Group(); lado.position.set(x, 0, z); lado.rotation.y = rot; estadio.add(lado);
      const cb = new T3.Mesh(new T3.BoxGeometry(largo * .82, 1, .2), new T3.MeshBasicMaterial({map: cartel})); cartel.repeat.set(1, 1); cb.position.set(0, .5, Math.abs(z) > 0 ? 6 : 10); lado.add(cb);
      for (let n = 0; n < 3; n++) { const t = pub.clone(); t.needsUpdate = true; t.repeat.set(largo / 12, 2); const m = matPub.clone(); m.map = t;
        const g = new T3.Mesh(new T3.BoxGeometry(largo + n * 14, 1, 10), [matEst, matEst, m, matEst, matEst, matEst]);
        g.position.set(0, 3 + n * 6.2, -4 - n * 9); g.rotation.x = .55; lado.add(g); }
      const techo = new T3.Mesh(new T3.BoxGeometry(largo + 46, .8, 16), matEst); techo.position.set(0, 26, -26); techo.rotation.x = -.12; lado.add(techo);
      const tira = new T3.Mesh(new T3.BoxGeometry(largo + 40, .35, .35), new T3.MeshBasicMaterial({color: '#e0f2fe'})); tira.position.set(0, 25.4, -18.2); lado.add(tira);
    }
    for (const [x, z] of [[-70, -44], [70, -44], [-70, 44], [70, 44]]) {
      const torre = new T3.Mesh(new T3.CylinderGeometry(.5, .8, 38, 6), matEst); torre.position.set(x, 19, z); estadio.add(torre);
      const panel = new T3.Mesh(new T3.BoxGeometry(8, 4, .6), new T3.MeshBasicMaterial({color: '#fffbea'})); panel.position.set(x, 38, z); panel.lookAt(0, 0, 0); estadio.add(panel);
    }
    /* arcos */
    const matArco = new T3.MeshStandardMaterial({color: '#f8fafc', roughness: .3}), matRed = new T3.MeshBasicMaterial({color: '#e2e8f0', wireframe: true, transparent: true, opacity: .35});
    for (const lado of [-1, 1]) { const g = new T3.Group(); g.position.set(lado * L_CANCHA / 2, 0, 0); scene.add(g);
      for (const z of [-3.66, 3.66]) { const p = new T3.Mesh(new T3.CylinderGeometry(.06, .06, 2.44, 8), matArco); p.position.set(0, 1.22, z); p.castShadow = true; g.add(p); }
      const tr = new T3.Mesh(new T3.CylinderGeometry(.06, .06, 7.32, 8), matArco); tr.rotation.x = Math.PI / 2; tr.position.set(0, 2.44, 0); g.add(tr);
      const red = new T3.Mesh(new T3.BoxGeometry(2, 2.44, 7.32, 4, 4, 8), matRed); red.position.set(lado * 1, 1.22, 0); g.add(red); }

    /* grupos de capas */
    const G = {}; for (const k of ['jug', 'aros', 'balon', 'tray', 'zonas', 'lineas', 'form', 'mov', 'calor', 'estela', 'comp']) { G[k] = new T3.Group(); scene.add(G[k]); }

    const st = {esc: null, t: 0, dur: 10, play: false, vel: 1, modo: '4d', camNom: op.camara || 'tv', foco: null,
      capas: {etiquetas: true, balon: true, espacios: true, presion: true, lineas: false, formacion: false, movimientos: false, calor: false, superficie: false, estela: true, comparar: false},
      compT: null, calorRango: null, ventana: op.ventana != null ? +op.ventana : null, oyentes: {}, raf: 0, ult: 0, orb: {az: .9, pol: .95, dist: 75}, camPos: cam.position.clone(), camMira: new T3.Vector3()};
    const emitir = (ev, d) => (st.oyentes[ev] || []).forEach(f => { try { f(d); } catch (e) { console.error(e); } });

    let J = new Map(); /* id → {obj, aro, d, etq} */
    let balon = null, fantasmas = [], compFant = [];

    function limpiar(g) { for (const o of [...g.children]) { g.remove(o); o.traverse(x => { if (x.geometry && !Object.values(cache.g).includes(x.geometry)) x.geometry.dispose(); if (x.material && x.material.map && x.material.map !== pub) { /* texturas propias de la capa */ } }); } }

    function cargarEscena(esc) {
      st.esc = esc; st.dur = esc.duracion || Math.max(...esc.balon.map(b => b[0])); st.t = Math.min(st.t, st.dur);
      ['jug', 'aros', 'balon', 'estela', 'comp'].forEach(k => limpiar(G[k])); J = new Map(); capaHTML.innerHTML = '';
      esc.jugadores.forEach((d, i) => {
        const eq = esc.equipos[d.eq]; const obj = crearJugador(T3, cache, Object.assign({}, eq, d.arquero ? {color: eq.arquero || '#f97316', color2: eq.arquero || '#f97316'} : {}), i, false); G.jug.add(obj);
        const aro = new T3.Mesh(new T3.RingGeometry(.62, .78, 32), new T3.MeshBasicMaterial({color: d.eq === 'L' ? '#2ee6c5' : '#e2e8f0', transparent: true, opacity: d.eq === 'L' ? .75 : .28, depthWrite: false, side: T3.DoubleSide}));
        aro.rotation.x = -Math.PI / 2; aro.position.y = .03; G.aros.add(aro);
        const sombra = new T3.Mesh(geoSombra(), matSombra()); sombra.rotation.x = -Math.PI / 2; sombra.position.y = .02; obj.add(sombra);
        let etq = null; if (d.nombre || d.num != null) { etq = document.createElement('span'); etq.className = 'adv-pill' + (d.eq === 'L' ? ' l' : ''); etq.innerHTML = (d.num != null ? '<b>' + esc_(String(d.num)) + '</b>' : '') + (d.nombre ? ' ' + esc_(d.nombre) : ''); etq.hidden = true; capaHTML.appendChild(etq); }
        J.set(d.id, {obj, aro, d, etq, x: 0, y: 0, dir: d.eq === 'L' ? Math.PI / 2 : -Math.PI / 2});
      });
      balon = new T3.Mesh(new T3.SphereGeometry(.16, 16, 12), new T3.MeshStandardMaterial({map: texBalon(T3), roughness: .4})); balon.castShadow = true; G.balon.add(balon);
      const sb = new T3.Mesh(geoSombra(), matSombra()); sb.scale.setScalar(.35); sb.rotation.x = -Math.PI / 2; sb.position.y = .02; G.balon.add(sb); balon.userData.sombra = sb;
      /* estela temporal (4D): copias translúcidas del jugador con la pelota */
      fantasmas = []; for (let k = 0; k < 5; k++) { const f = crearJugador(T3, cache, {color: '#9be7ff'}, k, true); f.visible = false; G.estela.add(f); fantasmas.push(f); }
      armarTrayectoria(); armarCalor(); actualizar(0, true); emitir('escena', esc);
    }
    function geoSombra() { return cache.g.sombra || (cache.g.sombra = new T3.CircleGeometry(.55, 20)); }
    function matSombra() { if (!cache.m.sombra) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); cache.m.sombra = new T3.MeshBasicMaterial({map: new T3.CanvasTexture(c), transparent: true, depthWrite: false}); } return cache.m.sombra; }

    function tubo(puntos, color, radio, opac) {
      if (puntos.length < 2) return null; const curva = new T3.CatmullRomCurve3(puntos);
      return new T3.Mesh(new T3.TubeGeometry(curva, Math.min(400, puntos.length * 3), radio, 6, false), new T3.MeshBasicMaterial({color, transparent: true, opacity: opac == null ? .9 : opac, depthWrite: false}));
    }
    let trayTotal = null, trayActual = null;
    /* ventana de la estela del balón: en escenas largas (un partido entero) solo se dibujan los últimos N segundos */
    const ventanaEf = () => st.ventana != null ? st.ventana : st.dur > 60 ? 20 : Infinity;
    function armarTrayectoria() {
      limpiar(G.tray); trayActual = null; trayTotal = null; if (isFinite(ventanaEf())) return; const B = st.esc.balon, P = B.map(b => W(b[1], b[2], (b[3] || 0) + .12));
      trayTotal = tubo(P, '#fde047', .07, .22); if (trayTotal) G.tray.add(trayTotal);
    }
    function trayHasta(t) {
      if (trayActual) { G.tray.remove(trayActual); trayActual.geometry.dispose(); trayActual = null; }
      const v0 = t - ventanaEf(), B = st.esc.balon.filter(b => b[0] <= t && b[0] >= v0), p = interp(st.esc.balon, t); if (p) B.push(p);
      if (B.length < 2) return; trayActual = tubo(B.map(b => W(b[1], b[2], (b[3] || 0) + .12)), '#fde047', .11, .95); if (trayActual) G.tray.add(trayActual);
    }

    /* calor continuo como capa sobre el césped y como superficie 3D de intensidad */
    let calorInfo = null;
    function puntosCalor(eq, desde, hasta) {
      const P = []; for (const d of st.esc.jugadores) { if (d.eq !== eq || d.arquero) continue; for (const p of d.pista) if (p[0] >= desde && p[0] <= hasta) P.push([p[1], p[2]]); }
      return P;
    }
    function armarCalor() {
      limpiar(G.calor); const r = st.calorRango || [0, st.dur], eq = st.calorEq || 'L';
      calorInfo = calorKDE(puntosCalor(eq, r[0], r[1]), {ancho: 210, sigma: 6}); calorInfo.eq = eq; calorInfo.rango = r;
      const tex = new T3.CanvasTexture(calorInfo.canvas);
      const plano = new T3.Mesh(new T3.PlaneGeometry(L_CANCHA, A_CANCHA), new T3.MeshBasicMaterial({map: tex, transparent: true, opacity: .72, depthWrite: false, toneMapped: false})); plano.rotation.x = -Math.PI / 2; plano.position.y = .04; plano.userData.tipo = 'plano'; G.calor.add(plano);
      const seg = calidad === 'baja' ? [70, 46] : [140, 90], geoS = new T3.PlaneGeometry(L_CANCHA, A_CANCHA, seg[0], seg[1]), pos = geoS.attributes.position, D = calorInfo.datos, cw = calorInfo.ancho, ch = calorInfo.alto;
      for (let i = 0; i < pos.count; i++) { const x = (pos.getX(i) + L_CANCHA / 2) / L_CANCHA, y = (A_CANCHA / 2 - pos.getY(i)) / A_CANCHA; const v = D[Math.min(ch - 1, Math.floor(y * ch)) * cw + Math.min(cw - 1, Math.floor(x * cw))] / (calorInfo.max || 1); pos.setZ(i, Math.sqrt(v) * 12); }
      geoS.computeVertexNormals();
      const sup = new T3.Mesh(geoS, new T3.MeshBasicMaterial({map: tex, transparent: true, opacity: .92, side: T3.DoubleSide, depthWrite: false, toneMapped: false})); sup.rotation.x = -Math.PI / 2; sup.position.y = .05; sup.userData.tipo = 'sup'; G.calor.add(sup);
      visCalor(); emitir('calor', calorInfo);
    }
    function visCalor() { for (const o of G.calor.children) o.visible = o.userData.tipo === 'sup' ? st.capas.superficie : st.capas.calor && !st.capas.superficie; }

    function posJugador(d, t) { const p = interp(d.pista, t); return p ? {x: p[1], y: p[2]} : {x: 0, y: 0}; }
    function poseedor(t) { if (!st.esc || !st.esc.balon) return null; const p = interp(st.esc.balon, t); return p && typeof p[4] === 'string' ? p[4] : (st.esc.balon.find(b => b[0] >= t) || [])[4] || null; }

    /* zonas: espacio libre (rayado cian), presión (aro rojo) y textos */
    function dibujarZonas(t) {
      limpiar(G.zonas); const Z = st.esc.zonas || [], etqZ = [];
      for (const z of Z) { if (t < z.t0 || t > z.t1) continue;
        if (z.tipo === 'espacio' && st.capas.espacios) { const sh = new T3.Shape(z.poly.map(([x, y]) => new T3.Vector2(x - L_CANCHA / 2, -(y - A_CANCHA / 2))));
          const tx = cache.rayado || (cache.rayado = texRayado(T3, 'rgba(56,189,248,.9)')); tx.repeat.set(.12, .12);
          const m = new T3.Mesh(new T3.ShapeGeometry(sh), new T3.MeshBasicMaterial({map: tx, color: '#7dd3fc', transparent: true, opacity: .55, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.y = .06; G.zonas.add(m);
          const borde = new T3.LineLoop(new T3.BufferGeometry().setFromPoints(z.poly.map(([x, y]) => W(x, y, .08))), new T3.LineBasicMaterial({color: '#38bdf8'})); G.zonas.add(borde);
          const c = z.poly.reduce((a, p) => [a[0] + p[0] / z.poly.length, a[1] + p[1] / z.poly.length], [0, 0]); etqZ.push({p: W(c[0], c[1], .5), txt: z.titulo || 'Espacio libre', sub: z.sub, cls: 'esp'}); }
        if (z.tipo === 'presion' && st.capas.presion) { const jd = J.get(z.sobre); if (!jd) continue; const p = posJugador(jd.d, t);
          for (const [r1, r2, o] of [[0, 3.2, .18], [2.6, 3.1, .7], [5.2, 5.5, .35]]) { const m = new T3.Mesh(new T3.RingGeometry(r1, r2, 40), new T3.MeshBasicMaterial({color: '#ef4444', transparent: true, opacity: o, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.copy(W(p.x, p.y, .07)); G.zonas.add(m); }
          etqZ.push({p: W(p.x, p.y, 3.2), txt: z.titulo || 'Presión alta', sub: z.sub, cls: 'pre'}); } }
      st.etqZonas = etqZ;
    }
    /* línea defensiva, formación y movimientos colectivos (se calculan de las posiciones de la escena) */
    function dibujarEstructura(t) {
      limpiar(G.lineas); limpiar(G.form); limpiar(G.mov); const E = st.esc;
      if (st.capas.lineas) for (const eq of ['V', 'L']) { const def = E.jugadores.filter(d => d.eq === eq && d.linea === 'def').map(d => posJugador(d, t)).sort((a, b) => a.y - b.y); if (def.length < 2) continue;
        const col = eq === 'V' ? '#ef4444' : '#2ee6c5'; const pts = def.map(p => W(p.x, p.y, .1)); const l = tubo(pts, col, .09, .9); if (l) G.lineas.add(l);
        const xm = def.reduce((a, p) => a + p.x, 0) / def.length; const banda = new T3.Mesh(new T3.PlaneGeometry(4, A_CANCHA), new T3.MeshBasicMaterial({color: col, transparent: true, opacity: .12, depthWrite: false})); banda.rotation.x = -Math.PI / 2; banda.position.copy(W(xm, 34, .05)); G.lineas.add(banda); }
      if (st.capas.formacion) for (const eq of ['L', 'V']) for (const lin of ['def', 'med', 'del']) { const P = E.jugadores.filter(d => d.eq === eq && d.linea === lin).map(d => posJugador(d, t)).sort((a, b) => a.y - b.y); if (P.length < 2) continue;
        G.form.add(new T3.Line(new T3.BufferGeometry().setFromPoints(P.map(p => W(p.x, p.y, .12))), new T3.LineBasicMaterial({color: eq === 'L' ? '#a7f3d0' : '#fecaca', transparent: true, opacity: .8}))); }
      if (st.capas.movimientos) for (const d of E.jugadores) { if (d.eq !== 'L' || d.arquero) continue; const a = posJugador(d, t), b = posJugador(d, Math.min(st.dur, t + 2)); const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy); if (L < 1.5) continue;
        const fl = new T3.ArrowHelper(new T3.Vector3(dx, 0, dy).normalize(), W(a.x, a.y, .15), L, 0x2ee6c5, Math.min(1.6, L * .35), .9); fl.line.material.transparent = true; fl.line.material.opacity = .85; G.mov.add(fl); }
    }

    function actualizar(dt, forzar) {
      const E = st.esc; if (!E) return; const t = st.t, por = poseedor(t);
      for (const [id, j] of J) {
        const p = posJugador(j.d, t), q = posJugador(j.d, Math.min(st.dur, t + .25)), dx = q.x - p.x, dy = q.y - p.y, vel = Math.hypot(dx, dy) / .25;
        if (vel > .3) { let dest = Math.atan2(dx, dy), dif = dest - j.dir; while (dif > Math.PI) dif -= 2 * Math.PI; while (dif < -Math.PI) dif += 2 * Math.PI; j.dir += dif * Math.min(1, (forzar ? 1 : dt * 8)); }
        else if (forzar || dt) { const b = interp(E.balon, t); if (b) { const dest = Math.atan2(b[1] - p.x, b[2] - p.y); let dif = dest - j.dir; while (dif > Math.PI) dif -= 2 * Math.PI; while (dif < -Math.PI) dif += 2 * Math.PI; j.dir += dif * Math.min(1, forzar ? 1 : dt * 3); } }
        j.obj.position.copy(W(p.x, p.y)); j.obj.rotation.y = j.dir; animarJugador(j.obj, vel, st.play ? dt * st.vel : 0, !st.play);
        if (!st.play && forzar) { j.obj.userData.fase = t * (4 + Math.min(vel, 9) * 1.25) + j.d.id.length; animarJugador(j.obj, vel, 0, true); }
        j.aro.position.copy(W(p.x, p.y, .03)); const foco = id === por; j.aro.scale.setScalar(foco ? 1.35 + Math.sin(performance.now() / 260) * .08 : 1); j.aro.material.opacity = foco ? .95 : j.d.eq === 'L' ? .6 : .25; j.x = p.x; j.y = p.y; j.vel = vel;
      }
      const b = interp(E.balon, t); if (b && balon) { balon.position.copy(W(b[1], b[2], (b[3] || 0) + .16)); balon.rotation.x += (dt || 0) * 8 * st.vel; balon.userData.sombra.position.set(balon.position.x, .02, balon.position.z); }
      /* estela 4D */
      const jf = J.get(st.foco || por); fantasmas.forEach((f, k) => { const tk = t - (k + 1) * .32; const ver = st.capas.estela && st.modo === '4d' && jf && tk > 0;
        f.visible = !!ver; if (!ver) return; const p = posJugador(jf.d, tk), q = posJugador(jf.d, tk + .2); f.position.copy(W(p.x, p.y)); f.rotation.y = Math.atan2(q.x - p.x, q.y - p.y) || jf.dir; f.userData.fase = tk * 11; animarJugador(f, Math.hypot(q.x - p.x, q.y - p.y) / .2, 0, true);
        f.traverse(x => { if (x.material && x.material.opacity != null) x.material.opacity = .3 - k * .045; }); });
      /* comparación: posiciones de otro momento como figuras translúcidas */
      if (st.capas.comparar && st.compT != null) { if (!compFant.length) for (const d of E.jugadores) { const f = crearJugador(T3, cache, {color: d.eq === 'L' ? '#a78bfa' : '#cbd5e1'}, 0, true); G.comp.add(f); compFant.push([d, f]); }
        for (const [d, f] of compFant) { const p = posJugador(d, st.compT); f.position.copy(W(p.x, p.y)); f.visible = true; animarJugador(f, 0, 0, true); } }
      else compFant.forEach(([, f]) => f.visible = false);
      G.tray.visible = st.capas.balon; if (st.capas.balon && (forzar || st.play)) trayHasta(t);
      dibujarZonas(t); dibujarEstructura(t); visCalor();
      G.estela.visible = st.modo === '4d';
    }

    /* cámaras */
    const camaras = {
      tv: (b) => { const f = cam.aspect < 1.1 ? .78 : 1; return {pos: new T3.Vector3(b.x * .9 - 3, 15 * f + 2, b.z * .35 + 34 * f), mira: new T3.Vector3(b.x * .95 + 2, 0, b.z * .7)}; },
      aerea: (b) => { const f = cam.aspect < 1.1 ? 1.25 : 1; return {pos: new T3.Vector3(b.x * .6 - 6, 58 * f, 22 * f), mira: new T3.Vector3(b.x * .6, 0, 0)}; },
      arco: (b) => ({pos: new T3.Vector3(L_CANCHA / 2 + 11, 7.5, b.z * .25), mira: new T3.Vector3(b.x, .8, b.z)}),
      cesped: (b, j) => { const d = j ? new T3.Vector3(Math.sin(j.dir), 0, Math.cos(j.dir)) : new T3.Vector3(1, 0, 0); const o = j ? j.obj.position : b; return {pos: o.clone().addScaledVector(d, -7).add(new T3.Vector3(2.2, 2.3, 1.8)), mira: o.clone().addScaledVector(d, 9).add(new T3.Vector3(0, 1.1, 0))}; },
      entrenador: (b) => ({pos: new T3.Vector3(Math.max(-30, Math.min(30, b.x * .5)), 2.3, 39), mira: new T3.Vector3(b.x, .9, b.z)}),
      libre: (b) => { const o = st.orb; return {pos: new T3.Vector3(b.x + o.dist * Math.sin(o.pol) * Math.sin(o.az), o.dist * Math.cos(o.pol), b.z + o.dist * Math.sin(o.pol) * Math.cos(o.az)), mira: b.clone()}; }
    };
    function moverCamara(dt, inst) {
      if (st.modo === '2d') return;
      const b = balon ? balon.position.clone() : new T3.Vector3(); b.y = 0; const j = J.get(st.foco || poseedor(st.t));
      const obj = (camaras[st.camNom] || camaras.tv)(b, j), k = inst ? 1 : 1 - Math.exp(-dt * (st.camNom === 'cesped' ? 4 : 2.2));
      st.camPos.lerp(obj.pos, k); st.camMira.lerp(obj.mira, k); cam.position.copy(st.camPos); cam.lookAt(st.camMira);
      cam.fov = st.camNom === 'cesped' ? 50 : st.camNom === 'entrenador' ? 44 : 38; cam.updateProjectionMatrix();
    }

    /* etiquetas HTML proyectadas (texto nítido en cualquier resolución) */
    const v3 = new T3.Vector3();
    function etiquetas() {
      const w = host.clientWidth, h = host.clientHeight, c = st.modo === '2d' ? cam2d : cam, ver = st.capas.etiquetas;
      for (const [, j] of J) { if (!j.etq) continue; if (!ver || !j.d.nombre) { j.etq.hidden = true; continue; }
        v3.copy(j.obj.position); v3.y = 2.35; v3.project(c); const fuera = v3.z > 1 || v3.x < -1.1 || v3.x > 1.1 || v3.y < -1.1 || v3.y > 1.1; j.etq.hidden = fuera;
        if (!fuera) j.etq.style.transform = `translate(${((v3.x + 1) / 2 * w).toFixed(1)}px,${((1 - v3.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`; }
      let zl = capaHTML.querySelectorAll('.adv-zona'); const Z = st.etqZonas || [];
      while (zl.length < Z.length) { const e = document.createElement('span'); e.className = 'adv-zona'; capaHTML.appendChild(e); zl = capaHTML.querySelectorAll('.adv-zona'); }
      zl.forEach((e, i) => { const z = Z[i]; if (!z || !ver) { e.hidden = true; return; } v3.copy(z.p); v3.project(c); e.hidden = v3.z > 1;
        const html = esc_(z.txt) + (z.sub ? '<small>' + esc_(z.sub) + '</small>' : ''); if (e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; } e.className = 'adv-zona ' + z.cls;
        e.style.transform = `translate(${((v3.x + 1) / 2 * w).toFixed(1)}px,${((1 - v3.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`; });
    }

    function tam() { const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      const asp = w / h, mw = 60, mh = 38; let hw = mw, hh = mw / asp; if (hh < mh) { hh = mh; hw = mh * asp; } Object.assign(cam2d, {left: -hw, right: hw, top: hh, bottom: -hh}); cam2d.updateProjectionMatrix(); }
    const ro = new ResizeObserver(tam); ro.observe(host); tam();

    function cuadro(ahora) {
      st.raf = requestAnimationFrame(cuadro); const dt = Math.min(.05, (ahora - (st.ult || ahora)) / 1000); st.ult = ahora;
      if (document.hidden || !host.isConnected || st.pausa) return;
      if (st.play && st.esc) { st.t += dt * st.vel; if (st.t >= st.dur) { st.t = st.dur; st.play = false; emitir('play', false); } emitir('t', st.t); actualizar(dt, false); }
      else if (st.esc) { for (const [, j] of J) animarJugador(j.obj, j.vel || 0, dt * .3, false); const por = J.get(poseedor(st.t)); if (por) por.aro.scale.setScalar(1.35 + Math.sin(ahora / 260) * .08); }
      moverCamara(dt, false); ren.render(scene, st.modo === '2d' ? cam2d : cam); etiquetas();
    }
    st.raf = requestAnimationFrame(cuadro);

    /* control libre con dedo o mouse (rotación y zoom), y con teclado */
    const punt = new Map(); let d0 = 0;
    cv.addEventListener('pointerdown', e => { punt.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); if (st.camNom !== 'libre' && st.modo !== '2d') { api.camara('libre'); } });
    cv.addEventListener('pointermove', e => { if (!punt.has(e.pointerId)) return; const [px, py] = punt.get(e.pointerId); punt.set(e.pointerId, [e.clientX, e.clientY]);
      if (punt.size === 1) { st.orb.az -= (e.clientX - px) * .006; st.orb.pol = Math.max(.15, Math.min(1.45, st.orb.pol - (e.clientY - py) * .005)); }
      else if (punt.size === 2) { const [a, b] = [...punt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0) st.orb.dist = Math.max(8, Math.min(140, st.orb.dist * d0 / d)); d0 = d; } });
    const fin = e => { punt.delete(e.pointerId); d0 = 0; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (st.camNom !== 'libre') api.camara('libre'); st.orb.dist = Math.max(8, Math.min(140, st.orb.dist * (1 + Math.sign(e.deltaY) * .08))); }, {passive: false});
    cv.addEventListener('keydown', e => { const o = st.orb, k = e.key; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-'].includes(k)) return; e.preventDefault(); if (st.camNom !== 'libre') api.camara('libre');
      if (k === 'ArrowLeft') o.az += .12; if (k === 'ArrowRight') o.az -= .12; if (k === 'ArrowUp') o.pol = Math.max(.15, o.pol - .08); if (k === 'ArrowDown') o.pol = Math.min(1.45, o.pol + .08); if (k === '+') o.dist = Math.max(8, o.dist * .9); if (k === '-') o.dist = Math.min(140, o.dist * 1.1); });

    const api = {
      version: VERSION, calidad, three: T3.REVISION,
      cargarEscena, get t() { return st.t; }, get duracion() { return st.dur; }, get reproduciendo() { return st.play; }, get escena() { return st.esc; },
      tiempo(t) { st.t = Math.max(0, Math.min(st.dur, +t || 0)); actualizar(0, true); emitir('t', st.t); },
      reproducir(on) { if (on == null) on = !st.play; if (on && st.t >= st.dur) st.t = 0; st.play = !!on; st.ult = 0; emitir('play', st.play); },
      velocidad(v) { st.vel = Math.max(.1, Math.min(4, +v || 1)); emitir('vel', st.vel); },
      camara(n) { if (!camaras[n]) return; if (n === 'libre') { const d = cam.position.clone().sub(st.camMira); st.orb.dist = Math.max(8, d.length()); st.orb.pol = Math.acos(Math.max(-1, Math.min(1, d.y / st.orb.dist))); st.orb.az = Math.atan2(d.x, d.z); } st.camNom = n; if (st.modo === '2d') api.modo('3d'); emitir('camara', n); },
      get camaraActual() { return st.camNom; },
      modo(m) { st.modo = m === '2d' || m === '3d' ? m : '4d'; G.estadio = estadio; estadio.visible = st.modo !== '2d'; scene.fog.far = st.modo === '2d' ? 2000 : 320; actualizar(0, true); emitir('modo', st.modo); },
      get modoActual() { return st.modo; },
      capa(n, on) { if (!(n in st.capas)) return; st.capas[n] = on == null ? !st.capas[n] : !!on; if (n === 'superficie' && st.capas.superficie) st.capas.calor = true; if (n === 'comparar' && st.compT == null) st.compT = 0; actualizar(0, true); emitir('capa', {n, on: st.capas[n]}); return st.capas[n]; },
      get capas() { return Object.assign({}, st.capas); },
      comparar(t) { st.compT = t; st.capas.comparar = t != null; actualizar(0, true); emitir('capa', {n: 'comparar', on: st.capas.comparar}); },
      foco(id) { st.foco = id || null; },
      ventana(seg) { st.ventana = seg == null ? null : Math.max(1, +seg); if (st.esc) { armarTrayectoria(); actualizar(0, true); } return ventanaEf(); },
      get ventanaActual() { return ventanaEf(); },
      calor(op) { op = op || {}; st.calorRango = op.desde != null ? [op.desde, op.hasta] : null; st.calorEq = op.eq || 'L'; armarCalor(); return calorInfo; },
      get calorInfo() { return calorInfo; },
      miniatura(t, w, h, camNom) { const t0 = st.t, c0 = st.camNom, pos = st.camPos.clone(), mir = st.camMira.clone(); st.t = t; actualizar(0, true); if (camNom) st.camNom = camNom; moverCamara(0, true);
        const W0 = cv.width, H0 = cv.height; ren.setSize(w, h, false); const ca = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix(); ren.render(scene, cam); const url = cv.toDataURL('image/jpeg', .78);
        cam.aspect = ca; cam.updateProjectionMatrix(); ren.setSize(W0 / ren.getPixelRatio(), H0 / ren.getPixelRatio(), false); st.t = t0; st.camNom = c0; st.camPos.copy(pos); st.camMira.copy(mir); actualizar(0, true); return url; },
      captura() { ren.render(scene, st.modo === '2d' ? cam2d : cam); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0);
        const r = ROTULOS[(st.esc && st.esc.tipoDato) || 'simulacion'], f = Math.round(c.width / 60); g.font = `600 ${f}px Inter, Arial, sans-serif`; g.fillStyle = 'rgba(7,16,31,.8)'; const tw = g.measureText(r.t).width; g.fillRect(f * .6, c.height - f * 2.4, tw + f * 1.2, f * 1.8); g.fillStyle = r.c; g.fillText(r.t, f * 1.2, c.height - f * 1.1); return c.toDataURL('image/png'); },
      canvas: cv,
      pausa(on) { st.pausa = !!on; st.ult = 0; }, /* deja de dibujar (p. ej. fuera de pantalla) sin destruir la escena */
      on(ev, fn) { (st.oyentes[ev] = st.oyentes[ev] || []).push(fn); return api; },
      destruir() { cancelAnimationFrame(st.raf); ro.disconnect(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); ren.dispose(); cv.remove(); capaHTML.remove(); }
    };
    if (op.escena) cargarEscena(op.escena);
    moverCamara(0, true);
    return api;
  }

  function esc_(s) { return String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }

  ADX.visual = {version: VERSION, crear, cargarThree, calorKDE, leyendaCalor, colorRampa, interp, areaPoligono, rotulos: ROTULOS, cancha: {largo: L_CANCHA, ancho: A_CANCHA}};
})();
