// Vuelos y alertas. Lo programado esta en el telefono; la verificacion llega del servidor cada 30 minutos.
import { CIUDADES, E, aviso, ciudadActual, h, hoja, icono, refrescarVigia, urlSegura } from './nucleo.js';

const MIN = 60000;
const fechaHora = (iso, tz, op) => new Date(iso).toLocaleString('es-ES', { timeZone: tz, ...op });
const hora = (iso, tz) => fechaHora(iso, tz, { hour: '2-digit', minute: '2-digit', hour12: false });
const dia = (iso, tz) => fechaHora(iso, tz, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
const vivo = (v) => E.vigia?.vuelos?.[v.id] || {};

function desfaseIso(iso) { return iso.slice(-6); }
// Si la verificacion trae otra hora se usa esa, en la misma zona horaria del aeropuerto.
function salidaVigente(v) {
  const x = vivo(v).salida_local;
  if (x && /^\d{2}:\d{2}$/.test(x)) {
    const fecha = v.salida.slice(0, 10);
    return new Date(`${fecha}T${x}:00${desfaseIso(v.salida)}`).getTime();
  }
  return new Date(v.salida).getTime();
}
function llegadaVigente(v) {
  const x = vivo(v).llegada_local;
  if (x && /^\d{2}:\d{2}$/.test(x)) return new Date(`${v.llegada.slice(0, 10)}T${x}:00${desfaseIso(v.llegada)}`).getTime();
  return new Date(v.llegada).getTime();
}
export const proximoVuelo = () => (E.catalogo.vuelos || []).find((v) => llegadaVigente(v) > Date.now()) || null;

export function fmtFalta(ms) {
  if (ms <= 0) return 'ya pasó';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const hh = Math.floor((s % 86400) / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (d > 0) return `${d} d ${hh} h ${mm} min`;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function hitos(v) {
  const sal = salidaVigente(v);
  return [
    { nombre: 'Llegar al aeropuerto', t: sal - v.presentarse_min * MIN, nota: 'Un margen prudente' },
    v.checkin_min && { nombre: 'Cierra el check-in', t: sal - v.checkin_min * MIN, nota: 'Según tu boleto' },
    { nombre: 'Empieza el abordaje', t: sal - v.abordaje_min * MIN, nota: 'Estimado: confírmalo en la tarjeta de embarque' },
    { nombre: 'Cierra la puerta', t: sal - v.puerta_min * MIN, nota: 'Estimado' },
    { nombre: 'Despega', t: sal, nota: vivo(v).salida_local ? 'Hora verificada' : 'Hora del boleto' },
  ].filter(Boolean);
}

// Relojes que se actualizan cada segundo sin repintar la pantalla.
const relojes = new Set();
let latido = null;
export function reloj(fn) {
  const el = h('strong', { class: 'reloj' }, fn());
  relojes.add({ el, fn });
  latido ??= setInterval(() => {
    for (const r of relojes) {
      if (!r.el.isConnected) { relojes.delete(r); continue; }
      r.el.textContent = r.fn();
    }
    if (!relojes.size) { clearInterval(latido); latido = null; }
  }, 1000);
  return el;
}

const ETIQUETA = { programado: 'Programado', demorado: 'Demorado', abordando: 'Abordando', en_vuelo: 'En vuelo', aterrizado: 'Aterrizó', cancelado: 'Cancelado', desconocido: 'Sin dato' };
function textoVerificado(x) {
  if (!x.verificado) return 'La puerta aparece el día antes del vuelo';
  const min = Math.round((Date.now() - x.verificado) / MIN);
  const hace = min < 1 ? 'hace un momento' : min < 60 ? `hace ${min} min` : `hace ${Math.round(min / 60)} h`;
  return x.ultimo_intento_ok ? `Verificado ${hace}` : `Revisado ${hace}: ninguna fuente publicó datos nuevos`;
}

// Puente entre un vuelo y el siguiente el mismo dia: cuanto margen queda de verdad.
function trasbordo(v) {
  const lista = E.catalogo.vuelos;
  const sig = lista[lista.indexOf(v) + 1];
  if (!sig) return null;
  const margen = salidaVigente(sig) - llegadaVigente(v);
  if (margen > 36 * 60 * MIN) return null;
  const tope = sig.checkin_min ? salidaVigente(sig) - sig.checkin_min * MIN : salidaVigente(sig) - sig.puerta_min * MIN;
  const util = tope - llegadaVigente(v);
  const mal = util < 90 * MIN;
  const hh = Math.floor(util / (60 * MIN));
  const mm = Math.round((util % (60 * MIN)) / MIN);
  return h('p', { class: `trasbordo${mal ? ' riesgo' : ''}` }, icono('ruta', 18),
    `Trasbordo a ${sig.numero}: ${util <= 0 ? 'no alcanza el tiempo' : `tienes ${hh} h ${mm} min desde que aterrizas hasta que cierra ${sig.checkin_min ? 'el check-in' : 'la puerta'}`}.`);
}

function tarjetaVuelo(v, destacado) {
  const x = vivo(v);
  const hs = hitos(v);
  const siguiente = () => hs.find((i) => i.t > Date.now());
  return h('article', { class: `tarjeta vuelo${destacado ? ' destacado' : ''}${x.estado === 'cancelado' ? ' cancelado' : ''}` },
    h('header', { class: 'vuelo-cab' },
      h('div', {}, h('small', { class: 'tenue' }, `${v.aerolinea} · ${dia(v.salida, v.desde.tz)}`), h('h2', {}, v.numero)),
      x.estado && x.estado !== 'desconocido' && h('span', { class: `etq${['demorado', 'cancelado'].includes(x.estado) ? ' aviso-etq' : ''}` }, ETIQUETA[x.estado])),
    h('div', { class: 'ruta-vuelo' },
      h('div', {}, h('strong', { class: 'iata' }, v.desde.iata), h('span', { class: 'hora-v' }, hora(salidaVigente(v), v.desde.tz)), h('small', { class: 'tenue' }, [v.desde.ciudad, x.terminal || v.desde.terminal].filter(Boolean).join(' · '))),
      icono('avion', 22),
      h('div', { class: 'der' }, h('strong', { class: 'iata' }, v.hasta.iata), h('span', { class: 'hora-v' }, hora(llegadaVigente(v), v.hasta.tz)), h('small', { class: 'tenue' }, [v.hasta.ciudad, v.hasta.terminal].filter(Boolean).join(' · ')))),
    destacado && h('div', { class: 'cuenta' },
      h('small', {}, reloj(() => siguiente()?.nombre || 'Vuelo en curso')),
      reloj(() => { const s = siguiente(); return s ? fmtFalta(s.t - Date.now()) : '--'; })),
    h('dl', { class: 'puerta-datos' },
      h('div', {}, h('dt', {}, 'Puerta'), h('dd', {}, x.puerta || 'Sin asignar')),
      h('div', {}, h('dt', {}, 'Terminal'), h('dd', {}, x.terminal || v.desde.terminal || 'Sin dato')),
      h('div', {}, h('dt', {}, 'Reserva'), h('dd', {}, v.codigo)),
      v.asientos && h('div', {}, h('dt', {}, 'Asientos'), h('dd', {}, v.asientos))),
    v.aviso && h('p', { class: 'tarjeta aviso-etq vuelo-aviso' }, v.aviso),
    x.nota && h('p', { class: 'pequeno' }, x.nota),
    (x.cambios || []).slice(0, 3).map((c) => h('p', { class: 'cambio' }, icono('alerta', 16), `${c.texto} (${new Date(c.cuando).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })})`)),
    h('small', { class: 'tenue' }, textoVerificado(x)),
    urlSegura(x.fuente_url) && h('a', { class: 'pequeno', href: x.fuente_url, target: '_blank', rel: 'noopener' }, `Fuente: ${x.fuente || 'ver'}`),
    trasbordo(v),
    h('button', { class: 'btn ancho', onclick: () => detalleVuelo(v) }, 'Abordaje, equipaje y reglas'));
}

function detalleVuelo(v) {
  hoja(`Vuelo ${v.numero}`, h('div', { class: 'ficha' },
    h('section', {}, h('h3', {}, 'Tiempos'), hitos(v).map((i) => h('div', { class: 'hito' },
      h('span', {}, h('strong', {}, i.nombre), h('small', { class: 'tenue' }, i.nota)),
      h('span', { class: 'der' }, h('strong', {}, hora(i.t, v.desde.tz)), h('small', { class: 'tenue' }, reloj(() => fmtFalta(i.t - Date.now()))))))),
    h('section', {}, h('h3', {}, 'Equipaje'), h('ul', { class: 'lista' }, v.equipaje.map((e) => h('li', {}, e)))),
    h('section', {}, h('h3', {}, 'Reglas'), h('ul', { class: 'lista' }, v.reglas.map((e) => h('li', {}, e)))),
    v.enlaces.length > 0 && h('section', {}, h('h3', {}, 'Ver en la fuente oficial'), h('div', { class: 'enlaces' }, v.enlaces.map((l) => h('a', { href: l.url, target: '_blank', rel: 'noopener' }, icono('enlace', 15), l.texto)))),
    h('p', { class: 'tenue pequeno' }, 'Datos del boleto y correo de la aerolínea. Ante cualquier diferencia manda la pantalla del aeropuerto.')));
}

export function vistaVuelos() {
  const lista = E.catalogo.vuelos || [];
  const prox = proximoVuelo();
  const pendientes = lista.filter((v) => llegadaVigente(v) > Date.now());
  const pasados = lista.filter((v) => llegadaVigente(v) <= Date.now());
  return h('div', {},
    h('header', { class: 'cab-vista' }, h('div', {}, h('h1', {}, 'Vuelos'), h('p', { class: 'tenue' }, 'Abordaje, puertas y trasbordos, con cuenta regresiva.'))),
    botonVerificar(),
    pendientes.map((v) => tarjetaVuelo(v, v === prox)),
    pasados.length > 0 && h('details', { class: 'tarjeta form' }, h('summary', {}, `Vuelos ya realizados (${pasados.length})`), pasados.map((v) => tarjetaVuelo(v, false))),
  );
}

function botonVerificar() {
  const b = h('button', {
    class: 'btn ancho sep',
    onclick: async () => {
      b.disabled = true;
      await refrescarVigia();
      aviso('Datos de vuelo simulados en esta demo');
      b.disabled = false;
    },
  }, 'Verificar ahora');
  return b;
}

// ---------- Alertas ----------
const NIVEL = { alta: 'Alta', media: 'Media', info: 'Informativa' };
const ORDEN = { alta: 0, media: 1, info: 2 };
export const alertasCerca = () => {
  const aqui = ciudadActual();
  const nombre = aqui ? CIUDADES[aqui] : null;
  return (E.vigia?.alertas || []).filter((a) => !nombre || a.ciudad === nombre).sort((x, y) => ORDEN[x.nivel] - ORDEN[y.nivel]);
};

export function bannerAlertas(ir) {
  const urgentes = alertasCerca().filter((a) => a.nivel !== 'info');
  if (!urgentes.length) return null;
  const a = urgentes[0];
  return h('button', { class: `banner-alerta ${a.nivel}`, onclick: () => ir('/alertas') }, icono('alerta', 20),
    h('span', {}, h('strong', {}, a.titulo), h('small', {}, `${a.ciudad}${urgentes.length > 1 ? ` y ${urgentes.length - 1} más` : ''}`)));
}

export function vistaAlertas() {
  const v = E.vigia || {};
  const todas = [...(v.alertas || [])].sort((x, y) => ORDEN[x.nivel] - ORDEN[y.nivel]);
  const min = v.alertas_verificado ? Math.round((Date.now() - v.alertas_verificado) / MIN) : null;
  const aqui = ciudadActual();
  return h('div', {},
    h('header', { class: 'cab-vista' }, h('div', {}, h('h1', {}, 'Alertas'), h('p', { class: 'tenue' }, `Disturbios, manifestaciones y huelgas${aqui ? ` cerca de ${CIUDADES[aqui]}` : ''}. Se revisan las noticias cada 30 minutos.`))),
    h('p', { class: 'tenue pequeno' }, min == null ? 'La vigilancia arranca 24 horas antes de cada destino.' : `Última revisión hace ${min < 60 ? `${min} min` : `${Math.round(min / 60)} h`}: ${(v.alertas_ciudades || []).join(', ')}.`),
    (v.alertas_fallos || []).length > 0 && h('p', { class: 'tarjeta aviso-etq' }, 'Una de las fuentes de noticias no respondió en la última revisión. Esto no significa que esté todo tranquilo.'),
    todas.length ? todas.map((a) => h('article', { class: `tarjeta alerta ${a.nivel}` },
      h('div', { class: 'ficha-etq' }, h('span', { class: 'etq' }, `Riesgo: ${NIVEL[a.nivel]}`), h('span', { class: 'etq' }, a.ciudad), !a.corroborada && h('span', { class: 'etq aviso-etq' }, 'Una sola fuente')),
      h('h2', {}, a.titulo),
      h('p', {}, a.resumen),
      (a.zona || a.fecha) && h('p', { class: 'tenue pequeno' }, [a.zona, a.fecha].filter(Boolean).join(' · ')),
      a.que_hacer && h('p', { class: 'trad-nota' }, a.que_hacer),
      h('div', { class: 'enlaces' }, (a.fuentes || []).map((f, i) => urlSegura(f.url) && h('a', { href: f.url, target: '_blank', rel: 'noopener' }, icono('enlace', 15), f.medio || `Fuente ${i + 1}`))))) : h('p', { class: 'vacio' }, min == null ? 'Aún sin revisiones.' : 'Nada reportado en las noticias de las últimas 24 horas. No garantiza ausencia de riesgo: mantente atento a tu alrededor.'),
    Object.entries(v.oficial || {}).length > 0 && h('section', { class: 'tarjeta form' }, h('h2', {}, 'Avisos oficiales'),
      Object.entries(v.oficial).map(([p, o]) => h('p', { class: 'pequeno' }, h('a', { href: o.url, target: '_blank', rel: 'noopener' }, { es: 'España', it: 'Italia' }[p] || p), `: ${o.cambio || 'sin cambios recientes'} (Gobierno del Reino Unido, ${new Date(o.actualizado).toLocaleDateString('es-ES')})`))),
    h('section', { class: 'tarjeta form sep-arriba' }, h('h2', {}, 'Emergencias'), h('div', { class: 'fila-botones' }, h('a', { class: 'btn peligro', href: 'tel:112' }, 'Llamar al 112')), h('p', { class: 'tenue pequeno' }, 'El 112 funciona en España e Italia, gratis, también desde tu móvil.')));
}
