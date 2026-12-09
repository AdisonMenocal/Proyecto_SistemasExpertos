/*
 * Integrante: I1 · Otoniel Francisco Calero Osejo
 *
 * Utilidades de texto y fechas: escapar HTML (XSS), URL seguras, fechas,
 * quitar tildes, iniciales, minutos de lectura y parámetros de consulta.
 */

function escaparHTML(texto) {
    if (texto === undefined || texto === null) {
        return "";
    }
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function urlSegura(url) {
    if (url === undefined || url === null) {
        return "";
    }
    const texto = String(url).trim();
    if (/^https?:\/\//i.test(texto)) {
        return escaparHTML(texto);
    }
    return "";
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function formatearFecha(fechaISO) {
    if (!fechaISO) {
        return "";
    }
    const fecha = new Date(fechaISO);
    if (isNaN(fecha.getTime())) {
        return "";
    }
    return `${fecha.getDate()} ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

function quitarTildes(texto) {
    if (texto === undefined || texto === null) {
        return "";
    }
    return String(texto).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function obtenerIniciales(nombre) {
    const partes = String(nombre || "").trim().split(/\s+/);
    if (partes[0] === "") {
        return "?";
    }
    let iniciales = partes[0][0];
    if (partes.length > 1) {
        iniciales += partes[partes.length - 1][0];
    }
    return iniciales.toUpperCase();
}

function minutosDeLectura(contenido) {
    const texto = String(contenido || "").trim();
    if (texto === "") {
        return 1;
    }
    const palabras = texto.split(/\s+/).length;
    return Math.max(1, Math.round(palabras / 200));
}

function armarConsulta(filtros) {
    let consulta = "";
    if (!filtros) {
        return consulta;
    }
    for (const clave of Object.keys(filtros)) {
        const valor = filtros[clave];
        if (valor === undefined || valor === null || valor === "") {
            continue;
        }
        if (consulta === "") {
            consulta += "?";
        } else {
            consulta += "&";
        }
        consulta += `${encodeURIComponent(clave)}=${encodeURIComponent(valor)}`;
    }
    return consulta;
}

function leerParametro(nombre) {
    const ruta = leerRuta();
    if (ruta.parametros[nombre] === undefined) {
        return "";
    }
    return ruta.parametros[nombre];
}
