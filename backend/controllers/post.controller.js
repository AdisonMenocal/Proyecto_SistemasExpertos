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

// PATCH /api/posts/:id/publish { publicar } → 200 «Publicación publicada» / «Publicación despublicada»
const cambiarPublicacion = async (req, res) => {
  const { publicacion, mensaje } = await postService.cambiarPublicacion(req.params.id, req.body, req.usuario);
  return responder(res, 200, mensaje, publicacion);
};

// DELETE /api/posts/:id → 200 «Publicación archivada» (no se borra, RN-11)
const archivarPublicacion = async (req, res) => {
  const publicacion = await postService.archivarPublicacion(req.params.id, req.usuario);
  return responder(res, 200, 'Publicación archivada', publicacion);
};

// GET /api/posts?buscar=&categoria=&etiqueta=&autor=&blog=&pagina=&limite= → 200 lista + paginacion
const listarPublicaciones = async (req, res) => {
  const { publicaciones, paginacion } = await postService.listarPublicaciones(req.query);
  return responder(res, 200, 'Consulta exitosa', publicaciones, paginacion);
};

// GET /api/posts/:slug → 200 publicación completa (o 404 si no es pública)
const obtenerPublicacionPublica = async (req, res) => {
  const publicacion = await postService.obtenerPublicacionPublica(req.params.slug);
  return responder(res, 200, 'Consulta exitosa', publicacion);
};

module.exports = {
  crearBorrador,
  editarPublicacion,
  listarMisPublicaciones,
  obtenerMiPublicacion,
  cambiarPublicacion,
  archivarPublicacion,
  listarPublicaciones,
  obtenerPublicacionPublica,
};
