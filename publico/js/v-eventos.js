// Eventos cercanos: gratis o de pago, con su valor.
import {
  CIUDADES, E, aparecer, aviso, borrar, campo, chips, ciudadActual, confirmar, diasDeCiudad, distanciaKm, fmtDia, fmtDist, guardar, h, hoja, hoyTexto, icono, ordenCiudades,
  pedirEscena, rutaGoogle, urlSegura, vigilarUbicacion, cap,
} from './nucleo.js';

let ciudad = null;
let ciudadElegida = false;
let tipo = 'todos';
const repintar = () => document.dispatchEvent(new CustomEvent('repintar'));

const todosEventos = () => [...E.catalogo.eventos, ...E.col.eventos];
const fechaFin = (e) => e.fecha_fin || e.fecha_inicio;

// Solo cuenta lo que se solapa con los dias reales en esa ciudad.
function coincide(e) {
  // Lo que agregaste a mano siempre se ve, aunque la fecha caiga fuera del itinerario.
  if (e.propio) return true;
  const dias = diasDeCiudad(e.ciudad);
  return dias.some((d) => d >= e.fecha_inicio && d <= fechaFin(e));
}

function textoPrecio(e) {
  if (e.gratis) return h('span', { class: 'etq gratis' }, 'Gratis');
  if (e.precio_desde_eur != null) return h('span', { class: 'etq' }, `Desde ${e.precio_desde_eur} EUR`);
  return h('span', { class: 'etq' }, 'De pago');
}

function tarjeta(e) {
  const km = E.pos && e.lat != null ? distanciaKm(E.pos, e) : null;
  const ini = new Date(`${e.fecha_inicio}T12:00:00`);
  const varios = fechaFin(e) !== e.fecha_inicio;
  const enlace = urlSegura(e.enlace);
  return h('article', { class: `tarjeta evento aparece${e.del_itinerario ? ' itinerario' : ''}` },
    h('div', { class: 'ev-fecha' }, h('strong', {}, ini.getDate()), h('small', {}, ini.toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''))),
    h('div', { class: 'ev-cuerpo' },
      e.del_itinerario && h('small', { class: 'sobre' }, 'En tu itinerario'),
      h('h2', { class: 'ev-tit' }, e.titulo),
      h('p', { class: 'tenue' }, [varios ? `Hasta ${fmtDia(fechaFin(e), { day: 'numeric', month: 'short' })}` : null, e.hora ? `${e.apertura ? `Abre ${e.apertura}, empieza ` : ''}${e.hora}` : 'Hora por confirmar', e.lugar].filter(Boolean).join(' · ')),
      h('div', { class: 'ficha-etq' }, textoPrecio(e), h('span', { class: 'etq' }, cap(e.categoria)), e.certeza === 'probable' && h('span', { class: 'etq aviso-etq' }, 'Confirmar fecha'), km != null && km < 60 && h('span', { class: 'etq' }, `a ${fmtDist(km)}`)),
      e.precio_texto && !e.gratis && h('p', { class: 'pequeno tenue' }, e.precio_texto),
      e.nota && h('p', { class: 'pequeno tenue' }, e.nota),
      h('div', { class: 'fila-botones' },
        enlace && h('a', { class: 'btn', href: enlace, target: '_blank', rel: 'noopener' }, icono('ticket', 16), e.gratis ? 'Ver detalles' : 'Ver entradas'),
        (e.lat != null || e.direccion || e.lugar) && h('a', { class: 'btn', href: rutaGoogle({ lat: e.lat, lng: e.lng, direccion: e.direccion || `${e.lugar}, ${CIUDADES[e.ciudad]}` }, E.pos), target: '_blank', rel: 'noopener' }, icono('ruta', 16), 'Cómo llegar'),
        e.propio && h('button', {
          class: 'btn-icono', 'aria-label': 'Borrar evento',
          onclick: async () => { if (await confirmar('Borrar evento', `Se borra "${e.titulo}".`)) await borrar('eventos', e.id); },
        }, icono('basura', 18)))));
}

