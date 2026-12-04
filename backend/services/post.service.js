// Servicio de publicaciones · RF-05, RF-07 a RF-14, RF-20 · RN-04 a RN-12, RN-16, RN-18
// Aquí van las reglas. El controlador solo recibe la petición, llama a estas funciones y responde.

const mongoose = require('mongoose');
const { Post, Blog, Category, User } = require('../models');
const AppError = require('../utils/AppError');
const verificarPropiedad = require('../utils/verificarPropiedad');
const { crearSlug, crearSlugUnico } = require('../utils/slug');
const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');
const { normalizarEtiquetas } = require('../models/comun');

const MAX_ETIQUETAS = 8;
const ESTADOS = ['borrador', 'publicado', 'archivado'];

// Mínimos para que un artículo pueda estar publicado (RN-09)
const MIN_TITULO_PUBLICAR = 5;
const MIN_CONTENIDO_PUBLICAR = 50;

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

// Título de 3 a 150 caracteres (mínimo para guardar un borrador). Devuelve el error o null.
const errorDeTitulo = (tituloLimpio) => {
  if (tituloLimpio.length < 3) return 'El título debe tener al menos 3 caracteres';
  if (tituloLimpio.length > 150) return 'El título no puede pasar de 150 caracteres';
  return null;
};

// RN-09: lo que debe cumplir un artículo para estar publicado. Devuelve { campo: error } (vacío si cumple).
// Lo usa la edición de un artículo publicado y lo reutilizará PATCH /posts/:id/publish.
const validarMinimosParaPublicar = (titulo, contenido) => {
  const campos = {};
  if (String(titulo || '').trim().length < MIN_TITULO_PUBLICAR) {
    campos.titulo = `El título debe tener al menos ${MIN_TITULO_PUBLICAR} caracteres`;
  }
  if (String(contenido || '').trim().length < MIN_CONTENIDO_PUBLICAR) {
    campos.contenido = `El contenido debe tener al menos ${MIN_CONTENIDO_PUBLICAR} caracteres`;
  }
  return campos;
};

// RN-04: si dos peticiones calculan el mismo slug al mismo tiempo, el índice único rechaza
// una (error 11000). Aquí se reintenta la operación (que vuelve a calcular el slug) hasta 3 veces.
const conReintentoDeSlug = async (operacion) => {
  for (let intento = 1; ; intento += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      return await operacion();
    } catch (error) {
      const choqueDeSlug = error.code === 11000 && error.keyPattern && error.keyPattern.slug;
      if (!choqueDeSlug || intento >= 3) throw error;
    }
  }
};

/**
 * Busca una publicación por id y comprueba que sea del usuario (RN-06).
 * La reutilizan editar, ver en el editor, publicar/despublicar y archivar.
 *   - No existe (o el id no tiene formato válido) → 404 NO_ENCONTRADO
 *   - Es de otro autor → 403 SIN_PERMISO «Este contenido no te pertenece»
 * Devuelve el documento de Mongoose (sin populate) para poder modificarlo y guardarlo.
 */
const buscarPublicacionPropia = async (id, usuario) => {
  const publicacion = mongoose.isValidObjectId(id) ? await Post.findById(id) : null;
  if (!publicacion) {
    throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
  }
  verificarPropiedad(publicacion.autor, usuario);
  return publicacion;
};

// ------------------------------------------------------------------ qué es "público"
// RN-07, RN-08, RN-16, RN-18: un visitante solo ve artículos publicados, no ocultos por el admin,
// de un blog activo y de un autor activo. Se buscan primero los blogs y autores desactivados
// (son pocos) y se excluyen. Lo usan el listado, el detalle, los comentarios y las reacciones.
const filtroPublico = async () => {
  const [blogsInactivos, autoresInactivos] = await Promise.all([
    Blog.distinct('_id', { activo: false }),
    User.distinct('_id', { activo: false }),
  ]);
  const filtro = { estado: 'publicado', ocultoPorAdmin: { $ne: true } };
  if (blogsInactivos.length > 0) filtro.blog = { $nin: blogsInactivos };
  if (autoresInactivos.length > 0) filtro.autor = { $nin: autoresInactivos };
  return filtro;
};

const noEncontrada = () => new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');

