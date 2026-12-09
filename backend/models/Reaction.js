/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Esquema de la colección "reactions": un «me gusta» por usuario y
 * publicación (índice único).
 */

const mongoose = require('mongoose');
const { FORMATO_JSON } = require('./comun');

const { ObjectId } = mongoose.Schema.Types;

const reactionSchema = new mongoose.Schema(
    {
        publicacion: { type: ObjectId, ref: 'Post', required: [true, 'La reacción debe tener una publicación'] },
        usuario: { type: ObjectId, ref: 'User', required: [true, 'La reacción debe tener un usuario'] },
        tipo: {
            type: String,
            enum: { values: ['meGusta'], message: 'Solo existe la reacción meGusta' },
            default: 'meGusta',
        },
    },
    { timestamps: { createdAt: 'creadoEn', updatedAt: false }, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

reactionSchema.index({ publicacion: 1, usuario: 1, tipo: 1 }, { unique: true });

const Reaction = mongoose.model('Reaction', reactionSchema);

module.exports = Reaction;
