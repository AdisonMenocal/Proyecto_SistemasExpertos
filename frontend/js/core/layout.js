// =========================================================
// Layout común: navbar + footer.
//
// La navbar tiene TRES grupos de enlaces, cada uno con data-grupo:
//   'visitante' → Ingresar · Crear cuenta
//   'sesion'    → Dashboard · Escribir · avatar · Salir
//   'admin'     → Administración
// Se muestran u ocultan desde JavaScript:
//   mostrarGrupoNavbar('admin', true)
//   actualizarNavbar()          ← decide sola según la sesión guardada
// =========================================================

import { obtenerUsuario, cerrarSesion } from './api.js';
import { avatar } from './componentes.js';
import { RUTAS } from './rutas.js';

export const GRUPOS_NAVBAR = ['visitante', 'sesion', 'admin'];

// ---------------------------------------------------------
// Navbar
// paginaActiva: 'inicio' | 'explorar' | 'categorias' | '' (ninguna)
// ---------------------------------------------------------
function htmlNavbar(paginaActiva) {
  const enlace = (clave, texto, href) => {
    const activo = clave === paginaActiva;
    return `<li><a class="navbar-tintero__enlace${activo ? ' activo' : ''}" href="${href}"${activo ? ' aria-current="page"' : ''}>${texto}</a></li>`;
  };

  return `
    <nav class="navbar navbar-expand-xl navbar-tintero" aria-label="Principal">
      <div class="contenedor-ancho d-flex flex-wrap flex-xl-nowrap align-items-center justify-content-between">
        <a class="navbar-brand logo" href="${RUTAS.inicio}">
          <span class="logo__punto" aria-hidden="true"></span>
          <span class="logo__texto">Blog de Expertos</span>
        </a>

        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu-principal"
                aria-controls="menu-principal" aria-expanded="false" aria-label="Abrir menú">
          <span class="hamburguesa" aria-hidden="true"><span></span><span></span><span></span></span>
        </button>

        <div class="collapse navbar-collapse" id="menu-principal">
          <ul class="navbar-tintero__enlaces">
            ${enlace('inicio', 'Inicio', RUTAS.inicio)}
            ${enlace('explorar', 'Explorar', RUTAS.explorar)}
            ${enlace('categorias', 'Categorías', `${RUTAS.explorar}#filtros`)}
          </ul>

          <form class="buscador" role="search" action="${RUTAS.explorar}" method="get">
            <i class="icon-search buscador__icono" aria-hidden="true"></i>
            <label class="solo-lectores" for="buscar-navbar">Buscar artículos</label>
            <input class="buscador__campo" id="buscar-navbar" type="search" name="buscar"
                   placeholder="Buscar artículos, autores…" maxlength="100">
          </form>

          <div class="navbar-tintero__acciones">
            <!-- Grupo 1: visitantes -->
            <div class="navbar-grupo" data-grupo="visitante">
              <a class="boton boton--fantasma" href="${RUTAS.login}">Ingresar</a>
              <a class="boton boton--primario" href="${RUTAS.registro}">Crear cuenta</a>
            </div>

            <!-- Grupo 3: administradores -->
            <div class="navbar-grupo" data-grupo="admin" hidden>
              <a class="boton boton--secundario" href="${RUTAS.admin}">Administración</a>
            </div>

            <!-- Grupo 2: usuarios con sesión -->
            <div class="navbar-grupo" data-grupo="sesion" hidden>
              <a class="boton boton--secundario" href="${RUTAS.dashboard}" data-enlace="dashboard">Dashboard</a>
              <a class="boton boton--primario" href="${RUTAS.editor}">Escribir</a>
              <a class="navbar-tintero__perfil" href="#" data-perfil aria-label="Mi perfil"></a>
              <button type="button" class="boton boton--fantasma" data-salir>Salir</button>
            </div>
          </div>
        </div>
      </div>
    </nav>`;
}

/** Muestra u oculta un grupo de la navbar: 'visitante' | 'sesion' | 'admin' */
export function mostrarGrupoNavbar(grupo, visible) {
  if (!GRUPOS_NAVBAR.includes(grupo)) throw new Error(`Grupo de navbar desconocido: ${grupo}`);
  document.querySelectorAll(`.navbar-tintero [data-grupo="${grupo}"]`).forEach((elemento) => {
    elemento.hidden = !visible;
  });
}

/**
 * Pone la navbar según la sesión guardada:
 *   sin sesión → solo 'visitante'
 *   autor      → solo 'sesion'
 *   admin      → 'sesion' + 'admin' (el admin también puede escribir)
 * También se puede pasar el usuario a mano: actualizarNavbar({ nombre, username, rol })
 */
export function actualizarNavbar(usuario = obtenerUsuario()) {
  const conSesion = Boolean(usuario);
  const esAdmin = conSesion && usuario.rol === 'admin';

  mostrarGrupoNavbar('visitante', !conSesion);
  mostrarGrupoNavbar('sesion', conSesion);
  mostrarGrupoNavbar('admin', esAdmin);

  const perfil = document.querySelector('.navbar-tintero [data-perfil]');
  if (perfil) {
    if (conSesion) {
      perfil.href = RUTAS.autor(usuario.username);
      perfil.title = usuario.nombre || '';
      perfil.innerHTML = avatar(usuario, 'md');
    } else {
      perfil.removeAttribute('title');
      perfil.innerHTML = '';
    }
  }
  // En el Figma el admin ve «Administración» en lugar de «Dashboard»
  const dashboard = document.querySelector('.navbar-tintero [data-enlace="dashboard"]');
  if (dashboard) dashboard.hidden = esAdmin;
}

// ---------------------------------------------------------
// Footer
// ---------------------------------------------------------
function htmlFooter() {
  return `
    <div class="contenedor-ancho footer-tintero__fila">
      <a class="logo" href="${RUTAS.inicio}">
        <span class="logo__punto" aria-hidden="true"></span>
        <span class="logo__texto">Blog de Expertos</span>
      </a>
      <p class="footer-tintero__texto">Proyecto Integrador · Desarrollo Web · UNAH · 2026</p>
      <ul class="footer-tintero__enlaces">
        <li><a href="${RUTAS.explorar}">Explorar</a></li>
        <li><a href="${RUTAS.registro}">Registrarse</a></li>
        <li><a href="#">Acerca de</a></li>
      </ul>
    </div>`;
}

// ---------------------------------------------------------
// Montar todo
// ---------------------------------------------------------
/**
 * Pinta la navbar dentro de <header id="encabezado"> y el footer dentro de <footer id="pie">.
 * Llamarlo una vez al cargar cada página:  montarLayout('inicio');
 */
export function montarLayout(paginaActiva = '') {
  const encabezado = document.getElementById('encabezado');
  const pie = document.getElementById('pie');

  if (encabezado) {
    encabezado.innerHTML = htmlNavbar(paginaActiva);
    encabezado.querySelector('[data-salir]').addEventListener('click', () => {
      cerrarSesion();
      window.location.href = RUTAS.inicio;
    });
    actualizarNavbar();
  }
  if (pie) pie.innerHTML = htmlFooter();

  // Si la sesión cambia en otra pestaña, la navbar se actualiza sola
  window.addEventListener('storage', () => actualizarNavbar());
}

