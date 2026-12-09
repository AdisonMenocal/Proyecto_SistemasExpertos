/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Esquema de la colección "users": nombre, username, correo, hash de la
 * contraseña (oculto), rol, biografía, avatar y estado activo.
 */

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
        activo: { type: Boolean, default: true },
    },
    { timestamps: FECHAS, toJSON: FORMATO_JSON, toObject: FORMATO_JSON }
);

userSchema.index({ correo: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });

const User = mongoose.model('User', userSchema);

module.exports = User;
