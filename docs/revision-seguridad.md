# Revisión de seguridad del backend · BlogsExpertos

**Ficha:** I3 · Revisión de seguridad del backend (hash, datos expuestos, errores, permisos, `.env`)
**Cubre:** sección 11 de los lineamientos · RNF-01 a RNF-06
**Responsable:** I3 · **Fecha:** 6 dic 2026 · **Rama:** `fix/i3-revision-seguridad`

## Cómo se revisó

1. **Lectura del código** de todo `backend/` (rutas, controladores, servicios, middlewares, modelos, `app.js`, `server.js`, `config/`, `seed/`), de todos los integrantes.
2. **Barrido automático** contra el backend real, en una base de datos **aparte** (`blogsexpertos_pruebas_i3`, se vacía al terminar; no se tocó la base del equipo ni se ejecutó el seed). Se crean usuarios (autor, otro autor y admin), un blog, un artículo publicado, un comentario y una categoría, y se llama a **todas** las rutas del contrato.
3. **Colección de Postman de I3** (120 casos con pruebas automáticas): 120/120 correctos antes y después de las correcciones.
4. **Git** para el historial del `.env`.

## Resumen

| # | Punto | Resultado |
|---|---|---|
| 1 | Ninguna contraseña en texto plano | ✅ |
| 2 | Rutas públicas sin hash, correos ajenos ni datos internos | ✅ |
| 3 | Rutas privadas: 401 sin token y 403 sin permiso | ✅ |
| 4 | Errores internos con mensaje genérico | ✅ (con 1 recomendación: `X-Powered-By`) |
| 5 | Límites de longitud y de tamaño del JSON | ✅ (con 2 recomendaciones: correo y contraseña sin máximo) |
| 6 | `.env` fuera de Git y `.env.example` sin secretos | ✅ |
| 7 | Hallazgos anotados y corregidos o con tarjeta | ✅ 1 corregido · 6 pendientes de decisión o tarjeta |

---

## 1. Contraseñas (RNF-01)

| Qué se revisó | Resultado | Evidencia |
|---|---|---|
| El registro guarda solo el hash | ✅ | `auth.service.js`: `bcrypt.hash(password, 10)` antes de `User.create`; nunca se guarda `password` |
| El seed usa el mismo hash | ✅ | `seed/seed.js`: `bcrypt.hash(datos.CLAVE_ADMIN, 10)` |
| El hash no sale en las consultas normales | ✅ | `models/User.js`: `passwordHash` con `select: false`; solo el login lo pide con `.select('+passwordHash')` |
| El hash nunca se envía al cliente | ✅ | `usuarioPublico()` arma la respuesta campo por campo (lista blanca) y `toJSON` del modelo borra `passwordHash` |
| En la base de datos | ✅ | Barrido: los usuarios creados tienen `passwordHash` que empieza con `$2b$10$` y ningún campo `password` |

**Cómo comprobarlo en Compass:** colección `users` → cada documento tiene `passwordHash` que empieza con `$2b$10$` (60 caracteres) y **no** existe el campo `password`. Filtro para buscar alguno mal guardado (debe dar 0 resultados):
`{ $or: [ { password: { $exists: true } }, { passwordHash: { $not: /^\$2[aby]\$/ } } ] }`

## 2. Datos expuestos en rutas públicas (RNF-03)

| Ruta pública | Resultado | Evidencia (barrido) |
|---|---|---|
| `GET /api/health` | ✅ | 200, sin datos de usuarios |
| `GET /api/posts` · `GET /api/posts/:slug` | ✅ | 200, el autor solo trae `nombre, username, avatar` (+ `biografia` en el detalle) |
| `GET /api/posts/:id/comments` · `GET /api/posts/:id/reactions` | ✅ | 200, autor del comentario solo `nombre, username, avatar` |
| `GET /api/blogs/:slug` | ✅ | 200, autor `nombre, username, avatar, biografia` (no `activo`, ni correo) |
| `GET /api/users/:username` | ✅ | 200, solo `nombre, username, biografia, avatar, blog` |
| `GET /api/categories` | ✅ | 200, solo datos de la categoría |
| `POST /api/auth/login` · `GET /api/auth/me` | ✅ | Solo los datos **propios** (con su correo), nunca el hash |
| `GET /api/admin/users` (solo admin) | ✅ | Incluye correos (el admin los necesita), nunca el hash |

