
import { requireAuth } from "../../session/auth-guard.js";

import {
    obtenerMisPublicaciones,
    cambiarEstadoPublicacion,
    archivarPublicacion,
    obtenerEstadisticasAutor
} from "../../services/posts-service.js";

/* Elementos del DOM */
const tablaPublicaciones = document.getElementById("postsTableBody");
const buscador = document.getElementById("searchPost");
const filtros = document.getElementById("postsFilters");
const paginacion = document.getElementById("pagination");
const informacionPaginacion = document.getElementById("paginationInfo");
const alerta = document.getElementById("postsAlert");

const contadorTodas = document.getElementById("countAll");
const contadorPublicadas = document.getElementById("countPublished");
const contadorBorradores = document.getElementById("countDraft");
const contadorArchivadas = document.getElementById("countArchived");

/* Modal de confirmación */
const modalArchivoElemento = document.getElementById("confirmarArchivoModal");
const modalArchivo = new bootstrap.Modal(modalArchivoElemento);
const mensajeArchivo = document.getElementById("confirmarArchivoMensaje");
const botonConfirmarArchivo = document.getElementById("confirmarArchivoBoton");

let publicacionPendienteArchivar = null;
let paginacionDatos = null;

/* Configuración */
const PUBLICACIONES_POR_PAGINA = 5;

const mensajesVacios = {
    todos: "Todavía no tienes publicaciones.",
    borrador: "No tienes borradores.",
    publicado: "Todavía no tienes publicaciones publicadas.",
    archivado: "No tienes publicaciones archivadas."
};

/* Estado de la pantalla */
let publicaciones = [];
let filtroActual = "todos";
let paginaActual = 1;
let terminoBusqueda = "";
let cargando = false;

/* Mostrar alertas */
function mostrarAlerta(mensaje, tipo = "danger") {
    alerta.textContent = mensaje;
    alerta.className = `alert alert-${tipo}`;
}

function ocultarAlerta() {
    alerta.textContent = "";
    alerta.className = "alert d-none";
}

