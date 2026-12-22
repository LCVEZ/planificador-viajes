// Arranque, rutas sin #, navegacion, inicio, ajustes y acceso.
import {
  CIUDADES, E, actualizarClima, ajustes, alCambiar, aparecer, aviso, borrarDatosLocales, campo, cargarLocal, cerrarHojaSuperior, climaVigente, confirmar, contador, descargarTodos, diaDeHoy, fmtDia, fmtDinero, guardar,
  ciudadPorDefecto, limpiarEscena, mostrarEscena, recordarVista, tomarEscena, volverEscena, h, hayHoja, hoja, hoyTexto, icono, iconoClima, itinerario, movimiento, refrescarVigia, reiniciarDemo, sincronizar, todosLugares, ubicacionSiHayPermiso, vigilarUbicacion,
} from './nucleo.js';
import { estaHecho, fichaLugar, formularioDestino, lugaresEnLista, sitiosEnMapa, vistaSitios, vistaVisitar } from './v-lugares.js';
import { formularioGasto, vistaGastos } from './v-gastos.js';
import { formularioDocumento, verDocumento, vistaDocumentos } from './v-documentos.js';
import { vistaEventos } from './v-eventos.js';
import { filaTramo, horasDe, tarjetaHoy, tramosDeDia, vistaClima, vistaFrases, vistaMaleta, vistaPerdi, vistaTraslados } from './v-guia.js';
import { estanciaDe, pendientesAbiertos, vistaAlojamiento, vistaEmergencias, vistaPendientes } from './v-extras.js';
import { bannerAlertas, vistaAlertas, vistaVuelos } from './v-vuelos.js';
import { vistaNotas } from './v-notas.js';
import { detenerMedios, vistaTraductor } from './v-traductor.js';

const MODULOS = [
  { ruta: '/', nombre: 'Inicio', ic: 'inicio', vista: vistaInicio, tab: true },
  { ruta: '/visitar', nombre: 'Por visitar', ic: 'lista', vista: vistaVisitar, tab: true },
  { ruta: '/gastos', nombre: 'Gastos', ic: 'gasto', vista: vistaGastos, tab: true },
  { ruta: '/documentos', nombre: 'Documentos', ic: 'documento', vista: vistaDocumentos, tab: true },
  { ruta: '/vuelos', nombre: 'Vuelos', ic: 'avion', vista: vistaVuelos },
  { ruta: '/alertas', nombre: 'Alertas', ic: 'alerta', vista: vistaAlertas },
  { ruta: '/pendientes', nombre: 'Pendientes', ic: 'check', vista: vistaPendientes },
  { ruta: '/alojamiento', nombre: 'Alojamiento', ic: 'cama', vista: vistaAlojamiento },
  { ruta: '/emergencias', nombre: 'Emergencias', ic: 'salud', vista: () => vistaEmergencias(verDocumento) },
  { ruta: '/traslados', nombre: 'Traslados', ic: 'transporte', vista: vistaTraslados },
  { ruta: '/clima', nombre: 'Pronóstico', ic: 'nube', vista: vistaClima },
  { ruta: '/maleta', nombre: 'Maleta', ic: 'bolsa', vista: vistaMaleta },
  { ruta: '/frases', nombre: 'Frases útiles', ic: 'traducir', vista: vistaFrases },
  { ruta: '/perdi', nombre: 'Si pierdes algo', ic: 'alerta', vista: () => vistaPerdi(ir) },
  { ruta: '/sitios', nombre: 'Sitios de interés', ic: 'pin', vista: vistaSitios },
  { ruta: '/eventos', nombre: 'Eventos cercanos', ic: 'calendario', vista: vistaEventos },
  { ruta: '/notas', nombre: 'Anotaciones', ic: 'nota', vista: vistaNotas },
  { ruta: '/traductor', nombre: 'Traductor', ic: 'traducir', vista: vistaTraductor, estable: true },
  { ruta: '/ajustes', nombre: 'Ajustes', ic: 'ajustes', vista: vistaAjustes },
];
const moduloDe = (p) => MODULOS.find((m) => m.ruta === p) || MODULOS[0];

