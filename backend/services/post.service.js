// Servicio de publicaciones · RF-05, RF-07 a RF-14, RF-20 · RN-04 a RN-12, RN-16, RN-18

const mongoose = require('mongoose');
const Post = require('../models/Post');
const Blog = require('../models/Blog');
const Category = require('../models/Category');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const verificarPropiedad = require('../utils/verificarPropiedad');
const { crearSlug, crearSlugUnico } = require('../utils/slug');
const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');
const { normalizarEtiquetas } = require('../models/comun');
const { crearRegexSinTildes, filtroNombreOUsername } = require('../utils/busqueda');

const MAX_ETIQUETAS = 8;
const ESTADOS = ['borrador', 'publicado', 'archivado'];

// RN-09: mínimos para que un artículo pueda estar publicado
const MIN_TITULO_PUBLICAR = 5;
const MIN_CONTENIDO_PUBLICAR = 50;

// datos que se piden junto a la publicación (solo los de CONTRATO.md)
const POBLAR = [
    { path: 'categoria', select: 'nombre slug' },
    { path: 'autor', select: 'nombre username avatar biografia' },
    { path: 'blog', select: 'nombre slug' }
];

// categoría resumida { id, nombre, slug } o null
const categoriaResumida = (categoria) => {
    if (!categoria) {
        return null;
    }
    return { id: String(categoria._id), nombre: categoria.nombre, slug: categoria.slug };
};

// blog resumido { nombre, slug } o null
const blogResumido = (blog) => {
    if (!blog) {
        return null;
    }
    return { nombre: blog.nombre, slug: blog.slug };
};

// autor resumido; la biografía solo va en la publicación completa
const autorResumido = (autor, conBiografia) => {
    if (!autor) {
        return null;
    }

    const respuesta = { nombre: autor.nombre, username: autor.username, avatar: autor.avatar };
    if (conBiografia) {
        respuesta.biografia = autor.biografia;
    }
    return respuesta;
};

// publicación de listado (CONTRATO.md §4.6): sin contenido
const publicacionListado = (publicacion) => {
    return {
        id: String(publicacion._id),
        titulo: publicacion.titulo,
        slug: publicacion.slug,
        resumen: publicacion.resumen,
        portada: publicacion.portada,
        estado: publicacion.estado,
        fechaPublicacion: publicacion.fechaPublicacion,
        actualizadoEn: publicacion.actualizadoEn,
        etiquetas: publicacion.etiquetas,
        categoria: categoriaResumida(publicacion.categoria),
        autor: autorResumido(publicacion.autor, false),
        blog: blogResumido(publicacion.blog)
    };
};

// publicación completa (CONTRATO.md §4.7, mismo orden que el ejemplo 8.5)
const publicacionCompleta = (publicacion) => {
    return {
        id: String(publicacion._id),
        titulo: publicacion.titulo,
        slug: publicacion.slug,
        resumen: publicacion.resumen,
        contenido: publicacion.contenido,
        portada: publicacion.portada,
        estado: publicacion.estado,
        fechaPublicacion: publicacion.fechaPublicacion,
        creadoEn: publicacion.creadoEn,
        actualizadoEn: publicacion.actualizadoEn,
        etiquetas: publicacion.etiquetas,
        categoria: categoriaResumida(publicacion.categoria),
        autor: autorResumido(publicacion.autor, true),
        blog: blogResumido(publicacion.blog)
    };
};

// RN-12: acepta lista (["Express", "Node JS"]) o texto con comas ("Express, Node JS")
// devuelve la lista normalizada, o null si el tipo no está permitido
const leerEtiquetas = (valor) => {
    if (valor === undefined || valor === null || valor === '') {
        return [];
    }

    if (typeof valor === 'string') {
        return normalizarEtiquetas(valor.split(','));
    }

    if (Array.isArray(valor)) {
        const textos = [];
        for (const etiqueta of valor) {
            //null o undefined cuentan como vacías (se descartan al normalizar)
            if (etiqueta === undefined || etiqueta === null) {
                textos.push('');
            } else {
                textos.push(String(etiqueta));
            }
        }
        return normalizarEtiquetas(textos);
    }

    return null;
};

