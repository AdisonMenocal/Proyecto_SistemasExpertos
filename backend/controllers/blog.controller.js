/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Controlador de blogs: crear, ver mi blog, editar y ver el blog
 * público por su slug.
 */

const blogService = require('../services/blog.service');

const crearBlog = async (req, res, next) => {
    try {
        const datosBlog = req.body;
        const usuario = req.usuario;
        const blog = await blogService.crearBlog(datosBlog, usuario);

        res.status(201).json({
            ok: true,
            mensaje: 'Blog creado',
            data: blog
        });
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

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
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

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
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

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
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

module.exports = { crearBlog, obtenerMiBlog, editarBlog, obtenerBlogPublico };
