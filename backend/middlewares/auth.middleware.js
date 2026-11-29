// Middleware de autenticación (igual idea que verificarApiKey de clase, pero con el token JWT)
// Uso en una ruta:  router.get('/me', verificarToken, controlador);
//
// Si todo está bien, deja en la petición:  req.usuario = { id, rol, username }
// Si falta el token, es inválido, venció, o el usuario ya no existe o está desactivado → 401

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const verificarToken = async (req, res, next) => {
  try {
    // 1. Leer el encabezado:  Authorization: Bearer <token>
    const encabezado = req.header('Authorization') || '';
    const [tipo, token] = encabezado.split(' ');

    if (tipo !== 'Bearer' || !token) {
      return next(new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión'));
    }

    // 2. Verificar la firma y la fecha de vencimiento con el secreto del .env
    let datos;
    try {
      datos = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return next(new AppError(401, 'NO_AUTENTICADO', 'Tu sesión venció o no es válida. Inicia sesión de nuevo'));
    }

    // 3. El usuario debe seguir existiendo y estar activo (RN-17)
    const usuario = await User.findById(datos.id);

    if (!usuario || !usuario.activo) {
      return next(new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión'));
    }

    // 4. Dejar los datos para los controladores
    req.usuario = {
      id: String(usuario._id),
      rol: usuario.rol,
      username: usuario.username
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { verificarToken };
