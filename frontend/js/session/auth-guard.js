import { getCurrentUser, logout } from "./session.js";

export async function requireAuth(requiredRole = null) {
    try {
        const respuesta = await getCurrentUser();

        if (!respuesta) {
            logout("../login.html");
            return null;
        }

        
        const user = respuesta.data;
        const rol = user.rol;

        if (requiredRole) {
            const rolesPermitidos = Array.isArray(requiredRole)
                ? requiredRole
                : [requiredRole];

            // El administrador también puede acceder al panel de autor.
            if (rolesPermitidos.includes("autor")) {
                rolesPermitidos.push("admin");
            }

            if (!rolesPermitidos.includes(rol)) {
                window.location.replace("../login.html");
                return null;
            }
        }

        return user;


    } catch (error) {
        console.error("Error verificando sesión:", error);

        if (error.status === 401) {
            logout("../login.html");
            return null;
        }

        window.location.replace("../login.html");
        return null;
    }
}