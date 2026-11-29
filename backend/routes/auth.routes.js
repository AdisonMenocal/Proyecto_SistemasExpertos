// Rutas de autenticación · se montan en /api/auth (ver app.js)

const express = require('express');

const router = express.Router();

const authController = require('../controllers/auth.controller');

// Pública: crear cuenta
router.post('/register', authController.registroUsuario);

module.exports = router;
