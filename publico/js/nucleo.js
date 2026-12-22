// Base de la app: DOM, iconos, datos locales, cola sin internet, archivos y hojas inferiores.
import { atender } from './demo/index.js';

export function h(etiqueta, attrs = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in el && k !== 'list' && k !== 'form') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  poner(el, hijos);
  return el;
}

// Filtra null y false: append(null) escribiria "null" en pantalla.
export function poner(el, hijos) {
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    el.append(hijo);
  }
  return el;
}

const TRAZOS = {
  inicio: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  pin: 'M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12zM12 11.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  documento: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  gasto: 'M3 7h18v12H3zM3 11h18M7 15h3',
  nota: 'M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h5',
  traducir: 'M4 5h9M8.5 3v2M11 5c-.8 3.6-3.4 6.5-6.5 8M6 8c1 2.2 3 4 5.5 5M13 21l4-9 4 9M14.5 18h5',
  mas: 'M4 7h16M4 12h16M4 17h16',
  ajustes: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.9 2.9l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.9-2.9l.1-.1a1.7 1.7 0 00-1.2-2.9H3a2 2 0 110-4h.1a1.7 1.7 0 001.2-2.9l-.1-.1a2 2 0 112.9-2.9l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.9 2.9l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  sol: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  luna: 'M21 13A9 9 0 1111 3a7 7 0 0010 10z',
  camara: 'M4 7h4l2-3h4l2 3h4v13H4zM12 17a4 4 0 100-8 4 4 0 000 8z',
  microfono: 'M12 15a3 3 0 003-3V6a3 3 0 10-6 0v6a3 3 0 003 3zM5 11a7 7 0 0014 0M12 18v3',
  mas2: 'M12 5v14M5 12h14',
  cerrar: 'M6 6l12 12M18 6L6 18',
  abajo: 'M6 9l6 6 6-6',
  check: 'M5 12l5 5 9-10',
  ruta: 'M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM8 17h7a3 3 0 000-6H9a3 3 0 010-6h7',
  avion: 'M3 13l18-8-6 16-3-7z',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z',
  descargar: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  subir: 'M12 16V5M7 9l5-5 5 5M4 20h16',
  basura: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  lapiz: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  buscar: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  altavoz: 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11',
  enlace: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  fijar: 'M9 3h6l-1 7 4 4H6l4-4zM12 14v7',
  reiniciar: 'M4 12a8 8 0 108-8c-2.6 0-4.8 1.2-6.3 3M5 3v4.5h4.5',
  museo: 'M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
  monumento: 'M6 21V8l6-5 6 5v13M3 21h18M10 21v-5h4v5',
  iglesia: 'M12 2v4M10 4h4M6 21v-9l6-5 6 5v9M3 21h18M10 21v-4h4v4',
  mirador: 'M3 19l6-9 4 5 3-3 5 7zM16 7a2 2 0 100-4 2 2 0 000 4z',
  parque: 'M12 21v-6M7 15a5 5 0 115-9 5 5 0 115 9z',
  barrio: 'M4 21V9l5-3v15M9 21V4l7 3v14M16 21v-8l4 2v6M3 21h18',
  mercado: 'M4 9l1-5h14l1 5M4 9a3 3 0 006 0 3 3 0 006 0 3 3 0 004 2.7V20H4v-8.3M9 20v-5h6v5',
  comida: 'M7 3v8a2 2 0 002 2v8M5 3v6M9 3v6M17 3c-2 2-3 5-3 8h3v10',
  cafe: 'M4 9h13v6a5 5 0 01-5 5H9a5 5 0 01-5-5zM17 10h1.5a2.5 2.5 0 010 5H17M8 3v3M12 3v3',
  dulce: 'M5 12a7 7 0 0114 0H5zM4 12h16l-2 8H6z',
  transporte: 'M6 4h12a2 2 0 012 2v10H4V6a2 2 0 012-2zM4 11h16M8 16l-2 4M16 16l2 4',
  cama: 'M3 19v-7h18v7M3 16h18M6 12V8h6v4',
  ticket: 'M4 8V5h16v3a3 3 0 000 6v5H4v-5a3 3 0 000-6zM14 5v14',
  bolsa: 'M5 8h14l1 13H4zM9 11V6a3 3 0 016 0v5',
  telefono: 'M7 3h10v18H7zM11 18h2',
  salud: 'M12 21s-8-5-8-11a4.5 4.5 0 018-3 4.5 4.5 0 018 3c0 6-8 11-8 11z',
  otros: 'M6 12h.01M12 12h.01M18 12h.01',
  alerta: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  nube: 'M7 18a4 4 0 01-.6-8A6 6 0 0118 9.5a4.3 4.3 0 01-1 8.5z',
  lluvia: 'M7 14a4 4 0 01-.6-8A6 6 0 0118 5.5a4.3 4.3 0 01-1 8.5zM8 18l-1 3M12 18l-1 3M16 18l-1 3',
  nieve: 'M7 14a4 4 0 01-.6-8A6 6 0 0118 5.5a4.3 4.3 0 01-1 8.5zM8 19h.01M12 21h.01M16 19h.01',
  tormenta: 'M7 14a4 4 0 01-.6-8A6 6 0 0118 5.5a4.3 4.3 0 01-1 8.5zM13 14l-3 4h4l-2 4',
  identidad: 'M3 6h18v13H3zM9 12a2 2 0 100-4 2 2 0 000 4zM5.5 16a3.5 3.5 0 017 0M15 10h3M15 14h3',
  whatsapp: 'M4 20l1.2-4A8 8 0 118.3 19zM9 9c0 3 3 6 6 6l1-1.5-2-1-1 .7c-.8-.4-1.3-1-1.7-1.7l.7-1-1-2z',
  sinred: 'M2 8.5a15 15 0 0120 0M5 12a10 10 0 0114 0M8.5 15.5a5 5 0 017 0M12 19h.01M3 3l18 18',
};

