/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Seed (npm run seed): vacía las seis colecciones y las llena siempre igual
 * con datos.js. Opciones: --db <nombre> y --sin-pausa.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { User, Blog, Category, Post, Comment, Reaction } = require('../models');
const { crearSlugUnico } = require('../utils/slug');
const datos = require('./datos');

const MODELOS = [User, Blog, Category, Post, Comment, Reaction];
const DIA = 24 * 60 * 60 * 1000;
const HORA = 60 * 60 * 1000;
const ahora = new Date();

const leerOpciones = () => {
  const args = process.argv.slice(2);
  const i = args.indexOf('--db');
  return { dbName: i >= 0 ? args[i + 1] : undefined, sinPausa: args.includes('--sin-pausa') };
};

const fijarFechas = (Modelo, id, fechas) => Modelo.collection.updateOne({ _id: id }, { $set: fechas });

async function main() {
  const { dbName, sinPausa } = leerOpciones();
  if (!process.env.MONGODB_URI) {
    console.error('❌ Falta MONGODB_URI en backend/.env');
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000, ...(dbName ? { dbName } : {}) });
  const base = mongoose.connection.name;
  console.log(`Conectado a MongoDB · base de datos "${base}"`);

  if (!sinPausa) {
    console.log(`⚠️  Se van a BORRAR todos los datos de "${base}". Ctrl+C en los próximos 3 segundos para cancelar...`);
    await new Promise((resolver) => setTimeout(resolver, 3000));
  }

  await Promise.all(MODELOS.map((Modelo) => Modelo.deleteMany({})));
  await Promise.all(MODELOS.map((Modelo) => Modelo.syncIndexes()));
  console.log('🧹 Colecciones vacías');

  const [hashAdmin, hashUsuarios] = await Promise.all([
    bcrypt.hash(datos.CLAVE_ADMIN, 10),
    bcrypt.hash(datos.CLAVE_USUARIOS, 10),
  ]);
  const usuarios = {};
  const crearUsuario = async (u, rol, passwordHash) => {
    const { blog, publicaciones, ...campos } = u;
    usuarios[u.username] = await User.create({ ...campos, rol, passwordHash });
  };
  await crearUsuario(datos.ADMIN, 'admin', hashAdmin);
  for (const autor of datos.AUTORES) await crearUsuario(autor, 'autor', hashUsuarios);
  for (const lector of datos.LECTORES) await crearUsuario(lector, 'autor', hashUsuarios);
  console.log(`👤 ${Object.keys(usuarios).length} usuarios`);

  const categorias = {};
  for (const c of datos.CATEGORIAS) categorias[c.nombre] = await Category.create(c);
  console.log(`🏷️  ${datos.CATEGORIAS.length} categorías`);

  const publicaciones = {};
  let totalBlogs = 0;
  for (const autor of datos.AUTORES) {
    const dueno = usuarios[autor.username];
    const blog = await Blog.create({ ...autor.blog, autor: dueno._id, slug: await crearSlugUnico(autor.blog.nombre, Blog) });
    totalBlogs += 1;

    for (const p of autor.publicaciones) {
      const seVaAPublicar = p.estado !== 'borrador';
      if (seVaAPublicar && (p.titulo.trim().length < 5 || p.contenido.trim().length < 50)) {
        throw new Error(`El artículo "${p.titulo}" no cumple RN-09 (título ≥ 5, contenido ≥ 50)`);
      }

      const fechaPublicacion = seVaAPublicar ? new Date(ahora.getTime() - p.diasAtras * DIA) : null;
      const creadoEn = new Date((fechaPublicacion || ahora).getTime() - DIA);
      let actualizadoEn = fechaPublicacion || new Date(ahora.getTime() - 2 * HORA);
      if (p.estado === 'archivado') actualizadoEn = new Date(fechaPublicacion.getTime() + 5 * DIA);

      const post = await Post.create({
        blog: blog._id,
        autor: dueno._id,
        titulo: p.titulo,
        slug: await crearSlugUnico(p.titulo, Post),
        resumen: p.resumen,
        contenido: p.contenido,
        portada: p.portada,
        categoria: categorias[p.categoria] ? categorias[p.categoria]._id : null,
        etiquetas: p.etiquetas,
        estado: p.estado,
        fechaPublicacion,
      });
      await fijarFechas(Post, post._id, { creadoEn, actualizadoEn });
      publicaciones[p.titulo] = post;
    }
  }
  const porEstado = (e) => Object.values(publicaciones).filter((p) => p.estado === e).length;
  console.log(`📝 ${totalBlogs} blogs · ${Object.keys(publicaciones).length} artículos (${porEstado('publicado')} publicados, ${porEstado('borrador')} borradores, ${porEstado('archivado')} archivados)`);

  let ocultos = 0;
  for (const [i, c] of datos.COMENTARIOS.entries()) {
    const post = publicaciones[c.articulo];
    if (!post || post.estado !== 'publicado') throw new Error(`Comentario en un artículo no publicado: "${c.articulo}"`);
    const comentario = await Comment.create({
      publicacion: post._id,
      autor: usuarios[c.autor]._id,
      texto: c.texto,
      estado: c.oculto ? 'oculto' : 'visible',
    });
    const fecha = new Date(post.fechaPublicacion.getTime() + (i + 1) * HORA);
    await fijarFechas(Comment, comentario._id, { creadoEn: fecha, actualizadoEn: fecha });
    if (c.oculto) ocultos += 1;
  }
  console.log(`💬 ${datos.COMENTARIOS.length} comentarios (${ocultos} oculto por moderación)`);

  const reacciones = [];
  for (const [titulo, usernames] of Object.entries(datos.REACCIONES)) {
    const post = publicaciones[titulo];
    if (!post || post.estado !== 'publicado') throw new Error(`Reacción en un artículo no publicado: "${titulo}"`);
    for (const username of usernames) {
      reacciones.push({ publicacion: post._id, usuario: usuarios[username]._id, tipo: 'meGusta' });
    }
  }
  await Reaction.insertMany(reacciones);
  console.log(`❤️  ${reacciones.length} «me gusta»`);

  console.log('\n✅ Base lista. Cuentas de prueba:');
  console.table([
    { rol: 'admin', correo: datos.ADMIN.correo, password: datos.CLAVE_ADMIN, nota: '' },
    ...datos.AUTORES.map((a) => ({ rol: 'autor', correo: a.correo, password: datos.CLAVE_USUARIOS, nota: `blog «${a.blog.nombre}»` })),
    ...datos.LECTORES.map((l) => ({
      rol: 'autor', correo: l.correo, password: datos.CLAVE_USUARIOS, nota: l.activo ? 'lector, sin blog' : 'DESACTIVADA (RN-17: login → 403)',
    })),
  ]);
}

main()
  .catch((error) => {
    console.error('❌ El seed falló:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
