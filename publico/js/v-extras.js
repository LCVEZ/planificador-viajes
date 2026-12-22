// Alojamiento por noche, pendientes del viaje y emergencias. Todo disponible sin internet.
import { E, ajustes, aviso, borrar, ciudadActual, distanciaKm, fmtDia, fmtDinero, guardar, h, hoyTexto, icono, nuevoId, vigilarUbicacion } from './nucleo.js';

const repintar = () => document.dispatchEvent(new CustomEvent('repintar'));
const noches = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
const mapaDe = (t) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t)}`;

// ---------- Alojamiento ----------
export const estanciaDe = (fecha) => (E.catalogo.estancias || []).find((e) => e.desde <= fecha && fecha < e.hasta) || null;

export function vistaAlojamiento() {
  const lista = E.catalogo.estancias || [];
  const sin = lista.filter((e) => !e.nombre).length;
  const hoy = hoyTexto();
  return h('div', {},
    h('header', { class: 'cab-vista' }, h('div', {}, h('h1', {}, 'Alojamiento'), h('p', { class: 'tenue' }, 'Dónde duermen cada noche, con lo pagado y lo que falta.'))),
    sin > 0 && h('p', { class: 'tarjeta aviso-etq' }, `${sin} tramos sin reserva.`),
    lista.map((e) => h('article', { class: `tarjeta estancia${!e.nombre ? ' sin-reserva' : ''}${e.desde <= hoy && hoy < e.hasta ? ' hoy' : ''}` },
      h('div', { class: 'vuelo-cab' },
        h('div', {}, h('small', { class: 'tenue' }, `${fmtDia(e.desde)} al ${fmtDia(e.hasta)} · ${noches(e.desde, e.hasta)} ${noches(e.desde, e.hasta) === 1 ? 'noche' : 'noches'}`), h('h2', {}, e.nombre || e.ciudad)),
        !e.nombre && h('span', { class: 'etq aviso-etq' }, 'Sin reserva')),
      e.direccion && h('p', {}, e.direccion),
      e.nombre && h('dl', { class: 'datos' },
        h('div', {}, h('dt', {}, 'Entrada'), h('dd', {}, e.entrada)),
        h('div', {}, h('dt', {}, 'Salida'), h('dd', {}, e.salida)),
        h('div', {}, h('dt', {}, 'Noches pagadas'), h('dd', {}, String(noches(e.desde, e.hasta)))),
        h('div', {}, h('dt', {}, 'Por noche'), h('dd', {}, `${fmtDinero(e.pagado / noches(e.desde, e.hasta))} la habitación`)),
        h('div', {}, h('dt', {}, 'Total pagado'), h('dd', {}, fmtDinero(e.pagado))),
        h('div', {}, h('dt', {}, 'Por pagar'), h('dd', { class: e.por_pagar ? 'urgente' : '' }, e.por_pagar ? fmtDinero(e.por_pagar) : 'Nada')),
        e.habitacion && h('div', {}, h('dt', {}, 'Habitación'), h('dd', {}, e.habitacion)),
        e.reserva && h('div', {}, h('dt', {}, 'Reserva'), h('dd', {}, e.reserva))),
      e.por_pagar_nota && h('p', { class: 'pequeno urgente' }, e.por_pagar_nota),
      e.condiciones && h('p', { class: 'tenue pequeno' }, e.condiciones),
      e.nota && h('p', { class: 'pequeno' }, e.nota),
      e.nombre && h('div', { class: 'fila-botones' },
        h('a', { class: 'btn', href: mapaDe(e.direccion), target: '_blank', rel: 'noopener' }, icono('ruta', 18), 'Cómo llegar'),
        e.telefono && h('a', { class: 'btn', href: `tel:${e.telefono}` }, icono('telefono', 18), 'Llamar')))));
}

// ---------- Pendientes ----------
const registro = (id) => E.col.lista.find((r) => r.id === id);
const hecho = (id) => Boolean(registro(id)?.hecho);
const propios = () => E.col.lista.filter((r) => r.id.startsWith('pc-'));
export const pendientesAbiertos = () => (E.catalogo.pendientes || []).filter((p) => !hecho(p.id)).length + propios().filter((p) => !p.hecho).length;

export function filaChequeo(p, propio) {
  const ok = hecho(p.id);
  return h('div', { class: `fila-lista${ok ? ' hecho' : ''}` },
    h('button', {
      class: 'marcador', role: 'checkbox', 'aria-checked': String(ok), 'aria-label': `${ok ? 'Desmarcar' : 'Marcar'}: ${p.texto}`,
      onclick: () => guardar('lista', { ...registro(p.id), id: p.id, hecho: !ok, ...(propio ? { texto: p.texto } : {}) }),
    }, icono('check', 16)),
    h('span', { class: 'fila-tx' }, h('span', { class: 'nombre' }, p.texto), p.fecha && !ok && h('small', { class: `tenue${p.urgente ? ' urgente' : ''}` }, `Antes del ${fmtDia(p.fecha)}`)),
    propio && h('button', { class: 'btn-icono chico', 'aria-label': `Borrar ${p.texto}`, onclick: () => borrar('lista', p.id) }, icono('basura', 16)));
}

export function vistaPendientes() {
  const base = [...(E.catalogo.pendientes || [])].sort((a, b) => Number(hecho(a.id)) - Number(hecho(b.id)) || Number(Boolean(b.urgente)) - Number(Boolean(a.urgente)));
  const nuevo = h('input', { maxLength: 140, placeholder: 'Agregar otro pendiente', 'aria-label': 'Nuevo pendiente' });
  return h('div', {},
    h('header', { class: 'cab-vista' }, h('div', {}, h('h1', {}, 'Pendientes'), h('p', { class: 'tenue' }, `${pendientesAbiertos()} por resolver antes y durante el viaje.`))),
    h('form', {
      class: 'fila-buscar',
      onsubmit: async (e) => {
        e.preventDefault();
        const t = nuevo.value.trim();
        if (!t) return;
        await guardar('lista', { id: `pc-${nuevoId()}`, texto: t, hecho: false });
        aviso('Pendiente agregado');
        repintar();
      },
    }, nuevo, h('button', { class: 'btn primario', type: 'submit', 'aria-label': 'Agregar pendiente' }, icono('mas2', 18))),
    h('div', { class: 'sep-arriba' }, propios().map((p) => filaChequeo(p, true)), base.map((p) => filaChequeo(p, false))));
}

// ---------- Emergencias ----------
// Numeros por zona. Fuentes: paginas de turismo y emergencias; ante cualquier duda, el 112 te redirige.
const ESPANA = [['Emergencias, todas', '112'], ['Policía Nacional', '091'], ['Guardia Civil', '062'], ['Policía Local', '092']];
const ZONAS = {
  madrid: { nombre: 'Madrid', lat: 40.4168, lng: -3.7038, numeros: ESPANA },
  toledo: { nombre: 'Toledo', lat: 39.8628, lng: -4.0273, numeros: ESPANA },
  segovia: { nombre: 'Segovia', lat: 40.9481, lng: -4.1184, numeros: ESPANA },
  barcelona: { nombre: 'Barcelona', lat: 41.3874, lng: 2.1686, numeros: [['Emergencias, todas', '112'], ['Mossos d\'Esquadra, sin urgencia', '088'], ['Guàrdia Urbana', '092'], ['Policía Nacional, documentos', '091']] },
  roma: { nombre: 'Roma', lat: 41.8967, lng: 12.4822, numeros: [['Emergencias, todas', '112'], ['Polizia di Stato', '113'], ['Ambulancia', '118'], ['Bomberos', '115']] },
  lisboa: { nombre: 'Lisboa', lat: 38.7223, lng: -9.1393, numeros: [['Emergencias, todas', '112']] },
};
let zonaElegida = null;
function zonaActual() {
  if (zonaElegida) return { clave: zonaElegida, origen: 'elegida por ti' };
  if (E.pos) {
    let mejor = null;
    for (const [k, z] of Object.entries(ZONAS)) { const km = distanciaKm(E.pos, z); if (!mejor || km < mejor.km) mejor = { k, km }; }
    if (mejor.km < 120) return { clave: mejor.k, origen: 'según tu GPS' };
  }
  const c = ciudadActual();
  if (ZONAS[c]) return { clave: c, origen: 'según tu itinerario' };
  return { clave: 'madrid', origen: 'activa la ubicación para ver tu zona' };
}
function bloqueNumeros() {
  const { clave, origen } = zonaActual();
  const z = ZONAS[clave];
  const sel = h('select', { 'aria-label': 'Elegir zona', onchange: (e) => { zonaElegida = e.target.value || null; repintar(); } },
    h('option', { value: '' }, 'Automático'), Object.entries(ZONAS).map(([k, x]) => h('option', { value: k, selected: k === zonaElegida }, x.nombre)));
  return h('section', { class: 'tarjeta form' },
    h('h2', {}, `Números en ${z.nombre}`), h('small', { class: 'tenue' }, origen),
    z.numeros.map(([n, tel]) => h('div', { class: 'fila-lista' }, h('span', { class: 'fila-tx' }, h('span', { class: 'nombre' }, n), h('small', { class: 'tenue' }, tel)), h('a', { class: 'btn', href: `tel:${tel}`, 'aria-label': `Llamar a ${n}` }, icono('telefono', 18), 'Llamar'))),
    h('label', { class: 'campo' }, h('span', { class: 'campo-tit' }, 'Cambiar zona'), sel));
}

export function vistaEmergencias(abrirDoc) {
  vigilarUbicacion();
  const seguro = E.col.documentos.find((d) => /Seguro de viaje/i.test(d.titulo));
  const { yo, otro } = ajustes();
  return h('div', {},
    h('header', { class: 'cab-vista' }, h('div', {}, h('h1', {}, 'Emergencias'), h('p', { class: 'tenue' }, 'A mano, también sin internet.'))),
    h('a', { class: 'btn peligro ancho sos', href: 'tel:112' }, icono('telefono', 22), 'Llamar al 112'),
    h('p', { class: 'tenue pequeno' }, 'Emergencias en España e Italia. Gratis, desde cualquier móvil.'),
    bloqueNumeros(),
    h('section', { class: 'tarjeta form sep-arriba' }, h('h2', {}, 'Viajan'), h('p', {}, yo), h('p', {}, otro)),
    seguro && h('section', { class: 'tarjeta form' }, h('h2', {}, 'Seguro de viaje'),
      h('p', { class: 'tenue pequeno' }, 'Antes de ir a un centro médico, llama a la central de asistencia.'),
      h('button', { class: 'btn', onclick: () => abrirDoc(seguro) }, icono('documento', 18), 'Abrir la póliza')));
}
