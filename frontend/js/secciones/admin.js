// Comunes de la administración (I2) · M12: filtros que viven en la dirección (#/admin/<pestaña>?filtro=…&pagina=)
// cada control de filtro tiene id "<prefijo>-<campo>", p. ej. adminUsuarios-buscar

const ADMIN_ESPERA_AL_ESCRIBIR = 400;   // ms
let adminTemporizador = null;

// lee de la dirección los filtros de una pestaña (texto limpio) y la página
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

// pone en los controles lo que dice la dirección (menos el que se está escribiendo)
function llenarFiltrosAdmin(prefijo, campos, filtros) {
    for (const campo of campos) {
        const control = document.getElementById(`${prefijo}-${campo}`);
        if (document.activeElement !== control) {
            control.value = filtros[campo];
        }
    }
}

// lee los controles de una pestaña
function leerControlesAdmin(prefijo, campos) {
    const filtros = {};
    for (const campo of campos) {
        filtros[campo] = document.getElementById(`${prefijo}-${campo}`).value.trim();
    }
    return filtros;
}

// «#/admin/usuarios» + ?filtros (la página 1 no se escribe)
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

// al cambiar un filtro se vuelve a la página 1 (la dirección nueva dispara navegar())
function aplicarFiltrosAdmin(ruta, prefijo, campos) {
    clearTimeout(adminTemporizador);
    const filtros = leerControlesAdmin(prefijo, campos);
    filtros.pagina = 1;
    location.hash = direccionAdmin(ruta, filtros, campos);
}

// al escribir en un buscador: espera a que termines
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

// cambia solo la página, conservando los filtros
function irAPaginaAdmin(ruta, campos, pagina) {
    const filtros = leerFiltrosAdmin(leerRuta().parametros, campos);
    filtros.pagina = pagina;
    location.hash = direccionAdmin(ruta, filtros, campos);
}

// «Mostrando 21–40 de 57»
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

// una fila que ocupa toda la tabla (carga, vacío o error)
function filaCompleta(columnas, html) {
    return `<tr><td colspan="${columnas}">${html}</td></tr>`;
}

// vacío de una tabla con filtros: ofrece limpiarlos
function vacioConFiltros(columnas, ruta, conFiltros, mensaje) {
    let accion;
    if (conFiltros) {
        accion = { texto: "Limpiar filtros", enlace: ruta };
    }
    return filaCompleta(columnas, estadoVacio(mensaje, accion));
}
