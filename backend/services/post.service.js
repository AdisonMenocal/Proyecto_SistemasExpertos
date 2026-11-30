// Servicio de publicaciones · RF-07, RF-08, RF-20 · RN-04, RN-12
// Aquí van las reglas. El controlador solo recibe la petición, llama a estas funciones y responde.

const mongoose = require('mongoose');
const { Post, Blog, Category } = require('../models');
const AppError = require('../utils/AppError');
const { crearSlugUnico } = require('../utils/slug');
const { normalizarEtiquetas } = require('../models/comun');

const MAX_ETIQUETAS = 8;

// ------------------------------------------------------------------ formato de respuesta
// Campos que se piden al "populate" (solo los que muestra CONTRATO.md)
const POBLAR = [
  { path: 'categoria', select: 'nombre slug' },
  { path: 'autor', select: 'nombre username avatar biografia' },
  { path: 'blog', select: 'nombre slug' },
];

const categoriaResumida = (c) => (c ? { id: String(c._id), nombre: c.nombre, slug: c.slug } : null);
const blogResumido = (b) => (b ? { nombre: b.nombre, slug: b.slug } : null);
const autorResumido = (a, conBiografia) => {
  if (!a) return null;
  const autor = { nombre: a.nombre, username: a.username, avatar: a.avatar };
  if (conBiografia) autor.biografia = a.biografia;
  return autor;
};

// Publicación de listado · CONTRATO.md §4.6 (sin contenido). La usarán GET /api/posts y /me/posts.
const publicacionListado = (p) => ({
  id: String(p._id),
  titulo: p.titulo,
  slug: p.slug,
  resumen: p.resumen,
  portada: p.portada,
  estado: p.estado,
  fechaPublicacion: p.fechaPublicacion,
  actualizadoEn: p.actualizadoEn,
  etiquetas: p.etiquetas,
  categoria: categoriaResumida(p.categoria),
  autor: autorResumido(p.autor, false),
  blog: blogResumido(p.blog),
});

// Publicación completa · CONTRATO.md §4.7 (mismo orden que el ejemplo 8.5)
const publicacionCompleta = (p) => ({
  id: String(p._id),
  titulo: p.titulo,
  slug: p.slug,
  resumen: p.resumen,
  contenido: p.contenido,
  portada: p.portada,
  estado: p.estado,
  fechaPublicacion: p.fechaPublicacion,
  creadoEn: p.creadoEn,
  actualizadoEn: p.actualizadoEn,
  etiquetas: p.etiquetas,
  categoria: categoriaResumida(p.categoria),
  autor: autorResumido(p.autor, true),
  blog: blogResumido(p.blog),
});

// ------------------------------------------------------------------ ayudantes
// Acepta lista (["Express", "Node JS"]) o texto con comas ("Express, Node JS")
const leerEtiquetas = (valor) => {
  if (valor === undefined || valor === null || valor === '') return [];
  if (typeof valor === 'string') return normalizarEtiquetas(valor.split(','));
  if (Array.isArray(valor)) return normalizarEtiquetas(valor.map((e) => String(e ?? '')));
  return null; // tipo no permitido
};

// Si viene categoría, debe ser un id válido de una categoría ACTIVA
const leerCategoria = async (valor) => {
  if (valor === undefined || valor === null || valor === '') return null;
  if (!mongoose.isValidObjectId(valor)) return undefined;
  const categoria = await Category.findOne({ _id: valor, activo: true }).select('_id');
  return categoria ? categoria._id : undefined;
};

// ------------------------------------------------------------------ crear borrador
/**
 * POST /api/posts
 * @param {object} datos   req.body → { titulo, resumen, contenido, portada, categoria, etiquetas }
 * @param {object} usuario req.usuario (lo deja verificarToken) → { id, rol, username }
 */
const crearBorrador = async (datos, usuario) => {
  const { titulo, resumen, contenido, portada, categoria, etiquetas } = datos || {};

  // 1. El blog sale de la SESIÓN, nunca del cuerpo de la petición
  const blog = await Blog.findOne({ autor: usuario.id }).select('_id activo');
  if (!blog) {
    throw new AppError(400, 'VALIDACION', 'Primero debes crear tu blog');
  }
  if (!blog.activo) {
    throw new AppError(400, 'VALIDACION', 'Tu blog está desactivado; no puedes crear publicaciones');
  }

  // 2. Validaciones del borrador (las reglas completas de RN-09 se exigen al publicar)
  const campos = {};
  const tituloLimpio = typeof titulo === 'string' ? titulo.trim() : '';
  if (tituloLimpio.length < 3) {
    campos.titulo = 'El título debe tener al menos 3 caracteres';
  } else if (tituloLimpio.length > 150) {
    campos.titulo = 'El título no puede pasar de 150 caracteres';
  }

  const etiquetasLimpias = leerEtiquetas(etiquetas); // RN-12
  if (etiquetasLimpias === null) {
    campos.etiquetas = 'Las etiquetas deben ser una lista o un texto separado por comas';
  } else if (etiquetasLimpias.length > MAX_ETIQUETAS) {
    campos.etiquetas = `Máximo ${MAX_ETIQUETAS} etiquetas`;
  }

  const categoriaId = await leerCategoria(categoria);
  if (categoriaId === undefined) {
    campos.categoria = 'La categoría no existe o está desactivada';
  }

  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 3. Guardar. Solo se copian los campos permitidos: estado, autor, blog, slug y
  //    fechaPublicacion NUNCA se toman del cliente aunque vengan en el cuerpo.
  //    El modelo valida el resto (largo del resumen y del contenido, URL de la portada) → 400.
  const nuevo = {
    blog: blog._id,
    autor: usuario.id,
    titulo: tituloLimpio,
    resumen: resumen ?? '',
    contenido: contenido ?? '',
    portada: portada ?? '',
    categoria: categoriaId,
    etiquetas: etiquetasLimpias,
    estado: 'borrador',
    fechaPublicacion: null,
  };

  // 4. Slug único a partir del título (RN-04: mi-titulo, mi-titulo-2, ...).
  //    Si dos borradores con el mismo título llegan al mismo tiempo, el índice único
  //    rechaza uno (error 11000) y se reintenta con el siguiente número.
  let publicacion;
  for (let intento = 1; !publicacion; intento += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      nuevo.slug = await crearSlugUnico(tituloLimpio, Post);
      // eslint-disable-next-line no-await-in-loop
      publicacion = await Post.create(nuevo);
    } catch (error) {
      const choqueDeSlug = error.code === 11000 && error.keyPattern && error.keyPattern.slug;
      if (!choqueDeSlug || intento >= 3) throw error;
    }
  }

  await publicacion.populate(POBLAR);
  return publicacionCompleta(publicacion);
};

module.exports = { crearBorrador, publicacionCompleta, publicacionListado, POBLAR };
