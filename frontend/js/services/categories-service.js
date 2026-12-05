
import { apiRequest } from "../api/api-client.js";

/* Obtener las categorías activas */
export async function obtenerCategorias() {
    return await apiRequest("/categories", {
        method: "GET"
    });
}
