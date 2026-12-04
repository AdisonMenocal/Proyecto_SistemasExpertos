// Datos de demostración para el seed (npm run seed).
// Solo datos: la lógica está en seed.js. Las imágenes son URL (picsum y pravatar), como pide el alcance.
// Los usernames coinciden con los de frontend/mocks para que las pantallas se vean igual al integrar.

// Contraseñas conocidas para la demo (se guardan con hash bcrypt, igual que el registro real)
const CLAVE_ADMIN = 'Admin12345';
const CLAVE_USUARIOS = 'Clave12345';

const ADMIN = {
  nombre: 'Administración BlogsExpertos',
  username: 'admin',
  correo: 'admin@blogsexpertos.hn',
  biografia: 'Cuenta de administración de la plataforma.',
  avatar: 'https://i.pravatar.cc/150?img=68',
};

// 3 autores, cada uno con su blog y 5 artículos (3 publicados, 1 borrador, 1 archivado)
const AUTORES = [
  {
    nombre: 'Ana López',
    username: 'ana_lopez',
    correo: 'ana@blogsexpertos.hn',
    biografia: 'Apuntes de programación para quienes empiezan.',
    avatar: 'https://i.pravatar.cc/150?img=5',
    blog: {
      nombre: 'Código con Ana',
      descripcion: 'Node.js, Express y JavaScript explicados paso a paso, sin rodeos.',
      imagen: 'https://picsum.photos/seed/codigo-ana/1200/400',
    },
    publicaciones: [
      {
        estado: 'publicado',
        diasAtras: 1,
        titulo: 'Cómo empezar con Node.js sin perderte en el intento',
        resumen: 'Una guía corta para dar tus primeros pasos con Node.',
        categoria: 'Programación',
        etiquetas: ['nodejs', 'javascript', 'principiantes'],
        portada: 'https://picsum.photos/seed/node/1200/630',
        contenido: `Node.js te permite usar JavaScript fuera del navegador. Eso significa que con el mismo lenguaje que ya conoces puedes escribir el servidor de tu aplicación.

Para empezar, descarga la versión LTS desde la página oficial e instálala. Luego abre una terminal y escribe node -v para comprobar que todo salió bien.

Crea una carpeta, ejecuta npm init -y y escribe tu primer archivo index.js con un console.log. Cuando lo ejecutes con node index.js habrás corrido tu primer programa fuera del navegador. El siguiente paso es levantar un servidor con el módulo http o con Express.`,
      },
      {
        estado: 'publicado',
        diasAtras: 4,
        titulo: 'Middleware en Express: guía práctica',
        resumen: 'Qué es un middleware y cuándo usarlo.',
        categoria: 'Programación',
        etiquetas: ['express', 'nodejs', 'backend'],
        portada: 'https://picsum.photos/seed/express/1200/630',
        contenido: `Un middleware es una función que se ejecuta entre la petición y la respuesta. Recibe req, res y next, y decide si responde o deja pasar la petición al siguiente paso.

Los usamos para leer el cuerpo JSON, revisar el token de sesión, registrar cada petición o manejar los errores en un solo lugar.

El orden importa: Express los ejecuta en el mismo orden en que los registras. Por eso el manejador de errores siempre va al final, después de todas las rutas.`,
      },
      {
        estado: 'publicado',
        diasAtras: 9,
        titulo: 'Async y await sin miedo',
        resumen: 'Promesas explicadas con ejemplos de la vida real.',
        categoria: 'Programación',
        etiquetas: ['javascript', 'async'],
        portada: 'https://picsum.photos/seed/async/1200/630',
        contenido: `Una promesa es un valor que todavía no tienes, pero que llegará. async y await son una forma más cómoda de esperar ese valor sin llenar el código de then.

Marca la función con async y escribe await delante de la operación lenta, por ejemplo una consulta a la base de datos. El código se lee de arriba abajo, como si fuera síncrono.

No olvides manejar los errores con try y catch, o con un envoltorio que los pase al manejador central, como hacemos en este proyecto con asyncHandler.`,
      },
      {
        estado: 'borrador',
        titulo: 'Validar formularios con JavaScript puro',
        resumen: 'Revisar los datos antes de enviarlos, sin librerías.',
        categoria: 'Programación',
        etiquetas: ['javascript', 'formularios'],
        portada: 'https://picsum.photos/seed/formularios/1200/630',
        contenido: `Antes de enviar un formulario al servidor conviene revisar los datos en el navegador. No reemplaza la validación del backend, pero avisa al usuario más rápido.

En este borrador voy a explicar cómo usar el evento submit, cómo mostrar el error debajo de cada campo y cómo bloquear el botón mientras se envía.`,
      },
      {
        estado: 'archivado',
        diasAtras: 30,
        titulo: 'Mi configuración de VS Code en 2025',
        resumen: 'Extensiones y atajos que usaba el año pasado.',
        categoria: 'Productividad',
        etiquetas: ['vscode', 'herramientas'],
        portada: 'https://picsum.photos/seed/vscode/1200/630',
        contenido: `Este artículo quedó viejo: muchas de estas extensiones ya no las uso. Lo dejo archivado por si a alguien le sirve como referencia.

Usaba Prettier para formatear al guardar, ESLint para detectar errores, GitLens para ver quién cambió cada línea y un tema oscuro con buen contraste.`,
      },
    ],
  },
  {
    nombre: 'Luis Mejía',
    username: 'luis_mejia',
    correo: 'luis@blogsexpertos.hn',
    biografia: 'Diseñador de interfaces. Escribo sobre CSS, accesibilidad y diseño web.',
    avatar: 'https://i.pravatar.cc/150?img=12',
    blog: {
      nombre: 'Píxeles con Sentido',
      descripcion: 'Diseño web que se ve bien y que todos pueden usar.',
      imagen: 'https://picsum.photos/seed/pixeles/1200/400',
    },
    publicaciones: [
      {
        estado: 'publicado',
        diasAtras: 2,
        titulo: 'Flexbox en 10 minutos',
        resumen: 'Las cinco propiedades que resuelven el 90 % de los diseños.',
        categoria: 'Diseño',
        etiquetas: ['css', 'flexbox', 'diseño-web'],
        portada: 'https://picsum.photos/seed/flexbox/1200/630',
        contenido: `Flexbox sirve para acomodar elementos en una fila o en una columna. Empieza con display: flex en el contenedor y ya tienes la mitad del trabajo hecho.

justify-content reparte el espacio en el eje principal, align-items alinea en el eje cruzado y gap separa los elementos sin márgenes raros.

Con flex-wrap permites que los elementos bajen a otra línea cuando no caben, y con flex: 1 haces que un elemento ocupe todo el espacio que sobra.`,
      },
      {
        estado: 'publicado',
        diasAtras: 6,
        titulo: 'Accesibilidad básica que todo sitio debería tener',
        resumen: 'Pequeños cambios que ayudan a muchas personas.',
        categoria: 'Diseño',
        etiquetas: ['accesibilidad', 'html'],
        portada: 'https://picsum.photos/seed/accesibilidad/1200/630',
        contenido: `La accesibilidad no es un extra: es lo que permite que más personas usen tu sitio. Muchas mejoras cuestan muy poco.

Escribe un texto alternativo en cada imagen, usa etiquetas label en los formularios, cuida el contraste entre el texto y el fondo, y asegúrate de que todo se pueda usar con el teclado.

Prueba tu sitio navegando solo con la tecla Tab. Si te pierdes, tus usuarios también se van a perder.`,
      },
      {
        estado: 'publicado',
        diasAtras: 12,
        titulo: 'Paletas de color con buen contraste',
        resumen: 'Cómo elegir colores que se lean bien.',
        categoria: 'Diseño',
        etiquetas: ['color', 'accesibilidad', 'diseño-web'],
        portada: 'https://picsum.photos/seed/color/1200/630',
        contenido: `Un color bonito que no se lee no sirve. La relación de contraste mínima recomendada para texto normal es 4.5 a 1.

Elige primero el color principal de tu marca, luego un tono muy claro y uno muy oscuro para fondos y textos. Revisa cada combinación con un verificador de contraste antes de usarla.

Guarda tus colores como variables de CSS para cambiarlos en un solo lugar.`,
      },
      {
        estado: 'borrador',
        titulo: 'Grid vs. Flexbox: cuándo usar cada uno',
        resumen: 'Ideas para un próximo artículo.',
        categoria: 'Diseño',
        etiquetas: ['css', 'grid'],
        portada: '',
        contenido: 'Notas: Grid para el diseño de la página completa, Flexbox para los componentes. Falta agregar ejemplos.',
      },
      {
        estado: 'archivado',
        diasAtras: 40,
        titulo: 'Tendencias de diseño que ya pasaron de moda',
        resumen: 'Un repaso con humor.',
        categoria: 'Diseño',
        etiquetas: ['tendencias'],
        portada: 'https://picsum.photos/seed/tendencias/1200/630',
        contenido: `Sombras exageradas, botones con degradados de tres colores y fuentes imposibles de leer. Un repaso de lo que ya no hacemos.

Lo archivo porque ya no representa cómo trabajo, pero me sigue dando risa.`,
      },
    ],
  },
  {
    nombre: 'Sofía Reyes',
    username: 'sofia_reyes',
    correo: 'sofia@blogsexpertos.hn',
    biografia: 'Ingeniera de datos. Me gusta explicar bases de datos con ejemplos sencillos.',
    avatar: 'https://i.pravatar.cc/150?img=47',
    blog: {
      nombre: 'Datos al Grano',
      descripcion: 'Bases de datos, MongoDB y consejos para tu carrera en tecnología.',
      imagen: 'https://picsum.photos/seed/datos/1200/400',
    },
    publicaciones: [
      {
        estado: 'publicado',
        diasAtras: 3,
        titulo: 'MongoDB para quienes vienen de SQL',
        resumen: 'Colecciones, documentos y por qué no hay JOIN.',
        categoria: 'Bases de datos',
        etiquetas: ['mongodb', 'nosql', 'bases-de-datos'],
        portada: 'https://picsum.photos/seed/mongodb/1200/630',
        contenido: `En MongoDB una tabla se llama colección y una fila se llama documento. Cada documento es parecido a un objeto de JavaScript.

No hay un esquema obligatorio en la base, pero en una aplicación real sí conviene tener uno: por eso usamos Mongoose, que valida los datos antes de guardarlos.

En lugar de JOIN, puedes guardar el id de otro documento y pedir sus datos con populate, o guardar una copia pequeña dentro del documento cuando casi nunca cambia.`,
      },
      {
        estado: 'publicado',
        diasAtras: 7,
        titulo: 'Índices: por qué tu consulta tarda tanto',
        resumen: 'Cómo un índice convierte una búsqueda lenta en una rápida.',
        categoria: 'Bases de datos',
        etiquetas: ['mongodb', 'rendimiento', 'indices'],
        portada: 'https://picsum.photos/seed/indices/1200/630',
        contenido: `Sin índice, la base revisa documento por documento hasta encontrar lo que buscas. Con pocos datos no se nota, pero con miles sí.

Un índice es como el índice de un libro: te dice en qué página está cada tema. Crea índices sobre los campos por los que filtras y ordenas seguido, por ejemplo el estado y la fecha de publicación.

Un índice único, además, evita duplicados: así garantizamos que un usuario no dé dos veces me gusta al mismo artículo.`,
      },
      {
        estado: 'publicado',
        diasAtras: 14,
        titulo: 'Cómo preparar tu primera entrevista técnica',
        resumen: 'Lo que me hubiera gustado saber antes.',
        categoria: 'Carrera profesional',
        etiquetas: ['carrera', 'entrevistas'],
        portada: 'https://picsum.photos/seed/entrevista/1200/630',
        contenido: `La primera entrevista técnica da nervios. Lo más importante es pensar en voz alta: a quien te entrevista le interesa cómo razonas, no solo la respuesta final.

Practica problemas sencillos, repasa los proyectos de tu portafolio y prepárate para explicar una decisión que tomaste y por qué.

Al final, haz preguntas sobre el equipo. Una entrevista también es tu oportunidad de conocer la empresa.`,
      },
      {
        estado: 'borrador',
        titulo: 'Copias de seguridad en MongoDB Atlas',
        resumen: 'Borrador: snapshots y restauración.',
        categoria: 'Bases de datos',
        etiquetas: ['mongodb', 'atlas', 'backups'],
        portada: 'https://picsum.photos/seed/backups/1200/630',
        contenido: `Atlas puede guardar copias automáticas de tu clúster. En este borrador quiero explicar la diferencia entre el plan gratuito y los de pago, y cómo restaurar una copia.`,
      },
      {
        estado: 'archivado',
        diasAtras: 25,
        titulo: 'Mis metas de aprendizaje para el semestre',
        resumen: 'Una lista personal que ya cumplí.',
        categoria: 'Productividad',
        etiquetas: ['metas', 'aprendizaje'],
        portada: '',
        contenido: `Aprender Mongoose, terminar un curso de Express y publicar un artículo por semana. Lo archivo porque ya cumplí la lista.`,
      },
    ],
  },
];

