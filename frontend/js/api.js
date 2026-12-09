// Llamadas al backend (CONTRATO.md §6): una función xxxBackend() por ruta, como en el examen 2.
// Toda petición pasa por peticionBackend(); ninguna sección llama a fetch por su cuenta.

// petición genérica: devuelve { ok, mensaje, data, paginacion } o lanza un Error con status, codigo y campos
async function peticionBackend(ruta, metodo, cuerpo) {
    const opciones = { method: metodo || "GET", headers: {} };
    const token = obtenerToken();
    if (token) {
        opciones.headers["Authorization"] = `Bearer ${token}`;
    }
    if (cuerpo !== undefined) {
        opciones.headers["Content-Type"] = "application/json";
        opciones.body = JSON.stringify(cuerpo);
    }

    let respuesta;
    try {
        respuesta = await fetch(`${API_URL}${ruta}`, opciones);
    } catch (error) {
        throw new Error(MENSAJE_SIN_CONEXION);
    }

    let datos = null;
    try {
        datos = await respuesta.json();
    } catch (error) {
        datos = null;
    }

    if (!respuesta.ok || !datos || !datos.ok) {
        let mensaje = "Ocurrió un error en el servidor. Intenta de nuevo.";
        let codigo = "ERROR_SERVIDOR";
        let campos;
        if (datos && datos.error) {
            mensaje = datos.error.mensaje;
            codigo = datos.error.codigo;
            campos = datos.error.campos;
        }

        //401 con token guardado = la sesión venció o la cuenta se desactivó
        if (respuesta.status === 401 && token) {
            sesionVencida();
        }

        const error = new Error(mensaje);
        error.status = respuesta.status;
        error.codigo = codigo;
        error.campos = campos;
        throw error;
    }

    return datos;
}

// ================== AUTENTICACIÓN Y PERFIL ==================

// POST /auth/register · { nombre, username, correo, password }
async function registrarUsuarioBackend(usuario) {
    try {
        return await peticionBackend("/auth/register", "POST", usuario);
    } catch (error) {
        console.error("Error al registrar: ", error.message);
        throw error;
    }
}

// POST /auth/login · { correo, password }
async function iniciarSesionBackend(credenciales) {
    try {
        return await peticionBackend("/auth/login", "POST", credenciales);
    } catch (error) {
        console.error("Error al iniciar sesión: ", error.message);
        throw error;
    }
}

// GET /auth/me
async function obtenerUsuarioActualBackend() {
    try {
        return await peticionBackend("/auth/me", "GET");
    } catch (error) {
        console.error("Error al consultar la sesión: ", error.message);
        throw error;
    }
}

// GET /users/:username
async function obtenerPerfilBackend(username) {
    try {
        return await peticionBackend(`/users/${encodeURIComponent(username)}`, "GET");
    } catch (error) {
        console.error("Error al cargar el perfil: ", error.message);
        throw error;
    }
}

// PUT /users/me · { nombre, biografia, avatar }
async function actualizarMiPerfilBackend(perfil) {
    try {
        return await peticionBackend("/users/me", "PUT", perfil);
    } catch (error) {
        console.error("Error al guardar el perfil: ", error.message);
        throw error;
    }
}

// ================== BLOGS ==================

// POST /blogs · { nombre, descripcion, imagen, slug }
async function crearBlogBackend(blog) {
    try {
        return await peticionBackend("/blogs", "POST", blog);
    } catch (error) {
        console.error("Error al crear el blog: ", error.message);
        throw error;
    }
}

// GET /me/blog (data: null si todavía no tiene)
async function obtenerMiBlogBackend() {
    try {
        return await peticionBackend("/me/blog", "GET");
    } catch (error) {
        console.error("Error al cargar mi blog: ", error.message);
        throw error;
    }
}

// PUT /blogs/:id
async function editarBlogBackend(id, blog) {
    try {
        return await peticionBackend(`/blogs/${encodeURIComponent(id)}`, "PUT", blog);
    } catch (error) {
        console.error("Error al guardar el blog: ", error.message);
        throw error;
    }
}

// GET /blogs/:slug
async function obtenerBlogBackend(slug) {
    try {
        return await peticionBackend(`/blogs/${encodeURIComponent(slug)}`, "GET");
    } catch (error) {
        console.error("Error al cargar el blog: ", error.message);
        throw error;
    }
}

