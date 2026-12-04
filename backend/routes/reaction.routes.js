// Rutas de reacciones «me gusta» · se montan en /api (ver app.js)
// REGLA del equipo: el middleware de autenticación va EN CADA RUTA.

const express = require('express');

const router = express.Router();

const reactionController = require('../controllers/reaction.controller');
const { verificarToken, tokenOpcional } = require('../middlewares/auth.middleware');
const asyncHandler = require('../utils/asyncHandler');

// Pública con sesión opcional: si hay token, dice si YO ya di «me gusta» (RF-16)
router.get('/posts/:id/reactions', tokenOpcional, asyncHandler(reactionController.obtenerReacciones));

// Privada: alterna el «me gusta» (RN-13, RN-14). Sin token → 401.
router.post('/posts/:id/reactions', verificarToken, asyncHandler(reactionController.alternarMeGusta));

module.exports = router;
