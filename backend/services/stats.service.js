// Servicio de métricas · RF-06 (dashboard del autor y panel del admin)

const User = require('../models/User');
const Blog = require('../models/Blog');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Reaction = require('../models/Reaction');

// GET /api/me/stats · números del autor que inició sesión
const obtenerMisEstadisticas = async (usuario) => {
    //el autor sale de la sesión, nunca del body
    const autor = usuario.id;

    //conteo de mis publicaciones por estado
    const publicados = await Post.countDocuments({ autor: autor, estado: 'publicado' });
    const borradores = await Post.countDocuments({ autor: autor, estado: 'borrador' });
    const archivados = await Post.countDocuments({ autor: autor, estado: 'archivado' });

    //ids de todas mis publicaciones (solo el _id)
    const misPublicaciones = await Post.find({ autor: autor }).select('_id');
    const idsPublicaciones = misPublicaciones.map((publicacion) => publicacion._id);

    //comentarios (visibles y ocultos) y «me gusta» que recibieron mis publicaciones
    const comentarios = await Comment.countDocuments({ publicacion: { $in: idsPublicaciones } });
    const meGusta = await Reaction.countDocuments({ publicacion: { $in: idsPublicaciones }, tipo: 'meGusta' });

    return { publicados, borradores, archivados, comentarios, meGusta };
};

// GET /api/admin/stats · números generales de la plataforma
const obtenerEstadisticasGenerales = async () => {
    //consultas a la base de datos, una por línea
    const usuarios = await User.countDocuments();
    const blogs = await Blog.countDocuments();
    const publicaciones = await Post.countDocuments();
    const publicacionesPublicadas = await Post.countDocuments({ estado: 'publicado' });
    const comentarios = await Comment.countDocuments();

    return { usuarios, blogs, publicaciones, publicacionesPublicadas, comentarios };
};

module.exports = { obtenerMisEstadisticas, obtenerEstadisticasGenerales };
