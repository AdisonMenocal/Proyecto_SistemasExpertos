// Sección Artículo (I1): detalle, «me gusta» (RF-16, RN-13), comentarios (RF-15, RN-14, RN-15) y «Más del blog»
// #/articulo/<slug>
// SEGURIDAD: el contenido del artículo se inserta como texto (textContent), nunca como HTML (XSS)

const articuloContenido = document.getElementById("articuloContenido");
const articuloReacciones = document.getElementById("articuloReacciones");
const reaccionesZona = document.getElementById("reaccionesZona");
const articuloComentarios = document.getElementById("articuloComentarios");
const comentariosTitulo = document.getElementById("comentariosTitulo");
const comentariosCaja = document.getElementById("comentariosCaja");
const comentariosLista = document.getElementById("comentariosLista");
const comentariosMas = document.getElementById("comentariosMas");
const articuloMasDelBlog = document.getElementById("articuloMasDelBlog");

const MAX_CARACTERES_COMENTARIO = 1000;   // CONTRATO.md §5
const CUANTAS_MAS_DEL_BLOG = 3;

let articuloActual = null;            // la publicación que se está leyendo
let reaccionesActuales = null;        // { totalMeGusta, meGusta }
let comentariosPaginaCargada = 0;
let comentariosTotalPaginas = 1;

// dirección del login que regresa a este artículo después de entrar
function direccionLoginConVolver() {
    return `#/login${armarConsulta({ volver: location.hash })}`;
}

async function cargarArticulo(slug) {
    articuloActual = null;
    articuloReacciones.hidden = true;
    articuloComentarios.hidden = true;
    articuloMasDelBlog.hidden = true;

    //1. carga (esqueleto)
    articuloContenido.innerHTML = `
        <div class="esqueleto" aria-hidden="true">
            <span class="esqueleto__bloque esqueleto__bloque--categoria"></span>
            <span class="esqueleto__bloque esqueleto__bloque--titulo"></span>
            <span class="esqueleto__bloque esqueleto__bloque--autor"></span>
            <div class="esqueleto__portada"></div>
            <span class="esqueleto__bloque esqueleto__bloque--linea"></span>
            <span class="esqueleto__bloque esqueleto__bloque--linea"></span>
        </div>
        <p class="solo-lectores" role="status">Cargando artículo…</p>`;

    try {
        //2. pedir
        const respuesta = await obtenerPublicacionBackend(slug);
        articuloActual = respuesta.data;

        //3. pintar y, aparte, las interacciones (usan el id, CONTRATO.md §8.4)
        pintarArticulo(articuloActual);
        cargarReacciones();
        iniciarComentarios();
        cargarMasDelBlog();
    } catch (error) {
        //404: no existe, o es borrador / archivado / oculto (RN-08: el visitante no debe verlo)
        if (error.status === 404) {
            document.title = `Artículo no encontrado · ${NOMBRE_SITIO}`;
            articuloContenido.innerHTML = estadoVacio("Artículo no encontrado", { texto: "Volver al inicio", enlace: "#/" });
        } else {
            articuloContenido.innerHTML = estadoError(error.message, "navegar()");
        }
    }
}

