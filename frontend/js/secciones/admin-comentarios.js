// Administración (I2) · Comentarios · RN-15 · #/admin/comentarios?estado=&buscar=&autor=&publicacion=&pagina=
// M12: estado, buscar (texto del comentario), autor (quien comentó) y publicación (título) · sin tildes

const adminComentariosTabla = document.getElementById("adminComentariosTabla");
const adminComentariosInfo = document.getElementById("adminComentariosInfo");
const adminComentariosPaginacion = document.getElementById("adminComentariosPaginacion");

const RUTA_ADMIN_COMENTARIOS = "#/admin/comentarios";
const CAMPOS_ADMIN_COMENTARIOS = ["estado", "buscar", "autor", "publicacion"];

async function cargarAdminComentarios(argumento, parametros) {
    const filtros = leerFiltrosAdmin(parametros, CAMPOS_ADMIN_COMENTARIOS);
    llenarFiltrosAdmin("adminComentarios", CAMPOS_ADMIN_COMENTARIOS, filtros);

    adminComentariosTabla.innerHTML = filaCompleta(6, estadoCargando("Cargando comentarios…"));
    adminComentariosInfo.textContent = "";
    adminComentariosPaginacion.innerHTML = "";
    try {
        const respuesta = await obtenerComentariosAdminBackend({
            estado: filtros.estado,
            buscar: filtros.buscar,
            autor: filtros.autor,
            publicacion: filtros.publicacion,
            pagina: filtros.pagina,
            limite: LIMITE_ADMIN
        });
        const paginacion = respuesta.paginacion;
        if (respuesta.data.length === 0 && paginacion.total > 0 && filtros.pagina > paginacion.totalPaginas) {
            filtros.pagina = paginacion.totalPaginas;
            location.replace(direccionAdmin(RUTA_ADMIN_COMENTARIOS, filtros, CAMPOS_ADMIN_COMENTARIOS));
            return;
        }
        if (respuesta.data.length === 0) {
            adminComentariosTabla.innerHTML = vacioConFiltros(6, RUTA_ADMIN_COMENTARIOS, hayFiltrosAdmin(filtros, CAMPOS_ADMIN_COMENTARIOS), "No hay comentarios con esos filtros.");
            return;
        }

        let filas = "";
        for (const comentario of respuesta.data) {
            filas += filaComentarioAdmin(comentario);
        }
        adminComentariosTabla.innerHTML = filas;
        adminComentariosInfo.textContent = textoPaginacionAdmin(paginacion, respuesta.data.length);
        pintarPaginacion(adminComentariosPaginacion, paginacion, "irAPaginaAdminComentarios");
    } catch (error) {
        adminComentariosTabla.innerHTML = filaCompleta(6, estadoError(error.message, "navegar()"));
    }
}

function filaComentarioAdmin(comentario) {
    const id = escaparHTML(comentario.id);
    let autor = {};
    if (comentario.autor) {
        autor = comentario.autor;
    }
    let publicacion = `<span class="panel-tabla__secundario">—</span>`;
    if (comentario.publicacion) {
        publicacion = `<a class="panel-tabla__titulo" href="#/articulo/${encodeURIComponent(comentario.publicacion.slug)}">${escaparHTML(comentario.publicacion.titulo)}</a>`;
    }

    let accion = `<button type="button" class="boton-icono boton-icono--peligro" title="Ocultar comentario" aria-label="Ocultar comentario de ${escaparHTML(autor.nombre)}" onclick="moderarComentarioAdmin('${id}', 'oculto')"><i class="bi bi-eye-slash" aria-hidden="true"></i></button>`;
    if (comentario.estado === "oculto") {
        accion = `<button type="button" class="boton-icono boton-icono--exito" title="Mostrar comentario" aria-label="Mostrar comentario de ${escaparHTML(autor.nombre)}" onclick="moderarComentarioAdmin('${id}', 'visible')"><i class="bi bi-eye" aria-hidden="true"></i></button>`;
    }

    return `
        <tr>
            <td class="panel-tabla__texto">${escaparHTML(comentario.texto)}</td>
            <td>${escaparHTML(autor.nombre)}<br><span class="panel-tabla__secundario">@${escaparHTML(autor.username)}</span></td>
            <td>${publicacion}</td>
            <td>${insigniaEstado(comentario.estado)}</td>
            <td class="panel-tabla__secundario">${formatearFecha(comentario.creadoEn)}</td>
            <td><div class="panel-tabla__acciones">${accion}</div></td>
        </tr>`;
}

function aplicarFiltrosAdminComentarios() {
    aplicarFiltrosAdmin(RUTA_ADMIN_COMENTARIOS, "adminComentarios", CAMPOS_ADMIN_COMENTARIOS);
}

function programarFiltrosAdminComentarios() {
    programarFiltrosAdmin(RUTA_ADMIN_COMENTARIOS, "adminComentarios", CAMPOS_ADMIN_COMENTARIOS);
}

function irAPaginaAdminComentarios(pagina) {
    irAPaginaAdmin(RUTA_ADMIN_COMENTARIOS, CAMPOS_ADMIN_COMENTARIOS, pagina);
}

// PATCH /comments/:id/status (el admin puede moderar cualquiera, RN-15)
async function moderarComentarioAdmin(id, estado) {
    try {
        const respuesta = await moderarComentarioBackend(id, estado);
        let texto = "Ya no se ve en el artículo.";
        if (estado === "visible") {
            texto = "Vuelve a verse en el artículo.";
        }
        mostrarMensaje(respuesta.mensaje, texto, "exito");
        navegar();
    } catch (error) {
        mostrarError("No se pudo moderar el comentario", error);
    }
}
