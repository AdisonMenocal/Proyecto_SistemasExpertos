// Panel del autor (I2) · Comentarios en mis artículos · RN-15 · #/panel/comentarios?estado=&pagina=
// el autor del artículo solo OCULTA o MUESTRA (borrar lo hace quien escribió el comentario)

const comentariosPanelSinBlog = document.getElementById("comentariosPanelSinBlog");
const comentariosPanelContenido = document.getElementById("comentariosPanelContenido");
const comentariosPanelFiltros = document.getElementById("comentariosPanelFiltros");
const comentariosPanelTabla = document.getElementById("comentariosPanelTabla");
const comentariosPanelInfo = document.getElementById("comentariosPanelInfo");
const comentariosPanelPaginacion = document.getElementById("comentariosPanelPaginacion");

let comentariosPanelEstado = "";   // "" | visible | oculto

async function cargarPanelComentarios(argumento, parametros) {
    await cargarBlogDelPanel();
    if (!panelTieneBlog) {
        comentariosPanelContenido.classList.add("d-none");
        comentariosPanelSinBlog.innerHTML = htmlSinBlog();
        return;
    }
    comentariosPanelSinBlog.innerHTML = "";
    comentariosPanelContenido.classList.remove("d-none");

    comentariosPanelEstado = "";
    if (parametros.estado === "visible" || parametros.estado === "oculto") {
        comentariosPanelEstado = parametros.estado;
    }
    let pagina = parseInt(parametros.pagina, 10);
    if (!pagina || pagina < 1) {
        pagina = 1;
    }

    const botones = comentariosPanelFiltros.querySelectorAll("[data-estado]");
    for (const boton of botones) {
        const activo = boton.dataset.estado === comentariosPanelEstado;
        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-pressed", String(activo));
    }

    cargarContadoresComentariosPanel();
    cargarListaComentariosPanel(pagina);
}

// «Todos / Visibles / Ocultos»: el total de cada filtro (CONTRATO.md §7.5), un await por consulta
async function cargarContadoresComentariosPanel() {
    try {
        const todos = await obtenerMisComentariosBackend({ limite: 1 });
        const visibles = await obtenerMisComentariosBackend({ estado: "visible", limite: 1 });
        const ocultos = await obtenerMisComentariosBackend({ estado: "oculto", limite: 1 });
        document.getElementById("comentariosPanelTotalTodos").textContent = `(${todos.paginacion.total})`;
        document.getElementById("comentariosPanelTotalVisible").textContent = `(${visibles.paginacion.total})`;
        document.getElementById("comentariosPanelTotalOculto").textContent = `(${ocultos.paginacion.total})`;
    } catch (error) {
        //sin contadores la lista sigue funcionando
    }
}

async function cargarListaComentariosPanel(pagina) {
    comentariosPanelTabla.innerHTML = `<tr><td colspan="6">${estadoCargando("Cargando comentarios…")}</td></tr>`;
    comentariosPanelPaginacion.innerHTML = "";
    comentariosPanelInfo.textContent = "";
    try {
        const respuesta = await obtenerMisComentariosBackend({ estado: comentariosPanelEstado, pagina: pagina, limite: LIMITE_COMENTARIOS });
        const paginacion = respuesta.paginacion;

        if (respuesta.data.length === 0 && paginacion.total > 0 && pagina > paginacion.totalPaginas) {
            irAPaginaComentariosPanel(paginacion.totalPaginas, true);
            return;
        }
        if (respuesta.data.length === 0) {
            comentariosPanelTabla.innerHTML = `<tr><td colspan="6">${estadoVacio("No hay comentarios en este filtro.")}</td></tr>`;
            return;
        }

        let filas = "";
        for (const comentario of respuesta.data) {
            filas += filaComentarioPanel(comentario);
        }
        comentariosPanelTabla.innerHTML = filas;

        const desde = (paginacion.pagina - 1) * paginacion.limite + 1;
        const hasta = desde + respuesta.data.length - 1;
        comentariosPanelInfo.textContent = `Mostrando ${desde}–${hasta} de ${paginacion.total}`;
        pintarPaginacion(comentariosPanelPaginacion, paginacion, "irAPaginaComentariosPanel");
    } catch (error) {
        comentariosPanelTabla.innerHTML = `<tr><td colspan="6">${estadoError(error.message, "navegar()")}</td></tr>`;
    }
}

function filaComentarioPanel(comentario) {
    let autor = {};
    if (comentario.autor) {
        autor = comentario.autor;
    }
    let articulo = `<span class="panel-tabla__secundario">—</span>`;
    if (comentario.publicacion) {
        articulo = `<a class="panel-tabla__titulo" href="#/articulo/${encodeURIComponent(comentario.publicacion.slug)}">${escaparHTML(comentario.publicacion.titulo)}</a>`;
    }

    const id = escaparHTML(comentario.id);
    let accion = `<button type="button" class="boton-icono" title="Ocultar comentario" aria-label="Ocultar comentario de ${escaparHTML(autor.nombre)}" onclick="moderarComentarioPanel('${id}', 'oculto')"><i class="bi bi-eye-slash" aria-hidden="true"></i></button>`;
    if (comentario.estado === "oculto") {
        accion = `<button type="button" class="boton-icono boton-icono--exito" title="Mostrar comentario" aria-label="Mostrar comentario de ${escaparHTML(autor.nombre)}" onclick="moderarComentarioPanel('${id}', 'visible')"><i class="bi bi-eye" aria-hidden="true"></i></button>`;
    }

    return `
        <tr>
            <td>
                <div class="d-flex align-items-center gap-2">
                    ${avatarHTML(autor, "sm")}
                    <span>${escaparHTML(autor.nombre)}<br><span class="panel-tabla__secundario">@${escaparHTML(autor.username)}</span></span>
                </div>
            </td>
            <td class="panel-tabla__texto">${escaparHTML(comentario.texto)}</td>
            <td>${articulo}</td>
            <td class="panel-tabla__secundario">${formatearFecha(comentario.creadoEn)}</td>
            <td>${insigniaEstado(comentario.estado)}</td>
            <td><div class="panel-tabla__acciones">${accion}</div></td>
        </tr>`;
}

function filtrarComentariosPanel(estado) {
    location.hash = `#/panel/comentarios${armarConsulta({ estado: estado })}`;
}

function irAPaginaComentariosPanel(pagina, reemplazar) {
    let numero = "";
    if (pagina > 1) {
        numero = pagina;
    }
    const direccion = `#/panel/comentarios${armarConsulta({ estado: comentariosPanelEstado, pagina: numero })}`;
    if (reemplazar) {
        location.replace(direccion);
    } else {
        location.hash = direccion;
    }
}

// PATCH /comments/:id/status (RN-15)
async function moderarComentarioPanel(id, estado) {
    try {
        const respuesta = await moderarComentarioBackend(id, estado);
        let texto = "El comentario ya no se ve en el artículo.";
        if (estado === "visible") {
            texto = "El comentario vuelve a verse en el artículo.";
        }
        mostrarMensaje(respuesta.mensaje, texto, "exito");
        let pagina = parseInt(leerParametro("pagina"), 10);
        if (!pagina || pagina < 1) {
            pagina = 1;
        }
        cargarContadoresComentariosPanel();
        cargarListaComentariosPanel(pagina);
    } catch (error) {
        mostrarError("No se pudo moderar el comentario", error);
    }
}
