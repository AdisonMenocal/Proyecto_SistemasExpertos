/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Ruta de métricas del autor (GET /api/me/stats).
 * Las métricas del administrador están en admin.routes.js.
 */

const express = require('express');
const router = express.Router();
const statsController = require('../controllers/stats.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.get('/me/stats', verificarToken, statsController.obtenerMisEstadisticas);

module.exports = router;
