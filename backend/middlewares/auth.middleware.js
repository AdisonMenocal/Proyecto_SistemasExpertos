// Middlewares de autenticación y roles · RF-18 · RN-06 · RN-17
// (misma idea que verificarApiKey de clase, pero con el token JWT)
//
// ┌──────────────────┬─────────────────────────────────────────────────────────────┐
// │ verificarToken   │ Ruta PRIVADA. Sin token válido → 401.                        │
// │ tokenOpcional    │ Ruta PÚBLICA que cambia un poco si hay sesión. Nunca corta.  │
// │ permitirRoles()  │ Solo ciertos roles. Va DESPUÉS de verificarToken. Si no → 403│
// └──────────────────┴─────────────────────────────────────────────────────────────┘
//
// Ejemplos:
//   router.get('/me', verificarToken, controlador);
//   router.get('/posts/:id/reactions', tokenOpcional, controlador);
//   router.get('/admin/users', verificarToken, permitirRoles('admin'), controlador);
//
// Si hay sesión, dejan en la petición:  req.usuario = { id, rol, username }
//
// REGLA: en archivos de rutas montados en '/api', pongan el middleware EN CADA RUTA,
// nunca con router.use(verificarToken), porque bloquearía las rutas públicas de los demás.

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

// Función de apoyo: lee el token y devuelve el usuario (o null si no hay token).
// Lanza un error 401 si el token existe pero no sirve.
const obtenerUsuarioDelToken = async (req) => {
  // 1. Leer el encabezado:  Authorization: Bearer <token>
  const encabezado = req.header('Authorization') || '';
  const [tipo, token] = encabezado.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return null; // no hay token
  }

  // 2. Verificar la firma y el vencimiento con el secreto del .env
  let datos;
  try {
    datos = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new AppError(401, 'NO_AUTENTICADO', 'Tu sesión venció o no es válida. Inicia sesión de nuevo');
  }

  // 3. El usuario debe seguir existiendo y estar activo (RN-17)
  const usuario = await User.findById(datos.id);

  if (!usuario || !usuario.activo) {
    throw new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión');
  }

  return {
    id: String(usuario._id),
    rol: usuario.rol,
    username: usuario.username
  };
};

// ================= 1. Autenticación OBLIGATORIA =================
const verificarToken = async (req, res, next) => {
  try {
    const usuario = await obtenerUsuarioDelToken(req);

    if (!usuario) {
      return next(new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión'));
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    next(error);
  }
};

// ================= 2. Autenticación OPCIONAL =================
// Si hay un token válido, deja req.usuario. Si no hay token o no sirve,
// sigue igual SIN usuario (req.usuario queda undefined). Nunca responde 401.
const tokenOpcional = async (req, res, next) => {
  try {
    const usuario = await obtenerUsuarioDelToken(req);
    if (usuario) req.usuario = usuario;
  } catch (error) {
    // token vencido o inválido: se trata como visitante
  }
  next();
};

// ================= 3. Roles =================
// Recibe los roles permitidos:  permitirRoles('admin')  o  permitirRoles('autor', 'admin')
const permitirRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return next(new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión'));
    }

    if (!roles.includes(req.usuario.rol)) {
      return next(new AppError(403, 'SIN_PERMISO', 'No tienes permiso para hacer esto'));
    }

    next();
  };
};

module.exports = { verificarToken, tokenOpcional, permitirRoles };
