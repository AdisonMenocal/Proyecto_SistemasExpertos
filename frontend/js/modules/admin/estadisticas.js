
import {
    obtenerEstadisticasAdmin
} from "../../services/admin-service.js";


export async function cargarEstadisticas(contexto) {

    const { elementos, manejarError } = contexto;

    try {

        // Consultar estadísticas al backend.
        const respuesta = await obtenerEstadisticasAdmin();

        const datos = respuesta?.data;

        // Verificar respuesta.
        if (!datos) {
            throw new Error("No se recibieron las estadísticas.");
        }

        // Actualizar total de usuarios.
        elementos.estadisticas.usuarios.textContent =
            datos.usuarios ?? 0;

        // Actualizar total de blogs.
        elementos.estadisticas.blogs.textContent =
            datos.blogs ?? 0;

        // Actualizar total de publicaciones.
        elementos.estadisticas.publicaciones.textContent =
            datos.publicaciones ?? 0;

        // Actualizar total de comentarios.
        elementos.estadisticas.comentarios.textContent =
            datos.comentarios ?? 0;

    } catch (error) {

        manejarError(error, elementos.mensaje);

    }

}
