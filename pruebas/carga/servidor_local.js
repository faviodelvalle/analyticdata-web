/* Copia local de la web para medir: gzip, ETag y Cache-Control como GitHub Pages (max-age=600).
   También hace de "Supabase" de mentira para las lecturas del en vivo, con las filas que se le pasen (nunca sale a internet).
   cambia = {'ruta': (texto) => texto} reemplaza un archivo solo en la copia (configuración, horarios).
   Uso como módulo: const s = await require('./servidor_local').abrir({raiz, filas, hist}); s.url; s.pedidos; s.cerrar() */
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.jsonl': 'application/octet-stream'};
exports.abrir = ({raiz = path.resolve(__dirname, '../..'), rest = null, puerto = 0, cambia = {}} = {}) => new Promise((ok) => {
  const cache = new Map(), pedidos = [];
  const srv = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x');
    if (rest && u.pathname.startsWith('/rest/')) { const [st, cuerpo] = rest(u, q) || [404, '{}']; const z = zlib.gzipSync(cuerpo); pedidos.push({ruta: u.pathname + u.search, tipo: 'rest', bytes: z.length, st}); r.writeHead(st, {'Content-Type': 'application/json', 'Content-Encoding': 'gzip', 'Content-Length': z.length}); return r.end(z); }
    const p = path.normalize(path.join(raiz, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
    if (!p.startsWith(raiz) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { pedidos.push({ruta: u.pathname, tipo: 'web', bytes: 0, st: 404}); r.writeHead(404); return r.end(); }
    let c = cache.get(p);
    if (!c) { const rel = path.relative(raiz, p), b = cambia[rel] ? Buffer.from(cambia[rel](fs.readFileSync(p, 'utf8'))) : fs.readFileSync(p), e = path.extname(p), z = /^\.(html|js|css|json|svg)$/.test(e); c = {b: z ? zlib.gzipSync(b, {level: 6}) : b, z, et: '"' + crypto.createHash('md5').update(b).digest('hex') + '"', e}; cache.set(p, c); }
    const h = {'Content-Type': MIME[c.e] || 'application/octet-stream', 'Cache-Control': 'max-age=600', ETag: c.et, Vary: 'Accept-Encoding'};
    if (q.headers['if-none-match'] === c.et) { pedidos.push({ruta: u.pathname, tipo: 'web', bytes: 0, st: 304}); r.writeHead(304, h); return r.end(); }
    if (c.z) h['Content-Encoding'] = 'gzip'; h['Content-Length'] = c.b.length;
    pedidos.push({ruta: u.pathname, tipo: 'web', bytes: c.b.length, st: 200}); r.writeHead(200, h); r.end(c.b);
  }).listen(puerto, '127.0.0.1', () => ok({url: 'http://127.0.0.1:' + srv.address().port, pedidos, cerrar: () => { srv.closeAllConnections(); srv.close(); }}));
});
