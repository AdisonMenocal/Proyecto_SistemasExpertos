// Rutas de perfil de usuario · se montan en /api/users (ver app.js)

const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.put('/me', verificarToken, userController.actualizarMiPerfil);   // privada (sin token → 401)
router.get('/:username', userController.obtenerPerfilPublico);          // pública

module.exports = router;
