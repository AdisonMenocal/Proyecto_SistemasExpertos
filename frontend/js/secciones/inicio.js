// Sección Inicio (I1): destacado, categorías y artículos recientes · #/

const inicioBotonEscribir = document.getElementById("inicioBotonEscribir");
const inicioDestacado = document.getElementById("inicioDestacado");
const inicioCategoriasZona = document.getElementById("inicioCategoriasZona");
const inicioCategorias = document.getElementById("inicioCategorias");
const inicioRecientes = document.getElementById("inicioRecientes");
const inicioMas = document.getElementById("inicioMas");

const INICIO_CANTIDAD_RECIENTES = 6;
const INICIO_VISIBLES_EN_MOVIL = 2;   // «Inicio (móvil 375)»: 2 tarjetas y «Cargar más»

function cargarInicio() {
    //«Empieza a escribir»: con sesión va al editor, sin sesión a crear cuenta
    if (haySesion()) {
        inicioBotonEscribir.href = "#/panel/editor";
    } else {
        inicioBotonEscribir.href = "#/registro";
    }
    cargarInicioPublicaciones();
    cargarInicioCategorias();
}

// una sola petición alimenta el destacado y la cuadrícula de recientes
async function cargarInicioPublicaciones() {
    //1. carga
    inicioDestacado.classList.add("d-lg-block");
    inicioDestacado.innerHTML = `
        <div class="destacado destacado--cargando" aria-hidden="true">
            <div class="destacado__portada"></div>
            <div class="destacado__cuerpo">
                <span class="linea-esqueleto linea-esqueleto--corta"></span>
                <span class="linea-esqueleto linea-esqueleto--titulo"></span>
                <span class="linea-esqueleto linea-esqueleto--media"></span>
            </div>
        </div>`;
    inicioRecientes.innerHTML = estadoCargando("Cargando publicaciones…");
    inicioMas.innerHTML = "";

    try {
        //2. pedir datos
        const respuesta = await obtenerPublicacionesBackend({ limite: INICIO_CANTIDAD_RECIENTES + 1 });
        const publicaciones = respuesta.data;

        //3. vacío
        if (publicaciones.length === 0) {
            inicioDestacado.classList.remove("d-lg-block");
            let enlace = "#/registro";
            if (haySesion()) {
                enlace = "#/panel/editor";
            }
            inicioRecientes.innerHTML = estadoVacio("Aún no hay publicaciones.", { texto: "Sé el primero en escribir", enlace: enlace });
            return;
        }

        //4. pintar: la primera es el destacado (solo en escritorio)
        inicioDestacado.innerHTML = htmlInicioDestacado(publicaciones[0]);

        //en celular el destacado está oculto, así que la cuadrícula empieza por él
        let recientes = publicaciones.slice(1);
        if (!window.matchMedia("(min-width: 992px)").matches) {
            recientes = publicaciones;
        }

        let tarjetas = "";
        let posicion = 0;
        for (const publicacion of recientes.slice(0, INICIO_CANTIDAD_RECIENTES)) {
            //en celular solo se ven las 2 primeras; las demás aparecen con «Cargar más»
            let oculta = "";
            if (posicion >= INICIO_VISIBLES_EN_MOVIL) {
                oculta = " tarjeta-oculta-movil";
            }
            tarjetas += `<div class="col-12 col-md-6 col-lg-4${oculta}">${tarjetaPublicacion(publicacion)}</div>`;
            posicion++;
        }
        inicioRecientes.innerHTML = `<div class="row g-3 g-md-4">${tarjetas}</div>`;
        pintarInicioBotonMas();
    } catch (error) {
        //5. error con «Reintentar»
        inicioDestacado.classList.remove("d-lg-block");
        inicioRecientes.innerHTML = estadoError(error.message, "cargarInicioPublicaciones()");
    }
}

// el artículo publicado más reciente (el listado no trae contenido: aquí no hay minutos de lectura)
function htmlInicioDestacado(publicacion) {
    const enlace = `#/articulo/${encodeURIComponent(publicacion.slug)}`;

    let portada = "";
    const urlPortada = urlSegura(publicacion.portada);
    if (urlPortada) {
        portada = `<img src="${urlPortada}" alt="" onerror="this.remove()">`;
    }

    let etiqueta = "DESTACADO";
    if (publicacion.categoria) {
        etiqueta = `DESTACADO · ${escaparHTML(publicacion.categoria.nombre)}`;
    }

    let nombreAutor = "";
    if (publicacion.autor) {
        nombreAutor = publicacion.autor.nombre;
    }

    return `
        <article class="destacado">
            <a class="destacado__portada" href="${enlace}" tabindex="-1" aria-hidden="true">${portada}</a>
            <div class="destacado__cuerpo">
                <span class="texto-label-s color-accent text-uppercase">${etiqueta}</span>
                <h2 class="destacado__titulo texto-h2 mb-0"><a href="${enlace}">${escaparHTML(publicacion.titulo)}</a></h2>
                <p class="texto-caption color-muted mb-0">
                    ${escaparHTML(nombreAutor)} · <time datetime="${escaparHTML(publicacion.fechaPublicacion)}">${formatearFecha(publicacion.fechaPublicacion)}</time>
                </p>
            </div>
        </article>`;
}

// «Cargar más» (solo celular): 2 tarjetas más cada vez; al final, «Ver todos los artículos»
function pintarInicioBotonMas() {
    const quedan = inicioRecientes.querySelectorAll(".tarjeta-oculta-movil").length;
    if (quedan > 0) {
        inicioMas.innerHTML = `<button type="button" class="boton boton--secundario" onclick="mostrarMasRecientes()">Cargar más</button>`;
    } else {
        inicioMas.innerHTML = `<a class="boton boton--secundario" href="#/explorar">Ver todos los artículos</a>`;
    }
}

function mostrarMasRecientes() {
    const ocultas = inicioRecientes.querySelectorAll(".tarjeta-oculta-movil");
    let mostradas = 0;
    for (const columna of ocultas) {
        if (mostradas < INICIO_VISIBLES_EN_MOVIL) {
            columna.classList.remove("tarjeta-oculta-movil");
            //accesibilidad: el foco pasa a la primera tarjeta nueva
            if (mostradas === 0) {
                columna.querySelector(".tarjeta-articulo__titulo a").focus();
            }
            mostradas++;
        }
    }
    pintarInicioBotonMas();
}

// fila de categorías activas: cada una abre Explorar filtrado
async function cargarInicioCategorias() {
    inicioCategoriasZona.classList.remove("d-none");
    let esqueleto = "";
    for (let numero = 0; numero < 5; numero++) {
        esqueleto += `<span class="tag-esqueleto" aria-hidden="true"></span>`;
    }
    inicioCategorias.innerHTML = esqueleto;

    try {
        const respuesta = await obtenerCategoriasBackend();
        const categorias = respuesta.data;
        if (categorias.length === 0) {
            inicioCategoriasZona.classList.add("d-none");
            return;
        }

        let html = "";
        for (const categoria of categorias) {
            html += tagHTML(categoria.nombre, `#/explorar?categoria=${encodeURIComponent(categoria.slug)}`);
        }
        inicioCategorias.innerHTML = html;
    } catch (error) {
        inicioCategorias.innerHTML = `
            <span class="categorias__aviso" role="alert">
                ${escaparHTML(error.message)} <button type="button" onclick="cargarInicioCategorias()">Reintentar</button>
            </span>`;
    }
}
