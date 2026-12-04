// Controlador de reacciones «me gusta»
// Solo recibe la petición, llama al servicio y responde con el formato de CONTRATO.md.

const reactionService = require('../services/reaction.service');
const responder = require('../utils/respuesta');

// GET /api/posts/:id/reactions → 200 { totalMeGusta, meGusta }
const obtenerReacciones = async (req, res) => {
  // req.usuario solo existe si llegó un token válido (tokenOpcional)
  const reacciones = await reactionService.obtenerReacciones(req.params.id, req.usuario);
  return responder(res, 200, 'Consulta exitosa', reacciones);
};

// POST /api/posts/:id/reactions → 200 con el estado final (alterna)
const alternarMeGusta = async (req, res) => {
  const { reacciones, mensaje } = await reactionService.alternarMeGusta(req.params.id, req.usuario);
  return responder(res, 200, mensaje, reacciones);
};

module.exports = { obtenerReacciones, alternarMeGusta };