// ================== CATEGORÍAS ==================

// GET /categories (solo activas)
async function obtenerCategoriasBackend() {
    try {
        return await peticionBackend("/categories", "GET");
    } catch (error) {
        console.error("Error al cargar categorías: ", error.message);
        throw error;
    }
}

// GET /admin/categories (todas, con totalPublicaciones)
async function obtenerCategoriasAdminBackend() {
    try {
        return await peticionBackend("/admin/categories", "GET");
    } catch (error) {
        console.error("Error al cargar categorías: ", error.message);
        throw error;
    }
}

// POST /admin/categories · { nombre, descripcion }
async function crearCategoriaBackend(categoria) {
    try {
        return await peticionBackend("/admin/categories", "POST", categoria);
    } catch (error) {
        console.error("Error al crear la categoría: ", error.message);
        throw error;
    }
}

// PUT /admin/categories/:id · { nombre, descripcion, activo }
async function editarCategoriaBackend(id, categoria) {
    try {
        return await peticionBackend(`/admin/categories/${encodeURIComponent(id)}`, "PUT", categoria);
    } catch (error) {
        console.error("Error al guardar la categoría: ", error.message);
        throw error;
    }
}

// DELETE /admin/categories/:id (desactiva, no borra)
async function desactivarCategoriaBackend(id) {
    try {
        return await peticionBackend(`/admin/categories/${encodeURIComponent(id)}`, "DELETE");
    } catch (error) {
        console.error("Error al desactivar la categoría: ", error.message);
        throw error;
    }
}

// ================== PUBLICACIONES ==================

// GET /posts · filtros: { buscar, categoria, etiqueta, autor, blog, pagina, limite }
async function obtenerPublicacionesBackend(filtros) {
    try {
        return await peticionBackend(`/posts${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar publicaciones: ", error.message);
        throw error;
    }
}

// GET /posts/:slug
async function obtenerPublicacionBackend(slug) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(slug)}`, "GET");
    } catch (error) {
        console.error("Error al cargar la publicación: ", error.message);
        throw error;
    }
}

// POST /posts · { titulo, resumen, contenido, portada, categoria, etiquetas } → borrador
async function crearPublicacionBackend(publicacion) {
    try {
        return await peticionBackend("/posts", "POST", publicacion);
    } catch (error) {
        console.error("Error al crear la publicación: ", error.message);
        throw error;
    }
}

// PUT /posts/:id (edición parcial)
async function editarPublicacionBackend(id, publicacion) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(id)}`, "PUT", publicacion);
    } catch (error) {
        console.error("Error al guardar la publicación: ", error.message);
        throw error;
    }
}

// PATCH /posts/:id/publish · publicar: true (publicar) o false (despublicar)
async function cambiarPublicacionBackend(id, publicar) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(id)}/publish`, "PATCH", { publicar: publicar });
    } catch (error) {
        console.error("Error al publicar o despublicar: ", error.message);
        throw error;
    }
}

// DELETE /posts/:id (archiva, RN-11)
async function archivarPublicacionBackend(id) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(id)}`, "DELETE");
    } catch (error) {
        console.error("Error al archivar: ", error.message);
        throw error;
    }
}

// GET /me/posts · filtros: { estado, pagina, limite }
async function obtenerMisPublicacionesBackend(filtros) {
    try {
        return await peticionBackend(`/me/posts${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar mis publicaciones: ", error.message);
        throw error;
    }
}

// GET /me/posts/:id (completa, para el editor)
async function obtenerMiPublicacionBackend(id) {
    try {
        return await peticionBackend(`/me/posts/${encodeURIComponent(id)}`, "GET");
    } catch (error) {
        console.error("Error al cargar la publicación: ", error.message);
        throw error;
    }
}

// ================== COMENTARIOS ==================

// GET /posts/:id/comments · filtros: { pagina, limite }
async function obtenerComentariosBackend(idPublicacion, filtros) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(idPublicacion)}/comments${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar comentarios: ", error.message);
        throw error;
    }
}

