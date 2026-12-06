// Rutas de reacciones «me gusta» · se montan en /api (ver app.js)
// Como este archivo se monta en '/api', el middleware va EN CADA RUTA (regla del equipo)

const express = require('express');
const router = express.Router();
const reactionController = require('../controllers/reaction.controller');
const { verificarToken, tokenOpcional } = require('../middlewares/auth.middleware');

router.get('/posts/:id/reactions', tokenOpcional, reactionController.obtenerReacciones);    // pública; con sesión dice si YO di me gusta (RF-16)
router.post('/posts/:id/reactions', verificarToken, reactionController.alternarMeGusta);   // privada: alterna (RN-13, RN-14)

module.exports = router;