/**
 * Busca por id un artículo que un visitante PUEDE ver. Si no existe, es borrador, está
 * archivado, oculto o su blog/autor está desactivado → SIEMPRE el mismo 404 (nunca 403: eso
 * revelaría que existe). La usan comentarios y reacciones (RN-14: solo en artículos publicados).
 * @returns {Promise<Document>} el documento sin populate
 */
const buscarPublicacionPublica = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw noEncontrada();
  const publicacion = await Post.findOne({ ...(await filtroPublico()), _id: id });
  if (!publicacion) throw noEncontrada();
  return publicacion;
};

// Escapa los caracteres especiales para que ?buscar=node.js busque el punto literal (y no un comodín)
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Lee un parámetro de la dirección como texto. Si llega repetido (?a=1&a=2 → lista) se ignora.
const textoDeConsulta = (valor) => (typeof valor === 'string' ? valor.trim() : '');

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
  const errorTitulo = errorDeTitulo(tituloLimpio);
  if (errorTitulo) campos.titulo = errorTitulo;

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
  const publicacion = await conReintentoDeSlug(async () => {
    nuevo.slug = await crearSlugUnico(tituloLimpio, Post);
    return Post.create(nuevo);
  });

  await publicacion.populate(POBLAR);
  return publicacionCompleta(publicacion);
};

// ------------------------------------------------------------------ editar
/**
 * PUT /api/posts/:id · RF-10, RN-05, RN-06, RN-09, RN-10, RN-12
 * Solo cambia los campos de la lista blanca QUE VENGAN en el cuerpo; los que no vienen se quedan
 * como estaban. estado, fechaPublicacion, autor, blog y slug se ignoran siempre.
 * @param {string} id       req.params.id
 * @param {object} datos    req.body → { titulo, resumen, contenido, portada, categoria, etiquetas }
 * @param {object} usuario  req.usuario
 */
const editarPublicacion = async (id, datos, usuario) => {
  // 1. Existe y es mía. Va ANTES de validar el cuerpo: a un autor ajeno se le responde 403
  //    sin revisar ni cambiar nada (RN-06).
  const publicacion = await buscarPublicacionPropia(id, usuario);

  const { titulo, resumen, contenido, portada, categoria, etiquetas } = datos || {};
  const campos = {};
  const cambios = {};

  // 2. Validar y preparar solo lo que vino
  if (titulo !== undefined) {
    const tituloLimpio = typeof titulo === 'string' ? titulo.trim() : '';
    const errorTitulo = errorDeTitulo(tituloLimpio);
    if (errorTitulo) campos.titulo = errorTitulo;
    else cambios.titulo = tituloLimpio;
  }

  // resumen, contenido y portada: texto, o null para dejarlos vacíos.
  // El modelo valida sus largos y que la portada sea una URL (→ 400 con campos).
  const textos = { resumen, contenido, portada };
  for (const [campo, valor] of Object.entries(textos)) {
    if (valor === undefined) continue;
    if (valor === null) cambios[campo] = '';
    else if (typeof valor === 'string') cambios[campo] = valor;
    else campos[campo] = 'Debe ser un texto';
  }

  if (etiquetas !== undefined) {
    const etiquetasLimpias = leerEtiquetas(etiquetas); // RN-12, igual que al crear
    if (etiquetasLimpias === null) {
      campos.etiquetas = 'Las etiquetas deben ser una lista o un texto separado por comas';
    } else if (etiquetasLimpias.length > MAX_ETIQUETAS) {
      campos.etiquetas = `Máximo ${MAX_ETIQUETAS} etiquetas`;
    } else {
      cambios.etiquetas = etiquetasLimpias;
    }
  }

  if (categoria !== undefined) {
    const categoriaId = await leerCategoria(categoria); // null quita la categoría
    if (categoriaId === undefined) campos.categoria = 'La categoría no existe o está desactivada';
    else cambios.categoria = categoriaId;
  }

  if (Object.keys(campos).length > 0) {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
  }

  // 3. Si está publicado, después de los cambios debe seguir cumpliendo RN-09
  //    (para que un artículo visible no quede vacío).
  if (publicacion.estado === 'publicado') {
    const tituloFinal = cambios.titulo !== undefined ? cambios.titulo : publicacion.titulo;
    const contenidoFinal = cambios.contenido !== undefined ? cambios.contenido : publicacion.contenido;
    const faltantes = validarMinimosParaPublicar(tituloFinal, contenidoFinal);
    if (Object.keys(faltantes).length > 0) {
      throw new AppError(
        400,
        'VALIDACION',
        'El artículo está publicado: debe seguir cumpliendo el mínimo de título y contenido',
        faltantes
      );
    }
  }

  // 4. Aplicar los cambios y guardar con save() para que corran las validaciones del modelo
  const cambiaTitulo = cambios.titulo !== undefined && cambios.titulo !== publicacion.titulo;
  publicacion.set(cambios);

  // RN-05: el slug solo se recalcula si cambió el título y NUNCA se ha publicado
  // (fechaPublicacion null). Si ya se publicó alguna vez, queda fijo para no romper enlaces.
  if (cambiaTitulo && !publicacion.fechaPublicacion) {
    await conReintentoDeSlug(async () => {
      publicacion.slug = await crearSlugUnico(publicacion.titulo, Post, publicacion._id);
      return publicacion.save();
    });
  } else {
    await publicacion.save();
  }

  await publicacion.populate(POBLAR);
  return publicacionCompleta(publicacion);
};