// POST /posts/:id/comments · { texto }
async function crearComentarioBackend(idPublicacion, texto) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(idPublicacion)}/comments`, "POST", { texto: texto });
    } catch (error) {
        console.error("Error al comentar: ", error.message);
        throw error;
    }
}

// PATCH /comments/:id/status · estado: "visible" | "oculto"
async function moderarComentarioBackend(id, estado) {
    try {
        return await peticionBackend(`/comments/${encodeURIComponent(id)}/status`, "PATCH", { estado: estado });
    } catch (error) {
        console.error("Error al moderar el comentario: ", error.message);
        throw error;
    }
}

// DELETE /comments/:id (solo quien lo escribió)
async function eliminarComentarioBackend(id) {
    try {
        return await peticionBackend(`/comments/${encodeURIComponent(id)}`, "DELETE");
    } catch (error) {
        console.error("Error al eliminar el comentario: ", error.message);
        throw error;
    }
}

// GET /me/comments · filtros: { estado, pagina, limite }
async function obtenerMisComentariosBackend(filtros) {
    try {
        return await peticionBackend(`/me/comments${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar comentarios: ", error.message);
        throw error;
    }
}

// ================== REACCIONES ==================

// GET /posts/:id/reactions (con sesión dice si YO ya di «me gusta»)
async function obtenerReaccionesBackend(idPublicacion) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(idPublicacion)}/reactions`, "GET");
    } catch (error) {
        console.error("Error al cargar los me gusta: ", error.message);
        throw error;
    }
}

// POST /posts/:id/reactions (alterna el «me gusta»)
async function alternarMeGustaBackend(idPublicacion) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(idPublicacion)}/reactions`, "POST");
    } catch (error) {
        console.error("Error al dar me gusta: ", error.message);
        throw error;
    }
}

// ================== ESTADÍSTICAS ==================

// GET /me/stats
async function obtenerMisEstadisticasBackend() {
    try {
        return await peticionBackend("/me/stats", "GET");
    } catch (error) {
        console.error("Error al cargar estadísticas: ", error.message);
        throw error;
    }
}

// GET /admin/stats
async function obtenerEstadisticasAdminBackend() {
    try {
        return await peticionBackend("/admin/stats", "GET");
    } catch (error) {
        console.error("Error al cargar estadísticas: ", error.message);
        throw error;
    }
}

// ================== ADMINISTRACIÓN ==================

// GET /admin/users · filtros: { buscar, rol, activo, pagina, limite }
async function obtenerUsuariosAdminBackend(filtros) {
    try {
        return await peticionBackend(`/admin/users${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar usuarios: ", error.message);
        throw error;
    }
}

// PATCH /admin/users/:id · { activo } y/o { rol }
async function actualizarUsuarioAdminBackend(id, cambios) {
    try {
        return await peticionBackend(`/admin/users/${encodeURIComponent(id)}`, "PATCH", cambios);
    } catch (error) {
        console.error("Error al actualizar el usuario: ", error.message);
        throw error;
    }
}

// GET /admin/blogs · filtros: { buscar, activo, pagina, limite }
async function obtenerBlogsAdminBackend(filtros) {
    try {
        return await peticionBackend(`/admin/blogs${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar blogs: ", error.message);
        throw error;
    }
}

// PATCH /admin/blogs/:id/status · { activo }
async function cambiarEstadoBlogAdminBackend(id, activo) {
    try {
        return await peticionBackend(`/admin/blogs/${encodeURIComponent(id)}/status`, "PATCH", { activo: activo });
    } catch (error) {
        console.error("Error al cambiar el estado del blog: ", error.message);
        throw error;
    }
}

// GET /admin/posts · filtros: { estado, buscar, autor, categoria, oculto, pagina, limite }
async function obtenerPublicacionesAdminBackend(filtros) {
    try {
        return await peticionBackend(`/admin/posts${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar publicaciones: ", error.message);
        throw error;
    }
}

// PATCH /admin/posts/:id/status · { ocultoPorAdmin }
async function moderarPublicacionAdminBackend(id, ocultoPorAdmin) {
    try {
        return await peticionBackend(`/admin/posts/${encodeURIComponent(id)}/status`, "PATCH", { ocultoPorAdmin: ocultoPorAdmin });
    } catch (error) {
        console.error("Error al moderar la publicación: ", error.message);
        throw error;
    }
}

// GET /admin/comments · filtros: { estado, buscar, autor, publicacion, pagina, limite }
async function obtenerComentariosAdminBackend(filtros) {
    try {
        return await peticionBackend(`/admin/comments${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar comentarios: ", error.message);
        throw error;
    }
}
