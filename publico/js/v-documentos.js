// Biblioteca de documentos: todo digitalizado, por grupo y disponible sin internet.
import {
  E, ajustes, enlaceDe, compartirDocumento, guardarEnTelefono, limpiarNumero, puedeCompartirArchivos, aparecer, archivosLocales, aviso, borrar, borrarArchivo, campo, cargarPdf, chips, comprimirImagen, confirmar, descargarTodos,
  fmtDia, guardar, guardarArchivo, h, hoja, hoyTexto, icono, miniatura, nombreDe, nuevoId, obtenerArchivo, poner, vaciarSalida,
} from './nucleo.js';

export const GRUPOS = [
  ['vuelos', 'Pasajes aéreos', 'avion'], ['trenes', 'Trenes y buses', 'transporte'], ['hoteles', 'Hoteles y reservas', 'cama'], ['identidad', 'Identidad y pasaportes', 'identidad'],
  ['seguros', 'Seguros y visas', 'salud'], ['entradas', 'Entradas y boletos', 'ticket'], ['compras', 'Compras', 'bolsa'], ['facturas', 'Facturas', 'gasto'], ['otros', 'Otros', 'otros'],
];
const nombreGrupo = (g) => GRUPOS.find((x) => x[0] === g)?.[1] || g;
const iconoGrupo = (g) => GRUPOS.find((x) => x[0] === g)?.[2] || 'documento';

let grupoActivo = null;
let busqueda = '';
let ultimoEstado = null;

export function vistaDocumentos() {
  const docs = E.col.documentos;
  const raiz = h('div', {});
  // Se parte del ultimo estado conocido para que la tarjeta no parpadee en cada repintado.
  const estado = h('div', { class: 'tarjeta estado-docs' }, ultimoEstado
    ? [h('span', { class: ultimoEstado.faltan ? 'punto' : 'punto ok' }), h('span', {}, ultimoEstado.faltan ? `${ultimoEstado.faltan} de ${ultimoEstado.total} sin descargar en este teléfono` : `Los ${ultimoEstado.total} documentos funcionan sin internet`)]
    : h('small', { class: 'tenue' }, 'Revisando este teléfono...'));
  raiz.append(
    h('header', { class: 'cab-vista' },
      h('div', {}, h('h1', {}, 'Documentos'), h('p', { class: 'tenue' }, 'Boletos, reservas, entradas y facturas, a la mano aunque no haya señal.')),
      h('button', { class: 'btn primario', onclick: () => formularioDocumento() }, icono('mas2', 18), 'Agregar')),
    estado,
  );

  archivosLocales().then((locales) => {
    const conArchivo = docs.filter((d) => d.archivo);
    const faltan = conArchivo.filter((d) => !locales.has(d.archivo)).length;
    if (!conArchivo.length) { estado.remove(); return; }
    ultimoEstado = { faltan, total: conArchivo.length };
    poner(estado, [
      (estado.replaceChildren(), null),
      h('span', { class: faltan ? 'punto' : 'punto ok' }),
      h('span', {}, faltan ? `${faltan} de ${conArchivo.length} sin descargar en este teléfono` : `Los ${conArchivo.length} documentos funcionan sin internet`),
      faltan > 0 && h('button', {
        class: 'btn',
        onclick: async (e) => {
          const b = e.currentTarget;
          b.disabled = true;
          try {
            await descargarTodos((n, t) => { b.textContent = `${n} de ${t}`; });
            navigator.storage?.persist?.();
            aviso('Listo: ya funcionan sin internet');
          } catch { aviso('Necesitas internet para descargarlos', 'mal'); }
          document.dispatchEvent(new CustomEvent('repintar'));
        },
      }, icono('descargar', 16), 'Descargar')]);
  }).catch(() => estado.remove());

  const repintar = () => document.dispatchEvent(new CustomEvent('repintar'));
  const contar = (g) => docs.filter((d) => d.grupo === g).length;
  raiz.append(h('div', { class: 'rejilla grupos' }, GRUPOS.map(([g, n, ic]) => h('button', {
    class: `tarjeta grupo aparece${grupoActivo === g ? ' activo' : ''}`,
    onclick: () => { grupoActivo = grupoActivo === g ? null : g; repintar(); },
  }, h('span', { class: 'sitio-ic' }, icono(ic, 22)), h('strong', {}, n), h('small', { class: 'tenue' }, `${contar(g)} ${contar(g) === 1 ? 'archivo' : 'archivos'}`)))));

  const caja = h('input', { type: 'search', placeholder: 'Buscar documento', value: busqueda, 'aria-label': 'Buscar documento', oninput: (e) => { busqueda = e.target.value; pintarLista(); } });
  const contenedor = h('div', { class: 'rejilla docs' });
  raiz.append(h('div', { class: 'buscador' }, icono('buscar', 18), caja), contenedor);
  function pintarLista() {
    const q = busqueda.trim().toLowerCase();
    const lista = docs.filter((d) => (!grupoActivo || d.grupo === grupoActivo) && (!q || `${d.titulo} ${d.nota || ''}`.toLowerCase().includes(q)))
      .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || b.actualizado - a.actualizado);
    contenedor.replaceChildren(...(lista.length ? lista.map(tarjetaDoc) : [h('p', { class: 'vacio' }, docs.length ? 'Nada por aquí con ese filtro.' : 'Sube tu primer documento: pasaporte, boleto o reserva. Puedes usar la cámara.')]));
  }
  pintarLista();
  aparecer(raiz);
  return raiz;
}