function pintarArticulo(publicacion) {
    let autor = {};
    if (publicacion.autor) {
        autor = publicacion.autor;
    }
    const enlaceAutor = `#/autor/${encodeURIComponent(autor.username || "")}`;

    //migas de pan: Inicio / blog / categoría
    let migas = `<li><a href="#/">Inicio</a></li>`;
    if (publicacion.blog) {
        migas += `<li><a href="#/blog/${encodeURIComponent(publicacion.blog.slug)}">${escaparHTML(publicacion.blog.nombre)}</a></li>`;
    }
    let categoria = "";
    if (publicacion.categoria) {
        const enlaceCategoria = `#/explorar?categoria=${encodeURIComponent(publicacion.categoria.slug)}`;
        migas += `<li><a href="${enlaceCategoria}">${escaparHTML(publicacion.categoria.nombre)}</a></li>`;
        categoria = `<a class="articulo__categoria" href="${enlaceCategoria}">${escaparHTML(publicacion.categoria.nombre)}</a>`;
    }

    let fecha = "";
    if (publicacion.fechaPublicacion) {
        fecha = `<time datetime="${escaparHTML(publicacion.fechaPublicacion)}">${formatearFecha(publicacion.fechaPublicacion)}</time> · `;
    }

    let portada = "";
    const urlPortada = urlSegura(publicacion.portada);
    if (urlPortada) {
        portada = `<img src="${urlPortada}" alt="Portada de «${escaparHTML(publicacion.titulo)}»" onerror="this.remove()">`;
    }

    let etiquetas = "";
    if (publicacion.etiquetas.length > 0) {
        let lista = "";
        for (const etiqueta of publicacion.etiquetas) {
            lista += `<li>${tagHTML(`#${etiqueta}`, `#/explorar?etiqueta=${encodeURIComponent(etiqueta)}`)}</li>`;
        }
        etiquetas = `<ul class="articulo__etiquetas" aria-label="Etiquetas">${lista}</ul>`;
    }

    articuloContenido.innerHTML = `
        <article class="articulo">
            <nav class="migas d-none d-md-block" aria-label="Estás en"><ol>${migas}</ol></nav>
            ${categoria}
            <h1 class="articulo__titulo">${escaparHTML(publicacion.titulo)}</h1>
            <div class="articulo__autor">
                <a href="${enlaceAutor}" tabindex="-1" aria-hidden="true">${avatarHTML(autor, "md")}</a>
                <div class="articulo__autor-datos">
                    <a class="articulo__autor-nombre" href="${enlaceAutor}">${escaparHTML(autor.nombre)}</a>
                    <span class="articulo__meta">${fecha}${minutosDeLectura(publicacion.contenido)} min<span class="d-none d-md-inline"> de lectura</span></span>
                </div>
            </div>
            <div class="articulo__portada">${portada}</div>
            <div class="articulo__contenido" id="articuloTexto"></div>
            ${etiquetas}
        </article>`;

    //contenido SIEMPRE como texto: cada línea en blanco separa un párrafo
    const zonaTexto = document.getElementById("articuloTexto");
    const parrafos = String(publicacion.contenido || "").split(/\r?\n\s*\r?\n/);
    for (const parrafo of parrafos) {
        const texto = parrafo.trim();
        if (texto !== "") {
            const elemento = document.createElement("p");
            elemento.textContent = texto;   // ← nunca innerHTML
            zonaTexto.append(elemento);
        }
    }

    document.title = `${publicacion.titulo} · ${NOMBRE_SITIO}`;
}

// ================== «ME GUSTA» ==================

async function cargarReacciones() {
    articuloReacciones.hidden = false;
    reaccionesZona.innerHTML = `<button type="button" class="boton boton--secundario reacciones__boton" disabled aria-busy="true"><i class="bi bi-heart" aria-hidden="true"></i> Me gusta</button>`;
    try {
        const respuesta = await obtenerReaccionesBackend(articuloActual.id);
        reaccionesActuales = respuesta.data;
        pintarReacciones(false);
    } catch (error) {
        reaccionesZona.innerHTML = `
            <span class="reacciones__error">No se pudieron cargar los «me gusta».</span>
            <button type="button" class="boton boton--fantasma" onclick="cargarReacciones()">Reintentar</button>`;
    }
}

function pintarReacciones(ocupado) {
    const total = reaccionesActuales.totalMeGusta;
    const meGusta = reaccionesActuales.meGusta;

    let clase = "boton--secundario";
    let icono = "bi-heart";
    let personas = `${total} personas`;
    if (total === 1) {
        personas = "1 persona";
    }
    let etiqueta = `Me gusta. ${personas}`;
    if (meGusta) {
        clase = "boton--primario";
        icono = "bi-heart-fill";
        etiqueta += ", contándote a ti";
    }
    let deshabilitado = "";
    if (ocupado) {
        deshabilitado = `disabled aria-busy="true"`;
    }

    reaccionesZona.innerHTML = `
        <button type="button" id="botonMeGusta" class="boton ${clase} reacciones__boton" aria-pressed="${meGusta}"
                aria-label="${etiqueta}" ${deshabilitado} onclick="darMeGusta()">
            <i class="bi ${icono}" aria-hidden="true"></i> Me gusta · ${total}
        </button>`;
}

