
import { requireAuth } from "../../session/auth-guard.js";

import {
    obtenerMiPerfil,
    actualizarMiPerfil
} from "../../services/profile-service.js";

import {
    validateFullName,
    validateImageUrl,
    validateBlogDescription
} from "../../utils/validators.js";

/* ELEMENTOS DEL DOM */

const formulario = document.getElementById("profile-form");

const nombreInput = document.getElementById("nombre");
const usernameInput = document.getElementById("username");
const correoInput = document.getElementById("correo");
const biografiaInput = document.getElementById("biografia");
const avatarInput = document.getElementById("avatar");

const avatarPreview = document.getElementById("avatar-preview");
const contadorBiografia = document.getElementById("bio-counter");

const mensajePerfil = document.getElementById("profile-message");
const botonGuardar = document.getElementById("save-profile");

const enlacePerfilPublico = document.getElementById(
    "public-profile-link"
);

const errorNombre = document.getElementById("nombre-error");
const errorBiografia = document.getElementById("biografia-error");
const errorAvatar = document.getElementById("avatar-error");

/* ESTADO */

const AVATAR_POR_DEFECTO =
    "https://placehold.co/180x180?text=Avatar";

let usuarioActual = null;

/* MENSAJES */

function mostrarMensaje(mensaje, tipo = "success") {
    mensajePerfil.textContent = mensaje;
    mensajePerfil.className = `alert alert-${tipo}`;
}

function ocultarMensaje() {
    mensajePerfil.textContent = "";
    mensajePerfil.className = "alert d-none";
}

/* ESTADO DEL BOTÓN */

function cambiarEstadoBoton(cargando) {
    botonGuardar.disabled = cargando;

    botonGuardar.textContent = cargando
        ? "Guardando..."
        : "Guardar cambios";
}

/* CARGAR DATOS DEL USUARIO */

function mostrarDatosPerfil(usuario) {
    nombreInput.value = usuario.nombre || "";
    usernameInput.value = usuario.username || "";
    correoInput.value = usuario.correo || "";

    biografiaInput.value = usuario.biografia || "";
    avatarInput.value = usuario.avatar || "";

    actualizarContadorBiografia();
    actualizarVistaPreviaAvatar();

    actualizarEnlacePerfilPublico(usuario.username);
}

/* CONTADOR DE BIOGRAFÍA */

function actualizarContadorBiografia() {
    const cantidad = biografiaInput.value.length;

    contadorBiografia.textContent = `${cantidad}/300`;
}

/* VISTA PREVIA DEL AVATAR */

function actualizarVistaPreviaAvatar() {
    const url = avatarInput.value.trim();

    if (!url || !validateImageUrl(url)) {
        avatarPreview.src = AVATAR_POR_DEFECTO;
        return;
    }

    avatarPreview.src = url;
}

/* Manejar errores al cargar la imagen */

avatarPreview.addEventListener("error", () => {
    avatarPreview.src = AVATAR_POR_DEFECTO;
});

/* ENLACE AL PERFIL PÚBLICO */

function actualizarEnlacePerfilPublico(username) {

    if (!username) {
        enlacePerfilPublico.removeAttribute("href");
        enlacePerfilPublico.classList.add("disabled");
        enlacePerfilPublico.setAttribute("aria-disabled", "true");
        return;
    }

    const rutaPerfil = `../../autor.html?username=${encodeURIComponent(username)}`;

    enlacePerfilPublico.href = rutaPerfil;

    enlacePerfilPublico.classList.remove("disabled");
    enlacePerfilPublico.removeAttribute("aria-disabled");
}

/* CARGAR PERFIL DESDE LA API */

async function cargarPerfil() {
    try {
        mostrarMensaje("Cargando información del perfil...", "info");

        const respuesta = await obtenerMiPerfil();

        usuarioActual = respuesta.data;

        if (!usuarioActual) {
            throw new Error(
                "No se pudieron obtener los datos del usuario."
            );
        }

        mostrarDatosPerfil(usuarioActual);

        ocultarMensaje();

    } catch (error) {
        console.error("Error cargando el perfil:", error);

        mostrarMensaje(
            error.message || "No fue posible cargar tu perfil.",
            "danger"
        );
    }
}

/* VALIDAR FORMULARIO */

