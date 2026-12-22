// Registro de gastos: tipo, quien pago, monto, moneda, fecha y foto de la factura.
// La foto queda en la biblioteca de documentos, grupo Facturas.
import {
  E, ajustes, aparecer, aviso, borrar, borrarArchivo as borrarBinario, campo, chips, ciudadDeFecha, comprimirImagen, confirmar, contador, CIUDADES, descargarBlob, fmtDia, fmtDinero,
  guardar, guardarArchivo, h, hoja, hoyTexto, icono, miniatura, nombreDe, nuevoId, vaciarSalida,
} from './nucleo.js';
import { verDocumento } from './v-documentos.js';

export const TIPOS_GASTO = [
  ['comida', 'Comida', 'comida'], ['transporte', 'Transporte', 'transporte'], ['alojamiento', 'Alojamiento', 'cama'], ['entradas', 'Entradas', 'ticket'],
  ['compras', 'Compras', 'bolsa'], ['comunicacion', 'Teléfono e internet', 'telefono'], ['salud', 'Salud', 'salud'], ['otros', 'Otros', 'otros'],
];
const MONEDAS = ['EUR', 'USD', 'GBP'];
const nombreTipo = (t) => TIPOS_GASTO.find((x) => x[0] === t)?.[1] || t;
const iconoTipo = (t) => TIPOS_GASTO.find((x) => x[0] === t)?.[2] || 'otros';

// Sonido de caja registradora generado en el navegador.
function caja() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [[1320, 0], [1760, 0.08], [2200, 0.16]].forEach(([f, t]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.14, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.22);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.24);
    });
    setTimeout(() => ctx.close(), 800);
  } catch { /* sin audio no pasa nada */ }
}

let filtroQuien = null;
let filtroTipo = null;

export function vistaGastos() {
  const todos = E.col.gastos;
  const lista = todos.filter((g) => (!filtroQuien || g.pago === filtroQuien) && (!filtroTipo || g.tipo === filtroTipo))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.actualizado - a.actualizado);
  const suma = (arr) => arr.reduce((t, g) => t + (g.eur || 0), 0);
  const total = suma(lista);
  const yo = suma(todos.filter((g) => g.pago === 'yo'));
  const otro = suma(todos.filter((g) => g.pago === 'otro'));
  const sinDefinir = todos.filter((g) => g.pago === 'pendiente');
  const usd = E.tasas.por_euro?.USD;
  const a = ajustes();
  const repintar = () => document.dispatchEvent(new CustomEvent('repintar'));

  const numTotal = h('strong', { class: 'grande' });
  const numYo = h('strong', {});
  const numOtro = h('strong', {});
  contador(numTotal, total, (n) => fmtDinero(n));
  contador(numYo, yo, (n) => fmtDinero(n));
  contador(numOtro, otro, (n) => fmtDinero(n));

  const porTipo = TIPOS_GASTO.map(([t, n, ic]) => ({ t, n, ic, v: suma(todos.filter((g) => g.tipo === t)) })).filter((x) => x.v > 0).sort((x, y) => y.v - x.v);
  const max = Math.max(1, ...porTipo.map((x) => x.v));

  const raiz = h('div', {},
    h('header', { class: 'cab-vista' },
      h('div', {}, h('h1', {}, 'Gastos'), h('p', { class: 'tenue' }, `${todos.length} registrados`)),
      h('button', { class: 'btn primario', onclick: () => formularioGasto() }, icono('mas2', 18), 'Registrar')),
    h('div', { class: 'tarjeta total' },
      h('small', { class: 'tenue' }, filtroQuien || filtroTipo ? 'Total filtrado' : 'Total del viaje'),
      numTotal,
      usd && h('small', { class: 'tenue' }, `Aprox. ${fmtDinero(total * usd, 'USD')}`),
      h('div', { class: 'dos pagadores' },
        h('div', {}, h('small', { class: 'tenue' }, `Pagó ${a.yo}`), numYo),
        h('div', {}, h('small', { class: 'tenue' }, `Pagó ${a.otro}`), numOtro)),
      sinDefinir.length > 0 && h('small', { class: 'aviso-texto' }, `${sinDefinir.length} gastos por ${fmtDinero(suma(sinDefinir))} sin definir quién pagó. Toca cada uno para indicarlo.`)),
    porTipo.length > 0 && h('div', { class: 'tarjeta barras' }, porTipo.map((x) => h('div', { class: 'fila-barra' },
      h('span', { class: 'fila-barra-tit' }, icono(x.ic, 16), x.n),
      h('span', { class: 'barra' }, h('span', { class: 'barra-llena', style: { width: `${(x.v / max) * 100}%` } })),
      h('small', {}, fmtDinero(x.v))))),
    chips([[null, 'Los dos'], ['yo', a.yo], ['otro', a.otro]], filtroQuien, (v) => { filtroQuien = v; repintar(); }),
    chips([[null, 'Todos'], ...TIPOS_GASTO.map(([t, n]) => [t, n])], filtroTipo, (v) => { filtroTipo = v; repintar(); }, 'desliza'),
  );

  if (!lista.length) raiz.append(h('p', { class: 'vacio' }, todos.length ? 'Nada con ese filtro.' : 'Aún no hay gastos. Registra el primero y súmale la foto de la factura.'));
  let dia = null;
  let grupo = null;
  for (const g of lista) {
    if (g.fecha !== dia) {
      dia = g.fecha;
      grupo = h('section', { class: 'dia-gastos' }, h('h3', {}, fmtDia(dia, { weekday: 'long', day: 'numeric', month: 'long' })));
      raiz.append(grupo);
    }
    grupo.append(h('button', { class: 'fila-gasto aparece', onclick: () => formularioGasto(g) },
      h('span', { class: 'mini-ic' }, icono(iconoTipo(g.tipo))),
      h('span', { class: 'mini-tx' },
        h('strong', {}, g.descripcion || nombreTipo(g.tipo)),
        h('small', { class: 'tenue' }, [nombreTipo(g.tipo), `pagó ${nombreDe(g.pago)}`, CIUDADES[g.ciudad], g.nota].filter(Boolean).join(' · '))),
      g.documento_id && h('span', { class: 'con-foto', title: 'Tiene factura' }, icono('camara', 16)),
      h('span', { class: 'mini-der' }, h('strong', {}, fmtDinero(g.monto, g.moneda)), g.moneda !== 'EUR' && h('small', { class: 'tenue' }, fmtDinero(g.eur))),
    ));
  }
  if (todos.length) raiz.append(h('button', { class: 'btn ancho sep', onclick: exportar }, icono('descargar', 18), 'Descargar en Excel (CSV)'));
  aparecer(raiz);
  return raiz;
}

