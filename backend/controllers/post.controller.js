/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Controlador de publicaciones: crear, editar, publicar/despublicar,
 * archivar, mis publicaciones, listado y detalle públicos.
 */

const postService = require('../services/post.service');

const crearBorrador = async (req, res, next) => {
    try {
        const datosPublicacion = req.body;
        const usuario = req.usuario;
        const publicacion = await postService.crearBorrador(datosPublicacion, usuario);

        res.status(201).json({
            ok: true,
            mensaje: 'Borrador guardado',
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

const editarPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosPublicacion = req.body;
        const usuario = req.usuario;
        const publicacion = await postService.editarPublicacion(id, datosPublicacion, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Publicación actualizada',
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

const listarMisPublicaciones = async (req, res, next) => {
    try {
        const consulta = req.query;
        const usuario = req.usuario;
        const resultado = await postService.listarMisPublicaciones(consulta, usuario);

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

const obtenerMiPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        const publicacion = await postService.obtenerMiPublicacion(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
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

const cambiarPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosPublicar = req.body;
        const usuario = req.usuario;
        const resultado = await postService.cambiarPublicacion(id, datosPublicar, usuario);

        res.status(200).json({
            ok: true,
            mensaje: resultado.mensaje,
            data: resultado.publicacion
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

const archivarPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        const publicacion = await postService.archivarPublicacion(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Publicación archivada',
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

const listarPublicaciones = async (req, res, next) => {
    try {
        const consulta = req.query;
        const resultado = await postService.listarPublicaciones(consulta);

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

const obtenerPublicacionPublica = async (req, res, next) => {
    try {
        const slug = req.params.slug;
        const publicacion = await postService.obtenerPublicacionPublica(slug);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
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

module.exports = {
    crearBorrador,
    editarPublicacion,
    listarMisPublicaciones,
    obtenerMiPublicacion,
    cambiarPublicacion,
    archivarPublicacion,
    listarPublicaciones,
    obtenerPublicacionPublica
};