// ------------------------------------------------------------------ mis publicaciones
/**
 * GET /api/me/posts · ?estado=&pagina=&limite= (por defecto 10, máximo 50)
 * Solo las del usuario de la sesión, ordenadas por última modificación (la más reciente primero).
 * @returns {{ publicaciones: object[], paginacion: object }}
 */
const listarMisPublicaciones = async (consulta, usuario) => {
  // El autor sale SIEMPRE de la sesión: no hay forma de pedir las de otro
  const filtro = { autor: usuario.id };

  const { estado } = consulta || {};
  if (estado !== undefined && estado !== '') {
    if (!ESTADOS.includes(estado)) {
      throw new AppError(400, 'VALIDACION', 'El estado no es válido', {
        estado: 'Usa borrador, publicado o archivado',
      });
    }
    filtro.estado = estado;
  }

  const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 10, limiteMaximo: 50 });

  const [publicaciones, total] = await Promise.all([
    Post.find(filtro)
      .select('-contenido') // el listado no lleva el contenido (CONTRATO.md §4.6)
      .sort({ actualizadoEn: -1, _id: -1 }) // _id desempata para que las páginas no repitan
      .skip(saltar)
      .limit(limite)
      .populate(POBLAR),
    Post.countDocuments(filtro),
  ]);

  return {
    publicaciones: publicaciones.map(publicacionListado),
    paginacion: crearPaginacion(pagina, limite, total),
  };
};

/**
 * GET /api/me/posts/:id · publicación completa en cualquier estado, para llenar el editor.
 * 404 si no existe · 403 si es de otro autor (RN-06).
 */
const obtenerMiPublicacion = async (id, usuario) => {
  const publicacion = await buscarPublicacionPropia(id, usuario);
  await publicacion.populate(POBLAR);
  return publicacionCompleta(publicacion);
};

// ------------------------------------------------------------------ publicar / despublicar / archivar
/**
 * PATCH /api/posts/:id/publish · RF-09, RN-06, RN-09, RN-10
 * { publicar: true }  → exige RN-09; estado "publicado"; fechaPublicacion solo la PRIMERA vez.
 * { publicar: false } → estado "borrador" (también recupera un archivado). La fecha se conserva.
 * @returns {{ publicacion: object, mensaje: string }}
 */
const cambiarPublicacion = async (id, datos, usuario) => {
  // 1. Existe y es mía (antes de mirar el cuerpo: a un ajeno, 403 sin más detalles)
  const publicacion = await buscarPublicacionPropia(id, usuario);

  const { publicar } = datos || {};
  if (typeof publicar !== 'boolean') {
    throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', {
      publicar: 'Envía publicar: true para publicar o false para despublicar',
    });
  }

  if (publicar) {
    // 2. RN-09: mínimos sobre lo que YA está guardado (el editor guarda antes con PUT)
    const faltantes = validarMinimosParaPublicar(publicacion.titulo, publicacion.contenido);
    if (Object.keys(faltantes).length > 0) {
      throw new AppError(400, 'VALIDACION', 'No se puede publicar todavía', faltantes);
    }
    publicacion.estado = 'publicado';
    // RN-10: la fecha se registra la primera vez; al republicar no cambia
    if (!publicacion.fechaPublicacion) publicacion.fechaPublicacion = new Date();
  } else {
    // 3. Despublicar: vuelve a borrador. fechaPublicacion NO se borra, así el slug sigue
    //    fijo (RN-05) y al republicar se conserva la fecha original (RN-10).
    publicacion.estado = 'borrador';
  }

  await publicacion.save();
  await publicacion.populate(POBLAR);
  return {
    publicacion: publicacionCompleta(publicacion),
    mensaje: publicar ? 'Publicación publicada' : 'Publicación despublicada',
  };
};