const NS = 'http://www.w3.org/2000/svg';
export function icono(nombre, tam = 20) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', tam);
  s.setAttribute('height', tam);
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.6');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', TRAZOS[nombre] || TRAZOS.otros);
  s.append(p);
  return s;
}

// ---------- Formatos ----------
const CIUDADES_BASE = { madrid: 'Madrid', toledo: 'Toledo', segovia: 'Segovia', roma: 'Roma', barcelona: 'Barcelona' };
// Objeto vivo: los destinos que agrega el usuario se suman aqui y lo ven todos los modulos.
export const CIUDADES = { ...CIUDADES_BASE };
export const hoyTexto = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const fecha = (t) => new Date(`${t}T12:00:00`);
export const fmtDia = (t, op = { weekday: 'short', day: 'numeric', month: 'short' }) => fecha(t).toLocaleDateString('es-ES', op).replace(/\./g, '');
export const fmtDinero = (n, moneda = 'EUR') => {
  try { return new Intl.NumberFormat('es-ES', { style: 'currency', currency: moneda, maximumFractionDigits: 2 }).format(n || 0); }
  catch { return `${(n || 0).toFixed(2)} ${moneda}`; }
};
export const urlSegura = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : null);

export function distanciaKm(a, b) {
  const R = 6371;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export const fmtDist = (km) => (km < 1 ? `${Math.round(km * 1000)} m` : km < 50 ? `${km.toFixed(1).replace('.', ',')} km` : `${Math.round(km)} km`);
// Lo medido es linea recta; caminando por calles se recorre cerca de un 25% mas.
export const minutosAPie = (km) => Math.max(1, Math.round((km * 1.25 * 60) / 4.8));
export const rutaGoogle = (destino, origen) => {
  // Por nombre Google llega a la puerta exacta del negocio; las coordenadas quedan para sitios propios.
  const d = destino.nombre && destino.ciudad && !destino.propio
    ? encodeURIComponent(`${destino.nombre}, ${CIUDADES[destino.ciudad] || destino.ciudad}`)
    : destino.lat != null ? `${destino.lat},${destino.lng}` : encodeURIComponent(destino.direccion || destino.nombre || '');
  const o = origen ? `&origin=${origen.lat},${origen.lng}` : '';
  return `https://www.google.com/maps/dir/?api=1&destination=${d}${o}&travelmode=walking`;
};

// ---------- Estado ----------
const COLS = ['gastos', 'notas', 'documentos', 'lista', 'lugares', 'eventos', 'ajustes', 'destinos'];
export const E = {
  catalogo: { itinerario: [], lugares: [], eventos: [] },
  col: Object.fromEntries(COLS.map((c) => [c, []])),
  tasas: { por_euro: { EUR: 1 } },
  clima: null,
  enlaces: { vence: 0, mapa: {} },
  vigia: null,
  pronostico: null,
  pos: null,
  pendientes: 0,
};
function actualizarCiudades() {
  for (const k of Object.keys(CIUDADES)) if (!CIUDADES_BASE[k]) delete CIUDADES[k];
  for (const d of E.col.destinos) CIUDADES[d.id] = d.nombre;
}
const oyentes = new Set();
export const alCambiar = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };
// tipo: 'marco' solo cambia la cabecera, 'pos' solo llego la ubicacion; sin tipo cambiaron los datos.
export const avisar = (tipo) => { actualizarCiudades(); oyentes.forEach((f) => f(tipo)); };
// Las animaciones de entrada son para cuando el usuario cambia de pantalla, no para cada repintado.
export const movimiento = { activo: true };

