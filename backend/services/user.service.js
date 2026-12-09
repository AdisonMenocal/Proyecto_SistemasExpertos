/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Reglas de perfil: perfil público por username (sin datos privados) y
 * edición de nombre, biografía y avatar del usuario con sesión.
 */

const User = require('../models/User');
const Blog = require('../models/Blog');
const AppError = require('../utils/AppError');
const { usuarioPublico } = require('./auth.service');
const { PATRON_URL } = require('../models/comun');

const obtenerPerfilPublico = async (username) => {
    const usuario = await User.findOne({ username: username.trim().toLowerCase(), activo: true });

    if (!usuario) {
        return null;
    }

    const blog = await Blog.findOne({ autor: usuario._id, activo: true }).select('nombre slug');

    let blogResumido = null;
    if (blog) {
        blogResumido = { nombre: blog.nombre, slug: blog.slug };
    }

    return {
        nombre: usuario.nombre,
        username: usuario.username,
        biografia: usuario.biografia,
        avatar: usuario.avatar,
        blog: blogResumido
    };
};

const actualizarMiPerfil = async (datosPerfil, usuario) => {
    const { nombre, biografia, avatar } = datosPerfil || {};

    const campos = {};

    if (nombre !== undefined) {
        if (typeof nombre !== 'string' || nombre.trim() === '') {
            campos.nombre = 'El nombre es obligatorio';
        } else if (nombre.trim().length < 2 || nombre.trim().length > 60) {
            campos.nombre = 'El nombre debe tener de 2 a 60 caracteres';
        }
    }

    if (biografia !== undefined && biografia !== null) {
        if (typeof biografia !== 'string') {
            campos.biografia = 'La biografía debe ser un texto';
        } else if (biografia.trim().length > 300) {
            campos.biografia = 'La biografía no puede pasar de 300 caracteres';
        }
    }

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

    const usuarioDb = await User.findById(usuario.id);

    if (!usuarioDb || !usuarioDb.activo) {
        throw new AppError(401, 'NO_AUTENTICADO', 'Debes iniciar sesión');
    }

    if (nombre !== undefined) {
        usuarioDb.nombre = nombre.trim();
    }
    if (biografia !== undefined) {
        usuarioDb.biografia = biografia === null ? '' : biografia.trim();
    }
    if (avatar !== undefined) {
        usuarioDb.avatar = avatar === null ? '' : avatar.trim();
    }

    await usuarioDb.save();

    return usuarioPublico(usuarioDb);
};

module.exports = { obtenerPerfilPublico, actualizarMiPerfil };
