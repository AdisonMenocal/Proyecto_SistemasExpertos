// Panel del autor (I2) · Editor · RF-07, RF-09, RF-10 · RN-04, RN-05, RN-09, RN-12
// #/panel/editor (nueva) · #/panel/editor/<id> (existente)
// M6: mientras sea borrador (nueva o ya guardada) → «Guardar borrador» y «Publicar»
//     publicada o archivada → solo «Actualizar publicación» (el estado no cambia)

const editorSinBlog = document.getElementById("editorSinBlog");
const formEditor = document.getElementById("formEditor");
const editorTituloPagina = document.getElementById("editorTituloPagina");
const editorEstado = document.getElementById("editorEstado");
const editorSlug = document.getElementById("editorSlug");
const editorDescripcionEstado = document.getElementById("editorDescripcionEstado");
const editorVerPublicado = document.getElementById("editorVerPublicado");
const editorBotonGuardar = document.getElementById("editorBotonGuardar");
const editorBotonActualizar = document.getElementById("editorBotonActualizar");
const editorBotonPublicar = document.getElementById("editorBotonPublicar");
const editorBotonPrevia = document.getElementById("editorBotonPrevia");
const editorTitulo = document.getElementById("editor-titulo");
const editorResumen = document.getElementById("editor-resumen");
const editorContenido = document.getElementById("editor-contenido");
const editorCategoria = document.getElementById("editor-categoria");
const editorEtiquetas = document.getElementById("editor-etiquetas");
const editorPortada = document.getElementById("editor-portada");
const editorEtiquetasPrevia = document.getElementById("editorEtiquetasPrevia");
const editorPortadaPrevia = document.getElementById("editorPortadaPrevia");
const editorPalabras = document.getElementById("editorPalabras");

const MAX_TITULO = 150;
const MAX_RESUMEN = 300;
const MAX_CONTENIDO = 20000;
const MAX_ETIQUETAS = 8;

let editorPublicacion = null;        // null = publicación nueva; si no, la Publicación completa (4.7)
let editorRecienCreada = "";         // id recién creado: al cambiar la dirección no se vuelve a pedir

async function cargarPanelEditor(id) {
    //recién creada: la dirección cambió a #/panel/editor/<id> pero los datos ya están en pantalla
    if (id && id === editorRecienCreada && editorPublicacion && editorPublicacion.id === id) {
        editorRecienCreada = "";
        pintarModoEditor();
        return;
    }
    editorRecienCreada = "";

    await cargarBlogDelPanel();
    if (!panelTieneBlog) {
        formEditor.classList.add("d-none");
        editorSinBlog.innerHTML = htmlSinBlog();
        return;
    }
    editorSinBlog.innerHTML = "";
    formEditor.classList.add("d-none");
    editorSinBlog.innerHTML = estadoCargando("Cargando editor…");

    editorPublicacion = null;
    formEditor.reset();
    limpiarErroresDeCampos(formEditor);
    await cargarCategoriasEditor();

    if (id) {
        try {
            const respuesta = await obtenerMiPublicacionBackend(id);
            editorPublicacion = respuesta.data;
            llenarEditor(editorPublicacion);
        } catch (error) {
            //404 no existe · 403 no es tuya (RN-06)
            editorSinBlog.innerHTML = estadoError(error.message);
            editorSinBlog.insertAdjacentHTML("beforeend", `<p class="text-center"><a class="boton boton--secundario" href="#/panel/publicaciones">Volver a Mis publicaciones</a></p>`);
            return;
        }
    }

    editorSinBlog.innerHTML = "";
    formEditor.classList.remove("d-none");
    pintarModoEditor();
    actualizarContadoresEditor();
    pintarEtiquetasEditor();
    pintarPortadaEditor();
}

