/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Reúne los seis modelos para importarlos juntos
 * (lo usan el seed y probar-modelos.js).
 */

module.exports = {
    User: require('./User'),
    Blog: require('./Blog'),
    Category: require('./Category'),
    Post: require('./Post'),
    Comment: require('./Comment'),
    Reaction: require('./Reaction'),
};
