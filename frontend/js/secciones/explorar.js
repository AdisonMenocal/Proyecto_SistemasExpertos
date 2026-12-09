/*
 * Integrante: I1 · Otoniel Francisco Calero Osejo
 *
 * Sección Explorar (#/explorar): búsqueda, filtros por categoría, etiqueta
 * y autor, y paginación guardados en la dirección.
 */

const explorarBuscar = document.getElementById("explorarBuscar");
const explorarCategoria = document.getElementById("explorarCategoria");
const explorarEtiqueta = document.getElementById("explorarEtiqueta");
const explorarAutor = document.getElementById("explorarAutor");
const explorarLimpiar = document.getElementById("explorarLimpiar");
const explorarContador = document.getElementById("explorarContador");
const explorarChips = document.getElementById("explorarChips");
const explorarResultados = document.getElementById("explorarResultados");
const explorarLista = document.getElementById("explorarLista");
const explorarPaginacion = document.getElementById("explorarPaginacion");

const EXPLORAR_CAMPOS = ["buscar", "categoria", "etiqueta", "autor"];
const EXPLORAR_ESPERA_AL_ESCRIBIR = 400;

let explorarNombresCategorias = {};
let explorarCategoriasCargadas = false;
let explorarPeticionActual = 0;
let explorarTemporizador = null;
let explorarSubirAlCargar = false;

function leerFiltrosExplorar(parametros) {
    const filtros = {};
    for (const campo of EXPLORAR_CAMPOS) {
        filtros[campo] = "";
        if (parametros[campo]) {
            filtros[campo] = parametros[campo].trim();
        }
    }
    filtros.pagina = parseInt(parametros.pagina, 10);
    if (!filtros.pagina || filtros.pagina < 1) {
        filtros.pagina = 1;
    }
    return filtros;
}

function hayFiltrosExplorar(filtros) {
    for (const campo of EXPLORAR_CAMPOS) {
        if (filtros[campo]) {
            return true;
        }
    }
    return false;
}

function direccionExplorar(filtros) {
    let pagina = "";
    if (filtros.pagina > 1) {
        pagina = filtros.pagina;
    }
    return `#/explorar${armarConsulta({ buscar: filtros.buscar, categoria: filtros.categoria, etiqueta: filtros.etiqueta, autor: filtros.autor, pagina: pagina })}`;
}

function cargarExplorar(argumento, parametros) {
    const filtros = leerFiltrosExplorar(parametros);

    const controles = { buscar: explorarBuscar, categoria: explorarCategoria, etiqueta: explorarEtiqueta, autor: explorarAutor };
    for (const campo of EXPLORAR_CAMPOS) {
        if (document.activeElement !== controles[campo]) {
            if (campo === "categoria") {
                asegurarOpcionCategoria(filtros.categoria);
            }
            controles[campo].value = filtros[campo];
        }
    }
    buscadorNavbar.value = filtros.buscar;

    if (!explorarCategoriasCargadas || !soloCambiaronLosFiltros()) {
        cargarExplorarCategorias();
    }
    cargarExplorarResultados(filtros);
}

async function cargarExplorarResultados(filtros) {
    explorarPeticionActual++;
    const numero = explorarPeticionActual;

    explorarLista.innerHTML = estadoCargando("Buscando publicaciones…");
    explorarPaginacion.innerHTML = "";
    explorarContador.textContent = "";
    pintarChipsExplorar(filtros);
    explorarLimpiar.disabled = !hayFiltrosExplorar(filtros);

    try {
        const respuesta = await obtenerPublicacionesBackend({
            buscar: filtros.buscar,
            categoria: filtros.categoria,
            etiqueta: filtros.etiqueta,
            autor: filtros.autor,
            pagina: filtros.pagina,
            limite: LIMITE_POR_PAGINA
        });
        if (numero !== explorarPeticionActual) {
            return;
        }
        const publicaciones = respuesta.data;
        const paginacion = respuesta.paginacion;

        if (publicaciones.length === 0 && paginacion.total > 0 && filtros.pagina > paginacion.totalPaginas) {
            filtros.pagina = paginacion.totalPaginas;
            location.replace(direccionExplorar(filtros));
            return;
        }

        let texto = `${paginacion.total} resultados`;
        if (paginacion.total === 1) {
            texto = "1 resultado";
        }
        if (hayFiltrosExplorar(filtros)) {
            texto += " para";
        }
        explorarContador.textContent = texto;

        if (publicaciones.length === 0) {
            let accion;
            if (hayFiltrosExplorar(filtros)) {
                accion = { texto: "Limpiar filtros", enlace: "#/explorar" };
            }
            explorarLista.innerHTML = estadoVacio("No se encontraron publicaciones", accion);
            return;
        }

        let tarjetas = "";
        for (const publicacion of publicaciones) {
            tarjetas += `<div class="col-12 col-md-6 col-lg-4">${tarjetaPublicacion(publicacion)}</div>`;
        }
        explorarLista.innerHTML = `<div class="row g-4">${tarjetas}</div>`;
        pintarPaginacion(explorarPaginacion, paginacion, "irAPaginaExplorar");

        if (explorarSubirAlCargar) {
            explorarSubirAlCargar = false;
            explorarResultados.scrollIntoView({ block: "start" });
        }
    } catch (error) {
        if (numero !== explorarPeticionActual) {
            return;
        }
        explorarLista.innerHTML = estadoError(error.message, "navegar()");
    }
}

