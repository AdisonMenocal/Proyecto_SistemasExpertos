// Servicio de comentarios · RF-15 · RN-14, RN-15, RN-16

const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const verificarPropiedad = require('../utils/verificarPropiedad');
const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');
const { buscarPublicacionPublica } = require('./post.service');
const { crearRegexSinTildes, filtroNombreOUsername } = require('../utils/busqueda');

const ESTADOS = ['visible', 'oculto'];
const MAX_TEXTO = 1000;

// lee un filtro de la dirección como texto; si llega repetido (?a=1&a=2 → lista) se ignora
const textoDeFiltro = (valor) => {
    if (typeof valor === 'string') {
        return valor.trim();
    }
    return '';
};

// datos que se piden junto al comentario (solo los de CONTRATO.md §4.8)
const POBLAR_AUTOR = { path: 'autor', select: 'nombre username avatar' };
const POBLAR_PUBLICACION = { path: 'publicacion', select: 'titulo slug' };

// datos de un comentario (CONTRATO.md §4.8)
// conPublicacion = true solo en los listados del panel (/me/comments y /admin/comments)
const comentarioRespuesta = (comentario, conPublicacion) => {
    let autor = null;
    if (comentario.autor) {
        autor = {
            nombre: comentario.autor.nombre,
            username: comentario.autor.username,
            avatar: comentario.autor.avatar
        };
    }

    const respuesta = {
        id: String(comentario._id),
        texto: comentario.texto,
        estado: comentario.estado,
        creadoEn: comentario.creadoEn,
        autor: autor
    };

    if (conPublicacion) {
        let publicacion = null;
        if (comentario.publicacion) {
            publicacion = {
                id: String(comentario.publicacion._id),
                titulo: comentario.publicacion.titulo,
                slug: comentario.publicacion.slug
            };
        }
        respuesta.publicacion = publicacion;
    }

    return respuesta;
};

// busca un comentario por id (si no existe o el id no es válido → 404)
const buscarComentario = async (id) => {
    //si el id no tiene formato válido, no existe
    if (!mongoose.isValidObjectId(id)) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Comentario no encontrado');
    }

    //consulta a la base de datos
    const comentario = await Comment.findById(id);
    if (!comentario) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Comentario no encontrado');
    }

    return comentario;
};

// ?estado= opcional del panel: visible | oculto (otro valor → 400)
const leerEstado = (estado) => {
    if (estado === undefined || estado === '') {
        return undefined;
    }
    if (!ESTADOS.includes(estado)) {
        throw new AppError(400, 'VALIDACION', 'El estado no es válido', { estado: 'Usa visible u oculto' });
    }
    return estado;
};

// lista paginada (20 por defecto, máximo 50), del más reciente al más antiguo
const listarPaginado = async (filtro, consulta, conPublicacion) => {
    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

    let poblar = [POBLAR_AUTOR];
    if (conPublicacion) {
        poblar = [POBLAR_AUTOR, POBLAR_PUBLICACION];
    }

    //consulta a la base de datos
    const comentarios = await Comment.find(filtro).sort({ creadoEn: -1, _id: -1 }).skip(saltar).limit(limite).populate(poblar);
    const total = await Comment.countDocuments(filtro);

    const lista = [];
    for (const comentario of comentarios) {
        lista.push(comentarioRespuesta(comentario, conPublicacion));
    }

    return { comentarios: lista, paginacion: crearPaginacion(pagina, limite, total) };
};

// GET /api/posts/:id/comments · solo comentarios visibles de un artículo público (RF-15)
const listarComentariosPublicos = async (idPublicacion, consulta) => {
    //RN-14: si el artículo no es público → 404
    const publicacion = await buscarPublicacionPublica(idPublicacion);

    const filtro = { publicacion: publicacion._id, estado: 'visible' };

    //RN-16: los comentarios de cuentas desactivadas dejan de verse (no se borran)
    const autoresInactivos = await User.distinct('_id', { activo: false });
    if (autoresInactivos.length > 0) {
        filtro.autor = { $nin: autoresInactivos };
    }

    const resultado = await listarPaginado(filtro, consulta, false);
    return resultado;
};

