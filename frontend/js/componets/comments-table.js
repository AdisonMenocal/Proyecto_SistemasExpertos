
import {
    obtenerComentarios,
    cambiarEstadoComentario as cambiarEstadoComentarioServicio
} from "../services/comments-service.js";

/**
 * Componente reutilizable para consultar y moderar comentarios.
 *
 * Puede utilizarse en:
 * - Panel del autor: /me/comments
 * - Panel del administrador: /admin/comments
 */
export class CommentsTable {

    constructor({
        rutaConsulta,
        rutaModeracion = "/comments",
        crearEnlaceArticulo = null,
        limite = 20
    }) {
        this.rutaConsulta = rutaConsulta;
        this.rutaModeracion = rutaModeracion;
        this.crearEnlaceArticulo = crearEnlaceArticulo;
        this.limite = limite;

        // Elementos de la pantalla
        this.commentsList = document.getElementById("commentsList");
        this.commentsFilters = document.getElementById("commentsFilters");
        this.commentsAlert = document.getElementById("commentsAlert");

        this.paginationInfo = document.getElementById("paginationInfo");
        this.commentsPagination = document.getElementById("commentsPagination");

        this.countAll = document.getElementById("countAll");
        this.countVisible = document.getElementById("countVisible");
        this.countHidden = document.getElementById("countHidden");

        // Estado del componente
        this.filtroActual = "";
        this.paginaActual = 1;
        this.totalPaginas = 1;
        this.cargando = false;

        this.inicializar();
    }

