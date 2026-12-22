import assert from 'node:assert/strict';
import { test } from 'node:test';
import { viajeDeEjemplo } from '../js/ejemplo.js';
import {
  actividadesDelDia,
  agregar,
  alternarHecha,
  diasDelViaje,
  quitar,
  resumenPresupuesto,
  solapadas,
} from '../js/viaje.js';

const actividad = (id, hora, duracion) => ({ id, hora, duracion });

test('los días incluyen el primero y el último, también al cambiar de mes', () => {
  assert.deepEqual(diasDelViaje({ inicio: '2027-02-27', fin: '2027-03-01' }), [
    '2027-02-27',
    '2027-02-28',
    '2027-03-01',
  ]);
});

test('las actividades de un día salen ordenadas por hora', () => {
  const viaje = {
    actividades: [
      { dia: 'a', hora: '13:00' },
      { dia: 'b', hora: '08:00' },
      { dia: 'a', hora: '09:05' },
    ],
  };
  assert.deepEqual(
    actividadesDelDia(viaje, 'a').map((a) => a.hora),
    ['09:05', '13:00'],
  );
});

test('detecta un cruce aunque haya otra actividad corta en medio', () => {
  const lista = [
    actividad('larga', '09:00', 180),
    actividad('corta', '09:30', 15),
    actividad('tercera', '11:00', 30),
  ];
  assert.deepEqual([...solapadas(lista)], ['corta', 'tercera']);
});

test('dos actividades seguidas no se cruzan', () => {
  assert.equal(solapadas([actividad('a', '09:00', 60), actividad('b', '10:00', 60)]).size, 0);
});

test('el presupuesto suma por categoría y avisa cuando se supera', () => {
  const viaje = {
    presupuesto: 50,
    actividades: [
      { categoria: 'comida', costo: 20 },
      { categoria: 'visita', costo: 45.5 },
    ],
  };
  const resumen = resumenPresupuesto(viaje);
  assert.equal(resumen.gastado, 65.5);
  assert.equal(resumen.disponible, -15.5);
  assert.equal(resumen.porCategoria.comida, 20);
});

test('agregar, marcar y quitar no modifican el viaje original', () => {
  const copia = structuredClone(viajeDeEjemplo);
  const con = agregar(viajeDeEjemplo, { id: 'x', categoria: 'visita', costo: 1 });
  assert.equal(alternarHecha(con, 'x').actividades.at(-1).hecha, true);
  assert.deepEqual(quitar(con, 'x'), copia);
  assert.deepEqual(viajeDeEjemplo, copia);
});
