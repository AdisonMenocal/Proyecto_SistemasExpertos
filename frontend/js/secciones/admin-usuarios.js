// Administración (I2) · Usuarios · RF-17 · RN-16, RN-17 · #/admin/usuarios?buscar=&rol=&activo=&pagina=
// M12: buscar (nombre, username o correo, sin tildes), rol y activo

const adminUsuariosTabla = document.getElementById("adminUsuariosTabla");
const adminUsuariosInfo = document.getElementById("adminUsuariosInfo");
const adminUsuariosPaginacion = document.getElementById("adminUsuariosPaginacion");

const RUTA_ADMIN_USUARIOS = "#/admin/usuarios";
const CAMPOS_ADMIN_USUARIOS = ["buscar", "rol", "activo"];

async function cargarAdminUsuarios(argumento, parametros) {
    const filtros = leerFiltrosAdmin(parametros, CAMPOS_ADMIN_USUARIOS);
    llenarFiltrosAdmin("adminUsuarios", CAMPOS_ADMIN_USUARIOS, filtros);

    adminUsuariosTabla.innerHTML = filaCompleta(6, estadoCargando("Cargando usuarios…"));
    adminUsuariosInfo.textContent = "";
    adminUsuariosPaginacion.innerHTML = "";
    try {
        const respuesta = await obtenerUsuariosAdminBackend({
            buscar: filtros.buscar,
            rol: filtros.rol,
            activo: filtros.activo,
            pagina: filtros.pagina,
            limite: LIMITE_ADMIN
        });
        const paginacion = respuesta.paginacion;
        if (respuesta.data.length === 0 && paginacion.total > 0 && filtros.pagina > paginacion.totalPaginas) {
            filtros.pagina = paginacion.totalPaginas;
            location.replace(direccionAdmin(RUTA_ADMIN_USUARIOS, filtros, CAMPOS_ADMIN_USUARIOS));
            return;
        }
        if (respuesta.data.length === 0) {
            adminUsuariosTabla.innerHTML = vacioConFiltros(6, RUTA_ADMIN_USUARIOS, hayFiltrosAdmin(filtros, CAMPOS_ADMIN_USUARIOS), "No hay usuarios con esos filtros.");
            return;
        }

        let filas = "";
        for (const usuario of respuesta.data) {
            filas += filaUsuarioAdmin(usuario);
        }
        adminUsuariosTabla.innerHTML = filas;
        adminUsuariosInfo.textContent = textoPaginacionAdmin(paginacion, respuesta.data.length);
        pintarPaginacion(adminUsuariosPaginacion, paginacion, "irAPaginaAdminUsuarios");
    } catch (error) {
        adminUsuariosTabla.innerHTML = filaCompleta(6, estadoError(error.message, "navegar()"));
    }
}

function filaUsuarioAdmin(usuario) {
    const id = escaparHTML(usuario.id);
    const nombre = escaparHTML(usuario.nombre);
    const yo = obtenerUsuario();

    let rol = `<span class="insignia insignia--visible">Autor</span>`;
    if (usuario.rol === "admin") {
        rol = `<span class="insignia insignia--borrador">Admin</span>`;
    }

    //la propia cuenta no se puede modificar (para no quedarse sin acceso)
    let acciones = `<span class="panel-tabla__secundario">Tu cuenta</span>`;
    if (!yo || yo.id !== usuario.id) {
        let botonRol = `<button type="button" class="boton-icono" title="Hacer administrador" aria-label="Hacer administrador a ${nombre}" onclick="pedirCambiarRolUsuario('${id}', 'admin')"><i class="bi bi-shield-plus" aria-hidden="true"></i></button>`;
        if (usuario.rol === "admin") {
            botonRol = `<button type="button" class="boton-icono" title="Quitar administrador (pasa a autor)" aria-label="Quitar administrador a ${nombre}" onclick="pedirCambiarRolUsuario('${id}', 'autor')"><i class="bi bi-shield-minus" aria-hidden="true"></i></button>`;
        }
        let botonEstado = `<button type="button" class="boton-icono boton-icono--peligro" title="Desactivar cuenta" aria-label="Desactivar a ${nombre}" onclick="pedirDesactivarUsuario('${id}')"><i class="bi bi-person-x" aria-hidden="true"></i></button>`;
        if (!usuario.activo) {
            botonEstado = `<button type="button" class="boton-icono boton-icono--exito" title="Activar cuenta" aria-label="Activar a ${nombre}" onclick="cambiarActivoUsuario('${id}', true)"><i class="bi bi-person-check" aria-hidden="true"></i></button>`;
        }
        acciones = botonRol + botonEstado;
    }

    return `
        <tr>
            <td>
                <div class="d-flex align-items-center gap-2">
                    ${avatarHTML(usuario, "sm")}
                    <span>${nombre}<br><span class="panel-tabla__secundario">@${escaparHTML(usuario.username)}</span></span>
                </div>
            </td>
            <td>${escaparHTML(usuario.correo)}</td>
            <td>${rol}</td>
            <td>${insigniaActivo(usuario.activo, "Activo", "Desactivado")}</td>
            <td class="panel-tabla__secundario">${formatearFecha(usuario.creadoEn)}</td>
            <td><div class="panel-tabla__acciones">${acciones}</div></td>
        </tr>`;
}

function aplicarFiltrosAdminUsuarios() {
    aplicarFiltrosAdmin(RUTA_ADMIN_USUARIOS, "adminUsuarios", CAMPOS_ADMIN_USUARIOS);
}

function programarFiltrosAdminUsuarios() {
    programarFiltrosAdmin(RUTA_ADMIN_USUARIOS, "adminUsuarios", CAMPOS_ADMIN_USUARIOS);
}

function irAPaginaAdminUsuarios(pagina) {
    irAPaginaAdmin(RUTA_ADMIN_USUARIOS, CAMPOS_ADMIN_USUARIOS, pagina);
}

// M8: desactivar pide confirmación (RN-16: también se desactiva su blog; RN-17: ya no puede entrar)
function pedirDesactivarUsuario(id) {
    confirmarAccion("¿Desactivar esta cuenta? No podrá iniciar sesión y su blog y su contenido dejarán de verse (no se borra nada).", function () {
        cambiarActivoUsuario(id, false);
    }, "Desactivar", true);
}

async function cambiarActivoUsuario(id, activo) {
    try {
        await actualizarUsuarioAdminBackend(id, { activo: activo });
        if (activo) {
            mostrarMensaje("Cuenta activada", "Ya puede iniciar sesión y su blog vuelve a verse.", "exito");
        } else {
            mostrarMensaje("Cuenta desactivada", "Su blog y su contenido ya no se ven en el sitio.", "exito");
        }
        navegar();
    } catch (error) {
        mostrarError("No se pudo cambiar el estado de la cuenta", error);
    }
}

function pedirCambiarRolUsuario(id, rol) {
    let texto = "¿Hacer administrador a este usuario? Podrá moderar todo el contenido y las cuentas.";
    if (rol === "autor") {
        texto = "¿Quitarle el rol de administrador? Pasará a ser autor.";
    }
    confirmarAccion(texto, function () {
        cambiarRolUsuario(id, rol);
    }, "Cambiar rol");
}

async function cambiarRolUsuario(id, rol) {
    try {
        await actualizarUsuarioAdminBackend(id, { rol: rol });
        mostrarMensaje("Rol actualizado", `Ahora su rol es «${rol}».`, "exito");
        navegar();
    } catch (error) {
        mostrarError("No se pudo cambiar el rol", error);
    }
}
