/*
 * Integrantes: I3 · Adison Josué Menocal Mondragón (arranque del servidor)
 *              I4 · Johnny Alexander Alvarenga Ortez (conexión a MongoDB)
 *
 * Punto de arranque: lee el .env, conecta a MongoDB y solo después
 * enciende el servidor en el puerto configurado.
 */

require('dotenv').config();

const app = require('./app');
const conectarMongoDB = require('./config/database');

const PORT = process.env.PORT || 3000;

async function iniciarServidor() {

  await conectarMongoDB();

  app.listen(PORT, () => {
  console.log(`API escuchando en http://localhost:${PORT}/api`);
  console.log(`Prueba: http://localhost:${PORT}/api/health`);
});
}

iniciarServidor();
