// Administración (I2) · Blogs · RF-17 · #/admin/blogs?buscar=&activo=&pagina=
// M12: buscar (nombre o slug del blog, o nombre/username del dueño, sin tildes) y activo

const adminBlogsTabla = document.getElementById("adminBlogsTabla");
const adminBlogsInfo = document.getElementById("adminBlogsInfo");
const adminBlogsPaginacion = document.getElementById("adminBlogsPaginacion");

const RUTA_ADMIN_BLOGS = "#/admin/blogs";
const CAMPOS_ADMIN_BLOGS = ["buscar", "activo"];

async function cargarAdminBlogs(argumento, parametros) {
    const filtros = leerFiltrosAdmin(parametros, CAMPOS_ADMIN_BLOGS);
    llenarFiltrosAdmin("adminBlogs", CAMPOS_ADMIN_BLOGS, filtros);

    adminBlogsTabla.innerHTML = filaCompleta(5, estadoCargando("Cargando blogs…"));
    adminBlogsInfo.textContent = "";
    adminBlogsPaginacion.innerHTML = "";
    try {
        const respuesta = await obtenerBlogsAdminBackend({
            buscar: filtros.buscar,
            activo: filtros.activo,
            pagina: filtros.pagina,
            limite: LIMITE_ADMIN
        });
        const paginacion = respuesta.paginacion;
        if (respuesta.data.length === 0 && paginacion.total > 0 && filtros.pagina > paginacion.totalPaginas) {
            filtros.pagina = paginacion.totalPaginas;
            location.replace(direccionAdmin(RUTA_ADMIN_BLOGS, filtros, CAMPOS_ADMIN_BLOGS));
            return;
        }
        if (respuesta.data.length === 0) {
            adminBlogsTabla.innerHTML = vacioConFiltros(5, RUTA_ADMIN_BLOGS, hayFiltrosAdmin(filtros, CAMPOS_ADMIN_BLOGS), "No hay blogs con esos filtros.");
            return;
        }

        let filas = "";
        for (const blog of respuesta.data) {
            filas += filaBlogAdmin(blog);
        }
        adminBlogsTabla.innerHTML = filas;
        adminBlogsInfo.textContent = textoPaginacionAdmin(paginacion, respuesta.data.length);
        pintarPaginacion(adminBlogsPaginacion, paginacion, "irAPaginaAdminBlogs");
    } catch (error) {
        adminBlogsTabla.innerHTML = filaCompleta(5, estadoError(error.message, "navegar()"));
    }
}

function filaBlogAdmin(blog) {
    const id = escaparHTML(blog.id);
    const nombre = escaparHTML(blog.nombre);
    let autor = {};
    if (blog.autor) {
        autor = blog.autor;
    }

    //un blog activo se puede abrir en el sitio; uno desactivado da 404 en público
    let enlace = `<span class="panel-tabla__titulo">${nombre}</span>`;
    if (blog.activo) {
        enlace = `<a class="panel-tabla__titulo" href="#/blog/${encodeURIComponent(blog.slug)}">${nombre}</a>`;
    }

    let accion = `<button type="button" class="boton-icono boton-icono--peligro" title="Desactivar blog" aria-label="Desactivar el blog ${nombre}" onclick="pedirDesactivarBlog('${id}')"><i class="bi bi-eye-slash" aria-hidden="true"></i></button>`;
    if (!blog.activo) {
        accion = `<button type="button" class="boton-icono boton-icono--exito" title="Activar blog" aria-label="Activar el blog ${nombre}" onclick="cambiarActivoBlog('${id}', true)"><i class="bi bi-eye" aria-hidden="true"></i></button>`;
    }

    return `
        <tr>
            <td>${enlace}<br><span class="panel-tabla__secundario">/${escaparHTML(blog.slug)}</span></td>
            <td>
                <div class="d-flex align-items-center gap-2">
                    ${avatarHTML(autor, "sm")}
                    <span>${escaparHTML(autor.nombre)}<br><span class="panel-tabla__secundario">@${escaparHTML(autor.username)}</span></span>
                </div>
            </td>
            <td>${insigniaActivo(blog.activo, "Activo", "Desactivado")}</td>
            <td class="panel-tabla__secundario">${formatearFecha(blog.creadoEn)}</td>
            <td><div class="panel-tabla__acciones">${accion}</div></td>
        </tr>`;
}

function aplicarFiltrosAdminBlogs() {
    aplicarFiltrosAdmin(RUTA_ADMIN_BLOGS, "adminBlogs", CAMPOS_ADMIN_BLOGS);
}

function programarFiltrosAdminBlogs() {
    programarFiltrosAdmin(RUTA_ADMIN_BLOGS, "adminBlogs", CAMPOS_ADMIN_BLOGS);
}

function irAPaginaAdminBlogs(pagina) {
    irAPaginaAdmin(RUTA_ADMIN_BLOGS, CAMPOS_ADMIN_BLOGS, pagina);
}

function pedirDesactivarBlog(id) {
    confirmarAccion("¿Desactivar este blog? Sus publicaciones dejarán de verse en el sitio (no se borran).", function () {
        cambiarActivoBlog(id, false);
    }, "Desactivar", true);
}

async function cambiarActivoBlog(id, activo) {
    try {
        await cambiarEstadoBlogAdminBackend(id, activo);
        if (activo) {
            mostrarMensaje("Blog activado", "El blog y sus publicaciones vuelven a verse.", "exito");
        } else {
            mostrarMensaje("Blog desactivado", "El blog y sus publicaciones ya no se ven en el sitio.", "exito");
        }
        navegar();
    } catch (error) {
        mostrarError("No se pudo cambiar el estado del blog", error);
    }
}
