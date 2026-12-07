
import { requireAuth } from "../../session/auth-guard.js";

import { obtenerCategorias } from "../../services/categories-service.js";

import {
    obtenerMiPublicacion,
    crearPublicacion,
    actualizarPublicacion,
    cambiarEstadoPublicacion
} from "../../services/posts-service.js";

import {
    validatePostTitle,
    validatePostTitleForPublish,
    validatePostContent,
    validatePostContentForPublish,
    validatePostSummary,
    validatePostCover,
    normalizePostTags,
    validatePostTags
} from "../../utils/validators.js";

/* Elementos del formulario */
const formularioPublicacion = document.getElementById("formularioPublicacion");

const tituloPublicacion = document.getElementById("tituloPublicacion");
const resumenPublicacion = document.getElementById("resumenPublicacion");
const contenidoPublicacion = document.getElementById("contenidoPublicacion");
const categoriaPublicacion = document.getElementById("categoriaPublicacion");
const etiquetasPublicacion = document.getElementById("etiquetasPublicacion");
const portadaPublicacion = document.getElementById("portadaPublicacion");

/* Elementos informativos */
const tituloPagina = document.getElementById("tituloPagina");
const estadoPublicacion = document.getElementById("estadoPublicacion");
const estadoLateral = document.getElementById("estadoLateral");
const descripcionEstado = document.getElementById("descripcionEstado");
const direccionSlug = document.getElementById("direccionSlug");

const ayudaTitulo = document.getElementById("ayudaTitulo");
const ayudaResumen = document.getElementById("ayudaResumen");
const contadorPalabras = document.getElementById("contadorPalabras");
const contadorContenido = document.getElementById("contadorContenido");

const listaEtiquetas = document.getElementById("listaEtiquetas");

const portadaPreview = document.getElementById("portadaPreview");
const portadaVacia = document.getElementById("portadaVacia");
const avisoPortada = document.getElementById("avisoPortada");

const editorAlert = document.getElementById("editorAlert");

/* Botones */
const btnGuardarBorrador = document.getElementById("btnGuardarBorrador");
const btnPublicar = document.getElementById("btnPublicar");
const btnVistaPrevia = document.getElementById("btnVistaPrevia");
const btnVerPublicado = document.getElementById("btnVerPublicado");

/* Modal de vista previa */
const modalVistaPreviaElemento = document.getElementById("modalVistaPrevia");
const modalVistaPrevia = new bootstrap.Modal(modalVistaPreviaElemento);

const previaPortada = document.getElementById("previaPortada");
const previaCategoria = document.getElementById("previaCategoria");
const previaTitulo = document.getElementById("previaTitulo");
const previaResumen = document.getElementById("previaResumen");
const previaEtiquetas = document.getElementById("previaEtiquetas");
const previaContenido = document.getElementById("previaContenido");

/* Estado del editor */
let publicacionActual = null;
let categoriasDisponibles = [];
let identificadorPublicacion = null;
let cambiosSinGuardar = false;
let guardando = false;
let imagenCargada = false;

/* Obtener identificador de la URL */
const parametrosURL = new URLSearchParams(window.location.search);
identificadorPublicacion = parametrosURL.get("id");

/* Campos asociados a los errores del servidor */
const camposFormulario = {
    titulo: tituloPublicacion,
    resumen: resumenPublicacion,
    contenido: contenidoPublicacion,
    portada: portadaPublicacion,
    categoria: categoriaPublicacion,
    etiquetas: etiquetasPublicacion
};