// Lectores: comentan y reaccionan, pero no tienen blog.
// Marco está DESACTIVADO para poder demostrar RN-16 y RN-17 (no inicia sesión y su comentario no se ve).
const LECTORES = [
  { nombre: 'Diego Andino', username: 'diego_andino', correo: 'diego@blogsexpertos.hn', avatar: 'https://i.pravatar.cc/150?img=33', activo: true },
  { nombre: 'Marco Pineda', username: 'marco_pineda', correo: 'marco@blogsexpertos.hn', avatar: 'https://i.pravatar.cc/150?img=60', activo: false },
];

const CATEGORIAS = [
  { nombre: 'Programación', descripcion: 'Lenguajes, frameworks y buenas prácticas.' },
  { nombre: 'Diseño', descripcion: 'Diseño web, CSS y accesibilidad.' },
  { nombre: 'Bases de datos', descripcion: 'SQL, NoSQL, modelado y rendimiento.' },
  { nombre: 'Productividad', descripcion: 'Herramientas y hábitos para trabajar mejor.' },
  { nombre: 'Carrera profesional', descripcion: 'Entrevistas, portafolio y crecimiento.' },
];

// Comentarios en artículos publicados. "articulo" es el título; "oculto" = moderado por el autor del artículo.
const COMENTARIOS = [
  { articulo: 'Cómo empezar con Node.js sin perderte en el intento', autor: 'luis_mejia', texto: '¡Muy claro! Me sirvió para mi primera API.' },
  { articulo: 'Cómo empezar con Node.js sin perderte en el intento', autor: 'sofia_reyes', texto: '¿Recomiendas instalar Node con nvm o con el instalador normal?' },
  { articulo: 'Cómo empezar con Node.js sin perderte en el intento', autor: 'diego_andino', texto: 'Buen artículo. Agregaría nodemon para no reiniciar a mano.' },
  { articulo: 'Middleware en Express: guía práctica', autor: 'diego_andino', texto: 'El ejemplo del orden de los middleware me aclaró todo.' },
  { articulo: 'Middleware en Express: guía práctica', autor: 'diego_andino', texto: 'Visita mi canal para ganar dinero rápido!!!', oculto: true },
  { articulo: 'Async y await sin miedo', autor: 'sofia_reyes', texto: 'La comparación con el valor que todavía no tienes es muy buena.' },
  { articulo: 'Flexbox en 10 minutos', autor: 'ana_lopez', texto: 'Por fin entendí la diferencia entre justify-content y align-items.' },
  { articulo: 'Flexbox en 10 minutos', autor: 'diego_andino', texto: '¿Harás uno igual de Grid?' },
  { articulo: 'Accesibilidad básica que todo sitio debería tener', autor: 'sofia_reyes', texto: 'Lo de navegar solo con Tab lo voy a aplicar hoy mismo.' },
  { articulo: 'Paletas de color con buen contraste', autor: 'ana_lopez', texto: 'Guardado en favoritos.' },
  { articulo: 'MongoDB para quienes vienen de SQL', autor: 'ana_lopez', texto: 'Me ayudó a entender populate. ¡Gracias!' },
  { articulo: 'MongoDB para quienes vienen de SQL', autor: 'luis_mejia', texto: 'Muy buena explicación para el proyecto de la clase.' },
  { articulo: 'Índices: por qué tu consulta tarda tanto', autor: 'diego_andino', texto: 'Lo del índice único para los me gusta es genial.' },
  { articulo: 'Cómo preparar tu primera entrevista técnica', autor: 'luis_mejia', texto: 'Pensar en voz alta: el mejor consejo.' },
  // RN-16: comentario de un usuario desactivado → no aparece en el listado público
  { articulo: 'Índices: por qué tu consulta tarda tanto', autor: 'marco_pineda', texto: 'Comentario de una cuenta que luego fue desactivada.' },
];

// «Me gusta»: quién reacciona a qué artículo (nunca repetido: índice único)
const REACCIONES = {
  'Cómo empezar con Node.js sin perderte en el intento': ['luis_mejia', 'sofia_reyes', 'diego_andino', 'admin'],
  'Middleware en Express: guía práctica': ['sofia_reyes', 'diego_andino'],
  'Async y await sin miedo': ['luis_mejia'],
  'Flexbox en 10 minutos': ['ana_lopez', 'sofia_reyes', 'diego_andino'],
  'Accesibilidad básica que todo sitio debería tener': ['ana_lopez', 'diego_andino'],
  'Paletas de color con buen contraste': ['sofia_reyes'],
  'MongoDB para quienes vienen de SQL': ['ana_lopez', 'luis_mejia', 'diego_andino'],
  'Índices: por qué tu consulta tarda tanto': ['ana_lopez', 'luis_mejia'],
  'Cómo preparar tu primera entrevista técnica': ['luis_mejia', 'diego_andino'],
};

module.exports = { CLAVE_ADMIN, CLAVE_USUARIOS, ADMIN, AUTORES, LECTORES, CATEGORIAS, COMENTARIOS, REACCIONES };