// categoría opcional: null = sin categoría; undefined = no existe o está desactivada
const leerCategoria = async (valor) => {
    if (valor === undefined || valor === null || valor === '') {
        return null;
    }
    if (!mongoose.isValidObjectId(valor)) {
        return undefined;
    }

    //consulta a la base de datos: solo categorías activas
    const categoria = await Category.findOne({ _id: valor, activo: true }).select('_id');
    if (!categoria) {
        return undefined;
    }
    return categoria._id;
};

// título de 3 a 150 caracteres (mínimo para guardar un borrador); devuelve el error o null
const errorDeTitulo = (tituloLimpio) => {
    if (tituloLimpio.length < 3) {
        return 'El título debe tener al menos 3 caracteres';
    }
    if (tituloLimpio.length > 150) {
        return 'El título no puede pasar de 150 caracteres';
    }
    return null;
};

// RN-09: lo que debe cumplir un artículo para estar publicado → { campo: error } (vacío si cumple)
const validarMinimosParaPublicar = (titulo, contenido) => {
    const campos = {};

    let tituloTexto = '';
    if (titulo) {
        tituloTexto = String(titulo);
    }
    let contenidoTexto = '';
    if (contenido) {
        contenidoTexto = String(contenido);
    }

    if (tituloTexto.trim().length < MIN_TITULO_PUBLICAR) {
        campos.titulo = `El título debe tener al menos ${MIN_TITULO_PUBLICAR} caracteres`;
    }
    if (contenidoTexto.trim().length < MIN_CONTENIDO_PUBLICAR) {
        campos.contenido = `El contenido debe tener al menos ${MIN_CONTENIDO_PUBLICAR} caracteres`;
    }

    return campos;
};

// RN-04: si dos peticiones calculan el mismo slug a la vez, el índice único rechaza una (11000)
// se reintenta la operación (que vuelve a calcular el slug) hasta 3 veces
const conReintentoDeSlug = async (operacion) => {
    for (let intento = 1; intento <= 3; intento++) {
        try {
            const resultado = await operacion();
            return resultado;
        } catch (error) {
            const choqueDeSlug = error.code === 11000 && error.keyPattern && error.keyPattern.slug;
            //otro error, o ya van 3 choques: lo traduce el manejador central
            if (!choqueDeSlug || intento === 3) {
                throw error;
            }
        }
    }
};

// busca una publicación por id y revisa que sea del usuario: 404 si no existe, 403 si es de otro (RN-06)
// devuelve el documento sin populate, listo para cambiarlo y guardarlo
const buscarPublicacionPropia = async (id, usuario) => {
    //si el id no tiene formato válido, no existe
    if (!mongoose.isValidObjectId(id)) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }

    //consulta a la base de datos
    const publicacion = await Post.findById(id);
    if (!publicacion) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }

    //RN-06: si no es suya → 403
    verificarPropiedad(publicacion.autor, usuario);
    return publicacion;
};

// qué es «público» (RN-07, RN-08, RN-16, RN-18): publicado, no oculto por el admin,
// de un blog activo y de un autor activo. Lo usan el listado, el detalle, comentarios y reacciones.
const filtroPublico = async () => {
    //consulta a la base de datos: blogs y autores desactivados (son pocos) para excluirlos
    const blogsInactivos = await Blog.distinct('_id', { activo: false });
    const autoresInactivos = await User.distinct('_id', { activo: false });

    const filtro = { estado: 'publicado', ocultoPorAdmin: { $ne: true } };
    if (blogsInactivos.length > 0) {
        filtro.blog = { $nin: blogsInactivos };
    }
    if (autoresInactivos.length > 0) {
        filtro.autor = { $nin: autoresInactivos };
    }
    return filtro;
};

