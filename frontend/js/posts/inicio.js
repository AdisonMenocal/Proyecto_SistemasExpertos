// =========================================================
// Página de Inicio — PÁGINA DE EJEMPLO del patrón de carga:
//   1. mostrar carga  2. pedir datos  3. si no hay datos → vacío
//   4. si hay datos → pintarlos       5. si falla → error con «Reintentar»
//
//  - Destacado: el artículo publicado más reciente
//  - Categorías activas (enlazan a Explorar filtrado)
//  - Artículos recientes: los 6 siguientes
// =========================================================

import { listarPublicaciones, listarCategorias, obtenerUsuario } from '../core/api.js';
import { mostrarCarga, mostrarVacio, mostrarError, mensajeDeError, escaparHTML, formatearFecha } from '../core/ui.js';
import { urlSegura } from '../core/utils.js';
import { tarjetaArticulo, tag } from '../core/componentes.js';
import { montarLayout } from '../core/layout.js';
import { RUTAS } from '../core/rutas.js';

const CANTIDAD_RECIENTES = 6;
const VISIBLES_EN_MOVIL = 2;   // «Inicio (móvil 375)»: 2 tarjetas y «Cargar más»

const lugarDestacado = document.getElementById('destacado');
const lugarCategorias = document.getElementById('lista-categorias');
const lugarRecientes = document.getElementById('grilla-recientes');
const lugarMas = document.getElementById('mas-articulos');

// ---------------------------------------------------------
// Artículos: una sola petición alimenta el destacado y la grilla
// ---------------------------------------------------------
async function cargarArticulos() {
  // 1. Carga
  mostrarDestacado(true);
  lugarDestacado.innerHTML = htmlDestacadoCargando();
  mostrarCarga(lugarRecientes, 'Cargando publicaciones…');
  lugarMas.innerHTML = '';

  try {
    // 2. Pedir datos
    const { data } = await listarPublicaciones({ limite: CANTIDAD_RECIENTES + 1 });

    // 3. Vacío
    if (!data || data.length === 0) {
      mostrarDestacado(false);
      mostrarVacio(lugarRecientes, 'Aún no hay publicaciones.', {
        texto: 'Sé el primero en escribir',
        href: obtenerUsuario() ? RUTAS.editor : RUTAS.registro,
      });
      return;
    }

    // 4. Éxito: pintar
    const [destacado, ...resto] = data;
    lugarDestacado.innerHTML = htmlDestacado(destacado);

    // En móvil el destacado está oculto, así que la grilla empieza por él.
    const recientes = window.matchMedia('(min-width: 992px)').matches ? resto : data;
    // En celular solo se ven las 2 primeras; las demás aparecen con «Cargar más»
    const tarjetas = recientes.slice(0, CANTIDAD_RECIENTES)
      .map((publicacion, i) => {
        const oculta = i >= VISIBLES_EN_MOVIL ? ' tarjeta-oculta-movil' : '';
        return `<div class="col-12 col-md-6 col-lg-4${oculta}">${tarjetaArticulo(publicacion)}</div>`;
      })
      .join('');
    lugarRecientes.innerHTML = tarjetas ? `<div class="row g-3 g-md-4">${tarjetas}</div>` : '';
    pintarBotonMas();
  } catch (error) {
    // 5. Error con «Reintentar» (vuelve a llamar a esta misma función)
    mostrarDestacado(false);
    mostrarError(lugarRecientes, error, cargarArticulos);
  }
}

// ---------------------------------------------------------
// Categorías (mismo patrón, en versión compacta porque es una fila de tags)
// ---------------------------------------------------------
async function cargarCategorias() {
  lugarCategorias.setAttribute('aria-busy', 'true');
  lugarCategorias.innerHTML = [72, 56, 64, 88, 60]
    .map((ancho) => `<span class="tag placeholder-glow" aria-hidden="true"><span class="placeholder" style="width:${ancho}px"></span></span>`)
    .join('');

  try {
    const { data } = await listarCategorias();
    if (!data || data.length === 0) {
      lugarCategorias.closest('section').hidden = true;
      return;
    }
    lugarCategorias.innerHTML = data.map((c) => tag(c.nombre, RUTAS.categoria(c.slug))).join('');
  } catch (error) {
    lugarCategorias.innerHTML = `
      <span class="categorias__aviso" role="alert">
        ${escaparHTML(mensajeDeError(error))} <button type="button" data-reintentar>Reintentar</button>
      </span>`;
    lugarCategorias.querySelector('[data-reintentar]').addEventListener('click', cargarCategorias);
  } finally {
    lugarCategorias.removeAttribute('aria-busy');
  }
}

