// Paginación de listados · CONTRATO.md §2 («Listados con paginación»)
// Lee ?pagina= y ?limite= y arma el objeto "paginacion" de la respuesta
// La usan los servicios de I4 y admin.service.js (I3): no cambiar los nombres
//
// Uso en un servicio:
//   const { pagina, limite, saltar } = leerPaginacion(consulta, { limitePorDefecto: 10, limiteMaximo: 50 });
//   const lista = await Post.find(filtro).skip(saltar).limit(limite);
//   const total = await Post.countDocuments(filtro);
//   const paginacion = crearPaginacion(pagina, limite, total);

// número entero positivo que venga en el texto, o null si no sirve ("abc", "0", "-2", "1.5")
const enteroPositivo = (valor) => {
    const numero = Number(valor);
    if (Number.isInteger(numero) && numero >= 1) {
        return numero;
    }
    return null;
};

// { pagina, limite, saltar }: pagina empieza en 1; si piden más que el máximo, se usa el máximo (no es error)
const leerPaginacion = (consulta, opciones) => {
    //destructuracion de objetos
    const { limitePorDefecto, limiteMaximo } = opciones;

    let paginaPedida;
    let limiteTexto;
    if (consulta) {
        paginaPedida = consulta.pagina;
        limiteTexto = consulta.limite;
    }

    //valores inválidos → por defecto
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

// objeto "paginacion" del contrato: { pagina, limite, total, totalPaginas } (0 páginas si no hay datos)
const crearPaginacion = (pagina, limite, total) => {
    const totalPaginas = Math.ceil(total / limite);

    return { pagina: pagina, limite: limite, total: total, totalPaginas: totalPaginas };
};

module.exports = { leerPaginacion, crearPaginacion };
