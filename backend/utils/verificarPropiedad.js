// Verificación de propiedad · RN-06
// Se usa DENTRO DE LOS SERVICIOS, después de buscar el recurso en la base de datos.
// Si el usuario actual no es el dueño → 403 "Este contenido no te pertenece".
//
// Ejemplo en un servicio (editar una publicación):
//
//   const verificarPropiedad = require('../utils/verificarPropiedad');
//
//   const editarPublicacion = async (id, datos, usuario) => {   // usuario = req.usuario
//     const publicacion = await Post.findById(id);
//     if (!publicacion) throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
//
//     verificarPropiedad(publicacion.autor, usuario);   // ← si no es suya, aquí se corta con 403
//
//     ... editar y guardar ...
//   };

const AppError = require('./AppError');

/**
 * @param {ObjectId|string} idDueno  Id del dueño del recurso (ej. publicacion.autor, blog.autor)
 * @param {{ id: string }}  usuario  El usuario actual (req.usuario)
 */
const verificarPropiedad = (idDueno, usuario) => {
  // Si el dueño viene "populado" (el documento completo), se toma su _id
  const id = idDueno && idDueno._id ? idDueno._id : idDueno;

  if (!usuario || !id || String(id) !== String(usuario.id)) {
    throw new AppError(403, 'SIN_PERMISO', 'Este contenido no te pertenece');
  }
};

module.exports = verificarPropiedad;