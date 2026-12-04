import {
    getMyPosts,
    deletePost,
    publishPost,
    archivePost,
    restorePost
} from "../../services/posts-service.js";
/* ELEMENTOS DEL DOM */

const tableBody = document.getElementById("postsTableBody");
const searchInput = document.getElementById("searchPost");
const filtersContainer = document.getElementById("postsFilters");
const pagination = document.getElementById("pagination");
const paginationInfo = document.getElementById("paginationInfo");
const alertBox = document.getElementById("postsAlert");

const countAll = document.getElementById("countAll");
const countPublished = document.getElementById("countPublished");
const countDraft = document.getElementById("countDraft");
const countArchived = document.getElementById("countArchived");

/* CONFIGURACIÓN */

const POSTS_PER_PAGE = 5;

let posts = [];
let currentFilter = "all";
let currentPage = 1;
let searchTerm = "";

/* NORMALIZACIÓN DE RESPUESTAS */

function normalizePostsResponse(response) {

    const data = response?.data ?? response;

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.publicaciones)) {
        return data.publicaciones;
    }

    if (Array.isArray(data?.posts)) {
        return data.posts;
    }

    if (Array.isArray(data?.resultados)) {
        return data.resultados;
    }

    return [];
}

/* NORMALIZACIÓN DE ESTADOS */

function normalizeStatus(post) {

    const status = String(
        post.estado ||
        post.status ||
        post.estatus ||
        "draft"
    ).toLowerCase();

    if (
        status === "published" ||
        status === "publicado" ||
        status === "publicada"
    ) {
        return "published";
    }

    if (
        status === "archived" ||
        status === "archivado" ||
        status === "archivada"
    ) {
        return "archived";
    }

    return "draft";
}

/* OBTENER ID */

function getPostId(post) {
    return post.id || post._id;
}

/* OBTENER TÍTULO */

function getPostTitle(post) {
    return post.titulo || post.title || "Sin título";
}

/* OBTENER CATEGORÍA */

function getPostCategory(post) {

    const category = post.categoria || post.category;

    if (!category) {
        return "Sin categoría";
    }

    if (typeof category === "string") {
        return category;
    }

    return category.nombre || category.name || "Sin categoría";
}

/* OBTENER FECHA */

