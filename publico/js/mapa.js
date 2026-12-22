// Mapa con Leaflet y OpenStreetMap: marca el lugar, tu posicion y la linea entre ambos.
// Leaflet pesa 150 KB y solo hace falta al abrir un mapa, asi que se baja en ese momento.
import { E, h, vigilarUbicacion, distanciaKm } from './nucleo.js';

let cargando;
function cargarLeaflet() {
  cargando ??= new Promise((ok, mal) => {
    document.head.append(h('link', { rel: 'stylesheet', href: '/vendor/leaflet/leaflet.css' }));
    document.head.append(h('script', { src: '/vendor/leaflet/leaflet.js', onload: () => ok(), onerror: () => { cargando = null; mal(new Error('mapa')); } }));
  });
  return cargando;
}

// OpenStreetMap exige saber desde que sitio se pide cada mosaico, por eso esta capa manda el origen
// aunque el resto de la app no mande referencia. En oscuro se invierte con CSS.
const capa = () => window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  referrerPolicy: 'strict-origin-when-cross-origin',
  attribution: '&copy; OpenStreetMap',
});

const marca = (clase) => window.L.divIcon({ className: '', html: `<span class="marca ${clase}"></span>`, iconSize: [22, 22], iconAnchor: [11, 11] });

export function mapa(contenedor, opciones) {
  // El hueco se reserva de una vez para que nada salte cuando el mapa termine de cargar.
  const div = h('div', { class: 'mapa', style: { height: typeof opciones.alto === 'number' ? `${opciones.alto}px` : (opciones.alto || '240px') } });
  contenedor.append(div);
  let destruido = false;
  let quitar = () => {};
  cargarLeaflet().then(() => {
    if (!destruido) quitar = montar(div, opciones);
  }).catch(() => {
    div.replaceChildren(h('p', { class: 'vacio' }, 'El mapa necesita internet la primera vez.'));
  });
  return { destruir: () => { destruido = true; quitar(); } };
}

function montar(div, { puntos = [], alTocar, conLinea = false }) {
  const L = window.L;
  const m = L.map(div, { zoomControl: true, attributionControl: true });
  capa().addTo(m);
  const grupo = [];
  for (const p of puntos) {
    if (p.lat == null) continue;
    const mk = L.marker([p.lat, p.lng], { icon: marca(p.clase || 'destino'), title: p.nombre, alt: p.nombre }).addTo(m);
    if (alTocar) mk.on('click', () => alTocar(p));
    grupo.push([p.lat, p.lng]);
  }

  let yo = null;
  let linea = null;
  let centrado = false;
  const encuadrar = () => {
    const limites = [...grupo];
    // Solo se incluye tu posicion si estas cerca; desde otro pais el mapa se veria vacio.
    if (E.pos && puntos[0]?.lat != null && distanciaKm(E.pos, puntos[0]) < 60) limites.push([E.pos.lat, E.pos.lng]);
    if (limites.length === 1) m.setView(limites[0], 15);
    else if (limites.length) m.fitBounds(limites, { padding: [28, 28], maxZoom: 16 });
    else m.setView([40.4168, -3.7038], 5);
  };
  const pintarYo = () => {
    if (!E.pos) return;
    const ll = [E.pos.lat, E.pos.lng];
    if (yo) yo.setLatLng(ll); else yo = L.marker(ll, { icon: marca('yo'), title: 'Estás aquí', alt: 'Estás aquí', zIndexOffset: 500 }).addTo(m);
    if (conLinea && puntos[0]?.lat != null) {
      const trazo = [ll, [puntos[0].lat, puntos[0].lng]];
      if (linea) linea.setLatLngs(trazo); else linea = L.polyline(trazo, { color: '#2563eb', weight: 3, dashArray: '6 8' }).addTo(m);
    }
    if (!centrado) { centrado = true; encuadrar(); }
  };
  const alMoverse = () => pintarYo();
  document.addEventListener('ubicacion', alMoverse);
  encuadrar();
  pintarYo();
  vigilarUbicacion();
  // La hoja entra animada: Leaflet debe medir de nuevo cuando ya tiene su tamano.
  const medir = setTimeout(() => { m.invalidateSize(); encuadrar(); }, 280);
  return () => { clearTimeout(medir); document.removeEventListener('ubicacion', alMoverse); m.remove(); };
}
