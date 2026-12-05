// =========================================================
// «Más de <blog>» al final del detalle del artículo («Más del blog» del Figma).
// Hasta 3 publicaciones del mismo blog, sin repetir la que se está leyendo.
//   GET /api/posts?blog=<slug>&limite=4  → se quita la actual y se toman 3.
// Es contenido secundario: si el blog no tiene otras publicaciones, o si la petición
// falla, la sección simplemente no se muestra (el artículo ya cargó y es lo importante).
// =========================================================

import { listarPublicaciones } from '../core/api.js';
import { escaparHTML } from '../core/ui.js';
import { tarjetaArticulo } from '../core/componentes.js';
import { RUTAS } from '../core/rutas.js';

const CUANTAS = 3;

/**
 * Llena `seccion` con otras publicaciones del blog de `publicacion`.
 * Uso: iniciarMasDelBlog(document.getElementById('mas-del-blog'), publicacion)
 */
export async function iniciarMasDelBlog(seccion, publicacion) {
  const blog = publicacion.blog;
  if (!seccion || !blog || !blog.slug) return;

  try {
    const { data = [] } = await listarPublicaciones({ blog: blog.slug, limite: CUANTAS + 1 });
    const otras = data.filter((p) => p.slug !== publicacion.slug).slice(0, CUANTAS);
    if (otras.length === 0) return;   // nada más que mostrar → la sección sigue oculta

    seccion.innerHTML = `
      <div class="contenedor">
        <h2 class="mas-del-blog__titulo" id="titulo-mas-del-blog">
          Más de <a href="${escaparHTML(RUTAS.blog(blog.slug))}">${escaparHTML(blog.nombre)}</a>
        </h2>
        <div class="row g-4">
          ${otras.map((p) => `<div class="col-12 col-md-6 col-lg-4">${tarjetaArticulo(p)}</div>`).join('')}
        </div>
      </div>`;
    seccion.setAttribute('aria-labelledby', 'titulo-mas-del-blog');
    seccion.hidden = false;
  } catch {
    // Silencioso a propósito: sin esta sección el artículo se sigue leyendo bien.
  }
}