/* Escapar contenido HTML */
function escaparHTML(valor) {
    return String(valor ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

/* Normalizar valores de las pestañas */
function normalizarFiltro(filtro) {
    const equivalencias = {
        all: "todos",
        todos: "todos",
        published: "publicado",
        publicado: "publicado",
        draft: "borrador",
        borrador: "borrador",
        archived: "archivado",
        archivado: "archivado"
    };

    return equivalencias[filtro] || "todos";
}

/* Obtener propiedades de una publicación */
function obtenerEstado(publicacion) {
    return publicacion.estado || "borrador";
}

function obtenerTitulo(publicacion) {
    return publicacion.titulo || "Sin título";
}

function obtenerCategoria(publicacion) {
    return publicacion.categoria?.nombre || "Sin categoría";
}

/* Fecha según el estado */
function obtenerFecha(publicacion) {
    const fechaReferencia = publicacion.estado === "publicado"
        ? publicacion.fechaPublicacion
        : publicacion.actualizadoEn;

    if (!fechaReferencia) return "—";

    const fecha = new Date(fechaReferencia);

    if (Number.isNaN(fecha.getTime())) return "—";

    const hoy = new Date();

    if (
        fecha.getDate() === hoy.getDate() &&
        fecha.getMonth() === hoy.getMonth() &&
        fecha.getFullYear() === hoy.getFullYear()
    ) {
        return "Hoy";
    }

    return fecha.toLocaleDateString("es-HN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

/* Obtener texto del estado */
function obtenerTextoEstado(estado) {
    const estados = {
        publicado: "Publicado",
        borrador: "Borrador",
        archivado: "Archivado"
    };

    return estados[estado] || "Desconocido";
}

/* Consultar contadores del backend */
function actualizarContadores(estadisticas) {
    const publicados = estadisticas.publicados ?? 0;
    const borradores = estadisticas.borradores ?? 0;
    const archivados = estadisticas.archivados ?? 0;

    contadorTodas.textContent =
        `(${publicados + borradores + archivados})`;

    contadorPublicadas.textContent = `(${publicados})`;
    contadorBorradores.textContent = `(${borradores})`;
    contadorArchivadas.textContent = `(${archivados})`;
}

/* Cargar publicaciones según la pestaña y página */
async function cargarPublicaciones({ limpiarAlerta = true } = {}) {
    if (cargando) return;

    cargando = true;

    tablaPublicaciones.innerHTML = `
        <tr>
            <td colspan="5" class="loading-cell">
                Cargando publicaciones...
            </td>
        </tr>
    `;

    paginacion.innerHTML = "";
    informacionPaginacion.textContent = "";
    if (limpiarAlerta) {
        ocultarAlerta();
    }

    try {
        const estado = filtroActual === "todos"
            ? ""
            : filtroActual;

        const [respuestaPublicaciones, respuestaEstadisticas] =
            await Promise.all([
                obtenerMisPublicaciones({
                    estado,
                    pagina: paginaActual,
                    limite: PUBLICACIONES_POR_PAGINA
                }),
                obtenerEstadisticasAutor()
            ]);

        publicaciones = respuestaPublicaciones.data || [];
        paginacionDatos = respuestaPublicaciones.paginacion || {
            pagina: paginaActual,
            limite: PUBLICACIONES_POR_PAGINA,
            total: publicaciones.length,
            totalPaginas: 1
        };

        actualizarContadores(respuestaEstadisticas.data || {});
        mostrarPublicaciones();
        return true;

    } catch (error) {
        console.error("Error cargando publicaciones:", error);

        publicaciones = [];
        paginacionDatos = null;

        tablaPublicaciones.innerHTML = `
            <tr>
                <td colspan="5" class="empty-cell">
                    No fue posible cargar las publicaciones.
                </td>
            </tr>
        `;

        informacionPaginacion.textContent = "";
        paginacion.innerHTML = "";

        mostrarAlerta(
            error.message || "Error al cargar las publicaciones.",
            "danger"
        );
        return false;

    } finally {
        cargando = false;
    }
}

/* Aplicar búsqueda a los registros de la página actual */
function obtenerPublicacionesFiltradas() {
    if (!terminoBusqueda) return publicaciones;

    return publicaciones.filter(publicacion =>
        obtenerTitulo(publicacion)
            .toLowerCase()
            .includes(terminoBusqueda.toLowerCase())
    );
}

/* Mostrar etiqueta de moderación cuando el backend la proporcione */
function mostrarEstadoModeracion(publicacion) {
    if (publicacion.ocultoPorAdmin !== true) {
        return "";
    }

    return `
        <span class="moderation-status">
            Oculto por moderación
        </span>
    `;
}

/* Mostrar publicaciones */
function mostrarPublicaciones() {
    const publicacionesFiltradas = obtenerPublicacionesFiltradas();

    if (publicacionesFiltradas.length === 0) {
        const mensaje = terminoBusqueda
            ? "No se encontraron publicaciones con ese título."
            : mensajesVacios[filtroActual];

        tablaPublicaciones.innerHTML = `
            <tr>
                <td colspan="5" class="empty-cell">
                    <p>${escaparHTML(mensaje)}</p>
                    <a href="new-post.html" class="btn btn-primary btn-sm">
                        Nuevo artículo
                    </a>
                </td>
            </tr>
        `;

        informacionPaginacion.textContent =
            `Mostrando 0 de ${paginacionDatos?.total ?? 0}`;

        mostrarPaginacion(paginacionDatos?.totalPaginas ?? 0);
        return;
    }

    tablaPublicaciones.innerHTML = publicacionesFiltradas.map(publicacion => {
        const estado = obtenerEstado(publicacion);

        return `
            <tr>
                <td class="post-title-cell">
                    ${escaparHTML(obtenerTitulo(publicacion))}
                    ${mostrarEstadoModeracion(publicacion)}
                </td>

                <td>
                    <span class="post-status status-${escaparHTML(estado)}">
                        ${escaparHTML(obtenerTextoEstado(estado))}
                    </span>
                </td>

                <td class="post-category">
                    ${escaparHTML(obtenerCategoria(publicacion))}
                </td>

                <td class="post-date">
                    ${escaparHTML(obtenerFecha(publicacion))}
                </td>

                <td>
                    ${mostrarAcciones(publicacion, estado)}
                </td>
            </tr>
        `;
    }).join("");

    const pagina = paginacionDatos?.pagina ?? paginaActual;
    const limite = paginacionDatos?.limite ?? PUBLICACIONES_POR_PAGINA;
    const total = paginacionDatos?.total ?? publicaciones.length;

    const desde = (pagina - 1) * limite + 1;
    const hasta = Math.min(
        desde + publicaciones.length - 1,
        total
    );

    informacionPaginacion.textContent =
        `Mostrando ${desde}–${hasta} de ${total}`;

    mostrarPaginacion(paginacionDatos?.totalPaginas ?? 1);
}

/* Mostrar acciones según el estado */
function mostrarAcciones(publicacion, estado) {
    const id = escaparHTML(publicacion.id);

    let acciones = `<div class="post-actions">`;

    // Los borradores pueden editarse, publicarse o archivarse.
    if (estado === "borrador") {
        acciones += `
            <a
                href="new-post.html?id=${encodeURIComponent(publicacion.id)}"
                class="post-action post-action-edit"
            >
                Editar
            </a>

            <button
                type="button"
                class="post-action post-action-publish"
                data-accion="publicar"
                data-id="${id}"
            >
                Publicar
            </button>

            <button
                type="button"
                class="post-action post-action-danger"
                data-accion="archivar"
                data-id="${id}"
            >
                Archivar
            </button>
        `;
    }

    // Las publicaciones publicadas pueden editarse,
    // despublicarse o archivarse.
    if (estado === "publicado") {
        acciones += `
            <a
                href="new-post.html?id=${encodeURIComponent(publicacion.id)}"
                class="post-action post-action-edit"
            >
                Editar
            </a>

            ${
                publicacion.ocultoPorAdmin !== true && publicacion.slug
                    ? `
                        <a
                            href="../../articulo.html?slug=${encodeURIComponent(publicacion.slug)}"
                            class="post-action post-action-view"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Ver
                        </a>
                    `
                    : ""
            }

            <button
                type="button"
                class="post-action post-action-unpublish"
                data-accion="despublicar"
                data-id="${id}"
            >
                Despublicar
            </button>

            <button
                type="button"
                class="post-action post-action-danger"
                data-accion="archivar"
                data-id="${id}"
            >
                Archivar
            </button>
        `;
    }

    // Las publicaciones archivadas únicamente pueden
    // restaurarse como borradores.
    if (estado === "archivado") {
        acciones += `
            <button
                type="button"
                class="post-action post-action-restore"
                data-accion="restaurar"
                data-id="${id}"
            >
                Restaurar como borrador
            </button>
        `;
    }

    acciones += "</div>";

    return acciones;
}


/* Mostrar paginación del servidor */
function mostrarPaginacion(totalPaginas) {
    paginacion.innerHTML = "";

    if (totalPaginas <= 1) return;

    const pagina = paginacionDatos?.pagina ?? paginaActual;

    paginacion.appendChild(
        crearElementoPagina("← Anterior", pagina - 1, pagina === 1)
    );

    for (let numero = 1; numero <= totalPaginas; numero++) {
        paginacion.appendChild(
            crearElementoPagina(
                String(numero),
                numero,
                false,
                numero === pagina
            )
        );
    }

    paginacion.appendChild(
        crearElementoPagina(
            "Siguiente →",
            pagina + 1,
            pagina === totalPaginas
        )
    );
}

/* Crear elemento de paginación */
function crearElementoPagina(texto, pagina, deshabilitado, activo = false) {
    const elemento = document.createElement("li");

    elemento.className = `page-item ${deshabilitado ? "disabled" : ""} ${
        activo ? "active" : ""
    }`;

    const boton = document.createElement("button");

    boton.type = "button";
    boton.className = "page-link";
    boton.textContent = texto;
    boton.disabled = deshabilitado;

    if (!deshabilitado) {
        boton.addEventListener("click", () => {
            paginaActual = pagina;
            cargarPublicaciones();
        });
    }

    elemento.appendChild(boton);

    return elemento;
}

/* Mostrar confirmación de archivado */
function mostrarConfirmacionArchivo(publicacion) {
    publicacionPendienteArchivar = publicacion;

    mensajeArchivo.textContent =
        `La publicación "${obtenerTitulo(publicacion)}" se archivará. Podrás restaurarla posteriormente.`;

    modalArchivo.show();
}

/* Ejecutar acciones de publicación */
async function ejecutarAccion(accion, id) {
    const publicacion = publicaciones.find(
        elemento => String(elemento.id) === String(id)
    );

    if (!publicacion || cargando) return;

    const titulo = obtenerTitulo(publicacion);

    let mensajeConfirmacion = "";
    let operacion;

    switch (accion) {
        case "publicar":
            mensajeConfirmacion = `¿Deseas publicar "${titulo}"?`;
            operacion = () => cambiarEstadoPublicacion(id, true);
            break;

        case "despublicar":
            mensajeConfirmacion = `¿Deseas despublicar "${titulo}"?`;
            operacion = () => cambiarEstadoPublicacion(id, false);
            break;

        case "restaurar":
            mensajeConfirmacion =
                `¿Deseas restaurar "${titulo}" como borrador?`;

            operacion = () => cambiarEstadoPublicacion(id, false);
            break;

        case "archivar":
            mostrarConfirmacionArchivo(publicacion);
            return;

        default:
            return;
    }

    if (!window.confirm(mensajeConfirmacion)) return;

    try {
        ocultarAlerta();

        await operacion();

        const recargaCorrecta = await cargarPublicaciones({
            limpiarAlerta: false
        });

        if (recargaCorrecta) {
            mostrarAlerta(
                accion === "publicar"
                    ? "La publicación se publicó correctamente."
                    : accion === "despublicar"
                        ? "La publicación se despublicó correctamente."
                        : "La publicación se restauró como borrador.",
                "success"
            );
        }

    } catch (error) {
        console.error("Error ejecutando operación:", error);

        mostrarAlerta(
            error.message || "No fue posible realizar la operación.",
            "danger"
        );
    }
}

/* Escuchar acciones de la tabla */
tablaPublicaciones.addEventListener("click", async evento => {
    const boton = evento.target.closest("[data-accion]");

    if (!boton) return;

    await ejecutarAccion(
        boton.dataset.accion,
        boton.dataset.id
    );
});

/* Confirmar archivado */
botonConfirmarArchivo.addEventListener("click", async () => {
    if (!publicacionPendienteArchivar || cargando) return;

    const id = publicacionPendienteArchivar.id;

    botonConfirmarArchivo.disabled = true;
    botonConfirmarArchivo.textContent = "Archivando...";

    try {
        ocultarAlerta();

        await archivarPublicacion(id);

        modalArchivo.hide();
        publicacionPendienteArchivar = null;

        const recargaCorrecta = await cargarPublicaciones({
            limpiarAlerta: false
        });

        if (recargaCorrecta) {
            mostrarAlerta(
                "La publicación se archivó correctamente.",
                "success"
            );
        }

    } catch (error) {
        console.error("Error al archivar la publicación:", error);

        mostrarAlerta(
            error.message || "No se pudo archivar la publicación.",
            "danger"
        );

    } finally {
        botonConfirmarArchivo.disabled = false;
        botonConfirmarArchivo.textContent = "Sí, archivar";
    }
});

/* Limpiar publicación pendiente al cerrar el modal */
modalArchivoElemento.addEventListener("hidden.bs.modal", () => {
    publicacionPendienteArchivar = null;
});

/* Manejar pestañas */
filtros.addEventListener("click", evento => {
    const boton = evento.target.closest("[data-filter]");

    if (!boton) return;

    filtroActual = normalizarFiltro(boton.dataset.filter);
    paginaActual = 1;
    terminoBusqueda = "";
    buscador.value = "";

    filtros.querySelectorAll(".filter-btn").forEach(elemento => {
        elemento.classList.remove("active");
    });

    boton.classList.add("active");

    cargarPublicaciones();
});

/* Manejar búsqueda */
buscador.addEventListener("input", evento => {
    terminoBusqueda = evento.target.value.trim();
    mostrarPublicaciones();
});

/* Inicializar pantalla */
async function inicializarPublicaciones() {
    const usuario = await requireAuth("autor");

    if (!usuario) return;

    await cargarPublicaciones();
}

inicializarPublicaciones();
