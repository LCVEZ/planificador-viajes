// Reglas del itinerario. Sin acceso al DOM, para poder probarlas solas.

export const CATEGORIAS = {
  transporte: 'Transporte',
  comida: 'Comida',
  visita: 'Visitas',
  alojamiento: 'Alojamiento',
};

const UN_DIA = 24 * 60 * 60 * 1000;

export function diasDelViaje({ inicio, fin }) {
  const dias = [];
  for (let t = Date.parse(inicio); t <= Date.parse(fin); t += UN_DIA) {
    dias.push(new Date(t).toISOString().slice(0, 10));
  }
  return dias;
}

export function minutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function actividadesDelDia(viaje, dia) {
  return viaje.actividades.filter((a) => a.dia === dia).sort((a, b) => minutos(a.hora) - minutos(b.hora));
}

/** Ids de las actividades que empiezan antes de que termine una anterior. */
export function solapadas(actividades) {
  const ids = new Set();
  let fin = -1;
  for (const a of actividades) {
    const inicio = minutos(a.hora);
    if (inicio < fin) ids.add(a.id);
    fin = Math.max(fin, inicio + a.duracion);
  }
  return ids;
}

export function resumenPresupuesto(viaje) {
  const porCategoria = Object.fromEntries(Object.keys(CATEGORIAS).map((c) => [c, 0]));
  for (const a of viaje.actividades) porCategoria[a.categoria] += a.costo;
  const gastado = Object.values(porCategoria).reduce((suma, n) => suma + n, 0);
  return { gastado, disponible: viaje.presupuesto - gastado, porCategoria };
}

export function agregar(viaje, actividad) {
  return { ...viaje, actividades: [...viaje.actividades, { hecha: false, ...actividad }] };
}

export function quitar(viaje, id) {
  return { ...viaje, actividades: viaje.actividades.filter((a) => a.id !== id) };
}

export function alternarHecha(viaje, id) {
  return {
    ...viaje,
    actividades: viaje.actividades.map((a) => (a.id === id ? { ...a, hecha: !a.hecha } : a)),
  };
}
