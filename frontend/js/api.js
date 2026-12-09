/*
 * Integrantes: I1 · Otoniel Francisco Calero Osejo (cliente común y rutas públicas)
 *              I2 · Luis Ariel Gonzales Lizardo (llamadas del panel del autor y del administrador)
 *
 * Cliente API único: peticionBackend() con fetch + async/await y una
 * función por cada ruta del contrato (auth, blogs, posts, comentarios, admin).
 */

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

async function registrarUsuarioBackend(usuario) {
    try {
        return await peticionBackend("/auth/register", "POST", usuario);
    } catch (error) {
        console.error("Error al registrar: ", error.message);
        throw error;
    }
}

async function iniciarSesionBackend(credenciales) {
    try {
        return await peticionBackend("/auth/login", "POST", credenciales);
    } catch (error) {
        console.error("Error al iniciar sesión: ", error.message);
        throw error;
    }
}

async function obtenerUsuarioActualBackend() {
    try {
        return await peticionBackend("/auth/me", "GET");
    } catch (error) {
        console.error("Error al consultar la sesión: ", error.message);
        throw error;
    }
}

async function obtenerPerfilBackend(username) {
    try {
        return await peticionBackend(`/users/${encodeURIComponent(username)}`, "GET");
    } catch (error) {
        console.error("Error al cargar el perfil: ", error.message);
        throw error;
    }
}

async function actualizarMiPerfilBackend(perfil) {
    try {
        return await peticionBackend("/users/me", "PUT", perfil);
    } catch (error) {
        console.error("Error al guardar el perfil: ", error.message);
        throw error;
    }
}

async function crearBlogBackend(blog) {
    try {
        return await peticionBackend("/blogs", "POST", blog);
    } catch (error) {
        console.error("Error al crear el blog: ", error.message);
        throw error;
    }
}

async function obtenerMiBlogBackend() {
    try {
        return await peticionBackend("/me/blog", "GET");
    } catch (error) {
        console.error("Error al cargar mi blog: ", error.message);
        throw error;
    }
}

async function editarBlogBackend(id, blog) {
    try {
        return await peticionBackend(`/blogs/${encodeURIComponent(id)}`, "PUT", blog);
    } catch (error) {
        console.error("Error al guardar el blog: ", error.message);
        throw error;
    }
}

async function obtenerBlogBackend(slug) {
    try {
        return await peticionBackend(`/blogs/${encodeURIComponent(slug)}`, "GET");
    } catch (error) {
        console.error("Error al cargar el blog: ", error.message);
        throw error;
    }
}

async function obtenerCategoriasBackend() {
    try {
        return await peticionBackend("/categories", "GET");
    } catch (error) {
        console.error("Error al cargar categorías: ", error.message);
        throw error;
    }
}

async function obtenerCategoriasAdminBackend() {
    try {
        return await peticionBackend("/admin/categories", "GET");
    } catch (error) {
        console.error("Error al cargar categorías: ", error.message);
        throw error;
    }
}

async function crearCategoriaBackend(categoria) {
    try {
        return await peticionBackend("/admin/categories", "POST", categoria);
    } catch (error) {
        console.error("Error al crear la categoría: ", error.message);
        throw error;
    }
}

async function editarCategoriaBackend(id, categoria) {
    try {
        return await peticionBackend(`/admin/categories/${encodeURIComponent(id)}`, "PUT", categoria);
    } catch (error) {
        console.error("Error al guardar la categoría: ", error.message);
        throw error;
    }
}

async function desactivarCategoriaBackend(id) {
    try {
        return await peticionBackend(`/admin/categories/${encodeURIComponent(id)}`, "DELETE");
    } catch (error) {
        console.error("Error al desactivar la categoría: ", error.message);
        throw error;
    }
}

async function obtenerPublicacionesBackend(filtros) {
    try {
        return await peticionBackend(`/posts${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar publicaciones: ", error.message);
        throw error;
    }
}

async function obtenerPublicacionBackend(slug) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(slug)}`, "GET");
    } catch (error) {
        console.error("Error al cargar la publicación: ", error.message);
        throw error;
    }
}

async function crearPublicacionBackend(publicacion) {
    try {
        return await peticionBackend("/posts", "POST", publicacion);
    } catch (error) {
        console.error("Error al crear la publicación: ", error.message);
        throw error;
    }
}

async function editarPublicacionBackend(id, publicacion) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(id)}`, "PUT", publicacion);
    } catch (error) {
        console.error("Error al guardar la publicación: ", error.message);
        throw error;
    }
}

async function cambiarPublicacionBackend(id, publicar) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(id)}/publish`, "PATCH", { publicar: publicar });
    } catch (error) {
        console.error("Error al publicar o despublicar: ", error.message);
        throw error;
    }
}

