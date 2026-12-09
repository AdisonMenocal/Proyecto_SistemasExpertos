/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Reglas de categorías: nombre normalizado y slug único, listado público
 * (solo activas) y CRUD del administrador con desactivación lógica.
 */

const mongoose = require('mongoose');
const Category = require('../models/Category');
const Post = require('../models/Post');
const AppError = require('../utils/AppError');
const { crearSlug } = require('../utils/slug');

const categoriaPublica = (categoria) => {
    return {
        id: String(categoria._id),
        nombre: categoria.nombre,
        slug: categoria.slug,
        descripcion: categoria.descripcion,
        activo: categoria.activo
    };
};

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

const listarCategoriasActivas = async () => {
    const categorias = await Category.find({ activo: true }).collation({ locale: 'es' }).sort({ nombre: 1 });

    return categorias.map((categoria) => categoriaPublica(categoria));
};

const listarCategoriasAdmin = async () => {
    const categorias = await Category.find().collation({ locale: 'es' }).sort({ nombre: 1 });

    const resultado = [];
    for (const categoria of categorias) {
        const totalPublicaciones = await Post.countDocuments({ categoria: categoria._id });

        const categoriaConTotal = categoriaPublica(categoria);
        categoriaConTotal.totalPublicaciones = totalPublicaciones;
        resultado.push(categoriaConTotal);
    }

    return resultado;
};

const crearCategoria = async (datosCategoria) => {
    const { nombre, descripcion } = datosCategoria || {};

    const campos = validarNombreYDescripcion(nombre, descripcion, true);
    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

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

    try {
        const categoria = await Category.create({ nombre: nombre.trim(), descripcion: descripcionLimpia });
        return categoriaPublica(categoria);
    } catch (error) {
        if (error && error.code === 11000) {
            throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría', { nombre: 'Ya existe una categoría con ese nombre' });
        }
        throw error;
    }
};

const editarCategoria = async (id, datosCategoria) => {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const categoria = await Category.findById(id);

    if (!categoria) {
        return null;
    }

    const { nombre, descripcion, activo } = datosCategoria || {};

    const campos = validarNombreYDescripcion(nombre, descripcion, false);
    if (activo !== undefined && typeof activo !== 'boolean') {
        campos.activo = 'activo debe ser true o false';
    }
    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    if (nombre !== undefined) {
        const slug = crearSlug(nombre);
        const existente = await Category.findOne({ slug: slug, _id: { $ne: categoria._id } }).select('activo');

        if (existente) {
            if (existente.activo) {
                throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría', { nombre: 'Ya existe una categoría con ese nombre' });
            }
            throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría, pero está desactivada. Puedes reactivarla', { nombre: 'Ya existe una categoría con ese nombre' });
        }

        categoria.nombre = nombre.trim();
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
        if (error && error.code === 11000) {
            throw new AppError(409, 'CONFLICTO', 'Ya existe esa categoría', { nombre: 'Ya existe una categoría con ese nombre' });
        }
        throw error;
    }

    return categoriaPublica(categoria);
};

const desactivarCategoria = async (id) => {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const categoria = await Category.findById(id);

    if (!categoria) {
        return null;
    }

    categoria.activo = false;
    await categoria.save();

    return categoriaPublica(categoria);
};

module.exports = { listarCategoriasActivas, listarCategoriasAdmin, crearCategoria, editarCategoria, desactivarCategoria };