    // UTILIDADES
    escaparHTML(valor) {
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

    obtenerIniciales(nombre) {
        return String(nombre || "Usuario")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(parte => parte.charAt(0).toUpperCase())
            .join("");
    }

    formatearFecha(fecha) {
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

    // ---------------------------------------------
    // ALERTAS
    // ---------------------------------------------

    mostrarAlerta(mensaje, tipo = "success") {
        this.commentsAlert.textContent = mensaje;
        this.commentsAlert.className = `alert alert-${tipo}`;
    }

    ocultarAlerta() {
        this.commentsAlert.textContent = "";
        this.commentsAlert.className = "alert d-none";
    }

    // ---------------------------------------------
    // ESTADOS DE LA TABLA
    // ---------------------------------------------

    mostrarCarga() {
        this.commentsList.innerHTML = `
            <tr>
                <td colspan="6" class="comments-loading-cell">
                    <span class="spinner-border spinner-border-sm"
                          role="status"
                          aria-hidden="true"></span>
                    <span>Cargando comentarios...</span>
                </td>
            </tr>
        `;
    }

    mostrarVacio() {
        let mensaje = "Tus artículos aún no tienen comentarios";

        if (this.filtroActual === "visible") {
            mensaje = "No tienes comentarios visibles.";
        }

        if (this.filtroActual === "oculto") {
            mensaje = "No tienes comentarios ocultos.";
        }

        this.commentsList.innerHTML = `
            <tr>
                <td colspan="6" class="comments-empty-cell">
                    <strong>Sin comentarios</strong>
                    <p>${this.escaparHTML(mensaje)}</p>
                </td>
            </tr>
        `;
    }

    mostrarError(error) {
        this.commentsList.innerHTML = `
            <tr>
                <td colspan="6" class="comments-empty-cell">
                    <strong>No se pudieron cargar los comentarios</strong>
                    <p>${this.escaparHTML(
                        error.message || "Intenta nuevamente."
                    )}</p>
                    <button
                        type="button"
                        class="btn btn-outline-primary btn-sm"
                        data-accion="reintentar">
                        Reintentar
                    </button>
                </td>
            </tr>
        `;

        this.paginationInfo.textContent = "";
        this.commentsPagination.innerHTML = "";
    }

    // CONSULTAR COMENTARIOS
    async consultarComentarios({
        estado = "",
        pagina = 1,
        limite = this.limite
    } = {}) {
        return await obtenerComentarios({
            ruta: this.rutaConsulta,
            estado,
            pagina,
            limite
        });
    }

    // ACTUALIZAR CONTADORES
    async actualizarContadores() {

        const consultas = await Promise.allSettled([
            this.consultarComentarios({
                pagina: 1,
                limite: 1
            }),

            this.consultarComentarios({
                estado: "visible",
                pagina: 1,
                limite: 1
            }),

            this.consultarComentarios({
                estado: "oculto",
                pagina: 1,
                limite: 1
            })
        ]);

        const contadores = [
            this.countAll,
            this.countVisible,
            this.countHidden
        ];

        consultas.forEach((resultado, index) => {

            if (resultado.status === "fulfilled") {

                const total = resultado.value.paginacion?.total ?? 0;

                contadores[index].textContent = total;
            } else {
                console.error(
                    "Error actualizando contador:",
                    resultado.reason
                );
            }

        });
    }

    // ---------------------------------------------
    // OBTENER ENLACE DEL ARTÍCULO
    // ---------------------------------------------

    obtenerEnlaceArticulo(publicacion) {
        if (
            !publicacion?.slug ||
            typeof this.crearEnlaceArticulo !== "function"
        ) {
            return `
                <span class="comment-publication">
                    ${this.escaparHTML(
                        publicacion?.titulo || "Artículo no disponible"
                    )}
                </span>
            `;
        }

        const url = this.crearEnlaceArticulo(publicacion.slug);

        return `
            <a
                href="${this.escaparHTML(url)}"
                class="comment-publication">
                ${this.escaparHTML(
                    publicacion.titulo || "Artículo"
                )}
            </a>
        `;
    }

    // ---------------------------------------------
    // CONSTRUIR FILA DE COMENTARIO
    // ---------------------------------------------

    crearFilaComentario(comentario) {
        const autor = comentario.autor || {};
        const publicacion = comentario.publicacion || {};

        const estaOculto = comentario.estado === "oculto";

        const estado = estaOculto ? "hidden" : "visible";
        const textoEstado = estaOculto ? "Oculto" : "Visible";

        const accion = estaOculto ? "mostrar" : "ocultar";
        const textoAccion = estaOculto ? "Mostrar" : "Ocultar";

        const fila = `
            <tr data-id="${this.escaparHTML(comentario.id)}">

                <td>
                    <div class="comment-user">

                        <div class="comment-avatar">
                            ${this.escaparHTML(
                                this.obtenerIniciales(autor.nombre)
                            )}
                        </div>

                        <div class="comment-author-info">
                            <span class="comment-author-name">
                                ${this.escaparHTML(
                                    autor.nombre || "Usuario"
                                )}
                            </span>
                        </div>

                    </div>
                </td>

                <td>
                    <p class="comment-text">${this.escaparHTML(
                        String(comentario.texto ?? "").trim()
                    )}</p>
                </td>

                <td>
                    ${this.obtenerEnlaceArticulo(publicacion)}
                </td>

                <td>
                    <span class="comment-date">
                        ${this.escaparHTML(
                            this.formatearFecha(comentario.creadoEn)
                        )}
                    </span>
                </td>

                <td>
                    <span class="comment-status ${estado}">
                        ${textoEstado}
                    </span>
                </td>

                <td>
                    <button
                        type="button"
                        class="comment-action-btn"
                        data-accion="${accion}"
                        data-id="${this.escaparHTML(comentario.id)}">
                        ${textoAccion}
                    </button>
                </td>

            </tr>
        `;

        return fila;
    }

    // ---------------------------------------------
    // MOSTRAR COMENTARIOS
    // ---------------------------------------------

    mostrarComentarios(comentarios) {
        if (!Array.isArray(comentarios) || comentarios.length === 0) {
            this.mostrarVacio();
            return;
        }

        this.commentsList.innerHTML = comentarios
            .map(comentario => this.crearFilaComentario(comentario))
            .join("");
    }

    // ---------------------------------------------
    // INFORMACIÓN DE PAGINACIÓN
    // ---------------------------------------------

    actualizarInformacionPaginacion(datos) {
        const total = datos.total;

        this.totalPaginas = Math.max(1, datos.totalPaginas);

        const inicio = total === 0
            ? 0
            : (this.paginaActual - 1) * this.limite + 1;

        const final = Math.min(
            this.paginaActual * this.limite,
            total
        );

        this.paginationInfo.textContent =
            `Mostrando ${inicio}–${final} de ${total}`;
    }

    mostrarPaginacion() {
        let botones = `
            <li class="page-item ${this.paginaActual <= 1 ? "disabled" : ""}">
                <button
                    class="page-link"
                    type="button"
                    data-pagina="${this.paginaActual - 1}"
                    ${this.paginaActual <= 1 ? "disabled" : ""}>
                    ← Anterior
                </button>
            </li>
        `;

        const inicio = Math.max(1, this.paginaActual - 2);
        const final = Math.min(
            this.totalPaginas,
            this.paginaActual + 2
        );

        for (let pagina = inicio; pagina <= final; pagina++) {
            botones += `
                <li class="page-item ${pagina === this.paginaActual ? "active" : ""}">
                    <button
                        class="page-link"
                        type="button"
                        data-pagina="${pagina}"
                        ${pagina === this.paginaActual
                            ? 'aria-current="page"'
                            : ""}>
                        ${pagina}
                    </button>
                </li>
            `;
        }

        botones += `
            <li class="page-item ${this.paginaActual >= this.totalPaginas ? "disabled" : ""}">
                <button
                    class="page-link"
                    type="button"
                    data-pagina="${this.paginaActual + 1}"
                    ${this.paginaActual >= this.totalPaginas ? "disabled" : ""}>
                    Siguiente →
                </button>
            </li>
        `;

        this.commentsPagination.innerHTML = botones;
    }

    // ---------------------------------------------
    // CARGAR TABLA
    // ---------------------------------------------

    async cargarComentarios() {
        if (this.cargando) return;

        this.cargando = true;

        this.mostrarCarga();
        this.ocultarAlerta();

        try {
            const [respuestaComentarios] = await Promise.all([
                this.consultarComentarios({
                    estado: this.filtroActual,
                    pagina: this.paginaActual,
                    limite: this.limite
                }),

                this.actualizarContadores()
            ]);

            const comentarios = respuestaComentarios.data || [];
            const datosPaginacion = respuestaComentarios.paginacion;

            this.mostrarComentarios(comentarios);

            this.actualizarInformacionPaginacion(datosPaginacion);
            this.mostrarPaginacion();

        } catch (error) {
            console.error("Error cargando comentarios:", error);

            this.mostrarError(error);

        } finally {
            this.cargando = false;
        }
    }

    // MODERAR COMENTARIO

    async cambiarEstadoComentario(id, estado) {
        return await cambiarEstadoComentarioServicio(
            id,
            estado,
            this.rutaModeracion
        );
    }

    async ejecutarAccionComentario(id, accion, boton) {
        if (this.cargando) return;

        const estadoNuevo = accion === "ocultar"
            ? "oculto"
            : "visible";

        const mensaje = accion === "ocultar"
            ? "¿Deseas ocultar este comentario? Ya no aparecerá en tu blog público."
            : "¿Deseas mostrar nuevamente este comentario en tu blog público?";

        if (!window.confirm(mensaje)) return;

        boton.disabled = true;
        boton.textContent = "Procesando...";

        try {
            const respuesta = await this.cambiarEstadoComentario(
                id,
                estadoNuevo
            );

            await this.cargarComentarios();

            this.mostrarAlerta(
                respuesta.mensaje ||
                    "El estado del comentario se actualizó correctamente.",
                "success"
            );

        } catch (error) {
            console.error("Error moderando comentario:", error);

            this.mostrarAlerta(
                error.message || "No se pudo actualizar el comentario.",
                "danger"
            );

            boton.disabled = false;
            boton.textContent = accion === "ocultar"
                ? "Ocultar"
                : "Mostrar";
        }
    }

    // EVENTOS
    registrarEventos() {

        // Filtros
        this.commentsFilters.addEventListener("click", async evento => {
            const boton = evento.target.closest("[data-filter]");

            if (!boton || this.cargando) return;

            const filtros = {
                todos: "",
                visibles: "visible",
                ocultos: "oculto"
            };

            this.filtroActual =
                filtros[boton.dataset.filter] ?? "";

            this.paginaActual = 1;

            this.commentsFilters
                .querySelectorAll("[data-filter]")
                .forEach(elemento => {
                    const activo = elemento === boton;

                    elemento.classList.toggle("active", activo);
                    elemento.setAttribute(
                        "aria-pressed",
                        String(activo)
                    );
                });

            await this.cargarComentarios();
        });

        // Acciones y reintentos
        this.commentsList.addEventListener("click", async evento => {

            const botonReintentar = evento.target.closest(
                '[data-accion="reintentar"]'
            );

            if (botonReintentar) {
                await this.cargarComentarios();
                return;
            }

            const botonAccion = evento.target.closest("[data-accion]");

            if (!botonAccion || this.cargando) return;

            await this.ejecutarAccionComentario(
                botonAccion.dataset.id,
                botonAccion.dataset.accion,
                botonAccion
            );
        });

        // Paginación
        this.commentsPagination.addEventListener("click", async evento => {
            const boton = evento.target.closest("[data-pagina]");

            if (!boton || boton.disabled || this.cargando) return;

            const nuevaPagina = Number(boton.dataset.pagina);

            if (
                nuevaPagina < 1 ||
                nuevaPagina > this.totalPaginas ||
                nuevaPagina === this.paginaActual
            ) {
                return;
            }

            this.paginaActual = nuevaPagina;

            await this.cargarComentarios();
        });
    }

    // ---------------------------------------------
    // INICIALIZAR COMPONENTE
    // ---------------------------------------------

    inicializar() {
        if (
            !this.rutaConsulta ||
            !this.commentsList ||
            !this.commentsFilters ||
            !this.commentsAlert ||
            !this.paginationInfo ||
            !this.commentsPagination ||
            !this.countAll ||
            !this.countVisible ||
            !this.countHidden
        ) {
            throw new Error(
                "No se encontraron todos los elementos necesarios para la tabla de comentarios."
            );
        }

        this.registrarEventos();
        this.cargarComentarios();
    }
}
