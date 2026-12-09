// Navegación de la página única (M11): direcciones con # (§4.3), secciones, protección y navbar

const navbarSitio = document.getElementById("navbarSitio");
const footerSitio = document.getElementById("footerSitio");
const menuPrincipal = document.getElementById("menuPrincipal");
const navbarVisitante = document.getElementById("navbarVisitante");
const navbarSesion = document.getElementById("navbarSesion");
const navbarAdmin = document.getElementById("navbarAdmin");
const navbarDashboard = document.getElementById("navbarDashboard");
const navbarPerfil = document.getElementById("navbarPerfil");
const buscadorNavbar = document.getElementById("buscadorNavbar");
const menuPanelAdmin = document.getElementById("menuPanelAdmin");

// evita avisar dos veces si varias peticiones responden 401 a la vez
let avisoSesionVencidaMostrado = false;

// sección mostrada (sección + subsección + argumento): si solo cambian los filtros, no se sube al inicio
let pantallaActual = "";
let pantallaAnterior = "";

// subsecciones del panel del autor: #/panel/<parte>
const SUBSECCIONES_PANEL = {
    "": { id: "panel-dashboard", titulo: "Resumen", cargar: "cargarPanelDashboard" },
    "publicaciones": { id: "panel-publicaciones", titulo: "Mis publicaciones", cargar: "cargarPanelPublicaciones" },
    "editor": { id: "panel-editor", titulo: "Editor", cargar: "cargarPanelEditor" },
    "comentarios": { id: "panel-comentarios", titulo: "Comentarios", cargar: "cargarPanelComentarios" },
    "mi-blog": { id: "panel-mi-blog", titulo: "Mi blog", cargar: "cargarPanelMiBlog" },
    "perfil": { id: "panel-perfil", titulo: "Perfil", cargar: "cargarPanelPerfil" }
};

// subsecciones de la administración: #/admin/<parte>
const SUBSECCIONES_ADMIN = {
    "": { id: "admin-resumen", titulo: "Administración", cargar: "cargarAdminResumen" },
    "usuarios": { id: "admin-usuarios", titulo: "Usuarios · Administración", cargar: "cargarAdminUsuarios" },
    "blogs": { id: "admin-blogs", titulo: "Blogs · Administración", cargar: "cargarAdminBlogs" },
    "categorias": { id: "admin-categorias", titulo: "Categorías · Administración", cargar: "cargarAdminCategorias" },
    "publicaciones": { id: "admin-publicaciones", titulo: "Publicaciones · Administración", cargar: "cargarAdminPublicaciones" },
    "comentarios": { id: "admin-comentarios", titulo: "Comentarios · Administración", cargar: "cargarAdminComentarios" }
};

function decodificar(texto) {
    try {
        return decodeURIComponent(texto.replace(/\+/g, " "));
    } catch (error) {
        return texto;
    }
}

// "#/articulo/mi-slug?x=1" → { partes: ['articulo', 'mi-slug'], parametros: { x: '1' } }
function leerRuta() {
    let camino = location.hash.slice(1);
    let consulta = "";
    const posicion = camino.indexOf("?");
    if (posicion >= 0) {
        consulta = camino.slice(posicion + 1);
        camino = camino.slice(0, posicion);
    }

    const partes = [];
    for (const parte of camino.split("/")) {
        if (parte !== "") {
            partes.push(decodificar(parte));
        }
    }

    const parametros = {};
    for (const par of consulta.split("&")) {
        if (par === "") {
            continue;
        }
        const igual = par.indexOf("=");
        if (igual >= 0) {
            parametros[decodificar(par.slice(0, igual))] = decodificar(par.slice(igual + 1));
        } else {
            parametros[decodificar(par)] = "";
        }
    }

    return { partes: partes, parametros: parametros };
}

