// Sección Blog público (I1) · RF-05 · #/blog/<slug>?categoria=&buscar=&pagina=
// 1. pide el blog → cabecera (si no existe o está inactivo → «Blog no encontrado»)
// 2. pide sus artículos (filtro blog=<slug>) → tarjetas + paginador

const blogCabecera = document.getElementById("blogCabecera");
const blogBarra = document.getElementById("blogBarra");
const blogPestanas = document.getElementById("blogPestanas");
const blogBuscar = document.getElementById("blogBuscar");
const blogArticulos = document.getElementById("blogArticulos");
const blogLista = document.getElementById("blogLista");
const blogPaginacion = document.getElementById("blogPaginacion");
const modalCompartir = document.getElementById("modalCompartir");
const modalCompartirEnlace = document.getElementById("modalCompartirEnlace");

const BLOG_ESPERA_AL_ESCRIBIR = 400;   // ms

let blogActual = null;          // el blog cuya cabecera ya está pintada
let blogPeticionActual = 0;
let blogTemporizador = null;
let blogSubirAlCargar = false;

const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// '2026-03-02T…' → 'marzo 2026'
function mesYAnio(fechaISO) {
    const fecha = new Date(fechaISO);
    if (isNaN(fecha.getTime())) {
        return "";
    }
    return `${MESES_LARGOS[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

// 1 → '1 publicación'; 3 → '3 publicaciones'
function textoPublicaciones(total) {
    if (total === 1) {
        return "1 publicación";
    }
    return `${total} publicaciones`;
}

// esqueleto de la cabecera (blog y autor)
function htmlEsqueletoPerfil(conPortada, mensaje) {
    let portada = "";
    let clase = "perfil-cabecera perfil-cabecera--sin-portada contenedor";
    if (conPortada) {
        portada = `<div class="perfil-portada" aria-hidden="true"></div>`;
        clase = "perfil-cabecera contenedor";
    }
    return `
        ${portada}
        <div class="perfil-cabecera-borde" aria-hidden="true">
            <div class="${clase}">
                <div class="perfil-esqueleto">
                    <span class="perfil-esqueleto__circulo"></span>
                    <span class="perfil-esqueleto__lineas"><span class="perfil-esqueleto__nombre"></span><span class="perfil-esqueleto__texto"></span></span>
                </div>
            </div>
        </div>
        <p class="solo-lectores" role="status">${mensaje}</p>`;
}

// la llama navegar(): si el blog ya está pintado, solo cambian los filtros
function cargarBlog(slug, parametros) {
    if (soloCambiaronLosFiltros() && blogActual && blogActual.slug === slug) {
        sincronizarFiltrosBlog(parametros);
        cargarBlogArticulos(parametros);
        return;
    }
    cargarBlogCabecera(slug, parametros);
}

async function cargarBlogCabecera(slug, parametros) {
    blogActual = null;
    blogCabecera.innerHTML = htmlEsqueletoPerfil(true, "Cargando blog…");
    blogBarra.hidden = true;
    blogArticulos.hidden = true;

    try {
        const respuesta = await obtenerBlogBackend(slug);
        //inactivo = no encontrado
        if (!respuesta.data || respuesta.data.activo === false) {
            mostrarBlogNoEncontrado();
            return;
        }
        blogActual = respuesta.data;
        pintarCabeceraBlog();
        blogArticulos.hidden = false;
        cargarBlogResumen(parametros);
        cargarBlogArticulos(parametros);
    } catch (error) {
        if (error.status === 404) {
            mostrarBlogNoEncontrado();
        } else {
            blogCabecera.innerHTML = `<div class="perfil-mensaje contenedor">${estadoError(error.message, "navegar()")}</div>`;
        }
    }
}

function mostrarBlogNoEncontrado() {
    document.title = `Blog no encontrado · ${NOMBRE_SITIO}`;
    blogBarra.hidden = true;
    blogArticulos.hidden = true;
    blogCabecera.innerHTML = `<div class="perfil-mensaje contenedor">${estadoVacio("Blog no encontrado", { texto: "Volver al inicio", enlace: "#/" })}</div>`;
}

function pintarCabeceraBlog() {
    let autor = {};
    if (blogActual.autor) {
        autor = blogActual.autor;
    }
    const enlaceAutor = `#/autor/${encodeURIComponent(autor.username || "")}`;

    let imagen = "";
    const urlImagen = urlSegura(blogActual.imagen);
    if (urlImagen) {
        imagen = `<img src="${urlImagen}" alt="Portada del blog «${escaparHTML(blogActual.nombre)}»" onerror="this.remove()">`;
    }
    let descripcion = "";
    if (blogActual.descripcion) {
        descripcion = `<p class="perfil-cabecera__descripcion">${escaparHTML(blogActual.descripcion)}</p>`;
    }
    let desde = "";
    if (blogActual.creadoEn) {
        desde = ` · escribe desde ${mesYAnio(blogActual.creadoEn)}`;
    }
    let biografia = "";
    if (autor.biografia) {
        biografia = `<span class="tarjeta-autor__bio">${escaparHTML(autor.biografia)}</span>`;
    }

    blogCabecera.innerHTML = `
        <div class="perfil-portada">${imagen}</div>
        <div class="perfil-cabecera-borde">
            <div class="perfil-cabecera contenedor">
                ${avatarHTML(autor, "xl")}
                <div class="perfil-cabecera__texto">
                    <h1 class="perfil-cabecera__nombre">${escaparHTML(blogActual.nombre)}</h1>
                    ${descripcion}
                    <p class="perfil-cabecera__meta">
                        <a href="${enlaceAutor}">${escaparHTML(autor.nombre)}</a><span id="blogTotal"></span>${desde}
                    </p>
                </div>
                <div class="perfil-cabecera__lado">
                    <a class="tarjeta-autor" href="${enlaceAutor}">
                        ${avatarHTML(autor, "md")}
                        <span class="tarjeta-autor__datos">
                            <span class="tarjeta-autor__nombre">${escaparHTML(autor.nombre)}</span>
                            ${biografia}
                            <span class="tarjeta-autor__ver">Ver perfil →</span>
                        </span>
                    </a>
                    <button type="button" class="boton boton--secundario" onclick="compartirBlog()">
                        <i class="bi bi-share" aria-hidden="true"></i> Compartir blog
                    </button>
                </div>
            </div>
        </div>`;

    document.title = `${blogActual.nombre} · ${NOMBRE_SITIO}`;
}

