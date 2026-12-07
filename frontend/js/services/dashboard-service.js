
import { apiRequest } from "../api/api-client.js";
import { getToken } from "../session/session.js";

function getAuthHeaders() {
    const token = getToken();

    return {
        Authorization: `Bearer ${token}`
    };
}

/* Obtener el blog del autor */
export async function getMyBlog() {
    return await apiRequest("/me/blog", {
        method: "GET",
        headers: getAuthHeaders()
    });
}

/* Obtener estadísticas del dashboard */
export async function getDashboardStats() {
    return await apiRequest("/me/stats", {
        method: "GET",
        headers: getAuthHeaders()
    });
}

/* Obtener los últimos 5 borradores del autor */
export async function getRecentPosts() {
    return await apiRequest("/me/posts?estado=borrador&pagina=1&limite=5", {
        method: "GET",
        headers: getAuthHeaders()
    });
}

/* Obtener los últimos comentarios recibidos */
export async function getRecentComments() {
    return await apiRequest("/me/comments?pagina=1&limite=3", {
        method: "GET",
        headers: getAuthHeaders()
    });
}