export function vistaEventos() {
  // Solo se propone la ciudad actual la primera vez: "Todas" debe quedarse elegida.
  if (!ciudadElegida) { ciudad = ciudadActual(); ciudadElegida = true; }
  if (ciudad && !CIUDADES[ciudad]) ciudad = null;
  if (ciudad) pedirEscena(ciudad);
  vigilarUbicacion();
  const hoy = hoyTexto();
  const lista = todosEventos()
    .filter((e) => (!ciudad || e.ciudad === ciudad) && coincide(e) && fechaFin(e) >= hoy)
    .filter((e) => tipo === 'todos' || (tipo === 'gratis' ? e.gratis : !e.gratis))
    .sort((a, b) => {
      if (ciudad && E.pos && a.lat != null && b.lat != null && a.fecha_inicio === b.fecha_inicio) return distanciaKm(E.pos, a) - distanciaKm(E.pos, b);
      return a.fecha_inicio.localeCompare(b.fecha_inicio);
    });

  const raiz = h('div', {},
    h('header', { class: 'cab-vista' },
      h('div', {}, h('h1', {}, 'Eventos cercanos'), h('p', { class: 'tenue' }, 'Solo lo que coincide con tus días en cada ciudad.')),
      h('button', { class: 'btn primario', onclick: formularioEvento }, icono('mas2', 18), 'Agregar')),
    chips([[null, 'Todas'], ...ordenCiudades().map((c) => [c, CIUDADES[c]])], ciudad, (c) => { ciudad = c; repintar(); }, 'desliza'),
    chips([['todos', 'Todos'], ['gratis', 'Entrada gratis'], ['pago', 'De pago']], tipo, (t) => { tipo = t; repintar(); }),
    lista.length ? h('div', { class: 'lista-eventos' }, lista.map(tarjeta)) : h('p', { class: 'vacio' }, ciudad ? `No hay eventos confirmados en ${CIUDADES[ciudad]} para tus fechas.` : 'Nada con ese filtro.'),
  );
  aparecer(raiz);
  return raiz;
}

function formularioEvento() {
  const titulo = h('input', { required: true, maxLength: 120 });
  const sel = h('select', {}, ordenCiudades().map((c) => h('option', { value: c, selected: c === (ciudad || 'madrid') }, CIUDADES[c])));
  const fecha = h('input', { type: 'date', required: true, value: hoyTexto() });
  const hora = h('input', { type: 'time' });
  const lugar = h('input', { maxLength: 120 });
  const precio = h('input', { type: 'number', min: 0, step: '0.5', inputMode: 'decimal', placeholder: '0 si es gratis' });
  const enlace = h('input', { type: 'url', placeholder: 'https://' });
  const form = h('form', {
    class: 'form',
    onsubmit: async (e) => {
      e.preventDefault();
      const p = precio.value === '' ? null : Number(precio.value);
      await guardar('eventos', {
        propio: true, titulo: titulo.value.trim(), ciudad: sel.value, categoria: 'otro', fecha_inicio: fecha.value, fecha_fin: fecha.value, hora: hora.value || null, lugar: lugar.value.trim(),
        gratis: p === 0, precio_desde_eur: p, enlace: urlSegura(enlace.value), lat: null, lng: null, certeza: 'confirmado',
      });
      aviso('Evento agregado');
      hj.cerrar();
    },
  },
  campo('Evento', titulo),
  h('div', { class: 'dos' }, campo('Ciudad', sel), campo('Fecha', fecha)),
  h('div', { class: 'dos' }, campo('Hora', hora), campo('Precio (EUR)', precio)),
  campo('Lugar', lugar),
  campo('Enlace', enlace),
  h('button', { class: 'btn primario ancho', type: 'submit' }, 'Guardar evento'));
  const hj = hoja('Agregar evento', form);
}
