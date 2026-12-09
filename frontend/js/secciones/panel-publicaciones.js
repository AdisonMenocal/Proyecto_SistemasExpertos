/*
 * Integrante: I2 · Luis Ariel Gonzales Lizardo
 *
 * Panel del autor · Mis publicaciones (#/panel/publicaciones): listado por
 * estado con acciones ver, editar, publicar, despublicar y archivar.
 */

const publicacionesContenido = document.getElementById("publicacionesContenido");
const publicacionesFiltros = document.getElementById("publicacionesFiltros");
const publicacionesBuscar = document.getElementById("publicacionesBuscar");
const publicacionesTabla = document.getElementById("publicacionesTabla");
const publicacionesInfo = document.getElementById("publicacionesInfo");
const publicacionesPaginacion = document.getElementById("publicacionesPaginacion");

const ESTADOS_PUBLICACION = ["borrador", "publicado", "archivado"];

let publicacionesCargadas = [];
let publicacionesEstado = "";
let publicacionesTotal = 0;

async function cargarPanelPublicaciones(argumento, parametros) {
    await cargarBlogDelPanel();
    if (!panelTieneBlog) {
        publicacionesContenido.classList.add("d-none");
        document.getElementById("publicacionesSinBlog").innerHTML = htmlSinBlog();
        return;
    }
    document.getElementById("publicacionesSinBlog").innerHTML = "";
    publicacionesContenido.classList.remove("d-none");

    publicacionesEstado = "";
    if (ESTADOS_PUBLICACION.includes(parametros.estado)) {
        publicacionesEstado = parametros.estado;
    }
    let pagina = parseInt(parametros.pagina, 10);
    if (!pagina || pagina < 1) {
        pagina = 1;
    }

    if (!soloCambiaronLosFiltros()) {
        publicacionesBuscar.value = "";
    }

    marcarFiltroPublicaciones();
    cargarContadoresPublicaciones();
    cargarListaPublicaciones(pagina);
}

function marcarFiltroPublicaciones() {
    const botones = publicacionesFiltros.querySelectorAll("[data-estado]");
    for (const boton of botones) {
        const activo = boton.dataset.estado === publicacionesEstado;
        boton.classList.toggle("activo", activo);
        boton.setAttribute("aria-pressed", String(activo));
    }
}

async function cargarContadoresPublicaciones() {
    try {
        const respuesta = await obtenerMisEstadisticasBackend();
        const datos = respuesta.data;
        document.getElementById("publicacionesTotalTodas").textContent = `(${datos.publicados + datos.borradores + datos.archivados})`;
        document.getElementById("publicacionesTotalPublicado").textContent = `(${datos.publicados})`;
        document.getElementById("publicacionesTotalBorrador").textContent = `(${datos.borradores})`;
        document.getElementById("publicacionesTotalArchivado").textContent = `(${datos.archivados})`;
    } catch (error) {
    }
}

async function cargarListaPublicaciones(pagina) {
    publicacionesTabla.innerHTML = `<tr><td colspan="5">${estadoCargando("Cargando publicaciones…")}</td></tr>`;
    publicacionesPaginacion.innerHTML = "";
    publicacionesInfo.textContent = "";
    try {
        const respuesta = await obtenerMisPublicacionesBackend({ estado: publicacionesEstado, pagina: pagina, limite: LIMITE_MIS_PUBLICACIONES });
        if (respuesta.data.length === 0 && respuesta.paginacion.total > 0 && pagina > respuesta.paginacion.totalPaginas) {
            irAPaginaPublicaciones(respuesta.paginacion.totalPaginas, true);
            return;
        }
        publicacionesCargadas = respuesta.data;
        publicacionesTotal = respuesta.paginacion.total;
        pintarTablaPublicaciones();
        pintarPaginacion(publicacionesPaginacion, respuesta.paginacion, "irAPaginaPublicaciones");
    } catch (error) {
        publicacionesTabla.innerHTML = `<tr><td colspan="5">${estadoError(error.message, "navegar()")}</td></tr>`;
    }
}

function pintarTablaPublicaciones() {
    const buscado = quitarTildes(publicacionesBuscar.value.trim());
    const visibles = [];
    for (const publicacion of publicacionesCargadas) {
        if (buscado === "" || quitarTildes(publicacion.titulo).includes(buscado)) {
            visibles.push(publicacion);
        }
    }

    if (publicacionesCargadas.length === 0) {
        publicacionesTabla.innerHTML = `<tr><td colspan="5">${estadoVacio("No tienes publicaciones en este estado.", { texto: "Nueva publicación", enlace: "#/panel/editor" })}</td></tr>`;
        publicacionesInfo.textContent = "";
        return;
    }
    if (visibles.length === 0) {
        publicacionesTabla.innerHTML = `<tr><td colspan="5">${estadoVacio("Ninguna publicación coincide con la búsqueda.")}</td></tr>`;
        publicacionesInfo.textContent = `0 de ${publicacionesCargadas.length} en esta página`;
        return;
    }

    let filas = "";
    for (const publicacion of visibles) {
        let categoria = `<span class="panel-tabla__secundario">Sin categoría</span>`;
        if (publicacion.categoria) {
            categoria = escaparHTML(publicacion.categoria.nombre);
        }
        filas += `
            <tr>
                <td><a class="panel-tabla__titulo" href="#/panel/editor/${encodeURIComponent(publicacion.id)}">${escaparHTML(publicacion.titulo)}</a></td>
                <td>${insigniaEstado(publicacion.estado)}</td>
                <td>${categoria}</td>
                <td class="panel-tabla__secundario">${formatearFecha(publicacion.actualizadoEn)}</td>
                <td><div class="panel-tabla__acciones">${botonesDePublicacion(publicacion)}</div></td>
            </tr>`;
    }
    publicacionesTabla.innerHTML = filas;

    if (buscado === "") {
        publicacionesInfo.textContent = `Mostrando ${visibles.length} de ${publicacionesTotal}`;
    } else {
        publicacionesInfo.textContent = `${visibles.length} de ${publicacionesCargadas.length} en esta página coinciden`;
    }
}

