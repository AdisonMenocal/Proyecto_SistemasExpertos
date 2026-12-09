/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Esquema de la colección "posts": blog, autor, título, slug, contenido,
 * categoría, etiquetas, estado, ocultoPorAdmin y fechaPublicacion.
 */

const mongoose = require('mongoose');
const { FECHAS, FORMATO_JSON, PATRON_SLUG, campoUrl, normalizarEtiquetas } = require('./comun');

const { ObjectId } = mongoose.Schema.Types;

const postSchema = new mongoose.Schema(
    {
        blog: { type: ObjectId, ref: 'Blog', required: [true, 'La publicación debe pertenecer a un blog'] },
        autor: { type: ObjectId, ref: 'User', required: [true, 'La publicación debe tener un autor'] },

        titulo: {
            type: String,
            required: [true, 'El título es obligatorio'],
            trim: true,
            minlength: [3, 'El título debe tener al menos 3 caracteres'],
            maxlength: [150, 'El título no puede pasar de 150 caracteres'],
        },
        slug: {
            type: String,
            required: [true, 'La publicación necesita un slug'],
            match: [PATRON_SLUG, 'El slug de la publicación no es válido'],
        },
        resumen: {
            type: String,
            trim: true,
            default: '',
            maxlength: [300, 'El resumen no puede pasar de 300 caracteres'],
        },
        contenido: {
            type: String,
            default: '',
            maxlength: [20000, 'El contenido no puede pasar de 20 000 caracteres'],
        },
        portada: campoUrl('la portada'),
        categoria: { type: ObjectId, ref: 'Category', default: null },
        etiquetas: {
            type: [String],
            default: [],
            validate: [
                { validator: (lista) => lista.length <= 8, message: 'Máximo 8 etiquetas' },
                {
                    validator: (lista) => lista.every((etiqueta) => etiqueta.length <= 30),
                    message: 'Cada etiqueta puede tener máximo 30 caracteres',
                },
            ],
        },
        estado: {
            type: String,
            enum: {
                values: ['borrador', 'publicado', 'archivado'],
                message: 'El estado solo puede ser borrador, publicado o archivado',
            },
            default: 'borrador',
        },
        ocultoPorAdmin: { type: Boolean, default: false },
        fechaPublicacion: { type: Date, default: null },
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

postSchema.pre('validate', function limpiarEtiquetas() {
    if (this.isModified('etiquetas')) {
        this.etiquetas = normalizarEtiquetas(this.etiquetas);
    }
});

postSchema.index({ slug: 1 }, { unique: true });

postSchema.index({ estado: 1, fechaPublicacion: -1 });
postSchema.index({ blog: 1, estado: 1 });
postSchema.index({ autor: 1, estado: 1 });
postSchema.index({ categoria: 1, estado: 1 });
postSchema.index({ etiquetas: 1 });

const Post = mongoose.model('Post', postSchema);

module.exports = Post;