// qué sección corresponde a las partes de la dirección
// acceso: 'publico' | 'invitado' (solo sin sesión) | 'sesion' | 'admin'
function resolverRuta(partes) {
    const destino = { seccion: "seccion-no-encontrado", subseccion: null, titulo: "No encontrado", acceso: "publico", cargar: null, argumento: null };
    const primera = partes[0];

    if (partes.length === 0) {
        destino.seccion = "seccion-inicio";
        destino.titulo = "Inicio";
        destino.cargar = "cargarInicio";
        return destino;
    }
    if (primera === "explorar" && partes.length === 1) {
        destino.seccion = "seccion-explorar";
        destino.titulo = "Explorar";
        destino.cargar = "cargarExplorar";
        return destino;
    }
    if (primera === "articulo" && partes.length === 2) {
        destino.seccion = "seccion-articulo";
        destino.titulo = "Artículo";
        destino.cargar = "cargarArticulo";
        destino.argumento = partes[1];
        return destino;
    }
    if (primera === "blog" && partes.length === 2) {
        destino.seccion = "seccion-blog";
        destino.titulo = "Blog";
        destino.cargar = "cargarBlog";
        destino.argumento = partes[1];
        return destino;
    }
    if (primera === "autor" && partes.length === 2) {
        destino.seccion = "seccion-autor";
        destino.titulo = "Autor";
        destino.cargar = "cargarAutor";
        destino.argumento = partes[1];
        return destino;
    }
    if (primera === "login" && partes.length === 1) {
        destino.seccion = "seccion-login";
        destino.titulo = "Iniciar sesión";
        destino.acceso = "invitado";
        destino.cargar = "cargarLogin";
        return destino;
    }
    if (primera === "registro" && partes.length === 1) {
        destino.seccion = "seccion-registro";
        destino.titulo = "Crear cuenta";
        destino.acceso = "invitado";
        destino.cargar = "cargarRegistro";
        return destino;
    }

    //panel: #/panel, #/panel/<parte>, y #/panel/editor/<id>
    if (primera === "panel") {
        let parte = "";
        if (partes.length > 1) {
            parte = partes[1];
        }
        const sub = SUBSECCIONES_PANEL[parte];
        const largoValido = partes.length <= 2 || (parte === "editor" && partes.length === 3);
        if (sub && largoValido) {
            destino.seccion = "seccion-panel";
            destino.subseccion = sub.id;
            destino.titulo = sub.titulo;
            destino.acceso = "sesion";
            destino.cargar = sub.cargar;
            if (partes.length === 3) {
                destino.argumento = partes[2];   // id de la publicación que se edita
            }
        }
        return destino;
    }

    //administración: #/admin, #/admin/<parte>
    if (primera === "admin") {
        let parte = "";
        if (partes.length > 1) {
            parte = partes[1];
        }
        const sub = SUBSECCIONES_ADMIN[parte];
        if (sub && partes.length <= 2) {
            destino.seccion = "seccion-admin";
            destino.subseccion = sub.id;
            destino.titulo = sub.titulo;
            destino.acceso = "admin";
            destino.cargar = sub.cargar;
        }
        return destino;
    }

    return destino;
}

// redirección del código: replace (no deja la pantalla anterior en el historial)
// si ya estamos en esa dirección, igual se vuelve a pintar
function irA(direccion) {
    if (location.hash === direccion) {
        navegar();
    } else {
        location.replace(direccion);
    }
}

function mostrarSeccion(idSeccion) {
    const secciones = document.querySelectorAll(".seccion");
    for (const seccion of secciones) {
        seccion.classList.add("d-none");
    }
    document.getElementById(idSeccion).classList.remove("d-none");
}

function mostrarSubseccion(idSeccion, idSubseccion) {
    const subsecciones = document.getElementById(idSeccion).querySelectorAll(".subseccion");
    for (const subseccion of subsecciones) {
        subseccion.classList.add("d-none");
    }
    document.getElementById(idSubseccion).classList.remove("d-none");
}

// marca el enlace activo del navbar o del menú lateral (data-subseccion / data-seccion)
function marcarEnlacesActivos(idSeccion, idSubseccion) {
    const enlaces = document.querySelectorAll("[data-seccion], [data-subseccion]");
    for (const enlace of enlaces) {
        const activo = enlace.dataset.seccion === idSeccion || (idSubseccion && enlace.dataset.subseccion === idSubseccion);
        if (activo) {
            enlace.classList.add("activo");
            enlace.setAttribute("aria-current", "page");
        } else {
            enlace.classList.remove("activo");
            enlace.removeAttribute("aria-current");
        }
    }
}

// en celular, el menú del navbar y los menús laterales se cierran al navegar
function cerrarMenusMoviles() {
    const menu = bootstrap.Collapse.getInstance(menuPrincipal);
    if (menu) {
        menu.hide();
    }
    const laterales = document.querySelectorAll(".menu-lateral.abierto");
    for (const lateral of laterales) {
        lateral.classList.remove("abierto");
        lateral.querySelector(".menu-lateral__alternar").setAttribute("aria-expanded", "false");
    }
}

