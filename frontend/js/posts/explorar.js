// =========================================================
// Página Explorar: buscar y filtrar artículos públicos, con paginación.
//
// Los filtros viven en la DIRECCIÓN de la página:
//   explorar.html?buscar=node&categoria=programacion&etiqueta=express&autor=ana_lopez&pagina=2
// Así un resultado se puede compartir, recargar la página no lo borra
// y el botón Atrás del navegador vuelve al filtro anterior.
// =========================================================

import { listarPublicaciones, listarCategorias } from '../core/api.js';
import { mostrarCarga, mostrarVacio, mostrarError } from '../core/ui.js';
import { tarjetaArticulo, paginador, activarPaginador, tagQuitable } from '../core/componentes.js';
import { escaparHTML } from '../core/utils.js';
import { montarLayout } from '../core/layout.js';
import { RUTAS } from '../core/rutas.js';

const CAMPOS = ['buscar', 'categoria', 'etiqueta', 'autor'];
const POR_PAGINA = 9;            // CONTRATO 7.4: 9 por defecto
const ESPERA_AL_ESCRIBIR = 400;  // ms: espera a que termines de escribir antes de buscar

const formulario = document.getElementById('filtros');
const selectorCategoria = document.getElementById('f-categoria');
const botonLimpiar = document.getElementById('limpiar-filtros');
const contador = document.getElementById('contador');
const chips = document.getElementById('chips');
const seccionResultados = document.getElementById('resultados');
const lista = document.getElementById('lista-resultados');
const paginacion = document.getElementById('paginacion');

const nombresCategorias = new Map();   // slug → nombre, para mostrar el chip
let peticionActual = 0;                // para ignorar respuestas viejas si el usuario cambia rápido de filtro

// ---------------------------------------------------------
// Filtros ↔ dirección de la página
// ---------------------------------------------------------
/** Lee { buscar, categoria, etiqueta, autor, pagina } de la dirección */
function leerFiltrosDeLaDireccion() {
  const parametros = new URLSearchParams(window.location.search);
  const filtros = {};
  for (const campo of CAMPOS) filtros[campo] = (parametros.get(campo) || '').trim();
  filtros.pagina = Math.max(parseInt(parametros.get('pagina'), 10) || 1, 1);
  return filtros;
}

/** Escribe los filtros en la dirección (sin recargar) y deja una entrada en el historial para el botón Atrás */
function escribirFiltrosEnLaDireccion(filtros, { reemplazar = false } = {}) {
  const parametros = new URLSearchParams();
  for (const campo of CAMPOS) if (filtros[campo]) parametros.set(campo, filtros[campo]);
  if (filtros.pagina > 1) parametros.set('pagina', filtros.pagina);

  // Conserva ?simular=… (solo sirve para probar estados en modo simulado)
  const simular = new URLSearchParams(window.location.search).get('simular');
  if (simular) parametros.set('simular', simular);

  const consulta = parametros.toString();
  const nuevaDireccion = `${window.location.pathname}${consulta ? `?${consulta}` : ''}`;
  if (nuevaDireccion === `${window.location.pathname}${window.location.search}`) return false;

  if (reemplazar) window.history.replaceState(null, '', nuevaDireccion);
  else window.history.pushState(null, '', nuevaDireccion);
  return true;
}

/** Pone en los campos los valores de la dirección */
function llenarCampos(filtros) {
  for (const campo of CAMPOS) {
    const control = formulario.elements[campo];
    if (campo === 'categoria' && filtros.categoria) asegurarOpcionCategoria(filtros.categoria);
    control.value = filtros[campo];
  }
  const buscadorNavbar = document.getElementById('buscar-navbar');
  if (buscadorNavbar) buscadorNavbar.value = filtros.buscar;
}

/** Lee los valores que el usuario escribió en los campos */
function leerCampos() {
  const filtros = {};
  for (const campo of CAMPOS) filtros[campo] = formulario.elements[campo].value.trim();
  return filtros;
}

const hayFiltros = (filtros) => CAMPOS.some((campo) => filtros[campo]);

// ---------------------------------------------------------
// Cargar resultados (patrón: carga → pedir → vacío / pintar → error con reintento)
// ---------------------------------------------------------
async function cargarResultados() {
  const filtros = leerFiltrosDeLaDireccion();
  const numero = ++peticionActual;

  // 1. Carga
  mostrarCarga(lista, 'Buscando publicaciones…');
  paginacion.innerHTML = '';
  contador.textContent = '';
  pintarChips(filtros);
  botonLimpiar.disabled = !hayFiltros(filtros);

  try {
    // 2. Pedir datos
    const respuesta = await listarPublicaciones({ ...filtros, limite: POR_PAGINA });
    if (numero !== peticionActual) return;   // llegó tarde: ya se pidió otra cosa
    const { data = [], paginacion: datosPaginacion = {} } = respuesta;
    const total = datosPaginacion.total ?? data.length;
    const totalPaginas = datosPaginacion.totalPaginas ?? 1;

    // Si la dirección pide una página que ya no existe (p. ej. ?pagina=9), ir a la última
    if (data.length === 0 && total > 0 && filtros.pagina > totalPaginas) {
      escribirFiltrosEnLaDireccion({ ...filtros, pagina: totalPaginas }, { reemplazar: true });
      cargarResultados();
      return;
    }

    pintarContador(total, filtros);

    // 3. Vacío
    if (data.length === 0) {
      mostrarVacio(lista, 'No se encontraron publicaciones', hayFiltros(filtros)
        ? { texto: 'Limpiar filtros', href: RUTAS.explorar }
        : undefined);
      const enlaceLimpiar = lista.querySelector('a.boton');
      if (enlaceLimpiar) {
        enlaceLimpiar.addEventListener('click', (evento) => { evento.preventDefault(); limpiarFiltros(); });
      }
      return;
    }

    // 4. Pintar
    lista.innerHTML = `<div class="row g-4">${data
      .map((publicacion) => `<div class="col-12 col-md-6 col-lg-4">${tarjetaArticulo(publicacion)}</div>`)
      .join('')}</div>`;
    paginacion.innerHTML = paginador({ pagina: datosPaginacion.pagina || filtros.pagina, totalPaginas });
  } catch (error) {
    if (numero !== peticionActual) return;
    // 5. Error con «Reintentar»
    mostrarError(lista, error, cargarResultados);
  }
}

