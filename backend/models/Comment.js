// Colección "comments" · RF-15 · RN-14, RN-15

const mongoose = require('mongoose');
const { FECHAS, FORMATO_JSON } = require('./comun');

const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema(
    {
        publicacion: { type: ObjectId, ref: 'Post', required: [true, 'El comentario debe pertenecer a una publicación'] },
        autor: { type: ObjectId, ref: 'User', required: [true, 'El comentario debe tener un autor'] }, // del token
        texto: {
            type: String,
            required: [true, 'El comentario no puede estar vacío'],
            trim: true,
            minlength: [1, 'El comentario no puede estar vacío'],
            maxlength: [1000, 'El comentario no puede pasar de 1000 caracteres'],
        },
        // Lo cambian el autor del artículo o el admin (RN-15)
        estado: {
            type: String,
            enum: { values: ['visible', 'oculto'], message: 'El estado solo puede ser visible u oculto' },
            default: 'visible',
        },
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

// Comentarios visibles de un artículo (más recientes primero), contador y moderación
commentSchema.index({ publicacion: 1, estado: 1, creadoEn: -1 });

const Comment = mongoose.model('Comment', commentSchema);

module.exports = Comment;
