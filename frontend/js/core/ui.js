// =========================================================
// Módulo de interfaz: los estados de cada pantalla (RF-19) y utilidades de texto.
//
//   mostrarCarga(contenedor, 'Cargando publicaciones…')
//   mostrarVacio(contenedor, 'Aún no hay publicaciones.', { texto: 'Escribir', href: 'editor.html' })
//   mostrarError(contenedor, error, () => cargar())     ← botón «Reintentar» que vuelve a cargar
//   mostrarAviso('exito', 'Publicación guardada')       ← aviso flotante de éxito o error
//   formatearFecha('2026-11-10T15:30:00.000Z')          → '10 nov 2026'
//   escaparHTML(textoDelUsuario)                        → texto seguro para meter en HTML
//
// El patrón completo para usarlas está en el README.
// =========================================================

import { ErrorApi } from './api.js';
import { escaparHTML, formatearFecha, crearElemento } from './utils.js';

export { escaparHTML, formatearFecha };

// ---------------------------------------------------------
// Estado genérico (lo usan las tres funciones de abajo)
// tipo: 'carga' | 'vacio' | 'error'. Devuelve un ELEMENTO.
// ---------------------------------------------------------
export function estadoUI({ tipo, mensaje, accion, alReintentar }) {
  let icono = '';
  let boton = '';

  if (tipo === 'carga') {
    icono = '<span class="spinner-tintero" aria-hidden="true"></span>';
  } else if (tipo === 'vacio') {
    icono = '<i class="icon-file-text estado-ui__icono" aria-hidden="true"></i>';
    if (accion) boton = `<a class="boton boton--secundario" href="${escaparHTML(accion.href)}">${escaparHTML(accion.texto)}</a>`;
  } else {
    icono = '<i class="icon-circle-alert estado-ui__icono" aria-hidden="true"></i>';
    if (alReintentar) boton = '<button type="button" class="boton boton--secundario" data-reintentar>Reintentar</button>';
  }

  const rol = tipo === 'error' ? 'role="alert"' : 'role="status"';
  const elemento = crearElemento(`
    <div class="estado-ui estado-ui--${tipo}" ${rol} ${tipo === 'carga' ? 'aria-busy="true"' : ''}>
      ${icono}
      <p class="estado-ui__mensaje">${escaparHTML(mensaje)}</p>
      ${boton}
    </div>`);

  const botonReintentar = elemento.querySelector('[data-reintentar]');
  if (botonReintentar) {
    botonReintentar.addEventListener('click', () => {
      botonReintentar.disabled = true;   // evita doble clic mientras se vuelve a cargar
      alReintentar();
    });
  }
  return elemento;
}

/** Reemplaza el contenido del contenedor por el indicador de carga */
export function mostrarCarga(contenedor, mensaje = 'Cargando…') {
  contenedor.replaceChildren(estadoUI({ tipo: 'carga', mensaje }));
}

/**
 * Reemplaza el contenido del contenedor por el estado vacío.
 * accion (opcional): { texto, href } → botón para crear lo que falta
 */
export function mostrarVacio(contenedor, mensaje = 'No hay nada que mostrar todavía.', accion) {
  contenedor.replaceChildren(estadoUI({ tipo: 'vacio', mensaje, accion }));
}

/**
 * Reemplaza el contenido del contenedor por el error con botón «Reintentar».
 * error: el ErrorApi que lanzó el cliente (o un texto)
 * alReintentar: la función que vuelve a cargar (la misma que hizo la carga)
 */
export function mostrarError(contenedor, error, alReintentar) {
  contenedor.replaceChildren(estadoUI({ tipo: 'error', mensaje: mensajeDeError(error), alReintentar }));
}

/**
 * Texto claro para mostrar al usuario a partir de cualquier error.
 * - Sin conexión → «No se pudo conectar con el servidor. Intenta de nuevo.»
 * - Error del servidor → el mensaje que manda la API (formato del contrato)
 * - Error de programación → mensaje genérico (el detalle va a la consola)
 */
export function mensajeDeError(error) {
  if (typeof error === 'string') return error;
  if (error instanceof ErrorApi) return error.message;
  console.error(error);
  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}

// ---------------------------------------------------------
// Aviso flotante (toast) de éxito, error, info o advertencia
// ---------------------------------------------------------
export function mostrarAviso(tipo, mensaje, milisegundos = 4000) {
  let zona = document.querySelector('.zona-avisos');
  if (!zona) {
    zona = crearElemento('<div class="zona-avisos" aria-live="polite"></div>');
    document.body.append(zona);
  }
  const aviso = crearElemento(`
    <div class="alerta alerta--${escaparHTML(tipo)}" role="${tipo === 'error' ? 'alert' : 'status'}">
      <p class="alerta__mensaje">${escaparHTML(mensaje)}</p>
      <button type="button" class="alerta__cerrar" aria-label="Cerrar aviso"><i class="icon-x" aria-hidden="true"></i></button>
    </div>`);
  const cerrar = () => aviso.remove();
  aviso.querySelector('.alerta__cerrar').addEventListener('click', cerrar);
  zona.append(aviso);
  if (milisegundos > 0) setTimeout(cerrar, milisegundos);
  return aviso;
}
