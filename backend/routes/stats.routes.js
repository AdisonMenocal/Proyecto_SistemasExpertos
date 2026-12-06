// Rutas de métricas del autor · se montan en /api (ver app.js)
// Las del admin (/api/admin/stats) están en admin.routes.js
// Como este archivo se monta en '/api', verificarToken va EN CADA RUTA (regla del equipo)

const express = require('express');
const router = express.Router();
const statsController = require('../controllers/stats.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/me/stats', verificarToken, statsController.obtenerMisEstadisticas);

module.exports = router;
