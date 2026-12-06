// Rutas de comentarios · se montan en /api (ver app.js)
// Como este archivo se monta en '/api', verificarToken va EN CADA RUTA (regla del equipo)

const express = require('express');
const router = express.Router();
const commentController = require('../controllers/comment.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.get('/posts/:id/comments', commentController.listarComentariosPublicos);                 // pública (RF-15)
router.post('/posts/:id/comments', verificarToken, commentController.crearComentario);          // privada (RN-14)
router.patch('/comments/:id/status', verificarToken, commentController.moderarComentario);      // autor del artículo o admin (RN-15)
router.delete('/comments/:id', verificarToken, commentController.borrarComentario);             // solo quien lo escribió (RN-15)
router.get('/me/comments', verificarToken, commentController.listarMisComentarios);             // privada

// ruta de I4: admin.routes.js (I3) ya protege /api/admin/*, aquí se repite para que se proteja sola
router.get('/admin/comments', verificarToken, permitirRoles('admin'), commentController.listarComentariosAdmin);   // solo admin

module.exports = router;
