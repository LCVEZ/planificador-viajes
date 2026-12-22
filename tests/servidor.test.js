import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crearServidor } from '../publico/js/demo/servidor.js';

const viaje = JSON.parse(readFileSync(new URL('../datos/viaje.json', import.meta.url)));

function memoria() {
  const m = new Map();
  const con = (p) => [...m.keys()].filter((k) => k.startsWith(p));
  return {
    leer: async (k) => m.get(k), escribir: async (k, v) => { m.set(k, v); }, borrar: async (k) => { m.delete(k); },
    listar: async (p) => con(p).map((k) => m.get(k)), borrarPrefijo: async (p) => { con(p).forEach((k) => m.delete(k)); }, vaciar: async () => { m.clear(); },
  };
}
function montar(hoy = '2027-05-10', pedir) {
  const reloj = { hoy };
  const atender = crearServidor({ almacen: memoria(), viaje, lugares: [], creditos: [], hoy: () => reloj.hoy, ahora: () => Date.parse(`${reloj.hoy}T12:00:00Z`), pedir });
  const datos = async (ruta, op) => (await atender(ruta, op)).json();
  return { atender, datos, reloj };
}
const poner = (dato) => ({ method: 'PUT', body: JSON.stringify(dato) });

test('entrega el viaje sembrado con el día de hoy en curso', async () => {
  const { datos } = montar();
  const d = await datos('todo');
  assert.equal(d.catalogo.itinerario[viaje.hoy].fecha, '2027-05-10');
  assert.equal(d.colecciones.gastos.length, viaje.colecciones.gastos.length);
});

test('guarda, conserva y borra registros', async () => {
  const { datos } = montar();
  await datos('todo');
  await datos('col/notas/nueva', poner({ texto: 'hola' }));
  assert.ok((await datos('todo')).colecciones.notas.some((n) => n.id === 'nueva' && n.texto === 'hola'));
  await datos('col/notas/nueva', { method: 'DELETE' });
  assert.ok(!(await datos('todo')).colecciones.notas.some((n) => n.id === 'nueva'));
});

test('lo guardado sigue al día siguiente y el viaje vuelve a empezar cuando termina', async () => {
  const { datos, reloj } = montar();
  await datos('todo');
  await datos('col/notas/nueva', poner({ texto: 'hola' }));
  reloj.hoy = '2027-05-11';
  assert.ok((await datos('todo')).colecciones.notas.some((n) => n.id === 'nueva'));
  reloj.hoy = '2027-06-20';
  const d = await datos('todo');
  assert.ok(!d.colecciones.notas.some((n) => n.id === 'nueva'));
  assert.equal(d.catalogo.itinerario[viaje.hoy].fecha, '2027-06-20');
});

test('rechaza colecciones, identificadores y rutas que no existen', async () => {
  const { atender } = montar();
  for (const r of ['col/otra/x', 'col/notas/a%20b', 'nada']) assert.equal((await atender(r, poner({}))).status, 404, r);
});

test('une las partes de un archivo en orden', async () => {
  const { atender } = montar();
  await atender('archivo/a1/0', { method: 'PUT', body: new Blob(['uno ']) });
  await atender('archivo/a1/1', { method: 'PUT', body: new Blob(['dos']) });
  await atender('archivo/a1/fin', { method: 'POST', body: JSON.stringify({ partes: 2, tipo: 'text/plain' }) });
  assert.equal(await (await atender('archivo/a1')).text(), 'uno dos');
  await atender('archivo/a1', { method: 'DELETE' });
  assert.equal((await atender('archivo/a1')).status, 404);
});

test('la puerta aparece solo en el vuelo cercano', async () => {
  const { datos } = montar();
  const { vuelos } = await datos('vigia');
  assert.equal(vuelos.ej101.estado, 'aterrizado');
  assert.equal(vuelos.ej204.puerta, 'B24');
  assert.equal(vuelos.ej318, undefined);
});

test('el clima se redondea y una búsqueda corta no sale a la red', async () => {
  const pedidos = [];
  const { datos } = montar('2027-05-10', async (u) => { pedidos.push(u); return { current: { temperature_2m: 17.6, weather_code: 2 } }; });
  assert.deepEqual(await datos('geocodificar?q=ab'), []);
  assert.equal(pedidos.length, 0);
  assert.deepEqual(await datos('clima?lat=40.42&lng=-3.70'), { temp: 18, codigo: 2 });
});