// ---------- Tema ----------
function leerTema() { try { return localStorage.getItem('tema'); } catch { return null; } }
function aplicarTema(t) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#0f1216' : '#ffffff');
  try { localStorage.setItem('tema', t); } catch { /* opcional */ }
}
aplicarTema(leerTema() || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
const botonTema = () => h('button', {
  class: 'btn-icono', 'aria-label': 'Cambiar entre claro y oscuro',
  onclick: () => { aplicarTema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); pintar(); },
}, icono(document.documentElement.dataset.theme === 'dark' ? 'sol' : 'luna'));

// ---------- Rutas ----------
const contenedor = () => document.getElementById('vista');
export function ir(ruta) {
  // Tocar la pestaña en la que ya estás solo sube al inicio: repintarla la hacía parpadear.
  if (location.pathname === ruta) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  history.pushState({}, '', ruta);
  pintar(true);
}
function enlace(m, clase) {
  const activo = moduloDe(location.pathname) === m;
  return h('a', {
    class: `${clase}${activo ? ' activo' : ''}`, href: m.ruta, 'aria-current': activo ? 'page' : null,
    onclick: (e) => { e.preventDefault(); ir(m.ruta); },
  }, icono(m.ic, 22), h('span', {}, m.nombre));
}

// Lo de uso diario queda a la vista; el resto se abre con "Otras opciones" para no perderse.
const PRINCIPALES = ['/vuelos', '/alojamiento', '/traslados', '/traductor', '/emergencias', '/alertas', '/pendientes', '/clima'];
function menuMas() {
  let hj;
  const abrir = (ruta) => async () => { await hj.cerrar(); ir(ruta); };
  const principales = PRINCIPALES.map((r) => MODULOS.find((m) => m.ruta === r)).filter(Boolean);
  const otros = MODULOS.filter((m) => !m.tab && !PRINCIPALES.includes(m.ruta));
  const contOtros = h('div', { class: 'menu-mas', hidden: true }, otros.map((m) => h('button', { class: 'mas-item', onclick: abrir(m.ruta) }, h('span', { class: 'sitio-ic' }, icono(m.ic, 22)), m.nombre)),
    h('button', { class: 'mas-item', onclick: async () => { await hj.cerrar(); reiniciar(); } }, h('span', { class: 'sitio-ic' }, icono('reiniciar', 22)), 'Reiniciar la demo'));
  const flecha = h('span', { class: 'mas-flecha' }, icono('abajo', 18));
  const botonOtros = h('button', { class: 'mas-otros', 'aria-expanded': 'false', onclick: () => {
    contOtros.hidden = !contOtros.hidden;
    botonOtros.setAttribute('aria-expanded', String(!contOtros.hidden));
    if (!contOtros.hidden) contOtros.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } }, 'Otras opciones', h('small', { class: 'tenue' }, `${otros.length + 1}`), flecha);
  hj = hoja('Más', h('div', {},
    h('div', { class: 'mas-principal' }, principales.map((m) => h('button', { class: 'mas-tile', onclick: abrir(m.ruta) }, h('span', { class: 'sitio-ic' }, icono(m.ic, 24)), m.nombre))),
    botonOtros, contOtros));
}

// Temperatura actual. Al tocarla pide tu ubicación para dar la de donde estás.
function chipClima() {
  const c = climaVigente();
  if (!c) return null;
  return h('button', {
    class: 'clima', title: `Temperatura actual en ${c.lugar}`, 'aria-label': `${c.temp} grados en ${c.lugar}. Actualizar con mi ubicación`,
    onclick: () => {
      vigilarUbicacion(() => aviso('Activa la ubicación para ver la temperatura de donde estás', 'mal'));
      actualizarClima(true).catch(() => aviso('Necesitas internet para actualizarla', 'mal'));
    },
  }, icono(iconoClima(c.codigo), 18), `${c.temp}°`, h('small', {}, c.lugar));
}

