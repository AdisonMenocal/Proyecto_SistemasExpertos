// Utilidades de texto y fechas (sin dependencias)

// RNF del análisis (XSS): todo texto escrito por usuarios pasa por aquí antes de ir a innerHTML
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

// solo deja pasar URLs http:// o https:// (así nadie cuela un "javascript:..." como imagen)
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

// "2026-11-10T15:30:00.000Z" → "10 nov 2026"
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

// M2: "Programación" → "programacion" (para comparar sin tildes ni mayúsculas)
function quitarTildes(texto) {
    if (texto === undefined || texto === null) {
        return "";
    }
    return String(texto).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// "Ana López" → "AL"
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

// minutos de lectura a ≈200 palabras por minuto (CONTRATO.md §11, punto 7)
function minutosDeLectura(contenido) {
    const texto = String(contenido || "").trim();
    if (texto === "") {
        return 1;
    }
    const palabras = texto.split(/\s+/).length;
    return Math.max(1, Math.round(palabras / 200));
}

// arma "?clave=valor&..." con los valores que sí traen algo (sin URLSearchParams, como en clase)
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

// lee un parámetro de la dirección actual: "#/explorar?buscar=node" → leerParametro("buscar") = "node"
function leerParametro(nombre) {
    const ruta = leerRuta();
    if (ruta.parametros[nombre] === undefined) {
        return "";
    }
    return ruta.parametros[nombre];
}
