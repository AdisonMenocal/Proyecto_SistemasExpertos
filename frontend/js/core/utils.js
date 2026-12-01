// =========================================================
// Utilidades comunes del frontend
// =========================================================

/**
 * Escapa texto escrito por usuarios antes de meterlo en HTML (RNF-04).
 * Úsalo SIEMPRE con títulos, resúmenes, nombres, comentarios, biografías…
 */
export function escaparHTML(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Devuelve la URL solo si empieza con http:// o https:// (portadas, avatares).
 * Así nadie puede colar un "javascript:..." como imagen.
 */
export function urlSegura(url) {
  const texto = String(url ?? '').trim();
  return /^https?:\/\//i.test(texto) ? escaparHTML(texto) : '';
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "2026-11-10T15:30:00.000Z" → "10 nov 2026" (hora local del navegador) */
export function formatearFecha(fechaISO) {
  if (!fechaISO) return '';
  const fecha = new Date(fechaISO);
  if (Number.isNaN(fecha.getTime())) return '';
  return `${fecha.getDate()} ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

/** "Ana López" → "AL" */
export function obtenerIniciales(nombre) {
  const partes = String(nombre ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const primera = partes[0][0];
  const segunda = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primera + segunda).toUpperCase();
}

/** Minutos de lectura a ≈200 palabras por minuto (CONTRATO, sección 11, punto 7) */
export function minutosDeLectura(contenido) {
  const palabras = String(contenido ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palabras / 200));
}

/** Lee un parámetro de la dirección de la página: ?slug=hola → leerParametro('slug') */
export function leerParametro(nombre) {
  return new URLSearchParams(window.location.search).get(nombre);
}

/** Convierte un texto HTML en un elemento del DOM (el primero que haya) */
export function crearElemento(html) {
  const plantilla = document.createElement('template');
  plantilla.innerHTML = html.trim();
  return plantilla.content.firstElementChild;
}
