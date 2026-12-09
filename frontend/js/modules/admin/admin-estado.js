
// CONFIGURACIÓN GENERAL

export const LIMITE = 20;


// ESTADO GENERAL DEL PANEL

export const estado = {

    usuario: null,

    categorias: [],

    paginas: {
        usuarios: 1,
        blogs: 1,
        publicaciones: 1,
        comentarios: 1
    },

    totalPaginas: {
        usuarios: 1,
        blogs: 1,
        publicaciones: 1,
        comentarios: 1
    },

    busquedaUsuarios: "",

    accionConfirmada: null

};


// REFERENCIAS A LOS ELEMENTOS DEL DOM

export const elementos = {

    // MENSAJES GENERALES

    mensaje: document.getElementById("admin-message"),


    // ESTADÍSTICAS

    estadisticas: {

        usuarios: document.getElementById("total-users"),
        blogs: document.getElementById("total-blogs"),
        publicaciones: document.getElementById("total-posts"),
        comentarios: document.getElementById("total-comments")

    },


    // USUARIOS

    usuarios: {

        tabla: document.getElementById("users-table-body"),
        total: document.getElementById("users-total"),
        estado: document.getElementById("users-status"),
        informacion: document.getElementById("users-pagination-info"),
        paginacion: document.getElementById("users-pagination"),
        busqueda: document.getElementById("users-search")

    },


    // BLOGS

    blogs: {

        tabla: document.getElementById("blogs-table-body"),
        total: document.getElementById("blogs-total"),
        estado: document.getElementById("blogs-status"),
        informacion: document.getElementById("blogs-pagination-info"),
        paginacion: document.getElementById("blogs-pagination")

    },


    // CATEGORÍAS

    categorias: {

        tabla: document.getElementById("categories-table-body"),
        estado: document.getElementById("categories-status")

    },


    // PUBLICACIONES

    publicaciones: {

        tabla: document.getElementById("posts-table-body"),
        estado: document.getElementById("posts-status"),
        informacion: document.getElementById("posts-pagination-info"),
        paginacion: document.getElementById("posts-pagination")

    },


    // COMENTARIOS

    comentarios: {

        tabla: document.getElementById("comments-table-body"),
        estado: document.getElementById("comments-status"),
        informacion: document.getElementById("comments-pagination-info"),
        paginacion: document.getElementById("comments-pagination")

    }

};
