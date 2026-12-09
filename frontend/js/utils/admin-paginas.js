export function guardarPaginacion(estado, modulo, paginacion) {
    estado.paginas[modulo] = paginacion.pagina ?? 1;
    estado.totalPaginas[modulo] = paginacion.totalPaginas ?? 0;
}

export function actualizarInformacionPaginacion(
    elemento,
    paginacion,
    nombre
) {
    if (!elemento) return;

    const total = paginacion.total ?? 0;
    const pagina = paginacion.pagina ?? 1;
    const limite = paginacion.limite ?? 20;

    const desde = total === 0 ? 0 : (pagina - 1) * limite + 1;
    const hasta = Math.min(pagina * limite, total);

    elemento.textContent =
        `Mostrando ${desde}–${hasta} de ${total} ${nombre}`;
}

export function renderizarPaginacion(
    contenedor,
    paginaActual,
    totalPaginas,
    cargarPagina
) {
    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (totalPaginas <= 1) return;

    function agregarBoton(texto, pagina, deshabilitado = false, activo = false) {
        const li = document.createElement("li");

        li.className = `page-item ${deshabilitado ? "disabled" : ""} ${
            activo ? "active" : ""
        }`;

        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "page-link";
        boton.textContent = texto;
        boton.disabled = deshabilitado;

        boton.addEventListener("click", () => cargarPagina(pagina));

        li.appendChild(boton);
        contenedor.appendChild(li);
    }

    agregarBoton("Anterior", paginaActual - 1, paginaActual <= 1);

    for (let pagina = 1; pagina <= totalPaginas; pagina++) {
        agregarBoton(
            String(pagina),
            pagina,
            false,
            pagina === paginaActual
        );
    }

    agregarBoton(
        "Siguiente",
        paginaActual + 1,
        paginaActual >= totalPaginas
    );
}