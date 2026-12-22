// Anotaciones del viaje.
import { CIUDADES, E, aparecer, borrar, campo, ciudadDeFecha, confirmar, fmtDia, guardar, h, hoja, hoyTexto, icono } from './nucleo.js';

let busqueda = '';

export function vistaNotas() {
  const caja = h('input', { type: 'search', placeholder: 'Buscar en notas', value: busqueda, 'aria-label': 'Buscar en notas', oninput: (e) => { busqueda = e.target.value; pintar(); } });
  const cont = h('div', { class: 'rejilla notas' });
  function pintar() {
    const q = busqueda.trim().toLowerCase();
    const lista = E.col.notas.filter((n) => !q || `${n.titulo || ''} ${n.texto}`.toLowerCase().includes(q))
      .sort((a, b) => Number(Boolean(b.fijada)) - Number(Boolean(a.fijada)) || b.actualizado - a.actualizado);
    cont.replaceChildren(...(lista.length ? lista.map((n) => h('button', { class: `tarjeta nota aparece visto${n.fijada ? ' fijada' : ''}`, onclick: () => formularioNota(n) },
      n.fijada && h('span', { class: 'fijada-ic' }, icono('fijar', 16)) || '',
      n.titulo ? h('strong', {}, n.titulo) : '',
      h('p', { class: 'cuatro-lineas' }, n.texto),
      h('small', { class: 'tenue' }, [fmtDia(n.fecha), CIUDADES[n.ciudad], n.origen === 'traductor' ? 'Traducción' : null].filter(Boolean).join(' · ')))) : [h('p', { class: 'vacio' }, E.col.notas.length ? 'Sin resultados.' : 'Apunta direcciones, recomendaciones o lo que no quieras olvidar.')]));
  }
  pintar();
  const raiz = h('div', {},
    h('header', { class: 'cab-vista' },
      h('div', {}, h('h1', {}, 'Anotaciones'), h('p', { class: 'tenue' }, `${E.col.notas.length} notas`)),
      h('button', { class: 'btn primario', onclick: () => formularioNota() }, icono('mas2', 18), 'Nueva')),
    h('div', { class: 'buscador' }, icono('buscar', 18), caja),
    cont);
  aparecer(raiz);
  return raiz;
}

export function formularioNota(n = null, inicial = {}) {
  const d = n || inicial;
  let fijada = Boolean(d.fijada);
  const titulo = h('input', { maxLength: 120, placeholder: 'Título (opcional)', value: d.titulo || '' });
  const texto = h('textarea', { rows: 8, required: true, maxLength: 20000, placeholder: 'Escribe aquí...', value: d.texto || '' });
  const btnFijar = h('button', {
    class: `btn${fijada ? ' ok' : ''}`, type: 'button',
    onclick: () => { fijada = !fijada; btnFijar.classList.toggle('ok', fijada); },
  }, icono('fijar', 18), 'Fijar arriba');
  const form = h('form', {
    class: 'form',
    onsubmit: async (e) => {
      e.preventDefault();
      if (!texto.value.trim()) return;
      const fecha = d.fecha || hoyTexto();
      await guardar('notas', { ...d, titulo: titulo.value.trim(), texto: texto.value.trim(), fijada, fecha, ciudad: d.ciudad ?? ciudadDeFecha(fecha) });
      hj.cerrar();
    },
  },
  campo('Título', titulo),
  campo('Nota', texto),
  btnFijar,
  h('button', { class: 'btn primario ancho', type: 'submit' }, 'Guardar nota'),
  n && h('button', {
    class: 'btn peligro ancho', type: 'button',
    onclick: async () => { if (await confirmar('Borrar nota', 'Esta nota se borra para los dos.')) { await borrar('notas', n.id); hj.cerrar(); } },
  }, icono('basura', 18), 'Borrar nota'));
  const hj = hoja(n ? 'Editar nota' : 'Nueva nota', form);
}