// sin sesión → al login (y regresa aquí); con sesión → alterna (RN-13) y repinta con lo que dice el servidor
async function darMeGusta() {
    if (!haySesion()) {
        location.hash = direccionLoginConVolver();
        return;
    }
    pintarReacciones(true);
    try {
        const respuesta = await alternarMeGustaBackend(articuloActual.id);
        reaccionesActuales = respuesta.data;
        pintarReacciones(false);
        document.getElementById("botonMeGusta").focus();
    } catch (error) {
        pintarReacciones(false);
        if (error.status === 401) {
            avisarSesionTerminadaEnArticulo();
        } else {
            mostrarError("No se pudo registrar tu «me gusta»", error);
        }
    }
}

// la sesión venció en una sección pública: no se cambia de pantalla, solo se avisa y se repinta
function avisarSesionTerminadaEnArticulo() {
    pintarCajaComentario();
    cargarComentarios();
    mostrarMensaje("Tu sesión terminó", "Inicia sesión de nuevo para comentar o dar «me gusta».", "info");
}

// ================== COMENTARIOS ==================

function iniciarComentarios() {
    articuloComentarios.hidden = false;
    pintarCajaComentario();
    cargarComentarios();
}

// formulario (con sesión) o invitación a iniciar sesión (RN-14)
function pintarCajaComentario() {
    if (!haySesion()) {
        comentariosCaja.classList.add("comentarios__caja--invitacion");
        comentariosCaja.innerHTML = `
            <p class="comentarios__invitacion">Inicia sesión para comentar</p>
            <a class="boton boton--primario" href="${escaparHTML(direccionLoginConVolver())}">Iniciar sesión</a>`;
        return;
    }

    comentariosCaja.classList.remove("comentarios__caja--invitacion");
    comentariosCaja.innerHTML = `
        <form class="comentarios__formulario" id="formComentario" onsubmit="publicarComentario(event)" novalidate>
            <div class="campo">
                <label class="campo__etiqueta" for="comentario-texto">Escribe un comentario</label>
                <textarea class="campo__control comentarios__texto" id="comentario-texto" rows="3"
                          maxlength="${MAX_CARACTERES_COMENTARIO}" placeholder="Comparte tu opinión…"
                          aria-describedby="comentarioAyuda comentarioContador comentario-texto-error"
                          oninput="contarCaracteresComentario()"></textarea>
                <div class="comentarios__pie-campo">
                    <p class="campo__ayuda" id="comentarioAyuda">Sé respetuoso. Máximo ${MAX_CARACTERES_COMENTARIO} caracteres.</p>
                    <p class="comentarios__contador" id="comentarioContador">0 / ${MAX_CARACTERES_COMENTARIO}</p>
                </div>
                <p class="campo__error" id="comentario-texto-error"></p>
            </div>
            <div class="comentarios__acciones">
                <button type="submit" class="boton boton--primario" id="comentarioBoton">Publicar comentario</button>
            </div>
        </form>`;
}

function contarCaracteresComentario() {
    const largo = document.getElementById("comentario-texto").value.length;
    const contador = document.getElementById("comentarioContador");
    contador.textContent = `${largo} / ${MAX_CARACTERES_COMENTARIO}`;
    contador.classList.toggle("comentarios__contador--limite", largo >= MAX_CARACTERES_COMENTARIO);
}

