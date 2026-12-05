
import { apiRequest } from "../api/api-client.js";
import { getToken } from "../session/session.js";

function obtenerEncabezadosAutenticacion() {
    const token = getToken();

    return {
        Authorization: `Bearer ${token}`
    };
}

/* Consultar el blog del autor */
export async function obtenerMiBlog() {
    return await apiRequest("/me/blog", {
        method: "GET",
        headers: obtenerEncabezadosAutenticacion()
    });
}

/* Crear un nuevo blog */
export async function crearBlog(datosBlog) {
    return await apiRequest("/blogs", {
        method: "POST",
        headers: obtenerEncabezadosAutenticacion(),
        body: JSON.stringify(datosBlog)
    });
}

/* Actualizar un blog existente */
export async function actualizarBlog(id, datosBlog) {
    return await apiRequest(`/blogs/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: obtenerEncabezadosAutenticacion(),
        body: JSON.stringify(datosBlog)
    });
}
