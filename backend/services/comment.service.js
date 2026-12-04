// Servicio de comentarios · RF-15 · RN-14, RN-15, RN-16
// Aquí van las reglas. El controlador solo recibe la petición, llama a estas funciones y responde.

const mongoose = require('mongoose');
const { Comment, Post, User } = require('../models');
const AppError = require('../utils/AppError');
const verificarPropiedad = require('../utils/verificarPropiedad');
const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');
const { buscarPublicacionPublica } = require('./post.service');

const ESTADOS = ['visible', 'oculto'];
const MAX_TEXTO = 1000;

// ------------------------------------------------------------------ formato de respuesta
// Solo los campos que muestra CONTRATO.md §4.8
const POBLAR_AUTOR = { path: 'autor', select: 'nombre username avatar' };
const POBLAR_PUBLICACION = { path: 'publicacion', select: 'titulo slug' };

/**
 * Comentario · CONTRATO.md §4.8
 * @param {boolean} conPublicacion true solo en los listados del panel (/me/comments y /admin/comments)
 */
const comentarioRespuesta = (c, conPublicacion = false) => {
  const comentario = {
    id: String(c._id),
    texto: c.texto,
    estado: c.estado,
    creadoEn: c.creadoEn,
    autor: c.autor ? { nombre: c.autor.nombre, username: c.autor.username, avatar: c.autor.avatar } : null,
  };
  if (conPublicacion) {
    const p = c.publicacion;
    comentario.publicacion = p ? { id: String(p._id), titulo: p.titulo, slug: p.slug } : null;
  }
  return comentario;
};

const noEncontrado = () => new AppError(404, 'NO_ENCONTRADO', 'Comentario no encontrado');

const buscarComentario = async (id) => {
  const comentario = mongoose.isValidObjectId(id) ? await Comment.findById(id) : null;
  if (!comentario) throw noEncontrado();
  return comentario;
};

// ?estado= opcional del panel: visible | oculto (otro valor → 400)
const leerEstado = (estado) => {
  if (estado === undefined || estado === '') return undefined;
  if (!ESTADOS.includes(estado)) {
    throw new AppError(400, 'VALIDACION', 'El estado no es válido', { estado: 'Usa visible u oculto' });
  }
  return estado;
};

// Lista paginada (20 por defecto, máximo 50), del más reciente al más antiguo
const listarPaginado = async (filtro, consulta, conPublicacion) => {
  const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 20, limiteMaximo: 50 });
  const poblar = conPublicacion ? [POBLAR_AUTOR, POBLAR_PUBLICACION] : [POBLAR_AUTOR];

  const [comentarios, total] = await Promise.all([
    Comment.find(filtro).sort({ creadoEn: -1, _id: -1 }).skip(saltar).limit(limite).populate(poblar),
    Comment.countDocuments(filtro),
  ]);

  return {
    comentarios: comentarios.map((c) => comentarioRespuesta(c, conPublicacion)),
    paginacion: crearPaginacion(pagina, limite, total),
  };
};

// ------------------------------------------------------------------ público
/**
 * GET /api/posts/:id/comments · RF-15
 * Solo comentarios "visible" de un artículo público (si no es público → 404).
 * RN-16: los comentarios de cuentas desactivadas dejan de verse (no se borran).
 * El total de la paginación es el número de «Comentarios (3)».
 */
const listarComentariosPublicos = async (idPublicacion, consulta) => {
  const publicacion = await buscarPublicacionPublica(idPublicacion);

  const filtro = { publicacion: publicacion._id, estado: 'visible' };
  const autoresInactivos = await User.distinct('_id', { activo: false });
  if (autoresInactivos.length > 0) filtro.autor = { $nin: autoresInactivos };

  return listarPaginado(filtro, consulta, false);
};

/**
 * POST /api/posts/:id/comments · RN-14
 * Solo con sesión (lo exige verificarToken) y solo en artículos públicos (si no → 404).
 * El autor sale de la sesión; del cuerpo solo se toma "texto".
 */
const crearComentario = async (idPublicacion, datos, usuario) => {
  const publicacion = await buscarPublicacionPublica(idPublicacion);

  const { texto } = datos || {};
  const textoLimpio = typeof texto === 'string' ? texto.trim() : '';
  if (textoLimpio.length < 1) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', { texto: 'El comentario no puede estar vacío' });
  }
  if (textoLimpio.length > MAX_TEXTO) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', {
      texto: `El comentario no puede pasar de ${MAX_TEXTO} caracteres`,
    });
  }

  const comentario = await Comment.create({
    publicacion: publicacion._id,
    autor: usuario.id,
    texto: textoLimpio,
    estado: 'visible',
  });
  await comentario.populate(POBLAR_AUTOR);
  return comentarioRespuesta(comentario);
};

// ------------------------------------------------------------------ moderar y borrar
/**
 * PATCH /api/comments/:id/status { estado: "visible" | "oculto" } · RN-15
 * Pueden moderar: el AUTOR DEL ARTÍCULO al que pertenece el comentario, o un admin.
 * Orden: 404 (no existe) → 403 (no puede moderar) → 400 (estado inválido).
 * @returns {{ comentario: object, mensaje: string }}
 */
const moderarComentario = async (id, datos, usuario) => {
  const comentario = await buscarComentario(id);

  if (usuario.rol !== 'admin') {
    const publicacion = await Post.findById(comentario.publicacion).select('autor');
    if (!publicacion || String(publicacion.autor) !== String(usuario.id)) {
      throw new AppError(403, 'SIN_PERMISO', 'Solo el autor del artículo o un administrador puede moderar este comentario');
    }
  }

  const { estado } = datos || {};
  if (!ESTADOS.includes(estado)) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', { estado: 'Envía estado: visible u oculto' });
  }

  comentario.estado = estado;
  await comentario.save();
  await comentario.populate(POBLAR_AUTOR);
  return {
    comentario: comentarioRespuesta(comentario),
    mensaje: estado === 'oculto' ? 'Comentario ocultado' : 'Comentario visible',
  };
};

/**
 * DELETE /api/comments/:id · RN-15
 * Solo quien ESCRIBIÓ el comentario (ni el autor del artículo ni el admin: ellos solo ocultan).
 */
const borrarComentario = async (id, usuario) => {
  const comentario = await buscarComentario(id);
  verificarPropiedad(comentario.autor, usuario); // → 403 «Este contenido no te pertenece»
  await comentario.deleteOne();
};

// ------------------------------------------------------------------ paneles
/**
 * GET /api/me/comments · ?estado=&pagina=&limite=
 * Comentarios recibidos en MIS artículos (de cualquier estado), con el título del artículo.
 */
const listarMisComentarios = async (consulta, usuario) => {
  const estado = leerEstado((consulta || {}).estado);
  const misPublicaciones = await Post.distinct('_id', { autor: usuario.id });

  const filtro = { publicacion: { $in: misPublicaciones } };
  if (estado) filtro.estado = estado;
  return listarPaginado(filtro, consulta, true);
};

/**
 * GET /api/admin/comments · ?estado=&pagina=&limite=
 * Igual que /me/comments pero de TODOS los artículos (solo admin; lo revisa la ruta).
 */
const listarComentariosAdmin = async (consulta) => {
  const estado = leerEstado((consulta || {}).estado);
  const filtro = estado ? { estado } : {};
  return listarPaginado(filtro, consulta, true);
};

module.exports = {
  listarComentariosPublicos,
  crearComentario,
  moderarComentario,
  borrarComentario,
  listarMisComentarios,
  listarComentariosAdmin,
  comentarioRespuesta,
};
