/*
 * Integrante: I2 · Luis Ariel Gonzales Lizardo
 *
 * Administración · Resumen (#/admin): métricas generales de la plataforma.
 */

const adminResumenEstadisticas = document.getElementById("adminResumenEstadisticas");

const ESTADISTICAS_ADMIN = [
    { clave: "usuarios", etiqueta: "Usuarios", nota: "Cuentas registradas", enlace: "#/admin/usuarios" },
    { clave: "blogs", etiqueta: "Blogs", nota: "Blogs creados", enlace: "#/admin/blogs" },
    { clave: "publicaciones", etiqueta: "Publicaciones", nota: "En cualquier estado", enlace: "#/admin/publicaciones" },
    { clave: "publicacionesPublicadas", etiqueta: "Publicadas", nota: "Visibles en el sitio (si no se ocultaron)", enlace: "#/admin/publicaciones?estado=publicado" },
    { clave: "comentarios", etiqueta: "Comentarios", nota: "Escritos en la plataforma", enlace: "#/admin/comentarios" }
];

async function cargarAdminResumen() {
    adminResumenEstadisticas.innerHTML = estadoCargando("Cargando estadísticas…");
    try {
        const respuesta = await obtenerEstadisticasAdminBackend();
        let tarjetas = "";
        for (const estadistica of ESTADISTICAS_ADMIN) {
            tarjetas += `
                <a class="panel-estadistica panel-estadistica--enlace" href="${estadistica.enlace}">
                    <span class="panel-estadistica__etiqueta">${estadistica.etiqueta}</span>
                    <p class="panel-estadistica__valor">${respuesta.data[estadistica.clave]}</p>
                    <p class="panel-estadistica__nota">${estadistica.nota}</p>
                </a>`;
        }
        adminResumenEstadisticas.innerHTML = `<div class="panel-estadisticas panel-estadisticas--cinco">${tarjetas}</div>`;
    } catch (error) {
        adminResumenEstadisticas.innerHTML = estadoError(error.message, "cargarAdminResumen()");
    }
}
