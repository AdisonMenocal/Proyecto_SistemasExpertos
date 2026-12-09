/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Controlador de comentarios: listar, crear, ocultar/mostrar, borrar,
 * mis comentarios y listado del administrador.
 */

const commentService = require('../services/comment.service');

const listarComentariosPublicos = async (req, res, next) => {
    try {
        const id = req.params.id;
        const consulta = req.query;
        const resultado = await commentService.listarComentariosPublicos(id, consulta);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.comentarios,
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

const crearComentario = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosComentario = req.body;
        const usuario = req.usuario;
        const comentario = await commentService.crearComentario(id, datosComentario, usuario);

        res.status(201).json({
            ok: true,
            mensaje: 'Comentario publicado',
            data: comentario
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

const moderarComentario = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosEstado = req.body;
        const usuario = req.usuario;
        const resultado = await commentService.moderarComentario(id, datosEstado, usuario);

        res.status(200).json({
            ok: true,
            mensaje: resultado.mensaje,
            data: resultado.comentario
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

const borrarComentario = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        await commentService.borrarComentario(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Comentario eliminado',
            data: null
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

const listarMisComentarios = async (req, res, next) => {
    try {
        const consulta = req.query;
        const usuario = req.usuario;
        const resultado = await commentService.listarMisComentarios(consulta, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.comentarios,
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

const listarComentariosAdmin = async (req, res, next) => {
    try {
        const consulta = req.query;
        const resultado = await commentService.listarComentariosAdmin(consulta);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.comentarios,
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

module.exports = {
    listarComentariosPublicos,
    crearComentario,
    moderarComentario,
    borrarComentario,
    listarMisComentarios,
    listarComentariosAdmin
};
