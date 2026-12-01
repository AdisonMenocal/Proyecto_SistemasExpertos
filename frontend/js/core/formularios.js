// =========================================================
// Ayudantes para formularios con el componente «Input» del Figma.
//
// HTML esperado de cada campo:
//   <div class="campo">
//     <label class="campo__etiqueta" for="correo">Correo electrónico</label>
//     <input class="campo__control" id="correo" name="correo" type="email" aria-describedby="correo-ayuda">
//     <p class="campo__ayuda" id="correo-ayuda">Usaremos tu correo solo para iniciar sesión.</p>
//   </div>
// =========================================================

/** Marca un campo con error y muestra el mensaje en rojo debajo */
export function marcarErrorCampo(control, mensaje) {
  const campo = control.closest('.campo');
  if (!campo) return;
  limpiarErrorCampo(control);

  const error = document.createElement('p');
  error.className = 'campo__error';
  error.id = `${control.id || control.name}-error`;
  error.textContent = mensaje;          // textContent: nunca se interpreta como HTML
  campo.append(error);

  campo.classList.add('campo--error');
  control.setAttribute('aria-invalid', 'true');
  control.setAttribute('aria-describedby', error.id);
}

/** Quita el error de un campo y devuelve su texto de ayuda */
export function limpiarErrorCampo(control) {
  const campo = control.closest('.campo');
  if (!campo) return;
  campo.classList.remove('campo--error');
  campo.querySelector('.campo__error')?.remove();
  control.removeAttribute('aria-invalid');
  const ayuda = campo.querySelector('.campo__ayuda');
  if (ayuda && ayuda.id) control.setAttribute('aria-describedby', ayuda.id);
  else control.removeAttribute('aria-describedby');
}

/** Quita todos los errores de un formulario */
export function limpiarErrores(formulario) {
  formulario.querySelectorAll('.campo__control').forEach(limpiarErrorCampo);
}

/**
 * Pinta los errores que devuelve la API en un 400 VALIDACION:
 *   error.campos = { titulo: 'Mínimo 5 caracteres', contenido: '...' }
 * Busca cada campo por su atributo name. Pone el foco en el primero con error.
 * Devuelve true si pintó al menos un error.
 */
export function mostrarErroresDeValidacion(formulario, campos = {}) {
  limpiarErrores(formulario);
  let primero = null;
  for (const [nombre, mensaje] of Object.entries(campos)) {
    const control = formulario.querySelector(`[name="${CSS.escape(nombre)}"]`);
    if (!control) continue;
    marcarErrorCampo(control, mensaje);
    primero = primero || control;
  }
  primero?.focus();
  return Boolean(primero);
}

/** Al escribir en un campo con error, el error se quita solo */
export function limpiarAlEscribir(formulario) {
  formulario.addEventListener('input', (evento) => {
    if (evento.target.classList?.contains('campo__control')) limpiarErrorCampo(evento.target);
  });
}
