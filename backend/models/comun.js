// Piezas que comparten los 6 modelos (docs/modelo-datos.md, sección 2).

const { crearSlug } = require('../utils/slug');

// Fechas automáticas con los nombres de CONTRATO.md (sección 9)
const FECHAS = { createdAt: 'creadoEn', updatedAt: 'actualizadoEn' };

// Al convertir a JSON (res.json): _id → id (texto) y se quitan __v y passwordHash.
// OJO: .lean() se salta esta función. En los servicios usen documentos normales (sin lean)
// o conviertan _id a id a mano.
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

// Patrones (los mismos que valida el contrato, sección 5)
const PATRON_URL = /^https?:\/\/\S+$/;
const PATRON_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Campo de imagen opcional: vacío o una URL http(s) de máximo 500 caracteres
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

// RN-12: minúsculas, sin tildes, espacios → guion, sin vacías ni repetidas
// ["Express", "Node JS", "express", "  "]  →  ["express", "node-js"]
function normalizarEtiquetas(lista) {
    const limpias = (Array.isArray(lista) ? lista : []).map(crearSlug).filter(Boolean);
    return [...new Set(limpias)];
}

module.exports = { FECHAS, FORMATO_JSON, PATRON_URL, PATRON_SLUG, campoUrl, normalizarEtiquetas };
