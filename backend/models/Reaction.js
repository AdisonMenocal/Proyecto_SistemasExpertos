// Colección "reactions" · RF-16 · RN-13, RN-14
// Un documento = un «me gusta» de un usuario en un artículo.

const mongoose = require('mongoose');
const { FORMATO_JSON } = require('./comun');

const { ObjectId } = mongoose.Schema.Types;

const reactionSchema = new mongoose.Schema(
    {
        publicacion: { type: ObjectId, ref: 'Post', required: [true, 'La reacción debe tener una publicación'] },
        usuario: { type: ObjectId, ref: 'User', required: [true, 'La reacción debe tener un usuario'] }, // del token
        // Solo «me gusta» en la versión base. El campo queda para otras reacciones (P2).
        tipo: {
            type: String,
            enum: { values: ['meGusta'], message: 'Solo existe la reacción meGusta' },
            default: 'meGusta',
        },
    },
    // Una reacción no se edita: solo fecha de creación
    { timestamps: { createdAt: 'creadoEn', updatedAt: false }, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

// RN-13: un «me gusta» por usuario y artículo, aunque llegue un doble clic al mismo tiempo
reactionSchema.index({ publicacion: 1, usuario: 1, tipo: 1 }, { unique: true });

const Reaction = mongoose.model('Reaction', reactionSchema);

module.exports = Reaction;
