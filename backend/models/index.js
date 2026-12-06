// Atajo para importar los modelos:
//   const { User, Post } = require('../models');

module.exports = {
    User: require('./User'),
    Blog: require('./Blog'),
    Category: require('./Category'),
    Post: require('./Post'),
    Comment: require('./Comment'),
    Reaction: require('./Reaction'),
};
