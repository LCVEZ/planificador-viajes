// Traductor: camara, nota de voz y texto, a español por defecto (catalan, italiano o lo que venga).
import { aviso, chips, guardar, h, hoyTexto, ciudadDeFecha, icono, textoAudio, campo } from './nucleo.js';

const DESTINOS = [['español', 'Español', 'es-ES'], ['catalán', 'Catalán', 'ca-ES'], ['italiano', 'Italiano', 'it-IT'], ['inglés', 'Inglés', 'en-US'], ['francés', 'Francés', 'fr-FR']];

let modo = 'foto';
let destino = 'español';
let flujo = null;
let grabadora = null;

export function detenerMedios() {
  flujo?.getTracks().forEach((t) => t.stop());
  flujo = null;
  if (grabadora?.state === 'recording') { grabadora.onstop = null; grabadora.stop(); }
  grabadora?.stream?.getTracks().forEach((t) => t.stop());
  grabadora = null;
}

export function vistaTraductor() {
  detenerMedios();
  const repintar = () => document.dispatchEvent(new CustomEvent('repintar'));
  const res = h('div', { class: 'resultado', 'aria-live': 'polite' });
  const panel = h('div', {});
  const raiz = h('div', {},
    h('header', { class: 'cab-vista' }, h('div', {}, h('h1', {}, 'Traductor'), h('p', { class: 'tenue' }, 'Apunta con la cámara o pásale una nota de voz: detecta el idioma solo.'))),
    chips([['foto', 'Cámara', 'camara'], ['voz', 'Voz', 'microfono'], ['texto', 'Texto', 'nota']], modo, (m) => { modo = m; repintar(); }, 'mitades'),
    campo('Traducir a', h('select', { onchange: (e) => { destino = e.target.value; } }, DESTINOS.map(([v, n]) => h('option', { value: v, selected: v === destino }, n)))),
    h('button', { class: 'btn primario ancho sep', onclick: () => verEjemplo(res) }, icono('traducir', 18), EJEMPLOS[modo].boton),
    panel,
    res,
    h('section', { class: 'tarjeta externos' },
      h('strong', {}, 'También con Google, sin salir del camino'),
      h('p', { class: 'tenue pequeno' }, 'Google no permite meter Lens dentro de otra app, pero abre directo desde aquí:'),
      h('div', { class: 'fila-botones' },
        h('a', { class: 'btn', href: 'https://lens.google.com/', target: '_blank', rel: 'noopener' }, icono('enlace', 16), 'Google Lens'),
        h('a', { class: 'btn', href: 'https://translate.google.com/?sl=auto&tl=es&op=images', target: '_blank', rel: 'noopener' }, icono('enlace', 16), 'Traductor por foto'))),
  );
  if (modo === 'foto') panelFoto(panel, res);
  else if (modo === 'voz') panelVoz(panel, res);
  else panelTexto(panel, res);
  return raiz;
}

