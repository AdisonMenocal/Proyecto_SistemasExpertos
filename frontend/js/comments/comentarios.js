// =========================================================
// Comentarios del detalle del artículo (RF-15, RN-14, RN-15).
// «Comentarios» del Figma: título «Comentarios (3)», caja con el formulario y la lista.
//
//   - Lista: GET /posts/:id/comments → nombre, fecha y texto (SIEMPRE escapado).
//     Vacía → «Sé el primero en comentar». Error → «Reintentar». Más de 20 → «Ver más comentarios».
//   - Formulario: solo con sesión. Sin sesión → «Inicia sesión para comentar» con enlace.
//     Contador hasta 1000 caracteres. Al enviar: deshabilitar, enviar, limpiar, aviso y recargar.
//   - Quien escribió un comentario ve «Eliminar», con confirmación.
// =========================================================

import {
  listarComentarios, comentar, eliminarComentario,
  haySesion, obtenerUsuario, manejarNoAutenticado, rutaLoginConVolver,
} from '../core/api.js';
import { mostrarCarga, mostrarVacio, mostrarError, mostrarAviso, mensajeDeError, escaparHTML, formatearFecha } from '../core/ui.js';
import { avatar } from '../core/componentes.js';
import { marcarErrorCampo, limpiarErrores, mostrarErroresDeValidacion, limpiarAlEscribir } from '../core/formularios.js';
import { RUTAS } from '../core/rutas.js';

const MAX_CARACTERES = 1000;   // CONTRATO §6: texto del comentario de 1 a 1000 caracteres
const POR_PAGINA = 20;         // CONTRATO §7.5: 20 por defecto

/**
 * Pinta la sección de comentarios dentro de `seccion` para la publicación `idPublicacion`.
 * Uso: iniciarComentarios(document.getElementById('comentarios'), publicacion.id)
 */
