// Servicio de métricas · RF-06 · «Consultar métricas básicas» (autor y admin)
// Aquí van las consultas. El controlador solo recibe la petición, llama a estas funciones y responde.

const { User, Blog, Post, Comment, Reaction } = require('../models');

/**
 * GET /api/me/stats · Estadísticas del autor (CONTRATO.md §4.10)
 * Sus artículos por estado + comentarios y «me gusta» que recibieron TODOS sus artículos.
 * @param {object} usuario req.usuario (el autor sale de la sesión)
 */
const obtenerMisEstadisticas = async (usuario) => {
  const autor = usuario.id;

  // 1. Conteos por estado y los ids de todos sus artículos, todo a la vez
  const [publicados, borradores, archivados, idsPublicaciones] = await Promise.all([
    Post.countDocuments({ autor, estado: 'publicado' }),
    Post.countDocuments({ autor, estado: 'borrador' }),
    Post.countDocuments({ autor, estado: 'archivado' }),
    Post.distinct('_id', { autor })
  ]);

  // 2. Comentarios (visibles y ocultos) y «me gusta» recibidos en esos artículos
  const [comentarios, meGusta] = await Promise.all([
    Comment.countDocuments({ publicacion: { $in: idsPublicaciones } }),
    Reaction.countDocuments({ publicacion: { $in: idsPublicaciones }, tipo: 'meGusta' })
  ]);

  return { publicados, borradores, archivados, comentarios, meGusta };
};

/**
 * GET /api/admin/stats · Estadísticas generales (CONTRATO.md §4.10)
 * Los cinco conteos se ejecutan en paralelo para que responda rápido.
 */
const obtenerEstadisticasGenerales = async () => {
  const [usuarios, blogs, publicaciones, publicacionesPublicadas, comentarios] = await Promise.all([
    User.countDocuments(),
    Blog.countDocuments(),
    Post.countDocuments(),
    Post.countDocuments({ estado: 'publicado' }),
    Comment.countDocuments()
  ]);

  return { usuarios, blogs, publicaciones, publicacionesPublicadas, comentarios };
};

module.exports = { obtenerMisEstadisticas, obtenerEstadisticasGenerales };
