/*
 * Integrante: I1 · Otoniel Francisco Calero Osejo
 *
 * Arranque de la página única: refresca el usuario con sesión
 * (GET /auth/me) y muestra la sección según la dirección.
 */

async function iniciarApp() {
    if (haySesion()) {
        try {
            const respuesta = await obtenerUsuarioActualBackend();
            actualizarUsuarioGuardado(respuesta.data);
        } catch (error) {
        }
    }

    pintarNavbar();

    window.addEventListener("hashchange", navegar);
    window.addEventListener("storage", pintarNavbar);

    if (location.hash === "" || location.hash === "#") {
        location.replace("#/");
    } else {
        navegar();
    }
}

iniciarApp();
