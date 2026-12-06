// Controlador de comentarios: recibe la petición, llama al servicio y responde

const commentService = require('../services/comment.service');

// GET /api/posts/:id/comments
const listarComentariosPublicos = async (req, res, next) => {
    try {
        const id = req.params.id;
        const consulta = req.query;   // ?pagina=&limite=
        const resultado = await commentService.listarComentariosPublicos(id, consulta);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.comentarios,
            paginacion: resultado.paginacion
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

// POST /api/posts/:id/comments
const crearComentario = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosComentario = req.body;
        const usuario = req.usuario;   // el autor del comentario sale de la sesión
        const comentario = await commentService.crearComentario(id, datosComentario, usuario);

        res.status(201).json({
            ok: true,
            mensaje: 'Comentario publicado',
            data: comentario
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

// PATCH /api/comments/:id/status
const moderarComentario = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosEstado = req.body;
        const usuario = req.usuario;
        const resultado = await commentService.moderarComentario(id, datosEstado, usuario);

        //el mensaje cambia según el estado final
        res.status(200).json({
            ok: true,
            mensaje: resultado.mensaje,
            data: resultado.comentario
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

// DELETE /api/comments/:id (data: null, CONTRATO.md §7.5)
const borrarComentario = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        await commentService.borrarComentario(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Comentario eliminado',
            data: null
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

// GET /api/me/comments
const listarMisComentarios = async (req, res, next) => {
    try {
        const consulta = req.query;   // ?estado=&pagina=&limite=
        const usuario = req.usuario;
        const resultado = await commentService.listarMisComentarios(consulta, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.comentarios,
            paginacion: resultado.paginacion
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

// GET /api/admin/comments
const listarComentariosAdmin = async (req, res, next) => {
    try {
        const consulta = req.query;   // ?estado=&pagina=&limite=
        const resultado = await commentService.listarComentariosAdmin(consulta);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.comentarios,
            paginacion: resultado.paginacion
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

module.exports = {
    listarComentariosPublicos,
    crearComentario,
    moderarComentario,
    borrarComentario,
    listarMisComentarios,
    listarComentariosAdmin
};
