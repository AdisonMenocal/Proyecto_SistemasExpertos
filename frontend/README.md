# Frontend — Tintero

Sitio web en HTML, Bootstrap 5 y JavaScript (módulos), con el Design System del Figma
«CMS Blogs Multiusuario – UI/UX (Tintero)».

## Cómo abrirlo: con Live Server

Los scripts son **módulos de JavaScript** (`type="module"`) y leen los mocks con `fetch`.
**No funcionan abriendo el archivo con doble clic** (`file://`): el navegador los bloquea por seguridad.

1. En VS Code instala la extensión **Live Server** (de Ritwick Dey).
2. Abre la carpeta del proyecto en VS Code.
3. Clic derecho sobre `frontend/index.html` → **Open with Live Server**.
4. Se abre en el navegador, algo como `http://127.0.0.1:5500/frontend/index.html`.

Otras páginas útiles:
- `frontend/guia-componentes.html`: todos los componentes del Design System, con los grupos de la navbar para probar.
- `frontend/plantilla.html`: la plantilla vacía para crear páginas nuevas.

## Estructura

```
frontend/
├── index.html              Inicio
├── explorar.html           Explorar: búsqueda y filtros (los filtros viven en la dirección)
├── articulo.html           Detalle del artículo: articulo.html?slug=<slug>
├── blog.html               Blog público: blog.html?slug=<slug> (pestañas por categoría y búsqueda en la dirección)
├── autor.html              Perfil público del autor: autor.html?username=<username>
├── plantilla.html          Plantilla vacía: cópiala para crear una página nueva
├── guia-componentes.html   Muestra de todos los componentes
├── css/
│   ├── tokens.css          Variables del Design System (colores, tipografía, espaciado, radios)
│   ├── estilos.css         Componentes + ajustes de Bootstrap
│   └── paginas/            Estilos propios de cada página (inicio.css…)
├── js/
│   ├── core/               Scripts comunes
│   │   ├── api.js          Cliente API único: pedir(), modo simulado, sesión y manejo del 401
│   │   ├── ui.js           Estados de pantalla: mostrarCarga, mostrarVacio, mostrarError, mostrarAviso…
│   │   ├── layout.js       Navbar (3 grupos) y footer: montarLayout(), mostrarGrupoNavbar()
│   │   ├── componentes.js  tarjetaArticulo, tag, avatar, insigniaEstado, alerta
│   │   ├── formularios.js  Errores en campos: marcarErrorCampo, mostrarErroresDeValidacion…
│   │   ├── rutas.js        Direcciones de todas las páginas
│   │   └── utils.js        escaparHTML, urlSegura, formatearFecha, iniciales, minutos de lectura
│   ├── auth/               Login, registro, perfil
│   ├── blogs/              Blog público y perfil del autor (blog.js, autor.js, listado.js compartido)
│   ├── posts/              Inicio, explorar, detalle, editor (inicio.js, explorar.js, articulo.js, reacciones.js, mas-del-blog.js)
│   ├── comments/           Comentarios del detalle (comentarios.js) y moderación
│   └── admin/              Panel de administración
├── img/                    Imágenes del sitio (favicon.svg)
└── mocks/                  Respuestas falsas de la API (se borra el 5 de diciembre)
```

## Crear una página nueva

1. Copia `plantilla.html` y cámbiale el nombre (por ejemplo `login.html`).
2. Cambia el `<title>`.
3. Pon tu contenido dentro de `<main id="contenido">`.
4. Crea tu script en la carpeta de tu módulo (por ejemplo `js/auth/login.js`) y llama primero a `montarLayout()`:
   ```js
   import { montarLayout } from '../core/layout.js';
   montarLayout('');   // 'inicio' | 'explorar' | 'categorias' marca el enlace activo
   ```
5. Cambia el `<script type="module">` del final por `<script type="module" src="js/auth/login.js"></script>`.

## Design System

- **Variables** en `css/tokens.css`, con los mismos nombres que el Figma: `--brand-primary`, `--neutral-paper`,
  `--status-danger`, `--space-16`, `--radius-md`… Tipografía como atajos: `font: var(--heading-h1);`
- **Bootstrap** ya usa esos colores: `btn-primary`, `btn-danger`, `form-control`, enlaces y foco.
- **Componentes** (clases en `css/estilos.css`):