// categorías activas (las desactivadas no se pueden elegir, CONTRATO.md §5)
async function cargarCategoriasEditor() {
    let opciones = `<option value="">Sin categoría</option>`;
    try {
        const respuesta = await obtenerCategoriasBackend();
        for (const categoria of respuesta.data) {
            opciones += `<option value="${escaparHTML(categoria.id)}">${escaparHTML(categoria.nombre)}</option>`;
        }
    } catch (error) {
        opciones = `<option value="">Sin categoría (no se pudo cargar la lista)</option>`;
    }
    editorCategoria.innerHTML = opciones;
}

function llenarEditor(publicacion) {
    editorTitulo.value = publicacion.titulo;
    editorResumen.value = publicacion.resumen;
    editorContenido.value = publicacion.contenido;
    editorPortada.value = publicacion.portada;
    editorEtiquetas.value = publicacion.etiquetas.join(", ");

    editorCategoria.value = "";
    if (publicacion.categoria) {
        editorCategoria.value = publicacion.categoria.id;
        //si el admin la desactivó, se muestra para que el autor sepa cuál tenía y elija otra
        if (editorCategoria.value !== publicacion.categoria.id) {
            const opcion = document.createElement("option");
            opcion.value = publicacion.categoria.id;
            opcion.textContent = `${publicacion.categoria.nombre} (desactivada)`;
            editorCategoria.append(opcion);
            editorCategoria.value = publicacion.categoria.id;
        }
    }
}

// botones, estado y textos según sea nueva o existente (M6)
function pintarModoEditor() {
    let estado = "borrador";
    if (editorPublicacion) {
        estado = editorPublicacion.estado;
    }
    editorEstado.innerHTML = insigniaEstado(estado);

    if (!editorPublicacion) {
        editorTituloPagina.textContent = "Nueva publicación";
        editorSlug.textContent = "La dirección se generará al guardar el borrador.";
        editorBotonGuardar.hidden = false;
        editorBotonActualizar.hidden = true;
        editorBotonPublicar.hidden = false;
        editorVerPublicado.hidden = true;
        document.title = `Nueva publicación · ${NOMBRE_SITIO}`;
    } else {
        editorTituloPagina.textContent = "Editar publicación";
        editorSlug.textContent = `Dirección: #/articulo/${editorPublicacion.slug}`;
        //borrador → «Guardar borrador» y «Publicar» · publicada o archivada → solo «Actualizar publicación»
        const esBorrador = estado === "borrador";
        editorBotonGuardar.hidden = !esBorrador;
        editorBotonActualizar.hidden = esBorrador;
        editorBotonPublicar.hidden = !esBorrador;
        editorVerPublicado.hidden = estado !== "publicado";
        editorVerPublicado.href = `#/articulo/${encodeURIComponent(editorPublicacion.slug)}`;
        document.title = `Editar «${editorPublicacion.titulo}» · ${NOMBRE_SITIO}`;
    }

    if (estado === "publicado") {
        editorDescripcionEstado.textContent = "Está publicada: aparece en tu blog y en Explorar. Al actualizarla debe seguir cumpliendo el mínimo para publicar (RN-09).";
    } else if (estado === "archivado") {
        editorDescripcionEstado.textContent = "Está archivada: no aparece en público. Para recuperarla usa «Recuperar como borrador» en Mis publicaciones.";
    } else {
        editorDescripcionEstado.textContent = "Mientras sea borrador, solo tú puedes verla. Al publicarla aparecerá en tu blog y en Explorar.";
    }
}

function actualizarContadoresEditor() {
    pintarContador("editorContadorTitulo", editorTitulo.value.length, MAX_TITULO);
    pintarContador("editorContadorResumen", editorResumen.value.length, MAX_RESUMEN);
    pintarContador("editorContadorContenido", editorContenido.value.length, MAX_CONTENIDO);
    const texto = editorContenido.value.trim();
    let palabras = 0;
    if (texto !== "") {
        palabras = texto.split(/\s+/).length;
    }
    editorPalabras.textContent = `${palabras} palabras · ${minutosDeLectura(texto)} min de lectura`;
}

