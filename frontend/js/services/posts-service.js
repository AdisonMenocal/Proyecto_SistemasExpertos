import { apiRequest } from "../api/api-client.js";
import { getToken } from "../session/session.js";

function getAuthHeaders() {
    const token = getToken();

    return token
        ? { Authorization: `Bearer ${token}` }
        : {};
}

/* Obtener publicaciones del autor */
export async function getMyPosts() {
    return await apiRequest("/me/posts", {
        method: "GET",
        headers: getAuthHeaders()
    });
}

/* Eliminar publicación */
export async function deletePost(id) {
    return await apiRequest(`/posts/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders()
    });
}

/* Publicar borrador */
export async function publishPost(id) {
    return await apiRequest(`/posts/${id}/publish`, {
        method: "PATCH",
        headers: getAuthHeaders()
    });
}

/* Archivar publicación */
export async function archivePost(id) {
    return await apiRequest(`/posts/${id}/archive`, {
        method: "PATCH",
        headers: getAuthHeaders()
    });
}

/* Restaurar publicación */
export async function restorePost(id) {
    return await apiRequest(`/posts/${id}/restore`, {
        method: "PATCH",
        headers: getAuthHeaders()
    });
}