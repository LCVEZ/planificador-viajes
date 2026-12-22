// Hoy, traslados, frases, si pierdes algo, clima y maleta. Todo funciona sin internet salvo el pronostico nuevo.
import { CIUDADES, E, actualizarPronostico, aviso, fmtDia, h, hoyTexto, icono, iconoClima, itinerario, textoAudio } from './nucleo.js';
import { verDocumento } from './v-documentos.js';
import { estanciaDe, filaChequeo } from './v-extras.js';
import { fmtFalta, reloj } from './v-vuelos.js';

const repintar = () => document.dispatchEvent(new CustomEvent('repintar'));
const cab = (t, s) => h('header', { class: 'cab-vista' }, h('div', {}, h('h1', {}, t), s && h('p', { class: 'tenue' }, s)));

// ---------- Hoy ----------
function todosLosTramos() {
  const vuelos = (E.catalogo.vuelos || []).map((v) => ({
    id: v.id, cuando: v.salida, titulo: `Vuelo ${v.numero}, ${v.desde.iata} a ${v.hasta.iata}`,
    llega: llegadaDe(v), detalle: `Llegar al aeropuerto ${Math.round(v.presentarse_min / 60 * 10) / 10} h antes.${v.desde.terminal ? ` Sale de ${v.desde.terminal}.` : ''}${v.hasta.terminal ? ` Llega a ${v.hasta.terminal}.` : ''}`, doc: v.codigo, tipo: 'vuelo', tz: v.desde.tz,
  }));
  return [...(E.catalogo.tramos || []), ...vuelos];
}
const fechaDe = (t) => t.fecha || new Date(t.cuando).toLocaleDateString('en-CA', { timeZone: t.tz || 'Europe/Madrid' });
const horaDe = (t) => (t.cuando ? new Date(t.cuando).toLocaleTimeString('es-ES', { timeZone: t.tz || 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false }) : 'Hora abierta');
function llegadaDe(v) {
  const hora = new Date(v.llegada).toLocaleTimeString('es-ES', { timeZone: v.hasta.tz, hour: '2-digit', minute: '2-digit', hour12: false });
  const dia = (x, tz) => new Date(x).toLocaleDateString('es-ES', { timeZone: tz, day: 'numeric', month: 'numeric' });
  return dia(v.llegada, v.hasta.tz) === dia(v.salida, v.desde.tz) ? hora : `${hora} del ${dia(v.llegada, v.hasta.tz)}`;
}
export const horasDe = (t) => (t.llega ? `${horaDe(t)} a ${t.llega}` : horaDe(t));
export const tramosDeDia = (fecha) => todosLosTramos().filter((t) => fechaDe(t) === fecha).sort((a, b) => (a.cuando || 'z').localeCompare(b.cuando || 'z'));
const docDe = (t) => (t.doc ? E.col.documentos.find((d) => d.titulo.includes(t.doc)) : null);

export function filaTramo(t) {
  const d = docDe(t);
  return h('div', { class: 'tramo' },
    h('span', { class: 'mini-ic' }, icono(t.tipo === 'vuelo' ? 'avion' : t.tipo === 'evento' ? 'ticket' : t.tipo === 'hotel' ? 'cama' : 'transporte')),
    h('span', { class: 'mini-tx' }, h('strong', {}, `${horasDe(t)} · ${t.titulo}`), h('small', { class: 'tenue' }, t.detalle)),
    d && h('button', { class: 'btn-icono', 'aria-label': `Abrir ${d.titulo}`, onclick: () => verDocumento(d) }, icono('documento', 18)));
}

export function tarjetaHoy(ir) {
  const hoy = hoyTexto();
  const ahora = Date.now();
  const lista = todosLosTramos().sort((a, b) => fechaDe(a).localeCompare(fechaDe(b)) || (a.cuando || '').localeCompare(b.cuando || ''));
  const proximo = lista.find((t) => t.cuando && t.tipo !== 'hotel' && new Date(t.cuando).getTime() > ahora);
  const deHoy = lista.filter((t) => fechaDe(t) === hoy);
  const noche = estanciaDe(hoy);
  if (!proximo && !deHoy.length) return null;
  const tiempo = proximo && new Date(proximo.cuando).getTime();
  return h('section', { class: 'tarjeta hoy-card' },
    proximo && h('button', { class: 'hoy-reloj', onclick: () => ir(proximo.tipo === 'vuelo' ? '/vuelos' : '/') },
      h('small', {}, `Próximo: ${proximo.titulo}`),
      reloj(() => fmtFalta(tiempo - Date.now())),
      h('small', {}, `${fmtDia(fechaDe(proximo))}, ${horasDe(proximo)}`)),
    deHoy.length > 0 && h('div', {}, h('h2', {}, 'Hoy'), deHoy.map(filaTramo)),
    noche && deHoy.length > 0 && h('p', { class: 'pequeno' }, h('strong', {}, 'Esta noche: '), noche.nombre ? `${noche.nombre}, ${noche.direccion}` : `${noche.ciudad}, sin reserva`));
}