async function reiniciar() {
  if (!(await confirmar('Reiniciar la demo', 'Se borra lo que agregaste en este navegador y vuelve el viaje de ejemplo.', 'Reiniciar'))) return;
  await reiniciarDemo();
  await borrarDatosLocales();
  location.href = '/';
}
const botonReiniciar = () => h('button', { class: 'btn-icono', 'aria-label': 'Reiniciar la demo', title: 'Reiniciar la demo', onclick: reiniciar }, icono('reiniciar'));

function pintarMarco() {
  const lateral = document.getElementById('lateral');
  const barra = document.getElementById('barra');
  lateral.replaceChildren(
    h('div', { class: 'marca-app' }, icono('avion', 22), h('strong', {}, 'Viaje a Europa')),
    h('nav', { 'aria-label': 'Secciones' }, MODULOS.map((m) => enlace(m, 'lat-item'))),
    h('div', { class: 'lat-pie' }, chipClima(), h('div', { class: 'lat-acciones' }, botonTema(), h('button', { class: 'btn', onclick: reiniciar }, icono('reiniciar', 18), 'Reiniciar'))),
  );
  const enMas = !moduloDe(location.pathname).tab;
  barra.replaceChildren(
    ...MODULOS.filter((m) => m.tab).map((m) => enlace(m, 'tab')),
    h('button', { class: `tab${enMas ? ' activo' : ''}`, onclick: menuMas }, icono('mas', 22), h('span', {}, 'Más')),
  );
  document.getElementById('cab-movil').replaceChildren(
    h('div', { class: 'marca-app' }, icono('avion', 20), h('strong', {}, 'Europa')),
    h('div', { class: 'cab-der' }, chipClima(), E.pendientes > 0 && h('span', { class: 'etq aviso-etq', title: 'Se subirán al volver internet' }, icono('sinred', 14), `${E.pendientes}`), botonTema(), botonReiniciar()),
  );
}

let modActual = null;
// Nada se pinta hasta tener datos.
let puedePintar = false;
function pintar(cambioRuta = false, tipo = undefined) {
  if (!puedePintar) return;
  const m = moduloDe(location.pathname);
  const sigue = modActual === m;
  if (modActual?.ruta === '/traductor' && !sigue) detenerMedios();
  modActual = m;
  pintarMarco();
  if (tipo === 'marco') return;
  if (!cambioRuta && !repintadoPedido) {
    // El traductor no se repinta solo: borraria la camara abierta o el resultado en pantalla.
    if (sigue && m.estable) return;
    // Quien está escribiendo no pierde el teclado ni lo escrito por una sincronización.
    if (contenedor().contains(document.activeElement) && document.activeElement.matches('input, textarea, select')) return;
    if (tipo === 'pos' && m.ruta === '/sitios' && sitiosEnMapa()) return;
  }
  repintadoPedido = false;
  const scroll = cambioRuta ? 0 : window.scrollY;
  // Los filtros de chips conservan hasta donde se habían deslizado.
  const deslizados = cambioRuta ? [] : [...contenedor().querySelectorAll('.chips.desliza')].map((c) => c.scrollLeft);
  movimiento.activo = cambioRuta;
  limpiarEscena();
  const v = m.vista();
  movimiento.activo = true;
  recordarVista(tomarEscena() || ciudadPorDefecto());
  if (cambioRuta) v.classList.add('vista-entra');
  contenedor().replaceChildren(v);
  contenedor().querySelectorAll('.chips.desliza').forEach((c, i) => { if (deslizados[i]) c.scrollLeft = deslizados[i]; });
  document.title = `${m.nombre} | Planificador de viajes`;
  window.scrollTo(0, scroll);
}
let repintadoPedido = false;
document.addEventListener('repintar', () => { repintadoPedido = true; pintar(); });
window.addEventListener('popstate', () => {
  if (hayHoja()) { cerrarHojaSuperior(); return; }
  pintar(true);
});

