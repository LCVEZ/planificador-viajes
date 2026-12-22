// Prepara dist/: JavaScript en piezas con huella, CSS dentro del HTML y lista de archivos para usar sin conexión.
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fuente = path.join(raiz, 'publico');
const dist = path.join(raiz, 'dist');
const huella = (b) => createHash('sha256').update(b).digest('hex').slice(0, 10);

await fs.rm(dist, { recursive: true, force: true });
await fs.cp(fuente, dist, {
  recursive: true,
  filter: (o) => !/^[\\/](js([\\/]|$)|estilos\.css$|sw\.js$|index\.html$)/.test(o.slice(fuente.length)),
});

// Leaflet y PDF.js se copian desde sus paquetes y solo se bajan cuando hacen falta.
const VENDOR = {
  'leaflet/leaflet.js': 'leaflet/dist/leaflet.js',
  'leaflet/leaflet.css': 'leaflet/dist/leaflet.css',
  'leaflet/LICENSE': 'leaflet/LICENSE',
  'pdfjs/pdf.min.mjs': 'pdfjs-dist/build/pdf.min.mjs',
  'pdfjs/pdf.worker.min.mjs': 'pdfjs-dist/build/pdf.worker.min.mjs',
  'pdfjs/LICENSE': 'pdfjs-dist/LICENSE',
};
for (const [destino, origen] of Object.entries(VENDOR)) {
  const a = path.join(dist, 'vendor', destino);
  await fs.mkdir(path.dirname(a), { recursive: true });
  await fs.copyFile(path.join(raiz, 'node_modules', origen), a);
}

const js = await build({
  entryPoints: [path.join(fuente, 'js/app.js')], bundle: true, minify: true, format: 'esm', target: 'es2021', external: ['/vendor/*'],
  outdir: path.join(dist, 'js'), entryNames: 'app-[hash]', metafile: true,
});
const app = `/js/${path.basename(Object.keys(js.metafile.outputs)[0])}`;

const css = (await transform(await fs.readFile(path.join(fuente, 'estilos.css'), 'utf8'), { loader: 'css', minify: true, target: ['chrome100', 'safari15'] })).code.trim();
const html = (await fs.readFile(path.join(fuente, 'index.html'), 'utf8'))
  .replace('<!--ESTILOS-->', () => `<style>${css}</style>`)
  .replace('<!--APP-->', () => `<script src="${app}" type="module"></script>`);
await fs.writeFile(path.join(dist, 'index.html'), html);

const carpeta = async (c) => (await fs.readdir(path.join(dist, c), { withFileTypes: true })).filter((f) => f.isFile()).map((f) => `/${c}/${f.name}`);
const archivos = ['/', app, '/tema.js', '/manifest.webmanifest', ...(await carpeta('iconos')), ...(await carpeta('fuentes')), ...(await carpeta('fotos')), ...(await carpeta('ejemplos')),
  ...Object.keys(VENDOR).filter((v) => !v.endsWith('LICENSE')).map((v) => `/vendor/${v}`)];
const sw = (await fs.readFile(path.join(fuente, 'sw.js'), 'utf8'))
  .replace('__VERSION__', huella(html))
  .replace('__ARCHIVOS__', JSON.stringify(archivos));
await fs.writeFile(path.join(dist, 'sw.js'), (await transform(sw, { minify: true })).code);

console.log(`dist listo: ${archivos.length} archivos para usar sin conexión, HTML ${(html.length / 1024).toFixed(0)} KB`);
