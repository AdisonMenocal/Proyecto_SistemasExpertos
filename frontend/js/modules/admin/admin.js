
import { requireAuth } from "../../session/auth-guard.js";

// Estado general.
import {
    estado,
    elementos,
    LIMITE
} from "./admin-estado.js";

// Funciones compartidas.
import * as tools from "../../utils/admin-tools.js";

// Módulos administrativos.
import { crearModuloUsuarios } from "./usuarios.js";
import { crearModuloBlogs } from "./blogs.js";
import { crearModuloCategorias } from "./category.js";
import { crearModuloPublicaciones } from "./posts.js";
import { crearModuloComentarios } from "./comments.js";

// Estadísticas.
import { cargarEstadisticas } from "./estadisticas.js";

// Eventos generales.
import { inicializarEventos } from "./admin-elemenId.js";


// INICIALIZAR PANEL ADMINISTRATIVO

async function inicializarPanelAdmin() {

    try {

        // 1. VERIFICAR AUTENTICACIÓN

        estado.usuario = await requireAuth("admin");
        if (!estado.usuario) return;


        // 2. CREAR CONTEXTO COMPARTIDO

        const contexto = {

            estado,
            elementos,
            LIMITE,

            // Funciones compartidas.
            mostrarMensaje: tools.mostrarMensaje,
            manejarError: tools.manejarError,
            limpiarEstado: tools.limpiarEstado,

            // Función para actualizar estadísticas.
            cargarEstadisticas: () =>
                cargarEstadisticas(contexto)

        };


        // 3. INICIALIZAR MÓDULOS

        const usuarios = crearModuloUsuarios(contexto);
        const blogs = crearModuloBlogs(contexto);
        const categorias = crearModuloCategorias(contexto);
        const publicaciones = crearModuloPublicaciones(contexto);
        const comentarios = crearModuloComentarios(contexto);


        // 4. REGISTRAR MÓDULOS

        const modulos = {

            usuarios,
            blogs,
            categorias,
            publicaciones,
            comentarios

        };


        // 5. INICIALIZAR EVENTOS

        inicializarEventos({

            estado,
            modulos,
            elementos,
            manejarError: tools.manejarError

        });


        // 6. CARGAR CONTENIDO INICIAL

        await Promise.all([

            cargarEstadisticas(contexto),
            usuarios.cargarUsuarios(1)

        ]);

    } catch (error) {

        console.error(
            "Error inicializando el panel administrativo:",
            error
        );

        tools.mostrarMensaje(
            "No se pudo inicializar el panel de administración.",
            "danger"
        );

    }

}


// EVENTO DE INICIALIZACIÓN

document.addEventListener(
    "DOMContentLoaded",
    inicializarPanelAdmin
);
