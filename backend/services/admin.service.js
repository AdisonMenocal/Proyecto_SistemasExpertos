// Servicio de administración · RF-17 · RN-16, RN-17, RN-18

const mongoose = require('mongoose');
const User = require('../models/User');
const Blog = require('../models/Blog');
const Post = require('../models/Post');
const AppError = require('../utils/AppError');
const { usuarioPublico } = require('./auth.service');
const { blogPublico, POBLAR_AUTOR } = require('./blog.service');
const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');

const ROLES = ['autor', 'admin'];
const ESTADOS = ['borrador', 'publicado', 'archivado'];

// datos que se piden junto a cada publicación (solo lo que muestra CONTRATO.md §4.6)
const POBLAR_PUBLICACION = [
    { path: 'categoria', select: 'nombre slug' },
    { path: 'autor', select: 'nombre username avatar' },
    { path: 'blog', select: 'nombre slug' }
];

// publicación de listado (CONTRATO.md §4.6, sin contenido) + ocultoPorAdmin para el admin
const publicacionModeracion = (publicacion) => {
    let categoria = null;
    if (publicacion.categoria) {
        categoria = { id: String(publicacion.categoria._id), nombre: publicacion.categoria.nombre, slug: publicacion.categoria.slug };
    }

    let autor = null;
    if (publicacion.autor) {
        autor = { nombre: publicacion.autor.nombre, username: publicacion.autor.username, avatar: publicacion.autor.avatar };
    }

    let blog = null;
    if (publicacion.blog) {
        blog = { nombre: publicacion.blog.nombre, slug: publicacion.blog.slug };
    }

    return {
        id: String(publicacion._id),
        titulo: publicacion.titulo,
        slug: publicacion.slug,
        resumen: publicacion.resumen,
        portada: publicacion.portada,
        estado: publicacion.estado,
        fechaPublicacion: publicacion.fechaPublicacion,
        actualizadoEn: publicacion.actualizadoEn,
        etiquetas: publicacion.etiquetas,
        categoria: categoria,
        autor: autor,
        blog: blog,
        ocultoPorAdmin: publicacion.ocultoPorAdmin
    };
};

// ================== USUARIOS ==================

// GET /api/admin/users · ?buscar=&pagina=&limite= (por defecto 20, máximo 50)
const listarUsuarios = async (consulta) => {
    //destructuracion de objetos
    const { buscar } = consulta || {};

    //búsqueda opcional en nombre o correo, sin importar mayúsculas
    const filtro = {};
    if (typeof buscar === 'string' && buscar.trim() !== '') {
        //seguridad: escapar . * + ? etc. para que no funcionen como comodines
        const buscarSeguro = buscar.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filtro.$or = [
            { nombre: { $regex: buscarSeguro, $options: 'i' } },
            { correo: { $regex: buscarSeguro, $options: 'i' } }
        ];
    }

    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

    //consultas a la base de datos: los más recientes primero (_id desempata para que las páginas no repitan)
    const usuarios = await User.find(filtro).sort({ creadoEn: -1, _id: -1 }).skip(saltar).limit(limite);
    const total = await User.countDocuments(filtro);

    return {
        usuarios: usuarios.map((usuario) => usuarioPublico(usuario)),   // nunca incluye el hash
        paginacion: crearPaginacion(pagina, limite, total)
    };
};

// PATCH /api/admin/users/:id · acepta { activo } y/o { rol }
const actualizarUsuario = async (id, datosUsuario, admin) => {
    //el admin no puede modificarse a sí mismo (para no quedarse sin acceso)
    if (String(id) === String(admin.id)) {
        throw new AppError(400, 'VALIDACION', 'No puedes modificar tu propia cuenta');
    }

    //destructuracion de objetos
    const { activo, rol } = datosUsuario || {};

    //validaciones
    if (activo === undefined && rol === undefined) {
        throw new AppError(400, 'VALIDACION', 'Envía activo y/o rol');
    }

    const campos = {};
    if (activo !== undefined && typeof activo !== 'boolean') {
        campos.activo = 'activo debe ser true o false';
    }
    if (rol !== undefined && !ROLES.includes(rol)) {
        campos.rol = 'El rol solo puede ser autor o admin';
    }
    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', campos);
    }

    //si el id no es válido o no existe, el controlador responde 404 (como en clase)
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    //consulta a la base de datos
    const usuario = await User.findById(id);

    if (!usuario) {
        return null;
    }

    //aplicar los cambios
    const cambiaEstado = activo !== undefined && activo !== usuario.activo;
    if (activo !== undefined) {
        usuario.activo = activo;
    }
    if (rol !== undefined) {
        usuario.rol = rol;
    }

    await usuario.save();

    //RN-16: el blog sigue el estado de la cuenta (solo si el estado cambió)
    if (cambiaEstado) {
        await Blog.updateOne({ autor: usuario._id }, { activo: activo });
    }

    return usuarioPublico(usuario);
};

