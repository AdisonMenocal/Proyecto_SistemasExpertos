// Servicio de administración · RF-17 · RN-16, RN-17
// Aquí van las reglas. El controlador solo recibe la petición, llama a estas funciones y responde.

const mongoose = require('mongoose');
const { User, Blog } = require('../models');
const AppError = require('../utils/AppError');
const { usuarioPublico } = require('./auth.service');
const { blogPublico, POBLAR_AUTOR } = require('./blog.service');
const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');

const ROLES = ['autor', 'admin'];

// Para buscar texto tal cual: "ana.lopez" no debe tratar el punto como comodín
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ================== USUARIOS ==================

/**
 * GET /api/admin/users · ?buscar=&pagina=&limite= (por defecto 20, máximo 50)
 * Busca en nombre o correo sin importar mayúsculas. Los más recientes primero.
 * @returns {{ usuarios: object[], paginacion: object }}
 */
const listarUsuarios = async (consulta) => {
  const { buscar } = consulta || {};

  const filtro = {};
  if (typeof buscar === 'string' && buscar.trim() !== '') {
    const patron = new RegExp(escaparRegex(buscar.trim()), 'i');
    filtro.$or = [{ nombre: patron }, { correo: patron }];
  }

  const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

  // Las dos consultas a la vez: la página pedida y el total (para la paginación)
  const [usuarios, total] = await Promise.all([
    User.find(filtro)
      .sort({ creadoEn: -1, _id: -1 }) // _id desempata para que las páginas no repitan
      .skip(saltar)
      .limit(limite),
    User.countDocuments(filtro)
  ]);

  return {
    usuarios: usuarios.map(usuarioPublico), // nunca incluye el hash
    paginacion: crearPaginacion(pagina, limite, total)
  };
};

/**
 * PATCH /api/admin/users/:id · RN-16, RN-17
 * Acepta { activo } y/o { rol }. Desactivar a un usuario desactiva también su blog
 * (su contenido deja de verse, pero no se borra); reactivarlo, lo reactiva.
 * @param {string} id     req.params.id
 * @param {object} datos  req.body → { activo, rol }
 * @param {object} admin  req.usuario (el admin que hace el cambio)
 */
const actualizarUsuario = async (id, datos, admin) => {
  // 1. El admin no puede modificarse a sí mismo (para no quedarse sin acceso)
  if (String(id) === String(admin.id)) {
    throw new AppError(400, 'VALIDACION', 'No puedes modificar tu propia cuenta');
  }

  // 2. Validar el cuerpo
  const { activo, rol } = datos || {};
  const campos = {};

  if (activo === undefined && rol === undefined) {
    throw new AppError(400, 'VALIDACION', 'Envía activo y/o rol');
  }
  if (activo !== undefined && typeof activo !== 'boolean') {
    campos.activo = 'activo debe ser true o false';
  }
  if (rol !== undefined && !ROLES.includes(rol)) {
    campos.rol = 'El rol solo puede ser autor o admin';
  }
  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', campos);
  }

  // 3. Buscar el usuario → 404
  const usuario = mongoose.isValidObjectId(id) ? await User.findById(id) : null;
  if (!usuario) {
    throw new AppError(404, 'NO_ENCONTRADO', 'Usuario no encontrado');
  }

  // 4. Aplicar los cambios
  const cambiaEstado = activo !== undefined && activo !== usuario.activo;
  if (activo !== undefined) usuario.activo = activo;
  if (rol !== undefined) usuario.rol = rol;

  await usuario.save();

  // 5. RN-16: el blog sigue el estado de la cuenta (solo si el estado cambió).
  //    El login ya rechaza cuentas inactivas (RN-17) y lo público excluye blogs inactivos.
  if (cambiaEstado) {
    await Blog.updateOne({ autor: usuario._id }, { activo });
  }

  return usuarioPublico(usuario);
};

// ================== BLOGS ==================

/**
 * GET /api/admin/blogs · ?pagina=&limite= (por defecto 20, máximo 50)
 * Todos los blogs (activos e inactivos) con su dueño. Los más recientes primero.
 * @returns {{ blogs: object[], paginacion: object }}
 */
const listarBlogs = async (consulta) => {
  const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

  const [blogs, total] = await Promise.all([
    Blog.find()
      .sort({ creadoEn: -1, _id: -1 })
      .skip(saltar)
      .limit(limite)
      .populate(POBLAR_AUTOR),
    Blog.countDocuments()
  ]);

  return {
    blogs: blogs.map(blogPublico), // Blog (4.4): nombre del dueño y "activo"
    paginacion: crearPaginacion(pagina, limite, total)
  };
};

/**
 * PATCH /api/admin/blogs/:id/status · Activar o desactivar un blog
 * @param {object} datos req.body → { activo: true | false }
 */
const cambiarEstadoBlog = async (id, datos) => {
  // 1. Validar el cuerpo
  const { activo } = datos || {};
  if (typeof activo !== 'boolean') {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', { activo: 'activo debe ser true o false' });
  }

  // 2. Buscar el blog → 404
  const blog = mongoose.isValidObjectId(id) ? await Blog.findById(id) : null;
  if (!blog) {
    throw new AppError(404, 'NO_ENCONTRADO', 'Blog no encontrado');
  }

  // 3. Guardar el nuevo estado (inactivo = deja de verse en lo público)
  blog.activo = activo;
  await blog.save();

  await blog.populate(POBLAR_AUTOR);
  return blogPublico(blog);
};

module.exports = {
  listarUsuarios,
  actualizarUsuario,
  listarBlogs,
  cambiarEstadoBlog
};
