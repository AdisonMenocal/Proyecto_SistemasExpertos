import {
    obtenerUsuarios,
    actualizarUsuario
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


export function crearModuloUsuarios(contexto) {

    const {
        estado,
        elementos,
        LIMITE,
        mostrarMensaje,
        manejarError,
        cargarEstadisticas
    } = contexto;

    const modulo = elementos.usuarios;

    async function cargarUsuarios(pagina = 1) {

        mostrarCarga(modulo.tabla, 6);
        contexto.limpiarEstado(modulo.estado);

        try {
            const respuesta = await obtenerUsuarios({
                buscar: estado.busquedaUsuarios,
                pagina,
                limite: LIMITE
            });

            const usuarios = obtenerLista(respuesta);
            const paginacion = obtenerPaginacion(respuesta, LIMITE);

            guardarPaginacion(estado, "usuarios", paginacion);

            modulo.total.textContent =
                `${paginacion.total} usuarios registrados`;

            modulo.tabla.innerHTML = usuarios.length
                ? usuarios.map(crearFilaUsuario).join("")
                : "";

            if (!usuarios.length) {
                mostrarVacio(modulo.tabla, 6, "No se encontraron usuarios.");
            }

            actualizarInformacionPaginacion(
                modulo.informacion,
                paginacion,
                "usuarios"
            );

            renderizarPaginacion(
                modulo.paginacion,
                paginacion.pagina,
                paginacion.totalPaginas,
                cargarUsuarios
            );

        } catch (error) {
            mostrarVacio(modulo.tabla, 6,
                "No se pudieron cargar los usuarios.");

            manejarError(error, modulo.estado);
        }
    }

    function crearFilaUsuario(usuario) {

        const activo = usuario.activo === true;
        const esMiCuenta = usuario.id === estado.usuario?.id;

        return `
            <tr>
                <td>
                    <strong>${escaparHTML(usuario.nombre)}</strong>
                    <br>
                    <small class="text-muted">
                        @${escaparHTML(usuario.username)}
                    </small>
                </td>

                <td>${escaparHTML(usuario.correo)}</td>

                <td>
                    <span class="badge ${
                        usuario.rol === "admin"
                            ? "text-bg-primary"
                            : "text-bg-secondary"
                    }">
                        ${escaparHTML(usuario.rol)}
                    </span>
                </td>

                <td>
                    <span class="badge ${
                        activo ? "text-bg-success" : "text-bg-danger"
                    }">
                        ${activo ? "Activo" : "Inactivo"}
                    </span>
                </td>

                <td>${formatearFecha(usuario.creadoEn)}</td>

                <td>
                    <div class="d-flex gap-2 flex-wrap">

                        <button
                            class="btn btn-sm btn-outline-primary"
                            data-accion="cambiar-rol"
                            data-id="${escaparHTML(usuario.id)}"
                            data-rol="${escaparHTML(usuario.rol)}"
                            ${esMiCuenta ? "disabled" : ""}>
                            ${usuario.rol === "admin"
                                ? "Hacer autor"
                                : "Hacer admin"}
                        </button>

                        <button
                            class="btn btn-sm ${
                                activo
                                    ? "btn-outline-danger"
                                    : "btn-outline-success"
                            }"
                            data-accion="estado-usuario"
                            data-id="${escaparHTML(usuario.id)}"
                            data-activo="${activo}"
                            ${esMiCuenta ? "disabled" : ""}>
                            ${activo ? "Desactivar" : "Activar"}
                        </button>

                    </div>
                </td>
            </tr>
        `;
    }

    async function cambiarEstadoUsuario(id, activo) {

        await actualizarUsuario(id, { activo });

        mostrarMensaje(
            activo
                ? "Usuario activado correctamente."
                : "Usuario desactivado correctamente."
        );

        await Promise.all([
            cargarUsuarios(estado.paginas.usuarios),
            cargarEstadisticas()
        ]);
    }

    async function cambiarRolUsuario(id, rolActual) {

        const nuevoRol = rolActual === "admin" ? "autor" : "admin";

        await actualizarUsuario(id, { rol: nuevoRol });

        mostrarMensaje(`El rol del usuario ahora es ${nuevoRol}.`);

        await cargarUsuarios(estado.paginas.usuarios);
    }

    return {
        cargarUsuarios,
        cambiarEstadoUsuario,
        cambiarRolUsuario
    };
}