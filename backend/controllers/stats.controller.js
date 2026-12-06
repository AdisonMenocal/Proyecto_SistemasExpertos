// Controlador de métricas: recibe la petición, llama al servicio y responde

const statsService = require('../services/stats.service');

// GET /api/me/stats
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

// GET /api/admin/stats
const obtenerEstadisticasGenerales = async (req, res, next) => {
    try {
        const estadisticas = await statsService.obtenerEstadisticasGenerales();

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: estadisticas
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

module.exports = { obtenerMisEstadisticas, obtenerEstadisticasGenerales };
