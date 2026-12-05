// =========================================================
// Componentes reutilizables del Design System (página «02 — Components» del Figma).
// Las funciones que devuelven TEXTO ya escapan todo lo que escribe el usuario.
// =========================================================

import { escaparHTML, urlSegura, formatearFecha, obtenerIniciales } from './utils.js';
import { RUTAS } from './rutas.js';

// Imágenes que no cargan (dirección rota, sitio caído…): se quitan para que quede
// el fondo de color del Design System o las iniciales del avatar, nunca el ícono de imagen rota.
// Aplica a toda imagen con el atributo data-respaldo.
document.addEventListener('error', (evento) => {
  const imagen = evento.target;
  if (imagen instanceof HTMLImageElement && imagen.hasAttribute('data-respaldo')) imagen.remove();
}, true);

// ---------------------------------------------------------
// Avatar — foto si hay URL, iniciales si no.  tamano: 'sm' (28) | 'md' (40) | 'lg' (48) | 'xl' (120; 80 en celular)
// ---------------------------------------------------------
export function avatar({ nombre, avatar: foto } = {}, tamano = 'md') {
  const clase = { sm: 'avatar avatar--sm', lg: 'avatar avatar--lg', xl: 'avatar avatar--xl' }[tamano] || 'avatar';
  const url = urlSegura(foto);
  // Las iniciales siempre están debajo; si la foto no carga, se quita y quedan las iniciales
  return `<span class="${clase}" aria-hidden="true">${escaparHTML(obtenerIniciales(nombre))}${
    url ? `<img src="${url}" alt="" loading="lazy" data-respaldo>` : ''}</span>`;
}

// ---------------------------------------------------------
// Tag — categoría o etiqueta clicable
// ---------------------------------------------------------
export function tag(texto, href) {
  return `<a class="tag" href="${escaparHTML(href)}">${escaparHTML(texto)}</a>`;
}

// ---------------------------------------------------------
// Badge / Estado
//   insigniaEstado('borrador' | 'publicado' | 'archivado' | 'oculto' | 'visible')
// ---------------------------------------------------------
const TEXTO_ESTADO = {
  borrador: 'Borrador', publicado: 'Publicado', archivado: 'Archivado', oculto: 'Oculto', visible: 'Visible',
};
export function insigniaEstado(estado) {
  const clave = String(estado || '').toLowerCase();
  const texto = TEXTO_ESTADO[clave] || escaparHTML(estado);
  const clase = TEXTO_ESTADO[clave] ? ` insignia--${clave}` : '';
  return `<span class="insignia${clase}">${texto}</span>`;
}

// ---------------------------------------------------------
// Alert — mensaje fijo dentro de la página
//   alerta('error', 'Correo o contraseña incorrectos')
//   tipo: 'exito' | 'error' | 'info' | 'advertencia'
// ---------------------------------------------------------
export function alerta(tipo, mensaje) {
  const rol = tipo === 'error' || tipo === 'advertencia' ? 'alert' : 'status';
  return `
    <div class="alerta alerta--${escaparHTML(tipo)}" role="${rol}">
      <p class="alerta__mensaje">${escaparHTML(mensaje)}</p>
    </div>`;
}

// ---------------------------------------------------------
// Article Card — tarjeta de artículo (Inicio, Explorar, Blog público, Perfil de autor)
//
//   tarjetaArticulo(publicacion)  →  texto HTML de una tarjeta
//
// Recibe una «Publicación de listado» (CONTRATO 4.6):
//   { titulo, slug, resumen, portada, fechaPublicacion, categoria: { nombre }, autor: { nombre, username, avatar } }
// - Todo el texto pasa por escaparHTML (un título con <etiquetas> se ve como texto).
// - Sin portada, o si la imagen no carga, queda el fondo de color brand-primary-soft.
// - El título enlaza al detalle (por slug); la foto y el nombre del autor, a su perfil.
// ---------------------------------------------------------
export function tarjetaArticulo(publicacion) {
  const { titulo, slug, resumen, portada, fechaPublicacion, categoria, autor = {} } = publicacion;
  const enlaceDetalle = escaparHTML(RUTAS.articulo(slug));
  const urlPortada = urlSegura(portada);

  return `
    <article class="tarjeta-articulo">
      <div class="tarjeta-articulo__portada">
        ${urlPortada ? `<img src="${urlPortada}" alt="Portada de «${escaparHTML(titulo)}»" loading="lazy" data-respaldo>` : ''}
      </div>
      <div class="tarjeta-articulo__contenido">
        ${categoria ? `<span class="tarjeta-articulo__categoria">${escaparHTML(categoria.nombre)}</span>` : ''}
        <h3 class="tarjeta-articulo__titulo"><a href="${enlaceDetalle}">${escaparHTML(titulo)}</a></h3>
        ${resumen ? `<p class="tarjeta-articulo__resumen">${escaparHTML(resumen)}</p>` : ''}
        <div class="autor-linea">
          <a class="autor-linea__enlace" href="${escaparHTML(RUTAS.autor(autor.username))}">
            ${avatar(autor, 'sm')}
            <span class="autor-linea__nombre">${escaparHTML(autor.nombre)}</span>
          </a>
          ${fechaPublicacion ? `<time class="autor-linea__fecha" datetime="${escaparHTML(fechaPublicacion)}">· ${fechaCorta(fechaPublicacion)}</time>` : ''}
        </div>
      </div>
    </article>`;
}

