// Configuración del frontend (un solo lugar para las constantes)

// dirección base de la API (CONTRATO.md §1)
const API_URL = "http://localhost:3000/api";

// dónde se guarda la sesión en el navegador (mismas claves de siempre)
const CLAVE_TOKEN = "tintero_token";
const CLAVE_USUARIO = "tintero_usuario";

// tamaños de página (CONTRATO.md §7)
const LIMITE_POR_PAGINA = 9;          // listados públicos de artículos
const LIMITE_MIS_PUBLICACIONES = 50;  // Mis publicaciones (filtra en el navegador, M2)
const LIMITE_COMENTARIOS = 20;        // comentarios de un artículo y moderación
const LIMITE_ADMIN = 20;              // tablas del panel de administración

// mensaje cuando el servidor no responde
const MENSAJE_SIN_CONEXION = "No se pudo conectar con el servidor. Intenta de nuevo.";

// nombre del sitio para el título de la pestaña
const NOMBRE_SITIO = "Blog de Expertos";
