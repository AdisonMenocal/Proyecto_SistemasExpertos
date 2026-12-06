// Conexión a MongoDB con Mongoose (la llama server.js antes de encender el servidor)

const mongoose = require('mongoose');

async function conectarDB() {
    //la cadena sale del .env (nunca se escribe en el código)
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        console.error('❌ Falta MONGODB_URI en el archivo .env');
        console.error('   Copia backend/.env.example como backend/.env y pega la cadena de conexión.');
        process.exit(1);
    }

    try {
        //si en 10 segundos no encuentra el servidor de MongoDB, se rinde (en vez de quedarse esperando)
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

        console.log(`MongoDB conectado: ${mongoose.connection.host} · base de datos "${mongoose.connection.name}"`);
    } catch (error) {
        console.error('No se pudo conectar a MongoDB.');
        console.error(`   Motivo: ${error.message}`);
        process.exit(1);
    }
};

module.exports = conectarDB;
