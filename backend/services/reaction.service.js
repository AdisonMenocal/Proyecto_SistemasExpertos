/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Reglas de «me gusta»: contar, saber si el usuario ya reaccionó y
 * alternar sin duplicados (reaccionar de nuevo lo quita).
 */

const Reaction = require('../models/Reaction');
const { buscarPublicacionPublica } = require('./post.service');

const TIPO = 'meGusta';

const resumenReacciones = async (idPublicacion, usuario) => {
    const totalMeGusta = await Reaction.countDocuments({ publicacion: idPublicacion, tipo: TIPO });

    let meGusta = false;
    if (usuario) {
        const reaccionMia = await Reaction.findOne({ publicacion: idPublicacion, usuario: usuario.id, tipo: TIPO });
        if (reaccionMia) {
            meGusta = true;
        }
    }

    return { totalMeGusta: totalMeGusta, meGusta: meGusta };
};

const obtenerReacciones = async (idPublicacion, usuario) => {
    const publicacion = await buscarPublicacionPublica(idPublicacion);

    const reacciones = await resumenReacciones(publicacion._id, usuario);
    return reacciones;
};

const alternarMeGusta = async (idPublicacion, usuario) => {
    const publicacion = await buscarPublicacionPublica(idPublicacion);

    const clave = { publicacion: publicacion._id, usuario: usuario.id, tipo: TIPO };

    const reaccionExistente = await Reaction.findOne(clave);
    if (reaccionExistente) {
        await Reaction.deleteOne(clave);
    } else {
        try {
            await Reaction.create(clave);
        } catch (error) {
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
