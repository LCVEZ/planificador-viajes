// Red primero, para no servir versiones viejas. La copia local se usa sin conexión.
const CACHE = 'planificador-v2';
const ARCHIVOS = [
  './',
  'css/estilos.css',
  'js/main.js',
  'js/viaje.js',
  'js/calendario.js',
  'js/almacen.js',
  'js/ejemplo.js',
  'assets/azulejo.svg',
  'assets/icono.svg',
  'manifest.webmanifest',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c)))),
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return;
  evento.respondWith(
    fetch(request).catch(async () => {
      const copia = await caches.match(request, { ignoreSearch: true });
      return copia ?? Response.error();
    }),
  );
});