function pintarChipsExplorar(filtros) {
    const textos = {
        buscar: `«${filtros.buscar}»`,
        categoria: explorarNombresCategorias[filtros.categoria] || filtros.categoria,
        etiqueta: `#${filtros.etiqueta}`,
        autor: `autor: ${filtros.autor}`
    };
    const nombres = { buscar: "búsqueda", categoria: "categoría", etiqueta: "etiqueta", autor: "autor" };

    let html = "";
    for (const campo of EXPLORAR_CAMPOS) {
        if (filtros[campo]) {
            html += `
                <button type="button" class="tag tag--quitable" onclick="quitarFiltroExplorar('${campo}')"
                        aria-label="Quitar filtro de ${nombres[campo]}: ${escaparHTML(textos[campo])}">
                    ${escaparHTML(textos[campo])}<i class="bi bi-x" aria-hidden="true"></i>
                </button>`;
        }
    }
    explorarChips.innerHTML = html;
}

function aplicarFiltrosExplorar() {
    clearTimeout(explorarTemporizador);
    location.hash = direccionExplorar({
        buscar: explorarBuscar.value.trim(),
        categoria: explorarCategoria.value,
        etiqueta: explorarEtiqueta.value.trim(),
        autor: explorarAutor.value.trim(),
        pagina: 1
    });
}

function programarFiltrosExplorar() {
    clearTimeout(explorarTemporizador);
    explorarTemporizador = setTimeout(aplicarFiltrosExplorar, EXPLORAR_ESPERA_AL_ESCRIBIR);
}

function enviarFiltrosExplorar(evento) {
    evento.preventDefault();
    aplicarFiltrosExplorar();
}

function quitarFiltroExplorar(campo) {
    const controles = { buscar: explorarBuscar, categoria: explorarCategoria, etiqueta: explorarEtiqueta, autor: explorarAutor };
    controles[campo].value = "";
    aplicarFiltrosExplorar();
}

function limpiarFiltrosExplorar() {
    explorarBuscar.value = "";
    explorarCategoria.value = "";
    explorarEtiqueta.value = "";
    explorarAutor.value = "";
    aplicarFiltrosExplorar();
    explorarBuscar.focus();
}

function irAPaginaExplorar(pagina) {
    const filtros = leerFiltrosExplorar(leerRuta().parametros);
    filtros.pagina = pagina;
    explorarSubirAlCargar = true;
    location.hash = direccionExplorar(filtros);
}

function asegurarOpcionCategoria(slug) {
    if (!slug) {
        return;
    }
    for (const opcion of explorarCategoria.options) {
        if (opcion.value === slug) {
            return;
        }
    }
    const opcion = document.createElement("option");
    opcion.value = slug;
    opcion.textContent = explorarNombresCategorias[slug] || slug;
    explorarCategoria.append(opcion);
}

async function cargarExplorarCategorias() {
    const elegida = leerFiltrosExplorar(leerRuta().parametros).categoria;
    explorarCategoria.disabled = true;
    try {
        const respuesta = await obtenerCategoriasBackend();
        let opciones = `<option value="">Todas las categorías</option>`;
        explorarNombresCategorias = {};
        for (const categoria of respuesta.data) {
            explorarNombresCategorias[categoria.slug] = categoria.nombre;
            opciones += `<option value="${escaparHTML(categoria.slug)}">${escaparHTML(categoria.nombre)}</option>`;
        }
        explorarCategoria.innerHTML = opciones;
        explorarCategoriasCargadas = true;
    } catch (error) {
        explorarCategoria.options[0].textContent = "Todas (no se pudo cargar la lista)";
    }
    asegurarOpcionCategoria(elegida);
    explorarCategoria.value = elegida;
    explorarCategoria.disabled = false;
    pintarChipsExplorar(leerFiltrosExplorar(leerRuta().parametros));
}
