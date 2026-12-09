
import {
    obtenerPublicacionesAdmin,
    cambiarVisibilidadPublicacion as cambiarVisibilidadPublicacionAPI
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


export function crearModuloPublicaciones(contexto) {

    const {
        estado,
        elementos,
        LIMITE,
        mostrarMensaje,
        manejarError,
        limpiarEstado,
        cargarEstadisticas
    } = contexto;

    const modulo = elementos.publicaciones;


    // CARGAR PUBLICACIONES

    async function cargarPublicaciones(pagina = 1) {

        mostrarCarga(modulo.tabla, 6);
        limpiarEstado(modulo.estado);

        try {

            const respuesta = await obtenerPublicacionesAdmin({
                pagina,
                limite: LIMITE
            });

            const publicaciones = obtenerLista(respuesta);
            const paginacion = obtenerPaginacion(respuesta, LIMITE);

            // Guardar paginación.
            guardarPaginacion(
                estado,
                "publicaciones",
                paginacion
            );

            // Renderizar publicaciones.
            if (publicaciones.length === 0) {

                mostrarVacio(
                    modulo.tabla,
                    6,
                    "No hay publicaciones registradas."
                );

            } else {

                modulo.tabla.innerHTML = publicaciones
                    .map(crearFilaPublicacion)
                    .join("");

            }

            // Información de paginación.
            actualizarInformacionPaginacion(
                modulo.informacion,
                paginacion,
                "publicaciones"
            );

            // Controles de paginación.
            renderizarPaginacion(
                modulo.paginacion,
                paginacion.pagina,
                paginacion.totalPaginas,
                cargarPublicaciones
            );

        } catch (error) {

            mostrarVacio(
                modulo.tabla,
                6,
                "No se pudieron cargar las publicaciones."
            );

            manejarError(error, modulo.estado);

        }
    }


    // CREAR FILA DE PUBLICACIÓN

    function crearFilaPublicacion(publicacion) {

        const oculto = publicacion.ocultoPorAdmin === true;

        return `
            <tr>

                <td>
                    <strong>
                        ${escaparHTML(publicacion.titulo)}
                    </strong>

                    <br>

                    <small class="text-muted">
                        ${escaparHTML(
                            publicacion.categoria?.nombre || "Sin categoría"
                        )}
                    </small>
                </td>

                <td>
                    ${escaparHTML(
                        publicacion.autor?.nombre || "Sin autor"
                    )}

                    <br>

                    <small class="text-muted">
                        @${escaparHTML(
                            publicacion.autor?.username || ""
                        )}
                    </small>
                </td>

                <td>
                    ${escaparHTML(
                        publicacion.blog?.nombre || "Sin blog"
                    )}
                </td>

                <td>
                    <span class="badge ${
                        oculto
                            ? "text-bg-danger"
                            : "text-bg-success"
                    }">

                        ${
                            oculto
                                ? "Oculta por administrador"
                                : escaparHTML(publicacion.estado)
                        }

                    </span>
                </td>

                <td>
                    ${formatearFecha(
                        publicacion.fechaPublicacion ||
                        publicacion.actualizadoEn
                    )}
                </td>

                <td>
                    <button
                        type="button"
                        class="btn btn-sm ${
                            oculto
                                ? "btn-outline-success"
                                : "btn-outline-danger"
                        }"
                        data-accion="estado-publicacion"
                        data-id="${escaparHTML(publicacion.id)}"
                        data-oculto="${oculto}">

                        ${oculto ? "Mostrar" : "Ocultar"}

                    </button>
                </td>

            </tr>
        `;
    }


    // CAMBIAR VISIBILIDAD DE PUBLICACIÓN

    async function cambiarVisibilidadPublicacion(id, oculto) {

        await cambiarVisibilidadPublicacionAPI(id, oculto);

        mostrarMensaje(
            oculto
                ? "Publicación ocultada correctamente."
                : "Publicación visible nuevamente."
        );

        // Actualizar tabla y estadísticas.
        await Promise.all([

            cargarPublicaciones(
                estado.paginas.publicaciones
            ),

            cargarEstadisticas()

        ]);
    }


    // FUNCIONES PÚBLICAS DEL MÓDULO

    return {

        cargarPublicaciones,
        cambiarVisibilidadPublicacion

    };

}
