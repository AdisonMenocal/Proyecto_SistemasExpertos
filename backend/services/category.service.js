// Servicio de categorías · RF-17 · RN-12, RN-19

const mongoose = require('mongoose');
const Category = require('../models/Category');
const Post = require('../models/Post');
const AppError = require('../utils/AppError');
const { crearSlug } = require('../utils/slug');

// datos de una categoría (CONTRATO.md §4.5)
const categoriaPublica = (categoria) => {
    return {
        id: String(categoria._id),
        nombre: categoria.nombre,
        slug: categoria.slug,
        descripcion: categoria.descripcion,
        activo: categoria.activo
    };
};

// revisa nombre y descripción (se usa igual al crear y al editar)
// esNueva = true → el nombre es obligatorio
const validarNombreYDescripcion = (nombre, descripcion, esNueva) => {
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

// GET /api/categories · solo las activas, ordenadas por nombre (sin paginación)
const listarCategoriasActivas = async () => {
    //collation 'es': "Árboles" va antes que "Bases de datos" (sin esto la Á iría al final)
    const categorias = await Category.find({ activo: true }).collation({ locale: 'es' }).sort({ nombre: 1 });

    return categorias.map((categoria) => categoriaPublica(categoria));
};

// GET /api/admin/categories · activas e inactivas, con cuántas publicaciones usan cada una
const listarCategoriasAdmin = async () => {
    //consulta a la base de datos
    const categorias = await Category.find().collation({ locale: 'es' }).sort({ nombre: 1 });

    //contar las publicaciones (en cualquier estado) de cada categoría
    const resultado = [];
    for (const categoria of categorias) {
        const totalPublicaciones = await Post.countDocuments({ categoria: categoria._id });

        //la categoría del contrato (§4.5) + su total, al final (mismo orden de llaves que antes)
        const categoriaConTotal = categoriaPublica(categoria);
        categoriaConTotal.totalPublicaciones = totalPublicaciones;
        resultado.push(categoriaConTotal);
    }

    return resultado;
};

// POST /api/admin/categories · { nombre, descripcion } (RN-12, RN-19)
const crearCategoria = async (datosCategoria) => {
    //destructuracion de objetos
    const { nombre, descripcion } = datosCategoria || {};

    //validaciones
    const campos = validarNombreYDescripcion(nombre, descripcion, true);
    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    //RN-12: el slug sale del nombre, así «Tecnología» y «tecnologia» chocan
    const slug = crearSlug(nombre);
    const existente = await Category.findOne({ slug: slug }).select('activo');

    if (existente) {
        if (existente.activo) {
            throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría', { nombre: 'Ya existe una categoría con ese nombre' });
        }
        throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría, pero está desactivada. Puedes reactivarla', { nombre: 'Ya existe una categoría con ese nombre' });
    }

    let descripcionLimpia = '';
    if (typeof descripcion === 'string') {
        descripcionLimpia = descripcion.trim();
    }

    //guardar (el modelo calcula el slug a partir del nombre)
    try {
        const categoria = await Category.create({ nombre: nombre.trim(), descripcion: descripcionLimpia });
        return categoriaPublica(categoria);
    } catch (error) {
        //dos peticiones iguales al mismo tiempo: el índice único responde 11000
        if (error && error.code === 11000) {
            throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría', { nombre: 'Ya existe una categoría con ese nombre' });
        }
        throw error;
    }
};

// PUT /api/admin/categories/:id · { nombre, descripcion, activo } (con activo: true se reactiva)
const editarCategoria = async (id, datosCategoria) => {
    //si el id no es válido o no existe, el controlador responde 404 (como en clase)
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    //consulta a la base de datos
    const categoria = await Category.findById(id);

    if (!categoria) {
        return null;
    }

    //destructuracion de objetos
    const { nombre, descripcion, activo } = datosCategoria || {};

    //validaciones: solo de lo que vino
    const campos = validarNombreYDescripcion(nombre, descripcion, false);
    if (activo !== undefined && typeof activo !== 'boolean') {
        campos.activo = 'activo debe ser true o false';
    }
    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    //nuevo nombre → nuevo slug, sin chocar con OTRA categoría (RN-12)
    if (nombre !== undefined) {
        const slug = crearSlug(nombre);
        const existente = await Category.findOne({ slug: slug, _id: { $ne: categoria._id } }).select('activo');

        if (existente) {
            if (existente.activo) {
                throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría', { nombre: 'Ya existe una categoría con ese nombre' });
            }
            throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría, pero está desactivada. Puedes reactivarla', { nombre: 'Ya existe una categoría con ese nombre' });
        }

        categoria.nombre = nombre.trim();   // el modelo recalcula el slug al guardar
    }
    if (descripcion !== undefined) {
        categoria.descripcion = descripcion === null ? '' : descripcion.trim();
    }
    if (activo !== undefined) {
        categoria.activo = activo;
    }

    try {
        await categoria.save();
    } catch (error) {
        //dos peticiones iguales al mismo tiempo: el índice único responde 11000
        if (error && error.code === 11000) {
            throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría', { nombre: 'Ya existe una categoría con ese nombre' });
        }
        throw error;
    }

    return categoriaPublica(categoria);
};

// DELETE /api/admin/categories/:id · NO borra: la marca inactiva para no romper los artículos que la usan
const desactivarCategoria = async (id) => {
    //si el id no es válido o no existe, el controlador responde 404 (como en clase)
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    //consulta a la base de datos
    const categoria = await Category.findById(id);

    if (!categoria) {
        return null;
    }

    categoria.activo = false;
    await categoria.save();

    return categoriaPublica(categoria);
};

module.exports = { listarCategoriasActivas, listarCategoriasAdmin, crearCategoria, editarCategoria, desactivarCategoria };
