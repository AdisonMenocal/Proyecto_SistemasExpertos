# Frontend — Blog de Expertos

**Una sola página** (`index.html`) con secciones, en HTML, CSS, Bootstrap 5.3, Bootstrap Icons y JavaScript
vanilla con el **estilo de clase**: scripts normales (sin módulos), `function`, `document.getElementById`,
un `xxxBackend()` por ruta de la API y listas con plantillas en un `for...of`. El diseño sigue el Design System
del Figma «CMS Blogs Multiusuario – UI/UX».

## Cómo abrirlo

1. Enciende el backend: `cd backend` → `npm run dev` (escucha en `http://localhost:3000`).
2. En VS Code, con la extensión **Live Server**: clic derecho sobre `frontend/index.html` → **Open with Live Server**.
3. Se abre algo como `http://127.0.0.1:5500/frontend/index.html#/`.

La dirección de la API está en un solo lugar: `API_URL` de `js/config.js`.
Con el backend apagado, cada lista muestra «No se pudo conectar con el servidor» y un botón «Reintentar».

Cuentas para probar: las del seed (ver el `README.md` de la raíz, sección «Datos de prueba»).

## Direcciones (todo cambia con `#`, sin recargar)

Los enlaces internos son `href="#/..."`. «Atrás» y «adelante» cambian de sección, F5 mantiene la sección y sus filtros,
y nunca se abre otra pestaña. Las redirecciones del código (login correcto, sin permiso, cerrar sesión) usan
`location.replace`, para que «atrás» no regrese a una pantalla que ya no aplica.

| Dirección | Sección (`id` en `index.html`) | Script | Acceso |
|---|---|---|---|
| `#/` | `seccion-inicio` | `secciones/inicio.js` | público |
| `#/explorar?buscar=&categoria=&etiqueta=&autor=&pagina=` | `seccion-explorar` | `secciones/explorar.js` | público |
| `#/articulo/<slug>` | `seccion-articulo` | `secciones/articulo.js` | público |
| `#/blog/<slug>?categoria=&buscar=&pagina=` | `seccion-blog` | `secciones/blog.js` | público |
| `#/autor/<username>?pagina=` | `seccion-autor` | `secciones/autor.js` | público |
| `#/login?volver=<dirección>` · `#/registro` | `seccion-login` · `seccion-registro` | `secciones/login.js` · `registro.js` | solo **sin** sesión (con sesión → `#/panel`) |
| `#/panel` · `/publicaciones` · `/editor` · `/editor/<id>` · `/comentarios` · `/mi-blog` · `/perfil` | `seccion-panel` → `panel-…` | `secciones/panel*.js` | **con** sesión |
| `#/admin` · `/usuarios` · `/blogs` · `/categorias` · `/publicaciones` · `/comentarios` | `seccion-admin` → `admin-…` | `secciones/admin*.js` | sesión **y** rol `admin` |
| cualquier otra | `seccion-no-encontrado` | — | — |

Sin sesión, una dirección privada manda a `#/login` (la sección nunca se muestra). Un autor que entra a `#/admin`
va a `#/panel` con el aviso «Sin permiso». Si el backend responde 401 con una sesión guardada, la sesión se cierra sola.

## Archivos y orden de los scripts

Los scripts son **normales** (`<script src>`, sin `type="module"`): todo lo que declaran es global, por eso
**se cargan en este orden** al final de `index.html` y cada sección usa un prefijo propio en sus nombres
(`explorarLista`, `blogBuscar`, `cargarAdminUsuarios`…). Dos `const` con el mismo nombre romperían la página.

| Orden | Archivo | Qué tiene |
|---|---|---|
| 1 | `bootstrap.bundle.min.js` (CDN) | modales, menú del navbar |
| 2 | `js/config.js` | `API_URL`, claves de la sesión, tamaños de página |
| 3 | `js/utilidades.js` | `escaparHTML`, `urlSegura`, `formatearFecha`, `quitarTildes`, `minutosDeLectura`, `armarConsulta`, `leerParametro` |
| 4 | `js/sesion.js` | `guardarSesion`, `obtenerToken`, `obtenerUsuario`, `haySesion`, `esAdmin`, `cerrarSesion` |
| 5 | `js/api.js` | `peticionBackend()` + **un `xxxBackend()` por ruta** de `docs/CONTRATO.md` |
| 6 | `js/modales.js` | `mostrarMensaje(titulo, texto, tipo)`, `mostrarError(titulo, error)`, `confirmarAccion(texto, alAceptar, textoBoton, peligro)` |
| 7 | `js/componentes.js` | `tarjetaPublicacion`, `avatarHTML`, `insigniaEstado`, `pintarPaginacion`, `estadoCargando/Vacio/Error`, errores de `campos` |
| 8 | `js/navegacion.js` | `leerRuta`, `resolverRuta`, `navegar`, `pintarNavbar`, protección de secciones |
| 9 | `js/secciones/*.js` | una por pantalla (público, login/registro, panel, admin) + `panel.js` y `admin.js` con lo común |
| 10 | `js/app.js` | `iniciarApp()`: refresca el usuario con `GET /auth/me`, pinta el navbar y muestra la sección de la dirección |

