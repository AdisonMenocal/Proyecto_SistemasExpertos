// Servicio de blogs · RF-04, RF-05, RF-20 · RN-02, RN-03, RN-06

const mongoose = require('mongoose');
const Blog = require('../models/Blog');
const AppError = require('../utils/AppError');
const verificarPropiedad = require('../utils/verificarPropiedad');
const { crearSlug, crearSlugUnico } = require('../utils/slug');
const { PATRON_URL } = require('../models/comun');

// datos del dueño que se piden junto al blog ("activo" solo se usa para revisar, no se envía)
// (también lo usa admin.service.js)
const POBLAR_AUTOR = { path: 'autor', select: 'nombre username avatar biografia activo' };

// datos de un blog (CONTRATO.md §4.4); el autor trae biografía
// (también lo usa admin.service.js)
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

// revisa nombre, descripción e imagen (se usa igual al crear y al editar)
// esNuevo = true → el nombre es obligatorio; al editar solo se revisa lo que viene
const validarDatosBlog = (nombre, descripcion, imagen, esNuevo) => {
    const campos = {};

    if (esNuevo || nombre !== undefined) {
        if (typeof nombre !== 'string' || nombre.trim() === '') {
            campos.nombre = 'El nombre del blog es obligatorio';
        } else if (nombre.trim().length < 3 || nombre.trim().length > 60) {
            campos.nombre = 'El nombre del blog debe tener de 3 a 60 caracteres';
        }
    }

    //descripción: máximo 300 (null = dejarla vacía)
    if (descripcion !== undefined && descripcion !== null) {
        if (typeof descripcion !== 'string') {
            campos.descripcion = 'La descripción debe ser un texto';
        } else if (descripcion.trim().length > 300) {
            campos.descripcion = 'La descripción no puede pasar de 300 caracteres';
        }
    }

    //imagen: URL http(s) de máximo 500 caracteres ('' o null = sin imagen)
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

// POST /api/blogs · { nombre, descripcion, imagen, slug } (RN-02, RN-03)
const crearBlog = async (datosBlog, usuario) => {
    //destructuracion de objetos
    const { nombre, descripcion, imagen, slug } = datosBlog || {};

    //RN-02: un blog por usuario (el dueño sale de la sesión)
    const blogExistente = await Blog.findOne({ autor: usuario.id });

    if (blogExistente) {
        throw new AppError(409, 'CONFLICTO', 'Ya tienes un blog');
    }

    //validaciones
    const campos = validarDatosBlog(nombre, descripcion, imagen, true);

    //si propone dirección, se normaliza: "Mi Blog Ñandú" → "mi-blog-nandu"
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
        //RN-03: la dirección propuesta no puede estar en uso
        const slugOcupado = await Blog.findOne({ slug: slugPropuesto });

        if (slugOcupado) {
            throw new AppError(409, 'CONFLICTO', 'Esa dirección ya está en uso', { slug: 'Esa dirección ya está en uso' });
        }
        slugFinal = slugPropuesto;
    } else {
        //sin dirección: se genera del nombre (blog-de-ana, blog-de-ana-2...)
        //se corta a 55 letras para que quepa el "-2" sin pasar el máximo de 60
        let base = crearSlug(nombre).slice(0, 55);
        if (base.length < 3) {
            base = `blog-${base}`;   // nombres como "C#" dan un slug muy corto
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

    //guardar: "autor" y "activo" nunca se toman del body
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
        //dos peticiones al mismo tiempo: el índice único responde 11000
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

// GET /api/me/blog · mi blog, o null si todavía no tengo (null NO es error)
const obtenerMiBlog = async (usuario) => {
    //consulta a la base de datos
    const blog = await Blog.findOne({ autor: usuario.id }).populate(POBLAR_AUTOR);

    if (!blog) {
        return null;
    }

    return blogPublico(blog);
};

// PUT /api/blogs/:id · solo cambia nombre, descripcion, imagen y slug (los que vengan)
const editarBlog = async (id, datosBlog, usuario) => {
    //si el id no es válido o no existe, el controlador responde 404 (como en clase)
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    //consulta a la base de datos
    const blog = await Blog.findById(id);

    if (!blog) {
        return null;
    }

    //RN-06: solo el dueño → 403 (antes de revisar el body, para no cambiar nada)
    verificarPropiedad(blog.autor, usuario);

    //destructuracion de objetos
    const { nombre, descripcion, imagen, slug } = datosBlog || {};

    //validaciones: solo de lo que vino
    const campos = validarDatosBlog(nombre, descripcion, imagen, false);

    //slug vacío o null = no se cambia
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

    //RN-03: si cambia la dirección, que no la use OTRO blog
    if (slugNuevo && slugNuevo !== blog.slug) {
        const slugOcupado = await Blog.findOne({ slug: slugNuevo, _id: { $ne: blog._id } });

        if (slugOcupado) {
            throw new AppError(409, 'CONFLICTO', 'Esa dirección ya está en uso', { slug: 'Esa dirección ya está en uso' });
        }
        blog.slug = slugNuevo;
    }

    //aplicar los cambios (null en descripción o imagen = dejarlas vacías)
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
        //dos peticiones al mismo tiempo: el índice único responde 11000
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

// GET /api/blogs/:slug · solo si el blog y su dueño están activos
const obtenerBlogPublico = async (slug) => {
    //consulta a la base de datos
    const blog = await Blog.findOne({ slug: slug.trim().toLowerCase(), activo: true }).populate(POBLAR_AUTOR);

    //si no existe, está inactivo o su dueño está desactivado, el controlador responde 404
    if (!blog || !blog.autor || !blog.autor.activo) {
        return null;
    }

    return blogPublico(blog);
};

module.exports = { crearBlog, obtenerMiBlog, editarBlog, obtenerBlogPublico, blogPublico, POBLAR_AUTOR };