// se llama en cada cambio de dirección (hashchange) y al arrancar
function navegar() {
    const ruta = leerRuta();
    const destino = resolverRuta(ruta.partes);

    //login y registro: con sesión no tienen sentido → al panel
    if (destino.acceso === "invitado" && haySesion()) {
        location.replace("#/panel");
        return;
    }
    //secciones privadas sin sesión → login (la sección nunca se muestra)
    if ((destino.acceso === "sesion" || destino.acceso === "admin") && !haySesion()) {
        location.replace("#/login");
        return;
    }
    //administración sin rol admin → a su panel
    if (destino.acceso === "admin" && !esAdmin()) {
        location.replace("#/panel");
        mostrarMensaje("Sin permiso", "Solo un administrador puede entrar a la administración.", "error");
        return;
    }

    mostrarSeccion(destino.seccion);
    if (destino.subseccion) {
        mostrarSubseccion(destino.seccion, destino.subseccion);
    }

    //pantalla nueva → arriba; mismos filtros cambiados (buscar, página…) → se queda donde está
    const pantalla = `${destino.seccion}|${destino.subseccion}|${destino.argumento}`;
    if (pantalla !== pantallaActual) {
        window.scrollTo(0, 0);
    }
    pantallaAnterior = pantallaActual;
    pantallaActual = pantalla;

    //el panel y la administración tienen su propio menú lateral, y login/registro su panel de marca:
    //sin navbar ni footer del sitio
    const pantallaCompleta = destino.seccion === "seccion-panel" || destino.seccion === "seccion-admin"
        || destino.seccion === "seccion-login" || destino.seccion === "seccion-registro";
    navbarSitio.classList.toggle("d-none", pantallaCompleta);
    footerSitio.classList.toggle("d-none", pantallaCompleta);

    document.title = `${destino.titulo} · ${NOMBRE_SITIO}`;
    marcarEnlacesActivos(destino.seccion, destino.subseccion);
    cerrarMenusMoviles();

    //cada sección carga lo suyo (las funciones viven en js/secciones/*.js)
    if (destino.cargar && typeof window[destino.cargar] === "function") {
        window[destino.cargar](destino.argumento, ruta.parametros);
    }
}

// true si la dirección cambió solo en sus filtros (?buscar=, ?pagina=…) sin salir de la pantalla
// las secciones lo usan para no volver a pedir lo que ya está pintado (cabecera del blog, categorías…)
function soloCambiaronLosFiltros() {
    return pantallaAnterior === pantallaActual;
}

// navbar según la sesión: visitante · sesión · admin (el admin ve «Administración» en vez de «Dashboard»)
function pintarNavbar() {
    const usuario = obtenerUsuario();
    const conSesion = usuario !== null && haySesion();
    let admin = false;
    if (conSesion && usuario.rol === "admin") {
        admin = true;
    }

    navbarVisitante.hidden = conSesion;
    navbarSesion.hidden = !conSesion;
    navbarAdmin.hidden = !admin;
    navbarDashboard.hidden = admin;
    menuPanelAdmin.hidden = !admin;

    //M10: la foto siempre es la del usuario guardado (se refresca al editar el perfil y al arrancar)
    if (conSesion) {
        navbarPerfil.href = `#/autor/${encodeURIComponent(usuario.username)}`;
        navbarPerfil.title = usuario.nombre;
        navbarPerfil.innerHTML = avatarHTML(usuario, "md");
    } else {
        navbarPerfil.removeAttribute("title");
        navbarPerfil.innerHTML = "";
    }
}

// buscador del navbar (M3: busca por título o por autor) → Explorar
function buscarDesdeNavbar(evento) {
    evento.preventDefault();
    const texto = buscadorNavbar.value.trim();
    location.hash = `#/explorar${armarConsulta({ buscar: texto })}`;
}

// botón «Salir» del navbar y «Cerrar sesión» de los menús laterales (con confirmación, M8)
function cerrarSesionUsuario() {
    confirmarAccion("¿Quieres cerrar sesión?", function () {
        cerrarSesion();
        pintarNavbar();
        irA("#/");
    }, "Cerrar sesión");
}

// el backend respondió 401 con un token guardado: la sesión venció o la cuenta se desactivó
function sesionVencida() {
    cerrarSesion();
    pintarNavbar();

    const destino = resolverRuta(leerRuta().partes);
    if (destino.acceso === "sesion" || destino.acceso === "admin") {
        location.replace("#/login");
        if (!avisoSesionVencidaMostrado) {
            avisoSesionVencidaMostrado = true;
            mostrarMensaje("Tu sesión terminó", "Vuelve a iniciar sesión para continuar.", "info");
        }
    }
}

// al iniciar sesión de nuevo se puede volver a avisar
function reiniciarAvisoDeSesion() {
    avisoSesionVencidaMostrado = false;
}

// botón «Menú» de los menús laterales en celular
function alternarMenuLateral(idMenu) {
    const menu = document.getElementById(idMenu);
    const abierto = menu.classList.toggle("abierto");
    menu.querySelector(".menu-lateral__alternar").setAttribute("aria-expanded", String(abierto));
}

// enlace «Saltar al contenido» (accesibilidad): no cambia la dirección, solo mueve el foco
function saltarAlContenido(evento) {
    evento.preventDefault();
    document.getElementById("contenido").focus();
}
