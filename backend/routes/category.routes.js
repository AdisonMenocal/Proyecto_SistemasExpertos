/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Ruta pública de categorías activas (GET /api/categories).
 * Las del administrador están en admin.routes.js.
 */

const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');

router.get('/categories', categoryController.listarCategoriasActivas);

module.exports = router;
