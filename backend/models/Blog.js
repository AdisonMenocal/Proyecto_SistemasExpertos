// Colección "blogs" · RF-04, RF-05, RF-20 · RN-02, RN-03, RN-16

const mongoose = require('mongoose');
const { FECHAS, FORMATO_JSON, PATRON_SLUG, campoUrl } = require('./comun');

const blogSchema = new mongoose.Schema(
    {
        // Dueño del blog. Se toma del token, nunca del cuerpo de la petición.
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
        // Lo genera el servicio con crearSlugUnico() si el usuario no lo envía
        slug: {
            type: String,
            required: [true, 'La dirección (slug) del blog es obligatoria'],
            trim: true,
            lowercase: true,
            minlength: [3, 'La dirección del blog debe tener al menos 3 caracteres'],
            maxlength: [60, 'La dirección del blog no puede pasar de 60 caracteres'],
            match: [PATRON_SLUG, 'La dirección solo puede tener letras minúsculas, números y guiones'],
        },
        imagen: campoUrl('la imagen'), // un solo campo (CONTRATO.md §11, punto 3)
        activo: { type: Boolean, default: true }, // false = sus artículos dejan de verse (RN-16)
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

blogSchema.index({ autor: 1 }, { unique: true }); // RN-02: un blog por usuario
blogSchema.index({ slug: 1 }, { unique: true }); // RN-03: slug único en la plataforma

const Blog = mongoose.model('Blog', blogSchema);

module.exports = Blog;
