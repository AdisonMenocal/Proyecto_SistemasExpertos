// Servicio de administración · RF-17 · RN-16, RN-17

const mongoose = require('mongoose');
const User = require('../models/User');
const Blog = require('../models/Blog');
const AppError = require('../utils/AppError');
const { usuarioPublico } = require('./auth.service');
const { blogPublico, POBLAR_AUTOR } = require('./blog.service');
const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');

const ROLES = ['autor', 'admin'];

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

module.exports = { listarUsuarios, actualizarUsuario, listarBlogs, cambiarEstadoBlog };
