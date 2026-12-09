/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Controlador de administración: usuarios, blogs y moderación de
 * publicaciones. Recibe la petición, llama al servicio y responde.
 */

const adminService = require('../services/admin.service');

const listarUsuarios = async (req, res, next) => {
    try {
        const consulta = req.query;
        const resultado = await adminService.listarUsuarios(consulta);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.usuarios,
            paginacion: resultado.paginacion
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

const actualizarUsuario = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosUsuario = req.body;
        const admin = req.usuario;
        const usuario = await adminService.actualizarUsuario(id, datosUsuario, admin);

        if (!usuario) {
            return res.status(404).json({
                ok: false,
                error: { codigo: 'NO_ENCONTRADO', mensaje: 'Usuario no encontrado' }
            });
        }

        res.status(200).json({
            ok: true,
            mensaje: 'Usuario actualizado',
            data: usuario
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

const listarBlogs = async (req, res, next) => {
    try {
        const consulta = req.query;
        const resultado = await adminService.listarBlogs(consulta);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.blogs,
            paginacion: resultado.paginacion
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

const cambiarEstadoBlog = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosBlog = req.body;
        const blog = await adminService.cambiarEstadoBlog(id, datosBlog);

        if (!blog) {
            return res.status(404).json({
                ok: false,
                error: { codigo: 'NO_ENCONTRADO', mensaje: 'Blog no encontrado' }
            });
        }

        res.status(200).json({
            ok: true,
            mensaje: 'Estado del blog actualizado',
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

const listarPublicaciones = async (req, res, next) => {
    try {
        const consulta = req.query;
        const resultado = await adminService.listarPublicaciones(consulta);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.publicaciones,
            paginacion: resultado.paginacion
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

const moderarPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosModeracion = req.body;
        const publicacion = await adminService.moderarPublicacion(id, datosModeracion);

        if (!publicacion) {
            return res.status(404).json({
                ok: false,
                error: { codigo: 'NO_ENCONTRADO', mensaje: 'Publicación no encontrada' }
            });
        }

        let mensaje = 'Publicación visible de nuevo';
        if (publicacion.ocultoPorAdmin) {
            mensaje = 'Publicación ocultada';
        }

        res.status(200).json({
            ok: true,
            mensaje: mensaje,
            data: publicacion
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

module.exports = { listarUsuarios, actualizarUsuario, listarBlogs, cambiarEstadoBlog, listarPublicaciones, moderarPublicacion };
