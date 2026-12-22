# Planificador de viajes

App para llevar un viaje entero en el teléfono: itinerario, sitios con mapa, vuelos, gastos compartidos y documentos. Se instala y funciona sin conexión.

Pruébala: https://planificador-viajes-lcvez.vercel.app

![Inicio, mapa de sitios, vuelos y gastos](docs/captura.webp)

Nació para un viaje real por Europa. Esta es la versión pública, con un viaje inventado que siempre está en curso el día en que la abras.

## Qué hace

- **Hoy:** el plan del día, el próximo tramo con cuenta regresiva y dónde se duerme.
- **Sitios:** 107 lugares de cinco ciudades con foto, mapa, horario, precio y qué hay cerca y barato.
- **Vuelos:** puerta, terminal, hora de llegar al aeropuerto y aviso de cambios.
- **Gastos:** quién pagó, en qué moneda y con la foto de la factura. Se exportan a CSV.
- **Documentos:** PDF y fotos guardados en el teléfono para abrirlos sin señal.
- **Además:** pronóstico según el itinerario, traductor, frases, eventos, alojamiento, pendientes y emergencias.

## Cómo está hecha

JavaScript sin framework, CSS propio e IndexedDB. Leaflet y PDF.js se descargan solo al abrir un mapa o un documento.

- **Sin conexión primero.** Cada cambio se guarda en el teléfono y entra en una cola que se vacía al volver la señal. Lo que aún no sube nunca se pisa con la copia del servidor.
- **Sin repintar de más.** La pantalla solo se actualiza si cambió algo visible, y nunca mientras alguien escribe.
- **Horas con zona horaria.** Cada vuelo se muestra en la hora local de su aeropuerto, también en los cambios de horario.

La versión completa habla con un servidor que cifra los datos. Aquí lo reemplaza `publico/js/demo`, que contesta las mismas rutas dentro del navegador: tus gastos, notas y documentos se quedan en tu equipo. Los datos de vuelos, alertas y traducciones son simulados. El clima, los mapas, la búsqueda de lugares y los tipos de cambio son reales: esas consultas sí van a servicios abiertos, y el clima usa tu ubicación aproximada si la activas.

## Correr en local

Requiere Node 22 o superior.

```sh
npm install
npm run dev
```

y abrir http://localhost:5190. `npm run check` pasa el linter, las pruebas y la compilación.

## Estructura

```
publico/js/nucleo.js   Estado, IndexedDB, cola sin conexión y componentes base
publico/js/v-*.js      Una pantalla por archivo
publico/js/demo/       Servidor simulado y fechas del viaje de ejemplo
publico/sw.js          Uso sin conexión
datos/                 Viaje de ejemplo y catálogo de lugares
herramientas/          Compilación y servidor local
tests/                 Fechas, datos y servidor simulado
```

Los autores y licencias de las fotos están en [CREDITOS.md](CREDITOS.md).
