import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { catalogoDesde, coleccionesDesde, finDe, horaLocal, inicioPara, sumarDias } from '../publico/js/demo/fechas.js';

const viaje = JSON.parse(readFileSync(new URL('../datos/viaje.json', import.meta.url)));
const lugares = JSON.parse(readFileSync(new URL('../datos/lugares.json', import.meta.url)));

test('suma días cruzando mes, año y febrero bisiesto', () => {
  assert.equal(sumarDias('2027-12-30', 3), '2028-01-02');
  assert.equal(sumarDias('2028-02-28', 1), '2028-02-29');
  assert.equal(sumarDias('2027-03-01', -1), '2027-02-28');
});

test('la hora local lleva el desfase de su zona y su época', () => {
  assert.equal(horaLocal('2027-01-10', '10:20', 'Europe/Madrid'), '2027-01-10T10:20:00+01:00');
  assert.equal(horaLocal('2027-07-10', '10:20', 'Europe/Madrid'), '2027-07-10T10:20:00+02:00');
  assert.equal(horaLocal('2027-01-10', '09:15', 'Europe/Lisbon'), '2027-01-10T09:15:00+00:00');
});

test('los cambios de hora de marzo y octubre no mueven el horario', () => {
  assert.equal(horaLocal('2027-03-28', '09:00'), '2027-03-28T09:00:00+02:00');
  assert.equal(horaLocal('2027-10-31', '09:00'), '2027-10-31T09:00:00+01:00');
});

test('hoy siempre cae dentro del viaje y los vuelos aterrizan después de salir', () => {
  for (const hoy of ['2027-01-01', '2027-03-27', '2027-10-30', '2028-02-29']) {
    const inicio = inicioPara(hoy, viaje);
    const c = catalogoDesde(inicio, viaje);
    assert.equal(c.itinerario[viaje.hoy].fecha, hoy);
    assert.ok(hoy < finDe(inicio, viaje));
    for (const v of c.vuelos) assert.ok(Date.parse(v.llegada) > Date.parse(v.salida), v.id);
  }
});

test('cada noche del viaje tiene un alojamiento y solo uno', () => {
  const ultimo = viaje.itinerario.at(-1).dia;
  for (let n = 0; n < ultimo; n += 1) assert.equal(viaje.estancias.filter((e) => e.desde <= n && n < e.hasta).length, 1, `noche ${n}`);
});

test('los datos de ejemplo se refieren a cosas que existen', () => {
  const ciudades = new Set(lugares.map((l) => l.ciudad));
  const { colecciones: col } = viaje;
  const ids = new Set([...lugares.map((l) => l.id), ...viaje.pendientes.map((p) => p.id)]);
  assert.equal(new Set(lugares.map((l) => l.id)).size, lugares.length);
  for (const d of viaje.itinerario) assert.ok(d.ciudad === null || ciudades.has(d.ciudad));
  for (const r of col.lista) assert.ok(ids.has(r.id), r.id);
  for (const g of col.gastos.filter((x) => x.documento_id)) assert.ok(col.documentos.some((d) => d.id === g.documento_id && d.gasto_id === g.id));
  for (const t of viaje.tramos.filter((x) => x.doc)) assert.ok(col.documentos.some((d) => d.titulo.includes(t.doc)), t.doc);
  for (const l of lugares) assert.ok(Math.abs(l.lat) <= 90 && Math.abs(l.lng) <= 180, l.id);
});

test('los gastos de ejemplo llevan fecha y equivalente en euros', () => {
  const { gastos } = coleccionesDesde('2027-05-01', viaje);
  assert.equal(gastos[0].fecha, '2027-05-01');
  assert.ok(gastos.every((g) => g.eur === g.monto && g.moneda === 'EUR'));
});
