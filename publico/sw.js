// Guarda la app para abrirla sin internet. La pagina se pide primero a la red; lo que no cambia sale de la cache.
const CACHE = 'viaje-__VERSION__';
const BASE = __ARCHIVOS__;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== 'viaje-fotos' && k !== 'viaje-mapas').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Los mapas que ya viste quedan para verlos sin red. Solo lo visto: OpenStreetMap no permite bajarlos por lotes.
  if (url.hostname === 'tile.openstreetmap.org') {
    e.respondWith((async () => {
      const c = await caches.open('viaje-mapas');
      const g = await c.match(e.request);
      if (g) return g;
      const r = await fetch(e.request);
      c.put(e.request, r.clone()).then(async () => {
        const claves = await c.keys();
        if (claves.length > 1500) await c.delete(claves[0]);
      }).catch(() => {});
      return r;
    })());
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const navegar = e.request.mode === 'navigate';
  e.respondWith((async () => {
    const clave = navegar ? '/' : e.request;
    const g = await caches.match(clave);
    if (g) {
      // La pagina abre al instante y se renueva por detras para la proxima vez.
      if (navegar) e.waitUntil(fetch(e.request).then(async (r) => { if (r.ok) await (await caches.open(CACHE)).put(clave, r); }).catch(() => {}));
      return g;
    }
    try {
      const control = new AbortController();
      const tiempo = setTimeout(() => control.abort(), 4000);
      const r = await fetch(e.request, { signal: control.signal });
      clearTimeout(tiempo);
      if (r.ok) (await caches.open(CACHE)).put(clave, r.clone());
      return r;
    } catch {
      throw new Error('sin red');
    }
  })());
});
