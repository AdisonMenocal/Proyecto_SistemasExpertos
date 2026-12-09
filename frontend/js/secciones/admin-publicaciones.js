// Administración (I2) · Publicaciones · RF-17 · RN-18 · #/admin/publicaciones?estado=&buscar=&autor=&categoria=&oculto=&pagina=
// M12: estado, buscar (título), autor (nombre/username, parcial), categoría (slug) y oculto · sin tildes

const adminPublicacionesTabla = document.getElementById("adminPublicacionesTabla");
const adminPublicacionesInfo = document.getElementById("adminPublicacionesInfo");
const adminPublicacionesPaginacion = document.getElementById("adminPublicacionesPaginacion");
const adminPublicacionesCategoria = document.getElementById("adminPublicaciones-categoria");

const RUTA_ADMIN_PUBLICACIONES = "#/admin/publicaciones";
const CAMPOS_ADMIN_PUBLICACIONES = ["estado", "buscar", "autor", "categoria", "oculto"];

let adminPublicacionesCategoriasCargadas = false;

async function cargarAdminPublicaciones(argumento, parametros) {
    const filtros = leerFiltrosAdmin(parametros, CAMPOS_ADMIN_PUBLICACIONES);
    if (!adminPublicacionesCategoriasCargadas || !soloCambiaronLosFiltros()) {
        await cargarCategoriasDelFiltroAdmin();
    }
    llenarFiltrosAdmin("adminPublicaciones", CAMPOS_ADMIN_PUBLICACIONES, filtros);

    adminPublicacionesTabla.innerHTML = filaCompleta(7, estadoCargando("Cargando publicaciones…"));
    adminPublicacionesInfo.textContent = "";
    adminPublicacionesPaginacion.innerHTML = "";
    try {
        const respuesta = await obtenerPublicacionesAdminBackend({
            estado: filtros.estado,
            buscar: filtros.buscar,
            autor: filtros.autor,
            categoria: filtros.categoria,
            oculto: filtros.oculto,
            pagina: filtros.pagina,
            limite: LIMITE_ADMIN
        });
        const paginacion = respuesta.paginacion;
        if (respuesta.data.length === 0 && paginacion.total > 0 && filtros.pagina > paginacion.totalPaginas) {
            filtros.pagina = paginacion.totalPaginas;
            location.replace(direccionAdmin(RUTA_ADMIN_PUBLICACIONES, filtros, CAMPOS_ADMIN_PUBLICACIONES));
            return;
        }
        if (respuesta.data.length === 0) {
            adminPublicacionesTabla.innerHTML = vacioConFiltros(7, RUTA_ADMIN_PUBLICACIONES, hayFiltrosAdmin(filtros, CAMPOS_ADMIN_PUBLICACIONES), "No hay publicaciones con esos filtros.");
            return;
        }

        let filas = "";
        for (const publicacion of respuesta.data) {
            filas += filaPublicacionAdmin(publicacion);
        }
        adminPublicacionesTabla.innerHTML = filas;
        adminPublicacionesInfo.textContent = textoPaginacionAdmin(paginacion, respuesta.data.length);
        pintarPaginacion(adminPublicacionesPaginacion, paginacion, "irAPaginaAdminPublicaciones");
    } catch (error) {
        adminPublicacionesTabla.innerHTML = filaCompleta(7, estadoError(error.message, "navegar()"));
    }
}

// todas las categorías (activas e inactivas) para el filtro
async function cargarCategoriasDelFiltroAdmin() {
    let opciones = `<option value="">Todas</option>`;
    try {
        const respuesta = await obtenerCategoriasAdminBackend();
        for (const categoria of respuesta.data) {
            let nombre = escaparHTML(categoria.nombre);
            if (!categoria.activo) {
                nombre += " (inactiva)";
            }
            opciones += `<option value="${escaparHTML(categoria.slug)}">${nombre}</option>`;
        }
        adminPublicacionesCategoriasCargadas = true;
    } catch (error) {
        opciones = `<option value="">Todas (no se pudo cargar la lista)</option>`;
    }
    adminPublicacionesCategoria.innerHTML = opciones;
}

function filaPublicacionAdmin(publicacion) {
    const id = escaparHTML(publicacion.id);
    const titulo = escaparHTML(publicacion.titulo);
    let autor = {};
    if (publicacion.autor) {
        autor = publicacion.autor;
    }
    let blog = "—";
    if (publicacion.blog) {
        blog = escaparHTML(publicacion.blog.nombre);
    }

    //solo lo público tiene página: publicado y no oculto
    let enlace = `<span class="panel-tabla__titulo">${titulo}</span>`;
    if (publicacion.estado === "publicado" && !publicacion.ocultoPorAdmin) {
        enlace = `<a class="panel-tabla__titulo" href="#/articulo/${encodeURIComponent(publicacion.slug)}">${titulo}</a>`;
    }
    let categoria = "";
    if (publicacion.categoria) {
        categoria = `<br><span class="panel-tabla__secundario">${escaparHTML(publicacion.categoria.nombre)}</span>`;
    }

    //RN-18: ocultar no cambia el estado que eligió el autor
    let visibilidad = `<span class="insignia insignia--visible">Visible</span>`;
    let accion = `<button type="button" class="boton-icono boton-icono--peligro" title="Ocultar publicación" aria-label="Ocultar ${titulo}" onclick="moderarPublicacionAdmin('${id}', true)"><i class="bi bi-eye-slash" aria-hidden="true"></i></button>`;
    if (publicacion.ocultoPorAdmin) {
        visibilidad = `<span class="insignia insignia--oculto">Oculta</span>`;
        accion = `<button type="button" class="boton-icono boton-icono--exito" title="Mostrar publicación" aria-label="Mostrar ${titulo}" onclick="moderarPublicacionAdmin('${id}', false)"><i class="bi bi-eye" aria-hidden="true"></i></button>`;
    }

    return `
        <tr>
            <td>${enlace}${categoria}</td>
            <td>${escaparHTML(autor.nombre)}<br><span class="panel-tabla__secundario">@${escaparHTML(autor.username)}</span></td>
            <td>${blog}</td>
            <td>${insigniaEstado(publicacion.estado)}</td>
            <td>${visibilidad}</td>
            <td class="panel-tabla__secundario">${formatearFecha(publicacion.actualizadoEn)}</td>
            <td><div class="panel-tabla__acciones">${accion}</div></td>
        </tr>`;
}

function aplicarFiltrosAdminPublicaciones() {
    aplicarFiltrosAdmin(RUTA_ADMIN_PUBLICACIONES, "adminPublicaciones", CAMPOS_ADMIN_PUBLICACIONES);
}

function programarFiltrosAdminPublicaciones() {
    programarFiltrosAdmin(RUTA_ADMIN_PUBLICACIONES, "adminPublicaciones", CAMPOS_ADMIN_PUBLICACIONES);
}

function irAPaginaAdminPublicaciones(pagina) {
    irAPaginaAdmin(RUTA_ADMIN_PUBLICACIONES, CAMPOS_ADMIN_PUBLICACIONES, pagina);
}

// PATCH /admin/posts/:id/status (RN-18)
async function moderarPublicacionAdmin(id, ocultar) {
    try {
        await moderarPublicacionAdminBackend(id, ocultar);
        if (ocultar) {
            mostrarMensaje("Publicación oculta", "Ya no se ve en el sitio, aunque siga publicada.", "exito");
        } else {
            mostrarMensaje("Publicación visible", "Vuelve a verse en el sitio si está publicada.", "exito");
        }
        navegar();
    } catch (error) {
        mostrarError("No se pudo moderar la publicación", error);
    }
}
