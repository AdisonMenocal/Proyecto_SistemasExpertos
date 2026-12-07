
import { requireAuth } from "../../session/auth-guard.js";

import {
    obtenerMiBlog,
    crearBlog,
    actualizarBlog
} from "../../services/my-blog-service.js";

import {
    validateBlogName,
    validateBlogDescription,
    validateImageUrl,
    validateBlogSlug
} from "../../utils/validators.js";

/* Elementos del DOM */
const formularioBlog = document.getElementById("formularioBlog");

const tituloPagina = document.getElementById("tituloPagina");
const nombreBlog = document.getElementById("nombreBlog");
const descripcionBlog = document.getElementById("descripcionBlog");
const slugBlog = document.getElementById("slugBlog");
const imagenBlog = document.getElementById("imagenBlog");

const contadorDescripcion = document.getElementById("contadorDescripcion");
const direccionPublica = document.getElementById("direccionPublica");

const imagenPreview = document.getElementById("imagenPreview");
const imagenPreviewVacia = document.getElementById("imagenPreviewVacia");
const imagenError = document.getElementById("imagenError");

const portadaPreview = document.getElementById("portadaPreview");
const portadaPreviewVacia = document.getElementById("portadaPreviewVacia");

const previewNombre = document.getElementById("previewNombre");
const previewDescripcion = document.getElementById("previewDescripcion");
const previewSlug = document.getElementById("previewSlug");
const inicialBlog = document.getElementById("inicialBlog");

const verMiBlog = document.getElementById("verMiBlog");
const guardarBlog = document.getElementById("guardarBlog");
const guardarBlogInferior = document.getElementById("guardarBlogInferior");
const blogAlert = document.getElementById("blogAlert");

/* Estado */
let blogActual = null;
let slugModificado = false;

