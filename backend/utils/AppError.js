/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Error propio de la aplicación con código HTTP, código del contrato
 * (VALIDACION, SIN_PERMISO...) y campos; lo lanzan los servicios.
 */

class AppError extends Error {
    constructor(status, codigo, mensaje, campos) {
        super(mensaje);
        this.status = status;
        this.codigo = codigo;
        this.campos = campos;
    }
}

module.exports = AppError;