// ---------- Traslados ----------
const RUTA = (a, b) => `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(a)}&destination=${encodeURIComponent(b)}&travelmode=transit`;
const TRASLADOS = [
  { t: 'Aeropuerto de Madrid al centro', f: 'Día 1', a: 'Aeropuerto de Madrid Barajas T4', b: 'Barrio de las Letras, Madrid', op: ['Cercanías desde la T4: la opción más barata si vas ligero.', 'Metro línea 8, con suplemento de aeropuerto.', 'Taxi con tarifa fija dentro de la M-30.'] },
  { t: 'Hotel a Atocha y Chamartín', f: 'Días 2 y 3', a: 'Barrio de las Letras, Madrid', b: 'Estación de Atocha, Madrid', op: ['A Atocha se llega caminando en unos 15 minutos.', 'A Chamartín, Cercanías desde Atocha.'], nota: 'El acceso al tren cierra unos minutos antes de la salida.' },
  { t: 'Fiumicino a Roma', f: 'Día 5', a: 'Aeroporto di Roma Fiumicino Terminal 3', b: 'Roma Termini', op: ['Leonardo Express: directo hasta Termini en 32 minutos.', 'Autobús al centro: más barato y más lento.', 'Taxi con tarifa fija. Pregúntala antes de subir.'] },
  { t: 'Aeropuerto de Barcelona al centro', f: 'Día 8', a: 'Aeropuerto de Barcelona T1', b: 'El Born, Barcelona', op: ['Aerobús hasta Plaça de Catalunya.', 'Metro línea 9 Sud con transbordo.', 'Taxi: unos 30 minutos sin tráfico.'] },
];
export function vistaTraslados() {
  return h('div', {},
    cab('Traslados', 'Cómo moverte entre aeropuertos, estaciones y alojamiento.'),
    TRASLADOS.map((x) => h('article', { class: 'tarjeta req' },
      h('small', { class: 'tenue' }, x.f), h('h2', {}, x.t),
      h('ul', { class: 'lista' }, x.op.map((o) => h('li', {}, o))),
      x.nota && h('p', { class: 'trad-nota pequeno' }, x.nota),
      h('a', { class: 'btn ancho', href: RUTA(x.a, x.b), target: '_blank', rel: 'noopener' }, icono('ruta', 18), 'Ver ruta en Maps'))),
  );
}

