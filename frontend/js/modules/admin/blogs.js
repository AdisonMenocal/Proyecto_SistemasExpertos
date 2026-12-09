
import {
    obtenerBlogs,
    cambiarEstadoBlog as cambiarEstadoBlogAPI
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


export function crearModuloBlogs(contexto) {

    const {
        estado,
        elementos,
        LIMITE,
        mostrarMensaje,
        manejarError,
        limpiarEstado,
        cargarEstadisticas
    } = contexto;

    const modulo = elementos.blogs;


    // CARGAR BLOGS

    async function cargarBlogs(pagina = 1) {

        mostrarCarga(modulo.tabla, 5);
        limpiarEstado(modulo.estado);

        try {

            const respuesta = await obtenerBlogs({
                pagina,
                limite: LIMITE
            });

            const blogs = obtenerLista(respuesta);
            const paginacion = obtenerPaginacion(respuesta, LIMITE);

            // Guardar información de paginación.
            guardarPaginacion(
                estado,
                "blogs",
                paginacion
            );

            // Mostrar total de blogs.
            modulo.total.textContent =
                `${paginacion.total} blogs registrados`;

            // Mostrar resultados.
            if (blogs.length === 0) {

                mostrarVacio(
                    modulo.tabla,
                    5,
                    "No hay blogs registrados."
                );

            } else {

                modulo.tabla.innerHTML = blogs
                    .map(crearFilaBlog)
                    .join("");

            }

            // Información de paginación.
            actualizarInformacionPaginacion(
                modulo.informacion,
                paginacion,
                "blogs"
            );

            // Controles de paginación.
            renderizarPaginacion(
                modulo.paginacion,
                paginacion.pagina,
                paginacion.totalPaginas,
                cargarBlogs
            );

        } catch (error) {

            mostrarVacio(
                modulo.tabla,
                5,
                "No se pudieron cargar los blogs."
            );

            manejarError(error, modulo.estado);

        }
    }


    // CREAR FILA DE BLOG

    function crearFilaBlog(blog) {

        const activo = blog.activo === true;

        return `
            <tr>

                <td>
                    <strong>
                        ${escaparHTML(blog.nombre)}
                    </strong>

                    <br>

                    <small class="text-muted">
                        ${escaparHTML(blog.slug)}
                    </small>
                </td>

                <td>
                    ${escaparHTML(
                        blog.autor?.nombre || "Sin propietario"
                    )}

                    <br>

                    <small class="text-muted">
                        @${escaparHTML(
                            blog.autor?.username || ""
                        )}
                    </small>
                </td>

                <td>
                    <span class="badge ${
                        activo
                            ? "text-bg-success"
                            : "text-bg-danger"
                    }">
                        ${activo ? "Activo" : "Inactivo"}
                    </span>
                </td>

                <td>
                    ${formatearFecha(blog.creadoEn)}
                </td>

                <td>
                    <button
                        type="button"
                        class="btn btn-sm ${
                            activo
                                ? "btn-outline-danger"
                                : "btn-outline-success"
                        }"
                        data-accion="estado-blog"
                        data-id="${escaparHTML(blog.id)}"
                        data-activo="${activo}">

                        ${activo ? "Desactivar" : "Activar"}

                    </button>
                </td>

            </tr>
        `;
    }


    // CAMBIAR ESTADO DEL BLOG

    async function cambiarEstadoBlog(id, activo) {

        await cambiarEstadoBlogAPI(id, activo);

        mostrarMensaje(
            activo
                ? "Blog activado correctamente."
                : "Blog desactivado correctamente."
        );

        // Actualizar tabla y estadísticas.
        await Promise.all([

            cargarBlogs(estado.paginas.blogs),

            cargarEstadisticas()

        ]);
    }


    // FUNCIONES PÚBLICAS DEL MÓDULO

    return {

        cargarBlogs,
        cambiarEstadoBlog

    };

}
