// Servicio de autenticación · RF-01, RF-02 · RN-01, RN-17

const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// hash de relleno: si el correo no existe se compara contra este, para que el login tarde lo mismo
// que con una contraseña incorrecta (así nadie puede adivinar qué correos existen por el tiempo)
const HASH_RELLENO = bcrypt.hashSync('relleno-para-igualar-tiempos', 10);

// datos públicos del usuario (CONTRATO.md §4.1), nunca el passwordHash
// (también los usan user.service.js y admin.service.js)
const usuarioPublico = (usuario) => {
    return {
        id: String(usuario._id),
        nombre: usuario.nombre,
        username: usuario.username,
        correo: usuario.correo,
        rol: usuario.rol,
        biografia: usuario.biografia,
        avatar: usuario.avatar,
        activo: usuario.activo,
        creadoEn: usuario.creadoEn
    };
};

// token de sesión (JWT) con el id y el rol del usuario
const generarToken = (usuario) => {
    return jwt.sign(
        { id: String(usuario._id), rol: usuario.rol },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
};

// POST /api/auth/register
const registroUsuario = async (datosUsuario) => {
    //destructuracion de objetos
    const { nombre, username, correo, password } = datosUsuario || {};

    //campos obligatorios
    const campos = {};
    if (!nombre) {
        campos.nombre = 'El nombre es obligatorio';
    }
    if (!username) {
        campos.username = 'El username es obligatorio';
    }
    if (!correo) {
        campos.correo = 'El correo es obligatorio';
    }
    if (!password) {
        campos.password = 'La contraseña es obligatoria';
    }

    //contraseña de al menos 8 caracteres (antes del hash)
    if (password && (typeof password !== 'string' || password.length < 8)) {
        campos.password = 'La contraseña debe tener al menos 8 caracteres';
    }

    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    //en minúsculas, igual que los guarda el modelo
    const correoLimpio = String(correo).trim().toLowerCase();
    const usernameLimpio = String(username).trim().toLowerCase();

    //consulta a la base de datos: ¿ya existe ese correo o ese username?
    const usuarioExistente = await User.findOne({ $or: [{ correo: correoLimpio }, { username: usernameLimpio }] });

    if (usuarioExistente) {
        throw new AppError(409, 'CONFLICTO', 'El correo o el username ya están registrados');
    }

    //hash de la contraseña (factor 10); solo se guarda el hash
    const passwordHash = await bcrypt.hash(password, 10);

    //crear el usuario con rol autor y activo (el modelo valida formatos → 400)
    let nuevoUsuario;
    try {
        nuevoUsuario = await User.create({
            nombre: nombre,
            username: usernameLimpio,
            correo: correoLimpio,
            passwordHash: passwordHash,
            rol: 'autor',
            activo: true
        });
    } catch (error) {
        //dos registros iguales al mismo tiempo: el índice único responde 11000
        if (error.code === 11000) {
            throw new AppError(409, 'CONFLICTO', 'El correo o el username ya están registrados');
        }
        throw error;
    }

    return { token: generarToken(nuevoUsuario), usuario: usuarioPublico(nuevoUsuario) };
};

// POST /api/auth/login
const iniciarSesion = async (datosLogin) => {
    //destructuracion de objetos
    const { correo, password } = datosLogin || {};

    //campos obligatorios
    const campos = {};
    if (!correo) {
        campos.correo = 'El correo es obligatorio';
    }
    if (!password) {
        campos.password = 'La contraseña es obligatoria';
    }

    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    //consulta a la base de datos pidiendo el hash (normalmente no se devuelve)
    const usuario = await User.findOne({ correo: String(correo).trim().toLowerCase() }).select('+passwordHash');

    //mismo mensaje si falla el correo o la contraseña (no se revela cuál)
    if (!usuario) {
        await bcrypt.compare(String(password), HASH_RELLENO);   // mismo tiempo que una contraseña mala
        throw new AppError(401, 'NO_AUTENTICADO', 'Correo o contraseña incorrectos');
    }

    const passwordCorrecta = await bcrypt.compare(String(password), usuario.passwordHash);

    if (!passwordCorrecta) {
        throw new AppError(401, 'NO_AUTENTICADO', 'Correo o contraseña incorrectos');
    }

    //cuenta desactivada por el admin (RN-17): 403 solo si correo y contraseña son correctos
    if (!usuario.activo) {
        throw new AppError(403, 'CUENTA_DESACTIVADA', 'Tu cuenta está desactivada');
    }

    return { token: generarToken(usuario), usuario: usuarioPublico(usuario) };
};

// GET /api/auth/me · recibe el id que dejó verificarToken en req.usuario
const obtenerUsuarioActual = async (usuarioId) => {
    //consulta a la base de datos
    const usuario = await User.findById(usuarioId);

    if (!usuario || !usuario.activo) {
        throw new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión');
    }

    return usuarioPublico(usuario);
};

module.exports = { registroUsuario, iniciarSesion, obtenerUsuarioActual, generarToken, usuarioPublico };