// ---------- Inicio ----------
function vistaInicio() {
  const hoy = hoyTexto();
  const it = itinerario();
  const dia = diaDeHoy();
  const primero = it[0]?.fecha;
  const ultimo = it[it.length - 1]?.fecha;
  const faltan = primero ? Math.ceil((new Date(`${primero}T12:00:00`) - new Date(`${hoy}T12:00:00`)) / 86400000) : 0;

  const num = h('strong', { class: 'enorme' });
  let hero;
  if (primero && hoy < primero) {
    contador(num, faltan);
    hero = h('div', { class: 'hero' }, h('small', {}, 'Salimos a Europa en'), h('div', { class: 'hero-num' }, num, h('span', {}, faltan === 1 ? 'día' : 'días')), h('p', {}, `Primer tramo: ${it[0].titulo}, ${fmtDia(primero)}`));
  } else if (dia) {
    const fechas = [...new Set(it.map((d) => d.fecha))];
    hero = h('div', { class: 'hero' }, h('small', {}, `Día ${fechas.indexOf(hoy) + 1} de ${fechas.length} · ${fmtDia(hoy, { weekday: 'long', day: 'numeric', month: 'long' })}`), h('h1', {}, dia.titulo), dia.ciudad && h('p', {}, `Hoy están en ${CIUDADES[dia.ciudad]}`));
  } else {
    hero = h('div', { class: 'hero' }, h('small', {}, hoy > ultimo ? 'Viaje terminado' : 'Próximo viaje'), h('h1', {}, 'Viaje a Europa'));
  }

  const lista = lugaresEnLista();
  const hechos = lista.filter((l) => estaHecho(l.id)).length;
  const gastado = E.col.gastos.reduce((t, g) => t + (g.eur || 0), 0);
  const nGastos = h('strong', {});
  contador(nGastos, gastado, (x) => fmtDinero(x));
  const nHechos = h('strong', {});
  contador(nHechos, hechos);
  const nDocs = h('strong', {});
  contador(nDocs, E.col.documentos.length);

  const raiz = h('div', {},
    h('p', { class: 'demo-nota' }, h('strong', {}, 'Demo'), 'Viaje inventado. Prueba lo que quieras: los cambios se quedan en tu navegador.'),
    bannerAlertas(ir),
    hero,
    tarjetaHoy(ir),
    pendientesAbiertos() > 0 && h('button', { class: 'tarjeta vuelo-mini', onclick: () => ir('/pendientes') }, h('span', { class: 'sitio-ic' }, icono('check', 22)), h('span', { class: 'mini-tx' }, h('strong', {}, `${pendientesAbiertos()} pendientes`), h('small', { class: 'tenue' }, 'Reservas y trámites por resolver'))),
    h('div', { class: 'rapidos' },
      h('button', { class: 'rapido', onclick: () => formularioGasto() }, icono('gasto', 22), 'Gasto'),
      h('button', { class: 'rapido', onclick: () => formularioGasto(null, { conFoto: true }) }, icono('camara', 22), 'Factura'),
      h('button', { class: 'rapido', onclick: () => ir('/traductor') }, icono('traducir', 22), 'Traducir'),
      h('button', { class: 'rapido', onclick: () => formularioDocumento() }, icono('documento', 22), 'Documento')),
    h('div', { class: 'rejilla cifras' },
      h('button', { class: 'tarjeta cifra', onclick: () => ir('/visitar') }, nHechos, h('small', { class: 'tenue' }, `de ${lista.length} sitios tachados`)),
      h('button', { class: 'tarjeta cifra', onclick: () => ir('/gastos') }, nGastos, h('small', { class: 'tenue' }, 'gastados')),
      h('button', { class: 'tarjeta cifra', onclick: () => ir('/documentos') }, nDocs, h('small', { class: 'tenue' }, 'documentos'))),
    h('div', { class: 'tit-seccion-fila' }, h('h2', { class: 'tit-seccion' }, 'Itinerario'), h('button', { class: 'btn', onclick: () => formularioDestino() }, icono('mas2', 18), 'Agregar destino')),
    h('ol', { class: 'linea-tiempo' }, it.map((d) => h('li', { class: `dia aparece${d.fecha === hoy ? ' hoy' : ''}${d.fecha < hoy ? ' pasado' : ''}` },
      h('button', { onclick: () => hojaDia(d) },
        h('span', { class: 'dia-fecha' }, h('strong', {}, new Date(`${d.fecha}T12:00:00`).getDate()), h('small', {}, fmtDia(d.fecha, { weekday: 'short' }))),
        h('span', { class: 'dia-punto' }),
        h('span', { class: 'dia-tx' }, h('strong', {}, d.titulo), h('small', { class: 'tenue' }, [d.ciudad ? CIUDADES[d.ciudad] : null, d.fecha === hoy ? 'Hoy' : null].filter(Boolean).join(' · ')), tramosDeDia(d.fecha).map((t) => h('small', { class: 'dia-hora' }, h('b', {}, horasDe(t)), ` ${t.titulo}`))),
        icono(d.tipo === 'vuelo' ? 'avion' : d.tipo === 'evento' ? 'ticket' : 'pin', 18))))),
  );
  aparecer(raiz);
  return raiz;
}

