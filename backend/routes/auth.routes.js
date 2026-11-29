// Rutas de autenticación · se montan en /api/auth (ver app.js)

const express = require('express');

const router = express.Router();

const authController = require('../controllers/auth.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

// Públicas
router.post('/register', authController.registroUsuario);
router.post('/login', authController.iniciarSesion);

// Protegida: necesita "Authorization: Bearer <token>"
router.get('/me', verificarToken, authController.obtenerUsuarioActual);

module.exports = router;
