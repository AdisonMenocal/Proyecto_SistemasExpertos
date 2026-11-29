// Controlador de autenticación
// Solo recibe la petición, llama al servicio y responde.
// Si algo falla, next(error) se lo pasa al manejador central de errores,
// que responde con el formato del CONTRATO.md (400, 409, 500...).

const authService = require('../services/auth.service');

const registroUsuario = async (req, res, next) => {
  try {
    const resultado = await authService.registroUsuario(req.body);

    res.status(201).json({
      ok: true,
      mensaje: 'Cuenta creada',
      data: resultado
    });
  } catch (error) {
    next(error);
  }
};

const iniciarSesion = async (req, res, next) => {
  try {
    const resultado = await authService.iniciarSesion(req.body);

    res.status(200).json({
      ok: true,
      mensaje: 'Sesión iniciada',
      data: resultado
    });
  } catch (error) {
    next(error);
  }
};

const obtenerUsuarioActual = async (req, res, next) => {
  try {
    // req.usuario lo deja el middleware verificarToken
    const usuario = await authService.obtenerUsuarioActual(req.usuario.id);

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: usuario
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { registroUsuario, iniciarSesion, obtenerUsuarioActual };
