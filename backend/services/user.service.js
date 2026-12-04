// Servicio de perfil de usuario · RF-03 · RNF-03
// Aquí van las reglas. El controlador solo recibe la petición, llama a estas funciones y responde.

const { User, Blog } = require('../models');
const AppError = require('../utils/AppError');
const { usuarioPublico } = require('./auth.service');
const { PATRON_URL } = require('../models/comun');

// ------------------------------------------------------------------ perfil público
/**
 * GET /api/users/:username · RF-03
 * Perfil público · CONTRATO.md §4.2. NUNCA incluye correo, rol, estado ni hash (RNF-03).
 */
const obtenerPerfilPublico = async (username) => {
  // 1. Buscar por username en minúsculas (así lo guarda el modelo) y solo cuentas activas
  const usuario = await User.findOne({
    username: String(username).trim().toLowerCase(),
    activo: true
  });

  if (!usuario) {
    throw new AppError(404, 'NO_ENCONTRADO', 'Usuario no encontrado');
  }

  // 2. Su blog (solo si está activo; si no tiene o está desactivado → null)
  const blog = await Blog.findOne({ autor: usuario._id, activo: true }).select('nombre slug');

  // 3. Solo los datos públicos, uno por uno (lista blanca)
  return {
    nombre: usuario.nombre,
    username: usuario.username,
    biografia: usuario.biografia,
    avatar: usuario.avatar,
    blog: blog ? { nombre: blog.nombre, slug: blog.slug } : null
  };
};

// ------------------------------------------------------------------ editar mi perfil
/**
 * PUT /api/users/me · RF-03
 * Solo acepta nombre, biografia y avatar. Cualquier otro campo (rol, correo, activo, username,
 * password...) se ignora en silencio aunque venga en la petición.
 * @param {object} datos   req.body
 * @param {object} usuario req.usuario (lo deja verificarToken)
 */
const actualizarMiPerfil = async (datos, usuario) => {
  // 1. Destructurar SOLO los tres campos permitidos (lo demás ni se lee)
  const { nombre, biografia, avatar } = datos || {};

  // 2. Validar solo lo que vino (CONTRATO.md §5)
  const campos = {};

  if (nombre !== undefined) {
    if (typeof nombre !== 'string' || nombre.trim() === '') {
      campos.nombre = 'El nombre es obligatorio';
    } else if (nombre.trim().length < 2 || nombre.trim().length > 60) {
      campos.nombre = 'El nombre debe tener de 2 a 60 caracteres';
    }
  }

  // biografía: máximo 300 caracteres (null = dejarla vacía)
  if (biografia !== undefined && biografia !== null) {
    if (typeof biografia !== 'string') {
      campos.biografia = 'La biografía debe ser un texto';
    } else if (biografia.trim().length > 300) {
      campos.biografia = 'La biografía no puede pasar de 300 caracteres';
    }
  }

  // avatar: URL http(s) de máximo 500 caracteres ('' o null = sin avatar)
  if (avatar !== undefined && avatar !== null && avatar !== '') {
    if (typeof avatar !== 'string') {
      campos.avatar = 'El avatar debe ser una URL';
    } else if (avatar.trim().length > 500) {
      campos.avatar = 'La URL del avatar no puede pasar de 500 caracteres';
    } else if (!PATRON_URL.test(avatar.trim())) {
      campos.avatar = 'La URL del avatar debe empezar con http:// o https://';
    }
  }

  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 3. El usuario sale de la sesión (nunca del cuerpo)
  const usuarioDb = await User.findById(usuario.id);
  if (!usuarioDb || !usuarioDb.activo) {
    throw new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión');
  }

  // 4. Aplicar solo lo que vino y guardar (save() vuelve a correr las validaciones del modelo)
  if (nombre !== undefined) usuarioDb.nombre = nombre.trim();
  if (biografia !== undefined) usuarioDb.biografia = biografia === null ? '' : biografia.trim();
  if (avatar !== undefined) usuarioDb.avatar = avatar === null ? '' : avatar.trim();

  await usuarioDb.save();

  // 5. Mis datos (CONTRATO.md §4.1), nunca el hash
  return usuarioPublico(usuarioDb);
};

module.exports = { obtenerPerfilPublico, actualizarMiPerfil };
