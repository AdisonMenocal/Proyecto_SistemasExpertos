
import { apiRequest } from "../api/api-client.js";
import { getToken } from "../session/session.js";

/* Obtener encabezados de autenticación */
function obtenerEncabezadosAutenticacion() {
    const token = getToken();

    return {
        Authorization: `Bearer ${token}`
    };
}

/* Consultar comentarios según la ruta recibida */
export async function obtenerComentarios({
    ruta = "/me/comments",
    estado = "",
    pagina = 1,
    limite = 20
} = {}) {

    const parametros = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite)
    });

    if (estado) {
        parametros.append("estado", estado);
    }

    return await apiRequest(
        `${ruta}?${parametros.toString()}`,
        {
            method: "GET",
            headers: obtenerEncabezadosAutenticacion()
        }
    );
}

/* Ocultar o mostrar un comentario */
export async function cambiarEstadoComentario(
    id,
    estado,
    rutaModeracion = "/comments"
) {

    return await apiRequest(
        `${rutaModeracion}/${encodeURIComponent(id)}/status`,
        {
            method: "PATCH",
            headers: obtenerEncabezadosAutenticacion(),
            body: JSON.stringify({ estado })
        }
    );
}