async function publicarComentario(evento) {
    evento.preventDefault();
    const formulario = document.getElementById("formComentario");
    const campo = document.getElementById("comentario-texto");
    const boton = document.getElementById("comentarioBoton");
    limpiarErroresDeCampos(formulario);

    const texto = campo.value.trim();
    if (texto === "") {
        mostrarErroresDeCampos("comentario", { texto: "El comentario no puede estar vacío" });
        campo.focus();
        return;
    }

    //deshabilitar mientras se envía
    campo.disabled = true;
    boton.disabled = true;
    boton.textContent = "Publicando…";
    try {
        await crearComentarioBackend(articuloActual.id, texto);
        campo.value = "";
        contarCaracteresComentario();
        mostrarMensaje("Comentario publicado", "Tu comentario ya es visible para los lectores.", "exito");
        cargarComentarios();   // aparece arriba (el más reciente primero)
    } catch (error) {
        if (error.status === 400 && error.campos) {
            mostrarErroresDeCampos("comentario", error.campos);
        } else if (error.status === 401) {
            avisarSesionTerminadaEnArticulo();
            return;
        } else {
            mostrarError("No se pudo publicar el comentario", error);
        }
    }
    campo.disabled = false;
    boton.disabled = false;
    boton.textContent = "Publicar comentario";
}

// página 1 al cargar; «Ver más comentarios» agrega las siguientes
async function cargarComentarios() {
    comentariosLista.innerHTML = estadoCargando("Cargando comentarios…");
    comentariosMas.innerHTML = "";
    try {
        const respuesta = await obtenerComentariosBackend(articuloActual.id, { pagina: 1, limite: LIMITE_COMENTARIOS });
        comentariosPaginaCargada = 1;
        comentariosTotalPaginas = respuesta.paginacion.totalPaginas;
        comentariosTitulo.textContent = `Comentarios (${respuesta.paginacion.total})`;

        if (respuesta.data.length === 0) {
            comentariosLista.innerHTML = estadoVacio("Sé el primero en comentar");
            return;
        }

        let html = "";
        for (const comentario of respuesta.data) {
            html += htmlComentario(comentario);
        }
        comentariosLista.innerHTML = `<ul class="comentarios__lista" id="listaDeComentarios">${html}</ul>`;
        pintarVerMasComentarios();
    } catch (error) {
        comentariosTitulo.textContent = "Comentarios";
        comentariosLista.innerHTML = estadoError(error.message, "cargarComentarios()");
    }
}

async function verMasComentarios() {
    const boton = document.getElementById("botonVerMasComentarios");
    boton.disabled = true;
    boton.textContent = "Cargando…";
    try {
        const respuesta = await obtenerComentariosBackend(articuloActual.id, { pagina: comentariosPaginaCargada + 1, limite: LIMITE_COMENTARIOS });
        comentariosPaginaCargada++;
        comentariosTotalPaginas = respuesta.paginacion.totalPaginas;
        comentariosTitulo.textContent = `Comentarios (${respuesta.paginacion.total})`;

        let html = "";
        for (const comentario of respuesta.data) {
            //si alguien comentó mientras tanto, la página corre: no repetir los que ya están
            if (!document.querySelector(`[data-comentario-id="${comentario.id}"]`)) {
                html += htmlComentario(comentario);
            }
        }
        document.getElementById("listaDeComentarios").insertAdjacentHTML("beforeend", html);
        pintarVerMasComentarios();
    } catch (error) {
        mostrarError("No se pudieron cargar más comentarios", error);
        boton.disabled = false;
        boton.textContent = "Ver más comentarios";
    }
}

function pintarVerMasComentarios() {
    if (comentariosPaginaCargada < comentariosTotalPaginas) {
        comentariosMas.innerHTML = `<button type="button" class="boton boton--secundario" id="botonVerMasComentarios" onclick="verMasComentarios()">Ver más comentarios</button>`;
    } else {
        comentariosMas.innerHTML = "";
    }
}

