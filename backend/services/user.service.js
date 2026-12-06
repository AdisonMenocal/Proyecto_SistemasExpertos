// Servicio de perfil de usuario · RF-03 · RNF-03

const User = require('../models/User');
const Blog = require('../models/Blog');
const AppError = require('../utils/AppError');
const { usuarioPublico } = require('./auth.service');
const { PATRON_URL } = require('../models/comun');

// GET /api/users/:username · perfil público (nunca correo, rol, estado ni hash)
const obtenerPerfilPublico = async (username) => {
    //consulta a la base de datos: username en minúsculas y solo cuentas activas
    const usuario = await User.findOne({ username: username.trim().toLowerCase(), activo: true });

    //si no existe, el controlador responde 404 (como en clase)
    if (!usuario) {
        return null;
    }

    //su blog, solo si está activo
    const blog = await Blog.findOne({ autor: usuario._id, activo: true }).select('nombre slug');

    let blogResumido = null;
    if (blog) {
        blogResumido = { nombre: blog.nombre, slug: blog.slug };
    }

    //solo los datos públicos
    return {
        nombre: usuario.nombre,
        username: usuario.username,
        biografia: usuario.biografia,
        avatar: usuario.avatar,
        blog: blogResumido
    };
};

// PUT /api/users/me · solo acepta nombre, biografia y avatar (rol, correo, activo... se ignoran)
const actualizarMiPerfil = async (datosPerfil, usuario) => {
    //destructuracion de objetos: solo los tres campos permitidos
    const { nombre, biografia, avatar } = datosPerfil || {};

    //validaciones: solo de lo que vino
    const campos = {};

    if (nombre !== undefined) {
        if (typeof nombre !== 'string' || nombre.trim() === '') {
            campos.nombre = 'El nombre es obligatorio';
        } else if (nombre.trim().length < 2 || nombre.trim().length > 60) {
            campos.nombre = 'El nombre debe tener de 2 a 60 caracteres';
        }
    }

    //biografía: máximo 300 caracteres (null = dejarla vacía)
    if (biografia !== undefined && biografia !== null) {
        if (typeof biografia !== 'string') {
            campos.biografia = 'La biografía debe ser un texto';
        } else if (biografia.trim().length > 300) {
            campos.biografia = 'La biografía no puede pasar de 300 caracteres';
        }
    }

    //avatar: URL http(s) de máximo 500 caracteres ('' o null = sin avatar)
    if (avatar !== undefined && avatar !== null && avatar !== '') {
        if (typeof avatar !== 'string') {
            campos.avatar = 'El avatar debe ser una URL';
        } else if (avatar.trim().length > 500) {
            campos.avatar = 'La URL del avatar no puede pasar de 500 caracteres';
        } else if (!PATRON_URL.test(avatar.trim())) {
            campos.avatar = 'La URL del avatar debe empezar con http:// o https://';
        }
    }

    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    //consulta a la base de datos: el usuario sale de la sesión, nunca del body
    const usuarioDb = await User.findById(usuario.id);

    if (!usuarioDb || !usuarioDb.activo) {
        throw new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión');
    }

    //aplicar solo lo que vino
    if (nombre !== undefined) {
        usuarioDb.nombre = nombre.trim();
    }
    if (biografia !== undefined) {
        usuarioDb.biografia = biografia === null ? '' : biografia.trim();
    }
    if (avatar !== undefined) {
        usuarioDb.avatar = avatar === null ? '' : avatar.trim();
    }

    //save() vuelve a correr las validaciones del modelo
    await usuarioDb.save();

    //mis datos, nunca el hash
    return usuarioPublico(usuarioDb);
};

module.exports = { obtenerPerfilPublico, actualizarMiPerfil };