/** «10 nov 2026»; en celular el año se oculta y queda «10 nov» (como el Figma móvil) */
function fechaCorta(fechaISO) {
  const partes = formatearFecha(fechaISO).split(' ');
  if (partes.length !== 3) return formatearFecha(fechaISO);
  return `${partes[0]} ${partes[1]}<span class="d-none d-md-inline"> ${partes[2]}</span>`;
}

// ---------------------------------------------------------
// Paginator — «← Anterior · 1 2 3 · Siguiente →»
//
//   contenedor.innerHTML = paginador(respuesta.paginacion);   // { pagina, totalPaginas } de la API
//   activarPaginador(contenedor, cargarListado);              // una sola vez al iniciar la página
//
// - «Anterior» va deshabilitado en la página 1 y «Siguiente» en la última.
// - Con una sola página no dibuja nada.
// - Con muchas páginas muestra puntos suspensivos: 1 … 4 5 6 … 12
// ---------------------------------------------------------
export function paginador({ pagina = 1, totalPaginas = 1 } = {}) {
  if (!totalPaginas || totalPaginas <= 1) return '';

  const numeros = new Set([1, totalPaginas, pagina - 1, pagina, pagina + 1]);
  const lista = [...numeros].filter((n) => n >= 1 && n <= totalPaginas).sort((a, b) => a - b);

  let botones = '';
  let anterior = 0;
  for (const n of lista) {
    if (n - anterior > 1) botones += '<li><span class="paginador__puntos" aria-hidden="true">…</span></li>';
    const actual = n === pagina;
    botones += `<li><button type="button" class="paginador__numero${actual ? ' activo' : ''}" data-pagina="${n}"
      ${actual ? 'aria-current="page"' : ''} aria-label="Página ${n}">${n}</button></li>`;
    anterior = n;
  }

  return `
    <nav class="paginador" aria-label="Paginación">
      <button type="button" class="paginador__paso" data-pagina="${pagina - 1}" ${pagina <= 1 ? 'disabled' : ''}>← Anterior</button>
      <ul class="paginador__numeros">${botones}</ul>
      <button type="button" class="paginador__paso" data-pagina="${pagina + 1}" ${pagina >= totalPaginas ? 'disabled' : ''}>Siguiente →</button>
    </nav>`;
}

/**
 * Escucha los clics del paginador dentro de `contenedor`. Al elegir una página:
 * cambia SOLO el parámetro ?pagina= de la dirección (los demás filtros se quedan)
 * y llama a alCambiarPagina(numero) para que la página vuelva a pedir el listado.
 * El botón Atrás del navegador se maneja en la página con el evento «popstate».
 */
export function activarPaginador(contenedor, alCambiarPagina) {
  contenedor.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-pagina]');
    if (!boton || boton.disabled || boton.classList.contains('activo')) return;
    const numero = Number(boton.dataset.pagina);

    const parametros = new URLSearchParams(window.location.search);
    if (numero > 1) parametros.set('pagina', numero);
    else parametros.delete('pagina');
    const consulta = parametros.toString();
    window.history.pushState(null, '', `${window.location.pathname}${consulta ? `?${consulta}` : ''}`);

    alCambiarPagina(numero);
  });
}

// ---------------------------------------------------------
// Tag con botón para quitar (filtros activos): «Programación ×»
// ---------------------------------------------------------
export function tagQuitable(texto, dato, etiquetaAccesible) {
  return `<button type="button" class="tag tag--quitable" data-quitar="${escaparHTML(dato)}"
    aria-label="${escaparHTML(etiquetaAccesible || `Quitar filtro ${texto}`)}">${escaparHTML(texto)}<i class="icon-x" aria-hidden="true"></i></button>`;
}

// Los estados (carga/vacío/error) y el aviso flotante viven en ui.js;
// se reexportan aquí para que también se puedan importar desde este archivo.
export { estadoUI, mostrarAviso } from './ui.js';
