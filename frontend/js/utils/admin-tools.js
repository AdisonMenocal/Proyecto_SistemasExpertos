export function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => {
        const entidades = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entidades[caracter];
    });
}

export function formatearFecha(fecha) {
    if (!fecha) return "Sin fecha";

    const valor = new Date(fecha);

    if (Number.isNaN(valor.getTime())) {
        return "Sin fecha";
    }

    return valor.toLocaleDateString("es-HN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

export function obtenerLista(respuesta) {
    return Array.isArray(respuesta?.data) ? respuesta.data : [];
}

export function obtenerPaginacion(respuesta, limite = 20) {
    return respuesta?.paginacion ?? {
        pagina: 1,
        limite,
        total: 0,
        totalPaginas: 0
    };
}

export function mostrarCarga(tabla, columnas) {
    if (!tabla) return;

    tabla.innerHTML = `
        <tr>
            <td colspan="${columnas}" class="text-center py-4">
                Cargando información...
            </td>
        </tr>
    `;
}

export function mostrarVacio(tabla, columnas, mensaje) {
    if (!tabla) return;

    tabla.innerHTML = `
        <tr>
            <td colspan="${columnas}" class="text-center py-4 text-muted">
                ${escaparHTML(mensaje)}
            </td>
        </tr>
    `;
}

export function limpiarEstado(contenedor) {

    if (!contenedor) return;

    contenedor.textContent = "";
    contenedor.className = "mt-3";

}


export function mostrarMensaje(mensaje, tipo = "success") {

    const elemento = document.getElementById("admin-message");

    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.className = `alert alert-${tipo}`;

    elemento.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });

}