// busca por id un artículo que un visitante PUEDE ver; si no, SIEMPRE el mismo 404 (nunca 403)
// la usan comentarios y reacciones (RN-14: solo en artículos publicados)
const buscarPublicacionPublica = async (id) => {
    //si el id no tiene formato válido, no existe
    if (!mongoose.isValidObjectId(id)) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }

    const filtro = await filtroPublico();
    filtro._id = id;

    //consulta a la base de datos
    const publicacion = await Post.findOne(filtro);
    if (!publicacion) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }
    return publicacion;
};

// lee un parámetro de la dirección como texto; si llega repetido (?a=1&a=2 → lista) se ignora
const textoDeConsulta = (valor) => {
    if (typeof valor === 'string') {
        return valor.trim();
    }
    return '';
};

// POST /api/posts · { titulo, resumen, contenido, portada, categoria, etiquetas }
const crearBorrador = async (datosPublicacion, usuario) => {
    //destructuracion de objetos
    const { titulo, resumen, contenido, portada, categoria, etiquetas } = datosPublicacion || {};

    //consulta a la base de datos: el blog sale de la sesión, nunca del body
    const blog = await Blog.findOne({ autor: usuario.id }).select('_id activo');
    if (!blog) {
        throw new AppError(400, 'VALIDACION', 'Primero debes crear tu blog');
    }
    if (!blog.activo) {
        throw new AppError(400, 'VALIDACION', 'Tu blog está desactivado; no puedes crear publicaciones');
    }

    //validaciones del borrador (RN-09 completo se exige al publicar)
    const campos = {};

    let tituloLimpio = '';
    if (typeof titulo === 'string') {
        tituloLimpio = titulo.trim();
    }
    const errorTitulo = errorDeTitulo(tituloLimpio);
    if (errorTitulo) {
        campos.titulo = errorTitulo;
    }

    //RN-12: etiquetas normalizadas
    const etiquetasLimpias = leerEtiquetas(etiquetas);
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

    //null o sin enviar = vacío (el modelo valida largos y la URL de la portada → 400)
    let resumenLimpio = '';
    if (resumen !== undefined && resumen !== null) {
        resumenLimpio = resumen;
    }
    let contenidoLimpio = '';
    if (contenido !== undefined && contenido !== null) {
        contenidoLimpio = contenido;
    }
    let portadaLimpia = '';
    if (portada !== undefined && portada !== null) {
        portadaLimpia = portada;
    }

    //lista blanca: estado, autor, blog, slug y fechaPublicacion nunca se toman del body
    const nuevaPublicacion = {
        blog: blog._id,
        autor: usuario.id,
        titulo: tituloLimpio,
        resumen: resumenLimpio,
        contenido: contenidoLimpio,
        portada: portadaLimpia,
        categoria: categoriaId,
        etiquetas: etiquetasLimpias,
        estado: 'borrador',
        fechaPublicacion: null
    };

    //RN-04: slug único a partir del título (mi-titulo, mi-titulo-2...)
    const publicacion = await conReintentoDeSlug(async () => {
        nuevaPublicacion.slug = await crearSlugUnico(tituloLimpio, Post);
        const creada = await Post.create(nuevaPublicacion);
        return creada;
    });

    await publicacion.populate(POBLAR);
    return publicacionCompleta(publicacion);
};