function mostrar(res, r, lang) {
  const texto = r.bloques.map((b) => b.traduccion).join('\n');
  const original = r.bloques.map((b) => b.original).join('\n');
  res.replaceChildren(h('article', { class: 'tarjeta trad' },
    r.idioma && h('small', { class: 'sobre' }, `Detectado: ${r.idioma}`),
    r.bloques.map((b) => h('div', { class: 'bloque-trad' }, h('p', { class: 'trad-txt' }, b.traduccion), h('p', { class: 'tenue pequeno' }, b.original))),
    r.nota && h('p', { class: 'trad-nota' }, r.nota),
    texto && h('div', { class: 'fila-botones' },
      h('button', { class: 'btn', onclick: () => textoAudio(texto, lang) }, icono('altavoz', 18), 'Escuchar'),
      h('button', {
        class: 'btn',
        onclick: async () => {
          const fecha = hoyTexto();
          await guardar('notas', { titulo: `Traducción${r.idioma ? ` del ${r.idioma}` : ''}`, texto: `${texto}\n\nOriginal:\n${original}`, fecha, ciudad: ciudadDeFecha(fecha), origen: 'traductor' });
          aviso('Guardada en Anotaciones');
        },
      }, icono('nota', 18), 'Guardar en notas'))));
  res.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// La versión completa manda la foto, el audio o el texto a un servicio de traducción. La demo muestra un resultado guardado.
const EJEMPLOS = {
  foto: {
    boton: 'Traducir un menú de ejemplo', imagen: '/ejemplos/menu.jpg', alt: 'Pizarra con el menú de una trattoria',
    idioma: 'italiano', nota: 'El coperto es un cargo por persona, habitual en Italia. No es la propina.',
    bloques: [['Tonnarelli cacio e pepe  11', 'Tonnarelli con queso pecorino y pimienta, 11 €'], ['Saltimbocca alla romana  14', 'Ternera con jamón y salvia, 14 €'], ['Puntarelle con alici  7', 'Brotes de achicoria con anchoas, 7 €'], ['Coperto  2', 'Cubierto, 2 € por persona']],
  },
  voz: {
    boton: 'Traducir una nota de voz de ejemplo', idioma: 'catalán', nota: 'Es un aviso del alojamiento: recogen las llaves en la recepción.',
    bloques: [['Bon dia! Podeu deixar les maletes a la recepció fins a les vuit del vespre.', '¡Buenos días! Pueden dejar las maletas en la recepción hasta las ocho de la noche.'], ['Si arribeu més tard, truqueu al timbre.', 'Si llegan más tarde, toquen el timbre.']],
  },
  texto: {
    boton: 'Traducir un aviso de ejemplo', idioma: 'italiano',
    bloques: [['Il binario è cambiato: il treno per Roma parte dal binario 7.', 'Cambió el andén: el tren a Roma sale del andén 7.']],
  },
};
function verEjemplo(res) {
  const x = EJEMPLOS[modo];
  mostrar(res, { idioma: x.idioma, nota: x.nota, bloques: x.bloques.map(([original, traduccion]) => ({ original, traduccion })) }, 'es-ES');
  if (x.imagen) res.prepend(h('img', { class: 'trad-ejemplo', src: x.imagen, alt: x.alt, width: 720, height: 480 }));
}
const sinServicio = (res) => res.replaceChildren(h('p', { class: 'tarjeta aviso-etq' }, 'Esta demo no envía fotos, audios ni textos a ningún servicio. Prueba el ejemplo o abre Google Traductor abajo.'));

function panelFoto(panel, res) {
  const video = h('video', { playsInline: true, muted: true, autoplay: true, class: 'camara-video', hidden: true });
  const entrada = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: () => { if (entrada.files[0]) sinServicio(res); } });
  const galeria = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { if (galeria.files[0]) sinServicio(res); } });
  const capturar = h('button', {
    class: 'btn primario disparo', hidden: true,
    onclick: () => {
      detenerMedios();
      video.hidden = true;
      capturar.hidden = true;
      abrir.hidden = false;
      sinServicio(res);
    },
  }, icono('camara', 20), 'Capturar y traducir');
  const abrir = h('button', {
    class: 'btn ancho sep',
    onclick: async () => {
      if (!navigator.mediaDevices?.getUserMedia) { entrada.click(); return; }
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false });
        video.srcObject = flujo;
        video.hidden = false;
        capturar.hidden = false;
        abrir.hidden = true;
      } catch {
        entrada.click(); // Sin permiso de camara en vivo, la camara del sistema sigue funcionando.
      }
    },
  }, icono('camara', 20), 'Prender la cámara');
  panel.append(video, capturar, abrir, h('button', { class: 'btn ancho sep', onclick: () => galeria.click() }, icono('subir', 18), 'Elegir una foto'), entrada, galeria);
}

function panelVoz(panel, res) {
  const tiempo = h('span', { class: 'cronometro', hidden: true }, '0:00');
  let reloj = null;
  const grabar = h('button', {
    class: 'btn ancho sep',
    onclick: async () => {
      if (grabadora?.state === 'recording') { grabadora.stop(); return; }
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { aviso('Este teléfono no permite grabar aquí. Sube el audio.', 'mal'); return; }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        grabadora = new MediaRecorder(s);
        grabadora.onstop = () => {
          s.getTracks().forEach((t) => t.stop());
          clearInterval(reloj);
          tiempo.hidden = true;
          grabar.replaceChildren(icono('microfono', 20), 'Grabar lo que escucho');
          sinServicio(res);
        };
        grabadora.start();
        const inicio = Date.now();
        tiempo.hidden = false;
        reloj = setInterval(() => { const seg = Math.floor((Date.now() - inicio) / 1000); tiempo.textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`; if (seg >= 300) grabadora?.stop(); }, 500);
        grabar.replaceChildren(icono('cerrar', 20), 'Detener y traducir');
      } catch { aviso('Da permiso al micrófono para grabar', 'mal'); }
    },
  }, icono('microfono', 20), 'Grabar lo que escucho');

  const archivo = h('input', { type: 'file', accept: 'audio/*,video/mp4,.opus,.ogg,.m4a,.mp3', hidden: true, onchange: () => { if (archivo.files[0]) sinServicio(res); } });
  panel.append(grabar, tiempo, h('button', { class: 'btn ancho sep', onclick: () => archivo.click() }, icono('subir', 18), 'Subir nota de voz (WhatsApp u otra)'), archivo);

}

function panelTexto(panel, res) {
  const t = h('textarea', { rows: 4, maxLength: 5000, placeholder: 'Pega o escribe el texto...', 'aria-label': 'Texto a traducir' });
  panel.append(t, h('button', { class: 'btn ancho sep', onclick: () => { if (t.value.trim()) sinServicio(res); } }, icono('traducir', 18), 'Traducir'));
}
