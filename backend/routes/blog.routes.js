/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Rutas de blogs montadas en /api: POST /blogs, GET /me/blog,
 * PUT /blogs/:id y GET /blogs/:slug.
 */

const express = require('express');
const router = express.Router();
const blogController = require('../controllers/blog.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/blogs', verificarToken, blogController.crearBlog);
router.get('/me/blog', verificarToken, blogController.obtenerMiBlog);
router.put('/blogs/:id', verificarToken, blogController.editarBlog);
router.get('/blogs/:slug', blogController.obtenerBlogPublico);

module.exports = router;
