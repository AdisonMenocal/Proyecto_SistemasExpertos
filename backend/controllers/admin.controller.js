// Controlador de administración (usuarios y blogs)
// Solo recibe la petición, llama al servicio y responde.
// Si algo falla, next(error) se lo pasa al manejador central de errores.

const adminService = require('../services/admin.service');

// GET /api/admin/users → 200 lista + paginacion
const listarUsuarios = async (req, res, next) => {
  try {
    const { usuarios, paginacion } = await adminService.listarUsuarios(req.query);

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: usuarios,
      paginacion
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id → 200 «Usuario actualizado»
const actualizarUsuario = async (req, res, next) => {
  try {
    // req.usuario es el admin: se usa para que no se modifique a sí mismo
    const usuario = await adminService.actualizarUsuario(req.params.id, req.body, req.usuario);

    res.status(200).json({
      ok: true,
      mensaje: 'Usuario actualizado',
      data: usuario
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/blogs → 200 lista + paginacion
const listarBlogs = async (req, res, next) => {
  try {
    const { blogs, paginacion } = await adminService.listarBlogs(req.query);

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: blogs,
      paginacion
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/blogs/:id/status → 200 «Estado del blog actualizado»
const cambiarEstadoBlog = async (req, res, next) => {
  try {
    const blog = await adminService.cambiarEstadoBlog(req.params.id, req.body);

    res.status(200).json({
      ok: true,
      mensaje: 'Estado del blog actualizado',
      data: blog
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { listarUsuarios, actualizarUsuario, listarBlogs, cambiarEstadoBlog };