// pestañas por categoría y total (una petición sin filtros, hasta 30 artículos)
async function cargarBlogResumen(parametros) {
    try {
        const respuesta = await obtenerPublicacionesBackend({ blog: blogActual.slug, limite: 30 });
        const total = respuesta.paginacion.total;
        document.getElementById("blogTotal").textContent = ` · ${textoPublicaciones(total)}`;
        if (total === 0) {
            return;   // sin artículos no hay nada que filtrar
        }

        //categorías que usa este blog (de sus primeros 30 artículos)
        const categorias = {};
        for (const publicacion of respuesta.data) {
            if (publicacion.categoria) {
                categorias[publicacion.categoria.slug] = publicacion.categoria.nombre;
            }
        }
        const elegida = parametros.categoria || "";
        if (elegida && !categorias[elegida]) {
            categorias[elegida] = elegida;
        }
        const slugs = Object.keys(categorias);
        slugs.sort(function (a, b) {
            return categorias[a].localeCompare(categorias[b], "es");
        });

        let pestanas = `<button type="button" class="pestana" data-categoria="" onclick="filtrarBlogPorCategoria('')">Todas</button>`;
        for (const slug of slugs) {
            pestanas += `<button type="button" class="pestana" data-categoria="${escaparHTML(slug)}" onclick="filtrarBlogPorCategoria('${escaparHTML(slug)}')">${escaparHTML(categorias[slug])}</button>`;
        }
        blogPestanas.innerHTML = pestanas;
        sincronizarFiltrosBlog(leerRuta().parametros);
        blogBarra.hidden = false;
    } catch (error) {
        //sin resumen se puede seguir viendo la lista; solo no aparecen las pestañas
    }
}

function sincronizarFiltrosBlog(parametros) {
    const categoria = parametros.categoria || "";
    const pestanas = blogPestanas.querySelectorAll(".pestana");
    for (const pestana of pestanas) {
        pestana.setAttribute("aria-pressed", String(pestana.dataset.categoria === categoria));
    }
    if (document.activeElement !== blogBuscar) {
        blogBuscar.value = parametros.buscar || "";
    }
}