/**
 * DELETE /api/posts/:id · RF-11, RN-06, RN-11
 * Borrado lógico: solo cambia el estado a "archivado"; el documento NO se borra.
 */
const archivarPublicacion = async (id, usuario) => {
  const publicacion = await buscarPublicacionPropia(id, usuario);
  publicacion.estado = 'archivado';
  await publicacion.save();
  await publicacion.populate(POBLAR);
  return publicacionCompleta(publicacion);
};

// ------------------------------------------------------------------ listado y detalle públicos
/**
 * GET /api/posts · RF-05, RF-12, RF-13, RN-07, RN-08, RN-16, RN-18
 * Filtros opcionales (se combinan): buscar (título, sin importar mayúsculas), categoria (slug),
 * etiqueta, autor (username), blog (slug). pagina · limite (por defecto 9, máximo 30).
 * Si la categoría, el autor o el blog no existen (o no son públicos) → lista vacía, no error.
 * @returns {{ publicaciones: object[], paginacion: object }}
 */
const listarPublicaciones = async (consulta) => {
  const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 9, limiteMaximo: 30 });
  const vacio = () => ({ publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) });

  const filtro = await filtroPublico();
  const q = consulta || {};

  const buscar = textoDeConsulta(q.buscar).slice(0, 100);
  if (buscar) filtro.titulo = { $regex: escaparRegex(buscar), $options: 'i' };

  // Etiqueta normalizada igual que al guardar (RN-12): "Node JS" → "node-js"
  const etiqueta = crearSlug(textoDeConsulta(q.etiqueta));
  if (textoDeConsulta(q.etiqueta)) {
    if (!etiqueta) return vacio();
    filtro.etiquetas = etiqueta;
  }

  // Los filtros por slug/username se convierten en ids. Si no existe → lista vacía.
  const categoria = textoDeConsulta(q.categoria);
  const autor = textoDeConsulta(q.autor).toLowerCase();
  const blog = textoDeConsulta(q.blog).toLowerCase();
  const [categoriaDoc, autorDoc, blogDoc] = await Promise.all([
    categoria ? Category.findOne({ slug: crearSlug(categoria) }).select('_id') : null,
    autor ? User.findOne({ username: autor, activo: true }).select('_id') : null,
    blog ? Blog.findOne({ slug: blog, activo: true }).select('_id') : null,
  ]);
  if ((categoria && !categoriaDoc) || (autor && !autorDoc) || (blog && !blogDoc)) return vacio();

  // Como autorDoc y blogDoc están activos, reemplazar el $nin del filtro público es seguro
  if (categoriaDoc) filtro.categoria = categoriaDoc._id;
  if (autorDoc) filtro.autor = autorDoc._id;
  if (blogDoc) filtro.blog = blogDoc._id;

  const [publicaciones, total] = await Promise.all([
    Post.find(filtro)
      .select('-contenido') // el listado no lleva el contenido (CONTRATO.md §4.6)
      .sort({ fechaPublicacion: -1, _id: -1 }) // índice {estado, fechaPublicacion}; _id desempata
      .skip(saltar)
      .limit(limite)
      .populate(POBLAR),
    Post.countDocuments(filtro),
  ]);

  return {
    publicaciones: publicaciones.map(publicacionListado),
    paginacion: crearPaginacion(pagina, limite, total),
  };
};

/**
 * GET /api/posts/:slug · RF-14, RN-07, RN-08, RN-18
 * Siempre el mismo 404 «Publicación no encontrada» si no existe, es borrador, está archivada,
 * oculta o su blog/autor está desactivado. Nunca 403.
 */
const obtenerPublicacionPublica = async (slug) => {
  const publicacion = await Post.findOne({ ...(await filtroPublico()), slug: String(slug).trim().toLowerCase() })
    .populate(POBLAR);
  if (!publicacion) throw noEncontrada();
  return publicacionCompleta(publicacion);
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
  buscarPublicacionPublica,
  publicacionCompleta,
  publicacionListado,
  POBLAR,
};