En todas las respuestas públicas se buscó: `passwordHash`, hashes `$2b$`, `"correo"`, `"rol"`, `"_id"`, `"__v"` y correos de otros usuarios → **ninguno aparece**. Las imágenes (`avatar`, `imagen`, `portada`) solo aceptan `http://` o `https://`, así que no se puede guardar un enlace `javascript:`.

## 3. Permisos: 401 sin token y 403 sin permiso (RNF-02, RN-06)

| Qué se revisó | Resultado | Evidencia (barrido) |
|---|---|---|
| 29 rutas privadas del contrato **sin token** | ✅ | Todas → 401 `NO_AUTENTICADO` |
| Las mismas 29 con un **token falsificado** (`alg: none`) | ✅ | Todas → 401 |
| 12 rutas de admin con **token de autor** | ✅ | Todas → 403 `SIN_PERMISO` |
| 7 acciones sobre **recursos de otro** (editar blog, editar/publicar/archivar/ver artículo, ocultar comentario ajeno, borrar comentario ajeno) | ✅ | Todas → 403 y el recurso no cambia |
| Escalada de privilegios: `PUT /api/users/me` con `rol: "admin"`, `activo`, `correo` | ✅ | Se ignoran; el usuario sigue `autor` |
| El rol se lee de la base, no del token | ✅ | `auth.middleware.js`: `User.findById` en cada petición; desactivar una cuenta corta su sesión al instante (RN-17) |
| El autor, el blog y el rol salen del token, nunca del body | ✅ | Servicios de blog, publicaciones, comentarios y reacciones usan `req.usuario` |

## 4. Errores sin detalles técnicos (RNF-04)

| Error forzado | Resultado | Respuesta |
|---|---|---|
| Id con formato inválido (`/api/me/posts/abc`, `/api/blogs/abc`) | ✅ | 404 `NO_ENCONTRADO` «Publicación/Blog no encontrado» |
| JSON mal escrito | ✅ | 400 «El cuerpo de la petición no es un JSON válido» |
| Cuerpo de más de 100 kb | ✅ | 400 «Los datos enviados son demasiado grandes» |
| Ruta que no existe | ✅ | 404 «Ruta no encontrada» |
| Error inesperado (500) con datos internos en el mensaje | ✅ | 500 «Ocurrió un error en el servidor. Intenta de nuevo.»; el detalle solo se imprime en la consola del servidor (`errorHandler.js`) |
| Encabezado `X-Powered-By: Express` | ⚠️ | Revela la tecnología del servidor. Ver hallazgo H2 |

## 5. Límites de longitud y tamaño (RNF-05)

| Dato | Límite | Dónde | Resultado |
|---|---|---|---|
| Cuerpo JSON | 100 kb | `app.js`: `express.json({ limit: '100kb' })` | ✅ |
| Título | 3–150 (5 para publicar) | `Post.js` + `post.service.js` | ✅ |
| Contenido | máx. 20 000 (50 para publicar) | `Post.js` + `post.service.js` | ✅ |
| Resumen | máx. 300 | `Post.js` | ✅ |
| Etiquetas | máx. 8, de 30 caracteres | `Post.js` + `post.service.js` | ✅ |
| Comentario | 1–1000 | `Comment.js` + `comment.service.js` | ✅ |
| Biografía | máx. 300 | `User.js` + `user.service.js` | ✅ |
| URL de imágenes | máx. 500, `http(s)://` | `comun.js` (`campoUrl`) + servicios de I3 | ✅ |
| Nombre de usuario / username | 2–60 / 3–20 | `User.js` | ✅ |
| Blog: nombre / descripción / slug | 3–60 / 300 / 3–60 | `Blog.js` + `blog.service.js` | ✅ |
| Categoría: nombre / descripción | 2–40 / 300 | `Category.js` + `category.service.js` | ✅ |
| Búsquedas (`?buscar=`) | texto escapado (sin comodines); máx. 100 en el listado público | `post.service.js`, `admin.service.js` | ✅ |
| **Correo** | **sin máximo** | `User.js` | ⚠️ Hallazgo H3 |
| **Contraseña** | mínimo 8, **sin máximo** (bcrypt solo usa los primeros 72 bytes) | `auth.service.js` | ⚠️ Hallazgo H4 |

