// Servicio de reacciones «me gusta» · RF-16 · RN-13, RN-14
// Aquí van las reglas. El controlador solo recibe la petición, llama a estas funciones y responde.

const { Reaction } = require('../models');
const { buscarPublicacionPublica } = require('./post.service');

const TIPO = 'meGusta'; // única reacción de la versión base

// Reacciones · CONTRATO.md §4.9 → { totalMeGusta, meGusta }
const resumen = async (idPublicacion, usuario) => {
  const [totalMeGusta, mia] = await Promise.all([
    Reaction.countDocuments({ publicacion: idPublicacion, tipo: TIPO }),
    usuario ? Reaction.exists({ publicacion: idPublicacion, usuario: usuario.id, tipo: TIPO }) : null,
  ]);
  return { totalMeGusta, meGusta: Boolean(mia) };
};

/**
 * GET /api/posts/:id/reactions · público con sesión opcional (tokenOpcional)
 * Sin sesión, meGusta siempre es false. Artículo no público → 404.
 */
const obtenerReacciones = async (idPublicacion, usuario) => {
  const publicacion = await buscarPublicacionPublica(idPublicacion);
  return resumen(publicacion._id, usuario);
};

/**
 * POST /api/posts/:id/reactions · alterna el «me gusta» (RN-13, RN-14)
 * 1. Se intenta BORRAR la reacción del usuario: si borró algo, ya no le gusta.
 * 2. Si no había nada, se CREA. Si dos clics llegan al mismo tiempo, el índice único
 *    {publicacion, usuario, tipo} rechaza el segundo (error 11000): eso significa que la
 *    reacción ya existe, así que se trata como éxito y nunca quedan dos documentos.
 * @returns {{ reacciones: object, mensaje: string }}
 */
const alternarMeGusta = async (idPublicacion, usuario) => {
  const publicacion = await buscarPublicacionPublica(idPublicacion);
  const clave = { publicacion: publicacion._id, usuario: usuario.id, tipo: TIPO };

  const { deletedCount } = await Reaction.deleteOne(clave);
  if (deletedCount === 0) {
    try {
      await Reaction.create(clave);
    } catch (error) {
      if (error.code !== 11000) throw error; // duplicado = ya le gustaba: no es un error
    }
  }

  const reacciones = await resumen(publicacion._id, usuario);
  return {
    reacciones,
    mensaje: reacciones.meGusta ? 'Te gusta esta publicación' : 'Ya no te gusta esta publicación',
  };
};

module.exports = { obtenerReacciones, alternarMeGusta };