/* Escapar texto para renderizarlo de forma segura */
function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => {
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

/* Mostrar mensajes */
function mostrarAlerta(mensaje, tipo = "danger") {
    editorAlert.textContent = mensaje;
    editorAlert.className = `alert alert-${tipo}`;
}

function ocultarAlerta() {
    editorAlert.textContent = "";
    editorAlert.className = "alert d-none";
}

/* Consultar y mostrar categorías */
async function cargarCategorias() {
    const respuesta = await obtenerCategorias();

    categoriasDisponibles = respuesta.data || [];

    categoriaPublicacion.innerHTML = `
        <option value="">Sin categoría</option>
    `;

    categoriasDisponibles.forEach(categoria => {
        const opcion = document.createElement("option");

        opcion.value = categoria.id;
        opcion.textContent = categoria.nombre;

        categoriaPublicacion.appendChild(opcion);
    });
}

/* Mostrar el estado de la publicación */
function actualizarEstadoVisual(estado) {
    const nombresEstado = {
        borrador: "Borrador",
        publicado: "Publicado",
        archivado: "Archivado"
    };

    const nombre = nombresEstado[estado] || "Borrador";
    const clase = `post-status status-${estado}`;

    estadoPublicacion.textContent = nombre;
    estadoPublicacion.className = clase;

    estadoLateral.textContent = nombre;
    estadoLateral.className = clase;

    if (estado === "publicado") {
        descripcionEstado.textContent =
            "Esta publicación está disponible en tu blog y en Explorar.";
    } else if (estado === "archivado") {
        descripcionEstado.textContent =
            "Esta publicación está archivada y no aparece en tu blog público.";
    } else {
        descripcionEstado.textContent =
            "Mientras sea borrador, solo tú podrás verla.";
    }

    btnPublicar.textContent =
        estado === "publicado" ? "Actualizar publicación" : "Publicar";

    // Mostrar la acción correspondiente al estado de la publicación
    const estaPublicado = estado === "publicado";
    const slug = publicacionActual?.slug;

    // La vista previa solo aparece cuando no está publicada
    btnVistaPrevia.classList.toggle("d-none", estaPublicado);

    // El enlace público solo aparece cuando está publicada y tiene slug
    if (estaPublicado && slug) {

        btnVerPublicado.href =
            `../../articulo.html?slug=${encodeURIComponent(slug)}`;

        btnVerPublicado.classList.remove("d-none");

    } else {

        btnVerPublicado.classList.add("d-none");
    }
}

/* Mostrar slug devuelto por el servidor */
function mostrarSlug(slug) {
    direccionSlug.textContent = slug
        ? `Slug: ${slug}`
        : "La dirección se generará al guardar el borrador.";
}

/* Actualizar contadores */
function actualizarContadores() {
    const titulo = tituloPublicacion.value;
    const resumen = resumenPublicacion.value;
    const contenido = contenidoPublicacion.value;

    ayudaTitulo.textContent = `${titulo.length}/150 caracteres`;
    ayudaResumen.textContent = `Opcional. ${resumen.length}/300 caracteres`;

    const palabras = contenido.trim()
        ? contenido.trim().split(/\s+/).length
        : 0;

    contadorPalabras.textContent = `${palabras} palabras`;
    contadorContenido.textContent = `${contenido.length}/20000 caracteres`;
}

/* Mostrar etiquetas como chips */
function mostrarEtiquetas() {
    const etiquetas = normalizePostTags(etiquetasPublicacion.value);

    listaEtiquetas.replaceChildren();

    etiquetas.forEach(etiqueta => {
        const elemento = document.createElement("span");

        elemento.className = "tag-chip";
        elemento.textContent = etiqueta;

        listaEtiquetas.appendChild(elemento);
    });
}

/* Vista previa de la portada */
function actualizarPortada() {
    const url = portadaPublicacion.value.trim();

    avisoPortada.classList.add("d-none");
    imagenCargada = false;

    if (!url) {
        portadaPreview.classList.add("d-none");
        portadaVacia.classList.remove("d-none");
        return;
    }

    if (!validatePostCover(url)) {
        portadaPreview.classList.add("d-none");
        portadaVacia.classList.remove("d-none");
        avisoPortada.classList.remove("d-none");
        return;
    }

    portadaPreview.onload = () => {
        imagenCargada = true;
        portadaPreview.classList.remove("d-none");
        portadaVacia.classList.add("d-none");
        avisoPortada.classList.add("d-none");
    };

    portadaPreview.onerror = () => {
        imagenCargada = false;
        portadaPreview.classList.add("d-none");
        portadaVacia.classList.remove("d-none");
        avisoPortada.classList.remove("d-none");
    };

    portadaPreview.src = url;
}

/* Limpiar errores de validación */
function limpiarErroresValidacion() {
    Object.values(camposFormulario).forEach(campo => {
        campo.setCustomValidity("");
        campo.classList.remove("is-invalid");
    });

    formularioPublicacion.classList.remove("was-validated");
}

/* Mostrar error específico en un campo */
function mostrarErrorCampo(nombre, mensaje) {
    const campo = camposFormulario[nombre];
    const elementoError = document.getElementById(
        `error${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`
    );

    if (!campo) return;

    campo.setCustomValidity(mensaje);
    campo.classList.add("is-invalid");

    if (elementoError) {
        elementoError.textContent = mensaje;
        elementoError.classList.add("d-block");
    }
}

/* Limpiar mensajes individuales */
function limpiarMensajesCampos() {
    Object.entries(camposFormulario).forEach(([nombre, campo]) => {
        campo.setCustomValidity("");
        campo.classList.remove("is-invalid");

        const elementoError = document.getElementById(
            `error${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`
        );

        if (elementoError) {
            elementoError.textContent = "";
            elementoError.classList.remove("d-block");
        }
    });
}

/* Validar información del formulario */
function validarPublicacion(accion) {
    limpiarMensajesCampos();

    let valido = true;

    const titulo = tituloPublicacion.value.trim();
    const resumen = resumenPublicacion.value.trim();
    const contenido = contenidoPublicacion.value;
    const portada = portadaPublicacion.value.trim();
    const etiquetas = etiquetasPublicacion.value;

    const esPublicacionExistentePublicada =
        publicacionActual?.estado === "publicado";

    const requiereMinimosPublicacion =
        accion === "publicar" || esPublicacionExistentePublicada;

    if (
        requiereMinimosPublicacion
            ? !validatePostTitleForPublish(titulo)
            : !validatePostTitle(titulo)
    ) {
        mostrarErrorCampo(
            "titulo",
            requiereMinimosPublicacion
                ? "El título debe tener entre 5 y 150 caracteres para publicar."
                : "El título debe tener entre 3 y 150 caracteres."
        );

        valido = false;
    }

    if (
        requiereMinimosPublicacion
            ? !validatePostContentForPublish(contenido)
            : !validatePostContent(contenido)
    ) {
        mostrarErrorCampo(
            "contenido",
            requiereMinimosPublicacion
                ? "El contenido debe tener al menos 50 y máximo 20000 caracteres."
                : "El contenido no puede superar los 20000 caracteres."
        );

        valido = false;
    }

    if (!validatePostSummary(resumen)) {
        mostrarErrorCampo(
            "resumen",
            "El resumen no puede superar los 300 caracteres."
        );

        valido = false;
    }

    if (!validatePostCover(portada)) {
        mostrarErrorCampo(
            "portada",
            "Introduce una URL HTTP o HTTPS válida de máximo 500 caracteres."
        );

        valido = false;
    }

    if (!validatePostTags(etiquetas)) {
        mostrarErrorCampo(
            "etiquetas",
            "Puedes agregar un máximo de 8 etiquetas diferentes."
        );

        valido = false;
    }

    formularioPublicacion.classList.add("was-validated");

    return valido;
}

/* Construir objeto que espera el backend */
function obtenerDatosFormulario() {
    return {
        titulo: tituloPublicacion.value.trim(),
        resumen: resumenPublicacion.value.trim(),
        contenido: contenidoPublicacion.value,
        portada: portadaPublicacion.value.trim(),
        categoria: categoriaPublicacion.value || null,
        etiquetas: normalizePostTags(etiquetasPublicacion.value)
    };
}

/* Cargar datos en el formulario */
function mostrarDatosPublicacion(publicacion) {
    tituloPublicacion.value = publicacion.titulo || "";
    resumenPublicacion.value = publicacion.resumen || "";
    contenidoPublicacion.value = publicacion.contenido || "";
    portadaPublicacion.value = publicacion.portada || "";
    etiquetasPublicacion.value = Array.isArray(publicacion.etiquetas)
        ? publicacion.etiquetas.join(", ")
        : "";

    categoriaPublicacion.value = publicacion.categoria?.id || "";

    tituloPagina.textContent = "Editar publicación";

    mostrarSlug(publicacion.slug);
    actualizarEstadoVisual(publicacion.estado);
    actualizarContadores();
    mostrarEtiquetas();
    actualizarPortada();
}

/* Actualizar la URL después de crear por primera vez */
function actualizarIdentificadorURL(id) {
    identificadorPublicacion = id;

    const nuevaURL = new URL(window.location.href);
    nuevaURL.searchParams.set("id", id);

    window.history.replaceState({}, "", nuevaURL);
}

/* Guardar publicación */
async function guardarPublicacion() {
    const datos = obtenerDatosFormulario();

    if (identificadorPublicacion) {
        const respuesta = await actualizarPublicacion(
            identificadorPublicacion,
            datos
        );

        publicacionActual = respuesta.data;
    } else {
        const respuesta = await crearPublicacion(datos);

        publicacionActual = respuesta.data;

        if (publicacionActual?.id) {
            actualizarIdentificadorURL(publicacionActual.id);
        }
    }

    mostrarDatosPublicacion(publicacionActual);
    cambiosSinGuardar = false;

    return publicacionActual;
}

/* Mostrar errores que devuelve el backend */
function mostrarErroresServidor(error) {
    if (error.campos) {
        Object.entries(error.campos).forEach(([campo, mensaje]) => {
            mostrarErrorCampo(campo, mensaje);
        });
    }

    mostrarAlerta(
        error.message || "No se pudo completar la operación.",
        "danger"
    );
}

/* Activar o desactivar botones */
function cambiarEstadoBotones(cargando, accion = "") {
    guardando = cargando;

    btnGuardarBorrador.disabled = cargando;
    btnPublicar.disabled = cargando;
    btnVistaPrevia.disabled = cargando;

    btnGuardarBorrador.textContent =
        cargando && accion === "guardar"
            ? "Guardando..."
            : "Guardar borrador";

    btnPublicar.textContent =
        cargando && accion === "publicar"
            ? "Publicando..."
            : publicacionActual?.estado === "publicado"
                ? "Actualizar publicación"
                : "Publicar";
}

/* Guardar borrador o cambios */
async function guardarBorrador() {
    if (guardando) return;

    ocultarAlerta();

    if (!validarPublicacion("guardar")) {
        mostrarAlerta(
            "Revisa los campos indicados antes de guardar.",
            "warning"
        );
        return;
    }

    cambiarEstadoBotones(true, "guardar");

    try {
        await guardarPublicacion();

        mostrarAlerta(
            "La publicación se guardó correctamente.",
            "success"
        );

        cambiosSinGuardar = false;

    } catch (error) {
        console.error("Error guardando la publicación:", error);
        mostrarErroresServidor(error);

    } finally {
        cambiarEstadoBotones(false);
    }
}

/* Guardar primero y después publicar */
async function publicarPublicacion() {
    if (guardando) return;

    ocultarAlerta();

    if (!validarPublicacion("publicar")) {
        mostrarAlerta(
            "Completa los requisitos necesarios para publicar.",
            "warning"
        );
        return;
    }

    cambiarEstadoBotones(true, "publicar");

    try {
        await guardarPublicacion();

        const respuesta = await cambiarEstadoPublicacion(
            identificadorPublicacion,
            true
        );

        publicacionActual = respuesta.data;

        mostrarDatosPublicacion(publicacionActual);

        cambiosSinGuardar = false;

        mostrarAlerta(
            respuesta.mensaje || "La publicación se publicó correctamente.",
            "success"
        );

    } catch (error) {
        console.error("Error publicando la publicación:", error);
        mostrarErroresServidor(error);

    } finally {
        cambiarEstadoBotones(false);
    }
}

/* Construir vista previa */
function mostrarVistaPrevia() {
    previaTitulo.textContent =
        tituloPublicacion.value.trim() || "Título de la publicación";

    previaResumen.textContent =
        resumenPublicacion.value.trim();

    previaCategoria.textContent =
        categoriaPublicacion.selectedOptions[0]?.textContent || "";

    previaEtiquetas.replaceChildren();

    normalizePostTags(etiquetasPublicacion.value).forEach(etiqueta => {
        const elemento = document.createElement("span");

        elemento.className = "tag-chip";
        elemento.textContent = etiqueta;

        previaEtiquetas.appendChild(elemento);
    });

    previaContenido.replaceChildren();

    const contenido = contenidoPublicacion.value.trim();

    if (contenido) {
        contenido.split(/\n+/).forEach(parrafo => {
            if (!parrafo.trim()) return;

            const elemento = document.createElement("p");
            elemento.textContent = parrafo;

            previaContenido.appendChild(elemento);
        });
    } else {
        const elemento = document.createElement("p");
        elemento.textContent = "El contenido de tu publicación aparecerá aquí.";

        previaContenido.appendChild(elemento);
    }

    const portada = portadaPublicacion.value.trim();

    if (portada && validatePostCover(portada)) {
        previaPortada.src = portada;
        previaPortada.classList.remove("d-none");
    } else {
        previaPortada.removeAttribute("src");
        previaPortada.classList.add("d-none");
    }

    modalVistaPrevia.show();
}

/* Comprobar si el formulario tiene cambios */
function marcarCambiosSinGuardar() {
    if (!guardando) {
        cambiosSinGuardar = true;
    }
}

/* Cargar publicación existente */
async function cargarPublicacionExistente() {
    const respuesta = await obtenerMiPublicacion(
        identificadorPublicacion
    );

    publicacionActual = respuesta.data;

    if (!publicacionActual) {
        throw new Error("No se encontró la publicación solicitada.");
    }

    mostrarDatosPublicacion(publicacionActual);
    cambiosSinGuardar = false;
}

/* Inicializar editor */
async function inicializarEditor() {
    const usuario = await requireAuth("autor");

    if (!usuario) return;

    cambiarEstadoBotones(true);

    try {
        await cargarCategorias();

        if (identificadorPublicacion) {
            await cargarPublicacionExistente();
        } else {
            tituloPagina.textContent = "Nueva publicación";

            actualizarEstadoVisual("borrador");
            mostrarSlug(null);
            actualizarContadores();
            mostrarEtiquetas();
            actualizarPortada();

            cambiosSinGuardar = false;
        }

    } catch (error) {
        console.error("Error inicializando el editor:", error);

        mostrarAlerta(
            error.message || "No fue posible cargar el editor.",
            "danger"
        );

    } finally {
        cambiarEstadoBotones(false);
    }
}

/* Eventos de los botones */
btnGuardarBorrador.addEventListener("click", guardarBorrador);
btnPublicar.addEventListener("click", publicarPublicacion);
btnVistaPrevia.addEventListener("click", mostrarVistaPrevia);

/* Eventos de actualización visual */
tituloPublicacion.addEventListener("input", actualizarContadores);
resumenPublicacion.addEventListener("input", actualizarContadores);
contenidoPublicacion.addEventListener("input", actualizarContadores);
etiquetasPublicacion.addEventListener("input", mostrarEtiquetas);
portadaPublicacion.addEventListener("input", actualizarPortada);

/* Detectar cambios en el formulario */
formularioPublicacion.addEventListener("input", marcarCambiosSinGuardar);
formularioPublicacion.addEventListener("change", marcarCambiosSinGuardar);

/* Advertir antes de salir con cambios sin guardar */
window.addEventListener("beforeunload", evento => {
    if (!cambiosSinGuardar) return;

    evento.preventDefault();
    evento.returnValue = "";
});

/* Inicializar */
inicializarEditor();
