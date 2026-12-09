
export function inicializarEventos(contexto) {

    const {
        estado,
        modulos,
        elementos,
        manejarError
    } = contexto;


    // MODAL DE CONFIRMACIÓN

    function solicitarConfirmacion(mensaje, accion) {

        document.getElementById("admin-confirm-title").textContent =
            "Confirmar acción";

        document.getElementById("admin-confirm-message").textContent =
            mensaje;

        estado.accionConfirmada = accion;

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById("admin-confirm-modal")
        ).show();
    }


    // EJECUTAR CONFIRMACIÓN

    async function ejecutarConfirmacion() {

        const boton = document.getElementById("admin-confirm-action");

        if (!estado.accionConfirmada || boton.disabled) return;

        boton.disabled = true;

        try {

            await estado.accionConfirmada();

            bootstrap.Modal.getInstance(
                document.getElementById("admin-confirm-modal")
            )?.hide();

        } catch (error) {

            manejarError(error, elementos.mensaje);

        } finally {

            estado.accionConfirmada = null;

            boton.disabled = false;

        }
    }


    // EVENTOS DE ACCIONES EN LAS TABLAS

    function inicializarEventosTablas() {

        document.addEventListener("click", evento => {

            const boton = evento.target.closest?.("[data-accion]");

            if (!boton) return;

            const id = boton.dataset.id;
            const accion = boton.dataset.accion;


            switch (accion) {

                // ----------------------------------
                // ESTADO DE USUARIO
                // ----------------------------------

                case "estado-usuario": {

                    const activo = boton.dataset.activo === "true";

                    solicitarConfirmacion(
                        `¿Deseas ${activo ? "desactivar" : "activar"} este usuario?`,

                        () => modulos.usuarios.cambiarEstadoUsuario(
                            id,
                            !activo
                        )
                    );

                    break;
                }


                // ----------------------------------
                // CAMBIAR ROL DE USUARIO
                // ----------------------------------

                case "cambiar-rol": {

                    const rol = boton.dataset.rol;

                    const nuevoRol = rol === "admin"
                        ? "autor"
                        : "admin";

                    solicitarConfirmacion(
                        `¿Deseas cambiar el rol de este usuario a ${nuevoRol}?`,

                        () => modulos.usuarios.cambiarRolUsuario(
                            id,
                            rol
                        )
                    );

                    break;
                }


                // ----------------------------------
                // ESTADO DE BLOG
                // ----------------------------------

                case "estado-blog": {

                    const activo = boton.dataset.activo === "true";

                    solicitarConfirmacion(
                        `¿Deseas ${activo ? "desactivar" : "activar"} este blog?`,

                        () => modulos.blogs.cambiarEstadoBlog(
                            id,
                            !activo
                        )
                    );

                    break;
                }


                // ----------------------------------
                // EDITAR CATEGORÍA
                // ----------------------------------

                case "editar-categoria": {

                    const categoria = estado.categorias.find(
                        item => String(item.id) === String(id)
                    );

                    if (categoria) {

                        modulos.categorias.abrirModalCategoria(
                            categoria
                        );

                    }

                    break;
                }


                // ----------------------------------
                // ESTADO DE CATEGORÍA
                // ----------------------------------

                case "estado-categoria": {

                    const activo = boton.dataset.activo === "true";

                    solicitarConfirmacion(
                        `¿Deseas ${activo ? "desactivar" : "reactivar"} esta categoría?`,

                        () => modulos.categorias.cambiarEstadoCategoria(
                            id,
                            activo
                        )
                    );

                    break;
                }


                // ----------------------------------
                // VISIBILIDAD DE PUBLICACIÓN
                // ----------------------------------

                case "estado-publicacion": {

                    const oculto = boton.dataset.oculto === "true";

                    solicitarConfirmacion(
                        `¿Deseas ${oculto ? "mostrar" : "ocultar"} esta publicación?`,

                        () => modulos.publicaciones.cambiarVisibilidadPublicacion(
                            id,
                            !oculto
                        )
                    );

                    break;
                }


                // ----------------------------------
                // ESTADO DE COMENTARIO
                // ----------------------------------

                case "estado-comentario": {

                    const oculto = boton.dataset.oculto === "true";

                    solicitarConfirmacion(
                        `¿Deseas ${oculto ? "mostrar" : "ocultar"} este comentario?`,

                        () => modulos.comentarios.cambiarEstadoComentarioAdmin(
                            id,
                            oculto
                        )
                    );

                    break;
                }

            }

        });
    }


    // CARGAR MÓDULOS

    async function cargarModulo(modulo, pagina = 1) {

        if (elementos.mensaje) {

            elementos.mensaje.textContent = "";
            elementos.mensaje.className = "alert d-none";

        }

        switch (modulo) {

            case "usuarios":

                await modulos.usuarios.cargarUsuarios(pagina);

                break;


            case "blogs":

                await modulos.blogs.cargarBlogs(pagina);

                break;


            case "categorias":

                await modulos.categorias.cargarCategorias();

                break;


            case "publicaciones":

                await modulos.publicaciones.cargarPublicaciones(pagina);

                break;


            case "comentarios":

                await modulos.comentarios.cargarComentarios(pagina);

                break;

        }
    }


    // INICIALIZAR PESTAÑAS

    function inicializarPestanas() {

        const pestanas = document.querySelectorAll(
            '#admin-tabs button[data-bs-toggle="tab"]'
        );

        pestanas.forEach(pestana => {

            pestana.addEventListener("shown.bs.tab", () => {

                switch (pestana.id) {

                    case "tab-users":

                        cargarModulo("usuarios");

                        break;


                    case "tab-blogs":

                        cargarModulo("blogs");

                        break;


                    case "tab-categories":

                        cargarModulo("categorias");

                        break;


                    case "tab-moderation":

                        cargarModulo("publicaciones");

                        break;


                    case "tab-comments":

                        cargarModulo("comentarios");

                        break;

                }

            });

        });
    }


    // BÚSQUEDA DE USUARIOS

    function inicializarBusquedaUsuarios() {

        const input = elementos.usuarios.busqueda;

        if (!input) return;

        let temporizador;

        input.addEventListener("input", evento => {

            clearTimeout(temporizador);

            estado.busquedaUsuarios = evento.target.value.trim();

            temporizador = setTimeout(() => {

                modulos.usuarios.cargarUsuarios(1);

            }, 350);

        });
    }


    // INICIALIZAR FORMULARIO DE CATEGORÍAS

    function inicializarFormularioCategorias() {

        const formulario = document.getElementById("category-form");

        if (!formulario) return;

        formulario.addEventListener(
            "submit",
            modulos.categorias.guardarCategoria
        );
    }


    // INICIALIZAR BOTÓN DE CONFIRMACIÓN

    function inicializarBotonConfirmacion() {

        const boton = document.getElementById("admin-confirm-action");

        if (!boton) return;

        boton.addEventListener(
            "click",
            ejecutarConfirmacion
        );
    }


    // INICIALIZAR TODOS LOS EVENTOS

    inicializarEventosTablas();
    inicializarPestanas();
    inicializarBusquedaUsuarios();
    inicializarFormularioCategorias();
    inicializarBotonConfirmacion();

}
