import { API_URL } from "../config/api.js";

export async function apiRequest(endpoint, options = {}) {
    const headers = {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
    };

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
        ? await response.json().catch(() => ({}))
        : await response.text().catch(() => "");

    if (!response.ok) {
        // Formato de error de CONTRATO.md §3: { ok: false, error: { codigo, mensaje, campos } }
        const message = typeof data === "object"
            ? (data.error?.mensaje || "La solicitud no pudo completarse.")
            : (data || "La solicitud no pudo completarse.");

        const error = new Error(message);
        error.status = response.status;
        error.codigo = data.error?.codigo;
        error.campos = data.error?.campos;
        error.data = data;
        error.codigo = data?.error?.codigo;
        error.campos = data?.error?.campos;

        throw error;
    }

    return data;
}