function botonesDePublicacion(publicacion) {
    const id = escaparHTML(publicacion.id);
    const titulo = escaparHTML(publicacion.titulo);
    let botones = "";

    if (publicacion.estado === "publicado") {
        botones += `<a class="boton-icono" href="#/articulo/${encodeURIComponent(publicacion.slug)}" title="Ver artículo publicado" aria-label="Ver «${titulo}» publicado"><i class="bi bi-eye" aria-hidden="true"></i></a>`;
    } else {
        botones += `<button type="button" class="boton-icono" title="Vista previa" aria-label="Vista previa de «${titulo}»" onclick="verPublicacionPrevia('${id}')"><i class="bi bi-eye" aria-hidden="true"></i></button>`;
    }

    botones += `<a class="boton-icono" href="#/panel/editor/${encodeURIComponent(publicacion.id)}" title="Editar" aria-label="Editar «${titulo}»"><i class="bi bi-pencil" aria-hidden="true"></i></a>`;

    if (publicacion.estado !== "publicado") {
        botones += `<button type="button" class="boton-icono boton-icono--exito" title="Publicar" aria-label="Publicar «${titulo}»" onclick="publicarDesdeLista('${id}')"><i class="bi bi-send" aria-hidden="true"></i></button>`;
    }
    if (publicacion.estado === "publicado") {
        botones += `<button type="button" class="boton-icono" title="Despublicar (pasa a borrador)" aria-label="Despublicar «${titulo}»" onclick="despublicarDesdeLista('${id}')"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i></button>`;
    }
    if (publicacion.estado === "archivado") {
        botones += `<button type="button" class="boton-icono" title="Recuperar como borrador" aria-label="Recuperar «${titulo}» como borrador" onclick="despublicarDesdeLista('${id}')"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i></button>`;
    }

    if (publicacion.estado !== "archivado") {
        botones += `<button type="button" class="boton-icono boton-icono--peligro" title="Archivar" aria-label="Archivar «${titulo}»" onclick="pedirArchivarPublicacion('${id}')"><i class="bi bi-archive" aria-hidden="true"></i></button>`;
    }
    return botones;
}

function filtrarPublicacionesPorEstado(estado) {
    location.hash = `#/panel/publicaciones${armarConsulta({ estado: estado })}`;
}

function buscarEnMisPublicaciones() {
    pintarTablaPublicaciones();
}

function irAPaginaPublicaciones(pagina, reemplazar) {
    let numero = "";
    if (pagina > 1) {
        numero = pagina;
    }
    const direccion = `#/panel/publicaciones${armarConsulta({ estado: publicacionesEstado, pagina: numero })}`;
    if (reemplazar) {
        location.replace(direccion);
    } else {
        location.hash = direccion;
    }
}

function recargarMisPublicaciones() {
    let pagina = parseInt(leerParametro("pagina"), 10);
    if (!pagina || pagina < 1) {
        pagina = 1;
    }
    cargarContadoresPublicaciones();
    cargarListaPublicaciones(pagina);
}

async function verPublicacionPrevia(id) {
    try {
        const respuesta = await obtenerMiPublicacionBackend(id);
        const publicacion = respuesta.data;
        let categoria = "";
        if (publicacion.categoria) {
            categoria = publicacion.categoria.nombre;
        }
        mostrarVistaPrevia({
            titulo: publicacion.titulo,
            resumen: publicacion.resumen,
            contenido: publicacion.contenido,
            portada: publicacion.portada,
            categoria: categoria,
            etiquetas: publicacion.etiquetas
        });
    } catch (error) {
        mostrarError("No se pudo abrir la vista previa", error);
    }
}

async function publicarDesdeLista(id) {
    try {
        await cambiarPublicacionBackend(id, true);
        mostrarMensaje("Publicación publicada", "Ya aparece en tu blog y en Explorar.", "exito");
        recargarMisPublicaciones();
    } catch (error) {
        mostrarErrorDePublicar(error);
    }
}

function mostrarErrorDePublicar(error) {
    let texto = error.message;
    if (error.campos) {
        const detalles = [];
        for (const campo of Object.keys(error.campos)) {
            detalles.push(error.campos[campo]);
        }
        texto = `${error.message}: ${detalles.join(". ")}. Complétala en el editor.`;
    }
    mostrarMensaje("No se pudo publicar", texto, "error");
}

async function despublicarDesdeLista(id) {
    try {
        await cambiarPublicacionBackend(id, false);
        mostrarMensaje("Publicación en borrador", "Ya no se ve en público. Puedes editarla y volver a publicarla.", "exito");
        recargarMisPublicaciones();
    } catch (error) {
        mostrarError("No se pudo cambiar el estado", error);
    }
}

function pedirArchivarPublicacion(id) {
    confirmarAccion("¿Archivar esta publicación? Dejará de verse en público, pero no se borra: podrás recuperarla.", function () {
        archivarDesdeLista(id);
    }, "Archivar", true);
}

async function archivarDesdeLista(id) {
    try {
        await archivarPublicacionBackend(id);
        mostrarMensaje("Publicación archivada", "La encuentras en la pestaña «Archivadas».", "exito");
        recargarMisPublicaciones();
    } catch (error) {
        mostrarError("No se pudo archivar", error);
    }
}
