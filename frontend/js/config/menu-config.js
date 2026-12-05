export const menuItems = [
    {
        label: "Resumen",
        icon: "layout-dashboard",
        page: "dashboard",
        href: "dashboard.html",
        roles: ["autor"],
        requiereBlog: false
    },
    {
        label: "Mis publicaciones",
        icon: "file-text",
        page: "posts",
        href: "posts.html",
        roles: ["autor"],
        requiereBlog: true
    },
    {
        label: "Nuevo artículo",
        icon: "square-pen",
        page: "new-post",
        href: "new-post.html",
        roles: ["autor"],
        requiereBlog: true
    },
    {
        label: "Comentarios",
        icon: "messages-square",
        page: "comments",
        href: "comments.html",
        roles: ["autor"],
        requiereBlog: true
    },
    {
        label: "Mi blog",
        icon: "globe",
        page: "my-blog",
        href: "my-blog.html",
        roles: ["autor"],
        requiereBlog: false
    },
    {
        label: "Perfil",
        icon: "user-round",
        page: "profile",
        href: "profile.html",
        roles: ["autor"],
        requiereBlog: false
    }
];