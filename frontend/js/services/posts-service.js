
import { apiRequest } from "../api/api-client.js";
import { getToken } from "../session/session.js";

function obtenerEncabezadosAutenticacion() {
    const token = getToken();

    return {
        Authorization: `Bearer ${token}`
    };
}

/* Obtener publicaciones del autor */
export async function obtenerMisPublicaciones({
    estado = "",
    pagina = 1,
    limite = 50
} = {}) {
    const parametros = new URLSearchParams({
        pagina,
        limite
    });

    if (estado) {
        parametros.append("estado", estado);
    }

    return await apiRequest(`/me/posts?${parametros.toString()}`, {
        method: "GET",
        headers: obtenerEncabezadosAutenticacion()
    });
}

/* Obtener una publicación del autor */
export async function obtenerMiPublicacion(id) {
    return await apiRequest(`/me/posts/${id}`, {
        method: "GET",
        headers: obtenerEncabezadosAutenticacion()
    });
}

/* Publicar o despublicar una publicación */
export async function cambiarEstadoPublicacion(id, publicar) {
    return await apiRequest(`/posts/${id}/publish`, {
        method: "PATCH",
        headers: obtenerEncabezadosAutenticacion(),
        body: JSON.stringify({ publicar })
    });
}

/* Archivar una publicación */
export async function archivarPublicacion(id) {
    return await apiRequest(`/posts/${id}`, {
        method: "DELETE",
        headers: obtenerEncabezadosAutenticacion()
    });
}

/* Crear una publicación nueva como borrador */
export async function crearPublicacion(datos) {
    return await apiRequest("/posts", {
        method: "POST",
        headers: obtenerEncabezadosAutenticacion(),
        body: JSON.stringify(datos)
    });
}

/* Actualizar una publicación existente */
export async function actualizarPublicacion(id, datos) {
    return await apiRequest(`/posts/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: obtenerEncabezadosAutenticacion(),
        body: JSON.stringify(datos)
    });
}

/* Obtener estadísticas del autor */
export async function obtenerEstadisticasAutor() {
    return await apiRequest("/me/stats", {
        method: "GET",
        headers: obtenerEncabezadosAutenticacion()
    });
}