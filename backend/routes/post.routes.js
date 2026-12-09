/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Rutas de publicaciones montadas en /api: crear, editar, publicar,
 * archivar, mis publicaciones, listado y detalle públicos.
 */

const express = require('express');
const router = express.Router();
const postController = require('../controllers/post.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/posts', verificarToken, postController.crearBorrador);
router.put('/posts/:id', verificarToken, postController.editarPublicacion);
router.patch('/posts/:id/publish', verificarToken, postController.cambiarPublicacion);
router.delete('/posts/:id', verificarToken, postController.archivarPublicacion);
router.get('/posts', postController.listarPublicaciones);
router.get('/posts/:slug', postController.obtenerPublicacionPublica);
router.get('/me/posts', verificarToken, postController.listarMisPublicaciones);
router.get('/me/posts/:id', verificarToken, postController.obtenerMiPublicacion);

module.exports = router;
