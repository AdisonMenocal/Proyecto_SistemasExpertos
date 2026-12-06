// Controlador de perfil de usuario: recibe la petición, llama al servicio y responde

const userService = require('../services/user.service');

// GET /api/users/:username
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

// PUT /api/users/me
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

module.exports = { obtenerPerfilPublico, actualizarMiPerfil };
