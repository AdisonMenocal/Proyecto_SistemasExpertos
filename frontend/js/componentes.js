/*
 * Integrante: I1 · Otoniel Francisco Calero Osejo
 *
 * Piezas de HTML reutilizables: avatar, etiqueta, insignia de estado,
 * tarjeta de artículo, paginador, estados cargando/vacío/error y errores de campos.
 */

function avatarHTML(persona, tamano) {
    let clase = "avatar";
    if (tamano === "sm" || tamano === "lg" || tamano === "xl") {
        clase += ` avatar--${tamano}`;
    }
    let nombre = "";
    let foto = "";
    if (persona) {
        nombre = persona.nombre;
        foto = urlSegura(persona.avatar);
    }

    let imagen = "";
    if (foto) {
        imagen = `<img src="${foto}" alt="" loading="lazy" onerror="this.remove()">`;
    }
    return `<span class="${clase}" aria-hidden="true">${escaparHTML(obtenerIniciales(nombre))}${imagen}</span>`;
}

function tagHTML(texto, enlace) {
    return `<a class="tag" href="${escaparHTML(enlace)}">${escaparHTML(texto)}</a>`;
}

const TEXTOS_ESTADO = {
    borrador: "Borrador",
    publicado: "Publicado",
    archivado: "Archivado",
    oculto: "Oculto",
    visible: "Visible"
};

function insigniaEstado(estado) {
    if (TEXTOS_ESTADO[estado]) {
        return `<span class="insignia insignia--${estado}">${TEXTOS_ESTADO[estado]}</span>`;
    }
    return `<span class="insignia">${escaparHTML(estado)}</span>`;
}

function fechaCorta(fechaISO) {
    const partes = formatearFecha(fechaISO).split(" ");
    if (partes.length !== 3) {
        return formatearFecha(fechaISO);
    }
    return `${partes[0]} ${partes[1]}<span class="d-none d-md-inline"> ${partes[2]}</span>`;
}

function tarjetaPublicacion(publicacion) {
    let portada = "";
    const urlPortada = urlSegura(publicacion.portada);
    if (urlPortada) {
        portada = `<img src="${urlPortada}" alt="" loading="lazy" onerror="this.remove()">`;
    }

    let categoria = "";
    if (publicacion.categoria) {
        categoria = `<span class="tarjeta-articulo__categoria">${escaparHTML(publicacion.categoria.nombre)}</span>`;
    }

    let resumen = "";
    if (publicacion.resumen) {
        resumen = `<p class="tarjeta-articulo__resumen">${escaparHTML(publicacion.resumen)}</p>`;
    }

    let autor = {};
    if (publicacion.autor) {
        autor = publicacion.autor;
    }

    let fecha = "";
    if (publicacion.fechaPublicacion) {
        fecha = `<time class="autor-linea__fecha" datetime="${escaparHTML(publicacion.fechaPublicacion)}">· ${fechaCorta(publicacion.fechaPublicacion)}</time>`;
    }

    return `
        <article class="tarjeta-articulo">
            <div class="tarjeta-articulo__portada">${portada}</div>
            <div class="tarjeta-articulo__contenido">
                ${categoria}
                <h3 class="tarjeta-articulo__titulo">
                    <a class="stretched-link" href="#/articulo/${encodeURIComponent(publicacion.slug)}">${escaparHTML(publicacion.titulo)}</a>
                </h3>
                ${resumen}
                <div class="autor-linea">
                    <a class="autor-linea__enlace" href="#/autor/${encodeURIComponent(autor.username || "")}">
                        ${avatarHTML(autor, "sm")}
                        <span class="autor-linea__nombre">${escaparHTML(autor.nombre)}</span>
                    </a>
                    ${fecha}
                </div>
            </div>
        </article>`;
}

function estadoCargando(mensaje) {
    return `
        <div class="estado-ui estado-ui--carga" role="status" aria-busy="true">
            <span class="spinner-tintero" aria-hidden="true"></span>
            <p class="estado-ui__mensaje">${escaparHTML(mensaje || "Cargando…")}</p>
        </div>`;
}