function leerNumero() { try { return localStorage.getItem('wa-numero') || ''; } catch { return ''; } }
function guardarNumero(v) { try { localStorage.setItem('wa-numero', v); } catch { /* opcional */ } }

// Debajo de cada documento: descargar, compartir el archivo y mandarlo a un numero de WhatsApp.
export function accionesDocumento(d) {
  // El archivo se deja listo antes del toque: Safari solo abre Compartir si ocurre enseguida.
  let blob = null;
  const cargar = () => (blob ? Promise.resolve(blob) : obtenerArchivo(d.archivo).then((b) => { blob = b; return b; }));
  cargar().catch(() => {});
  const sinArchivo = () => aviso('Este archivo aún no está en el teléfono. Conéctate un momento.', 'mal');
  const numero = h('input', { type: 'tel', inputMode: 'tel', autocomplete: 'tel', placeholder: '+34 600 000 000', 'aria-label': `Número de WhatsApp para enviar ${d.titulo}`, value: leerNumero() });
  const enviar = h('a', { class: 'btn wa', target: '_blank', rel: 'noopener' }, icono('whatsapp', 18), 'Enviar');
  const actualizar = () => {
    const n = limpiarNumero(numero.value);
    const u = enlaceDe(d);
    if (n && u) enviar.href = `https://wa.me/${n}?text=${encodeURIComponent(`${d.titulo}\n${u}`)}`;
    else enviar.removeAttribute('href');
    enviar.classList.toggle('apagado', !(n && u));
  };
  numero.addEventListener('input', () => { guardarNumero(numero.value); actualizar(); });
  enviar.addEventListener('click', (e) => {
    if (enviar.hasAttribute('href')) return;
    e.preventDefault();
    aviso(limpiarNumero(numero.value) ? 'Enviar por enlace solo funciona con los documentos de ejemplo. Usa Compartir.' : 'Escribe el número con su código de país', 'mal');
  });
  actualizar();
  return h('div', { class: 'doc-acciones' },
    h('div', { class: 'dos' },
      h('button', { class: 'btn', type: 'button', onclick: () => { if (blob) guardarEnTelefono(d, blob); else cargar().then((b) => guardarEnTelefono(d, b)).catch(sinArchivo); } }, icono('descargar', 18), 'Descargar'),
      puedeCompartirArchivos() && h('button', { class: 'btn', type: 'button', onclick: () => { if (blob) compartirDocumento(d, blob); else cargar().then((b) => compartirDocumento(d, b)).catch(sinArchivo); } }, icono('subir', 18), 'Compartir')),
    h('div', { class: 'fila-buscar' }, numero, enviar));
}