// PUT /api/posts/:id · edición parcial: solo cambia lo que viene (RF-10, RN-05, RN-06, RN-09, RN-10, RN-12)
const editarPublicacion = async (id, datosPublicacion, usuario) => {
    //RN-06: existe y es mía, ANTES de revisar el body (a un ajeno, 403 sin cambiar nada)
    const publicacion = await buscarPublicacionPropia(id, usuario);

    //destructuracion de objetos
    const { titulo, resumen, contenido, portada, categoria, etiquetas } = datosPublicacion || {};

    const campos = {};
    const cambios = {};

    //validaciones: solo de lo que vino
    if (titulo !== undefined) {
        let tituloLimpio = '';
        if (typeof titulo === 'string') {
            tituloLimpio = titulo.trim();
        }
        const errorTitulo = errorDeTitulo(tituloLimpio);
        if (errorTitulo) {
            campos.titulo = errorTitulo;
        } else {
            cambios.titulo = tituloLimpio;
        }
    }

    //resumen, contenido y portada: texto, o null para dejarlos vacíos (el modelo valida largos y URL)
    if (resumen !== undefined) {
        if (resumen === null) {
            cambios.resumen = '';
        } else if (typeof resumen === 'string') {
            cambios.resumen = resumen;
        } else {
            campos.resumen = 'Debe ser un texto';
        }
    }
    if (contenido !== undefined) {
        if (contenido === null) {
            cambios.contenido = '';
        } else if (typeof contenido === 'string') {
            cambios.contenido = contenido;
        } else {
            campos.contenido = 'Debe ser un texto';
        }
    }
    if (portada !== undefined) {
        if (portada === null) {
            cambios.portada = '';
        } else if (typeof portada === 'string') {
            cambios.portada = portada;
        } else {
            campos.portada = 'Debe ser un texto';
        }
    }

    //RN-12: igual que al crear
    if (etiquetas !== undefined) {
        const etiquetasLimpias = leerEtiquetas(etiquetas);
        if (etiquetasLimpias === null) {
            campos.etiquetas = 'Las etiquetas deben ser una lista o un texto separado por comas';
        } else if (etiquetasLimpias.length > MAX_ETIQUETAS) {
            campos.etiquetas = `Máximo ${MAX_ETIQUETAS} etiquetas`;
        } else {
            cambios.etiquetas = etiquetasLimpias;
        }
    }

    //null quita la categoría
    if (categoria !== undefined) {
        const categoriaId = await leerCategoria(categoria);
        if (categoriaId === undefined) {
            campos.categoria = 'La categoría no existe o está desactivada';
        } else {
            cambios.categoria = categoriaId;
        }
    }

    if (Object.keys(campos).length > 0) {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos del formulario', campos);
    }

    //RN-09: si está publicado, después de los cambios debe seguir cumpliendo los mínimos
    if (publicacion.estado === 'publicado') {
        let tituloFinal = publicacion.titulo;
        if (cambios.titulo !== undefined) {
            tituloFinal = cambios.titulo;
        }
        let contenidoFinal = publicacion.contenido;
        if (cambios.contenido !== undefined) {
            contenidoFinal = cambios.contenido;
        }

        const faltantes = validarMinimosParaPublicar(tituloFinal, contenidoFinal);
        if (Object.keys(faltantes).length > 0) {
            throw new AppError(400, 'VALIDACION', 'El artículo está publicado: debe seguir cumpliendo el mínimo de título y contenido', faltantes);
        }
    }

    const cambiaTitulo = cambios.titulo !== undefined && cambios.titulo !== publicacion.titulo;

    //aplicar los cambios
    if (cambios.titulo !== undefined) {
        publicacion.titulo = cambios.titulo;
    }
    if (cambios.resumen !== undefined) {
        publicacion.resumen = cambios.resumen;
    }
    if (cambios.contenido !== undefined) {
        publicacion.contenido = cambios.contenido;
    }
    if (cambios.portada !== undefined) {
        publicacion.portada = cambios.portada;
    }
    if (cambios.categoria !== undefined) {
        publicacion.categoria = cambios.categoria;
    }
    if (cambios.etiquetas !== undefined) {
        publicacion.etiquetas = cambios.etiquetas;
    }

    //guardar con save() para que corran las validaciones del modelo
    //RN-05: el slug solo se recalcula si cambió el título y NUNCA se ha publicado
    if (cambiaTitulo && !publicacion.fechaPublicacion) {
        await conReintentoDeSlug(async () => {
            publicacion.slug = await crearSlugUnico(publicacion.titulo, Post, publicacion._id);
            const guardada = await publicacion.save();
            return guardada;
        });
    } else {
        await publicacion.save();
    }

    await publicacion.populate(POBLAR);
    return publicacionCompleta(publicacion);
};

