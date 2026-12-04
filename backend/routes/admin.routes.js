// Rutas de administración · se montan en /api/admin (ver app.js)
//
// Todas las rutas de este archivo son SOLO para el admin. Como se monta en '/api/admin'
// (y no en '/api'), aquí sí se protege el archivo completo con router.use():
// sin token → 401 · con token de autor → 403. Así no se olvida en ninguna ruta.

const express = require('express');

const router = express.Router();

const categoryController = require('../controllers/category.controller');
const adminController = require('../controllers/admin.controller');
const statsController = require('../controllers/stats.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.use(verificarToken, permitirRoles('admin'));

// Categorías (RF-17, RN-12, RN-19)
router.get('/categories', categoryController.listarCategoriasAdmin);
router.post('/categories', categoryController.crearCategoria);
router.put('/categories/:id', categoryController.editarCategoria);
router.delete('/categories/:id', categoryController.desactivarCategoria); // solo pone activo: false

// Usuarios (RF-17, RN-16, RN-17)
router.get('/users', adminController.listarUsuarios);
router.patch('/users/:id', adminController.actualizarUsuario); // activar/desactivar o cambiar rol

// Métricas generales y blogs (RF-17)
router.get('/stats', statsController.obtenerEstadisticasGenerales);
router.get('/blogs', adminController.listarBlogs);
router.patch('/blogs/:id/status', adminController.cambiarEstadoBlog);

module.exports = router;
