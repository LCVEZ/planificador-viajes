// Modulos "Por visitar" y "Sitios de interes", mas la ficha de cada lugar con sus recomendados.
import {
  CIUDADES, E, aparecer, aviso, borrar, campo, chips, confirmar, contador, diasDeCiudad, distanciaKm, fmtDia, fmtDist, guardar, h, apiJson,
  fotoDeCiudad, hoja, icono, minutosAPie, mostrarEscena, movimiento, ordenCiudades, pedirEscena, poner, rutaGoogle, volverEscena, todosLugares, urlSegura, vigilarUbicacion, ciudadActual, cap,
} from './nucleo.js';
import { mapa } from './mapa.js';

const ICONO_TIPO = { monumento: 'monumento', museo: 'museo', iglesia: 'iglesia', mirador: 'mirador', parque: 'parque', barrio: 'barrio', mercado: 'mercado', palacio: 'monumento', restaurante: 'comida', tapas: 'comida', bocadillos: 'comida', cafe: 'cafe', dulces: 'dulce' };

export const registroLista = (id) => E.col.lista.find((r) => r.id === id);
export const enLista = (l) => {
  const r = registroLista(l.id);
  if (r) return !r.quitado;
  return Boolean(l.imprescindible && l.grupo === 'visitar') || Boolean(l.propio);
};
export const estaHecho = (id) => Boolean(registroLista(id)?.hecho);
export const lugaresEnLista = () => todosLugares().filter(enLista);

function etiquetaPrecio(l) {
  if (l.precio_eur === 0) return h('span', { class: 'etq gratis' }, 'Gratis');
  if (l.precio_eur != null) return h('span', { class: `etq${l.precio_eur <= 10 ? ' barato' : ''}` }, `${l.grupo === 'comer' ? '~' : ''}${l.precio_eur} EUR`);
  return h('span', { class: 'etq' }, 'Precio por confirmar');
}

const distanciaDesdeMi = (l) => (E.pos && l.lat != null ? distanciaKm(E.pos, l) : null);
const costo = (l) => (l.precio_eur == null ? 999 : l.precio_eur);

function tarjetaMini(l) {
  const km = distanciaDesdeMi(l);
  return h('button', { class: 'mini aparece', onclick: () => fichaLugar(l) },
    h('span', { class: 'mini-ic' }, icono(ICONO_TIPO[l.tipo] || 'pin')),
    h('span', { class: 'mini-tx' },
      h('strong', {}, l.nombre),
      h('small', { class: 'tenue' }, l.resumen), h('small', { class: 'horario' }, icono('calendario', 13), l.horario || 'Horario por confirmar')),
    h('span', { class: 'mini-der' }, etiquetaPrecio(l), km != null && km < 60 && h('small', { class: 'tenue' }, fmtDist(km))));
}

// Recomendados: cerca del lugar y primero lo gratis o barato.
export function recomendados(l) {
  const vecinos = todosLugares().filter((o) => o.ciudad === l.ciudad && o.id !== l.id && o.lat != null);
  const km = (o) => (l.lat != null ? distanciaKm(l, o) : 0);
  const comer = vecinos.filter((o) => o.grupo === 'comer').sort((a, b) => (km(a) + costo(a) / 30) - (km(b) + costo(b) / 30)).slice(0, 4);
  const visitar = vecinos.filter((o) => o.grupo === 'visitar' && costo(o) <= 16).sort((a, b) => (km(a) + costo(a) / 15) - (km(b) + costo(b) / 15)).slice(0, 4);
  return { comer, visitar };
}