function tarjetaDoc(d) {
  return h('article', { class: 'tarjeta doc' },
    h('button', { class: 'doc-abrir', onclick: () => verDocumento(d) },
      d.mini ? h('img', { class: 'doc-mini', src: d.mini, alt: '', loading: 'lazy' }) : h('span', { class: 'doc-mini sin' }, icono(iconoGrupo(d.grupo), 26)),
      h('span', { class: 'doc-tx' },
        h('strong', { class: 'dos-lineas' }, d.titulo),
        h('small', { class: 'tenue' }, [nombreGrupo(d.grupo), d.fecha ? fmtDia(d.fecha) : null].filter(Boolean).join(' · ')))),
    d.archivo && accionesDocumento(d));
}

export function verDocumento(d) {
  const zona = h('div', { class: 'visor' }, h('p', { class: 'tenue' }, 'Abriendo...'));
  const cuerpo = h('div', {},
    zona,
    d.archivo && accionesDocumento(d),
    h('dl', { class: 'datos' },
      h('div', {}, h('dt', {}, 'Grupo'), h('dd', {}, nombreGrupo(d.grupo))),
      d.persona && h('div', {}, h('dt', {}, 'De'), h('dd', {}, d.persona === 'ambos' ? 'Los dos' : nombreDe(d.persona))),
      d.fecha && h('div', {}, h('dt', {}, 'Fecha'), h('dd', {}, fmtDia(d.fecha))),
      d.nota && h('div', {}, h('dt', {}, 'Nota'), h('dd', {}, d.nota))),
    h('div', { class: 'fila-botones' },
      h('button', { class: 'btn', onclick: async () => { await hj.cerrar(); formularioDocumento(d); } }, icono('lapiz', 18), 'Editar'),
      h('button', {
        class: 'btn peligro', onclick: async () => {
          if (!(await confirmar('Borrar documento', `"${d.titulo}" se borra para los dos, y no se puede recuperar.`))) return;
          if (d.archivo) await borrarArchivo(d.archivo);
          await borrar('documentos', d.id);
          const gasto = d.gasto_id && E.col.gastos.find((g) => g.id === d.gasto_id);
          if (gasto) await guardar('gastos', { ...gasto, documento_id: null });
          hj.cerrar();
        },
      }, icono('basura', 18), 'Borrar')));
  let url = null;
  const hj = hoja(d.titulo, cuerpo, { ancha: true, alCerrar: () => { if (url) URL.revokeObjectURL(url); } });
  (async () => {
    try {
      const blob = await obtenerArchivo(d.archivo);
      if (blob.type === 'application/pdf' || d.tipo_archivo === 'application/pdf') {
        const pdf = await cargarPdf(blob);
        zona.replaceChildren();
        const ancho = Math.min(zona.clientWidth || 600, 900);
        for (let n = 1; n <= pdf.numPages; n += 1) {
          const pag = await pdf.getPage(n);
          const vp = pag.getViewport({ scale: (ancho * (window.devicePixelRatio || 1)) / pag.getViewport({ scale: 1 }).width });
          const c = h('canvas', { width: vp.width, height: vp.height, class: 'pagina-pdf', 'aria-label': `Página ${n}` });
          zona.append(c);
          await pag.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        }
      } else if (blob.type.startsWith('image/') || (d.tipo_archivo || '').startsWith('image/')) {
        url = URL.createObjectURL(blob);
        zona.replaceChildren(h('img', { src: url, alt: d.titulo }));
      } else zona.replaceChildren(h('p', { class: 'tenue' }, 'Este tipo de archivo se abre descargándolo.'));
    } catch {
      zona.replaceChildren(h('p', { class: 'vacio' }, 'No se pudo abrir. Si aún no lo habías descargado, necesitas internet.'));
    }
  })();
}

