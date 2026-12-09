/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Controlador de categorías: listado público y CRUD del administrador
 * (crear, editar y desactivar).
 */

const categoryService = require('../services/category.service');

const listarCategoriasActivas = async (req, res, next) => {
    try {
        const categorias = await categoryService.listarCategoriasActivas();

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: categorias
        });
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

const listarCategoriasAdmin = async (req, res, next) => {
    try {
        const categorias = await categoryService.listarCategoriasAdmin();

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: categorias
        });
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

const crearCategoria = async (req, res, next) => {
    try {
        const datosCategoria = req.body;
        const categoria = await categoryService.crearCategoria(datosCategoria);

        res.status(201).json({
            ok: true,
            mensaje: 'Categoría creada',
            data: categoria
        });
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

const editarCategoria = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosCategoria = req.body;
        const categoria = await categoryService.editarCategoria(id, datosCategoria);

        if (!categoria) {
            return res.status(404).json({
                ok: false,
                error: { codigo: 'NO_ENCONTRADO', mensaje: 'Categoría no encontrada' }
            });
        }

        res.status(200).json({
            ok: true,
            mensaje: 'Categoría actualizada',
            data: categoria
        });
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

const desactivarCategoria = async (req, res, next) => {
    try {
        const id = req.params.id;
        const categoria = await categoryService.desactivarCategoria(id);

        if (!categoria) {
            return res.status(404).json({
                ok: false,
                error: { codigo: 'NO_ENCONTRADO', mensaje: 'Categoría no encontrada' }
            });
        }

        res.status(200).json({
            ok: true,
            mensaje: 'Categoría desactivada',
            data: categoria
        });
    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

module.exports = { listarCategoriasActivas, listarCategoriasAdmin, crearCategoria, editarCategoria, desactivarCategoria };
