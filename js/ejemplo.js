// Viaje de ejemplo. Fechas, horarios y precios son inventados.

const actividad = (id, dia, hora, duracion, titulo, lugar, categoria, costo) => ({
  id,
  dia,
  hora,
  duracion,
  titulo,
  lugar,
  categoria,
  costo,
  hecha: false,
});

export const viajeDeEjemplo = {
  nombre: 'Lisboa y Oporto',
  inicio: '2027-05-10',
  fin: '2027-05-13',
  presupuesto: 900,
  actividades: [
    actividad('e1', '2027-05-10', '10:30', 45, 'Metro al centro', 'Aeropuerto de Lisboa', 'transporte', 4),
    actividad('e2', '2027-05-10', '12:00', 30, 'Dejar las maletas', 'Baixa', 'alojamiento', 210),
    actividad('e3', '2027-05-10', '13:00', 75, 'Almuerzo en el mercado', 'Cais do Sodré', 'comida', 38),
    actividad('e4', '2027-05-10', '16:00', 120, 'Paseo por Alfama', 'Alfama', 'visita', 0),
    actividad('e5', '2027-05-11', '09:30', 90, 'Monasterio de los Jerónimos', 'Belém', 'visita', 36),
    actividad('e6', '2027-05-11', '10:45', 30, 'Pasteles de nata', 'Belém', 'comida', 9),
    actividad('e7', '2027-05-11', '15:00', 90, 'Museo del Azulejo', 'Xabregas', 'visita', 20),
    actividad('e8', '2027-05-12', '08:40', 190, 'Tren a Oporto', 'Santa Apolónia', 'transporte', 62),
    actividad('e9', '2027-05-12', '12:30', 30, 'Llegada al hotel', 'Ribeira', 'alojamiento', 185),
    actividad('e10', '2027-05-12', '17:30', 60, 'Puente Don Luis I', 'Ribeira', 'visita', 0),
    actividad('e11', '2027-05-13', '10:00', 60, 'Librería Lello', 'Centro', 'visita', 20),
    actividad('e12', '2027-05-13', '13:30', 90, 'Francesinha de despedida', 'Bolhão', 'comida', 32),
  ],
};
