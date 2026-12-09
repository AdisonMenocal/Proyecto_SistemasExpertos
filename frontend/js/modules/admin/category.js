
import {
    obtenerCategoriasAdmin,
    crearCategoria,
    actualizarCategoria,
    desactivarCategoria
} from "../../services/admin-service.js";

import {
    escaparHTML,
    obtenerLista,
    mostrarCarga,
    mostrarVacio
} from "../../utils/admin-tools.js";


export function crearModuloCategorias(contexto) {

    const {
        estado,
        elementos,
        mostrarMensaje,
        manejarError,
        limpiarEstado,
        cargarEstadisticas
    } = contexto;

    const modulo = elementos.categorias;


    // CARGAR CATEGORÍAS

    async function cargarCategorias() {

        mostrarCarga(modulo.tabla, 4);
        limpiarEstado(modulo.estado);

        try {

            const respuesta = await obtenerCategoriasAdmin();

            estado.categorias = obtenerLista(respuesta);

            if (estado.categorias.length === 0) {

                mostrarVacio(
                    modulo.tabla,
                    4,
                    "No hay categorías registradas."
                );

                return;
            }

            modulo.tabla.innerHTML = estado.categorias
                .map(crearFilaCategoria)
                .join("");

        } catch (error) {

            mostrarVacio(
                modulo.tabla,
                4,
                "No se pudieron cargar las categorías."
            );

            manejarError(error, modulo.estado);

        }
    }


    // CREAR FILA DE CATEGORÍA

    function crearFilaCategoria(categoria) {

        const activo = categoria.activo === true;

        return `
            <tr>

                <td>
                    <strong>
                        ${escaparHTML(categoria.nombre)}
                    </strong>

                    <br>

                    <small class="text-muted">
                        ${escaparHTML(categoria.slug)}
                    </small>
                </td>

                <td>
                    ${escaparHTML(
                        categoria.descripcion || "Sin descripción"
                    )}
                </td>

                <td>
                    <span class="badge ${
                        activo
                            ? "text-bg-success"
                            : "text-bg-secondary"
                    }">
                        ${activo ? "Activa" : "Inactiva"}
                    </span>

                    <br>

                    <small class="text-muted">
                        ${categoria.totalPublicaciones ?? 0}
                        publicaciones
                    </small>
                </td>

                <td>
                    <div class="d-flex gap-2 flex-wrap">

                        <button
                            type="button"
                            class="btn btn-sm btn-outline-primary"
                            data-accion="editar-categoria"
                            data-id="${escaparHTML(categoria.id)}">

                            Editar

                        </button>

                        <button
                            type="button"
                            class="btn btn-sm ${
                                activo
                                    ? "btn-outline-danger"
                                    : "btn-outline-success"
                            }"
                            data-accion="estado-categoria"
                            data-id="${escaparHTML(categoria.id)}"
                            data-activo="${activo}">

                            ${activo ? "Desactivar" : "Reactivar"}

                        </button>

                    </div>
                </td>

            </tr>
        `;
    }


    // ABRIR MODAL DE CATEGORÍA

    function abrirModalCategoria(categoria = null) {

        const formulario = document.getElementById("category-form");

        const mensaje = document.getElementById(
            "category-form-message"
        );

        formulario.reset();

        // Cargar información de la categoría.
        document.getElementById("category-id").value =
            categoria?.id ?? "";

        document.getElementById("category-name").value =
            categoria?.nombre ?? "";

        document.getElementById("category-description").value =
            categoria?.descripcion ?? "";

        // Cambiar título del modal.
        document.getElementById("category-modal-title").textContent =
            categoria ? "Editar categoría" : "Nueva categoría";

        // Limpiar mensajes anteriores.
        mensaje.textContent = "";
        mensaje.className = "alert d-none mb-0";

        // Mostrar modal.
        bootstrap.Modal.getOrCreateInstance(
            document.getElementById("category-modal")
        ).show();
    }


    // GUARDAR CATEGORÍA

    async function guardarCategoria(evento) {

        evento.preventDefault();

        const id = document.getElementById("category-id")
            .value.trim();

        const nombre = document.getElementById("category-name")
            .value.trim();

        const descripcion = document.getElementById(
            "category-description"
        ).value.trim();

        const boton = document.getElementById("save-category");

        const mensaje = document.getElementById(
            "category-form-message"
        );


        // Validar nombre.
        if (nombre.length < 2 || nombre.length > 40) {

            mensaje.textContent =
                "El nombre debe tener entre 2 y 40 caracteres.";

            mensaje.className = "alert alert-danger mb-0";

            return;
        }

        // Evitar múltiples envíos.
        boton.disabled = true;

        try {

            const datos = {
                nombre,
                descripcion
            };

            // Actualizar o crear.
            if (id) {

                await actualizarCategoria(id, datos);

            } else {

                await crearCategoria(datos);

            }

            // Cerrar modal.
            bootstrap.Modal.getInstance(
                document.getElementById("category-modal")
            )?.hide();

            mostrarMensaje(
                id
                    ? "Categoría actualizada correctamente."
                    : "Categoría creada correctamente."
            );

            // Actualizar categorías y estadísticas.
            await Promise.all([

                cargarCategorias(),

                cargarEstadisticas()

            ]);

        } catch (error) {

            mensaje.textContent =
                error.message || "No se pudo guardar la categoría.";

            mensaje.className = "alert alert-danger mb-0";

        } finally {

            boton.disabled = false;

        }
    }


    // CAMBIAR ESTADO DE CATEGORÍA

    async function cambiarEstadoCategoria(id, activo) {

        if (activo) {

            await desactivarCategoria(id);

        } else {

            await actualizarCategoria(id, {
                activo: true
            });

        }

        mostrarMensaje(
            activo
                ? "Categoría desactivada correctamente."
                : "Categoría reactivada correctamente."
        );

        // Actualizar tabla.
        await cargarCategorias();

    }


    // FUNCIONES PÚBLICAS DEL MÓDULO

    return {

        cargarCategorias,
        abrirModalCategoria,
        guardarCategoria,
        cambiarEstadoCategoria

    };

}