// ---------- Frases ----------
const FRASES = {
  Restaurante: [
    ['La cuenta, por favor', 'Il conto, per favore', 'El compte, si us plau'],
    ['¿Tiene menú del día?', 'Avete un menù del giorno?', 'Teniu menú del dia?'],
    ['Una mesa para dos', 'Un tavolo per due', 'Una taula per a dos'],
    ['Agua sin gas, por favor', 'Acqua naturale, per favore', 'Aigua sense gas, si us plau'],
    ['¿Qué me recomienda?', 'Che cosa mi consiglia?', 'Què em recomana?'],
    ['Soy alérgico a...', 'Sono allergico a...', 'Soc al·lèrgic a...'],
    ['¿Se puede pagar con tarjeta?', 'Posso pagare con la carta?', 'Puc pagar amb targeta?'],
    ['¿Dónde está el baño?', 'Dov\'è il bagno?', 'On és el lavabo?'],
  ],
  Transporte: [
    ['¿Dónde está la estación?', 'Dov\'è la stazione?', 'On és l\'estació?'],
    ['Un billete a...', 'Un biglietto per...', 'Un bitllet per a...'],
    ['¿A qué hora sale?', 'A che ora parte?', 'A quina hora surt?'],
    ['¿De qué andén sale?', 'Da quale binario parte?', 'De quina via surt?'],
    ['¿Este tren va a...?', 'Questo treno va a...?', 'Aquest tren va a...?'],
    ['Lléveme a esta dirección', 'Mi porti a questo indirizzo', 'Porti\'m a aquesta adreça'],
    ['¿Cuánto cuesta hasta allí?', 'Quanto costa fin lì?', 'Quant costa fins allà?'],
    ['Perdí mi vuelo', 'Ho perso il volo', 'He perdut el vol'],
  ],
  Emergencia: [
    ['¡Ayuda!', 'Aiuto!', 'Ajuda!'],
    ['Llame a una ambulancia', 'Chiami un\'ambulanza', 'Truqui a una ambulància'],
    ['Llame a la policía', 'Chiami la polizia', 'Truqui a la policia'],
    ['Necesito un médico', 'Ho bisogno di un medico', 'Necessito un metge'],
    ['Me robaron', 'Mi hanno derubato', 'M\'han robat'],
    ['Perdí mi pasaporte', 'Ho perso il passaporto', 'He perdut el passaport'],
    ['Soy turista', 'Sono un turista', 'Soc un turista'],
    ['No hablo italiano', 'Non parlo italiano', 'No parlo català'],
  ],
};
let idiomaFrase = 'it';
export function vistaFrases() {
  const col = idiomaFrase === 'it' ? 1 : 2;
  const lang = idiomaFrase === 'it' ? 'it-IT' : 'ca-ES';
  return h('div', {},
    cab('Frases útiles', 'Funcionan sin internet. Toca el altavoz para oírlas o muéstrale la pantalla a la otra persona.'),
    h('div', { class: 'chips mitades' }, [['it', 'Italiano'], ['ca', 'Catalán']].map(([v, t]) => h('button', { class: `chip${v === idiomaFrase ? ' activo' : ''}`, 'aria-pressed': String(v === idiomaFrase), onclick: () => { idiomaFrase = v; repintar(); } }, t))),
    Object.entries(FRASES).map(([grupo, lista]) => h('section', { class: 'bloque-ciudad' }, h('h2', {}, grupo), lista.map((f) => h('div', { class: 'fila-lista' },
      h('span', { class: 'fila-tx' }, h('strong', { class: 'frase' }, f[col]), h('small', { class: 'tenue' }, f[0])),
      h('button', { class: 'btn-icono', 'aria-label': `Escuchar: ${f[col]}`, onclick: () => textoAudio(f[col], lang) }, icono('altavoz', 18)))))));
}

// ---------- Si pierdes algo ----------
const PERDIDAS = [
  { t: 'Pasaporte', p: ['Busca con calma donde estuviste por última vez y pregunta en el hotel o en objetos perdidos.', 'Denuncia en la policía: 091 en España, 113 en Italia. Pide copia de la denuncia, la vas a necesitar.', 'Abre la copia en Documentos, grupo Identidad, si la subiste.', 'Contacta al consulado de tu país para el documento de viaje. Llévales la denuncia, foto y una copia.', 'Avisa a la aerolínea: el vuelo lleva los datos del pasaporte.', 'Avisa al seguro si necesitas asistencia: el voucher está en Documentos.'] },
  { t: 'Teléfono', p: ['Desde otro dispositivo, abre Buscar (iPhone) o Encontrar mi dispositivo (Android) y márcalo como perdido.', 'Si fue robo, no vayas a buscarlo tú: denuncia en la policía.', 'Llama a tu operador para bloquear la línea.', 'Cambia la clave de tu correo y de tu banco desde otro dispositivo.'] },
  { t: 'Tarjeta o dinero', p: ['Bloquéala de inmediato desde la app del banco o por teléfono.', 'Revisa los últimos movimientos y anota lo que no reconozcas.', 'Si fue robo, denuncia en la policía. El banco o el seguro pueden pedir la denuncia.', 'Usa la otra tarjeta y ten efectivo de reserva separado.', 'Registra lo perdido en Gastos para tener el total.'] },
  { t: 'Maleta en el aeropuerto', p: ['No salgas de la zona de equipaje: ve al mostrador de la aerolínea o de equipajes.', 'Pide el informe PIR con su número y guárdalo.', 'Reclama por escrito lo antes posible.', 'Guarda facturas de lo que debas comprar y avisa al seguro.'] },
];
export function vistaPerdi(ir) {
  return h('div', {},
    cab('Si pierdes algo', 'Pasos claros para un mal momento. Funciona sin internet.'),
    h('button', { class: 'btn peligro ancho', onclick: () => ir('/emergencias') }, icono('telefono', 18), 'Ver números de emergencia'),
    PERDIDAS.map((x) => h('details', { class: 'tarjeta req' }, h('summary', {}, x.t), h('ol', { class: 'lista' }, x.p.map((s) => h('li', {}, s))))),
    h('a', { class: 'btn ancho sep', href: 'https://www.google.com/maps/search/?api=1&query=Consulado', target: '_blank', rel: 'noopener' }, icono('pin', 18), 'Buscar el consulado cercano'));
}

