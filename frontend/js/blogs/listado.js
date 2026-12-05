// =========================================================
// Ayudantes compartidos por la página del blog y la del autor:
// leer y escribir parámetros en la dirección y pintar la cuadrícula de artículos.
// =========================================================

import { tarjetaArticulo } from '../core/componentes.js';

export const POR_PAGINA = 9;   // CONTRATO 7.4: 9 por defecto

/** Lee un parámetro de la dirección (texto limpio, '' si no está) */
export function leer(nombre) {
  return (new URLSearchParams(window.location.search).get(nombre) || '').trim();
}

/** Página actual de la dirección (1 si no hay) */
export function leerPagina() {
  return Math.max(parseInt(leer('pagina'), 10) || 1, 1);
}

/**
 * Cambia parámetros de la dirección SIN recargar y deja una entrada en el historial
 * (para el botón Atrás). Un valor vacío borra el parámetro. Los demás se conservan.
 *   escribir({ categoria: 'programacion', pagina: '' })
 */
export function escribir(cambios) {
  const parametros = new URLSearchParams(window.location.search);
  for (const [clave, valor] of Object.entries(cambios)) {
    if (valor === '' || valor === null || valor === undefined || (clave === 'pagina' && Number(valor) <= 1)) {
      parametros.delete(clave);
    } else {
      parametros.set(clave, valor);
    }
  }
  const consulta = parametros.toString();
  const nueva = `${window.location.pathname}${consulta ? `?${consulta}` : ''}`;
  if (nueva === `${window.location.pathname}${window.location.search}`) return false;
  window.history.pushState(null, '', nueva);
  return true;
}

/** Pinta las tarjetas en una cuadrícula de 3 columnas (1 en celular) */
export function pintarTarjetas(lista, publicaciones) {
  lista.innerHTML = `<div class="row g-4">${publicaciones
    .map((p) => `<div class="col-12 col-md-6 col-lg-4">${tarjetaArticulo(p)}</div>`)
    .join('')}</div>`;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** '2026-03-02T…' → 'marzo 2026' */
export function mesYAnio(fechaISO) {
  const fecha = new Date(fechaISO);
  return Number.isNaN(fecha.getTime()) ? '' : `${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

/** 1 → '1 publicación'; 3 → '3 publicaciones' */
export function textoPublicaciones(total) {
  return total === 1 ? '1 publicación' : `${total} publicaciones`;
}

/** Sube suavemente al inicio de una sección (respeta «reducir movimiento») */
export function subirA(seccion) {
  const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  seccion.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
  seccion.focus({ preventScroll: true });
}
