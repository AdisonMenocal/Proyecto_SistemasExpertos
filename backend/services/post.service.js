/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Reglas de publicaciones: borradores, edición, publicar/archivar, slug único,
 * mis publicaciones y listado/detalle públicos con filtros y paginación.
 */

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

const MIN_TITULO_PUBLICAR = 5;
const MIN_CONTENIDO_PUBLICAR = 50;

const POBLAR = [
    { path: 'categoria', select: 'nombre slug' },
    { path: 'autor', select: 'nombre username avatar biografia' },
    { path: 'blog', select: 'nombre slug' }
];

const categoriaResumida = (categoria) => {
    if (!categoria) {
        return null;
    }
    return { id: String(categoria._id), nombre: categoria.nombre, slug: categoria.slug };
};

const blogResumido = (blog) => {
    if (!blog) {
        return null;
    }
    return { nombre: blog.nombre, slug: blog.slug };
};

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

const leerCategoria = async (valor) => {
    if (valor === undefined || valor === null || valor === '') {
        return null;
    }
    if (!mongoose.isValidObjectId(valor)) {
        return undefined;
    }

    const categoria = await Category.findOne({ _id: valor, activo: true }).select('_id');
    if (!categoria) {
        return undefined;
    }
    return categoria._id;
};

const errorDeTitulo = (tituloLimpio) => {
    if (tituloLimpio.length < 3) {
        return 'El título debe tener al menos 3 caracteres';
    }
    if (tituloLimpio.length > 150) {
        return 'El título no puede pasar de 150 caracteres';
    }
    return null;
};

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

const conReintentoDeSlug = async (operacion) => {
    for (let intento = 1; intento <= 3; intento++) {
        try {
            const resultado = await operacion();
            return resultado;
        } catch (error) {
            const choqueDeSlug = error.code === 11000 && error.keyPattern && error.keyPattern.slug;
            if (!choqueDeSlug || intento === 3) {
                throw error;
            }
        }
    }
};

const buscarPublicacionPropia = async (id, usuario) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }

    const publicacion = await Post.findById(id);
    if (!publicacion) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }

    verificarPropiedad(publicacion.autor, usuario);
    return publicacion;
};

const filtroPublico = async () => {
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

const buscarPublicacionPublica = async (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }

    const filtro = await filtroPublico();
    filtro._id = id;

    const publicacion = await Post.findOne(filtro);
    if (!publicacion) {
        throw new AppError(404, 'NO_ENCONTRADO', 'Publicación no encontrada');
    }
    return publicacion;
};

const textoDeConsulta = (valor) => {
    if (typeof valor === 'string') {
        return valor.trim();
    }
    return '';
};

const crearBorrador = async (datosPublicacion, usuario) => {
    const { titulo, resumen, contenido, portada, categoria, etiquetas } = datosPublicacion || {};

    const blog = await Blog.findOne({ autor: usuario.id }).select('_id activo');
    if (!blog) {
        throw new AppError(400, 'VALIDACION', 'Primero debes crear tu blog');
    }
    if (!blog.activo) {
        throw new AppError(400, 'VALIDACION', 'Tu blog está desactivado; no puedes crear publicaciones');
    }

    const campos = {};

    let tituloLimpio = '';
    if (typeof titulo === 'string') {
        tituloLimpio = titulo.trim();
    }
    const errorTitulo = errorDeTitulo(tituloLimpio);
    if (errorTitulo) {
        campos.titulo = errorTitulo;
    }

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

    const publicacion = await conReintentoDeSlug(async () => {
        nuevaPublicacion.slug = await crearSlugUnico(tituloLimpio, Post);
        const creada = await Post.create(nuevaPublicacion);
        return creada;
    });

    await publicacion.populate(POBLAR);
    return publicacionCompleta(publicacion);
};

