// Rutas públicas de categorías · se montan en /api (ver app.js)
// Las del admin (/api/admin/categories) están en admin.routes.js

const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');

router.get('/categories', categoryController.listarCategoriasActivas);   // pública: solo activas

module.exports = router;