export function fichaLugar(l) {
  let mapaAbierto;
  const cuerpo = h('div', { class: 'ficha' });
  const lineaDistancia = h('p', { class: 'dist' });
  const pintarDistancia = () => {
    const km = distanciaDesdeMi(l);
    lineaDistancia.replaceChildren(
      icono('ruta', 18),
      km == null ? 'Activa tu ubicación para ver a qué distancia estás'
        : km < 60 ? `Estás a ${fmtDist(km)}: unos ${minutosAPie(km)} min caminando`
          : `Estás a ${fmtDist(km)} de aquí`,
    );
  };
  pintarDistancia();
  document.addEventListener('ubicacion', pintarDistancia);

  const hecho = estaHecho(l.id);
  const dentro = enLista(l);
  const rec = recomendados(l);
  const web = urlSegura(l.web);
  const consulta = l.lat != null ? `${l.lat},${l.lng}` : encodeURIComponent(`${l.nombre}, ${CIUDADES[l.ciudad] || ''}`);
  const compartir = `https://wa.me/?text=${encodeURIComponent(`${l.nombre}, ${CIUDADES[l.ciudad] || ''}\nhttps://www.google.com/maps/search/?api=1&query=${consulta}`)}`;

  const contMapa = h('div', { class: 'ficha-mapa' });
  mostrarEscena(l.ciudad, l.foto);
  const foto = l.foto || fotoDeCiudad(l.ciudad);
  const creditoFoto = l.foto ? `Foto referencial: ${l.foto_autor}, ${l.foto_licencia}` : `Foto referencial de ${CIUDADES[l.ciudad] || ''}`;
  // poner y no append: append escribia "undefined" y "false" como texto al final de la ficha.
  poner(cuerpo, [
    foto && h('figure', { class: 'ficha-foto' }, h('img', { src: foto, alt: l.foto ? l.nombre : `Vista de ${CIUDADES[l.ciudad]}`, width: 720, height: 405 }), h('figcaption', {}, creditoFoto)),
    h('div', { class: 'ficha-etq' }, etiquetaPrecio(l), h('span', { class: 'etq' }, CIUDADES[l.ciudad] || l.ciudad), l.tipo && h('span', { class: 'etq' }, cap(l.tipo))),
    l.resumen && h('p', {}, l.resumen),
    contMapa,
    lineaDistancia,
    h('div', { class: 'fila-botones' },
      h('a', { class: 'btn primario', href: rutaGoogle(l, E.pos), target: '_blank', rel: 'noopener' }, icono('ruta', 18), 'Cómo llegar'),
      h('a', { class: 'btn', href: compartir, target: '_blank', rel: 'noopener', 'aria-label': 'Compartir por WhatsApp' }, icono('whatsapp', 18), 'Enviar')),
    h('div', { class: 'fila-botones' },
      l.grupo === 'visitar' || dentro ? h('button', {
        class: `btn${hecho ? ' ok' : ''}`,
        onclick: async () => { await marcar(l.id, !hecho); ficha.cerrar(); },
      }, icono('check', 18), hecho ? 'Quitar tachado' : 'Tachar: ya fuimos') : null,
      h('button', {
        class: 'btn',
        onclick: async () => {
          await guardar('lista', { ...registroLista(l.id), id: l.id, quitado: dentro, hecho: dentro ? false : estaHecho(l.id) });
          aviso(dentro ? 'Quitado de Por visitar' : 'Agregado a Por visitar');
          ficha.cerrar();
        },
      }, icono(dentro ? 'cerrar' : 'mas2', 18), dentro ? 'Quitar de la lista' : 'Agregar a la lista')),
    h('dl', { class: 'datos' },
      dato('Entrada', l.precio_texto),
      dato('Gratis', l.gratis_cuando),
      dato('Horario', l.horario),
      dato('Dirección', l.direccion),
      dato('Consejo', l.consejo)),
    h('div', { class: 'enlaces' },
      web && h('a', { href: web, target: '_blank', rel: 'noopener' }, icono('enlace', 15), 'Sitio oficial')),
    rec.comer.length > 0 && h('section', {}, h('h3', {}, 'Para comer barato cerca'), rec.comer.map(tarjetaMini)),
    rec.visitar.length > 0 && h('section', {}, h('h3', {}, 'Recomendados sin gastar mucho'), rec.visitar.map(tarjetaMini)),
    h('p', { class: 'tenue pequeno' }, 'Precios y horarios de referencia. Confirma en el sitio oficial antes de ir.'),
    l.propio && h('button', {
      class: 'btn peligro',
      onclick: async () => {
        if (await confirmar('Borrar este sitio', `Se borra "${l.nombre}" de la app.`)) { await borrar('lugares', l.id); ficha.cerrar(); }
      },
    }, icono('basura', 18), 'Borrar este sitio'),
  ]);
  const ficha = hoja(l.nombre, cuerpo, {
    ancha: true,
    alCerrar: () => { document.removeEventListener('ubicacion', pintarDistancia); mapaAbierto?.destruir(); volverEscena(); },
  });
  if (l.lat != null) mapaAbierto = mapa(contMapa, { puntos: [{ ...l }], alto: 230, conLinea: true });
  else contMapa.remove();
  aparecer(cuerpo);
}

