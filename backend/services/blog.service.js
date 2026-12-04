// Servicio de blogs · RF-04, RF-05, RF-20 · RN-02, RN-03, RN-06
// Aquí van las reglas. El controlador solo recibe la petición, llama a estas funciones y responde.

const mongoose = require('mongoose');
const { Blog } = require('../models');
const AppError = require('../utils/AppError');
const verificarPropiedad = require('../utils/verificarPropiedad');
const { crearSlug, crearSlugUnico } = require('../utils/slug');
const { PATRON_URL } = require('../models/comun');

// Datos del dueño que se piden junto al blog. "activo" solo se usa para revisar,
// no se envía al frontend (ver blogPublico).
const POBLAR_AUTOR = { path: 'autor', select: 'nombre username avatar biografia activo' };

// Blog · CONTRATO.md §4.4 (el autor trae biografía)
const blogPublico = (blog) => {
  const autor = blog.autor;
  return {
    id: String(blog._id),
    nombre: blog.nombre,
    descripcion: blog.descripcion,
    slug: blog.slug,
    imagen: blog.imagen,
    activo: blog.activo,
    creadoEn: blog.creadoEn,
    autor: autor
      ? { nombre: autor.nombre, username: autor.username, avatar: autor.avatar, biografia: autor.biografia }
      : null
  };
};

// ------------------------------------------------------------------ ayudantes

// Revisa nombre, descripción e imagen (CONTRATO.md §5). Devuelve { campo: 'error' } (vacío si todo está bien).
// esNuevo = true → el nombre es obligatorio (al crear). Al editar solo se revisa lo que viene.
const validarDatosBlog = ({ nombre, descripcion, imagen }, esNuevo) => {
  const campos = {};

  if (esNuevo || nombre !== undefined) {
    if (typeof nombre !== 'string' || nombre.trim() === '') {
      campos.nombre = 'El nombre del blog es obligatorio';
    } else if (nombre.trim().length < 3 || nombre.trim().length > 60) {
      campos.nombre = 'El nombre del blog debe tener de 3 a 60 caracteres';
    }
  }

  // descripcion: texto de máximo 300 (null = dejarla vacía)
  if (descripcion !== undefined && descripcion !== null) {
    if (typeof descripcion !== 'string') {
      campos.descripcion = 'La descripción debe ser un texto';
    } else if (descripcion.trim().length > 300) {
      campos.descripcion = 'La descripción no puede pasar de 300 caracteres';
    }
  }

  // imagen: URL http(s) de máximo 500 caracteres (paso 5 de la ficha). '' o null = sin imagen
  if (imagen !== undefined && imagen !== null && imagen !== '') {
    if (typeof imagen !== 'string') {
      campos.imagen = 'La imagen debe ser una URL';
    } else if (imagen.trim().length > 500) {
      campos.imagen = 'La URL de la imagen no puede pasar de 500 caracteres';
    } else if (!PATRON_URL.test(imagen.trim())) {
      campos.imagen = 'La URL de la imagen debe empezar con http:// o https://';
    }
  }

  return campos;
};

// Normaliza la dirección que propone el usuario: "Mi Blog Ñandú" → "mi-blog-nandu".
// Devuelve { slug } o { error }.
const leerSlug = (slug) => {
  if (typeof slug !== 'string') {
    return { error: 'La dirección debe ser un texto' };
  }
  const slugLimpio = crearSlug(slug);
  if (slugLimpio.length < 3 || slugLimpio.length > 60) {
    return { error: 'La dirección debe tener de 3 a 60 caracteres (letras, números y guiones)' };
  }
  return { slug: slugLimpio };
};

// Slug a partir del nombre si el usuario no propone uno (RN-03): codigo-con-ana, codigo-con-ana-2...
// Se corta a 55 letras para que quepa el "-2", "-3"... sin pasar el máximo de 60 del modelo.
const generarSlugDesdeNombre = (nombre) => {
  let base = crearSlug(nombre).slice(0, 55);
  if (base.length < 3) base = `blog-${base}`; // nombres como "C#" dan un slug muy corto
  return crearSlugUnico(base, Blog);
};

// RN-03: ¿la dirección ya la usa OTRO blog? → 409
const revisarSlugLibre = async (slug, excluirId) => {
  const filtro = excluirId ? { slug, _id: { $ne: excluirId } } : { slug };
  if (await Blog.exists(filtro)) {
    throw new AppError(409, 'CONFLICTO', 'Esa dirección ya está en uso', { slug: 'Esa dirección ya está en uso' });
  }
};

// Segunda barrera: si dos peticiones llegan al mismo tiempo, el índice único de MongoDB
// responde con el código 11000. Aquí se traduce al mensaje del contrato.
const traducirDuplicado = (error) => {
  if (error && error.code === 11000 && error.keyPattern) {
    if (error.keyPattern.autor) {
      return new AppError(409, 'CONFLICTO', 'Ya tienes un blog');
    }
    if (error.keyPattern.slug) {
      return new AppError(409, 'CONFLICTO', 'Esa dirección ya está en uso', { slug: 'Esa dirección ya está en uso' });
    }
  }
  return error;
};

