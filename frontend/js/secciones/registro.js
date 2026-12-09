// Sección Crear cuenta (I2) · RF-01, RN-01 · #/registro
// M9: contraseña de 8 a 72, con mayúscula, minúscula y número, sin espacios (la misma regla del backend,
// CONTRATO.md §5), lista de requisitos que se marca en vivo y «Confirmar contraseña» igual

const formRegistro = document.getElementById("formRegistro");
const registroNombre = document.getElementById("registro-nombre");
const registroUsername = document.getElementById("registro-username");
const registroCorreo = document.getElementById("registro-correo");
const registroPassword = document.getElementById("registro-password");
const registroConfirmar = document.getElementById("registro-confirmar");
const registroRequisitos = document.getElementById("registroRequisitos");
const registroMensaje = document.getElementById("registroMensaje");
const registroBoton = document.getElementById("registroBoton");

const PATRON_USERNAME = /^[a-z0-9_]{3,20}$/;   // modelo User (CONTRATO.md §5)

// cada requisito: data-requisito del <li> → cómo se revisa
const REQUISITOS_PASSWORD = {
    largo: function (password) { return password.length >= 8 && password.length <= 72; },
    mayuscula: function (password) { return /[A-ZÁÉÍÓÚÜÑ]/.test(password); },
    minuscula: function (password) { return /[a-záéíóúüñ]/.test(password); },
    numero: function (password) { return /[0-9]/.test(password); },
    espacios: function (password) { return password !== "" && !/\s/.test(password); }
};

function cargarRegistro() {
    formRegistro.reset();
    limpiarErroresDeCampos(formRegistro);
    registroMensaje.innerHTML = "";
    registroBoton.disabled = false;
    registroBoton.textContent = "Crear cuenta";
    reiniciarBotonesMostrar(formRegistro);
    revisarRequisitosPassword();
}

// marca en vivo cada requisito que la contraseña ya cumple
function revisarRequisitosPassword() {
    const password = registroPassword.value;
    let cumpleTodos = true;
    const items = registroRequisitos.querySelectorAll("[data-requisito]");
    for (const item of items) {
        const cumple = REQUISITOS_PASSWORD[item.dataset.requisito](password);
        const icono = item.querySelector(".bi");
        if (cumple) {
            item.classList.add("requisitos__item--cumple");
            icono.className = "bi bi-check-circle-fill";
        } else {
            item.classList.remove("requisitos__item--cumple");
            icono.className = "bi bi-circle";
            cumpleTodos = false;
        }
    }
    return cumpleTodos;
}

function alEscribirPasswordRegistro() {
    limpiarErrorAlEscribir(registroPassword);
    revisarRequisitosPassword();
}

// errores del formulario antes de llamar al backend → { campo: mensaje }
function validarRegistro(datos, confirmacion) {
    const campos = {};
    if (datos.nombre.length < 2 || datos.nombre.length > 60) {
        campos.nombre = "Escribe tu nombre (de 2 a 60 caracteres)";
    }
    if (!PATRON_USERNAME.test(datos.username)) {
        campos.username = "De 3 a 20 caracteres: letras minúsculas, números o _ (sin espacios)";
    }
    if (!PATRON_CORREO.test(datos.correo)) {
        campos.correo = "Ingresa un correo válido, por ejemplo ana@unah.hn";
    }
    if (!revisarRequisitosPassword()) {
        campos.password = "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número";
    }
    if (confirmacion === "" || confirmacion !== datos.password) {
        campos.confirmar = "Las contraseñas no coinciden";
    }
    return campos;
}

async function crearCuenta(evento) {
    evento.preventDefault();
    limpiarErroresDeCampos(formRegistro);
    registroMensaje.innerHTML = "";

    //lista blanca: solo los 4 campos del contrato (§7.1)
    const datos = {
        nombre: registroNombre.value.trim(),
        username: registroUsername.value.trim().toLowerCase(),
        correo: registroCorreo.value.trim().toLowerCase(),
        password: registroPassword.value
    };

    const campos = validarRegistro(datos, registroConfirmar.value);
    if (Object.keys(campos).length > 0) {
        mostrarErroresDeCampos("registro", campos);
        formRegistro.querySelector("[aria-invalid='true']").focus();
        return;
    }

    registroBoton.disabled = true;
    registroBoton.textContent = "Creando cuenta…";
    try {
        const respuesta = await registrarUsuarioBackend(datos);
        guardarSesion(respuesta.data.token, respuesta.data.usuario);
        reiniciarAvisoDeSesion();
        pintarNavbar();

        //la cuenta ya tiene sesión: el siguiente paso es crear su blog (RN-02)
        location.replace("#/panel/mi-blog");
        mostrarMensaje("¡Cuenta creada!", "Ya iniciaste sesión. Ahora crea tu blog para empezar a escribir.", "exito");
    } catch (error) {
        if (error.status === 400 && error.campos) {
            mostrarErroresDeCampos("registro", error.campos);
        } else {
            //409 «El correo o el username ya están registrados» o sin conexión
            registroMensaje.innerHTML = `<div class="alerta alerta--error" role="alert"><p class="alerta__mensaje">${escaparHTML(error.message)}</p></div>`;
        }
        registroBoton.disabled = false;
        registroBoton.textContent = "Crear cuenta";
    }
}
