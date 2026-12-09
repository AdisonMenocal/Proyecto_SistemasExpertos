/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Esquema de la colección "comments": publicación, autor, texto y
 * estado (visible u oculto).
 */

const mongoose = require('mongoose');
const { FECHAS, FORMATO_JSON } = require('./comun');

const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema(
    {
        publicacion: { type: ObjectId, ref: 'Post', required: [true, 'El comentario debe pertenecer a una publicación'] },
        autor: { type: ObjectId, ref: 'User', required: [true, 'El comentario debe tener un autor'] },
        texto: {
            type: String,
            required: [true, 'El comentario no puede estar vacío'],
            trim: true,
            minlength: [1, 'El comentario no puede estar vacío'],
            maxlength: [1000, 'El comentario no puede pasar de 1000 caracteres'],
        },
        estado: {
            type: String,
            enum: { values: ['visible', 'oculto'], message: 'El estado solo puede ser visible u oculto' },
            default: 'visible',
        },
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

commentSchema.index({ publicacion: 1, estado: 1, creadoEn: -1 });

const Comment = mongoose.model('Comment', commentSchema);

module.exports = Comment;