// ---------- IndexedDB ----------
let bdPromesa;
function bd() {
  bdPromesa ??= new Promise((ok, mal) => {
    const r = indexedDB.open('viaje', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('kv');
      r.result.createObjectStore('archivos');
      r.result.createObjectStore('salida', { autoIncrement: true });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
  return bdPromesa;
}
async function tx(tienda, modo, fn) {
  const b = await bd();
  return new Promise((ok, mal) => {
    const t = b.transaction(tienda, modo);
    const r = fn(t.objectStore(tienda));
    t.oncomplete = () => ok(r?.result);
    t.onerror = () => mal(t.error);
    t.onabort = () => mal(t.error);
  });
}
export async function borrarDatosLocales() {
  const b = await bd();
  b.close();
  bdPromesa = null;
  await new Promise((ok) => {
    const r = indexedDB.deleteDatabase('viaje');
    r.onsuccess = r.onerror = r.onblocked = () => ok();
  });
}
const kvLeer = (k) => tx('kv', 'readonly', (s) => s.get(k));
const kvEscribir = (k, v) => tx('kv', 'readwrite', (s) => s.put(v, k));
const archivoLocal = (id) => tx('archivos', 'readonly', (s) => s.get(id));
const archivoGuardarLocal = (id, a) => tx('archivos', 'readwrite', (s) => s.put(a, id));
export const archivosLocales = async () => new Set(await tx('archivos', 'readonly', (s) => s.getAllKeys()));

// ---------- API ----------
// La versión completa llama a un servidor con fetch. En la demo contesta uno simulado, con las mismas rutas.
export async function api(ruta, op = {}) {
  const r = await atender(ruta, op);
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    const e = new Error(d.error || `Error ${r.status}`);
    e.estado = r.status;
    throw e;
  }
  return r;
}
export const apiJson = async (ruta, op) => (await api(ruta, op)).json();

export const reiniciarDemo = () => api('reiniciar', { method: 'POST' });

// ---------- Datos y sincronizacion ----------
async function persistir() {
  await kvEscribir('estado', { catalogo: E.catalogo, col: E.col, tasas: E.tasas, clima: E.clima, enlaces: E.enlaces, vigia: E.vigia, pronostico: E.pronostico });
}
const contarPendientes = async () => { E.pendientes = await tx('salida', 'readonly', (s) => s.count()); };

export async function cargarLocal() {
  const g = await kvLeer('estado');
  if (g) Object.assign(E, { catalogo: g.catalogo, col: { ...E.col, ...g.col }, tasas: g.tasas || E.tasas, clima: g.clima || null, enlaces: g.enlaces || E.enlaces, vigia: g.vigia || null, pronostico: g.pronostico || null });
  actualizarCiudades();
  await contarPendientes();
  return Boolean(g);
}

// La hora de cada ronda cambia siempre: solo cuenta si cambio algo que se vea.
const sinHoras = (k, v) => (['ronda', 'verificado', 'confirmado', 'alertas_verificado', 'detectada', 'ultimo_intento_ok'].includes(k) ? undefined : v);
const sustanciaVigia = (v) => JSON.stringify(v, sinHoras);
const firmaDatos = () => JSON.stringify([E.catalogo, sustanciaVigia(E.vigia), Object.fromEntries(COLS.map((c) => [c, [...E.col[c]].sort((a, b) => String(a.id).localeCompare(String(b.id))).map(({ actualizado: _, ...r }) => r)]))]);

export async function sincronizar() {
  await vaciarSalida();
  const d = await apiJson('todo');
  // Lo que aun no sube sigue mandando: no se pisa con la copia del servidor.
  const pendientes = await tx('salida', 'readonly', (s) => s.getAll());
  const col = d.colecciones;
  for (const p of pendientes) {
    if (p.tipo === 'put') col[p.col] = [...col[p.col].filter((r) => r.id !== p.id), p.dato];
    if (p.tipo === 'del') col[p.col] = col[p.col].filter((r) => r.id !== p.id);
  }
  // Si nada cambio no se toca la pantalla: repintar sin motivo es lo que producia los destellos.
  const antes = firmaDatos();
  // Si el servidor no pudo leer la vigilancia se conserva la ultima copia: borrarla repintaria sin motivo.
  Object.assign(E, { catalogo: d.catalogo, col, vigia: d.vigia ?? E.vigia });
  await persistir();
  if (firmaDatos() !== antes) avisar();
  actualizarClima().catch(() => {});
  prepararSinInternet();
  apiJson('tasas').then(async (t) => { E.tasas = t; await persistir(); }).catch(() => {});
}

let vaciando = false;
export async function vaciarSalida() {
  if (vaciando) return;
  vaciando = true;
  const pendientesAntes = E.pendientes;
  try {
    const b = await bd();
    for (;;) {
      const fila = await new Promise((ok, mal) => {
        const r = b.transaction('salida').objectStore('salida').openCursor();
        r.onsuccess = () => ok(r.result ? { clave: r.result.key, v: r.result.value } : null);
        r.onerror = () => mal(r.error);
      });
      if (!fila) break;
      const p = fila.v;
      try {
        if (p.tipo === 'put') await api(`col/${p.col}/${p.id}`, { method: 'PUT', body: JSON.stringify(p.dato) });
        else if (p.tipo === 'del') await api(`col/${p.col}/${p.id}`, { method: 'DELETE' });
        else if (p.tipo === 'archivo') await subirPartes(p.id);
        else if (p.tipo === 'borrar-archivo') await api(`archivo/${p.id}`, { method: 'DELETE' });
      } catch (e) {
        // El servidor rechazo este cambio para siempre: si se queda, bloquea todo lo que viene detras.
        if (!(e.estado >= 400 && e.estado < 500 && ![408, 425, 429].includes(e.estado))) throw e;
        aviso(`No se pudo subir un cambio: ${e.message}`, 'mal');
      }
      await tx('salida', 'readwrite', (s) => s.delete(fila.clave));
    }
  } catch (e) {
    // Sin red o error temporal: la cola queda intacta y se reintenta luego.
    console.warn('Cola pendiente:', e.message);
  } finally {
    vaciando = false;
    await contarPendientes();
    if (E.pendientes !== pendientesAntes) avisar('marco');
  }
}

export const nuevoId = () => crypto.randomUUID();

export async function guardar(col, dato) {
  const reg = { ...dato, id: dato.id || nuevoId(), actualizado: Date.now() };
  E.col[col] = [...E.col[col].filter((r) => r.id !== reg.id), reg];
  await persistir();
  await tx('salida', 'readwrite', (s) => s.add({ tipo: 'put', col, id: reg.id, dato: reg }));
  await contarPendientes();
  avisar();
  vaciarSalida().catch(() => {});
  return reg;
}

export async function borrar(col, id) {
  E.col[col] = E.col[col].filter((r) => r.id !== id);
  await persistir();
  await tx('salida', 'readwrite', (s) => s.add({ tipo: 'del', col, id }));
  await contarPendientes();
  avisar();
  vaciarSalida().catch(() => {});
}

// ---------- Archivos ----------
const TAM_PARTE = 3 * 1024 * 1024;

async function subirPartes(id) {
  const a = await archivoLocal(id);
  if (!a) return;
  const partes = Math.max(1, Math.ceil(a.blob.size / TAM_PARTE));
  for (let n = 0; n < partes; n += 1) {
    await api(`archivo/${id}/${n}`, { method: 'PUT', body: a.blob.slice(n * TAM_PARTE, (n + 1) * TAM_PARTE), headers: { 'content-type': 'application/octet-stream' } });
  }
  await api(`archivo/${id}/fin`, { method: 'POST', body: JSON.stringify({ partes, tipo: a.blob.type, nombre: a.nombre }) });
}

export async function guardarArchivo(id, blob, nombre) {
  await archivoGuardarLocal(id, { blob, nombre });
  await tx('salida', 'readwrite', (s) => s.add({ tipo: 'archivo', id }));
  await contarPendientes();
}

export async function borrarArchivo(id) {
  await tx('archivos', 'readwrite', (s) => s.delete(id));
  await tx('salida', 'readwrite', (s) => s.add({ tipo: 'borrar-archivo', id }));
  await contarPendientes();
  vaciarSalida().catch(() => {});
}

export async function obtenerArchivo(id) {
  const a = await archivoLocal(id);
  if (a) return a.blob;
  const r = await api(`archivo/${id}`);
  const blob = await r.blob();
  await archivoGuardarLocal(id, { blob, nombre: id });
  return blob;
}

export async function descargarTodos(alAvance) {
  const locales = await archivosLocales();
  const faltan = E.col.documentos.filter((d) => d.archivo && !locales.has(d.archivo));
  let hechos = 0;
  for (const d of faltan) {
    await obtenerArchivo(d.archivo);
    hechos += 1;
    alAvance?.(hechos, faltan.length);
  }
  return faltan.length;
}

// Reduce las fotos del telefono: una foto de 12 MP pasa de varios MB a unos cientos de KB.
export async function comprimirImagen(archivo, lado = 2000, calidad = 0.82) {
  try {
    const bmp = await createImageBitmap(archivo);
    const escala = Math.min(1, lado / Math.max(bmp.width, bmp.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(bmp.width * escala);
    lienzo.height = Math.round(bmp.height * escala);
    lienzo.getContext('2d').drawImage(bmp, 0, 0, lienzo.width, lienzo.height);
    bmp.close();
    return await new Promise((ok) => lienzo.toBlob(ok, 'image/jpeg', calidad));
  } catch {
    return archivo; // Formato que el navegador no sabe abrir: se guarda tal cual.
  }
}

export async function miniatura(archivo) {
  try {
    const b = archivo.type === 'application/pdf' ? await miniaturaPdf(archivo) : await comprimirImagen(archivo, 320, 0.6);
    if (!b || !b.type.startsWith('image/')) return null;
    return await new Promise((ok) => {
      const f = new FileReader();
      f.onload = () => ok(f.result);
      f.readAsDataURL(b);
    });
  } catch { return null; }
}

let pdfjs;
export async function cargarPdf(blob) {
  if (!pdfjs) {
    pdfjs = await import('/vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
  }
  return pdfjs.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
}
async function miniaturaPdf(blob) {
  const pdf = await cargarPdf(blob);
  const pag = await pdf.getPage(1);
  const v = pag.getViewport({ scale: 320 / pag.getViewport({ scale: 1 }).width });
  const c = document.createElement('canvas');
  c.width = v.width;
  c.height = v.height;
  await pag.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.6));
}

// Con la app abierta se pide lo ultimo verificado cada 5 minutos, sin repintar si no cambio.
export async function refrescarVigia() {
  const nuevo = await apiJson('vigia');
  const cambio = sustanciaVigia(nuevo) !== sustanciaVigia(E.vigia);
  E.vigia = nuevo;
  await persistir();
  if (cambio) avisar();
}

// Todo queda en el telefono apenas hay señal: documentos, enlaces para WhatsApp y fotos.
let preparando = false;
export async function prepararSinInternet() {
  if (preparando || !navigator.onLine) return;
  preparando = true;
  try {
    navigator.storage?.persist?.();
    await descargarTodos();
    await renovarEnlaces();
    await actualizarPronostico();
    await precargarFotos();
  } catch (e) { console.warn('Sin internet completo:', e.message); } finally { preparando = false; }
}
async function renovarEnlaces() {
  const ids = E.col.documentos.map((d) => d.archivo).filter(Boolean);
  const faltan = ids.some((i) => !E.enlaces.mapa[i]);
  if (!faltan && E.enlaces.vence - Date.now() > 2 * 86400000) return;
  const r = await apiJson('enlaces', { method: 'POST', body: JSON.stringify({ ids }) });
  E.enlaces = { vence: r.vence, mapa: r.enlaces };
  await persistir();
}
async function precargarFotos() {
  const urls = [...new Set(E.catalogo.lugares.map((l) => l.foto).filter(Boolean))];
  const c = await caches.open('viaje-fotos');
  for (const u of urls) {
    if (!(await c.match(u))) {
      const r = await fetch(u);
      if (r.ok) await c.put(u, r);
    }
  }
}
export const enlaceDe = (d) => (E.enlaces.vence > Date.now() ? E.enlaces.mapa[d.archivo] : null);

// ---------- WhatsApp y descargas ----------
export function limpiarNumero(t) {
  let n = String(t || '').replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  return n.length >= 8 && n.length <= 15 ? n : null;
}
export const nombreArchivo = (d) => `${d.titulo.replace(/[<>:"/\\|?*]/g, '-')}.${(d.tipo_archivo || '').includes('pdf') ? 'pdf' : 'jpg'}`;
const aFile = (blob, d) => new File([blob], nombreArchivo(d), { type: blob.type || d.tipo_archivo || 'application/octet-stream' });
export const puedeCompartirArchivos = () => Boolean(navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }));
export async function compartirDocumento(d, blob) {
  const f = aFile(blob, d);
  try { await navigator.share({ files: [f], title: d.titulo }); return true; } catch (e) {
    if (e.name === 'AbortError') return true;
    return false;
  }
}
// En el iPhone instalado como app una descarga directa deja atrapado en la vista previa: va por Compartir, que trae Guardar en Archivos.
export async function guardarEnTelefono(d, blob) {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
  if (ios && puedeCompartirArchivos() && (await compartirDocumento(d, blob))) return;
  descargarBlob(blob, nombreArchivo(d));
}

// ---------- Hojas inferiores ----------
const pila = [];
export function hoja(titulo, contenido, { alCerrar, ancha } = {}) {
  // Un solo history.back por hoja: dos toques seguidos en la X sacaban de la pantalla actual.
  const volver = () => {
    if (!pila.includes(entrada)) return Promise.resolve();
    if (!entrada.fin) {
      entrada.fin = new Promise((ok) => { entrada.listo = ok; });
      history.back();
    }
    return entrada.fin;
  };
  const entrada = { alCerrar };
  const cerrarBtn = h('button', { class: 'btn-icono', 'aria-label': 'Cerrar', onclick: volver }, icono('cerrar'));
  const panel = h('div', { class: `hoja${ancha ? ' hoja-ancha' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo },
    h('div', { class: 'hoja-asa' }),
    h('header', { class: 'hoja-cab' }, h('h2', {}, titulo), cerrarBtn),
    h('div', { class: 'hoja-cuerpo' }, contenido));
  const fondo = h('div', { class: 'hoja-fondo', onclick: (e) => { if (e.target === fondo) volver(); } }, panel);
  document.body.append(fondo);
  document.body.classList.add('con-hoja');
  requestAnimationFrame(() => fondo.classList.add('abierta'));
  history.pushState({ hoja: pila.length + 1 }, '', location.href);
  entrada.fondo = fondo;
  pila.push(entrada);
  return { cerrar: volver };
}
// Al vencer la sesion no debe quedar ninguna hoja abierta encima de la pantalla de acceso.
export function quitarHojas() {
  while (pila.length) pila.pop().fondo.remove();
  document.body.classList.remove('con-hoja');
}
export function cerrarHojaSuperior() {
  const e = pila.pop();
  if (!e) return false;
  e.fondo.classList.remove('abierta');
  setTimeout(() => e.fondo.remove(), 240);
  if (!pila.length) document.body.classList.remove('con-hoja');
  e.alCerrar?.();
  e.listo?.();
  return true;
}
export const hayHoja = () => pila.length > 0;

export const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

export function aviso(texto, tipo = '') {
  document.querySelectorAll('.aviso').forEach((a) => a.remove());
  const t = h('div', { class: `aviso ${tipo}`, role: 'status' }, texto);
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add('visible'));
  setTimeout(() => { t.classList.remove('visible'); setTimeout(() => t.remove(), 300); }, 3200);
}

export function confirmar(titulo, texto, accion = 'Borrar') {
  return new Promise((ok) => {
    let resultado = false;
    const h1 = hoja(titulo, h('div', {},
      h('p', { class: 'tenue' }, texto),
      h('div', { class: 'fila-botones' },
        h('button', { class: 'btn', onclick: () => h1.cerrar() }, 'Cancelar'),
        h('button', { class: 'btn peligro', onclick: () => { resultado = true; h1.cerrar(); } }, accion))),
    { alCerrar: () => ok(resultado) });
  });
}

// ---------- Movimiento ----------
export function contador(el, hasta, formato = (n) => Math.round(n)) {
  const inicio = performance.now();
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!movimiento.activo || reducir) { el.textContent = formato(hasta); return el; }
  el.textContent = formato(0);
  const paso = (t) => {
    const p = Math.min(1, (t - inicio) / 700);
    el.textContent = formato(hasta * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
  return el;
}

const observador = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) { e.target.classList.add('visto'); observador.unobserve(e.target); }
}, { rootMargin: '0px 0px -30px 0px' }) : null;
export function aparecer(raiz) {
  for (const el of raiz.querySelectorAll('.aparece')) {
    if (observador && movimiento.activo) observador.observe(el); else el.classList.add('visto');
  }
}

// ---------- Ubicacion ----------
let vigilando = null;
export function vigilarUbicacion(alError) {
  if (vigilando !== null || !navigator.geolocation) { if (!navigator.geolocation) alError?.(); return; }
  vigilando = navigator.geolocation.watchPosition((p) => {
    const primera = !E.pos;
    E.pos = { lat: p.coords.latitude, lng: p.coords.longitude, precision: p.coords.accuracy };
    document.dispatchEvent(new CustomEvent('ubicacion'));
    actualizarClima().catch(() => {});
    if (primera) avisar('pos');
  }, () => { vigilando = null; alError?.(); }, { enableHighAccuracy: true, maximumAge: 30000, timeout: 15000 });
}
// Si ya dio permiso antes se usa su posicion sin volver a preguntar.
export async function ubicacionSiHayPermiso() {
  try {
    const p = await navigator.permissions?.query({ name: 'geolocation' });
    if (p?.state === 'granted') vigilarUbicacion();
  } catch { /* opcional */ }
}

// ---------- Viaje ----------
function diasEntre(desde, hasta) {
  const salida = [];
  const d = new Date(`${desde}T12:00:00`);
  const fin = new Date(`${hasta || desde}T12:00:00`);
  while (d <= fin && salida.length < 90) {
    salida.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    d.setDate(d.getDate() + 1);
  }
  return salida;
}
// El itinerario del viaje mas los destinos agregados. Si caen el mismo dia, manda el agregado.
export function itinerario() {
  const propios = E.col.destinos.filter((d) => d.desde).flatMap((d) => diasEntre(d.desde, d.hasta).map((fecha) => ({ fecha, ciudad: d.id, titulo: d.nombre, nota: d.nota || '', tipo: 'destino', propio: true })));
  return [...E.catalogo.itinerario, ...propios].sort((a, b) => a.fecha.localeCompare(b.fecha) || Number(Boolean(a.propio)) - Number(Boolean(b.propio)));
}
const delDia = (t) => {
  const dias = itinerario().filter((d) => d.fecha === t);
  return dias.find((d) => d.propio) || dias[0] || null;
};
export const diaDeHoy = () => delDia(hoyTexto());
export const todosLugares = () => [...E.catalogo.lugares, ...E.col.lugares];
export function ciudadActual() {
  const d = diaDeHoy();
  if (d?.ciudad) return d.ciudad;
  if (E.pos) {
    let mejor = null;
    for (const l of [...todosLugares().filter((x) => x.lat != null), ...E.col.destinos.filter((x) => x.lat != null).map((x) => ({ ...x, ciudad: x.id }))]) {
      const km = distanciaKm(E.pos, l);
      if (km < 40 && (!mejor || km < mejor.km)) mejor = { km, ciudad: l.ciudad };
    }
    if (mejor) return mejor.ciudad;
  }
  return null;
}
export const ordenCiudades = () => [...new Set([...itinerario().map((d) => d.ciudad).filter(Boolean), ...E.col.destinos.map((d) => d.id)])];
export const ciudadDeFecha = (t) => delDia(t)?.ciudad || null;

// ---------- Colores y fotos segun el lugar ----------
export function paisDe(c) {
  const propio = E.col.destinos.find((d) => d.id === c);
  if (propio) return propio.pais || 'otro';
  return c === 'roma' ? 'it' : 'es';
}
export function ciudadPorDefecto() {
  const hoy = hoyTexto();
  return diaDeHoy()?.ciudad || itinerario().find((d) => d.fecha >= hoy && d.ciudad)?.ciudad || 'madrid';
}
export const fotoDeCiudad = (c) => (CIUDADES_BASE[c] ? `/fotos/${c}.webp` : null);
let escenaPedida = null;
export const pedirEscena = (c) => { escenaPedida = c; };
export const limpiarEscena = () => { escenaPedida = null; };
export const tomarEscena = () => escenaPedida;
// Solo cambian los colores segun el pais: la foto de fondo estorbaba la lectura.
export function mostrarEscena(ciudad) {
  document.documentElement.dataset.pais = paisDe(ciudad);
}
let ultimaVista = null;
export const recordarVista = (c) => { ultimaVista = c; mostrarEscena(c); };
export const volverEscena = () => { if (ultimaVista) mostrarEscena(ultimaVista); };

export const diasDeCiudad = (c) => [...new Set(itinerario().filter((d) => d.ciudad === c).map((d) => d.fecha))];

// ---------- Temperatura ----------
function centroCiudad(c) {
  const propio = E.col.destinos.find((d) => d.id === c);
  if (propio?.lat != null) return { lat: propio.lat, lng: propio.lng };
  const puntos = todosLugares().filter((l) => l.ciudad === c && l.lat != null);
  if (!puntos.length) return null;
  return { lat: puntos.reduce((t, p) => t + p.lat, 0) / puntos.length, lng: puntos.reduce((t, p) => t + p.lng, 0) / puntos.length };
}
// Donde esta si se conoce; si no, la ciudad de hoy o la proxima del viaje.
function puntoDelClima() {
  if (E.pos) return { lat: E.pos.lat, lng: E.pos.lng, lugar: ciudadActual() ? CIUDADES[ciudadActual()] : 'Aquí', aqui: true };
  const hoy = hoyTexto();
  const c = diaDeHoy()?.ciudad || itinerario().find((d) => d.fecha >= hoy && d.ciudad)?.ciudad || ordenCiudades()[0];
  const centro = c && centroCiudad(c);
  return centro ? { ...centro, lugar: CIUDADES[c], aqui: false } : null;
}
let pidiendoClima = false;
export async function actualizarClima(forzar = false) {
  const p = puntoDelClima();
  if (!p || pidiendoClima) return;
  const previo = E.clima;
  const fresco = previo && Date.now() - previo.leido < 15 * 60000 && distanciaKm(previo, p) < 5 && previo.lugar === p.lugar;
  if (fresco && !forzar) return;
  pidiendoClima = true;
  try {
    const d = await apiJson(`clima?lat=${p.lat.toFixed(2)}&lng=${p.lng.toFixed(2)}`);
    E.clima = { ...d, lat: p.lat, lng: p.lng, lugar: p.lugar, leido: Date.now() };
    await persistir();
    avisar('marco');
  } finally { pidiendoClima = false; }
}
// Pronostico de las ciudades que vienen. Se guarda para verlo sin internet.
export async function actualizarPronostico(forzar = false) {
  if (!forzar && E.pronostico && Date.now() - E.pronostico.leido < 3 * 3600000) return;
  const hoy = hoyTexto();
  const ciudades = [...new Set(itinerario().filter((d) => d.ciudad && d.fecha >= hoy).map((d) => d.ciudad))];
  const salida = { leido: Date.now(), ciudades: { ...(E.pronostico?.ciudades || {}) } };
  for (const c of ciudades) {
    const p = centroCiudad(c);
    if (p) salida.ciudades[c] = await apiJson(`pronostico?lat=${p.lat.toFixed(2)}&lng=${p.lng.toFixed(2)}`);
  }
  E.pronostico = salida;
  await persistir();
}

// Una temperatura de hace horas engaña: pasadas 3 horas sin conexion deja de mostrarse.
export const climaVigente = () => (E.clima && Date.now() - E.clima.leido < 3 * 3600000 ? E.clima : null);
export const iconoClima = (cod) => {
  if (cod <= 1) return 'sol';
  if (cod >= 95) return 'tormenta';
  if ((cod >= 71 && cod <= 77) || cod === 85 || cod === 86) return 'nieve';
  if (cod >= 51) return 'lluvia';
  return 'nube';
};
export const ajustes = () => {
  const a = E.col.ajustes.find((r) => r.id === 'general') || {};
  return { yo: a.yo || 'Ana', otro: a.otro || 'Bruno' };
};
export const nombreDe = (quien) => (quien === 'pendiente' ? 'sin definir' : quien === 'otro' ? ajustes().otro : ajustes().yo);

export function chips(opciones, valor, alElegir, extra = '') {
  return h('div', { class: `chips ${extra}`, role: 'group' }, opciones.map(([v, texto, ic]) => h('button', {
    class: `chip${v === valor ? ' activo' : ''}`,
    'aria-pressed': String(v === valor),
    onclick: () => alElegir(v),
  }, ic && icono(ic, 16), texto)));
}

export function campo(etiqueta, control, ayuda) {
  return h('label', { class: 'campo' }, h('span', { class: 'campo-tit' }, etiqueta), control, ayuda && h('small', { class: 'tenue' }, ayuda));
}

export function textoAudio(texto, idioma = 'es-ES') {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = idioma;
  speechSynthesis.speak(u);
}

export function descargarBlob(blob, nombre) {
  const u = URL.createObjectURL(blob);
  const a = h('a', { href: u, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
