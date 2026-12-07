
import { menuItems } from "../config/menu-config.js";

export function renderSidebar(user, tieneBlog = true) {

    const sidebar = document.querySelector(".sidebar");

    if (!sidebar) {
        return;
    }

    const role = user?.rol;

    const filteredItems = menuItems.filter(item => {

        // El administrador también puede utilizar las opciones del autor.
        const tienePermiso =
            item.roles.includes(role) ||
            (role === "admin" && item.roles.includes("autor"));

        const cumpleRequisitoBlog =
            !item.requiereBlog || tieneBlog;

        return tienePermiso && cumpleRequisitoBlog;
    });

    // El logo y «Ver el sitio» regresan a la parte pública con la sesión iniciada
    // (las páginas del panel están en pages/author/, por eso "../../")
    sidebar.innerHTML = `
        <a class="sidebar-brand" href="../../index.html" title="Ir al inicio del sitio">
            <span class="brand-dot"></span>
            <span>Blog de Expertos</span>
        </a>

        <button class="sidebar-toggle" data-menu-toggle
                aria-expanded="false">
            <span>Menú</span>
            <i data-lucide="menu"></i>
        </button>

        <nav class="sidebar-nav">
            ${filteredItems.map(item => `
                <a href="${item.href}" data-nav-link="${item.page}">
                    <i data-lucide="${item.icon}" class="sidebar-icon"></i>
                    <span>${item.label}</span>
                </a>
            `).join("")}

            <a href="../../index.html" class="sidebar-sitio">
                <i data-lucide="house" class="sidebar-icon"></i>
                <span>Ver el sitio</span>
            </a>
        </nav>

        <button class="sidebar-logout" data-logout>
            <i data-lucide="log-out" class="sidebar-icon"></i>
            <span>Cerrar sesión</span>
        </button>
    `;

    if (window.lucide) {
        window.lucide.createIcons();
    }

    initializeSidebar();
}

/* FUNCIONALIDAD DEL MENÚ */

function initializeSidebar() {

    const sidebar = document.querySelector(".sidebar");
    const toggle = sidebar.querySelector("[data-menu-toggle]");
    const activePage = document.body.dataset.activePage;

    /* Página activa */

    sidebar.querySelectorAll("[data-nav-link]").forEach(link => {

        if (link.dataset.navLink === activePage) {

            link.classList.add("active");
            link.setAttribute("aria-current", "page");

        }

    });

    /* Menú responsive */

    toggle?.addEventListener("click", () => {

        const opened = sidebar.classList.toggle("nav-open");

        toggle.setAttribute("aria-expanded", String(opened));

    });

}
