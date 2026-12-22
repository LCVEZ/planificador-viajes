// Exporta el itinerario en formato iCalendar (RFC 5545).

const escapar = (texto) => texto.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

// Hora local sin zona: el calendario muestra la hora del lugar que se visita.
function marca(dia, hora, sumar = 0) {
  const fecha = new Date(`${dia}T${hora}:00Z`);
  fecha.setUTCMinutes(fecha.getUTCMinutes() + sumar);
  return fecha.toISOString().slice(0, 19).replace(/[-:]/g, '');
}

// El estándar limita cada línea a 75 bytes. Las siguientes empiezan con un espacio.
export function plegar(linea) {
  const bytes = new TextEncoder();
  const partes = [''];
  for (const letra of linea) {
    const actual = partes.at(-1);
    if (bytes.encode(actual + letra).length > (partes.length > 1 ? 74 : 75)) partes.push(letra);
    else partes[partes.length - 1] = actual + letra;
  }
  return partes.join('\r\n ');
}

export function aCalendario(viaje, ahora = new Date()) {
  const sello = `${ahora.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const eventos = viaje.actividades.flatMap((a) => [
    'BEGIN:VEVENT',
    `UID:${a.id}@planificador-viajes`,
    `DTSTAMP:${sello}`,
    `DTSTART:${marca(a.dia, a.hora)}`,
    `DTEND:${marca(a.dia, a.hora, a.duracion)}`,
    `SUMMARY:${escapar(a.titulo)}`,
    ...(a.lugar ? [`LOCATION:${escapar(a.lugar)}`] : []),
    'END:VEVENT',
  ]);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LCVEZ//Planificador de viajes//ES',
    ...eventos,
    'END:VCALENDAR',
    '',
  ]
    .map(plegar)
    .join('\r\n');
}
