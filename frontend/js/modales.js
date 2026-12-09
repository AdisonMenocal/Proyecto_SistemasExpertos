/*
 * Integrantes: I2 · Luis Ariel Gonzales Lizardo (confirmaciones del panel y la administración)
 *              I1 · Otoniel Francisco Calero Osejo (estados de interfaz)
 *
 * Modales compartidos que reemplazan alert() y confirm(): mensajes de
 * éxito/error y confirmación de acciones (archivar, desactivar...).
 */

const modalMensaje = document.getElementById("modalMensaje");
const modalMensajeIcono = document.getElementById("modalMensajeIcono");
const modalMensajeTitulo = document.getElementById("modalMensajeTitulo");
const modalMensajeTexto = document.getElementById("modalMensajeTexto");

const modalConfirmar = document.getElementById("modalConfirmar");
const modalConfirmarTitulo = document.getElementById("modalConfirmarTitulo");
const modalConfirmarTexto = document.getElementById("modalConfirmarTexto");
const modalConfirmarBoton = document.getElementById("modalConfirmarBoton");

let accionPorConfirmar = null;

const ICONOS_MENSAJE = {
    exito: "bi-check-circle-fill color-success",
    error: "bi-exclamation-circle-fill color-danger",
    info: "bi-info-circle-fill color-primary"
};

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

function mostrarError(titulo, error) {
    mostrarMensaje(titulo, error.message, "error");
}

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

function aceptarConfirmacion() {
    const accion = accionPorConfirmar;
    accionPorConfirmar = null;

    modalConfirmar.addEventListener("hidden.bs.modal", function () {
        if (accion) {
            accion();
        }
    }, { once: true });
    bootstrap.Modal.getOrCreateInstance(modalConfirmar).hide();
}

function cerrarModales() {
    const abiertos = document.querySelectorAll(".modal.show");
    for (const modal of abiertos) {
        bootstrap.Modal.getOrCreateInstance(modal).hide();
    }
}
