// Controlador de categorías (lista pública y CRUD del admin)
// Solo recibe la petición, llama al servicio y responde.
// Si algo falla, next(error) se lo pasa al manejador central de errores.

const categoryService = require('../services/category.service');

// GET /api/categories → 200 (público, solo activas)
const listarCategoriasActivas = async (req, res, next) => {
  try {
    const categorias = await categoryService.listarCategoriasActivas();

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: categorias
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/categories → 200 (todas, con totalPublicaciones)
const listarCategoriasAdmin = async (req, res, next) => {
  try {
    const categorias = await categoryService.listarCategoriasAdmin();

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: categorias
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/categories → 201 «Categoría creada»
const crearCategoria = async (req, res, next) => {
  try {
    const categoria = await categoryService.crearCategoria(req.body);

    res.status(201).json({
      ok: true,
      mensaje: 'Categoría creada',
      data: categoria
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/categories/:id → 200 «Categoría actualizada»
const editarCategoria = async (req, res, next) => {
  try {
    const categoria = await categoryService.editarCategoria(req.params.id, req.body);

    res.status(200).json({
      ok: true,
      mensaje: 'Categoría actualizada',
      data: categoria
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/categories/:id → 200 «Categoría desactivada»
const desactivarCategoria = async (req, res, next) => {
  try {
    const categoria = await categoryService.desactivarCategoria(req.params.id);

    res.status(200).json({
      ok: true,
      mensaje: 'Categoría desactivada',
      data: categoria
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listarCategoriasActivas,
  listarCategoriasAdmin,
  crearCategoria,
  editarCategoria,
  desactivarCategoria
};