// un comentario: TODO lo que escribió el usuario pasa por escaparHTML; quien lo escribió ve «Eliminar» (RN-15)
function htmlComentario(comentario) {
    let autor = {};
    if (comentario.autor) {
        autor = comentario.autor;
    }
    const usuario = obtenerUsuario();
    const enlaceAutor = `#/autor/${encodeURIComponent(autor.username || "")}`;

    let fecha = "";
    if (comentario.creadoEn) {
        fecha = `<time class="comentario__fecha" datetime="${escaparHTML(comentario.creadoEn)}" title="${formatearFecha(comentario.creadoEn)}">${fechaRelativa(comentario.creadoEn)}</time>`;
    }

    let acciones = "";
    if (usuario && autor.username && usuario.username === autor.username) {
        acciones = `
            <div class="comentario__acciones">
                <button type="button" class="comentario__eliminar" onclick="pedirEliminarComentario('${escaparHTML(comentario.id)}')">Eliminar</button>
            </div>`;
    }

    return `
        <li class="comentario" data-comentario-id="${escaparHTML(comentario.id)}">
            <a href="${enlaceAutor}" tabindex="-1" aria-hidden="true">${avatarHTML(autor, "md")}</a>
            <div class="comentario__cuerpo">
                <div class="comentario__cabecera">
                    <a class="comentario__nombre" href="${enlaceAutor}">${escaparHTML(autor.nombre || "Usuario")}</a>
                    ${fecha}
                </div>
                <p class="comentario__texto">${escaparHTML(comentario.texto)}</p>
                ${acciones}
            </div>
        </li>`;
}

// M8: confirmación con el modal (nada de confirm())
function pedirEliminarComentario(id) {
    confirmarAccion("¿Eliminar este comentario? No se puede deshacer.", function () {
        eliminarMiComentario(id);
    }, "Eliminar", true);
}

async function eliminarMiComentario(id) {
    try {
        await eliminarComentarioBackend(id);
        mostrarMensaje("Comentario eliminado", "Tu comentario ya no aparece en el artículo.", "exito");
        cargarComentarios();
    } catch (error) {
        //ya no existía: solo se actualiza la lista
        if (error.status === 404) {
            cargarComentarios();
        } else if (error.status === 401) {
            avisarSesionTerminadaEnArticulo();
        } else {
            mostrarError("No se pudo eliminar el comentario", error);
        }
    }
}

// '2026-11-12T22:30:00Z' → 'ahora', 'hace 5 min', 'hace 2 h', 'ayer', 'hace 3 días' o '12 nov 2026'
function fechaRelativa(fechaISO) {
    const fecha = new Date(fechaISO);
    if (isNaN(fecha.getTime())) {
        return "";
    }
    const minutos = Math.floor((Date.now() - fecha.getTime()) / 60000);
    if (minutos < 1) {
        return "ahora";
    }
    if (minutos < 60) {
        return `hace ${minutos} min`;
    }
    const horas = Math.floor(minutos / 60);
    if (horas < 24) {
        return `hace ${horas} h`;
    }
    const dias = Math.floor(horas / 24);
    if (dias === 1) {
        return "ayer";
    }
    if (dias < 7) {
        return `hace ${dias} días`;
    }
    return formatearFecha(fechaISO);
}

// ================== «MÁS DE <BLOG>» ==================

// hasta 3 publicaciones del mismo blog, sin repetir la actual; si falla o no hay, la sección no se muestra
async function cargarMasDelBlog() {
    const blog = articuloActual.blog;
    if (!blog) {
        return;
    }
    try {
        const respuesta = await obtenerPublicacionesBackend({ blog: blog.slug, limite: CUANTAS_MAS_DEL_BLOG + 1 });
        let tarjetas = "";
        let cuantas = 0;
        for (const publicacion of respuesta.data) {
            if (publicacion.slug !== articuloActual.slug && cuantas < CUANTAS_MAS_DEL_BLOG) {
                tarjetas += `<div class="col-12 col-md-6 col-lg-4">${tarjetaPublicacion(publicacion)}</div>`;
                cuantas++;
            }
        }
        if (cuantas === 0) {
            return;
        }
        articuloMasDelBlog.innerHTML = `
            <div class="contenedor">
                <h2 class="mas-del-blog__titulo" id="masDelBlogTitulo">
                    Más de <a href="#/blog/${encodeURIComponent(blog.slug)}">${escaparHTML(blog.nombre)}</a>
                </h2>
                <div class="row g-4">${tarjetas}</div>
            </div>`;
        articuloMasDelBlog.hidden = false;
    } catch (error) {
        //silencioso a propósito: sin esta sección el artículo se sigue leyendo bien
    }
}