function validarFormulario() {

    formulario.classList.add("was-validated");

    /* Nombre */

    nombreInput.setCustomValidity(
        validateFullName(nombreInput.value) &&
        nombreInput.value.trim().length <= 60
            ? ""
            : "El nombre debe tener entre 2 y 60 caracteres."
    );

    /* Biografía */

    biografiaInput.setCustomValidity(
        validateBlogDescription(biografiaInput.value)
            ? ""
            : "La biografía no puede superar los 300 caracteres."
    );

    /* Avatar */

    avatarInput.setCustomValidity(
        validateImageUrl(avatarInput.value)
            ? ""
            : "Introduce una URL HTTP o HTTPS válida de máximo 500 caracteres."
    );

    return formulario.checkValidity();
}

/* LIMPIAR ERRORES DE VALIDACIÓN */

function limpiarErroresValidacion() {
    nombreInput.setCustomValidity("");
    biografiaInput.setCustomValidity("");
    avatarInput.setCustomValidity("");

    errorNombre.textContent = "";
    errorBiografia.textContent = "";
    errorAvatar.textContent = "";

    formulario.classList.remove("was-validated");
}

/* MOSTRAR ERRORES DEL SERVIDOR */

function mostrarErroresServidor(campos) {

    const camposFormulario = {
        nombre: {
            input: nombreInput,
            error: errorNombre
        },

        biografia: {
            input: biografiaInput,
            error: errorBiografia
        },

        avatar: {
            input: avatarInput,
            error: errorAvatar
        }
    };

    Object.entries(campos).forEach(([campo, mensaje]) => {

        const elemento = camposFormulario[campo];

        if (!elemento) return;

        elemento.input.setCustomValidity(mensaje);
        elemento.error.textContent = mensaje;
    });

    formulario.classList.add("was-validated");
}

/* ACTUALIZAR NOMBRE EN LA NAVBAR */

function actualizarNombreNavbar(nombre) {
    const saludo = document.querySelector("[data-greeting]");

    if (saludo) {
        saludo.textContent = `Hola, ${nombre}`;
    }
}

/* GUARDAR CAMBIOS DEL PERFIL */

async function guardarPerfil(evento) {
    evento.preventDefault();

    ocultarMensaje();
    limpiarErroresValidacion();

    if (!validarFormulario()) {

        mostrarMensaje(
            "Revisa los campos del formulario antes de continuar.",
            "warning"
        );

        return;
    }

    /* Construir únicamente los campos permitidos */

    const datosPerfil = {
        nombre: nombreInput.value.trim(),
        biografia: biografiaInput.value.trim(),
        avatar: avatarInput.value.trim()
    };

    cambiarEstadoBoton(true);

    try {

        const respuesta = await actualizarMiPerfil(datosPerfil);

        usuarioActual = respuesta.data;

        if (!usuarioActual) {
            throw new Error(
                "El servidor no devolvió los datos actualizados."
            );
        }

        /* Actualizar información mostrada */

        mostrarDatosPerfil(usuarioActual);

        /* Actualizar saludo de la navbar */

        actualizarNombreNavbar(usuarioActual.nombre);

        /* Limpiar validaciones */

        limpiarErroresValidacion();

        mostrarMensaje(
            respuesta.mensaje ||
            "Tu perfil se actualizó correctamente.",
            "success"
        );

    } catch (error) {

        console.error("Error actualizando el perfil:", error);

        if (error.campos) {
            mostrarErroresServidor(error.campos);
        }

        mostrarMensaje(
            error.message || "No fue posible actualizar tu perfil.",
            "danger"
        );

    } finally {
        cambiarEstadoBoton(false);
    }
}

/* EVENTOS */

/* Contador de biografía */

biografiaInput.addEventListener("input", () => {
    actualizarContadorBiografia();

    biografiaInput.setCustomValidity("");
});

/* Vista previa del avatar */

avatarInput.addEventListener("input", () => {
    actualizarVistaPreviaAvatar();

    avatarInput.setCustomValidity("");
});

/* Limpiar error del nombre al escribir */

nombreInput.addEventListener("input", () => {
    nombreInput.setCustomValidity("");
});

/* Enviar formulario */

formulario.addEventListener("submit", guardarPerfil);

/* Inicializar perfil */

async function inicializarPerfil() {

    try {

        const usuario = await requireAuth("autor");

        if (!usuario) return;

        await cargarPerfil();

    } catch (error) {

        console.error("Error inicializando el perfil:", error);

        mostrarMensaje(
            error.message || "No fue posible inicializar el perfil.",
            "danger"
        );
    }
}

inicializarPerfil();
