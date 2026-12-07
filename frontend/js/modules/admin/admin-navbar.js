
import { getCurrentUser, logout } from "../../session/session.js";
import { avatar } from "../../core/componentes.js";
import { RUTAS } from "../../core/rutas.js";

// NAVBAR DEL ADMINISTRADOR

/**
 * Inicializa la navbar del administrador.
 *
 * - Verifica la sesión.
 * - Comprueba que el usuario tenga rol admin.
 * - Renderiza su avatar.
 * - Configura el enlace a su perfil.
 * - Configura el cierre de sesión.
 */
export async function inicializarAdminNavbar() {

    const enlacePerfil = document.querySelector("[data-perfil]");
    const botonSalir = document.querySelector("[data-salir]");

    try {

        // 1. Obtener usuario autenticado
        const respuesta = await getCurrentUser();

        if (!respuesta) {
            await logout("../login.html");
            return null;
        }

        // 2. Extraer los datos del usuario
        const usuario = respuesta.data?.usuario
            || respuesta.data
            || respuesta.usuario;

        console.log("Usuario recibido en navbar:", usuario);
        console.log("URL del avatar:", usuario?.avatar);

        if (!usuario) {
            await logout("../login.html");
            return null;
        }

        // 3. Verificar que sea administrador
        if (usuario.rol !== "admin") {
            await logout("../login.html");
            return null;
        }

        // 4. Configurar avatar y perfil
        if (enlacePerfil) {

            enlacePerfil.href = `../../${RUTAS.autor(usuario.username)}`;

            enlacePerfil.title = usuario.nombre || "Mi perfil";

            enlacePerfil.innerHTML = avatar(usuario, "md");
        }

        // 5. Configurar cierre de sesión
        if (botonSalir) {

            botonSalir.addEventListener("click", async () => {

                botonSalir.disabled = true;

                try {
                    await logout("../login.html");
                } catch (error) {
                    console.error("Error al cerrar sesión:", error);
                    botonSalir.disabled = false;
                }

            });

        }

        return usuario;

    } catch (error) {

        console.error("Error inicializando navbar:", error);

        // Si la sesión venció, regresar al login
        if (error.status === 401) {
            await logout("../login.html");
            return null;
        }

        // Si ocurre un error de conexión, no destruir la sesión
        return null;
    }
}

// ACTUALIZACIÓN DE SESIÓN ENTRE PESTAÑAS

window.addEventListener("storage", (evento) => {

    if (
        evento.key === "tintero_token" ||
        evento.key === "tintero_usuario"
    ) {
        window.location.reload();
    }

});

// INICIALIZACIÓN

inicializarAdminNavbar();
