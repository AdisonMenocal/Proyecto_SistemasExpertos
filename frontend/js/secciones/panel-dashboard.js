// Panel del autor (I2) · Resumen · RF-06 · #/panel

const dashboardSaludo = document.getElementById("dashboardSaludo");
const dashboardVerBlog = document.getElementById("dashboardVerBlog");
const dashboardPublicados = document.getElementById("dashboardPublicados");
const dashboardBorradores = document.getElementById("dashboardBorradores");
const dashboardComentarios = document.getElementById("dashboardComentarios");
const dashboardMeGusta = document.getElementById("dashboardMeGusta");
const dashboardRecientes = document.getElementById("dashboardRecientes");
const dashboardComentariosRecientes = document.getElementById("dashboardComentariosRecientes");

async function cargarPanelDashboard() {
    const usuario = obtenerUsuario();
    dashboardSaludo.textContent = `Hola, ${usuario.nombre}`;

    await cargarBlogDelPanel();
    //«Ver mi blog» si ya existe; si no, el paso que falta: crearlo
    if (panelBlog) {
        dashboardVerBlog.href = `#/blog/${encodeURIComponent(panelBlog.slug)}`;
        dashboardVerBlog.textContent = "Ver mi blog";
    } else {
        dashboardVerBlog.href = "#/panel/mi-blog";
        dashboardVerBlog.textContent = "Crear mi blog";
    }

    cargarDashboardEstadisticas();
    cargarDashboardRecientes();
    cargarDashboardComentarios();
}

async function cargarDashboardEstadisticas() {
    const cajas = [dashboardPublicados, dashboardBorradores, dashboardComentarios, dashboardMeGusta];
    for (const caja of cajas) {
        caja.textContent = "…";
    }
    try {
        const respuesta = await obtenerMisEstadisticasBackend();
        dashboardPublicados.textContent = respuesta.data.publicados;
        dashboardBorradores.textContent = respuesta.data.borradores;
        dashboardComentarios.textContent = respuesta.data.comentarios;
        dashboardMeGusta.textContent = respuesta.data.meGusta;
    } catch (error) {
        for (const caja of cajas) {
            caja.textContent = "—";
        }
    }
}

// últimas 5 publicaciones (cualquier estado), la más reciente primero
async function cargarDashboardRecientes() {
    dashboardRecientes.innerHTML = `<tr><td colspan="3">${estadoCargando("Cargando publicaciones…")}</td></tr>`;
    try {
        const respuesta = await obtenerMisPublicacionesBackend({ pagina: 1, limite: 5 });
        if (respuesta.data.length === 0) {
            let accion = { texto: "Escribir la primera", enlace: "#/panel/editor" };
            if (!panelTieneBlog) {
                accion = { texto: "Crear mi blog", enlace: "#/panel/mi-blog" };
            }
            dashboardRecientes.innerHTML = `<tr><td colspan="3">${estadoVacio("Todavía no tienes publicaciones.", accion)}</td></tr>`;
            return;
        }

        let filas = "";
        for (const publicacion of respuesta.data) {
            filas += `
                <tr>
                    <td><a class="panel-tabla__titulo" href="#/panel/editor/${encodeURIComponent(publicacion.id)}">${escaparHTML(publicacion.titulo)}</a></td>
                    <td>${insigniaEstado(publicacion.estado)}</td>
                    <td class="panel-tabla__secundario">${formatearFecha(publicacion.actualizadoEn)}</td>
                </tr>`;
        }
        dashboardRecientes.innerHTML = filas;
    } catch (error) {
        dashboardRecientes.innerHTML = `<tr><td colspan="3">${estadoError(error.message, "cargarDashboardRecientes()")}</td></tr>`;
    }
}

// los 3 comentarios más recientes en mis artículos
async function cargarDashboardComentarios() {
    dashboardComentariosRecientes.innerHTML = estadoCargando("Cargando comentarios…");
    try {
        const respuesta = await obtenerMisComentariosBackend({ pagina: 1, limite: 3 });
        if (respuesta.data.length === 0) {
            dashboardComentariosRecientes.innerHTML = estadoVacio("Aún no hay comentarios en tus artículos.");
            return;
        }

        let lista = "";
        for (const comentario of respuesta.data) {
            let autor = {};
            if (comentario.autor) {
                autor = comentario.autor;
            }
            let articulo = "";
            if (comentario.publicacion) {
                articulo = ` en «${escaparHTML(comentario.publicacion.titulo)}»`;
            }
            lista += `
                <li class="panel-comentario">
                    ${avatarHTML(autor, "sm")}
                    <div class="panel-comentario__cuerpo">
                        <p class="panel-comentario__meta"><strong>${escaparHTML(autor.nombre)}</strong>${articulo} · ${formatearFecha(comentario.creadoEn)}</p>
                        <p class="panel-comentario__texto">${escaparHTML(comentario.texto)}</p>
                    </div>
                </li>`;
        }
        dashboardComentariosRecientes.innerHTML = `<ul class="panel-comentarios">${lista}</ul>`;
    } catch (error) {
        dashboardComentariosRecientes.innerHTML = estadoError(error.message, "cargarDashboardComentarios()");
    }
}
