// Rutas de administración · se montan en /api/admin (ver app.js)
// Todas son SOLO para el admin. Como se monta en '/api/admin' (no en '/api'),
// aquí sí se protege el archivo completo: sin token → 401 · token de autor → 403

const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const adminController = require('../controllers/admin.controller');
const statsController = require('../controllers/stats.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.use(verificarToken, permitirRoles('admin'));

// categorías (RN-12, RN-19)
router.get('/categories', categoryController.listarCategoriasAdmin);
router.post('/categories', categoryController.crearCategoria);
router.put('/categories/:id', categoryController.editarCategoria);
router.delete('/categories/:id', categoryController.desactivarCategoria);   // solo pone activo: false

// usuarios (RN-16, RN-17)
router.get('/users', adminController.listarUsuarios);
router.patch('/users/:id', adminController.actualizarUsuario);

// métricas generales y blogs
router.get('/stats', statsController.obtenerEstadisticasGenerales);
router.get('/blogs', adminController.listarBlogs);
router.patch('/blogs/:id/status', adminController.cambiarEstadoBlog);

// moderación de publicaciones (RN-18)
router.get('/posts', adminController.listarPublicaciones);
router.patch('/posts/:id/status', adminController.moderarPublicacion);   // solo cambia ocultoPorAdmin

module.exports = router;
