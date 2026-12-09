// Administración (I2) · Categorías · RN-12, RN-19 · #/admin/categorias?buscar=&activo=
// GET /admin/categories no tiene paginación ni filtros: se filtra en el navegador (texto sin tildes y activa/inactiva)

const adminCategoriasTabla = document.getElementById("adminCategoriasTabla");
const adminCategoriasInfo = document.getElementById("adminCategoriasInfo");
const modalCategoria = document.getElementById("modalCategoria");
const modalCategoriaTitulo = document.getElementById("modalCategoriaTitulo");
const formCategoria = document.getElementById("formCategoria");
const categoriaNombre = document.getElementById("categoria-nombre");
const categoriaDescripcion = document.getElementById("categoria-descripcion");
const categoriaBoton = document.getElementById("categoriaBoton");

const RUTA_ADMIN_CATEGORIAS = "#/admin/categorias";
const CAMPOS_ADMIN_CATEGORIAS = ["buscar", "activo"];

let adminCategorias = [];             // todas, como vienen del backend
let categoriaEnEdicion = null;        // null = nueva

async function cargarAdminCategorias(argumento, parametros) {
    const filtros = leerFiltrosAdmin(parametros, CAMPOS_ADMIN_CATEGORIAS);
    llenarFiltrosAdmin("adminCategorias", CAMPOS_ADMIN_CATEGORIAS, filtros);

    //si solo cambió un filtro, no se vuelve a pedir la lista
    if (soloCambiaronLosFiltros() && adminCategorias.length > 0) {
        pintarCategoriasAdmin(filtros);
        return;
    }

    adminCategoriasTabla.innerHTML = filaCompleta(5, estadoCargando("Cargando categorías…"));
    adminCategoriasInfo.textContent = "";
    try {
        const respuesta = await obtenerCategoriasAdminBackend();
        adminCategorias = respuesta.data;
        pintarCategoriasAdmin(filtros);
    } catch (error) {
        adminCategoriasTabla.innerHTML = filaCompleta(5, estadoError(error.message, "recargarCategoriasAdmin()"));
    }
}

function pintarCategoriasAdmin(filtros) {
    const buscado = quitarTildes(filtros.buscar);
    const visibles = [];
    for (const categoria of adminCategorias) {
        const coincideTexto = buscado === "" || quitarTildes(categoria.nombre).includes(buscado) || quitarTildes(categoria.descripcion).includes(buscado);
        const coincideEstado = filtros.activo === "" || String(categoria.activo) === filtros.activo;
        if (coincideTexto && coincideEstado) {
            visibles.push(categoria);
        }
    }

    if (adminCategorias.length === 0) {
        adminCategoriasTabla.innerHTML = filaCompleta(5, estadoVacio("Todavía no hay categorías. Crea la primera."));
        adminCategoriasInfo.textContent = "";
        return;
    }
    if (visibles.length === 0) {
        adminCategoriasTabla.innerHTML = vacioConFiltros(5, RUTA_ADMIN_CATEGORIAS, true, "Ninguna categoría coincide con los filtros.");
        adminCategoriasInfo.textContent = `0 de ${adminCategorias.length}`;
        return;
    }

    let filas = "";
    for (const categoria of visibles) {
        filas += filaCategoriaAdmin(categoria);
    }
    adminCategoriasTabla.innerHTML = filas;
    adminCategoriasInfo.textContent = `Mostrando ${visibles.length} de ${adminCategorias.length}`;
}

function filaCategoriaAdmin(categoria) {
    const id = escaparHTML(categoria.id);
    const nombre = escaparHTML(categoria.nombre);

    let botonEstado = `<button type="button" class="boton-icono boton-icono--peligro" title="Desactivar" aria-label="Desactivar ${nombre}" onclick="pedirDesactivarCategoria('${id}')"><i class="bi bi-slash-circle" aria-hidden="true"></i></button>`;
    if (!categoria.activo) {
        botonEstado = `<button type="button" class="boton-icono boton-icono--exito" title="Reactivar" aria-label="Reactivar ${nombre}" onclick="reactivarCategoria('${id}')"><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i></button>`;
    }

    let descripcion = `<span class="panel-tabla__secundario">Sin descripción</span>`;
    if (categoria.descripcion) {
        descripcion = escaparHTML(categoria.descripcion);
    }

    return `
        <tr>
            <td><span class="panel-tabla__titulo">${nombre}</span><br><span class="panel-tabla__secundario">${escaparHTML(categoria.slug)}</span></td>
            <td class="panel-tabla__texto">${descripcion}</td>
            <td>${categoria.totalPublicaciones}</td>
            <td>${insigniaActivo(categoria.activo, "Activa", "Inactiva")}</td>
            <td>
                <div class="panel-tabla__acciones">
                    <button type="button" class="boton-icono" title="Editar" aria-label="Editar ${nombre}" onclick="abrirModalCategoria('${id}')"><i class="bi bi-pencil" aria-hidden="true"></i></button>
                    ${botonEstado}
                </div>
            </td>
        </tr>`;
}

