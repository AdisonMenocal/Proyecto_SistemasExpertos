
import { apiRequest } from "../api/api-client.js";
import { getToken } from "../session/session.js";

const ADMIN = "/admin";

// FUNCIÓN BASE PARA PETICIONES ADMINISTRATIVAS

function solicitar(ruta, opciones = {}) {
    const token = getToken();

    if (!token) {
        const error = new Error("No hay una sesión activa.");
        error.status = 401;
        throw error;
    }

    return apiRequest(ruta, {
        ...opciones,
        headers: {
            Authorization: `Bearer ${token}`,
            ...(opciones.headers || {})
        }
    });
}

// ESTADÍSTICAS

export function obtenerEstadisticasAdmin() {
    return solicitar(`${ADMIN}/stats`);
}

// USUARIOS

export function obtenerUsuarios({
    buscar = "",
    pagina = 1,
    limite = 20
} = {}) {
    const params = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite)
    });

    if (buscar.trim()) {
        params.set("buscar", buscar.trim());
    }

    return solicitar(`${ADMIN}/users?${params.toString()}`);
}

export function actualizarUsuario(id, datos) {
    return solicitar(`${ADMIN}/users/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(datos)
    });
}

// BLOGS

export function obtenerBlogs({ pagina = 1, limite = 20 } = {}) {
    const params = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite)
    });

    return solicitar(`${ADMIN}/blogs?${params.toString()}`);
}

export function cambiarEstadoBlog(id, activo) {
    return solicitar(`${ADMIN}/blogs/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ activo })
    });
}

// CATEGORÍAS

export function obtenerCategoriasAdmin() {
    return solicitar(`${ADMIN}/categories`);
}

export function crearCategoria(datos) {
    return solicitar(`${ADMIN}/categories`, {
        method: "POST",
        body: JSON.stringify(datos)
    });
}

export function actualizarCategoria(id, datos) {
    return solicitar(`${ADMIN}/categories/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(datos)
    });
}

export function desactivarCategoria(id) {
    return solicitar(`${ADMIN}/categories/${encodeURIComponent(id)}`, {
        method: "DELETE"
    });
}

// PUBLICACIONES

export function obtenerPublicacionesAdmin({
    estado = "",
    pagina = 1,
    limite = 20
} = {}) {
    const params = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite)
    });

    if (estado) {
        params.set("estado", estado);
    }

    return solicitar(`${ADMIN}/posts?${params.toString()}`);
}

export function cambiarVisibilidadPublicacion(id, ocultoPorAdmin) {
    return solicitar(`${ADMIN}/posts/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ ocultoPorAdmin })
    });
}

// COMENTARIOS

export function obtenerComentariosAdmin({
    estado = "",
    pagina = 1,
    limite = 20
} = {}) {
    const params = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite)
    });

    if (estado) {
        params.set("estado", estado);
    }

    return solicitar(`${ADMIN}/comments?${params.toString()}`);
}

export function cambiarEstadoComentario(id, estado) {
    return solicitar(`/comments/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ estado })
    });
}
