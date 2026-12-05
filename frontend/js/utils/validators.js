export function validateFullName(name) {
  return name.trim().length >= 2;
}

export function validateUsername(username) {
    const value = username.trim();
    return value.length >= 3 && value.length <= 20 && !/\s/.test(value);
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePassword(password) {
  return password.length >= 8 && /\d/.test(password);
}

export function passwordsMatch(password, confirmation) {
  return password === confirmation && confirmation.length > 0;
}


/* Validaciones del blog */

export function validateBlogName(nombre) {
    const valor = nombre.trim();
    return valor.length >= 3 && valor.length <= 60;
}

export function validateBlogDescription(descripcion) {
    return descripcion.length <= 300;
}

export function validateImageUrl(url) {
    const valor = url.trim();

    if (!valor) return true;

    if (valor.length > 500) return false;

    try {
        const direccion = new URL(valor);
        return ["http:", "https:"].includes(direccion.protocol);
    } catch {
        return false;
    }
}

export function validateBlogSlug(slug) {
    const valor = slug.trim();

    if (!valor) return false;

    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(valor);
}



/* Validaciones del editor de publicaciones */

export function validatePostTitle(titulo) {
    const valor = titulo.trim();
    return valor.length >= 3 && valor.length <= 150;
}

export function validatePostTitleForPublish(titulo) {
    return titulo.trim().length >= 5 && titulo.trim().length <= 150;
}

export function validatePostContent(contenido) {
    return contenido.length <= 20000;
}

export function validatePostContentForPublish(contenido) {
    return contenido.trim().length >= 50 && contenido.length <= 20000;
}

export function validatePostSummary(resumen) {
    return resumen.length <= 300;
}

export function validatePostCover(url) {
    const valor = url.trim();

    if (!valor) return true;
    if (valor.length > 500) return false;

    try {
        const direccion = new URL(valor);
        return ["http:", "https:"].includes(direccion.protocol);
    } catch {
        return false;
    }
}

/* Normalizar etiquetas según RN-12 */
export function normalizePostTags(etiquetas) {
    const etiquetasNormalizadas = etiquetas
        .split(",")
        .map(etiqueta => etiqueta
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/\s+/g, "-")
        )
        .filter(Boolean);

    return [...new Set(etiquetasNormalizadas)];
}

export function validatePostTags(etiquetas) {
    return normalizePostTags(etiquetas).length <= 8;
}
