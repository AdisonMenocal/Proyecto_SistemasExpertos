import { menuItems } from "../config/menu-config.js";

export function renderSidebar(user) {

    const sidebar = document.querySelector(".sidebar");

    if (!sidebar) {
        return;
    }

    const role = user?.rol;

    const filteredItems = menuItems.filter(item =>
        item.roles.includes(role)
    );

        sidebar.innerHTML = `
        <div class="sidebar-brand">
            <span class="brand-dot"></span>
            <span>Blog de Expertos</span>
        </div>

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