CSS: `css/tokens.css` (variables del Figma) → `css/estilos.css` (componentes) → `css/secciones/*.css`
(`inicio`, `explorar`, `articulo`, `perfil` para blog y autor, `autenticacion`, `panel` para panel y administración).
Nada de estilos en línea.

## Cómo se escribe una sección (estilo de clase)

```js
// js/secciones/mi-seccion.js
const miLista = document.getElementById("miLista");

// la llama navegar() al entrar a la dirección: (argumento de la dirección, parámetros ?x=)
async function cargarMiSeccion(argumento, parametros) {
    miLista.innerHTML = estadoCargando("Cargando…");             // 1. carga
    try {
        const respuesta = await obtenerPublicacionesBackend({ pagina: 1 });   // 2. pedir
        if (respuesta.data.length === 0) {                       // 3. vacío
            miLista.innerHTML = estadoVacio("Aún no hay nada.");
            return;
        }
        let html = "";                                           // 4. pintar
        for (const publicacion of respuesta.data) {
            html += `<li>${escaparHTML(publicacion.titulo)}
                         <button onclick="hacerAlgo('${escaparHTML(publicacion.id)}')"><i class="bi bi-pencil"></i></button></li>`;
        }
        miLista.innerHTML = html;
    } catch (error) {
        miLista.innerHTML = estadoError(error.message, "navegar()");   // 5. error con «Reintentar»
    }
}
```

Para agregarla: su `<section id="seccion-…" class="seccion d-none">` en `index.html`, su dirección en
`resolverRuta()` de `js/navegacion.js` (con `cargar: "cargarMiSeccion"`) y su `<script>` antes de `app.js`.

### Reglas

- **Seguridad:** todo texto escrito por usuarios pasa por `escaparHTML()` (o `textContent`); las URL de imágenes por
  `urlSegura()`; el contenido de un artículo se inserta siempre como texto. El token solo viaja en `Authorization: Bearer`.
- **Nada de `alert()`, `confirm()` ni `prompt()`:** éxitos y errores de acciones → `mostrarMensaje()`;
  confirmaciones (archivar, desactivar, cerrar sesión) → `confirmarAccion()`. Los errores de validación van debajo de
  cada campo (`mostrarErroresDeCampos(prefijo, error.campos)`, con ids `<prefijo>-<campo>` y `<prefijo>-<campo>-error`).
- **Prohibido:** `import`/`export`, clases, `?.`, `??`, spread `...`, `Promise.all`, `URLSearchParams`,
  `target="_blank"` dentro del sitio y `window.open`.
- **Filtros en la dirección:** cambiar un filtro escribe `location.hash` (vuelve a la página 1); `navegar()` llama otra vez
  a la sección. `soloCambiaronLosFiltros()` dice si fue solo eso (para no volver a pedir lo que ya está pintado).
- **Íconos:** Bootstrap Icons, `<i class="bi bi-pencil" aria-hidden="true"></i>` (lista en <https://icons.getbootstrap.com>).
  Los botones de solo ícono llevan `title` y `aria-label`.

## Design System (clases de `css/estilos.css`)

| Componente | Clases o función |
|---|---|
| Botón | `boton boton--primario` · `--secundario` · `--fantasma` · `--peligro` · `--bloque` |
| Botón de ícono (tablas) | `boton-icono` · `--exito` · `--peligro` |
| Insignia de estado | `insignia insignia--borrador` · `--publicado` · `--archivado` · `--oculto` · `--visible` · `insigniaEstado(estado)` |
| Campo de formulario | `campo` > `campo__etiqueta` + `campo__control` + `campo__ayuda` + `campo__error` (en rojo con `aria-invalid="true"`) |
| Tarjeta de artículo | `tarjetaPublicacion(publicacion)`: toda la tarjeta abre el artículo y el autor abre su perfil |
| Paginador | `pintarPaginacion(contenedor, paginacion, "nombreDeLaFuncion")` |
| Estados de una lista | `estadoCargando()`, `estadoVacio(mensaje, { texto, enlace })`, `estadoError(mensaje, "reintentar()")` |
| Tag y avatar | `tagHTML(texto, enlace)`, `avatarHTML(persona, "sm" \| "md" \| "lg" \| "xl")` |

## Sesión

Se guarda en `localStorage` con las claves `tintero_token` y `tintero_usuario` (`js/sesion.js`). Al arrancar,
`iniciarApp()` pide `GET /auth/me` para tener la foto, el nombre y el rol al día. Al editar el perfil se llama a
`actualizarUsuarioGuardado()` y `pintarNavbar()`, así la foto nueva se ve sin cerrar sesión.
