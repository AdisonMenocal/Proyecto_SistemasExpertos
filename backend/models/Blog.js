/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Esquema de la colección "blogs": autor (único), nombre, descripción,
 * slug único, imagen (URL) y estado activo.
 */

const mongoose = require('mongoose');
const { FECHAS, FORMATO_JSON, PATRON_SLUG, campoUrl } = require('./comun');

const blogSchema = new mongoose.Schema(
    {
        autor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'El blog debe tener un autor'],
        },
        nombre: {
            type: String,
            required: [true, 'El nombre del blog es obligatorio'],
            trim: true,
            minlength: [3, 'El nombre del blog debe tener al menos 3 caracteres'],
            maxlength: [60, 'El nombre del blog no puede pasar de 60 caracteres'],
        },
        descripcion: {
            type: String,
            trim: true,
            default: '',
            maxlength: [300, 'La descripción no puede pasar de 300 caracteres'],
        },
        slug: {
            type: String,
            required: [true, 'La dirección (slug) del blog es obligatoria'],
            trim: true,
            lowercase: true,
            minlength: [3, 'La dirección del blog debe tener al menos 3 caracteres'],
            maxlength: [60, 'La dirección del blog no puede pasar de 60 caracteres'],
            match: [PATRON_SLUG, 'La dirección solo puede tener letras minúsculas, números y guiones'],
        },
        imagen: campoUrl('la imagen'),
        activo: { type: Boolean, default: true },
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

blogSchema.index({ autor: 1 }, { unique: true });
blogSchema.index({ slug: 1 }, { unique: true });

const Blog = mongoose.model('Blog', blogSchema);

module.exports = Blog;