// ---------------------------------------------------------
// «Cargar más» (solo celular): muestra 2 tarjetas más cada vez;
// cuando ya no quedan, el botón se vuelve «Ver todos los artículos» y lleva a Explorar.
// ---------------------------------------------------------
function pintarBotonMas() {
  const quedan = lugarRecientes.querySelectorAll('.tarjeta-oculta-movil').length;
  lugarMas.innerHTML = quedan > 0
    ? '<button type="button" class="boton boton--secundario" data-cargar-mas>Cargar más</button>'
    : `<a class="boton boton--secundario" href="${RUTAS.explorar}">Ver todos los artículos</a>`;
}

lugarMas.addEventListener('click', (evento) => {
  if (!evento.target.closest('[data-cargar-mas]')) return;
  const siguientes = [...lugarRecientes.querySelectorAll('.tarjeta-oculta-movil')].slice(0, VISIBLES_EN_MOVIL);
  siguientes.forEach((columna) => columna.classList.remove('tarjeta-oculta-movil'));
  pintarBotonMas();
  // Accesibilidad: el foco pasa a la primera tarjeta nueva, para seguir leyendo desde ahí
  siguientes[0]?.querySelector('.tarjeta-articulo__titulo a')?.focus();
});

// ---------------------------------------------------------
// HTML del destacado
// ---------------------------------------------------------
function htmlDestacadoCargando() {
  return `
    <div class="destacado destacado--cargando" aria-hidden="true">
      <div class="destacado__portada"></div>
      <div class="destacado__cuerpo">
        <span class="linea-esqueleto" style="width: 40%"></span>
        <span class="linea-esqueleto" style="width: 90%; height: 22px"></span>
        <span class="linea-esqueleto" style="width: 55%"></span>
      </div>
    </div>`;
}

function htmlDestacado(publicacion) {
  const { titulo, slug, portada, fechaPublicacion, categoria, autor = {} } = publicacion;
  const enlace = escaparHTML(RUTAS.articulo(slug));
  const urlPortada = urlSegura(portada);
  const etiqueta = categoria ? `DESTACADO · ${escaparHTML(categoria.nombre)}` : 'DESTACADO';

  // El listado no trae «contenido»: aquí no se calcula el tiempo de lectura (CONTRATO 11.7).
  return `
    <article class="destacado">
      <a class="destacado__portada" href="${enlace}" tabindex="-1" aria-hidden="true">
        ${urlPortada ? `<img src="${urlPortada}" alt="" data-respaldo>` : ''}
      </a>
      <div class="destacado__cuerpo">
        <span class="texto-label-s color-accent text-uppercase">${etiqueta}</span>
        <h2 class="destacado__titulo texto-h2 mb-0"><a href="${enlace}">${escaparHTML(titulo)}</a></h2>
        <p class="texto-caption color-muted mb-0">
          ${escaparHTML(autor.nombre)} · <time datetime="${escaparHTML(fechaPublicacion)}">${formatearFecha(fechaPublicacion)}</time>
        </p>
      </div>
    </article>`;
}

/** En escritorio muestra u oculta la columna del destacado (en móvil siempre va oculta) */
function mostrarDestacado(visible) {
  lugarDestacado.classList.toggle('d-lg-block', visible);
}

// ---------------------------------------------------------
// Arranque
// ---------------------------------------------------------
montarLayout('inicio');
document.getElementById('boton-escribir').href = obtenerUsuario() ? RUTAS.editor : RUTAS.registro;
cargarArticulos();
cargarCategorias();
