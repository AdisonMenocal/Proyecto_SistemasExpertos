// Seed: deja la base lista para probar y demostrar, SIEMPRE igual.
// Entregable «Base de datos de prueba y script seed».
//
// Uso (dentro de backend):
//   npm run seed                       → vacía y llena la base del MONGODB_URI de tu .env
//   npm run seed -- --db otra_base     → lo mismo, pero en otra base (ej. blogsexpertos_pruebas)
//   npm run seed -- --sin-pausa        → sin la pausa de 3 segundos antes de vaciar
//
// OJO: VACÍA las seis colecciones de esa base. Si tu .env apunta a la base compartida del
// equipo en Atlas, avisa en el grupo antes de correrlo.
//
// Respeta las mismas reglas que la API: contraseñas con bcrypt (como el registro), slugs únicos
// (RN-03, RN-04), un blog por autor (RN-02), etiquetas normalizadas (RN-12, lo hace el modelo),
// mínimos para publicar (RN-09) y fechaPublicacion solo en lo que se publicó alguna vez (RN-10).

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

// Lee "--db nombre" y "--sin-pausa" de la línea de comandos
const leerOpciones = () => {
  const args = process.argv.slice(2);
  const i = args.indexOf('--db');
  return { dbName: i >= 0 ? args[i + 1] : undefined, sinPausa: args.includes('--sin-pausa') };
};

// Cambia las fechas automáticas (timestamps) por fechas realistas. Se usa la colección "cruda"
// porque Mongoose siempre pone la fecha actual al guardar.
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

  // 1. Vaciar las seis colecciones y asegurar los índices (únicos incluidos)
  await Promise.all(MODELOS.map((Modelo) => Modelo.deleteMany({})));
  await Promise.all(MODELOS.map((Modelo) => Modelo.syncIndexes()));
  console.log('🧹 Colecciones vacías');

  // 2. Usuarios: 1 admin, 3 autores y 2 lectores (uno desactivado). Hash igual que el registro real.
  const [hashAdmin, hashUsuarios] = await Promise.all([
    bcrypt.hash(datos.CLAVE_ADMIN, 10),
    bcrypt.hash(datos.CLAVE_USUARIOS, 10),
  ]);
  const usuarios = {}; // username → documento
  const crearUsuario = async (u, rol, passwordHash) => {
    const { blog, publicaciones, ...campos } = u; // blog y publicaciones no son del usuario
    usuarios[u.username] = await User.create({ ...campos, rol, passwordHash });
  };
  await crearUsuario(datos.ADMIN, 'admin', hashAdmin);
  for (const autor of datos.AUTORES) await crearUsuario(autor, 'autor', hashUsuarios); // eslint-disable-line no-await-in-loop
  for (const lector of datos.LECTORES) await crearUsuario(lector, 'autor', hashUsuarios); // eslint-disable-line no-await-in-loop
  console.log(`👤 ${Object.keys(usuarios).length} usuarios`);

  // 3. Categorías (el modelo calcula el slug a partir del nombre)
  const categorias = {}; // nombre → documento
  for (const c of datos.CATEGORIAS) categorias[c.nombre] = await Category.create(c); // eslint-disable-line no-await-in-loop
  console.log(`🏷️  ${datos.CATEGORIAS.length} categorías`);

  // 4. Un blog por autor y sus artículos en los tres estados
  const publicaciones = {}; // título → documento
  let totalBlogs = 0;
  for (const autor of datos.AUTORES) {
    const dueno = usuarios[autor.username];
    // eslint-disable-next-line no-await-in-loop
    const blog = await Blog.create({ ...autor.blog, autor: dueno._id, slug: await crearSlugUnico(autor.blog.nombre, Blog) });
    totalBlogs += 1;

    for (const p of autor.publicaciones) {
      // RN-09: lo que está o estuvo publicado debe cumplir los mínimos
      const seVaAPublicar = p.estado !== 'borrador';
      if (seVaAPublicar && (p.titulo.trim().length < 5 || p.contenido.trim().length < 50)) {
        throw new Error(`El artículo "${p.titulo}" no cumple RN-09 (título ≥ 5, contenido ≥ 50)`);
      }

      // Fechas: publicados hace "diasAtras" días; los borradores nunca se publicaron (RN-10)
      const fechaPublicacion = seVaAPublicar ? new Date(ahora.getTime() - p.diasAtras * DIA) : null;
      const creadoEn = new Date((fechaPublicacion || ahora).getTime() - DIA);
      let actualizadoEn = fechaPublicacion || new Date(ahora.getTime() - 2 * HORA);
      if (p.estado === 'archivado') actualizadoEn = new Date(fechaPublicacion.getTime() + 5 * DIA);

      // eslint-disable-next-line no-await-in-loop
      const post = await Post.create({
        blog: blog._id,
        autor: dueno._id,
        titulo: p.titulo,
        slug: await crearSlugUnico(p.titulo, Post), // eslint-disable-line no-await-in-loop
        resumen: p.resumen,
        contenido: p.contenido,
        portada: p.portada,
        categoria: categorias[p.categoria] ? categorias[p.categoria]._id : null,
        etiquetas: p.etiquetas,
        estado: p.estado,
        fechaPublicacion,
      });
      await fijarFechas(Post, post._id, { creadoEn, actualizadoEn }); // eslint-disable-line no-await-in-loop
      publicaciones[p.titulo] = post;
    }
  }
  const porEstado = (e) => Object.values(publicaciones).filter((p) => p.estado === e).length;
  console.log(`📝 ${totalBlogs} blogs · ${Object.keys(publicaciones).length} artículos (${porEstado('publicado')} publicados, ${porEstado('borrador')} borradores, ${porEstado('archivado')} archivados)`);

  // 5. Comentarios (solo en artículos publicados, RN-14), unas horas después de publicarse
  let ocultos = 0;
  for (const [i, c] of datos.COMENTARIOS.entries()) {
    const post = publicaciones[c.articulo];
    if (!post || post.estado !== 'publicado') throw new Error(`Comentario en un artículo no publicado: "${c.articulo}"`);
    // eslint-disable-next-line no-await-in-loop
    const comentario = await Comment.create({
      publicacion: post._id,
      autor: usuarios[c.autor]._id,
      texto: c.texto,
      estado: c.oculto ? 'oculto' : 'visible',
    });
    const fecha = new Date(post.fechaPublicacion.getTime() + (i + 1) * HORA);
    await fijarFechas(Comment, comentario._id, { creadoEn: fecha, actualizadoEn: fecha }); // eslint-disable-line no-await-in-loop
    if (c.oculto) ocultos += 1;
  }
  console.log(`💬 ${datos.COMENTARIOS.length} comentarios (${ocultos} oculto por moderación)`);

  // 6. Reacciones «me gusta» (una por usuario y artículo, RN-13)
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

  // 7. Cuentas de prueba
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
