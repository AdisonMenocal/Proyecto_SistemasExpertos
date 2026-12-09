/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Controlador de métricas: resumen del autor (/api/me/stats) y
 * métricas generales del administrador (/api/admin/stats).
 */

const statsService = require('../services/stats.service');

const obtenerMisEstadisticas = async (req, res, next) => {
    try {
        const usuario = req.usuario;
        const estadisticas = await statsService.obtenerMisEstadisticas(usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: estadisticas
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

const obtenerEstadisticasGenerales = async (req, res, next) => {
    try {
        const estadisticas = await statsService.obtenerEstadisticasGenerales();

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: estadisticas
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

module.exports = { obtenerMisEstadisticas, obtenerEstadisticasGenerales };