function alEscribirEnEditor(control) {
    limpiarErrorAlEscribir(control);
    actualizarContadoresEditor();
}

// RN-12: así se guardarán (minúsculas, sin tildes, con guiones)
function pintarEtiquetasEditor() {
    limpiarErrorAlEscribir(editorEtiquetas);
    let html = "";
    for (const etiqueta of normalizarEtiquetasTexto(editorEtiquetas.value)) {
        html += `<span class="tag">#${escaparHTML(etiqueta)}</span>`;
    }
    editorEtiquetasPrevia.innerHTML = html;
}

function pintarPortadaEditor() {
    limpiarErrorAlEscribir(editorPortada);
    pintarVistaImagen(editorPortadaPrevia, editorPortada.value, "La vista previa de la portada aparecerá aquí", "editor-portada-error");
}

// lo que se envía (lista blanca: nunca estado, autor, blog ni slug)
function datosDelEditor() {
    let categoria = null;
    if (editorCategoria.value) {
        categoria = editorCategoria.value;
    }
    return {
        titulo: editorTitulo.value.trim(),
        resumen: editorResumen.value.trim(),
        contenido: editorContenido.value,
        portada: editorPortada.value.trim(),
        categoria: categoria,
        etiquetas: normalizarEtiquetasTexto(editorEtiquetas.value)
    };
}

// paraPublicar: exige los mínimos de RN-09 (título ≥ 5 y contenido ≥ 50)
function validarEditor(datos, paraPublicar) {
    const campos = {};
    if (paraPublicar) {
        if (datos.titulo.length < 5 || datos.titulo.length > MAX_TITULO) {
            campos.titulo = "Para publicar, el título debe tener entre 5 y 150 caracteres";
        }
        if (datos.contenido.trim().length < 50) {
            campos.contenido = "Para publicar, el contenido debe tener al menos 50 caracteres";
        }
    } else if (datos.titulo.length < 3 || datos.titulo.length > MAX_TITULO) {
        campos.titulo = "El título debe tener entre 3 y 150 caracteres";
    }
    if (datos.contenido.length > MAX_CONTENIDO) {
        campos.contenido = "El contenido no puede pasar de 20 000 caracteres";
    }
    if (datos.resumen.length > MAX_RESUMEN) {
        campos.resumen = "El resumen no puede pasar de 300 caracteres";
    }
    if (!esUrlDeImagenValida(datos.portada)) {
        campos.portada = "Escribe una URL que empiece con http:// o https:// (máximo 500 caracteres)";
    }
    if (datos.etiquetas.length > MAX_ETIQUETAS) {
        campos.etiquetas = "Máximo 8 etiquetas";
    }
    return campos;
}

// muestra los errores debajo de cada campo y lleva el foco al primero
function mostrarErroresDelEditor(campos) {
    mostrarErroresDeCampos("editor", campos);
    const primero = formEditor.querySelector("[aria-invalid='true']");
    if (primero) {
        primero.focus();
    }
}

function bloquearEditor(ocupado, textoBoton, boton) {
    const botones = [editorBotonGuardar, editorBotonActualizar, editorBotonPublicar, editorBotonPrevia];
    for (const cadaBoton of botones) {
        cadaBoton.disabled = ocupado;
    }
    if (boton) {
        boton.textContent = textoBoton;
    }
}

// error del backend: campos → debajo de cada caja; si no, el mensaje en el modal
function mostrarErrorDelBackendEnEditor(titulo, error) {
    if (error.status === 401) {
        return;
    }
    if (error.campos) {
        mostrarErroresDelEditor(error.campos);
    }
    mostrarMensaje(titulo, error.message, "error");
}