function aplicarFiltrosAdminCategorias() {
    aplicarFiltrosAdmin(RUTA_ADMIN_CATEGORIAS, "adminCategorias", CAMPOS_ADMIN_CATEGORIAS);
}

function programarFiltrosAdminCategorias() {
    programarFiltrosAdmin(RUTA_ADMIN_CATEGORIAS, "adminCategorias", CAMPOS_ADMIN_CATEGORIAS);
}

// vuelve a pedir la lista sin cambiar los filtros (después de crear, editar o desactivar)
async function recargarCategoriasAdmin() {
    adminCategorias = [];
    await cargarAdminCategorias(null, leerRuta().parametros);
}

// id vacío → nueva; si no, editar esa categoría
function abrirModalCategoria(id) {
    formCategoria.reset();
    limpiarErroresDeCampos(formCategoria);
    categoriaEnEdicion = null;
    modalCategoriaTitulo.textContent = "Nueva categoría";
    categoriaBoton.textContent = "Crear categoría";

    if (id) {
        for (const categoria of adminCategorias) {
            if (categoria.id === id) {
                categoriaEnEdicion = categoria;
            }
        }
        modalCategoriaTitulo.textContent = "Editar categoría";
        categoriaBoton.textContent = "Guardar cambios";
        categoriaNombre.value = categoriaEnEdicion.nombre;
        categoriaDescripcion.value = categoriaEnEdicion.descripcion;
    }
    bootstrap.Modal.getOrCreateInstance(modalCategoria).show();
}

modalCategoria.addEventListener("shown.bs.modal", function () {
    categoriaNombre.focus();
});

async function guardarCategoria(evento) {
    evento.preventDefault();
    limpiarErroresDeCampos(formCategoria);

    const datos = {
        nombre: categoriaNombre.value.trim(),
        descripcion: categoriaDescripcion.value.trim()
    };
    const campos = {};
    if (datos.nombre.length < 2 || datos.nombre.length > 40) {
        campos.nombre = "El nombre debe tener entre 2 y 40 caracteres";
    }
    if (datos.descripcion.length > 300) {
        campos.descripcion = "Máximo 300 caracteres";
    }
    if (Object.keys(campos).length > 0) {
        mostrarErroresDeCampos("categoria", campos);
        return;
    }

    categoriaBoton.disabled = true;
    try {
        let titulo = "Categoría creada";
        if (categoriaEnEdicion) {
            await editarCategoriaBackend(categoriaEnEdicion.id, datos);
            titulo = "Categoría actualizada";
        } else {
            await crearCategoriaBackend(datos);
        }
        bootstrap.Modal.getOrCreateInstance(modalCategoria).hide();
        //el mensaje sale cuando el modal de la categoría ya se cerró
        modalCategoria.addEventListener("hidden.bs.modal", function () {
            mostrarMensaje(titulo, `«${datos.nombre}» ya se puede usar en las publicaciones.`, "exito");
        }, { once: true });
        recargarCategoriasAdmin();
    } catch (error) {
        //409: el mensaje dice más que campos (p. ej. «…pero está desactivada. Puedes reactivarla»)
        //400 con campos: cada error bajo su caja · se quedan en el formulario
        if (error.status === 409) {
            mostrarErroresDeCampos("categoria", { nombre: error.message });
        } else if (error.campos) {
            mostrarErroresDeCampos("categoria", error.campos);
        } else {
            mostrarErroresDeCampos("categoria", { nombre: error.message });
        }
    }
    categoriaBoton.disabled = false;
}

// RN-19: desactivar no borra (los artículos que la usan la conservan)
function pedirDesactivarCategoria(id) {
    confirmarAccion("¿Desactivar esta categoría? Ya no se podrá elegir en nuevas publicaciones; las que la usan la conservan.", function () {
        desactivarCategoria(id);
    }, "Desactivar", true);
}

async function desactivarCategoria(id) {
    try {
        await desactivarCategoriaBackend(id);
        mostrarMensaje("Categoría desactivada", "Ya no aparece en el editor ni en los filtros del sitio.", "exito");
        recargarCategoriasAdmin();
    } catch (error) {
        mostrarError("No se pudo desactivar", error);
    }
}

async function reactivarCategoria(id) {
    try {
        await editarCategoriaBackend(id, { activo: true });
        mostrarMensaje("Categoría reactivada", "Ya se puede elegir otra vez.", "exito");
        recargarCategoriasAdmin();
    } catch (error) {
        mostrarError("No se pudo reactivar", error);
    }
}
