// Rutas públicas de categorías · se montan en /api (ver app.js)
// Las rutas del admin (/api/admin/categories) están en admin.routes.js.

const express = require('express');

const router = express.Router();

const categoryController = require('../controllers/category.controller');

// Pública: categorías activas (filtros, inicio y selector del editor)
router.get('/categories', categoryController.listarCategoriasActivas);

module.exports = router;
