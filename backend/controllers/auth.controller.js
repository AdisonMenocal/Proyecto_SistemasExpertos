// Controlador de autenticación: recibe la petición, llama al servicio y responde

const authService = require('../services/auth.service');

// POST /api/auth/register
const registroUsuario = async (req, res, next) => {
    try {
        const datosUsuario = req.body;
        const resultado = await authService.registroUsuario(datosUsuario);

        res.status(201).json({
            ok: true,
            mensaje: 'Cuenta creada',
            data: resultado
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

// POST /api/auth/login
const iniciarSesion = async (req, res, next) => {
    try {
        const datosLogin = req.body;
        const resultado = await authService.iniciarSesion(datosLogin);

        res.status(200).json({
            ok: true,
            mensaje: 'Sesión iniciada',
            data: resultado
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

// GET /api/auth/me
const obtenerUsuarioActual = async (req, res, next) => {
    try {
        const usuarioId = req.usuario.id;   // lo deja verificarToken
        const usuario = await authService.obtenerUsuarioActual(usuarioId);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: usuario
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

module.exports = { registroUsuario, iniciarSesion, obtenerUsuarioActual };
