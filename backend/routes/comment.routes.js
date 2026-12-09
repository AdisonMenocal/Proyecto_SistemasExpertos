/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Rutas de comentarios montadas en /api: públicos de un artículo, crear,
 * moderar, borrar, mis comentarios y listado del administrador.
 */

const express = require('express');
const router = express.Router();
const commentController = require('../controllers/comment.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.get('/posts/:id/comments', commentController.listarComentariosPublicos);
router.post('/posts/:id/comments', verificarToken, commentController.crearComentario);
router.patch('/comments/:id/status', verificarToken, commentController.moderarComentario);
router.delete('/comments/:id', verificarToken, commentController.borrarComentario);
router.get('/me/comments', verificarToken, commentController.listarMisComentarios);

router.get('/admin/comments', verificarToken, permitirRoles('admin'), commentController.listarComentariosAdmin);

module.exports = router;