// ---------- Clima ----------
function consejo(d) {
  const partes = [];
  if (d.min <= 3) partes.push('abrigo grueso, gorro y guantes');
  else if (d.min <= 9) partes.push('abrigo');
  else if (d.max <= 18) partes.push('chaqueta');
  if (d.lluvia >= 50) partes.push('paraguas');
  return partes.length ? `Lleva ${partes.join(' y ')}.` : 'Ropa ligera con una capa extra.';
}
export function vistaClima() {
  const hoy = hoyTexto();
  const p = E.pronostico;
  const vistos = new Set();
  const dias = itinerario().filter((d) => d.ciudad && d.fecha >= hoy && !vistos.has(d.fecha) && vistos.add(d.fecha));
  const con = dias.filter((d) => p?.ciudades?.[d.ciudad]?.[d.fecha]);
  const horas = p ? Math.round((Date.now() - p.leido) / 3600000) : null;
  return h('div', {},
    cab('Pronóstico', 'Según tu itinerario, para saber qué ropa llevar. Los pronósticos llegan hasta unos 16 días.'),
    h('p', { class: 'tenue pequeno' }, horas == null ? 'Sin datos todavía.' : `Actualizado hace ${horas < 1 ? 'menos de 1 hora' : `${horas} h`}. Sin internet ves la última copia.`),
    h('button', { class: 'btn ancho', onclick: () => actualizarPronostico(true).then(repintar).catch(() => aviso('Necesitas internet para actualizar', 'mal')) }, 'Actualizar pronóstico'),
    con.length ? con.map((d) => {
      const x = p.ciudades[d.ciudad][d.fecha];
      return h('div', { class: 'tarjeta dia-clima' },
        h('span', { class: 'mini-ic' }, icono(iconoClima(x.codigo), 22)),
        h('span', { class: 'mini-tx' }, h('strong', {}, `${fmtDia(d.fecha)} · ${CIUDADES[d.ciudad]}`), h('small', { class: 'tenue' }, `${consejo(x)} Lluvia ${x.lluvia ?? 0}%.`)),
        h('strong', { class: 'temp' }, `${x.max}°`), h('small', { class: 'tenue' }, `${x.min}°`));
    }) : h('p', { class: 'vacio' }, 'Aún no hay pronóstico para tus fechas. Se actualiza solo cuando hay señal.'),
    dias.length > con.length && h('p', { class: 'tenue pequeno sep-arriba' }, `${dias.length - con.length} días del viaje aún están fuera del alcance del pronóstico.`));
}

// ---------- Maleta ----------
const REGLAS = [
  ['En el avión', 'Cada viajero: 1 maleta de 23 kg en bodega y 1 pieza de mano de 8 kg.'],
  ['En trenes y buses', 'Sin facturar. Mejor una mochila para las excursiones de un día.'],
];
const MALETA = {
  Documentos: ['Documento de identidad o pasaporte', 'Reservas de todas las noches', 'Póliza del seguro', 'Efectivo y tarjetas por separado'],
  'Equipaje de mano': ['Líquidos en envases de máximo 100 ml, en bolsa transparente', 'Baterías externas siempre en cabina, nunca en bodega', 'Medicinas con su envase original', 'Cargadores y cables', 'Una muda de ropa'],
  Ropa: ['Abrigo', 'Chaqueta impermeable o paraguas', 'Zapatos cómodos para caminar', 'Bufanda, gorro y guantes', 'Ropa de capas'],
  Tecnología: ['Adaptador de enchufe: España usa tipo C y F, Italia también tipo L', 'Línea o eSIM con datos en Europa', 'Esta app instalada en los dos teléfonos'],
};
export function vistaMaleta() {
  return h('div', {},
    cab('Maleta', 'Reglas del equipaje y lista para tachar.'),
    REGLAS.map(([t, d]) => h('article', { class: 'tarjeta req' }, h('h2', {}, t), h('p', { class: 'pequeno' }, d))),
    Object.entries(MALETA).map(([g, lista]) => h('section', { class: 'bloque-ciudad' }, h('h2', {}, g), lista.map((texto, i) => filaChequeo({ id: `m-${g.slice(0, 3).toLowerCase().replace(/[^a-z]/g, 'x')}-${i}`, texto }, false)))));
}
