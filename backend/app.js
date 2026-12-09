/*
 * Integrantes: I3 · Adison Josué Menocal Mondragón (estructura base)
 *              I4 · Johnny Alexander Alvarenga Ortez (montaje de rutas de publicaciones)
 *
 * Arma la aplicación Express: CORS, JSON, /api/health, montaje de las
 * rutas de cada integrante, respuesta 404 y manejador central de errores.
 */

const express = require('express');
const cors = require('cors');

const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.use(cors());

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, mensaje: 'Servidor funcionando', data: { estado: 'ok' } });
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api', require('./routes/blog.routes'));
app.use('/api', require('./routes/category.routes'));
app.use('/api/admin', require('./routes/admin.routes'));
app.use('/api', require('./routes/stats.routes'));
app.use('/api', require('./routes/post.routes'));
app.use('/api', require('./routes/comment.routes'));
app.use('/api', require('./routes/reaction.routes'));

app.use(notFound);

app.use(errorHandler);

module.exports = app;
