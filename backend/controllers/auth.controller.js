/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Controlador de autenticación: registro, inicio de sesión y
 * usuario actual (/api/auth/me).
 */

const authService = require('../services/auth.service');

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
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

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
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        next(error);
    }
};

const obtenerUsuarioActual = async (req, res, next) => {
    try {
        const usuarioId = req.usuario.id;
        const usuario = await authService.obtenerUsuarioActual(usuarioId);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: usuario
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

module.exports = { registroUsuario, iniciarSesion, obtenerUsuarioActual };
