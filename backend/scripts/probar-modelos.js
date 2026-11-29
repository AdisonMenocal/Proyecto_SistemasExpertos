// Prueba rápida de los modelos (tarjeta «I4 · Crear los modelos», paso 7).
// Uso (dentro de backend):  npm run probar:modelos
//
// Trabaja en una base APARTE llamada "blogsexpertos_pruebas" (no toca los datos del equipo)
// y la deja vacía al terminar.

require('dotenv').config();
const mongoose = require('mongoose');
const { User, Blog, Category, Post, Comment, Reaction } = require('../models');

const MODELOS = [User, Blog, Category, Post, Comment, Reaction];
let fallas = 0;

function resultado(ok, texto) {
  console.log(`${ok ? '✅' : '❌'} ${texto}`);
  if (!ok) fallas += 1;
}

// La operación DEBE fallar con el tipo de error indicado
async function debeFallar(texto, operacion, tipo) {
  try {
    await operacion();
    resultado(false, `${texto} (se guardó y no debía)`);
  } catch (error) {
    const esperado = tipo === 'duplicado' ? error.code === 11000 : error.name === 'ValidationError';
    resultado(esperado, `${texto}${esperado ? '' : ` (falló, pero por otra razón: ${error.message})`}`);
  }
}

async function vaciar() {
  await Promise.all(MODELOS.map((Modelo) => Modelo.deleteMany({})));
}

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('❌ Falta MONGODB_URI en backend/.env');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'blogsexpertos_pruebas', serverSelectionTimeoutMS: 10000 });
  console.log('Conectado a la base de pruebas "blogsexpertos_pruebas"\n');

  // Los índices únicos tienen que existir ANTES de probar duplicados
  await vaciar();
  await Promise.all(MODELOS.map((Modelo) => Modelo.syncIndexes()));

  // ---------- Usuarios
  const ana = await User.create({ nombre: 'Ana López', username: 'Ana_Lopez', correo: 'Ana@UNAH.hn', passwordHash: 'hash-falso' });
  resultado(ana.rol === 'autor' && ana.activo === true, 'Usuario nuevo: rol "autor" y activo true por defecto');
  resultado(ana.correo === 'ana@unah.hn' && ana.username === 'ana_lopez', 'Correo y username se guardan en minúsculas');

  await debeFallar('Correo repetido (aunque cambien mayúsculas) es rechazado', () =>
    User.create({ nombre: 'Otra Ana', username: 'otra_ana', correo: 'ANA@unah.hn', passwordHash: 'x' }), 'duplicado');
  await debeFallar('Username repetido es rechazado', () =>
    User.create({ nombre: 'Ana Dos', username: 'ana_lopez', correo: 'ana2@unah.hn', passwordHash: 'x' }), 'duplicado');
  await debeFallar('Username con espacios o símbolos es rechazado', () =>
    User.create({ nombre: 'Luis', username: 'luis mejía!', correo: 'luis@unah.hn', passwordHash: 'x' }), 'validacion');
  await debeFallar('Rol que no existe es rechazado', () =>
    User.create({ nombre: 'Luis', username: 'luis', correo: 'luis@unah.hn', passwordHash: 'x', rol: 'superusuario' }), 'validacion');

  const consultado = await User.findById(ana._id);
  resultado(consultado.passwordHash === undefined, 'passwordHash NO aparece en una consulta normal');
  const conHash = await User.findById(ana._id).select('+passwordHash');
  resultado(conHash.passwordHash === 'hash-falso', 'passwordHash sí aparece al pedirlo con .select("+passwordHash") (login)');
  const json = JSON.parse(JSON.stringify(conHash));
  resultado(json.id && !('_id' in json) && !('__v' in json) && !('passwordHash' in json),
    'JSON de respuesta: trae "id" y NO trae _id, __v ni passwordHash');

  // ---------- Blogs
  const blog = await Blog.create({ autor: ana._id, nombre: 'Código con Ana', slug: 'codigo-con-ana' });
  await debeFallar('Segundo blog del mismo usuario es rechazado (RN-02)', () =>
    Blog.create({ autor: ana._id, nombre: 'Otro blog', slug: 'otro-blog' }), 'duplicado');
  const luis = await User.create({ nombre: 'Luis Mejía', username: 'luis_mejia', correo: 'luis@unah.hn', passwordHash: 'x' });
  await debeFallar('Slug de blog repetido es rechazado (RN-03)', () =>
    Blog.create({ autor: luis._id, nombre: 'Copia', slug: 'codigo-con-ana' }), 'duplicado');
  await debeFallar('Imagen que no es URL es rechazada', () =>
    Blog.create({ autor: luis._id, nombre: 'Datos sin miedo', slug: 'datos-sin-miedo', imagen: 'foto.jpg' }), 'validacion');

  // ---------- Categorías
  const cat = await Category.create({ nombre: 'Tecnología' });
  resultado(cat.slug === 'tecnologia', 'Slug de categoría se genera solo: «Tecnología» → "tecnologia"');
  await debeFallar('Categoría «tecnologia» (sin tilde) choca con «Tecnología» (RN-12)', () =>
    Category.create({ nombre: 'tecnologia' }), 'duplicado');

  // ---------- Publicaciones
  const post = await Post.create({
    blog: blog._id, autor: ana._id, titulo: 'Mi primer artículo', slug: 'mi-primer-articulo',
    categoria: cat._id, etiquetas: ['Express', 'Node JS', 'express', '  '],
  });
  resultado(post.estado === 'borrador' && post.ocultoPorAdmin === false && post.fechaPublicacion === null,
    'Publicación nueva: estado "borrador", ocultoPorAdmin false, fechaPublicacion null');
  resultado(JSON.stringify(post.etiquetas) === '["express","node-js"]',
    `Etiquetas normalizadas y sin repetir (RN-12): ${JSON.stringify(post.etiquetas)}`);
  await debeFallar('Slug de publicación repetido es rechazado (RN-04)', () =>
    Post.create({ blog: blog._id, autor: ana._id, titulo: 'Otro', slug: 'mi-primer-articulo' }), 'duplicado');
  await debeFallar('Estado que no existe es rechazado', () =>
    Post.create({ blog: blog._id, autor: ana._id, titulo: 'Prueba', slug: 'prueba', estado: 'eliminado' }), 'validacion');
  await debeFallar('Título de menos de 3 caracteres es rechazado', () =>
    Post.create({ blog: blog._id, autor: ana._id, titulo: 'Ho', slug: 'ho' }), 'validacion');
  await debeFallar('Más de 8 etiquetas es rechazado', () =>
    Post.create({ blog: blog._id, autor: ana._id, titulo: 'Muchas etiquetas', slug: 'muchas', etiquetas: 'a b c d e f g h i'.split(' ') }), 'validacion');

  // ---------- Comentarios
  const comentario = await Comment.create({ publicacion: post._id, autor: luis._id, texto: '  ¡Muy bueno!  ' });
  resultado(comentario.estado === 'visible' && comentario.texto === '¡Muy bueno!', 'Comentario: estado "visible" por defecto y espacios recortados');
  await debeFallar('Comentario de más de 1000 caracteres es rechazado', () =>
    Comment.create({ publicacion: post._id, autor: luis._id, texto: 'x'.repeat(1001) }), 'validacion');

  // ---------- Reacciones
  await Reaction.create({ publicacion: post._id, usuario: luis._id });
  await debeFallar('«Me gusta» repetido del mismo usuario es rechazado (RN-13)', () =>
    Reaction.create({ publicacion: post._id, usuario: luis._id }), 'duplicado');
  await Reaction.create({ publicacion: post._id, usuario: ana._id });
  resultado(await Reaction.countDocuments({ publicacion: post._id }) === 2, 'Otro usuario sí puede dar «me gusta» al mismo artículo');

  await vaciar();
  console.log(fallas === 0 ? '\n🎉 Todas las pruebas pasaron' : `\n⚠️  ${fallas} prueba(s) fallaron`);
}

main()
  .catch((error) => {
    console.error('❌ Error inesperado:', error.message);
    fallas += 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
    process.exit(fallas === 0 ? 0 : 1);
  });
