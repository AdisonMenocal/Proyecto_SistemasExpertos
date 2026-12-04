// Controlador de publicaciones
// Solo recibe la petición, llama al servicio y responde con el formato de CONTRATO.md.
// Los errores los atrapa asyncHandler (en la ruta) y los responde el manejador central.

const postService = require('../services/post.service');
const responder = require('../utils/respuesta');

// POST /api/posts → 201 «Borrador guardado» (CONTRATO.md §8.5)
const crearBorrador = async (req, res) => {
  // req.usuario lo deja verificarToken: el autor y el blog salen de la sesión
  const publicacion = await postService.crearBorrador(req.body, req.usuario);
  return responder(res, 201, 'Borrador guardado', publicacion);
};

// PUT /api/posts/:id → 200 «Publicación actualizada» (CONTRATO.md §7.4)
const editarPublicacion = async (req, res) => {
  const publicacion = await postService.editarPublicacion(req.params.id, req.body, req.usuario);
  return responder(res, 200, 'Publicación actualizada', publicacion);
};

// GET /api/me/posts?estado=&pagina=&limite= → 200 lista + paginacion
const listarMisPublicaciones = async (req, res) => {
  const { publicaciones, paginacion } = await postService.listarMisPublicaciones(req.query, req.usuario);
  return responder(res, 200, 'Consulta exitosa', publicaciones, paginacion);
};

// GET /api/me/posts/:id → 200 publicación completa (para el editor)
const obtenerMiPublicacion = async (req, res) => {
  const publicacion = await postService.obtenerMiPublicacion(req.params.id, req.usuario);
  return responder(res, 200, 'Consulta exitosa', publicacion);
};

module.exports = { crearBorrador, editarPublicacion, listarMisPublicaciones, obtenerMiPublicacion };
