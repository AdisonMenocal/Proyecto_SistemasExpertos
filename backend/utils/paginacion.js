/*
 * Integrante: I4 · Johnny Alexander Alvarenga Ortez
 *
 * Paginación de listados: lee ?pagina= y ?limite= con valores por defecto
 * y máximo, y arma el objeto "paginacion" de la respuesta.
 */

const enteroPositivo = (valor) => {
    const numero = Number(valor);
    if (Number.isInteger(numero) && numero >= 1) {
        return numero;
    }
    return null;
};

const leerPaginacion = (consulta, opciones) => {
    const { limitePorDefecto, limiteMaximo } = opciones;

    let paginaPedida;
    let limiteTexto;
    if (consulta) {
        paginaPedida = consulta.pagina;
        limiteTexto = consulta.limite;
    }

    let pagina = enteroPositivo(paginaPedida);
    if (!pagina) {
        pagina = 1;
    }

    let limitePedido = enteroPositivo(limiteTexto);
    if (!limitePedido) {
        limitePedido = limitePorDefecto;
    }

    const limite = Math.min(limitePedido, limiteMaximo);
    const saltar = (pagina - 1) * limite;

    return { pagina: pagina, limite: limite, saltar: saltar };
};

const crearPaginacion = (pagina, limite, total) => {
    const totalPaginas = Math.ceil(total / limite);

    return { pagina: pagina, limite: limite, total: total, totalPaginas: totalPaginas };
};

module.exports = { leerPaginacion, crearPaginacion };
