// =========================================================
// Página pública del blog: blog.html?slug=<slug>
//   Filtros en la dirección: &categoria=<slug>&buscar=<texto>&pagina=<n>
//
// 1. Pide el blog → cabecera (portada, logo, nombre, descripción, datos, tarjeta del autor).
//    Si no existe o está inactivo → «Blog no encontrado».
// 2. Pide sus artículos (filtro blog=<slug>) → tarjetas + paginador.
// Patrón en ambos: carga → pedir → vacío / pintar → error con «Reintentar».
// =========================================================

import { obtenerBlog, listarPublicaciones } from '../core/api.js';
import { mostrarCarga, mostrarVacio, mostrarError, mostrarAviso, estadoUI, escaparHTML } from '../core/ui.js';
import { avatar, paginador, activarPaginador } from '../core/componentes.js';
import { urlSegura } from '../core/utils.js';
import { montarLayout } from '../core/layout.js';
import { RUTAS } from '../core/rutas.js';
import { POR_PAGINA, leer, leerPagina, escribir, pintarTarjetas, mesYAnio, textoPublicaciones, subirA } from './listado.js';

const NOMBRE_SITIO = 'Blog de Expertos';
const ESPERA_AL_ESCRIBIR = 400;   // ms

const cabecera = document.getElementById('cabecera');
const barraFiltros = document.getElementById('barra-filtros');
const pestanas = document.getElementById('pestanas');
const formBuscar = document.getElementById('form-buscar');
const campoBuscar = document.getElementById('buscar-blog');
const seccionArticulos = document.getElementById('articulos');
const lista = document.getElementById('lista');
const zonaPaginacion = document.getElementById('paginacion');

const slug = leer('slug');
let blog = null;
let peticionActual = 0;

// ---------------------------------------------------------
// 1. Blog
// ---------------------------------------------------------
async function cargarBlog() {
  if (!slug) { mostrarNoEncontrado(); return; }

  cabecera.innerHTML = htmlEsqueletoCabecera();
  barraFiltros.hidden = true;
  seccionArticulos.hidden = true;

  try {
    const { data } = await obtenerBlog(slug);
    if (!data || data.activo === false) { mostrarNoEncontrado(); return; }   // inactivo = no encontrado
    blog = data;
    pintarCabecera();
    seccionArticulos.hidden = false;
    cargarResumen();       // pestañas y total de publicaciones
    cargarArticulos();
  } catch (error) {
    if (error && error.status === 404) mostrarNoEncontrado();
    else mostrarError(envolver(cabecera), error, cargarBlog);
  }
}

function pintarCabecera() {
  const { nombre, descripcion, imagen, creadoEn, autor = {} } = blog;
  const urlImagen = urlSegura(imagen);
  const enlaceAutor = escaparHTML(RUTAS.autor(autor.username));

  cabecera.innerHTML = `
    <div class="perfil-portada">
      ${urlImagen ? `<img src="${urlImagen}" alt="Portada del blog «${escaparHTML(nombre)}»" data-respaldo>` : ''}
    </div>
    <div class="perfil-cabecera-borde">
      <div class="perfil-cabecera contenedor">
        ${avatar(autor, 'xl')}
        <div class="perfil-cabecera__texto">
          <h1 class="perfil-cabecera__nombre">${escaparHTML(nombre)}</h1>
          ${descripcion ? `<p class="perfil-cabecera__descripcion">${escaparHTML(descripcion)}</p>` : ''}
          <p class="perfil-cabecera__meta">
            <a href="${enlaceAutor}">${escaparHTML(autor.nombre)}</a>
            <span id="total-publicaciones"></span>${creadoEn ? ` · escribe desde ${mesYAnio(creadoEn)}` : ''}
          </p>
        </div>
        <div class="perfil-cabecera__lado">
          <a class="tarjeta-autor" href="${enlaceAutor}">
            ${avatar(autor, 'md')}
            <span class="tarjeta-autor__datos">
              <span class="tarjeta-autor__nombre">${escaparHTML(autor.nombre)}</span>
              ${autor.biografia ? `<span class="tarjeta-autor__bio">${escaparHTML(autor.biografia)}</span>` : ''}
              <span class="tarjeta-autor__ver">Ver perfil →</span>
            </span>
          </a>
          <button type="button" class="boton boton--secundario" id="compartir">Compartir blog</button>
        </div>
      </div>
    </div>`;

  document.title = `${nombre} · ${NOMBRE_SITIO}`;
  document.getElementById('compartir').addEventListener('click', compartir);
}

/** Copia el enlace del blog (sin filtros) al portapapeles */
async function compartir() {
  const enlace = new URL(RUTAS.blog(slug), window.location.href).href;
  try {
    await navigator.clipboard.writeText(enlace);
    mostrarAviso('exito', 'Enlace del blog copiado');
  } catch {
    mostrarAviso('error', 'No se pudo copiar. Copia la dirección desde la barra del navegador.');
  }
}

function mostrarNoEncontrado() {
  document.title = `Blog no encontrado · ${NOMBRE_SITIO}`;
  barraFiltros.hidden = true;
  seccionArticulos.hidden = true;
  envolver(cabecera).replaceChildren(estadoUI({
    tipo: 'vacio', mensaje: 'Blog no encontrado', accion: { texto: 'Volver al inicio', href: RUTAS.inicio },
  }));
}

