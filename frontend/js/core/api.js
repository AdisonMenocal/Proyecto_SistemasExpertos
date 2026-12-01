// =========================================================
// Cliente API único (CONTRATO.md, sección 9).
// TODAS las páginas piden datos por aquí; ninguna llama a fetch por su cuenta.
//
// Modo simulado: con USAR_MOCKS = true se leen los JSON de frontend/mocks.
// Cuando el backend esté listo (5 de diciembre), se cambia a false y listo.
// =========================================================

import { RUTAS } from './rutas.js';

// ⬇️ Interruptor del modo simulado: true = mocks · false = backend real
export const USAR_MOCKS = true;

// ⬇️ Dirección base de la API (en un solo lugar)
export const API_BASE = 'http://localhost:3000/api';

/** Mensaje cuando la petición ni siquiera llega al servidor (apagado o sin internet) */
export const MENSAJE_SIN_CONEXION = 'No se pudo conectar con el servidor. Intenta de nuevo.';

// Dónde se guarda la sesión. I2 (login) debe usar estas mismas claves.
export const CLAVE_TOKEN = 'tintero_token';
export const CLAVE_USUARIO = 'tintero_usuario';

/** Error con el formato del contrato: { codigo, mensaje, campos } + status HTTP */
export class ErrorApi extends Error {
  constructor(status, codigo, mensaje, campos) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
    this.campos = campos;
  }
}

// ---------------------------------------------------------
// Sesión
// ---------------------------------------------------------
export function obtenerToken() {
  try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; }
}

