import { apiRequest } from "../api/api-client.js";
// Mismas claves que js/core/api.js (I1): así el navbar y las demás páginas
// reconocen la sesión iniciada desde login.html o register.html.
import { CLAVE_TOKEN, CLAVE_USUARIO } from "../core/api.js";

const TOKEN_KEY = CLAVE_TOKEN;

export function saveToken(token, usuario) {
  if (!token || typeof token !== "string") {
    throw new Error("La respuesta del servidor no contiene un token válido.");
  }
  localStorage.setItem(TOKEN_KEY, token);
  if (usuario) localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(CLAVE_USUARIO);
}

export function isAuthenticated() {
  return Boolean(getToken());
}

/**
 * Obtiene el usuario autenticado. Si la API devuelve 401,
 * la sesión se invalida y se elimina el token.
 */
export async function getCurrentUser() {
  const token = getToken();
  if (!token) return null;

  try {
    return await apiRequest("/auth/me", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch (error) {
    if (error.status === 401) clearSession();
    throw error;
  }
}

export async function logout(redirectTo = "../login.html") {
  clearSession();
  window.location.href = redirectTo;
}
