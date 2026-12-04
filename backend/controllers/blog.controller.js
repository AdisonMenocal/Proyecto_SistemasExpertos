// Controlador de blogs
// Solo recibe la petición, llama al servicio y responde.
// Si algo falla, next(error) se lo pasa al manejador central de errores,
// que responde con el formato del CONTRATO.md (400, 403, 404, 409...).

const blogService = require('../services/blog.service');

// POST /api/blogs → 201 «Blog creado»
const crearBlog = async (req, res, next) => {
  try {
    // req.usuario lo deja verificarToken: el dueño sale de la sesión
    const blog = await blogService.crearBlog(req.body, req.usuario);

    res.status(201).json({
      ok: true,
      mensaje: 'Blog creado',
      data: blog
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/me/blog → 200 con el blog o con data: null
const obtenerMiBlog = async (req, res, next) => {
  try {
    const blog = await blogService.obtenerMiBlog(req.usuario);

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: blog
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/blogs/:id → 200 «Blog actualizado»
const editarBlog = async (req, res, next) => {
  try {
    const blog = await blogService.editarBlog(req.params.id, req.body, req.usuario);

    res.status(200).json({
      ok: true,
      mensaje: 'Blog actualizado',
      data: blog
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/blogs/:slug → 200 (público)
const obtenerBlogPublico = async (req, res, next) => {
  try {
    const blog = await blogService.obtenerBlogPublico(req.params.slug);

    res.status(200).json({
      ok: true,
      mensaje: 'Consulta exitosa',
      data: blog
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { crearBlog, obtenerMiBlog, editarBlog, obtenerBlogPublico };
