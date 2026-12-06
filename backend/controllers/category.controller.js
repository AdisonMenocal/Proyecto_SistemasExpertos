// Controlador de categorías (lista pública y CRUD del admin): recibe la petición, llama al servicio y responde

const categoryService = require('../services/category.service');

// GET /api/categories
const listarCategoriasActivas = async (req, res, next) => {
    try {
        const categorias = await categoryService.listarCategoriasActivas();

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: categorias
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// GET /api/admin/categories
const listarCategoriasAdmin = async (req, res, next) => {
    try {
        const categorias = await categoryService.listarCategoriasAdmin();

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: categorias
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// POST /api/admin/categories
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
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// PUT /api/admin/categories/:id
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
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// DELETE /api/admin/categories/:id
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
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

module.exports = { listarCategoriasActivas, listarCategoriasAdmin, crearCategoria, editarCategoria, desactivarCategoria };
