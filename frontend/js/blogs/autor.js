// =========================================================
// Perfil público del autor: autor.html?username=<username>&pagina=<n>
//
// 1. Pide el perfil → cabecera (avatar, nombre, biografía, enlace a su blog).
//    Si no existe → «Autor no encontrado».
// 2. Pide sus artículos (filtro autor=<username>) → tarjetas + paginador.
// =========================================================

import { obtenerPerfil, listarPublicaciones } from '../core/api.js';
import { mostrarCarga, mostrarVacio, mostrarError, estadoUI, escaparHTML } from '../core/ui.js';
import { avatar, paginador, activarPaginador } from '../core/componentes.js';
import { montarLayout } from '../core/layout.js';
import { RUTAS } from '../core/rutas.js';
import { POR_PAGINA, leer, leerPagina, escribir, pintarTarjetas, textoPublicaciones, subirA } from './listado.js';

const NOMBRE_SITIO = 'Blog de Expertos';

const cabecera = document.getElementById('cabecera');
const seccionArticulos = document.getElementById('articulos');
const tituloArticulos = document.getElementById('titulo-articulos');
const lista = document.getElementById('lista');
const zonaPaginacion = document.getElementById('paginacion');

const username = leer('username');
let peticionActual = 0;

// ---------------------------------------------------------
// 1. Perfil
// ---------------------------------------------------------
async function cargarPerfil() {
  if (!username) { mostrarNoEncontrado(); return; }

  cabecera.innerHTML = htmlEsqueletoCabecera();
  seccionArticulos.hidden = true;

  try {
    const { data: perfil } = await obtenerPerfil(username);
    pintarCabecera(perfil);
    seccionArticulos.hidden = false;
    cargarArticulos();
  } catch (error) {
    if (error && error.status === 404) mostrarNoEncontrado();
    else mostrarError(envolver(cabecera), error, cargarPerfil);
  }
}

function pintarCabecera(perfil) {
  const { nombre, biografia, blog } = perfil;

  cabecera.innerHTML = `
    <div class="perfil-cabecera-borde">
      <div class="perfil-cabecera perfil-cabecera--sin-portada contenedor">
        ${avatar(perfil, 'xl')}
        <div class="perfil-cabecera__texto">
          <h1 class="perfil-cabecera__nombre">${escaparHTML(nombre)}</h1>
          ${biografia ? `<p class="perfil-cabecera__descripcion">${escaparHTML(biografia)}</p>` : ''}
          <p class="perfil-cabecera__meta">@${escaparHTML(perfil.username)}<span id="total-publicaciones"></span></p>
        </div>
        ${blog ? `
          <div class="perfil-cabecera__lado">
            <a class="boton boton--secundario" href="${escaparHTML(RUTAS.blog(blog.slug))}">Ver su blog: ${escaparHTML(blog.nombre)}</a>
          </div>` : ''}
      </div>
    </div>`;

  tituloArticulos.textContent = `Publicaciones de ${nombre}`;
  document.title = `${nombre} (@${perfil.username}) · ${NOMBRE_SITIO}`;
}

function mostrarNoEncontrado() {
  document.title = `Autor no encontrado · ${NOMBRE_SITIO}`;
  seccionArticulos.hidden = true;
  envolver(cabecera).replaceChildren(estadoUI({
    tipo: 'vacio', mensaje: 'Autor no encontrado', accion: { texto: 'Volver al inicio', href: RUTAS.inicio },
  }));
}

// ---------------------------------------------------------
// 2. Artículos del autor
// ---------------------------------------------------------
async function cargarArticulos() {
  const numero = ++peticionActual;
  const pagina = leerPagina();

  mostrarCarga(lista, 'Cargando publicaciones…');
  zonaPaginacion.innerHTML = '';

  try {
    const { data = [], paginacion = {} } = await listarPublicaciones({ autor: username, pagina, limite: POR_PAGINA });
    if (numero !== peticionActual) return;

    if (data.length === 0 && (paginacion.total || 0) > 0 && pagina > (paginacion.totalPaginas || 1)) {
      escribir({ pagina: paginacion.totalPaginas });
      cargarArticulos();
      return;
    }

    const lugarTotal = document.getElementById('total-publicaciones');
    if (lugarTotal) lugarTotal.textContent = ` · ${textoPublicaciones(paginacion.total ?? data.length)}`;

    if (data.length === 0) {
      mostrarVacio(lista, 'Este autor aún no ha publicado');
      return;
    }

    pintarTarjetas(lista, data);
    zonaPaginacion.innerHTML = paginador({ pagina: paginacion.pagina || pagina, totalPaginas: paginacion.totalPaginas || 1 });
  } catch (error) {
    if (numero !== peticionActual) return;
    mostrarError(lista, error, cargarArticulos);
  }
}

activarPaginador(zonaPaginacion, () => { cargarArticulos(); subirA(seccionArticulos); });
window.addEventListener('popstate', cargarArticulos);

// ---------------------------------------------------------
// Ayudantes
// ---------------------------------------------------------
function envolver(lugar) {
  lugar.innerHTML = '<div class="perfil-mensaje contenedor"></div>';
  return lugar.firstElementChild;
}

function htmlEsqueletoCabecera() {
  return `
    <div class="perfil-cabecera-borde" aria-hidden="true">
      <div class="perfil-cabecera perfil-cabecera--sin-portada contenedor">
        <div class="perfil-esqueleto">
          <span class="perfil-esqueleto__circulo"></span>
          <span class="perfil-esqueleto__lineas"><span style="width: 240px; max-width: 100%; height: 36px"></span><span style="width: 320px; max-width: 100%; height: 16px"></span></span>
        </div>
      </div>
    </div>
    <p class="solo-lectores" role="status">Cargando perfil…</p>`;
}

// ---------------------------------------------------------
// Arranque
// ---------------------------------------------------------
montarLayout('');
cargarPerfil();
