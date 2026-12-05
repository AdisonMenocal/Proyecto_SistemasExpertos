
import { apiRequest } from "../api/api-client.js";
import { getToken } from "../session/session.js";


function obtenerEncabezadosAutenticacion() {
    const token = getToken();

    return {
        Authorization: `Bearer ${token}`
    };
}



export async function obtenerMiPerfil() {
    return await apiRequest("/auth/me", {
        method: "GET",
        headers: obtenerEncabezadosAutenticacion()
    });
}



export async function actualizarMiPerfil(datosPerfil) {

    // Enviar exclusivamente los campos permitidos
    const datosActualizacion = {
        nombre: datosPerfil.nombre,
        biografia: datosPerfil.biografia,
        avatar: datosPerfil.avatar
    };

    return await apiRequest("/users/me", {
        method: "PUT",
        headers: {
            ...obtenerEncabezadosAutenticacion(),
            "Content-Type": "application/json"
        },
        body: JSON.stringify(datosActualizacion)
    });
}
