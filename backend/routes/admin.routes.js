// Rutas de administración · se montan en /api/admin (ver app.js)
//
// Todas las rutas de este archivo son SOLO para el admin. Como se monta en '/api/admin'
// (y no en '/api'), aquí sí se protege el archivo completo con router.use():
// sin token → 401 · con token de autor → 403. Así no se olvida en ninguna ruta.

const express = require('express');

const router = express.Router();

const categoryController = require('../controllers/category.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.use(verificarToken, permitirRoles('admin'));

// Categorías (RF-17, RN-12, RN-19)
router.get('/categories', categoryController.listarCategoriasAdmin);
router.post('/categories', categoryController.crearCategoria);
router.put('/categories/:id', categoryController.editarCategoria);
router.delete('/categories/:id', categoryController.desactivarCategoria); // solo pone activo: false

module.exports = router;
