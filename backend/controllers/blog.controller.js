// Controlador de blogs: recibe la petición, llama al servicio y responde

const blogService = require('../services/blog.service');

// POST /api/blogs
const crearBlog = async (req, res, next) => {
    try {
        const datosBlog = req.body;
        const usuario = req.usuario;   // el dueño sale de la sesión
        const blog = await blogService.crearBlog(datosBlog, usuario);

        res.status(201).json({
            ok: true,
            mensaje: 'Blog creado',
            data: blog
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// GET /api/me/blog (data: null si todavía no tiene blog; no es error)
const obtenerMiBlog = async (req, res, next) => {
    try {
        const usuario = req.usuario;
        const blog = await blogService.obtenerMiBlog(usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: blog
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// PUT /api/blogs/:id
const editarBlog = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosBlog = req.body;
        const usuario = req.usuario;
        const blog = await blogService.editarBlog(id, datosBlog, usuario);

        if (!blog) {
            return res.status(404).json({
                ok: false,
                error: { codigo: 'NO_ENCONTRADO', mensaje: 'Blog no encontrado' }
            });
        }

        res.status(200).json({
            ok: true,
            mensaje: 'Blog actualizado',
            data: blog
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// GET /api/blogs/:slug (pública)
const obtenerBlogPublico = async (req, res, next) => {
    try {
        const slug = req.params.slug;
        const blog = await blogService.obtenerBlogPublico(slug);

        if (!blog) {
            return res.status(404).json({
                ok: false,
                error: { codigo: 'NO_ENCONTRADO', mensaje: 'Blog no encontrado' }
            });
        }

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: blog
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

module.exports = { crearBlog, obtenerMiBlog, editarBlog, obtenerBlogPublico };
