import { requireAuth } from "../session/auth-guard.js";
import { logout } from "../session/session.js";
import { renderSidebar } from "./menu-lateral.js";
import { getMyBlog } from "../services/dashboard-service.js";

const greeting = document.querySelector("[data-greeting]");
const blogName = document.querySelector("[data-blog-name]");

const user = await requireAuth("autor");

if (user) {

    let tieneBlog = false;

    try {

        const respuesta = await getMyBlog();

        tieneBlog = Boolean(respuesta.data);

    } catch (error) {

        console.error("Error comprobando el blog:", error);

        // Si no se pudo comprobar, no asumimos que el usuario carece de blog.
        tieneBlog = true;

    }

    /* Información del usuario */

    const name =
        user.nombre ||
        user.username ||
        "Usuario";

    if (greeting) {
        greeting.textContent = `Hola, ${name}`;
    }

    if (blogName) {
        blogName.textContent =
            user.blog?.nombre ||
            "Tu blog";
    }

    /* Generar menú lateral */

    renderSidebar(user, tieneBlog);

    /* Cerrar sesión */

    document.addEventListener("click", async event => {

        const logoutButton = event.target.closest("[data-logout]");

        if (!logoutButton) {
            return;
        }

        await logout("../login.html");

    });

}