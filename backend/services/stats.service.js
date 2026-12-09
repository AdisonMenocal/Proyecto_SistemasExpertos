/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Cálculo de métricas: publicaciones por estado, comentarios y «me gusta»
 * del autor, y totales generales de la plataforma para el administrador.
 */

const User = require('../models/User');
const Blog = require('../models/Blog');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Reaction = require('../models/Reaction');

const obtenerMisEstadisticas = async (usuario) => {
    const autor = usuario.id;

    const publicados = await Post.countDocuments({ autor: autor, estado: 'publicado' });
    const borradores = await Post.countDocuments({ autor: autor, estado: 'borrador' });
    const archivados = await Post.countDocuments({ autor: autor, estado: 'archivado' });

    const misPublicaciones = await Post.find({ autor: autor }).select('_id');
    const idsPublicaciones = misPublicaciones.map((publicacion) => publicacion._id);

    const comentarios = await Comment.countDocuments({ publicacion: { $in: idsPublicaciones } });
    const meGusta = await Reaction.countDocuments({ publicacion: { $in: idsPublicaciones }, tipo: 'meGusta' });

    return { publicados, borradores, archivados, comentarios, meGusta };
};

const obtenerEstadisticasGenerales = async () => {
    const usuarios = await User.countDocuments();
    const blogs = await Blog.countDocuments();
    const publicaciones = await Post.countDocuments();
    const publicacionesPublicadas = await Post.countDocuments({ estado: 'publicado' });
    const comentarios = await Comment.countDocuments();

    return { usuarios, blogs, publicaciones, publicacionesPublicadas, comentarios };
};

module.exports = { obtenerMisEstadisticas, obtenerEstadisticasGenerales };
