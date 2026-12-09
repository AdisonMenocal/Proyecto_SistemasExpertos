// Modales compartidos (M8): reemplazan alert() y confirm()
//   mostrarMensaje('Publicación guardada', 'Tu borrador quedó guardado.', 'exito')
//   confirmarAccion('¿Archivar esta publicación?', function () { archivarPublicacion(id); }, 'Archivar')

const modalMensaje = document.getElementById("modalMensaje");
const modalMensajeIcono = document.getElementById("modalMensajeIcono");
const modalMensajeTitulo = document.getElementById("modalMensajeTitulo");
const modalMensajeTexto = document.getElementById("modalMensajeTexto");

const modalConfirmar = document.getElementById("modalConfirmar");
const modalConfirmarTitulo = document.getElementById("modalConfirmarTitulo");
const modalConfirmarTexto = document.getElementById("modalConfirmarTexto");
const modalConfirmarBoton = document.getElementById("modalConfirmarBoton");

// lo que se hace si la persona acepta la confirmación
let accionPorConfirmar = null;

const ICONOS_MENSAJE = {
    exito: "bi-check-circle-fill color-success",
    error: "bi-exclamation-circle-fill color-danger",
    info: "bi-info-circle-fill color-primary"
};

// tipo: 'exito' | 'error' | 'info'
function mostrarMensaje(titulo, texto, tipo) {
    let icono = ICONOS_MENSAJE.info;
    if (ICONOS_MENSAJE[tipo]) {
        icono = ICONOS_MENSAJE[tipo];
    }
    modalMensajeIcono.className = `bi ${icono} modal-tintero__icono`;
    modalMensajeTitulo.textContent = titulo;
    modalMensajeTexto.textContent = texto;
    bootstrap.Modal.getOrCreateInstance(modalMensaje).show();
}

// error de una acción: muestra el mensaje que mandó la API
function mostrarError(titulo, error) {
    mostrarMensaje(titulo, error.message, "error");
}

// textoBoton (opcional): texto del botón que confirma, p. ej. 'Archivar'
// peligro (opcional): true pinta el botón en rojo (archivar, desactivar)
function confirmarAccion(texto, alAceptar, textoBoton, peligro) {
    accionPorConfirmar = alAceptar;
    modalConfirmarTitulo.textContent = "¿Estás seguro?";
    modalConfirmarTexto.textContent = texto;
    modalConfirmarBoton.textContent = textoBoton || "Aceptar";
    if (peligro) {
        modalConfirmarBoton.className = "boton boton--peligro";
    } else {
        modalConfirmarBoton.className = "boton boton--primario";
    }
    bootstrap.Modal.getOrCreateInstance(modalConfirmar).show();
}

// botón «Aceptar» del modal de confirmación (onclick en index.html)
function aceptarConfirmacion() {
    const accion = accionPorConfirmar;
    accionPorConfirmar = null;

    //la acción corre cuando el modal ya se cerró (así su mensaje no choca con este modal)
    modalConfirmar.addEventListener("hidden.bs.modal", function () {
        if (accion) {
            accion();
        }
    }, { once: true });
    bootstrap.Modal.getOrCreateInstance(modalConfirmar).hide();
}

// cerrar cualquier modal abierto (al cambiar de sección)
function cerrarModales() {
    const abiertos = document.querySelectorAll(".modal.show");
    for (const modal of abiertos) {
        bootstrap.Modal.getOrCreateInstance(modal).hide();
    }
}
