// Controlador de administración (usuarios)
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

module.exports = { listarUsuarios, actualizarUsuario };