| Componente | Clases |
|---|---|
| Botón | `boton boton--primario` · `--secundario` · `--fantasma` · `--peligro` (estados hover, disabled y foco incluidos) |
| Insignia de estado | `insignia insignia--borrador` · `--publicado` · `--archivado` · `--oculto` · `--visible` |
| Alerta | `alerta alerta--exito` · `--error` · `--info` · `--advertencia` (flotante con `mostrarAviso()`) |
| Campo | `campo` > `campo__etiqueta` + `campo__control` + `campo__ayuda`; con error: `campo--error` |
| Tarjeta de artículo | `tarjetaArticulo(publicacion)` (ver abajo) |
| Paginador | `paginador(paginacion)` + `activarPaginador(contenedor, recargar)` (ver abajo) |
| Estados de una vista | `mostrarCarga()`, `mostrarVacio()`, `mostrarError()` (en `core/ui.js`) |
| Tag, avatar | `tag(texto, href)`, `avatar(usuario, 'sm' \| 'md' \| 'lg')` |

- **Íconos**: Lucide (los del Design System), con clases `icon-…`: `<i class="icon-search"></i>`.
  Lista: https://lucide.dev/icons

## Navbar: tres grupos de enlaces

| Grupo | Enlaces |
|---|---|
| `visitante` | Ingresar · Crear cuenta |
| `sesion` | Dashboard · Escribir · avatar · Salir |
| `admin` | Administración |

```js
import { mostrarGrupoNavbar, actualizarNavbar } from '../core/layout.js';
mostrarGrupoNavbar('admin', true);   // muestra u oculta un grupo
actualizarNavbar();                  // los pone solos según la sesión guardada
```

## Cliente API

Ninguna página llama a `fetch` por su cuenta: todo pasa por `js/core/api.js`.

- **Dirección base**: `API_BASE` (un solo lugar).
- **`pedir(ruta, { metodo, parametros, cuerpo })`**: agrega `Content-Type: application/json` cuando hay datos y
  `Authorization: Bearer <token>` si hay sesión. Devuelve `{ ok, mensaje, data, paginacion }`.
- **Errores**: siempre lanza un `ErrorApi` con `status` (código HTTP), `codigo` y `message`:
  - Servidor apagado o sin internet → `status 0`, mensaje «No se pudo conectar con el servidor. Intenta de nuevo.»
  - El servidor responde con error → el `mensaje` y el `codigo` del contrato (`VALIDACION`, `NO_AUTENTICADO`…), y `campos` si es 400.
- **401**: `manejarNoAutenticado(error)` borra la sesión y manda al login. `exigirSesion()` hace lo mismo al entrar a una página privada sin token.
- Ya hay funciones listas por recurso: `listarPublicaciones`, `obtenerPublicacion`, `listarCategorias`, `obtenerBlog`,
  `obtenerPerfil`, `listarComentarios`, `comentar`, `obtenerReacciones`, `alternarMeGusta`. Para otras rutas usa `pedir()`.

## Tarjeta de artículo y paginador

Se usan en Inicio, Explorar, Blog público y Perfil de autor. Están en `js/core/componentes.js`
y se ven funcionando en `guia-componentes.html`.

### `tarjetaArticulo(publicacion)`

Recibe un artículo del listado de la API (CONTRATO 4.6) y devuelve el HTML de la tarjeta:

| Parte | De dónde sale |
|---|---|
| Portada | `portada`, con texto alternativo «Portada de «título»». Si no hay portada **o la imagen no carga**, queda el fondo de color `--brand-primary-soft` |
| Categoría | `categoria.nombre` |
| Título | `titulo`, enlazado a `articulo.html?slug=…` |
| Resumen | `resumen` |
| Autor | foto (`autor.avatar`, o sus iniciales) y `autor.nombre`, enlazados a `autor.html?username=…` |
| Fecha | `fechaPublicacion` en español: «10 nov 2026» (en celular, «10 nov») |

Todo el texto pasa por `escaparHTML()`: un título como `<b>Hola</b>` se ve tal cual, como texto.

```js
import { tarjetaArticulo } from '../core/componentes.js';

lista.innerHTML = `<div class="row g-4">${data
  .map((p) => `<div class="col-12 col-md-6 col-lg-4">${tarjetaArticulo(p)}</div>`)
  .join('')}</div>`;
```

