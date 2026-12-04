// Rutas de comentarios · se montan en /api (ver app.js)
// REGLA del equipo: como este archivo se monta en '/api', el middleware de autenticación
// va EN CADA RUTA (nunca router.use(verificarToken)), para no bloquear rutas públicas.

const express = require('express');

const router = express.Router();

const commentController = require('../controllers/comment.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');
const asyncHandler = require('../utils/asyncHandler');

// Pública: comentarios visibles de un artículo publicado (RF-15)
router.get('/posts/:id/comments', asyncHandler(commentController.listarComentariosPublicos));

// Privadas (sin token → 401)
router.post('/posts/:id/comments', verificarToken, asyncHandler(commentController.crearComentario)); // RN-14
router.patch('/comments/:id/status', verificarToken, asyncHandler(commentController.moderarComentario)); // RN-15
router.delete('/comments/:id', verificarToken, asyncHandler(commentController.borrarComentario)); // RN-15
router.get('/me/comments', verificarToken, asyncHandler(commentController.listarMisComentarios));

// Admin. Va aquí (y no en admin.routes.js de I3) porque es una ruta de I4.
// admin.routes.js se monta antes en /api/admin y ya exige token de admin para todo /api/admin/*;
// aquí se repite para que esta ruta esté protegida por sí sola.
router.get(
  '/admin/comments',
  verificarToken,
  permitirRoles('admin'),
  asyncHandler(commentController.listarComentariosAdmin)
);

module.exports = router;
