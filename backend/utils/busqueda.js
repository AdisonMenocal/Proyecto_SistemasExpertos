// Búsqueda de texto sin importar mayúsculas ni tildes · M2, M3 (CONTRATO.md v1.1)
// «programacion» encuentra «Programación» y al revés

// cada letra se cambia por su grupo con tildes (minúsculas y mayúsculas, por si la base no las iguala sola)
const GRUPOS = {
    a: '[aáàäâAÁÀÄÂ]',
    e: '[eéèëêEÉÈËÊ]',
    i: '[iíìïîIÍÌÏÎ]',
    o: '[oóòöôOÓÒÖÔ]',
    u: '[uúùüûUÚÙÜÛ]',
    n: '[nñNÑ]'
};

// largo máximo del texto que se busca (evita consultas enormes)
const MAX_TEXTO_BUSQUEDA = 100;

// quita las tildes: "Programación" → "Programacion" (la ñ queda como n: su grupo la vuelve a encontrar)
const quitarTildes = (texto) => {
    return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '');
};

// condición de Mongo para buscar el texto dentro de un campo, sin mayúsculas ni tildes
// ej.: filtro.titulo = crearRegexSinTildes('programacion')
const crearRegexSinTildes = (texto) => {
    //1. quitar tildes y pasar a minúsculas
    const textoLimpio = quitarTildes(texto).toLowerCase().slice(0, MAX_TEXTO_BUSQUEDA);

    //2. seguridad: escapar . * + ? etc. para que no funcionen como comodines (node.js busca el punto literal)
    const textoSeguro = textoLimpio.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    //3. cambiar cada vocal (y la n) por su grupo con tildes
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

// texto para buscar a una persona: sin espacios a los lados y sin la @ del inicio («@ana_lopez» → «ana_lopez»)
const textoDePersona = (texto) => {
    let limpio = String(texto).trim();
    if (limpio.startsWith('@')) {
        limpio = limpio.slice(1).trim();
    }
    return limpio;
};

// filtro de usuarios cuyo nombre O username contiene el texto (parcial, sin mayúsculas ni tildes, con o sin @)
// devuelve null si no queda texto; se usa con User.distinct('_id', filtro)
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
