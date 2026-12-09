// Comunes del panel del autor (I2): mi blog, menú lateral y vista previa de una publicación

const enlacesQueNecesitanBlog = document.querySelectorAll("#menuPanelEnlaces [data-necesita-blog]");
const modalVistaPrevia = document.getElementById("modalVistaPrevia");
const vistaPreviaPortada = document.getElementById("vistaPreviaPortada");
const vistaPreviaCategoria = document.getElementById("vistaPreviaCategoria");
const vistaPreviaTitulo = document.getElementById("vistaPreviaTitulo");
const vistaPreviaResumen = document.getElementById("vistaPreviaResumen");
const vistaPreviaEtiquetas = document.getElementById("vistaPreviaEtiquetas");
const vistaPreviaContenido = document.getElementById("vistaPreviaContenido");

let panelBlog = null;          // mi blog (Blog 4.4) o null si todavía no lo creo
let panelTieneBlog = true;     // si /me/blog falla, no se esconde nada

// GET /me/blog: guarda el blog y esconde del menú lo que necesita blog (RN-02: primero se crea el blog)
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

// lo que ve quien entra a una pantalla que necesita blog sin haberlo creado
function htmlSinBlog() {
    return estadoVacio("Primero crea tu blog: ahí vivirán tus publicaciones.", { texto: "Crear mi blog", enlace: "#/panel/mi-blog" });
}

// RN-12: igual que el backend: minúsculas, sin tildes, espacios → guion, sin repetidas ni vacías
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

// vista previa de una publicación (editor y «ver» de un borrador en Mis publicaciones)
// datos: { titulo, resumen, contenido, portada, categoria (nombre o ""), etiquetas: [] }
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

    //el contenido siempre como texto (nunca innerHTML)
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

// vista previa de una imagen por URL (portada, imagen del blog, avatar)
// contenedor: .vista-imagen · textoVacio: lo que se ve sin imagen · avisoId: id del texto de error (o null)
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
    //si la imagen no carga: se quita y se avisa debajo del campo
    contenedor.querySelector("img").addEventListener("error", function () {
        this.remove();
        if (aviso) {
            aviso.textContent = "No se pudo cargar la imagen. Comprueba la dirección.";
        }
    });
}

// URL de imagen válida para el contrato (§5): vacía, o http(s):// de máximo 500
function esUrlDeImagenValida(url) {
    const texto = url.trim();
    if (texto === "") {
        return true;
    }
    return texto.length <= 500 && /^https?:\/\/\S+$/i.test(texto);
}

// contador «12/300» que se pone rojo al llegar al límite
function pintarContador(idContador, largo, maximo) {
    const contador = document.getElementById(idContador);
    contador.textContent = `${largo}/${maximo}`;
    contador.classList.toggle("panel-contador--limite", largo >= maximo);
}
