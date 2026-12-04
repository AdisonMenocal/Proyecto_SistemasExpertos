// Controlador de comentarios
// Solo recibe la petición, llama al servicio y responde con el formato de CONTRATO.md.
// Los errores los atrapa asyncHandler (en la ruta) y los responde el manejador central.

const commentService = require('../services/comment.service');
const responder = require('../utils/respuesta');

// GET /api/posts/:id/comments → 200 lista + paginacion
const listarComentariosPublicos = async (req, res) => {
  const { comentarios, paginacion } = await commentService.listarComentariosPublicos(req.params.id, req.query);
  return responder(res, 200, 'Consulta exitosa', comentarios, paginacion);
};

// POST /api/posts/:id/comments { texto } → 201
const crearComentario = async (req, res) => {
  const comentario = await commentService.crearComentario(req.params.id, req.body, req.usuario);
  return responder(res, 201, 'Comentario publicado', comentario);
};

// PATCH /api/comments/:id/status { estado } → 200
const moderarComentario = async (req, res) => {
  const { comentario, mensaje } = await commentService.moderarComentario(req.params.id, req.body, req.usuario);
  return responder(res, 200, mensaje, comentario);
};

// DELETE /api/comments/:id → 200 data null (CONTRATO.md §7.5)
const borrarComentario = async (req, res) => {
  await commentService.borrarComentario(req.params.id, req.usuario);
  return responder(res, 200, 'Comentario eliminado', null);
};

// GET /api/me/comments → 200 lista + paginacion
const listarMisComentarios = async (req, res) => {
  const { comentarios, paginacion } = await commentService.listarMisComentarios(req.query, req.usuario);
  return responder(res, 200, 'Consulta exitosa', comentarios, paginacion);
};

// GET /api/admin/comments → 200 lista + paginacion
const listarComentariosAdmin = async (req, res) => {
  const { comentarios, paginacion } = await commentService.listarComentariosAdmin(req.query);
  return responder(res, 200, 'Consulta exitosa', comentarios, paginacion);
};

module.exports = {
  listarComentariosPublicos,
  crearComentario,
  moderarComentario,
  borrarComentario,
  listarMisComentarios,
  listarComentariosAdmin,
};
