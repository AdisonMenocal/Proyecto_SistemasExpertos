// Rutas de publicaciones · se montan en /api (ver app.js)
// Como este archivo se monta en '/api', verificarToken va EN CADA RUTA (regla del equipo)

const express = require('express');
const router = express.Router();
const postController = require('../controllers/post.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/posts', verificarToken, postController.crearBorrador);                      // privada (RF-07, RF-08)
router.put('/posts/:id', verificarToken, postController.editarPublicacion);               // solo el dueño (RF-10, RN-05, RN-06 → 403)
router.patch('/posts/:id/publish', verificarToken, postController.cambiarPublicacion);    // solo el dueño (RF-09, RN-09, RN-10)
router.delete('/posts/:id', verificarToken, postController.archivarPublicacion);          // solo el dueño (RF-11, RN-11)
router.get('/posts', postController.listarPublicaciones);                                 // pública (RF-05, RF-12, RF-13)
router.get('/posts/:slug', postController.obtenerPublicacionPublica);                     // pública (RF-14, RN-07, RN-08, RN-18)
router.get('/me/posts', verificarToken, postController.listarMisPublicaciones);           // privada: panel del autor
router.get('/me/posts/:id', verificarToken, postController.obtenerMiPublicacion);         // solo el dueño: editor

module.exports = router;
