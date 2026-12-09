/*
 * Integrante: I2 · Luis Ariel Gonzales Lizardo
 *
 * Comunes de la administración: filtros guardados en la dirección
 * (#/admin/<pestaña>?filtro=...&pagina=), paginación e insignias de estado.
 */

const ADMIN_ESPERA_AL_ESCRIBIR = 400;
let adminTemporizador = null;

function leerFiltrosAdmin(parametros, campos) {
    const filtros = {};
    for (const campo of campos) {
        filtros[campo] = "";
        if (parametros[campo]) {
            filtros[campo] = parametros[campo].trim();
        }
    }
    filtros.pagina = parseInt(parametros.pagina, 10);
    if (!filtros.pagina || filtros.pagina < 1) {
        filtros.pagina = 1;
    }
    return filtros;
}

function llenarFiltrosAdmin(prefijo, campos, filtros) {
    for (const campo of campos) {
        const control = document.getElementById(`${prefijo}-${campo}`);
        if (document.activeElement !== control) {
            control.value = filtros[campo];
        }
    }
}

function leerControlesAdmin(prefijo, campos) {
    const filtros = {};
    for (const campo of campos) {
        filtros[campo] = document.getElementById(`${prefijo}-${campo}`).value.trim();
    }
    return filtros;
}

function direccionAdmin(ruta, filtros, campos) {
    const consulta = {};
    for (const campo of campos) {
        consulta[campo] = filtros[campo];
    }
    if (filtros.pagina > 1) {
        consulta.pagina = filtros.pagina;
    }
    return `${ruta}${armarConsulta(consulta)}`;
}

function aplicarFiltrosAdmin(ruta, prefijo, campos) {
    clearTimeout(adminTemporizador);
    const filtros = leerControlesAdmin(prefijo, campos);
    filtros.pagina = 1;
    location.hash = direccionAdmin(ruta, filtros, campos);
}

function programarFiltrosAdmin(ruta, prefijo, campos) {
    clearTimeout(adminTemporizador);
    adminTemporizador = setTimeout(function () {
        aplicarFiltrosAdmin(ruta, prefijo, campos);
    }, ADMIN_ESPERA_AL_ESCRIBIR);
}

function hayFiltrosAdmin(filtros, campos) {
    for (const campo of campos) {
        if (filtros[campo]) {
            return true;
        }
    }
    return false;
}

function irAPaginaAdmin(ruta, campos, pagina) {
    const filtros = leerFiltrosAdmin(leerRuta().parametros, campos);
    filtros.pagina = pagina;
    location.hash = direccionAdmin(ruta, filtros, campos);
}

function textoPaginacionAdmin(paginacion, cantidad) {
    if (paginacion.total === 0) {
        return "";
    }
    const desde = (paginacion.pagina - 1) * paginacion.limite + 1;
    const hasta = desde + cantidad - 1;
    return `Mostrando ${desde}–${hasta} de ${paginacion.total}`;
}

function insigniaActivo(activo, textoActivo, textoInactivo) {
    if (activo) {
        return `<span class="insignia insignia--publicado">${textoActivo}</span>`;
    }
    return `<span class="insignia insignia--oculto">${textoInactivo}</span>`;
}

function filaCompleta(columnas, html) {
    return `<tr><td colspan="${columnas}">${html}</td></tr>`;
}

function vacioConFiltros(columnas, ruta, conFiltros, mensaje) {
    let accion;
    if (conFiltros) {
        accion = { texto: "Limpiar filtros", enlace: ruta };
    }
    return filaCompleta(columnas, estadoVacio(mensaje, accion));
}
