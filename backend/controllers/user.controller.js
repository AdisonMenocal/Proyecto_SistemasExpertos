/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Controlador de perfil: perfil público por username y edición
 * del perfil propio.
 */

const userService = require('../services/user.service');

const obtenerPerfilPublico = async (req, res, next) => {
    try {
        const username = req.params.username;
        const perfil = await userService.obtenerPerfilPublico(username);

        if (!perfil) {
            return res.status(404).json({
                ok: false,
                error: { codigo: 'NO_ENCONTRADO', mensaje: 'Usuario no encontrado' }
            });
        }

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: perfil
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

const actualizarMiPerfil = async (req, res, next) => {
    try {
        const datosPerfil = req.body;
        const usuario = req.usuario;
        const usuarioActualizado = await userService.actualizarMiPerfil(datosPerfil, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Perfil actualizado',
            data: usuarioActualizado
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

module.exports = { obtenerPerfilPublico, actualizarMiPerfil };