### `paginador(paginacion)` y `activarPaginador(contenedor, recargar)`

`paginador()` recibe el objeto `paginacion` que manda la API (`{ pagina, totalPaginas }`) y dibuja
**← Anterior · números · Siguiente →**. «Anterior» va deshabilitado en la página 1 y «Siguiente» en la última.
Con una sola página no dibuja nada.

`activarPaginador()` se llama **una vez** al iniciar la página. Al hacer clic en una página cambia **solo**
`?pagina=` en la dirección (los demás filtros se quedan) y llama a tu función para recargar el listado.

```js
import { paginador, activarPaginador } from '../core/componentes.js';

const zonaPaginacion = document.getElementById('paginacion');
activarPaginador(zonaPaginacion, () => cargar());     // 1. una sola vez

async function cargar() {
  const pagina = Number(new URLSearchParams(location.search).get('pagina')) || 1;
  const { data, paginacion } = await listarPublicaciones({ blog: slug, pagina });
  // ... pintar las tarjetas ...
  zonaPaginacion.innerHTML = paginador(paginacion);   // 2. cada vez que llegan datos
}

window.addEventListener('popstate', cargar);          // 3. botón Atrás del navegador
```

## «Me gusta» y comentarios en el detalle

Cuando el artículo carga, `articulo.js` llama a `iniciarReacciones()` (`js/posts/reacciones.js`) y a
`iniciarComentarios()` (`js/comments/comentarios.js`) con el `id` de la publicación.

| Parte | Sin sesión | Con sesión |
|---|---|---|
| Botón «♥ Me gusta · N» | Se ve el total; al hacer clic va al login (`?volver=` a este artículo) | Alterna y se repinta con lo que responde la API; se deshabilita mientras espera |
| Formulario | «Inicia sesión para comentar» + botón al login | Campo con contador `0 / 1000`; al publicar se deshabilita, se limpia, sale un aviso y la lista se recarga |
| Lista | Nombre, fecha («hace 2 h», «ayer»…) y texto **escapado**. Vacía: «Sé el primero en comentar». Error: «Reintentar». Más de 20: «Ver más comentarios» | Igual, y en **tus** comentarios aparece «Eliminar» con confirmación |

Al final del detalle, `iniciarMasDelBlog()` (`js/posts/mas-del-blog.js`) muestra **«Más de <blog>»**:
hasta 3 publicaciones del mismo blog (`GET /posts?blog=<slug>&limite=4`, sin repetir la actual).
Si el blog no tiene otras o la petición falla, la sección no aparece.

Si la sesión venció (401), se manda al login. Los botones «Útil» y «Me encanta» del Figma
quedaron fuera del alcance (CONTRATO §11, punto 9).

## Patrón que siguen TODAS las páginas

**Carga → pedir datos → vacío o pintar → error con Reintentar.** La página de ejemplo es `js/posts/inicio.js`.

```js
import { listarPublicaciones, manejarNoAutenticado } from '../core/api.js';
import { mostrarCarga, mostrarVacio, mostrarError, mostrarAviso, escaparHTML, formatearFecha } from '../core/ui.js';

const lista = document.getElementById('lista');

async function cargar() {
  mostrarCarga(lista, 'Cargando publicaciones…');                 // 1. carga
  try {
    const { data } = await listarPublicaciones({ pagina: 1 });   // 2. pedir datos
    if (data.length === 0) {                                     // 3. vacío
      mostrarVacio(lista, 'Aún no hay publicaciones.');
      return;
    }
    // 4. pintar (¡siempre con escaparHTML!)
    lista.innerHTML = data.map((p) =>
      `<li>${escaparHTML(p.titulo)} · ${formatearFecha(p.fechaPublicacion)}</li>`).join('');
  } catch (error) {
    if (manejarNoAutenticado(error)) return;                     // 401 → al login (páginas privadas)
    mostrarError(lista, error, cargar);                          // 5. error + «Reintentar» vuelve a llamar a cargar()
  }
}

cargar();
```

Para acciones (guardar, publicar, comentar…) usa el aviso flotante:

```js
try {
  await comentar(idPublicacion, texto);
  mostrarAviso('exito', 'Comentario publicado');
} catch (error) {
  if (error.campos) mostrarErroresDeValidacion(formulario, error.campos);   // de core/formularios.js
  else mostrarAviso('error', error.message);
}
```

