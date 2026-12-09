// Arranque de la página única: se carga al final, después de todos los scripts

async function iniciarApp() {
    //M10: si hay sesión, se refrescan los datos del usuario (foto, nombre, rol) con GET /auth/me
    if (haySesion()) {
        try {
            const respuesta = await obtenerUsuarioActualBackend();
            actualizarUsuarioGuardado(respuesta.data);
        } catch (error) {
            //401: sesionVencida() ya cerró la sesión · sin conexión: se usan los datos guardados
        }
    }

    pintarNavbar();

    window.addEventListener("hashchange", navegar);
    //si la sesión cambia en otra pestaña, el navbar se actualiza solo
    window.addEventListener("storage", pintarNavbar);

    //sin dirección → inicio (replace: no deja una entrada vacía en el historial)
    if (location.hash === "" || location.hash === "#") {
        location.replace("#/");
    } else {
        navegar();
    }
}

iniciarApp();
