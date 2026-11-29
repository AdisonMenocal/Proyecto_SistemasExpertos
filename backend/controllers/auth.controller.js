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

module.exports = { registroUsuario };
