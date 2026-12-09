/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Rutas de autenticación montadas en /api/auth:
 * registro, inicio de sesión y usuario actual.
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/register', authController.registroUsuario);
router.post('/login', authController.iniciarSesion);
router.get('/me', verificarToken, authController.obtenerUsuarioActual);

module.exports = router;
