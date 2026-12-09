/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Reglas de comentarios: comentar solo en artículos publicados, ocultar/
 * mostrar (autor del artículo o admin) y borrar (solo quien lo escribió).
 */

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

const textoDeFiltro = (valor) => {
    if (typeof valor === 'string') {
        return valor.trim();
    }
    return '';
};

const POBLAR_AUTOR = { path: 'autor', select: 'nombre username avatar' };
const POBLAR_PUBLICACION = { path: 'publicacion', select: 'titulo slug' };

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

const buscarComentario = async (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Comentario no encontrado');
    }

    const comentario = await Comment.findById(id);
    if (!comentario) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Comentario no encontrado');
    }

    return comentario;
};

const leerEstado = (estado) => {
    if (estado === undefined || estado === '') {
        return undefined;
    }
    if (!ESTADOS.includes(estado)) {
        throw new AppError(400, 'VALIDACION', 'El estado no es válido', { estado: 'Usa visible u oculto' });
    }
    return estado;
};

const listarPaginado = async (filtro, consulta, conPublicacion) => {
    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });

    let poblar = [POBLAR_AUTOR];
    if (conPublicacion) {
        poblar = [POBLAR_AUTOR, POBLAR_PUBLICACION];
    }

    const comentarios = await Comment.find(filtro).sort({ creadoEn: -1, _id: -1 }).skip(saltar).limit(limite).populate(poblar);
    const total = await Comment.countDocuments(filtro);

    const lista = [];
    for (const comentario of comentarios) {
        lista.push(comentarioRespuesta(comentario, conPublicacion));
    }

    return { comentarios: lista, paginacion: crearPaginacion(pagina, limite, total) };
};

const listarComentariosPublicos = async (idPublicacion, consulta) => {
    const publicacion = await buscarPublicacionPublica(idPublicacion);

    const filtro = { publicacion: publicacion._id, estado: 'visible' };

    const autoresInactivos = await User.distinct('_id', { activo: false });
    if (autoresInactivos.length > 0) {
        filtro.autor = { $nin: autoresInactivos };
    }

    const resultado = await listarPaginado(filtro, consulta, false);
    return resultado;
};

const crearComentario = async (idPublicacion, datosComentario, usuario) => {
    const publicacion = await buscarPublicacionPublica(idPublicacion);

    const { texto } = datosComentario || {};

    let textoLimpio = '';
    if (typeof texto === 'string') {
        textoLimpio = texto.trim();
    }

    if (textoLimpio.length < 1) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', { texto: 'El comentario no puede estar vacío' });
    }
    if (textoLimpio.length > MAX_TEXTO) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', { texto: `El comentario no puede pasar de ${MAX_TEXTO} caracteres` });
    }

    const comentario = await Comment.create({
        publicacion: publicacion._id,
        autor: usuario.id,
        texto: textoLimpio,
        estado: 'visible'
    });

    await comentario.populate(POBLAR_AUTOR);
    return comentarioRespuesta(comentario, false);
};

const moderarComentario = async (id, datosEstado, usuario) => {
    const comentario = await buscarComentario(id);

    if (usuario.rol !== 'admin') {
        const publicacion = await Post.findById(comentario.publicacion).select('autor');
        if (!publicacion || String(publicacion.autor) !== String(usuario.id)) {
            throw new AppError(403, 'SIN_PERMISO', 'Solo el autor del artículo o un administrador puede moderar este comentario');
        }
    }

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

const borrarComentario = async (id, usuario) => {
    const comentario = await buscarComentario(id);

    verificarPropiedad(comentario.autor, usuario);

    await comentario.deleteOne();
};

const listarMisComentarios = async (consulta, usuario) => {
    let estadoPedido;
    if (consulta) {
        estadoPedido = consulta.estado;
    }
    const estado = leerEstado(estadoPedido);

    const misPublicaciones = await Post.distinct('_id', { autor: usuario.id });

    const filtro = { publicacion: { $in: misPublicaciones } };
    if (estado) {
        filtro.estado = estado;
    }

    const resultado = await listarPaginado(filtro, consulta, true);
    return resultado;
};

const listarComentariosAdmin = async (consulta) => {
    const { estado, buscar, autor, publicacion } = consulta || {};

    const filtro = {};
    const estadoLeido = leerEstado(estado);
    if (estadoLeido) {
        filtro.estado = estadoLeido;
    }

    const textoBuscar = textoDeFiltro(buscar);
    if (textoBuscar) {
        filtro.texto = crearRegexSinTildes(textoBuscar);
    }

    const filtroAutor = filtroNombreOUsername(textoDeFiltro(autor));
    if (filtroAutor) {
        const autoresEncontrados = await User.distinct('_id', filtroAutor);
        filtro.autor = { $in: autoresEncontrados };
    }

    const textoPublicacion = textoDeFiltro(publicacion);
    if (textoPublicacion) {
        const publicacionesEncontradas = await Post.distinct('_id', { titulo: crearRegexSinTildes(textoPublicacion) });
        filtro.publicacion = { $in: publicacionesEncontradas };
    }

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
