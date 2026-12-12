import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../domain/errors.js';
import {
  HTTP_BAD_REQUEST,
  HTTP_CONFLICT,
  HTTP_INTERNAL_SERVER_ERROR,
  HTTP_NOT_FOUND,
  HTTP_UNAUTHORIZED,
} from '../utils/httpError.js';

// Único sitio donde los errores de dominio se convierten en HTTP: así los services
// no conocen Express ni los códigos de estado.
const DOMAIN_ERROR_STATUSES = new Map([
  [ValidationError, HTTP_BAD_REQUEST],
  [NotFoundError, HTTP_NOT_FOUND],
  [ConflictError, HTTP_CONFLICT],
  [UnauthorizedError, HTTP_UNAUTHORIZED],
]);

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

function getErrorStatus(error) {
  return (
    error.status ??
    DOMAIN_ERROR_STATUSES.get(error.constructor) ??
    HTTP_INTERNAL_SERVER_ERROR
  );
}

function getClientErrorMessage(error) {
  return BODY_PARSER_MESSAGES[error.type] ?? error.message;
}

export function errorHandler(error, request, response, next) {
  console.error(error);

  if (response.headersSent) {
    return next(error);
  }

  const status = getErrorStatus(error);
  const isClientError = status < HTTP_INTERNAL_SERVER_ERROR;
  const message = isClientError
    ? getClientErrorMessage(error)
    : 'Error interno del servidor';

  response.status(status).json({ error: message });
}
