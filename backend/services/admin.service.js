// Servicio de administración · RF-17 · RN-16, RN-17, RN-18

const mongoose = require('mongoose');
const User = require('../models/User');
const Blog = require('../models/Blog');
const Post = require('../models/Post');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const { usuarioPublico } = require('./auth.service');
const { blogPublico, POBLAR_AUTOR } = require('./blog.service');
const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');
const { crearRegexSinTildes, filtroNombreOUsername } = require('../utils/busqueda');
const { crearSlug } = require('../utils/slug');

const ROLES = ['autor', 'admin'];
const ESTADOS = ['borrador', 'publicado', 'archivado'];

// lee un filtro de la dirección como texto; si llega repetido (?a=1&a=2 → lista) se ignora
const textoDeFiltro = (valor) => {
    if (typeof valor === 'string') {
        return valor.trim();
    }
    return '';
};

// filtro de sí/no (?activo=true, ?oculto=false): devuelve true, false o undefined (sin filtro)
// otro valor → 400 con el campo que falló (M12)
const leerSiNo = (valor, nombreCampo) => {
    const texto = textoDeFiltro(valor);
    if (texto === '') {
        return undefined;
    }
    if (texto === 'true') {
        return true;
    }
    if (texto === 'false') {
        return false;
    }

    const campos = {};
    campos[nombreCampo] = 'Usa true o false';
    throw new AppError(400, 'VALIDACION', `El filtro ${nombreCampo} no es válido`, campos);
};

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

// GET /api/admin/users · ?buscar=&rol=&activo=&pagina=&limite= (por defecto 20, máximo 50)
const listarUsuarios = async (consulta) => {
    //destructuracion de objetos
    const { buscar, rol, activo } = consulta || {};

    const filtro = {};

    //M12: búsqueda en nombre, username o correo, sin importar mayúsculas ni tildes
    const textoBuscar = textoDeFiltro(buscar);
    if (textoBuscar) {
        filtro.$or = [
            { nombre: crearRegexSinTildes(textoBuscar) },
            { username: crearRegexSinTildes(textoBuscar) },
            { correo: crearRegexSinTildes(textoBuscar) }
        ];
    }

    //M12: rol (autor | admin)
    const textoRol = textoDeFiltro(rol);
    if (textoRol) {
        if (!ROLES.includes(textoRol)) {
            throw new AppError(400, 'VALIDACION', 'El rol no es válido', { rol: 'Usa autor o admin' });
        }
        filtro.rol = textoRol;
    }

    //M12: activo (true | false)
    const activoPedido = leerSiNo(activo, 'activo');
    if (activoPedido !== undefined) {
        filtro.activo = activoPedido;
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

// GET /api/admin/blogs · ?buscar=&activo=&pagina=&limite= (por defecto 20, máximo 50)
const listarBlogs = async (consulta) => {
    //destructuracion de objetos
    const { buscar, activo } = consulta || {};

    const filtro = {};

    //M12: activo (true | false)
    const activoPedido = leerSiNo(activo, 'activo');
    if (activoPedido !== undefined) {
        filtro.activo = activoPedido;
    }

    //M12: búsqueda en nombre o slug del blog, o en nombre/username del dueño (sin mayúsculas ni tildes)
    const textoBuscar = textoDeFiltro(buscar);
    if (textoBuscar) {
        const condiciones = [
            { nombre: crearRegexSinTildes(textoBuscar) },
            { slug: crearRegexSinTildes(textoBuscar) }
        ];

        //consulta a la base de datos: dueños que coinciden (activos o no: el admin ve todo)
        const filtroDuenos = filtroNombreOUsername(textoBuscar);
        if (filtroDuenos) {
            const duenosQueCoinciden = await User.distinct('_id', filtroDuenos);
            if (duenosQueCoinciden.length > 0) {
                condiciones.push({ autor: { $in: duenosQueCoinciden } });
            }
        }

        filtro.$or = condiciones;
    }

    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

    //consultas a la base de datos: blogs (activos e inactivos, según el filtro) con su dueño
    const blogs = await Blog.find(filtro).sort({ creadoEn: -1, _id: -1 }).skip(saltar).limit(limite).populate(POBLAR_AUTOR);
    const total = await Blog.countDocuments(filtro);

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

// GET /api/admin/posts · ?estado=&buscar=&autor=&categoria=&oculto=&pagina=&limite= (por defecto 20, máximo 50)
const listarPublicaciones = async (consulta) => {
    //destructuracion de objetos
    const { estado, buscar, autor, categoria, oculto } = consulta || {};

    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

    //de cualquier autor y estado; filtro opcional por estado
    const filtro = {};
    if (estado !== undefined && estado !== '') {
        if (!ESTADOS.includes(estado)) {
            throw new AppError(400, 'VALIDACION', 'El estado no es válido', { estado: 'Usa borrador, publicado o archivado' });
        }
        filtro.estado = estado;
    }

    //M12: oculto (true | false) → marca ocultoPorAdmin (false incluye las que no tienen la marca)
    const ocultoPedido = leerSiNo(oculto, 'oculto');
    if (ocultoPedido === true) {
        filtro.ocultoPorAdmin = true;
    }
    if (ocultoPedido === false) {
        filtro.ocultoPorAdmin = { $ne: true };
    }

    //M12: búsqueda en el título, sin importar mayúsculas ni tildes
    const textoBuscar = textoDeFiltro(buscar);
    if (textoBuscar) {
        filtro.titulo = crearRegexSinTildes(textoBuscar);
    }

    //M12: autor por nombre o username, parcial (activos o no: el admin ve todo); sin coincidencias → lista vacía
    const filtroAutor = filtroNombreOUsername(textoDeFiltro(autor));
    if (filtroAutor) {
        const autoresEncontrados = await User.distinct('_id', filtroAutor);
        if (autoresEncontrados.length === 0) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.autor = { $in: autoresEncontrados };
    }

    //M12: categoría por slug (activa o no); si no existe → lista vacía
    const textoCategoria = textoDeFiltro(categoria);
    if (textoCategoria) {
        const categoriaEncontrada = await Category.findOne({ slug: crearSlug(textoCategoria) }).select('_id');
        if (!categoriaEncontrada) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.categoria = categoriaEncontrada._id;
    }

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
