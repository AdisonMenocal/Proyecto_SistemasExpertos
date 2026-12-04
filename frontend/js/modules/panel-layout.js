import { requireAuth } from "../session/auth-guard.js";
import { logout } from "../session/session.js";
import { renderSidebar } from "./menu-lateral.js";

const greeting = document.querySelector("[data-greeting]");
const blogName = document.querySelector("[data-blog-name]");

const user = await requireAuth("autor");

if (user) {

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

    renderSidebar(user);

    /* Cerrar sesión */

    document.addEventListener("click", async event => {

        const logoutButton = event.target.closest("[data-logout]");

        if (!logoutButton) {
            return;
        }

        await logout("../login.html");

    });

}