function dato(tit, val) {
  if (!val) return null;
  return h('div', {}, h('dt', {}, tit), h('dd', {}, val));
}

async function marcar(id, hecho) {
  await guardar('lista', { ...registroLista(id), id, hecho, quitado: false, hecho_en: hecho ? Date.now() : null });
}

// ---------- Por visitar ----------
let ciudadVisitar = null;
export function vistaVisitar() {
  if (ciudadVisitar && !CIUDADES[ciudadVisitar]) ciudadVisitar = null;
  if (ciudadVisitar) pedirEscena(ciudadVisitar);
  const lista = lugaresEnLista();
  const hechos = lista.filter((l) => estaHecho(l.id)).length;
  const raiz = h('div', {});
  const num = h('strong', { class: 'grande' }, '0');
  const barra = h('div', { class: 'barra-llena' });
  raiz.append(
    h('header', { class: 'cab-vista' },
      h('div', {}, h('h1', {}, 'Por visitar'), h('p', { class: 'tenue' }, 'Tacha lo que ya conocieron. Toca un sitio para ver el mapa y qué hay cerca y barato.')),
      h('div', { class: 'cab-botones' },
        h('button', { class: 'btn primario', onclick: () => formularioLugar() }, icono('mas2', 18), 'Sitio'),
        h('button', { class: 'btn', onclick: () => formularioDestino() }, icono('mas2', 18), 'Destino'))),
    h('div', { class: 'tarjeta progreso' }, h('div', {}, num, h('span', { class: 'tenue' }, ` de ${lista.length} tachados`)), h('div', { class: 'barra' }, barra)),
    chips([[null, 'Todas'], ...ordenCiudades().map((c) => [c, CIUDADES[c]])], ciudadVisitar, (c) => { ciudadVisitar = c; document.dispatchEvent(new CustomEvent('repintar')); }, 'desliza'),
  );
  contador(num, hechos);
  const ancho = `${lista.length ? (hechos / lista.length) * 100 : 0}%`;
  if (movimiento.activo) requestAnimationFrame(() => { barra.style.width = ancho; });
  else barra.style.width = ancho;

  for (const c of ordenCiudades()) {
    if (ciudadVisitar && c !== ciudadVisitar) continue;
    const deCiudad = lista.filter((l) => l.ciudad === c).sort((a, b) => Number(estaHecho(a.id)) - Number(estaHecho(b.id)) || Number(b.grupo === 'visitar') - Number(a.grupo === 'visitar'));
    const dias = diasDeCiudad(c);
    const destino = E.col.destinos.find((d) => d.id === c);
    raiz.append(h('section', { class: 'bloque-ciudad' },
      h('div', { class: 'tit-ciudad' },
        h('h2', {}, CIUDADES[c]),
        h('span', { class: 'tit-der' },
          h('small', { class: 'tenue' }, dias.length === 0 ? 'Sin fechas' : dias.length === 1 ? fmtDia(dias[0]) : `${dias.length} días`),
          destino && h('button', { class: 'btn-icono chico', 'aria-label': `Editar destino ${destino.nombre}`, onclick: () => formularioDestino(destino) }, icono('lapiz', 16)))),
      deCiudad.length === 0
        ? h('p', { class: 'vacio' }, destino ? 'Aún no hay sitios aquí. Toca Sitio para agregar el primero.' : 'Aún no hay sitios en la lista. Agrégalos desde Sitios de interés.')
        : deCiudad.map(filaLista)));
  }
  aparecer(raiz);
  return raiz;
}

