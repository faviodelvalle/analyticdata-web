#!/usr/bin/env node
/* AD Creator Studio · AI Video Engine P1 · generador automático de MP4 de 30 s sin intervención (10-dic-2026).
   Abre la web local en Chromium sin pantalla (Playwright), usa la ruta #creator-auto para armar el video de un partido real
   y lo exporta con el mismo motor del navegador. Después FFmpeg lo normaliza a MP4 H.264 + AAC (pista silenciosa si no hay voz),
   30 fps, yuv420p y faststart: el formato que aceptan iPhone, WhatsApp, Instagram, TikTok y YouTube.
   Costo USD 0: Playwright (Apache-2.0) y FFmpeg (LGPL/GPL, uso como programa externo). Sin IA paga ni claves.
   Uso: node tools/creator_auto_mp4.js [--id <partido>] [--out video.mp4]
   Requiere: npm playwright con Chromium y ffmpeg en el PATH. */
const http = require('http'), fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const {chromium} = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const RAIZ = path.resolve(__dirname, '..'), ID = arg('--id', ''), OUT = path.resolve(arg('--out', 'creator_auto_30s.mp4'));
const TIPOS = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2'};
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(RAIZ, u === '/' ? 'index.html' : u);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, {'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
(async () => { await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${srv.address().port}/`;
 const b = await chromium.launch(); const pg = await b.newPage({viewport: {width: 1280, height: 900}}); const errs = [];
 pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
 try {
  await pg.goto(base + '#creator-auto' + (ID ? '-' + ID : '')); await pg.waitForSelector('#cs-auto-sel', {timeout: 30000});
  const partido = await pg.evaluate(() => document.querySelector('#cs-auto-sel').selectedOptions[0].textContent);
  await pg.click('[data-cs="autogo"]');
  await pg.waitForFunction(() => /Listo:|no pudo|No se puede/.test(document.querySelector('#cs-expst')?.innerText || ''), null, {timeout: 240000});
  const r = await pg.evaluate(async () => { const v = (window.__cs.UI.videos || [])[0]; if (!v) return {err: document.querySelector('#cs-expst')?.innerText};
   const u = new Uint8Array(await v.blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
   const p = window.__cs.proy(); return {b64: btoa(s), tipo: v.blob.type, guion: p.guion, escenas: p.escenas.map(e => [e.tipo, e.titulo, e.dur])}; });
  if (r.err) throw new Error('La exportación no terminó: ' + r.err);
  const crudo = OUT.replace(/\.mp4$/i, '') + '.crudo.' + (r.tipo.includes('mp4') ? 'mp4' : 'webm'); fs.writeFileSync(crudo, Buffer.from(r.b64, 'base64'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', crudo, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-map', '0:v:0', '-map', '0:a:0?', '-map', '1:a:0', '-shortest',
   '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', '30', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '128k', '-t', '30', '-movflags', '+faststart', OUT]);
  fs.unlinkSync(crudo);
  const pr = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size:stream=codec_type,codec_name,width,height', '-of', 'json', OUT]).toString());
  const inf = {archivo: OUT, partido, duracion_s: +(+pr.format.duration).toFixed(2), bytes: +pr.format.size, pistas: pr.streams.map(s => s.codec_type + ':' + s.codec_name + (s.width ? ` ${s.width}x${s.height}` : '')), escenas: r.escenas, errores_consola: errs};
  fs.writeFileSync(OUT.replace(/\.mp4$/i, '') + '.json', JSON.stringify(Object.assign(inf, {guion: r.guion}), null, 1)); console.log(JSON.stringify(inf, null, 1));
 } finally { await b.close(); srv.close(); } })().catch(e => { console.error(e.message || e); process.exit(1); });