function estadoVacio(mensaje, accion) {
    let boton = "";
    if (accion) {
        boton = `<a class="boton boton--secundario" href="${escaparHTML(accion.enlace)}">${escaparHTML(accion.texto)}</a>`;
    }
    return `
        <div class="estado-ui estado-ui--vacio" role="status">
            <i class="bi bi-file-earmark-text estado-ui__icono" aria-hidden="true"></i>
            <p class="estado-ui__mensaje">${escaparHTML(mensaje || "No hay nada que mostrar todavía.")}</p>
            ${boton}
        </div>`;
}

function estadoError(mensaje, funcionReintentar) {
    let boton = "";
    if (funcionReintentar) {
        boton = `<button type="button" class="boton boton--secundario" onclick="${funcionReintentar}">Reintentar</button>`;
    }
    return `
        <div class="estado-ui estado-ui--error" role="alert">
            <i class="bi bi-exclamation-circle estado-ui__icono" aria-hidden="true"></i>
            <p class="estado-ui__mensaje">${escaparHTML(mensaje)}</p>
            ${boton}
        </div>`;
}

function pintarPaginacion(contenedor, paginacion, nombreFuncion) {
    if (!paginacion || paginacion.totalPaginas <= 1) {
        contenedor.innerHTML = "";
        return;
    }

    const pagina = paginacion.pagina;
    const totalPaginas = paginacion.totalPaginas;

    const numeros = [];
    for (let numero = 1; numero <= totalPaginas; numero++) {
        if (numero === 1 || numero === totalPaginas || Math.abs(numero - pagina) <= 1) {
            numeros.push(numero);
        }
    }

    let botones = "";
    let anterior = 0;
    for (const numero of numeros) {
        if (numero - anterior > 1) {
            botones += `<li><span class="paginador__puntos" aria-hidden="true">…</span></li>`;
        }
        if (numero === pagina) {
            botones += `<li><button type="button" class="paginador__numero activo" aria-current="page" aria-label="Página ${numero}">${numero}</button></li>`;
        } else {
            botones += `<li><button type="button" class="paginador__numero" aria-label="Página ${numero}" onclick="${nombreFuncion}(${numero})">${numero}</button></li>`;
        }
        anterior = numero;
    }

    let botonAnterior = `<button type="button" class="paginador__paso" disabled>← Anterior</button>`;
    if (pagina > 1) {
        botonAnterior = `<button type="button" class="paginador__paso" onclick="${nombreFuncion}(${pagina - 1})">← Anterior</button>`;
    }
    let botonSiguiente = `<button type="button" class="paginador__paso" disabled>Siguiente →</button>`;
    if (pagina < totalPaginas) {
        botonSiguiente = `<button type="button" class="paginador__paso" onclick="${nombreFuncion}(${pagina + 1})">Siguiente →</button>`;
    }

    contenedor.innerHTML = `
        <nav class="paginador" aria-label="Paginación">
            ${botonAnterior}
            <ul class="paginador__numeros">${botones}</ul>
            ${botonSiguiente}
        </nav>`;
}

function mostrarErroresDeCampos(prefijo, campos) {
    if (!campos) {
        return;
    }
    for (const campo of Object.keys(campos)) {
        const control = document.getElementById(`${prefijo}-${campo}`);
        const textoError = document.getElementById(`${prefijo}-${campo}-error`);
        if (control) {
            control.setAttribute("aria-invalid", "true");
        }
        if (textoError) {
            textoError.textContent = campos[campo];
        }
    }
}

function limpiarErroresDeCampos(formulario) {
    const controles = formulario.querySelectorAll("[aria-invalid]");
    for (const control of controles) {
        control.removeAttribute("aria-invalid");
    }
    const textos = formulario.querySelectorAll(".campo__error");
    for (const texto of textos) {
        texto.textContent = "";
    }
}
