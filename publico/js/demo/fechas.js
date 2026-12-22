// El viaje de ejemplo guarda días relativos ("día 4, 10:20") y aquí se convierten en fechas reales.
const dos = (n) => String(n).padStart(2, '0');

export function sumarDias(fecha, dias) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`;
}

// Diferencia con UTC que tiene una zona en ese instante, incluido el horario de verano.
function desfase(instante, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(instante).map((x) => [x.type, Number(x.value)]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - instante.getTime()) / 60000);
}

export function horaLocal(fecha, hora, tz = 'Europe/Madrid') {
  const supuesto = new Date(`${fecha}T${hora}:00Z`);
  const min = desfase(new Date(supuesto.getTime() - desfase(supuesto, tz) * 60000), tz);
  const abs = Math.abs(min);
  return `${fecha}T${hora}:00${min < 0 ? '-' : '+'}${dos(Math.floor(abs / 60))}:${dos(abs % 60)}`;
}

export const inicioPara = (hoy, viaje) => sumarDias(hoy, -viaje.hoy);
export const finDe = (inicio, viaje) => sumarDias(inicio, viaje.itinerario[viaje.itinerario.length - 1].dia);

export function catalogoDesde(inicio, viaje) {
  const f = (n) => sumarDias(inicio, n);
  const zona = (dia) => (viaje.itinerario[dia]?.ciudad === 'roma' ? 'Europe/Rome' : 'Europe/Madrid');
  return {
    itinerario: viaje.itinerario.map(({ dia, ...d }) => ({ fecha: f(dia), ...d })),
    vuelos: viaje.vuelos.map((v) => ({
      ...v,
      salida: horaLocal(f(v.salida.dia), v.salida.hora, v.desde.tz),
      llegada: horaLocal(f(v.llegada.dia), v.llegada.hora, v.hasta.tz),
    })),
    tramos: viaje.tramos.map(({ dia, hora, ...t }) => ({ ...t, cuando: horaLocal(f(dia), hora, zona(dia)) })),
    estancias: viaje.estancias.map((e) => ({ ...e, desde: f(e.desde), hasta: f(e.hasta) })),
    pendientes: viaje.pendientes.map(({ dia, ...p }) => ({ ...p, fecha: f(dia) })),
    eventos: viaje.eventos.map(({ dia, fin, ...e }) => ({ ...e, fecha_inicio: f(dia), fecha_fin: f(fin ?? dia), certeza: 'confirmado' })),
  };
}

export function coleccionesDesde(inicio, viaje) {
  const salida = {};
  for (const [nombre, filas] of Object.entries(viaje.colecciones)) {
    salida[nombre] = filas.map(({ dia, ...r }, i) => ({
      ...r,
      ...(dia === undefined ? {} : { fecha: sumarDias(inicio, dia) }),
      ...(nombre === 'gastos' ? { moneda: 'EUR', tasa: 1, eur: r.monto } : {}),
      actualizado: i + 1,
    }));
  }
  return salida;
}
