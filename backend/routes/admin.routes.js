/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Rutas del administrador montadas en /api/admin: categorías, usuarios,
 * métricas, blogs y moderación de publicaciones (todas solo para admin).
 */

const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const adminController = require('../controllers/admin.controller');
const statsController = require('../controllers/stats.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.use(verificarToken, permitirRoles('admin'));

router.get('/categories', categoryController.listarCategoriasAdmin);
router.post('/categories', categoryController.crearCategoria);
router.put('/categories/:id', categoryController.editarCategoria);
router.delete('/categories/:id', categoryController.desactivarCategoria);

router.get('/users', adminController.listarUsuarios);
router.patch('/users/:id', adminController.actualizarUsuario);

router.get('/stats', statsController.obtenerEstadisticasGenerales);
router.get('/blogs', adminController.listarBlogs);
router.patch('/blogs/:id/status', adminController.cambiarEstadoBlog);

router.get('/posts', adminController.listarPublicaciones);
router.patch('/posts/:id/status', adminController.moderarPublicacion);

module.exports = router;
