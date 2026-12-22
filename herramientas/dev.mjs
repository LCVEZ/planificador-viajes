// Construye dist/ y lo sirve en local. Las rutas de la app vuelven a index.html, igual que en producción.
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

await import('./construir.mjs');
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const puerto = Number(process.env.PORT || 5190);
const { headers } = JSON.parse(await fs.readFile(path.join(dist, '../vercel.json'), 'utf8'));
const comunes = Object.fromEntries(headers[0].headers.map((h) => [h.key, h.value]));
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.pdf': 'application/pdf',
};

http.createServer(async (req, res) => {
  const pedido = path.join(dist, path.normalize(decodeURIComponent(new URL(req.url, 'http://local').pathname)));
  const existe = pedido.startsWith(dist) && (await fs.stat(pedido).then((s) => s.isFile(), () => false));
  const archivo = existe ? pedido : path.join(dist, 'index.html');
  res.writeHead(200, { ...comunes, 'content-type': TIPOS[path.extname(archivo)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  res.end(await fs.readFile(archivo));
}).listen(puerto, () => console.log(`http://localhost:${puerto}`));
