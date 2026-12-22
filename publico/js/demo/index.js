import viaje from '../../../datos/viaje.json';
import lugares from '../../../datos/lugares.json';
import creditos from '../../../datos/creditos.json';
import { crearAlmacen } from './almacen.js';
import { crearServidor } from './servidor.js';

const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const atender = crearServidor({ almacen: crearAlmacen(), viaje, lugares, creditos, hoy });
