// Rutas de perfil de usuario · se montan en /api/users (ver app.js)

const express = require('express');

const router = express.Router();

const userController = require('../controllers/user.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

// Privada: editar mi perfil (RF-03). Sin token → 401.
router.put('/me', verificarToken, userController.actualizarMiPerfil);

// Pública: perfil de un autor (RF-03)
router.get('/:username', userController.obtenerPerfilPublico);

module.exports = router;