// «Guardar borrador»: nueva → POST /posts · borrador ya guardado → PUT /posts/:id (sigue en borrador)
async function guardarBorradorEditor() {
    limpiarErroresDeCampos(formEditor);
    const datos = datosDelEditor();
    const campos = validarEditor(datos, false);
    if (Object.keys(campos).length > 0) {
        mostrarErroresDelEditor(campos);
        return;
    }

    bloquearEditor(true, "Guardando…", editorBotonGuardar);
    try {
        if (editorPublicacion) {
            const respuesta = await editarPublicacionBackend(editorPublicacion.id, datos);
            editorPublicacion = respuesta.data;
            pintarModoEditor();
            mostrarMensaje("Borrador guardado", "Los cambios quedaron guardados. Publícalo cuando esté listo.", "exito");
        } else {
            const respuesta = await crearPublicacionBackend(datos);
            editorPublicacion = respuesta.data;
            mostrarMensaje("Borrador guardado", "Solo tú puedes verlo. Publícalo cuando esté listo.", "exito");
            //desde ahora es una publicación existente: la dirección pasa a #/panel/editor/<id>
            editorRecienCreada = editorPublicacion.id;
            location.replace(`#/panel/editor/${encodeURIComponent(editorPublicacion.id)}`);
        }
    } catch (error) {
        mostrarErrorDelBackendEnEditor("No se pudo guardar el borrador", error);
    }
    bloquearEditor(false, "Guardar borrador", editorBotonGuardar);
}

// publicación existente → «Actualizar publicación» (PUT /posts/:id, el estado no cambia)
async function actualizarPublicacionEditor() {
    limpiarErroresDeCampos(formEditor);
    const datos = datosDelEditor();
    const campos = validarEditor(datos, editorPublicacion.estado === "publicado");
    if (Object.keys(campos).length > 0) {
        mostrarErroresDelEditor(campos);
        return;
    }

    bloquearEditor(true, "Actualizando…", editorBotonActualizar);
    try {
        const respuesta = await editarPublicacionBackend(editorPublicacion.id, datos);
        editorPublicacion = respuesta.data;
        pintarModoEditor();
        mostrarMensaje("Publicación actualizada", "Los cambios quedaron guardados.", "exito");
    } catch (error) {
        mostrarErrorDelBackendEnEditor("No se pudo actualizar", error);
    }
    bloquearEditor(false, "Actualizar publicación", editorBotonActualizar);
}

// «Publicar»: primero guarda (POST si es nueva, PUT si es borrador) y después publica (PATCH, RN-09, RN-10)
async function publicarEditor() {
    limpiarErroresDeCampos(formEditor);
    const datos = datosDelEditor();
    const campos = validarEditor(datos, true);
    if (Object.keys(campos).length > 0) {
        mostrarErroresDelEditor(campos);
        return;
    }

    const eraNueva = editorPublicacion === null;
    bloquearEditor(true, "Publicando…", editorBotonPublicar);
    try {
        let guardada;
        if (eraNueva) {
            guardada = await crearPublicacionBackend(datos);
        } else {
            guardada = await editarPublicacionBackend(editorPublicacion.id, datos);
        }
        editorPublicacion = guardada.data;

        const publicada = await cambiarPublicacionBackend(editorPublicacion.id, true);
        editorPublicacion = publicada.data;
        mostrarMensaje("Publicación publicada", "Ya aparece en tu blog y en Explorar.", "exito");
    } catch (error) {
        mostrarErrorDelBackendEnEditor("No se pudo publicar", error);
    }
    bloquearEditor(false, "Publicar", editorBotonPublicar);

    //si se creó (aunque publicar fallara), la dirección pasa a la publicación existente
    if (eraNueva && editorPublicacion) {
        editorRecienCreada = editorPublicacion.id;
        location.replace(`#/panel/editor/${encodeURIComponent(editorPublicacion.id)}`);
    } else {
        pintarModoEditor();
    }
}

function verVistaPreviaEditor() {
    let categoria = "";
    if (editorCategoria.value) {
        categoria = editorCategoria.options[editorCategoria.selectedIndex].textContent;
    }
    const datos = datosDelEditor();
    datos.categoria = categoria;
    mostrarVistaPrevia(datos);
}
