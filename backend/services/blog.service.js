/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Reglas de blogs: un blog por usuario, slug único, validación de nombre,
 * descripción e imagen, edición solo del dueño y blog público por slug.
 */

const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const AppError = require('../utils/AppError');
const verificarPropiedad = require('../utils/verificarPropiedad');
const { crearSlug, crearSlugUnico } = require('../utils/slug');
const { PATRON_URL } = require('../models/comun');

const POBLAR_AUTOR = { path: 'autor', select: 'nombre username avatar biografia activo' };

const blogPublico = (blog) => {
    let autor = null;
    if (blog.autor) {
        autor = {
            nombre: blog.autor.nombre,
            username: blog.autor.username,
            avatar: blog.autor.avatar,
            biografia: blog.autor.biografia
        };
    }

    return {
        id: String(blog._id),
        nombre: blog.nombre,
        descripcion: blog.descripcion,
        slug: blog.slug,
        imagen: blog.imagen,
        activo: blog.activo,
        creadoEn: blog.creadoEn,
        autor: autor
    };
};

const validarDatosBlog = (nombre, descripcion, imagen, esNuevo) => {
    const campos = {};

    if (esNuevo || nombre !== undefined) {
        if (typeof nombre !== 'string' || nombre.trim() === '') {
            campos.nombre = 'El nombre del blog es obligatorio';
        } else if (nombre.trim().length < 3 || nombre.trim().length > 60) {
            campos.nombre = 'El nombre del blog debe tener de 3 a 60 caracteres';
        }
    }

    if (descripcion !== undefined && descripcion !== null) {
        if (typeof descripcion !== 'string') {
            campos.descripcion = 'La descripción debe ser un texto';
        } else if (descripcion.trim().length > 300) {
            campos.descripcion = 'La descripción no puede pasar de 300 caracteres';
        }
    }

    if (imagen !== undefined && imagen !== null && imagen !== '') {
        if (typeof imagen !== 'string') {
            campos.imagen = 'La imagen debe ser una URL';
        } else if (imagen.trim().length > 500) {
            campos.imagen = 'La URL de la imagen no puede pasar de 500 caracteres';
        } else if (!PATRON_URL.test(imagen.trim())) {
            campos.imagen = 'La URL de la imagen debe empezar con http:// o https://';
        }
    }

    return campos;
};

const crearBlog = async (datosBlog, usuario) => {
    const { nombre, descripcion, imagen, slug } = datosBlog || {};

    const blogExistente = await Blog.findOne({ autor: usuario.id });

    if (blogExistente) {
        throw new AppError(409, 'CONFLICTO', 'Ya tienes un blog');
    }

    const campos = validarDatosBlog(nombre, descripcion, imagen, true);

    let slugPropuesto = null;
    if (slug !== undefined && slug !== null && slug !== '') {
        if (typeof slug !== 'string') {
            campos.slug = 'La dirección debe ser un texto';
        } else if (crearSlug(slug).length < 3 || crearSlug(slug).length > 60) {
            campos.slug = 'La dirección debe tener de 3 a 60 caracteres (letras, números y guiones)';
        } else {
            slugPropuesto = crearSlug(slug);
        }
    }

    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    let slugFinal;
    if (slugPropuesto) {
        const slugOcupado = await Blog.findOne({ slug: slugPropuesto });

        if (slugOcupado) {
            throw new AppError(409, 'CONFLICTO', 'Esa dirección ya está en uso', { slug: 'Esa dirección ya está en uso' });
        }
        slugFinal = slugPropuesto;
    } else {
        let base = crearSlug(nombre).slice(0, 55);
        if (base.length < 3) {
            base = `blog-${base}`;
        }
        slugFinal = await crearSlugUnico(base, Blog);
    }

    let descripcionLimpia = '';
    if (typeof descripcion === 'string') {
        descripcionLimpia = descripcion.trim();
    }

    let imagenLimpia = '';
    if (typeof imagen === 'string') {
        imagenLimpia = imagen.trim();
    }

    let blog;
    try {
        blog = await Blog.create({
            autor: usuario.id,
            nombre: nombre.trim(),
            descripcion: descripcionLimpia,
            imagen: imagenLimpia,
            slug: slugFinal,
            activo: true
        });
    } catch (error) {
        if (error && error.code === 11000 && error.keyPattern && error.keyPattern.autor) {
            throw new AppError(409, 'CONFLICTO', 'Ya tienes un blog');
        }
        if (error && error.code === 11000 && error.keyPattern && error.keyPattern.slug) {
            throw new AppError(409, 'CONFLICTO', 'Esa dirección ya está en uso', { slug: 'Esa dirección ya está en uso' });
        }
        throw error;
    }

    await blog.populate(POBLAR_AUTOR);
    return blogPublico(blog);
};

const obtenerMiBlog = async (usuario) => {
    const blog = await Blog.findOne({ autor: usuario.id }).populate(POBLAR_AUTOR);

    if (!blog) {
        return null;
    }

    return blogPublico(blog);
};

const editarBlog = async (id, datosBlog, usuario) => {
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    const blog = await Blog.findById(id);

    if (!blog) {
        return null;
    }

    verificarPropiedad(blog.autor, usuario);

    const { nombre, descripcion, imagen, slug } = datosBlog || {};

    const campos = validarDatosBlog(nombre, descripcion, imagen, false);

    let slugNuevo = null;
    if (slug !== undefined && slug !== null && slug !== '') {
        if (typeof slug !== 'string') {
            campos.slug = 'La dirección debe ser un texto';
        } else if (crearSlug(slug).length < 3 || crearSlug(slug).length > 60) {
            campos.slug = 'La dirección debe tener de 3 a 60 caracteres (letras, números y guiones)';
        } else {
            slugNuevo = crearSlug(slug);
        }
    }

    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    if (slugNuevo && slugNuevo !== blog.slug) {
        const slugOcupado = await Blog.findOne({ slug: slugNuevo, _id: { $ne: blog._id } });

        if (slugOcupado) {
            throw new AppError(409, 'CONFLICTO', 'Esa dirección ya está en uso', { slug: 'Esa dirección ya está en uso' });
        }
        blog.slug = slugNuevo;
    }

    if (nombre !== undefined) {
        blog.nombre = nombre.trim();
    }
    if (descripcion !== undefined) {
        blog.descripcion = descripcion === null ? '' : descripcion.trim();
    }
    if (imagen !== undefined) {
        blog.imagen = imagen === null ? '' : imagen.trim();
    }

    try {
        await blog.save();
    } catch (error) {
        if (error && error.code === 11000 && error.keyPattern && error.keyPattern.autor) {
            throw new AppError(409, 'CONFLICTO', 'Ya tienes un blog');
        }
        if (error && error.code === 11000 && error.keyPattern && error.keyPattern.slug) {
            throw new AppError(409, 'CONFLICTO', 'Esa dirección ya está en uso', { slug: 'Esa dirección ya está en uso' });
        }
        throw error;
    }

    await blog.populate(POBLAR_AUTOR);
    return blogPublico(blog);
};

const obtenerBlogPublico = async (slug) => {
    const blog = await Blog.findOne({ slug: slug.trim().toLowerCase(), activo: true }).populate(POBLAR_AUTOR);

    if (!blog || !blog.autor || !blog.autor.activo) {
        return null;
    }

    return blogPublico(blog);
};

module.exports = { crearBlog, obtenerMiBlog, editarBlog, obtenerBlogPublico, blogPublico, POBLAR_AUTOR };
