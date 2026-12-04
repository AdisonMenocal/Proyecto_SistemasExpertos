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

// Propietario: la propiedad se revisa en el servicio → 403 (RN-06)
router.put('/posts/:id', verificarToken, asyncHandler(postController.editarPublicacion)); // RF-10, RN-05
router.patch('/posts/:id/publish', verificarToken, asyncHandler(postController.cambiarPublicacion)); // RF-09, RN-09, RN-10
router.delete('/posts/:id', verificarToken, asyncHandler(postController.archivarPublicacion)); // RF-11, RN-11

// Públicas (sin token). Solo artículos publicados y visibles (RN-07, RN-08, RN-18).
router.get('/posts', asyncHandler(postController.listarPublicaciones)); // RF-05, RF-12, RF-13
router.get('/posts/:slug', asyncHandler(postController.obtenerPublicacionPublica)); // RF-14

// Privadas: mis publicaciones (panel del autor y editor)
router.get('/me/posts', verificarToken, asyncHandler(postController.listarMisPublicaciones));
router.get('/me/posts/:id', verificarToken, asyncHandler(postController.obtenerMiPublicacion));

module.exports = router;