## 6. Archivo `.env` (RNF-06)

| Qué se revisó | Resultado | Evidencia |
|---|---|---|
| `.env` nunca estuvo en Git (ninguna rama) | ✅ | `git log --all --full-history -- "**/.env" ".env" "backend/.env"` → sin resultados |
| Único archivo `.env*` en el historial | ✅ | `backend/.env.example` |
| `.env` está ignorado | ✅ | `git check-ignore -v backend/.env` → `.gitignore:5:.env` |
| `.env.example` sin secretos reales | ✅ | Solo `mongodb://127.0.0.1:27017/blogsexpertos` y `JWT_SECRET=cambia_este_secreto_por_uno_largo` |
| Ninguna cadena de conexión con usuario y clave, ni `JWT_SECRET` real, en ningún commit | ✅ | Búsqueda con `git grep` en todo el historial → sin resultados |

## 7. Hallazgos

| # | Hallazgo | Riesgo | De quién | Estado |
|---|---|---|---|---|
| H1 | El login respondía más rápido si el correo no existía (≈88 ms) que con contraseña incorrecta (≈194 ms): por el tiempo se podía adivinar qué correos están registrados | Medio | I3 (`auth.service.js`) | ✅ **Corregido**: si el correo no existe se compara contra un hash de relleno → ≈183 ms vs ≈193 ms. Mismas respuestas; 120/120 pruebas |
| H2 | El servidor envía `X-Powered-By: Express` | Bajo | `app.js` (compartido) | Pendiente: agregar `app.disable('x-powered-by');` |
| H3 | El correo no tiene largo máximo (se pueden guardar correos de hasta ~100 kb) | Bajo | I4 (`models/User.js`) + CONTRATO §5 | Pendiente: propuesta `maxlength: 100` |
| H4 | La contraseña no tiene máximo y bcrypt solo usa los primeros 72 bytes (dos claves con los mismos 72 primeros caracteres sirven igual) | Bajo | I3 (`auth.service.js`) + CONTRATO §5 | Pendiente de aprobar el cambio de contrato: máximo 72 caracteres |
| H5 | `cors()` acepta cualquier origen | Bajo (la sesión va en el encabezado `Authorization`, no en cookies) | `app.js` (compartido) | Tarjeta P2: limitar el origen con una variable del `.env` al publicar |
| H6 | No hay límite de intentos de login (fuerza bruta) | Medio | Equipo | Tarjeta P2: necesita una librería nueva (`express-rate-limit`), hay que pedir permiso |
| H7 | Si falta `JWT_SECRET` en el `.env`, el servidor enciende igual y el registro/login fallan con 500 | Bajo | `server.js` (compartido) | Pendiente: revisar `JWT_SECRET` al arrancar, como ya se hace con `MONGODB_URI` |

**Notas (no son fallas):**
- `seed/datos.js` tiene las contraseñas de las cuentas de **demostración** (se guardan con hash). Son datos de prueba conocidos, no secretos; no se deben reutilizar en una base real.
- El registro responde 409 «El correo o el username ya están registrados»: es inevitable para que el usuario sepa por qué no se creó la cuenta (lo pide el contrato).
- El frontend debe seguir mostrando escapado todo texto escrito por usuarios (CONTRATO §9); el backend guarda texto plano.