async function archivarPublicacionBackend(id) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(id)}`, "DELETE");
    } catch (error) {
        console.error("Error al archivar: ", error.message);
        throw error;
    }
}

async function obtenerMisPublicacionesBackend(filtros) {
    try {
        return await peticionBackend(`/me/posts${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar mis publicaciones: ", error.message);
        throw error;
    }
}

async function obtenerMiPublicacionBackend(id) {
    try {
        return await peticionBackend(`/me/posts/${encodeURIComponent(id)}`, "GET");
    } catch (error) {
        console.error("Error al cargar la publicación: ", error.message);
        throw error;
    }
}

async function obtenerComentariosBackend(idPublicacion, filtros) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(idPublicacion)}/comments${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar comentarios: ", error.message);
        throw error;
    }
}

async function crearComentarioBackend(idPublicacion, texto) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(idPublicacion)}/comments`, "POST", { texto: texto });
    } catch (error) {
        console.error("Error al comentar: ", error.message);
        throw error;
    }
}

async function moderarComentarioBackend(id, estado) {
    try {
        return await peticionBackend(`/comments/${encodeURIComponent(id)}/status`, "PATCH", { estado: estado });
    } catch (error) {
        console.error("Error al moderar el comentario: ", error.message);
        throw error;
    }
}

async function eliminarComentarioBackend(id) {
    try {
        return await peticionBackend(`/comments/${encodeURIComponent(id)}`, "DELETE");
    } catch (error) {
        console.error("Error al eliminar el comentario: ", error.message);
        throw error;
    }
}

async function obtenerMisComentariosBackend(filtros) {
    try {
        return await peticionBackend(`/me/comments${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar comentarios: ", error.message);
        throw error;
    }
}

async function obtenerReaccionesBackend(idPublicacion) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(idPublicacion)}/reactions`, "GET");
    } catch (error) {
        console.error("Error al cargar los me gusta: ", error.message);
        throw error;
    }
}

async function alternarMeGustaBackend(idPublicacion) {
    try {
        return await peticionBackend(`/posts/${encodeURIComponent(idPublicacion)}/reactions`, "POST");
    } catch (error) {
        console.error("Error al dar me gusta: ", error.message);
        throw error;
    }
}

async function obtenerMisEstadisticasBackend() {
    try {
        return await peticionBackend("/me/stats", "GET");
    } catch (error) {
        console.error("Error al cargar estadísticas: ", error.message);
        throw error;
    }
}

async function obtenerEstadisticasAdminBackend() {
    try {
        return await peticionBackend("/admin/stats", "GET");
    } catch (error) {
        console.error("Error al cargar estadísticas: ", error.message);
        throw error;
    }
}

async function obtenerUsuariosAdminBackend(filtros) {
    try {
        return await peticionBackend(`/admin/users${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar usuarios: ", error.message);
        throw error;
    }
}

async function actualizarUsuarioAdminBackend(id, cambios) {
    try {
        return await peticionBackend(`/admin/users/${encodeURIComponent(id)}`, "PATCH", cambios);
    } catch (error) {
        console.error("Error al actualizar el usuario: ", error.message);
        throw error;
    }
}

async function obtenerBlogsAdminBackend(filtros) {
    try {
        return await peticionBackend(`/admin/blogs${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar blogs: ", error.message);
        throw error;
    }
}

async function cambiarEstadoBlogAdminBackend(id, activo) {
    try {
        return await peticionBackend(`/admin/blogs/${encodeURIComponent(id)}/status`, "PATCH", { activo: activo });
    } catch (error) {
        console.error("Error al cambiar el estado del blog: ", error.message);
        throw error;
    }
}

async function obtenerPublicacionesAdminBackend(filtros) {
    try {
        return await peticionBackend(`/admin/posts${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar publicaciones: ", error.message);
        throw error;
    }
}

async function moderarPublicacionAdminBackend(id, ocultoPorAdmin) {
    try {
        return await peticionBackend(`/admin/posts/${encodeURIComponent(id)}/status`, "PATCH", { ocultoPorAdmin: ocultoPorAdmin });
    } catch (error) {
        console.error("Error al moderar la publicación: ", error.message);
        throw error;
    }
}

async function obtenerComentariosAdminBackend(filtros) {
    try {
        return await peticionBackend(`/admin/comments${armarConsulta(filtros)}`, "GET");
    } catch (error) {
        console.error("Error al cargar comentarios: ", error.message);
        throw error;
    }
}