function filaLista(l) {
  const hecho = estaHecho(l.id);
  const km = distanciaDesdeMi(l);
  return h('div', { class: `fila-lista aparece${hecho ? ' hecho' : ''}` },
    h('button', {
      class: 'marcador',
      role: 'checkbox',
      'aria-checked': String(hecho),
      'aria-label': `${hecho ? 'Quitar tachado de' : 'Tachar'} ${l.nombre}`,
      onclick: () => marcar(l.id, !hecho),
    }, icono('check', 16)),
    h('button', { class: 'fila-tx', onclick: () => fichaLugar(l) },
      h('span', { class: 'nombre' }, l.nombre),
      h('small', { class: 'tenue' }, [cap(l.tipo), km != null && km < 60 ? fmtDist(km) : null].filter(Boolean).join(' · ')), h('small', { class: 'horario' }, icono('calendario', 13), l.horario || 'Horario por confirmar')),
    etiquetaPrecio(l));
}

// ---------- Sitios de interes ----------
let filtroCiudad = null;
let ciudadPropuesta = false;
let filtroTipo = 'todo';
let modoMapa = false;
let mapaSitios = null;
const FILTROS = [['todo', 'Todo'], ['gratis', 'Gratis'], ['barato', 'Hasta 10 EUR'], ['museo', 'Museos'], ['monumento', 'Monumentos'], ['iglesia', 'Iglesias'], ['mirador', 'Miradores y parques'], ['barrio', 'Barrios y mercados'], ['comer', 'Comer barato']];

function pasaFiltro(l) {
  if (filtroCiudad && l.ciudad !== filtroCiudad) return false;
  switch (filtroTipo) {
    case 'gratis': return l.precio_eur === 0;
    case 'barato': return l.precio_eur != null && l.precio_eur <= 10;
    case 'museo': return l.tipo === 'museo';
    case 'monumento': return ['monumento', 'palacio'].includes(l.tipo);
    case 'iglesia': return l.tipo === 'iglesia';
    case 'mirador': return ['mirador', 'parque'].includes(l.tipo);
    case 'barrio': return ['barrio', 'mercado'].includes(l.tipo);
    case 'comer': return l.grupo === 'comer';
    default: return true;
  }
}

// Con el mapa abierto la ubicacion ya se dibuja sola: rehacerlo entero lo haria parpadear.
export const sitiosEnMapa = () => modoMapa;

