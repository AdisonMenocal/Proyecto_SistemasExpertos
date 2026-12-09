// Sesión del usuario guardada en el navegador (token + datos del usuario)

function guardarSesion(token, usuario) {
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

// M10: después de editar el perfil se actualizan los datos sin tocar el token
function actualizarUsuarioGuardado(usuario) {
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

function obtenerToken() {
    return localStorage.getItem(CLAVE_TOKEN);
}

// el usuario conectado (Usuario 4.1 del contrato) o null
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
