// Paginación de listados · CONTRATO.md §2 («Listados con paginación»)
// Lee ?pagina= y ?limite= de la dirección y arma el objeto "paginacion" de la respuesta.
//
// Reglas del contrato:
//   - pagina empieza en 1 (si no viene o no es válida → 1)
//   - limite tiene un valor por defecto y un máximo POR RUTA; si piden más que el máximo,
//     se usa el máximo (no es error)
//
// Uso en un servicio:
//   const { leerPaginacion, crearPaginacion } = require('../utils/paginacion');
//   const { pagina, limite, saltar } = leerPaginacion(req.query, { limitePorDefecto: 10, limiteMaximo: 50 });
//   const lista = await Post.find(filtro).skip(saltar).limit(limite);
//   const total = await Post.countDocuments(filtro);
//   responder(res, 200, 'Consulta exitosa', lista, crearPaginacion(pagina, limite, total));

// Devuelve el número entero positivo que venga en el texto, o null si no sirve ("abc", "0", "-2", "1.5")
const enteroPositivo = (valor) => {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero >= 1 ? numero : null;
};

/**
 * @param {object} consulta  req.query
 * @param {{ limitePorDefecto: number, limiteMaximo: number }} opciones
 * @returns {{ pagina: number, limite: number, saltar: number }}
 */
function leerPaginacion(consulta, { limitePorDefecto, limiteMaximo }) {
  const pagina = enteroPositivo(consulta && consulta.pagina) || 1;
  const limitePedido = enteroPositivo(consulta && consulta.limite) || limitePorDefecto;
  const limite = Math.min(limitePedido, limiteMaximo);
  return { pagina, limite, saltar: (pagina - 1) * limite };
}

/** Objeto "paginacion" del contrato: { pagina, limite, total, totalPaginas } */
function crearPaginacion(pagina, limite, total) {
  return { pagina, limite, total, totalPaginas: Math.ceil(total / limite) };
}

module.exports = { leerPaginacion, crearPaginacion };