function pintarContador(total, filtros) {
  const texto = total === 1 ? '1 resultado' : `${total} resultados`;
  contador.textContent = hayFiltros(filtros) ? `${texto} para` : texto;
}

/** Un chip por cada filtro activo; la × lo quita */
function pintarChips(filtros) {
  const textos = {
    buscar: `«${filtros.buscar}»`,
    categoria: nombresCategorias.get(filtros.categoria) || filtros.categoria,
    etiqueta: `#${filtros.etiqueta}`,
    autor: `@${filtros.autor}`,
  };
  const nombres = { buscar: 'búsqueda', categoria: 'categoría', etiqueta: 'etiqueta', autor: 'autor' };
  chips.innerHTML = CAMPOS
    .filter((campo) => filtros[campo])
    .map((campo) => tagQuitable(textos[campo], campo, `Quitar filtro de ${nombres[campo]}: ${textos[campo]}`))
    .join('');
}

// ---------------------------------------------------------
// Acciones del usuario
// ---------------------------------------------------------
/** Al cambiar un filtro: se escribe en la dirección y se vuelve a la página 1 */
function aplicarFiltros() {
  clearTimeout(temporizador);
  const cambio = escribirFiltrosEnLaDireccion({ ...leerCampos(), pagina: 1 });
  if (cambio) cargarResultados();
}

function limpiarFiltros() {
  formulario.reset();
  aplicarFiltros();
  formulario.elements.buscar.focus();
}

/** Después de cambiar de página: recargar el listado y subir al inicio de los resultados */
function alCambiarPagina() {
  cargarResultados();
  const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  seccionResultados.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
  seccionResultados.focus({ preventScroll: true });
}

let temporizador;
formulario.addEventListener('input', (evento) => {
  if (evento.target.tagName === 'SELECT') return;     // la categoría se aplica con «change»
  clearTimeout(temporizador);
  temporizador = setTimeout(aplicarFiltros, ESPERA_AL_ESCRIBIR);
});
formulario.addEventListener('change', (evento) => {
  if (evento.target.tagName === 'SELECT') aplicarFiltros();
});
formulario.addEventListener('submit', (evento) => {    // Enter en un campo: buscar ya
  evento.preventDefault();
  aplicarFiltros();
});
botonLimpiar.addEventListener('click', limpiarFiltros);

chips.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-quitar]');
  if (!boton) return;
  formulario.elements[boton.dataset.quitar].value = '';
  aplicarFiltros();
});

// El paginador cambia solo ?pagina= en la dirección y nos avisa para recargar
activarPaginador(paginacion, alCambiarPagina);

// Botón Atrás / Adelante del navegador
window.addEventListener('popstate', () => {
  llenarCampos(leerFiltrosDeLaDireccion());
  cargarResultados();
});

// ---------------------------------------------------------
// Categorías del selector
// ---------------------------------------------------------
/** Si la dirección trae una categoría que no está en la lista, se agrega para no perder el filtro */
function asegurarOpcionCategoria(slug) {
  if ([...selectorCategoria.options].some((opcion) => opcion.value === slug)) return;
  const opcion = document.createElement('option');
  opcion.value = slug;
  opcion.textContent = nombresCategorias.get(slug) || slug;   // textContent: nunca se interpreta como HTML
  selectorCategoria.append(opcion);
}

async function cargarCategorias() {
  const elegida = leerFiltrosDeLaDireccion().categoria;
  selectorCategoria.disabled = true;
  try {
    const { data = [] } = await listarCategorias();
    nombresCategorias.clear();
    selectorCategoria.innerHTML = '<option value="">Todas las categorías</option>' + data
      .map((c) => {
        nombresCategorias.set(c.slug, c.nombre);
        return `<option value="${escaparHTML(c.slug)}">${escaparHTML(c.nombre)}</option>`;
      })
      .join('');
  } catch {
    // Sin categorías se puede seguir buscando; el filtro de la dirección se conserva
    selectorCategoria.options[0].textContent = 'Todas (no se pudo cargar la lista)';
  } finally {
    if (elegida) asegurarOpcionCategoria(elegida);
    selectorCategoria.value = leerFiltrosDeLaDireccion().categoria;
    selectorCategoria.disabled = false;
    pintarChips(leerFiltrosDeLaDireccion());   // el chip pasa de «programacion» a «Programación»
  }
}

// ---------------------------------------------------------
// Arranque: leer la dirección → llenar campos → pedir resultados
// ---------------------------------------------------------
montarLayout('explorar');

// En esta página, el buscador de la navbar usa el mismo filtro (sin perder los demás)
document.querySelector('.navbar-tintero form[role="search"]')?.addEventListener('submit', (evento) => {
  evento.preventDefault();
  formulario.elements.buscar.value = document.getElementById('buscar-navbar').value;
  aplicarFiltros();
});

if (window.location.hash === '#filtros') document.getElementById('f-categoria').focus({ preventScroll: true });
llenarCampos(leerFiltrosDeLaDireccion());
cargarCategorias();
cargarResultados();
