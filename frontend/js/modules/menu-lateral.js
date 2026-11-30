
import { requireAuth } from "../session/auth-guard.js";
import { logout } from "../session/session.js";

const greeting = document.querySelector("[data-greeting]");
const blogName = document.querySelector("[data-blog-name]");
const activePage = document.body.dataset.activePage || "dashboard";

const sidebar = document.querySelector(".sidebar");
const toggle = document.querySelector("[data-menu-toggle]");

// Proteger el panel para usuarios con rol de autor
const user = await requireAuth("autor");

if (user) {
    const name =
        user.nombre ||
        user.fullName ||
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

    // Marcar el elemento activo
    document.querySelectorAll("[data-nav-link]").forEach(link => {
        if (link.dataset.navLink === activePage) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        }
    });

    // Menú responsive
    toggle?.addEventListener("click", () => {
        const opened = sidebar.classList.toggle("nav-open");

        toggle.setAttribute("aria-expanded", String(opened));
    });

    // Cerrar sesión
    document.querySelectorAll("[data-logout]").forEach(button => {
        button.addEventListener("click", () => {
            logout("../login.html");
        });
    });
}