export function vistaSitios() {
  mapaSitios?.destruir();
  mapaSitios = null;
  // Solo se propone la ciudad actual la primera vez: "Todas" debe quedarse elegida.
  if (!ciudadPropuesta) { filtroCiudad = ciudadActual(); ciudadPropuesta = true; }
  if (filtroCiudad && !CIUDADES[filtroCiudad]) filtroCiudad = null;
  if (filtroCiudad) pedirEscena(filtroCiudad);
  const repintar = () => document.dispatchEvent(new CustomEvent('repintar'));
  const res = todosLugares().filter(pasaFiltro).sort((a, b) => {
    const da = distanciaDesdeMi(a);
    const db = distanciaDesdeMi(b);
    if (da != null && db != null && filtroCiudad) return da - db;
    return Number(Boolean(b.imprescindible)) - Number(Boolean(a.imprescindible)) || costo(a) - costo(b);
  });
  const raiz = h('div', {},
    h('header', { class: 'cab-vista' },
      h('div', {}, h('h1', {}, 'Sitios de interés'), h('p', { class: 'tenue' }, `${res.length} sitios${filtroCiudad ? ` en ${CIUDADES[filtroCiudad]}` : ''}, de lo gratis a lo imprescindible.`)),
      h('button', { class: 'btn', onclick: () => { modoMapa = !modoMapa; repintar(); } }, icono(modoMapa ? 'lista' : 'pin', 18), modoMapa ? 'Lista' : 'Mapa')),
    chips([[null, 'Todas'], ...ordenCiudades().map((c) => [c, CIUDADES[c]])], filtroCiudad, (c) => { filtroCiudad = c; repintar(); }, 'desliza'),
    chips(FILTROS, filtroTipo, (t) => { filtroTipo = t; repintar(); }, 'desliza'));
  if (modoMapa) {
    const cont = h('div', { class: 'mapa-grande' });
    raiz.append(cont);
    setTimeout(() => {
      if (cont.isConnected) mapaSitios = mapa(cont, { puntos: res.map((l) => ({ ...l, clase: l.grupo === 'comer' ? 'comer' : 'destino' })), alto: '100%', alTocar: fichaLugar });
    }, 0);
  } else if (!res.length) {
    raiz.append(h('p', { class: 'vacio' }, 'Nada con ese filtro. Prueba con otra ciudad.'));
  } else {
    raiz.append(h('div', { class: 'rejilla' }, res.map((l) => h('button', { class: `tarjeta sitio aparece${estaHecho(l.id) ? ' hecho' : ''}`, onclick: () => fichaLugar(l) },
      l.foto ? h('img', { class: 'sitio-foto', src: l.foto, alt: '', loading: 'lazy', width: 360, height: 200 }) : h('span', { class: 'sitio-ic' }, icono(ICONO_TIPO[l.tipo] || 'pin', 22)),
      h('strong', {}, l.nombre),
      h('small', { class: 'tenue dos-lineas' }, l.resumen),
      h('small', { class: 'horario' }, icono('calendario', 13), l.horario || 'Horario por confirmar'),
      h('span', { class: 'sitio-pie' }, etiquetaPrecio(l), h('small', { class: 'tenue' }, CIUDADES[l.ciudad]))))));
    aparecer(raiz);
  }
  vigilarUbicacion();
  return raiz;
}

