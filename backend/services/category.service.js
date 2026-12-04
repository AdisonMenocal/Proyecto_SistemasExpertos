// Servicio de categorías · RF-17 · RN-12, RN-19
// Aquí van las reglas. El controlador solo recibe la petición, llama a estas funciones y responde.

const mongoose = require('mongoose');
const { Category, Post } = require('../models');
const AppError = require('../utils/AppError');
const { crearSlug } = require('../utils/slug');

// Categoría · CONTRATO.md §4.5
const categoriaPublica = (categoria) => ({
  id: String(categoria._id),
  nombre: categoria.nombre,
  slug: categoria.slug,
  descripcion: categoria.descripcion,
  activo: categoria.activo
});

// Orden alfabético en español: "Árboles" va antes que "Bases de datos" (sin collation iría al final)
const ORDEN_ESPANOL = { locale: 'es' };

// ------------------------------------------------------------------ ayudantes

// Revisa nombre y descripción (CONTRATO.md §5). Devuelve { campo: 'error' } (vacío si está bien).
// esNueva = true → el nombre es obligatorio (al crear).
const validarDatosCategoria = ({ nombre, descripcion }, esNueva) => {
  const campos = {};

  if (esNueva || nombre !== undefined) {
    if (typeof nombre !== 'string' || nombre.trim() === '') {
      campos.nombre = 'El nombre de la categoría es obligatorio';
    } else if (nombre.trim().length < 2 || nombre.trim().length > 40) {
      campos.nombre = 'El nombre de la categoría debe tener de 2 a 40 caracteres';
    } else if (crearSlug(nombre) === '') {
      campos.nombre = 'El nombre debe tener letras o números';
    }
  }

  if (descripcion !== undefined && descripcion !== null) {
    if (typeof descripcion !== 'string') {
      campos.descripcion = 'La descripción debe ser un texto';
    } else if (descripcion.trim().length > 300) {
      campos.descripcion = 'La descripción no puede pasar de 300 caracteres';
    }
  }

  return campos;
};

// RN-12: el slug sale del nombre normalizado, así «Tecnología» y «tecnologia» chocan.
// Si ya existe OTRA categoría con ese slug → 409 (y se avisa si está desactivada).
const revisarSlugLibre = async (slug, excluirId) => {
  const filtro = excluirId ? { slug, _id: { $ne: excluirId } } : { slug };
  const existente = await Category.findOne(filtro).select('activo');

  if (existente) {
    const mensaje = existente.activo
      ? 'Ya existe esa categoría'
      : 'Ya existe esa categoría, pero está desactivada. Puedes reactivarla';
    throw new AppError(409, 'CONFLICTO', mensaje, { nombre: 'Ya existe una categoría con ese nombre' });
  }
};

// Segunda barrera: dos peticiones al mismo tiempo → el índice único responde 11000
const traducirDuplicado = (error) => {
  if (error && error.code === 11000) {
    return new AppError(409, 'CONFLICTO', 'Ya existe esa categoría', { nombre: 'Ya existe una categoría con ese nombre' });
  }
  return error;
};

// 404 si no existe o si el id no tiene formato válido
const buscarCategoria = async (id) => {
  const categoria = mongoose.isValidObjectId(id) ? await Category.findById(id) : null;
  if (!categoria) {
    throw new AppError(404, 'NO_ENCONTRADO', 'Categoría no encontrada');
  }
  return categoria;
};

// ------------------------------------------------------------------ público
/**
 * GET /api/categories
 * Solo las activas, ordenadas por nombre. Sin paginación (son pocas).
 */
const listarCategoriasActivas = async () => {
  const categorias = await Category.find({ activo: true }).collation(ORDEN_ESPANOL).sort({ nombre: 1 });
  return categorias.map(categoriaPublica);
};

// ------------------------------------------------------------------ admin (RN-19)
/**
 * GET /api/admin/categories
 * Activas e inactivas, cada una con totalPublicaciones (artículos que la usan, en cualquier estado).
 */
const listarCategoriasAdmin = async () => {
  // Las dos consultas a la vez: las categorías y cuántas publicaciones tiene cada una
  const [categorias, conteos] = await Promise.all([
    Category.find().collation(ORDEN_ESPANOL).sort({ nombre: 1 }),
    Post.aggregate([
      { $match: { categoria: { $ne: null } } },
      { $group: { _id: '$categoria', total: { $sum: 1 } } }
    ])
  ]);

  // { idCategoria: total }
  const totalPorCategoria = {};
  for (const conteo of conteos) {
    totalPorCategoria[String(conteo._id)] = conteo.total;
  }

  return categorias.map((categoria) => ({
    ...categoriaPublica(categoria),
    totalPublicaciones: totalPorCategoria[String(categoria._id)] || 0
  }));
};

/**
 * POST /api/admin/categories · RN-12, RN-19
 * @param {object} datos req.body → { nombre, descripcion }
 */
const crearCategoria = async (datos) => {
  const { nombre, descripcion } = datos || {};

  // 1. Validar
  const campos = validarDatosCategoria({ nombre, descripcion }, true);
  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 2. Sin duplicados (RN-12)
  await revisarSlugLibre(crearSlug(nombre));

  // 3. Guardar (el modelo calcula el slug a partir del nombre)
  try {
    const categoria = await Category.create({
      nombre: nombre.trim(),
      descripcion: typeof descripcion === 'string' ? descripcion.trim() : ''
    });
    return categoriaPublica(categoria);
  } catch (error) {
    throw traducirDuplicado(error);
  }
};

/**
 * PUT /api/admin/categories/:id
 * Cambia nombre, descripcion y/o activo (los que vengan). Con activo: true se reactiva.
 * Si cambia el nombre, el slug se recalcula y se valida que no choque con otra.
 */
const editarCategoria = async (id, datos) => {
  // 1. Que exista
  const categoria = await buscarCategoria(id);

  // 2. Validar solo lo que vino
  const { nombre, descripcion, activo } = datos || {};
  const campos = validarDatosCategoria({ nombre, descripcion }, false);
  if (activo !== undefined && typeof activo !== 'boolean') {
    campos.activo = 'activo debe ser true o false';
  }
  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 3. Nuevo nombre → nuevo slug, sin chocar con otra categoría (RN-12)
  if (nombre !== undefined) {
    await revisarSlugLibre(crearSlug(nombre), categoria._id);
    categoria.nombre = nombre.trim(); // el modelo recalcula el slug al guardar
  }
  if (descripcion !== undefined) categoria.descripcion = descripcion === null ? '' : descripcion.trim();
  if (activo !== undefined) categoria.activo = activo;

  try {
    await categoria.save();
  } catch (error) {
    throw traducirDuplicado(error);
  }

  return categoriaPublica(categoria);
};

/**
 * DELETE /api/admin/categories/:id
 * NO borra: la marca inactiva para no romper los artículos que la usan.
 */
const desactivarCategoria = async (id) => {
  const categoria = await buscarCategoria(id);

  categoria.activo = false;
  await categoria.save();

  return categoriaPublica(categoria);
};

module.exports = {
  listarCategoriasActivas,
  listarCategoriasAdmin,
  crearCategoria,
  editarCategoria,
  desactivarCategoria
};
