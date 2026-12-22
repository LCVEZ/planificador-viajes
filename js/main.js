import { guardar, leer } from './almacen.js';
import { aCalendario } from './calendario.js';
import { viajeDeEjemplo } from './ejemplo.js';
import {
  CATEGORIAS,
  actividadesDelDia,
  agregar,
  alternarHecha,
  diasDelViaje,
  quitar,
  resumenPresupuesto,
  solapadas,
} from './viaje.js';

const $ = (id) => document.getElementById(id);
const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});
const fecha = (dia, opciones) =>
  new Intl.DateTimeFormat('es', { timeZone: 'UTC', ...opciones }).format(new Date(dia));

let viaje = leer(viajeDeEjemplo);

function crear(etiqueta, propiedades = {}, ...hijos) {
  const nodo = Object.assign(document.createElement(etiqueta), propiedades);
  nodo.append(...hijos);
  return nodo;
}

function icono(nombre) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#i-${nombre}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

// El día abierto vive en la dirección, para poder compartirlo y volver atrás.
function diaActual() {
  const dias = diasDelViaje(viaje);
  const pedido = new URLSearchParams(location.search).get('dia');
  return dias.includes(pedido) ? pedido : dias[0];
}

function pintarPresupuesto() {
  const { gastado, disponible, porCategoria } = resumenPresupuesto(viaje);
  $('gastado').textContent = euros.format(gastado);
  $('total').textContent = `de ${euros.format(viaje.presupuesto)}`;
  $('avance').max = viaje.presupuesto;
  $('avance').value = Math.min(gastado, viaje.presupuesto);
  $('disponible').textContent =
    disponible >= 0 ? `Quedan ${euros.format(disponible)}` : `Te pasaste por ${euros.format(-disponible)}`;
  $('disponible').classList.toggle('alerta', disponible < 0);
  $('categorias').replaceChildren(
    ...Object.entries(CATEGORIAS).map(([clave, nombre]) =>
      crear(
        'li',
        {},
        icono(clave),
        crear('span', { textContent: nombre }),
        crear('b', { textContent: euros.format(porCategoria[clave]) }),
      ),
    ),
  );
}

function pintarDias(actual) {
  $('dias').replaceChildren(
    ...diasDelViaje(viaje).map((dia) => {
      const enlace = crear(
        'a',
        { href: `?dia=${dia}` },
        crear('span', { textContent: fecha(dia, { weekday: 'short' }) }),
        crear('b', { textContent: fecha(dia, { day: 'numeric' }) }),
      );
      if (dia === actual) enlace.setAttribute('aria-current', 'date');
      return enlace;
    }),
  );
}

function pintarActividades(actual) {
  const lista = actividadesDelDia(viaje, actual);
  const choques = solapadas(lista);
  $('titulo-dia').textContent = fecha(actual, { weekday: 'long', day: 'numeric', month: 'long' });
  if (!lista.length) {
    $('actividades').replaceChildren(
      crear('li', { className: 'vacio', textContent: 'Día libre. Agrega la primera actividad.' }),
    );
    return;
  }
  $('actividades').replaceChildren(
    ...lista.map((a) => {
      const hecha = crear('input', {
        type: 'checkbox',
        checked: a.hecha,
        onchange: () => {
          cambiar(alternarHecha(viaje, a.id));
          document.querySelector(`[data-id="${a.id}"] input`).focus();
        },
      });
      hecha.setAttribute('aria-label', `Marcar como hecha: ${a.titulo}`);
      const borrar = crear('button', {
        type: 'button',
        textContent: 'Quitar',
        onclick: () => cambiar(quitar(viaje, a.id), 'Actividad eliminada'),
      });
      borrar.setAttribute('aria-label', `Quitar: ${a.titulo}`);
      const detalle = [a.lugar, `${a.duracion} min`, a.costo ? euros.format(a.costo) : 'Gratis']
        .filter(Boolean)
        .join(' · ');
      const texto = crear(
        'div',
        {},
        crear('h3', { textContent: a.titulo }),
        crear('p', { textContent: detalle }),
      );
      if (choques.has(a.id))
        texto.append(crear('p', { className: 'alerta', textContent: 'Se cruza con la actividad anterior' }));
      const fila = crear(
        'li',
        { className: a.hecha ? 'hecha' : '' },
        crear('time', { textContent: a.hora }),
        icono(a.categoria),
        texto,
        hecha,
        borrar,
      );
      fila.dataset.id = a.id;
      return fila;
    }),
  );
}

let diaPintado;
function pintar() {
  const actual = diaActual();
  $('actividades').classList.toggle('entrada', actual !== diaPintado);
  diaPintado = actual;
  $('nombre').textContent = viaje.nombre;
  $('fechas').textContent =
    `Del ${fecha(viaje.inicio, { day: 'numeric', month: 'long' })} al ${fecha(viaje.fin, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  pintarPresupuesto();
  pintarDias(actual);
  pintarActividades(actual);
}

let temporizador;
function avisar(texto) {
  $('aviso').textContent = texto;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => ($('aviso').textContent = ''), 2500);
}

function cambiar(nuevo, mensaje) {
  viaje = nuevo;
  if (!guardar(viaje)) mensaje = 'No se pudo guardar en este dispositivo';
  pintar();
  if (mensaje) avisar(mensaje);
}

$('dias').addEventListener('click', (evento) => {
  const enlace = evento.target.closest('a');
  if (!enlace || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
  evento.preventDefault();
  history.pushState(null, '', enlace.href);
  pintar();
  $('dias').querySelector('[aria-current]').focus();
});
addEventListener('popstate', pintar);

const formulario = $('formulario');
formulario.categoria.append(
  ...Object.entries(CATEGORIAS).map(([value, textContent]) => crear('option', { value, textContent })),
);
$('agregar').addEventListener('click', () => {
  formulario.reset();
  $('dialogo').showModal();
});
$('cancelar').addEventListener('click', () => $('dialogo').close());
formulario.addEventListener('submit', () => {
  const datos = Object.fromEntries(new FormData(formulario));
  const nueva = {
    ...datos,
    id: crypto.randomUUID(),
    dia: diaActual(),
    titulo: datos.titulo.trim(),
    lugar: datos.lugar.trim(),
    duracion: Number(datos.duracion),
    costo: Number(datos.costo),
  };
  cambiar(agregar(viaje, nueva), 'Actividad guardada');
});

$('exportar').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([aCalendario(viaje)], { type: 'text/calendar' }));
  crear('a', { href: url, download: 'viaje.ics' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$('reiniciar').addEventListener('click', () => {
  if (confirm('¿Volver al viaje de ejemplo? Se pierden tus cambios.'))
    cambiar(viajeDeEjemplo, 'Viaje de ejemplo restaurado');
});

const temaGuardado = localStorage.getItem('tema');
if (temaGuardado) document.documentElement.dataset.tema = temaGuardado;
$('tema').addEventListener('click', () => {
  const raiz = document.documentElement;
  const oscuro = raiz.dataset.tema
    ? raiz.dataset.tema === 'oscuro'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  raiz.dataset.tema = oscuro ? 'claro' : 'oscuro';
  localStorage.setItem('tema', raiz.dataset.tema);
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
pintar();
