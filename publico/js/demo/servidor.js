// Servidor simulado: responde las mismas rutas que la API real, pero dentro del navegador.
// Los datos viven en su propia base de IndexedDB, así la sincronización y la cola sin conexión trabajan igual.
import { catalogoDesde, coleccionesDesde, finDe, inicioPara } from './fechas.js';

const ID = /^[a-zA-Z0-9_-]{1,80}$/;
const MIN = 60000;
const EJEMPLOS = {
  embarque: 'application/pdf', hotel: 'application/pdf', tren: 'application/pdf', museo: 'application/pdf', seguro: 'application/pdf', factura: 'image/jpeg',
};
const rutaEjemplo = (id) => `/ejemplos/${id}.${EJEMPLOS[id] === 'application/pdf' ? 'pdf' : 'jpg'}`;

const json = (datos, estado = 200) => new Response(JSON.stringify(datos), { status: estado, headers: { 'content-type': 'application/json' } });
const error = (mensaje, estado = 400) => json({ error: mensaje }, estado);

async function externo(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export function crearServidor({ almacen, viaje, lugares, creditos, hoy, pedir = externo, ahora = Date.now }) {
  // Si el viaje guardado ya terminó, la demo empieza de nuevo para que siempre haya un viaje en curso.
  async function sembrar() {
    const inicio = await almacen.leer('inicio');
    if (inicio && inicio <= hoy() && hoy() < finDe(inicio, viaje)) return inicio;
    await almacen.vaciar();
    const nuevo = inicioPara(hoy(), viaje);
    for (const [col, filas] of Object.entries(coleccionesDesde(nuevo, viaje))) {
      for (const r of filas) {
        const dato = col === 'documentos' ? { ...r, tipo_archivo: EJEMPLOS[r.archivo], mini: `/ejemplos/mini-${r.archivo}.jpg` } : r;
        await almacen.escribir(`col/${col}/${r.id}`, dato);
      }
    }
    await almacen.escribir('inicio', nuevo);
    return nuevo;
  }

  function vigia(catalogo) {
    const t = ahora();
    const vuelos = {};
    for (const v of catalogo.vuelos) {
      const falta = Date.parse(v.salida) - t;
      if (Date.parse(v.llegada) < t) vuelos[v.id] = { estado: 'aterrizado' };
      else if (falta < 36 * 60 * MIN) {
        vuelos[v.id] = {
          estado: 'programado', puerta: 'B24', terminal: v.desde.terminal, verificado: t - 7 * MIN, ultimo_intento_ok: true,
          cambios: [{ texto: 'Cambió la puerta: de B18 a B24', cuando: t - 42 * MIN }],
        };
      }
    }
    return {
      vuelos,
      alertas: [{
        id: 'al-1', nivel: 'media', ciudad: 'Madrid', corroborada: true, titulo: 'Ejemplo: metro con menos trenes esta tarde',
        resumen: 'Alerta inventada. La versión completa revisa las noticias cada 30 minutos y avisa solo de lo que afecta a la ciudad del día.',
        zona: 'Líneas 1 y 8', que_hacer: 'Sal con 20 minutos de margen o ve a pie: el centro se recorre caminando.', fuentes: [],
      }],
      alertas_verificado: t - 12 * MIN, alertas_ciudades: ['Madrid', 'Roma'], alertas_fallos: [], oficial: {},
    };
  }

  async function todo() {
    const inicio = await sembrar();
    const catalogo = { ...catalogoDesde(inicio, viaje), lugares, creditos };
    const colecciones = {};
    for (const col of Object.keys(viaje.colecciones)) colecciones[col] = await almacen.listar(`col/${col}/`);
    return json({ catalogo, colecciones, vigia: vigia(catalogo) });
  }

  async function geocodificar(q) {
    if (q.length < 3) return json([]);
    const d = await pedir(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=es&q=${encodeURIComponent(q)}`);
    return json(d.map((x) => ({ nombre: x.display_name, lat: Number(x.lat), lng: Number(x.lon) })));
  }

  async function clima(p) {
    const d = await pedir(`https://api.open-meteo.com/v1/forecast?latitude=${p.get('lat')}&longitude=${p.get('lng')}&current=temperature_2m,weather_code`);
    return json({ temp: Math.round(d.current.temperature_2m), codigo: d.current.weather_code });
  }

  async function pronostico(p) {
    const { daily: d } = await pedir(`https://api.open-meteo.com/v1/forecast?latitude=${p.get('lat')}&longitude=${p.get('lng')}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=16`);
    return json(Object.fromEntries(d.time.map((f, i) => [f, {
      max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]), lluvia: d.precipitation_probability_max[i], codigo: d.weather_code[i],
    }])));
  }

  async function tasas() {
    const d = await pedir('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,GBP');
    return json({ fecha: d.date, por_euro: { EUR: 1, ...d.rates } });
  }

  async function coleccion(metodo, col, id, cuerpo) {
    if (!viaje.colecciones[col] || !ID.test(id || '')) return error('No encontrado', 404);
    if (metodo === 'DELETE') { await almacen.borrar(`col/${col}/${id}`); return json({ ok: true }); }
    if (metodo !== 'PUT') return error('No encontrado', 404);
    const registro = { ...JSON.parse(cuerpo), id, actualizado: ahora() };
    await almacen.escribir(`col/${col}/${id}`, registro);
    return json(registro);
  }

  async function archivo(metodo, id, parte, cuerpo) {
    if (!ID.test(id || '')) return error('No encontrado', 404);
    if (metodo === 'GET') {
      if (EJEMPLOS[id]) return fetch(rutaEjemplo(id));
      const m = await almacen.leer(`archivo/${id}/fin`);
      if (!m) return error('No existe', 404);
      const partes = [];
      for (let n = 0; n < m.partes; n += 1) partes.push(await almacen.leer(`archivo/${id}/${n}`));
      return new Response(new Blob(partes, { type: m.tipo }));
    }
    if (metodo === 'DELETE') { await almacen.borrarPrefijo(`archivo/${id}/`); return json({ ok: true }); }
    if (metodo === 'PUT' && /^\d{1,2}$/.test(parte || '')) { await almacen.escribir(`archivo/${id}/${parte}`, cuerpo); return json({ ok: true }); }
    if (metodo === 'POST' && parte === 'fin') { await almacen.escribir(`archivo/${id}/fin`, JSON.parse(cuerpo)); return json({ ok: true }); }
    return error('No encontrado', 404);
  }

  return async function atender(direccion, { method = 'GET', body } = {}) {
    const url = new URL(direccion, 'https://demo.invalid/');
    const [recurso, a, b] = url.pathname.split('/').filter(Boolean);
    switch (recurso) {
      case 'todo': return todo();
      case 'vigia': return json(vigia(catalogoDesde(await sembrar(), viaje)));
      case 'tasas': return tasas();
      case 'clima': return clima(url.searchParams);
      case 'pronostico': return pronostico(url.searchParams);
      case 'geocodificar': return geocodificar((url.searchParams.get('q') || '').trim().slice(0, 150));
      case 'enlaces': {
        const { ids } = JSON.parse(body);
        return json({ vence: ahora() + 7 * 86400000, enlaces: Object.fromEntries(ids.filter((i) => EJEMPLOS[i]).map((i) => [i, new URL(rutaEjemplo(i), globalThis.location?.origin || url).href])) });
      }
      case 'col': return coleccion(method, a, b, body);
      case 'archivo': return archivo(method, a, b, body);
      case 'reiniciar': await almacen.vaciar(); return json({ ok: true });
      default: return error('No encontrado', 404);
    }
  };
}
