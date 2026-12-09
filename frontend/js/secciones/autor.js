// Sección Perfil público del autor (I1) · RF-03 · #/autor/<username>?pagina=
// 1. pide el perfil → cabecera (si no existe → «Autor no encontrado»)
// 2. sus artículos se piden por su blog: GET /posts?blog=<perfil.blog.slug> (CONTRATO.md §7.1, v1.1)
//    (con ?autor= saldrían también otros autores con un nombre parecido, porque ahora es parcial)

const autorCabecera = document.getElementById("autorCabecera");
const autorArticulos = document.getElementById("autorArticulos");
const autorTituloArticulos = document.getElementById("autorTituloArticulos");
const autorLista = document.getElementById("autorLista");
const autorPaginacion = document.getElementById("autorPaginacion");

let autorPerfilActual = null;   // el perfil cuya cabecera ya está pintada
let autorPeticionActual = 0;
let autorSubirAlCargar = false;

// la llama navegar(): si el perfil ya está pintado, solo cambia la página
function cargarAutor(username, parametros) {
    if (soloCambiaronLosFiltros() && autorPerfilActual && autorPerfilActual.username === username) {
        cargarAutorArticulos(parametros);
        return;
    }
    cargarAutorCabecera(username, parametros);
}

async function cargarAutorCabecera(username, parametros) {
    autorPerfilActual = null;
    autorCabecera.innerHTML = htmlEsqueletoPerfil(false, "Cargando perfil…");
    autorArticulos.hidden = true;

    try {
        const respuesta = await obtenerPerfilBackend(username);
        autorPerfilActual = respuesta.data;
        pintarCabeceraAutor();
        autorArticulos.hidden = false;
        cargarAutorArticulos(parametros);
    } catch (error) {
        if (error.status === 404) {
            document.title = `Autor no encontrado · ${NOMBRE_SITIO}`;
            autorCabecera.innerHTML = `<div class="perfil-mensaje contenedor">${estadoVacio("Autor no encontrado", { texto: "Volver al inicio", enlace: "#/" })}</div>`;
        } else {
            autorCabecera.innerHTML = `<div class="perfil-mensaje contenedor">${estadoError(error.message, "navegar()")}</div>`;
        }
    }
}

function pintarCabeceraAutor() {
    const perfil = autorPerfilActual;

    let biografia = "";
    if (perfil.biografia) {
        biografia = `<p class="perfil-cabecera__descripcion">${escaparHTML(perfil.biografia)}</p>`;
    }
    let botonBlog = "";
    if (perfil.blog) {
        botonBlog = `
            <div class="perfil-cabecera__lado">
                <a class="boton boton--secundario" href="#/blog/${encodeURIComponent(perfil.blog.slug)}">Ver su blog: ${escaparHTML(perfil.blog.nombre)}</a>
            </div>`;
    }

    autorCabecera.innerHTML = `
        <div class="perfil-cabecera-borde">
            <div class="perfil-cabecera perfil-cabecera--sin-portada contenedor">
                ${avatarHTML(perfil, "xl")}
                <div class="perfil-cabecera__texto">
                    <h1 class="perfil-cabecera__nombre">${escaparHTML(perfil.nombre)}</h1>
                    ${biografia}
                    <p class="perfil-cabecera__meta">@${escaparHTML(perfil.username)}<span id="autorTotal"></span></p>
                </div>
                ${botonBlog}
            </div>
        </div>`;

    autorTituloArticulos.textContent = `Publicaciones de ${perfil.nombre}`;
    document.title = `${perfil.nombre} (@${perfil.username}) · ${NOMBRE_SITIO}`;
}

async function cargarAutorArticulos(parametros) {
    autorPeticionActual++;
    const numero = autorPeticionActual;
    let pagina = parseInt(parametros.pagina, 10);
    if (!pagina || pagina < 1) {
        pagina = 1;
    }

    //sin blog no puede tener artículos (para publicar hay que tener blog)
    if (!autorPerfilActual.blog) {
        document.getElementById("autorTotal").textContent = ` · ${textoPublicaciones(0)}`;
        autorLista.innerHTML = estadoVacio("Este autor aún no ha publicado");
        autorPaginacion.innerHTML = "";
        return;
    }

    autorLista.innerHTML = estadoCargando("Cargando publicaciones…");
    autorPaginacion.innerHTML = "";

    try {
        const respuesta = await obtenerPublicacionesBackend({ blog: autorPerfilActual.blog.slug, pagina: pagina, limite: LIMITE_POR_PAGINA });
        if (numero !== autorPeticionActual) {
            return;
        }
        const publicaciones = respuesta.data;
        const paginacion = respuesta.paginacion;

        //?pagina=9 que no existe → la última
        if (publicaciones.length === 0 && paginacion.total > 0 && pagina > paginacion.totalPaginas) {
            location.replace(`#/autor/${encodeURIComponent(autorPerfilActual.username)}${armarConsulta({ pagina: paginacion.totalPaginas })}`);
            return;
        }

        document.getElementById("autorTotal").textContent = ` · ${textoPublicaciones(paginacion.total)}`;

        if (publicaciones.length === 0) {
            autorLista.innerHTML = estadoVacio("Este autor aún no ha publicado");
            return;
        }

        let tarjetas = "";
        for (const publicacion of publicaciones) {
            tarjetas += `<div class="col-12 col-md-6 col-lg-4">${tarjetaPublicacion(publicacion)}</div>`;
        }
        autorLista.innerHTML = `<div class="row g-4">${tarjetas}</div>`;
        pintarPaginacion(autorPaginacion, paginacion, "irAPaginaAutor");

        if (autorSubirAlCargar) {
            autorSubirAlCargar = false;
            autorArticulos.scrollIntoView({ block: "start" });
        }
    } catch (error) {
        if (numero !== autorPeticionActual) {
            return;
        }
        autorLista.innerHTML = estadoError(error.message, "navegar()");
    }
}

function irAPaginaAutor(pagina) {
    let numero = "";
    if (pagina > 1) {
        numero = pagina;
    }
    autorSubirAlCargar = true;
    location.hash = `#/autor/${encodeURIComponent(autorPerfilActual.username)}${armarConsulta({ pagina: numero })}`;
}