function getPostDate(post) {

    const date =
        post.actualizadoEn ||
        post.updatedAt ||
        post.fechaActualizacion ||
        post.updated_at ||
        post.createdAt;

    if (!date) {
        return "—";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return String(date);
    }

    const today = new Date();

    if (
        parsedDate.getDate() === today.getDate() &&
        parsedDate.getMonth() === today.getMonth() &&
        parsedDate.getFullYear() === today.getFullYear()
    ) {
        return "Hoy";
    }

    return parsedDate.toLocaleDateString("es-HN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

/* OBTENER ETIQUETA DEL ESTADO */

function getStatusLabel(status) {

    switch (status) {
        case "published":
            return "Publicado";

        case "draft":
            return "Borrador";

        case "archived":
            return "Archivado";

        default:
            return "Desconocido";
    }
}

/* MOSTRAR ALERTA */

function showAlert(message, type = "danger") {

    alertBox.textContent = message;
    alertBox.className = `alert alert-${type}`;
}

function hideAlert() {

    alertBox.textContent = "";
    alertBox.className = "alert d-none";
}

/* CARGAR PUBLICACIONES */

async function loadPosts() {

    try {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="loading-cell">
                    Cargando publicaciones...
                </td>
            </tr>
        `;

        hideAlert();

        const response = await getMyPosts();

        posts = normalizePostsResponse(response);

        currentPage = 1;

        updateCounts();
        renderPosts();

    } catch (error) {

        console.error("Error cargando publicaciones:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-cell">
                    No fue posible cargar las publicaciones.
                </td>
            </tr>
        `;

        showAlert(
            error.message || "Error al cargar las publicaciones."
        );

    }
}

/* ACTUALIZAR CONTADORES */

function updateCounts() {

    const published = posts.filter(
        post => normalizeStatus(post) === "published"
    ).length;

    const drafts = posts.filter(
        post => normalizeStatus(post) === "draft"
    ).length;

    const archived = posts.filter(
        post => normalizeStatus(post) === "archived"
    ).length;

    countAll.textContent = `(${posts.length})`;
    countPublished.textContent = `(${published})`;
    countDraft.textContent = `(${drafts})`;
    countArchived.textContent = `(${archived})`;
}

/* OBTENER PUBLICACIONES FILTRADAS */

function getFilteredPosts() {

    return posts.filter(post => {

        const status = normalizeStatus(post);
        const title = getPostTitle(post).toLowerCase();

        const matchesFilter =
            currentFilter === "all" ||
            status === currentFilter;

        const matchesSearch =
            title.includes(searchTerm.toLowerCase());

        return matchesFilter && matchesSearch;

    });
}

/* RENDERIZAR PUBLICACIONES */

function renderPosts() {

    const filteredPosts = getFilteredPosts();

    const totalPages = Math.max(
        1,
        Math.ceil(filteredPosts.length / POSTS_PER_PAGE)
    );

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * POSTS_PER_PAGE;

    const pagePosts = filteredPosts.slice(
        startIndex,
        startIndex + POSTS_PER_PAGE
    );

    if (pagePosts.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-cell">
                    No se encontraron publicaciones.
                </td>
            </tr>
        `;

        paginationInfo.textContent = "Mostrando 0 publicaciones";

        renderPagination(0);

        return;
    }

    tableBody.innerHTML = pagePosts.map(post => {

        const status = normalizeStatus(post);

        return `
            <tr>

                <td class="post-title-cell">
                    ${escapeHTML(getPostTitle(post))}
                </td>

                <td>
                    <span class="post-status status-${status}">
                        ${getStatusLabel(status)}
                    </span>
                </td>

                <td class="post-category">
                    ${escapeHTML(getPostCategory(post))}
                </td>

                <td class="post-date">
                    ${escapeHTML(getPostDate(post))}
                </td>

                <td>
                    ${renderActions(post, status)}
                </td>

            </tr>
        `;

    }).join("");

    const from = startIndex + 1;
    const to = Math.min(
        startIndex + POSTS_PER_PAGE,
        filteredPosts.length
    );

    paginationInfo.textContent =
        `Mostrando ${from}–${to} de ${filteredPosts.length}`;

    renderPagination(totalPages);
}

/* RENDERIZAR ACCIONES */

function renderActions(post, status) {

    const id = getPostId(post);

    if (!id) {
        return `<span class="text-muted">Sin acciones</span>`;
    }

    let actions = `
        <div class="post-actions">

            <a
                href="new-post.html?id=${encodeURIComponent(id)}"
                class="post-action"
            >
                Editar
            </a>
    `;

    if (status === "published") {

        actions += `
            <button
                type="button"
                class="post-action"
                data-action="archive"
                data-id="${escapeHTML(String(id))}"
            >
                Archivar
            </button>
        `;

    } else if (status === "draft") {

        actions += `
            <button
                type="button"
                class="post-action post-action-publish"
                data-action="publish"
                data-id="${escapeHTML(String(id))}"
            >
                Publicar
            </button>
        `;

    } else if (status === "archived") {

        actions += `
            <button
                type="button"
                class="post-action post-action-restore"
                data-action="restore"
                data-id="${escapeHTML(String(id))}"
            >
                Restaurar
            </button>
        `;

    }

    actions += `
            <button
                type="button"
                class="post-action post-action-danger"
                data-action="delete"
                data-id="${escapeHTML(String(id))}"
            >
                Eliminar
            </button>

        </div>
    `;

    return actions;
}

/* RENDERIZAR PAGINACIÓN */

function renderPagination(totalPages) {

    pagination.innerHTML = "";

    if (totalPages <= 1) {
        return;
    }

    pagination.appendChild(
        createPageItem("← Anterior", currentPage - 1, currentPage === 1)
    );

    for (let page = 1; page <= totalPages; page++) {

        pagination.appendChild(
            createPageItem(
                String(page),
                page,
                false,
                page === currentPage
            )
        );

    }

    pagination.appendChild(
        createPageItem(
            "Siguiente →",
            currentPage + 1,
            currentPage === totalPages
        )
    );
}

function createPageItem(label, page, disabled, active = false) {

    const li = document.createElement("li");

    li.className = `page-item ${disabled ? "disabled" : ""} ${
        active ? "active" : ""
    }`;

    const button = document.createElement("button");

    button.type = "button";
    button.className = "page-link";
    button.textContent = label;

    if (disabled) {
        button.disabled = true;
    } else {
        button.addEventListener("click", () => {

            currentPage = page;
            renderPosts();

        });
    }

    li.appendChild(button);

    return li;
}

/* MANEJAR ACCIONES DE PUBLICACIONES */

async function handlePostAction(action, id) {

    const post = posts.find(
        item => String(getPostId(item)) === String(id)
    );

    if (!post) {
        return;
    }

    const title = getPostTitle(post);

    try {

        hideAlert();

        if (action === "delete") {

            const confirmed = confirm(
                `¿Estás seguro de eliminar la publicación "${title}"?`
            );

            if (!confirmed) {
                return;
            }

            await deletePost(id);

        } else if (action === "publish") {

            const confirmed = confirm(
                `¿Deseas publicar "${title}"?`
            );

            if (!confirmed) {
                return;
            }

            await publishPost(id);

        } else if (action === "archive") {

            const confirmed = confirm(
                `¿Deseas archivar "${title}"?`
            );

            if (!confirmed) {
                return;
            }

            await archivePost(id);

        } else if (action === "restore") {

            const confirmed = confirm(
                `¿Deseas restaurar "${title}"?`
            );

            if (!confirmed) {
                return;
            }

            await restorePost(id);

        }

        await loadPosts();

        showAlert(
            "La operación se realizó correctamente.",
            "success"
        );

    } catch (error) {

        console.error("Error ejecutando acción:", error);

        showAlert(
            error.message || "No fue posible realizar la operación."
        );

    }
}

/* MANEJAR ACCIONES DE PUBLICACIONES */

tableBody.addEventListener("click", async event => {

    const button = event.target.closest("[data-action]");

    if (!button) {
        return;
    }

    const action = button.dataset.action;
    const id = button.dataset.id;

    await handlePostAction(action, id);

});

/* =========================================
   FILTROS
========================================= */

filtersContainer.addEventListener("click", event => {

    const button = event.target.closest("[data-filter]");

    if (!button) {
        return;
    }

    currentFilter = button.dataset.filter;
    currentPage = 1;

    filtersContainer.querySelectorAll(".filter-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    button.classList.add("active");

    renderPosts();
});

/* =========================================
   BUSCADOR
========================================= */

searchInput.addEventListener("input", event => {

    searchTerm = event.target.value.trim();
    currentPage = 1;

    renderPosts();
});

/* =========================================
   ESCAPAR HTML
========================================= */

function escapeHTML(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

/* =========================================
   INICIALIZACIÓN
========================================= */

loadPosts();