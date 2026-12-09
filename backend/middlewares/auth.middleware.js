/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Middlewares de sesión: verificarToken (ruta privada → 401),
 * tokenOpcional (ruta pública) y permitirRoles (solo ciertos roles → 403).
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');

const verificarToken = async (req, res, next) => {
    try {
        const encabezado = req.header('Authorization') || '';
        const partes = encabezado.split(' ');
        const tipo = partes[0];
        const token = partes[1];

        if (tipo !== 'Bearer' || !token) {
            return res.status(401).json({
                ok: false,
                error: { codigo: 'NO_AUTENTICADO', mensaje: 'Debes iniciar sesión' }
            });
        }

        let datos;
        try {
            datos = jwt.verify(token, process.env.JWT_SECRET);
        } catch (error) {
            return res.status(401).json({
                ok: false,
                error: { codigo: 'NO_AUTENTICADO', mensaje: 'Tu sesión venció o no es válida. Inicia sesión de nuevo' }
            });
        }

        const usuario = await User.findById(datos.id);

        if (!usuario || !usuario.activo) {
            return res.status(401).json({
                ok: false,
                error: { codigo: 'NO_AUTENTICADO', mensaje: 'Debes iniciar sesión' }
            });
        }

        req.usuario = { id: String(usuario._id), rol: usuario.rol, username: usuario.username };
        next();
    } catch (error) {
        next(error);
    }
};

const tokenOpcional = async (req, res, next) => {
    const encabezado = req.header('Authorization') || '';
    const partes = encabezado.split(' ');
    const tipo = partes[0];
    const token = partes[1];

    if (tipo !== 'Bearer' || !token) {
        return next();
    }

    try {
        const datos = jwt.verify(token, process.env.JWT_SECRET);
        const usuario = await User.findById(datos.id);

        if (usuario && usuario.activo) {
            req.usuario = { id: String(usuario._id), rol: usuario.rol, username: usuario.username };
        }
    } catch (error) {
    }

    next();
};

const permitirRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                ok: false,
                error: { codigo: 'NO_AUTENTICADO', mensaje: 'Debes iniciar sesión' }
            });
        }

        if (!roles.includes(req.usuario.rol)) {
            return res.status(403).json({
                ok: false,
                error: { codigo: 'SIN_PERMISO', mensaje: 'No tienes permiso para hacer esto' }
            });
        }

        next();
    };
};

module.exports = { verificarToken, tokenOpcional, permitirRoles };
