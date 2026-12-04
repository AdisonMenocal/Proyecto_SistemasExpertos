// Rutas de métricas del autor · se montan en /api (ver app.js)
// Las métricas generales del admin (/api/admin/stats) están en admin.routes.js.
// REGLA del equipo: como este archivo se monta en '/api', el middleware va EN CADA RUTA.

const express = require('express');

const router = express.Router();

const statsController = require('../controllers/stats.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

// Privada: números del dashboard del autor (RF-06)
router.get('/me/stats', verificarToken, statsController.obtenerMisEstadisticas);

module.exports = router;
