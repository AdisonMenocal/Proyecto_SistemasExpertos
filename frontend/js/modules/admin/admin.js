
import { requireAuth } from "../../session/auth-guard.js";

import {
    obtenerEstadisticasAdmin,
    obtenerUsuarios,
    actualizarUsuario,
    obtenerBlogs,
    cambiarEstadoBlog as cambiarEstadoBlogAPI,
    obtenerCategoriasAdmin,
    crearCategoria,
    actualizarCategoria,
    desactivarCategoria,
    obtenerPublicacionesAdmin,
    cambiarVisibilidadPublicacion as cambiarVisibilidadPublicacionAPI,
    obtenerComentariosAdmin,
    cambiarEstadoComentario
} from "../../services/admin-service.js";

// CONFIGURACIÓN Y ESTADO

const LIMITE = 20;

const estado = {
    usuario: null,
    categorias: [],
    paginas: {
        usuarios: 1,
        blogs: 1,
        publicaciones: 1,
        comentarios: 1
    },
    totalPaginas: {
        usuarios: 1,
        blogs: 1,
        publicaciones: 1,
        comentarios: 1
    },
    busquedaUsuarios: "",
    accionConfirmada: null
};

// ELEMENTOS DEL DOM
// Se utilizan los IDs existentes en admin.html.

const elementos = {
    mensaje: document.getElementById("admin-message"),

    estadisticas: {
        usuarios: document.getElementById("total-users"),
        blogs: document.getElementById("total-blogs"),
        publicaciones: document.getElementById("total-posts"),
        comentarios: document.getElementById("total-comments")
    },

    usuarios: {
        tabla: document.getElementById("users-table-body"),
        total: document.getElementById("users-total"),
        estado: document.getElementById("users-status"),
        informacion: document.getElementById("users-pagination-info"),
        paginacion: document.getElementById("users-pagination"),
        busqueda: document.getElementById("users-search")
    },

    blogs: {
        tabla: document.getElementById("blogs-table-body"),
        total: document.getElementById("blogs-total"),
        estado: document.getElementById("blogs-status"),
        informacion: document.getElementById("blogs-pagination-info"),
        paginacion: document.getElementById("blogs-pagination")
    },

    categorias: {
        tabla: document.getElementById("categories-table-body"),
        estado: document.getElementById("categories-status")
    },

    publicaciones: {
        tabla: document.getElementById("posts-table-body"),
        estado: document.getElementById("posts-status"),
        informacion: document.getElementById("posts-pagination-info"),
        paginacion: document.getElementById("posts-pagination")
    },

    comentarios: {
        tabla: document.getElementById("comments-table-body"),
        estado: document.getElementById("comments-status"),
        informacion: document.getElementById("comments-pagination-info"),
        paginacion: document.getElementById("comments-pagination")
    }
};

// UTILIDADES

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => {
        const entidades = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entidades[caracter];
    });
}

