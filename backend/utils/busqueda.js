/*
 * Integrantes: I4 · Johnny Alexander Alvarenga Ortez (búsqueda del listado público y comentarios)
 *              I3 · Adison Josué Menocal Mondragón (filtros de los listados del administrador)
 *
 * Búsqueda de texto sin importar mayúsculas ni tildes (expresiones
 * regulares) y filtro por nombre o username para listados y filtros.
 */

const GRUPOS = {
    a: '[aáàäâAÁÀÄÂ]',
    e: '[eéèëêEÉÈËÊ]',
    i: '[iíìïîIÍÌÏÎ]',
    o: '[oóòöôOÓÒÖÔ]',
    u: '[uúùüûUÚÙÜÛ]',
    n: '[nñNÑ]'
};

const MAX_TEXTO_BUSQUEDA = 100;

const quitarTildes = (texto) => {
    return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '');
};

const crearRegexSinTildes = (texto) => {
    const textoLimpio = quitarTildes(texto).toLowerCase().slice(0, MAX_TEXTO_BUSQUEDA);

    const textoSeguro = textoLimpio.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    let patron = '';
    for (const letra of textoSeguro) {
        if (GRUPOS[letra]) {
            patron += GRUPOS[letra];
        } else {
            patron += letra;
        }
    }

    return { $regex: patron, $options: 'i' };
};

const textoDePersona = (texto) => {
    let limpio = String(texto).trim();
    if (limpio.startsWith('@')) {
        limpio = limpio.slice(1).trim();
    }
    return limpio;
};

const filtroNombreOUsername = (texto) => {
    const limpio = textoDePersona(texto);
    if (!limpio) {
        return null;
    }

    return {
        $or: [
            { nombre: crearRegexSinTildes(limpio) },
            { username: crearRegexSinTildes(limpio) }
        ]
    };
};

module.exports = { quitarTildes, crearRegexSinTildes, textoDePersona, filtroNombreOUsername, MAX_TEXTO_BUSQUEDA };
