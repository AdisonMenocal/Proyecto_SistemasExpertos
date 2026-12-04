// Rutas de blogs · se montan en /api (ver app.js)
// REGLA del equipo: como este archivo se monta en '/api', el middleware de autenticación
// va EN CADA RUTA (nunca router.use(verificarToken)), para no bloquear rutas públicas.

const express = require('express');

const router = express.Router();

const blogController = require('../controllers/blog.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

// Privadas (sin token → 401)
router.post('/blogs', verificarToken, blogController.crearBlog); // RF-04, RN-02, RN-03
router.get('/me/blog', verificarToken, blogController.obtenerMiBlog);

// Propietario: la propiedad se revisa en el servicio → 403 (RN-06)
router.put('/blogs/:id', verificarToken, blogController.editarBlog);

// Pública
router.get('/blogs/:slug', blogController.obtenerBlogPublico); // RF-05

module.exports = router;
