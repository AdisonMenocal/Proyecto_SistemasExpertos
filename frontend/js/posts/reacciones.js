// =========================================================
// Botón «me gusta» del detalle del artículo (RF-16, RN-13).
// «Reacciones» del Figma: «¿Te sirvió?» + botón «♥ Me gusta · 24».
//   - Al cargar: GET /posts/:id/reactions → total y si YO ya di «me gusta».
//   - Clic sin sesión → al login. Con sesión → POST (alterna) y se repinta con la respuesta.
//   - El botón se deshabilita mientras espera.
// Los botones «Útil» y «Me encanta» del Figma quedaron fuera del alcance (CONTRATO §11, punto 9).
// =========================================================

import { obtenerReacciones, alternarMeGusta, haySesion, irAlLogin, manejarNoAutenticado } from '../core/api.js';
import { mostrarAviso, mensajeDeError } from '../core/ui.js';

/**
 * Pinta el bloque de reacciones dentro de `seccion` para la publicación `idPublicacion`.
 * Uso: iniciarReacciones(document.getElementById('reacciones'), publicacion.id)
 */
export function iniciarReacciones(seccion, idPublicacion) {
  let estado = null;   // { totalMeGusta, meGusta }

  seccion.hidden = false;
  seccion.innerHTML = `
    <div class="reacciones">
      <p class="reacciones__pregunta">¿Te sirvió?</p>
      <div class="reacciones__zona" aria-live="polite"></div>
    </div>`;
  const zona = seccion.querySelector('.reacciones__zona');

  async function cargar() {
    zona.innerHTML = `<button type="button" class="boton boton--secundario reacciones__boton" disabled aria-busy="true">
      <span aria-hidden="true">♡</span> Me gusta</button>`;
    try {
      const { data } = await obtenerReacciones(idPublicacion);
      estado = data;
      pintar();
    } catch (error) {
      zona.innerHTML = `
        <span class="reacciones__error">No se pudieron cargar los «me gusta».</span>
        <button type="button" class="boton boton--fantasma reacciones__reintentar">Reintentar</button>`;
      zona.querySelector('.reacciones__reintentar').addEventListener('click', cargar);
    }
  }

  function pintar(ocupado = false) {
    const { totalMeGusta = 0, meGusta = false } = estado || {};
    zona.innerHTML = `
      <button type="button"
        class="boton ${meGusta ? 'boton--primario' : 'boton--secundario'} reacciones__boton"
        aria-pressed="${meGusta}" ${ocupado ? 'disabled aria-busy="true"' : ''}
        aria-label="Me gusta. ${totalMeGusta} ${totalMeGusta === 1 ? 'persona' : 'personas'}${meGusta ? ', contándote a ti' : ''}">
        <span aria-hidden="true">${meGusta ? '♥' : '♡'}</span> Me gusta · ${Number(totalMeGusta) || 0}
      </button>`;
    zona.querySelector('.reacciones__boton').addEventListener('click', alHacerClic);
  }

  async function alHacerClic() {
    if (!haySesion()) { irAlLogin(); return; }      // sin sesión → al login (y regresa con ?volver=)
    pintar(true);                                    // deshabilitado mientras espera
    try {
      const { data } = await alternarMeGusta(idPublicacion);
      estado = data;                                 // se repinta con lo que dice el servidor
      pintar();
      zona.querySelector('.reacciones__boton').focus();
    } catch (error) {
      if (manejarNoAutenticado(error)) return;      // sesión vencida → al login
      mostrarAviso('error', mensajeDeError(error));
      pintar();
    }
  }

  cargar();
}
