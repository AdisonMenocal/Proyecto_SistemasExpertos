// Controlador de métricas (dashboard del autor y panel del admin)
// Solo recibe la petición, llama al servicio y responde.
// Si algo falla, next(error) se lo pasa al manejador central de errores.

const statsService = require('../services/stats.service');

// GET /api/me/stats → 200
const obtenerMisEstadisticas = async (req, res, next) => {
  try {
    const estadisticas = await statsService.obtenerMisEstadisticas(req.usuario);

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: estadisticas
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/stats → 200
const obtenerEstadisticasGenerales = async (req, res, next) => {
  try {
    const estadisticas = await statsService.obtenerEstadisticasGenerales();

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: estadisticas
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { obtenerMisEstadisticas, obtenerEstadisticasGenerales };