// GET /api/me/posts · ?estado=&pagina=&limite= (10 por defecto, máximo 50), la más reciente primero
const listarMisPublicaciones = async (consulta, usuario) => {
    //el autor sale SIEMPRE de la sesión
    const filtro = { autor: usuario.id };

    //destructuracion de objetos
    const { estado } = consulta || {};

    if (estado !== undefined && estado !== '') {
        if (!ESTADOS.includes(estado)) {
            throw new AppError(400, 'VALIDACION', 'El estado no es válido', { estado: 'Usa borrador, publicado o archivado' });
        }
        filtro.estado = estado;
    }

    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 10, limiteMaximo: 50 });

    //consulta a la base de datos (sin contenido, CONTRATO.md §4.6; _id desempata para que las páginas no repitan)
    const publicaciones = await Post.find(filtro).select('-contenido').sort({ actualizadoEn: -1, _id: -1 }).skip(saltar).limit(limite).populate(POBLAR);
    const total = await Post.countDocuments(filtro);

    const lista = [];
    for (const publicacion of publicaciones) {
        lista.push(publicacionListado(publicacion));
    }

    return { publicaciones: lista, paginacion: crearPaginacion(pagina, limite, total) };
};

// GET /api/me/posts/:id · publicación completa en cualquier estado, para el editor (404 / 403)
const obtenerMiPublicacion = async (id, usuario) => {
    const publicacion = await buscarPublicacionPropia(id, usuario);

    await publicacion.populate(POBLAR);
    return publicacionCompleta(publicacion);
};

// PATCH /api/posts/:id/publish · { publicar: true | false } (RF-09, RN-06, RN-09, RN-10)
const cambiarPublicacion = async (id, datosPublicar, usuario) => {
    //RN-06: existe y es mía, antes de mirar el body
    const publicacion = await buscarPublicacionPropia(id, usuario);

    //destructuracion de objetos
    const { publicar } = datosPublicar || {};

    if (typeof publicar !== 'boolean') {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', { publicar: 'Envía publicar: true para publicar o false para despublicar' });
    }

    if (publicar) {
        //RN-09: mínimos sobre lo que YA está guardado (el editor guarda antes con PUT)
        const faltantes = validarMinimosParaPublicar(publicacion.titulo, publicacion.contenido);
        if (Object.keys(faltantes).length > 0) {
            throw new AppError(400, 'VALIDACION', 'No se puede publicar todavía', faltantes);
        }

        publicacion.estado = 'publicado';

        //RN-10: la fecha se registra la primera vez; al republicar no cambia
        if (!publicacion.fechaPublicacion) {
            publicacion.fechaPublicacion = new Date();
        }
    } else {
        //despublicar: vuelve a borrador; fechaPublicacion se conserva (RN-05 y RN-10)
        publicacion.estado = 'borrador';
    }

    await publicacion.save();
    await publicacion.populate(POBLAR);

    let mensaje = 'Publicación despublicada';
    if (publicar) {
        mensaje = 'Publicación publicada';
    }

    return { publicacion: publicacionCompleta(publicacion), mensaje: mensaje };
};

// DELETE /api/posts/:id · RN-11: borrado lógico, solo cambia el estado a "archivado"
const archivarPublicacion = async (id, usuario) => {
    const publicacion = await buscarPublicacionPropia(id, usuario);

    publicacion.estado = 'archivado';
    await publicacion.save();

    await publicacion.populate(POBLAR);
    return publicacionCompleta(publicacion);
};

