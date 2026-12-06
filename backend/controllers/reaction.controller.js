// Controlador de reacciones «me gusta»: recibe la petición, llama al servicio y responde

const reactionService = require('../services/reaction.service');

// GET /api/posts/:id/reactions
const obtenerReacciones = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;   // solo existe si llegó un token válido (tokenOpcional)
        const reacciones = await reactionService.obtenerReacciones(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: reacciones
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

// POST /api/posts/:id/reactions (alterna: si ya le gustaba, lo quita)
const alternarMeGusta = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        const resultado = await reactionService.alternarMeGusta(id, usuario);

        //el mensaje cambia según el estado final
        res.status(200).json({
            ok: true,
            mensaje: resultado.mensaje,
            data: resultado.reacciones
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

module.exports = { obtenerReacciones, alternarMeGusta };
