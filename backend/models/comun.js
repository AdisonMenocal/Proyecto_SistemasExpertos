/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Piezas compartidas por los modelos: fechas creadoEn/actualizadoEn,
 * conversión a JSON (_id → id) y validación de URL de imágenes.
 */

const { crearSlug } = require('../utils/slug');

const FECHAS = { createdAt: 'creadoEn', updatedAt: 'actualizadoEn' };

const FORMATO_JSON = {
    versionKey: false,
    transform(doc, ret) {
        if (ret._id !== undefined) {
            ret.id = String(ret._id);
            delete ret._id;
        }
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
    },
};

const PATRON_URL = /^https?:\/\/\S+$/;
const PATRON_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function campoUrl(nombre) {
    return {
        type: String,
        trim: true,
        default: '',
        maxlength: [500, `La URL de ${nombre} no puede pasar de 500 caracteres`],
        validate: {
            validator: (valor) => valor === '' || PATRON_URL.test(valor),
            message: `La URL de ${nombre} debe empezar con http:// o https://`,
        },
    };
}

function normalizarEtiquetas(lista) {
    const limpias = (Array.isArray(lista) ? lista : []).map(crearSlug).filter(Boolean);
    return [...new Set(limpias)];
}

module.exports = { FECHAS, FORMATO_JSON, PATRON_URL, PATRON_SLUG, campoUrl, normalizarEtiquetas };