// ---------------------------------------------------------
// Pestañas por categoría y total (una petición sin filtros, hasta 30 artículos)
// ---------------------------------------------------------
async function cargarResumen() {
  try {
    const { data = [], paginacion = {} } = await listarPublicaciones({ blog: slug, limite: 30 });
    const total = paginacion.total ?? data.length;
    const lugarTotal = document.getElementById('total-publicaciones');
    if (lugarTotal) lugarTotal.textContent = ` · ${textoPublicaciones(total)}`;

    if (total === 0) return;   // sin artículos no hay nada que filtrar
    // Categorías que usa este blog (de sus primeros 30 artículos), por nombre
    const categorias = new Map();
    data.forEach((p) => { if (p.categoria) categorias.set(p.categoria.slug, p.categoria.nombre); });
    const elegida = leer('categoria');
    if (elegida && !categorias.has(elegida)) categorias.set(elegida, elegida);

    pestanas.innerHTML = [['', 'Todas'], ...[...categorias].sort((a, b) => a[1].localeCompare(b[1], 'es'))]
      .map(([valor, nombre]) => `<button type="button" class="pestana" data-categoria="${escaparHTML(valor)}">${escaparHTML(nombre)}</button>`)
      .join('');
    sincronizarFiltros();
    barraFiltros.hidden = false;
  } catch {
    // Sin resumen se puede seguir viendo la lista; solo no aparecen las pestañas
  }
}

function sincronizarFiltros() {
  const categoria = leer('categoria');
  pestanas.querySelectorAll('.pestana').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.categoria === categoria)));
  if (document.activeElement !== campoBuscar) campoBuscar.value = leer('buscar');
}

// ---------------------------------------------------------
// 2. Artículos del blog
// ---------------------------------------------------------
async function cargarArticulos() {
  const numero = ++peticionActual;
  const categoria = leer('categoria');
  const buscar = leer('buscar');
  const pagina = leerPagina();

  mostrarCarga(lista, 'Cargando publicaciones…');
  zonaPaginacion.innerHTML = '';

  try {
    const { data = [], paginacion = {} } = await listarPublicaciones({ blog: slug, categoria, buscar, pagina, limite: POR_PAGINA });
    if (numero !== peticionActual) return;   // llegó tarde: ya se pidió otra cosa

    if (data.length === 0 && (paginacion.total || 0) > 0 && pagina > (paginacion.totalPaginas || 1)) {
      escribir({ pagina: paginacion.totalPaginas });   // ?pagina=9 que no existe → la última
      cargarArticulos();
      return;
    }

    if (data.length === 0) {
      if (categoria || buscar) {
        mostrarVacio(lista, 'No se encontraron publicaciones en este blog', { texto: 'Limpiar filtros', href: RUTAS.blog(slug) });
        lista.querySelector('a.boton')?.addEventListener('click', (e) => { e.preventDefault(); limpiarFiltros(); });
      } else {
        mostrarVacio(lista, 'Este autor aún no ha publicado');
      }
      return;
    }

    pintarTarjetas(lista, data);
    zonaPaginacion.innerHTML = paginador({ pagina: paginacion.pagina || pagina, totalPaginas: paginacion.totalPaginas || 1 });
  } catch (error) {
    if (numero !== peticionActual) return;
    mostrarError(lista, error, cargarArticulos);
  }
}

// ---------------------------------------------------------
// Acciones: pestañas, búsqueda, limpiar, paginador, Atrás
// ---------------------------------------------------------
function aplicar(cambios) {
  if (escribir({ ...cambios, pagina: '' })) {   // al cambiar un filtro se vuelve a la página 1
    sincronizarFiltros();
    cargarArticulos();
  }
}

function limpiarFiltros() {
  campoBuscar.value = '';
  aplicar({ categoria: '', buscar: '' });
}

pestanas.addEventListener('click', (evento) => {
  const boton = evento.target.closest('.pestana');
  if (boton) aplicar({ categoria: boton.dataset.categoria });
});

let temporizador;
campoBuscar.addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => aplicar({ buscar: campoBuscar.value.trim() }), ESPERA_AL_ESCRIBIR);
});
formBuscar.addEventListener('submit', (evento) => {
  evento.preventDefault();
  clearTimeout(temporizador);
  aplicar({ buscar: campoBuscar.value.trim() });
});

activarPaginador(zonaPaginacion, () => { cargarArticulos(); subirA(seccionArticulos); });

window.addEventListener('popstate', () => { sincronizarFiltros(); cargarArticulos(); });

// ---------------------------------------------------------
// Ayudantes
// ---------------------------------------------------------
/** Contenedor con márgenes para mensajes que ocupan el lugar de la cabecera */
function envolver(lugar) {
  lugar.innerHTML = '<div class="perfil-mensaje contenedor"></div>';
  return lugar.firstElementChild;
}

function htmlEsqueletoCabecera() {
  return `
    <div class="perfil-portada" aria-hidden="true"></div>
    <div class="perfil-cabecera-borde" aria-hidden="true">
      <div class="perfil-cabecera contenedor">
        <div class="perfil-esqueleto">
          <span class="perfil-esqueleto__circulo"></span>
          <span class="perfil-esqueleto__lineas"><span style="width: 260px; max-width: 100%; height: 36px"></span><span style="width: 340px; max-width: 100%; height: 16px"></span></span>
        </div>
      </div>
    </div>
    <p class="solo-lectores" role="status">Cargando blog…</p>`;
}

// ---------------------------------------------------------
// Arranque
// ---------------------------------------------------------
montarLayout('');
cargarBlog();
