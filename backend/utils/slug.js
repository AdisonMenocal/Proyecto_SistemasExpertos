/*
 * Integrante: I3 · Adison Josué Menocal Mondragón
 *
 * Crea slugs (minúsculas, sin tildes, con guiones) y slugs únicos
 * agregando -2, -3... cuando ya existen.
 */

function crearSlug(texto) {
    return String(texto || '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

async function crearSlugUnico(texto, Modelo, excluirId) {
    const base = crearSlug(texto) || 'sin-titulo';
    let slug = base;
    let numero = 2;

    while (await Modelo.exists(excluirId ? { slug, _id: { $ne: excluirId } } : { slug })) {
        slug = `${base}-${numero}`;
        numero += 1;
    }
    return slug;
}

module.exports = { crearSlug, crearSlugUnico };