const editarPublicacion = async (id, datosPublicacion, usuario) => {
    const publicacion = await buscarPublicacionPropia(id, usuario);

    const { titulo, resumen, contenido, portada, categoria, etiquetas } = datosPublicacion || {};

    const campos = {};
    const cambios = {};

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

const listarMisPublicaciones = async (consulta, usuario) => {
    const filtro = { autor: usuario.id };

    const { estado } = consulta || {};

    if (estado !== undefined && estado !== '') {
        if (!ESTADOS.includes(estado)) {
            throw new AppError(400, 'VALIDACION', 'El estado no es válido', { estado: 'Usa borrador, publicado o archivado' });
        }
        filtro.estado = estado;
    }

    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 10, limiteMaximo: 50 });

    const publicaciones = await Post.find(filtro).select('-contenido').sort({ actualizadoEn: -1, _id: -1 }).skip(saltar).limit(limite).populate(POBLAR);
    const total = await Post.countDocuments(filtro);

    const lista = [];
    for (const publicacion of publicaciones) {
        lista.push(publicacionListado(publicacion));
    }

    return { publicaciones: lista, paginacion: crearPaginacion(pagina, limite, total) };
};

const obtenerMiPublicacion = async (id, usuario) => {
    const publicacion = await buscarPublicacionPropia(id, usuario);

    await publicacion.populate(POBLAR);
    return publicacionCompleta(publicacion);
};

const cambiarPublicacion = async (id, datosPublicar, usuario) => {
    const publicacion = await buscarPublicacionPropia(id, usuario);

    const { publicar } = datosPublicar || {};

    if (typeof publicar !== 'boolean') {
        throw new AppError(400, 'VALIDACION', 'Revisa los datos enviados', { publicar: 'Envía publicar: true para publicar o false para despublicar' });
    }

    if (publicar) {
        const faltantes = validarMinimosParaPublicar(publicacion.titulo, publicacion.contenido);
        if (Object.keys(faltantes).length > 0) {
            throw new AppError(400, 'VALIDACION', 'No se puede publicar todavía', faltantes);
        }

        publicacion.estado = 'publicado';

        if (!publicacion.fechaPublicacion) {
            publicacion.fechaPublicacion = new Date();
        }
    } else {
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

const archivarPublicacion = async (id, usuario) => {
    const publicacion = await buscarPublicacionPropia(id, usuario);

    publicacion.estado = 'archivado';
    await publicacion.save();

    await publicacion.populate(POBLAR);
    return publicacionCompleta(publicacion);
};

const listarPublicaciones = async (consulta) => {
    const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 9, limiteMaximo: 30 });

    const { buscar, etiqueta, categoria, autor, blog } = consulta || {};

    const filtro = await filtroPublico();

    const textoBuscar = textoDeConsulta(buscar);
    if (textoBuscar) {
        const condiciones = [{ titulo: crearRegexSinTildes(textoBuscar) }];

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

    const textoEtiqueta = textoDeConsulta(etiqueta);
    if (textoEtiqueta) {
        const etiquetaNormalizada = crearSlug(textoEtiqueta);
        if (!etiquetaNormalizada) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.etiquetas = etiquetaNormalizada;
    }

    const textoCategoria = textoDeConsulta(categoria);
    if (textoCategoria) {
        const categoriaEncontrada = await Category.findOne({ slug: crearSlug(textoCategoria) }).select('_id');
        if (!categoriaEncontrada) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.categoria = categoriaEncontrada._id;
    }

    const filtroAutor = filtroNombreOUsername(textoDeConsulta(autor));
    if (filtroAutor) {
        filtroAutor.activo = true;
        const autoresEncontrados = await User.distinct('_id', filtroAutor);
        if (autoresEncontrados.length === 0) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.autor = { $in: autoresEncontrados };
    }

    const textoBlog = textoDeConsulta(blog).toLowerCase();
    if (textoBlog) {
        const blogEncontrado = await Blog.findOne({ slug: textoBlog, activo: true }).select('_id');
        if (!blogEncontrado) {
            return { publicaciones: [], paginacion: crearPaginacion(pagina, limite, 0) };
        }
        filtro.blog = blogEncontrado._id;
    }

    const publicaciones = await Post.find(filtro).select('-contenido').sort({ fechaPublicacion: -1, _id: -1 }).skip(saltar).limit(limite).populate(POBLAR);
    const total = await Post.countDocuments(filtro);

    const lista = [];
    for (const publicacion of publicaciones) {
        lista.push(publicacionListado(publicacion));
    }

    return { publicaciones: lista, paginacion: crearPaginacion(pagina, limite, total) };
};

const obtenerPublicacionPublica = async (slug) => {
    const filtro = await filtroPublico();
    filtro.slug = String(slug).trim().toLowerCase();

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