| Función (`core/ui.js`) | Para qué |
|---|---|
| `mostrarCarga(contenedor, mensaje)` | Indicador de carga |
| `mostrarVacio(contenedor, mensaje, accion?)` | Estado vacío; `accion = { texto, href }` agrega un botón |
| `mostrarError(contenedor, error, alReintentar)` | Error con botón «Reintentar» que vuelve a ejecutar la carga |
| `mostrarAviso(tipo, mensaje)` | Aviso flotante: `'exito'`, `'error'`, `'info'`, `'advertencia'` |
| `formatearFecha(iso)` | `'2026-11-10T15:30:00.000Z'` → `'10 nov 2026'` |
| `escaparHTML(texto)` | Escapa lo que escriben los usuarios antes de meterlo en la página |
| `mensajeDeError(error)` | Texto claro para cualquier error |

## Reglas para todas las páginas

- Pedir datos **solo** con las funciones de `js/core/api.js`. Ninguna página llama a `fetch` directo.
- Todo texto escrito por usuarios pasa por `escaparHTML()`; las URL de imágenes, por `urlSegura()`.
- Cada bloque con datos sigue el patrón de arriba: carga, vacío, éxito y error con «Reintentar».
- Las direcciones de las páginas están en `js/core/rutas.js`.

## Probar los estados sin backend (modo simulado)

Pon `USAR_MOCKS = true` en `js/core/api.js` (y vuelve a `false` al terminar).

| Dirección | Qué pasa |
|---|---|
| `index.html?simular=carga` | La carga tarda 10 segundos |
| `index.html?simular=vacio` | Los listados llegan vacíos |
| `index.html?simular=error` | Todo responde error 500 |
| `index.html?simular=401` | Todo responde 401 (sesión vencida) |

En modo simulado, `GET /posts` **sí filtra y pagina** (buscar, categoria, etiqueta, autor, blog, pagina, limite)
con las reglas del contrato (7.4), para poder probar Explorar. Ejemplo:
`explorar.html?categoria=programacion&etiqueta=nodejs` → solo los 2 artículos que cumplen las dos condiciones.

`GET /posts/:slug` también responde según el slug: el artículo de Node.js trae su contenido completo,
los demás de `posts.json` usan su resumen como contenido y un slug que no existe responde **404**.
Prueba: `articulo.html?slug=no-existe` → «Artículo no encontrado».

`GET /blogs/:slug` y `GET /users/:username` igual: `codigo-con-ana` / `ana_lopez` traen los datos completos
de `blogs-detalle.json` / `users-perfil.json`; los otros blogs y autores de `posts.json` responden con sus
datos básicos (sin descripción ni biografía) y uno que no existe responde **404**.
Pruebas: `blog.html?slug=datos-sin-miedo`, `autor.html?username=diego_andino`,
`blog.html?slug=no-existe` → «Blog no encontrado», `autor.html?username=nadie` → «Autor no encontrado».
Un blog con `activo: false` también se muestra como «Blog no encontrado».

Para probar **el servidor apagado**: pon `USAR_MOCKS = false` y no arranques el backend.
La página muestra «No se pudo conectar con el servidor. Intenta de nuevo.» con el botón «Reintentar».

## Conectado al backend real

Las páginas públicas ya leen la API real: en `js/core/api.js`, `USAR_MOCKS = false` y
`API_BASE = 'http://localhost:3000/api'`. Para verlas con datos:

1. En `backend`: `npm run dev` (puerto 3000, el del `.env`).
2. Abre el sitio con Live Server.

Si la base está vacía, el seed la llena (`npm run seed`), pero **primero la vacía**: si tu `.env`
apunta a la base compartida, avisa en el grupo o usa `npm run seed -- --db blogsexpertos_pruebas`.

Con el servidor apagado, cada página muestra «No se pudo conectar con el servidor» y «Reintentar»;
al encenderlo, «Reintentar» carga los datos sin recargar la página.

## Sesión (para quien haga el login)

El login debe guardar el `token` y el `usuario` que devuelve `POST /api/auth/login` en `localStorage`, con las claves
`tintero_token` y `tintero_usuario` (constantes `CLAVE_TOKEN` y `CLAVE_USUARIO` de `js/core/api.js`).
Después llama a `actualizarNavbar()` o recarga la página.
