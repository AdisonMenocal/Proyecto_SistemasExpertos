// Controlador de perfil de usuario
// Solo recibe la petición, llama al servicio y responde.
// Si algo falla, next(error) se lo pasa al manejador central de errores.

const userService = require('../services/user.service');

// GET /api/users/:username → 200 perfil público
const obtenerPerfilPublico = async (req, res, next) => {
  try {
    const perfil = await userService.obtenerPerfilPublico(req.params.username);

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: perfil
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/me → 200 «Perfil actualizado»
const actualizarMiPerfil = async (req, res, next) => {
  try {
    const usuario = await userService.actualizarMiPerfil(req.body, req.usuario);

    res.status(200).json({
      ok: true,
      mensaje: 'Perfil actualizado',
      data: usuario
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { obtenerPerfilPublico, actualizarMiPerfil };
