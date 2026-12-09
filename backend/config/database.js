/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Conexión a MongoDB Atlas con Mongoose usando MONGODB_URI del .env;
 * si falla muestra un mensaje claro y detiene el proceso.
 */

const mongoose = require('mongoose');

async function conectarDB() {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        console.error('Falta MONGODB_URI en el archivo .env');
        console.error('Copia backend/.env.example como backend/.env y pega la cadena de conexión.');
        process.exit(1);
    }

    try {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

        console.log(`MongoDB conectado: ${mongoose.connection.host} · base de datos "${mongoose.connection.name}"`);
    } catch (error) {
        console.error('No se pudo conectar a MongoDB.');
        console.error(`   Motivo: ${error.message}`);
        process.exit(1);
    }
};

module.exports = conectarDB;
