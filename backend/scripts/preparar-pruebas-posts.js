// TEMPORAL: prepara datos para probar POST /api/posts en Postman mientras no existan
// las rutas de blogs y categorías (I3). El seed definitivo lo reemplaza.
//
// Uso (dentro de backend):
//   node scripts/preparar-pruebas-posts.js ana@unah.hn
//
// - Al usuario con ese correo le crea un blog (si no tiene).
// - Crea (o reutiliza) una categoría ACTIVA y otra DESACTIVADA.
// - Imprime los ids de las categorías para pegarlos en las variables de Postman.

require('dotenv').config();
const mongoose = require('mongoose');
const { User, Blog, Category } = require('../models');
const { crearSlugUnico } = require('../utils/slug');

async function main() {
  const correo = String(process.argv[2] || '').trim().toLowerCase();
  if (!correo) {
    console.error('Uso: node scripts/preparar-pruebas-posts.js <correo-del-usuario>');
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  const usuario = await User.findOne({ correo });
  if (!usuario) {
    console.error(`❌ No existe un usuario con el correo ${correo}. Regístralo primero (POST /api/auth/register).`);
    process.exitCode = 1;
    return;
  }

  let blog = await Blog.findOne({ autor: usuario._id });
  if (!blog) {
    const nombre = `Blog de ${usuario.nombre}`;
    blog = await Blog.create({ autor: usuario._id, nombre, slug: await crearSlugUnico(nombre, Blog) });
    console.log(`✅ Blog creado: "${blog.nombre}" (${blog.slug})`);
  } else {
    console.log(`ℹ️  ${usuario.username} ya tenía blog: "${blog.nombre}" (${blog.slug})`);
  }

  const activa = await Category.findOneAndUpdate(
    { slug: 'programacion' },
    { $setOnInsert: { nombre: 'Programación', descripcion: 'Lenguajes y buenas prácticas' }, $set: { activo: true } },
    { upsert: true, returnDocument: 'after' }
  );
  const inactiva = await Category.findOneAndUpdate(
    { slug: 'categoria-desactivada' },
    { $setOnInsert: { nombre: 'Categoría desactivada' }, $set: { activo: false } },
    { upsert: true, returnDocument: 'after' }
  );

  console.log('\nPega estos valores en las variables de la colección de Postman:');
  console.log(`  categoriaActiva   = ${activa._id}`);
  console.log(`  categoriaInactiva = ${inactiva._id}`);
}

main()
  .catch((error) => {
    console.error('❌', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