// ---------- Sitio propio ----------
export function formularioLugar({ ciudad: ciudadInicial } = {}) {
  const nombre = h('input', { required: true, maxLength: 120, placeholder: 'Ej: Churrería San Ginés' });
  const ciudad = h('select', {});
  const opcionesCiudad = (elegida) => ciudad.replaceChildren(
    ...ordenCiudades().map((c) => h('option', { value: c, selected: c === elegida }, CIUDADES[c])),
    h('option', { value: 'nuevo' }, 'Otro destino nuevo...'),
  );
  let ciudadPrevia = ciudadInicial || ciudadVisitar || ciudadActual() || 'madrid';
  opcionesCiudad(ciudadPrevia);
  ciudad.addEventListener('change', () => {
    if (ciudad.value !== 'nuevo') { ciudadPrevia = ciudad.value; return; }
    ciudad.value = ciudadPrevia;
    formularioDestino(null, (d) => { ciudadPrevia = d.id; opcionesCiudad(d.id); });
  });
  const grupo = h('select', {}, h('option', { value: 'visitar' }, 'Para visitar'), h('option', { value: 'comer' }, 'Para comer'));
  const precio = h('input', { type: 'number', min: 0, step: '0.5', inputMode: 'decimal', placeholder: '0 si es gratis' });
  const nota = h('textarea', { rows: 2, maxLength: 500 });
  const buscar = h('input', {
    type: 'search', placeholder: 'Dirección o nombre del negocio',
    // Enter busca: antes enviaba el formulario y guardaba el sitio sin ubicación.
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); btnBuscar.click(); } },
  });
  const opciones = h('div', { class: 'opciones-geo' });
  let punto = null;
  const elegido = h('small', { class: 'tenue' }, 'Sin ubicación todavía');
  const fijar = (p, texto) => { punto = p; elegido.textContent = `Ubicación: ${texto}`; opciones.replaceChildren(); };
  const btnBuscar = h('button', {
    class: 'btn', type: 'button',
    onclick: async () => {
      if (buscar.value.trim().length < 3) return;
      opciones.replaceChildren(h('small', { class: 'tenue' }, 'Buscando...'));
      try {
        const r = await apiJson(`geocodificar?q=${encodeURIComponent(`${buscar.value}, ${CIUDADES[ciudad.value]}`)}`);
        opciones.replaceChildren(...(r.length ? r.map((x) => h('button', { class: 'chip', type: 'button', onclick: () => fijar(x, x.nombre) }, x.nombre)) : [h('small', { class: 'tenue' }, 'Sin resultados')]));
      } catch { opciones.replaceChildren(h('small', { class: 'tenue' }, 'Necesitas internet para buscar')); }
    },
  }, icono('buscar', 18), 'Buscar');
  const form = h('form', {
    class: 'form',
    onsubmit: async (e) => {
      e.preventDefault();
      if (!nombre.value.trim() || ciudad.value === 'nuevo') return;
      const dir = elegido.textContent.startsWith('Ubicación: ') ? elegido.textContent.slice(11) : '';
      await guardar('lugares', {
        propio: true, nombre: nombre.value.trim(), ciudad: ciudad.value, grupo: grupo.value, tipo: grupo.value === 'comer' ? 'restaurante' : 'monumento',
        precio_eur: precio.value === '' ? null : Number(precio.value), resumen: nota.value.trim(), direccion: dir, lat: punto?.lat ?? null, lng: punto?.lng ?? null,
      });
      aviso('Sitio agregado');
      hj.cerrar();
    },
  },
  campo('Nombre', nombre),
  h('div', { class: 'dos' }, campo('Ciudad', ciudad), campo('Es', grupo)),
  campo('Precio por persona (EUR)', precio),
  campo('Ubicación', h('div', { class: 'fila-buscar' }, buscar, btnBuscar)),
  opciones,
  h('button', {
    class: 'btn', type: 'button',
    onclick: () => {
      navigator.geolocation?.getCurrentPosition(
        (p) => fijar({ lat: p.coords.latitude, lng: p.coords.longitude }, 'donde estoy ahora'),
        () => aviso('No se pudo leer tu ubicación'),
      );
    },
  }, icono('pin', 18), 'Usar donde estoy ahora'),
  elegido,
  campo('Nota', nota),
  h('button', { class: 'btn primario ancho', type: 'submit' }, 'Guardar sitio'));
  const hj = hoja('Agregar un sitio', form);
}

