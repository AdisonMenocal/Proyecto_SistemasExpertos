/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Controlador de reacciones: total de «me gusta» de una publicación
 * y alternar el «me gusta» del usuario con sesión.
 */

const reactionService = require('../services/reaction.service');

const obtenerReacciones = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        const reacciones = await reactionService.obtenerReacciones(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: reacciones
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

const alternarMeGusta = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        const resultado = await reactionService.alternarMeGusta(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: resultado.mensaje,
            data: resultado.reacciones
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

module.exports = { obtenerReacciones, alternarMeGusta };
