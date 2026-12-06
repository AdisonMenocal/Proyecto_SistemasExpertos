// Controlador de publicaciones: recibe la petición, llama al servicio y responde

const postService = require('../services/post.service');

// POST /api/posts
const crearBorrador = async (req, res, next) => {
    try {
        const datosPublicacion = req.body;
        const usuario = req.usuario;   // el autor y el blog salen de la sesión
        const publicacion = await postService.crearBorrador(datosPublicacion, usuario);

        res.status(201).json({
            ok: true,
            mensaje: 'Borrador guardado',
            data: publicacion
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// PUT /api/posts/:id
const editarPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosPublicacion = req.body;
        const usuario = req.usuario;
        const publicacion = await postService.editarPublicacion(id, datosPublicacion, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Publicación actualizada',
            data: publicacion
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// GET /api/me/posts
const listarMisPublicaciones = async (req, res, next) => {
    try {
        const consulta = req.query;   // ?estado=&pagina=&limite=
        const usuario = req.usuario;
        const resultado = await postService.listarMisPublicaciones(consulta, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.publicaciones,
            paginacion: resultado.paginacion
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// GET /api/me/posts/:id (publicación completa para el editor)
const obtenerMiPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        const publicacion = await postService.obtenerMiPublicacion(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: publicacion
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// PATCH /api/posts/:id/publish · { publicar: true | false }
const cambiarPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const datosPublicar = req.body;
        const usuario = req.usuario;
        const resultado = await postService.cambiarPublicacion(id, datosPublicar, usuario);

        //el mensaje cambia: «Publicación publicada» o «Publicación despublicada»
        res.status(200).json({
            ok: true,
            mensaje: resultado.mensaje,
            data: resultado.publicacion
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// DELETE /api/posts/:id (archiva, no borra: RN-11)
const archivarPublicacion = async (req, res, next) => {
    try {
        const id = req.params.id;
        const usuario = req.usuario;
        const publicacion = await postService.archivarPublicacion(id, usuario);

        res.status(200).json({
            ok: true,
            mensaje: 'Publicación archivada',
            data: publicacion
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// GET /api/posts (pública)
const listarPublicaciones = async (req, res, next) => {
    try {
        const consulta = req.query;   // ?buscar=&categoria=&etiqueta=&autor=&blog=&pagina=&limite=
        const resultado = await postService.listarPublicaciones(consulta);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: resultado.publicaciones,
            paginacion: resultado.paginacion
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

// GET /api/posts/:slug (pública; si no es pública → 404)
const obtenerPublicacionPublica = async (req, res, next) => {
    try {
        const slug = req.params.slug;
        const publicacion = await postService.obtenerPublicacionPublica(slug);

        res.status(200).json({
            ok: true,
            mensaje: 'Consulta exitosa',
            data: publicacion
        });
    } catch (error) {
        // errores que lanzamos nosotros (400, 401, 403, 404, 409): se responden aquí, como en clase
        if (error.status) {
            return res.status(error.status).json({
                ok: false,
                error: { codigo: error.codigo, mensaje: error.message, campos: error.campos }
            });
        }
        // errores inesperados o de Mongoose: los traduce el manejador central (nunca mostramos error.message)
        next(error);
    }
};

module.exports = {
    crearBorrador,
    editarPublicacion,
    listarMisPublicaciones,
    obtenerMiPublicacion,
    cambiarPublicacion,
    archivarPublicacion,
    listarPublicaciones,
    obtenerPublicacionPublica
};
