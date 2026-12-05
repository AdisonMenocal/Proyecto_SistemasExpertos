// =========================================================
// Direcciones de las páginas del sitio.
// Si una página cambia de nombre, se cambia SOLO aquí.
// Las de autor y admin son páginas de I2 (frontend/pages/).
// Estas direcciones sirven para las páginas de la RAÍZ (index.html, explorar.html…).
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
  dashboard: 'pages/author/dashboard.html',  // I2 (panel del autor: Resumen)
  editor: 'pages/author/new-post.html',      // I2 (panel del autor: Nuevo artículo)
  admin: 'pages/admin/admin.html',           // I2 (panel de administración)
};
