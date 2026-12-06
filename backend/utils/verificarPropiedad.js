// Verificación de propiedad · RN-06
// Se usa dentro de los servicios, después de buscar el recurso:
//   verificarPropiedad(blog.autor, usuario);   // si no es suyo → 403
// La usan también post.service y comment.service de I4: no cambiar la firma.

const AppError = require('./AppError');

const verificarPropiedad = (idDueno, usuario) => {
    //si el dueño viene "populado" (el documento completo), se toma su _id
    let id = idDueno;
    if (idDueno && idDueno._id) {
        id = idDueno._id;
    }

    //no hay sesión, no hay dueño, o el dueño es otro → 403
    if (!usuario || !id || String(id) !== String(usuario.id)) {
        throw new AppError(403, 'SIN_PERMISO', 'Este contenido no te pertenece');
    }
};

module.exports = verificarPropiedad;