// ================== BLOGS ==================

// GET /api/admin/blogs · ?pagina=&limite= (por defecto 20, máximo 50)
const listarBlogs = async (consulta) => {
    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

    //consultas a la base de datos: todos los blogs (activos e inactivos) con su dueño
    const blogs = await Blog.find().sort({ creadoEn: -1, _id: -1 }).skip(saltar).limit(limite).populate(POBLAR_AUTOR);
    const total = await Blog.countDocuments();

    return {
        blogs: blogs.map((blog) => blogPublico(blog)),
        paginacion: crearPaginacion(pagina, limite, total)
    };
};

// PATCH /api/admin/blogs/:id/status · { activo: true | false }
const cambiarEstadoBlog = async (id, datosBlog) => {
    //destructuracion de objetos
    const { activo } = datosBlog || {};

    if (typeof activo !== 'boolean') {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', { activo: 'activo debe ser true o false' });
    }

    //si el id no es válido o no existe, el controlador responde 404 (como en clase)
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    //consulta a la base de datos
    const blog = await Blog.findById(id);

    if (!blog) {
        return null;
    }

    //guardar el nuevo estado (inactivo = deja de verse en lo público)
    blog.activo = activo;
    await blog.save();

    await blog.populate(POBLAR_AUTOR);
    return blogPublico(blog);
};

// ================== PUBLICACIONES (moderación) ==================

// GET /api/admin/posts · ?estado=&pagina=&limite= (por defecto 20, máximo 50)
const listarPublicaciones = async (consulta) => {
    //destructuracion de objetos
    const { estado } = consulta || {};

    //de cualquier autor y estado; filtro opcional por estado
    const filtro = {};
    if (estado !== undefined && estado !== '') {
        if (!ESTADOS.includes(estado)) {
            throw new AppError(400, 'VALIDACION', 'El estado no es válido', { estado: 'Usa borrador, publicado o archivado' });
        }
        filtro.estado = estado;
    }

    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

    //consultas a la base de datos: las más recientes primero (_id desempata para que las páginas no repitan)
    const publicaciones = await Post.find(filtro).select('-contenido').sort({ creadoEn: -1, _id: -1 }).skip(saltar).limit(limite).populate(POBLAR_PUBLICACION);
    const total = await Post.countDocuments(filtro);

    return {
        publicaciones: publicaciones.map((publicacion) => publicacionModeracion(publicacion)),
        paginacion: crearPaginacion(pagina, limite, total)
    };
};

// PATCH /api/admin/posts/:id/status · { ocultoPorAdmin: true | false } (RN-18)
const moderarPublicacion = async (id, datosModeracion) => {
    //destructuracion de objetos
    const { ocultoPorAdmin } = datosModeracion || {};

    if (typeof ocultoPorAdmin !== 'boolean') {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', { ocultoPorAdmin: 'ocultoPorAdmin debe ser true o false' });
    }

    //si el id no es válido o no existe, el controlador responde 404 (como en clase)
    if (!mongoose.isValidObjectId(id)) {
        return null;
    }

    //solo cambia la marca del admin: el estado que eligió el autor NO se toca
    //timestamps: false → no cambia "actualizadoEn" (no es una edición del autor)
    const publicacion = await Post.findOneAndUpdate(
        { _id: id },
        { ocultoPorAdmin: ocultoPorAdmin },
        { returnDocument: 'after', timestamps: false }
    ).populate(POBLAR_PUBLICACION);

    if (!publicacion) {
        return null;
    }

    return publicacionModeracion(publicacion);
};

module.exports = { listarUsuarios, actualizarUsuario, listarBlogs, cambiarEstadoBlog, listarPublicaciones, moderarPublicacion };
