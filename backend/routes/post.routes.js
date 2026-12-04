// Rutas de publicaciones · se montan en /api (ver app.js)
// REGLA del equipo: como este archivo se monta en '/api', el middleware de autenticación
// va EN CADA RUTA (nunca router.use(verificarToken)), para no bloquear rutas públicas.

const express = require('express');

const router = express.Router();

const postController = require('../controllers/post.controller');
const { verificarToken } = require('../middlewares/auth.middleware');
const asyncHandler = require('../utils/asyncHandler');

// Privada: crear borrador (RF-07, RF-08). Sin token → 401.
router.post('/posts', verificarToken, asyncHandler(postController.crearBorrador));

// Propietario: editar (RF-10, RN-05, RN-06). La propiedad se revisa en el servicio → 403.
router.put('/posts/:id', verificarToken, asyncHandler(postController.editarPublicacion));

// Privadas: mis publicaciones (panel del autor y editor)
router.get('/me/posts', verificarToken, asyncHandler(postController.listarMisPublicaciones));
router.get('/me/posts/:id', verificarToken, asyncHandler(postController.obtenerMiPublicacion));

module.exports = router;
