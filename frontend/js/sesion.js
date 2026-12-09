/*
 * Integrante: I2 · Luis Ariel Gonzales Lizardo
 *
 * Sesión en el navegador: guardar y leer token y usuario, saber si hay
 * sesión o si es admin, y cerrar sesión.
 */

function guardarSesion(token, usuario) {
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

function actualizarUsuarioGuardado(usuario) {
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

function obtenerToken() {
    return localStorage.getItem(CLAVE_TOKEN);
}

function obtenerUsuario() {
    const texto = localStorage.getItem(CLAVE_USUARIO);
    if (!texto) {
        return null;
    }
    try {
        return JSON.parse(texto);
    } catch (error) {
        return null;
    }
}

function haySesion() {
    if (obtenerToken()) {
        return true;
    }
    return false;
}

function esAdmin() {
    const usuario = obtenerUsuario();
    if (usuario && usuario.rol === "admin") {
        return true;
    }
    return false;
}

function cerrarSesion() {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
}
