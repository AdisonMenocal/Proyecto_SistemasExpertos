// Servicio de autenticación · RF-01, RF-02 · RN-01, RN-17

const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// hash de relleno: si el correo no existe se compara contra este, para que el login tarde lo mismo
// que con una contraseña incorrecta (así nadie puede adivinar qué correos existen por el tiempo)
const HASH_RELLENO = bcrypt.hashSync('relleno-para-igualar-tiempos', 10);

// M9: contraseña segura en el registro (CONTRATO.md §5, v1.1)
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;   // bcrypt solo toma en cuenta los primeros 72: una más larga se recortaría sin avisar
const MENSAJE_PASSWORD = 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número';

// revisa la contraseña nueva; devuelve el error o null si cumple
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
    //al menos una mayúscula, una minúscula y un número
    if (!/[A-ZÁÉÍÓÚÜÑ]/.test(password) || !/[a-záéíóúüñ]/.test(password) || !/[0-9]/.test(password)) {
        return MENSAJE_PASSWORD;
    }
    return null;
};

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

    //M9: contraseña segura, revisada antes del hash
    if (password) {
        const errorPassword = errorDePassword(password);
        if (errorPassword) {
            campos.password = errorPassword;
        }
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

    //M9: ninguna contraseña válida pasa de 72 → el mismo 401 genérico (y el mismo tiempo de espera)
    if (String(password).length > MAX_PASSWORD) {
        await bcrypt.compare('relleno', HASH_RELLENO);
        throw new AppError(401, 'NO_AUTENTICADO', 'Correo o contraseña incorrectos');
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
