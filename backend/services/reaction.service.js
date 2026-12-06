// Servicio de reacciones «me gusta» · RF-16 · RN-13, RN-14

const Reaction = require('../models/Reaction');
const { buscarPublicacionPublica } = require('./post.service');

const TIPO = 'meGusta';   // única reacción de la versión base

// resumen de reacciones (CONTRATO.md §4.9) → { totalMeGusta, meGusta }
const resumenReacciones = async (idPublicacion, usuario) => {
    //consulta a la base de datos: cuántos me gusta tiene
    const totalMeGusta = await Reaction.countDocuments({ publicacion: idPublicacion, tipo: TIPO });

    //sin sesión, meGusta siempre es false
    let meGusta = false;
    if (usuario) {
        const reaccionMia = await Reaction.findOne({ publicacion: idPublicacion, usuario: usuario.id, tipo: TIPO });
        if (reaccionMia) {
            meGusta = true;
        }
    }

    return { totalMeGusta: totalMeGusta, meGusta: meGusta };
};

// GET /api/posts/:id/reactions · pública con sesión opcional
const obtenerReacciones = async (idPublicacion, usuario) => {
    //RN-14: solo artículos publicados (si no, 404)
    const publicacion = await buscarPublicacionPublica(idPublicacion);

    const reacciones = await resumenReacciones(publicacion._id, usuario);
    return reacciones;
};

// POST /api/posts/:id/reactions · alterna el «me gusta» (RN-13, RN-14)
const alternarMeGusta = async (idPublicacion, usuario) => {
    //RN-14: solo artículos publicados (si no, 404)
    const publicacion = await buscarPublicacionPublica(idPublicacion);

    const clave = { publicacion: publicacion._id, usuario: usuario.id, tipo: TIPO };

    //consulta a la base de datos: ¿ya le dio me gusta?
    const reaccionExistente = await Reaction.findOne(clave);
    if (reaccionExistente) {
        //RN-13: reaccionar de nuevo lo quita
        await Reaction.deleteOne(clave);
    } else {
        try {
            await Reaction.create(clave);
        } catch (error) {
            //doble clic al mismo tiempo: el índice único responde 11000 = ya le gustaba (no es error)
            if (error.code !== 11000) {
                throw error;
            }
        }
    }

    const reacciones = await resumenReacciones(publicacion._id, usuario);

    let mensaje = 'Ya no te gusta esta publicación';
    if (reacciones.meGusta) {
        mensaje = 'Te gusta esta publicación';
    }

    return { reacciones: reacciones, mensaje: mensaje };
};

module.exports = { obtenerReacciones, alternarMeGusta };
