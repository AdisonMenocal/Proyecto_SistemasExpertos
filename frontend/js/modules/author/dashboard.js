
import { requireAuth } from "../../session/auth-guard.js";

import {
    getMyBlog,
    getDashboardStats,
    getRecentPosts,
    getRecentComments
} from "../../services/dashboard-service.js";

// Elementos del dashboard
const dashboardMain = document.querySelector(".dashboard-main");
const pageHeader = document.querySelector(".page-header");
const statsSection = document.querySelector(".stats-grid");
const contentSection = document.querySelector(".content-grid");

const publishedCount = document.getElementById("publishedCount");
const draftCount = document.getElementById("draftCount");
const commentsCount = document.getElementById("commentsCount");
const reactionsCount = document.getElementById("reactionsCount");

const recentPostsBody = document.getElementById("recentPostsBody");
const recentCommentsContainer = document.getElementById("recentCommentsContainer");

// Estado del dashboard
let blogDisponible = false;

// UTILIDADES

function crearElemento(etiqueta, clases = "", texto = "") {
    const elemento = document.createElement(etiqueta);

    if (clases) {
        elemento.className = clases;
    }

    if (texto) {
        elemento.textContent = texto;
    }

    return elemento;
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[caracter];
    });
}

function formatearFecha(fecha) {
    if (!fecha) return "Sin fecha";

    const fechaConvertida = new Date(fecha);

    if (Number.isNaN(fechaConvertida.getTime())) {
        return "Sin fecha";
    }

    return fechaConvertida.toLocaleDateString("es-HN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// ESTADOS DE CARGA Y ERROR

function crearContenedorEstado(id, elementoReferencia) {
    let contenedor = document.getElementById(id);

    if (contenedor) return contenedor;

    contenedor = crearElemento("div", "mb-3");
    contenedor.id = id;
    contenedor.setAttribute("aria-live", "polite");

    elementoReferencia.parentNode.insertBefore(
        contenedor,
        elementoReferencia
    );

    return contenedor;
}

const statsStatus = crearContenedorEstado(
    "statsStatus",
    statsSection
);

const postsStatus = crearContenedorEstado(
    "postsStatus",
    contentSection
);

function mostrarCargando(contenedor, mensaje) {
    contenedor.replaceChildren();

    const texto = crearElemento(
        "p",
        "text-secondary small mb-2",
        mensaje
    );

    contenedor.appendChild(texto);
}

function mostrarError(contenedor, mensaje, funcionReintento) {
    contenedor.replaceChildren();

    const alerta = crearElemento(
        "div",
        "alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-0"
    );

    const texto = crearElemento("span", "", mensaje);

    const boton = crearElemento(
        "button",
        "btn btn-outline-danger btn-sm",
        "Reintentar"
    );

    boton.type = "button";
    boton.addEventListener("click", funcionReintento);

    alerta.append(texto, boton);
    contenedor.appendChild(alerta);
}

function mostrarExitoCarga(contenedor) {
    contenedor.replaceChildren();
}

// ESTADÍSTICAS DEL DASHBOARD

function mostrarEstadisticas(estadisticas) {
    publishedCount.textContent = estadisticas.publicados ?? 0;
    draftCount.textContent = estadisticas.borradores ?? 0;
    commentsCount.textContent = estadisticas.comentarios ?? 0;
    reactionsCount.textContent = estadisticas.meGusta ?? 0;
}

async function cargarEstadisticas() {
    mostrarCargando(statsStatus, "Cargando estadísticas...");

    try {
        const respuesta = await getDashboardStats();

        mostrarEstadisticas(respuesta.data || {});
        mostrarExitoCarga(statsStatus);

    } catch (error) {
        console.error("Error cargando estadísticas:", error);

        mostrarError(
            statsStatus,
            "No se pudieron cargar las estadísticas.",
            cargarEstadisticas
        );
    }
}

//ULTIMOS BORRADORES DEL DASHBOARD

function mostrarPublicaciones(publicaciones) {
    recentPostsBody.replaceChildren();

    // El encabezado de acciones se agrega una sola vez.
    const encabezado = document.querySelector(
        ".panel-card .table thead tr"
    );

    if (encabezado && encabezado.cells.length === 3) {
        encabezado.appendChild(
            crearElemento("th", "", "Acciones")
        );
    }

    if (!Array.isArray(publicaciones) || publicaciones.length === 0) {
        const fila = crearElemento("tr");
        const celda = crearElemento(
            "td",
            "text-center py-4",
            "Todavía no tienes borradores pendientes."
        );

        celda.colSpan = 4;
        fila.appendChild(celda);
        recentPostsBody.appendChild(fila);

        return;
    }

    publicaciones.forEach(publicacion => {
        const fila = crearElemento("tr");

        const celdaTitulo = crearElemento("td");
        celdaTitulo.textContent = publicacion.titulo || "Sin título";

        const celdaEstado = crearElemento("td");
        const estado = publicacion.estado || "borrador";

        const etiquetasEstado = {
            publicado: "Publicado",
            borrador: "Borrador",
            archivado: "Archivado"
        };

        const etiqueta = crearElemento(
            "span",
            `status ${escaparHTML(estado)}`,
            etiquetasEstado[estado] || estado
        );

        celdaEstado.appendChild(etiqueta);

        const celdaFecha = crearElemento(
            "td",
            "",
            formatearFecha(publicacion.actualizadoEn)
        );

        const celdaAcciones = crearElemento("td");

        const botonEditar = crearElemento(
            "a",
            "btn btn-sm btn-primary",
            "Continuar editando"
        );

        botonEditar.href =
            `./new-post.html?id=${encodeURIComponent(publicacion.id)}`;

        celdaAcciones.appendChild(botonEditar);

        fila.append(
            celdaTitulo,
            celdaEstado,
            celdaFecha,
            celdaAcciones
        );

        recentPostsBody.appendChild(fila);
    });
}



// --------------------------------------------------
// COMENTARIOS RECIENTES DEL DASHBOARD
// --------------------------------------------------

/* Obtener las iniciales del autor para el avatar */
function obtenerIniciales(nombre) {
    if (!nombre) return "?";

    return nombre
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(palabra => palabra.charAt(0).toUpperCase())
        .join("");
}

/* Mostrar estado de carga */
function mostrarCargaComentarios() {
    recentCommentsContainer.replaceChildren();

    const placeholder = crearElemento(
        "div",
        "page-placeholder"
    );

    const mensaje = crearElemento(
        "p",
        "mb-0",
        "Cargando comentarios recientes..."
    );

    placeholder.appendChild(mensaje);
    recentCommentsContainer.appendChild(placeholder);
}

/* Mostrar cuando no existen comentarios */
function mostrarComentariosVacios() {
    recentCommentsContainer.replaceChildren();

    const placeholder = crearElemento(
        "div",
        "page-placeholder"
    );

    const mensaje = crearElemento(
        "p",
        "mb-0",
        "Todavía no has recibido comentarios en tus publicaciones."
    );

    placeholder.appendChild(mensaje);
    recentCommentsContainer.appendChild(placeholder);
}

/* Mostrar errores al consultar comentarios */
function mostrarErrorComentarios() {
    recentCommentsContainer.replaceChildren();

    const alerta = crearElemento(
        "div",
        "alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-0"
    );

    const mensaje = crearElemento(
        "span",
        "",
        "No se pudieron cargar los comentarios recientes."
    );

    const boton = crearElemento(
        "button",
        "btn btn-outline-danger btn-sm",
        "Reintentar"
    );

    boton.type = "button";
    boton.addEventListener("click", cargarComentarios);

    alerta.append(mensaje, boton);
    recentCommentsContainer.appendChild(alerta);
}

/* Construir y mostrar los comentarios */
function mostrarComentarios(comentarios) {

    recentCommentsContainer.replaceChildren();

    // Validar si existen comentarios
    if (!Array.isArray(comentarios) || comentarios.length === 0) {
        mostrarComentariosVacios();
        return;
    }

    const lista = crearElemento("div", "comment-list");

    comentarios.forEach(comentario => {

        const elemento = crearElemento("article", "comment");

        // Avatar del usuario
        const avatar = crearElemento(
            "div",
            "avatar",
            obtenerIniciales(comentario.autor?.nombre)
        );

        // Contenedor de información
        const contenido = crearElemento("div", "flex-grow-1");

        // Información del autor
        const metadatos = crearElemento("div", "comment-meta");

        const autor = crearElemento(
            "strong",
            "",
            comentario.autor?.nombre || "Usuario"
        );

        const fecha = crearElemento(
            "span",
            "",
            ` · ${formatearFecha(comentario.creadoEn)}`
        );

        metadatos.append(autor, fecha);

        // Texto del comentario
        const texto = crearElemento(
            "p",
            "comment-text mb-1",
            comentario.texto || "Sin contenido"
        );

        // Publicación donde se realizó el comentario
        const publicacion = crearElemento(
            "small",
            "text-secondary",
            `En: ${comentario.publicacion?.titulo || "Publicación sin título"}`
        );

        contenido.append(
            metadatos,
            texto,
            publicacion
        );

        elemento.append(avatar, contenido);

        lista.appendChild(elemento);
    });

    recentCommentsContainer.appendChild(lista);
}

/* Consultar comentarios recientes */
async function cargarComentarios() {

    mostrarCargaComentarios();

    try {

        const respuesta = await getRecentComments();

        console.log(
            "Comentarios recibidos:",
            respuesta.data
        );

        mostrarComentarios(respuesta.data || []);

    } catch (error) {

        console.error(
            "Error cargando comentarios recientes:",
            error
        );

        mostrarErrorComentarios();
    }
}


async function cargarPublicaciones() {
    mostrarCargando(postsStatus, "Cargando últimos borradores...");

    recentPostsBody.replaceChildren();

    const filaCarga = crearElemento("tr");
    const celdaCarga = crearElemento(
        "td",
        "text-center py-4",
        "Cargando borradores..."
    );

    celdaCarga.colSpan = 4;
    filaCarga.appendChild(celdaCarga);
    recentPostsBody.appendChild(filaCarga);

    try {
        const respuesta = await getRecentPosts();

        mostrarPublicaciones(respuesta.data || []);
        mostrarExitoCarga(postsStatus);

    } catch (error) {
        console.error("Error cargando borradores:", error);

        recentPostsBody.replaceChildren();

        const filaError = crearElemento("tr");
        const celdaError = crearElemento(
            "td",
            "text-center text-danger py-4",
            "No se pudieron cargar los borradores."
        );

        celdaError.colSpan = 4;
        filaError.appendChild(celdaError);
        recentPostsBody.appendChild(filaError);

        mostrarError(
            postsStatus,
            "Ocurrió un error al consultar tus borradores.",
            cargarPublicaciones
        );
    }
}

//ESTADO CUANDO EL AUTOR NO TIENE BLOG

function mostrarAvisoSinBlog() {
    // Ocultar el contenido habitual del dashboard.
    pageHeader?.classList.add("d-none");
    statsStatus.classList.add("d-none");
    postsStatus.classList.add("d-none");
    statsSection.classList.add("d-none");
    contentSection.classList.add("d-none");

    const aviso = crearElemento(
        "section",
        "container py-5 text-center"
    );

    aviso.id = "noBlogNotice";

    const titulo = crearElemento(
        "h2",
        "mb-3",
        "Aún no tienes blog"
    );

    const descripcion = crearElemento(
        "p",
        "text-secondary mb-4",
        "Para comenzar a publicar tus artículos, primero debes crear tu blog."
    );

    const boton = crearElemento(
        "a",
        "btn btn-primary",
        "Crear mi blog"
    );

    boton.href = "./my-blog.html";

    aviso.append(titulo, descripcion, boton);

    dashboardMain.appendChild(aviso);
}

// «Ver mi blog» lleva a la página pública del blog (blog.html está en la raíz del frontend)
function conectarVerMiBlog(blog) {
    const enlace = document.getElementById("verMiBlog");

    if (!enlace || !blog || !blog.slug) return;

    enlace.href = `../../blog.html?slug=${encodeURIComponent(blog.slug)}`;
}

// CONSULTA DEL BLOG

async function cargarBlog() {
    try {
        const respuesta = await getMyBlog();

        blogDisponible = Boolean(respuesta.data);

        if (!blogDisponible) {
            mostrarAvisoSinBlog();
            return false;
        }

        return true;

    } catch (error) {
        console.error("Error consultando el blog:", error);

        pageHeader?.classList.add("d-none");
        statsSection.classList.add("d-none");
        contentSection.classList.add("d-none");

        let aviso = document.getElementById("blogStatus");

        if (!aviso) {
            aviso = crearElemento("div", "mb-4");
            aviso.id = "blogStatus";
            dashboardMain.appendChild(aviso);
        }

        mostrarError(
            aviso,
            "No se pudo comprobar si tienes un blog.",
            iniciarDashboard
        );

        return false;
    }
}

// INICIALIZACIÓN
async function iniciarDashboard() {
    const usuario = await requireAuth("autor");

    if (!usuario) return;

    // Restaurar la vista normal al reintentar la consulta del blog.
    document.getElementById("noBlogNotice")?.remove();
    document.getElementById("blogStatus")?.remove();

    pageHeader?.classList.remove("d-none");
    statsSection.classList.remove("d-none");
    contentSection.classList.remove("d-none");
    statsStatus.classList.remove("d-none");
    postsStatus.classList.remove("d-none");
    mostrarCargaComentarios();

    // Consultar blog, estadísticas y borradores en paralelo.
    const resultados = await Promise.allSettled([
        getMyBlog(),
        getDashboardStats(),
        getRecentPosts(),
        getRecentComments()
    ]);

    const [blogResultado, statsResultado, postsResultado, commentsResultado] = resultados;

    // Si no se pudo consultar el blog, no mostrar datos parciales.
    if (blogResultado.status === "rejected") {
        console.error("Error consultando el blog:", blogResultado.reason);

        pageHeader?.classList.add("d-none");
        statsSection.classList.add("d-none");
        contentSection.classList.add("d-none");

        let aviso = document.getElementById("blogStatus");

        if (!aviso) {
            aviso = crearElemento("div", "mb-4");
            aviso.id = "blogStatus";
            dashboardMain.appendChild(aviso);
        }

        mostrarError(
            aviso,
            "No se pudo comprobar si tienes un blog.",
            iniciarDashboard
        );

        return;
    }

    // Si el autor no tiene blog, mostrar únicamente el aviso.
    blogDisponible = Boolean(blogResultado.value.data);

    if (!blogDisponible) {
        mostrarAvisoSinBlog();
        return;
    }

    conectarVerMiBlog(blogResultado.value.data);

    // Mostrar estadísticas independientemente del resultado de borradores.
    if (statsResultado.status === "fulfilled") {
        mostrarEstadisticas(statsResultado.value.data || {});
        mostrarExitoCarga(statsStatus);
    } else {
        console.error(
            "Error cargando estadísticas:",
            statsResultado.reason
        );

        mostrarError(
            statsStatus,
            "No se pudieron cargar las estadísticas.",
            cargarEstadisticas
        );
    }

    // Mostrar borradores independientemente del resultado de estadísticas.
    if (postsResultado.status === "fulfilled") {
        mostrarPublicaciones(postsResultado.value.data || []);
        mostrarExitoCarga(postsStatus);
    } else {
        console.error(
            "Error cargando borradores:",
            postsResultado.reason
        );

        recentPostsBody.replaceChildren();

        const fila = crearElemento("tr");
        const celda = crearElemento(
            "td",
            "text-center text-danger py-4",
            "No se pudieron cargar los borradores."
        );

        celda.colSpan = 4;
        fila.appendChild(celda);
        recentPostsBody.appendChild(fila);

        mostrarError(
            postsStatus,
            "Ocurrió un error al consultar tus borradores.",
            cargarPublicaciones
        );
    }


    // Mostrar comentarios recientes
    if (commentsResultado.status === "fulfilled") {

        const comentarios = commentsResultado.value.data;

        if (Array.isArray(comentarios)) {

            mostrarComentarios(comentarios);

        } else {

            console.error(
                "La respuesta de comentarios no tiene el formato esperado:",
                commentsResultado.value
            );

            mostrarErrorComentarios();
        }

    } else {

        console.error(
            "Error cargando comentarios:",
            commentsResultado.reason
        );

        mostrarErrorComentarios();
    }

}

iniciarDashboard();
