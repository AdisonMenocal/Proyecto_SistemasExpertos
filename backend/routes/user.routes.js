/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Rutas de perfil montadas en /api/users:
 * GET /:username (público) y PUT /me (privado).
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.put('/me', verificarToken, userController.actualizarMiPerfil);
router.get('/:username', userController.obtenerPerfilPublico);

module.exports = router;