function exportar() {
  const celda = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const filas = [['Fecha', 'Ciudad', 'Tipo', 'Descripción', 'Pagó', 'Monto', 'Moneda', 'Tasa (moneda por EUR)', 'En EUR', 'Tiene factura']];
  for (const g of [...E.col.gastos].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    filas.push([g.fecha, CIUDADES[g.ciudad] || '', nombreTipo(g.tipo), g.descripcion || '', nombreDe(g.pago), g.monto, g.moneda, g.tasa, (g.eur || 0).toFixed(2), g.documento_id ? 'Sí' : 'No']);
  }
  descargarBlob(new Blob([`\uFEFF${filas.map((f) => f.map(celda).join(';')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }), 'gastos-del-viaje.csv');
}

export function formularioGasto(existente = null, { conFoto = false } = {}) {
  const g = existente || {};
  let tipo = g.tipo || 'comida';
  let pago = g.pago || localStorageSeguro('pagador') || 'yo';
  let foto = null;
  const monto = h('input', { class: 'monto', type: 'number', inputMode: 'decimal', step: '0.01', min: '0.01', required: true, placeholder: '0,00', value: g.monto ?? '' });
  const moneda = h('select', { 'aria-label': 'Moneda' }, MONEDAS.map((m) => h('option', { value: m, selected: m === (g.moneda || 'EUR') }, m)));
  const fecha = h('input', { type: 'date', required: true, value: g.fecha || hoyTexto() });
  const descripcion = h('input', { maxLength: 120, placeholder: 'Ej: Almuerzo en el mercado', value: g.descripcion || '' });
  const tasa = h('input', { type: 'number', inputMode: 'decimal', step: 'any', min: '0', value: g.tasa ?? '' });
  const equivale = h('small', { class: 'tenue' });
  const cajaTasa = campo('Tasa: 1 EUR equivale a', tasa);

  const pintarTasa = () => {
    const m = moneda.value;
    cajaTasa.style.display = m === 'EUR' ? 'none' : '';
    // Al editar se conserva la tasa con que se pagó; solo se propone si la moneda cambia.
    if (m === 'EUR') tasa.value = 1;
    else if (!(existente && existente.moneda === m)) {
      const t = E.tasas.por_euro?.[m];
      tasa.value = t || '';
    } else tasa.value = existente.tasa;
    equivaler();
  };
  const equivaler = () => {
    const t = Number(tasa.value);
    const n = Number(monto.value);
    equivale.textContent = moneda.value === 'EUR' ? '' : n && t ? `Equivale a ${fmtDinero(n / t)}` : 'Escribe la tasa del día para sumarlo al total';
  };
  moneda.addEventListener('change', pintarTasa);
  tasa.addEventListener('input', equivaler);
  monto.addEventListener('input', equivaler);

  const contTipos = h('div', {});
  const pintarTipos = () => contTipos.replaceChildren(chips(TIPOS_GASTO.map(([t, n, ic]) => [t, n, ic]), tipo, (v) => { tipo = v; pintarTipos(); }));
  pintarTipos();
  const contPago = h('div', {});
  const a = ajustes();
  const pintarPago = () => contPago.replaceChildren(chips([['yo', a.yo], ['otro', a.otro]], pago, (v) => { pago = v; pintarPago(); }, 'mitades'));
  pintarPago();

  const vista = h('div', { class: 'foto-previa' });
  const entrada = h('input', {
    type: 'file', accept: 'image/*,application/pdf', hidden: true,
    onchange: () => {
      foto = entrada.files[0] || null;
      if (foto?.type.startsWith('image/')) vista.replaceChildren(h('img', { src: URL.createObjectURL(foto), alt: 'Factura' }));
      else if (foto) vista.replaceChildren(h('span', { class: 'tenue' }, foto.name));
    },
  });
  const entradaCam = h('input', {
    type: 'file', accept: 'image/*', capture: 'environment', hidden: true,
    onchange: () => {
      foto = entradaCam.files[0] || null;
      if (foto) vista.replaceChildren(h('img', { src: URL.createObjectURL(foto), alt: 'Factura' }));
    },
  });
  const docPrevio = g.documento_id ? E.col.documentos.find((d) => d.id === g.documento_id) : null;

  const form = h('form', {
    class: 'form',
    onsubmit: async (e) => {
      e.preventDefault();
      const boton = form.querySelector('[type=submit]');
      const m = Number(monto.value);
      if (!m || m <= 0) return;
      const t = moneda.value === 'EUR' ? 1 : Number(tasa.value);
      boton.disabled = true;
      boton.textContent = 'Guardando...';
      try {
        const id = g.id || nuevoId();
        let documentoId = g.documento_id || null;
        const desc = descripcion.value.trim();
        if (foto) {
          const blob = foto.type.startsWith('image/') ? await comprimirImagen(foto) : foto;
          const archivo = nuevoId();
          const mini = await miniatura(foto);
          await guardarArchivo(archivo, blob, `factura-${fecha.value}.${blob.type === 'application/pdf' ? 'pdf' : 'jpg'}`);
          if (docPrevio?.archivo) await borrarBinario(docPrevio.archivo);
          const doc = await guardar('documentos', {
            ...(documentoId ? { id: documentoId } : {}),
            titulo: `Factura: ${desc || nombreTipo(tipo)}`, grupo: 'facturas', persona: pago, archivo, tipo_archivo: blob.type, tam: blob.size, mini, fecha: fecha.value, gasto_id: id,
          });
          documentoId = doc.id;
        }
        await guardar('gastos', {
          ...(g.nota ? { nota: g.nota } : {}), id, tipo, pago, monto: m, moneda: moneda.value, tasa: t || null, eur: t ? m / t : 0, fecha: fecha.value, ciudad: g.ciudad ?? ciudadDeFecha(fecha.value), descripcion: desc, documento_id: documentoId,
        });
        escribirSeguro('pagador', pago);
        caja();
        aviso(foto ? 'Gasto y factura guardados' : 'Gasto guardado');
        vaciarSalida().catch(() => {});
        hj.cerrar();
      } catch (err) {
        boton.disabled = false;
        boton.textContent = 'Guardar gasto';
        aviso(err.message || 'No se pudo guardar', 'mal');
      }
    },
  },
  h('div', { class: 'fila-monto' }, monto, moneda),
  equivale,
  cajaTasa,
  h('span', { class: 'campo-tit' }, 'Tipo'), contTipos,
  h('span', { class: 'campo-tit' }, '¿Quién pagó?'), contPago,
  campo('Fecha', fecha),
  campo('Descripción', descripcion),
  h('span', { class: 'campo-tit' }, 'Factura'),
  h('div', { class: 'fila-botones' },
    h('button', { class: 'btn', type: 'button', onclick: () => entradaCam.click() }, icono('camara', 18), 'Tomar foto'),
    h('button', { class: 'btn', type: 'button', onclick: () => entrada.click() }, icono('subir', 18), 'Elegir archivo')),
  entrada, entradaCam, vista,
  docPrevio && h('button', { class: 'btn', type: 'button', onclick: () => verDocumento(docPrevio) }, icono('ojo', 18), 'Ver factura guardada'),
  h('button', { class: 'btn primario ancho', type: 'submit' }, 'Guardar gasto'),
  existente && h('button', {
    class: 'btn peligro ancho', type: 'button',
    onclick: async () => {
      const conDoc = docPrevio ? ' La factura seguirá en Documentos.' : '';
      if (await confirmar('Borrar gasto', `Se borra este gasto de ${fmtDinero(g.monto, g.moneda)}.${conDoc}`)) {
        await borrar('gastos', g.id);
        hj.cerrar();
      }
    },
  }, icono('basura', 18), 'Borrar gasto'));
  const hj = hoja(existente ? 'Editar gasto' : 'Registrar gasto', form);
  pintarTasa();
  if (conFoto) entradaCam.click();
  else if (!existente) setTimeout(() => monto.focus(), 280);
}

function localStorageSeguro(k) { try { return localStorage.getItem(k); } catch { return null; } }
function escribirSeguro(k, v) { try { localStorage.setItem(k, v); } catch { /* opcional */ } }
