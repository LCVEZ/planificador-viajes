import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aCalendario, plegar } from '../js/calendario.js';

const base = {
  id: '1',
  dia: '2027-05-10',
  hora: '23:30',
  duracion: 60,
  titulo: 'Cena, vino; y fado',
  lugar: '',
};

test('una actividad que pasa de medianoche termina al día siguiente', () => {
  const ics = aCalendario({ actividades: [base] });
  assert.match(ics, /DTSTART:20270510T233000\r\n/);
  assert.match(ics, /DTEND:20270511T003000\r\n/);
});

test('escapa los signos reservados y omite el lugar vacío', () => {
  const ics = aCalendario({ actividades: [base] });
  assert.ok(ics.includes('SUMMARY:Cena\\, vino\\; y fado'));
  assert.ok(!ics.includes('LOCATION'));
});

test('ninguna línea supera los 75 bytes y el texto se recupera completo', () => {
  const linea = `SUMMARY:${'ñandú '.repeat(40)}`;
  const plegada = plegar(linea);
  for (const parte of plegada.split('\r\n')) assert.ok(Buffer.byteLength(parte) <= 75);
  assert.equal(plegada.replaceAll('\r\n ', ''), linea);
});