// ---------- Destino nuevo ----------
// Una ciudad que no estaba en el plan: aparece en el itinerario, los filtros, los sitios y los eventos.
export function formularioDestino(existente = null, alCrear = null) {
  const d = existente || {};
  let punto = d.lat != null ? { lat: d.lat, lng: d.lng } : null;
  let pais = d.pais || 'otro';
  const nombre = h('input', { required: true, maxLength: 60, placeholder: 'Ej: Lisboa', value: d.nombre || '' });
  const desde = h('input', { type: 'date', value: d.desde || '' });
  const hasta = h('input', { type: 'date', value: d.hasta || '' });
  const nota = h('textarea', { rows: 2, maxLength: 500, placeholder: 'Hotel, cómo llegar...', value: d.nota || '' });
  const opciones = h('div', { class: 'opciones-geo' });
  const elegido = h('small', { class: 'tenue' }, punto ? 'Ubicación fijada en el mapa' : 'Busca la ciudad para fijarla en el mapa. También se puede guardar sin eso.');
  const buscarCiudad = async () => {
    const q = nombre.value.trim();
    if (q.length < 3) { aviso('Escribe el nombre de la ciudad', 'mal'); return; }
    opciones.replaceChildren(h('small', { class: 'tenue' }, 'Buscando...'));
    try {
      const r = await apiJson(`geocodificar?q=${encodeURIComponent(q)}`);
      opciones.replaceChildren(...(r.length ? r.map((x) => h('button', {
        class: 'chip', type: 'button',
        onclick: () => {
          punto = { lat: x.lat, lng: x.lng };
          const paisTexto = x.nombre.split(',').pop().trim().toLowerCase();
          pais = paisTexto.includes('ital') ? 'it' : paisTexto.includes('españa') || paisTexto.includes('spain') ? 'es' : 'otro';
          nombre.value = x.nombre.split(',')[0].trim().slice(0, 60);
          elegido.textContent = `Ubicación: ${x.nombre}`;
          opciones.replaceChildren();
        },
      }, x.nombre)) : [h('small', { class: 'tenue' }, 'Sin resultados')]));
    } catch { opciones.replaceChildren(h('small', { class: 'tenue' }, 'Necesitas internet para buscar')); }
  };
  nombre.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); buscarCiudad(); } });
  desde.addEventListener('change', () => { hasta.min = desde.value; if (!hasta.value || hasta.value < desde.value) hasta.value = desde.value; });
  hasta.min = desde.value;

  const form = h('form', {
    class: 'form',
    onsubmit: async (e) => {
      e.preventDefault();
      const n = nombre.value.trim();
      if (!n) return;
      if (hasta.value && !desde.value) { aviso('Falta la fecha de llegada', 'mal'); return; }
      if (desde.value && hasta.value && hasta.value < desde.value) { aviso('La salida no puede ser antes de la llegada', 'mal'); return; }
      const reg = await guardar('destinos', { ...d, nombre: n, desde: desde.value || null, hasta: hasta.value || desde.value || null, nota: nota.value.trim(), lat: punto?.lat ?? null, lng: punto?.lng ?? null, pais });
      aviso(existente ? 'Destino actualizado' : 'Destino agregado');
      await hj.cerrar();
      if (alCrear) alCrear(reg);
    },
  },
  campo('Ciudad o lugar', h('div', { class: 'fila-buscar' }, nombre, h('button', { class: 'btn', type: 'button', onclick: buscarCiudad }, icono('buscar', 18), 'Buscar'))),
  opciones,
  elegido,
  h('div', { class: 'dos' }, campo('Llegada', desde), campo('Salida', hasta)),
  h('small', { class: 'tenue' }, 'Con fechas aparece en el itinerario. Sin fechas queda como destino por decidir.'),
  campo('Nota', nota),
  h('button', { class: 'btn primario ancho', type: 'submit' }, existente ? 'Guardar cambios' : 'Agregar destino'),
  existente && h('button', {
    class: 'btn peligro ancho', type: 'button',
    onclick: async () => {
      const sitios = E.col.lugares.filter((l) => l.ciudad === d.id);
      const eventos = E.col.eventos.filter((x) => x.ciudad === d.id);
      const extra = sitios.length || eventos.length ? ` También se borran ${sitios.length} sitios y ${eventos.length} eventos que agregaste ahí.` : '';
      if (!(await confirmar('Borrar destino', `Se borra ${d.nombre} del viaje.${extra} Los gastos y notas se conservan.`))) return;
      for (const l of sitios) await borrar('lugares', l.id);
      for (const x of eventos) await borrar('eventos', x.id);
      await borrar('destinos', d.id);
      hj.cerrar();
    },
  }, icono('basura', 18), 'Borrar destino'));
  const hj = hoja(existente ? 'Editar destino' : 'Agregar destino', form);
}