// ------------------------------------------------------------------ crear
/**
 * POST /api/blogs · RF-04, RN-02, RN-03
 * @param {object} datos   req.body → { nombre, descripcion, imagen, slug }
 * @param {object} usuario req.usuario → el dueño SIEMPRE sale de la sesión
 */
const crearBlog = async (datos, usuario) => {
  const { nombre, descripcion, imagen, slug } = datos || {};

  // 1. RN-02: un blog por usuario
  const yaTieneBlog = await Blog.exists({ autor: usuario.id });
  if (yaTieneBlog) {
    throw new AppError(409, 'CONFLICTO', 'Ya tienes un blog');
  }

  // 2. Validar los datos
  const campos = validarDatosBlog({ nombre, descripcion, imagen }, true);

  let slugPropuesto = null;
  if (slug !== undefined && slug !== null && slug !== '') {
    const resultado = leerSlug(slug);
    if (resultado.error) campos.slug = resultado.error;
    else slugPropuesto = resultado.slug;
  }

  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 3. RN-03: si el usuario propuso dirección y ya está en uso → 409.
  //    Si no propuso, se genera a partir del nombre (sin chocar con otra).
  let slugFinal;
  if (slugPropuesto) {
    await revisarSlugLibre(slugPropuesto);
    slugFinal = slugPropuesto;
  } else {
    slugFinal = await generarSlugDesdeNombre(nombre);
  }

  // 4. Guardar. Solo se copian los campos permitidos; "autor" y "activo" no se toman del cuerpo.
  let blog;
  try {
    blog = await Blog.create({
      autor: usuario.id,
      nombre: nombre.trim(),
      descripcion: typeof descripcion === 'string' ? descripcion.trim() : '',
      imagen: typeof imagen === 'string' ? imagen.trim() : '',
      slug: slugFinal,
      activo: true
    });
  } catch (error) {
    throw traducirDuplicado(error);
  }

  await blog.populate(POBLAR_AUTOR);
  return blogPublico(blog);
};

// ------------------------------------------------------------------ mi blog
/**
 * GET /api/me/blog
 * Devuelve el blog del usuario o null si todavía no tiene (null NO es error: el frontend
 * lo usa para decidir si muestra «Crear blog» o «Editar blog»).
 */
const obtenerMiBlog = async (usuario) => {
  const blog = await Blog.findOne({ autor: usuario.id }).populate(POBLAR_AUTOR);
  return blog ? blogPublico(blog) : null;
};

// ------------------------------------------------------------------ editar
/**
 * PUT /api/blogs/:id · RN-03, RN-06
 * Solo cambia nombre, descripcion, imagen y slug (los que vengan). Lo demás se ignora.
 */
const editarBlog = async (id, datos, usuario) => {
  // 1. Buscar el blog → 404 si no existe (o si el id no tiene formato válido)
  const blog = mongoose.isValidObjectId(id) ? await Blog.findById(id) : null;
  if (!blog) {
    throw new AppError(404, 'NO_ENCONTRADO', 'Blog no encontrado');
  }

  // 2. RN-06: solo el dueño → 403 (antes de revisar el cuerpo, para no cambiar nada)
  verificarPropiedad(blog.autor, usuario);

  // 3. Validar solo lo que vino
  const { nombre, descripcion, imagen, slug } = datos || {};
  const campos = validarDatosBlog({ nombre, descripcion, imagen }, false);

  // slug vacío o null = no se cambia (la dirección no se borra)
  let slugNuevo = null;
  if (slug !== undefined && slug !== null && slug !== '') {
    const resultado = leerSlug(slug);
    if (resultado.error) campos.slug = resultado.error;
    else slugNuevo = resultado.slug;
  }

  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 4. Si cambia la dirección, que no la use otro blog (RN-03).
  //    CONTRATO.md §11 punto 10: se permite editar el slug (pendiente de confirmar en el grupo).
  if (slugNuevo && slugNuevo !== blog.slug) {
    await revisarSlugLibre(slugNuevo, blog._id);
    blog.slug = slugNuevo;
  }

  // 5. Aplicar los cambios (null en descripción o imagen = dejarlas vacías)
  if (nombre !== undefined) blog.nombre = nombre.trim();
  if (descripcion !== undefined) blog.descripcion = descripcion === null ? '' : descripcion.trim();
  if (imagen !== undefined) blog.imagen = imagen === null ? '' : imagen.trim();

  try {
    await blog.save();
  } catch (error) {
    throw traducirDuplicado(error);
  }

  await blog.populate(POBLAR_AUTOR);
  return blogPublico(blog);
};

// ------------------------------------------------------------------ blog público
/**
 * GET /api/blogs/:slug · RF-05
 * Solo si el blog está activo y su dueño también. Si no → 404 (no se dice por qué).
 */
const obtenerBlogPublico = async (slug) => {
  const blog = await Blog.findOne({ slug: String(slug).trim().toLowerCase(), activo: true })
    .populate(POBLAR_AUTOR);

  if (!blog || !blog.autor || !blog.autor.activo) {
    throw new AppError(404, 'NO_ENCONTRADO', 'Blog no encontrado');
  }

  return blogPublico(blog);
};

module.exports = {
  crearBlog,
  obtenerMiBlog,
  editarBlog,
  obtenerBlogPublico,
  blogPublico,
  POBLAR_AUTOR
};
