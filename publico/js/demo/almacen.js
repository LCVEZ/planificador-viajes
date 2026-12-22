// Clave y valor sobre IndexedDB para el servidor simulado.
export function crearAlmacen(nombre = 'viaje-servidor') {
  let base;
  const abrir = () => {
    base ??= new Promise((ok, mal) => {
      const r = indexedDB.open(nombre, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
    return base;
  };
  const tx = async (modo, fn) => {
    const b = await abrir();
    return new Promise((ok, mal) => {
      const t = b.transaction('kv', modo);
      const r = fn(t.objectStore('kv'));
      t.oncomplete = () => ok(r?.result);
      t.onerror = () => mal(t.error);
      t.onabort = () => mal(t.error);
    });
  };
  const rango = (prefijo) => IDBKeyRange.bound(prefijo, `${prefijo}\uffff`);
  return {
    leer: (k) => tx('readonly', (s) => s.get(k)),
    escribir: (k, v) => tx('readwrite', (s) => s.put(v, k)),
    borrar: (k) => tx('readwrite', (s) => s.delete(k)),
    listar: (prefijo) => tx('readonly', (s) => s.getAll(rango(prefijo))),
    borrarPrefijo: (prefijo) => tx('readwrite', (s) => s.delete(rango(prefijo))),
    vaciar: () => tx('readwrite', (s) => s.clear()),
  };
}