export function formularioDocumento(existente = null) {
  const d = existente || {};
  let grupo = d.grupo || grupoActivo || 'vuelos';
  let persona = d.persona || 'ambos';
  let archivo = null;
  const titulo = h('input', { required: true, maxLength: 120, placeholder: 'Ej: Pasaje Lisboa Madrid', value: d.titulo || '' });
  const fecha = h('input', { type: 'date', value: d.fecha || hoyTexto() });
  const nota = h('textarea', { rows: 2, maxLength: 800, placeholder: 'Localizador, número de reserva...', value: d.nota || '' });
  const previa = h('div', { class: 'foto-previa' });
  const elegir = (f) => {
    archivo = f;
    if (!f) return;
    if (!titulo.value) titulo.value = f.name.replace(/\.[^.]+$/, '').slice(0, 120);
    previa.replaceChildren(f.type.startsWith('image/') ? h('img', { src: URL.createObjectURL(f), alt: 'Vista previa' }) : h('span', { class: 'tenue' }, `${f.name} (${(f.size / 1048576).toFixed(1)} MB)`));
  };
  const entrada = h('input', { type: 'file', accept: 'image/*,application/pdf', hidden: true, onchange: () => elegir(entrada.files[0]) });
  const camara = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: () => elegir(camara.files[0]) });
  const contGrupo = h('div', {});
  const pintarGrupo = () => contGrupo.replaceChildren(chips(GRUPOS.map(([g, n, ic]) => [g, n, ic]), grupo, (v) => { grupo = v; pintarGrupo(); }));
  pintarGrupo();
  const a = ajustes();
  const contPersona = h('div', {});
  const pintarPersona = () => contPersona.replaceChildren(chips([['ambos', 'Los dos'], ['yo', a.yo], ['otro', a.otro]], persona, (v) => { persona = v; pintarPersona(); }));
  pintarPersona();

  const form = h('form', {
    class: 'form',
    onsubmit: async (e) => {
      e.preventDefault();
      if (!archivo && !d.archivo) { aviso('Falta elegir el archivo o tomar la foto', 'mal'); return; }
      if (archivo && archivo.size > 36 * 1048576) { aviso('El archivo pasa de 36 MB', 'mal'); return; }
      const boton = form.querySelector('[type=submit]');
      boton.disabled = true;
      boton.textContent = 'Guardando...';
      try {
        let extra = {};
        if (archivo) {
          const blob = archivo.type.startsWith('image/') ? await comprimirImagen(archivo, 2600, 0.88) : archivo;
          const idArchivo = nuevoId();
          const mini = await miniatura(archivo);
          await guardarArchivo(idArchivo, blob, archivo.name || 'documento');
          if (d.archivo) await borrarArchivo(d.archivo);
          extra = { archivo: idArchivo, tipo_archivo: blob.type, tam: blob.size, mini };
        }
        await guardar('documentos', { ...d, titulo: titulo.value.trim(), grupo, persona, fecha: fecha.value, nota: nota.value.trim(), ...extra });
        aviso('Documento guardado');
        vaciarSalida().catch(() => {});
        hj.cerrar();
      } catch (err) {
        boton.disabled = false;
        boton.textContent = 'Guardar';
        aviso(err.message || 'No se pudo guardar', 'mal');
      }
    },
  },
  h('div', { class: 'fila-botones' },
    h('button', { class: 'btn', type: 'button', onclick: () => camara.click() }, icono('camara', 18), 'Tomar foto'),
    h('button', { class: 'btn', type: 'button', onclick: () => entrada.click() }, icono('subir', 18), existente ? 'Cambiar archivo' : 'Elegir archivo')),
  entrada, camara, previa,
  campo('Título', titulo),
  h('span', { class: 'campo-tit' }, 'Grupo'), contGrupo,
  h('span', { class: 'campo-tit' }, '¿De quién es?'), contPersona,
  campo('Fecha', fecha),
  campo('Nota', nota),
  h('button', { class: 'btn primario ancho', type: 'submit' }, 'Guardar'));
  const hj = hoja(existente ? 'Editar documento' : 'Agregar documento', form);
}
