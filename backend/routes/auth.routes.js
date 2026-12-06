// Rutas de autenticación · se montan en /api/auth (ver app.js)

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/register', authController.registroUsuario);                      // pública
router.post('/login', authController.iniciarSesion);                           // pública
router.get('/me', verificarToken, authController.obtenerUsuarioActual);        // privada (Bearer token)

module.exports = router;
