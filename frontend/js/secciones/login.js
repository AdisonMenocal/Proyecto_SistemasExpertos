/*
 * Integrante: I2 · Luis Ariel Gonzales Lizardo
 *
 * Sección Iniciar sesión (#/login): valida el formulario, guarda la sesión
 * y regresa a la dirección pedida, al panel o a la administración.
 */

const formLogin = document.getElementById("formLogin");
const loginCorreo = document.getElementById("login-correo");
const loginPassword = document.getElementById("login-password");
const loginMensaje = document.getElementById("loginMensaje");
const loginBoton = document.getElementById("loginBoton");

const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let loginVolver = "";

function cargarLogin(argumento, parametros) {
    formLogin.reset();
    limpiarErroresDeCampos(formLogin);
    loginMensaje.innerHTML = "";
    loginBoton.disabled = false;
    loginBoton.textContent = "Ingresar";
    reiniciarBotonesMostrar(formLogin);

    loginVolver = "";
    const volver = parametros.volver || "";
    if (volver.startsWith("#/") && !volver.startsWith("#/login") && !volver.startsWith("#/registro")) {
        loginVolver = volver;
    }
}

function validarLogin(correo, password) {
    const campos = {};
    if (!PATRON_CORREO.test(correo)) {
        campos.correo = "Ingresa un correo válido, por ejemplo ana@unah.hn";
    }
    if (password === "") {
        campos.password = "Ingresa tu contraseña";
    } else if (password.length < 8 || password.length > 72) {
        campos.password = "La contraseña tiene entre 8 y 72 caracteres";
    }
    return campos;
}

async function iniciarSesion(evento) {
    evento.preventDefault();
    limpiarErroresDeCampos(formLogin);
    loginMensaje.innerHTML = "";

    const correo = loginCorreo.value.trim().toLowerCase();
    const password = loginPassword.value;

    const campos = validarLogin(correo, password);
    if (Object.keys(campos).length > 0) {
        mostrarErroresDeCampos("login", campos);
        formLogin.querySelector("[aria-invalid='true']").focus();
        return;
    }

    loginBoton.disabled = true;
    loginBoton.textContent = "Ingresando…";
    try {
        const respuesta = await iniciarSesionBackend({ correo: correo, password: password });
        guardarSesion(respuesta.data.token, respuesta.data.usuario);
        reiniciarAvisoDeSesion();
        pintarNavbar();

        if (loginVolver) {
            location.replace(loginVolver);
        } else if (respuesta.data.usuario.rol === "admin") {
            location.replace("#/admin");
        } else {
            location.replace("#/panel");
        }
    } catch (error) {
        if (error.status === 400 && error.campos) {
            mostrarErroresDeCampos("login", error.campos);
        } else {
            loginMensaje.innerHTML = `<div class="alerta alerta--error" role="alert"><p class="alerta__mensaje">${escaparHTML(error.message)}</p></div>`;
        }
        loginBoton.disabled = false;
        loginBoton.textContent = "Ingresar";
    }
}

function limpiarErrorAlEscribir(control) {
    control.removeAttribute("aria-invalid");
    const textoError = document.getElementById(`${control.id}-error`);
    if (textoError) {
        textoError.textContent = "";
    }
}

function alternarVisibilidadPassword(idCampo, boton) {
    const campo = document.getElementById(idCampo);
    if (campo.type === "password") {
        campo.type = "text";
        boton.innerHTML = `<i class="bi bi-eye-slash" aria-hidden="true"></i> Ocultar`;
        boton.setAttribute("aria-label", "Ocultar contraseña");
    } else {
        campo.type = "password";
        boton.innerHTML = `<i class="bi bi-eye" aria-hidden="true"></i> Mostrar`;
        boton.setAttribute("aria-label", "Mostrar contraseña");
    }
}

function reiniciarBotonesMostrar(formulario) {
    const botones = formulario.querySelectorAll(".auth__mostrar");
    for (const boton of botones) {
        const campo = boton.parentElement.querySelector("input");
        campo.type = "password";
        boton.innerHTML = `<i class="bi bi-eye" aria-hidden="true"></i> Mostrar`;
        boton.setAttribute("aria-label", "Mostrar contraseña");
    }
}
