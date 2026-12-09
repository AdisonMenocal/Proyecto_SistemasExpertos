/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Comprueba que el recurso pertenece al usuario con sesión;
 * si no es suyo lanza 403 SIN_PERMISO.
 */

const AppError = require('./AppError');

const verificarPropiedad = (idDueno, usuario) => {
    let id = idDueno;
    if (idDueno && idDueno._id) {
        id = idDueno._id;
    }

    if (!usuario || !id || String(id) !== String(usuario.id)) {
        throw new AppError(403, 'SIN_PERMISO', 'Este contenido no te pertenece');
    }
};

module.exports = verificarPropiedad;
