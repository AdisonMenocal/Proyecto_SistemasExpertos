// Servicio de autenticación · RF-01 · RN-01
// Aquí va la lógica (validar, buscar duplicados, hash, token).
// El controlador solo recibe la petición, llama a estas funciones y responde.

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

// Datos públicos del usuario (CONTRATO.md, sección 4.1). Nunca incluye el passwordHash.
// También la usarán el login y GET /api/auth/me.
const usuarioPublico = (usuario) => {
  return {
    id: String(usuario._id),
    nombre: usuario.nombre,
    username: usuario.username,
    correo: usuario.correo,
    rol: usuario.rol,
    biografia: usuario.biografia,
    avatar: usuario.avatar,
    activo: usuario.activo,
    creadoEn: usuario.creadoEn
  };
};

// Token de sesión (JWT). El login usará esta misma función.
const generarToken = (usuario) => {
  return jwt.sign(
    { id: String(usuario._id), rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
};

const registroUsuario = async (datosUsuario) => {
  // destructuración de objetos (los nombres del CONTRATO.md)
  const { nombre, username, correo, password } = datosUsuario || {};

  // 1. Campos obligatorios → 400 VALIDACION con el campo que falta
  const campos = {};
  if (!nombre) campos.nombre = 'El nombre es obligatorio';
  if (!username) campos.username = 'El username es obligatorio';
  if (!correo) campos.correo = 'El correo es obligatorio';
  if (!password) campos.password = 'La contraseña es obligatoria';

  // 2. Contraseña de al menos 8 caracteres (se revisa ANTES del hash)
  if (password && (typeof password !== 'string' || password.length < 8)) {
    campos.password = 'La contraseña debe tener al menos 8 caracteres';
  }

  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 3. ¿Ya existe ese correo o ese username? (en minúsculas, igual que los guarda el modelo)
  const correoLimpio = String(correo).trim().toLowerCase();
  const usernameLimpio = String(username).trim().toLowerCase();

  const usuarioExistente = await User.findOne({
    $or: [{ correo: correoLimpio }, { username: usernameLimpio }]
  });

  if (usuarioExistente) {
    throw new AppError(409, 'CONFLICTO', 'El correo o el username ya están registrados');
  }

  // 4. Hash de la contraseña con bcrypt (factor de costo 10). Solo se guarda el hash.
  const passwordHash = await bcrypt.hash(password, 10);

  // 5. Crear el usuario con rol autor y activo
  //    (el modelo valida el formato del nombre, username y correo → 400 si algo está mal)
  let nuevoUsuario;
  try {
    nuevoUsuario = await User.create({
      nombre,
      username: usernameLimpio,
      correo: correoLimpio,
      passwordHash,
      rol: 'autor',
      activo: true
    });
  } catch (error) {
    // Segunda barrera: si dos registros iguales llegan al mismo tiempo,
    // el índice único de MongoDB responde con el código 11000.
    if (error.code === 11000) {
      throw new AppError(409, 'CONFLICTO', 'El correo o el username ya están registrados');
    }
    throw error;
  }

  // 6. Token de sesión + datos públicos (nunca el hash)
  return {
    token: generarToken(nuevoUsuario),
    usuario: usuarioPublico(nuevoUsuario)
  };
};

// ================== LOGIN · RF-02 · RN-17 ==================
const iniciarSesion = async (datosLogin) => {
  const { correo, password } = datosLogin || {};

  // 1. Campos obligatorios → 400
  const campos = {};
  if (!correo) campos.correo = 'El correo es obligatorio';
  if (!password) campos.password = 'La contraseña es obligatoria';

  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 2. Buscar por correo pidiendo el hash, que normalmente no se devuelve (select: false)
  const usuario = await User.findOne({ correo: String(correo).trim().toLowerCase() })
    .select('+passwordHash');

  // 3. Mismo mensaje si el correo no existe o la contraseña no coincide
  //    (así nadie puede averiguar qué correos están registrados)
  if (!usuario) {
    throw new AppError(401, 'NO_AUTENTICADO', 'Correo o contraseña incorrectos');
  }

  const passwordCorrecta = await bcrypt.compare(String(password), usuario.passwordHash);

  if (!passwordCorrecta) {
    throw new AppError(401, 'NO_AUTENTICADO', 'Correo o contraseña incorrectos');
  }

  // 4. Cuenta desactivada por el admin (RN-17). Según CONTRATO.md se responde 403
  //    solo cuando correo y contraseña son correctos.
  if (!usuario.activo) {
    throw new AppError(403, 'CUENTA_DESACTIVADA', 'Tu cuenta está desactivada');
  }

  // 5. Token + datos públicos (nunca el hash)
  return {
    token: generarToken(usuario),
    usuario: usuarioPublico(usuario)
  };
};

// ================== ¿QUIÉN SOY? · GET /api/auth/me ==================
// Recibe el id que dejó el middleware de autenticación en req.usuario
const obtenerUsuarioActual = async (usuarioId) => {
  const usuario = await User.findById(usuarioId);

  if (!usuario || !usuario.activo) {
    throw new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión');
  }

  return usuarioPublico(usuario);
};

module.exports = {
  registroUsuario,
  iniciarSesion,
  obtenerUsuarioActual,
  generarToken,
  usuarioPublico
};
