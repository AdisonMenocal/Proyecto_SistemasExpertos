// Error propio de la aplicación.
// Lo usan los servicios para "lanzar" un error con su código HTTP y su código del contrato.
// Ejemplo: throw new AppError(403, 'SIN_PERMISO', 'Este contenido no te pertenece');

class AppError extends Error {
    //status: código HTTP (400, 401, 403...) · codigo: el del contrato (VALIDACION, SIN_PERMISO...)
    //mensaje: texto en español para el usuario · campos: solo en validación, { campo: 'qué falló' }
    constructor(status, codigo, mensaje, campos) {
        super(mensaje);
        this.status = status;
        this.codigo = codigo;
        this.campos = campos;
    }
}

module.exports = AppError;
