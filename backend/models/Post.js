// Colección "posts" · RF-07 a RF-14, RF-20 · RN-04 a RN-12, RN-18

const mongoose = require('mongoose');
const { FECHAS, FORMATO_JSON, PATRON_SLUG, campoUrl, normalizarEtiquetas } = require('./comun');

const { ObjectId } = mongoose.Schema.Types;

const postSchema = new mongoose.Schema(
    {
        // blog y autor se toman del token al crear, nunca del cuerpo de la petición
        blog: { type: ObjectId, ref: 'Blog', required: [true, 'La publicación debe pertenecer a un blog'] },
        autor: { type: ObjectId, ref: 'User', required: [true, 'La publicación debe tener un autor'] },

        // Mínimo 3 = guardar borrador. Para PUBLICAR el servicio exige 5 (RN-09).
        titulo: {
            type: String,
            required: [true, 'El título es obligatorio'],
            trim: true,
            minlength: [3, 'El título debe tener al menos 3 caracteres'],
            maxlength: [150, 'El título no puede pasar de 150 caracteres'],
        },
        // Lo genera el servicio con crearSlugUnico() (RN-04). No cambia después de publicar (RN-05).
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
        // Texto plano. Para PUBLICAR el servicio exige 50 caracteres (RN-09).
        contenido: {
            type: String,
            default: '',
            maxlength: [20000, 'El contenido no puede pasar de 20 000 caracteres'],
        },
        portada: campoUrl('la portada'),
        categoria: { type: ObjectId, ref: 'Category', default: null }, // el servicio revisa que esté activa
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
        // Lo maneja el AUTOR
        estado: {
            type: String,
            enum: {
                values: ['borrador', 'publicado', 'archivado'],
                message: 'El estado solo puede ser borrador, publicado o archivado',
            },
            default: 'borrador',
        },
        // Lo maneja el ADMIN (RN-18). Es otro campo para no tocar el estado del autor.
        ocultoPorAdmin: { type: Boolean, default: false },
        // null hasta la primera publicación; después no cambia (RN-10).
        // Mientras sea null, el slug todavía se puede recalcular (RN-05).
        fechaPublicacion: { type: Date, default: null },
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

// RN-12: normalizar etiquetas ANTES de validar (así el límite de 8 cuenta las ya limpias)
postSchema.pre('validate', function limpiarEtiquetas() {
    if (this.isModified('etiquetas')) {
        this.etiquetas = normalizarEtiquetas(this.etiquetas);
    }
});

// Único
postSchema.index({ slug: 1 }, { unique: true }); // RN-04, RF-20

// Consultas frecuentes
postSchema.index({ estado: 1, fechaPublicacion: -1 }); // listado público (GET /api/posts)
postSchema.index({ blog: 1, estado: 1 }); // artículos de un blog (?blog=)
postSchema.index({ autor: 1, estado: 1 }); // mis publicaciones, ?autor= y /me/stats
postSchema.index({ categoria: 1, estado: 1 }); // filtro por categoría y totalPublicaciones
postSchema.index({ etiquetas: 1 }); // filtro por etiqueta

const Post = mongoose.model('Post', postSchema);

module.exports = Post;
