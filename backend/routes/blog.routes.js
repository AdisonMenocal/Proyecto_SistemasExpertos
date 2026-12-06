// Rutas de blogs · se montan en /api (ver app.js)
// Como este archivo se monta en '/api', verificarToken va EN CADA RUTA (regla del equipo)

const express = require('express');
const router = express.Router();
const blogController = require('../controllers/blog.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/blogs', verificarToken, blogController.crearBlog);           // privada (RN-02, RN-03)
router.get('/me/blog', verificarToken, blogController.obtenerMiBlog);      // privada
router.put('/blogs/:id', verificarToken, blogController.editarBlog);       // solo el dueño (RN-06 → 403)
router.get('/blogs/:slug', blogController.obtenerBlogPublico);             // pública

module.exports = router;