function formatearFecha(fecha) {
    if (!fecha) return "Sin fecha";

    const valor = new Date(fecha);

    if (Number.isNaN(valor.getTime())) {
        return "Sin fecha";
    }

    return valor.toLocaleDateString("es-HN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function obtenerLista(respuesta) {
    return Array.isArray(respuesta?.data) ? respuesta.data : [];
}

function obtenerPaginacion(respuesta) {
    return respuesta?.paginacion ?? {
        pagina: 1,
        limite: LIMITE,
        total: 0,
        totalPaginas: 0
    };
}

function mostrarMensaje(mensaje, tipo = "success") {
    if (!elementos.mensaje) return;

    elementos.mensaje.textContent = mensaje;
    elementos.mensaje.className = `alert alert-${tipo}`;
    elementos.mensaje.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

function ocultarMensaje() {
    if (!elementos.mensaje) return;

    elementos.mensaje.textContent = "";
    elementos.mensaje.className = "alert d-none";
}

function mostrarEstado(contenedor, mensaje, tipo = "info") {
    if (!contenedor) return;

    contenedor.textContent = mensaje;
    contenedor.className = `alert alert-${tipo} mt-3`;
}

function limpiarEstado(contenedor) {
    if (!contenedor) return;

    contenedor.textContent = "";
    contenedor.className = "mt-3";
}

function mostrarCarga(tabla, columnas) {
    if (!tabla) return;

    tabla.innerHTML = `
        <tr>
            <td colspan="${columnas}" class="text-center py-4">
                Cargando información...
            </td>
        </tr>
    `;
}

function mostrarVacio(tabla, columnas, mensaje) {
    if (!tabla) return;

    tabla.innerHTML = `
        <tr>
            <td colspan="${columnas}" class="text-center py-4 text-muted">
                ${escaparHTML(mensaje)}
            </td>
        </tr>
    `;
}

function manejarError(error, contenedor) {
    console.error("Error en administración:", error);

    if (error.status === 401) {
        window.location.href = "../login.html";
        return;
    }

    if (error.status === 403) {
        mostrarEstado(
            contenedor,
            "No tienes permisos para realizar esta operación.",
            "danger"
        );
        return;
    }

    mostrarEstado(
        contenedor,
        error.message || "Ocurrió un error al procesar la solicitud.",
        "danger"
    );
}

// PAGINACIÓN

function guardarPaginacion(modulo, paginacion) {
    estado.paginas[modulo] = paginacion.pagina ?? 1;
    estado.totalPaginas[modulo] = paginacion.totalPaginas ?? 0;
}

function actualizarInformacionPaginacion(elemento, paginacion, nombre) {
    if (!elemento) return;

    const total = paginacion.total ?? 0;
    const pagina = paginacion.pagina ?? 1;
    const limite = paginacion.limite ?? LIMITE;

    const desde = total === 0 ? 0 : (pagina - 1) * limite + 1;
    const hasta = Math.min(pagina * limite, total);

    elemento.textContent = `Mostrando ${desde}–${hasta} de ${total} ${nombre}`;
}

function renderizarPaginacion(contenedor, paginaActual, totalPaginas, modulo) {
    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (totalPaginas <= 1) return;

    function agregarBoton(texto, pagina, deshabilitado = false, activo = false) {
        const li = document.createElement("li");

        li.className = `page-item ${deshabilitado ? "disabled" : ""} ${
            activo ? "active" : ""
        }`;

        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "page-link";
        boton.textContent = texto;
        boton.disabled = deshabilitado;

        boton.addEventListener("click", () => {
            cargarModulo(modulo, pagina);
        });

        li.appendChild(boton);
        contenedor.appendChild(li);
    }

    agregarBoton("Anterior", paginaActual - 1, paginaActual <= 1);

    for (let pagina = 1; pagina <= totalPaginas; pagina++) {
        agregarBoton(
            String(pagina),
            pagina,
            false,
            pagina === paginaActual
        );
    }

    agregarBoton(
        "Siguiente",
        paginaActual + 1,
        paginaActual >= totalPaginas
    );
}

// ESTADÍSTICAS GENERALES

async function cargarEstadisticas() {
    try {
        const respuesta = await obtenerEstadisticasAdmin();
        const datos = respuesta?.data;

        if (!datos) {
            throw new Error("No se recibieron las estadísticas.");
        }

        elementos.estadisticas.usuarios.textContent = datos.usuarios ?? 0;
        elementos.estadisticas.blogs.textContent = datos.blogs ?? 0;
        elementos.estadisticas.publicaciones.textContent =
            datos.publicaciones ?? 0;
        elementos.estadisticas.comentarios.textContent =
            datos.comentarios ?? 0;

    } catch (error) {
        manejarError(error, elementos.mensaje);
    }
}

// USUARIOS

async function cargarUsuarios(pagina = 1) {
    const modulo = elementos.usuarios;

    mostrarCarga(modulo.tabla, 6);
    limpiarEstado(modulo.estado);

    try {
        const respuesta = await obtenerUsuarios({
            buscar: estado.busquedaUsuarios,
            pagina,
            limite: LIMITE
        });

        const usuarios = obtenerLista(respuesta);
        const paginacion = obtenerPaginacion(respuesta);

        guardarPaginacion("usuarios", paginacion);

        modulo.total.textContent =
            `${paginacion.total} usuarios registrados`;

        if (usuarios.length === 0) {
            mostrarVacio(modulo.tabla, 6, "No se encontraron usuarios.");
        } else {
            modulo.tabla.innerHTML = usuarios
                .map(crearFilaUsuario)
                .join("");
        }

        actualizarInformacionPaginacion(
            modulo.informacion,
            paginacion,
            "usuarios"
        );

        renderizarPaginacion(
            modulo.paginacion,
            estado.paginas.usuarios,
            estado.totalPaginas.usuarios,
            "usuarios"
        );

    } catch (error) {
        mostrarVacio(modulo.tabla, 6, "No se pudieron cargar los usuarios.");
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
                        type="button"
                        class="btn btn-sm btn-outline-primary"
                        data-accion="cambiar-rol"
                        data-id="${escaparHTML(usuario.id)}"
                        data-rol="${escaparHTML(usuario.rol)}"
                        ${esMiCuenta ? "disabled" : ""}>
                        ${usuario.rol === "admin" ? "Hacer autor" : "Hacer admin"}
                    </button>

                    <button
                        type="button"
                        class="btn btn-sm ${
                            activo ? "btn-outline-danger" : "btn-outline-success"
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

// BLOGS

async function cargarBlogs(pagina = 1) {
    const modulo = elementos.blogs;

    mostrarCarga(modulo.tabla, 5);
    limpiarEstado(modulo.estado);

    try {
        const respuesta = await obtenerBlogs({
            pagina,
            limite: LIMITE
        });

        const blogs = obtenerLista(respuesta);
        const paginacion = obtenerPaginacion(respuesta);

        guardarPaginacion("blogs", paginacion);

        modulo.total.textContent =
            `${paginacion.total} blogs registrados`;

        if (blogs.length === 0) {
            mostrarVacio(modulo.tabla, 5, "No hay blogs registrados.");
        } else {
            modulo.tabla.innerHTML = blogs.map(crearFilaBlog).join("");
        }

        actualizarInformacionPaginacion(
            modulo.informacion,
            paginacion,
            "blogs"
        );

        renderizarPaginacion(
            modulo.paginacion,
            estado.paginas.blogs,
            estado.totalPaginas.blogs,
            "blogs"
        );

    } catch (error) {
        mostrarVacio(modulo.tabla, 5, "No se pudieron cargar los blogs.");
        manejarError(error, modulo.estado);
    }
}

function crearFilaBlog(blog) {
    const activo = blog.activo === true;

    return `
        <tr>
            <td>
                <strong>${escaparHTML(blog.nombre)}</strong>
                <br>
                <small class="text-muted">
                    ${escaparHTML(blog.slug)}
                </small>
            </td>

            <td>
                ${escaparHTML(blog.autor?.nombre || "Sin propietario")}
                <br>
                <small class="text-muted">
                    @${escaparHTML(blog.autor?.username || "")}
                </small>
            </td>

            <td>
                <span class="badge ${
                    activo ? "text-bg-success" : "text-bg-danger"
                }">
                    ${activo ? "Activo" : "Inactivo"}
                </span>
            </td>

            <td>${formatearFecha(blog.creadoEn)}</td>

            <td>
                <button
                    type="button"
                    class="btn btn-sm ${
                        activo ? "btn-outline-danger" : "btn-outline-success"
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

async function cambiarEstadoBlog(id, activo) {
    await cambiarEstadoBlogAPI(id, activo);

    mostrarMensaje(
        activo
            ? "Blog activado correctamente."
            : "Blog desactivado correctamente."
    );

    await Promise.all([
        cargarBlogs(estado.paginas.blogs),
        cargarEstadisticas()
    ]);
}

// CATEGORÍAS

async function cargarCategorias() {
    const modulo = elementos.categorias;

    mostrarCarga(modulo.tabla, 4);
    limpiarEstado(modulo.estado);

    try {
        const respuesta = await obtenerCategoriasAdmin();

        estado.categorias = obtenerLista(respuesta);

        if (estado.categorias.length === 0) {
            mostrarVacio(modulo.tabla, 4, "No hay categorías registradas.");
            return;
        }

        modulo.tabla.innerHTML = estado.categorias
            .map(crearFilaCategoria)
            .join("");

    } catch (error) {
        mostrarVacio(modulo.tabla, 4, "No se pudieron cargar las categorías.");
        manejarError(error, modulo.estado);
    }
}

function crearFilaCategoria(categoria) {
    const activo = categoria.activo === true;

    return `
        <tr>
            <td>
                <strong>${escaparHTML(categoria.nombre)}</strong>
                <br>
                <small class="text-muted">
                    ${escaparHTML(categoria.slug)}
                </small>
            </td>

            <td>${escaparHTML(categoria.descripcion || "Sin descripción")}</td>

            <td>
                <span class="badge ${
                    activo ? "text-bg-success" : "text-bg-secondary"
                }">
                    ${activo ? "Activa" : "Inactiva"}
                </span>
                <br>
                <small class="text-muted">
                    ${categoria.totalPublicaciones ?? 0} publicaciones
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
                            activo ? "btn-outline-danger" : "btn-outline-success"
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

function abrirModalCategoria(categoria = null) {
    const formulario = document.getElementById("category-form");
    const mensaje = document.getElementById("category-form-message");

    formulario.reset();

    document.getElementById("category-id").value = categoria?.id ?? "";
    document.getElementById("category-name").value = categoria?.nombre ?? "";
    document.getElementById("category-description").value =
        categoria?.descripcion ?? "";

    document.getElementById("category-modal-title").textContent =
        categoria ? "Editar categoría" : "Nueva categoría";

    mensaje.textContent = "";
    mensaje.className = "alert d-none mb-0";

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("category-modal")
    ).show();
}

async function guardarCategoria(evento) {
    evento.preventDefault();

    const id = document.getElementById("category-id").value.trim();
    const nombre = document.getElementById("category-name").value.trim();
    const descripcion = document
        .getElementById("category-description")
        .value.trim();

    const boton = document.getElementById("save-category");
    const mensaje = document.getElementById("category-form-message");

    if (nombre.length < 2 || nombre.length > 40) {
        mensaje.textContent = "El nombre debe tener entre 2 y 40 caracteres.";
        mensaje.className = "alert alert-danger mb-0";
        return;
    }

    boton.disabled = true;

    try {
        const datos = { nombre, descripcion };

        if (id) {
            await actualizarCategoria(id, datos);
        } else {
            await crearCategoria(datos);
        }

        bootstrap.Modal.getInstance(
            document.getElementById("category-modal")
        )?.hide();

        mostrarMensaje(
            id
                ? "Categoría actualizada correctamente."
                : "Categoría creada correctamente."
        );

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

async function cambiarEstadoCategoria(id, activo) {
    if (activo) {
        await desactivarCategoria(id);
    } else {
        await actualizarCategoria(id, { activo: true });
    }

    mostrarMensaje(
        activo
            ? "Categoría desactivada correctamente."
            : "Categoría reactivada correctamente."
    );

    await cargarCategorias();
}

// MODERACIÓN DE PUBLICACIONES

async function cargarPublicaciones(pagina = 1) {
    const modulo = elementos.publicaciones;

    mostrarCarga(modulo.tabla, 6);
    limpiarEstado(modulo.estado);

    try {
        const respuesta = await obtenerPublicacionesAdmin({
            pagina,
            limite: LIMITE
        });

        const publicaciones = obtenerLista(respuesta);
        const paginacion = obtenerPaginacion(respuesta);

        guardarPaginacion("publicaciones", paginacion);

        if (publicaciones.length === 0) {
            mostrarVacio(modulo.tabla, 6, "No hay publicaciones registradas.");
        } else {
            modulo.tabla.innerHTML = publicaciones
                .map(crearFilaPublicacion)
                .join("");
        }

        actualizarInformacionPaginacion(
            modulo.informacion,
            paginacion,
            "publicaciones"
        );

        renderizarPaginacion(
            modulo.paginacion,
            estado.paginas.publicaciones,
            estado.totalPaginas.publicaciones,
            "publicaciones"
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

function crearFilaPublicacion(publicacion) {
    const oculto = publicacion.ocultoPorAdmin === true;

    return `
        <tr>
            <td>
                <strong>${escaparHTML(publicacion.titulo)}</strong>
                <br>
                <small class="text-muted">
                    ${escaparHTML(publicacion.categoria?.nombre || "Sin categoría")}
                </small>
            </td>

            <td>
                ${escaparHTML(publicacion.autor?.nombre || "Sin autor")}
                <br>
                <small class="text-muted">
                    @${escaparHTML(publicacion.autor?.username || "")}
                </small>
            </td>

            <td>${escaparHTML(publicacion.blog?.nombre || "Sin blog")}</td>

            <td>
                <span class="badge ${
                    oculto ? "text-bg-danger" : "text-bg-success"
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
                    publicacion.fechaPublicacion || publicacion.actualizadoEn
                )}
            </td>

            <td>
                <button
                    type="button"
                    class="btn btn-sm ${
                        oculto ? "btn-outline-success" : "btn-outline-danger"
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

async function cambiarVisibilidadPublicacion(id, oculto) {
    await cambiarVisibilidadPublicacionAPI(id, oculto);

    mostrarMensaje(
        oculto
            ? "Publicación ocultada correctamente."
            : "Publicación visible nuevamente."
    );

    await Promise.all([
        cargarPublicaciones(estado.paginas.publicaciones),
        cargarEstadisticas()
    ]);
}

// MODERACIÓN DE COMENTARIOS

async function cargarComentarios(pagina = 1) {
    const modulo = elementos.comentarios;

    mostrarCarga(modulo.tabla, 6);
    limpiarEstado(modulo.estado);

    try {
        const respuesta = await obtenerComentariosAdmin({
            pagina,
            limite: LIMITE
        });

        const comentarios = obtenerLista(respuesta);
        const paginacion = obtenerPaginacion(respuesta);

        guardarPaginacion("comentarios", paginacion);

        if (comentarios.length === 0) {
            mostrarVacio(modulo.tabla, 6, "No hay comentarios registrados.");
        } else {
            modulo.tabla.innerHTML = comentarios
                .map(crearFilaComentario)
                .join("");
        }

        actualizarInformacionPaginacion(
            modulo.informacion,
            paginacion,
            "comentarios"
        );

        renderizarPaginacion(
            modulo.paginacion,
            estado.paginas.comentarios,
            estado.totalPaginas.comentarios,
            "comentarios"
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

function crearFilaComentario(comentario) {
    const oculto = comentario.estado === "oculto";

    return `
        <tr>
            <td>${escaparHTML(comentario.texto)}</td>

            <td>
                ${escaparHTML(comentario.autor?.nombre || "Usuario")}
                <br>
                <small class="text-muted">
                    @${escaparHTML(comentario.autor?.username || "")}
                </small>
            </td>

            <td>
                ${escaparHTML(
                    comentario.publicacion?.titulo || "Publicación no disponible"
                )}
            </td>

            <td>
                <span class="badge ${
                    oculto ? "text-bg-secondary" : "text-bg-success"
                }">
                    ${oculto ? "Oculto" : "Visible"}
                </span>
            </td>

            <td>${formatearFecha(comentario.creadoEn)}</td>

            <td>
                <button
                    type="button"
                    class="btn btn-sm ${
                        oculto ? "btn-outline-success" : "btn-outline-danger"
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

async function cambiarEstadoComentarioAdmin(id, oculto) {
    const nuevoEstado = oculto ? "visible" : "oculto";

    await cambiarEstadoComentario(id, nuevoEstado);

    mostrarMensaje(
        oculto
            ? "Comentario visible nuevamente."
            : "Comentario ocultado correctamente."
    );

    await Promise.all([
        cargarComentarios(estado.paginas.comentarios),
        cargarEstadisticas()
    ]);
}

// MODAL DE CONFIRMACIÓN

function solicitarConfirmacion(mensaje, accion) {
    document.getElementById("admin-confirm-title").textContent =
        "Confirmar acción";

    document.getElementById("admin-confirm-message").textContent =
        mensaje;

    estado.accionConfirmada = accion;

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("admin-confirm-modal")
    ).show();
}

async function ejecutarConfirmacion() {
    const boton = document.getElementById("admin-confirm-action");

    if (!estado.accionConfirmada || boton.disabled) return;

    boton.disabled = true;

    try {
        await estado.accionConfirmada();

        bootstrap.Modal.getInstance(
            document.getElementById("admin-confirm-modal")
        )?.hide();

    } catch (error) {
        manejarError(error, elementos.mensaje);

    } finally {
        estado.accionConfirmada = null;
        boton.disabled = false;
    }
}

// EVENTOS DE ACCIONES EN LAS TABLAS

function inicializarEventosTablas() {
    document.addEventListener("click", evento => {
        const boton = evento.target.closest("[data-accion]");

        if (!boton) return;

        const id = boton.dataset.id;
        const accion = boton.dataset.accion;

        switch (accion) {
            case "estado-usuario": {
                const activo = boton.dataset.activo === "true";

                solicitarConfirmacion(
                    `¿Deseas ${activo ? "desactivar" : "activar"} este usuario?`,
                    () => cambiarEstadoUsuario(id, !activo)
                );
                break;
            }

            case "cambiar-rol": {
                const rol = boton.dataset.rol;
                const nuevoRol = rol === "admin" ? "autor" : "admin";

                solicitarConfirmacion(
                    `¿Deseas cambiar el rol de este usuario a ${nuevoRol}?`,
                    () => cambiarRolUsuario(id, rol)
                );
                break;
            }

            case "estado-blog": {
                const activo = boton.dataset.activo === "true";

                solicitarConfirmacion(
                    `¿Deseas ${activo ? "desactivar" : "activar"} este blog?`,
                    () => cambiarEstadoBlog(id, !activo)
                );
                break;
            }

            case "editar-categoria": {
                const categoria = estado.categorias.find(
                    item => item.id === id
                );

                if (categoria) {
                    abrirModalCategoria(categoria);
                }
                break;
            }

            case "estado-categoria": {
                const activo = boton.dataset.activo === "true";

                solicitarConfirmacion(
                    `¿Deseas ${activo ? "desactivar" : "reactivar"} esta categoría?`,
                    () => cambiarEstadoCategoria(id, activo)
                );
                break;
            }

            case "estado-publicacion": {
                const oculto = boton.dataset.oculto === "true";

                solicitarConfirmacion(
                    `¿Deseas ${oculto ? "mostrar" : "ocultar"} esta publicación?`,
                    () => cambiarVisibilidadPublicacion(id, !oculto)
                );
                break;
            }

            case "estado-comentario": {
                const oculto = boton.dataset.oculto === "true";

                solicitarConfirmacion(
                    `¿Deseas ${oculto ? "mostrar" : "ocultar"} este comentario?`,
                    () => cambiarEstadoComentarioAdmin(id, oculto)
                );
                break;
            }
        }
    });
}

// CARGA DE PESTAÑAS

async function cargarModulo(modulo, pagina = 1) {
    ocultarMensaje();

    switch (modulo) {
        case "usuarios":
            await cargarUsuarios(pagina);
            break;

        case "blogs":
            await cargarBlogs(pagina);
            break;

        case "categorias":
            await cargarCategorias();
            break;

        case "publicaciones":
            await cargarPublicaciones(pagina);
            break;

        case "comentarios":
            await cargarComentarios(pagina);
            break;
    }
}

function inicializarPestanas() {
    const pestanas = document.querySelectorAll(
        '#admin-tabs button[data-bs-toggle="tab"]'
    );

    pestanas.forEach(pestana => {
        pestana.addEventListener("shown.bs.tab", () => {
            switch (pestana.id) {
                case "tab-users":
                    cargarModulo("usuarios");
                    break;

                case "tab-blogs":
                    cargarModulo("blogs");
                    break;

                case "tab-categories":
                    cargarModulo("categorias");
                    break;

                case "tab-moderation":
                    cargarModulo("publicaciones");
                    break;

                case "tab-comments":
                    cargarModulo("comentarios");
                    break;
            }
        });
    });
}

// BÚSQUEDA DE USUARIOS

function inicializarBusquedaUsuarios() {
    const input = elementos.usuarios.busqueda;
    let temporizador;

    input.addEventListener("input", evento => {
        clearTimeout(temporizador);

        estado.busquedaUsuarios = evento.target.value.trim();

        temporizador = setTimeout(() => {
            cargarUsuarios(1);
        }, 350);
    });
}

// INICIALIZACIÓN DEL PANEL

async function inicializarPanelAdmin() {
    try {
        // Verificar sesión y rol administrativo.
        estado.usuario = await requireAuth("admin");

        if (!estado.usuario) return;

        // Registrar eventos.
        inicializarEventosTablas();
        inicializarPestanas();
        inicializarBusquedaUsuarios();

        document.getElementById("category-form")
            .addEventListener("submit", guardarCategoria);

        document.getElementById("admin-confirm-action")
            .addEventListener("click", ejecutarConfirmacion);

        // Cargar contenido inicial.
        await Promise.all([
            cargarEstadisticas(),
            cargarUsuarios(1)
        ]);

    } catch (error) {
        console.error("Error inicializando el panel:", error);

        mostrarMensaje(
            "No se pudo inicializar el panel de administración.",
            "danger"
        );
    }
}

document.addEventListener("DOMContentLoaded", inicializarPanelAdmin);