/* Generar slug a partir del nombre */
function generarSlug(nombre) {
    return nombre
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

/* Actualizar vista previa de la dirección pública */
function actualizarVistaSlug() {

    const slug = slugBlog.value.trim() || "tu-blog";

    const direccion = `/blog.html?slug=${encodeURIComponent(slug)}`;

    direccionPublica.textContent = direccion;
    previewSlug.textContent = direccion;
}

/* Actualizar vista previa del nombre */
function actualizarVistaNombre() {
    const nombre = nombreBlog.value.trim();

    previewNombre.textContent = nombre || "Nombre de tu blog";
    inicialBlog.textContent = nombre ? nombre.charAt(0).toUpperCase() : "B";
}

/* Actualizar vista previa de la descripción */
function actualizarVistaDescripcion() {
    previewDescripcion.textContent =
        descripcionBlog.value.trim() ||
        "La descripción de tu blog aparecerá aquí.";

    contadorDescripcion.textContent =
        `${descripcionBlog.value.length}/300`;
}

/* Mostrar la imagen de portada */
function actualizarImagenPreview() {
    const url = imagenBlog.value.trim();

    imagenError.classList.add("d-none");

    if (!url) {
        imagenPreview.classList.add("d-none");
        imagenPreviewVacia.classList.remove("d-none");

        portadaPreview.classList.add("d-none");
        portadaPreviewVacia.classList.remove("d-none");
        return;
    }

    try {
        const direccion = new URL(url);

        if (!["http:", "https:"].includes(direccion.protocol)) {
            throw new Error("URL no válida");
        }
    } catch {
        imagenPreview.classList.add("d-none");
        imagenPreviewVacia.classList.remove("d-none");

        portadaPreview.classList.add("d-none");
        portadaPreviewVacia.classList.remove("d-none");

        imagenError.classList.remove("d-none");
        return;
    }

    imagenPreview.src = url;
    portadaPreview.src = url;
}

/* Comprobar si la imagen cargó correctamente */
imagenPreview.addEventListener("load", () => {
    imagenPreview.classList.remove("d-none");
    imagenPreviewVacia.classList.add("d-none");

    portadaPreview.classList.remove("d-none");
    portadaPreviewVacia.classList.add("d-none");

    imagenError.classList.add("d-none");
});

/* Mostrar error si no carga la imagen */
imagenPreview.addEventListener("error", () => {
    imagenPreview.classList.add("d-none");
    imagenPreviewVacia.classList.remove("d-none");

    portadaPreview.classList.add("d-none");
    portadaPreviewVacia.classList.remove("d-none");

    imagenError.classList.remove("d-none");
});

/* Actualizar todas las vistas previas */
function actualizarVistasPrevias() {
    actualizarVistaNombre();
    actualizarVistaDescripcion();
    actualizarVistaSlug();
    actualizarImagenPreview();
}

/* Mostrar alertas */
function mostrarAlerta(mensaje, tipo = "danger") {
    blogAlert.textContent = mensaje;
    blogAlert.className = `alert alert-${tipo}`;
}

/* Ocultar alertas */
function ocultarAlerta() {
    blogAlert.textContent = "";
    blogAlert.className = "alert d-none";
}

/* Activar o desactivar botones */
function cambiarEstadoBotones(cargando) {
    guardarBlog.disabled = cargando;
    guardarBlogInferior.disabled = cargando;

    guardarBlog.textContent = cargando
        ? "Guardando..."
        : "Guardar cambios";

    guardarBlogInferior.textContent = cargando
        ? "Guardando..."
        : "Guardar cambios";
}

/* Mostrar los datos del blog */
function mostrarDatosBlog(blog) {
    nombreBlog.value = blog.nombre || "";
    descripcionBlog.value = blog.descripcion || "";
    slugBlog.value = blog.slug || "";
    imagenBlog.value = blog.imagen || "";

    actualizarVistasPrevias();
}

/* Cambiar el modo de la pantalla */
function actualizarModoPantalla() {


    if (blogActual) {

        tituloPagina.textContent = "Configura tu blog";

        // Mostrar enlace al blog público
        if (blogActual.slug) {

            verMiBlog.href =
                `../../blog.html?slug=${encodeURIComponent(blogActual.slug)}`;

            verMiBlog.classList.remove("d-none");

        } else {

            verMiBlog.classList.add("d-none");
        }

    } else {

        tituloPagina.textContent = "Crea tu blog";

        // Ocultar mientras no exista un blog
        verMiBlog.classList.add("d-none");
    }
}

/* Cargar el blog del autor */
async function cargarMiBlog() {
    try {
        const respuesta = await obtenerMiBlog();

        blogActual = respuesta.data || null;

        if (blogActual) {
            mostrarDatosBlog(blogActual);
            slugModificado = true;
        } else {
            formularioBlog.reset();
            slugModificado = false;
            actualizarVistasPrevias();
        }

        actualizarModoPantalla();

    } catch (error) {
        console.error("Error consultando el blog:", error);

        mostrarAlerta(
            error.message || "No fue posible consultar tu blog."
        );
    }
}

/* Validar formulario */
function validarFormulario() {
    formularioBlog.classList.add("was-validated");

    nombreBlog.setCustomValidity(
        validateBlogName(nombreBlog.value)
            ? ""
            : "El nombre debe tener entre 3 y 60 caracteres."
    );

    descripcionBlog.setCustomValidity(
        validateBlogDescription(descripcionBlog.value)
            ? ""
            : "La descripción no puede superar los 300 caracteres."
    );

    imagenBlog.setCustomValidity(
        validateImageUrl(imagenBlog.value)
            ? ""
            : "Introduce una URL HTTP o HTTPS válida de máximo 500 caracteres."
    );

    slugBlog.setCustomValidity(
        validateBlogSlug(slugBlog.value)
            ? ""
            : "La dirección debe contener letras minúsculas, números y guiones."
    );

    return formularioBlog.checkValidity();
}


/* Guardar el blog */
async function guardarMiBlog(evento) {
    evento.preventDefault();

    ocultarAlerta();

    if (!validarFormulario()) {
        mostrarAlerta(
            "Revisa los campos del formulario antes de continuar.",
            "warning"
        );
        return;
    }

    const datosBlog = {
        nombre: nombreBlog.value.trim(),
        descripcion: descripcionBlog.value.trim(),
        imagen: imagenBlog.value.trim(),
        slug: slugBlog.value.trim()
    };

    cambiarEstadoBotones(true);

    try {
        let respuesta;

        if (blogActual) {
            respuesta = await actualizarBlog(blogActual.id, datosBlog);
        } else {
            respuesta = await crearBlog(datosBlog);
        }

        blogActual = respuesta.data;

        mostrarDatosBlog(blogActual);
        actualizarModoPantalla();

        slugModificado = true;

        formularioBlog.classList.remove("was-validated");

        mostrarAlerta(
            respuesta.mensaje || "Los cambios se guardaron correctamente.",
            "success"
        );

    } catch (error) {
        console.error("Error guardando el blog:", error);

        if (error.campos) {
            const camposFormulario = {
                nombre: nombreBlog,
                descripcion: descripcionBlog,
                imagen: imagenBlog,
                slug: slugBlog
            };

            Object.entries(error.campos).forEach(([campo, mensaje]) => {
                if (camposFormulario[campo]) {
                    camposFormulario[campo].setCustomValidity(mensaje);
                }
            });

            formularioBlog.classList.add("was-validated");
        }

        mostrarAlerta(
            error.message || "No fue posible guardar los cambios.",
            "danger"
        );

    } finally {
        cambiarEstadoBotones(false);
    }
}

/* Eventos del formulario */
nombreBlog.addEventListener("input", () => {
    if (!slugModificado) {
        slugBlog.value = generarSlug(nombreBlog.value);
    }

    actualizarVistaNombre();
    actualizarVistaSlug();
});

descripcionBlog.addEventListener("input", actualizarVistaDescripcion);

slugBlog.addEventListener("input", () => {
    slugModificado = true;
    actualizarVistaSlug();
});

imagenBlog.addEventListener("input", actualizarImagenPreview);

formularioBlog.addEventListener("submit", guardarMiBlog);

/* Inicializar pantalla */
async function inicializarMiBlog() {
    const usuario = await requireAuth("autor");

    if (!usuario) return;

    await cargarMiBlog();
}

inicializarMiBlog();
