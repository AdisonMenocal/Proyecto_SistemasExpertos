/*
 * Integrante: I2 · Luis Ariel Gonzales Lizardo
 *
 * Comunes del panel del autor: carga de mi blog, menú lateral y vista
 * previa de una publicación.
 */

const enlacesQueNecesitanBlog = document.querySelectorAll("#menuPanelEnlaces [data-necesita-blog]");
const modalVistaPrevia = document.getElementById("modalVistaPrevia");
const vistaPreviaPortada = document.getElementById("vistaPreviaPortada");
const vistaPreviaCategoria = document.getElementById("vistaPreviaCategoria");
const vistaPreviaTitulo = document.getElementById("vistaPreviaTitulo");
const vistaPreviaResumen = document.getElementById("vistaPreviaResumen");
const vistaPreviaEtiquetas = document.getElementById("vistaPreviaEtiquetas");
const vistaPreviaContenido = document.getElementById("vistaPreviaContenido");

let panelBlog = null;
let panelTieneBlog = true;

async function cargarBlogDelPanel() {
    try {
        const respuesta = await obtenerMiBlogBackend();
        panelBlog = respuesta.data;
        panelTieneBlog = panelBlog !== null;
    } catch (error) {
        panelBlog = null;
        panelTieneBlog = true;
    }
    pintarMenuPanel();
}

function pintarMenuPanel() {
    for (const enlace of enlacesQueNecesitanBlog) {
        enlace.hidden = !panelTieneBlog;
    }
}

function htmlSinBlog() {
    return estadoVacio("Primero crea tu blog: ahí vivirán tus publicaciones.", { texto: "Crear mi blog", enlace: "#/panel/mi-blog" });
}

function normalizarEtiquetasTexto(texto) {
    const etiquetas = [];
    for (const parte of String(texto || "").split(",")) {
        const etiqueta = quitarTildes(parte).trim().replace(/\s+/g, "-");
        if (etiqueta !== "" && !etiquetas.includes(etiqueta)) {
            etiquetas.push(etiqueta);
        }
    }
    return etiquetas;
}

function mostrarVistaPrevia(datos) {
    vistaPreviaPortada.innerHTML = "";
    const urlPortada = urlSegura(datos.portada);
    if (urlPortada) {
        vistaPreviaPortada.innerHTML = `<img src="${urlPortada}" alt="" onerror="this.remove()">`;
    }
    vistaPreviaCategoria.textContent = datos.categoria;
    vistaPreviaTitulo.textContent = datos.titulo || "Título de la publicación";
    vistaPreviaResumen.textContent = datos.resumen;

    let etiquetas = "";
    for (const etiqueta of datos.etiquetas) {
        etiquetas += `<span class="tag">#${escaparHTML(etiqueta)}</span>`;
    }
    vistaPreviaEtiquetas.innerHTML = etiquetas;

    vistaPreviaContenido.innerHTML = "";
    const parrafos = String(datos.contenido || "").split(/\r?\n\s*\r?\n/);
    let hayTexto = false;
    for (const parrafo of parrafos) {
        if (parrafo.trim() !== "") {
            const elemento = document.createElement("p");
            elemento.textContent = parrafo.trim();
            vistaPreviaContenido.append(elemento);
            hayTexto = true;
        }
    }
    if (!hayTexto) {
        const elemento = document.createElement("p");
        elemento.className = "color-muted";
        elemento.textContent = "El contenido de tu publicación aparecerá aquí.";
        vistaPreviaContenido.append(elemento);
    }

    bootstrap.Modal.getOrCreateInstance(modalVistaPrevia).show();
}

function pintarVistaImagen(contenedor, url, textoVacio, avisoId) {
    const aviso = avisoId ? document.getElementById(avisoId) : null;
    if (aviso) {
        aviso.textContent = "";
    }
    const urlLimpia = urlSegura(url);
    if (!urlLimpia) {
        contenedor.innerHTML = `<span>${escaparHTML(textoVacio)}</span>`;
        return;
    }
    contenedor.innerHTML = `<span>${escaparHTML(textoVacio)}</span><img src="${urlLimpia}" alt="">`;
    contenedor.querySelector("img").addEventListener("error", function () {
        this.remove();
        if (aviso) {
            aviso.textContent = "No se pudo cargar la imagen. Comprueba la dirección.";
        }
    });
}

function esUrlDeImagenValida(url) {
    const texto = url.trim();
    if (texto === "") {
        return true;
    }
    return texto.length <= 500 && /^https?:\/\/\S+$/i.test(texto);
}

function pintarContador(idContador, largo, maximo) {
    const contador = document.getElementById(idContador);
    contador.textContent = `${largo}/${maximo}`;
    contador.classList.toggle("panel-contador--limite", largo >= maximo);
}