/** Usuario conectado (el objeto «Usuario 4.1» que guardó el login) o null */
export function obtenerUsuario() {
  try {
    const texto = localStorage.getItem(CLAVE_USUARIO);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

/** true si hay token guardado */
export function haySesion() {
  return Boolean(obtenerToken());
}

export function cerrarSesion() {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
  } catch { /* sin almacenamiento: no hay nada que borrar */ }
}

// ---------------------------------------------------------
// Petición genérica
// ---------------------------------------------------------
/**
 * Hace una petición a la API y devuelve el cuerpo completo { ok, mensaje, data, paginacion }.
 * Si la respuesta trae ok:false (o falla la red) lanza ErrorApi.
 * @param {string} ruta    Ej. '/posts'
 * @param {object} [opciones]
 * @param {string} [opciones.metodo='GET']
 * @param {object} [opciones.parametros]  Se agregan como ?clave=valor
 * @param {object} [opciones.cuerpo]      Se envía como JSON
 */
export async function pedir(ruta, { metodo = 'GET', parametros, cuerpo } = {}) {
  if (USAR_MOCKS) return pedirMock(metodo, ruta, parametros);

  const url = new URL(API_BASE + ruta);
  for (const [clave, valor] of Object.entries(parametros || {})) {
    if (valor !== undefined && valor !== null && valor !== '') url.searchParams.set(clave, valor);
  }

  // Siempre pedimos JSON; si mandamos datos, avisamos que van en JSON
  const encabezados = { Accept: 'application/json' };
  if (cuerpo !== undefined) encabezados['Content-Type'] = 'application/json';
  const token = obtenerToken();
  if (token) encabezados.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(url, {
      method: metodo,
      headers: encabezados,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION', MENSAJE_SIN_CONEXION);
  }

  let json = null;
  try { json = await respuesta.json(); } catch { /* respuesta sin JSON */ }

  if (!respuesta.ok || !json || json.ok === false) {
    const error = (json && json.error) || {};
    throw new ErrorApi(
      respuesta.status,
      error.codigo || 'ERROR_SERVIDOR',
      error.mensaje || 'Ocurrió un error en el servidor. Intenta de nuevo.',
      error.campos,
    );
  }
  return json;
}

// ---------------------------------------------------------
// Sesión vencida o inexistente (401)
// ---------------------------------------------------------
/** Borra la sesión y manda al login; al entrar, el login puede regresar aquí con ?volver= */
export function irAlLogin() {
  cerrarSesion();
  const volver = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
  window.location.href = `${RUTAS.login}?volver=${volver}`;
}

/**
 * Úsalo en el catch de las páginas privadas:
 *   catch (error) { if (manejarNoAutenticado(error)) return; mostrarError(...); }
 * Si el error es 401, manda al login y devuelve true. Si no, devuelve false.
 */
export function manejarNoAutenticado(error) {
  if (error && error.status === 401) {
    irAlLogin();
    return true;
  }
  return false;
}

/** Para páginas privadas: si no hay token, manda al login de una vez */
export function exigirSesion() {
  if (!haySesion()) {
    irAlLogin();
    return false;
  }
  return true;
}

// ---------------------------------------------------------
// Funciones por recurso (las que usa el frontend público)
// ---------------------------------------------------------

/** GET /api/posts — filtros: buscar, categoria, etiqueta, autor, blog, pagina, limite */
export const listarPublicaciones = (filtros = {}) => pedir('/posts', { parametros: filtros });

/** GET /api/posts/:slug */
export const obtenerPublicacion = (slug) => pedir(`/posts/${encodeURIComponent(slug)}`);

/** GET /api/posts/:id/comments */
export const listarComentarios = (idPublicacion, filtros = {}) =>
  pedir(`/posts/${encodeURIComponent(idPublicacion)}/comments`, { parametros: filtros });

/** POST /api/posts/:id/comments  (requiere sesión) */
export const comentar = (idPublicacion, texto) =>
  pedir(`/posts/${encodeURIComponent(idPublicacion)}/comments`, { metodo: 'POST', cuerpo: { texto } });

/** GET /api/posts/:id/reactions */
export const obtenerReacciones = (idPublicacion) =>
  pedir(`/posts/${encodeURIComponent(idPublicacion)}/reactions`);

/** POST /api/posts/:id/reactions  (requiere sesión; alterna el «me gusta») */
export const alternarMeGusta = (idPublicacion) =>
  pedir(`/posts/${encodeURIComponent(idPublicacion)}/reactions`, { metodo: 'POST' });

/** GET /api/categories */
export const listarCategorias = () => pedir('/categories');

/** GET /api/blogs/:slug */
export const obtenerBlog = (slug) => pedir(`/blogs/${encodeURIComponent(slug)}`);

/** GET /api/users/:username */
export const obtenerPerfil = (username) => pedir(`/users/${encodeURIComponent(username)}`);

// ---------------------------------------------------------
// Modo simulado (mocks)
// ---------------------------------------------------------
// Qué archivo responde a cada ruta.
// GET /posts además se filtra y pagina aquí mismo, con las reglas del CONTRATO (7.4),
// para poder probar Explorar sin backend. El resto de mocks devuelve el archivo tal cual.
const RUTAS_MOCK = [
  ['GET',  /^\/posts$/,                       'posts.json'],
  ['GET',  /^\/posts\/[^/]+\/comments$/,      'posts-comments.json'],
  ['GET',  /^\/posts\/[^/]+\/reactions$/,     'posts-reactions.json'],
  ['POST', /^\/posts\/[^/]+\/reactions$/,     'posts-reactions.json'],
  ['GET',  /^\/posts\/[^/]+$/,                'posts-detalle.json'],
  ['GET',  /^\/categories$/,                  'categories.json'],
  ['GET',  /^\/blogs\/[^/]+$/,                'blogs-detalle.json'],
  ['GET',  /^\/users\/[^/]+$/,                'users-perfil.json'],
  ['POST', /^\/auth\/login$/,                 'auth-login.json'],
  ['POST', /^\/auth\/register$/,              'auth-register.json'],
  ['GET',  /^\/auth\/me$/,                    'auth-me.json'],
];

const STATUS_POR_CODIGO = {
  VALIDACION: 400, NO_AUTENTICADO: 401, SIN_PERMISO: 403, CUENTA_DESACTIVADA: 403,
  NO_ENCONTRADO: 404, CONFLICTO: 409, ERROR_SERVIDOR: 500,
};

/**
 * Para probar los estados sin backend, agrega a la dirección de la página:
 *   ?simular=vacio   → los listados llegan vacíos
 *   ?simular=error   → todo responde error 500
 *   ?simular=carga   → la carga tarda 10 segundos
 *   ?simular=401     → todo responde 401 (sesión vencida)
 */
function modoSimulado() {
  try { return new URLSearchParams(window.location.search).get('simular'); } catch { return null; }
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

async function pedirMock(metodo, ruta, parametros = {}) {
  const simular = modoSimulado();
  await esperar(simular === 'carga' ? 10000 : 400); // simula la demora de la red

  let archivo = null;
  if (simular === 'error') archivo = 'error-500.json';
  else if (simular === '401') archivo = 'error-401.json';
  else {
    const coincidencia = RUTAS_MOCK.find(([m, patron]) => m === metodo && patron.test(ruta));
    if (!coincidencia) archivo = 'error-404.json';
    else archivo = (simular === 'vacio' && coincidencia[2] === 'posts.json') ? 'posts-vacio.json' : coincidencia[2];
  }

  let json;
  try {
    const respuesta = await fetch(new URL(`../../mocks/${archivo}`, import.meta.url));
    json = await respuesta.json();
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION',
      'No se pudieron leer los datos simulados. Abre la página con Live Server, no con doble clic.');
  }

  if (json.ok === false) {
    const { codigo, mensaje, campos } = json.error || {};
    throw new ErrorApi(STATUS_POR_CODIGO[codigo] || 500, codigo, mensaje, campos);
  }
  if (archivo === 'posts.json') return filtrarPublicacionesMock(json, parametros);
  return json;
}

/**
 * Imita a GET /api/posts del backend (CONTRATO 7.4) sobre los datos de posts.json:
 *   buscar    → en el título, sin importar mayúsculas
 *   categoria → slug de la categoría     etiqueta → etiqueta exacta (en minúsculas)
 *   autor     → username del autor       blog     → slug del blog
 *   pagina    → por defecto 1            limite   → por defecto 9, máximo 30
 * Ordena por fecha de publicación, la más reciente primero. Los filtros se combinan (Y).
 */
function filtrarPublicacionesMock(json, parametros) {
  const { buscar, categoria, etiqueta, autor, blog } = parametros;
  const texto = (valor) => String(valor ?? '').trim().toLowerCase();

  let lista = [...json.data];
  if (texto(buscar)) lista = lista.filter((p) => texto(p.titulo).includes(texto(buscar)));
  if (texto(categoria)) lista = lista.filter((p) => p.categoria && p.categoria.slug === texto(categoria));
  if (texto(etiqueta)) lista = lista.filter((p) => (p.etiquetas || []).map(texto).includes(texto(etiqueta)));
  if (texto(autor)) lista = lista.filter((p) => p.autor && texto(p.autor.username) === texto(autor));
  if (texto(blog)) lista = lista.filter((p) => p.blog && p.blog.slug === texto(blog));
  lista.sort((a, b) => new Date(b.fechaPublicacion) - new Date(a.fechaPublicacion));

  const limite = Math.min(Math.max(parseInt(parametros.limite, 10) || 9, 1), 30);
  const total = lista.length;
  const totalPaginas = Math.ceil(total / limite);
  const pagina = Math.max(parseInt(parametros.pagina, 10) || 1, 1);

  return {
    ...json,
    data: lista.slice((pagina - 1) * limite, pagina * limite),
    paginacion: { pagina, limite, total, totalPaginas },
  };
}