function hojaDia(d) {
  const eventos = [...E.catalogo.eventos, ...E.col.eventos].filter((e) => e.ciudad === d.ciudad && e.fecha_inicio <= d.fecha && (e.fecha_fin || e.fecha_inicio) >= d.fecha);
  const lugares = d.ciudad ? todosLugares().filter((l) => l.ciudad === d.ciudad && l.grupo === 'visitar').sort((a, b) => Number(Boolean(b.imprescindible)) - Number(Boolean(a.imprescindible)) || (a.precio_eur ?? 999) - (b.precio_eur ?? 999)).slice(0, 8) : [];
  if (d.ciudad) mostrarEscena(d.ciudad);
  const hj = hoja(fmtDia(d.fecha, { weekday: 'long', day: 'numeric', month: 'long' }), h('div', {},
    h('p', {}, d.titulo),
    tramosDeDia(d.fecha).length > 0 && h('section', {}, h('h3', {}, 'Horario del día'), tramosDeDia(d.fecha).map(filaTramo)),
    estanciaDe(d.fecha) && h('section', {}, h('h3', {}, 'Esa noche'), h('button', { class: 'mini', onclick: async () => { await hj.cerrar(); ir('/alojamiento'); } }, h('span', { class: 'mini-ic' }, icono('cama')), h('span', { class: 'mini-tx' }, h('strong', {}, estanciaDe(d.fecha).nombre || `${estanciaDe(d.fecha).ciudad}: sin reserva`), h('small', { class: 'tenue' }, estanciaDe(d.fecha).direccion || 'Aún sin reservar')))),
    E.col.documentos.some((x) => x.fecha === d.fecha) && h('section', {}, h('h3', {}, 'Documentos de ese día'), E.col.documentos.filter((x) => x.fecha === d.fecha).map((x) => h('button', { class: 'mini', onclick: () => verDocumento(x) }, h('span', { class: 'mini-ic' }, icono('documento')), h('span', { class: 'mini-tx' }, h('strong', {}, x.titulo))))),
    eventos.length > 0 && h('section', {}, h('h3', {}, 'Eventos de ese día'), eventos.map((e) => h('button', {
      class: 'mini', onclick: async () => { await hj.cerrar(); ir('/eventos'); },
    }, h('span', { class: 'mini-ic' }, icono('ticket')), h('span', { class: 'mini-tx' }, h('strong', {}, e.titulo), h('small', { class: 'tenue' }, [e.hora, e.lugar].filter(Boolean).join(' · '))), h('span', { class: `etq${e.gratis ? ' gratis' : ''}` }, e.gratis ? 'Gratis' : e.precio_desde_eur != null ? `Desde ${e.precio_desde_eur} EUR` : 'De pago')))),
    lugares.length > 0 && h('section', {}, h('h3', {}, `Qué ver en ${CIUDADES[d.ciudad]}`), lugares.map((l) => h('button', {
      class: 'mini', onclick: () => fichaLugar(l),
    }, h('span', { class: 'mini-ic' }, icono('pin')), h('span', { class: 'mini-tx' }, h('strong', {}, l.nombre), h('small', { class: 'tenue' }, [l.horario, l.precio_texto].filter(Boolean).join(' · '))), h('span', { class: `etq${l.precio_eur === 0 ? ' gratis' : ''}` }, l.precio_eur === 0 ? 'Gratis' : l.precio_eur != null ? `${l.precio_eur} EUR` : 'Ver')))),
  ), { alCerrar: volverEscena });
}

