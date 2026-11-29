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

module.exports = { crearBorrador };
