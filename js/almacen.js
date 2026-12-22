const CLAVE = 'planificador-viajes';

export function leer(porDefecto) {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) ?? porDefecto;
  } catch {
    return porDefecto;
  }
}

export function guardar(viaje) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(viaje));
    return true;
  } catch {
    return false;
  }
}
