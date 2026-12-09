/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Responde 404 NO_ENCONTRADO cuando ninguna ruta coincide.
 * Se registra después de todas las rutas y antes del manejador de errores.
 */

function notFound(req, res) {
    res.status(404).json({
        ok: false,
        error: { codigo: 'NO_ENCONTRADO', mensaje: 'Ruta no encontrada' }
    });
}

module.exports = notFound;
