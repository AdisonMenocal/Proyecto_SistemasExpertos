// Colección "users" · RF-01, RF-03 · RN-01, RN-16, RN-17

const mongoose = require('mongoose');
const { FECHAS, FORMATO_JSON, campoUrl } = require('./comun');

const userSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: [true, 'El nombre es obligatorio'],
            trim: true,
            minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
            maxlength: [60, 'El nombre no puede pasar de 60 caracteres'],
        },
        username: {
            type: String,
            required: [true, 'El username es obligatorio'],
            trim: true,
            lowercase: true,
            match: [/^[a-z0-9_]{3,20}$/, 'El username debe tener de 3 a 20 caracteres: letras minúsculas, números o _'],
        },
        correo: {
            type: String,
            required: [true, 'El correo es obligatorio'],
            trim: true,
            lowercase: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El correo no tiene un formato válido'],
        },
        // Hash de bcrypt. select: false → NO sale en las consultas normales.
        // Para el login: User.findOne({ correo }).select('+passwordHash')
        // La regla «mínimo 8 caracteres» se revisa en el servicio sobre la contraseña, antes del hash.
        passwordHash: {
            type: String,
            required: [true, 'La contraseña es obligatoria'],
            select: false,
        },
        rol: {
            type: String,
            enum: { values: ['autor', 'admin'], message: 'El rol solo puede ser autor o admin' },
            default: 'autor',
        },
        biografia: {
            type: String,
            trim: true,
            default: '',
            maxlength: [300, 'La biografía no puede pasar de 300 caracteres'],
        },
        avatar: campoUrl('avatar'),
        activo: { type: Boolean, default: true }, // false = cuenta desactivada (RN-16, RN-17)
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

// Índices únicos (RN-01). Un duplicado llega como error 11000 → 409 CONFLICTO (errorHandler)
userSchema.index({ correo: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });

const User = mongoose.model('User', userSchema);

module.exports = User;
