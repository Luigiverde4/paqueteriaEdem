import {
  HTTP_INTERNAL_SERVER_ERROR,
  HTTP_NOT_FOUND,
} from '../utils/httpError.js';

// express.json responde a estos errores con mensajes en inglés y con detalles del
// parser; los sustituimos por mensajes en español para el usuario.
const BODY_PARSER_MESSAGES = {
  'entity.parse.failed': 'El cuerpo de la petición no es un JSON válido',
  'entity.too.large': 'La petición es demasiado grande',
};

// Las rutas /api que no existen responden en JSON, no con el HTML por defecto de Express.
export function notFoundHandler(request, response) {
  response.status(HTTP_NOT_FOUND).json({ error: 'Recurso no encontrado' });
}

function getClientErrorMessage(error) {
  return BODY_PARSER_MESSAGES[error.type] ?? error.message;
}

export function errorHandler(error, request, response, next) {
  console.error(error);

  if (response.headersSent) {
    return next(error);
  }

  const status = error.status ?? HTTP_INTERNAL_SERVER_ERROR;
  const isClientError = status < HTTP_INTERNAL_SERVER_ERROR;
  const message = isClientError
    ? getClientErrorMessage(error)
    : 'Error interno del servidor';

  response.status(status).json({ error: message });
}
