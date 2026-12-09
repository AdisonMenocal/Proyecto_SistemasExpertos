
import {
    obtenerComentariosAdmin,
    cambiarEstadoComentario
} from "../../services/admin-service.js";

import {
    escaparHTML,
    formatearFecha,
    obtenerLista,
    obtenerPaginacion,
    mostrarCarga,
    mostrarVacio
} from "../../utils/admin-tools.js";

import {
    guardarPaginacion,
    actualizarInformacionPaginacion,
    renderizarPaginacion
} from "../../utils/admin-paginas.js";


export function crearModuloComentarios(contexto) {

    const {
        estado,
        elementos,
        LIMITE,
        mostrarMensaje,
        manejarError,
        limpiarEstado,
        cargarEstadisticas
    } = contexto;

    const modulo = elementos.comentarios;


    // CARGAR COMENTARIOS

    async function cargarComentarios(pagina = 1) {

        mostrarCarga(modulo.tabla, 6);
        limpiarEstado(modulo.estado);

        try {

            const respuesta = await obtenerComentariosAdmin({
                pagina,
                limite: LIMITE
            });

            const comentarios = obtenerLista(respuesta);
            const paginacion = obtenerPaginacion(respuesta, LIMITE);

            // Guardar información de paginación.
            guardarPaginacion(
                estado,
                "comentarios",
                paginacion
            );

            // Renderizar comentarios.
            if (comentarios.length === 0) {

                mostrarVacio(
                    modulo.tabla,
                    6,
                    "No hay comentarios registrados."
                );

            } else {

                modulo.tabla.innerHTML = comentarios
                    .map(crearFilaComentario)
                    .join("");

            }

            // Información de paginación.
            actualizarInformacionPaginacion(
                modulo.informacion,
                paginacion,
                "comentarios"
            );

            // Controles de paginación.
            renderizarPaginacion(
                modulo.paginacion,
                paginacion.pagina,
                paginacion.totalPaginas,
                cargarComentarios
            );

        } catch (error) {

            mostrarVacio(
                modulo.tabla,
                6,
                "No se pudieron cargar los comentarios."
            );

            manejarError(error, modulo.estado);

        }
    }


    // CREAR FILA DE COMENTARIO

    function crearFilaComentario(comentario) {

        const oculto = comentario.estado === "oculto";

        return `
            <tr>

                <td>
                    ${escaparHTML(comentario.texto)}
                </td>

                <td>
                    ${escaparHTML(
                        comentario.autor?.nombre || "Usuario"
                    )}

                    <br>

                    <small class="text-muted">
                        @${escaparHTML(
                            comentario.autor?.username || ""
                        )}
                    </small>
                </td>

                <td>
                    ${escaparHTML(
                        comentario.publicacion?.titulo ||
                        "Publicación no disponible"
                    )}
                </td>

                <td>
                    <span class="badge ${
                        oculto
                            ? "text-bg-secondary"
                            : "text-bg-success"
                    }">

                        ${oculto ? "Oculto" : "Visible"}

                    </span>
                </td>

                <td>
                    ${formatearFecha(comentario.creadoEn)}
                </td>

                <td>
                    <button
                        type="button"
                        class="btn btn-sm ${
                            oculto
                                ? "btn-outline-success"
                                : "btn-outline-danger"
                        }"
                        data-accion="estado-comentario"
                        data-id="${escaparHTML(comentario.id)}"
                        data-oculto="${oculto}">

                        ${oculto ? "Mostrar" : "Ocultar"}

                    </button>
                </td>

            </tr>
        `;
    }


    // CAMBIAR ESTADO DEL COMENTARIO

    async function cambiarEstadoComentarioAdmin(id, oculto) {

        const nuevoEstado = oculto ? "visible" : "oculto";

        await cambiarEstadoComentario(id, nuevoEstado);

        mostrarMensaje(
            oculto
                ? "Comentario visible nuevamente."
                : "Comentario ocultado correctamente."
        );

        // Actualizar tabla y estadísticas.
        await Promise.all([

            cargarComentarios(
                estado.paginas.comentarios
            ),

            cargarEstadisticas()

        ]);
    }


    // FUNCIONES PÚBLICAS DEL MÓDULO

    return {

        cargarComentarios,
        cambiarEstadoComentarioAdmin

    };

}
