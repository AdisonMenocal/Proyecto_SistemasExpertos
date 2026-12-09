// Panel del autor (I2) · Mi blog · RF-04, RF-20 · RN-02, RN-03 · #/panel/mi-blog
// sin blog → «Crear mi blog» (POST /blogs) · con blog → «Guardar cambios» (PUT /blogs/:id)

const miBlogTitulo = document.getElementById("miBlogTitulo");
const miBlogVer = document.getElementById("miBlogVer");
const formMiBlog = document.getElementById("formMiBlog");
const miBlogNombre = document.getElementById("miBlog-nombre");
const miBlogDescripcion = document.getElementById("miBlog-descripcion");
const miBlogSlug = document.getElementById("miBlog-slug");
const miBlogImagen = document.getElementById("miBlog-imagen");
const miBlogBoton = document.getElementById("miBlogBoton");
const miBlogDireccion = document.getElementById("miBlogDireccion");
const miBlogImagenPrevia = document.getElementById("miBlogImagenPrevia");
const miBlogPreviaPortada = document.getElementById("miBlogPreviaPortada");
const miBlogPreviaNombre = document.getElementById("miBlogPreviaNombre");
const miBlogPreviaDescripcion = document.getElementById("miBlogPreviaDescripcion");

const PATRON_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

let miBlogSlugEditado = false;   // si la persona escribió el slug a mano, ya no se calcula del nombre

// "Código con Ana" → "codigo-con-ana" (igual que el backend)
function slugDesdeTexto(texto) {
    return quitarTildes(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

async function cargarPanelMiBlog() {
    formMiBlog.reset();
    limpiarErroresDeCampos(formMiBlog);
    miBlogBoton.disabled = true;
    miBlogTitulo.textContent = "Cargando mi blog…";

    await cargarBlogDelPanel();
    miBlogBoton.disabled = false;

    if (panelBlog) {
        miBlogTitulo.textContent = "Mi blog";
        miBlogBoton.textContent = "Guardar cambios";
        miBlogNombre.value = panelBlog.nombre;
        miBlogDescripcion.value = panelBlog.descripcion;
        miBlogSlug.value = panelBlog.slug;
        miBlogImagen.value = panelBlog.imagen;
        miBlogSlugEditado = true;
        miBlogVer.hidden = false;
        miBlogVer.href = `#/blog/${encodeURIComponent(panelBlog.slug)}`;
    } else {
        miBlogTitulo.textContent = "Crea tu blog";
        miBlogBoton.textContent = "Crear mi blog";
        miBlogSlugEditado = false;
        miBlogVer.hidden = true;
    }
    pintarPreviaMiBlog();
    pintarImagenMiBlog();
}

function alEscribirNombreMiBlog() {
    limpiarErrorAlEscribir(miBlogNombre);
    if (!miBlogSlugEditado) {
        miBlogSlug.value = slugDesdeTexto(miBlogNombre.value);
    }
    pintarPreviaMiBlog();
}

function alEscribirSlugMiBlog() {
    limpiarErrorAlEscribir(miBlogSlug);
    miBlogSlugEditado = miBlogSlug.value.trim() !== "";
    pintarPreviaMiBlog();
}

function pintarPreviaMiBlog() {
    limpiarErrorAlEscribir(miBlogDescripcion);
    pintarContador("miBlogContadorDescripcion", miBlogDescripcion.value.length, 300);

    let slug = miBlogSlug.value.trim();
    if (slug === "") {
        slug = "tu-blog";
    }
    miBlogDireccion.innerHTML = `Tu blog estará en: <strong>${escaparHTML(`${location.origin}${location.pathname}#/blog/${slug}`)}</strong>`;

    miBlogPreviaNombre.textContent = miBlogNombre.value.trim() || "Nombre de tu blog";
    miBlogPreviaDescripcion.textContent = miBlogDescripcion.value.trim() || "La descripción de tu blog aparecerá aquí.";
}

function pintarImagenMiBlog() {
    limpiarErrorAlEscribir(miBlogImagen);
    pintarVistaImagen(miBlogImagenPrevia, miBlogImagen.value, "La imagen de portada aparecerá aquí", "miBlog-imagen-error");
    pintarVistaImagen(miBlogPreviaPortada, miBlogImagen.value, "Imagen de portada", null);
}

function validarMiBlog(datos) {
    const campos = {};
    if (datos.nombre.length < 3 || datos.nombre.length > 60) {
        campos.nombre = "El nombre debe tener entre 3 y 60 caracteres";
    }
    if (datos.descripcion.length > 300) {
        campos.descripcion = "Máximo 300 caracteres";
    }
    if (datos.slug !== "" && !PATRON_SLUG.test(datos.slug)) {
        campos.slug = "Usa solo letras minúsculas, números y guiones (ej. codigo-con-ana)";
    }
    if (!esUrlDeImagenValida(datos.imagen)) {
        campos.imagen = "Escribe una URL que empiece con http:// o https:// (máximo 500 caracteres)";
    }
    return campos;
}

async function guardarMiBlog(evento) {
    evento.preventDefault();
    limpiarErroresDeCampos(formMiBlog);

    //lista blanca: los 4 campos del contrato (§7.2); el dueño sale de la sesión
    const datos = {
        nombre: miBlogNombre.value.trim(),
        descripcion: miBlogDescripcion.value.trim(),
        slug: miBlogSlug.value.trim(),
        imagen: miBlogImagen.value.trim()
    };
    const campos = validarMiBlog(datos);
    if (Object.keys(campos).length > 0) {
        mostrarErroresDeCampos("miBlog", campos);
        formMiBlog.querySelector("[aria-invalid='true']").focus();
        return;
    }

    const textoBoton = miBlogBoton.textContent;
    miBlogBoton.disabled = true;
    miBlogBoton.textContent = "Guardando…";
    try {
        if (panelBlog) {
            await editarBlogBackend(panelBlog.id, datos);
            mostrarMensaje("Blog actualizado", "Los cambios ya se ven en la página pública de tu blog.", "exito");
        } else {
            await crearBlogBackend(datos);
            mostrarMensaje("¡Tu blog está listo!", "Ya puedes escribir tu primera publicación desde «Nuevo artículo».", "exito");
        }
        //vuelve a pedir el blog: actualiza el menú (ya aparecen las opciones que necesitan blog)
        await cargarPanelMiBlog();
    } catch (error) {
        if (error.campos) {
            mostrarErroresDeCampos("miBlog", error.campos);
        }
        if (error.status !== 401) {
            //409 «Esa dirección ya está en uso» o «Ya tienes un blog»
            mostrarMensaje("No se pudo guardar el blog", error.message, "error");
        }
        miBlogBoton.textContent = textoBoton;
    }
    miBlogBoton.disabled = false;
}
