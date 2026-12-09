/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Rutas de «me gusta» montadas en /api: GET (pública, con sesión
 * opcional) y POST (alterna) en /posts/:id/reactions.
 */

const express = require('express');
const router = express.Router();
const reactionController = require('../controllers/reaction.controller');
const { verificarToken, tokenOpcional } = require('../middlewares/auth.middleware');

router.get('/posts/:id/reactions', tokenOpcional, reactionController.obtenerReacciones);
router.post('/posts/:id/reactions', verificarToken, reactionController.alternarMeGusta);

module.exports = router;
