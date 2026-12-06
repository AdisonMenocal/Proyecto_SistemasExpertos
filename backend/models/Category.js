// Colección "categories" · RF-17 · RN-12, RN-19

const mongoose = require('mongoose');
const { FECHAS, FORMATO_JSON, PATRON_SLUG } = require('./comun');
const { crearSlug } = require('../utils/slug');

const categorySchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: [true, 'El nombre de la categoría es obligatorio'],
            trim: true,
            minlength: [2, 'El nombre de la categoría debe tener al menos 2 caracteres'],
            maxlength: [40, 'El nombre de la categoría no puede pasar de 40 caracteres'],
        },
        // Se calcula solo a partir del nombre (ver abajo)
        slug: {
            type: String,
            required: [true, 'La categoría necesita un slug'],
            match: [PATRON_SLUG, 'El slug de la categoría no es válido'],
        },
        descripcion: {
            type: String,
            trim: true,
            default: '',
            maxlength: [300, 'La descripción no puede pasar de 300 caracteres'],
        },
        activo: { type: Boolean, default: true }, // DELETE solo pone false
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

// RN-12: el slug sale del nombre normalizado. Así «Tecnología» y «tecnologia» dan el mismo
// slug y la segunda choca con el índice único → 409 «Ya existe esa categoría».
// (Sin "next": Mongoose 9 ya no lo usa en los pre-hooks.)
categorySchema.pre('validate', function calcularSlug() {
    if (this.isModified('nombre') || !this.slug) {
        this.slug = crearSlug(this.nombre);
    }
});

categorySchema.index({ slug: 1 }, { unique: true });

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;