async function cargarBlogArticulos(parametros) {
    blogPeticionActual++;
    const numero = blogPeticionActual;
    const categoria = parametros.categoria || "";
    const buscar = parametros.buscar || "";
    let pagina = parseInt(parametros.pagina, 10);
    if (!pagina || pagina < 1) {
        pagina = 1;
    }

    blogLista.innerHTML = estadoCargando("Cargando publicaciones…");
    blogPaginacion.innerHTML = "";

    try {
        //M2: la búsqueda no distingue tildes (lo hace el backend, CONTRATO.md §7.4)
        const respuesta = await obtenerPublicacionesBackend({ blog: blogActual.slug, categoria: categoria, buscar: buscar, pagina: pagina, limite: LIMITE_POR_PAGINA });
        if (numero !== blogPeticionActual) {
            return;
        }
        const publicaciones = respuesta.data;
        const paginacion = respuesta.paginacion;

        //?pagina=9 que no existe → la última
        if (publicaciones.length === 0 && paginacion.total > 0 && pagina > paginacion.totalPaginas) {
            location.replace(direccionBlog({ categoria: categoria, buscar: buscar, pagina: paginacion.totalPaginas }));
            return;
        }

        if (publicaciones.length === 0) {
            if (categoria || buscar) {
                blogLista.innerHTML = estadoVacio("No se encontraron publicaciones en este blog", { texto: "Limpiar filtros", enlace: direccionBlog({}) });
            } else {
                blogLista.innerHTML = estadoVacio("Este autor aún no ha publicado");
            }
            return;
        }

        let tarjetas = "";
        for (const publicacion of publicaciones) {
            tarjetas += `<div class="col-12 col-md-6 col-lg-4">${tarjetaPublicacion(publicacion)}</div>`;
        }
        blogLista.innerHTML = `<div class="row g-4">${tarjetas}</div>`;
        pintarPaginacion(blogPaginacion, paginacion, "irAPaginaBlog");

        if (blogSubirAlCargar) {
            blogSubirAlCargar = false;
            blogArticulos.scrollIntoView({ block: "start" });
        }
    } catch (error) {
        if (numero !== blogPeticionActual) {
            return;
        }
        blogLista.innerHTML = estadoError(error.message, "navegar()");
    }
}

// #/blog/<slug>?categoria=&buscar=&pagina=
function direccionBlog(filtros) {
    let pagina = "";
    if (filtros.pagina > 1) {
        pagina = filtros.pagina;
    }
    return `#/blog/${encodeURIComponent(blogActual.slug)}${armarConsulta({ categoria: filtros.categoria, buscar: filtros.buscar, pagina: pagina })}`;
}

// al cambiar un filtro se vuelve a la página 1
function filtrarBlogPorCategoria(categoria) {
    const parametros = leerRuta().parametros;
    location.hash = direccionBlog({ categoria: categoria, buscar: parametros.buscar });
}

function programarBusquedaBlog() {
    clearTimeout(blogTemporizador);
    blogTemporizador = setTimeout(buscarEnBlog, BLOG_ESPERA_AL_ESCRIBIR);
}

function buscarEnBlog() {
    clearTimeout(blogTemporizador);
    const parametros = leerRuta().parametros;
    location.hash = direccionBlog({ categoria: parametros.categoria, buscar: blogBuscar.value.trim() });
}

function enviarBusquedaBlog(evento) {
    evento.preventDefault();
    buscarEnBlog();
}

function irAPaginaBlog(pagina) {
    const parametros = leerRuta().parametros;
    blogSubirAlCargar = true;
    location.hash = direccionBlog({ categoria: parametros.categoria, buscar: parametros.buscar, pagina: pagina });
}

// ================== M4: COMPARTIR BLOG ==================
// copia el enlace de la página única: …/index.html#/blog/<slug>

async function compartirBlog() {
    const enlace = `${location.origin}${location.pathname}#/blog/${encodeURIComponent(blogActual.slug)}`;

    //1. portapapeles del navegador (necesita localhost o https)
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(enlace);
            mostrarMensaje("Enlace copiado", "Ya puedes pegar el enlace del blog donde quieras.", "exito");
            return;
        } catch (error) {
            //el navegador no dio permiso: se prueba el respaldo
        }
    }

    //2. respaldo: caja escondida + select() + copiar
    if (copiarConRespaldo(enlace)) {
        mostrarMensaje("Enlace copiado", "Ya puedes pegar el enlace del blog donde quieras.", "exito");
        return;
    }

    //3. si nada funcionó: el enlace en un modal, seleccionado para copiarlo a mano
    modalCompartirEnlace.value = enlace;
    bootstrap.Modal.getOrCreateInstance(modalCompartir).show();
}

function copiarConRespaldo(texto) {
    const caja = document.createElement("textarea");
    caja.value = texto;
    caja.setAttribute("readonly", "");
    caja.className = "copiar-respaldo";
    document.body.append(caja);
    caja.select();
    let copiado = false;
    try {
        copiado = document.execCommand("copy");
    } catch (error) {
        copiado = false;
    }
    caja.remove();
    return copiado;
}

// al abrirse el modal, el enlace queda seleccionado (Ctrl+C y listo)
modalCompartir.addEventListener("shown.bs.modal", function () {
    modalCompartirEnlace.focus();
    modalCompartirEnlace.select();
});