// POST /api/posts/:id/comments · { texto } (RN-14)
const crearComentario = async (idPublicacion, datosComentario, usuario) => {
    //RN-14: solo en artículos públicos (si no → 404)
    const publicacion = await buscarPublicacionPublica(idPublicacion);

    //destructuracion de objetos
    const { texto } = datosComentario || {};

    let textoLimpio = '';
    if (typeof texto === 'string') {
        textoLimpio = texto.trim();
    }

    //validaciones
    if (textoLimpio.length < 1) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', { texto: 'El comentario no puede estar vacío' });
    }
    if (textoLimpio.length > MAX_TEXTO) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', { texto: `El comentario no puede pasar de ${MAX_TEXTO} caracteres` });
    }

    //guardar: el autor sale de la sesión, nunca del body
    const comentario = await Comment.create({
        publicacion: publicacion._id,
        autor: usuario.id,
        texto: textoLimpio,
        estado: 'visible'
    });

    await comentario.populate(POBLAR_AUTOR);
    return comentarioRespuesta(comentario, false);
};

// PATCH /api/comments/:id/status · { estado: visible | oculto } (RN-15)
// orden de revisión: 404 (no existe) → 403 (no puede moderar) → 400 (estado inválido)
const moderarComentario = async (id, datosEstado, usuario) => {
    const comentario = await buscarComentario(id);

    //RN-15: solo el autor del artículo o un admin
    if (usuario.rol !== 'admin') {
        const publicacion = await Post.findById(comentario.publicacion).select('autor');
        if (!publicacion || String(publicacion.autor) !== String(usuario.id)) {
            throw new AppError(403, 'SIN_PERMISO', 'Solo el autor del artículo o un administrador puede moderar este comentario');
        }
    }

    //destructuracion de objetos
    const { estado } = datosEstado || {};

    if (!ESTADOS.includes(estado)) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', { estado: 'Envía estado: visible u oculto' });
    }

    comentario.estado = estado;
    await comentario.save();
    await comentario.populate(POBLAR_AUTOR);

    let mensaje = 'Comentario visible';
    if (estado === 'oculto') {
        mensaje = 'Comentario ocultado';
    }

    return { comentario: comentarioRespuesta(comentario, false), mensaje: mensaje };
};

// DELETE /api/comments/:id · solo quien lo escribió (RN-15: el autor del artículo y el admin solo ocultan)
const borrarComentario = async (id, usuario) => {
    const comentario = await buscarComentario(id);

    //RN-06: si no es suyo → 403
    verificarPropiedad(comentario.autor, usuario);

    await comentario.deleteOne();
};

// GET /api/me/comments · comentarios recibidos en MIS artículos (de cualquier estado)
const listarMisComentarios = async (consulta, usuario) => {
    let estadoPedido;
    if (consulta) {
        estadoPedido = consulta.estado;
    }
    const estado = leerEstado(estadoPedido);

    //consulta a la base de datos: ids de mis artículos
    const misPublicaciones = await Post.distinct('_id', { autor: usuario.id });

    const filtro = { publicacion: { $in: misPublicaciones } };
    if (estado) {
        filtro.estado = estado;
    }

    const resultado = await listarPaginado(filtro, consulta, true);
    return resultado;
};

// GET /api/admin/comments · igual que /me/comments pero de TODOS los artículos (solo admin)
// M12: además ?buscar= (texto del comentario), ?autor= (quien comentó) y ?publicacion= (título), sin tildes
const listarComentariosAdmin = async (consulta) => {
    //destructuracion de objetos
    const { estado, buscar, autor, publicacion } = consulta || {};

    const filtro = {};
    const estadoLeido = leerEstado(estado);
    if (estadoLeido) {
        filtro.estado = estadoLeido;
    }

    //texto del comentario, sin importar mayúsculas ni tildes
    const textoBuscar = textoDeFiltro(buscar);
    if (textoBuscar) {
        filtro.texto = crearRegexSinTildes(textoBuscar);
    }

    //quien comentó, por nombre o username, parcial (activos o no: el admin ve todo)
    const filtroAutor = filtroNombreOUsername(textoDeFiltro(autor));
    if (filtroAutor) {
        //consulta a la base de datos
        const autoresEncontrados = await User.distinct('_id', filtroAutor);
        filtro.autor = { $in: autoresEncontrados };
    }

    //título de la publicación, parcial
    const textoPublicacion = textoDeFiltro(publicacion);
    if (textoPublicacion) {
        //consulta a la base de datos
        const publicacionesEncontradas = await Post.distinct('_id', { titulo: crearRegexSinTildes(textoPublicacion) });
        filtro.publicacion = { $in: publicacionesEncontradas };
    }

    //sin coincidencias, $in: [] no encuentra nada → lista vacía (no es error)
    const resultado = await listarPaginado(filtro, consulta, true);
    return resultado;
};

module.exports = {
    listarComentariosPublicos,
    crearComentario,
    moderarComentario,
    borrarComentario,
    listarMisComentarios,
    listarComentariosAdmin,
    comentarioRespuesta
};
