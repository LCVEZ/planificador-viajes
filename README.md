# Planificador de viajes

Itinerario por días con control de presupuesto. Se instala en el teléfono y funciona sin conexión.

Pruébalo: https://planificador-viajes-lcvez.vercel.app

![Vista del itinerario](assets/captura.png)

## Qué hace

- Organiza las actividades por día y avisa cuando dos se cruzan.
- Suma los gastos por categoría y los compara con el presupuesto.
- Exporta el viaje a un archivo `.ics` para Google Calendar, Outlook o el calendario del teléfono.
- Guarda los cambios en el navegador, sin cuentas ni servidor.
- Tema claro y oscuro.

El viaje incluido es de ejemplo: las fechas, los horarios y los precios son inventados.

## Correr en local

HTML, CSS y módulos de JavaScript, sin framework ni compilación:

```sh
python -m http.server 5190
```

y abrir http://localhost:5190.

## Pruebas

```sh
npm install
npm run check
```

## Estructura

```
js/viaje.js        Reglas del itinerario: días, cruces y presupuesto
js/calendario.js   Exportación a iCalendar
js/almacen.js      Guardado en el navegador
js/main.js         Interfaz
sw.js              Uso sin conexión
tests/             Pruebas de las reglas y la exportación
```

Las reglas no tocan la interfaz, por eso se prueban directamente con Node.
