/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Reglas de autenticación: registro con bcrypt y duplicados, login con JWT,
 * cuenta desactivada y datos públicos del usuario (sin hash).
 */

const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

const HASH_RELLENO = bcrypt.hashSync('relleno-para-igualar-tiempos', 10);

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;
const MENSAJE_PASSWORD = 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número';

const errorDePassword = (password) => {
    if (typeof password !== 'string') {
        return MENSAJE_PASSWORD;
    }
    if (/\s/.test(password)) {
        return 'La contraseña no puede tener espacios';
    }
    if (password.length > MAX_PASSWORD) {
        return `La contraseña no puede pasar de ${MAX_PASSWORD} caracteres`;
    }
    if (password.length < MIN_PASSWORD) {
        return MENSAJE_PASSWORD;
    }
    if (!/[A-ZÁÉÍÓÚÜÑ]/.test(password) || !/[a-záéíóúüñ]/.test(password) || !/[0-9]/.test(password)) {
        return MENSAJE_PASSWORD;
    }
    return null;
};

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

const generarToken = (usuario) => {
    return jwt.sign(
        { id: String(usuario._id), rol: usuario.rol },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
};

const registroUsuario = async (datosUsuario) => {
    const { nombre, username, correo, password } = datosUsuario || {};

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

    if (password) {
        const errorPassword = errorDePassword(password);
        if (errorPassword) {
            campos.password = errorPassword;
        }
    }

    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    const correoLimpio = String(correo).trim().toLowerCase();
    const usernameLimpio = String(username).trim().toLowerCase();

    const usuarioExistente = await User.findOne({ $or: [{ correo: correoLimpio }, { username: usernameLimpio }] });

    if (usuarioExistente) {
        throw new AppError(409, 'CONFLICTO', 'El correo o el username ya están registrados');
    }

    const passwordHash = await bcrypt.hash(password, 10);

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
        if (error.code === 11000) {
            throw new AppError(409, 'CONFLICTO', 'El correo o el username ya están registrados');
        }
        throw error;
    }

    return { token: generarToken(nuevoUsuario), usuario: usuarioPublico(nuevoUsuario) };
};

const iniciarSesion = async (datosLogin) => {
    const { correo, password } = datosLogin || {};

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

    if (String(password).length > MAX_PASSWORD) {
        await bcrypt.compare('relleno', HASH_RELLENO);
        throw new AppError(401, 'NO_AUTENTICADO', 'Correo o contraseña incorrectos');
    }

    const usuario = await User.findOne({ correo: String(correo).trim().toLowerCase() }).select('+passwordHash');

    if (!usuario) {
        await bcrypt.compare(String(password), HASH_RELLENO);
        throw new AppError(401, 'NO_AUTENTICADO', 'Correo o contraseña incorrectos');
    }

    const passwordCorrecta = await bcrypt.compare(String(password), usuario.passwordHash);

    if (!passwordCorrecta) {
        throw new AppError(401, 'NO_AUTENTICADO', 'Correo o contraseña incorrectos');
    }

    if (!usuario.activo) {
        throw new AppError(403, 'CUENTA_DESACTIVADA', 'Tu cuenta está desactivada');
    }

    return { token: generarToken(usuario), usuario: usuarioPublico(usuario) };
};

const obtenerUsuarioActual = async (usuarioId) => {
    const usuario = await User.findById(usuarioId);

    if (!usuario || !usuario.activo) {
        throw new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión');
    }

    return usuarioPublico(usuario);
};

module.exports = { registroUsuario, iniciarSesion, obtenerUsuarioActual, generarToken, usuarioPublico };
