// =========================================================
// Direcciones de las páginas del sitio.
// Si una página cambia de nombre, se cambia SOLO aquí.
// Las de autor y admin son de I2: confirmar los nombres con él.
// =========================================================

export const RUTAS = {
  inicio: 'index.html',
  explorar: 'explorar.html',
  articulo: (slug) => `articulo.html?slug=${encodeURIComponent(slug)}`,
  blog: (slug) => `blog.html?slug=${encodeURIComponent(slug)}`,
  autor: (username) => `autor.html?username=${encodeURIComponent(username)}`,
  categoria: (slug) => `explorar.html?categoria=${encodeURIComponent(slug)}`,
  etiqueta: (texto) => `explorar.html?etiqueta=${encodeURIComponent(texto)}`,
  login: 'pages/login.html',        // I2 (frontend/pages/login.html)
  registro: 'pages/register.html',  // I2 (frontend/pages/register.html)
  dashboard: 'dashboard.html',  // I2
  editor: 'editor.html',        // I2
  admin: 'admin.html',          // I2
};