export function iniciarComentarios(seccion, idPublicacion) {
  seccion.hidden = false;
  seccion.innerHTML = `
    <div class="comentarios">
      <h2 class="comentarios__titulo" id="titulo-comentarios">Comentarios</h2>
      <div class="comentarios__caja" id="caja-comentar"></div>
      <div id="lista-comentarios" aria-live="polite"></div>
      <div class="comentarios__mas" id="mas-comentarios"></div>
    </div>`;
  seccion.setAttribute('aria-labelledby', 'titulo-comentarios');
  seccion.removeAttribute('aria-label');

  const titulo = seccion.querySelector('#titulo-comentarios');
  const caja = seccion.querySelector('#caja-comentar');
  const lugarLista = seccion.querySelector('#lista-comentarios');
  const lugarMas = seccion.querySelector('#mas-comentarios');

  let paginaCargada = 0;
  let totalPaginas = 1;

  // -------------------------------------------------------
  // Formulario (con sesión) o invitación (sin sesión)
  // -------------------------------------------------------
  function pintarCaja() {
    if (!haySesion()) {
      caja.innerHTML = `
        <p class="comentarios__invitacion">Inicia sesión para comentar</p>
        <a class="boton boton--primario" href="${escaparHTML(rutaLoginConVolver())}">Iniciar sesión</a>`;
      caja.classList.add('comentarios__caja--invitacion');
      return;
    }
    caja.classList.remove('comentarios__caja--invitacion');
    caja.innerHTML = `
      <form class="comentarios__formulario" novalidate>
        <div class="campo">
          <label class="campo__etiqueta" for="texto-comentario">Escribe un comentario</label>
          <textarea class="campo__control comentarios__texto" id="texto-comentario" name="texto" rows="3"
            maxlength="${MAX_CARACTERES}" placeholder="Comparte tu opinión…"
            aria-describedby="ayuda-comentario contador-comentario"></textarea>
          <div class="comentarios__pie-campo">
            <p class="campo__ayuda" id="ayuda-comentario">Sé respetuoso. Máximo ${MAX_CARACTERES} caracteres.</p>
            <p class="comentarios__contador" id="contador-comentario">0 / ${MAX_CARACTERES}</p>
          </div>
        </div>
        <div class="comentarios__acciones">
          <button type="submit" class="boton boton--primario">Publicar comentario</button>
        </div>
      </form>`;

    const formulario = caja.querySelector('form');
    const campo = formulario.querySelector('textarea');
    const contador = formulario.querySelector('#contador-comentario');
    const boton = formulario.querySelector('button[type="submit"]');

    const actualizarContador = () => {
      const largo = campo.value.length;
      contador.textContent = `${largo} / ${MAX_CARACTERES}`;
      contador.classList.toggle('comentarios__contador--limite', largo >= MAX_CARACTERES);
    };
    campo.addEventListener('input', actualizarContador);
    limpiarAlEscribir(formulario);

    formulario.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limpiarErrores(formulario);
      const texto = campo.value.trim();
      if (!texto) {
        marcarErrorCampo(campo, 'El comentario no puede estar vacío');
        campo.focus();
        return;
      }

      // Deshabilitar mientras se envía
      campo.disabled = true;
      boton.disabled = true;
      boton.textContent = 'Publicando…';
      try {
        await comentar(idPublicacion, texto);
        campo.value = '';
        actualizarContador();
        mostrarAviso('exito', 'Comentario publicado');
        await cargarLista();                         // aparece al instante, arriba (el más reciente primero)
      } catch (error) {
        if (manejarNoAutenticado(error)) return;    // sesión vencida → al login
        if (error && error.status === 400 && error.campos) mostrarErroresDeValidacion(formulario, error.campos);
        else mostrarAviso('error', mensajeDeError(error));
      } finally {
        campo.disabled = false;
        boton.disabled = false;
        boton.textContent = 'Publicar comentario';
      }
    });
  }

  // -------------------------------------------------------
  // Lista (página 1 al cargar; «Ver más» agrega las siguientes)
  // -------------------------------------------------------
  async function cargarLista() {
    mostrarCarga(lugarLista, 'Cargando comentarios…');
    lugarMas.innerHTML = '';
    try {
      const { data = [], paginacion = {} } = await listarComentarios(idPublicacion, { pagina: 1, limite: POR_PAGINA });
      paginaCargada = 1;
      totalPaginas = paginacion.totalPaginas || 1;
      pintarTitulo(paginacion.total ?? data.length);
      if (data.length === 0) {
        mostrarVacio(lugarLista, 'Sé el primero en comentar');
        return;
      }
      lugarLista.innerHTML = `<ul class="comentarios__lista">${data.map(htmlComentario).join('')}</ul>`;
      pintarVerMas();
    } catch (error) {
      pintarTitulo(null);
      mostrarError(lugarLista, error, cargarLista);
    }
  }

  async function cargarMas(boton) {
    boton.disabled = true;
    boton.textContent = 'Cargando…';
    try {
      const { data = [], paginacion = {} } = await listarComentarios(idPublicacion, { pagina: paginaCargada + 1, limite: POR_PAGINA });
      paginaCargada += 1;
      totalPaginas = paginacion.totalPaginas || totalPaginas;
      pintarTitulo(paginacion.total);
      const ya = new Set([...lugarLista.querySelectorAll('[data-comentario-id]')].map((li) => li.dataset.comentarioId));
      lugarLista.querySelector('.comentarios__lista')
        ?.insertAdjacentHTML('beforeend', data.filter((c) => !ya.has(String(c.id))).map(htmlComentario).join(''));
      pintarVerMas();
    } catch (error) {
      mostrarAviso('error', mensajeDeError(error));
      boton.disabled = false;
      boton.textContent = 'Ver más comentarios';
    }
  }

  function pintarVerMas() {
    lugarMas.innerHTML = paginaCargada < totalPaginas
      ? '<button type="button" class="boton boton--secundario">Ver más comentarios</button>'
      : '';
  }

  function pintarTitulo(total) {
    titulo.textContent = Number.isFinite(total) ? `Comentarios (${total})` : 'Comentarios';
  }

  /** Un comentario. TODO lo que escribió el usuario pasa por escaparHTML. */
  function htmlComentario(comentario) {
    const { id, texto, creadoEn, autor = {} } = comentario;
    const usuario = obtenerUsuario();
    const esMio = Boolean(usuario && autor.username && usuario.username === autor.username);
    const enlaceAutor = escaparHTML(RUTAS.autor(autor.username || ''));
    return `
      <li class="comentario" data-comentario-id="${escaparHTML(id)}">
        <a href="${enlaceAutor}" tabindex="-1" aria-hidden="true">${avatar(autor, 'md')}</a>
        <div class="comentario__cuerpo">
          <div class="comentario__cabecera">
            <a class="comentario__nombre" href="${enlaceAutor}">${escaparHTML(autor.nombre || 'Usuario')}</a>
            ${creadoEn ? `<time class="comentario__fecha" datetime="${escaparHTML(creadoEn)}" title="${escaparHTML(formatearFecha(creadoEn))}">${escaparHTML(fechaRelativa(creadoEn))}</time>` : ''}
          </div>
          <p class="comentario__texto">${escaparHTML(texto)}</p>
          ${esMio ? `
            <div class="comentario__acciones">
              <button type="button" class="comentario__eliminar" data-accion="eliminar">Eliminar</button>
            </div>` : ''}
        </div>
      </li>`;
  }

  // -------------------------------------------------------
  // Eliminar mi comentario (con confirmación en el mismo lugar)
  // -------------------------------------------------------
  seccion.addEventListener('click', async (evento) => {
    const boton = evento.target.closest('button');
    if (!boton) return;

    if (lugarMas.contains(boton)) { cargarMas(boton); return; }

    const item = boton.closest('[data-comentario-id]');
    if (!item) return;
    const acciones = item.querySelector('.comentario__acciones');

    if (boton.dataset.accion === 'eliminar') {
      acciones.innerHTML = `
        <span class="comentario__pregunta" role="alert">¿Eliminar este comentario? No se puede deshacer.</span>
        <button type="button" class="boton boton--peligro boton--chico" data-accion="confirmar">Eliminar</button>
        <button type="button" class="boton boton--secundario boton--chico" data-accion="cancelar">Cancelar</button>`;
      acciones.querySelector('[data-accion="cancelar"]').focus();
      return;
    }

    if (boton.dataset.accion === 'cancelar') {
      acciones.innerHTML = '<button type="button" class="comentario__eliminar" data-accion="eliminar">Eliminar</button>';
      acciones.querySelector('button').focus();
      return;
    }

    if (boton.dataset.accion === 'confirmar') {
      acciones.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      boton.textContent = 'Eliminando…';
      try {
        await eliminarComentario(item.dataset.comentarioId);
        mostrarAviso('exito', 'Comentario eliminado');
        await cargarLista();
      } catch (error) {
        if (manejarNoAutenticado(error)) return;
        if (error && error.status === 404) { await cargarLista(); return; }   // ya no existía
        mostrarAviso('error', mensajeDeError(error));
        acciones.innerHTML = '<button type="button" class="comentario__eliminar" data-accion="eliminar">Eliminar</button>';
      }
    }
  });

  pintarCaja();
  cargarLista();
}

/** '2026-11-12T22:30:00Z' → 'ahora', 'hace 5 min', 'hace 2 h', 'ayer', 'hace 3 días' o '12 nov 2026' */
function fechaRelativa(fechaISO) {
  const fecha = new Date(fechaISO);
  if (Number.isNaN(fecha.getTime())) return '';
  const minutos = Math.floor((Date.now() - fecha.getTime()) / 60000);
  if (minutos < 1) return 'ahora';
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} días`;
  return formatearFecha(fechaISO);
}