// ---------- Ajustes ----------
function vistaAjustes() {
  const a = ajustes();
  const yo = h('input', { value: a.yo, maxLength: 30 });
  const otro = h('input', { value: a.otro, maxLength: 30 });
  const avance = h('small', { class: 'tenue' });
  return h('div', {},
    h('header', { class: 'cab-vista' }, h('div', {}, h('h1', {}, 'Ajustes'))),
    h('form', {
      class: 'tarjeta form',
      onsubmit: async (e) => {
        e.preventDefault();
        await guardar('ajustes', { id: 'general', yo: yo.value.trim() || 'Ana', otro: otro.value.trim() || 'Bruno' });
        aviso('Nombres guardados');
      },
    }, h('h2', {}, 'Quiénes viajan'), h('div', { class: 'dos' }, campo('Viajero 1', yo), campo('Viajero 2', otro)), h('button', { class: 'btn primario', type: 'submit' }, 'Guardar nombres')),
    h('div', { class: 'tarjeta form' },
      h('h2', {}, 'Sin internet'),
      h('p', { class: 'tenue' }, 'Los documentos y las fotos se guardan solos en este teléfono cuando hay señal. Lo que registres sin señal queda en cola hasta que vuelve la conexión.'),
      h('button', {
        class: 'btn',
        onclick: async () => {
          try {
            const n = await descargarTodos((x, t) => { avance.textContent = `${x} de ${t}`; });
            navigator.storage?.persist?.();
            avance.textContent = n ? `${n} descargados` : 'Ya estaban todos';
          } catch { avance.textContent = 'Necesitas internet para descargarlos'; }
        },
      }, icono('descargar', 18), 'Descargar todos los documentos'),
      avance),
    h('div', { class: 'tarjeta form' },
      h('h2', {}, 'Instalar en el teléfono'),
      h('p', { class: 'tenue' }, 'iPhone: en Safari, botón Compartir y luego Agregar a inicio. Android: en Chrome, menú de tres puntos y luego Instalar app.')),
    h('details', { class: 'tarjeta form' },
      h('summary', {}, 'Créditos de las fotos'),
      h('p', { class: 'tenue pequeno' }, 'Fotos de Wikimedia Commons con licencia libre, reducidas de tamaño. Cada sitio muestra la suya en su ficha.'),
      (E.catalogo.creditos || []).map((c) => h('p', { class: 'pequeno' }, h('a', { href: c.url, target: '_blank', rel: 'noopener' }, CIUDADES[c.ciudad]), `: ${c.autor}, ${c.licencia}`))),
    h('button', {
      class: 'btn peligro ancho',
      onclick: reiniciar,
    }, icono('reiniciar', 18), 'Reiniciar'));
}

async function arrancarConDatos() {
  await sincronizar();
  // Si la copia local ya está en pantalla no se vuelve a animar: ese era el destello al abrir.
  if (puedePintar) return;
  puedePintar = true;
  pintar(true);
}

const sincronizarFondo = () => sincronizar().catch((e) => console.warn('Sincronización:', e.message));

async function arrancar() {
  // Después de cargar: guardar la app para sin internet no debe competir con la primera pantalla.
  if ('serviceWorker' in navigator) {
    const registrar = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
    if (document.readyState === 'complete') registrar();
    else window.addEventListener('load', registrar);
  }
  alCambiar((tipo) => pintar(false, tipo));
  ubicacionSiHayPermiso();
  if (await cargarLocal().catch(() => false)) { puedePintar = true; pintar(true); }
  await arrancarConDatos();
}

window.addEventListener('online', () => { sincronizarFondo(); });
setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine && puedePintar) refrescarVigia().catch(() => {}); }, 300000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && navigator.onLine && !hayHoja() && modActual) sincronizarFondo();
});

arrancar();
