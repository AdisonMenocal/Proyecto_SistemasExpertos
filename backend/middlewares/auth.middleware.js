// Middlewares de autenticación y roles · RF-18 · RN-17
// (misma idea que verificarApiKey de clase, pero con el token JWT)
//
//   verificarToken   → ruta PRIVADA: sin token válido → 401
//   tokenOpcional    → ruta PÚBLICA que cambia si hay sesión: nunca responde 401
//   permitirRoles()  → solo ciertos roles, va DESPUÉS de verificarToken: si no → 403
//
// Si hay sesión dejan: req.usuario = { id, rol, username }
// REGLA: en archivos de rutas montados en '/api', el middleware va EN CADA RUTA (nunca router.use).
// Estos tres nombres los usan también las rutas de I4: no cambiarlos.

const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ruta privada: necesita "Authorization: Bearer <token>"
const verificarToken = async (req, res, next) => {
    try {
        //leer el encabezado y separar "Bearer" del token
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

        //verificar la firma y el vencimiento con el secreto del .env
        let datos;
        try {
            datos = jwt.verify(token, process.env.JWT_SECRET);
        } catch (error) {
            return res.status(401).json({
                ok: false,
                error: { codigo: 'NO_AUTENTICADO', mensaje: 'Tu sesión venció o no es válida. Inicia sesión de nuevo' }
            });
        }

        //consulta a la base de datos: el usuario debe existir y estar activo (RN-17)
        const usuario = await User.findById(datos.id);

        if (!usuario || !usuario.activo) {
            return res.status(401).json({
                ok: false,
                error: { codigo: 'NO_AUTENTICADO', mensaje: 'Debes iniciar sesión' }
            });
        }

        //el rol se lee de la base de datos, no del token
        req.usuario = { id: String(usuario._id), rol: usuario.rol, username: usuario.username };
        next();
    } catch (error) {
        // errores inesperados (por ejemplo, la base de datos): los traduce el manejador central
        next(error);
    }
};

// ruta pública: si hay un token válido deja req.usuario; si no, sigue como visitante
const tokenOpcional = async (req, res, next) => {
    //leer el encabezado y separar "Bearer" del token
    const encabezado = req.header('Authorization') || '';
    const partes = encabezado.split(' ');
    const tipo = partes[0];
    const token = partes[1];

    //sin token: visitante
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
        //token vencido o inválido: se trata como visitante (nunca 401)
    }

    next();
};

// solo los roles permitidos: permitirRoles('admin') o permitirRoles('autor', 'admin')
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
