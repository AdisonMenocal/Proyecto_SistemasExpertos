// Panel del autor (I2) · Perfil · RF-03 · #/panel/perfil
// M10: después de guardar, la foto nueva se ve de inmediato en el navbar (sin cerrar sesión)

const formPerfil = document.getElementById("formPerfil");
const perfilNombre = document.getElementById("perfil-nombre");
const perfilUsername = document.getElementById("perfil-username");
const perfilCorreo = document.getElementById("perfil-correo");
const perfilBiografia = document.getElementById("perfil-biografia");
const perfilAvatar = document.getElementById("perfil-avatar");
const perfilAvatarPrevia = document.getElementById("perfilAvatarPrevia");
const perfilSaludo = document.getElementById("perfilSaludo");
const perfilPublico = document.getElementById("perfilPublico");
const perfilBoton = document.getElementById("perfilBoton");

async function cargarPanelPerfil() {
    formPerfil.reset();
    limpiarErroresDeCampos(formPerfil);
    perfilBoton.disabled = true;

    //primero lo guardado (rápido) y después lo del servidor (GET /auth/me), por si cambió en otro lado
    llenarPerfil(obtenerUsuario());
    try {
        const respuesta = await obtenerUsuarioActualBackend();
        actualizarUsuarioGuardado(respuesta.data);
        llenarPerfil(respuesta.data);
    } catch (error) {
        //sin conexión: se queda con los datos guardados
    }
    perfilBoton.disabled = false;
}

function llenarPerfil(usuario) {
    perfilNombre.value = usuario.nombre;
    perfilUsername.value = usuario.username;
    perfilCorreo.value = usuario.correo;
    perfilBiografia.value = usuario.biografia || "";
    perfilAvatar.value = usuario.avatar || "";
    perfilSaludo.textContent = `Hola, ${usuario.nombre}`;
    perfilPublico.href = `#/autor/${encodeURIComponent(usuario.username)}`;
    pintarContador("perfilContadorBiografia", perfilBiografia.value.length, 300);
    pintarAvatarPerfil();
}

function pintarAvatarPerfil() {
    limpiarErrorAlEscribir(perfilAvatar);
    pintarVistaImagen(perfilAvatarPrevia, perfilAvatar.value, "Sin foto: se usarán tus iniciales", "perfil-avatar-error");
}

function alEscribirBiografia() {
    limpiarErrorAlEscribir(perfilBiografia);
    pintarContador("perfilContadorBiografia", perfilBiografia.value.length, 300);
}

async function guardarPerfil(evento) {
    evento.preventDefault();
    limpiarErroresDeCampos(formPerfil);

    //solo estos tres (CONTRATO.md §7.1): rol, correo, activo… nunca se envían
    const datos = {
        nombre: perfilNombre.value.trim(),
        biografia: perfilBiografia.value.trim(),
        avatar: perfilAvatar.value.trim()
    };

    const campos = {};
    if (datos.nombre.length < 2 || datos.nombre.length > 60) {
        campos.nombre = "El nombre debe tener entre 2 y 60 caracteres";
    }
    if (datos.biografia.length > 300) {
        campos.biografia = "Máximo 300 caracteres";
    }
    if (!esUrlDeImagenValida(datos.avatar)) {
        campos.avatar = "Escribe una URL que empiece con http:// o https:// (máximo 500 caracteres)";
    }
    if (Object.keys(campos).length > 0) {
        mostrarErroresDeCampos("perfil", campos);
        formPerfil.querySelector("[aria-invalid='true']").focus();
        return;
    }

    perfilBoton.disabled = true;
    perfilBoton.textContent = "Guardando…";
    try {
        const respuesta = await actualizarMiPerfilBackend(datos);
        //M10: se guarda el usuario nuevo y se repinta el navbar en este momento
        actualizarUsuarioGuardado(respuesta.data);
        pintarNavbar();
        llenarPerfil(respuesta.data);
        mostrarMensaje("Perfil actualizado", "Tus datos y tu foto ya se ven en el sitio.", "exito");
    } catch (error) {
        if (error.campos) {
            mostrarErroresDeCampos("perfil", error.campos);
        }
        if (error.status !== 401) {
            mostrarMensaje("No se pudo guardar el perfil", error.message, "error");
        }
    }
    perfilBoton.disabled = false;
    perfilBoton.textContent = "Guardar cambios";
}
