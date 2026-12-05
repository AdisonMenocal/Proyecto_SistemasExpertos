// =========================================================
// Página de detalle del artículo: articulo.html?slug=<slug>
//
// Patrón: carga → pedir → pintar / «no encontrado» / error con reintento.
// SEGURIDAD: el contenido del artículo se inserta SIEMPRE como texto (textContent),
// nunca como HTML. Así nadie puede inyectar código desde un artículo (RNF-04).
// =========================================================

import { obtenerPublicacion } from '../core/api.js';
import { mostrarError, estadoUI, escaparHTML, formatearFecha } from '../core/ui.js';
import { avatar, tag } from '../core/componentes.js';
import { urlSegura, minutosDeLectura, leerParametro } from '../core/utils.js';
import { montarLayout } from '../core/layout.js';
import { RUTAS } from '../core/rutas.js';
import { iniciarReacciones } from './reacciones.js';
import { iniciarComentarios } from '../comments/comentarios.js';
import { iniciarMasDelBlog } from './mas-del-blog.js';

const NOMBRE_SITIO = 'Blog de Expertos';
const lugar = document.getElementById('articulo');

// ---------------------------------------------------------
// Cargar
// ---------------------------------------------------------
async function cargarArticulo() {
  const slug = (leerParametro('slug') || '').trim();
  if (!slug) {                     // articulo.html sin ?slug= → igual que un 404
    mostrarNoEncontrado();
    return;
  }

  // 1. Carga
  lugar.innerHTML = htmlEsqueleto();
  lugar.setAttribute('aria-busy', 'true');

  try {
    // 2. Pedir
    const { data: publicacion } = await obtenerPublicacion(slug);
    // 3. Pintar
    pintarArticulo(publicacion);
    // 4. Interacciones: se piden aparte, con el id del artículo (CONTRATO §8.5)
    iniciarReacciones(document.getElementById('reacciones'), publicacion.id);
    iniciarComentarios(document.getElementById('comentarios'), publicacion.id);
    iniciarMasDelBlog(document.getElementById('mas-del-blog'), publicacion);
  } catch (error) {
    // 404: no existe, o es un borrador / está archivado (el visitante no debe verlo)
    if (error && error.status === 404) mostrarNoEncontrado();
    else mostrarError(lugar, error, cargarArticulo);   // 5. Error con «Reintentar»
  } finally {
    lugar.removeAttribute('aria-busy');
  }
}

// ---------------------------------------------------------
// Pintar el artículo
// ---------------------------------------------------------
function pintarArticulo(publicacion) {
  const { id, titulo, contenido, portada, fechaPublicacion, etiquetas = [], categoria, autor = {}, blog } = publicacion;
  const urlPortada = urlSegura(portada);
  const minutos = minutosDeLectura(contenido);

  // Encabezado: todo lo que viene del usuario pasa por escaparHTML
  lugar.innerHTML = `
    <article class="articulo" data-publicacion-id="${escaparHTML(id)}">
      <nav class="migas d-none d-md-block" aria-label="Estás en">
        <ol>
          <li><a href="${RUTAS.inicio}">Inicio</a></li>
          ${blog ? `<li><a href="${escaparHTML(RUTAS.blog(blog.slug))}">${escaparHTML(blog.nombre)}</a></li>` : ''}
          ${categoria ? `<li><a href="${escaparHTML(RUTAS.categoria(categoria.slug))}">${escaparHTML(categoria.nombre)}</a></li>` : ''}
        </ol>
      </nav>

      ${categoria ? `<a class="articulo__categoria" href="${escaparHTML(RUTAS.categoria(categoria.slug))}">${escaparHTML(categoria.nombre)}</a>` : ''}

      <h1 class="articulo__titulo">${escaparHTML(titulo)}</h1>

      <div class="articulo__autor">
        <a href="${escaparHTML(RUTAS.autor(autor.username))}" tabindex="-1" aria-hidden="true">${avatar(autor, 'md')}</a>
        <div class="articulo__autor-datos">
          <a class="articulo__autor-nombre" href="${escaparHTML(RUTAS.autor(autor.username))}">${escaparHTML(autor.nombre)}</a>
          <span class="articulo__meta">
            ${fechaPublicacion ? `<time datetime="${escaparHTML(fechaPublicacion)}">${formatearFecha(fechaPublicacion)}</time> · ` : ''}${minutos} min<span class="d-none d-md-inline"> de lectura</span>
          </span>
        </div>
      </div>

      <div class="articulo__portada">
        ${urlPortada ? `<img src="${urlPortada}" alt="Portada de «${escaparHTML(titulo)}»" data-respaldo>` : ''}
      </div>

      <div class="articulo__contenido"></div>

      ${etiquetas.length ? `
        <ul class="articulo__etiquetas" aria-label="Etiquetas">
          ${etiquetas.map((e) => `<li>${tag(`#${e}`, RUTAS.etiqueta(e))}</li>`).join('')}
        </ul>` : ''}
    </article>`;

  // Contenido: SIEMPRE como texto. Cada línea en blanco separa un párrafo;
  // los saltos de línea simples se respetan con CSS (white-space: pre-line).
  const zonaContenido = lugar.querySelector('.articulo__contenido');
  String(contenido ?? '')
    .split(/\r?\n\s*\r?\n/)
    .map((parrafo) => parrafo.trim())
    .filter(Boolean)
    .forEach((parrafo) => {
      const p = document.createElement('p');
      p.textContent = parrafo;              // ← nunca innerHTML
      zonaContenido.append(p);
    });

  // Título de la pestaña del navegador (document.title también es texto, nunca HTML)
  document.title = `${titulo} · ${NOMBRE_SITIO}`;
}

// ---------------------------------------------------------
// «Artículo no encontrado» (404)
// ---------------------------------------------------------
function mostrarNoEncontrado() {
  document.title = `Artículo no encontrado · ${NOMBRE_SITIO}`;
  lugar.replaceChildren(estadoUI({
    tipo: 'vacio',
    mensaje: 'Artículo no encontrado',
    accion: { texto: 'Volver al inicio', href: RUTAS.inicio },
  }));
}

// ---------------------------------------------------------
// Esqueleto mientras carga
// ---------------------------------------------------------
function htmlEsqueleto() {
  return `
    <div class="esqueleto" aria-hidden="true">
      <span class="esqueleto__bloque" style="width: 18%; height: 16px"></span>
      <span class="esqueleto__bloque" style="width: 90%; height: 48px"></span>
      <span class="esqueleto__bloque" style="width: 40%; height: 40px"></span>
      <div class="esqueleto__portada"></div>
      <span class="esqueleto__bloque" style="width: 85%; height: 18px"></span>
      <span class="esqueleto__bloque" style="width: 80%; height: 18px"></span>
    </div>
    <p class="solo-lectores" role="status">Cargando artículo…</p>`;
}

// ---------------------------------------------------------
// Arranque
// ---------------------------------------------------------
montarLayout('');
cargarArticulo();