// GET /api/posts · ?buscar=&categoria=&etiqueta=&autor=&blog=&pagina=&limite= (9 por defecto, máximo 30)
// RF-05, RF-12, RF-13 · si la categoría, el autor o el blog no existen → lista vacía, no error
const listarPublicaciones = async (consulta) => {
    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 9, limiteMaximo: 30 });

    //destructuracion de objetos
    const { buscar, etiqueta, categoria, autor, blog } = consulta || {};

    //RN-07, RN-08, RN-16, RN-18
    const filtro = await filtroPublico();

    //M2 y M3: busca en el título O en el autor (nombre o username), sin importar mayúsculas ni tildes
    const textoBuscar = textoDeConsulta(buscar);
    if (textoBuscar) {
        const condiciones = [{ titulo: crearRegexSinTildes(textoBuscar) }];

        //consulta a la base de datos: autores activos que coinciden con el texto
        const filtroAutores = filtroNombreOUsername(textoBuscar);
        if (filtroAutores) {
            filtroAutores.activo = true;
            const autoresQueCoinciden = await User.distinct('_id', filtroAutores);
            if (autoresQueCoinciden.length > 0) {
                condiciones.push({ autor: { $in: autoresQueCoinciden } });
            }
        }

        filtro.$or = condiciones;
    }

    //RN-12: etiqueta normalizada igual que al guardar ("Node JS" → "node-js")
    const textoEtiqueta = textoDeConsulta(etiqueta);
    if (textoEtiqueta) {
        const etiquetaNormalizada = crearSlug(textoEtiqueta);
        if (!etiquetaNormalizada) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.etiquetas = etiquetaNormalizada;
    }

    //categoría por slug: si no existe → lista vacía
    const textoCategoria = textoDeConsulta(categoria);
    if (textoCategoria) {
        const categoriaEncontrada = await Category.findOne({ slug: crearSlug(textoCategoria) }).select('_id');
        if (!categoriaEncontrada) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.categoria = categoriaEncontrada._id;
    }

    //M3: autor por nombre o username, parcial, sin tildes y con o sin @ («ana» → todas las Anas)
    //solo autores activos: reemplaza el $nin del filtro público sin riesgo
    const filtroAutor = filtroNombreOUsername(textoDeConsulta(autor));
    if (filtroAutor) {
        filtroAutor.activo = true;
        const autoresEncontrados = await User.distinct('_id', filtroAutor);
        if (autoresEncontrados.length === 0) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.autor = { $in: autoresEncontrados };
    }

    //blog por slug (activo): reemplaza el $nin del filtro público sin riesgo
    const textoBlog = textoDeConsulta(blog).toLowerCase();
    if (textoBlog) {
        const blogEncontrado = await Blog.findOne({ slug: textoBlog, activo: true }).select('_id');
        if (!blogEncontrado) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.blog = blogEncontrado._id;
    }

    //consulta a la base de datos (sin contenido; índice {estado, fechaPublicacion}; _id desempata)
    const publicaciones = await Post.find(filtro).select('-contenido').sort({ fechaPublicacion: -1, _id: -1 }).skip(saltar).limit(limite).populate(POBLAR);
    const total = await Post.countDocuments(filtro);

    const lista = [];
    for (const publicacion of publicaciones) {
        lista.push(publicacionListado(publicacion));
    }

    return { publicaciones: lista, paginacion: crearPaginacion(pagina, limite, total) };
};

// GET /api/posts/:slug · RF-14 · si no es pública, SIEMPRE el mismo 404 (nunca 403)
const obtenerPublicacionPublica = async (slug) => {
    const filtro = await filtroPublico();
    filtro.slug = String(slug).trim().toLowerCase();

    //consulta a la base de datos
    const publicacion = await Post.findOne(filtro).populate(POBLAR);
    if (!publicacion) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }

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
    POBLAR
};
